import { useState } from 'react';
import { FolderCheck, PhoneIncoming, ShieldCheck, ArrowRight } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { t } from '../game/i18n';
import type { Lang } from '../game/types';

interface FinaleCutsceneProps {
  lang: Lang;
  onFinish: () => void;
}

export function FinaleCutscene({ lang, onFinish }: FinaleCutsceneProps) {
  const [beat, setBeat] = useState<'folder' | 'saved' | 'postcredits'>('folder');

  return (
    <div
      role="dialog"
      aria-label={t(lang, 'finaleTitle')}
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0d1319]/96 p-[clamp(14px,3vmin,28px)] text-[#f4f6f8]"
    >
      <div className="w-full max-w-[600px] modal-scroll max-h-[94%] rounded-3xl border border-[#f5a623]/65 bg-[#18212b] p-[clamp(18px,3.2vmin,32px)] shadow-2xl flex flex-col gap-5 text-center">
        {beat === 'folder' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#f5a623]/60 bg-[#f5a623]/15 text-[#f5a623]">
              <FolderCheck className="w-9 h-9" />
            </div>
            <div className="small-ui font-bold tracking-widest text-[#f5a623]">{t(lang, 'finaleBadge')}</div>
            <h2 className="title-display text-white">{t(lang, 'finaleTitle')}</h2>
            <p className="body-ui text-[#d4dee8] leading-relaxed">{t(lang, 'finaleBody')}</p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playStepDone();
                setBeat('saved');
              }}
              className="touch-btn mx-auto rounded-2xl bg-[#f5a623] px-6 font-extrabold text-[#11161c] body-ui"
            >
              <FolderCheck className="w-5 h-5" />
              <span>{t(lang, 'finaleSaveBtn')}</span>
            </button>
          </>
        )}

        {beat === 'saved' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#2cb5a0]/70 bg-[#2cb5a0]/15 text-[#2cb5a0]">
              <ShieldCheck className="w-9 h-9" />
            </div>
            <h2 className="title-display text-[#2cb5a0]">{t(lang, 'finaleSavedTag')}</h2>
            <div className="mx-auto w-full max-w-[380px] rounded-2xl border border-white/15 bg-[#10171f] p-4 text-left small-ui text-[#c7d3df] space-y-1.5">
              <div className="font-bold text-[#f5a623]">📁 nePokorný/</div>
              <div>• smlouva_podepsana.pdf</div>
              <div>• vyplacena_castka.ok</div>
              <div>• vracena_listerka.ok</div>
              <div>• nahravka_treti_sance.mp3</div>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playPhone();
                setBeat('postcredits');
              }}
              className="touch-btn mx-auto rounded-2xl bg-[#2cb5a0] px-6 font-extrabold text-[#0f1419] body-ui"
            >
              <span>{t(lang, 'finaleNextScene')}</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </>
        )}

        {beat === 'postcredits' && (
          <>
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#7cd4ff]/60 bg-[#172838] text-[#7cd4ff]">
              <PhoneIncoming className="w-9 h-9" />
            </div>
            <h2 className="heading-ui text-[#7cd4ff]">{t(lang, 'postCreditsTitle')}</h2>
            <div className="mx-auto w-full max-w-[400px] rounded-2xl border border-[#e25b4b]/60 bg-[#2b1a1c] px-4 py-3 font-bold small-ui text-[#ff9f93]">
              {t(lang, 'postCreditsCaller')}
            </div>
            <p className="body-ui text-[#d8e2ec] leading-relaxed">{t(lang, 'postCreditsBody')}</p>
            <p className="small-ui italic text-[#9fb0c0] border-t border-white/10 pt-3">
              {t(lang, 'postCreditsDisclaimer')}
            </p>
            <button
              type="button"
              onClick={() => {
                soundEngine.playVictory();
                onFinish();
              }}
              className="touch-btn mx-auto rounded-2xl bg-[#f5a623] px-6 font-extrabold text-[#11161c] body-ui"
            >
              <span>{t(lang, 'postCreditsFinish')}</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
