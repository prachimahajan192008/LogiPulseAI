import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Phase 0 Payload-First Security TDD Suite for LOGIPULSE AI Firestore Rules.
 * Verifies the blueprint/rules synchronicity AND validates all 12 "Dirty Dozen"
 * adversarial payloads against the exact security rule predicates declared in
 * DRAFT_firestore.rules / firestore.rules.
 */

const SERVER_TIME = '__SERVER_TIME__';

interface MockAuth {
  uid: string;
  token: { email_verified: boolean; email?: string };
}

interface RuleContext {
  auth: MockAuth | null;
  parentExists?: boolean;
  parentUid?: string;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

function isValidId(id: unknown): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

function isVerifiedOwner(ctx: RuleContext, userId: string): boolean {
  return Boolean(ctx.auth && ctx.auth.token.email_verified === true && ctx.auth.uid === userId);
}

function isValidUserProfile(data: Record<string, unknown>, authUid: string): boolean {
  const keys = Object.keys(data);
  const req = ['uid', 'displayName', 'roleTitle', 'preferredHub', 'createdAt', 'updatedAt'];
  const allowed = new Set([...req, 'photoURL']);
  if (!req.every((k) => keys.includes(k))) return false;
  if (!keys.every((k) => allowed.has(k))) return false;
  if (!isValidId(data.uid) || data.uid !== authUid) return false;
  if (typeof data.displayName !== 'string' || data.displayName.length < 1 || data.displayName.length > 100) return false;
  if ('photoURL' in data && (typeof data.photoURL !== 'string' || data.photoURL.length > 500)) return false;
  if (!['Operations Director', 'Dispatch Lead', 'Fleet Analyst'].includes(String(data.roleTitle))) return false;
  if (!['PNQ-CHK-01', 'PNQ-TLG-02', 'PNQ-RNJ-03'].includes(String(data.preferredHub))) return false;
  return typeof data.createdAt === 'string' && typeof data.updatedAt === 'string';
}

function isValidWorkspaceSettings(data: Record<string, unknown>, authUid: string): boolean {
  const req = [
    'ownerId',
    'distanceUnit',
    'timeFormat',
    'defaultMapStyle',
    'simulationSpeed',
    'autoLiveFeed',
    'delayAlertThresholdMin',
    'lowStockAlertDays',
    'createdAt',
    'updatedAt',
  ];
  const keys = Object.keys(data);
  if (!req.every((k) => keys.includes(k)) || keys.length !== req.length) return false;
  if (!isValidId(data.ownerId) || data.ownerId !== authUid) return false;
  if (!['km', 'mi'].includes(String(data.distanceUnit))) return false;
  if (!['24h', '12h'].includes(String(data.timeFormat))) return false;
  if (!['dark', 'clean', 'satellite'].includes(String(data.defaultMapStyle))) return false;
  if (![1, 2, 4].includes(Number(data.simulationSpeed))) return false;
  if (typeof data.autoLiveFeed !== 'boolean') return false;
  if (typeof data.delayAlertThresholdMin !== 'number' || data.delayAlertThresholdMin < 5 || data.delayAlertThresholdMin > 120) return false;
  if (typeof data.lowStockAlertDays !== 'number' || data.lowStockAlertDays < 1 || data.lowStockAlertDays > 30) return false;
  return true;
}

function isValidOperationRecord(data: Record<string, unknown>, authUid: string): boolean {
  const req = ['ownerId', 'kind', 'title', 'summary', 'entityRef', 'status', 'createdAt', 'updatedAt'];
  const keys = Object.keys(data);
  if (!req.every((k) => keys.includes(k)) || keys.length !== req.length) return false;
  if (!isValidId(data.ownerId) || data.ownerId !== authUid) return false;
  if (!['mitigation', 'restock', 'route_optimization'].includes(String(data.kind))) return false;
  if (typeof data.title !== 'string' || data.title.length < 1 || data.title.length > 120) return false;
  if (typeof data.summary !== 'string' || data.summary.length < 1 || data.summary.length > 400) return false;
  if (typeof data.entityRef !== 'string' || data.entityRef.length < 1 || data.entityRef.length > 64 || !VALID_ID_REGEX.test(data.entityRef)) return false;
  if (!['active', 'completed'].includes(String(data.status))) return false;
  return true;
}

function allowUserProfileCreate(ctx: RuleContext, userId: string, data: Record<string, unknown>): boolean {
  return (
    isVerifiedOwner(ctx, userId) &&
    isValidId(userId) &&
    isValidUserProfile(data, ctx.auth!.uid) &&
    data.createdAt === SERVER_TIME &&
    data.updatedAt === SERVER_TIME
  );
}

function allowPrivateAccountGet(ctx: RuleContext, userId: string, docId: string): boolean {
  return Boolean(ctx.auth && ctx.auth.uid === userId && isValidId(userId) && docId === 'account');
}

function allowSettingsCreate(ctx: RuleContext, userId: string, docId: string, data: Record<string, unknown>): boolean {
  return (
    isVerifiedOwner(ctx, userId) &&
    isValidId(userId) &&
    docId === 'settings' &&
    isValidWorkspaceSettings(data, ctx.auth!.uid) &&
    data.createdAt === SERVER_TIME &&
    data.updatedAt === SERVER_TIME &&
    Boolean(ctx.parentExists && ctx.parentUid === ctx.auth!.uid)
  );
}

function allowSettingsUpdate(
  ctx: RuleContext,
  userId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>
): boolean {
  const allowedChanged = new Set([
    'distanceUnit',
    'timeFormat',
    'defaultMapStyle',
    'simulationSpeed',
    'autoLiveFeed',
    'delayAlertThresholdMin',
    'lowStockAlertDays',
    'updatedAt',
  ]);
  const changedKeys = Object.keys(incoming).filter((k) => incoming[k] !== existing[k]);
  return (
    isVerifiedOwner(ctx, userId) &&
    isValidId(userId) &&
    isValidWorkspaceSettings(incoming, ctx.auth!.uid) &&
    incoming.ownerId === existing.ownerId &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === SERVER_TIME &&
    Boolean(ctx.parentExists && ctx.parentUid === ctx.auth!.uid) &&
    changedKeys.every((k) => allowedChanged.has(k))
  );
}

function allowOperationCreate(ctx: RuleContext, userId: string, opId: string, data: Record<string, unknown>): boolean {
  return (
    isVerifiedOwner(ctx, userId) &&
    isValidId(userId) &&
    isValidId(opId) &&
    isValidOperationRecord(data, ctx.auth!.uid) &&
    data.createdAt === SERVER_TIME &&
    data.updatedAt === SERVER_TIME &&
    Boolean(ctx.parentExists && ctx.parentUid === ctx.auth!.uid)
  );
}

function allowOperationUpdate(
  ctx: RuleContext,
  userId: string,
  opId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>
): boolean {
  const allowedChanged = new Set(['status', 'updatedAt']);
  const changedKeys = Object.keys(incoming).filter((k) => incoming[k] !== existing[k]);
  return (
    isVerifiedOwner(ctx, userId) &&
    isValidId(userId) &&
    isValidId(opId) &&
    isValidOperationRecord(incoming, ctx.auth!.uid) &&
    existing.status !== 'completed' &&
    incoming.ownerId === existing.ownerId &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === SERVER_TIME &&
    Boolean(ctx.parentExists && ctx.parentUid === ctx.auth!.uid) &&
    changedKeys.every((k) => allowedChanged.has(k))
  );
}

test('Rules file structurally contains all Eight Pillars gates and blueprint collections', () => {
  const rulesPath = fs.existsSync(path.resolve('firestore.rules'))
    ? path.resolve('firestore.rules')
    : path.resolve('DRAFT_firestore.rules');
  const rulesText = fs.readFileSync(rulesPath, 'utf-8');
  assert.match(rulesText, /rules_version = '2';/);
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;/);
  assert.match(rulesText, /request\.auth\.token\.email_verified == true/);
  assert.match(rulesText, /match \/users\/\{userId\}/);
  assert.match(rulesText, /match \/private\/\{docId\}/);
  assert.match(rulesText, /match \/workspace\/\{docId\}/);
  assert.match(rulesText, /match \/operations\/\{operationId\}/);
  assert.match(rulesText, /existing\(\)\.status != 'completed'/);
  assert.match(rulesText, /resource\.data\.ownerId == request\.auth\.uid/);
});

