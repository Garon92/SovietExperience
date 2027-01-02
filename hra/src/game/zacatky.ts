// POZOR, PROZRAZUJE: jiné začátky. Jedna noc jinde, než hráč dorazí domů: pár kroků, dvě volby a co si odnese.
import { sipka } from '../core/strana';
import { PES } from './zver';
import type { Game } from './game';
import type { City, St } from '../core/state';
import type { Estate } from '../world/estate';
import type { Floor } from '../world/interior';
import type { P2 } from '../world/level';
import type { Napoveda, Zn } from './uvod';
import { S, add, mk, dayN, clamp, maxHp, uber } from '../core/state';
import { hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { HLASKY, KROKY, PRIH_Z, ZAC, rodZ, type KrokZ, type Nalozit, type OkZ, type ZacId } from '../data/zacatky';
import { misto } from '../data/mista';
import { LIGHTS } from '../world/props';
import { rozsvitLampu } from '../world/pridane';
import { E_LOCK } from '../world/level';
import { SPD, Unit, wait } from './units';
import { objednany } from './people';
import { novyCrew } from './domov';
import { dorazil, nove, objevU, prestup } from './cestuj';
import { zapis } from './denik';
import { prijelVlak } from './vagon';
import { domuPak } from './misto';
import { kroky } from './otisky';
import { uklidZac, vratVeci } from './stafeta';
export interface ZacS {
  id: ZacId;
  /** místo a domov */ m: string;
  d: string;
  /** krok; DOMU = už jen dojít do bytu */ k: number;
  /** co se cestou rozhodlo */ z: Record<string, number>;
  /** s čím přijede domů */ pr?: string;
  /** co hráči sebrali a zase dostane */ v?: { inv: St[]; eq: any; rub: number };
}
const DOMU = 90;
type G = Game;
/** Hraje se právě jiný začátek a hráč je na jeho místě? */
export const zacTu = () => !!S?.prolog && S.prolog.k < DOMU && S.prolog.m === S.city && !SPD.sim;
/** Úvod ještě neskončil: ani na místě, ani cestou do bytu. */
export const zacBezi = () => !!S?.prolog && !SPD.sim;
const krokZ = (): KrokZ | undefined => (zacTu() ? KROKY[S.prolog!.id][S.prolog!.k] : undefined);
const nalada = (G: G) => {
  G.moodNow(0.01);
  G.e.naladaHned();
};
const R1 = (n: string) => rng(hash(n + S.seed));
/** Právě založené hře přesune první noc jinam. Domov zůstane, kde je, a počká. */
export function zalozZac(id: ZacId) {
  const z = ZAC[id],
    d = S.city,
    m = d + '~n.' + id;
  if (!z || !misto(m)) return;
  S.cities[m] = nove(m);
  S.cities[d].sklad = S.store;
  S.dom = d;
  S.store = [];
  S.city = m;
  S.t = z.t0;
  S.prolog = { id, m, d, k: 0, z: {} };
  if (id === 'vezeni') {
    S.prolog.v = { inv: S.inv, eq: S.eq, rub: S.rub };
    S.inv = [];
    S.rub = 0;
    S.eq = { telo: mk('vatnik'), nohy: mk('valenky') } as any;
    S.pov['f:vor'] = (S.pov['f:vor'] || 0) + 14;
    S.pov['f:armada'] = (S.pov['f:armada'] || 0) - 12;
  }
  if (id === 'polar') {
    S.warm = 58;
    S.van = { od: S.t - 2 * 1440, do: S.t + 3 * 1440, kr: S.cities[m].kraj!, dal: S.t + 1e6, b: [], zac: 1 };
  }
  if (id === 'vlak') S.food = 40;
  if (id === 'orbita') S.nrg = 60;
}
const vec = (k: string, n = 1) => add(S.inv, mk(k, n));

// ——— co se na místě změnilo ———
const SVITI = ['lampa_ulice', 'p_agregat', 'kopule', 'antena_talir', 'stozar', 'radar', 'stan_voj', 'kufr_vysilac', 'lokomotiva'];
/** Místo se staví znovu při každém načtení: co hráč zapnul, svítí, co odházel, je pryč. */
export function postavZac(c: City, E: Estate) {
  const z = c.prolog;
  if (!z) return;
  for (const p of E.props) {
    const k = p.k as string;
    if (z.on && SVITI.includes(k) && LIGHTS[p.k]) rozsvitLampu(E, p);
    if (
      (z.pes && k === 'zavej' && E.zac?.pes && Math.hypot(p.x - E.zac.pes[0], p.z - E.zac.pes[1]) < 3) ||
      (z.zavej && (k === 'zavej_trat' || k === 'zavej_hreben') && E.trat)
    )
      p.off = true;
  }
}
/** Dokud nejde proud, nesvítí na místě ani okno. */
export const zacTma = (G: G) => (S.prolog!.id === 'polar' && !G.c.prolog?.on) || S.prolog!.id === 'vezeni';
const pis = (k: string, n = 1) => ((G_c().prolog ||= {})[k] = n);
const G_c = () => S.cities[S.prolog!.m];

// ——— kde co je ———
/** Body uvnitř věznice si najde podle plánu patra: cela hráče, její dveře a soused nahoře, sklad s uzlíky dole. */
export function vBloku(F: Floor): Record<string, P2> | null {
  if (F.b.kind !== 'veznice') return null;
  const stred = (r: Floor['rooms'][0]): P2 => {
      const x = (r.x0 + r.x1) / 2,
        z = (r.z0 + r.z1) / 2;
      return r.cells.filter(q => F.lvl.free(...q)).sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z))[0] || r.cells[0];
    },
    ex = F.down?.at || F.exit?.[1] || [0, 0],
    dal = (p: P2) => Math.hypot(p[0] - ex[0], p[1] - ex[1]),
    C = F.rooms.filter(r => (r.type as string) === 'cela' && r.cells.length > 3).sort((a, b) => dal(stred(b)) - dal(stred(a)));
  if (!C.length) {
    const u = F.rooms.find(r => /^skladiste/.test(r.type));
    return u ? { uzliky: stred(u) } : null;
  }
  const M = C[0],
    s = stred(M),
    V =
      C.filter(r => r !== M).sort(
        (a, b) => Math.hypot(stred(a)[0] - s[0], stred(a)[1] - s[1]) - Math.hypot(stred(b)[0] - s[0], stred(b)[1] - s[1])
      )[0] || M,
    sv = stred(V),
    kZdi =
      M.cells.filter(q => F.lvl.free(...q)).sort((a, b) => Math.hypot(a[0] - sv[0], a[1] - sv[1]) - Math.hypot(b[0] - sv[0], b[1] - sv[1]))[0] || s;
  return { cela: s, soused: sv, zed: kZdi, dvere: uDveri(F, M, true) || s, mriz: uDveri(F, V, false) || sv };
}
/** Dlaždice u dveří místnosti: uvnitř, nebo na chodbě. */
function uDveri(F: Floor, r: Floor['rooms'][0], uvnitr: boolean): P2 | null {
  const d = dvereC(F, r);
  if (!d) return null;
  const a: P2 = [d.x, d.z],
    b: P2 = d.side === 'N' ? [d.x, d.z - 1] : [d.x - 1, d.z];
  return (F.room(...a) === r) === uvnitr ? a : b;
}
/** Dveře z cely na chodbu. */
const dvereC = (F: Floor, r: Floor['rooms'][0]) =>
  F.lvl.doors.find(d => {
    const a = F.room(d.x, d.z),
      b = d.side === 'N' ? F.room(d.x, d.z - 1) : F.room(d.x - 1, d.z);
    return (a === r) !== (b === r);
  });
