// Výhled na cestu: pod mapou je zboku vidět, co zrovna jede, krajem jaké krajiny a jak mezitím ubíhají hodiny a dny.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Kuzel, Lamp, Mood } from '../render/engine';
import { makeActor, Actor, Look } from '../render/actors';
import { podobaParty } from '../game/podoba';
import { GB } from '../render/geo';
import { S, storm, pocasi, obdobi, sviti } from '../core/state';
import { clamp, hash, rng, R } from '../core/rng';
import { audio } from '../audio/audio';
import { hrajVuz, maMotor } from '../audio/vozy';
import { MESTO, dLon } from '../data/cities';
import { AUT } from '../data/auta';
import { kMestu, misto } from '../data/mista';
import { napis } from './dominanty';
import { slunce, tma } from '../game/nebe';
import { SEZ, sezona, nastavSezonu } from './sezona';
import { AUTA3D, DEF_AUTA, KLIKY, kolaDil, RAFKY } from './auta3d';
import { SLAPE } from '../render/konani';
import { celyVlak, delkaNavic, kominy, rozmeryVlaku } from './vlak-celek';
import { Kour } from './kour';
import { addProp } from './props';
import { VOZ_EXPRESU } from './vlaky';
import type { PropKind } from './props';
import { PALUBA, parom } from './parom';
import type { Zaber } from './oci';
import { naladaOci } from './pohled-ven';
import { vzduch } from './jeviste';
import { krajina, kolejnice, patniky, popredi, silnice, sloupy, vesnice, zamrzla } from './krajina';
import type { Povrch } from '../game/doprava';
import { hladce, kus, otaceni, V3, zareTex } from './pohled-ramy';
import { sprezeni } from './pohled-vozy';

export interface JizdaO {
  /** čím se jede; prázdné = pěšky */ auto?: string;
  up?: string[];
  st?: number;
  /** jak je naloženo, 0–1 */ nak?: number;
  /** vagony za lokomotivou */ vag?: string[];
  /** vrak na laně */ vlek?: { t: string; up?: string[]; st?: number };
  /** pěšky se jde na lyžích */ lyze?: boolean;
  /** místo silnice zamrzlá řeka */ led?: boolean;
  /** jede se na přívozu: auto i lidé stojí na palubě */ parom?: boolean;
  /** co je kolem lodi: řeka má břehy, moře maják */ povrch?: Povrch;
  /** kolikátý úsek cesty to je: každý má svůj kus krajiny */ usek?: number;
  /** směrovka k místu stranou: na kterém podílu cesty stojí a co je na ní */ smer?: { k: number; cs: string };
  od: string;
  kam: string;
  /** kolik dní cesta zabere ve hře a kolik vteřin na obrazovce */ den: number;
  /** kdy se vyjíždí, když se napřed čekalo na nástupišti */ odj?: number;
  s: number;
}
export interface Jizda {
  z: Zaber;
  /** kde na cestě se právě je (0–1) a jestli se stojí; nastavuje, kdo cestu vede */ kde: { k: number; stoji: boolean };
}
type Drzi = 'sit' | 'idle' | 'hreje' | 'walk' | 'slape';
/** Rychlost v obraze (m/s), odkud se kouká a co na voze svítí. */
interface Vzhled {
  v: number;
  /** jak daleko je kamera, jak vysoko a kolik metrů na výšku je v pruhu vidět */ d: number;
  y: number;
  h: number;
  svetla?: { x: number; y: number; z?: number; barva?: number; int?: number };
  /** odkud se kouří: x, y a barva kouře */ kour?: [number, number, number];
  /** kdo je na voze vidět: x, y, z a co dělá */ lide?: [number, number, number, Drzi][];
  /** kam se vejde parta; kdo jede naproti, je otočený (poslední číslo) */ druzi?: [number, number, number, Drzi, number?][];
}
const VZHLED: Record<string, Vzhled> = {
  pesky: {
    ...{ v: 1.5, d: 8, y: 1.5, h: 3.6, lide: [[0, 0, 0, 'walk']] },
    // řada za hráčem: každý jde trochu stranou od toho před ním
    druzi: Array.from({ length: 12 }, (_, i) => [-1.25 - i * 1.12, 0, [0.6, -0.35, 0.4, -0.55][i % 4], 'walk'] as [number, number, number, 'walk'])
  },
  kolo: { v: 4.5, d: 8, y: 1.5, h: 3.6, svetla: { x: 0.9, y: 0.9, int: 26 }, lide: [[-0.15, 0.52, 0, 'slape']] },
  sane: {
    v: 5.5,
    d: 9,
    y: 1.6,
    h: 4,
    svetla: { x: 0.2, y: 1.1, barva: 0xffb468, int: 20 },
    lide: [[-0.28, 0.02, 0, 'sit']],
    druzi: [[-1.2, 0.05, 0, 'idle']]
  },
  ural: { v: 11, d: 9, y: 1.7, h: 4, svetla: { x: 1.1, y: 0.95 }, lide: [[-0.26, 0.4, -0.44, 'sit']], druzi: [[0.02, 0.18, 0.34, 'sit']] },
  ziguli: { v: 13, d: 11, y: 1.9, h: 4.8, svetla: { x: 2.1, y: 0.7, z: 0.6 }, kour: [-2.2, 0.35, 0x8a8a90] },
  uaz: { v: 13, d: 11, y: 2, h: 5, svetla: { x: 2.1, y: 0.9, z: 0.62 }, kour: [-2.2, 0.4, 0x8a8a90] },
  zil: { v: 12, d: 14, y: 2.3, h: 6, svetla: { x: 3.4, y: 1.05, z: 0.8 }, kour: [-3.6, 0.5, 0x77777c] },
  kamaz: { v: 13, d: 16, y: 2.5, h: 6.6, svetla: { x: 4.3, y: 1.1, z: 0.9 }, kour: [-4.6, 0.6, 0x77777c] },
  drezina: {
    v: 6,
    d: 9,
    y: 1.8,
    h: 4.2,
    svetla: { x: 1.2, y: 1, int: 30 },
    lide: [[-0.98, 0.62, 0, 'hreje']],
    // druhý pumpuje naproti, třetí sedí na kraji plošiny
    druzi: [
      [1.02, 0.62, 0, 'hreje', -1],
      [0.12, 0.42, 0.78, 'sit', 0]
    ]
  },
  motorova: { v: 14, d: 13, y: 2.3, h: 5.6, svetla: { x: 3.2, y: 1.6 }, kour: [-2.6, 2.9, 0x6c6c70] },
  parni: { v: 14, d: 24, y: 3.1, h: 9.4, svetla: { x: 10.4, y: 2.9, int: 95 }, kour: [8.6, 4.6, 0xb9b6b2] },
  vlak: { v: 16, d: 24, y: 3.1, h: 9.4, svetla: { x: 11, y: 2.5, int: 95 }, kour: [7, 4.2, 0x5c5c60] },
  obrneny: { v: 14, d: 25, y: 3.2, h: 9.8, svetla: { x: 12, y: 2.4, int: 95 }, kour: [7, 4.4, 0x5c5c60] },
  kolos: { v: 15, d: 26, y: 3.2, h: 9.8, svetla: { x: 13, y: 1.9, int: 110 }, kour: [3.9, 4.2, 0x5c5c60] },
  lod: { v: 5.5, d: 30, y: 4.4, h: 13, svetla: { x: 5.5, y: 5.5, int: 90 }, kour: [-2.6, 6.6, 0x5c5c60] },
  an2: { v: 30, d: 25, y: 2.4, h: 10.5, svetla: { x: 5.6, y: 1.6, int: 60 } },
  spoj: { v: 16, d: 26, y: 3.2, h: 10, svetla: { x: 21.5, y: 2.7, int: 95 }, kour: [18.5, 4.4, 0x9b9994] }
};
// na sobích saních se sedí bokem na kožešinách, nohy visí nad skluznicí
VZHLED.sobi = { ...VZHLED.sane, lide: [[-1.62, 0.27, 0.26, 'sit']], druzi: [[-2.2, 0.27, 0.26, 'sit', 0]] };
/** Osobní vlak: lokomotiva a dva vozy s teplými okny. */
const SPOJ: [PropKind, number, number][] = [
  ['lokomotiva', 14, 5],
  ['vagon_osobni', 16.2, 1],
  ['vagon_osobni', 16.2, 2]
];
/** Jak vysoko nad lesem letadlo letí. */
const VYS = 34;
/** Kde na palubě stojí auto a kde ti, kdo si vyšli na vzduch: u zábradlí, čelem k moři. */
const NA_P = 3.2,
  STOJI_P = Array.from({ length: 6 }, (_, i) => [-1.6 - i * 0.95, PALUBA, i % 2 ? 1.2 : -0.6, 'idle'] as [number, number, number, 'idle']),
  naPalube = (t: string): Vzhled['lide'] => [[t === 'pesky' || !AUTA3D[t] ? 4.4 : -0.6, PALUBA, 0.4, 'idle']];
