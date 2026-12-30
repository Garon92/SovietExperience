// POZOR, PROZRAZUJE: Moskva. Sedm čtvrtí a každá jinak: jiné ulice, jiné světlo, jiná věž nad střechami.
// Věž stojí vždycky vlevo vzadu, tedy na obrazovce nahoře: kdo jde k ní, jde pořád nahoru.
import type { Estate } from './estate';
import { Ctv, Stavitel } from './stavitel';
import { CTVRTE, dvur, kVchodu, R, spoj, zaroste, zbytek } from './ctvrte';
import { STAV, zeme } from './stavebnice';
import { sezona } from './sezona';
import type { Ulice } from './rozvrh';
import { dokonci, dostav, ulice, vjezd } from './mesto2';
import type { MestoO } from './mesto2';
import { trzik } from './ctvrte-mesto';
import type { BK, Bld } from './panelak';
import { patraVeze, svetloVeze, VEZ_D, VEZ_H, VEZ_KOLEM, VEZ_L } from './moskva-vez';
import { patraMetra } from './moskva-metro';
import { LIGHTS } from './props';
import { podDomy, stopy, velkeDvory } from './dvorky';
import { DVORY_M } from './moskva-dvory';
import { dal, zahusti } from './moskva-husto';
const PI = Math.PI,
  CH = 4;
interface Sit {
  P: Ctv[][];
  S: Ulice[];
  w: number;
  h: number;
  /** středy svislých ulic a hrany vodorovných pruhů */ sx: number[];
  sz: number[];
}
/** Síť: šířky sloupců a výšky řad, mezi nimi ulice. Záporná šířka ulice = jen mezera, silnice tu není. */
function sit(sl: number[], ra: number[], ux: number[], uz: number[], okraj = 7): Sit {
  const X: [number, number][] = [],
    Z: [number, number][] = [],
    S: Ulice[] = [],
    sx: number[] = [],
    sz: number[] = [];
  let x = okraj,
    z = okraj;
  sl.forEach((w, i) => {
    X.push([x, x + w]);
    x += w;
    if (i < sl.length - 1) {
      sx.push(x + CH + Math.abs(ux[i]) / 2);
      x += CH * 2 + Math.abs(ux[i]);
    }
  });
  ra.forEach((h, i) => {
    Z.push([z, z + h]);
    z += h;
    if (i < ra.length - 1) {
      sz.push(z + CH + Math.abs(uz[i]) / 2);
      z += uz[i] ? CH * 2 + Math.abs(uz[i]) : 0;
    }
  });
  const w = x + okraj,
    h = z + okraj;
  uz.forEach((u, i) => u > 0 && S.push([0, sz[i] - u / 2, w, sz[i] + u / 2, i === 0]));
  ux.forEach((u, i) => u > 0 && S.push([sx[i] - u / 2, 0, sx[i] + u / 2, h, u > 8]));
  return { P: Z.map(([z0, z1]) => X.map(([x0, x1]) => ({ x0, z0, x1, z1 }))), S, w, h, sx, sz };
}
type Blok = [druh: string, domu: number] | ((m: Stavitel, q: Ctv) => void);
interface Ctvrt {
  sit: () => Sit;
  /** bloky po řadách; první je věž */ b: Blok[][];
  /** kudy se přijíždí: číslo svislé ulice */ vjezd: number;
  /** co stojí před věží */ pred(m: Stavitel, x: number, z: number, q: Ctv): void;
  /** co je na ulicích, až všechno stojí */ po?(m: Stavitel, s: Sit): void;
  /** co je potřeba udělat před domy */ pred0?(m: Stavitel, s: Sit): void;
  ulice: string[];
}
/** Blok s obyčejnými domy: když jinde není místo, vejdou se sem další. */
type Obytny = ((m: Stavitel, q: Ctv) => void) & { obytny: true };
/** Řada domů, dvůr a zeleň: výplň, která nechá vyniknout ostatní. */
const domy = (k: BK[], n: [number, number] = [2, 3], p?: [number, number]): Obytny =>
  Object.assign(
    (m: Stavitel, q: Ctv) => {
      const { X, Z, W, H } = R(q),
        K = STAV.moskva,
        L = m.rada(k, X + 2, X + W - 1, Z + 2, { n, p, mez: 5 });
      if (H > 40) L.push(...m.rada(m.r.shuf(k), X + 4, X + W - 2, Z + H - 17, { n: [1, 2], p, mez: 7 }));
      dvur(m, { x0: X + 6, z0: Z + 19, x1: X + W - 6, z1: Z + H - 20 }, K);
      spoj(m, L, q);
      zaroste(m, zbytek(q, 16), K, 7, 5);
    },
    { obytny: true as const }
  );
