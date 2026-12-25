import type { LeaderboardEntry, LeaderboardTab } from './types';
import { getTodayKey, getWeekKey } from './levels';
import { sanitizePlayerName } from './rules';
import { addLocalLeaderboardEntry, filterLeaderboard, loadLocalLeaderboard } from './storage';

/**
 * Firebase konfigurace přímo v kódu jako záložní hodnota (fallback) pro GitHub Pages / Vercel.
 * Až doplníš svůj Firebase projekt, vyplň hodnoty níže (nebo nastav proměnné VITE_FIREBASE_*).
 * Dokud je apiKey / projectId prázdné, hra běží čistě lokálně bez chybových hlášek.
 */
export const FIREBASE_FALLBACK_CONFIG = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || '',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '',
};

export function isFirebaseConfigured(): boolean {
  return Boolean(FIREBASE_FALLBACK_CONFIG.apiKey && FIREBASE_FALLBACK_CONFIG.projectId);
}

let cachedReady = false;
let cachedUid = '';

async function initFirebaseLazy() {
  if (!isFirebaseConfigured()) return null;
  const { initializeApp, getApps } = await import('firebase/app');
  const { getAuth, signInAnonymously } = await import('firebase/auth');
  const { getFirestore } = await import('firebase/firestore');

  const app = getApps().length > 0 ? getApps()[0] : initializeApp(FIREBASE_FALLBACK_CONFIG);
  const auth = getAuth(app);
  const db = getFirestore(app);

  if (!cachedReady) {
    if (!auth.currentUser) {
      const cred = await signInAnonymously(auth);
      cachedUid = cred.user.uid;
    } else {
      cachedUid = auth.currentUser.uid;
    }
    cachedReady = true;
  }
  return { db, uid: cachedUid || auth.currentUser?.uid || '' };
}

export async function fetchLeaderboard(tab: LeaderboardTab): Promise<{
  entries: LeaderboardEntry[];
  source: 'firebase' | 'local';
}> {
  if (!isFirebaseConfigured()) {
    return { entries: filterLeaderboard(loadLocalLeaderboard(), tab), source: 'local' };
  }
  try {
    const ctx = await initFirebaseLazy();
    if (!ctx) throw new Error('missing');
    const { collection, getDocs, limit, orderBy, query } = await import('firebase/firestore');
    const q = query(collection(ctx.db, 'leaderboard'), orderBy('score', 'desc'), limit(60));
    const snap = await getDocs(q);
    const items: LeaderboardEntry[] = [];
    snap.forEach((docSnap) => {
      const d = docSnap.data();
      items.push({
        id: docSnap.id,
        playerName: String(d.playerName ?? 'Hráč'),
        score: Number(d.score ?? 0),
        mode: (d.mode as LeaderboardTab) || 'overall',
        dateKey: String(d.dateKey ?? getTodayKey()),
        weekKey: String(d.weekKey ?? getWeekKey()),
        levelId: d.levelId ? String(d.levelId) : undefined,
        timeSec: typeof d.timeSec === 'number' ? d.timeSec : undefined,
        wastePct: typeof d.wastePct === 'number' ? d.wastePct : undefined,
        source: 'firebase',
      });
    });
    return { entries: filterLeaderboard(items, tab), source: 'firebase' };
  } catch {
    return { entries: filterLeaderboard(loadLocalLeaderboard(), tab), source: 'local' };
  }
}

export async function submitScore(params: {
  playerName: string;
  score: number;
  mode: LeaderboardTab;
  levelId?: string;
  timeSec?: number;
  wastePct?: number;
}): Promise<{ saved: 'firebase' | 'local'; entry: LeaderboardEntry }> {
  const cleanName = sanitizePlayerName(params.playerName);
  const entry: LeaderboardEntry = {
    id: `local_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    playerName: cleanName,
    score: Math.max(0, Math.round(params.score)),
    mode: params.mode,
    dateKey: getTodayKey(),
    weekKey: getWeekKey(),
    levelId: params.levelId,
    timeSec: params.timeSec,
    wastePct: params.wastePct,
    source: 'local',
  };

  if (!isFirebaseConfigured()) {
    addLocalLeaderboardEntry(entry);
    return { saved: 'local', entry };
  }

  try {
    const ctx = await initFirebaseLazy();
    if (!ctx || !ctx.uid) throw new Error('auth');
    const { addDoc, collection, serverTimestamp } = await import('firebase/firestore');
    const payload: Record<string, unknown> = {
      playerName: cleanName,
      score: entry.score,
      mode: entry.mode,
      dateKey: entry.dateKey,
      weekKey: entry.weekKey,
      ownerUid: ctx.uid,
      createdAt: serverTimestamp(),
    };
    if (entry.levelId) payload.levelId = entry.levelId.slice(0, 40);
    if (typeof entry.timeSec === 'number') payload.timeSec = Number(entry.timeSec.toFixed(1));
    if (typeof entry.wastePct === 'number') payload.wastePct = Math.round(entry.wastePct);

    const ref = await addDoc(collection(ctx.db, 'leaderboard'), payload);
    const onlineEntry: LeaderboardEntry = { ...entry, id: ref.id, source: 'firebase' };
    addLocalLeaderboardEntry(onlineEntry);
    return { saved: 'firebase', entry: onlineEntry };
  } catch {
    addLocalLeaderboardEntry(entry);
    return { saved: 'local', entry };
  }
}
