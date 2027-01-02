// Co lidé dělají, když je nikdo neruší. Venku se hřejí u sudu, hrají, odhazují sníh, štípou dříví, myjí okna a povídají si;
// doma sedí, kutí u stolu a v noci spí. Pózy a věci k nim kreslí render/konani.ts.
import { strana } from '../core/strana';
import { CAJ_MISTA, CAJ_Y } from '../world/stroje';
import { nalevaSe } from './krajove';
import type { Game } from './game';
import type { Unit } from './units';
import type { Floor } from '../world/interior';
import type { P2 } from '../world/level';
import type { Anim, Look } from '../render/actors';
import { sedne } from '../render/actors';
import type { Hudba, Nese } from '../render/konani';
import { hash, rng, R, clamp } from '../core/rng';
import { S, hour, temp, storm, dayN, obdobi } from '../core/state';
import { jeByty, jeDum, obytny } from '../world/domy';
import { sezona } from '../world/sezona';
import { audio } from '../audio/audio';
import { veta } from './lide';
import { dalekKrok } from './plizeni';
import { lezi, zdravy } from './parta';
import { cizi } from './spolucestujici';

const OHNE = ['barel', 'ohniste'],
  KOLEM: P2[] = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
    [1, 1],
    [-1, 1],
    [1, -1],
    [-1, -1]
  ];
/** Kde se dá sedět: posuny míst podél věci. Sedák je u všech asi 45 cm vysoko a míří dopředu. */
export const SEDADLA: Record<string, number[]> = {
  lavicka: [-0.45, 0.45],
  kreslo: [0],
  zidle: [0],
  pohovka: [-0.45, 0.45],
  lavicka_metro: [-0.5, 0.5],
  lavice_cekarna: [-0.95, 0, 0.95],
  lavice_kostel: [-0.95, 0, 0.95],
  pergola: [-1.1, -0.4, 0.4, 1.1],
  mozaika_zast: [-1.2, 0, 1.2]
};
/** Sedák, který není uprostřed věci. */
export const SEDAK_Z: Record<string, number> = { pergola: -0.32, mozaika_zast: -0.28 };
/** Kde se dá ležet: osa, na které straně je hlava, a jak vysoko je matrace. */
export const LUZKA: Record<string, { x?: 1 | -1; z?: 1 | -1; y: number }> = {
  postel: { x: -1, y: 0.4 },
  pohovka: { x: -1, y: 0.36 },
  lehatko_jurta: { x: -1, y: 0.4 },
  palanda: { x: -1, y: 0.5 },
  luzko: { z: -1, y: 0.5 },
  palanda_voj: { z: -1, y: 0.53 },
  pricna: { z: -1, y: 0.4 }
};
/** Na čem se dá vyspat: podle toho se nabízí spánek i pozná, jestli v novém domově není potřeba přidat postel. */
export const jeLuzko = (k: string) => k in LUZKA || k === 'kajuta_postel';
const STOLY = ['kuch_stul', 'stul', 'ponk', 'psaci_stul'];
type Vec = { k: string; x: number; z: number; ry: number };
/** Bod v souřadnicích věci převedený do světa. */
export const bod = (p: Vec, x: number, z: number): P2 => {
  const s = Math.sin(p.ry),
    c = Math.cos(p.ry);
  return [p.x + c * x + s * z, p.z - s * x + c * z];
};
/** Sklápěcí řada a školní lavice: sedák mají jinde než uprostřed a do lavice se sedá čelem k desce. */
const SEDADLA_V: Record<string, { x: number[]; z: number; ry?: number }> = {
  sedadla: { x: [-1.12, -0.56, 0, 0.56, 1.12], z: 0.1 },
  lavice_skolni: { x: [0], z: 0.2, ry: Math.PI }
};
/** Všechna místa k sezení na věci: kde člověk sedí a kam kouká. */
export const mistaKSezeni = (p: Vec): [number, number, number][] => {
  const v = SEDADLA_V[p.k];
  return (v?.x || SEDADLA[p.k] || []).map(o => [...bod(p, o, v?.z ?? SEDAK_Z[p.k] ?? 0.05), p.ry + (v?.ry || 0)] as [number, number, number]);
};
const obsazeno = (G: Game, L: Unit[], x: number, z: number, u: Unit) =>
  !(G.floor ? G.floor.lvl : G.city.lvl).free(x, z) || L.some(q => q !== u && q.x === x && q.z === z) || (!!G.me && G.me.x === x && G.me.z === z);
