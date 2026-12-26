// Okna, která se otevírají sama, nechodí hned po sobě: po příhodě, zprávách nebo nové úrovni má hráč chvíli klid.
import { SPD } from './units';
/** Okna, která si hráč neotevřel sám. */
const SAMA = ['event', 'news', 'captured', 'level', 'rules', 'pohled'];
/** Jak dlouho je pak klid (skutečné milisekundy). */
export const KLID = 12000;
/** Co hráč musí stihnout přečíst: svět i jeho postava zatím počkají a okno smí zavřít jen on. */
export const cteSe = (k: string) => k === 'news' || k === 'captured' || k === 'level';
let zhaslo = -1e9;
/** Zavřelo se okno `k`. */
export function zavreno(k: string) {
  if (SAMA.includes(k)) zhaslo = performance.now();
}
/** Smí se teď něco otevřít samo od sebe? */
export const oddech = () => !!SPD.sim || performance.now() - zhaslo > KLID;
