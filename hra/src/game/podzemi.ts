// POZOR, PROZRAZUJE: podzemí velkých měst. Kudy se dolů leze, co se tam dá spravit, kdo tam žije a co z toho má hráč napořád.
import { strana } from '../core/strana';
import { mn } from '../core/rod';
import { mista } from './misto';
import * as THREE from 'three';
import type { Hra } from './base';
import type { City } from '../core/state';
import type { Estate } from '../world/estate';
import type { Floor } from '../world/interior';
import type { Mood } from '../render/engine';
import type { P2 } from '../world/level';
import { S, add, clamp, cityS, dayN, has, hour, it, mk, stat, dnes, pouzij, maxHp, maSvetlo, nabiti, uber } from '../core/state';
import { DRUHY_P, podzemiM, type DruhP } from '../data/podzemi';
import { hash, R, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { obytny, hloubka, jeDum, sklepPod, dejSklepy } from '../world/domy';
import { najdiMisto, pridej, svetlo } from '../world/pridane';
import { RT_CS, type RT } from '../world/plan';
import { pudorysP, sloupSvetla, vodaMesh, vodyP } from '../world/podzemi';
import { jeMale, obecM } from '../data/mista';
import { maDomov, domov } from './svet';
import { domuPrijde } from './osady';
import { MIN_ZEBRIK } from './adresa';
import { clovekTady } from './people';
import { castice } from './zivot';
import { dejUc, rozsvit, zrusUc } from './ucinky';
import { POLEDNE, slunce, tma } from './nebe';
import { SPD, type Unit } from './units';
import { uspany } from './umim';

export interface Pz {
  /** dům a vchod, ze kterého sklepa se tam sejde */ b: number;
  sec: number;
  /** poklopy na ulici */ p: P2[];
  /** které poklopy jdou zvednout i shora */ o: number[];
  /** kolikátý zkoušený plán chodeb sedí k tomuhle městu */ j?: number;
  /** hráč tam už byl */ byl?: number;
  sv?: 1;
  vo?: 1;
  sr?: 1;
  /** kdy to celé dal do pořádku */ x?: number;
  /** šestidenní období, ve kterém se dole hráč ocitl: dokud neodejde, jsou tu titíž lidé, i kdyby mezitím minula půlnoc */ ob?: number;
  /** místnosti, které už hráč viděl: plán si je pamatuje, i když vyleze nahoru */ vid?: number[];
  /** kdo tu v tu chvíli ještě zbyl: dokud hráč neodejde nahoru, jsou to pořád oni, i po načtení */ zb?: { t: number; L: string[] };
}
/** Velké podzemí pod městem: vchod nad ním je jiný dům, s jinými pojistkami a jinými lidmi. */
export const podMestem = (F?: Floor | null): boolean => !!F?.b.podz && F.f === -2;
/** Stanice a tunely metra. Vestibul nad nimi je jen vchod, kterým hráč zrovna přišel: co se stane dole, to se ho netýká. */
export const vMetru = (F?: Floor | null): boolean => !!F && F.b.stanic != null && F.f < 0;
export const pzTady = (): Pz | undefined => cityS()?.pz;
export const druhTady = () => podzemiM(S.city);
/** Je podzemí města v pořádku a patří k tomuhle druhu? */
export const darPodz = (d: DruhP, mesto = S.city) => {
  const id = obecM(mesto);
  return podzemiM(id) === d && !!S.cities[id]?.pz?.x;
};

// ——— postavit do města ———
const PLANY = new Map<string, ReturnType<typeof pudorysP>>();
/** Kolikrát je město větší než chodby pod ním. */
const ZVETSI = 4;
/** Kde je v plánu schodiště a tři šachty, v pořadí, v jakém dostanou žebříky čísla. */
function sachtyP(t: NonNullable<ReturnType<typeof pudorysP>>): P2[] {
  const m: Record<string, [number, number, number]> = {};
  t.rows.forEach((q, z) =>
    [...q].forEach((ch, x) => {
      if (ch !== '0' && (t.map as Record<string, string>)[ch] !== 'p_sachta') return;
      const a = (m[ch] ||= [0, 0, 0]);
      ((a[0] += x), (a[1] += z), a[2]++);
    })
  );
  const { 0: sch, ...L } = m as any;
  // místnosti se číslují po řádcích, takže i šachty jdou podle toho, která začíná výš
  const poradi = Object.keys(L).sort((a, b) => prvni(t.rows, a) - prvni(t.rows, b));
  return [sch, ...poradi.map(k => L[k])].filter(Boolean).map(([x, z, n]: number[]) => [x / n, z / n]);
}
const prvni = (R: string[], ch: string) => {
  const z = R.findIndex(q => q.includes(ch));
  return z * 1000 + R[z].indexOf(ch);
};
/**
 * Podzemí je zmenšený obraz města: kam vede šachta dole, tam vyleze poklop nahoře, a čím dál, tím dál. Ze zkoušených plánů se vezme
 * ten, který se do města nejlíp vejde a nemá šachty na jedné hromadě.
 */
function planKMestu(d: DruhP, seed: number, E: Estate, od: P2): { j: number; K: P2[] } {
  let naj: { j: number; K: P2[]; s: number } | undefined;
  for (let j = 0; j < 10; j++) {
    const t = planP(d, seed + j * 7919);
    if (!t) continue;
    const [s, ...L] = sachtyP(t);
    if (!s || L.length < 3) continue;
    const V = L.map(q => [q[0] - s[0], q[1] - s[1]] as P2),
      // co by vyšlo za okraj města, to se zastaví u něj: směr zůstane
      K = V.map(([x, z]) => [clamp(od[0] + x * ZVETSI, 7, E.w - 7), clamp(od[1] + z * ZVETSI, 7, E.h - 7)] as P2),
      mimo =
        V.reduce((a, [x, z], i) => a + Math.hypot(K[i][0] - od[0] - x * ZVETSI, K[i][1] - od[1] - z * ZVETSI) / (Math.hypot(x, z) * ZVETSI), 0) / 3,
      B = [[0, 0] as P2, ...V],
      mezi = Math.min(...B.flatMap((a, i) => B.slice(i + 1).map(b => Math.hypot(a[0] - b[0], a[1] - b[1])))),
      sk = Math.min(mezi, 14) * (1.05 - mimo);
    if (!naj || sk > naj.s) naj = { j, s: sk, K };
  }
  return naj || { j: 0, K: [] };
}
const planP = (d: DruhP, seed: number) => {
  const k = d + seed;
  let t = PLANY.get(k);
  if (!t) PLANY.set(k, (t = pudorysP(d, seed)));
  return t;
};
/** Najde dům se sklepem a tři poklopy; podruhé je dá na stejné místo. */
export function postavPodzemi(c: City, E: Estate) {
  const d = podzemiM(c.id);
  if (!d || c.gen !== 2) return;
  let pz = c.pz;
  const maSklep = (i: number) => !!E.blds[i] && obytny(E.blds[i]) && hloubka(E.blds[i]) === 1;
  // v dřevěných městech sklepy nejsou: jeden dům ho dostane, jinak by se dolů nedalo dostat
  if (pz ? !maSklep(pz.b) : !E.blds.some(b => maSklep(b.id))) {
    const b = pz ? E.blds[pz.b] : E.blds.filter(q => obytny(q) && !jeDum(q) && !hloubka(q)).sort((a, q) => a.x + a.z - q.x - q.z)[0];
    if (b && obytny(b)) ((b.pod = [sklepPod(b.kind)]), dejSklepy(b));
  }
  if (!pz) {
    const vlastni = maDomov(c) && maSklep(c.base.b),
      L = E.blds.filter(b => maSklep(b.id)),
      r = rng(hash(c.id + c.seed + 'pz')),
      sx = E.w / 2,
      sz = E.h / 2,
      // dál od středu, ať podzemí něco zkrátí
      b = vlastni
        ? E.blds[c.base.b]
        : L.sort((a, q) => Math.hypot(q.x - sx, q.z - sz) - Math.hypot(a.x - sx, a.z - sz))[r.int(0, Math.min(3, L.length - 1))];
    if (!b) return;
    pz = c.pz = { b: b.id, sec: vlastni ? c.base.sec : 0, p: [], o: [0] };
  }
  const B = E.blds[pz.b];
  if (!B?.pod || !maSklep(pz.b)) return;
  B.podz = { sec: pz.sec, d };
  const vch = E.entries.find(e => e.b === pz!.b && e.sec === pz!.sec)?.out || [E.w / 2, E.h / 2];
  let kotvy: P2[] = [];
  if (pz.p.length < 3) {
    const v = planKMestu(d, c.seed, E, vch);
    pz.j = v.j;
    kotvy = v.K;
  }
  B.pod = [B.pod[0], planP(d, c.seed + (pz.j || 0) * 7919)];
  for (let i = 0; i < 3; i++) {
    const [x, z] = pz.p[i] || kotvy[i] || [E.w / 2, E.h / 2],
      jiny = (a: number, b: number) => pz!.p.some((q, j) => j !== i && Math.hypot(q[0] - a, q[1] - b) < 10),
      m = najdiMisto(E, 'p_poklop', x, z, { max: 90, vyhni: pz.p[i] ? undefined : jiny });
    if (!m) continue;
    pz.p[i] = m;
    pridej(E, 'p_poklop', m[0], m[1], 0, { on: pz.o.includes(i) });
  }
}
/** Druhý poklop, o kterém ví, kdo zná cestu pod městem: ten, který je od známého vchodu nejdál. Zatím se jen najde, neotevře. */
export function druhyPoklop(): { od: number; i: number; p: P2 } | null {
  const pz = pzTady();
  if (!pz) return null;
  const od = pz.o.find(i => pz.p[i]),
    L = pz.p.map((_, i) => i).filter(i => pz.p[i] && !pz.o.includes(i)),
    dal = (i: number) => (od === undefined ? 0 : Math.hypot(pz.p[i][0] - pz.p[od][0], pz.p[i][1] - pz.p[od][1]));
  if (!L.length || od === undefined) return null;
  const i = L.sort((a, b) => dal(b) - dal(a))[0];
  return { od, i, p: pz.p[i] };
}
/** Prozradí, jak ten druhý poklop povolit, a vrátí, odkud kam se tudy projde. */
export function ukazCestu(G: Hra, k = druhyPoklop()): [string, string, P2] | null {
  if (!k) return null;
  otevriPoklop(G, k.i);
  return [kamPoklop(G, k.od), kamPoklop(G, k.i), k.p];
}
/** Přepne poklop na ulici, když ho hráč otevřel zespoda nebo když mu někdo ukázal, jak povolí. */
function otevriPoklop(G: Hra, i: number) {
  const pz = pzTady()!,
    [x, z] = pz.p[i],
    p = G.city.props.find(q => (q.k as string) === 'p_poklop' && q.x === x && q.z === z);
  if (!pz.o.includes(i)) pz.o.push(i);
  if (p) {
    p.on = true;
    svetlo(G.city, p);
    G.view.rechunk(p);
  }
}

// ——— dole ———
interface Dole {
  G: Hra;
  F: Floor;
  d: DruhP;
  pz: Pz;
  g: THREE.Group;
  stoji: THREE.Mesh[];
  tece: THREE.Mesh[];
  sloupy: THREE.Mesh[];
  /** kolik vteřin ještě poběží čerpadlo */ cerpa: number;
  /** voda odtéká druhou cestou: u které věci to hráč pustil */ obch?: string;
  zv: number;
  hluk: number;
  kap: number;
}
let D: Dole | null = null;
export const dole = () => D;
/** Jak se místnosti říká teď: z které už voda zmizela, ta zatopená není. */
export const jmenoMistnosti = (t?: RT): string => (!t ? '' : t === ('p_voda' as RT) && D?.pz.vo ? 'Odčerpaná komora' : RT_CS[t] || '');
const CERPA = 16;
/** Volné místo u důležité věci v podzemí. Napřed ve stejné místnosti: dlaždice za zdí může být za vodou. */
export function mistoU(F: Floor, k: string): P2 | null {
  const b = F.body?.[k];
  if (!b) return null;
  const L: P2[] = [],
    tam = F.room(Math.floor(b[0]), Math.floor(b[1])),
    dal = (p: P2) => Math.hypot(p[0] + 0.5 - b[0], p[1] + 0.5 - b[1]) + (F.room(...p) === tam ? 0 : 99);
  for (let x = -2; x <= 2; x++)
    for (let z = -2; z <= 2; z++)
      if (F.lvl.in(Math.floor(b[0]) + x, Math.floor(b[1]) + z) && F.lvl.free(Math.floor(b[0]) + x, Math.floor(b[1]) + z))
        L.push([Math.floor(b[0]) + x, Math.floor(b[1]) + z]);
  return L.sort((p, q) => dal(p) - dal(q))[0] || null;
}
/** Čím se odsud dá vylézt: schody do sklepa a poklopy, které už povolily. Od nejbližšího; počítá se i s cestou nahoře až k `kam`, tak jak vedou ulice. */
export function vylezyDole(G: Hra, kam?: P2): { i: number; at: P2; p: P2; d: number; /** cesta dole až k němu */ c: P2[] }[] {
  const F = G.floor,
    pz = pzTady();
  if (!podMestem(F) || !pz) return [];
  const en = G.city.entries.find(e => e.b === F!.b.id && e.sec === F!.sec),
    od: P2 = [G.me.x, G.me.z],
    L: { i: number; at: P2; p: P2 }[] = [];
  if (F!.up && en) L.push({ i: -1, at: F!.up.at, p: en.out });
  for (const i of pz.o) {
    const m = pz.p[i],
      u = m && mistoU(F!, 'z' + i);
    if (u) L.push({ i, at: u, p: [Math.round(m[0]), Math.round(m[1]) + 1] });
  }
  const U = G.city.lvl,
    cil: P2 | null = kam ? [Math.floor(kam[0]), Math.floor(kam[1])] : null,
    K = cil && L.length > 1 && U.in(...cil) ? U.mine(() => U.kroky(...cil)) : null,
    nahore = (p: P2) => {
      if (!kam) return 0;
      let n = -1;
      // nad poklopem může stát věc: pak se počítá od pole vedle
      for (let d = 0; K && n < 0 && d < 9; d++) {
        const [x, z] = [p[0] + ((d + 1) % 3) - 1, p[1] + ((Math.floor(d / 3) + 1) % 3) - 1];
        if (U.in(x, z)) n = K[U.i(x, z)];
      }
      // kam se po ulici dojít nedá (stojí tam věc), tam rozhodne vzdušná čára
      return n >= 0 ? n : Math.hypot(kam[0] - p[0], kam[1] - p[1]) + (K ? 400 : 0);
    };
  return L.flatMap(q => {
    const c = q.at[0] === od[0] && q.at[1] === od[1] ? [] : F!.lvl.path(od, q.at, { near: false });
    return c ? [{ ...q, c, d: c.length + nahore(q.p) }] : [];
  }).sort((a, b) => a.d - b.d);
}
/** Kde na ulici by hráč byl, kdyby teď vylezl nejkratší cestou. Venku je to přímo jeho místo. */
export function naUliciBy(G: Hra): P2 {
  const F = G.floor;
  if (!F) return [G.me.px, G.me.pz];
  return vylezyDole(G)[0]?.p || G.city.entries.find(e => e.b === F.b.id && e.sec === F.sec)?.out || [G.me.x, G.me.z];
}
/** Kudy se odsud vyjde na ulici, když se půjde k `kam`: cesta dole, jestli po žebříku, a kde se hráč nahoře objeví. */
export interface Odchod {
  p: P2;
  dole: P2[];
  zebrik: boolean;
}
/** Tentýž východ, kterým pak hráč opravdu vyleze, ať plán města neslibuje jinou cestu. */
export function odchod(G: Hra, kam?: P2): Odchod {
  const v = vylezyDole(G, kam)[0];
  return v ? { p: v.p, dole: v.c, zebrik: v.i >= 0 } : { p: naUliciBy(G), dole: [], zebrik: false };
}
export function opustPodz(/** jen se překresluje, hráč tu zůstává */ prekresli = false) {
  const q = D;
  if (!q) return;
  D = null;
  // kdo dole zbyl, ten se rozejde, až když tu hráč není
  if (!prekresli) {
    delete q.pz.zb;
    delete q.pz.ob;
  }
  // čerpadlo doběhne i bez hráče a platí se za něj stejně. Načetla se mezitím jiná hra? Té se to netýká
  if (q.cerpa > 0 && !q.pz.vo) {
    q.cerpa = 0;
    q.pz.vo = 1;
    if (pzTady() === q.pz) {
      zaVodu(q.G);
      q.G.ui.toast('Čerpadlo doběhlo. Cesta dole je volná', 'water', 1);
    }
  }
  q.g.removeFromParent();
  q.g.traverse((o: any) => {
    o.geometry?.dispose();
    o.material?.dispose?.();
  });
}
/** Patro stojí: přidat vodu a světlo ze šachet. Volá se i po překreslení. */
export function vstupPodz(G: Hra, F: Floor) {
  // překreslilo se patro, na kterém hráč stojí: čerpadlo běží dál
  const tady = !!D && F.f === -2 && D.F.f === -2 && D.F.b.id === F.b.id && D.F.sec === F.sec,
    bezi = tady ? D!.cerpa : 0,
    obch = tady ? D!.obch : undefined;
  if (tady) D!.cerpa = 0;
  opustPodz(tady);
  if (!F.b.podz || F.f !== -2) return;
  const pz = pzTady();
  if (!pz) return;
  for (const i of pz.vid || []) if (F.rooms[i]) F.rooms[i].seen = true;
  const d = F.b.podz.d,
    q: Dole = (D = { G, F, d, pz, g: new THREE.Group(), stoji: [], tece: [], sloupy: [], cerpa: bezi, obch, zv: 3, hluk: 0, kap: 1 });
  G.e.scene.add(q.g);
  // druhá cesta stojí v bočních komorách; kolikrát tam je, tolikrát má vlastní značku
  const o = DRUHY_P[d].obch;
  if (o && F.body)
    F.puts.filter(p => p.k === o.vec && (F.rooms[p.room]?.type as string) === `p_${d}2`).forEach((p, i) => (F.body!['o' + i] = [p.x, p.z, p.ry]));
  if (!SPD.sim) {
    const V = vodyP(F),
      mr = (F as unknown as { mr: { u: any }[] }).mr;
    if (!pz.vo)
      for (const { R: r, c } of V.stoji) {
        const m = vodaMesh(c, F.y + 0.42, d === 'led' ? '#16384c' : d === 'lazne' ? '#1c5a58' : '#122420', mr[r.id]);
        q.stoji.push(m);
        q.g.add(m);
      }
    for (const { R: r, c } of V.tece) {
      const m = vodaMesh(c, F.y + 0.035, '#152621', mr[r.id]);
      q.tece.push(m);
      q.g.add(m);
    }
    const den = clamp(slunce(), 0, 1),
      noc = tma();
    for (let i = 0; i < 3; i++) {
      const b = F.body?.['z' + i];
      if (!b) continue;
      const s = sloupSvetla(b[0], b[1], F.y, noc > 0.6 ? 0x5f7fb0 : 0xdfe6e0, (pz.o.includes(i) ? 0.95 : 0.4) * (0.45 + 0.55 * den));
      s.userData.r = F.room(Math.floor(b[0]), Math.floor(b[1]))?.id;
      q.sloupy.push(s);
      q.g.add(s);
    }
  }
  // zahrada v šachtě žije z denního světla
  const sr = F.body?.srdce;
  if (d === 'karez' && sr && !SPD.sim) {
    const s = sloupSvetla(sr[0], sr[1], F.y, 0xffe9b8, svetloZahrady(), 1.6);
    s.userData.r = F.room(Math.floor(sr[0]), Math.floor(sr[1]) + 2)?.id;
    s.userData.zahrada = 1;
    q.sloupy.push(s);
    q.g.add(s);
  }
  if (!pz.byl) {
    pz.byl = dayN();
    stat('podzemi');
    G.xp(Math.round(60 * (1 + S.lvl * 0.08)));
    if (!SPD.sim) setTimeout(() => D === q && G.ui.banner(DRUHY_P[d].cs, DRUHY_P[d].tx), 500);
  }
}
/** Nálada: po tmě skoro nic, rozsvícené má každé podzemí svoji barvu. */
export function naladaPodz(M: Mood): Mood {
  const q = D;
  if (!q) return M;
  const [sky, gnd, hemI, hazeA] = q.pz.sv ? DRUHY_P[q.d].sv : DRUHY_P[q.d].tma;
  return {
    ...M,
    sky,
    gnd,
    hemI: M.hemI * hemI,
    sun: DRUHY_P[q.d].lampa,
    sunI: q.pz.sv ? 0.5 : 0.16,
    haze: gnd,
    hazeA,
    bg: 0x030303,
    vig: q.pz.sv ? 0.7 : 0.95,
    cold: q.d === 'led' ? 0.24 : 0,
    warm: q.d === 'kolektor' || q.d === 'karez' ? 0.14 : 0.04
  };
}
/** Kolik je dole stupňů; nahoře nic neříká. */
export const teploPodz = (): number | null => (D ? DRUHY_P[D.d].teplo : null);

// ——— kdo tam je ———
/** Po šesti dnech se dole vystřídají lidé i ti druzí. */
const obdobiPodz = () => Math.floor(dayN() / 6);
export function obsadPodz(G: Hra, F: Floor, k: string) {
  const c = G.c,
    pz = pzTady(),
    d = F.b.podz!.d,
    P = DRUHY_P[d],
    zb = pz?.zb,
    tyden = zb ? zb.t : pz ? (pz.ob ??= obdobiPodz()) : obdobiPodz(),
    neni = (uid: string) => !!c.dead[uid] || (!!zb && !zb.L.includes(uid)),
    r = rng(hash(k + c.seed + tyden)),
    // každá tlupa má vlastní los: kdo už padl, ten nesmí po načtení změnit, kdo je tu s ním
    los = (co: string | number) => rng(hash(k + c.seed + tyden + '/' + co)),
    /** kolik jich bylo, když se dole něco opravilo: ti tu zůstanou, i kdyby jich los dal míň */
    bylo = (pre: string) => Math.max(0, ...(zb?.L || []).filter(x => x.startsWith(pre)).map(x => +x.slice(pre.length) + 1 || 0)),
    // u schodů a u žebříků se nečeká: hráč má mít kam sejít
    ex = [F.up?.at, ...[0, 1, 2].map(i => F.body?.['z' + i] as number[] | undefined)].filter(Boolean) as number[][],
    /** místa, která už někdo dostal, i ten, kdo mezitím padl: jeho prázdné místo nesmí posunout ostatní */
    zabrane = new Set<string>(),
    volne = (t: (R: Floor['rooms'][0]) => boolean, dal = 7) =>
      F.rooms
        .filter(t)
        .flatMap(R => R.cells)
        .filter(
          p =>
            F.lvl.free(...p) &&
            !zabrane.has(p.join()) &&
            !ex.some(e => Math.hypot(e[0] - p[0], e[1] - p[1]) < dal) &&
            !G.units.some(u => !u.foe && u.x === p[0] && u.z === p[1])
        );
  if (!pz) return;
  if (pz.x && !zb) {
    // hotové podzemí ožije: sejdou se tu lidé
    for (let i = 0; i < 4; i++) {
      // los padne za každého, i za toho, kdo už tu není: odchod jednoho nesmí změnit, kdo další přišel
      const ctvrty = r.ch(0.5),
        kde = r.f(0, 1),
        id = `${k}:lid${tyden}.${i}`,
        L = volne(R => /^p_.*[23]$/.test(R.type) || R.type === 'p_stroj', 2);
      if (i === 3 && !ctvrty) break;
      if (!L.length || c.met[id] || c.dead[id]) continue;
      G.npc(clovekTady(id, hash(id + c.seed), i === 0), L[Math.floor(kde * L.length)], G.units, F.y);
    }
    return;
  }
  for (const [i, [kdo, a, b]] of P.kdo.entries()) {
    const r = los(i),
      n = Math.max(r.int(a, b), bylo(`${k}:p${tyden}${i}:`)),
      L = volne(R => /^p_.*2$/.test(R.type) || R.type === 'p_stroj' || (R.type as string) === 'p_' + d);
    if (!L.length) break;
    const s = r.pick(L),
      kolem = L.filter(p => Math.hypot(p[0] - s[0], p[1] - s[1]) < 5);
    for (let j = 0; j < n; j++) {
      const uid = `${k}:p${tyden}${i}:${j}`;
      if (!kolem.length) continue;
      const [kde] = kolem.splice(r.int(0, kolem.length - 1), 1);
      zabrane.add(kde.join());
      if (neni(uid)) continue;
      const u = G.foe(kdo, uid, kde, G.units, F.y, 'bloudi', n);
      u.home = L.filter(p => Math.hypot(p[0] - s[0], p[1] - s[1]) < 7);
    }
  }
  // ti, co nevidí: potulují se po chodbách a poslouchají
  const CH = volne(R => (R.type as string) === 'p_' + d || /^p_.*2$/.test(R.type), 10),
    rs = los('slepi'),
    ns = Math.max(rs.int(...P.slepi), bylo(`${k}:s:`));
  for (let i = 0; i < ns && CH.length; i++) {
    const uid = `${k}:s:${i}`;
    const kde = rs.pick(CH);
    if (neni(uid)) continue;
    const u = G.foe('bledy', uid, kde, G.units, F.y, 'bloudi', ns);
    u.home = CH;
  }
  // za vodou hlídá srdce ta nejstarší
  const H = volne(R => (R.type as string) === 'p_' + d + '3', 0),
    uid = k + ':matka';
  if (H.length && !neni(uid) && (!pz.sr || zb)) {
    const pr = G.velitel;
    G.velitel = uid;
    const u = G.foe('bledy', uid, r.pick(H), G.units, F.y, 'bloudi', 1);
    G.velitel = pr;
    u.home = H;
  }
}
const slepi = (G: Hra) => G.units.filter(u => u.foe?.slepy && u.st !== 'mrtvy' && u.side === 'zly');
/** Jak daleko od zdroje hluku se ještě dá hledat místo, kam jít: komora plná vody je velká a stojí se až na jejím kraji. */
const U_HLUKU = [2, 4, 7, 11];
/** Kam se za hlukem dojde: volné místo co nejblíž zdroje, pokaždé jiné. Voda, zavřené dveře ani ten, kdo stojí v cestě, se nepřejdou. */
function zaHlukem(G: Hra, u: Unit, x: number, z: number): P2[] | null {
  const L = G.lvl,
    X = Math.floor(x),
    Z = Math.floor(z);
  let bylo = -1;
  for (const d of U_HLUKU) {
    const M: P2[] = [];
    for (let a = -d; a <= d; a++)
      for (let b = -d; b <= d; b++)
        if (Math.max(Math.abs(a), Math.abs(b)) > bylo && L.free(X + a, Z + b) && !G.occu(X + a, Z + b)) M.push([X + a, Z + b]);
    bylo = d;
    if (!M.length) continue;
    // ve stejné místnosti, ne za zdí. Napřed na náhodné místo, ať se u zdroje nesejdou v řadě, a když tam cesta není, kamkoliv poblíž
    const tu = M.filter(p => G.floor?.room(...p) === G.floor?.room(X, Z));
    for (const C of [tu.length ? [R.pick(tu)] : [], tu, M]) {
      if (!C.length) continue;
      const p = L.path([u.x, u.z], C, { shut: true, busy: G.occu });
      if (p) return p;
    }
  }
  return null;
}
/** Hluk, který se rozlehne po celém podzemí: kdo slyší, jde za ním. Souřadnice můžou být i uprostřed stroje. */
export function hluk(G: Hra, x: number, z: number, r = 60) {
  for (const u of slepi(G)) {
    if ((u.honi || 0) > 0 || Math.hypot(u.x - x, u.z - z) > r || uspany(u)) continue;
    const cil = u.path.at(-1) || ([u.x, u.z] as P2),
      uz = u.slys > 0 && Math.hypot(cil[0] - x, cil[1] - z) < 5;
    u.st = 'bloudi';
    u.slys = 4;
    // kdo už tam míří nebo u toho stojí, ten nemění směr při každém bouchnutí
    if (uz) continue;
    G.ui.float(u.head, '?', '#ffd86a', true);
    const p = zaHlukem(G, u, x, z);
    u.lure = undefined;
    u.t = p?.length ? 14 : R.f(2, 4);
    if (p?.length) u.goto(p);
  }
}

// ——— co se dá dole udělat ———
/** Klikou potichu a dlouho, startérem hned a nahlas. */
export async function nahod(G: Hra, rucne: boolean) {
  const q = D;
  if (!q || q.pz.sv) return;
  const b = q.F.body!.stroj;
  G.lock = true;
  G.me.play('search');
  audio.sfx(rucne ? 'vlece' : 'start', { vol: 0.8 });
  const cele = await G.ui.busy(rucne ? 2600 : 1300, rucne ? 'Točím klikou' : 'Startuju');
  G.lock = false;
  G.me.play('idle');
  if (cele === false || D !== q || G.mode !== 'volno') return;
  G.pass(rucne ? 50 : 4);
  if (rucne) uber('nrg', 9, 4);
  if (D !== q || G.mode !== 'volno') return;
  q.pz.sv = 1;
  audio.sfx('motor_nahoru', { vol: rucne ? 0.35 : 0.9 });
  G.rebuild();
  // světla naskakují po řadě od agregátu
  const F = G.floor!,
    L = F.lamps.map(l => [l, l.int, Math.hypot(l.x - b[0], l.z - b[1])] as const).sort((a, c) => a[2] - c[2]);
  if (!SPD.sim)
    L.forEach(([l, i], n) => {
      l.int = 0;
      setTimeout(
        () => {
          if (G.floor !== F) return;
          l.int = i;
          if (n < 9) audio.sfx('light_on', { vol: 0.55 - n * 0.05, pan: clamp(strana(l.x - G.me.px, l.z - G.me.pz) / 16, -0.8, 0.8) });
        },
        260 + n * 170
      );
    });
  G.moodNow(3);
  G.xp(Math.round(70 * (1 + S.lvl * 0.1)));
  stat('agregat');
  if (!rucne) hluk(G, b[0], b[1]);
  G.ui.toast('Podzemí má světlo', 'bulb', 1);
  G.ui.hud();
  G.save();
}
/** Čerpadlo běží samo a je ho slyšet všude. */
export function cerpej(G: Hra) {
  const q = D;
  if (!q || q.pz.vo || q.cerpa || !q.pz.sv) return;
  q.cerpa = CERPA;
  q.hluk = 0;
  audio.sfx('motor_nahoru', { vol: 0.9, rate: 0.8 });
  G.ui.toast('Čerpadlo běží. Je ho slyšet všude', 'ear', -1);
  G.ui.hud();
}
/** Všechna místa, kde jde vodu pustit druhou cestou. */
export const obchvaty = (F: Floor): string[] => Object.keys(F.body || {}).filter(k => /^o\d+$/.test(k));
/** Druhá cesta: bez čerpadla i bez proudu, zato se svojí cenou. */
export async function obejdi(G: Hra, k: string) {
  const q = D,
    o = q && DRUHY_P[q.d].obch;
  if (!q || !o || q.pz.vo || q.cerpa || !q.F.body?.[k]) return;
  G.lock = true;
  G.me.play('search');
  audio.sfx(o.hluk ? 'vlece' : 'skrip', { vol: 0.7 });
  const cele = await G.ui.busy(o.min > 30 ? 3000 : 1800, o.dela);
  G.lock = false;
  G.me.play('idle');
  if (cele === false || D !== q || G.mode !== 'volno') return;
  G.pass(o.min);
  if (o.nrg) uber('nrg', o.nrg, 4);
  if (D !== q || G.mode !== 'volno') return;
  q.cerpa = CERPA / 2;
  q.obch = k;
  q.hluk = 0;
  G.ui.toast(
    o.hluk === 'voda' ? 'Voda se valí pryč. Je ji slyšet až u komory' : o.hluk ? 'Voda odtéká. Syčí to tady u tebe' : 'Voda potichu odtéká',
    'water',
    o.hluk ? -1 : 1
  );
  G.ui.hud();
}
const zaVodu = (G: Hra) => void G.xp(Math.round(110 * (1 + S.lvl * 0.1)));
function odcerpano(q: Dole) {
  const G = q.G;
  q.cerpa = 0;
  delete q.obch;
  q.pz.vo = 1;
  audio.sfx('splouch', { vol: 0.7 });
  G.rebuild();
  zaVodu(G);
  G.ui.toast('Voda je pryč. Cesta dál je volná', 'water', 1);
  // kamera se na chvíli podívá, co se otevřelo
  const R0 = G.floor!.rooms.find(r => r.type === 'p_voda');
  if (R0 && !SPD.sim && G.mode === 'volno') {
    const z = (G.scena = { x: (R0.x0 + R0.x1) / 2, z: (R0.z0 + R0.z1) / 2, ppm: Math.min(G.e.w, G.e.h * 1.4) / 17, y: G.floor!.y });
    G.visRooms.add(R0.id);
    setTimeout(() => {
      if (G.scena === z) G.scena = null;
    }, 1900);
  }
  G.ui.hud();
  G.save();
}
/** Bydlí hráč ve městě nad podzemím? */
const tuBydli = (c: City) => c.base.b >= 0 && c.own.length > 0;
/** Plán města v krytu: první světlo je dům, kterým se odtud leze ven, druhé domov, když ho tu hráč má. */
export function svetlaPlanu(G: Hra): string | undefined {
  const c = G.c,
    E = G.city;
  if (!c.pz) return;
  const v = E.entries.find(e => e.b === c.pz!.b && e.sec === c.pz!.sec)?.out,
    d = tuBydli(c) ? E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out : undefined,
    p = (q: P2) => `${(q[0] / E.w).toFixed(2)},${(q[1] / E.h).toFixed(2)}`;
  return (
    v &&
    [v, d]
      .filter(Boolean)
      .map(q => p(q as P2))
      .join(';')
  );
}
/** Co hráč uvidí v posledním místě. V krytu záleží na tom, jestli ve městě bydlí. */
export const srdceTx = (c: City, d: DruhP) =>
  d === 'kryt' && tuBydli(c) ? 'Na mapě města svítí dvě světla. Výlez a tvůj domov.' : DRUHY_P[d].srdce.tx;
/** Poslední místo: podzemí je hotové a něco z něj zůstane napořád. */
export function srdce(G: Hra) {
  const q = D;
  // voda může zmizet i bez proudu, ale potmě by tu hráč nic neviděl
  if (!q || q.pz.sr || !q.pz.vo || !q.pz.sv) return null;
  const P = DRUHY_P[q.d];
  q.pz.sr = 1;
  q.pz.x = dayN();
  const got = P.srdce.vec.map(([i, n]) => mk(i, n));
  for (const s of got) add(S.inv, { ...s });
  G.xp(Math.round(P.srdce.xp * (1 + S.lvl * 0.1)));
  stat('podzemi2');
  // kdo tu žil po tmě, ten se zatím vytratí
  for (const u of slepi(G))
    if (!u.vis) {
      G.units = G.units.filter(o => o !== u);
      u.dispose();
    }
  q.pz.zb = { t: q.pz.ob ?? obdobiPodz(), L: G.units.filter(u => u.foe && u.side === 'zly' && u.st !== 'mrtvy').map(u => u.id) };
  G.rebuild();
  audio.sfx('objev', { vol: 0.8 });
  if (!SPD.sim) setTimeout(() => G.ui.banner(P.srdce.cs, `${P.dar.cs}: ${P.dar.tx.charAt(0).toLowerCase()}${P.dar.tx.slice(1)}`), 700);
  G.ui.hud();
  G.checkGoals?.();
  G.save();
  return got;
}
/** Kde se dá v podzemních lázních vykoupat: velký bazén i ty malé kolem. Horká voda teče, až ji hráč pustí. */
export const bazeny = (F: Floor, pz: Pz) => (pz.sr && F.b.podz?.d === 'lazne' ? F.puts.filter(p => p.k === 'p_bazenek' || p.k === 'ps_lazne') : []);
/** Lázeň: jednou denně, ať si hráč vybere kterýkoliv bazén. */
export function koupel(G: Hra) {
  if (G.lock || !darPodz('lazne') || dnes('lazen')) return;
  G.lock = true;
  audio.sfx('steam', { vol: 0.6 });
  G.fade(() => {
    G.lock = false;
    pouzij('lazen');
    G.pass(30, { rest: true });
    if (!G.poSmrti()) vykoupany(G);
  });
}
function vykoupany(G: Hra) {
  S.hp = maxHp();
  S.warm = 100;
  S.nrg = Math.min(100, S.nrg + 20);
  for (const u of ['nachlaz', 'otrava']) zrusUc(u);
  dejUc('cisty', 1200);
  audio.sfx('splouch', { vol: 0.7 });
  audio.sfx('heal', { vol: 0.5 });
  G.ui.toast('Zdraví, teplo i nálada jsou zpátky', 'bubliny', 2);
  G.ui.hud();
  G.save();
}

// ——— dolů a nahoru ———
export function sejdi(G: Hra, i: number) {
  const pz = pzTady();
  if (!pz || G.lock || G.mode !== 'volno') return;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.6 });
  G.fade(() => {
    G.lock = false;
    G.packSeen();
    if (maSvetlo() && nabiti() > 3 && !S.torch) {
      rozsvit(true);
      audio.sfx('light_on', { vol: 0.4 });
    }
    G.enterFloor(pz.b, pz.sec, -2, 'sachta', { x: i, z: 0, r: 0.4 });
    G.pass(2);
    G.save();
  });
}
/** Po žebříku na ulici. Zrezlý poklop povolí jen zespoda. */
export function vylez(G: Hra, i: number) {
  const pz = pzTady(),
    m = pz?.p[i];
  if (!pz || !m || G.lock || G.mode !== 'volno') return;
  const poprve = !pz.o.includes(i);
  G.lock = true;
  G.ui.vyklid();
  audio.sfx(poprve ? 'paka' : 'dvere_kov', { vol: 0.8 });
  G.fade(() => {
    G.lock = false;
    if (poprve) otevriPoklop(G, i);
    if (G.night() < 0.45) S.torch = false;
    G.naUlici([Math.round(m[0]), Math.round(m[1]) + 1], 0.4);
    G.lit();
    G.pass(poprve ? 6 : MIN_ZEBRIK);
    if (poprve) {
      G.xp(Math.round(30 * (1 + S.lvl * 0.08)));
      G.ui.toast('Poklop povolil. Odteď tudy jde i dolů', 'podzemi', 1);
    }
    G.save();
  });
}
/** Hotovým podzemím se projde bez zdržení: z poklopu rovnou k jinému. */
export function projdi(G: Hra, i: number) {
  const pz = pzTady(),
    m = pz?.p[i];
  if (!m || !pz!.x || G.lock || G.mode !== 'volno') return;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.6 });
  G.fade(() => {
    G.lock = false;
    const d = Math.hypot(m[0] - G.me.x, m[1] - G.me.z);
    G.naUlici([Math.round(m[0]), Math.round(m[1]) + 1], 0.4);
    G.lit();
    G.pass(Math.max(3, Math.round(d / 14)));
    G.save();
  });
}
const U_MISTA: Record<string, string> = { trh: 'U tržiště', nadrazi: 'U nádraží', auta: 'U autoplacu', nastenka: 'U nástěnky' };
/** Do kolika kroků se dá říct, že je poklop „u“ domu. */
const BLIZKO = 40;
let POPIS: { k: string; L: string[] } = { k: '', L: [] };
/** Kam který poklop vede, řečeno podle toho, co je nahoře nejblíž. Dva poklopy se nikdy nejmenují stejně. */
export function kamPoklop(G: Hra, i: number): string {
  const pz = pzTady(),
    E = G.city;
  if (!pz) return '';
  // led na řece zkrátí cestu, a s ní se může změnit i nejbližší dům
  const k = [S.city, S.seed, G.c.base.b, maDomov(G.c), !!E.led, pz.p.join()].join('|');
  if (POPIS.k !== k) {
    const znama = mista(G).filter(m => U_MISTA[m.id]),
      // pěšky, ne vzdušnou čarou: dům za řekou není u poklopu, i když je na něj vidět
      K = pz.p.map(m => E.lvl.kroky(Math.round(m[0]), Math.round(m[1]) + 1)),
      kam = (j: number, q: [number, number], o = 0) => {
        let n = 999;
        for (let x = -o; x <= o; x++)
          for (let z = -o; z <= o; z++) {
            const X = Math.floor(q[0]) + x,
              Z = Math.floor(q[1]) + z,
              v = E.lvl.in(X, Z) ? K[j][E.lvl.i(X, Z)] : -1;
            if (v >= 0) n = Math.min(n, v);
          }
        return n;
      },
      // tržiště nebo nádraží zná každý; má ho v názvu jen poklop, který je k němu nejblíž
      misto = pz.p.map((_, j) => {
        const u = znama.map(q => ({ q, d: kam(j, q.p, 2) })).sort((x, y) => x.d - y.d)[0],
          dum = Math.min(...E.entries.map(e => kam(j, e.out)));
        return u && u.d < BLIZKO && (u.d < 24 || u.d < dum) && pz.p.every((_, n) => kam(n, u.q.p, 2) >= u.d + +(n < j)) ? U_MISTA[u.q.id] : '';
      }),
      // jinak nejbližší dům, pro každý poklop jiný vchod; kdo to má k němu nejblíž, ten si ho vezme první
      V: ((typeof E.entries)[number] | undefined)[] = pz.p.map(() => undefined);
    for (const [, j, e] of pz.p.flatMap((_, j) => (misto[j] ? [] : E.entries.map(e => [kam(j, e.out), j, e] as const))).sort((x, y) => x[0] - y[0]))
      if (!V[j] && !V.includes(e)) V[j] = e;
    const dum = (e: (typeof E.entries)[number]) => (maDomov(G.c) && e.b === G.c.base.b ? 'U tvého domu' : `U domu ${E.blds[e.b].no}`),
      L = V.map((e, j) =>
        e
          ? dum(e) +
            (V.some((f, i) => i !== j && f && dum(f) === dum(e)) ? `, vchod ${e.sec + 1}` : '') +
            // nic bližšího tam není: ať je předem jasné, že to bude kus cesty
            (kam(j, e.out) >= BLIZKO && kam(j, e.out) < 999 ? `, ${mn(kam(j, e.out), 'krok', 'kroky', 'kroků')} odtud` : '')
          : misto[j] || `Poklop ${j + 1}`
      );
    POPIS = { k, L };
  }
  return POPIS.L[i] || 'Na ulici';
}