/** Volná dlaždice u věci: nejdřív před ní. */
function uVeci(G: Game, L: Unit[], p: Vec, u: Unit): P2 | null {
  const [a, b] = bod(p, 0, 1),
    // za zdí je jiná místnost, tam si nestoupne
    R = G.floor?.room(Math.floor(p.x), Math.floor(p.z));
  for (const [x, z] of [[Math.floor(a), Math.floor(b)], ...KOLEM.map(([i, j]) => [Math.floor(p.x) + i, Math.floor(p.z) + j])] as P2[])
    if (!obsazeno(G, L, x, z, u) && (!R || G.floor!.room(x, z) === R)) return [x, z];
  return null;
}
export function zacni(u: Unit, a: Anim, ry: number, px = u.px, pz = u.pz, dy = 0) {
  u.px = px;
  u.pz = pz;
  u.dy = dy;
  u.ry = u.tr = u.cinR = ry;
  u.cin = a;
  u.vsiml = false;
  u.place();
  u.klidne();
}
const kSobe = (u: Unit, x: number, z: number) => Math.atan2(x - u.px, z - u.pz);
/** Posadí člověka na nejbližší volné místo k sezení. */
/** Do školní lavice: sedák je za deskou, tam postava sedí, a dlaždici má vedle. */
function doLavice(G: Game, L: Unit[], u: Unit, V: Vec[]): boolean {
  for (const p of V.filter(p => p.k === 'lavice_skolni')) {
    const [x, z, ry] = mistaKSezeni(p)[0],
      kde = L.some(q => q !== u && Math.hypot(q.px - x, q.pz - z) < 0.6) ? null : uVeci(G, L, p, u);
    if (!kde) continue;
    u.at(...kde);
    zacni(u, 'sit', ry, x, z);
    return true;
  }
  return false;
}
function posad(G: Game, L: Unit[], u: Unit, V: Vec[], d: number): boolean {
  for (const p of V.filter(p => SEDADLA[p.k] && Math.hypot(p.x - u.px, p.z - u.pz) < d).sort(
    (a, b) => Math.hypot(a.x - u.px, a.z - u.pz) - Math.hypot(b.x - u.px, b.z - u.pz)
  ))
    for (const o of SEDADLA[p.k]) {
      const [x, z] = bod(p, o, SEDAK_Z[p.k] ?? 0.05);
      if (L.some(q => q !== u && Math.hypot(q.px - x, q.pz - z) < 0.6)) continue;
      const [a, b] = bod(p, o, 1),
        f: P2 = [Math.floor(a), Math.floor(b)],
        kde = obsazeno(G, L, f[0], f[1], u) ? uVeci(G, L, p, u) : f;
      if (!kde) continue;
      u.at(...kde);
      zacni(u, 'sit', p.ry, x, z);
      return true;
    }
  return false;
}
// ——— práce a zábava venku ———
/** Na co se v kterém kraji hraje. */
const HUDBA: Record<string, Hudba[]> = {
  asie: ['dombra', 'dombra', 'buben'],
  kazach: ['dombra'],
  jakut: ['buben', 'buben', 'harmonika'],
  dalny: ['harmonika', 'buben', 'kytara'],
  sever: ['buben', 'harmonika'],
  kavkaz: ['dombra', 'buben'],
  pobalti: ['harmonika', 'kytara'],
  ukraj: ['balalajka', 'harmonika', 'kytara']
};
export const hudbaKraje = (kraj: string, q: number): Hudba => {
  const H = HUDBA[kraj] || ['harmonika', 'balalajka', 'kytara'];
  return H[Math.floor(q * H.length) % H.length];
};
/** Co člověk udělá: kam si stoupne, jak se natočí, na jak dlouho (vteřiny) a co k tomu má. */
export interface Prace {
  a: Anim;
  p: P2;
  x: number;
  z: number;
  ry: number;
  t: number;
  l?: Partial<Look>;
}
const POD = ['spalek', 'bedna', 'vedro'] as const;
/** Kolik sněhu tu leží: podle toho se odhazuje, nebo zametá. */
export const snehu = (G: Game) => sezona(G.c?.kraj || 'stred', obdobi()).snih;
/** U ohně: jedni stojí s rukama nad žárem, druzí sedí na špalku, někdo jí a někdo hraje. */
function uOhne(G: Game, L: Unit[], u: Unit, f: Vec, q: () => number): Prace | null {
  const h = q(),
    fx = Math.floor(f.x),
    fz = Math.floor(f.z),
    hraje = L.some(o => o !== u && o.cin === 'hraje' && Math.hypot(o.px - f.x, o.pz - f.z) < 5),
    vecer = hour() > 16.5 || hour() < 5,
    a: Anim =
      h < 0.34 ? 'hreje' : h < 0.44 ? 'kouri' : h < 0.72 ? 'uohne' : h < 0.82 ? 'ji' : hraje || u.hlas || (!vecer && h < 0.92) ? 'uohne' : 'hraje',
    sedi = sedne(a),
    // kdo sedí, potřebuje místo pro nohy, a tak je o kus dál
    kde = (sedi ? [...KOLEM.slice(4), ...KOLEM.slice(0, 4).map(([x, z]): P2 => [x * 2, z * 2])] : KOLEM).map(([x, z]): P2 => [fx + x, fz + z]),
    m = kde.find(p => !obsazeno(G, L, p[0], p[1], u));
  if (!m) return null;
  const x = m[0] + 0.5,
    z = m[1] + 0.5,
    d = Math.hypot(f.x - x, f.z - z),
    k = Math.max(0, d - (sedi ? 1.36 : 0.92)) / d;
  return {
    a,
    p: m,
    x: x + (f.x - x) * k,
    z: z + (f.z - z) * k,
    ry: Math.atan2(f.x - x, f.z - z),
    t: 20 + 40 * q(),
    l: sedi ? { pod: POD[Math.floor(q() * 3)], hudba: hudbaKraje(G.c?.kraj, q()) } : undefined
  };
}
/** Najde člověku něco, co se tu zrovna dá dělat; null = nic takového. `dal` = kolik dlaždic kvůli tomu ujde. */
export function najdiPraci(G: Game, L: Unit[], u: Unit, o: { dite?: boolean; dal?: number; q?: () => number } = {}): Prace | null {
  const q = o.q || Math.random,
    dal = o.dal ?? 8,
    V = G.city.props as unknown as (Vec & { on?: boolean })[],
    lvl = G.city.lvl,
    h = hour(),
    den = h > 6.8 && h < 19.5,
    b = storm(),
    T = temp(),
    sn = snehu(G),
    vzd = (p: { x: number; z: number }) => Math.hypot(p.x - u.px, p.z - u.pz),
    /** volné místo, před kterým je n volných dlaždic: tam se rozmáchne lopatou nebo hodí koulí */
    volne = (a: Anim, n: number, t: number, l?: Partial<Look>) => (): Prace | null => {
      for (let i = 0; i < 26; i++) {
        const x = u.x + Math.round((q() - 0.5) * 2 * Math.min(dal, 6)),
          z = u.z + Math.round((q() - 0.5) * 2 * Math.min(dal, 6));
        if (obsazeno(G, L, x, z, u) || G.city.entries.some(e => e.out[0] === x && e.out[1] === z)) continue;
        const k = Math.floor(q() * 4);
        for (let j = 0; j < 4; j++) {
          const ry = (((k + j) % 4) * Math.PI) / 2,
            dx = Math.round(Math.sin(ry)),
            dz = Math.round(Math.cos(ry));
          let ok = true;
          for (let i = 1; i <= n && ok; i++) ok = lvl.free(x + dx * i, z + dz * i);
          if (ok) return { a, p: [x, z], x: x + 0.5, z: z + 0.5, ry, t: t * (0.7 + 0.8 * q()), l };
        }
      }
      return null;
    },
    /** u věci, čelem k ní: v souřadnicích věci stojí na (ox, oz) */
    uVec = (a: Anim, K: string[], ox: () => number, oz: number, t: number) => (): Prace | null => {
      for (const p of V.filter(p => !(p as { off?: boolean }).off && K.includes(p.k) && vzd(p) < dal + 2).sort((a, b) => vzd(a) - vzd(b)))
        for (const s of q() < 0.5 ? [1, -1] : [-1, 1]) {
          const [x, z] = bod(p, ox(), oz * s),
            f: P2 = [Math.floor(x), Math.floor(z)];
          if (obsazeno(G, L, f[0], f[1], u) || L.some(q => q !== u && Math.hypot(q.px - x, q.pz - z) < 0.8)) continue;
          return { a, p: f, x, z, ry: p.ry + (s > 0 ? Math.PI : 0), t };
        }
      return null;
    },
    /** u zdi, na kterou je z ulice vidět: člověk stojí zády ke kameře a myje okno */
    uZdi = (): Prace | null => {
      const B = G.city.blds.filter(
        B => obytny(B) && Math.hypot(B.x + (B.dir ? B.D : B.L) / 2 - u.px, B.z + (B.dir ? B.L : B.D) / 2 - u.pz) < dal + 14
      );
      for (let i = 0; i < 20 && B.length; i++) {
        const d = B[Math.floor(q() * B.length)],
          w = d.dir ? d.D : d.L,
          l = d.dir ? d.L : d.D,
          jih = q() < 0.6,
          x = jih ? d.x + 1 + Math.floor(q() * (w - 2)) : d.x + w,
          z = jih ? d.z + l : d.z + 1 + Math.floor(q() * (l - 2));
        if (
          Math.hypot(x - u.x, z - u.z) > dal + 4 ||
          obsazeno(G, L, x, z, u) ||
          G.city.entries.some(e => Math.hypot(e.out[0] - x, e.out[1] - z) < 2.2)
        )
          continue;
        return { a: 'myje', p: [x, z], x: x + (jih ? 0.5 : 0.42), z: z + (jih ? 0.42 : 0.5), ry: jih ? Math.PI : -Math.PI / 2, t: 26 };
      }
      return null;
    },
    vecer = h > 17 && h < 23.5,
    /** na parketu se tančí, jen když svítí žárovky */
    naParketu = (): Prace | null => {
      const p = V.find(p => (p.k as string) === 'tanecni' && p.on && vzd(p) < dal + 14);
      for (let i = 0; p && i < 14; i++) {
        const x = Math.floor(p.x - 2 + q() * 4),
          z = Math.floor(p.z - 2 + q() * 4);
        if (!obsazeno(G, L, x, z, u)) return { a: 'tanci', p: [x, z], x: x + 0.5, z: z + 0.5, ry: q() * 6.28, t: 24 + q() * 30 };
      }
      return null;
    },
    ohen = V.filter(p => OHNE.includes(p.k) && p.on && vzd(p) < dal + 3)[0],
    M: [number, () => Prace | null][] = [],
    kdyz = (w: number, f: () => Prace | null) => w > 0 && M.push([w, f]);
  if (o.dite) {
    if (!den || b > 0.5) return null;
    kdyz(sn > 0.3 ? 5 : 0, volne('kouluje', 4, 11));
    kdyz(sn > 0.3 ? 0.8 : 5, volne('skace', 1, 9));
    kdyz(1.2, volne('tanci', 1, 6));
    kdyz(
      2.5,
      uVec('idle', ['snehulak', 'houpacka', 'piskoviste', 'kolotoc', 'slon', 'labut'], () => 0, 1.5, 9)
    );
  } else {
    const klid = b < 0.5;
    if (den) {
      kdyz(sn > 0.3 && b < 0.85 ? 4.5 : 0, volne('hazi', 2, 30));
      kdyz(sn > 0.3 ? 0.8 : klid ? 3 : 0, volne('mete', 1, 26));
      kdyz(klid && T < 14 ? 2.2 : 0, volne('seka', 1, 30));
      kdyz(klid && T > -16 ? 1.8 : 0, uZdi);
      kdyz(
        klid ? 3 : 0,
        uVec('klepe', ['klepac'], () => 0, 0.85, 22)
      );
      kdyz(
        klid ? 3.4 : 0,
        uVec('vesi', ['snura'], () => (q() - 0.5) * 4, 0.55, 18)
      );
      kdyz(
        klid ? 3 : 0,
        uVec('pumpuje', ['kolonka'], () => 0, 0.95, 16)
      );
      // u vahadla se stojí dál, roubení je široké
      kdyz(
        klid ? 3 : 0,
        uVec('pumpuje', ['studna'], () => 0, 1.35, 16)
      );
      kdyz(klid && T > -10 ? 1 : 0, volne('cte', 1, 40, { pod: POD[Math.floor(q() * 3)] }));
    }
    kdyz(klid && !ohen ? (den ? 0.5 : 1.1) : 0, volne('hraje', 1, 45, { pod: POD[Math.floor(q() * 3)], hudba: hudbaKraje(G.c?.kraj, q()) }));
    kdyz(vecer && b < 0.45 && T > -22 ? 8 : 0, naParketu);
    kdyz(
      klid ? 0.9 : 0,
      uVec('idle', ['kvet_fontana', 'globus_sputnik', 'socha_kosmonaut', 'letadlo_sloup', 'srnky'], () => (q() - 0.5) * 2, 3.7, 16)
    );
    kdyz(ohen && T < 17 ? 5 : 0, () => uOhne(G, L, u, ohen, q));
    kdyz(1.4, () => ({ a: 'kouri', p: [u.x, u.z], x: u.px, z: u.pz, ry: u.ry, t: 14 }));
  }
  // podle vah jedno po druhém, dokud se na něco nenajde místo
  while (M.length) {
    let w = q() * M.reduce((a, m) => a + m[0], 0),
      i = 0;
    while (i < M.length - 1 && (w -= M[i][0]) > 0) i++;
    const [[, f]] = M.splice(i, 1),
      p = f();
    if (p) return p;
  }
  return null;
}
/** Dá se do práce, u které už stojí. */
export function dejSeDo(u: Unit, p: Prace) {
  if (p.l) u.a.setLook(p.l);
  zacni(u, p.a, p.ry, p.x, p.z);
}
/** Co mají lidé v ruce podle toho, kde se potloukají. */
const NESE_TAM: Record<string, Nese[]> = {
  nadrazi: ['kufr', 'kufr', 'taska', 'pytel'],
  pristav: ['bedna', 'pytel', 'vedra'],
  dul: ['lopata', 'pytel'],
  pila: ['drevo', 'drevo', 'sane'],
  zahrada: ['vedra', 'lopata', 'bedna'],
  ropa: ['kanystr'],
  garaze: ['kanystr', 'bedna'],
  tovarna: ['bedna', 'kanystr', 'lopata'],
  ranni: ['taska', 'kufr'],
  silnice: ['kufr', 'sane', 'pytel', 'taska', 'kanystr'],
  ulicka: ['taska', 'kanystr', 'tranzistor'],
  park: ['taska', 'tranzistor'],
  hriste: ['taska', 'sane'],
  barel: ['drevo', 'taska', 'kanystr']
};
/** Běžnému člověku přidá do ruky něco z místa, kde je; v noci lucernu. Kdo má jméno a příběh, zůstane, jaký je. */
function doRuky(G: Game, u: Unit, q: () => number) {
  if (u.hlas || !/^l\d+$/.test(u.npc!.por || '') || u.a.look.nese) return;
  const s = G.city.spots
      .filter(s => Math.hypot(s.x - u.px, s.z - u.pz) < 9)
      .sort((a, b) => Math.hypot(a.x - u.px, a.z - u.pz) - Math.hypot(b.x - u.px, b.z - u.pz))[0],
    N = (s && NESE_TAM[s.t]) || ['taska', 'pytel'],
    noc = hour() > 19 || hour() < 6,
    n = noc && q() < 0.45 ? 'lucerna' : q() < 0.55 ? N[Math.floor(q() * N.length)] : undefined;
  if (n && (n !== 'sane' || snehu(G) > 0.3)) u.a.setLook({ nese: n });
}
/** Ulice: každý si najde něco, co dělat. */
export function usadVenku(G: Game, L: Unit[]) {
  const V = G.city.props as unknown as Vec[],
    ohne = V.filter(p => OHNE.includes(p.k) && (p as { on?: boolean }).on),
    T = temp(),
    lidi = L.filter(u => u.side === 'npc' && u.npc && !u.crew && u.st === 'klid' && !u.cin && !u.kryt && !u.path.length);
  for (const u of lidi) {
    const h = hash(u.id + 'cin') % 100,
      r = rng(hash(u.id + '/venku/' + dayN()));
    if (u.id === 'trh') continue;
    doRuky(G, u, r);
    const f = ohne.find(p => Math.hypot(p.x - u.px, p.z - u.pz) < 6),
      uf = f && T < 17 && h < 92 ? uOhne(G, L, u, f, r) : null;
    if (uf) {
      u.at(...uf.p);
      dejSeDo(u, uf);
      continue;
    }
    // kdo volal do rádia, neodejde sednout si přes celé místo
    if (h < (T < -12 ? 10 : 34) && storm() < 0.4 && posad(G, L, u, V, u.hlas ? 4 : 14)) {
      const den = hour() > 7 && hour() < 19;
      if (!u.hlas && r() < 0.5) {
        const a: Anim = den && r() < 0.6 ? 'cte' : r() < 0.6 ? 'ji' : 'hraje';
        u.a.setLook({ hudba: hudbaKraje(G.c?.kraj, r()) });
        // buben se drží ve stoje
        if (a !== 'hraje' || u.a.look.hudba !== 'buben') u.cin = a;
        u.klidne();
      }
      continue;
    }
    const k = lidi.find(q => q !== u && (!q.cin || q.par) && !q.par && Math.hypot(q.px - u.px, q.pz - u.pz) < 3.2 && q.id !== 'trh');
    if (k && !k.cin) {
      zacni(u, 'talk', kSobe(u, k.px, k.pz));
      zacni(k, 'idle', kSobe(k, u.px, u.pz));
      u.par = k;
      k.par = u;
      u.t = R.f(2, 5);
      continue;
    }
    const w = u.hlas ? null : najdiPraci(G, L, u, { dal: 4, q: r });
    if (w && r() < 0.8) {
      u.at(...w.p);
      dejSeDo(u, w);
    } else if (h % 10 < 4) zacni(u, 'kouri', u.tr);
  }
}
/** Co je z práce slyšet: zvuk, hlasitost zblízka a výška. */
const ZVUK: Partial<Record<Anim, [string, number, number]>> = {
  hazi: ['dig', 0.3, 1.25],
  mete: ['krok_sterk', 0.2, 1.5],
  seka: ['krok_drevo', 0.75, 0.62],
  klepe: ['dal_rana', 0.5, 1.6],
  pumpuje: ['krok_kov', 0.3, 0.8]
};
const slysel = new WeakMap<Unit, number>();
let hudT = 0;
/** Rána sekery, šustnutí lopaty a hudba od ohně jsou slyšet tak daleko, jak by člověk čekal. */
export function zvukPrace(G: Game, u: Unit) {
  if (!u.cin || u.vsiml) return;
  const d = Math.hypot(u.px - G.me.px, u.pz - G.me.pz),
    pan = clamp(strana(u.px - G.me.px, u.pz - G.me.pz) / 22, -0.85, 0.85);
  if (u.cin === 'hraje') {
    if (d > 22 || performance.now() < hudT) return;
    const h = u.a.look.hudba;
    hudT = performance.now() + R.f(9000, 14000);
    // buben a dombra vlastní zvuk nemají: dombra zní jako kytara o kus výš, buben jako tlumené rány
    if (h === 'buben') audio.sfx('dunivy_krok', { vol: 0.4 * (1 - d / 22), pan, rate: 1.7 });
    else
      audio.sfx(h === 'harmonika' ? 'harmonika' : 'kytara', {
        vol: 0.42 * (1 - d / 22) ** 1.4,
        pan,
        rate: h === 'kytara' || h === 'harmonika' ? 1 : 1.32
      });
    if (h === 'buben') hudT = performance.now() + 1850;
    return;
  }
  const z = ZVUK[u.cin],
    n = u.a.rany;
  if (!z || slysel.get(u) === n) return;
  slysel.set(u, n);
  if (d < 17) audio.sfx(z[0] as any, { vol: z[1] * (1 - d / 17) ** 1.3, pan, rate: z[2] * R.f(0.93, 1.07) });
}
/** Místa v čajovně, kde se zrovna večer nalévá: kde se sedí a kam je kdo otočený. Jindy žádná. */
function vecerUCaje(G: Game): [number, number, number][] {
  const h = hour(),
    Y = (G as any).yard as import('./yard').Yard | undefined,
    m = h >= 16.5 && h < 23 && storm() < 0.5 && nalevaSe(G.c) ? Y?.y.m.find(m => m.k === 'cajovna' && Y.rt.get(m)?.st === 'jede') : undefined;
  if (!m || (G as any).rd) return [];
  const [cx, cz] = Y!.mid(m),
    th = (-m.r * Math.PI) / 2,
    s = Math.sin(th),
    c = Math.cos(th);
  return CAJ_MISTA.map(([x, z, ry]) => [cx + c * x + s * z, cz - s * x + c * z, ry + th]);
}
export const nalevaVecer = (G: Game) => vecerUCaje(G).length > 0;
/** Přisedne k samovaru. */
export const prisedni = (u: Unit, [x, z, ry]: [number, number, number]) => zacni(u, 'sit', ry, x, z);
/** Místa, která u samovaru zbyla sousedům, co je hráč nezná jménem. */
export const volnoUCaje = (G: Game) => vecerUCaje(G).filter(([x, z]) => !G.units.some(u => Math.hypot(u.px - x, u.pz - z) < 0.5));
/** Večer se u samovaru sejde dům: kdo zrovna není s hráčem ani u výčepu jiné práce, sedí v čajovně a povídá si. */
export function usadUCaje(G: Game, L: Unit[]) {
  const M = vecerUCaje(G),
    lidi = G.c.crew.filter(q => zdravy(q) && !L.some(u => u.crew === q || u.id === q.id)).slice(0, M.length);
  lidi.forEach((q, i) => {
    const [X, Z] = M[i],
      u = G.npc(
        { id: q.id, por: q.por, name: q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
        [Math.floor(X), Math.floor(Z)],
        L,
        CAJ_Y
      );
    u.crew = q;
    prisedni(u, M[i]);
  });
}
/** V kolik lidé spí. */
export const spiSe = () => hour() >= 22.5 || hour() < 6;
/** Doma a ve veřejných budovách. */
/** jen = koho usadit, když se ostatní už něčím zabývají. */
export function usadDoma(G: Game, F: Floor, jen?: Unit[]) {
  const L = G.units,
    V = F.puts as unknown as (Vec & { room: number; broken?: boolean })[],
    noc = spiSe(),
    byt = jeByty(F.b) || jeDum(F.b);
  for (const u of L) {
    if (jen && !jen.includes(u)) continue;
    if (!u.npc || u.crew || u.cin || u.st === 'mrtvy' || (u.side !== 'npc' && u.side !== 'druh') || u.npc.dluzi) continue;
    const h = hash(u.id + 'doma') % 100,
      R0 = F.room(u.x, u.z),
      // vlastní byt celý, ve veřejné budově jen místnost, kde zrovna je
      tu = V.filter(p => !p.broken && (byt && R0?.flat ? F.rooms[p.room]?.flat === R0.flat : p.room === R0?.id)),
      clen = u.side === 'druh' ? G.c.crew.find(q => q.id === u.id) : undefined,
      kona = clen?.job === 'hlida';
    u.stune = !!clen && lezi(clen);
    // kdo přišel do školy nebo do klubu, ten si sedl; v ošetřovně se leží
    if (u.id.startsWith('mh:')) {
      const M = tu.filter(p => p.room === R0?.id),
        p = h % 2 ? M.find(p => p.k === 'luzko' && !L.some(q => q !== u && Math.hypot(q.px - p.x, q.pz - p.z) < 0.7)) : undefined,
        kde = p && uVeci(G, L, p, u);
      if (p && kde) {
        u.at(...kde);
        zacni(u, 'spi', p.ry, p.x, p.z, LUZKA.luzko.y);
        continue;
      }
      if (posad(G, L, u, M, 14) || doLavice(G, L, u, M)) continue;
    }
    if (u.stune || (noc && h < 88 && !kona)) {
      const p = tu.find(p => LUZKA[p.k] && !L.some(q => q !== u && Math.hypot(q.px - p.x, q.pz - p.z) < 0.7)),
        kde = p && uVeci(G, L, p, u);
      if (p && kde) {
        const l = LUZKA[p.k];
        u.at(...kde);
        // postava leží na zádech hlavou proti směru, kterým je otočená
        zacni(u, 'spi', l.x ? p.ry - (l.x * Math.PI) / 2 : p.ry + (l.z! < 0 ? 0 : Math.PI), p.x, p.z, l.y);
        continue;
      }
    }
    if ((h % 7 < 4 || u.stune) && posad(G, L, u, tu, 14)) continue;
    const s = tu.find(p => STOLY.includes(p.k) && !L.some(q => q !== u && Math.hypot(q.px - p.x, q.pz - p.z) < 1.4)),
      kde = s && uVeci(G, L, s, u);
    if (s && kde && h % 7 === 4) {
      u.at(...kde);
      zacni(u, 'prace', kSobe(u, s.x, s.z));
    } else if (u.side === 'npc') prochazi(F, u, byt);
  }
}
/** Zbytek se prochází po bytě. */
function prochazi(F: Floor, u: Unit, byt: boolean) {
  const R0 = F.room(u.x, u.z);
  if (!R0 || (!R0.flat && byt)) return;
  u.st = 'bloudi';
  u.spd = 1.3;
  u.home = F.rooms.filter(q => (byt ? q.flat === R0.flat && q.type !== 'koupelna' : q === R0)).flatMap(q => q.cells.filter(p => F.lvl.free(...p)));
}
/** Zvedne se od toho, co dělal. */
/** Parta ve vlaku: nechodí hráči v patách, ale sedne si, v noci si lehne a občas se projde. */
export function partakVeVlaku(G: Game, u: Unit, dt: number) {
  const L = G.units,
    F = G.floor!,
    noc = spiSe();
  if (u.cin) {
    if ((u.cin === 'spi') !== noc && (u.cin === 'spi' || !u.stune)) {
      u.t -= dt;
      if (u.t > 0) return;
      vstan(u);
      u.t = 0.6;
    }
    return;
  }
  if (u.path.length || u.moving) return;
  u.t -= dt;
  if (u.t > 0) return;
  const V = F.puts as unknown as (Vec & { broken?: boolean })[],
    h = hash(u.id + 'vlak' + Math.floor(S.t / 240)),
    volne = (p: Vec) => !cizi(p) && !L.some(q => q !== u && Math.hypot(q.px - p.x, q.pz - p.z) < 0.7),
    /** v noci lůžko, ve dne židle; každý chvíli jinde */ M = V.filter(p => !p.broken && (noc ? LUZKA[p.k] : SEDADLA[p.k]) && volne(p)).sort(
      (a, b) => (hash(a.x + '/' + h) % 97) - (hash(b.x + '/' + h) % 97)
    )[0],
    kde = M && uVeci(G, L, M, u);
  u.t = 5 + (h % 5);
  if (!M || !kde) return;
  if (Math.hypot(u.x - kde[0], u.z - kde[1]) < 1.5) {
    if (noc) {
      const l = LUZKA[M.k];
      zacni(u, 'spi', l.x ? M.ry - (l.x * Math.PI) / 2 : M.ry + (l.z! < 0 ? 0 : Math.PI), M.x, M.z, l.y);
    } else posad(G, L, u, [M], 9);
    u.t = 1 + (h % 40) / 10;
    return;
  }
  const p = G.lvl.path([u.x, u.z], kde, { near: true, shut: true, max: 4000 });
  if (!p?.length) return;
  u.run = false;
  u.spd = 1.9;
  u.goto(p);
  u.t = 0.3;
}
/** Sedí, leží nebo pracuje u nějakého kusu nábytku? */
export const opora = (F: Floor, u: Unit): boolean =>
  !!u.cin &&
  F.puts.some(
    p =>
      !p.broken &&
      (u.cin === 'sit'
        ? mistaKSezeni(p as never).some(([x, z]) => Math.hypot(x - u.px, z - u.pz) < 0.3)
        : u.cin === 'spi'
          ? !!LUZKA[p.k as string] && Math.hypot(p.x - u.px, p.z - u.pz) < 0.3
          : u.cin === 'prace' && STOLY.includes(p.k as string) && Math.hypot(p.x - u.px, p.z - u.pz) < 2.2)
  );
export function vstan(u: Unit) {
  if (!u.cin) return;
  if (u.cin === 'spi' || u.cin === 'sit' || sedne(u.cin)) {
    u.px = u.x + 0.5;
    u.pz = u.z + 0.5;
  }
  if (u.par) u.par.par = undefined;
  u.par = u.cin = undefined;
  u.dy = 0;
  u.place();
  u.play('idle');
}
const LEKL = ['Kdo je tam?!', 'Co?! Kdo?!', 'Kde hoří?', 'Lekl{|a} jsem se tě!'],
  ROZESPALY = ['Víš, kolik je hodin?', 'Zrovna se mi něco zdálo.', 'To nepočká do rána?', 'Spal{|a} jsem. Po týdnu.'];
/** Probudí spícího. Kdo tě tu nezná, nebude mít radost. */
export function vzbud(G: Game, u: Unit) {
  if (u.cin !== 'spi') return;
  vstan(u);
  u.face(G.me.x, G.me.z);
  u.zjev = 4;
  if (u.side !== 'npc') return;
  G.ui.float(u.head, veta(R.pick(LEKL), !!u.npc!.f), '#ffd9a0', true);
  const c = u.npc!.c;
  if (c) c.vz = clamp(c.vz - 6, -100, 100);
  u.npc!.line = veta(R.pick(ROZESPALY), !!u.npc!.f);
}
/** Několikrát za vteřinu: všimne si hráče, vrátí se k práci, vystřídá se v řeči, nebo se vzbudí. */
export function zij(G: Game, u: Unit) {
  if (u.path.length) return;
  const d = u.dist(G.me);
  if (u.cin === 'spi') {
    // raněného nikdo nebudí a kdo se střídá na směny, spí i přes den
    if (u.stune || u.smena) return;
    // ráno vstane sám a nikdo za to nemůže
    if (!spiSe()) {
      vstan(u);
      if (u.side === 'npc' && G.floor) prochazi(G.floor, u, jeByty(G.floor.b) || jeDum(G.floor.b));
      return;
    }
    const hluk = !G.me.moving || d > 7 || !dalekKrok(G) ? 0 : (G.me.run ? 0.16 : G.me.pliz ? 0.004 : 0.035) * Math.max(0.2, 1 - S.dov.tic / 110);
    if (hluk && R.ch(hluk)) vzbud(G, u);
    return;
  }
  zvukPrace(G, u);
  // kdo sedí, ten kvůli tobě nevstane, jen přestane hrát, až s ním budeš mluvit
  if (u.cin === 'sit' || sedne(u.cin)) return;
  const vsiml = u.vis && d < 4;
  if (vsiml !== u.vsiml) {
    u.vsiml = vsiml;
    u.klidne();
  }
  if (vsiml) return u.face(G.me.x, G.me.z);
  u.tr = u.cinR;
  // dva se baví: chvíli mluví jeden, chvíli druhý
  if (u.par && u.t < 0) {
    const mluvi = u.cin === 'talk';
    u.cin = mluvi ? 'idle' : 'talk';
    u.par.cin = mluvi ? 'talk' : 'idle';
    u.klidne();
    if (!u.par.vsiml && !u.par.path.length) u.par.klidne();
    u.t = R.f(2.5, 6);
    u.par.t = u.t + 1;
  }
}
