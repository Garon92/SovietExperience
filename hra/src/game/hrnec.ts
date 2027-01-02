// Vaření v hrnci: na čem, z čeho, kolik porcí a co jídlo udělá, až ho někdo sní.
import { naVlaku, sytiV } from './souprava';
import { jdeTopit, kolikVareni, zatop } from './stanice';
import { odpracuj, stranou } from './prace';
import { jedlici } from './domov';
import { naVareni } from './paluba';
import type { Hra } from './base';
import { nemocV } from './vliv';
import {
  S,
  St,
  it,
  add,
  has,
  kPraci,
  volne,
  spend,
  um,
  povol,
  clamp,
  stat,
  maJm,
  mod,
  dayN,
  dnes,
  radsiNe,
  svoje,
  take,
  pouzij,
  stranka,
  mk,
  cityS,
  obdobi
} from '../core/state';
import { sezona } from '../world/sezona';
import { ITEMS } from '../data/items';
import { BRECKA, coZToho, doHrnce, JIDLA, Jidlo, receptZ, sedi } from '../data/kuchyne';
import { UCINKY } from '../data/ucinky';
import { audio } from '../audio/audio';
import { hash, R } from '../core/rng';
import type { Clovek } from '../core/state';
import { RUKOPIS, U_STOLU } from '../data/vzpominky';
import { misto } from '../data/mista';
import { zapis } from './denik';
import { veta } from './lide';
import { cvic } from './vyvoj';
import { chranen, dejUc, zrusUc } from './ucinky';
/** Účinky jídla se nesčítají: platí poslední jídlo. */
const Z_JIDLA = ['maso', 'koren', 'zrno', 'koreni', 'ryba', 'sladke', 'borsc', 'hostina'];
/** Na čem se dá vařit: kamna doma, oheň v sudu, nebo lihový vařič. */
export function ohen(G: Hra): 'kamna' | 'sud' | 'varic' | '' {
  if (jdeTopit(G)) return 'kamna';
  if (G.fireNear()) return 'sud';
  if (has(S.inv, 'varic')) return 'varic';
  return '';
}
/** Proč teď nejde uvařit čaj; '' = jde. Voda se ohřeje na všem, na čem jídlo, a navíc v samovaru a u toho, kdo tu bydlí. */
export function procNeCaj(G: Hra, uNej = false): string {
  if (uNej || naVlaku() || ohen(G) || has(S.inv, 'samovar') || (G.isHome() && has(S.store, 'samovar'))) return '';
  return G.isHome() ? 'není čím topit' : 'chce to oheň nebo vařič';
}
/** Kolik dávek půjde uvařit za sebou a kolik minut to zabere. V kamnech, dokud je čím topit, pak se dovaří na vařiči. */
export function davky(G: Hra, max: number): { n: number; min: number; kamna: number } {
  const na = ohen(G);
  if (na !== 'kamna') return { n: na ? max : 0, min: na ? max * 30 : 0, kamna: 0 };
  const k = kolikVareni(G as any, max),
    n = has(S.inv, 'varic') ? max : k;
  return { n, min: k * 20 + (n - k) * 30, kamna: k };
}
/** Venku leží sníh, který jde rozpustit. */
export const jeSnih = () => sezona(cityS()?.kraj || 'sever', obdobi()).snih > 0.04;
/** Kastrol sněhu z ulice: jedna láhev vody. */
export function rozpustSnih(G: Hra): boolean {
  const na = ohen(G);
  if (G.poSmrti() || !na || !jeSnih() || (na === 'kamna' && !zatop(G)) || !odpracuj(G, na === 'kamna' ? 20 : 30)) return false;
  add(S.inv, mk('voda', 1));
  audio.sfx('steam');
  stat('snih');
  G.checkGoals();
  return true;
}
/** Kolik kusů jde do hrnce. Náklad svěřený na převoz se nevaří a sekera se nerozvaří, ta může být jakákoliv. */
const kVareni = (Q: St[][], i: string) =>
  Q.reduce((a, L) => a + (i === 'sekera' ? L.reduce((b, s) => b + (s.i === i ? s.n : 0), 0) : kPraci(L, i)), 0);
