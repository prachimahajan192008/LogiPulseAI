import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  CheckCheck,
  ChevronDown,
  LogOut,
  Menu,
  Package,
  Route,
  Search,
  Settings,
  ShieldAlert,
  User,
  X,
} from 'lucide-react';
import type {
  FleetRoute,
  PageId,
  RiskAlert,
  ShipmentRecord,
} from '../types/logistics';
import type {
  OperatorProfile,
  OperatorRole,
} from '../services/userWorkspaceService';
import { USER_AVATAR_URL } from '../data/puneNetworkData';

const PAGE_TITLES: Record<PageId, string> = {
  overview: 'Overview',
  'route-optimizer': 'Route Optimizer',
  'eta-predictor': 'ETA Predictor',
  'demand-forecasting': 'Demand Forecasting',
  'supply-intelligence': 'Supply Intelligence',
  'shipment-tracking': 'Shipment Tracking',
  analytics: 'Analytics',
  settings: 'Settings',
};

interface TopBarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  onOpenMobileNav: () => void;
  onOpenCommandMenu: () => void;
  shipments: ShipmentRecord[];
  routes: FleetRoute[];
  alerts: RiskAlert[];
  onMarkAlertRead: (id: string) => void;
  onMarkAllAlertsRead: () => void;
  onSelectShipmentGlobal: (shipmentId: string) => void;
  selectedDate: string;
  onChangeDate: (date: string) => void;
  operatorProfile?: OperatorProfile | null;
  onSwitchRole?: (nextRole: OperatorRole) => void;
  onSignOut?: () => void;
}

const ROLE_CYCLE: OperatorRole[] = [
  'Operations Director',
  'Dispatch Lead',
  'Fleet Analyst',
];