// ——— každý snímek ———
const ZVUKY: Record<string, [Parameters<typeof audio.sfx>[0], number][]> = {
  kapky: [['kapky', 0.5], ['kapky', 0.35], ['splouch', 0.12], ['dal_kroky', 0.2]], // prettier-ignore
  para: [['steam', 0.22], ['topeni', 0.35], ['kapky', 0.3], ['dal_rana', 0.12]], // prettier-ignore
  pruvan: [['vitr', 0.3], ['skrip', 0.2], ['dal_rana', 0.16], ['dal_kroky', 0.22]], // prettier-ignore
  led: [['led_praska', 0.4], ['dal_led', 0.35], ['vitr', 0.2]], // prettier-ignore
  ticho: [['dal_kroky', 0.24], ['skrip', 0.16], ['klepani_zem', 0.22], ['dal_rana', 0.1]] // prettier-ignore
};
/** Zahrada v šachtě: přes den dolů padá jen měkké světlo, zlatý paprsek na ni svítí hodinu kolem poledne. V noci nic. */
export function svetloZahrady(h = hour()): number {
  const e = slunce(h);
  return e < 0 ? 0 : 0.14 * clamp(e / 6, 0, 1) + 0.8 * clamp((0.62 - Math.abs(h - POLEDNE)) / 0.12, 0, 1);
}
export function tikPodz(G: Hra, dt: number) {
  const q = D;
  if (!q) return;
  if (G.floor !== q.F) return opustPodz();
  for (const [i, m] of q.F.rooms.entries()) if (m.seen && !(q.pz.vid ||= []).includes(i)) q.pz.vid.push(i);
  const volno = G.mode === 'volno' && !G.lock;
  if (volno && q.cerpa > 0) {
    q.cerpa -= dt;
    const b = q.F.body![q.obch || 'cerp'],
      o = q.obch ? DRUHY_P[q.d].obch : undefined,
      k = clamp(q.cerpa / (o ? CERPA / 2 : CERPA), 0, 1);
    for (const m of q.stoji) m.position.y = -0.46 * (1 - k);
    if (o && (q.hluk -= dt) < 0) {
      q.hluk = 2.2;
      const v = o.hluk === 'voda' ? q.F.rooms.find(r => (r.type as string) === 'p_voda') : undefined,
        [x, z] = v ? [(v.x0 + v.x1) / 2, (v.z0 + v.z1) / 2] : b;
      if (o.hluk) hluk(G, x, z, v ? 60 : 16);
      audio.sfx(o.hluk === 'tady' ? 'steam' : 'splouch', {
        vol: o.hluk ? 0.6 : 0.25,
        pan: clamp(strana(x - G.me.px, z - G.me.pz) / 18, -0.8, 0.8),
        rate: 0.8
      });
      castice(G).dej(o.hluk === 'tady' ? 'para' : 'voda', b[0], q.F.y + 0.9, b[1] + 0.1, { n: 5, roz: 0.15, rv: 0.4, d: 1.4 });
    } else if (!o && (q.hluk -= dt) < 0) {
      q.hluk = 2.2;
      hluk(G, b[0], b[1]);
      audio.sfx('motor', {
        vol: 0.5 * clamp(1.2 - Math.hypot(G.me.px - b[0], G.me.pz - b[1]) / 34, 0.15, 1),
        pan: clamp(strana(b[0] - G.me.px, b[1] - G.me.pz) / 18, -0.8, 0.8),
        rate: 0.8
      });
      castice(G).dej('para', b[0] - 0.9, q.F.y + 1.5, b[1] - 0.3, { n: 3, roz: 0.2, rv: 0.3, d: 1.6 });
    }
    if (q.cerpa <= 0) return odcerpano(q);
  }
  if (SPD.sim) return;
  for (const m of q.sloupy) {
    const k = m.userData.zahrada ? svetloZahrady() : 1;
    m.visible = k > 0.01 && G.visRooms.has(m.userData.r);
    if (m.userData.zahrada) (m.material as THREE.ShaderMaterial).uniforms.s.value = k;
  }
  if (!volno) return;
  if ((q.zv -= dt) < 0) {
    q.zv = R.f(3.5, 9);
    const [k, v] = R.pick(ZVUKY[DRUHY_P[q.d].zv]);
    audio.sfx(k, { vol: v * R.f(0.5, 1), pan: R.f(-0.8, 0.8), rate: R.f(0.85, 1.1), tlum: 0.25 });
  }
  if ((q.kap -= dt) < 0) {
    q.kap = R.f(0.12, 0.4);
    const x = G.me.px + R.f(-9, 9),
      z = G.me.pz + R.f(-7, 7),
      r = G.floor.room(Math.floor(x), Math.floor(z));
    if (!r || !G.visRooms.has(r.id) || r.type === 'skala' || (r.type as string) === 'p_zem') return;
    const zv = DRUHY_P[q.d].zv,
      y = G.floor.y;
    if (zv === 'para') castice(G).dej('para', x, y + R.f(0.1, 1.2), z, { n: 1, roz: 0.3, rv: 0.2, d: 2.6 });
    else if (zv === 'kapky') castice(G).dej('voda', x, y + 2.4, z, { n: 2, roz: 0.03, rv: 0.05, d: 0.9 });
    else if (zv === 'led') castice(G).dej('snih', x, y + 2.3, z, { n: 2, roz: 0.3, rv: 0.1, v: [0, -0.1, 0], d: 1.6 });
    else castice(G).dej('prach', x, y + R.f(0.3, 1.8), z, { n: 1, roz: 0.4, rv: 0.1, d: 2.6 });
  }
}

// ——— každý den ———
/** Co hotová podzemí posílají domů. */
export function denPodz() {
  for (const c of Object.values(S.cities)) {
    const k = c.pz?.x && !jeMale(c.id) ? podzemiM(c.id) : undefined,
      v = k && DRUHY_P[k].dar.den;
    if (v) domuPrijde(...v, c.id);
  }
}
export const chybiPodz = (pz: Pz) => (pz.x ? 0 : !pz.sv ? 1 : !pz.vo ? 2 : 3);
