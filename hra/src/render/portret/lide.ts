// Tváře lidí ve hře: 256 podob složených skládačkou podle čísla. Atlas assets/lide.webp pálí tools/kiln/lide.mjs.
import { rng, Rng } from '../../core/rng';
import type { Tvar } from '../../core/state';
import type { Podoba } from './slozit';
export const LIDI = 256,
  LW = 16,
  /** Prvních tolik tváří má na sobě jen to, co jde vybrat do pasu. */ DO_PASU = 160;
/** Bloky po šestnácti tvářích na konci atlasu: kraje, kde lidé vypadají jinak, a řemesla, která jsou všude. */
const BLOK = { kavkaz: 160, asie: 176, step: 192, sever: 208, remesla: 224 } as const,
  /** Ze kterých bloků si kraj bere a s jakou vahou; zbytek jsou obyčejné tváře. */
  KRAJE: Record<string, Partial<Record<keyof typeof BLOK, number>>> = {
    kavkaz: { kavkaz: 50 },
    asie: { asie: 46, step: 8 },
    kazach: { step: 40, asie: 12 },
    jakut: { step: 40, sever: 16 },
    dalny: { step: 20, sever: 12 },
    vsibir: { step: 10, sever: 26 },
    zsibir: { sever: 26 },
    sever: { sever: 34 },
    ural: { sever: 8 },
    jih: { kavkaz: 16 }
  },
  JIZNI = ['kavkaz', 'asie', 'kazach'],
  /** Tmavší pleť, vlasy i oči: jih, střední Asie a většina stepi. */
  tmavy = (i: number) => i >= 112 && i < 208 && !(i >= 192 && i % 5 === 0);
/** Vylosuje tvář, která do kraje patří. Sudá čísla jsou muži, lichá ženy. */
export function tvarKraje(kraj: string, r: Rng): number {
  const B = KRAJE[kraj] || {},
    w: Record<string, number> = { ...B, remesla: 22 };
  w.obycejne = Math.max(20, 100 - Object.values(w).reduce((a, x) => a + x, 0));
  const k = r.w(w);
  if (k !== 'obycejne') return BLOK[k as keyof typeof BLOK] + r.int(0, k === 'remesla' ? 31 : 15);
  return JIZNI.includes(kraj) && r.ch(0.75) ? r.int(112, 159) : r.int(0, 111);
}
/** Je to tvář z jihu nebo ze střední Asie? */
export const jizniTvar = (i: number) => tmavy(i) && i < 192;
const KOZESINY = ['#6b5338', '#6b5338', '#463b31', '#7f7566', '#9c8f79', '#8d5530', '#2f2a25'],
  CEPICE = ['#555f6c', '#6b3f38', '#4f5b44', '#7a6a48', '#40505f', '#5c4a5c', '#6d6a62'],
  SATKY = ['#455967', '#6b3a34', '#4d5a41', '#6a5630', '#54445c', '#37545a'],
  SALY = ['#7a3a30', '#8a6f38', '#476073', '#5f6b48', '#857c6c', '#6b4260'],
  ODEVY: Record<string, string[]> = {
    vatnik: ['#5c553b', '#4e5148', '#46505c', '#665743'],
    kabat: ['#424753', '#54493e', '#404b45', '#5b5149', '#4a3f49'],
    parka: ['#575c3f', '#4d5965', '#665840', '#5a4b3d'],
    bunda: ['#553a2c', '#3f3632', '#5a5038', '#4a3a40'],
    kozich: ['#896f56', '#705c4b', '#95836a'],
    svetr: ['#6a5c44', '#5f403a', '#445a52', '#4d576b'],
    plast: ['#6c695b', '#585e5c'],
    chalat: ['#8a3f34', '#3f5f6e', '#5a6a3a', '#7a4f6b']
  };
