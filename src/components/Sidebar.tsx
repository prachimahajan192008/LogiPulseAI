import { AnimatePresence, motion } from 'framer-motion';
import {
  Activity,
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Clock,
  Command,
  LayoutDashboard,
  Package,
  Route,
  Settings,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import type { PageId } from '../types/logistics';

interface NavItem {
  id: PageId;
  label: string;
  icon: typeof LayoutDashboard;
  badgeCount?: number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  criticalAlertsCount: number;
  onOpenCommandMenu: () => void;
}

/**
 * 21st.dev Wensity-inspired Liquid-Glass Animated Collapsible Sidebar:
 * Floating rounded obsidian glass rail with categorized navigation groups,
 * quick Command-K launcher, spring-animated active pill indicator, and icon-rail tooltips.
 */
export function Sidebar({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  criticalAlertsCount,
  onOpenCommandMenu,
}: SidebarProps) {
  const navGroups: NavGroup[] = [
    {
      label: 'Command',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'route-optimizer', label: 'Route Optimizer', icon: Route },
        { id: 'eta-predictor', label: 'ETA Predictor', icon: Clock },
      ],
    },
    {
      label: 'Intelligence',
      items: [
        { id: 'demand-forecasting', label: 'Demand Forecasting', icon: TrendingUp },
        {
          id: 'supply-intelligence',
          label: 'Supply Intelligence',
          icon: ShieldAlert,
          badgeCount: criticalAlertsCount,
        },
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
      ],
    },
    {
      label: 'Operations',
      items: [
        { id: 'shipment-tracking', label: 'Shipment Tracking', icon: Package },
        { id: 'settings', label: 'Settings', icon: Settings },
      ],
    },
  ];

  const handleNavClick = (page: PageId) => {
    onSelectPage(page);
    onCloseMobile();
  };

  const renderBrand = (isCollapsed: boolean) => (
    <div className="flex items-center justify-between px-3.5 h-16 border-b border-white/[0.07] shrink-0">
      <button
        type="button"
        onClick={() => handleNavClick('overview')}
        className="flex items-center gap-3 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF] rounded-xl"
        aria-label="LOGIPULSE AI Home"
      >
        <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#398BFF] via-[#2BB6F0] to-[#20D9E8] text-[#060911] shadow-[0_0_24px_rgba(32,217,232,0.38),inset_0_1px_1px_rgba(255,255,255,0.5)]">
          <Activity className="h-5 w-5 stroke-[2.5]" aria-hidden="true" />
        </div>
        <AnimatePresence initial={false}>
          {!isCollapsed && (
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={{ duration: 0.18 }}
              className="min-w-0 overflow-hidden"
            >
              <span className="block font-display text-[15px] font-bold tracking-tight text-[#F5F7FC] whitespace-nowrap">
                LOGIPULSE <span className="text-[#20D9E8]">AI</span>
              </span>
              <span className="block text-[11px] text-[#95A4BA] whitespace-nowrap truncate">
                Pune Command Hub
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </button>

      {mobileOpen && (
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-[#95A4BA] hover:text-[#F5F7FC]"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );

  const renderQuickCommand = (isCollapsed: boolean) => (
    <div className="px-3 pt-3 pb-1 shrink-0">
      <button
        type="button"
        onClick={() => {
          onOpenCommandMenu();
          onCloseMobile();
        }}
        aria-label="Open command palette"
        className={`flex w-full items-center rounded-xl border border-white/[0.08] bg-white/[0.03] text-xs text-[#95A4BA] hover:border-[#20D9E8]/35 hover:bg-white/[0.06] hover:text-[#F5F7FC] transition-colors ${
          isCollapsed ? 'justify-center h-9 px-0' : 'justify-between px-3 py-2'
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <Command className="h-3.5 w-3.5 text-[#20D9E8] shrink-0" />
          {!isCollapsed && <span>Quick Jump</span>}
        </span>
        {!isCollapsed && (
          <kbd className="font-mono text-[10px] text-[#95A4BA]/80">⌘K</kbd>
        )}
      </button>
    </div>
  );

  const renderNavList = (isCollapsed: boolean, layoutPrefix: string) => (
    <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
      {navGroups.map((group, gIdx) => (
        <div key={group.label}>
          {!isCollapsed ? (
            <p className="px-3 mb-1.5 text-[11px] font-medium text-[#95A4BA]/65">
              {group.label}
            </p>
          ) : (
            gIdx > 0 && (
              <div className="mx-2 my-2 h-px bg-white/[0.07]" aria-hidden="true" />
            )
          )}

          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activePage === item.id;

              return (
                <div key={item.id} className="relative group">
                  <button
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    aria-label={isCollapsed ? item.label : undefined}
                    className={`relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF] ${
                      isActive
                        ? 'text-[#F5F7FC]'
                        : 'text-[#95A4BA] hover:text-[#F5F7FC] hover:bg-white/[0.04]'
                    } ${isCollapsed ? 'justify-center px-0 h-10' : ''}`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId={`${layoutPrefix}-wensity-active-bg`}
                        transition={{ type: 'spring', stiffness: 390, damping: 32 }}
                        className="absolute inset-0 rounded-xl bg-gradient-to-r from-[#398BFF]/18 via-[#20D9E8]/10 to-transparent border border-[#398BFF]/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]"
                      />
                    )}
                    {isActive && (
                      <motion.div
                        layoutId={`${layoutPrefix}-wensity-active-bar`}
                        transition={{ type: 'spring', stiffness: 390, damping: 32 }}
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-gradient-to-b from-[#398BFF] to-[#20D9E8] shadow-[0_0_12px_rgba(32,217,232,0.85)]"
                      />
                    )}

                    <Icon
                      className={`relative z-10 h-[17px] w-[17px] shrink-0 transition-colors ${
                        isActive
                          ? 'text-[#20D9E8]'
                          : 'text-[#95A4BA] group-hover:text-[#F5F7FC]'
                      }`}
                      aria-hidden="true"
                    />

                    {!isCollapsed && (
                      <span className="relative z-10 flex-1 text-left whitespace-nowrap truncate">
                        {item.label}
                      </span>
                    )}

                    {!isCollapsed &&
                      item.badgeCount !== undefined &&
                      item.badgeCount > 0 && (
                        <span className="relative z-10 font-mono text-[11px] font-semibold tabular-nums text-[#FF5675]">
                          {item.badgeCount}
                        </span>
                      )}
                  </button>

                  {/* Hover tooltip when collapsed */}
                  {isCollapsed && (
                    <div
                      role="tooltip"
                      className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 rounded-xl border border-white/[0.14] bg-[#0B111E]/95 px-3 py-1.5 text-xs font-medium text-[#F5F7FC] opacity-0 backdrop-blur-xl shadow-2xl transition-opacity duration-150 group-hover:opacity-100 whitespace-nowrap"
                    >
                      {item.label}
                      {item.badgeCount ? ` (${item.badgeCount})` : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <>
      {/* Desktop Floating Wensity Liquid-Glass Sidebar */}
      <div className="hidden lg:block p-2.5 pr-0 sticky top-0 h-screen shrink-0 z-30">
        <motion.aside
          initial={false}
          animate={{ width: collapsed ? 72 : 252 }}
          transition={{ type: 'spring', stiffness: 320, damping: 32 }}
          className="relative flex flex-col h-full rounded-2xl border border-white/[0.08] bg-[#0B111E]/88 backdrop-blur-xl shadow-[0_20px_60px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-visible"
        >
          {renderBrand(collapsed)}
          {renderQuickCommand(collapsed)}
          {renderNavList(collapsed, 'desktop')}

          {/* Footer Network Dock & Collapse Button */}
          <div className="border-t border-white/[0.07] p-3 space-y-2.5">
            {!collapsed && (
              <div className="px-3 py-2.5 rounded-xl bg-white/[0.025] border border-white/[0.07]">
                <p className="text-[11px] text-[#95A4BA]">Region Network</p>
                <p className="mt-0.5 text-xs font-semibold text-[#F5F7FC]">
                  Pune · Maharashtra
                </p>
                <p className="mt-0.5 text-[11px] text-[#20D9E8] font-mono tabular-nums">
                  3 Hubs · 10 Zones Active
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs font-medium text-[#95A4BA] transition-colors hover:border-[#20D9E8]/35 hover:bg-white/[0.06] hover:text-[#F5F7FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF]"
            >
              {collapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <>
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  <span className="whitespace-nowrap">Collapse Rail</span>
                </>
              )}
            </button>
          </div>
        </motion.aside>
      </div>

      {/* Mobile Slide-Over Glass Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={onCloseMobile}
              className="fixed inset-0 bg-[#05070D]/80 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed inset-y-2 left-2 flex w-[268px] max-w-[84vw] flex-col rounded-2xl border border-white/[0.12] bg-[#0B111E]/95 backdrop-blur-xl shadow-2xl"
            >
              {renderBrand(false)}
              {renderQuickCommand(false)}
              {renderNavList(false, 'mobile')}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
