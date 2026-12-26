import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Cpu,
  Radio,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { FleetRoute, PageId, RiskAlert } from '../../types/logistics';
import { SpotlightCard } from './SpotlightCard';

interface LiveLogisticsDiagramProps {
  routes: FleetRoute[];
  alerts: RiskAlert[];
  onNavigate: (page: PageId) => void;
}

const SHIFT_CONGESTION_CURVE = [
  { hour: '08:00', avgMin: 34, congestion: 24, label: 'Morning Dispatch' },
  { hour: '10:00', avgMin: 42, congestion: 58, label: 'NH-60 Peak' },
  { hour: '12:00', avgMin: 37, congestion: 41, label: 'Midday Flow' },
  { hour: '14:00', avgMin: 33, congestion: 28, label: 'Clear Corridors' },
  { hour: '16:00', avgMin: 39, congestion: 49, label: 'IT Park Wave' },
  { hour: '18:00', avgMin: 47, congestion: 74, label: 'Bypass Bottleneck' },
  { hour: '20:00', avgMin: 35, congestion: 31, label: 'Night Express' },
];

/**
 * 21st.dev "Animated Features Bento with Live Diagrams" (Ink Orbit pattern):
 * 3 interactive live-diagram Bento tiles wired directly into LOGIPULSE AI modules.
 */
