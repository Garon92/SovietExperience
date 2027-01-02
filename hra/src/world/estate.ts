// Generátor sídliště: čtyři kvartály kolem křižovatky. Stejné semínko = stejné město.
import { rng } from '../core/rng';
import { E_WIN, Level, P2 } from './level';
import { Splat, BIOMES, Biome } from './ground';
import { Bld, BK } from './panelak';
import { SPECIAL, pickTpl, runs, Tpl } from './plan';
import { PROPS, PropDef, PropKind, LIGHTS, propBox, stojiV } from './props';
import type { Lamp } from '../render/engine';
export interface Prop {
  k: PropKind;
  x: number;
  z: number;
  ry: number;
  seed: number;
  on?: boolean;
  broken?: boolean;
  s?: number;
  txt?: string;
  /** leží tu, jen dokud zastávku někdo neopraví */ pred?: 1;
  /** stojí na koleji, která už tu leží: svoje si s sebou nevozí */ osa?: 1;
  /** souprava, která na trati uvízla: patří tam a z kolejí se neuklízí */ stoji?: 1;
  /** uklizeno */ off?: boolean;
  /** už jednou uklizeno a vráceno krokem zpět */ uz?: boolean;
  /** svítilo by, kdyby šel proud */ byl?: boolean;
  /** rozsvítilo se, až když do města přišel proud: když ho je málo, zůstane tma */ nask?: boolean;
  /** ohniště, o které se nikdo nestará: hoří, až když ho hráč rozdělá */ zhasle?: boolean;
  /** dárek z cest: od kterého hlasu */ dar?: string;
  /** stojí tu jen kvůli tomu, kdo odsud volá */ hl?: boolean;
  /** patří k ročnímu období: které a kolikátý nález */ sez?: string;
  /** patří na stavbu domu a s ní zase odjede */ sta?: boolean;
  /** je to komín: kterému domu a vchodu patří */ kour?: [number, number];
  /** svítí samo, i když ve městě nejde proud */ vl?: boolean;
  /** hráčova věc na ulici: její zápis */ ul?: [string, number, number, number, number, (0 | 1)?, number?];
  /** přibylo k domu samo: pod kterým jménem se pamatuje místo */ okl?: string;
  /** postavila to stopa ve sněhu: která */ sl?: string;
  /** vystavený kus: dá se prohlédnout, ale nic z něj neteče */ expo?: 1;
  /** sklizeno: než doroste další, nic na něm není */ skl?: boolean;
}
export interface Entry {
  b: number;
  sec: number;
  out: P2;
  in: P2;
  side: 'N' | 'W';
  tiles: P2[];
  no: number;
}
export interface Spot {
  x: number;
  z: number;
  t: string;
}
export interface Estate {
  seed: number;
  w: number;
  h: number;
  biome: Biome;
  blds: Bld[];
  props: Prop[];
  roads: [number, number, number, number][];
  lamps: Lamp[];
  splat: Splat;
  lvl: Level;
  entries: Entry[];
  spots: Spot[];
  home: { b: number; sec: number; floor: number; flat: number };
  curbs: [number, number, number, number][];
  trail: P2[];
  /** Haldy surovin a ložiska (levý horní roh, 3×3); q = kolikrát rychleji se kope. */ heaps: {
    k: HaldaDruh;
    x: number;
    z: number;
    q?: number;
    /** z vraku letadla si místní udělali dílnu */ dil?: 1;
  }[];
  // ——— jen druhá generace ———
  gen?: 2;
  kraj?: string;
  /** 1 malé místo, 2 střední, 3 velké město */ vel?: number;
  /** kolik domů má celé město, ne jen tahle čtvrť */ cele?: number;
  /** druh malého místa */ typ?: string;
  voda?: [number, number, number, number][];
  /** voda, ve které nic nežije: kde je a co se z ní dá vytáhnout */ mrtva?: [number, number, number, number, MrtvaVoda][];
  /** krátery: střed a poloměr díry */ kratery?: [number, number, number][];
  /** voda zamrzla a unese člověka */ led?: boolean;
  /** pruh volné vody v ledu: odtud v zimě vyplouvají lodě */ kanal?: [number, number, number, number][];
  /** přesná místa, kde stojí stroj, který tu hráč zprovoznil: druh, střed a natočení */ stani?: { t: string; x: number; z: number; ry: number }[];
  /** přístav: molo a místa, kde u něj kotví lodě */ kot?: import('./kotviste').Kotviste | null;
  /** zatopené ulice: voda po kotníky, dá se jí brodit */ melko?: [number, number, number, number][];
  /** přehrada postavená kvůli pohlednici: roh plochy s nádrží, hrází a odtokem */ nadrz?: P2;
  /** solná kůra na břehu jezera, chodí se po ní celý rok */ sul?: [number, number, number, number][];
  /** prkna přes vodu a led */ lavky?: [number, number, number, number][];
  /** roční období, ve kterém se město postavilo */ obd?: number;
  /** Moskva: číslo čtvrti, náměstí před věží, ulice a místa, kde platí zvláštní pravidlo čtvrti */ mosk?: {
    c: number;
    nam: [number, number, number, number];
    zona: [number, number, number, number][];
    sx: number[];
    sz: number[];
  };
  /** jak vypadá okolí domova: stupeň, opravené domy, stavby */ okoli?: string;
  /** hráčovy domy a čtvrti, se kterými se město postavilo */ pristav?: string;
  /** pěšiny vyšlapané mezi domy, kde se bydlí */ cesty?: P2[][];
  /** kolik věcí patří k městu odjakživa; co je za nimi, přidal domov, dárky nebo počasí */ stale?: number;
  /** políčka, na kterých má hráč stroje, pásy, potrubí a krám. Mění se, jak staví, proto se ptá pokaždé znovu */ dvur?: (
    bezKramu?: boolean
  ) => Set<number>;
  /** střed kolejí */ koleje?: [number, number, number, number][];
  /** trať podél kraje města: hlavní kolej, po které jezdí vlaky, odstavná kolej a nástupiště */ trat?: Trat;
  /** kde na trati leží zátaras nebo závěj */ zatar?: P2;
  /** v jakém stavu zastávka stojí, viz klicZast */ zt?: string;
  /** co na městě nechala velká vánice, viz klicZavati */ van?: number;
  /** zastávka na trati: nad čím visí klíč k opravě [x, výška, z] */ oprava?: [number, number, number];
  ctvrti?: { id: string; cs: string; x0: number; z0: number; x1: number; z1: number }[];
  /** jiné začátky: pojmenovaná místa, kde se něco stane, viz mala-zacatky.ts */ zac?: Record<string, P2>;
  /** kde hráč stojí po příjezdu */ start?: P2;
  /** kde parkuje jeho auto */ auto?: { x: number; z: number; ry: number };
  /** pořadí trafostanic mezi věcmi */ trafo?: number[];
  /** jde sem proud: svítí lampy, neony i žárovky nad vchody */ sviti?: boolean;
  /** hoří sudy a ohniště */ ohen?: boolean;
  /** co ve městě ještě svítí, viz divy.ts */ div?: { k: string; x: number; z: number };
  /** místo za hlasem: světla si řídí samo a bydlí tu jen ti, kdo k němu patří */ vlastni?: boolean;
  /** výstaviště: pavilony, voda a věž, viz moskva-vystava.ts */ vyst?: import('./moskva-vystava').VystE;
  /** čí hlas odsud zrovna volá, viz klicHlasu; podle toho se pozná, že se má město postavit znovu */ hl?: string;
}
export interface Trat {
  /** vede ve směru osy z (jinak x) */ svisle: boolean;
  /** kde napříč leží střed hlavní a odstavné koleje a nástupiště (od, do) */ hl: number;
  od: number;
  nast: [number, number];
  /** odkud kam podél trati: celá trať, odstavná kolej, nástupiště */ a: [number, number];
  ao: [number, number];
  /** kde podél trati je střed nádraží: stroje, lidé i místa se drží kolem něj, i když odstavná kolej vede dál */ str: number;
  an: [number, number];
  /** přejezdy: od, do podél trati */ pr: [number, number][];
  /** pěší přechod z fošen: tudy se chodí k nádraží */ pes?: number;
  /** konec v poli: tudy se odjíždí (malé a velké a) */ ven: [boolean, boolean];
  /** na kterou stranu se z odstavné koleje vyjíždí: k malému, nebo velkému a */ vyj: 1 | -1;
  /** širá trať bez nástupiště: vlaky jen projíždějí */ holo?: 1;
  /** most přes řeku: od břehu na konec mapy, za ním vede trať dál */ most?: [number, number];
  /** konečná: tady hlavní kolej končí zarážkou, za ní už je jen břeh */ kon?: number;
}
/** Voda bez ryb: stará bota z kaluže, mince z bazénu, sůl ze solných polí. */
export type MrtvaVoda = 'kaluz' | 'bazen' | 'sul';
export type HaldaDruh = 'halda_uhli' | 'halda_srot' | 'halda_ruina' | 'halda_med' | 'halda_polom' | 'halda_letadla';
/** Je tady celý rok voda, i když ji v zimě kryje led? Zatopená ulice se nepočítá, ta je jen po kotníky. */
export const podLedem = (E: Pick<Estate, 'voda' | 'melko'>, x: number, z: number) => {
  const v = (q: [number, number, number, number]) => x + 0.5 > q[0] && x + 0.5 < q[2] && z + 0.5 > q[1] && z + 0.5 < q[3];
  return !!E.voda?.some(v) && !E.melko?.some(v);
};
/** Silniční mosty: kde se mezi dvěma kusy téže řeky přechází po silnici. Kreslí se podle toho zábradlí a stejně se jím neprojde. */
export function mostyU(E: Pick<Estate, 'voda'>): { x0: number; x1: number; z0: number; z1: number }[] {
  const V = E.voda || [],
    o = [];
  for (const a of V)
    for (const b of V) {
      const d = b[0] - a[2];
      if (a !== b && d >= 3 && d <= 12 && Math.abs(a[1] - b[1]) <= 1) o.push({ x0: a[2], x1: b[0], z0: a[1], z1: a[3] });
    }
  return o;
}
/** Kde ulice končí u vody: odkud kam napříč a kde začíná voda. Stojí tam kus kamenného nábřeží se zábradlím. */
export function koncUlic(E: Pick<Estate, 'voda' | 'roads'>): { x0: number; x1: number; z: number }[] {
  return E.roads.flatMap(([x0, z0, x1, z1]) =>
    (E.voda || [])
      .filter(v => x1 - x0 < z1 - z0 && z0 < v[1] - 6 && Math.abs(z1 - v[1]) < 3 && v[0] < x0 && v[2] > x1)
      .map(v => ({ x0: x0 - 3, x1: x1 + 3, z: v[1] }))
  );
}
/** Přes zábradlí je vidět, ale na led se leze až u konce mostu. */
export function zabradli(E: Pick<Estate, 'voda' | 'lvl'>) {
  const L = E.lvl;
  for (const m of mostyU(E))
    for (let z = Math.round(m.z0) - 1; z <= Math.round(m.z1); z++)
      for (const x of [Math.round(m.x0), Math.round(m.x1)]) if (L.in(x, z)) L.setEdge(x, z, 'W', E_WIN);
}
/** Pod vysokými příčlemi portálu i pod křídly na sloupu se projde, plné jsou jen nohy a podstavec. */
export function podjezdy(E: Pick<Estate, 'props' | 'lvl'>) {
  const L = E.lvl;
  for (const p of E.props) {
    const d = PROPS[p.k] as PropDef;
    if (p.off || (!d.podjezd && !d.jadro)) continue;
    const { x, z, w, h } = propBox(p);
    for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) if (L.in(a, b) && !stojiV(p, a, b)) L.solid[L.i(a, b)] = L.low[L.i(a, b)] = 0;
  }
}
export const entU = (t: Tpl) => {
  if (t.osa !== undefined) return t.osa;
  const f = runs(t, 'F'),
    q = f.find(r => r.type === 'schody') || f.find(r => t.doors.includes(r.ch + '!'))!;
  return (q.a + q.b) / 2;
};
/** Leží dlaždice pod domem? Tu žádná uklizená věc neotevře, i kdyby do zdi zasahovala. */
export const podDomem = (E: Estate, x: number, z: number) =>
  E.blds.some(b => x >= b.x && z >= b.z && x < b.x + (b.dir ? b.D : b.L) && z < b.z + (b.dir ? b.L : b.D));
