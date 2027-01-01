// Pohlednice ve světě: odkud se fotilo, jak to tam vypadalo v létě za světla a jak to vypadá teď.
// Obě fotky jsou z téhož města a téhož místa, takže na sebe sedí do posledního okna. „Tehdy“ se nepeče do souboru: každá hra má města jinak
// postavená, a tak se kousek kolem dominanty na okamžik postaví znovu, čistý a zelený, a hned zase zmizí.
import * as THREE from 'three';
import type { Estate, Prop } from './estate';
import type { Engine, Lamp, Mood } from '../render/engine';
import type { Pohled } from '../data/pohlednice';
import { PROPS } from './props';
import { POMER, rozmer, vidi, type Zaber } from './pohmista';
import { CityView } from './cityview';
import { MOODS } from '../render/engine';
import { GB } from '../render/geo';
import { WU, wmat } from '../render/materials';
import { makeActor, type Body, type Head, type Look } from '../render/actors';
import { hash, rng, type Rng } from '../core/rng';
import { SEZ, nastavSezonu } from './sezona';
/** Letní odpoledne: skoro bez oparu, teplé slunce, plné barvy. */
const LETO: Mood = {
  ...MOODS.den,
  sun: 0xfff0cf,
  sunI: 6.1,
  sky: 0xb6d3ea,
  gnd: 0x8a7a5c,
  hemI: 3.1,
  haze: 0xe9e2cc,
  hazeA: 0.12,
  bg: 0xb9b28e,
  expo: 1.02,
  sat: 1.12,
  warm: 0.075,
  cold: 0,
  snow: 0,
  vig: 0.12,
  fog: 0,
  vol: 0.05,
  mraky: 0.1
};
const PANI: Body[] = ['zupan', 'svetr', 'zupan'],
  PAN: Body[] = ['natelnik', 'monterky', 'svetr', 'bunda'],
  BARVY = ['#c8452e', '#e0a23a', '#3f7fa8', '#5c9a4a', '#d9d2bd', '#b9567c', '#7a5aa0', '#e6d27a'],
  /** co na pohlednici nepatří */ PRYC =
    /vrak|sut|panel_lezi|jezek|bmp|drat_ostnaty|prekazky|barel|ruina|cedule_zareni|krater|hnizdo|pytle$|(^|_)mina(_|$)/;
