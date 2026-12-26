import { AnimatePresence, motion } from 'framer-motion';
import {
  Clock,
  MapPin,
  Package,
  Thermometer,
  Truck,
  User,
  Weight,
  X,
} from 'lucide-react';
import type { ShipmentRecord } from '../types/logistics';
import { predictShipmentETA } from '../utils/logisticsMath';

interface ShipmentDetailModalProps {
  shipment: ShipmentRecord | null;
  onClose: () => void;
  onOpenEtaPredictor: (shipmentId: string) => void;
}

export function ShipmentDetailModal({
  shipment,
  onClose,
  onOpenEtaPredictor,
}: ShipmentDetailModalProps) {
  const eta = shipment
    ? predictShipmentETA({
        distanceKm: shipment.distanceKm,
        traffic: shipment.traffic,
        vehicleType: shipment.vehicleType,
        stopsCount: shipment.stopsCount,
        originName: shipment.origin,
        destinationName: shipment.destination,
        progressPct: shipment.progressPct,
      })
    : null;

  return (
    <AnimatePresence>
      {shipment && eta && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Shipment details for ${shipment.id}`}
          className="fixed inset-0 z-[700] flex items-center justify-end"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#080B12]/75 backdrop-blur-xs"
          />

          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#95A4BA]/20 bg-[#0D1320] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#95A4BA]/15 px-6 py-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-[#20D9E8]">
                  <span>{shipment.id}</span>
                  <span className="text-[#95A4BA]/45" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#95A4BA]">{shipment.orderRef}</span>
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-[#F5F7FC]">
                  {shipment.customer}
                </h2>
                <p className="mt-0.5 text-xs text-[#95A4BA]">
                  {shipment.cargoCategory} · Priority: {shipment.priority}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close shipment details"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#95A4BA]/15 bg-[#111B2B] text-[#95A4BA] hover:text-[#F5F7FC] transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Progress Bar */}
              <div className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#95A4BA]">Transit Progress</span>
                  <span className="font-mono font-semibold text-[#20D9E8] tabular-nums">
                    {shipment.progressPct}% · {shipment.status}
                  </span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#172337]">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${shipment.progressPct}%` }}
                    transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                    className={`h-full rounded-full ${
                      shipment.status === 'Delayed'
                        ? 'bg-[#FF5675]'
                        : shipment.status === 'Delivered'
                        ? 'bg-[#21D69A]'
                        : 'bg-gradient-to-r from-[#398BFF] to-[#20D9E8]'
                    }`}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-[#95A4BA]">
                  <span>{shipment.origin}</span>
                  <span>{shipment.destinationArea}</span>
                </div>
              </div>

              {/* Telemetry Grid */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#95A4BA]/12 bg-[#111B2B] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#95A4BA]">
                    <Truck className="h-3.5 w-3.5 text-[#398BFF]" />
                    <span>Vehicle</span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-[#F5F7FC]">
                    {shipment.vehicleId}
                  </p>
                  <p className="text-[11px] text-[#95A4BA]">{shipment.vehicleType}</p>
                </div>

                <div className="rounded-xl border border-[#95A4BA]/12 bg-[#111B2B] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#95A4BA]">
                    <User className="h-3.5 w-3.5 text-[#20D9E8]" />
                    <span>Driver</span>
                  </div>
                  <p className="mt-1.5 text-sm font-semibold text-[#F5F7FC]">
                    {shipment.driver}
                  </p>
                  <p className="text-[11px] text-[#95A4BA]">Verified Telemetry</p>
                </div>

                <div className="rounded-xl border border-[#95A4BA]/12 bg-[#111B2B] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#95A4BA]">
                    <Clock className="h-3.5 w-3.5 text-[#9875FF]" />
                    <span>Predicted ETA</span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-[#F5F7FC] tabular-nums">
                    {shipment.status === 'Delivered'
                      ? 'Arrived'
                      : `${eta.estimatedArrivalTime} (${eta.predictedDurationMin}m)`}
                  </p>
                  <p className="text-[11px] text-[#95A4BA]">
                    Traffic: {shipment.traffic}
                  </p>
                </div>

                <div className="rounded-xl border border-[#95A4BA]/12 bg-[#111B2B] p-3.5">
                  <div className="flex items-center gap-2 text-xs text-[#95A4BA]">
                    {shipment.temperatureC !== undefined ? (
                      <Thermometer className="h-3.5 w-3.5 text-[#20D9E8]" />
                    ) : (
                      <Weight className="h-3.5 w-3.5 text-[#21D69A]" />
                    )}
                    <span>
                      {shipment.temperatureC !== undefined ? 'Cargo Temp' : 'Payload'}
                    </span>
                  </div>
                  <p className="mt-1.5 font-mono text-sm font-semibold text-[#F5F7FC] tabular-nums">
                    {shipment.temperatureC !== undefined
                      ? `${shipment.temperatureC.toFixed(1)}°C`
                      : `${shipment.weightKg} kg`}
                  </p>
                  <p className="text-[11px] text-[#95A4BA]">
                    {shipment.distanceKm} km · {shipment.stopsCount} stops
                  </p>
                </div>
              </div>

              {/* Delivery Timeline */}
              <div>
                <h3 className="text-xs font-semibold text-[#95A4BA] mb-3">
                  Route Checkpoint Timeline
                </h3>
                <div className="space-y-3 border-l border-[#95A4BA]/20 ml-2 pl-4">
                  {eta.milestones.map((ms) => (
                    <div key={ms.id} className="relative">
                      <span
                        className={`absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full border-2 ${
                          ms.completed
                            ? 'bg-[#21D69A] border-[#21D69A]'
                            : 'bg-[#0D1320] border-[#398BFF]'
                        }`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#F5F7FC]">
                          {ms.label}
                        </p>
                        <span className="font-mono text-xs text-[#20D9E8] tabular-nums">
                          {ms.time}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#95A4BA] flex items-center gap-1.5">
                        <MapPin className="h-3 w-3 shrink-0" />
                        <span>{ms.location}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#F5F7FC]/80">{ms.kind}</span>
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer CTA */}
            <div className="flex items-center gap-3 border-t border-[#95A4BA]/15 px-6 py-4 bg-[#080B12]/80">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenEtaPredictor(shipment.id);
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-[#398BFF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#4E98FF] transition-colors"
              >
                <Package className="h-3.5 w-3.5" />
                Run Detailed ETA Simulation
              </button>
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-[#95A4BA]/20 bg-[#111B2B] px-4 py-2.5 text-xs font-medium text-[#F5F7FC] hover:bg-[#172337] transition-colors"
              >
                Close
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
