// Stopy ve sněhu. Občas někudy někdo prošel: hráč z otisků vyčte kdo a může jít za ním. A občas jde někdo po těch jeho.
import { strana } from '../core/strana';
import * as THREE from 'three';
import type { Hra } from './base';
import type { Unit } from './units';
import type { P2 } from '../world/level';
import type { Estate, Prop } from '../world/estate';
import { propBox, type PropKind } from '../world/props';
import { S, type SlidaS, add, cityS, clamp, dayN, hour, mk, obdobi, stat, storm } from '../core/state';
import { R, rng, hash } from '../core/rng';
import { audio } from '../audio/audio';
import { GB } from '../render/geo';
import { wmat } from '../render/materials';
import { NAVZDY, PLACHY, SL, SLIDY, STINY, ZBUDE, type Drob, type Konec, type Slida, type Stin } from '../data/slidy';
import type { Fx } from '../data/events';
import { sezona } from '../world/sezona';
import { najdiMisto, pridej, zapal } from '../world/pridane';
import { cepiceZRuky, kontext } from './rezie';
import { jeDomov } from './svet';
import { domuLide } from './obyvatele';
import { zuri } from './vanice';
import { hladce, kroky, otisky } from './otisky';
import { zrusUc } from './ucinky';
import { SPD } from './units';
import { mn } from '../core/rod';

SL.lidi = n => {
  const z = domuLide(n);
  return z ? `Bydlí teď u tebe: +${z}` : 'Doma není volný opravený byt. Našel si místo vedle';
};
/** Leží teď ve městě sníh, do kterého se dá otisknout noha? */
const snih = () => sezona(cityS()?.kraj || 'stred', obdobi()).snih > 0.3;
/** Dá se po rozdělané stopě jít i dál? Na sněhu po otiscích, bez něj po tom, co tam leží. */
const drzi = () => (snih() ? slida()?.sucho !== 'jen' : !!slida()?.sucho);
/** Vedou stopu otisky ve sněhu, nebo jen věci na zemi? */
export const naSnehu = snih;
export const slida = (): Slida | undefined => (S.sl ? SLIDY.find(q => q.id === S.sl!.id) : undefined);
export const konecSl = (): Konec | undefined => slida()?.kon[S.sl!.kn];
/** Jak dávno tudy ten člověk šel. */
export function cerstve(): string {
  const h = (S.t - S.sl!.od) / 60;
  return h < 1 ? (snih() ? 'Ještě se do nich sype sníh' : 'Ještě se hýbe prach') : h < 4 ? 'Pár hodin staré' : h < 10 ? 'Z dneška' : 'Ze včerejška';
}
/** Zvláštní bod na cestě, kde něco leží. */
export const cestouI = () => Math.round((S.sl?.L.length || 0) * 0.46);