/** Stanice, kudy se leze pod zem: dům metra, hodiny a pár lamp. */
const metro = (m: Stavitel, x: number, z: number) => {
  m.kvota = 1;
  const b = m.dum('metro', x, z, 0, { ruin: 0.2 });
  m.vec('hodiny_ulice', x - 2, z + 11, 0, { on: true });
  m.vec('barel', x + 12, z + 11, 0, { on: true });
  m.lampa(x - 3, z + 5, 0, true);
  m.lampa(x + 13, z + 5, 0, true);
  m.misto(x - 4, z + 12, 'metro');
  return b;
};
/** Blok s metrem: před stanicí náměstíčko, za ní domy. */
const uMetra =
  (k: BK[], n: number) =>
  (m: Stavitel, q: Ctv): void => {
    const { X, Z, W, H, cx, cz } = R(q),
      K = STAV.moskva;
    const L = m.rada(k, X + 2, X + W - 2, Z + 2, { n: [1, 2], mez: 5 });
    metro(m, cx - 3, cz + 1);
    m.kvota = n;
    m.dlazba(X + 4, cz - 1, X + W - 4, Z + H - 1);
    m.vec('poutac', X + W - 8, cz + 9, 0, { on: true });
    m.vec('kiosek', X + 6, cz + 6);
    m.vec('plakatovaci_sloup', X + 12, cz + 14);
    m.vec('lavicka', cx - 12, cz + 12, 0);
    m.vec('lavicka', X + W - 14, cz + 14, 0);
    m.misto(X + W - 12, cz + 11, 'trh');
    spoj(m, L, q);
    zaroste(m, zbytek(q, 18), K, 4, 5);
  };
const praz = (m: Stavitel, x: number, z: number, sirka: number) => {
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.lampa(x + s * sirka, z + 4 + i * 6, s > 0 ? -PI / 2 : PI / 2, true);
};

// ——— 0 Tři nádraží ———
/** Kolejiště přes celou čtvrť: dvě volné trati, mezi nimi nástupiště, vzadu odstavené vlaky. */
function kolejiste(m: Stavitel, s: Sit) {
  const { z0 } = s.P[1][0],
    w = m.w,
    K = [z0 + 5, z0 + 18, z0 + 24, z0 + 30],
    prej = (x: number, d = 8) => s.sx.some(q => Math.abs(q - x) < d);
  for (const z of K) m.kolej(0, z, w, z);
  m.dlazba(2, z0 + 8, w - 2, z0 + 15, 250);
  // závory u přejezdů
  for (const x of s.sx) {
    m.vec('zavora', x - 1, z0 - 1.5, 0, { on: true, free: true });
    m.vec('lampa_ulice', x + 6, z0 + 1, 0, { on: true });
  }
  for (let x = 9, i = 0; x < w - 8; x += 11, i++) {
    if (prej(x, 7)) continue;
    m.vec(i % 3 === 1 ? 'hodiny_ulice' : 'lampa_ulice', x, z0 + 9, 0, { on: i % 2 === 0 });
    m.vec(['lavicka_metro', 'kufry', 'lavicka_metro', 'automat_voda', 'lavicka_metro', 'kufry'][i % 6], x + 4, z0 + 12.5, 0, { on: i % 4 === 3 });
  }
  m.misto(w * 0.3, z0 + 12, 'nadrazi');
  m.misto(w * 0.72, z0 + 12, 'nadrazi');
  // odstavené soupravy, u přejezdu a mezi vozy se dá projít
  K.slice(1).forEach((z, j) => {
    let x = 7 + j * 4;
    while (x < w - 14) {
      const k = m.r.pick(['vagon_nakladni', 'vagon_cisterna', 'vagon_osobni', 'vagon_nakladni', 'lokomotiva']),
        l = k === 'vagon_osobni' ? 16 : k === 'lokomotiva' ? 14 : 12;
      if (prej(x + l / 2, l / 2 + 7) || m.r.ch(0.18)) {
        x += 5;
        continue;
      }
      m.vec(k, x + l / 2, z, m.r.ch(0.5) ? 0 : PI, { on: k === 'lokomotiva' && m.r.ch(0.5), broken: m.r.ch(0.4) });
      x += l + 3;
    }
  });
}
/** Přednádraží: nádražní budova zády ke kolejím, náměstí, vozy a kiosky. */
const nadrazi =
  (jak: number) =>
  (m: Stavitel, q: Ctv): void => {
    const { X, Z, W, H, cx, cz } = R(q),
      r = m.r;
    const b = m.dum('nadrazi', cx - 13, Z + 2, 0, { ruin: 0.15 + jak * 0.12 });
    m.dlazba(X + 2, Z + 15, X + W - 2, Z + H - 1);
    praz(m, cx, Z + 16, 13);
    if (jak === 0) {
      metro(m, X + 3, Z + 25);
      m.tramvaj(cx + 10, Z + H - 6, X + 3, X + W - 3, false, { on: true });
      m.vec('kiosek', X + W - 6, Z + 24);
      m.vec('kiosek', X + W - 6, Z + 29);
    } else if (jak === 1) {
      m.vec('lokomotiva', cx, cz + 8, 0, { on: false });
      for (const a of [-9, 9]) m.vec('kvetina', cx + a, cz + 8);
      for (let i = 0; i < 3; i++) m.vec('stanek', X + 8 + i * 5, Z + H - 7);
      m.vec('stan', X + W - 9, Z + H - 8);
      m.misto(X + 14, Z + H - 5, 'trh');
    } else {
      m.kvota = 2;
      m.dum('sklad', X + W - 25, Z + H - 15, 0);
      m.vlecka(X + 3, cz, 5, [1, 3]);
      for (let i = 0; i < 4; i++) m.halda('halda_uhli', X + 4 + i * 7, Z + H - 12 + (i % 2) * 5);
    }
    for (let i = 0; i < 3; i++) m.vec('lavicka', X + 8 + i * 16, Z + 18, 0);
    m.vec('barel', cx + 7, Z + 20, 0, { on: true });
    m.misto(cx + 5, Z + 22, 'barel');
    if (b) kVchodu(m, b, [cx, Z + H - 1]);
    m.poli('sut', zbytek(q, 20), r.int(3, 5));
  };