export function TopBar({
  activePage,
  onNavigate,
  onOpenMobileNav,
  onOpenCommandMenu,
  shipments,
  routes,
  alerts,
  onMarkAlertRead,
  onMarkAllAlertsRead,
  onSelectShipmentGlobal,
  selectedDate,
  onChangeDate,
  operatorProfile,
  onSwitchRole,
  onSignOut,
}: TopBarProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const displayName = operatorProfile?.displayName || 'Operations Lead';
  const displayEmail = operatorProfile?.email || 'ops.pune@logipulse.ai';
  const activeRole: OperatorRole =
    operatorProfile?.roleTitle || 'Operations Director';
  const avatarUrl = operatorProfile?.photoURL || USER_AVATAR_URL;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('') || 'LP';

  useEffect(() => {
    setAvatarError(false);
  }, [avatarUrl]);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const notifContainerRef = useRef<HTMLDivElement>(null);
  const profileContainerRef = useRef<HTMLDivElement>(null);

  const unreadAlerts = useMemo(() => alerts.filter((a) => !a.read), [alerts]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
      if (
        notifContainerRef.current &&
        !notifContainerRef.current.contains(e.target as Node)
      ) {
        setNotificationsOpen(false);
      }
      if (
        profileContainerRef.current &&
        !profileContainerRef.current.contains(e.target as Node)
      ) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return { shipments: [], routes: [], alerts: [] };
    return {
      shipments: shipments
        .filter(
          (s) =>
            s.id.toLowerCase().includes(q) ||
            s.customer.toLowerCase().includes(q) ||
            s.destination.toLowerCase().includes(q) ||
            s.vehicleId.toLowerCase().includes(q)
        )
        .slice(0, 4),
      routes: routes
        .filter(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.corridor.toLowerCase().includes(q) ||
            r.vehicleId.toLowerCase().includes(q)
        )
        .slice(0, 3),
      alerts: alerts
        .filter(
          (a) =>
            a.title.toLowerCase().includes(q) ||
            a.location.toLowerCase().includes(q)
        )
        .slice(0, 3),
    };
  }, [searchQuery, shipments, routes, alerts]);

  const hasSearchResults =
    searchResults.shipments.length > 0 ||
    searchResults.routes.length > 0 ||
    searchResults.alerts.length > 0;

  return (
    <header className="sticky top-0 z-30 px-4 pt-2.5 sm:px-6 lg:px-7">
      <div className="flex h-14 items-center justify-between gap-4 rounded-2xl border border-white/[0.08] bg-[#0B111E]/85 px-3.5 sm:px-4 backdrop-blur-xl shadow-[0_12px_36px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.06)]">
      {/* Left Zone: Mobile Nav + Context + Search */}
      <div className="flex items-center gap-3 sm:gap-5 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.09] bg-white/[0.03] text-[#F5F7FC] hover:bg-white/[0.08]"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="hidden md:flex items-center gap-2 text-sm whitespace-nowrap shrink-0">
          <span className="text-[#95A4BA]">Command</span>
          <span className="text-[#95A4BA]/45" aria-hidden="true">
            /
          </span>
          <span className="font-semibold text-[#F5F7FC]">
            {PAGE_TITLES[activePage]}
          </span>
        </div>

        {/* Global Search with ⌘K Trigger */}
        <div ref={searchContainerRef} className="relative w-full max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#95A4BA]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search network..."
            aria-label="Global logistics search"
            className="h-9 w-full rounded-xl border border-white/[0.08] bg-[#060911]/85 pl-9 pr-12 text-xs sm:text-sm text-[#F5F7FC] placeholder:text-[#95A4BA]/65 transition-colors focus:border-[#398BFF]/60 focus:bg-[#0B111E] focus:outline-none"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#95A4BA] hover:text-[#F5F7FC]"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenCommandMenu}
              aria-label="Open command menu"
              className="hidden sm:inline-flex items-center rounded-md border border-white/[0.1] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[10px] text-[#95A4BA] hover:border-[#20D9E8]/40 hover:text-[#F5F7FC] absolute right-2 top-1/2 -translate-y-1/2 transition-colors"
            >
              ⌘K
            </button>
          )}

          <AnimatePresence>
            {searchFocused && searchQuery.trim().length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 4 }}
                transition={{ duration: 0.16 }}
                className="absolute left-0 right-0 top-12 z-50 rounded-2xl border border-[#95A4BA]/20 bg-[#111B2B] p-2 shadow-2xl"
              >
                {!hasSearchResults ? (
                  <p className="px-3 py-4 text-center text-xs text-[#95A4BA]">
                    No matching shipments, routes, or alerts for &ldquo;{searchQuery}&rdquo;
                  </p>
                ) : (
                  <div className="space-y-2 max-h-80 overflow-y-auto">
                    {searchResults.shipments.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                          Shipments
                        </p>
                        {searchResults.shipments.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => {
                              onSelectShipmentGlobal(s.id);
                              setSearchFocused(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-[#172337] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Package className="h-3.5 w-3.5 text-[#398BFF] shrink-0" />
                              <span className="font-mono text-[#F5F7FC]">{s.id}</span>
                              <span className="text-[#95A4BA] truncate">
                                {s.customer} · {s.destinationArea}
                              </span>
                            </div>
                            <span className="text-[11px] text-[#20D9E8] shrink-0">
                              {s.status}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.routes.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                          Active Routes
                        </p>
                        {searchResults.routes.map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              onNavigate('overview');
                              setSearchFocused(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-[#172337] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Route className="h-3.5 w-3.5 text-[#20D9E8] shrink-0" />
                              <span className="text-[#F5F7FC] font-medium truncate">
                                {r.name}
                              </span>
                            </div>
                            <span className="font-mono text-[11px] text-[#95A4BA] shrink-0">
                              {r.vehicleId}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}

                    {searchResults.alerts.length > 0 && (
                      <div>
                        <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                          Supply Alerts
                        </p>
                        {searchResults.alerts.map((a) => (
                          <button
                            key={a.id}
                            type="button"
                            onClick={() => {
                              onNavigate('supply-intelligence');
                              setSearchFocused(false);
                              setSearchQuery('');
                            }}
                            className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-left text-xs hover:bg-[#172337] transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ShieldAlert className="h-3.5 w-3.5 text-[#FF5675] shrink-0" />
                              <span className="text-[#F5F7FC] truncate">{a.title}</span>
                            </div>
                            <span className="text-[11px] text-[#FFB454] shrink-0">
                              {a.severity}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right Zone: Operational Status, Date, Notifications, Profile */}
      <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
        <div className="hidden xl:flex items-center gap-2 text-xs text-[#95A4BA] pr-1">
          <span className="text-[#21D69A] font-medium">Network Nominal</span>
          <span aria-hidden="true">·</span>
          <span>Simulated Telemetry</span>
        </div>

        {/* Date Selector */}
        <label className="hidden sm:flex items-center gap-2 rounded-xl border border-[#95A4BA]/15 bg-[#0D1320] px-3 h-10 text-xs text-[#95A4BA] hover:border-[#398BFF]/40 transition-colors cursor-pointer">
          <Calendar className="h-3.5 w-3.5 text-[#398BFF] shrink-0" aria-hidden="true" />
          <span className="sr-only">Operations date</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => onChangeDate(e.target.value)}
            className="bg-transparent font-mono text-xs text-[#F5F7FC] focus:outline-none cursor-pointer [color-scheme:dark]"
          />
        </label>

        {/* Notification Center */}
        <div ref={notifContainerRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotificationsOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            aria-label={`Notifications (${unreadAlerts.length} unread)`}
            aria-expanded={notificationsOpen}
            className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-[#95A4BA]/15 bg-[#0D1320] text-[#95A4BA] transition-colors hover:border-[#398BFF]/40 hover:text-[#F5F7FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF]"
          >
            <Bell className="h-[18px] w-[18px]" />
            {unreadAlerts.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF5675] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                {unreadAlerts.length}
              </span>
            )}
          </button>

          <AnimatePresence>
            {notificationsOpen && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                className="absolute right-0 top-12 z-50 w-[340px] sm:w-[380px] max-w-[92vw] rounded-2xl border border-[#95A4BA]/20 bg-[#111B2B] shadow-[0_24px_60px_rgba(0,0,0,0.65)] overflow-hidden"
              >
                <div className="flex items-center justify-between border-b border-[#95A4BA]/12 px-4 py-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#F5F7FC]">
                      Notification Center
                    </h2>
                    <p className="text-[11px] text-[#95A4BA]">
                      {unreadAlerts.length} unread operational alerts
                    </p>
                  </div>
                  {unreadAlerts.length > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllAlertsRead}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-[#20D9E8] hover:bg-[#172337] transition-colors"
                    >
                      <CheckCheck className="h-3.5 w-3.5" />
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-[#95A4BA]/10">
                  {alerts.slice(0, 6).map((alert) => {
                    const sevColor =
                      alert.severity === 'Critical'
                        ? 'text-[#FF5675]'
                        : alert.severity === 'Medium'
                        ? 'text-[#FFB454]'
                        : 'text-[#20D9E8]';

                    return (
                      <div
                        key={alert.id}
                        className={`p-3.5 transition-colors hover:bg-[#172337]/70 ${
                          !alert.read ? 'bg-[#172337]/35' : ''
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onMarkAlertRead(alert.id);
                              onNavigate('supply-intelligence');
                              setNotificationsOpen(false);
                            }}
                            className="text-left flex-1 min-w-0"
                          >
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className={`font-semibold ${sevColor}`}>
                                {alert.severity}
                              </span>
                              <span className="text-[#95A4BA]/50" aria-hidden="true">
                                ·
                              </span>
                              <span className="text-[#95A4BA]">{alert.detectedAt}</span>
                            </div>
                            <p className="mt-1 text-xs font-medium text-[#F5F7FC] leading-snug">
                              {alert.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#95A4BA] line-clamp-1">
                              {alert.location}
                            </p>
                          </button>

                          {!alert.read && (
                            <button
                              type="button"
                              onClick={() => onMarkAlertRead(alert.id)}
                              className="shrink-0 text-[11px] font-medium text-[#398BFF] hover:text-[#20D9E8] px-1.5 py-0.5 rounded"
                            >
                              Read
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-[#95A4BA]/12 p-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      onNavigate('supply-intelligence');
                      setNotificationsOpen(false);
                    }}
                    className="w-full rounded-xl bg-[#172337] py-2 text-xs font-medium text-[#F5F7FC] hover:bg-[#1E2E47] transition-colors"
                  >
                    Open Supply Intelligence Console
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* User Avatar & Profile Menu */}
        <div ref={profileContainerRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotificationsOpen(false);
            }}
            aria-label="Open profile menu"
            aria-expanded={profileOpen}
            className="flex items-center gap-2.5 rounded-xl border border-[#95A4BA]/15 bg-[#0D1320] pl-1.5 pr-2.5 py-1 hover:border-[#398BFF]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF]"
          >
            {!avatarError ? (
              <img
                src={avatarUrl}
                alt={`${displayName}, ${activeRole}`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarError(true)}
                className="h-8 w-8 rounded-lg object-cover border border-[#95A4BA]/20"
              />
            ) : (
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#172337] text-xs font-semibold text-[#20D9E8]">
                {initials}
              </div>
            )}
            <div className="hidden md:block text-left leading-tight max-w-[136px]">
              <p className="text-xs font-semibold text-[#F5F7FC] whitespace-nowrap truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-[#95A4BA] whitespace-nowrap truncate">
                {activeRole}
              </p>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-[#95A4BA] hidden sm:block" />
          </button>

          <AnimatePresence>
            {profileOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16 }}
                className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-white/[0.1] bg-[#0D1424]/95 p-2 shadow-2xl backdrop-blur-2xl"
              >
                <div className="px-3 py-2 border-b border-white/[0.08] mb-1.5">
                  <p className="text-xs font-semibold text-[#F5F7FC] truncate">
                    {displayName}
                  </p>
                  <p className="text-[11px] text-[#95A4BA] truncate">
                    {displayEmail}
                  </p>
                  <p className="mt-1 text-[10px] font-mono text-[#21D69A]">
                    Verified Google Session · {activeRole}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const idx = ROLE_CYCLE.indexOf(activeRole);
                    const next = ROLE_CYCLE[(idx + 1) % ROLE_CYCLE.length];
                    onSwitchRole?.(next);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[#F5F7FC] hover:bg-white/[0.06] transition-colors"
                >
                  <User className="h-3.5 w-3.5 text-[#20D9E8]" />
                  <span>Switch Role View</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[#F5F7FC] hover:bg-white/[0.06] transition-colors"
                >
                  <Settings className="h-3.5 w-3.5 text-[#398BFF]" />
                  <span>Command Preferences</span>
                </button>

                {onSignOut && (
                  <div className="mt-1.5 pt-1.5 border-t border-white/[0.08]">
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-[#FF5675] hover:bg-[#FF5675]/10 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      </div>
    </header>
  );
}
