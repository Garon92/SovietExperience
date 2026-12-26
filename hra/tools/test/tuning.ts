// Vylepšování vlaku: každý díl jde koupit a namontovat, každý další stupeň je lepší i dražší, všechno je na modelu vidět a cena sedí k tomu, co vlak vydělá.
import { velikost, zapomen } from '../../src/game/mesto';
import { S, setS, newSave } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { AUT } from '../../src/data/auta';
import { IC } from '../../src/ui/icons.gen';
import * as T from '../../src/data/tuning';
import { VAG } from '../../src/data/vagony';
import { cenaSt } from '../../src/game/tuning';

void velikost;
void zapomen;
setS({ cities: {}, city: 'x', seed: 1, zna: [], stats: {}, moc: undefined, dov: { mec: 0 } } as any);
void S;
void newSave;
let zle = 0;
const ok = (o: string, b: boolean, t = '') => {
  if (!b) zle = process.exitCode = 1;
  if (!b || t) console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
};
const LOKO = Object.keys(T.VELIKOST);
/** Kolik vydělá jeden vlak za den, když hráč ceny zná (test:ekonomika); skutečný hráč asi půlku. */
const DEN = 3500;
const ids = new Set<string>();
for (const s of T.SLOTY) {
  ok(`${s.id}: ikona ${s.ic}`, !!(IC as any)[s.ic]);
  s.L.forEach((d, i) => {
    ok(`${d.id}: jen jednou`, !ids.has(d.id));
    ids.add(d.id);
    ok(`${d.id}: krátký popis`, d.t.length <= 70 && d.cs.length <= 26, d.t.length > 70 ? d.t : '');
    for (const [k, n] of d.c) ok(`${d.id}: ${k}`, !!ITEMS[k] && n > 0);
    if (i) ok(`${d.id}: dražší než předchozí stupeň`, d.rub > s.L[i - 1].rub * 1.8 && d.h >= s.L[i - 1].h);
  });
}
for (const t of LOKO) {
  const R = [0, 0, 0],
    N = [0, 0, 0];
  for (const s of T.SLOTY)
    if (!s.ne?.includes(t))
      s.L.forEach((d, i) => {
        R[i] += cenaSt({ t } as any, d).rub;
        N[i]++;
      });
  const dny = R.map((x, i) => x / N[i] / DEN);
  if (t !== 'motorova') {
    ok(`${t}: první stupeň do dne`, dny[0] < 1);
    ok(`${t}: druhý stupeň jeden až tři dny`, dny[1] > 0.8 && dny[1] < 3);
    ok(`${t}: třetí stupeň čtyři až deset dní`, dny[2] > 3.5 && dny[2] < 10);
  }
  ok(
    `${t}: všechno dohromady`,
    true,
    `${R.reduce((a, b) => a + b)} ₽, stroj sám ${AUT[t].cena} ₽, dní na jeden díl ${dny.map(x => x.toFixed(1)).join(' / ')}`
  );
}
// účinky se stupněm nikdy nezhorší
const F: [string, string, (u: string[]) => number, 1 | -1][] = [
  ['rychlost', 'stroj', T.rychlU, 1],
  ['spotřeba', 'nadrz', T.usporaU, -1],
  ['náklad', 'korba', T.korbaU, 1],
  ['teplo', 'kamna', T.teploU, 1],
  ['rána', 'pancir', T.ranaU, -1],
  ['noc', 'svetla', T.nocU, -1],
  ['poruchy', 'odpr', T.poruchU, -1],
  ['kdo vleze dovnitř', 'kulomet', T.zivotU, -1],
  ['houkání', 'pistala', T.houkU, 1],
  ['cestující', 'osv', T.cestU, 1],
  ['klid ve vozech', 'opan', T.klidU, -1],
  ['škoda ve vozech', 'opan', T.skodaU, -1],
  ['palba z vozů', 'ostr', T.palbaU, -1],
  ['kolik jich přijde', 'ostr', T.kolikU, -1]
];
for (const [n, sl, f, sm] of F) {
  const L = [0, 1, 2, 3].map(k => f(T.SLOT[sl].L.slice(0, k).map(x => x.id)));
  ok(n, L.every((x, i) => !i || (x - L[i - 1]) * sm >= 0) && L[3] !== L[0], L.map(x => (+x).toFixed(2)).join(' → '));
}
// ——— od drezíny ke kolosu: každý další vlak je znát v kapse i na kolejích ———
const vse = (t: string, k: number) => {
    let r = 0;
    for (const s of T.SLOTY) if (!s.ne?.includes(t)) s.L.slice(0, k).forEach(d => (r += cenaSt({ t } as any, d).rub));
    return r;
  },
  vuz = (L: string[]) => L.reduce((a, v) => a + VAG[v].cena, 0),
  STUPNE: [string, number, number, number][] = [
    ['drezína a vagon', AUT.motorova.cena * 0.8 + vuz(['sluzba']), 0.5, 2],
    ['pára a tři vagony', AUT.parni.cena * 0.85 + vuz(['sluzba', 'nakladni', 'spaci']) + vse('parni', 1), 7, 14],
    [
      'nafta, šest vagonů, druhý stupeň',
      AUT.vlak.cena * 0.9 + vuz('sluzba nakladni nakladni spaci jidelni dilna'.split(' ')) + vse('vlak', 2),
      30,
      70
    ],
    [
      'obrněnec, devět vagonů, dvě pára navíc',
      AUT.obrneny.cena +
        2 * AUT.parni.cena +
        vuz('sluzba spaci kasarna obranny delovy radio jidelni lekarsky elektrarna'.split(' ')) +
        vse('obrneny', 2),
      70,
      150
    ],
    ['kolos se vším', 4 * AUT.kolos.cena + vuz(Object.keys(VAG)) + vse('kolos', 3), 300, 900]
  ];
STUPNE.forEach(([n, rub, od, po]) =>
  ok(n, rub / DEN > od && rub / DEN < po, `${Math.round(rub)} ₽, ${(rub / DEN).toFixed(1)} dne práce jednoho vlaku`)
);
ok('azbuka', /^[А-ЯЁ0-9 «»\-]+$/.test(T.azbuka('Sněžka Čáp 7')), T.azbuka('Sněžka Čáp 7'));
console.log(zle ? 'Vylepšování vlaku má chyby.' : `V pořádku: ${ids.size} dílů na ${T.SLOTY.length} místech.`);
