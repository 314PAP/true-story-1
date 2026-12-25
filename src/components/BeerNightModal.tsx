import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Beer, Droplets, Hand, Trophy } from 'lucide-react';
import {
  SAFE_BALANCE_LIMIT,
  calculateBeerNightScore,
  createBeerNightState,
  drinkWater,
  refuseBeer,
  steerBalance,
  stepBeerNight,
  type BeerNightState,
} from '../game/beerNight';
import { soundEngine } from '../game/audio';
import { t } from '../game/i18n';
import type { Lang } from '../game/types';

interface BeerNightModalProps {
  lang: Lang;
  onBack: () => void;
  onComplete: (score: number, coins: number) => void;
}

const AGGRO_LINES = {
  cs: [
    '„Dej si ještě jedno, nebuď měkej!“',
    '„Na podpis smlouvy, naleju ti pořádný!“',
    '„Neřekneš ne? Tady se pije do rána!“',
    '„Hele, přestaň se kroutit, ať se dohodneme!“',
    '„Tak jedno na kuráž, listerku pak dovezu!“',
    '„Poslední runda — buď odpadneš ty, nebo já!“',
  ],
  en: [
    '"Have one more, do not chicken out!"',
    '"To signing the contract, I am pouring!"',
    '"Cannot say no? We drink till dawn!"',
    '"Come on, stop dodging so we deal!"',
    '"One for courage, then maybe your welder!"',
    '"Final round — you drop or I drop!"',
  ],
};

