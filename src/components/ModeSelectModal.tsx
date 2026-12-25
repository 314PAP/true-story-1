import { useState } from 'react';
import { ArrowLeft, Beer, Building2, Calendar, Check, Gift, Lock, Play, Timer, Users, Footprints } from 'lucide-react';
import { SIDE_APARTMENT_LEVELS, buildDailyLevel, getTodayKey } from '../game/levels';
import { buildTowerFloorLevel, getAllTowerFloors, TOWER_FLOOR_COUNT } from '../game/towerFloors';
import { t, type DictKey } from '../game/i18n';
import type { GameMode, Lang, LevelDef, SaveData } from '../game/types';

export type ModeSelectTab = 'campaign' | 'floors' | 'special';

interface ModeSelectModalProps {
  lang: Lang;
  save: SaveData;
  tab?: ModeSelectTab;
  onChangeTab?: (tab: ModeSelectTab) => void;
  onBack: () => void;
  onStartJob: (level: LevelDef, mode: GameMode) => void;
  onStartRace: (mode: 'kacaky' | 'kacaky2p' | 'stairs') => void;
  onStartBeerNight: () => void;
  onClaimDaily: () => void;
}

export function ModeSelectModal({
  lang,
  save,
  tab: controlledTab,
  onChangeTab,
  onBack,
  onStartJob,
  onStartRace,
  onStartBeerNight,
  onClaimDaily,
}: ModeSelectModalProps) {
  const [localTab, setLocalTab] = useState<ModeSelectTab>('campaign');
  const tab = controlledTab ?? localTab;
  const setTab = (next: ModeSelectTab) => {
    setLocalTab(next);
    onChangeTab?.(next);
  };
  const today = getTodayKey();
  const dailyLevel = buildDailyLevel(today);
  const dailyClaimed = save.lastDailyClaim === today;
  const towerFloors = getAllTowerFloors();

  const diffLabel = (d: LevelDef['difficulty']): string =>
    d === 'easy' ? t(lang, 'difficultyEasy') : d === 'hard' ? t(lang, 'difficultyHard') : t(lang, 'difficultyNormal');

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#12171d]/94 px-[clamp(10px,2.5vw,26px)] py-[clamp(10px,2.2vh,24px)] text-[#f4f6f8]">
      <div className="menu-shell flex items-center justify-between gap-[clamp(8px,2vw,16px)] pb-[clamp(8px,1.4vh,14px)] border-b border-white/15">
        <button
          type="button"
          onClick={onBack}
          className="touch-btn rounded-xl border border-white/20 bg-white/5 px-[clamp(10px,1.5vw,16px)] font-semibold body-ui hover:border-[#f5a623]"
        >
          <ArrowLeft className="w-5 h-5" />
          <span>{t(lang, 'back')}</span>
        </button>
        <h2 className="heading-ui text-center truncate">{t(lang, 'modesTitle')}</h2>
        <div className="small-ui tabular-nums text-[#f5a623] font-bold shrink-0">
          {save.coins} {t(lang, 'coins')}
        </div>
      </div>

      {/* Tabs */}
      <div className="menu-shell my-[clamp(8px,1.4vh,14px)] flex gap-[clamp(6px,1.2vw,12px)]">
        <button
          type="button"
          onClick={() => setTab('campaign')}
          className={`touch-btn flex-1 rounded-xl font-bold small-ui border ${
            tab === 'campaign' ? 'border-[#f5a623] bg-[#f5a623] text-[#11161c]' : 'border-white/15 bg-white/5 text-[#d7e0ea]'
          }`}
        >
          {t(lang, 'tabCampaign')}
        </button>
        <button
          type="button"
          onClick={() => setTab('floors')}
          className={`touch-btn flex-1 rounded-xl font-bold small-ui border ${
            tab === 'floors' ? 'border-[#f5a623] bg-[#f5a623] text-[#11161c]' : 'border-white/15 bg-white/5 text-[#d7e0ea]'
          }`}
        >
          <Building2 className="w-4 h-4" />
          <span>{t(lang, 'tabFloors')}</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('special')}
          className={`touch-btn flex-1 rounded-xl font-bold small-ui border ${
            tab === 'special' ? 'border-[#2cb5a0] bg-[#2cb5a0] text-[#0f1419]' : 'border-white/15 bg-white/5 text-[#d7e0ea]'
          }`}
        >
          {t(lang, 'tabSpecial')}
        </button>
      </div>

      <div className="menu-shell modal-scroll flex-1 pr-1">
        {tab === 'campaign' ? (
          <div className="flex flex-col gap-4 pb-4">
            {/* Main tower progression contract (floor 1 -> 16) */}
            <div className="rounded-2xl border-2 border-[#f5a623] bg-[#212832] p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="heading-ui text-[#f5a623]">{t(lang, 'towerMainTitle')}</h3>
                  <p className="small-ui text-[#c2cdd8]">{t(lang, 'floorsHint')}</p>
                </div>
                <span className="rounded-lg border border-white/20 bg-[#151c23] px-3 py-1 small-ui font-bold tabular-nums text-[#2cb5a0]">
                  {save.towerCompleted ? t(lang, 'towerCompletedBadge') : `${t(lang, 'floorLabel')} ${save.towerProgressFloor}/${TOWER_FLOOR_COUNT}`}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full bg-[#2cb5a0] origin-left transition-transform duration-200"
                  style={{ width: '100%', transform: `scaleX(${Math.max(0.06, (save.towerCompleted ? TOWER_FLOOR_COUNT : save.towerProgressFloor) / TOWER_FLOOR_COUNT)})` }}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onStartJob(buildTowerFloorLevel(save.towerCompleted ? TOWER_FLOOR_COUNT : save.towerProgressFloor), 'job')}
                  className="touch-btn flex-1 rounded-xl bg-[#f5a623] px-4 font-extrabold text-[#11161c] body-ui"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>{t(lang, 'towerContinueBtn')} {save.towerCompleted ? TOWER_FLOOR_COUNT : save.towerProgressFloor}/16</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTab('floors')}
                  className="touch-btn rounded-xl border border-white/25 bg-white/5 px-3 small-ui font-bold"
                >
                  <Building2 className="w-4 h-4 text-[#2cb5a0]" />
                  <span>{t(lang, 'tabFloors')}</span>
                </button>
              </div>
            </div>

            {/* Side apartment jobs usable anytime between floors */}
            <div>
              <h3 className="body-ui font-bold text-[#f4f6f8]">{t(lang, 'sideJobsTitle')}</h3>
              <p className="small-ui text-[#9fb0c0] mb-2">{t(lang, 'sideJobsHint')}</p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {SIDE_APARTMENT_LEVELS.map((lvl) => {
                  const best = save.bestScores[lvl.id] ?? 0;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => onStartJob(lvl, 'job')}
                      className="touch-btn flex-col items-start justify-between rounded-2xl border border-white/20 bg-[#1d252f] p-4 text-left hover:border-[#2cb5a0]"
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="heading-ui">{t(lang, lvl.titleKey as DictKey)}</span>
                        <Play className="w-5 h-5 shrink-0 text-[#2cb5a0]" />
                      </div>
                      <p className="small-ui text-[#c2cdd8]">{t(lang, lvl.descKey as DictKey)}</p>
                      <div className="mt-2 flex flex-wrap gap-3 small-ui text-[#d8e1ea] tabular-nums">
                        <span>{diffLabel(lvl.difficulty)}</span>
                        <span>·</span>
                        <span>{lvl.targetAreaM2} m²</span>
                        <span>·</span>
                        <span className="text-[#f5a623]">+{lvl.rewardCoins} {t(lang, 'coins')}</span>
                        {best > 0 && (
                          <>
                            <span>·</span>
                            <span className="text-[#2cb5a0]">{t(lang, 'best')}: {best}</span>
                          </>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        ) : tab === 'floors' ? (
          <div className="flex flex-col gap-3 pb-4">
            <p className="small-ui text-[#c2cdd8]">{t(lang, 'floorsHint')}</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {towerFloors.map((fl) => {
                const best = save.bestScores[fl.id] ?? 0;
                const floorNum = fl.towerFloor ?? 1;
                const unlocked = save.towerCompleted || floorNum <= save.towerProgressFloor;
                const isCurrent = !save.towerCompleted && floorNum === save.towerProgressFloor;
                return (
                  <button
                    key={fl.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onStartJob(fl, 'job')}
                    className={`touch-btn flex-col items-start justify-between rounded-2xl border p-3 text-left ${
                      !unlocked
                        ? 'border-white/10 bg-white/5 opacity-50 cursor-not-allowed'
                        : fl.isBoss
                          ? 'border-[#e25b4b] bg-[#2c191a] hover:bg-[#3a2022]'
                          : isCurrent
                            ? 'border-[#f5a623] bg-[#282419] hover:bg-[#352f20]'
                            : best > 0
                              ? 'border-[#2cb5a0]/70 bg-[#1a2929] hover:bg-[#223535]'
                              : 'border-white/20 bg-[#1d252f] hover:border-[#f5a623]'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="body-ui font-extrabold">
                        {t(lang, 'floorLabel')} {floorNum}
                      </span>
                      {!unlocked ? (
                        <Lock className="w-4 h-4 text-[#9aa8b6]" />
                      ) : fl.isBoss ? (
                        <span className="small-ui text-[#ff8d7f] font-bold">{t(lang, 'bossTag')}</span>
                      ) : best > 0 ? (
                        <Check className="w-4 h-4 text-[#2cb5a0]" />
                      ) : (
                        <Play className="w-4 h-4 text-[#f5a623]" />
                      )}
                    </div>
                    <div className="small-ui text-[#b8c6d4] tabular-nums">
                      {fl.isBoss
                        ? t(lang, 'bossTag')
                        : floorNum <= 5
                          ? t(lang, 'floorCalmShift')
                          : floorNum <= 11
                            ? t(lang, 'floorMoreCalls')
                            : t(lang, 'floorPokornyPressure')}{' '}
                      · +{fl.rewardCoins} {t(lang, 'coins')}
                    </div>
                    {best > 0 && <div className="small-ui text-[#2cb5a0] tabular-nums">{t(lang, 'best')}: {best}</div>}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pb-4">
            {/* Daily contract */}
            <div className="flex flex-col justify-between gap-3 rounded-2xl border border-[#f5a623]/70 bg-[#222931] p-4">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-[#f5a623]" />
                  <h3 className="heading-ui">{t(lang, 'dailyJob')}</h3>
                </div>
                <p className="mt-1 small-ui text-[#c2cdd8]">{t(lang, 'lvlDailyDesc')}</p>
                <div className="mt-1 small-ui tabular-nums text-[#f5a623]">
                  {today} · {dailyLevel.targetAreaM2} m² · {t(lang, 'streak')}: {save.dailyStreak}
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onStartJob(dailyLevel, 'daily')}
                  className="touch-btn flex-1 rounded-xl bg-[#f5a623] px-4 font-bold text-[#101419] body-ui"
                >
                  <Play className="w-5 h-5 fill-current" />
                  <span>{t(lang, 'menuPlay')}</span>
                </button>
                <button
                  type="button"
                  disabled={dailyClaimed}
                  onClick={onClaimDaily}
                  className={`touch-btn rounded-xl border px-3 font-semibold small-ui ${
                    dailyClaimed
                      ? 'border-white/15 bg-white/5 text-[#8d9aa8]'
                      : 'border-[#2cb5a0] bg-[#2cb5a0]/20 text-[#2cb5a0]'
                  }`}
                >
                  <Gift className="w-5 h-5" />
                  <span>{dailyClaimed ? t(lang, 'dailyClaimed') : `${t(lang, 'dailyClaim')} +60`}</span>
                </button>
              </div>
            </div>

            {/* Kačáky 1P */}
            <button
              type="button"
              onClick={() => onStartRace('kacaky')}
              className="touch-btn flex-col items-start justify-center rounded-2xl border border-[#2cb5a0]/60 bg-[#1c282b] p-4 text-left hover:bg-[#223438]"
            >
              <div className="flex items-center gap-2">
                <Timer className="w-5 h-5 text-[#2cb5a0]" />
                <span className="heading-ui">{t(lang, 'kacakyTitle')}</span>
              </div>
              <span className="small-ui text-[#c2cdd8]">{t(lang, 'kacakyDesc')}</span>
            </button>

            {/* Kačáky 2P */}
            <button
              type="button"
              onClick={() => onStartRace('kacaky2p')}
              className="touch-btn flex-col items-start justify-center rounded-2xl border border-[#7cd4ff]/60 bg-[#1c2530] p-4 text-left hover:bg-[#233140]"
            >
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-[#7cd4ff]" />
                <span className="heading-ui">{t(lang, 'kacaky2pTitle')}</span>
              </div>
              <span className="small-ui text-[#c2cdd8]">{t(lang, 'kacaky2pDesc')}</span>
            </button>

            {/* Stairs time trial */}
            <button
              type="button"
              onClick={() => onStartRace('stairs')}
              className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/25 bg-[#1f252d] p-4 text-left hover:border-[#f5a623]"
            >
              <div className="flex items-center gap-2">
                <Footprints className="w-5 h-5 text-[#f5a623]" />
                <span className="heading-ui">{t(lang, 'stairsTitle')}</span>
              </div>
              <span className="small-ui text-[#c2cdd8]">{t(lang, 'stairsDesc')}</span>
            </button>

            {/* Beer Night vs Pokorný */}
            <button
              type="button"
              onClick={onStartBeerNight}
              className="touch-btn flex-col items-start justify-center rounded-2xl border border-[#e25b4b]/70 bg-[#2b1b1c] p-4 text-left hover:bg-[#382224]"
            >
              <div className="flex items-center gap-2">
                <Beer className="w-5 h-5 text-[#f5a623]" />
                <span className="heading-ui">{t(lang, 'beerNightTitle')}</span>
              </div>
              <span className="small-ui text-[#c2cdd8]">{t(lang, 'beerNightDesc')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
