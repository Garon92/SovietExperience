// Domov je vidět a slyšet: každá oprava a každý nový člověk po sobě na ulici něco nechá. Lampa u dveří, kouř, prádlo,
// lavička, děti na houpačce, stánek. Čím víc lidí, tím živější dvůr, a nikde u toho nestojí číslo.
import { strana } from '../core/strana';
import { cestyKDobru } from './oziveni';
import type { Game } from './game';
import { Unit, SPD } from './units';
import { S, City, clamp, dayN, hour, storm, temp } from '../core/state';
import { hash, rng, R } from '../core/rng';
import type { Estate, Entry, Prop } from '../world/estate';
import type { P2 } from '../world/level';
import { soused, uzPracuje, zije } from './sousede';
import { PROPS, PropDef, PropKind, propBox } from '../world/props';
import { bezSvetla, najdiMisto, pridej, svetlo, ustup, USTOUPI } from '../world/pridane';
import { dvereVagonu, kVagonu, okenVagonu, txtVagonu, vagonZije, zVagonu } from './vagon';
import { opraveny, bydli, oken } from './obyvatele';
import { domov, maDomov } from './svet';
import { klicPristavu } from './pristav';
import { vKabatu } from './podoba';
import { svitUlice, stupenU, maVec } from './mojeulice';
import { nalevaVecer, prisedni, volnoUCaje, zacni } from './cinnost';
import { hloucekTick } from './hloucek';
import { predDomy } from './provoz';
import { CAJ_Y, STROJE, StrojKind } from '../world/stroje';
import { audio } from '../audio/audio';
/** Od kolika lidí začíná který stupeň: svíčka, kouř, okna a prádlo, dvůr s dětmi, sídliště, malé město. */
export const STUPNE = [0, 1, 10, 30, 90, 240];
export const stupen = (c: City) => STUPNE.filter(n => (c.lidi || 0) >= n).length - 1;
/** Od kolika lidí je na dvoře vidět, že se něco chystá. */
const CHYSTA = 190;
const chysta = (c: City) => (c.lidi || 0) >= CHYSTA && stupen(c) < 5;
/** Jak daleko je další proměna ulice, jen slovem: číslo by z toho udělalo úkol. */
export const promena = (c: City): string => {
  const s = stupen(c);
  if (!c.lidi || s >= STUPNE.length - 1) return '';
  const k = (c.lidi - STUPNE[s]) / (STUPNE[s + 1] - STUPNE[s]);
  return k > 0.75 ? 'Na ulici se něco chystá.' : k > 0.4 ? 'Ulice se zase brzy promění.' : 'S každým dalším člověkem je ulice živější.';
};
/** Co na kterém stupni kolem domu přibude: [věc, jak daleko od dveří, rozsvícená?]. Pořadí se nesmí měnit, jen přidávat. */
const VECI: [string, number, 1?][][] = [
  [],
  [
    ['drevnik', 9],
    ['lavicka', 5]
  ],
  [
    ['snura', 9],
    ['klepac', 10],
    ['kolo', 5],
    ['snehulak', 8],
    ['snura', 14],
    ['lampa_ulice', 8, 1]
  ],
  [
    ['houpacka', 13],
    ['piskoviste', 15],
    ['kocarek_venku', 5],
    ['stanek', 17, 1],
    ['lavicka', 12],
    ['lampa_ulice', 16, 1],
    ['hracky_venku', 14],
    ['sanky', 9],
    ['stul_pingpong', 18],
    ['snura', 18]
  ],
  [
    ['kiosek', 20, 1],
    ['lampa_ulice', 24, 1],
    ['kolotoc', 19],
    ['sachy', 15],
    ['altan', 22],
    ['kocarek_venku', 7],
    ['lavicka', 20],
    ['lampa_ulice', 28, 1],
    ['zelnik', 24],
    ['snehulak', 18]
  ],
  [
    ['kvas', 22],
    ['jeviste', 28, 1],
    ['girlanda', 24, 1],
    ['lampa_ulice', 32, 1],
    ['stanek', 24, 1],
    ['letni_kino', 34, 1]
  ]
];
/** Co patří jen k zimě nebo jen k teplu. */
const ZIMNI = new Set(['snehulak', 'sanky']),
  LETNI = new Set(['kolo', 'hracky_venku']);
const mrzne = () => temp() < 1;
/** Kde je znát, že se tu žije: doma, a pak v každé osadě, kde někdo bydlí. */
const jeZivo = (c: City) => c.id === domov() || (maDomov(c) && !!c.lidi);
/** Podle čeho se pozná, že by ulice měla vypadat jinak než teď. */
export const klicOkoli = (c: City): string =>
  !S || !jeZivo(c)
    ? ''
    : [
        stupen(c),
        Object.entries(c.houses)
          .filter(h => h[1].el || h[1].top)
          .map(([k, h]) => k + (h.el ? 'e' : '') + (h.top ? 't' : ''))
          .join(),
        klicPristavu(c),
        c.vag || 0,
        c.vagon ? 'v' + (vagonZije(c) ? c.vagon.n : '-') : '',
        ...(chysta(c) ? ['ch'] : [])
      ].join('|');
