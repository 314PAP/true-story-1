import { ArrowLeft, Award, Sparkles, Wrench } from 'lucide-react';
import { UPGRADES, getTodayKey } from '../game/levels';
import { getUpgradeCost } from '../game/rules';
import { t, type DictKey } from '../game/i18n';
import type { BadgeId, Lang, SaveData, UpgradeId } from '../game/types';

interface CaravanPanelProps {
  lang: Lang;
  save: SaveData;
  onBack: () => void;
  onFindCrystal: () => void;
  onBuyUpgrade: (id: UpgradeId) => void;
}

const UPGRADE_KEY: Record<UpgradeId, DictKey> = {
  kachna: 'upgKachna',
  knife: 'upgKnife',
  listerka: 'upgListerka',
  kacakyWheels: 'upgKacaky',
};

const BADGE_KEY: Record<BadgeId, DictKey> = {
  clean_seam: 'badgeCleanSeam',
  zero_waste: 'badgeZeroWaste',
  speed_runner: 'badgeSpeed',
  crystal_finder: 'badgeCrystal',
  beat_pokorny: 'badgePokorny',
  streak_3: 'badgeStreak3',
  kacaky_pro: 'badgeKacaky',
};

export function CaravanPanel({ lang, save, onBack, onFindCrystal, onBuyUpgrade }: CaravanPanelProps) {
  const crystalFound = save.crystalFoundDate === getTodayKey();

  return (
    <div className="pointer-events-none absolute inset-0 z-30 flex flex-col justify-between px-[clamp(10px,2.4vw,24px)] py-[clamp(10px,2vh,22px)] text-[#f4f6f8]">
      {/* Top bar */}
      <div className="menu-shell pointer-events-auto flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="touch-btn rounded-xl border border-white/25 bg-[#171f28]/92 px-3 font-bold body-ui"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{t(lang, 'back')}</span>
        </button>
        <div className="rounded-xl border border-white/20 bg-[#171f28]/92 px-4 py-2 small-ui tabular-nums font-bold text-[#f5a623]">
          {save.coins} {t(lang, 'coins')}
        </div>
      </div>

      {/* Bottom drawer over the live 3D caravan yard */}
      <div className="pointer-events-auto mx-auto w-[min(96%,62rem)] max-h-[62%] modal-scroll rounded-2xl border border-white/20 bg-[#171f28]/94 p-[clamp(10px,2vmin,20px)] shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/15">
          <div>
            <h2 className="heading-ui">{t(lang, 'caravanTitle')}</h2>
            <p className="small-ui text-[#c2cdd8]">{t(lang, 'caravanDesc')}</p>
          </div>
          <button
            type="button"
            disabled={crystalFound}
            onClick={onFindCrystal}
            className={`touch-btn rounded-xl px-4 font-bold small-ui border ${
              crystalFound
                ? 'border-[#7cd4ff]/50 bg-[#7cd4ff]/15 text-[#7cd4ff]'
                : 'border-[#7cd4ff] bg-[#7cd4ff] text-[#0d151c]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            <span>{crystalFound ? t(lang, 'crystalFoundBtn') : t(lang, 'crystalSearch')}</span>
          </button>
        </div>

        {/* Upgrades */}
        <h3 className="mt-3 mb-2 flex items-center gap-2 body-ui font-bold text-[#f5a623]">
          <Wrench className="w-4 h-4" />
          <span>{t(lang, 'upgradesTitle')}</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {UPGRADES.map((u) => {
            const lvl = save.upgrades[u.id] ?? 0;
            const cost = getUpgradeCost(u.id, lvl);
            const maxed = lvl >= u.maxLevel;
            const canAfford = !maxed && save.coins >= cost;
            return (
              <div
                key={u.id}
                className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#212b36] p-3"
              >
                <div>
                  <div className="body-ui font-bold">{t(lang, UPGRADE_KEY[u.id])}</div>
                  <div className="small-ui text-[#b7c2ce] tabular-nums">
                    Lv {lvl}/{u.maxLevel}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onBuyUpgrade(u.id)}
                  className={`touch-btn rounded-xl px-3 font-bold small-ui ${
                    maxed
                      ? 'bg-white/10 text-[#9aa6b2]'
                      : canAfford
                        ? 'bg-[#f5a623] text-[#11161c]'
                        : 'bg-white/10 text-[#9aa6b2] opacity-60'
                  }`}
                >
                  {maxed ? t(lang, 'maxed') : `${cost} ${t(lang, 'coins')}`}
                </button>
              </div>
            );
          })}
        </div>

        {/* Badges */}
        <h3 className="mt-3 mb-2 flex items-center gap-2 body-ui font-bold text-[#2cb5a0]">
          <Award className="w-4 h-4" />
          <span>{t(lang, 'badgesTitle')}</span>
        </h3>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(BADGE_KEY) as BadgeId[]).map((b) => {
            const owned = save.badges.includes(b);
            return (
              <div
                key={b}
                className={`rounded-xl border px-3 py-1.5 small-ui font-semibold ${
                  owned
                    ? 'border-[#2cb5a0] bg-[#2cb5a0]/20 text-[#9bf5e5]'
                    : 'border-white/10 bg-white/5 text-[#8a97a6]'
                }`}
              >
                {t(lang, BADGE_KEY[b])}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