const naZapad = (a: string, b: string) => dLon(misto(a)?.lon ?? 0, misto(b)?.lon ?? 0) < 0;
/** Jak daleko od lodi je na řece protější břeh. */
const BREH_R = 34;
/** Voda v noci: tmavá hladina, na ní cesta měsíce a kry. Na moři bliká daleko maják, na řece podél plavební dráhy bóje. */
function more(x0: number, x1: number, r: ReturnType<typeof rng>, co: Povrch) {
  const reka = co === 'reka',
    // za břehem už hladina být nesmí: v prohlubních by z ní byly rybníky
    [za, siroko] = reka ? [BREH_R + 7, 130] : [210, 300];
  const g = new THREE.Group(),
    m = new THREE.ShaderMaterial({
      uniforms: {
        t: { value: 0 },
        L: { value: new THREE.Vector3(0, 1, 0) },
        dno: { value: new THREE.Color() },
        nebe: { value: new THREE.Color() },
        svit: { value: new THREE.Color() },
        lod: { value: new THREE.Vector2() },
        vl: { value: reka ? 0.3 : 1 }
      },
      vertexShader: `uniform float t,vl; varying vec3 w; varying vec2 d;
        void main(){ vec4 q=modelMatrix*vec4(position,1.); float a=q.x*.31+t*1.05, b=q.x*.12-q.z*.2+t*.66, c=q.z*.47+q.x*.08+t*1.35;
        q.y+=(sin(a)*.13+sin(b)*.24+sin(c)*.08)*vl; d=vec2(cos(a)*.04+cos(b)*.029+cos(c)*.006, -cos(b)*.048+cos(c)*.038)*(.4+.6*vl); w=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }`,
      fragmentShader: `uniform float t; uniform vec3 L,dno,nebe,svit; uniform vec2 lod; varying vec3 w; varying vec2 d;
        float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        void main(){ vec2 p=w.xz; float e=.12, k=n(p*1.7+t*.9)+.5*n(p*4.1-t*1.3), kx=n((p+vec2(e,0))*1.7+t*.9)+.5*n((p+vec2(e,0))*4.1-t*1.3), kz=n((p+vec2(0,e))*1.7+t*.9)+.5*n((p+vec2(0,e))*4.1-t*1.3);
        vec3 N=normalize(vec3(-d.x-(kx-k)*.75,1.,-d.y-(kz-k)*.75)), V=normalize(cameraPosition-w);
        float f=pow(1.-max(dot(N,V),0.),3.); vec3 c=mix(dno,nebe,f*.8);
        c+=svit*(pow(max(dot(reflect(-L,N),V),0.),70.)*3.2+pow(max(dot(reflect(-L,N),V),0.),9.)*.1);
        // brázda za lodí a pěna u boků
        vec2 q=p-lod; float s=smoothstep(1.,-46.,q.x)*step(q.x,1.), b=exp(-pow((abs(q.y)-(1.6-q.x*.17))/(.7-q.x*.02),2.));
        c+=nebe*2.2*s*(1.-s)*4.*b*smoothstep(.55,1.1,k); gl_FragColor=vec4(c,1.); }`
    }),
    voda = new THREE.Mesh(
      new THREE.PlaneGeometry(x1 - x0 + 240, siroko, Math.round((x1 - x0 + 240) / 2.6), Math.round(siroko / 3.3)).rotateX(-Math.PI / 2),
      m
    ),
    kry = new GB(9);
  voda.position.set((x0 + x1) / 2, 0, za - siroko / 2);
  voda.frustumCulled = false;
  if (SEZ.snih > 0.3)
    for (let i = 0; i < 26; i++) {
      const s = r.f(0.8, 3.6);
      kry.at(
        r.f(x0, x1),
        -0.16,
        r.ch(0.75) ? r.f(9, reka ? BREH_R - 5 : 90) : r.f(-13, -7),
        g => g.s(1, 1, r.f(0.55, 0.9)).cyl(s * 0.92, s, r.f(0.3, 0.5), '#c4d2de', { seg: r.int(5, 8), j: 0.06 }),
        r.f(0, 6)
      );
    }
  const maj = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: zareTex(), color: 0xffe2a8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  maj.position.set((x0 + x1) / 2, 11, 168);
  g.add(voda);
  if (co === 'more') g.add(maj);
  const boje: THREE.Sprite[] = [];
  if (reka)
    for (let x = x0 + r.f(20, 50); x < x1; x += r.f(38, 60)) {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: zareTex(), color: 0xff5a3a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
      );
      s.position.set(x, 1.15, r.f(12, 16));
      s.userData.f = r.f(0, 6);
      boje.push(s);
      kry.at(s.position.x, -0.3, s.position.z, g => {
        g.cyl(0.62, 0.7, 0.42, '#7d3a2c', { seg: 10 });
        g.at(0, 0.42, 0, g => g.cyl(0.05, 0.3, 0.9, '#8d4634', { seg: 6 }));
      });
      g.add(s);
    }
  if (SEZ.snih > 0.3 || boje.length) g.add(kus(kry, { snih: SEZ.snih * 0.7, stin: false }));
  return {
    g,
    tik(t: number, x: number, svit: V3, n: Mood, k: number) {
      const U = m.uniforms;
      U.t.value = t;
      // moře se otáčí s celým krajem, proto se světlo počítá ve světě
      U.L.value.set(...svit).normalize();
      U.dno.value.setHex(n.haze).multiplyScalar(0.1);
      U.nebe.value.setHex(n.haze).multiplyScalar(0.62);
      U.svit.value.setHex(n.sun).multiplyScalar(0.45 * k);
      U.lod.value.set(x, 0);
      const o = Math.max(0, Math.sin(t * 1.3)) ** 24;
      maj.scale.setScalar(5 + 16 * o);
      maj.material.opacity = 0.16 + 0.84 * o;
      for (const b of boje) {
        const q = Math.max(0, Math.sin(t * 1.9 + b.userData.f)) ** 8;
        b.scale.setScalar(0.5 + 1.7 * q);
        b.material.opacity = 0.1 + 0.8 * q;
      }
    }
  };
}
/** Připne postavě lyže a hole: lyže jede pod botou, hůlka se za ní zapichuje. Vrátí, co se má dělat po každém kroku. */
function naLyzich(q: Actor): () => void {
  q.root.updateMatrixWorld(true);
  const kosti: THREE.Object3D[] = [],
    p = new THREE.Vector3(),
    kdeje = (b: THREE.Object3D) => q.root.worldToLocal(b.getWorldPosition(p));
  q.root.traverse(b => (b as THREE.Bone).isBone && kosti.push(b));
  // boty jsou dvě nejnižší kosti, ruce dvě nejdál od osy těla pod rameny
  const boty = kosti
    .map(b => ({ b, y: kdeje(b).y }))
    .sort((a, b) => a.y - b.y)
    .slice(0, 2)
    .map(k => k.b);
  const lyze = boty.map(b => {
    const g = new GB(2);
    g.at(0, 0, 0.1, g => g.box(0.1, 0.03, 1.8, '#b0603a', { j: 0.05 }));
    g.at(0, 0.012, 0.95, g => g.rx(-0.42).at(0, 0, 0.12, g => g.box(0.09, 0.026, 0.3, '#b0603a', { j: 0.05 })));
    g.at(0, 0.02, 0, g => g.box(0.1, 0.035, 0.16, '#2c2824'));
    const m = kus(g, { snih: 0, grunge: 0.4 });
    m.name = 'lyze';
    q.root.add(m);
    return { m, b };
  });
  const ruce = kosti
    .map(b => ({ b, x: Math.abs(kdeje(b).x), y: kdeje(b).y }))
    .filter(k => k.y > 0.5 && k.y < 1.25)
    .sort((a, b) => b.x - a.x)
    .slice(0, 2)
    .map(k => k.b);
  const hole = ruce.map(b => {
    const g = new GB(4);
    g.at(0, -1, 0, g => g.cyl(0.011, 0.014, 1.06, '#c9b48a', { seg: 5 }));
    g.at(0, -0.9, 0, g => g.cyl(0.055, 0.055, 0.012, '#3a3430', { seg: 9 }));
    const m = kus(g, { snih: 0, grunge: 0.3 });
    m.name = 'hul';
    q.root.add(m);
    return { m, b };
  });
  const svisle = new THREE.Vector3(0, 1, 0),
    smer = new THREE.Vector3();
  const krok = () => {
    for (const { m, b } of hole) {
      // hrot zůstává kousek za tělem, hůlka se s rukou kývá
      const P = kdeje(b).clone();
      smer.set(P.x * 0.18, P.y + 0.08, 0.34 + P.z * 0.35);
      m.position.copy(P);
      m.scale.y = smer.length();
      m.quaternion.setFromUnitVectors(svisle, smer.normalize());
    }
    for (const { m, b } of lyze) {
      const P = kdeje(b);
      m.position.set(P.x, -0.01 + Math.max(0, P.y - 0.1) * 0.35, P.z + 0.04);
    }
  };
  krok();
  return krok;
}
/** Je na co se cestou dívat? */
/** Kolik lidí je za jízdy vidět; 0 = sedí uvnitř a zvenku se nepoznají. */
export const lidiVidet = (t: string) => (VZHLED[t]?.lide ? VZHLED[t].lide.length + (VZHLED[t].druzi?.length || 0) : 0);
export const maVyhled = (auto?: string) => !auto || !!VZHLED[auto];

