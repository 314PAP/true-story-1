import { RotateCw, Scissors, Flame, Droplets, Check, Pause } from 'lucide-react';
import { t } from '../game/i18n';
import { calculateLayoutWaste } from '../game/rules';
import { soundEngine } from '../game/audio';
import type { Lang } from '../game/types';

export function LayoutCutWidget({
  lang,
  targetLengths,
  labels,
  rotateLabel,
  cuts,
  rotated,
  onChangeCut,
  onToggleRotate,
  onConfirm,
}: {
  lang: Lang;
  targetLengths: number[];
  labels?: string[];
  rotateLabel?: string;
  cuts: number[];
  rotated: boolean;
  onChangeCut: (idx: number, val: number) => void;
  onToggleRotate: () => void;
  onConfirm: (score: number, wastePct: number) => void;
}) {
  const stats = calculateLayoutWaste(targetLengths, cuts, rotated);

  return (
    <div className="flex flex-col gap-2">
      <div className={`grid grid-cols-1 gap-2 ${targetLengths.length <= 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
        {targetLengths.map((target, idx) => {
          const cur = cuts[idx] ?? target;
          const isShort = cur < target;
          return (
            <div key={idx} className="rounded-xl border border-white/15 bg-[#222d39] p-2">
              <div className="flex items-center justify-between gap-2 small-ui">
                <span>{labels?.[idx] ?? `${t(lang, 'stripLabel')} ${idx + 1} (${target.toFixed(1)} ${t(lang, 'metersUnit')})`}</span>
                <span className={`font-bold tabular-nums shrink-0 ${isShort ? 'text-[#e25b4b]' : 'text-[#f5a623]'}`}>
                  {cur.toFixed(1)} {t(lang, 'metersUnit')}
                </span>
              </div>
              <input
                type="range"
                min={Math.max(1.2, Number((target - 0.8).toFixed(1)))}
                max={Number((target + 0.8).toFixed(1))}
                step={0.1}
                value={cur}
                aria-label={labels?.[idx] ?? `${t(lang, 'stripLabel')} ${idx + 1}`}
                onChange={(e) => onChangeCut(idx, Number(e.target.value))}
                className="mt-1 w-full accent-[#f5a623]"
              />
            </div>
          );
        })}
      </div>
      {stats.gapPenalty > 0 && (
        <div className="small-ui font-semibold text-[#ff8d7f]">{t(lang, 'cutWarnShort')}</div>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playCut();
            onToggleRotate();
          }}
          className={`touch-btn flex-1 rounded-xl border px-3 font-bold small-ui ${
            rotated ? 'border-[#2cb5a0] bg-[#2cb5a0]/25 text-[#2cb5a0]' : 'border-white/25 bg-white/10 text-white'
          }`}
        >
          <RotateCw className="w-4 h-4" />
          <span>{rotateLabel ?? t(lang, 'rotateStrips')}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            soundEngine.playCut();
            onConfirm(stats.score, stats.wastePct);
          }}
          className="touch-btn flex-1 rounded-xl bg-[#f5a623] px-4 font-extrabold text-[#11161c] body-ui"
        >
          <Scissors className="w-5 h-5" />
          <span>{t(lang, 'confirmCut')}</span>
        </button>
      </div>
    </div>
  );
}

export function WeldSeamWidget({
  lang,
  seamTarget,
  weldOffset,
  weldPos,
  isWelding,
  onSetOffset,
  onMoveLeft,
  onMoveRight,
  onToggleWeld,
  onStartDragWeld,
}: {
  lang: Lang;
  seamTarget: number;
  weldOffset: number;
  weldPos: number;
  isWelding: boolean;
  onSetOffset: (normOffset: number) => void;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onToggleWeld: () => void;
  onStartDragWeld: () => void;
}) {
  const applyPointer = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const rel = (e.clientX - rect.left) / rect.width;
    const norm = Math.max(-0.92, Math.min(0.92, (rel - 0.5) / 0.42));
    onSetOffset(norm);
  };

  const inZone = Math.abs(weldOffset - seamTarget) <= 0.28;

  return (
    <div className="flex flex-col gap-2">
      <div
        role="slider"
        aria-label={t(lang, 'holdToWeld')}
        aria-valuemin={-100}
        aria-valuemax={100}
        aria-valuenow={Math.round(weldOffset * 100)}
        tabIndex={0}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          applyPointer(e);
          onStartDragWeld();
        }}
        onPointerMove={(e) => {
          if (e.buttons === 1) applyPointer(e);
        }}
        className={`relative h-14 w-full cursor-pointer select-none touch-none overflow-hidden rounded-xl border-2 bg-[#202b37] ${
          inZone ? 'border-[#2cb5a0]' : 'border-white/25'
        }`}
      >
        <div
          className="pointer-events-none absolute top-0 bottom-0 w-[26%] -translate-x-1/2 border-x-2 border-[#2cb5a0] bg-[#2cb5a0]/35"
          style={{ left: `${50 + seamTarget * 42}%` }}
        />
        <div
          className={`pointer-events-none absolute top-1.5 bottom-1.5 w-6 -translate-x-1/2 rounded-full border-2 border-white/80 shadow-lg ${
            inZone ? 'bg-[#56f0d0]' : 'bg-[#f5a623]'
          }`}
          style={{ left: `${50 + weldOffset * 42}%` }}
        />
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full origin-left bg-[#f5a623]"
          style={{ width: '100%', transform: `scaleX(${Math.max(0.02, weldPos / 100)})` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onMoveLeft}
          aria-label="Vlevo"
          className="touch-btn rounded-xl border border-white/25 bg-white/10 font-bold body-ui"
        >
          ←
        </button>
        <button
          type="button"
          onClick={onToggleWeld}
          className={`touch-btn rounded-xl font-extrabold body-ui ${
            isWelding ? 'bg-[#2cb5a0] text-[#0c1a18]' : 'bg-[#f5a623] text-[#11161c]'
          }`}
        >
          {isWelding ? <Pause className="w-5 h-5" /> : <Flame className="w-5 h-5" />}
          <span>{isWelding ? t(lang, 'weldPause') : t(lang, 'holdToWeld')}</span>
        </button>
        <button
          type="button"
          onClick={onMoveRight}
          aria-label="Vpravo"
          className="touch-btn rounded-xl border border-white/25 bg-white/10 font-bold body-ui"
        >
          →
        </button>
      </div>
      <div className="text-center small-ui text-[#9fb0c0]">{t(lang, 'weldHintKeys')}</div>
    </div>
  );
}

export function SkirtingWidget({
  lang,
  total,
  done,
  onTap,
}: {
  lang: Lang;
  total: number;
  done: number;
  onTap: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex-1 grid grid-cols-6 gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <div key={i} className={`h-4 rounded ${i < done ? 'bg-[#2cb5a0]' : 'bg-white/15'}`} />
        ))}
      </div>
      <button
        type="button"
        onClick={onTap}
        className="touch-btn rounded-xl bg-[#f5a623] px-5 font-extrabold text-[#11161c] body-ui"
      >
        <Scissors className="w-4 h-4" />
        <Droplets className="w-4 h-4" />
        <span>{t(lang, 'actionNail')}</span>
        <Check className="w-4 h-4" />
      </button>
    </div>
  );
}
