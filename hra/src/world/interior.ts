// Patro domu: místnosti z půdorysu, zdi, dveře, nábytek. Data (Level) i modely. Místnost = 2 modely (podlaha+nábytek, zadní zdi).
import { byty as bytyOsudu, osudDomu } from './osud';
import { zvonek } from '../data/jmena';
import * as THREE from 'three';
import { GB, Odlitek } from '../render/geo';
import { pust } from '../render/uklid';
import { wmat, WMat } from '../render/materials';
import { rng, Rng, hash, lerp } from '../core/rng';
import { clamp } from '../core/state';
import { Bld, FH } from './panelak';
import { RT, Tpl, runs, hasWindow } from './plan';
import { paprsky, svitDoMistnosti, denniTik, type Okno } from './paprsky';
import { Box, Level, P2, Door, E_WALL, E_SHUT, E_OPEN, E_WIN, E_LOCK, E_MRIZ } from './level';
import { kresliMriz, mrizoveKridlo, mrizoveOkno, ROZESTUP, zaMrizi } from './mrize';
import type { Pamet } from '../game/pamet';
import { addProp, PROPS, PropKind, LIGHTS } from './props';
import { entU } from './estate';
import { hloubkaV, jeByty, jeDum, patro, podVchodem } from './domy';
import { kusSkaly, podlaha, povrchDomu, stena, TAPETY } from './povrchy';
import { zaridVez } from './moskva-vez';
import { zaridMetro } from './moskva-metro';
import { eskalatoryDolu, jeVestibul, kresliVestibul, sachtaZOci } from './metro-vestibul';
import { kresliP, skalaP, zaridP } from './podzemi';
import type { DruhP } from '../data/podzemi';
import { DOPLNKY, PO, ZARIZENI, type Zar } from './zarizeni';
import { bytVeze, doplnVerejnou, kroky, maPodoby, vysilani, zaridBytVeze, zaridVerejnou } from './zarizeni-verejne';
import { hlavniVec, vyjevyPatra, type Vyjev, type VyjevyMesta } from './vyjevy';
import { doplnDum, najemnik, najemnikDomu, NASTENNE, stopyStavu, stylNajemnika, vsem, zaridMisto, zaridPokoj } from './najemnici';
import { BIDA, DVOJI, LUXUS, stupenB } from '../data/bohatstvi';
import { podlahaBytu, proMistnost, Stav, StylBytu, stylBlaha, stylBytu, SVETLE, tapeta, zaves } from './stylbytu';
import { BYDLELI } from '../data/najemnici';
import { MISTA, type DruhMista } from '../data/vzpominky';
import type { Lamp } from '../render/engine';
import { MUSTEK, oknaVagonu, VAG_L, vlakTed } from '../data/vagony';
import { vybavaUvnitr } from './vlak-vnitrek';
import { plastVlaku } from './vlak-plast';
import { OTEVRENE } from './vozy-pancir';
import { stupen } from '../data/tuning';
import { sachta } from './sachta';
import { postavOci, zadekDveri, type ProOci } from './stropy';
import { kresliPodestu, planPodesty, type Podesta } from './podesta';
import { bezPricek, dilyHaly, HalaO, kresliHalu, tocHalu, Vnitrek, zaridHalu } from './hala';
/** Co do domu, který si lidé zrovna postavili, nepatří. */
const ZPUSTLE = new Set<string>(['sut', 'sut_velka', 'ohorely']);
/** Z čeho se bere rovnou, co je na tom vidět: po vybrání zůstanou holé háky a holé pytle. */
export const VISI_NA = new Set(['p_maso', 'p_houby']);
/** Místnosti s jednou hlavní věcí: kotelna bez kotle a bar bez pultu by nebyly k poznání. */
const PODLE_CEHO = new Set(['kotle', 'prepazky', 'turbiny', 'bazen', 'lazen', 'recepce', 'herna', 'bar', 'sal']);
export interface Room {
  id: number;
  ch: string;
  type: RT;
  flat: number;
  cells: P2[];
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  seen: boolean;
}
/** Kdo v bytě bydlel: klíč do BYDLELI, z něj se bere i to, co se tu najde. */
export type Theme = string;
/** Barva světlejší nebo tmavší. */
const stin = (c: string, k: number) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.min(255, Math.round(parseInt(c.slice(i, i + 2), 16) * k))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
/** Dveře obité koženkou: polštářky v kosočtverci, cvočky, mosazné číslo, klika a kukátko. */
function kozenka(g: GB, c: string) {
  const sl = 4,
    ra = 9,
    w = 0.74 / sl,
    h = 1.84 / ra;
  for (let j = 0; j < ra; j++)
    for (let i = 0; i < sl; i++) {
      const x = -0.37 + i * w,
        y = 0.1 + j * h,
        mx = x + w / 2,
        my = y + h / 2,
        z = 0.03,
        v = 0.062;
      // čtyři strany polštářku: horní světlejší, spodní ve stínu
      g.tri([x, y, z], [x + w, y, z], [mx, my, v], stin(c, 0.66), { j: 0.02 });
      g.tri([x + w, y, z], [x + w, y + h, z], [mx, my, v], stin(c, 0.85), { j: 0.02 });
      g.tri([x + w, y + h, z], [x, y + h, z], [mx, my, v], stin(c, 1.6), { j: 0.02 });
      g.tri([x, y + h, z], [x, y, z], [mx, my, v], stin(c, 1.1), { j: 0.02 });
    }
  for (let j = 0; j <= ra; j++) for (let i = 0; i <= sl; i++) Q(g, -0.382 + i * w, 0.088 + j * h, -0.358 + i * w, 0.112 + j * h, 0.05, '#c9a24a');
  Q(g, -0.1, 1.55, 0.1, 1.66, 0.075, '#d8b45a');
  Q(g, -0.025, 1.4, 0.025, 1.45, 0.078, '#1a1712');
  g.at(0.33, 0.98, 0.07, g => g.box(0.06, 0.16, 0.03, '#c9a24a'));
  g.at(0.29, 1.0, 0.1, g => g.box(0.15, 0.028, 0.022, '#e0bf66'));
}
/** Oprýskané místo: pod barvou `c` je vidět dřevo, na okraji stín odchlíplého nátěru. */
function supina(g: GB, r: Rng, c: string, drevo: string, x: number, y: number, w: number, v: number) {
  const L: [number, number][] = [
      [x, y + v * r.f(0.1, 0.4)],
      [x + w * r.f(0.2, 0.5), y],
      [x + w * r.f(0.75, 1), y + v * r.f(0, 0.2)],
      [x + w, y + v * r.f(0.45, 0.75)],
      [x + w * r.f(0.55, 0.8), y + v],
      [x + w * r.f(0.05, 0.3), y + v * r.f(0.75, 0.95)]
    ],
    [mx, my] = [x + w / 2, y + v / 2],
    vejir = (k: number, z: number, b: string, dy = 0) => {
      const P = L.map(([a, q]) => [mx + (a - mx) * k, my + (q - my) * k + dy] as const);
      for (let i = 1; i < P.length - 1; i++) g.tri([P[0][0], P[0][1], z], [P[i][0], P[i][1], z], [P[i + 1][0], P[i + 1][1], z], b, { j: 0.05 });
    };
  vejir(1.12, 0.0385, stin(c, 0.62), 0.006);
  vejir(1, 0.04, drevo);
  vejir(0.55, 0.0415, stin(drevo, 0.86), -v * 0.08);
}
/** Odřené dveře v chudém domě: z barvy zbyly cáry, dole prkno přes díru, po štítku a zvonku jen stopa a dráty. */
function odrene(g: GB, h: number, c: string) {
  const r = rng(h);
  for (let i = 0; i < 9; i++)
    supina(g, r, c, i % 3 ? '#8a7859' : '#6f6048', r.f(-0.39, 0.12), 0.5 + i * 0.15 + r.f(-0.05, 0.05), r.f(0.12, 0.27), r.f(0.1, 0.24));
  // praskliny ve dřevě
  for (let i = 0; i < 3; i++) {
    const x = r.f(-0.3, 0.28),
      y = r.f(0.55, 1.2);
    g.tri([x, y, 0.043], [x + 0.016, y + 0.02, 0.043], [x + r.f(-0.03, 0.04), y + r.f(0.4, 0.7), 0.043], '#231c15');
  }
  Q(g, -0.1, 1.53, 0.1, 1.63, 0.044, '#a6936c');
  Q(g, 0.2, 1.36, 0.27, 1.43, 0.044, '#2b241d');
  g.push().t(0.24, 1.33, 0.05).rz(0.2);
  g.box(0.012, 0.12, 0.012, '#8a3a2a');
  g.pop();
  for (const [y, u] of [
    [0.12, r.f(-0.05, 0.05)],
    [0.36, r.f(-0.07, 0.07)]
  ]) {
    g.push().t(0, y, 0.05).rz(u);
    g.box(0.8, 0.14, 0.024, y < 0.2 ? '#7d6848' : '#8f7a57');
    for (const x of [-0.35, 0.35]) Q(g, x - 0.013, 0.057, x + 0.013, 0.083, 0.014, '#2c2a28');
    g.pop();
  }
}
/** Skromný byt: barva se loupe kolem kliky a u spodního rohu, jinak drží. */
function loupane(g: GB, h: number, c: string) {
  const r = rng(h),
    drevo = '#83704f';
  supina(g, r, c, drevo, 0.12, 0.8, 0.19, 0.24);
  supina(g, r, c, drevo, -0.41, 0.02, 0.24, 0.26);
  supina(g, r, c, drevo, r.f(-0.3, 0), r.f(1.15, 1.35), 0.1, 0.12);
  // okopaný spodek
  Q(g, -0.12, 0.13, 0.16, 0.148, 0.043, stin(c, 0.5));
  Q(g, 0, 0.19, 0.24, 0.205, 0.043, stin(c, 0.55));
}
/** Slušný byt: lakované dveře s lištami, mosazné kukátko, štítek a opečovávané kování. */
function dobre(g: GB, c: string) {
  const M = '#d2ab4e';
  for (const [a, b] of [
    [0.16, 0.87],
    [1.03, 1.87]
  ]) {
    Q(g, -0.35, a, 0.35, a + 0.022, 0.046, stin(c, 1.7));
    Q(g, -0.35, b - 0.022, 0.35, b, 0.046, stin(c, 1.9));
    Q(g, -0.35, a, -0.328, b, 0.046, stin(c, 1.5));
    Q(g, 0.328, a, 0.35, b, 0.046, stin(c, 0.7));
  }
  // mosazný plech dole, ať se neokopou
  Q(g, -0.38, 0.03, 0.38, 0.13, 0.047, '#a98a45');
  Q(g, -0.1, 1.62, 0.1, 1.72, 0.05, M);
  Q(g, -0.045, 1.44, 0.045, 1.53, 0.05, M);
  Q(g, -0.022, 1.463, 0.022, 1.507, 0.053, '#14110d');
  g.at(0.335, 0.98, 0.06, g => g.box(0.06, 0.2, 0.025, M));
  g.at(0.29, 1.0, 0.09, g => g.box(0.15, 0.028, 0.022, '#e0bf66'));
}
export interface Flat {
  n: number;
  no: number;
  theme: Theme;
  name: string;
  brick: boolean;
  lock: number;
  /** byl zazděný a hráč ho otevřel */ odzdeno?: boolean;
  /** měl být zazděný, jenže hráče sem někdo poslal */ ceka?: boolean;
  /** co z něj vyrostlo pro ostatní (data/vzpominky.ts) */ misto?: string;
  /** jak si jeho lidé žili: 0 bída až 4 zámožný (data/bohatstvi.ts) */ bl: number;
  /** jak je vymalovaný a co se s ním stalo */ styl: StylBytu;
}
export interface Put extends Pamet {
  k: PropKind;
  x: number;
  z: number;
  ry: number;
  seed: number;
  on?: boolean;
  broken?: boolean;
  room: number;
  box?: string;
  /** televize: 1 = hráč ji zapnul, 0 = vypnul; jinak na ni nesáhl */ zap?: 0 | 1;
  /** opravená stanice po někom cizím: do zásuvek se ještě nikdo nepodíval */ plny?: 1;
}
/** Dlaždice, na kterých věc stojí: levý horní roh a rozměry po otočení. */
export function obrys(p: Pick<Put, 'k' | 'x' | 'z' | 'ry'>) {
  const d = PROPS[p.k],
    sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d;
  return { x: Math.round(p.x - w / 2), z: Math.round(p.z - h / 2), w, d: h };
}
/** Kam se jde, když hráč na věc klikne: ke kterémukoliv jejímu dílu. Postel i gauč mají dva a jeden bývá zastavěný. */
export function dlazdiceVeci(p: Pick<Put, 'k' | 'x' | 'z' | 'ry'>): P2[] {
  const o = obrys(p),
    T: P2[] = [];
  for (let j = 0; j < o.d; j++) for (let i = 0; i < o.w; i++) T.push([o.x + i, o.z + j]);
  return T;
}
export interface Seat {
  x: number;
  z: number;
  ry: number;
  room: number;
  tv: boolean;
  /** dlaždice, které sedačka zabírá */ m: [x: number, z: number, w: number, h: number];
  /** kde přesně na ní člověk sedí, když to není střed dlaždice */ px?: number;
  pz?: number;
}
const PAPER: [string, string, string][] = [
  ['#8f7a54', '#84704b', '#6d5434'],
  ['#75805f', '#6a7555', '#8f8a5a'],
  ['#8a5f50', '#7f5447', '#a98a62'],
  ['#66768a', '#5c6b7e', '#8d95a0'],
  ['#947f68', '#897460', '#6b4f42'],
  ['#7d6a78', '#72606d', '#a58c8c'],
  ['#a08a58', '#957f50', '#7a4a34']
];
const Q = (g: GB, x0: number, y0: number, x1: number, y1: number, z: number, c: string, sh?: [number, number, number, number], j = 0.06) =>
  g.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, { j }, sh);
/** Číslo bytu: běží průběžně od prvního vchodu, jako v opravdovém paneláku. `sec` a `f` od nuly, `n` je 1 nebo 2. */
export const flatNo = (floors: number, sec: number, f: number, n: number) => sec * floors * 2 + f * 2 + n;
/** Barva okna, za kterým běží televize. */
export const MODRA = 0x7db8ff;
/** Hoří, jen když tu někdo je a přikládá. */
export const OHNE = new Set<string>(['kamna', 'kamna_plech', 'pec_ruska', 'kotel_kuchyn', 'kotel_parni', 'ohniste_jurta']);
/** Bez proudu v domě nesvítí ani doma. */
const ELEKTRO = new Set<string>(['lampa', 'lampicka', 'televize', 'lednicka']);
/** Doma svítí vždycky, když jde proud: nikdo je tam nevypíná, tak se tma z prvních dnů nesmí zapsat napořád. */
const LAMPY = new Set<string>(['lampa', 'lampicka', 'lednicka']);
const ODSTUP: Record<string, number> = { svicka: 0 };
/** Věci, u kterých hráč něco dělá: musí se k nim dát dojít stejně jako ke skříním a bednám. */
/** Vysoké, ale tenké: okno za nimi je pořád vidět. */
const TENKE = new Set<string>(['kvetina', 'citronik', 'palma', 'stromek', 'lampa', 'vesak', 'panna', 'stojan']);
const KE_KTEREMU = new Set<string>(['p_zebrik', 'p_agregat', 'p_cerpadlo', 'kamna', 'prijimac', 'svicka', 'vysilacka', 'ponk', 'postel']);
/** Co se používá zepředu: zásuvky, dvířka ani kohout nepatří čelem do zdi a nic se před ně nestaví. */
const ZEPREDU = new Set<string>(
  (
    'psaci_stul pult umyvadlo zachod linka sporak kamna kamna_plech pec_ruska ponk lednice skrin kartoteka regal_knihy knihovna skrin_leky ' +
    'kotel_kuchyn siciak piano recepce prepazka salovy_pocitac radiostena tabule televize botnik trezor trezor_velky skrinky kotel_parni'
  ).split(' ')
);
const STOLY = [
  'stul',
  'kuch_stul',
  'stul_dlouhy',
  'psaci_stul',
  'pult',
  'stul_prostreny',
  'sachy_stolek',
  'hodinar_stul',
  'siciak',
  'rysovaci_prkno'
];
/** Co k čemu patří: židle ke stolu a čelem k němu, lampa nad operační stůl, kapačka k lůžku. */
const K_CEMU: Record<string, string[]> = {
  zidle: STOLY,
  kreslo: ['psaci_stul', 'pult', 'sachy_stolek'],
  lampa_operacni: ['operacni_stul'],
  kapacka: ['operacni_stul', 'luzko']
};
/** U čeho se sedí jen z jedné strany. */
const JEN_ZEPREDU = new Set(['psaci_stul', 'pult', 'hodinar_stul', 'siciak', 'rysovaci_prkno']);
/** Omítka sahá 6 cm do místnosti. O kolik kus popotáhnout, aby jeho záda (koberec, zrcadlo, police) nezmizela v ní. */
export function odZdi(k: PropKind) {
  if (k in ODSTUP) return ODSTUP[k];
  const g = new GB(1);
  addProp(g, k, 1, {});
  let z = 9;
  for (let i = 2; i < g.pos.length; i += 3) z = Math.min(z, g.pos[i]);
  return (ODSTUP[k] = Math.max(0, Math.min(0.08, 0.066 - PROPS[k].d / 2 - z)));
}
/** Svíčky a to, co svítí samo od sebe. */
const SAMO = new Set<string>(['lucerna_hak', 'svicky', 'svicny', 'oltar', 'ikonostas', 'mihrab', 'zila_ruda']);
/** Místnosti, kde hoří svíčky. */
const SVICE = new Set<string>(['oltar', 'krypta', 'poklad', 'mihrab']);
/** Jeden kus nábytku má pár podob, a ty se modelují jen jednou: další patro s nimi stojí hned. */
const PODOB = 7,
  STROP = 7e6,
  odlitky = new Map<string, Odlitek>();
