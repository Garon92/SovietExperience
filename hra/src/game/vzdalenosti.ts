// Jak daleko je co od čeho: po zemi, kolem Kaspiku a přívozem. Totéž číslo platí pro mapu, tržiště, zápisník i rádio.
import { um } from '../core/state';
import { kMestu, misto } from '../data/mista';

// ——— vzdálenosti ———
const RAD = Math.PI / 180;
/** Po silnici mezi dvěma místy, i malými. */
export function kmM(a: string, b: string): number {
  const A = misto(a),
    B = misto(b);
  if (!A || !B || a === b) return 0;
  const q = Math.sin(((B.lat - A.lat) * RAD) / 2) ** 2 + Math.cos(A.lat * RAD) * Math.cos(B.lat * RAD) * Math.sin(((B.lon - A.lon) * RAD) / 2) ** 2;
  return Math.max(4, Math.round(2 * 6371 * Math.asin(Math.min(1, Math.sqrt(q))) * 1.25));
}
/** Kdo umí jezdit mimo cesty, má to po souši blíž. Totéž číslo platí pro odhad, jízdu i cíle. */
export const mimoCesty = (km: number) => (um('rizTeren') ? Math.round(km * 0.8) : km);
/** Středem Kaspiku: kudy po silnici ani pěšky nevede nic. Zeměpisná délka a šířka od severního břehu na jih. */
const KASPIK: [number, number][] = [
    [49.9, 46.6],
    [50.6, 44.6],
    [50.75, 42.2],
    [51.4, 40.3],
    [51.7, 36.4]
  ],
  /** kde jezdí přívoz: přes Kaspik, na Sachalin, na Kurily a na Novou zemi */ PRIVOZY: [string, string][] = [
    ['baku', 'krasnovodsk'],
    ['sovetskaja-gavan', 'juzno-sachalinsk'],
    ['nikolajevsk-na-amuru', 'ocha'],
    ['juzno-sachalinsk', 'juzno-kurilsk'],
    ['archangelsk', 'belusja-guba'],
    ['amderma', 'belusja-guba']
  ],
  /** kudy se Kaspik objede po severním břehu */ BREH = ['astrachan', 'gurjev'],
  /** města, ke kterým z pevniny po silnici nic nevede */ OSTROV: Record<string, string> = {
    'juzno-sachalinsk': 'sachalin',
    'alexandrovsk-sachalinskij': 'sachalin',
    ocha: 'sachalin',
    'juzno-kurilsk': 'kurily',
    'belusja-guba': 'novazeme'
  },
  /** přívoz za den ujede tolik kilometrů a na rampě se chvíli čeká */ PAROM = 420,
  RAMPA = 0.08;
export { PAROM, RAMPA };
/** Jak se té plavbě říká v rozpisu cesty. */
export const kamPluje = ({ a, b }: { a: string; b: string }) =>
  ({ sachalin: 'na Sachalin', kurily: 'na Kurily', novazeme: 'na Novou zemi' })[OSTROV[b]] || (OSTROV[a] ? 'na pevninu' : 'Baku – Krasnovodsk');
/** Jezdí mezi těmi dvěma přístavy přívoz? */
export const privozMezi = (a: string, b: string) => PRIVOZY.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
/** Kde místo leží na mapě, na které je nejkratší cesta po zeměkouli rovná čára. Střed má u Kaspiku, dosáhne na celý Svaz. */
const narovnej = (lon: number, lat: number): [number, number] => {
  const l = (lon - 50.8) * RAD,
    f = lat * RAD,
    s = Math.sin(43 * RAD),
    c = Math.cos(43 * RAD),
    k = s * Math.sin(f) + c * Math.cos(f) * Math.cos(l);
  return [(Math.cos(f) * Math.sin(l)) / k, (c * Math.sin(f) - s * Math.cos(f) * Math.cos(l)) / k];
};
const KASPIK_R = KASPIK.map(p => narovnej(...p)),
  ROVNE = new Map<string, [number, number]>();
