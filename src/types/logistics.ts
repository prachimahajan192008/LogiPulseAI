export type PageId =
  | 'overview'
  | 'route-optimizer'
  | 'eta-predictor'
  | 'demand-forecasting'
  | 'supply-intelligence'
  | 'shipment-tracking'
  | 'analytics'
  | 'settings';

export type MapStyleId = 'dark' | 'clean' | 'satellite';

export type TrafficLevel = 'Low' | 'Moderate' | 'Heavy' | 'Severe';

export type VehicleType =
  | 'EV Delivery Van'
  | '14ft Cargo Truck'
  | 'Cold-Chain Reefer'
  | 'Express Cargo Bike';

export type PriorityLevel = 'Critical' | 'High' | 'Standard';

export type ShipmentStatus = 'In Transit' | 'Delivered' | 'Delayed' | 'Scheduled';

export interface LatLng {
  lat: number;
  lng: number;
}

export interface WarehouseNode {
  id: string;
  name: string;
  code: string;
  area: string;
  coords: LatLng;
  capacityKg: number;
  activeDocks: number;
  totalDocks: number;
}

export interface DeliveryStop {
  id: string;
  name: string;
  area: string;
  coords: LatLng;
  demandKg: number;
  priority: PriorityLevel;
  timeWindow: string;
  packages: number;
}

export interface FleetRoute {
  id: string;
  name: string;
  corridor: string;
  vehicleId: string;
  vehicleLabel: string;
  vehicleType: VehicleType;
  driverName: string;
  shipmentId: string;
  status: ShipmentStatus;
  color: 'cyan' | 'blue' | 'violet' | 'green' | 'orange';
  hexColor: string;
  warehouseId: string;
  stopIds: string[];
  waypoints: LatLng[];
  distanceKm: number;
  etaMinutes: number;
  loadKg: number;
  capacityKg: number;
  initialProgress: number;
}

export interface ShipmentRecord {
  id: string;
  orderRef: string;
  customer: string;
  origin: string;
  destination: string;
  destinationArea: string;
  vehicleId: string;
  vehicleType: VehicleType;
  driver: string;
  status: ShipmentStatus;
  priority: PriorityLevel;
  distanceKm: number;
  stopsCount: number;
  traffic: TrafficLevel;
  dispatchedAt: string;
  scheduledArrival: string;
  progressPct: number;
  weightKg: number;
  cargoCategory: string;
  temperatureC?: number;
  routeId?: string;
}

export interface ActivityEvent {
  id: string;
  type:
    | 'dispatched'
    | 'delivered'
    | 'optimized'
    | 'delay'
    | 'shortage';
  title: string;
  description: string;
  timestamp: string;
  priority: 'Critical' | 'Warning' | 'Normal' | 'Info';
  entityRef: string;
  routeId?: string;
  pageLink?: PageId;
}

export interface RiskAlert {
  id: string;
  severity: 'Critical' | 'Medium' | 'Low';
  category: 'Delayed Shipments' | 'Inventory Shortages' | 'High-Demand Locations';
  title: string;
  location: string;
  affectedEntity: string;
  detectedAt: string;
  impactSummary: string;
  rootCause: string;
  recommendedActions: string[];
  read: boolean;
  mitigated: boolean;
}

export interface ProductForecastSKU {
  id: string;
  sku: string;
  name: string;
  category: string;
  unitPriceInr: number;
  baseDailyDemand: number;
  trendSlope: number;
  seasonalityAmp: number;
  leadTimeDays: number;
  safetyStock: number;
  hubInventory: Record<string, number>;
}

export interface ForecastPoint {
  dateLabel: string;
  dayIndex: number;
  historical: number | null;
  predicted: number | null;
  upperBound: number | null;
  lowerBound: number | null;
  isForecast: boolean;
}

export interface ForecastSummary {
  points: ForecastPoint[];
  currentStock: number;
  projectedTotalDemand: number;
  avgDailyPredicted: number;
  peakDemandDay: string;
  peakDemandUnits: number;
  stockoutDayLabel: string | null;
  daysOfCover: number;
  shortageUnits: number;
  shortageRisk: 'Critical' | 'Moderate' | 'Healthy';
  recommendedReplenishment: number;
  reorderDateLabel: string;
}

export interface OptimizedVehiclePlan {
  vehicleIndex: number;
  vehicleName: string;
  colorHex: string;
  colorClass: 'cyan' | 'blue' | 'violet' | 'green' | 'orange';
  stops: DeliveryStop[];
  waypoints: LatLng[];
  distanceKm: number;
  estimatedMinutes: number;
  loadKg: number;
  capacityKg: number;
}

export interface RouteOptimizationResult {
  warehouse: WarehouseNode;
  originalWaypoints: LatLng[];
  originalDistanceKm: number;
  originalDurationMin: number;
  optimizedDistanceKm: number;
  optimizedDurationMin: number;
  distanceSavedKm: number;
  distanceSavedPct: number;
  timeSavedMin: number;
  fuelSavedLiters: number;
  vehiclePlans: OptimizedVehiclePlan[];
  unassignedStops: DeliveryStop[];
}

export interface ETAPredictionResult {
  predictedDurationMin: number;
  baselineDurationMin: number;
  trafficPenaltyMin: number;
  stopDwellMin: number;
  estimatedArrivalTime: string;
  delayMinutes: number;
  delayProbabilityPct: number;
  riskLevel: 'Low' | 'Moderate' | 'High';
  confidencePct: number;
  milestones: Array<{
    id: string;
    label: string;
    location: string;
    time: string;
    kind: 'Actual' | 'Predicted' | 'Estimated';
    completed: boolean;
  }>;
}

export interface AppSettings {
  distanceUnit: 'km' | 'mi';
  timeFormat: '24h' | '12h';
  defaultMapStyle: MapStyleId;
  simulationSpeed: 1 | 2 | 4;
  autoLiveFeed: boolean;
  delayAlertThresholdMin: number;
  lowStockAlertDays: number;
}
