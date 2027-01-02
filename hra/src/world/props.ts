// Předměty světa: nábytek i ulice. addProp nakreslí věc do GB v aktuální poloze: počátek = střed půdorysu na zemi,
// záda k −Z, čelo k +Z. Jen barvy vrcholů a svit, žádné textury, takže se celá místnost spojí do jednoho kusu.
import { STUPNE } from './props-stupne';
import type { GB } from '../render/geo';
import { hash, rng } from '../core/rng';
import { mx, nz2, STREET } from './props-street';
import { FURN } from './props-furniture';
import { DEF_DOMINANTY, DOMINANTY, SVETLA_DOMINANTY } from './dominanty';
import { DEF_KRAJOVE, KRAJOVE, SVETLA_KRAJOVE } from './props-kraje';
import { DEF_MESTO, MESTSKE, SVETLA_MESTO } from './props-mesto';
import { DEF_HLASY, HLASOVE, SVETLA_HLASY } from './props-hlasy';
import { DEF_MOSKVA, MOSKEVSKE, SVETLA_MOSKVA } from './props-moskva';
import { DEF_VYSTAVA, SVETLA_VYSTAVA, VYSTAVNI, miniatury } from './props-vystava';
import { rozmeryVeci } from './moskva-vez';
import { DEF_DOMOV, DOMOVNI, SVETLA_DOMOV } from './props-domov';
import { DEF_AUTA, AUTA3D, SVETLA_AUTA } from './auta3d';
import { DEF_VNITREK, VNITREK, SVETLA_VNITREK } from './props-vnitrek';
import { DEF_VENKU, VENKU, SVETLA_VENKU } from './props-venku';
import { DEF_TRAT, TRATNI, SVETLA_TRAT } from './props-trat';
import { DEF_PAMATKY, PAMATKY } from './props-pamatky';
import { DEF_VLAK, SVETLA_VLAK, VLAKOVE } from './props-vlak';
import { DEF_VEREJNE, SVETLA_VEREJNE, VEREJNE } from './props-verejne';
import { DEF_ZAST, SVETLA_ZAST, ZASTAVKOVE } from './props-zast';
import { rozestavena } from './rozestavene';
import { DEF_SNIH, SNEHOVE, SVETLA_SNIH } from './props-snih';
import { DEF_PODZ, PODZEMNI, SVETLA_PODZ } from './props-podzemi';
import { DEF_KRAM, KRAMOVE, SVETLA_KRAM } from './props-kram';
import { DEF_OBCHOD, OBCHODNI, SVETLA_OBCHOD } from './props-obchod';
import { DEF_ULICE, SVETLA_ULICE, ULICNI } from './props-ulice';
import { BYTOVE, DEF_BYTY, SVETLA_BYTY } from './props-byty';
import { DEF_PAMET, PAMETNI, SVETLA_PAMET } from './props-pamet';
import { DEF_DVORY, DVORNI, SVETLA_DVORY } from './props-dvory';

export interface PropDef {
  w: number;
  d: number;
  h: number;
  solid: boolean;
  box?: string /*druh skrýše, když se dá prohledat*/;
  cs: string; /*česky, nejvýš 2 slova*/
  /** projde se pod tím, překáží jen sloupy na obou koncích */ kraje?: boolean;
  /** rozkročený portál: projde se pod ním oběma směry, stojí jen na čtyřech nohách */ podjezd?: boolean;
  /** stojí jen na podstavci téhle šířky uprostřed, zbytek visí vysoko nad hlavou a projde se pod ním */ jadro?: number;
}
/* Druhy skrýší (box): satnik · obyvak · postel · knihy · lednice · kuchyn · koupelna · kufr · krabice · bedna · trezor · lekar · dilna · zbrane · zasoby
   · odpad · auto · autobus · kiosek · garaz · vojsko */
