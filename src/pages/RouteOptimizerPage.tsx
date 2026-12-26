import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Clock,
  Fuel,
  MapPin,
  Play,
  Plus,
  Route,
  Sparkles,
  Truck,
  Weight,
} from 'lucide-react';
import type {
  AppSettings,
  DeliveryStop,
  PriorityLevel,
  RouteOptimizationResult,
} from '../types/logistics';
import { PUNE_DELIVERY_STOPS, PUNE_WAREHOUSES } from '../data/puneNetworkData';
import { optimizeRouteVRP } from '../utils/logisticsMath';
import {
  MapOverlayRoute,
  PuneLogisticsMap,
} from '../components/PuneLogisticsMap';

interface RouteOptimizerPageProps {
  settings: AppSettings;
  onLogOptimization: (summary: string) => void;
}

const DEFAULT_SELECTED_STOP_IDS = [
  'st-hadapsar',
  'st-hinjewadi',
  'st-kharadi',
  'st-wakad',
  'st-magarpatta',
  'st-baner',
  'st-pimpri',
];

export function RouteOptimizerPage({
  settings,
  onLogOptimization,
}: RouteOptimizerPageProps) {
  const [warehouseId, setWarehouseId] = useState<string>(PUNE_WAREHOUSES[0].id);
  const [stopsCatalog, setStopsCatalog] =
    useState<DeliveryStop[]>(PUNE_DELIVERY_STOPS);
  const [selectedStopIds, setSelectedStopIds] = useState<string[]>(
    DEFAULT_SELECTED_STOP_IDS
  );
  const [vehicleCount, setVehicleCount] = useState<number>(2);
  const [vehicleCapacityKg, setVehicleCapacityKg] = useState<number>(1800);
  const [prioritizeUrgent, setPrioritizeUrgent] = useState<boolean>(true);
  const [showOriginalOverlay, setShowOriginalOverlay] = useState<boolean>(true);

  // Add custom stop mini-form state
  const [addingCustom, setAddingCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customWeight, setCustomWeight] = useState('320');
  const [customPriority, setCustomPriority] = useState<PriorityLevel>('High');
  const [customWindow, setCustomWindow] = useState('10:30 - 12:30');

  // Optimization solver state
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [solverStep, setSolverStep] = useState('');
  const [playTrigger, setPlayTrigger] = useState(0);

  const selectedWarehouse = useMemo(
    () =>
      PUNE_WAREHOUSES.find((w) => w.id === warehouseId) ?? PUNE_WAREHOUSES[0],
    [warehouseId]
  );

  const selectedStops = useMemo(
    () =>
      selectedStopIds
        .map((id) => stopsCatalog.find((s) => s.id === id))
        .filter((s): s is DeliveryStop => Boolean(s)),
    [selectedStopIds, stopsCatalog]
  );

  const [result, setResult] = useState<RouteOptimizationResult>(() =>
    optimizeRouteVRP(
      PUNE_WAREHOUSES[0],
      DEFAULT_SELECTED_STOP_IDS.map(
        (id) => PUNE_DELIVERY_STOPS.find((s) => s.id === id)!
      ),
      2,
      1800,
      true
    )
  );

  const toggleStop = (id: string) => {
    setSelectedStopIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleAddCustomStop = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customName.trim();
    if (!trimmed) return;
    const weightNum = Math.max(50, Math.min(2000, Number(customWeight) || 250));
    // Place deterministically inside Greater Pune bounds
    const seed = trimmed.length * 17 + stopsCatalog.length * 31;
    const lat = 18.49 + ((seed % 14) / 100);
    const lng = 73.76 + (((seed * 7) % 18) / 100);

    const newStop: DeliveryStop = {
      id: `st-custom-${Date.now()}`,
      name: trimmed,
      area: 'Custom Pune Zone',
      coords: { lat, lng },
      demandKg: weightNum,
      priority: customPriority,
      timeWindow: customWindow,
      packages: Math.max(4, Math.round(weightNum / 14)),
    };
    setStopsCatalog((prev) => [newStop, ...prev]);
    setSelectedStopIds((prev) => [newStop.id, ...prev]);
    setCustomName('');
    setAddingCustom(false);
  };

  const handleRunOptimization = () => {
    if (selectedStops.length === 0 || isOptimizing) return;
    setIsOptimizing(true);
    setSolverStep('Computing Pune arterial distance matrix...');

    window.setTimeout(() => {
      setSolverStep('Clustering stops by vehicle capacity & priority...');
    }, 320);

    window.setTimeout(() => {
      setSolverStep('Running 2-opt local search refinement...');
    }, 660);

    window.setTimeout(() => {
      const computed = optimizeRouteVRP(
        selectedWarehouse,
        selectedStops,
        vehicleCount,
        vehicleCapacityKg,
        prioritizeUrgent
      );
      setResult(computed);
      setIsOptimizing(false);
      setSolverStep('');
      onLogOptimization(
        `Optimized ${selectedStops.length} Pune stops across ${computed.vehiclePlans.length} vehicles — saved ${computed.distanceSavedKm} km (${computed.distanceSavedPct}%).`
      );
    }, 1000);
  };

  const mapRoutes: MapOverlayRoute[] = useMemo(
    () =>
      result.vehiclePlans.map((plan) => ({
        id: `opt-v-${plan.vehicleIndex}`,
        name: `${plan.vehicleName} (${plan.stops.length} stops)`,
        corridor: `${result.warehouse.code} → ${plan.stops
          .map((s) => s.area)
          .join(' → ')} → Hub`,
        vehicleId: plan.vehicleName,
        vehicleLabel: `${plan.vehicleName} · ${plan.stops.length} stops`,
        driverName: `Assigned Unit #${plan.vehicleIndex}`,
        shipmentId: `OPT-${100 + plan.vehicleIndex}`,
        status: 'Optimized',
        colorClass: plan.colorClass,
        hexColor: plan.colorHex,
        waypoints: plan.waypoints,
        distanceKm: plan.distanceKm,
        etaMinutes: plan.estimatedMinutes,
        loadKg: plan.loadKg,
        capacityKg: plan.capacityKg,
        initialProgress: 0.08 * plan.vehicleIndex,
      })),
    [result]
  );

  const distBarOptimizedPct =
    result.originalDistanceKm > 0
      ? Math.min(
          100,
          Math.round((result.optimizedDistanceKm / result.originalDistanceKm) * 100)
        )
      : 100;

  const timeBarOptimizedPct =
    result.originalDurationMin > 0
      ? Math.min(
          100,
          Math.round((result.optimizedDurationMin / result.originalDurationMin) * 100)
        )
      : 100;

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
            Route Optimizer
          </h1>
          <p className="mt-1 text-sm text-[#95A4BA]">
            Capacitated multi-vehicle sweep &amp; 2-opt solver computing real
            distance and time savings across Pune hubs.
          </p>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#95A4BA] cursor-pointer">
          <input
            type="checkbox"
            checked={showOriginalOverlay}
            onChange={(e) => setShowOriginalOverlay(e.target.checked)}
            className="h-4 w-4 rounded border-[#95A4BA]/30 bg-[#111B2B] accent-[#FFB454]"
          />
          <span>Show Original Baseline Path (Dashed Amber)</span>
        </label>
      </div>

      {/* 3-Column Optimization Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left Configuration Panel */}
        <section className="xl:col-span-3 rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-4 space-y-5">
          <div>
            <label
              htmlFor="warehouse-select"
              className="block text-xs font-semibold text-[#95A4BA] mb-2"
            >
              Origin Warehouse
            </label>
            <select
              id="warehouse-select"
              value={warehouseId}
              onChange={(e) => setWarehouseId(e.target.value)}
              className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-2.5 text-xs font-medium text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              {PUNE_WAREHOUSES.map((wh) => (
                <option key={wh.id} value={wh.id}>
                  {wh.name} ({wh.code})
                </option>
              ))}
            </select>
          </div>

          {/* Fleet Parameters */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="vehicle-count"
                className="block text-xs font-medium text-[#95A4BA] mb-1.5"
              >
                Vehicles ({vehicleCount})
              </label>
              <input
                id="vehicle-count"
                type="range"
                min={1}
                max={4}
                step={1}
                value={vehicleCount}
                onChange={(e) => setVehicleCount(Number(e.target.value))}
                className="w-full accent-[#20D9E8]"
              />
              <div className="flex justify-between font-mono text-[10px] text-[#95A4BA]">
                <span>1</span>
                <span>2</span>
                <span>3</span>
                <span>4</span>
              </div>
            </div>

            <div>
              <label
                htmlFor="vehicle-capacity"
                className="block text-xs font-medium text-[#95A4BA] mb-1.5"
              >
                Capacity (kg)
              </label>
              <input
                id="vehicle-capacity"
                type="number"
                min={500}
                max={5000}
                step={100}
                value={vehicleCapacityKg}
                onChange={(e) =>
                  setVehicleCapacityKg(Math.max(500, Number(e.target.value) || 1500))
                }
                className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-1.5 font-mono text-xs text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
              />
            </div>
          </div>

          <label className="flex items-center justify-between gap-2 rounded-xl border border-[#95A4BA]/12 bg-[#0D1320]/80 px-3 py-2.5 cursor-pointer">
            <span className="text-xs font-medium text-[#F5F7FC]">
              Prioritize Critical Windows
            </span>
            <input
              type="checkbox"
              checked={prioritizeUrgent}
              onChange={(e) => setPrioritizeUrgent(e.target.checked)}
              className="h-4 w-4 accent-[#398BFF]"
            />
          </label>

          {/* Delivery Destinations Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-[#95A4BA]">
                Destinations ({selectedStopIds.length} selected)
              </span>
              <button
                type="button"
                onClick={() => setAddingCustom((prev) => !prev)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#20D9E8] hover:text-[#F5F7FC]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Stop
              </button>
            </div>

            {addingCustom && (
              <form
                onSubmit={handleAddCustomStop}
                className="mb-3 space-y-2 rounded-xl border border-[#398BFF]/30 bg-[#0D1320] p-3"
              >
                <input
                  type="text"
                  required
                  value={customName}
                  onChange={(e) => setCustomName(e.target.value)}
                  placeholder="Destination name (e.g. Balewadi Hub)"
                  aria-label="New stop name"
                  className="w-full rounded-lg border border-[#95A4BA]/20 bg-[#111B2B] px-2.5 py-1.5 text-xs text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={50}
                    max={2000}
                    value={customWeight}
                    onChange={(e) => setCustomWeight(e.target.value)}
                    aria-label="Stop payload in kg"
                    placeholder="Weight kg"
                    className="rounded-lg border border-[#95A4BA]/20 bg-[#111B2B] px-2.5 py-1.5 font-mono text-xs text-[#F5F7FC]"
                  />
                  <select
                    value={customPriority}
                    onChange={(e) =>
                      setCustomPriority(e.target.value as PriorityLevel)
                    }
                    aria-label="Stop priority"
                    className="rounded-lg border border-[#95A4BA]/20 bg-[#111B2B] px-2 py-1.5 text-xs text-[#F5F7FC]"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Standard">Standard</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={customWindow}
                  onChange={(e) => setCustomWindow(e.target.value)}
                  aria-label="Delivery time window"
                  placeholder="Window e.g. 10:30 - 12:30"
                  className="w-full rounded-lg border border-[#95A4BA]/20 bg-[#111B2B] px-2.5 py-1.5 font-mono text-xs text-[#F5F7FC]"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#20D9E8] py-1.5 text-xs font-semibold text-[#080B12] hover:bg-[#3CE4F2]"
                >
                  Save Destination
                </button>
              </form>
            )}

            <div className="max-h-60 overflow-y-auto space-y-1.5 pr-1">
              {stopsCatalog.map((stop) => {
                const checked = selectedStopIds.includes(stop.id);
                return (
                  <button
                    key={stop.id}
                    type="button"
                    onClick={() => toggleStop(stop.id)}
                    className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                      checked
                        ? 'border-[#398BFF]/40 bg-[#172337]/90'
                        : 'border-[#95A4BA]/10 bg-[#0D1320]/60 hover:border-[#95A4BA]/25'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        checked
                          ? 'border-[#20D9E8] bg-[#20D9E8] text-[#080B12]'
                          : 'border-[#95A4BA]/35'
                      }`}
                    >
                      {checked && <Check className="h-3 w-3 stroke-[3]" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#F5F7FC] truncate">
                        {stop.name}
                      </p>
                      <p className="text-[11px] text-[#95A4BA] font-mono tabular-nums">
                        {stop.demandKg}kg · {stop.priority} · {stop.timeWindow}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            disabled={selectedStops.length === 0 || isOptimizing}
            onClick={handleRunOptimization}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#398BFF] to-[#20D9E8] px-4 py-3 text-xs font-bold tracking-wide text-[#080B12] shadow-[0_0_24px_rgba(57,139,255,0.35)] hover:brightness-110 disabled:opacity-50 transition-all cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            {isOptimizing ? 'OPTIMIZING...' : 'OPTIMIZE ROUTES'}
          </button>
        </section>

        {/* Center Interactive Map */}
        <section className="xl:col-span-6">
          <PuneLogisticsMap
            warehouses={[selectedWarehouse]}
            stops={selectedStops}
            routes={mapRoutes}
            comparisonOriginalWaypoints={result.originalWaypoints}
            showComparisonOriginal={showOriginalOverlay}
            defaultStyle={settings.defaultMapStyle}
            defaultSpeed={settings.simulationSpeed}
            heightClass="h-[460px] xl:h-[580px]"
            modeLabel="Route Optimization Comparison Map"
            externalPlayTrigger={playTrigger}
          />
        </section>

        {/* Right Comparison & Savings Panel */}
        <section className="xl:col-span-3 rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-4 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#F5F7FC]">
              Optimization Comparison
            </h2>
            <span className="font-mono text-[11px] text-[#21D69A]">
              2-Opt Verified
            </span>
          </div>

          {isOptimizing ? (
            <div className="py-12 space-y-4 text-center">
              <div className="mx-auto h-10 w-10 rounded-full border-2 border-[#398BFF]/25 border-t-[#20D9E8] animate-spin" />
              <p className="text-xs font-medium text-[#F5F7FC]">{solverStep}</p>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#172337]">
                <motion.div
                  initial={{ width: '8%' }}
                  animate={{ width: '92%' }}
                  transition={{ duration: 0.95, ease: 'easeInOut' }}
                  className="h-full rounded-full bg-gradient-to-r from-[#398BFF] to-[#20D9E8]"
                />
              </div>
            </div>
          ) : (
            <>
              {/* Key Computed Savings */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#21D69A]/25 bg-[#0D1320] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#95A4BA]">
                    <Route className="h-3.5 w-3.5 text-[#21D69A]" />
                    <span>Distance Saved</span>
                  </div>
                  <p className="mt-1.5 font-mono text-xl font-bold text-[#21D69A] tabular-nums">
                    {result.distanceSavedKm} km
                  </p>
                  <p className="font-mono text-[11px] text-[#95A4BA] tabular-nums">
                    -{result.distanceSavedPct}% vs baseline
                  </p>
                </div>

                <div className="rounded-xl border border-[#20D9E8]/25 bg-[#0D1320] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#95A4BA]">
                    <Clock className="h-3.5 w-3.5 text-[#20D9E8]" />
                    <span>Time Saved</span>
                  </div>
                  <p className="mt-1.5 font-mono text-xl font-bold text-[#20D9E8] tabular-nums">
                    {result.timeSavedMin} min
                  </p>
                  <p className="font-mono text-[11px] text-[#95A4BA] tabular-nums flex items-center gap-1">
                    <Fuel className="h-3 w-3" /> {result.fuelSavedLiters} L est.
                  </p>
                </div>
              </div>

              {/* Animated Comparison Bars */}
              <div className="space-y-4 border-y border-[#95A4BA]/12 py-4">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#95A4BA]">Total Distance</span>
                    <span className="font-mono text-[#F5F7FC] tabular-nums">
                      {result.originalDistanceKm} →{' '}
                      <strong className="text-[#20D9E8]">
                        {result.optimizedDistanceKm} km
                      </strong>
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-[#172337] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-[#FFB454]/65" />
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#172337] overflow-hidden">
                      <motion.div
                        key={`dist-${result.optimizedDistanceKm}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${distBarOptimizedPct}%` }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-[#398BFF] to-[#20D9E8]"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-[#95A4BA]">Est. Total Duration</span>
                    <span className="font-mono text-[#F5F7FC] tabular-nums">
                      {result.originalDurationMin} →{' '}
                      <strong className="text-[#21D69A]">
                        {result.optimizedDurationMin} min
                      </strong>
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-[#172337] overflow-hidden">
                      <div className="h-full w-full rounded-full bg-[#95A4BA]/45" />
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#172337] overflow-hidden">
                      <motion.div
                        key={`time-${result.optimizedDurationMin}`}
                        initial={{ width: 0 }}
                        animate={{ width: `${timeBarOptimizedPct}%` }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-[#21D69A]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Per-Vehicle Computed Route Plans */}
              <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                {result.vehiclePlans.map((plan) => (
                  <div
                    key={plan.vehicleIndex}
                    className="rounded-xl border border-[#95A4BA]/12 bg-[#0D1320] p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-mono font-semibold text-[#F5F7FC]">
                        <Truck
                          className="h-3.5 w-3.5"
                          style={{ color: plan.colorHex }}
                        />
                        {plan.vehicleName}
                      </span>
                      <span className="font-mono text-[#20D9E8] tabular-nums">
                        {plan.distanceKm} km · {plan.estimatedMinutes}m
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#95A4BA] flex items-center gap-1">
                      <Weight className="h-3 w-3 shrink-0" />
                      <span className="font-mono tabular-nums">
                        {plan.loadKg} / {plan.capacityKg} kg
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{plan.stops.length} stops</span>
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-[#F5F7FC]/85">
                      <MapPin className="h-3 w-3 text-[#95A4BA] shrink-0" />
                      <span>{plan.stops.map((s) => s.area).join(' → ')}</span>
                    </div>
                  </div>
                ))}

                {result.unassignedStops.length > 0 && (
                  <div className="rounded-xl border border-[#FF5675]/35 bg-[#FF5675]/10 p-3 text-xs text-[#FF5675]">
                    {result.unassignedStops.length} stop(s) exceed total vehicle
                    capacity. Increase vehicle count or capacity.
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPlayTrigger((t) => t + 1)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[#20D9E8]/45 bg-[#20D9E8]/12 px-4 py-2.5 text-xs font-semibold text-[#20D9E8] hover:bg-[#20D9E8]/20 transition-colors"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Play Route Simulation
              </button>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
