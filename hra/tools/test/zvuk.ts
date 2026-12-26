// POZOR, PROZRAZUJE: druhy hlasů a čím je ve tmě slyšet, co ještě svítí.
// Zkouška zvuku ve stránce: hudba, hlasy a věci kolem se vykreslí mimo reproduktor a změří. Pouští ji zvuk.mjs.
import { bank, go, type Scene, type VlnaD } from '../../src/audio/audio';
import { Engine, type Par, type Scn } from '../../src/audio/engine';
import { kraj } from '../../src/audio/kraje';
import { MAJAKY } from '../../src/audio/majaky';
import { CO_SVITI } from '../../src/world/divy';
import { Okolo } from '../../src/audio/okolo';
import { Vlny } from '../../src/audio/vlny';
import { Eter } from '../../src/audio/eter';
import { FX } from '../../src/audio/sfx';
import { Vlak, type VlakZ } from '../../src/audio/vlak';
import { VELKE } from '../../src/data/hlasy';

const SR = 48000,
  dB = (v: number) => 10 * Math.log10(v + 1e-12),
  PAR = { windows: 9, night: false, danger: 0.3, snow: 0.4, factory: 0 } as Par,
  VSE = 'sever stred povolzi ural zsibir vsibir jakut dalny jih ukraj pobalti kavkaz kazach asie moskva'.split(' '),
  ceka = (ms: number) => new Promise(r => setTimeout(r, ms)),
  upec = (ks: string[]) => Promise.all(ks.map(k => new Promise<void>(r => bank.when(k, () => r()))));

/** Hlasitost v LUFS (váhování K, hradlo jako v normě). */
function hlasitost(b: AudioBuffer) {
  const w = SR / 10,
    n = Math.floor(b.length / w),
    P = new Float64Array(n);
  for (let ch = 0; ch < 2; ch++) {
    const x = b.getChannelData(ch);
    let [a1, a2, c1, c2, d1, d2, e1, e2] = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < n * w; i++) {
      const u = x[i],
        y = 1.53512485958697 * u - 2.69169618940638 * a1 + 1.19839281085285 * a2 + 1.69065929318241 * c1 - 0.73248077421585 * c2,
        z = y - 2 * d1 + d2 + 1.99004745483398 * e1 - 0.99007225036621 * e2;
      [a2, a1, c2, c1, d2, d1, e2, e1] = [a1, u, c1, y, d1, y, e1, z];
      P[(i / w) | 0] += (z * z) / w;
    }
  }
  const B = Array.from({ length: Math.max(0, n - 3) }, (_, i) => (P[i] + P[i + 1] + P[i + 2] + P[i + 3]) / 4),
    L = (v: number) => dB(v) - 0.691,
    m = (v: number[]) => v.reduce((a, q) => a + q, 0) / (v.length || 1),
    A = B.filter(v => L(v) > -70),
    hradlo = L(m(A)) - 10;
  return A.length ? L(m(A.filter(v => L(v) > hradlo))) : -99;
}
const spicka = (b: AudioBuffer) => {
  let m = 0;
  for (let c = 0; c < b.numberOfChannels; c++) for (const v of b.getChannelData(c)) m = v !== v ? 99 : Math.max(m, Math.abs(v));
  return 20 * Math.log10(m + 1e-9);
};
/** Lupnutí: krátká jehla nad 9 kHz, jakou dělá skok ve vlně. Vrací časy. */
function lupnuti(b: AudioBuffer) {
  const w = SR / 1000,
    M = new Float32Array(Math.floor(b.length / w));
  for (let c = 0; c < 2; c++) {
    const x = b.getChannelData(c);
    let [p, q, r] = [0, 0, 0];
    for (let i = 3; i < M.length * w; i++) {
      // čtyři diference za sebou: strmá horní propust skoro zadarmo
      const y = (x[i] - 3 * x[i - 1] + 3 * x[i - 2] - x[i - 3]) / 8;
      M[(i / w) | 0] = Math.max(M[(i / w) | 0], Math.abs(y - 2 * p + q) / 4);
      [r, q, p] = [q, p, y];
    }
  }
  const o: number[] = [];
  for (let i = 30; i < M.length - 30; i++) {
    const med = M.slice(i - 30, i + 31).sort()[30] + 2e-5;
    if (M[i] > 16 * med && M[i] > 1.5e-3 && (!o.length || i - o[o.length - 1] * 1000 > 15)) o.push(i / 1000);
  }
  return o;
}
type Beh = {
  s?: Scene;
  par?: Partial<Par>;
  kr?: string;
  dur: number;
  k?: number;
  krok?: (e: Engine, t: number) => void;
  pred?: (e: Engine) => void;
  vrstvy?: number;
};
async function beh({ s = 'none', par, kr = 'sever', dur, k = 1, krok, pred, vrstvy = 0 }: Beh) {
  const oc = new OfflineAudioContext(2 + vrstvy, SR * dur, SR),
    e = new Engine(oc, bank);
  e.kr = kraj(kr);
  if (s !== 'none') go(e, s, { ...PAR, ...par } as Par, k);
  pred?.(e);
  for (let t = 0.2; t < dur - 0.1; t += 0.2)
    oc.suspend(t).then(() => {
      krok?.(e, t);
      e.tick(1);
      oc.resume();
    });
  e.tick(1);
  return { e, b: await oc.startRendering() };
}

