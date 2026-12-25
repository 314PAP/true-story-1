import type { CharacterId, Lang, StepId } from './types';

export type CrewStressLevel = 'calm' | 'worried' | 'stressed' | 'panicked';
export type CrewWorkerId = Extract<CharacterId, 'perry' | 'jirik' | 'juve'>;

export const CREW_ORDER: CrewWorkerId[] = ['perry', 'jirik', 'juve'];

/** Computes normalized Pokorny pressure (0..1) from tower floor (1..16), calls and boss state. */
export function computeCrewPressure(floorNumber: number, callCount: number, isBoss: boolean, pokornyAlert: boolean): number {
  const floorPart = Math.min(1, Math.max(0, (floorNumber - 1) / 15)) * 0.58;
  const callPart = Math.min(2, Math.max(0, callCount)) * 0.16;
  const bossBonus = isBoss ? 0.22 : 0;
  const alertBonus = pokornyAlert ? 0.14 : 0;
  return Math.min(1, floorPart + callPart + bossBonus + alertBonus);
}

/** Maps normalized pressure into 4 escalating emotional states for the crew. */
export function getCrewStressLevel(floorNumber: number, callCount: number, isBoss: boolean, pokornyAlert = false): CrewStressLevel {
  const p = computeCrewPressure(floorNumber, callCount, isBoss, pokornyAlert);
  if (p >= 0.78) return 'panicked';
  if (p >= 0.5) return 'stressed';
  if (p >= 0.24) return 'worried';
  return 'calm';
}

const STRESS_QUOTES: Record<CrewStressLevel, Record<Lang, string[]>> = {
  calm: {
    cs: [
      'Perry: Měřím rohy, zatím to jde hladce jak po másle.',
      'Jiřík: Nosím materiál, pěkně nám to odsýpá.',
      'Juve: Kontroluju spoje a lišty, tady bude radost chodit.',
    ],
    en: [
      'Perry: Measuring the corners, smooth work so far.',
      'Jiřík: Hauling material, making great progress.',
      'Juve: Checking edges and seams, looks spotless.',
    ],
  },
  worried: {
    cs: [
      'Perry: Hele, Pokorný už zase zdržuje… snad nám to proplatí včas.',
      'Jiřík: Nevím kluci, něco se mi na tom jeho tónu nezdá.',
      'Juve: Zatím makám, ale radši si všechno píšu bokem.',
    ],
    en: [
      'Perry: Pokorný is stalling again… hope he pays on time.',
      'Jiřík: Not sure guys, something feels off about his tone.',
      'Juve: Still working, though I am noting every meter down.',
    ],
  },
  stressed: {
    cs: [
      'Perry: Už mi cuká oko… fakt zaplatí za všechny ty patra?',
      'Jiřík: S každým hovorem je horší! Není tohle další slibotech?',
      'Juve: Jestli zas řekne „zítra“, tak mu ten metr hodím před výtah!',
    ],
    en: [
      'Perry: My eye is twitching… will he really pay for all these floors?',
      'Jiřík: Every call gets worse! Is this another empty promise?',
      'Juve: If he says "tomorrow" one more time, I will lose it!',
    ],
  },
  panicked: {
    cs: [
      'Jiřík: Já na to nemám nervy, Pipape! Co když nám Pokorný nezaplatí ani korunu?!',
      'Perry: Mám pocit, že děláme zadarmo! Moje záda i účet hoří!',
      'Juve: Ruce se mi klepou… dodělejme to rychle a do složky nePokorný s ním!',
    ],
    en: [
      'Jiřík: My nerves are shot, Pipap! What if Pokorný pays us nothing?!',
      'Perry: Feels like we are working for free! My back and wallet hurt!',
      'Juve: My hands are shaking… finish fast and drop him into noPokorný!',
    ],
  },
};

export function pickCrewStressQuote(
  level: CrewStressLevel,
  lang: Lang,
  seed?: number
): string {
  const bank = STRESS_QUOTES[level][lang];
  const idx = seed !== undefined ? Math.abs(seed) % bank.length : Math.floor(Math.random() * bank.length);
  return bank[idx];
}

export function getCrewTaskLabel(id: CrewWorkerId, step: StepId, lang: Lang): string {
  const map: Record<CrewWorkerId, Record<'prep' | 'lay' | 'finish', { cs: string; en: string }>> = {
    perry: {
      prep: { cs: 'měří pásmem', en: 'measuring' },
      lay: { cs: 'přidržuje pásy', en: 'holding strips' },
      finish: { cs: 'měří sokly', en: 'measuring skirting' },
    },
    jirik: {
      prep: { cs: 'nosí kyblík', en: 'carrying bucket' },
      lay: { cs: 'míchá lepidlo', en: 'mixing glue' },
      finish: { cs: 'podává lišty', en: 'handing strips' },
    },
    juve: {
      prep: { cs: 'kontroluje zdi', en: 'checking walls' },
      lay: { cs: 'vyhlazuje kraje', en: 'smoothing edges' },
      finish: { cs: 'kontroluje spoje', en: 'checking seams' },
    },
  };
  const phase = step === 'grind' || step === 'vacuum' || step === 'primer' ? 'prep' : step === 'layout' || step === 'glue1' || step === 'glue2' ? 'lay' : 'finish';
  return map[id][phase][lang];
}
