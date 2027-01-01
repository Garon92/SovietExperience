// Plán města: co je na něm nakreslené nahoře, to klik vybere. Bublina i klik se ptají stejného místa.
import { MESTO } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { S } from '../../src/core/state';
import { dumPodMysi, kusyD, odzadu, vyberCil, vyskaD, type Kus, type Pohled } from '../../src/ui/plan-cil';
import { konec, nova, over } from './svet';

type B = ReturnType<typeof postav>['blds'][0];
let vad = 0,
  domu = 0,
  mest = 0;
const zle = (t: string) => void (vad++ < 12 && over(false, t));
/** Kresba kusu domu tak, jak ji dělá plán: dvě viditelné stěny a střecha. Počítá se tu zvlášť, ne podle hledání pod myší. */
function steny(q: Kus, v: Pohled, C: { w: number; h: number }, zna: boolean) {
  const { w, d, h } = q,
    Q = (a: number, z: number, y = 0): [number, number] => [
      v.W / 2 + v.ox + (a - C.w / 2 - (z - C.h / 2)) * v.k,
      v.H / 2 + 26 + v.oy + (a - C.w / 2 + (z - C.h / 2)) * v.k * v.YS - y * v.k * v.HS
    ],
    [x, X, z, Z] = [q.x, q.x + w, q.z, q.z + d];
  if (!zna) return { Q, L: [[Q(x, z), Q(X, z), Q(X, Z), Q(x, Z)]] };
  return {
    Q,
    L: [
      [Q(x, Z), Q(X, Z), Q(X, Z, h), Q(x, Z, h)],
      [Q(X, Z), Q(X, z), Q(X, z, h), Q(X, Z, h)],
      [Q(x, z, h), Q(X, z, h), Q(X, Z, h), Q(x, Z, h)]
    ]
  };
}
const uvnitr = (P: [number, number][], px: number, py: number) => {
  let o = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++)
    if (P[i][1] > py !== P[j][1] > py && px < ((P[j][0] - P[i][0]) * (py - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]) o = !o;
  return o;
};
const { G } = nova('norilsk', 4242);
G.ui.toast = () => {};
const POHLEDY = [
  [0.56, 0.92, 4.2],
  [0.56, 0.92, 2.2],
  [0.64, 0.77, 9]
];
for (const id of Object.keys(MESTO)) {
  const C = postav((S.cities[id] ||= nove(id)), false);
  if (!C.blds.length) continue;
  mest++;
  const P = odzadu(C.blds);
  for (const [n, [YS, HS, k]] of POHLEDY.entries()) {
    const v: Pohled = { k, ox: 37, oy: -21, W: 1400, H: 880, YS, HS },
      // co hráč ještě nezná, je jen čárkovaný půdorys
      zna = (b: number) => n !== 1 || b % 3 > 0,
      // pobořený dům se kreslí po vchodech, každý tak vysoký, kolik z něj zbylo
      K = P.flatMap(b => kusyD(b).map(q => ({ b, h: q.h, sec: q.sec, ...steny(q, v, C, zna(b.id)) }))),
      nahore = (x: number, y: number) => K.findLast(q => q.L.some(p => uvnitr(p, x, y)))?.b,
      // na hraně dvou domů rozhoduje zlomek bodu, to se nezkouší
      jiste = (x: number, y: number) => {
        const b = nahore(x, y);
        return [-1.6, 1.6].every(a => [-1.6, 1.6].every(c => nahore(x + a, y + c) === b)) ? b : null;
      };
    for (const b of P) {
      const { Q } = K.find(q => q.b === b)!,
        w = b.dir ? b.D : b.L,
        d = b.dir ? b.L : b.D;
      let U = 0;
      b.tpl.forEach((t, sec) => {
        const tw = t.rows[0].length,
          h = !zna(b.id) ? 0 : (K.find(q => q.b === b && q.sec === sec)?.h ?? vyskaD(b)),
          [x, y] = b.dir ? Q(b.x + w / 2, b.z + d - U - tw / 2, h) : Q(b.x + U + tw / 2, b.z + d / 2, h),
          ma = jiste(x, y);
        U += tw;
        if (ma === null) return;
        const D = dumPodMysi(C, v, zna, x, y);
        domu++;
        if (D?.b !== ma?.id) zle(`${id}: na střeše č. ${b.no} je nahoře č. ${ma?.no}, plán ale vybere č. ${C.blds[D?.b ?? -1]?.no}`);
        else if (ma === b && D!.sec !== sec) zle(`${id}: nad ${sec + 1}. vchodem č. ${b.no} vybere plán ${D!.sec + 1}. vchod`);
        // tečka cizího vchodu poblíž nesmí domu klik vzít
        const V = C.entries
            .filter(e => zna(e.b))
            .map(en => {
              const [X, Y] = Q(en.out[0] + 0.5, en.out[1] + 0.5);
              return { en, d: Math.hypot(X - x, Y - y), znak: false };
            }),
          blizko = V.some(q => q.d < 8);
        for (const prst of [false, true]) {
          const z = vyberCil(undefined, [], V, () => D, x, y, prst);
          if (!blizko && z.b !== D?.b) zle(`${id}: číslo ${b.no} ${prst ? 'prstem' : 'myší'} vybere cizí vchod`);
        }
      });
    }
  }
}
// pořadí: špendlík, jméno, tečka vchodu, dům, a teprve pak okolí vchodu
const dum = () => ({ b: 7, sec: 1 }),
  nic = () => null,
  T = (d: number, znak = false) => [{ en: 'v', d, znak }],
  R = (a: object) => JSON.stringify(a);