/** Hlasitost scén: každá ve svém pásmu, nikde nic nepřebuzeného. */
const PASMA: [string, Scene, Partial<Par>, number, number][] = [
  ['první večer', 'home', { windows: 1, night: true, topi: true, kraje: [] }, -27, -18],
  ['domov', 'home', { hodina: 12, kraje: ['sever'] }, -21.5, -15.5],
  ['domov a celá země', 'home', { windows: 12, hodina: 20, kraje: VSE, factory: 1 }, -19, -14.5],
  ['ulice ve dne', 'street', { hodina: 12 }, -20, -15],
  ['ulice v noci', 'street', { night: true, hodina: 23 }, -32, -19],
  ['dům', 'house', {}, -23, -14],
  ['boj', 'combat', { danger: 0.5 }, -19, -14.5],
  ['velký boj', 'combat', { danger: 1, sef: true } as any, -19, -14.5],
  ['nájezd', 'raid', { danger: 1 }, -22, -14.5],
  ['mapa', 'map', {}, -20, -15],
  ['cesta', 'cesta', {}, -19.5, -14.5],
  ['metro', 'metro', {}, -32, -16],
  ['věž', 'vez', { patro: 3 } as any, -32, -16]
];
export async function hlasitosti() {
  const chyby: string[] = [],
    r: string[] = [];
  for (const [jm, s, par, od, po] of PASMA) {
    const { b } = await beh({ s, par, dur: 16, kr: s === 'metro' || s === 'vez' ? 'moskva' : 'sever' }),
      L = hlasitost(b),
      p = spicka(b);
    r.push(`${jm} ${L.toFixed(1)}/${p.toFixed(1)}`);
    if (L < od || L > po) chyby.push(`${jm}: ${L.toFixed(1)} LUFS, má být ${od} až ${po}`);
    if (p > -1) chyby.push(`${jm}: špička ${p.toFixed(1)} dBFS`);
  }
  return { chyby, popis: r.join(', ') };
}

/** Vrstvy scény po kanálech vedle mixu: kdo kdy hraje. Vrací průběh hlasitosti vrstvy po půl vteřině. */
async function vrstvy(q: Beh, jen = '') {
  let S: string[] = [];
  const pripoj = (s: Scn) => {
      const c = s.e.c,
        M = c.createChannelMerger(2 + MAX);
      M.connect(c.destination);
      const np = (s as any).np as Record<string, GainNode>;
      S = Object.keys(np)
        .filter(n => n.startsWith(jen))
        .slice(0, MAX);
      S.forEach((n, i) => {
        const g = c.createGain();
        g.channelCount = 1;
        g.channelCountMode = 'explicit';
        np[n].connect(g).connect(M, 0, 2 + i);
      });
    },
    MAX = 30,
    { b, e } = await beh({ ...q, vrstvy: MAX, pred: e => (q.pred?.(e), pripoj(e.cur)) }),
    h = SR / 2;
  return {
    e,
    b,
    v: Object.fromEntries(
      S.map((n, i) => {
        const x = b.getChannelData(2 + i);
        return [n, Array.from({ length: Math.floor(b.length / h) }, (_, j) => dB(x.subarray(j * h, (j + 1) * h).reduce((a, y) => a + y * y, 0) / h))];
      })
    )
  };
}

