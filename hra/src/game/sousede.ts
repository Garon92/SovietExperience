// Sousedé: kdo kolem domu bydlí, jak vypadá a co zrovna dělá. Podoba vychází z kraje, věku, povolání a počasí,
// a z toho, jak se domovu daří: první lidé mají záplaty a provaz místo pásku, ve velkém domově chodí v barvách.
import type { Game } from './game';
import type { Unit } from './units';
import type { P2 } from '../world/level';
import type { Look, Body, Head, Face } from '../render/actors';
import type { Nese } from '../render/konani';
import { S, City, Crew, clamp, dayN, hour, storm, temp } from '../core/state';
import { hash, rng, R } from '../core/rng';
import { stupen } from './okoli';
import { kroj, podobaParty } from './podoba';
import { dejSeDo, najdiPraci, vstan, zacni, zvukPrace, Prace } from './cinnost';
import { zdravy } from './parta';

/** Povolání: jak často se potká, od kterého stupně domova, kde, a co má na sobě a v ruce. */
interface Prof {
  v: number;
  od?: number;
  kraj?: string[];
  /** 1 = jen muži, 2 = jen ženy */ s?: 1 | 2;
  b: Body[];
  /** v teple */ bl?: Body[];
  h: Head[];
  n?: Nese[];
  cb?: string;
  ch?: string;
  f?: Face;
  legs?: Look['legs'];
  vek?: 'stary';
  /** kolik z nich je od sazí */ saze?: number;
}
const HORY = ['ural', 'ukraj', 'zsibir', 'kazach', 'sever', 'vsibir'],
  MORE = ['dalny', 'pobalti', 'sever'],
  TAJGA = ['jakut', 'vsibir', 'sever', 'dalny'],
  JIH = ['jih', 'kavkaz', 'kazach', 'asie'],
  TMAVI = ['kavkaz', 'kazach', 'asie', 'jakut'];
