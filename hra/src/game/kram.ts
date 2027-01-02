// Vlastní krám: stojí před domem, na regálech leží, co do něj hráč dal, a ceny určuje on.
// Lidé přicházejí podle toho, kolik jich v okolí žije a jakou má krám pověst. Prodává ten, kdo má práci u pultu;
// když tam nikdo není, stojí na pultu kasička. A kdo chce, může se za pult postavit sám.
import type { Hra } from './base';
import type { City, Crew, St } from '../core/state';
import {
  S,
  add,
  clamp,
  dayN,
  has,
  ktereKusy,
  hour,
  it,
  jeZam,
  kPraci,
  mod,
  proDrzi,
  spend,
  stat,
  stormV,
  svoje,
  temp,
  tempV,
  val,
  volne,
  kapsa,
  dost
} from '../core/state';
import { rng, hash, type Rng } from '../core/rng';
import { OPIJE, ITEMS } from '../data/items';
import { druhyV, type DruhV } from '../data/druhy';
import { LIDE_K, KRAMY, JMENA_K, OBORY, type DruhK, type Obor } from '../data/kram';
import { lakaU } from './mojeulice';
import { dropProp, type Estate, type Prop } from '../world/estate';
import { najdiMisto, pridej } from '../world/pridane';
import type { P2 } from '../world/level';
import { PROPS, propBox, type PropKind } from '../world/props';
import { nasobek, naCenu, obrat } from './obchod';
import { platny } from './domov';
import { svojePrace } from './uceni';
import { lezi, zdravy } from './parta';
import { oken } from './obyvatele';
import { drzi, kPrevozu, vlastnich } from './dvory';
import { trate, zKterych } from './koleje';
import { domov } from './svet';

export interface Objednavka {
  i: string;
  n: number;
  c: number;
  do: number;
  kdo: string;
  por: string;
}
export interface Kram {
  /** město, ve kterém stojí */ m: string;
  p: [number, number, number];
  l: 1 | 2 | 3;
  jm: string;
  b: number;
  /** co leží na regálech */ Z: St[];
  /** násobek obvyklé ceny: podle druhu, nebo přímo podle věci */ c: Record<string, number>;
  /** co se ráno samo doplní ze skladu: do kolika kusů */ d: Record<string, number>;
  t: number;
  pov: number;
  /** posledních čtrnáct dní: [tržba, prodáno lidem, odešlo s prázdnou] */ D: [number, number, number][];
  dn: [number, number, number, number];
  /** kolik z tržby dnes a včera byly splátky dluhů: ty noviny hlásí zvlášť */ sp?: number;
  spv?: number;
  den: number;
  /** co lidé dnes chtěli a nebylo */ ch: Record<string, number>;
  /** kolik se čeho prodalo celkem */ pr: Record<string, number>;
  /** kolik prodaných kusů ještě může někdo přinést zpátky: každý jen jednou */ rk?: Record<string, number>;
  /** za kolik se ty kusy prodaly, od nejstaršího: tolik se při reklamaci vrací */ rc?: Record<string, number[]>;
  ob: Objednavka[];
  dl: { c: number; den: number; kdo: string; ok: boolean }[];
  /** zavřeno na petlici */ zav?: 1;
  /** krám je zavřený a otevřel se jen na chvíli, co hráč stojí za pultem */ ja?: 1;
  /** do kterého dne má krám klid od kontroly */ raz?: number;
  /** do kdy u krámu hraje muzika */ hud?: number;
  /** do kdy je před krámem uklizeno */ uk?: number;
  /** stálí zákazníci: kolikrát už odešli spokojení */ st?: Record<string, number>;
  /** na co se krám dal; nic = smíšené zboží */ obor?: string;
}
export const kram = (): Kram | undefined => S?.kram;
/** Krám, který stojí tady a prodává. */
export const uKramu = (c: City) => (S?.kram && S.kram.m === c.id ? S.kram : undefined);
/** Krám, který zůstal v bývalém domově: stojí tam zavřený a čeká, až tu hráč zase bude bydlet. */
export const zavrenyKram = (c: City): Kram | undefined => S?.kramy?.[c.id];
/** Krám, který tu stojí, otevřený i zavřený. */
export const kramV = (c: City) => uKramu(c) || zavrenyKram(c);
/**
 * Krám patří k domovu, před kterým vyrostl. Když je domov jinde, zavře se a na novém místě se staví znovu;
 * zboží z regálů leží ve skladu tam, dlužníci zaplatí hned a co bylo objednané, to padá bez ostudy. Vrátí, kolik zaplatili.
 */
export function kramDoma(): number {
  const d = domov(),
    k = S.kram;
  let rub = 0;
  if (d && k && k.m !== d) {
    const c = S.cities[k.m];
    if (c) {
      for (const { cn: _, ...s } of k.Z.splice(0)) add(c.id === S.city ? S.store : (c.sklad ||= []), s);
      for (const q of k.dl.splice(0)) if (q.ok) rub += q.c;
      kapsa((rub = Math.round(rub)));
      k.ob = [];
      k.ch = {};
      delete k.ja;
      (S.kramy ||= {})[k.m] = k;
    }
    delete S.kram;
  }
  const z = d && !S.kram && S.kramy?.[d];
  if (z) {
    z.t = S.t;
    // poslední den před odchodem patří do knihy; co se pak prodalo, je za zavřené dny nula
    const pryc = dayN() - z.den;
    if (pryc > 0) {
      // zavřený krám na pověsti neztrácí: po návratu je takový, jaký byl
      const pov = z.pov;
      uzaverka(z, dayN());
      z.pov = pov;
      for (let i = 1; i < Math.min(15, pryc); i++) z.D.push([0, 0, 0]);
      z.D = z.D.slice(-14);
    }
    S.kram = z;
    delete S.kramy![d];
  }
  return rub;
}
export const DK = (k: Kram) => KRAMY[k.l - 1];
export const OD = 8,
  DO = 20;