export const PROPS = {
  // ——— nábytek ———
  pohovka: { w: 2, d: 1, h: 0.85, solid: true, box: 'postel', cs: 'Pohovka' },
  postel: { w: 2, d: 1, h: 1.05, solid: true, box: 'postel', cs: 'Postel' },
  stenka: { w: 3, d: 1, h: 2.2, solid: true, box: 'obyvak', cs: 'Obývací stěna' },
  skrin: { w: 1, d: 1, h: 2, solid: true, box: 'satnik', cs: 'Skříň' },
  stul: { w: 2, d: 1, h: 0.95, solid: true, cs: 'Stůl' },
  zidle: { w: 1, d: 1, h: 0.9, solid: true, cs: 'Židle' },
  kreslo: { w: 1, d: 1, h: 0.95, solid: true, cs: 'Křeslo' },
  televize: { w: 1, d: 1, h: 1.35, solid: true, cs: 'Televize' },
  knihovna: { w: 1, d: 1, h: 1.95, solid: true, box: 'knihy', cs: 'Knihovna' },
  lednice: { w: 1, d: 1, h: 1.45, solid: true, box: 'lednice', cs: 'Lednice' },
  sporak: { w: 1, d: 1, h: 0.9, solid: true, box: 'sporak', cs: 'Sporák' },
  linka: { w: 2, d: 1, h: 2.15, solid: true, box: 'kuchyn', cs: 'Kuchyňská linka' },
  kuch_stul: { w: 1, d: 1, h: 0.95, solid: true, cs: 'Kuchyňský stůl' },
  vana: { w: 2, d: 1, h: 0.6, solid: true, cs: 'Vana' },
  zachod: { w: 1, d: 1, h: 1.9, solid: true, cs: 'Záchod' },
  pracka: { w: 1, d: 1, h: 0.9, solid: true, box: 'pracka', cs: 'Pračka' },
  umyvadlo: { w: 1, d: 1, h: 1.8, solid: true, box: 'koupelna', cs: 'Umyvadlo' },
  piano: { w: 2, d: 1, h: 1.25, solid: true, cs: 'Piano' },
  postylka: { w: 1, d: 1, h: 0.95, solid: true, cs: 'Postýlka' },
  siciak: { w: 1, d: 1, h: 1.05, solid: true, box: 'siti', cs: 'Šicí stroj' },
  kober_zem: { w: 3, d: 2, h: 0.02, solid: false, cs: 'Koberec' },
  kober_zed: { w: 2, d: 1, h: 2.2, solid: false, cs: 'Koberec' },
  radiator: { w: 1, d: 1, h: 0.75, solid: false, cs: 'Radiátor' },
  lampa: { w: 1, d: 1, h: 1.6, solid: true, cs: 'Lampa' },
  kufr: { w: 1, d: 1, h: 0.4, solid: true, box: 'kufr', cs: 'Kufr' },
  bedna: { w: 1, d: 1, h: 0.4, solid: true, box: 'bedna', cs: 'Vojenská bedna' },
  krabice: { w: 1, d: 1, h: 0.7, solid: true, box: 'krabice', cs: 'Krabice' },
  trezor: { w: 1, d: 1, h: 1, solid: true, box: 'trezor', cs: 'Trezor' },
  kamna: { w: 1, d: 1, h: 2.3, solid: true, cs: 'Kamna' },
  sut: { w: 1, d: 1, h: 0.45, solid: true, cs: 'Suť' },
  botnik: { w: 1, d: 1, h: 1.8, solid: true, box: 'botnik', cs: 'Botník' },
  kvetina: { w: 1, d: 1, h: 1.5, solid: true, cs: 'Květina' },
  radiotocka: { w: 1, d: 1, h: 1.75, solid: false, cs: 'Drátový rozhlas' },
  // ——— základna hráče ———
  ponk: { w: 2, d: 1, h: 1.75, solid: true, box: 'dilna', cs: 'Ponk' },
  lekar: { w: 2, d: 1, h: 1.75, solid: true, box: 'lekar', cs: 'Ošetřovna' },
  truhlik: { w: 2, d: 1, h: 1.5, solid: true, cs: 'Cibulový truhlík' },
  vysilacka: { w: 2, d: 1, h: 1.35, solid: true, cs: 'Vysílačka' },
  zbrojnice: { w: 1, d: 1, h: 1.8, solid: true, box: 'zbrane', cs: 'Zbrojnice' },
  generator: { w: 1, d: 1, h: 0.8, solid: true, cs: 'Agregát' },
  palanda: { w: 2, d: 1, h: 1.8, solid: true, box: 'postel', cs: 'Palanda' },
  regal: { w: 2, d: 1, h: 1.9, solid: true, box: 'zasoby', cs: 'Regál' },
  // ——— ulice ———
  zigulik: { w: 4, d: 2, h: 1.5, solid: true, box: 'auto', cs: 'Žigulík' },
  vrak: { w: 4, d: 2, h: 1.4, solid: true, box: 'auto', cs: 'Vyhořelé auto' },
  autobus: { w: 10, d: 3, h: 3, solid: true, box: 'autobus', cs: 'Autobus' },
  kontejner: { w: 2, d: 1, h: 1.3, solid: true, box: 'odpad', cs: 'Kontejner' },
  lampa_ulice: { w: 1, d: 1, h: 7.2, solid: true, cs: 'Pouliční lampa' },
  lavicka: { w: 2, d: 1, h: 0.85, solid: true, cs: 'Lavička' },
  kiosek: { w: 3, d: 3, h: 2.9, solid: true, box: 'kiosek', cs: 'Trafika' },
  garaz: { w: 3, d: 6, h: 2.6, solid: true, box: 'garaz', cs: 'Plechová garáž' },
  raketa: { w: 3, d: 3, h: 6, solid: true, cs: 'Dětská raketa' },
  houpacka: { w: 3, d: 2, h: 2.2, solid: true, cs: 'Houpačka' },
  piskoviste: { w: 3, d: 3, h: 2.4, solid: true, cs: 'Pískoviště' },
  kolotoc: { w: 2, d: 2, h: 1.1, solid: true, cs: 'Kolotoč' },
  klepac: { w: 2, d: 1, h: 1.9, solid: true, cs: 'Klepadlo' },
  briza: { w: 1, d: 1, h: 8, solid: true, cs: 'Bříza' },
  topol: { w: 1, d: 1, h: 11, solid: true, cs: 'Topol' },
  ker: { w: 1, d: 1, h: 1.3, solid: false, cs: 'Keř' },
  plot: { w: 3, d: 1, h: 2.3, solid: true, cs: 'Betonový plot' },
  trubka: { w: 4, d: 1, h: 1.1, solid: true, cs: 'Horkovod' },
  trubka_brana: { w: 1, d: 6, h: 5, solid: false, kraje: true /*nohy stojí jen na krajních dlaždicích, pod obloukem se projde*/, cs: 'Horkovod' },
  nastenka: { w: 2, d: 1, h: 2.1, solid: true, cs: 'Nástěnka' },
  zastavka: { w: 4, d: 2, h: 2.9, solid: true, cs: 'Zastávka' },
  budka: { w: 1, d: 1, h: 2.45, solid: true, cs: 'Telefonní budka' },
  socha: { w: 3, d: 3, h: 6, solid: true, cs: 'Pomník' },
  kvas: { w: 3, d: 2, h: 1.9, solid: true, cs: 'Cisterna kvasu' },
  barel: { w: 1, d: 1, h: 1.2, solid: true, cs: 'Hořící barel' },
  stan: { w: 3, d: 2, h: 2.6, solid: true, cs: 'Tržní stan' },
  stanek: { w: 2, d: 1, h: 1.1, solid: true, cs: 'Stánek' },
  pytle: { w: 2, d: 1, h: 0.8, solid: true, cs: 'Pytle písku' },
  jezek: { w: 1, d: 1, h: 1.25, solid: true, cs: 'Protitankový ježek' },
  sut_velka: { w: 4, d: 4, h: 1.6, solid: true, cs: 'Sutiny' },
  panel_lezi: { w: 3, d: 2, h: 0.7, solid: true, cs: 'Spadlý panel' },
  sloup: { w: 1, d: 1, h: 8, solid: true, cs: 'Sloup' },
  bmp: { w: 6, d: 3, h: 2.4, solid: true, box: 'vojsko', cs: 'Bojové vozidlo' },
  vrtulnik: { w: 14, d: 4, h: 5.2, solid: true, box: 'vojsko', cs: 'Vrtulník' },
  ohniste: { w: 1, d: 1, h: 0.6, solid: true, cs: 'Ohniště' },
  pneu: { w: 1, d: 1, h: 0.7, solid: true, cs: 'Pneumatiky' },
  popelnice: { w: 1, d: 1, h: 0.95, solid: true, box: 'odpad', cs: 'Popelnice' },
  // ——— vozidla jako kulisa ———
  ...(DEF_AUTA as Record<
    'kolo' | 'ural' | 'ziguli' | 'uaz' | 'zil' | 'kamaz' | 'drezina' | 'motorova' | 'parni' | 'vlak' | 'obrneny' | 'kolos' | 'an2',
    PropDef
  >),
  ...DEF_VNITREK,
  ...DEF_BYTY,
  ...DEF_PAMET,
  ...DEF_DVORY,
  ...DEF_VENKU,
  ...DEF_TRAT,
  ...DEF_VLAK,
  ...DEF_PAMATKY,
  ...DEF_VEREJNE,
  ...DEF_ZAST,
  ...DEF_SNIH,
  ...DEF_PODZ,
  ...DEF_KRAM,
  ...DEF_OBCHOD,
  ...DEF_ULICE,
  // ——— kraje ———
  ...DEF_DOMINANTY,
  ...DEF_KRAJOVE,
  ...DEF_MESTO,
  ...DEF_HLASY,
  ...DEF_DOMOV,
  ...DEF_MOSKVA,
  ...DEF_VYSTAVA
} satisfies Record<string, PropDef>;
export type PropKind = keyof typeof PROPS;
export interface PropOpt {
  /** stupeň vybavení domova: od druhého na něm přibývají další kusy */ st?: number;
  on?: boolean;
  broken?: boolean;
  /** co je na ceduli napsáno */ txt?: string;
  /** za zády nemá zeď: kouřovod vede rovnou ke stropu */ strop?: boolean;
  /** úroda je sklizená: rostlina stojí, plody na ní nejsou */ skl?: boolean;
}

