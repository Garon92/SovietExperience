// Podle portrétu vyrobí postavu do světa: kdo má na fotce šátek a brýle, má je i na ulici.
import { stupne, stupZbrane } from './dojem';
import { hash } from '../core/rng';
import type { Look, Body, Head } from '../render/actors';
import { postavicka, SATY } from '../data/postava';
import { PORTRAITS } from '../data/rules';
import { tvarLidi } from '../render/portret/lide';
import type { Podoba } from '../render/portret/slozit';
import { it, Crew, temp, S, Tvar } from '../core/state';
/** Čepice z portrétu, které mají postavy pod jiným jménem. */
const HLAVA: Partial<Record<NonNullable<Podoba['cepice']>, Head>> = {
  papacha: 'papacha',
  tubetejka: 'tubetejka',
  tankukla: 'tankukla',
  malachaj: 'usanka',
  usankaD: 'usanka',
  kapuceK: 'kapuce',
  calma: 'turban',
  baret: 'cepice',
  celenka: 'cepice',
  furazka: 'furazka',
  hornicka: 'hornicka',
  satek2: 'satek',
  obvaz: 'nic',
  bila: 'nic'
};
/** Místní kroj: [šance, co, 1 = jen muži, 2 = jen ženy]. Kde kroj není, má člověk na sobě totéž co na fotce. */
const KROJ: Record<string, { t?: [number, Body, (1 | 2)?][]; h?: [number, Head, (1 | 2)?][] }> = {
  sever: {
    h: [
      [0.4, 'usanka'],
      [0.08, 'hornicka', 1]
    ]
  },
  stred: { h: [[0.16, 'klobouk', 1]] },
  moskva: { h: [[0.24, 'klobouk', 1]] },
  povolzi: { h: [[0.25, 'satek', 2]] },
  ural: { h: [[0.16, 'hornicka', 1]] },
  zsibir: { h: [[0.3, 'usanka']] },
  vsibir: { h: [[0.35, 'usanka']] },
  jakut: { h: [[0.7, 'usanka']] },
  dalny: { h: [[0.25, 'brigadyrka', 1]] },
  jih: {
    t: [[0.08, 'cerkeska', 1]],
    h: [
      [0.18, 'papacha', 1],
      [0.16, 'furazka', 1],
      [0.3, 'satek', 2]
    ]
  },
  ukraj: {
    h: [
      [0.45, 'satek', 2],
      [0.16, 'klobouk', 1]
    ]
  },
  pobalti: {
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
const vyber = <X>(L: [number, X, (1 | 2)?][] | undefined, q: number, kdo: 1 | 2): X | undefined => {
  for (const [p, x, s] of L || []) {
    if (s && s !== kdo) continue;
    if (q < p) return x;
    q -= p;
  }
  return;
};
/** Co má na sobě člověk podle místního zvyku; q1 a q2 = náhoda pro oděv a pro čepici. */
export const kroj = (kraj: string, zena: boolean, q1: number, q2: number): { body?: Body; head?: Head } => ({
  body: vyber(KROJ[kraj]?.t, q1, zena ? 2 : 1),
  head: vyber(KROJ[kraj]?.h, q2, zena ? 2 : 1)
});
/** Postava podle portrétu, kraje a počasí. seed rozhoduje, kdo si vzal co. */
export function podoba(por: string, seed = 1, kraj = ''): Look {
  const m = /^l(\d+)$/.exec(por);
  if (!m) return { ...(PORTRAITS[por] || PORTRAITS.maskovany).look };
  const i = +m[1],
    t = tvarLidi(i),
    l = postavicka(
      { kind: 'clovek', body: 'bunda', head: 'cepice', face: 'oblicej', legs: i % 3 ? 'boty' : 'valenky', seed: 300 + i + (seed % 7) },
      t as Tvar
    );
  // vrásky jsou vidět jen zblízka, u lidí na ulici stačí postoj a jizvy
  l.leta = undefined;
  l.head = HLAVA[t.cepice || 'ne'] || l.head;
  if (t.cepice === 'obvaz' && l.face === 'oblicej') l.face = 'obvaz';
  const B = t.barvy || {},
    F = { body: l.body, head: l.head },
    K = kroj(kraj, !!t.zena, ((seed >>> 3) % 100) / 100, ((seed >>> 7) % 100) / 100);
  if (K.body) l.body = K.body;
  // co má člověk na hlavě na fotce, to má i na ulici; holou hlavu přikryje místní čepice
  if (l.head === 'nic' && K.head) l.head = K.head;
  // kdo je na fotce starý, ten chodí shrbený a leckdo o holi
  if (l.vek === 'stary' && seed % 5 < 2) l.nese = 'hul';
  if (S && temp() > 14) {
    const L = LETNI[l.body!];
    if (L) l.body = L[(seed >>> 5) % L.length];
    if (t.zena && l.body === 'natelnik') l.body = 'zupan';
    if (l.head === 'usanka' || l.head === 'cepice' || l.head === 'kapuce') l.head = seed % 3 ? 'nic' : t.zena ? 'satek' : 'brigadyrka';
    if (l.legs === 'valenky') l.legs = 'boty';
    l.rukavice = false;
  }
  // oblečení z fotky má i barvu z fotky, jen každý trochu jinak obnošenou
  const stejne = (x: string | undefined, z: string | undefined, b = SATY[x || '']) =>
    x && x === z && b ? odstin(b, 0.9 + (seed % 21) / 100) : undefined;
  l.col = { ...l.col, body: stejne(l.body, F.body, B.odev), head: stejne(l.head, F.head, B.koz || B.cep) };
  return l;
}
const odstin = (h: string, k: number) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * k))
        .toString(16)
        .padStart(2, '0')
    )
    .join('');