const vchodDomu = (c: City, E: Estate) => E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec);
/** Směr od domu ven. */
const ven = (E: Estate, e: Entry) => {
  const B = E.blds[e.b];
  return Math.atan2(e.out[1] + 0.5 - (B.z + (B.dir ? B.L : B.D) / 2), e.out[0] + 0.5 - (B.x + (B.dir ? B.D : B.L) / 2));
};
/** Lampa nebo komín stojí u zdi hned vedle schodu, na té straně, kde je volno. */
function uDveri(E: Estate, e: Entry, k: string, L: number[], on = false): number {
  const ns = e.side === 'N',
    ry = ns ? (E.blds[e.b].z < e.out[1] ? 0 : Math.PI) : E.blds[e.b].x < e.out[0] ? Math.PI / 2 : -Math.PI / 2;
  for (const d of L) {
    const x = e.out[0] + (ns ? d : 0),
      z = e.out[1] + (ns ? 0 : d);
    if (!E.lvl.free(x, z) || E.entries.some(q => q.out[0] === x && q.out[1] === z)) continue;
    return pridej(E, k, x + 0.5, z + 0.5, ry, { on });
  }
  return -1;
}
/** Postaví kolem domova všechno, co tam za tu dobu přibylo. Volá se, když už město stojí. */
export function oblecDomov(c: City, E: Estate) {
  E.okoli = klicOkoli(c);
  if (S) cestyKDobru(c, E, cesticka);
  if (!S || !jeZivo(c)) return;
  const en = vchodDomu(c, E);
  if (!en) return;
  const st = stupen(c),
    [ox, oz] = en.out,
    smer = ven(E, en),
    /** kudy vede vlečka: na koleje se nic nestaví */ trat: number[] = [],
    stroje = (x: number, z: number) =>
      !!c.yard?.m.some(m => Math.abs(m.x - x) < 5 && Math.abs(m.z - z) < 5) ||
      !!c.yard?.b.some(b => Math.abs(b.x - x) < 2.5 && Math.abs(b.z - z) < 2.5) ||
      (trat.length > 0 && x > trat[0] - 2 && x < trat[2] + 2 && z > trat[1] - 2 && z < trat[3] + 2),
    K = (c.okoli ||= {}),
    // kde stálo něco, co už je pryč, tam je volno, i když to z města zmizí až za chvíli
    pryc = new Set(
      Object.keys(c.gone || {}).flatMap(g => {
        const p = /^p\d+$/.test(g) && +g.slice(1) < (E.stale ?? Infinity) ? E.props[+g.slice(1)] : undefined;
        if (!p) return [];
        const q = propBox(p);
        return Array.from({ length: q.w * q.h }, (_, i) => E.lvl.i(q.x + (i % q.w), q.z + Math.floor(i / q.w)));
      })
    ),
    /** Dá se tam ta věc postavit, aniž by v něčem stála nebo zavřela dveře? */
    volno = (k: string, [x, z, ry]: number[]) => {
      const D = PROPS[k as PropKind] as PropDef,
        q = propBox({ k: k as PropKind, x, z, ry } as Prop);
      if (!D.solid && !D.kraje) return true;
      for (let b = q.z; b < q.z + q.h; b++)
        for (let a = q.x; a < q.x + q.w; a++) {
          if (!E.lvl.in(a, b) || (E.lvl.solid[E.lvl.i(a, b)] && !pryc.has(E.lvl.i(a, b)))) return false;
          if (E.entries.some(e => Math.abs(e.out[0] - a) < 1.5 && Math.abs(e.out[1] - b) < 1.5)) return false;
        }
      return true;
    },
    misto = (klic: string, k: string, x: number, z: number, max: number): [number, number, number] | null => {
      const D = PROPS[k as PropKind],
        u = (a: number, b: number) => Math.hypot(a - ox, b - oz) < 3.2 + Math.max(D.w, D.d) / 2 || stroje(a, b),
        o = K[klic];
      // co hráč rozebral, to se nevrátí; co přenesl, stojí přesně tam
      if (o === 0) return null;
      if (o?.length === 3) {
        if (volno(k, o)) return o;
        // mezitím tam vyrostlo něco jiného: postaví se co nejblíž, stejně natočená
        const q = najdiMisto(E, k, o[0], o[1], { max: 16, ry: o[2], vyhni: (a, b) => stroje(a, b) });
        return q ? (K[klic] = [q[0], q[1], o[2]]) : null;
      }
      // co už jednou stálo, zůstane na svém
      const p = (o && najdiMisto(E, k, o[0], o[1], { max: 1, vyhni: u })) || najdiMisto(E, k, x, z, { max, vyhni: u });
      if (p) K[klic] = p;
      return p && [p[0], p[1], 0];
    },
    dej = (klic: string, k: string, p: [number, number, number] | null, on: boolean) => {
      if (p) E.props[pridej(E, k, p[0], p[1], p[2], { on, schr: klic })].okl = klic;
    };
  // Vagon s prvními sousedy stojí dřív než všechno ostatní, ať pěšiny vedou k jeho schůdkům, a ne skrz něj.
  // Přijel po staré vlečce: z jedné strany je zarážka, na druhé koleje mizí v trávě. Prázdný tu zůstane, dokud ho hráč nerozebere.
  if (c.vagon && K.vagon !== 0) {
    if (!K.vagon) {
      const a = [ox + Math.cos(smer) * 15, oz + Math.sin(smer) * 15],
        /** celý obdélník, ne jen střed: na dlouhý vůz by se stroj vešel ke kraji */ u = (dl: number, ry: number) => (x: number, z: number) =>
          Math.hypot(x - ox, z - oz) < 8 || naStroji(c, ry ? [x - 1.5, z - dl / 2, x + 1.5, z + dl / 2] : [x - dl / 2, z - 1.5, x + dl / 2, z + 1.5]),
        // napřed tam, kam se vejde i kus koleje a zarážka, pak aspoň vůz sám
        L = [30, 16].reduce<[number, number, number][]>(
          (L, d) =>
            L.length
              ? L
              : [0, Math.PI / 2].flatMap(ry => {
                  const p = najdiMisto(E, 'vagon_osobni', a[0], a[1], {
                      max: d > 16 ? 34 : 60,
                      ry,
                      vyhni: u(d, ry),
                      ustoupi: USTOUPI,
                      rozmer: [d, 3]
                    }),
                    o = d > 16 ? 5 : 0;
                  return p ? [[p[0] - (ry ? 0 : o), p[1] - (ry ? o : 0), ry] as [number, number, number]] : [];
                }),
          []
        );
      L.sort((p, q) => Math.hypot(p[0] - ox, p[1] - oz) - Math.hypot(q[0] - ox, q[1] - oz));
      if (L[0]) K.vagon = K.koleje = L[0];
    }
    const p = K.vagon as [number, number, number] | undefined;
    if (p) {
      ustup(E, 'vagon_osobni', p[0], p[1], p[2]);
      const v = E.props[pridej(E, 'vagon_osobni', p[0], p[1], p[2], { on: okenVagonu(c) > 0, sta: vagonZije(c), txt: txtVagonu(c) })];
      v.okl = 'vagon';
      trat.push(...vlecka(c, E, p));
      // pěšina vede ke schůdkům, ke kterým je to od domu nejblíž
      const D = dvereVagonu(v)
        .filter(q => E.lvl.in(...q) && E.lvl.free(...q))
        .sort((a, b) => Math.hypot(a[0] - ox, a[1] - oz) - Math.hypot(b[0] - ox, b[1] - oz))[0];
      if (D) cesticka(E, en.out, D);
    }
  } else if (c.vagon) {
    // vůz je rozebraný, koleje pod ním zůstaly
    const p = K.koleje as [number, number, number] | undefined;
    if (p) trat.push(...vlecka(c, E, p, true));
  }
  // cestičky vyšlapané mezi domy, kde se bydlí
  const V = E.entries.filter(e => {
    const h = c.houses[e.b + '/' + e.sec];
    return !!(h?.el || h?.top);
  });
  for (const e of V) {
    const h = c.houses[e.b + '/' + e.sec];
    if (h.el) uDveri(E, e, 'lampa_vchod', [2, -2, 3, -3], true);
    // komíny má jen starý dům; paneláku je přidělají ti, kdo v něm spravili topení
    if (h.top && /^(p5|p9|vez)$/.test(E.blds[e.b].kind)) {
      const i = uDveri(E, e, 'roura', [-3, 3, -4, 4, -5, 5]);
      if (i >= 0) E.props[i].kour = [e.b, e.sec];
    }
    if (e !== en && c.lidi) cesticka(E, en.out, e.out);
  }
  if (c.lidi) {
    const T = E.spots.find(s => s.t === 'trh') || E.spots.find(s => s.t === 'barel');
    if (T) cesticka(E, en.out, [T.x, T.z]);
    // tudy přicházejí noví lidé a tudy se chodí ven z města
    if (E.start) cesticka(E, en.out, [Math.round(E.start[0]), Math.round(E.start[1])]);
  }
  // kdo se přistěhoval a ještě na něj nezbyl byt, bydlí v maringotce kousek od domu
  for (let i = 0; i < Math.min(c.vag || 0, 7); i++) {
    const a = smer + [0.95, -0.95, 0.35, -0.35, 1.5, -1.5, 0][i],
      p = misto('marin' + i, 'maringotka', ox + Math.cos(a) * (15 + (i % 3) * 5), oz + Math.sin(a) * (15 + (i % 3) * 5), 26);
    dej('marin' + i, 'maringotka', p, true);
  }
  const topi = V.find(e => c.houses[e.b + '/' + e.sec].top);
  if (topi) {
    const a = ven(E, topi) + 0.9,
      p = misto('uhli', 'uhli_dvur', topi.out[0] + Math.cos(a) * 6, topi.out[1] + Math.sin(a) * 6, 12);
    dej('uhli', 'uhli_dvur', p, false);
  }
  for (let s = 1; s <= st; s++)
    VECI[s].forEach(([k, q, on], i) => {
      if (ZIMNI.has(k) ? !mrzne() : LETNI.has(k) && mrzne()) return;
      const r = rng(hash(c.seed + '/okoli/' + s + '/' + i)),
        u = r.f(-1.45, 1.45),
        kolem = (e: Entry, max: number) => {
          const a = (e === en ? smer : ven(E, e)) + u;
          return misto(s + ':' + i, k, e.out[0] + Math.cos(a) * q, e.out[1] + Math.sin(a) * q, max);
        },
        // velký dvůr se rozlévá i k dalším domům, ale to největší musí být vidět od vlastních dveří
        e = s > 2 && s < 5 && V.length > 1 ? V[(i + s) % V.length] : en,
        p = kolem(e, 16) || (s > 4 && V.length > 1 ? kolem(V[(i + s) % V.length], 16) : null);
      dej(s + ':' + i, k, p, !!on);
    });
  // než dvůr dostane to největší, je vidět, že na něm někdo staví
  if (chysta(c))
    [
      ['leseni', 28, 0.5],
      ['tabule_dum', 24, 0.35],
      ['paleta', 26, 0.7]
    ].forEach(([k, q, a], i) => {
      const b = smer + (a as number);
      if (PROPS[k as PropKind])
        dej(
          'ch' + i,
          k as string,
          misto('ch' + i, k as string, ox + Math.cos(b) * (q as number), oz + Math.sin(b) * (q as number), 16),
          k === 'tabule_dum'
        );
    });
}
/** Jednou za hru: první večer, kdy je dvůr plný. Lidé vyjdou ven, světla se rozsvítí a hraje se. */
function prvniVecer(G: Game): boolean {
  const c = G.c,
    S1 = (c.stopy ||= {}),
    en = vchodDomu(c, G.city),
    h = hour();
  if (S1.vecer || stupen(c) < 5 || !en || G.floor || G.rd || G.scena || G.mode !== 'volno' || h < 18 || h > 22.5 || storm() > 0.45) return false;
  if (G.ui.st.on || G.ui.zar.on || Math.hypot(en.out[0] - G.me.px, en.out[1] - G.me.pz) > 26) return false;
  S1.vecer = dayN();
  G.ui.banner('Tolik oken', 'Venku se rozsvítilo a všichni vyšli před dům');
  const r = rng(hash(c.seed + '/vecer')),
    L = G.city.lvl;
  for (let i = 0; i < 14; i++) {
    for (let t = 0; t < 12; t++) {
      const x = en.out[0] + r.int(-9, 9),
        z = en.out[1] + r.int(-9, 9);
      if (Math.hypot(x - en.out[0], z - en.out[1]) < 3 || !L.free(x, z) || G.occu(x, z) || FIG.some(f => f.u.x === x && f.u.z === z)) continue;
      const dite = i % 4 === 3;
      uzPracuje(G, postav(G, `v${i}`, [x, z], dite, dite ? 'dite' : 'soused'), dite, [...FIG.map(f => f.u), ...G.street], r);
      break;
    }
  }
  audio.sfx('light_on', { vol: 0.8 });
  setTimeout(() => audio.sfx('harmonika', { vol: 0.42 }), 900);
  setTimeout(() => audio.sfx('deti', { vol: 0.3 }), 2600);
  setTimeout(() => audio.sfx('potlesk', { vol: 0.4 }), 7000);
  hlasT = 14;
  G.save();
  return true;
}
/** Vyšlapaná pěšina ve sněhu i v trávě, trochu křivá. */
function cesticka(E: Estate, a: P2, b: P2) {
  const p = E.lvl.path(a, b, { near: true, max: 40000 });
  if (!p || p.length < 4) return;
  const L: [number, number][] = [[a[0] + 0.5, a[1] + 0.5]];
  p.forEach((q, i) => (i % 3 === 2 || i === p.length - 1) && L.push([q[0] + 0.5 + Math.sin(i * 1.7) * 0.35, q[1] + 0.5 + Math.cos(i * 1.3) * 0.35]));
  E.splat.line(L, 0.8, 1, 175);
  (E.cesty ||= []).push(L);
}
/** Stojí v tom obdélníku něco z hráčova dvora? */
const naStroji = (c: City, [x0, z0, x1, z1]: number[]) =>
  !!c.yard?.b.some(b => b.x + 1 > x0 && b.x < x1 && b.z + 1 > z0 && b.z < z1) ||
  !!c.yard?.m.some(m => {
    const d = STROJE[m.k as StrojKind],
      [w, h] = !d ? [2, 2] : m.r % 2 ? [d.d, d.w] : [d.w, d.d];
    return m.x + w + 0.5 > x0 && m.x - 0.5 < x1 && m.z + h + 0.5 > z0 && m.z - 0.5 < z1;
  });
