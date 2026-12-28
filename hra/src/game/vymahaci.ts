// POZOR, PROZRAZUJE: dluhy po splatnosti rostou a chodí si pro ně vymahači. Dají se zaplatit, ukecat, obejít i vyhodit.
import type { Hra } from './base';
import { S, dayN, stat } from '../core/state';
import { R } from '../core/rng';
import { VERITEL, vyrovnano } from './obchod';
type Dluh = NonNullable<typeof S.dluhy>[number];
/** Úrok po splatnosti: za každý den zvlášť, ať se jede najednou, nebo po kouskách. Který den už je započítaný, drží dluh sám. */
export function rustDluhu() {
  const d1 = dayN();
  for (const d of S.dluhy || []) {
    if (d.do >= d1) continue;
    for (let i = Math.max(d.do, d.ur || 0) + 1; i <= d1; i++) d.kolik = Math.ceil(d.kolik * 1.04);
    d.ur = d1;
  }
}
/** Dluží se to pořád a je to po splatnosti? */
const dluzim = (d: Dluh) => !!S.dluhy?.includes(d) && d.do < dayN() && d.kolik > 0;
/** Vymahači u dveří. Než dojdou, dá se dluh splatit na trhu: pak nepřijdou, a když se změnil, chtějí tolik, kolik je teď. */
function okno(d: Dluh): { s: any; k: any } | null {
  if (!dluzim(d)) return null;
  const kolik = Math.ceil(d.kolik),
    n = d.kdo === 'vor' ? 4 : 3;
  // peníze už si vzali: dluh se zavře stejně, jako by se zaplatil na trhu
  const pryc = () => vyrovnano(d);
  return {
    s: {
      id: 'vymahaci',
      plati: () => dluzim(d) && Math.ceil(d.kolik) === kolik,
      znovu: () => okno(d),
      kde: ['ulice'],
      ic: 'bandita',
      t: `${VERITEL[d.kdo] || 'Věřitel'} pozdravuje. Je to ${kolik} rublů.`,
      o: [
        { cs: 'Zaplatit', ic: 'coin', p: 100, rub: kolik, ok: { t: 'Přepočítali to dvakrát. Sedí.', fce: pryc } },
        {
          cs: 'Slíbit pozítří',
          ic: 'conv',
          p: 38,
          m: 'talk',
          ok: { t: 'Pozítří. Ale vážně pozítří.', fce: () => void (d.do = dayN() + 2) },
          no: { t: 'Pozítří nás nezajímá.', boj: ['maroder', n] }
        },
        {
          cs: 'Půlku hned',
          ic: 'swap',
          p: 60,
          m: 'trade',
          rub: Math.ceil(kolik / 2),
          ok: {
            t: 'Zbytek do týdne.',
            fce: () => {
              d.kolik = Math.floor(kolik / 2);
              d.do = dayN() + 7;
            }
          },
          no: { t: 'Půlku si nech na doktora.', rub: Math.ceil(kolik / 2), boj: ['maroder', n] }
        },
        {
          cs: 'Vyhodit je',
          ic: 'swords',
          p: 100,
          ok: {
            t: 'Tak po zlém.',
            boj: ['maroder', n],
            fce: () => {
              d.kolik = Math.ceil(kolik * 0.8);
              d.do = dayN() + 4;
            }
          }
        }
      ]
    },
    k: {}
  };
}
/** Den s dluhem po splatnosti: naroste a někdy si pro něj přijdou. Po cestě nejvýš jednou, ať trvala jakkoliv dlouho. */
export function denDluhu(G: Hra, N: string[]) {
  rustDluhu();
  const d = (S.dluhy || []).filter(dluzim).sort((a, b) => b.kolik - a.kolik)[0];
  if (!d) return;
  if (!R.ch(0.45)) return void N.push('Dluh roste. Vymahači se ptají, kde bydlíš');
  G.spust(okno(d)!, 'ulice', 2600);
  stat('vymahaci');
}
