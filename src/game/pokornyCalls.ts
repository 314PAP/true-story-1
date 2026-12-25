import type { Lang } from './types';

export type PokornyChoiceId = 'calm' | 'funny' | 'firm';

export interface PokornyChoiceEffect {
  id: PokornyChoiceId;
  comboDelta: number;
  evidenceDelta: number;
  coinBonus: number;
  nextCallDeltaSec: number;
  slowdownSec: number;
  feedbackCs: string;
  feedbackEn: string;
}

export const POKORNY_CHOICE_EFFECTS: Record<PokornyChoiceId, PokornyChoiceEffect> = {
  calm: {
    id: 'calm',
    comboDelta: 1,
    evidenceDelta: 1,
    coinBonus: 20,
    nextCallDeltaSec: 0,
    slowdownSec: 0,
    feedbackCs: 'Klidná hlava: +1 kombo, +1 důkaz, +20 Kč.',
    feedbackEn: 'Cool head: +1 combo, +1 evidence, +20 CZK.',
  },
  funny: {
    id: 'funny',
    comboDelta: 2,
    evidenceDelta: 1,
    coinBonus: 40,
    nextCallDeltaSec: 4,
    slowdownSec: 0,
    feedbackCs: 'Vtipná hláška rozhodila Pokorného: +2 kombo, +40 Kč, další hovor později!',
    feedbackEn: 'Witty comeback rattled Pokorný: +2 combo, +40 CZK, next call delayed!',
  },
  firm: {
    id: 'firm',
    comboDelta: 0,
    evidenceDelta: 2,
    coinBonus: 55,
    nextCallDeltaSec: -2.5,
    slowdownSec: 3.5,
    feedbackCs: 'Důrazná odpověď: +2 důkazy „nePokorný“, +55 Kč, ale Pokorný zdržuje práci!',
    feedbackEn: 'Firm reply: +2 "noPokorný" evidence, +55 CZK, but Pokorný stalls work!',
  },
};

const POKORNY_TASK_CHANGES = {
  cs: [
    'Změna zadání: Pokorný volá, že chce jiný směr pásů — chvilku tě zdrží!',
    'Pokorný zdržuje: prý „zapomněl“ klíče od výtahu dole u auta.',
    'Pokorný: Zítra fakt zaplatím, ale dneska mi ještě dodělej roh u schodů!',
    'Pokorný hází klacky pod nohy: telefon drnčí pořád častěji!',
  ],
  en: [
    'Task change: Pokorný asks to rotate strips — brief slowdown!',
    'Pokorný delay: claims he "forgot" the lift keys in his car.',
    'Pokorný: I will pay tomorrow for real, just finish the stair corner too!',
    'Pokorný stalls again: his phone keeps buzzing more often!',
  ],
};

export function getPokornyChoiceEffect(choice: PokornyChoiceId): PokornyChoiceEffect {
  return POKORNY_CHOICE_EFFECTS[choice];
}

export function getPokornyFeedback(choice: PokornyChoiceId, lang: Lang): string {
  const eff = POKORNY_CHOICE_EFFECTS[choice];
  return lang === 'en' ? eff.feedbackEn : eff.feedbackCs;
}

export function getPokornyEscalatedQuote(floor: number | undefined, lang: Lang, seed: number): string {
  const bank = POKORNY_TASK_CHANGES[lang];
  if ((floor ?? 1) >= 6 || seed % 2 === 1) {
    return bank[Math.abs(seed + (floor ?? 0)) % bank.length];
  }
  return lang === 'en'
    ? 'Pokorný: Money arrives tomorrow, promise! Stay sharp!'
    : 'Pokorný: Peníze budou zítra, slibuju! Drž klid!';
}

export const MAX_POKORNY_CALLS_PER_FLOOR = 2;

export function canPokornyCallAgain(callCount: number): boolean {
  return callCount < MAX_POKORNY_CALLS_PER_FLOOR;
}

export function getNextCallIntervalMs(baseSec: number, floor = 1, deltaSec = 0): number {
  const floorFactor = Math.max(0.58, 1 - (Math.max(1, floor) - 1) * 0.024);
  const sec = Math.max(14, baseSec * floorFactor + deltaSec);
  return Math.round(sec * 1000);
}
