// Vagon, ve kterém spí první sousedé: stojí na zarostlé vlečce kousek od domu a svítí v něm tolik oken, kolik lidí v něm je.
// Jak přibývá opravených vchodů, světla se stěhují do domu a u dveří po nich něco zůstane. Prázdný vůz už nikdo neodveze.
import { S, City, dayN, hour } from '../core/state';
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
  /** hráč už u něj byl: do té doby je tmavý */ vid?: 1;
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
    ? 'Z celého vlaku s tebou dojel jen Míša. Spí ve starém vagonu na vlečce u domu, než opravíš vchod'
    : `S tebou přijelo pět lidí${o.kluk ? ' a kluk s lucernou' : ''}. Jejich vagon stojí na staré vlečce u domu, než opravíš vchod`;
}
/** Bydlí se v něm, nebo se z něj dnes stěhovali? Potom je z něj obyčejný prázdný vůz, který jde rozebrat. */
export const vagonZije = (c: City): boolean => !!c.vagon && (c.vagon.n > 0 || c.vagon.den === dayN());
/** Kolik oken v něm právě svítí. V noci zhasínají jedno po druhém, poslední hoří do rána; než k němu hráč přijde, je tmavý. */
export function okenVagonu(c: City): number {
  const n = veVagonu(c),
    h = hour();
  if (!n || !c.vagon?.vid) return 0;
  const spi = h >= 22 ? (h - 22) * 4 : h < 5.5 ? n : h < 7 ? (7 - h) * 4 : 0;
  return Math.max(1, n - Math.floor(spi));
}
/** Jak se má nakreslit: kolik oken svítí, a jestli je to vůz z vlaku, nebo starý, co na vlečce stál už dřív. */
export const txtVagonu = (c: City, oken = okenVagonu(c)) => 'byd' + oken + (c.vagon?.lide ? '' : 's');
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
/** Políčka pod schůdky všech čtyř dveří vagonu. */
export function dvereVagonu(p: Prop): P2[] {
  const c = Math.cos(p.ry),
    s = Math.sin(p.ry);
  return [-6.67, 6.67].flatMap(x => [2, -2].map(z => [Math.floor(p.x + c * x + s * z), Math.floor(p.z - s * x + c * z)] as P2));
}
/** Políčka kolem vagonu, od dveří dál: odtud se klepe. */
export function kVagonu(E: Estate, p: Prop): P2[] {
  const b = propBox(p),
    o: P2[] = [];
  for (let z = Math.floor(b.z) - 1; z <= b.z + b.h; z++)
    for (let x = Math.floor(b.x) - 1; x <= b.x + b.w; x++) if (E.lvl.in(x, z) && E.lvl.free(x, z)) o.push([x, z]);
  const D = dvereVagonu(p),
    d = (q: P2) => Math.min(...D.map(e => Math.hypot(e[0] - q[0], e[1] - q[1])));
  return o.sort((q, w) => d(q) - d(w));
}
const ZA_DVERMI = ['Zavři, táhne sem.', 'Kamínka hřejí. Ale není to byt.', 'Kdy už bude ten vchod?', 'Dneska jsme spali všichni.'];
/** Klepne na dveře a někdo zevnitř odpoví. */
export function zaklepej(G: Hra) {
  const p = vagonTu(G.city),
    v = G.c.vagon;
  if (!p || !v?.n) return;
  G.me.face(p.x, p.z);
  audio.sfx('klepani', { vol: 0.7 });
  const t = !v.lide || (v.kluk && (dayN() + v.n) % 3 === 0) ? 'Heslo? …Ne, počkej. To jsi ty.' : ZA_DVERMI[(dayN() + v.n) % ZA_DVERMI.length];
  setTimeout(() => G.ui.float([p.x, 3.6, p.z], t, '#ffdca0', false), 700);
}
/** Značka u vagonu, dokud v něm někdo spí. */
export function znackaVagonu(G: Hra, D: (x: number, z: number) => number) {
  const p = !G.floor && veVagonu(G.c) ? vagonTu(G.city) : undefined;
  if (!p || D(p.x, p.z) > 14) return [];
  // značka visí u těch dveří, ke kterým má hráč nejblíž
  const [dx, dz] = dvereVagonu(p)
    .filter(q => G.city.lvl.in(...q) && G.city.lvl.free(...q))
    .sort((a, b) => D(a[0] + 0.5, a[1] + 0.5) - D(b[0] + 0.5, b[1] + 0.5))[0] || [p.x, p.z];
  return [
    {
      k: 'vagon',
      p: [dx + 0.5, 2.6, dz + 0.5] as [number, number, number],
      ic: 'door',
      c: '',
      l: 'Zaklepat',
      f: (r?: boolean) => G.act([[dx, dz], ...kVagonu(G.city, p)], false, () => zaklepej(G), r)
    }
  ];
}