/** Zarostlá vlečka kolem vagonu, od jeho konců ven. Vrátí obdélník, který zabírá. */
function vlecka(c: City, E: Estate, [x, z, ry]: [number, number, number], bezVozu = false): number[] {
  const sv = Math.abs(Math.round(Math.sin(ry))) === 1,
    bod = (d: number): P2 => (sv ? [x, z + d] : [x + d, z]),
    // model kouká po +X: tady se otočí tak, aby +X mířilo od vagonu ven
    smerem = (s: number) => (sv ? (s > 0 ? -Math.PI / 2 : Math.PI / 2) : s > 0 ? 0 : Math.PI),
    obrys = ([a, b]: P2, dl: number) => (sv ? [a - 1.5, b - dl / 2, a + 1.5, b + dl / 2] : [a - dl / 2, b - 1.5, a + dl / 2, b + 1.5]),
    kryje = (q: number[], r: number[]) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1],
    lehke = new Set(
      E.props
        .filter(p => !p.off && USTOUPI.test(p.k))
        .flatMap(p => {
          const b = propBox(p);
          return Array.from({ length: Math.ceil(b.w) * Math.ceil(b.h) }, (_, i) =>
            E.lvl.i(Math.floor(b.x) + (i % Math.ceil(b.w)), Math.floor(b.z) + Math.floor(i / Math.ceil(b.w)))
          );
        })
    ),
    volno = (q: number[]) => {
      for (let j = Math.floor(q[1]); j < q[3]; j++)
        for (let i = Math.floor(q[0]); i < q[2]; i++) if (!E.lvl.in(i, j) || (E.lvl.solid[E.lvl.i(i, j)] && !lehke.has(E.lvl.i(i, j)))) return false;
      return (
        !(E.voda || []).some(r => kryje(r, q)) &&
        !(E.koleje || []).some(r => kryje([r[0] - 1.5, r[1] - 1.5, r[2] + 1.5, r[3] + 1.5], q)) &&
        !E.entries.some(e => kryje([e.out[0] - 1, e.out[1] - 1, e.out[0] + 2, e.out[1] + 2], q)) &&
        !naStroji(c, q) &&
        !E.heaps.some(h => kryje([h.x - 1, h.z - 1, h.x + 4, h.z + 4], q)) &&
        !E.spots.some(h => kryje([h.x - 1, h.z - 1, h.x + 2, h.z + 2], q))
      );
    },
    kam = (s: number) => {
      let n = 0;
      while (n < 9 && volno(obrys(bod(s * (10 + n * 4)), 4))) n++;
      return n;
    },
    a = kam(1),
    b = kam(-1),
    s = a >= b ? 1 : -1,
    n = Math.max(a, b),
    T = obrys([x, z], 16),
    dej = (k: string, d: number, r: number, txt?: string) => {
      const [u, w] = bod(d);
      ustup(E, k, u, w, r);
      pridej(E, k, u, w, r, { sta: true, txt });
      const q = obrys([u, w], k === 'vlecka' ? 4 : 2);
      T.splice(0, 4, Math.min(T[0], q[0]), Math.min(T[1], q[1]), Math.max(T[2], q[2]), Math.max(T[3], q[3]));
    };
  if (volno(obrys(bod(-s * 9), 2))) dej('zarazedlo', -s * 9, smerem(s));
  // bez vozu leží kolej i tam, kde stál
  if (bezVozu) for (let i = 0; i < 4; i++) dej('vlecka', -6 + i * 4, smerem(1), '0/9');
  for (let i = 0; i < n; i++) {
    const d = s * (10 + i * 4),
      q = obrys(bod(d), 4);
    dej('vlecka', d, smerem(s), `${i}/${n}${E.roads.some(r => kryje(r, q)) ? 's' : ''}`);
  }
  return T;
}
let oknoT = 0;
/** Okna vagonu se rozsvěcují a zhasínají po jednom. Poprvé ve chvíli, kdy k němu hráč přijde. */
function oknaVagonu(G: Game, dt: number) {
  const v = G.c.vagon;
  if (!v || G.floor || (oknoT -= dt) > 0) return;
  oknoT = 0.75;
  const p = G.city.props.find(q => q.okl === 'vagon' && !q.off),
    ted = p && /^byd(\d+)/.exec(p.txt || '');
  if (!p || !ted) return;
  const d = Math.hypot(p.x - G.me.px, p.z - G.me.pz);
  if (!v.vid && v.n && d < 20 && G.mode === 'volno' && !G.scena) {
    v.vid = 1;
    G.ui.banner('Vagon na vlečce', 'Svítí v něm tolik oken, kolik lidí v něm spí');
  }
  const n = okenVagonu(G.c),
    m = +ted[1];
  if (n === m) return;
  // zdálky se nečeká, zblízka jde jedno okno po druhém
  const k = d > 50 ? n : m + Math.sign(n - m);
  if (p.on) bezSvetla(G.city, p);
  p.txt = txtVagonu(G.c, k);
  p.on = k > 0;
  if (p.on) svetlo(G.city, p);
  G.view?.rechunk?.(p);
  if (!m !== !k) G.outLamps();
  if (!SPD.sim && d < 40) audio.sfx('light_on', { vol: clamp(0.5 - d * 0.012, 0.05, 0.45), rate: 0.94 + 0.04 * k });
}
/** Oprava je znát hned: cvakne to, na schodech se rozsvítí a v komíně chytne tah. */
export function stopaOpravy(G: Game, b: number, s: number, co: 'el' | 'top') {
  const slo = zVagonu(G.c, b + '/' + s);
  G.lit();
  if (SPD.sim) return;
  const F = G.floor;
  if (co === 'el') {
    audio.sfx('pojistky');
    setTimeout(() => audio.sfx('light_on'), 260);
    if (F && F.b.id === b && F.sec === s) G.rebuild();
  } else {
    // na chodbu přibyde, co si noví nájemníci přinesli
    if (slo && F && F.b.id === b && F.sec === s && F.f === 0) G.rebuild();
    audio.sfx('steam', { vol: 0.7 });
    setTimeout(() => audio.sfx('ohen', { vol: 0.6 }), 420);
  }
  const h = G.c.houses[b + '/' + s];
  G.ui.banner(co === 'el' ? 'Svítí se' : 'Topí se', opraveny(h) ? 'Dá se tu bydlet' : co === 'el' ? 'Teď ještě topení' : 'Teď ještě proud');
  if (!slo) return;
  const v = G.c.vagon!;
  setTimeout(() => {
    audio.sfx('klepani', { vol: 0.5 });
    G.ui.banner(
      v.slib ? 'Slíbená střecha' : 'Z vagonu do bytů',
      v.n
        ? `Už tam nesou kufry (${slo}). Ve vagonu ještě ${v.n === 1 ? 'spí jeden' : v.n < 5 ? `spí ${v.n}` : `jich spí ${v.n}`}`
        : 'Lidé z vlaku už nesou kufry dovnitř'
    );
  }, 3200);
}
// ——— lidé, kteří na dvoře jen jsou ———
interface Fig {
  u: Unit;
  /** co dělá: nese kufr domů, hraje si, nebo sedí u čaje */ co: 'kufr' | 'dite' | 'soused' | 'host' | 'ceka';
  t: number;
  /** u kterých dveří čeká, kam se kouká a místo, na které teprve jde */ kde?: { id: string; p: P2; ry: number; dv: P2 };
}
let FIG: Fig[] = [];
/** Ulice se vyměnila nebo se začalo střílet: všichni jsou doma. */
export function rozpustOkoli() {
  for (const f of FIG) f.u.dispose();
  FIG = [];
}
const postav = (G: Game, id: string, p: P2, dite: boolean, co: Fig['co'], bal = false, y = 0): Unit => {
  const l = vKabatu(soused(G.c, id, dite), hash(id)),
    // kdo přichází, má na zádech všechno, co unesl
    u = new Unit('ok:' + id, bal ? { ...l, pack: 'krosna', nese: hash(id) % 3 ? 'kufr' : undefined } : l, p[0], p[1], y, 'npc');
  u.spd = dite ? 2.2 : 1.35;
  G.e.scene.add(u.a.root);
  FIG.push({ u, co, t: R.f(0.5, 3) });
  return u;
};
/** Kolik lidí je zrovna na dvoře: ve dne víc než v noci, za vánice nikdo. */
function kolikVenku(c: City): [number, number] {
  const s = stupen(c),
    h = hour(),
    den = h > 7 && h < 20,
    k = storm() > 0.45 ? 0 : den ? 1 : h < 22 && h > 6 ? 0.6 : 0.15;
  // v hezké ulici se posedí a večer pod lampami není kam spěchat
  const u = stupenU(c),
    vic = den ? u * 0.6 : h < 22 && h > 6 ? u : 0,
    hriste = ['slon', 'raketa', 'houpacka', 'piskoviste', 'kolotoc', 'kluziste'].filter(q => maVec(c, q)).length;
  return [Math.round([0, 1, 2, 4, 7, 9][s] * k + (k ? vic : 0)), den && k && c.lidi ? [0, 0, 1, 3, 5, 6][s] + Math.min(3, hriste) : 0];
}
/** Naplní dvůr. Volá se pokaždé, když se skládá ulice. */
export function zivyDvur(G: Game) {
  rozpustOkoli();
  const c = G.c;
  if (SPD.sim || G.floor || !jeZivo(c) || !c.lidi || G.rd || G.mode === 'boj') return;
  const en = vchodDomu(c, G.city);
  if (!en) return;
  const [ox, oz] = en.out,
    L = G.city.lvl,
    r = rng(hash(c.seed + '/dvur/' + dayN() + (hour() > 14 ? 'o' : 'd'))),
    [dosp, deti] = kolikVenku(c),
    pole = (q: number): P2 | null => {
      for (let t = 0; t < 40; t++) {
        const x = ox + r.int(-q, q),
          z = oz + r.int(-q, q);
        if (Math.hypot(x - ox, z - oz) > 3 && L.free(x, z) && !G.occu(x, z) && !FIG.some(f => f.u.x === x && f.u.z === z)) return [x, z];
      }
      return null;
    };
  for (let i = 0; i < dosp; i++) {
    const p = pole(12);
    if (p) uzPracuje(G, postav(G, `s${dayN()}:${i}`, p, false, 'soused'), false, [...FIG.map(f => f.u), ...G.street], r);
  }
  for (let i = 0; i < deti; i++) {
    const p = pole(14);
    if (p) uzPracuje(G, postav(G, `d${dayN()}:${i}`, p, true, 'dite'), true, [...FIG.map(f => f.u), ...G.street], r);
  }
  cekajici(G, true);
  // večer je u samovaru plno
  volnoUCaje(G)
    .slice(0, Math.ceil(c.lidi / 2))
    .forEach((q, i) => prisedni(postav(G, `c${dayN()}:${i}`, [Math.floor(q[0]), Math.floor(q[1])], i === 4, 'host', false, CAJ_Y), q));
  // kdo dnes přišel, ten teprve jde od silnice s tím, co unesl
  const S1 = (c.stopy ||= {});
  zVlakuDomu(G);
  if (S1.prisli === dayN() && S1.videl !== dayN() && hour() > 6 && hour() < 21) {
    S1.videl = dayN();
    const od = zdaleka(G, en.out, 15);
    if (od) {
      const n = clamp(c.lidi > 60 ? 5 : c.lidi > 12 ? 4 : c.lidi, 1, 5);
      for (let i = 0; i < n; i++) {
        const p = L.path([od[0] + (i % 2), od[1] + Math.floor(i / 2)], en.out, { near: true, max: 40000 });
        if (!p) continue;
        const u = postav(G, `k${dayN()}:${i}`, [od[0] + (i % 2), od[1] + Math.floor(i / 2)], i === 2, 'kufr', i !== 2);
        u.spd = 1.5 - i * 0.08;
        setTimeout(() => FIG.some(f => f.u === u) && u.goto(p.slice()), 300 + i * 900);
      }
    }
  }
}
/** Den stěhování: od vagonu ke dveřím jdou jeden za druhým, s kufry, a kluk poslední. */
function zVlakuDomu(G: Game) {
  const v = G.c.vagon,
    S1 = (G.c.stopy ||= {}),
    w = v?.den === dayN() && v.slo && S1.vlakem !== dayN() && G.city.props.find(p => p.okl === 'vagon' && !p.off),
    en = w && G.city.entries.find(e => e.b + '/' + e.sec === v!.dum);
  if (!w || !en) return;
  S1.vlakem = dayN();
  const L = G.city.lvl,
    P = kVagonu(G.city, w);
  P.sort((p, q) => Math.hypot(p[0] - en.out[0], p[1] - en.out[1]) - Math.hypot(q[0] - en.out[0], q[1] - en.out[1]));
  for (let i = 0; i < Math.min(v!.slo!, 6); i++) {
    const od = P[i * 2] || P[i],
      c = od && L.path(od, en.out, { near: true, max: 40000 });
    if (!c?.length) continue;
    const dite = !!v!.kluk && !v!.n && i === v!.slo! - 1,
      u = postav(G, `vl${dayN()}:${i}`, od, dite, 'kufr', !dite);
    FIG[FIG.length - 1].kde = { id: 'vl' + i, p: od, ry: 0, dv: en.out };
    u.spd = 1.45 - i * 0.07;
    setTimeout(() => FIG.some(f => f.u === u) && u.goto(c.slice()), 600 + i * 1300);
  }
}
let cekaT = 0;
/** Fronta na chleba, děti před školou a lidé před kinem: kdo má čekat, přijde, a když se otevře, vejde dovnitř. */
function cekajici(G: Game, hned = false) {
  const N = predDomy(G),
    en = vchodDomu(G.c, G.city);
  for (const f of FIG)
    if (f.co === 'ceka' && f.kde && !N.some(q => q.id === f.kde!.id)) {
      f.co = 'kufr';
      f.t = R.f(0, 5);
    }
  for (const q of N) {
    if (FIG.some(f => f.kde?.id === q.id) || FIG.length > 34) continue;
    const zblizka = !hned && en && Math.hypot(q.p[0] - G.me.x, q.p[1] - G.me.z) < 26,
      c = zblizka ? G.city.lvl.path(en!.out, q.p, { near: true, max: 20000 }) : null,
      u = postav(G, q.id, c?.length ? en!.out : q.p, q.dite, 'ceka');
    FIG[FIG.length - 1].kde = q;
    if (c?.length) u.goto(c);
    else zacni(u, 'idle', q.ry);
  }
}
/** Kde se hráč objeví, když se vrátí z cesty: kus od svých dveří, čelem k nim. */
export function predDomem(G: Game): { p: P2; ry: number } | null {
  const en = vchodDomu(G.c, G.city),
    p = en && zdaleka(G, en.out, 9);
  return p && { p, ry: Math.atan2(en!.out[0] - p[0], en!.out[1] - p[1]) };
}
/** Místo kus od dveří, odkud se dá dojít: tam se objeví nově příchozí i ten, kdo se vrací. */
function zdaleka(G: Game, k: P2, od: number): P2 | null {
  const L = G.city.lvl,
    e = G.city.start || [Math.round(G.city.w / 2), Math.round(G.city.h / 2)],
    a = Math.atan2(e[1] - k[1], e[0] - k[0]);
  for (let t = 0; t < 30; t++) {
    const q = od + (t % 6),
      b = a + (t % 2 ? 1 : -1) * t * 0.1,
      x = Math.round(k[0] + Math.cos(b) * q),
      z = Math.round(k[1] + Math.sin(b) * q);
    if (L.free(x, z) && L.free(x + 1, z) && L.free(x, z + 1) && L.path([x, z], k, { near: true, max: 20000 })) return [x, z];
  }
  return null;
}
// ——— návrat ———
/** Kamera na chvíli patří domovu: odkud vyjela, kdy, a co drží. */
let nav: { s: { x: number; z: number; y: number; ppm: number }; x: number; z: number; y: number; t: number } | null = null;
const NAV = { stoji: 1.7, jede: 1.9 };
/** Návrat po tmě: napřed je z dálky vidět, že doma svítí, a teprve pak se kamera vrátí k hráči. Kdo vykročí, nečeká na nic.
 *  Vrátí, jestli k tomu došlo. */
