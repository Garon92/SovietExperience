// Půdorysy bytů. Byt se kreslí jako půlka patra od štítu ke schodišti a každá půlka jde spojit s kteroukoliv jinou, takže z pár
// desítek půlek vznikne přes tisíc různých pater. Půlky jedné rodiny mají stejně široké místnosti do ulice: okna domu pak drží
// ve svislicích, i když je za nimi na každém patře něco jiného.
// L obývák, B a E ložnice, D dětský, S M N R pokoje, K kuchyň, T koupelna, H předsíň, P spíž, O lodžie, 0 schodiště.
import { Rng } from '../core/rng';
import { FL, Tpl } from './plan';
import type { BK } from './panelak';
type Radky = [string, number][];
interface Pul {
  r: string[];
  /** dveře; bez nich vedou z předsíně do každé místnosti */ d?: string;
  /** kde není zeď */ v?: string;
}
const rozloz = (r: Radky) => r.flatMap(([s, n]) => Array<string>(n).fill(s));
const P = (d: string, v: string, ...r: Radky): Pul => ({ r: rozloz(r), d: d || undefined, v: v || undefined });
/** Dveře půlky: vypsané, nebo z předsíně všude (na lodžii z obýváku, do míst bez zdi žádné). */
const dvere = (p: Pul) => {
  if (p.d) return p.d.split(' ');
  const L = new Set(p.r.join('')),
    v = (p.v || '').split(' ');
  return [...L].filter(c => c !== 'H' && c !== '0' && !v.some(x => x.includes(c) && c !== 'L')).map(c => (c === 'O' ? 'LO' : 'H' + c));
};
const otoc = (s: string) => [...s].reverse().join('').toLowerCase();
/** Dvě půlky vedle sebe, pravá zrcadlově a malými písmeny. */
const spoj = (a: Pul, b: Pul): Tpl => ({
  rows: a.r.map((s, i) => s + otoc(b.r[i])),
  map: FL,
  doors: [...dvere(a), ...dvere(b).map(d => d.toLowerCase())],
  volne: [...(a.v || '').split(' '), ...(b.v || '').toLowerCase().split(' ')].filter(Boolean)
});
/** Celé patro najednou: velké byty, komunálky a domy, kde se byty nedělí napůl. */
const C = (r: Radky, d = '', v = ''): Tpl => ({ rows: rozloz(r), map: FL, doors: d ? d.split(' ') : [], volne: v.split(' ').filter(Boolean) });
const POKOJE = 'HK HT HE HB HM HN HS HD HL';
interface Sada {
  /** rodiny půlek podle šířky místností do ulice */ p: Record<string, Pul[]>;
  /** celá patra podle rodin vlevo a vpravo */ c: Record<string, Tpl[]>;
}
/** Panelák 16×11, schodiště uprostřed vpředu (4×5). */
const PANEL: Sada = {
  p: {
    // do ulice jedna široká místnost
    a: [
      P('', '', ['KKKKBBBB', 3], ['TTTHHHHH', 2], ['DDDHHHHH', 1], ['DDDLLL00', 2], ['LLLLLL00', 3]),
      P('', '', ['BBBBBKKK', 3], ['BBBBBHHH', 1], ['TTTHHHHH', 2], ['LLLLLL00', 5]),
      // průchozí obývák: do ložnice se chodí přes něj
      P('HK HT HL LB', '', ['BBBBKKTT', 4], ['LLLLHHHH', 2], ['LLLLLL00', 5]),
      P('', '', ['DDDBBBKK', 4], ['HHHHHHHH', 1], ['TTTHHHHH', 1], ['TTTLLL00', 2], ['LLLLLL00', 3]),
      // postel ve výklenku za závěsem
      P('', 'LB', ['KKKKTTTT', 2], ['KKKKHHHH', 1], ['BBBBHHHH', 2], ['LLLLHHHH', 1], ['LLLLLL00', 5]),
      // někdo vyboural zeď do kuchyně
      P('', 'KL', ['BBBBTTTT', 2], ['BBBBHHHH', 2], ['KKKHHHHH', 2], ['KKKLLL00', 1], ['LLLLLL00', 4]),
      P('', '', ['KKKKBBBB', 3], ['TTTHHHHH', 2], ['SSSHHHHH', 1], ['SSSLLL00', 2], ['LLLLLL00', 3]),
      P('', '', ['KKKHBBBB', 3], ['TTTHBBBB', 1], ['TTTHHHHH', 2], ['LLLLLL00', 5]),
      P('', '', ['KKKKBBBB', 3], ['PPHHBBBB', 1], ['PPHHHHHH', 1], ['TTTHHHHH', 1], ['TTTLLL00', 2], ['LLLLLL00', 3]),
      P('', '', ['KKKKBBBB', 4], ['TTTHHHHH', 2], ['LLLLLL00', 3], ['OOOOOO00', 2]),
      P('', '', ['KKKKKTTT', 3], ['KKKKKHHH', 1], ['BBBHHHHH', 2], ['BBBLLL00', 2], ['LLLLLL00', 3]),
      // ateliér: jedna velká místnost
      P('', 'KL', ['KKKLLTTT', 3], ['LLLLLHHH', 3], ['LLLLLL00', 5]),
      P('', '', ['LLLLLKKK', 4], ['HHHHHHHH', 1], ['TTTHHHHH', 1], ['TTTBBB00', 2], ['BBBBBB00', 3])
    ],
    // do ulice dvě užší
    b: [
      P('', '', ['KKKKBBBB', 4], ['TTTHHHHH', 2], ['LLLLLL00', 3], ['OOOLLL00', 2]),
      P('HE HB HK HT HL LD', '', ['EEEBBBKK', 3], ['EEEHHHKK', 1], ['HHHHHHHH', 1], ['TTTHHHHH', 1], ['TTTLLL00', 2], ['DDDLLL00', 3]),
      P('', '', ['LLLLLTTT', 2], ['LLLLLHHH', 2], ['HHHHHHHH', 2], ['KKKBBB00', 5]),
      P('HB HD HT HL LK', '', ['BBBBDDDD', 4], ['HHHHHHHH', 1], ['TTTHHHHH', 1], ['TTTLLL00', 2], ['KKKLLL00', 3]),
      P('', '', ['TTKKLLLL', 4], ['HHHHHHHH', 2], ['SSSBBB00', 5]),
      P('', '', ['BBBBLLLL', 3], ['TTTHHHHH', 2], ['HHHHHHHH', 1], ['KKKDDD00', 5])
    ]
  },
  c: {
    aa: [
      // komunálka: společná kuchyň, šest rodin
      C(
        [
          ['KKKKEEEEBBBBMMMM', 4],
          ['HHHHHHHHHHHHHHHH', 1],
          ['TTTHHHHHHHHHHSSS', 1],
          ['TTTDDD0000LLLSSS', 2],
          ['DDDDDD0000LLLLLL', 3]
        ],
        'HK HT HE HB HM HS HD HL'
      ),
      // dva byty spojené v jeden
      C(
        [
          ['KKKKEEEESSSSBBBB', 4],
          ['HHHHHHHHHHHHHHHH', 1],
          ['TTTHHHHHHHHHHMMM', 1],
          ['TTTLLL0000MMMMMM', 2],
          ['LLLLLL0000MMMMMM', 3]
        ],
        'HK HT HE HS HB HM HL'
      ),
      // velký byt a garsonka
      C(
        [
          ['TTKKKKBBBBDDDDDD', 4],
          ['HHHHHHHHHHHHHHzz', 1],
          ['LLLHHHHHHqqqqqzz', 1],
          ['LLLLLL0000rrrrrr', 5]
        ],
        'HT HK HB HD HL qr qz'
      ),
      C([
        ['KKKBBBBDDDDkkbbb', 4],
        ['HHHHHHHHHHhhhhhh', 1],
        ['TTTHHHHHhhhhhttt', 1],
        ['TTTLLL0000lllttt', 2],
        ['LLLLLL0000llllll', 3]
      ])
    ],
    ab: [
      C([
        ['BBBBDDDKKKTTtttt', 3],
        ['BBBBDDDKKKHHhhhh', 1],
        ['HHHHHHHHHHHHhhhh', 1],
        ['LLLHHHHHhhhhhhhh', 1],
        ['LLLLLL0000kkklll', 5]
      ])
    ],
    bb: [
      C(
        [
          ['EEEBBBTTKKKKNNNN', 4],
          ['HHHHHHHHHHHHHHHH', 2],
          ['SSSDDD0000LLLMMM', 5]
        ],
        POKOJE
      )
    ]
  }
};
/** Stalinský dům 20×12: vysoké stropy, předsíně jak tančírna. */
const STALIN: Sada = {
  p: {
    a: [
      P('', '', ['KKKKBBBBTT', 4], ['HHHHHHHHHH', 2], ['LLLLLLLL00', 6]),
      P('', '', ['EEEBBBBKKK', 4], ['HHHHHHHHHH', 1], ['TTTHHHHHHH', 1], ['TTTLLLLL00', 2], ['LLLLLLLL00', 4]),
      P('', 'LB', ['KKKKKTTTTT', 2], ['KKKKKHHHHH', 2], ['BBBBHHHHHH', 2], ['LLLLLLLL00', 6]),
      P('', '', ['SSSBBBBKKK', 4], ['PPHHHHHHHH', 2], ['TTTLLLLL00', 2], ['LLLLLLLL00', 4])
    ],
    b: [
      P('', '', ['BBBBBKKKTT', 4], ['HHHHHHHHHH', 2], ['LLLLLDDD00', 6]),
      P('', '', ['KKKKEEEETT', 4], ['HHHHHHHHHH', 2], ['LLLLLBBB00', 6]),
      P('', '', ['EEEEEBBBBB', 4], ['HHHHHHHHHH', 1], ['TTTHHHHHHH', 1], ['TTTLLKKK00', 2], ['LLLLLKKK00', 4])
    ],
    c: [
      // salon s pracovnou za dvoukřídlými dveřmi
      P('', 'LS', ['BBBBKKKKTT', 4], ['HHHHHHHHHH', 2], ['SSSSLLLL00', 6]),
      P('', '', ['BBBBBEEEEE', 4], ['HHHHHHHHHH', 1], ['TTTHHHHHHH', 1], ['TTTHLLLL00', 2], ['KKKKLLLL00', 4])
    ]
  },
  c: {
    aa: [
      C(
        [
          ['EEEEBBBBTTKKKKMMMNNN', 4],
          ['HHHHHHHHHHHHHHHHHHHH', 2],
          ['LLLLLLLL0000DDDDDDDD', 6]
        ],
        'HK HT HE HB HM HN HD HL'
      )
    ],
    cc: [
      C(
        [
          ['EEEEBBBBTTKKKKMMMNNN', 4],
          ['HHHHHHHHHHHHHHHHHHHH', 2],
          ['SSSSLLLL0000DDDDRRRR', 6]
        ],
        POKOJE + ' HR'
      )
    ]
  }
};
/** Dřevěný dům 16×9. */
const DREVO: Sada = {
  p: {
    a: [
      P('', '', ['BBBBKKKT', 3], ['HHHHHHHH', 1], ['LLLLLH00', 1], ['LLLLLL00', 4]),
      P('', '', ['KKKBBBBT', 3], ['HHHHHHHH', 1], ['LLLLLL00', 5]),
      P('', '', ['KKKKBBBB', 3], ['TTHHHHHH', 1], ['TTLLLL00', 1], ['LLLLLL00', 4]),
      P('', 'KL', ['BBBBPPTT', 2], ['BBBBHHHH', 1], ['KKKHHHHH', 1], ['KKKLLL00', 1], ['LLLLLL00', 4]),
      P('', '', ['BBBKKKTT', 2], ['BBBKKKHH', 1], ['HHHHHHHH', 1], ['LLLLLL00', 5])
    ],
    b: [
      P('', '', ['LLLLLTTT', 2], ['LLLLLHHH', 1], ['HHHHHHHH', 1], ['KKKBBB00', 5]),
      P('', '', ['BBBKKKTT', 2], ['BBBKKKHH', 1], ['HHHHHHHH', 1], ['DDDLLL00', 5])
    ]
  },
  c: {
    aa: [
      C(
        [
          ['KKKKEEEEBBBBMMMM', 3],
          ['HHHHHHHHHHHHHHHH', 1],
          ['TTLLLL0000DDDDDD', 2],
          ['LLLLLL0000DDDDDD', 3]
        ],
        'HK HT HE HB HM HD HL'
      )
    ]
  }
};
/** Městský dům 9×11: jeden byt na patře. */
const MESTAN: Tpl[] = [
  C([
    ['KKKKBBBBB', 4],
    ['TTHHHHHHH', 2],
    ['LLLLL0000', 5]
  ]),
  C([
    ['BBBBBKKKK', 4],
    ['HHHHHHHTT', 2],
    ['LLLLL0000', 5]
  ]),
  C([
    ['DDDBBBKKK', 3],
    ['HHHHHHHTT', 3],
    ['LLLLL0000', 5]
  ]),
  C(
    [
      ['BBBBBTTTT', 2],
      ['BBBBBHHHH', 1],
      ['KKKHHHHHH', 3],
      ['LLLLL0000', 5]
    ],
    'HB HT HL',
    'KL'
  ),
  C([
    ['SSSSBBBBB', 3],
    ['HHHHHHHTT', 2],
    ['KKKHHHHHH', 1],
    ['KKKLL0000', 2],
    ['LLLLL0000', 3]
  ]),
  C([
    ['KKKKKBBBB', 3],
    ['PPHHHBBBB', 1],
    ['PPHHHHHTT', 2],
    ['LLLLL0000', 5]
  ]),
  C(
    [
      ['KKKLLLTTT', 2],
      ['LLLLLLHHH', 1],
      ['LLLLLHHHH', 3],
      ['LLLLL0000', 5]
    ],
    'HT HL',
    'KL'
  )
];
/** Výchozí dveře pro patra, která je nemají vypsané. */
for (const S of [PANEL, STALIN, DREVO])
  for (const t of Object.values(S.c).flat())
    if (!t.doors.length) t.doors = [...new Set(t.rows.join(''))].filter(c => !'Hh0'.includes(c)).map(c => (c === c.toUpperCase() ? 'H' : 'h') + c);
