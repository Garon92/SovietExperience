// POZOR, PROZRAZUJE: výstaviště Svazu. Co se tam rozsvěcí, kdo u toho stojí a co se stane, když svítí všech čtrnáct.
// Je to přehled cesty: nic jinde na něm nezávisí a nic hráče nestojí.
import * as THREE from 'three';
import type { Hra } from './base';
import type { Mk } from '../ui/ui';
import type { Estate, Prop } from '../world/estate';
import type { P2 } from '../world/level';
import { S, dayN, stat, vyjasni } from '../core/state';
import { hash, rng } from '../core/rng';
import { KRAJ, KRAJE } from '../data/kraje';
import { KRAJOVA, DILO } from '../data/krajove';
import { POHLED } from '../data/pohlednice';
import { kMestu } from '../data/mista';
import { okraj, PORADI, type Pavilon } from '../world/moskva-vystava';
import { rozsvitLampu, zhasnute } from '../world/pridane';
import { zareTex } from '../world/moskva-vyhled';
import { audio } from '../audio/audio';
import { SPD, wait } from './units';
import { bylM, mos, stalo } from './moskva';
import { doluZVystaviste } from './moskva-metro';
import { studio } from './vysilani';
import { hned, obrazTehdy } from './pohlednice';
import { krajeHraji } from './tma';
import { povest } from './rezie';
import { makeNpc, objednany } from './people';
import { nakladK, poRuce } from './obchod';
import { zapis } from './denik';
import { veta } from './lide';
import { vedle } from './uhlasu';
import { VODA, vystO } from './vystava-stav';

const OKNA = 0xffb35a;
/** Kolik krajů tu už svítí. */
export const kolikSviti = () => KRAJE.filter(k => S.mos?.pav?.[k.id]).length;
export const svitiPav = (k: string) => !!S.mos?.pav?.[k];
/** Čím se dá kraj ukázat: jeho věcí po ruce nebo v autě stojícím v Moskvě, nebo autem, které se bez ní nepostaví. */
export const cimUkaze = (k: string): 'vec' | 'auto' | '' => ukazka(k)?.co || '';
/** Totéž i s autem, kterého se to týká: buď v něm ta věc leží, nebo je exponátem ono samo. */
export function ukazka(k: string): { co: 'vec' | 'auto'; a?: { id: string; t: string; kde: string; jm?: string } } | null {
  const i = KRAJOVA[k].vec,
    A = ((S.auta || []) as { id: string; t: string; kde: string; jm?: string; trasa?: unknown; vrak?: unknown }[]).filter(
      a => kMestu(a.kde) === 'moskva' && !a.trasa
    );
  if (poRuce(i) > 0) return { co: 'vec' };
  const v = A.find(a => nakladK(a.id as any).some(s => s.i === i)),
    s = v ? undefined : A.find(a => !a.vrak && DILO[a.t]?.v === 'k_' + k);
  return v ? { co: 'vec', a: v } : s ? { co: 'auto', a: s } : null;
}
/** Co řekne ten, kdo přijel za světlem svého kraje. */
const REC: Record<string, string> = {
  sever: 'Tohle hoří i ve vánici. Voní to domovem.',
  stred: 'Dílna, kde se nikdy nezhaslo. Teda jednou.',
  povolzi: 'Řeka zůstala. My taky.',
  ural: 'Poklepej si. Slyšíš? To je Ural.',
  zsibir: 'Pod sněhem je u nás teplo. Jen hodně hluboko.',
  vsibir: 'Bajkal ti neukážu. Ten se sem nevejde.',
  jakut: 'U nás je zima i v létě. Ale jak se to třpytí.',
  dalny: 'Slunce vychází u nás. Vám ho jen půjčujeme.',
  jih: 'Sáhni si. Půda, a ne beton.',
  ukraj: 'Step je široká. Proto máme křídla.',
  pobalti: 'V moři to slyšíš zpívat. Chce to ticho.',
  kavkaz: 'Tři lístky do konvice. Čtvrtý pro hosta.',
  kazach: 'Odtud je nahoru nejblíž.',
  asie: 'Slunce máme do zásoby. Vezmi si.'
};
const HLIDAC: [number, string][] = [
  [0, 'Čtrnáct domů tu svítilo. Zbyla mi lampa.'],
  [1, 'Já jsem to viděla. Rozsvítilo se.'],
  [4, 'Už nemusím chodit s lampou.'],
  [8, 'Včera tu tančili. Na sněhu.'],
  [12, 'Už skoro zapomínám, jaká tu byla tma.'],
  [14, 'Takhle to šumělo, když mi bylo sedm.']
];
interface Vys {
  E: Estate;
  g: THREE.Group;
  kapky?: THREE.Points;
  /** kolik proudů už teče */ proudu: number;
  /** obrazy v rámech: hotové a ten, na který se čeká */ obrazy: Set<string>;
  ceka: boolean;
  hraje: string;
}
let V: Vys | null = null;
const TAU = Math.PI * 2,
  KAPEK = 26;