/** Obor krámu; smíšené zboží žádný nemá. */
export const oborK = (k: Kram): Obor | undefined => OBORY[k.obor || ''];
/** Lékárna má noční okénko: zvoní se u ní celou noc. */
export const vNoci = (k: Kram) => k.obor === 'leky';
/** Chodí v tuhle hodinu lidé nakupovat? */
export const prodejni = (k: Kram, h = hour()) => vNoci(k) || (h >= OD && h < DO);
const jeNoc = (t: number) => {
  const h = (t % 1440) / 60;
  return h < OD || h >= DO;
};
/** Kam věc v krámě patří. Džíny jsou jinde cennost, ale v Oděvech visí mezi kalhotami. */
export const katK = (obor: string | undefined, i: string): string => (obor === 'odev' && i === 'dziny' ? 'odev' : ITEMS[i].cat);
/** Nese tahle věc do oboru, na který se krám dal? Ve smíšeném zboží patří na regál všechno. */
export const doOboru = (k: Kram, i: string) => !oborK(k) || oborK(k)!.kat.includes(katK(k.obor, i));
/** Kolik druhů zboží z oboru vůbec existuje: malý obor nemusí mít plný univermag, aby v něm bylo z čeho vybírat. */
const druhuOboru = (o: Obor) => Object.keys(ITEMS).filter(i => o.kat.includes(ITEMS[i].cat) && ITEMS[i].val > 0).length;
/** Jaký díl lidí shání něco z oboru. */
export function zajem(k: Kram, o = oborK(k)): number {
  if (!o) return 1;
  let vse = 0,
    nas = 0;
  for (const d of Object.values(LIDE_K)) {
    const s = Object.values(d.co).reduce((a, b) => a + b, 0);
    vse += d.v[k.l - 1];
    nas += (d.v[k.l - 1] * o.kat.reduce((a, c) => a + (d.co[c] || 0), 0)) / s;
  }
  return nas / vse;
}
/** Kolik lidí přijde do krámu jednoho oboru proti smíšenému zboží: ti, kdo ho hledají, a k nim i lidé z druhého konce města. */
export const navalOboru = (k: Kram, o = oborK(k)) => (o ? Math.min(1, 0.25 + zajem(k, o) * 2) : 1);
/** Čím je který obor zvláštní: kolikrát víc lidí zrovna teď přijde. */
const CHVILE: Record<string, (k: Kram, t: number) => number> = {
  leky: (_, t) => (jeNoc(t) ? 0.3 : 1),
  jidlo: (_, t) => ((t % 1440) / 60 < 10 ? 1.8 : 1),
  odev: (k, t) => ((S.cities[k.m] ? tempV(S.cities[k.m], Math.min(t, S.t)) : temp()) < -10 ? 2 : 1)
};
/** Dá krám na obor, nebo zpátky na smíšené zboží. */
export function naObor(G: Hra, id?: string) {
  const k = S.kram;
  if (!k) return;
  const spalo = !prodejni(k);
  if (id && OBORY[id] && k.obor !== id) k.obor = id;
  else delete k.obor;
  k.ch = {};
  // zavřený krám čekal na ráno; kdo teď otevřel okénko na noc, u toho se první zákazník ozve jako uprostřed každé jiné noci
  if (spalo && prodejni(k) && k.t > S.t) k.t = Math.min(k.t, S.t + odstup(k, S.t) * nahoda().f(0.2, 1));
  prekresliKram(G);
}
export const otevreno = (k: Kram) => !k.zav && prodejni(k) && !(S.van && S.cities[k.m]?.kraj === S.van.kr && S.t > S.van.od && S.t < S.van.do);
const sviti = (k: Kram) => k === S.kram && !k.zav && (vNoci(k) || (hour() > 6 && hour() < 23));

// ——— kde stojí ———
const vpredu = (E: Estate, k: string, x: number, z: number): boolean => {
  const d = PROPS[k as PropKind];
  for (let a = -d.w / 2 + 0.5; a < d.w / 2; a++)
    for (let b = 1; b < 5; b++) if (!E.lvl.free(Math.floor(x + a), Math.floor(z + d.d / 2 + b - 0.5))) return false;
  return true;
};
/** Volné místo před domem, na které je vidět a před které se vejde fronta. */
export function mistoKramu(G: Hra, l: 1 | 2 | 3, od?: P2): P2 | null {
  const E = G.city,
    c = G.c,
    en = E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec),
    k = KRAMY[l - 1].k,
    [ox, oz] = od || en?.out || [E.w / 2, E.h / 2],
    dvur = (x: number, z: number) =>
      !!c.yard?.m.some(m => Math.abs(m.x - x) < 8 && Math.abs(m.z - z) < 7) || !!c.yard?.b.some(b => Math.abs(b.x - x) < 7 && Math.abs(b.z - z) < 6);
  return najdiMisto(E, k, ox, oz + (od ? 0 : 9), {
    max: 60,
    kram: true,
    vyhni: (x, z) => {
      if (en && Math.hypot(x - en.out[0], z - en.out[1]) < 4 + PROPS[k as PropKind].w / 2) return true;
      if (dvur(x, z) || !vpredu(E, k, x, z)) return true;
      if (!en) return false;
      const p = E.lvl.path(en.out, [Math.round(x), Math.round(z + PROPS[k as PropKind].d / 2 + 2)], { near: true, max: 20000 });
      return !p || p.length > 90;
    }
  });
}
/** Který druh zboží leží na kterém regálu: podle toho, kolik ho v krámě je. */
export function regaly(k: Kram): string[] {
  const n = [4, 8, 14][k.l - 1],
    W: Record<string, number> = {};
  for (const s of k.Z) {
    const c = katK(k.obor, s.i);
    W[c] = (W[c] || 0) + 1 + Math.min(2, s.n / 12);
  }
  const K = Object.keys(W).sort((a, b) => W[b] - W[a]),
    // prázdný krám má prázdné regály, plný všechny; mezi tím se plní od prvního
    plno = Math.min(n, Math.ceil((k.Z.length / DK(k).mist) * n * 1.6)),
    o: string[] = [];
  if (!K.length) return Array(n).fill('');
  for (let i = 0; i < plno; i++) {
    const x = K.reduce((a, b) => (W[b] > W[a] ? b : a));
    o.push(x);
    W[x] /= 1.9;
  }
  const r = rng(hash(k.jm + o.join()));
  return r.shuf([...o, ...Array(n - plno).fill('')]);
}
/** Jak krám vypadá: jméno, barva štítu, regály a vývěska oboru. */
export const txt = (k: Kram) => `${k.jm}|${k.b}|${regaly(k).join()}|${k.obor || ''}`;
const najdi = (E: Estate): Prop | undefined => E.props.find(p => (p as any).kram && !p.off);
/** Postaví krám při skládání ulice. */
export function postavKram(c: City, E: Estate) {
  const k = kramV(c);
  if (!k) return;
  const j = pridej(E, DK(k).k, k.p[0], k.p[1], k.p[2], { on: sviti(k) });
  E.props[j].txt = txt(k);
  (E.props[j] as any).kram = 1;
}
/** Políčka, která krám zabírá, i když ještě nestojí. */
export const obrysKramu = (c: City) => {
  const k = kramV(c);
  return k && propBox({ k: DK(k).k, x: k.p[0], z: k.p[1], ry: k.p[2] } as Prop);
};
/** Hráč krám zvedl (null), nebo ho postavil jinam. */
export function presunKram(G: Hra, p: [number, number, number] | null) {
  const k = kramV(G.c),
    q = G.city && najdi(G.city);
  if (!k) return;
  if (q) {
    const L = G.city.lamps.filter(l => l.color !== SVIT[k.l - 1] || Math.hypot(l.x - q.x, l.z - q.z) > 9);
    G.bezDvora(() => dropProp(G.city, G.city.props.indexOf(q)));
    G.city.lamps = L;
    G.view.rechunk(q);
  }
  if (p) {
    k.p = p;
    G.bezDvora(() => postavKram(G.c, G.city));
    G.view.rechunk(najdi(G.city)!);
  }
  G.outLamps();
}
/** Stojí na ulici? Když ho hráč zrovna přenáší, tak ne. */
export const stojiKram = (G: Hra) => !!G.city && !!najdi(G.city);
/** Regály, štít nebo světla se změnily: krám se překreslí tam, kde stojí. */
export function prekresliKram(G: Hra, vzdy = false) {
  const k = kramV(G.c),
    p = G.city && najdi(G.city);
  if (!k || !p) return;
  const t = txt(k),
    on = sviti(k);
  if (!vzdy && p.txt === t && !!p.on === on && p.k === DK(k).k) return;
  if (p.k !== DK(k).k || vzdy) {
    const i = G.city.props.indexOf(p);
    G.bezDvora(() => {
      dropProp(G.city, i);
      G.city.lamps = G.city.lamps.filter(l => Math.hypot(l.x - p.x, l.z - p.z) > 9 || l.y < 2.2 || l.y > 2.65);
      postavKram(G.c, G.city);
    });
    G.view.rechunk(p);
    G.view.rechunk(najdi(G.city)!);
  } else {
    p.txt = t;
    if (!!p.on !== on) {
      p.on = on;
      const L = G.city.lamps,
        i = L.findIndex(l => Math.hypot(l.x - p.x, l.z - p.z) < 8 && l.color === SVIT[k.l - 1]);
      if (!on && i >= 0) L.splice(i, 1);
      if (on && i < 0) L.push(lampa(k));
    }
    G.view.rechunk(p);
  }
  G.outLamps();
}
const SVIT = [0xffb765, 0xffc27a, 0xffd09a];
const smer = (k: Kram): P2 => [Math.round(Math.sin(k.p[2])), Math.round(Math.cos(k.p[2]))];
const lampa = (k: Kram) => {
  const [dx, dz] = smer(k),
    [y, z, int, dist] = [
      [2.6, 0.9, 22, 13],
      [2.5, 2.9, 34, 17],
      [2.6, 4.6, 60, 26]
    ][k.l - 1];
  return { x: k.p[0] + dx * z, y, z: k.p[1] + dz * z, color: SVIT[k.l - 1], int, dist } as Estate['lamps'][number];
};
/** Kde stojí zákazník a kde prodavač. */
export const predPult = (k: Kram, i = 0): [number, number] => {
  const [dx, dz] = smer(k),
    q = PROPS[DK(k).k as PropKind].d / 2 + 0.55 + i * 1.05,
    bok = [0, 1.35, 0][k.l - 1] + (i ? Math.sin(i * 2.1) * 0.3 : 0);
  return [k.p[0] + dx * q + dz * bok, k.p[1] + dz * q - dx * bok];
};
/**
 * Kudy stojí fronta, `n` míst od pultu. Vede rovně; kde stojí dům, stroj nebo suť, tam se stočí podél nich.
 * Kratší seznam = víc lidí se před krám nevejde.
 */
