import { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { ANALYTICS_SERIES } from '../data/puneNetworkData';

export function AnalyticsPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D'>('7D');
  const data = ANALYTICS_SERIES[range];

  const handleExportCsv = () => {
    const header = 'Period,OnTimePct,AvgMinutes,Deliveries\n';
    const rows = data.deliveryPerformance
      .map((r) => `${r.period},${r.onTimePct},${r.avgMinutes},${r.deliveries}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `logipulse-analytics-${range.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
            Operational Analytics
          </h1>
          <p className="mt-1 text-sm text-[#95A4BA]">
            SLA adherence, Pune hub throughput, and vehicle fleet cost efficiency
            across time horizons.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div
            role="group"
            aria-label="Analytics timeframe"
            className="flex items-center gap-1 rounded-xl border border-[#95A4BA]/18 bg-[#0D1320] p-1"
          >
            {(['7D', '30D', '90D'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  range === r
                    ? 'bg-[#398BFF] text-white'
                    : 'text-[#95A4BA] hover:text-[#F5F7FC]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#95A4BA]/18 bg-[#111B2B] px-3.5 py-2 text-xs font-semibold text-[#F5F7FC] hover:border-[#20D9E8]/50 transition-colors"
          >
            <Download className="h-3.5 w-3.5 text-[#20D9E8]" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* On-Time SLA Performance */}
        <section className="xl:col-span-7 rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#F5F7FC]">
              On-Time Delivery Rate (%)
            </h2>
            <p className="text-xs text-[#95A4BA]">
              Percentage of Pune shipments delivered within scheduled SLA window ({range})
            </p>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.deliveryPerformance}>
                <defs>
                  <linearGradient id="slaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#21D69A" stopOpacity={0.32} />
                    <stop offset="100%" stopColor="#21D69A" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(149,164,186,0.1)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis dataKey="period" stroke="#95A4BA" fontSize={11} tickLine={false} />
                <YAxis
                  domain={[88, 100]}
                  stroke="#95A4BA"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1320',
                    border: '1px solid rgba(149,164,186,0.25)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="onTimePct"
                  name="On-Time %"
                  stroke="#21D69A"
                  strokeWidth={2.5}
                  fill="url(#slaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Fleet Utilization & Cost per Km */}
        <section className="xl:col-span-5 rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#F5F7FC]">
              Fleet Utilization by Vehicle Class (%)
            </h2>
            <p className="text-xs text-[#95A4BA]">
              Average payload utilization and ₹/km operating cost
            </p>
          </div>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.costPerKm}>
                <CartesianGrid
                  stroke="rgba(149,164,186,0.1)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis
                  dataKey="vehicleClass"
                  stroke="#95A4BA"
                  fontSize={11}
                  tickLine={false}
                />
                <YAxis
                  stroke="#95A4BA"
                  fontSize={11}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1320',
                    border: '1px solid rgba(149,164,186,0.25)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="utilizationPct"
                  name="Utilization %"
                  fill="#398BFF"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="costInr"
                  name="Cost ₹/km"
                  fill="#20D9E8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Pune Hub Throughput */}
        <section className="xl:col-span-12 rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-5">
          <div className="mb-4">
            <h2 className="text-sm font-semibold text-[#F5F7FC]">
              Regional Hub Throughput — Dispatched vs. Delivered
            </h2>
            <p className="text-xs text-[#95A4BA]">
              Order completion balance across major Pune metropolitan logistics
              nodes ({range})
            </p>
          </div>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.hubThroughput}>
                <CartesianGrid
                  stroke="rgba(149,164,186,0.1)"
                  strokeDasharray="3 3"
                  vertical={false}
                />
                <XAxis dataKey="hub" stroke="#95A4BA" fontSize={11} tickLine={false} />
                <YAxis stroke="#95A4BA" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0D1320',
                    border: '1px solid rgba(149,164,186,0.25)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="dispatched"
                  name="Dispatched"
                  fill="#9875FF"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="delivered"
                  name="Delivered"
                  fill="#20D9E8"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </div>
  );
}
