// Podle portrétu vyrobí postavu do světa: kdo má na fotce šátek a brýle, má je i na ulici.
import type { Look, Body, Head } from '../render/actors';
import { postavicka } from '../data/postava';
import { PORTRAITS } from '../data/rules';
import { tvarLidi } from '../render/portret/lide';
import { it, Crew, temp, S } from '../core/state';
/** Jak se kde chodí: [šance, co, 1 = jen muži, 2 = jen ženy]. */
const KROJ: Record<string, { t?: [number, Body, (1 | 2)?][]; h?: [number, Head, (1 | 2)?][] }> = {
  sever: {
    t: [
      [0.2, 'kozich'],
      [0.12, 'monterky', 1]
    ],
    h: [
      [0.4, 'usanka'],
      [0.08, 'hornicka', 1]
    ]
  },
  stred: { t: [[0.14, 'kabat']], h: [[0.16, 'klobouk', 1]] },
  povolzi: { t: [[0.1, 'monterky', 1]], h: [[0.25, 'satek', 2]] },
  ural: { t: [[0.24, 'monterky', 1]], h: [[0.16, 'hornicka', 1]] },
  zsibir: {
    t: [
      [0.2, 'monterky', 1],
      [0.16, 'parka']
    ],
    h: [[0.3, 'usanka']]
  },
  vsibir: { t: [[0.2, 'kozich']], h: [[0.35, 'usanka']] },
  jakut: { t: [[0.55, 'kozich']], h: [[0.7, 'usanka']] },
  dalny: {
    t: [
      [0.2, 'natelnik', 1],
      [0.14, 'plast']
    ],
    h: [[0.25, 'brigadyrka', 1]]
  },
  jih: {
    t: [[0.08, 'cerkeska', 1]],
    h: [
      [0.18, 'papacha', 1],
      [0.16, 'furazka', 1],
      [0.3, 'satek', 2]
    ]
  },
  ukraj: {
    t: [[0.12, 'monterky', 1]],
    h: [
      [0.45, 'satek', 2],
      [0.16, 'klobouk', 1]
    ]
  },
  pobalti: {
    t: [[0.18, 'plast']],
    h: [
      [0.3, 'klobouk', 1],
      [0.2, 'satek', 2]
    ]
  },
  kavkaz: {
    t: [[0.18, 'cerkeska', 1]],
    h: [
      [0.42, 'papacha', 1],
      [0.35, 'satek', 2]
    ]
  },
  kazach: {
    t: [[0.24, 'chalat']],
    h: [
      [0.35, 'tubetejka', 1],
      [0.35, 'satek', 2]
    ]
  },
  asie: {
    t: [[0.55, 'chalat']],
    h: [
      [0.5, 'tubetejka', 1],
      [0.2, 'turban', 1],
      [0.5, 'satek', 2]
    ]
  }
};
const LETNI: Partial<Record<Body, Body[]>> = {
  kozich: ['bunda', 'monterky'],
  vatnik: ['natelnik', 'monterky'],
  parka: ['bunda', 'natelnik'],
  kabat: ['bunda', 'plast']
};
/** Postava podle portrétu, kraje a počasí. seed rozhoduje, kdo si vzal co. */
export function podoba(por: string, seed = 1, kraj = ''): Look {
  const m = /^l(\d+)$/.exec(por);
  if (!m) return { ...(PORTRAITS[por] || PORTRAITS.maskovany).look };
  const i = +m[1],
    t = tvarLidi(i),
    l = postavicka(
      { kind: 'clovek', body: 'bunda', head: 'cepice', face: 'oblicej', legs: i % 3 ? 'boty' : 'valenky', seed: 300 + i + (seed % 7) },
      t
    ),
    K = KROJ[kraj],
    kdo = t.zena ? 2 : 1,
    vyber = <X>(L: [number, X, (1 | 2)?][] | undefined, q: number): X | undefined => {
      for (const [p, x, s] of L || []) {
        if (s && s !== kdo) continue;
        if (q < p) return x;
        q -= p;
      }
      return;
    };
  if (K) {
    l.body = vyber(K.t, ((seed >>> 3) % 100) / 100) || l.body;
    // co má člověk na hlavě na fotce, to má i na ulici; holou hlavu přikryje místní čepice
    if (l.head === 'nic') l.head = vyber(K.h, ((seed >>> 7) % 100) / 100) || l.head;
  }
  if (S && temp() > 14) {
    const L = LETNI[l.body!];
    if (L) l.body = L[(seed >>> 5) % L.length];
    if (t.zena && l.body === 'natelnik') l.body = 'zupan';
    if (l.head === 'usanka' || l.head === 'cepice' || l.head === 'kapuce') l.head = seed % 3 ? 'nic' : t.zena ? 'satek' : 'brigadyrka';
    if (l.legs === 'valenky') l.legs = 'boty';
    l.rukavice = false;
  }
  return l;
}
/** Krosna a pláty mají vlastní model, ostatní batohy a vesty společný. */
export const naTelo = (i: string): any => (i === 'krosna' ? 'krosna' : i === 'pancir' ? 'plat' : i !== 'avoska');
/** Parťák nosí, co dostal od hráče. */
export function podobaParty(q: Crew): Look {
  const l = podoba(q.por),
    e = q.eq || {},
    L = (s?: { i: string }) => (s ? (it(s.i).look as any) : undefined);
  return {
    ...l,
    hand: L(e.zbran) || 'pacidlo',
    body: L(e.telo) || l.body,
    head: L(e.hlava) || l.head,
    face: L(e.oblicej) || l.face,
    vest: e.vesta ? naTelo(e.vesta.i) : false,
    pack: e.zada ? naTelo(e.zada.i) : false
  };
}
