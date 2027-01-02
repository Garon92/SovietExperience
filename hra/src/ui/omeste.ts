// Co o městě vědět, než se v něm usadíš: kolik tu žilo lidí, jak tu mrzne, čím se tu žilo a co z toho bude mít dvůr.
// Jedna tabulka pro cedulku na mapě, kartu cesty i okno stěhování, ať všude stojí totéž.
import { it } from '../core/state';
import { cz } from '../game/obchod';
import { mn } from '../core/rod';
import { misto, jeMale } from '../data/mista';
import { mrazM } from '../data/podnebi';
import { remesloM, klidM, remesloK } from '../data/remesla';
import { KRAJOVA } from '../data/krajove';
import { STAVBY, Stavba } from '../data/vyroba';
import { domov } from '../game/svet';
import { zrychli } from '../game/stehovani';
import { ic, im } from './kit';
import { T } from './rozhovor';

/** Jak se říká městu podle toho, kolik v něm stojí domů. */
export const VELIKOST = ['', 'městečko', 'menší město', 'město', 'velké město', 'milionové město'];
const st = (n: number) => (Math.round(n) < 0 ? '−' : Math.round(n) ? '+' : '') + Math.abs(Math.round(n)) + '°';
const pr = (k: number) => `${k < 0 ? '−' : '+'}${Math.abs(Math.round(k * 100))} %`;
/** „62 tisíc lidí“ */
export const lidiSlovy = (n: number) =>
  n >= 1e6 ? `${cz(Math.round(n / 1e5) / 10)} mil. lidí` : n >= 1000 ? `${mn(Math.round(n / 1000), 'tisíc', 'tisíce', 'tisíc')} lidí` : `${n} lidí`;
type Row = [string, string | number, (1 | -1 | 0)?];
export interface Fakt {
  /** řádek na cedulce */ jm: string;
  ic: string;
  /** krátce do štítku */ cs: string;
  /** celé do cedulky */ cele: string;
  k: 1 | -1 | 0;
  /** vysvětlení: nadpis, věta, řádky, co s tím */ tip: [string, string, Row[]?, string?];
}
export function fakta(id: string): Fakt[] {
  const m = misto(id),
    d = domov(),
    F: Fakt[] = [];
  if (!m) return F;
  const male = jeMale(id),
    z = mrazM(id, m.kraj),
    zd = d && d !== id ? mrazM(d, misto(d)?.kraj) : null,
    r = remesloM(id),
    kl = klidM(id),
    kr = KRAJOVA[m.kraj];
  if (!male && m.lidi)
    F.push({
      jm: 'žilo tu',
      ic: ic('people'),
      cs: lidiSlovy(m.lidi).replace(' lidí', ''),
      cele: lidiSlovy(m.lidi),
      k: 0,
      tip: [
        'Kolik lidí tu žilo',
        'Velké město má víc domů, místa na dvoře a větší obchody. V malém je klid a jedno řemeslo umí líp než kdekoliv jinde.',
        [['domů', m.n]]
      ]
    });
  F.push({
    jm: 'zima a léto',
    ic: ic(z[0] < -18 ? 'cold' : 'sun'),
    cs: `${st(z[0])} / ${st(z[2])}`,
    cele: `${st(z[0])} a ${st(z[2])}`,
    k: 0,
    tip: [
      'Jak tu bývá přes den',
      'V noci je ještě o dost níž.',
      (['zima', 'jaro', 'léto', 'podzim'] as const).map((q, i): Row => [q, st(z[i]), !zd ? 0 : z[i] > zd[i] + 1.5 ? 1 : z[i] < zd[i] - 1.5 ? -1 : 0]),
      zd ? `Doma v zimě ${st(zd[0])}, v létě ${st(zd[2])}.` : ''
    ]
  });
  if (r) {
    const n = zrychli(id);
    F.push({
      jm: r[0].cs.toLowerCase(),
      ic: ic(r[0].ic),
      cs: `${r[0].cs} ${pr(r[1])}`,
      cele: `${r[0].co} ${pr(r[1])}`,
      k: 1,
      tip: [
        'Čím se tu žije: ' + r[0].cs.toLowerCase(),
        `Kdo tu má domov nebo osadu, tomu ${r[0].co} ${r[0].proud ? 'dávají víc proudu' : 'jedou rychleji'}.`,
        [
          [r[0].proud ? 'proudu' : 'rychlost', pr(r[1]), 1],
          ...(n ? [['z tvého dvora pomůže', mn(n, 'stroji', 'strojům', 'strojům'), 1] as Row] : [])
        ],
        'Čím menší město, tím větší rozdíl.'
      ]
    });
  }
  if (kl < 1)
    F.push({
      jm: 'nájezdníků',
      ic: ic('moon'),
      cs: `klid ${pr(kl - 1)}`,
      cele: pr(kl - 1),
      k: 1,
      tip: ['Klid', 'V malém městě o tobě nemá kdo vyprávět. Na dvůr chodí menší tlupy.', [['nájezdníků', pr(kl - 1), 1]]]
    });
  // co má kraj jen pro sebe, to je novinka jen pro toho, kdo odtamtud není
  if (kr && !male && m.kraj !== misto(d || '')?.kraj)
    F.push({
      jm: 'jen v tomhle kraji',
      ic: im(kr.vec),
      cs: '',
      cele: `<span class="mtv">${im(kr.vec)}</span>${it(kr.vec).cs.toLowerCase()}`,
      k: 0,
      tip: [it(kr.vec).cs, 'Jinde se to nekope, nevyrábí ani neprodává.', [['odkud', kr.kde]], `S tím doma: ${kr.doma}.`]
    });
  return F;
}
export const OMSTCSS = `
.omst{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 9px}.omst span{display:inline-flex;align-items:center;gap:5px;min-height:28px;padding:2px 8px 2px 6px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l2);border-radius:3px;font:15px 'PT Mono';letter-spacing:-.03em;color:var(--t1);cursor:help;white-space:nowrap}.omst svg{font-size:18px;color:var(--t2);flex:none}.omst .im{width:24px;height:24px;margin:0 -3px 0 -2px}.omst .d{color:var(--dobre)}.omst .d svg{color:var(--dobre)}
`;
/** Štítky o městě vedle sebe, každý s vysvětlivkou. */
export const stitky = (id: string) =>
  `<div class="omst">${fakta(id)
    .map(f => `<span class="${f.k === 1 ? 'd' : ''}" ${T(f.tip[0], f.tip[1], f.tip[2] as any, f.tip[3])}>${f.ic}${f.cs}</span>`)
    .join('')}</div>`;
/** Kolik proudu dá v tomhle městě nový zdroj. */
export const kwTady = (id: string, k: string) => Math.round(Math.abs(STAVBY[k as Stavba]?.kw || 0) * (1 + remesloK(id, k)));
