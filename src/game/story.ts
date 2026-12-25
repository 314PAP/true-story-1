import type { CharacterId, Lang } from './types';

export interface CharacterMeta {
  id: CharacterId;
  name: string;
  color: string;
  accent: string;
}

export const CHARACTERS: Record<CharacterId, CharacterMeta> = {
  pipap: { id: 'pipap', name: 'Pipap', color: '#f5a623', accent: '#3d2817' },
  perry: { id: 'perry', name: 'Perry', color: '#2cb5a0', accent: '#1d4d46' },
  jirik: { id: 'jirik', name: 'Jiřík', color: '#58a6ff', accent: '#1e3a5f' },
  juve: { id: 'juve', name: 'Juve', color: '#d482ff', accent: '#42205a' },
  pepa: { id: 'pepa', name: 'Pepa', color: '#8bd46e', accent: '#284a1c' },
  pokorny: { id: 'pokorny', name: 'Pan Pokorný', color: '#e25b4b', accent: '#1a1c20' },
  grandma: { id: 'grandma', name: 'Babička', color: '#f0b8c9', accent: '#6d4450' },
  couple: { id: 'couple', name: 'Mladý pár', color: '#7dd3fc', accent: '#264653' },
  manager: { id: 'manager', name: 'Správce', color: '#cbd5e1', accent: '#334155' },
};

type QuoteBank = Record<string, { cs: string[]; en: string[] }>;

export const QUOTES: QuoteBank = {
  stepStart: {
    cs: [
      'Jdeme na věc, v klidu a přesně.',
      'Kachna na plac, prach bude lítat!',
      'Změř dvakrát, řízni jednou.',
    ],
    en: [
      'Let us roll, calm and precise.',
      'Bring out the Kachna grinder!',
      'Measure twice, cut once.',
    ],
  },
  goodSeam: {
    cs: [
      'Perry: Ten spoj sedí jak ulitý!',
      'Jiřík: Listerka zpívá jak po másle!',
      'Juve: To je čistá práce, Pipape!',
    ],
    en: [
      'Perry: That seam fits like a glove!',
      'Jiřík: The Lister welder sings smoothly!',
      'Juve: Clean craftsmanship, Pipap!',
    ],
  },
  afterGrind: {
    cs: [
      'Perry: Krásně vybroušeno, podklad je jak zrcadlo!',
      'Jiřík: Kachna jela jak po másle, můžeme vysávat!',
    ],
    en: [
      'Perry: Smoothly ground, the subfloor is ready!',
      'Jiřík: Kachna ran smoothly, time to vacuum!',
    ],
  },
  afterVacuum: {
    cs: [
      'Juve: Ani smítko prachu, čistota jak v obýváku!',
      'Perry: Vysáto dočista, jde se penetrovat!',
    ],
    en: [
      'Juve: Not a speck of dust left!',
      'Perry: Vacuumed spotless, ready for primer!',
    ],
  },
  afterPrimer: {
    cs: [
      'Jiřík: Penetrace pěkně sedí, podklad je ready!',
      'Pepa: Super, teď můžeme nařezat a položit pásy!',
    ],
    en: [
      'Jiřík: Primer dried evenly, subfloor is ready!',
      'Pepa: Great, time to cut and lay the strips!',
    ],
  },
  afterLayout: {
    cs: [
      'Pepa: 4 pásy před výtahy a 4 v chodbičkách sedí přesně!',
      'Juve: Skvěle rozloženo, skoro žádný odpad!',
    ],
    en: [
      'Pepa: 4 strips by the lifts and 4 in the wings fit cleanly!',
      'Juve: Nice layout, barely any waste!',
    ],
  },
  afterGlue: {
    cs: [
      'Perry: Obě půlky jsou přeložené a natřené, stačí vyválcovat!',
      'Jiřík: Lepidlo drží rovnoměrně po celé chodbě!',
    ],
    en: [
      'Perry: Both folded halves are glued, ready to roll out!',
      'Jiřík: Glue spread evenly across the whole corridor!',
    ],
  },
  afterSkirting: {
    cs: [
      'Juve: Sokly nalepené rovně jak podle pravítka!',
      'Perry: Čistě zaříznuto a přilepeno, hotová nádhera!',
    ],
    en: [
      'Juve: Skirting glued straight as a ruler!',
      'Perry: Cleanly cut and glued, looks sharp!',
    ],
  },
  pokornyCall: {
    cs: [
      'Pozor, Pokorný volá! Nech se vyrušit jen minimálně!',
      'Pokorný: Peníze budou zítra, slibuju!',
      'Pokorný: Hele, a nešlo by to dneska ještě posunout o půl metru?',
      'Pokorný: Tu listerku ti dovezu hned po víkendu, fakt!',
    ],
    en: [
      'Careful, Pokorný is calling! Stay cool!',
      'Pokorný: Money will arrive tomorrow, I promise!',
      'Pokorný: Hey, could we shift the layout half a meter?',
      'Pokorný: I will return your Lister welder next week, promise!',
    ],
  },
  wasteWarn: {
    cs: [
      'Jiřík: Pozor na odřezky, ať neztratíme materiál!',
      'Juve: Zkus otočit pásy, ušetříme metry.',
    ],
    en: [
      'Jiřík: Watch the offcuts so we do not waste vinyl!',
      'Juve: Try rotating strips to save meters.',
    ],
  },
  grandmaIntro: {
    cs: ['Babička: Uvařila jsem ti kafe, chlapče, ať ti jde práce od ruky.'],
    en: ['Grandma: I brewed fresh coffee for you so the job goes smoothly.'],
  },
  coupleIntro: {
    cs: ['Mladý pár: Stěhujeme se za hodinu, prosím ať to lítá!'],
    en: ['Young Couple: We move in an hour, please make it quick!'],
  },
  managerIntro: {
    cs: ['Správce: Panelák má tři dny na celou U-chodbu. Kontroluju každý spoj.'],
    en: ['Manager: The tower has 3 days for the whole U-corridor. I check every seam.'],
  },
  bossIntro: {
    cs: ['Pan Pokorný: Bez smlouvy a listerky nic nezmůžeš! Uvidíme, co máš!'],
    en: ['Mr. Pokorný: Without the contract or welder you have nothing!'],
  },
  bossWin: {
    cs: ['Pipap: Třetí šance, med kolem huby — ale tentokrát jsi utřel! Složka „nePokorný“ je kompletní.'],
    en: ['Pipap: Third chance, sweet talk — this time you lost! The "noPokorný" folder is complete.'],
  },
  crystalFound: {
    cs: ['Pipap: Našel jsem svůj ztracený krystal v trávě u karavanu! Štěstí na celý den!'],
    en: ['Pipap: Found my lost crystal in the grass by the caravan! Luck for the whole day!'],
  },
  pepaTip: {
    cs: ['Pepa: Tip od kámoše — najezdi na kačákách hladce bez narážení, schody ale běhej po svých!'],
    en: ['Pepa: Buddy tip — glide smoothly on knee-rollers, but run stairs on your feet!'],
  },
};

