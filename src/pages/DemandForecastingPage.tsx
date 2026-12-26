import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Boxes,
  Calendar,
  CheckCircle2,
  PackagePlus,
  TrendingUp,
} from 'lucide-react';
import { FORECAST_LOCATIONS, FORECAST_SKUS } from '../data/puneNetworkData';
import { computeDemandForecast } from '../utils/logisticsMath';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { SpotlightCard } from '../components/ui/SpotlightCard';

interface DemandForecastingPageProps {
  inventoryOverrides: Record<string, number>;
  onScheduleRestock: (
    skuId: string,
    locationId: string,
    quantity: number,
    skuName: string,
    locationName: string
  ) => void;
}

const HORIZONS = [7, 14, 30, 60] as const;

export function DemandForecastingPage({
  inventoryOverrides,
  onScheduleRestock,
}: DemandForecastingPageProps) {
  const [selectedSkuId, setSelectedSkuId] = useState<string>(FORECAST_SKUS[0].id);
  const [selectedLocationId, setSelectedLocationId] = useState<string>(
    FORECAST_LOCATIONS[0].id
  );
  const [horizonDays, setHorizonDays] = useState<(typeof HORIZONS)[number]>(14);
  const [justRestockedMsg, setJustRestockedMsg] = useState<string | null>(null);

  const activeSku = useMemo(
    () => FORECAST_SKUS.find((s) => s.id === selectedSkuId) ?? FORECAST_SKUS[0],
    [selectedSkuId]
  );

  const activeLocation = useMemo(
    () =>
      FORECAST_LOCATIONS.find((l) => l.id === selectedLocationId) ??
      FORECAST_LOCATIONS[0],
    [selectedLocationId]
  );

  const overrideKey = `${activeSku.id}::${activeLocation.id}`;
  const currentOverride = inventoryOverrides[overrideKey];

  const forecast = useMemo(
    () =>
      computeDemandForecast(
        activeSku,
        activeLocation.id,
        horizonDays,
        currentOverride
      ),
    [activeSku, activeLocation.id, horizonDays, currentOverride]
  );

  const todayLabel = forecast.points.find((p) => p.dayIndex === 0)?.dateLabel;

  const riskColor =
    forecast.shortageRisk === 'Critical'
      ? '#FF5675'
      : forecast.shortageRisk === 'Moderate'
      ? '#FFB454'
      : '#21D69A';

  const handleRestock = () => {
    const qty = Math.max(250, forecast.recommendedReplenishment);
    onScheduleRestock(
      activeSku.id,
      activeLocation.id,
      qty,
      activeSku.name,
      activeLocation.name
    );
    setJustRestockedMsg(
      `Scheduled replenishment of +${qty.toLocaleString('en-IN')} units to ${activeLocation.name}.`
    );
    window.setTimeout(() => setJustRestockedMsg(null), 4000);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
            Demand Forecasting
          </h1>
          <p className="mt-1 text-sm text-[#95A4BA]">
            Predictive SKU demand modeling, regional hub stockout detection, and
            automated replenishment guidance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label
              htmlFor="forecast-product"
              className="block text-[11px] font-medium text-[#95A4BA] mb-1"
            >
              Product SKU
            </label>
            <select
              id="forecast-product"
              value={selectedSkuId}
              onChange={(e) => setSelectedSkuId(e.target.value)}
              className="rounded-xl border border-[#95A4BA]/20 bg-[#111B2B] px-3 py-2 text-xs font-medium text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              {FORECAST_SKUS.map((sku) => (
                <option key={sku.id} value={sku.id}>
                  {sku.sku} — {sku.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="forecast-location"
              className="block text-[11px] font-medium text-[#95A4BA] mb-1"
            >
              Pune Hub Location
            </label>
            <select
              id="forecast-location"
              value={selectedLocationId}
              onChange={(e) => setSelectedLocationId(e.target.value)}
              className="rounded-xl border border-[#95A4BA]/20 bg-[#111B2B] px-3 py-2 text-xs font-medium text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              {FORECAST_LOCATIONS.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-[11px] font-medium text-[#95A4BA] mb-1">
              Forecast Horizon
            </span>
            <div
              role="group"
              aria-label="Forecast horizon"
              className="flex items-center gap-1 rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] p-1"
            >
              {HORIZONS.map((h) => (
                <button
                  key={h}
                  type="button"
                  onClick={() => setHorizonDays(h)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-mono font-semibold transition-colors ${
                    horizonDays === h
                      ? 'bg-[#398BFF] text-white'
                      : 'text-[#95A4BA] hover:text-[#F5F7FC]'
                  }`}
                >
                  {h}D
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top Forecast KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <SpotlightCard spotlightColor="rgba(57, 139, 255, 0.16)" className="p-4" delay={0}>
          <div className="flex items-center justify-between text-xs text-[#95A4BA]">
            <span>Available Hub Inventory</span>
            <Boxes className="h-4 w-4 text-[#398BFF]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#F5F7FC]">
            <AnimatedCounter value={forecast.currentStock} suffix=" units" />
          </p>
          <p className="mt-1 text-xs text-[#95A4BA]">
            Safety buffer: <span className="font-mono">{activeSku.safetyStock}</span> units
          </p>
        </SpotlightCard>

        <SpotlightCard spotlightColor="rgba(32, 217, 232, 0.16)" className="p-4" delay={0.05}>
          <div className="flex items-center justify-between text-xs text-[#95A4BA]">
            <span>Projected {horizonDays}-Day Demand</span>
            <TrendingUp className="h-4 w-4 text-[#20D9E8]" />
          </div>
          <p className="mt-2 text-2xl font-bold text-[#20D9E8]">
            <AnimatedCounter value={forecast.projectedTotalDemand} suffix=" units" />
          </p>
          <p className="mt-1 text-xs text-[#95A4BA]">
            Avg <span className="font-mono">{forecast.avgDailyPredicted}</span> units/day · Peak{' '}
            {forecast.peakDemandDay}
          </p>
        </SpotlightCard>

        <SpotlightCard spotlightColor={`${riskColor}24`} className="p-4" delay={0.1}>
          <div className="flex items-center justify-between text-xs text-[#95A4BA]">
            <span>Inventory Coverage &amp; Risk</span>
            <AlertTriangle className="h-4 w-4" style={{ color: riskColor }} />
          </div>
          <p
            className="mt-2 font-mono text-2xl font-bold tabular-nums"
            style={{ color: riskColor }}
          >
            {forecast.daysOfCover} days · {forecast.shortageRisk}
          </p>
          <p className="mt-1 text-xs text-[#95A4BA]">
            {forecast.stockoutDayLabel
              ? `Projected stockout on ${forecast.stockoutDayLabel}`
              : 'Sufficient stock for selected horizon'}
          </p>
        </SpotlightCard>

        <SpotlightCard spotlightColor="rgba(152, 117, 255, 0.16)" className="p-4" delay={0.15}>
          <div className="flex items-center justify-between text-xs text-[#95A4BA]">
            <span>Lead Time &amp; Reorder Window</span>
            <Calendar className="h-4 w-4 text-[#9875FF]" />
          </div>
          <p className="mt-2 font-mono text-xl font-bold text-[#F5F7FC] tabular-nums">
            {forecast.reorderDateLabel}
          </p>
          <p className="mt-1 text-xs text-[#95A4BA]">
            Supplier lead time: {activeSku.leadTimeDays} days
          </p>
        </SpotlightCard>
      </div>

      {/* Main Interactive Historical vs Predicted Chart */}
      <motion.section
        key={`${selectedSkuId}-${selectedLocationId}-${horizonDays}`}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-sm font-semibold text-[#F5F7FC]">
              Historical vs. Predicted Daily Demand — {activeSku.name}
            </h2>
            <p className="text-xs text-[#95A4BA]">
              {activeLocation.name} · Solid blue shows historical actuals; dashed
              cyan with shaded envelope shows model forecast.
            </p>
          </div>

          <div className="flex items-center gap-5 text-xs text-[#95A4BA]">
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-5 bg-[#398BFF]" />
              Historical Actuals
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-0.5 w-5 border-t-2 border-dashed border-[#20D9E8]" />
              Predicted Demand
            </span>
            <span className="inline-flex items-center gap-2">
              <span className="h-2.5 w-4 rounded-xs bg-[#9875FF]/30 border border-[#9875FF]/50" />
              Confidence Range
            </span>
          </div>
        </div>

        <div className="h-[340px] sm:h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={forecast.points}
              margin={{ top: 24, right: 16, left: 0, bottom: 4 }}
            >
              <defs>
                <linearGradient id="histFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#398BFF" stopOpacity={0.25} />
                  <stop offset="100%" stopColor="#398BFF" stopOpacity={0.0} />
                </linearGradient>
                <linearGradient id="confFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#9875FF" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#20D9E8" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(149,164,186,0.1)"
                strokeDasharray="3 3"
                vertical={false}
              />
              <XAxis
                dataKey="dateLabel"
                stroke="#95A4BA"
                fontSize={11}
                tickLine={false}
                axisLine={{ stroke: 'rgba(149,164,186,0.18)' }}
                minTickGap={20}
              />
              <YAxis
                stroke="#95A4BA"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                width={44}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload;
                  return (
                    <div className="rounded-xl border border-[#95A4BA]/25 bg-[#0D1320]/95 p-3 shadow-2xl text-xs">
                      <p className="font-semibold text-[#F5F7FC] mb-1.5">
                        {label}{' '}
                        <span className="text-[#95A4BA] font-normal">
                          ({row.isForecast ? 'Forecast' : 'Historical'})
                        </span>
                      </p>
                      {row.historical !== null && (
                        <p className="flex items-center justify-between gap-4 text-[#398BFF] font-mono tabular-nums">
                          <span>Actual Units:</span>
                          <strong>{row.historical}</strong>
                        </p>
                      )}
                      {row.predicted !== null && (
                        <p className="flex items-center justify-between gap-4 text-[#20D9E8] font-mono tabular-nums">
                          <span>Predicted Units:</span>
                          <strong>{row.predicted}</strong>
                        </p>
                      )}
                      {row.upperBound !== null && row.lowerBound !== null && (
                        <p className="mt-1 flex items-center justify-between gap-4 text-[#95A4BA] font-mono tabular-nums text-[11px]">
                          <span>90% Band:</span>
                          <span>
                            {row.lowerBound} – {row.upperBound}
                          </span>
                        </p>
                      )}
                    </div>
                  );
                }}
              />
              {todayLabel && (
                <ReferenceLine
                  x={todayLabel}
                  stroke="#9875FF"
                  strokeDasharray="4 4"
                  label={{
                    value: 'Today',
                    position: 'top',
                    fill: '#9875FF',
                    fontSize: 11,
                  }}
                />
              )}
              <Area
                type="monotone"
                dataKey="upperBound"
                stroke="none"
                fill="url(#confFill)"
                isAnimationActive={true}
                animationDuration={750}
              />
              <Area
                type="monotone"
                dataKey="historical"
                stroke="#398BFF"
                strokeWidth={2.5}
                fill="url(#histFill)"
                isAnimationActive={true}
                animationDuration={750}
              />
              <Line
                type="monotone"
                dataKey="predicted"
                stroke="#20D9E8"
                strokeWidth={2.5}
                strokeDasharray="6 4"
                dot={false}
                activeDot={{ r: 5, fill: '#20D9E8', stroke: '#080B12', strokeWidth: 2 }}
                isAnimationActive={true}
                animationDuration={850}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </motion.section>

      {/* Replenishment Recommendation Action Panel */}
      <section className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold" style={{ color: riskColor }}>
                {forecast.shortageRisk} Replenishment Priority
              </span>
              <span className="text-[#95A4BA]/50" aria-hidden="true">
                ·
              </span>
              <span className="text-[#95A4BA] font-mono">{activeSku.sku}</span>
            </div>
            <h2 className="text-base font-semibold text-[#F5F7FC]">
              Recommended Action: Replenish{' '}
              <span className="font-mono text-[#20D9E8] tabular-nums">
                {Math.max(250, forecast.recommendedReplenishment).toLocaleString('en-IN')}{' '}
                units
              </span>{' '}
              at {activeLocation.name}
            </h2>
            <p className="text-xs text-[#95A4BA] max-w-2xl">
              {forecast.shortageUnits > 0
                ? `Projected ${horizonDays}-day demand plus safety stock exceeds current inventory by ${forecast.shortageUnits.toLocaleString(
                    'en-IN'
                  )} units. Dispatching from Chakan Central Hub avoids stockout before ${
                    forecast.stockoutDayLabel ?? 'period end'
                  }.`
                : `Current inventory covers the ${horizonDays}-day forecast. Pre-positioning a standard buffer keeps ${activeLocation.name} resilient against peak spikes.`}
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleRestock}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#398BFF] to-[#20D9E8] px-4 py-2.5 text-xs font-bold text-[#080B12] hover:brightness-110 transition-all whitespace-nowrap cursor-pointer"
            >
              <PackagePlus className="h-4 w-4" />
              Schedule Restock Order
            </button>
          </div>
        </div>

        {justRestockedMsg && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-4 flex items-center gap-2 rounded-xl border border-[#21D69A]/35 bg-[#21D69A]/10 px-4 py-2.5 text-xs font-medium text-[#21D69A]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{justRestockedMsg}</span>
          </motion.div>
        )}
      </section>
    </div>
  );
}
