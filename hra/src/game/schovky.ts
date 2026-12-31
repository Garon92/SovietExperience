import type { Box } from '../world/level';
import { type City, type St, S, add, it } from '../core/state';
import type { Game } from './game';
import { SCHOVKA, TIPY } from './adresa';
import { koristZ, zvlast } from './umim';

type Tip = City['tips'][number];
/** Kam by si to schoval ten, kdo tu bydlel: nejdřív to nejlepší místo. Do umyvadla pušku nikdo nedá. */
const KAM: Record<string, string[]> = {
  zbrane: ['bedna', 'truhla', 'satnik', 'kufr', 'postel', 'krabice', 'kuchyn'],
  leky: ['lekar', 'koupelna', 'satnik', 'kufr', 'krabice', 'kuchyn', 'postel'],
  zasoby: ['zasoby', 'kompoty', 'bedna', 'kuchyn', 'lednice', 'krabice', 'satnik', 'kufr', 'postel'],
  cennosti: ['truhla', 'satnik', 'kufr', 'knihy', 'kancelar', 'obyvak', 'postel', 'krabice', 'kuchyn']
};
/** Co ze skříní nic neschová, i když se do stejné zásuvky počítá. */
const NE = ['vesak', 'noviny_stoh', 'samovar_stolek', 'loutky', 'kufr_vysilac', 'gramofon', 'sedacka_auto'];
const jeTip = (t: Tip) => t.ic === 'crate' || t.ic === 'skull';
const byt = (k: string) => k.split('/');
/** Tip na byt, dokud si pro něj hráč nedošel. */
export const tipNa = (c: City, k: string) => c.tips.find(t => t.key === k && jeTip(t));

/** Schránka, ve které to je. Vybere se jednou a pak už se nehne, ať hráč prohledává byt odkudkoliv. */
export function skrysTipu(G: Game, t: Tip): Box | null {
  const F = G.floor,
    [b, s, f, n] = byt(t.key).map(Number);
  if (!F || F.b.id !== b || F.sec !== s || F.f !== f) return null;
  const L = F.lvl.boxes.filter(
      q => q.room != null && F.rooms[q.room]?.flat === n && !q.id.startsWith('pytel') && !q.id.startsWith('u:') && !zvlast(q)
    ),
    ma = L.find(q => q.id === t.kde);
  if (ma) return ma;
  const P = KAM[t.co || ''] || KAM.zasoby,
    rad = (q: Box) => {
      const i = NE.includes(q.kind as string) ? -1 : P.indexOf(q.tbl);
      // co už je otevřené, tam by to hráč našel
      return (i < 0 ? 50 : i) + (G.c.boxes[q.id] ? 100 : 0);
    },
    q = [...L].sort((x, y) => rad(x) - rad(y) || (x.id < y.id ? -1 : 1))[0];
  if (q) t.kde = q.id;
  return q || null;
}
/** Je v téhle schránce to, o čem hráč slyšel? */
export const tipVe = (G: Game, b: Box): Tip | undefined =>
  G.floor && b.room != null ? G.c.tips.find(t => jeTip(t) && skrysTipu(G, t)?.id === b.id) : undefined;
/** „tušonka, 3× sušenky a další 2“ */
export const vyjmenuj = (L: St[]) =>
  L.slice(0, 3)
    .map(s => (s.n > 1 ? s.n + '× ' : '') + it(s).cs.toLowerCase())
    .join(', ') + (L.length > 3 ? ` a další ${L.length - 3}` : '');
const obsah = (G: Game, t: Tip): St[] => (t.bad ? [] : koristZ(G, TIPY[t.co || '']?.[1] || 'zasoby', 3));
const pryc = (c: City, t: Tip) => (c.tips = c.tips.filter(q => q !== t));
/** Hráč otevřel tu pravou: buď tam opravdu něco je, nebo mu někdo lhal. */
export function vyberTip(G: Game, b: Box, L: St[]) {
  const t = tipVe(G, b);
  if (!t) return;
  pryc(G.c, t);
  const D = obsah(G, t);
  if (!D.length) return void G.ui.toast('Tip byl lež. Nic zvláštního tu není', 'x', -1);
  for (const s of D) add(L, { ...s });
  G.ui.toast('Tip seděl: ' + vyjmenuj(D), 'check', 2);
}
/** V bytě není jediná skříň: věci leží v díře ve zdi. */
export function tipBezSkrine(G: Game, k: string) {
  const t = tipNa(G.c, k);
  if (!t || skrysTipu(G, t)) return;
  pryc(G.c, t);
  const D = obsah(G, t);
  if (D.length) G.drop(G.me.x, G.me.z, D, SCHOVKA);
  else G.ui.toast('Tip byl lež. Nic zvláštního tu není', 'x', -1);
}
/** Do bytu se schovkou se hráč nastěhoval: co v ní bylo, je ve skladu. Vrátí, co přibylo. */
export function tipyDoma(G: Game): St[] {
  const o: St[] = [];
  for (const t of G.c.tips.filter(t => jeTip(t) && G.c.own.includes(t.key))) {
    pryc(G.c, t);
    for (const s of obsah(G, t)) (add(S.store, { ...s }), add(o, { ...s }));
  }
  return o;
}