// ——— 2 Zátopa ———
/** Zatopená ulice: mělčina, po které se dá projít, a lávky, kudy se jde suchou nohou. */
function zatopa(m: Stavitel, s: Sit) {
  const [a, b] = s.sz,
    x1 = s.sx[1],
    // hluboká řeka podél východního okraje
    rx = m.w - 24;
  m.melko(0, a - 5, rx - 9, a + 5);
  m.melko(0, b - 5, rx - 9, b + 5);
  m.melko(x1 - 5, a + 5, x1 + 5, b - 5);
  m.voda(rx, 0, m.w, m.h, !!m.E.led);
  for (const [i, z] of [m.h * 0.18, m.h * 0.52].entries()) {
    m.molo(rx + 1.5, z);
    // u prvního mola je uvázaná bárka, u druhého dvě loďky
    if (!i) m.vec('barka', rx + 5.5, z, PI / 2, { on: true, free: true });
    else for (const d of [-2.4, 2.4]) m.vec('lodka', rx + 4.2, z + d, PI / 2, { free: true });
  }
}
/** Loďka do vody: jen kde je pod celým trupem mělčina a nevede tudy lávka. */
function naMelcinu(m: Stavitel, x: number, z: number, ry: number) {
  const [w, h] = ry ? [2, 4] : [4, 2],
    x0 = Math.round(x - w / 2),
    z0 = Math.round(z - h / 2),
    L = m.lvl;
  for (let j = z0 - 1; j <= z0 + h; j++)
    for (let i = x0 - 1; i <= x0 + w; i++) if (!L.in(i, j) || !(m.mel.has(L.i(i, j)) || m.hladina.has(L.i(i, j)))) return false;
  if (m.E.lavky?.some(q => x0 < q[2] && x0 + w > q[0] && z0 < q[3] && z0 + h > q[1])) return false;
  return m.vec('lodka', x, z, ry, { free: true });
}
const lavky = (m: Stavitel, s: Sit) => {
  const [a, b] = s.sz,
    r = m.r;
  // lávka podél každé zatopené ulice, s mezerami, kde se musí na led
  for (const z of [a, b])
    for (let x = 4, i = 0; x < m.w - 36; x += 4, i++) {
      if (s.sx.some(q => Math.abs(q - x) < 3)) continue;
      if (i % 7 === 5 || r.ch(0.1)) continue;
      m.lavka(x, z + (i % 14 < 7 ? -3.4 : 3.4));
    }
  // přechody přes ulici
  for (const x of [...s.sx, s.sx[0] - 30, s.sx[1] + 26]) for (const z of [a, b]) for (const d of [-4, -2, 0, 2, 4]) m.lavka(x, z + d);
  // loďky plavou v zatopených ulicích mezi lávkami; pár jich voda nechala na břehu
  for (let i = 0, n = 0; i < 60 && n < 7; i++) if (naMelcinu(m, r.f(8, m.w - 40), r.pick([a, b]) + r.f(-1, 1), r.ch(0.75) ? 0 : PI / 2)) n++;
};
const nabreziB = (m: Stavitel, q: Ctv) => {
  const { X, Z, W, H, cz } = R(q);
  m.kvota = 3;
  m.dum('sklad', X + 2, Z + 3, 0);
  m.dum('lod', X + W - 12, Z + H - 30, 1, { ruin: 0.3 });
  m.vec('jerab', X + W - 16, Z + 9, 0, { on: true, free: false });
  for (let i = 0; i < 4; i++) m.vec(m.r.pick(['kontejnery', 'sudy_nafty', 'hromada_siti', 'kotva']), X + 6 + i * 8, cz + 3);
  for (let i = 0; i < 3; i++) m.vec('susak_ryb', X + 7 + i * 6, Z + H - 9);
  m.vec('stanek', X + 8, Z + H - 14);
  m.vec('barel', X + 14, Z + H - 14, 0, { on: true });
  m.misto(X + 11, Z + H - 12, 'trh');
  m.misto(X + W - 14, cz + 6, 'pristav');
  zaroste(m, zbytek(q, 18), STAV.moskva, 3, 6);
};