export function rada(E: Estate, k: Pick<Kram, 'p' | 'l'>, n = 4): P2[] {
  const K = k as Kram,
    L = E.lvl,
    o = propBox({ k: DK(K).k, x: k.p[0], z: k.p[1], ry: k.p[2] } as Prop),
    uPultu = (x: number, z: number) => x >= o.x && x < o.x + o.w && z >= o.z && z < o.z + o.h,
    volno = (x: number, z: number) => L.free(Math.floor(x), Math.floor(z)),
    // postava má ramena: nesmí jimi zajet do zdi, o pult se ale opřít smí
    jde = ([x, z]: P2) =>
      volno(x, z) && !uPultu(x, z) && [-0.24, 0.24].every(a => (volno(x + a, z) || uPultu(x + a, z)) && (volno(x, z + a) || uPultu(x, z + a))),
    spoj = (a: P2, b: P2) => [0.25, 0.5, 0.75].every(t => jde([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])),
    rovne = Math.atan2(...smer(K));
  let nej: P2[] = [];
  const dal = (R: P2[], uhel: number, strana: number) => {
    if (R.length > nej.length) nej = R;
    if (nej.length >= n) return;
    const p = R.at(-1)!,
      r = predPult(K, R.length),
      // napřed rovně, pak čím dál ostřeji a na tu stranu, kam se řada už stáčí
      M: [P2, number][] = uhel === rovne ? [[r, rovne]] : [];
    for (const o of [0, 0.5, 1, 1.5])
      for (const s of o ? [strana, -strana] : [1])
        M.push([[p[0] + Math.sin(uhel + o * s) * 1.05, p[1] + Math.cos(uhel + o * s) * 1.05], uhel + o * s]);
    for (const [q, u] of M) {
      if (nej.length >= n) return;
      if (jde(q) && spoj(p, q) && R.every(v => Math.hypot(v[0] - q[0], v[1] - q[1]) > 0.85)) dal([...R, q], u, Math.sign(u - uhel) || strana);
    }
  };
  const prvni = predPult(K);
  if (jde(prvni)) dal([prvni], rovne, 1);
  return nej;
}
/** Proč na tomhle místě krám stát nemůže: lidé by se k pultu nedostali. Prázdné = může. */
export const neLide = (E: Estate, k: Pick<Kram, 'p' | 'l'>): string => (rada(E, k, 3).length < 3 ? 'Před pultem není místo pro zákazníky' : '');
export const zaPult = (k: Kram, i = 0): [number, number] => {
  const [dx, dz] = smer(k),
    q = [0.12, 1.1, 1.5][k.l - 1],
    bok = [-0.35, 1.35, -0.3][k.l - 1] + i * 1.5;
  return [k.p[0] + dx * q + dz * bok, k.p[1] + dz * q - dx * bok];
};
export const vyskaPult = (k: Kram) => [0.12, 0.2, 0.27][k.l - 1];
export const uhelKramu = (k: Kram) => k.p[2];

