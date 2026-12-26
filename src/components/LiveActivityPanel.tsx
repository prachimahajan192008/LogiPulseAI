import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  PackageX,
  Pause,
  Play,
  Route,
  Truck,
} from 'lucide-react';
import type { ActivityEvent, PageId } from '../types/logistics';

interface LiveActivityPanelProps {
  events: ActivityEvent[];
  liveFeedEnabled: boolean;
  onToggleLiveFeed: () => void;
  onSelectEvent: (event: ActivityEvent) => void;
  onNavigate?: (page: PageId) => void;
}

const EVENT_CONFIG: Record<
  ActivityEvent['type'],
  { icon: typeof Truck; color: string; label: string }
> = {
  dispatched: { icon: Truck, color: '#398BFF', label: 'Dispatched' },
  delivered: { icon: CheckCircle2, color: '#21D69A', label: 'Completed' },
  optimized: { icon: Route, color: '#20D9E8', label: 'Optimized' },
  delay: { icon: AlertTriangle, color: '#FF5675', label: 'Delay Risk' },
  shortage: { icon: PackageX, color: '#FFB454', label: 'Inventory' },
};

const PRIORITY_TEXT: Record<ActivityEvent['priority'], string> = {
  Critical: 'text-[#FF5675]',
  Warning: 'text-[#FFB454]',
  Info: 'text-[#20D9E8]',
  Normal: 'text-[#21D69A]',
};

export function LiveActivityPanel({
  events,
  liveFeedEnabled,
  onToggleLiveFeed,
  onSelectEvent,
}: LiveActivityPanelProps) {
  const [filter, setFilter] = useState<'all' | 'alerts' | 'fleet'>('all');

  const filteredEvents = useMemo(() => {
    if (filter === 'alerts') {
      return events.filter((e) => e.type === 'delay' || e.type === 'shortage');
    }
    if (filter === 'fleet') {
      return events.filter(
        (e) =>
          e.type === 'dispatched' ||
          e.type === 'delivered' ||
          e.type === 'optimized'
      );
    }
    return events;
  }, [events, filter]);

  return (
    <section
      aria-label="Live operations activity"
      className="flex h-full flex-col rounded-2xl border border-white/[0.09] bg-[#0B111E]/90 backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_20px_54px_rgba(0,0,0,0.55)] overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 border-b border-white/[0.07] bg-[#080D18]/90 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-[#F5F7FC]">
            Live Operations Activity
          </h2>
          <p className="text-[11px] text-[#95A4BA]">
            {liveFeedEnabled ? 'Simulated stream active' : 'Stream paused'}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleLiveFeed}
          aria-label={liveFeedEnabled ? 'Pause live activity feed' : 'Resume live activity feed'}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#95A4BA]/16 bg-[#111B2B] px-2.5 py-1.5 text-xs font-medium text-[#95A4BA] hover:border-[#398BFF]/40 hover:text-[#F5F7FC] transition-colors"
        >
          {liveFeedEnabled ? (
            <>
              <Pause className="h-3 w-3" />
              Pause
            </>
          ) : (
            <>
              <Play className="h-3 w-3" />
              Resume
            </>
          )}
        </button>
      </div>

      {/* Segmented Filter */}
      <div className="flex items-center gap-1 border-b border-[#95A4BA]/10 px-4 py-2.5 bg-[#0D1320]/45">
        {(['all', 'alerts', 'fleet'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
              filter === tab
                ? 'bg-[#172337] text-[#F5F7FC]'
                : 'text-[#95A4BA] hover:text-[#F5F7FC]'
            }`}
          >
            {tab === 'all' ? 'All Events' : tab === 'alerts' ? 'Risks & Alerts' : 'Fleet Flow'}
          </button>
        ))}
      </div>

      {/* Event Stream */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#95A4BA]/10 max-h-[540px]">
        <AnimatePresence initial={false}>
          {filteredEvents.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#95A4BA]">
              No operational events match this filter.
            </div>
          ) : (
            filteredEvents.map((evt) => {
              const cfg = EVENT_CONFIG[evt.type];
              const Icon = cfg.icon;
              return (
                <motion.div
                  key={evt.id}
                  layout
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectEvent(evt)}
                    className="group flex w-full items-start gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#172337]/65 focus-visible:outline-none focus-visible:bg-[#172337]"
                  >
                    <div
                      className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#172337] border border-[#95A4BA]/14"
                      style={{ color: cfg.color }}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-[#F5F7FC] group-hover:text-[#20D9E8] transition-colors truncate">
                          {evt.title}
                        </span>
                        <span className="font-mono text-[11px] text-[#95A4BA] shrink-0 tabular-nums">
                          {evt.timestamp}
                        </span>
                      </div>

                      <p className="mt-1 text-xs text-[#95A4BA] leading-relaxed">
                        {evt.description}
                      </p>

                      <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                        <span className={`font-semibold ${PRIORITY_TEXT[evt.priority]}`}>
                          {evt.priority}
                        </span>
                        <span className="text-[#95A4BA]/45" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[#95A4BA]">
                          {evt.entityRef}
                        </span>
                      </div>
                    </div>
                  </button>
                </motion.div>
              );
            })
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