const mojeCela = (F: Floor) => {
  const c = vBloku(F)?.cela;
  return c && F.room(...c);
};
/** Bod kroku tam, kde hráč právě je: uvnitř, nebo venku. */
function bod(G: G, b: string): P2 | null {
  if (G.floor) return vBloku(G.floor)?.[b] || null;
  return G.city.zac?.[b] || null;
}

// ——— kdo tu je ———
let pes: Unit | null = null;
const PODOBA_PSA = PES as any;
export function zacUlice(G: G) {
  const z = S.prolog!,
    B = G.city.zac || {};
  if (z.id === 'vlak') {
    const lide: [string, string, number, number, P2, number][] = [
      ['stroj', 'Strojvedoucí Fomič', 2, 0, B.stroj, 0],
      ['bab', 'Babka Glafira', 3, 1, B.lide, 0],
      ['uci', 'Učitelka Nina', 1, 1, [B.lide[0] + 2, B.lide[1] + 1], 1],
      ['voj', 'Voják na dovolené', 0, 0, B.lide2, 0],
      ['zen', 'Průvodčí Zoja', 1, 1, [B.lide2[0] + 2, B.lide2[1] + 1], 0]
    ];
    for (const [id, jm, vek, zena, p] of lide) {
      if (!p || G.street.some(u => u.id === 'zac:' + id)) continue;
      const u = G.npc(objednany('zac:' + id, hash(id + S.seed), jm, { vek, zena: !!zena }), p, G.street, 0);
      u.ry = u.tr = id === 'stroj' ? 0.4 : R1(id).f(-1, 1.4);
    }
  }
  if (z.id === 'orbita' && B.jurta && !G.street.some(u => u.id === 'zac:star')) {
    const u = G.npc(
      objednany('zac:star', hash('star' + S.seed), 'Starý Kasym', { vek: 3, zena: false }),
      [B.jurta[0] + 2, B.jurta[1] - 1],
      G.street,
      0
    );
    u.ry = u.tr = -1;
  }
  if (z.id === 'vlak') stopyDoLesa(G);
  if (z.z.pes) pesSem(G);
}
/** Patra budov jsou v tu noc prázdná; ve věznici sedí jen soused a dveře cely jsou zamčené. */
export function zacPatro(G: G, F: Floor) {
  const z = S.prolog!;
  if (z.id !== 'vezeni') return;
  const B = vBloku(F),
    r = mojeCela(F);
  if (!B?.cela || !r) return;
  if (KROKY.vezeni[z.k]?.id === 'klepe' || KROKY.vezeni[z.k]?.id === 'zamek') {
    const d = dvereC(F, r);
    if (d && !z.z.dvere) {
      F.setDoor(d, false);
      d.lock ||= 1;
      F.lvl.setEdge(d.x, d.z, d.side, E_LOCK);
    }
  }
  if (z.k <= 2) G.npc(sousedClovek(), B.soused, G.units, F.y);
}
const sousedClovek = () =>
  objednany('zac:soused', hash('soused' + S.seed), R1('soused').pick(['Lev Žigan', 'Tichý Arkaša', 'Grigorij Ohař', 'Semjon Kopejka']), {
    vek: 1,
    zena: false
  });
