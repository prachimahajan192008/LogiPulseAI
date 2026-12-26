import test from 'node:test';
import assert from 'node:assert/strict';
import {
  haversineDistanceKm,
  interpolateAlongRoute,
  optimizeRouteVRP,
  predictShipmentETA,
  computeDemandForecast,
} from './logisticsMath';
import type { DeliveryStop, ProductForecastSKU, WarehouseNode } from '../types/logistics';

const chakanWarehouse: WarehouseNode = {
  id: 'wh-chakan',
  name: 'Chakan Central Logistics Hub',
  code: 'PNQ-CHK-01',
  area: 'Chakan MIDC',
  coords: { lat: 18.7606, lng: 73.8636 },
  capacityKg: 48000,
  activeDocks: 14,
  totalDocks: 16,
};

const sampleStops: DeliveryStop[] = [
  {
    id: 'st-hadapsar',
    name: 'Hadapsar Industrial Hub',
    area: 'Hadapsar',
    coords: { lat: 18.5089, lng: 73.9260 },
    demandKg: 420,
    priority: 'Standard',
    timeWindow: '10:00 - 13:00',
    packages: 28,
  },
  {
    id: 'st-hinjewadi',
    name: 'Hinjewadi Phase 2 Depot',
    area: 'Hinjewadi',
    coords: { lat: 18.5913, lng: 73.7389 },
    demandKg: 360,
    priority: 'Critical',
    timeWindow: '09:30 - 11:30',
    packages: 22,
  },
  {
    id: 'st-kharadi',
    name: 'Kharadi EON Logistics Bay',
    area: 'Kharadi',
    coords: { lat: 18.5515, lng: 73.9420 },
    demandKg: 310,
    priority: 'High',
    timeWindow: '10:30 - 12:30',
    packages: 19,
  },
  {
    id: 'st-wakad',
    name: 'Wakad Distribution Point',
    area: 'Wakad',
    coords: { lat: 18.5987, lng: 73.7685 },
    demandKg: 290,
    priority: 'Standard',
    timeWindow: '11:00 - 14:00',
    packages: 18,
  },
  {
    id: 'st-baner',
    name: 'Baner Retail Consolidation',
    area: 'Baner',
    coords: { lat: 18.5590, lng: 73.7868 },
    demandKg: 250,
    priority: 'High',
    timeWindow: '10:00 - 12:00',
    packages: 15,
  },
];

test('haversineDistanceKm computes realistic Pune Chakan-to-Hinjewadi distance', () => {
  const dist = haversineDistanceKm(chakanWarehouse.coords, sampleStops[1].coords);
  assert.ok(dist > 20 && dist < 26, `Expected ~23km, got ${dist}`);
  assert.equal(haversineDistanceKm(chakanWarehouse.coords, chakanWarehouse.coords), 0);
});

test('interpolateAlongRoute accurately interpolates endpoints and midpoint', () => {
  const line = [
    { lat: 18.5, lng: 73.8 },
    { lat: 18.6, lng: 73.8 },
  ];
  const start = interpolateAlongRoute(line, 0);
  const mid = interpolateAlongRoute(line, 0.5);
  const end = interpolateAlongRoute(line, 1);

  assert.ok(Math.abs(start.lat - 18.5) < 1e-6);
  assert.ok(Math.abs(mid.lat - 18.55) < 1e-4);
  assert.ok(Math.abs(end.lat - 18.6) < 1e-6);
  assert.ok(mid.bearing < 1 || mid.bearing > 359, 'Heading north should be ~0 deg');
});

test('optimizeRouteVRP finds real savings on zig-zag stop order without fabricating metrics', () => {
  // Zig-zag order across East/West Pune: Hadapsar -> Hinjewadi -> Kharadi -> Wakad -> Baner
  const result = optimizeRouteVRP(chakanWarehouse, sampleStops, 1, 2500, false);

  assert.equal(result.unassignedStops.length, 0);
  assert.equal(result.vehiclePlans.length, 1);
  assert.ok(
    result.optimizedDistanceKm < result.originalDistanceKm,
    `Expected optimized (${result.optimizedDistanceKm}) < original (${result.originalDistanceKm})`
  );
  assert.equal(
    Number((result.originalDistanceKm - result.optimizedDistanceKm).toFixed(1)),
    result.distanceSavedKm
  );
  assert.ok(result.distanceSavedKm > 5, 'Should save meaningful distance on zig-zag route');
});

test('optimizeRouteVRP respects multi-vehicle capacity constraints', () => {
  const result = optimizeRouteVRP(chakanWarehouse, sampleStops, 2, 1000, true);
  assert.equal(result.vehiclePlans.length, 2);
  for (const plan of result.vehiclePlans) {
    assert.ok(plan.loadKg <= 1000, `Vehicle load ${plan.loadKg} exceeded 1000kg`);
  }
});

test('predictShipmentETA increases duration and risk under Heavy vs Low traffic', () => {
  const lowTraffic = predictShipmentETA({
    distanceKm: 32,
    traffic: 'Low',
    vehicleType: 'EV Delivery Van',
    stopsCount: 4,
    originName: 'Chakan',
    destinationName: 'Hinjewadi',
    progressPct: 0,
  });

  const heavyTraffic = predictShipmentETA({
    distanceKm: 32,
    traffic: 'Heavy',
    vehicleType: 'EV Delivery Van',
    stopsCount: 4,
    originName: 'Chakan',
    destinationName: 'Hinjewadi',
    progressPct: 0,
  });

  assert.ok(heavyTraffic.predictedDurationMin > lowTraffic.predictedDurationMin);
  assert.ok(heavyTraffic.delayProbabilityPct > lowTraffic.delayProbabilityPct);
  assert.equal(lowTraffic.riskLevel, 'Low');
  assert.equal(heavyTraffic.riskLevel, 'High');
  assert.equal(heavyTraffic.milestones.length, 4);
});

test('computeDemandForecast detects critical shortage when stock is below horizon demand', () => {
  const sku: ProductForecastSKU = {
    id: 'sku-test',
    sku: 'LP-ELEC-901',
    name: 'Smart Telemetry Sensors',
    category: 'Industrial IoT',
    unitPriceInr: 2400,
    baseDailyDemand: 100,
    trendSlope: 1.5,
    seasonalityAmp: 10,
    leadTimeDays: 4,
    safetyStock: 200,
    hubInventory: { 'hub-hinjewadi': 320 },
  };

  const forecast = computeDemandForecast(sku, 'hub-hinjewadi', 14);
  assert.equal(forecast.points.length, 21 + 14);
  assert.equal(forecast.shortageRisk, 'Critical');
  assert.ok(forecast.stockoutDayLabel !== null);
  assert.ok(forecast.recommendedReplenishment > 0);
});