// ——— stavba ———
export function neKram(G: Hra, l: number): string {
  const d = KRAMY[l - 1];
  if (domov() !== G.c.id) return 'Krám se staví doma';
  if ((G.c.lidi || 0) + G.c.crew.length + S.parta.length < d.obyv) return `Nejdřív ať tu žije aspoň ${d.obyv} lidí`;
  if (!G.can(d.cena)) return dost(zKterych(), d.cena) ? 'Materiál je ve voze, napřed ho vylož' : 'Chybí materiál';
  if (S.rub < d.rub) return `Chybí ${Math.ceil(d.rub - S.rub)} ₽`;
  return '';
}
/** Postaví nebo zvětší krám. Vrací, co se nepovedlo. */
export function stavKram(G: Hra, l: 1 | 2 | 3): string {
  const ne = neKram(G, l);
  if (ne) return ne;
  const k0 = uKramu(G.c),
    stary = k0 && najdi(G.city);
  if (stary) {
    const i = G.city.props.indexOf(stary);
    G.bezDvora(() => {
      dropProp(G.city, i);
      G.city.lamps = G.city.lamps.filter(q => q.color !== SVIT[k0!.l - 1]);
    });
  }
  const m = mistoKramu(G, l, k0 ? [k0.p[0], k0.p[1]] : undefined) || mistoKramu(G, l);
  if (!m) {
    if (stary) (G.bezDvora(() => postavKram(G.c, G.city)), G.view.rechunk(stary), G.outLamps());
    return 'Kolem domu není dost místa';
  }
  const d = KRAMY[l - 1];
  G.pay(d.cena);
  kapsa(-d.rub);
  if (k0) {
    k0.l = l;
    k0.p = [m[0], m[1], 0];
    k0.pov = clamp(k0.pov + 8, 0, 100);
    if (l === 3 && k0.jm === JMENA_K[0][0]) k0.jm = 'УНИВЕРМАГ';
  } else
    S.kram = {
      m: G.c.id,
      p: [m[0], m[1], 0],
      l,
      jm: JMENA_K[0][0],
      b: 0,
      Z: [],
      c: {},
      d: {},
      t: S.t,
      pov: 40,
      D: [],
      dn: [0, 0, 0, 0],
      den: dayN(),
      ch: {},
      pr: {},
      ob: [],
      dl: []
    };
  G.bezDvora(() => postavKram(G.c, G.city));
  if (stary) G.view.rechunk(stary);
  G.view.rechunk(najdi(G.city)!);
  G.outLamps();
  stat('kram');
  G.xp([60, 220, 900][l - 1]);
  return '';
}

// ——— zboží a ceny ———
export const jednu = (s: St): St => ({ ...s, n: 1 });
/** Kolik se za jeden kus ve městě běžně dává. */
export const obvykla = (k: Kram, s: St) => Math.max(0.1, val(jednu(s)) * nasobek(s.i, k.m.split('#')[0]));
/** Cena celého druhu. Materiál míval cenu jednu, náboje svou: platí, dokud si je hráč nezmění. */
export const kratD = (k: Kram, d: DruhV) => k.c[d] ?? (d === 'surovina' || d === 'vyrobek' ? k.c.material : undefined) ?? 1;
/** Vlastní cena: u zboží platí pro celý druh, výstroj má na regálu každý kus své místo i svou cenovku. */
const svaC = (k: Kram, s: St): number | undefined => (it(s).slot ? s.cn : k.c[s.i]);
const dejC = (k: Kram, s: St, x?: number) => {
  if (x == null) it(s).slot ? delete s.cn : delete k.c[s.i];
  else if (it(s).slot) s.cn = x;
  else k.c[s.i] = x;
};
/** Má tahle věc cenu nastavenou zvlášť? Jinak jede s cenou celého regálu. */
export const vlastniC = (k: Kram, s: St) => svaC(k, s) != null;
/** Násobek celého regálu, na kterém věc leží. */
export const kratR = (k: Kram, s: St) => k.c[druhyV(s.i)[0]] ?? k.c[it(s).cat] ?? 1;
export const kratK = (k: Kram, s: St) => svaC(k, s) ?? kratR(k, s);
/** Násobky po dvacetinách, od poloviny do trojnásobku. */
const krokC = (x: number) => clamp(Math.round(x * 20) / 20, 0.5, 3);
/** Změní cenu jedné věci. Když se vrátí na cenu regálu, jede zase s ním. */
export function cenaVeci(k: Kram, s: St, d: number) {
  const x = krokC(kratK(k, s) + d);
  dejC(k, s, x === krokC(kratR(k, s)) ? undefined : x);
}
export const cenaRegalu = (k: Kram, c: DruhV, d: number) => void (k.c[c] = krokC(kratD(k, c) + d));
/** Věc zase jede s cenou regálu. */
export const sRegalem = (k: Kram, s: St) => dejC(k, s);
export const cenaK = (k: Kram, s: St) => naCenu(obvykla(k, s) * kratK(k, s));
export const slovoCeny = (x: number): [string, string] =>
  x < 0.8
    ? ['Za hubičku', 'd']
    : x < 0.97
      ? ['Levně', 'd']
      : x < 1.12
        ? ['Obvyklá cena', '']
        : x < 1.32
          ? ['Dráž', 'v']
          : x < 1.65
            ? ['Draho', 'z']
            : ['Loupež', 'z'];
export const mistaK = (k: Kram) => DK(k).mist - k.Z.length;
export const vejdeK = (k: Kram, s: St) => {
  const e = it(s).slot ? undefined : k.Z.find(x => x.i === s.i && !it(x).slot && (x.jm || '') === (s.jm || ''));
  if (it(s).slot) return mistaK(k) > 0 ? 1 : 0;
  return e ? DK(k).kus - e.n : mistaK(k) > 0 ? DK(k).kus : 0;
};
export const jdeProdat = (s: St) =>
  !jeZam(s) && !svoje(s) && ITEMS[s.i].val > 0 && !['uran', 'druzice', 'dil_rak', 'talony'].includes(s.i) && !s.u?.length;
/** Kolik kusů z hromádky jde na regál: kolik se vejde a jen hráčovy. Co někomu veze, to zákazníci nekoupí. */
export const vystaviSe = (k: Kram, z: St[], s: St) => Math.min(vejdeK(k, s), Math.floor(vlastnich(z)(s)));
/** Přesune kusy ze skladu nebo batohu na regál. Vrací, kolik se jich vešlo. */
export function vystav(z: St[], s: St, n: number): number {
  const k = S.kram;
  if (!k || !jdeProdat(s)) return 0;
  const m = Math.min(n, s.n, vystaviSe(k, z, s));
  if (m <= 0) return 0;
  s.n -= m;
  if (s.n <= 0) z.splice(z.indexOf(s), 1);
  add(k.Z, { ...s, n: m });
  return m;
}
export function stahni(kam: St[], s: St, n: number): number {
  const k = S.kram;
  if (!k) return 0;
  const m = Math.min(n, s.n),
    { cn: _, ...kus } = s;
  // cenovka zůstane v krámu, náboje v zásobníku
  add(kam, { ...kus, n: m });
  uber(k, s, m);
  // co hráč stáhl celé, to se samo zase nevystaví; po vyprodání se doplňuje dál
  if (!k.Z.some(x => x.i === s.i)) delete k.d[s.i];
  return m;
}
/** Leží toho na regálu ještě tolik? */
export const naRegalu = (k: Kram, s: St, n = 1) => n > 0 && s.n >= n && k.Z.includes(s);
/** Vezme z regálu, jen když tam věc opravdu je; jinak se nestane nic a vrátí ne. */
export const uber = (k: Kram, s: St, n: number): boolean => {
  if (!naRegalu(k, s, n)) return false;
  s.n -= n;
  if (s.n <= 0) k.Z.splice(k.Z.indexOf(s), 1);
  return true;
};