const PROF: Prof[] = [
  // dělník a hospodyně jsou všude
  {
    v: 5,
    s: 1,
    b: ['vatnik', 'vatnik', 'monterky'],
    bl: ['monterky', 'natelnik'],
    h: ['cepice', 'usanka', 'brigadyrka'],
    n: ['lopata', 'bedna', 'kanystr', 'drevo', 'vedra']
  },
  {
    v: 5,
    s: 2,
    b: ['kabat', 'kozich', 'vatnik'],
    bl: ['zupan', 'svetr'],
    h: ['satek', 'satek', 'cepice'],
    n: ['taska', 'vedra', 'koromyslo', 'sane', 'drevo']
  },
  { v: 3, s: 2, vek: 'stary', b: ['kabat', 'kozich'], bl: ['zupan', 'svetr'], h: ['satek'], n: ['hul', 'hul', 'taska', 'sane'], legs: 'valenky' },
  {
    v: 3,
    s: 1,
    vek: 'stary',
    b: ['vatnik', 'kozich', 'kabat'],
    bl: ['svetr', 'natelnik'],
    h: ['usanka', 'brigadyrka'],
    n: ['hul', 'hul', 'sane', 'drevo'],
    legs: 'valenky'
  },
  { v: 2.4, od: 2, s: 2, b: ['kabat', 'parka'], bl: ['zupan', 'svetr'], h: ['satek', 'cepice', 'nic'], n: ['kocarek', 'miminko', 'kocarek'] },
  { v: 1.2, od: 2, s: 2, b: ['plast'], h: ['satek'], cb: '#c2c6be', ch: '#d2d4cb', n: ['taska'], legs: 'boty' },
  { v: 1.2, od: 2, b: ['kabat'], bl: ['bunda'], h: ['klobouk', 'cepice'], f: 'bryle', n: ['kufr', 'taska'], legs: 'boty' },
  { v: 1, od: 1, s: 1, b: ['uniforma'], h: ['furazka'], cb: '#343d4a', ch: '#343d4a', n: ['kufr', 'lucerna'], legs: 'boty' },
  { v: 1.5, s: 1, b: ['bunda'], h: ['cepice', 'brigadyrka'], n: ['kanystr', 'tranzistor'], legs: 'boty' },
  {
    v: 1.8,
    od: 3,
    b: ['svetr', 'bunda', 'parka'],
    bl: ['svetr', 'natelnik'],
    h: ['cepice', 'nic'],
    n: ['tranzistor', 'kufr', 'tranzistor'],
    legs: 'boty'
  },
  // co je jen někde
  { v: 4, kraj: HORY, s: 1, b: ['monterky', 'vatnik'], h: ['hornicka'], n: ['pytel', 'lopata', 'pytel'], saze: 0.5, legs: 'boty' },
  { v: 4, kraj: MORE, b: ['plast'], h: ['kapuce', 'cepice'], cb: '#a0803a', n: ['bedna', 'vedra'], legs: 'holinky' },
  { v: 4, kraj: TAJGA, b: ['kozich', 'parka'], h: ['usanka', 'kapuce'], n: ['sane', 'drevo', 'sane'], legs: 'valenky' },
  { v: 5, kraj: ['kavkaz', 'jih'], s: 1, b: ['cerkeska', 'kozich'], h: ['papacha'], n: ['hul', 'pytel'], legs: 'boty' },
  { v: 8, kraj: ['asie', 'kazach'], s: 1, b: ['chalat'], h: ['tubetejka', 'turban', 'tubetejka'], n: ['pytel', 'taska', 'vedra'], legs: 'boty' },
  { v: 7, kraj: ['asie', 'kazach'], s: 2, b: ['chalat'], h: ['satek'], n: ['vedra', 'miminko', 'taska'], legs: 'papuce' }
];
const SEDE = ['#5d594d', '#53575a', '#67594a', '#4d5145', '#5a4c42'],
  BEZNE = ['#6b5a44', '#53616c', '#6c684a', '#74503f', '#5d695a'],
  // barvené doma v hrnci: teplé a plné, ale žádná neřve
  PESTRE = ['#7c4339', '#45616c', '#7f6a40', '#54684f', '#654f66', '#87593c'],
  DETSKE = ['#8d4a3e', '#4a6980', '#967842', '#557158', '#725672', '#965f42'],
  SATKY = [
    ['#7d7462', '#5e6467', '#6e5a4c'],
    ['#8f4a40', '#4a6478', '#8a7a4a', '#5a7456'],
    ['#944038', '#436080', '#a58443', '#4f7257', '#77557a']
  ],
  PLET = ['#bd8f70', '#b28466', '#c39b7e', '#a57a5e'],
  PLET_JIH = ['#b08058', '#a5765a', '#b98a66', '#9c6f50'],
  VLASY = ['#3f3227', '#5a4430', '#292420', '#755f42', '#9c5c34', '#b08f58'];
