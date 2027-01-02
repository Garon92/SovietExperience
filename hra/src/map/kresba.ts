// Co se kreslí nad nočním terénem: hranice, svítící kraje, koleje a vlaky, doslech, hlasy a ti, kdo za nimi jedou taky.
import { project, lomena, oblouk, obrysSvazu } from './worldmap';
import type { Cara, Pohled } from './worldmap';
import M from '../../assets/ussr.json';
import KR from '../../assets/kraje.json';
import { S, clamp, dayN, sviti } from '../core/state';
import { hash, rng } from '../core/rng';
import { CITIES } from '../data/cities';
import { HLAVNI, ST5 } from '../data/moc';
import { VEL } from '../data/hlasy';
import { AUT } from '../data/auta';
import { misto, mistoHlasu, DRUH, kMestu } from '../data/mista';
import type { Male } from '../data/mista';
import { caraUseku, jeZast, kusCary, oblouky, usekZ } from '../data/zastavky';
import { opravenaZ, velka } from '../game/zastavky';
import { IC } from '../ui/icons.gen';
import * as D from '../game/doprava';
import * as TR from '../game/trasy';
import { cilH, hl, kruh, rad, slovoH, vel, zdroje } from '../game/hlasy';
import { SLOVA } from '../game/sila';
import { zijeProblem } from '../game/moc';
import { ohrozene } from '../game/tma';
import { podilU, vlakyTed } from '../game/koleje';
import { expresyTed } from '../game/expres';
import type { VlakTed } from '../game/koleje';
import { svaz } from '../game/obchod';
import { mestaPoh } from '../game/pohlednice';

type P2 = [number, number];
type Ctx = CanvasRenderingContext2D;
/** Kraje v pořadí, ve kterém je má soubor s hranicemi. Kdo v něm není (Moskva uvnitř Středu), kreslí se kruhem. */
const PORADI = ['sever', 'stred', 'povolzi', 'ural', 'zsibir', 'vsibir', 'jakut', 'dalny', 'jih', 'ukraj', 'pobalti', 'kavkaz', 'kazach', 'asie'];
const dec = (o: number[], k = 0): P2[] => {
  const p: P2[] = [];
  let X = 0,
    Y = 0;
  for (let i = k; i < o.length; i += 2) p.push([(X += o[i]), (Y += o[i + 1])]);
  return p;
};
const poly = (L: P2[], zavri = false) => {
  const p = new Path2D();
  L.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
  if (zavri) p.closePath();
  return p;
};
const hladka = (L: P2[], p = new Path2D(), zavri = false) => {
  if (L.length < 3) return (p.addPath(poly(L)), p);
  p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < L.length - 1; i++) p.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
  const z = L[L.length - 1];
  p.lineTo(z[0], z[1]);
  if (zavri) p.closePath();
  return p;
};
// ——— tvary v kilometrech, spočítají se jednou ———
/** Pixelů na kilometr u malých pomocných obrázků celé mapy. */
const KM = 0.11,
  /** Malé plátno přes celou mapu, kreslí se do něj v kilometrech. */ platno = (f: (g: Ctx) => void) => {
    const c = document.createElement('canvas'),
      g = c.getContext('2d')!;
    c.width = Math.round((M.box[2] - M.box[0]) * KM);
    c.height = Math.round((M.box[3] - M.box[1]) * KM);
    g.setTransform(KM, 0, 0, KM, -M.box[0] * KM, -M.box[1] * KM);
    g.lineJoin = 'round';
    g.fillStyle = '#030509';
    f(g);
    return c;
  };
