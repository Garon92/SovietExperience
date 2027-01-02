// Věci, podle kterých se v bytě pozná, kdo v něm žil a jak vypadal jeho poslední den. Tvary berou ze stavebnic props-street.ts,
// dominanty.ts a props-vnitrek.ts. Počátek = střed půdorysu na podlaze, záda k −Z (zeď), čelo k +Z. Jen barvy vrcholů a svit.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import {
  C,
  V2,
  V3,
  C3,
  Cl,
  CF,
  PI,
  TAU,
  mx,
  dk,
  sst,
  lp,
  nz,
  q4,
  t3,
  patch,
  tiles,
  rug,
  pipe,
  crv,
  ext,
  disc,
  blob,
  mound,
  chunk,
  debris
} from './props-street';
import { Kresli, Svetlo, slovnik, zar, nos, lano, rot, valec, kolo, pas, kv } from './dominanty';
import { fosna, nater, ob, vod, kr, kontr, lahev, sklenice, svicka, polstar, nadoba, knihy, list, latka, merak, obruc, vypln } from './props-vnitrek';

const MOS = '#b48c3a',
  CHR = '#a8aaa6',
  KOV = '#66645e',
  TMA = '#1a1714',
  PAP = '#cfc6a8',
  LEN = '#c9bda0',
  LESK = -0.35;
const LATKY: Cl[] = ['#8a3a30', '#35566e', '#5f7348', '#b08a3e', '#6b4a68', '#9c5a34', '#3f6f6a', '#a89a82'];
const HRBETY: Cl[] = ['#7a2f28', '#2f4a5e', '#4f6040', '#8a6a34', '#5a3f58', '#3f3a34', '#93603a'];
/** Čtyři nohy stolku. */
const nohy = (g: GB, x: number, z: number, w: number, d: number, h: number, c: CF, t = 0.045) => {
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1]
  ])
    nos(g, [x + (a * w) / 2, 0, z + (b * d) / 2], [x + (a * w) / 2, h, z + (b * d) / 2], t, t, c);
};
/** Prostý stůl: deska, luby, nohy. Vrací výšku desky. */
const stolek = (g: GB, w: number, d: number, h: number, c: Cl, s = 0, z = 0) => {
  const D = fosna(c, s, 0, 0.3);
  nohy(g, 0, z, w - 0.1, d - 0.1, h - 0.04, fosna(c, s + 2, 1, 0.2));
  kv(g, 0, h - 0.13, z, w - 0.08, 0.09, d - 0.08, D, { plain: true });
  kv(g, 0, h - 0.04, z, w, 0.04, d, D, { b: 0.012 });
  return h;
};
/** Lampička s plechovým stínidlem na ohnutém krku. */
const lampicka = (g: GB, x: number, y: number, z: number, on: boolean, c: Cl = '#3f5a4a', ry = 0, svit: Cl = '#ffd08a') => {
  g.push().t(x, y, z).ry(ry);
  kv(g, 0, 0, 0, 0.15, 0.025, 0.15, dk(c, 0.7), { b: 0.01 });
  pipe(
    g,
    crv(
      [
        [0, 0.02, 0],
        [0, 0.26, -0.05],
        [0, 0.4, 0.03],
        [0, 0.36, 0.14]
      ],
      7
    ),
    0.012,
    KOV,
    { seg: 4 }
  );
  g.t(0, 0.26, 0.16).rx(0.35);
  const [k, e] = zar(svit, 0.75);
  rot(
    g,
    [
      [0.115, 0],
      [0.05, 0.1],
      [0.02, 0.13]
    ],
    c,
    { seg: 8, both: true }
  );
  rot(
    g,
    [
      [0, 0.02],
      [0.085, 0.024]
    ],
    on ? k : '#8a8674',
    { seg: 8, e: on ? e : -0.4, both: true }
  );
  g.pop();
};
/** Obrázek ze stran: rám a pár barevných ploch; druh 0 břízy, 1 moře, 2 hory, 3 pole, 4 kytice. */
const obraz = (g: GB, x: number, y: number, z: number, w: number, h: number, druh: number, ram: Cl | null, s = 0) => {
  if (ram) kv(g, x, y - 0.03, z, w + 0.07, h + 0.06, 0.025, ram, { b: 0.008 });
  const Z = z + (ram ? 0.016 : 0.004),
    X = (u: number) => x + (u - 0.5) * w,
    Y = (v: number) => y + v * h,
    P = (u0: number, v0: number, u1: number, v1: number, c: Cl, k = 0) => ob(g, X(u0), Y(v0), X(u1), Y(v1), Z + 0.002 * k, c, 0, 0.92);
  const [n0, n1, z0, z1]: Cl[] = (
    [
      ['#9fb4ae', '#c9cdb0', '#6f7f4a', '#55663a'],
      ['#d9a878', '#8fa6b4', '#3f6478', '#2f4c62'],
      ['#8fa8bf', '#c4cdd2', '#5a6f5a', '#44574a'],
      ['#a9bcc4', '#d9cfa0', '#c49a44', '#9a7a34'],
      ['#6f6a52', '#8a8464', '#6a4a34', '#5a3d2a']
    ] as Cl[][]
  )[druh % 5];
  P(0, 0.42, 1, 1, n0);
  P(0, 0.42, 1, 0.66, n1, 1);
  P(0, 0, 1, 0.42, z0, 1);
  P(0, 0, 1, 0.16, z1, 2);
  if (druh % 5 === 0)
    for (const u of [0.12, 0.3, 0.46, 0.7, 0.88]) (P(u - 0.025, 0.08, u + 0.025, 1, '#d8d4c4', 3), P(u - 0.025, 0.4, u + 0.012, 0.45, TMA, 4));
  if (druh % 5 === 1) t3(g, [X(0.42), Y(0.4), Z + 0.007], [X(0.66), Y(0.4), Z + 0.007], [X(0.54), Y(0.82), Z + 0.007], '#e6dcc4');
  if (druh % 5 === 2)
    for (const [a, b, t] of [
      [0.02, 0.5, 0.86],
      [0.36, 0.96, 0.98]
    ]) {
      t3(g, [X(a), Y(0.36), Z + 0.006], [X(b), Y(0.36), Z + 0.006], [X((a + b) / 2), Y(t), Z + 0.006], '#4f6070', '#4f6070', '#dfe4e6');
    }
  if (druh % 5 === 3)
    for (let i = 0; i < 5; i++) P(0.1 + i * 0.18, 0.2 + 0.05 * (i % 2), 0.16 + i * 0.18, 0.34 + 0.05 * (i % 2), i % 2 ? '#d9b04a' : '#a8432f', 3);
  if (druh % 5 === 4) {
    P(0.42, 0.1, 0.58, 0.42, '#5f7f94', 3);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + s;
      g.push().t(X(0.5 + 0.2 * Math.cos(a) * (0.5 + 0.5 * (i % 2))), Y(0.62 + 0.18 * Math.sin(a)), Z + 0.01);
      disc(g, Math.min(w, h) * 0.09, ['#b8463a', '#d9b04a', '#d8d0c0', '#8f5a8a'][i % 4], { seg: 6 });
      g.pop();
    }
  }
};
/** Hrnek nebo miska. */
const hrnek = (g: GB, x: number, y: number, z: number, R: number, h: number, c: Cl, co: Cl = '#4a2f1c') => {
  g.push().t(x, y, z);
  rot(
    g,
    [
      [R * 0.7, 0],
      [R, h * 0.4],
      [R, h]
    ],
    c,
    { seg: 7, both: true, e: -0.3 }
  );
  g.t(0, h * 0.7, 0);
  rot(
    g,
    [
      [0, 0.001],
      [R * 0.95, 0]
    ],
    co,
    { seg: 7, both: true }
  );
  g.pop();
};
const talir = (g: GB, x: number, y: number, z: number, R: number, c: Cl, co: Cl | null) => {
  g.push().t(x, y, z);
  rot(
    g,
    [
      [R, 0.018],
      [R * 0.62, 0.004],
      [0, 0.004]
    ],
    c,
    { seg: 10, e: -0.25, both: true }
  );
  if (co) {
    g.t(0, 0.008, 0).s(1, 0.4, 1);
    blob(g, R * 0.5, R * 0.5, R * 0.5, co, { seg: 7, n: 3, amp: 0.3, half: true });
  }
  g.pop();
};
/** Boty: jeden pár špičkou k +Z. */
const boty = (g: GB, x: number, y: number, z: number, h: number, c: Cl, ry = 0, sikmo = 0) => {
  g.push().t(x, y, z).ry(ry);
  for (const k of [-1, 1]) {
    g.push().t(k * 0.055, 0, k * 0.02 * (sikmo ? 2 : 1));
    if (sikmo && k > 0) g.ry(0.5);
    kv(g, 0, 0, 0.04, 0.085, 0.075, 0.24, c, { b: 0.02 });
    kv(g, 0, 0.05, -0.04, 0.08, h, 0.1, dk(c, 0.9), { b: 0.018, top: TMA });
    g.pop();
  }
  g.pop();
};
/** Zmačkaný kus šatstva na zemi. */
const hadr = (g: GB, x: number, y: number, z: number, w: number, d: number, c: Cl, s: number) => {
  g.push().t(x, y, z).ry(s);
  patch(
    g,
    7,
    5,
    (u, v) => {
      const a = Math.min(u, 1 - u, v, 1 - v) * 6;
      return [
        (u - 0.5) * w * (1 + 0.2 * nz(v * 3 + s, 1)),
        0.012 + Math.min(1, a) * 0.09 * nz(u * 4 + s, v * 4),
        (v - 0.5) * d * (1 + 0.25 * nz(u * 3, s))
      ];
    },
    (p, u, v) => dk(c, 0.75 + 0.5 * nz(u * 5 + s, v * 5)),
    { flip: true }
  );
  g.pop();
};
/** Ciferník hodin čelem k +Z, h = kde stojí ručičky (hodiny). */
const cifernik = (g: GB, x: number, y: number, z: number, R: number, lem: Cl, cas: number, c: Cl = '#d9d0b4') => {
  g.push().t(x, y, z);
  disc(g, R, lem, { seg: 14, e: LESK });
  g.t(0, 0, 0.008);
  disc(g, R * 0.84, c, { seg: 14 });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    pas(g, [Math.cos(a) * R * 0.66, Math.sin(a) * R * 0.66], [Math.cos(a) * R * 0.78, Math.sin(a) * R * 0.78], R * 0.07, 0.002, TMA);
  }
  const a = PI / 2 - (cas / 12) * TAU,
    b = PI / 2 - (cas % 1) * TAU;
  pas(g, [0, 0], [Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45], R * 0.11, 0.004, TMA);
  pas(g, [0, 0], [Math.cos(b) * R * 0.68, Math.sin(b) * R * 0.68], R * 0.07, 0.006, TMA);
  g.pop();
};
/** Holub: tělo, hlava, ocas; ry = kam kouká. */
const holub = (g: GB, x: number, y: number, z: number, ry: number, c: Cl) => {
  g.push().t(x, y, z).ry(ry);
  g.push().t(0, 0.07, 0).rx(-0.35);
  blob(g, 0.055, 0.055, 0.1, (p: V3) => mx(c, '#3a4048', sst(-0.02, -0.09, p[2])), { seg: 7, n: 5 });
  g.pop();
  g.push().t(0, 0.15, 0.075);
  blob(g, 0.033, 0.035, 0.036, mx(c, '#4f6a5a', 0.4), { seg: 6, n: 4 });
  kr(g, 0, -0.008, 0.04, 0.012, 0.012, 0.03, '#b09a6a');
  g.pop();
  nos(g, [0, 0.07, -0.07], [0, 0.05, -0.17], 0.06, 0.012, '#4a5058');
  g.pop();
};
/** Kroužek (úchytka) v rovině XY čelem k +Z. */
const obrucka = (g: GB, x: number, y: number, z: number, R: number, c: Cl) =>
  pipe(
    g,
    Array.from({ length: 9 }, (_, i) => [x + Math.cos((i / 8) * TAU) * R, y + Math.sin((i / 8) * TAU) * R, z] as V3),
    R * 0.2,
    c,
    { seg: 3, e: LESK }
  );
const clamp1 = (x: number) => Math.max(0, Math.min(1, x));
/** Přes hranu ±k už látka skoro jen padá: kousek vodorovného posunu zůstane, jinak by plochy splynuly do čáry. */
const clamp2 = (x: number, k: number) => Math.max(-k, Math.min(k, x)) + 0.1 * Math.sign(x) * Math.max(0, Math.abs(x) - k);
/** Skvrna na vodorovné ploše s neklidným okrajem. */
const disc2 = (g: GB, R: number, c: Cl, s: number, e = 0, n = 10) => {
  const P = (i: number): V3 => {
    const a = (i / n) * TAU,
      q = R * (0.72 + 0.5 * nz(Math.cos(a) * 1.5 + s, Math.sin(a) * 1.5 + s));
    return [Math.cos(a) * q, 0, Math.sin(a) * q];
  };
  for (let i = 0; i < n; i++) t3(g, [0, 0, 0], P(i + 1), P(i), c, dk(c, 0.9), dk(c, 0.9), e);
};
/** Tenká vodorovná plocha souměrná podle osy Z, lícem nahoru, nebo dolů. */
const vodObr = (g: GB, w: number, z0: number, z1: number, y: number, c: Cl, nahoru: boolean) =>
  nahoru ? q4(g, [-w, y, z1], [w, y, z1], [w, y, z0], [-w, y, z0], c) : q4(g, [-w, y, z0], [w, y, z0], [w, y, z1], [-w, y, z1], c);
const add0 = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
/** Závěj nebo hromádka sněhu u zdi. */
const SNIH = (p: V3): C3 => dk('#c3cdd8', 0.86 + 0.24 * nz(p[0] * 5, p[1] * 7, p[2] * 5));

export const DEF_BYTY = slovnik({
  // ——— kdo tu žil ———
  police_namornik: { w: 2, d: 1, h: 1.9, solid: true, box: 'knihy', cs: 'Námořníkova police' },
  visuta_sit: { w: 3, d: 1, h: 1.5, solid: true, box: 'postel', cs: 'Visutá síť' },
  holubi_klece: { w: 2, d: 1, h: 1.8, solid: true, cs: 'Holubí klece' },
  radiostena: { w: 2, d: 1, h: 1.8, solid: true, box: 'dilna', cs: 'Amatérská stanice' },
  panna: { w: 1, d: 1, h: 1.7, solid: true, cs: 'Krejčovská panna' },
  latky: { w: 1, d: 1, h: 1.2, solid: true, box: 'siti', cs: 'Štůčky látek' },
  matrace: { w: 2, d: 1, h: 0.35, solid: true, box: 'postel', cs: 'Matrace' },
  lahve: { w: 1, d: 1, h: 0.4, solid: false, cs: 'Prázdné lahve' },
  noviny_stoh: { w: 1, d: 1, h: 1.5, solid: true, box: 'knihy', cs: 'Stohy novin' },
  harampadi: { w: 2, d: 1, h: 1.9, solid: true, box: 'krabice', cs: 'Hradba harampádí' },
  stan_pokoj: { w: 2, d: 2, h: 1.4, solid: true, box: 'postel', cs: 'Stan' },
  bunkr_dek: { w: 2, d: 2, h: 1.3, solid: true, box: 'krabice', cs: 'Dětský bunkr' },
  stromek: { w: 1, d: 1, h: 2.1, solid: true, cs: 'Novoroční stromek' },
  darky: { w: 1, d: 1, h: 0.5, solid: true, box: 'krabice', cs: 'Nerozbalené dárky' },
  stul_prostreny: { w: 2, d: 1, h: 1, solid: true, cs: 'Prostřený stůl' },
  sachy_stolek: { w: 1, d: 1, h: 0.95, solid: true, cs: 'Rozehraná partie' },
  hodiny_zed: { w: 2, d: 1, h: 2.3, solid: false, cs: 'Stěna hodin' },
  hodinar_stul: { w: 2, d: 1, h: 1.3, solid: true, box: 'dilna', cs: 'Hodinářský stůl' },
  aparat: { w: 1, d: 1, h: 1.6, solid: true, cs: 'Fotoaparát' },
  temna_komora: { w: 2, d: 1, h: 1.9, solid: true, box: 'krabice', cs: 'Temná komora' },
  fotky: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Mokré fotky' },
  stojan: { w: 1, d: 1, h: 1.8, solid: true, cs: 'Malířský stojan' },
  platna: { w: 2, d: 1, h: 1.4, solid: true, cs: 'Opřená plátna' },
  akvarium: { w: 2, d: 1, h: 1.4, solid: true, cs: 'Akvárium' },
  hvezdar: { w: 1, d: 1, h: 1.7, solid: true, cs: 'Hvězdářský dalekohled' },
  vlacky: { w: 3, d: 2, h: 1, solid: true, cs: 'Modelová dráha' },
  letadylka: { w: 2, d: 2, h: 2.5, solid: false, cs: 'Modely letadel' },
  sazenice: { w: 2, d: 1, h: 1.6, solid: true, cs: 'Sazenice' },
  citronik: { w: 1, d: 1, h: 1.9, solid: true, cs: 'Citroník' },
  uly: { w: 2, d: 1, h: 1.3, solid: true, box: 'zasoby', cs: 'Úly' },
  loutky: { w: 2, d: 1, h: 2.1, solid: true, box: 'krabice', cs: 'Loutkové divadlo' },
  lyze_kout: { w: 1, d: 1, h: 2.1, solid: true, box: 'satnik', cs: 'Horská výstroj' },
  motor_noviny: { w: 2, d: 1, h: 0.9, solid: true, box: 'dilna', cs: 'Rozebraná motorka' },
  skrabadlo: { w: 1, d: 1, h: 1.2, solid: true, cs: 'Kočičí škrabadlo' },
  violoncello: { w: 1, d: 1, h: 1.6, solid: true, cs: 'Violoncello' },
  gramofon: { w: 1, d: 1, h: 1.1, solid: true, box: 'knihy', cs: 'Gramofon' },
  kostra: { w: 1, d: 1, h: 1.9, solid: true, cs: 'Výuková kostra' },
  tabule_doma: { w: 1, d: 1, h: 1.7, solid: true, cs: 'Domácí tabule' },
  knihy_hromada: { w: 1, d: 1, h: 1.1, solid: true, box: 'knihy', cs: 'Sloupce knih' },
  psaci_stroj: { w: 2, d: 1, h: 1.3, solid: true, box: 'kancelar', cs: 'Psací stroj' },
  cinky: { w: 2, d: 1, h: 1.3, solid: true, cs: 'Činky' },
  sedacka_auto: { w: 2, d: 1, h: 0.95, solid: true, box: 'postel', cs: 'Autosedadlo' },
  samovar_stolek: { w: 1, d: 1, h: 1.2, solid: true, box: 'kuchyn', cs: 'Samovar' },
  vana_zahradka: { w: 2, d: 1, h: 1.4, solid: true, cs: 'Záhon' },
  kufr_vysilac: { w: 1, d: 1, h: 1, solid: true, box: 'kufr', cs: 'Vysílačka' },
  // ——— domácnost ———
  vesak: { w: 1, d: 1, h: 1.9, solid: true, box: 'satnik', cs: 'Věšák' },
  telefon: { w: 1, d: 1, h: 1, solid: true, cs: 'Vyvěšený telefon' },
  susak: { w: 2, d: 1, h: 1.8, solid: true, cs: 'Prádlo' },
  zehlici: { w: 2, d: 1, h: 1.1, solid: true, cs: 'Žehlicí prkno' },
  kocarek: { w: 1, d: 1, h: 1.1, solid: true, cs: 'Kočárek' },
  hracky: { w: 2, d: 1, h: 0.4, solid: false, cs: 'Hračky' },
  kybliky: { w: 1, d: 1, h: 0.4, solid: false, cs: 'Kýble' },
  // ——— na zdi ———
  kolo_zed: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Kolo' },
  mapa_spendliky: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Mapa' },
  plakaty: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Plakáty' },
  kresby: { w: 2, d: 1, h: 1.7, solid: false, cs: 'Dětské kresby' },
  obrazy: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Obrazy' },
  parohy: { w: 2, d: 1, h: 2.3, solid: false, cs: 'Parohy' },
  ikona_kout: { w: 1, d: 1, h: 2.2, solid: false, cs: 'Ikona' },
  carky: { w: 2, d: 1, h: 2, solid: false, cs: 'Čárky' },
  fotky_rodina: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Rodinné fotky' },
  // ——— poslední den ———
  kufry_doma: { w: 2, d: 1, h: 0.5, solid: true, box: 'kufr', cs: 'Rozbalené kufry' },
  satstvo: { w: 2, d: 1, h: 0.2, solid: false, cs: 'Rozházené šaty' },
  prevrzena: { w: 1, d: 1, h: 0.6, solid: true, cs: 'Převržená židle' },
  barikada: { w: 2, d: 1, h: 1.7, solid: true, cs: 'Barikáda' },
  kuze_medvedi: { w: 2, d: 2, h: 0.1, solid: false, cs: 'Medvědí kůže' },
  ledopad: { w: 1, d: 1, h: 2.4, solid: true, cs: 'Zamrzlá voda' },
  led_podlaha: { w: 2, d: 2, h: 0.03, solid: false, cs: 'Led' },
  zavej: { w: 2, d: 1, h: 0.7, solid: false, cs: 'Závěj' },
  ohorely: { w: 2, d: 1, h: 0.9, solid: true, box: 'spaleniste', cs: 'Ohořelý nábytek' },
  propad: { w: 2, d: 2, h: 0.9, solid: true, cs: 'Propadlý strop' }
});

export const SVETLA_BYTY: Partial<Record<keyof typeof DEF_BYTY, Svetlo & { x?: number }>> = {
  radiostena: { color: 0xffc070, int: 1.9, dist: 4.5, y: 1.2, z: 0.45 },
  stan_pokoj: { color: 0xff9a4a, int: 3, dist: 5.5, y: 0.7, z: 0.4, flicker: 0.12 },
  bunkr_dek: { color: 0xffd890, int: 2, dist: 4.5, y: 0.6, z: 0.7 },
  stromek: { color: 0xffb060, int: 2.4, dist: 5.5, y: 1.1, z: 0.45, flicker: 0.1 },
  stul_prostreny: { color: 0xffb050, int: 2.2, dist: 5, y: 1.3, flicker: 0.22 },
  hodinar_stul: { color: 0xffd08a, int: 2.6, dist: 5, y: 1.15, z: 0.2 },
  temna_komora: { color: 0xff3a20, int: 3, dist: 5.5, y: 1.6, z: 0.35 },
  akvarium: { color: 0x7fd8e8, int: 2.4, dist: 5.5, y: 1.1, z: 0.5, flicker: 0.12 },
  vlacky: { color: 0xffd08a, int: 2, dist: 5, y: 1.4 },
  sazenice: { color: 0xffa8c0, int: 2.4, dist: 5, y: 1.2, z: 0.15 },
  vana_zahradka: { color: 0xffa8c0, int: 2.2, dist: 4.5, y: 1.2, z: 0.1 },
  loutky: { color: 0xffb860, int: 2, dist: 5, y: 1.2, z: 0.5 },
  gramofon: { color: 0xffb060, int: 0.8, dist: 3, y: 1, z: 0.4 },
  psaci_stroj: { color: 0xffd08a, int: 2.4, dist: 5, y: 1.2, z: 0.25 },
  ikona_kout: { color: 0xffa040, int: 1.3, dist: 3.6, y: 1.65, z: -0.2, flicker: 0.25 },
  kufr_vysilac: { color: 0xffb060, int: 0.9, dist: 3, y: 0.95, z: 0.35, flicker: 0.3 }
};