const rovne = (id: string) => {
  let p = ROVNE.get(id);
  if (!p) ROVNE.set(id, (p = narovnej(misto(id)!.lon, misto(id)!.lat)));
  return p;
};
/** Vede nejkratší cesta přes vodu? Z Moldavska na Dálný východ jde severem, i když to na rovné mapě vypadá přes Kaspik. */
const krizi = (a: string, b: string) => {
  const s = (p: [number, number], q: [number, number], r: [number, number]) =>
      Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])),
    P = rovne(a),
    Q = rovne(b);
  return KASPIK_R.some((x, i) => i > 0 && s(P, Q, KASPIK_R[i - 1]) !== s(P, Q, x) && s(KASPIK_R[i - 1], x, P) !== s(KASPIK_R[i - 1], x, Q));
};
/** Dostane se tam po zemi? Místa kolem města patří ke stejnému břehu jako ono. */
const suchou = (a: string, b: string) => a === b || (OSTROV[kMestu(a)] === OSTROV[kMestu(b)] && !krizi(a, b));
/** Kus cesty mezi dvěma místy: kolik kilometrů a jestli na palubě. */
export type Kus = { a: string; b: string; km: number; voda: boolean };
export type PoSousi = { km: number; voda: number; L?: string[]; /** z čeho se cesta skládá, po pořadí */ U?: Kus[] };
/** Nejkratší spojení každého přístavu s každým: po zemi, kde to jde, a jinak přívozem. Přístavy se nehýbou, stačí to jednou. */
let spojPr: { Q: string[]; D: number[][]; K: Kus[][][] } | null = null;
function pristavy() {
  if (spojPr) return spojPr;
  const Q = [...new Set([...PRIVOZY.flat(), ...BREH])],
    K: Kus[][][] = Q.map(a =>
      Q.map(b =>
        a === b
          ? []
          : suchou(a, b)
            ? [{ a, b, km: kmM(a, b), voda: false }]
            : // po vodě je to rovnou
              privozMezi(a, b)
              ? [{ a, b, km: Math.round(kmM(a, b) / 1.12), voda: true }]
              : []
      )
    ),
    D = K.map((R, i) => R.map((L, j) => (i === j ? 0 : L.length ? L[0].km : Infinity)));
  Q.forEach((_, k) =>
    Q.forEach((_, i) =>
      Q.forEach((_, j) => {
        if (D[i][k] + D[k][j] < D[i][j]) ((D[i][j] = D[i][k] + D[k][j]), (K[i][j] = [...K[i][k], ...K[k][j]]));
      })
    )
  );
  return (spojPr = { Q, D, K });
}
/** Cesta po souši: přes Kaspik se jede přívozem, nebo kolem severního břehu, podle toho, co je blíž, na ostrovy jen přívozem.
 *  km = po zemi, voda = na palubě, L = přes která místa. */
export function poSouse(a: string, b: string): PoSousi {
  if (!misto(a) || !misto(b) || suchou(a, b)) return { km: kmM(a, b), voda: 0 };
  const { Q, D, K } = pristavy(),
    od = Q.map(p => (suchou(a, p) ? kmM(a, p) : Infinity)),
    ke = Q.map(p => (suchou(p, b) ? kmM(p, b) : Infinity));
  let min = Infinity,
    I = 0,
    J = 0;
  Q.forEach((_, i) =>
    Q.forEach((_, j) => {
      const d = od[i] + D[i][j] + ke[j];
      if (d < min) [min, I, J] = [d, i, j];
    })
  );
  const U = [{ a, b: Q[I], km: od[I], voda: false }, ...K[I][J], { a: Q[J], b, km: ke[J], voda: false }].filter(q => q.a !== q.b),
    soucet = (v: boolean) => U.reduce((n, q) => n + (q.voda === v ? q.km : 0), 0);
  return { km: soucet(false), voda: soucet(true), L: [a, ...U.map(q => q.b)], U };
}
/** Kolik to je po cestě, kterou ukáže mapa: po zemi, a když to jinak nejde, tak i přívozem. Všude, kde se říká „odsud“, platí tohle. */
export function kmCesty(a: string, b: string): number {
  const s = poSouse(a, b);
  return mimoCesty(s.km) + s.voda;
}
/** Kolik to je i s přívozem člověku, který nic neumí: podle toho se domlouvá cena a lhůta. `dni` = za den po zemi `zaDen` kilometrů. */
export function kmBezne(a: string, b: string, zaDen: number): { km: number; dni: number } {
  const s = poSouse(a, b),
    plavby = (s.U || []).filter(q => q.voda).length;
  return { km: s.km + s.voda, dni: s.km / zaDen + s.voda / PAROM + plavby * RAMPA };
}
