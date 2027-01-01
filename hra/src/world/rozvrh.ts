// Rozvrh města: kolik má čtvrtí, jak jsou velké a kudy mezi nimi vedou ulice, řeka a pobřeží. Domy do nich staví ctvrte.ts.
import type { Rng } from '../core/rng';
import type { Ctv, Q4 } from './stavitel';
import type { P2 } from './level';
/** x0, z0, x1, z1 a jestli je to hlavní ulice */
export type Ulice = [number, number, number, number, boolean];
export interface Rozvrh {
  w: number;
  h: number;
  P: Ctv[];
  S: Ulice[];
  voda: Q4[];
  start: P2;
  ry: number;
  svisle: boolean;
  /** pruh pro trať podél kraje města: jestli vede svisle, kde začíná napříč a odkud kam vede */ trat?: Pruh;
}
export interface Pruh {
  svisle: boolean;
  s0: number;
  a0: number;
  a1: number;
  /** kde podél trati začíná voda: za tím je most, nebo tam trať končí kousek před břehem */ breh?: number;
}
export interface RozvrhO {
  svisle: boolean;
  reka: boolean;
  /** jižní okraj je moře nebo jezero */ more: boolean;
  /** městečko: menší čtvrti a jen jedna ulice */ male: boolean;
  /** velkoměsto: čtvrti jsou menší a stojí v nich víc domů */ huste?: boolean;
  /** zavřené město: u vjezdu je místo na zeď s branou */ zed?: boolean;
  /** město leží na železnici: podél kraje mu vede trať se zastávkou */ trat?: boolean;
  /** voda na jihu je řeka: trať přes ni vede po mostě dál */ most?: boolean;
}
const KR = 7, // okraj mapy
  CH = 4, // chodník a rezerva kolem silnice
  HL = 8,
  VE = 6,
  MZ = VE + CH * 2,
  MORE = 26,
  ZED = 12,
  TR = 6, // o kolik je kraj širší, když tudy vede trať
  PR = KR + TR,
  /** konečná u moře: kolik metrů před břehem stojí zarážka */ KONEC = 7;
