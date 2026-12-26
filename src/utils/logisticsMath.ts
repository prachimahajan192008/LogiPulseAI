import type {
  DeliveryStop,
  ETAPredictionResult,
  ForecastPoint,
  ForecastSummary,
  LatLng,
  OptimizedVehiclePlan,
  ProductForecastSKU,
  RouteOptimizationResult,
  TrafficLevel,
  VehicleType,
  WarehouseNode,
} from '../types/logistics';

const EARTH_RADIUS_KM = 6371;
// Realistic Pune urban/peri-urban road circuity factor over straight-line Haversine
const ROAD_CIRCUITY_FACTOR = 1.24;

export function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function toDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/**
 * Great-circle distance between two coordinates in kilometers.
 */
export function haversineDistanceKm(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * EARTH_RADIUS_KM * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Computes total polyline path distance in kilometers.
 */
export function polylineLengthKm(coords: LatLng[]): number {
  if (coords.length < 2) return 0;
  let total = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    total += haversineDistanceKm(coords[i], coords[i + 1]);
  }
  return total;
}

/**
 * Bearing in degrees (0-360, clockwise from North) between two points.
 */
export function calculateBearing(from: LatLng, to: LatLng): number {
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);
  const dLng = toRad(to.lng - from.lng);

  const y = Math.sin(dLng) * Math.cos(lat2);
  const x =
    Math.cos(lat1) * Math.sin(lat2) -
    Math.sin(lat1) * Math.cos(lat2) * Math.cos(dLng);
  const brng = toDeg(Math.atan2(y, x));
  return (brng + 360) % 360;
}

/**
 * Interpolates an exact position and heading along a multi-point route polyline
 * given normalized progress in [0, 1].
 */
export function interpolateAlongRoute(
  coords: LatLng[],
  progress: number
): { lat: number; lng: number; bearing: number } {
  if (coords.length === 0) {
    return { lat: 18.5204, lng: 73.8567, bearing: 0 };
  }
  if (coords.length === 1) {
    return { lat: coords[0].lat, lng: coords[0].lng, bearing: 0 };
  }

  const clamped = Math.max(0, Math.min(1, progress));
  const segLengths: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < coords.length - 1; i++) {
    const len = haversineDistanceKm(coords[i], coords[i + 1]);
    segLengths.push(len);
    totalLen += len;
  }

  if (totalLen === 0) {
    return { lat: coords[0].lat, lng: coords[0].lng, bearing: 0 };
  }

  const targetDist = clamped * totalLen;
  let accumulated = 0;

  for (let i = 0; i < segLengths.length; i++) {
    const segLen = segLengths[i];
    if (accumulated + segLen >= targetDist || i === segLengths.length - 1) {
      const localT = segLen > 0 ? (targetDist - accumulated) / segLen : 0;
      const clampedT = Math.max(0, Math.min(1, localT));
      const p1 = coords[i];
      const p2 = coords[i + 1];
      return {
        lat: p1.lat + (p2.lat - p1.lat) * clampedT,
        lng: p1.lng + (p2.lng - p1.lng) * clampedT,
        bearing: calculateBearing(p1, p2),
      };
    }
    accumulated += segLen;
  }

  const last = coords[coords.length - 1];
  const prev = coords[coords.length - 2];
  return {
    lat: last.lat,
    lng: last.lng,
    bearing: calculateBearing(prev, last),
  };
}

/**
 * Generates realistic Pune arterial intermediate curve points between two stops
 * so simulated road corridors follow smooth highway bends rather than bare chords.
 */
export function buildCorridorSegment(from: LatLng, to: LatLng): LatLng[] {
  const dist = haversineDistanceKm(from, to);
  if (dist < 1.2) return [from, to];

  const dLat = to.lat - from.lat;
  const dLng = to.lng - from.lng;
  // Deterministic subtle perpendicular offset simulating arterial road alignment
  const seed = Math.sin(from.lat * 127.1 + to.lng * 311.7);
  const curveSign = seed >= 0 ? 1 : -1;
  const curveAmp = Math.min(0.14, 0.06 + dist * 0.0025) * curveSign;

  const p1: LatLng = {
    lat: from.lat + dLat * 0.33 - dLng * curveAmp * 0.7,
    lng: from.lng + dLng * 0.33 + dLat * curveAmp * 0.7,
  };
  const p2: LatLng = {
    lat: from.lat + dLat * 0.68 - dLng * curveAmp * 0.45,
    lng: from.lng + dLng * 0.68 + dLat * curveAmp * 0.45,
  };

  return [from, p1, p2, to];
}

