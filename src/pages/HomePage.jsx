import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock } from 'lucide-react';
import { useOpenNet } from '../context/OpenNetContext.jsx';
import { getMasterProgress } from '../utils/progress.js';
import { TOTAL_QUIZ_QUESTIONS, TOTAL_SLIDES, TOTAL_STEPS } from '../data/stepRegistry.js';
import PacketFlowAnimator from '../components/PacketFlowAnimator.jsx';

export default function HomePage() {
  const { state } = useOpenNet();
  const mp = getMasterProgress(state);
  const startHref = mp.completedSteps > 0 ? `/step/${mp.currentStep}` : '/step/1';
  const startLabel = mp.completedSteps > 0 ? `Continue Step ${mp.currentStep}` : 'Start Step 1';

  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 pt-14 sm:px-6 sm:pt-20">
      <section className="grid items-center gap-12 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-6 space-y-6"
        >
          <p className="font-mono text-xs font-medium uppercase tracking-widest text-cyan-300">
            100% Free • Strictly Sequential • Zero Fluff
          </p>

          <h1 className="text-4xl font-extrabold tracking-tight text-[#F1F5F9] sm:text-5xl lg:leading-[1.1]">
            Learn Computer Networking,{' '}
            <span className="text-cyan-400">
              One Step at a Time.
            </span>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-[#E2E8F0]">
            From your first Ethernet frame to QUIC migration, eBPF/XDP fast paths, Post-Quantum ML-KEM handshakes, and Blockchain P2P GossipSub — see every packet move across 24 locked sequential lessons and earn one hard Master Certificate.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={startHref}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-6 py-3 text-sm font-bold text-slate-950 shadow-[0_0_28px_-8px_rgba(34,211,238,0.7)] transition hover:brightness-110"
            >
              {startLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/learn"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/70 px-5 py-3 text-sm font-semibold text-slate-100 hover:border-cyan-400/50"
            >
              View 24-Step Path
            </Link>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="lg:col-span-6"
        >
          <PacketFlowAnimator presetId="quic-migration" />
        </motion.div>
      </section>

      {/* Clean Minimal Stats Row */}
      <section className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          [String(TOTAL_STEPS), 'Linear Steps'],
          [String(TOTAL_SLIDES), 'Animated Slides'],
          [`${TOTAL_QUIZ_QUESTIONS} / 24`, 'MCQs & Challenges'],
          ['1 Only', 'Master Certificate'],
        ].map(([val, lbl]) => (
          <div key={lbl} className="glass-card rounded-2xl p-5 text-center">
            <div className="font-mono text-2xl font-extrabold text-white">{val}</div>
            <div className="mt-1 text-xs text-slate-400">{lbl}</div>
          </div>
        ))}
      </section>

      {/* Strict progression rule note */}
      <section className="mt-14 glass-card flex flex-col items-start justify-between gap-4 rounded-2xl p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-start gap-3.5">
          <Lock className="mt-0.5 h-5 w-5 shrink-0 text-cyan-400" />
          <div>
            <h2 className="text-base font-bold text-white">No Skipping Ahead</h2>
            <p className="mt-1 text-sm text-slate-400">
              Every step unlocks only after you view all slides, score ≥80% on its quiz, and solve its hands-on challenge. One verified Master Certificate awaits at Step 24.
            </p>
          </div>
        </div>
        <Link to="/learn" className="shrink-0 font-mono text-xs font-semibold text-cyan-300 hover:text-cyan-200">
          Open Path →
        </Link>
      </section>
    </div>
  );
}
