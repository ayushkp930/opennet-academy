import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, ChevronLeft, ChevronRight, Info, Lightbulb } from 'lucide-react';
import CodeBlock from './CodeBlock.jsx';
import PacketFlowAnimator from './PacketFlowAnimator.jsx';

function renderPoint(text) {
  const idx = text.indexOf(':');
  if (idx > 0 && idx < 44) {
    return (
      <>
        <strong className="font-semibold text-white">{text.slice(0, idx + 1)}</strong>
        <span className="text-slate-300">{text.slice(idx + 1)}</span>
      </>
    );
  }
  return <span className="text-slate-300">{text}</span>;
}

export default function SlideViewer({
  stepPreset,
  slides,
  currentIndex,
  onChangeIndex,
  visitedIds = [],
  onGoToQuiz,
  hasSubnetCalc,
  onGoToCalc,
}) {
  const slide = slides[currentIndex];
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === slides.length - 1;

  useEffect(() => {
    const onKey = (e) => {
      const t = document.activeElement?.tagName;
      if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') return;
      if (e.key === 'ArrowRight' && !isLast) onChangeIndex(currentIndex + 1);
      else if (e.key === 'ArrowLeft' && !isFirst) onChangeIndex(currentIndex - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentIndex, isFirst, isLast, onChangeIndex]);

  if (!slide) return null;

  const toneMap = {
    tip: { cls: 'border-emerald-400/35 bg-emerald-400/8 text-emerald-300', Icon: Lightbulb },
    warning: { cls: 'border-amber-400/35 bg-amber-400/8 text-amber-300', Icon: AlertTriangle },
    info: { cls: 'border-cyan-400/35 bg-cyan-400/8 text-cyan-300', Icon: Info },
  };
  const callout = slide.callout ? toneMap[slide.callout.tone] || toneMap.info : null;

  return (
    <div className="space-y-4">
      {/* Slim Slide Progress */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3 text-xs">
        <span className="font-mono text-slate-300">
          Slide <strong className="text-cyan-300">{currentIndex + 1}</strong> / {slides.length}
          <span className="ml-2 text-emerald-300">({visitedIds.length}/{slides.length} viewed)</span>
        </span>
        <div className="flex items-center gap-1.5">
          {slides.map((s, i) => {
            const seen = visitedIds.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                aria-label={`Slide ${i + 1}: ${s.title}`}
                onClick={() => onChangeIndex(i)}
                className={`h-2 rounded-full transition-all ${
                  i === currentIndex ? 'w-7 bg-cyan-400' : seen ? 'w-2.5 bg-emerald-400/80' : 'w-2.5 bg-slate-700'
                }`}
              />
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.article
          key={slide.id}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -14 }}
          transition={{ duration: 0.18 }}
          className="glass-card rounded-2xl p-5 sm:p-8 space-y-5"
        >
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">{slide.title}</h2>
            {slide.summary && <p className="mt-2 text-sm leading-relaxed text-slate-300 sm:text-base">{slide.summary}</p>}
          </div>

          {currentIndex === 0 || slide.preset ? (
            <PacketFlowAnimator presetId={slide.preset || stepPreset} showSelector={false} />
          ) : null}

          {slide.points?.length > 0 && (
            <ul className="space-y-2.5">
              {slide.points.map((pt, i) => (
                <li key={i} className="flex items-start gap-3 text-sm leading-relaxed sm:text-[15px]">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-400" />
                  <div>{renderPoint(pt)}</div>
                </li>
              ))}
            </ul>
          )}

          {slide.code?.snippet && (
            <CodeBlock
              label={slide.code.label}
              language={slide.code.language}
              snippet={slide.code.snippet}
              output={slide.code.output}
            />
          )}

          {callout && (
            <div className={`flex items-start gap-3 rounded-xl border p-4 text-xs sm:text-sm ${callout.cls}`}>
              <callout.Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <div className="font-semibold">{slide.callout.title}</div>
                <p className="mt-0.5 text-slate-300">{slide.callout.text}</p>
              </div>
            </div>
          )}

          {hasSubnetCalc && isLast && onGoToCalc && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cyan-400/35 bg-cyan-400/10 p-4">
              <span className="text-sm font-medium text-white">Practice with the live IPv4 Subnet Calculator</span>
              <button
                type="button"
                onClick={onGoToCalc}
                className="rounded-lg bg-cyan-400 px-3.5 py-2 text-xs font-bold text-slate-950"
              >
                Open Calculator
              </button>
            </div>
          )}
        </motion.article>
      </AnimatePresence>

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => onChangeIndex(currentIndex - 1)}
          disabled={isFirst}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900/75 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-cyan-400/50 disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>

        {isLast ? (
          <button
            type="button"
            onClick={onGoToQuiz}
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 px-5 py-2.5 text-sm font-bold text-slate-950"
          >
            Go to Quiz (≥80%) <ChevronRight className="h-4 w-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onChangeIndex(currentIndex + 1)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-cyan-300"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
