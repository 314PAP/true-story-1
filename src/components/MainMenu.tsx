import {
  Play,
  Trophy,
  HelpCircle,
  Settings,
  Compass,
  Caravan,
  ExternalLink,
  Globe,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { t } from '../game/i18n';
import { triggerManualUpdateCheck } from './UpdateBanner';
import { APP_VERSION, FB_PAGE_URL, MORE_GAMES_URL, type ChallengeInfo, type Lang, type SaveData } from '../game/types';
import { getTodayKey } from '../game/levels';

interface MainMenuProps {
  lang: Lang;
  save: SaveData;
  challenge: ChallengeInfo | null;
  onPlay: () => void;
  onOpenCaravan: () => void;
  onOpenLeaderboard: () => void;
  onOpenHowTo: () => void;
  onOpenSettings: () => void;
  onToggleLang: () => void;
}

export function MainMenu({
  lang,
  save,
  challenge,
  onPlay,
  onOpenCaravan,
  onOpenLeaderboard,
  onOpenHowTo,
  onOpenSettings,
  onToggleLang,
}: MainMenuProps) {
  const hasCrystal = save.crystalFoundDate === getTodayKey();
  const [updStatus, setUpdStatus] = useState<'idle' | 'checking' | 'latest' | 'updating'>('idle');

  const handleCheckUpdate = async () => {
    setUpdStatus('checking');
    const res = await triggerManualUpdateCheck();
    if (res === 'updating') {
      setUpdStatus('updating');
    } else {
      setUpdStatus('latest');
      window.setTimeout(() => setUpdStatus('idle'), 3200);
    }
  };

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col justify-between p-[clamp(12px,2.8vmin,28px)]"
      style={{
        background:
          'linear-gradient(180deg, rgba(16,20,25,0.68) 0%, rgba(16,20,25,0.38) 42%, rgba(16,20,25,0.88) 100%)',
      }}
    >
      {/* Top strip: brand lockup + language switch */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <svg
            viewBox="0 0 64 64"
            className="w-[clamp(44px,8vmin,64px)] h-[clamp(44px,8vmin,64px)] shrink-0"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="60" height="60" rx="14" fill="#1e2731" stroke="#f5a623" strokeWidth="3" />
            <path
              d="M14 20 H50 V26 H42 V43 C42 46 44 47 46 47 L49 46 V52 C47 53 44 54 42 54 C36 54 33 50 33 44 V26 H25 V41 C25 48 22 52 18 54 L14 51 C17 48 18 45 18 40 V26 H14 Z"
              fill="#f5a623"
            />
            <rect x="34" y="10" width="16" height="5" rx="2" fill="#2cb5a0" />
          </svg>
          <div>
            <h1 className="title-display text-[#f4f6f8]">{t(lang, 'gameTitle')}</h1>
            <div className="small-ui text-[#c8d3de] tabular-nums">
              {t(lang, 'gameSubtitle')} · {save.coins} {t(lang, 'coins')}
              {save.dailyStreak > 0 ? ` · ${t(lang, 'streak')}: ${save.dailyStreak}` : ''}
              {hasCrystal ? ` · ${t(lang, 'luckActive')}` : ''}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label={t(lang, 'language')}
          className="touch-btn rounded-xl border border-white/20 bg-[#1a222b]/90 px-3 font-bold text-[#f4f6f8] small-ui hover:border-[#f5a623] shrink-0"
        >
          <Globe className="w-5 h-5 text-[#f5a623]" />
          <span>{lang === 'cs' ? 'CZ / EN' : 'EN / CZ'}</span>
        </button>
      </div>

      {/* Optional friend challenge banner */}
      {challenge && (
        <div className="mx-auto flex items-center gap-2 rounded-xl border border-[#f5a623]/70 bg-[#1b242e]/95 px-4 py-2 text-[#f4f6f8] small-ui">
          <Sparkles className="w-4 h-4 text-[#f5a623] shrink-0" />
          <span>
            {t(lang, 'challengeBanner')}{' '}
            <strong className="tabular-nums text-[#f5a623]">{challenge.targetScore}</strong>{' '}
            {t(lang, 'fromPlayer')} <strong>{challenge.challengerName}</strong>
          </span>
        </div>
      )}

      {/* Center-bottom clear card navigation */}
      <div className="flex flex-col gap-[clamp(10px,2vmin,18px)]">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-[clamp(8px,1.8vmin,14px)] max-w-[980px] w-full mx-auto">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="touch-btn col-span-2 sm:col-span-1 flex-col items-start justify-center rounded-2xl border-2 border-[#f5a623] bg-[#f5a623] p-[clamp(12px,2.2vmin,18px)] text-left text-[#11161c] shadow-xl hover:bg-[#ffba47]"
          >
            <div className="flex items-center gap-2">
              <Play className="w-6 h-6 fill-current" />
              <span className="heading-ui">{t(lang, 'menuPlay')}</span>
            </div>
            <span className="small-ui opacity-85">
              {save.towerCompleted ? t(lang, 'towerCompletedBadge') : `${t(lang, 'floorLabel')} ${save.towerProgressFloor}/16 · ${t(lang, 'menuPlayDesc')}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCaravan}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(12px,2.2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#2cb5a0]"
          >
            <div className="flex items-center gap-2">
              <Caravan className="w-6 h-6 text-[#2cb5a0]" />
              <span className="body-ui font-bold">{t(lang, 'menuCaravan')}</span>
            </div>
            <span className="small-ui text-[#b7c2ce]">{t(lang, 'menuCaravanDesc')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(12px,2.2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#f5a623]"
          >
            <div className="flex items-center gap-2">
              <Trophy className="w-6 h-6 text-[#f5a623]" />
              <span className="body-ui font-bold">{t(lang, 'menuLeaderboard')}</span>
            </div>
            <span className="small-ui text-[#b7c2ce]">{t(lang, 'menuLeaderboardDesc')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHowTo}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(12px,2.2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#7cd4ff]"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-6 h-6 text-[#7cd4ff]" />
              <span className="body-ui font-bold">{t(lang, 'menuHowTo')}</span>
            </div>
            <span className="small-ui text-[#b7c2ce]">{t(lang, 'menuHowToDesc')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(12px,2.2vmin,18px)] text-left text-[#f4f6f8] hover:border-white/50"
          >
            <div className="flex items-center gap-2">
              <Settings className="w-6 h-6 text-[#d0d8e2]" />
              <span className="body-ui font-bold">{t(lang, 'menuSettings')}</span>
            </div>
            <span className="small-ui text-[#b7c2ce]">{t(lang, 'menuSettingsDesc')}</span>
          </button>

          <a
            href={MORE_GAMES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-btn col-span-2 sm:col-span-1 flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(10px,2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#2cb5a0]"
          >
            <div className="flex items-center gap-2">
              <Compass className="w-6 h-6 text-[#2cb5a0]" />
              <span className="body-ui font-bold">{t(lang, 'menuMoreGames')}</span>
            </div>
            <span className="small-ui text-[#b7c2ce]">{t(lang, 'menuMoreGamesDesc')}</span>
          </a>
        </div>

        {/* Bottom signature bar: PIPAP : DEV, More free games, Version, Controls hint */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-2">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={FB_PAGE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-btn pipap-dev-link rounded-xl px-4 py-2 small-ui whitespace-nowrap"
            >
              <span>{t(lang, 'linkPipapDev')}</span>
              <ExternalLink className="w-4 h-4" />
            </a>
            <a
              href={MORE_GAMES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="touch-btn rounded-xl border border-white/25 bg-[#1b242e]/95 px-3 py-2 font-semibold text-[#f4f6f8] small-ui whitespace-nowrap hover:border-[#2cb5a0]"
            >
              <span>{t(lang, 'linkMoreGamesFree')}</span>
            </a>
          </div>
          <div className="flex flex-wrap items-center gap-2 small-ui text-[#b7c2ce]">
            <span className="hidden md:inline">{t(lang, 'controlHint')}</span>
            <span className="tabular-nums font-semibold text-[#d7e2ec]">
              {t(lang, 'versionLabel')} {APP_VERSION}
            </span>
            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={updStatus === 'checking'}
              aria-label={t(lang, 'checkUpdate')}
              className="touch-btn rounded-xl border border-white/20 bg-[#1b242e]/95 px-3 py-1.5 font-semibold text-[#f5a623] small-ui whitespace-nowrap hover:border-[#f5a623]"
            >
              <RefreshCw className="w-4 h-4" />
              <span>
                {updStatus === 'checking'
                  ? t(lang, 'checkingUpdate')
                  : updStatus === 'latest'
                    ? t(lang, 'upToDate')
                    : updStatus === 'updating'
                      ? t(lang, 'updateAvailable')
                      : t(lang, 'checkUpdate')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