/** Z čeho jde uvařit. `c` = tolik kusů tu leží svěřených: vidět jsou, ale do hrnce nejdou. */
export const zasoby = (G: Hra): { i: string; n: number; c: number }[] => {
  const Q = G.isHome() ? [S.inv, S.store] : [S.inv],
    M = new Map<string, [number, number]>();
  for (const i of new Set(Q.flat().map(s => s.i)))
    if (doHrnce(i) && i !== 'esus') {
      const n = kVareni(Q, i),
        c = i === 'sekera' ? 0 : Q.reduce((a, L) => a + volne(L, i), 0) - n;
      if (n > 0 || c > 0) M.set(i, [n, c]);
    }
  const P = ['maso', 'ryba', 'koren', 'zrno', 'tuk', 'koreni', 'sladke', 'alkohol'];
  return [...M]
    .map(([i, [n, c]]) => ({ i, n, c }))
    .sort((a, b) => P.indexOf(ITEMS[a.i].druh || 'z') - P.indexOf(ITEMS[b.i].druh || 'z') || a.i.localeCompare(b.i));
};
/** Z čeho doma jde uvařit právě tohle jídlo. Kaviár je taky ryba, ale s moukou by z něj byly bliny: hledá se, co opravdu vyjde. Na zamčené se sáhne, jen když to celé z ničeho jiného nevyjde. */
export function slozky(j: Jidlo, Z: { i: string; n: number }[]): string[] | null {
  const volne = Z.filter(z => !S.zamky?.includes(z.i));
  return zCeho(j, volne) || (volne.length < Z.length ? zCeho(j, [...volne, ...Z.filter(z => !volne.includes(z))]) : null);
}
function zCeho(j: Jidlo, P: { i: string; n: number }[]): string[] | null {
  const T = j.z.filter(t => t !== '*');
  const dal = (V: string[]): string[] | null => {
    if (V.length === T.length) return coZToho(V)?.id === j.id ? V : null;
    for (const z of P)
      if (sedi(T[V.length], z.i) && z.n > V.filter(i => i === z.i).length) {
        const r = dal([...V, z.i]);
        if (r) return r;
      }
    return null;
  };
  return dal([]);
}
export const porci = (n: number) => (um('varTri') ? 4 : S.dov.var >= 30 ? 2 : 1) + (n > 2 ? 1 : 0) + (maJm('nevadi') ? 1 : 0);
/** Kolik zasytí jedna porce: podle toho, co do hrnce přišlo a na kolik porcí se to rozdělí. */
const vPorci = (j: Jidlo, X: string[], p = porci(X.length)) =>
  Math.round((X.reduce((a, i) => a + (ITEMS[i].food || 0), 0) * 1.25) / Math.max(1, p * 0.75) + j.food);
/** Z čeho se to vaří nejspíš, když suroviny zrovna nejsou po ruce. */
const obvykle = (j: Jidlo) =>
  j.z
    .filter(t => t !== '*')
    .map(t => (t[0] === '=' ? t.slice(1).split('/')[0] : Object.keys(ITEMS).find(i => t.split('/').includes(ITEMS[i].druh || '')) || 'voda'));
