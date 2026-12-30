// Vagony zvenku: osmnáct druhů, každý má vlastní skříň a nástavbu. Pancíř, zbraně, topení, odpružení a světla se na nich poznají na první pohled.
// Vůz stojí středem v nule, temeno kolejí je ve výšce 0,2, předek soupravy je k +X.
import type { GB } from '../render/geo';
import type { Rng } from '../core/rng';
import { VAG_L, VAGONY } from '../data/vagony';
import { stupen } from '../data/tuning';
import { natV, lakN, natPancir, tmavsi, type Nat } from './nater3d';
import { PI, C, TAU, disc, dk, hx, lp, mx, nz, nz2, patch, pn, q4, sst, t3, type C3, type CF, type V3 } from './props-street';
import { napis, nos, rot, zar } from './dominanty';
import { B2, KOV, OCEL, TMA, bar, cara, dil, drev, had, lak, lat, naBok, obe, okno, pancir, prkna, pytel, reflektor, rotX, strecha, svetylko, tyc, zebrikX, zelkolo, type Stav } from './auta-dily'; // prettier-ignore
import { YK, celnik, trup } from './trat-dily';
import { vezicka } from './vlak-vybava';
import { cepice, zavej } from './vlak-zima';

const L = VAG_L,
  A = -L / 2,
  B = L / 2,
  /** půlšířka skříně, podlaha, okap a hřeben */ W = 1.42,
  Y0 = 1.12,
  Y1 = 3.12,
  YS = 0.6;
type Skrin = 'osobni' | 'prkna' | 'plech' | 'cisterna' | 'plosina' | 'sklo';
interface Druh {
  s: Skrin;
  /** nápis na boku */ t: string;
  /** barva od výroby, druhá barva */ b: [string, string];
  /** druhá barva jak: vzor z výroby */ v?: string;
  /** kde je na střeše místo pro věž: na druhém a třetím stupni */ vez: number;
  /** boční věže místo té na střeše */ bok?: boolean;
  /** kde na boku je volno pro nápis */ nap?: number;
}
/** Každý druh vozu: jakou má skříň, co má napsané na boku a kam se vejde věž. */
export const DRUHY_VOZU: Record<string, Druh> = {
  sluzba: { s: 'osobni', t: 'СЛУЖБА', b: ['#434a40', '#33372f'], v: 'nahoz', vez: 2.6 },
  spaci: { s: 'osobni', t: 'СПАЛЬНЫЙ', b: ['#3c4641', '#2d3431'], v: 'nahoz', vez: 0 },
  jidelni: { s: 'osobni', t: 'КУХНЯ', b: ['#4d3a32', '#382c27'], v: 'nahoz', vez: 4.4 },
  dilna: { s: 'plech', t: 'РЕМОНТ', b: ['#4a4e4e', '#5b4636'], v: 'oprys', vez: 4.4 },
  nakladni: { s: 'prkna', t: '', b: ['#54392d', '#3e2f27'], v: 'nahoz', vez: 0 },
  kasarna: { s: 'prkna', t: 'КАЗАРМА', b: ['#45473a', '#33352c'], v: 'skvrny', vez: 0 },
  cisterna: { s: 'cisterna', t: 'ОГНЕОПАСНО', b: ['#33363a', '#573d2e'], v: 'oprys', vez: 5, bok: false },
  elektrarna: { s: 'plech', t: 'ТОК', b: ['#454a4c', '#33373a'], v: 'nahoz', vez: 5 },
  sklenik: { s: 'sklo', t: '', b: ['#40463a', '#30342c'], v: 'nahoz', vez: 0, bok: true },
  lazne: { s: 'prkna', t: 'БАНЯ', b: ['#4c3f34', '#392f28'], v: 'nahoz', vez: 4.6 },
  radio: { s: 'plech', t: 'СВЯЗЬ', b: ['#3f484a', '#2e3537'], v: 'nahoz', vez: 0, bok: true },
  svetlomet: { s: 'plosina', t: 'ПРОЖЕКТОР', b: ['#444941', '#32362f'], v: 'skvrny', vez: 0, bok: true },
  lekarsky: { s: 'osobni', t: 'САНИТАРНЫЙ', b: ['#73746a', '#575950'], v: 'nahoz', vez: 4.4 },
  jerabovy: { s: 'plosina', t: 'КРАН', b: ['#4c4a42', '#5a4636'], v: 'oprys', vez: -4.75 },
  velitelsky: { s: 'osobni', t: 'ШТАБ', b: ['#3a4038', '#2b2f29'], v: 'skvrny', vez: -3.6 },
  obranny: { s: 'plech', t: 'ОХРАНА', b: ['#454a42', '#33372f'], v: 'skvrny', vez: -2.9 },
  delovy: { s: 'plosina', t: '', b: ['#43473f', '#32352e'], v: 'skvrny', vez: -4.7 },
  salonni: { s: 'osobni', t: 'САЛОН', b: ['#332626', '#241c1c'], v: 'nahoz', vez: 4.4 }
};
/** Všechno, co kreslení jednoho vozu potřebuje vědět. */
interface V {
  id: string;
  D: Druh;
  q: Stav;
  r: Rng;
  on: boolean;
  N: Nat;
  /** nátěr, tmavší nátěr, pancíř */ c: (p: V3) => C3;
  t: (p: V3) => C3;
  P: (p: V3) => C3;
  /** černý plech, nápisy */ CK: (p: V3) => C3;
  Z: (p: V3) => C3;
  okna: number[];
  op: number;
  os: number;
  ka: number;
  od: number;
  sv: number;
  /** číslo vozu v soupravě */ i: number;
}
/** Teplé světlo škvírou; zhasnuté je černé. */
const skvira = (v: V, k = 0.75): [CF, number] => {
  const [c, e] = zar('#f0953c', k);
  return v.on ? [c, e] : [TMA, 0];
};
/** Rovná stěna z malých polí, ať na ní nátěr a rez kreslí. */
const stena = (g: GB, x0: number, x1: number, y0: number, y1: number, z: number, c: CF, z1 = z) =>
  pn(g, [x0, y0, z], [x1, y0, z], [x1, y1, z1], [x0, y1, z1], Math.max(1, Math.ceil((x1 - x0) / 0.42)), Math.max(1, Math.ceil((y1 - y0) / 0.36)), c);
/** Čelo vozu: stěna napříč, s = kam se dívá. */
const celoVozu = (g: GB, x: number, s: number, y0: number, y1: number, hz: number, c: CF) =>
  pn(g, [x, y0, s * hz], [x, y0, -s * hz], [x, y1, -s * hz], [x, y1, s * hz], 6, 5, c);
