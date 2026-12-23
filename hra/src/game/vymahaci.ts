// POZOR, PROZRAZUJE: dluhy po splatnosti rostou a chodí si pro ně vymahači. Dají se zaplatit, ukecat, obejít i vyhodit.
import type { Hra } from './base';
import { S, dayN, stat } from '../core/state';
import { R } from '../core/rng';
import { VERITEL } from './obchod';
export function denDluhu(G: Hra, N: string[]) {
  const L = (S.dluhy || []).filter(d => d.do < dayN());
  if (!L.length) return;
  for (const d of L) d.kolik = Math.ceil(d.kolik * 1.04);
  const d = L.sort((a, b) => b.kolik - a.kolik)[0];
  if (!R.ch(0.45)) return void N.push('Dluh roste. Vymahači se ptají, kde bydlíš');
  const kolik = Math.ceil(d.kolik),
    n = d.kdo === 'vor' ? 4 : 3;
  const pryc = () => void (S.dluhy = S.dluhy!.filter(x => x !== d));
  G.spust(
    {
      s: {
        id: 'vymahaci',
        kde: ['ulice'],
        ic: 'bandita',
        t: `${VERITEL[d.kdo] || 'Věřitel'} pozdravuje. Je to ${kolik} rublů.`,
        o: [
          { cs: `Zaplatit ${kolik} ₽`, ic: 'coin', p: 100, rub: kolik, ok: { t: 'Přepočítali to dvakrát. Sedí.', fce: pryc } },
          {
            cs: 'Slíbit zítřek',
            ic: 'conv',
            p: 38,
            m: 'talk',
            ok: { t: 'Zítra. Ale vážně zítra.', fce: () => void (d.do = dayN() + 2) },
            no: { t: 'Zítřek nás nezajímá.', boj: ['maroder', n] }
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
    },
    'ulice',
    2600
  );
  stat('vymahaci');
}