/** Hranice krajů jen tam, kde vedou po zemi: soubor je táhne daleko do moře. */
function naSousi(H: P2[][], U: Path2D): Path2D {
  const p = new Path2D(),
    c = platno(g => g.fill(U, 'evenodd')),
    D = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data,
    zem = ([x, y]: P2) => D[(Math.round((y - M.box[1]) * KM) * c.width + Math.round((x - M.box[0]) * KM)) * 4 + 3] > 127;
  for (const L of H) {
    const q = lomena(L),
      n = Math.max(2, Math.round(q.L / 12));
    let O: P2[] = [];
    for (let i = 0; i <= n + 1; i++) {
      const b = i <= n ? (q.at(i / n) as P2) : null;
      if (b && zem(b)) O.push([b[0], b[1]]);
      else {
        if (O.length > 1) hladka(O, p);
        O = [];
      }
    }
  }
  return p;
}
/** Co je za hranicí, je ve tmě: sousední země hned, moře se ztrácí zvolna až daleko od břehu. Malý obrázek, aby byl okraj měkký. */
function stin(U: Path2D): HTMLCanvasElement {
  const cizi = platno(g => {
    const zem = new Path2D();
    for (const r of M.land) zem.addPath(poly(dec(r), true));
    g.fill(zem);
    g.globalCompositeOperation = 'destination-out';
    g.fill(U, 'evenodd');
  });
  return platno(g => {
    g.fillRect(M.box[0], M.box[1], M.box[2] - M.box[0], M.box[3] - M.box[1]);
    g.globalCompositeOperation = 'destination-out';
    g.strokeStyle = 'rgba(0,0,0,.2)';
    const hrube = new Path2D();
    for (const r of M.ussr) hrube.addPath(poly(dec(r), true));
    for (let d = 460; d > 40; d -= 30) {
      g.lineWidth = d * 2;
      g.stroke(hrube);
    }
    g.fill(U, 'evenodd');
    g.globalCompositeOperation = 'source-over';
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 0.4;
    for (const [a, b] of [
      [0, 0],
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ])
      g.drawImage(cizi, a, b);
  });
}
interface Tvary {
  /** Svaz po skutečném břehu */ U: Path2D;
  /** jen hranice po souši; břeh si maluje terén sám */ hra: Path2D;
  /** tma za hranicí */ stin: HTMLCanvasElement;
  hr: Path2D;
  pl: Record<string, Path2D>;
  kol: Path2D;
  /** body úseku kolejí 'a|b' od a k b */ us: Record<string, P2[]>;
}
let TV: Tvary | null = null;
export function tvary(): Tvary {
  if (TV) return TV;
  const U = new Path2D();
  for (const r of obrysSvazu()) U.addPath(poly(r, true));
  const hra = new Path2D();
  for (const l of M.border) hladka(dec(l), hra);
  const hr = naSousi(
    (KR as any).hr.map((l: number[]) => dec(l)),
    U
  );
  const pl: Tvary['pl'] = {};
  (KR as any).pl.forEach((L: number[][], i: number) => {
    const p = (pl[PORADI[i]] = new Path2D());
    for (const l of L) hladka(dec(l), p, true);
  });
  const kol = new Path2D(),
    us: Tvary['us'] = {};
  for (const [a, b, , pts] of D.useky()) {
    const B: P2[] = [bod(a)];
    for (let i = 0; i < pts.length; i += 2) B.push([pts[i], pts[i + 1]]);
    B.push(bod(b));
    const L = oblouky(B);
    us[a + '|' + b] = L;
    us[b + '|' + a] = L.slice().reverse();
    hladka(L, kol);
  }
  return (TV = { U, hra, stin: stin(U), hr, pl, kol, us });
}
const BO: Record<string, P2> = {};
/** Kde místo na mapě leží (km). */
export const bod = (id: string): P2 => {
  if (BO[id]) return BO[id];
  const c = misto(id);
  if (!c) return [0, 0];
  const p = project(c.lat, c.lon);
  // malá místa má každá hra jinde
  return id.includes('~') ? p : (BO[id] = p);
};
/** Tvar kraje; malý kraj uvnitř jiného je kruh kolem svého města. */
const tvarKraje = (id: string): Path2D => {
  const T = tvary();
  if (!T.pl[id]) {
    const p = (T.pl[id] = new Path2D()),
      c = bod(HLAVNI[id] || CITIES.find(q => q.kraj === id)?.id || 'moskva');
    p.arc(c[0], c[1], 110, 0, 7);
  }
  return T.pl[id];
};
/** Cesta po kolejích přes jejich skutečné zatáčky. */
export const poTrati = (L: string[]): P2[] => {
  const o: P2[] = [];
  for (let i = 1; i < L.length; i++) {
    const [a, b] = [L[i - 1], L[i]];
    if (jeZast(a) || jeZast(b)) {
      const k = D.klicTrati(a, b),
        [m, n] = k.split('|');
      o.push(...kusCary(tvary().us[k] || caraUseku(m, n), podilU(a, k), podilU(b, k)));
    } else for (const p of tvary().us[a + '|' + b] || [bod(a), bod(b)]) o.push(p);
  }
  return o;
};
/** Po vodě se pluje přes přístavy, kde se překládá. */
export const poPristavech = (L: string[]): P2[] => L.map(m => bod(m));
const CE: Record<string, Path2D[]> = {},
  cesty = (k: string) => (CE[k] ||= [...(IC[k] || '').matchAll(/ d="([^"]+)"/g)].map(q => new Path2D(q[1])));
/** Ikona v plátně. */
export function ikona(x: Ctx, k: string, px: number, py: number, v: number, barva: string) {
  x.save();
  x.translate(px - v / 2, py - v / 2);
  x.scale(v / 512, v / 512);
  x.fillStyle = barva;
  for (const p of cesty(k)) x.fill(p);
  x.restore();
}
/** Pražce přes koleje: díky nim trať na mapě vypadá jako trať, ne jako silnice. Jen v tom, co je zrovna vidět. */
const KRAB: Record<string, [number, number, number, number]> = {};
function prazce(x: Ctx, v: Pohled, px: number, jen: string[] | null, barva: string) {
  if (/,0(\.0+)?\)$/.test(barva)) return;
  const us = tvary().us;
  x.strokeStyle = barva;
  x.lineWidth = 6 * px;
  x.setLineDash([1.2 * px, 7.4 * px]);
  for (const k of jen || Object.keys(us)) {
    const U = us[k];
    if (!U) continue;
    const b = (KRAB[k] ||= [
      Math.min(...U.map(p => p[0])),
      Math.min(...U.map(p => p[1])),
      Math.max(...U.map(p => p[0])),
      Math.max(...U.map(p => p[1]))
    ]);
    if (v.X(b[2]) < -9 || v.Y(b[3]) < -9 || v.X(b[0]) > v.W + 9 || v.Y(b[1]) > v.H + 9) continue;
    if (!jen && S.trate?.includes(k)) continue;
    x.stroke(hladka(U));
  }
  x.setLineDash([]);
}
/** Kde stojí hráčova auta, sáně a vlaky, když nejsou u něj: [místo, ikona]. */
const vozyJinde = () => {
  const M = new Map<string, string>();
  for (const a of S.auta || []) if (a.kde !== S.city && !a.trasa && !a.vrak && !M.has(a.kde)) M.set(a.kde, AUT[a.t].ic);
  return M;
};
/** Tmavý žeton s ikonou: jediný odznak, který mapa zná. Barva říká, jestli svítí, volá, nebo hrozí. */
function zeton(x: Ctx, k: string, X: number, Y: number, r: number, barva: string, a = 1) {
  x.globalAlpha = a;
  x.beginPath();
  x.arc(X, Y, r, 0, 7);
  x.fillStyle = 'rgba(12,11,9,.9)';
  x.fill();
  x.lineWidth = 1.4;
  x.strokeStyle = barva;
  x.stroke();
  ikona(x, k, X, Y, r * 1.36, barva);
  x.globalAlpha = 1;
}
const ZAR = '#ffb454',
  ZAR2 = '#ffd590',
  ZLE = '#ff8a66';