// ——— kolik lidí chodí ———
const byva = (k: Kram) => {
  const c = S.cities[k.m];
  return c ? (c.lidi || 0) * 0.5 + oken(c) * 0.6 : 0;
};
export const naTrati = (k: Kram) => trate().some(u => u.split('|').includes(k.m));
/** O kolik víc lidí přijde, když je před krámem uklizeno. */
export const UKLIZENO = 1.15;
/** Proč dnes do krámu nikdo nepřijde; '' = přijdou. Totéž rozhoduje i o tom, jestli někdo opravdu přijde. */
export const procNikdo = (k: Kram, t = S.t): string =>
  k.zav
    ? 'Je zavřeno.'
    : !k.Z.length
      ? 'Regály jsou prázdné. Vystav zboží a lidé začnou chodit.'
      : S.van && S.cities[k.m]?.kraj === S.van.kr && t > S.van.od && t < S.van.do
        ? 'Venku je vánice.'
        : '';
/** Lidí za den a proč zrovna tolik. */
export function navstevnost(k: Kram, t = S.t, /** za pultem stojí hráč sám */ osobne = false): { n: number; z: [string, number][] } {
  const d = DK(k),
    okoli = clamp((3 + byva(k)) / [8, 24, 70][k.l - 1], 0.2, 1),
    pov = 0.45 + k.pov / 90,
    O = oborK(k),
    vyber = O
      ? clamp(0.35 + (k.Z.filter(s => doOboru(k, s.i)).length / Math.min(d.mist, druhuOboru(O) * 0.8)) * 0.9, 0.35, 1.15)
      : clamp(0.35 + (k.Z.length / d.mist) * 0.9, 0.35, 1.15),
    obor = O ? navalOboru(k, O) : 1,
    chvile = CHVILE[k.obor || '']?.(k, t) ?? 1,
    vlak = naTrati(k) ? 1.2 : 1,
    hud = (k.hud || 0) > t ? 1.25 : 1,
    uk = (k.uk || 0) > t ? UKLIZENO : 1,
    ul = lakaU(S.cities[k.m]),
    P = prodavaci(k).length + +osobne,
    obsluha = P ? 1 + (Math.min(P, mistUPultu(k)) - 1) * FRONTA : 0.55;
  return {
    n: d.lidi * okoli * pov * vyber * vlak * hud * uk * ul * obsluha * obor * chvile,
    z: [
      ['lidí v okolí', okoli],
      ['pověst', pov],
      ['výběr', vyber],
      ...(O ? [[`jen ${O.cs.toLowerCase()}`, obor] as [string, number]] : []),
      ...(chvile !== 1 ? [[CHVILE_CS[k.obor!], chvile] as [string, number]] : []),
      ...(vlak > 1 ? [['cestující z vlaku', vlak] as [string, number]] : []),
      ...(hud > 1 ? [['muzika', hud] as [string, number]] : []),
      ...(uk > 1 ? [['čistý chodník', uk] as [string, number]] : []),
      ...(ul > 1 ? [['hezká ulice', ul] as [string, number]] : []),
      ...(obsluha < 1 ? [['jen kasička', obsluha] as [string, number]] : []),
      ...(obsluha > 1 ? [[P > 2 ? 'tři u pultu' : 'dva u pultu', obsluha] as [string, number]] : [])
    ]
  };
}
/** Kolik lidí se u pultu uživí: ve stánku jeden, v univermagu tři. */
export const mistUPultu = (k: Kram) => k.l;
/** Koho hráč k pultu postavil a není mu nic: nejšikovnější první, při stejném umu ten, kdo tu je déle. */
const uPultu = (k: Kram): Crew[] =>
  (S.cities[k.m]?.crew || []).filter(q => q.job === 'prodava' && zdravy(q)).sort((a, b) => platny(b, 'prodava') - platny(a, 'prodava'));
/** Kdo prodává: první je v záhlaví, na ulici i ve výpočtu. */
export const prodavaci = (k: Kram): Crew[] => uPultu(k).slice(0, mistUPultu(k));
/** Komu místo u pultu patří, ale teď stůně. Vrátí se, až vstane. */
export const stunou = (k: Kram): Crew[] => (S.cities[k.m]?.crew || []).filter(q => q.job === 'prodava' && lezi(q));
/** Kdo by musel od pultu, kdyby si tam stoupl další: napřed záskok, pak ten, komu to jde nejhůř. */
export function vystrida(k: Kram): Crew | undefined {
  const L = uPultu(k);
  return L.length < mistUPultu(k) ? undefined : L.findLast(q => q.zas) || L.at(-1);
}
/** Od pultu zpátky: učeň k mistrovi, vyučený ke svému řemeslu, ostatní k tomu, co umí nejlíp. */
const odPultu = (q: Crew) => {
  q.job = svojePrace(q, 'obc');
  delete q.pred;
  delete q.zas;
};
/** Pošle od pultu ty, na které tam nezbylo místo: záskok za toho, kdo se uzdravil, nebo když je krám menší. */
export function srovnejPult(k: Kram) {
  while (uPultu(k).length > mistUPultu(k)) odPultu(vystrida(k)!);
}
/** Postaví člověka k pultu, nebo ho odvolá. Kdo tam už nemá místo, vrátí se ke své práci. Kdo stůně, ten prodávat nejde. */
export function kPultu(k: Kram, q: Crew) {
  if (q.job === 'prodava') return odPultu(q);
  if (!zdravy(q)) return;
  const ven = vystrida(k);
  if (ven) odPultu(ven);
  if (stunou(k).length) q.zas = 1;
  q.pred = q.job;
  q.job = 'prodava';
}
/** Víc lidí u pultu obslouží víc zákazníků, než stihnou odejít: za každého dalšího o pětinu. */
const FRONTA = 0.2;