/** Jedna porce, jaká z receptu vyjde: podle ní je vidět, co jídlo udělá, ještě než se uvaří. */
export const porceZ = (j: Jidlo, X?: string[] | null): St => ({ i: 'esus', n: 1, u: [j.id, String(vPorci(j, X?.length ? X : obvykle(j)))] });
/** Uvaří totéž `k`× po sobě. Suroviny na další várky zatím nikdo nesní. Vrátí jídlo, kolik porcí opravdu vzniklo a jaká je ta poslední. */
export function uvarVic(G: Hra, L: string[], k: number): { j: Jidlo; porci: number; porce: St } | null {
  const pred = S.stats.uvareno || 0;
  let o: { j: Jidlo; porci: number; porce: St } | null = null;
  try {
    for (let q = 0; q < k; q++) {
      naVareni.clear();
      for (const i of L) if (i && i !== 'sekera') naVareni.set(i, (naVareni.get(i) || 0) + k - q - 1);
      const u = [String(vPorci(coZToho(L.filter(Boolean)) || BRECKA, L.filter(Boolean)))],
        j = uvar(G, L);
      if (!j) break;
      o = { j, porci: (S.stats.uvareno || 0) - pred, porce: { i: 'esus', n: 1, u: [j.id, ...u] } };
    }
  } finally {
    naVareni.clear();
  }
  return o;
}
const klicVarky = (L: string[]) => [...L].filter(Boolean).sort().join('+');
/** Z téhle hromádky už jednou byla břečka: podruhé to hráč nemusí zkoušet znovu. */
export const bylaBrecka = (L: string[]) => !!S.brecky?.includes(klicVarky(L));
export function uvar(G: Hra, L: string[]): Jidlo | null {
  // koho to mezitím složilo, ten už nevaří
  if (G.poSmrti()) return null;
  const X = L.filter(Boolean),
    j = coZToho(X),
    na = ohen(G);
  if (!j || !na) return null;
  const Q = G.isHome() ? [S.inv, S.store] : [S.inv];
  for (const i of new Set(X)) if (kVareni(Q, i) < X.filter(x => x === i).length) return null;
  // přikládá se, až když je co vařit
  if (na === 'kamna' && !zatop(G)) return null;
  // porce se počítají z toho, co je v hrnci teď: než se to uvaří, může se změnit, co je doma
  const p = j === BRECKA ? 1 : porci(X.length);
  const vPorciJe = String(vPorci(j, X, p)),
    hrnec = X.filter(i => i !== 'sekera').map(i => [i, 1] as [string, number]);
  if (!odpracuj(G, na === 'kamna' ? 20 : 30, stranou(Q, hrnec))) return null;
  add(S.inv, { i: 'esus', n: p, u: [j.id, vPorciJe] });
  if (j === BRECKA && !bylaBrecka(X)) (S.brecky ||= []).push(klicVarky(X));
  if (j !== BRECKA && !S.hrnec.includes(j.id)) {
    S.hrnec.push(j.id);
    G.xp(j.id.startsWith('z_') ? 4 : 16);
    if (!j.id.startsWith('z_')) G.ui.toast('Nový recept: ' + j.cs, 'zapisnik', 2);
  }
  cvic('var', j === BRECKA ? 12 : j.id.startsWith('z_') ? 26 : 48, 'h:' + j.id);
  audio.sfx('steam');
  stat('uvareno', p);
  // polní kuchyně nakrmí město, ve kterém stojí, a jen něčím, co se dá jíst
  if (j !== BRECKA) G.c.varil = dayN();
  // hostinu dělá jídlo, ne břečka, a užije si ji jen ten, kdo je doma
  if (j !== BRECKA && um('varHostina') && G.isHome() && !dnes('hostina')) {
    pouzij('hostina');
    const L = jedlici(G.c);
    for (const q of L) q.mood = Math.min(3, q.mood + 0.35);
    if (L.length) G.ui.toast('Hostina: nálada domu stoupla', 'cup', 1);
  }
  G.checkGoals();
  return j;
}
export const jidloZ = (s: St): Jidlo => receptZ(s.u?.[0]);
/** Kolik jídla je v jednom ešusu. */
export const sytost = (s: St) => Math.round(+(s.u?.[1] || 38) * (1 + mod('jidlo') / 100) * sytiV());
export const jakDlouho = (m: number) => Math.round(m * (1 + S.dov.var / 140) * (povol('kuchar') ? 1.6 : 1));
/** Jaká je šance, že bude po Břečce zle. */
export const zlePoBrecce = () => (stranka('zaludek') || chranen('otrava') ? 0 : Math.min(0.9, 0.5 * nemocV()));
/** O které účinky minulého jídla hráč tímhle přijde: [účinek, kolik minut by ještě trval]. Co jídlo samo zase dá, to se nepočítá. */
export const prijdesO = (j: Jidlo): [string, number][] =>
  j === BRECKA
    ? []
    : S.uc
        .filter(u => u.do > S.t && Z_JIDLA.includes(u.id) && !j.e.some(x => x[0] === u.id) && !(u.id === 'borsc' && um('varBorsc')))
        .map(u => [u.id, u.do - S.t]);
