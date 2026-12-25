import { useEffect, useRef, useState } from 'react';
import { Brush, Droplets, Wrench } from 'lucide-react';
import { pickMishapForStep, type CrewMishap } from '../game/crewMishaps';
import { soundEngine } from '../game/audio';
import type { Lang, StepId } from '../game/types';

interface MishapBannerProps {
  lang: Lang;
  step: StepId;
  resetKey: string;
  paused: boolean;
  blockedByCall: boolean;
  onResolved: (quote: string, bonusCoins: number) => void;
}

export function MishapBanner({ lang, step, resetKey, paused, blockedByCall, onResolved }: MishapBannerProps) {
  const [mishap, setMishap] = useState<CrewMishap | null>(null);
  const [taps, setTaps] = useState(0);
  const [doneCount, setDoneCount] = useState(0);
  const seenIdsRef = useRef<CrewMishap['id'][]>([]);

  useEffect(() => {
    seenIdsRef.current = [];
    setMishap(null);
    setTaps(0);
    setDoneCount(0);
  }, [resetKey]);

  useEffect(() => {
    if (paused || blockedByCall || mishap || doneCount >= 3) return;
    const delayMs = doneCount === 0 ? 11000 : 20000;
    const timer = window.setTimeout(() => {
      const picked = pickMishapForStep(step, undefined, seenIdsRef.current);
      seenIdsRef.current = [...seenIdsRef.current.slice(-5), picked.id];
      setMishap(picked);
      setTaps(0);
      soundEngine.playClick();
    }, delayMs);
    return () => window.clearTimeout(timer);
  }, [paused, blockedByCall, mishap, doneCount, step]);

  if (!mishap || blockedByCall) return null;

  const Icon =
    mishap.id === 'spilled_glue' || mishap.id === 'primer_puddle'
      ? Droplets
      : mishap.id === 'tangled_cable' || mishap.id === 'blunt_blade'
        ? Wrench
        : Brush;

  const handleTap = () => {
    soundEngine.playClick();
    const next = taps + 1;
    setTaps(next);
    if (next >= mishap.requiredTaps) {
      soundEngine.playStepDone();
      const finished = mishap;
      setMishap(null);
      setTaps(0);
      setDoneCount((c) => c + 1);
      onResolved(finished.doneQuote[lang], finished.bonusCoins);
    }
  };

  return (
    <div
      role="alert"
      className="pointer-events-auto absolute left-1/2 top-[clamp(56px,9vmin,72px)] z-30 flex w-[min(92%,560px)] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#f5a623] bg-[#241e16]/95 px-4 py-2 text-[#f4f6f8] shadow-xl"
    >
      <div className="flex items-center gap-2 min-w-0 flex-1">
        <Icon className="w-5 h-5 shrink-0 text-[#f5a623]" />
        <span className="small-ui font-semibold leading-snug">{mishap.title[lang]}</span>
      </div>
      <button
        type="button"
        onClick={handleTap}
        className="touch-btn rounded-xl bg-[#f5a623] px-3.5 py-2 small-ui font-bold text-[#141a21] whitespace-nowrap"
      >
        {mishap.actionLabel[lang]} ({taps}/{mishap.requiredTaps})
      </button>
    </div>
  );
}
