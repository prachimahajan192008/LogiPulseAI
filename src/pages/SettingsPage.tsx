import { useState } from 'react';
import { CheckCircle2, RotateCcw, Save } from 'lucide-react';
import type { AppSettings, MapStyleId } from '../types/logistics';

interface SettingsPageProps {
  settings: AppSettings;
  onSaveSettings: (next: AppSettings) => void;
  onResetDemoData: () => void;
}

export function SettingsPage({
  settings,
  onSaveSettings,
  onResetDemoData,
}: SettingsPageProps) {
  const [draft, setDraft] = useState<AppSettings>(settings);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings(draft);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="max-w-3xl space-y-6 pb-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F5F7FC]">
          Command Center Settings
        </h1>
        <p className="mt-1 text-sm text-[#95A4BA]">
          Configure regional units, simulation telemetry speed, default map style,
          and operational alert thresholds.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-[#95A4BA]/15 bg-[#111B2B] p-6 space-y-6"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label
              htmlFor="setting-distance-unit"
              className="block text-xs font-semibold text-[#F5F7FC] mb-1.5"
            >
              Distance Measurement Unit
            </label>
            <select
              id="setting-distance-unit"
              value={draft.distanceUnit}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  distanceUnit: e.target.value as 'km' | 'mi',
                })
              }
              className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-2.5 text-xs text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              <option value="km">Kilometers (km — India Standard)</option>
              <option value="mi">Miles (mi)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-time-format"
              className="block text-xs font-semibold text-[#F5F7FC] mb-1.5"
            >
              Arrival Time Format
            </label>
            <select
              id="setting-time-format"
              value={draft.timeFormat}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  timeFormat: e.target.value as '24h' | '12h',
                })
              }
              className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-2.5 text-xs text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              <option value="24h">24-Hour Military / Operations (14:30)</option>
              <option value="12h">12-Hour Standard (2:30 PM)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-map-style"
              className="block text-xs font-semibold text-[#F5F7FC] mb-1.5"
            >
              Default Map Base Layer
            </label>
            <select
              id="setting-map-style"
              value={draft.defaultMapStyle}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  defaultMapStyle: e.target.value as MapStyleId,
                })
              }
              className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-2.5 text-xs text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              <option value="dark">Dark Tactical (Recommended)</option>
              <option value="clean">Clean Light Street</option>
              <option value="satellite">Satellite Imagery</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="setting-sim-speed"
              className="block text-xs font-semibold text-[#F5F7FC] mb-1.5"
            >
              Default Route Simulation Speed
            </label>
            <select
              id="setting-sim-speed"
              value={draft.simulationSpeed}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  simulationSpeed: Number(e.target.value) as 1 | 2 | 4,
                })
              }
              className="w-full rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-3 py-2.5 text-xs text-[#F5F7FC] focus:border-[#398BFF] focus:outline-none"
            >
              <option value={1}>1x Realistic Pace</option>
              <option value={2}>2x Command Overview</option>
              <option value={4}>4x Rapid Playback</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 border-t border-[#95A4BA]/12 pt-5">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="setting-delay-threshold" className="text-[#F5F7FC] font-medium">
                Delay Alert Threshold
              </label>
              <span className="font-mono text-[#20D9E8] tabular-nums">
                +{draft.delayAlertThresholdMin} min
              </span>
            </div>
            <input
              id="setting-delay-threshold"
              type="range"
              min={5}
              max={45}
              step={5}
              value={draft.delayAlertThresholdMin}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  delayAlertThresholdMin: Number(e.target.value),
                })
              }
              className="w-full accent-[#398BFF]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="setting-stock-threshold" className="text-[#F5F7FC] font-medium">
                Low Inventory Alert Horizon
              </label>
              <span className="font-mono text-[#FFB454] tabular-nums">
                {draft.lowStockAlertDays} days
              </span>
            </div>
            <input
              id="setting-stock-threshold"
              type="range"
              min={2}
              max={14}
              step={1}
              value={draft.lowStockAlertDays}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  lowStockAlertDays: Number(e.target.value),
                })
              }
              className="w-full accent-[#FFB454]"
            />
          </div>
        </div>

        <label className="flex items-center justify-between gap-3 rounded-xl border border-[#95A4BA]/14 bg-[#0D1320] px-4 py-3 cursor-pointer">
          <div>
            <span className="block text-xs font-semibold text-[#F5F7FC]">
              Automatic Simulated Live Activity Stream
            </span>
            <span className="block text-[11px] text-[#95A4BA]">
              Periodically inject simulated Pune fleet and hub updates into the
              Overview activity panel.
            </span>
          </div>
          <input
            type="checkbox"
            checked={draft.autoLiveFeed}
            onChange={(e) =>
              setDraft({ ...draft, autoLiveFeed: e.target.checked })
            }
            className="h-4 w-4 accent-[#20D9E8]"
          />
        </label>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#95A4BA]/12">
          <button
            type="button"
            onClick={onResetDemoData}
            className="inline-flex items-center gap-2 rounded-xl border border-[#95A4BA]/20 bg-[#0D1320] px-4 py-2.5 text-xs font-medium text-[#95A4BA] hover:border-[#FF5675]/40 hover:text-[#FF5675] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Demo State
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-[#398BFF] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#4E98FF] transition-colors"
          >
            <Save className="h-3.5 w-3.5" />
            Save Preferences
          </button>
        </div>

        {savedNotice && (
          <div className="flex items-center gap-2 rounded-xl border border-[#21D69A]/35 bg-[#21D69A]/10 px-4 py-2.5 text-xs font-medium text-[#21D69A]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Preferences saved and synchronized to Cloud Firestore.</span>
          </div>
        )}
      </form>
    </div>
  );
}
