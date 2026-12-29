// Co vlaku dávají vagony, výbava a lokomotivy navíc: přepadení, palivo, rychlost, teplo. Jedno místo pro cestu, trasy i boj ve vlaku.
import type { Auto } from './obchod';
import { klidU, kolikU, nocU, palbaU, skodaU, stupen, teploU, zivotU } from '../data/tuning';
import { NEJEDE } from '../data/auta';

type V = Pick<Auto, 't' | 'up' | 'vag' | 'lok'> | null | undefined;
const ma = (a: V, id: string) => !!a?.vag?.includes(id);
/** Stroje, které jsou pancéřované od výroby. */
export const jePancir = (t?: string) => t === 'obrneny' || t === 'kolos';
/** Kolik nočních přepadení zbude. */
export const nocVlaku = (a: V) =>
  nocU(a?.up) *
  klidU(a?.up) *
  (ma(a, 'svetlomet') ? 0.8 : 1) *
  (ma(a, 'elektrarna') ? 0.85 : 1) *
  (ma(a, 'obranny') ? 0.6 : 1) *
  (stupen(a?.up, 'pancir') > 2 ? 0.8 : 1);
/** Kolik lupičů si troufne: násobek jejich počtu. */
export const kolikV = (a: V) =>
  kolikU(a?.up) *
  (ma(a, 'obranny') ? 0.67 : 1) *
  (ma(a, 'kasarna') ? 0.9 : 1) *
  (ma(a, 'delovy') ? 0.75 : 1) *
  (stupen(a?.up, 'pancir') > 2 ? 0.8 : 1);
/** S kolika životy se do vlaku dostanou: stráž po nich střílí už venku. */
export const zivotV = (a: V) => (ma(a, 'obranny') ? 0.7 : 1) * zivotU(a?.up) * palbaU(a?.up);
/** Ve vlaku o nich vědí dřív, než přijdou. */
export const vcas = (a: V) => ma(a, 'radio') || ma(a, 'velitelsky');
/** Kolik škody z přepadení cestou projde, když jsou v plechu i vagony. */
export const skodaV = (a: V) => skodaU(a?.up);
/** Šance prorazit zátaras navíc, v procentech. */
export const prorazV = (a: V) =>
  [0, 0, 22, 30][stupen(a?.up, 'pluh')] + (ma(a, 'velitelsky') ? 8 : 0) + (ma(a, 'delovy') ? 20 : 0) + strojuNavic(a) * 4;
/** Kolik lokomotiv navíc opravdu táhne. Rozbitá se jen veze: do opravny s vlakem dojede, ale nepomůže. */
export const strojuNavic = (a: V) => (a?.lok || []).filter(l => l.st >= NEJEDE).length;
export const rychlV = (a: V) => 1 + 0.05 * strojuNavic(a);
/** Palivo: vagony ho přidávají, cisterna kus ušetří, každá lokomotiva navíc si vezme svoje; rozbitá váží jako vagon. */
export const palivoVl = (a: V) =>
  (1 + 0.05 * ((a?.vag?.length || 0) + (a?.lok?.length || 0) - strojuNavic(a))) * (1 + 0.35 * strojuNavic(a)) * (ma(a, 'cisterna') ? 0.88 : 1);
export const teploV = (a: V) => teploU(a?.up) + (ma(a, 'elektrarna') ? 10 : 0);
/** Kolik materiálu chce oprava kolejí po cestě. */
export const kolejeV = (a: V) => (ma(a, 'jerabovy') ? 0.67 : 1);