// ——— jeden zákazník ———
const druhR = (k: Kram, r: Rng): DruhK => {
  const O = oborK(k);
  return r.w(
    Object.fromEntries(
      Object.entries(LIDE_K).map(([i, d]) => {
        // do krámu jednoho oboru jdou jen ti, kdo z něj něco chtějí; za starožitnostmi přijedou sběratelé odjinud
        const nas = O ? O.kat.reduce((a, c) => a + (d.co[c] || 0), 0) / Object.values(d.co).reduce((a, b) => a + b, 0) : 1;
        return [
          i,
          d.v[k.l - 1] * nas * (i === 'sberatel' || i === 'cestovatel' ? 0.4 + k.pov / 70 : 1) * (i === 'sberatel' && k.obor === 'starina' ? 3 : 1)
        ];
      })
    )
  ) as DruhK;
};
export interface Prani {
  d: DruhK;
  cat: string;
  /** kolik má v kapse */ pen: number;
  /** jaký násobek obvyklé ceny ještě snese */ och: number;
}
export function prani(k: Kram, r: Rng, d = druhR(k, r)): Prani {
  const L = LIDE_K[d],
    O = oborK(k),
    W: Record<string, number> = O ? Object.fromEntries(Object.entries(L.co).filter(([c]) => O.kat.includes(c))) : { ...L.co },
    c = S.cities[k.m];
  // koho si sem přivedla příhoda, a ne obor, ten se u pultu aspoň podívá na to, co se tu vede
  if (O && !Object.keys(W).length) for (const c of O.kat) W[c] = 1;
  // mrzne tam, kde krám stojí, a v tu chvíli, kdy zákazník přišel
  if ((c ? tempV(c, Math.min(k.t, S.t)) : temp()) < -10) {
    if (W.odev) W.odev *= 1.7;
    if (W.material) W.material *= 1.3;
  }
  // lidé vědí, co krám vede: za tím, co tu nikdy nebylo, chodí méně
  for (const c in W) if (!k.Z.some(s => katK(k.obor, s.i) === c)) W[c] *= 0.45;
  const bohatost = (0.75 + 0.25 * k.l) * (1 + Math.min(0.8, byva(k) / 90));
  // v noci u okénka a u lovců se na cenu nehledí
  const och = (vNoci(k) && jeNoc(k.t) ? 1.5 : k.obor === 'lov' ? 1.2 : 1) * 1.07;
  return { d, cat: r.w(W), pen: r.f(...L.pen) * bohatost, och: r.f(...L.och) * och };
}
/** Jak se chvíle, kdy k oboru chodí jinak než jindy, jmenuje v přehledu. */
const CHVILE_CS: Record<string, string> = { leky: 'noční okénko', jidlo: 'ranní fronta', odev: 'mrzne' };
const NARAZ: Record<string, number> = { jidlo: 4, leky: 2, material: 14, naboje: 40 };
/** Co se dá prodat dítěti: levné a nic, po čem se motá hlava. */
export const proDite = (s: St) => ITEMS[s.i].val < 30 && !OPIJE.has(s.i);
/** Co si z regálů vybere: [věc, kusů], nebo proč nic. */
export function vyber(k: Kram, p: Prani, r: Rng): { s: St; n: number } | 'nemas' | 'drahe' | 'chude' {
  const L = k.Z.filter(s => katK(k.obor, s.i) === p.cat && (p.d !== 'dite' || proDite(s)));
  if (!L.length) return 'nemas';
  const J = L.filter(s => kratK(k, s) <= p.och);
  if (!J.length) return 'drahe';
  const M = J.filter(s => cenaK(k, s) <= p.pen);
  if (!M.length) return 'chude';
  const i = +r.w(Object.fromEntries(M.map((s, i) => [i, (1 + it(s).q * 0.4) / (0.4 + kratK(k, s) ** 2)]))),
    s = M[i],
    n = clamp(
      Math.floor((p.pen * r.f(0.4, 1)) / cenaK(k, s)),
      1,
      Math.min(s.n, (NARAZ[it(s).cat] || 1) * (k.obor === 'dilna' && it(s).cat === 'material' ? 3 : 1))
    );
  return { s, n };
}
/** Kolik nábojů je v zásobníku vystavené zbraně. Zákazník je neplatí, a tak si je nechá hráč. */
export const nabitoV = (s: St) => (it(s).slot && it(s).ammo && s.z! > 0 ? s.z! : 0);
/** Kolik vlastních nábojů se teď vejde do zásobníku z toho, co je po ruce. Svěřené se samy nenabijí. */
export const kNabiti = (s: St, Ls: St[][]): number => {
  const d = it(s);
  return d.slot && d.mag && d.ammo
    ? Math.max(
        0,
        Math.min(
          d.mag - (s.z || 0),
          Ls.reduce((n, L) => n + vlastni(L, d.ammo!), 0)
        )
      )
    : 0;
};
const vlastni = (L: St[], i: string) => Math.max(0, has(L, i) - drzi(L, i));
/** Nabije zbraň mimo boj a vrátí, kolik nábojů do ní šlo. */
export function nabijZ(s: St, Ls: St[][]): number {
  const n = kNabiti(s, Ls);
  if (n > 0 && spend(Ls, it(s).ammo!, n, undefined, L => vlastni(L, it(s).ammo!))) s.z = (s.z || 0) + n;
  return Math.max(0, n);
}
/** Věc odejde z regálu s hráčovým vědomím. Náboje ze zásobníku nikdo nezaplatil: vrátí se do skladu, jako na trhu i u objednávky. */
export function vydej(k: Kram, s: St, n: number): boolean {
  const nab = nabitoV(s);
  if (!uber(k, s, n)) return false;
  if (nab) {
    const c = S.cities[k.m];
    add(!c || k.m === S.city ? S.store : (c.sklad ||= []), { i: it(s).ammo!, n: nab });
    s.z = 0;
  }
  return true;
}
/** Prodej: věc z regálu, peníze do kapsy, zápis do knihy. `k tomu` = druhá věc pro stejného zákazníka. Co na regálu není, to se neprodá. */
export function prodano(k: Kram, s: St, n: number, c: number, kTomu = false): boolean {
  const x = c / Math.max(0.1, obvykla(k, s) * n);
  if (!vydej(k, s, n)) return false;
  if (!kTomu) k.dn[1]++;
  zapisProdej(k, s.i, n, c);
  povest(k, clamp((1.22 - x) * 1.1, -0.5, 0.6));
  return true;
}
/** Co udělá s pověstí krámu sleva: vstřícnost ji zvedne, ale kdo i tak platil moc, ten to řekne dál. */
export function slevaPov(k: Kram, s: St, n: number, c: number): number {
  const q = { pov: k.pov } as Kram;
  povest(q, SLEVA);
  povest(q, clamp((1.22 - c / Math.max(0.1, obvykla(k, s) * n)) * 1.1, -0.5, 0.6));
  return q.pov - k.pov;
}
export const SLEVA = 1.4;
/** O kolik klesne pověst krámu, když hráč slíbenou objednávku nesplní včas. */
export const NESPLNENO = 2;
/** Peníze do kapsy a do knihy: tržba, odbyt i součet, ať se prodalo přes pult, na dluh nebo na objednávku. */
function zapisProdej(k: Kram, i: string, n: number, c: number) {
  trzba(k, c);
  const r = kReklamaci(k);
  k.pr[i] = (k.pr[i] || 0) + n;
  if (c > 0 && VRACI.includes(ITEMS[i]?.cat)) {
    r[i] = (r[i] || 0) + n;
    // kdo přijde reklamovat, chce zpátky, co doopravdy zaplatil: pamatují se ceny posledních kusů
    const C = ((k.rc ||= {})[i] ||= []);
    for (let j = 0; j < Math.min(n, 12); j++) C.push(c / n);
    C.splice(0, C.length - 12);
  }
}
function trzba(k: Kram, c: number) {
  kapsa(c);
  k.dn[0] += c;
  // přesně, zaokrouhluje se až na očích: jinak by drobné prodeje dělaly víc než jeden velký
  S.stats.kramRub = Math.round(((S.stats.kramRub || 0) + c) * 100) / 100;
  // prodej jako každý jiný: počítá se do úkolů, žádostí i plánů
  obrat('prodano', c);
}
/** Na co si lidé chodí stěžovat. */
const VRACI = ['nastroj', 'cennost', 'odev', 'zbran'];
/** Prodané kusy, se kterými ještě nikdo nepřišel zpátky. Starší kniha je nerozlišovala: platí, co je v ní zapsané. */
export const kReklamaci = (k: Kram): Record<string, number> =>
  (k.rk ||= Object.fromEntries(Object.entries(k.pr).filter(([i]) => VRACI.includes(ITEMS[i]?.cat))));
