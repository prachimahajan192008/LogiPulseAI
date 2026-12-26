import { motion } from 'framer-motion';
import {
  Activity,
  AlertCircle,
  Loader2,
  MapPin,
  Route,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { SpotlightCard } from './ui/SpotlightCard';

interface AuthScreenProps {
  signingIn: boolean;
  authError: string | null;
  onSignInWithGoogle: () => void;
  onDismissError: () => void;
}

export function AuthScreen({
  signingIn,
  authError,
  onSignInWithGoogle,
  onDismissError,
}: AuthScreenProps) {
  return (
    <div className="app-ambient-canvas relative flex min-h-screen w-full items-center justify-center overflow-hidden px-4 py-10 text-[#F5F7FC]">
      {/* Subtle architectural dot matrix backdrop */}
      <div
        className="pointer-events-none fixed inset-0 dot-matrix-bg opacity-35"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-4xl"
      >
        <SpotlightCard
          dotPattern
          spotlightColor="rgba(57, 139, 255, 0.16)"
          className="overflow-hidden border-white/[0.1] bg-[#0B111E]/95 shadow-[0_32px_90px_rgba(0,0,0,0.75)]"
        >
          <div
            className="pointer-events-none h-[2px] w-full bg-gradient-to-r from-transparent via-[#20D9E8]/80 to-transparent"
            aria-hidden="true"
          />
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Command Context Column */}
            <div className="relative flex flex-col justify-between p-7 sm:p-9 lg:col-span-7 border-b lg:border-b-0 lg:border-r border-white/[0.08]">
              <div>
                {/* Brand Lockup */}
                <div className="flex items-center gap-3">
                  <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br from-[#398BFF] via-[#20D9E8] to-[#9875FF] shadow-[0_0_24px_rgba(32,217,232,0.35)]">
                    <Activity className="h-5 w-5 text-[#060911] stroke-[2.6]" />
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-display text-lg font-bold tracking-tight text-[#F5F7FC]">
                        LOGIPULSE
                      </span>
                      <span className="font-mono text-xs font-bold tracking-wider text-[#20D9E8]">
                        AI
                      </span>
                    </div>
                    <p className="text-xs text-[#95A4BA]">
                      The Intelligence Behind Every Delivery.
                    </p>
                  </div>
                </div>

                <h1 className="mt-8 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F7FC] leading-[1.15]">
                  Sign in to the Pune Logistics Command Center.
                </h1>

                <p className="mt-3 text-sm leading-relaxed text-[#95A4BA]">
                  Authenticate with your Google workspace account to access real-time route
                  optimization, corridor ETA predictions, supply-risk intelligence, and cloud-synced
                  operator preferences.
                </p>

                {/* Concise Network Highlights */}
                <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                    <MapPin className="h-4 w-4 text-[#20D9E8]" />
                    <p className="mt-2 font-mono text-sm font-semibold text-[#F5F7FC]">
                      3 Pune Hubs
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#95A4BA]">
                      Chakan · Talegaon · Ranjangaon
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                    <Route className="h-4 w-4 text-[#398BFF]" />
                    <p className="mt-2 font-mono text-sm font-semibold text-[#F5F7FC]">
                      2-Opt VRP
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#95A4BA]">
                      Multi-vehicle fleet solver
                    </p>
                  </div>

                  <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5">
                    <Sparkles className="h-4 w-4 text-[#9875FF]" />
                    <p className="mt-2 font-mono text-sm font-semibold text-[#F5F7FC]">
                      Cloud Sync
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#95A4BA]">
                      Saved settings &amp; audit trail
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-8 flex items-center gap-2 text-[11px] text-[#95A4BA]">
                <ShieldCheck className="h-4 w-4 text-[#21D69A] shrink-0" />
                <span>
                  Secured by Firebase Authentication · Owner-scoped Firestore encryption
                </span>
              </div>
            </div>

            {/* Right Sign-In Action Column */}
            <div className="flex flex-col justify-center p-7 sm:p-9 lg:col-span-5 bg-[#070B13]/65">
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#20D9E8]">
                  Operator Access
                </p>
                <h2 className="font-display text-xl font-semibold text-[#F5F7FC]">
                  Welcome back
                </h2>
                <p className="text-xs leading-relaxed text-[#95A4BA]">
                  Continue with Google to launch your personalized dispatch workspace.
                </p>
              </div>

              {authError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#FF5675]/35 bg-[#FF5675]/10 p-3 text-xs text-[#F5F7FC]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FF5675]" />
                  <div className="flex-1 min-w-0">
                    <p className="leading-relaxed text-[#FFD6DE]">{authError}</p>
                    <button
                      type="button"
                      onClick={onDismissError}
                      className="mt-1 text-[11px] font-medium text-[#FF5675] hover:underline"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onSignInWithGoogle}
                disabled={signingIn}
                className="mt-6 group relative flex w-full items-center justify-center gap-3 rounded-xl border border-white/[0.14] bg-gradient-to-b from-white/[0.11] to-white/[0.04] px-4 py-3.5 text-sm font-semibold text-[#F5F7FC] shadow-[0_8px_28px_rgba(57,139,255,0.2)] transition-all hover:border-[#20D9E8]/55 hover:from-[#398BFF]/20 hover:to-[#20D9E8]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#20D9E8] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin text-[#20D9E8]" />
                    <span>Authenticating with Google...</span>
                  </>
                ) : (
                  <>
                    <svg
                      className="h-4 w-4 shrink-0"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        fill="#4285F4"
                        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.27v3.11A12 12 0 0 0 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.28A7.22 7.22 0 0 1 4.9 12c0-.79.14-1.56.38-2.28V6.61H1.27A12 12 0 0 0 0 12c0 1.94.46 3.77 1.27 5.39l4.01-3.11z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.77c1.76 0 3.34.61 4.59 1.79l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </>
                )}
              </button>

              <div className="mt-6 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 space-y-2 text-[11px] text-[#95A4BA]">
                <div className="flex items-center justify-between">
                  <span>Telemetry Mode</span>
                  <span className="font-mono text-[#21D69A]">Live Workspace</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Region Scope</span>
                  <span className="font-mono text-[#F5F7FC]">Pune · MH-12 / MH-14</span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Session Persistence</span>
                  <span className="font-mono text-[#20D9E8]">Firestore Cloud</span>
                </div>
              </div>
            </div>
          </div>
        </SpotlightCard>
      </motion.div>
    </div>
  );
}