const soucet = (L: number[]) => L.reduce((a, b) => a + b, 0);
/** Rozdělí délku na n kusů, každý jinak dlouhý, žádný kratší než mn. */
function delky(r: Rng, L: number, n: number, mn: number, roz = 0.14): number[] {
  const v = Array.from({ length: n }, () => r.f(1 - roz, 1 + roz)),
    s = soucet(v),
    o = v.map(x => Math.max(mn, Math.round((L * x) / s)));
  for (let d = L - soucet(o), i = 0; d && i < 400; i++) {
    const k = o.indexOf(d > 0 ? Math.min(...o) : Math.max(...o)),
      q = Math.sign(d);
    o[k] += q;
    d -= q;
  }
  return o;
}
/** Trať, která jde k vodě: přes řeku po mostě dál z mapy, u moře končí před břehem. */
const podelVody = (s0: number, breh: number, H: number, o: RozvrhO): Pruh => ({ svisle: true, s0, a0: 0, a1: o.most ? H : breh - KONEC, breh });
/** Mřížka pro daný počet čtvrtí: [řad, čtvrtí v řadě]. Políčka navíc dostane příroda, park nebo stadion. */
export function mrizka(r: Rng, n: number, male: boolean): [number, number] {
  if (n <= 2) return [1, 2];
  if (n === 3) return male && r.ch(0.45) ? [1, 3] : [2, 2];
  if (n === 4) return [2, 2];
  if (n <= 6) return [2, 3];
  if (n === 7) return r.ch(0.5) ? [2, 4] : [3, 3];
  if (n === 8) return r.ch(0.35) ? [2, 4] : [3, 3];
  if (n === 9) return [3, 3];
  return [3, 4];
}
/** Hlavní ulice vede vodorovně, čtvrti stojí v řadách nad ní a pod ní. */
function vodorovne(r: Rng, n: number, o: RozvrhO): Rozvrh {
  const [R, C] = mrizka(r, n, o.male),
    P: Ctv[] = [],
    S: Ulice[] = [],
    voda: Q4[] = [],
    sirka = () => (o.male || o.huste ? r.int(57, 67) : r.int(62, 76)),
    vyska = () => (o.male || o.huste ? r.int(46, 50) : r.int(48, 57)),
    Lw = soucet(Array.from({ length: C }, sirka)),
    // trať vede před městem, kde na ni není nic v cestě; u moře po straně, kudy se přijíždí
    bok = !!o.trat && o.more,
    W = KR * 2 + Lw + (C - 1) * MZ + (o.zed ? ZED : 0) + (bok ? TR + (o.zed ? KR : 0) : 0);
  // pruhy odshora: čtvrti a mezi nimi ulice; mezera = [horní okraj silnice, kde začíná další řada, odkud vedou ulice dolů]
  const rady: [number, number][] = [],
    mezery: [number, number, number][] = [];
  let z = KR,
    zm = 0;
  const hlavni = R === 1 ? 0 : r.int(0, R - 2);
  const ulice = (hl: boolean) => {
    const a = z + CH,
      b = a + (hl ? HL : VE);
    S.push([0, a, W, b, hl]);
    if (hl) zm = a;
    z = b + CH;
    // řeka středem: přes ni jen po mostě, v zimě po ledě
    if (hl && o.reka) {
      const rz = z + 1,
        rh = r.int(13, 17),
        m = C > 2 ? 2 : 1;
      let x0 = 0;
      for (let i = 0; i < m; i++) {
        const mx = Math.round(W * (m === 1 ? r.f(0.35, 0.65) : 0.28 + i * 0.42 + r.f(-0.05, 0.05)));
        voda.push([x0, rz, mx - 4, rz + rh]);
        x0 = mx + 4;
        S.push([mx - 3, b - 1, mx + 3, rz + rh + CH + 2, false]);
      }
      voda.push([x0, rz, W, rz + rh]);
      z = rz + rh + CH + 1;
      mezery.push([a, z, z - 3]);
    } else mezery.push([a, z, b - 1]);
  };
  // u moře má jediná řada ulici za zády, ať domy stojí na břehu
  const nahore = R === 1 && o.more;
  if (nahore) {
    z = 4;
    ulice(true);
  }
  for (let i = 0; i < R; i++) {
    const h = vyska();
    rady.push([z, z + h]);
    z += h;
    if (i < R - 1) ulice(i === hlavni);
    else if (R === 1 && !nahore) ulice(true);
  }
  let H: number;
  if (o.more) {
    voda.push([0, z + 1, W, z + MORE]);
    H = z + MORE;
  } else H = z + (R === 1 ? KR + 3 : KR) + (o.trat ? TR : 0);
  rady.forEach(([z0, z1], i) => {
    const D = delky(r, Lw, C, 52),
      nad = nahore ? mezery[0] : mezery[i - 1],
      pod = nahore ? undefined : mezery[i],
      a = nad ? nad[2] : 0,
      b = pod ? pod[0] + 1 : o.more ? z1 : H;
    let x = KR;
    D.forEach((w, k) => {
      P.push({ x0: x, z0, x1: x + w, z1, voda: o.more && i === R - 1 ? 'J' : undefined });
      x += w;
      if (k < C - 1) {
        S.push([x + CH, a, x + CH + VE, b, false]);
        x += MZ;
      }
    });
  });
  const trat = !o.trat ? undefined : bok ? podelVody(W - PR, H - MORE, H, o) : { svisle: false, s0: H - PR, a0: 0, a1: W };
  return { w: W, h: H, P, S, voda, start: [W - 7 - (bok ? PR : 0), Math.round(zm + HL / 2)], ry: Math.PI, svisle: false, trat };
}
/** Hlavní ulice vede svisle, čtvrti stojí ve sloupcích vedle ní. */
function svisle(r: Rng, n: number, o: RozvrhO): Rozvrh {
  const [C, R] = mrizka(r, n, o.male),
    P: Ctv[] = [],
    S: Ulice[] = [],
    voda: Q4[] = [],
    sirka = () => (o.male || o.huste ? r.int(58, 67) : r.int(64, 79)),
    vyska = () => (o.male || o.huste ? r.int(46, 50) : r.int(48, 57)),
    Lh = soucet(Array.from({ length: R }, vyska)),
    hora = KR + (o.zed && o.more ? ZED : 0),
    dno = hora + Lh + (R - 1) * MZ,
    H = dno + (o.more ? MORE : KR + (o.zed ? ZED : 0)),
    hlavni = C === 1 ? 0 : r.int(0, C - 2),
    sl: [number, number][] = [],
    mezery: [number, number][] = [];
  let x = KR,
    xm = 0;
  for (let i = 0; i < C; i++) {
    const w = sirka();
    sl.push([x, x + w]);
    x += w;
    if (i < C - 1 || C === 1) {
      const hl = i === hlavni,
        a = x + CH,
        b = a + (hl ? HL : VE);
      S.push([a, 0, b, o.more ? dno : H, hl]);
      if (hl) xm = a;
      mezery.push([a, b]);
      x = b + CH;
    }
  }
  const W = x + KR + (o.trat ? TR : 0);
  sl.forEach(([x0, x1], i) => {
    const D = delky(r, Lh, R, 46),
      vlevo = mezery[i - 1],
      vpravo = mezery[i],
      a = vlevo ? vlevo[1] - 1 : 0,
      b = vpravo ? vpravo[0] + 1 : W;
    let z = hora;
    D.forEach((h, k) => {
      P.push({ x0, z0: z, x1, z1: z + h, voda: o.more && k === R - 1 ? 'J' : undefined });
      z += h;
      if (k < R - 1) {
        S.push([a, z + CH, b, z + CH + VE, false]);
        z += MZ;
      }
    });
  });
  if (o.more) voda.push([0, dno + 1, W, H]);
  const trat = !o.trat ? undefined : o.more ? podelVody(W - PR, dno, H, o) : { svisle: true, s0: W - PR, a0: 0, a1: H };
  return { w: W, h: H, P, S, voda, start: [Math.round(xm + HL / 2), o.more ? 6 : H - 6], ry: Math.PI / 2, svisle: true, trat };
}
/** Rozvrhne město pro daný počet čtvrtí. Políček může být víc, přebytek zůstane přírodě. */
export const rozvrh = (r: Rng, n: number, o: RozvrhO): Rozvrh => (o.svisle && !o.reka ? svisle : vodorovne)(r, n, o);