/** Vybere pořadí podle vah. */
const vaha = (W: number[]) => {
  let k = R() * W.reduce((a, b) => a + b, 0);
  for (let i = 0; i < W.length; i++) if ((k -= W[i]) <= 0) return i;
  return 0;
};
// ——— nová stopa ———
export function zaloz(G: Hra, id?: string): boolean {
  const L = G.lvl,
    E = G.city,
    K = kontext(G, 'ulice'),
    bily = snih(),
    M = SLIDY.filter(
      q =>
        (bily ? q.sucho !== 'jen' : !!q.sucho) &&
        (id ? q.id === id : S.stats['sl_' + q.id] !== dayN()) &&
        (!q.kraj || q.kraj.includes(G.c.kraj || '')) &&
        (!q.kdy || q.kdy(K))
    ),
    videl = (S.vid ||= {}),
    // co hráč ještě neviděl, má přednost
    q = M[vaha(M.map(m => m.w * (videl['sl:' + m.id] != null ? 0.25 : 1)))],
    x0 = Math.round(G.me.px),
    z0 = Math.round(G.me.pz);
  if (!q) return false;
  let od: P2 | null = null;
  for (let k = 0; k < 30 && !od; k++) {
    const a = R.f(0, 6.28),
      d = R.f(7, 12),
      p: P2 = [Math.round(x0 + Math.cos(a) * d), Math.round(z0 + Math.sin(a) * d)];
    if (L.in(p[0], p[1]) && L.free(p[0], p[1]) && G.sees({ x: p[0], z: p[1] })) od = p;
  }
  if (!od) return false;
  let nej: P2[] | null = null,
    sk = 0;
  for (let k = 0, zk = 0; k < 40 && zk < 4; k++) {
    const a = R.f(0, 6.28),
      d = R.f(26, 52),
      p: P2 = [Math.round(od[0] + Math.cos(a) * d), Math.round(od[1] + Math.sin(a) * d)];
    if (p[0] < 6 || p[1] < 6 || p[0] > E.w - 6 || p[1] > E.h - 6 || !L.free(p[0], p[1])) continue;
    if (E.entries.some(e => Math.abs(e.out[0] - p[0]) + Math.abs(e.out[1] - p[1]) < 7) || G.units.some(u => Math.hypot(u.x - p[0], u.z - p[1]) < 9))
      continue;
    zk++;
    const c = L.path(od, p, { near: true, max: 24000 });
    if (!c || c.length < 28 || c.length > 105) continue;
    // hezká stopa se kroutí a nekončí uprostřed silnice
    const s = Math.min(c.length, 70) - (E.roads.some(r => p[0] > r[0] - 1 && p[0] < r[2] + 1 && p[1] > r[1] - 1 && p[1] < r[3] + 1) ? 25 : 0);
    if (s > sk) ((sk = s), (nej = c));
  }
  if (!nej) return false;
  const kon = q.kon.map((o, i) => ((o.kdy && !o.kdy(K)) || (o.snih && !bily) ? 0 : videl[`sl:${q.id}:${i}`] != null ? 1 : 3)),
    kn = vaha(kon);
  S.sl = { id: q.id, c: S.city, kn, L: nej.map(p => [p[0], p[1]]), i: 0, od: S.t - R.int(10, 700), do: S.t + R.int(9, 15) * 60 };
  S.stats['sl_' + q.id] = dayN();
  S.stats.slidy = S.t;
  polozKonec(G.city, true);
  const p = E.props[E.props.length - 1];
  if (konecSl()!.k) G.view.rechunk(p);
  otiskni(G);
  audio.sfx(bily ? 'step_snow' : 'paper', { vol: bily ? 0.5 : 0.3 });
  return true;
}
/** Na konci stopy něco stojí: saně, stan, padák. Při každém postavení města znovu. */
export function polozKonec(E: Estate, ted = false) {
  const s = S?.sl;
  if (!s || (!ted && s.c !== S.city)) return;
  const k = konecSl()?.k,
    p = s.L[s.L.length - 1];
  if (!k || !p) return;
  const b = k === 'lavicka' ? domovNa(E, p) : null,
    ry = s.p?.[2] ?? (b ? Math.atan2(b[0] - p[0], b[1] - p[1]) : rng(hash(s.id + p[0]))() * 6.28),
    m =
      s.p && volnoPro(E, k as PropKind, s.p[0], s.p[1], ry)
        ? s.p
        : najdiMisto(E, k, p[0], p[1], { max: 8, ry, vyhni: (x, z) => Math.hypot(x - p[0], z - p[1]) < 1.4 }) || [p[0] + 1, p[1] + 1];
  s.p = [m[0], m[1], ry];
  postavKonec(E, k, s.p, s.id + s.od, '');
}
/** Věc k příběhu patří: co v ní je, dostane hráč jen přes něj, ne ještě jednou z přihrádky. Hrob zůstává obyčejným hrobem. */
function postavKonec(E: Estate, k: string, [x, z, ry]: [number, number, number], kl: string, stav: string) {
  const B = E.lvl.boxes,
    n = B.length,
    q = E.props[pridej(E, k, x, z, ry)];
  if (k !== 'hrob') B.length = n;
  q.sl = kl;
  q.txt = TVAR[k]?.(stav);
}
/** Kde stojí dům, ve kterém tu hráč bydlí, když je odsud na dohled. */
function domovNa(E: Estate, p: P2): P2 | null {
  const c = S.cities[S.city],
    b = c?.own?.length && c.base?.b >= 0 ? E.blds[c.base.b] : undefined;
  if (!b) return null;
  const q: P2 = [b.x + (b.dir ? b.D : b.L) / 2, b.z + (b.dir ? b.L : b.D) / 2];
  return Math.hypot(q[0] - p[0], q[1] - p[1]) < 46 ? q : null;
}
/** Příběh skončil nebo ho zavál sníh, ale co hráč viděl stát, to se za jeho zády nerozplyne. */
function nechStat(s: SlidaS, k: Konec | undefined) {
  if (!k?.k || !s.p) return;
  const vzdy = NAVZDY.has(k.k),
    [x, z, ry] = s.p,
    L = (S.slz || []).filter(o => o.do > S.t),
    trva = (o: { k: string }) => NAVZDY.has(o.k);
  // co tu má být napořád, to novější věci nevytlačí
  S.slz = [...L.filter(trva).slice(-60), ...L.filter(o => !trva(o)).slice(-11)];
  S.slz.push({ kl: s.id + s.od, k: k.k, c: s.c, x, z, ry, do: vzdy ? 1e12 : S.t + (k.dni ?? ZBUDE) * 1440 });
}
/** Jak věc vypadá podle toho, jak to s ní dopadlo. */
const TVAR: Record<string, ((stav: string) => string) | undefined> = { snehulak: s => s || 'koule', psi_bouda: s => s || 'prazdna' };
/** Vejde se věc přesně sem? */
function volnoPro(E: Estate, k: PropKind, x: number, z: number, ry: number): boolean {
  const q = propBox({ k, x, z, ry } as Prop),
    dvur = E.dvur?.();
  for (let b = Math.floor(q.z); b < q.z + q.h - 0.01; b++)
    for (let a = Math.floor(q.x); a < q.x + q.w - 0.01; a++) if (!E.lvl.free(a, b) || dvur?.has(E.lvl.i(a, b))) return false;
  return true;
}
/** Co na konci stopy už hráč viděl, to tam zůstane, i když mezitím odešel do domu. */
export function polozStare(E: Estate, c: string) {
  for (const o of S?.slz || []) {
    if (o.c !== c || o.do < S.t) continue;
    // přesně tam, kde to stálo; o kousek vedle, jen když to místo mezitím něco zabralo
    const m = volnoPro(E, o.k as PropKind, o.x, o.z, o.ry) ? [o.x, o.z] : najdiMisto(E, o.k as string, o.x, o.z, { max: 6, ry: o.ry }) || [o.x, o.z];
    postavKonec(E, o.k, [m[0], m[1], o.ry], o.kl, o.stav || '');
    // svíčka patří hrobu, i kdyby musel o krok vedle
    if (S.cities[c]?.svicky?.some(k => k === `${o.x}/${o.z}` || k === `${m[0]}/${m[1]}`)) zapal(E, `${m[0]}/${m[1]}`);
  }
}
/** Konec stopy, ke kterému věc na ulici patří. Dokud se na něj hráče nikdo nezeptal, nejde s ním nic dělat. */
export const konecVeci = (p: { sl?: string }) => (p.sl && !S.slk ? S.slz?.find(o => o.kl === p.sl) : undefined);
/** Sněhulák dostal čepici, pes je zpátky: změní se to hned před očima. */
export function zmenKonec(G: Hra, stav: string, kl = '') {
  const o = kl ? S.slz?.find(q => q.kl === kl) : S.slz?.findLast(q => q.c === S.city),
    p = o && G.city.props.find(q => q.sl === o.kl);
  if (!o) return;
  if (stav === 'pryc') {
    S.slz = S.slz!.filter(q => q !== o);
    if (p) G.dropProp(G.city.props.indexOf(p));
    return;
  }
  o.stav = stav;
  if (stav === 'prodany') o.do = S.t + 3 * 1440;
  if (!p) return;
  p.txt = TVAR[o.k]?.(stav);
  if (!G.floor) G.view.rechunk(p);
}

