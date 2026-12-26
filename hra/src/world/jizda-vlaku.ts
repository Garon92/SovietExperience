// Vlak zvenku, když je hráč uvnitř: lokomotiva, podvozky, kouř a krajina, která kolem ubíhá. Vlak stojí na místě a hýbe se zem.
import * as THREE from 'three';
import { GB } from '../render/geo';
import { clamp, hash, rng } from '../core/rng';
import { AUTA3D, DEF_AUTA } from './auta3d';
import { MUSTEK, VAG, VAG_D, VAG_L, zacatek } from '../data/vagony';
import { VLAK_X, VLAK_Z } from './souprava';
import { barvaV, rychlU, stupen, vzhled } from '../data/tuning';
import { frezaKolo, kdeDyza, kdeFreza, lakVozu, vzor } from './vlak-vybava';
import { zar } from './dominanty';
import { hx } from './props-street';
import { krajina, kolejnice, sloupy, vesnice, Krajina } from './krajina';
import { nastavSezonu, sezona, SEZ } from './sezona';
import { DRUHY } from './obzor';
import { kus, uklid, zareTex } from './pohled-ramy';
import { addProp } from './props';
import { Kour } from './kour';
import type { PropKind } from './props';
import type { Lamp } from '../render/engine';

type Dej = (kind: PropKind, dx: number, dz: number, ry?: number, o?: object) => void;
/** Co se z vlaku mihne za okny: kousky cizích životů kolem trati. */
const VYJEVY: { kde?: string[]; f: (d: Dej, r: ReturnType<typeof rng>) => void }[] = [
  { kde: ['pole', 'step', 'les', 'brizy', 'tajga', 'hory'], f: (d, r) => [0, 4.6, 8.8].forEach((x, i) => (i < 2 || r.ch(0.6)) && d('stoh', x, r.f(-2.5, 1), r.f(0, 6))) }, // prettier-ignore
  { f: (d, r) => (d('vrak', 0, 0, r.f(-0.5, 0.5)), d('vrak', 6.5, r.f(-1.5, 1), r.f(2.6, 3.6)), d('pneu', 3, 1.6)) }, // prettier-ignore
  { kde: ['pole', 'les', 'brizy', 'tajga', 'step'], f: d => (d('traktor', 0, 0, 0.5), d('plot_latkovy', 5, 1), d('plot_latkovy', 8.1, 1.2, 0.08), d('strasak', 6, -3, 0.4)) }, // prettier-ignore
  { kde: ['pole', 'les', 'brizy', 'tajga', 'hory', 'tundra', 'step'], f: (d, r) => { for (let i = 0; i < 5; i++) d('hrob', i * 1.9, r.f(-0.4, 0.4) - (i % 2) * 2.6, r.f(-0.12, 0.12)); d('plot_latkovy', 0, 2.2); d('plot_latkovy', 3.2, 2.2); } }, // prettier-ignore
  { f: d => (d('stan_voj', 0, 0, 0.2), d('ohniste', 4.6, 2, 0, { on: true }), d('barel', 5.8, 0.6), d('barel', 6.6, 0.9)) }, // prettier-ignore
  { kde: ['pole', 'step', 'les', 'brizy', 'poust'], f: d => (d('studna', 0, 0), d('plot_proutek', 3.4, 1.4), d('plot_proutek', 6.5, 1.6, 0.1)) }, // prettier-ignore
  { f: (d, r) => (d('zavora', 0, 3), d('vrak', -6, 1, 1.5 + r.f(-0.2, 0.2))) }, // prettier-ignore
  { f: d => [0, 3.05, 6.1, 9.15].forEach((x, i) => i !== 2 && d('plot', x, 0, i === 3 ? 0.14 : 0)) } // prettier-ignore
];
type SceF = (d: Dej, po: boolean) => void;
/** Zastávka, kolem které vlak jede nebo u ní stojí: za kolejemi to nejvýraznější, vpředu jen nízké věci. */
const SCENY: Record<string, SceF> = {
  z_voda: (d, po) => {
    d('vodojem', 2, -9, 0, { on: po });
    d('jerab_vodni', -6, -4.4, 0, { broken: !po });
    d('hromada_uhli', 10, -8);
    d('uhelny_vozik', 14, -7);
    d('lampa_ulice', 7, -6, 0, { on: po });
  },
  z_most: (d, po) => {
    d('most_trat', 34, 0, 0, { on: po, broken: !po });
    d('boudicka_straz', 14, -6.5, 0, { on: true });
    d('prekazky', 10, -6);
    d('navestidlo', 16.5, -4.6, 0, { on: po, broken: !po });
    d('lampa_ulice', 4, -6, 0, { on: po });
  },
  z_domek: (d, po) => {
    d('maringotka', 6, -10, 0, { on: true });
    d('navestidlo', -4, -4.8, 0, { on: po, broken: !po });
    d('studna', 13, -9);
    d('plot_latkovy', 2, -6.6);
    d('plot_latkovy', 5.1, -6.6);
    d('plot_latkovy', 8.2, -6.6);
    d('lampa_ulice', 11, -6.4, 0, { on: po });
  },
  z_vlecka: (d, po) => {
    d('rampa_trat', 8, -5, 0, { on: po, broken: !po });
    d('kontejner', -5, -7);
    d('bedna', 19, -6);
    d('sudy_nafty', 21, -7);
    d('lampa_ulice', -1, -7.6, 0, { on: po });
  },
  z_vrak: (d, po) => {
    d('vagon_lezi', 2, -9, 0.2);
    d('vagon_cisterna', 20, -11, -0.25, { broken: true });
    if (!po) d('vagon_osobni', -16, -8, 0.05, { broken: true });
    d('ohniste', 11, -6, 0, { on: true });
    for (let i = 0; i < 5; i++) d('hrob', 27 + i * 2, -9 - (i % 2) * 2);
  },
  z_prejezd: (d, po) => {
    d('zavora', 6, -4.6, 0, { on: po, broken: !po });
    d('boudicka_straz', 11, -6.4, 0, { on: true });
    d('kriz_prejezd', 1, -4.4, 0, { on: true });
    d('vrak', 5, -12, 1.5);
    if (!po) d('prekazky', 5, -8);
    d('barel', 14, -7, 0, { on: true });
  },
  z_tabor: (d, po) => {
    d(po ? 'maringotka' : 'stan_voj', 0, -10, 0.1, { on: true });
    d('stan', 9, -11, 0, { on: true });
    d('ohniste', 5, -6.4, 0, { on: true });
    d('lavicka', 8, -6.2);
    d('stan_voj', 17, -9, -0.2, { on: po });
    d('lampa_ulice', 12, -6.2, 0, { on: po });
  }
};
/** Kolik metrů pod podlahou je zem. */
export const ZEM = -1.3;
const KUS = 48,
  STRED = VLAK_Z + VAG_D / 2,
  PRED = VLAK_Z + VAG_D;