/** Co po jídle z hrnce určitě začne a co přestane. Totéž čeká i předpověď spánku ve vlaku. */
export function poEsusu(j: Jidlo) {
  if (j.lek) zrusUc(j.lek);
  if (j === BRECKA) return;
  // kdo umí boršč, tomu jiné jídlo ten dávno snědený nezkrátí
  for (const u of Z_JIDLA) if (!j.e.some(x => x[0] === u) && !(u === 'borsc' && um('varBorsc'))) zrusUc(u);
  for (const [u, m] of j.e) dejUc(u, jakDlouho(m));
  // i po samotném boršči: z obou časů platí ten delší
  if (um('varBorsc')) dejUc('borsc', 1440);
}
/** Sní jeden ešus: co udělá s tělem a jak dlouho to vydrží. */
export function ucinkyEsusu(s: St, L: St[]) {
  const j = jidloZ(s);
  S.food = clamp(S.food + sytost(s), 0, 100);
  if (j.water) S.water = clamp(S.water + j.water, 0, 100);
  S.warm = clamp(S.warm + (j.warm || 8), 0, 100);
  poEsusu(j);
  if (j === BRECKA) {
    const zle = zlePoBrecce();
    if (zle && R.ch(zle)) dejUc('otrava', 300);
  } else if (um('varTreti')) {
    dejUc(R.pick(['maso', 'zrno', 'koreni', 'sladke'].filter(u => !j.e.some(x => x[0] === u))), jakDlouho(480));
  }
  s.n--;
  if (s.n <= 0) L.splice(L.indexOf(s), 1);
  stat('snezeno');
}
export function snezEsus(G: Hra, s: St): boolean {
  const j = jidloZ(s);
  ucinkyEsusu(s, S.inv.includes(s) ? S.inv : S.store);
  if (j === BRECKA) G.ui.float(G.me.head, R.pick(['Fuj.', 'To snad ne.', 'Radši nedýchat.']), '#d8a070');
  audio.sfx('eat');
  G.pass(6);
  G.look2();
  return true;
}
/** Někdo prozradí recept. Vrátí jméno jídla. */
export const neumiJidla = () => JIDLA.filter(j => !j.id.startsWith('z_') && !S.hrnec.includes(j.id) && j.id !== 'sekyrka');
export function naucJidlo(id?: string, kdo?: Clovek): string {
  const L = neumiJidla().filter(j => !id || j.id === id);
  if (!L.length) return '';
  const j = R.pick(L);
  S.hrnec.push(j.id);
  if (kdo) (S.odKoho ||= {})[j.id] = { id: kdo.id, jm: kdo.name, f: !!kdo.f, m: S.city, v: hash(kdo.id + j.id) % RUKOPIS.length };
  return j.cs;
}
/** Od koho to jídlo hráč umí, a co k tomu ten člověk řekl. */
export const odKohoCs = (id: string): string => {
  const o = S.odKoho?.[id];
  return o
    ? `${o.jm}, ${misto(o.m)?.cs || ''}: „${RUKOPIS[o.v]
        .slice(0, o.s ? 2 : 1)
        .map(t => veta(t, o.f))
        .join(' ')}“`
    : '';
};
/** Co řekl ten, kdo hráče právě něco naučil. */
export const rukopis = (): string => {
  const o = S.odKoho?.[S.hrnec.at(-1) || ''];
  return o ? veta(RUKOPIS[o.v][0], o.f) : '';
};
// ——— u jednoho stolu ———
const jeho = (s: St, kdo: string) => S.odKoho?.[s.u?.[0] || '']?.id === kdo;
type Porce = { s: St; L: St[] };
/**
 * Dvě porce jednoho jídla, ke kterým si jde sednout ve dvou: obě v jednom kastrolu, nebo každá jinde, třeba jedna v batohu a druhá ve skladu.
 * Nejdřív to, co toho člověka hráč naučil vařit on sám.
 */
