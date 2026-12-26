import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Package,
  RefreshCw,
  ShieldAlert,
  Truck,
} from 'lucide-react';
import type {
  ActivityEvent,
  AppSettings,
  FleetRoute,
  PageId,
  RiskAlert,
  ShipmentRecord,
} from '../types/logistics';
import { PUNE_DELIVERY_STOPS, PUNE_WAREHOUSES } from '../data/puneNetworkData';
import { BentoKpiCard } from '../components/BentoKpiCard';
import {
  fleetRoutesToMapRoutes,
  PuneLogisticsMap,
} from '../components/PuneLogisticsMap';
import { LiveActivityPanel } from '../components/LiveActivityPanel';
import { SpotlightCard } from '../components/ui/SpotlightCard';
import { LiveLogisticsDiagram } from '../components/ui/LiveLogisticsDiagram';

interface OverviewPageProps {
  routes: FleetRoute[];
  shipments: ShipmentRecord[];
  events: ActivityEvent[];
  alerts: RiskAlert[];
  settings: AppSettings;
  liveFeedEnabled: boolean;
  onToggleLiveFeed: () => void;
  onNavigate: (page: PageId) => void;
  onInspectShipment: (shipmentId: string) => void;
  onManualSync: () => void;
  lastSyncedLabel: string;
}