/** Jak vypadá soused: `id` rozhoduje o všem, takže tentýž člověk vypadá pokaždé stejně. */
export function soused(c: City, id: string, dite: boolean): Look {
  const r = rng(hash(id + '/soused')),
    st = stupen(c),
    kraj = c.kraj || 'stred',
    teplo = !!S && temp() > 13,
    snih = !!S && temp() < 1,
    zena = r.ch(0.5),
    // čím líp se domovu daří, tím víc barev; ale nikdy ne všichni stejně
    lad = clamp(st - (r.ch(0.35) ? 2 : 1), 0, 4),
    barvy = lad < 1 ? SEDE : lad < 3 ? (r.ch(0.3) ? SEDE : BEZNE) : r.ch(0.6) ? PESTRE : BEZNE,
    satky = SATKY[lad < 1 ? 0 : lad < 3 ? 1 : 2],
    tmavy = TMAVI.includes(kraj),
    skin = r.pick(tmavy || (JIH.includes(kraj) && r.ch(0.5)) ? PLET_JIH : PLET),
    vlasy = tmavy ? r.pick(['#1d1714', '#241b17', '#2c211a']) : r.pick(VLASY);
  if (dite) {
    const head: Head = teplo
        ? r.pick<Head>(['nic', 'nic', 'satek', 'cepice'])
        : r.pick<Head>(zena ? ['satek', 'cepice', 'usanka', 'kapuce'] : ['usanka', 'cepice', 'kapuce', 'usanka']),
      body: Body = teplo ? r.pick<Body>(['svetr', 'natelnik', 'svetr']) : r.pick<Body>(['bunda', 'vatnik', 'kozich', 'parka']);
    return {
      kind: 'clovek',
      vek: 'dite',
      body,
      head,
      female: zena,
      face: r.ch(0.35) && !teplo ? 'sala' : 'oblicej',
      strih: zena ? r.pick(['cop', 'dlouhe', 'delsi'] as const) : r.pick(['kratke', 'patka', 'jezek'] as const),
      vous: 'ne',
      tall: r.f(0.58, 0.75),
      fat: r.f(0.2, 0.9),
      seed: hash(id) % 9973,
      legs: teplo ? 'boty' : r.pick(['valenky', 'valenky', 'boty'] as const),
      nese: snih && r.ch(0.3) ? 'sane' : undefined,
      col: { body: r.pick(lad < 1 ? BEZNE : DETSKE), head: r.pick(lad < 1 ? BEZNE : DETSKE), skin, vlasy }
    };
  }
  const L = PROF.filter(p => (p.od || 0) <= st && (!p.kraj || p.kraj.includes(kraj)) && (!p.s || p.s === (zena ? 2 : 1))),
    p = r.w(Object.fromEntries(L.map((p, i) => [i, p.v]))),
    P = L[+p],
    stary = P.vek === 'stary',
    K = P.kraj || P.cb ? {} : kroj(kraj, zena, r(), r()),
    body = (teplo && P.bl ? r.pick(P.bl) : K.body) || r.pick(P.b);
  let head = K.head && P.h[0] !== 'hornicka' ? K.head : r.pick(P.h);
  if (teplo && (head === 'usanka' || head === 'cepice' || head === 'kapuce')) head = zena && r.ch(0.5) ? 'satek' : r.ch(0.5) ? 'nic' : 'brigadyrka';
  const N = (P.n || []).filter(n => n !== 'sane' || snih),
    noc = hour() > 19.5 || hour() < 6;
  return {
    kind: 'clovek',
    vek: P.vek,
    body,
    head,
    female: zena,
    face: P.f || (!zena && r.ch(stary ? 0.8 : 0.3) ? 'vousy' : !teplo && r.ch(0.2) ? 'sala' : 'oblicej'),
    strih: zena ? r.pick(['dlouhe', 'cop', 'delsi', 'patka'] as const) : stary ? r.pick(['ne', 'kratke'] as const) : undefined,
    vous: zena ? 'ne' : stary ? r.pick(['dlouhe', 'plne', 'knir'] as const) : undefined,
    tall: (stary ? 0.96 : 1) * r.f(0.94, 1.05),
    fat: lad < 1 ? r.f(0, 0.5) : r.f(0.2, 1.4),
    seed: hash(id) % 9973,
    legs: teplo ? 'boty' : P.legs || r.pick(['valenky', 'boty', 'valenky'] as const),
    rukavice: !teplo,
    povlak: P.saze && r.ch(P.saze) ? 'saze' : undefined,
    nese: noc && r.ch(0.6) ? 'lucerna' : r.ch(0.72) && N.length ? r.pick(N) : undefined,
    stup: st < 2 ? { telo: 0, kr: kraj } : st > 3 && r.ch(0.5) ? { telo: 1, kr: kraj } : undefined,
    col: {
      body: P.cb || r.pick(barvy),
      head: P.ch || (head === 'satek' ? r.pick(satky) : head === 'cepice' ? r.pick(barvy) : undefined),
      skin,
      vlasy: stary ? r.pick(['#c9c6ba', '#a9a59a', '#d6d2c6']) : vlasy
    }
  };
}