function pesSem(G: G) {
  if (pes || G.floor) return;
  const p = volno(G, G.me.x, G.me.z, 2);
  pes = new Unit('zacpes', PODOBA_PSA, p[0], p[1], 0, 'npc', false);
  G.e.scene.add(pes.a.root);
}
function pesPryc() {
  pes?.dispose();
  pes = null;
}
/** Malé stopy od ohně do lesa: ve sněhu, který od rána nikdo nešlapal. */
function stopyDoLesa(G: G) {
  const B = G.city.zac!,
    T = G.view.trail as any,
    [a, b] = [B.lide, B.les];
  if (!T || !a || !b) return;
  const P: P2[] = [];
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    P.push([a[0] - 3 + (b[0] - a[0] + 3) * k + Math.sin(k * 9) * 2.2, a[1] - 3 + (b[1] - a[1] + 3) * k + Math.sin(k * 5 + 1) * 1.4]);
  }
  kroky(P, 0.42, (x, z, an, i) => T.stamp(x + Math.cos(an) * (i % 2 ? 0.1 : -0.1), z - Math.sin(an) * (i % 2 ? 0.1 : -0.1), an, 0.24, 0.17));
}
const volno = (G: G, x: number, z: number, r: number): P2 => {
  for (let i = r; i < r + 5; i++)
    for (let a = 0; a < 8; a++) {
      const p: P2 = [Math.round(x + Math.cos(a * 0.8) * i), Math.round(z + Math.sin(a * 0.8) * i)];
      if (G.lvl.free(...p)) return p;
    }
  return [x, z];
};

/** Kdo patří k příběhu, ten odpoví jednou větou; kdo je právě na řadě, s tím se začne krok. */
export function mluvZac(G: G, u: Unit): boolean {
  if (!zacTu() || !u.id.startsWith('zac:')) return false;
  const K = krokZ(),
    p = K && bod(G, K.b);
  if (K && p && Math.hypot(p[0] - u.x, p[1] - u.z) < 3.5) {
    void G.act(p, true, () => void udelej(G, K));
    return true;
  }
  G.act([[u.x, u.z]], true, () => {
    G.me.face(u.x, u.z);
    u.face(G.me.x, G.me.z);
    u.play('talk');
    audio.sfx('click', { vol: 0.5 });
    G.ui.float(
      (u as any).head,
      rodZ((S.prolog?.z.kluk && HLASKY[u.id.slice(4) + '_kluk']) || HLASKY[u.id.slice(4)] || '…', !!S.zena),
      '#f4ead0',
      false
    );
    setTimeout(() => u.st !== 'mrtvy' && u.play('idle'), 1800);
  });
  return true;
}
// ——— co hráč vidí ———
/** Kudy k cíli na obrazovce a jak je to daleko. */
function smer(G: G, p: P2): string | undefined {
  const dx = p[0] - G.me.px,
    dz = p[1] - G.me.pz,
    d = Math.hypot(dx, dz);
  if (d < 9) return;
  return sipka(dx, dz) + ' ' + Math.round(d) + ' m';
}
export function zacVeta(G: G): Napoveda | null {
  if (G.lock || G.scena || G.mode !== 'volno') return null;
  const z = S.prolog!;
  if (z.k >= DOMU) {
    if (S.city !== z.d) return null;
    const v = G.floor ? null : mujVchod(G);
    return { ic: 'home', t: G.floor ? 'Klíč v kapse je od tvého bytu.' : 'Tvoje okna jsou zhasnutá. Jdi domů.', n: v ? smer(G, v.out) : undefined };
  }
  const K = krokZ();
  if (!K) return null;
  const p = bod(G, K.b);
  if (!p && G.floor) return { ic: G.floor.f > 0 ? 'stairs' : 'exit', t: G.floor.f > 0 ? 'Po schodech dolů.' : 'Ven na dvůr.' };
  return { ic: K.ic, t: rodZ(K.t, !!S.zena), n: p ? smer(G, p) : undefined };
}
/** Značka, kterou se odsud jde domů: schody na správné patro, nebo dveře vlastního bytu. */
export const dvereDomu = (O: Zn[]) => O.find(m => m.k === 'domu') || O.find(m => /^d\d/.test(m.k) && m.ic === 'home');
export function zacZnacky(G: G, O: Zn[]): Zn[] {
  const z = S.prolog!,
    K = krokZ(),
    klid = O.filter(m => /^(b|d|ex|up|dn|vch|sud|e)/.test(m.k)).map(m => ({ ...m, c: m.c.replace(/(^| )p\b/, '$1').trim() }));
  if (z.k >= DOMU) {
    if (S.city !== z.d) return O;
    if (G.floor) {
      // v domě vedou domů schody, a na vlastním patře už dveře bytu
      const m = !G.isHome() && dvereDomu(O);
      return m ? [...O.filter(x => x !== m), { ...m, c: m.c + ' uvz' }] : O;
    }
    const e = mujVchod(G);
    if (!e) return O;
    const k = 'e' + e.b + '/' + e.sec,
      p: [number, number, number] = [e.out[0] + 0.5 - (e.side === 'W' ? 1 : 0), 2.1, e.out[1] + 0.5 - (e.side === 'N' ? 1 : 0)];
    return [...O.filter(x => x.k !== k), { k, p, ic: 'home', l: 'Domů', c: 'd p l uvz', f: r => void domuPak(G as any, () => {}, r) }];
  }
  if (!K) return O;
  const p = bod(G, K.b);
  if (!p) {
    const m = klid.find(m => m.k === (G.floor && G.floor.f > 0 ? 'dn' : 'ex')) || klid.find(m => m.k === 'dn');
    return m ? [...klid.filter(x => x !== m), { ...m, c: 'p l uvz' }] : klid;
  }
  if (G.lock || G.mode !== 'volno') return klid;
  const y = G.floor?.y || 0,
    M: Zn = { k: 'zac', p: [p[0] + 0.5, y + K.v, p[1] + 0.5], ic: K.ic, l: K.l, c: 'p l uvz', f: () => void G.act(p, true, () => void udelej(G, K)) };
  // o tom, na co ještě nedošlo, značka mlčí
  const pozdejiB = KROKY[z.id].slice(z.k).flatMap(q => bod(G, q.b) || []),
    blizko = (m: Zn) => {
      for (let i = 0; i < pozdejiB.length; i += 2)
        if (Math.hypot(m.p[0] - (pozdejiB[i] as number), m.p[2] - (pozdejiB[i + 1] as number)) < 2.6) return true;
      return false;
    };
  return [...klid.filter(m => /^(d|ex|up|dn|vch|e)/.test(m.k) || !blizko(m)), M];
}