for (const t of MESTAN) if (!t.doors.length) t.doors = [...new Set(t.rows.join(''))].filter(c => !'H0'.includes(c)).map(c => 'H' + c);
const SADY = { panel: PANEL, stalin: STALIN, drevo: DREVO };
const sada = (k: BK) => (k === 'stalinka' ? STALIN : k === 'drevak' ? DREVO : PANEL);
/** Hotová dvojice půlek se pamatuje, ať se mapa písmen nedělá pro každé patro znovu. */
const hotove = new Map<string, Tpl>();
const par = (S: Sada, a: string, i: number, b: string, j: number) => {
  const k = [Object.values(SADY).indexOf(S), a, i, b, j].join();
  let t = hotove.get(k);
  if (!t) hotove.set(k, (t = spoj(S.p[a][i], S.p[b][j])));
  return t;
};
/** Má každý pokoj okno dopředu nebo dozadu? Kde ne, tam ho zachrání jen boční stěna, a tu má jen krajní vchod. */
const OKNA = new WeakMap<Pul, boolean>();
const maOkna = (p: Pul) => {
  let o = OKNA.get(p);
  if (o === undefined) {
    const ven = new Set([...p.r[0], ...p.r.at(-1)!]);
    OKNA.set(p, (o = p.r.every(q => [...q].every(c => !'BDEL'.includes(c) || ven.has(c)))));
  }
  return o;
};
/** Vezme další z rodiny tak, aby se stejný byt neopakoval ani přes patro. */
const dalsi = (r: Rng, n: number, pred: number[], L?: Pul[], kraj = true) => {
  let i = r.int(0, n - 1);
  const ne = (i: number, k: number) => pred.slice(-Math.min(k, n - 1)).includes(i) || (!kraj && !!L && !maOkna(L[i]));
  for (let t = 0; t < n && ne(i, 3); t++) i = (i + 1) % n;
  for (let t = 0; t < n && ne(i, 1); t++) i = (i + 1) % n;
  pred.push(i);
  return i;
};
/** Patra jedné sekce: každé jinak, ale okna do ulice pořád nad sebou. */
export function patraBytu(kind: BK, r: Rng, floors: number, mirror: (t: Tpl) => Tpl, kraj: [boolean, boolean] = [true, true]): Tpl[] {
  if (kind === 'mestan') {
    const z = r.ch(0.5),
      pred: number[] = [];
    return Array.from({ length: floors }, () => {
      const t = MESTAN[dalsi(r, MESTAN.length, pred)];
      return z ? mirror(t) : t;
    });
  }
  const S = sada(kind),
    rod = Object.keys(S.p),
    a = r.pick(rod),
    b = r.pick(rod),
    A: number[] = [],
    B: number[] = [],
    cele = [...(S.c[a + b] || []), ...(a === b ? [] : (S.c[b + a] || []).map(mirrorByt))];
  let posl = -9;
  return Array.from({ length: floors }, (_, f) => {
    if (cele.length && f - posl > 2 && r.ch(0.2)) {
      posl = f;
      return r.pick(cele);
    }
    return par(S, a, dalsi(r, S.p[a].length, A, S.p[a], kraj[0]), b, dalsi(r, S.p[b].length, B, S.p[b], kraj[1]));
  });
}
/** Zrcadlo i s prohozenými byty: levý musí zůstat velkými písmeny. */
const prohod = (s: string) => [...s].map(c => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('');
const mirrorByt = (t: Tpl): Tpl => ({
  ...t,
  rows: t.rows.map(s => prohod([...s].reverse().join(''))),
  doors: t.doors.map(prohod),
  volne: t.volne?.map(prohod)
});
/** Kde začíná hráč: byt 1 má všechno, co k domovu patří, a každé dveře vedou z předsíně. */
const DOMOV = { panel: { a: [0, 1, 7, 8], b: [0, 1, 2, 4, 5] }, stalin: { a: [0, 1, 3], b: [0, 1, 2], c: [0, 1] } } as Record<
  string,
  Record<string, number[]>
>;
export function bytDomov(kind: BK, r: Rng, vedle: Tpl): Tpl {
  const S = sada(kind),
    // co je do ulice, musí zůstat, ať se nerozejdou okna nad sebou
    w = vedle.rows.at(-1)!,
    hrany = (s: string) => [...s].map((c, i) => (i && c !== s[i - 1] ? i : '')).join(),
    rod = (s: string) => Object.keys(S.p).find(k => hrany(S.p[k][0].r.at(-1)!.replace(/0/g, '')) === hrany(s)) || 'a',
    a = rod(w.slice(0, w.indexOf('0'))),
    b = rod([...w.slice(w.lastIndexOf('0') + 1)].reverse().join(''));
  return par(S, a, r.pick(DOMOV[S === STALIN ? 'stalin' : 'panel'][a]), b, r.int(0, S.p[b].length - 1));
}
/** Všechno, co jde postavit: pro zkoušku. */
export function vsechnyPudorysy(): [string, Tpl][] {
  const o: [string, Tpl][] = MESTAN.map((t, i) => [`mestan ${i}`, t]);
  for (const [n, S] of Object.entries(SADY)) {
    for (const [a, A] of Object.entries(S.p))
      A.forEach((_, i) => {
        const [b, j] = [a, (i + 1) % A.length];
        o.push([`${n} ${a}${i}+${b}${j}`, par(S, a, i, b, j)]);
      });
    for (const [k, L] of Object.entries(S.c)) L.forEach((t, i) => o.push([`${n} celé ${k}${i}`, t]));
  }
  return o;
}
