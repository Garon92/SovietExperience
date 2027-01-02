// Co kus výstroje opravdu udělá: kolik záření zastaví a jak často se zasekne. Stejně počítá hra, karta věci i rada, co si obléct.
import { S, St, clamp, has, it, temp, um } from '../core/state';
import { plnovous } from './tvar';
import type { Item } from '../data/items';

/** Kolik procent rán skončí jen cvaknutím: zanedbaná zbraň selhává, venku v mrazu víc. */
export function zasekne(w: St, venku = false): number {
  const d = it(w);
  if (!d.ammo) return 0;
  return clamp(Math.max(0, (w.o || 0) - 45) * 0.6 + (venku && temp() < -18 ? Math.max(0, 8 - (d.mz ?? 5)) * 1.7 : 0) + (d.jam || 0), 0, 100);
}
/** Kolik akcí stojí v boji přebití. */
/** Kolik akcí stojí hráče jedna rána touhle zbraní. Silný se s těžkou rozmáchne o akci levněji; totéž platí v boji, na kartě i v dílně. Parťák má cenu základní. */
export const akciNaRanu = (d: Item): number => Math.max(1, (d.ap || 1) - (S.a.sil >= 6 && (d.ap || 0) >= 6 && !d.ammo ? 1 : 0));
export const prebitAp = () => (um('strNabij') ? 0 : 2);
/** O kolik víc pustí plynovka přes plnovous. */
export const POD_VOUSY = 0.2;
/** Jaký díl záření projde tím, co má kdo na obličeji. Plynovka bez filtru zastaví jen půlku, šátek pětinu. */
export function pustiMaska(s: St | undefined, filtr = true): number {
  if (!s) return 1;
  const zbyde = 1 - clamp(it(s).ochr || 0, 0, 100) / 100;
  if (s.i !== 'gp5') return 0.8 * zbyde;
  return filtr ? clamp(zbyde + (plnovous() ? POD_VOUSY : 0), 0, 0.5) : 0.5;
}
/** Má plynovka čím čistit? */
export const jeFiltr = () => (S.filt || 0) > 0 || has(S.inv, 'filtr') > 0;
/** Kolik procent záření kus zastaví právě teď. */
export const ochranaKusu = (s: St): number =>
  it(s).slot === 'oblicej' ? Math.round((1 - pustiMaska(s, jeFiltr())) * 100) : clamp(it(s).ochr || 0, 0, 100);