export function BeerNightModal({ lang, onBack, onComplete }: BeerNightModalProps) {
  const [st, setSt] = useState<BeerNightState>(() => createBeerNightState());
  const [rewarded, setRewarded] = useState(false);

  useEffect(() => {
    if (st.status !== 'playing') return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = (now - last) / 1000;
      last = now;
      setSt((cur) => stepBeerNight(cur, dt));
    }, 50);
    return () => window.clearInterval(id);
  }, [st.status]);

  useEffect(() => {
    if (st.status === 'won' && !rewarded) {
      setRewarded(true);
      soundEngine.playVictory();
      onComplete(calculateBeerNightScore(st), 120);
    }
  }, [st, rewarded, onComplete]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') setSt((c) => steerBalance(c, -1));
      else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') setSt((c) => steerBalance(c, 1));
      else if (e.key === ' ' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        soundEngine.playClick();
        setSt((c) => refuseBeer(c));
      } else if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
        soundEngine.playCrystal();
        setSt((c) => drinkWater(c));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const line = AGGRO_LINES[lang][Math.min(AGGRO_LINES[lang].length - 1, st.round - 1)];
  const balPct = ((st.balance + 100) / 200) * 100;
  const centered = Math.abs(st.balance) <= SAFE_BALANCE_LIMIT;
  const score = calculateBeerNightScore(st);

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#12161d]/96 p-[clamp(12px,3vmin,24px)] text-[#f4f6f8]">
      <div className="w-full max-w-[680px] rounded-3xl border border-[#f5a623]/55 bg-[#1a222b] p-[clamp(14px,3vmin,24px)] shadow-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2 border-b border-white/15 pb-3">
          <button
            type="button"
            onClick={onBack}
            className="touch-btn rounded-xl border border-white/20 bg-white/5 px-3 small-ui font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(lang, 'back')}</span>
          </button>
          <div className="flex items-center gap-2 heading-ui text-[#f5a623]">
            <Beer className="w-5 h-5" />
            <span>{t(lang, 'beerNightTitle')}</span>
          </div>
          <div className="small-ui tabular-nums font-bold text-[#2cb5a0]">
            {st.refusedCount}/{st.maxRounds}
          </div>
        </div>

        {st.status === 'won' ? (
          <div className="flex flex-col items-center gap-3 py-5 text-center">
            <Trophy className="w-12 h-12 text-[#f5a623]" />
            <h2 className="heading-ui text-[#2cb5a0]">{t(lang, 'beerNightWinTitle')}</h2>
            <p className="body-ui text-[#d6e2ec] max-w-[500px]">{t(lang, 'beerNightWinBody')}</p>
            <div className="flex gap-4 tabular-nums body-ui font-bold">
              <span className="text-[#f5a623]">{t(lang, 'score')}: {score}</span>
              <span className="text-[#2cb5a0]">+120 {t(lang, 'coins')}</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setRewarded(false);
                  setSt(createBeerNightState());
                }}
                className="touch-btn rounded-xl bg-[#f5a623] px-5 font-bold text-[#101419] body-ui"
              >
                {t(lang, 'restart')}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="touch-btn rounded-xl border border-white/20 bg-white/5 px-5 font-semibold body-ui"
              >
                {t(lang, 'back')}
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="rounded-2xl border border-[#e25b4b]/50 bg-[#2b1a1b] p-3">
              <div className="small-ui font-bold text-[#ff9385]">{t(lang, 'beerNightPokornyLabel')}</div>
              <p className="body-ui font-semibold text-white">{line}</p>
            </div>

            {/* Balance bar */}
            <div className="flex flex-col gap-1">
              <div className="flex justify-between small-ui text-[#c2cdd8]">
                <span>{t(lang, 'beerNightBalance')}</span>
                <span className={centered ? 'text-[#2cb5a0] font-bold' : 'text-[#f5a623] font-bold'}>
                  {centered ? t(lang, 'beerNightSteady') : t(lang, 'beerNightWobble')}
                </span>
              </div>
              <div className="relative h-6 w-full overflow-hidden rounded-full bg-white/10 border border-white/15">
                <div
                  className="absolute inset-y-0 bg-[#2cb5a0]/35 border-x border-[#2cb5a0]/70"
                  style={{ left: '29%', width: '42%' }}
                />
                <div
                  className={`absolute top-1 bottom-1 w-4 -ml-2 rounded-full transition-transform duration-75 ${centered ? 'bg-[#56f0d0]' : 'bg-[#f5a623]'}`}
                  style={{ left: `${balPct}%` }}
                />
              </div>
            </div>

            {/* Stamina & Pokorný frustration bars */}
            <div className="grid grid-cols-2 gap-3 small-ui tabular-nums">
              <div>
                <div className="flex justify-between mb-1">
                  <span>{t(lang, 'beerNightBuzz')}</span>
                  <span>{Math.round(st.buzz)}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full bg-[#f5a623]" style={{ width: `${st.buzz}%` }} />
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span>{t(lang, 'beerNightAggro')}</span>
                  <span>{Math.round(st.pokornyAggro)}%</span>
                </div>
                <div className="h-2.5 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full bg-[#e25b4b]" style={{ width: `${st.pokornyAggro}%` }} />
                </div>
              </div>
            </div>

            {/* Touch & desktop controls */}
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSt((c) => steerBalance(c, -1))}
                className="touch-btn rounded-xl border border-white/20 bg-white/8 font-bold body-ui"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>{t(lang, 'raceLeft')} (A)</span>
              </button>
              <button
                type="button"
                onClick={() => setSt((c) => steerBalance(c, 1))}
                className="touch-btn rounded-xl border border-white/20 bg-white/8 font-bold body-ui"
              >
                <span>{t(lang, 'raceRight')} (D)</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!st.beerOfferActive}
                onClick={() => {
                  soundEngine.playClick();
                  setSt((c) => refuseBeer(c));
                }}
                className={`touch-btn rounded-xl font-extrabold body-ui px-4 ${
                  st.beerOfferActive
                    ? 'bg-[#2cb5a0] text-[#0d1419]'
                    : 'bg-white/10 text-[#8f9da9] cursor-not-allowed'
                }`}
              >
                <Hand className="w-5 h-5" />
                <span>
                  {st.beerOfferActive
                    ? `${t(lang, 'beerNightRefuse')} (${st.offerTimer.toFixed(1)} s)`
                    : t(lang, 'beerNightWait')}
                </span>
              </button>
              <button
                type="button"
                disabled={st.waterCharges <= 0}
                onClick={() => {
                  soundEngine.playCrystal();
                  setSt((c) => drinkWater(c));
                }}
                className="touch-btn rounded-xl border border-[#7cd4ff]/60 bg-[#1b2c38] px-4 font-bold text-[#9be2ff] body-ui disabled:opacity-40"
              >
                <Droplets className="w-5 h-5" />
                <span>{t(lang, 'beerNightWater')} ({st.waterCharges})</span>
              </button>
            </div>
            <p className="small-ui text-center text-[#9fb0c0]">{t(lang, 'beerNightHint')}</p>
          </>
        )}
      </div>
    </div>
  );
}
