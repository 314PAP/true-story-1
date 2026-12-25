import type { Lang, StepId } from './types';

export type MishapId =
  | 'spilled_vacuum'
  | 'spilled_glue'
  | 'tangled_cable'
  | 'dropped_skirting'
  | 'blunt_blade'
  | 'primer_puddle'
  | 'coffee_scare';

export interface CrewMishap {
  id: MishapId;
  requiredTaps: number;
  title: Record<Lang, string>;
  actionLabel: Record<Lang, string>;
  doneQuote: Record<Lang, string>;
  bonusCoins: number;
  steps: StepId[];
}

export const CREW_MISHAPS: CrewMishap[] = [
  {
    id: 'spilled_vacuum',
    requiredTaps: 3,
    title: {
      cs: 'Juve vypustil sáček z vysavače! Prach je všude kolem.',
      en: 'Juve dropped the vacuum bag! Dust is everywhere.',
    },
    actionLabel: { cs: 'Zamést prach', en: 'Sweep dust' },
    doneQuote: {
      cs: 'Juve: Díky Pipape, už to zase vypadá čistě!',
      en: 'Juve: Thanks Pipap, looks spotless again!',
    },
    bonusCoins: 15,
    steps: ['grind', 'vacuum', 'primer'],
  },
  {
    id: 'spilled_glue',
    requiredTaps: 3,
    title: {
      cs: 'Jiřík kopl do kyblíku s lepidlem! Rychle ho naber zpět.',
      en: 'Jiřík kicked the glue bucket! Scoop it back fast.',
    },
    actionLabel: { cs: 'Nabrat lepidlo', en: 'Scoop glue' },
    doneQuote: {
      cs: 'Jiřík: Uff, ani kapka nepřišla nazmar… skoro!',
      en: 'Jiřík: Phew, barely a drop wasted!',
    },
    bonusCoins: 20,
    steps: ['glue1', 'glue2'],
  },
  {
    id: 'tangled_cable',
    requiredTaps: 3,
    title: {
      cs: 'Perry zamotal prodlužovák pod nohama!',
      en: 'Perry tangled the power cord right underfoot!',
    },
    actionLabel: { cs: 'Rozmotat kabel', en: 'Untangle cable' },
    doneQuote: {
      cs: 'Perry: Příště si ho líp stočím, díky!',
      en: 'Perry: Next time I will coil it neatly, thanks!',
    },
    bonusCoins: 15,
    steps: ['grind', 'vacuum', 'glue2', 'weld'],
  },
  {
    id: 'dropped_skirting',
    requiredTaps: 3,
    title: {
      cs: 'Juve shodil svazek soklových lišt podél stěny!',
      en: 'Juve knocked over the stack of skirting strips!',
    },
    actionLabel: { cs: 'Srovnat lišty', en: 'Restack strips' },
    doneQuote: {
      cs: 'Juve: Všechny rovné jak svíčka, pokračujeme!',
      en: 'Juve: All stacked straight, let us keep going!',
    },
    bonusCoins: 15,
    steps: ['layout', 'weld', 'skirting'],
  },
  {
    id: 'blunt_blade',
    requiredTaps: 3,
    title: {
      cs: 'Perry ztupil nůž o starý hřebík u lišty! Vyměň čepel.',
      en: 'Perry dulled the utility knife on an old tack! Swap the blade.',
    },
    actionLabel: { cs: 'Vyměnit čepel', en: 'Swap blade' },
    doneQuote: {
      cs: 'Perry: Ostrý jak břitva, tohle půjde samo!',
      en: 'Perry: Razor sharp again, cuts like butter!',
    },
    bonusCoins: 18,
    steps: ['layout', 'weld', 'skirting'],
  },
  {
    id: 'primer_puddle',
    requiredTaps: 3,
    title: {
      cs: 'Jiřík rozlil penetraci u stěny! Rychle ji rozválej.',
      en: 'Jiřík spilled primer by the wall! Roll it out fast.',
    },
    actionLabel: { cs: 'Rozválet louži', en: 'Roll out puddle' },
    doneQuote: {
      cs: 'Jiřík: Parádně roztaženo, ani kapka nazmar!',
      en: 'Jiřík: Spread smooth, crisis averted!',
    },
    bonusCoins: 18,
    steps: ['primer', 'layout', 'glue1'],
  },
  {
    id: 'coffee_scare',
    requiredTaps: 3,
    title: {
      cs: 'Pozor, Juve málem převrhl konvici s kafem k podlaze!',
      en: 'Watch out, Juve nearly spilled the coffee pot onto the floor!',
    },
    actionLabel: { cs: 'Chytit kafe', en: 'Catch coffee' },
    doneQuote: {
      cs: 'Juve: Uff, ani kapka na linu — a ještě zůstalo na napití!',
      en: 'Juve: Phew, not a drop on the floor — and still drinkable!',
    },
    bonusCoins: 16,
    steps: ['grind', 'vacuum', 'primer', 'layout', 'glue1', 'glue2', 'weld', 'skirting'],
  },
];

export function pickMishapForStep(step: StepId, seed?: number, excludeIds: MishapId[] = []): CrewMishap {
  const stepPool = CREW_MISHAPS.filter((m) => m.steps.includes(step));
  const base = stepPool.length > 0 ? stepPool : CREW_MISHAPS;
  const fresh = base.filter((m) => !excludeIds.includes(m.id));
  const pool = fresh.length > 0 ? fresh : CREW_MISHAPS.filter((m) => !excludeIds.includes(m.id));
  const finalPool = pool.length > 0 ? pool : base;
  const idx = seed !== undefined ? Math.abs(seed) % finalPool.length : Math.floor(Math.random() * finalPool.length);
  return finalPool[idx];
}