/** Jak rychle krajina ubíhá, v metrech za vteřinu. */
export const RYCHLOST = 15;
export interface VlakO {
  t: string;
  st: number;
  up: string[];
  nak: number;
  vag: string[];
  kraj: string;
  obd: number;
  seed: number;
  q: number;
}
interface Dil {
  k: number;
  g: THREE.Group;
  vlastni: THREE.BufferGeometry[];
  ves?: ReturnType<typeof vesnice>;
}
const BILA = new THREE.Color(0xf2f6fa),
  PRACH = new THREE.Color(0xb59a74),
  M4 = new THREE.Matrix4(),
  V3S = new THREE.Vector3();
export class VlakVen {
  root = new THREE.Group();
  /** kolik metrů vlak ujel a jak rychle teď jede */ s = 0;
  v = 0;
  /** kde má zastavit, v metrech trati */ cil: number | null = null;
  /** kde (v metrech trati) leží nástupiště; bez udání žádné není */ peron: { g: THREE.Group; s: number } | null = null;
  private L = new Map<number, Dil>();
  private predlohy = new Map<string, THREE.BufferGeometry>();
  private koleje: THREE.Mesh;
  private draty: THREE.Object3D;
  private kour: Kour;
  private zar: THREE.Sprite[] = [];
  /** jiskry z komína: jen za tmy a jen tam, kde se topí uhlím */ private jiskry: { s: THREE.Sprite; t: number; v: number; h: number }[] = [];
  /** kolo sněhové frézy a sníh, který hází stranou */ private freza: {
    m: THREE.Mesh;
    k: number;
    w: number;
    sn: { s: THREE.Sprite; t: number; v: number }[];
  } | null = null;
  /** plamen za turbínou a pára z topení mezi vozy */ private dyza: THREE.Sprite | null = null;
  private para: { s: THREE.Sprite; t: number; x: number }[] = [];
  /** vločky, které se za jízdy míhají kolem, a prach zvířený koly */ private vitr!: THREE.InstancedMesh;
  private vl: { x: number; y: number; z: number; v: number }[] = [];
  private prach: { s: THREE.Sprite; t: number; x: number; z: number }[] = [];
  private pas: THREE.Group;
  private x0: number;
  private x1: number;
  /** kusy s menším číslem než tohle už patří jinému kraji */ private hranice = -Infinity;
  private kraj2 = '';
  lampy: Lamp[] = [];
  constructor(private o: VlakO) {
    nastavSezonu(sezona(o.kraj, o.obd));
    const konec = VLAK_X + zacatek(o.vag.length) - MUSTEK,
      D = DEF_AUTA[o.t];
    this.x0 = VLAK_X - 78;
    this.x1 = konec + 58;
    this.root.position.y = ZEM;
    // ——— lokomotiva jede doleva nahoru, komínem napřed ———
    const g = new GB(hash(o.t) & 255);
    g.r = rng(hash(o.t) & 1023);
    AUTA3D[o.t](g, g.r, { st: o.st, up: [...o.up, '*toci'], nak: o.nak, on: true, bezKoleji: true } as any);
    const lok = kus(g, { snih: SEZ.snih * 0.55, pevne: true });
    lok.rotation.y = Math.PI;
    lok.position.set(VLAK_X - 1.1 - D.w / 2, 0, STRED);
    this.root.add(lok, this.podvozky(konec));
    this.stroje(lok);
    // ——— trať pod vlakem a dráty podél ní ———
    this.koleje = kolejnice(this.x0 - 4, this.x1 + 4, 0);
    this.koleje.position.z = STRED;
    this.root.add(this.koleje);
    this.draty = new THREE.Group().add(sloupy(() => -0.7, this.x0 - 168, this.x1 + 40, -7.4, 42, undefined, true) as unknown as THREE.Object3D);
    this.draty.position.z = STRED;
    this.root.add(this.draty);
    // ——— světlo z oken na sněhu ———
    this.pas = new THREE.Group();
    this.root.add(this.pas);
    o.vag.forEach((v, i) => {
      for (const q of VAG[v]?.okna || []) {
        const m = new THREE.Mesh(
          new THREE.PlaneGeometry(2.6, 4.2).rotateX(-Math.PI / 2),
          new THREE.MeshBasicMaterial({
            map: zareTex(),
            color: 0xffb060,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0
          })
        );
        m.position.set(VLAK_X + zacatek(i) + q + 0.5, 0.12, VLAK_Z - 2.6);
        m.renderOrder = 3;
        this.pas.add(m);
      }
    });
    // ——— světlomet a záře u komína: čím lepší světla, tím dál je vidět ———
    const cx = VLAK_X - 1.1 - D.w,
      sv = stupen(o.up, 'svetla');
    for (const [x, y, k, c] of [
      [cx - 0.4, 2.4, 5 + sv, 0xffe9c4],
      [cx - 9 - sv * 2.5, 0.4, 15 + sv * 6, sv > 1 ? 0xfff0d2 : 0xffe0b0]
    ]) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: zareTex(), color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })
      );
      s.position.set(x, y, STRED);
      s.scale.set(k, k * (k > 9 ? 0.45 : 1), 1);
      this.zar.push(s);
      this.root.add(s);
    }
    this.lampy = [{ x: cx - 6, y: 1.6 + ZEM, z: STRED, color: 0xffe2b0, int: 0, dist: 15 + sv * 5, flicker: 0.02, prio: 40, quiet: true }];
    this.kour = new Kour(this.o.t === 'parni', 1.7);
    this.root.add(this.kour.root);
    this.napln();
    this.vichr();
  }
  /** Vločky v proudu vzduchu a zvířený sníh nebo prach u kol. */
  private vichr() {
    const N = Math.round(90 + 110 * Math.min(1, this.o.q)),
      r = rng(this.o.seed + 5);
    this.vitr = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 0.035),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }),
      N
    );
    this.vitr.frustumCulled = false;
    this.vitr.renderOrder = 46;
    for (let i = 0; i < N; i++) {
      // před vlakem i za ním, nikdy skrz vagony
      const pred = r.ch(0.5);
      this.vl.push({ x: r.f(this.x0 + 40, this.x1), y: r.f(0.3, 6.5), z: pred ? r.f(3.2, 13) : -r.f(3.2, 22), v: r.f(0.8, 1.35) });
    }
    this.root.add(this.vitr);
    const konec = this.x1 - 58;
    for (let i = 0; i < 26; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), transparent: true, depthWrite: false, opacity: 0 }));
      s.renderOrder = 44;
      this.prach.push({ s, t: i / 26, x: i < 9 ? konec + r.f(-1, 3) : r.f(VLAK_X - 10, konec), z: r.ch(0.7) ? r.f(2, 3.2) : -r.f(2, 3) });
      this.root.add(s);
    }
    if (this.o.t === 'parni')
      for (let i = 0; i < 22; i++) {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: zareTex(),
            color: 0xff8a30,
            transparent: true,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
            opacity: 0
          })
        );
        s.renderOrder = 47;
        this.jiskry.push({ s, t: r.f(0, 1), v: r.f(0.7, 1.4), h: r.f(0.5, 1.5) });
        this.root.add(s);
      }
  }
  /** Komín: kolik metrů od začátku lokomotivy a jak vysoko. */
  private komin(): [number, number, number] {
    return (
      ({ parni: [2.4, 4.7, 0xb9b6b2], vlak: [4.4, 4.3, 0x5c5c60], obrneny: [5.2, 4.5, 0x5c5c60] } as Record<string, [number, number, number]>)[
        this.o.t
      ] || [1.4, 3, 0x6c6c70]
    );
  }
  /** Spodky vagonů: rám, pruh v barvě vozu, podvozky s koly a měchy mezi vozy. */
  private podvozky(konec: number) {
    const g = new GB(7),
      r = rng(7),
      Y0 = -ZEM,
      ocel = '#2a2826',
      U = this.o.up,
      odp = stupen(U, 'odpr'),
      osv = stupen(U, 'osv'),
      vz = vzhled(U, 'v'),
      box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, j = 0.05) => g.at(x, y, z, g => g.box(w, h, d, c, { j }));
    // hlavní nosník pod celým vlakem
    box((VLAK_X + konec) / 2, Y0 - 0.42, STRED, konec - VLAK_X, 0.26, 1.4, '#1c1a18');
    this.o.vag.forEach((v, i) => {
      const x = VLAK_X + zacatek(i),
        c = x + VAG_L / 2,
        [sk0, pr0] = VAG[v]?.b || ['#4a5a3c', '#8a7a3c'],
        skrin = lakVozu(U, sk0, i),
        pruh = barvaV(U, 'p') ?? pr0;
      // bok vozu, jak je vidět zepředu pod podlahou
      box(c, Y0 - 0.16, PRED + 0.05, VAG_L + 0.1, 0.4, 0.1, skrin);
      for (let q = 0; q < VAG_L; q++) box(x + q + 0.5, Y0 - 0.16, PRED + 0.11, 0.05, 0.4, 0.03, skrin, 0.12);
      if (vz) g.at(0, 0, 0, g => vzor(g, vz, x, x + VAG_L, Y0 - 0.36, Y0 - 0.055, PRED + 0.13, pruh, skrin));
      box(c, Y0 - 0.02, PRED + 0.115, VAG_L + 0.1, 0.07, 0.03, pruh, 0.03);
      if (osv > 1)
        for (let q = 0; q <= 14; q++) {
          // girlanda pod prahem vozu
          const X = x + 0.3 + (q / 14) * (VAG_L - 0.6),
            Y = Y0 - 0.44 - 0.14 * Math.sin(((q % 7) / 7) * Math.PI),
            [k, e] = zar(['#ffb95e', '#ffd890', '#ff9a4a'][q % 3], 1.7);
          g.at(X, Y, PRED + 0.16, g => g.box(0.075, 0.1, 0.075, hx(k), { j: 0, e }));
        }
      if (osv > 2) {
        const [k, e] = zar('#ffd49a', 0.95);
        g.at(c, Y0 - 0.39, PRED + 0.14, g => g.box(VAG_L - 0.2, 0.045, 0.03, hx(k), { j: 0, e }));
      }
      box(c, Y0 - 0.4, PRED - 0.06, VAG_L - 0.2, 0.12, 0.16, ocel);
      box(x - 0.02, Y0 - 0.2, STRED, 0.12, 0.44, VAG_D + 0.1, skrin);
      box(x + VAG_L + 0.02, Y0 - 0.2, STRED, 0.12, 0.44, VAG_D + 0.1, skrin);
      // bedny s nářadím, baterie a nádrž pod podlahou
      box(c - 1.1, Y0 - 0.72, PRED - 0.35, 1.5, 0.5, 0.6, r.pick(['#33302b', '#3a352c', '#2f3432']));
      box(c - 1.1, Y0 - 0.72, PRED - 0.04, 0.08, 0.4, 0.03, '#5a564c');
      g.at(c + 1, Y0 - 0.72, PRED - 0.4, g => g.rz(Math.PI / 2).cyl(0.26, 0.26, 1.5, '#3a3833', { seg: 10 }));
      for (const s of [-1, 1]) {
        const p = c + s * (VAG_L / 2 - 2.1);
        // rám podvozku, pružiny a ložiska
        box(p, Y0 - 0.66, PRED - 0.12, 2.9, 0.16, 0.14, '#26231f');
        for (const q of [-0.95, 0.95]) {
          g.at(p + q, Y0 - 0.83, PRED - 0.28, g => g.rx(Math.PI / 2).cyl(0.45, 0.45, 0.16, '#3b3632', { seg: 16, j: 0.03 }));
          if (odp > 1) g.at(p + q, Y0 - 0.83, PRED - 0.2, g => g.rx(Math.PI / 2).cyl(0.44, 0.44, 0.045, '#eee7d4', { seg: 18, j: 0.03 }));
          g.at(p + q, Y0 - 0.83, PRED - 0.185, g => g.rx(Math.PI / 2).cyl(0.36, 0.36, 0.05, '#57504a', { seg: 16, j: 0.03 }));
          box(p + q, Y0 - 0.8, PRED - 0.08, 0.26, 0.26, 0.14, '#4a443c');
        }
        for (const q of [-0.24, 0, 0.24])
          g.at(p + q, Y0 - 0.76, PRED - 0.1, g => g.cyl(odp ? 0.09 : 0.07, odp ? 0.09 : 0.07, 0.32, odp ? '#e0b23c' : '#5c554b', { seg: 7 }));
        if (odp > 1)
          for (const q of [-0.5, 0.5])
            for (let j = 0; j < 3; j++) g.at(p + q, Y0 - 0.62 - j * 0.09, PRED - 0.08, g => g.cyl(0.13, 0.13, 0.07, '#23211f', { seg: 9 }));
      }
      if (odp > 2) {
        // zakrytý spodek mezi podvozky
        box(c, Y0 - 0.66, PRED + 0.02, VAG_L - 6.9, 0.62, 0.06, skrin, 0.06);
        box(c, Y0 - 0.95, PRED + 0.03, VAG_L - 7, 0.05, 0.07, pruh, 0.02);
      }
      // měch a spřáhlo k dalšímu vozu; první můstek má schůdky
      if (i) {
        for (let q = 0; q < 7; q++) box(x - MUSTEK + 0.17 + q * 0.28, Y0 - 0.12, PRED - 0.02, 0.16, 0.36, 0.1, q % 2 ? '#1f1d1b' : '#2b2826');
        box(x - 1, Y0 - 0.55, PRED - 0.7, 2.2, 0.14, 0.3, '#201e1b');
      } else {
        box(x - 1, Y0 - 0.14, PRED + 0.05, MUSTEK, 0.3, 0.1, skrin);
        for (const [q, d] of [
          [0.42, 0.2],
          [0.78, 0.42]
        ])
          box(x - 1, Y0 - q, PRED + d, 1.5, 0.06, 0.34, '#57504a');
        for (const s of [-0.78, 0.78]) box(x - 1 + s, Y0 - 0.45, PRED + 0.3, 0.06, 0.9, 0.5, '#33302b');
      }
    });
    // nárazníky a koncová světla
    for (const s of [-1, 1]) {
      g.at(konec + 0.3, Y0 - 0.35, STRED + s * 1.1, g => g.rz(Math.PI / 2).cyl(0.1, 0.1, 0.6, '#3a3630', { seg: 8 }));
      g.at(konec + 0.62, Y0 - 0.35, STRED + s * 1.1, g => g.rz(Math.PI / 2).cyl(0.24, 0.24, 0.07, '#4c463d', { seg: 12 }));
      g.at(konec + 0.14, Y0 + 0.02, STRED + s * 1.6, g => g.box(0.12, 0.2, 0.2, '#ff4a2a', { e: 2.2 }));
    }
    return kus(g, { snih: SEZ.snih * 0.3 });
  }
  /** Co se na vylepšeném vlaku za jízdy hýbe: kolo frézy, plamen za turbínou a pára z topení. */
  private stroje(lok: THREE.Object3D) {
    const { t, up, vag } = this.o,
      zare = (color: number, add = true) => {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: zareTex(),
            color,
            transparent: true,
            blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
            depthWrite: false,
            opacity: 0
          })
        );
        s.renderOrder = 46;
        this.root.add(s);
        return s;
      },
      F = stupen(up, 'pluh') > 2 && kdeFreza(t),
      Z = stupen(up, 'stroj') > 2 && kdeDyza(t);
    if (F) {
      const g = new GB(5);
      frezaKolo(g, 0, 0, barvaV(up, 'p') ?? '#d8b04a');
      const m = kus(g, {}) as unknown as THREE.Mesh;
      m.scale.setScalar(F[2]);
      m.position.set(F[0], F[1], 0);
      lok.add(m);
      this.freza = {
        m,
        k: F[2],
        w: 0,
        sn: Array.from({ length: 30 }, (_, i) => ({ s: zare(0xffffff, false), t: i / 30, v: 0.75 + ((i * 7) % 11) / 22 }))
      };
    }
    if (Z) {
      this.dyza = zare(0xff8a3a);
      this.dyza.position.set(lok.position.x - Z[0] + 0.4, Z[1], STRED);
      this.dyza.userData.k = Z[2];
    }
    if (stupen(up, 'kamna') > 1)
      vag.forEach((_, i) => {
        for (let q = 0; q < 4; q++) this.para.push({ s: zare(0xffffff, false), t: q / 4 + i * 0.13, x: VLAK_X + zacatek(i) - 1 });
      });
  }
  /** Stojí v tomhle kusu krajiny odstavené vagony? */
  private vyhybna(k: number) {
    return k !== 0 && (hash(this.o.seed + 'vyh' + k) >>> 0) % 9 === 4;
  }
  /** Kus krajiny číslo k: leží na trati od k·48 metrů. */
  private dil(k: number): Dil {
    const o = this.o,
      x0 = k * KUS,
      kraj = k < this.hranice ? this.kraj2 : o.kraj,
      r = rng(hash(o.seed + 'dil' + k)),
      g = new THREE.Group(),
      hrana = this.hranice > -Infinity ? [this.hranice * KUS] : [],
      peron = this.peron;
    if (kraj !== o.kraj) nastavSezonu(sezona(kraj, o.obd));
    const K: Krajina = krajina({
      kraj,
      seed: o.seed,
      kus: k,
      x0,
      x1: x0 + KUS,
      obe: true,
      hloubka: 66,
      cesta: 'kolej',
      nasep: 0.7,
      q: Math.min(1, o.q),
      hust: 3,
      predloha: this.predlohy,
      // na hranici krajů a u nástupiště je rovina, ať na sebe kusy navazují
      volno: x =>
        Math.max(
          ...hrana.map(h => clamp(1.6 - Math.abs(x - h) / 14, 0, 1)),
          peron ? clamp(2 - Math.abs(x + peron.s) / 60, 0, 1) : 0,
          // odstavená souprava stojí na rovině, i sousední kusy s ní počítají
          ...[k - 1, k, k + 1].map(i => (this.vyhybna(i) ? clamp(2.1 - Math.abs(x - (i + 0.5) * KUS) / 20, 0, 1) : 0))
        ),
      // zepředu nic vysokého, zakrylo by to vlak
      holo: (_x, z) => (z > 0 ? z < 25 : z > -10)
    });
    g.add(K.g);
    let ves: Dil['ves'];
    const uPeronu = peron && Math.abs(x0 + KUS / 2 + peron.s) < 90;
    const odstavne = !uPeronu && this.vyhybna(k);
    if (uPeronu || (!odstavne && r.ch(0.17))) {
      ves = vesnice(
        K.Y,
        kraj,
        x0 + KUS / 2,
        -r.f(22, 30),
        uPeronu ? 4 : r.int(2, 4),
        uPeronu ? 3 : r.int(0, 2),
        (hash(o.seed + 'ves' + k) & 1023) + 1
      );
      g.add(ves.g);
    }
    const p = new GB(hash(o.seed + 'veci' + k) & 1023);
    let je = false;
    for (let i = 0; i < 2; i++)
      if (r.ch(0.4)) {
        const x = x0 + r.f(4, KUS - 4),
          z = r.ch(0.6) ? r.f(7, 13) : -r.f(9, 13);
        p.at(x, K.Y(x, z) - 0.1, z, g => addProp(g, r.pick(['barel', 'ker', 'sut_velka', 'kontejner', 'pneu']) as PropKind, 3 + i, {}), r.f(0, 6));
        je = true;
      }
    // křoví a kameny u trati: podle nich je vidět, jak rychle se jede
    for (let i = 0; i < 9; i++) {
      const x = x0 + r.f(1, KUS - 1),
        z = r.ch(0.55) ? -r.f(5.5, 13) : r.f(6, 17),
        d = r.pick(
          K.typ === 'poust' || K.typ === 'step'
            ? ['kamen', 'ker']
            : K.typ === 'tundra' || K.typ === 'hory'
              ? ['kamen', 'smrcek', 'ker']
              : ['ker', 'smrcek', 'ker']
        );
      if (peron && Math.abs(x + peron.s - 10) < 26 && z > 0) continue;
      p.at(
        x,
        K.Y(x, z) - 0.1,
        z,
        g => {
          const k = d === 'kamen' ? r.f(0.22, 0.5) : r.f(0.55, 1.05);
          g.push().s(k);
          DRUHY[d] ? DRUHY[d](g, rng(hash(d + k + i))) : addProp(g, d as PropKind, 5 + i, {});
          g.pop();
        },
        r.f(0, 6)
      );
      je = true;
    }
    if (odstavne) {
      // odstavený vlak, který už nikam nejede
      g.add(kolejnice(x0 + 1, x0 + KUS - 1, -11.5));
      const n = r.int(2, 4);
      for (let i = 0; i < n; i++) {
        const x = x0 + 6 + i * 11.6 + r.f(0, 0.8);
        p.at(x, K.Y(x, -11.5), -11.5, g =>
          addProp(g, r.ch(0.3) ? 'vagon_osobni' : 'vagon_nakladni', 11 + i + (k & 63), { bezKoleji: true, broken: true } as object)
        );
      }
      je = true;
    } else if (!uPeronu && !ves && r.ch(0.66)) {
      const V = r.pick(VYJEVY.filter(q => !q.kde || q.kde.includes(K.typ))),
        x = x0 + r.f(10, KUS - 10),
        z = -r.f(11, 19);
      V.f(
        (kind, dx, dz, ry = 0, o = {}) => p.at(x + dx, K.Y(x + dx, z + dz) - 0.08, z + dz, g => addProp(g, kind, hash(kind + k + dx) & 255, o), ry),
        r
      );
      je = true;
    }
    // stébla čouhají ze sněhu a kolem trati vede stopa zvěře
    for (let i = 0; i < 12; i++) {
      const x = x0 + r() * KUS,
        z = r.ch(0.4) ? -r.f(5, 11) : r.f(5.5, 22);
      p.at(
        x,
        K.Y(x, z) - 0.05,
        z,
        g => {
          g.push().s(r.f(0.6, 1.1));
          DRUHY.trava(g, rng(i + 3));
          g.pop();
        },
        r.f(0, 6)
      );
    }
    if (SEZ.snih > 0.25 && r.ch(0.6)) {
      const z0 = r.f(7, 15),
        f = r.f(0, 6);
      for (let i = 0; i < 40; i++) {
        const x = x0 + 2 + i * 1.12,
          z = z0 + Math.sin(i * 0.17 + f) * 2.4 + (i % 2 ? 0.17 : -0.17);
        p.at(x, K.Y(x, z) + 0.012, z, g => g.box(0.3, 0.02, 0.17, '#5f6f86', { j: 0.1 }));
      }
    }
    // zábrany proti závějím, kilometrovníky a návěstidla: bez nich by to byla jen louka
    if (SEZ.snih > 0.25 && r.ch(0.45)) {
      const a = x0 + r.f(4, KUS - 22);
      for (let i = 0; i < 6; i++) {
        const x = a + i * 2.5,
          z = -9.4 + Math.sin(i * 1.7) * 0.18,
          y = K.Y(x, z) - 0.15;
        p.at(x, y, z, g => {
          g.rx(-0.16);
          for (const q of [-1.1, 1.1]) g.at(q, 0.75, 0, g => g.box(0.09, 1.5, 0.09, '#5d5144', { j: 0.08 }));
          for (let k = 0; k < 5; k++)
            if (!r.ch(0.12))
              g.at(0, 0.3 + k * 0.28, 0.06, g => g.rz(r.f(-0.02, 0.02)).box(2.4, 0.13, 0.04, r.pick(['#7b6b58', '#6d5f50', '#857663']), { j: 0.08 }));
        });
      }
      je = true;
    }
    {
      const x = x0 + 2;
      p.at(x, K.Y(x, 4.2) - 0.1, 4.2, g => {
        g.at(0, 0.55, 0, g => g.box(0.14, 1.1, 0.14, '#d9d4c4', { j: 0.05 }));
        g.at(0, 1.02, 0.02, g => g.box(0.46, 0.34, 0.06, '#e6e1d0', { j: 0.03 }));
        g.at(0, 1.02, 0.055, g => g.box(0.3, 0.05, 0.02, '#2a2826', { j: 0 }));
        g.at(0, 0.25, 0, g => g.box(0.15, 0.2, 0.15, '#2a2826', { j: 0.05 }));
      });
      je = true;
    }
    if (je) g.add(kus(p, { snih: SEZ.snih * 0.9, pevne: true }));
    if (kraj !== o.kraj) nastavSezonu(sezona(o.kraj, o.obd));
    g.position.z = STRED;
    this.root.add(g);
    const pr = new Set(this.predlohy.values()),
      vlastni: THREE.BufferGeometry[] = [];
    g.traverse((q: any) => q.geometry && !pr.has(q.geometry) && vlastni.push(q.geometry));
    return { k, g, vlastni, ves };
  }
  private zrus(d: Dil) {
    d.g.removeFromParent();
    d.vlastni.forEach(q => q.dispose());
    d.g.traverse((q: any) => {
      if (q.isInstancedMesh) q.dispose();
      for (const m of [q.material].flat()) m?.dispose?.();
    });
    this.L.delete(d.k);
  }
  /** Doplní kusy, které najíždějí zleva, a zruší ty, co ujely. `nejvys` = kolik jich smí vzniknout najednou. */
  private napln(nejvys = 99) {
    const od = Math.floor((this.x0 - this.s) / KUS),
      az = Math.floor((this.x1 - this.s) / KUS);
    for (const d of [...this.L.values()]) if (d.k > az || d.k < od - 1) this.zrus(d);
    for (let k = az; k >= od && nejvys > 0; k--)
      if (!this.L.has(k)) {
        this.L.set(k, this.dil(k));
        nejvys--;
      }
  }
  /** Nástupiště nebo zastávka, u které vlak stojí nebo k ní dojede za `za` metrů. `mine` = jen kolem ní projede. */
  nastupiste(za = 0, typ = '', po = false, mine = false) {
    this.peron?.g.removeFromParent();
    const g = new GB(21),
      r = rng(21),
      a = -8,
      b = 30,
      z0 = VAG_D / 2 + 0.75,
      H = -ZEM - 0.42;
    if (SCENY[typ])
      SCENY[typ]((k, x, z, ry = 0, o = {}) => g.at(x, k === 'most_trat' ? 0.1 : -0.06, z, g => addProp(g, k, (hash(k + x) & 255) + 1, o), ry), po);
    else if (typ) g.at(8, 0, -8, g => addProp(g, 'cekarna', 7, { on: po, txt: 'СТАНЦИЯ' }));
    for (let x = a; x < b && !SCENY[typ]; x += 2)
      g.at(x + 1, H / 2, z0 + 2.2, g => g.box(1.98, H, 4.4, r.pick(['#77746c', '#6e6b63', '#7f7b72']), { j: 0.05 }));
    if (!SCENY[typ]) g.at((a + b) / 2, H + 0.01, z0 + 0.2, g => g.box(b - a, 0.05, 0.28, '#c9c3a8', { j: 0.03 }));
    for (const [k, x, z, ry] of SCENY[typ]
      ? []
      : ([
          ['lampa_ulice', 5, 3.7, 0],
          ['lavicka', 10, 3.6, Math.PI],
          ['lampa_ulice', 22, 3.7, 0],
          ['kufry', 15, 3.4, 0.3],
          ['popelnice', 18.5, 3.7, 0]
        ] as [PropKind, number, number, number][]))
      g.at(x, H, z0 + z, g => addProp(g, k, 5 + x, { on: !typ || po }), ry);
    const m = kus(g, { snih: SEZ.snih * 0.7, pevne: true }),
      G = new THREE.Group().add(m);
    G.position.z = STRED;
    this.root.add(G);
    this.peron = { g: G, s: this.s + za };
    if (za && !mine) this.cil = this.s + za;
    // kusy kolem nástupiště se postaví znovu, rovné
    for (const d of [...this.L.values()]) if (Math.abs(d.k * KUS + KUS / 2 + this.peron.s) < 120 && !(za && this.videt(d.k))) this.zrus(d);
    this.napln();
  }
  private videt(k: number) {
    const x = k * KUS + this.s;
    return x + KUS > this.x0 + 40;
  }
  /** Vlak vjíždí do jiného kraje: další kusy zleva už patří k němu. */
  zmenKraj(kraj: string) {
    if (kraj === (this.kraj2 || this.o.kraj)) return;
    if (this.kraj2) this.o.kraj = this.kraj2;
    this.kraj2 = kraj;
    this.hranice = Math.min(...this.L.keys());
  }
  /** @param noc 0–1 @param x kde je hráč @param snih jak hustě sněží, 0–1 */
  tik(dt: number, noc: number, x: number, t: number, nebe: THREE.Color, snih = 0) {
    this.s += this.v * dt;
    const s = this.s,
      jede = this.v / RYCHLOST;
    // poslední kus starého kraje ujel
    if (this.kraj2 && [...this.L.keys()].every(k => k < this.hranice)) {
      this.o.kraj = this.kraj2;
      this.hranice = -Infinity;
      this.kraj2 = '';
      nastavSezonu(sezona(this.o.kraj, this.o.obd));
    }
    this.napln(1);
    for (const d of this.L.values()) {
      d.g.position.x = s;
      (d.ves as any)?.tik?.(t, dt, noc);
    }
    if (this.peron) {
      this.peron.g.position.x = VLAK_X + s - this.peron.s;
      if (this.peron.g.position.x > this.x1 + 40) {
        this.peron.g.removeFromParent();
        this.peron = null;
      }
    }
    this.koleje.position.x = s % 0.72;
    this.draty.position.x = s % 168;
    // vlak se na spojích lehce pohupuje: hýbe se zem, ne nábytek
    this.root.position.y = ZEM + (Math.sin(s * 0.9) + Math.sin(s * 2.1)) * 0.012 * Math.min(1, jede * 1.4);
    for (const [i, q] of this.pas.children.entries())
      ((q as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = noc * (0.2 + 0.05 * Math.sin(t * 3 + i));
    this.zar[0].material.opacity = 0.25 + 0.6 * noc;
    this.zar[1].material.opacity = 0.3 * noc;
    const sv = stupen(this.o.up, 'svetla');
    this.lampy[0].int = (26 + sv * 12) * noc;
    // kouř se snáší za vlak, na opačnou stranu, než odkud se hráč dívá
    const [kx, ky] = this.komin(),
      D = DEF_AUTA[this.o.t];
    this.kour.tik(dt, { x: VLAK_X - 1.1 - D.w + kx, y: ky + 0.2, z: STRED, v: this.v, bok: -1.1, noc, nebe });
    // ——— fréza, turbína, pára z topení ———
    const F = this.freza;
    if (F) {
      F.w += (Math.min(jede, 1.2) * 11 - F.w) * Math.min(1, dt * 1.5);
      F.m.rotation.x += F.w * dt;
      const x = VLAK_X - 1.1 - D.w - 1.2 * F.k;
      for (const q of F.sn) {
        q.t += dt * 0.62 * q.v;
        if (q.t >= 1) q.t -= 1;
        // oblouk přes trať na odvrácenou stranu
        const T = q.t,
          r = 0.7 + T * 3.4;
        q.s.position.set(x + T * 6 * jede + Math.sin(q.v * 40) * 0.5, 3.3 * F.k + Math.sin(T * 2.7) * 3.6 * q.v, STRED - 0.5 - T * 10 * q.v);
        q.s.scale.set(r, r * 0.8, 1);
        q.s.material.color.copy(nebe).lerp(BILA, 0.5 - 0.25 * noc);
        q.s.material.opacity = Math.min(1, F.w / 7) * Math.min(1, T * 7) * (1 - T) * 0.62 * (SEZ.snih > 0.25 ? 1 : 0.12);
      }
    }
    if (this.dyza) {
      const k = this.dyza.userData.k * (0.75 + 0.7 * jede + 0.14 * Math.sin(t * 31) + 0.1 * Math.sin(t * 47));
      this.dyza.scale.set(k * 2.1, k * 1.2, 1);
      this.dyza.material.opacity = (0.35 + 0.5 * noc) * (0.45 + 0.55 * Math.min(1, jede));
    }
    for (const q of this.para) {
      q.t += dt * 0.42;
      if (q.t >= 1) q.t %= 1;
      const T = q.t;
      q.s.position.set(q.x + T * (0.4 + 5 * jede), 0.7 + T * 1.5, STRED + VAG_D / 2 + 0.35 + T * 0.5);
      q.s.scale.set(0.5 + T * 2, 0.45 + T * 1.5, 1);
      q.s.material.color.copy(nebe).lerp(BILA, 0.6 - 0.3 * noc);
      q.s.material.opacity = Math.sin(T * Math.PI) * 0.2;
    }
    // ——— vločky a zvířený sníh ———
    const bile = SEZ.snih > 0.25,
      mv = this.vitr.material as THREE.MeshBasicMaterial;
    mv.opacity = (0.1 + 0.5 * snih) * Math.min(1, jede * 1.6) * (bile || snih > 0.05 ? 1 : 0.25) * (1 - 0.35 * noc);
    mv.color.copy(nebe).lerp(BILA, 0.55 - 0.25 * noc);
    this.vitr.visible = mv.opacity > 0.01;
    if (this.vitr.visible) {
      const delka = 0.25 + 2.1 * jede,
        sirka = this.x1 - this.x0 - 40;
      this.vl.forEach((q, i) => {
        q.x += this.v * 1.25 * q.v * dt;
        q.y -= dt * (0.5 + q.v * 0.3);
        if (q.x > this.x1) q.x -= sirka;
        if (q.y < 0.15) q.y += 6.3;
        M4.makeRotationZ(-0.06 * q.v);
        M4.scale(V3S.set(delka * q.v, 1, 1)).setPosition(q.x, q.y, STRED + q.z);
        this.vitr.setMatrixAt(i, M4);
      });
      this.vitr.instanceMatrix.needsUpdate = true;
    }
    for (const q of this.prach) {
      q.t += dt * (0.5 + 0.5 * jede);
      if (q.t >= 1) q.t -= 1;
      const T = q.t;
      q.s.position.set(q.x + T * 9 * jede, 0.25 + T * 1.1, STRED + q.z * (1 + T * 0.5));
      q.s.scale.set(1.4 + T * 4.5, 0.7 + T * 1.7, 1);
      q.s.material.color.copy(nebe).lerp(bile ? BILA : PRACH, 0.35 * (1 - 0.5 * noc));
      q.s.material.opacity = Math.sin(T * Math.PI) * 0.26 * Math.max(0, jede - 0.25) * (bile ? 1 : 0.45);
    }
    for (const q of this.jiskry) {
      q.t += dt * 0.75 * q.v;
      if (q.t >= 1) q.t -= 1;
      const T = q.t;
      q.s.position.set(
        VLAK_X - 1.1 - D.w + kx + T * (2 + 17 * jede) * q.v,
        ky + 0.3 + Math.sin(T * 2.6) * 2.6 * q.h,
        STRED - T * 1.6 + Math.sin(T * 13 + q.h * 9) * 0.3
      );
      const k = 0.13 + 0.09 * Math.sin(T * 40 + q.v * 9);
      q.s.scale.set(k, k, 1);
      q.s.material.opacity = noc * (1 - T) * Math.min(1, 0.25 + jede);
    }
    void x;
  }
  dispose() {
    for (const d of [...this.L.values()]) this.zrus(d);
    this.predlohy.forEach(q => q.dispose());
    uklid(this.root);
    this.root.removeFromParent();
  }
}
