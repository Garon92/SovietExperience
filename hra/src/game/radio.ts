// Rádio: co je odkud slyšet a k čemu to je. V noci a z rozsvícených měst se vlny nesou dál.
import { tady } from './stanice';
import { stozarKm } from './krajove';
import type { Hra } from './base';
import { S, cityS, clamp, dnes, has, pouzij, storm, sviti, svoje, volne, zRuky } from '../core/state';
import type { HlasS } from '../core/state';
import { R } from '../core/rng';
import { HLAVNI } from '../data/moc';
import { MOSKVA_X, NA_STUPNICI, STANICE } from '../data/radio';
import { CITIES } from '../data/cities';
import { KRAJ, KRAJE_SVAZU } from '../data/kraje';
import { kmM } from './doprava';
import { autaTu, kamy, presunVec, vejde, zapisCeny, zpravaKraje } from './obchod';
import type { Auto } from './obchod';
import { jeSpoj } from './koleje';
import { hl, presne, sig, sigH, vel } from './hlasy';
import { dejUc } from './ucinky';
import { zapis } from './denik';
import { zRukyJde } from './rezie';
import type { Vol } from '../data/events';
import { tma } from './nebe';
import { audio } from '../audio/audio';

const vysilac = () => !!S.moc?.st.some(q => q.id === 'vysilac' && q.hotovo);
/** Z čeho se dá poslouchat: doma stojí přijímač na kličku od začátku, jinde rádio z batohu a na cestě to v autě. */
export const prijimac = (G: Hra) =>
  G.isHome() || has(S.inv, 'radio') > 0 || has(S.inv, 'vysilacka') > 0 || (!G.floor && autaTu().some(a => a.up.includes('radio')));
export const prehravac = (G: Hra) => has(S.inv, 'magnetofon') > 0 || (G.isHome() && has(S.store, 'magnetofon') > 0);
/** Dům, kde se musí mlčet: rádio by hráče prozradilo. */
export const tichyDum = (G: Hra) =>
  !!G.floor && !G.isHome() && !(G.floor.b.podz && G.floor.f === -2) && G.house(G.floor.b.id, G.floor.sec).rules.includes('ticho');

// ——— co potřebuje ten, kdo volá ———
export interface Chteji {
  i: string;
  /** kolik jich potřebují */ n: number;
  /** kolik jich hráč poveze: v batohu a v autě */ ma: number;
  /** kolik jich leží doma ve skladu */ sklad: number;
  /** má jich dost, ale zamčené */ zam?: 1;
}
/** Co mu chybí a kolik toho hráč má. Dokud ho šum přehlušuje, neví se to. `auto` = čím se tam pojede; bez něj platí každé, co tu stojí. */
export function chteji(h: HlasS, auto?: Auto | null): Chteji[] {
  const v = vel(h.id);
  if (!v?.chce || !h.st || !presne(h)) return [];
  // co se někomu dává do ruky, z toho zamčené nepůjde; na opravu ano
  return coMam(v.chce, auto, i => ((v.o as Vol[]) || []).some(o => zRukyJde(o) && o.da?.some(q => q[0] === i)));
}
/** Kolik z toho hráč poveze a kolik mu leží doma. */
export function coMam(L: [string, number][], auto?: Auto | null, darem: (i: string) => boolean = () => false): Chteji[] {
  const A = auto === undefined ? autaTu() : auto ? [auto] : [],
    doma = S.city === S.dom || kamy().includes('sklad') ? S.store : S.cities[S.dom || '']?.sklad || [];
  return L.map(([i, n]) => {
    const vse = [S.inv, ...A.map(a => a.nak)],
      ma = vse.reduce((a, L) => a + volne(L, i), 0);
    if (!darem(i)) return { i, n, ma, sklad: volne(doma, i) };
    const da = zRuky(vse, i);
    return { i, n, ma: da, sklad: zRuky([doma], i), ...(da < n && ma >= n ? { zam: 1 as const } : {}) };
  });
}
/** Dá se teď něco z toho vzít ze skladu? */
export const jdeVzit = (L: Chteji[]) => kamy().includes('sklad') && L.some(q => q.ma < q.n && volne(S.store, q.i) > 0);
/** Vezme ze skladu, co ještě chybí: nejdřív do auta, zbytek do batohu. Vrátí, kolik kusů se vešlo. */
export function vezmiSebou(L: Chteji[], auto?: Auto | null): number {
  let n = 0;
  for (const q of L) {
    let zb = q.n - q.ma;
    for (const s of S.store.filter(s => s.i === q.i && !svoje(s)))
      for (const kam of auto && !jeSpoj(auto) ? [auto.id, 'batoh'] : ['batoh']) {
        if (zb < 1) break;
        const m = presunVec('sklad', kam, s, Math.min(zb, vejde(kam, s.i)));
        zb -= m;
        n += m;
      }
  }
  return n;
}