// ——— doslech: obrys všech kruhů dohromady ———
interface Obl {
  x: number;
  y: number;
  r: number;
  a: number;
  b: number;
  /** slabší: jen svítící město */ m: boolean;
}
/** Kruhy, které se překrývají, splynou v jeden obrys. */
export function obrys(Z: [number, number, number, boolean][]): Obl[] {
  const o: Obl[] = [],
    n = 120;
  Z.forEach(([x, y, r, m], i) => {
    let od = -1;
    const volno = (k: number) => {
        const a = (k / n) * Math.PI * 2,
          X = x + Math.cos(a) * r,
          Y = y + Math.sin(a) * r;
        return !Z.some(([p, q, s], j) => j !== i && (p - X) ** 2 + (q - Y) ** 2 < (s * 0.998) ** 2 && !(j > i && p === x && q === y && s === r));
      },
      V = Array.from({ length: n }, (_, k) => volno(k)),
      uhel = (k: number) => (k / n) * Math.PI * 2;
    if (V.every(Boolean)) return void o.push({ x, y, r, a: 0, b: Math.PI * 2, m });
    const z = V.indexOf(false);
    if (z < 0) return;
    for (let k = 1; k <= n; k++) {
      const v = V[(z + k) % n];
      if (v && od < 0) od = z + k;
      if (!v && od >= 0) {
        if (z + k - od > 1) o.push({ x, y, r, a: uhel(od - 0.5), b: uhel(z + k - 0.5), m });
        od = -1;
      }
    }
  });
  return o;
}

// ——— hlasy na mapě ———
export interface HlasM {
  id: string;
  p: P2;
  /** poloměr kruhu, když se neví přesně (km) */ r: number;
  ic: string;
  velky: boolean;
  /** 1 zvládneš, 0 těsně, −1 ještě ne */ k: number;
  /** kudy jezdí */ trasa?: P2[];
  /** kdo tam jede taky: po čem a kolik toho má za sebou */ rival?: { c: Cara; t: number };
}
/** Hlasy, o kterých hráč ví odkud volají, aspoň přibližně. */
export function hlasyNaMape(): HlasM[] {
  const o: HlasM[] = [];
  for (const h of hl().L) {
    const v = vel(h.id);
    if (!v || !h.st) continue;
    const q = kruh(h),
      m = q ? q.m : v.trasa ? rad(v, 1)[0].m : h.m,
      b = bod(m),
      p: P2 = q ? [b[0] + q.dx, b[1] + q.dz] : b;
    let rival: HlasM['rival'];
    if (h.r != null && h.r > S.t && !q) {
      // odkud vyjel, to se neví; na mapě se ukáže, až když je kus před cílem
      const r = rng(hash(h.id + 'rival' + S.seed)),
        a = r() * 6.283,
        d = 260 + r() * 420,
        z0 = (h.od - 1) * 1440 + 1080,
        od = CITIES.reduce(
          (x, c) => {
            const w = bod(c.id),
              e = Math.hypot(w[0] - b[0] - Math.cos(a) * d, w[1] - b[1] - Math.sin(a) * d);
            return e < x[1] && c.id !== kMestu(h.m) ? ([c.id, e] as [string, number]) : x;
          },
          ['', 1e9] as [string, number]
        )[0];
      rival = { c: oblouk(bod(od), b), t: clamp((S.t - z0) / Math.max(60, h.r - z0), 0.02, 0.98) };
    }
    o.push({ id: h.id, p, r: q ? q.r : 0, ic: v.ic, velky: !v.maly, k: SLOVA[slovoH(h)].k, trasa: v.trasa?.map(bod), rival });
  }
  return o;
}
export const barvaH = (k: number) => (k < 0 ? '#ff9d86' : '#ffd58a');

export interface Vrstvy {
  pod(x: Ctx, v: Pohled): void;
  nad(x: Ctx, v: Pohled): void;
  /** Znovu si přečte svět: přibyl hlas, změnil se doslech. */ obnov(): void;
  /** kruhy doslechu [x, y, r] v km */ dosah(): number[][];
  hlasy: HlasM[];
  /** který hlas zrovna hraje z přijímače ('' žádný, 'moskva') */ ladi: string;
  /** přiběhl hlas: od kterého bodu a kdy */ chyceno: { p: P2; t: number } | null;
  /** na co ukazuje karta vlevo */ ukaz: string;
  /** kolik je z doslechu vidět 0–1 (první večer se teprve rozlévá) */ rust: number;
  /** ceny: město, text, barva pozadí, šířka */ cenovky: (s: number) => { m: string; t: string; b: string; f: string; a: number; w: number }[];
  /** odstup cenovky pod městem */ podM: (m: string) => number;
  /** jen hlasy a doslech, ostatní vrstvy počkají */ ticho: boolean;
  /** hráč si nechal ukázat Velkou cestu */ velka: boolean;
}
/** Po kolika milisekundách se vlaky přepočítají a kolik herních minut na mapě uteče za jednu. */
const KUS = 400,
  HODIN = 0.012;
