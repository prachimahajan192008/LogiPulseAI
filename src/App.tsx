/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { Activity, Loader2 } from 'lucide-react';
import type {
  ActivityEvent,
  AppSettings,
  PageId,
  RiskAlert,
} from './types/logistics';
import {
  DEFAULT_SETTINGS,
  FORECAST_SKUS,
  INITIAL_ACTIVITY_EVENTS,
  INITIAL_FLEET_ROUTES,
  INITIAL_RISK_ALERTS,
  INITIAL_SHIPMENTS,
  SIMULATED_LIVE_POOL,
} from './data/puneNetworkData';
import { useAuth } from './context/AuthContext';
import {
  logOperationInFirestore,
  saveWorkspaceSettingsInFirestore,
} from './services/userWorkspaceService';
import { AuthScreen } from './components/AuthScreen';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ShipmentDetailModal } from './components/ShipmentDetailModal';
import { CommandMenu } from './components/ui/CommandMenu';
import { OverviewPage } from './pages/OverviewPage';
import { RouteOptimizerPage } from './pages/RouteOptimizerPage';
import { EtaPredictorPage } from './pages/EtaPredictorPage';
import { DemandForecastingPage } from './pages/DemandForecastingPage';
import { SupplyIntelligencePage } from './pages/SupplyIntelligencePage';
import { ShipmentTrackingPage } from './pages/ShipmentTrackingPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { SettingsPage } from './pages/SettingsPage';

const SETTINGS_STORAGE_KEY = 'logipulse_ai_settings_v1';

function loadSavedSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const {
    user,
    profile,
    syncedSettings,
    persistedEvents,
    authReady,
    signingIn,
    authError,
    signInWithGoogle,
    signOutUser,
    switchRole,
    clearAuthError,
  } = useAuth();

  const [activePage, setActivePage] = useState<PageId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [commandMenuOpen, setCommandMenuOpen] = useState(false);

  const [settings, setSettings] = useState<AppSettings>(() => loadSavedSettings());
  const [selectedDate, setSelectedDate] = useState('2026-12-25');
  const [liveFeedEnabled, setLiveFeedEnabled] = useState(settings.autoLiveFeed);
  const [lastSyncedLabel, setLastSyncedLabel] = useState('Just now');

  const [events, setEvents] = useState<ActivityEvent[]>(INITIAL_ACTIVITY_EVENTS);
  const [alerts, setAlerts] = useState<RiskAlert[]>(INITIAL_RISK_ALERTS);
  const [inventoryOverrides, setInventoryOverrides] = useState<
    Record<string, number>
  >({});

  const [inspectedShipmentId, setInspectedShipmentId] = useState<string | null>(
    null
  );
  const [etaTargetShipmentId, setEtaTargetShipmentId] = useState<string | null>(
    null
  );

  const simPoolIdxRef = useRef(0);

  // Hydrate workspace settings & persisted operation logs when Firestore profile loads
  useEffect(() => {
    if (!syncedSettings) return;
    setSettings(syncedSettings);
    setLiveFeedEnabled(syncedSettings.autoLiveFeed);
  }, [syncedSettings]);

  useEffect(() => {
    if (persistedEvents.length === 0) return;
    setEvents((prev) => {
      const existingIds = new Set(prev.map((e) => e.id));
      const fresh = persistedEvents.filter((e) => !existingIds.has(e.id));
      return [...fresh, ...prev].slice(0, 16);
    });
  }, [persistedEvents]);

  // Global ⌘K / Ctrl+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandMenuOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Periodic simulated operations activity stream
  useEffect(() => {
    if (!liveFeedEnabled) return;
    const timer = window.setInterval(() => {
      const template =
        SIMULATED_LIVE_POOL[simPoolIdxRef.current % SIMULATED_LIVE_POOL.length];
      simPoolIdxRef.current += 1;

      const newEvt: ActivityEvent = {
        ...template,
        id: `evt-sim-${Date.now()}`,
        timestamp: 'Just now',
      };
      setEvents((prev) => [newEvt, ...prev].slice(0, 16));
      setLastSyncedLabel('Just now');
    }, 14000);

    return () => window.clearInterval(timer);
  }, [liveFeedEnabled]);

  const criticalUnreadOrActive = useMemo(
    () =>
      alerts.filter((a) => a.severity === 'Critical' && !a.mitigated).length,
    [alerts]
  );

  const inspectedShipment = useMemo(
    () =>
      INITIAL_SHIPMENTS.find((s) => s.id === inspectedShipmentId) ?? null,
    [inspectedShipmentId]
  );

  const handleMarkAlertRead = (id: string) => {
    setAlerts((prev) =>
      prev.map((a) => (a.id === id ? { ...a, read: true } : a))
    );
  };

  const handleMarkAllAlertsRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, read: true })));
  };

  const handleApplyMitigation = (id: string, actionText: string) => {
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, read: true, mitigated: true } : a
      )
    );
    const target = alerts.find((a) => a.id === id);
    const desc = `${target?.affectedEntity ?? 'Alert'}: ${actionText}`;
    const newEvt: ActivityEvent = {
      id: `evt-mit-${Date.now()}`,
      type: 'optimized',
      title: 'Mitigation workflow executed',
      description: desc,
      timestamp: 'Just now',
      priority: 'Info',
      entityRef: target?.id ?? 'MIT',
      pageLink: 'supply-intelligence',
    };
    setEvents((prev) => [newEvt, ...prev].slice(0, 16));
    if (user) {
      void logOperationInFirestore(
        user.uid,
        'mitigation',
        'Mitigation workflow executed',
        desc,
        target?.id ?? 'MIT'
      ).catch((err) => console.error(err));
    }
  };

  const handleScheduleRestock = (
    skuId: string,
    locationId: string,
    quantity: number,
    skuName: string,
    locationName: string
  ) => {
    const key = `${skuId}::${locationId}`;
    setInventoryOverrides((prev) => {
      const existing = prev[key];
      const skuObj = FORECAST_SKUS.find((s) => s.id === skuId);
      const base =
        existing !== undefined
          ? existing
          : skuObj?.hubInventory[locationId] ?? 1200;
      return { ...prev, [key]: base + quantity };
    });
    const desc = `+${quantity.toLocaleString('en-IN')} units of ${skuName} queued for ${locationName}.`;
    const newEvt: ActivityEvent = {
      id: `evt-restock-${Date.now()}`,
      type: 'dispatched',
      title: 'Replenishment order scheduled',
      description: desc,
      timestamp: 'Just now',
      priority: 'Normal',
      entityRef: skuId.toUpperCase(),
      pageLink: 'demand-forecasting',
    };
    setEvents((prev) => [newEvt, ...prev].slice(0, 16));
    if (user) {
      void logOperationInFirestore(
        user.uid,
        'restock',
        'Replenishment order scheduled',
        desc,
        skuId.toUpperCase()
      ).catch((err) => console.error(err));
    }
  };

  const handleLogOptimization = (summary: string) => {
    const newEvt: ActivityEvent = {
      id: `evt-opt-${Date.now()}`,
      type: 'optimized',
      title: 'Route optimized',
      description: summary,
      timestamp: 'Just now',
      priority: 'Info',
      entityRef: 'VRP-2OPT',
      pageLink: 'route-optimizer',
    };
    setEvents((prev) => [newEvt, ...prev].slice(0, 16));
    if (user) {
      void logOperationInFirestore(
        user.uid,
        'route_optimization',
        'Route optimized',
        summary,
        'VRP-2OPT'
      ).catch((err) => console.error(err));
    }
  };

  const handleSaveSettings = (next: AppSettings) => {
    setSettings(next);
    setLiveFeedEnabled(next.autoLiveFeed);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
    if (user) {
      void saveWorkspaceSettingsInFirestore(user.uid, next).catch((err) =>
        console.error(err)
      );
    }
  };

  const handleResetDemoData = () => {
    setSettings(DEFAULT_SETTINGS);
    setLiveFeedEnabled(DEFAULT_SETTINGS.autoLiveFeed);
    setEvents(INITIAL_ACTIVITY_EVENTS);
    setAlerts(INITIAL_RISK_ALERTS);
    setInventoryOverrides({});
    try {
      localStorage.removeItem(SETTINGS_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    if (user) {
      void saveWorkspaceSettingsInFirestore(user.uid, DEFAULT_SETTINGS).catch(
        (err) => console.error(err)
      );
    }
  };

  const handleManualSync = () => {
    const now = new Date();
    const hh = now.getHours().toString().padStart(2, '0');
    const mm = now.getMinutes().toString().padStart(2, '0');
    setLastSyncedLabel(`${hh}:${mm} IST`);
  };

  const handleJumpToEta = (shipmentId: string) => {
    setEtaTargetShipmentId(shipmentId);
    setActivePage('eta-predictor');
  };

  if (!authReady) {
    return (
      <div className="app-ambient-canvas flex min-h-screen w-full items-center justify-center text-[#F5F7FC]">
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#0B111E]/90 px-7 py-6 backdrop-blur-xl">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#398BFF] via-[#20D9E8] to-[#9875FF]">
            <Activity className="h-5 w-5 text-[#060911] stroke-[2.6]" />
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-[#95A4BA]">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#20D9E8]" />
            <span>Initializing LOGIPULSE AI command session...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthScreen
          signingIn={signingIn}
          authError={authError}
          onSignInWithGoogle={signInWithGoogle}
          onDismissError={clearAuthError}
        />
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="app-ambient-canvas flex min-h-screen w-full text-[#F5F7FC]">
        <Sidebar
          activePage={activePage}
          onSelectPage={setActivePage}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileNavOpen}
          onCloseMobile={() => setMobileNavOpen(false)}
          criticalAlertsCount={criticalUnreadOrActive}
          onOpenCommandMenu={() => setCommandMenuOpen(true)}
        />

        <div className="flex flex-1 flex-col min-w-0">
          <TopBar
            activePage={activePage}
            onNavigate={setActivePage}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onOpenCommandMenu={() => setCommandMenuOpen(true)}
            shipments={INITIAL_SHIPMENTS}
            routes={INITIAL_FLEET_ROUTES}
            alerts={alerts}
            onMarkAlertRead={handleMarkAlertRead}
            onMarkAllAlertsRead={handleMarkAllAlertsRead}
            onSelectShipmentGlobal={(id) => setInspectedShipmentId(id)}
            selectedDate={selectedDate}
            onChangeDate={setSelectedDate}
            operatorProfile={profile}
            onSwitchRole={(nextRole) => {
              void switchRole(nextRole).catch((err) => console.error(err));
            }}
            onSignOut={() => {
              void signOutUser().catch((err) => console.error(err));
            }}
          />

          <main className="flex-1 px-4 pt-4 sm:px-6 lg:px-7 max-w-[1680px] w-full mx-auto">
            <AnimatePresence mode="wait">
              <motion.div
                key={activePage}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {activePage === 'overview' && (
                  <OverviewPage
                    routes={INITIAL_FLEET_ROUTES}
                    shipments={INITIAL_SHIPMENTS}
                    events={events}
                    alerts={alerts}
                    settings={settings}
                    liveFeedEnabled={liveFeedEnabled}
                    onToggleLiveFeed={() => setLiveFeedEnabled((prev) => !prev)}
                    onNavigate={setActivePage}
                    onInspectShipment={(id) => setInspectedShipmentId(id)}
                    onManualSync={handleManualSync}
                    lastSyncedLabel={lastSyncedLabel}
                  />
                )}

                {activePage === 'route-optimizer' && (
                  <RouteOptimizerPage
                    settings={settings}
                    onLogOptimization={handleLogOptimization}
                  />
                )}

                {activePage === 'eta-predictor' && (
                  <EtaPredictorPage
                    shipments={INITIAL_SHIPMENTS}
                    initialShipmentId={etaTargetShipmentId}
                    settings={settings}
                  />
                )}

                {activePage === 'demand-forecasting' && (
                  <DemandForecastingPage
                    inventoryOverrides={inventoryOverrides}
                    onScheduleRestock={handleScheduleRestock}
                  />
                )}

                {activePage === 'supply-intelligence' && (
                  <SupplyIntelligencePage
                    alerts={alerts}
                    onMarkRead={handleMarkAlertRead}
                    onApplyMitigation={handleApplyMitigation}
                  />
                )}

                {activePage === 'shipment-tracking' && (
                  <ShipmentTrackingPage
                    shipments={INITIAL_SHIPMENTS}
                    onInspectShipment={(id) => setInspectedShipmentId(id)}
                    onPredictEta={handleJumpToEta}
                  />
                )}

                {activePage === 'analytics' && <AnalyticsPage />}

                {activePage === 'settings' && (
                  <SettingsPage
                    settings={settings}
                    onSaveSettings={handleSaveSettings}
                    onResetDemoData={handleResetDemoData}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>

        <ShipmentDetailModal
          shipment={inspectedShipment}
          onClose={() => setInspectedShipmentId(null)}
          onOpenEtaPredictor={handleJumpToEta}
        />

        <CommandMenu
          open={commandMenuOpen}
          onClose={() => setCommandMenuOpen(false)}
          onNavigate={setActivePage}
          onInspectShipment={(id) => setInspectedShipmentId(id)}
          shipments={INITIAL_SHIPMENTS}
          routes={INITIAL_FLEET_ROUTES}
          alerts={alerts}
        />
      </div>
    </MotionConfig>
  );
}
