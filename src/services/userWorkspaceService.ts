import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { ActivityEvent, AppSettings } from '../types/logistics';
import { DEFAULT_SETTINGS } from '../data/puneNetworkData';

export type OperatorRole =
  | 'Operations Director'
  | 'Dispatch Lead'
  | 'Fleet Analyst';

export type PreferredHubCode = 'PNQ-CHK-01' | 'PNQ-TLG-02' | 'PNQ-RNJ-03';

export interface OperatorProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  roleTitle: OperatorRole;
  preferredHub: PreferredHubCode;
  email: string;
}

export type OperationKind = 'mitigation' | 'restock' | 'route_optimization';

const SAFE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

function sanitizeEntityRef(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 64);
  return cleaned.length > 0 && SAFE_ID_PATTERN.test(cleaned) ? cleaned : 'OPS-EVENT';
}

function clampSettings(input: AppSettings): AppSettings {
  const distanceUnit = input.distanceUnit === 'mi' ? 'mi' : 'km';
  const timeFormat = input.timeFormat === '12h' ? '12h' : '24h';
  const defaultMapStyle =
    input.defaultMapStyle === 'clean' || input.defaultMapStyle === 'satellite'
      ? input.defaultMapStyle
      : 'dark';
  const simulationSpeed =
    input.simulationSpeed === 1 || input.simulationSpeed === 4
      ? input.simulationSpeed
      : 2;
  const delayAlertThresholdMin = Math.min(
    120,
    Math.max(5, Math.round(Number(input.delayAlertThresholdMin) || 15))
  );
  const lowStockAlertDays = Math.min(
    30,
    Math.max(1, Math.round(Number(input.lowStockAlertDays) || 5))
  );

  return {
    distanceUnit,
    timeFormat,
    defaultMapStyle,
    simulationSpeed,
    autoLiveFeed: Boolean(input.autoLiveFeed),
    delayAlertThresholdMin,
    lowStockAlertDays,
  };
}

export async function ensureOperatorDocuments(user: User): Promise<{
  profile: OperatorProfile;
  settings: AppSettings;
  persistedEvents: ActivityEvent[];
}> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const privatePath = `users/${uid}/private/account`;
  const settingsPath = `users/${uid}/workspace/settings`;
  const operationsPath = `users/${uid}/operations`;

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Operations Lead')
    .trim()
    .slice(0, 100);
  const photoURL = (user.photoURL || '').trim().slice(0, 500);
  const email = (user.email || 'operator@logipulse.ai').trim().slice(0, 254);

  // 1. Ensure parent /users/{uid} root document exists FIRST (Master Gate requirement)
  let roleTitle: OperatorRole = 'Operations Director';
  let preferredHub: PreferredHubCode = 'PNQ-CHK-01';
  const userRef = doc(db, 'users', uid);

  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        uid,
        displayName,
        photoURL,
        roleTitle,
        preferredHub,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (
        data.roleTitle === 'Operations Director' ||
        data.roleTitle === 'Dispatch Lead' ||
        data.roleTitle === 'Fleet Analyst'
      ) {
        roleTitle = data.roleTitle;
      }
      if (
        data.preferredHub === 'PNQ-CHK-01' ||
        data.preferredHub === 'PNQ-TLG-02' ||
        data.preferredHub === 'PNQ-RNJ-03'
      ) {
        preferredHub = data.preferredHub;
      }
      if (data.displayName !== displayName || (data.photoURL || '') !== photoURL) {
        await updateDoc(userRef, {
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  // 2. Ensure split-collection PII doc /users/{uid}/private/account
  const privateRef = doc(db, 'users', uid, 'private', 'account');
  try {
    const privateSnap = await getDoc(privateRef);
    if (!privateSnap.exists()) {
      await setDoc(privateRef, {
        uid,
        email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else if (privateSnap.data().email !== email) {
      await updateDoc(privateRef, {
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  // 3. Load or initialize /users/{uid}/workspace/settings
  let loadedSettings: AppSettings = DEFAULT_SETTINGS;
  const settingsRef = doc(db, 'users', uid, 'workspace', 'settings');
  try {
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      const safeDefaults = clampSettings(DEFAULT_SETTINGS);
      await setDoc(settingsRef, {
        ownerId: uid,
        ...safeDefaults,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      loadedSettings = safeDefaults;
    } else {
      const raw = settingsSnap.data();
      loadedSettings = clampSettings({
        distanceUnit: raw.distanceUnit,
        timeFormat: raw.timeFormat,
        defaultMapStyle: raw.defaultMapStyle,
        simulationSpeed: raw.simulationSpeed,
        autoLiveFeed: raw.autoLiveFeed,
        delayAlertThresholdMin: raw.delayAlertThresholdMin,
        lowStockAlertDays: raw.lowStockAlertDays,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, settingsPath);
  }

  // 4. Load recent persisted operational audit events (bounded limit + ownerId filter)
  const persistedEvents: ActivityEvent[] = [];
  try {
    const q = query(
      collection(db, 'users', uid, 'operations'),
      where('ownerId', '==', uid),
      orderBy('createdAt', 'desc'),
      limit(12)
    );
    const opsSnap = await getDocs(q);
    opsSnap.forEach((docSnap) => {
      const d = docSnap.data();
      const kind = String(d.kind || 'route_optimization');
      persistedEvents.push({
        id: `cloud-${docSnap.id}`,
        type:
          kind === 'restock'
            ? 'dispatched'
            : kind === 'mitigation'
            ? 'optimized'
            : 'optimized',
        title: String(d.title || 'Saved Operation'),
        description: String(d.summary || ''),
        timestamp: 'Synced',
        priority: kind === 'mitigation' ? 'Info' : 'Normal',
        entityRef: String(d.entityRef || 'CLOUD'),
        pageLink:
          kind === 'restock'
            ? 'demand-forecasting'
            : kind === 'mitigation'
            ? 'supply-intelligence'
            : 'route-optimizer',
      });
    });
  } catch (error) {
    // Non-fatal if composite index is still building; log structured context cleanly
    console.warn('Skipping persisted operations preload:', operationsPath, error);
  }

  return {
    profile: {
      uid,
      displayName,
      photoURL,
      roleTitle,
      preferredHub,
      email,
    },
    settings: loadedSettings,
    persistedEvents,
  };
}

export async function updateOperatorRoleInFirestore(
  uid: string,
  roleTitle: OperatorRole
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      roleTitle,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function saveWorkspaceSettingsInFirestore(
  uid: string,
  nextSettings: AppSettings
): Promise<AppSettings> {
  const safe = clampSettings(nextSettings);
  const path = `users/${uid}/workspace/settings`;
  const ref = doc(db, 'users', uid, 'workspace', 'settings');
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: uid,
        ...safe,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        ...safe,
        updatedAt: serverTimestamp(),
      });
    }
    return safe;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logOperationInFirestore(
  uid: string,
  kind: OperationKind,
  title: string,
  summary: string,
  entityRef: string
): Promise<void> {
  const opId = `op-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${uid}/operations/${opId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'operations', opId), {
      ownerId: uid,
      kind,
      title: title.trim().slice(0, 120) || 'Operator Action',
      summary: summary.trim().slice(0, 400) || 'Logged command center action.',
      entityRef: sanitizeEntityRef(entityRef),
      status: 'completed',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}
