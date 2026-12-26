import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertOctagon,
  AlertTriangle,
  Check,
  CheckCircle2,
  Eye,
  Info,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { RiskAlert } from '../types/logistics';
import { SpotlightCard } from '../components/ui/SpotlightCard';

interface SupplyIntelligencePageProps {
  alerts: RiskAlert[];
  onMarkRead: (id: string) => void;
  onApplyMitigation: (id: string, actionText: string) => void;
}

export function SupplyIntelligencePage({
  alerts,
  onMarkRead,
  onApplyMitigation,
}: SupplyIntelligencePageProps) {
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState<
    'All' | 'Critical' | 'Medium' | 'Low'
  >('All');
  const [categoryFilter, setCategoryFilter] = useState<
    'All' | RiskAlert['category']
  >('All');
  const [selectedAlertId, setSelectedAlertId] = useState<string | null>(null);

  const selectedAlert = useMemo(
    () => alerts.find((a) => a.id === selectedAlertId) ?? null,
    [alerts, selectedAlertId]
  );

  const counts = useMemo(
    () => ({
      critical: alerts.filter((a) => a.severity === 'Critical' && !a.mitigated)
        .length,
      medium: alerts.filter((a) => a.severity === 'Medium' && !a.mitigated).length,
      low: alerts.filter((a) => a.severity === 'Low' && !a.mitigated).length,
      mitigated: alerts.filter((a) => a.mitigated).length,
    }),
    [alerts]
  );

  const filteredAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return alerts.filter((a) => {
      if (severityFilter !== 'All' && a.severity !== severityFilter) return false;
      if (categoryFilter !== 'All' && a.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.location.toLowerCase().includes(q) ||
        a.affectedEntity.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q)
      );
    });
  }, [alerts, search, severityFilter, categoryFilter]);

  const topCriticalAlerts = useMemo(
    () =>
      alerts
        .filter((a) => a.severity === 'Critical' && !a.mitigated)
        .slice(0, 3),
    [alerts]
  );

  const severityMeta = (sev: RiskAlert['severity']) => {
    if (sev === 'Critical') {
      return { color: '#FF5675', icon: AlertOctagon };
    }
    if (sev === 'Medium') {
      return { color: '#FFB454', icon: AlertTriangle };
    }
    return { color: '#20D9E8', icon: Info };
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
          Supply Intelligence
        </h1>
        <p className="mt-1 text-sm text-[#95A4BA]">
          Monitor delayed shipments, inventory shortages, and high-demand Pune
          zones with actionable mitigation workflows.
        </p>
      </div>

      {/* Risk Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#FF5675]/28 bg-[#111B2B] p-4">
          <span className="text-xs text-[#95A4BA]">Critical Risk Alerts</span>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#FF5675] tabular-nums">
            {counts.critical}
          </p>
          <p className="mt-0.5 text-[11px] text-[#95A4BA]">
            Requires immediate action
          </p>
        </div>

        <div className="rounded-2xl border border-[#FFB454]/22 bg-[#111B2B] p-4">
          <span className="text-xs text-[#95A4BA]">Medium Risk Alerts</span>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#FFB454] tabular-nums">
            {counts.medium}
          </p>
          <p className="mt-0.5 text-[11px] text-[#95A4BA]">
            Monitor within shift
          </p>
        </div>

        <div className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-4">
          <span className="text-xs text-[#95A4BA]">Low Risk Advisories</span>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#20D9E8] tabular-nums">
            {counts.low}
          </p>
          <p className="mt-0.5 text-[11px] text-[#95A4BA]">
            Informational watchlist
          </p>
        </div>

        <div className="rounded-2xl border border-[#21D69A]/22 bg-[#111B2B] p-4">
          <span className="text-xs text-[#95A4BA]">Mitigated Today</span>
          <p className="mt-1.5 font-mono text-2xl font-bold text-[#21D69A] tabular-nums">
            {counts.mitigated}
          </p>
          <p className="mt-0.5 text-[11px] text-[#95A4BA]">
            Resolved via command actions
          </p>
        </div>
      </div>

      {/* Priority Critical Alert Cards */}
      {topCriticalAlerts.length > 0 && (
        <section aria-label="Critical priority alerts">
          <h2 className="text-xs font-semibold text-[#95A4BA] mb-3">
            Priority Critical Alerts
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {topCriticalAlerts.map((alert, idx) => (
              <SpotlightCard
                key={alert.id}
                spotlightColor="rgba(255, 86, 117, 0.16)"
                delay={idx * 0.05}
                className="flex flex-col justify-between border-[#FF5675]/30 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#FF5675]">
                      <AlertOctagon className="h-3.5 w-3.5" />
                      Critical
                    </span>
                    <span className="font-mono text-[11px] text-[#95A4BA]">
                      {alert.detectedAt}
                    </span>
                  </div>
                  <h3 className="mt-2 text-sm font-semibold text-[#F5F7FC] leading-snug">
                    {alert.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[#95A4BA] leading-relaxed">
                    {alert.impactSummary}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 pt-3 border-t border-white/[0.08]">
                  <span className="font-mono text-[11px] text-[#95A4BA] truncate">
                    {alert.affectedEntity}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onMarkRead(alert.id);
                      setSelectedAlertId(alert.id);
                    }}
                    className="shrink-0 rounded-lg bg-[#FF5675]/15 px-3 py-1.5 text-xs font-semibold text-[#FF5675] hover:bg-[#FF5675]/25 transition-colors"
                  >
                    Inspect &amp; Act
                  </button>
                </div>
              </SpotlightCard>
            ))}
          </div>
        </section>
      )}

      {/* Search, Filters & Risk Monitoring Table */}
      <section className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#95A4BA]/12 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#95A4BA]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter alerts by SKU, shipment, corridor..."
              aria-label="Filter supply intelligence alerts"
              className="w-full rounded-xl border border-[#95A4BA]/18 bg-[#0D1320] pl-9 pr-3 py-2 text-xs text-[#F5F7FC] placeholder:text-[#95A4BA]/70 focus:border-[#398BFF] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Severity Filter */}
            <div
              role="group"
              aria-label="Filter by severity"
              className="flex items-center gap-1 rounded-xl border border-[#95A4BA]/15 bg-[#0D1320] p-1"
            >
              {(['All', 'Critical', 'Medium', 'Low'] as const).map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                    severityFilter === sev
                      ? 'bg-[#172337] text-[#F5F7FC]'
                      : 'text-[#95A4BA] hover:text-[#F5F7FC]'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>

            {/* Category Filter */}
            <select
              value={categoryFilter}
              onChange={(e) =>
                setCategoryFilter(
                  e.target.value as 'All' | RiskAlert['category']
                )
              }
              aria-label="Filter by alert category"
              className="rounded-xl border border-[#95A4BA]/18 bg-[#0D1320] px-3 py-2 text-xs font-medium text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              <option value="All">All Categories</option>
              <option value="Delayed Shipments">Delayed Shipments</option>
              <option value="Inventory Shortages">Inventory Shortages</option>
              <option value="High-Demand Locations">High-Demand Locations</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#95A4BA]/12 bg-[#0D1320]/70 text-[11px] font-semibold text-[#95A4BA]">
                <th className="py-3 pl-4 pr-3">Severity</th>
                <th className="py-3 px-3">Alert &amp; Location</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Entity</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#95A4BA]/10 text-xs">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-[#95A4BA]"
                  >
                    No supply alerts match your current filters.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((alert) => {
                  const meta = severityMeta(alert.severity);
                  const Icon = meta.icon;
                  return (
                    <tr
                      key={alert.id}
                      className={`transition-colors hover:bg-[#172337]/55 ${
                        !alert.read ? 'bg-[#172337]/25' : ''
                      }`}
                    >
                      <td className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                        <span
                          className="inline-flex items-center gap-1.5 font-semibold"
                          style={{ color: meta.color }}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {alert.severity}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 max-w-xs">
                        <p className="font-medium text-[#F5F7FC]">
                          {alert.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#95A4BA]">
                          {alert.location} · {alert.detectedAt}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-[#95A4BA]">
                        {alert.category}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap font-mono text-[#F5F7FC]">
                        {alert.affectedEntity}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {alert.mitigated ? (
                          <span className="inline-flex items-center gap-1 text-[#21D69A] font-medium">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mitigated
                          </span>
                        ) : alert.read ? (
                          <span className="text-[#95A4BA]">Reviewed</span>
                        ) : (
                          <span className="text-[#20D9E8] font-medium">Unread</span>
                        )}
                      </td>
                      <td className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {!alert.read && (
                            <button
                              type="button"
                              onClick={() => onMarkRead(alert.id)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#95A4BA]/20 px-2.5 py-1 text-[11px] font-medium text-[#95A4BA] hover:border-[#398BFF]/40 hover:text-[#F5F7FC]"
                            >
                              <Check className="h-3 w-3" />
                              Mark read
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onMarkRead(alert.id);
                              setSelectedAlertId(alert.id);
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#172337] px-2.5 py-1 text-[11px] font-medium text-[#F5F7FC] hover:bg-[#398BFF] transition-colors"
                          >
                            <Eye className="h-3 w-3" />
                            View details
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Alert Detail & Recommended Actions Modal */}
      <AnimatePresence>
        {selectedAlert && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Alert details for ${selectedAlert.title}`}
            className="fixed inset-0 z-[700] flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedAlertId(null)}
              className="fixed inset-0 bg-[#080B12]/80 backdrop-blur-xs"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.2 }}
              className="relative z-10 w-full max-w-xl rounded-2xl border border-[#95A4BA]/22 bg-[#0D1320] p-6 shadow-2xl space-y-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className="font-semibold"
                      style={{ color: severityMeta(selectedAlert.severity).color }}
                    >
                      {selectedAlert.severity} Severity
                    </span>
                    <span className="text-[#95A4BA]/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#95A4BA]">{selectedAlert.category}</span>
                  </div>
                  <h2 className="mt-1.5 font-display text-lg font-bold text-[#F5F7FC]">
                    {selectedAlert.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#95A4BA]">
                    {selectedAlert.location} · {selectedAlert.affectedEntity}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setSelectedAlertId(null)}
                  aria-label="Close alert modal"
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#95A4BA]/15 bg-[#111B2B] text-[#95A4BA] hover:text-[#F5F7FC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-3 rounded-xl border border-[#95A4BA]/14 bg-[#111B2B] p-4 text-xs">
                <div>
                  <span className="text-[#95A4BA] block">Operational Impact</span>
                  <p className="mt-1 text-[#F5F7FC] leading-relaxed">
                    {selectedAlert.impactSummary}
                  </p>
                </div>
                <div className="pt-2 border-t border-[#95A4BA]/12">
                  <span className="text-[#95A4BA] block">Detected Root Cause</span>
                  <p className="mt-1 text-[#F5F7FC] leading-relaxed">
                    {selectedAlert.rootCause}
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold text-[#95A4BA] mb-2.5">
                  Recommended Mitigation Actions
                </h3>
                <div className="space-y-2">
                  {selectedAlert.recommendedActions.map((act, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#95A4BA]/14 bg-[#111B2B] px-3.5 py-2.5"
                    >
                      <span className="text-xs text-[#F5F7FC]">{act}</span>
                      <button
                        type="button"
                        disabled={selectedAlert.mitigated}
                        onClick={() => {
                          onApplyMitigation(selectedAlert.id, act);
                        }}
                        className="shrink-0 rounded-lg bg-[#398BFF]/15 px-3 py-1.5 text-[11px] font-semibold text-[#20D9E8] hover:bg-[#398BFF]/30 disabled:opacity-45 transition-colors"
                      >
                        {selectedAlert.mitigated ? 'Applied' : 'Execute'}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {selectedAlert.mitigated && (
                <div className="flex items-center gap-2 rounded-xl border border-[#21D69A]/35 bg-[#21D69A]/10 px-3.5 py-2.5 text-xs font-medium text-[#21D69A]">
                  <ShieldCheck className="h-4 w-4 shrink-0" />
                  <span>Mitigation workflow active and logged to operations feed.</span>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