/** Krosna a pláty mají vlastní model, ostatní batohy a vesty společný. */
export const naTelo = (i: string): any => (i === 'pancir' ? 'plat' : i === 'krosna' || i === 'avoska' ? i : true);
/** Prošívané kabáty z jižní bavlny: každý v jiné barvě, ať je na ulici vidět, že jsou nové. */
const PROSIVANE = ['#8a3327', '#2f5a6e', '#5f6e2e', '#a06a24', '#6b3a5c', '#2e6a55'];
/** Je zima a dům má kabáty? Pak je mají i lidé na ulici, ne jen v zápisu. */
function doKabatu(l: Look, seed: number, kolik: number): Look {
  if (!S || temp() > 10 || (seed >>> 4) % 100 >= kolik * 100) return l;
  return { ...l, body: 'vatnik', rukavice: true, col: { ...l.col, body: PROSIVANE[(seed >>> 2) % PROSIVANE.length] } };
}
/** Kolik lidí v tomhle městě má nový kabát: 0 až 1. */
const kabatuTu = () => {
  const c = S?.cities?.[S.city];
  return c?.kab ? Math.min(1, c.kab / Math.max(3, (c.lidi || 0) + c.crew.length)) : 0;
};
/** Soused, kterého nikdo nezná jménem: kabát ze skladu má taky. */
export const vKabatu = (l: Look, seed: number) => doKabatu(l, seed, kabatuTu());
/** Kolemjdoucí na ulici: v domě s kabáty se obléklo celé okolí. */
export const podobaVenku = (por: string, seed: number, kraj = '') => doKabatu(podoba(por, seed, kraj), seed, kabatuTu() * 0.75);
/** Doma je oblečený stejně jako venku, jen s holýma rukama a bez batohu. Kdo hlídá, má na sobě všechno a zbraň v ruce. */
export function podobaDoma(q: Crew): Look {
  const l = podobaParty(q),
    z = podoba(q.por);
  // přidělený zimník se doma svléká, vlastní oblečení ne
  return q.job === 'hlida'
    ? { ...l, pack: false }
    : { ...l, pack: false, body: q.eq?.telo ? l.body : z.body, hand: z.hand, zb: undefined, face: z.face };
}
/** Parťák nosí, co dostal od hráče. */
export function podobaParty(q: Crew): Look {
  const l = doKabatu(podoba(q.por), hash(q.id), kabatuTu()),
    e = q.eq || {},
    L = (s?: { i: string }) => (s ? (it(s.i).look as any) : undefined);
  return {
    ...l,
    hand: L(e.zbran) || 'pacidlo',
    body: L(e.telo) || l.body,
    head: L(e.hlava) || l.head,
    face: L(e.oblicej) || l.face,
    vest: e.vesta ? naTelo(e.vesta.i) : false,
    pack: e.zada ? naTelo(e.zada.i) : false,
    stup: stupne(e),
    zb: stupZbrane(e.zbran)
  };
}