/** Napětí ubírá nástroje jeden po druhém, na konci nezbude z hudby nic, a pak se zase vrátí. */
export async function napeti() {
  const chyby: string[] = [],
    r: string[] = [];
  for (const [jm, s, par] of [
    ['domov', 'home', { hodina: 20, kraje: ['sever', 'ural', 'jih'] }],
    ['ulice', 'street', { hodina: 12 }],
    ['dům', 'house', {}],
    ['metro', 'metro', {}]
  ] as [string, Scene, Partial<Par>][]) {
    const T = 8,
      nap: number[] = [],
      { v, e } = await vrstvy({
        s,
        par,
        kr: s === 'metro' ? 'moskva' : 'sever',
        dur: 34,
        krok: (e, t) => {
          e.napCil = t >= T && t < T + 7 ? 1 : 0;
          nap[Math.floor(t * 2)] = e.nap;
        }
      }),
      skup = (e.cur as any).mizi.split(' ').map((q: string) => q.split(',')) as string[][],
      w = 0.84 / skup.length;
    skup.forEach((g, i) => {
      // než na ni přijde řada, a kdy už má být pryč (vteřina na doznění not)
      const pryc = nap.findIndex((n, j) => j > T * 2 && n > 0.06 + w * (i + 1)) + 2;
      for (const n of g) {
        if (!v[n]) continue;
        const pred = Math.max(...v[n].slice(0, T * 2)),
          po = Math.max(...v[n].slice(pryc, (T + 7) * 2));
        if (pred > -60 && po > pred - 28) chyby.push(`${jm}: vrstva ${n} při napětí nezmizela (${pred.toFixed(0)} → ${po.toFixed(0)} dB)`);
      }
    });
    const suma = (a: number, b: number) =>
        dB(skup.flat().reduce((q, n) => q + (v[n] || []).slice(a, b).reduce((x, y) => x + 10 ** (y / 10), 0) / (b - a), 0)),
      [A, B, C] = [suma(4, T * 2), suma((T + 5) * 2, (T + 7) * 2), suma(52, 68)];
    r.push(`${jm} ${A.toFixed(0)} → ${B.toFixed(0)} → ${C.toFixed(0)} dB (${skup.length} kroků)`);
    if (B > A - 28) chyby.push(`${jm}: v plném napětí hudba pořád hraje (${A.toFixed(0)} → ${B.toFixed(0)} dB)`);
    if (C < A - 9) chyby.push(`${jm}: po napětí se hudba nevrátila (${A.toFixed(0)} → ${C.toFixed(0)} dB)`);
  }
  return { chyby, popis: r.join(', ') };
}

/** Každý rozsvícený kraj je v písni doopravdy slyšet, zhaslý z ní vypadne a po odmlce se může vrátit. */
export async function kraje() {
  const chyby: string[] = [],
    dur = 100,
    { v } = await vrstvy({ s: 'home', par: { windows: 12, hodina: 20, kraje: VSE }, dur, k: 0 }, 'k_'),
    ma = VSE.filter(k => v['k_' + k]),
    sila = ma.map(k => [k, Math.max(...v['k_' + k])] as const);
  for (const k of VSE) if (!ma.includes(k)) chyby.push(`kraj ${k} nemá v písni svůj nástroj`);
  for (const [k, x] of sila) if (x < -52) chyby.push(`kraj ${k} v písni není slyšet (${x.toFixed(0)} dB)`);
  const { v: u } = await vrstvy(
      {
        s: 'home',
        par: { windows: 9, hodina: 20, kraje: ['sever', 'ural', 'ukraj'] },
        dur: 60,
        k: 0,
        krok: (e, t) => Math.abs(t - 20) < 0.11 && (e.cur as any).sviti && ((e.cur.p.kraje = ['sever', 'ukraj']), e.cur.update())
      },
      'k_'
    ),
    pred = Math.max(...u.k_ural.slice(0, 40)),
    po = Math.max(...u.k_ural.slice(56));
  if (po > pred - 30) chyby.push(`zhaslý kraj hraje dál (${pred.toFixed(0)} → ${po.toFixed(0)} dB)`);
  return {
    chyby,
    popis: `${ma.length} krajů, nejtišší ${sila
      .sort((a, b) => a[1] - b[1])[0]
      .map(q => (typeof q === 'number' ? q.toFixed(0) + ' dB' : q))
      .join(' ')}`
  };
}