/** Čtrnáct proudů z okraje do středu: každá kapka letí po oblouku, dráha se počítá z času. */
function kapky(): THREE.Points {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * KAPEK * 3), 3).setUsage(THREE.DynamicDrawUsage));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({
      map: zareTex(),
      color: 0xd8efff,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      size: 6,
      sizeAttenuation: false
    })
  );
  p.frustumCulled = false;
  return p;
}
function tikVody(v: Vys, G: Hra) {
  const q = v.E.vyst!.voda;
  if (!v.kapky) v.g.add((v.kapky = kapky()));
  const P = v.kapky.geometry.getAttribute('position') as THREE.BufferAttribute,
    t = performance.now() / 1000;
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU + Math.PI / 4 + TAU / 28,
      jde = i < v.proudu;
    for (let j = 0; j < KAPEK; j++) {
      const f = (t * 0.72 + j / KAPEK + i * 0.37) % 1,
        r = 5.2 - f * 3.9;
      P.setXYZ(i * KAPEK + j, q.x + Math.cos(a) * r, jde ? 0.8 + 4 * 3.7 * f * (1 - f) + f * 0.9 : -50, q.z + Math.sin(a) * r);
    }
  }
  P.needsUpdate = true;
  (v.kapky.material as THREE.PointsMaterial).size = Math.max(3, G.e.ppm * 0.36) * (G.e as any).dpr;
}
/** Do rámu před pavilonem se pověsí pohled z kraje, jak vypadal tehdy. */
function povesObraz(v: Vys, G: Hra, P: Pavilon) {
  const id = Object.keys(S.poh || {}).find(i => POHLED[i]?.kraj === P.k);
  v.obrazy.add(P.k);
  if (!id) return;
  const dej = (u: string | null) => {
    v.ceka = false;
    if (!u || V !== v) return;
    const t = new THREE.TextureLoader().load(u);
    t.colorSpace = THREE.SRGBColorSpace;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.27), new THREE.MeshBasicMaterial({ map: t, color: 0x8c8478 }));
    o.position.set(P.ram.x + Math.sin(P.ram.ry) * 0.06, 1.97, P.ram.z + Math.cos(P.ram.ry) * 0.06);
    o.rotation.y = P.ram.ry;
    v.g.add(o);
  };
  if (hned(id)) return dej(hned(id));
  v.ceka = true;
  void Promise.resolve(obrazTehdy(G, id)).then(dej, () => dej(null));
}
function zrus() {
  if (!V) return;
  V.g.removeFromParent();
  V.g.traverse(o => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    const w = m.material as THREE.MeshBasicMaterial | undefined;
    if (w && !(o instanceof THREE.Points)) w.map?.dispose();
    w?.dispose?.();
  });
  if (V.hraje) audio.svit(krajeHraji());
  V = null;
}
const D = (G: Hra, x: number, z: number) => Math.hypot(x - G.me.px, z - G.me.pz);
/** Voda, obrazy v rámech a lampy na věži. Volá se každý snímek; jinde než na výstavišti nedělá nic. */
export function tikVystava(G: Hra) {
  const v = G.floor ? undefined : G.city?.vyst;
  if (V && (!v || V.E !== G.city)) zrus();
  if (!v || SPD.sim) return;
  if (!V) {
    V = { E: G.city, g: new THREE.Group(), proudu: v.voda.on ? 14 : 0, obrazy: new Set(), ceka: false, hraje: '' };
    G.e.scene.add(V.g);
  }
  if (V.proudu) tikVody(V, G);
  // z věže se vysílalo: lampy na ní zůstanou svítit
  if (bylM('ostankino') && !v.vez.on) zapni(G, v.vez);
  const sv = KRAJE.filter(k => svitiPav(k.id)).map(k => k.id),
    klic = sv.join();
  if (klic && klic !== V.hraje) audio.svit(sv);
  V.hraje = klic;
  if (V.ceka || G.lock) return;
  const P = v.pav.find(p => p.ram.on && !V!.obrazy.has(p.k) && D(G, p.x, p.z) < 26);
  if (P) povesObraz(V, G, P);
}
/** U svítícího pavilonu hraje jeho kraj. */
export function krajVystavy(G: Hra): string {
  const v = G.floor ? undefined : G.city?.vyst,
    P = v?.pav.filter(p => svitiPav(p.k)).sort((a, b) => D(G, a.x, a.z) - D(G, b.x, b.z))[0];
  return P && D(G, P.x, P.z) < 13 ? P.k : '';
}
function zapni(G: Hra, p: Prop, tise = false) {
  if (p.on) return;
  rozsvitLampu(G.city, p);
  const l = G.city.lamps[G.city.lamps.length - 1];
  if (tise && l) l.quiet = true;
  G.view.rechunk(p);
  G.outLamps();
}

