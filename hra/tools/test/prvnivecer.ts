// První večer se nesmí dát zaseknout. Pro každý začátek se byt zařídí toutéž funkcí jako ve hře, postava se postaví ke svíčce
// a krok za krokem se hledá cesta stejně, jako když hráč klikne: svíčka, kamna, okno, skříně, dveře, schody, pojistky a zpátky k rádiu.
import '../../src/game/mesto';
import * as THREE from 'three';
import { newSave, S, setS } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { POV } from '../../src/data/postava';
import { Game } from '../../src/game/game';
import { fk } from '../../src/game/klice';
import { postav } from '../../src/game/svet';
import { uSvicky } from '../../src/game/uvod';
import { rozvrh } from '../../src/world/pohzed';
import { kRamu } from '../../src/ui/pohlednice';
import { skorapka } from '../../src/world/domy3d';
import type { Estate } from '../../src/world/estate';
import { dlazdiceVeci, Floor } from '../../src/world/interior';
import type { P2 } from '../../src/world/level';

// kreslí se až po tom, co je patro zařízené a mřížka hotová: tady stačí mřížka
(Floor.prototype as any).build = () => {};
/** K čemu musí jít doma dojít kdykoliv, nejen první večer. */
const POTREBA = ['svicka', 'kamna', 'prijimac', 'postel'];

/** Hra bez obrazu: jen to, co potřebuje zařízení bytu a výběr okna. */
function bezObrazu(E: Estate): any {
  const c = S.cities[S.city],
    b = E.blds[c.base.b],
    G: any = Object.create(Game.prototype),
    s = skorapka(b, false),
    m = new THREE.Mesh((s.g as any).build(), new THREE.MeshBasicMaterial()),
    root = new THREE.Group();
  m.position.set(b.x, 0, b.dir ? b.z + b.L : b.z);
  if (b.dir) m.rotation.y = Math.PI / 2;
  root.add(m);
  root.updateMatrixWorld(true);
  const nic = () => {};
  Object.assign(G, {
    city: E,
    view: { root, shells: [{ b, wins: s.wins }] },
    yv: { root: new THREE.Group() },
    units: [],
    street: [],
    skryte: [],
    e: { scene: { add: nic }, lamps: [], timers: [] },
    aura: {},
    bags: nic,
    svitiSi: nic,
    look2: nic
  });
  // patro po zařízení se staví znovu, stejně jako ve hře; jen se nemá co kreslit
  G.rebuild = function () {
    this.floor = patro(this, this.floor.f);
    this.lvl = this.floor.lvl;
  };
  return G;
}
function patro(G: any, f: number): Floor {
  const c = S.cities[S.city],
    { b, sec } = c.base,
    own = new Set<number>(),
    fixed: any = {};
  for (const n of [1, 2]) {
    const k = fk(b, sec, f, n);
    if (!c.own.includes(k)) continue;
    own.add(n);
    if (c.puts[k]) fixed[n] = c.puts[k];
  }
  return new Floor(G.city.blds[b], sec, f, c.seed, { own, fixed, gone: c.gone, kraj: c.kraj, ...G.svetlaPatra(b, sec, f) } as any);
}
/** Tatáž otázka na cestu, jakou položí kliknutí. */
const cesta = (F: Floor, od: P2, kam: P2 | P2[], near: boolean) => F.lvl.mine(() => F.lvl.path(od, kam, { near, shut: true }));
/** Všechna místa, ze kterých se dá dojít na dané místo. */
const dostupne = (F: Floor, kam: P2) =>
  F.lvl.mine(() => {
    const D = new Set([kam.join()]),
      Q: P2[] = [kam];
    for (let q = Q.pop(); q; q = Q.pop())
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const n: P2 = [q[0] + a, q[1] + b];
        if (D.has(n.join()) || !F.lvl.step(...q, a, b, true)) continue;
        D.add(n.join());
        Q.push(n);
      }
    return D;
  });
const okoliBedny = (b: { x: number; z: number; w: number; d: number }) => {
  const T: P2[] = [];
  for (let j = 0; j < b.d; j++) for (let i = 0; i < b.w; i++) T.push([b.x + i, b.z + j]);
  return T;
};

