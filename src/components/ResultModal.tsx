import { useState } from 'react';
import { Share2, RotateCcw, Home, LayoutGrid, Save, Check } from 'lucide-react';
import { submitScore } from '../game/firebase';
import { buildChallengeUrl, isValidPlayerName, sanitizePlayerName } from '../game/rules';
import { t } from '../game/i18n';
import type { JobRunResult, Lang, LeaderboardTab } from '../game/types';

interface ResultModalProps {
  lang: Lang;
  result: JobRunResult;
  initialName: string;
  onNameSaved: (name: string) => void;
  onReplayFinale?: () => void;
  onNextFloor?: () => void;
  onNextLevel?: () => void;
  onSelectModes?: () => void;
  onRestart: () => void;
  onMenu: () => void;
}

export function ResultModal({
  lang,
  result,
  initialName,
  onNameSaved,
  onReplayFinale,
  onNextFloor,
  onNextLevel,
  onSelectModes,
  onRestart,
  onMenu,
}: ResultModalProps) {
  const [name, setName] = useState(initialName || '');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'online' | 'local' | 'invalid'>('idle');
  const [shareNote, setShareNote] = useState('');

  const modeTab: LeaderboardTab =
    result.mode === 'daily'
      ? 'daily'
      : result.mode === 'kacaky' || result.mode === 'kacaky2p'
        ? 'kacaky'
        : result.mode === 'stairs'
          ? 'stairs'
          : 'overall';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValidPlayerName(name)) {
      setSaveStatus('invalid');
      return;
    }
    const clean = sanitizePlayerName(name);
    setSaveStatus('saving');
    onNameSaved(clean);
    const res = await submitScore({
      playerName: clean,
      score: result.score,
      mode: modeTab,
      levelId: result.levelId,
      timeSec: result.timeSec,
      wastePct: result.wastePct,
    });
    setSaveStatus(res.saved === 'firebase' ? 'online' : 'local');
  };

  const handleShare = async () => {
    const shareUrl = buildChallengeUrl(window.location.href.split('?')[0], result.score, name || 'Pipap', modeTab);
    const shareText = `${t(lang, 'gameTitle')} — ${t(lang, 'score')}: ${result.score}! ${t(lang, 'challengeBanner')}:`;
    if (navigator.share) {
      try {
        await navigator.share({ title: t(lang, 'gameTitle'), text: shareText, url: shareUrl });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      setShareNote(t(lang, 'shareCopied'));
    } catch {
      setShareNote(shareUrl);
    }
  };

  const isMidTowerFloor = Boolean(result.towerFloor && result.towerFloor < 16);
  const heading =
    result.winner2P === 1
      ? t(lang, 'resultP1Win')
      : result.winner2P === 2
        ? t(lang, 'resultP2Win')
        : result.winner2P === 0
          ? t(lang, 'resultDraw')
          : isMidTowerFloor
            ? `${t(lang, 'floorLabel')} ${result.towerFloor}/16 — ${t(lang, 'floorDoneTitle')}`
            : result.mode === 'job' || result.mode === 'daily'
              ? t(lang, 'resultVictory')
              : t(lang, 'resultRace');

  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/72 p-[clamp(10px,2.4vmin,20px)] text-[#f4f6f8]">
      <div className="w-[min(94%,34rem)] modal-scroll max-h-[94%] rounded-2xl border border-[#f5a623]/70 bg-[#1a222b] p-[clamp(12px,2.4vmin,22px)] shadow-2xl flex flex-col gap-3">
        <div className="text-center">
          <h2 className="title-display text-[#f5a623]">{heading}</h2>
          {isMidTowerFloor && <p className="mt-1 small-ui text-[#c2cdd8]">{t(lang, 'floorDoneSub')}</p>}
          <div className="mt-1 heading-ui tabular-nums text-[#2cb5a0]">
            {result.score} {t(lang, 'score')}
          </div>
        </div>

        {result.mode === 'kacaky' || result.mode === 'kacaky2p' || result.mode === 'stairs' ? (
          <div className="rounded-xl border border-white/15 bg-[#222d39] p-3 text-center">
            <div className="small-ui text-[#b7c2ce]">{t(lang, 'time')}</div>
            <div className="body-ui font-bold tabular-nums">{result.timeSec.toFixed(1)} s</div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-2 text-center rounded-xl border border-white/15 bg-[#222d39] p-3">
            <div>
              <div className="small-ui text-[#b7c2ce]">{t(lang, 'time')}</div>
              <div className="body-ui font-bold tabular-nums">{result.timeSec.toFixed(1)} s</div>
            </div>
            <div>
              <div className="small-ui text-[#b7c2ce]">{t(lang, 'seam')}</div>
              <div className="body-ui font-bold tabular-nums">{result.seamAccuracy}%</div>
            </div>
            <div>
              <div className="small-ui text-[#b7c2ce]">{t(lang, 'waste')}</div>
              <div className="body-ui font-bold tabular-nums">{result.wastePct}%</div>
            </div>
          </div>
        )}

        {/* Name + save score */}
        <form onSubmit={handleSave} className="flex flex-col gap-2">
          <label htmlFor="player-name-input" className="small-ui font-semibold text-[#d2dce6]">
            {t(lang, 'nameLabel')}
          </label>
          <div className="flex gap-2">
            <input
              id="player-name-input"
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (saveStatus === 'invalid') setSaveStatus('idle');
              }}
              placeholder={t(lang, 'namePlaceholder')}
              className="flex-1 min-h-[48px] rounded-xl border border-white/25 bg-[#11161c] px-3 body-ui text-white outline-none focus:border-[#f5a623]"
            />
            <button
              type="submit"
              disabled={saveStatus === 'saving' || saveStatus === 'online' || saveStatus === 'local'}
              className="touch-btn rounded-xl bg-[#2cb5a0] px-4 font-extrabold text-[#0f1419] small-ui shrink-0"
            >
              {saveStatus === 'online' || saveStatus === 'local' ? <Check className="w-5 h-5" /> : <Save className="w-5 h-5" />}
              <span>{t(lang, 'saveScore')}</span>
            </button>
          </div>
          {saveStatus === 'invalid' && (
            <div className="small-ui text-[#ff8d7f]">{t(lang, 'nameInvalid')}</div>
          )}
          {saveStatus === 'local' && (
            <div className="small-ui text-[#c2cdd8]">{t(lang, 'savedLocalSilent')}</div>
          )}
          {saveStatus === 'online' && (
            <div className="small-ui text-[#2cb5a0] font-semibold">{t(lang, 'savedOnline')}</div>
          )}
        </form>

        {/* Share score */}
        <button
          type="button"
          onClick={handleShare}
          className="touch-btn rounded-xl border border-[#7cd4ff]/60 bg-[#7cd4ff]/15 px-4 font-bold text-[#9be1ff] body-ui"
        >
          <Share2 className="w-5 h-5" />
          <span>{t(lang, 'shareScore')}</span>
        </button>
        {shareNote && <div className="small-ui text-center text-[#9be1ff] break-all">{shareNote}</div>}

        {result.pokornyDefeated && onReplayFinale && (
          <div className="flex flex-col gap-1.5 text-center">
            <button
              type="button"
              onClick={onReplayFinale}
              className="touch-btn rounded-xl border border-[#f5a623]/60 bg-[#f5a623]/15 px-4 font-bold text-[#ffd27f] small-ui"
            >
              <span>{t(lang, 'replayFinale')}</span>
            </button>
            <p className="small-ui italic text-[#9fb0c0]">{t(lang, 'postCreditsDisclaimer')}</p>
          </div>
        )}

        {onNextFloor ? (
          <button
            type="button"
            onClick={onNextFloor}
            className="touch-btn w-full rounded-xl bg-[#2cb5a0] px-4 font-extrabold text-[#0f1419] body-ui"
          >
            <span>{t(lang, 'nextFloor')} ({(result.towerFloor ?? 1) + 1}/16) →</span>
          </button>
        ) : onNextLevel ? (
          <button
            type="button"
            onClick={onNextLevel}
            className="touch-btn w-full rounded-xl bg-[#2cb5a0] px-4 font-extrabold text-[#0f1419] body-ui"
          >
            <span>{t(lang, 'nextLevel')} →</span>
          </button>
        ) : null}

        {/* Single clean row: Restart, Mode Select, Single Menu button */}
        <div className={`grid gap-2 pt-1 ${onSelectModes ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            type="button"
            data-start="true"
            onClick={onRestart}
            className="touch-btn rounded-xl bg-[#f5a623] font-extrabold text-[#11161c] small-ui"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t(lang, 'restart')}</span>
          </button>
          {onSelectModes && (
            <button
              type="button"
              onClick={onSelectModes}
              className="touch-btn rounded-xl border border-[#2cb5a0]/70 bg-[#2cb5a0]/20 font-bold text-[#9bf5e5] small-ui"
            >
              <LayoutGrid className="w-4 h-4" />
              <span>{t(lang, 'backToModes')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onMenu}
            className="touch-btn rounded-xl border border-white/25 bg-white/10 font-bold small-ui"
          >
            <Home className="w-4 h-4" />
            <span>{t(lang, 'toMenu')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