export function buildFullCorridor(nodes: LatLng[]): LatLng[] {
  if (nodes.length < 2) return nodes;
  const full: LatLng[] = [];
  for (let i = 0; i < nodes.length - 1; i++) {
    const seg = buildCorridorSegment(nodes[i], nodes[i + 1]);
    if (i === 0) {
      full.push(...seg);
    } else {
      full.push(...seg.slice(1));
    }
  }
  return full;
}

function routeSequenceDistanceKm(origin: LatLng, stops: DeliveryStop[]): number {
  if (stops.length === 0) return 0;
  let total = haversineDistanceKm(origin, stops[0].coords);
  for (let i = 0; i < stops.length - 1; i++) {
    total += haversineDistanceKm(stops[i].coords, stops[i + 1].coords);
  }
  // Return to depot
  total += haversineDistanceKm(stops[stops.length - 1].coords, origin);
  return total * ROAD_CIRCUITY_FACTOR;
}

/**
 * 2-opt local search improving a single vehicle's stop order while starting/ending at depot.
 */
function twoOptImprove(origin: LatLng, initialOrder: DeliveryStop[]): DeliveryStop[] {
  if (initialOrder.length <= 2) return [...initialOrder];
  let best = [...initialOrder];
  let bestDist = routeSequenceDistanceKm(origin, best);
  let improved = true;
  let iterations = 0;

  while (improved && iterations < 50) {
    improved = false;
    iterations++;
    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, j + 1).reverse(),
          ...best.slice(j + 1),
        ];
        const candidateDist = routeSequenceDistanceKm(origin, candidate);
        if (candidateDist + 0.001 < bestDist) {
          best = candidate;
          bestDist = candidateDist;
          improved = true;
        }
      }
    }
  }

  return best;
}

const PLAN_PALETTE: Array<{
  hex: string;
  cls: 'cyan' | 'blue' | 'violet' | 'green' | 'orange';
}> = [
  { hex: '#20D9E8', cls: 'cyan' },
  { hex: '#398BFF', cls: 'blue' },
  { hex: '#9875FF', cls: 'violet' },
  { hex: '#21D69A', cls: 'green' },
  { hex: '#FFB454', cls: 'orange' },
];

const PRIORITY_WEIGHT: Record<DeliveryStop['priority'], number> = {
  Critical: 0.72,
  High: 0.88,
  Standard: 1.0,
};

/**
 * Real multi-vehicle capacitated route optimization (sweep clustering + nearest-neighbor + 2-opt).
 * Computes genuine Original (naive input sequence) vs Optimized road distance and duration.
 */