// ——— 3 Bílá třída ———
/** Široká třída bez lidí: zátarasy, vraky a uprostřed holý asfalt. */
function trida(m: Stavitel, s: Sit) {
  const x = s.sx[0],
    r = m.r,
    // za čím se dá schovat: každé dva tři domy jiný stín
    T: [string, number, number][] = [
      ['trolejbus', -6, PI / 2],
      ['bmp', 5, 0],
      ['panely_hromada', -2, 0],
      ['autobus', 7, PI / 2],
      ['kontejnery', -5, 0],
      ['vrak', 1, 0],
      ['trolejbus', 6, PI / 2],
      ['panely_hromada', 3, 0],
      ['vrak', -7, 0],
      ['bmp', -1, 0]
    ];
  T.forEach(([k, o, ry], i) => {
    const z = 20 + (i * (m.h - 44)) / T.length;
    m.vec(k, x + o, z, ry, { broken: true });
    m.vec('jezek', x + o + r.pick([-6, 6]), z + 4);
    m.vec('pytle', x - o * 0.6 + r.f(-2, 2), z + 9, 0);
    m.vec(r.pick(['jezek', 'pytle', 'sut']), x + r.f(-10, 10), z + 13);
  });
  for (const z of [m.h * 0.34, m.h * 0.7]) {
    m.vec('hlidkova_vez', x - 15.5, z, 0, { on: true });
    m.vec('drat_ostnaty', x - 13, z + 5, PI / 2);
  }
}

// ——— 4 Kyjevské tržiště ———
/** Uličky z plachet: stánky v řadách, nad hlavou girlandy, za rohem další. */
const trziste = (m: Stavitel, q: Ctv) => {
  const { X, Z, W, H, cx } = R(q),
    r = m.r;
  m.dum('trznice', X + 3, Z + 2, 0, { ruin: 0.15 });
  m.dlazba(X + 1, Z + 15, X + W - 1, Z + H - 1);
  const rad = Math.floor((H - 20) / 7);
  for (let j = 0; j < rad; j++) {
    const z = Z + 19 + j * 7;
    for (let x = X + 4, i = 0; x < X + W - 4; x += 4, i++) {
      // průchody mezi řadami jsou pokaždé jinde
      if (i % 5 === (j * 2 + 1) % 5) continue;
      m.vec(r.pick(['bazar', 'bazar', 'stanek', 'koberce', 'bazar', 'stanek_melouny', 'dzbany']), x, z, 0, { on: r.ch(0.55) });
    }
    for (let x = X + 8; x < X + W - 6; x += 9) if (r.ch(0.75)) m.vec('girlanda', x, z + 3, 0, { on: true, free: true });
    m.misto(X + 9 + j * 5, z + 3, 'trh');
    m.misto(X + W - 10 - j * 4, z + 3, r.pick(['trh', 'ulicka']));
  }
  m.vec('pec_tone', cx + 3, Z + H - 4, 0, { on: true });
  m.vec('barel', X + 5, Z + H - 5, 0, { on: true });
  m.vec('cajovna', X + W - 6, Z + 6, 0, { on: true });
};