/** Za kolik se kus, se kterým teď někdo přišel, prodal. Starší kniha ceny nezná: platí obvyklá. */
export const vratka = (k: Kram, i: string): number => k.rc?.[i]?.[0] ?? ITEMS[i].val * 0.8;
/** S tímhle kusem už někdo přišel, ať to dopadlo jakkoliv: podruhé se vrátit nedá. */
export function reklamovano(k: Kram, i: string) {
  const r = kReklamaci(k);
  k.rc?.[i]?.shift();
  if (--r[i] <= 0) {
    delete r[i];
    delete k.rc?.[i];
  }
}
export const povest = (k: Kram, d: number) => (k.pov = clamp(k.pov + d * (d > 0 ? 1.15 - k.pov / 100 : 0.4 + k.pov / 100), 0, 100));
export interface Navsteva {
  p: Prani;
  s?: St;
  n: number;
  c: number;
  jak: 'kup' | 'nemas' | 'drahe' | 'chude' | 'kradl';
}
/** Jeden člověk přijde, když u pultu nestojí hráč. */
export function navsteva(k: Kram, r: Rng): Navsteva {
  const p = prani(k, r),
    P = prodavaci(k),
    um = P.reduce((a, q) => Math.max(a, platny(q, 'prodava')), 0);
  // dobrý prodavač prodá i o něco dráž
  p.och *= 1 + Math.min(0.18, um * 0.08);
  const v = vyber(k, p, r);
  if (typeof v === 'string') {
    k.dn[2]++;
    if (v === 'nemas') k.ch[p.cat] = (k.ch[p.cat] || 0) + 1;
    povest(k, v === 'drahe' ? -0.26 : v === 'nemas' ? -0.18 : -0.05);
    return { p, n: 0, c: 0, jak: v };
  }
  const kus = jednu(v.s);
  if (!P.length && r.ch(0.1 + (1 - k.pov / 100) * 0.08) && !nablizku(k)) {
    uber(k, v.s, 1);
    k.dn[3]++;
    return { p, s: kus, n: 1, c: 0, jak: 'kradl' };
  }
  const c = cenaK(k, v.s) * v.n;
  prodano(k, v.s, v.n, c);
  return { p, s: kus, n: v.n, c, jak: 'kup' };
}
/** Stojí hráč u krámu? Za tím, kdo odjel, se krade dál, i kdyby ještě před chvílí stál u pultu. */
let U = false;
export const jsemU = (x: boolean) => (U = x);
const nablizku = (_k: Kram) => U;