export function OverviewPage({
  routes,
  shipments,
  events,
  alerts,
  settings,
  liveFeedEnabled,
  onToggleLiveFeed,
  onNavigate,
  onInspectShipment,
  onManualSync,
  lastSyncedLabel,
}: OverviewPageProps) {
  const [selectedMapRouteId, setSelectedMapRouteId] = useState<string | null>(
    routes[0]?.id ?? null
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const activeShipmentsCount = shipments.filter(
    (s) => s.status === 'In Transit' || s.status === 'Delayed'
  ).length;
  const deliveredCount = shipments.filter((s) => s.status === 'Delivered').length;
  const delayedCount = shipments.filter((s) => s.status === 'Delayed').length;
  const criticalAlerts = alerts.filter(
    (a) => a.severity === 'Critical' && !a.mitigated
  ).length;
  const inventoryRiskAlerts = alerts.filter(
    (a) => a.category === 'Inventory Shortages' && !a.mitigated
  ).length;

  const mapRoutes = fleetRoutesToMapRoutes(routes);

  const handleSyncClick = () => {
    setIsSyncing(true);
    onManualSync();
    window.setTimeout(() => setIsSyncing(false), 550);
  };

  const handleSelectActivityEvent = (evt: ActivityEvent) => {
    if (evt.routeId) {
      setSelectedMapRouteId(evt.routeId);
    } else if (evt.pageLink) {
      onNavigate(evt.pageLink);
    }
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Compact Command-Center Hero with 21st.dev Border Beam & Spotlight */}
      <SpotlightCard
        borderBeam={true}
        spotlightColor="rgba(57, 139, 255, 0.16)"
        className="hero-network-grid px-5 py-4 sm:px-6"
      >
        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-[#F5F7FC] text-balance">
              Good morning, Operations Team.
            </h1>
            <p className="mt-1 text-xs sm:text-sm text-[#95A4BA] leading-relaxed">
              Your logistics network is running. Here is your operational
              intelligence overview.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/[0.08] pt-4 lg:border-t-0 lg:pt-0">
            <div>
              <span className="block text-[11px] text-[#95A4BA]">
                Live Operations
              </span>
              <span className="mt-0.5 block text-xs font-semibold text-[#21D69A]">
                Nominal · Simulated
              </span>
            </div>

            <div className="h-7 w-px bg-white/[0.1] hidden sm:block" />

            <div>
              <span className="block text-[11px] text-[#95A4BA]">
                Active Fleet
              </span>
              <span className="mt-0.5 block font-mono text-xs font-semibold text-[#F5F7FC] tabular-nums">
                {routes.length * 9} Vehicles · Pune
              </span>
            </div>

            <div className="h-7 w-px bg-white/[0.1] hidden sm:block" />

            <div>
              <span className="block text-[11px] text-[#95A4BA]">
                Last Sync
              </span>
              <button
                type="button"
                onClick={handleSyncClick}
                className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[#20D9E8] hover:text-[#F5F7FC] transition-colors"
              >
                <RefreshCw
                  className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {lastSyncedLabel}
              </button>
            </div>

            <div className="h-7 w-px bg-white/[0.1] hidden sm:block" />

            <button
              type="button"
              onClick={() => onNavigate('supply-intelligence')}
              className="group inline-flex items-center gap-2 rounded-xl border border-[#FF5675]/35 bg-[#FF5675]/10 px-3.5 py-2 text-xs font-semibold text-[#F5F7FC] hover:bg-[#FF5675]/20 transition-colors whitespace-nowrap"
            >
              <AlertTriangle className="h-3.5 w-3.5 text-[#FF5675]" />
              <span className="tabular-nums">
                {criticalAlerts} Operational Alerts
              </span>
              <ArrowRight className="h-3.5 w-3.5 text-[#95A4BA] group-hover:translate-x-0.5 transition-transform" />
            </button>
          </div>
        </div>
      </SpotlightCard>

      {/* Asymmetric Bento KPI Dashboard (6 Distinct Cards with 5+4+3 / 3+5+4 visual rhythm) */}
      <section aria-label="Key operational metrics">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-4">
          <BentoKpiCard
            title="Total Orders"
            value={1482}
            subtitle="Dispatch volume across Chakan, Talegaon & Ranjangaon hubs today"
            trendLabel="+12.4% vs yesterday"
            trendDirection="up"
            trendPositive={true}
            accentHex="#398BFF"
            icon={<Package className="h-5 w-5" />}
            sparkline={[980, 1060, 1140, 1210, 1295, 1390, 1482]}
            featured={true}
            spanClass="sm:col-span-2 lg:col-span-5"
            delayIndex={0}
            onClick={() => onNavigate('shipment-tracking')}
          />

          <BentoKpiCard
            title="Active Shipments"
            value={activeShipmentsCount * 18}
            subtitle="Vehicles traversing Pune arterial corridors"
            trendLabel="+8.2% load"
            trendDirection="up"
            trendPositive={true}
            accentHex="#20D9E8"
            icon={<Truck className="h-5 w-5" />}
            sparkline={[74, 82, 91, 88, 96, 102, activeShipmentsCount * 18]}
            featured={false}
            spanClass="sm:col-span-1 lg:col-span-4"
            delayIndex={1}
            onClick={() => onNavigate('shipment-tracking')}
          />

          <BentoKpiCard
            title="Delivered Today"
            value={394 + deliveredCount}
            subtitle="96.4% verified within SLA"
            trendLabel="+5.1%"
            trendDirection="up"
            trendPositive={true}
            accentHex="#21D69A"
            icon={<CheckCircle2 className="h-5 w-5" />}
            sparkline={[240, 275, 305, 328, 355, 378, 394 + deliveredCount]}
            featured={false}
            spanClass="sm:col-span-1 lg:col-span-3"
            delayIndex={2}
            onClick={() => onNavigate('analytics')}
          />

          <BentoKpiCard
            title="Delayed Deliveries"
            value={delayedCount + 7}
            subtitle="Bhosari & Nagar Rd queues"
            trendLabel="-14% vs avg"
            trendDirection="down"
            trendPositive={true}
            accentHex="#FF5675"
            icon={<AlertTriangle className="h-5 w-5" />}
            sparkline={[18, 16, 15, 13, 12, 11, delayedCount + 7]}
            featured={false}
            spanClass="sm:col-span-1 lg:col-span-3"
            delayIndex={3}
            onClick={() => onNavigate('eta-predictor')}
          />

          <BentoKpiCard
            title="Average Delivery Time"
            value={37.4}
            decimals={1}
            suffix=" min"
            subtitle="End-to-end hub-to-customer cycle across Pune metro zones"
            trendLabel="-4.2 min faster"
            trendDirection="down"
            trendPositive={true}
            accentHex="#9875FF"
            icon={<Clock className="h-5 w-5" />}
            sparkline={[44.2, 43.1, 41.8, 40.5, 39.2, 38.4, 37.4]}
            featured={true}
            spanClass="sm:col-span-2 lg:col-span-5"
            delayIndex={4}
            onClick={() => onNavigate('route-optimizer')}
          />

          <BentoKpiCard
            title="Inventory Risk"
            value={inventoryRiskAlerts}
            suffix=" SKUs"
            subtitle="Items below lead-time safety stock"
            trendLabel="2 critical"
            trendDirection="up"
            trendPositive={false}
            accentHex="#FFB454"
            icon={<ShieldAlert className="h-5 w-5" />}
            sparkline={[2, 2, 3, 2, 4, 3, inventoryRiskAlerts]}
            featured={false}
            spanClass="sm:col-span-1 lg:col-span-4"
            delayIndex={5}
            onClick={() => onNavigate('demand-forecasting')}
          />
        </div>
      </section>

      {/* Main Event: ~65% Interactive Pune Logistics Map + ~35% Live Operations Activity */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-8">
          <PuneLogisticsMap
            warehouses={PUNE_WAREHOUSES}
            stops={PUNE_DELIVERY_STOPS}
            routes={mapRoutes}
            defaultStyle={settings.defaultMapStyle}
            defaultSpeed={settings.simulationSpeed}
            selectedRouteId={selectedMapRouteId}
            onSelectRoute={setSelectedMapRouteId}
            onInspectShipment={onInspectShipment}
            heightClass="h-[460px] sm:h-[520px] xl:h-[560px]"
            modeLabel="Live Pune Fleet Command Map"
          />
        </div>

        <div className="xl:col-span-4">
          <LiveActivityPanel
            events={events}
            liveFeedEnabled={liveFeedEnabled}
            onToggleLiveFeed={onToggleLiveFeed}
            onSelectEvent={handleSelectActivityEvent}
            onNavigate={onNavigate}
          />
        </div>
      </section>

      {/* 21st.dev Animated Features Bento with Live Diagrams */}
      <LiveLogisticsDiagram
        routes={routes}
        alerts={alerts}
        onNavigate={onNavigate}
      />
    </div>
  );
}
