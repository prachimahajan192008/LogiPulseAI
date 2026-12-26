import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  BarChart3,
  Clock,
  Command,
  LayoutDashboard,
  Package,
  Route,
  Search,
  Settings,
  ShieldAlert,
  TrendingUp,
  X,
} from 'lucide-react';
import type {
  FleetRoute,
  PageId,
  RiskAlert,
  ShipmentRecord,
} from '../../types/logistics';

interface CommandMenuProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (page: PageId) => void;
  onInspectShipment: (shipmentId: string) => void;
  shipments: ShipmentRecord[];
  routes: FleetRoute[];
  alerts: RiskAlert[];
}

const PAGES: Array<{ id: PageId; label: string; hint: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview Command', hint: 'Hero, Bento KPIs & Live Pune Map', icon: LayoutDashboard },
  { id: 'route-optimizer', label: 'Route Optimizer', hint: '2-Opt multi-vehicle route solver', icon: Route },
  { id: 'eta-predictor', label: 'ETA Predictor', hint: 'Traffic & delay risk simulation', icon: Clock },
  { id: 'demand-forecasting', label: 'Demand Forecasting', hint: 'SKU projections & restock', icon: TrendingUp },
  { id: 'supply-intelligence', label: 'Supply Intelligence', hint: 'Critical alerts & mitigations', icon: ShieldAlert },
  { id: 'shipment-tracking', label: 'Shipment Tracking', hint: 'Full Pune dispatch ledger', icon: Package },
  { id: 'analytics', label: 'Operational Analytics', hint: 'SLA & fleet efficiency charts', icon: BarChart3 },
  { id: 'settings', label: 'Settings', hint: 'Units, map style & alert thresholds', icon: Settings },
];

export function CommandMenu({
  open,
  onClose,
  onNavigate,
  onInspectShipment,
  shipments,
  routes,
  alerts,
}: CommandMenuProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && open) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const q = query.trim().toLowerCase();

  const filteredPages = useMemo(
    () =>
      PAGES.filter(
        (p) =>
          !q ||
          p.label.toLowerCase().includes(q) ||
          p.hint.toLowerCase().includes(q)
      ),
    [q]
  );

  const filteredShipments = useMemo(
    () =>
      shipments
        .filter(
          (s) =>
            !q ||
            s.id.toLowerCase().includes(q) ||
            s.customer.toLowerCase().includes(q) ||
            s.destinationArea.toLowerCase().includes(q)
        )
        .slice(0, 4),
    [shipments, q]
  );

  const filteredAlerts = useMemo(
    () =>
      alerts
        .filter(
          (a) =>
            !q ||
            a.title.toLowerCase().includes(q) ||
            a.location.toLowerCase().includes(q)
        )
        .slice(0, 3),
    [alerts, q]
  );

  const filteredRoutes = useMemo(
    () =>
      routes
        .filter(
          (r) =>
            !q ||
            r.name.toLowerCase().includes(q) ||
            r.vehicleId.toLowerCase().includes(q)
        )
        .slice(0, 3),
    [routes, q]
  );

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-[800] flex items-start justify-center pt-[10vh] px-4"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#05070D]/80 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-white/[0.12] bg-[#0B111E]/95 backdrop-blur-xl shadow-[0_32px_90px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.08)]"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] px-4 py-3.5">
              <Search className="h-4 w-4 text-[#20D9E8] shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to workspace, shipment ID, Pune hub, or alert..."
                aria-label="Command palette search"
                className="flex-1 bg-transparent text-sm text-[#F5F7FC] placeholder:text-[#95A4BA]/70 focus:outline-none"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close command palette"
                className="flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 text-[#95A4BA] hover:text-[#F5F7FC]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="max-h-[420px] overflow-y-auto p-2 space-y-3">
              {filteredPages.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                    Workspaces
                  </p>
                  <div className="space-y-0.5">
                    {filteredPages.map((p) => {
                      const Icon = p.icon;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => {
                            onNavigate(p.id);
                            onClose();
                          }}
                          className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/[0.06] transition-colors"
                        >
                          <span className="flex items-center gap-2.5">
                            <Icon className="h-4 w-4 text-[#20D9E8]" />
                            <span className="font-medium text-[#F5F7FC]">
                              {p.label}
                            </span>
                          </span>
                          <span className="text-[11px] text-[#95A4BA] hidden sm:inline">
                            {p.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {filteredShipments.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                    Pune Shipments
                  </p>
                  <div className="space-y-0.5">
                    {filteredShipments.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => {
                          onInspectShipment(s.id);
                          onClose();
                        }}
                        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/[0.06] transition-colors"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Package className="h-3.5 w-3.5 text-[#398BFF] shrink-0" />
                          <span className="font-mono text-[#F5F7FC]">{s.id}</span>
                          <span className="text-[#95A4BA] truncate">
                            {s.customer} · {s.destinationArea}
                          </span>
                        </span>
                        <span className="text-[11px] text-[#20D9E8] shrink-0">
                          {s.status}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {filteredRoutes.length > 0 && q.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                    Active Corridors
                  </p>
                  {filteredRoutes.map((r) => (
                    <button
                      key={r.id}
                      type="button"
                      onClick={() => {
                        onNavigate('overview');
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/[0.06] transition-colors"
                    >
                      <span className="text-[#F5F7FC] font-medium">{r.name}</span>
                      <span className="font-mono text-[#95A4BA]">{r.vehicleId}</span>
                    </button>
                  ))}
                </div>
              )}

              {filteredAlerts.length > 0 && q.length > 0 && (
                <div>
                  <p className="px-2.5 py-1 text-[11px] font-medium text-[#95A4BA]">
                    Supply Alerts
                  </p>
                  {filteredAlerts.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => {
                        onNavigate('supply-intelligence');
                        onClose();
                      }}
                      className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs hover:bg-white/[0.06] transition-colors"
                    >
                      <span className="text-[#F5F7FC] truncate">{a.title}</span>
                      <span className="text-[11px] text-[#FF5675] shrink-0">
                        {a.severity}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-white/[0.07] bg-white/[0.02] px-4 py-2 text-[11px] text-[#95A4BA]">
              <span className="inline-flex items-center gap-1.5">
                <Command className="h-3 w-3 text-[#20D9E8]" />
                Quick Command Navigation
              </span>
              <span className="font-mono">ESC to close</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