const komin = (g: GB, x: number, y: number, z: number, h: number, R = 0.1) => {
  g.at(x, y, z, g => {
    rot(g, B2([R * 1.6, -0.12, R * 1.5, 0.04, R, 0.08, R, h]), p => mx('#2b2927', '#4a3024', nz(p[1] * 3, p[0] * 9)), { seg: 9 });
    rot(g, B2([R * 1.15, h, R * 1.15, h + 0.03, R * 0.8, h + 0.03, 0, h]), '#161413', { seg: 9 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      lat(g, [Math.cos(a) * R, h, Math.sin(a) * R, Math.cos(a) * R, h + 0.16, Math.sin(a) * R], 0.02, 0.02, '#2b2927', { cap: false });
    }
    rot(g, B2([R * 2, h + 0.15, R * 0.4, h + 0.29, 0, h + 0.3]), '#33302c', { seg: 9 });
  });
};
/** Houba větráku na střeše. */
const vetrak = (g: GB, x: number, y: number, z: number, k = 1) =>
  g.at(x, y, z, g => rot(g.s(k), B2([0.1, -0.1, 0.1, 0.14, 0.2, 0.17, 0.19, 0.25, 0.1, 0.31, 0, 0.32]), '#353532', { seg: 9 }));

// ═════════════ spodek ═════════════
function spodek(g: GB, v: V) {
  const { CK, od, c } = v,
    R = 0.46,
    pod = L / 2 - 2.15,
    trojky = od > 2,
    n = trojky ? [-1.12, 0, 1.12] : [-0.95, 0.95];
  dil(g, 0, 0.88, 0, L, 0.26, 2.3, p => dk(CK(p), 0.85), { rovny: true });
  lat(g, [A, 1.06, W - 0.03, B, 1.06, W - 0.03], 0.09, 0.2, p => dk(CK(p), 1.15), { n: 12 });
  lat(g, [A, 1.06, 0.03 - W, B, 1.06, 0.03 - W], 0.09, 0.2, p => dk(CK(p), 1.15), { n: 12 });
  // vzpěra pod nosníkem, bedny s nářadím a tlakové nádoby
  obe(g, sd => {
    lat(g, [-2.9, 0.9, 1.12, -1.7, 0.5, 1.12], 0.05, 0.06, CK, { cap: false });
    lat(g, [2.9, 0.9, 1.12, 1.7, 0.5, 1.12], 0.05, 0.06, CK, { cap: false });
    lat(g, [-1.7, 0.5, 1.12, 1.7, 0.5, 1.12], 0.05, 0.06, CK, { cap: false });
    dil(g, sd * 0.9, 0.5, 1.0, 1.25, 0.42, 0.5, p => dk(CK(p), 1.2), { b: 0.03 });
    rotX(g, -sd * 0.95 - 0.62, 0.7, 0.98, [0, 0, 0.15, 0.02, 0.19, 0.08, 0.19, 1.16, 0.15, 1.22, 0, 1.24], CK, 10);
    for (const p of [-pod, pod]) {
      for (const x of n) {
        g.at(p + x, YK + R, 0.76, g => zelkolo(g, R, od > 1 ? '#3a3835' : '#4a3a30', { seg: 14 }));
        dil(g, p + x, YK + R - 0.14, 1.0, 0.28, 0.3, 0.16, p => dk(CK(p), 1.3), { b: 0.025 });
        if (od > 1) {
          // obroušená obruč a těžký náboj
          g.at(p + x, YK + R, 0.836, g => {
            for (let i = 0; i < 16; i++) {
              const a = (i / 16) * TAU,
                b = ((i + 1) / 16) * TAU,
                F = (w: number, r: number): V3 => [Math.cos(w) * r, Math.sin(w) * r, 0];
              q4(g, F(a, R * 0.86), F(a, R * 0.99), F(b, R * 0.99), F(b, R * 0.86), '#7d7a70', undefined, '#4f4c45', undefined, KOV);
            }
          });
        }
      }
      const a = n[0] - 0.42,
        b = n[n.length - 1] + 0.42;
      lat(g, [p + a, YK + R + 0.2, 1.0, p + b, YK + R + 0.2, 1.0], 0.12, 0.2, CK, { n: 3 });
      // litá bočnice: od ložisek šikmo dolů k pružinám a mezi nimi spodní pás
      for (let i = 0; i + 1 < n.length; i++) {
        const l = p + n[i],
          rr = p + n[i + 1],
          m = (l + rr) / 2,
          s = Math.min(0.36, (rr - l) * 0.24);
        for (const [q, f] of [
          [l, 1],
          [rr, -1]
        ]) {
          lat(g, [q + f * 0.1, YK + R + 0.05, 1.07, m - f * s, YK + 0.2, 1.07], 0.07, 0.13, p => dk(CK(p), 1.25), { up: [0, 0, 1] });
          lat(g, [q + f * 0.1, YK + R + 0.13, 1.07, m - f * s * 0.8, YK + R + 0.2, 1.07], 0.07, 0.1, p => dk(CK(p), 1.35), { up: [0, 0, 1] });
          // víko ložiska
          g.at(q, YK + R, 1.09, g => g.rx(PI / 2).cyl(0.085, 0.095, 0.05, '#45423a', { seg: 8, e: KOV * 0.4 }));
        }
        lat(g, [m - s - 0.05, YK + 0.17, 1.07, m + s + 0.05, YK + 0.17, 1.07], 0.07, 0.12, p => dk(CK(p), 1.2));
        // brzdový špalek u každého kola
        for (const [q, f] of [
          [l, 1],
          [rr, -1]
        ])
          lat(g, [q + f * (R + 0.05), YK + R + 0.12, 0.8, q + f * (R + 0.07), YK + 0.24, 0.8], 0.09, 0.06, '#3f2a20', { cap: false });
      }
      for (let i = 0; i + 1 < n.length; i++) {
        const m = p + (n[i] + n[i + 1]) / 2;
        for (const k of od ? [-0.17, 0, 0.17] : [-0.1, 0.1])
          for (let j = 0; j < 4; j++)
            g.at(m + k, YK + 0.24 + j * 0.075, 1.04, g =>
              rot(g, B2([0.06, 0, od ? 0.082 : 0.066, 0.022, 0.06, 0.05]), od ? '#575349' : '#2c2925', { seg: 7, e: od ? KOV : 0 })
            );
        dil(g, m, YK + 0.16, 1.02, od ? 0.62 : 0.44, 0.08, 0.17, CK, { rovny: true });
      }
      if (od > 1)
        // vzduchové vaky nad rámem podvozku
        for (const k of [-0.42, 0.42])
          for (let j = 0; j < 2; j++)
            g.at(p + k, YK + R + 0.28 + j * 0.085, 1.0, g => rot(g, B2([0.11, 0, 0.16, 0.04, 0.11, 0.085]), '#1d1c1a', { seg: 10 }));
    }
    if (od > 2) {
      // plechová zástěra mezi podvozky, u kol zkosená
      const S = p => dk(c(p), 0.72),
        k = pod - 1.75;
      pancir(g, [-k, 0.42, W + 0.02, 0, 0.42, W + 0.02, 0, 0.98, W + 0.02, -k - 0.32, 0.98, W + 0.02], v.q, { ny: 7, c: S });
      pancir(g, [0.02, 0.42, W + 0.02, k, 0.42, W + 0.02, k + 0.32, 0.98, W + 0.02, 0.02, 0.98, W + 0.02], v.q, { ny: 7, c: S });
    }
  });
  for (const p of [-pod, pod]) for (const x of n) tyc(g, [p + x, YK + R, -0.7, p + x, YK + R, 0.7], 0.075, '#2b2825', { seg: 5 });
  celnik(g, B + 0.02, 0.98, 1, CK, v.q);
  celnik(g, A - 0.02, 0.98, -1, CK, v.q);
}

// ═════════════ skříně ═════════════
/** Klenutá střecha z plechových pásů. */
function klenba(g: GB, v: V, x0: number, x1: number, h = YS, y = Y1) {
  const c = (p: V3) => dk(mx(v.t(p), '#26262a', 0.62), 0.85 + 0.25 * nz(p[0] * 2.2, p[2] * 3));
  strecha(g, x0, x1, W + 0.1, y - 0.03, h, c);
  const n = Math.round((x1 - x0) / 1.5);
  for (let i = 1; i < n; i++) {
    const x = lp(x0, x1, i / n);
    for (let j = 0; j < 7; j++) {
      const a = j / 7,
        b = (j + 1) / 7,
        Q = (u: number): V3 => [x, y - 0.02 + h * (1 - (2 * u - 1) ** 2), (2 * u - 1) * (W + 0.1)];
      nos(g, Q(a), Q(b), 0.05, 0.045, '#2a2927', { cap: false, up: [0, 1, 0] });
    }
  }
  cepice(g, x0, x1, W + 0.1, y, h, v.i * 1.7 + v.D.vez + 3);
}
/** Dva schůdky na závěsech pod prahem: rýhovaný plech mezi bočnicemi. */
function schudky(g: GB, x: number, w: number, c: CF) {
  for (const a of [-w / 2, w / 2]) {
    lat(g, [x + a, 1.06, W - 0.06, x + a, 0.42, W + 0.06], 0.035, 0.1, c, { cap: false, up: [0, 0, 1] });
    lat(g, [x + a, 0.75, W - 0.12, x + a, 0.75, W + 0.12], 0.03, 0.05, c);
  }
  for (const [y, z] of [
    [0.42, 0.04],
    [0.74, 0]
  ])
    dil(g, x, y, W + z, w, 0.03, 0.24, p => dk('#4a4740', 0.7 + 0.5 * nz(p[0] * 11, y, p[2] * 11)), { rovny: true, e: KOV * 0.35 });
}
/** Dveře se schůdky na konci boku. */
function dvere(g: GB, v: V, x: number, h = 1.72) {
  dil(g, x, Y0 + 0.05, W + 0.005, 0.72, h, 0.05, p => dk(v.c(p), 0.8), { rovny: true });
  for (const a of [-0.38, 0.38]) lat(g, [x + a, Y0 + 0.05, W + 0.03, x + a, Y0 + h + 0.08, W + 0.03], 0.04, 0.05, v.CK, { cap: false });
  dil(g, x + 0.24, Y0 + 0.86, W + 0.035, 0.03, 0.2, 0.05, OCEL, { rovny: true, e: KOV });
  schudky(g, x, 0.62, v.CK);
  for (const a of [-0.48, 0.48]) tyc(g, [x + a, 1.0, W + 0.1, x + a, 2.3, W + 0.1], 0.018, OCEL, { seg: 4, e: KOV });
}
/** Okno na boku podle toho, jak je vůz obrněný: sklo, mříž a okenice, nebo plát se škvírou. */
function oknoVozu(g: GB, v: V, sd: number, x: number, y: number, w: number, h: number, z: number) {
  if (v.op > 1) {
    const [c, e] = skvira(v, 0.9);
    dil(g, x, y + h * 0.5 - 0.05, z + 0.055, w * 0.72, 0.075, 0.02, typeof c === 'string' ? c : c, { rovny: true, ao: 0, e });
    return;
  }
  okno(
    g,
    v.r,
    v.q,
    [
      [x - w / 2, y, z],
      [x + w / 2, y, z],
      [x + w / 2, y + h, z],
      [x - w / 2, y + h, z]
    ],
    { sv: 0.42, w: 0.05, c: '#24231f', sil: sd > 0 && nz(x * 7, v.i) > 0.66 ? [[0.5, 0.55, 0.55]] : [] }
  );
  if (v.op > 0) {
    // mříž a jedna okenice na pantech
    for (let i = 0; i < 4; i++) {
      const X = x - w / 2 + ((i + 0.5) / 4) * w;
      lat(g, [X, y - 0.05, z + 0.06, X, y + h + 0.05, z + 0.06], 0.026, 0.026, '#4a4842', { cap: false, e: KOV });
    }
    for (const k of [0.22, 0.78])
      lat(g, [x - w / 2 - 0.06, y + h * k, z + 0.055, x + w / 2 + 0.06, y + h * k, z + 0.055], 0.03, 0.03, '#4a4842', { e: KOV });
    g.push()
      .t(x + w / 2 + 0.04, y - 0.04, z + 0.05)
      .ry(-0.24);
    dil(g, w * 0.52, 0, 0, w, h + 0.08, 0.04, p => dk(v.P([p[0] + x, p[1] + y, z]), 0.95), { b: 0.015, e: KOV * 0.4 });
    for (const k of [0.2, 0.8]) dil(g, w * 0.52, (h + 0.08) * k, 0.03, w, 0.05, 0.02, OCEL, { rovny: true, e: KOV });
    g.pop();
  }
}
/** Pláty na bocích: druhý stupeň pancíře, mezi okny nýtované desky, nad okny škvíry. */
function platyBoku(g: GB, v: V, y0: number, y1: number, z: number) {
  const n = 6;
  for (let i = 0; i < n; i++) {
    const a = lp(A + 0.05, B - 0.05, i / n) + 0.02,
      b = lp(A + 0.05, B - 0.05, (i + 1) / n) - 0.02,
      vys = i % 2 ? 0 : 0.05;
    pancir(g, [a, y0 + vys, z, b, y0 + vys, z, b, y1 - vys, z - 0.01, a, y1 - vys, z - 0.01], v.q, { ny: 6, c: v.P, t: 0.04 });
    if (i) lat(g, [a - 0.02, y0, z + 0.02, a - 0.02, y1, z + 0.01], 0.09, 0.03, p => dk(v.P(p), 0.75), { cap: false, up: [0, 0, 1], e: KOV * 0.6 });
  }
}
/** Osobní vůz: plechové boky s nýty, úzká okna, střecha se světlíkem. */
function osobni(g: GB, v: V) {
  const { c, Z, CK } = v;
  obe(g, sd => {
    const K = (p: V3): C3 => dk(c([p[0], p[1], p[2] * sd]), p[1] < 1.95 ? 1 : 0.86);
    stena(g, A, B, Y0, Y1, W, K);
    for (const y of [1.98, 2.98]) lat(g, [A, y, W + 0.01, B, y, W + 0.01], 0.035, 0.05, p => dk(c(p), 0.7), { n: 10 });
    lat(g, [A + 0.9, 1.92, W + 0.012, B - 0.9, 1.92, W + 0.012], 0.02, 0.022, Z, { n: 12 });
    for (let x = A + 0.05; x <= B; x += 1.19)
      lat(g, [x, Y0, W + 0.01, x, Y1, W + 0.01], 0.04, 0.045, p => dk(c(p), 0.76), { cap: false, up: [1, 0, 0] });
    if (v.op > 1) platyBoku(g, v, Y0 - 0.02, 3.02, W + 0.07);
    for (const x of v.okna) oknoVozu(g, v, sd, x, 2.12, v.id === 'spaci' ? 0.46 : 0.62, 0.66, W + (v.op > 1 ? 0.07 : 0.012));
    if (v.op < 2) for (const x of [A + 0.55, B - 0.55]) dvere(g, v, x);
  });
  for (const [x, s] of [
    [A, -1],
    [B, 1]
  ]) {
    celoVozu(g, x, s, Y0, Y1, W, p => dk(c(p), 0.8));
    for (let i = 0; i < 7; i++) {
      const F = (u: number): V3 => [x, Y1 + YS * (1 - (2 * u - 1) ** 2), (2 * u - 1) * W],
        a = F(i / 7),
        b = F((i + 1) / 7);
      s > 0
        ? t3(g, [x, Y1, 0], b, a, dk(c(a), 0.75), dk(c(b), 0.75), dk(c(a), 0.75))
        : t3(g, [x, Y1, 0], a, b, dk(c(a), 0.75), dk(c(a), 0.75), dk(c(b), 0.75));
    }
    dil(g, x + s * 0.03, Y0, 0, 0.06, 1.8, 0.9, p => dk(CK(p), 0.9), { rovny: true });
  }
  klenba(g, v, A - 0.12, B + 0.12, YS);
  // světlík s větracími okýnky
  const y = Y1 + YS - 0.08;
  dil(g, 0, y, 0, L - 2.6, 0.24, 0.92, p => dk(v.t(p), 0.8), { rovny: true });
  dil(g, 0, y + 0.24, 0, L - 2.4, 0.05, 1.1, '#2a2927', { rovny: true });
  obe(g, () => {
    for (let i = 0; i < 9; i++) {
      const [k, e] = skvira(v, 0.45);
      dil(g, lp(A + 1.8, B - 1.8, i / 8), y + 0.07, 0.465, 0.5, 0.11, 0.012, i % 3 === 1 ? k : '#141311', {
        rovny: true,
        ao: 0,
        e: i % 3 === 1 ? e : 0
      });
    }
  });
}
/** Krytý vůz: prkna v železné kostře, posuvná vrata uprostřed. */
function prkenny(g: GB, v: V) {
  const { c, CK } = v,
    dA = -1.05,
    dB = 1.05;
  obe(g, sd => {
    const T = (p: V3): C3 => c([p[0], p[1], p[2] * sd]);
    prkna(g, A, B, Y0, Y1, W, 34, T);
    for (const x of [A + 0.05, A + 2.5, dA - 0.05, dB + 0.05, B - 2.5, B - 0.05])
      lat(g, [x, Y0 - 0.06, W + 0.03, x, Y1, W + 0.03], 0.06, 0.1, CK, { cap: false, up: [1, 0, 0] });
    for (const [a, b] of [
      [A + 0.05, A + 2.5],
      [dA - 0.05, A + 2.5],
      [B - 0.05, B - 2.5],
      [dB + 0.05, B - 2.5]
    ])
      lat(g, [a, Y0 + 0.08, W + 0.03, b, Y1 - 0.12, W + 0.03], 0.05, 0.08, CK, { cap: false });
    lat(g, [A, Y1 - 0.02, W + 0.03, B, Y1 - 0.02, W + 0.03], 0.07, 0.1, CK, { cap: false });
    if (v.op > 1) platyBoku(g, v, Y0 - 0.02, 2.86, W + 0.1);
    // vrata na kolejničce, dole škvírou teče světlo
    const z = W + (v.op > 1 ? 0.18 : 0.1);
    dil(g, 0, Y0 - 0.02, z - 0.03, dB - dA + 0.16, 1.92, 0.07, p => dk(v.op ? v.P(p) : T(p), 0.92), { b: 0.02 });
    for (const y of [Y0 + 0.22, 2.06, 2.72]) lat(g, [dA - 0.1, y, z + 0.02, dB + 0.1, y, z + 0.02], 0.03, 0.09, CK, { cap: false, e: KOV * 0.5 });
    lat(g, [dA, Y0 + 0.28, z + 0.025, dB, 2.68, z + 0.025], 0.03, 0.08, CK, { cap: false });
    lat(g, [dA - 0.2, 3.02, z, dB + 1.9, 3.02, z], 0.05, 0.06, CK, { cap: false });
    dil(g, dB - 0.1, 1.96, z + 0.03, 0.06, 0.28, 0.05, OCEL, { rovny: true, e: KOV });
    const [k, e] = skvira(v, 0.7);
    dil(g, 0, Y0 - 0.075, z - 0.01, dB - dA, 0.035, 0.02, k, { rovny: true, ao: 0, e });
    const vys = v.id === 'kasarna' ? [1.62, 2.52] : [2.56];
    for (const x of v.okna)
      for (const y of vys) oknoVozu(g, v, sd, x < 0 ? Math.min(x, -1.75) : Math.max(x, 1.75), y, 0.6, 0.3, W + (v.op > 1 ? 0.1 : 0.035));
    schudky(g, 0, 0.8, CK);
  });
  for (const [x, s] of [
    [A, -1],
    [B, 1]
  ]) {
    g.push()
      .t(x, 0, 0)
      .ry((s * PI) / 2);
    prkna(g, -W, W, Y0, Y1, 0, 9, p => dk(c([p[2] + x, p[1], p[0]]), 0.82));
    g.pop();
    for (let i = 0; i < 7; i++) {
      const F = (u: number): V3 => [x, Y1 + 0.5 * (1 - (2 * u - 1) ** 2), (2 * u - 1) * W],
        a = F(i / 7),
        b = F((i + 1) / 7);
      s > 0
        ? t3(g, [x, Y1, 0], b, a, dk(c(a), 0.7), dk(c(b), 0.7), dk(c(a), 0.7))
        : t3(g, [x, Y1, 0], a, b, dk(c(a), 0.7), dk(c(a), 0.7), dk(c(b), 0.7));
    }
  }
  klenba(g, v, A - 0.14, B + 0.14, 0.5);
  zebrikX(g, A - 0.06, -0.9, Y0, Y1 + 0.1, 0.42, 7, CK);
}
/** Plechový vůz: žebrované ocelové desky, škvíry místo oken. */
function plechovy(g: GB, v: V) {
  const { c, CK } = v;
  obe(g, sd => {
    const T = (p: V3): C3 => c([p[0], p[1], p[2] * sd]);
    stena(g, A, B, Y0, Y1, W, T);
    for (let i = 0; i <= 26; i++) {
      const x = lp(A + 0.05, B - 0.05, i / 26);
      lat(g, [x, Y0 + 0.02, W + 0.018, x, Y1 - 0.06, W + 0.018], 0.045, i % 4 ? 0.075 : 0.13, p => dk(T(p), i % 4 ? 1.08 : 0.72), {
        cap: false,
        up: [1, 0, 0]
      });
    }
    for (const y of [Y0 + 0.05, 2.02, Y1 - 0.06]) lat(g, [A, y, W + 0.045, B, y, W + 0.045], 0.03, 0.08, p => dk(T(p), 0.74), { n: 12 });
    if (v.op > 1) platyBoku(g, v, Y0 - 0.02, 2.98, W + 0.1);
    for (const x of v.okna) oknoVozu(g, v, sd, x, 2.26, 0.86, 0.36, W + (v.op > 1 ? 0.1 : 0.05));
    if (v.op < 2) dvere(g, v, sd > 0 ? B - 0.62 : A + 0.62, 1.78);
  });
  for (const [x, s] of [
    [A, -1],
    [B, 1]
  ]) {
    celoVozu(g, x, s, Y0, Y1, W, p => dk(c(p), 0.78));
    dil(g, x + s * 0.03, Y0, 0, 0.06, 1.8, 0.9, CK, { rovny: true });
  }
  // střecha: lomená, z rovných desek
  const S = (p: V3) => dk(mx(v.t(p), '#26282a', 0.5), 0.9);
  obe(g, () =>
    pn(g, [A - 0.08, Y1 - 0.02, W + 0.07], [B + 0.08, Y1 - 0.02, W + 0.07], [B + 0.08, Y1 + 0.42, 0.7], [A - 0.08, Y1 + 0.42, 0.7], 24, 3, S)
  );
  pn(g, [A - 0.08, Y1 + 0.42, 0.7], [B + 0.08, Y1 + 0.42, 0.7], [B + 0.08, Y1 + 0.42, -0.7], [A - 0.08, Y1 + 0.42, -0.7], 24, 3, S);
  for (const [x, s] of [
    [A - 0.08, -1],
    [B + 0.08, 1]
  ]) {
    const a: V3 = [x, Y1 - 0.02, s * (W + 0.07)],
      b: V3 = [x, Y1 - 0.02, -s * (W + 0.07)];
    q4(g, a, b, [x, Y1 + 0.42, -s * 0.7], [x, Y1 + 0.42, s * 0.7], S(a), undefined, dk(S(a), 0.8));
  }
  for (let i = 0; i < 7; i++)
    lat(g, [lp(A + 0.4, B - 0.4, i / 6), Y1 + 0.43, -0.7, lp(A + 0.4, B - 0.4, i / 6), Y1 + 0.43, 0.7], 0.06, 0.04, '#2a2b2a');
}
/** Skleník: nízké boky z prken a nad nimi sklo v železných žebrech. Uvnitř svítí lampy nad záhony. */
function skleneny(g: GB, v: V) {
  const { c, CK } = v,
    yz = 1.86,
    [sv, e] = zar('#5f7340', 0.13),
    [s2, e2] = zar('#c98a3c', 0.3);
  obe(g, sd => {
    prkna(g, A, B, Y0, yz, W, 30, p => c([p[0], p[1], p[2] * sd]));
    if (v.op > 1) platyBoku(g, v, Y0 - 0.02, yz + 0.02, W + 0.08);
    lat(g, [A, yz, W + 0.01, B, yz, W + 0.01], 0.09, 0.09, CK, { n: 6 });
    const F = (t: number): [number, number] => [lp(yz + 0.02, 3.66, Math.sin((t * PI) / 2)), W * Math.cos((t * PI) / 2) ** 0.8];
    for (let i = 0; i < 12; i++) {
      const a = A + i,
        zele = nz2(i * 1.7, sd * 3);
      for (let j = 0; j < 4; j++) {
        const [y0, z0] = F(j / 4),
          [y1, z1] = F((j + 1) / 4),
          w = (i + j) % 5 === 3 ? 0.5 : 1,
          k: C3 = v.on
            ? mx(j < 2 ? mx('#1d2a1a', sv, 0.2 + 0.5 * zele) : dk(sv, 0.8), s2, i % 4 === 2 ? 0.75 : 0.06)
            : mx('#2f3b34', '#58645e', j / 4);
        q4(
          g,
          [a, y0, z0],
          [a + 1, y0, z0],
          [a + 1, y1, z1],
          [a, y1, z1],
          dk(k, 0.75 * w),
          dk(k, 0.9 * w),
          dk(k, 1.1 * w),
          dk(k, w),
          v.on ? lp(e, e2, i % 4 === 2 ? 1 : 0) * w : -0.75
        );
        if (j) lat(g, [a, y0, z0 + 0.01, a + 1, y0, z0 + 0.01], 0.03, 0.035, '#34362f', { cap: false });
      }
      // lián a listů je plné sklo, některé tabule zatloukli plechem
      const [yL, zL] = F(0.34);
      for (let j = 0; j < 5; j++) {
        const x = a + 0.1 + j * 0.2,
          d = 0.2 + 0.42 * nz(x * 7, sd + 5),
          w = 0.05 + 0.05 * nz(x, 9);
        list(g, [[x + w, yL], [x - w, yL], [x + 0.02, yL - d]], zL + 0.035, dk('#10170e', 1)); // prettier-ignore
      }
      if (nz(i * 5.1, sd * 2 + 1) > 0.66) {
        const [y0, z0] = F(1 / 4),
          [y1, z1] = F(2 / 4);
        q4(
          g,
          [a + 0.03, y0, z0 + 0.03],
          [a + 0.97, y0, z0 + 0.03],
          [a + 0.97, y1, z1 + 0.03],
          [a + 0.03, y1, z1 + 0.03],
          dk(c([a, 1.6, W]), 1.2),
          undefined,
          dk(c([a, 1.6, W]), 0.9)
        );
      }
      for (let j = 0; j < 4; j++) {
        const x = a + 0.15 + j * 0.24,
          h = 0.25 + 0.5 * nz(x * 9, sd);
        list(g, [[x - 0.09, yz + 0.05], [x + 0.09, yz + 0.05], [x + 0.03, yz + 0.05 + h]], W + 0.012, dk('#141c11', 0.7 + 0.6 * nz(x, 3))); // prettier-ignore
      }
    }
    for (let i = 0; i <= 12; i++)
      for (let j = 0; j < 5; j++) {
        const [y0, z0] = F(j / 5),
          [y1, z1] = F((j + 1) / 5),
          t = v.op > 2 ? 0.13 : i % 3 ? 0.04 : 0.08;
        nos(g, [A + i, y0, z0 + 0.02], [A + i, y1, z1 + 0.02], t, t, v.op > 2 ? v.P([A + i, y0, z0]) : C('#34362f'), { cap: false, up: [1, 0, 0] });
      }
    if (v.op) {
      // drátěná klec, na třetím stupni plechové lamely
      const m = v.op > 2 ? 5 : 3;
      for (let j = 1; j <= m; j++) {
        const [y, z] = F(j / (m + 1));
        lat(
          g,
          [A, y + 0.03, z + 0.06, B, y + 0.03, z + 0.06],
          v.op > 1 ? 0.14 : 0.025,
          v.op > 1 ? 0.045 : 0.025,
          v.op > 1 ? p => dk(v.P(p), 0.9) : '#5b584f',
          { n: 16, e: KOV * 0.6 }
        );
      }
    }
  });
  for (const [x, s] of [
    [A, -1],
    [B, 1]
  ]) {
    celoVozu(g, x, s, Y0, 2.9, W * 0.94, p => dk(c(p), 0.78));
    dil(g, x + s * 0.03, Y0, 0, 0.06, 1.7, 0.86, CK, { rovny: true });
  }
  lat(g, [A - 0.05, 3.68, 0, B + 0.05, 3.68, 0], 0.16, 0.09, '#34362f', { n: 4 });
}
/** Trojúhelníková výplň na boku. */
const list = (g: GB, P: [number, number][], z: number, c: C3) => t3(g, [P[0][0], P[0][1], z], [P[1][0], P[1][1], z], [P[2][0], P[2][1], z], c);
/** Cisterna: nýtovaný kotel v pásech, lávka a dóm. */
function cisternova(g: GB, v: V) {
  const { CK, c } = v,
    y = 2.24,
    R = 1.22;
  dil(g, 0, 1.12, 0, L, 0.08, 2.6, p => dk(CK(p), 1.1), { rovny: true });
  if (v.op < 3) {
    const n = 26;
    patch(
      g,
      n,
      20,
      (u, w) => {
        const a = w * TAU,
          x = lp(A + 0.5, B - 0.5, u);
        return [x, y + Math.sin(a) * R, Math.cos(a) * R];
      },
      p => dk(c(p), lp(0.55, 1.12, sst(1.2, 3.2, p[1])))
    );
    for (const s of [-1, 1])
      rotX(
        g,
        s > 0 ? B - 0.5 : A + 0.5,
        y,
        0,
        s > 0 ? [R, 0, R * 0.86, 0.2, R * 0.45, 0.32, 0, 0.36] : [0, -0.36, R * 0.45, -0.32, R * 0.86, -0.2, R, 0],
        p => dk(c([p[0], p[1], p[2]]), 0.8),
        20
      );
    for (const x of [-4.6, -2.3, 0, 2.3, 4.6]) {
      rotX(g, x - 0.05, y, 0, [R + 0.025, 0, R + 0.025, 0.1], '#34332f', 20, { e: KOV * 0.6 });
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * TAU;
        dil(g, x, y + Math.sin(a) * (R + 0.03) - 0.015, Math.cos(a) * (R + 0.03), 0.04, 0.03, 0.03, '#6c6a61', { rovny: true, e: KOV });
      }
    }
    // stékance od plnicích hrdel
    obe(g, () => {
      for (const x of [-3.4, 0.1, 3.5])
        for (let j = 0; j < 5; j++) {
          const X = x + (j - 2) * 0.09,
            a0 = 1.25,
            a1 = 1.25 - 0.5 - 0.7 * nz(X * 9, 2);
          for (let k = 0; k < 4; k++) {
            const P = (t: number, d: number): V3 => {
              const a = lp(a0, a1, t);
              return [X + d, y + Math.sin(a) * (R + 0.006), Math.cos(a) * (R + 0.006)];
            };
            q4(g, P((k + 1) / 4, -0.025), P((k + 1) / 4, 0.025), P(k / 4, 0.03), P(k / 4, -0.03), '#15130f');
          }
        }
    });
    if (v.op > 1)
      obe(g, () => {
        for (let i = 0; i < 6; i++) {
          const a = lp(A + 0.5, B - 0.5, i / 6) + 0.02,
            b = lp(A + 0.5, B - 0.5, (i + 1) / 6) - 0.02;
          pancir(g, [a, 1.2, R + 0.12, b, 1.2, R + 0.12, b, 2.5, R + 0.12, a, 2.5, R + 0.12], v.q, { ny: 6, c: v.P, t: 0.04 });
        }
      });
  } else trup(g, v.q, A + 0.1, B - 0.1, { hz: 1.44, hv: 0.8, y0: 1.0, y1: 2.35, y2: 3.42, n: 6, c: v.P, zk: 0.45 });
  const yt = v.op < 3 ? y + R : 3.42;
  // dóm, hrdla, lávka se zábradlím
  g.at(0, yt - 0.1, 0, g => {
    rot(g, B2([0.5, 0, 0.46, 0.06, 0.46, 0.42, 0.52, 0.44, 0.52, 0.5, 0.3, 0.6, 0, 0.62]), p => dk(c([p[0], 3, p[2]]), 0.95), { seg: 16 });
    for (let i = 0; i < 8; i++)
      dil(g, Math.cos((i / 8) * TAU) * 0.48, 0.44, Math.sin((i / 8) * TAU) * 0.48, 0.05, 0.1, 0.05, OCEL, { rovny: true, e: KOV });
  });
  for (const x of [-3.4, 3.5]) g.at(x, yt - 0.06, 0, g => (rot(g, B2([0.2, 0, 0.2, 0.2, 0.26, 0.21, 0.26, 0.27, 0, 0.28]), '#3a3b37', { seg: 10, e: KOV * 0.5 }), rot(g, B2([0.02, 0.28, 0.02, 0.36, 0.15, 0.36, 0.15, 0.39, 0, 0.39]), '#54291f', { seg: 10 }))); // prettier-ignore
  for (const s of [1, -1]) {
    lat(g, [A + 0.6, yt + 0.12, s * 0.62, B - 0.6, yt + 0.12, s * 0.62], 0.3, 0.03, CK, { n: 6 });
    for (let i = 0; i <= 6; i++)
      lat(g, [lp(A + 0.7, B - 0.7, i / 6), yt + 0.12, s * 0.76, lp(A + 0.7, B - 0.7, i / 6), yt + 0.72, s * 0.76], 0.026, 0.026, '#4b4a44', {
        cap: false
      });
    for (const k of [0.42, 0.72]) lat(g, [A + 0.7, yt + k, s * 0.76, B - 0.7, yt + k, s * 0.76], 0.026, 0.026, '#4b4a44', { cap: false });
  }
  obe(g, () => {
    lat(g, [-1.4, 1.1, R + 0.2, -0.95, yt + 0.12, 0.72], 0.04, 0.04, CK, { cap: false });
    lat(g, [-0.95, 1.1, R + 0.2, -0.5, yt + 0.12, 0.72], 0.04, 0.04, CK, { cap: false });
    for (let i = 1; i < 8; i++) {
      const t = i / 8;
      lat(
        g,
        [lp(-1.4, -0.95, t), lp(1.1, yt + 0.12, t), lp(R + 0.2, 0.72, t), lp(-0.95, -0.5, t), lp(1.1, yt + 0.12, t), lp(R + 0.2, 0.72, t)],
        0.025,
        0.025,
        CK,
        { cap: false }
      );
    }
    // výpustné potrubí s koly ventilů
    had(g, [-3.6, 1.3, 1.2, -3.6, 0.86, 1.36, -2.6, 0.66, 1.36, 2.6, 0.66, 1.36, 3.6, 0.86, 1.36, 3.6, 1.3, 1.2], 14, 0.07, '#3b3a35', { seg: 7 });
  });
}
/** Plošina s nízkou kabinou na jednom konci. */
function plosina(g: GB, v: V, kab: [number, number] | null) {
  const { CK, c } = v,
    w = drev('#5a4a38', v.q, 2, 0.8);
  dil(g, 0, 1.1, 0, L, 0.1, 2.8, p => dk(w([p[0], 7, p[2]]), 0.8), { rovny: true });
  for (let i = 0; i < 30; i++) cara(g, [A + 0.2 + i * 0.4, 1.203, -1.38, A + 0.2 + i * 0.4, 1.203, 1.38], 0.03, [0, 1, 0], '#1f1b17');
  if (v.op < 3)
    obe(g, () => {
      // sklopné bočnice
      for (let i = 0; i < 6; i++) {
        const a = lp(A, B, i / 6) + 0.03,
          b = lp(A, B, (i + 1) / 6) - 0.03;
        if (v.op > 0)
          pancir(g, [a, 1.12, W + 0.02, b, 1.12, W + 0.02, b, v.op > 1 ? 2.06 : 1.72, W + 0.02, a, v.op > 1 ? 2.06 : 1.72, W + 0.02], v.q, { ny: 6, c: v.op > 1 ? v.P : c, t: 0.05 }); // prettier-ignore
        else dil(g, (a + b) / 2, 1.14, W, b - a, 0.52, 0.06, p => dk(c(p), 0.95), { b: 0.02 });
        lat(g, [a, 1.05, W + 0.05, a, v.op > 1 ? 2.08 : 1.74, W + 0.05], 0.05, 0.08, CK, { cap: false, up: [1, 0, 0] });
      }
    });
  else
    trup(g, v.q, A + 0.05, B - 0.05, {
      hz: 1.48,
      hv: 1.24,
      y0: 0.86,
      y1: 1.66,
      y2: 2.12,
      n: 6,
      c: v.P,
      zk: 0.4,
      pr: i => (i % 2 ? [0.3, 0.55, 0.7, 0.7] : undefined)
    });
  if (kab) {
    const [a, b] = kab,
      m = (a + b) / 2;
    dil(g, m, 1.18, 0, b - a, 1.82, 2.5, p => dk(v.op > 1 ? v.P(p) : c(p), 1), { b: 0.1 });
    dil(g, m, 3.0, 0, b - a + 0.16, 0.08, 2.66, '#2c2d2a', { b: 0.03 });
    obe(g, sd => {
      dil(g, a + 0.42, 1.2, 1.26, 0.6, 1.6, 0.04, p => dk(c(p), 0.75), { rovny: true });
      oknoVozu(g, v, sd, b - 0.6, 2.2, 0.62, 0.42, 1.26);
    });
  }
}
/** Zkosený pancéřový trup: třetí stupeň pancíře na každém krytém voze. */
function pevnost(g: GB, v: V) {
  trup(g, v.q, A, B, { hz: 1.5, hv: 1.1, y0: 0.78, y1: 2.34, y2: 3.3, n: 6, c: v.P, zk: 0.3 });
  obe(g, () => {
    const [k, e] = skvira(v, 0.95);
    for (let i = 0; i < 6; i++) {
      const x = lp(A, B, (i + 0.5) / 6);
      if (i === 5 || i === 0) {
        // těžké dveře s koly závor
        const X = i ? x + 0.2 : x - 0.2;
        pancir(g, [X - 0.44, 0.92, 1.55, X + 0.44, 0.92, 1.55, X + 0.44, 2.28, 1.55, X - 0.44, 2.28, 1.55], v.q, { ny: 4, c: v.P, t: 0.06 });
        g.at(X, 1.55, 1.6, g => {
          for (let j = 0; j < 10; j++) {
            const a = (j / 10) * TAU,
              b = ((j + 1) / 10) * TAU;
            nos(g, [Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0], [Math.cos(b) * 0.15, Math.sin(b) * 0.15, 0], 0.03, 0.03, '#6c6a61', {
              cap: false,
              e: KOV
            });
          }
          for (let j = 0; j < 3; j++)
            nos(g, [0, 0, 0], [Math.cos(j * 2.1) * 0.15, Math.sin(j * 2.1) * 0.15, 0], 0.025, 0.025, '#6c6a61', { cap: false, e: KOV });
        });
        for (const y of [0.4, 0.62]) dil(g, X, y, 1.5, 0.66, 0.035, 0.24, v.CK, { rovny: true });
        continue;
      }
      // průzor s masivní obrubou, škvírou jde světlo
      dil(g, x, 1.78, 1.515, 1.02, 0.3, 0.07, p => dk(v.P(p), 0.78), { b: 0.03, e: KOV * 0.5 });
      dil(g, x, 1.88, 1.552, 0.78, 0.075, 0.012, k, { rovny: true, ao: 0, e });
      dil(g, x, 2.06, 1.56, 1.1, 0.045, 0.14, p => dk(v.P(p), 1.1), { rovny: true, rx: 0.35 });
    }
    // madla a háky na skosení
    for (let i = 0; i < 5; i++) tyc(g, [lp(A + 1.6, B - 1.6, i / 4) - 0.2, 2.9, 1.32, lp(A + 1.6, B - 1.6, i / 4) - 0.2, 2.96, 1.4, lp(A + 1.6, B - 1.6, i / 4) + 0.2, 2.96, 1.4, lp(A + 1.6, B - 1.6, i / 4) + 0.2, 2.9, 1.32], 0.018, '#4b4a44', { seg: 4 }); // prettier-ignore
  });
}