// ——— kroky ———
let dela = false;
async function udelej(G: G, K: KrokZ) {
  if (dela || !zacTu() || krokZ() !== K) return;
  dela = true;
  try {
    await AKCE[K.id](G);
  } finally {
    dela = false;
  }
}
function dal(G: G, o: { nic?: boolean } = {}) {
  if (!S.prolog) return;
  S.prolog.k++;
  if (!o.nic) audio.sfx('objev', { vol: 0.6 });
  G.ui.hud();
  G.save();
}
/** Vrátí, jestli je práce hotová: bez toho by se žádný krok nepohnul dál. */
export const prace = async (G: G, ms: number, cs: string, zvuk: string, min: number): Promise<boolean> => {
  G.lock = true;
  G.me.play('search');
  audio.sfx(zvuk as any);
  const cele = await (G.ui as any).busy(ms, cs);
  G.me.play('idle');
  G.lock = false;
  if (cele === false || G.mode !== 'volno') return false;
  G.pass(min);
  return true;
};
/** Volba v okně příhody. Následky značek zapíše a pak pokračuje. */
function prih(G: G, id: string, po: () => void) {
  const P = PRIH_Z[id],
    F = (x: OkZ) => {
      const { z, skl, ...fx } = x;
      return {
        ...fx,
        t: rodZ(fx.t, !!S.zena),
        fce: () => {
          if (z && S.prolog) Object.assign(S.prolog.z, z);
          for (const [i, n] of skl || []) vec(i, n);
          po();
        }
      };
    },
    o = P.o.map(v => ({
      cs: rodZ(v.cs, !!S.zena),
      ic: v.ic,
      p: v.p ?? 100,
      ...(v.a ? { a: v.a } : {}),
      ...(v.da ? { da: v.da, dar: v.dar } : {}),
      ok: F(v.ok),
      ...(v.no ? { no: F(v.no) } : {})
    }));
  (G as any).spust({ s: { id: 'zac_' + id, kde: ['ulice'], ic: P.ic, t: rodZ(P.t, !!S.zena), o }, k: {} }, 'ulice', 60, true);
}
/** Pohled se zvedne nad místo a zase vrátí. */
async function zaber(G: G, a: P2, ppm: number, ms: number, behem?: () => Promise<void>) {
  G.lock = true;
  document.body.classList.add('scena');
  G.scena = { x: a[0], z: a[1], ppm: G.basePpm() * ppm, y: 0 };
  if (behem) await behem();
  await wait(ms);
  G.scena = null;
  document.body.classList.remove('scena');
  G.lock = false;
}
/** Vlastní vchod, i když je na druhém konci města. */
const mujVchod = (G: G) => G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
async function pozdeji(G: G, t: number, veta: string) {
  if (S.t < t) {
    G.lock = true;
    await G.dim(1, 700);
    G.ui.banner(veta);
    S.t = t;
    nalada(G);
    await wait(1500);
    await G.dim(0, 1400);
    G.lock = false;
  }
}
/** Co přijde, až se zavře poslední okno. Kdyby hra mezitím skončila, zacTick to po načtení dožene. */
async function az(G: G, jeste: () => boolean, co: () => Promise<void>) {
  const g = G as G & { zacCeka?: boolean };
  if (g.zacCeka) return;
  g.zacCeka = true;
  try {
    while (G.ui.cur || G.mode !== 'volno' || G.lock || S.stret) await wait(300);
    if (zacTu() && jeste()) await co();
  } finally {
    g.zacCeka = false;
  }
}
/** Poslední slovo padlo a zbývá odjet. */
const naOdchodu = () => zacTu() && S.prolog!.k >= KROKY[S.prolog!.id].length;
const ODJEZD: Partial<Record<ZacId, () => { h: number; zvuk: string; veta: string }>> = {
  vezeni: () => ({
    h: 12 * 60 + 40,
    zvuk: 'step_snow',
    veta: S.prolog?.z.soused ? 'Celou cestu nikdo z vás nepromluví' : 'Domů je to šestnáct kilometrů sněhem'
  }),
  orbita: () => ({ h: 12 * 60 + 20, zvuk: 'vlece', veta: 'Stařec zpívá a kůň zná cestu' })
};
const naCestu = (G: G) => az(G, naOdchodu, () => odjezd(G, [], { ...(ODJEZD[S.prolog!.id] || ODJEZD.orbita!)(), zprava: S.prolog!.pr }));
/** Vysílačka domluvila a vánice má k ránu ustat. */
const maUtichnout = () => zacTu() && S.prolog!.id === 'polar' && !!S.van && KROKY.polar[S.prolog!.k]?.id === 'sane';
const utis = (G: G) =>
  az(G, maUtichnout, async () => {
    if (S.van) S.van.do = S.t;
    S.van = undefined;
    await pozdeji(G, 7 * 60 + 35, 'K ránu se vítr utišil');
    G.ui.hud();
    G.save();
  });
