import type { CharacterId, Lang, StepId } from './types';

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
      'Kachna na plac, sousedi si dneska dají špunty!',
      'Změř dvakrát, řízni jednou — a ne naopak, Jiříku!',
    ],
    en: [
      'Let us roll, calm and precise.',
      'Bring out the Kachna grinder!',
      'Measure twice, cut once!',
    ],
  },
  goodSeam: {
    cs: [
      'Perry: Ten spoj sedí jak ulitý, ani lupa by ho nenašla!',
      'Jiřík: Listerka zpívá líp než rádio na stavbě!',
      'Juve: Čistší svar jsem neviděl od roku dva tisíce pět!',
      'Perry: Tohle kdyby viděl inspektor, tak nám dá ještě prémie.',
    ],
    en: [
      'Perry: That seam fits like a glove!',
      'Jiřík: The Lister welder sings better than the radio!',
      'Juve: Cleanest weld I have seen in years!',
      'Perry: Even a strict inspector would clap at that.',
    ],
  },
  afterGrind: {
    cs: [
      'Perry: Krásně vybroušeno, hladké jak dětská prdelka!',
      'Jiřík: Kachna to vzala bez milosti, jdeme vysávat!',
      'Juve: Prach už si dělá vlastní mrak, rychle s vysavačem!',
      'Perry: Jestli tohle není rovina, tak už nevěřím vodováze.',
    ],
    en: [
      'Perry: Smoothly ground, ready to shine!',
      'Jiřík: Kachna tore right through, time to vacuum!',
      'Juve: Dust is building its own cloud, grab the vac!',
      'Perry: Flat enough to play marbles on.',
    ],
  },
  afterVacuum: {
    cs: [
      'Juve: Ani smítko prachu — mohli bychom tu prostřít nedělní oběd!',
      'Perry: Vysáto dočista, jde se penetrovat!',
      'Jiřík: Vysavač to přežil, i když se z něj na chvíli zakouřilo.',
      'Juve: Čistota jak v lékárně, dobrá práce, Pipape!',
    ],
    en: [
      'Juve: Not a speck of dust left!',
      'Perry: Vacuumed spotless, ready for primer!',
      'Jiřík: The vacuum survived — barely!',
      'Juve: Clean as a whistle, nice work Pipap!',
    ],
  },
  afterPrimer: {
    cs: [
      'Jiřík: Penetrace pěkně sedí, podklad pije jak po noční šichtě!',
      'Perry: Super, jen si nikdo nešlápněte do rohu, ať tam nemáme boty.',
      'Juve: Teď můžeme nařezat a rozložit všechny pásy!',
      'Jiřík: Voní to tady jak po velký rekonstrukci.',
    ],
    en: [
      'Jiřík: Primer dried evenly, subfloor drinks it up!',
      'Perry: Great, just nobody step in the wet corner!',
      'Juve: Time to cut and lay all the strips!',
      'Jiřík: Smells like real craftsmanship now.',
    ],
  },
  afterLayout: {
    cs: [
      'Perry: 4 pásy před výtahy a 4 v chodbičkách sedí na milimetr!',
      'Juve: Skvěle rozloženo, skoro žádný odpad — majitel by měl radost!',
      'Jiřík: Konečně to začíná vypadat jako pořádná chodba.',
      'Perry: Přeložit půlky a jedem lepidlo!',
    ],
    en: [
      'Perry: 4 strips by the lifts and 4 in the wings fit cleanly!',
      'Juve: Nice layout, barely any waste!',
      'Jiřík: Finally looks like a proper corridor.',
      'Perry: Fold back the halves and glue away!',
    ],
  },
  afterGlue: {
    cs: [
      'Perry: Obě půlky jsou přeložené a natřené — teď už jen vyválcovat!',
      'Jiřík: Lepidlo drží rovnoměrně… i na mých kalhotách!',
      'Juve: Rychle než to přischne, žádný dlouhý pauzy na kafe!',
      'Perry: Takhle natřenou chodbu by nám záviděla půlka města.',
    ],
    en: [
      'Perry: Both folded halves are glued, ready to roll out!',
      'Jiřík: Glue spreads evenly… mostly on my pants too!',
      'Juve: Fast before it dries, no long coffee breaks!',
      'Perry: Half the town would envy this glue job.',
    ],
  },
  afterSkirting: {
    cs: [
      'Juve: Sokly nalepené rovně jak podle pravítka!',
      'Perry: Čistě zaříznuto a přilepeno, hotová nádhera!',
      'Jiřík: Konec, balíme! Nebo ještě jednou zkontrolujem rohy?',
      'Juve: Ani milimetr škvíry — to je podpis mistra podlaháře!',
    ],
    en: [
      'Juve: Skirting glued straight as a ruler!',
      'Perry: Cleanly cut and glued, looks sharp!',
      'Jiřík: All done, pack it up!',
      'Juve: Not a millimeter gap — master floorer signature!',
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
      'Jiřík: Pozor na odřezky, ať z toho není konfety!',
      'Juve: Zkus otočit pásy, ušetříme metry i nervy.',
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
    cs: ['Tip na závod: najezdi na kačákách hladce bez narážení, schody ale běhej po svých!'],
    en: ['Race tip: glide smoothly on knee-rollers, but run stairs on your feet!'],
  },
};

const recentQuotes: string[] = [];

export function pickQuote(category: keyof typeof QUOTES, lang: Lang, seed?: number): string {
  const bank = QUOTES[category]?.[lang] ?? QUOTES.stepStart[lang];
  if (seed !== undefined) return bank[Math.abs(seed) % bank.length];
  const fresh = bank.filter((q) => !recentQuotes.includes(q));
  const pool = fresh.length > 0 ? fresh : bank;
  const chosen = pool[Math.floor(Math.random() * pool.length)];
  recentQuotes.push(chosen);
  if (recentQuotes.length > 5) recentQuotes.shift();
  return chosen;
}

export function pickStepQuote(step: StepId, lang: Lang, seed?: number): string {
  switch (step) {
    case 'grind': return pickQuote('afterGrind', lang, seed);
    case 'vacuum': return pickQuote('afterVacuum', lang, seed);
    case 'primer': return pickQuote('afterPrimer', lang, seed);
    case 'layout': return pickQuote('afterLayout', lang, seed);
    case 'glue1':
    case 'glue2': return pickQuote('afterGlue', lang, seed);
    case 'weld': return pickQuote('goodSeam', lang, seed);
    case 'skirting': return pickQuote('afterSkirting', lang, seed);
  }
}

export function getStorySummary(lang: Lang): string {
  if (lang === 'en') {
    return 'Pipap (blond dreads, orange workwear) works with short-haired buddies Perry, Jiřík and Juve. Short, stocky, black-haired Mr. Pokorný keeps delaying pay and holds the Lister welder. On his third chance Pokorný struck out into the "noPokorný" folder — and 15 years later a neighbor recognized the exact same number. Any resemblance is purely coincidental.';
  }
  return 'Pipap (blond dredy, oranžové oblečení) pracuje s krátkovlasými kolegy Perrym, Jiříkem a Juvem. Malý, tlustý, černovlasý pan Pokorný sliboval peníze a držel listerku. Po třetí šanci utřel a skončil ve složce „nePokorný“ — po 15 letech ho podle stejného čísla poznal i soused. Jakákoli podobnost příběhu a jmen je čistě náhodná.';
}