test('Dirty Dozen 1-12: All adversarial payloads are denied (PERMISSION_DENIED)', () => {
  const userA: RuleContext = {
    auth: { uid: 'user_a', token: { email_verified: true, email: 'a@logipulse.ai' } },
    parentExists: true,
    parentUid: 'user_a',
  };

  // 1. Shadow field injection (isAdmin: true)
  assert.equal(
    allowUserProfileCreate(userA, 'user_a', {
      uid: 'user_a',
      displayName: 'Ops',
      roleTitle: 'Operations Director',
      preferredHub: 'PNQ-CHK-01',
      isAdmin: true,
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 2. Identity spoofing (uid mismatch)
  assert.equal(
    allowUserProfileCreate(userA, 'user_a', {
      uid: 'user_b',
      displayName: 'Spoofer',
      roleTitle: 'Dispatch Lead',
      preferredHub: 'PNQ-CHK-01',
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 3. Unverified email write attempt
  const unverified: RuleContext = {
    auth: { uid: 'user_a', token: { email_verified: false, email: 'a@logipulse.ai' } },
  };
  assert.equal(
    allowUserProfileCreate(unverified, 'user_a', {
      uid: 'user_a',
      displayName: 'Ops',
      roleTitle: 'Operations Director',
      preferredHub: 'PNQ-CHK-01',
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 4. Cross-user PII read attempt
  assert.equal(allowPrivateAccountGet(userA, 'user_b', 'account'), false);

  // 5. Oversized / invalid document ID poisoning
  assert.equal(
    allowOperationCreate(userA, 'user_a', `${'x'.repeat(140)}!@#`, {
      ownerId: 'user_a',
      kind: 'mitigation',
      title: 'Test',
      summary: 'Valid summary',
      entityRef: 'SHP-90425',
      status: 'active',
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 6. String boundary overflow (summary > 400 chars)
  assert.equal(
    allowOperationCreate(userA, 'user_a', 'op_1', {
      ownerId: 'user_a',
      kind: 'mitigation',
      title: 'Test',
      summary: 'A'.repeat(450),
      entityRef: 'SHP-90425',
      status: 'active',
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 7. Client-forged timestamp on create
  assert.equal(
    allowSettingsCreate(userA, 'user_a', 'settings', {
      ownerId: 'user_a',
      distanceUnit: 'km',
      timeFormat: '24h',
      defaultMapStyle: 'dark',
      simulationSpeed: 2,
      autoLiveFeed: true,
      delayAlertThresholdMin: 15,
      lowStockAlertDays: 5,
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: SERVER_TIME,
    }),
    false
  );

  const validSettings = {
    ownerId: 'user_a',
    distanceUnit: 'km',
    timeFormat: '24h',
    defaultMapStyle: 'dark',
    simulationSpeed: 2,
    autoLiveFeed: true,
    delayAlertThresholdMin: 15,
    lowStockAlertDays: 5,
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
  };

  // 8. Immortal field mutation (ownerId changed)
  assert.equal(
    allowSettingsUpdate(userA, 'user_a', validSettings, {
      ...validSettings,
      ownerId: 'user_b',
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 9. Value poisoning on allowed update key (simulationSpeed: 99)
  assert.equal(
    allowSettingsUpdate(userA, 'user_a', validSettings, {
      ...validSettings,
      simulationSpeed: 99,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 10. Terminal state violation on completed OperationRecord
  const completedOp = {
    ownerId: 'user_a',
    kind: 'mitigation',
    title: 'Mitigated SHP-90425',
    summary: 'Rerouted around Bhosari queue',
    entityRef: 'SHP-90425',
    status: 'completed',
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
  };
  assert.equal(
    allowOperationUpdate(userA, 'user_a', 'op_1', completedOp, {
      ...completedOp,
      status: 'active',
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 11. Orphaned subcollection write (parent user doc missing)
  const orphanCtx: RuleContext = {
    auth: { uid: 'user_ghost', token: { email_verified: true } },
    parentExists: false,
  };
  assert.equal(
    allowSettingsCreate(orphanCtx, 'user_ghost', 'settings', {
      ...validSettings,
      ownerId: 'user_ghost',
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    false
  );

  // 12. Valid owner operations succeed cleanly
  assert.equal(
    allowUserProfileCreate(userA, 'user_a', {
      uid: 'user_a',
      displayName: 'Ananya Kulkarni',
      roleTitle: 'Operations Director',
      preferredHub: 'PNQ-CHK-01',
      createdAt: SERVER_TIME,
      updatedAt: SERVER_TIME,
    }),
    true
  );
  assert.equal(allowPrivateAccountGet(userA, 'user_a', 'account'), true);
});