export function navrat(G: Game): boolean {
  const c = G.c,
    en = vchodDomu(c, G.city);
  if (SPD.sim || !en || G.floor || G.scena || c.id !== domov() || G.night() < 0.35 || oken(c) < 2) return false;
  const B = G.city.blds[en.b],
    x = (B.x + (B.dir ? B.D : B.L) / 2 + en.out[0]) / 2,
    z = (B.z + (B.dir ? B.L : B.D) / 2 + en.out[1]) / 2,
    y = Math.min(8, (B.top?.[en.sec] ?? B.floors) * 1.2);
  // vlastní okna pozná každý i přes mlhu
  G.view.reveal(en.out[0], en.out[1], 18);
  nav = { s: { x, z, y, ppm: G.basePpm() * 0.82 }, x, z, y, t: 0 };
  G.scena = nav.s;
  document.body.classList.add('scena');
  G.e.snap(x, y, z);
  hlasT = 0.9;
  return true;
}
function navratTick(G: Game, dt: number) {
  if (!nav) return;
  nav.t += dt;
  const k = clamp((nav.t - NAV.stoji) / NAV.jede),
    u = k * k * (3 - 2 * k);
  if (k >= 1 || G.scena !== nav.s || G.me.path.length || G.mode !== 'volno' || G.floor) {
    if (G.scena === nav.s) {
      G.scena = null;
      document.body.classList.remove('scena');
    }
    nav = null;
    return;
  }
  nav.s.x = nav.x + (G.me.px - nav.x) * u;
  nav.s.z = nav.z + (G.me.pz - nav.z) * u;
  nav.s.y = nav.y + (0.9 - nav.y) * u;
}
let hlasT = 6,
  /** za jak dlouho se zase podívat, jestli se má dvůr naplnit */ dvurT = 0;
