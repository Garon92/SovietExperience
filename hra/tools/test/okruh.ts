// Stopa a okruh: kdo si cestou někam zašel, stojí na jejím konci stejně jako ten, kdo šel krok za krokem. Platí to pro konce, kde opravdu
// něco stojí; kde nestojí nic, tam se musí dojít po stopě. A co po dojité stopě zbylo, to se ozve, i když žádná další není.
import { S } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { konecSl, tikSlidy, zaloz } from '../../src/game/slidy';
import { SPD } from '../../src/game/units';
import { znackySlidy } from '../../src/ui/slidy';
import { Ui } from '../../src/ui/ui';
import { konec, nova, over } from './svet';

SPD.sim = false as any;
const KONEC = 'Tady to končí';
function mesto(id: string, seed: number, den: number): any {
  const { G } = nova(id, seed) as any;
  S.t = den * 1440 + 720;
  G.lvl = G.city.lvl;
  G.view = { trail: { stamp() {} }, root: { add() {} }, rechunk() {} };
  G.sees = () => true;
  return G;
}
const na = (G: any, p: [number, number]) => Object.assign(G.me, { x: p[0], z: p[1], px: p[0] + 0.5, pz: p[1] + 0.5 }),
  D = (G: any) => (x: number, z: number) => Math.hypot(x - G.me.x, z - G.me.z),
  nabidka = (G: any) => znackySlidy(G.ui, D(G), () => []).map(q => q.l),
  projdi = (G: any, L: [number, number][]) => {
    for (const p of L) (na(G, p), tikSlidy(G, 0.56));
  };
let vec = 0,
  nic = 0,
  kratsich = 0;
for (const { start } of KRAJE_SVAZU)
  for (const seed of [4242, 777]) {
    const G = mesto(start, seed, 17);
    for (let n = 0; n < 12 && (vec < 60 || nic < 25); n++) {
      delete S.sl;
      for (const k of Object.keys(S.stats)) if (k.startsWith('sl')) delete (S.stats as any)[k];
      if (!zaloz(G)) continue;
      const s0 = JSON.stringify(S.sl),
        L = S.sl!.L as [number, number][],
        cil = L[L.length - 1],
        stoji = !!konecSl()!.k,
        kdo = `${start}/${seed} ${S.sl!.id}`,
        // okruh přes vchod, který leží dost stranou, aby se půlka stopy minula
        oklika = G.city.entries
          .map((e: any) => {
            const a = G.lvl.path(L[0], e.out, { max: 42000 }),
              b = G.lvl.path(e.out, cil, { max: 42000 });
            return a && b && { l: [...a, ...b], n: a.length + b.length };
          })
          .filter(Boolean)
          .sort((a: any, b: any) => a.n - b.n)[0];
      if (!oklika) continue;
      const jdi = (T: [number, number][]) => {
        S.sl = JSON.parse(s0);
        na(G, L[0]);
        S.sl!.jde = 1;
        S.sl!.i = Math.min(8, L.length - 1);
        projdi(G, T);
        return nabidka(G);
      };
      over(jdi(L).includes(KONEC), `${kdo}: po celé stopě nejde skončit`);
      const o = jdi(oklika.l);
      const i = S.sl!.i;
      if (stoji) {
        vec++;
        if (i < L.length - 1) kratsich++;
        over(o.includes(KONEC) && !o.includes('Po stopách'), `${kdo}: okruhem u věci na konci (${i}/${L.length - 1}), nabízí ${o}`);
        // z dálky se na konec sáhnout nedá
        S.sl!.i = Math.min(8, L.length - 1);
        na(G, L[0]);
        if (D(G)(...cil) >= 7 && S.sl!.i < L.length - 1) over(!nabidka(G).includes(KONEC), `${kdo}: konec se nabízí už na začátku`);
      } else {
        nic++;
        over(o.includes(KONEC) === i >= L.length - 1, `${kdo}: na konci nic nestojí, a přesto se pozná bez stopy`);
      }
    }
  }
over(vec > 30 && kratsich > 8 && nic > 8, `málo případů: s věcí ${vec}, zkrácených ${kratsich}, bez věci ${nic}`);
// co po dojité stopě zůstalo stát, k tomu se řekne svoje i beze stopy
let prodano = 0;
for (const { start } of KRAJE_SVAZU.slice(0, 8)) {
  const G = mesto(start, 4242, 4);
  delete S.sl;
  const p = { k: 'trezor', x: G.me.x + 1.5, z: G.me.z + 0.5, ry: 0, seed: 1, sl: 'zk1' } as any;
  G.city.props.push(p);
  S.slz = [{ kl: 'zk1', k: 'trezor', c: S.city, x: p.x, z: p.z, ry: 0, do: 1e12, stav: 'prodany' } as any];
  const ceka = nabidka(G).length;
  Object.assign(G, { skryte: [], schovani: [], visRooms: new Set(), yv: {}, vis: new Uint8Array(G.lvl.w * G.lvl.h).fill(1) });
  Object.assign(G.ui, { st: { on: false }, zar: { on: false } });
  const v = (Ui.prototype as any).scan.call(G.ui).filter((q: any) => q.k.startsWith('slp'));
  over(v.length === ceka, `${start}: v ulici se ozve ${v.length} z ${ceka}`);
  prodano += ceka;
}
over(prodano > 4, `prodaný trezor se neozval nikde (${prodano})`);
konec();