export function optimizeRouteVRP(
  warehouse: WarehouseNode,
  selectedStops: DeliveryStop[],
  vehicleCount: number,
  vehicleCapacityKg: number,
  prioritizeUrgent: boolean = true
): RouteOptimizationResult {
  const clampedVehicles = Math.max(1, Math.min(5, Math.floor(vehicleCount)));
  const safeCapacity = Math.max(100, vehicleCapacityKg);

  if (selectedStops.length === 0) {
    return {
      warehouse,
      originalWaypoints: [warehouse.coords],
      originalDistanceKm: 0,
      originalDurationMin: 0,
      optimizedDistanceKm: 0,
      optimizedDurationMin: 0,
      distanceSavedKm: 0,
      distanceSavedPct: 0,
      timeSavedMin: 0,
      fuelSavedLiters: 0,
      vehiclePlans: [],
      unassignedStops: [],
    };
  }

  // 1. Compute baseline ("Original") unoptimized route: sequential dispatch across vehicles in order provided
  const originalChunks: DeliveryStop[][] = [];
  let currentChunk: DeliveryStop[] = [];
  let currentLoad = 0;

  for (const stop of selectedStops) {
    if (
      currentChunk.length > 0 &&
      currentLoad + stop.demandKg > safeCapacity &&
      originalChunks.length + 1 < clampedVehicles
    ) {
      originalChunks.push(currentChunk);
      currentChunk = [stop];
      currentLoad = stop.demandKg;
    } else {
      currentChunk.push(stop);
      currentLoad += stop.demandKg;
    }
  }
  if (currentChunk.length > 0) {
    originalChunks.push(currentChunk);
  }

  let originalDistanceKm = 0;
  const originalNodes: LatLng[] = [warehouse.coords];
  for (const chunk of originalChunks) {
    originalDistanceKm += routeSequenceDistanceKm(warehouse.coords, chunk);
    for (const s of chunk) {
      originalNodes.push(s.coords);
    }
    originalNodes.push(warehouse.coords);
  }
  const originalWaypoints = buildFullCorridor(originalNodes);
  // Avg Pune urban logistics speed 26 km/h + 7 min per stop dwell
  const originalDurationMin = Math.round(
    (originalDistanceKm / 26) * 60 + selectedStops.length * 7
  );

  // 2. Optimized allocation: angular sweep clustering around warehouse for multi-vehicle separation,
  // then nearest-neighbor + 2-opt per vehicle.
  const stopsWithAngle = selectedStops.map((stop) => ({
    stop,
    angle: Math.atan2(
      stop.coords.lat - warehouse.coords.lat,
      stop.coords.lng - warehouse.coords.lng
    ),
  }));
  stopsWithAngle.sort((a, b) => a.angle - b.angle);

  const buckets: DeliveryStop[][] = Array.from({ length: clampedVehicles }, () => []);
  const bucketLoads: number[] = Array.from({ length: clampedVehicles }, () => 0);
  const unassignedStops: DeliveryStop[] = [];

  // Target balanced stops per vehicle while strictly honoring capacity
  const targetPerVehicle = Math.ceil(stopsWithAngle.length / clampedVehicles);
  let activeBucket = 0;

  for (const { stop } of stopsWithAngle) {
    // Advance bucket if current bucket reached target count or exceeds capacity
    let placed = false;
    for (let offset = 0; offset < clampedVehicles; offset++) {
      const idx = (activeBucket + offset) % clampedVehicles;
      const fitsCapacity = bucketLoads[idx] + stop.demandKg <= safeCapacity;
      const underTarget = buckets[idx].length < targetPerVehicle;
      if (fitsCapacity && (underTarget || offset > 0)) {
        buckets[idx].push(stop);
        bucketLoads[idx] += stop.demandKg;
        if (buckets[idx].length >= targetPerVehicle && idx === activeBucket) {
          activeBucket = Math.min(clampedVehicles - 1, activeBucket + 1);
        }
        placed = true;
        break;
      }
    }
    if (!placed) {
      unassignedStops.push(stop);
    }
  }

  // Run nearest-neighbor + 2-opt on each non-empty vehicle bucket
  const vehiclePlans: OptimizedVehiclePlan[] = [];
  let optimizedDistanceKm = 0;

  buckets.forEach((bucket, idx) => {
    if (bucket.length === 0) return;

    const remaining = [...bucket];
    const nnOrder: DeliveryStop[] = [];
    let cursor = warehouse.coords;

    while (remaining.length > 0) {
      let bestIdx = 0;
      let bestScore = Infinity;
      for (let i = 0; i < remaining.length; i++) {
        const d = haversineDistanceKm(cursor, remaining[i].coords);
        const weight = prioritizeUrgent
          ? PRIORITY_WEIGHT[remaining[i].priority]
          : 1.0;
        const score = d * weight;
        if (score < bestScore) {
          bestScore = score;
          bestIdx = i;
        }
      }
      const nextStop = remaining.splice(bestIdx, 1)[0];
      nnOrder.push(nextStop);
      cursor = nextStop.coords;
    }

    const improvedOrder = twoOptImprove(warehouse.coords, nnOrder);
    const distKm = Number(
      routeSequenceDistanceKm(warehouse.coords, improvedOrder).toFixed(1)
    );
    optimizedDistanceKm += distKm;

    const estMin = Math.round((distKm / 28.5) * 60 + improvedOrder.length * 6);
    const loadKg = improvedOrder.reduce((sum, s) => sum + s.demandKg, 0);
    const palette = PLAN_PALETTE[idx % PLAN_PALETTE.length];

    const routeNodes: LatLng[] = [
      warehouse.coords,
      ...improvedOrder.map((s) => s.coords),
      warehouse.coords,
    ];

    vehiclePlans.push({
      vehicleIndex: idx + 1,
      vehicleName: `LP-PNQ-0${idx + 1}`,
      colorHex: palette.hex,
      colorClass: palette.cls,
      stops: improvedOrder,
      waypoints: buildFullCorridor(routeNodes),
      distanceKm: distKm,
      estimatedMinutes: estMin,
      loadKg,
      capacityKg: safeCapacity,
    });
  });

  // Guard: if input sequence was already optimal (e.g., 1-2 stops), never inflate or fabricate savings
  const roundedOriginal = Number(originalDistanceKm.toFixed(1));
  const roundedOptimized = Number(optimizedDistanceKm.toFixed(1));

  // If single-vehicle multi-stop optimization somehow matches/exceeds original due to priority weight, fallback to pure 2-opt of original
  let finalOptimizedDist = roundedOptimized;
  if (
    unassignedStops.length === 0 &&
    finalOptimizedDist > roundedOriginal &&
    vehiclePlans.length === 1
  ) {
    const pureImproved = twoOptImprove(warehouse.coords, selectedStops);
    const pureDist = Number(
      routeSequenceDistanceKm(warehouse.coords, pureImproved).toFixed(1)
    );
    if (pureDist <= roundedOriginal) {
      finalOptimizedDist = pureDist;
      vehiclePlans[0].stops = pureImproved;
      vehiclePlans[0].distanceKm = pureDist;
      vehiclePlans[0].estimatedMinutes = Math.round(
        (pureDist / 28.5) * 60 + pureImproved.length * 6
      );
      vehiclePlans[0].waypoints = buildFullCorridor([
        warehouse.coords,
        ...pureImproved.map((s) => s.coords),
        warehouse.coords,
      ]);
    }
  }

  const optimizedDurationMin = vehiclePlans.reduce(
    (sum, plan) => sum + plan.estimatedMinutes,
    0
  );
  const distanceSavedKm = Math.max(
    0,
    Number((roundedOriginal - finalOptimizedDist).toFixed(1))
  );
  const distanceSavedPct =
    roundedOriginal > 0
      ? Number(((distanceSavedKm / roundedOriginal) * 100).toFixed(1))
      : 0;
  const timeSavedMin = Math.max(0, originalDurationMin - optimizedDurationMin);
  // Commercial light cargo vehicle avg ~0.14 L/km fuel burn
  const fuelSavedLiters = Number((distanceSavedKm * 0.14).toFixed(1));

  return {
    warehouse,
    originalWaypoints,
    originalDistanceKm: roundedOriginal,
    originalDurationMin,
    optimizedDistanceKm: finalOptimizedDist,
    optimizedDurationMin,
    distanceSavedKm,
    distanceSavedPct,
    timeSavedMin,
    fuelSavedLiters,
    vehiclePlans,
    unassignedStops,
  };
}

