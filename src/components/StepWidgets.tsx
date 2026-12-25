import { RotateCw, Scissors, Flame, Hammer, Check } from 'lucide-react';
import { t } from '../game/i18n';
import { calculateLayoutWaste } from '../game/rules';
import { soundEngine } from '../game/audio';
import type { Lang } from '../game/types';

export function LayoutCutWidget({
  lang,
  targetLengths,
  cuts,
  rotated,
  onChangeCut,
  onToggleRotate,
  onConfirm,
}: {
  lang: Lang;
  targetLengths: number[];
  cuts: number[];
  rotated: boolean;
  onChangeCut: (idx: number, val: number) => void;
  onToggleRotate: () => void;
  onConfirm: (score: number, wastePct: number) => void;
}) {
  const stats = calculateLayoutWaste(targetLengths, cuts, rotated);

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {targetLengths.map((target, idx) => {
          const cur = cuts[idx] ?? target;
          const isShort = cur < target;
          return (
            <div key={idx} className="rounded-xl border border-white/15 bg-[#222d39] p-2">
              <div className="flex items-center justify-between small-ui">
                <span>
                  {t(lang, 'stripLabel')} {idx + 1} ({target.toFixed(1)} {t(lang, 'metersUnit')})
                </span>
                <span className={`font-bold tabular-nums ${isShort ? 'text-[#e25b4b]' : 'text-[#f5a623]'}`}>
                  {cur.toFixed(1)} {t(lang, 'metersUnit')}
                </span>
              </div>
              <input
                type="range"
                min={Math.max(2, Number((target - 0.8).toFixed(1)))}
                max={Number((target + 0.8).toFixed(1))}
                step={0.1}
                value={cur}
                aria-label={`${t(lang, 'stripLabel')} ${idx + 1}`}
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
          <span>{t(lang, 'rotateStrips')}</span>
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
  onMoveLeft,
  onMoveRight,
  onHoldStart,
  onHoldEnd,
}: {
  lang: Lang;
  seamTarget: number;
  weldOffset: number;
  weldPos: number;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onHoldStart: () => void;
  onHoldEnd: () => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="relative h-10 w-full overflow-hidden rounded-xl border border-white/20 bg-[#232f3c]">
        <div
          className="absolute top-0 bottom-0 w-10 -translate-x-1/2 bg-[#2cb5a0]/35 border-x border-[#2cb5a0]"
          style={{ left: `${50 + seamTarget * 42}%` }}
        />
        <div
          className="absolute top-1 bottom-1 w-4 -translate-x-1/2 rounded-full bg-[#f5a623] shadow-lg"
          style={{ left: `${50 + weldOffset * 42}%` }}
        />
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full bg-[#f5a623] origin-left"
          style={{ width: '100%', transform: `scaleX(${weldPos / 100})` }}
        />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onPointerDown={onMoveLeft}
          aria-label="Vlevo"
          className="touch-btn rounded-xl border border-white/25 bg-white/10 font-bold body-ui"
        >
          ←
        </button>
        <button
          type="button"
          onPointerDown={onHoldStart}
          onPointerUp={onHoldEnd}
          onPointerLeave={onHoldEnd}
          className="touch-btn rounded-xl bg-[#f5a623] font-extrabold text-[#11161c] body-ui"
        >
          <Flame className="w-5 h-5" />
          <span>{t(lang, 'holdToWeld')}</span>
        </button>
        <button
          type="button"
          onPointerDown={onMoveRight}
          aria-label="Vpravo"
          className="touch-btn rounded-xl border border-white/25 bg-white/10 font-bold body-ui"
        >
          →
        </button>
      </div>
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
        <Hammer className="w-5 h-5" />
        <span>{t(lang, 'actionNail')}</span>
        <Check className="w-4 h-4" />
      </button>
    </div>
  );
}