/** Co se stane na kterém místě. */
export const AKCE: Record<string, (G: G) => Promise<void>> = {
  // ——— polární stanice ———
  async agregat(G) {
    if (!(await prace(G, 1500, 'Startér je zmrzlý', 'clank', 3))) return;
    audio.sfx('clank', { rate: 0.8 });
    if (!(await prace(G, 2100, 'Ještě jednou', 'motor_nahoru', 4))) return;
    const a = G.city.zac!.agregat,
      L = G.city.props
        .filter(p => SVITI.includes(p.k as string) && !p.on)
        .sort((p, q) => Math.hypot(p.x - a[0], p.z - a[1]) - Math.hypot(q.x - a[0], q.z - a[1]));
    pis('on');
    await zaber(G, [56, 42], 0.52, 1700, async () => {
      await wait(900);
      for (const p of L) {
        rozsvitLampu(G.city, p);
        G.view.rechunk(p);
        G.outLamps();
        audio.sfx('light_on', { vol: 0.55, rate: 0.9 + Math.random() * 0.2 });
        await wait(270);
      }
      G.lit();
      audio.sfx('light_on', { vol: 0.8, rate: 0.7 });
    });
    S.warm = clamp(S.warm + 25, 0, 100);
    G.ui.banner('Svítí', 'Poslední světlo na tisíc kilometrů');
    zapis('bulb', 'Na stanici zase svítí');
    dal(G);
  },
  async pes(G) {
    if (!(await prace(G, 1600, 'Odhrabuju sníh', 'step_snow', 5))) return;
    prih(G, 'p_pes', () => {
      pis('pes');
      for (const p of G.city.props)
        if ((p.k as string) === 'zavej' && Math.hypot(p.x - G.city.zac!.pes[0], p.z - G.city.zac!.pes[1]) < 3) ((p.off = true), G.view.rechunk(p));
      if (S.prolog!.z.pes) {
        if (!S.zver?.includes('pes')) (S.zver ||= []).push('pes');
        audio.sfx('bark', { vol: 0.6 });
        pesSem(G);
        zapis('dog', 'Mám psa');
      }
      dal(G);
    });
  },
  async radio(G) {
    audio.sfx('static', { vol: 0.5 });
    if (!(await prace(G, 2200, 'Ladím', 'eter_klik', 4))) return;
    audio.sfx('dosed', { vol: 0.6 });
    prih(G, 'p_hlas', () => {
      dal(G, { nic: true });
      void utis(G);
    });
  },
  async sane(G) {
    const V = await vyber(G);
    if (!V) return;
    await odjezd(G, V, {
      h: 13 * 60 + 10,
      zvuk: 'vlece',
      veta: S.prolog!.z.pes ? 'Pes běží vepředu a zná cestu' : 'Sáně táhneš {sám|sama}',
      zprava: S.prolog!.z.pes ? undefined : 'Soused ti k saním půjčil psy. Za kus masa potáhnou dál, než dojdeš {sám|sama}',
      naMiste: () => {
        const id = 'z' + S.seed;
        if (!S.auta?.some(a => a.id === id)) (S.auta ||= []).push({ id, t: 'sane', kde: S.prolog!.d, st: 90, nak: [], up: [], bp: 0 } as any);
        for (const a of S.auta!) if (a.id === id) a.kde = S.prolog!.d;
      }
    });
  },
  // ——— vězení ———
  async klepe(G) {
    audio.sfx('klepani', { vol: 0.7, tlum: 0.6 });
    await wait(500);
    prih(G, 'v_klepe', () => {
      dal(G);
      if (S.prolog!.z.dvere) {
        otevriCelu(G);
        // vyražené dveře nemají zámek, který by šel odemykat
        dal(G, { nic: true });
      } else podejDrat(G);
    });
  },
  async zamek(G) {
    if (!(await prace(G, 1900, 'Drát klouže', 'paka', 6))) return;
    G.ui.float((G.me as any).head, 'cvak', '#ffd86a');
    if (!(await prace(G, 1500, 'Ještě kousek', 'locked', 4))) return;
    otevriCelu(G);
    dal(G);
  },
  async soused(G) {
    prih(G, 'v_soused', () => {
      if (S.prolog!.z.nechat) sousedPryc(G);
      if (S.prolog!.z.soused) {
        const q = novyCrew(objednany('zac:soused', hash('soused' + S.seed), sousedClovek().name, { vek: 1, zena: false }) as any, 2);
        q.ver = 82;
        (S.parta ||= []).push(q);
        G.druhSem(q, sousedPryc(G));
      }
      dal(G);
    });
  },
  async uzliky(G) {
    if (!(await prace(G, 1800, 'Hledám svoje číslo', 'search', 6))) return;
    vratVeci(S);
    G.ui.toast('Tvoje věci, všechny', 'bag', 1);
    const V = await vyber(G);
    if (!V) return;
    for (const q of V) for (const [i, n] of q.da) vec(i, n);
    dal(G);
  },
  async brana(G) {
    prih(G, 'v_brana', () => {
      dal(G, { nic: true });
      void naCestu(G);
    });
  },
  // ——— vlak ———
  async stroj(G) {
    prih(G, 'l_strojvedouci', () => {
      if (S.prolog!.z.lidi) {
        // kdo se dal přemluvit, jde kopat
        const p = G.city.zac!.zavej;
        for (const u of G.street)
          if (/^zac:(uci|voj|zen)$/.test(u.id)) u.goto(G.lvl.path([u.x, u.z], volno(G, p[0] + 2, p[1], 1), { near: true }) || []);
      }
      dal(G);
    });
  },
  async snih(G) {
    const spolu = !!S.prolog!.z.lidi,
      n = spolu ? 2 : 3;
    // co je odházené, zůstane odházené, i kdyby ho něco vyrušilo
    for (let i = S.prolog!.z.snih || 0; i < n; i++) {
      if (!(await prace(G, 1700, ['Kopu', 'Pod sněhem je led', 'Už je vidět kolej'][i + 3 - n], i % 2 ? 'dig' : 'step_snow', spolu ? 25 : 45)))
        return;
      if (!spolu) uber('nrg', 6, 8);
      S.prolog!.z.snih = i + 1;
    }
    pis('zavej');
    for (const p of G.city.props) if (/^zavej_(trat|hreben)$/.test(p.k as string)) ((p.off = true), G.view.rechunk(p));
    G.xp(15);
    G.ui.toast('Kolej je volná', 'kolej', 1);
    dal(G);
  },
  async stopy(G) {
    prih(G, 'l_stopy', () => dal(G));
  },
  async vagony(G) {
    const V = await vyber(G);
    if (!V) return;
    const lide = V.some(v => v.id === 'lide');
    pis('on');
    for (const p of G.city.props) if ((p.k as string) === 'lokomotiva') (rozsvitLampu(G.city, p), G.view.rechunk(p));
    G.outLamps();
    audio.sfx('steam', { vol: 0.8 });
    await zaber(G, [34, G.city.trat?.hl || 60], 0.85, 1500, async () => {
      await wait(1000);
      audio.sfx('houkani', { vol: 0.9 });
      await wait(1500);
      audio.sfx('koleje', { vol: 0.8 });
    });
    await odjezd(G, V, {
      h: 11 * 60 + 50,
      zvuk: 'dal_vlak',
      veta: lide
        ? 'Ve vagonu někdo poprvé po dnech zpívá'
        : S.prolog!.z.slib
          ? 'Někdo ještě běží podél kolejí. {Slíbil|Slíbila} jsi jim střechu'
          : 'Zbytek vlaku zůstává ve sněhu. Díváš se, dokud jde',
      naMiste: () => {
        const z = S.prolog!,
          t = prijelVlak(S.cities[z.d], { lide, kluk: !!z.z.kluk, slib: !!z.z.slib });
        if (t) G.vzkazy.push(t);
      }
    });
  },
  // ——— oběžná dráha ———
  async pristroje(G) {
    if (!(await prace(G, 1500, 'Odepínám pásy', 'clank', 5))) return;
    const V = await vyber(G);
    if (!V) return;
    for (const q of V) for (const [i, n] of q.da) vec(i, n);
    uber('nrg', 12, 20);
    G.ui.toast('Nohy jsou jako z vaty', 'zlom', -1);
    dal(G);
  },
  async svetlice(G) {
    const j = G.city.zac!.jurta;
    await zaber(G, [(j[0] + G.me.px) / 2, (j[1] + G.me.pz) / 2], 0.62, 2600);
    audio.sfx('dal_pes', { vol: 0.7 });
    prih(G, 'o_svetlice', () => {
      if (S.prolog!.z.signal) audio.sfx('svetlice', { vol: 0.8 });
      dal(G);
    });
  },
  async jurta(G) {
    prih(G, 'o_jurta', () => {
      // co si stařec přál a co si od hráče nechal, to se hodí, až bude mít hráč co ukázat
      S.kasym = { m: S.city, o: (S.prolog!.z.kas || 1) as 1 | 2 | 3 };
      const L = [...objevU(S.prolog!.d, 3 + (S.prolog!.z.svetla || 0))].map(m => m.cs);
      if (L.length) S.prolog!.pr = 'Shora jsi {viděl|viděla}: ' + L.join(', ');
      dal(G, { nic: true });
      void naCestu(G);
    });
  }
};
/** Soused je z cely venku, ať už jde s hráčem, nebo po svém: otevřené dveře a prázdná pryčna. Vrátí, kde stál. */
function sousedPryc(G: G): P2 {
  const u = G.units.find(u => u.id === 'zac:soused'),
    p: P2 = u ? [u.x, u.z] : volno(G, G.me.x, G.me.z, 1);
  if (u) {
    G.units.splice(G.units.indexOf(u), 1);
    u.dispose();
  }
  if (G.floor) for (const d of G.floor.lvl.doors) if (Math.hypot(d.x - p[0], d.z - p[1]) < 4) G.floor.setDoor(d, true);
  audio.sfx('dvere_kov', { vol: 0.7 });
  return p;
}
/** Drát od souseda jde hned do batohu, ať je vidět, čím se odemyká. Kdo ho dostal dřív, než tam začal padat, dostane ho teď. */
function podejDrat(G: G) {
  const z = S.prolog?.z;
  if (z?.drat !== 1) return;
  z.drat = 2;
  vec('drat');
  G.ui.toast('Drát od souseda. Zkus s ním zámek', 'lock', 1);
}
function otevriCelu(G: G) {
  const F = G.floor,
    r = F && mojeCela(F),
    d = r && dvereC(F!, r);
  if (!d) return;
  d.lock = 0;
  G.c.doors[d.id] = 1;
  F!.setDoor(d, true);
  audio.sfx('dvere_kov', { vol: 0.8 });
}
/** Vybrat, co s sebou. Roboti berou první. */
const vyber = (G: G): Promise<Nalozit[] | null> => vyberOkno.f(G, ZAC[S.prolog!.id]);
export const vyberOkno: { f: (G: G, z: (typeof ZAC)[string]) => Promise<Nalozit[] | null> } = { f: async (_G, z) => z.L.slice(0, z.n) };
export const titulek: { f: (G: G, ru: string, cs: string, sub?: string, ms?: number) => Promise<void> } = { f: async () => {} };
export const letDolu: { f: (G: G) => Promise<void> } = { f: async () => {} };