/** Letní postava: světlé barvy, holé ruce, na hlavě nejvýš šátek. */
const letni = (r: Rng): Look => {
  const f = r.ch(0.5);
  return {
    kind: 'clovek',
    seed: r.int(1, 9999),
    female: f,
    body: r.pick(f ? PANI : PAN),
    head: r.pick((f ? ['nic', 'satek', 'nic'] : ['nic', 'nic', 'cepice']) as Head[]),
    face: 'oblicej',
    legs: 'boty',
    rukavice: false,
    tall: r.ch(0.22) ? 0.72 : r.f(0.94, 1.04),
    col: { body: r.pick(BARVY), head: r.pick(BARVY), legs: r.pick(['#4a5a72', '#6b5a44', '#8a7f68', '#39434c']) }
  };
};
type B3 = [number, number, number];
/** Fábory mezi dvěma stožárky: provázek a na něm trojúhelníky v barvách. */
function fabory(g: GB, a: B3, b: B3, pruh: number) {
  const d = Math.hypot(b[0] - a[0], b[2] - a[2]),
    n = Math.max(4, Math.round(d / 0.7)),
    P = (t: number): B3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * pruh, a[2] + (b[2] - a[2]) * t],
    sx = ((b[0] - a[0]) / d) * 0.27,
    sz = ((b[2] - a[2]) / d) * 0.27;
  for (let i = 0; i < n; i++) {
    const m = P((i + 0.5) / n);
    g.tube([P(i / n), P((i + 1) / n)], 0.012, '#403930');
    for (const o of [1, -1])
      g.tri([m[0] - sx * o, m[1], m[2] - sz * o], [m[0], m[1] - 0.62, m[2]], [m[0] + sx * o, m[1], m[2] + sz * o], BARVY[i % BARVY.length]);
  }
}
/** Lidé a fábory kolem dominanty, jako když je první den prázdnin. */
function slavnost(E: Estate, Z: Zaber, r: Rng, kolik: number): THREE.Group {
  const G = new THREE.Group(),
    g = new GB(r.int(1, 1e6)),
    volno = (x: number, z: number) => E.lvl.in(x, z) && E.lvl.free(x, z),
    S: B3[] = [];
  for (let i = 0; i < 40 && S.length < 4; i++) {
    const x = Math.round(Z.x + (S.length - 1.5) * Z.w * 0.2 + r.f(-2, 2)),
      z = Math.round(Z.z + Z.w * r.f(0.12, 0.26));
    if (volno(x, z) && !S.some(q => Math.abs(q[0] - x) < 3)) S.push([x + 0.5, 3.7, z + 0.5]);
  }
  S.sort((a, b) => a[0] - b[0]);
  for (const s of S) g.tube([[s[0], 0, s[2]], s], 0.05, '#b8b29e');
  for (let i = 0; i + 1 < S.length; i++) fabory(g, S[i], S[i + 1], 0.75);
  if (S.length) {
    const m = new THREE.Mesh(g.build(), wmat({ grunge: 0.2, double: true }));
    m.castShadow = true;
    G.add(m);
  }
  for (let i = 0, n = 0; i < 90 && n < kolik; i++) {
    const x = Math.round(Z.x + r.f(-0.42, 0.42) * Z.w),
      z = Math.round(Z.z + r.f(0.02, 0.34) * Z.w),
      k = r.pick([1, 1, 1, 2, 2, 2, 2, 3, 3]);
    if (!volno(x, z)) continue;
    for (let j = 0; j < k && n < kolik; j++, n++) {
      const a = makeActor(letni(r), { detail: 1 }),
        px = x + 0.5 + (j ? r.f(-0.9, 0.9) : 0),
        pz = z + 0.5 + (j ? r.f(-0.9, 0.9) : 0);
      a.root.position.set(px, 0, pz);
      a.root.rotation.y = k > 1 ? Math.atan2(x + 0.5 - px || 0.01, z + 0.5 - pz || 0.01) + r.f(-0.4, 0.4) : r.f(-1.2, 1.2);
      a.play(k > 1 ? (j % 2 ? 'talk' : 'idle') : r.ch(0.6) ? 'walk' : 'idle');
      for (let t = 0; t < 12; t++) a.update(0.05 + r() * 0.06);
      G.add(a.root);
    }
  }
  return G;
}
const mix = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();
/** Jeden snímek jiným záběrem. Engine pak stojí, jak stál, a protože vše proběhne v jednom kroku, na obrazovce se nic nemihne. */
function snimek(e: Engine, Z: Zaber, W: number, H: number, o: { mood?: Mood; lamps?: Lamp[] } = {}): HTMLCanvasElement {
  const q = e as any,
    pred = {
      target: e.target.clone(),
      goal: e.goal.clone(),
      offset: e.offset.clone(),
      ppm: e.ppm,
      ppmGoal: e.ppmGoal,
      lamps: e.lamps,
      fade: e.fade.value,
      flash: e.flash,
      shake: e.shake,
      focus: e.focus,
      mood: e.mood,
      oko: e.oko,
      zOci: e.zOci,
      reziser: e.reziser,
      sikmo: e.sikmo,
      film: e.film,
      mT: q.mT
    },
    // co se vejde na plátno a má poměr stran pohlednice
    sirka = Math.min(e.w, e.h * POMER);
  e.snap(Z.x, Z.y, Z.z);
  e.sikmo = true;
  e.offset.set(0, 0);
  e.ppm = e.ppmGoal = sirka / Z.w;
  e.fade.value = e.flash = e.shake = e.focus = 0;
  // fotí se shora a svým záběrem, i kdyby se hráč zrovna díval z očí nebo jel krajinou
  e.oko = e.reziser = e.film = null;
  e.zOci = false;
  if (o.lamps) e.lamps = o.lamps;
  if (o.mood) {
    e.mood = o.mood;
    q.mT = 1;
  }
  e.frame(0, true);
  const k = document.createElement('canvas'),
    x = k.getContext('2d', { willReadFrequently: true })!,
    c = e.r.domElement,
    m = c.width / e.w,
    sw = sirka * m,
    sh = (sirka / POMER) * m;
  k.width = W;
  k.height = H;
  x.imageSmoothingQuality = 'high';
  x.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, 0, 0, W, H);
  e.target.copy(pred.target);
  e.goal.copy(pred.goal);
  e.offset.copy(pred.offset);
  e.fade.value = pred.fade;
  Object.assign(e, {
    ppm: pred.ppm,
    ppmGoal: pred.ppmGoal,
    lamps: pred.lamps,
    flash: pred.flash,
    shake: pred.shake,
    focus: pred.focus,
    mood: pred.mood,
    oko: pred.oko,
    zOci: pred.zOci,
    reziser: pred.reziser,
    sikmo: pred.sikmo,
    film: pred.film
  });
  q.mT = pred.mT;
  return k;
}
/** Z města zůstane jen to, co je v záběru, ať stavění netrvá. */
function orez(E: Estate, Z: Zaber) {
  E.blds = E.blds.filter(b => {
    const q = rozmer(b);
    return vidi(Z, b.x, b.z, q.w, q.d, q.h, 9);
  });
  E.props = E.props.filter((q: Prop) => vidi(Z, q.x - 2, q.z - 2, 4, 4, PROPS[q.k]?.h || 2, 5));
  E.curbs = E.curbs.filter(([x, z, l]) => vidi(Z, x - l / 2, z - l / 2, l, l, 0.2, 2));
}
/** Společné hodnoty shaderů: patří městu, ve kterém hráč zrovna stojí, a každá postavená kulisa si je přepíše svými. */
const spolecne = (e: Engine) => ({
  snow: WU.uSnow.value,
  mask: WU.uMask.value,
  info: WU.uMaskInfo.value.clone(),
  trail: WU.uTrail.value,
  stopy: e.trail,
  sez: { ...SEZ }
});
function nastavSpolecne(e: Engine, U: ReturnType<typeof spolecne>) {
  WU.uSnow.value = U.snow;
  WU.uMask.value = U.mask;
  WU.uMaskInfo.value.copy(U.info);
  WU.uTrail.value = U.trail;
  e.trail = U.stopy;
  nastavSezonu(U.sez);
}
/**
 * Postaví kulisu vedle světa, ve kterém hráč zrovna je, vyfotí ji a zase uklidí. Letní zem a vodu karta v zimě nezná:
 * kulisa proto počká schovaná, než se připraví, a hra zatím běží. Samotná fotka už proběhne v jednom kroku.
 */