export const BYTOVE: Record<keyof typeof DEF_BYTY, Kresli> = {
  police_namornik(g, r) {
    const s = r.f(0, 40),
      D = fosna('#5a3420', s, 0, 0.34),
      DV = fosna('#5f3822', s + 4, 1, 0.3),
      z = -0.2;
    // spodní truhla, nad ní tři police mezi bočnicemi
    kv(g, 0, 0.05, z, 1.8, 0.66, 0.5, DV, { b: 0.016 });
    kr(g, 0, 0, z, 1.7, 0.06, 0.42, '#1d130c');
    for (const x of [-0.45, 0.45]) {
      kv(g, x, 0.1, z + 0.25, 0.84, 0.56, 0.02, D, { b: 0.014 });
      obrucka(g, x, 0.4, z + 0.275, 0.05, MOS);
    }
    for (const x of [-0.88, 0.88]) kv(g, x, 0.71, z - 0.08, 0.05, 1.16, 0.32, DV, { plain: true });
    kr(g, 0, 0.71, z - 0.23, 1.76, 1.14, 0.02, '#3b2418');
    for (const y of [1.12, 1.48, 1.86]) kv(g, 0, y, z - 0.08, 1.84, 0.035, 0.34, D, { plain: true });
    // loď v lahvi na horní polici
    g.push().t(-0.3, 1.52, z);
    for (const x of [-0.2, 0.2]) kv(g, x, 0, 0, 0.04, 0.05, 0.16, DV, { plain: true });
    g.t(0, 0.15, 0);
    valec(g, [-0.3, 0, 0], [0.22, 0, 0], 0.115, '#7f9c96', 10, { e: -0.85 });
    valec(g, [0.22, 0, 0], [0.4, 0, 0], 0.115, '#7f9c96', 10, { e: -0.85, R2: 0.035 });
    valec(g, [0.4, 0, 0], [0.47, 0, 0], 0.03, '#a8763c', 7);
    kr(g, -0.04, -0.05, 0.115, 0.34, 0.035, 0.03, '#6d2f22');
    for (const [x, h] of [
      [-0.13, 0.12],
      [0, 0.16],
      [0.1, 0.11]
    ]) {
      nos(g, [x, -0.03, 0.12], [x, h * 0.75, 0.12], 0.008, 0.008, '#c9b48a');
      ob(g, x - 0.045, 0, x + 0.045, h * 0.7, 0.126, '#e4dcc6');
    }
    g.pop();
    // mušle, sextant, skleněný plovák, knihy
    g.push().t(0.52, 1.52, z);
    for (let i = 0; i < 6; i++) {
      g.push().t(-0.05 + i * 0.035, 0.05 + i * 0.012, 0.02);
      blob(g, 0.075 - i * 0.01, 0.06 - i * 0.008, 0.055 - i * 0.006, mx('#d9b49a', '#c9826a', i / 6), { seg: 7, n: 4 });
      g.pop();
    }
    g.pop();
    g.push().t(-0.5, 1.155, z + 0.02);
    g.t(0, 0.12, 0);
    blob(g, 0.12, 0.12, 0.12, '#3f7f78', { seg: 10, n: 7 });
    for (let i = 0; i < 3; i++) {
      g.push()
        .ry((i * PI) / 3)
        .rx(PI / 2);
      obruc(g, 0, 0.124, 0.008, '#a8946a', { n: 12, seg: 3 });
      g.pop();
    }
    g.pop();
    g.push().t(0.02, 1.155, z + 0.03);
    ext(
      g,
      Array.from({ length: 9 }, (_, i) => [Math.cos(PI * (0.15 + (0.7 * i) / 8)) * 0.15, 0.17 - Math.sin(PI * (0.15 + (0.7 * i) / 8)) * 0.15] as V2),
      0.02,
      MOS,
      MOS,
      { e: LESK }
    );
    nos(g, [0, 0.24, 0.02], [0.07, 0.03, 0.02], 0.014, 0.014, MOS, { e: LESK });
    valec(g, [-0.1, 0.2, 0.02], [0.05, 0.22, 0.02], 0.02, '#3a2a1c', 6);
    g.pop();
    knihy(g, r, 0.22, 0.84, 1.155, z + 0.07, 0.26, 0.2, HRBETY);
    knihy(g, r, -0.84, -0.1, 0.72, z + 0.12, 0.3, 0.22, HRBETY, { mezera: 0.1 });
    // na boku záchranný kruh
    g.push()
      .t(0.46, 0.98, z + 0.17)
      .rx(-0.12);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        b = ((i + 1) / 16) * TAU;
      valec(
        g,
        [Math.cos(a) * 0.19, Math.sin(a) * 0.19, 0],
        [Math.cos(b) * 0.19, Math.sin(b) * 0.19, 0],
        0.05,
        i % 4 === 0 ? '#a83a2c' : '#cfc7b2',
        6
      );
    }
    g.pop();
  },
  visuta_sit(g, r) {
    // dva trámky zapřené o strop, mezi nimi síť s dekou a polštářem
    const c = r.pick(['#8a6a3e', '#6f7a52', '#7a5a4a']);
    for (const x of [-1.38, 1.38]) {
      nos(g, [x, 0, -0.1], [x, 2.3, -0.1], 0.09, 0.09, fosna('#7a5230', x, 1));
      nos(g, [x, 1.32, -0.1], [x * 0.8, 1.7, -0.1], 0.05, 0.05, fosna('#7a5230', x + 1, 1));
      kv(g, x, 0, -0.1, 0.2, 0.05, 0.3, '#5a4028', { b: 0.01 });
    }
    const T = (u: number, v: number): V3 => {
      const x = lp(-1.3, 1.3, u),
        q = 1 - (2 * u - 1) ** 2;
      return [x, 1.42 - 0.72 * q + 0.24 * q * (2 * v - 1) ** 2, -0.1 + (v - 0.5) * (0.12 + 0.72 * q)];
    };
    patch(g, 18, 6, T, (p, u, v) => dk(LEN, 0.62 + 0.4 * ((Math.round(u * 18) + Math.round(v * 6)) & 1)), { both: true });
    patch(
      g,
      10,
      5,
      (u, v) => add0(T(lp(0.32, 0.86, u), lp(0.02, 1.02, v)), 0.03 + 0.02 * nz(u * 6, v * 5)),
      (p, u, v) => dk(c, 0.72 + 0.5 * nz(u * 9, v * 6)),
      { flip: true }
    );
    polstar(g, -0.55, 0.86, -0.1, 0.36, 0.13, 0.42, '#b5a88c', { rz: -0.5 });
    // pod sítí boty a svítilna
    boty(g, -0.7, 0, 0.18, 0.14, '#2b2420', 0.4, 1);
    g.push().t(0.6, 0, 0.12);
    kv(g, 0, 0, 0, 0.16, 0.04, 0.16, '#4f5a50', { b: 0.01 });
    rot(
      g,
      [
        [0.055, 0.04],
        [0.075, 0.12],
        [0.05, 0.22]
      ],
      '#a8b0a0',
      { seg: 8, e: -0.7 }
    );
    kv(g, 0, 0.22, 0, 0.12, 0.04, 0.12, '#4f5a50', { b: 0.01 });
    g.pop();
  },
  holubi_klece(g, r) {
    const s = r.f(0, 30),
      D = fosna('#8a6a44', s, 0, 0.1),
      peri: Cl[] = ['#8f959c', '#c9c5ba', '#6f747c', '#a08a78', '#d8d4ca'];
    let n = 0;
    for (const [x, y, w, h, z] of [
      [-0.48, 0, 0.92, 0.56, -0.12],
      [0.48, 0, 0.92, 0.6, -0.1],
      [-0.44, 0.58, 0.96, 0.54, -0.14],
      [0.5, 0.62, 0.86, 0.5, -0.12],
      [0.02, 1.16, 1, 0.52, -0.15]
    ]) {
      const d = 0.66;
      g.push().t(x, y, z).ry(r.f(-0.05, 0.05));
      for (const q of [0.012, h - 0.03]) kv(g, 0, q, 0, w, 0.03, d, D, { plain: true });
      ob(g, -w / 2, 0.03, w / 2, h - 0.02, -d / 2 + 0.012, '#4a3826');
      for (const k of [-1, 1]) {
        g.push()
          .t((k * w) / 2, 0, 0)
          .ry((k * PI) / 2);
        ob(g, -d / 2, 0.02, d / 2, h - 0.02, 0.002, '#7a5c3a');
        g.pop();
      }
      nos(g, [-w / 2 + 0.03, h * 0.42, 0], [w / 2 - 0.03, h * 0.42, 0], 0.025, 0.025, D);
      vod(g, -w / 2 + 0.02, -d / 2 + 0.02, w / 2 - 0.02, d / 2 - 0.02, 0.046, '#b59f6a');
      const k = r.int(0, 2);
      for (let i = 0; i < k; i++, n++)
        holub(g, lp(-w * 0.3, w * 0.3, k > 1 ? i : r()), r.ch(0.6) ? h * 0.43 : 0.05, r.f(-0.1, 0.12), r.f(-0.9, 0.9), peri[n % 5]);
      // dvířka z drátů
      const m = Math.round(w / 0.075);
      for (let i = 0; i <= m; i++)
        nos(g, [-w / 2 + (i * w) / m, 0.03, d / 2 - 0.01], [-w / 2 + (i * w) / m, h - 0.03, d / 2 - 0.01], 0.012, 0.012, KOV, { cap: false });
      nos(g, [-w / 2, h * 0.52, d / 2], [w / 2, h * 0.52, d / 2], 0.018, 0.018, KOV);
      g.pop();
    }
    holub(g, 0.36, 1.7, -0.1, 0.8, '#c9c5ba');
    // pírka a zrní na podlaze
    for (let i = 0; i < 9; i++) {
      g.push().t(r.f(-0.9, 0.9), 0.012, r.f(0.26, 0.48)).ry(r.f(0, TAU));
      q4(g, [-0.05, 0, 0.008], [0.05, 0.012, 0.012], [0.05, 0.012, -0.012], [-0.05, 0, -0.008], '#c9c9c4');
      g.pop();
    }
  },
  radiostena(g, r, o) {
    const on = !!o.on && !o.broken,
      s = r.f(0, 40),
      Y = stolek(g, 1.9, 0.76, 0.74, '#6b4a2c', s, -0.1);
    // přijímače na sobě: skříňka, stupnice, knoflíky
    const prij = (x: number, y: number, w: number, h: number, d: number, c: Cl, k: number) => {
      kv(g, x, y, -0.22, w, h, d, nater(c, s + k), { b: 0.014 });
      const z = -0.22 + d / 2 + 0.006;
      ob(g, x - w * 0.45, y + 0.02, x + w * 0.45, y + h - 0.02, z, dk(c, 0.72));
      kontr(g, x - w * 0.12, y + h * 0.66, z + 0.004, w * 0.56, h * 0.3, '#ffca70', on, 0.6);
      for (let i = 0; i < 7; i++)
        ob(g, x - w * 0.36 + i * w * 0.08, y + h * 0.56, x - w * 0.36 + i * w * 0.08 + 0.006, y + h * 0.74, z + 0.007, '#3a2a18');
      merak(g, x + w * 0.32, y + h * 0.66, z + 0.004, Math.min(0.06, h * 0.24), [-0.9, r.f(-0.7, 0.5)][+!!on], { on, seg: 10 });
      for (let i = 0; i < 4; i++) {
        g.push().t(x - w * 0.34 + i * w * 0.2, y + h * 0.25, z);
        valec(g, [0, 0, 0], [0, 0, 0.03], Math.min(0.035, h * 0.13), i ? '#1c1917' : CHR, 8, { e: LESK });
        g.pop();
      }
    };
    prij(-0.46, Y, 0.78, 0.34, 0.44, '#5b6656', 1);
    prij(-0.42, Y + 0.345, 0.66, 0.26, 0.4, '#6f6a5c', 2);
    prij(0.36, Y, 0.62, 0.28, 0.4, '#4a5258', 3);
    if (r.ch(0.7)) prij(0.32, Y + 0.285, 0.5, 0.22, 0.34, '#7a4a30', 4);
    // sluchátka, klíč, sešit, hrnek
    g.push()
      .t(-0.1, Y + 0.03, 0.14)
      .ry(0.5);
    pipe(
      g,
      Array.from({ length: 9 }, (_, i) => [Math.cos((PI * i) / 8) * 0.1, 0.02 + Math.sin((PI * i) / 8) * 0.03, -Math.sin((PI * i) / 8) * 0.12] as V3),
      0.01,
      KOV,
      { seg: 4 }
    );
    for (const k of [-1, 1]) valec(g, [k * 0.1, -0.02, 0], [k * 0.1, 0.025, 0], 0.05, TMA, 8);
    g.pop();
    list(g, 0.34, Y + 0.006, 0.12, 0.3, 0.22, 0.12, PAP, 5);
    kv(g, 0.72, Y, 0.1, 0.12, 0.02, 0.16, '#2a2320', { plain: true });
    nos(g, [0.72, Y + 0.05, 0.02], [0.72, Y + 0.04, 0.17], 0.02, 0.012, MOS, { e: LESK });
    hrnek(g, -0.78, Y, 0.14, 0.045, 0.09, '#8f9a94');
    // lístky z celého světa na zdi a drát k oknu
    for (let i = 0; i < 9; i++) {
      const x = -0.86 + (i % 5) * 0.4 + r.f(-0.05, 0.05),
        y = 1.52 + Math.floor(i / 5) * 0.24 + r.f(-0.03, 0.03),
        c = r.pick(['#c9bd98', '#8fa6b0', '#b56a4a', '#7f9468', '#d0c4a4']);
      if (y < Y + 0.8 && Math.abs(x + 0.42) < 0.36) continue;
      ob(g, x - 0.085, y, x + 0.085, y + 0.12, -0.452, c);
      ob(g, x - 0.06, y + 0.04, x + 0.03, y + 0.08, -0.449, dk(c, 0.6));
    }
    lano(g, [-0.74, Y + 0.6, -0.3], [-0.95, 2.2, -0.44], 0.12, 0.007);
    lano(g, [0.5, Y + 0.5, -0.3], [0.95, 2.2, -0.44], 0.16, 0.007);
  },
  panna(g, r) {
    const c = r.pick(LATKY),
      s = r.f(0, 9);
    for (let i = 0; i < 3; i++)
      nos(g, [0, 0.16, 0], [Math.cos((i / 3) * TAU + 0.5) * 0.26, 0.015, Math.sin((i / 3) * TAU + 0.5) * 0.26], 0.03, 0.03, '#4a3020');
    valec(g, [0, 0.12, 0], [0, 0.86, 0], 0.022, '#4a3020', 7);
    g.push().t(0, 0.8, 0).s(1, 1, 0.72);
    rot(
      g,
      [
        [0.11, 0],
        [0.185, 0.06],
        [0.175, 0.16],
        [0.135, 0.28],
        [0.185, 0.44],
        [0.19, 0.54],
        [0.12, 0.62],
        [0.055, 0.66],
        [0.05, 0.72],
        [0, 0.735]
      ],
      (p, u, v) => mx('#c2ad88', '#8f7a58', 0.4 * nz(u * 9, v * 9)),
      { seg: 14 }
    );
    // napůl sešitý kabát: jedna půlka hotová, druhá jen stehy
    rot(
      g,
      [
        [0.29, -0.34],
        [0.24, -0.06],
        [0.205, 0.1],
        [0.165, 0.27],
        [0.21, 0.44],
        [0.205, 0.56],
        [0.13, 0.64]
      ],
      (p, u, v) => dk(c, 0.7 + 0.5 * nz(u * 14 + s, v * 3)),
      { seg: 14, a0: PI * 0.62, a1: PI * 1.9, both: true }
    );
    g.pop();
    for (let i = 0; i < 7; i++) kr(g, -0.075 + 0.004 * i, 0.82 + i * 0.085, 0.148, 0.03, 0.01, 0.006, '#e6dcc4');
    // rukáv přišpendlený, krejčovský metr přes ramena
    nos(g, [-0.2, 1.33, 0], [-0.31, 0.96, 0.05], 0.1, 0.1, c);
    pipe(
      g,
      [
        [-0.1, 1.05, 0.17],
        [-0.075, 1.42, 0.09],
        [0, 1.5, -0.06],
        [0.075, 1.42, 0.09],
        [0.12, 0.98, 0.175]
      ],
      0.012,
      '#d9b84a',
      { seg: 3 }
    );
  },
  latky(g, r) {
    // koš se stojícími štůčky, vedle stoh složených
    g.push().t(-0.18, 0, -0.12);
    rot(
      g,
      [
        [0.2, 0],
        [0.24, 0.42]
      ],
      (p, u, v) => dk('#9a7644', 0.7 + 0.5 * ((Math.round(u * 24) + Math.round(v * 6)) & 1)),
      { seg: 12, both: true }
    );
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU,
        c = LATKY[(i + r.int(0, 7)) % 8],
        h = r.f(0.85, 1.15);
      valec(
        g,
        [Math.cos(a) * 0.1, 0.05, Math.sin(a) * 0.1],
        [Math.cos(a) * 0.17, h, Math.sin(a) * 0.17],
        0.055,
        (p, u) => dk(c, 0.75 + 0.35 * nz(u * 12, p[1] * 3)),
        8
      );
    }
    g.pop();
    let y = 0;
    for (let i = 0; i < 6; i++) {
      const h = r.f(0.07, 0.12);
      polstar(g, 0.26 + r.f(-0.02, 0.02), y, 0.14, 0.4, h, 0.52, dk(LATKY[(i * 3 + 1) % 8], r.f(0.85, 1.1)), { ry: r.f(-0.1, 0.1), r: 0.03 });
      y += h * 0.94;
    }
    // nůžky
    g.push()
      .t(0.26, y + 0.012, 0.2)
      .ry(0.7);
    for (const k of [-1, 1]) {
      nos(g, [0, 0, 0], [k * 0.03, 0, -0.17], 0.02, 0.008, CHR, { e: LESK });
      g.push().t(k * 0.035, 0, 0.06);
      obruc(g, 0, 0.032, 0.008, TMA, { n: 7, seg: 3 });
      g.pop();
    }
    g.pop();
  },
  matrace(g, r) {
    const c = r.pick(['#8f8a7c', '#7d8590', '#a0917a']),
      d = r.pick(LATKY),
      s = r.f(0, 30);
    g.push().ry(r.f(-0.06, 0.06));
    patch(
      g,
      12,
      7,
      (u, v) => {
        const e = Math.min(u, 1 - u, v, 1 - v);
        return [(u - 0.5) * 1.86, 0.15 * sst(0, 0.09, e) + 0.025 * nz(u * 7 + s, v * 4), (v - 0.5) * 0.84];
      },
      (p, u, v) => (Math.round(u * 24) % 3 === 0 ? dk('#4f6078', 0.8) : dk(c, 0.72 + 0.4 * nz(u * 5 + s, v * 5))),
      { flip: true }
    );
    polstar(g, -0.7, 0.14, 0.02, 0.36, 0.12, 0.56, '#b3a88f', { ry: 0.12 });
    patch(
      g,
      11,
      6,
      (u, v) => [
        lp(-0.35, 0.95, u) + 0.05 * nz(v * 4, s),
        0.17 + 0.1 * nz(u * 6 + s, v * 5) - 0.14 * sst(0.86, 1, v),
        lp(-0.42, 0.52, v) + 0.04 * nz(u * 5, 3)
      ],
      (p, u, v) => dk(d, 0.62 + 0.62 * nz(u * 8 + s, v * 6)),
      { flip: true }
    );
    g.pop();
  },
  lahve(g, r) {
    const cs: Cl[] = ['#3f5f3c', '#5f7a52', '#6b4a24', '#8aa09a', '#4a6a4a'];
    for (let i = 0; i < 15; i++) {
      const x = r.f(-0.4, 0.4),
        z = r.f(-0.4, 0.36),
        h = r.f(0.26, 0.33);
      if (r.ch(0.72)) lahev(g, x, 0, z, h, r.pick(cs), { r: 0.04, seg: 6 });
      else {
        g.push()
          .t(x, 0.042, z)
          .ry(r.f(0, TAU))
          .rx(PI / 2);
        lahev(g, 0, 0, 0, h, r.pick(cs), { r: 0.04, seg: 6 });
        g.pop();
      }
    }
    kv(g, 0.18, 0, 0.28, 0.14, 0.03, 0.14, '#7f8a90', { b: 0.01 });
    for (let i = 0; i < 6; i++) nos(g, [0.14 + i * 0.015, 0.03, 0.26 + (i % 3) * 0.02], [0.17 + i * 0.012, 0.045, 0.3], 0.012, 0.012, '#c9b896');
  },
  noviny_stoh(g, r) {
    for (const [x, z, n] of [
      [-0.24, -0.22, 13],
      [0.23, -0.2, 11],
      [-0.2, 0.24, 7],
      [0.25, 0.25, 4]
    ]) {
      let y = 0;
      const m = n + r.int(-2, 2);
      for (let i = 0; i < m; i++) {
        const h = r.f(0.06, 0.13);
        g.push()
          .t(x + r.f(-0.025, 0.025), y, z + r.f(-0.02, 0.02))
          .ry(r.f(-0.12, 0.12));
        const c = dk(r.pick(['#b8ad90', '#a69a7c', '#c4bba0', '#9a907a'] as Cl[]), r.f(0.85, 1.08));
        for (let k = 0; k < 2; k++) kr(g, 0, (h * k) / 2, 0, 0.42 - 0.012 * k, h / 2 - 0.006, 0.4 - 0.016 * k, dk(c, 1 - 0.12 * k));
        if (i % 3 === 1) (kr(g, 0, 0, 0, 0.022, h + 0.003, 0.415, '#6b5a3a'), kr(g, 0, 0, 0, 0.435, h + 0.003, 0.02, '#6b5a3a'));
        if (i === m - 1) (vod(g, -0.17, -0.16, 0.17, -0.08, h + 0.002, '#3a352c'), vod(g, -0.17, -0.04, 0, 0.16, h + 0.002, '#8a8069'));
        g.pop();
        y += h;
      }
    }
  },
  harampadi(g, r) {
    // spodek z beden, na nich všechno, co se nikdy nevyhodilo
    let y0: number[] = [];
    for (let i = 0; i < 4; i++) {
      const w = r.f(0.42, 0.52),
        h = r.f(0.36, 0.52),
        c = dk('#9a7a50', r.f(0.75, 1.1));
      kv(g, -0.75 + i * 0.5, 0, -0.1 + r.f(-0.05, 0.05), w, h, 0.62, c, { b: 0.012, ry: r.f(-0.08, 0.08) });
      ob(g, -0.75 + i * 0.5 - 0.1, h * 0.3, -0.75 + i * 0.5 + 0.1, h * 0.62, 0.262, '#cfc4a0');
      y0.push(h);
    }
    for (let i = 0; i < 3; i++) {
      const h = r.f(0.3, 0.42),
        x = -0.55 + i * 0.52,
        y = Math.max(y0[i], y0[i + 1]);
      kv(g, x, y, -0.16, r.f(0.4, 0.5), h, 0.5, dk(r.pick(['#8a6b46', '#7c5f45', '#5d6470', '#6f7a5a'] as Cl[]), r.f(0.85, 1.1)), {
        b: 0.012,
        ry: r.f(-0.12, 0.12)
      });
      y0[i] = y + h;
    }
    // rádio, budík, lampa bez stínidla, kolo, panenka, deštník
    kv(g, -0.55, y0[0], -0.12, 0.44, 0.26, 0.24, '#5a3a22', { b: 0.03 });
    ob(g, -0.74, y0[0] + 0.05, -0.55, y0[0] + 0.22, 0.004, '#a08a5a');
    kontr(g, -0.45, y0[0] + 0.16, 0.006, 0.16, 0.07, '#ffca70', false);
    cifernik(g, 0.02, y0[1] + 0.09, -0.02, 0.085, '#7a2f26', r.f(0, 12));
    g.push()
      .t(0.5, y0[2] + 0.02, -0.2)
      .rz(0.25);
    valec(g, [0, 0, 0], [0, 0.34, 0], 0.016, MOS, 6);
    rot(
      g,
      [
        [0.14, 0.3],
        [0.07, 0.46]
      ],
      '#b59a6a',
      { seg: 9, both: true }
    );
    g.pop();
    g.push().t(0.72, 0.52, 0.27).rx(-0.12);
    kolo(g, 0.32, 0.03, '#2a2826', { lou: 10, seg: 16 });
    g.pop();
    g.push().t(-0.2, 0, 0.3).rx(-0.2);
    pipe(
      g,
      [
        [0, 0.02, 0],
        [0, 0.78, 0],
        [0.05, 0.84, 0],
        [0.1, 0.78, 0]
      ],
      0.013,
      '#3a2a20',
      { seg: 4 }
    );
    rot(
      g,
      [
        [0.012, 0.06],
        [0.05, 0.4],
        [0.02, 0.62]
      ],
      '#3f4a5a',
      { seg: 7 }
    );
    g.pop();
    g.push().t(0.06, y0[1] + 0.02, -0.28);
    blob(g, 0.08, 0.1, 0.07, '#8a4a5a', { seg: 7, n: 4 });
    g.t(0, 0.17, 0);
    blob(g, 0.065, 0.07, 0.065, '#d0a88a', { seg: 8, n: 5 });
    g.t(0, 0.02, -0.01);
    blob(g, 0.072, 0.07, 0.068, '#6b4424', { seg: 8, n: 4 });
    g.pop();
    debris(g, r, 7, 0.9, 0.12, 0.09, ['#8a7a5a', '#6a5a44', '#b0a585']);
  },
  stan_pokoj(g, r, o) {
    const on = !!o.on && !o.broken,
      c = r.pick(['#8a7a3e', '#a0552e', '#4f6a52'] as Cl[]),
      s = r.f(0, 30),
      [k, e] = zar(mx(c, '#ffb45a', 0.55), 0.42);
    // áčkový stan: dvě stěny prosvícené zevnitř, čelo s rozepnutým vchodem
    const H = 1.32,
      W = 0.86,
      D = 0.9;
    for (const m of [-1, 1])
      patch(
        g,
        8,
        6,
        (u, v) => {
          const z = lp(-D, D, u),
            q = 0.05 * Math.sin(u * PI) * Math.sin(v * PI);
          return [m * lp(W, 0.015, v) - m * q, lp(0.02, H, v) - q * 1.4 - 0.035 * Math.sin(u * PI) * v, m > 0 ? -z : z];
        },
        (p, u, v) =>
          on
            ? dk(k, 0.35 + 0.9 * Math.max(0, 1 - Math.hypot(p[2] - 0.1, p[1] - 0.45) * 1.05) + 0.1 * nz(u * 9 + s, v * 7))
            : dk(c, 0.62 + 0.4 * nz(u * 6 + s, v * 4)),
        { e: on ? e : 0 }
      );
    // zadní a přední trojúhelník
    t3(g, [W, 0.02, -D], [-W, 0.02, -D], [0, H, -D], dk(c, 0.6), dk(c, 0.6), dk(c, 0.8));
    t3(
      g,
      [-W, 0.02, D],
      [-0.2, 0.02, D],
      [0, H, D],
      on ? dk(k, 0.5) : dk(c, 0.75),
      on ? dk(k, 0.9) : dk(c, 0.7),
      on ? dk(k, 0.6) : dk(c, 0.8),
      on ? e : 0
    );
    t3(
      g,
      [0.42, 0.02, D],
      [W, 0.02, D],
      [0, H, D],
      on ? dk(k, 0.9) : dk(c, 0.7),
      on ? dk(k, 0.5) : dk(c, 0.75),
      on ? dk(k, 0.6) : dk(c, 0.8),
      on ? e : 0
    );
    t3(g, [-0.2, 0.02, D - 0.02], [0.42, 0.02, D - 0.02], [0, H - 0.02, D - 0.02], on ? '#6b3a16' : '#0c0b0a', undefined, undefined, on ? 0.6 : 0, 0);
    // odhrnutý cíp, tyčky, šňůry ke zdi, spacák vykukuje ven
    q4(g, [0.42, 0.03, D + 0.01], [0.68, 0.05, D + 0.12], [0.3, 0.66, D + 0.05], [0.1, 0.9, D], dk(c, 0.9));
    for (const z of [-D, D]) valec(g, [0, 0, z * 1.01], [0, H + 0.05, z * 1.01], 0.016, '#a8987a', 5);
    for (const m of [-1, 1]) lano(g, [0, H, D * m], [0, 0.02, m * 0.99], 0, 0.006, '#c9bda0', 2);
    patch(
      g,
      6,
      4,
      (u, v) => [lp(-0.16, 0.36, u), 0.02 + 0.13 * Math.sin(u * PI) * (1 - 0.6 * v), lp(D - 0.1, D + 0.08, v)],
      (p, u, v) => dk('#3f5a72', 0.7 + 0.5 * nz(u * 8, v * 6)),
      { flip: true }
    );
    hrnek(g, 0.72, 0, 0.72, 0.045, 0.085, '#a8b0a8');
    if (on) {
      const [w, q] = zar('#ffd890', 0.9);
      g.push().t(0.1, 0.03, D - 0.12);
      rot(
        g,
        [
          [0.05, 0],
          [0.055, 0.14],
          [0, 0.18]
        ],
        w,
        { seg: 6, e: q }
      );
      g.pop();
    }
  },
  bunkr_dek(g, r, o) {
    // dvě židle, mezi nimi deky, uvnitř baterka a polštáře
    const on = !!o.on && !o.broken,
      A = r.pick(LATKY),
      B = r.pick(LATKY),
      s = r.f(0, 30);
    for (const x of [-0.82, 0.82])
      for (const z of [-0.6]) {
        nohy(g, x, z, 0.32, 0.34, 0.44, fosna('#7a5230', x, 1), 0.035);
        kv(g, x, 0.44, z, 0.38, 0.03, 0.4, fosna('#7a5230', x, 0), { b: 0.008 });
        for (const k of [-1, 1]) nos(g, [x + k * 0.16, 0.46, z - 0.18], [x + k * 0.16, 1.02, z - 0.2], 0.035, 0.03, fosna('#7a5230', x, 1));
      }
    const T = (u: number, v: number): V3 => {
      const e = Math.max(sst(0.16, 0, u), sst(0.84, 1, u), sst(0.76, 1, v));
      return [
        lp(-0.97, 0.97, u),
        1.08 - 0.16 * Math.sin(clamp1((u - 0.12) / 0.76) * PI) - 0.16 * v - e * (0.74 + 0.1 * nz(u * 9 + s, 2)) + 0.02 * nz(u * 9, v * 9),
        lp(-0.84, 0.74, v)
      ];
    };
    const [k, e] = zar(mx('#ffd48a', A, 0.35), 0.3);
    patch(
      g,
      18,
      12,
      T,
      (p, u, v) => {
        const c = u < 0.52 ? A : B,
          sv = on ? Math.max(0, 1 - Math.hypot(p[0] * 0.9, p[2] - 0.4) * 1.1) : 0,
          z = Math.round(u * 18) % 4 === 0 || Math.round(v * 12) % 4 === 0 ? 0.8 : 1;
        return on ? mx(dk(c, 0.3 * z), dk(k, z), sv * 0.8) : dk(c, (0.62 + 0.4 * nz(u * 7 + s, v * 6)) * z);
      },
      { e: on ? (u: number, v: number) => e * 0.8 * Math.max(0, 1 - Math.hypot((u - 0.5) * 1.9, (v - 0.8) * 1.4)) : 0, both: true, flip: true }
    );
    // vchod: tmavá škvíra vpředu a z ní světlo
    q4(
      g,
      [-0.28, 0.02, 0.76],
      [0.3, 0.02, 0.76],
      [0.2, 0.52, 0.7],
      [-0.18, 0.52, 0.7],
      on ? '#7a4a1c' : '#0d0b0a',
      undefined,
      on ? '#3a2410' : '#0d0b0a',
      undefined,
      on ? 1 : 0,
      0
    );
    polstar(g, 0.5, 0, 0.82, 0.4, 0.14, 0.26, '#b9ad94', { ry: 0.3 });
    // medvěd na stráži
    g.push().t(-0.52, 0, 0.86).ry(0.3);
    for (const [x, y, z, a, b, c] of [
      [0, 0.12, 0, 0.1, 0.12, 0.085],
      [0, 0.28, 0.01, 0.082, 0.078, 0.075],
      [-0.065, 0.345, 0, 0.03, 0.03, 0.02],
      [0.065, 0.345, 0, 0.03, 0.03, 0.02],
      [-0.09, 0.05, 0.08, 0.045, 0.045, 0.08],
      [0.09, 0.05, 0.08, 0.045, 0.045, 0.08]
    ]) {
      g.push().t(x, y, z);
      blob(g, a, b, c, '#8a5a30', { seg: 7, n: 5 });
      g.pop();
    }
    for (const x of [-0.028, 0.028]) kr(g, x, 0.285, 0.078, 0.014, 0.014, 0.008, '#14100c');
    g.pop();
  },
  stromek(g, r, o) {
    const on = !!o.on && !o.broken,
      s = r.f(0, 40);
    // kříž, kmen, pět pater větví
    for (const a of [0.3, 0.3 + PI / 2]) {
      g.push().ry(a);
      kv(g, 0, 0, 0, 0.5, 0.05, 0.07, '#6b4a2c', { plain: true });
      g.pop();
    }
    valec(g, [0, 0, 0], [0, 1.7, 0], 0.03, '#4a3422', 6, { R2: 0.012 });
    for (let k = 0; k < 6; k++) {
      const y = 0.32 + k * 0.255,
        R = 0.46 - k * 0.068,
        n = 11 - k;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + k * 0.7 + r.f(-0.12, 0.12),
          q = R * r.f(0.86, 1.1);
        g.push()
          .t(0, y + 0.13, 0)
          .ry(-a);
        // větev: dva klínky do tvaru stříšky, na konci ohnuté
        const c: Cl = dk('#2f4f38', r.f(0.75, 1.25));
        for (const m of [-1, 1])
          (q4(g, [0, 0.03, 0], [q * 0.5, -0.05, 0], [q * 0.46, -0.1, m * 0.105], [0.03, -0.04, m * 0.05], c),
            t3(g, [q * 0.5, -0.05, 0], [q, -0.13, 0], [q * 0.46, -0.1, m * 0.105], dk(c, 1.25)));
        g.pop();
      }
    }
    // špice, koule, řetěz a světýlka
    g.push().t(0, 1.72, 0);
    rot(
      g,
      [
        [0.02, 0],
        [0.045, 0.06],
        [0.018, 0.11],
        [0.028, 0.15],
        [0.004, 0.36]
      ],
      '#b8c0c8',
      { seg: 7, e: LESK * 2 }
    );
    g.pop();
    const N = 26,
      sv: Cl[] = ['#ffb84a', '#ff5a3a', '#6fd08a', '#6fb0ff'];
    for (let i = 0; i < N; i++) {
      const t = i / N,
        y = 0.34 + t * 1.32,
        R = lp(0.45, 0.07, t) * 0.96,
        a = i * 2.4 + s,
        P: V3 = [Math.cos(a) * R, y, Math.sin(a) * R];
      g.push().t(...P);
      if (i % 2) blob(g, 0.034, 0.036, 0.034, ['#a8382c', '#b8923a', '#4f7f94', '#a8a8ac'][i % 4], { seg: 6, n: 4 });
      else {
        const [k, e] = zar(sv[(i / 2) % 4], 1.1);
        blob(g, 0.018, 0.022, 0.018, on ? k : dk(sv[(i / 2) % 4], 0.3), { seg: 5, n: 3 });
        if (on) disc(g, 0.026, k, { seg: 6, e });
        if (on) {
          g.push().ry(PI / 2);
          disc(g, 0.026, k, { seg: 6, e });
          g.pop();
        }
      }
      g.pop();
    }
    pipe(
      g,
      Array.from({ length: 34 }, (_, i) => {
        const t = i / 33,
          a = t * TAU * 3.6 + s,
          R = lp(0.44, 0.06, t);
        return [Math.cos(a) * R, 0.36 + t * 1.3, Math.sin(a) * R] as V3;
      }),
      0.011,
      '#b9b7a8',
      { seg: 3, e: LESK }
    );
    // opadané jehličí
    for (let i = 0; i < 16; i++) {
      const a = r() * TAU,
        q = r.f(0.15, 0.46);
      kr(g, Math.cos(a) * q, 0, Math.sin(a) * q, 0.05, 0.006, 0.01, '#5a5a34', { ry: r() * TAU });
    }
  },
  darky(g, r) {
    const P: Cl[] = ['#8a3a2e', '#3f6478', '#b08a3e', '#5f7a4a', '#a8a08a'];
    for (const [x, y, z, w, h, d] of [
      [-0.18, 0, -0.14, 0.42, 0.26, 0.36],
      [0.24, 0, -0.1, 0.32, 0.18, 0.42],
      [-0.12, 0, 0.24, 0.34, 0.14, 0.24],
      [-0.16, 0.262, -0.12, 0.26, 0.15, 0.24],
      [0.24, 0.182, -0.08, 0.2, 0.12, 0.2]
    ]) {
      const c = r.pick(P),
        m: Cl = r.pick(['#d9c890', '#c9c4b8', '#9a2f2a']);
      g.push().t(x, y, z).ry(r.f(-0.25, 0.25));
      kv(g, 0, 0, 0, w, h, d, (p: V3) => dk(c, Math.round((p[0] + p[2]) * 9) & 1 ? 0.86 : 1), { b: 0.008 });
      kr(g, 0, 0, 0, 0.035, h + 0.004, d + 0.006, m);
      kr(g, 0, 0, 0, w + 0.006, h + 0.004, 0.035, m);
      for (const k of [-1, 1]) {
        g.push().t(0, h, 0).ry(0.6);
        pipe(
          g,
          [
            [0, 0.005, 0],
            [k * 0.05, 0.05, 0.01],
            [k * 0.08, 0.02, 0],
            [0, 0.005, 0]
          ],
          0.012,
          m,
          { seg: 3 }
        );
        g.pop();
      }
      g.pop();
    }
  },
  stul_prostreny(g, r, o) {
    const on = !!o.on && !o.broken,
      s = r.f(0, 40),
      Y = stolek(g, 1.86, 0.88, 0.75, '#6b4a2c', s);
    // ubrus s přehozem přes hranu
    patch(
      g,
      18,
      10,
      (u, v) => {
        const x = lp(-1.03, 1.03, u),
          z = lp(-0.56, 0.56, v),
          q = Math.max(Math.abs(x) - 0.93, Math.abs(z) - 0.44, 0);
        return [clamp2(x, 0.945), Y + 0.006 - q * 1.7 - (q ? 0.03 * nz(x * 8 + s, z * 8) : 0), clamp2(z, 0.455)];
      },
      (p, u, v) => {
        const b = Math.min(u, 1 - u) < 0.09 || Math.min(v, 1 - v) < 0.13;
        return b && (Math.round(u * 40) + Math.round(v * 24)) % 3 === 0 ? C('#9a3f34') : dk('#d2cab6', 0.86 + 0.2 * nz(u * 6 + s, v * 5));
      },
      { flip: true }
    );
    const y = Y + 0.012,
      P: [number, number][] = [
        [-0.55, -0.27],
        [0.05, -0.27],
        [0.6, -0.25],
        [-0.55, 0.27],
        [0.05, 0.28],
        [0.6, 0.25]
      ];
    P.forEach(([x, z], i) => {
      talir(g, x, y, z, 0.115, '#cfcabb', i % 2 ? '#7a3f24' : r.ch(0.5) ? '#a8873f' : null);
      const k = Math.sign(z);
      nos(g, [x + 0.15, y + 0.006, z - 0.07], [x + 0.15, y + 0.006, z + 0.07], 0.016, 0.008, CHR, { e: LESK });
      nos(g, [x - 0.15, y + 0.006, z - 0.07], [x - 0.15, y + 0.006, z + 0.07], 0.016, 0.008, CHR, { e: LESK });
      hrnek(g, x + 0.13, y, z - k * 0.15, 0.028, 0.075, '#8fa4a4', i % 3 ? '#6d1f22' : '#c9c4a8');
    });
    // mísa, chleba, svícen; jedna sklenka převržená
    g.push().t(-0.25, y, 0);
    nadoba(
      g,
      0.34,
      0.24,
      [
        [0.05, 0],
        [0, 0.08],
        [0.01, 0.085]
      ],
      '#c9c2ae',
      { seg: 12 }
    );
    g.t(0, 0.04, 0).s(1, 0.5, 1);
    blob(g, 0.13, 0.12, 0.09, '#c7b27a', { seg: 9, n: 4, amp: 0.4 });
    g.pop();
    kv(g, 0.34, y, 0.02, 0.24, 0.1, 0.13, '#7a4a24', { b: 0.035, ry: 0.2 });
    kv(g, 0.02, y, 0, 0.09, 0.02, 0.09, MOS, { b: 0.01, e: LESK });
    svicka(g, 0.02, y + 0.02, 0, 0.17, on, 0.016);
    valec(g, [-0.78, y + 0.03, 0.05], [-0.7, y + 0.03, 0.1], 0.026, '#8fa4a4', 6, { e: -0.6 });
    g.push().t(-0.86, y + 0.004, 0.05);
    disc2(g, 0.07, '#5a1a1c', s);
    g.pop();
  },
  sachy_stolek(g, r) {
    const s = r.f(0, 40),
      Y = 0.7;
    // sloupek na třech nohách, šachovnice intarzovaná v desce
    for (let i = 0; i < 3; i++)
      nos(g, [0, 0.2, 0], [Math.cos((i / 3) * TAU + 0.5) * 0.32, 0.02, Math.sin((i / 3) * TAU + 0.5) * 0.32], 0.05, 0.05, '#4a2f1c');
    rot(
      g,
      [
        [0.05, 0.14],
        [0.035, 0.3],
        [0.06, 0.45],
        [0.035, 0.6],
        [0.08, 0.68]
      ],
      fosna('#5a3820', s, 1),
      { seg: 8 }
    );
    kv(g, 0, Y - 0.03, 0, 0.84, 0.05, 0.84, fosna('#6b4326', s, 0, 0.4), { b: 0.014 });
    const y = Y + 0.021,
      a = 0.084,
      X = (i: number) => (i - 3.5) * a;
    for (let i = 0; i < 8; i++)
      for (let k = 0; k < 8; k++) vod(g, X(i) - a / 2, X(k) - a / 2, X(i) + a / 2, X(k) + a / 2, y, (i + k) & 1 ? '#3a241a' : '#c9b083');
    const fig = (i: number, k: number, h: number, c: Cl, kr0 = false) => {
      g.push().t(X(i), y, X(k));
      rot(
        g,
        [
          [0.027, 0],
          [0.024, 0.014],
          [0.011, h * 0.45],
          [0.018, h * 0.74],
          [0.013, h * 0.9],
          [0, h]
        ],
        c,
        { seg: 6 }
      );
      if (kr0) kr(g, 0, h * 0.96, 0, 0.012, 0.03, 0.026, c);
      g.pop();
    };
    // prostředek partie: pěšci porůznu, pár těžkých figur, dva králové
    const obs = new Set<number>(),
      dej = (h: number, c: Cl, z0: number, z1: number, kr0 = false) => {
        for (let t = 0; t < 20; t++) {
          const i = r.int(0, 7),
            k = r.int(z0, z1);
          if (obs.has(i * 8 + k)) continue;
          obs.add(i * 8 + k);
          return fig(i, k, h, c, kr0);
        }
      };
    for (const [c, a0, a1] of [
      ['#d4c4a0', 4, 7],
      ['#2a1c16', 0, 3]
    ] as [Cl, number, number][]) {
      dej(0.125, c, a0, a1, true);
      dej(0.11, c, a0, a1);
      for (let i = 0; i < 3; i++) dej(0.085, c, 1, 6);
      for (let i = 0; i < 6; i++) dej(0.058, c, Math.max(1, a0 - 1), Math.min(6, a1 + 1));
    }
    // hodiny a sebrané figurky na okraji
    kv(g, 0.38, y, -0.02, 0.07, 0.09, 0.22, '#5a3a22', { b: 0.012 });
    g.push()
      .t(0.342, y + 0.047, -0.02)
      .ry(-PI / 2);
    cifernik(g, -0.052, 0, 0, 0.036, MOS, 4.7);
    cifernik(g, 0.052, 0, 0, 0.036, MOS, 11.9);
    g.pop();
    for (let i = 0; i < 5; i++) {
      g.push().t(-0.385, y, -0.25 + i * 0.06);
      rot(
        g,
        [
          [0.02, 0],
          [0.009, 0.03],
          [0.013, 0.045],
          [0, 0.055]
        ],
        i % 2 ? '#d4c4a0' : '#2a1c16',
        { seg: 5 }
      );
      g.pop();
    }
  },
  hodiny_zed(g, r) {
    // všechny stojí na stejné minutě
    const cas = r.f(0.3, 11.7),
      z = -0.44;
    const kyv = (x: number, y: number, w: number, h: number, c: Cl) => {
      kv(g, x, y, z, w, h, 0.12, fosna(c, x * 3, 1, 0.4), { b: 0.012 });
      ext(
        g,
        [
          [x - w * 0.56, y + h],
          [x + w * 0.56, y + h],
          [x, y + h + w * 0.42]
        ],
        0.1,
        dk(c, 0.8)
      );
      ob(g, x - w * 0.34, y + 0.05, x + w * 0.34, y + h * 0.58, z + 0.064, '#171310');
      nos(g, [x, y + h * 0.56, z + 0.075], [x + w * 0.1, y + 0.12, z + 0.075], 0.01, 0.006, MOS);
      g.push().t(x + w * 0.11, y + 0.11, z + 0.082);
      disc(g, w * 0.13, MOS, { seg: 9, e: LESK });
      g.pop();
      cifernik(g, x, y + h * 0.78, z + 0.066, w * 0.34, MOS, cas);
    };
    kyv(-0.72, 1.02, 0.34, 0.92, '#5a3420');
    kyv(0.62, 0.86, 0.3, 0.86, '#6b4424');
    // kukačky se závažím ze šišek
    g.push().t(-0.2, 1.62, z + 0.02);
    kv(g, 0, 0, 0, 0.24, 0.24, 0.14, '#6a4526', { b: 0.01 });
    ext(
      g,
      [
        [-0.18, 0.2],
        [0.18, 0.2],
        [0, 0.38]
      ],
      0.18,
      '#4a2f1c'
    );
    cifernik(g, 0, 0.12, 0.075, 0.075, '#c9b48a', cas, '#3a2618');
    for (const [k, h] of [
      [-0.05, 0.62],
      [0.05, 0.38]
    ]) {
      nos(g, [k, 0, 0.02], [k, -h, 0.02], 0.007, 0.007, MOS);
      g.push().t(k, -h - 0.05, 0.02);
      blob(g, 0.028, 0.065, 0.028, '#5a4028', { seg: 6, n: 4 });
      g.pop();
    }
    g.pop();
    const cs: Cl[] = ['#7a2f26', CHR, '#2f3f4a', MOS, '#c9bda0', '#4a5a3f'];
    for (const [x, y, R] of [
      [0.2, 1.94, 0.13],
      [0.22, 1.56, 0.1],
      [0.92, 2.02, 0.1],
      [-0.2, 0.86, 0.08],
      [-0.46, 2.16, 0.085],
      [0.24, 1.2, 0.075],
      [0.96, 1.3, 0.065],
      [-0.42, 1.32, 0.06]
    ])
      cifernik(g, x, y, z - 0.03 + 0.05, R, cs[Math.floor(R * 997) % 6], cas);
  },
  hodinar_stul(g, r, o) {
    const on = !!o.on && !o.broken,
      s = r.f(0, 40),
      Y = stolek(g, 1.86, 0.74, 0.8, '#6b4a2c', s, -0.1);
    // skříňka se zásuvkami, ozubená kola, rozebrané hodiny pod zvonem
    kv(g, -0.62, Y, -0.28, 0.5, 0.34, 0.24, fosna('#5a3a22', s, 0, 0.3), { b: 0.01 });
    for (let i = 0; i < 12; i++) {
      const x = -0.79 + (i % 4) * 0.115,
        y = Y + 0.03 + Math.floor(i / 4) * 0.1;
      ob(g, x - 0.05, y, x + 0.05, y + 0.085, -0.157, i % 5 === 2 ? '#8a6438' : '#744a2c');
      kr(g, x, y + 0.036, -0.152, 0.018, 0.014, 0.014, MOS, { e: LESK });
    }
    cifernik(g, -0.72, Y + 0.46, -0.24, 0.1, MOS, 7.2);
    cifernik(g, -0.48, Y + 0.43, -0.22, 0.075, '#7a2f26', 7.2);
    lampicka(g, 0.12, Y, -0.3, on, '#4a5a44', 0.25);
    const zub = (x: number, z: number, R: number, c: Cl) => {
      g.push()
        .t(x, Y + 0.008, z)
        .rx(-PI / 2);
      disc(g, R, c, { seg: 12, e: LESK });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        pas(g, [Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9], [Math.cos(a) * R * 1.16, Math.sin(a) * R * 1.16], R * 0.24, 0, c, LESK);
      }
      g.t(0, 0, 0.003);
      disc(g, R * 0.24, TMA, { seg: 6 });
      g.pop();
    };
    for (let i = 0; i < 9; i++) zub(r.f(-0.3, 0.5), r.f(-0.06, 0.18), r.f(0.018, 0.05), i % 3 ? MOS : CHR);
    list(g, 0.1, Y + 0.002, 0.08, 0.6, 0.34, 0, '#b9b3a2', 0);
    g.push().t(0.68, Y, -0.16);
    kv(g, 0, 0, 0, 0.3, 0.03, 0.3, '#4a2f1c', { b: 0.01 });
    cifernik(g, 0, 0.17, 0.02, 0.07, MOS, 7.2);
    for (const x of [-0.06, 0.06]) nos(g, [x, 0.03, 0], [x, 0.16, 0], 0.014, 0.014, MOS, { e: LESK });
    rot(
      g,
      [
        [0.13, 0.03],
        [0.13, 0.22],
        [0.09, 0.31],
        [0, 0.34]
      ],
      '#5f7274',
      { seg: 10, e: -0.9, hole: (i: number) => i % 5 < 3 }
    );
    g.pop();
    // lupa a pinzeta
    g.push()
      .t(0.36, Y + 0.02, 0.1)
      .rx(-PI / 2 + 0.25);
    disc(g, 0.05, '#8fb0b4', { seg: 10, e: -0.8 });
    g.pop();
    nos(g, [0.4, Y + 0.012, 0.13], [0.5, Y + 0.012, 0.22], 0.018, 0.014, TMA);
  },
  aparat(g, r) {
    const D = fosna('#7a5630', r.f(0, 9), 1, 0.3);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + PI / 6;
      nos(g, [0, 1.12, 0], [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4], 0.045, 0.03, D);
      nos(g, [Math.cos(a) * 0.17, 0.66, Math.sin(a) * 0.17], [0, 0.6, 0], 0.014, 0.014, MOS);
    }
    kv(g, 0, 1.1, 0, 0.16, 0.04, 0.16, MOS, { b: 0.01, e: LESK });
    // měch deskového aparátu
    kv(g, 0, 1.15, -0.12, 0.32, 0.32, 0.09, '#5a3420', { b: 0.012 });
    kv(g, 0, 1.19, 0.17, 0.22, 0.24, 0.05, '#5a3420', { b: 0.01 });
    for (let i = 0; i < 6; i++) {
      const t = i / 5,
        w = lp(0.28, 0.2, t) * (i % 2 ? 0.9 : 1);
      kr(g, 0, 1.31 - w / 2, lp(-0.06, 0.13, t), w, w, 0.03, i % 2 ? '#171412' : '#2a2522');
    }
    valec(g, [0, 1.31, 0.19], [0, 1.31, 0.27], 0.065, MOS, 10, { e: LESK });
    g.push().t(0, 1.31, 0.273);
    disc(g, 0.05, '#1c2a30', { seg: 10, e: -0.9 });
    g.pop();
    // černé sukno přes záda
    patch(
      g,
      9,
      6,
      (u, v) => {
        const a = lp(-0.2, PI + 0.2, u);
        return [Math.cos(a) * (0.19 + 0.05 * v), 1.33 + Math.sin(a) * 0.17 * (1 - v) - 0.42 * v - 0.03 * nz(u * 7, v * 3), lp(-0.02, -0.3, v ** 0.7)];
      },
      (p, u, v) => dk('#211d1c', 0.7 + 0.7 * nz(u * 9, v * 3)),
      { both: true }
    );
  },
  temna_komora(g, r, o) {
    const on = !!o.on && !o.broken,
      Y = stolek(g, 1.86, 0.74, 0.78, '#5a4632', 3, -0.1);
    // zvětšovák
    kv(g, -0.6, Y, -0.16, 0.46, 0.03, 0.42, '#3a332c', { b: 0.008 });
    valec(g, [-0.6, Y, -0.32], [-0.6, Y + 0.86, -0.32], 0.02, CHR, 7, { e: LESK });
    kv(g, -0.6, Y + 0.48, -0.17, 0.09, 0.05, 0.3, KOV, { b: 0.01 });
    g.push().t(-0.6, Y + 0.38, -0.06);
    rot(
      g,
      [
        [0.03, 0],
        [0.05, 0.08],
        [0.1, 0.2],
        [0.11, 0.36],
        [0.05, 0.44],
        [0, 0.45]
      ],
      '#23262a',
      { seg: 10, e: -0.3 }
    );
    g.pop();
    list(g, -0.6, Y + 0.032, -0.06, 0.24, 0.18, 0, '#c9c4b4', 0);
    // tři misky s obrázky ve vodě
    const m: Cl[] = ['#8a3a34', '#a8a294', '#4f6a74'];
    for (let i = 0; i < 3; i++) {
      const x = -0.12 + i * 0.37;
      kv(g, x, Y, 0.02, 0.33, 0.05, 0.4, m[i], { b: 0.012 });
      vod(g, x - 0.14, -0.15, x + 0.14, 0.19, Y + 0.052, on ? '#3a1410' : '#1d2426', -0.8);
      list(g, x + 0.02, Y + 0.054, 0.03, 0.17, 0.12, 0.2 * i, on ? '#8a3a30' : '#a8a498', 1);
    }
    lahev(g, 0.86, Y, -0.3, 0.26, '#5a3a1c', { r: 0.05, seg: 7 });
    lahev(g, 0.72, Y, -0.34, 0.2, '#5a3a1c', { r: 0.045, seg: 7 });
    // červená lampa na zdi a snímky na šňůře
    const [k, e] = zar('#ff2f1c', 0.9);
    kv(g, 0.12, 1.66, -0.43, 0.13, 0.2, 0.1, '#1c1917', { b: 0.01 });
    ob(g, 0.075, 1.69, 0.165, 1.83, -0.376, on ? k : '#4a1812', on ? e : -0.5);
    lano(g, [-0.95, 1.82, -0.3], [0.95, 1.86, -0.3], 0.07, 0.006, '#b9ae90');
    for (let i = 0; i < 6; i++) {
      const x = -0.78 + i * 0.31;
      if (Math.abs(x - 0.12) < 0.13) continue;
      const y = 1.79 - 0.28 * ((x + 0.95) / 1.9) * (1 - (x + 0.95) / 1.9);
      ob(g, x - 0.07, y - 0.2, x + 0.07, y, -0.292, on ? '#8a3a30' : '#b9b4a4');
      ob(g, x - 0.055, y - 0.17, x + 0.055, y - 0.05, -0.289, on ? '#3a100c' : '#4a4a46');
      kr(g, x, y - 0.02, -0.288, 0.014, 0.04, 0.012, '#a8865a');
    }
  },
  fotky(g, r) {
    for (const [y, q] of [
      [2.02, 0.1],
      [1.56, 0.08]
    ]) {
      lano(g, [-0.95, y, -0.42], [0.95, y + 0.04, -0.42], q, 0.007, '#b9ae90');
      for (let i = 0; i < 6; i++) {
        const t = (i + 0.5 + r.f(-0.15, 0.15)) / 6,
          x = lp(-0.95, 0.95, t),
          Y = y + 0.04 * t - q * 4 * t * (1 - t),
          w = r.f(0.18, 0.25),
          h = w * 1.3,
          a = r.f(-0.07, 0.07);
        g.push().t(x, Y, -0.41).rz(a);
        ob(g, -w / 2, -h, w / 2, 0, 0, '#b9b3a0');
        const n = r.pick(['#6a6e70', '#4a4e52', '#7f7a6e', '#8a8478'] as Cl[]);
        ob(g, -w * 0.42, -h * 0.94, w * 0.42, -h * 0.08, 0.003, n);
        // tvář, dům, nebo krajina: světlá skvrna stačí
        const d = r.int(0, 2);
        if (d === 0) {
          g.push().t(0, -h * 0.42, 0.005);
          disc(g, w * 0.17, '#b9b2a2', { seg: 8, ry: w * 0.21 });
          g.pop();
          ob(g, -w * 0.3, -h * 0.94, w * 0.3, -h * 0.7, 0.005, '#2c2e30');
        } else if (d === 1)
          for (let k = 0; k < 3; k++)
            ob(g, -w * 0.32 + k * w * 0.22, -h * 0.9, -w * 0.16 + k * w * 0.22, -h * (0.66 - 0.16 * k), 0.005, dk('#a8a294', 0.7 + 0.2 * k));
        else ob(g, -w * 0.42, -h * 0.94, w * 0.42, -h * 0.55, 0.005, '#2f3234');
        kr(g, 0, -0.03, 0.006, 0.016, 0.05, 0.014, '#a8865a');
        g.pop();
      }
    }
  },
  stojan(g, r) {
    const D = fosna('#8a6438', r.f(0, 9), 1, 0.2),
      d = r.int(0, 4);
    nos(g, [-0.32, 0, 0.16], [-0.06, 1.72, -0.12], 0.045, 0.03, D);
    nos(g, [0.32, 0, 0.16], [0.06, 1.72, -0.12], 0.045, 0.03, D);
    nos(g, [0, 0, -0.42], [0, 1.6, -0.12], 0.045, 0.03, D);
    nos(g, [-0.34, 0.68, 0.09], [0.34, 0.68, 0.09], 0.07, 0.035, D);
    g.push().t(0, 0.7, 0.07).rx(-0.16);
    kv(g, 0, 0, -0.02, 0.76, 0.62, 0.025, '#b5a888', { plain: true });
    obraz(g, 0, 0.012, -0.006, 0.73, 0.595, d, null, r.f(0, 9));
    // nedomalovaný roh: jen plátno a tužka
    q4(g, [0.08, 0.02, 0.004], [0.36, 0.02, 0.004], [0.36, 0.34, 0.004], [0.2, 0.25, 0.004], '#cfc6ae');
    for (let i = 0; i < 4; i++) nos(g, [0.16 + i * 0.05, 0.05, 0.006], [0.21 + i * 0.045, 0.2, 0.006], 0.006, 0.002, '#6a6250', { cap: false });
    g.pop();
    // stolička s paletou, tubami a štětci ve sklenici
    g.push().t(0.34, 0, 0.32);
    nohy(g, 0, 0, 0.2, 0.2, 0.4, D, 0.03);
    kv(g, 0, 0.4, 0, 0.27, 0.03, 0.27, D, { b: 0.008 });
    g.push().t(-0.02, 0.436, 0.03);
    disc2(g, 0.13, '#a87a48', 3);
    for (let i = 0; i < 6; i++) {
      g.push().t(Math.cos(i) * 0.07, 0.006, Math.sin(i) * 0.07);
      disc2(g, 0.03, ['#a8382c', '#3f6a94', '#d9b04a', '#d8d4c8', '#4f7a4a', '#2a2420'][i], i);
      g.pop();
    }
    g.pop();
    sklenice(g, 0.08, 0.43, -0.07, 0.1, '#6f8a8a', '#6f8a8a');
    for (let i = 0; i < 4; i++)
      nos(g, [0.08, 0.45, -0.07], [0.04 + i * 0.03, 0.68, -0.1 + (i % 2) * 0.05], 0.012, 0.012, i % 2 ? '#b98a4a' : '#5a3a22');
    g.pop();
    for (let i = 0; i < 6; i++) {
      g.push().t(r.f(-0.4, 0.4), 0.008 + i * 0.0006, r.f(0.05, 0.46));
      disc2(g, r.f(0.02, 0.06), r.pick(['#a8382c', '#3f6a94', '#d9b04a', '#d8d4c8', '#4f7a4a'] as Cl[]), i, 0, 7);
      g.pop();
    }
  },
  platna(g, r) {
    // plátna opřená o zeď: větší vzadu, menší vpředu, poslední rubem ven
    for (const [x, w, h, z, a] of [
      [-0.4, 0.96, 1.22, -0.3, 0.12],
      [0.46, 0.8, 1, -0.28, 0.14],
      [0.02, 0.74, 0.78, -0.12, 0.2],
      [-0.6, 0.56, 0.56, 0.02, 0.24]
    ]) {
      g.push().t(x, 0.01, z).rx(-a);
      kv(g, 0, 0, -0.02, w, h, 0.03, '#8a6a42', { plain: true });
      obraz(g, 0, 0.02, -0.003, w - 0.04, h - 0.04, r.int(0, 4), null, r.f(0, 9));
      g.pop();
    }
    g.push().t(0.62, 0.01, 0.06).rx(-0.22);
    kv(g, 0, 0, -0.02, 0.56, 0.7, 0.012, '#a89c80', { plain: true });
    for (const x of [-0.25, 0, 0.25]) kr(g, x, 0, -0.008, 0.045, 0.7, 0.02, '#8a6238');
    for (const y of [0, 0.32, 0.655]) kr(g, 0, y, -0.008, 0.56, 0.045, 0.02, '#8a6238');
    g.pop();
    valec(g, [-0.92, 0, 0.1], [-0.8, 1, -0.3], 0.05, '#c4b894', 8);
  },
  akvarium(g, r, o) {
    const on = !!o.on && !o.broken,
      led = !!o.broken,
      s = r.f(0, 40),
      Y = stolek(g, 1.7, 0.6, 0.62, '#5a3a22', s, -0.12),
      W = 1.4,
      H = 0.62,
      D = 0.44,
      z = -0.12;
    vypln(g, 0, z, 1.5, 0.4, 0.2, 0.6, '#3a2a1c', 0.4);
    // zadní a boční sklo zevnitř, písek, rostliny, ryby; přední sklo se nekreslí, jen odlesk
    const [k, e] = zar(led ? '#a8c8d8' : '#4fc0d0', 0.34);
    q4(
      g,
      [-W / 2, Y, z - D / 2],
      [W / 2, Y, z - D / 2],
      [W / 2, Y + H * 0.9, z - D / 2],
      [-W / 2, Y + H * 0.9, z - D / 2],
      on ? dk(k, 0.55) : '#22343a',
      undefined,
      on ? k : '#2f464c',
      undefined,
      on ? e : -0.4
    );
    for (const m of [-1, 1]) {
      g.push()
        .t((m * W) / 2, 0, z)
        .ry((-m * PI) / 2);
      q4(
        g,
        [-D / 2, Y, 0],
        [D / 2, Y, 0],
        [D / 2, Y + H * 0.9, 0],
        [-D / 2, Y + H * 0.9, 0],
        on ? dk(k, 0.5) : '#1f3036',
        undefined,
        on ? dk(k, 0.85) : '#2a4046',
        undefined,
        on ? e : -0.4
      );
      g.pop();
    }
    patch(
      g,
      12,
      4,
      (u, v) => [lp(-W / 2, W / 2, u), Y + 0.05 + 0.05 * nz(u * 7 + s, v * 3), lp(z - D / 2, z + D / 2, v)],
      p => dk('#b59a66', on ? 0.9 : 0.6),
      { flip: true }
    );
    for (let i = 0; i < 8; i++) {
      const x = r.f(-0.62, 0.62),
        h = r.f(0.18, 0.46),
        c = r.pick(['#4f8a4a', '#6fa04a', '#8a4a3a'] as Cl[]);
      for (let j = 0; j < 3; j++) {
        const q = x + (j - 1) * 0.035;
        pipe(
          g,
          [
            [q, Y + 0.05, z - 0.1 + 0.03 * j],
            [q + 0.03, Y + 0.05 + h * 0.5, z - 0.08],
            [q - 0.02, Y + 0.05 + h, z - 0.1]
          ],
          0.013,
          on ? c : dk(c, 0.5),
          { seg: 3, e: on ? 0.18 : 0 }
        );
      }
    }
    kv(g, 0.3, Y + 0.05, z - 0.04, 0.2, 0.2, 0.14, '#7a6f62', { b: 0.03 });
    ob(g, 0.26, Y + 0.06, 0.34, Y + 0.17, z + 0.033, '#14181a');
    if (!led)
      for (let i = 0; i < 6; i++) {
        const c = ['#e8863a', '#d9c04a', '#c9d0d4', '#d0503a', '#8fc0e0', '#e8a04a'][i];
        g.push()
          .t(r.f(-0.58, 0.58), Y + r.f(0.18, 0.48), z + r.f(0, 0.14))
          .ry(r.ch(0.5) ? 0.2 : PI - 0.2);
        const [q, f] = zar(c, 0.4);
        g.push().s(1, 0.62, 0.4);
        blob(g, 0.05, 0.05, 0.05, on ? q : dk(c, 0.5), { seg: 6, n: 4 });
        g.pop();
        t3(g, [-0.04, 0, 0.004], [-0.09, 0.03, 0.004], [-0.09, -0.03, 0.004], on ? q : dk(c, 0.5), undefined, undefined, on ? f : 0);
        t3(g, [-0.04, 0, -0.004], [-0.09, -0.03, -0.004], [-0.09, 0.03, -0.004], on ? q : dk(c, 0.5), undefined, undefined, on ? f : 0);
        g.pop();
      }
    // hladina, nebo led s prasklinami
    vod(g, -W / 2, z - D / 2, W / 2, z + D / 2, Y + H * 0.86, led ? '#a9bfca' : on ? dk('#7fd8e0', 0.9) : '#35505a', on ? 0.28 : -0.7);
    if (led) {
      for (let i = 0; i < 6; i++)
        q4(
          g,
          [-0.6 + i * 0.2, Y + 0.02, z + D / 2 + 0.004],
          [-0.59 + i * 0.2, Y + 0.02, z + D / 2 + 0.004],
          [-0.5 + i * 0.18, Y + 0.5, z + D / 2 + 0.004],
          [-0.51 + i * 0.18, Y + 0.5, z + D / 2 + 0.004],
          '#d5e2ea'
        );
      vod(g, -W / 2, z + D / 2 - 0.01, W / 2, z + D / 2, Y + H * 0.86, '#d5e2ea');
    } else
      for (const x of [-0.5, -0.38, 0.52])
        q4(
          g,
          [x, Y + 0.08, z + D / 2 + 0.003],
          [x + 0.03, Y + 0.08, z + D / 2 + 0.003],
          [x + 0.17, Y + H * 0.8, z + D / 2 + 0.003],
          [x + 0.14, Y + H * 0.8, z + D / 2 + 0.003],
          '#8fb8c0',
          undefined,
          undefined,
          undefined,
          -0.9
        );
    for (const x of [-W / 2, W / 2]) for (const q of [-D / 2, D / 2]) nos(g, [x, Y, z + q], [x, Y + H, z + q], 0.025, 0.025, '#24211e');
    for (const y of [Y, Y + H]) for (const q of [-D / 2, D / 2]) nos(g, [-W / 2, y, z + q], [W / 2, y, z + q], 0.028, 0.028, '#24211e');
    kv(g, 0, Y + H, z, W * 0.8, 0.07, 0.16, '#2f2a26', { b: 0.01 });
    if (on) {
      const [q, f] = zar('#d8fff8', 0.8);
      ob(g, -W * 0.36, Y + H - 0.004, W * 0.36, Y + H + 0.022, z + 0.082, q, f);
    }
  },
  hvezdar(g, r) {
    const D = fosna('#6b4424', r.f(0, 9), 1, 0.3);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + 0.4;
      nos(g, [0, 1, 0], [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4], 0.05, 0.035, D);
    }
    obruc(g, 0.44, 0.2, 0.012, MOS, { n: 10, seg: 3 });
    kv(g, 0, 0.98, 0, 0.13, 0.1, 0.13, MOS, { b: 0.012, e: LESK });
    g.push().t(0, 1.2, 0).ry(-0.3).rx(-0.62);
    valec(g, [0, 0, -0.52], [0, 0, 0.42], 0.062, '#c4bca4', 12, { e: -0.3 });
    valec(g, [0, 0, 0.42], [0, 0, 0.62], 0.075, '#24211e', 12, { e: -0.3 });
    valec(g, [0, 0, -0.7], [0, 0, -0.52], 0.032, MOS, 8, { e: LESK });
    valec(g, [0, 0.095, -0.4], [0, 0.095, -0.06], 0.02, '#24211e', 7);
    for (const z of [-0.2, 0.2]) valec(g, [0, 0, z - 0.02], [0, 0, z + 0.02], 0.074, MOS, 12, { e: LESK });
    g.t(0, 0, 0.622);
    disc(g, 0.062, '#2a4a5a', { seg: 12, e: -0.95 });
    g.pop();
    // hvězdná mapa a sešit na zemi
    list(g, 0.2, 0.01, 0.32, 0.42, 0.3, 0.3, '#22304a', 0);
    for (let i = 0; i < 12; i++) {
      g.push().t(0.2 + r.f(-0.16, 0.16), 0.014, 0.32 + r.f(-0.1, 0.1));
      disc2(g, r.f(0.006, 0.014), '#d8dcc8', i, 0, 5);
      g.pop();
    }
    list(g, -0.28, 0.01, 0.34, 0.24, 0.18, -0.4, PAP, 5);
  },
  vlacky(g, r, o) {
    const on = !!o.on && !o.broken,
      s = r.f(0, 40),
      Y = 0.7;
    // deska na kozách
    for (const x of [-1.1, 1.1])
      for (const z of [-0.6, 0.6]) {
        nos(g, [x - 0.2, 0, z], [x, Y - 0.06, z], 0.05, 0.04, fosna('#8a6438', x, 1));
        nos(g, [x + 0.2, 0, z], [x, Y - 0.06, z], 0.05, 0.04, fosna('#8a6438', x + 1, 1));
      }
    for (const x of [-1.1, 1.1]) nos(g, [x, Y - 0.05, -0.8], [x, Y - 0.05, 0.8], 0.06, 0.06, fosna('#8a6438', x, 2));
    kv(g, 0, Y - 0.03, 0, 2.86, 0.04, 1.84, fosna('#7a5630', s, 0), { b: 0.008 });
    // krajina: tráva se sněhem, kopec s tunelem, jezírko
    const H = (x: number, z: number) => 0.32 * Math.exp(-(((x - 0.86) / 0.34) ** 2) - ((z + 0.42) / 0.3) ** 2) + 0.012 * nz(x * 6 + s, z * 6);
    patch(
      g,
      34,
      22,
      (u, v) => {
        const x = lp(-1.4, 1.4, u),
          z = lp(-0.89, 0.89, v);
        return [x, Y + 0.018 + H(x, z), z];
      },
      p =>
        mx(
          mx('#5f7348', '#7a7a4a', nz(p[0] * 5 + s, p[2] * 5)),
          '#c9d2d8',
          sst(0.12, 0.24, p[1] - Y) + 0.5 * sst(0.62, 0.8, nz(p[0] * 3, p[2] * 3 + s))
        ),
      { flip: true, flat: true }
    );
    // ovál kolejí
    const O = (t: number): V3 => {
      const a = t * TAU,
        k = (Math.abs(Math.cos(a)) ** 3 + Math.abs(Math.sin(a)) ** 3) ** (-1 / 3);
      return [Math.cos(a) * k * 1.14, Y + 0.045, Math.sin(a) * k * 0.64];
    };
    const N = 56;
    for (let i = 0; i < N; i++) {
      const p = O(i / N),
        q = O((i + 1) / N),
        L = Math.hypot(q[0] - p[0], q[2] - p[2]),
        a = Math.atan2(-(q[2] - p[2]), q[0] - p[0]);
      g.push()
        .t((p[0] + q[0]) / 2, p[1], (p[2] + q[2]) / 2)
        .ry(a);
      kr(g, 0, -0.012, 0, 0.024, 0.012, 0.1, '#4a3422');
      for (const k of [-1, 1]) kr(g, 0, 0, k * 0.032, L * 1.04, 0.012, 0.009, CHR, { e: LESK });
      g.pop();
    }
    // mašinka a tři vagónky
    const t0 = r.f(0.02, 0.2),
      vz: Cl[] = ['#24282a', '#7a2f26', '#3f5f4a', '#a88a4a'];
    for (let i = 0; i < 4; i++) {
      const t = t0 + i * 0.037,
        p = O(t),
        q = O(t + 0.01);
      g.push()
        .t(p[0], p[1] + 0.014, p[2])
        .ry(Math.atan2(-(q[2] - p[2]), q[0] - p[0]) + PI);
      kv(g, 0, 0.012, 0, 0.18, 0.05, 0.07, vz[i], { b: 0.006 });
      for (const x of [-0.055, 0.055]) for (const z of [-0.034, 0.034]) valec(g, [x, 0.014, z - 0.004], [x, 0.014, z + 0.004], 0.017, TMA, 6);
      if (!i) {
        valec(g, [-0.02, 0.085, 0], [0.09, 0.085, 0], 0.03, '#24282a', 8);
        valec(g, [0.06, 0.1, 0], [0.06, 0.15, 0], 0.012, TMA, 6);
        kv(g, -0.06, 0.055, 0, 0.06, 0.08, 0.075, '#7a2f26', { b: 0.004 });
        const [k, e] = zar('#ffe0a0', 1.1);
        g.push()
          .t(0.092, 0.09, 0)
          .ry(PI / 2);
        disc(g, 0.02, on ? k : '#8a8474', { seg: 7, e: on ? e : 0 });
        g.pop();
      } else for (let j = 0; j < 4; j++) ob(g, -0.075 + j * 0.04, 0.034, -0.05 + j * 0.04, 0.052, 0.036, on ? '#ffd48a' : '#8fa0a4', on ? 0.8 : -0.4);
      g.pop();
    }
    // domky s okny, nádraží, stromky, lampičky
    const okn = (x: number, z: number, w: number, h: number, d: number, c: Cl, ry = 0) => {
      g.push()
        .t(x, Y + 0.03 + H(x, z), z)
        .ry(ry);
      kr(g, 0, 0, 0, w, h, d, c);
      for (const k of [-1, 1])
        q4(
          g,
          [-w * 0.56, h, k * d * 0.6],
          [w * 0.56, h, k * d * 0.6],
          [w * 0.56, h + d * 0.4, 0],
          [-w * 0.56, h + d * 0.4, 0],
          k > 0 ? '#7a3a2c' : '#5a2c22',
          undefined,
          undefined,
          undefined,
          0
        );
      const n = Math.max(2, Math.round(w / 0.06));
      for (let i = 0; i < n; i++)
        ob(
          g,
          lp(-w / 2, w / 2, (i + 0.25) / n),
          h * 0.35,
          lp(-w / 2, w / 2, (i + 0.75) / n),
          h * 0.72,
          d / 2 + 0.002,
          on && i % 3 !== 1 ? '#ffc870' : '#2a3236',
          on && i % 3 !== 1 ? 0.9 : -0.4
        );
      g.pop();
    };
    okn(-0.2, 0.36, 0.42, 0.13, 0.14, '#b59a6a');
    okn(-0.72, 0.22, 0.16, 0.1, 0.12, '#a86a4a', 0.4);
    okn(-0.62, -0.12, 0.14, 0.1, 0.12, '#8fa08a', -0.3);
    okn(-0.3, -0.24, 0.18, 0.12, 0.13, '#b8a888', 0.15);
    okn(0.28, -0.06, 0.15, 0.17, 0.13, '#9a8a78', 0.5);
    for (let i = 0; i < 18; i++) {
      const x = r.f(-1.3, 1.3),
        z = r.f(-0.84, 0.84),
        q = Math.abs(Math.abs(x / 1.14) ** 3 + Math.abs(z / 0.64) ** 3 - 1);
      if (q < 0.35 || (z > 0.12 && x > -0.95 && x < 0.1)) continue;
      g.push().t(x, Y + 0.02 + H(x, z), z);
      rot(
        g,
        [
          [0.045, 0.02],
          [0.03, 0.08],
          [0.034, 0.08],
          [0.016, 0.14],
          [0, 0.19]
        ],
        '#3a5a3c',
        { seg: 6, flat: true }
      );
      g.pop();
    }
    for (const [x, z] of [
      [-0.46, 0.5],
      [0.06, 0.5]
    ]) {
      nos(g, [x, Y + 0.02, z], [x, Y + 0.17, z], 0.008, 0.008, TMA);
      const [k, e] = zar('#ffd890', 1.1);
      g.push().t(x, Y + 0.175, z);
      blob(g, 0.014, 0.014, 0.014, on ? k : '#8a8474', { seg: 5, n: 3 });
      if (on) disc(g, 0.022, k, { seg: 6, e });
      g.pop();
    }
    // ovladač
    kv(g, -1.2, Y + 0.02, 0.76, 0.2, 0.08, 0.14, '#2a2c2e', { b: 0.012 });
    kr(g, -1.24, Y + 0.1, 0.76, 0.03, 0.03, 0.03, '#a8382c');
  },
  letadylka(g, r) {
    const cs: Cl[] = ['#8a9aa4', '#7a3a2c', '#5f7348', '#c4b88f', '#4a6a8a'];
    for (let i = 0; i < 5; i++) {
      const x = -0.7 + (i % 3) * 0.7 + r.f(-0.12, 0.12),
        z = i < 3 ? -0.42 + r.f(-0.1, 0.1) : 0.45 + r.f(-0.15, 0.15),
        y = r.f(1.86, 2.16),
        c = cs[(i + r.int(0, 4)) % 5],
        L = r.f(0.6, 0.78),
        dvoj = r.ch(0.35);
      nos(g, [x, y + 0.04, z], [x, 2.62, z], 0.005, 0.005, '#8a8474', { cap: false });
      g.push().t(x, y, z).ry(r.f(0, TAU)).rz(r.f(-0.3, 0.3)).rx(r.f(-0.15, 0.2));
      valec(g, [0, 0, -L / 2], [0, 0, L * 0.3], 0.018, c, 7, { R2: 0.036 });
      valec(g, [0, 0, L * 0.3], [0, 0, L * 0.42], 0.036, dk(c, 0.6), 7, { R2: 0.026 });
      for (const q of dvoj ? [-0.02, 0.1] : [0.012])
        for (const f of [0, 1])
          q4(
            g,
            [-L * 0.62, q + f * 0.008, L * 0.02],
            [L * 0.62, q + f * 0.008, L * 0.02],
            [L * 0.62, q + f * 0.008, L * 0.2],
            [-L * 0.62, q + f * 0.008, L * 0.2],
            f ? c : dk(c, 0.7),
            undefined,
            undefined,
            undefined,
            0
          );
      for (const f of [0, 1]) vodObr(g, L * 0.24, -L * 0.48, -L * 0.36, 0.006 * f, f ? c : dk(c, 0.7), !!f);
      q4(g, [0.004, 0, -L * 0.5], [0.004, 0, -L * 0.36], [0.004, 0.09, -L * 0.42], [0.004, 0.09, -L * 0.52], c);
      q4(g, [-0.004, 0, -L * 0.36], [-0.004, 0, -L * 0.5], [-0.004, 0.09, -L * 0.52], [-0.004, 0.09, -L * 0.42], dk(c, 0.8));
      nos(g, [-0.1, 0, L * 0.43], [0.1, 0.02, L * 0.43], 0.02, 0.006, '#c9a86a');
      if (dvoj) for (const q of [-1, 1]) nos(g, [q * L * 0.4, -0.02, L * 0.1], [q * L * 0.4, 0.1, L * 0.1], 0.008, 0.008, '#c9a86a');
      g.pop();
    }
  },
  sazenice(g, r, o) {
    const on = !!o.on && !o.broken,
      D = fosna('#8a6a44', r.f(0, 9), 0, 0.1);
    // dvě police s truhlíky a kelímky, nad každou zářivka
    for (const x of [-0.9, 0.9]) for (const z of [-0.36, 0.16]) nos(g, [x, 0, z], [x, 1.56, z], 0.045, 0.045, D);
    for (const [y, v] of [
      [0.24, 0.3],
      [0.86, 0.44]
    ]) {
      kv(g, 0, y, -0.1, 1.86, 0.03, 0.58, D, { b: 0.008 });
      for (let i = 0; i < 4; i++) {
        const x = -0.67 + i * 0.45;
        kv(g, x, y + 0.03, -0.1, 0.4, 0.1, 0.44, i % 2 ? '#7a4a32' : '#8f8a78', { b: 0.012, top: '#2a1f16' });
        for (let k = 0; k < 7; k++) {
          const a = x + r.f(-0.15, 0.15),
            b = -0.1 + r.f(-0.16, 0.16),
            h = v * r.f(0.35, 0.95),
            c = dk('#6f9a48', r.f(0.75, 1.2));
          nos(g, [a, y + 0.12, b], [a + r.f(-0.02, 0.02), y + 0.12 + h, b], 0.01, 0.01, c, { cap: false });
          for (let q = 0; q < 4; q++) {
            const t = r.f(0, TAU),
              Y = y + 0.12 + h * (0.45 + 0.18 * q);
            t3(
              g,
              [a, Y, b],
              [a + Math.cos(t) * 0.08, Y + 0.025, b + Math.sin(t) * 0.08],
              [a + Math.cos(t + 0.7) * 0.055, Y + 0.01, b + Math.sin(t + 0.7) * 0.055],
              c,
              dk(c, 1.2)
            );
            t3(
              g,
              [a, Y, b],
              [a + Math.cos(t + 0.7) * 0.055, Y + 0.01, b + Math.sin(t + 0.7) * 0.055],
              [a + Math.cos(t) * 0.08, Y + 0.025, b + Math.sin(t) * 0.08],
              dk(c, 0.7)
            );
          }
          if (v > 0.4 && k % 3 === 0) {
            g.push().t(a + 0.03, y + 0.12 + h * 0.6, b + 0.03);
            blob(g, 0.03, 0.028, 0.03, k % 2 ? '#c9402c' : '#8fa04a', { seg: 6, n: 4 });
            g.pop();
          }
        }
      }
      const [k, e] = zar('#ffb0cc', 1);
      kv(g, 0, y + v + 0.16, -0.1, 1.5, 0.04, 0.12, '#cfc8b8', { b: 0.008 });
      valec(g, [-0.7, y + v + 0.14, -0.08], [0.7, y + v + 0.14, -0.08], 0.02, on ? k : '#9a968a', 6, { e: on ? e : -0.4 });
    }
    // konev
    g.push().t(0.5, 0, 0.32).ry(0.5);
    rot(
      g,
      [
        [0.11, 0],
        [0.1, 0.2],
        [0.07, 0.23]
      ],
      nater('#5f7a6a', 2),
      { seg: 9 }
    );
    nos(g, [0.09, 0.06, 0], [0.28, 0.27, 0], 0.026, 0.026, '#5f7a6a');
    pipe(
      g,
      [
        [-0.09, 0.05, 0],
        [-0.18, 0.16, 0],
        [-0.06, 0.24, 0]
      ],
      0.012,
      '#5f7a6a',
      { seg: 4 }
    );
    g.pop();
  },
  citronik(g, r) {
    const s = r.f(0, 40);
    rot(
      g,
      [
        [0.17, 0],
        [0.24, 0.32],
        [0.26, 0.33],
        [0.255, 0.39],
        [0.2, 0.38]
      ],
      (p, u, v) => dk('#9a5636', 0.75 + 0.4 * nz(u * 9 + s, v * 5)),
      { seg: 11 }
    );
    g.push().t(0, 0.36, 0);
    disc2(g, 0.24, '#2a1f16', s);
    g.pop();
    const T: V3[] = [
      [0, 0.34, 0],
      [0.03, 0.8, 0.02],
      [-0.03, 1.1, 0]
    ];
    pipe(g, crv(T, 5), [0.032, 0.028, 0.022], '#5f5236', { seg: 6 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + s,
        q = r.f(0.18, 0.3),
        y = r.f(1.2, 1.6);
      pipe(
        g,
        [
          [-0.02, 0.95 + 0.03 * i, 0],
          [Math.cos(a) * q, y, Math.sin(a) * q]
        ],
        0.013,
        '#5f5236',
        { seg: 4 }
      );
      for (let k = 0; k < 11; k++) {
        const x = Math.cos(a) * q + r.f(-0.16, 0.16),
          Y = y + r.f(-0.14, 0.18),
          z = Math.sin(a) * q + r.f(-0.16, 0.16),
          b = r.f(0, TAU),
          c = dk('#3f6a38', r.f(0.7, 1.35)),
          L = 0.11,
          A: V3 = [x, Y, z],
          B: V3 = [x + Math.cos(b) * L, Y + r.f(-0.04, 0.05), z + Math.sin(b) * L],
          n: V3 = [-Math.sin(b) * 0.034, 0.012, Math.cos(b) * 0.034],
          M: V3 = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, (A[2] + B[2]) / 2];
        patch(
          g,
          1,
          1,
          (u, v) => (u + v === 0 ? A : u + v === 2 ? B : u ? [M[0] + n[0], M[1] + n[1], M[2] + n[2]] : [M[0] - n[0], M[1] + n[1], M[2] - n[2]]),
          c,
          { both: true, flat: true }
        );
      }
      if (i % 2 === 0) {
        g.push().t(Math.cos(a) * q * 0.9, y - 0.1, Math.sin(a) * q * 0.9);
        blob(g, 0.042, 0.055, 0.042, '#d9b43a', { seg: 7, n: 5 });
        g.pop();
      }
    }
    nos(g, [0.06, 0.36, 0.05], [0.05, 1.24, 0.04], 0.014, 0.014, '#a8865a');
  },
  uly(g, r) {
    const cs: Cl[] = ['#c9a23e', '#5f8a94', '#b8b09a'];
    for (let i = 0; i < 2; i++) {
      const x = -0.48 + i * 0.96,
        c = cs[(i + r.int(0, 2)) % 3];
      g.push().t(x, 0, -0.1).ry(r.f(-0.05, 0.05));
      nohy(g, 0, 0, 0.6, 0.5, 0.2, '#6b4a2c', 0.05);
      kv(g, 0, 0.18, 0, 0.7, 0.04, 0.62, '#7a5a38', { plain: true });
      for (let k = 0; k < 3; k++) kv(g, 0, 0.22 + k * 0.27, 0, 0.62, 0.26, 0.52, nater(k === 1 ? dk(c, 0.92) : c, x + k, 0.2), { b: 0.012 });
      kv(g, 0, 1.03, 0, 0.7, 0.05, 0.6, '#7d7a72', { b: 0.012 });
      if (i) kv(g, 0.1, 1.08, 0.05, 0.22, 0.11, 0.16, '#8a5038', { b: 0.012, ry: 0.4 });
      ob(g, -0.14, 0.25, 0.14, 0.285, 0.264, '#14110e');
      kr(g, 0, 0.225, 0.3, 0.34, 0.02, 0.08, '#7a5a38');
      // pár včel, které se probraly
      for (let k = 0; k < 6; k++) {
        g.push().t(r.f(-0.16, 0.16), 0.25 + r.f(0, 0.25), 0.272);
        kr(g, 0, 0, 0, 0.02, 0.014, 0.014, k % 2 ? '#c9902a' : '#2a1c10');
        g.pop();
      }
      g.pop();
    }
    for (let i = 0; i < 4; i++) sklenice(g, -0.62 + i * 0.13, 1.08, -0.16 + 0.05 * (i % 2), 0.15, '#c98a2a', '#b9a24a');
    // rámek opřený o úl
    g.push().t(0, 0.02, 0.34).rx(-0.2);
    for (const y of [0, 0.23]) kr(g, 0, y, 0, 0.4, 0.025, 0.025, '#a8804a');
    for (const x of [-0.19, 0.19]) kr(g, x, 0, 0, 0.022, 0.25, 0.025, '#a8804a');
    tiles(
      g,
      12,
      8,
      (u, v) => [lp(-0.18, 0.18, u), lp(0.025, 0.23, v), 0.002],
      (i, k) => ((i + k) & 1 ? '#b8862e' : '#8f6420')
    );
    g.pop();
  },
  loutky(g, r, o) {
    const on = !!o.on && !o.broken,
      c = r.pick(['#7a2430', '#2f4a5e', '#5a3f62'] as Cl[]);
    // skříň divadla: spodek, portál, opona, malovaná krajina
    kv(g, 0, 0, -0.1, 1.76, 0.86, 0.62, fosna('#5a3a24', 3, 0, 0.3), { b: 0.014 });
    for (let i = 0; i < 5; i++) ob(g, -0.8 + i * 0.33, 0.1, -0.52 + i * 0.33, 0.76, 0.214, i % 2 ? '#8a6a34' : '#6a2f28');
    kv(g, 0, 0.86, -0.02, 1.84, 0.04, 0.84, '#6b4426', { b: 0.01 });
    for (const x of [-0.86, 0.86]) kv(g, x, 0.9, 0.18, 0.11, 0.98, 0.1, '#8a6a34', { b: 0.012 });
    const L: V2[] = [[-0.92, 1.72]];
    for (let i = 0; i <= 10; i++) L.push([lp(-0.8, 0.8, i / 10), 1.66 + 0.1 * Math.sin((i / 10) * PI) - 0.06 * ((i + 1) & 1)]);
    L.push([0.92, 1.72], [0.92, 1.94], [0.5, 2.02], [0, 2.1], [-0.5, 2.02], [-0.92, 1.94]);
    g.push().t(0, 0, 0.25);
    ext(g, L, 0.05, '#8a6a34', '#5a4426');
    g.pop();
    ob(g, -0.82, 0.9, 0.82, 1.9, -0.38, on ? '#3a5a78' : '#263a4c');
    ob(g, -0.82, 0.9, 0.82, 1.2, -0.375, on ? '#4a5a3a' : '#2f3a28');
    g.push().t(0.44, 1.66, -0.37);
    disc(g, 0.09, on ? '#e8d8a0' : '#8a8468', { seg: 10, e: on ? 0.4 : 0 });
    g.pop();
    for (const m of [-1, 1])
      patch(
        g,
        6,
        5,
        (u, v) => [m * lp(0.8, lp(0.42, 0.62, Math.abs(v - 0.35) * 1.4), m > 0 ? 1 - u : u), lp(0.92, 1.76, v), 0.17 + 0.035 * Math.sin(u * 16)],
        (p, u, v) => dk(c, 0.65 + 0.5 * (0.5 + 0.5 * Math.sin(u * 16))),
        { both: true }
      );
    // loutky na nitích: král, čertík, holka; jedna spadla
    const lout = (x: number, y: number, k: Cl, h: Cl, a: number, cep: number) => {
      g.push().t(x, y, 0);
      rot(
        g,
        [
          [0.075, 0],
          [0.05, 0.13],
          [0.022, 0.2]
        ],
        k,
        { seg: 7 }
      );
      for (const m of [-1, 1]) {
        nos(g, [m * 0.04, 0.16, 0], [m * 0.12, 0.08 + a * m * 0.06, 0.03], 0.026, 0.026, k);
        nos(g, [m * 0.03, 0.02, 0], [m * 0.04, -0.12, 0.01], 0.024, 0.024, '#3a2a20');
        nos(g, [m * 0.12, 0.08 + a * m * 0.06, 0.03], [m * 0.07, 0.82, 0], 0.004, 0.004, '#b9b4a0', { cap: false });
      }
      g.t(0, 0.255, 0);
      blob(g, 0.052, 0.06, 0.05, h, { seg: 8, n: 5 });
      kr(g, 0, -0.005, 0.05, 0.014, 0.02, 0.03, dk(h, 0.85));
      if (cep === 1)
        rot(
          g,
          [
            [0.05, 0.04],
            [0.06, 0.1],
            [0.04, 0.05]
          ],
          MOS,
          { seg: 6, flat: true }
        );
      if (cep === 2) for (const m of [-1, 1]) nos(g, [m * 0.03, 0.04, 0], [m * 0.05, 0.1, 0], 0.014, 0.014, '#2a1a14');
      if (cep === 3) {
        g.t(0, 0.02, -0.012);
        blob(g, 0.06, 0.056, 0.052, '#a8702e', { seg: 7, n: 4 });
      }
      g.pop();
    };
    lout(-0.3, 1.06, '#7a2f5a', '#d9b08a', 1, 1);
    lout(0.04, 1.02, '#2f2a28', '#a83a2c', -1, 2);
    lout(0.34, 1.05, '#3f7a6a', '#e0bc98', 0.5, 3);
    if (on)
      for (let i = 0; i < 7; i++) {
        const [k, e] = zar('#ffc870', 0.95);
        g.push().t(-0.6 + i * 0.2, 0.93, 0.3);
        blob(g, 0.022, 0.022, 0.022, k, { seg: 6, n: 3 });
        disc(g, 0.03, k, { seg: 6, e });
        g.pop();
      }
  },
  lyze_kout(g, r) {
    const cs: Cl[] = ['#a83a2c', '#3f6a8a', '#c9a23e', '#5f7a4a'];
    for (let i = 0; i < 4; i++) {
      const x = -0.34 + i * 0.115,
        c = cs[(i >> 1) + r.int(0, 1)],
        a = r.f(-0.03, 0.03);
      pipe(
        g,
        [
          [x, 0.02, -0.14],
          [x + a, 1.2, -0.34],
          [x + a, 1.9, -0.4],
          [x + a, 2.08, -0.32]
        ],
        0.03,
        c,
        { seg: 4 }
      );
      kr(g, x + a * 0.6, 0.86, -0.25, 0.08, 0.05, 0.09, TMA);
    }
    for (const x of [0.12, 0.2]) {
      nos(g, [x, 0.02, -0.1], [x + 0.04, 1.36, -0.38], 0.016, 0.016, '#c9b48a');
      g.push()
        .t(x + 0.003, 0.14, -0.125)
        .rx(PI / 2);
      obruc(g, 0, 0.06, 0.008, TMA, { n: 8, seg: 3 });
      g.pop();
    }
    // cepín a lano
    nos(g, [0.34, 0.02, -0.12], [0.36, 0.96, -0.34], 0.03, 0.03, '#8a6238');
    pipe(
      g,
      [
        [0.24, 0.9, -0.33],
        [0.36, 0.98, -0.34],
        [0.47, 0.92, -0.33]
      ],
      [0.008, 0.024, 0.014],
      CHR,
      { seg: 4, e: LESK }
    );
    g.push().t(0.1, 0.02, 0.2);
    for (let k = 0; k < 5; k++) obruc(g, 0.02 + k * 0.035, 0.18 - 0.012 * k, 0.021, k % 2 ? '#a8402c' : '#b8532f', { n: 14, seg: 5 });
    g.pop();
    boty(g, -0.25, 0, 0.26, 0.12, '#4a3020', 0.2, 1);
    kv(g, 0.34, 0, 0.12, 0.26, 0.4, 0.2, '#5f6a44', { b: 0.05, ry: -0.3 });
    kr(g, 0.36, 0.28, 0.22, 0.14, 0.1, 0.05, '#4a5436', { ry: -0.3 });
  },
  motor_noviny(g, r) {
    // rám bez kol na dřevěném špalku, kolem noviny s díly
    for (let i = 0; i < 6; i++)
      list(g, r.f(-0.78, 0.78), 0.006 + i * 0.001, r.f(-0.32, 0.34), 0.5, 0.36, r.f(-0.4, 0.4), dk('#b5aa8c', r.f(0.85, 1.05)), 5);
    kv(g, -0.05, 0.01, -0.08, 0.34, 0.2, 0.3, '#7a5630', { b: 0.012 });
    const c = r.pick(['#24282a', '#6a2f26', '#2f4a3f'] as Cl[]),
      R = '#2a2c2e';
    kv(g, -0.05, 0.22, -0.08, 0.3, 0.24, 0.2, nater('#8f8e88', 4), { b: 0.02 });
    for (const m of [-1, 1]) {
      g.push().t(-0.05 + m * 0.02, 0.36, -0.08 + m * 0.13);
      for (let k = 0; k < 4; k++) kr(g, 0, -0.08 + k * 0.045, m * 0.03, 0.17, 0.02, 0.13, k % 2 ? '#7a7974' : '#a3a29a');
      g.pop();
    }
    pipe(
      g,
      crv(
        [
          [0.62, 0.62, -0.08],
          [0.42, 0.3, -0.08],
          [0, 0.2, -0.08],
          [-0.42, 0.24, -0.08],
          [-0.5, 0.5, -0.08],
          [0.36, 0.66, -0.08],
          [0.62, 0.62, -0.08]
        ],
        20
      ),
      0.024,
      R,
      { seg: 5 }
    );
    g.push().t(0.14, 0.62, -0.08).rz(0.08);
    polstar(g, 0, 0, 0, 0.5, 0.2, 0.26, c, { r: 0.08, e: -0.35 });
    g.pop();
    polstar(g, -0.36, 0.6, -0.08, 0.34, 0.09, 0.24, '#1d1a18', { r: 0.03 });
    nos(g, [0.6, 0.66, -0.08], [0.76, 0.24, -0.08], 0.05, 0.12, CHR, { e: LESK });
    nos(g, [0.52, 0.78, -0.36], [0.52, 0.78, 0.2], 0.024, 0.024, CHR, { e: LESK });
    // kolo opřené, blatník, šrouby
    g.push().t(-0.72, 0.29, 0.2).ry(0.5).rx(-0.28);
    kolo(g, 0.27, 0.055, '#1c1a19', { lou: 12, seg: 18 });
    g.pop();
    g.push()
      .t(0.5, 0.05, 0.28)
      .rx(-PI / 2 + 0.05);
    kolo(g, 0.24, 0.055, '#1c1a19', { lou: 12, seg: 16 });
    g.pop();
    for (let i = 0; i < 10; i++)
      kr(g, r.f(-0.4, 0.2), 0.014, r.f(0.18, 0.4), r.f(0.02, 0.05), 0.02, r.f(0.02, 0.04), i % 3 ? CHR : MOS, { ry: r() * 3 });
    nos(g, [-0.2, 0.02, 0.36], [0.02, 0.02, 0.3], 0.03, 0.014, CHR, { e: LESK });
  },
  skrabadlo(g, r) {
    // strom z prken a provazu, dole tři misky, nahoře spící kočka
    const K: Cl = r.pick(['#8a5a34', '#4a4a4c', '#b5a88c']);
    kv(g, 0, 0, -0.1, 0.66, 0.06, 0.56, '#7a5a3a', { b: 0.012 });
    valec(g, [-0.14, 0.05, -0.14], [-0.14, 0.92, -0.14], 0.06, (p: V3) => dk('#b59a6a', 0.72 + 0.4 * (Math.floor(p[1] * 40) & 1)), 8);
    valec(g, [0.2, 0.05, -0.18], [0.2, 0.52, -0.18], 0.05, (p: V3) => dk('#b59a6a', 0.72 + 0.4 * (Math.floor(p[1] * 40) & 1)), 8);
    kv(g, 0.18, 0.52, -0.14, 0.4, 0.04, 0.36, '#6a4a5a', { b: 0.012 });
    kv(g, -0.12, 0.92, -0.14, 0.52, 0.05, 0.42, '#6a4a5a', { b: 0.012 });
    // kočka stočená do klubíčka
    g.push().t(-0.12, 0.97, -0.12);
    g.push().s(1, 0.62, 0.85);
    blob(g, 0.17, 0.17, 0.17, (p: V3) => dk(K, 0.8 + 0.4 * nz(p[0] * 14, p[1] * 14, p[2] * 14)), { seg: 10, n: 6 });
    g.pop();
    g.push().t(0.11, 0.1, 0.09);
    blob(g, 0.062, 0.055, 0.058, K, { seg: 8, n: 5 });
    for (const m of [-1, 1]) t3(g, [m * 0.045, 0.03, 0], [m * 0.012, 0.045, 0.012], [m * 0.036, 0.095, 0], dk(K, 0.85));
    for (const m of [-1, 1]) t3(g, [m * 0.012, 0.045, 0.012], [m * 0.045, 0.03, 0], [m * 0.036, 0.095, 0], dk(K, 0.7));
    g.pop();
    pipe(
      g,
      crv(
        [
          [-0.14, 0.05, 0.03],
          [-0.08, 0.05, 0.14],
          [0.04, 0.05, 0.16]
        ],
        6
      ),
      0.022,
      K,
      { seg: 5, cap: true }
    );
    g.pop();
    for (const [x, z, c, q] of [
      [-0.28, 0.32, '#8f9aa0', '#7a4a2a'],
      [0, 0.36, '#a85a3a', '#5f7078'],
      [0.27, 0.3, '#c4bca4', null]
    ] as [number, number, Cl, Cl | null][]) {
      g.push().t(x, 0, z);
      rot(
        g,
        [
          [0.09, 0],
          [0.075, 0.05],
          [0.06, 0.045],
          [0.05, 0.02],
          [0, 0.02]
        ],
        c,
        { seg: 9, both: true }
      );
      if (q) {
        g.t(0, 0.035, 0);
        disc2(g, 0.062, q, 2, -0.3, 8);
      }
      g.pop();
    }
    g.push().t(0.36, 0.045, 0.1);
    blob(g, 0.045, 0.045, 0.045, '#a8402c', { seg: 7, n: 5 });
    g.pop();
  },
  violoncello(g, r) {
    const c = r.pick(['#8a4a24', '#7a3a20', '#9a5c2c'] as Cl[]);
    g.push().t(-0.12, 0.08, -0.14).rx(-0.16).rz(0.06);
    const T: V2[] = [];
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * TAU,
        y = Math.sin(a),
        w = 0.2 * (1 + 0.16 * (y < 0 ? 1 : 0)) * (1 - 0.34 * Math.exp(-((y * 2.6) ** 2)));
      T.push([Math.cos(a) * w * (Math.abs(Math.cos(a)) ** -0.25 || 1) * 0.92, 0.4 + y * 0.38]);
    }
    ext(g, T, 0.13, (p: V3) => mx(c, '#4a2412', 0.5 * sst(0.1, 0.24, Math.hypot(p[0], (p[1] - 0.4) * 0.5))), dk(c, 0.7), { e: LESK, back: true });
    nos(g, [0, 0.62, 0.015], [0, 1.22, 0.03], 0.045, 0.03, '#1d1613');
    nos(g, [0, 1.2, 0.01], [0, 1.38, -0.03], 0.05, 0.05, dk(c, 0.8));
    g.push()
      .t(0, 1.4, -0.03)
      .ry(PI / 2);
    disc(g, 0.04, dk(c, 0.9), { seg: 8 });
    g.pop();
    kr(g, 0, 0.36, 0.03, 0.09, 0.05, 0.015, '#c9b48a');
    kr(g, 0, 0.1, 0.02, 0.05, 0.16, 0.02, '#1d1613');
    for (let i = 0; i < 4; i++) nos(g, [-0.015 + i * 0.01, 0.2, 0.034], [-0.012 + i * 0.008, 1.24, 0.048], 0.003, 0.003, '#d0ccc0', { cap: false });
    for (const m of [-1, 1]) nos(g, [m * 0.075, 0.3, 0.006], [m * 0.07, 0.46, 0.006], 0.012, 0.004, '#14100c');
    nos(g, [0, 0.02, 0], [0, -0.09, 0.02], 0.014, 0.014, CHR);
    g.pop();
    nos(g, [0.06, 0.02, 0.06], [-0.02, 0.74, -0.22], 0.012, 0.012, '#5a3a20');
    // stojánek s notami
    for (let i = 0; i < 3; i++)
      nos(g, [0.26, 0.2, 0.14], [0.26 + Math.cos(i * 2.1) * 0.18, 0.012, 0.14 + Math.sin(i * 2.1) * 0.18], 0.016, 0.016, '#2a2826');
    valec(g, [0.26, 0.18, 0.14], [0.26, 1, 0.14], 0.013, '#2a2826', 6);
    g.push().t(0.26, 0.96, 0.14).ry(0.35).rx(-0.42);
    kr(g, 0, 0, -0.012, 0.44, 0.02, 0.05, '#2a2826');
    for (const m of [-1, 1]) {
      ob(g, m > 0 ? 0.005 : -0.2, 0.02, m > 0 ? 0.2 : -0.005, 0.3, 0.004, '#cfc8b0');
      for (let i = 0; i < 4; i++) {
        const y = 0.06 + i * 0.058;
        for (let k = 0; k < 2; k++) ob(g, (m > 0 ? 0.02 : -0.185) + 0, y + k * 0.018, m > 0 ? 0.185 : -0.02, y + k * 0.018 + 0.004, 0.006, '#7a7362');
        for (let k = 0; k < 5; k++)
          ob(
            g,
            (m > 0 ? 0.03 : -0.175) + k * 0.032,
            y + r.f(0, 0.02),
            (m > 0 ? 0.03 : -0.175) + k * 0.032 + 0.012,
            y + 0.022 + r.f(0, 0.01),
            0.007,
            '#1c1814'
          );
      }
    }
    g.pop();
  },
  gramofon(g, r, o) {
    const on = !!o.on && !o.broken,
      D = fosna('#6b4426', r.f(0, 9), 0, 0.35);
    // skříňka s deskami, na ní gramofon s troubou
    kv(g, 0, 0.06, -0.12, 0.8, 0.54, 0.56, D, { b: 0.014 });
    ob(g, -0.36, 0.1, 0.36, 0.56, 0.162, '#1c1410');
    let x = -0.33;
    while (x < 0.3) {
      const w = r.f(0.012, 0.022),
        h = r.f(0.36, 0.42);
      ob(g, x, 0.12, x + w, 0.12 + h, 0.168, r.pick(['#a83a2c', '#3f6478', '#c9a24a', '#5f7a4a', '#cfc6ae', '#2a2826', '#7a4a6a'] as Cl[]));
      x += w + 0.004;
    }
    kv(g, -0.04, 0.6, -0.14, 0.44, 0.13, 0.42, fosna('#5a3420', 2, 0, 0.4), { b: 0.014 });
    g.push()
      .t(-0.04, 0.742, -0.14)
      .rx(-PI / 2);
    disc(g, 0.18, '#14110f', { seg: 18, e: -0.5 });
    g.t(0, 0, 0.004);
    disc(g, 0.055, '#a8402c', { seg: 10 });
    g.pop();
    if (on) {
      const [k, e] = zar('#ffb860', 0.8);
      kr(g, 0.1, 0.65, 0.074, 0.03, 0.03, 0.01, k, { e });
    }
    pipe(
      g,
      crv(
        [
          [0.16, 0.74, -0.3],
          [0.19, 0.92, -0.32],
          [0.1, 1.02, -0.26]
        ],
        7
      ),
      [0.02, 0.022, 0.024, 0.026, 0.028, 0.032, 0.036, 0.04],
      MOS,
      { seg: 7, e: LESK }
    );
    nos(g, [0.16, 0.77, -0.3], [0.02, 0.76, -0.1], 0.016, 0.016, CHR);
    g.push().t(0.1, 1.02, -0.26).ry(-0.35).rx(0.55);
    patch(
      g,
      16,
      5,
      (u, v) => {
        const a = -u * TAU,
          q = 0.04 + 0.23 * v ** 2.2 * (1 + 0.07 * Math.cos(a * 8) * v);
        return [Math.cos(a) * q, Math.sin(a) * q, 0.34 * v];
      },
      (p, u, v) => mx('#c49a44', '#6a4a1c', 0.6 * (1 - v)),
      { both: true, wrap: true, e: LESK }
    );
    g.pop();
    // jedna deska vytažená z obalu, opřená
    g.push().t(-0.3, 0.02, 0.28).rx(-0.3).ry(0.2);
    kv(g, 0, 0, 0, 0.3, 0.3, 0.012, '#3f6478', { plain: true });
    g.t(0.1, 0.18, 0.012);
    disc(g, 0.13, '#14110f', { seg: 14, e: -0.4 });
    g.pop();
  },
  kostra(g, r) {
    const K = (p: V3) => dk('#cfc4a4', 0.8 + 0.35 * nz(p[0] * 20, p[1] * 20, p[2] * 20)),
      n = (a: V3, b: V3, t: number) => valec(g, a, b, t, K, 5);
    kv(g, 0, 0, 0, 0.4, 0.05, 0.4, '#2a2826', { b: 0.012 });
    valec(g, [0, 0.04, -0.09], [0, 1.72, -0.09], 0.014, '#2a2826', 6);
    // lebka
    g.push().t(0, 1.66, 0);
    blob(g, 0.075, 0.09, 0.09, K, { seg: 9, n: 6 });
    for (const m of [-1, 1]) {
      g.push().t(m * 0.03, -0.005, 0.082);
      disc(g, 0.02, '#14100c', { seg: 7 });
      g.pop();
    }
    t3(g, [-0.01, -0.04, 0.09], [0.01, -0.04, 0.09], [0, -0.018, 0.09], '#14100c');
    kr(g, 0, -0.095, 0.045, 0.08, 0.035, 0.06, '#bfb494');
    for (let i = 0; i < 6; i++) kr(g, -0.025 + i * 0.01, -0.066, 0.077, 0.007, 0.016, 0.004, '#e0d8bc');
    g.pop();
    // páteř, žebra, pánev
    for (let i = 0; i < 13; i++) kr(g, 0, 0.96 + i * 0.05, -0.03, 0.04, 0.036, 0.04, i & 1 ? '#c4b996' : '#cfc4a4');
    for (let i = 0; i < 6; i++) {
      const y = 1.24 + i * 0.045,
        w = 0.1 + 0.035 * Math.sin(((i + 1) / 7) * PI);
      for (const m of [-1, 1])
        pipe(
          g,
          [
            [0, y + 0.02, -0.04],
            [m * w, y, -0.03],
            [m * w * 1.02, y - 0.025, 0.045],
            [m * 0.02, y - 0.02, 0.085]
          ],
          0.009,
          K,
          { seg: 3 }
        );
    }
    kr(g, 0, 1.24, 0.083, 0.03, 0.24, 0.012, '#cfc4a4');
    for (const m of [-1, 1]) {
      n([0, 1.5, 0.02], [m * 0.17, 1.49, -0.02], 0.012);
      n([m * 0.18, 1.48, -0.02], [m * 0.21, 1.2, 0], 0.014);
      n([m * 0.21, 1.2, 0], [m * 0.2, 0.94, 0.06], 0.012);
      for (let i = 0; i < 4; i++) nos(g, [m * (0.19 + i * 0.009), 0.93, 0.06], [m * (0.185 + i * 0.014), 0.83, 0.08], 0.008, 0.008, '#cfc4a4');
      pipe(
        g,
        [
          [0, 0.96, -0.03],
          [m * 0.1, 0.98, -0.02],
          [m * 0.08, 0.88, 0.02],
          [m * 0.02, 0.85, 0.02]
        ],
        0.024,
        K,
        { seg: 5 }
      );
      n([m * 0.09, 0.9, 0], [m * 0.09, 0.5, 0.01], 0.017);
      n([m * 0.09, 0.49, 0.01], [m * 0.09, 0.12, -0.01], 0.015);
      kr(g, m * 0.09, 0.06, 0.04, 0.05, 0.03, 0.16, '#cfc4a4');
    }
    // někdo jí dal klobouk a šálu
    if (r.ch(0.6)) {
      g.push().t(0, 1.71, 0).rz(0.12);
      rot(
        g,
        [
          [0.15, 0],
          [0.086, 0.012],
          [0.08, 0.1],
          [0, 0.12]
        ],
        '#3a3430',
        { seg: 12, both: true }
      );
      g.pop();
    }
    if (r.ch(0.6)) {
      obruc(g, 1.53, 0.07, 0.026, '#a83a2c', { n: 10, seg: 5 });
      nos(g, [0.05, 1.52, 0.06], [0.07, 1.22, 0.11], 0.07, 0.02, '#a83a2c');
    }
  },
  tabule_doma(g, r) {
    const D = fosna('#8a6438', 2, 1, 0.2);
    for (const m of [-1, 1]) {
      nos(g, [m * 0.4, 0, 0.12], [m * 0.36, 1.66, -0.22], 0.045, 0.035, D);
      nos(g, [m * 0.36, 0, -0.42], [m * 0.36, 1.5, -0.2], 0.035, 0.03, D);
    }
    g.push().t(0, 0.72, -0.05).rx(-0.2);
    kv(g, 0, 0, -0.012, 0.86, 0.8, 0.03, D, { b: 0.01 });
    ob(g, -0.38, 0.05, 0.38, 0.75, 0.02, '#22382f');
    // násobilka a nedopsaná věta: jen křídové čárky
    for (let i = 0; i < 5; i++) {
      let x = -0.33;
      const y = 0.64 - i * 0.125,
        kon = i === 4 ? -0.05 : 0.3;
      while (x < kon) {
        const w = r.f(0.02, 0.07);
        ob(g, x, y, x + w, y + r.f(0.012, 0.035), 0.023, '#b9c0b4');
        x += w + 0.02;
      }
    }
    kr(g, 0, 0.02, 0.035, 0.76, 0.014, 0.05, '#8a6438');
    for (const x of [-0.2, 0.05, 0.16]) kr(g, x, 0.034, 0.04, 0.05, 0.014, 0.014, '#d8d4c4');
    g.pop();
    // sešity k opravení na zemi
    let y = 0;
    for (let i = 0; i < 9; i++) {
      kv(g, 0.2 + r.f(-0.02, 0.02), y, 0.32, 0.2, 0.018, 0.26, i % 3 ? '#5f8074' : '#7a92a0', { plain: true, ry: r.f(-0.15, 0.15) });
      y += 0.019;
    }
    list(g, -0.2, 0.01, 0.34, 0.2, 0.26, 0.3, PAP, 6);
    ob(g, -0.2, 0.012, -0.14, 0.014, 0.3, '#a83a2c');
  },
  knihy_hromada(g, r) {
    for (const [x, z, n] of [
      [-0.24, -0.22, 15],
      [0.16, -0.24, 11],
      [0.32, 0.12, 7],
      [-0.12, 0.18, 9],
      [-0.36, 0.2, 4],
      [0.1, 0.36, 3]
    ]) {
      let y = 0,
        a = r.f(-0.4, 0.4);
      const m = n + r.int(-2, 2);
      for (let i = 0; i < m; i++) {
        const w = r.f(0.2, 0.27),
          d = r.f(0.15, 0.19),
          h = r.f(0.028, 0.065),
          c = dk(r.pick(HRBETY), r.f(0.85, 1.2));
        a += r.f(-0.22, 0.22);
        g.push()
          .t(x + r.f(-0.015, 0.015), y, z + r.f(-0.015, 0.015))
          .ry(a);
        kr(g, 0, 0, 0, w, h, d, c);
        kr(g, 0, 0.005, 0.004, w - 0.008, h - 0.01, d, '#c4b896');
        if (i === m - 1) vod(g, -w * 0.3, -d * 0.2, w * 0.3, -d * 0.05, h + 0.002, '#c2a052');
        g.pop();
        y += h;
      }
    }
    // jedna otevřená navrchu nejnižšího sloupku
    g.push().t(0.1, 0.17, 0.36).ry(0.3);
    for (const m of [-1, 1])
      patch(
        g,
        4,
        1,
        (u, v) => [m * (m > 0 ? u : 1 - u) * 0.15, 0.012 + 0.025 * Math.sin((m > 0 ? u : 1 - u) * PI), lp(-0.1, 0.1, v)],
        (p, u, v) => dk('#cfc6a8', 0.85 + 0.2 * v),
        { flip: true }
      );
    g.pop();
  },
  psaci_stroj(g, r, o) {
    const on = !!o.on && !o.broken,
      Y = stolek(g, 1.8, 0.78, 0.74, '#5a3a22', r.f(0, 9), -0.08);
    kv(g, 0.62, 0.05, -0.08, 0.46, Y - 0.12, 0.62, fosna('#5f3c24', 4, 0, 0.3), { b: 0.012 });
    for (let i = 0; i < 3; i++) kr(g, 0.62, 0.17 + i * 0.19, 0.235, 0.12, 0.02, 0.02, MOS);
    // stroj: tělo do schodu, klávesy, válec s papírem
    g.push().t(-0.05, Y, 0.0).ry(-0.08);
    kv(g, 0, 0, -0.04, 0.42, 0.09, 0.36, '#1f2322', { b: 0.02, e: -0.4 });
    kv(g, 0, 0.09, -0.12, 0.38, 0.09, 0.18, '#1f2322', { b: 0.02, e: -0.4 });
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 10; i++) {
        g.push()
          .t(-0.15 + i * 0.033 + (k & 1) * 0.012, 0.093 - k * 0.014, 0.01 + k * 0.036)
          .rx(-PI / 2);
        disc(g, 0.012, '#c9c0a4', { seg: 5 });
        g.pop();
      }
    valec(g, [-0.25, 0.205, -0.15], [0.25, 0.205, -0.15], 0.032, '#14110f', 9);
    for (const m of [-1, 1]) valec(g, [m * 0.25, 0.205, -0.15], [m * 0.285, 0.205, -0.15], 0.026, '#3a3632', 7);
    patch(g, 2, 5, (u, v) => [lp(-0.12, 0.12, u), 0.215 + 0.24 * v, -0.125 - 0.05 * v - 0.05 * v * v], '#d0c8b0', { both: true });
    for (let i = 0; i < 5; i++)
      ob(g, -0.095, 0.27 + i * 0.034, 0.095 - 0.03 * (i % 3) - (i ? 0 : 0.1), 0.277 + i * 0.034, -0.132 - 0.012 * i, '#5a5448');
    g.pop();
    // stohy listů, popelník, koule zmačkaného papíru všude
    for (const [x, z, n] of [
      [-0.58, -0.1, 10],
      [0.5, 0.05, 5]
    ])
      for (let i = 0; i < n; i++)
        list(g, x + r.f(-0.01, 0.01), Y + 0.004 + i * 0.007, z, 0.22, 0.3, r.f(-0.1, 0.1), dk('#cfc6ae', r.f(0.9, 1.05)), i === n - 1 ? 7 : 0);
    hrnek(g, -0.36, Y, 0.14, 0.045, 0.085, '#7a8a8a');
    lampicka(g, 0.36, Y, -0.32, on, '#6a2f28', -0.4);
    for (let i = 0; i < 9; i++) {
      g.push().t(r.f(-0.9, 0.9), 0.035, r.f(0.18, 0.47));
      blob(g, 0.045, 0.04, 0.045, dk('#c9c1aa', r.f(0.85, 1.05)), { seg: 6, n: 4, amp: 0.7, s: i * 3 });
      g.pop();
    }
    for (let i = 0; i < 5; i++) list(g, r.f(-0.8, 0.8), 0.007 + i * 0.001, r.f(0.22, 0.4), 0.21, 0.29, r.f(0, 3), '#c4bca4', 6);
  },
  cinky(g, r) {
    // stojan s velkou činkou, dole kettlebelly, na lavici ručník
    for (const x of [-0.62, 0.62]) {
      nos(g, [x, 0, -0.3], [x, 1.12, -0.3], 0.07, 0.07, nater('#4a5a68', x));
      nos(g, [x, 0.02, -0.46], [x, 0.02, 0.1], 0.07, 0.05, nater('#4a5a68', x + 1));
      nos(g, [x, 1.08, -0.3], [x, 1.14, -0.19], 0.05, 0.03, '#4a5a68');
    }
    valec(g, [-0.98, 1.16, -0.22], [0.98, 1.16, -0.22], 0.017, CHR, 7, { e: LESK });
    for (const m of [-1, 1])
      for (const [x, R] of [
        [0.76, 0.22],
        [0.83, 0.2],
        [0.89, 0.13]
      ])
        valec(g, [m * (x - 0.024), 1.16, -0.22], [m * (x + 0.024), 1.16, -0.22], R, nater('#24282a', x * 9), 14);
    kv(g, 0, 0.34, 0.02, 0.34, 0.08, 0.86, '#5a2f26', { b: 0.025, e: -0.2 });
    for (const z of [-0.3, 0.32]) nos(g, [0, 0, z], [0, 0.34, z], 0.26, 0.05, '#4a5a68', { up: [0, 0, 1] });
    patch(
      g,
      5,
      6,
      (u, v) => [lp(-0.19, 0.19, u) + 0.01 * nz(v * 7, u), 0.435 + 0.012 * nz(u * 5, v * 9), lp(-0.02, 0.4, v)],
      (p, u, v) => (Math.round(v * 9) % 4 === 0 ? C('#a8483a') : dk('#c9c1ac', 0.8 + 0.3 * nz(u * 5, v * 6))),
      { flip: true }
    );
    for (const [x, z, R] of [
      [-0.62, 0.3, 0.11],
      [-0.36, 0.36, 0.085],
      [0.5, 0.32, 0.12]
    ]) {
      g.push().t(x, R * 0.95, z);
      blob(g, R, R * 0.95, R, nater('#2a2c2e', x * 5), { seg: 10, n: 6 });
      pipe(
        g,
        [
          [-R * 0.62, R * 0.6, 0],
          [-R * 0.6, R * 1.45, 0],
          [R * 0.6, R * 1.45, 0],
          [R * 0.62, R * 0.6, 0]
        ],
        R * 0.16,
        '#2a2c2e',
        { seg: 5 }
      );
      g.pop();
    }
  },
  sedacka_auto(g, r) {
    const c = r.pick(['#5a3a2c', '#3a4a5a', '#6a5a3c'] as Cl[]);
    // zadní lavice z auta na dvou paletách
    for (const z of [-0.26, 0.16]) kv(g, 0, 0, z, 1.8, 0.12, 0.14, '#8a6a42', { plain: true });
    for (let i = 0; i < 6; i++) kv(g, -0.75 + i * 0.3, 0.12, -0.05, 0.2, 0.025, 0.74, '#7a5c38', { plain: true });
    for (let i = 0; i < 9; i++) {
      const x = -0.78 + i * 0.195;
      polstar(g, x, 0.145, 0.03, 0.2, 0.2, 0.6, dk(c, i % 2 ? 0.92 : 1.05), { r: 0.05, e: -0.3 });
      g.push().t(x, 0.3, -0.27).rx(-0.22);
      polstar(g, 0, 0, 0, 0.2, 0.56, 0.17, dk(c, i % 2 ? 0.9 : 1.03), { r: 0.06, e: -0.3 });
      g.pop();
    }
    // plechovka na opěradle, časopis, volant na zemi
    kr(g, 0.7, 0.86, -0.36, 0.07, 0.1, 0.07, '#a8402c');
    list(g, -0.4, 0.36, 0.08, 0.24, 0.3, 0.4, '#8fa8a0', 2);
    g.push()
      .t(0.52, 0.03, 0.42)
      .rx(-PI / 2 + 0.1);
    kolo(g, 0.19, 0.022, '#1c1a19', { lou: 3, seg: 16 });
    g.pop();
  },
  samovar_stolek(g, r) {
    const Y = stolek(g, 0.82, 0.82, 0.66, '#6b4326', r.f(0, 9), -0.04);
    // ubrousek s krajkou
    patch(
      g,
      12,
      12,
      (u, v) => {
        const x = lp(-0.5, 0.5, u),
          z = lp(-0.5, 0.5, v),
          q = Math.max(Math.abs(x) - 0.4, Math.abs(z) - 0.4, 0);
        return [clamp2(x, 0.415), Y + 0.004 - q * 1.3, clamp2(z, 0.415) - 0.04];
      },
      (p, u, v) => dk('#cfc8b6', (Math.round(u * 24) + Math.round(v * 24)) % 3 ? 1 : 0.78),
      { flip: true }
    );
    g.push().t(-0.06, Y + 0.006, -0.12);
    const S = (p: V3) => dk('#c08a3a', 0.8 + 0.4 * nz(p[0] * 9, p[1] * 9, p[2] * 9));
    kv(g, 0, 0, 0, 0.2, 0.03, 0.2, S, { b: 0.01, e: LESK });
    rot(
      g,
      [
        [0.05, 0.03],
        [0.045, 0.07],
        [0.12, 0.13],
        [0.155, 0.28],
        [0.13, 0.36],
        [0.14, 0.38],
        [0.08, 0.4],
        [0.05, 0.42],
        [0.06, 0.46]
      ],
      S,
      { seg: 14, e: LESK * 1.6 }
    );
    for (const m of [-1, 1])
      pipe(
        g,
        [
          [m * 0.14, 0.24, 0],
          [m * 0.21, 0.27, 0],
          [m * 0.2, 0.34, 0],
          [m * 0.13, 0.34, 0]
        ],
        0.012,
        '#3a2618',
        { seg: 4 }
      );
    nos(g, [0, 0.13, 0.12], [0, 0.12, 0.2], 0.022, 0.022, MOS, { e: LESK });
    g.t(0, 0.46, 0);
    rot(
      g,
      [
        [0.05, 0],
        [0.08, 0.05],
        [0.06, 0.11],
        [0.015, 0.13],
        [0.018, 0.15],
        [0, 0.16]
      ],
      '#a8504a',
      { seg: 10, e: -0.4 }
    );
    nos(g, [0.07, 0.04, 0], [0.13, 0.1, 0], 0.018, 0.018, '#a8504a');
    g.pop();
    for (const [x, z] of [
      [0.24, 0.1],
      [0.1, 0.24],
      [-0.24, 0.2]
    ]) {
      talir(g, x, Y + 0.008, z, 0.06, '#cfc6b4', null);
      hrnek(g, x, Y + 0.014, z, 0.032, 0.05, '#a8504a', '#6a3a18');
    }
    g.push().t(0.27, Y + 0.008, -0.2);
    nadoba(
      g,
      0.16,
      0.16,
      [
        [0.04, 0],
        [0, 0.05]
      ],
      '#8fa4a4',
      { seg: 9 }
    );
    for (let i = 0; i < 6; i++) kr(g, Math.cos(i) * 0.035, 0.03 + 0.012 * (i % 2), Math.sin(i) * 0.035, 0.03, 0.025, 0.03, '#dcd6c6', { ry: i });
    g.pop();
  },
  vana_zahradka(g, r, o) {
    const on = !!o.on && !o.broken,
      s = r.f(0, 40);
    for (const x of [-0.62, 0.62]) for (const z of [-0.24, 0.24]) kr(g, x, 0, z, 0.08, 0.1, 0.08, '#8a8478');
    g.push().t(0, 0.09, 0);
    nadoba(
      g,
      1.76,
      0.78,
      [
        [0.16, 0],
        [0.03, 0.12],
        [0.02, 0.46],
        [0, 0.5],
        [0.05, 0.51]
      ],
      nater('#c4c2b8', s, 0.1),
      { seg: 22, p: 3.6, e: -0.3 }
    );
    g.pop();
    patch(
      g,
      14,
      6,
      (u, v) => [lp(-0.82, 0.82, u), 0.54 + 0.03 * nz(u * 9 + s, v * 5), lp(-0.33, 0.33, v)],
      (p, u, v) => dk('#3a2a1c', 0.7 + 0.7 * nz(u * 12, v * 9)),
      { flip: true }
    );
    // rajčata u tyček, zelí, cibule
    for (let i = 0; i < 9; i++) {
      const x = -0.7 + i * 0.175,
        z = r.f(-0.2, 0.2),
        t = i % 3;
      if (t === 2) {
        g.push().t(x, 0.57, z);
        blob(g, 0.085, 0.07, 0.085, (p: V3) => dk('#7fa05a', 0.75 + 0.5 * nz(p[0] * 20, p[1] * 20, p[2] * 20)), { seg: 8, n: 5, amp: 0.35, s: i });
        g.pop();
        continue;
      }
      const h = r.f(0.4, 0.62);
      if (!t) nos(g, [x, 0.54, z], [x, 0.6 + h, z], 0.014, 0.014, '#a8865a');
      for (let k = 0; k < 9; k++) {
        const y = 0.6 + (h * k) / 9,
          a = r() * TAU,
          L = 0.17 * (1 - k / 16),
          c = dk('#5f8a3e', r.f(0.7, 1.3)),
          A: V3 = [x, y, z],
          B: V3 = [x + Math.cos(a) * L, y + 0.03, z + Math.sin(a) * L],
          C2: V3 = [x + Math.cos(a + 0.8) * L * 0.8, y + 0.012, z + Math.sin(a + 0.8) * L * 0.8];
        t3(g, A, B, C2, c);
        t3(g, A, C2, B, dk(c, 0.7));
      }
      if (!t)
        for (let k = 0; k < 3; k++) {
          g.push().t(x + r.f(-0.05, 0.05), 0.66 + k * 0.13, z + 0.05);
          blob(g, 0.034, 0.03, 0.034, k === 2 ? '#a8a84a' : '#c23f2a', { seg: 7, n: 4 });
          g.pop();
        }
    }
    const [k, e] = zar('#ffb0cc', 1);
    lano(g, [-0.6, 2.6, 0], [-0.6, 1.42, 0], 0, 0.006, TMA, 1);
    lano(g, [0.6, 2.6, 0], [0.6, 1.42, 0], 0, 0.006, TMA, 1);
    kv(g, 0, 1.38, 0, 1.4, 0.05, 0.14, '#b9b4a4', { b: 0.01 });
    valec(g, [-0.64, 1.36, 0], [0.64, 1.36, 0], 0.022, on ? k : '#9a968a', 6, { e: on ? e : -0.4 });
  },
  kufr_vysilac(g, r, o) {
    const on = !!o.on && !o.broken,
      Y = stolek(g, 0.86, 0.66, 0.62, '#6b4a2c', r.f(0, 9), -0.06);
    // otevřený kufřík: ve víku mapa, dole stanice
    kv(g, 0, Y, -0.04, 0.62, 0.14, 0.4, '#5a3a24', { b: 0.02 });
    ob(g, -0.29, Y, 0.29, Y + 0.02, 0.164, MOS);
    vod(g, -0.28, -0.21, 0.28, 0.13, Y + 0.143, '#2a2e2c');
    for (let i = 0; i < 2; i++) {
      g.push()
        .t(-0.18 + i * 0.17, Y + 0.147, -0.11)
        .rx(-PI / 2);
      merak(g, 0, 0, 0, 0.055, on ? 0.5 - i : -0.9, { on, seg: 10 });
      g.pop();
    }
    for (let i = 0; i < 5; i++) valec(g, [-0.22 + i * 0.09, Y + 0.143, 0.03], [-0.22 + i * 0.09, Y + 0.17, 0.03], 0.02, i % 2 ? '#1c1917' : MOS, 7);
    kr(g, 0.2, Y + 0.143, -0.12, 0.1, 0.02, 0.09, on ? '#ffca70' : '#6a5a3a', { e: on ? 0.7 : 0 });
    nos(g, [0.06, Y + 0.16, 0.09], [0.2, Y + 0.155, 0.09], 0.02, 0.012, MOS);
    g.push()
      .t(0, Y + 0.14, -0.24)
      .rx(-0.3);
    kv(g, 0, 0, -0.03, 0.62, 0.4, 0.06, '#5a3a24', { b: 0.02 });
    ob(g, -0.27, 0.03, 0.27, 0.37, 0.003, '#b5a47a');
    for (let i = 0; i < 5; i++)
      pas(g, [-0.24 + i * 0.09, 0.07 + 0.05 * (i % 3)], [-0.12 + i * 0.09, 0.28 - 0.06 * (i % 2)], 0.008, 0.006, i === 2 ? '#a83a2c' : '#7a7048');
    g.pop();
    // sluchátka a pasy na zemi
    for (let i = 0; i < 4; i++)
      kv(g, -0.24 + i * 0.13, 0, 0.36 + 0.03 * (i % 2), 0.1, 0.012, 0.14, ['#7a2f28', '#2f4a3a', '#2a3a5a', '#5a4a2a'][i], {
        plain: true,
        ry: r.f(-0.6, 0.6)
      });
    lano(g, [0.28, Y + 0.12, -0.1], [0.44, 0.02, -0.3], -0.03, 0.008);
  },
  vesak(g, r) {
    const D = fosna('#5a3a22', r.f(0, 9), 0, 0.3);
    kv(g, 0, 1.52, -0.44, 0.92, 0.16, 0.03, D, { b: 0.01 });
    kv(g, 0, 1.72, -0.34, 0.92, 0.025, 0.24, D, { plain: true });
    // kabáty přes sebe, šála, klobouky na polici, boty pod tím
    for (let i = 0; i < 4; i++) {
      const x = -0.33 + i * 0.22,
        c = r.pick(LATKY.concat(['#3a3632', '#5a5448', '#4a4238'])),
        h = r.f(0.8, 1.12);
      kr(g, x, 1.56, -0.4, 0.024, 0.024, 0.08, MOS, { e: LESK });
      patch(
        g,
        8,
        6,
        (u, v) => {
          const a = lp(-0.15, PI + 0.15, u),
            w = lp(0.11 + 0.02 * (i % 2), 0.045, v ** 2.2);
          return [
            x + Math.cos(a) * w * (1 + 0.16 * Math.sin(u * 19)),
            lp(1.58 - h, 1.58, v),
            -0.42 + Math.sin(a) * (0.15 - 0.09 * v) + 0.02 * (i % 2)
          ];
        },
        (p, u, v) => dk(c, 0.62 + 0.42 * (0.5 + 0.5 * Math.sin(u * 19)) + 0.12 * v),
        { flip: true }
      );
      if (i % 2) for (const m of [-1, 1]) nos(g, [x + m * 0.05, 1.48, -0.32], [x + m * 0.1, 1, -0.29], 0.075, 0.07, dk(c, 0.85));
      if (i === 2) nos(g, [x, 1.55, -0.26], [x + 0.03, 0.98, -0.24], 0.07, 0.02, '#a8483a');
    }
    for (const [x, c] of [
      [-0.26, '#3a3430'],
      [0.18, '#6a5a44']
    ] as [number, Cl][]) {
      g.push().t(x, 1.745, -0.33);
      rot(
        g,
        [
          [0.15, 0],
          [0.09, 0.015],
          [0.085, 0.1],
          [0, 0.12]
        ],
        c,
        { seg: 11, both: true }
      );
      g.pop();
    }
    for (let i = 0; i < 4; i++)
      boty(
        g,
        -0.34 + i * 0.22,
        0,
        r.f(-0.24, -0.16),
        r.f(0.04, 0.26),
        r.pick(['#2b2420', '#5a3a24', '#6a6458', '#3a4038'] as Cl[]),
        r.f(-0.15, 0.15),
        i === 2 ? 1 : 0
      );
  },
  telefon(g, r) {
    const Y = stolek(g, 0.5, 0.44, 0.66, '#6b4326', r.f(0, 9), -0.2),
      c = r.pick(['#1c1917', '#7a2a22', '#3f5f56'] as Cl[]);
    kv(g, 0, Y, -0.22, 0.22, 0.09, 0.2, c, { b: 0.03, e: -0.6 });
    kr(g, -0.05, Y + 0.09, -0.24, 0.03, 0.035, 0.05, c);
    kr(g, 0.05, Y + 0.09, -0.24, 0.03, 0.035, 0.05, c);
    g.push()
      .t(0, Y + 0.08, -0.12)
      .rx(-0.7);
    disc(g, 0.055, '#c9c0a8', { seg: 12 });
    for (let i = 0; i < 9; i++) {
      const a = i * 0.6 + 0.4;
      g.push().t(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.003);
      disc(g, 0.007, TMA, { seg: 5 });
      g.pop();
    }
    g.pop();
    // sluchátko visí dolů na kroucené šňůře
    const P: V3[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40;
      P.push([
        0.12 + 0.14 * Math.sin(t * PI * 0.5) + Math.cos(i * 1.6) * 0.012,
        lp(Y + 0.05, 0.36, t) + 0.05 * Math.sin(t * PI),
        -0.16 + 0.12 * t + Math.sin(i * 1.6) * 0.012
      ]);
    }
    pipe(g, P, 0.005, c, { seg: 3 });
    g.push().t(0.26, 0.12, -0.04).rz(0.12);
    nos(g, [0, 0.03, 0], [0, 0.23, 0], 0.034, 0.03, c, { e: -0.5 });
    for (const y of [0.01, 0.22]) kv(g, 0, y, 0.025, 0.055, 0.05, 0.06, c, { b: 0.014, e: -0.5 });
    g.pop();
    // seznam s čísly a tužka na provázku
    ob(g, -0.2, 1.08, 0.12, 1.46, -0.45, '#c4b998');
    for (let i = 0; i < 7; i++) ob(g, -0.17, 1.12 + i * 0.045, 0.02 + r.f(-0.05, 0.06), 1.127 + i * 0.045, -0.447, '#5a5244');
    pas(g, [-0.18, 1.255], [0.05, 1.27], 0.012, -0.445, '#a83a2c');
  },
  susak(g, r) {
    for (const x of [-0.92, 0.92]) {
      nos(g, [x, 0, -0.34], [x, 1.66, 0], 0.04, 0.03, '#8a7350');
      nos(g, [x, 0, 0.34], [x, 1.66, 0], 0.04, 0.03, '#8a7350');
    }
    for (const z of [-0.18, 0, 0.18]) lano(g, [-0.92, 1.66 - Math.abs(z) * 2.2, z], [0.92, 1.66 - Math.abs(z) * 2.2, z], 0.04, 0.008, '#b9ae90');
    const kus = (x: number, z: number, w: number, h: number, c: Cl, s: number) => {
      const y = 1.63 - Math.abs(z) * 2.2;
      for (const m of [-1, 1])
        patch(
          g,
          6,
          5,
          (u, v) => [
            x + (u - 0.5) * w * (1 + 0.05 * v),
            y - h * v - 0.01 * nz(u * 5 + s, 1),
            z + m * (0.012 + 0.025 * v) + 0.03 * v * Math.sin(u * 9 + s)
          ],
          (p, u, v) => dk(c, 0.68 + 0.4 * (0.5 + 0.5 * Math.sin(u * 9 + s)) - 0.1 * v),
          { both: true }
        );
      for (const k of [-0.35, 0.35]) kr(g, x + k * w, y - 0.02, z, 0.015, 0.055, 0.03, '#a8865a');
    };
    kus(-0.52, 0.18, 0.6, 0.78, '#b9b4a6', 1);
    kus(0.24, 0.18, 0.42, 0.52, r.pick(LATKY), 2);
    kus(0.68, 0.18, 0.22, 0.4, r.pick(LATKY), 3);
    kus(-0.3, 0, 0.7, 0.7, r.pick(LATKY), 4);
    kus(0.5, 0, 0.6, 0.86, '#a8a498', 5);
    kus(0.02, -0.18, 1.2, 0.66, '#8f9a9c', 6);
    g.push().t(0.4, 0, 0.36);
    nadoba(
      g,
      0.46,
      0.34,
      [
        [0.05, 0],
        [0, 0.2],
        [0.02, 0.21]
      ],
      '#7f8a90',
      { seg: 14 }
    );
    g.pop();
    hadr(g, 0.4, 0.13, 0.36, 0.34, 0.24, '#a8a498', 2);
  },
  zehlici(g, r, o) {
    const c = r.pick(LATKY);
    for (const m of [-1, 1]) {
      nos(g, [-0.55, 0.02, m * 0.2], [0.35, 0.84, m * 0.06], 0.028, 0.028, '#7a7a76');
      nos(g, [0.55, 0.02, m * 0.2], [-0.35, 0.84, m * 0.06], 0.028, 0.028, '#7a7a76');
    }
    const T: V2[] = [];
    for (let i = 0; i <= 10; i++) {
      const a = lp(-PI / 2, PI / 2, i / 10);
      T.push([0.62 + Math.cos(a) * 0.3, Math.sin(a) * 0.17]);
    }
    T.push([-0.88, 0.21], [-0.88, -0.21]);
    g.push()
      .t(0, 0.88, 0)
      .rx(-PI / 2);
    ext(g, T, 0.04, '#b0a68e', '#8a8270');
    g.pop();
    // kabát rozložený na prkně, rukáv visí
    patch(
      g,
      9,
      7,
      (u, v) => {
        const z = lp(-0.42, 0.42, v),
          q = Math.max(0, Math.abs(z) - 0.17);
        return [lp(-0.8, 0.34, u) + 0.03 * nz(v * 5, 2), 0.89 - q * 2.1 + 0.012 * nz(u * 7, v * 7), clamp2(z, 0.2)];
      },
      (p, u, v) => dk(c, 0.68 + 0.42 * nz(u * 8, v * 6)),
      { both: true, flip: true }
    );
    nos(g, [-0.3, 0.86, 0.2], [-0.24, 0.42, 0.25], 0.11, 0.05, dk(c, 0.9));
    // žehlička nastojato, spálený obrys
    g.push().t(0.52, 0.885, 0).ry(0.4);
    kv(g, 0, 0, 0, 0.24, 0.05, 0.12, CHR, { b: 0.012, e: LESK });
    kv(g, -0.02, 0.05, 0, 0.17, 0.03, 0.08, '#2a2826', { b: 0.012 });
    nos(g, [-0.09, 0.13, 0], [0.06, 0.13, 0], 0.03, 0.03, '#7a2f26');
    for (const x of [-0.08, 0.05]) nos(g, [x, 0.07, 0], [x, 0.13, 0], 0.016, 0.016, '#2a2826');
    g.pop();
    if (o.broken) {
      g.push().t(0.1, 0.902, 0);
      disc2(g, 0.1, '#2a1810', 4);
      g.pop();
    }
    lano(g, [0.5, 0.98, 0.02], [0.92, 0.02, -0.4], 0.12, 0.008);
  },
  kocarek(g, r) {
    const c = r.pick(['#35566e', '#6a4a5a', '#5f7348', '#7a4a34'] as Cl[]);
    for (const x of [-0.24, 0.24])
      for (const z of [-0.2, 0.22]) {
        g.push()
          .t(x, 0.15, z)
          .ry(PI / 2);
        kolo(g, 0.14, 0.022, '#24211f', { lou: 8, seg: 14 });
        g.pop();
      }
    for (const x of [-0.22, 0.22])
      pipe(
        g,
        crv(
          [
            [x, 0.15, 0.22],
            [x, 0.3, 0.3],
            [x, 0.36, 0],
            [x, 0.3, -0.3],
            [x, 0.15, -0.2]
          ],
          12
        ),
        0.014,
        CHR,
        { seg: 4, e: LESK }
      );
    g.push().t(0, 0.36, 0);
    nadoba(
      g,
      0.46,
      0.78,
      [
        [0.09, 0],
        [0.02, 0.1],
        [0, 0.28],
        [0.02, 0.3]
      ],
      (p, u, v) => dk(c, 0.72 + 0.4 * v),
      { seg: 18, p: 3 }
    );
    g.pop();
    // stříška, peřinka, rukojeť
    patch(
      g,
      10,
      5,
      (u, v) => {
        const a = u * PI,
          b = lp(0.05, PI * 0.62, v);
        return [Math.cos(a) * 0.235, 0.62 + Math.sin(a) * 0.3 * Math.sin(b) * 0.98 + 0.02, -0.12 - Math.cos(b) * 0.28 * (0.6 + 0.4 * Math.sin(a))];
      },
      (p, u, v) => dk(c, 0.7 + 0.35 * ((Math.round(v * 5) & 1) as number)),
      { both: true }
    );
    patch(
      g,
      6,
      6,
      (u, v) => [lp(-0.2, 0.2, u), 0.6 + 0.07 * Math.sin(u * PI) * Math.sin(v * PI), lp(-0.12, 0.36, v)],
      (p, u, v) => ((Math.round(u * 6) + Math.round(v * 6)) & 1 ? C('#c9c0ac') : C('#b08a86')),
      { flip: true }
    );
    for (const x of [-0.2, 0.2]) nos(g, [x, 0.5, 0.34], [x, 1, 0.46], 0.018, 0.018, CHR);
    nos(g, [-0.21, 1, 0.46], [0.21, 1, 0.46], 0.03, 0.03, '#c4bca8');
  },
  hracky(g, r) {
    const P: Cl[] = ['#a83a2c', '#3f6a8a', '#c9a23e', '#5f7a4a', '#c4bca4'];
    // kostky: věž, která nespadla, a pár vedle
    for (let i = 0; i < 9; i++) {
      const st = i < 4;
      kv(g, st ? -0.66 + r.f(-0.01, 0.01) : r.f(-0.92, -0.2), st ? i * 0.09 : 0, st ? -0.2 : r.f(-0.3, 0.4), 0.088, 0.088, 0.088, P[i % 5], {
        b: 0.008,
        ry: st ? r.f(-0.2, 0.2) : r() * 3
      });
    }
    // náklaďák
    g.push().t(0.12, 0, 0.1).ry(-0.5);
    kv(g, -0.05, 0.07, 0, 0.3, 0.09, 0.15, '#c9a23e', { b: 0.008 });
    kv(g, 0.16, 0.06, 0, 0.1, 0.14, 0.15, '#a83a2c', { b: 0.012 });
    ob(g, 0.115, 0.13, 0.205, 0.18, 0.077, '#8fb0b4');
    for (const x of [-0.13, 0.02, 0.15]) for (const z of [-0.075, 0.075]) valec(g, [x, 0.04, z - 0.014], [x, 0.04, z + 0.014], 0.04, TMA, 8);
    g.pop();
    // míč, matrjošky, vláček na provázku
    g.push().t(0.56, 0.11, -0.18);
    blob(g, 0.11, 0.11, 0.11, (p: V3) => C(Math.abs(p[1]) < 0.025 ? '#c9c0a8' : p[1] > 0 ? '#a83a2c' : '#35566e'), { seg: 11, n: 8 });
    g.pop();
    for (let i = 0; i < 4; i++) {
      const k = 1 - i * 0.2;
      g.push()
        .t(0.52 + i * 0.12, 0, 0.26 + 0.02 * i)
        .s(k);
      rot(
        g,
        [
          [0.05, 0],
          [0.062, 0.06],
          [0.042, 0.12],
          [0.044, 0.15],
          [0, 0.2]
        ],
        i % 2 ? '#b8432f' : '#c98a2e',
        { seg: 9 }
      );
      g.t(0, 0.148, 0.022);
      blob(g, 0.026, 0.028, 0.026, '#e0c0a0', { seg: 6, n: 4 });
      g.pop();
    }
    g.push()
      .t(-0.3, 0, 0.32)
      .rx(-PI / 2 + 0.2);
    kr(g, 0, 0, 0, 0.3, 0.22, 0.012, '#3f6a8a');
    kr(g, 0.02, 0.012, 0.005, 0.28, 0.2, 0.01, '#cfc6ae');
    g.pop();
  },
  kybliky(g, r) {
    const cs: Cl[] = ['#8f9aa0', '#5f7a8a', '#a8a08a'];
    for (const [x, z, R, h] of [
      [-0.2, -0.16, 0.16, 0.3],
      [0.24, 0.06, 0.13, 0.24],
      [-0.12, 0.28, 0.17, 0.12]
    ]) {
      const c = r.pick(cs);
      g.push().t(x, 0, z);
      rot(
        g,
        [
          [R * 0.8, 0],
          [R, h],
          [R * 1.05, h + 0.012]
        ],
        nater(c, x * 9),
        { seg: 11, both: true }
      );
      g.t(0, h * 0.82, 0);
      disc2(g, R * 1.12, '#8fa8b4', x, -0.7);
      g.pop();
    }
    g.push().t(0.05, 0.006, 0);
    disc2(g, 0.44, '#3a4244', 5, -0.8, 14);
    g.pop();
    // skvrna na stropě se nekreslí, jen kapky ve vzduchu
    for (let i = 0; i < 3; i++)
      nos(g, [-0.2 + i * 0.02, 0.8 + i * 0.5, -0.16], [-0.2 + i * 0.02, 0.85 + i * 0.5, -0.16], 0.01, 0.01, '#a8c0cc', { cap: false });
  },
  // ——— na zdi ———
  kolo_zed(g, r) {
    const c = r.pick(['#a83a2c', '#3f6a8a', '#4f7a5a'] as Cl[]),
      z = -0.34;
    for (const x of [-0.24, 0.2]) nos(g, [x, 1.72, -0.47], [x, 1.7, z - 0.03], 0.04, 0.04, '#5a3a22');
    g.push().t(0, 1.3, z).rz(0.03);
    for (const x of [-0.52, 0.52]) {
      g.push().t(x, 0, 0);
      kolo(g, 0.33, 0.024, '#24211f', { lou: 14, seg: 20 });
      g.pop();
    }
    const T: [V3, V3][] = [
      [
        [-0.52, 0, 0],
        [-0.12, 0.02, 0]
      ],
      [
        [-0.52, 0, 0],
        [-0.2, 0.4, 0]
      ],
      [
        [-0.12, 0.02, 0],
        [-0.22, 0.48, 0]
      ],
      [
        [-0.12, 0.02, 0],
        [0.34, 0.38, 0]
      ],
      [
        [-0.2, 0.4, 0],
        [0.33, 0.42, 0]
      ],
      [
        [0.52, 0, 0],
        [0.32, 0.5, 0]
      ]
    ];
    for (const [a, b] of T) nos(g, a, b, 0.034, 0.034, c, { e: -0.3 });
    kv(g, -0.23, 0.48, 0, 0.22, 0.05, 0.1, TMA, { b: 0.02 });
    nos(g, [0.31, 0.52, -0.02], [0.31, 0.52, 0.2], 0.022, 0.022, CHR, { e: LESK });
    g.push().t(-0.12, 0.02, 0.03);
    disc(g, 0.08, CHR, { seg: 12, e: LESK });
    g.pop();
    nos(g, [-0.12, 0.02, 0.05], [-0.06, -0.13, 0.06], 0.02, 0.012, CHR);
    g.pop();
  },
  mapa_spendliky(g, r) {
    const z = -0.455,
      c = r.pick(['#b5a47a', '#a8b09a', '#c0ad88'] as Cl[]);
    ob(g, -0.88, 0.96, 0.88, 2.16, z, '#4a3422');
    // pevnina, voda, řeky
    tiles(
      g,
      34,
      22,
      (u, v) => [lp(-0.84, 0.84, u), lp(1, 2.12, v), z + 0.006],
      (i, k) => {
        const n = nz(i * 0.21 + 4, k * 0.24 + 7) + 0.35 * nz(i * 0.7, k * 0.7);
        return n < 0.42 ? '#6f8f9a' : n < 0.5 ? dk(c, 1.1) : n > 0.86 ? '#8a7a58' : dk(c, 0.92 + 0.16 * nz(i, k));
      },
      { merge: true }
    );
    const P: V2[] = Array.from({ length: 9 }, () => [r.f(-0.72, 0.72), r.f(1.12, 2)] as V2);
    for (let i = 0; i < P.length - 1; i++) {
      const a = P[i],
        b = P[i === 5 ? 1 : i + 1];
      nos(g, [a[0], a[1], z + 0.035], [b[0], b[1], z + 0.035], 0.008, 0.005, '#b8362a', { cap: false });
    }
    P.forEach(([x, y], i) => {
      g.push().t(x, y, z + 0.035);
      blob(g, 0.02, 0.02, 0.02, i % 3 ? '#c9402c' : '#d9b04a', { seg: 6, n: 4 });
      g.pop();
    });
    // fotky a výstřižky po okrajích
    for (const [x, y] of [
      [-0.78, 1.92],
      [0.7, 1.16],
      [0.76, 1.86],
      [-0.7, 1.06]
    ]) {
      g.push()
        .t(x, y, z + 0.012)
        .rz(r.f(-0.15, 0.15));
      ob(g, -0.1, -0.08, 0.1, 0.08, 0, '#c9c4b4');
      ob(g, -0.085, -0.05, 0.085, 0.07, 0.003, '#54585a');
      g.pop();
    }
  },
  plakaty(g, r) {
    const z = -0.455,
      B: [Cl, Cl, Cl][] = [
        ['#1f2c3a', '#d9b04a', '#c9c0a8'],
        ['#6a1f24', '#d8cdb0', '#1c1614'],
        ['#c4b58a', '#2f5a5a', '#a8402c'],
        ['#2a2a2c', '#b8b4a8', '#a83a2c'],
        ['#3f6a5a', '#e0d0a0', '#24302c']
      ];
    let q = r.int(0, 4);
    for (const [x, y, w, h] of [
      [-0.58, 1.12, 0.56, 0.86],
      [0.08, 1.3, 0.58, 0.82],
      [0.68, 1.06, 0.46, 0.66]
    ]) {
      const [a, b, c] = B[q++ % 5],
        d = r.int(0, 3);
      g.push().t(x, y, z).rz(r.f(-0.045, 0.045));
      ob(g, -w / 2, 0, w / 2, h, 0, a);
      if (d === 0) {
        // kapela: tři postavy a kruh reflektoru
        g.push().t(0, h * 0.62, 0.003);
        disc(g, w * 0.36, b, { seg: 16 });
        g.pop();
        for (const k of [-1, 0, 1]) {
          ob(g, k * w * 0.24 - w * 0.08, h * 0.16, k * w * 0.24 + w * 0.08, h * (0.52 + 0.06 * (k ? 0 : 1)), 0.006, c);
          g.push().t(k * w * 0.24, h * (0.58 + 0.06 * (k ? 0 : 1)), 0.006);
          disc(g, w * 0.07, c, { seg: 8 });
          g.pop();
        }
      } else if (d === 1)
        for (let i = 0; i < 6; i++)
          q4(
            g,
            [-w / 2, h * (0.14 + i * 0.13), 0.003],
            [w / 2, h * (0.2 + i * 0.13), 0.003],
            [w / 2, h * (0.26 + i * 0.13), 0.003],
            [-w / 2, h * (0.18 + i * 0.13), 0.003],
            i & 1 ? b : c
          );
      else if (d === 2) {
        t3(g, [-w * 0.4, h * 0.2, 0.003], [w * 0.4, h * 0.2, 0.003], [0, h * 0.9, 0.003], b);
        t3(g, [-w * 0.2, h * 0.2, 0.006], [w * 0.4, h * 0.2, 0.006], [w * 0.1, h * 0.66, 0.006], c);
      } else {
        // tvář z profilu
        g.push().t(w * 0.03, h * 0.6, 0.003);
        disc(g, w * 0.26, b, { seg: 14, ry: w * 0.33 });
        g.pop();
        ob(g, -w * 0.3, h * 0.12, w * 0.34, h * 0.36, 0.004, c);
        ob(g, -w * 0.3, h * 0.72, w * 0.3, h * 0.88, 0.006, c);
      }
      for (let i = 0; i < 5; i++) ob(g, -w * 0.38 + i * w * 0.16, h * 0.04, -w * 0.27 + i * w * 0.16, h * 0.1, 0.007, b);
      // odchlíplý roh
      t3(g, [w / 2 - 0.09, h, 0.004], [w / 2 + 0.002, h - 0.1, 0.004], [w / 2 - 0.06, h - 0.075, 0.03], '#a89f88');
      g.pop();
    }
  },
  kresby(g, r) {
    const z = -0.455;
    for (let i = 0; i < 6; i++) {
      const x = -0.74 + (i % 3) * 0.66 + r.f(-0.07, 0.07),
        y = 0.78 + Math.floor(i / 3) * 0.44 + r.f(-0.04, 0.04),
        w = 0.42,
        h = 0.31;
      g.push().t(x, y, z).rz(r.f(-0.1, 0.1));
      ob(g, -w / 2, 0, w / 2, h, 0, '#cfc9b6');
      const d = (i + r.int(0, 3)) % 4;
      if (d === 0) {
        // dům s kouřem a slunce
        ob(g, -0.1, 0.05, 0.06, 0.15, 0.003, '#a8483a');
        t3(g, [-0.13, 0.15, 0.003], [0.09, 0.15, 0.003], [-0.02, 0.23, 0.003], '#3f6a8a');
        ob(g, -0.05, 0.05, -0.01, 0.11, 0.005, '#3a2a1c');
        g.push().t(0.14, 0.24, 0.003);
        disc(g, 0.035, '#d9b43a', { seg: 9 });
        g.pop();
      } else if (d === 1) {
        // rodina: čtyři postavy různé velikosti
        for (let k = 0; k < 4; k++) {
          const q = [0.17, 0.19, 0.11, 0.09][k],
            X = -0.14 + k * 0.09,
            c = ['#3f6a8a', '#a8483a', '#5f8a4a', '#c98a2e'][k];
          t3(g, [X - 0.03, 0.03, 0.003], [X + 0.03, 0.03, 0.003], [X, 0.03 + q * 0.75, 0.003], c);
          g.push().t(X, 0.03 + q * 0.85, 0.004);
          disc(g, 0.022, '#d9b08a', { seg: 7 });
          g.pop();
        }
      } else if (d === 2) {
        // raketa a hvězdy
        ob(g, -0.02, 0.06, 0.03, 0.21, 0.003, '#a8483a');
        t3(g, [-0.02, 0.21, 0.003], [0.03, 0.21, 0.003], [0.005, 0.27, 0.003], '#3f6a8a');
        t3(g, [-0.02, 0.06, 0.003], [0.03, 0.06, 0.003], [0.005, 0.015, 0.003], '#d9942e');
        for (let k = 0; k < 6; k++)
          ob(
            g,
            -0.18 + k * 0.065 + (k > 2 ? 0.05 : 0),
            0.06 + (k % 3) * 0.08,
            -0.165 + k * 0.065 + (k > 2 ? 0.05 : 0),
            0.075 + (k % 3) * 0.08,
            0.003,
            '#d9b43a'
          );
      } else {
        // vlak
        for (let k = 0; k < 3; k++)
          ob(g, -0.17 + k * 0.115, 0.08, -0.07 + k * 0.115, 0.15 + (k === 2 ? 0.05 : 0), 0.003, ['#5f8a4a', '#c98a2e', '#3a3632'][k]);
        ob(g, -0.19, 0.055, 0.19, 0.063, 0.003, '#6a5a44');
        for (let k = 0; k < 3; k++) {
          g.push().t(0.1 - k * 0.05, 0.23 + 0.012 * k, 0.003);
          disc(g, 0.018 + 0.007 * k, '#8a8f94', { seg: 7 });
          g.pop();
        }
      }
      kr(g, 0, h - 0.015, 0.004, 0.02, 0.02, 0.012, '#a83a2c');
      g.pop();
    }
  },
  obrazy(g, r) {
    const z = -0.44,
      R: Cl[] = ['#8a6a2e', '#5a3420', '#b08a3e', '#3a2a20'];
    for (const [x, y, w, h] of [
      [-0.42, 1.36, 0.82, 0.56],
      [0.4, 1.66, 0.42, 0.42],
      [0.42, 1.16, 0.5, 0.34],
      [0.84, 1.62, 0.22, 0.3]
    ])
      obraz(g, x + r.f(-0.02, 0.02), y, z, w, h, r.int(0, 4), r.pick(R), r.f(0, 9));
  },
  parohy(g, r) {
    // tři trofeje na destičkách, uprostřed největší
    for (const [x, y, k] of [
      [0, 1.72, 1],
      [-0.66, 1.62, 0.55],
      [0.66, 1.6, 0.6]
    ]) {
      g.push().t(x, y, -0.45).s(k);
      ext(
        g,
        [
          [-0.13, 0.12],
          [-0.12, -0.12],
          [0, -0.22],
          [0.12, -0.12],
          [0.13, 0.12],
          [0, 0.18]
        ],
        0.03,
        '#5a3420',
        '#3a2214'
      );
      g.push().t(0, 0, 0.05).s(0.7, 1.2, 0.6);
      blob(g, 0.075, 0.09, 0.09, '#c4b48e', { seg: 7, n: 5 });
      g.pop();
      for (const m of [-1, 1]) {
        const c = (p: V3) => mx('#5a4226', '#c9b48a', sst(0.1, 0.5, p[1]));
        pipe(
          g,
          crv(
            [
              [m * 0.03, 0.08, 0.05],
              [m * 0.2, 0.16, 0.1],
              [m * 0.38, 0.32, 0.14],
              [m * 0.4, 0.56, 0.12]
            ],
            9
          ),
          [0.026, 0.025, 0.024, 0.022, 0.02, 0.018, 0.016, 0.013, 0.01, 0.004],
          c,
          { seg: 5 }
        );
        for (const [a, b] of [
          [
            [0.16, 0.13, 0.09],
            [0.14, 0.3, 0.2]
          ],
          [
            [0.28, 0.22, 0.12],
            [0.24, 0.42, 0.2]
          ],
          [
            [0.37, 0.32, 0.14],
            [0.5, 0.44, 0.18]
          ]
        ] as [V3, V3][])
          pipe(
            g,
            [
              [m * a[0], a[1], a[2]],
              [m * lp(a[0], b[0], 0.55), lp(a[1], b[1], 0.45), lp(a[2], b[2], 0.7)],
              [m * b[0], b[1], b[2]]
            ],
            [0.017, 0.013, 0.004],
            c,
            { seg: 4 }
          );
      }
      g.pop();
    }
    // tesák na řemínku
    lano(g, [0.3, 1.3, -0.45], [0.42, 1.3, -0.45], 0.12, 0.008, '#4a3020', 5);
    nos(g, [0.36, 1.18, -0.44], [0.36, 0.86, -0.44], 0.045, 0.02, '#4a3020');
    nos(g, [0.36, 1.18, -0.44], [0.36, 1.28, -0.44], 0.03, 0.03, '#c4b48e');
  },
  ikona_kout(g, r, o) {
    const on = !!o.on && !o.broken,
      z = -0.4;
    // polička v rohu, vyšívaný ručník, obrázek ve zlatém rámu, lampička na řetízcích
    kv(g, 0, 1.56, z, 0.6, 0.03, 0.2, '#5a3420', { b: 0.008 });
    kv(g, 0, 1.6, z - 0.04, 0.36, 0.44, 0.025, MOS, { b: 0.012, e: LESK });
    ob(g, -0.14, 1.64, 0.14, 2, z - 0.026, '#7a3a24');
    g.push().t(0, 1.88, z - 0.022);
    disc(g, 0.075, MOS, { seg: 12, e: LESK });
    g.t(0, 0, 0.003);
    disc(g, 0.042, '#8a5a3a', { seg: 9, ry: 0.052 });
    g.pop();
    t3(g, [-0.11, 1.66, z - 0.02], [0.11, 1.66, z - 0.02], [0, 1.86, z - 0.02], '#2f3f5a');
    for (const m of [-1, 1])
      patch(
        g,
        3,
        8,
        (u, v) => [m * lp(0.17, 0.31, u) + 0.012 * Math.sin(v * 9), lp(2.12, 1.16, v), z - 0.045 + 0.012 * Math.sin(u * 7)],
        (p, u, v) => C(v > 0.72 && v < 0.95 && (Math.round(u * 3) + Math.round(v * 24)) & 1 ? '#a83a2c' : '#cfc8b4'),
        { both: true }
      );
    const [k, e] = zar('#ff7a3a', 0.9);
    for (const m of [-1, 0, 1]) nos(g, [0, 2.14, z + 0.1], [m * 0.035, 1.8, z + 0.13], 0.006, 0.006, MOS, { cap: false });
    g.push().t(0, 1.74, z + 0.13);
    rot(
      g,
      [
        [0, 0],
        [0.04, 0.02],
        [0.045, 0.07]
      ],
      on ? k : '#6a2f26',
      { seg: 8, e: on ? e : -0.5, both: true }
    );
    g.pop();
    if (on) svicka(g, 0, 1.76, z + 0.13, 0.03, true, 0.01);
    for (const [x, h] of [
      [-0.22, 0.1],
      [-0.15, 0.07],
      [0.2, 0.09]
    ])
      svicka(g, x, 1.59, z + 0.03, h, on, 0.012);
    g.push().t(0.13, 1.59, z + 0.06);
    blob(g, 0.03, 0.04, 0.03, '#a83a2c', { seg: 7, n: 5 });
    g.pop();
  },
  carky(g, r, o) {
    // vyškrábané dny po pěti; poslední pětice zůstala nedokončená
    const z = -0.4525;
    let n = 0;
    const kolik = +o.txt! || r.int(58, 86);
    for (let k = 0; k < 4 && n < kolik; k++) {
      let x = -0.86;
      while (x < 0.78 && n < kolik) {
        const y = 1.72 - k * 0.24,
          m = Math.min(5, kolik - n);
        for (let i = 0; i < Math.min(4, m); i++)
          pas(g, [x + i * 0.034, y + r.f(-0.01, 0.01)], [x + i * 0.034 + r.f(-0.01, 0.01), y + 0.15 + r.f(-0.02, 0.01)], 0.011, z, '#2a221c');
        if (m === 5) pas(g, [x - 0.02, y + 0.03], [x + 0.13, y + 0.12], 0.011, z + 0.002, '#2a221c');
        n += m;
        x += 0.19;
      }
    }
    // pod nimi přeškrtnuté kresby a šipka ke dveřím
    pas(g, [-0.8, 0.8], [0.2, 0.86], 0.02, z, '#6a2a20');
    pas(g, [0.2, 0.86], [0.08, 0.94], 0.02, z + 0.002, '#6a2a20');
    pas(g, [0.2, 0.86], [0.1, 0.77], 0.02, z + 0.002, '#6a2a20');
  },
  fotky_rodina(g, r) {
    const z = -0.44,
      R: Cl[] = ['#5a3420', '#8a6a2e', '#2a2624', '#7a5a3a'];
    // svatební uprostřed, kolem příbuzní; jeden rámeček chybí a zbyl po něm světlý flek
    const chybi = r.int(1, 6);
    [
      [0, 1.42, 0.42, 0.54],
      [-0.46, 1.56, 0.28, 0.36],
      [-0.46, 1.16, 0.26, 0.32],
      [0.44, 1.6, 0.26, 0.34],
      [0.46, 1.2, 0.3, 0.32],
      [-0.82, 1.4, 0.2, 0.26],
      [0.82, 1.42, 0.2, 0.28]
    ].forEach(([x, y, w, h], i) => {
      if (i === chybi) {
        ob(g, x - w / 2 - 0.02, y - 0.02, x + w / 2 + 0.02, y + h + 0.02, z - 0.014, '#a89d86');
        kr(g, x, y + h + 0.05, z - 0.01, 0.012, 0.012, 0.03, '#2a2624');
        return;
      }
      kv(g, x, y - 0.02, z - 0.012, w + 0.05, h + 0.04, 0.022, R[i % 4], { b: 0.007 });
      ob(g, x - w / 2, y, x + w / 2, y + h, z + 0.002, '#b9b2a0');
      ob(g, x - w * 0.42, y + h * 0.07, x + w * 0.42, y + h * 0.93, z + 0.004, '#7a7468');
      const n = i ? 1 + (i % 2) : 2;
      for (let k = 0; k < n; k++) {
        const X = x + (n > 1 ? (k - 0.5) * w * 0.38 : 0);
        t3(
          g,
          [X - w * 0.2, y + h * 0.07, z + 0.006],
          [X + w * 0.2, y + h * 0.07, z + 0.006],
          [X, y + h * 0.66, z + 0.006],
          !i && !k ? '#cfcabc' : '#33302c'
        );
        g.push().t(X, y + h * 0.6, z + 0.008);
        disc(g, w * 0.12, '#c4baa4', { seg: 8, ry: w * 0.15 });
        g.pop();
      }
    });
  },
  // ——— poslední den ———
  kufry_doma(g, r) {
    // jeden otevřený a napůl sbalený, druhý zavřený s řemenem
    const c = r.pick(['#6a4326', '#7a2f26', '#4a5038'] as Cl[]);
    g.push().t(-0.4, 0, 0).ry(r.f(-0.12, 0.12));
    kv(g, 0, 0, 0.05, 0.86, 0.17, 0.52, c, { b: 0.03 });
    vod(g, -0.4, -0.18, 0.4, 0.28, 0.173, '#8a7a60');
    for (let i = 0; i < 7; i++)
      polstar(g, -0.29 + (i % 4) * 0.19, 0.15 + (i > 3 ? 0.045 : 0), i > 3 ? 0.15 : -0.04, 0.18, 0.075, 0.2, dk(r.pick(LATKY), r.f(0.85, 1.1)), {
        ry: r.f(-0.2, 0.2),
        r: 0.02
      });
    g.push().t(0, 0.17, -0.21).rx(-0.35);
    kv(g, 0, 0, -0.045, 0.86, 0.5, 0.09, c, { b: 0.03 });
    ob(g, -0.4, 0.03, 0.4, 0.46, 0.002, '#8f7f64');
    ob(g, -0.36, 0.06, 0.36, 0.2, 0.012, '#7a6a50');
    g.pop();
    // rukáv přehozený přes hranu
    nos(g, [0.18, 0.21, 0.2], [0.24, 0.16, 0.36], 0.11, 0.03, '#35566e');
    nos(g, [0.24, 0.17, 0.35], [0.27, 0.02, 0.4], 0.1, 0.03, '#35566e');
    g.pop();
    g.push().t(0.56, 0, 0.02).ry(r.f(-0.5, -0.1));
    kv(g, 0, 0, 0, 0.6, 0.38, 0.2, '#8a6438', { b: 0.03 });
    for (const x of [-0.17, 0.17]) kr(g, x, 0, 0, 0.045, 0.385, 0.21, '#3a2418');
    pipe(
      g,
      [
        [-0.08, 0.38, 0],
        [-0.06, 0.43, 0],
        [0.06, 0.43, 0],
        [0.08, 0.38, 0]
      ],
      0.013,
      '#3a2418',
      { seg: 4 }
    );
    for (const x of [-0.27, 0.27]) for (const y of [0.02, 0.33]) kr(g, x, y, 0, 0.05, 0.045, 0.21, MOS);
    g.pop();
    // panenka, která se nevešla
    hadr(g, 0.4, 0, 0.34, 0.3, 0.2, r.pick(LATKY), 4);
  },
  satstvo(g, r) {
    for (let i = 0; i < 6; i++)
      hadr(
        g,
        r.f(-0.78, 0.78),
        0.002 * i,
        r.f(-0.34, 0.34),
        r.f(0.26, 0.46),
        r.f(0.2, 0.34),
        r.pick(LATKY.concat(['#b9b2a0', '#4a4640'])),
        i * 2.3 + r()
      );
    for (let i = 0; i < 2; i++) {
      g.push()
        .t(r.f(-0.7, 0.7), 0.04, r.f(-0.3, 0.35))
        .ry(r() * 6)
        .rz(PI / 2);
      kv(g, 0, 0, 0.04, 0.08, 0.075, 0.23, '#3a2a20', { b: 0.02 });
      kv(g, 0, 0.05, -0.04, 0.078, 0.12, 0.1, '#332420', { b: 0.018 });
      g.pop();
    }
    // ramínko
    g.push()
      .t(r.f(-0.5, 0.5), 0.03, 0.3)
      .ry(r() * 3);
    pipe(
      g,
      [
        [-0.18, 0, 0],
        [0, 0, -0.08],
        [0.18, 0, 0],
        [-0.18, 0, 0]
      ],
      0.009,
      '#a8804a',
      { seg: 4 }
    );
    pipe(
      g,
      [
        [0, 0, -0.08],
        [0, 0, -0.13],
        [0.03, 0, -0.15],
        [0.04, 0, -0.12]
      ],
      0.006,
      CHR,
      { seg: 3 }
    );
    g.pop();
  },
  prevrzena(g, r) {
    const D = fosna('#6b4426', r.f(0, 9), 1, 0.25);
    g.push()
      .t(0.02, 0.24, 0)
      .ry(r.f(-0.6, 0.6))
      .rx(-PI / 2 + 0.06);
    // židle ležící na opěradle
    kv(g, 0, 0.2, 0.0, 0.4, 0.04, 0.4, D, { b: 0.01 });
    for (const x of [-0.17, 0.17]) {
      nos(g, [x, -0.22, 0.17], [x, 0.2, 0.17], 0.036, 0.036, D);
      nos(g, [x, -0.22, -0.17], [x, 0.7, -0.2], 0.036, 0.036, D);
    }
    for (const y of [0.42, 0.62]) nos(g, [-0.17, y, -0.19], [0.17, y, -0.19], 0.026, 0.06, D);
    g.pop();
    // rozbitý talíř a rozlité
    g.push().t(0.24, 0.006, 0.32);
    disc2(g, 0.2, '#4a2f20', 3, -0.5);
    g.pop();
    for (let i = 0; i < 7; i++) {
      const a = r() * TAU,
        q = r.f(0.05, 0.2),
        w = r.f(0.03, 0.08);
      t3(
        g,
        [0.24 + Math.cos(a) * q, 0.014, 0.3 + Math.sin(a) * q],
        [0.24 + Math.cos(a) * q + w, 0.02, 0.3 + Math.sin(a) * q + w * 0.4],
        [0.24 + Math.cos(a) * q + w * 0.6, 0.03, 0.3 + Math.sin(a) * q - w * 0.7],
        '#cfcabb'
      );
    }
  },
  barikada(g, r) {
    // skříň na boku, přes ni prkna, stůl a matrace; nahoře škvíra, kterou se koukalo ven
    kv(g, 0, 0, -0.2, 1.84, 0.62, 0.5, fosna('#5a3420', r.f(0, 9), 0, 0.3), { b: 0.016 });
    for (let i = 0; i < 2; i++) ob(g, -0.86 + i * 0.88, 0.06, -0.06 + i * 0.88, 0.56, 0.054, '#6b4024');
    for (const [x, y, w, h, a, c] of [
      [-0.3, 0.64, 1.3, 0.2, 0.04, '#8a6a42'],
      [0.34, 0.86, 1.2, 0.2, -0.07, '#7a5a38'],
      [-0.26, 1.08, 1.36, 0.19, 0.05, '#94744a'],
      [0.1, 1.4, 1.66, 0.18, -0.04, '#80603c']
    ] as [number, number, number, number, number, Cl][]) {
      g.push().t(x, y, -0.18).rz(a);
      kv(g, 0, 0, 0, w, h, 0.05, fosna(c, x * 7, 0, 0.1), { b: 0.008 });
      for (const k of [-0.44, 0.44]) kr(g, k * w, h * 0.4, 0.03, 0.02, 0.02, 0.02, '#2a2624');
      g.pop();
    }
    for (const x of [-0.72, 0.66]) nos(g, [x, 0.02, 0.36], [x * 0.92, 1.5, -0.1], 0.09, 0.09, fosna('#7a5630', x, 1));
    g.push().t(0.52, 0.62, 0.1).rx(-0.12).rz(0.1);
    kv(g, 0, 0, 0, 0.6, 0.05, 0.5, '#6b4a2c', { b: 0.01, rx: 1.45 });
    g.pop();
    polstar(g, -0.42, 0.64, 0.04, 0.8, 0.4, 0.14, '#8f8a7c', { rx: -0.2, r: 0.05 });
    // plechovky na provázku: domácí poplach
    lano(g, [-0.95, 0.42, 0.42], [0.95, 0.4, 0.42], 0.1, 0.005, '#b9ae90');
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5,
        y = 0.42 - 0.4 * t * (1 - t);
      valec(g, [-0.95 + 1.9 * t, y - 0.14, 0.42], [-0.95 + 1.9 * t, y - 0.03, 0.42], 0.035, i % 2 ? '#a8483a' : '#8a8f94', 7, { e: LESK });
    }
  },
  kuze_medvedi(g, r) {
    const c = r.pick(['#4a3220', '#5a4028', '#8a8478'] as Cl[]),
      s = r.f(0, 30),
      P: V2[] = [];
    for (let i = 0; i < 44; i++) {
      const a = (i / 44) * TAU,
        lap = [0.7, 2.35, 3.93, 5.58].reduce((q, b) => q + Math.exp(-(((a - b) / 0.2) ** 2)), 0);
      P.push([Math.cos(a) * (0.62 + 0.34 * lap + 0.03 * nz(i * 0.9 + s, 1)), Math.sin(a) * (0.56 + 0.36 * lap + 0.03 * nz(i * 0.8 + s, 3))]);
    }
    patch(
      g,
      44,
      5,
      (u, v) => {
        const p = P[(44 - Math.round(u * 44)) % 44];
        return [p[0] * v, 0.045 * (1 - v ** 3) + 0.012 * nz(u * 30, v * 5) + 0.003, p[1] * v];
      },
      (p, u, v) => dk(c, 0.6 + 0.7 * nz(p[0] * 16 + s, p[2] * 16) + 0.12 * (1 - v)),
      { wrap: true, flip: true }
    );
    // hlava s tlamou
    g.push().t(0, 0.09, 0.74);
    blob(g, 0.16, 0.11, 0.18, (p: V3) => dk(c, 0.8 + 0.5 * nz(p[0] * 20, p[1] * 20, p[2] * 20)), { seg: 10, n: 6 });
    for (const m of [-1, 1]) {
      g.push().t(m * 0.12, 0.07, -0.06);
      blob(g, 0.045, 0.045, 0.025, c, { seg: 6, n: 4 });
      g.pop();
      kr(g, m * 0.055, 0.05, 0.13, 0.022, 0.022, 0.012, '#14100c');
    }
    g.t(0, -0.02, 0.16);
    blob(g, 0.075, 0.06, 0.08, dk(c, 1.4), { seg: 8, n: 5 });
    kr(g, 0, 0.02, 0.072, 0.035, 0.025, 0.02, '#14100c');
    g.pop();
  },
  ledopad(g, r) {
    const s = r.f(0, 30),
      L = (p: V3) => mx('#7f9cae', '#c4d6e0', 0.35 + 0.65 * nz(p[0] * 6 + s, p[1] * 2.4, p[2] * 6));
    // prasklá trubka u stropu, z ní zmrzlý proud po zdi až na podlahu
    valec(g, [-0.5, 2.2, -0.4], [0.5, 2.2, -0.4], 0.035, '#6a6458', 7);
    kv(g, 0.05, 2.15, -0.4, 0.1, 0.1, 0.1, '#7a4a30', { b: 0.02 });
    patch(
      g,
      10,
      14,
      (u, v) => {
        const a = lp(0.06, PI - 0.06, u),
          w = lp(0.46, 0.1, v ** 0.6),
          q = 1 + 0.32 * Math.sin(u * 23 + s) * (0.4 + 0.6 * v);
        return [Math.cos(a) * w * q, lp(0, 2.22, v), -0.46 + Math.sin(a) * w * 0.86 * q];
      },
      L,
      { e: -0.8, flip: true }
    );
    for (let i = 0; i < 9; i++) {
      const x = r.f(-0.44, 0.44),
        h = r.f(0.16, 0.6);
      valec(g, [x, 2.18, -0.38 + r.f(-0.04, 0.05)], [x, 2.18 - h, -0.38], 0.022, L, 5, { e: -0.8, R2: 0.003 });
    }
    for (let i = 0; i < 6; i++) {
      g.push().t(r.f(-0.4, 0.4), 0.01, r.f(-0.05, 0.36)).s(1, 0.4, 1);
      blob(g, r.f(0.08, 0.17), 0.12, r.f(0.08, 0.17), '#a9c0ce', { seg: 7, n: 4, half: true });
      g.pop();
    }
  },
  led_podlaha(g, r) {
    const s = r.f(0, 30);
    patch(
      g,
      18,
      4,
      (u, v) => {
        const a = -u * TAU,
          q = v * (0.72 + 0.34 * nz(Math.cos(a) * 1.7 + s, Math.sin(a) * 1.7 + s));
        return [Math.cos(a) * q, 0.022 * (1 - v ** 4) + 0.004, Math.sin(a) * q];
      },
      (p, u, v) => mx('#5f7c8e', '#b9cfdb', 0.25 + 0.75 * nz(p[0] * 4 + s, p[2] * 4)),
      { wrap: true, e: -0.85, flip: true }
    );
    // praskliny
    for (let i = 0; i < 5; i++) {
      let x = r.f(-0.3, 0.3),
        z = r.f(-0.3, 0.3),
        a = r() * TAU;
      for (let k = 0; k < 4; k++) {
        const X = x + Math.cos(a) * 0.16,
          Z = z + Math.sin(a) * 0.16;
        nos(g, [x, 0.028, z], [X, 0.024, Z], 0.007, 0.002, '#dbe8ef', { cap: false });
        x = X;
        z = Z;
        a += r.f(-0.7, 0.7);
      }
    }
  },
  zavej(g, r) {
    const s = r.f(0, 30);
    patch(
      g,
      16,
      8,
      (u, v) => {
        const x = lp(-1, 1, u),
          q = 1 - Math.abs(2 * u - 1) ** 2.4;
        return [
          x,
          0.62 * (1 - v) ** 1.7 * q * (0.75 + 0.4 * nz(u * 3 + s, 1)) + 0.02 * nz(u * 9, v * 9),
          lp(-0.5, 0.2 + 0.3 * q * (0.6 + 0.6 * nz(u * 4 + s, 5)), v)
        ];
      },
      SNIH,
      { flip: true, e: -0.12 }
    );
    for (let i = 0; i < 7; i++) {
      g.push().t(r.f(-0.8, 0.8), 0.01, r.f(0.1, 0.46)).s(1, 0.35, 0.7);
      blob(g, r.f(0.05, 0.13), 0.07, r.f(0.05, 0.12), SNIH, { seg: 7, n: 3, half: true });
      g.pop();
    }
    // střepy skla
    for (let i = 0; i < 6; i++) {
      const x = r.f(-0.7, 0.7),
        z = r.f(-0.1, 0.4),
        w = r.f(0.05, 0.14);
      t3(g, [x, 0.05, z], [x + w, 0.06, z + 0.02], [x + w * 0.4, 0.09, z - w], '#5f7c86', undefined, undefined, -0.9);
    }
  },
  ohorely(g, r) {
    const U = (p: V3) => mx('#171311', '#4a423c', 0.8 * nz(p[0] * 9, p[1] * 9, p[2] * 9) ** 2),
      s = r.f(0, 30);
    // kostra gauče: pružiny a rám
    for (const z of [-0.36, 0.3]) nos(g, [-0.86, 0.26, z], [0.8, 0.26, z], 0.06, 0.09, U, { n: 6 });
    for (const x of [-0.86, 0.8]) {
      nos(g, [x, 0, -0.36], [x, r.f(0.5, 0.9), -0.38], 0.07, 0.07, U);
      nos(g, [x, 0, 0.3], [x, 0.34, 0.3], 0.07, 0.07, U);
      nos(g, [x, 0.26, -0.36], [x, 0.26, 0.3], 0.06, 0.06, U);
    }
    nos(g, [-0.86, 0.7, -0.38], [0.1, 0.5, -0.38], 0.05, 0.08, U, { n: 4 });
    for (let i = 0; i < 14; i++) {
      const x = -0.72 + (i % 7) * 0.24,
        z = i < 7 ? -0.16 : 0.1;
      pipe(
        g,
        Array.from({ length: 13 }, (_, k) => [x + Math.cos(k * 1.05) * 0.045, 0.14 + k * 0.014, z + Math.sin(k * 1.05) * 0.045] as V3),
        0.006,
        '#4a3a32',
        { seg: 3 }
      );
    }
    mound(g, 0.1, 0.05, 0.16, U, { s, n: 4, seg: 14, amp: 0.5 });
    debris(g, r, 12, 0.85, 0.4, 0.09, ['#1a1614', '#2a2420', '#3a332e', '#57504a']);
    for (let i = 0; i < 4; i++) nos(g, [r.f(-0.8, 0.8), 0.04, r.f(-0.2, 0.4)], [r.f(-0.8, 0.8), r.f(0.1, 0.36), r.f(-0.3, 0.3)], 0.05, 0.05, U);
  },
  propad(g, r) {
    // kus stropní desky visí za výztuž, pod ním suť a pohovka od sousedů shora
    const B = (p: V3) => dk('#8a857a', 0.7 + 0.5 * nz(p[0] * 5, p[1] * 5, p[2] * 5));
    g.push().t(-0.2, 0.32, -0.15).rz(0.5).ry(0.3);
    kv(g, 0, 0, 0, 1.3, 0.14, 1, B, { b: 0.02 });
    ob(g, -0.6, 0.02, 0.6, 0.12, 0.502, '#6a655c');
    for (let i = 0; i < 5; i++)
      nos(g, [0.6, 0.07, -0.4 + i * 0.2], [0.86 + r.f(0, 0.12), 0.1 + r.f(-0.05, 0.12), -0.42 + i * 0.21], 0.014, 0.014, '#6a3a28');
    g.pop();
    mound(g, 0.95, 0.9, 0.34, B, { s: r.f(0, 30), n: 4, seg: 15, amp: 0.45 });
    debris(g, r, 22, 0.92, 0.9, 0.15, ['#8a857a', '#6f6a60', '#a09a8c', '#7c4a36']);
    g.push().t(0.5, 0.16, 0.46).ry(-0.7).rz(-0.22);
    nohy(g, 0, 0, 0.36, 0.36, 0.42, '#5a3a22', 0.035);
    kv(g, 0, 0.42, 0, 0.42, 0.04, 0.42, '#6b4426', { b: 0.01 });
    g.pop();
  }
};
/** Co visí na zdi. */
export const NA_ZDI = [
  'hodiny_zed',
  'fotky',
  'kolo_zed',
  'mapa_spendliky',
  'plakaty',
  'kresby',
  'obrazy',
  'parohy',
  'ikona_kout',
  'carky',
  'fotky_rodina'
];