// ——— čas ———
let RK: { s: object; r: Rng } | null = null;
const nahoda = (): Rng => {
  if (!RK || RK.s !== S) RK = { s: S, r: rng(hash('kram' + S.seed + Math.floor(S.t))) };
  return RK.r;
};
/** Kolik minut je v tu chvíli průměrně mezi dvěma zákazníky. */
function odstup(k: Kram, t: number): number {
  const c = S.cities[k.m];
  return ((DO - OD) * 60) / Math.max(0.5, navstevnost(k, t).n * ((c ? stormV(c, t) : 0) > 0.45 ? 0.5 : 1));
}
/** Dožene, co se od posledně u krámu událo. `vid` dostane každého, kdo přišel, když je hráč poblíž; `az` = jen do té chvíle. */
export function behKramu(vid?: (n: Navsteva) => void, az = S?.t) {
  const k = S?.kram;
  if (!k || az <= k.t) return;
  // za pultem stojí hráč: kdo přijde, toho obslouží on, ani o půlnoci za něj nikdo neprodává
  if (hracUPultu) return void (k.t = az);
  srovnejPult(k);
  const r = nahoda();
  let i = 0;
  while (k.t < az && i++ < 900) {
    const h = (k.t % 1440) / 60,
      den = Math.floor(k.t / 1440) + 1;
    if (den !== k.den) uzaverka(k, den);
    if (!vNoci(k) && h < OD) {
      k.t = Math.floor(k.t / 1440) * 1440 + OD * 60 + r.f(2, 30);
      continue;
    }
    if (!vNoci(k) && h >= DO) {
      k.t = (Math.floor(k.t / 1440) + 1) * 1440 + 1;
      continue;
    }
    const za = odstup(k, k.t);
    if (!procNikdo(k, k.t)) {
      const v = navsteva(k, r);
      if (S.t - k.t < 12) vid?.(v);
    }
    k.t += za * r.f(0.5, 1.5);
  }
}
let hracUPultu = false;
/** Hráč si stoupl za pult, nebo od něj odešel. */
export const obsluhuje = (ano: boolean) => void (hracUPultu = ano);
function uzaverka(k: Kram, den: number) {
  k.D.push([Math.round(k.dn[0]), k.dn[1], k.dn[2]]);
  if (k.D.length > 14) k.D.shift();
  k.dn = [0, 0, 0, 0];
  k.spv = k.sp;
  srovnejPult(k);
  delete k.sp;
  k.den = den;
  k.ch = {};
  // pověst sama od sebe pomalu bledne
  k.pov += (45 - k.pov) * 0.015;
}
/** Ráno: co se včera prodalo, doplní se ze skladu, dlužníci zaplatí. */
export function denKram(N: string[]) {
  const k = S.kram;
  if (!k) return;
  const c = S.cities[k.m];
  // kdo je na cestě, tomu se den počítá najednou až při příjezdu: napřed včerejšek, pak ranní zboží, a teprve potom dnešní zákazníci
  behKramu(undefined, Math.floor(S.t / 1440) * 1440);
  // přesně o půlnoci krám ještě nezačal nový den: včerejšek se uzavře teď, ať je v ranním hlášení ten správný
  if (k.den < dayN()) uzaverka(k, dayN());
  const v = k.D.at(-1);
  if (v && (v[1] || v[2]))
    N.push(
      `Krám: ${v[1]} ${v[1] === 1 ? 'zákazník' : v[1] > 1 && v[1] < 5 ? 'zákazníci' : 'zákazníků'}, +${Math.max(0, v[0] - Math.round(k.spv || 0))} ₽`
    );
  for (const d of [...k.dl])
    if (d.den <= dayN()) {
      k.dl.splice(k.dl.indexOf(d), 1);
      if (d.ok) {
        trzba(k, d.c);
        k.sp = (k.sp || 0) + d.c;
        N.push(`${d.kdo}: dluh v krámě zaplacen, +${Math.round(d.c)} ₽`);
      } else N.push(`${d.kdo}: dluh v krámě už nikdo nezaplatí`);
    }
  for (const o of [...k.ob]) if (o.do < dayN()) (k.ob.splice(k.ob.indexOf(o), 1), povest(k, -NESPLNENO));
  // doplňování ze skladu
  const sk = c && (c.id === S.city ? S.store : c.sklad);
  if (sk)
    for (const i in k.d) {
      let n = doplniSe(k, i).n;
      for (const s of sk.filter(s => s.i === i && jdeProdat(s))) if (n > 0) n -= vystav(sk, s, n);
    }
  behKramu();
}
/** Co se ráno doplní celé po řadě: co zabere poslední místo na regálu, to už druhému druhu nezbude. Druh → kolik a proč ne. */
export function ranoDoplni(k: Kram): Record<string, { n: number; ne: string }> {
  let mist = mistaK(k),
    posl = '';
  const o: Record<string, { n: number; ne: string }> = {};
  for (const i in k.d) {
    if (!k.d[i] || !ITEMS[i]) continue;
    const q = (o[i] = doplniSe(k, i)),
      nove = q.n > 0 && !k.Z.some(s => s.i === i && !(s.jm || ''));
    if (!nove) continue;
    if (mist > 0) (mist--, (posl = i));
    else o[i] = { n: 0, ne: posl ? `poslední místo ráno zabere ${ITEMS[posl].cs.toLowerCase()}` : 'na regálu není místo' };
  }
  return o;
}
/** Kolik kusů se ráno samo doplní ze skladu, a když nic, tak proč. Počítá to stejně ráno i okno krámu. */
export function doplniSe(k: Kram, i: string): { n: number; ne: string } {
  const c = S.cities[k.m],
    sk = c && (c.id === S.city ? S.store : c.sklad),
    ne = (t: string) => ({ n: 0, ne: t });
  if (!sk) return ne('');
  const chce = (k.d[i] || 0) - k.Z.filter(s => s.i === i).reduce((a, s) => a + s.n, 0),
    L = sk.filter(s => s.i === i),
    P = L.filter(jdeProdat);
  if (chce <= 0) return ne('');
  if (!L.length) return ne('ve skladu není z čeho');
  if (!P.length) return ne(L.some(s => jeZam(s)) ? 've skladu je zamčené' : 'neprodejné');
  // co si hráč doma nechává, to se samo neprodá
  const smi = kPrevozu(c.id, i);
  if (smi <= 0) return ne(drzi(sk, i) ? 'je to náklad na zakázku' : 'necháváš si to doma');
  const vejde = Math.max(...P.map(s => vejdeK(k, s)));
  if (vejde <= 0) return ne('na regálu není místo');
  return {
    n: Math.min(
      chce,
      smi,
      vejde,
      P.reduce((a, s) => a + s.n, 0)
    ),
    ne: ''
  };
}
// ——— objednávky ———
/** Objednávka je prodej: co je zamčené, to z batohu ani ze skladu nejde. Co už hráč vystavil na regál, to ano. */
const zamDruh = (i: string) => !it(i).slot && !!S.zamky?.includes(i);
/** Kolik kusů smí na objednávku odkud: z batohu a z regálu všechny hráčovy, ze skladu jen to, co přebývá nad „nechat si“. Co někomu veze, to neprodá. */
const zeSkladu = (i: string) => (L: St[]) => (L === S.store ? Math.min(kPrevozu(S.city, i), kPraci(L, i)) : kPraci(L, i));
/** Kolik toho má mimo regál. */
const mimoRegal = (i: string) => (zamDruh(i) ? 0 : zeSkladu(i)(S.inv) + zeSkladu(i)(S.store));
/** Který kus výbavy zákazník dostane. */
export const kusyNaObj = (o: Objednavka): St[] =>
  it(o.i).slot ? ktereKusy([S.kram?.Z || [], S.store, S.inv], o.i, o.n, zeSkladu(o.i)).map(q => q[1]) : [];
export const maNaObj = (o: Objednavka) => mimoRegal(o.i) + volne(S.kram?.Z || [], o.i) >= o.n;
/** Věc má, ale objednávku s ní nevyřídí: proč. */
export const proObj = (o: Objednavka) =>
  zamDruh(o.i) && volne(S.inv, o.i) + volne(S.store, o.i) > 0
    ? 'máš jen zamčené'
    : volne(S.inv, o.i) + volne(S.store, o.i) + volne(S.kram?.Z || [], o.i) >= o.n
      ? kPraci(S.inv, o.i) + kPraci(S.store, o.i) + volne(S.kram?.Z || [], o.i) < o.n
        ? 'zbylo jen svěřené'
        : 'necháváš si to doma'
      : proDrzi([S.inv, S.store, S.kram?.Z || []], o.i);
export function predejObj(G: Hra, o: Objednavka): boolean {
  const k = S.kram;
  if (!k || !maNaObj(o)) return false;
  // z výbavy vždycky ten nejobyčejnější kus, ať leží na regálu, doma nebo v batohu
  const kus = !!it(o.i).slot;
  // co v něm bylo nabito, je pořád hráčovo: na regál patří jen to, co na něj sám dal
  if (kus) spend([k.Z, S.store, S.inv], o.i, o.n, L => (L === k.Z ? S.store : L), zeSkladu(o.i));
  // nejdřív to, co není na regálu: kdyby nešlo zaplatit, nezmizí ani kus
  const reg = kus ? 0 : Math.min(o.n, volne(k.Z, o.i));
  if (!kus && o.n > reg && !spend([S.inv, S.store], o.i, o.n - reg, undefined, zeSkladu(o.i))) return false;
  let n = reg;
  for (const s of k.Z.filter(s => s.i === o.i)) {
    const m = Math.min(n, s.n);
    if (m > 0 && uber(k, s, m)) n -= m;
  }
  k.ob.splice(k.ob.indexOf(o), 1);
  k.dn[1]++;
  zapisProdej(k, o.i, o.n, o.c);
  povest(k, 3);
  G.xp(20 + Math.round(o.c / 6));
  return true;
}
/** Šance u pultu: obchodnický um, pověst krámu a jak moc hráč přestřelil. */
export const sanceK = (k: Kram, zaklad: number) => clamp(zaklad + mod('trade') / 50 + (k.pov - 45) / 300, 0.05, 0.95);