// ═════════════ nástavby podle druhu ═════════════
const sudNaStrese = (g: GB, v: V, x: number, y: number) => {
  // dřevěný sud s obručemi, naležato
  rotX(
    g,
    x - 0.95,
    y + 0.5,
    0,
    [0, 0, 0.4, 0, 0.47, 0.3, 0.5, 0.95, 0.47, 1.6, 0.4, 1.9, 0, 1.9],
    p => dk(mx('#5a4632', '#33291f', nz2(p[0] * 1.2, Math.atan2(p[1] - y - 0.5, p[2]) * 5, 2)), 0.9),
    14
  );
  for (const k of [0.16, 0.62, 1.24, 1.7]) rotX(g, x - 0.95 + k, y + 0.5, 0, [0.5, 0, 0.5, 0.06], '#2f2d2a', 14, { e: KOV * 0.7 });
  for (const s of [-0.6, 0.6]) dil(g, x + s, y - 0.06, 0, 0.14, 0.24, 1.0, v.CK, { rovny: true });
};
const NASTAVBA: Record<string, (g: GB, v: V, y: number) => void> = {
  sluzba(g, v, y) {
    komin(g, -4.4, y - 0.12, 0.5, 0.75);
    vetrak(g, 0.6, y + 0.12, 0);
    vetrak(g, 4.6, y + 0.12, 0);
    // bedny pod plachtou na střeše
    dil(g, -1.9, y + 0.1, 0, 2.0, 0.42, 1.0, p => dk(mx('#4b4d3d', '#33342b', nz2(p[0] * 3, p[2] * 3, p[1] * 3)), 0.95), { b: 0.14 });
    for (const x of [-2.5, -1.9, -1.3]) lat(g, [x, y + 0.53, -0.55, x, y + 0.53, 0.55], 0.03, 0.03, '#2a2520');
  },
  spaci(g, _v, y) {
    for (let i = 0; i < 7; i++) if (i !== 3) vetrak(g, -4.5 + i * 1.5, y + 0.1, i % 2 ? 0.3 : -0.3, 0.85);
    komin(g, 4.9, y - 0.1, -0.5, 0.55, 0.08);
  },
  jidelni(g, v, y) {
    komin(g, -4.4, y - 0.12, -0.45, 0.9, 0.14);
    komin(g, -3.6, y - 0.12, 0.45, 0.66, 0.12);
    // digestoř s velkými žaluziemi
    dil(g, -0.6, y + 0.02, 0, 3.6, 0.42, 1.1, p => dk(v.t(p), 0.9), { b: 0.04 });
    obe(g, () => {
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 3; j++) dil(g, -2.1 + i * 0.6, y + 0.09 + j * 0.1, 0.56, 0.48, 0.03, 0.05, '#1d1c1a', { rovny: true });
    });
    for (const x of [-1.6, 0.4]) vetrak(g, x, y + 0.5, 0, 1.2);
  },
  dilna(g, v, y) {
    // prosklený světlík a jeřábek s řetězem na čele
    const [c, e] = skvira(v, 0.4);
    obe(g, () => {
      for (let i = 0; i < 8; i++) {
        const a = -3 + i * 0.62;
        q4(
          g,
          [a, y + 0.02, 0.62],
          [a + 0.6, y + 0.02, 0.62],
          [a + 0.6, y + 0.42, 0.06],
          [a, y + 0.42, 0.06],
          v.on && i % 3 !== 1 ? dk(bar(c, [0, 0, 0]), 0.55 + 0.3 * nz(i * 3, 1)) : '#1d2426',
          v.on && i % 3 !== 1 ? dk(bar(c, [0, 0, 0]), 0.42) : undefined,
          v.on && i % 3 !== 1 ? dk(bar(c, [0, 0, 0]), 0.2) : undefined,
          v.on && i % 3 !== 1 ? dk(bar(c, [0, 0, 0]), 0.26) : undefined,
          v.on && i % 3 !== 1 ? e * 0.7 : -0.5
        );
        lat(g, [a - 0.01, y + 0.02, 0.64, a - 0.01, y + 0.44, 0.07], 0.05, 0.05, '#2f302c', { cap: false });
      }
    });
    lat(g, [-3.1, y + 0.45, 0, 2.05, y + 0.45, 0], 0.1, 0.06, '#2f302c');
    g.at(-4.9, y, 0, g => rot(g, B2([0.16, 0, 0.12, 0.08, 0.09, 0.95]), '#4a463c', { seg: 9 }));
    nos(g, [-4.9, y + 0.9, -0.5], [-4.9, y + 1.02, 1.9], 0.12, 0.16, '#5a5344', { e: KOV * 0.4 });
    nos(g, [-4.9, y + 0.3, 0], [-4.9, y + 0.95, 1.1], 0.06, 0.06, '#5a5344');
    tyc(g, [-4.9, y + 0.96, 1.78, -4.9, y - 0.7, 1.78], 0.02, '#6c6a61', { seg: 4, e: KOV });
    dil(g, -4.9, y - 0.95, 1.78, 0.16, 0.25, 0.12, '#3a3b37', { b: 0.03, e: KOV });
  },
  nakladni(g, v, y) {
    // lávka po hřebeni, na každém voze jiný náklad pod plachtou
    lat(g, [A + 0.3, y + 0.03, 0, B - 0.3, y + 0.03, 0], 0.46, 0.05, drev('#5a4a38', v.q, 0, 0.8), { n: 8 });
    const k = v.i % 3;
    if (v.os < 2 && k !== 2)
      for (const [x, w] of k
        ? [
            [-3.2, 2.4],
            [3.4, 1.6]
          ]
        : [[2.9, 3.0]]) {
        dil(g, x, y + 0.06, 0, w, 0.5, 1.3, p => dk(mx(k ? '#4a4b3c' : '#4d3f33', '#2e2c26', nz2(p[0] * 2.6, p[2] * 2.6, p[1] * 3)), 0.95), {
          b: 0.18
        });
        for (let i = 0; i < 3; i++)
          lat(g, [x + (i - 1) * w * 0.32, y + 0.57, -0.68, x + (i - 1) * w * 0.32, y + 0.57, 0.68], 0.035, 0.035, '#241f1a');
      }
  },
  kasarna(g, v, y) {
    komin(g, -3.4, y - 0.1, 0.5, 0.7);
    komin(g, 3.4, y - 0.1, -0.5, 0.7);
    if (v.os < 1)
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) pytel(g, s * 5.1, y - 0.04, -0.75 + i * 0.5, 0.36, 0.22, 0.5, '#6a604b', v.q, 0.06 * i);
    vetrak(g, -1.4, y + 0.05, 0);
    vetrak(g, 1.7, y + 0.05, 0);
  },
  cisterna() {},
  elektrarna(g, v, y) {
    // dva výfuky, chladiče s větráky a kabely po střeše
    for (const x of [-4.7, -3.9]) komin(g, x, y - 0.05, -0.35, 1.15, 0.13);
    for (const x of [-1.7, 0.6, 2.9]) {
      dil(g, x, y, 0, 1.9, 0.3, 1.3, '#383b3a', { b: 0.04 });
      g.at(x, y + 0.3, 0, g => {
        rot(g, B2([0.6, 0, 0.6, 0.1, 0.54, 0.12, 0.52, 0.03, 0, 0.03]), '#2b2d2c', { seg: 16 });
        for (let i = 0; i < 6; i++) (g.push().ry((i / 6) * PI), g.at(0, 0.09, 0, g => g.box(1.06, 0.02, 0.05, '#55584f', { ao: 0 })), g.pop());
      });
    }
    obe(g, () => {
      // velké žaluzie na boku a varovné světlo
      if (v.op < 2)
        for (const x of [-2.6, 1.6]) {
          q4(g, [x - 1, 1.3, W + 0.07], [x + 1, 1.3, W + 0.07], [x + 1, 1.94, W + 0.07], [x - 1, 1.94, W + 0.07], '#100f0e');
          for (let j = 0; j < 6; j++)
            lat(g, [x - 1, 1.36 + j * 0.11, W + 0.1, x + 1, 1.36 + j * 0.11, W + 0.1], 0.06, 0.03, '#4b4e49', { cap: false });
        }
      for (let i = 0; i < 6; i++)
        g.at(-5 + i * 2, y + 0.02, 0.66, g => rot(g, B2([0.05, 0, 0.09, 0.03, 0.05, 0.07, 0.09, 0.1, 0.05, 0.14, 0.03, 0.2]), '#5b4a3a', { seg: 8 }));
      had(g, [-5, y + 0.2, 0.66, -4, y + 0.12, 0.66, -3, y + 0.2, 0.66, -2, y + 0.12, 0.66, -1, y + 0.2, 0.66, 0, y + 0.12, 0.66, 1, y + 0.2, 0.66, 2, y + 0.12, 0.66, 3, y + 0.2, 0.66, 4, y + 0.12, 0.66, 5, y + 0.2, 0.66], 30, 0.025, '#171513', { seg: 4 }); // prettier-ignore
    });
  },
  sklenik(g, v) {
    komin(g, -5.5, 3.3, 0.5, 0.8, 0.09);
    // nádrž na dešťovku na konci
    g.at(5.45, 2.9, 0, g => rot(g, B2([0.4, 0, 0.42, 0.5, 0.42, 0.9, 0.36, 0.94, 0, 0.96]), p => dk(v.t([p[0], 2, p[2]]), 1), { seg: 12 }));
  },
  lazne(g, v, y) {
    sudNaStrese(g, v, -2.6, y);
    sudNaStrese(g, v, 1.5, y);
    komin(g, -5.1, y - 0.1, 0.45, 0.95, 0.14);
    had(g, [-4.6, y + 0.05, 0.5, -4.1, y + 0.5, 0.4, -3.6, y + 0.5, 0], 8, 0.05, '#4a4a43', { seg: 6 });
    had(g, [-1.6, y + 0.45, 0, -0.6, y + 0.7, 0, 0.5, y + 0.45, 0], 8, 0.05, '#4a4a43', { seg: 6 });
    obe(g, () => had(g, [-1.5, 3.2, W + 0.06, -1.5, 2.0, W + 0.12, -2.2, 1.5, W + 0.12, -4.4, 1.5, W + 0.12], 12, 0.045, '#4a4a43', { seg: 5 }));
  },
  radio(g, v, y) {
    for (const x of [-5.1, -1.7, 1.7, 5.1]) {
      for (const z of [-0.5, 0.5]) lat(g, [x, y, z, x, y + 0.78, z], 0.05, 0.05, '#4f5049', { cap: false });
      lat(g, [x, y + 0.78, -0.75, x, y + 0.78, 0.75], 0.05, 0.05, '#4f5049');
      for (const z of [-0.7, -0.25, 0.25, 0.7])
        g.at(x, y + 0.8, z, g => rot(g, B2([0.03, 0, 0.055, 0.03, 0.03, 0.07, 0.05, 0.1, 0, 0.12]), '#5b4a3a', { seg: 7 }));
    }
    for (const z of [-0.7, -0.25, 0.25, 0.7]) lat(g, [-5.1, y + 0.9, z, 5.1, y + 0.9, z], 0.02, 0.02, '#171513');
    // příhradový stožár a talíř z drátu
    const [c, e] = zar('#ff2a14', 1.4);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) lat(g, [3.4 + a * 0.24, y, b * 0.24, 3.4 + a * 0.05, y + 2.7, b * 0.05], 0.035, 0.035, '#5a5a52', { cap: false }); // prettier-ignore
    for (let i = 0; i < 6; i++) {
      const t = i / 6,
        u = (i + 1) / 6,
        R = (k: number) => lp(0.24, 0.05, k);
      for (const z of [1, -1]) {
        cara(g, [3.4 - R(t), y + 2.7 * t, z * R(t), 3.4 + R(u), y + 2.7 * u, z * R(u)], 0.025, [0, 0, z], '#4f4f48');
        cara(g, [3.4 + z * R(t), y + 2.7 * t, -R(t), 3.4 + z * R(u), y + 2.7 * u, R(u)], 0.025, [z, 0, 0], '#4f4f48');
      }
    }
    g.at(3.4, y + 2.7, 0, g => rot(g, B2([0.06, 0, 0.09, 0.05, 0.08, 0.16, 0, 0.2]), v.on ? c : '#4a1712', { seg: 8, e: v.on ? e : 0 }));
    g.push()
      .t(-3.4, y + 0.12, 0)
      .ry(0.5);
    rot(g, B2([0.3, -0.1, 0.24, 0.12, 0.09, 0.16, 0.08, 0.5]), '#3b3d39', { seg: 10 });
    g.t(0.1, 0.95, 0).rz(-0.95);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU,
        b = ((i + 1) / 12) * TAU,
        F = (w: number, r: number): V3 => [Math.cos(w) * r, r * r * 0.42, Math.sin(w) * r];
      for (let k = 0; k < 3; k++) nos(g, F(a, k * 0.28 + 0.02), F(a, (k + 1) * 0.28), 0.024, 0.024, '#5a5a52', { cap: false });
      for (const r of [0.45, 0.84]) nos(g, F(a, r), F(b, r), 0.026, 0.026, '#5a5a52', { cap: false });
    }
    nos(g, [0, 0, 0], [0, 0.7, 0], 0.035, 0.035, '#5a5a52');
    g.pop();
  },
  lekarsky(g, v, y) {
    // vybledlé kříže na boku a na střeše
    const K = (p: V3): C3 => mx('#5e261d', '#3a201b', nz2(p[0] * 4, p[1] * 4, p[2] * 4)),
      z = W + (v.op > 2 ? 0.13 : v.op > 1 ? 0.13 : 0.03);
    obe(g, () => {
      if (v.op < 3) {
        dil(g, 0, 1.28, z, 0.2, 0.6, 0.02, K, { rovny: true });
        dil(g, 0, 1.48, z, 0.6, 0.2, 0.022, K, { rovny: true });
      }
    });
    dil(g, 0.6, y + 0.17, 0, 1.6, 0.02, 0.42, K, { rovny: true });
    dil(g, 0.6, y + 0.175, 0, 0.42, 0.02, 1.0, K, { rovny: true });
    komin(g, -4.8, y - 0.1, 0.4, 0.6, 0.09);
    vetrak(g, -2.6, y + 0.12, 0, 1.2);
    vetrak(g, 3, y + 0.12, 0, 1.2);
  },
  velitelsky(g, v, y) {
    // pozorovací kupole, dálkoměr a stožáry
    const P = (p: V3) => dk(v.P([p[0], 3, p[2]]), lp(0.85, 1.1, sst(0, 0.8, p[1]))),
      [c, e] = skvira(v, 0.8);
    g.at(1.2, y - 0.05, 0, g => {
      rot(g, B2([0.95, 0, 0.95, 0.12, 0.84, 0.16, 0.84, 0.56, 0.7, 0.78, 0, 0.86]), P, { seg: 16 });
      for (let i = 0; i < 8; i++) (g.push().ry((i / 8) * TAU), dil(g, 0.845, 0.3, 0, 0.02, 0.09, 0.42, c, { rovny: true, ao: 0, e }), dil(g, 0.87, 0.41, 0, 0.08, 0.04, 0.5, '#33342f', { rovny: true }), g.pop()); // prettier-ignore
      // dálkoměr napříč
      rotZ(g, 0, 1.0, -1.05, [0, 0, 0.08, 0.01, 0.08, 2.08, 0, 2.1], '#3a3c36');
      for (const s of [-1, 1]) rotZ(g, 0, 1.0, s * 0.95 - 0.12, [0.12, 0, 0.12, 0.24], '#2c2d29');
    });
    for (const [x, h] of [
      [4.2, 1.7],
      [4.7, 1.35],
      [5.2, 1.0]
    ])
      (tyc(g, [x, y - 0.05, 0.3, x, y + h, 0.3], [0.04, 0.015], '#5a5a52', { seg: 5 }),
        g.at(x, y - 0.02, 0.3, g => rot(g, B2([0.09, 0, 0.07, 0.1, 0, 0.12]), '#4a3b30', { seg: 7 })));
    vetrak(g, -1.2, y + 0.1, 0);
  },
  svetlomet(g, v) {
    // dva protiletadlové světlomety na otočných stolech
    for (const [x, a, kl] of [
      [-0.4, 0.5, 0.42],
      [3.6, -0.35, 0.62]
    ]) {
      svetlomet1(g, v, x, a, kl);
      had(g, [x - 0.7, 1.3, 0.7, x - 1.4, 1.25, 0.9, x - 2.0, 1.26, 0.6], 6, 0.05, '#171513', { seg: 5 });
    }
    dil(g, 5.5, 1.2, 0, 0.7, 0.6, 1.4, '#383b36', { b: 0.04 });
  },
  jerabovy(g, v) {
    // otočný jeřáb se složeným výložníkem, kolejnice a pražce
    jerab(g, v);
    // hromada kolejnic a pražců na druhé půlce
    for (let i = 0; i < 6; i++)
      lat(
        g,
        [0.2, 1.3 + (i > 2 ? 0.16 : 0), -1.1 + (i % 3) * 0.26, 5.6, 1.3 + (i > 2 ? 0.16 : 0), -1.1 + (i % 3) * 0.26],
        0.07,
        0.15,
        p => mx('#5b4a40', '#7a746a', nz(p[0] * 2, i)),
        { n: 4, e: KOV * 0.4 }
      );
    for (let i = 0; i < 12; i++)
      dil(g, 1.0 + (i % 6) * 0.72, 1.22 + (i > 5 ? 0.17 : 0), 0.75, 0.24, 0.16, 1.1, p => dk('#3d3127', 0.8 + 0.5 * nz(i, p[2] * 3)), {
        rovny: true
      });
  },
  obranny(g, v, y) {
    // pevnost sama o sobě: věž a hradba z pytlů
    vezicka(g, 1.7, y, 0.82, false, p => v.P(p));
    if (v.os < 1)
      for (let i = 0; i < 9; i++)
        pytel(g, -4.8 + (i % 5) * 0.52 + (i > 4 ? 0.26 : 0), y - 0.02 + (i > 4 ? 0.2 : 0), 0.42, 0.5, 0.22, 0.34, '#6a604b', v.q, 0.05 * i);
    vetrak(g, 4.6, y, 0);
    obe(g, () => {
      // ostnatý drát na střeše
      for (let i = 0; i < 22; i++) {
        const x = A + 0.4 + i * 0.52,
          a = i * 1.9;
        nos(
          g,
          [x, y - 0.1 + 0.13 * Math.sin(a), 0.95 + 0.13 * Math.cos(a)],
          [x + 0.52, y - 0.1 + 0.13 * Math.sin(a + 1.9), 0.95 + 0.13 * Math.cos(a + 1.9)],
          0.018,
          0.018,
          '#5b584f',
          { cap: false }
        );
      }
    });
  },
  delovy(g, v) {
    const y = v.op > 2 ? 2.12 : 1.26;
    delo(g, v, y);
    const yb = v.op > 2 ? 2.12 : 1.22;
    for (const x of [-4.6, -3.7]) for (const z of [-0.6, 0.6]) dil(g, x, yb, z, 0.8, 0.44, 0.9, p => dk(mx(v.t(p), '#33352f', 0.4), 1), { b: 0.03 });
    for (let i = 0; i < 6; i++) pytel(g, 4.9 + (i % 2) * 0.4, yb, -1 + (i % 6) * 0.4, 0.46, 0.24, 0.42, '#6a604b', v.q, 0.06 * i);
  },
  salonni(g, v, y) {
    // těžké větráky, stříšky a tlumené lampičky u dveří
    for (let i = 0; i < 5; i++) vetrak(g, -4 + i * 2, y + 0.12, 0, 1.25);
    komin(g, 5.2, y - 0.1, 0.5, 0.5, 0.09);
    const m = '#6e5d3a';
    if (v.op < 3)
      obe(g, () => {
        for (const yy of [1.24, 3.04])
          lat(g, [A + 0.1, yy, W + (v.op > 1 ? 0.12 : 0.02), B - 0.1, yy, W + (v.op > 1 ? 0.12 : 0.02)], 0.03, 0.03, m, { n: 4, e: KOV });
      });
  }
};
/** Protiletadlový světlomet na otočném stole: x = kde stojí, a = kam se dívá, kl = náklon. */
function svetlomet1(g: GB, v: V, x: number, a: number, kl: number) {
  const y = 1.24;
  g.at(x, y, 0, g => rot(g, B2([0.95, 0, 0.95, 0.12, 0.75, 0.18, 0.5, 0.2]), '#33352f', { seg: 18 }));
  g.push()
    .t(x, y + 0.2, 0)
    .ry(a);
  for (const s of [-1, 1]) {
    lat(g, [-0.35, 0, s * 0.86, 0, 0.95, s * 0.86], 0.09, 0.1, '#3d3f39', { cap: false });
    lat(g, [0.35, 0, s * 0.86, 0, 0.95, s * 0.86], 0.09, 0.1, '#3d3f39', { cap: false });
    rotZ(g, 0, 0.95, s > 0 ? 0.74 : -0.98, [0.16, 0, 0.16, 0.24, 0, 0.24], '#2c2d29');
  }
  dil(g, 0, 0, 0, 0.9, 0.14, 1.8, '#33352f', { b: 0.03 });
  g.t(0, 0.95, 0).rz(kl);
  rotX(
    g,
    -0.45,
    0,
    0,
    [0, 0, 0.3, 0.01, 0.56, 0.1, 0.72, 0.28, 0.74, 0.4, 0.74, 0.98, 0.78, 0.99, 0.78, 1.08, 0.7, 1.08],
    p => dk(v.t([p[0], 2 + p[1], p[2]]), lp(0.75, 1.15, sst(-0.6, 0.6, p[1]))),
    22
  );
  for (let i = 0; i < 3; i++) rotX(g, -0.1 + i * 0.2, 0, 0, [0.76, 0, 0.76, 0.04], '#2c2d29', 22);
  dil(g, -0.3, 0.62, 0, 0.4, 0.22, 0.3, '#33352f', { b: 0.03 });
  reflektor(g, 0.6, 0, 0, 0.68, v.q, { kruh: '#3d3f39', hl: 0.03, seg: 22 });
  for (let i = -2; i <= 2; i++) lat(g, [0.66, -0.66, i * 0.26, 0.66, 0.66, i * 0.26], 0.02, 0.03, '#1f201d', { cap: false });
  g.pop();
}
/** Otočný jeřáb se složeným výložníkem; stojí na x = -1.6. */
function jerab(g: GB, v: V) {
  const P = (p: V3) => dk(v.c([p[0] - 1, p[1] + 1.4, p[2]]), 1);
  g.at(-1.6, 1.22, 0, g => rot(g, B2([0.9, 0, 0.9, 0.14, 0.7, 0.18, 0.7, 0.3]), '#33352f', { seg: 18 }));
  g.push().t(-1.6, 1.52, 0).ry(0.0);
  dil(g, -0.5, 0, 0, 1.7, 1.15, 1.7, P, { b: 0.08 });
  dil(g, -1.45, 0, 0, 0.5, 0.95, 1.9, '#2c2d29', { b: 0.05 });
  const [c, e] = skvira(v, 0.6);
  obe(g, () => dil(g, -0.15, 0.62, 0.855, 0.62, 0.34, 0.01, c, { rovny: true, ao: 0, e }));
  for (const z of [-0.36, 0.36]) lat(g, [0.3, 0.3, z, 6.4, 1.35, z * 0.5], 0.09, 0.12, '#5b503c', { n: 5, e: KOV * 0.4 });
  for (const z of [-0.36, 0.36]) lat(g, [0.3, 0.85, z, 6.4, 1.52, z * 0.5], 0.06, 0.08, '#5b503c', { n: 5, e: KOV * 0.4 });
  for (let i = 0; i < 9; i++) {
    const a = i / 9,
      b = (i + 1) / 9,
      F = (u: number, h: boolean, z: number): V3 => [lp(0.3, 6.4, u), h ? lp(0.85, 1.52, u) : lp(0.3, 1.35, u), z * lp(0.36, 0.18, u)];
    for (const z of [-1, 1]) nos(g, F(a, i % 2 === 0, z), F(b, i % 2 !== 0, z), 0.045, 0.045, '#4b4334', { cap: false });
  }
  rotZ(g, 6.4, 1.42, -0.14, [0.2, 0, 0.2, 0.05, 0.14, 0.08, 0.14, 0.2, 0.2, 0.23, 0.2, 0.28], '#33352f');
  tyc(g, [6.55, 1.4, 0, 6.55, 0.52, 0], 0.02, '#6c6a61', { seg: 4, e: KOV });
  had(g, [6.55, 0.55, 0, 6.55, 0.4, 0, 6.68, 0.3, 0, 6.72, 0.42, 0], 6, 0.045, '#54291f', { seg: 6 });
  for (const z of [-0.2, 0.2]) tyc(g, [-1.2, 1.1, z, 6.3, 1.6, z * 0.5], 0.018, '#6c6a61', { seg: 3 });
  g.pop();
}
/** Velká dělová věž na barbetě; stojí na x = 0,6. */
function delo(g: GB, v: V, y: number) {
  // velká dělová věž na barbetě, zásobníky střel kolem
  const P = (p: V3) => dk(v.P([p[0] + 0.6, p[1] + y, p[2]]), lp(0.82, 1.14, sst(0, 1.4, p[1])));
  g.at(0.6, y, 0, g => {
    rot(g, B2([1.42, 0, 1.42, 0.34, 1.3, 0.38]), p => dk(v.P([p[0], 1.5, p[2]]), 0.7), { seg: 24 });
    for (let i = 0; i < 20; i++)
      dil(g, Math.cos((i / 20) * TAU) * 1.36, 0.36, Math.sin((i / 20) * TAU) * 1.36, 0.07, 0.05, 0.07, '#6c6a61', { rovny: true, e: KOV });
    g.ry(0.06);
    rot(g, B2([1.22, 0.38, 1.25, 0.72, 1.16, 1.12, 0.82, 1.42, 0, 1.5]), P, { seg: 24 });
    dil(g, 1.02, 0.52, 0, 0.5, 0.62, 1.16, p => dk(P(p), 0.85), { b: 0.08 });
    for (const z of [-0.26, 0.26]) {
      g.push().t(1.2, 0.86, z).rz(0.1);
      rotX(g, 0, 0, 0, [0.17, 0, 0.17, 0.66, 0.12, 0.74, 0.1, 3.0, 0.17, 3.05, 0.17, 3.45, 0.1, 3.5], '#232522', 12, { e: KOV * 0.35 });
      rotX(g, 3.5, 0, 0, [0.1, 0, 0, 0.001], TMA, 10);
      g.pop();
    }
    g.at(-0.4, 1.42, 0.34, g => rot(g, B2([0.34, 0, 0.34, 0.12, 0.26, 0.17, 0, 0.18]), P, { seg: 12 }));
    dil(g, -1.28, 0.6, 0, 0.4, 0.5, 1.3, p => dk(P(p), 0.8), { b: 0.05 });
    tyc(g, [-0.9, 1.3, -0.5, -0.9, 2.5, -0.5], [0.035, 0.012], '#5a5a52', { seg: 5 });
  });
}
/** Rotační díl podél osy Z. */
function rotZ(g: GB, x: number, y: number, z: number, P: number[], c: CF) {
  g.push()
    .t(x, y, z)
    .rx(PI / 2);
  rot(g, B2(P), c, { seg: 12 });
  g.pop();
}