/** Hrob, u kterého příběh končí. */
const hrobKonce = (G: Hra, kl?: string) => (kl && !G.floor ? G.city.props.find(p => p.sl === kl && (p.k as string) === 'hrob' && !p.off) : undefined);
/** Co se v příběhu stane, to se stane i s věcí, která stojí na ulici. Pozná se přesně podle stopy, ne podle toho, co je zrovna poslední. */
const sVeci = (G: Hra, f: Fx, kl?: string): Fx => {
  // sněhulák bude mít na hlavě přesně to, co hráč dává
  const konec = f.konec === 'cepice' ? `cepice:${cepiceZRuky()?.i || 'usanka'}` : f.konec;
  return !f.konec && !f.svicka
    ? f
    : {
        ...f,
        konec: undefined,
        svicka: undefined,
        fce: () => {
          const r = f.fce?.(),
            p = f.svicka && hrobKonce(G, kl);
          if (p) G.zapalSvicku(p);
          if (konec) zmenKonec(G, konec, kl);
          return r;
        }
      };
};
/** Co s věcí na ulici je, když už její příběh skončil: přečte se to na ní. */
const PO: Record<string, [string, string, string]> = {
  'trezor/prodany': ['safe', 'Prodaný trezor', 'Zaplacený. Přijedou si pro něj se saněmi'],
  'trezor/prazdny': ['safe', 'Prázdný trezor', 'Zbyla v něm jen zima'],
  'trezor/': ['safe', 'Zavřený trezor', 'Pořád drží']
};
export const popisPo = (p: { k: string; sl?: string; off?: boolean }) => {
  const o = !p.off && p.k === 'trezor' ? konecVeci(p) : undefined;
  return o && PO[`${o.k}/${o.stav || ''}`];
};

