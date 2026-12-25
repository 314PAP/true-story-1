import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Footprints, Zap } from 'lucide-react';
import { t } from '../game/i18n';
import { calculateRaceScore, getUpgradeMultiplier } from '../game/rules';
import { soundEngine } from '../game/audio';
import type { Lang, SaveData } from '../game/types';

interface RaceOverlayProps {
  mode: 'kacaky' | 'kacaky2p' | 'stairs';
  lang: Lang;
  save: SaveData;
  paused: boolean;
  raceStateRef: React.MutableRefObject<{
    p1x: number;
    p1z: number;
    p2x: number;
    p2z: number;
    active: boolean;
  }>;
  onFinish: (result: {
    score: number;
    timeSec: number;
    collisions: number;
    winner2P?: 1 | 2 | 0;
    p1Time: number;
    p2Time: number;
  }) => void;
}

const CORRIDOR_LEN = 52;
const STAIRS_LEN = 34.2;
const OBSTACLES = Array.from({ length: 10 }, (_, i) => ({
  x: i % 3 === 0 ? -1.4 : i % 3 === 1 ? 1.4 : i % 2 === 0 ? -0.35 : 0.35,
  z: -7 - i * 4.4,
}));

export function RaceOverlay({ mode, lang, save, paused, raceStateRef, onFinish }: RaceOverlayProps) {
  const isStairs = mode === 'stairs';
  const is2P = mode === 'kacaky2p';
  const trackLen = isStairs ? STAIRS_LEN : CORRIDOR_LEN;
  const [timeSec, setTimeSec] = useState(0);
  const [p1Pct, setP1Pct] = useState(0);
  const [p2Pct, setP2Pct] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(0);
  const [hits, setHits] = useState(0);

  const p1Ref = useRef({ x: -1.0, z: 0, speed: 3.4, hits: 0, hitCool: 0, doneTime: 0, lastStep: 'r' as 'l' | 'r' });
  const p2Ref = useRef({ x: 1.0, z: 0, speed: 3.4, hits: 0, hitCool: 0, doneTime: 0 });
  const heldRef = useRef<Record<string, boolean>>({});
  const timeRef = useRef(0);
  const finishedRef = useRef(false);
  const wheelMult = getUpgradeMultiplier('kacakyWheels', save.upgrades.kacakyWheels);

  const triggerPush = (player: 1 | 2) => {
    if (finishedRef.current || paused) return;
    if (isStairs) {
      const side = player === 1 ? 'l' : 'r';
      if (side !== p1Ref.current.lastStep) {
        p1Ref.current.lastStep = side;
        p1Ref.current.z -= 1.55;
        soundEngine.playNail();
      }
      return;
    }
    const maxV = 11.4 * wheelMult;
    const p = player === 1 ? p1Ref.current : p2Ref.current;
    p.speed = Math.min(maxV, p.speed + 3.6);
    soundEngine.playRaceTick(false);
  };

  useEffect(() => {
    p1Ref.current = { x: isStairs ? 0 : -1.0, z: 0, speed: 3.4, hits: 0, hitCool: 0, doneTime: 0, lastStep: 'r' };
    p2Ref.current = { x: 1.0, z: 0, speed: 6.4, hits: 0, hitCool: 0, doneTime: 0 };
    timeRef.current = 0;
    finishedRef.current = false;
    soundEngine.playRaceTick(true);

    const onDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const wasHeld = Boolean(heldRef.current[k]);
      heldRef.current[k] = true;
      if (isStairs) {
        if (!wasHeld && (k === ' ' || k === 'a' || k === 'arrowleft' || k === 'd' || k === 'arrowright')) {
          e.preventDefault();
          const side = k === 'a' || k === 'arrowleft' ? 'l' : k === ' ' ? (p1Ref.current.lastStep === 'l' ? 'r' : 'l') : 'r';
          if (side !== p1Ref.current.lastStep) {
            p1Ref.current.lastStep = side;
            p1Ref.current.z -= 1.55;
            soundEngine.playNail();
          }
        }
        return;
      }
      if (!wasHeld && (k === 'w' || k === ' ' || (!is2P && k === 'arrowup'))) {
        e.preventDefault();
        triggerPush(1);
      }
      if (is2P && !wasHeld && k === 'arrowup') {
        e.preventDefault();
        triggerPush(2);
      }
    };
    const onUp = (e: KeyboardEvent) => {
      heldRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [mode, is2P, isStairs, wheelMult]);

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    let raf = 0;
    let uiAcc = 0;

    const loop = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!finishedRef.current) {
        timeRef.current += dt;
        const p1 = p1Ref.current;
        const p2 = p2Ref.current;
        const k = heldRef.current;

        if (!isStairs) {
          const baseV = 3.2 * wheelMult;
          p1.speed = Math.max(baseV, p1.speed - 2.6 * dt);
          if (k['w'] || k[' '] || (!is2P && k['arrowup'])) p1.speed = Math.min(10.6 * wheelMult, p1.speed + 5.2 * dt);
          p1.hitCool = Math.max(0, p1.hitCool - dt);

          const steer1 = (k['d'] || (!is2P && k['arrowright']) ? 1 : 0) - (k['a'] || (!is2P && k['arrowleft']) ? 1 : 0);
          p1.x = Math.max(-2.35, Math.min(2.35, p1.x + steer1 * 4.8 * dt));
          p1.z -= p1.speed * dt;

          if (p1.hitCool <= 0) {
            for (const ob of OBSTACLES) {
              if (Math.abs(p1.z - ob.z) < 0.52 && Math.abs(p1.x - ob.x) < 0.58) {
                p1.speed = baseV * 0.6;
                p1.z += 0.65;
                p1.hits += 1;
                p1.hitCool = 0.65;
                soundEngine.playHit();
                break;
              }
            }
          }

          if (is2P) {
            p2.speed = Math.max(baseV, p2.speed - 2.6 * dt);
            if (k['arrowup']) p2.speed = Math.min(10.6 * wheelMult, p2.speed + 5.2 * dt);
            p2.hitCool = Math.max(0, p2.hitCool - dt);
            const steer2 = (k['arrowright'] ? 1 : 0) - (k['arrowleft'] ? 1 : 0);
            p2.x = Math.max(-2.35, Math.min(2.35, p2.x + steer2 * 4.8 * dt));
            p2.z -= p2.speed * dt;
            if (p2.hitCool <= 0) {
              for (const ob of OBSTACLES) {
                if (Math.abs(p2.z - ob.z) < 0.52 && Math.abs(p2.x - ob.x) < 0.58) {
                  p2.speed = baseV * 0.6;
                  p2.z += 0.65;
                  p2.hits += 1;
                  p2.hitCool = 0.65;
                  break;
                }
              }
            }
          } else {
            // AI Perry glides cleanly down the corridor and weaves around oncoming cones
            const targetCruise = 6.75 + Math.sin(timeRef.current * 1.4) * 0.45;
            p2.speed = p2.speed + (targetCruise - p2.speed) * Math.min(1, dt * 3);
            const ahead = OBSTACLES.find((ob) => p2.z - ob.z > 0.3 && p2.z - ob.z < 4.0 && Math.abs(ob.x - p2.x) < 0.72);
            const goalX = ahead ? (ahead.x >= 0 ? -1.4 : 1.4) : 1.0 + Math.sin(timeRef.current * 0.9) * 0.35;
            p2.x += Math.max(-3.6 * dt, Math.min(3.6 * dt, goalX - p2.x));
            p2.z -= p2.speed * dt;
          }
        }

        raceStateRef.current.p1x = p1.x;
        raceStateRef.current.p1z = p1.z;
        raceStateRef.current.p2x = p2.x;
        raceStateRef.current.p2z = p2.z;
        raceStateRef.current.active = true;

        if (p1.z <= -trackLen && !p1.doneTime) p1.doneTime = timeRef.current;
        if (!isStairs && p2.z <= -trackLen && !p2.doneTime) p2.doneTime = timeRef.current;

        const done = is2P ? Boolean(p1.doneTime || p2.doneTime) : Boolean(p1.doneTime);
        if (done) {
          finishedRef.current = true;
          soundEngine.playVictory();
          const t1 = p1.doneTime || timeRef.current;
          const t2 = p2.doneTime || timeRef.current + 1.2;
          const winner: 1 | 2 | 0 | undefined = !isStairs
            ? Math.abs(t1 - t2) < 0.08
              ? 0
              : p1.doneTime && (!p2.doneTime || p1.doneTime < p2.doneTime)
                ? 1
                : 2
            : undefined;
          onFinish({
            score: calculateRaceScore(t1, p1.hits, isStairs) + (winner === 1 && !is2P ? 220 : 0),
            timeSec: Number(t1.toFixed(1)),
            collisions: p1.hits,
            winner2P: is2P ? winner : undefined,
            p1Time: Number(t1.toFixed(1)),
            p2Time: Number(t2.toFixed(1)),
          });
          return;
        }

        uiAcc += dt;
        if (uiAcc >= 0.08) {
          uiAcc = 0;
          setTimeSec(timeRef.current);
          setP1Pct(Math.min(100, Math.round((-p1.z / trackLen) * 100)));
          setP2Pct(Math.min(100, Math.round((-p2.z / trackLen) * 100)));
          setSpeedKmh(Math.round(p1.speed * 3.6));
          setHits(p1.hits);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, isStairs, is2P, wheelMult, trackLen]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 p-[clamp(8px,2vmin,16px)]">
      <div className="mx-auto w-[min(96%,44rem)] rounded-2xl border border-white/20 bg-[#171f28]/92 px-[clamp(10px,2vw,18px)] py-2 text-[#f4f6f8]">
        <div className="flex items-center justify-between gap-2 small-ui tabular-nums">
          <span className="font-bold text-[#f5a623]">
            {t(lang, 'racePlayer1')}: {p1Pct}%
          </span>
          <span className="heading-ui">
            {timeSec.toFixed(1)} s{!isStairs ? ` · ${speedKmh} km/h` : ''}
          </span>
          {!isStairs ? (
            <span className="font-bold text-[#2cb5a0]">
              {t(lang, 'racePlayer2')}: {p2Pct}% {!is2P ? `· ×${hits}` : ''}
            </span>
          ) : (
            <span className="small-ui text-[#2cb5a0]">{Math.min(42, Math.round((p1Pct / 100) * 42))}/42</span>
          )}
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div className="h-full bg-[#f5a623] origin-left" style={{ width: '100%', transform: `scaleX(${p1Pct / 100})` }} />
        </div>
        {!isStairs && (
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div className="h-full bg-[#2cb5a0] origin-left" style={{ width: '100%', transform: `scaleX(${p2Pct / 100})` }} />
          </div>
        )}
        <div className="mt-1 text-center text-[clamp(10px,1.2vw,12px)] text-[#a8b6c4]">
          {isStairs ? t(lang, 'raceHintStairs') : is2P ? t(lang, 'raceHint2P') : t(lang, 'raceHintPush')}
        </div>
      </div>

      <div className="pointer-events-auto flex items-center justify-between gap-2">
        {isStairs ? (
          <div className="mx-auto flex w-[min(96%,30rem)] gap-3">
            <button
              type="button"
              onPointerDown={() => triggerPush(1)}
              className="touch-btn flex-1 rounded-2xl bg-[#f5a623] py-3.5 font-extrabold text-[#11161c] body-ui shadow-xl"
            >
              <Footprints className="w-5 h-5" />
              <span>{t(lang, 'raceStepLeft')}</span>
            </button>
            <button
              type="button"
              onPointerDown={() => triggerPush(2)}
              className="touch-btn flex-1 rounded-2xl bg-[#2cb5a0] py-3.5 font-extrabold text-[#0c1a18] body-ui shadow-xl"
            >
              <Footprints className="w-5 h-5" />
              <span>{t(lang, 'raceStepRight')}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="H1 vlevo"
                onPointerDown={() => { heldRef.current['a'] = true; }}
                onPointerUp={() => { heldRef.current['a'] = false; }}
                onPointerLeave={() => { heldRef.current['a'] = false; }}
                className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-4 py-3 text-[#f5a623]"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onPointerDown={() => triggerPush(1)}
                className="touch-btn rounded-2xl bg-[#f5a623] px-4 py-3 font-extrabold text-[#11161c] small-ui shadow-lg"
              >
                <Zap className="w-5 h-5" />
                <span>{t(lang, 'raceTap')}</span>
              </button>
              <button
                type="button"
                aria-label="H1 vpravo"
                onPointerDown={() => { heldRef.current['d'] = true; }}
                onPointerUp={() => { heldRef.current['d'] = false; }}
                onPointerLeave={() => { heldRef.current['d'] = false; }}
                className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-4 py-3 text-[#f5a623]"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </div>
            {is2P && (
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="H2 vlevo"
                  onPointerDown={() => { heldRef.current['arrowleft'] = true; }}
                  onPointerUp={() => { heldRef.current['arrowleft'] = false; }}
                  onPointerLeave={() => { heldRef.current['arrowleft'] = false; }}
                  className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-4 py-3 text-[#2cb5a0]"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onPointerDown={() => triggerPush(2)}
                  className="touch-btn rounded-2xl bg-[#2cb5a0] px-4 py-3 font-extrabold text-[#0c1a18] small-ui shadow-lg"
                >
                  <Zap className="w-5 h-5" />
                  <span>{t(lang, 'raceTap')}</span>
                </button>
                <button
                  type="button"
                  aria-label="H2 vpravo"
                  onPointerDown={() => { heldRef.current['arrowright'] = true; }}
                  onPointerUp={() => { heldRef.current['arrowright'] = false; }}
                  onPointerLeave={() => { heldRef.current['arrowright'] = false; }}
                  className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-4 py-3 text-[#2cb5a0]"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