export function pickQuote(category: keyof typeof QUOTES, lang: Lang, seed?: number): string {
  const bank = QUOTES[category]?.[lang] ?? QUOTES.stepStart[lang];
  const idx = seed !== undefined ? Math.abs(seed) % bank.length : Math.floor(Math.random() * bank.length);
  return bank[idx];
}

export function pickStepQuote(step: import('./types').StepId, lang: Lang, seed?: number): string {
  switch (step) {
    case 'grind':
      return pickQuote('afterGrind', lang, seed);
    case 'vacuum':
      return pickQuote('afterVacuum', lang, seed);
    case 'primer':
      return pickQuote('afterPrimer', lang, seed);
    case 'layout':
      return pickQuote('afterLayout', lang, seed);
    case 'glue1':
    case 'glue2':
      return pickQuote('afterGlue', lang, seed);
    case 'weld':
      return pickQuote('goodSeam', lang, seed);
    case 'skirting':
      return pickQuote('afterSkirting', lang, seed);
  }
}

export function getStorySummary(lang: Lang): string {
  if (lang === 'en') {
    return 'Pipap (blond dreads, orange workwear) works with bald buddies Perry and Juve, Jiřík, and friend Pepa (brown dreads). Short, stocky, black-haired Mr. Pokorný keeps delaying pay and holds the Lister welder. On his third chance Pokorný struck out into the "noPokorný" folder — and 15 years later a neighbor recognized the exact same number. Any resemblance is purely coincidental.';
  }
  return 'Pipap (blond dredy, oranžové oblečení) pracuje s plešatými pomocníky Perrym a Juvem, Jiříkem a kámošem Pepou (hnědé dredy). Malý, tlustý, černovlasý pan Pokorný sliboval peníze a držel listerku. Po třetí šanci utřel a skončil ve složce „nePokorný“ — po 15 letech ho podle stejného čísla poznal i soused. Jakákoli podobnost příběhu a jmen je čistě náhodná.';
}