export function jizda(G: Game, o: JizdaO): Jizda | null {
  const expres = o.auto === 'expres',
    t0 = expres ? 'spoj' : o.auto || 'pesky',
    par = !!o.parom && (!o.auto || AUT[t0]?.kudy === 'silnice'),
    V: Vzhled =
      par && VZHLED[t0]
        ? {
            v: 5,
            d: 34,
            y: 5.2,
            h: 15.5,
            svetla: { x: 13, y: 5, int: 70 },
            kour: [-13.3, 7.4, 0x5c5c60],
            lide: naPalube(t0),
            druzi: VZHLED[t0].druzi && STOJI_P
          }
        : VZHLED[t0],
    A = misto(o.od),
    B = misto(o.kam);
  if (!V || !A || !B || !maVyhled(o.auto)) return null;
  const e = G.e,
    kudy = AUT[t0]?.kudy ?? 'pesky',
    kolej = kudy === 'koleje',
    voda = kudy === 'voda' || par,
    leti = kudy === 'vzduch',
    led = !!o.led && !par && !kolej && !voda && !leti,
    lyze = !!o.lyze && !par && t0 === 'pesky',
    BREH = 19,
    zapad = naZapad(o.od, o.kam),
    // na západ se jede doleva a kouká se z druhé strany; jinak se krajina jen otočí
    k = zapad ? 1 : -1,
    seed = hash('jizda' + o.od + o.kam + (o.usek || '')) >>> 0,
    r = rng(seed),
    // na lyžích se jede skluzem, ne krokem
    VV = V.v * (lyze ? 1.6 : 1),
    CELKEM = VV * (o.s + 2.5),
    J = new THREE.Group(),
    Z = new THREE.Group(),
    // za vodou už je krajina toho, kam se jede
    kraj = MESTO[kMestu(o.usek ? o.kam : o.od)]?.kraj ?? A.kraj,
    bylo = { ...SEZ },
    kde = { k: 0, stoji: false },
    Tz = o.odj ?? S.t,
    // u dlouhé cesty by se dny střídaly jako stroboskop: ukážou se nanejvýš dva, hodina na konci sedí
    dny = (o.den % 1) + Math.min(Math.floor(o.den), o.den > 6 ? 2 : 1);
  nastavSezonu(sezona(kraj, obdobi()));
  try {
    const rv = kolej && AUTA3D[t0] ? rozmeryVlaku(t0, o.vag || [], o.up) : [0, 0],
      zad = Math.max(0, rv[0] - 14),
      x0 = zapad ? -90 - zad : -CELKEM - 130,
      x1 = zapad ? CELKEM + 130 : 90 + zad,
      M = voda ? more(x0, x1, r, o.povrch || 'more') : null;
    if (M) Z.add(M.g);
    if (M && o.povrch === 'reka') {
      const K = krajina({
        kraj,
        seed,
        x0,
        x1,
        hloubka: 130,
        cesta: 'silnice',
        reka: BREH_R,
        q: e.q,
        hust: 1,
        holo: (_x, z) => Math.abs(z) < BREH_R + 5
      });
      Z.add(
        K.g,
        vesnice(
          K.povrch,
          kraj,
          (zapad ? 1 : -1) * CELKEM * r.f(0.4, 0.6),
          BREH_R + 34,
          7,
          sviti(kMestu(o.kam)) || sviti(kMestu(o.od)) ? 4 : 1,
          seed & 1023
        ).g
      );
      // u břehu leží, co tam lidé nechali
      const g = new GB(seed & 511);
      for (let i = 0; i < 5; i++) {
        const x = (zapad ? 1 : -1) * CELKEM * (0.08 + i * 0.21) + r.f(-6, 6),
          z = BREH_R + r.f(2.5, 5);
        g.at(x, K.Y(x, z) - 0.05, z, g => addProp(g, i % 2 ? 'site' : 'lodka', 5 + i, {}), r.f(-0.6, 0.6));
      }
      Z.add(kus(g, { snih: SEZ.snih * 0.9 }));
    } else if (!M) {
      const K = krajina({
        kraj,
        seed,
        x0,
        x1,
        hloubka: leti ? 200 : 130,
        cesta: kolej ? 'kolej' : 'silnice',
        nasep: kolej ? 0.7 : 0.35,
        reka: led ? BREH : undefined,
        q: e.q,
        hust: leti ? 0.9 : 1,
        holo: (_x, z) => !leti && Math.abs(z) < (led ? BREH + 3 : 8),
        pred: leti ? 0 : 24
      });
      Z.add(K.g);
      // cestou se mine jedna vesnice a pár věcí u krajnice
      const vx = (zapad ? 1 : -1) * CELKEM * r.f(0.45, 0.7);
      Z.add(vesnice(K.povrch, kraj, vx, leti ? 84 : 62, leti ? 9 : 5, sviti(kMestu(o.kam)) || sviti(kMestu(o.od)) ? 4 : 1, seed & 1023).g);
      if (leti) Z.position.y = -VYS;
      else if (led) {
        Z.add(zamrzla(x0, x1, seed & 1023, BREH));
        // co v řece zamrzlo: člun a pár sudů
        const g = new GB(seed & 511);
        for (let i = 0; i < 3; i++) {
          const x = (zapad ? 1 : -1) * CELKEM * (0.16 + i * 0.3) + r.f(-5, 5);
          g.at(x, i % 2 ? -0.15 : -0.3, r.f(8, 14), g => addProp(g, i % 2 ? 'barel' : 'lodka', 5 + i, {}), r.f(-1.2, 1.2));
        }
        Z.add(kus(g, { snih: SEZ.snih * 0.9 }));
      } else {
        Z.add(kolej ? kolejnice(x0, x1, 0) : silnice(x0, x1, seed & 1023), sloupy(K.Y, x0, x1, kolej ? 6.6 : 8.8, 42));
        if (!kolej) Z.add(patniky(K.Y, x0, x1).g);
        Z.add(popredi(K.Y, zapad ? -26 : -CELKEM - 60, zapad ? CELKEM + 60 : 26, kolej ? 2.7 : 4.7, Math.max(6, V.d * 0.62), seed));
        const g = new GB(seed & 511);
        for (let i = 0; i < 4; i++) {
          const x = (zapad ? 1 : -1) * CELKEM * (0.12 + i * 0.26) + r.f(-6, 6),
            z = r.f(8.5, 13),
            d = r.pick<PropKind>(kolej ? ['kontejner', 'barel', 'ker', 'sut_velka'] : ['vrak', 'pneu', 'barel', 'ker', 'zastavka']);
          g.at(x, K.Y(x, z) - 0.12, z, g => addProp(g, d, 3 + i, {}), r.f(-1.2, 1.2));
        }
        Z.add(kus(g, { snih: SEZ.snih * 0.9 }));
        if (o.smer && !kolej) Z.add(...smerovka(K.Y, (zapad ? 1 : -1) * (VV * o.s * o.smer.k + 2), o.smer.cs, seed & 255));
      }
    }
    if (!zapad) Z.rotation.y = Math.PI;
    J.add(Z);
    // ——— co jede ———
    const W = new THREE.Group(),
      kola = { value: 0 },
      sit = (nazev: string, x: number, s: number, f: (g: GB) => void) => {
        const g = new GB(s);
        g.r = rng(s + 77);
        g.push().t(x, 0, 0);
        f(g);
        g.pop();
        const m = kus(g, { snih: SEZ.snih * 0.55, pevne: true, kola: kolej ? kola : undefined });
        m.name = nazev;
        W.add(m);
      };
    if (t0 === 'spoj') {
      let x = 22;
      for (const [q, d, s] of SPOJ) {
        sit(q, x - d / 2, s, g =>
          addProp(g, q, s, { on: true, bezKoleji: true, ...(expres && q === 'vagon_osobni' ? { vuz: VOZ_EXPRESU } : {}) } as object)
        );
        x -= d;
      }
    } else if (AUTA3D[t0])
      sit(t0, 0, (hash(t0) & 255) + 3, g => {
        const vz = { st: o.st ?? 80, up: o.up || [], nak: o.nak ?? 0.5, on: true, bezKoleji: true, jede: !par };
        if (kolej) celyVlak(g, t0, o.vag || [], { ...vz, s: (hash(t0) & 255) + 80 });
        else AUTA3D[t0](g, g.r, vz as any);
      });
    // kolo: ráfky a kliky se točí samy, nohy jdou za pedály
    const toci: [THREE.Mesh, number][] = [];
    if (t0 === 'kolo' && !par) {
      for (const [x, y] of [...RAFKY, KLIKY]) {
        const g = new GB(3),
          kl = y === KLIKY[1];
        kolaDil(g, kl ? 'kliky' : 'rafek');
        const m = kus(g, { snih: 0, grunge: 0.3 });
        m.name = kl ? 'kliky' : 'rafek';
        m.position.set(x, y, 0);
        W.add(m);
        toci.push([m, kl ? 0.42 : 1]);
      }
    }
    // auto na palubě kousek před nástavbou
    if (par) {
      const auto = [...W.children];
      for (const m of auto) m.position.set(NA_P, PALUBA, 0);
      sit('parom', 0, 5, parom);
    }
    // vrak na laně: jede za vozem na dva metry a provaz se napíná
    const vl = o.vlek && kudy === 'silnice' && AUTA3D[o.vlek.t] ? o.vlek : null,
      LANO = 2.1,
      zadek = DEF_AUTA[t0] ? DEF_AUTA[t0].w / 2 : 0,
      vlX = vl ? (par ? NA_P : 0) - zadek - LANO - DEF_AUTA[vl.t].w / 2 : 0;
    if (vl) {
      sit(vl.t, vlX, (hash(vl.t) & 255) + 11, g =>
        AUTA3D[vl.t](g, g.r, { st: vl.st ?? 0, up: vl.up || [], nak: 0, on: false, vrak: true, vlecen: true, bezKoleji: true } as any)
      );
      const g = new GB('lano');
      g.tube(
        Array.from({ length: 7 }, (_, i) => [-zadek + 0.12 - (i / 6) * (LANO + 0.24), 0.5 - Math.sin((i / 6) * Math.PI) * 0.1, 0] as V3),
        0.03,
        '#a08a5c'
      );
      const m = kus(g, { stin: true });
      m.name = 'lano';
      W.add(m);
      // vrak jede na palubě s ním
      if (par) (m.position.set(NA_P, PALUBA, 0), (W.getObjectByName(vl.t)!.position.y = PALUBA));
    }
    J.add(W);
    // roztočená vrtule je jen lesklý kotouč
    const vrt = leti
      ? new THREE.Mesh(
          new THREE.CircleGeometry(1.75, 36).rotateY(Math.PI / 2),
          new THREE.MeshBasicMaterial({ color: 0x9fb0c0, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
        )
      : null;
    if (vrt) {
      vrt.position.set(5.05, 2.62, 0);
      W.add(vrt);
    }
    const mraky = leti
      ? Array.from({ length: 16 }, (_, i) => {
          const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), transparent: true, depthWrite: false, opacity: 0.2 }));
          s.scale.set(r.f(18, 40), r.f(3.5, 8), 1);
          s.userData = { z: (i % 3 ? r.f(14, 60) : r.f(-9, -5)) * -k, v: r.f(0.7, 1), x: r.f(-60, 60) };
          s.position.y = i % 3 ? r.f(-9, 5) : r.f(-5, 1);
          J.add(s);
          return s;
        })
      : [];
    const lide: { q: Actor; a: Drzi; ski?: () => void }[] = [],
      jede1 = (look: Look, x: number, y: number, z: number, a: (typeof lide)[0]['a'], smer = 1) => {
        const q = makeActor(look);
        // na lyžích se stojí na sněhu, ne v něm
        q.root.position.set(x, y + (lyze ? 0.09 : 0), z);
        q.root.rotation.y = (Math.PI / 2) * smer;
        q.play(a);
        // každý jde svým krokem
        q.update(lide.length * 0.37);
        W.add(q.root);
        lide.push({ q, a, ski: lyze ? naLyzich(q) : undefined });
      };
    /** kdo sedí na kraji, sedí na té straně, ze které se kouká */ const bokem = (a: string, druh: boolean) =>
      a === 'sit' && (t0 === 'sobi' || (druh && t0 === 'drezina'));
    for (const [x, y, z, a] of V.lide || [])
      jede1({ ...G.me.a.look, ...(lyze ? { hand: null } : {}), seed: 7 }, x, y, bokem(a, false) ? -z * k : z, a, bokem(a, false) ? 1 + k : 1);
    // parta je vidět všude, kde je vidět hráč
    const parta = V.lide ? S.parta.filter(q => !q.vyp) : [];
    const psi = !par && (t0 === 'sane' || t0 === 'sobi') ? sprezeni(W, 2.5, t0 === 'sobi') : null;
    if (psi) {
      const p = new GB(4);
      // tažné lano začíná na saních: psí mají oblouk vepředu, sobí ohnuté špičky skluznic
      const sobi = t0 === 'sobi';
      p.tube([sobi ? [0.02, 0.5, 0] : [1.4, 0.45, 0], [3, 0.42, 0], [sobi ? 3.4 : 5.2, 0.46, 0]], 0.014, '#8c6a44', { seg: 5 });
      if (sobi) for (const s of [-1, 1]) p.tube([[-0.02, 0.44, s * 0.33], [0.02, 0.5, 0]], 0.012, '#8c6a44', { seg: 4 }); // prettier-ignore
      for (const x of sobi ? [3] : [2.5, 4])
        for (const s of [-1, 1])
          p.tube(
            [
              [x - 0.75, 0.44, 0],
              [x + 0.25, 0.46, s * 0.4]
            ],
            0.012,
            '#8c6a44',
            { seg: 4 }
          );
      W.add(kus(p, { stin: false }));
    }
    (V.druzi || []).slice(0, parta.length).forEach(([x, y, z, a, s], i) => {
      const b = bokem(a, true);
      jede1({ ...podobaParty(parta[i]), ...(lyze ? { hand: null } : {}) }, x, y, t0 === 'pesky' ? z * k : b ? -z * k : z, a, b ? 1 + k : s);
    });
    // kdo jede vzadu, ten se musí vejít do záběru: kamera kousek poodstoupí
    const pocet = Math.min(parta.length, V.druzi?.length || 0),
      konec = par ? 14 : Math.max(vl ? -vlX + DEF_AUTA[vl.t].w / 2 : 0, ...(V.druzi || []).slice(0, pocet).map(q => -q[0] + 0.7)),
      sirka = (V.h * innerWidth) / innerHeight / PRUH / 2 - V.h * 0.42,
      ODST = clamp(konec / Math.max(1, sirka), 1, 1.7),
      // na úzkém displeji má přednost ten, kdo jde první
      POSUN = Math.min(Math.max(0, konec - sirka * ODST), Math.max(0, (sirka + V.h * 0.84) * ODST - (DEF_AUTA[t0] ? DEF_AUTA[t0].w / 2 : 0) - 1));
    // ——— světla a kouř ———
    const sv = V.svetla,
      D = par ? { ...DEF_AUTA[t0], w: 30, h: 7 } : DEF_AUTA[t0],
      delka = t0 === 'spoj' ? 46 : D?.w || 1,
      dilna: Lamp = { x: 0, y: 0, z: 0, color: 0xffb070, int: 0, dist: delka > 15 ? 13 : 7, flicker: 0.05, prio: 200, quiet: true },
      zadni: Lamp = { x: 0, y: 0, z: 0, color: 0xff3a1c, int: 0, dist: 5, flicker: 0, prio: 150, quiet: true },
      dym = Array.from({ length: V.kour ? 16 : 8 }, () => {
        const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zareTex(), transparent: true, depthWrite: false, opacity: 0 }));
        s.renderOrder = 45;
        J.add(s);
        return { s, t: 9, vx: 0, vy: 0, vel: 1 };
      }),
      n: Mood = naladaOci();
    let X = 0,
      v = VV * 0.6,
      dalsi = 0,
      klap = 0,
      krok = 0,
      jede = true;
    const c1 = new THREE.Color(),
      c2 = new THREE.Color(),
      c3 = new THREE.Color(),
      // velké lokomotivy mají pořádný oblak, malá vozidla jen obláček
      kom = kolej && AUTA3D[t0] ? kominy(t0, o.up) : null,
      // každá lokomotiva kouří zvlášť
      vlakK =
        V.kour && ['parni', 'vlak', 'obrneny', 'kolos', 'spoj'].includes(t0)
          ? (kom
              ? [
                  ...kom.vpredu,
                  ...kom.vzadu.map(q => ({ ...q, x: q.x - (kolej && AUTA3D[t0] ? rozmeryVlaku(t0, o.vag || [], o.up)[0] : 0) + delkaNavic(o.up)[1] }))
                ]
              : [{ x: V.kour[0], y: V.kour[1], para: true }]
            ).map(q => ({ ...q, k: new Kour(q.para, 1, true) }))
          : null;
    for (const q of vlakK || []) J.add(q.k.root);
    const z: Zaber = {
      s: [9999, 9999],
      jeviste: J,
      nalada: n,
      lampy: [dilna, zadni],
      pred: V.d,
      kus: 62,
      dolu: 1.6,
      kraj: [0.7, 0.3],
      tik(t, _p, dt) {
        // hodiny ubíhají podle mapy: světlo, hvězdy i počasí jsou takové, jaké v tu chvíli opravdu budou
        const ted = S.t;
        S.t = Tz + (o.den - dny + dny * kde.k) * 1440;
        let tm = 0,
          vys = 0,
          pc = 0;
        try {
          Object.assign(n, naladaOci({ hazeA: 0.94, vig: 0.5 }, 0.9));
          tm = clamp(tma() * 1.15 - 0.1, 0, 1);
          vys = slunce();
          vzduch(G);
          const p = pocasi();
          pc = clamp(storm() + (p.druh ? p.sila * 0.8 : 0), 0, 1);
        } finally {
          S.t = ted;
        }
        n.fog = Math.min(n.fog, 0.035);
        n.expo = Math.max(n.expo, 1.55 + tm * 0.35);
        // před příhodou se zabrzdí, po ní zase rozjede
        const chce = kde.stoji ? 0 : VV;
        v += clamp(chce - v, -VV * 1.6 * dt, VV * 0.7 * dt);
        if (jede !== !kde.stoji) {
          jede = !kde.stoji;
          if (!jede && !par) hrajVuz('stuj', t0 === 'pesky' ? undefined : t0, SEZ.snih > 0.3 || !!led);
          else if (jede && !par && !maMotor(t0)) hrajVuz('jed', t0 === 'pesky' ? undefined : t0, SEZ.snih > 0.3 || !!led, 0.7);
          for (const c of lide) c.q.play(jede || c.a === 'sit' || c.a === 'slape' ? c.a : 'idle');
          psi?.bez(jede);
        }
        X = Math.min(X + v * dt, CELKEM + 30);
        kola.value += otaceni(v) * dt;
        for (const [m, p] of toci) m.rotation.z -= ((v * dt) / RAFKY[0][1]) * p;
        if (toci.length) SLAPE.f = toci[2][0].rotation.z;
        const houpe = V.v > 3 ? (Math.sin(X * 0.9) * 0.5 + Math.sin(X * 2.1) * 0.5) * 0.012 * Math.min(1, v / 6) : 0;
        if (voda) {
          W.position.set(X, -0.95 + Math.sin(t * 0.9) * 0.16, 0);
          W.rotation.set(Math.sin(t * 0.7 + 1) * 0.03, 0, Math.sin(t * 0.9 - 0.7) * 0.022);
        } else if (leti) {
          W.position.set(X, Math.sin(t * 0.8) * 0.22 + Math.sin(t * 2.3) * 0.05 - 1.4, 0);
          // na zemi stojí čumákem nahoru, ve vzduchu letí rovně
          W.rotation.set(Math.sin(t * 0.63) * 0.05 * k, 0, -0.17 + Math.sin(t * 0.8 + 1) * 0.02);
          vrt!.rotation.x = t * 40;
          vrt!.material.opacity = 0.13 + 0.05 * Math.sin(t * 47);
        } else {
          W.position.set(X, (kolej ? 0.02 : 0) + Math.abs(houpe), 0);
          W.rotation.z = kolej ? 0 : houpe * 0.35;
        }
        for (const s of mraky) {
          // mraky se vracejí dokola, ať jich stačí pár
          const u = s.userData;
          s.position.x = X + ((((u.x - X * u.v) % 130) + 195) % 130) - 65;
          s.position.z = u.z;
          s.material.color.setHex(n.haze).multiplyScalar(0.9 + (1 - tm) * 1.6);
          s.material.opacity = (u.z * -k < 0 ? 0.12 : 0.3) * hladce(65, 45, Math.abs(s.position.x - X));
        }
        // kola buší do spojů, kroky vržou
        if (kolej && (klap -= v * dt) <= 0) {
          klap = 12.5;
          audio.sfx('koleje', { vol: 0.32 });
        }
        if (!par && t0 === 'pesky' && (krok -= v * dt) <= 0) {
          krok = lyze ? 1.5 : 0.78;
          audio.sfx(SEZ.snih > 0.3 || led ? 'step_snow' : 'step_floor', { vol: 0.35, rate: 0.9 + R() * 0.15 });
        }
        lide.forEach((c, i) => {
          c.q.update(dt * (t0 === 'pesky' ? Math.max(0.2, v / VV) * (lyze ? 0.75 : 1) : 1));
          c.ski?.();
          // na drezíně jde s pákou jeden nahoru a druhý dolů
          if (t0 === 'drezina' && i < 2) c.q.root.position.y = 0.6 + Math.sin(X * 0.62) * 0.05 * (i ? -1 : 1);
        });
        psi?.krok(jede ? t : 0, dt);
        // světla
        const nabeh = 0.12 + 0.88 * tm;
        e.kuzely = sv
          ? (sv.z ? [-sv.z, sv.z] : [0]).map((q, i): Kuzel => ({
              p: [X + sv.x, sv.y, q],
              l: [X + sv.x + 16, 0.2, q * 1.6],
              barva: sv.barva ?? (kolej ? 0xffe9c4 : 0xffe2b0),
              int: (sv.int ?? 60) * nabeh * (sv.z ? 0.7 : 1),
              uhel: 0.3,
              dal: kolej ? 46 : 30,
              mlha: 0.55 * (i ? 0.6 : 1)
            }))
          : [];
        dilna.x = X + (t0 === 'pesky' ? 0.45 : t0 === 'spoj' ? 15 : ['parni', 'vlak', 'obrneny', 'kolos'].includes(t0) ? 5 : 0);
        dilna.y = t0 === 'pesky' ? 1 : (D?.h ?? 3) * 0.75;
        dilna.z = -k * (t0 === 'pesky' ? 0.3 : delka > 15 ? 4.2 : 1.9);
        dilna.int = (t0 === 'pesky' || t0 === 'sane' || t0 === 'sobi' ? 13 : delka > 15 ? 26 : 6) * nabeh;
        zadni.x = X - delka / 2 - (t0 === 'spoj' ? 1 : 0.3);
        zadni.y = 0.9;
        zadni.int = V.v > 8 ? 4 * nabeh : 0;
        // kouř z komína, u aut zvířený sníh
        const snih = !voda && !leti && SEZ.snih > 0.25;
        c1.setHex(n.haze).multiplyScalar(0.6 + (1 - tm) * 1.4);
        if (vlakK) e.barvaKoure(vlakK[0].k.barva);
        for (const q of vlakK || []) q.k.tik(dt, { x: X + q.x, y: q.y - 0.2, z: 0, v, svet: true, bok: 0.5 * k, noc: tm, nebe: c3.setHex(n.haze) });
        if ((dalsi -= dt) <= 0 && ((V.kour && !vlakK) || snih)) {
          dalsi = kolej ? 0.13 : 0.1;
          const q = dym.reduce((a, b) => (a.t > b.t ? a : b));
          q.t = 0;
          const komin = V.kour && !vlakK && (kolej || !snih || R.ch(0.3)) ? V.kour : null;
          // sníh se u vlaku zvedá až za ním, ať zpředu nezakryje kola
          q.s.position.set(
            X + (komin ? komin[0] : -delka / 2 + 0.4),
            komin ? komin[1] : 0.25,
            komin ? 0 : kolej ? k * R.f(1.3, 2.1) : R.f(-0.8, 0.8)
          );
          q.vx = v * (komin ? 0.24 : 0.45);
          q.vy = komin && kolej ? R.f(1.6, 2.5) : R.f(0.25, 0.7);
          q.vel = komin && kolej ? 1.5 : 0.8;
          q.s.material.color.copy(c2.setHex(komin ? komin[2] : 0xdfe6ee).multiply(c1));
          if (v < 0.6 && !komin) q.t = 9;
        }
        for (const q of dym) {
          q.t += dt;
          const u = q.t / (q.vel > 1 ? 2.1 : 1.1);
          if (u > 1) {
            q.s.material.opacity = 0;
            continue;
          }
          q.s.position.x += q.vx * dt * (1 - u);
          q.s.position.y += q.vy * dt * (1 - u * 0.6);
          q.s.scale.setScalar(q.vel * (0.7 + u * 3.2));
          q.s.material.opacity = (q.vel > 1 ? 0.5 : 0.3) * hladce(0, 0.12, u) * (1 - u) ** 1.4;
        }
        // kamera jede vedle, trochu napřed, a lehce se vznáší
        const dal = V.d * ODST,
          kx = X - POSUN + V.h * 0.42 * ODST + Math.sin(t * 0.23) * 0.5,
          ky = V.y * (1 + (ODST - 1) * 0.6) + Math.sin(t * 0.37) * 0.09,
          va = clamp(tm > 0.5 ? 0.5 : (Math.max(3, vys) * Math.PI) / 180, 0.08, 1);
        // na souši svítí měsíc přes rameno na to, co jede; na moři stojí proti nám a dělá na vodě cestu
        const svit = (
          voda ? [0.3 * Math.cos(va), Math.sin(va), k * 0.95 * Math.cos(va)] : [-0.85 * Math.cos(va), Math.sin(va), -k * 0.52 * Math.cos(va)]
        ) as V3;
        M?.tik(t, X, svit, n, (1 - 0.8 * pc) * (0.5 + tm));
        return {
          p: [kx, ky, -k * dal] as V3,
          l: [kx - 0.25, ky - dal * (leti ? 0.1 : 0.028), 0] as V3,
          f: (Math.atan((V.h * ODST) / PRUH / 2 / dal) * 360) / Math.PI,
          niz: 0.5 - PRUH / 2,
          near: 0.5,
          far: 480,
          opar: leti ? 40 : 26,
          dal: leti ? 210 : 150,
          vlocky: 1.5,
          box: 32,
          hvezdy: tm * (1 - pc) ** 2,
          den: 1 - tm,
          mraky: 0.2 + 0.8 * pc,
          svit
        };
      },
      konec() {
        for (const c of lide) (c.q as any).dispose?.();
        psi?.konec();
      }
    };
    return { z, kde };
  } finally {
    nastavSezonu(bylo);
  }
}
/** Jak velkou část výšky obrazovky pruh s výhledem zabírá. */
export const PRUH = 0.38;
/** Zašlá směrovka u krajnice a za ní cesta, po které dlouho nikdo nejel. Čte se od silnice, šipka ukazuje k místu. */
function smerovka(Y: (x: number, z: number) => number, x: number, cs: string, seed: number): THREE.Object3D[] {
  const g = new GB(seed),
    r = rng(seed ^ 0x3a7),
    s = SEZ.snih,
    Z0 = 6.4,
    t = cs.slice(0, 16),
    h = Math.min(0.46, 23 / (6 * Math.max(5, t.length))),
    W = t.length * h * 0.99 + 1.5,
    mis = (a: string, b: string) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), s).getHexString();
  g.at(
    x,
    Y(x, Z0) - 0.15,
    Z0,
    g => {
      // sloupky jsou každý jinak nakloněný: nikdo je dlouho nerovnal
      for (const q of [-1, 1])
        g.at((q * W) / 3, 0, 0, g => {
          g.rz(q * 0.02 + 0.03);
          g.box(0.13, 3.1, 0.13, '#57534a', { j: 0.06 });
        });
      g.at(0, 2.1, 0.1, g => {
        g.rz(-0.035);
        g.box(W, 1.02, 0.07, '#d8d0ba', { j: 0.05 });
        g.at(0, 0.05, 0.045, g => g.box(W - 0.14, 0.92, 0.02, '#27415c', { j: 0.07 }));
        g.at(-0.42, 0.53 - h / 2, 0.07, g => napis(g, t, h, '#dfd7c0', { t: h * 0.17 }));
        // šipka: cesta odbočuje hned za cedulí
        g.at(W / 2 - 0.62, 0.53, 0.07, g => {
          g.at(-0.1, -0.05, 0, g => g.box(0.5, 0.1, 0.012, '#dfd7c0'));
          for (const q of [-1, 1]) g.at(0.1, 0, 0, g => (g.rz(q * 0.75 + Math.PI), g.at(0.13, -0.05, 0, g => g.box(0.32, 0.1, 0.012, '#dfd7c0'))));
        });
        // rez stéká od šroubů
        for (const q of [-1, 1]) g.at((q * W) / 3, 0.3, 0.06, g => g.box(0.07, 0.5 * r.f(0.5, 1), 0.012, '#6d4630', { j: 0.2 }));
      });
    },
    Math.PI
  );
  const c = new GB(seed + 1),
    X = (z: number) => x - 5.4 + Math.sin(z * 0.045 + seed) * 2.2 - Math.sin(seed) * 2.2,
    K = mis('#4a4238', '#a4adb6'),
    H = mis('#57523f', '#b9c2ca');
  for (let z = 3.4; z < 92; z += 2.6)
    for (const [a, b, col] of [
      [-1.9, -0.9, H],
      [-0.9, -0.3, K],
      [-0.3, 0.3, H],
      [0.3, 0.9, K],
      [0.9, 1.9, H]
    ] as [number, number, string][]) {
      const p = (d: number, z: number): V3 => [X(z) + d, Math.max(0.03, Y(X(z) + d, z) + 0.06), z];
      c.quad(p(a, z), p(a, z + 2.6), p(b, z + 2.6), p(b, z), col);
    }
  return [kus(g, { snih: s * 0.6 }), kus(c, { snih: 0, stin: false })];
}
