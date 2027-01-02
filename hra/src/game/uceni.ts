// Učňovství: kdo doma něco umí, naučí to druhého. Mistr pak může jít s hráčem a doma to za něj zastane učeň.
import { S } from '../core/state';
import type { City, Crew } from '../core/state';
import type { Dov } from '../data/postava';
import { PRACED, denRemesla, naCo, platny, praceTed, uciSe } from './domov';
import { kdePryc, lezi } from './parta';

/** Od kolika bodů může učit a o kolik musí být před učněm. */
const MISTR = 40,
  NASKOK = 15;
/** Kolikrát rychleji se učí u mistra než sám. */
export const U_MISTRA = 6;
const kdeZije = (q: Crew): City | undefined => Object.values(S.cities).find(c => c.crew.includes(q));
const bodu = (q: Crew, p: string) => q.dov?.[PRACED[p]] || 0;
/** Kolik stačí umět, aby byl vyučený. */
const cilUcne = (mistr: number) => Math.min(55, mistr - 5);
export const vyuceni = (m: Crew, p: string) => cilUcne(bodu(m, p));
/** Dělá teď doma opravdu tuhle práci? Kdo stůně, je na cestě nebo stojí u pultu, ten ji nedělá. */
const delaTo = (q: Crew, p: string, c: City) => platny(q) > 0 && q.job === p && praceTed(q, c) === p;
/** U koho by se doma mohl vyučit: kdo opravdu dělá práci, kterou on umí o dost hůř. Ke každé práci ten nejlepší. Kdo ji umí dost, tomu stačí říct (`umi`). */
export function mistri(q: Crew, c = kdeZije(q)): { m: Crew; p: string; umi?: true }[] {
  if (!c || !q.dov || q.uci) return [];
  const N = new Map<string, Crew>();
  for (const m of c.crew) {
    const p = praceTed(m, c);
    if (m === q || m.uci || !PRACED[p] || p === 'hleda' || p === 'prodava' || !delaTo(m, p, c)) continue;
    if (bodu(m, p) < MISTR || bodu(m, p) - bodu(q, p) < NASKOK || (q.job === p && bodu(q, p) >= vyuceni(m, p))) continue;
    if (!N.has(p) || bodu(m, p) > bodu(N.get(p)!, p)) N.set(p, m);
  }
  return [...N].map(([p, m]) => (bodu(q, p) >= vyuceni(m, p) ? { m, p, umi: true } : { m, p }));
}
/** U koho se teď učí. Učí se, jen když jsou u té práce oba; jinak učení stojí. */
export const mistrU = (q: Crew, c = kdeZije(q)): Crew | undefined =>
  q.uci && c && delaTo(q, q.uci.p, c) ? c.crew.find(x => x.id === q.uci!.u && delaTo(x, q.uci!.p, c)) : undefined;
/** Proč učení stojí; prázdné = nestojí. */
export function procStoji(q: Crew, c = kdeZije(q)): string {
  if (!q.uci || !c || mistrU(q, c)) return '';
  const { u, p } = q.uci,
    m = c.crew.find(x => x.id === u),
    jm = (x: Crew) => x.name.split(' ')[0];
  if (q.job !== p) return 'Učení počká, až bude od pultu zpátky';
  if (!m) return 'Mistr není doma. Až se vrátí, půjde to dál';
  return lezi(m) ? `${jm(m)} stůně` : m.vyp ? `${jm(m)} ${kdePryc(m) || 'je na výpravě'}` : `${jm(m)} teď dělá něco jiného`;
}
/** Dokud od něj někdo bere řemeslo, mistr si jinou práci nehledá. */
export const uciNekoho = (m: Crew, c = kdeZije(m)) => !!c?.crew.some(x => x.uci?.u === m.id && x.uci.p === m.job);
export function doUceni(q: Crew, m: Crew, p: string) {
  q.uci = { u: m.id, p };
  q.job = p;
}
/** Umí to dost: učit se nemusí, stačí mu to říct. */
export function dejPraci(q: Crew, p: string) {
  q.job = q.vyuc = p;
}
/** K čemu se člověk vrací, když ho nikdo nedrží jinde: k učení, k vyučenému řemeslu, k tomu, co dělal předtím, a jinak k tomu, co umí nejlíp. Kdo předtím jen seděl, ten dostane práci. */
export const svojePrace = (q: Crew, krome?: Dov): string => q.uci?.p || q.vyuc || (q.pred !== 'odpociva' && q.pred) || naCo(q.dov, krome);
/** Nechá učení i naučeného řemesla a vrátí se k tomu, co umí nejlíp. Kdo mezitím dělá něco jiného, třeba stojí u pultu, ten u toho zůstane. */
export function zUceni(q: Crew) {
  const jinde = !!q.uci && q.job !== q.uci.p;
  if (q.uci) delete q.uci;
  else delete q.vyuc;
  delete q.pred;
  if (!jinde) q.job = svojePrace(q);
}
/** Za kolik dní bude hotový, když bude mistr doma. Mistr se při práci lepší taky, a s ním i to, co má učeň dohnat. */
export function dniUceni(q: Crew, m: Crew, p: string): number {
  let b = bodu(q, p),
    u = bodu(m, p),
    n = 0;
  while (b < cilUcne(u) && n < 99) {
    n++;
    b += denRemesla(b, uciSe(q)) * U_MISTRA;
    u = Math.min(100, u + denRemesla(u, uciSe(m)));
  }
  return n;
}
/** Kolikrát rychleji se dneska učí: mistr i učeň musí být doma u té práce. */
export const krokUcne = (q: Crew, c: City): number => (mistrU(q, c) ? U_MISTRA : 1);
/** Ráno: kdo už to umí, je vyučený a práce mu zůstane. */
export function denUceni(c: City, N: string[]) {
  const j = (x: Crew) => x.name.split(' ')[0];
  for (const q of c.crew) {
    if (!q.uci) continue;
    // mistr je s hráčem, stůně nebo dělá něco jiného: učeň na něj počká. Odešel navždy: není na koho
    const m = [...S.parta, ...Object.values(S.cities).flatMap(x => x.crew)].find(x => x.id === q.uci!.u);
    if (!m) {
      zUceni(q);
      continue;
    }
    if (bodu(q, q.uci.p) < vyuceni(m, q.uci.p)) continue;
    q.vyuc = q.uci.p;
    delete q.uci;
    for (const x of [q, m]) x.ver = Math.min(100, (x.ver ?? 50) + 8);
    N.push(`${j(q)} ${q.f ? 'je vyučená' : 'je vyučený'}. ${j(m)} už doma být nemusí`);
  }
}
