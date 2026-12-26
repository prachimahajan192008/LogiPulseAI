import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Gauge,
  MapPin,
  Navigation,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import type {
  AppSettings,
  ShipmentRecord,
  TrafficLevel,
  VehicleType,
} from '../types/logistics';
import { predictShipmentETA } from '../utils/logisticsMath';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { SpotlightCard } from '../components/ui/SpotlightCard';

interface EtaPredictorPageProps {
  shipments: ShipmentRecord[];
  initialShipmentId?: string | null;
  settings: AppSettings;
}

const TRAFFIC_OPTIONS: TrafficLevel[] = ['Low', 'Moderate', 'Heavy', 'Severe'];
const VEHICLE_OPTIONS: VehicleType[] = [
  'EV Delivery Van',
  '14ft Cargo Truck',
  'Cold-Chain Reefer',
  'Express Cargo Bike',
];

export function EtaPredictorPage({
  shipments,
  initialShipmentId,
  settings,
}: EtaPredictorPageProps) {
  const defaultShipment =
    shipments.find((s) => s.id === initialShipmentId) ??
    shipments.find((s) => s.status !== 'Delivered') ??
    shipments[0];

  const [selectedId, setSelectedId] = useState<string>(defaultShipment.id);
  const [distanceKm, setDistanceKm] = useState<number>(defaultShipment.distanceKm);
  const [traffic, setTraffic] = useState<TrafficLevel>(defaultShipment.traffic);
  const [vehicleType, setVehicleType] = useState<VehicleType>(
    defaultShipment.vehicleType
  );
  const [stopsCount, setStopsCount] = useState<number>(defaultShipment.stopsCount);

  useEffect(() => {
    if (initialShipmentId) {
      const target = shipments.find((s) => s.id === initialShipmentId);
      if (target) {
        setSelectedId(target.id);
        setDistanceKm(target.distanceKm);
        setTraffic(target.traffic);
        setVehicleType(target.vehicleType);
        setStopsCount(target.stopsCount);
      }
    }
  }, [initialShipmentId, shipments]);

  const activeShipment = useMemo(
    () => shipments.find((s) => s.id === selectedId) ?? shipments[0],
    [shipments, selectedId]
  );

  const handleSelectShipment = (shipment: ShipmentRecord) => {
    setSelectedId(shipment.id);
    setDistanceKm(shipment.distanceKm);
    setTraffic(shipment.traffic);
    setVehicleType(shipment.vehicleType);
    setStopsCount(shipment.stopsCount);
  };

  const prediction = useMemo(
    () =>
      predictShipmentETA({
        distanceKm,
        traffic,
        vehicleType,
        stopsCount,
        originName: activeShipment.origin,
        destinationName: activeShipment.destination,
        progressPct: activeShipment.progressPct === 100 ? 35 : activeShipment.progressPct,
        use24h: settings.timeFormat === '24h',
      }),
    [
      distanceKm,
      traffic,
      vehicleType,
      stopsCount,
      activeShipment,
      settings.timeFormat,
    ]
  );

  const riskColor =
    prediction.riskLevel === 'High'
      ? '#FF5675'
      : prediction.riskLevel === 'Moderate'
      ? '#FFB454'
      : '#21D69A';

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
          ETA Predictor
        </h1>
        <p className="mt-1 text-sm text-[#95A4BA]">
          Predict delivery durations, arrival clocks, and corridor delay risks
          using live Pune traffic and vehicle profiles.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Shipment Selection + Live Prediction Parameters */}
        <section className="xl:col-span-5 space-y-5">
          {/* Shipment Selector */}
          <div className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-4">
            <h2 className="text-sm font-semibold text-[#F5F7FC] mb-3">
              Select Active Shipment
            </h2>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {shipments.slice(0, 7).map((s) => {
                const isSelected = s.id === activeShipment.id;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSelectShipment(s)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      isSelected
                        ? 'border-[#20D9E8]/55 bg-[#172337]'
                        : 'border-[#95A4BA]/12 bg-[#0D1320]/70 hover:border-[#398BFF]/35'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-semibold text-[#F5F7FC]">
                          {s.id}
                        </span>
                        <span className="text-[#95A4BA]/50" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[#95A4BA] truncate">
                          {s.destinationArea}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#95A4BA] truncate">
                        {s.customer} · {s.vehicleType}
                      </p>
                    </div>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        s.status === 'Delayed'
                          ? 'text-[#FF5675]'
                          : s.status === 'Delivered'
                          ? 'text-[#21D69A]'
                          : 'text-[#20D9E8]'
                      }`}
                    >
                      {s.status}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Scenario Controls */}
          <div className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-5 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#F5F7FC]">
                Prediction Parameters
              </h2>
              <span className="font-mono text-[11px] text-[#20D9E8]">
                {activeShipment.id}
              </span>
            </div>

            {/* Distance Slider */}
            <div>
              <div className="flex items-center justify-between text-xs mb-2">
                <label htmlFor="eta-distance" className="text-[#95A4BA]">
                  Corridor Distance
                </label>
                <span className="font-mono font-semibold text-[#F5F7FC] tabular-nums">
                  {distanceKm.toFixed(1)} km
                </span>
              </div>
              <input
                id="eta-distance"
                type="range"
                min={5}
                max={95}
                step={0.5}
                value={distanceKm}
                onChange={(e) => setDistanceKm(Number(e.target.value))}
                className="w-full accent-[#398BFF]"
              />
            </div>

            {/* Traffic Conditions Segmented Control */}
            <div>
              <span className="block text-xs text-[#95A4BA] mb-2">
                Traffic Conditions
              </span>
              <div className="grid grid-cols-4 gap-1.5 rounded-xl bg-[#0D1320] p-1 border border-[#95A4BA]/12">
                {TRAFFIC_OPTIONS.map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setTraffic(level)}
                    className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
                      traffic === level
                        ? level === 'Severe' || level === 'Heavy'
                          ? 'bg-[#FF5675]/20 text-[#FF5675] border border-[#FF5675]/40'
                          : level === 'Moderate'
                          ? 'bg-[#FFB454]/20 text-[#FFB454] border border-[#FFB454]/40'
                          : 'bg-[#21D69A]/20 text-[#21D69A] border border-[#21D69A]/40'
                        : 'text-[#95A4BA] hover:text-[#F5F7FC]'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            {/* Vehicle Type + Number of Stops */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="eta-vehicle-type"
                  className="block text-xs text-[#95A4BA] mb-1.5"
                >
                  Vehicle Type
                </label>
                <select
                  id="eta-vehicle-type"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value as VehicleType)}
                  className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-2.5 text-xs font-medium text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
                >
                  {VEHICLE_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <label htmlFor="eta-stops" className="text-[#95A4BA]">
                    Number of Stops
                  </label>
                  <span className="font-mono font-semibold text-[#F5F7FC] tabular-nums">
                    {stopsCount} stops
                  </span>
                </div>
                <input
                  id="eta-stops"
                  type="range"
                  min={1}
                  max={12}
                  step={1}
                  value={stopsCount}
                  onChange={(e) => setStopsCount(Number(e.target.value))}
                  className="w-full mt-2 accent-[#20D9E8]"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right: Futuristic Prominent Prediction Result & Delivery Timeline */}
        <section className="xl:col-span-7 space-y-5">
          <SpotlightCard
            borderBeam={true}
            dotPattern={true}
            spotlightColor="rgba(32, 217, 232, 0.16)"
            className="p-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-white/[0.08] pb-6">
              <div>
                <p className="text-xs font-medium text-[#20D9E8]">
                  Predicted Remaining Duration · Model Confidence{' '}
                  <span className="font-mono tabular-nums">
                    {prediction.confidencePct}%
                  </span>
                </p>
                <div className="mt-2 flex items-baseline gap-3">
                  <AnimatedCounter
                    value={prediction.predictedDurationMin}
                    durationMs={500}
                    className="text-5xl sm:text-6xl font-bold tracking-tight text-[#F5F7FC]"
                  />
                  <span className="text-lg font-medium text-[#95A4BA]">
                    minutes
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#95A4BA] flex items-center gap-2 flex-wrap">
                  <span>{activeShipment.origin}</span>
                  <span aria-hidden="true">→</span>
                  <span className="text-[#F5F7FC] font-medium">
                    {activeShipment.destination}
                  </span>
                </p>
              </div>

              <div className="rounded-2xl border border-[#95A4BA]/15 bg-[#0D1320] px-5 py-4 sm:min-w-[200px]">
                <span className="block text-[11px] text-[#95A4BA]">
                  Estimated Arrival (Predicted)
                </span>
                <span className="mt-1 block font-mono text-2xl font-bold text-[#20D9E8] tabular-nums">
                  {prediction.estimatedArrivalTime}
                </span>
                <div className="mt-2 flex items-center gap-1.5 text-xs">
                  {prediction.riskLevel === 'Low' ? (
                    <ShieldCheck className="h-4 w-4 text-[#21D69A]" />
                  ) : (
                    <AlertTriangle
                      className="h-4 w-4"
                      style={{ color: riskColor }}
                    />
                  )}
                  <span className="font-semibold" style={{ color: riskColor }}>
                    {prediction.riskLevel} Delay Risk
                  </span>
                </div>
              </div>
            </div>

            {/* Breakdown Metrics */}
            <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[#95A4BA]">
                  <Gauge className="h-3.5 w-3.5 text-[#FF5675]" />
                  Delay Probability
                </span>
                <p
                  className="mt-1 font-mono text-xl font-bold tabular-nums"
                  style={{ color: riskColor }}
                >
                  {prediction.delayProbabilityPct}%
                </p>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[#95A4BA]">
                  <Clock className="h-3.5 w-3.5 text-[#FFB454]" />
                  Traffic Impact
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-[#F5F7FC] tabular-nums">
                  +{prediction.trafficPenaltyMin}m
                </p>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[#95A4BA]">
                  <Navigation className="h-3.5 w-3.5 text-[#398BFF]" />
                  Stop Dwell Time
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-[#F5F7FC] tabular-nums">
                  {prediction.stopDwellMin}m
                </p>
              </div>

              <div>
                <span className="flex items-center gap-1.5 text-[11px] text-[#95A4BA]">
                  <Truck className="h-3.5 w-3.5 text-[#9875FF]" />
                  Baseline Cycle
                </span>
                <p className="mt-1 font-mono text-xl font-bold text-[#F5F7FC] tabular-nums">
                  {prediction.baselineDurationMin}m
                </p>
              </div>
            </div>

            {/* Delay Risk Probability Bar */}
            <div className="mt-5 pt-4 border-t border-[#95A4BA]/12">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="text-[#95A4BA]">
                  Delay Risk Classification Meter
                </span>
                <span className="font-mono text-[#F5F7FC] tabular-nums">
                  {prediction.delayMinutes > 0
                    ? `+${prediction.delayMinutes} min estimated variance`
                    : 'On schedule'}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#172337]">
                <motion.div
                  initial={false}
                  animate={{ width: `${prediction.delayProbabilityPct}%` }}
                  transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                  className="h-full rounded-full"
                  style={{ backgroundColor: riskColor }}
                />
              </div>
            </div>
          </SpotlightCard>

          {/* Visual Delivery Timeline */}
          <div className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="text-sm font-semibold text-[#F5F7FC]">
                Visual Delivery Timeline
              </h2>
              <div className="flex items-center gap-4 text-[11px] text-[#95A4BA]">
                <span className="text-[#21D69A] font-medium">Actual</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#398BFF] font-medium">Estimated</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#20D9E8] font-medium">Predicted</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {prediction.milestones.map((ms, idx) => {
                const kindColor =
                  ms.kind === 'Actual'
                    ? '#21D69A'
                    : ms.kind === 'Predicted'
                    ? '#20D9E8'
                    : '#398BFF';
                return (
                  <motion.div
                    key={ms.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.06 }}
                    className="relative rounded-xl border border-[#95A4BA]/14 bg-[#0D1320] p-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="text-[11px] font-semibold"
                        style={{ color: kindColor }}
                      >
                        {ms.kind}
                      </span>
                      {ms.completed ? (
                        <CheckCircle2 className="h-4 w-4 text-[#21D69A]" />
                      ) : (
                        <Clock className="h-4 w-4 text-[#95A4BA]" />
                      )}
                    </div>
                    <p className="mt-2 font-mono text-lg font-bold text-[#F5F7FC] tabular-nums">
                      {ms.time}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#F5F7FC]">
                      {ms.label}
                    </p>
                    <p className="mt-1 text-[11px] text-[#95A4BA] flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{ms.location}</span>
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
