// Placení u pultu: kolik to stojí v tom, co tu berou, kolik zůstane na dluh a proč to nejde. Na trhu i v depu stejně.
import { S } from '../core/state';
import * as O from '../game/obchod';
import { misto } from '../data/mista';
import type { Ui } from './ui';

/** Částka: kde rubly neberou, je to jen hodnota zboží. */
export const castka = (v: number) => O.cz(v) + (O.smena() ? '' : ' ₽');
/** Kam půjdou peníze z výkupu: na ruku, nebo na účet, který platí jen tady. Píše se to dřív, než hráč něco prodá. */
export const vyplatou = () =>
  O.smena()
    ? `Rubly tu neberou. Připíšou ti to na účet a utratíš ho jen tady: ${misto(S.city.replace('~vlak', ''))?.cs || 'v tomhle městě'}.`
    : 'Dostaneš hned na ruku.';
/** Co se ptá tlačítko, než se prodá doopravdy. */
export const opravdu = (co = 'prodat') => `Opravdu ${co}?${O.smena() ? ' Jen na účet tady' : ''}`;
/** Jak se cena zaplatí: stejná kontrola, jakou pak udělá pult. Dluh je vidět dřív, než se klikne. */
export function zapl(c: number): { jde: boolean; t: string; r: any[] } {
  const { jde, dluh } = O.zaplatim(c);
  return {
    jde,
    t: jde
      ? dluh
        ? 'Dáš, co máš. Zbytek vrátíš s přirážkou do sedmi dnů, na trhu v záložce Dluhy.'
        : ''
      : O.smena()
        ? 'Rubly tu neberou. Nejdřív jim něco prodej, na trhu v záložce Výkup vezmou i věci z batohu.'
        : 'Na to nemáš peníze.',
    r: [['zaplatíš', dluh ? O.hotove(O.naUctu()) + ' ₽' : castka(c), jde ? 0 : -1], ...(dluh ? [['na dluh', O.cz(dluh) + ' ₽', -1]] : [])]
  };
}
/** Totéž do nápisu na tlačítku, když tržiště není po ruce: „80 ₽“, nebo „40 ₽ teď, 46 ₽ do 7 dní“. */
export const zaKolik = (c: number) => {
  const { dluh } = O.zaplatim(c);
  return dluh ? `${O.hotove(O.naUctu())} ₽ teď, ${O.cz(dluh)} ₽ do 7 dní` : castka(c);
};
/** Nákup; když při něm vznikl dluh, řekne kolik a do kdy. */
export function sDluhem<X>(ui: Ui, f: () => X): X {
  const k = (S.dluhy || []).length,
    r = f(),
    d = S.dluhy?.[k];
  if (r && d) ui.toast(`Na dluh ${O.cz(d.kolik)} ₽. Vrať to do sedmi dnů`, 'papir', -1);
  return r;
}