/** Švy: scény se prolínají, hlasy, éter a věci kolem začínají a končí, a nikde to nesmí lupnout. */
export async function svy() {
  const chyby: string[] = [],
    { b } = await beh({
      dur: 26,
      pred: e => (e.solo = ['pad', 'ten', 'far', 'hum']),
      krok: (e, t) => {
        const S: Scene[] = ['home', 'street', 'house', 'map', 'home', 'cesta', 'none'],
          i = Math.round(t * 5);
        if (i % 18 === 1 && i / 18 < 7) go(e, S[(i / 18) | 0], { ...PAR, kraje: ['sever'] } as Par);
      }
    }),
    q = lupnuti(b);
  if (q.length) chyby.push('lupnutí mezi scénami v ' + q.join(', '));
  await upec(['okl ohen', 'okl trafo', 'okl pruvan', 'hiss', 'wind', 'okl radio']);
  let vl: Vlny, et: Eter, ok: Okolo;
  const { b: b2 } = await beh({
    dur: 20,
    pred: e => {
      vl = new Vlny(e);
      et = new Eter(e, vl);
      ok = new Okolo(e);
    },
    krok: (e, t) => {
      const i = Math.floor(t);
      et.set(i % 7 < 4, { x: 20 + t });
      ok.set(i % 5 < 3 ? [{ id: 'a', k: 'trafo', v: 0.8, pan: -0.4 }, { id: 'b', k: 'pruvan', v: 0.6, pan: 0.5, tlum: (i % 3) / 3 }] : []); // prettier-ignore
      et.tick();
      ok.tick();
    }
  });
  const p2 = lupnuti(b2);
  // přijímač sám praská (atmosférické výboje), ale jehel nesmí být víc než pár
  if (p2.length > 6) chyby.push(`éter a okolí: ${p2.length} lupnutí`);
  return { chyby, popis: `scény ${q.length}, éter a okolí ${p2.length}` };
}

/** Druhy hlasů musí znít každý jinak a tentýž hlas vždycky stejně. */
export async function hlasy() {
  const chyby: string[] = [],
    oc = new OfflineAudioContext(2, SR, SR),
    peceme = async (w: Vlny, d: VlnaD) => {
      let b: AudioBuffer = null;
      for (let i = 0; i < 500 && !(b = w.nahravka(d)); i++) await ceka(40);
      if (!b) chyby.push(`hlas ${d.id} se neupekl`);
      return b;
    },
    // všechny velké hlasy; kdo se neupeče, ten by ve hře mlčel
    D = VELKE.map(
      (h: any) => ({ id: h.id, d: h.d, kraj: h.kraj, lek: h.lek, hra: h.hra, vek: h.kdo?.[1], kod: h.d === 'cisla' ? '473' : undefined }) as VlnaD
    );
  D.push({ id: 'vys1', d: 'vysilac', kraj: 'sever' } as VlnaD);
  const rys = (b: AudioBuffer) => {
      // dvacet tercií hrubého spektra, kolik času to mlčí a jak se to vlní
      const x = b.getChannelData(0),
        sr = b.sampleRate,
        n = Math.floor(x.length / (sr / 20)),
        E: number[] = [],
        o: number[] = [];
      for (let i = 0; i < n; i++) E.push(dB(x.subarray((i * sr) / 20, ((i + 1) * sr) / 20).reduce((a, v) => a + v * v, 0) / (sr / 20)));
      for (let k = 0; k < 14; k++) {
        const w = (2 * Math.PI * 110 * 2 ** (k / 2)) / sr,
          c = 2 * Math.cos(w);
        let s = 0;
        for (let a = 0; a + 2048 < x.length; a += 9000) {
          let [p, q] = [0, 0];
          for (let i = 0; i < 2048; i++) [q, p] = [p, x[a + i] + c * p - q];
          s += p * p + q * q - c * p * q;
        }
        o.push(dB(s));
      }
      const m = Math.max(...o),
        M = Math.max(...E),
        zmen = E.slice(1).reduce((a, v, i) => a + Math.min(20, Math.abs(v - E[i])), 0) / n;
      return [...o.map(v => Math.max(-40, v - m) / 40), (E.filter(v => v < M - 25).length / n) * 2, zmen / 6];
    },
    w = new Vlny(new Engine(oc, bank)),
    R = new Map<string, number[]>(),
    poprve = new Map<string, AudioBuffer>();
  for (const d of D) {
    const b = await peceme(w, d);
    if (!b) continue;
    if (spicka(b) > -0.9) chyby.push(`hlas ${d.id}: špička ${spicka(b).toFixed(1)} dBFS`);
    if (d.hra) poprve.set(d.id, b);
    if (!R.has(d.d)) R.set(d.d, rys(b));
  }
  const K = [...R];
  let min = 9,
    kdo = '';
  for (let i = 0; i < K.length; i++)
    for (let j = i + 1; j < K.length; j++) {
      const r = Math.sqrt(K[i][1].reduce((a, v, k) => a + (v - K[j][1][k]) ** 2, 0));
      if (r < min) [min, kdo] = [r, K[i][0] + ' a ' + K[j][0]];
    }
  if (min < 0.28) chyby.push(`hlasy ${kdo} zní skoro stejně (${min.toFixed(2)})`);
  // napoprvé (z prázdné banky) i napodruhé musí hrát totéž; v dozvuku smí být rozdíl na hranici slyšitelnosti
  for (const d of D.filter(d => d.hra).slice(0, 4)) {
    const x = poprve.get(d.id)?.getChannelData(0),
      y = (await peceme(new Vlny(new Engine(oc, bank)), d))?.getChannelData(0);
    if (!x || !y) continue;
    let [q, e] = [0, 0];
    x.forEach((v, i) => ((q += (v - (y[i] || 0)) ** 2), (e += v * v)));
    if (x.length !== y.length || dB(q / e) > -18) chyby.push(`hlas ${d.id} zní podruhé jinak (${dB(q / e).toFixed(0)} dB)`);
  }
  return { chyby, popis: `${D.length} hlasů, ${K.length} druhů, nejpodobnější ${kdo} (${min.toFixed(2)})` };
}

