// Výzkum: ústavy polykají výkresy. Tady se počítá, na čem se dělá, kolik zbývá a co je ve frontě. Bez oken a bez hry.
import { S, kopie, um, type Save } from '../core/state';
import { BARVY, UZEL, Uzel } from '../data/vyroba';
import { vyzkumV } from './vliv';
export const maVyz = (id: string) => S.vyz.includes(id);
/** Kolikátý stupeň má výzkum bez konce. */
export const stupenN = (id: string) => S.vyzN?.[id] || 0;
/** O kolik víc dává výzkum bez konce: 0,2 = o pětinu. */
export const silaN = (id: string) => (stupenN(id) * (UZEL[id]?.nek || 0)) / 100;
const BA = new Map<string, string[]>();
/** Které výkresy chce jedna dávka. */
export const barvy = (u: Uzel): string[] => {
  let L = BA.get(u.b);
  if (!L) BA.set(u.b, (L = [...u.b].map(x => BARVY[x])));
  return L;
};
/** Kolik dávek uzel stojí. Mechanik, chytrá hlava a přátelé vědců platí míň; výzkum bez konce pokaždé o polovinu víc. */
export const davek = (u: Uzel) =>
  Math.max(1, Math.ceil(u.n * (um('mecPlan') ? 0.8 : 1) * (S.a.roz >= 10 ? 0.5 : 1) * vyzkumV() * (u.nek ? 1.5 ** stupenN(u.id) : 1) - 1e-6));
export const hotovoD = (u: Uzel) => S.vyzP?.[u.id] || 0;
/** Uzel cizího kraje čeká, až hráč jeho věc poprvé podrží v ruce. */
export const cekaVec = (id: string) => id.startsWith('k_') && !maVyz(id) && S.krj?.[id.slice(2)] == null;
export const otevreny = (u: Uzel) => (!!u.nek || !maVyz(u.id)) && u.po.every(maVyz) && !cekaVec(u.id);
export const cil = (): Uzel | undefined => (S.vyzT ? UZEL[S.vyzT] : undefined);
/** Co všechno se musí vyzkoumat dřív, od prvního. */
export function cesta(id: string, o: string[] = []): string[] {
  const u = UZEL[id];
  if (!u || o.includes(id) || (maVyz(id) && !u.nek)) return o;
  for (const p of u.po) if (!maVyz(p)) cesta(p, o);
  o.push(id);
  return o;
}
/** Na čem se už pracovat nemá: hotové jednorázové uzly zmizí z cíle, z fronty i z rozdělaných. Nic se za ně nepřipíše. */
export function srovnejVyzkum(s: Save = S) {
  const hotove = (id: string) => s.vyz.includes(id) && !UZEL[id]?.nek;
  if (s.vyzF) s.vyzF = s.vyzF.filter(id => !hotove(id));
  for (const id of Object.keys(s.vyzP || {})) if (hotove(id)) delete s.vyzP![id];
  if (!s.vyzT || !hotove(s.vyzT)) return;
  const i = (s.vyzF || []).findIndex(id => UZEL[id]?.po.every(p => s.vyz.includes(p)) && !(id.startsWith('k_') && s.krj?.[id.slice(2)] == null));
  s.vyzT = i < 0 ? undefined : s.vyzF!.splice(i, 1)[0];
}
/** Hra na dokončený výzkum zareaguje: hláška, zkušenosti, přepočet dvora. */
export const udalost = { hotovo: (_u: Uzel) => {}, zmena: () => {} };
/** Dá uzel do fronty i se vším, co mu chybí. Vrací, kolik uzlů přibylo. */
export function zarad(id: string): number {
  if (cesta(id).some(cekaVec)) return 0;
  const F = (S.vyzF ||= []),
    L = cesta(id).filter(x => x !== S.vyzT && !F.includes(x));
  F.push(...L);
  if (!S.vyzT) dalsi();
  udalost.zmena();
  return L.length;
}
/** Začne hned, co bylo rozdělané, půjde do fronty jako další. */
export function zacni(id: string): boolean {
  const u = UZEL[id];
  if (!u || !otevreny(u) || S.vyzT === id) return false;
  const F = (S.vyzF ||= []);
  S.vyzF = F.filter(x => x !== id);
  if (S.vyzT) S.vyzF.unshift(S.vyzT);
  S.vyzT = id;
  udalost.zmena();
  return true;
}
/** Vyndá z fronty i to, co by bez něj nešlo. */
export function vyndej(id: string) {
  const pryc = new Set([id]);
  if (S.vyzT === id) S.vyzT = undefined;
  for (let n = 1; n;) {
    n = 0;
    for (const x of S.vyzF || [])
      if (!pryc.has(x) && UZEL[x]?.po.some(p => pryc.has(p) && !maVyz(p))) {
        pryc.add(x);
        n++;
      }
  }
  S.vyzF = (S.vyzF || []).filter(x => !pryc.has(x));
  if (!S.vyzT) dalsi();
  udalost.zmena();
}
function dalsi() {
  const F = (S.vyzF ||= []);
  for (let i = 0; i < F.length; i++) {
    const u = UZEL[F[i]];
    if (u && otevreny(u)) {
      S.vyzT = u.id;
      F.splice(i, 1);
      return;
    }
  }
}
export function dokonci(u: Uzel) {
  if (S.vyzP) delete S.vyzP[u.id];
  if (u.nek) (S.vyzN ||= {})[u.id] = stupenN(u.id) + 1;
  else if (!maVyz(u.id)) S.vyz.push(u.id);
  S.vyzF = (S.vyzF || []).filter(x => x !== u.id);
  if (S.vyzT === u.id) {
    S.vyzT = undefined;
    dalsi();
    // co nemá konec, jede dál, ať ústavy nestojí
    if (!S.vyzT && u.nek) S.vyzT = u.id;
  }
  udalost.hotovo(u);
}
/** Výzkum mohl zlevnit, nebo se začal už skoro hotový: co má dávek dost, je hotové hned. */
export function dohotov() {
  for (let n = 0; n < 40 && !kopie; n++) {
    // i to, co hráč rozdělal a odložil: karta nesmí hlásit víc dávek, než kolik jich je potřeba
    const c = cil(),
      u = [c, ...Object.keys(S.vyzP || {}).map(id => UZEL[id])].find(
        u => u && hotovoD(u) > 0 && hotovoD(u) >= davek(u) - 1e-6 && (u === c || otevreny(u))
      );
    if (!u) return;
    dokonci(u);
  }
}
/** Ústav dokončil n dávek. */
export function pridejDavky(n: number) {
  const u = cil();
  if (!u || n <= 0 || kopie) return;
  const P = (S.vyzP ||= {});
  P[u.id] = (P[u.id] || 0) + n;
  if (P[u.id] >= davek(u) - 1e-6) dokonci(u);
}