// ——— domů ———
/** Odměny a změny (`naMiste`) přijdou až s příjezdem: kdo hru zavře cestou, vyjede znovu a nic se nezdvojí. */
async function odjezd(G: G, V: Nalozit[], o: { h: number; zvuk: string; veta: string; zprava?: string; naMiste?: () => void }) {
  const z = S.prolog!,
    od = S.t,
    pryc = S.city,
    den = Math.floor(S.t / 1440) * 1440;
  G.lock = true;
  await G.dim(1, 900);
  pesPryc();
  audio.sfx(o.zvuk as any, { vol: 0.7 });
  await titulek.f(G, misto(z.d)!.cs.toUpperCase(), rodZ(o.veta, !!S.zena), '', 3400);
  S.t = Math.max(S.t + 170, den + o.h);
  uklidZac(S);
  S.van = undefined;
  z.k = DOMU;
  delete z.pr;
  o.naMiste?.();
  prestup(G as any, z.d, od);
  // co se vezlo, leží doma; co se neslo, je v batohu
  for (const q of V) for (const [i, n] of q.da) add(S.store, mk(i, n));
  if (o.zprava) G.vzkazy.push(rodZ(o.zprava, !!S.zena));
  dorazil(G as any, { km: 20, auto: null }, pryc, dayN(), false);
  S.warm = Math.max(S.warm, 55);
  nalada(G);
  G.lock = false;
  G.ui.hud();
  await G.dim(0, 1200);
  G.ui.banner(misto(z.d)!.cs, 'Válka skončila. Topení taky.');
  G.save();
}
/** Hráč odešel po svém nebo ho odnesli: začátek končí, sebrané věci se vrátí. */
function ukonci(G: G) {
  uklidZac(S);
  pesPryc();
  S.prolog = undefined;
  G.ui.hud();
}
/** První záběr: titulek ve tmě, pohled z výšky a pomalu k hráči. */
export async function zacniZac(G: G) {
  const z = S.prolog;
  if (!z || z.k || SPD.sim) return;
  const Z = ZAC[z.id],
    B = G.city.zac || {};
  G.lock = true;
  G.e.fade.value = 1;
  document.body.classList.add('scena');
  if (z.id === 'vezeni') {
    const b = G.city.blds.find(b => b.kind === 'veznice');
    if (b) {
      G.enterFloor(b.id, 0, 1, 'nahoru');
      const c = G.floor && vBloku(G.floor)?.cela;
      if (c) G.me.at(c[0], c[1], G.floor!.y);
      (G as any).look2?.();
    }
  } else if (B.od) {
    G.naUlici(B.od, -2.4);
    (G as any).spawnStreet();
    (G as any).look2?.();
  }
  nalada(G);
  if (z.id === 'orbita') await letDolu.f(G);
  await titulek.f(G, Z.ru, Z.titul, misto(z.d)!.cs, 3600);
  const x1 = G.me.px,
    z1 = G.me.pz,
    y = G.floor?.y || 0,
    p1 = G.basePpm(),
    p0 = p1 * (G.floor ? 0.62 : 0.46),
    x0 = G.floor ? x1 : (x1 + G.city.w / 2) / 2,
    z0 = G.floor ? z1 : (z1 + G.city.h / 2) / 2;
  G.scena = { x: x0, z: z0, ppm: p0, y };
  G.e.snap(x0, y, z0);
  G.e.ppm = p0;
  void G.dim(0, 2200);
  const T = 5200,
    t0 = performance.now();
  for (;;) {
    const k = clamp((performance.now() - t0) / T, 0, 1),
      u = k * k * (3 - 2 * k);
    G.scena = { x: x0 + (x1 - x0) * u, z: z0 + (z1 - z0) * u, ppm: p0 + (p1 * 1.12 - p0) * u, y };
    if (k >= 1) break;
    await wait(30);
  }
  G.scena = null;
  document.body.classList.remove('scena');
  G.lock = false;
  G.ui.hud();
  G.save();
}
// ——— reflektor na dvoře ———
let kuzel: { L: any; t: number; ceka: number; E: Estate } | null = null;
/** Nad dvorem krouží světlo z věže. Koho chytí, na toho se rozštěkají psi. */
function reflektorSviti(G: G, dt: number) {
  // slabší obraz nemá světla na paprsek nazbyt: tam svítí kruh pod úzkou lampou
  const paprsek = G.e.spots.length > 1;
  if (!kuzel || kuzel.E !== G.city) {
    const L = { x: 48, y: 15, z: 46, color: 0xe6eeff, int: 900, dist: 30, uhel: 0.31, quiet: true };
    if (!paprsek) {
      G.city.lamps.push(L as any);
      G.outLamps();
    }
    kuzel = { L, t: 0, ceka: 0, E: G.city };
    // dvůr zná z procházek: světlo musí být vidět, i když je na druhém konci
    for (let x = 14; x <= 82; x += 17) for (const z of [34, 50, 64]) G.view.reveal(x, z, 13);
  }
  kuzel.t += dt;
  const u = kuzel.t * 0.34;
  kuzel.L.x = 48 + Math.sin(u) * 30;
  kuzel.L.z = 48 + Math.sin(u * 2 + 0.6) * 12;
  if (paprsek && (!G.e.oko || G.e.zOci) && !G.e.reziser)
    G.e.kuzely = [{ p: [52, 21, 19], l: [kuzel.L.x, 0, kuzel.L.z], barva: 0xe6eeff, int: 300, uhel: 0.125, dal: 90, mlha: 0.55 }];
}
function reflektor(G: G) {
  if (!kuzel || G.lock || G.mode !== 'volno' || G.ui.cur || (kuzel.ceka -= 0.5) > 0) return;
  const d = Math.hypot(kuzel.L.x - G.me.px, kuzel.L.z - G.me.pz),
    n = S.prolog!.z.psi || 0;
  if (d > (G.me.pliz ? 2.6 : 4.6) || n >= 2) return;
  kuzel.ceka = 16;
  S.prolog!.z.psi = n + 1;
  audio.sfx('dal_pes', { vol: 0.9 });
  G.ui.toast('Světlo tě našlo. Pouštějí psa', 'dog', -1);
  setTimeout(() => zacTu() && !G.floor && G.mode === 'volno' && !G.ui.cur && (G as any).jump('pes', 1), 1500);
}
/** Kdo je uvnitř nebo pryč, toho už paprsek nehledá. */
function zhasniReflektor(G: G) {
  if (!kuzel) return;
  if ((!G.e.oko || G.e.zOci) && !G.e.reziser) G.e.kuzely = [];
  if (kuzel.E !== G.city) kuzel = null;
}
/** Našli ho: zdraví, teplo, čas. Volá se i po načtení: hra zavřená během omdlení neznamená smrt. */
export function probral() {
  if (!zacTu() || S.hp > 0) return;
  S.t += 40;
  S.hp = Math.round(maxHp() * 0.55);
  S.uc = S.uc.filter(u => u.id !== 'krvaci');
  S.warm = Math.max(S.warm, 45);
}
/** První noc nikdo neumírá. Najdou ho, ohřejí a jde se dál. */
export async function zacPad(G: G) {
  G.lock = true;
  G.me.path = [];
  audio.sfx('death', { vol: 0.6 });
  G.me.play('die');
  await wait(1500);
  await G.dim(1, 900);
  G.ui.banner('Ještě ne', S.zena ? 'Probrala ses' : 'Probral ses');
  (G as any).F?.end?.('');
  probral();
  for (const u of G.floor ? G.units : G.street) if (u.side === 'zly' && u.st !== 'mrtvy') u.dispose();
  G.street = G.street.filter(u => u.side !== 'zly');
  G.units = G.units.filter(u => u.side !== 'zly');
  G.me.st = 'klid';
  G.me.moving = false;
  G.me.fx = {};
  G.me.play('idle');
  G.mode = 'volno';
  await wait(1500);
  await G.dim(0, 1200);
  G.lock = false;
  G.ui.hud();
  G.save();
}
let tik = 0,
  haf = 6;