// ═════════ lidé ═════════
function postavCloveka(G: Hra, id: string, p: P2 | null, kraj: string, rec: string, kam: P2) {
  const c = G.c;
  if (!p || c.met[id] || c.dead[id] || G.street.some(u => u.id === id)) return null;
  const n = makeNpc(id, hash(c.seed + id), false, kraj),
    u = G.npc(n, p, G.street, 0);
  if (rec) n.line = veta(rec, n.f);
  u.ry = u.tr = Math.atan2(kam[0] - p[0], kam[1] - p[1]);
  return u;
}
const host = (G: Hra, P: Pavilon) =>
  postavCloveka(G, 'vyst_' + P.k, vedle(G, Math.round(P.host[0]), Math.round(P.host[1]), 0, 4), P.k, REC[P.k], [P.x, P.z]);
/** Hlídač u vody je tu vždycky; s každým světlem přibudou lidé. */
export function usadVystavu(G: Hra) {
  const v = G.city.vyst,
    c = G.c;
  if (!v || G.floor) return;
  const n = kolikSviti(),
    id = 'vyst_pani';
  if (!c.met[id] && !c.dead[id] && !G.street.some(u => u.id === id)) {
    const p = vedle(G, Math.round(v.hlidac[0]), Math.round(v.hlidac[1]), 0, 4);
    if (p) {
      const u = G.npc(objednany(id, hash(c.seed + id), '', { vek: 3, zena: true }), p, G.street, 0);
      u.ry = u.tr = Math.PI / 4;
    }
  }
  // co říká, to se mění s každým světlem, i když tu celou dobu stojí
  const N = G.street.find(u => u.id === id)?.npc;
  if (N) N.line = veta(HLIDAC.filter(q => q[0] <= n && (q[0] < 14 || bylM(VODA))).pop()![1], N.f);
  const L = v.pav.filter(P => svitiPav(P.k)),
    r = rng(hash(c.seed + '/vyst/' + dayN()));
  for (const P of L) host(G, P);
  // kdo se přišel podívat, chodí od světla ke světlu
  for (let i = 0; L.length && i < [0, 2, 3, 5, 6, 8, 9, 10][Math.ceil(L.length / 2)]; i++) {
    const P = r.pick(L),
      u = postavCloveka(G, `vyst_n${i}`, vedle(G, Math.round(P.x) + r.int(-3, 3), Math.round(P.z) + r.int(-3, 3), 0, 5), r.pick(KRAJE).id, '', [
        P.model.x,
        P.model.z
      ]);
    if (!u) continue;
    u.st = 'bloudi';
    u.home = [0, 1, 2].map(() => {
      const q = r.pick(L);
      return [Math.round(q.x), Math.round(q.z)] as P2;
    });
  }
}