/** Kresba nad terénem. Drží si, co se během otevřené mapy nemění. */
export function vrstvy(mala: Male[], cile: () => Set<string>): Vrstvy {
  const T = tvary(),
    E = svaz(),
    /** karavany: největší toky dne kolem míst, která hráč zná */ toky = [...E.toky]
      .filter(t => [t.a, t.b].some(i => !!S.cenik?.[CITIES[i].id] || sviti(CITIES[i].id)))
      .slice(0, 34);
  let L: Obl[] = [],
    Z: [number, number, number, boolean][] = [],
    TM: ReturnType<typeof ohrozene> = [];
  /** Vlaky podle jízdního řádu: dvě polohy chvilku od sebe, mezi nimi se jede plynule. Pro trasy se hledá cesta, tak ne každý snímek. */
  let VL: [VlakTed[], Map<VlakTed, VlakTed>] = [[], new Map()],
    vlOd = 0,
    vlT = -1e9,
    vlK = 0;
  const LC: Record<string, Cara> = {},
    jizda = (now: number) => {
      vlOd ||= now;
      if (now - vlT > KUS) {
        const t = S.t + (now - vlOd) * HODIN,
          A = [...vlakyTed(t), ...expresyTed(t)],
          B = [...vlakyTed(t + KUS * HODIN), ...expresyTed(t + KUS * HODIN)];
        VL = [A, new Map(A.flatMap((q, i) => (B[i]?.a === q.a && B[i].b === q.b ? [[q, B[i]] as const] : [])))];
        vlT = now;
      }
      vlK = clamp((now - vlT) / KUS);
    };
  const kr: [Path2D, number, boolean][] = [],
    svetKraje = () => {
      kr.length = 0;
      const n: Record<string, [number, number]> = {};
      for (const c of CITIES) {
        const q = (n[c.kraj] ||= [0, 0]);
        q[1]++;
        if (sviti(c.id)) q[0]++;
      }
      for (const [k, [a, b]] of Object.entries(n)) if (a) kr.push([tvarKraje(k), a / b, !!S.moc.kraje[k]]);
    };
  let vkP: [Path2D, Path2D] | null = null;
  /** Velká cesta: [co chybí, co svítí]. */
  const VK = () => {
    if (vkP) return vkP;
    const c = velka(),
      o: [Path2D, Path2D] = [new Path2D(), new Path2D()],
      ne = new Set((c?.chybi || []).map(q => D.klicTrati(q[0], q[1])).concat((c?.mosty || []).map(usekZ)));
    for (let i = 1; i < (c?.L.length || 0); i++) {
      const k = D.klicTrati(c!.L[i - 1], c!.L[i]);
      if (T.us[k]) hladka(T.us[k], o[ne.has(k) ? 0 : 1]);
    }
    return (vkP = o);
  };
  const v0: Vrstvy = {
    hlasy: [],
    ladi: '',
    chyceno: null,
    ukaz: '',
    rust: 1,
    ticho: false,
    velka: false,
    cenovky: () => [],
    podM: () => 12,
    dosah: () => Z.map(q => [q[0], q[1], q[2] * v0.rust]),
    obnov() {
      v0.hlasy = hlasyNaMape();
      const m = new Map<string, [number, number, number, boolean]>();
      for (const z of zdroje()) {
        const p = bod(z.m),
          q = m.get(z.m);
        if (!q || q[2] < z.r) m.set(z.m, [p[0], p[1], z.r, z.k === 'mesto']);
      }
      Z = [...m.values()];
      L = obrys(Z);
      TM = ohrozene();
      vkP = null;
      svetKraje();
    },
    pod(x, v) {
      const px = 1 / v.s,
        svet = () => x.setTransform(v.D * v.s, 0, 0, v.D * v.s, v.D * (v.cx - v.x * v.s), v.D * (v.cy - v.y * v.s)),
        obr = () => x.setTransform(v.D, 0, 0, v.D, 0, 0);
      svet();
      x.lineJoin = x.lineCap = 'round';
      x.globalAlpha = 0.62;
      x.drawImage(T.stin, M.box[0], M.box[1], M.box[2] - M.box[0], M.box[3] - M.box[1]);
      x.globalAlpha = 1;
      // kraj, kde se svítí, drží teplo; celý rozsvícený má zlatý lem
      if (kr.length) {
        x.save();
        x.clip(T.U, 'evenodd');
        x.globalCompositeOperation = 'lighter';
        for (const [p, q, cely] of kr) {
          x.fillStyle = `rgba(255,158,66,${(cely ? 0.115 : 0.018 + 0.07 * q).toFixed(3)})`;
          x.fill(p);
          if (!cely) continue;
          x.lineWidth = 7 * px;
          x.strokeStyle = 'rgba(255,160,70,.10)';
          x.stroke(p);
          x.lineWidth = 1.4 * px;
          x.strokeStyle = 'rgba(255,205,130,.55)';
          x.stroke(p);
        }
        x.globalCompositeOperation = 'source-over';
        x.restore();
      }
      x.strokeStyle = 'rgba(190,205,225,.13)';
      x.lineWidth = 1.1 * px;
      x.setLineDash([5 * px, 6 * px]);
      x.stroke(T.hr);
      x.setLineDash([]);
      x.strokeStyle = 'rgba(255,220,170,.24)';
      x.lineWidth = 1.1 * px;
      x.stroke(T.hra);
      x.strokeStyle = 'rgba(205,190,160,.2)';
      x.lineWidth = 1.1 * px;
      x.stroke(T.kol);
      prazce(x, v, px, null, `rgba(214,196,164,${(0.32 * clamp((v.s - 0.3) * 4)).toFixed(3)})`);
      x.globalCompositeOperation = 'lighter';
      // kudy hráč putoval: tenká teplá stopa mezi městy
      for (const k of S.pout || []) {
        const [a, b] = k.split('|').map(bod);
        if (!a || !b) continue;
        x.beginPath();
        x.moveTo(a[0], a[1]);
        x.quadraticCurveTo((a[0] + b[0]) / 2 + (b[1] - a[1]) * 0.07, (a[1] + b[1]) / 2 - (b[0] - a[0]) * 0.07, b[0], b[1]);
        x.strokeStyle = 'rgba(255,150,60,.07)';
        x.lineWidth = 6 * px;
        x.stroke();
        x.strokeStyle = 'rgba(255,196,128,.34)';
        x.lineWidth = 1.2 * px;
        x.stroke();
      }
      // opravené koleje svítí
      const op = S.trate || [];
      for (const k of op) {
        const U = T.us[k];
        if (!U) continue;
        const p = hladka(U);
        x.strokeStyle = 'rgba(255,150,60,.13)';
        x.lineWidth = 8 * px;
        x.stroke(p);
        x.strokeStyle = 'rgba(255,205,135,.78)';
        x.lineWidth = 1.6 * px;
        x.stroke(p);
      }
      prazce(x, v, px, op, `rgba(255,205,135,${(0.7 * clamp((v.s - 0.22) * 5)).toFixed(3)})`);
      // kudy povede světlo přes celou zemi: co chybí, je zatím jen tečkované
      if (op.length || v0.velka) {
        x.setLineDash([1.5 * px, 7 * px]);
        x.strokeStyle = `rgba(255,205,135,${v0.velka ? 0.85 : 0.3})`;
        x.lineWidth = (v0.velka ? 2.6 : 1.9) * px;
        x.stroke(VK()[0]);
        x.setLineDash([]);
        if (v0.velka) {
          x.strokeStyle = 'rgba(255,190,100,.2)';
          x.lineWidth = 14 * px;
          x.stroke(VK()[1]);
          x.strokeStyle = 'rgba(255,226,170,.95)';
          x.lineWidth = 2.6 * px;
          x.stroke(VK()[1]);
        }
      }
      // přehrazený nebo zapadlý úsek
      for (const z of S.zatar || []) {
        const U = T.us[z.k];
        if (!U) continue;
        x.strokeStyle = z.t === 'zavej' ? 'rgba(150,200,255,.8)' : 'rgba(255,96,70,.8)';
        x.lineWidth = 2.4 * px;
        x.stroke(hladka(U));
      }
      obr();
      // vedení mezi rozsvícenými městy: studené světlo, co běží po drátech
      for (const [k, od] of Object.entries(S.moc.ved)) {
        const a = bod(od),
          b = bod(k),
          zi = sviti(k);
        x.strokeStyle = zi ? 'rgba(140,200,255,.42)' : 'rgba(140,170,200,.2)';
        x.lineWidth = 1.4;
        x.setLineDash([2, 6]);
        x.lineDashOffset = zi ? -v.now / 45 : 0;
        x.beginPath();
        x.moveTo(v.X(a[0]), v.Y(a[1]));
        x.lineTo(v.X(b[0]), v.Y(b[1]));
        x.stroke();
      }
      x.setLineDash([]);
      if (!v0.ticho) {
        // karavany: teplé tečky, svět žije i bez hráče
        for (const t of toky) {
          const a = bod(CITIES[t.a].id),
            b = bod(CITIES[t.b].id),
            d = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1,
            q = (v.now / (9000 + d * 26) + ((t.a * 37 + t.b * 91 + t.k * 13) % 100) / 100) % 1;
          svetylko(
            x,
            v,
            a[0] + (b[0] - a[0]) * q,
            a[1] + (b[1] - a[1]) * q,
            (b[0] - a[0]) / d,
            (b[1] - a[1]) / d,
            Math.min(1, q * 8, (1 - q) * 8) * 0.6
          );
        }
        // vlaky: tam, kde podle jízdního řádu zrovna jsou; dokud se hráč dívá, popojedou
        jizda(v.now);
        for (const q of VL[0]) {
          const k = q.a + '|' + q.b,
            U = T.us[k],
            d = VL[1].get(q);
          if (U) vlak(x, v, (LC[k] ||= lomena(U)), d ? q.t + (d.t - q.t) * vlK : q.t, q.kind);
        }
      }
      x.globalCompositeOperation = 'source-over';
      // doslech dýchá: tečkovaný obrys toho, kam až je slyšet
      const dy = 1 + 0.0085 * Math.sin(v.now / 1250);
      x.setLineDash([2, 7]);
      for (const q of L) {
        const r = q.r * v.s * dy * v0.rust,
          X = v.X(q.x),
          Y = v.Y(q.y);
        if (X + r < 0 || Y + r < 0 || X - r > v.W || Y - r > v.H) continue;
        x.lineDashOffset = -v.now / 170;
        x.lineWidth = q.m ? 1.3 : 2;
        x.strokeStyle = q.m ? 'rgba(255,205,130,.26)' : 'rgba(255,213,138,.5)';
        x.beginPath();
        x.arc(X, Y, r, q.a, q.b);
        x.stroke();
      }
      x.setLineDash([]);
    },
    nad(x, v) {
      if (!v0.ticho) {
        // moje trasy a kde na nich auto zrovna je
        for (const t of TR.trasy()) {
          const A = TR.autoT(t),
            K = A && AUT[A.t].kudy === 'koleje' ? D.poKolejich(t.a, t.b)?.L : null,
            c = K ? lomena(poTrati(K)) : oblouk(bod(t.a), bod(t.b)),
            st = (t.stoji || 0) > dayN(),
            n = clamp(Math.round((c.L * v.s) / 14), 2, 90);
          x.strokeStyle = st ? 'rgba(255,138,102,.6)' : 'rgba(255,214,140,.55)';
          x.lineWidth = 1.7;
          x.setLineDash([7, 6]);
          x.lineDashOffset = (-v.now / 70) * t.smer;
          x.beginPath();
          for (let i = 0; i <= n; i++) {
            const p = c.at(i / n);
            x.lineTo(v.X(p[0]), v.Y(p[1]));
          }
          x.stroke();
          x.setLineDash([]);
          const p = c.at(t.p);
          zeton(x, st ? 'skull' : A ? AUT[A.t].ic : 'truck', v.X(p[0]), v.Y(p[1]), 11, st ? ZLE : ZAR2);
        }
        // malá místa: ukážou se až zblízka, a až když odstoupí od svého města
        const zm = clamp((v.s - 0.42) * 5);
        // opravená zastávka svítí na trati i z dálky
        if (zm < 0.98)
          for (const id of Object.keys(S.zast || {})) {
            const p = bod(id);
            x.globalAlpha = 1 - zm;
            x.fillStyle = '#ffe2a6';
            x.beginPath();
            x.arc(v.X(p[0]), v.Y(p[1]), 2.3, 0, 7);
            x.fill();
            x.globalAlpha = 1;
          }
        if (zm > 0.02)
          for (const m of mala) {
            const p = bod(m.id),
              X = v.X(p[0]),
              Y = v.Y(p[1]);
            if (X < -20 || Y < -20 || X > v.W + 20 || Y > v.H + 20 || v0.hlasy.some(h => !h.r && h.p[0] === p[0] && h.p[1] === p[1])) continue;
            const o = bod(kMestu(m.id)),
              a = zm * clamp((Math.hypot(o[0] - p[0], o[1] - p[1]) * v.s - 23) / 7);
            if (a > 0.02) zeton(x, DRUH[m.typ].ic, X, Y, 9.5, opravenaZ(m.id) ? ZAR2 : S.cities[m.id] ? '#b3a67f' : '#8fa0b0', a);
          }
        // opravené vysílače
        for (const k of hl().pre)
          if (VEL['vys_' + k]) {
            const p = bod(mistoHlasu('vys_' + k)),
              X = v.X(p[0]),
              Y = v.Y(p[1]);
            for (let i = 0; i < 2; i++) {
              const u = (v.now / 2600 + i / 2) % 1;
              kruzek(x, X, Y, 12 + u * 15, 1.2, ZAR2, 0.4 * (1 - u));
            }
            zeton(x, 'vysilac', X, Y, 11, ZAR2);
          }
        for (const s of S.moc.st) {
          const p = bod(s.m);
          zeton(x, s.hotovo ? ST5[s.id].ic : 'jerab', v.X(p[0]) + 17, v.Y(p[1]) - 14, 11, s.hotovo ? ZAR2 : '#b3a67f');
        }
        // tvoje vozy, které zůstaly stát jinde
        for (const [m, i] of vozyJinde()) {
          const p = bod(m);
          if (p) zeton(x, i, v.X(p[0]) - 17, v.Y(p[1]) + 14, 11, ZAR2);
        }
        // kde se nejezdí: zátaras nebo závěj
        for (const z of S.zatar || []) {
          const p = bod(z.z);
          zeton(
            x,
            z.t === 'zavej' ? 'zavej' : 'zavora',
            v.X(p[0]),
            v.Y(p[1]) - 22 - 2.5 * Math.abs(Math.sin(v.now / 420)),
            11,
            z.t === 'zavej' ? '#a9d2ff' : ZLE
          );
        }
        // v depu prý stojí stará pára nebo odstavený diesel; kdo tam byl, ten už ví
        for (const m of [...(S.depa || []), ...D.dieselDoslech().map(a => a.kde)])
          if (!S.cities[m]) {
            const p = bod(m);
            zeton(x, 'train', v.X(p[0]) + 17, v.Y(p[1]) - 14, 11, ZAR);
          }
        // vrak, který hráč našel a jde spravit
        for (const m of new Set(D.vrakyJinde().map(a => a.kde))) {
          const p = bod(m);
          zeton(x, 'wrench', v.X(p[0]) + 17, v.Y(p[1]) - 14, 11, '#d8a36a');
        }
        for (const m of new Set(zijeProblem().map(q => q.m))) {
          const p = bod(m);
          zeton(x, 'threat', v.X(p[0]) - 17, v.Y(p[1]) - 14 - 2.5 * Math.abs(Math.sin(v.now / 380)), 11, ZLE);
        }
        // komu hráč z rádia něco slíbil
        for (const u of S.ukoly || [])
          if (u.hl) {
            const p = bod(u.mesto);
            zeton(x, u.ic, v.X(p[0]) - 17, v.Y(p[1]) - 14, 11, ZAR2);
          }
        // odkud je pohlednice, kterou hráč drží, a ještě tam nestál; teple svítí místo, které vyfotil za tmy a teď už se tam svítí
        for (const q of mestaPoh()) {
          const p = bod(q.m);
          zeton(x, 'foto', v.X(p[0]) + 17, v.Y(p[1]) + 14, 11, q.znovu ? ZAR2 : '#d8c396');
        }
        // na koho sahá tma, kolem toho se stahuje; kde už zhaslo, tam zbyl jen měsíc
        for (const o of TM) {
          const p = bod(o.m),
            X = v.X(p[0]),
            Y = v.Y(p[1]);
          if (o.stav === 'hrozi' && o.p < 100)
            for (const k of [0, 0.5]) {
              const u = (v.now / 2600 + k) % 1;
              kruzek(x, X, Y, 30 - u * 22, 2, ZLE, 0.75 * Math.sin(u * Math.PI));
            }
          const cuka = o.stav === 'hrozi' && Math.sin(v.now / 90) * Math.sin(v.now / 217) > 0.55;
          zeton(x, o.stav === 'tma' ? 'moon' : 'bulb', X - 17, Y + 14, 11, o.stav === 'tma' ? '#9fb2cc' : cuka ? '#6b4a3a' : ZLE);
        }
        // světla, která hráč viděl pod křídlem: ví kde, neví co
        for (const [lon, lat] of S.svetla || []) {
          const p = project(lat, lon),
            X = v.X(p[0]),
            Y = v.Y(p[1]);
          kruzek(x, X, Y, 15, 1.2, ZAR, 0.22 + 0.14 * Math.sin(v.now / 900));
          zeton(x, 'bulb', X, Y, 9.5, ZAR, 0.75);
        }
        // zakázky a svěření lidé
        for (const id of cile()) {
          const p = bod(id);
          zeton(x, 'papir', v.X(p[0]), v.Y(p[1]) - 24 - 3 * Math.abs(Math.sin(v.now / 520)), 11, ZAR);
        }
      }
      // hlasy: kruhy na vodě tam, odkud volají
      for (const h of v0.hlasy) hlasek(x, v, h, v0.ladi === h.id || v0.ukaz === h.id);
      if (v0.ladi === 'moskva' || v0.ukaz === 'moskva') {
        const p = bod('moskva'),
          X = v.X(p[0]),
          Y = v.Y(p[1]);
        for (let i = 0; i < 3; i++) {
          const u = (v.now / 3600 + i / 3) % 1;
          kruzek(x, X, Y, 8 + u * 64, 1.6, '#d5e2f6', 0.55 * (1 - u) ** 1.4);
        }
      }
      // hlas doběhl: od něj se žene vlna až k hráči
      const c = v0.chyceno;
      if (c) {
        const t = (v.now - c.t) / 2300;
        if (t >= 1) v0.chyceno = null;
        else if (t > 0) {
          const a = bod(S.city),
            d = Math.hypot(a[0] - c.p[0], a[1] - c.p[1]) * v.s,
            X = v.X(c.p[0]),
            Y = v.Y(c.p[1]);
          for (let i = 0; i < 3; i++) {
            const u = t * 1.25 - i * 0.11;
            if (u > 0 && u < 1) kruzek(x, X, Y, 6 + (1 - (1 - u) ** 2) * Math.max(80, d), 2.4 - i * 0.6, ZAR2, 0.6 * (1 - u) * (1 - i * 0.28));
          }
        }
      }
      // ceny vybraného zboží
      x.font = "400 13px 'Russo One'";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (const q of v0.cenovky(v.s)) {
        const p = bod(q.m),
          X = v.X(p[0]),
          Y = v.Y(p[1]) + v0.podM(q.m);
        if (X < -30 || Y < -10 || X > v.W + 30 || Y > v.H + 10) continue;
        x.globalAlpha = q.a;
        x.fillStyle = q.b;
        x.beginPath();
        x.roundRect(X - q.w / 2, Y - 9, q.w, 18, 3);
        x.fill();
        x.fillStyle = q.f;
        x.fillText(q.t, X, Y + 1);
        x.globalAlpha = 1;
      }
    }
  };
  v0.obnov();
  return v0;
}
const kruzek = (x: Ctx, X: number, Y: number, r: number, w: number, c: string, a: number) => {
  if (a <= 0.01) return;
  x.globalAlpha = a;
  x.lineWidth = w;
  x.strokeStyle = c;
  x.beginPath();
  x.arc(X, Y, r, 0, 7);
  x.stroke();
  x.globalAlpha = 1;
};
/** Tečka se světlem před sebou a krátkou stopou za sebou. */
function svetylko(x: Ctx, v: Pohled, a: number, b: number, dx: number, dy: number, u: number) {
  const X = v.X(a),
    Y = v.Y(b);
  if (u <= 0 || X < -9 || Y < -9 || X > v.W + 9 || Y > v.H + 9) return;
  const l = clamp(70 * v.s, 4, 16);
  x.strokeStyle = `rgba(255,190,110,${0.24 * u})`;
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(X - dx * l, Y - dy * l);
  x.lineTo(X, Y);
  x.stroke();
  x.fillStyle = `rgba(255,214,150,${u})`;
  x.beginPath();
  x.arc(X, Y, 1.4, 0, 7);
  x.fill();
}
/** Vlak: reflektor vpředu a řádka oken za ním, ohýbá se s tratí. */
function vlak(x: Ctx, v: Pohled, c: Cara, t: number, kind: VlakTed['kind']) {
  const p = c.at(t),
    X = v.X(p[0]),
    Y = v.Y(p[1]);
  if (X < -60 || Y < -60 || X > v.W + 60 || Y > v.H + 60) return;
  const s = c.smer(t),
    G = x.createRadialGradient(X, Y, 0, X + s[0] * 9, Y + s[1] * 9, 26);
  G.addColorStop(0, `rgba(255,226,170,${kind === 'nakladni' ? 0.34 : kind === 'muj' || kind === 'expres' ? 0.8 : 0.55})`);
  G.addColorStop(1, 'rgba(255,180,90,0)');
  x.fillStyle = G;
  x.beginPath();
  x.arc(X + s[0] * 9, Y + s[1] * 9, 26, 0, 7);
  x.fill();
  const krok = clamp(v.s * 26, 4, 8) / v.s / c.L,
    n = kind === 'nakladni' ? 11 : kind === 'expres' ? 9 : 6;
  for (let i = 0; i < n; i++) {
    const q = c.at(t - i * krok);
    if (t - i * krok < 0) break;
    // osobní vlak má rozsvícená okna, nákladní jen lampu vpředu a tmavé vagony, tvůj svítí nejvíc
    x.fillStyle = !i
      ? '#fff3d0'
      : kind === 'nakladni'
        ? 'rgba(150,138,118,.8)'
        : kind === 'expres'
          ? `rgba(255,112,84,${1 - i * 0.06})`
          : kind === 'muj'
            ? `rgba(255,190,80,${1 - i * 0.08})`
            : `rgba(255,200,120,${0.85 - i * 0.1})`;
    x.beginPath();
    x.arc(v.X(q[0]), v.Y(q[1]), i ? (kind === 'nakladni' ? 1.3 : kind === 'expres' ? 1.9 : 1.5) : kind === 'expres' ? 2.8 : 2.3, 0, 7);
    x.fill();
  }
}
/** Jeden hlas: kde volá, jak je to jisté a jestli na to hráč stačí. */
function hlasek(x: Ctx, v: Pohled, h: HlasM, hraje: boolean) {
  const X = v.X(h.p[0]),
    Y = v.Y(h.p[1]),
    b = barvaH(h.k),
    f = (hash(h.id) % 97) / 97;
  if (h.trasa && hraje) {
    // kudy se jezdí: tečkovaně, ať je vidět, kde na něj počkat
    x.setLineDash([1.5, 7]);
    x.lineCap = 'round';
    x.lineWidth = 2;
    x.strokeStyle = 'rgba(255,213,138,.6)';
    x.beginPath();
    for (const p of h.trasa) x.lineTo(v.X(p[0]), v.Y(p[1]));
    x.stroke();
    x.setLineDash([]);
    for (const p of h.trasa) kruzek(x, v.X(p[0]), v.Y(p[1]), 4, 1.4, b, 0.75);
  }
  if (h.rival) {
    const c = h.rival.c,
      t = h.rival.t,
      p = c.at(t),
      s = c.smer(t);
    x.setLineDash([4, 6]);
    x.lineWidth = 1.5;
    x.strokeStyle = `rgba(255,138,102,${hraje ? 0.7 : 0.4})`;
    x.beginPath();
    for (let i = 0; i <= 24; i++) {
      const q = c.at(t + ((1 - t) * i) / 24);
      x.lineTo(v.X(q[0]), v.Y(q[1]));
    }
    x.stroke();
    x.setLineDash([]);
    const px = v.X(p[0]),
      py = v.Y(p[1]),
      G = x.createRadialGradient(px, py, 0, px, py, 24);
    G.addColorStop(0, 'rgba(255,190,150,.6)');
    G.addColorStop(1, 'rgba(255,120,80,0)');
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = G;
    x.beginPath();
    x.moveTo(px, py);
    x.arc(px, py, 24, Math.atan2(s[1], s[0]) - 0.42, Math.atan2(s[1], s[0]) + 0.42);
    x.fill();
    x.globalCompositeOperation = 'source-over';
    zeton(x, 'stopy2', px, py, 8, ZLE);
  }
  if (h.r) {
    // neví se přesně: měkký kruh, ve kterém to někde je
    const r = Math.max(16, h.r * v.s) * (1 + 0.012 * Math.sin(v.now / 900 + f * 6)),
      G = x.createRadialGradient(X, Y, 0, X, Y, r);
    G.addColorStop(0, `rgba(255,190,100,${hraje ? 0.2 : 0.12})`);
    G.addColorStop(0.75, `rgba(255,170,80,${hraje ? 0.09 : 0.05})`);
    G.addColorStop(1, 'rgba(255,160,70,0)');
    x.fillStyle = G;
    x.beginPath();
    x.arc(X, Y, r, 0, 7);
    x.fill();
    x.setLineDash([3, 8]);
    x.lineDashOffset = v.now / 95;
    kruzek(x, X, Y, r, hraje ? 2 : 1.5, b, hraje ? 0.85 : 0.55);
    x.setLineDash([]);
    for (let i = 0; i < 2; i++) {
      const u = (v.now / 2600 + f + i / 2) % 1;
      kruzek(x, X, Y, 4 + u * (r - 4), 1.4, b, (hraje ? 0.5 : 0.28) * (1 - u));
    }
  } else {
    const R = hraje ? 46 : h.velky ? 27 : 17,
      T = hraje ? 1700 : 2100;
    for (let i = 0; i < (hraje ? 3 : 2); i++) {
      const u = (v.now / T + f + i / (hraje ? 3 : 2)) % 1;
      kruzek(x, X, Y, (h.velky ? 12 : 8) + u * R, hraje ? 2.3 : 1.7, b, 0.85 * (1 - u) ** 1.25);
    }
  }
  const G = x.createRadialGradient(X, Y, 0, X, Y, h.velky ? 26 : 18);
  G.addColorStop(0, 'rgba(255,190,104,.55)');
  G.addColorStop(1, 'rgba(255,150,60,0)');
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = G;
  x.beginPath();
  x.arc(X, Y, h.velky ? 26 : 18, 0, 7);
  x.fill();
  x.globalCompositeOperation = 'source-over';
  zeton(x, h.ic, X, Y, h.velky ? 12.5 : 9.5, b);
}
/** Kam se dá na mapě za hlasem kliknout: střed žetonu, u kruhu celý kruh. */
export const hlasPod = (H: HlasM[], v: Pohled, x: number, y: number): string | null => {
  let n: string | null = null,
    m = 1;
  for (const h of H) {
    const d = Math.hypot(v.X(h.p[0]) - x, v.Y(h.p[1]) - y) / (h.r ? Math.max(18, Math.min(60, h.r * v.s * 0.5)) : h.velky ? 17 : 14);
    if (d < m) {
      m = d;
      n = h.id;
    }
  }
  return n;
};
/** Místo za hlasem na mapě, pokud se ví přesně kde. */
export const mistoH = (id: string): string | null => {
  const h = hl().L.find(q => q.id === id);
  return h && h.st && !kruh(h) ? cilH(h) : null;
};

