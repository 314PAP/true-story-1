import { useEffect, useRef, useState } from 'react';
import { Navigation, ShieldCheck, Smile, Zap, Disc } from 'lucide-react';
import { stepHintKey, stepTitleKey, t } from '../game/i18n';
import { calculateLayoutWaste, calculateSeamScore, getUpgradeMultiplier } from '../game/rules';
import { soundEngine } from '../game/audio';
import { LayoutCutWidget, SkirtingWidget, WeldSeamWidget } from './StepWidgets';
import type { PokornyChoiceId } from '../game/pokornyCalls';
import type { JobHudState, Lang, LevelDef, SaveData, StepId, StepResult } from '../game/types';

interface JobMinigameDockProps {
  lang: Lang;
  level: LevelDef;
  step: StepId;
  save: SaveData;
  jobHud: JobHudState;
  needRollOut: boolean;
  pokornyAlert: boolean;
  pokornyQuote: string;
  onChoosePokorny: (choice: PokornyChoiceId) => void;
  onRollFloor: () => void;
  onWeldLockChange: (locked: boolean) => void;
  onProgress: (pct: number) => void;
  onStepComplete: (res: StepResult) => void;
  onBurst: () => void;
}

export function JobMinigameDock({
  lang,
  level,
  step,
  save,
  jobHud,
  needRollOut,
  pokornyAlert,
  pokornyQuote,
  onChoosePokorny,
  onRollFloor,
  onWeldLockChange,
  onProgress,
  onStepComplete,
  onBurst,
}: JobMinigameDockProps) {
  const startTimeRef = useRef(performance.now());
  const [targetLengths, setTargetLengths] = useState<number[]>([4.2, 2.0]);
  const [rotated, setRotated] = useState(false);
  const [cuts, setCuts] = useState<number[]>([4.5, 2.2]);

  const [weldPos, setWeldPos] = useState(0);
  const [weldOffset, setWeldOffset] = useState(0);
  const [seamTarget, setSeamTarget] = useState(0);
  const [isWelding, setIsWelding] = useState(false);

  const weldPosRef = useRef(0);
  const weldOffsetRef = useRef(0);
  const seamTargetRef = useRef(0);
  const holdingWeldRef = useRef(false);
  const weldKeysRef = useRef({ left: false, right: false });
  const deviationsRef = useRef<number[]>([]);
  const weldDoneRef = useRef(false);

  const totalSkirt = 6;
  const [skirtDone, setSkirtDone] = useState(0);
  const skirtDoneRef = useRef(0);

  const isAutoWalkStep =
    step === 'grind' || step === 'vacuum' || step === 'primer' || step === 'glue1' || step === 'glue2';
  const showInteractiveWidget = !isAutoWalkStep && jobHud.inActiveZone;
  const weldActive = showInteractiveWidget && step === 'weld';

  useEffect(() => {
    onWeldLockChange(weldActive);
    return () => onWeldLockChange(false);
  }, [weldActive, onWeldLockChange]);

  useEffect(() => {
    startTimeRef.current = performance.now();
    onProgress(0);
    if (step === 'layout') {
      const nextTargets = level.isTower
        ? [4.2, 2.0]
        : level.id === 'grandma_kitchen'
          ? [4.0]
          : level.id === 'manager_office'
            ? [4.2]
            : level.rooms.length > 1
              ? [Number(level.rooms[0].d.toFixed(1)), Number(level.rooms[1].d.toFixed(1))]
              : [Number(level.rooms[0].d.toFixed(1))];
      setTargetLengths(nextTargets);
      setRotated(false);
      setCuts(nextTargets.map((v) => Number((v + 0.2).toFixed(1))));
    } else if (step === 'weld') {
      weldPosRef.current = 0;
      weldOffsetRef.current = 0;
      seamTargetRef.current = 0;
      holdingWeldRef.current = false;
      weldDoneRef.current = false;
      deviationsRef.current = [];
      setWeldPos(0);
      setWeldOffset(0);
      setSeamTarget(0);
      setIsWelding(false);
    } else if (step === 'skirting') {
      skirtDoneRef.current = 0;
      setSkirtDone(0);
    }
  }, [step, level.id]);

  // Smooth PC keyboard steering & Space start/pause while welding (never moves Pipap off the seam)
  useEffect(() => {
    if (!weldActive) {
      weldKeysRef.current = { left: false, right: false };
      return;
    }
    const onDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') {
        e.preventDefault();
        weldKeysRef.current.left = true;
      } else if (k === 'arrowright' || k === 'd') {
        e.preventDefault();
        weldKeysRef.current.right = true;
      } else if (k === ' ' || k === 'enter') {
        e.preventDefault();
        const next = !holdingWeldRef.current;
        holdingWeldRef.current = next;
        setIsWelding(next);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'arrowleft' || k === 'a') weldKeysRef.current.left = false;
      else if (k === 'arrowright' || k === 'd') weldKeysRef.current.right = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [weldActive]);

  const listerMult = getUpgradeMultiplier('listerka', save.upgrades.listerka);

  // Unified rAF loop reading refs so arrow presses NEVER restart the loop or trigger nested setState errors
  useEffect(() => {
    if (!weldActive) return;
    let last = performance.now();
    let raf = 0;
    let lastEmit = 0;

    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      let dir = 0;
      if (weldKeysRef.current.left) dir -= 1;
      if (weldKeysRef.current.right) dir += 1;
      if (dir !== 0) {
        weldOffsetRef.current = Math.max(-0.92, Math.min(0.92, weldOffsetRef.current + dir * dt * 1.45));
      }

      if (holdingWeldRef.current && !weldDoneRef.current) {
        const wave = Math.sin(now * 0.0011) * 0.24;
        seamTargetRef.current = wave;
        weldPosRef.current = Math.min(100, weldPosRef.current + dt * 28 * listerMult);
        const rawDev = Math.abs(weldOffsetRef.current - wave);
        // Generous sweet-spot forgiveness (<= 0.24 counts cleanly as on-seam)
        deviationsRef.current.push(Math.max(0, rawDev - 0.14));
        if (Math.random() < 0.18) soundEngine.playWeld(rawDev <= 0.28);

        if (weldPosRef.current >= 100) {
          weldDoneRef.current = true;
          holdingWeldRef.current = false;
          setIsWelding(false);
          const acc = calculateSeamScore(deviationsRef.current);
          const elapsed = (performance.now() - startTimeRef.current) / 1000;
          onBurst();
          onProgress(100);
          soundEngine.playStepDone();
          onStepComplete({ step: 'weld', accuracy: Math.max(78, acc), wastePct: 0, timeSec: elapsed });
          return;
        }
      }

      if (now - lastEmit > 32) {
        lastEmit = now;
        setWeldOffset(weldOffsetRef.current);
        setSeamTarget(seamTargetRef.current);
        setWeldPos(weldPosRef.current);
        onProgress(Math.round(weldPosRef.current));
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [weldActive, listerMult]);

  const handleSkirtTap = () => {
    soundEngine.playCut();
    onBurst();
    const next = skirtDoneRef.current + 1;
    skirtDoneRef.current = next;
    setSkirtDone(next);
    onProgress(Math.round((next / totalSkirt) * 100));
    if (next >= totalSkirt) {
      const elapsed = (performance.now() - startTimeRef.current) / 1000;
      soundEngine.playStepDone();
      onStepComplete({ step: 'skirting', accuracy: 96, wastePct: 0, timeSec: elapsed });
    }
  };

  const setWeldOffsetSafe = (norm: number) => {
    weldOffsetRef.current = norm;
    setWeldOffset(norm);
  };

  const stripLabels = level.isTower
    ? [t(lang, 'stripMainGroup'), t(lang, 'stripWingGroup')]
    : level.id === 'grandma_kitchen'
      ? [t(lang, 'stripKitchenGroup')]
      : targetLengths.length > 1
        ? [t(lang, 'stripRoomGroup'), t(lang, 'stripWingRoomGroup')]
        : [t(lang, 'stripRoomGroup')];
  const hintCopy = step === 'layout' && !level.isTower ? t(lang, 'hintLayoutRoom') : t(lang, stepHintKey(step));
  const layoutStats = calculateLayoutWaste(targetLengths, cuts, rotated);

  return (
    <div className="pointer-events-none flex-1 flex flex-col items-end justify-end gap-2 max-w-[min(100%,46rem)]">
      {pokornyAlert && (
        <div className="pointer-events-auto flex w-full flex-col gap-2 rounded-2xl border-2 border-[#e25b4b] bg-[#2c191a]/95 px-4 py-2.5 text-[#f4f6f8] shadow-xl">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="small-ui font-bold text-[#ff8d7f]">{t(lang, 'pokornyTitle')}</span>
            <span className="small-ui text-[#f4f6f8]">{pokornyQuote}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button type="button" onClick={() => { soundEngine.playClick(); onChoosePokorny('calm'); }} className="touch-btn flex-col items-start rounded-xl border border-[#2cb5a0]/70 bg-[#192b2a] px-3 py-1.5 text-left hover:bg-[#223b39]">
              <span className="flex items-center gap-1.5 small-ui font-bold text-[#56f0d0]"><ShieldCheck className="w-4 h-4" />{t(lang, 'pokornyCalm')}</span>
              <span className="text-[clamp(10px,1.2vw,12px)] text-[#c2d4d2]">{t(lang, 'pokornyCalmHint')}</span>
            </button>
            <button type="button" onClick={() => { soundEngine.playClick(); onChoosePokorny('funny'); }} className="touch-btn flex-col items-start rounded-xl border border-[#f5a623]/70 bg-[#2d2518] px-3 py-1.5 text-left hover:bg-[#3c311f]">
              <span className="flex items-center gap-1.5 small-ui font-bold text-[#ffd080]"><Smile className="w-4 h-4" />{t(lang, 'pokornyFunny')}</span>
              <span className="text-[clamp(10px,1.2vw,12px)] text-[#dfd0b4]">{t(lang, 'pokornyFunnyHint')}</span>
            </button>
            <button type="button" onClick={() => { soundEngine.playClick(); onChoosePokorny('firm'); }} className="touch-btn flex-col items-start rounded-xl border border-[#e25b4b]/80 bg-[#3a1d1f] px-3 py-1.5 text-left hover:bg-[#4c2427]">
              <span className="flex items-center gap-1.5 small-ui font-bold text-[#ff9b8f]"><Zap className="w-4 h-4" />{t(lang, 'pokornyFirm')}</span>
              <span className="text-[clamp(10px,1.2vw,12px)] text-[#e5c2be]">{t(lang, 'pokornyFirmHint')}</span>
            </button>
          </div>
        </div>
      )}

      <div className="pointer-events-auto w-full rounded-2xl border border-white/20 bg-[#171f28]/92 p-[clamp(10px,1.8vmin,14px)] text-[#f4f6f8] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-[160px] flex-1">
            <h3 className="body-ui font-extrabold text-[#f5a623]">{t(lang, stepTitleKey(step))}</h3>
            <p className="small-ui text-[#c2cdd8]">{needRollOut ? t(lang, 'rollFloorHint') : hintCopy}</p>
          </div>
          {isAutoWalkStep && !needRollOut && (
            <div className="text-right tabular-nums shrink-0">
              <div className="body-ui font-extrabold text-[#2cb5a0]">
                {t(lang, 'zonesProgress')}: {jobHud.zonesDone}/{jobHud.zonesTotal}
              </div>
              <div className="small-ui text-[#f5a623]">{jobHud.totalPct}%</div>
            </div>
          )}
          {step === 'layout' && (
            <span className={`small-ui font-bold tabular-nums ${layoutStats.wastePct <= 3 && layoutStats.gapPenalty === 0 ? 'text-[#2cb5a0]' : 'text-[#f5a623]'}`}>
              {t(lang, 'estimatedWaste')}: {layoutStats.wastePct}%
            </span>
          )}
          {step === 'weld' && (
            <span className="small-ui font-bold tabular-nums text-[#2cb5a0]">{Math.round(weldPos)}%</span>
          )}
          {step === 'skirting' && (
            <span className="small-ui font-bold tabular-nums text-[#f5a623]">
              {t(lang, 'skirtingLeft')}: {Math.max(0, totalSkirt - skirtDone)}
            </span>
          )}
        </div>

        {needRollOut && (
          <div className="mt-2">
            <button type="button" onClick={() => { soundEngine.playStepDone(); onRollFloor(); }} className="touch-btn w-full rounded-xl bg-[#2cb5a0] px-5 font-extrabold text-[#0c1a18] body-ui">
              <Disc className="w-5 h-5" />
              <span>{t(lang, 'rollFloorBtn')}</span>
            </button>
          </div>
        )}

        {!needRollOut && !showInteractiveWidget && (
          <div className="mt-2 flex flex-col gap-1.5">
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
              <div className="h-full bg-[#2cb5a0] origin-left transition-transform duration-150" style={{ width: '100%', transform: `scaleX(${Math.max(0.02, jobHud.totalPct / 100)})` }} />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 small-ui">
              <span className={`flex items-center gap-1.5 font-semibold ${jobHud.working || jobHud.inActiveZone ? 'text-[#56f0d0]' : 'text-[#ffd080]'}`}>
                <Navigation className="w-4 h-4 shrink-0" />
                {jobHud.working ? t(lang, 'workingOnSpot') : `${t(lang, 'walkToZone')} (${jobHud.distToNext.toFixed(1)} ${t(lang, 'distanceUnit')})`}
              </span>
              <span className="text-[#9fb0c0]">{t(lang, 'moveHint')}</span>
            </div>
          </div>
        )}

        {showInteractiveWidget && step === 'layout' && (
          <div className="mt-2">
            <LayoutCutWidget
              lang={lang}
              targetLengths={targetLengths}
              labels={stripLabels}
              rotateLabel={!level.isTower ? t(lang, 'rotateStripsRoom') : undefined}
              cuts={cuts}
              rotated={rotated}
              onChangeCut={(idx, val) => setCuts((prev) => prev.map((v, i) => (i === idx ? val : v)))}
              onToggleRotate={() => setRotated((r) => !r)}
              onConfirm={(score, wastePct) => {
                onBurst();
                const elapsed = (performance.now() - startTimeRef.current) / 1000;
                onStepComplete({ step: 'layout', accuracy: score, wastePct, timeSec: elapsed });
              }}
            />
          </div>
        )}

        {showInteractiveWidget && step === 'weld' && (
          <div className="mt-2">
            <WeldSeamWidget
              lang={lang}
              seamTarget={seamTarget}
              weldOffset={weldOffset}
              weldPos={weldPos}
              isWelding={isWelding}
              onSetOffset={setWeldOffsetSafe}
              onMoveLeft={() => setWeldOffsetSafe(Math.max(-0.92, weldOffsetRef.current - 0.18))}
              onMoveRight={() => setWeldOffsetSafe(Math.min(0.92, weldOffsetRef.current + 0.18))}
              onToggleWeld={() => {
                const next = !holdingWeldRef.current;
                holdingWeldRef.current = next;
                setIsWelding(next);
              }}
              onStartDragWeld={() => {
                holdingWeldRef.current = true;
                setIsWelding(true);
              }}
            />
          </div>
        )}

        {showInteractiveWidget && step === 'skirting' && (
          <div className="mt-2">
            <SkirtingWidget lang={lang} total={totalSkirt} done={skirtDone} onTap={handleSkirtTap} />
          </div>
        )}
      </div>
    </div>
  );
}