/** Věci kolem hráče: s dálkou slábnou, v napětí umlknou, a to jediné, co ve městě svítí, zní ve všech podobách. */
export async function okoli() {
  const chyby: string[] = [],
    { FX } = await import('../../src/audio/sfx');
  let ok: Okolo;
  for (const [k, V] of Object.entries(MAJAKY)) {
    if (!V.smy && !V.co) chyby.push(`div ${k} nemá čím znít`);
    for (const n of V.co || []) if (!FX[n]) chyby.push(`div ${k}: neznámý zvuk ${n}`);
  }
  for (const k of CO_SVITI) if (!MAJAKY[k]) chyby.push(`div ${k} mlčí`);
  await upec(['okl kino', 'okl ohen']);
  const L: number[] = [];
  for (const v of [1, 0.5]) {
    const { b } = await beh({
      dur: 6,
      pred: e => (ok = new Okolo(e)),
      krok: () => (ok.set([{ id: 'x', k: 'div_kino', v, pan: 0, tlum: v < 1 ? 0.3 : 0 }]), ok.tick())
    });
    L.push(hlasitost(b));
  }
  if (!(L[0] > L[1] + 4)) chyby.push(`zblízka není znatelně hlasitěji (${L.map(q => q.toFixed(1)).join(' / ')})`);
  const { b } = await beh({
      dur: 16,
      pred: e => (ok = new Okolo(e)),
      krok: (e, t) => {
        e.napCil = t > 4 ? 1 : 0;
        ok.set(
          t < 12
            ? [
                { id: 'x', k: 'div_kino', v: 1, pan: 0 },
                { id: 'neznamy', k: 'div_nic', v: 1, pan: 0 }
              ]
            : []
        );
        ok.tick();
      }
    }),
    x = b.getChannelData(0),
    sila = (od: number, po: number) => dB(x.subarray(od * SR, po * SR).reduce((a, v) => a + v * v, 0) / ((po - od) * SR));
  if (sila(9, 11) > sila(2, 4) - 25) chyby.push(`v napětí nezmlkne (${sila(2, 4).toFixed(0)} → ${sila(9, 11).toFixed(0)} dB)`);
  if (ok.zni) chyby.push('po odchodu zůstalo něco běžet');
  return { chyby, popis: `u věci ${L[0].toFixed(1)}, opodál ${L[1].toFixed(1)} LUFS, v napětí ${sila(9, 11).toFixed(0)} dB` };
}

