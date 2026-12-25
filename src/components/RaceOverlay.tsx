import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Footprints } from 'lucide-react';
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

const TRACK_LEN = 38;
const OBSTACLES = Array.from({ length: 8 }, (_, i) => ({
  x: i % 2 === 0 ? -1.4 : 1.4,
  z: -6 - i * 4.1,
}));

export function RaceOverlay({ mode, lang, save, paused, raceStateRef, onFinish }: RaceOverlayProps) {
  const isStairs = mode === 'stairs';
  const is2P = mode === 'kacaky2p';
  const [timeSec, setTimeSec] = useState(0);
  const [p1Pct, setP1Pct] = useState(0);
  const [p2Pct, setP2Pct] = useState(0);
  const [hits, setHits] = useState(0);

  const p1Ref = useRef({ x: is2P ? -1.1 : 0, z: 0, vx: 0, hits: 0, doneTime: 0, lastStep: 'r' as 'l' | 'r' });
  const p2Ref = useRef({ x: 1.1, z: 0, vx: 0, hits: 0, doneTime: 0 });
  const heldRef = useRef<Record<string, boolean>>({});
  const timeRef = useRef(0);
  const finishedRef = useRef(false);
  const wheelMult = getUpgradeMultiplier('kacakyWheels', save.upgrades.kacakyWheels);

  useEffect(() => {
    p1Ref.current = { x: is2P ? -1.1 : 0, z: 0, vx: 0, hits: 0, doneTime: 0, lastStep: 'r' };
    p2Ref.current = { x: 1.1, z: 0, vx: 0, hits: 0, doneTime: 0 };
    timeRef.current = 0;
    finishedRef.current = false;
    soundEngine.playRaceTick(true);

    const onDown = (e: KeyboardEvent) => {
      heldRef.current[e.key.toLowerCase()] = true;
      if (isStairs && (e.key === ' ' || e.key === 'Enter' || e.key.toLowerCase() === 'a' || e.key.toLowerCase() === 'd' || e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
        const side = e.key.toLowerCase() === 'a' || e.key === 'ArrowLeft' ? 'l' : 'r';
        if (side !== p1Ref.current.lastStep || e.key === ' ') {
          p1Ref.current.lastStep = side;
          p1Ref.current.z -= 1.45;
          soundEngine.playNail();
        }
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
  }, [mode, is2P, isStairs]);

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
          const speed = 5.4 * wheelMult;
          const steer1 = (k['d'] || (!is2P && k['arrowright']) ? 1 : 0) - (k['a'] || (!is2P && k['arrowleft']) ? 1 : 0);
          p1.x = Math.max(-2.2, Math.min(2.2, p1.x + steer1 * 4.4 * dt));
          p1.z -= speed * dt;

          // Obstacles check
          for (const ob of OBSTACLES) {
            if (Math.abs(p1.z - ob.z) < 0.5 && Math.abs(p1.x - ob.x) < 0.6) {
              p1.z += 0.9;
              p1.hits += 1;
              soundEngine.playHit();
            }
          }

          if (is2P) {
            const steer2 = (k['arrowright'] ? 1 : 0) - (k['arrowleft'] ? 1 : 0);
            p2.x = Math.max(-2.2, Math.min(2.2, p2.x + steer2 * 4.4 * dt));
            p2.z -= speed * dt;
            for (const ob of OBSTACLES) {
              if (Math.abs(p2.z - ob.z) < 0.5 && Math.abs(p2.x - ob.x) < 0.6) {
                p2.z += 0.9;
                p2.hits += 1;
              }
            }
          }
        }

        raceStateRef.current.p1x = p1.x;
        raceStateRef.current.p1z = p1.z;
        raceStateRef.current.p2x = p2.x;
        raceStateRef.current.p2z = p2.z;
        raceStateRef.current.active = true;

        if (p1.z <= -TRACK_LEN && !p1.doneTime) p1.doneTime = timeRef.current;
        if (is2P && p2.z <= -TRACK_LEN && !p2.doneTime) p2.doneTime = timeRef.current;

        const done = is2P ? Boolean(p1.doneTime || p2.doneTime) : Boolean(p1.doneTime);
        if (done) {
          finishedRef.current = true;
          soundEngine.playVictory();
          const t1 = p1.doneTime || timeRef.current;
          const t2 = p2.doneTime || timeRef.current + 1.5;
          const winner: 1 | 2 | 0 | undefined = is2P
            ? Math.abs(t1 - t2) < 0.05
              ? 0
              : p1.doneTime && (!p2.doneTime || p1.doneTime < p2.doneTime)
                ? 1
                : 2
            : undefined;
          onFinish({
            score: calculateRaceScore(t1, p1.hits, isStairs),
            timeSec: Number(t1.toFixed(1)),
            collisions: p1.hits,
            winner2P: winner,
            p1Time: Number(t1.toFixed(1)),
            p2Time: Number(t2.toFixed(1)),
          });
          return;
        }

        uiAcc += dt;
        if (uiAcc >= 0.08) {
          uiAcc = 0;
          setTimeSec(timeRef.current);
          setP1Pct(Math.min(100, Math.round((-p1.z / TRACK_LEN) * 100)));
          setP2Pct(Math.min(100, Math.round((-p2.z / TRACK_LEN) * 100)));
          setHits(p1.hits);
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [paused, isStairs, is2P, wheelMult]);

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col gap-2 p-[clamp(8px,2vmin,16px)]">
      {/* Progress strip */}
      <div className="mx-auto w-full max-w-[680px] rounded-2xl border border-white/20 bg-[#171f28]/92 px-4 py-2 text-[#f4f6f8]">
        <div className="flex items-center justify-between small-ui tabular-nums">
          <span className="font-bold text-[#f5a623]">
            {t(lang, 'racePlayer1')}: {p1Pct}%
          </span>
          <span className="heading-ui">{timeSec.toFixed(1)} s</span>
          {is2P ? (
            <span className="font-bold text-[#2cb5a0]">
              {t(lang, 'racePlayer2')}: {p2Pct}%
            </span>
          ) : (
            <span className="small-ui text-[#c2cdd8]">×{hits}</span>
          )}
        </div>
        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full bg-[#f5a623] origin-left"
            style={{ width: '100%', transform: `scaleX(${p1Pct / 100})` }}
          />
        </div>
        {is2P && (
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-[#2cb5a0] origin-left"
              style={{ width: '100%', transform: `scaleX(${p2Pct / 100})` }}
            />
          </div>
        )}
      </div>

      {/* Thumb touch controls on both sides */}
      <div className="pointer-events-auto flex items-center justify-between gap-3">
        {isStairs ? (
          <button
            type="button"
            onPointerDown={() => {
              p1Ref.current.z -= 1.8;
              soundEngine.playNail();
            }}
            className="touch-btn mx-auto w-full max-w-[340px] rounded-2xl bg-[#f5a623] py-4 font-extrabold text-[#11161c] heading-ui shadow-xl"
          >
            <Footprints className="w-6 h-6" />
            <span>{t(lang, 'raceTap')}</span>
          </button>
        ) : (
          <>
            <div className="flex gap-2">
              <button
                type="button"
                aria-label="H1 vlevo"
                onPointerDown={() => { heldRef.current['a'] = true; }}
                onPointerUp={() => { heldRef.current['a'] = false; }}
                onPointerLeave={() => { heldRef.current['a'] = false; }}
                className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-5 py-4 text-[#f5a623]"
              >
                <ChevronLeft className="w-7 h-7" />
              </button>
              <button
                type="button"
                aria-label="H1 vpravo"
                onPointerDown={() => { heldRef.current['d'] = true; }}
                onPointerUp={() => { heldRef.current['d'] = false; }}
                onPointerLeave={() => { heldRef.current['d'] = false; }}
                className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-5 py-4 text-[#f5a623]"
              >
                <ChevronRight className="w-7 h-7" />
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
                  className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-5 py-4 text-[#2cb5a0]"
                >
                  <ChevronLeft className="w-7 h-7" />
                </button>
                <button
                  type="button"
                  aria-label="H2 vpravo"
                  onPointerDown={() => { heldRef.current['arrowright'] = true; }}
                  onPointerUp={() => { heldRef.current['arrowright'] = false; }}
                  onPointerLeave={() => { heldRef.current['arrowright'] = false; }}
                  className="touch-btn rounded-2xl border border-white/25 bg-[#1b242e]/95 px-5 py-4 text-[#2cb5a0]"
                >
                  <ChevronRight className="w-7 h-7" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