// ═════════════ vylepšení vagonů ═════════════
function topeni(g: GB, v: V, y: number) {
  const k = v.ka;
  if (!k) return;
  const venku = v.D.s === 'plosina' || v.D.s === 'cisterna' || v.D.s === 'sklo',
    [cz, zz, yz] = v.op > 2 && !venku ? [y, 1.02, y] : [Y1 + 0.06, W - 0.06, Y1 + 0.06];
  void cz;
  // kamínka: plechová roura po boku až nad střechu
  if (!venku) komin(g, -1.05, y - 0.15, 0.56, 0.62, 0.075);
  if (k > 1 && !venku)
    obe(g, () => {
      // parovod v plechovém obalu, ventily a odfuk
      rotX(g, A + 0.15, yz, zz, [0.085, 0, 0.085, L - 0.3], p => mx('#6b665a', '#3f3b34', nz(p[0] * 2.2, p[2])), 8);
      for (let i = 0; i < 9; i++) rotX(g, A + 0.6 + i * 1.33, yz, zz, [0.108, 0, 0.108, 0.07], '#45443e', 8, { e: KOV });
      for (const x of [-3.6, 3.6]) {
        g.at(x, yz + 0.07, zz, g => rot(g, B2([0.03, 0, 0.03, 0.12, 0.11, 0.13, 0.11, 0.16, 0, 0.17]), '#54291f', { seg: 9 }));
        had(g, [x + 0.3, yz, zz + 0.04, x + 0.3, 2.6, W + 0.2, x + 0.3, 1.3, W + 0.2, x + 0.3, 1.0, W + 0.06], 8, 0.04, '#55524a', { seg: 5 });
      }
    });
  if (k > 2 && !venku) {
    // dvojitý plášť: izolační rohože pod pletivem a rozvodná skříň na střeše
    dil(g, -0.1, y - 0.02, -0.35, 1.3, 0.42, 0.8, '#3d3f3a', { b: 0.05 });
    for (const x of [-0.6, 0.4])
      had(g, [x, y + 0.3, -0.35, x, y + 0.72, -0.2, x + 0.3, y + 0.66, 0.35, x + 0.3, y + 0.05, 0.6], 9, 0.09, '#5b5648', { seg: 7 });
    if (v.op < 2)
      obe(g, () => {
        for (let i = 0; i < 7; i++) {
          const x = lp(A + 1.35, B - 1.35, i / 6);
          dil(g, x, 1.2, W + 0.05, 1.2, 0.66, 0.09, p => dk(mx('#5a5546', '#3a372e', nz2(p[0] * 4, p[1] * 4, i)), 0.95 + 0.1 * Math.sin(p[1] * 30)), {
            b: 0.05
          });
          for (const yy of [1.34, 1.72]) lat(g, [x - 0.6, yy, W + 0.105, x + 0.6, yy, W + 0.105], 0.02, 0.03, '#2b2925');
        }
      });
  }
}
function zbrane(g: GB, v: V, y: number) {
  const k = v.os;
  if (!k) return;
  const { D } = v,
    nizky = D.s === 'plosina',
    ys = nizky ? (v.op > 2 ? 2.12 : 1.24) : D.s === 'cisterna' ? y : D.s === 'sklo' ? 3.7 : y,
    zb = v.op > 2 ? 1.52 : v.op > 1 ? W + 0.1 : W + 0.04;
  // střílny: krátké hlavně z boku
  if (!nizky && D.s !== 'cisterna')
    obe(g, sd => {
      for (const x of [-3.2 + sd * 0.4, 3.0 - sd * 0.4]) {
        dil(g, x, 1.4, zb, 0.42, 0.3, 0.09, '#2e302b', { b: 0.03, e: KOV * 0.5 });
        rotZ(g, x, 1.55, zb, [0.045, 0, 0.045, 0.5, 0.025, 0.52, 0.025, 0.86, 0.04, 0.87, 0.04, 0.95, 0, 0.95], '#1f201d');
      }
    });
  if (k < 2) {
    // hnízda z pytlů na obou koncích střechy
    if (D.s === 'cisterna' || D.s === 'sklo') return;
    for (const s of [-1, 1])
      for (let i = 0; i < 11; i++) {
        const j = i > 6 ? 1 : 0,
          a = ((i - (j ? 7 : 0) + (j ? 1.5 : 0)) / 6) * PI;
        if (nizky && s > 0) continue;
        pytel(g, s * 4.9 + Math.cos(a) * 0.62, ys - 0.03 + j * 0.2, Math.sin(a) * 0.62 - 0.2, 0.44, 0.22, 0.34, '#6a604b', v.q, a + PI / 2);
      }
    return;
  }
  const R = k > 2 ? 0.88 : 0.66,
    vz = (x: number, r = R, d = k > 2) => vezicka(g, x, ys + (D.s === 'cisterna' ? 0.1 : 0.02), r, d, p => v.P(p));
  if (!D.bok) vz(D.vez);
  if (D.bok || k > 2)
    // boční věže vysunuté přes bok, na každé straně jedna
    obe(g, sd => {
      const x = D.bok ? sd * 1.6 : 1.9 * sd + 0.4,
        z = zb - 0.12,
        y0 = nizky ? 1.3 : 1.18;
      g.push().t(x, y0, z);
      const P = (p: V3) => dk(v.P([p[0] + x, p[1] + y0, p[2]]), lp(0.75, 1.1, sst(0, 1.1, p[1])));
      rot(g, B2([0, -0.32, 0.34, -0.14, 0.56, 0, 0.58, 0.72, 0.44, 0.96, 0, 1.02]), P, { seg: 16 });
      for (let i = 0; i < 9; i++) {
        const a = -0.3 + (i / 8) * 3.7;
        for (const yy of [0.06, 0.66]) dil(g, Math.cos(a) * 0.58, yy, Math.sin(a) * 0.58, 0.035, 0.035, 0.035, '#6c6a61', { rovny: true, e: KOV });
      }
      dil(g, 0, 0.28, 0.5, 0.5, 0.34, 0.2, p => dk(P(p), 0.8), { b: 0.04 });
      for (const d of k > 2 ? [-0.13, 0.13] : [0])
        rotZ(g, d, 0.45, 0.56, [0.055, 0, 0.055, 0.6, 0.03, 0.63, 0.03, 1.05, 0.05, 1.06, 0.05, 1.16, 0, 1.16], '#1f201d');
      g.pop();
    });
}
function svetla(g: GB, v: V, y: number) {
  const k = v.sv,
    z = v.op > 2 ? 1.52 : W + (v.op > 1 ? 0.12 : 0.04);
  if (!k) return;
  const [c, e] = zar('#f0a048', 1.25);
  obe(g, () => {
    for (const x of [A + 1.2, B - 1.2]) {
      // petrolejka na háku
      const Y = v.D.s === 'plosina' ? 1.5 : 2.42;
      lat(g, [x, Y + 0.5, z, x, Y + 0.52, z + 0.22], 0.03, 0.03, '#33342f');
      g.at(x, Y, z + 0.2, g => {
        rot(g, B2([0.08, 0, 0.09, 0.06, 0.05, 0.08]), '#3a3630', { seg: 8, e: KOV });
        rot(g, B2([0.05, 0.08, 0.078, 0.17, 0.05, 0.28]), v.on ? c : '#8a7a58', { seg: 8, e: v.on ? e : -0.6 });
        rot(g, B2([0.09, 0.28, 0.04, 0.36, 0, 0.4]), '#3a3630', { seg: 8 });
        for (const a of [0, PI])
          had(g, [Math.cos(a) * 0.09, 0.05, 0, Math.cos(a) * 0.13, 0.2, 0, Math.cos(a) * 0.06, 0.34, 0], 5, 0.01, '#3a3630', { seg: 3 });
      });
    }
    if (k > 1) {
      // lampy v klecích pod okapem, po proudu natažený kabel
      const yk = v.D.s === 'plosina' ? 1.0 : v.op > 2 ? 2.3 : v.D.s === 'sklo' ? 1.78 : v.D.s === 'cisterna' ? 1.0 : 2.94,
        [w, f] = zar('#e8b070', 1.35);
      lat(g, [A + 0.3, yk + 0.14, z + 0.02, B - 0.3, yk + 0.14, z + 0.02], 0.025, 0.03, '#1d1c1a');
      for (let i = 0; i < 5; i++) {
        const x = lp(A + 1.6, B - 1.6, i / 4) + 0.42;
        dil(g, x, yk + 0.06, z + 0.05, 0.13, 0.09, 0.12, '#33342f', { b: 0.02 });
        g.at(x, yk - 0.09, z + 0.08, g => {
          rot(g, B2([0, 0, 0.045, 0.02, 0.05, 0.1, 0.04, 0.15]), v.on ? w : '#9a8a68', { seg: 7, e: v.on ? f : -0.6 });
          for (let j = 0; j < 4; j++) {
            const a = (j / 4) * TAU + 0.4;
            lat(g, [Math.cos(a) * 0.075, -0.03, Math.sin(a) * 0.075, Math.cos(a) * 0.075, 0.16, Math.sin(a) * 0.075], 0.012, 0.012, '#2b2b27', {
              cap: false
            });
          }
        });
      }
    }
    if (k > 2)
      // rudá poziční světla u podlahy
      for (let i = 0; i < 7; i++) {
        const [r, h] = zar('#d8301c', 1.0);
        dil(g, lp(A + 0.7, B - 0.7, i / 6), 1.02, z + 0.02, 0.2, 0.05, 0.03, v.on ? r : '#4a1712', { rovny: true, ao: 0, e: v.on ? h : 0 });
      }
  });
  if (k > 2) {
    // pátrací světla na rozích střechy
    const ys = v.D.s === 'plosina' ? 2.1 : v.D.s === 'cisterna' ? 1.2 : v.D.s === 'sklo' ? 3.0 : v.op > 2 ? y : Y1 + 0.24;
    for (const s of [-1, 1])
      for (const b of [-1, 1]) {
        g.push()
          .t(s * (B - 0.4), ys, b * (v.op > 2 && v.D.s !== 'plosina' ? 0.8 : 1.12))
          .ry(b > 0 ? -PI / 2 + s * 0.35 : PI / 2 - s * 0.35);
        lat(g, [0, 0, 0, 0, 0.24, 0], 0.07, 0.07, '#33342f');
        g.t(0, 0.34, 0).rz(-0.22);
        rotX(g, -0.2, 0, 0, [0, 0, 0.12, 0.02, 0.17, 0.1, 0.17, 0.32], '#3a3c36', 12);
        reflektor(g, 0.13, 0, 0, 0.155, v.q, { kruh: '#33342f', hl: 0.02, seg: 12 });
        g.pop();
      }
  }
}
/** Nápis z boku: druh vozu a číslo, sešlé podle šablony. */
function popis(g: GB, v: V) {
  const cis = String(101 + ((v.i * 37 + v.id.length * 13) % 880)),
    z = v.op > 2 ? 1.545 : W + (v.D.s === 'cisterna' ? -0.16 : v.op > 1 ? 0.125 : v.D.s === 'plech' ? 0.07 : 0.05),
    K = (p: V3): C3 => mx(v.Z(p), v.c([p[0], p[1], 1]), 0.75 * sst(0.45, 0.72, nz2(p[0] * 5, p[1] * 5, v.i)));
  obe(g, sd => {
    if (v.D.s === 'plosina') return naBok(g, sd, -4.6, 1.26, W + 0.075, () => napis(g, cis, 0.24, K, { t: 0.045 }));
    const y = v.op > 2 ? 1.2 : v.D.s === 'cisterna' ? 1.98 : v.D.s === 'prkna' ? 1.28 : 1.36,
      x = v.D.s === 'prkna' ? -3.7 : v.D.s === 'cisterna' ? 0 : -2.4;
    if (v.D.t) naBok(g, sd, x, y, z, () => napis(g, v.D.t, v.op > 2 ? 0.24 : 0.28, K, { t: 0.05 }));
    naBok(g, sd, v.D.s === 'cisterna' ? 4.0 : 3.7, y, z, () => napis(g, cis, 0.28, K, { t: 0.05 }));
  });
}