// ═════════ rozsvícení ═════════
function scena(G: Hra, z: Hra['scena']) {
  G.lock = true;
  G.me.path = [];
  document.body.classList.add('scena');
  G.scena = z;
}
function konec(G: Hra) {
  G.scena = null;
  G.lock = G.poSmrti();
  document.body.classList.remove('scena');
}
/** Kamera se na chvíli skloní nad stůl s krajinou. */
export async function podivej(G: Hra, k: string) {
  const P = G.city.vyst?.pav.find(p => p.k === k);
  if (!P || G.lock) return;
  G.me.face(P.model.x, P.model.z);
  try {
    scena(G, { x: P.model.x, z: P.model.z, ppm: G.basePpm() * 3.1, y: 1.4 });
    await wait(700);
    G.ui.ctvrt(KRAJ[k].cs, `Svítí od ${S.mos!.pav[k]}. dne`);
    await wait(3600);
  } finally {
    konec(G);
  }
}
/** Hráč ukázal, co přivezl. Věc mu zůstane, kraj se rozsvítí. */
export async function rozsvitPavilon(G: Hra, k: string) {
  const v = G.city.vyst,
    P = v?.pav.find(p => p.k === k);
  if (!v || !P || G.lock || svitiPav(k) || !cimUkaze(k)) return;
  mos().pav[k] = dayN();
  dluh('pav:' + k);
  const n = kolikSviti(),
    B = G.city.blds[P.b];
  G.me.face(P.model.x, P.model.z);
  try {
    scena(G, { x: P.model.x, z: P.model.z, ppm: G.basePpm() * 2.2, y: 1.2 });
    G.me.play('search');
    await wait(1100);
    audio.sfx('skrip', { vol: 0.4 });
    await wait(500);
    audio.sfx('light_on', { vol: 0.7 });
    zapni(G, P.model, true);
    zapni(G, P.dvere);
    zapni(G, P.ram, true);
    await wait(1500);
    // z krajiny na stole se kamera zvedne k domu a ten se probudí
    G.scena = { x: P.x, z: P.z, ppm: G.basePpm() * 0.85, y: 1 };
    await wait(700);
    B.sv = OKNA;
    G.lit();
    audio.sfx('pojistky', { vol: 0.5 });
    await wait(350);
    for (const l of P.lampy) {
      zapni(G, l);
      audio.sfx('light_on', { vol: 0.4 });
      await wait(260);
    }
    G.me.play('idle');
    v.voda.txt = okraj(vystO().st);
    G.view.rechunk(v.voda);
    v.brana.forEach((p, i) => n >= [1, 4, 8, 12][i] && zapni(G, p));
    for (const m of zhasnute(G.city, P.x, P.z)) if ((m.k as string) === 'metro') zapni(G, m);
    G.view.reveal(P.x, P.z, 24);
    const u = host(G, P);
    // a s ním ti, kdo se na světlo přišli podívat
    usadVystavu(G);
    if (u) setTimeout(() => G.units.includes(u) && G.ui.float(u.head, veta(REC[k], !!u.npc?.f), '#ffe2b0', true), 700);
    audio.sfx('potlesk', { vol: 0.25 });
    G.ui.banner(KRAJ[k].cs, n === 14 ? 'Všech čtrnáct. Chybí jen voda' : `Svítí ${n} ze 14`);
    await wait(2600);
  } finally {
    konec(G);
  }
  vyplatVystavu(G);
}
// ——— odměny ———
/** Co se rozsvítí, to platí hned. Odměna se do té doby vede jako dluh, ať o ni zavření hry uprostřed slavnosti nikoho nepřipraví. */
const dluh = (co: string) => void (mos().dluzi ||= []).push(co);
/** Vyplatí, co výstaviště dluží: na konci slavnosti, nebo při příštím načtení hry. Každou věc jednou. */
export function vyplatVystavu(G: Hra) {
  const L = S.mos?.dluzi;
  if (!L?.length || G.poSmrti()) return;
  delete S.mos!.dluzi;
  for (const co of L) {
    if (co === VODA) {
      G.xp(Math.round(900 * (1 + S.lvl * 0.15)));
      for (const k of KRAJE) if (KRAJOVA[k.id]) povest('k:' + k.id, 4);
      zapis('fontana', 'Na výstavišti teče voda. Svítí všech čtrnáct krajů');
      continue;
    }
    const k = co.slice(4),
      n = Object.keys(mos().pav).indexOf(k) + 1;
    stat('pavilonu');
    G.xp(Math.round(70 * (1 + S.lvl * 0.15)));
    povest('k:' + k, 5);
    zapis('pavilon', `Výstaviště: svítí ${KRAJ[k].cs}, ${n} ze 14`);
    G.ui.toast(`${KRAJ[k].cs}: mluví se tam o tobě`, KRAJ[k].ic, 1);
  }
  G.save();
}
/** Všech čtrnáct svítí: pustí se voda. Jednou a nadobro. */
export async function pustVodu(G: Hra) {
  const v = G.city.vyst;
  if (!v || !V || G.lock || bylM(VODA) || kolikSviti() < 14) return;
  const [x, z] = [v.voda.x, v.voda.z],
    m = G.basePpm(),
    moje = V;
  try {
    scena(G, { x, z, ppm: m * 1.15, y: 1 });
    await G.dim(1, 600);
    // čeká se na tmu: ve dne by to nikdo neviděl
    const h = Math.floor(S.t / 60) % 24;
    if (h > 5 && h < 19) G.pass((20 - h) * 60 - (S.t % 60), { rest: true, fire: true });
    // kdo se večera nedožil, toho oslava nevzkřísí: voda počká
    if (G.poSmrti()) return void (await G.dim(0, 300));
    vyjasni(240);
    const lide = [...Array(12).keys()]
      .map(i => {
        const a = (i / 12) * TAU + 0.2;
        return postavCloveka(G, `vyst_d${i}`, vedle(G, Math.round(x + Math.cos(a) * 10), Math.round(z + Math.sin(a) * 10), 0, 4), PORADI[i], '', [
          x,
          z
        ]);
      })
      .filter(u => !!u);
    G.moodNow(0.01);
    G.look2();
    await G.dim(0, 900);
    await wait(1600);
    audio.sfx('paka', { vol: 0.7 });
    stalo(VODA);
    dluh(VODA);
    await wait(900);
    // jeden proud po druhém, s každým se přidá hudba jednoho kraje
    for (let i = 0; i < 14 && V === moje; i++) {
      moje.proudu = i + 1;
      audio.svit(PORADI.slice(0, i + 1));
      if (i % 2 === 0) audio.sfx('splouch', { vol: 0.35, rate: 0.9 + i * 0.03 });
      if (i === 6) zapni(G, v.voda, true);
      await wait(i < 3 ? 620 : 330);
    }
    zapni(G, v.kolo);
    const u = G.street.find(u => u.id === 'vyst_pani');
    if (u) G.ui.float(u.head, HLIDAC[5][1], '#ffe2b0', true);
    await wait(2600);
    G.view.see(() => 1);
    G.view.reveal(x, z, 90);
    for (let i = 0; i < 60; i++) {
      const k = i / 59,
        q = k * k * (3 - 2 * k);
      G.scena = { x: x - 9 * q, z: z - 9 * q, ppm: m * (1.15 - 0.8 * q), y: 1 + 3 * q };
      await wait(100);
    }
    G.ui.banner('Výstava Svazu svítí', 'Všech čtrnáct krajů, jedna voda');
    audio.sfx('potlesk', { vol: 0.4 });
    for (const q of lide) q!.play('talk');
    await wait(4200);
  } finally {
    konec(G);
  }
  vyplatVystavu(G);
}