for (const [co, ma, cs] of [
  [vyberCil('m', [{ r: [0, 0, 9, 9], b: 3 }], T(1), dum, 5, 5), { m: 'm' }, 'špendlík je nahoře'],
  [vyberCil(undefined, [{ r: [0, 0, 9, 9], m: 'trh' }], T(1), dum, 5, 5), { m: 'trh' }, 'klik na jméno místa vede na to místo'],
  [vyberCil(undefined, [{ r: [0, 0, 9, 9], b: 3 }], T(1), dum, 5, 5), { b: 3 }, 'klik na jméno domu vybere ten dům, i když leží přes jiný'],
  [vyberCil(undefined, [{ r: [0, 0, 9, 9], b: 7 }], T(1), dum, 5, 5), { b: 7, sec: 1 }, 'jméno nad vchodem vybere ten vchod'],
  [vyberCil(undefined, [], T(6), dum, 5, 5), { en: 'v' }, 'tečka vchodu leží na domě'],
  [vyberCil(undefined, [], T(12), dum, 5, 5), { b: 7, sec: 1 }, 'vedle tečky už platí dům'],
  [vyberCil(undefined, [], T(12, true), dum, 5, 5), { en: 'v' }, 'odznak úkolu je větší než tečka'],
  [vyberCil(undefined, [], T(15), nic, 5, 5), { en: 'v' }, 'na volné ploše stačí být u vchodu blízko'],
  [vyberCil(undefined, [], T(25), nic, 5, 5), {}, 'daleko od vchodu myš nic nevybere'],
  [vyberCil(undefined, [], T(25), nic, 5, 5, true), { en: 'v' }, 'prst smí být od vchodu dál'],
  [vyberCil(undefined, [], T(25), dum, 5, 5, true), { b: 7, sec: 1 }, 'ani prst nevybere cizí vchod přes dům']
] as [object, object, string][])
  over(R(co) === R(ma), `${cs}: ${R(co)}`);
over(domu > 5000, `málo míst na plánu: ${domu}`);
over(!vad, `${vad} špatně vybraných domů`);
console.log(`plán: ${mest} měst, ${domu} míst na střechách, ${vad} vad`);
konec();
