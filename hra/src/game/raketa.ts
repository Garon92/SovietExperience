// Kosmodrom: co se přiveze na rampu, start a co družice nechá dole.
import type { Hra } from './base';
import { S, add, mk, stat } from '../core/state';
import { obecM } from '../data/mista';
import { DRUZICE, MAX_DRUZ, START, MAPY, rampaTxt } from '../data/raketa';
import type { DruzId } from '../data/raketa';
import { bezSverenych } from './obchod';
import { zPoRuky } from './doprava';
import { dohotov } from './vyzkum';
import { skladDoma } from './svet';
import { frakce } from './moc';
import { vyfotZvrchu } from './snimek';
import { zapis } from './denik';
import { povest } from './rezie';
import { cvic } from './vyvoj';
import { audio } from '../audio/audio';
/** Hotová rampa, pokud ji hráč má. */
export const rampaS = () => S.moc.st.find(x => x.id === 'kosmodrom' && x.hotovo);
export const rak = () => (S.moc.rak ||= { dano: {}, n: 0, dru: {} });
/** Stojí hráč ve městě s rampou? */
export const uRampy = () => !!rampaS() && obecM(S.city) === rampaS()!.m;
export const chybi = (i: string, n: number) => Math.max(0, n - (rak().dano[i] || 0));
export const nalozeno = () => START.every(([i, n]) => !chybi(i, n));
/** Kolik dílů rakety na rampě stojí. */
export const dilu = () => Math.min(START[0][1], S.moc?.rak?.dano.dil_rak || 0);
/** Srovná rampu ve městě s tím, kolik dílů rakety na ní je. */
export function ukazRaketu(G: Hra, n = dilu()) {
  const p = G.city.props.find(p => (p.k as string) === 'rampa' && !p.off),
    t = rampaTxt(n);
  if (!p || p.txt === t) return p;
  p.txt = t;
  G.view.rechunk(p);
  return p;
}
/** Přiveze na rampu, co je po ruce. Vrátí, kolik kusů to bylo. */
export function navezRaketu(G: Hra): number {
  if (!uRampy()) return 0;
  const q = rak(),
    // zkušenost je za raketu, ne za každé kliknutí: dovézt ji najednou i po kusech dá stejně
    prvni = !Object.values(q.dano).some(n => n > 0);
  let k = 0;
  for (const [i, n] of START) {
    const m = Math.min(chybi(i, n), bezSverenych(i));
    if (m <= 0) continue;
    zPoRuky(i, m);
    q.dano[i] = (q.dano[i] || 0) + m;
    k += m;
  }
  if (!k) return 0;
  if (prvni) cvic('mec', 30, 'raketa');
  audio.sfx(nalozeno() ? 'build' : 'place');
  ukazRaketu(G);
  G.save();
  return k;
}
export const druhu = (id: DruzId) => rak().dru[id] || 0;
/** Odečte náklad a připíše, co start přinesl. Film se pouští až potom, aby o start nešlo přijít. */
export function odpal(G: Hra, id: DruzId): { n: number; stupen: number } | null {
  if (!uRampy() || !nalozeno()) return null;
  const q = rak(),
    d = DRUZICE.find(x => x.id === id)!;
  q.dano = {};
  q.n++;
  if (druhu(id) < MAX_DRUZ) q.dru[id] = druhu(id) + 1;
  stat('starty');
  add(skladDoma(), mk('v_hvez', MAPY));
  G.xp(q.n === 1 ? 2500 : 700);
  povest('k', q.n === 1 ? 15 : 4);
  frakce(G, 'vedci', q.n === 1 ? 20 : 8);
  // vědecká družice zlevní i to, co se právě zkoumá: co už je hotové, je hotové hned
  dohotov();
  vyfotZvrchu();
  zapis('raketa', `Start ${q.n}: ${d.cs.toLowerCase()} družice`);
  G.checkGoals();
  G.save();
  return { n: q.n, stupen: druhu(id) };
}