// ——— otisky a drobnosti ———
const TISK = new WeakMap<object, { t: number; id: string }>();
/** Vytiskne celou stopu do sněhu. Sníh ji časem zavane, proto se to za pár minut zopakuje. */
function otiskni(G: Hra) {
  const s = S.sl!,
    q = slida()!,
    T = G.view.trail,
    m = TISK.get(T),
    kl = s.id + s.od;
  if (m && m.id === kl && performance.now() - m.t < 200000) return;
  const P = hladce(s.L);
  otisky(q.krok, P, (...o) => T.stamp(...o));
  if (!m || m.id !== kl) drobnosti(G, q.drob, P, !snih());
  TISK.set(T, { t: performance.now(), id: kl });
}
/** Bez sněhu nevedou otisky, tak toho po cestě leží víc. */
function drobnosti(G: Hra, d: Drob | undefined, P: P2[], husto = false) {
  if (!d) return;
  const r = rng(hash(S.sl!.id + S.sl!.od)),
    g = new GB(7),
    po = { krev: 0.85, uhli: 1.7, spacky: 5, peri: 3, papir: 4.5, nabojnice: 2.6, jehlici: 2.2, srst: 3.4, obaly: 5, bavlna: 2.4 }[d];
  kroky(P, husto ? Math.min(po, 1.6) : po, (x, z, a) => {
    const q = r.f(-0.35, 0.35);
    g.at(x + Math.cos(a) * q, 0.03, z - Math.sin(a) * q, g => {
      g.ry(r.f(0, 6.28));
      if (d === 'krev')
        for (let i = r.int(1, 4); i--;) {
          const w = r.f(0.03, 0.11);
          g.at(
            r.f(-0.2, 0.2),
            0,
            r.f(-0.2, 0.2),
            g => (g.s(1, 0.12, r.f(0.7, 1.5)), g.sph(w, r.ch(0.5) ? '#6d1210' : '#8f1c17', { seg: 7, j: 0.1 }))
          );
        }
      else if (d === 'uhli')
        for (let i = r.int(1, 5); i--;)
          g.at(
            r.f(-0.25, 0.25),
            0.02,
            r.f(-0.25, 0.25),
            g => (g.ry(r.f(0, 3)), g.box(r.f(0.05, 0.14), r.f(0.05, 0.1), r.f(0.05, 0.12), '#17171a', { j: 0.2 }))
          );
      else if (d === 'spacky')
        for (let i = r.int(1, 3); i--;)
          g.at(
            r.f(-0.15, 0.15),
            0.02,
            r.f(-0.15, 0.15),
            g => (g.ry(r.f(0, 3)), g.box(0.13, 0.03, 0.035, '#d9d2c0'), g.at(0.07, 0, 0, g => g.box(0.05, 0.034, 0.038, '#b9702c')))
          );
      else if (d === 'nabojnice')
        for (let i = r.int(1, 4); i--;) g.at(r.f(-0.3, 0.3), 0.02, r.f(-0.3, 0.3), g => (g.ry(r.f(0, 3)), g.box(0.11, 0.035, 0.035, '#b5893a')));
      else if (d === 'papir') g.box(0.24, 0.012, 0.17, r.pick(['#e8e0c8', '#d8c9a0', '#c9d4d8']), { j: 0.05 });
      else if (d === 'obaly') g.box(0.14, 0.02, 0.09, r.pick(['#c43a2e', '#d8a02c', '#3a7fa8', '#4c8f4a']), { j: 0.08 });
      else if (d === 'jehlici')
        g.at(
          0,
          0.02,
          0,
          g => (g.box(0.4, 0.025, 0.03, '#4a3422'), [-0.1, 0.02, 0.12].forEach(o => g.at(o, 0.01, 0.05, g => g.box(0.05, 0.015, 0.16, '#33502f'))))
        );
      else if (d === 'bavlna')
        for (let i = r.int(2, 4); i--;)
          g.at(
            r.f(-0.35, 0.35),
            0.05,
            r.f(-0.35, 0.35),
            g => (g.s(1.2, 0.7, 1), g.sph(r.f(0.07, 0.15), r.pick(['#f4f0e6', '#e6e0d2']), { seg: 6, j: 0.25 }))
          );
      else if (d === 'srst') g.at(0, 0, 0, g => (g.s(1.6, 0.3, 0.8), g.sph(0.09, '#6f675c', { seg: 6, j: 0.2 })));
      else g.at(0, 0, 0, g => g.box(0.2, 0.012, 0.05, '#dcd8cf'));
    });
  });
  const m = new THREE.Mesh(g.build(), wmat({ grunge: 0.3, snow: 0, key: 'slidy' }));
  m.receiveShadow = true;
  G.view.root.add(m);
}

