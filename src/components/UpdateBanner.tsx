import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { t } from '../game/i18n';
import type { Lang } from '../game/types';

type WorkerListener = (worker: ServiceWorker | null) => void;
const listeners = new Set<WorkerListener>();
let activeReg: ServiceWorkerRegistration | null = null;
let sharedWaiting: ServiceWorker | null = null;

function notifyWaiting(worker: ServiceWorker | null) {
  sharedWaiting = worker;
  listeners.forEach((fn) => fn(worker));
}

export async function triggerManualUpdateCheck(): Promise<'updating' | 'latest' | 'unsupported'> {
  if (!import.meta.env.PROD || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
    return 'latest';
  }
  if (sharedWaiting) {
    sharedWaiting.postMessage({ type: 'SKIP_WAITING' });
    return 'updating';
  }
  try {
    const reg = activeReg ?? (await navigator.serviceWorker.getRegistration('./sw.js'));
    if (!reg) return 'latest';
    activeReg = reg;
    await reg.update();
    if (reg.waiting) {
      notifyWaiting(reg.waiting);
      return 'updating';
    }
    if (reg.installing) {
      await new Promise<void>((resolve) => {
        const nw = reg.installing;
        if (!nw) return resolve();
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            notifyWaiting(nw);
            resolve();
          } else if (nw.state === 'redundant' || nw.state === 'activated') {
            resolve();
          }
        });
      });
      if (sharedWaiting) return 'updating';
    }
    return 'latest';
  } catch {
    return 'latest';
  }
}

export function UpdateBanner({ lang }: { lang: Lang }) {
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(sharedWaiting);

  useEffect(() => {
    listeners.add(setWaitingWorker);
    if (!('serviceWorker' in navigator)) {
      return () => { listeners.delete(setWaitingWorker); };
    }
    // Never register ./sw.js during dev server sessions; clean up any stale dev registrations silently.
    if (!import.meta.env.PROD) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        regs.forEach((r) => r.unregister().catch(() => undefined));
      }).catch(() => undefined);
      return () => { listeners.delete(setWaitingWorker); };
    }

    let refreshing = false;
    const onControllerChange = () => {
      if (refreshing) return;
      refreshing = true;
      window.location.reload();
    };
    navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);

    const bindRegistration = (reg: ServiceWorkerRegistration) => {
      activeReg = reg;
      if (reg.waiting) notifyWaiting(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) {
            notifyWaiting(nw);
          }
        });
      });
    };

    navigator.serviceWorker
      .register('./sw.js', { updateViaCache: 'none' })
      .then(bindRegistration)
      .catch(() => undefined);

    const onVisible = () => {
      if (document.visibilityState === 'visible') activeReg?.update().catch(() => undefined);
    };
    document.addEventListener('visibilitychange', onVisible);
    const interval = window.setInterval(() => {
      activeReg?.update().catch(() => undefined);
    }, 10 * 60 * 1000);

    return () => {
      listeners.delete(setWaitingWorker);
      navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(interval);
    };
  }, []);

  if (!waitingWorker) return null;

  return (
    <button
      type="button"
      onClick={() => waitingWorker.postMessage({ type: 'SKIP_WAITING' })}
      className="touch-btn fixed left-1/2 top-[calc(var(--safe-top)+10px)] z-50 -translate-x-1/2 rounded-xl border border-[#f5a623] bg-[#1e2630] px-4 py-2 font-bold text-[#f5a623] shadow-2xl body-ui"
    >
      <RefreshCw className="w-5 h-5" />
      <span>{t(lang, 'updateAvailable')}</span>
    </button>
  );
}
