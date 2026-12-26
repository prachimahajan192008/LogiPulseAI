import type { ReactNode } from 'react';
import { Area, AreaChart, ResponsiveContainer } from 'recharts';
import { TrendingDown, TrendingUp } from 'lucide-react';
import { AnimatedCounter } from './AnimatedCounter';
import { SpotlightCard } from './ui/SpotlightCard';

interface BentoKpiCardProps {
  title: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  subtitle: string;
  trendLabel: string;
  trendDirection: 'up' | 'down';
  trendPositive: boolean;
  accentHex: string;
  icon: ReactNode;
  sparkline: number[];
  featured?: boolean;
  spanClass?: string;
  delayIndex?: number;
  onClick?: () => void;
}

/**
 * 21st.dev Fancy Bento Grid KPI Card powered by cursor-tracking SpotlightCard.
 */
export function BentoKpiCard({
  title,
  value,
  decimals = 0,
  prefix = '',
  suffix = '',
  subtitle,
  trendLabel,
  trendDirection,
  trendPositive,
  accentHex,
  icon,
  sparkline,
  featured = false,
  spanClass = 'col-span-1',
  delayIndex = 0,
  onClick,
}: BentoKpiCardProps) {
  const chartData = sparkline.map((v, idx) => ({ idx, v }));
  const gradientId = `spark-${title.toLowerCase().replace(/[^a-z0-9]/g, '-')}`;
  const trendColorClass = trendPositive ? 'text-[#21D69A]' : 'text-[#FF5675]';
  const spotlightTint = `${accentHex}24`;

  return (
    <div className={spanClass}>
      <SpotlightCard
        spotlightColor={spotlightTint}
        dotPattern={featured}
        onClick={onClick}
        delay={delayIndex * 0.045}
        className="p-4"
      >
        <div className="relative flex h-full flex-col justify-between gap-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#95A4BA] tracking-[0.01em]">
                {title}
              </p>
              <div className="mt-1.5 flex items-baseline gap-2 flex-wrap">
                <AnimatedCounter
                  value={value}
                  decimals={decimals}
                  prefix={prefix}
                  suffix={suffix}
                  className={`${
                    featured
                      ? 'text-[28px] sm:text-[32px]'
                      : 'text-[24px] sm:text-[26px]'
                  } font-semibold tracking-tight text-[#F5F7FC] leading-none`}
                />
                <span
                  className={`inline-flex items-center gap-1 text-[11px] font-medium tabular-nums ${trendColorClass}`}
                >
                  {trendDirection === 'up' ? (
                    <TrendingUp
                      className="h-3 w-3 shrink-0"
                      aria-hidden="true"
                    />
                  ) : (
                    <TrendingDown
                      className="h-3 w-3 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {trendLabel}
                </span>
              </div>
            </div>

            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-transform duration-200 group-hover:scale-105"
              style={{ color: accentHex }}
            >
              {icon}
            </div>
          </div>

          <div className="flex items-end justify-between gap-3">
            <p className="text-[11px] text-[#95A4BA] leading-snug line-clamp-2 max-w-[62%]">
              {subtitle}
            </p>

            <div
              className={`${
                featured ? 'h-9 w-28 sm:w-32' : 'h-8 w-20 sm:w-24'
              } shrink-0`}
            >
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={chartData}
                  margin={{ top: 2, right: 2, left: 2, bottom: 2 }}
                >
                  <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="0%"
                        stopColor={accentHex}
                        stopOpacity={0.38}
                      />
                      <stop
                        offset="100%"
                        stopColor={accentHex}
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="v"
                    stroke={accentHex}
                    strokeWidth={2}
                    fill={`url(#${gradientId})`}
                    isAnimationActive={true}
                    animationDuration={700}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </SpotlightCard>
    </div>
  );
}