/** Tvář do pasu: obličej je týž, jen bez věcí, které se v pasu vybrat nedají. */
export const tvarPas = (i: number): Tvar => ({ ...(zaklad(i) as Tvar), miry: tvarLidi(i).miry });
/** Číslo tváře → podoba. Sudé jsou muži, liché ženy. */
export function tvarLidi(i: number): Podoba {
  const t = zaklad(i),
    r = rng(51000 + i * 23);
  if (i >= 160) blok(t, i, r);
  else if (i >= 112 && r.ch(0.6)) {
    // jižané ze společné zásoby: místo ušanky to, co se u nich nosí
    if (t.zena) t.cepice = r.pick(['satek', 'satek2', 'satek2', 'ne'] as const);
    else if (t.cepice !== 'ne') t.cepice = r.pick(['papacha', 'tubetejka', 'furazka', 'kepka'] as const);
  }
  // každý má trochu jiné míry, výraz, pohled i barvy: dva stejní nejsou ani mezi lidmi se stejnou čepicí
  t.miry = {
    FW: r.f(0.965, 1.045),
    JW: r.f(0.93, 1.09),
    CH: r.f(0.9, 1.13),
    CK: r.f(-0.12, 0.2),
    FAT: r.f(-0.05, 0.14),
    NL: r.f(0.92, 1.12),
    NW: r.f(0.93, 1.09),
    EO: r.f(0.9, 1.1),
    LF: r.f(0.88, 1.12),
    MW: r.f(0.93, 1.09),
    BR: r.f(0.86, 1.16),
    MC: r.f(-0.4, 0.55),
    GX: r.f(-0.14, 0.14)
  };
  const o = t.odev || 'vatnik',
    c = t.cepice || 'ne';
  t.barvy = {
    ...(ODEVY[o] && { odev: r.pick(ODEVY[o]) }),
    ...(['usanka', 'usankaD', 'malachaj', 'kapuceK', 'papacha'].includes(c) && {
      koz:
        c === 'papacha'
          ? r.pick(['#2f2a25', '#463b31', '#8f8675', '#c2b8a4'])
          : r.pick(c === 'malachaj' ? ['#8d5530', '#6b5338', '#9c8f79'] : KOZESINY)
    }),
    ...(['kulich', 'kepka', 'malachaj', 'calma', 'baret', 'furazka', 'celenka', 'satek2', 'satek', 'usankaD', 'kapuceK', 'tubetejka'].includes(c) && {
      cep:
        c === 'satek' || c === 'satek2'
          ? r.pick(SATKY)
          : c === 'calma'
            ? r.pick(['#a79a82', '#8a7a62', '#5f6a6e'])
            : c === 'tubetejka'
              ? r.pick(['#2f3a3e', '#4a2f34', '#33442f'])
              : c === 'furazka'
                ? r.pick(['#3a4250', '#4a4f40', '#3f3a38'])
                : r.pick(CEPICE)
    }),
    ...(c === 'hornicka' && { cep: r.pick(['#b8b0a0', '#a8713a', '#5f6a72']) }),
    sala: r.pick(SALY)
  };
  if (!t.navic && !t.maska && r.ch(0.16) && t.odev !== 'parka' && t.odev !== 'kozich' && t.vousy !== 'dlouhe') t.navic = ['sala'];
  return t;
}
/** Tváře krajů a řemesel: přepíší to, čím se od obyčejných liší. */
function blok(t: Podoba, i: number, r: Rng) {
  const z = !!t.zena,
    v = +(t.vek || 0),
    n = i - 160,
    k = n % 16;
  if (n < 16) {
    // Kavkaz: papachy, plnovousy, výrazné nosy, šátky
    t.cepice = z
      ? r.pick(['satek', 'satek2', 'ne', 'satek2'] as const)
      : (['papacha', 'furazka', 'papacha', 'ne', 'papacha', 'kepka', 'papacha', 'ne'] as const)[k >> 1];
    if (!z && v) t.vousy = r.pick(['plne', 'knir', 'kratke', v === 3 ? 'dlouhe' : 'knir'] as const);
    t.nos = r.pick([1, 2, 2]) as 1;
    t.odev = r.pick(['kabat', 'kozich', 'bunda', 'svetr'] as const);
  } else if (n < 32) {
    // střední Asie: čapky, ovinuté plachetky a pruhované pláště
    t.cepice = z
      ? r.pick(['satek2', 'satek2', 'satek', 'tubetejka'] as const)
      : (['tubetejka', 'calma', 'tubetejka', 'calma', 'tubetejka', 'ne', 'tubetejka', 'calma'] as const)[k >> 1];
    if (!z && v > 1) t.vousy = r.pick(['kozi', 'dlouhe', 'kratke'] as const);
    if (z && t.vlasy === 'patka') t.vlasy = 'cop';
    t.odev = r.pick(['chalat', 'chalat', 'chalat', 'kabat', 'svetr'] as const);
  } else if (n < 48) {
    // stepi, Jakutsko a břehy Tichého oceánu
    t.step = 1;
    t.kuze = r.pick([1, 2, 4, 2]) as 1;
    t.oci = r.pick([2, 4]) as 2;
    t.barva = (v === 3 ? 5 : 0) as 0;
    t.nos = r.pick([0, 1]) as 0;
    if (t.tvar === 'dlouhy' || t.tvar === 'hubeny') t.tvar = 'kulaty';
    if (!z && t.vousy !== 'ne' && t.vousy !== 'strniste') t.vousy = r.pick(['knir', 'kozi', 'ne'] as const);
    if (z) t.vlasy = r.pick(['cop', 'dlouhe', 'patka'] as const);
    else if (t.vlasy === 'delsi') t.vlasy = 'kratke';
    t.cepice = z
      ? (['kapuceK', 'satek', 'ne', 'malachaj', 'kapuceK', 'satek2', 'usankaD', 'ne'] as const)[k >> 1]
      : (['malachaj', 'usankaD', 'malachaj', 'kapuceK', 'ne', 'malachaj', 'tubetejka', 'kapuceK'] as const)[k >> 1];
    t.odev = t.cepice === 'kapuceK' ? 'parka' : r.pick(['kozich', 'vatnik', 'chalat', 'kabat'] as const);
  } else if (n < 64) {
    // sever a Sibiř: omrzlé tváře, klapky dolů, kožešinové lemy, brýle proti sněhu
    t.kuze = r.pick([0, 0, 1]) as 0;
    if (r.ch(0.55)) t.omrzlina = 1;
    t.cepice = (['usankaD', 'kapuceK', 'usankaD', 'kulich', 'kapuceK', 'usankaD', 'kulich', 'kapuceK'] as const)[k >> 1];
    t.odev = t.cepice === 'kapuceK' ? 'parka' : r.pick(['vatnik', 'kozich', 'parka', 'kabat'] as const);
    if (!z && v) t.vousy = r.pick(['plne', 'kratke', 'plne', v > 1 ? 'dlouhe' : 'strniste'] as const);
    if (t.cepice === 'kulich') t.navic = ['nacele'];
    delete t.bryle;
  } else {
    // řemesla: co má kdo po ruce, to má i na hlavě
    type R = [Podoba['cepice'], Podoba['odev'], Partial<Podoba>?];
    const M: R[] = [
        ['hornicka', 'vatnik', { saze: 1, bryle: undefined }],
        ['ne', 'svetr', { navic: ['sluchatka'], vlasy: 'kratke' }],
        ['furazka', 'kabat', {}],
        ['kulich', 'bunda', { navic: ['nacele'], saze: 1, bryle: undefined }],
        ['bila', 'svetr', {}],
        ['ne', 'bunda', { navic: ['paska'], bryle: undefined }],
        ['baret', 'kabat', { navic: ['sala'] }],
        ['obvaz', 'vatnik', { bryle: undefined }],
        ['ne', 'parka', { navic: ['celovka'], vlasy: 'kratke', bryle: undefined }],
        ['celenka', 'svetr', { navic: ['sala'] }],
        ['tankukla', 'bunda', { bryle: undefined }],
        ['furazka', 'plast', { vousy: 'plne' }],
        ['hornicka', 'bunda', { bryle: 1 }],
        ['kepka', 'svetr', { navic: ['sala'], bryle: 1 }],
        ['kulich', 'svetr', { navic: ['sluchatka'], vousy: 'kratke' }],
        ['ne', 'kabat', { bryle: 1, navic: ['sala'], vlasy: 'patka' }]
      ],
      Z: R[] = [
        ['satek2', 'vatnik', { saze: 1 }],
        ['ne', 'svetr', { navic: ['sluchatka'], vlasy: 'cop' }],
        ['bila', 'svetr', {}],
        ['satek2', 'bunda', {}],
        ['celenka', 'svetr', { vlasy: 'cop' }],
        ['ne', 'kabat', { bryle: 1, vlasy: 'delsi', navic: ['sala'] }],
        ['baret', 'kabat', {}],
        ['hornicka', 'vatnik', { bryle: undefined, vlasy: 'cop' }],
        ['obvaz', 'svetr', { bryle: undefined }],
        ['kulich', 'parka', { navic: ['nacele'], bryle: undefined }],
        ['ne', 'parka', { navic: ['celovka'], vlasy: 'cop', bryle: undefined }],
        ['furazka', 'kabat', { vlasy: 'delsi' }],
        ['celenka', 'bunda', { vlasy: 'dlouhe', navic: ['sala'] }],
        ['ne', 'svetr', { navic: ['paska'], vlasy: 'dlouhe', bryle: undefined }],
        ['baret', 'svetr', { bryle: 1, navic: ['sala'] }],
        ['satek2', 'svetr', { navic: ['sala'] }]
      ],
      [cep, od, vic] = (z ? Z : M)[(n - 64) >> 1];
    t.cepice = cep;
    t.odev = od;
    Object.assign(t, vic);
    if (z) delete t.vousy;
    else if (t.vousy && v === 0 && t.vousy !== 'strniste') t.vousy = 'strniste';
  }
}
/** Obyčejná tvář: věk, tvar, vlasy, vousy, čepice a oděv. */
function zaklad(i: number): Podoba {
  const r = rng(9100 + i * 17),
    z = i % 2 === 1,
    jih = tmavy(i),
    vek = r.w({ 0: 20, 1: 36, 2: 27, 3: 17 }) as any,
    v = +vek as 0 | 1 | 2 | 3,
    t: Podoba = {
      vek: v,
      tvar: r.pick(['hubeny', 'kulaty', 'hranaty', 'dlouhy'] as const),
      nos: r.int(0, 2) as any,
      kuze: (jih ? r.pick([2, 3, 4, 3]) : r.pick([0, 1, 1, 0, 2])) as any,
      oci: (jih ? r.pick([2, 4, 4]) : r.int(0, 3)) as any,
      barva: (v === 3 ? r.pick([5, 6, 6]) : v === 2 && r.ch(0.35) ? 5 : jih ? r.pick([0, 0, 1]) : r.pick([0, 1, 1, 2, 3, 4])) as any,
      odev: r.pick(['vatnik', 'kabat', 'kozich', 'parka', 'bunda'] as const),
      svetlo: r.pick(['ohen', 'ohen', 'zima'] as const),
      bg: r.int(0, 5),
      hlava: [r.f(-0.42, 0.42), r.f(-0.04, 0.08), r.f(-0.07, 0.07)]
    };
  if (z) {
    t.zena = 1;
    t.vlasy = v === 3 ? r.pick(['kratke', 'delsi', 'cop'] as const) : r.pick(['dlouhe', 'cop', 'delsi', 'patka', 'dlouhe'] as const);
    t.cepice = r.pick((v >= 2 ? ['satek', 'satek', 'ne', 'kulich', 'usanka'] : ['ne', 'ne', 'kulich', 'satek', 'kapuce', 'usanka']) as any);
  } else {
    t.vlasy = v === 3 ? r.pick(['ne', 'ne', 'kratke'] as const) : r.pick(['jezek', 'kratke', 'kratke', 'patka', 'delsi'] as const);
    t.vousy =
      v === 0
        ? r.pick(['ne', 'ne', 'strniste'] as const)
        : r.pick(['ne', 'strniste', 'knir', 'kozi', 'kratke', 'plne', v === 3 ? 'dlouhe' : 'strniste'] as const);
    t.cepice = r.pick(['ne', 'ne', 'usanka', 'kulich', 'kepka', 'kapuce', r.ch(0.4) ? 'helma' : 'ne'] as const);
  }
  // starší žena s krátkými vlasy pod čepicí: ať jí jsou šediny vidět
  if (z && v === 3 && t.vlasy === 'kratke' && (t.cepice === 'usanka' || t.cepice === 'kulich' || t.cepice === 'kapuce')) t.vlasy = 'delsi';
  // hladce oholený muž s dlouhými vlasy by v malém kolečku vypadal jako žena
  if (!z && t.vlasy === 'delsi' && (t.vousy === 'ne' || t.vousy === 'strniste')) t.vlasy = 'patka';
  if (r.ch(0.13)) t.jizva = 1;
  if (r.ch(0.1)) t.omrzlina = 1;
  if (r.ch(0.14)) t.saze = 1;
  if (r.ch(v >= 2 ? 0.26 : 0.12)) t.bryle = 1;
  return t;
}
/** Z čeho se u postavy pozná tvář: pokrývka hlavy, vousy, brýle, maska. */
type Vzhled = { seed?: number; female?: boolean; head?: string; face?: string; vous?: string; vek?: string };
const POKRYVKA: Record<string, RegExp> = {
    usanka: /^usanka/,
    satek: /^satek/,
    cepice: /^(kulich|kepka)/,
    kapuce: /^kapuce/,
    helma: /^helma/,
    hornicka: /^(hornicka|helma)/,
    brigadyrka: /^(furazka|brigadyrka)/,
    furazka: /^(furazka|brigadyrka)/,
    papacha: /^papacha/,
    tubetejka: /^tubetejka/,
    tankukla: /^tankukla/,
    turban: /^turban/,
    klobouk: /^(klobouk|kepka)/,
    nic: /^(ne|undefined)$/,
    natacky: /^(ne|undefined)$/
  },
  VOUSATY = /kratke|plne|dlouhe|kozi/,
  PODLE = new Map<string, number>();
