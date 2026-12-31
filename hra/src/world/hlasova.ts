// POZOR, PROZRAZUJE: místa, kam dovedou hlasy z rádia. Každé je ručně složené a svítí na něm jen to, kvůli čemu jsi přišel.
import type { BK, Bld } from './panelak';
import type { P2 } from './level';
import { sezona } from './sezona';
import { rng } from '../core/rng';
import { Stavitel, Ctv } from './stavitel';
import type { KrajStav } from './stavebnice';
import { q, prijezd, okolo } from './mala-pomoc';
/** Jak to s hlasem dopadlo: zle = je po něm, v = kolikátou volbu hráč zvolil (−1 = neví se), ok = jestli se povedla. */
export interface Konec {
  zle: boolean;
  v: number;
  ok: boolean;
  /** co odsud odjelo k hráči domů */ dar?: string;
}
/** po = hlas už byl vyřízený: na místě se rozsvítilo, nebo zhaslo. Co hráč zvolil a jak to dopadlo, je v `k`. */
export type Scena = (m: Stavitel, K: KrajStav, po: boolean, k: Konec) => void;
export type DefH = { w: number; h: number; f: Scena };
export const PI = Math.PI,
  TEPLO = 0xffb35a,
  MRAZ = 0x9fd0ff,
  ZAR = 0xff7a3a;
export const D = (w: number, h: number, f: Scena): DefH => ({ w, h, f });
/** Cesta podél jihu; vrací její severní okraj. */
export const cesta = (m: Stavitel, hlina = true) => {
  const z = m.h - 12;
  prijezd(m, z, { hlina });
  return z;
};
/** Kam hlas vede. Kolem zůstane místo na postavy. */
export function klic(m: Stavitel, x: number, z: number) {
  x = Math.round(x);
  z = Math.round(z);
  m.drzi(x - 3, z - 2, x + 4, z + 4);
  m.E.spots.push({ x, z, t: 'hlas', cs: 'Hlas', ic: 'radio', tx: '' } as any);
}
/** Co na místě přibude nebo zmizí, když je hlas vyřízený. Staví se až nakonec a s vlastní náhodou, ať se zbytek místa nepohne. */
export function bok(m: Stavitel, f: () => void) {
  ((m as any).boky ||= []).push(f);
}
export function doboku(m: Stavitel) {
  const r = m.r;
  ((m as any).boky || []).forEach((f: () => void, i: number) => {
    m.r = rng(m.seed + 977 * (i + 1));
    f();
  });
  m.r = r;
}
/** Otisk v zemi po něčem, co tu dlouho stálo. */
export const otisk = (m: Stavitel, x: number, z: number, R = 1.8) => {
  m.sp.blob(x, z, R, 1, 240);
  m.sp.blob(x, z, R * 0.55, 3, 90);
};
/** Věci daného druhu nejblíž bodu. */
const uBodu = (m: Stavitel, k: string, x: number, z: number, n: number) =>
  m.E.props
    .filter(p => p.k === k && !p.off)
    .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))
    .slice(0, n);
/** Co si někdo odvezl, to tu už nestojí: zbude po tom jen otisk. Volá se z `bok`. */
export function pryc(m: Stavitel, k: string, x: number, z: number, n = 1, stopa = true) {
  const L = uBodu(m, k, x, z, n);
  m.smaz(L);
  if (stopa) for (const p of L) otisk(m, p.x, p.z, Math.min(3.2, 0.6 + Math.sqrt(m.plocha(p.k)) * 0.45));
}
/** Co se cestou rozbilo nebo rozebralo na díly. */
export function rozbij(m: Stavitel, k: string, x: number, z: number, n = 1) {
  for (const p of uBodu(m, k, x, z, n)) {
    p.broken = true;
    p.on = false;
    m.E.lamps = m.E.lamps.filter(l => l.od !== p);
  }
}
/** Kde u jezera stojí druhé letadlo. */
const AN2_TADY: P2 = [84, 40];
/** Dárek, který si hráč odvezl domů, má v místech jiný tvar nebo tu po vyřešení zůstává. */
const JINAK: Record<string, string> = { cisterna: 'vagon_cisterna', tryska: 'stupen_rakety' },
  ZUSTANE = new Set(['ural3', 'asie0', 'asie1', 'jih5', 'dalny2', 'kavkaz4', 'kazach4', 'stred0', 'pobalti0']);
/** Co stojí doma jako dárek, to z místa zmizelo. */
export function odvezeno(m: Stavitel, id: string, k: Konec) {
  const s = m.E.spots.find(q => q.t === 'hlas');
  if (!s || !k.dar || ZUSTANE.has(id) || id.startsWith('vys_')) return;
  pryc(m, JINAK[k.dar] || k.dar, s.x, s.z);
}
/** Co se dá u hlasu prohledat, když na místě samém nic není. */
const NALEZY: Record<string, string> = {
  stred1: 'krabice kufr',
  povolzi5: 'kontejner kufr',
  ural0: 'krabice uhelny_vozik',
  ural3: 'bedna_munice krabice',
  ural4: 'uhelny_vozik krabice',
  ural5: 'krabice krabice',
  zsibir0: 'sudy_nafty krabice',
  vsibir2: 'kufr popelnice',
  jakut4: 'sobi_sane kufr',
  dalny1: 'krabice bedna',
  jih1: 'kufr kufr dzbany',
  jih5: 'kufr krabice',
  ukraj0: 'pytle_obili bedna',
  ukraj2: 'kufr popelnice',
  pobalti0: 'krabice bedna',
  pobalti3: 'bedna krabice',
  kavkaz1: 'krabice kontejner',
  kavkaz3: 'pytle_obili kufr',
  kazach0: 'kufr dzbany',
  kazach1: 'kufr krabice',
  kazach2: 'bedna lodka',
  kazach5: 'kufr krabice',
  asie1: 'krabice kufr',
  asie4: 'krabice kufr'
};
export function nalezy(m: Stavitel, id: string) {
  const s = m.E.spots.find(q => q.t === 'hlas'),
    r = m.r;
  if (!s || !NALEZY[id]) return;
  m.r = rng(m.seed + 5501);
  for (const k of NALEZY[id].split(' ')) [11, 11, 13, 16].some(R => m.kolem(k, s.x, s.z, R, 1));
  m.r = r;
}
/** Dům s okny v dané barvě; bez barvy je tma. */
export function sv(b: Bld | null, c: number | 0 = TEPLO) {
  if (b) b.sv = c || undefined;
  return b;
}
export const dum = (m: Stavitel, k: BK, x: number, z: number, c: number | 0 = 0, o: Parameters<Stavitel['dum']>[4] & { dir?: 0 | 1 } = {}) =>
  sv(m.dum(k, x, z, o.dir ?? 0, { ruin: 0.3, ...o }), c);
