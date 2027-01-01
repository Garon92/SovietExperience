// Co vlaku dávají vagony, výbava a lokomotivy navíc: přepadení, palivo, rychlost, teplo. Jedno místo pro cestu, trasy i boj ve vlaku.
import type { Auto } from './obchod';
import { klidU, kolikU, nocU, palbaU, skodaU, stupen, teploU, zivotU } from '../data/tuning';
import { AUT, NEJEDE } from '../data/auta';
import { nejV, soucetV, zbudeV } from '../data/vagony';

type V = Pick<Auto, 't' | 'up' | 'vag' | 'lok'> | null | undefined;
/** Kolik lidí sebou stroj vezme, i s hráčem: u vlaku stejná místa, jaká se ve vagonech prodávají cizím, nebo aspoň ta ve stroji. */
export const mistV = (a: V) => (a ? Math.max(AUT[a.t].mist, soucetV(a.vag, 'cest')) : 0);
/** Stroje, které jsou pancéřované od výroby. */
export const jePancir = (t?: string) => t === 'obrneny' || t === 'kolos';
/** Kolik nočních přepadení zbude. */
export const nocVlaku = (a: V) => nocU(a?.up) * klidU(a?.up) * zbudeV(a?.vag, 'noc') * (stupen(a?.up, 'pancir') > 2 ? 0.8 : 1);
/** Kolik lupičů si troufne: násobek jejich počtu. */
export const kolikV = (a: V) => kolikU(a?.up) * zbudeV(a?.vag, 'lupici') * (stupen(a?.up, 'pancir') > 2 ? 0.8 : 1);
/** S kolika životy se do vlaku dostanou: stráž po nich střílí už venku. */
export const zivotV = (a: V) => zbudeV(a?.vag, 'rany') * zivotU(a?.up) * palbaU(a?.up);
/** Ve vlaku o nich vědí dřív, než přijdou. */
export const vcas = (a: V) => nejV(a?.vag, 'vcas') > 0;
/** V noci začíná boj hráč: lupiče oslní světlo. */
export const oslni = (a: V) => stupen(a?.up, 'svetla') > 2 || nejV(a?.vag, 'nocni') > 0;
/** Co vlak v přepadení udělá ještě před prvním tahem: kdo začíná a s kolika životy se k hráči dostanou.
 * Platí stejně uvnitř za jízdy i po rychlé cestě přes mapu, kde se bojuje až vedle vlaku. */
export function nacekani(a: V, tma: number): { prvni?: 1; zi?: number } {
  const zi = zivotV(a);
  return { ...(vcas(a) || (tma > 0.5 && oslni(a)) ? { prvni: 1 as const } : {}), ...(zi < 1 ? { zi } : {}) };
}
/** Kolik škody z přepadení cestou projde, když jsou v plechu i vagony. */
export const skodaV = (a: V) => skodaU(a?.up);
/** Šance prorazit zátaras navíc, v procentech. */
export const prorazV = (a: V) => [0, 0, 22, 30][stupen(a?.up, 'pluh')] + soucetV(a?.vag, 'proraz') + strojuNavic(a) * 4;
/** Kolik lokomotiv navíc opravdu táhne. Rozbitá se jen veze: do opravny s vlakem dojede, ale nepomůže. */
export const strojuNavic = (a: V) => (a?.lok || []).filter(l => l.st >= NEJEDE).length;
export const rychlV = (a: V) => 1 + 0.05 * strojuNavic(a);
/** Palivo: vagony ho přidávají, každá lokomotiva navíc si vezme svoje; rozbitá váží jako vagon. */
export const palivoVl = (a: V) => (1 + 0.05 * ((a?.vag?.length || 0) + (a?.lok?.length || 0) - strojuNavic(a))) * (1 + 0.35 * strojuNavic(a));
export const teploV = (a: V) => teploU(a?.up) + nejV(a?.vag, 'teplo');
/** Kolik stupňů je ve vagonech, když kamna nehoří: stěny drží část tepla, zbytek dodá topení vlaku a za jízdy kotel nebo motor.
 * Platí stejně na mapě, když se cesta plánuje, i uvnitř, když se jede. */
export const teploVoze = (a: V, venku: number, jede: boolean) => venku * 0.35 + 5 + teploV(a) + (jede && a ? AUT[a.t].teplo : 0);
/** Kolik materiálu chce oprava kolejí po cestě. */
export const kolejeV = (a: V) => zbudeV(a?.vag, 'trat');
