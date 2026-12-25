import {
  Play,
  Trophy,
  HelpCircle,
  Settings,
  Caravan,
  ExternalLink,
  Globe,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';
import { t } from '../game/i18n';
import { triggerManualUpdateCheck } from './UpdateBanner';
import { APP_VERSION, FB_PAGE_URL, type ChallengeInfo, type Lang, type SaveData } from '../game/types';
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
      className="absolute inset-0 z-20 flex flex-col justify-between overflow-hidden px-[clamp(10px,2.5vw,28px)] py-[clamp(10px,2.2vh,26px)]"
      style={{
        background:
          'linear-gradient(180deg, rgba(16,20,25,0.72) 0%, rgba(16,20,25,0.34) 40%, rgba(16,20,25,0.9) 100%)',
      }}
    >
      {/* Top strip: brand lockup + language switch */}
      <div className="menu-shell flex items-center justify-between gap-[clamp(8px,2vw,16px)]">
        <div className="flex min-w-0 items-center gap-[clamp(8px,1.8vw,16px)]">
          <svg
            viewBox="0 0 64 64"
            className="h-[clamp(38px,7vmin,62px)] w-[clamp(38px,7vmin,62px)] shrink-0"
            aria-hidden="true"
          >
            <rect x="2" y="2" width="60" height="60" rx="14" fill="#1e2731" stroke="#f5a623" strokeWidth="3" />
            <path
              d="M14 20 H50 V26 H42 V43 C42 46 44 47 46 47 L49 46 V52 C47 53 44 54 42 54 C36 54 33 50 33 44 V26 H25 V41 C25 48 22 52 18 54 L14 51 C17 48 18 45 18 40 V26 H14 Z"
              fill="#f5a623"
            />
            <rect x="34" y="10" width="16" height="5" rx="2" fill="#2cb5a0" />
          </svg>
          <div className="min-w-0">
            <h1 className="title-display text-[#f4f6f8]">{t(lang, 'gameTitle')}</h1>
            <div className="small-ui text-[#c8d3de] tabular-nums">
              <span className="menu-subtitle-extra">{t(lang, 'gameSubtitle')} · </span>
              <span>{save.coins} {t(lang, 'coins')}</span>
              {save.dailyStreak > 0 ? ` · ${t(lang, 'streak')}: ${save.dailyStreak}` : ''}
              {hasCrystal ? ` · ${t(lang, 'luckActive')}` : ''}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleLang}
          aria-label={t(lang, 'language')}
          className="touch-btn shrink-0 rounded-xl border border-white/20 bg-[#1a222b]/90 px-[clamp(10px,1.5vw,16px)] font-bold text-[#f4f6f8] small-ui hover:border-[#f5a623]"
        >
          <Globe className="w-5 h-5 text-[#f5a623]" />
          <span>{lang === 'cs' ? 'CZ / EN' : 'EN / CZ'}</span>
        </button>
      </div>

      {/* Optional friend challenge banner */}
      {challenge && (
        <div className="menu-shell flex items-center justify-center gap-2 rounded-xl border border-[#f5a623]/70 bg-[#1b242e]/95 px-[clamp(10px,2vw,18px)] py-[clamp(6px,1vh,10px)] text-[#f4f6f8] small-ui">
          <Sparkles className="w-4 h-4 text-[#f5a623] shrink-0" />
          <span className="truncate">
            {t(lang, 'challengeBanner')}{' '}
            <strong className="tabular-nums text-[#f5a623]">{challenge.targetScore}</strong>{' '}
            {t(lang, 'fromPlayer')} <strong>{challenge.challengerName}</strong>
          </span>
        </div>
      )}

      {/* Fluid card navigation + signature footer */}
      <div className="menu-shell flex flex-col gap-[clamp(8px,1.8vh,16px)]">
        <div className="menu-grid w-full">
          <button
            type="button"
            data-start="true"
            onClick={onPlay}
            className="touch-btn menu-hero flex-col items-start justify-center rounded-2xl border-2 border-[#f5a623] bg-[#f5a623] p-[clamp(10px,2vmin,18px)] text-left text-[#11161c] shadow-xl hover:bg-[#ffba47]"
          >
            <div className="flex items-center gap-2">
              <Play className="w-[clamp(18px,3vmin,24px)] h-[clamp(18px,3vmin,24px)] shrink-0 fill-current" />
              <span className="heading-ui">{t(lang, 'menuPlay')}</span>
            </div>
            <span className="menu-card-desc small-ui opacity-85">
              {save.towerCompleted ? t(lang, 'towerCompletedBadge') : `${t(lang, 'floorLabel')} ${save.towerProgressFloor}/16 · ${t(lang, 'menuPlayDesc')}`}
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenCaravan}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(10px,2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#2cb5a0]"
          >
            <div className="flex items-center gap-2">
              <Caravan className="w-[clamp(18px,3vmin,24px)] h-[clamp(18px,3vmin,24px)] shrink-0 text-[#2cb5a0]" />
              <span className="body-ui font-bold">{t(lang, 'menuCaravan')}</span>
            </div>
            <span className="menu-card-desc small-ui text-[#b7c2ce]">{t(lang, 'menuCaravanDesc')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(10px,2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#f5a623]"
          >
            <div className="flex items-center gap-2">
              <Trophy className="w-[clamp(18px,3vmin,24px)] h-[clamp(18px,3vmin,24px)] shrink-0 text-[#f5a623]" />
              <span className="body-ui font-bold">{t(lang, 'menuLeaderboard')}</span>
            </div>
            <span className="menu-card-desc small-ui text-[#b7c2ce]">{t(lang, 'menuLeaderboardDesc')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenHowTo}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(10px,2vmin,18px)] text-left text-[#f4f6f8] hover:border-[#7cd4ff]"
          >
            <div className="flex items-center gap-2">
              <HelpCircle className="w-[clamp(18px,3vmin,24px)] h-[clamp(18px,3vmin,24px)] shrink-0 text-[#7cd4ff]" />
              <span className="body-ui font-bold">{t(lang, 'menuHowTo')}</span>
            </div>
            <span className="menu-card-desc small-ui text-[#b7c2ce]">{t(lang, 'menuHowToDesc')}</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="touch-btn flex-col items-start justify-center rounded-2xl border border-white/18 bg-[#1b242e]/92 p-[clamp(10px,2vmin,18px)] text-left text-[#f4f6f8] hover:border-white/50"
          >
            <div className="flex items-center gap-2">
              <Settings className="w-[clamp(18px,3vmin,24px)] h-[clamp(18px,3vmin,24px)] shrink-0 text-[#d0d8e2]" />
              <span className="body-ui font-bold">{t(lang, 'menuSettings')}</span>
            </div>
            <span className="menu-card-desc small-ui text-[#b7c2ce]">{t(lang, 'menuSettingsDesc')}</span>
          </button>
        </div>

        {/* Bottom signature bar: single PIPAP : DEV link, version, update check */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-[clamp(6px,1.2vh,10px)]">
          <a
            href={FB_PAGE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-btn pipap-dev-link rounded-xl px-[clamp(12px,1.8vw,18px)] py-1.5 small-ui whitespace-nowrap"
          >
            <span>{t(lang, 'linkPipapDev')}</span>
            <ExternalLink className="w-4 h-4 shrink-0" />
          </a>

          <div className="flex flex-wrap items-center gap-[clamp(6px,1.4vw,12px)] small-ui text-[#b7c2ce]">
            <span className="hidden lg:inline">{t(lang, 'controlHint')}</span>
            <span className="tabular-nums font-semibold text-[#d7e2ec]">
              {t(lang, 'versionLabel')} {APP_VERSION}
            </span>
            <button
              type="button"
              onClick={handleCheckUpdate}
              disabled={updStatus === 'checking'}
              aria-label={t(lang, 'checkUpdate')}
              className="touch-btn rounded-xl border border-white/20 bg-[#1b242e]/95 px-[clamp(10px,1.6vw,14px)] py-1.5 font-semibold text-[#f5a623] small-ui whitespace-nowrap hover:border-[#f5a623]"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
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