// ═════════ značky ═════════
export function znackyVystavy(G: Hra): Mk[] {
  const v = G.city.vyst!,
    o: Mk[] = [],
    zn = (k: string, x: number, y: number, z: number, ic: string, c: string, l: string, kam: P2[], f: () => void, d: number) => {
      if (D(G, x, z) < d) o.push({ k, p: [x, y, z], ic, c, l, f: (r?: boolean) => void G.act(kam, false, f, r) } as Mk);
    },
    P = v.pav.map(p => ({ p, d: D(G, p.x, p.z) })).sort((a, b) => a.d - b.d)[0],
    kolem = (p: { x: number; z: number }) => G.around1(Math.floor(p.x), Math.floor(p.z));
  if (P && P.d < 13) {
    const k = P.p.k,
      jde = !svitiPav(k) && !!cimUkaze(k),
      kam: P2[] = [[Math.floor(P.p.x), Math.floor(P.p.z)], ...kolem(P.p)];
    zn(
      'vyst' + k,
      P.p.model.x,
      3.3,
      P.p.model.z,
      svitiPav(k) ? 'eye' : jde ? 'bulb' : 'pavilon',
      jde ? 'p l' : 'l',
      jde ? 'Rozsvítit ' + KRAJ[k].cs : KRAJ[k].cs,
      kam,
      () => (svitiPav(k) ? void podivej(G, k) : (G.ui as any).vystava(k)),
      99
    );
  }
  const [hx, hz] = v.hlidac,
    voda = kolikSviti() === 14 && !bylM(VODA);
  zn(
    'vystplan',
    v.voda.x + 8,
    2,
    v.voda.z + 2,
    voda ? 'fontana' : 'plan',
    voda ? 'p l' : 'l',
    voda ? 'Pustit vodu' : 'Plán výstaviště',
    kolem({ x: hx, z: hz }),
    () => (voda ? void pustVodu(G) : (G.ui as any).vystava('')),
    17
  );
  const [ux, uz] = v.uVeze;
  zn('vystvez', ux, 2.6, uz, 'televize', 'p l', 'Televizní věž', kolem({ x: ux, z: uz }), () => studio(G), 24);
  const M = G.city.props.find(p => (p.k as string) === 'metro');
  if (M) zn('vystmetro', M.x, 4.4, M.z + 3, 'metro', 'l', 'Dolů do metra', kolem({ x: M.x, z: M.z + 5 }), () => void doluZVystaviste(G), 26);
  return o;
}
