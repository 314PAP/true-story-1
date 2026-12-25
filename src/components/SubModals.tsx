import { useEffect, useState } from 'react';
import { ArrowLeft, Maximize, Volume2, VolumeX, Smartphone, Play, RotateCcw, Home, LayoutGrid } from 'lucide-react';
import { fetchLeaderboard } from '../game/firebase';
import { t } from '../game/i18n';
import { getStorySummary } from '../game/story';
import { PWAInstallButton } from './PWAInstallButton';
import type { Lang, LeaderboardEntry, LeaderboardTab, Settings } from '../game/types';

export function HowToPlayModal({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const steps = [
    { title: t(lang, 'how1Title'), desc: t(lang, 'how1Desc'), color: '#f5a623' },
    { title: t(lang, 'how2Title'), desc: t(lang, 'how2Desc'), color: '#2cb5a0' },
    { title: t(lang, 'how3Title'), desc: t(lang, 'how3Desc'), color: '#7cd4ff' },
  ];
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#101419]/92 p-[clamp(10px,2.4vmin,20px)] text-[#f4f6f8]">
      <div className="w-[min(94%,52rem)] max-h-[92%] modal-scroll rounded-2xl border border-white/20 bg-[#1a222b] p-[clamp(12px,2.4vmin,22px)] shadow-2xl">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/15">
          <h2 className="heading-ui">{t(lang, 'menuHowTo')}</h2>
          <button
            type="button"
            onClick={onBack}
            className="touch-btn rounded-xl border border-white/25 bg-white/10 px-4 font-bold small-ui"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(lang, 'back')}</span>
          </button>
        </div>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {steps.map((s, idx) => (
            <div key={idx} className="rounded-2xl border border-white/15 bg-[#222d39] p-4 flex flex-col gap-2">
              <svg viewBox="0 0 64 64" className="w-12 h-12" aria-hidden="true">
                <circle cx="32" cy="32" r="28" fill="#182029" stroke={s.color} strokeWidth="4" />
                <text x="32" y="40" textAnchor="middle" fill={s.color} fontSize="26" fontWeight="800">
                  {idx + 1}
                </text>
              </svg>
              <h3 className="body-ui font-extrabold">{s.title}</h3>
              <p className="small-ui text-[#c2cdd8]">{s.desc}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 rounded-xl border border-white/10 bg-[#141a21] p-3 small-ui text-[#b7c2ce]">
          <strong className="text-[#f5a623]">{t(lang, 'storyLabel')}: </strong>
          {getStorySummary(lang)}
        </div>
      </div>
    </div>
  );
}

export function LeaderboardModal({ lang, onBack }: { lang: Lang; onBack: () => void }) {
  const [tab, setTab] = useState<LeaderboardTab>('overall');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [source, setSource] = useState<'firebase' | 'local'>('local');

  useEffect(() => {
    let active = true;
    fetchLeaderboard(tab).then((res) => {
      if (!active) return;
      setEntries(res.entries);
      setSource(res.source);
    });
    return () => {
      active = false;
    };
  }, [tab]);

  const tabs: Array<{ id: LeaderboardTab; label: string }> = [
    { id: 'overall', label: t(lang, 'lbOverall') },
    { id: 'weekly', label: t(lang, 'lbWeekly') },
    { id: 'daily', label: t(lang, 'lbDaily') },
    { id: 'kacaky', label: t(lang, 'lbKacaky') },
    { id: 'stairs', label: t(lang, 'lbStairs') },
  ];

  return (
    <div className="absolute inset-0 z-30 flex flex-col bg-[#12171d]/94 px-[clamp(10px,2.5vw,26px)] py-[clamp(10px,2.2vh,24px)] text-[#f4f6f8]">
      <div className="menu-shell flex items-center justify-between gap-2 pb-3 border-b border-white/15">
        <button
          type="button"
          onClick={onBack}
          className="touch-btn rounded-xl border border-white/25 bg-white/10 px-3 font-bold small-ui"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t(lang, 'back')}</span>
        </button>
        <h2 className="heading-ui">{t(lang, 'menuLeaderboard')}</h2>
        <div className="w-12" />
      </div>

      <div className="menu-shell my-3 flex flex-wrap gap-2">
        {tabs.map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setTab(tb.id)}
            className={`touch-btn rounded-xl border px-3 font-bold small-ui ${
              tab === tb.id
                ? 'border-[#f5a623] bg-[#f5a623] text-[#11161c]'
                : 'border-white/15 bg-white/5 text-[#d0dae4]'
            }`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {source === 'local' && (
        <div className="menu-shell mb-2 small-ui text-[#b7c2ce]">{t(lang, 'lbLocalNote')}</div>
      )}

      <div className="menu-shell modal-scroll flex-1 rounded-2xl border border-white/15 bg-[#1a222b] p-3">
        {entries.length === 0 ? (
          <p className="body-ui text-[#b7c2ce] text-center py-8">{t(lang, 'lbEmpty')}</p>
        ) : (
          <table className="w-full text-left border-collapse">
            <tbody>
              {entries.map((e, i) => (
                <tr key={e.id} className="border-b border-white/10 last:border-b-0">
                  <td className="py-2.5 px-2 tabular-nums font-bold text-[#f5a623] w-10">#{i + 1}</td>
                  <td className="py-2.5 px-2 body-ui font-semibold">{e.playerName}</td>
                  <td className="py-2.5 px-2 text-right tabular-nums heading-ui text-[#2cb5a0]">
                    {e.score}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function SettingsModal({
  lang,
  settings,
  onChange,
  onBack,
}: {
  lang: Lang;
  settings: Settings;
  onChange: (next: Settings) => void;
  onBack: () => void;
}) {
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  };

  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#101419]/92 p-[clamp(10px,2.4vmin,20px)] text-[#f4f6f8]">
      <div className="w-[min(94%,35rem)] modal-scroll max-h-[92%] rounded-2xl border border-white/20 bg-[#1a222b] p-[clamp(12px,2.4vmin,22px)] shadow-2xl flex flex-col gap-3">
        <div className="flex items-center justify-between pb-2 border-b border-white/15">
          <h2 className="heading-ui">{t(lang, 'settingsTitle')}</h2>
          <button
            type="button"
            onClick={onBack}
            className="touch-btn rounded-xl border border-white/25 bg-white/10 px-4 font-bold small-ui"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t(lang, 'back')}</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onChange({ ...settings, soundEnabled: !settings.soundEnabled })}
          className="touch-btn justify-between rounded-xl border border-white/15 bg-[#222d39] px-4 py-3 body-ui"
        >
          <span className="flex items-center gap-2 font-semibold">
            {settings.soundEnabled ? <Volume2 className="w-5 h-5 text-[#2cb5a0]" /> : <VolumeX className="w-5 h-5 text-[#e25b4b]" />}
            {t(lang, 'sound')}
          </span>
          <strong className={settings.soundEnabled ? 'text-[#2cb5a0]' : 'text-[#e25b4b]'}>
            {settings.soundEnabled ? t(lang, 'on') : t(lang, 'off')}
          </strong>
        </button>

        <button
          type="button"
          onClick={() => onChange({ ...settings, vibrationEnabled: !settings.vibrationEnabled })}
          className="touch-btn justify-between rounded-xl border border-white/15 bg-[#222d39] px-4 py-3 body-ui"
        >
          <span className="flex items-center gap-2 font-semibold">
            <Smartphone className="w-5 h-5 text-[#f5a623]" />
            {t(lang, 'vibration')}
          </span>
          <strong className={settings.vibrationEnabled ? 'text-[#2cb5a0]' : 'text-[#e25b4b]'}>
            {settings.vibrationEnabled ? t(lang, 'on') : t(lang, 'off')}
          </strong>
        </button>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-white/15 bg-[#222d39] px-4 py-3">
          <span className="body-ui font-semibold">{t(lang, 'language')}</span>
          <div className="flex gap-2">
            {(['cs', 'en'] as Lang[]).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => onChange({ ...settings, lang: l })}
                className={`touch-btn rounded-lg px-4 font-bold small-ui ${
                  settings.lang === l ? 'bg-[#f5a623] text-[#11161c]' : 'bg-white/10 text-white'
                }`}
              >
                {l === 'cs' ? 'Čeština' : 'English'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-white/15 bg-[#222d39] px-4 py-3">
          <span className="body-ui font-semibold">{t(lang, 'quality')}</span>
          <div className="grid grid-cols-4 gap-2">
            {(['auto', 'high', 'medium', 'low'] as const).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onChange({ ...settings, quality: q })}
                className={`touch-btn rounded-lg font-bold small-ui ${
                  settings.quality === q ? 'bg-[#2cb5a0] text-[#0f1419]' : 'bg-white/10 text-white'
                }`}
              >
                {t(lang, q === 'auto' ? 'qAuto' : q === 'high' ? 'qHigh' : q === 'medium' ? 'qMedium' : 'qLow')}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={toggleFullscreen}
          className="touch-btn rounded-xl border border-white/25 bg-white/10 px-4 py-3 font-bold body-ui"
        >
          <Maximize className="w-5 h-5" />
          <span>{t(lang, 'fullscreen')}</span>
        </button>

        <PWAInstallButton lang={lang} />
      </div>
    </div>
  );
}

export function PauseModal({
  lang,
  onResume,
  onRestart,
  onSelectModes,
  onMenu,
}: {
  lang: Lang;
  onResume: () => void;
  onRestart: () => void;
  onSelectModes?: () => void;
  onMenu: () => void;
}) {
  return (
    <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/68 p-[clamp(10px,2.4vmin,20px)] text-[#f4f6f8]">
      <div className="w-[min(92%,26rem)] max-h-[92%] modal-scroll rounded-2xl border border-white/25 bg-[#1b242e] p-[clamp(12px,2.4vmin,22px)] flex flex-col gap-3 text-center shadow-2xl">
        <h2 className="title-display text-[#f5a623]">{t(lang, 'pause')}</h2>
        <button
          type="button"
          onClick={onResume}
          className="touch-btn rounded-xl bg-[#f5a623] font-extrabold text-[#11161c] heading-ui"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{t(lang, 'resume')}</span>
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="touch-btn rounded-xl border border-white/25 bg-white/10 font-bold body-ui"
        >
          <RotateCcw className="w-5 h-5" />
          <span>{t(lang, 'restart')}</span>
        </button>
        {onSelectModes && (
          <button
            type="button"
            onClick={onSelectModes}
            className="touch-btn rounded-xl border border-[#2cb5a0]/50 bg-[#2cb5a0]/15 font-bold text-[#9bf5e5] body-ui"
          >
            <LayoutGrid className="w-5 h-5" />
            <span>{t(lang, 'backToModes')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={onMenu}
          className="touch-btn rounded-xl border border-white/20 bg-transparent font-bold body-ui"
        >
          <Home className="w-5 h-5" />
          <span>{t(lang, 'toMenu')}</span>
        </button>
      </div>
    </div>
  );
}