export function zacTick(G: G, dt: number) {
  if (!S?.prolog || SPD.sim) return;
  if (pes) {
    pes.tick(dt);
    pes.a.update(dt);
  }
  if (S.prolog.id === 'vezeni' && zacTu() && !G.floor) reflektorSviti(G, dt);
  else zhasniReflektor(G);
  if ((tik -= dt) > 0) return;
  tik = 0.5;
  const z = S.prolog;
  if (z.k < DOMU && S.city !== z.m) return ukonci(G);
  if (naOdchodu()) return void naCestu(G);
  if (maUtichnout()) void utis(G);
  if (z.id === 'vezeni' && G.mode === 'volno' && !G.ui.cur && krokZ()?.id === 'zamek') {
    // kdo hru uložil s vyraženými dveřmi dřív, než se zámek přeskakoval
    if (z.z.dvere) dal(G, { nic: true });
    else if (z.z.drat === 1) podejDrat(G);
  }
  if (z.k >= DOMU) {
    const doma = S.city === z.d;
    // doma dál vede obyčejný první večer; kdo odjel dřív, než do bytu došel, hraje už naplno
    if (!doma || (G.floor && G.isHome())) {
      S.prolog = undefined;
      if (doma) zapis('home', 'Konečně doma');
      G.ui.hud();
      G.save();
    }
    return;
  }
  if (z.id === 'vezeni' && !G.floor && KROKY.vezeni[z.k]) reflektor(G);
  if (z.z.pes && !G.floor) {
    pesSem(G);
    if (pes) {
      const d = Math.hypot(pes.x - G.me.x, pes.z - G.me.z);
      if (d > 3.5 && !pes.path.length) pes.goto((G.lvl.path([pes.x, pes.z], [G.me.x, G.me.z], { near: true, max: 4000 }) || []).slice(0, -1));
      if ((haf -= 0.5) < 0) {
        haf = 12 + Math.random() * 14;
        audio.sfx('bark', { vol: 0.25 });
      }
    }
  } else if (pes) pesPryc();
}