// ——— jejich den ———
interface Den {
  /** kam zrovna jde pracovat */ p?: Prace;
  /** za jak dlouho si vymyslí něco dalšího */ t: number;
  /** ještě mává */ mava?: number;
  /** dneska už zdravil */ zdravil?: number;
}
const DEN = new WeakMap<Unit, Den>();
/** Když se dvůr ukáže, život na něm už běží: většina lidí je v půlce práce, ne na začátku. */
export function uzPracuje(G: Game, u: Unit, dite: boolean, jini: Unit[], q: () => number) {
  const w = q() < 0.72 ? najdiPraci(G, jini, u, { dite, dal: 7, q }) : null;
  if (!w) return;
  u.at(...w.p);
  dejSeDo(u, w);
  DEN.set(u, { t: w.t * (0.3 + 0.7 * q()) });
}
let posledni = 0;
/** Při čem má člověk plné ruce a zdravit nebude. */
const PLNE = ['hazi', 'seka', 'vesi', 'hraje', 'ji'];
/** Žije si po svém: jde, pracuje, přestane, jde jinam. Hráče, který projde kolem, pozdraví. Volá se každý snímek. */
export function zije(G: Game, u: Unit, dite: boolean, jini: Unit[], dt: number) {
  let q = DEN.get(u);
  if (!q) DEN.set(u, (q = { t: R.f(0.3, 2.5) }));
  const d = Math.hypot(u.px - G.me.px, u.pz - G.me.pz);
  if (q.mava) {
    if ((q.mava -= dt) <= 0) {
      q.mava = undefined;
      u.vsiml = false;
      if (u.cin) u.tr = u.cinR;
      u.klidne();
    }
    return;
  }
  if (d < 6.5 && u.vis && !u.path.length && q.zdravil !== dayN() && performance.now() - posledni > 3500 && !(u.cin && PLNE.includes(u.cin))) {
    posledni = performance.now();
    q.zdravil = dayN();
    q.mava = 2.1;
    u.vsiml = true;
    u.face(G.me.x, G.me.z);
    u.play('mava');
    return;
  }
  zvukPrace(G, u);
  if (u.path.length || (q.t -= dt) > 0) return;
  if (u.cin) {
    vstan(u);
    q.t = R.f(0.3, 1.4);
    return;
  }
  const p = q.p;
  q.p = undefined;
  if (p && u.x === p.p[0] && u.z === p.p[1]) {
    dejSeDo(u, p);
    q.t = p.t;
    return;
  }
  const w = R.ch(dite ? 0.55 : 0.68) ? najdiPraci(G, jini, u, { dite, dal: 9 }) : null,
    k = dite ? 6 : 5,
    L = G.city.lvl,
    cil: P2 = w ? w.p : [u.x + R.int(-k, k), u.z + R.int(-k, k)];
  q.t = dite ? R.f(0.5, 2.6) : R.f(2, 9);
  if (w && cil[0] === u.x && cil[1] === u.z) {
    dejSeDo(u, w);
    q.t = w.t;
    return;
  }
  if (!L.free(cil[0], cil[1]) || G.occu(cil[0], cil[1]) || jini.some(o => o !== u && o.x === cil[0] && o.z === cil[1])) return;
  const c = L.path([u.x, u.z], cil, { max: 700 });
  if (!c || c.length > 26) return;
  q.p = w || undefined;
  if (w) q.t = 0.1;
  u.run = dite && R.ch(0.6);
  u.spd = u.run ? 3.1 : dite ? 1.8 : u.a.look.vek === 'stary' ? 0.85 : 1.25;
  u.goto(c);
}