// ——— každou chvíli ———
let ceka = 0;
export function tikSlidy(G: Hra, dt: number) {
  if (SPD.sim) return;
  if ((ceka -= dt) > 0) return;
  ceka = 0.5;
  tikStinu(G);
  if (G.floor || G.mode === 'konec') return;
  if (S.slk) naKonci(G);
  const s = S.sl;
  if (s) {
    if (S.t > s.do || (s.c !== S.city && S.t > s.do - 240) || zuri() || !drzi()) {
      if (s.jde && s.c === S.city) G.ui.toast(slida()?.sucho && !snih() ? 'Stopa se ztratila' : 'Stopy zavál vítr', 'zavej', -1);
      if (s.vi) nechStat(s, konecSl());
      delete S.sl;
      G.ui.hud();
      return;
    }
    if (s.c !== S.city) return;
    if (!s.vi && s.p && Math.hypot(s.p[0] - G.me.px, s.p[1] - G.me.pz) < 18) s.vi = 1;
    otiskni(G);
    if (!s.jde) return;
    // značka běží před hráčem po otiscích
    const { px, pz } = G.me;
    let i = s.i;
    for (let k = Math.min(s.L.length - 1, s.i + 14); k >= s.i; k--)
      if (Math.hypot(s.L[k][0] - px, s.L[k][1] - pz) < 3.4) {
        i = Math.min(s.L.length - 1, k + 8);
        break;
      }
    if (i !== s.i) {
      s.i = i;
      G.ui.hud();
    }
    return;
  }
  if (G.mode !== 'volno' || G.lock || G.ui.cur || G.scena || dayN() < 2 || zuri() || storm() > 0.35) return;
  // ve sněhu je vidět každý krok, v prachu jen to, co někomu vypadlo
  if (S.t - (S.stats.slidy ?? -9999) < (snih() ? 15 : 30) * 60 || G.units.some(u => u.vis && u.foe && u.st !== 'mrtvy')) return;
  if (R.ch(0.028)) zaloz(G);
}
/** Dojít na konec: co tam je, to se teprve ukáže. */
export async function nakonec(G: Hra) {
  const q = slida(),
    k = konecSl(),
    s = S.sl;
  if (!q || !k || !s) return;
  (S.vid ||= {})['sl:' + q.id] = dayN();
  S.vid[`sl:${q.id}:${s.kn}`] = dayN();
  // sněhulák, trezor ani hrob nezmizí, jakmile se hráč otočí
  nechStat(s, k);
  delete S.sl;
  // co tu na hráče čeká, to patří ke hře: počká, i kdyby si teď otevřel batoh a hru zavřel
  S.slk = { id: q.id, kn: s.kn, c: S.city, kl: s.id + s.od };
  stat('slidy2');
  G.xp(Math.round(18 * (1 + S.lvl * 0.1)));
  G.ui.hud();
  naKonci(G, 60);
}
/** Volba na konci stopy. Přijde jednou, až na ni má hráč klid; kdo odejel, toho už se netýká. */
function naKonci(G: Hra, za = 480) {
  const o = S.slk,
    k = o && SLIDY.find(q => q.id === o.id)?.kon[o.kn];
  if (!o) return;
  if (!k || o.c !== S.city) return void delete S.slk;
  // na hrobě, kde už svíčka hoří, druhou nikdo nechce
  const hori = !!hrobKonce(G, o.kl)?.on,
    L = k.o.map(v => ({
      ...v,
      ...(hori && v.ok.svicka ? { cs: 'Postát u svíčky', da: undefined } : {}),
      ok: sVeci(G, hori ? { ...v.ok, svicka: undefined } : v.ok, o.kl),
      no: v.no && sVeci(G, v.no, o.kl)
    })),
    misto = S.slz?.find(q => q.kl === o.kl);
  G.spust(
    {
      s: {
        id: 'sl_' + o.id + o.kn,
        kde: ['ulice'],
        ic: k.ic,
        t: k.tj && !(misto && domovNa(G.city, [misto.x, misto.z])) ? k.tj : k.t,
        o: L,
        plati: () => S.slk === o
      },
      k: {},
      probehla: () => void delete S.slk
    },
    'ulice',
    za,
    true
  );
}
export const nech = (G: Hra) => {
  if (S.sl?.vi) nechStat(S.sl, konecSl());
  delete S.sl;
  G.ui.hud();
};

