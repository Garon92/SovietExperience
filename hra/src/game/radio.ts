// Rádio: co je odkud slyšet a k čemu to je. V noci a z rozsvícených měst se vlny nesou dál.
import type { Hra } from './base';
import { S, cityS, clamp, dnes, has, pouzij, storm, sviti } from '../core/state';
import { R } from '../core/rng';
import { HLAVNI } from '../data/moc';
import { STANICE } from '../data/radio';
import { CITIES } from '../data/cities';
import { KRAJ } from '../data/kraje';
import { kmM } from './doprava';
import { autaTu, zapisCeny, zpravaKraje } from './obchod';
import { dejUc } from './ucinky';
import { zapis } from './denik';
import { tma } from './nebe';
import { audio } from '../audio/audio';

const vysilac = () => !!S.moc?.st.some(q => q.id === 'vysilac' && q.hotovo);
/** Z čeho se dá poslouchat: rádio v batohu, doma i vysílačka nebo rádio ve skladu, na cestě to v autě. */
export const prijimac = (G: Hra) =>
  has(S.inv, 'radio') > 0 ||
  (G.isHome() && (has(S.store, 'radio') > 0 || (cityS().stations.vysilacka || 0) > 0)) ||
  (!G.floor && autaTu().some(a => a.up.includes('radio')));
export const prehravac = (G: Hra) => has(S.inv, 'magnetofon') > 0 || (G.isHome() && has(S.store, 'magnetofon') > 0);
/** Jak čistě je kraj slyšet (0–1) a proč. */
export function signal(G: Hra, k: string): { s: number; km: number; rad: [string, string, number?][] } {
  const km = kmM(S.city, HLAVNI[k]),
    v = G.isHome() ? cityS().stations.vysilacka || 0 : 0,
    noc = tma(),
    svit = sviti(HLAVNI[k]),
    dosah = (620 + v * 430) * (1 + noc * 0.55) * (svit ? 1.6 : 1) * (1 - storm() * 0.35),
    s = vysilac() ? 1 : clamp(Math.max(1.25 - km / dosah, cityS().kraj === k ? 0.72 - storm() * 0.3 : 0), 0, 1),
    rad: [string, string, number?][] = [['daleko', Math.round(km) + ' km']];
  if (vysilac()) rad.push(['vlastní vysílač', 'slyší všechno', 1]);
  if (noc > 0.5) rad.push(['v noci', 'dál', 1]);
  if (svit) rad.push(['město svítí', 'silnější', 1]);
  if (v) rad.push(['tvoje anténa', '+' + v * 430 + ' km', 1]);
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
  if (L.length === 14) {
    G.xp(280);
    G.ui.banner('Celý Svaz na stupnici', '14 stanic');
  }
  return true;
}
/** Zprávy: ceny ve třech městech kraje a co se tam stalo. Každá stanice jednou denně. */
export const zpravyDnes = (k: string) => dnes('stanice:' + k) > 0;
export function zpravy(G: Hra, k: string): string {
  pouzij('stanice:' + k);
  const jine = R.shuf(CITIES.filter(c => c.kraj === k && c.id !== HLAVNI[k]).map(c => c.id)).slice(0, 2);
  for (const m of [HLAVNI[k], ...jine]) zapisCeny(m);
  G.pass(15);
  dejUc('hudba', 180);
  G.ui.hud();
  G.save();
  return zpravaKraje(k) || 'Dnešní ceny ' + KRAJ[k].v;
}
/** Hlídá, jestli má ještě z čeho hrát, a doladí sílu podle místa. */
let sl = '';
export const ladim = (k: string, presnost = 1) => {
  sl = k;
  presne = presnost;
};
let presne = 1;
export function hlidejRadio(G: Hra) {
  const h = audio.hraje;
  if (!h) return;
  if (h.co === 'kazeta') {
    if (!prehravac(G)) audio.kazeta(null);
    return;
  }
  if (!prijimac(G)) {
    audio.stanice(null);
    sl = '';
    return;
  }
  const F = G.floor;
  if (F && !G.isHome() && G.house(F.b.id, F.sec).rules.includes('ticho')) {
    audio.stanice(null);
    G.ui.toast('Ticho! Rádio je vypnuté', 'quiet');
    return;
  }
  audio.stanice(h.id, signal(G, h.id).s * (sl === h.id ? presne : 1));
}