/** Vlaky: každá souprava musí znít jinak, žádná nesmí řvát ani lupat a po odjezdu musí být ticho. Rozjezd, jízda, brzdění, stání. */
const SOUPRAVY: [string, Partial<VlakZ>][] = [
  ['drezína', { t: 'motorova' }],
  ['pára', { t: 'parni', vag: ['sluzba', 'nakladni'] }],
  ['dvě páry', { t: 'parni', vpredu: ['parni'], vag: ['sluzba', 'nakladni', 'jidelni'], kde: 2 }],
  ['nafta', { t: 'vlak', stroj: 2, odpr: 1, vag: ['sluzba', 'spaci', 'cisterna'], kde: 1 }],
  ['obrněnec', { t: 'obrneny', pancir: 2, opan: 2, zbrane: 2, vag: ['sluzba', 'delovy', 'kasarna'] }],
  [
    'kolos',
    { t: 'kolos', stroj: 3, odpr: 2, pancir: 3, opan: 3, zbrane: 3, kamna: 3, vpredu: ['kolos'], vzadu: ['vlak', 'parni'], vag: 'sluzba elektrarna delovy cisterna obranny jerabovy jidelni spaci'.split(' '), kde: 1 } // prettier-ignore
  ],
  ['kolos zvenku', { t: 'kolos', stroj: 3, pancir: 3, opan: 3, zbrane: 3, vpredu: ['kolos'], vag: ['elektrarna', 'delovy'], venku: true }]
];
export async function vlaky(vlny = false) {
  const chyby: string[] = [],
    L: string[] = [],
    W: Record<string, string> = {},
    rysy: number[][] = [];
  await upec(
    'valeni kotel diesel turbo motorak pumpa kolos trakce pancir brzda agregat nadrz nadobi retezy trubky'.split(' ').map(n => 'okl v_' + n)
  );
  await upec(['v_buch', 'v_sprahla', 'v_vrz', 'v_syk'].flatMap(n => Array.from({ length: FX[n].n }, (_, i) => `fx ${n} ${i}`)));
  for (const [jm, z] of SOUPRAVY) {
    let V: Vlak;
    const jizda = (t: number) => (t < 1 ? 0 : t < 8 ? (t - 1) / 7 : t < 14 ? 1 : t < 18 ? Math.max(0, 1 - (t - 14) / 3.6) : 0),
      { b } = await beh({
        dur: 24,
        pred: e => (V = new Vlak(e)),
        krok: (e, t) => {
          V.set(t < 20 ? ({ stroj: 0, odpr: 0, ...z, v: jizda(t) } as VlakZ) : null);
          V.tick();
        }
      }),
      x = b.getChannelData(0),
      sila = (od: number, po: number) => dB(x.subarray(od * SR, po * SR).reduce((a, v) => a + v * v, 0) / ((po - od) * SR)),
      l = hlasitost(b),
      p = spicka(b),
      lup = lupnuti(b).length;
    // hrubé spektrum ustálené jízdy: šestnáct půloktáv od 40 Hz
    const E = Array.from({ length: 16 }, (_, k) => {
      const c = 2 * Math.cos((2 * Math.PI * 40 * 2 ** (k / 2)) / SR);
      let s = 0;
      for (let a = 10 * SR; a + 4096 < 14 * SR; a += 7000) {
        let [p, q] = [0, 0];
        for (let i = 0; i < 4096; i++) [q, p] = [p, x[a + i] + c * p - q];
        s += p * p + q * q - c * p * q;
      }
      return dB(s);
    });
    const m = E.reduce((a, v) => a + v, 0) / E.length;
    rysy.push(E.map(v => v - m));
    L.push(`${jm} ${l.toFixed(1)}/${p.toFixed(1)}`);
    if (l < -38 || l > -17) chyby.push(`${jm}: ${l.toFixed(1)} LUFS, má být -38 až -17`);
    if (p > -1.5) chyby.push(`${jm}: špička ${p.toFixed(1)} dBFS`);
    if (lup > 2) chyby.push(`${jm}: ${lup} lupnutí`);
    if (sila(10, 14) < sila(19, 20) + 3)
      chyby.push(`${jm}: jízda ${sila(10, 14).toFixed(0)} dB není slyšet přes stání ${sila(19, 20).toFixed(0)} dB`);
    if (sila(23, 24) > -62) chyby.push(`${jm}: po odjezdu nezmlkl (${sila(23, 24).toFixed(0)} dB)`);
    if (vlny) W[jm] = btoa(Array.from(new Uint8Array(Int16Array.from(x.filter((_, i) => !(i % 2)), v => Math.max(-1, Math.min(1, v)) * 32767).buffer), c => String.fromCharCode(c)).join('')); // prettier-ignore
  }
  for (let i = 0; i < rysy.length; i++)
    for (let j = 0; j < i; j++) {
      const d = Math.sqrt(rysy[i].reduce((a, v, k) => a + (v - rysy[j][k]) ** 2, 0) / 16);
      if (d < 1.6) chyby.push(`${SOUPRAVY[i][0]} a ${SOUPRAVY[j][0]} zní skoro stejně (${d.toFixed(1)} dB)`);
    }
  return { chyby, popis: L.join(', '), ...(vlny ? { W } : {}) };
}