/** Stejné věci na daných bodech. */
export const na = (m: Stavitel, k: string, P: ([number, number] | [number, number, number])[], on = true, broken = false, free = false) => {
  for (const [x, z, ry] of P) m.vec(k, x, z, ry ?? 0, { on, broken, free });
};
/** Kruh věcí; ry: 'k' čelem do středu, 'p' paprsčitě od středu (podélné věci), jinak náhodně. */
export const kruh = (
  m: Stavitel,
  k: string,
  x: number,
  z: number,
  R: number,
  n: number,
  o: { ry?: 'k' | 'p'; on?: boolean; od?: number; sance?: number; R2?: number; free?: boolean } = {}
) => {
  for (let i = 0; i < n; i++) {
    const a = ((i + (o.od ?? 0)) / n) * PI * 2;
    if (o.sance !== undefined && !m.r.ch(o.sance)) continue;
    m.vec(k, x + Math.cos(a) * R, z + Math.sin(a) * (o.R2 ?? R), o.ry === 'k' ? -a - PI / 2 : o.ry === 'p' ? -a : m.r.f(0, 6), {
      on: o.on,
      free: o.free
    });
  }
};
/** Pravidelná mřížka věcí. */
export const mrizka = (
  m: Stavitel,
  k: string,
  x: number,
  z: number,
  nx: number,
  nz: number,
  dx: number,
  dz: number,
  ry = 0,
  o: { sance?: number; on?: boolean; broken?: boolean } = {}
) => {
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (m.r.ch(o.sance ?? 1)) m.vec(k, x + i * dx, z + j * dz, ry, o);
};
/** Světýlka podél lomené čáry. */
export const svetla = (m: Stavitel, k: string, P: P2[], krok: number, on = true, bok = 2) => {
  let zb = 0,
    s = 1;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1],
      dx = P[i][0] - ax,
      dz = P[i][1] - az,
      L = Math.hypot(dx, dz);
    for (let d = zb; d < L; d += krok) {
      m.vec(k, ax + (dx * d) / L - (dz / L) * bok * s, az + (dz * d) / L + (dx / L) * bok * s, 0, { on });
      s = -s;
    }
    zb = 0;
  }
};
export const les = (m: Stavitel, K: KrajStav, n: number, o: Ctv = q(2, 2, m.w - 2, m.h - 14)) => {
  m.poli(K.strom, o, n, { ry: () => m.r.f(0, 6) });
  m.poli('ker', o, Math.round(n * 0.4), { ry: () => m.r.f(0, 6) });
};
/** Hustý okraj lesa kolem dokola, uprostřed mýtina. */
export const lem = (m: Stavitel, K: KrajStav | string, n: number, w = 16) => {
  const k = typeof K === 'string' ? K : K.strom,
    z = m.h - 14;
  m.poli(k, q(1, 1, m.w - 1, w), Math.round(n * 0.4), { ry: () => m.r.f(0, 6) });
  m.poli(k, q(1, w, w, z), Math.round(n * 0.3), { ry: () => m.r.f(0, 6) });
  m.poli(k, q(m.w - w, w, m.w - 1, z - 8), Math.round(n * 0.3), { ry: () => m.r.f(0, 6) });
};
const pred = (m: Stavitel, b: Bld | null, dx = 0, dz = 3): P2 => {
  const v = m.vchod(b);
  return [v[0] + dx, v[1] + dz];
};
export const kDomu = (m: Stavitel, b: Bld | null, dx = 0, dz = 3) => {
  const [x, z] = pred(m, b, dx, dz);
  klic(m, x, z);
  return [x, z] as P2;
};
export { okolo, q, pred };
export const SEVERNI: Record<string, DefH> = {
  // ——— sever ———
  sever0: D(104, 80, (m, K, po, h) => {
    const z = cesta(m),
      b = dum(m, 'kotelna', 30, 18, TEPLO),
      s = dum(m, 'skola', 54, 14, po && !h.zle ? TEPLO : 0, { ruin: 0.62 }),
      k = kDomu(m, b, 1, 4);
    m.vec('houpacka', 62, 36);
    m.vec('piskoviste', 71, 37);
    m.vec('kolotoc', 54, 39);
    m.vec('drevnik', 24, 36);
    na(m, 'lavicka', [
      [27, 40],
      [30, 40],
      [27, 42]
    ]);
    m.vec('sane_naklad', 46, 40, 0, {});
    m.halda('halda_uhli', 18, 26);
    svetla(m, 'svicky', [[m.w - 18, z - 2], [62, 47], k], 8, true, 1.5);
    if (po)
      bok(m, () => {
        // lavice skončily v kotli
        if (h.v === 1) pryc(m, 'lavicka', 28, 41, 3, false);
        if (!h.zle) return na(m, 'girlanda', [[62, 32]]);
        // odešli tmou: sáňky vzali s sebou, stopy vedou pryč od silnice a co neunesli, leží u nich
        pryc(m, 'sane_naklad', 46, 40);
        m.pesina(k, [40, 48], [24, 56], [10, 58], [0, 61]);
        m.pesina(k, [42, 50], [26, 59], [0, 65]);
        m.vec('kufr', 38, 50, 0.7);
        m.vec('kufr', 22, 60, 2.1);
      });
    m.pesina([m.w - 16, z], [62, 47], k);
    m.misto(56, 34, 'park');
    void s;
    les(m, K, 26);
  }),
  sever1: D(110, 84, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 0, 66, 15, m.E.led!);
    m.voda(0, 15, 14, 52, m.E.led!);
    m.vec('majak', 30, 22, 0, { on: true });
    const b = dum(m, 'chalupa', 38, 24, po && h.v !== 1 ? 0 : TEPLO, { ruin: 0.2 }),
      k = kDomu(m, b, 0, 3);
    m.vec('vrak_lode', 19, 40, 0, { broken: true, free: true });
    m.vec('lodka', 54, 21, 0.4);
    m.molo(60, 12);
    m.vec('kotva', 50, 32);
    na(m, 'site', [
      [56, 30],
      [60, 32]
    ]);
    kruh(m, 'skala', 28, 29, 13, 8, { sance: 0.7 });
    m.pas('zabradli', 24, 32, 36, 32, 4, 0);
    m.pesina([m.w - 16, z], [74, 56], [54, 44], k);
    m.vec('lucerna', 62, 48, 0, { on: true });
    m.poli('skala', q(4, 44, m.w - 20, z - 2), 9);
    m.poli('ker', q(20, 34, m.w - 6, z - 2), 14);
  }),
  sever2: D(116, 84, (m, K, po) => {
    const z = cesta(m, false);
    m.voda(0, 0, 92, 20, m.E.led!);
    m.vec('ponorka', 40, 22, 0, { on: po, free: true });
    const b = dum(m, 'bunkr', 46, 34, po ? TEPLO : 0, { ruin: 0.1 }),
      k = kDomu(m, b, 1, 3);
    m.vec('radar', 74, 32, 0, { on: true });
    m.plot('drat_ostnaty', 28, 30, 66, 58, { mezery: [{ s: 'S', a: 48, w: 5 }] });
    m.vec('zavora', 50, 60, 0, { on: true });
    m.vec('hlidkova_vez', 26, 58, 0, { on: false });
    na(m, 'sudy_nafty', [
      [34, 40],
      [36, 42],
      [60, 36]
    ]);
    m.vec('kontejnery', 34, 48);
    m.vec('kotva', 62, 50);
    m.dlazba(44, 40, 60, 60, 210);
    kruh(m, 'skala', 80, 24, 14, 9, { sance: 0.8 });
    m.poli('skala', q(4, 30, 24, z - 4), 10);
    m.pesina([m.w - 16, z], [70, 66], [51, 60], k);
    les(m, K, 10, q(70, 40, m.w - 4, z - 4));
  }),
  sever3: D(112, 82, (m, K, po) => {
    const z = cesta(m);
    m.kolej(0, 46, m.w, 46);
    const b = dum(m, 'nadrazi', 38, 28, TEPLO, { ruin: 0.05, name: 'ТЕПЛО' }),
      k = kDomu(m, b, 3, 1);
    m.vec('stul_hostina', k[0] - 9, 43, 0, { on: true });
    m.vec('stul_hostina', k[0] + 9, 43, 0, { on: true });
    m.vec('girlanda', k[0] - 9, 41.5, 0, { on: true });
    m.vec('girlanda', k[0] + 9, 41.5, 0, { on: true });
    m.vec('vagon_osobni', 74, 46, 0, { on: true, free: true });
    m.vec('klec_ven', 44, 22);
    na(m, 'klady', [
      [14, 30],
      [14, 34],
      [14, 38],
      [22, 32]
    ]);
    m.vec('pila_okruzni', 22, 38);
    na(m, 'lampa_ulice', [
      [30, 52],
      [62, 52],
      [86, 52]
    ]);
    na(m, 'kufr', [
      [66, 42],
      [68, 43],
      [30, 42]
    ]);
    m.pesina([m.w - 16, z], [72, 58], [k[0], 50]);
    if (po) bok(m, () => m.vec('ohniste', 52, 56, 0, { on: true }));
    lem(m, K, 46);
  }),
  sever4: D(112, 86, (m, K, po, h) => {
    const z = cesta(m);
    // ostrov uprostřed jezera, vede k němu prkenný chodník
    m.voda(4, 4, 34, 66, m.E.led!);
    m.voda(34, 4, 88, 14, m.E.led!);
    m.voda(78, 14, 94, 58, m.E.led!);
    m.voda(34, 56, 58, 66, m.E.led!);
    const b = dum(m, 'kostel', 46, 20, po && h.v === 0 && h.ok ? 0 : TEPLO, { ruin: 0.05 }),
      k = kDomu(m, b, 5, 5);
    m.vec('zvonice', 40, 30, 0, { on: true });
    m.vec('lavicka', k[0] + 2, k[1] + 2, 0);
    m.vec('ohniste', k[0] - 3, k[1] + 2, 0, { on: true });
    na(m, 'hrob', [
      [66, 24],
      [69, 24],
      [66, 28],
      [69, 28],
      [72, 26]
    ]);
    m.vec('lodka', 74, 44, 1.2);
    m.molo(68, 60);
    na(m, 'chodnik_prkna', [
      [66, 52],
      [66, 56]
    ]);
    svetla(m, 'svicky', [[72, 66], [66, 50], k], 7, true, 2);
    na(m, 'briza', [
      [60, 22],
      [62, 40],
      [44, 46],
      [74, 34],
      [56, 48]
    ]);
    if (po)
      bok(m, () => {
        // zamkl a odešel: oheň dohořel
        if (h.v !== 0 || !h.ok) return void m.vec('girlanda', 60, 38, 0, { on: true });
        pryc(m, 'ohniste', k[0] - 3, k[1] + 2);
      });
    m.pesina([m.w - 16, z], [76, 68], [66, 58], [64, 48], k);
    les(m, K, 14, q(60, 60, m.w - 2, z - 1));
  }),
  // ——— střed ———
  stred0: D(108, 82, (m, K, po) => {
    const z = cesta(m, false),
      b = dum(m, 'tovarna', 30, 18, TEPLO, { ruin: 0.05, name: 'ПРЯНИК' }),
      k = kDomu(m, b, 2, 4);
    m.vec('vez_cihlova', 24, 38, 0, { on: true });
    m.vec('stanek', k[0] - 5, k[1], 0, { on: true });
    m.vec('pytle_obili', k[0] - 8, k[1] + 1);
    na(m, 'lucerna', [
      [k[0] + 4, k[1] + 1],
      [k[0] + 10, k[1] + 5],
      [k[0] + 17, k[1] + 10],
      [k[0] + 24, k[1] + 14]
    ]);
    na(m, 'lavicka', [
      [k[0] + 7, k[1] + 1],
      [k[0] + 13, k[1] + 4]
    ]);
    m.vec('vuz', 74, 30, 0);
    m.vec('zil', 78, 38, PI / 2, { on: false });
    dum(m, 'chalupa', 80, 14, TEPLO);
    dum(m, 'chalupa', 92, 24);
    m.vec('hodiny_ulice', 56, 42, 0, { on: po });
    if (po)
      bok(m, () =>
        na(m, 'girlanda', [
          [k[0], k[1] + 4],
          [k[0] + 8, k[1] + 7]
        ])
      );
    m.pesina([m.w - 16, z], [k[0] + 24, k[1] + 16], k);
    m.misto(k[0] + 14, k[1] + 8, 'trh');
    les(m, K, 26);
  }),
  stred1: D(110, 84, (m, K, po) => {
    const z = cesta(m);
    m.vec('kopule', 42, 26, 0, { on: true });
    klic(m, 43, 33);
    m.vec('pomnik_raketa', 62, 22, 0, { on: true });
    m.vec('antena_talir', 24, 30, 0, { on: true });
    const b = dum(m, 'drevak', 66, 32, 0, { ruin: 0.4 });
    na(m, 'lavicka', [
      [52, 40],
      [56, 40],
      [34, 40]
    ]);
    na(
      m,
      'lampa_ulice',
      [
        [50, 46],
        [66, 54]
      ],
      !po
    );
    m.vec('stela_mesto', 78, 52, 0, { on: false });
    kruh(m, 'ker', 42, 26, 10, 14);
    // hřiště s planetami ze dvorů
    kruh(m, 'globus', 58, 34, 4.5, 5);
    m.pesina([m.w - 16, z], [68, 58], [50, 44], [44, 34]);
    if (po) bok(m, () => m.vec('svicky', 40, 35, 0, { on: true }));
    void b;
    lem(m, K, 60, 20);
  }),
  stred2: D(118, 82, (m, K, po) => {
    const z = cesta(m);
    m.kolej(0, 34, m.w, 34);
    m.kolej(0, 42, m.w, 42);
    na(
      m,
      'vagon_osobni',
      [
        [26, 34],
        [43, 34],
        [60, 34],
        [77, 34],
        [94, 34]
      ],
      true
    );
    m.dlazba(20, 44.5, 104, 50, 240);
    const b = dum(m, 'nadrazi', 46, 12, 0, { ruin: 0.5 });
    // kufry srovnané podle velikosti
    mrizka(m, 'kufr', 40, 46, 13, 2, 2.4, 1.6, 0, { sance: 0.92 });
    na(m, 'hodiny_ulice', [[56, 52]], true);
    na(
      m,
      'lampa_ulice',
      [
        [30, 52],
        [72, 52],
        [90, 52]
      ],
      true
    );
    m.vec('rozhlas', 42, 52, 0, { on: true });
    m.vec('piano', 78, 48);
    klic(m, 64, 48);
    m.vec('jezek', 16, 40);
    m.vec('jezek', 16, 36);
    m.pesina([m.w - 16, z], [90, 56], [64, 51]);
    if (po)
      bok(m, () =>
        na(
          m,
          'svicky',
          [
            [52, 48.5],
            [58, 48.5],
            [70, 48.5]
          ],
          true
        )
      );
    void b;
    les(m, K, 26);
  }),
  stred3: D(110, 82, (m, K, po, h) => {
    const z = cesta(m);
    m.hlina(20, 14, 88, 60, 190);
    m.vec('vagon_cisterna', 46, 32, 0.32, { broken: true });
    klic(m, 48, 37);
    m.vec('kamaz', 62, 27, 0.7, { broken: true });
    // vyteklá nafta: tmavá, ale nezáří
    m.sp.blob(44, 37, 7, 3, 86);
    m.pas('kukurice', 20, 16, 84, 16, 5);
    m.pas('kukurice', 20, 20, 40, 20, 5);
    m.pas('slunecnice', 62, 46, 86, 46, 5);
    m.vec('strasak', 32, 26);
    m.vec('strasak', 74, 38);
    na(m, 'stoh', [
      [82, 26],
      [88, 32],
      [26, 46]
    ]);
    m.vec('traktor', 24, 34, 0.4, { broken: true });
    if (!po) bok(m, () => m.vec('uaz', 56, 44, 2.3, { on: true }));
    else if (h.v === 1)
      bok(m, () => {
        if (h.ok) return m.pesina([48, 35], [58, 46], [76, 56], [m.w - 16, z]);
        // lehla si na druhý bok a všechno vyteklo
        pryc(m, 'vagon_cisterna', 46, 32);
        m.sp.blob(46, 38, 13, 3, 130);
        m.vec('vagon_cisterna', 44, 30, PI - 0.24, { broken: true });
      });
    m.pesina([m.w - 16, z], [76, 54], [58, 44], [49, 38]);
    lem(m, K, 40, 12);
  }),
  stred4: D(112, 86, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 2, 26, 60, m.E.led!);
    m.vec('zvonice', 48, 24, 0, { on: true });
    klic(m, 49, 30);
    const b = dum(m, 'kostel', 60, 14, po ? TEPLO : 0, { ruin: 0.2 });
    m.plot('zidka_kamen', 34, 10, 88, 44, { mezery: [{ s: 'S', a: 54, w: 6 }] });
    na(m, 'hrob', [
      [76, 34],
      [79, 34],
      [82, 34],
      [76, 38],
      [79, 38],
      [82, 38]
    ]);
    // prasklý zvon tu ležel dřív, než kolem vyrostly jabloně
    m.vec('zvon', 45, 33, 0, { broken: true });
    kruh(m, 'jablon', 42, 36, 5, 6);
    m.vec('studna', 62, 38);
    svetla(
      m,
      'svicky',
      [
        [70, 60],
        [56, 46],
        [50, 33]
      ],
      6,
      true,
      1.6
    );
    m.vec('lodka', 28, 48, 1.5);
    na(m, 'vrba', [
      [29, 20],
      [30, 34],
      [31, 56]
    ]);
    m.pesina([m.w - 16, z], [72, 62], [57, 46], [50, 32]);
    if (po && h.v === 1)
      bok(m, () => {
        // odvezli ho: ve sněhu zbyly koleje, nebo důlek, do kterého spadl
        pryc(m, 'zvon', 45, 33);
        m.pesina([46, 36], [54, 43], [57, 47]);
        if (h.ok) return;
        otisk(m, 53, 42, 2.4);
        m.vec('sut', 53, 41);
      });
    void b;
    les(m, K, 22);
  }),
  stred5: D(112, 86, (m, K, po) => {
    const z = cesta(m);
    // dveře v násypu uprostřed lesa, před nimi školní hřiště
    const b = dum(m, 'bunkr', 46, 24, po ? TEPLO : 0, { ruin: 0, name: 'ШКОЛА 9' }),
      k = kDomu(m, b, 1, 3);
    kruh(m, 'skala', 50, 23, 9, 9, { sance: 0.8 });
    mrizka(m, 'lavicka', k[0] - 8, k[1] + 6, 4, 3, 3.4, 2.4);
    m.vec('tabule_cti', k[0], k[1] + 15, PI, { on: true });
    m.vec('globus', k[0] + 6, k[1] + 1);
    m.vec('sibenice_vlajka', k[0] - 10, k[1] + 3, 0, { on: false });
    m.vec('houpacka', k[0] + 12, k[1] + 7);
    m.vec('boudicka_straz', 72, 56, 0, { on: true });
    m.vec('zavora', 78, 62, 0, { on: true });
    m.pesina([m.w - 16, z], [80, 62], [64, 50], [k[0] + 8, k[1] + 4], k);
    lem(m, K, 40, 14);
    m.poli(K.strom, q(14, 10, 98, 66), 44, { ry: () => m.r.f(0, 6) });
  }),
  // ——— Povolží ———
  povolzi0: D(112, 86, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 14, 96, 34, m.E.led!);
    // povedlo se: prám stojí u mola. Nepovedlo: proud ho unesl i s lucernou
    if (h.zle) m.vec('barka', 84, 25, 0.42, { on: true, free: true, vl: true });
    else m.vec('barka', po ? 52 : 44, po ? 32 : 24, 0, { on: true, free: true });
    m.molo(52, 36);
    klic(m, 54, 42);
    const b = dum(m, 'chalupa', 34, 38, TEPLO);
    m.vec('sudy_voda', 46, 42);
    na(m, 'lucerna', [
      [57, 39],
      [47, 39]
    ]);
    m.vec('susak_ryb', 64, 42);
    m.vec('lodka', 72, 38, 0.3);
    na(m, 'kufr', [
      [58, 44],
      [60, 45],
      [59, 47]
    ]);
    // druhý břeh: čekající lidi
    na(
      m,
      'svicky',
      [
        [48, 10],
        [54, 9],
        [61, 10]
      ],
      !po
    );
    m.vec('vuz', 68, 8);
    na(m, 'vrba', [
      [30, 36],
      [80, 40],
      [88, 38],
      [24, 9],
      [78, 8]
    ]);
    if (h.zle)
      bok(m, () => {
        // na druhém břehu to vzdali a odešli i s vozem
        pryc(m, 'vuz', 68, 8);
        m.pesina([54, 10], [66, 7], [82, 5], [m.w, 3]);
      });
    m.pesina([m.w - 16, z], [74, 58], [56, 44]);
    void b;
    les(m, K, 22);
  }),
  povolzi1: D(110, 84, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 0, 86, 40, m.E.led!);
    m.vec('lod', 40, 37, 0.1, { on: false, free: true, broken: true });
    klic(m, 44, 45);
    m.poli('rakosi', q(4, 38, 90, 62), 60);
    m.pas('rakosi', 4, 41, 30, 41, 2.4);
    m.pas('rakosi', 56, 41, 88, 41, 2.4);
    na(m, 'chodnik_prkna', [
      [60, 54],
      [56, 51],
      [52, 48]
    ]);
    na(m, 'krabice', [
      [38, 44],
      [40, 45],
      [36, 45]
    ]);
    m.vec('lodka', 62, 45, 0.6);
    m.vec('susak_ryb', 72, 52);
    if (!po) bok(m, () => m.vec('lodka', 32, 45, 2.6));
    else bok(m, () => pryc(m, 'krabice', 38, 45, h.v === 1 ? 2 : 3, false));
    m.pesina([m.w - 16, z], [74, 60], [58, 52], [46, 46]);
    na(m, 'vrba', [
      [84, 50],
      [90, 56],
      [20, 58]
    ]);
  }),
  povolzi2: D(120, 90, (m, K, po) => {
    const z = cesta(m);
    m.vec('telefon_boudy', 46, 34, 0, { on: !po });
    klic(m, 46, 36);
    m.vec('lampa_ulice', 49, 33, 0, { on: true });
    // sloupy, které tam vedly, leží; zbyly tři metry drátu
    na(m, 'sloup', [[56, 30]]);
    na(m, 'kmen', [
      [70, 26, 0.3],
      [88, 22, 0.2],
      [30, 40, 2.8]
    ]);
    m.vec('lavicka', 43, 38);
    m.poli('ker', q(4, 4, m.w - 4, z - 2), 22);
    m.vec('vrak', 82, 56, 0.6, { broken: true });
    m.pesina([m.w - 16, z], [78, 62], [48, 38]);
  }),
  povolzi3: D(116, 88, (m, K, po) => {
    const z = cesta(m, false);
    m.vec('halda', 34, 16);
    m.vec('halda', 50, 14);
    m.vec('halda', 66, 17);
    const b = dum(m, 'bunkr', 46, 26, po ? TEPLO : 0, { ruin: 0, name: 'ЦЕХ' }),
      k = kDomu(m, b, 1, 3);
    m.kolej(4, 46, 104, 46);
    na(m, 'uhelny_vozik', [
      [36, 46],
      [40, 46],
      [44, 46]
    ]);
    m.vec('panev', 62, 34, 0, { on: true });
    na(
      m,
      'ingoty',
      [
        [66, 38],
        [68, 38],
        [66, 40]
      ],
      true
    );
    na(m, 'pomnik_tank', [[78, 34]], true);
    na(m, 'teplovod', [
      [30, 34],
      [34, 34]
    ]);
    m.vec('vysoka_pec', 22, 30, 0, { on: po });
    na(
      m,
      'lampa_ulice',
      [
        [58, 52],
        [84, 56]
      ],
      true
    );
    m.pesina([m.w - 16, z], [76, 60], [56, 48], k);
    m.haldy(q(70, 40, m.w - 6, z - 2), ['halda_srot']);
    les(m, K, 14, q(2, 50, m.w - 2, z - 2));
  }),
  povolzi5: D(120, 90, (m, K, po, h) => {
    const z = cesta(m, false);
    m.sp.rect(16, 12, 94, 66, 0, 235, 0.6);
    // čtyřicet stejných aut, jedno bliká
    for (let j = 0; j < 5; j++)
      for (let i = 0; i < 8; i++) {
        const X = 22 + i * 8.6,
          Z = 18 + j * 9;
        if (i === 3 && j === 2) continue;
        m.vec('ziguli', X, Z, 0, { on: false });
      }
    m.vec('ziguli', 22 + 3 * 8.6, 36, 0, { on: true });
    klic(m, 22 + 3 * 8.6, 40);
    na(
      m,
      'reflektor',
      [
        [14, 14],
        [96, 40]
      ],
      !po
    );
    m.vec('stela_mesto', 80, 70, 0, { on: true });
    if (po)
      bok(m, () => {
        // jedno odjelo, nebo jich pár skončilo na díly
        if (h.v === 1) rozbij(m, 'ziguli', 22 + 3 * 8.6, 40, 5);
        else if (h.ok) pryc(m, 'ziguli', 22 + 3 * 8.6, 36);
      });
    dum(m, 'drevak', 98, 14, TEPLO, { n: 1, p: 1 });
    m.plot('plot', 12, 8, 98, 70, { mezery: [{ s: 'S', a: 84, w: 8 }] });
    m.pesina([m.w - 16, z], [88, 72], [84, 62]);
    les(m, K, 14);
  }),
  // ——— Ural ———
  ural0: D(108, 84, (m, K, po) => {
    const z = cesta(m);
    m.vec('vysoka_pec', 38, 22, 0, { on: true });
    m.vec('panev', 48, 30, 0, { on: true });
    m.vec('buchar', 30, 32, 0, { on: true });
    klic(m, 40, 34);
    na(
      m,
      'ingoty',
      [
        [46, 35],
        [48, 35],
        [46, 37]
      ],
      true
    );
    dum(m, 'chalupa', 56, 16, TEPLO);
    m.vec('drevnik', 24, 38);
    m.vec('vuz', 58, 34);
    m.haldy(q(56, 34, 88, 58), ['halda_srot', 'halda_uhli']);
    kruh(m, 'skala', 34, 18, 15, 10, { sance: 0.6 });
    if (po) bok(m, () => m.vec('stojan_zbrani', 44, 38));
    m.pesina([m.w - 16, z], [66, 56], [42, 37]);
    lem(m, K, 64, 20);
  }),
  ural1: D(116, 88, (m, K, po) => {
    const z = cesta(m, false);
    m.silnice(48, 4, 54, z + 1, { chodnik: false });
    m.vec('zavora', 51, 34, 0, { on: true });
    klic(m, 51, 39);
    m.vec('boudicka_straz', 57, 36, 0, { on: true });
    m.vec('hlidkova_vez', 42, 32, 0, { on: true });
    m.vec('hlidkova_vez', 68, 32, 0, { on: true });
    m.pas('drat_ostnaty', 4, 34, 46, 34, 3);
    m.pas('drat_ostnaty', 58, 34, 104, 34, 3);
    m.pas('drat_ostnaty', 4, 30, 46, 30, 3);
    m.pas('drat_ostnaty', 58, 30, 104, 30, 3);
    na(m, 'cedule_zareni', [
      [46, 40],
      [58, 44]
    ]);
    na(
      m,
      'reflektor',
      [
        [36, 26],
        [76, 26]
      ],
      true
    );
    na(
      m,
      'lampa_ulice',
      [
        [46, 16],
        [56, 10],
        [46, 54]
      ],
      po
    );
    // za závorou jen siluety města, které tu nemá být
    dum(m, 'p9', 14, 6, po ? TEPLO : MRAZ, { n: 1, ruin: 0 });
    dum(m, 'p9', 72, 6, po ? TEPLO : MRAZ, { n: 1, ruin: 0 });
    lem(m, K, 30, 8);
    les(m, K, 34, q(4, 42, 44, z - 2));
    les(m, K, 26, q(62, 42, 104, z - 2));
  }),
  ural2: D(110, 84, (m, K, po) => {
    const z = cesta(m);
    m.vec('tezni_vez', 40, 24, 0, { on: true });
    const b = dum(m, 'dul', 46, 24, po ? TEPLO : 0, { ruin: 0.3 });
    klic(m, 41, 33);
    m.kolej(44, 36, 90, 36);
    na(m, 'uhelny_vozik', [
      [50, 36],
      [54, 36],
      [64, 36]
    ]);
    m.vec('zvon', 36, 32);
    na(
      m,
      'svicky',
      [
        [38, 34],
        [44, 33],
        [36, 35]
      ],
      true
    );
    // helmy a boty horníků v řadě na lavicích
    na(m, 'lavicka', [
      [30, 38],
      [33, 38],
      [27, 38]
    ]);
    m.vec('halda', 72, 22);
    m.haldy(q(56, 40, 92, 62), ['halda_uhli']);
    m.vec('rozhlas', 58, 42, 0, { on: true });
    if (po)
      bok(m, () =>
        na(
          m,
          'lampa_ulice',
          [
            [34, 42],
            [52, 46]
          ],
          true
        )
      );
    m.pesina([m.w - 16, z], [66, 56], [42, 36]);
    void b;
    lem(m, K, 40, 14);
  }),
  ural3: D(116, 88, (m, K, po, h) => {
    const z = cesta(m);
    const x = 46,
      y = 34;
    m.krater(x, y, 6);
    m.vec('kamen_zar', x + 0, y + 11, 0, { on: true });
    klic(m, x + 4, y + 13);
    for (const [R, n] of [
      [16, 12],
      [24, 18],
      [32, 20]
    ])
      kruh(m, 'kmen', x, y, R, n, { ry: 'p', sance: 0.72, od: R / 30 });
    m.sp.blob(x, y, 24, 3, 190);
    na(
      m,
      'ohniste',
      [
        [30, 20],
        [64, 26]
      ],
      true
    );
    if (po && h.v === 1)
      bok(m, () => {
        if (h.ok) pryc(m, 'kamen_zar', x, y + 11);
        else rozbij(m, 'kamen_zar', x, y + 11);
      });
    if (!po)
      bok(m, () => {
        m.vec('stan_voj', 74, 50, 0, { on: true });
        m.vec('uaz', 80, 56, 0.4, { on: true });
      });
    m.pesina([m.w - 16, z], [74, 62], [x + 6, y + 16]);
    m.poli('smrk', q(2, 2, m.w - 2, 10), 18);
    m.poli('smrk', q(92, 10, m.w - 2, z - 12), 14);
  }),
  ural4: D(112, 84, (m, K, po) => {
    const z = cesta(m, false),
      b = dum(m, 'tovarna', 26, 14, ZAR, { ruin: 0.15 });
    // buchary stojí v řadě jako kapela
    na(
      m,
      'buchar',
      [
        [30, 36],
        [38, 36],
        [46, 36],
        [54, 36]
      ],
      true
    );
    klic(m, 43, 43);
    na(m, 'lavicka', [
      [34, 47],
      [38, 47],
      [48, 47],
      [52, 47]
    ]);
    m.vec('teplovod', 64, 20);
    m.vec('teplovod', 68, 20);
    m.vec('vez_cihlova', 72, 26, 0, { on: false });
    na(
      m,
      'lampa_ulice',
      [
        [62, 44],
        [80, 54]
      ],
      true
    );
    m.vec('jeviste', 78, 40, -PI / 2, { on: po });
    m.haldy(q(56, 46, 92, 64), ['halda_srot']);
    m.pesina([m.w - 16, z], [66, 56], [46, 45]);
    void b;
    les(m, K, 20);
  }),
  ural5: D(112, 84, (m, K, po) => {
    const z = cesta(m),
      b = dum(m, 'sklad', 34, 18, TEPLO, { ruin: 0.05, name: 'ВАЛЕНКИ' }),
      k = kDomu(m, b, 2, 4);
    // hora bot: hromady hadrů a pneumatik nahradí koše plné valenek
    na(m, 'pytle', [
      [k[0] - 7, k[1]],
      [k[0] - 9, k[1] + 1],
      [k[0] - 8, k[1] + 3],
      [k[0] - 11, k[1]]
    ]);
    // šňůry s botami: kdo svoje pozná, ten si je vezme
    na(m, 'snura_bot', [
      [k[0] + 8, k[1]],
      [k[0] + 13, k[1]],
      [k[0] + 18, k[1]]
    ]);
    m.vec('pec_tone', k[0] + 4, k[1] + 1, 0, { on: true });
    na(
      m,
      'lampa_ulice',
      [
        [k[0] - 4, k[1] + 7],
        [k[0] + 12, k[1] + 10]
      ],
      true
    );
    m.vec('vyveska', 78, 60);
    m.vec('klec_ven', 40, 12);
    m.vec('zil', 74, 30, PI / 2, { on: false });
    m.pesina([m.w - 16, z], [72, 58], [k[0] + 4, k[1] + 5]);
    if (po) bok(m, () => m.vec('ohniste', k[0] - 2, k[1] + 8, 0, { on: true }));
    lem(m, K, 60, 20);
  }),
  // ——— západní Sibiř ———
  zsibir0: D(116, 88, (m, K, po) => {
    const z = cesta(m);
    m.vec('horak', 42, 26, 0, { on: po });
    klic(m, 44, 32);
    m.vec('vrtna_vez', 58, 24, 0, { on: po });
    m.vec('pumpa', 30, 34, 0, { on: false });
    const b = dum(m, 'drevak', 66, 34, po ? TEPLO : 0, { n: 1, ruin: 0.2, p: 1 });
    na(m, 'stan', [
      [36, 40],
      [40, 42]
    ]);
    m.vec('barel', 47, 38, 0, { on: true });
    na(m, 'sudy_ropy', [
      [52, 32],
      [54, 34],
      [26, 30]
    ]);
    na(m, 'chodnik_prkna', [
      [60, 46],
      [56, 43],
      [52, 40]
    ]);
    na(
      m,
      'svicky',
      [
        [41, 34],
        [47, 33]
      ],
      !po
    );
    m.pesina([m.w - 16, z], [74, 58], [58, 45], [46, 34]);
    void b;
    m.poli('ker', q(4, 4, m.w - 4, z - 2), 20);
    m.poli('smrk', q(2, 2, m.w - 2, 12), 12);
  }),
  zsibir1: D(120, 86, (m, K, po) => {
    const z = cesta(m);
    // koleje začínají v lese a v lese končí
    m.kolej(18, 34, 92, 34);
    m.vec('lokomotiva', 28, 34, 0, { on: !po, free: true });
    na(
      m,
      'vagon_osobni',
      [
        [45, 34],
        [62, 34]
      ],
      !po
    );
    m.vec('vagon_nakladni', 78, 34, 0, { free: true });
    klic(m, 53, 38);
    m.vec('stela_mesto', 40, 26, 0, { on: false });
    na(
      m,
      'svicky',
      [
        [50, 39],
        [57, 39]
      ],
      true
    );
    // z trati vyrostly stromy
    na(m, 'briza', [
      [86, 34],
      [89, 32],
      [20, 31],
      [71, 30]
    ]);
    m.vec('budka', 66, 42);
    m.vec('sloup', 60, 28);
    m.pesina([m.w - 16, z], [78, 56], [56, 41]);
    m.poli(K.strom, q(4, 4, m.w - 4, 29), 60, { ry: () => m.r.f(0, 6) });
    m.poli(K.strom, q(4, 42, 76, z - 4), 40, { ry: () => m.r.f(0, 6) });
  }),
  zsibir2: D(110, 84, (m, K, po, h) => {
    const z = cesta(m);
    // řada skleníků svítí uprostřed sněhu
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) m.vec('sklenik', 26 + i * 7, 18 + j * 7, 0, { on: true });
    m.vec('sklenik', 54, 25, 0, { on: true });
    na(m, 'palma_venku', [
      [50, 18],
      [57, 19],
      [22, 26]
    ]);
    klic(m, 44, 39);
    m.vec('kolna', 58, 36, 0, { on: true });
    na(m, 'zelnik', [
      [28, 40],
      [33, 40],
      [28, 44]
    ]);
    m.vec('sudy_voda', 50, 38);
    dum(m, 'laborator', 64, 14, po && !(h.v === 1 && h.ok) ? TEPLO : 0, { ruin: 0.3 });
    if (po && h.v === 1 && h.ok) bok(m, () => pryc(m, 'palma_venku', 50, 18));
    m.vec('kasna', 62, 46);
    na(
      m,
      'lucerna',
      [
        [52, 44],
        [66, 52]
      ],
      true
    );
    m.pesina([m.w - 16, z], [68, 56], [47, 41]);
    lem(m, K, 46, 14);
  }),
  zsibir3: D(112, 86, (m, K, po) => {
    const z = cesta(m, false),
      b = dum(m, 'laborator', 36, 22, po ? TEPLO : MRAZ, { ruin: 0.05, name: 'СОН' }),
      k = kDomu(m, b, 2, 4);
    m.vec('kopule', 24, 30, 0, { on: false });
    // lůžka na vzduchu, ustlaná
    mrizka(m, 'postel', k[0] - 10, k[1] + 5, 5, 3, 4.4, 3.4, 0, { sance: 0.9 });
    m.vec('antena_talir', 72, 26, 0, { on: true });
    na(
      m,
      'lampa_ulice',
      [
        [k[0] - 6, k[1] + 1],
        [k[0] + 9, k[1] + 1]
      ],
      true
    );
    m.vec('hodiny_ulice', k[0] + 4, k[1] + 1, 0, { on: true });
    m.pesina([m.w - 16, z], [76, 60], [k[0] + 14, k[1] + 8], k);
    lem(m, K, 60, 18);
  }),
  zsibir4: D(120, 90, (m, K, po) => {
    const z = cesta(m),
      b = dum(m, 'poliklinika', 36, 24, MRAZ, { ruin: 0, name: 'ВРАЧ' }),
      k = kDomu(m, b, 1, 4);
    na(
      m,
      'lampa_ulice',
      [
        [k[0] - 5, k[1] + 1],
        [k[0] + 6, k[1] + 1]
      ],
      true
    );
    // stopy vedou jen tam
    na(m, 'lavicka', [
      [k[0] - 8, k[1] + 1],
      [k[0] - 11, k[1] + 1]
    ]);
    m.vec('klec_ven', 34, 18);
    m.vec('uaz', 66, 32, PI / 2, { on: false });
    na(m, 'hrob', [
      [60, 16],
      [63, 16],
      [66, 16],
      [69, 16],
      [60, 20],
      [63, 20]
    ]);
    m.pesina([m.w - 16, z], [78, 62], [k[0] + 3, k[1] + 6], k);
    m.poli('ker', q(4, 4, m.w - 4, z - 2), 16);
    m.poli('briza', q(4, 4, m.w - 4, z - 2), 8);
    if (po) bok(m, () => m.vec('ohniste', k[0] - 6, k[1] + 5, 0, { on: true }));
  }),
  // ——— východní Sibiř ———
  vsibir0: D(116, 88, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 4, 100, 14, m.E.led!);
    na(
      m,
      'hraz',
      [
        [26, 18],
        [44, 18],
        [62, 18]
      ],
      true
    );
    // povolilo to: voda spadla. Nepovolilo: valí se dál až mezi domy
    m.voda(40, 22, 48, po && !h.zle ? 34 : 42, m.E.led!);
    if (h.zle) m.voda(6, 32, 46, 54, m.E.led!);
    m.drzi(74, 20, 96, 33);
    klic(m, 54, 25);
    m.vec('generator', 58, 25);
    for (const [x, y] of [
      [14, 36],
      [26, 44],
      [56, 42],
      [70, 36],
      [84, 44]
    ] as P2[])
      // dva domy pod hrází vzala voda, ostatní stojí potmě
      if (!h.zle || x > 40) dum(m, 'chalupa', x, y, h.zle ? 0 : TEPLO, { ruin: 0.1 });
    na(
      m,
      'lucerna',
      [
        [52, 32],
        [66, 32],
        [64, 50]
      ],
      true
    );
    m.vec('lodka', 36, 40, 0.5, { free: h.zle });
    if (h.zle)
      bok(m, () => {
        m.vec('ruina_domu', 17, 38, 0, { free: true });
        m.vec('ruina_domu', 31, 46, 0, { free: true });
        m.vec('klady', 24, 42, 0.7, { free: true });
        m.vec('lodka', 38, 38, 1.1, { free: true });
        na(m, 'harampadi', [
          [54, 40],
          [57, 50]
        ]);
        // vesnice sedí na kopci u ohně a kolem má, co stihla popadnout
        m.vec('ohniste', 85, 27, 0, { on: true, vl: true });
        m.vec('stan_voj', 79, 25);
        m.vec('stan', 91, 24);
        na(m, 'kufr', [
          [83, 24],
          [88, 28],
          [82, 30]
        ]);
        m.vec('postylka', 87, 24);
        m.vec('samovar_stolek', 84, 30);
        m.vec('sane_naklad', 91, 29, 0.4);
        m.pesina([70, 41], [76, 36], [84, 30]);
        m.pesina([60, 44], [72, 34], [83, 28]);
      });
    m.pesina([m.w - 16, z], [80, 58], [66, 34], [56, 27]);
    les(m, K, 22);
  }),
  vsibir1: D(124, 94, (m, K, po) => {
    const z = cesta(m),
      x = 50,
      y = 38;
    // les leží na všechny strany od ničeho
    for (const [R, n] of [
      [13, 11],
      [21, 17],
      [29, 22],
      [37, 22]
    ])
      kruh(m, 'kmen', x, y, R, n, { ry: 'p', sance: 0.78, od: R / 17, R2: R * 0.86 });
    na(m, 'stan', [
      [x - 5, y - 4],
      [x + 5, y - 5]
    ]);
    m.vec('stan_voj', x - 1, y - 8, 0, { on: !po });
    klic(m, x, y + 1);
    m.vec('svicky', x - 3, y + 2, 0, { on: !po });
    m.vec('hodiny_ulice', x + 5, y + 1, 0, { on: true });
    m.vec('vysilacka', x - 4, y - 0.5, 0, { on: true });
    // jediný stojící strom
    m.vec('borovice', x + 9, y - 1);
    m.pesina([m.w - 16, z], [84, 66], [x + 4, y + 4]);
    m.poli('smrk', q(2, 2, m.w - 2, 7), 16);
  }),
  vsibir2: D(116, 86, (m, K, po, h) => {
    const z = cesta(m, false);
    // hora stojí první, skály se poskládají kolem ní
    na(m, 'halda', [
      [28, 8],
      [70, 8],
      [49, 8]
    ]);
    na(m, 'skala', [
      [20, 14],
      [24, 12],
      [30, 14],
      [36, 11],
      [62, 12],
      [68, 14],
      [74, 11],
      [80, 14],
      [26, 18],
      [72, 18],
      [56, 10],
      [44, 9],
      [50, 8]
    ]);
    const b = dum(m, 'metro', 44, 18, po && h.v === 1 ? (h.ok ? TEPLO : 0) : MRAZ, { ruin: 0 }),
      k = kDomu(m, b, 1, 5);
    m.dlazba(36, 27, 64, 44, 240);
    na(
      m,
      'lampa_ulice',
      [
        [38, 30],
        [60, 30],
        [38, 42],
        [60, 42]
      ],
      true
    );
    na(m, 'lavicka', [
      [42, 40],
      [54, 40]
    ]);
    m.vec('hodiny_ulice', k[0] + 5, k[1] - 1, 0, { on: true });
    na(m, 'automat_voda', [[40, 28]], true);
    m.vec('mozaika_zed', 70, 32, 0, { on: true });
    m.pesina([m.w - 16, z], [76, 58], [56, 44], k);
    m.poli('smrk', q(2, 20, 34, z - 4), 26);
    m.poli('smrk', q(66, 38, m.w - 4, z - 14), 14);
  }),
  vsibir3: D(124, 92, (m, K, po, h) => {
    const z = cesta(m);
    // jezero přes půl obrazovky a na něm jediný stan
    m.voda(0, 0, m.w, 58, true);
    m.E.led = true;
    na(
      m,
      'ledove_bloky',
      [
        [20, 20],
        [28, 36],
        [70, 18],
        [84, 30],
        [92, 44],
        [14, 48],
        [60, 48],
        [36, 12]
      ],
      true,
      false,
      true
    );
    m.vec('stan', 46, 32, 0, { on: true, free: true });
    m.vec('sane_naklad', 52, 34, 0.4, { free: true });
    m.vec('ohniste', 49, 37, 0, { on: true, free: true });
    m.vec('susak_ryb', 41, 34, 0, { free: true });
    klic(m, 47, 38);
    na(
      m,
      'lucerna',
      [
        [60, 52],
        [55, 45]
      ],
      true,
      false,
      true
    );
    if (po && h.ok) bok(m, () => kruh(m, 'svicky', 47, 38, 6, 8, { on: true, free: true }));
    m.pesina([m.w - 16, z], [78, 66], [62, 58]);
    na(m, 'skala', [
      [6, 62],
      [96, 62],
      [104, 60]
    ]);
    m.poli('borovice', q(2, 60, m.w - 2, z - 2), 14);
  }),
  vsibir4: D(120, 90, (m, K, po, h) => {
    const z = cesta(m);
    m.voda(0, 4, 40, 34, m.E.led!);
    // okna svítí dál, i když vedle nahodili An-2: zhasne je jen ten, kdo letadlo rozebere
    m.vec('letoun', 56, 32, 0.18, { on: !po || h.v === 1 });
    klic(m, 60, 40);
    m.sp.rect(66, 24, 112, 34, 1, 230, 2);
    // stroj, který pro ně přiletěl a už neodletěl
    m.vec('an2_zavaty', AN2_TADY[0], AN2_TADY[1], 0, { on: sezona(m.kraj, m.E.obd ?? 0).snih > 0.04 });
    (m.E.stani ||= []).push({ t: 'an2', x: AN2_TADY[0], z: AN2_TADY[1], ry: 0 });
    m.pesina([68, 47], [76, 48], [AN2_TADY[0] - 3, AN2_TADY[1] + 8]);
    na(m, 'kufr', [
      [64, 42],
      [66, 44],
      [52, 43],
      [70, 40]
    ]);
    na(m, 'sedadla', [
      [74, 38, 0.6],
      [48, 44, 2.2]
    ]);
    m.vec('ohniste', 68, 46, 0, { on: true });
    na(m, 'kmen', [
      [86, 26, 0.3],
      [96, 32, 0.5],
      [102, 24, 0.1]
    ]);
    if (!po) bok(m, () => m.vec('stan', 74, 48));
    else if (h.v === 0) bok(m, () => rozbij(m, 'letoun', 56, 32));
    // nahozený An-2 už patří hráči: stojí na stejném místě jako jeho stroj a zbyly po něm jen zašlapané závěje
    else if (h.v === 1 && h.ok) bok(m, () => pryc(m, 'an2_zavaty', ...AN2_TADY));
    else if (h.v === 1) bok(m, () => rozbij(m, 'an2_zavaty', ...AN2_TADY));
    m.pesina([m.w - 16, z], [84, 62], [62, 43]);
    m.poli('ker', q(4, 40, m.w - 4, z - 2), 16);
    m.poli('smrk', q(44, 2, m.w - 2, 16), 18);
  })
};
