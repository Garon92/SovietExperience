// Vylepšování vlaku: co se dá namontovat, za kolik a kde, a co z toho má jízda.
import type { Hra } from './base';
import { S, it, sviti } from '../core/state';
import { SLOT, SLOTY, STUP, VELIKOST, jeUprava, stupen, type Stup } from '../data/tuning';
import { CELA, NATER, celoV, naterV, rozloz, sNaterem, type Kam } from '../data/nater';
import { VYL } from '../data/auta';
import { jeMale, kMestu, odVlaku } from '../data/mista';
import { maloPenez, bezSverenych, plat, platPredem, zaplatim, type Auto } from './obchod';
import { zKterych } from './koleje';
import { dohromady, NIC, odpracuj, stranou } from './prace';
import { NEDODELAL } from './doprava';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { stat } from '../core/state';

/** Vlak, který se vylepšuje po stupních; drezína a auta mají pořád jen tři úpravy. */
export const jeStroj = (t: string) => !!VELIKOST[t];
/** Místa, která na tomhle vlaku jsou. */
export const slotyPro = (t: string) => SLOTY.filter(s => !s.ne?.includes(t));
/** Další stupeň na tom místě, nebo nic, když je hotovo. */
export const dalsiSt = (a: Auto, slot: string): Stup | undefined => SLOT[slot].L[stupen(a.up, slot)];
/** Kolik stojí: rubly a materiál podle velikosti stroje. */
export function cenaSt(a: { t: string }, d: Stup): { rub: number; c: [string, number][]; h: number } {
  const [r, m] = VELIKOST[a.t] || [1, 1];
  return {
    rub: Math.round((d.rub * r) / 10) * 10,
    c: d.c.map(([i, n]) => [i, Math.max(1, Math.round(n * m))]),
    h: Math.max(1, Math.round((d.h * (0.5 + r / 2)) / (1 + S.dov.mec / 90)))
  };
}
/** Proč se tady vlak vylepšit nedá; prázdné = dá. */
export function nejdeDilna(a: Auto, n = 1): string {
  const tu = odVlaku(S.city);
  if (S.vlak?.j) return 'Vlak jede';
  if (a.trasa) return 'Vlak jezdí na trase';
  if (a.vrak) return 'Vlak ještě nejede';
  if (a.kde !== tu) return 'Vlak stojí jinde';
  if (jeMale(tu)) return 'Depo mají jen ve městech';
  // na druhý a třetí stupeň je potřeba jeřáb a proud
  if (n > 1 && !sviti(kMestu(tu))) return 'Depo tu nemá proud. Větší práce jen ve městě, které svítí';
  return '';
}
/** Proč se další stupeň nedá namontovat; prázdné = dá. */
export function nejdeSt(a: Auto, slot: string): string {
  const d = dalsiSt(a, slot);
  if (!d) return 'Víc už to nejde';
  const ne = nejdeDilna(a, STUP[d.id].n);
  if (ne) return ne;
  const c = cenaSt(a, d);
  if (!zaplatim(c.rub).jde) return maloPenez();
  const ch = c.c.find(([i, n]) => bezSverenych(i) < n);
  return ch ? `Chybí ${it(ch[0]).cs.toLowerCase()}` : '';
}
export function namontuj(G: Hra, a: Auto, slot: string): string {
  const ne = nejdeSt(a, slot);
  if (ne) return ne;
  const d = dalsiSt(a, slot)!,
    c = cenaSt(a, d);
  const vrat = platPredem(c.rub);
  if (!vrat) return maloPenez();
  if (!odpracuj(G, c.h * 60, dohromady({ ...NIC, vrat }, stranou(zKterych(), c.c)))) return NEDODELAL;
  a.up.push(d.id);
  cvic('mec', 60 + 70 * STUP[d.id].n, 'autoup');
  stat('tuning');
  if (STUP[d.id].n > 1) zapis('train', `${d.cs}: ${(a.jm || 'vlak').toLowerCase() === 'vlak' ? 'vlak' : a.jm} má nový kus`);
  return 'ok';
}
const NASOB = (a: { t: string }) => 0.4 + 0.6 * (VELIKOST[a.t]?.[0] || 1);
/** Za kolik je nátěr: celá souprava podle délky, jeden díl za zlomek. Zpátky na původní je zadarmo. */
export function cenaNatru(a: Pick<Auto, 't' | 'up' | 'vag' | 'lok'>, kam: Kam, id: string): number {
  if (!id || naterV(a.up, kam) === id || !rozloz(id)) return 0;
  const c = (NATER[id]?.cena ?? 800) * NASOB(a);
  return Math.round((kam === '' ? c * (1 + 0.12 * (a.vag?.length || 0) + 0.3 * (a.lok?.length || 0)) : kam === 'L' ? c * 0.5 : c * 0.22) / 10) * 10;
}
export function natri(a: Auto, kam: Kam, id: string): string {
  const ne = nejdeDilna(a);
  if (ne) return ne;
  if (typeof kam === 'number' && !a.vag?.[kam]) return 'Ten vagon už ve vlaku není';
  const c = cenaNatru(a, kam, id);
  if (c && !plat(c)) return maloPenez();
  a.up = sNaterem(a.up, kam, id);
  return 'ok';
}
/** Co visí na čele. */
export const cenaCela = (a: Pick<Auto, 't' | 'up'>, id: string) =>
  !id || celoV(a.up) === id ? 0 : Math.round(((CELA.find(x => x.id === id)?.cena || 0) * NASOB(a)) / 10) * 10;
