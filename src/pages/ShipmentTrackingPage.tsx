import { useMemo, useState } from 'react';
import { Clock, Eye, Search, Truck } from 'lucide-react';
import type { ShipmentRecord, ShipmentStatus } from '../types/logistics';

interface ShipmentTrackingPageProps {
  shipments: ShipmentRecord[];
  onInspectShipment: (shipmentId: string) => void;
  onPredictEta: (shipmentId: string) => void;
}

const STATUS_TABS: Array<'All' | ShipmentStatus> = [
  'All',
  'In Transit',
  'Delayed',
  'Delivered',
  'Scheduled',
];

export function ShipmentTrackingPage({
  shipments,
  onInspectShipment,
  onPredictEta,
}: ShipmentTrackingPageProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | ShipmentStatus>('All');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shipments.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.id.toLowerCase().includes(q) ||
        s.customer.toLowerCase().includes(q) ||
        s.destination.toLowerCase().includes(q) ||
        s.vehicleId.toLowerCase().includes(q) ||
        s.driver.toLowerCase().includes(q)
      );
    });
  }, [shipments, statusFilter, search]);

  const statusColor = (st: ShipmentStatus) => {
    switch (st) {
      case 'In Transit':
        return 'text-[#20D9E8]';
      case 'Delivered':
        return 'text-[#21D69A]';
      case 'Delayed':
        return 'text-[#FF5675]';
      default:
        return 'text-[#95A4BA]';
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
          Shipment Tracking
        </h1>
        <p className="mt-1 text-sm text-[#95A4BA]">
          End-to-end Pune dispatch ledger with vehicle telemetry, transit
          progress, and direct ETA prediction drill-downs.
        </p>
      </div>

      <section className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-[#95A4BA]/12 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#95A4BA]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Shipment ID, customer, vehicle, driver..."
              aria-label="Search shipments"
              className="w-full rounded-xl border border-[#95A4BA]/18 bg-[#0D1320] pl-9 pr-3 py-2 text-xs text-[#F5F7FC] placeholder:text-[#95A4BA]/70 focus:border-[#398BFF] focus:outline-none"
            />
          </div>

          <div
            role="group"
            aria-label="Filter shipments by status"
            className="flex flex-wrap items-center gap-1 rounded-xl border border-[#95A4BA]/15 bg-[#0D1320] p-1"
          >
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab
                    ? 'bg-[#172337] text-[#F5F7FC]'
                    : 'text-[#95A4BA] hover:text-[#F5F7FC]'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#95A4BA]/12 bg-[#0D1320]/70 text-[11px] font-semibold text-[#95A4BA]">
                <th className="py-3 pl-4 pr-3">Shipment</th>
                <th className="py-3 px-3">Route</th>
                <th className="py-3 px-3">Vehicle &amp; Driver</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Progress</th>
                <th className="py-3 px-3 text-right">Distance</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#95A4BA]/10 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#95A4BA]">
                    No shipments found matching your query.
                  </td>
                </tr>
              ) : (
                filtered.map((s) => (
                  <tr
                    key={s.id}
                    className="hover:bg-[#172337]/55 transition-colors"
                  >
                    <td className="py-3.5 pl-4 pr-3 whitespace-nowrap">
                      <span className="font-mono font-semibold text-[#F5F7FC] block">
                        {s.id}
                      </span>
                      <span className="text-[11px] text-[#95A4BA]">
                        {s.customer}
                      </span>
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="text-[#F5F7FC] block">
                        {s.origin} → {s.destinationArea}
                      </span>
                      <span className="text-[11px] text-[#95A4BA]">
                        {s.cargoCategory} · {s.stopsCount} stops
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[#F5F7FC]">
                        <Truck className="h-3.5 w-3.5 text-[#398BFF]" />
                        {s.vehicleId}
                      </span>
                      <span className="block text-[11px] text-[#95A4BA]">
                        {s.driver} · {s.vehicleType}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span className={`font-semibold ${statusColor(s.status)}`}>
                        {s.status}
                      </span>
                      <span className="block text-[11px] text-[#95A4BA] font-mono tabular-nums">
                        SLA {s.scheduledArrival}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 min-w-[130px]">
                      <div className="flex items-center justify-between text-[11px] font-mono tabular-nums mb-1">
                        <span className="text-[#95A4BA]">{s.traffic}</span>
                        <span className="text-[#F5F7FC]">{s.progressPct}%</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-[#172337] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            s.status === 'Delayed'
                              ? 'bg-[#FF5675]'
                              : s.status === 'Delivered'
                              ? 'bg-[#21D69A]'
                              : 'bg-[#20D9E8]'
                          }`}
                          style={{ width: `${s.progressPct}%` }}
                        />
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums text-[#F5F7FC] whitespace-nowrap">
                      {s.distanceKm.toFixed(1)} km
                    </td>
                    <td className="py-3.5 pl-3 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onPredictEta(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[#95A4BA]/20 px-2.5 py-1 text-[11px] font-medium text-[#20D9E8] hover:border-[#20D9E8]/50 transition-colors"
                        >
                          <Clock className="h-3 w-3" />
                          ETA
                        </button>
                        <button
                          type="button"
                          onClick={() => onInspectShipment(s.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#172337] px-2.5 py-1 text-[11px] font-medium text-[#F5F7FC] hover:bg-[#398BFF] transition-colors"
                        >
                          <Eye className="h-3 w-3" />
                          Manifest
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