/** Tvář k postavě: vždycky správné pohlaví a z něj ta, která má na hlavě a na obličeji totéž co model. */
export function tvarPodle(l: Vzhled | undefined): number {
  const k = [l?.seed, l?.female, l?.head, l?.face, l?.vous, l?.vek].join();
  let i = PODLE.get(k);
  if (i !== undefined) return i;
  const chce = POKRYVKA[l?.head || ''],
    vous = VOUSATY.test(l?.vous ?? (l?.face === 'vousy' ? 'plne' : '')),
    maska = /gp5|respirator/.test(l?.face || '')
      ? 'gp5'
      : l?.head === 'kukla'
        ? 'kukla'
        : l?.face === 'sala' || l?.face === 'svarbryle'
          ? l.face
          : '';
  let naj = -1;
  i = 0;
  for (let n = 0; n < LIDI / 2; n++) {
    // pořadí určuje semínko: dva různí rváči nemají stejnou tvář, i když jsou stejně oblečení
    const j = (((l?.seed || 7) * 7 + n) % (LIDI / 2)) * 2 + (l?.female ? 1 : 0),
      t = tvarLidi(j),
      ma = t.maska || (t.navic?.includes('sala') ? 'sala' : ''),
      b =
        (chce?.test(String(t.cepice)) ? 6 : 0) +
        ((l?.face === 'bryle') === !!t.bryle ? 3 : 0) +
        (l?.female || VOUSATY.test(t.vousy || '') === vous ? 2 : 0) +
        (maska === ma ? 4 : 0) +
        ((l?.vek === 'stary') === (t.vek ?? 1) > 2 ? 1 : 0);
    if (b > naj) {
      naj = b;
      i = j;
    }
  }
  PODLE.set(k, i);
  return i;
}