let cisel = 0;
function odlitek(k: PropKind, seed: number, on?: boolean, broken?: boolean, txt?: string, st = 0, strop = false): Odlitek {
  const s = 1 + (seed % PODOB),
    klic = `${k}${s}${on ? '*' : on === undefined ? '' : '-'}${broken ? '!' : ''}${st > 1 ? '^' + st : ''}${strop ? '|' : ''}${txt ?? ''}`;
  let o = odlitky.get(klic);
  if (o) {
    // naposledy použité na konec, zapomíná se od začátku
    odlitky.delete(klic);
    odlitky.set(klic, o);
    return o;
  }
  const g = new GB(s * 7919);
  addProp(g, k, s * 7919, { on, broken, txt, st, strop });
  o = g.odlij();
  odlitky.set(klic, o);
  cisel += o.p.length * 3.3;
  for (const [i, q] of odlitky) {
    if (cisel < STROP || i === klic) break;
    cisel -= q.p.length * 3.3;
    odlitky.delete(i);
  }
  return o;
}
/** Věc prožila totéž co byt: ohořelá zčerná, ve vymrzlém bytě na ní shora leží jinovatka. */
function zestarni(o: Odlitek, stav: Stav | undefined, y: number) {
  if (stav !== 'ohen' && stav !== 'led') return;
  const { p, n } = o,
    c = (o.c = o.c.slice());
  for (let i = 0; i < p.length; i += 3) {
    const h = p[i + 1] - y;
    if (stav === 'ohen') {
      const k = 0.2 + 0.16 * Math.abs(Math.sin(p[i] * 5 + p[i + 2] * 7)) + (h < 0.12 ? 0.25 : 0);
      for (let q = 0; q < 3; q++) c[i + q] *= k;
    } else {
      const k = Math.max(0, n[i + 1]) * 0.62 + 0.14;
      c[i] += (0.42 - c[i]) * k;
      c[i + 1] += (0.52 - c[i + 1]) * k;
      c[i + 2] += (0.6 - c[i + 2]) * k;
    }
  }
}
export class Floor {
  lvl: Level;
  rooms: Room[] = [];
  flats: Flat[] = [];
  map: Int16Array;
  puts: Put[] = [];
  seats: Seat[] = [];
  lamps: (Lamp & { room: number })[] = [];
  up?: { at: P2; tiles: P2[] };
  down?: { at: P2; tiles: P2[] };
  /** druhé schody, které nahoru jen vypadají */ jine?: { at: P2; tiles: P2[] };
  /** společná podesta mezi rameny; věž a metro mají schody po svém */ podesta?: Podesta;
  /** přesná místa věcí, na kterých ve věži záleží */ body?: Record<string, [x: number, z: number, ry: number]>;
  exit?: P2[];
  root = new THREE.Group();
  private mr: WMat[] = [];
  private mw: WMat[] = [];
  /** čela vagonů: materiál zvlášť, aby šla snížit sama */ private mc: Record<number, WMat> = {};
  /** mříže cely: je skrz ně vidět, a tak se před hráčem neřežou jako zeď. Klíč je cela, `ch` chodba před ní */ private mz: Record<
    number,
    { m: WMat; ch: number }
  > = {};
  private leaf = new Map<Door, { o: THREE.Object3D; a: number }>();
  keep = new Set<number>();
  cur = -1;
  y: number;
  r: Rng;
  U: number;
  t: Tpl;
  side: 0 | 1;
  private geo: { g: GB; w: GB }[] = [];
  /** druhá generace: nové vnitřky a podzemí */ nova: boolean;
  /** dvojice místností bez zdi */ private volne = new Set<string>();
  /** dlaždice, nad kterými něco visí na zdi */ private visi = new Set<number>();
  /** patro s byty (ne škola ani sklep) */ byty = false;
  /** někdo probořil zeď k sousedům */ private dira?: { x: number; z: number; s: 'N' | 'W' };
  /** schody stoupají dozadu, od vchodu pryč */ zpet = false;
  /** co se tu naposledy dělo: jedna místnost a jedna věta */ vyjev?: { v: Vyjev; room: number };
  /** co by se sem hodilo, kdyby se první volba nevešla */ private nahradni: { v: Vyjev; room: number }[] = [];
  /** stroje v patře přestavěném na halu */ hala?: Vnitrek;
  okna: Okno[] = [];
  private pr: ReturnType<typeof paprsky>[] = [];
  constructor(
    public b: Bld,
    public sec: number,
    public f: number,
    seed: number,
    public o: {
      fixed?: Record<number, Put[]>;
      own?: Set<number>;
      gone?: Record<string, number>;
      /** teď, v minutách hry */ ted?: number;
      kraj?: string;
      /** bohatství města, −1 až 1 */ bl?: number;
      /** byt, ve kterém hra začala */ prvni?: (flat: number) => boolean;
      /** jak vysoko je na oknech sníh z velké vánice, 0–1 */ snih?: number;
      /** město svítí, proud jde do každé zásuvky */ proud?: boolean;
      /** co stojí na kartonu, který visí v okénku staré nádražní pokladny */ karton?: string;
      /** plán tohohle města na zeď radnice: velikost a domy, ve kterých už někdo byl nebo se v nich svítí */ plan?: string;
      /** co je dnes ráno v přepravce ve skleníku: „okurky:2,brambory:2“ */ sklizen?: string;
      /** kde na plánu v krytu svítí výlez a domov: '0.31,0.62;0.5,0.4' */ svetla?: string;
      /** podzemí pod městem: jde agregát, je odčerpáno, je hráčovo srdce */ pz?: { sv?: 1; vo?: 1; sr?: 1 };
      /** v hráčově bytě ještě nejde proud: lampy jsou tmavé */ bezProudu?: boolean;
      /** agregát doma má z čeho běžet */ agregat?: boolean;
      /** venku je na topení */ zima?: boolean;
      /** ve kterém bytě tohohle patra stojí zatopená kamna; 0 = na jiném patře, undefined = ve všech */ ohenV?: number;
      /** čím svítí okno bytu: teplá = lidé, MODRA = televize, nic = tma */ svetlo?: (flat: number) => number | undefined;
      /** hoří hráčova kamna? */ topi?: boolean;
      /** dům, který hráč postavil: ve kterém bytě ještě nikdo nebydlí */ novy?: (flat: number) => boolean;
      /** veřejný dům, který postavili hráčovi lidé: je zařízený a uklizený, nic se v něm nerozpadá a není v něm co hledat */ zije?: boolean;
      /** co o výjevech na patře rozhodlo město */ vyjevy?: VyjevyMesta;
      /** svíčka za oknem prázdného bytu: dlaždice, natočení a přesné místo */ svicka?: { p: [number, number, number, number, number]; on: boolean };
      /** maják na střeše věže svítí */ sviti?: boolean;
      /** hráč dal vchodu televizor */ tv?: boolean;
      /** v domě je výtah: jede, nebo stojí */ vytah?: boolean;
      /** co na chodbě zůstalo po lidech z vlaku */ poVlaku?: { lucerna?: boolean; krida?: boolean };
      /** stupeň vybavení domova, které hráč postavil: od druhého je na něm vidět, co přibylo */ stupen?: (flat: number, p: Put) => number;
      /** ve kterých místnostech bytu stojí palandy hráčových lidí a jestli v nich někdo spí */ palandy?: (flat: number) => [string, boolean][];
      bydli?: (flat: number) => boolean;
      /** byt, který jeho obyvatel otevřel ostatním: co v něm je */ misto?: (flat: number) => string | undefined;
      /** patro přestavěné na halu */ hala?: HalaO;
      /** schránka, kterou už hráč vybral do dna */ prazdne?: (id: string) => boolean;
    } = {}
  ) {
    const r = (this.r = rng(hash([seed, b.id, sec, f].join('/')))),
      t0 = b.styl ? patro(b, sec, f) : b.tpl[sec],
      t = (this.t = o.hala ? bezPricek(t0, f === 0, b.styl ? jeByty(b) : !b.name && b.kind !== 'kotelna') : t0),
      tw = t.rows[0].length,
      // sklep pod svým vchodem leží přesně pod ním, ostatní podzemí má vlastní místo
      hlub = f < 0 && !podVchodem(b, f),
      D = hlub ? t.rows.length : b.D,
      U = (this.U = hlub ? 0 : b.tpl.slice(0, sec).reduce((a, q) => a + q.rows[0].length, 0)),
      dir = (this.side = hlub ? 0 : b.dir);
    this.nova = !!b.styl;
    for (const v of t.volne || []) this.volne.add(v).add(v[1] + v[0]);
    const flats = (this.byty = !o.hala && (b.styl ? jeByty(b) && f >= 0 : !b.name && b.kind !== 'kotelna'));
    this.y = f > 0 ? f * FH + (b.y0 || 0) : 0.07 + (f === 0 ? b.y0 || 0 : 0);
    const L = (this.lvl = dir ? new Level('patro', b.x, b.z + b.L - U - tw, D, tw, this.y) : new Level('patro', b.x + U, b.z, tw, D, this.y));
    L.id = [b.id, sec, f].join('/');
    const W = L.w,
      H = L.h;
    this.map = new Int16Array(W * H).fill(-1);
    const at = (x: number, z: number) => {
      if (!L.in(x, z)) return '';
      const X = x - L.ox,
        Z = z - L.oz;
      return dir ? t.rows[X][tw - 1 - Z] : t.rows[Z][X];
    };
    for (let z = L.oz; z < L.oz + H; z++)
      for (let x = L.ox; x < L.ox + W; x++) {
        if (this.map[L.i(x, z)] >= 0) continue;
        const ch = at(x, z),
          R: Room = {
            id: this.rooms.length,
            ch,
            type: t.map[ch],
            flat: ch === '0' ? 0 : !flats ? 1 : ch === ch.toUpperCase() ? 1 : 2,
            cells: [],
            x0: 1e9,
            z0: 1e9,
            x1: -1,
            z1: -1,
            seen: false
          },
          st: P2[] = [[x, z]];
        this.map[L.i(x, z)] = R.id;
        while (st.length) {
          const [a, c] = st.pop()!;
          R.cells.push([a, c]);
          R.x0 = Math.min(R.x0, a);
          R.z0 = Math.min(R.z0, c);
          R.x1 = Math.max(R.x1, a + 1);
          R.z1 = Math.max(R.z1, c + 1);
          for (const [p, q] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ])
            if (at(a + p, c + q) === ch && this.map[L.i(a + p, c + q)] < 0) {
              this.map[L.i(a + p, c + q)] = R.id;
              st.push([a + p, c + q]);
            }
        }
        this.rooms.push(R);
      }
    // zdi a okna
    for (let z = L.oz; z < L.oz + H; z++)
      for (let x = L.ox; x < L.ox + W; x++) {
        const c = at(x, z),
          n = at(x, z - 1),
          w = at(x - 1, z);
        if (c !== n && !this.volne.has(c + n)) L.setEdge(x, z, 'N', zaMrizi(t.map[c], t.map[n]) ? E_MRIZ : E_WALL);
        if (c !== w && !this.volne.has(c + w)) L.setEdge(x, z, 'W', zaMrizi(t.map[c], t.map[w]) ? E_MRIZ : E_WALL);
        L.mrize ||= L.edge(x, z, 0, -1) === E_MRIZ || L.edge(x, z, -1, 0) === E_MRIZ;
        if (t.map[c] === 'skala' || t.map[c] === 'p_zem') L.solid[L.i(x, z)] = 1;
        // nad dírou v podlaze je vidět na druhou stranu, jen se přes ni nechodí
        if (t.map[c] === 'v_dira') L.solid[L.i(x, z)] = L.low[L.i(x, z)] = 1;
      }
    // zdi, které hráč probořil
    for (const k of Object.keys(o.gone || {})) {
      const q = k.split('|');
      if (q[0] === 'zed' && q[1] === L.id) L.setEdge(+q[2], +q[3], q[4] as 'N' | 'W', 0);
    }
    const front = f === 0 ? entU(t) : 0;
    if (f === 0) {
      const us = [Math.floor(front) - 1, Math.floor(front)];
      this.exit = us.map(u => (dir ? ([L.ox + W - 1, L.oz + tw - 1 - u] as P2) : ([L.ox + u, L.oz + H - 1] as P2)));
      this.exit.forEach(p => this.keep.add(L.i(...p)));
    }
    // dveře
    const pairs: [string, string][] = flats ? [] : t.doors.filter(d => d[1] !== '!').map(d => [d[0], d[1]]);
    if (flats) {
      const has = (c: string) => this.rooms.some(q => q.ch === c);
      if (t.doors.length) for (const d of t.doors) pairs.push([d[0], d[1]]);
      else for (const c of 'LBDKTlbdkt') if (has(c)) pairs.push([c < 'a' ? 'H' : 'h', c]);
      if (has('q') && !t.doors.length) pairs.push(['q', 'r'], ['q', 'z']);
      for (const c of 'qhH') if (has(c)) pairs.push(['0', c]);
    }
    this.planSchodu();
    // výtah má na všech patrech totéž místo: dveře se mu vyhnou a nic se před něj nepostaví
    const sa = o.vytah !== undefined && f >= 0 ? sachta(b, sec) : null,
      vytah: P2 | null = sa && (dir ? [L.ox + sa.r, L.oz + tw - 1 - sa.c] : [L.ox + sa.c, L.oz + sa.r]);
    const sch = new Set(
      this.nova ? [...[this.up, this.down, this.jine].flatMap(q => q?.tiles ?? []), ...this.radaPodesty()].map(p => L.i(...p)) : []
    );
    for (const [a, c] of pairs) {
      const cand: { x: number; z: number; side: 'N' | 'W'; s: number }[] = [];
      for (let z = L.oz; z < L.oz + H; z++)
        for (let x = L.ox; x < L.ox + W; x++)
          for (const s of ['N', 'W'] as const) {
            const p = at(x, z),
              q = s === 'N' ? at(x, z - 1) : at(x - 1, z);
            if (!(p === a && q === c) && !(p === c && q === a)) continue;
            if (sch.size && (sch.has(L.i(x, z)) || sch.has(s === 'N' ? L.i(x, z - 1) : L.i(x - 1, z)))) continue;
            let ends = 0;
            for (const e of [-1, 1]) {
              const p2 = s === 'N' ? at(x + e, z) : at(x, z + e),
                q2 = s === 'N' ? at(x + e, z - 1) : at(x - 1, z + e);
              if (p2 !== p) ends++;
              if (q2 !== q) ends++;
            }
            // vlakem vede ulička podél oken do uličky, druhá řada patří palandám a nádržím
            cand.push({ x, z, side: s, s: b.kind === 'souprava' ? +(z === L.oz + 2) : r() + (ends ? 0 : 0.6) });
          }
      if (!cand.length) continue;
      const jinde = vytah
        ? cand.filter(
            p =>
              !(p.x === vytah[0] && p.z === vytah[1]) &&
              !(p.side === 'N' ? p.x === vytah[0] && p.z - 1 === vytah[1] : p.x - 1 === vytah[0] && p.z === vytah[1])
          )
        : cand;
      const e = (jinde.length ? jinde : cand).sort((p, q) => q.s - p.s)[0],
        ra = this.map[L.i(e.x, e.z)],
        rb = this.map[L.i(e.side === 'N' ? e.x : e.x - 1, e.side === 'N' ? e.z - 1 : e.z)],
        byt = flats && a === '0',
        d: Door = {
          id: L.id + ':' + L.doors.length,
          x: e.x,
          z: e.z,
          side: e.side,
          kind: byt ? 'byt' : 'vnitrni',
          flat: c === '0' || a === '0' ? (c === 'H' ? 1 : 2) : this.rooms[ra].flat,
          a: ra,
          b: rb,
          open: false,
          lock: 0
        };
      if (zaMrizi(t.map[a], t.map[c])) d.mriz = L.mrize = true;
      L.doors.push(d);
      this.keep.add(L.i(e.x, e.z));
      this.keep.add(L.i(e.side === 'N' ? e.x : e.x - 1, e.side === 'N' ? e.z - 1 : e.z));
    }
    // kde mezi místnostmi není zeď, tam musí zůstat kudy projít, jako by tam byly dveře
    for (const v of t.volne || []) {
      const M: [number, number][] = [];
      for (let z = L.oz; z < L.oz + H; z++)
        for (let x = L.ox; x < L.ox + W; x++)
          for (const [a, q] of [
            [1, 0],
            [0, 1]
          ])
            if ([at(x, z) + at(x + a, z + q), at(x + a, z + q) + at(x, z)].includes(v)) M.push([L.i(x, z), L.i(x + a, z + q)]);
      M.slice(M.length >> 1, (M.length >> 1) + 2).forEach(p => p.forEach(i => this.keep.add(i)));
    }
    for (const n of [1, 2])
      if (this.rooms.some(q => q.flat === n)) {
        const own = o.own?.has(n),
          no = flatNo(b.floors, sec, f, n),
          // nájemník má vlastní náhodu: komu byt patří, se nesmí změnit s tím, co hráč udělá s patrem
          rn = rng(hash([seed, b.id, no, 'nájemník'].join('/'))),
          pokoju = this.rooms.filter(q => q.flat === n && ['obyvak', 'loznice', 'detsky', 'pokoj', 'garsonka'].includes(q.type)).length,
          // první byt je hráčův odjakživa; do ostatních se nastěhoval po někom a vymalováno tam zůstalo
          prvni = own && !!o.prvni?.(n),
          kdo = prvni
            ? 'zaklad'
            : flats
              ? najemnik(b, seed, no, o.kraj || '', rn, pokoju)
              : this.nova && jeDum(b)
                ? najemnikDomu(o.kraj || '', rn)
                : 'prazdny',
          misto = own ? undefined : o.misto?.(n),
          th = own ? 'zaklad' : kdo,
          zed = !own && flats && f > 0 && r.ch(0.16) && !o.novy,
          ceka = zed && !!o.gone?.['byt|' + [b.id, sec, f, n].join('/')],
          brick = zed && !ceka && !misto,
          bl = prvni || !(flats || jeDum(b)) ? 2 : stupenB(o.bl || 0, kdo, rng(hash([seed, b.id, no, 'blaho'].join('/')))(), b.kind);
        this.flats.push({
          n,
          no,
          theme: th,
          bl,
          // vlastní náhoda: vymalováno zůstane stejně, ať se bytu stane cokoliv a i když se do něj hráč nastěhuje
          styl: stylBytu(rng(hash([seed, b.id, no, 'tapety'].join('/'))), b.styl || '', {
            ...stylBlaha(bl, rng(hash([seed, b.id, no, 'malba'].join('/')))),
            ...stylNajemnika(kdo),
            stav: own || misto || !flats ? 'ok' : this.coSeStalo(rn, n, th)
          }),
          name: zvonek(o.kraj || '', r()),
          brick,
          ceka,
          misto,
          lock: own || o.zije || o.novy?.(n) ? 0 : (r.w({ 0: 34, 1: 34, 2: 22, 3: 10 }) as any) * (misto ? 0 : 1)
        });
      }
    for (const d of L.doors) {
      const fl = this.flats.find(q => q.n === d.flat);
      if (d.kind === 'byt' && fl) {
        d.lock = fl.lock;
        d.brick = fl.brick && !o.gone?.['cihly|' + d.id];
        if (d.brick !== fl.brick) {
          fl.brick = false;
          fl.odzdeno = true;
          d.lock = fl.lock = 0;
        }
        d.no = fl.no;
        if (o.own?.has(d.flat)) d.open = false;
      } else if (d.kind === 'vnitrni') d.open = flats ? r.ch(0.45) : r.ch(0.3);
      L.setEdge(d.x, d.z, d.side, d.brick ? E_WALL : d.open ? E_OPEN : d.kind === 'byt' && !o.own?.has(d.flat) ? E_LOCK : E_SHUT);
    }
    if (flats && !o.novy) this.probor(seed);
    // okna: zadní a boční vnější zdi podle úseků místností
    const mark = (R: { a: number; b: number; type: RT }, put: (i: number) => void) => {
      if (!hasWindow(R.type)) return;
      const w = R.b - R.a,
        n = w >= 6 ? 2 : 1;
      for (let k = 0; k < n; k++) {
        const c = R.a + (w * (k + 0.5)) / n;
        put(Math.floor(c - 0.5));
        if (w >= 4) put(Math.floor(c + 0.5));
      }
    };
    // do jurty jde světlo shora kouřovým otvorem, v plsti žádná okna nejsou; bunkr má kolem sebe zem
    const jurta = b.kind === 'jurta' || b.kind === 'bunkr',
      // za oknem nesmí být sousedův obývák: kde domy stojí stěnou na stěně, je zeď plná
      zedZa = (x: number, z: number) => !!b.slep?.some(q => x >= q[0] && x < q[2] && z >= q[1] && z < q[3] && f < q[4]);
    if (f >= 0 && !jurta)
      // okna zůstala po bytech: zvenku je dům pořád stejný
      for (const q of runs(t0, 'B'))
        mark(q, i => {
          const [x, z] = dir ? [L.ox, L.oz + tw - 1 - i] : [L.ox + i, L.oz];
          if (!zedZa(dir ? x - 1 : x, dir ? z : z - 1)) L.setEdge(x, z, dir ? 'W' : 'N', E_WIN);
        });
    if (b.kind === 'souprava') for (const R of this.rooms) for (const q of oknaVagonu(R.type)) L.setEdge(R.x0 + q, L.oz, 'N', E_WIN);
    if (f >= 0 && !jurta && dir === 0 && sec === 0)
      for (const q of runs(t0, 'L')) mark(q, i => zedZa(L.ox - 1, L.oz + i) || L.setEdge(L.ox, L.oz + i, 'W', E_WIN));
    if (f >= 0 && !jurta && dir === 1 && sec === b.tpl.length - 1)
      for (const q of runs(t0, 'R')) mark(q, i => zedZa(L.ox + i, L.oz - 1) || L.setEdge(L.ox + i, L.oz, 'N', E_WIN));
    this.rooms.forEach(() => this.geo.push({ g: new GB(r.int(1, 1e9)), w: new GB(r.int(1, 1e9)) }));
    this.stairs();
    const uV = vytah && this.room(...vytah);
    if (uV && sa) {
      const [dx, dz] = dir ? [sa.dr, -sa.dc] : [sa.dc, sa.dr];
      this.keep.add(L.i(...vytah));
      this.add(
        {
          k: 'vytah',
          x: vytah[0] + 0.5,
          z: vytah[1] + 0.5,
          ry: dz < 0 ? 0 : dz > 0 ? Math.PI : dx < 0 ? Math.PI / 2 : -Math.PI / 2,
          seed: hash([b.id, sec, 'v'].join('/')) || 1,
          on: !!o.vytah,
          broken: !o.vytah,
          room: uV.id
        },
        ...vytah,
        1,
        1
      );
    }
    if (o.hala) this.hala = zaridHalu(this, o.hala);
    else {
      const K = o.novy && b.kind === 'drevak' ? this.kamnaDoBytu() : [];
      this.furnish();
      this.svickaZaOkno();
      for (const q of this.flats) if (q.misto) this.otevriLidem(q);
      // co si k nim přinesli noví lidé, to už by bylo druhé topení vedle prvního
      for (const p of K.length
        ? this.puts.filter(p => OHNE.has(p.k) && !K.includes(p) && K.some(q => this.rooms[q.room]?.flat === this.rooms[p.room]?.flat))
        : [])
        this.zrus(p);
    }
    this.palandyLidem();
    this.zbylaSut();
    // v novém domě není co hledat: je tu jen to, co si lidé přinesli
    if (o.novy || o.zije || o.hala) L.boxes = [];
    // za modrým oknem bývala televize: postaví se dřív, než se odečte, co si hráč odnesl, jinak by tam pořád dorůstala nová
    const okna = f >= 0 && o.svetlo ? [1, 2].filter(n => !o.own?.has(n)).map(n => [n, o.svetlo!(n)] as const) : [];
    for (const [n, w] of okna) if (w === MODRA) this.telka(n);
    if (o.gone) {
      this.strip(o.gone);
      // z čeho si hráč vzal poslední, to je prázdné i na pohled
      for (const p of this.puts) if (o.gone[`dno|${L.id}/${Math.round(p.x * 2)},${Math.round(p.z * 2)}`]) p.txt = 'dno';
    }
    if (o.vytah !== undefined && f >= 0 && !this.puts.some(p => p.k === 'vytah')) this.naPodestu('vytah', 'v', !!o.vytah);
    if (o.tv) this.naPodestu('tv_vchod', 'tv', true);
    if (o.sklizen) for (const p of this.puts) if ((p.k as string) === 'bedna_sklizne') p.txt = o.sklizen;
    if (o.svetla) for (const p of this.puts) if (p.k === 'ps_kryt') p.txt = o.svetla;
    if (o.plan) for (const p of this.puts) if (p.k === 'plan_ulic') p.txt = o.plan;
    if (o.karton) for (const p of this.puts.filter(p => p.k === 'pokladna').slice(0, 1)) ((p.txt = o.karton), (p.on = false));
    for (const [n, w] of okna) if (w !== undefined) this.rozsvit(n, w === MODRA ? 0x8fc7ff : undefined);
    // kde na palandách někdo spí, tam svítí petrolejka, a z ulice je to vidět
    if (o.palandy && f >= 0)
      for (const q of this.flats)
        for (const [ch, sv] of q.brick || o.own?.has(q.n) || !o.bydli?.(q.n) ? [] : o.palandy(q.n)) {
          const R = sv && this.rooms.find(x => x.flat === q.n && x.ch === ch);
          if (R) this.rozsvitPokoj(R, 0xe08a3c);
        }
    this.zavriKouty();
    this.usad();
    this.build();
  }
  /** V jednom patře ze sedmnácti si někdo prorazil cestu k sousedům: jedny dveře, dva byty. */
  private probor(seed: number) {
    const { b, sec, f, o, lvl: L } = this,
      r = rng(hash([seed, b.id, sec, f, 'díra'].join('/')));
    if (f < 1 || this.flats.length < 2 || !r.ch(0.06) || this.flats.some(q => q.brick || q.odzdeno || q.ceka || o.own?.has(q.n))) return;
    const C: { x: number; z: number; s: 'N' | 'W' }[] = [];
    for (let z = L.oz; z < L.oz + L.h; z++)
      for (let x = L.ox; x < L.ox + L.w; x++)
        for (const s of ['N', 'W'] as const) {
          const A = this.room(x, z),
            B = s === 'N' ? this.room(x, z - 1) : this.room(x - 1, z);
          if (A && B && A.flat && B.flat && A.flat !== B.flat && ![A, B].some(q => ['koupelna', 'spiz', 'lodzie'].includes(q.type)))
            C.push({ x, z, s });
        }
    if (!C.length) return;
    const d = (this.dira = r.pick(C));
    L.setEdge(d.x, d.z, d.s, 0);
    this.keep.add(L.i(d.x, d.z));
    this.keep.add(d.s === 'N' ? L.i(d.x, d.z - 1) : L.i(d.x - 1, d.z));
  }
  /** Co se s bytem stalo. Kde se svítí, tam se bydlí, a kde se bydlí, tam se neshořelo. */
  private coSeStalo(r: Rng, n: number, th: Theme): Stav {
    const x = r(),
      k = 0.5 + this.b.ruin,
      zima = this.zima(r);
    // v domě, který hráč postavil, se ještě nic zlého nestalo
    if (this.o.novy || this.o.zije || this.o.svetlo?.(n) !== undefined || th === 'zustali' || th === 'komunalka' || th === 'kolej') return 'ok';
    // co je vidět zvenku, je znát i uvnitř
    const ven = this.f >= 0 ? bytyOsudu(this.b, this.sec, this.f).get(n) : undefined;
    if (ven && (this.b.stav?.k[this.sec] ?? 0) >= 2) return 'prestavba';
    if (ven === 'pozar') return 'ohen';
    if (ven === 'zasah') return 'propad';
    if (ven === 'leseni') return 'prestavba';
    if (ven === 'otevreny' || ven === 'panel') return zima ? 'led' : 'propad';
    if (ven === 'ledopad' && this.f === osudDomu(this.b)!.f1) return 'led';
    let od = 0;
    for (const [s, p] of [
      ['ohen', 0.07 * k],
      ['led', zima ? 0.11 : 0.03],
      ['propad', 0.06 * k],
      ['prestavba', 0.045],
      ['vybrany', 0.04]
    ] as [Stav, number][])
      if (x < (od += p)) return s;
    return 'ok';
  }
  private zima(r: Rng) {
    return ['jakut', 'sever', 'vsibir', 'zsibir', 'ural', 'dalny'].includes(this.o.kraj || '') || r.ch(0.35);
  }
  /** Komu byt patřil. Prozradí se, až když hráč nahlédne do dvou místností. */
  jmenoBytu(n: number): string | undefined {
    const B = this.flat(n);
    if (!this.byty || !B || B.brick || B.theme === 'zaklad' || this.rooms.filter(q => q.flat === n && q.seen).length < 2) return;
    return MISTA[B.misto as DruhMista]?.cs || BYDLELI[B.theme]?.u;
  }
  /** Najde místa, kam se přes nábytek nedá dojít od žádných dveří ani od schodů. */
  private zavriKouty() {
    const L = this.lvl,
      D = new Uint8Array(L.w * L.h),
      Q = [...this.keep].filter(i => !L.solid[i]);
    L.kout = undefined;
    Q.forEach(i => (D[i] = 1));
    while (Q.length) {
      const c = Q.pop()!,
        x = (c % L.w) + L.ox,
        z = Math.floor(c / L.w) + L.oz;
      for (const [a, e] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        if (!L.in(x + a, z + e)) continue;
        const n = L.i(x + a, z + e);
        if (D[n] || !L.step(x, z, a, e, 2)) continue;
        D[n] = 1;
        Q.push(n);
      }
    }
    const K = D.map((d, i) => (!d && !L.solid[i] && this.map[i] >= 0 ? 1 : 0));
    if (K.includes(1)) L.kout = K;
  }
  room(x: number, z: number): Room | undefined {
    return this.lvl.in(x, z) ? this.rooms[this.map[this.lvl.i(x, z)]] : undefined;
  }
  /** Skříňka s pojistkami: visí v přízemí na zdi vedle dveří ven, ať se správa domu neplete s odchodem. */
  get pojistky(): { x: number; z: number; s: 'N' | 'W' | 'S' | 'E' } | undefined {
    const E = this.exit,
      L = this.lvl;
    if (!E || E.length < 2) return;
    const [a, b] = this.side ? [0, 1] : [1, 0],
      R = this.room(...E[0]),
      // oba kraje dveří: vpravo a vlevo při pohledu ven
      [u, v] = [...E].sort((p, q) => p[0] - q[0] + p[1] - q[1]),
      zed = (x: number, z: number, s: 'N' | 'W' | 'S' | 'E') =>
        L.in(x, z) &&
        this.room(x, z) === R &&
        // za schody nahoru by nebyla vidět
        !this.up?.tiles.some(t => t[0] === x && t[1] === z) &&
        L.edge(x, z, s === 'E' ? 1 : s === 'W' ? -1 : 0, s === 'S' ? 1 : s === 'N' ? -1 : 0) === E_WALL,
      celo = this.side ? 'E' : 'S';
    for (const [x, z] of [
      [v[0] + a, v[1] + b],
      [u[0] - a, u[1] - b]
    ])
      if (zed(x, z, celo)) return { x, z, s: celo };
    if (zed(...v, this.side ? 'S' : 'E')) return { x: v[0], z: v[1], s: this.side ? 'S' : 'E' };
    if (zed(...u, this.side ? 'N' : 'W')) return { x: u[0], z: u[1], s: this.side ? 'N' : 'W' };
  }
  flat(n: number) {
    return this.flats.find(f => f.n === n);
  }
  /** Kde přízemím vedou schody pod zem: tam se nekreslí ani zem z ulice. */
  get jama(): [number, number, number, number] {
    const T = this.f ? [] : [...(this.down?.tiles ?? []), ...(this.podesta?.dira ?? [])];
    if (!T.length) return [0, 0, -1, -1];
    const X = T.map(p => p[0]),
      Z = T.map(p => p[1]);
    return [Math.min(...X), Math.min(...Z), Math.max(...X) + 1, Math.max(...Z) + 1];
  }
  /** Kolik pater má tenhle vchod. Pobořená část domu končí níž než zbytek. */
  get vrch(): number {
    return this.b.top?.[this.sec] ?? this.b.floors;
  }
  /** Kudy vedou schody. V nových budovách stoupají dozadu, když je schodiště za chodbou (zpet). */
  private planSchodu() {
    const vez = this.b.vez != null,
      R = this.rooms.find(q => q.type === 'schody');
    if (!R) return;
    if (jeVestibul(this.b, this.f, R)) return void (this.down = eskalatoryDolu(R));
    if (!vez) return this.schodisteV(R, this.f < this.vrch - 1, this.f > 0 || (this.nova && -this.f < hloubkaV(this.b, this.sec)));
    // ve věži se dolů a nahoru chodí každým koncem patra
    for (const q of this.rooms) if (q.type === 'schody') this.schodisteV(q, q.ch !== '0' && this.f < this.b.floors - 1, q.ch === '0', q.ch === '2');
  }
  /** Dlaždice, na kterých jsou stupně, podesta nebo díra: nic se tam nepostaví ani nepověsí. */
  private uSchodu = new Set<number>();
  /** Řada u zdi, kde se ramena potkávají: dveře by z ní vedly do vzduchu. */
  private radaPodesty(): P2[] {
    const R = this.rooms.find(q => q.type === 'schody'),
      q = this.up || this.down;
    if (!R || !q || q.tiles.length < 2 || this.b.vez != null || this.b.kind === 'metro' || jeVestibul(this.b, this.f, R)) return [];
    const s = this.side,
      // bez schodů dolů stojí pod vracejícím se ramenem zeď
      vedle = new Set(this.down || this.f > 0 ? [] : q.tiles.map(p => (s ? [p[0], R.z1 - 1] : [R.x0, p[1]]).join()));
    return R.cells.filter(p => (s ? p[0] === q.tiles[0][0] : p[1] === q.tiles[0][1]) || vedle.has(p.join()));
  }
  private delkaSchodu(R: Room) {
    const h = this.side ? R.x1 - R.x0 : R.z1 - R.z0;
    // kde se chodí pod podestou ven, musí být rameno dost dlouhé, aby nad vchodem bylo místo na hlavu
    return h === 4 && !this.zpet ? 3 : Math.min(3, h - 2);
  }
  private schodisteV(R: Room, nahoru: boolean, dolu: boolean, jine = false) {
    const L = this.lvl,
      s = this.side,
      zpet = (this.zpet = this.nova && (s ? R.x1 < L.ox + L.w : R.z1 < L.oz + L.h)),
      len = this.delkaSchodu(R),
      mk = (hi: boolean) => {
        const tiles: P2[] = [];
        for (let i = 0; i < len; i++)
          tiles.push(s ? [zpet ? R.x0 + i : R.x1 - 1 - i, hi ? R.z0 : R.z1 - 1] : [hi ? R.x1 - 1 : R.x0, zpet ? R.z0 + i : R.z1 - 1 - i]);
        const e = tiles[len - 1],
          k = zpet ? 1 : -1,
          at: P2 = s ? [e[0] + k, e[1]] : [e[0], e[1] + k];
        return { at, tiles };
      };
    if (nahoru) this[jine ? 'jine' : 'up'] = mk(true);
    if (dolu) this.down = mk(false);
  }
  private stairs() {
    const L = this.lvl;
    for (const q of [this.up, this.down, this.jine])
      if (q) {
        // přes šachtu eskalátorů je vidět i střílet, projít se nedá
        const nizke = q === this.down && this.rooms.some(R => jeVestibul(this.b, this.f, R)) ? 1 : 0;
        q.tiles.forEach(p => ((L.solid[L.i(...p)] = 1), nizke && (L.low[L.i(...p)] = 1)));
        this.keep.add(L.i(...q.at));
        for (const p of q.tiles) this.uSchodu.add(L.i(...p));
      }
    const R = this.rooms.find(q => q.type === 'schody'),
      q = this.up || this.down;
    if (!R || this.b.vez != null || this.b.kind === 'metro' || jeVestibul(this.b, this.f, R)) return;
    const P = (this.podesta = planPodesty(this, R, this.zpet, q ? q.tiles.length : this.delkaSchodu(R), {
      dal: this.f >= 0 && this.f === this.vrch - 1 && this.vrch < this.b.floors,
      dvere: (x, z) => L.doors.some(d => (d.x === x && d.z === z) || (d.side === 'N' ? d.x === x && d.z - 1 === z : d.x - 1 === x && d.z === z))
    }));
    // přes díru je vidět i střílet, projít se nedá
    for (const p of P?.dira ?? []) L.solid[L.i(...p)] = L.low[L.i(...p)] = 1;
    for (const p of P?.plno ?? []) L.solid[L.i(...p)] = 1;
    for (const p of [...(P?.dira ?? []), ...(P?.plno ?? [])]) this.uSchodu.add(L.i(...p));
  }
  /** Zkusí postavit věc zády ke zdi. Vrací umístění nebo null. */
  place(
    R: Room,
    k: PropKind,
    o: { walls?: string; seed?: number; mid?: boolean; r?: Rng; on?: boolean; broken?: boolean; force?: boolean; okna?: boolean } = {}
  ): Put | null {
    const L = this.lvl,
      d = PROPS[k];
    if (!d || (this.o.zije && ZPUSTLE.has(k))) return null;
    if ((k as string) === 'hvezdar') {
      const p = this.kOknu(R, k, o.r || this.r);
      if (p) return p;
    }
    if (k in K_CEMU && !o.walls) {
      const p = this.kCemu(R, k, o);
      if (p) return p;
    }
    const r = o.r || this.r,
      map = this.map,
      id = R.id,
      solid = d.solid,
      C: { x: number; z: number; ry: number; w: number; h: number; s: number }[] = [];
    for (const s of o.walls || 'NWSE') {
      const sw = s === 'W' || s === 'E',
        w = sw ? d.d : d.w,
        h = sw ? d.w : d.d,
        ry = s === 'N' ? 0 : s === 'W' ? Math.PI / 2 : s === 'S' ? Math.PI : -Math.PI / 2;
      for (const [x, z] of R.cells) {
        let ok = true,
          wall = 0,
          need = 0,
          corner = 0;
        for (let j = 0; j < h && ok; j++)
          for (let i = 0; i < w && ok; i++) {
            const X = x + i,
              Z = z + j;
            if (!L.in(X, Z)) {
              ok = false;
              break;
            }
            const q = L.i(X, Z);
            if (map[q] !== id || (solid && (L.solid[q] || this.keep.has(q))) || this.uSchodu.has(q) || this.prekazi(k, q)) ok = false;
            else {
              const e =
                s === 'N' && j === 0
                  ? L.edge(X, Z, 0, -1)
                  : s === 'S' && j === h - 1
                    ? L.edge(X, Z, 0, 1)
                    : s === 'W' && i === 0
                      ? L.edge(X, Z, -1, 0)
                      : s === 'E' && i === w - 1
                        ? L.edge(X, Z, 1, 0)
                        : -1;
              if (e >= 0) {
                need++;
                if (e === E_WALL || (e === E_WIN && (d.h < 1.1 || o.okna))) wall++;
              }
              if (L.edge(X, Z, -1, 0) === E_WALL && L.edge(X, Z, 0, -1) === E_WALL) corner = 0.3;
            }
          }
        if (!ok || (!o.mid && wall < need) || (o.mid && wall > 0) || this.naVytahu(k, x, z, w, h, ry)) continue;
        let vada = 0;
        if (solid) {
          // zásuvky do zdi a záchod za umyvadlem jen tam, kde to jinak nejde
          if (ZEPREDU.has(k)) {
            const T = this.predek(s, x, z, w, h);
            vada += (1.3 * T.filter(q => q < 0 || map[q] !== id || L.solid[q]).length) / T.length;
          }
          for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (this.pred.has(L.i(x + i, z + j))) vada += 0.9 / (w * h);
        }
        C.push({ x, z, ry, w, h, s: r() + corner + (s === 'N' || s === 'W' ? 0.25 : 0) - vada });
      }
    }
    C.sort((a, b) => b.s - a.s);
    for (const c of C.slice(0, 14)) {
      const T: number[] = [];
      for (let j = 0; j < c.h; j++) for (let i = 0; i < c.w; i++) T.push(L.i(c.x + i, c.z + j));
      if (d.solid) {
        T.forEach(i => (L.solid[i] = 1));
        if (!this.conn(R, (d as any).box || KE_KTEREMU.has(k) ? [{ x: c.x, z: c.z, w: c.w, d: c.h }] : [])) {
          T.forEach(i => (L.solid[i] = 0));
          continue;
        }
        T.forEach(i => (L.low[i] = d.h < 1.3 ? 1 : 0));
      }
      const p: Put = { k, x: c.x + c.w / 2, z: c.z + c.h / 2, ry: c.ry, seed: o.seed ?? r.int(1, 1e9), on: o.on, broken: o.broken, room: R.id };
      this.add(p, c.x, c.z, c.w, c.h);
      return p;
    }
    return null;
  }
  /** pole, odkud se k něčemu přistupuje */ private pred = new Set<number>();
  /** Dá se k té věci, postavené rohem na x, z, zepředu? Ptá se jen u toho, co má dvířka, zásuvky nebo klávesy. */
  celoVolne(k: PropKind, x: number, z: number, ry: number): boolean {
    if (!ZEPREDU.has(k)) return true;
    const d = PROPS[k],
      [dx, dz] = [Math.round(-Math.sin(ry)), Math.round(-Math.cos(ry))],
      [w, h] = dx ? [d.d, d.w] : [d.w, d.d];
    return this.predek(dz < 0 ? 'N' : dz > 0 ? 'S' : dx < 0 ? 'W' : 'E', x, z, w, h).every(q => q >= 0 && !this.lvl.solid[q]);
  }
  /** Pole před čelem věci, která stojí zády ke straně `s`; −1 je mimo nebo za zdí. */
  private predek(s: string, x: number, z: number, w: number, h: number): number[] {
    const L = this.lvl,
      [dx, dz] = s === 'N' ? [0, 1] : s === 'S' ? [0, -1] : s === 'W' ? [1, 0] : [-1, 0],
      T: number[] = [];
    for (let i = 0; i < (dx ? h : w); i++) {
      const X = dx ? (dx > 0 ? x + w - 1 : x) : x + i,
        Z = dz ? (dz > 0 ? z + h - 1 : z) : z + i;
      T.push(L.in(X + dx, Z + dz) && ![E_WALL, E_WIN, E_MRIZ].includes(L.edge(X, Z, dx, dz)) ? L.i(X + dx, Z + dz) : -1);
    }
    return T;
  }
  /** Postaví věc před okno, čelem ven. */
  private kOknu(R: Room, k: string, r: Rng): Put | null {
    const L = this.lvl,
      C: { x: number; z: number; ry: number; s: number }[] = [];
    for (const [x, z] of R.cells)
      for (const [dx, dz] of [
        [0, -1],
        [-1, 0],
        [0, 1],
        [1, 0]
      ])
        if (L.edge(x, z, dx, dz) === E_WIN) C.push({ x, z, ry: Math.atan2(dx, dz), s: r() + (dx + dz < 0 ? 0.6 : 0) });
    for (const c of C.sort((a, b) => b.s - a.s)) {
      const p = this.polozka(R, k, c.x, c.z, c.ry);
      if (p) return p;
    }
    return null;
  }
  /** Přisune věc k tomu, k čemu patří, a otočí ji k němu. V opuštěném domě občas někdo židli odtáhl jinam. */
  private kCemu(R: Room, k: string, o: PO & { r?: Rng; seed?: number }): Put | null {
    const L = this.lvl,
      r = o.r || this.r,
      zidle = k === 'zidle' || k === 'kreslo';
    if (zidle && !this.o.zije && r.ch(0.14)) return null;
    const C: { x: number; z: number; ry: number; s: number }[] = [];
    for (const p of this.puts) {
      if (p.room !== R.id || p.broken || !K_CEMU[k].includes(p.k)) continue;
      const q = obrys(p),
        celo = [Math.round(Math.sin(p.ry)), Math.round(Math.cos(p.ry))],
        // kolik jich tu už sedí: hosté se rozdělí mezi stoly
        plno = this.puts.filter(
          u => u.room === R.id && (u.k === k || u.k === 'zidle') && u.x > q.x - 1 && u.x < q.x + q.w + 1 && u.z > q.z - 1 && u.z < q.z + q.d + 1
        ).length;
      for (const [dx, dz] of [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0]
      ]) {
        if (JEN_ZEPREDU.has(p.k) && (celo[0] !== dx || celo[1] !== dz)) continue;
        for (let i = 0; i < (dx ? q.d : q.w); i++) {
          const x = dx ? (dx > 0 ? q.x + q.w : q.x - 1) : q.x + i,
            z = dz ? (dz > 0 ? q.z + q.d : q.z - 1) : q.z + i;
          if (!L.in(x, z) || this.map[L.i(x, z)] !== R.id || L.solid[L.i(x, z)]) continue;
          // z čela dlouhého stolu se sedí až nakonec
          C.push({ x, z, ry: Math.atan2(-dx, -dz), s: r() - plno * 0.6 - ((dx ? q.d : q.w) < (dx ? q.w : q.d) ? 0.4 : 0) });
        }
      }
    }
    for (const c of C.sort((a, b) => b.s - a.s).slice(0, 8)) {
      const p = this.polozka(R, k, c.x, c.z, c.ry, { on: o.on, broken: o.broken });
      if (p) return p;
    }
    return null;
  }
  /** Věc na přesné místo (levý horní roh). sila = nehlídat průchodnost. */
  polozka(R: Room, k: string, x: number, z: number, ry: number, o: PO = {}, sila = false): Put | null {
    const L = this.lvl,
      d = PROPS[k as PropKind];
    if (!d) return null;
    const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      T: number[] = [];
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = x + i,
          Z = z + j;
        if (!L.in(X, Z)) return null;
        const q = L.i(X, Z);
        if (this.map[q] !== R.id || (d.solid && (L.solid[q] || this.keep.has(q))) || this.prekazi(k, q)) return null;
        T.push(q);
      }
    if (this.naVytahu(k, x, z, w, h, ry)) return null;
    if (d.solid) {
      T.forEach(i => (L.solid[i] = 1));
      if (!sila && !this.conn(R, (d as any).box || KE_KTEREMU.has(k) ? [{ x, z, w, d: h }] : [])) {
        T.forEach(i => (L.solid[i] = 0));
        return null;
      }
      T.forEach(i => (L.low[i] = d.h < 1.3 ? 1 : 0));
    }
    const p: Put = { k: k as PropKind, x: x + w / 2, z: z + h / 2, ry, seed: this.r.int(1, 1e9), on: o.on, broken: o.broken, room: R.id };
    this.add(p, x, z, w, h);
    return p;
  }
  /** Zabere kus podlahy pro stroj, když se kolem něj dá pořád projít. */
  vejdeSe(R: Room, x: number, z: number, w: number, d: number): boolean {
    const L = this.lvl,
      T: number[] = [];
    for (let j = 0; j < d; j++)
      for (let i = 0; i < w; i++) {
        if (!L.in(x + i, z + j)) return false;
        const q = L.i(x + i, z + j);
        if (this.map[q] !== R.id || L.solid[q] || this.keep.has(q)) return false;
        T.push(q);
      }
    T.forEach(i => (L.solid[i] = 1));
    if (this.conn(R, [{ x, z, w, d }])) return true;
    T.forEach(i => (L.solid[i] = 0));
    return false;
  }
  /** Šlo by sem věc postavit? Nic nemění. Vrací, co vadí, nebo prázdno. `ja` = kde hráč stojí: kolem sebe se zastavět nesmí. */
  smi(k: PropKind, x: number, z: number, ry: number, ja?: P2): string {
    const L = this.lvl,
      d = PROPS[k],
      R = this.room(x, z),
      sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      zed = NASTENNE.has(k),
      T: number[] = [];
    if (!R || !this.o.own?.has(R.flat)) return 'Sem ne, tohle není tvůj byt';
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) {
        const X = x + i,
          Z = z + j,
          q = L.in(X, Z) ? L.i(X, Z) : -1;
        if (q < 0 || this.map[q] !== R.id) return 'Sem se to nevejde';
        const [zx, zz] = [Math.round(-Math.sin(ry)), Math.round(-Math.cos(ry))];
        if (zed && L.edge(X, Z, zx, zz) !== E_WALL) return 'Patří to na zeď';
        if (zed && this.okno(X, Z, zx, zz)) return 'Tady je okno';
        if (d.solid && L.solid[q]) return 'Něco tu už stojí';
        if (d.solid && this.keep.has(q)) return 'Tudy se chodí';
        if (this.prekazi(k, q))
          return zed ? (this.visi.has(q) ? 'Tady už něco visí' : 'Za tou věcí by to nebylo vidět') : 'Zakrylo by to, co visí na zdi';
        T.push(q);
      }
    // dva koberce na jednom místě se perou
    if (!d.solid && !zed)
      for (const p of this.puts) {
        if (PROPS[p.k].solid || NASTENNE.has(p.k)) continue;
        const o = obrys(p);
        if (o.x < x + w && o.x + o.w > x && o.z < z + h && o.z + o.d > z) return 'Tady už něco leží';
      }
    if (!d.solid) return '';
    const tu = ja && L.in(...ja) ? L.i(...ja) : -1;
    T.forEach(i => (L.solid[i] = 1));
    const ok = this.conn(R, (d as { box?: string }).box || KE_KTEREMU.has(k) ? [{ x, z, w, d: h }] : [], tu);
    T.forEach(i => (L.solid[i] = 0));
    if (!ok) return 'Nedalo by se tu projít';
    // jeden prázdný kout zůstat smí, ale ne ten, ve kterém hráč stojí
    if (tu < 0 || T.includes(tu) || this.map[tu] !== R.id || L.solid[tu] || this.keep.has(tu)) return '';
    const jinam = R.cells.some(c => L.i(...c) !== tu && !L.solid[L.i(...c)] && !T.includes(L.i(...c)));
    return !jinam || this.vid![tu] !== this.vidT ? 'Zavřelo by tě to v koutě' : '';
  }
  /** Co má který byt za palandy; podle toho se pozná, že sousedům přibyla. */ palandy = new Map<number, string>();
  /** V bytech, kde bydlí lidé od hráče, stojí i palandy, které jim nechal postavit: v tom pokoji, který kvůli nim svítí na fasádě. */
  private palandyLidem() {
    if (!this.o.palandy || !this.o.bydli) return;
    for (const f of this.flats) {
      if (f.brick || this.o.own?.has(f.n) || !this.o.bydli(f.n)) continue;
      const P = this.o.palandy(f.n);
      this.palandy.set(f.n, String(P));
      for (const [ch] of P) {
        const R = this.rooms.find(q => q.flat === f.n && q.ch === ch);
        if (!R) continue;
        const r = rng(hash([this.lvl.id, 'palandy', f.n, ch].join()));
        // do pokoje, který je zastavěný celý, uvolní sousedi místo: napřed co nic neschovává, pak i skříně
        if (!this.vmestnej([R], 'palanda', { walls: 'NWE', r }))
          for (const p of this.puts
            .filter(p => p.room === R.id && PROPS[p.k].solid)
            .sort((a, b) => +!!(PROPS[a.k] as any).box - +!!(PROPS[b.k] as any).box)) {
            const o = obrys(p);
            this.uber(q => q === p);
            this.lvl.boxes = this.lvl.boxes.filter(b => b.room !== R.id || b.x !== o.x || b.z !== o.z);
            if (this.place(R, 'palanda', { r })) break;
          }
        this.place(R, 'palanda', { walls: 'NWE', r });
      }
    }
  }
  /** Kdo se nastěhoval za zeď, ten si ji rozebral. Pár dní je to na chodbě znát. */
  private zbylaSut() {
    for (const f of this.flats) {
      const t = this.o.gone?.['byt|' + [this.b.id, this.sec, this.f, f.n].join('/')] || 0;
      if (!f.ceka || !this.o.bydli?.(f.n) || t < 2 || this.o.ted! - t > 5 * 1440) continue;
      const d = this.lvl.doors.find(q => q.kind === 'byt' && q.flat === f.n),
        R = this.rooms.find(q => q.type === 'schody');
      if (!d || !R) continue;
      const C = R.cells.slice().sort((a, b) => Math.hypot(a[0] - d.x, a[1] - d.z) - Math.hypot(b[0] - d.x, b[1] - d.z));
      for (const [x, z] of C.slice(0, 14)) if (this.polozka(R, 'sut', x, z, 0)) break;
    }
  }
  /** Pracoviště hlasatele v domku u stožáru. */
  private vysilani(R: Room) {
    this.navic(R, () => vysilani(this, R, this.r, !!this.b.sv));
  }
  /** Zařízení místnosti v nových budovách. */
  private zarid(R: Room): boolean {
    const podz = R.type.startsWith('p_');
    const f =
      (maPodoby(R.type) ? zaridVerejnou : undefined) ||
      (podz
        ? zaridP
        : this.b.vez != null && /^v_/.test(R.type)
          ? zaridVez
          : this.b.vez != null && R.type !== 'schody' && bytVeze(this.b.vez, this.f)
            ? zaridBytVeze
            : /^m_/.test(R.type)
              ? zaridMetro
              : ZARIZENI[R.type]) ||
      (jeByty(this.b) || jeDum(this.b) ? undefined : DOPLNKY[R.type]);
    if (!f) return false;
    const r = this.r,
      sv = r.ch(this.f < 0 ? 0.7 : 0.45) || !!this.o.zije,
      P = (k: string, o: PO = {}) => this.place(R, k as PropKind, o as any),
      N = (k: string, n: number, o: PO = {}) => {
        let c = 0;
        for (let i = 0; i < n; i++) if (P(k, o)) c++;
        return c;
      };
    const Z: Zar = {
      F: this,
      R,
      r,
      sv,
      P,
      N,
      M: (k, sx, sz, o = {}) => {
        const d = PROPS[k as PropKind];
        if (!d) return 0;
        const ry = o.ry ?? 0,
          sw = Math.abs(Math.round(Math.sin(ry))) === 1,
          w = sw ? d.d : d.w,
          h = sw ? d.w : d.d,
          ok = o.okraj ?? 1;
        let c = 0;
        for (let z = R.z0 + ok; z + h <= R.z1 - Math.min(ok, 1) && c < (o.n ?? 99); z += Math.max(sz, h))
          for (let x = R.x0 + ok; x + w <= R.x1 - Math.min(ok, 1) && c < (o.n ?? 99); x += Math.max(sx, w))
            if (this.r.ch(o.sance ?? 1) && this.polozka(R, k, x, z, ry, { on: o.on, broken: o.broken ?? this.r.ch(this.b.ruin * 0.35) })) c++;
        return c;
      },
      m: (p, f) => {
        if (r.ch(p)) f();
      }
    };
    // výjev má přednost: obvyklé zařízení se vejde, až kam zbude. Jen to, podle čeho se místnost pozná, musí stát i tak
    const napred = PODLE_CEHO.has(R.type);
    if (napred) f(Z);
    let V: Vyjev | undefined;
    while (this.vyjev?.room === R.id && !V) {
      const v = this.vyjev.v,
        n0 = this.puts.length;
      this.navic(R, () => kroky({ ...Z, r: this.r }, v.s, true));
      const nove = this.puts.slice(n0);
      if (hlavniVec(v).every(k => nove.some(p => p.k === k))) {
        V = v;
        if (v.i === 'izolace') for (const p of nove) if (p.k === 'carky') p.txt = '40';
      } else {
        // o čem se mluví, se sem nevešlo: uklidí se to a zkusí se jiná vzpomínka, tady nebo dál na patře
        for (const p of nove.reverse()) this.zrus(p);
        const i = this.nahradni.findIndex(q => q.room >= R.id);
        [this.vyjev] = i < 0 ? [] : this.nahradni.splice(i, 1);
      }
    }
    if (!napred && !V?.jen) f(Z);
    if (V) return true;
    if (this.f < 0 || !(jeByty(this.b) || jeDum(this.b))) this.navic(R, () => doplnVerejnou({ ...Z, r: this.r }));
    if (!podz && r.ch(this.b.ruin * 0.5)) P('sut');
    // světlo pod stropem
    const z = povrchDomu(R.type, this.b)?.z;
    if (z && r.ch(z[3]) && (podz ? this.o.pz?.sv : SVICE.has(R.type) || this.ziva(R)))
      this.lamps.push({ x: (R.x0 + R.x1) / 2, y: this.y + 2.3, z: (R.z0 + R.z1) / 2, color: z[0], int: z[1], dist: z[2], flicker: z[4], room: R.id });
    return true;
  }
  /** Jde do místnosti proud? Pod zemí jede nouzový zdroj, jinde buď svítí celé město, nebo tu záhadně běží televize. */
  /** Svítí ve vestibulu? V Moskvě metro jezdí dál, jinde podle toho, jestli tu někdo je. */
  metroSviti() {
    return this.b.stanic != null || this.rooms.some(R => this.ziva(R));
  }
  /** Přidá něco navíc, aniž by se tím přestavělo, co na patře stálo dřív: hráč to může mít prohledané. */
  navic(R: Room, f: () => void) {
    const r = this.r;
    this.r = rng(hash(this.lvl.id + 'navic' + R.id));
    f();
    this.r = r;
  }
  private ziva(R: Room): boolean {
    if (this.f < 0 || !this.o.svetlo || this.o.proud) return true;
    return (R.flat ? this.o.svetlo(R.flat) : (this.o.svetlo(1) ?? this.o.svetlo(2))) === MODRA;
  }
  /** Kamna bez zdi za zády: kouřovod se nemá kam zalomit, vede rovnou ke stropu. `x`, `z` je střed kusu. */
  keStropu(k: PropKind, x: number, z: number, ry: number): boolean {
    return k === 'kamna' && this.lvl.edge(Math.floor(x), Math.floor(z), Math.round(-Math.sin(ry)), Math.round(-Math.cos(ry))) !== E_WALL;
  }
  /** Hoří, svítí nebo hraje ten kus ve vlastním bytě? Totéž platí, když ho má hráč teprve v ruce. */
  bezi(p: { k: PropKind; on?: boolean; broken?: boolean; zap?: 0 | 1 }): boolean | undefined {
    const o = this.o;
    if (p.k === 'kamna') return o.topi !== false;
    // hoří všechna kamna a kotle v tom bytě, kde se přikládá, nebo žádné
    if (OHNE.has(p.k)) return !!p.on && o.topi !== false;
    // s prázdnou nádrží stojí i agregát: kontrolky zhasnou, i když světla drží pojistky
    if (p.k === 'generator') return o.agregat !== false;
    // každá televize má svůj vypínač
    if (p.k === 'televize' && p.zap !== undefined) return !!p.zap && !p.broken && !o.bezProudu;
    if (o.bezProudu === false && LAMPY.has(p.k)) return !p.broken;
    if (o.bezProudu && ELEKTRO.has(p.k)) return false;
    return p.on;
  }
  /** Uvnitř je to, co je vidět oknem: v tmavém bytě nehraje televize a v prázdném domě nikdo netopí. */
  private podleOkna(p: Put) {
    const R = this.rooms[p.room],
      w = this.o.svetlo && this.f >= 0 ? this.o.svetlo(R.flat || 1) : undefined,
      moje = this.o.own?.has(R.flat);
    // v dřevěném domě, který postavil hráč, topí každý, kdo tu bydlí, i když je zrovna den a v okně tma
    if (p.k === 'kamna' && !moje && this.o.novy && this.b.kind === 'drevak') p.on = this.o.zima !== false && !!this.o.bydli?.(R.flat);
    // staré kamna v dalším bytě zůstanou studená: topí se jen v těch, která si hráč postavil
    else if (moje) p.on = this.bezi(p) && (!OHNE.has(p.k) || this.o.ohenV === undefined || this.o.ohenV === R.flat);
    // svíčka za oknem prázdného bytu hoří sama (game/vydani.ts)
    else if (p.k === 'svicka') return;
    else if (p.k === 'kamna') p.on = this.f < 0 || !this.o.svetlo || (w !== undefined && w !== MODRA);
    else if (this.f < 0 || !this.o.svetlo) return;
    else if (p.k === 'televize') p.on = w === MODRA || (!!p.on && !!this.o.proud);
    // topič u kotle sedí i u televize
    else if (p.k === 'kotel_parni') p.on = !!p.on && !p.broken && w !== undefined;
    else if (OHNE.has(p.k)) p.on = !!p.on && w !== undefined && w !== MODRA;
    else if (p.on && !SAMO.has(p.k)) p.on = this.ziva(R);
  }
  /** Stojí na dlaždici něco, nebo se tudy musí dát projít? */
  plno(x: number, z: number) {
    const i = this.lvl.i(x, z);
    return !!this.lvl.solid[i] || this.keep.has(i);
  }
  /** Nábytek ukáže, jak si lidé žili: v bohatém bytě samet a politura, v chudém otlučený a slepený. */
  private podlePenez(p: Put) {
    const fl = this.byty && p.txt == null && DVOJI.has(p.k) ? this.flat(this.rooms[p.room]?.flat) : undefined;
    if (!fl || fl.bl === 2 || this.o.own?.has(fl.n)) return;
    // ve slušném a skromném bytě je takový jen některý kus
    if (fl.bl === 4 || fl.bl === 0 || hash(p.seed + 'peníze') % 5 < 2) p.txt = fl.bl > 2 ? LUXUS : BIDA;
  }
  /** Vezme věc zpátky, ať se dá zkusit jiné místo. */
  zrus(p: Put) {
    const L = this.lvl,
      d = PROPS[p.k],
      sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      x = Math.round(p.x - w / 2),
      z = Math.round(p.z - h / 2);
    if (d.solid) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) L.solid[L.i(x + i, z + j)] = L.low[L.i(x + i, z + j)] = 0;
    this.puts = this.puts.filter(q => q !== p);
    L.boxes = L.boxes.filter(b => b.id !== `${L.id}:${p.k}${x},${z}`);
    this.seats = this.seats.filter(s => s.m[0] !== x || s.m[1] !== z || s.m[2] !== w || s.m[3] !== h);
    if (NASTENNE.has(p.k)) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.visi.delete(L.i(x + i, z + j));
    const l = LIGHTS[p.k];
    if (l && p.on) {
      const lx = p.x + Math.sin(p.ry) * (l.z || 0) + Math.cos(p.ry) * (l.x || 0),
        lz = p.z + Math.cos(p.ry) * (l.z || 0) - Math.sin(p.ry) * (l.x || 0),
        i = this.lamps.findIndex(q => q.room === p.room && q.x === lx && q.z === lz);
      if (i >= 0) this.lamps.splice(i, 1);
    }
  }
  /** Visela by ta věc přes dveře výtahu? Průchozím věcem jinak nic nebrání a radiátor tak býval rovnou na nich. */
  private naVytahu(k: string, x: number, z: number, w: number, h: number, ry: number): boolean {
    return k !== 'vytah' && this.puts.some(p => p.k === 'vytah' && Math.cos(p.ry - ry) > 0.9 && p.x > x && p.x < x + w && p.z > z && p.z < z + h);
  }
  /** Koberec na zdi a skříň před ním na jedno místo nepatří. */
  private prekazi(k: string, i: number) {
    const L = this.lvl,
      d = PROPS[k as PropKind];
    return NASTENNE.has(k) ? this.visi.has(i) || !!(L.solid[i] && !L.low[i]) : d.solid && d.h >= 1.3 && this.visi.has(i);
  }
  private add(p: Put, x: number, z: number, w: number, h: number) {
    this.podleOkna(p);
    this.podlePenez(p);
    if (VISI_NA.has(p.k as string) && this.o.prazdne?.(this.lvl.id + ':' + p.k + x + ',' + z)) p.broken = true;
    this.puts.push(p);
    if (NASTENNE.has(p.k)) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.visi.add(this.lvl.i(x + i, z + j));
    if (ZEPREDU.has(p.k)) {
      const s = Math.abs(Math.sin(p.ry)) > 0.7 ? (Math.sin(p.ry) > 0 ? 'W' : 'E') : Math.cos(p.ry) > 0 ? 'N' : 'S';
      for (const i of this.predek(s, x, z, w, h)) if (i >= 0) this.pred.add(i);
    }
    const d = PROPS[p.k] as any;
    if (d.box)
      this.lvl.boxes.push({
        id: this.lvl.id + ':' + p.k + x + ',' + z,
        kind: p.k,
        cs: d.cs,
        x,
        z,
        w,
        d: h,
        tbl: d.box,
        seed: p.seed,
        room: p.room,
        h: d.h,
        ry: p.ry
      });
    const l = LIGHTS[p.k];
    if (l && p.on)
      this.lamps.push({
        x: p.x + Math.sin(p.ry) * (l.z || 0) + Math.cos(p.ry) * (l.x || 0),
        y: this.y + l.y,
        z: p.z + Math.cos(p.ry) * (l.z || 0) - Math.sin(p.ry) * (l.x || 0),
        color: l.color,
        int: l.int,
        dist: l.dist,
        flicker: l.flicker,
        room: p.room
      });
    if (p.k === 'kreslo' || p.k === 'pohovka')
      this.seats.push({ x: Math.floor(p.x), z: Math.floor(p.z), ry: p.ry, room: p.room, tv: false, m: [x, z, w, h] });
  }
  /** Kam se sedne: na tu část sedačky, od které se dá odejít. Kde to nejde, protože je zastavěná, nesedí nikdo. */
  private usad() {
    const L = this.lvl;
    // v řadě sklápěcích sedadel je na každé dlaždici jedno místo
    for (const p of this.puts)
      if (p.k === 'sedadla' && !p.broken) {
        const q = obrys(p);
        for (let j = 0; j < q.d; j++)
          for (let i = 0; i < q.w; i++) {
            const [x, z] = [q.x + i, q.z + j];
            this.seats.push({
              x,
              z,
              ry: p.ry,
              room: p.room,
              tv: false,
              m: [x, z, 1, 1],
              px: p.x + (x + 0.5 - p.x) * 1.12,
              pz: p.z + (z + 0.5 - p.z) * 1.12
            });
          }
      }
    this.seats = this.seats.filter(s => {
      const [x0, z0, w, h] = s.m,
        T: P2[] = [];
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) T.push([x0 + i, z0 + j]);
      const t = T.sort((a, b) => Math.hypot(a[0] - s.x, a[1] - s.z) - Math.hypot(b[0] - s.x, b[1] - s.z)).find(([x, z]) =>
        (
          [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ] as P2[]
        ).some(([a, e]) => L.step(x, z, a, e, 2) && L.dosah(x + a, z + e, 2).reduce((n, q) => n + q, 0) > 7)
      );
      if (t) [s.x, s.z] = t;
      return !!t;
    });
  }
  private vid?: Int32Array;
  private vidT = 0;
  /** Místnost musí zůstat průchozí: dveřní dlaždice spojené a ke každé schránce se dá dojít. */
  conn(R: Room, extra: { x: number; z: number; w: number; d: number }[] = [], /** odtud se nezačíná, dokud je odkud jinud */ ja = -1) {
    const L = this.lvl,
      map = this.map,
      W = L.w,
      H = L.h,
      k: number[] = [];
    let first = -1,
      free = 0;
    for (const [x, z] of R.cells) {
      const i = L.i(x, z);
      if (this.keep.has(i)) k.push(i);
      if (!L.solid[i]) {
        free++;
        if (first < 0 || first === ja) first = i;
      }
    }
    if (!free) return false;
    const seen = (this.vid ||= new Int32Array(W * H)),
      t = ++this.vidT,
      s = k.length ? k[0] : first,
      st = [s];
    let n = 1;
    seen[s] = t;
    const jdi = (i: number) => {
      if (map[i] === R.id && !L.solid[i] && seen[i] !== t) {
        seen[i] = t;
        n++;
        st.push(i);
      }
    };
    while (st.length) {
      const i = st.pop()!,
        x = i % W;
      if (x < W - 1) jdi(i + 1);
      if (x > 0) jdi(i - 1);
      if (i + W < W * H) jdi(i + W);
      if (i >= W) jdi(i - W);
    }
    for (const i of k) if (seen[i] !== t) return false;
    if (n < free - 1) return false;
    const touch = (b: { x: number; z: number; w: number; d: number }) => {
      for (let j = 0; j < b.d; j++)
        for (let i = 0; i < b.w; i++)
          for (const [p, q] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1]
          ]) {
            const X = b.x + i + p,
              Z = b.z + j + q;
            if (L.in(X, Z) && seen[L.i(X, Z)] === t) return true;
          }
      return false;
    };
    // kamna za gaučem by hráč nezapálil: i k nim se musí dát dojít, ať se potom postaví cokoliv
    const stoji = this.puts.filter(p => p.room === R.id && KE_KTEREMU.has(p.k)).map(obrys);
    return [...L.boxes.filter(b => b.room === R.id), ...stoji, ...extra].every(touch);
  }
  /** Půdorys patra ve světě: x0, z0, x1, z1. */
  pudorys(): [number, number, number, number] {
    const C = this.rooms.flatMap(r => r.cells),
      X = C.map(c => c[0]),
      Z = C.map(c => c[1]);
    return [Math.min(...X), Math.min(...Z), Math.max(...X) + 1, Math.max(...Z) + 1];
  }
  /** V bytě, kde někdo žije, se svítí: když tam žádná lampa není, visí aspoň žárovka pod stropem. */
  rozsvit(flat: number, color = 0xffb870) {
    const R = this.rooms.filter(r => r.flat === flat);
    if (!R.length || this.lamps.some(l => this.rooms[l.room].flat === flat)) return;
    const o = R.find(r => r.type === 'obyvak') || R.sort((a, b) => b.cells.length - a.cells.length)[0];
    this.lamps.push({ x: (o.x0 + o.x1) / 2, y: this.y + 2.3, z: (o.z0 + o.z1) / 2, color, int: 15, dist: 9, flicker: 0.06, room: o.id });
  }
  /** Lampa u toho, kdo tu je. */
  rozsvitPokoj(R: Room, color = 0xffb870) {
    if (this.lamps.some(l => l.room === R.id)) return;
    this.lamps.push({ x: (R.x0 + R.x1) / 2, y: this.y + 2.3, z: (R.z0 + R.z1) / 2, color, int: 12, dist: 8, flicker: 0.12, room: R.id });
  }
  /** Okno svítí, tak za ním musí být čím: v modrém bytě bývala televize. O světlo se pak stará `rozsvit`. */
  /** Věc na zeď podesty, kterou má celý vchod: výtah, nebo televizor na polici. Na místo přes schody až z nouze. */
  private naPodestu(k: 'vytah' | 'tv_vchod', sul: string, on: boolean) {
    const r = this.r,
      schody = new Set([this.up, this.down, this.jine].flatMap(q => (q ? q.tiles.map(p => this.lvl.i(...p)) : []))),
      R =
        ['schody', 'chodba', 'vestibul', 'hala_vstup'].map(t => this.rooms.find(q => q.type === t)).find(Boolean) ||
        this.rooms.slice().sort((a, b) => b.cells.length - a.cells.length)[0];
    if (!R) return;
    // výtah je na všech patrech nad sebou, pokud to půdorys dovolí
    this.r = rng(hash((k === 'vytah' ? this.b.id + '/' + this.sec : this.lvl.id) + sul));
    // nad schody by na ni nebylo vidět, ale lepší tam než nikde
    const jinde = { ...R, cells: R.cells.filter(p => !schody.has(this.lvl.i(...p))) };
    for (const q of [jinde, R]) if (['N', 'W', 'E', 'S'].some(walls => this.place(q, k, { walls, on, broken: !on }))) break;
    // výtah má svoje místo na všech patrech stejné: uhnout musí to, co viselo na jeho stěně
    for (const p of k === 'vytah' ? this.puts.filter(p => !PROPS[p.k].solid) : []) {
      const o = obrys(p);
      if (!this.naVytahu(p.k, o.x, o.z, o.w, o.d, p.ry)) continue;
      this.zrus(p);
      this.place(R, p.k, { walls: 'NWSE', on: p.on, broken: p.broken, seed: p.seed });
    }
    this.r = r;
  }
  private telka(flat: number) {
    const byt = this.flat(flat);
    if (byt && !byt.brick && !this.puts.some(p => p.k === 'televize' && this.rooms[p.room].flat === flat)) {
      // vlastní náhoda, ať se zbytek patra nezmění
      const r = this.r,
        R = this.rooms
          .filter(q => q.flat === flat && !['koupelna', 'predsin', 'skala'].includes(q.type))
          .sort((a, b) => b.cells.length - a.cells.length)[0];
      this.r = rng(hash(this.lvl.id + 'telka' + flat));
      if (R && this.place(R, 'televize', { on: true })) for (const s of this.seats) if (s.room === R.id) s.tv = true;
      this.r = r;
    }
  }
  /** Nábytek, který nic neschovává: stůl, televize, suť. Má číslo jako skříň, takže jde rozebrat stejně. */
  nabytek(): Box[] {
    return this.puts
      .filter(p => !(PROPS[p.k] as any).box && p.k !== 'tv_vchod' && p.k !== 'vytah')
      .map(p => {
        const d = PROPS[p.k],
          sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
          w = sw ? d.d : d.w,
          h = sw ? d.w : d.d,
          x = Math.round(p.x - w / 2),
          z = Math.round(p.z - h / 2);
        return {
          id: this.lvl.id + ':' + p.k + x + ',' + z,
          kind: p.k,
          cs: d.cs,
          x,
          z,
          w,
          d: h,
          tbl: '',
          seed: p.seed,
          room: p.room,
          h: d.h,
          ry: p.ry
        };
      });
  }
  /** Postaví věc i do plného bytu: napřed kam se vejde, a když nikam, vynese se jeden kus, který nic neschovává a překáží. */
  vmestnej(kam: Room[], k: PropKind, o: { walls?: string; r?: Rng; on?: boolean } = {}): Put | null {
    const L = this.lvl;
    for (const R of kam) {
      const p = (o.walls && this.place(R, k, o)) || this.place(R, k, { ...o, walls: undefined });
      if (p) return p;
    }
    for (const R of kam)
      for (const q of this.puts.filter(p => p.room === R.id && PROPS[p.k].solid && !(PROPS[p.k] as any).box && p.k !== k)) {
        const { puts, seats } = this,
          bylo = [L.solid.slice(), L.low.slice()];
        this.uber(p => p === q);
        const p = this.place(R, k, { ...o, walls: undefined });
        if (p) return p;
        // nepomohlo to, tak zůstane, kde byl
        this.puts = puts;
        this.seats = seats;
        bylo[0].forEach((v, i) => (L.solid[i] = v));
        bylo[1].forEach((v, i) => (L.low[i] = v));
      }
    return null;
  }
  /** Dodatečně uklidí věci, které se na své místo nehodí. */
  uber(co: (p: Put) => boolean) {
    const L = this.lvl;
    for (const p of this.puts.filter(co)) {
      const { x, z, w, d } = obrys(p);
      if (PROPS[p.k].solid) for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) L.solid[L.i(x + i, z + j)] = L.low[L.i(x + i, z + j)] = 0;
      this.seats = this.seats.filter(s => s.m[0] !== x || s.m[1] !== z || s.m[2] !== w || s.m[3] !== d);
    }
    this.puts = this.puts.filter(p => !co(p));
  }
  /** Vyhodí rozebraný nábytek (až po rozmístění, ať zbytek zůstane na svém místě). */
  private strip(gone: Record<string, number>) {
    const L = this.lvl;
    for (const b of [...L.boxes, ...this.nabytek()].filter(b => gone[b.id])) {
      // co visí na zdi nebo leží na zemi, to nikomu v cestě nestálo: pod kobercem může být postel a ta tam zůstala
      if ((PROPS as any)[b.kind].solid)
        for (let j = 0; j < b.d; j++)
          for (let i = 0; i < b.w; i++) {
            L.solid[L.i(b.x + i, b.z + j)] = 0;
            L.low[L.i(b.x + i, b.z + j)] = 0;
          }
      const cx = b.x + b.w / 2,
        cz = b.z + b.d / 2;
      this.puts = this.puts.filter(p => !(p.k === b.kind && Math.abs(p.x - cx) < 0.1 && Math.abs(p.z - cz) < 0.1));
      // zmizí jen místo na tomhle kusu, ne na křesle hned vedle ani pod tím, co visí nad ním
      if ((PROPS as any)[b.kind].solid) this.seats = this.seats.filter(s => s.m[0] !== b.x || s.m[1] !== b.z || s.m[2] !== b.w || s.m[3] !== b.d);
      if (LIGHTS[b.kind]) this.lamps = this.lamps.filter(l => l.room !== b.room || Math.hypot(l.x - cx, l.z - cz) > 0.9);
    }
    L.boxes = L.boxes.filter(b => !gone[b.id]);
    // bez televize se už nikdo nedívá
    for (const s of this.seats) if (s.tv && !this.puts.some(p => p.k === 'televize' && p.room === s.room)) s.tv = false;
  }
  /** V novém dřevěném domě postavil zedník kamna do každého bytu dřív, než se kdo nastěhoval: mají své místo a nábytek se staví kolem nich. */
  private kamnaDoBytu(): Put[] {
    return this.flats.flatMap(q => {
      if (q.brick || this.o.fixed?.[q.n]) return [];
      const r = rng(hash(this.lvl.id + 'kamna' + q.n)),
        P = ['obyvak', 'garsonka', 'loznice', 'pokoj', 'detsky', 'kuchyn'].flatMap(t => this.rooms.filter(R => R.flat === q.n && R.type === t));
      for (const R of P) {
        const p = this.place(R, 'kamna', { walls: 'NW', r }) || this.place(R, 'kamna', { r });
        if (p) return [p];
      }
      return [];
    });
  }
  /** Hlavní pokoj dostane to, kvůli čemu sem lidé chodí. Ostatní zůstane, jak to jeho obyvatel měl, a zbytek patra se nehne. */
  private otevriLidem(B: Flat) {
    const r0 = this.r;
    for (const R of this.rooms) {
      if (R.flat !== B.n || !vsem(B, R)) continue;
      for (const p of this.puts.filter(p => p.room === R.id)) this.zrus(p);
      this.r = rng(hash(this.lvl.id + R.ch + R.id + 'm:' + B.misto));
      zaridMisto(this, R, B, this.r);
    }
    this.r = r0;
  }
  private svickaZaOkno() {
    if (!this.o.svicka) return;
    const { p, on } = this.o.svicka,
      R = this.room(p[0], p[1]),
      q = R && this.polozka(R, 'svicka', p[0], p[1], p[2], { on }, true);
    if (q) ((q.x = p[3]), (q.z = p[4]));
  }
  private furnish() {
    const r0 = this.r;
    let r = this.r;
    const P = (R: Room, k: PropKind, o: any = {}) => this.place(R, k, o),
      maybe = (p: number, f: () => void) => {
        if (r.ch(p)) f();
      },
      ruin = this.b.ruin;
    if (this.nova && !jeByty(this.b) && !jeDum(this.b) && this.b.vez == null && this.b.stanic == null)
      [this.vyjev, ...this.nahradni] = this.o.zije ? [] : vyjevyPatra(this.b, this.f, this.rooms, this.o.vyjevy);
    for (const R of this.rooms) {
      const fx = this.o.fixed?.[R.flat];
      if (fx) {
        for (const p of fx.filter(q => this.room(Math.floor(q.x), Math.floor(q.z))?.id === R.id)) {
          const d = PROPS[p.k],
            sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
            w = sw ? d.d : d.w,
            h = sw ? d.w : d.d,
            x = Math.round(p.x - w / 2),
            z = Math.round(p.z - h / 2);
          if (d.solid)
            for (let j = 0; j < h; j++)
              for (let i = 0; i < w; i++)
                if (this.lvl.in(x + i, z + j)) {
                  this.lvl.solid[this.lvl.i(x + i, z + j)] = 1;
                  this.lvl.low[this.lvl.i(x + i, z + j)] = d.h < 1.3 ? 1 : 0;
                }
          this.add({ ...p, room: R.id }, x, z, w, h);
        }
        continue;
      }
      const F = this.flat(R.flat),
        th = F?.theme,
        n = R.cells.length,
        on = r.ch(0.5);
      if (F?.brick || (R.flat && this.o.novy?.(R.flat))) continue;
      // dodatečně otevřený byt má vlastní náhodu, ať se zbytek patra nezmění
      this.r = r = F?.odzdeno || F?.ceka ? rng(hash(this.lvl.id + 'cihly' + R.id)) : r0;
      // v podzemí má svoji náhodu každá místnost: voda, proud ani nález v jedné nepřerovnají regály v ostatních
      if (this.b.podz && this.f === -2) this.r = r = rng(hash(this.lvl.id + 'pz' + R.id));
      if (F?.odzdeno && (R.type === 'obyvak' || R.type === 'garsonka')) P(R, 'trezor');
      if (R.type === 'skala') continue;
      if (this.nova && R.type === 'kuchyn' && !F && this.b.vez == null) {
        // suť jako dřív, vybavení z vlastních čísel: zbytek patra zůstane, jak ho hráč zná
        maybe(ruin * 0.55, () => P(R, 'sut'));
        this.navic(R, () => this.zarid(R));
        continue;
      }
      if (this.b.name === 'РАДИО' && R.type === 'obyvak' && !this.puts.some(p => (p.k as string) === 'pult')) this.vysilani(R);
      if (this.nova && this.zarid(R)) {
        if (F && !this.byty && jeDum(this.b) && ['svetnice', 'jurta', 'obyvak'].includes(R.type))
          doplnDum(this, R, F, rng(hash(this.lvl.id + R.id)), on);
        continue;
      }
      if (this.byty && R.flat) {
        if (this.o.own?.has(R.flat)) continue;
        const B = F!,
          st = this.stavPokoje(R, B),
          rp = rng(hash(this.lvl.id + '|' + R.ch + R.id + '|' + B.theme));
        zaridPokoj(
          this,
          R,
          B,
          rp,
          on,
          B.styl.stav === 'vybrany' ? 'vybrany' : st,
          this.rooms.filter(q => q.flat === R.flat && q.id < R.id && hasWindow(q.type)).length
        );
        if (st !== 'ok') stopyStavu(this, R, rng(hash(this.lvl.id + R.id + st)), st);
        if (this.puts.some(p => p.room === R.id && p.k === 'televize')) for (const q of this.seats) if (q.room === R.id) q.tv = true;
        continue;
      }
      switch (R.type) {
        case 'loznice': {
          P(R, 'postel');
          if (n > 14) maybe(0.6, () => P(R, 'postel'));
          P(R, 'skrin', { walls: 'NW' }) || P(R, 'skrin');
          maybe(0.5, () => P(R, 'kober_zed', { walls: 'NW' }));
          maybe(0.4, () => P(R, 'siciak'));
          maybe(0.4, () => P(R, 'kufr'));
          maybe(0.3, () => P(R, 'lampa'));
          break;
        }
        case 'schody':
          // ve vestibulu metra je místo schodů šachta s eskalátory: nad ní topení nevisí
          if (jeVestibul(this.b, this.f, R)) break;
          if (this.f === 0) {
            P(R, 'radiator', { walls: 'NW' });
            maybe(0.4, () => P(R, 'krabice'));
          } else maybe(0.25, () => P(R, r.pick(['kvetina', 'krabice', 'kufr'] as PropKind[])));
          if (jeDum(this.b)) break;
          if (this.o.poVlaku?.krida) P(R, 'krida_zed', { walls: 'NW', r: rng(904) }) || P(R, 'krida_mala', { walls: 'NW', r: rng(906) });
          if (this.o.poVlaku?.lucerna) P(R, 'lucerna_hak', { walls: 'NW', on: true, r: rng(905) });
          break;
        case 'trida': {
          for (let i = 0; i < 6; i++) P(R, 'kuch_stul', { mid: true });
          for (let i = 0; i < 4; i++) P(R, 'zidle', { mid: true });
          P(R, 'skrin', { walls: 'NW' });
          P(R, 'knihovna', { walls: 'NW' });
          maybe(0.4, () => P(R, 'piano'));
          break;
        }
        case 'jidelna': {
          for (let i = 0; i < 4; i++) P(R, 'stul', { mid: true });
          for (let i = 0; i < 3; i++) P(R, 'zidle', { mid: true });
          P(R, 'linka', { walls: 'NW' });
          P(R, 'lednice', { walls: 'NW' });
          P(R, 'sporak', { walls: 'NW' });
          break;
        }
        case 'obchod': {
          for (let i = 0; i < 5; i++) P(R, 'regal', { mid: i > 1, walls: 'NW' });
          for (let i = 0; i < 3; i++) P(R, 'stul', { mid: true });
          P(R, 'lednice', { walls: 'NW' });
          for (let i = 0; i < 3; i++) P(R, 'krabice');
          P(R, 'sut');
          break;
        }
        case 'sklad': {
          for (let i = 0; i < 4; i++) P(R, 'regal', { walls: 'NWE' });
          for (let i = 0; i < 3; i++) P(R, r.pick(['bedna', 'krabice'] as PropKind[]));
          break;
        }
        case 'kancelar': {
          P(R, 'stul', { mid: true });
          P(R, 'zidle', { mid: true });
          P(R, 'skrin', { walls: 'NW' });
          P(R, 'knihovna', { walls: 'NW' });
          P(R, 'trezor');
          break;
        }
        case 'ordinace': {
          P(R, 'lekar', { walls: 'NW' }) || P(R, 'lekar');
          P(R, 'kuch_stul');
          P(R, 'skrin', { walls: 'NW' });
          maybe(0.5, () => P(R, 'zidle'));
          break;
        }
        case 'cekarna': {
          for (let i = 0; i < 5; i++) P(R, 'zidle');
          P(R, 'kvetina');
          break;
        }
        case 'kotle': {
          P(R, 'generator');
          for (let i = 0; i < 3; i++) P(R, 'kamna', { walls: 'NW' });
          P(R, 'ponk');
          for (let i = 0; i < 3; i++) P(R, 'bedna');
          P(R, 'sut');
          break;
        }
        case 'foyer': {
          P(R, 'stul');
          for (let i = 0; i < 3; i++) P(R, 'kreslo');
          P(R, 'kvetina');
          P(R, 'krabice');
          break;
        }
        case 'sal': {
          for (let i = 0; i < 14; i++) P(R, 'zidle', { mid: true });
          P(R, 'sut', { mid: true });
          P(R, 'piano');
          break;
        }
        case 'satna': {
          for (let i = 0; i < 3; i++) P(R, 'skrin', { walls: 'NW' });
          P(R, 'botnik');
          break;
        }
        case 'chodba': {
          for (let i = 0; i < 2; i++) P(R, 'zidle');
          P(R, 'kvetina');
          maybe(0.5, () => P(R, 'nastenka', { walls: 'N' }));
          break;
        }
      }
      maybe(ruin * 0.55, () => P(R, 'sut'));
    }
    // kdo se z vlaku nastěhoval do domku nebo jurty, má památku hned za dveřmi: schody tam nejsou
    const po = this.f === 0 && this.o.poVlaku;
    if (po && (po.krida || po.lucerna) && (jeDum(this.b) || !this.rooms.some(q => q.type === 'schody'))) {
      const V = (this.exit || []).map(t => this.room(...t)),
        L = [...V, ...['sin', 'jurta', 'predsin', 'chodba', 'svetnice'].map(t => this.rooms.find(q => q.type === t))].filter((q): q is Room => !!q);
      if (po.krida)
        L.some(R =>
          R.type === 'jurta'
            ? P(R, 'krida_deska', { walls: 'NW', r: rng(904) })
            : P(R, 'krida_zed', { walls: 'NW', r: rng(904) }) || P(R, 'krida_mala', { walls: 'NW', r: rng(906) })
        );
      if (po.lucerna) L.some(R => P(R, 'lucerna_hak', { walls: 'NW', on: true, r: rng(905) }));
    }
    this.r = r0;
  }
  /** Stav jednoho pokoje: oheň nikdy nesní celý byt a zborcený strop je jen někde. */
  private stavPokoje(R: Room, B: Flat): Stav {
    const s = B.styl.stav;
    if (s === 'ok' || s === 'vybrany') return 'ok';
    if (s === 'led' || s === 'prestavba') return s;
    if (s === 'ohen') return hash([this.lvl.id, R.ch, s].join()) % 100 < 62 || R.type === 'kuchyn' ? s : 'ok';
    // strop spadl v jednom pokoji
    const P = this.rooms.filter(q => q.flat === R.flat && ['obyvak', 'loznice', 'detsky', 'pokoj', 'garsonka'].includes(q.type));
    return P[hash(this.lvl.id + B.no) % P.length] === R ? s : 'ok';
  }
  /** Vymalování jedné místnosti bytu. */
  private styly = new Map<number, StylBytu>();
  private styl(R: Room): StylBytu | undefined {
    const B = this.byty && R.flat ? this.flat(R.flat) : undefined;
    if (!B) return;
    let s = this.styly.get(R.id);
    if (!s) this.styly.set(R.id, (s = proMistnost({ ...B.styl, stav: B.brick ? 'ok' : this.stavPokoje(R, B) }, R.type, hash(this.lvl.id + R.ch))));
    return s;
  }
  private build() {
    const L = this.lvl,
      y = this.y,
      g0 = (id: number) => this.geo[id];
    /** výhled obloukem ve vestibulu metra, zvlášť: z očí ho nahradí opravdová šachta */ let za: { g: GB; R: number } | undefined;
    // stěny pro pohled z očí se staví až později a mají vlastní náhodu, ať se tahle nehne
    let r = this.r,
      oci = false;
    // stanici a tunel kreslí moskevské metro celé samo, tady se kladou jen věci
    const metro = this.b.stanic != null && this.f < 0;
    for (const R of this.rooms) {
      if (metro) break;
      const { g } = g0(R.id),
        S = this.styl(R);
      g.t(0, y, 0);
      for (const [x, z] of R.cells) {
        const hole = this.down?.tiles.some(p => p[0] === x && p[1] === z) || this.podesta?.dira.some(p => p[0] === x && p[1] === z);
        if (hole) continue;
        const T = R.type,
          pv = this.nova || T === 'hala' ? povrchDomu(T, this.b) : undefined;
        if (T === 'skala' || T === 'p_zem' || T === 'w_tambur') continue;
        if (T === 'v_dira') {
          this.propast(g, x, z);
          continue;
        }
        if (S) {
          podlahaBytu(
            g,
            S,
            T,
            x,
            z,
            r,
            this.room(x - 1, z) !== R || this.room(x + 1, z) !== R || this.room(x, z - 1) !== R || this.room(x, z + 1) !== R
          );
          continue;
        }
        if (pv) {
          podlaha(g, pv.p, x, z, r);
          continue;
        }
        if (T === 'koupelna' || T === 'ordinace') {
          for (let i = 0; i < 3; i++)
            for (let j = 0; j < 3; j++)
              g.quad(
                [x + i / 3, 0, z + (j + 1) / 3],
                [x + (i + 1) / 3, 0, z + (j + 1) / 3],
                [x + (i + 1) / 3, 0, z + j / 3],
                [x + i / 3, 0, z + j / 3],
                (i + j + x + z) & 1 ? '#8d8f88' : '#6f7672',
                { j: 0.1 }
              );
        } else if (T === 'kuchyn' || T === 'jidelna' || T === 'obchod') {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++)
              g.quad(
                [x + i / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + j / 2],
                [x + i / 2, 0, z + j / 2],
                (i + j) & 1 ? '#8a7a5a' : '#6b4f38',
                { j: 0.09 }
              );
        } else if (T === 'schody' || T === 'kotle' || T === 'sklad' || T === 'chodba' || T === 'sklep') {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++)
              g.quad(
                [x + i / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + (j + 1) / 2],
                [x + (i + 1) / 2, 0, z + j / 2],
                [x + i / 2, 0, z + j / 2],
                T === 'chodba' ? ((i + j) & 1 ? '#7d7a6c' : '#5f6458') : '#6e6b62',
                { j: 0.07 }
              );
        } else
          for (let i = 0; i < 4; i++)
            for (let j = 0; j < 2; j++) {
              const a = i / 4,
                c = ((i & 1 ? 0.5 : 0) + j) / 2,
                z0 = z + Math.min(1, c),
                z1 = z + Math.min(1, c + 0.5);
              if (z1 > z0)
                g.quad(
                  [x + a, 0, z1],
                  [x + a + 0.25, 0, z1],
                  [x + a + 0.25, 0, z0],
                  [x + a, 0, z0],
                  r.pick(['#7a5a38', '#70512f', '#84633f', '#694a2b']),
                  { j: 0.09 }
                );
              if (i & 1)
                g.quad(
                  [x + a, 0, z + 0.5],
                  [x + a + 0.25, 0, z + 0.5],
                  [x + a + 0.25, 0, z],
                  [x + a, 0, z],
                  r.pick(['#7a5a38', '#70512f', '#84633f']),
                  { j: 0.09 }
                );
            }
      }
    }
    if (this.b.podz && this.f === -2) kresliP(this, g0);
    if (this.hala) kresliHalu(this, this.hala, this.o.hala!, id => ({ g: g0(id).g, w: g0(id).w }));
    for (const p of this.puts) {
      // co visí na zdi, zmizí i s ní, když se místnost ukáže jen jako obrys
      const zed = NASTENNE.has(p.k),
        g = g0(p.room)[zed ? 'w' : 'g'];
      g.at(
        p.x,
        zed ? y : 0,
        p.z,
        g => {
          g.t(0, 0, odZdi(p.k));
          zestarni(
            g.otiskni(odlitek(p.k, p.seed, p.on, p.broken, p.txt, this.o.stupen?.(this.rooms[p.room]?.flat, p), this.keStropu(p.k, p.x, p.z, p.ry))),
            this.styl(this.rooms[p.room])?.stav,
            y
          );
        },
        p.ry
      );
    }
    // zadní zdi místností (severní a západní hrany) + vnější jižní a východní zdi
    const out = new GB(3),
      door = '#5a3d26',
      /** vlak nemá omítku ani cihly: boky, čela a přechody kreslí plášť */ vlak = this.b.kind === 'souprava',
      plast = new GB(5),
      cela: Record<number, GB> = {},
      mriz: Record<number, { g: GB; ch: number }> = {};
    const wall = (g: GB, R: Room | undefined, x: number, z: number, s: 'N' | 'W' | 'S' | 'E', e: number, outer: boolean) => {
      // jižní a východní strana pokoje je vidět jen z očí: líc je o chlup dál než rub zdi za ní
      if (s === 'S')
        g.push()
          .t(x + 1, y, z + 1 - 0.006)
          .ry(Math.PI);
      else if (s === 'E')
        g.push()
          .t(x + 1 - 0.006, y, z)
          .ry(-Math.PI / 2);
      else g.push().t(x, y, s === 'N' ? z : z + 1);
      if (s === 'W') g.ry(Math.PI / 2);
      const T = R?.type,
        th = outer ? 0.26 : 0.12,
        zf = 0.06,
        zb = zf - th,
        tap = (this.b.styl && TAPETY[this.b.styl]) || PAPER,
        pal = tap[hash(L.id + (R?.flat || 0) + (T || '')) % tap.length],
        pv = T && (this.nova || T === 'hala') ? povrchDomu(T, this.b) : undefined,
        S = R && this.styl(R),
        /** kolikátý metr zdi to je: vzor musí navazovat */ m = s === 'N' ? x : s === 'W' ? L.oz + L.h - z : s === 'S' ? L.ox + L.w - x : z - L.oz,
        // na střeše věže je místo zdi jen zídka
        H = T === 'v_strecha' ? 0.95 : 2.62;
      // obraz přes celou stěnu jen na rovné severní zdi obýváku
      const obraz =
        S?.foto && R && s === 'N' && z === R.z0 && R.cells.filter(c => c[1] === R.z0).length > 3
          ? { od: Math.min(...R.cells.filter(c => c[1] === R.z0).map(c => c[0])), w: R.cells.filter(c => c[1] === R.z0).length }
          : undefined;
      const face = (a: number, b: number, y0: number, y1: number) => {
        if (b <= a || y1 <= y0) return;
        if (S) return tapeta(Q, g, S, a, b, y0, y1, zf, m, r, obraz);
        const band = (p: number, q: number, f: (i: number, u0: number, u1: number, yy0: number, yy1: number) => void, st: number) => {
          const Y0 = Math.max(p, y0),
            Y1 = Math.min(q, y1);
          if (Y1 <= Y0) return;
          const n = Math.max(1, Math.round((b - a) / st));
          for (let i = 0; i < n; i++) f(i, a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n, Y0, Y1);
        };
        if (!R) {
          band(0, 9, (i, u, v, p, q) => Q(g, u, p, v, q, zf, '#7f7b70', [0.85, 0.85, 1, 1]), 1);
          return;
        }
        if (pv && pv.s !== 'tapeta') {
          stena(Q, g, pv.s, pv.c, a, b, y0, y1, zf, r);
          return;
        }
        if (T === 'koupelna' || T === 'ordinace') {
          for (let k = 0; k < 5; k++)
            band(
              k * 0.32,
              (k + 1) * 0.32 - 0.012,
              (i, u, v, p, q) => Q(g, u + 0.006, p, v - 0.006, q, zf, (i + k) % 7 === 3 ? '#6f8f9a' : '#9aa09a', undefined, 0.09),
              0.32
            );
          band(1.6, 9, (i, u, v, p, q) => Q(g, u, p, v, q, zf, '#8b8a7e'), 0.5);
        } else if (
          T === 'kuchyn' ||
          T === 'schody' ||
          T === 'chodba' ||
          T === 'jidelna' ||
          T === 'cekarna' ||
          T === 'trida' ||
          T === 'sklad' ||
          T === 'kotle'
        ) {
          const c = T === 'kuchyn' ? '#6f8a78' : T === 'schody' ? '#4f6f7c' : T === 'kotle' || T === 'sklad' ? '#6d6a60' : '#647a5c';
          band(0, 1.45, (i, u, v, p, q) => Q(g, u, p, v, q, zf, c, [0.72, 0.72, 1, 1], 0.05), 0.5);
          band(1.45, 1.5, (i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.004, T === 'schody' ? '#7c3a2e' : '#3f4a3e'), 1);
          band(1.5, 9, (i, u, v, p, q) => Q(g, u, p, v, q, zf, '#a09c8c', [0.95, 0.95, 0.85, 0.85]), 0.5);
        } else {
          band(0, 0.12, (i, u, v, p, q) => Q(g, u, p, v, q, zf + 0.012, '#4a3322'), 1);
          band(
            0.12,
            9,
            (i, u, v, p, q) => {
              const c = pal[i & 1];
              Q(g, u, p, v, q, zf, c, [0.82, 0.82, 1, 1], 0.035);
              if (!(i & 1))
                for (let yy = 0.35 + (i % 4 ? 0.22 : 0); yy < 2.5; yy += 0.44)
                  if (yy > p + 0.05 && yy < q - 0.05) {
                    const m = (u + v) / 2;
                    g.quad([m - 0.035, yy, zf + 0.004], [m, yy - 0.05, zf + 0.004], [m + 0.035, yy, zf + 0.004], [m, yy + 0.05, zf + 0.004], pal[2], {
                      j: 0.1
                    });
                  }
            },
            0.125
          );
          if (r.ch(0.12)) {
            const u = r.f(a, b - 0.3),
              p = r.f(0.6, 1.9);
            if (p > y0 && p + 0.5 < y1)
              g.tri(
                [u, p, zf + 0.006],
                [u + r.f(0.2, 0.5), p + r.f(0, 0.2), zf + 0.006],
                [u + r.f(0, 0.3), p + r.f(0.3, 0.6), zf + 0.006],
                '#8f897a'
              );
          }
        }
      };
      // táž zeď má z obou stran jedny dveře: zapsané jsou u dlaždice za ní
      const [hx, hz, hs] = s === 'S' ? ([x, z + 1, 'N'] as const) : s === 'E' ? ([x + 1, z, 'W'] as const) : ([x, z, s] as const);
      const [ux, uz] = s === 'N' ? [1, 0] : [0, -1],
        dv = L.mrize ? L.doors.find(d => d.mriz && d.x === hx && d.z === hz && d.side === hs) : undefined;
      if (e === E_MRIZ || dv) {
        // mříž je vidět z obou stran, stačí jedna
        if (s === 'S' || s === 'E') return void g.pop();
        // kraj mříže dostane sloupek, uprostřed běží pruty dál
        const dal = (k: number) => L.in(x + ux * k, z + uz * k) && L.edge(x + ux * k, z + uz * k, s === 'N' ? 0 : -1, s === 'N' ? -1 : 0) === E_MRIZ;
        g.pop();
        const K = this.kdeMriz(x, z, s),
          q = (mriz[K.cela] ||= { g: new GB(K.cela + 5), ch: K.ch }).g;
        q.push().t(x, y, s === 'N' ? z : z + 1);
        if (s === 'W') q.ry(Math.PI / 2);
        kresliMriz(q, (zf + zb) / 2, H, !!dv, dal(-1), dal(1), m);
        q.pop();
        return;
      }
      // rub zdi a namalované nebe za oknem jsou jen pro pohled shora, z očí se vynechají
      const jenShora = (f: () => void) => {
        const a = g.emi.length;
        f();
        if (!oci) this.jenShora(g, a, g.emi.length);
      };
      const back = (a: number, b: number, y0: number, y1: number) => {
        if (oci) return;
        jenShora(() => g.quad([b, y0, zb], [a, y0, zb], [a, y1, zb], [b, y1, zb], '#050505', { j: 0 }));
      };
      if (e === E_WALL) {
        face(0, 1, 0, H);
        back(0, 1, 0, H);
        const brick = L.doors.find(d => d.brick && d.x === hx && d.z === hz && d.side === hs);
        if (brick) {
          for (let k = 0; k < 9; k++)
            for (let i = 0; i < 4; i++)
              Q(
                g,
                0.06 + i * 0.22 + (k & 1 ? 0.06 : 0),
                k * 0.23 + 0.01,
                0.06 + i * 0.22 + 0.2 + (k & 1 ? 0.06 : 0),
                k * 0.23 + 0.215,
                zf + 0.02,
                r.pick(['#7c4632', '#6d3d2c', '#8a5038'])
              );
        }
      } else if (e === E_WIN) {
        face(0, 1, 0, 0.88);
        face(0, 1, 2.32, H);
        // z vagonu je oknem opravdu vidět ven: krajina za ním ubíhá
        const vagon = this.b.kind === 'souprava';
        if (vagon) {
          back(0, 1, 0, 0.88);
          back(0, 1, 2.32, H);
        } else {
          back(0, 1, 0, H);
          if (!oci) jenShora(() => Q(g, 0, 0.88, 1, 2.32, zf - 0.14, '#26394a', [1.1, 1.1, 1.9, 1.9]));
        }
        // obloha za sklem: svítí podle toho, co je venku; dole je vidět kus sídliště
        if (!vagon && !oci)
          jenShora(() => {
            g.quad(
              [0, 1.16, zf - 0.138],
              [1, 1.16, zf - 0.138],
              [1, 2.32, zf - 0.138],
              [0, 2.32, zf - 0.138],
              '#ffffff',
              { e: 9, j: 0 },
              [0.62, 0.62, 1, 1]
            );
            g.quad(
              [0, 0.88, zf - 0.138],
              [1, 0.88, zf - 0.138],
              [1, 1.16, zf - 0.138],
              [0, 1.16, zf - 0.138],
              '#8f97a0',
              { e: 9, j: 0 },
              [0.5, 0.5, 0.75, 0.75]
            );
          });
        if (R && !vagon && (s === 'N' || s === 'W') && (!S || SVETLE.has(S.zav))) this.okna.push({ x, z, s, id: R.id });
        if (this.o.snih && !vagon) {
          // sníh nafoukaný na sklo: hřeben jde plynule přes sousední okna, nad ním po rozích jinovatka
          const snih = this.o.snih,
            w0 = s === 'N' ? x : -z,
            vr = (u: number) => {
              const q = w0 + u;
              return (
                0.96 +
                1.12 * snih * (0.62 + 0.22 * Math.sin(q * 0.9 + this.f * 2.1) + 0.13 * Math.sin(q * 2.7 + this.f) + 0.05 * Math.sin(q * 7.3)) -
                0.05 * this.f
              );
            },
            zs = zf - 0.125;
          for (let i = 0; i < 6; i++) {
            const a = i / 6,
              b = (i + 1) / 6,
              ya = clamp(vr(a), 0.9, 2.3),
              yb = clamp(vr(b), 0.9, 2.3);
            g.quad([a, 0.88, zs], [b, 0.88, zs], [b, yb, zs], [a, ya, zs], '#aebfce', { e: -0.22, j: 0.03 }, [0.62, 0.62, 1.12, 1.12]);
            g.quad([a, ya, zs], [b, yb, zs], [b, yb + 0.05, zs - 0.01], [a, ya + 0.05, zs - 0.01], '#e3ebf2', { e: -0.35, j: 0 });
          }
          // jinovatka roste z rohů skla jako vějíř, každý jinak veliký
          for (const k of [0, 1]) {
            const X = (q: number) => (k ? 1 - q : q),
              P = Array.from({ length: 6 }, (_, i): [number, number, number] => {
                const a = (i / 5) * 1.5708,
                  d = (0.13 + 0.17 * snih) * (0.72 + 0.4 * Math.abs(Math.sin(w0 * 3.1 + i * 2.4 + k)));
                return [X(0.03 + Math.sin(a) * d), 2.29 - Math.cos(a) * d * 1.35, zs];
              });
            for (let i = 0; i < 5; i++) {
              const [a, b] = k ? [P[i + 1], P[i]] : [P[i], P[i + 1]];
              g.tri([X(0.03), 2.29, zs], a, b, i % 2 ? '#c3d2dd' : '#b2c3d0', { e: -0.26, j: 0.03 });
            }
          }
          // co profouklo škvírou, leží na parapetu
          if (r.ch(0.3 * snih)) g.at(r.f(0.3, 0.7), 0.885, zf - 0.03, g => (g.s(1, 0.22, 0.4), g.sph(0.2, '#d6e0e9', { seg: 7 })));
        }
        g.quad([0, 0.88, zf - 0.14], [0, 0.88, zf], [0, 0.88, zf], [0, 0.88, zf - 0.14], '#888');
        const f = '#a59f8c';
        for (const q of [0, 0.5, 0.96]) Q(g, q, 0.88, q + 0.045, 2.32, zf - 0.1, f);
        Q(g, 0, 1.9, 1, 1.94, zf - 0.1, f);
        Q(g, 0, 0.88, 1, 0.93, zf - 0.1, f);
        Q(g, 0, 2.27, 1, 2.32, zf - 0.1, f);
        g.quad([0, 0.88, zf + 0.08], [1, 0.88, zf + 0.08], [1, 0.88, zf - 0.14], [0, 0.88, zf - 0.14], '#b5b0a0');
        if (vagon && stupen(vlakTed.up, 'opan') > 1) {
          // okno zakryl pancíř, závěs tu nemá co dělat
        } else if (oci && this.zastavene.has([x, z, s].join())) {
          // za skříní závěs nevisí
        } else if (S) {
          // u dvojokna visí závěs jen po krajích
          const vedle = (k: number) =>
            s === 'S'
              ? this.vpredu.has([x - k, z, s].join())
              : s === 'E'
                ? this.vpredu.has([x, z + k, s].join())
                : (s === 'N' ? L.in(x + k, z) && L.edge(x + k, z, 0, -1) : L.in(x, z - k) && L.edge(x, z - k, -1, 0)) === E_WIN;
          zaves(Q, g, S, zf, r, !vedle(-1), !vedle(1));
        } else if (T === 'cela') mrizoveOkno(g, zf);
        else if (r.ch(0.6)) {
          const c = r.pick(['#7a4a3a', '#6d7a5a', '#a09470', '#5c6a7a']);
          Q(g, 0.02, 0.7, 0.24, 2.5, zf + 0.05, c, [0.7, 0.8, 1, 0.9]);
          Q(g, 0.8, 0.7, 0.98, 2.5, zf + 0.05, c, [0.8, 0.7, 0.9, 1]);
        }
      } else {
        face(0, 0.06, 0, H);
        face(0.94, 1, 0, H);
        face(0.06, 0.94, 2.06, H);
        back(0, 1, 0, H);
        // zárubeň je skrz celou zeď: z druhé strany už stojí
        if (s === 'S' || s === 'E') return void g.pop();
        for (const q of [0.02, 0.9]) g.at(q + 0.04, 0, (zf + zb) / 2, g => g.box(0.08, 2.1, th + 0.05, '#4a3422', { ao: 0.1 }));
        g.at(0.5, 2.06, (zf + zb) / 2, g => g.box(0.96, 0.08, th + 0.05, '#4a3422'));
      }
      g.pop();
    };
    this.licOci = (g, R, x, z, s, e, q) => {
      [r, oci] = [q, true];
      wall(g, R, x, z, s, e, false);
      oci = false;
    };
    for (let z = L.oz; z < L.oz + L.h && !metro; z++)
      for (let x = L.ox; x < L.ox + L.w; x++) {
        const R = this.room(x, z)!,
          n = L.edge(x, z, 0, -1),
          w = L.edge(x, z, -1, 0);
        if (R.type === 'skala') {
          this.skalni(x, z, g0, out);
          continue;
        }
        if (vlak && (R.type === 'p_zem' || R.type === 'w_tambur')) {
          // co je mezi vagony, kreslí plášť vlaku; tady jen čelo vozu s dveřmi, jak je vidět z přechodu
          if (w && R.type === 'w_tambur' && x > L.ox) wall(g0(R.id).w, R, x, z, 'W', w, false);
          continue;
        }
        // otevřený vůz stěny nemá, jen nízké bočnice: ty kreslí taky plášť
        if (vlak && OTEVRENE.has(R.type)) continue;
        if (vlak) {
          // čelo vozu je zvlášť: kdo stojí v přechodu před ním, nesmí za ním zmizet
          if (n) wall(g0(R.id).w, R, x, z, 'N', n, z === L.oz);
          if (w) wall((cela[R.id] ||= new GB(R.id + 9)), R, x, z, 'W', w, false);
          continue;
        }
        if (R.type === 'p_zem') {
          // za zdí je jen zem: zvenku je vidět rub zdi
          if (n) wall(out, undefined, x, z, 'N', n, true);
          if (w) wall(out, undefined, x, z, 'W', w, true);
          continue;
        }
        if (this.sk(x, z - 1) || this.sk(x - 1, z)) {
          // za zdí je skála: líc kreslí kus skály, ne omítka
          if (n && !this.sk(x, z - 1)) wall(g0(R.id).w, R, x, z, 'N', n, z === L.oz);
          if (w && !this.sk(x - 1, z)) wall(g0(R.id).w, R, x, z, 'W', w, x === L.ox);
          continue;
        }
        if (n) wall(g0(R.id).w, R, x, z, 'N', n, z === L.oz);
        if (w) wall(g0(R.id).w, R, x, z, 'W', w, x === L.ox);
      }
    // jurta nemá rohy: plsť se v nich ohýbá po mříži dokola
    for (const R of this.rooms) {
      if (R.type !== 'jurta') continue;
      const k = 0.62,
        s = k * Math.SQRT2;
      for (const [x, z, ry] of [
        [R.x0, R.z0 + k, Math.PI / 4],
        [R.x1 - k, R.z0, -Math.PI / 4],
        [R.x0 + k, R.z1, (3 * Math.PI) / 4]
      ]) {
        const g = g0(R.id).w;
        g.push().t(x, y, z).ry(ry);
        stena(Q, g, 'plst', undefined, 0, s, 0, 2.62, 0.02, r);
        g.pop();
      }
    }
    if (this.dira) {
      // z probořené zdi zbyly zubaté okraje a hromádka cihel
      const { x, z, s } = this.dira,
        R = this.room(x, z)!,
        g = g0(R.id).w,
        q = rng(hash(L.id + 'zuby'));
      g.push().t(x, y, s === 'N' ? z : z + 1);
      if (s === 'W') g.ry(Math.PI / 2);
      for (let k = 0; k < 12; k++) {
        const v = k * 0.22,
          a = k > 8 ? 0.5 : 0.07 + q.f(0, 0.16) + (k > 6 ? 0.12 : 0),
          b = k > 8 ? 0.5 : 0.07 + q.f(0, 0.16) + (k > 6 ? 0.12 : 0);
        for (const [u0, u1] of [
          [0, a],
          [1 - b, 1]
        ])
          g.at((u0 + u1) / 2, v, 0, g => g.box(u1 - u0, 0.2, 0.14, q.pick(['#7a4734', '#6d3f2f', '#85503b']), { j: 0.12, ao: 0.08 }));
      }
      for (let i = 0; i < 14; i++)
        g.at(
          q.f(0.02, 0.98),
          0,
          q.ch(0.5) ? q.f(-0.5, -0.12) : q.f(0.12, 0.5),
          g => g.box(q.f(0.08, 0.2), q.f(0.05, 0.11), q.f(0.07, 0.12), q.pick(['#7a4734', '#6d3f2f', '#8f897a']), { j: 0.15 }),
          q.f(0, 3)
        );
      g.pop();
    }
    if (this.b.kind === 'souprava')
      // co je na vlaku namontované, je vidět i zevnitř
      for (const R of this.rooms) {
        const i = Math.floor((R.x0 - L.ox) / (VAG_L + MUSTEK)); // kolikátý vagon
        if (R.x1 - R.x0 < VAG_L - 1 || OTEVRENE.has(R.type)) continue;
        const g = g0(R.id).w;
        g.push().t(R.x0, y, L.oz);
        for (const l of vybavaUvnitr(g, vlakTed.up, i, oknaVagonu(R.type), rng(hash(L.id + 'vyb' + i))))
          this.lamps.push({ ...l, x: R.x0 + l.x, y: y + l.y, z: L.oz + l.z, room: R.id });
        g.pop();
      }
    if (vlak)
      for (const l of plastVlaku(plast, (x, z) => g0(this.room(x, z)!.id), vlakTed.vag, vlakTed.up, L.ox, L.oz, y))
        this.lamps.push({ ...l, room: this.room(l.mx, l.mz)!.id });
    const ex = (x: number, z: number) => this.exit?.some(p => p[0] === x && p[1] === z);
    for (let x = L.ox; x < L.ox + L.w && !metro && !vlak; x++)
      if (this.side || !ex(x, L.oz + L.h - 1)) wall(out, undefined, x, L.oz + L.h, 'N', E_WALL, true);
    for (let z = L.oz; z < L.oz + L.h && !metro && !vlak; z++)
      if (!this.side || !ex(L.ox + L.w - 1, z)) wall(out, undefined, L.ox + L.w, z, 'W', E_WALL, true);
    // schodiště
    if (this.rooms.some(q => q.type === 'schody')) {
      const fl = (p: { tiles: P2[] } | undefined, dy: number) => {
        if (!p) return;
        const g = g0(this.room(...p.tiles[0])!.id).g,
          n = p.tiles.length,
          a = p.tiles[n - 1];
        g.push().t(a[0] + 0.5, 0, a[1] + 0.5);
        if (this.side) g.ry(Math.PI / 2);
        if (this.zpet) g.ry(Math.PI);
        const rs = this.zpet ? -1 : 1;
        const st = n * 4,
          sg = this.side ? 1 : 1;
        for (let i = 0; i < st; i++) {
          const d = i / 4 - 0.5 + 0.125,
            h = (i + 1) * 0.155;
          if (dy > 0) g.at(0, 0, d * sg, g => g.box(0.98, h, 0.25, '#77746a', { top: '#8d897d', ao: 0.4 }));
          else g.at(0, -h - 0.02, d * sg, g => g.box(0.98, 0.1, 0.25, '#55534c', { top: '#6a675e' }));
        }
        if (dy > 0) {
          g.tube(
            [
              [-0.49 * rs, 0.9, -0.4],
              [-0.49 * rs, 0.9 + st * 0.155, st / 4 - 0.5]
            ],
            0.03,
            '#5a2e22'
          );
          for (let i = 0; i <= st; i += 3)
            g.tube(
              [
                [-0.49 * rs, i * 0.155, i / 4 - 0.45],
                [-0.49 * rs, 0.9 + i * 0.155, i / 4 - 0.45]
              ],
              0.014,
              '#3a3a38',
              { seg: 4 }
            );
        } else {
          for (const q of [-0.49, 0.49])
            g.quad([q, -2, -0.5], [q, -2, n - 0.5], [q, 0, n - 0.5], [q, 0, -0.5], '#2b2a27').quad(
              [q, -2, n - 0.5],
              [q, -2, -0.5],
              [q, 0, -0.5],
              [q, 0, n - 0.5],
              '#2b2a27'
            );
          g.tube(
            [
              [0.49 * rs, 0.9, -0.5],
              [0.49 * rs, 0.9, n - 0.6]
            ],
            0.03,
            '#5a2e22'
          );
        }
        g.pop();
      };
      const V = this.rooms.find(R => jeVestibul(this.b, this.f, R)),
        P = this.podesta;
      if (P) kresliPodestu(g0(P.R.id).g, this, P, 0, false, this.f + 1 < this.vrch - 1);
      else fl(this.up, 1);
      fl(this.jine, 1);
      if (!V) P || fl(this.down, -1);
      else {
        const { g } = g0(V.id),
          on = this.metroSviti();
        za = { g: new GB(hash(L.id + 'za')), R: V.id };
        g.push().t(L.ox, 0, L.oz);
        for (const [x, h, z] of kresliVestibul(g, on, hash(L.id + 'vest'), za.g))
          this.lamps.push({ x: L.ox + x, y: y + h, z: L.oz + z, color: 0xffd9a0, int: 7, dist: 9, room: V.id });
        g.pop();
      }
    }
    // modely
    const add = (g: GB, m: WMat, cast = true) => {
      if (!g.tris) return;
      const o = new THREE.Mesh(g.build(), m);
      o.castShadow = cast;
      o.receiveShadow = true;
      this.root.add(o);
      return o;
    };
    const zdivo = () =>
      wmat({
        grunge: 0.75,
        double: true,
        key: 'wall',
        frag: `if(!gl_FrontFacing) diffuseColor.rgb=vec3(.012,.012,.014); else if(uCutY-vWp.y<.045) diffuseColor.rgb=vec3(.42,.40,.35);`
      });
    for (const R of this.rooms) {
      const mr = wmat({ grunge: 0.8, double: true, pred: true }),
        mw = zdivo();
      this.mr.push(mr);
      this.mw.push(mw);
      mr.u.uDim.value = mw.u.uDim.value = 0.05;
      mw.u.uCutY.value = y + 1;
      mr.u.uCutY.value = y + 0.62;
      add(this.geo[R.id].g, mr);
      this.zdi.push(add(this.geo[R.id].w, mw));
      if (cela[R.id]) {
        const mc = (this.mc[R.id] = zdivo());
        mc.u.uDim.value = 1;
        mc.u.uCutY.value = y + 1;
        add(cela[R.id], mc);
      }
    }
    for (const [id, q] of Object.entries(mriz)) {
      const m = wmat({ grunge: 0.7, double: true, key: 'mriz', ...ROZESTUP });
      m.u.uDim.value = 0.05;
      m.u.uCutY.value = y + 0.62;
      this.mz[+id] = { m, ch: q.ch };
      add(q.g, m);
    }
    if (za) {
      this.zaObloukem = add(za.g, this.mr[za.R], false);
      this.zaObloukem?.position.set(L.ox, y, L.oz);
    }
    if (this.hala) dilyHaly(this, this.hala, id => this.mr[id]);
    const mo = wmat({
      grunge: 0.9,
      double: true,
      key: 'wall',
      frag: `if(!gl_FrontFacing) diffuseColor.rgb=vec3(.012,.012,.014); else if(uCutY-vWp.y<.045) diffuseColor.rgb=vec3(.42,.40,.35);`
    });
    mo.u.uCutY.value = y + 0.62;
    mo.u.uDim.value = 0.7;
    this.rub = add(out, mo);
    if (vlak) add(plast, wmat({ grunge: 0.8, double: true }));
    for (const R of this.rooms) {
      const O = this.okna.filter(o => o.id === R.id),
        otvor: [number, number] | undefined = R.type === 'jurta' ? [(R.x0 + R.x1) / 2, (R.z0 + R.z1) / 2] : undefined,
        p =
          O.length || otvor
            ? paprsky(O, y, (a, b) => this.room(Math.floor(a), Math.floor(b)) === R, otvor)
            : ([null, null] as ReturnType<typeof paprsky>);
      this.pr.push(p);
      for (const m of p) if (m) this.root.add(m);
    }
    for (const d of L.doors) {
      if (d.brick) continue;
      const g = new GB(hash(d.id)),
        /** dveře prozradí, jak se za nimi žilo: odřená prkna, oloupaná barva, obyčejný nátěr, lakované dřevo s mosazí, koženka se cvočky */
        bl = (d.kind === 'byt' && this.byty && this.flat(d.flat)?.bl) ?? 2,
        c =
          d.kind !== 'byt'
            ? '#8f8872'
            : bl === 4
              ? ['#4a1f1c', '#2c2320', '#3b2a1c', '#23302a'][hash(d.id) % 4]
              : bl === 0
                ? ['#6a5a48', '#5a5648', '#74634c'][hash(d.id) % 3]
                : bl === 1
                  ? ['#4d5a48', '#5a4a3c', '#4a5560', '#6b5236'][hash(d.id) % 4]
                  : bl === 3
                    ? ['#5a2e1c', '#4a2a1a', '#3a2c20', '#4b3324'][hash(d.id) % 4]
                    : ['#5c3a24', '#4a4f3a', '#6b4a30', '#3f3a3c', '#6d2f26'][hash(d.id) % 5];
      g.at(0.43, 0.02, 0, g => {
        if (d.mriz) return mrizoveKridlo(g, hash(d.id));
        g.box(0.86, 2.02, 0.05, c, { ao: 0.15 });
        if (d.kind === 'byt' && bl === 4) return kozenka(g, c);
        for (const [a, b] of [
          [0.18, 0.85],
          [1.05, 1.85]
        ]) {
          Q(g, -0.32, a, 0.32, b, 0.031, c, [0.72, 0.72, 0.8, 0.8]);
          Q(g, -0.28, a + 0.04, 0.28, b - 0.04, 0.036, c, [0.95, 0.95, 1.1, 1.1]);
        }
        if (d.kind === 'byt') {
          if (bl === 3) return dobre(g, c);
          if (bl === 0) odrene(g, hash(d.id), c);
          if (bl === 1) loupane(g, hash(d.id), c);
          if (bl > 0) Q(g, -0.08, 1.54, 0.08, 1.62, 0.045, bl === 1 ? '#77736a' : '#b59a4a');
        }
        g.at(0.34, 0.98, 0.05, g => g.box(0.05, 0.05, 0.05, '#a8a08a'));
        g.at(0.3, 0.99, 0.075, g => g.box(0.13, 0.025, 0.02, '#a8a08a'));
      });
      if (!d.mriz) g.at(0.43, 0.02, 0, g => zadekDveri(g, d.kind === 'byt' ? '#8f8872' : c, d.kind === 'byt'), Math.PI);
      const m = add(g, (d.mriz && this.mz[this.kdeMriz(d.x, d.z, d.side).cela]?.m) || this.mc[d.a] || this.mw[d.a])!;
      const o = new THREE.Group();
      o.add(m);
      this.root.add(o);
      o.position.set(d.side === 'N' ? d.x + 0.07 : d.x, y, d.side === 'N' ? d.z : d.z + 0.93);
      const base = d.side === 'N' ? 0 : Math.PI / 2;
      o.rotation.y = base + (d.open ? 1.75 : 0);
      this.leaf.set(d, { o, a: base });
    }
  }
  /** Která cela a která chodba stojí po stranách téhle mříže. */
  private kdeMriz(x: number, z: number, s: 'N' | 'W') {
    const a = this.room(x, z)!,
      b = this.room(s === 'N' ? x : x - 1, s === 'N' ? z - 1 : z)!;
    return /^chodba/.test(a.type) ? { cela: b.id, ch: a.id } : { cela: a.id, ch: b.id };
  }
  private sk(x: number, z: number) {
    return this.room(x, z)?.type === 'skala';
  }
  /** Propadlá podlaha: ulomené okraje, trčící dráty a o patro níž suť. */
  private propast(g: GB, x: number, z: number) {
    const r = this.r,
      je = (a: number, b: number) => this.room(x + a, z + b)?.type === 'v_dira',
      H = 3.1;
    g.quad([x, -H, z + 1], [x + 1, -H, z + 1], [x + 1, -H, z], [x, -H, z], '#2a2622', { j: 0.2 });
    if (r.ch(0.4))
      g.at(x + r.f(0.2, 0.8), -H, z + r.f(0.2, 0.8), g =>
        g
          .push()
          .ry(r.f(0, 3))
          .rx(r.f(-0.3, 0.3))
          .box(r.f(0.4, 1), r.f(0.1, 0.35), r.f(0.3, 0.7), r.pick(['#6a645a', '#7c4632', '#57524a']))
          .pop()
      );
    const kraj = (a: number, b: number) => {
      // tloušťka desky a pod ní cihla, která mizí ve tmě
      g.quad([a, -0.32, b], [a + 1, -0.32, b], [a + 1, 0, b], [a, 0, b], '#8d887a', { j: 0.1 });
      g.quad([a, -H, b - 0.02], [a + 1, -H, b - 0.02], [a + 1, -0.32, b - 0.02], [a, -0.32, b - 0.02], '#5a3a2c', { j: 0.12 }, [0.2, 0.2, 0.8, 0.8]);
      const q = r.f(0.08, 0.34);
      g.tri([a + r.f(0, 0.4), 0.012, b], [a + r.f(0.3, 0.7), 0.012, b + q], [a + r.f(0.6, 1), 0.012, b], '#7b7568');
      if (r.ch(0.45)) {
        const u = a + r.f(0.1, 0.9);
        g.tube(
          [
            [u, -0.12, b],
            [u + r.f(-0.1, 0.1), -0.15, b + r.f(0.25, 0.6)],
            [u + r.f(-0.2, 0.2), -r.f(0.3, 0.6), b + r.f(0.4, 0.8)]
          ],
          0.016,
          '#7b4a30',
          { seg: 4 }
        );
      }
    };
    if (!je(0, -1)) kraj(x, z);
    if (!je(-1, 0)) {
      g.push()
        .t(x, 0, z + 1)
        .ry(Math.PI / 2);
      kraj(0, 0);
      g.pop();
    }
  }
  /** Skála mezi štolami: za místností vysoká, před ní jen nízký okraj. */
  private skalni(x: number, z: number, g0: (id: number) => { g: GB; w: GB }, out: GB) {
    const vz = (a: number, b: number) => {
        const R = this.room(x + a, z + b);
        return R && R.type !== 'skala' ? R : undefined;
      },
      /** 2 vysoká, 1 nízká, 0 nic */
      jaka = (a: number, b: number) =>
        vz(a, b)
          ? 0
          : vz(a, b + 1) || vz(a + 1, b) || vz(a + 1, b + 1)
            ? 2
            : vz(a, b - 1) || vz(a - 1, b) || vz(a - 1, b - 1) || vz(a + 1, b - 1) || vz(a - 1, b + 1)
              ? 1
              : 0,
      ja = jaka(0, 0),
      za = vz(0, 1) || vz(1, 0) || vz(1, 1);
    if (!ja) return;
    // mezi dvěma stejně vysokými kusy se stěna nekreslí: v řezu by trčela uprostřed
    const jih = jaka(0, 1) < ja,
      vychod = jaka(1, 0) < ja,
      B = skalaP(this.b.podz?.d),
      g = za ? g0(za.id).w : out;
    g.push().t(0, this.y, 0);
    kusSkaly(g, x, z, ja === 2 ? 2.4 : 0.47, this.r, jih, vychod, B);
    g.pop();
  }
  /** co je vidět obloukem dolů k metru, malované pro pohled shora */ private zaObloukem?: THREE.Mesh;
  /** líc zdi z druhé strany a strop, které jsou vidět jen z očí */ private licOci!: (
    g: GB,
    R: Room,
    x: number,
    z: number,
    s: 'S' | 'E',
    e: number,
    r: Rng
  ) => void;
  /** okna v průčelí, kudy se dá dívat jen z očí */ private vpredu = new Set<string>();
  private zastavene = new Set<string>();
  private skla?: Set<string>;
  private zdi: (THREE.Mesh | undefined)[] = [];
  private rub?: THREE.Mesh;
  /** od kterého vrcholu po který je ve zdech místnosti to, co z očí vidět být nesmí */ private prebytek = new Map<GB, number[]>();
  private jenShora(g: GB, a: number, b: number) {
    const L = this.prebytek.get(g) || this.prebytek.set(g, []).get(g)!;
    if (L.at(-1) === a) L[L.length - 1] = b;
    else L.push(a, b);
  }
  private oci?: THREE.Group;
  private bezRubu: (THREE.BufferAttribute | null)[] = [];
  private ociOn = false;
  /** Pohled z očí: stěny dokola, strop a skutečná okna. Postaví se, až když se tak hráč poprvé podívá. */
  zOci(on: boolean) {
    if (on === this.ociOn) return;
    this.ociOn = on;
    if (on && !this.oci) {
      this.root.add((this.oci = postavOci(this.proOci())));
      if (this.zaObloukem) {
        const s = sachtaZOci(this.metroSviti());
        s.position.copy(this.zaObloukem.position);
        this.oci.add(s);
      }
      this.bezRubu = this.geo.map(q => {
        const N = this.prebytek.get(q.w);
        if (!N) return null;
        const n = this.zdi[this.geo.indexOf(q)]!.geometry.attributes.position.count,
          I: number[] = [];
        for (let i = 0, k = 0; i < n; i++) {
          while (k < N.length && i >= N[k + 1]) k += 2;
          if (!(k < N.length && i >= N[k])) I.push(i);
        }
        return new THREE.BufferAttribute(new Uint32Array(I), 1);
      });
    }
    if (this.oci) this.oci.visible = on;
    if (this.zaObloukem) this.zaObloukem.visible = !on;
    this.zdi.forEach((m, i) => m && this.bezRubu[i] && m.geometry.setIndex(on ? this.bezRubu[i] : null));
    if (this.rub) this.rub.visible = !on;
  }
  /** Co z patra potřebuje ten, kdo k němu přidělává stěny a strop pro pohled z očí. */
  private proOci(): ProOci {
    return {
      F: this,
      lic: this.licOci,
      styl: R => this.styl(R),
      mat: this.mw,
      vpredu: this.vpredu,
      zastavene: this.zastavene,
      zpet: this.zpet,
      okenVpredu: f => this.oknaVpredu(f)
    };
  }
  /** Okna v průčelí, která jsou vidět zvenku: uvnitř o nich hra shora neví, stojí v řezu. */
  /** Je v téhle zdi okno? Ví to i o průčelí, které shora stojí v řezu a jako okno se netváří. */
  okno(x: number, z: number, dx: number, dz: number): boolean {
    if (this.lvl.edge(x, z, dx, dz) === E_WIN) return true;
    if (dx < 0 || dz < 0) return false;
    if (!this.skla) {
      this.skla = new Set();
      this.oknaVpredu((a, b, s) => this.skla!.add([a, b, s].join()));
    }
    return this.skla.has([x, z, dz ? 'S' : 'E'].join());
  }
  /** Zakryje věc postavená na tomhle místě nějaké okno? */
  predOknem(k: PropKind, x: number, z: number, w: number, h: number): boolean {
    const d = PROPS[k];
    if (!d.solid || d.h < 1.3 || TENKE.has(k)) return false;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++)
        for (const [dx, dz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) if (this.okno(x + i, z + j, dx, dz)) return true; // prettier-ignore
    return false;
  }
  /** Stojí na tom poli něco vysokého, ale tenkého, přes co je vidět ven? */
  skrz(x: number, z: number): boolean {
    return this.puts.some(p => TENKE.has(p.k) && Math.floor(p.x) === x && Math.floor(p.z) === z);
  }
  private oknaVpredu(put: (x: number, z: number, s: 'S' | 'E') => void) {
    const { b, sec, f, lvl: L, side: dir } = this;
    if (f < 0 || b.kind === 'jurta' || b.kind === 'bunkr' || b.kind === 'souprava' || b.stanic != null) return;
    const t0 = b.styl ? patro(b, sec, f) : b.tpl[sec],
      tw = t0.rows[0].length,
      ulice = (x: number, z: number) => !b.slep?.some(q => x >= q[0] && x < q[2] && z >= q[1] && z < q[3] && f < q[4]),
      dej = (x: number, z: number, s: 'S' | 'E') => {
        if (!L.in(x, z) || this.exit?.some(p => p[0] === x && p[1] === z)) return;
        if (ulice(s === 'E' ? x + 1 : x, s === 'S' ? z + 1 : z)) put(x, z, s);
      },
      dokola = (k: 'F' | 'L' | 'R', na: (i: number) => void) => {
        for (const q of runs(t0, k)) {
          if (!hasWindow(q.type)) continue;
          const w = q.b - q.a,
            n = w >= 6 ? 2 : 1;
          for (let k = 0; k < n; k++) {
            const c = q.a + (w * (k + 0.5)) / n;
            na(Math.floor(c - 0.5));
            if (w >= 4) na(Math.floor(c + 0.5));
          }
        }
      };
    dokola('F', i => (dir ? dej(L.ox + L.w - 1, L.oz + tw - 1 - i, 'E') : dej(L.ox + i, L.oz + L.h - 1, 'S')));
    if (!dir && sec === b.tpl.length - 1) dokola('R', i => dej(L.ox + L.w - 1, L.oz + i, 'E'));
    if (dir && sec === 0) dokola('L', i => dej(L.ox + i, L.oz + L.h - 1, 'S'));
  }
  setDoor(d: Door, open: boolean) {
    d.open = open;
    if (!d.brick) this.lvl.setEdge(d.x, d.z, d.side, open ? E_OPEN : d.kind === 'byt' && !this.o.own?.has(d.flat) ? E_LOCK : E_SHUT);
  }
  /** Jak vysoko nad podlahou se věci v místnosti ještě kreslí: nejvyšší musí být celá, maják na střeše i se špicí. */
  private vysky: number[] = [];
  private vyskaVeci(R: Room) {
    if (R.type === 'v_strecha') return 40;
    return Math.max(4, ...this.puts.filter(p => p.room === R.id).map(p => PROPS[p.k].h + 0.2));
  }
  /** Přebuduje modely místnosti (po stavbě v základně se volá znovu celý konstruktor). */
  view(vis: Set<number>, cur: number, dt: number, boj = false) {
    denniTik(dt);
    if (this.hala) tocHalu(this.hala, this.o.hala!, dt);
    const /** z očí stojí všechny zdi a mění se to při mrknutí */ oci = this.ociOn,
      k = oci ? 1 : 1 - Math.exp(-dt * 7),
      y = this.y,
      M = this.rooms[cur],
      // vagony stojí za sebou a nezakrývají se: celý vlak je vidět a svítí naráz
      vlak = this.b.kind === 'souprava';
    this.rooms.forEach((R, i) => {
      const v = vlak || vis.has(i),
        d = i === cur ? 1 : v ? 0.92 : oci ? 0.5 : R.seen ? 0.3 : 0.045,
        // stěny ostatních místností jen jako obrys, v boji ještě nižší: nikdo za nimi nesmí zmizet
        // čelo vozu u přechodu stojí před vozem: vysoké je, jen když v přechodu hráč je
        // vestibul metra je jedna hala: zadní stěna s obloukem nikoho nezakryje
        h = oci ? 9 : i === cur || (vlak && !boj && R.type !== 'w_tambur') || jeVestibul(this.b, this.f, R) ? 2.64 : boj ? 0.24 : 0.62;
      if (v) R.seen = true;
      const a = this.mr[i].u,
        w = this.mw[i].u;
      a.uDim.value = lerp(a.uDim.value, d, k);
      // co je v místnosti, kam ještě nenahlédl, hráč neví: žádné černé bedny, jen obrys zdí
      a.uCutY.value = R.seen || oci ? lerp(a.uCutY.value, y + (this.vysky[i] ||= this.vyskaVeci(R)), k) : y + 0.62;
      if (M && i !== cur && !oci) a.uPred.value.set(M.x0, M.z0, M.x1, M.z1);
      else a.uPred.value.set(0, 0, -1, -1);
      w.uDim.value = lerp(w.uDim.value, i === cur ? 1 : d * 0.95, k);
      w.uCutY.value = lerp(w.uCutY.value, y + h, k);
      const c = this.mc[i]?.u;
      if (c) {
        c.uDim.value = w.uDim.value;
        c.uCutY.value = lerp(c.uCutY.value, y + (!oci && M?.type === 'w_tambur' && M.x1 <= R.x0 && R.x0 - M.x1 < 2 ? 0.62 : h), k);
      }
      if (this.pr[i]) svitDoMistnosti(this.pr[i], i === cur ? (boj ? 0.55 : 1) : v ? 0.5 : 0);
    });
    for (const id in this.mz) {
      const { m, ch } = this.mz[id],
        c = this.rooms[+id];
      m.u.uDim.value = Math.max(this.mw[+id].u.uDim.value, this.mw[ch].u.uDim.value);
      m.u.uCutY.value = lerp(m.u.uCutY.value, y + (c.seen || oci || this.rooms[ch].seen ? 2.64 : 0.62), k);
    }
    for (const [d, l] of this.leaf) l.o.rotation.y = lerp(l.o.rotation.y, l.a + (d.open ? 1.75 : 0), k);
    for (const l of this.lamps) l.on = vlak || vis.has(l.room);
    this.cur = cur;
  }
  dispose() {
    this.root.removeFromParent();
    pust('dum', this.root);
  }
}
