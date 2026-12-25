import type { Lang, StepId } from './types';

export type MishapId = 'spilled_vacuum' | 'spilled_glue' | 'tangled_cable' | 'dropped_skirting';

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
      cs: 'Juve: Díky Pipape, už to zase vypadá jak v obýváku!',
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
    steps: ['layout', 'glue1', 'glue2'],
  },
  {
    id: 'tangled_cable',
    requiredTaps: 3,
    title: {
      cs: 'Perry zamotal kabel od listerky o nohu výtahu!',
      en: 'Perry tangled the Lister cable by the lift!',
    },
    actionLabel: { cs: 'Rozmotat kabel', en: 'Untangle cable' },
    doneQuote: {
      cs: 'Perry: Příště si na to udělám uzel — vlastně radši ne!',
      en: 'Perry: Next time I will tie a knot — actually better not!',
    },
    bonusCoins: 15,
    steps: ['glue2', 'weld'],
  },
  {
    id: 'dropped_skirting',
    requiredTaps: 3,
    title: {
      cs: 'Juve shodil svazek soklových lišt do chodbičky!',
      en: 'Juve knocked a bundle of skirting into the wing!',
    },
    actionLabel: { cs: 'Srovnat lišty', en: 'Restack strips' },
    doneQuote: {
      cs: 'Juve: Všechny rovné jak svíčka, pokračujeme!',
      en: 'Juve: All stacked straight, let us keep going!',
    },
    bonusCoins: 15,
    steps: ['weld', 'skirting'],
  },
];

export function pickMishapForStep(step: StepId, seed?: number): CrewMishap {
  const candidates = CREW_MISHAPS.filter((m) => m.steps.includes(step));
  const pool = candidates.length > 0 ? candidates : CREW_MISHAPS;
  const idx = seed !== undefined ? Math.abs(seed) % pool.length : Math.floor(Math.random() * pool.length);
  return pool[idx];
}