// ——— 5 Zahrady ———
/** Skleníky v řadách, mezi nimi léto: palmy, záhony a fialové světlo. */
const zahrady =
  (druh: number) =>
  (m: Stavitel, q: Ctv): void => {
    const { X, Z, W, H, cx, cz } = R(q),
      r = m.r;
    if (druh === 0) {
      for (let j = 0; j < 4; j++)
        for (let x = X + 5; x < X + W - 5; x += 7) {
          if (Math.abs(x - cx) < 4 && j % 2) continue;
          m.vec('sklenik', x, Z + 6 + j * 9, 0, { on: true, broken: r.ch(0.15) });
        }
      m.vec('altan', cx, Z + H - 6, 0, { on: true });
      for (let i = 0; i < 6; i++) m.vec('palma_venku', X + 4 + i * 9.5, Z + H - 5);
      m.misto(cx + 6, Z + H - 7, 'zahrada');
    } else {
      m.vec('kasna', cx, cz);
      m.dlazba(cx - 9, cz - 7, cx + 9, cz + 7);
      for (const [a, b] of [
        [-7, -5],
        [7, -5],
        [-7, 5],
        [7, 5]
      ])
        m.vec('lavicka', cx + a, cz + b, b > 0 ? PI : 0);
      for (let i = 0; i < 5; i++) m.vec('zelnik', X + 6 + i * 10, Z + 5);
      for (let i = 0; i < 5; i++) m.vec(r.pick(['slunecnice', 'zelnik', 'vinice', 'kukurice']), X + 6 + i * 10, Z + H - 5);
      for (let i = 0; i < 4; i++) m.vec('jablon', X + 5 + i * 14, cz - 10);
      m.vec('sklenik', X + 6, cz + 4, 0, { on: true });
      m.vec('sklenik', X + W - 6, cz + 4, 0, { on: true });
      m.lampa(cx - 10, cz, 0, true);
      m.lampa(cx + 10, cz, 0, true);
      m.misto(cx + 5, cz + 4, 'park');
    }
    m.poli('ker', q, 10, { ry: () => r.f(0, 6) });
    m.poli(
      [
        ['palma_venku', 2],
        ['jablon', 2],
        ['moruse', 1]
      ],
      q,
      8,
      { ry: () => r.f(0, 6) }
    );
  };

// ——— 6 Divadlo ———
/** Divadelní náměstí: jeviště pod nebem, hlediště z lavic a publikum, které netleská. */
const divadlo = (m: Stavitel, q: Ctv) => {
  const { X, Z, W, H, cx, cz } = R(q);
  m.dum('kulturak', cx - 13, Z + 2, 0, { ruin: 0.1 });
  m.dlazba(X + 1, Z + 17, X + W - 1, Z + H - 1);
  m.vec('jeviste', cx, Z + 22, 0, { on: true });
  for (let j = 0; j < 3; j++) for (const a of [-7, -3.4, 3.4, 7]) m.vec('sedadla', cx + a, cz + 9 + j * 3.4, PI);
  for (const [a, b] of [
    [-13, 5],
    [13, 5],
    [-14, 14],
    [14, 14]
  ])
    m.vec('lucerna', cx + a, cz + b, 0, { on: true });
  m.vec('poutac', X + 6, Z + 20, 0, { on: true });
  m.vec('plakatovaci_sloup', X + W - 5, Z + 20, 0, { on: true });
  m.vec('plakatovaci_sloup', X + 5, Z + H - 5, 0, { on: true });
  m.vec('girlanda', cx - 12, Z + H - 3, 0, { on: true, free: true });
  m.vec('girlanda', cx + 12, Z + H - 3, 0, { on: true, free: true });
  m.misto(cx + 12, cz + 11, 'namesti');
};

// ——— 1 Archiv ———
/** Dvůr archivu: kartotéky vynesené ven, mezi nimi papír a nikde ani hlas. */
const archiv = (m: Stavitel, q: Ctv) => {
  const { X, Z, W, H, cx } = R(q),
    r = m.r;
  m.dum('urad', cx - 27, Z + 2, 0, { ruin: 0.12 });
  m.dum('laborator', cx + 1, Z + 2, 0, { ruin: 0.12 });
  m.dlazba(X + 1, Z + 15, X + W - 1, Z + H - 1);
  for (let j = 0; j < 3; j++)
    for (let x = X + 6; x < X + W - 5; x += 3)
      if (Math.abs(x - cx) > 3 && !r.ch(0.12)) m.vec(r.pick(['kartoteka', 'kartoteka', 'skrin_listky']), x, Z + 21 + j * 7, 0);
  for (const s of [-1, 1]) m.vec('boudicka_straz', cx + s * 6, Z + H - 5, 0, { on: true });
  m.vec('rozhlas', X + 3, Z + H - 4, 0);
  m.vec('rozhlas', X + W - 3, Z + H - 4, 0);
  m.misto(cx, Z + H - 8, 'urad');
};