export interface Vysledek {
  zacatku: number;
  /** v jakém pokoji svíčka stojí */ kde: Record<string, number>;
  /** z kolika různých domů a půdorysů se začínalo */ domu: number;
  chyby: string[];
}
/** Projde první večer pro `kolik` světů v každém kraji. */
export function prvniVecer(kolik: number, jen?: { kraj: string; seed: number }): Vysledek {
  const V: Vysledek = { zacatku: 0, kde: {}, domu: 0, chyby: [] },
    domy = new Set<string>();
  for (const [ki, k] of KRAJE_SVAZU.entries()) {
    if (jen && jen.kraj !== k.id) continue;
    for (let i = 0; i < (jen ? 1 : kolik); i++) {
      const seed = jen?.seed ?? 101 + ki * 7 + i * 9973,
        kdo = `${k.id} ${seed}`,
        zle = (t: string) => V.chyby.push(`${kdo}: ${t}`);
      try {
        const c: any = { id: k.start, seed, danger: 1, biome: k.biome, gen: 2, kraj: k.id, vel: 2, base: { b: -1, sec: 0, floor: 0, flat: 1 } };
        for (const q of ['own', 'crew', 'trail', 'tips', 'news']) c[q] = [];
        for (const q of ['houses', 'doors', 'boxes', 'dead', 'stations', 'puts', 'met']) c[q] = {};
        setS(null as any);
        const E = postav(c, true),
          h = (c.base = E.home);
        c.own = [fk(h.b, h.sec, h.floor, h.flat)];
        newSave(
          {
            cls: 'hornik',
            name: 'Z',
            zena: false,
            tvar: { vousy: 'kratke', cepice: 'usanka', odev: 'vatnik' },
            rod: k.id,
            str: [],
            a: { ...POV.hornik.a }
          },
          seed,
          k.start,
          c
        );
        S.uvod = { k: 'tma' };
        const G = bezObrazu(E),
          zarid = () => {
            c.puts = {};
            G.floor = patro(G, h.floor);
            G.lvl = G.floor.lvl;
            G.baseInit(G.floor, c.own[0], h.flat);
          };
        zarid();
        V.zacatku++;
        const typ = zkus(G, zle, domy);
        if (typ) V.kde[typ] = (V.kde[typ] || 0) + 1;
        // které okno se vybere, rozhoduje i to, co roste před domem: proto u části světů svíčka zkusí stát u každého
        if (i * 3 < kolik)
          for (const w of G.view.shells[0].wins.filter((w: any) => w.sec === h.sec && w.floor === h.floor && w.flat === h.flat)) {
            G.view.shells[0].wins = [w];
            zarid();
            zkus(G, t => zle(`u okna ${w.x.toFixed(1)}: ${t}`), domy);
          }
      } catch (e: any) {
        zle(`spadlo: ${e.message} ${String(e.stack).split('\n')[1]?.trim().slice(0, 80)}`);
      }
    }
  }
  V.domu = domy.size;
  return V;
}
/** Projde úvod v jednom zařízeném bytě a vrátí, ve kterém pokoji stojí svíčka. */
function zkus(G: any, zle: (t: string) => void, domy: Set<string>): string | void {
  const F: Floor = G.floor,
    h = S.cities[S.city].base,
    L = F.lvl,
    muj = (r: number) => F.rooms[r]?.flat === h.flat,
    P = (k: string) => F.puts.find(p => (p.k as string) === k && muj(p.room));
  domy.add(F.b.kind + JSON.stringify((F as any).tpl?.rows || F.rooms.map(r => r.type)));
  for (const k of ['svicka', 'kamna', 'prijimac']) if (!P(k)) zle(`v bytě chybí ${k}`);
  const sv = P('svicka'),
    u = uSvicky(G);
  if (!sv || !u) return void zle('u svíčky není kde stát');
  // cestou tam se jde vždycky z místa, kde hráč zrovna skončil
  let ja = u.p;
  const jdi = (co: string, kam: P2 | P2[], near = true, F_ = F) => {
    const c = cesta(F_, ja, kam, near);
    if (!c) return (void zle(`${co}: nedá se dojít z ${ja.join(',')}`), false);
    if (c.length) ja = c[c.length - 1];
    return true;
  };
  const vec = (k: string) => {
    const p = P(k);
    if (p) jdi(k, dlazdiceVeci(p));
  };
  vec('svicka');
  vec('kamna');
  // okno je tam, kde svíčka
  vec('svicka');
  const B = L.boxes.filter(b => G.isStore(b));
  if (B.length < 2) zle(`doma jsou jen ${B.length} skříně`);
  for (const b of B) jdi(b.kind + ' ' + b.id, okoliBedny(b));
  for (const k of POTREBA) vec(k);
  // k fotkám na zdi se dojde, i když pod rámem stojí pohovka nebo skříň
  for (const [i, r] of rozvrh(F, [h.flat], 1).H.slice(0, 12).entries()) {
    const [m] = kRamu({ floor: F, lvl: L, me: { x: ja[0], z: ja[1] } } as any, r);
    if (jdi(`rám ${i + 1}`, m, false) && F.room(...m)?.id !== r.room) zle(`rám ${i + 1}: věší se z jiné místnosti`);
  }
  // odkudkoliv v bytě se dá odejít: kdo si někam došel, nesmí tam zůstat
  const ven = F.down?.at || F.exit?.[1];
  if (!ven) return void zle('z patra není kudy odejít');
  const D = dostupne(F, ven);
  for (const r of F.rooms.filter(r => r.flat === h.flat))
    for (const q of r.cells)
      if (L.free(...q) && !D.has(q.join()) && !cesta(F, q, ven, false)) return void zle(`z místa ${q.join(',')} (${r.type}) se nedá odejít`);
  if (!jdi('schody dolů', ven, false)) return;
  // dolů po schodech k pojistkám a zase zpátky nahoru
  for (let f = h.floor - 1; f >= 0; f--) {
    const D = patro(G, f);
    ja = D.up!.at;
    if (!jdi(f ? `${f}. patro: schody` : 'pojistky u vchodu', f ? D.down!.at : D.exit![1], false, D)) return;
    if (!f) jdi('dveře ven', D.exit![1] || D.exit![0], false, D);
    jdi('zpátky nahoru', D.up!.at, false, D);
    D.dispose();
  }
  ja = ven;
  vec('prijimac');
  F.dispose();
  return F.rooms[sv.room].type;
}