export const sCelem = (up: string[], id: string) => [...up.filter(u => !u.startsWith('c:')), ...(id ? ['c:' + id] : [])];
export function ozdob(a: Auto, id: string): string {
  const ne = nejdeDilna(a);
  if (ne) return ne;
  const c = cenaCela(a, id);
  if (c && !plat(c)) return maloPenez();
  a.up = sCelem(a.up, id);
  return 'ok';
}
/** Všechno, co je rozvybírané, najednou: zaplatí se jednou, a když to nejde, zůstane vlak, jak byl. */
export function prevlec(a: Auto, up: string[], cena: number): string {
  const ne = nejdeDilna(a);
  if (ne) return ne;
  if (cena && !plat(cena)) return maloPenez();
  a.up = up;
  return 'ok';
}
/** Cena úprav při prodeji: část rublů i materiálu se vrátí. Nátěr nikdo nezaplatí. */
export const cenaUprav = (t: string, up: string[] = []) =>
  up.filter(jeUprava).reduce((s, u) => {
    const q = jeStroj(t) && STUP[u] ? cenaSt({ t }, STUP[u].d) : VYL[u] ? { rub: 0, c: VYL[u].c } : { rub: 0, c: [] };
    return s + q.rub * 0.5 + q.c.reduce((b, [i, n]) => b + it(i).val * n, 0) * 0.6;
  }, 0);
/** Kolik stupňů z kolika už vlak má. */
export const hotovoSt = (a: Auto): [number, number] => {
  const L = slotyPro(a.t);
  return [L.reduce((s, q) => s + stupen(a.up, q.id), 0), L.reduce((s, q) => s + q.L.length, 0)];
};
/** Projede závějí: má na čele frézu. */
export const maFrezu = (a?: { t: string; up: string[] } | null) => !!a && jeStroj(a.t) && stupen(a.up, 'pluh') > 2;
/** Dělový vůz: zátaras na kolejích rozstřílí dřív, než do něj vlak najede. */
export const maDelo = (a?: { t: string; vag?: string[] } | null) => !!a && jeStroj(a.t) && !!a.vag?.includes('delovy');
/** Dostane se vlak přes to, co leží na kolejích? Závěj prohrábne fréza, zátaras rozstřílí dělo. Jedno místo pro mapu, jízdu i trasy. */
export const projede = (a: { t: string; up: string[]; vag?: string[] } | null | undefined, z: { t: string }) =>
  z.t === 'zavej' ? maFrezu(a) : maDelo(a);
/** Co se o tom řekne. */
export const uklidilCs = (z: { t: string }, kde: string) => (z.t === 'zavej' ? `Fréza prohrabala závěj: ${kde}` : `Dělo rozstřílelo zátaras: ${kde}`);