/** Všechno, co kreslení vozu potřebuje vědět: nátěr, stupně vybavení, místo v soupravě. */
function popisVozu(r: Rng, id: string, okna: number[], q: Stav, o: { on?: boolean; up?: string[]; i?: number; f?: number }): V {
  const D = DRUHY_VOZU[id] || DRUHY_VOZU.nakladni,
    up = o.up,
    i = o.i ?? 0,
    N = natV(up, i, D.b[0], '#8f8669', D.b[1], D.v),
    f = o.f ?? 0;
  return {
    id,
    D,
    q,
    r,
    i,
    on: !!o.on,
    N,
    okna,
    c: lakN(N, q, { f, s: 3 + i }),
    t: lakN({ ...N, a: tmavsi(N.a, 0.82), b: tmavsi(N.b, 0.82) }, q, { f, s: 5 + i }),
    P: lakN(natPancir(N), q, { f, s: 7 + i, k: 1.15 }),
    CK: lak('#2f302c', q, { bl: 0, f: 1.3, k: 0.9, s: 6 }),
    Z: lak(N.z, q, { bl: 0, f: 2, k: 0.9, s: 3 }),
    op: stupen(up, 'opan'),
    os: stupen(up, 'ostr'),
    ka: stupen(up, 'kamna'),
    od: stupen(up, 'odpr'),
    sv: stupen(up, 'osv')
  };
}
/** Vozy, do kterých je vidět: plošiny bez stěn a nádrž na podvozku. Podle téhož popisu se kreslí zvenku i při chůzi vlakem. */
/** Má vůz čelní stěnu, na kterou jde přidělat měch? */
const stenaV = (id: string) => !['plosina', 'cisterna'].includes(DRUHY_VOZU[id]?.s ?? 'prkna');
/** Mezi těmihle dvěma vozy není krytý přechod, jen můstek s řetězem. Platí zvenku i zevnitř. */
export const bezMechu = (a?: string, b?: string) => !!a && !!b && !(stenaV(a) && stenaV(b));
export const OTEVRENE = new Set<string>(VAGONY.filter(v => ['plosina', 'cisterna'].includes(DRUHY_VOZU[v.id]?.s)).map(v => v.r));
/** Co na otevřeném voze stojí, při pohledu z vozu: x od jeho začátku, z od zadní hrany, podlaha v nule. Je to tentýž stroj jako zvenku. */
export function strojUvnitr(g: GB, r: Rng, id: string, q: Stav, o: { on?: boolean; up?: string[]; i?: number; f?: number }) {
  const v = popisVozu(r, id, [], q, o);
  // třetí stupeň pancíře celý vůz zavře: zevnitř by nebylo vidět nic než plech
  v.op = Math.min(v.op, 2);
  const otoc = (x: number, z: number, y: number, f: () => void, k = 1, kx = k) => (g.push().t(x, y, z).ry(PI).s(kx, k, k), f(), g.pop());
  if (id === 'cisterna') otoc(6, 1.02, -1.04 * 0.82, () => (cisternova(g, v), popis(g, v)), 0.82, 0.84);
  else if (id === 'svetlomet') {
    otoc(4, 1, -1.22, () => svetlomet1(g, v, 0, 0.35, 0.42));
    otoc(7, 1, -1.22, () => svetlomet1(g, v, 0, -0.5, 0.62));
    had(g, [2.6, 0.06, 0.5, 3.2, 0.05, 0.12, 5.6, 0.05, 0.16, 8.6, 0.05, 0.12, 9.1, 0.06, 0.4], 14, 0.045, '#171513', { seg: 5 });
  } else if (id === 'jerabovy') {
    otoc(6.3, 1, -1.22, () => jerab(g, v));
    // stejné kolejnice a pražce jako zvenku, srovnané pod výložníkem
    for (let i = 0; i < 6; i++) {
      const y = 0.1 + (i > 2 ? 0.16 : 0),
        z = 0.2 + (i % 3) * 0.22;
      lat(g, [1.1, y, z, 6.5, y, z], 0.07, 0.15, p => mx('#5b4a40', '#7a746a', nz(p[0] * 2, i)), { n: 4, e: KOV * 0.4 });
    }
    for (let i = 0; i < 12; i++)
      dil(g, 1.5 + (i % 6) * 0.72, i > 5 ? 0.17 : 0, 1.36, 0.24, 0.16, 1.1, p => dk('#54432f', 0.8 + 0.5 * nz(i, p[2] * 3)), { rovny: true });
  } else if (id === 'delovy') otoc(6.1, 1.5, -1.26, () => delo(g, v, 1.26));
}
/** Celý zavřený vůz se středem v nule, koly na zemi. `f` = kde v soupravě stojí, ať nátěr navazuje. */
export function kresliVuz(g: GB, r: Rng, id: string, okna: number[], q: Stav, o: { on?: boolean; up?: string[]; i?: number; f?: number }) {
  const v = popisVozu(r, id, okna, q, o),
    D = v.D,
    kryty = D.s === 'osobni' || D.s === 'prkna' || D.s === 'plech',
    pevny = v.op > 2 && kryty;
  spodek(g, v);
  if (pevny) pevnost(g, v);
  else if (D.s === 'osobni') osobni(g, v);
  else if (D.s === 'prkna') prkenny(g, v);
  else if (D.s === 'plech') plechovy(g, v);
  else if (D.s === 'cisterna') cisternova(g, v);
  else if (D.s === 'sklo') skleneny(g, v);
  else plosina(g, v, id === 'svetlomet' ? [A + 0.2, A + 2.7] : id === 'jerabovy' ? [A + 0.15, A + 1.9] : null);
  /** kde začíná nástavba na střeše */
  const y = pevny
    ? 3.3
    : D.s === 'osobni'
      ? Y1 + YS + 0.16
      : D.s === 'prkna'
        ? Y1 + 0.48
        : D.s === 'plech'
          ? Y1 + 0.42
          : D.s === 'cisterna'
            ? v.op > 2
              ? 3.4
              : 3.46
            : 3.7;
  NASTAVBA[id]?.(g, v, D.s === 'osobni' && !pevny ? y - 0.0 : y);
  topeni(g, v, y);
  zbrane(g, v, y);
  svetla(g, v, y);
  popis(g, v);
  void svetylko;
  void hx;
  void cara;
}
