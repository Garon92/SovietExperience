// Vagon, ve kterém přijeli první sousedé: stojí kousek od domu a svítí v něm tolik oken, kolik lidí v něm spí.
// Jak přibývá opravených vchodů, světla se stěhují do domu, a na chodbě po nich něco zůstane.
import { S, City, dayN } from '../core/state';
import { zapis } from './denik';
import { mista } from './obyvatele';
import { propBox } from '../world/props';
import { audio } from '../audio/audio';
import type { Estate, Prop } from '../world/estate';
import type { P2 } from '../world/level';
import type { Hra } from './base';

export interface VagonD {
  /** kolik lidí v něm ještě spí */ n: number;
  /** přijela učitelka s ostatními */ lide?: 1;
  /** přijel i kluk s lucernou */ kluk?: 1;
  /** hráč jim slíbil střechu */ slib?: 1;
  /** vchod, kam se nastěhovali první */ dum?: string;
  /** den, kdy se stěhovali naposled, a kolik jich šlo */ den?: number;
  slo?: number;
}
/** Kdo z vlaku dojel až domů. Vrátí zprávu, která na hráče čeká u dveří. */
export function prijelVlak(c: City, o: { lide: boolean; kluk: boolean; slib: boolean }): string | undefined {
  const n = (o.lide ? 5 : 0) + (o.kluk ? 1 : 0);
  if (!n) return;
  c.lidi = (c.lidi || 0) + n;
  c.lidiOd ??= dayN();
  c.lidiMax = Math.max(c.lidiMax || 0, c.lidi);
  c.vagon = {
    n,
    ...(o.lide ? { lide: 1 as const } : {}),
    ...(o.kluk ? { kluk: 1 as const } : {}),
    ...(o.slib && o.lide ? { slib: 1 as const } : {})
  };
  return !o.lide
    ? 'Z celého vlaku s tebou dojel jen Míša. Spí ve vagonu u domu, než opravíš vchod'
    : `S tebou přijelo pět lidí${o.kluk ? ' a kluk s lucernou' : ''}. Spí ve vagonu u domu, než opravíš vchod`;
}
/** Stojí ještě u domu? Prázdný odtáhnou až druhý den. */
export const vagonStoji = (c: City): boolean => !!c.vagon && (c.vagon.n > 0 || c.vagon.den === dayN());
export const veVagonu = (c: City): number => Math.min(c.vagon?.n || 0, c.lidi || 0);
/** Kdo se vejde do opravených bytů, ten se z vagonu odstěhuje. Vrátí, kolik jich šlo; `dum` je vchod, který je zrovna hotový. */
export function zVagonu(c: City, dum?: string): number {
  const v = c.vagon;
  if (!v?.n) return 0;
  // kdo odešel nebo umřel, ten se nestěhuje
  v.n = Math.min(v.n, c.lidi || 0);
  const zbyde = Math.min(v.n, Math.max(0, (c.lidi || 0) - mista({ ...c, vagon: undefined }))),
    slo = v.n - zbyde;
  if (!slo) return 0;
  v.n = zbyde;
  v.den = dayN();
  v.slo = slo;
  if (!v.dum) {
    v.dum = dum || Object.keys(c.houses).find(k => c.houses[k].el && c.houses[k].top);
    zapis('home', v.slib ? `Lidé z vlaku mají střechu, kterou jsi jim ${S.zena ? 'slíbila' : 'slíbil'}` : 'Lidé z vlaku se nastěhovali do domu');
  }
  return slo;
}
/** Co po nich je na chodbě vchodu, kam se nastěhovali první. */
export const poVlaku = (c: City, dum: string): { lucerna?: boolean; krida?: boolean } =>
  c.vagon?.dum === dum ? { lucerna: !!c.vagon.kluk, krida: !!c.vagon.lide } : {};
/** „Spí v něm 5 lidí a čekají“: do plánu města. */
export const lideVeVagonu = (c: City) => {
  const n = veVagonu(c);
  return n === 1 ? 'Spí v něm jeden člověk a čeká' : `Spí v něm ${n} ${n < 5 ? 'lidé' : 'lidí'} a čekají`;
};
const vagonTu = (E: Estate): Prop | undefined => E.props.find(p => p.okl === 'vagon' && !p.off);
/** Políčka kolem vagonu, od prostředku ke krajům: odtud se klepe na dveře. */
export function kVagonu(E: Estate, p: Prop): P2[] {
  const b = propBox(p),
    o: P2[] = [];
  for (let z = Math.floor(b.z) - 1; z <= b.z + b.h; z++)
    for (let x = Math.floor(b.x) - 1; x <= b.x + b.w; x++) if (E.lvl.in(x, z) && E.lvl.free(x, z)) o.push([x, z]);
  return o.sort((q, w) => Math.hypot(q[0] - p.x, q[1] - p.z) - Math.hypot(w[0] - p.x, w[1] - p.z));
}
const ZA_DVERMI = ['Zavři, táhne sem.', 'Kamínka hřejí. Ale není to byt.', 'Kdy už bude ten vchod?', 'Dneska jsme spali všichni.'];
/** Klepne na dveře a někdo zevnitř odpoví. */
export function zaklepej(G: Hra) {
  const p = vagonTu(G.city),
    v = G.c.vagon;
  if (!p || !v?.n) return;
  G.me.face(p.x, p.z);
  audio.sfx('klepani', { vol: 0.7 });
  const t = !v.lide || (v.kluk && (dayN() + v.n) % 3 === 0) ? 'Heslo? …Ne, počkej. Pojď dál.' : ZA_DVERMI[(dayN() + v.n) % ZA_DVERMI.length];
  setTimeout(() => G.ui.float({ x: p.x, y: 3.6, z: p.z } as any, t, '#ffdca0', false), 700);
}
/** Značka u vagonu, dokud v něm někdo spí. */
export function znackaVagonu(G: Hra, D: (x: number, z: number) => number) {
  const p = !G.floor && veVagonu(G.c) ? vagonTu(G.city) : undefined;
  if (!p || D(p.x, p.z) > 14) return [];
  return [
    {
      k: 'vagon',
      p: [p.x, 2.6, p.z] as [number, number, number],
      ic: 'door',
      c: '',
      l: 'Zaklepat',
      f: (r?: boolean) => G.act(kVagonu(G.city, p), false, () => zaklepej(G), r)
    }
  ];
}