// ——— někdo jde po mých ———
/** Kudy hráč venku prošel; s novým městem začíná znovu. */
let KUDY: P2[] = [],
  kde: object | null = null,
  ST: { q: Stin; L: Unit[]; t0: number; i: number; blizko: boolean } | null = null,
  /** kdo čekal u vchodu, když se hráč schoval */ POTOM: { q: Stin; mesto: string } | null = null,
  /** ke které hře to všechno patří */ hra: object | null = null;
export const stin = () => ST;
/** Čím je slyšet krok: ve sněhu křupe, jinak ne. */
const krokV = () => (snih() ? 'step_snow' : 'step_floor');
const pryc = (G: Hra, u: Unit) => {
  if (u.st === 'mrtvy') return;
  G.units = G.units.filter(o => o !== u);
  G.street = G.street.filter(o => o !== u);
  u.dispose();
};
export function zacniStin(G: Hra, id?: string): boolean {
  const n = KUDY.length;
  if (n < 34) return false;
  const q = id ? STINY.find(o => o.id === id)! : STINY[vaha(STINY.map(o => o.w))],
    P: P2[] = [];
  for (let i = n - 24; i >= 0 && P.length < (q.foe?.[1] || 1); i -= 3) {
    const p = KUDY[i];
    if (G.lvl.free(p[0], p[1]) && !G.sees({ x: p[0], z: p[1] }) && Math.hypot(p[0] - G.me.px, p[1] - G.me.pz) > 11) P.push(p);
  }
  if (!P.length) return false;
  const L = P.map((p, i) => {
    const u = G.foe(q.foe ? G.koho(q.foe[0] as any, 'stin' + S.t) : 'najemnik', `stin${S.t}:${i}`, p, G.street, 0, 'bloudi', P.length);
    if (!q.foe) ((u.pritel = true), (u.name = 'Někdo cizí'));
    return u;
  });
  ST = { q, L, t0: performance.now(), i: n - 24, blizko: false };
  S.stats.stin = S.t;
  zrusUc('stopa');
  const k = P[0],
    pan = clamp(strana(k[0] - G.me.px, k[1] - G.me.pz) / 14, -0.9, 0.9);
  for (let i = 0; i < 4; i++) setTimeout(() => ST?.q === q && audio.sfx(krokV(), { vol: 0.22 + i * 0.12, pan }), i * 620);
  setTimeout(() => {
    if (ST?.q !== q) return;
    audio.sfx(q.zvuk === 'step_snow' ? krokV() : (q.zvuk as any), { vol: 0.35, pan });
    G.ui.toast((!snih() && q.leto) || q.t, q.ic, -1);
  }, 1900);
  return true;
}
function tikStinu(G: Hra) {
  // jiná rozehraná hra o cizinci v patách neví
  if (hra !== S) ((hra = S), (KUDY = []), (ST = null), (POTOM = null));
  if (kde !== G.view) ((kde = G.view), (KUDY = []), (ST = null));
  if (G.floor) {
    // schoval se do domu: kdo ho sledoval, postál u dveří a šel
    if (ST) {
      POTOM = ST.L.some(u => u.st !== 'mrtvy') ? { q: ST.q, mesto: S.city } : null;
      for (const u of ST.L) if (!u.vis) pryc(G, u);
      ST = null;
      KUDY = [];
    }
    return;
  }
  const x = Math.round(G.me.px),
    z = Math.round(G.me.pz),
    p = KUDY[KUDY.length - 1];
  if (POTOM) {
    const o = POTOM;
    POTOM = null;
    if (o.mesto === S.city && G.mode === 'volno') {
      const T = G.view.trail;
      // kdo čekal u vchodu, ten sníh udupal; v prachu po něm zbude jen to, co je v hlášce
      for (let i = 0; i < 16 && snih(); i++)
        T.stamp(
          x + 0.5 + R.f(-1.6, 1.6),
          z + 0.5 + R.f(0.6, 2.6),
          R.f(0, 6.28),
          o.q.krok === 'smecka' ? 0.18 : 0.35,
          o.q.krok === 'smecka' ? 0.17 : 0.26,
          1
        );
      if (!o.q.foe) add(S.inv, mk('chleb', 1));
      setTimeout(() => G.ui.toast(o.q.po, o.q.ic, o.q.foe ? 0 : 1), 900);
    }
  }
  const l = p ? Math.hypot(p[0] - x, p[1] - z) : 1;
  if (l > 9) {
    KUDY = [[x, z]];
    if (ST) ST.i = 0;
  } else if (l >= 1) {
    // mezi dvěma pohledy ušel i několik metrů: doplní se dlaždice po cestě
    for (let i = 1, n = Math.round(l); i <= n; i++)
      KUDY.push(p ? [Math.round(p[0] + ((x - p[0]) * i) / n), Math.round(p[1] + ((z - p[1]) * i) / n)] : [x, z]);
    while (KUDY.length > 110) (KUDY.shift(), ST && ST.i > 0 && ST.i--);
  }
  if (ST) {
    const s = ST;
    s.L = s.L.filter(u => u.st !== 'mrtvy' && G.street.concat(G.units).includes(u));
    if (!s.L.length || G.mode === 'boj') return void (ST = null);
    const [u] = s.L,
      d = Math.hypot(u.x - G.me.px, u.z - G.me.pz),
      dele = (performance.now() - s.t0) / 1000;
    if (d > 46 || dele > 240) {
      for (const o of s.L) if (!o.vis) pryc(G, o);
      return void (ST = null);
    }
    if (!s.q.foe) {
      // plachý: drží se pár kroků zpátky; když hráč přijde k němu, promluví
      if (d < 3.6 && G.mode === 'volno' && !G.lock && !G.ui.cur) {
        const o = R.pick(PLACHY);
        ST = null;
        u.face(G.me.x, G.me.z);
        stat('stin2');
        G.spust({ s: { id: 'stin', kde: ['ulice'], ic: o.ic, t: o.t, o: o.o }, k: {} }, 'ulice', 60, true);
        return void setTimeout(() => pryc(G, u), 1500);
      }
      if (d < 7) return void ((u.path = []), u.face(G.me.x, G.me.z));
    }
    // jdou přesně po otiscích; zprvu si drží odstup, pak dojdou až k němu
    const drzi = s.q.foe ? (dele < 25 ? 9 : 0) : 6;
    while (s.i < KUDY.length - 1 && Math.hypot(KUDY[s.i][0] - u.x, KUDY[s.i][1] - u.z) < 3) s.i++;
    if (s.i < KUDY.length - drzi)
      s.L.forEach((o, j) => {
        if (o.lure || o.path.length > 1) return;
        const c = G.lvl.path([o.x, o.z], KUDY[Math.max(0, Math.min(KUDY.length - 1, s.i + 5 - j * 3))], { near: true, max: 4000 });
        if (!c) return;
        o.path = c;
        o.t = 14;
        // stačí hráči, ale když běží, ztratí ho
        o.spd = Math.max(o.spd, s.q.foe ? 3.4 : 2.9);
      });
    return;
  }
  if (KUDY.length < 40 || G.mode !== 'volno' || G.lock || G.ui.cur || G.scena || dayN() < 4 || zuri() || storm() > 0.4) return;
  const ceka2 = S.uc.some(u => u.id === 'stopa'),
    noc = hour() >= 17 || hour() < 7;
  // mimo zimu jde po hráči jen ten, kdo na něj opravdu čeká
  if (!ceka2 && (!snih() || jeDomov(G.c))) return;
  if (S.t - (S.stats.stin ?? -9999) < (ceka2 ? 6 : 40) * 60 || G.units.some(u => u.vis && u.foe && !u.pritel && u.st !== 'mrtvy')) return;
  if (R.ch(ceka2 ? 0.05 : noc ? 0.016 : 0.006)) zacniStin(G);
}
export const kolikDal = () => (S.sl ? mn(Math.max(1, Math.round((S.sl.L.length - S.sl.i) * 0.8)), 'krok', 'kroky', 'kroků') : '');
