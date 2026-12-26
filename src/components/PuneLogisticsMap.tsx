import { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Layers,
  Maximize2,
  Minus,
  Navigation,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Truck,
  X,
} from 'lucide-react';
import type {
  DeliveryStop,
  FleetRoute,
  LatLng,
  MapStyleId,
  WarehouseNode,
} from '../types/logistics';
import { interpolateAlongRoute } from '../utils/logisticsMath';

const TILE_LAYERS: Record<
  MapStyleId,
  { label: string; url: string; referenceUrl?: string; attribution: string }
> = {
  dark: {
    label: 'Dark Tactical',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    referenceUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; Pune Network',
  },
  clean: {
    label: 'Clean Street',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
  satellite: {
    label: 'Satellite',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    referenceUrl:
      'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri',
  },
};

export interface MapOverlayRoute {
  id: string;
  name: string;
  corridor: string;
  vehicleId: string;
  vehicleLabel: string;
  driverName: string;
  shipmentId: string;
  status: string;
  colorClass: 'cyan' | 'blue' | 'violet' | 'green' | 'orange';
  hexColor: string;
  waypoints: LatLng[];
  distanceKm: number;
  etaMinutes: number;
  loadKg: number;
  capacityKg: number;
  initialProgress: number;
}

interface PuneLogisticsMapProps {
  warehouses: WarehouseNode[];
  stops: DeliveryStop[];
  routes: MapOverlayRoute[];
  comparisonOriginalWaypoints?: LatLng[];
  showComparisonOriginal?: boolean;
  defaultStyle?: MapStyleId;
  defaultSpeed?: 1 | 2 | 4;
  selectedRouteId?: string | null;
  onSelectRoute?: (routeId: string | null) => void;
  onInspectShipment?: (shipmentId: string) => void;
  heightClass?: string;
  modeLabel?: string;
  externalPlayTrigger?: number;
}

function createWarehouseIcon(code: string) {
  return L.divIcon({
    className: 'logipulse-warehouse-icon',
    html: `
      <div style="display:flex;align-items:center;gap:6px;transform:translate(-14px,-14px);">
        <div style="width:28px;height:28px;border-radius:8px;background:#080B12;border:2px solid #398BFF;box-shadow:0 0 18px rgba(57,139,255,0.65);display:flex;align-items:center;justify-content:center;">
          <div style="width:10px;height:10px;border-radius:2px;background:#20D9E8;"></div>
        </div>
        <div style="background:rgba(17,27,43,0.92);border:1px solid rgba(57,139,255,0.4);color:#F5F7FC;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:600;padding:2px 6px;border-radius:6px;white-space:nowrap;box-shadow:0 4px 12px rgba(0,0,0,0.45);">
          ${code}
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
  });
}

function createStopIcon(stop: DeliveryStop, isHighlighted: boolean) {
  const ringColor =
    stop.priority === 'Critical'
      ? '#FF5675'
      : stop.priority === 'High'
      ? '#FFB454'
      : '#20D9E8';

  return L.divIcon({
    className: 'logipulse-stop-icon',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-50%);">
        <div style="width:${isHighlighted ? 14 : 11}px;height:${isHighlighted ? 14 : 11}px;border-radius:9999px;background:#0D1320;border:2.5px solid ${ringColor};box-shadow:0 0 10px ${ringColor}88;"></div>
      </div>
    `,
    iconSize: [14, 14],
    iconAnchor: [7, 7],
  });
}

function createVehicleIcon(
  route: MapOverlayRoute,
  bearing: number,
  isSelected: boolean
) {
  const ring = isSelected
    ? `box-shadow:0 0 0 4px ${route.hexColor}44, 0 0 22px ${route.hexColor};`
    : `box-shadow:0 0 14px ${route.hexColor}99;`;

  return L.divIcon({
    className: 'logipulse-vehicle-icon',
    html: `
      <div style="position:relative;display:flex;align-items:center;gap:6px;transform:translate(-15px,-15px);cursor:pointer;">
        <div style="width:30px;height:30px;border-radius:9999px;background:#080B12;border:2px solid ${route.hexColor};${ring}display:flex;align-items:center;justify-content:center;">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="${route.hexColor}" style="transform:rotate(${Math.round(bearing)}deg);transition:transform 0.12s linear;">
            <path d="M12 2L19 21L12 17L5 21L12 2Z" />
          </svg>
        </div>
        <div style="background:rgba(8,11,18,0.92);border:1px solid ${route.hexColor}77;color:#F5F7FC;font-family:'JetBrains Mono',monospace;font-size:10px;font-weight:600;padding:2px 6px;border-radius:6px;white-space:nowrap;">
          ${route.vehicleId.split('-').slice(-2).join('-')}
        </div>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });
}

export function fleetRoutesToMapRoutes(routes: FleetRoute[]): MapOverlayRoute[] {
  return routes.map((r) => ({
    id: r.id,
    name: r.name,
    corridor: r.corridor,
    vehicleId: r.vehicleId,
    vehicleLabel: r.vehicleLabel,
    driverName: r.driverName,
    shipmentId: r.shipmentId,
    status: r.status,
    colorClass: r.color,
    hexColor: r.hexColor,
    waypoints: r.waypoints,
    distanceKm: r.distanceKm,
    etaMinutes: r.etaMinutes,
    loadKg: r.loadKg,
    capacityKg: r.capacityKg,
    initialProgress: r.initialProgress,
  }));
}

export function PuneLogisticsMap({
  warehouses,
  stops,
  routes,
  comparisonOriginalWaypoints,
  showComparisonOriginal = false,
  defaultStyle = 'dark',
  defaultSpeed = 2,
  selectedRouteId = null,
  onSelectRoute,
  onInspectShipment,
  heightClass = 'h-[520px] lg:h-[600px]',
  modeLabel = 'Pune Logistics Network',
  externalPlayTrigger = 0,
}: PuneLogisticsMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const refTileLayerRef = useRef<L.TileLayer | null>(null);
  const staticLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const routeLayerGroupRef = useRef<L.LayerGroup | null>(null);
  const vehicleMarkersRef = useRef<Map<string, L.Marker>>(new Map());
  const progressMapRef = useRef<Map<string, number>>(new Map());

  const [mapStyle, setMapStyle] = useState<MapStyleId>(defaultStyle);
  const [isPlaying, setIsPlaying] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 4>(defaultSpeed);
  const [hiddenRouteIds, setHiddenRouteIds] = useState<Record<string, boolean>>({});
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    selectedRouteId
  );
  const [showRoutesMenu, setShowRoutesMenu] = useState(false);
  const [showStyleMenu, setShowStyleMenu] = useState(false);
  const [simTickPct, setSimTickPct] = useState<Record<string, number>>({});

  const activeRouteId =
    selectedRouteId !== undefined ? selectedRouteId : internalSelectedId;

  const setActiveRouteId = (id: string | null) => {
    setInternalSelectedId(id);
    onSelectRoute?.(id);
  };

  // Sync external play trigger (e.g., from Route Optimizer "Play Route Simulation" button)
  useEffect(() => {
    if (externalPlayTrigger > 0) {
      routes.forEach((r) => progressMapRef.current.set(r.id, 0.02));
      setIsPlaying(true);
    }
  }, [externalPlayTrigger, routes]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [18.615, 73.845],
      zoom: 11,
      zoomControl: false,
      preferCanvas: false,
    });

    const layerConfig = TILE_LAYERS[mapStyle];
    const tileLayer = L.tileLayer(layerConfig.url, {
      attribution: layerConfig.attribution,
      maxZoom: 16,
    }).addTo(map);

    if (layerConfig.referenceUrl) {
      refTileLayerRef.current = L.tileLayer(layerConfig.referenceUrl, {
        maxZoom: 16,
        opacity: 0.9,
      }).addTo(map);
    }

    staticLayerGroupRef.current = L.layerGroup().addTo(map);
    routeLayerGroupRef.current = L.layerGroup().addTo(map);
    tileLayerRef.current = tileLayer;
    mapRef.current = map;

    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize();
    });
    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      refTileLayerRef.current = null;
      staticLayerGroupRef.current = null;
      routeLayerGroupRef.current = null;
      vehicleMarkersRef.current.clear();
    };
  }, []);

  // Update Tile Layer when style changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
      tileLayerRef.current = null;
    }
    if (refTileLayerRef.current) {
      map.removeLayer(refTileLayerRef.current);
      refTileLayerRef.current = null;
    }
    const cfg = TILE_LAYERS[mapStyle];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 16,
    }).addTo(map);
    if (cfg.referenceUrl) {
      refTileLayerRef.current = L.tileLayer(cfg.referenceUrl, {
        maxZoom: 16,
        opacity: 0.9,
      }).addTo(map);
    }
  }, [mapStyle]);

  // Render Warehouses & Delivery Stops
  useEffect(() => {
    const group = staticLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();

    warehouses.forEach((wh) => {
      const marker = L.marker([wh.coords.lat, wh.coords.lng], {
        icon: createWarehouseIcon(wh.code),
        title: wh.name,
        alt: wh.name,
        zIndexOffset: 200,
      });
      marker.bindPopup(`
        <div style="padding:12px 14px;">
          <div style="font-size:11px;color:#20D9E8;font-family:'JetBrains Mono',monospace;font-weight:600;">WAREHOUSE · ${wh.code}</div>
          <div style="margin-top:4px;font-size:13px;font-weight:600;color:#F5F7FC;">${wh.name}</div>
          <div style="margin-top:2px;font-size:11px;color:#95A4BA;">${wh.area}</div>
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(149,164,186,0.15);display:flex;justify-content:space-between;font-size:11px;">
            <span style="color:#95A4BA;">Active Docks</span>
            <span style="color:#F5F7FC;font-family:'JetBrains Mono',monospace;">${wh.activeDocks} / ${wh.totalDocks}</span>
          </div>
        </div>
      `);
      marker.addTo(group);
    });

    stops.forEach((st) => {
      const marker = L.marker([st.coords.lat, st.coords.lng], {
        icon: createStopIcon(st, false),
        title: `${st.name} (${st.area})`,
        alt: st.name,
        zIndexOffset: 100,
      });
      marker.bindPopup(`
        <div style="padding:12px 14px;">
          <div style="font-size:11px;color:#95A4BA;">DESTINATION · <span style="color:${
            st.priority === 'Critical'
              ? '#FF5675'
              : st.priority === 'High'
              ? '#FFB454'
              : '#20D9E8'
          };font-weight:600;">${st.priority}</span></div>
          <div style="margin-top:4px;font-size:13px;font-weight:600;color:#F5F7FC;">${st.name}</div>
          <div style="margin-top:2px;font-size:11px;color:#95A4BA;">${st.area} · Window ${st.timeWindow}</div>
          <div style="margin-top:8px;padding-top:8px;border-top:1px solid rgba(149,164,186,0.15);display:flex;justify-content:space-between;font-size:11px;">
            <span style="color:#95A4BA;">Payload</span>
            <span style="color:#F5F7FC;font-family:'JetBrains Mono',monospace;">${st.demandKg} kg (${st.packages} pkg)</span>
          </div>
        </div>
      `);
      marker.addTo(group);
    });
  }, [warehouses, stops]);

  // Render Routes & Vehicle Markers
  useEffect(() => {
    const group = routeLayerGroupRef.current;
    if (!group) return;
    group.clearLayers();
    vehicleMarkersRef.current.clear();

    // Optional original baseline comparison route (dashed amber/slate)
    if (
      showComparisonOriginal &&
      comparisonOriginalWaypoints &&
      comparisonOriginalWaypoints.length > 1
    ) {
      L.polyline(
        comparisonOriginalWaypoints.map((p) => [p.lat, p.lng] as [number, number]),
        {
          color: '#FFB454',
          weight: 2.5,
          opacity: 0.52,
          dashArray: '8 8',
        }
      ).addTo(group);
    }

    routes.forEach((route) => {
      if (hiddenRouteIds[route.id]) return;
      if (route.waypoints.length < 2) return;

      const latLngs = route.waypoints.map((p) => [p.lat, p.lng] as [number, number]);
      const isSelected = activeRouteId === route.id;

      // Ambient outer glow line (multi-layer crisp glow without heavy SVG filters)
      L.polyline(latLngs, {
        color: route.hexColor,
        weight: isSelected ? 12 : 8,
        opacity: isSelected ? 0.24 : 0.14,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      // Core glowing route line
      const coreLine = L.polyline(latLngs, {
        color: route.hexColor,
        weight: isSelected ? 3.5 : 2.5,
        opacity: isSelected ? 0.98 : 0.88,
        className: `route-glow-${route.colorClass}`,
        lineCap: 'round',
        lineJoin: 'round',
      }).addTo(group);

      coreLine.on('click', () => {
        setActiveRouteId(route.id);
      });

      // Directional flow overlay (animated while simulation plays)
      L.polyline(latLngs, {
        color: '#F5F7FC',
        weight: 1.4,
        opacity: isSelected ? 0.55 : 0.32,
        dashArray: '5 16',
        className: isPlaying ? 'route-animated-dash' : '',
      }).addTo(group);

      // Vehicle marker at current progress
      const existingProgress = progressMapRef.current.get(route.id);
      const progress =
        existingProgress !== undefined ? existingProgress : route.initialProgress;
      progressMapRef.current.set(route.id, progress);

      const pos = interpolateAlongRoute(route.waypoints, progress);
      const vMarker = L.marker([pos.lat, pos.lng], {
        icon: createVehicleIcon(route, pos.bearing, isSelected),
        title: `${route.vehicleLabel} — ${route.name}`,
        alt: route.vehicleLabel,
        zIndexOffset: isSelected ? 600 : 400,
      }).addTo(group);

      vMarker.on('click', () => {
        setActiveRouteId(route.id);
      });

      vehicleMarkersRef.current.set(route.id, vMarker);
    });
  }, [
    routes,
    hiddenRouteIds,
    activeRouteId,
    isPlaying,
    showComparisonOriginal,
    comparisonOriginalWaypoints,
  ]);

  // Smooth Simulation Playback Loop along actual route geometry
  useEffect(() => {
    if (!isPlaying) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiSync = 0;

    const animate = (now: number) => {
      const dtSec = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      // Full route traversal speed scaled by simSpeed (1x = ~32s, 2x = ~16s, 4x = ~8s)
      const deltaProgress = dtSec * 0.032 * simSpeed;
      const snapshot: Record<string, number> = {};

      routes.forEach((route) => {
        if (hiddenRouteIds[route.id] || route.waypoints.length < 2) return;
        const prev = progressMapRef.current.get(route.id) ?? route.initialProgress;
        const next = (prev + deltaProgress) % 1;
        progressMapRef.current.set(route.id, next);
        snapshot[route.id] = Math.round(next * 100);

        const marker = vehicleMarkersRef.current.get(route.id);
        if (marker) {
          const pos = interpolateAlongRoute(route.waypoints, next);
          marker.setLatLng([pos.lat, pos.lng]);
          marker.setIcon(
            createVehicleIcon(route, pos.bearing, activeRouteId === route.id)
          );
        }
      });

      if (now - lastUiSync > 350) {
        setSimTickPct(snapshot);
        lastUiSync = now;
      }

      rafId = requestAnimationFrame(animate);
    };

    rafId = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, simSpeed, routes, hiddenRouteIds, activeRouteId]);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === activeRouteId) ?? null,
    [routes, activeRouteId]
  );

  const handleZoomIn = () => mapRef.current?.zoomIn();
  const handleZoomOut = () => mapRef.current?.zoomOut();

  const handleFitBounds = () => {
    const map = mapRef.current;
    if (!map) return;
    const allPoints: [number, number][] = [];
    warehouses.forEach((w) => allPoints.push([w.coords.lat, w.coords.lng]));
    routes.forEach((r) =>
      r.waypoints.forEach((p) => allPoints.push([p.lat, p.lng]))
    );
    if (allPoints.length > 1) {
      map.fitBounds(L.latLngBounds(allPoints), { padding: [44, 44] });
    } else {
      map.setView([18.615, 73.845], 11);
    }
  };

  const handleResetSimulation = () => {
    setIsPlaying(false);
    const resetMap: Record<string, number> = {};
    routes.forEach((route) => {
      progressMapRef.current.set(route.id, route.initialProgress);
      resetMap[route.id] = Math.round(route.initialProgress * 100);
      const marker = vehicleMarkersRef.current.get(route.id);
      if (marker && route.waypoints.length >= 2) {
        const pos = interpolateAlongRoute(route.waypoints, route.initialProgress);
        marker.setLatLng([pos.lat, pos.lng]);
        marker.setIcon(
          createVehicleIcon(route, pos.bearing, activeRouteId === route.id)
        );
      }
    });
    setSimTickPct(resetMap);
  };

  const toggleRouteVisibility = (routeId: string) => {
    setHiddenRouteIds((prev) => ({ ...prev, [routeId]: !prev[routeId] }));
  };

  const selectedProgressPct = selectedRoute
    ? simTickPct[selectedRoute.id] ??
      Math.round(
        (progressMapRef.current.get(selectedRoute.id) ??
          selectedRoute.initialProgress) * 100
      )
    : 0;

  return (
    <div
      data-testid="pune-logistics-map"
      data-simulation-state={isPlaying ? 'playing' : 'paused'}
      className="relative flex flex-col rounded-2xl border border-white/[0.09] bg-[#0B111E]/90 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_54px_rgba(0,0,0,0.55)] overflow-hidden"
    >
      {/* Top Map Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-[#080D18]/90 px-3.5 py-2.5 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#398BFF]/15 text-[#20D9E8]">
            <Navigation className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[13px] font-semibold text-[#F5F7FC] truncate">
              {modeLabel}
            </h2>
            <p className="text-[11px] text-[#95A4BA] flex items-center gap-1.5 flex-wrap">
              <span>Pune, Maharashtra</span>
              <span aria-hidden="true">·</span>
              <span className="text-[#20D9E8]">
                {isPlaying
                  ? `Simulated Movement (${simSpeed}x)`
                  : 'Simulated Route Geometry'}
              </span>
            </p>
          </div>
        </div>

        {/* Simulation & Layer Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF] ${
              isPlaying
                ? 'bg-[#20D9E8] text-[#080B12] hover:bg-[#3CE4F2]'
                : 'bg-[#398BFF] text-white hover:bg-[#4E98FF]'
            }`}
          >
            {isPlaying ? (
              <>
                <Pause className="h-3.5 w-3.5 fill-current" />
                Pause Simulation
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                Play Simulation
              </>
            )}
          </button>

          <div
            role="group"
            aria-label="Simulation speed"
            className="flex items-center rounded-xl border border-[#95A4BA]/15 bg-[#111B2B] p-0.5"
          >
            {([1, 2, 4] as const).map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => setSimSpeed(spd)}
                className={`px-1.5 py-1 text-[11px] font-mono font-semibold rounded-lg transition-colors ${
                  simSpeed === spd
                    ? 'bg-[#172337] text-[#20D9E8]'
                    : 'text-[#95A4BA] hover:text-[#F5F7FC]'
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleResetSimulation}
            aria-label="Reset vehicle positions"
            title="Reset simulation"
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#95A4BA]/15 bg-[#111B2B] text-[#95A4BA] hover:border-[#398BFF]/40 hover:text-[#F5F7FC] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {/* Route Visibility Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowRoutesMenu((prev) => !prev);
                setShowStyleMenu(false);
              }}
              aria-expanded={showRoutesMenu}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#95A4BA]/15 bg-[#111B2B] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FC] hover:border-[#398BFF]/40 transition-colors whitespace-nowrap"
            >
              <Eye className="h-3.5 w-3.5 text-[#20D9E8]" />
              Routes ({routes.length - Object.values(hiddenRouteIds).filter(Boolean).length}/{routes.length})
            </button>

            <AnimatePresence>
              {showRoutesMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 top-10 z-[500] w-64 rounded-xl border border-[#95A4BA]/20 bg-[#111B2B] p-2 shadow-2xl"
                >
                  <p className="px-2 py-1 text-[11px] font-medium text-[#95A4BA]">
                    Toggle Active Route Corridors
                  </p>
                  <div className="mt-1 space-y-1">
                    {routes.map((r) => {
                      const isHidden = !!hiddenRouteIds[r.id];
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => toggleRouteVisibility(r.id)}
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs hover:bg-[#172337] transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="h-2.5 w-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: r.hexColor,
                                opacity: isHidden ? 0.3 : 1,
                              }}
                            />
                            <span
                              className={`truncate ${
                                isHidden ? 'text-[#95A4BA]/50 line-through' : 'text-[#F5F7FC]'
                              }`}
                            >
                              {r.name}
                            </span>
                          </span>
                          {isHidden ? (
                            <EyeOff className="h-3.5 w-3.5 text-[#95A4BA]/50 shrink-0" />
                          ) : (
                            <Eye className="h-3.5 w-3.5 text-[#20D9E8] shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Map Style Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setShowStyleMenu((prev) => !prev);
                setShowRoutesMenu(false);
              }}
              aria-expanded={showStyleMenu}
              aria-label="Map style selector"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#95A4BA]/15 bg-[#111B2B] px-2.5 py-1.5 text-xs font-medium text-[#F5F7FC] hover:border-[#398BFF]/40 transition-colors whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5 text-[#398BFF]" />
              <span className="hidden sm:inline">{TILE_LAYERS[mapStyle].label}</span>
            </button>

            <AnimatePresence>
              {showStyleMenu && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 4 }}
                  className="absolute right-0 top-10 z-[500] w-44 rounded-xl border border-[#95A4BA]/20 bg-[#111B2B] p-1.5 shadow-2xl"
                >
                  {(Object.keys(TILE_LAYERS) as MapStyleId[]).map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setMapStyle(id);
                        setShowStyleMenu(false);
                      }}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        mapStyle === id
                          ? 'bg-[#172337] text-[#20D9E8]'
                          : 'text-[#95A4BA] hover:bg-[#172337]/60 hover:text-[#F5F7FC]'
                      }`}
                    >
                      <span>{TILE_LAYERS[id].label}</span>
                      {mapStyle === id && <span className="text-[10px]">Active</span>}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Map Viewport */}
      <div
        className={`relative w-full ${heightClass} ${
          mapStyle === 'dark' ? 'map-style-dark' : ''
        }`}
      >
        <div ref={mapContainerRef} className="h-full w-full z-0" />

        {/* Custom Zoom & Fit Controls */}
        <div className="absolute right-4 top-4 z-[400] flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleZoomIn}
            aria-label="Zoom in map"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#95A4BA]/20 bg-[#0D1320]/90 text-[#F5F7FC] backdrop-blur-md hover:border-[#398BFF]/50 hover:bg-[#172337] transition-colors shadow-lg"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleZoomOut}
            aria-label="Zoom out map"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#95A4BA]/20 bg-[#0D1320]/90 text-[#F5F7FC] backdrop-blur-md hover:border-[#398BFF]/50 hover:bg-[#172337] transition-colors shadow-lg"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={handleFitBounds}
            aria-label="Fit all Pune routes in view"
            title="Fit Pune Network"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#95A4BA]/20 bg-[#0D1320]/90 text-[#20D9E8] backdrop-blur-md hover:border-[#398BFF]/50 hover:bg-[#172337] transition-colors shadow-lg"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        {/* Selected Vehicle / Shipment Floating Popover */}
        <AnimatePresence>
          {selectedRoute && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-4 left-4 z-[400] w-[300px] sm:w-[340px] max-w-[calc(100%-2rem)] rounded-2xl border border-[#95A4BA]/22 bg-[#0D1320]/95 p-4 backdrop-blur-md shadow-[0_20px_48px_rgba(0,0,0,0.7)]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span
                      className="font-semibold"
                      style={{ color: selectedRoute.hexColor }}
                    >
                      {selectedRoute.vehicleId}
                    </span>
                    <span className="text-[#95A4BA]/50" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#95A4BA]">{selectedRoute.shipmentId}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#F5F7FC] truncate">
                    {selectedRoute.name}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveRouteId(null)}
                  aria-label="Close vehicle details"
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-[#95A4BA] hover:bg-[#172337] hover:text-[#F5F7FC]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-1.5 text-xs text-[#95A4BA] leading-relaxed">
                {selectedRoute.corridor}
              </p>

              <div className="mt-3 grid grid-cols-3 gap-2 border-y border-[#95A4BA]/12 py-2.5 text-xs">
                <div>
                  <span className="block text-[11px] text-[#95A4BA]">Status</span>
                  <span
                    className={`font-semibold ${
                      selectedRoute.status === 'Delayed'
                        ? 'text-[#FFB454]'
                        : 'text-[#21D69A]'
                    }`}
                  >
                    {selectedRoute.status}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#95A4BA]">Distance</span>
                  <span className="font-mono font-semibold text-[#F5F7FC] tabular-nums">
                    {selectedRoute.distanceKm} km
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-[#95A4BA]">Est. ETA</span>
                  <span className="font-mono font-semibold text-[#20D9E8] tabular-nums">
                    {selectedRoute.etaMinutes} min
                  </span>
                </div>
              </div>

              <div className="mt-3">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#95A4BA]">
                    Driver: <span className="text-[#F5F7FC]">{selectedRoute.driverName}</span>
                  </span>
                  <span className="font-mono text-[#F5F7FC] tabular-nums">
                    {selectedProgressPct}% route
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#172337]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(4, selectedProgressPct)}%`,
                      backgroundColor: selectedRoute.hexColor,
                    }}
                  />
                </div>
              </div>

              {onInspectShipment && (
                <button
                  type="button"
                  onClick={() => onInspectShipment(selectedRoute.shipmentId)}
                  className="mt-3 w-full rounded-xl border border-[#398BFF]/40 bg-[#398BFF]/15 py-2 text-xs font-semibold text-[#F5F7FC] hover:bg-[#398BFF]/25 transition-colors"
                >
                  Inspect Full Shipment Manifest
                </button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Interactive Fleet Vehicle Selector Strip */}
      <div className="flex flex-wrap items-center gap-1.5 border-t border-white/[0.07] bg-[#070B13]/90 px-4 py-2.5">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#95A4BA] whitespace-nowrap shrink-0 mr-1">
          <Truck className="h-3.5 w-3.5 text-[#398BFF]" aria-hidden="true" />
          Active Fleet:
        </span>
        {routes.map((route) => {
          const isSelected = activeRouteId === route.id;
          const isHidden = !!hiddenRouteIds[route.id];
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => {
                if (isHidden) toggleRouteVisibility(route.id);
                setActiveRouteId(isSelected ? null : route.id);
                const pos = interpolateAlongRoute(
                  route.waypoints,
                  progressMapRef.current.get(route.id) ?? route.initialProgress
                );
                mapRef.current?.panTo([pos.lat, pos.lng], { animate: true });
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398BFF] ${
                isSelected
                  ? 'border-[#20D9E8]/55 bg-[#20D9E8]/[0.1] text-[#F5F7FC]'
                  : 'border-white/[0.08] bg-white/[0.03] text-[#95A4BA] hover:border-[#398BFF]/35 hover:text-[#F5F7FC]'
              }`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: route.hexColor }}
              />
              <span className="font-mono font-medium">{route.vehicleLabel}</span>
              <span className="text-[10px] font-mono text-[#95A4BA]/75">
                {route.etaMinutes}m
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
