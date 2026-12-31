// Výzkum: ústavy polykají výkresy. Tady se počítá, na čem se dělá, kolik zbývá a co je ve frontě. Bez oken a bez hry.
import { S, has, kopie, um, type Save } from '../core/state';
import { BARVY, STAVBY, TEZKE, UZEL, VYZKUM, Uzel, type Rec } from '../data/vyroba';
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
  Math.max(1, Math.ceil(u.n * (um('mecPlan') ? 0.67 : 1) * (S.a.roz >= 10 ? 0.5 : 1) * vyzkumV() * (u.nek ? 1.5 ** stupenN(u.id) : 1) - 1e-6));
export const hotovoD = (u: Uzel) => S.vyzP?.[u.id] || 0;
/** Uzel cizího kraje čeká, až hráč jeho věc poprvé podrží v ruce. */
export const cekaVec = (id: string) => id.startsWith('k_') && !maVyz(id) && S.krj?.[id.slice(2)] == null;
export const otevreny = (u: Uzel) => (!!u.nek || !maVyz(u.id)) && u.po.every(maVyz) && !cekaVec(u.id);
export const cil = (): Uzel | undefined => (S.vyzT ? UZEL[S.vyzT] : undefined);
/** Co všechno se musí vyzkoumat dřív, od prvního. */
export function cesta(id: string): string[] {
  const o: string[] = [],
    kde = new Set<string>(),
    // kolik výkresů které barvy si už řekly výzkumy, které přijdou na řadu dřív
    chce: Record<string, number> = {},
    ber = (u: Uzel) => {
      for (const i of barvy(u)) chce[i] = (chce[i] || 0) + Math.max(0, davek(u) - hotovoD(u));
    },
    ceka = [S.vyzT, ...(S.vyzF || [])].filter(x => x && x !== id) as string[];
  for (const x of ceka) if (UZEL[x]) ber(UZEL[x]);
  const jdi = (id: string) => {
    const u = UZEL[id];
    if (!u || kde.has(id) || (maVyz(id) && !u.nek)) return;
    kde.add(id);
    for (const p of u.po) if (!maVyz(p)) jdi(p);
    if (!ceka.includes(id)) ber(u);
    // barva, kterou Kreslírna ještě neumí a v zásobách jí není dost
    for (const i of barvy(u)) if (chce[i] > has(S.store, i)) for (const p of proBarvu(i)) jdi(p);
    o.push(id);
  };
  jdi(id);
  return o;
}
const DELA = new Map<string, [string, Rec][]>();
/** Čím vším se dá věc doma vyrobit: stroj a jeho recept. */
function dela(i: string) {
  if (!DELA.size)
    for (const [k, d] of Object.entries(STAVBY))
      for (const r of d!.recs || []) DELA.set(r.out, [...(DELA.get(r.out) || []), [k, r] as [string, Rec]]);
  return DELA.get(i) || [];
}
/** Co je potřeba vyzkoumat, aby věc šla vyrobit: u nejkratší cesty. Prázdné = už to jde, nebo to doma nevzniká. */
function proVec(i: string): string[] {
  let naj: string[] | undefined;
  for (const [k, r] of dela(i)) {
    const stroj = VYZKUM.find(u => u.d.includes(k as never))?.id,
      L = [stroj, r.v, TEZKE.includes(i) ? 'tezke' : ''].filter(x => x && !maVyz(x)) as string[];
    // kus z cizího kraje se naplánovat nedá
    if (r.kr || L.some(x => x.startsWith('k_'))) continue;
    if (!naj || L.length < naj.length) naj = L;
  }
  return naj || [];
}
/** Které výzkumy chybí, aby Kreslírna uměla tuhle barvu: její recept a to, z čeho kreslí. */
export function proBarvu(i: string): string[] {
  const r = dela(i).find(([k]) => k === 'kreslirna')?.[1];
  return r ? [...new Set([...proVec(i), ...r.in.flatMap(([a]) => proVec(a))])] : [];
}
/** Barvy, které chce výzkum na řadě, Kreslírna je neumí a v zásobách ani v ústavech nejsou: [barva, co vyzkoumat]. */
export function slepeBarvy(u = cil()): [string, string][] {
  if (!u) return [];
  return barvy(u).flatMap(i => {
    const L = proBarvu(i).filter(x => x !== u.id);
    return L.length ? [[i, L[0]] as [string, string]] : [];
  });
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
/** Předřadí výzkum i s tím, co mu chybí, před všechno ostatní. Na čem se dělalo, počká hned za ním. */
export function predrad(id: string): number {
  const L = cesta(id);
  if (!L.length || L.some(cekaVec)) return 0;
  S.vyzF = [...L, ...(S.vyzT ? [S.vyzT] : []), ...(S.vyzF || [])].filter((x, i, A) => A.indexOf(x) === i);
  S.vyzT = undefined;
  dalsi();
  udalost.zmena();
  return L.length;
}
/** Co z fronty by bez tohohle výzkumu nešlo: odejde z ní s ním. */
export function sNim(id: string): string[] {
  const pryc = new Set([id]);
  for (let n = 1; n;) {
    n = 0;
    for (const x of S.vyzF || [])
      if (!pryc.has(x) && UZEL[x]?.po.some(p => pryc.has(p) && !maVyz(p))) {
        pryc.add(x);
        n++;
      }
  }
  pryc.delete(id);
  return [...pryc];
}
/** Vyndá z fronty i to, co by bez něj nešlo. Vrátí, co odešlo s ním. */
export function vyndej(id: string): string[] {
  const L = sNim(id);
  if (S.vyzT === id) S.vyzT = undefined;
  S.vyzF = (S.vyzF || []).filter(x => x !== id && !L.includes(x));
  if (!S.vyzT) dalsi();
  udalost.zmena();
  return L;
}
/** Vrátí frontu, jak byla, než z ní hráč něco vyndal. Co se mezitím dokončilo, v ní už není. */
export function vratFrontu(z: { T?: string; F: string[] }) {
  S.vyzT = z.T;
  S.vyzF = [...z.F];
  srovnejVyzkum();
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