// ——— stupnice ———
/** Stanice, která přestala vysílat: na jejím místě je jen ticho, dokud k ní hráč nedojde. */
export const zmlkla = (k: string) => hl().L.some(h => h.id === 'vys_' + k) || !!hl().nem?.includes(k);
/** Co na stupnici stojí: stanice krajů, hlasy a Moskva. */
export interface Bod {
  k: 'stanice' | 'hlas' | 'moskva';
  id: string;
  x: number;
}
export const stupnice = (): Bod[] => [
  ...NA_STUPNICI.filter(id => !zmlkla(id)).map(id => ({ k: 'stanice' as const, id, x: STANICE[id].x })),
  ...hl().L.map(h => ({ k: 'hlas' as const, id: h.id, x: h.x })),
  { k: 'moskva', id: 'moskva', x: MOSKVA_X }
];
/** Kousek stupnice, na kterém je něco slyšet, a jeho střed, kde jehla sama dosedne. */
export const CHYT = 1.3;
export const DOSED = 0.7;
/** Co je u jehly a jak přesně na tom jehla stojí: 1 = dosedla, 0 = už jen šum. */
export function uJehly(x: number, L = stupnice()): { b: Bod; p: number } | null {
  let n: Bod | null = null;
  for (const b of L) if (!n || Math.abs(b.x - x) < Math.abs(n.x - x)) n = b;
  const d = n ? Math.abs(n.x - x) : 9;
  return n && d < CHYT ? { b: n, p: clamp((CHYT - d) / (CHYT - 0.2), 0, 1) } : null;
}
/** Jak silně je to slyšet (0–1), když jehla stojí přesně. Moskva je slyšet vždycky aspoň trochu. */
export function silaBodu(G: Hra, b: Bod): number {
  if (b.k === 'stanice') return signal(G, b.id).s;
  if (b.k === 'moskva') return Math.max(0.35, sig('moskva'));
  const h = hl().L.find(q => q.id === b.id);
  return h ? sigH(h) : 0;
}
/** Jak čistě je kraj slyšet (0–1) a proč. */
export function signal(G: Hra, k: string): { s: number; km: number; rad: [string, string, number?][] } {
  const km = kmM(S.city, HLAVNI[k]),
    v = tady(G, 'vysilacka'),
    noc = tma(),
    svit = sviti(HLAVNI[k]),
    stoz = stozarKm(),
    oprav = hl().pre.includes(k),
    // lepší rádio slyší líp všechno: hlasy i stanice
    lepsi = hl().dosah,
    dosah = (620 + v * 430 + stoz + lepsi) * (1 + noc * 0.55) * (svit || oprav ? 1.6 : 1) * (1 - storm() * 0.35),
    s = zmlkla(k) ? 0 : vysilac() ? 1 : clamp(Math.max(1.25 - km / dosah, cityS().kraj === k ? 0.72 - storm() * 0.3 : 0), 0, 1),
    rad: [string, string, number?][] = [['daleko', Math.round(km) + ' km']];
  if (vysilac()) rad.push(['vlastní vysílač', 'slyší všechno', 1]);
  if (noc > 0.5) rad.push(['v noci', 'dál', 1]);
  if (svit) rad.push(['město svítí', 'silnější', 1]);
  else if (oprav) rad.push(['opravený vysílač', 'silnější', 1]);
  if (v) rad.push(['tvoje anténa', '+' + v * 430 + ' km', 1]);
  if (stoz) rad.push(['tvůj stožár', '+' + stoz + ' km', 1]);
  if (lepsi) rad.push(['lepší rádio', '+' + lepsi + ' km', 1]);
  if (storm() > 0.2) rad.push(['vánice', 'ruší', -1]);
  return { s, km, rad };
}
/** První zachycení stanice: do sbírky, jednou za hru. */
export function zachyt(G: Hra, k: string): boolean {
  const L = (S.stanice ||= []);
  if (L.includes(k)) return false;
  L.push(k);
  G.xp(20);
  zapis('radio', 'Na stupnici: ' + STANICE[k].cs);
  // Moskva se do celého Svazu nepočítá
  if (k !== 'moskva' && KRAJE_SVAZU.every(q => L.includes(q.id))) {
    G.xp(280);
    G.ui.banner('Celý Svaz na stupnici', '14 stanic');
  }
  return true;
}
/** Zprávy: ceny ve třech městech kraje a co se tam stalo. Každá stanice jednou denně. */
export const zpravyDnes = (k: string) => dnes('stanice:' + k) > 0;
export function zpravy(G: Hra, k: string): string {
  G.pass(15);
  // kdo u přijímače padl, ten zprávy nedoposlouchal
  if (G.poSmrti()) return '';
  pouzij('stanice:' + k);
  const jine = R.shuf(CITIES.filter(c => c.kraj === k && c.id !== HLAVNI[k]).map(c => c.id)).slice(0, 2);
  for (const m of [HLAVNI[k], ...jine]) zapisCeny(m);
  dejUc('hudba', 180);
  G.ui.hud();
  G.save();
  return zpravaKraje(k) || 'Dnešní ceny ' + KRAJ[k].v;
}
/** Hlídá, jestli má stanice puštěná do pozadí ještě z čeho hrát, a doladí sílu podle místa. U otevřeného přijímače to dělá on sám. */
export function hlidejRadio(G: Hra) {
  const h = audio.hraje;
  if (!h || G.ui.cur === 'radio') return;
  if (h.co === 'kazeta') {
    if (!prehravac(G)) audio.kazeta(null);
    return;
  }
  if (!prijimac(G)) return void audio.stanice(null);
  if (tichyDum(G)) {
    audio.stanice(null);
    G.ui.toast('Ticho! Rádio je vypnuté', 'quiet');
    return;
  }
  audio.stanice(h.id, signal(G, h.id).s);
}