const VEHICLE_BASE_SPEED_KMPH: Record<VehicleType, number> = {
  'EV Delivery Van': 34,
  '14ft Cargo Truck': 27,
  'Cold-Chain Reefer': 29,
  'Express Cargo Bike': 39,
};

const TRAFFIC_MULTIPLIER: Record<TrafficLevel, number> = {
  Low: 1.0,
  Moderate: 1.24,
  Heavy: 1.58,
  Severe: 1.95,
};

const TRAFFIC_DELAY_PROB: Record<TrafficLevel, number> = {
  Low: 8,
  Moderate: 24,
  Heavy: 58,
  Severe: 82,
};

function formatClockTime(baseDate: Date, addMinutes: number, use24h: boolean): string {
  const target = new Date(baseDate.getTime() + addMinutes * 60_000);
  const hours = target.getHours();
  const mins = target.getMinutes().toString().padStart(2, '0');
  if (use24h) {
    return `${hours.toString().padStart(2, '0')}:${mins}`;
  }
  const suffix = hours >= 12 ? 'PM' : 'AM';
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${h12}:${mins} ${suffix}`;
}

/**
 * Physics & congestion-based deterministic ETA prediction model.
 */
export function predictShipmentETA(params: {
  distanceKm: number;
  traffic: TrafficLevel;
  vehicleType: VehicleType;
  stopsCount: number;
  originName: string;
  destinationName: string;
  progressPct?: number;
  use24h?: boolean;
  referenceTime?: Date;
}): ETAPredictionResult {
  const {
    distanceKm,
    traffic,
    vehicleType,
    stopsCount,
    originName,
    destinationName,
    progressPct = 35,
    use24h = true,
    referenceTime = new Date(2026, 11, 25, 10, 15, 0),
  } = params;

  const safeDistance = Math.max(1, distanceKm);
  const safeStops = Math.max(1, Math.min(20, stopsCount));
  const baseSpeed = VEHICLE_BASE_SPEED_KMPH[vehicleType];
  const trafficMult = TRAFFIC_MULTIPLIER[traffic];

  const baselineDriveMin = (safeDistance / baseSpeed) * 60;
  const trafficDriveMin = baselineDriveMin * trafficMult;
  const trafficPenaltyMin = Math.round(trafficDriveMin - baselineDriveMin);
  const dwellPerStop = vehicleType === 'Express Cargo Bike' ? 3.5 : 6.5;
  const stopDwellMin = Math.round(safeStops * dwellPerStop);

  const totalPredictedMin = Math.round(trafficDriveMin + stopDwellMin);
  const remainingFraction = Math.max(0.08, (100 - progressPct) / 100);
  const remainingDurationMin = Math.max(
    4,
    Math.round(totalPredictedMin * remainingFraction)
  );

  const baselineTotalMin = Math.round(baselineDriveMin + safeStops * 5);
  const delayMinutes = Math.max(0, totalPredictedMin - baselineTotalMin);

  const rawProb =
    TRAFFIC_DELAY_PROB[traffic] +
    Math.min(14, safeStops * 1.6) +
    (vehicleType === '14ft Cargo Truck' ? 5 : 0);
  const delayProbabilityPct = Math.max(4, Math.min(96, Math.round(rawProb)));

  const riskLevel: ETAPredictionResult['riskLevel'] =
    delayProbabilityPct >= 55
      ? 'High'
      : delayProbabilityPct >= 26
      ? 'Moderate'
      : 'Low';

  const confidencePct =
    traffic === 'Severe' ? 84 : traffic === 'Heavy' ? 89 : 94;

  const estimatedArrivalTime = formatClockTime(
    referenceTime,
    remainingDurationMin,
    use24h
  );

  const elapsedMin = Math.max(5, totalPredictedMin - remainingDurationMin);
  const midpointRemaining = Math.round(remainingDurationMin * 0.48);

  const milestones: ETAPredictionResult['milestones'] = [
    {
      id: 'ms-1',
      label: 'Dispatched from Hub',
      location: originName,
      time: formatClockTime(referenceTime, -elapsedMin, use24h),
      kind: 'Actual',
      completed: true,
    },
    {
      id: 'ms-2',
      label: 'Arterial Corridor Checkpoint',
      location: 'Pune Ring Bypass Junction',
      time: formatClockTime(referenceTime, -Math.round(elapsedMin * 0.35), use24h),
      kind: 'Actual',
      completed: progressPct >= 30,
    },
    {
      id: 'ms-3',
      label: `Intermediate Drops (${Math.max(1, safeStops - 1)} stops)`,
      location: `${destinationName} Sector Zone`,
      time: formatClockTime(referenceTime, midpointRemaining, use24h),
      kind: 'Estimated',
      completed: progressPct >= 80,
    },
    {
      id: 'ms-4',
      label: 'Final Delivery Handover',
      location: destinationName,
      time: estimatedArrivalTime,
      kind: 'Predicted',
      completed: progressPct >= 100,
    },
  ];

  return {
    predictedDurationMin: remainingDurationMin,
    baselineDurationMin: baselineTotalMin,
    trafficPenaltyMin,
    stopDwellMin,
    estimatedArrivalTime,
    delayMinutes,
    delayProbabilityPct,
    riskLevel,
    confidencePct,
    milestones,
  };
}

/**
 * Deterministic historical + seasonal trend demand forecasting model.
 */
export function computeDemandForecast(
  sku: ProductForecastSKU,
  locationId: string,
  horizonDays: number,
  inventoryOverride?: number
): ForecastSummary {
  const historicalDays = 21;
  const currentStock =
    inventoryOverride !== undefined
      ? inventoryOverride
      : sku.hubInventory[locationId] ?? 1200;

  // Deterministic location multiplier so switching locations yields genuinely distinct regional curves
  const locationHash = locationId
    .split('')
    .reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  const locMultiplier = 0.78 + ((locationHash % 45) / 100);

  const points: ForecastPoint[] = [];
  const baseDate = new Date(2026, 11, 25); // Dec 25, 2026

  const formatShortDate = (offsetDays: number) => {
    const d = new Date(baseDate.getTime() + offsetDays * 86_400_000);
    return d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  };

  // Historical points (-20..0)
  let lastHistoricalValue = 0;
  for (let i = -historicalDays + 1; i <= 0; i++) {
    const dayPos = i + historicalDays;
    const weeklyWave = Math.sin((dayPos / 7) * Math.PI * 2) * sku.seasonalityAmp;
    const noise = Math.cos(dayPos * 1.9 + locationHash) * (sku.baseDailyDemand * 0.05);
    const val = Math.max(
      12,
      Math.round(
        (sku.baseDailyDemand + dayPos * sku.trendSlope + weeklyWave) *
          locMultiplier +
          noise
      )
    );
    lastHistoricalValue = val;
    points.push({
      dateLabel: formatShortDate(i),
      dayIndex: i,
      historical: val,
      predicted: i === 0 ? val : null, // Bridge seamlessly at Today
      upperBound: i === 0 ? val : null,
      lowerBound: i === 0 ? val : null,
      isForecast: false,
    });
  }

  // Forecast points (1..horizonDays)
  let cumulativeDemand = 0;
  let peakDemandUnits = 0;
  let peakDemandDay = '';
  let stockoutDayLabel: string | null = null;
  let daysOfCover = horizonDays;

  for (let d = 1; d <= horizonDays; d++) {
    const dayPos = historicalDays + d;
    const weeklyWave = Math.sin((dayPos / 7) * Math.PI * 2) * sku.seasonalityAmp;
    const predicted = Math.max(
      14,
      Math.round(
        (sku.baseDailyDemand + dayPos * sku.trendSlope + weeklyWave) *
          locMultiplier
      )
    );
    const spread = Math.round(predicted * (0.07 + (d / horizonDays) * 0.09));

    cumulativeDemand += predicted;
    if (predicted > peakDemandUnits) {
      peakDemandUnits = predicted;
      peakDemandDay = formatShortDate(d);
    }
    if (stockoutDayLabel === null && cumulativeDemand > currentStock) {
      stockoutDayLabel = formatShortDate(d);
      daysOfCover = Math.max(1, d - 1);
    }

    points.push({
      dateLabel: formatShortDate(d),
      dayIndex: d,
      historical: null,
      predicted,
      upperBound: predicted + spread,
      lowerBound: Math.max(5, predicted - spread),
      isForecast: true,
    });
  }

  const avgDailyPredicted = Math.round(cumulativeDemand / horizonDays);
  if (stockoutDayLabel === null && avgDailyPredicted > 0) {
    daysOfCover = Math.round(currentStock / avgDailyPredicted);
  }

  const shortageUnits = Math.max(
    0,
    cumulativeDemand + sku.safetyStock - currentStock
  );

  const shortageRisk: ForecastSummary['shortageRisk'] =
    daysOfCover <= sku.leadTimeDays + 2
      ? 'Critical'
      : shortageUnits > 0
      ? 'Moderate'
      : 'Healthy';

  const recommendedReplenishment =
    shortageUnits > 0
      ? Math.ceil(shortageUnits / 50) * 50
      : Math.max(0, Math.round(avgDailyPredicted * sku.leadTimeDays - currentStock * 0.1));

  const reorderOffset = Math.max(1, daysOfCover - sku.leadTimeDays);
  const reorderDateLabel =
    shortageRisk === 'Critical'
      ? 'Immediate (Today)'
      : formatShortDate(Math.min(horizonDays, reorderOffset));

  // Suppress unused variable warning while keeping smooth bridge explicit
  void lastHistoricalValue;

  return {
    points,
    currentStock,
    projectedTotalDemand: cumulativeDemand,
    avgDailyPredicted,
    peakDemandDay,
    peakDemandUnits,
    stockoutDayLabel,
    daysOfCover,
    shortageUnits,
    shortageRisk,
    recommendedReplenishment,
    reorderDateLabel,
  };
}