/** Obrázek jednoho kraje: tvar podle skutečné hranice, uvnitř jeho města. Svítící září. */
export function krajObr(id: string, w = 300, h = 170): HTMLCanvasElement {
  const T0 = tvary(),
    c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    N = CITIES.filter(q => q.kraj === id),
    P = N.map(q => bod(q.id)),
    cely = !!S.moc.kraje[id],
    tv = tvarKraje(id);
  c.width = w;
  c.height = h;
  let x0 = Math.min(...P.map(p => p[0])),
    x1 = Math.max(...P.map(p => p[0])),
    y0 = Math.min(...P.map(p => p[1])),
    y1 = Math.max(...P.map(p => p[1]));
  const m = Math.max(x1 - x0, y1 - y0) * 0.1 + 40;
  ((x0 -= m), (x1 += m), (y0 -= m), (y1 += m));
  const k = Math.min(w / (x1 - x0), h / (y1 - y0)),
    ox = w / 2 - ((x0 + x1) / 2) * k,
    oy = h / 2 - ((y0 + y1) / 2) * k,
    n = N.filter(q => sviti(q.id)).length;
  x.setTransform(k, 0, 0, k, ox, oy);
  x.save();
  x.clip(T0.U, 'evenodd');
  // okolí jen naznačené, samotný kraj plný
  x.fillStyle = 'rgba(70,82,90,.2)';
  x.fill(T0.U);
  x.fillStyle = cely ? '#8a5a18' : n ? '#4d3d22' : '#2c353a';
  x.fill(tv);
  x.lineWidth = 2.4 / k;
  x.strokeStyle = cely ? '#ffd98a' : n ? '#c79a4c' : '#66747b';
  x.stroke(tv);
  x.restore();
  x.lineWidth = 1.5 / k;
  x.strokeStyle = 'rgba(150,165,172,.34)';
  x.stroke(T0.U);
  x.setTransform(1, 0, 0, 1, 0, 0);
  N.forEach((q, j) => {
    const [X, Y] = [P[j][0] * k + ox, P[j][1] * k + oy],
      s = sviti(q.id);
    if (s) {
      const g = x.createRadialGradient(X, Y, 0, X, Y, 9 + q.pop * 4);
      g.addColorStop(0, 'rgba(255,226,150,1)');
      g.addColorStop(0.22, 'rgba(255,184,86,.75)');
      g.addColorStop(1, 'rgba(255,150,40,0)');
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = g;
      x.beginPath();
      x.arc(X, Y, 9 + q.pop * 4, 0, 7);
      x.fill();
      x.globalCompositeOperation = 'source-over';
    }
    const hl = HLAVNI[id] === q.id;
    x.fillStyle = s ? '#fff4cf' : hl ? '#d9e2e6' : '#8fa0a8';
    x.beginPath();
    x.arc(X, Y, hl ? 4.4 : 1.6 + q.pop * 0.28, 0, 7);
    x.fill();
    if (hl) {
      x.strokeStyle = s ? '#fff4cf' : '#d9e2e6';
      x.lineWidth = 1.6;
      x.beginPath();
      x.arc(X, Y, 8, 0, 7);
      x.stroke();
    }
  });
  return c;
}
