import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { t } from '../game/i18n';
import type { Lang } from '../game/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function PWAInstallButton({ lang }: { lang: Lang }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia?.('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setInstalled(Boolean(standalone));
    setIsIOS(/iphone|ipad|ipod/.test(navigator.userAgent.toLowerCase()));

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  if (installed) return null;

  if (deferred) {
    return (
      <button
        type="button"
        onClick={async () => {
          await deferred.prompt();
          const res = await deferred.userChoice;
          if (res.outcome === 'accepted') {
            setInstalled(true);
            setDeferred(null);
          }
        }}
        className="touch-btn w-full rounded-xl bg-[#2cb5a0] px-4 py-3 font-bold text-[#0e1318] body-ui hover:bg-[#36cbb4]"
      >
        <Download className="w-5 h-5" />
        <span>{t(lang, 'installApp')}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className="touch-btn w-full rounded-xl border border-white/25 bg-white/10 px-4 py-3 font-semibold text-white body-ui hover:bg-white/20"
        >
          <Download className="w-5 h-5" />
          <span>{t(lang, 'installApp')}</span>
        </button>
        {showGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
            <div className="w-full max-w-sm rounded-2xl border border-white/20 bg-[#1a222b] p-5 text-white shadow-2xl">
              <h3 className="heading-ui">{t(lang, 'installIosTitle')}</h3>
              <p className="mt-2 body-ui text-[#b7c2ce]">{t(lang, 'installIosBody')}</p>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="touch-btn mt-4 w-full rounded-xl bg-[#f5a623] font-bold text-[#101419]"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