export function LiveLogisticsDiagram({
  routes,
  alerts,
  onNavigate,
}: LiveLogisticsDiagramProps) {
  const [scrubIdx, setScrubIdx] = useState<number>(2);
  const activePoint = SHIFT_CONGESTION_CURVE[scrubIdx];
  const activeAlerts = alerts.filter((a) => !a.mitigated).slice(0, 3);

  // Build SVG path points for scrubbable waveform (width 280, height 96)
  const svgPoints = SHIFT_CONGESTION_CURVE.map((pt, i) => {
    const x = 14 + (i / (SHIFT_CONGESTION_CURVE.length - 1)) * 252;
    const y = 84 - ((pt.avgMin - 28) / 24) * 66;
    return { x, y, ...pt };
  });

  const linePath = svgPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L 266 92 L 14 92 Z`;
  const activeSvgPt = svgPoints[scrubIdx];

  return (
    <section
      aria-label="Live logistics intelligence diagrams"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4"
    >
      {/* Diagram Tile 1: Animated Hub-to-Corridor Neural Orbit */}
      <div className="lg:col-span-5">
        <SpotlightCard
          dotPattern={true}
          spotlightColor="rgba(32, 217, 232, 0.16)"
          className="h-full p-4"
          delay={0.04}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#20D9E8]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Live Topology Diagram
              </span>
              <h3 className="mt-0.5 text-sm font-semibold text-[#F5F7FC]">
                Pune Hub-to-Fleet Optimization Mesh
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('route-optimizer')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-[#95A4BA] hover:border-[#20D9E8]/40 hover:text-[#F5F7FC] transition-colors whitespace-nowrap"
            >
              Optimize
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Animated SVG Signal Flow Diagram */}
          <div className="relative mt-2 rounded-xl border border-white/[0.06] bg-[#070B14]/80 px-2 py-2.5 overflow-hidden">
            <svg
              viewBox="0 0 380 124"
              className="w-full h-[116px]"
              role="img"
              aria-label="Animated logistics flow from Pune warehouses through LOGIPULSE solver to active delivery corridors"
            >
              <defs>
                <linearGradient id="beamCyan" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#398BFF" stopOpacity="0.25" />
                  <stop offset="50%" stopColor="#20D9E8" stopOpacity="0.9" />
                  <stop offset="100%" stopColor="#9875FF" stopOpacity="0.35" />
                </linearGradient>
                <linearGradient id="coreGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#398BFF" />
                  <stop offset="100%" stopColor="#20D9E8" />
                </linearGradient>
              </defs>

              {/* Left Warehouse -> Center Engine Paths */}
              {[
                { id: 'in1', d: 'M 76 24 C 122 24, 134 62, 170 62', dur: '2.4s' },
                { id: 'in2', d: 'M 76 62 L 170 62', dur: '2.0s' },
                { id: 'in3', d: 'M 76 100 C 122 100, 134 62, 170 62', dur: '2.8s' },
              ].map((p) => (
                <g key={p.id}>
                  <path
                    d={p.d}
                    fill="none"
                    stroke="rgba(149,164,186,0.2)"
                    strokeWidth="1.4"
                  />
                  <path
                    d={p.d}
                    fill="none"
                    stroke="url(#beamCyan)"
                    strokeWidth="1.8"
                    strokeDasharray="6 18"
                    className="diagram-flow-beam"
                  />
                </g>
              ))}

              {/* Center Engine -> Right Active Corridors */}
              {[
                { id: 'out1', d: 'M 210 62 C 246 62, 258 24, 302 24', color: '#20D9E8' },
                { id: 'out2', d: 'M 210 62 L 302 62', color: '#398BFF' },
                { id: 'out3', d: 'M 210 62 C 246 62, 258 100, 302 100', color: '#9875FF' },
              ].map((p) => (
                <g key={p.id}>
                  <path
                    d={p.d}
                    fill="none"
                    stroke="rgba(149,164,186,0.2)"
                    strokeWidth="1.4"
                  />
                  <path
                    d={p.d}
                    fill="none"
                    stroke={p.color}
                    strokeWidth="1.8"
                    strokeDasharray="5 16"
                    className="diagram-flow-beam"
                  />
                </g>
              ))}

              {/* Left Warehouse Nodes */}
              {[
                { y: 12, label: 'Chakan' },
                { y: 50, label: 'Talegaon' },
                { y: 88, label: 'Ranjangaon' },
              ].map((n) => (
                <g key={n.label}>
                  <rect
                    x="8"
                    y={n.y}
                    width="68"
                    height="24"
                    rx="7"
                    fill="#111B2B"
                    stroke="rgba(57,139,255,0.35)"
                  />
                  <text
                    x="42"
                    y={n.y + 15}
                    textAnchor="middle"
                    fill="#F5F7FC"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.label}
                  </text>
                </g>
              ))}

              {/* Central LOGIPULSE Solver Core */}
              <rect
                x="166"
                y="38"
                width="48"
                height="48"
                rx="13"
                fill="#0D1320"
                stroke="url(#coreGrad)"
                strokeWidth="1.8"
              />
              <circle cx="190" cy="56" r="6" fill="#20D9E8" opacity="0.9" />
              <text
                x="190"
                y="76"
                textAnchor="middle"
                fill="#95A4BA"
                fontSize="8"
                fontFamily="JetBrains Mono, monospace"
              >
                2-OPT
              </text>

              {/* Right Corridor Targets */}
              {[
                { y: 12, label: 'Hinjewadi', accent: '#20D9E8' },
                { y: 50, label: 'Kharadi', accent: '#398BFF' },
                { y: 88, label: 'Kothrud', accent: '#9875FF' },
              ].map((n) => (
                <g key={n.label}>
                  <rect
                    x="302"
                    y={n.y}
                    width="70"
                    height="24"
                    rx="7"
                    fill="#111B2B"
                    stroke={n.accent}
                    strokeOpacity="0.45"
                  />
                  <text
                    x="337"
                    y={n.y + 15}
                    textAnchor="middle"
                    fill="#F5F7FC"
                    fontSize="9.5"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {n.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#95A4BA]">
            <span>{routes.length} active arterial loops synced</span>
            <span className="font-mono text-[#21D69A] tabular-nums">
              -18.4% avg route km
            </span>
          </div>
        </SpotlightCard>
      </div>

      {/* Diagram Tile 2: Scrubbable Predictive ETA Shift Waveform */}
      <div className="lg:col-span-4">
        <SpotlightCard
          spotlightColor="rgba(57, 139, 255, 0.16)"
          className="h-full p-4"
          delay={0.09}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#398BFF]">
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                Scrubbable Shift Forecast
              </span>
              <h3 className="mt-0.5 text-sm font-semibold text-[#F5F7FC]">
                Corridor ETA Profile · {activePoint.hour}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('eta-predictor')}
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-[#95A4BA] hover:border-[#398BFF]/40 hover:text-[#F5F7FC] transition-colors whitespace-nowrap"
            >
              Predict
              <ArrowUpRight className="h-3 w-3" />
            </button>
          </div>

          {/* Interactive SVG Curve */}
          <div className="mt-2 rounded-xl border border-white/[0.06] bg-[#070B14]/80 p-2.5">
            <div className="flex items-center justify-between text-xs mb-1">
              <span className="text-[#95A4BA]">{activePoint.label}</span>
              <span className="font-mono font-semibold text-[#20D9E8] tabular-nums">
                {activePoint.avgMin} min avg · {activePoint.congestion}% load
              </span>
            </div>

            <svg
              viewBox="0 0 280 96"
              className="w-full h-[84px]"
              role="img"
              aria-label="Interactive Pune corridor ETA curve across shift hours"
            >
              <defs>
                <linearGradient id="etaWaveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#398BFF" stopOpacity="0.34" />
                  <stop offset="100%" stopColor="#398BFF" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              <path d={areaPath} fill="url(#etaWaveFill)" />
              <path
                d={linePath}
                fill="none"
                stroke="#20D9E8"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Active Crosshair */}
              <line
                x1={activeSvgPt.x}
                y1={10}
                x2={activeSvgPt.x}
                y2={92}
                stroke="#9875FF"
                strokeDasharray="3 3"
                strokeWidth="1.2"
              />
              <circle
                cx={activeSvgPt.x}
                cy={activeSvgPt.y}
                r="4.5"
                fill="#080B12"
                stroke="#20D9E8"
                strokeWidth="2.2"
              />
            </svg>

            {/* Interactive Hour Scrubber Buttons */}
            <div
              role="group"
              aria-label="Inspect shift hour congestion"
              className="mt-1 grid grid-cols-7 gap-1"
            >
              {SHIFT_CONGESTION_CURVE.map((pt, idx) => (
                <button
                  key={pt.hour}
                  type="button"
                  onMouseEnter={() => setScrubIdx(idx)}
                  onClick={() => setScrubIdx(idx)}
                  className={`rounded-md py-1 font-mono text-[10px] tabular-nums transition-colors ${
                    scrubIdx === idx
                      ? 'bg-[#398BFF] text-white font-semibold'
                      : 'text-[#95A4BA] hover:bg-white/[0.06] hover:text-[#F5F7FC]'
                  }`}
                >
                  {pt.hour.slice(0, 2)}h
                </button>
              ))}
            </div>
          </div>
        </SpotlightCard>
      </div>

      {/* Diagram Tile 3: Live Supply Risk Radar Stack */}
      <div className="lg:col-span-3">
        <SpotlightCard
          spotlightColor="rgba(152, 117, 255, 0.16)"
          className="h-full p-4 flex flex-col justify-between"
          delay={0.14}
        >
          <div>
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#9875FF]">
                  <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                  Supply Radar
                </span>
                <h3 className="mt-0.5 text-sm font-semibold text-[#F5F7FC]">
                  Active Risk Queue
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('supply-intelligence')}
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] font-medium text-[#95A4BA] hover:border-[#9875FF]/40 hover:text-[#F5F7FC] transition-colors whitespace-nowrap"
              >
                Console
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="space-y-2">
              {activeAlerts.map((alert, i) => (
                <motion.button
                  key={alert.id}
                  type="button"
                  onClick={() => onNavigate('supply-intelligence')}
                  initial={{ opacity: 0, x: 8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 + i * 0.06 }}
                  className="flex w-full items-start gap-2.5 rounded-xl border border-white/[0.06] bg-[#070B14]/80 px-3 py-2 text-left hover:border-[#398BFF]/35 transition-colors"
                >
                  {alert.severity === 'Critical' ? (
                    <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FF5675]" />
                  ) : (
                    <TrendingUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#FFB454]" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-medium text-[#F5F7FC] truncate">
                      {alert.title}
                    </p>
                    <p className="text-[10px] text-[#95A4BA] truncate font-mono">
                      {alert.severity} · {alert.affectedEntity}
                    </p>
                  </div>
                </motion.button>
              ))}
            </div>
          </div>
        </SpotlightCard>
      </div>
    </section>
  );
}
