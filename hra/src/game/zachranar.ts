// Záchranář: komu hráč pomohl na silnici, ten si ho pamatuje. Později ho potká a po jedné prohře ho odveze.
import { S, cesta, dayN } from '../core/state';
import type { Save } from '../core/state';
import { audio } from '../audio/audio';
import { zapis } from './denik';

export interface Zachraneny {
  id: string;
  jm: string;
  /** žena */ f: boolean;
  /** kdy mu hráč pomohl */ d: number;
  /** už se zase potkali na silnici */ vid?: 1;
  /** už hráče vytáhl taky: jsou si kvit */ uz?: 1;
  /** pomohl mu ten, kdo tu velel předtím */ za?: string;
}
/** Víc lidí najednou nikomu nedluží. */
export const NEJVIC = 3;
/** Kdo ještě hráči nic neoplatil. */
export const coDluzi = (s: Pick<Save, 'zachr'> = S): Zachraneny[] => (s.zachr || []).filter(z => !z.uz);
/** Uvízlého potká každý, kdo by mu uměl pomoct, aspoň jednou. Kdo je Záchranář, ten znovu a znovu. */
export const smiPomoct = () =>
  cesta('zachranar')
    ? // kdo má jediný život, tomu dluh nikdo neoplatí: pomáhat může pořád
      (S.tvrdy || coDluzi().length < NEJVIC) && dayN() - Math.max(-9, ...(S.zachr || []).map(z => z.d)) >= 4
    : !S.zachr?.length && Math.max(S.dov.riz, S.dov.var, S.dov.lec) >= 40;
/** Pomohl mu. Vrátí větu do výsledku příhody. */
export function vytahl(c?: { id: string; name: string; f: boolean }): string | void {
  if (!c) return;
  (S.zachr ||= []).push({ id: c.id, jm: c.name, f: c.f, d: dayN() });
  // kdo už je s hráčem vyrovnaný a zase se s ním potkal, na toho se dá zapomenout
  while (S.zachr.length > 8) {
    const i = S.zachr.findIndex(z => z.uz);
    S.zachr.splice(Math.max(0, i), 1);
  }
  zapis('truck', `Na silnici ${S.zena ? 'jsem pomohla' : 'jsem pomohl'}: ${c.name}`);
  return S.tvrdy ? `${c.name} si tě bude pamatovat` : `${c.name} ti dluží: po jedné prohře tě odveze`;
}
/** Potkali se znovu: teď je to on, kdo někoho tahá ven. */
export function potkej(): string | void {
  const z = coDluzi().find(q => !q.vid && dayN() >= q.d + 3);
  if (!z) return;
  z.vid = 1;
  audio.sfx('klakson', { vol: 0.5 });
  setTimeout(() => audio.sfx('klakson', { vol: 0.45 }), 420);
  return z.jm;
}
/** Po prohře: kdo ho odveze. Splatí tím, co mu dluží. */
export function odveze(): Zachraneny | null {
  const z = coDluzi()[0] || null;
  if (z) z.uz = 1;
  return z;
}