/** Chůze lidí na dvoře a zvuky domu. Volá se každý snímek. */
export function okoliTick(G: Game, dt: number) {
  navratTick(G, dt);
  svitUlice(G as any, dt);
  oknaVagonu(G, dt);
  hloucekTick(G as any, dt);
  if (FIG.length && (G.floor || G.rd || G.mode === 'boj')) rozpustOkoli();
  // po rvačce se lidé na dvůr vrátí, až se hráč nedívá
  if (!FIG.length && !G.floor && G.mode === 'volno' && (dvurT -= dt) < 0) {
    dvurT = 4;
    const en = vchodDomu(G.c, G.city);
    if (en && Math.hypot(en.out[0] - G.me.x, en.out[1] - G.me.z) > 60) zivyDvur(G);
  }
  if (FIG.length && (cekaT -= dt) < 0) {
    cekaT = 4;
    if (jeZivo(G.c) && G.c.pristav?.length) cekajici(G);
  }
  const jini = FIG.length ? [...FIG.map(f => f.u), ...G.units] : [];
  for (const f of [...FIG]) {
    const u = f.u;
    u.vis = Math.hypot(u.px - G.me.px, u.pz - G.me.pz) < 46;
    u.tick(dt);
    if (f.co === 'host') {
      if (u.path.length || (f.t -= dt) > 0) continue;
      f.t = R.f(2, 9);
      if (nalevaVecer(G)) continue;
      // dopito: zvedne se a jde domů
      const en = vchodDomu(G.c, G.city),
        p = en && G.city.lvl.path([u.x, u.z], en.out, { near: true, max: 20000 });
      u.y = 0;
      u.cin = undefined;
      f.co = 'kufr';
      if (p?.length) u.goto(p);
      else {
        u.dispose();
        FIG = FIG.filter(x => x !== f);
      }
      continue;
    }
    if (f.co === 'ceka') {
      if (!u.path.length && !u.cin) zacni(u, 'idle', f.kde!.ry);
      continue;
    }
    if (f.co !== 'kufr') {
      // sousedi a děti si žijí po svém
      zije(G, u, f.co === 'dite', jini, dt);
      continue;
    }
    if (u.path.length || (f.t -= dt) > 0) continue;
    const domu = vchodDomu(G.c, G.city)?.out,
      cil = f.kde?.dv || domu;
    // kdo čekal, ten teď vejde
    if (f.kde && cil && !u.moving && Math.hypot(u.x - cil[0], u.z - cil[1]) >= 2.5) {
      const p = G.city.lvl.path([u.x, u.z], cil, { near: true, max: 20000 });
      u.cin = undefined;
      f.t = 1;
      if (p?.length) u.goto(p);
      else f.kde.dv = [u.x, u.z];
      continue;
    }
    if (cil && Math.hypot(u.x - cil[0], u.z - cil[1]) < 2.5) {
      audio.sfx('door', { vol: 0.3 });
      u.dispose();
      FIG = FIG.filter(x => x !== f);
    } else f.t = 2;
  }
  if (SPD.sim || (hlasT -= dt) > 0) return;
  hlasT = R.f(5, 13);
  if (jeZivo(G.c) && prvniVecer(G)) return;
  zvukDomu(G);
}
/** Za dveřmi, kde se bydlí, je slyšet život. Na dvoře děti a u velkého domova i zvonek tramvaje. */
function zvukDomu(G: Game) {
  const c = G.c;
  if (!jeZivo(c) || !c.lidi || G.mode !== 'volno') return;
  const F = G.floor;
  if (F && F.f >= 0) {
    const D = F.lvl.doors.filter(d => d.kind === 'byt' && bydli(G as any, `${F.b.id}/${F.sec}/${F.f}/${d.flat}`)),
      d = D.length ? R.pick(D) : null;
    if (!d) return;
    const q = Math.hypot(d.x - G.me.x, d.z - G.me.z),
      noc = hour() > 22 || hour() < 6;
    audio.sfx(noc ? 'chrapani' : R.pick(['hlasy_dvere', 'hlasy_dvere', 'radio_dvere', 'nadobi']), {
      vol: clamp(0.42 - q * 0.03, 0.06, 0.4),
      pan: clamp(strana(d.x - G.me.x, d.z - G.me.z) / 9, -0.8, 0.8)
    });
    return;
  }
  if (F) return;
  const deti = FIG.filter(f => f.co === 'dite'),
    s = stupen(c),
    en = vchodDomu(c, G.city);
  // večer se u dveří hraje a je to slyšet přes celý dvůr
  if (en && s >= 2 && hour() > 17.5 && hour() < 22.5 && storm() < 0.45 && R.ch(maVec(c, 'tanecni') ? 0.7 : 0.3)) {
    const q = Math.hypot(en.out[0] - G.me.px, en.out[1] - G.me.pz);
    return void audio.sfx(R.ch(0.6) ? 'harmonika' : 'kytara', {
      vol: clamp(0.34 - q * 0.009, 0, 0.26),
      pan: clamp(strana(en.out[0] - G.me.px, en.out[1] - G.me.pz) / 18, -0.8, 0.8)
    });
  }
  if (deti.length) {
    const u = R.pick(deti).u,
      q = Math.hypot(u.px - G.me.px, u.pz - G.me.pz);
    audio.sfx('deti', { vol: clamp(0.4 - q * 0.014, 0.03, 0.34), pan: clamp(strana(u.px - G.me.px, u.pz - G.me.pz) / 16, -0.9, 0.9) });
  } else if (s >= 4 && R.ch(0.4)) audio.sfx('tramvaj_zvonek', { vol: 0.45, pan: R.f(-0.8, 0.8) });
}