/** Světla, která věc vydává (int pro PointLight herního enginu, decay 1.6). lampa_ulice, televize, lampa… svítí jen při on. */
export const LIGHTS: Partial<Record<PropKind, { color: number; int: number; dist: number; y: number; x?: number; z?: number; flicker?: number }>> = {
  ...(SVETLA_AUTA as object),
  ...SVETLA_VNITREK,
  ...SVETLA_BYTY,
  ...SVETLA_DVORY,
  ...SVETLA_VENKU,
  ...SVETLA_TRAT,
  ...SVETLA_VLAK,
  ...SVETLA_VEREJNE,
  ...SVETLA_ZAST,
  ...SVETLA_SNIH,
  ...SVETLA_PAMET,
  ...SVETLA_PODZ,
  ...SVETLA_KRAM,
  ...SVETLA_OBCHOD,
  ...SVETLA_ULICE,
  lampa: { color: 0xffb35a, int: 4.8, dist: 8, y: 1.95, z: 0.06 },
  televize: { color: 0x8fc7ff, int: 3.2, dist: 6, y: 0.95, z: 0.75, flicker: 0.6 },
  kamna: { color: 0xff8436, int: 3.6, dist: 6, y: 0.6, z: 0.6, flicker: 0.35 },
  truhlik: { color: 0xffc27a, int: 3, dist: 4, y: 1.02, z: 0.05 },
  vysilacka: { color: 0xffa04a, int: 1.4, dist: 3, y: 1.1, z: 0.45 },
  lampa_ulice: { color: 0xffb35a, int: 60, dist: 14, y: 6.7, z: 1.1 },
  barel: { color: 0xff8436, int: 5.5, dist: 10, y: 2.1, flicker: 0.4 },
  ohniste: { color: 0xff8436, int: 9, dist: 13, y: 1.4, flicker: 0.42 },
  ...SVETLA_DOMINANTY,
  ...SVETLA_KRAJOVE,
  ...SVETLA_MESTO,
  ...SVETLA_HLASY,
  ...SVETLA_DOMOV,
  ...SVETLA_MOSKVA,
  ...SVETLA_VYSTAVA
};
/** Půdorys věci na zemi: levý horní roh, šířka, hloubka. */
/** Dlaždice pod sloupem věci, pod kterou se jinak projde. */
export const naKraji = (p: { k: PropKind; x: number; z: number; ry: number }, i: number, j: number): boolean => {
  if (!(PROPS[p.k] as PropDef).kraje) return false;
  const { x, z, w, h } = propBox(p);
  return w >= h ? i === x || i === x + w - 1 : j === z || j === z + h - 1;
};
/** Překáží věc na téhle dlaždici svého půdorysu? */
export const stojiV = (p: { k: PropKind; x: number; z: number; ry: number }, i: number, j: number): boolean => {
  const d = PROPS[p.k] as PropDef;
  if (d.podjezd) {
    const { x, z, w, h } = propBox(p);
    return (i < x + 2 || i >= x + w - 2) && (j < z + 2 || j >= z + h - 2);
  }
  if (d.jadro) {
    const { x, z, w, h } = propBox(p),
      o = d.jadro / 2;
    return Math.abs(i + 0.5 - x - w / 2) < o && Math.abs(j + 0.5 - z - h / 2) < o;
  }
  return d.solid || naKraji(p, i, j);
};
export const propBox = (p: { k: PropKind; x: number; z: number; ry: number }) => {
  const d = PROPS[p.k],
    sw = Math.abs(Math.round(Math.sin(p.ry))) === 1,
    w = sw ? d.d : d.w,
    h = sw ? d.w : d.d;
  return { x: Math.round(p.x - w / 2), z: Math.round(p.z - h / 2), w, h };
};
rozmeryVeci(k => [PROPS[k as PropKind].w, PROPS[k as PropKind].d]);
type Kresli = (g: GB, r: ReturnType<typeof rng>, o: PropOpt) => void;
/** Vyhořelý vrak: černý plech, rez, popel nahoře a rám sedí na nápravách. Na dálku ho nejde splést s tím, který se dá spravit. */
function ohor(g: GB, od: number) {
  const P = g.pos,
    C = g.col;
  for (let i = od; i < P.length; i += 3) {
    const jas = (C[i] + C[i + 1] + C[i + 2]) / 3,
      rez = nz2(P[i] * 1.7, P[i + 1] * 2.3, P[i + 2] * 1.7),
      c = mx(mx('#171412', '#5a2f1c', Math.min(1, Math.max(0, (rez - 0.5) * 4))), '#8c857a', g.nor[i + 1] > 0.8 && rez < 0.42 ? 0.45 : 0);
    for (let k = 0; k < 3; k++) C[i + k] = c[k] * (0.7 + Math.min(0.6, jas));
    P[i + 1] = Math.max(0.01, P[i + 1] * 0.93 - 0.24);
    if (g.emi.length > i / 3) g.emi[i / 3] = Math.min(0, g.emi[i / 3]);
  }
}
const VOZY = Object.fromEntries(
  Object.keys(AUTA3D).map(k => [
    k,
    ((g, r, o) => {
      const od = g.pos.length;
      AUTA3D[k](g, r as any, { on: o.on, vrak: o.broken, st: o.broken ? 8 : 74, nak: o.broken ? 0 : 0.5 });
      if (o.txt === 'shorely') ohor(g, od);
    }) as Kresli
  ])
);
const KRESLI = {
  ...VOZY,
  ...VENKU,
  ...VNITREK,
  ...BYTOVE,
  ...PAMETNI,
  ...DVORNI,
  ...FURN,
  ...STREET,
  ...DOMINANTY,
  ...KRAJOVE,
  ...MESTSKE,
  ...HLASOVE,
  ...DOMOVNI,
  ...TRATNI,
  ...VLAKOVE,
  ...PAMATKY,
  ...VEREJNE,
  ...ZASTAVKOVE,
  ...SNEHOVE,
  ...PODZEMNI,
  ...KRAMOVE,
  ...OBCHODNI,
  ...ULICNI,
  ...MOSKEVSKE,
  ...VYSTAVNI
} as Record<string, Kresli>;

