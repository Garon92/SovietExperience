// POZOR, PROZRAZUJE: kdy se pán kraje ozve sám od sebe: poprvé, když se mu v kraji rozsvítí, když si jde pro město a když už by radši mluvil.
import type { Hra } from './base';
import { S, hour, pan } from '../core/state';
import { MESTO } from '../data/cities';
import { SEFOVE } from '../data/nepratele';
import { hrozba, nocT } from './tma';
import { chceMluvit, pamet, panDomova, smiMluvit, vratCekajici, veta } from './pani';
import { panHlas, panMluvi } from '../ui/panhlas';
import { ranniVykupne } from './tahy';
import { oddech } from './oddech';

/** V jeho kraji se rozsvítilo: pán kraje to vidí z okna a neodpustí si to. */
export function panOSvetle(G: Hra, m: string, za = 5200) {
  const k = MESTO[m]?.kraj || '';
  if (!SEFOVE[k] || pan(k) || !smiMluvit(k)) return;
  setTimeout(() => G.mode === 'volno' && !G.ui.cur && !G.F && !pan(k) && panHlas(G, k, veta(k, 'svetlo'), 'zle'), za);
}
const rekl = (k: string) => {
  const d = (S.neklid ||= { d: {} }).d;
  if (d[k] !== undefined) return true;
  d[k] = nocT();
  return false;
};
/** Jednou za vteřinu: pán se ozve poprvé, uzná hráče, nebo chce výkupné. Mluví nejvýš jednou za noc a nikdy přes jiné okno. */
export function krokPana(G: Hra) {
  if (G.mode !== 'volno' || G.lock || G.ui.cur || G.rd || G.F || panMluvi() || !oddech()) return;
  // večer té noci, kdy si někdo jde pro město na okraji světla: ozve se, ať je hráč kdekoliv, kde hraje rádio
  const o = hrozba();
  if (o && !o.hl && o.n === nocT() && hour() >= 18 && hour() < 22 && !G.city.vlastni && smiMluvit(o.k)) {
    o.hl = 1;
    return panHlas(G, o.k, veta(o.k, 'mesto'), 'zle');
  }
  if (!G.isHome()) return;
  const k = panDomova(),
    h = hour();
  // čemu doba vypršela, to už nikdo nedrží: hráč je doma, tak se to vrátí hned, ne až o půlnoci
  for (const t of vratCekajici(G)) G.ui.toast(t, 'home', 1);
  if (h >= 7 && h < 13) ranniVykupne(G);
  if (!k) return;
  const P = pamet(k);
  // první večer se světlem v okně: někdo si toho všiml
  if (!P.n && h >= 19 && h < 23 && smiMluvit(k) && !rekl('prvni:' + k)) return panHlas(G, k, veta(k, 'prvni'), 'klid');
  if (h >= 16 && h < 21 && chceMluvit(k) && smiMluvit(k) && !rekl('ucta:' + k)) panHlas(G, k, veta(k, 'ucta'), 'klid');
}