/** Odstraní rekvizitu ze světa (vykácený strom, rozebraný vrak). */
export const dropProp = (E: Estate, i: number) => {
  const p = E.props[i];
  if (!p || p.off) return;
  p.off = true;
  const { x, z, w, h } = propBox(p),
    L = E.lvl;
  for (let b = z; b < z + h; b++)
    for (let a = x; a < x + w; a++) if (L.in(a, b) && stojiV(p, a, b) && !podDomem(E, a, b)) L.solid[L.i(a, b)] = L.low[L.i(a, b)] = 0;
  // na místě zmizelé věci už může stát jiná: její políčka zůstanou plná
  for (const q of E.props) if (!q.off && q !== p) zaber(E, q, { x, z, w, h });
  L.boxes = L.boxes.filter(q => !(q.kind === p.k && q.x === x && q.z === z));
  E.lamps = E.lamps.filter(l => (l.od ? l.od !== p : Math.hypot(l.x - p.x, l.z - p.z) > 1.6));
};
/** Věc zabere svoje políčka; `v` = jen ta, která leží v tomhle výřezu. */
export function zaber(E: Estate, p: Prop, v?: { x: number; z: number; w: number; h: number }) {
  const d = PROPS[p.k] as PropDef;
  if (!d.solid && !d.kraje) return;
  const { x, z, w, h } = propBox(p),
    L = E.lvl;
  for (let b = Math.max(z, v?.z ?? z); b < Math.min(z + h, v ? v.z + v.h : z + h); b++)
    for (let a = Math.max(x, v?.x ?? x); a < Math.min(x + w, v ? v.x + v.w : x + w); a++)
      if (L.in(a, b) && stojiV(p, a, b)) {
        L.solid[L.i(a, b)] = 1;
        L.low[L.i(a, b)] = d.h < 1.25 ? 1 : 0;
      }
}
/** Pod čím si hra pamatuje, že věc zmizela. Co k městu přibylo později, nemá stálé pořadí a pozná se podle místa. */
export const klicVeci = (E: Estate, i: number) => (E.stale === undefined || i < E.stale ? 'p' + i : podleMista(E.props[i]));
const podleMista = (p: Prop) => `v|${p.k}|${p.x.toFixed(1)}|${p.z.toFixed(1)}`;
/** Věci, které hráč odnesl, porazil nebo rozebral, zase zmizí i z města postaveného znovu. */
export function odnes(E: Estate, gone: Record<string, number>) {
  const nove = new Map<string, number>();
  for (const [k, v] of Object.entries(gone)) {
    let i = -1;
    if (/^p\d+$/.test(k)) i = +k.slice(1) < (E.stale ?? Infinity) ? +k.slice(1) : -1;
    else if (k.startsWith('v|')) {
      if (!nove.size) E.props.forEach((p, j) => nove.set(podleMista(p), j));
      i = nove.get(k) ?? -1;
    }
    if (i >= 0) (v === 2 ? pokacProp : dropProp)(E, i);
  }
}
/** Z poraženého stromu zůstane pařez. */
export const pokacProp = (E: Estate, i: number) => {
  const p = E.props[i];
  if (!p || p.off) return;
  dropProp(E, i);
  p.off = false;
  p.k = 'parez';
  const { x, z } = propBox(p);
  if (E.lvl.in(x, z)) E.lvl.solid[E.lvl.i(x, z)] = E.lvl.low[E.lvl.i(x, z)] = 1;
};
const NAMES: Partial<Record<BK, string[]>> = {
  gastronom: ['ГАСТРОНОМ', 'МОЛОКО', 'ХЛЕБ'],
  skola: ['ШКОЛА'],
  poliklinika: ['ПОЛИКЛИНИКА'],
  kino: ['КИНО МИР', 'РОДИНА']
};
export function makeEstate(seed: number, o: { biome?: string; ruin?: number; first?: boolean } = {}): Estate {
  const r = rng(seed),
    W = 190,
    H = 150,
    sp = new Splat(W, H),
    lvl = new Level('ulice', 0, 0, W, H),
    ruin = o.ruin ?? 0.3,
    biome = BIOMES[o.biome ?? 'stred'],
    E: Estate = {
      seed,
      w: W,
      h: H,
      biome,
      blds: [],
      props: [],
      roads: [],
      lamps: [],
      splat: sp,
      lvl,
      entries: [],
      spots: [],
      home: { b: 0, sec: 1, floor: 2, flat: 1 },
      curbs: [],
      trail: [],
      heaps: []
    };
  let house = r.int(1, 6) * 2;
  const mark = (x0: number, z0: number, x1: number, z1: number, low = 0) => {
    for (let z = Math.floor(z0); z < z1; z++)
      for (let x = Math.floor(x0); x < x1; x++)
        if (lvl.in(x, z)) {
          lvl.solid[lvl.i(x, z)] = 1;
          lvl.low[lvl.i(x, z)] = low;
        }
  };
  const clear = (x0: number, z0: number, x1: number, z1: number) => {
    for (let z = Math.floor(z0); z < z1; z++) for (let x = Math.floor(x0); x < x1; x++) if (!lvl.in(x, z) || lvl.solid[lvl.i(x, z)]) return false;
    return true;
  };
  const reserved: [number, number, number, number][] = [];
  const isRes = (x0: number, z0: number, x1: number, z1: number) => reserved.some(q => x0 < q[2] && x1 > q[0] && z0 < q[3] && z1 > q[1]);
  /** Dům. */
  const B = (
    kind: BK,
    x: number,
    z: number,
    dir: 0 | 1,
    n: number,
    floors: number,
    q: { ruin?: number; top?: number[]; mosaic?: number; tpl?: Tpl[] } = {}
  ) => {
    const flats = kind === 'p5' || kind === 'p9' || kind === 'vez',
      tpl = q.tpl ?? (flats ? Array.from({ length: n }, () => pickTpl(r)) : [SPECIAL[kind]]),
      D = tpl[0].rows.length,
      L = tpl.reduce((a, t) => a + t.rows[0].length, 0),
      id = E.blds.length,
      b: Bld = {
        id,
        kind,
        x,
        z,
        dir,
        L,
        D,
        floors,
        tpl,
        secW: 16,
        seed: r.int(1, 1e9),
        ruin: q.ruin ?? Math.max(0, Math.min(1, ruin + r.f(-0.15, 0.2))),
        no: house,
        top: q.top,
        mosaic: q.mosaic,
        name: NAMES[kind] ? r.pick(NAMES[kind]!) : undefined
      };
    house += 2;
    E.blds.push(b);
    const w = dir ? D : L,
      h = dir ? L : D;
    mark(x, z, x + w, z + h);
    let U = 0;
    for (let s = 0; s < tpl.length; s++) {
      const c = U + entU(tpl[s]),
        us = [Math.floor(c) - 1, Math.floor(c)];
      if (!q.top || q.top[s] === floors || q.top[s] > 0) {
        const tiles = us.map(u => (dir ? [x + D, z + L - 1 - u] : [x + u, z + D]) as P2),
          ins = us.map(u => (dir ? [x + D - 1, z + L - 1 - u] : [x + u, z + D - 1]) as P2);
        E.entries.push({ b: id, sec: s, out: tiles[1], in: ins[1], side: dir ? 'W' : 'N', tiles, no: b.no });
      }
      U += tpl[s].rows[0].length;
    }
    // dlažba před domem a stopa sněhu/hlíny kolem
    if (dir) {
      sp.rect(x + D, z - 0.5, x + D + 2.6, z + L + 0.5, 2, 230, 0.3);
      reserved.push([x + D, z, x + D + 3, z + L]);
    } else {
      sp.rect(x - 0.5, z + D, x + L + 0.5, z + D + 2.6, 2, 230, 0.3);
      reserved.push([x, z + D, x + L, z + D + 3]);
    }
    sp.rect(x - 0.8, z - 0.8, x + w + 0.8, z + h + 0.8, 1, 120, 0.8);
    if (b.ruin > 0.55) for (let i = 0; i < 7; i++) sp.blob(x + r.f(0, w), z + h + r.f(-1, 5), r.f(2, 5), 3, 150);
    return b;
  };
  /** Rekvizita: x,z = střed; ry v násobcích 90° drží mřížku. */
  const P = (k: PropKind, x: number, z: number, ry = 0, q: { on?: boolean; broken?: boolean; free?: boolean; id?: string } = {}) => {
    const d = PROPS[k],
      sw = Math.abs(Math.round(Math.sin(ry))) === 1,
      w = sw ? d.d : d.w,
      h = sw ? d.w : d.d,
      x0 = Math.round(x - w / 2),
      z0 = Math.round(z - h / 2);
    if (!q.free && !clear(x0, z0, x0 + w, z0 + h)) return false;
    const X = x0 + w / 2,
      Z = z0 + h / 2,
      s = r.int(1, 1e9);
    if (d.solid) mark(x0, z0, x0 + w, z0 + h, d.h < 1.25 ? 1 : 0);
    const od: Prop = { k, x: X, z: Z, ry, seed: s, on: q.on, broken: q.broken };
    E.props.push(od);
    const l = LIGHTS[k];
    if (l && (q.on || k === 'barel' || k === 'ohniste'))
      E.lamps.push({
        x: X + Math.sin(ry) * (l.z || 0) + Math.cos(ry) * (l.x || 0),
        y: l.y,
        z: Z + Math.cos(ry) * (l.z || 0) - Math.sin(ry) * (l.x || 0),
        color: l.color,
        int: l.int,
        dist: l.dist,
        flicker: l.flicker,
        od
      });
    if ((d as any).box)
      lvl.boxes.push({ id: 'u' + lvl.boxes.length, kind: k, cs: d.cs, x: x0, z: z0, w, d: h, tbl: (d as any).box, seed: s, h: d.h });
    return true;
  };
  const near = (k: PropKind, x: number, z: number, R: number, n: number, ry: () => number = () => (r.int(0, 3) * Math.PI) / 2, q: any = {}) => {
    let c = 0;
    for (let t = 0; t < n * 12 && c < n; t++) {
      const X = x + r.f(-R, R),
        Z = z + r.f(-R, R),
        d = PROPS[k];
      if (isRes(X - d.w / 2, Z - d.d / 2, X + d.w / 2, Z + d.d / 2)) continue;
      if (P(k, X, Z, ry(), q)) c++;
    }
  };
  const lamp = (x: number, z: number, ry = 0, on = false) => P('lampa_ulice', x, z, ry, { on });
  const spot = (x: number, z: number, t: string) => E.spots.push({ x: Math.round(x), z: Math.round(z), t });
  const path = (...p: P2[]) => {
    const q: P2[] = [p[0]];
    for (let i = 1; i < p.length; i++) {
      const [a, b] = p[i - 1],
        [c, d] = p[i],
        n = Math.ceil(Math.hypot(c - a, d - b) / 3.5);
      for (let k = 1; k <= n; k++) q.push(k === n ? p[i] : [a + ((c - a) * k) / n + r.f(-0.7, 0.7), b + ((d - b) * k) / n + r.f(-0.7, 0.7)]);
    }
    sp.line(q, 0.95, 1, 190);
  };
  const crater = (x: number, z: number, R: number) => {
    sp.blob(x, z, R, 3, 255);
    sp.blob(x, z, R * 1.35, 1, 200);
    near('sut', x, z, R * 0.8, 5);
  };
  // ——— silnice ———
  const VX = 91,
    HZ = 65,
    AZ = 133;
  for (const [x0, z0, x1, z1] of [
    [VX, 0, VX + 8, H],
    [0, HZ, W, HZ + 8],
    [0, AZ, W, AZ + 9]
  ]) {
    sp.rect(x0, z0, x1, z1, 0, 255, 0.25);
    E.roads.push([x0, z0, x1, z1]);
    reserved.push([x0 - 1, z0 - 1, x1 + 1, z1 + 1]);
  }
  for (const [x0, z0, x1, z1] of [
    [VX - 2.4, 0, VX - 0.1, H],
    [VX + 8.1, 0, VX + 10.4, H],
    [0, HZ - 2.4, W, HZ - 0.1],
    [0, HZ + 8.1, W, HZ + 10.4],
    [0, AZ - 2.4, W, AZ - 0.1]
  ])
    sp.rect(x0, z0, x1, z1, 2, 225, 0.25);
  const cut = (a: number) => a > VX - 3 && a < VX + 11,
    cutZ = (a: number) => (a > HZ - 3 && a < HZ + 11) || (a > AZ - 3 && a < AZ + 10);
  for (let x = 0; x < W; x += 2)
    if (!cut(x + 1)) for (const z of [HZ - 0.1, HZ + 8.1, AZ - 0.1, AZ + 9.1]) if (r.ch(0.9)) E.curbs.push([x + 1, z, 1.96, 0]);
  for (let z = 0; z < H; z += 2) if (!cutZ(z + 1)) for (const x of [VX - 0.1, VX + 8.1]) if (r.ch(0.9)) E.curbs.push([x, z + 1, 1.96, 1]);
  // ——— kvartály ———
  const Q: Record<string, (X: number, Z: number) => void> = {
    dvur(X, Z) {
      const a = B('p9', X + 10, Z + 3, 0, 4, 9, { ruin: ruin * 0.8, mosaic: r.int(0, 3) });
      E.home = { b: a.id, sec: 1, floor: 2, flat: 1 };
      B('p5', X + 2, Z + 21, 1, 2, 5, { mosaic: r.int(0, 3), ruin: ruin + 0.1 });
      P('raketa', X + 44, Z + 33);
      P('houpacka', X + 53, Z + 33);
      P('piskoviste', X + 36, Z + 36);
      P('kolotoc', X + 48, Z + 41);
      P('lavicka', X + 40, Z + 27);
      P('lavicka', X + 56, Z + 28, Math.PI);
      P('klepac', X + 22, Z + 25);
      P('kontejner', X + 68, Z + 24, -Math.PI / 2);
      P('kontejner', X + 68, Z + 27, -Math.PI / 2);
      P('barel', X + 30, Z + 23, 0, { on: true });
      spot(X + 31, Z + 25, 'barel');
      spot(X + 46, Z + 37, 'hriste');
      P('nastenka', X + 24, Z + 19);
      P('zigulik', X + 30, Z + 52);
      P('zigulik', X + 36, Z + 52);
      P('vrak', X + 58, Z + 51);
      P('zigulik', X + 64, Z + 46, Math.PI / 2);
      path([X + 38, Z + 18], [X + 45, Z + 28], [X + 57, Z + 42], [X + 70, Z + 58]);
      path([X + 16, Z + 40], [X + 34, Z + 41], [X + 45, Z + 45], [X + 60, Z + 60]);
      path([X + 22, Z + 18], [X + 17, Z + 30]);
      for (let i = 0; i < 5; i++) P('trubka', X + 74, Z + 22 + i * 4, Math.PI / 2, {});
      near('briza', X + 44, Z + 38, 26, 11);
      near('topol', X + 30, Z + 44, 18, 4);
      near('ker', X + 44, Z + 36, 28, 10);
      near('pneu', X + 50, Z + 50, 14, 2);
      lamp(X + 26, Z + 19, 0, true);
      lamp(X + 58, Z + 19);
      lamp(X + 34, Z + 47, 0, false);
    },
    namesti(X, Z) {
      const k = B('kino', X + 8, Z + 6, 0, 1, 2, { ruin: ruin * 0.7 }),
        p = B('poliklinika', X + 38, Z + 5, 0, 1, 4, { ruin: ruin * 0.8 }),
        g = B('gastronom', X + 4, Z + 30, 1, 1, 1, { ruin: ruin * 0.6 });
      void k;
      void p;
      void g;
      sp.rect(X + 20, Z + 21, X + 66, Z + 52, 2, 240, 0.5);
      P('socha', X + 44, Z + 34);
      for (let i = 0; i < 4; i++) P('stan', X + 26 + i * 6, Z + 46, 0);
      P('stanek', X + 27, Z + 41);
      P('stanek', X + 34, Z + 41);
      P('stanek', X + 53, Z + 41);
      P('barel', X + 31, Z + 38, 0, { on: true });
      P('barel', X + 50, Z + 45, 0, { on: true });
      spot(X + 34, Z + 43, 'trh');
      spot(X + 40, Z + 43, 'trh');
      spot(X + 48, Z + 42, 'trh');
      P('kvas', X + 62, Z + 30);
      P('kiosek', X + 66, Z + 42);
      P('lavicka', X + 38, Z + 28);
      P('lavicka', X + 50, Z + 28);
      P('budka', X + 22, Z + 25);
      for (const x of [24, 38, 52, 66]) lamp(X + x, Z + 24, 0, x === 38);
      near('topol', X + 70, Z + 30, 10, 5);
      path([X + 44, Z + 52], [X + 44, Z + 62]);
      path([X + 20, Z + 40], [X, Z + 44], [X - 10, Z + 44]);
    },
    skola(X, Z) {
      B('skola', X + 24, Z + 5, 0, 1, 3, { mosaic: r.int(0, 3) });
      B('kotelna', X + 4, Z + 4, 0, 1, 2, { ruin: ruin * 0.6 });
      for (let x = 22; x < 74; x += 3) if (x !== 43) P('plot', X + x, Z + 44, 0, { broken: r.ch(0.25) });
      for (let z = 20; z < 44; z += 3) P('plot', X + 75, Z + z, Math.PI / 2, { broken: r.ch(0.3) });
      sp.rect(X + 48, Z + 24, X + 70, Z + 40, 1, 150, 0.5);
      P('houpacka', X + 30, Z + 26);
      P('kolotoc', X + 36, Z + 34);
      spot(X + 58, Z + 32, 'hriste');
      for (let i = 0; i < 6; i++) P('garaz', X + 5 + i * 3, Z + 34, 0);
      for (let i = 0; i < 6; i++) P('garaz', X + 5 + i * 3, Z + 47, Math.PI);
      spot(X + 12, Z + 41, 'garaze');
      sp.rect(X + 2, Z + 37, X + 24, Z + 44, 1, 220, 0.6);
      P('barel', X + 9, Z + 41, 0, { on: true });
      near('ker', X + 40, Z + 30, 20, 8);
      near('briza', X + 50, Z + 48, 18, 7);
      path([X + 40, Z + 18], [X + 43, Z + 44], [X + 44, Z + 56]);
      path([X + 14, Z + 18], [X + 22, Z + 40]);
      for (let i = 0; i < 4; i++) P('trubka', X + 20, Z + 18 + i * 4, Math.PI / 2);
    },
    zricenina(X, Z) {
      const top = r.ch(0.5) ? [9, 9, 4, 1] : [9, 6, 2, 0];
      B('p9', X + 6, Z + 4, 0, 4, 9, { ruin: 0.85, top });
      B('p5', X + 4, Z + 26, 1, 1, 5, { ruin: 0.7, mosaic: 1 });
      for (let i = 0; i < 6; i++) P('sut_velka', X + 40 + i * 5 + r.f(-1, 1), Z + 18 + r.f(0, 3), (r.int(0, 3) * Math.PI) / 2);
      P('vrtulnik', X + 54, Z + 38, 0);
      spot(X + 45, Z + 42, 'vrtulnik');
      crater(X + 34, Z + 30, 6);
      crater(X + 68, Z + 27, 5);
      crater(X + 24, Z + 46, 4);
      P('bmp', X + 70, Z + 46, Math.PI / 2);
      for (let i = 0; i < 5; i++) P('jezek', X + 62 + i * 3, Z + 53);
      P('pytle', X + 28, Z + 52);
      P('pytle', X + 31, Z + 52);
      near('panel_lezi', X + 46, Z + 26, 16, 5);
      near('sut', X + 44, Z + 26, 24, 14);
      near('topol', X + 40, Z + 44, 26, 4, undefined, { broken: true });
      path([X + 14, Z + 18], [X + 26, Z + 38], [X + 40, Z + 50], [X + 44, Z + 58]);
    },
    rady(X, Z) {
      B('p5', X + 6, Z + 4, 0, 4, 5, { mosaic: r.int(0, 3) });
      B('p5', X + 14, Z + 34, 0, 3, 5, { mosaic: r.int(0, 3), ruin: ruin + 0.2 });
      P('klepac', X + 30, Z + 24);
      P('piskoviste', X + 44, Z + 25);
      P('lavicka', X + 40, Z + 20);
      P('lavicka', X + 50, Z + 20);
      P('kontejner', X + 68, Z + 22);
      P('barel', X + 24, Z + 22, 0, { on: true });
      spot(X + 26, Z + 23, 'barel');
      P('zigulik', X + 60, Z + 50);
      P('vrak', X + 70, Z + 30, Math.PI / 2);
      near('briza', X + 38, Z + 26, 28, 9);
      near('ker', X + 38, Z + 26, 28, 8);
      path([X + 20, Z + 18], [X + 34, Z + 31], [X + 12, Z + 48], [X + 14, Z + 56]);
      path([X + 60, Z + 18], [X + 66, Z + 34], [X + 66, Z + 56]);
      lamp(X + 34, Z + 20, 0, true);
    },
    veze(X, Z) {
      for (let i = 0; i < 3; i++)
        B('vez', X + 6 + i * 24, Z + 4 + (i % 2) * 6, 0, 1, 14 - (i % 2) * 2, { mosaic: r.int(0, 3), ruin: ruin + r.f(-0.1, 0.3) });
      B('gastronom', X + 48, Z + 34, 0, 1, 1);
      P('kiosek', X + 30, Z + 40);
      P('raketa', X + 20, Z + 34);
      P('lavicka', X + 26, Z + 32);
      P('kvas', X + 38, Z + 44);
      P('zigulik', X + 60, Z + 50);
      spot(X + 34, Z + 42, 'barel');
      P('barel', X + 34, Z + 40, 0, { on: true });
      near('topol', X + 36, Z + 34, 28, 8);
      near('ker', X + 30, Z + 30, 26, 8);
      path([X + 14, Z + 18], [X + 30, Z + 36], [X + 56, Z + 48], [X + 58, Z + 58]);
      lamp(X + 24, Z + 26);
      lamp(X + 44, Z + 30);
    }
  };
  const NW: P2 = [8, 2],
    NE: P2 = [103, 2],
    SW: P2 = [8, 76],
    SE: P2 = [103, 76];
  Q.dvur(...NW);
  if (o.first) {
    Q.namesti(...NE);
    Q.skola(...SW);
    Q.zricenina(...SE);
  } else {
    const k = r.shuf(['namesti', 'skola', 'zricenina', 'rady', 'veze']);
    const need = r.pick(['namesti', 'veze']);
    const t = [need, ...k.filter(x => x !== need)];
    Q[t[0]](...NE);
    Q[t[1]](...SW);
    Q[t[2]](...SE);
  }
  // ——— ulice: vraky, lampy, zátarasy ———
  P('autobus', VX - 14, HZ + 5, 0, {});
  P('zigulik', VX + 26, HZ + 2.5);
  P('vrak', VX + 3, HZ - 22, Math.PI / 2);
  P('zigulik', VX + 6, HZ + 34, Math.PI / 2);
  P('vrak', 40, HZ + 6);
  P('zigulik', 140, HZ + 6, 0, { broken: true });
  P('bmp', VX + 3, AZ - 12, Math.PI / 2);
  for (let i = 0; i < 3; i++) P('jezek', VX + 1.5 + i * 2.6, AZ - 18);
  P('zastavka', 60, AZ - 4);
  P('zastavka', 126, HZ - 4);
  P('autobus', 150, AZ + 4);
  P('vrak', 30, AZ + 3);
  P('budka', VX - 6, HZ - 4);
  spot(62, AZ - 6, 'zastavka');
  spot(128, HZ + 2, 'silnice');
  spot(VX + 4, HZ + 4, 'silnice');
  spot(40, HZ + 3, 'silnice');
  spot(160, AZ + 2, 'silnice');
  P('trubka_brana', 24, HZ + 4, 0, {});
  for (let x = 12; x < W - 4; x += 22) {
    if (Math.abs(x - VX - 4) > 9) {
      lamp(x, HZ - 3, 0, r.ch(0.12));
      lamp(x + 9, AZ - 3.4, 0, r.ch(0.08));
    }
  }
  for (let z = 16; z < H - 20; z += 24) if (Math.abs(z - HZ - 4) > 9) lamp(VX + 10, z, -Math.PI / 2, r.ch(0.1));
  // okraje: stromy, sloupy, betonová zeď
  for (let i = 0; i < 90; i++) {
    const s = r.int(0, 3),
      x = s === 0 ? r.f(1, 7) : s === 1 ? r.f(W - 6, W - 1) : r.f(1, W - 1),
      z = s === 2 ? r.f(H - 7, H - 1) : r.f(1, H - 1);
    if (isRes(x - 1, z - 1, x + 1, z + 1)) continue;
    P(r.pick(['briza', 'topol', 'briza', 'ker'] as PropKind[]), x, z, r.f(0, 6));
  }
  for (let x = 6; x < W; x += 30) P('sloup', x, H - 3);
  for (let i = 0; i < 16; i++) {
    const x = r.f(6, W - 6),
      z = r.f(6, H - 6);
    if (!isRes(x - 2, z - 2, x + 2, z + 2)) near(r.pick(['pneu', 'ker', 'popelnice', 'sut'] as PropKind[]), x, z, 3, 1);
  }
  crater(VX + 34, HZ + 5, 4.5);
  crater(68, AZ + 5, 4);
  for (let i = 0; i < 26; i++) sp.blob(r.f(0, W), r.f(0, H), r.f(2, 6), 1, r.f(90, 170));
  // haldy surovin na dvoře: až úplně nakonec a s vlastním generátorem, ať se zbytek města nezmění
  const hr = rng(seed ^ 0x51a7),
    he = E.entries.find(e => e.b === E.home.b && e.sec === E.home.sec)!;
  for (const [k, near0] of [
    ['halda_srot', 11],
    ['halda_uhli', 13],
    ['halda_ruina', 17]
  ] as const)
    for (let t = 0; t < 1400; t++) {
      const m = t < 700 ? 2 : t < 1100 ? 1 : 0,
        R = near0 + (t / 1400) * 18,
        a = hr.f(0.12, 3.02),
        x = Math.round(he.out[0] + Math.cos(a) * R),
        z = Math.round(he.out[1] + Math.sin(a) * R);
      if (
        x > 86 ||
        z > 59 ||
        !clear(x - m, z - m, x + 3 + m, z + 3 + m) ||
        isRes(x, z, x + 3, z + 3) ||
        E.heaps.some(h => Math.hypot(h.x - x, h.z - z) < 9) ||
        E.spots.some(q => q.x > x - 2 && q.x < x + 5 && q.z > z - 2 && q.z < z + 5)
      )
        continue;
      E.heaps.push({ k, x, z });
      mark(x, z, x + 3, z + 3, 1);
      sp.blob(x + 1.5, z + 1.5, 3.4, 1, 235);
      break;
    }
  return E;
}
