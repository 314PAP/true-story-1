import type { Lang } from './types';
import { CS } from './i18nCs';
import { EN } from './i18nEn';

export type DictKey = keyof typeof CS;

export function t(lang: Lang, key: DictKey): string {
  return (lang === 'en' ? EN[key] : CS[key]) ?? CS[key];
}

export function stepTitleKey(step: string): DictKey {
  const map: Record<string, DictKey> = {
    grind: 'stepGrind',
    vacuum: 'stepVacuum',
    primer: 'stepPrimer',
    layout: 'stepLayout',
    glue1: 'stepGlue1',
    glue2: 'stepGlue2',
    weld: 'stepWeld',
    skirting: 'stepSkirting',
  };
  return map[step] ?? 'stepGrind';
}

export function stepHintKey(step: string): DictKey {
  const map: Record<string, DictKey> = {
    grind: 'hintGrind',
    vacuum: 'hintVacuum',
    primer: 'hintPrimer',
    layout: 'hintLayout',
    glue1: 'hintGlue1',
    glue2: 'hintGlue2',
    weld: 'hintWeld',
    skirting: 'hintSkirting',
  };
  return map[step] ?? 'hintGrind';
}