/** Velká stavba po etapách: st0 až st3 roste ze země, op0 až op3 se spravuje to, co tu už stojí. */
export const STAVI = /^(st|op)(\d)$/;
/** Loď, která nesedí na vodě rovně: [o kolik klesla, náklon do boku, náklon po délce]. */
const NAKLON: Record<string, [number, number, number]> = { naklonena: [-0.25, 0.09, 0.03], potopena: [-1.9, 0.2, 0.09] };
export function addProp(g: GB, kind: PropKind, seed: number, o: PropOpt = {}): void {
  // vlastní náhoda věci: přestavba místnosti nezmění vzhled ostatních věcí v ní
  const keep = g.r,
    id = (seed ^ hash(kind)) >>> 0;
  g.r = rng(id);
  const N = NAKLON[o.txt || ''];
  if (N) g.push().t(0, N[0], 0).rx(N[1]).rz(N[2]);
  const st = STAVI.exec(o.txt || '');
  if (st) rozestavena(g, kind, id, PROPS[kind], +st[2], st[1] === 'op', (q, k, s, p) => KRESLI[k](q, rng(s + 1), p));
  else {
    KRESLI[kind](g, rng(id + 1), o);
    if ((o.st || 0) > 1) STUPNE[kind]?.(g, rng(id + 2), o.st!, o.on !== false);
  }
  if (N) g.pop();
  g.r = keep;
}
miniatury((g, k, seed, o) => addProp(g, k as PropKind, seed, o));