const CTVRTE_M: Ctvrt[] = [
  {
    sit: () => sit([60, 58, 58], [54, 34, 44, 46], [6, 6], [0, 6, 8]),
    vjezd: 1,
    b: [[() => {}, ['trida', 4], ['blok', 5]], [], [nadrazi(0), nadrazi(1), nadrazi(2)], [['blok', 5], domy(['stalinka', 'p9']), ['vozovna', 3]]],
    ulice: ['trolejbus', 'uhelny_vozik', 'vrak', 'uaz'],
    pred0: kolejiste,
    pred(m, x, z) {
      m.vec('lokomotiva', x - 17, z + 9, 0, { on: true });
      m.vlecka(x + 9, z + 8, 4, [1, 2]);
      m.halda('halda_uhli', x + 20, z + 12);
      m.vec('hodiny_ulice', x + 8, z + 14, 0, { on: true });
      m.vec('kufry', x - 9, z + 14);
    }
  },
  {
    sit: () => sit([60, 57, 57], [54, 46, 46], [8, 8], [8, 8]),
    vjezd: 1,
    b: [
      [() => {}, ['univerzita', 3], ['blok', 5]],
      [archiv, uMetra(['stalinka'], 2), ['trida', 5]],
      [['blok', 5], ['vedecka', 3], domy(['stalinka'])]
    ],
    ulice: ['uaz', 'zigulik', 'trolejbus'],
    pred(m, x, z) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++) m.vec('ker', x + s * 6, z + 3 + i * 4);
        m.vec('busta', x + s * 9, z + 8);
        m.vec('kasna', x + s * 17, z + 9);
        m.vec('boudicka_straz', x + s * 12, z + 15, 0, { on: true });
      }
    },
    po(m, s) {
      // na každém rohu tlampač, který neposílá, ale poslouchá
      for (const x of s.sx) for (const z of s.sz) for (const a of [-1, 1]) m.vec('rozhlas', x + a * 7, z + 7, 0);
      for (const z of s.sz) m.pas('topol', 6, z - 7, m.w - 6, z - 7, 9, 0, { sance: 0.8 });
    }
  },
  {
    sit: () => {
      const s = sit([60, 57, 57], [54, 46, 46], [6, 6], [-8, -8]);
      return { ...s, w: s.w + 24 };
    },
    vjezd: 1,
    b: [
      [() => {}, ['stare_mesto', 6], nabreziB],
      [['trida', 5], uMetra(['stalinka'], 2), domy(['p9', 'stalinka'])],
      [['blok', 5], ['kolonie', 5], domy(['stalinka', 'mestan'])]
    ],
    ulice: ['zigulik', 'vrak', 'autobus'],
    pred0: zatopa,
    pred(m, x, z) {
      m.vec('lodka', x - 12, z + 6);
      m.vec('kotva', x - 7, z + 13);
      m.vec('sudy_nafty', x + 8, z + 14);
      m.vec('vrak_lode', x + 17, z + 17, 0, { on: true });
      m.vec('hromada_siti', x - 15, z + 13);
    },
    po: lavky
  },
  {
    sit: () => sit([60, 57, 57], [54, 46, 46], [24, 6], [6, 6]),
    vjezd: 1,
    b: [
      [() => {}, ['trida', 5], ['staveniste', 1]],
      [['zricenina', 3], uMetra(['stalinka'], 3), ['blok', 5]],
      [['blok', 5], ['trida', 5], domy(['p9', 'vez'])]
    ],
    ulice: ['vrak', 'jezek', 'pytle'],
    pred(m, x, z) {
      for (const s of [-1, 1]) {
        m.vec('bmp', x + s * 14, z + 10, 0, { broken: s > 0 });
        m.vec('pytle', x + s * 6, z + 9);
        m.vec('pytle', x + s * 8.2, z + 9);
        m.vec('hnizdo', x + s * 11, z + 15);
        m.vec('stan_voj', x + s * 21, z + 15, 0, { on: s < 0 });
      }
      m.vec('zavora', x, z + 16, 0, { on: true, free: true });
    },
    po: trida
  },
  {
    sit: () => sit([60, 58, 56], [54, 48, 46], [6, 6], [6, 6]),
    vjezd: 1,
    b: [
      [() => {}, trziste, ['obchodni', 4]],
      [trziste, uMetra(['stalinka'], 2), ['stare_mesto', 7]],
      [['blok', 5], ['bazarova', 3], domy(['p5', 'stalinka'])]
    ],
    ulice: ['bazar', 'stanek', 'zigulik', 'autobus'],
    pred(m, x, z) {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          m.vec(m.r.pick(['bazar', 'koberce', 'stanek', 'stanek_melouny']), x + s * (9 + i * 4), z + 8 + (i % 2) * 6, 0, { on: i < 3 });
      for (const a of [-14, -5, 5, 14]) m.vec('girlanda', x + a, z + 12, 0, { on: true, free: true });
      m.misto(x + 12, z + 11, 'trh');
    },
    po(m, s) {
      for (const z of s.sz) for (let x = 12; x < m.w - 8; x += 17) if (m.r.ch(0.7)) m.vec('girlanda', x, z, 0, { on: true, free: true });
    }
  },
  {
    sit: () => sit([60, 57, 57], [54, 48, 46], [6, 6], [6, 6]),
    vjezd: 1,
    b: [
      [() => {}, zahrady(0), ['univerzita', 4]],
      [zahrady(1), uMetra(['stalinka'], 3), ['kolonie', 7]],
      [['kolonie', 7], ['vedecka', 3], domy(['stalinka', 'p5'])]
    ],
    ulice: ['zigulik', 'autobus', 'traktor'],
    pred(m, x, z) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) m.vec('palma_venku', x + s * 7, z + 4 + i * 6);
        m.vec('sklenik', x + s * 15, z + 7, 0, { on: true });
        m.vec('sklenik', x + s * 21, z + 13, 0, { on: true });
        m.vec('zelnik', x + s * 13, z + 14);
      }
    }
  },
  {
    sit: () => sit([60, 57, 57], [54, 48, 46], [6, 6], [6, 6]),
    vjezd: 1,
    b: [
      [() => {}, divadlo, ['stare_mesto', 8]],
      [['stare_mesto', 7], uMetra(['mestan', 'stalinka'], 3), ['obchodni', 3]],
      [['trida', 4], ['kostelni', 3], domy(['mestan', 'stalinka'], [1, 2])]
    ],
    ulice: ['trolejbus', 'zigulik', 'kvas'],
    pred(m, x, z) {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) m.vec('lucerna', x + s * 6, z + 4 + i * 6, 0, { on: true });
        m.vec('plakatovaci_sloup', x + s * 10, z + 8, 0, { on: true });
        m.vec('kasna', x + s * 17, z + 10);
        m.vec('podium', x + s * 14, z + 16, 0, { on: true });
      }
    }
  }
];
/** Věž a náměstí před ní. */
function vez(m: Stavitel, q: Ctv, c: number, D: Ctvrt) {
  const x = Math.round((q.x0 + q.x1) / 2 - VEZ_L / 2),
    z = q.z0 + 10,
    cx = x + VEZ_L / 2,
    zz = z + VEZ_D;
  m.kvota = 1;
  const b = m.dum('vysotka', x, z, 0, { ruin: 0.12, mosaic: false, name: undefined });
  if (!b) throw Error('věž se nevešla: ' + c);
  b.vez = c;
  b.vyska = VEZ_H;
  b.patra = [patraVeze(c)];
  b.tpl = [b.patra[0][0]];
  const K = VEZ_KOLEM;
  // podnož a křídla jsou širší než dům, do kterého se vchází
  m.zaber(x + K.x0, z + K.z0, x + K.x1, z + VEZ_D - 1);
  m.zaber(x + K.x0, z + VEZ_D - 1, x - 1, z + VEZ_D + 5);
  m.zaber(x + VEZ_L + 1, z + VEZ_D - 1, x + K.x1, z + VEZ_D + 5);
  m.dlazba(q.x0 + 1, zz, q.x1 - 1, q.z1 + 1, 250);
  m.drzi(cx - 4, zz, cx + 4, q.z1 + 2);
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) m.lampa(cx + s * 5, zz + 4 + i * 6, s > 0 ? -PI / 2 : PI / 2, true);
  D.pred(m, cx, zz, q);
  m.misto(cx + 3, zz + 10, 'vez');
  m.pesina([cx, zz + 1], [cx, q.z1 + 3]);
}
/** Čtvrť Moskvy: vždycky třicet domů, z toho jeden vysoký. */
export function mestoMoskvy(seed: number, o: MestoO): Estate {
  const c = o.cast ?? 0,
    D = CTVRTE_M[c],
    obd = o.obd ?? 0,
    s = sezona('moskva', obd),
    V = D.sit(),
    K = { ...STAV.moskva, ulice: D.ulice },
    n = o.n ?? 30,
    m = new Stavitel(seed, V.w, V.h, zeme('moskva', obd), 'moskva', Math.min(0.4, o.ruin ?? 0.35), 3);
  m.E.led = s.led;
  m.E.obd = obd;
  for (const q of V.S) m.silnice(...(q.slice(0, 4) as [number, number, number, number]));
  const start: [number, number] = [Math.round(V.sx[D.vjezd]), V.h - 8];
  m.E.start = start;
  m.drzi(start[0] - 9, start[1] - 4, start[0] + 9, start[1] + 4);
  D.pred0?.(m, V);
  vez(m, V.P[0][0], c, D);
  m.fronta = [];
  let chybi = 0;
  V.P.forEach((R0, j) =>
    R0.forEach((q, i) => {
      const B = D.b[j][i];
      if (!B || (!i && !j)) return;
      if (typeof B === 'function') {
        m.kvota = 6;
        m.ctvrt(q, 'moskva' + c, '');
        B(m, q);
      } else {
        const d = CTVRTE[B[0]],
          pred = m.E.blds.length;
        m.kvota = Math.min(n - pred, B[1] + chybi);
        m.ctvrt(q, B[0], d.cs);
        d.f(m, q, K);
        chybi = Math.max(0, B[1] + chybi - (m.E.blds.length - pred));
      }
    })
  );
  const q0 = V.P[0][0],
    celek = (q: Ctv): [number, number, number, number] => [q.x0, q.z0, q.x1, q.z1],
    vlastni = V.P.flatMap((R0, j) => R0.filter((_, i) => (i || j) && typeof D.b[j][i] === 'function' && (c !== 0 || j === 2)));
  m.E.mosk = {
    c,
    nam: [q0.x0, q0.z0 + 10 + VEZ_D, q0.x1, q0.z1 + 2],
    zona: c === 3 ? [[V.sx[0] - 12, 12, V.sx[0] + 12, V.h - 16]] : vlastni.map(celek),
    sx: V.sx,
    sz: V.sz
  };
  return dodelej(m, V, D, K, n, o, start);
}
/** Dorovná počet domů, zařídí ulice a vjezd. */
function dodelej(m: Stavitel, V: Sit, D: Ctvrt, K: (typeof STAV)[string], n: number, o: MestoO, start: [number, number]): Estate {
  const kde = V.P.flatMap((R0, j) => R0.map((q, i) => [D.b[j][i], q] as [Blok | undefined, Ctv])).filter(([b, q]) => Array.isArray(b) && q) as [
    [string, number],
    Ctv
  ][];
  // co se nevešlo mezi zahrady a tržnice, přidá se k obyčejným domům a nakonec kamkoliv, kde zbylo místo
  const bloky = V.P.flatMap((R0, j) => R0.map((q, i) => [D.b[j][i], q, i + j] as [Blok, Ctv, number])).filter(([b, , k]) => b && k),
    obytne = bloky.filter(([b]) => (b as Obytny).obytny);
  let zbyva = n - m.E.blds.length;
  for (const L of [kde.map(([b, q]) => [b[0], q]), obytne.map(([, q]) => ['domy', q]), bloky.map(([, q]) => ['domy', q]).reverse()] as [
    string,
    Ctv
  ][][])
    if (zbyva > 0) zbyva = dostav(m, K, L, zbyva, 4);
  m.kvota = Infinity;
  if (!m.E.spots.some(q => q.t === 'trh')) {
    const p = m.volnyKout(15, 9, m.w / 2, m.h / 2);
    if (p) trzik(m, p[0] + 8, p[1] + 3);
  }
  // za domy se žije: nejdřív dvory, které jinde nejsou, pak ty, co zbyly po lidech všude ve Svazu
  const dvory = V.P.flatMap((R0, j) => R0.filter((_, i) => i + j && D.b[j][i]));
  podDomy(m);
  velkeDvory(m, [...dvory, ...dvory], DVORY_M[o.cast ?? 0], 3);
  velkeDvory(m, dvory, undefined, 4);
  for (const q of dvory) stopy(m, q, 1);
  m.dosad();
  D.po?.(m, V);
  ulice(m, K, V.S);
  vjezd(m, start, true, -PI / 2, o.jm);
  if (o.husto) {
    // nástěnka zůstane u trhu, kde byla vždycky
    m.nastenka();
    const rady = V.P.filter((_, j) => D.b[j].length).map(q => [q[0].z0, q[0].z1] as [number, number]),
      nove = dal(m, rady, V.S, o.cast ?? 0, K);
    zahusti(m, [...nove, ...dvory], o.cast ?? 0, m.E.seed, o.zab);
  }
  m.obrubniky();
  const E = dokonci(m),
    lampa = (LIGHTS as Record<string, { color: number }>).lampa_ulice.color,
    barva = svetloVeze(o.cast ?? 0);
  for (const l of E.lamps) if (l.color === lampa) l.color = barva;
  // pod každým vchodem do metra je totéž druhé město
  const M = metroVe(E);
  if (M) {
    M.pod = patraMetra();
    M.stanic = o.cast ?? 0;
  }
  return E;
}
/** Který dům je věž. */
export const vezVe = (E: Estate): Bld | undefined => E.blds.find(b => b.vez != null);
/** Dům metra ve čtvrti: kudy se leze dolů. */
export const metroVe = (E: Estate): Bld | undefined => E.blds.find(b => b.kind === 'metro');
