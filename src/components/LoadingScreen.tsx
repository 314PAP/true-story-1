import { t } from '../game/i18n';
import type { Lang } from '../game/types';

interface LoadingScreenProps {
  lang: Lang;
  progress: number;
}

export function LoadingScreen({ lang, progress }: LoadingScreenProps) {
  const pct = Math.min(100, Math.max(0, Math.round(progress)));
  return (
    <div
      className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-5 px-6 text-center"
      style={{ background: 'radial-gradient(circle at 50% 40%, #26313d 0%, #11161c 100%)' }}
      aria-live="polite"
    >
      <svg viewBox="0 0 120 120" className="w-[18vmin] h-[18vmin] max-w-[128px] max-h-[128px]" aria-hidden="true">
        <rect x="6" y="6" width="108" height="108" rx="22" fill="#212b36" stroke="#f5a623" strokeWidth="4" />
        <path
          d="M28 38 H92 V49 H78 V79 C78 84 81 86 85 86 L90 84 V94 C87 96 82 97 78 97 C68 97 63 91 63 80 V49 H49 V76 C49 88 44 95 36 97 L29 92 C34 88 36 82 36 74 V49 H28 Z"
          fill="#f5a623"
        />
        <rect x="64" y="22" width="30" height="8" rx="3" fill="#2cb5a0" />
      </svg>

      <div className="flex flex-col gap-1">
        <h1 className="title-display text-[#f4f6f8]">{t(lang, 'gameTitle')}</h1>
        <p className="body-ui text-[#b7c2ce]">{t(lang, 'loadingLabel')}</p>
      </div>

      <div className="w-full max-w-[340px]">
        <div className="h-3 w-full overflow-hidden rounded-full bg-white/15">
          <div
            className="h-full rounded-full bg-[#f5a623] transition-transform duration-150 ease-out origin-left"
            style={{ transform: `scaleX(${pct / 100})` }}
          />
        </div>
        <div className="mt-2 heading-ui tabular-nums text-[#f5a623]">{pct}%</div>
      </div>
    </div>
  );
}