export function naDva(Z: St[][], kdo: string): (Porce & { druha: Porce; jeho: boolean }) | null {
  const J = new Map<string, Porce[]>();
  for (const L of Z) {
    // co je svěřené, to se nejí: z každého místa jen tolik, kolik je tam opravdu hráčovo
    let muze = kPraci(L, 'esus');
    for (const s of L)
      if (s.i === 'esus' && !radsiNe(s) && !svoje(s))
        for (let i = 0; i < Math.min(s.n, 2) && muze > 0; i++, muze--) {
          const id = jidloZ(s).id;
          J.set(id, [...(J.get(id) || []), { s, L }]);
        }
  }
  const M = [...J.values()].filter(P => P.length > 1).map(([a, b]) => ({ ...a, druha: b, jeho: jeho(a.s, kdo) }));
  return M.sort((a, b) => +b.jeho - +a.jeho)[0] || null;
}
/** Hráč si sedne s druhým k jídlu: jedna porce je jeho i s účinky, druhá toho druhého. Vrátí, co u toho zaznělo. */
export function sednoutKJidlu(G: Hra, Z: St[][], c: Clovek): { t: string; cs: string; jeho: boolean; poprve: boolean } | null {
  const M = naDva(Z, c.id);
  if (!M) return null;
  const j = jidloZ(M.s),
    o = M.jeho ? S.odKoho![j.id] : undefined,
    poprve = !!o && !o.s;
  ucinkyEsusu(M.s, M.L);
  take(M.druha.L, M.druha.s, 1);
  audio.sfx('eat');
  if (o) o.s = 1;
  if (poprve) zapis('pot', `${c.name}: u jednoho stolu, ${j.cs.toLowerCase()}`);
  c.jed = dayN();
  return { t: veta(o ? RUKOPIS[o.v][1] : R.pick(U_STOLU), c.f), cs: j.cs, jeho: M.jeho, poprve };
}
/** Proč si k jídlu teď nesednou. */
export const procNeNaDva = (Z: St[][], kdo: string, dnes: unknown): string | undefined =>
  dnes ? 'dnes už jste jedli' : naDva(Z, kdo) ? undefined : 'chce to dvě porce jednoho jídla';
/** Co se stane, když si k němu sednou. */
export function naDvaTip(Z: St[][], kdo: string, jm: string, f: boolean): string {
  const M = naDva(Z, kdo);
  if (!M) return 'Uvař dvě porce téhož. Jednu sníš ty, druhou ' + jm + '.';
  return `${jidloZ(M.s).cs}: jedna porce pro tebe, druhá pro ${f ? 'ni' : 'něj'}. Půl hodiny.${M.jeho ? ` Tohle tě naučil${f ? 'a' : ''} vařit ${jm}.` : ''}`;
}
/** Krátký popis účinků do vysvětlivky. */
export const ucinkyJidla = (j: Jidlo): [string, string][] => [
  ...j.e.map(([u, m]) => [UCINKY[u].cs, Math.round(jakDlouho(m) / 60) + ' h'] as [string, string]),
  ...(j.lek ? [['přejde', UCINKY[j.lek].cs.toLowerCase()] as [string, string]] : [])
];
export { it };