async function stranou(e: Engine, E: Estate, Z: Zaber, W: number, H: number, mood: Mood, lamps: Lamp[], navic?: THREE.Object3D) {
  const doma = spolecne(e),
    byli = new Set(e.scene.children),
    c = new CityView(e, E);
  c.revealAll();
  if (navic) e.scene.add(navic);
  const jeji = spolecne(e),
    kulisa = e.scene.children.filter(o => !byli.has(o));
  for (const o of kulisa) o.visible = false;
  nastavSpolecne(e, doma);
  await new Promise(r => setTimeout(r, 24));
  await e.nachystej(kulisa);
  // mezitím se mohlo změnit cokoliv, i město
  const ted = spolecne(e),
    skryte: THREE.Object3D[] = [];
  for (const o of e.scene.children)
    if (o.visible && !(o as any).isLight && o !== e.snow && !o.children.some(c => (c as any).isLight)) {
      o.visible = false;
      skryte.push(o);
    }
  for (const o of kulisa) {
    if (!o.parent) e.scene.add(o);
    o.visible = true;
  }
  nastavSpolecne(e, jeji);
  const k = snimek(e, Z, W, H, { mood, lamps });
  if (navic) {
    navic.removeFromParent();
    navic.traverse((o: any) => o.geometry?.dispose());
  }
  c.dispose();
  for (const o of skryte) o.visible = true;
  nastavSpolecne(e, ted);
  return k;
}
/** Jak to tam vypadalo. E je město v létě; domy v něm fotograf opraví a uklidí. */
export async function fotoTehdy(e: Engine, E: Estate, Z: Zaber, p: Pohled, W: number, H: number, lidi = 13): Promise<HTMLCanvasElement> {
  orez(E, Z);
  E.props = E.props.filter(q => !PRYC.test(q.k));
  E.biome = { ...E.biome, snow: 0, grass: mix(E.biome.grass, '#5f7a32', 0.45), grass2: mix(E.biome.grass2, '#8a9444', 0.45) };
  E.kratery = undefined;
  // domy jsou celé a mají všechna okna
  for (const b of E.blds) {
    b.ruin = 0;
    b.top = undefined;
  }
  for (const q of E.props) if (/^(chladici_vez|dum_stary|tramvaj|hraz)$/.test(q.k)) q.txt = 'cele';
  return zeleza(await stranou(e, E, Z, W, H, LETO, [], slavnost(E, Z, rng(hash('pohled' + p.id)), lidi)), p);
}
/** Totéž místo dnes, když tam hráč zrovna není: večer, a kde se svítí, tam i s lampami. */
export function fotoZnovu(e: Engine, E: Estate, Z: Zaber, W: number, H: number, sviti: boolean): Promise<HTMLCanvasElement> {
  orez(E, Z);
  return stranou(e, E, Z, W, H, MOODS.soumrak, sviti ? E.lamps.filter(l => vidi(Z, l.x, l.z, 0, 0, l.y, 14)) : []);
}
/** Jak to tam vypadá teď, se vším, co se tam zrovna děje. */
export const fotoTed = (e: Engine, Z: Zaber, W: number, H: number) => snimek(e, Z, W, H);
/** Barvy starého filmu: stíny do modra, světla do žluta, zrno. Čím starší, tím vybledlejší. */
function zeleza(k: HTMLCanvasElement, p: Pohled): HTMLCanvasElement {
  const W = k.width,
    H = k.height,
    x = k.getContext('2d')!,
    r = rng(hash('film' + p.id)),
    D = x.getImageData(0, 0, W, H),
    d = D.data,
    st = Math.min(1, Math.max(0, (1984 - p.rok) / 26)),
    zvedni = 14 + 20 * st,
    syt = 1.06 - 0.3 * st;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2],
      z = (r() + r() - 1) * (4 + 4 * st);
    d[i] = zvedni + ((l + (d[i] - l) * syt) / 255) ** 0.94 * (247 - zvedni) + (l / 255) * 7 + z;
    d[i + 1] = zvedni * 0.96 + ((l + (d[i + 1] - l) * syt) / 255) ** 0.95 * (241 - zvedni) + (l / 255) * 3 + z;
    d[i + 2] = zvedni * 1.12 + ((l + (d[i + 2] - l) * syt * 0.94) / 255) * (222 - zvedni) + z * 0.9;
  }
  x.putImageData(D, 0, 0);
  const s = x.createLinearGradient(0, 0, W * 0.5, H * 0.7);
  s.addColorStop(0, `rgba(255,236,190,${0.1 + 0.1 * st})`);
  s.addColorStop(1, 'rgba(255,236,190,0)');
  x.fillStyle = s;
  x.fillRect(0, 0, W, H);
  return k;
}