// ——— tvoji lidé na dvoře ———
/** U čeho se která práce dělá. */
const KDE: Record<string, string[]> = { hlida: ['brana', 'vez', 'strazni_vez', 'kulomet'], pestuje: ['sklenik', 'pole', 'zahon'] };
/** Smí být z domova venku? Ne ten, kdo leží, je pryč, jde s hráčem, pracuje jinde nebo už tu nebydlí. */
const muzeVen = (c: City, q: Crew) => c.crew.includes(q) && zdravy(q) && !S.parta.includes(q) && q.job !== 'hleda' && q.job !== 'prodava';
/** S lidmi se něco změnilo: kdo odešel, zmizí i z dvora, a kdo se převlékl, je tak vidět. */
export function srovnejDvur(G: Game) {
  for (const u of [...G.street]) {
    if (!u.crew || u.docasny || G.druzi.includes(u)) continue;
    if (muzeVen(G.c, u.crew)) {
      u.a.setLook(podobaParty(u.crew));
      continue;
    }
    G.units = G.units.filter(x => x !== u);
    G.street = G.floor ? G.street.filter(x => x !== u) : G.units;
    u.dispose();
  }
  G.schovani = G.schovani.filter(o => !o.u.crew || o.u.docasny || muzeVen(G.c, o.u.crew) || (o.u.dispose(), false));
}
/** Hráč někoho poslal za jinou prací: kdo odešel od domu, je hned u ní, a kdo se vrátil, je zase na dvoře. */
export function jinaSmena(G: Game) {
  srovnejDvur(G);
  if (!G.floor) partaNaDvore(G, G.street);
}
/** Ve dne jsou tvoji lidé venku a pracují: kdo opravuje, ten je u stroje, kdo vaří, nosí vodu. Večer jdou domů. */
export function partaNaDvore(G: Game, L: Unit[]) {
  const c = G.c,
    h = hour(),
    Y = (G as any).yard as import('./yard').Yard | undefined;
  if ((G as any).rd || !c.base || !Y || h < 7 || h > 18.5 || storm() > 0.55) return;
  const r = rng(hash(c.seed + '/dvorem/' + dayN() + (h > 13 ? 'o' : 'd'))),
    en = G.city.entries.find(e => e.b === c.base.b && e.sec === c.base.sec),
    lidi = c.crew.filter(q => muzeVen(c, q) && !L.some(u => u.crew === q || u.id === q.id)).slice(0, 6),
    stroje = Y.y.m.filter(m => !Y.isBelt(m));
  if (!en) return;
  for (const q of lidi) {
    const K = KDE[q.job],
      M = (K && stroje.filter(m => K.some(k => m.k.startsWith(k)))) || [],
      m = M.length ? r.pick(M) : (q.job === 'opravuje' || q.job === 'vyrabi') && stroje.length ? r.pick(stroje) : undefined,
      [cx, cz] = m ? Y.mid(m) : [en.out[0] + 0.5, en.out[1] + 0.5];
    // nejbližší volná dlaždice u stroje, jinak kousek od dveří
    let p: P2 | null = null,
      nej = 1e9;
    for (let i = 0; i < 90; i++) {
      const dal = m ? 4 : 7,
        x = Math.round(cx + r.f(-dal, dal)),
        z = Math.round(cz + r.f(-dal, dal)),
        d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (!m && d < 2.5) continue;
      if (d >= nej || !G.city.lvl.free(x, z) || L.some(u => u.x === x && u.z === z) || (G.me && G.me.x === x && G.me.z === z)) continue;
      nej = m ? d : r.f(0, 5);
      p = [x, z];
    }
    if (!p) continue;
    const u = G.npc(
      { id: q.id, por: q.por, name: q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
      p,
      L,
      G.city.lvl.y
    );
    u.crew = q;
    u.a.setLook(podobaParty(q));
    const k = Math.atan2(cx - u.px, cz - u.pz);
    if (m && q.job !== 'hlida') zacni(u, 'prace', k);
    else if (q.job === 'hlida') zacni(u, r.ch(0.6) ? 'idle' : 'kouri', k + Math.PI);
    else {
      // kdo vaří, nosí vodu a štípe na podpal; ostatní dělají, co je kolem domu třeba
      const w = q.job === 'vari' && r.ch(0.5) ? null : najdiPraci(G, L, u, { dal: 5, q: r });
      if (q.job === 'vari') u.a.setLook({ nese: r.ch(0.5) ? 'vedra' : 'drevo' });
      else if (q.job === 'leci') u.a.setLook({ nese: 'taska' });
      if (w) {
        u.at(...w.p);
        dejSeDo(u, w);
      } else zacni(u, 'idle', k + Math.PI);
    }
  }
}
