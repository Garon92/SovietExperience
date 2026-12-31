// Výbava mluví dřív než hráč. Z toho, co má na sobě, se odvodí, jak postava vypadá (stupně pro render/vystroj a zbrane)
// a jak na ni lidé i soupeři koukají: dojem() se ptají pozdravy, ceny, boj i lidé na ulici.
import { S, St, it, weapon } from '../core/state';
import type { Slot } from '../data/items';
import type { Look } from '../render/actors';
import { JM } from '../data/pojmenovane';
import { KRAJE } from '../data/kraje';
import { hash, clamp, R } from '../core/rng';
import type { Stup } from '../render/vystroj';
import { VIDET_NA_ZBRANI, type Zbr } from '../render/zbrane';

type Eq = Partial<Record<Slot, St | null | undefined>>;
/** Kde byla věc ušitá. Starší kusy to napsané nemají, tak si to pamatují podle svých vlastností. */
export const krajVeci = (s: St): string => (s.jm && JM[s.jm]?.kr[0]) || s.kr || KRAJE[hash(s.i + JSON.stringify(s.m || [])) % KRAJE.length].id;
/** Jak dobrý kus to je: úpravy z dílny přidají, sešlost ubere. */
const stupen = (s: St): number => clamp((s.q || 0) + (s.up?.length ? 1 : 0) - ((s.o || 0) > 80 ? 1 : 0), 0, 4);
/** Stupně všech kusů na těle pro postavu ve světě i v okně batohu. */
export function stupne(e: Eq): Stup | undefined {
  const o: Stup = {};
  let nej: St | null = null,
    /** pořádný kabát je na postavě vidět nejvíc, ten rozhodne vždycky */ kabat = false;
  for (const k of ['telo', 'hlava', 'vesta', 'zada', 'nohy', 'ruce', 'oblicej'] as const) {
    const s = e[k];
    if (!s) continue;
    o[k] = stupen(s);
    // kabát rozhoduje, čí střih postava má; bez dobrého kabátu ten nejlepší kus
    if (!nej || (!kabat && stupen(s) > stupen(nej))) nej = s;
    if (k === 'telo') kabat = stupen(s) > 1;
    if (s.jm) (o.jm ||= []).push(s.jm);
    // co dílna přidala a je to na dálku vidět
    if (s.up?.includes('maskovani')) (o.bile ||= []).push(k);
    if (s.up?.includes('celovka')) o.cel = 1;
  }
  if (!nej) return;
  if (stupen(nej) > 1 || o.jm) o.kr = krajVeci(nej);
  return o;
}
export const stupZbrane = (s: St | null | undefined): Zbr | undefined => {
  if (!s) return;
  const q = stupen(s),
    up = s.up?.filter(u => VIDET_NA_ZBRANI.includes(u));
  return { q, ...(q > 1 ? { kr: krajVeci(s) } : {}), ...(s.jm ? { jm: s.jm } : {}), ...(up?.length ? { up } : {}) };
};

/** Čím je v místě hůř, tím líp jsou soupeři oblečení; vůdce tlupy o stupeň líp a s krajovým střihem. h = číslo tlupy. */
export function vystrojSoupere(l: Look, h: number, D: number, vudce: boolean, kr = ''): Look {
  if (l.kind !== 'clovek' || l.znak) return l;
  const g = Math.floor((D - 1) * 0.42 + (h % 100) / 100 - 0.25) + (vudce ? 1 : 0);
  if (g < 0) return l;
  const q = clamp(g, 0, vudce ? 4 : 3);
  return {
    ...l,
    stup: {
      telo: q,
      hlava: q > 1 ? q : undefined,
      vesta: q,
      nohy: q > 2 ? q - 1 : undefined,
      zada: q,
      kr,
      ...(vudce && q > 3 ? { vudce: 1 as const } : {})
    },
    zb: { q, kr }
  };
}

export interface Dojem {
  /** 0 otrhanec, 1 nenápadný, 2 slušný, 3 budí respekt, 4 legenda */ n: 0 | 1 | 2 | 3 | 4;
  /** plynule 0 až 5 */ b: number;
}
const VAHA: [Slot, number][] = [
  ['telo', 3],
  ['hlava', 1.3],
  ['vesta', 1.5],
  ['zada', 0.7],
  ['nohy', 0.8],
  ['ruce', 0.4]
];
/** Jak hráč působí. Prázdné místo je horší než obyčejný kus, vlastní jméno věci lepší než nejlepší kvalita. */
export function dojem(e: Eq = S.eq, zbran: St | null = weapon()): Dojem {
  let b = 0,
    v = 0;
  for (const [k, w] of VAHA) {
    const s = e[k];
    v += w;
    if (s) b += w * (0.35 + stupen(s) + (s.jm ? 1.2 : 0));
  }
  if (zbran) {
    v += 1.6;
    b += 1.6 * (0.35 + stupen(zbran) + (zbran.jm ? 1.2 : 0));
  }
  b /= v;
  return { b, n: b < 0.32 ? 0 : b < 1.15 ? 1 : b < 2.1 ? 2 : b < 3.1 ? 3 : 4 };
}
/** Slovo do okna batohu pro muže a pro ženu a co to dělá. */
export const DOJEM: [[string, string], string][] = [
  [['Otrhanec', 'Otrhaná'], 'Lidé tě litují a nikdo tě nebere vážně.'],
  [['Nenápadný zjev', 'Nenápadný zjev'], 'Nikdo si tě nevšimne. Ani v dobrém.'],
  [['Slušně oblečený', 'Slušně oblečená'], 'Trhovci berou o něco menší přirážku.'],
  [['Budíš respekt', 'Budíš respekt'], 'Lidé zdraví, soupeři začínají boj nejistí.'],
  [['Jdou o tobě řeči', 'Jdou o tobě řeči'], 'Slabší soupeři ti uhnou z cesty.']
];
/** O kolik menší přirážku si obchodník vezme. */
export const dojemCena = () => [0, 0, 0.01, 0.02, 0.035][dojem().n];
/** O kolik klesne na začátku boje odvaha soupeře. Zvířata a nájemníci na šaty nekoukají. */
export const dojemStrach = () => [0, 0, 0, 9, 18][dojem().n];
/** Uhne slabší člověk legendě z cesty? */
export const uhneDojmu = (zdravi: number, moje: number) => zdravi < moje * 0.4 && dojem().n > 3;
/** Co lidé řeknou na to, jak hráč vypadá; '' = nic. Závorky ohýbá veta() podle mluvčího. */
export function recNaDojem(): string {
  const { n } = dojem();
  if (n === 1 || !R.ch([0.3, 0, 0.1, 0.3, 0.5][n])) return '';
  return R.pick(
    [
      ['Takhle venku nevydržíš.', 'Kdo tě to oblékal?', 'Nemáš na botu? Na, aspoň provázek.', 'Z tebe jde zima.'],
      [],
      ['Hezký kabát.', 'Vida, někdo se má dobře.', 'Pojď dál, jestli máš na placení.'],
      ['Takový kabát jsem {neviděl|neviděla} roky.', 'S tebou bych se nehádal{|a}.', 'Tobě se nevyplatí lhát.', 'Kdo ti to šil?'],
      ['O tobě se tu povídá.', 'Myslel{|a} jsem, že si to vymysleli.', 'Lampu ani nerozsvěcuj, svítíš dost.', 'Děti si na tebe hrají.']
    ][n]
  );
}
