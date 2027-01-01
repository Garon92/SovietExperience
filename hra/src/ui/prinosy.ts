// Co který vagon vlaku přidá, v číslech. Jeden seznam pro obchod, pro kartu vagonu i pro pruh uvnitř vlaku.
import { VAG, nejV, soucetV, type Dava } from '../data/vagony';
import { MISTA, type Misto } from '../data/kraft';
import { mn } from '../core/rod';

/** ikona, číslo, čeho, vysvětlivka */
export type Prinos = [ic: string, n: string, co: string, tip: string];
const des = (n: number) => String(n).replace('.', ',');
const P: [keyof Dava, (n: number) => Prinos][] = [
  ['bedny', n => ['crate', '+' + n, 'beden nákladu', 'Bedna je patnáct uhlí, deset ryb nebo pět lékárniček.']],
  ['nadrz', n => ['fuel', '+' + n, 'beden benzínu a vody', 'Jen tekutiny. V ostatních vagonech tím pádem místo neberou.']],
  ['parta', n => ['people', '+' + n, mn(n, 'člověk', 'lidé', 'lidí').replace(/^\S+ /, '') + ' v partě', 'Platí, dokud vagon máš, i když vlak stojí jinde.']],
  ['odp', n => ['nrg', '+' + n, 'odpočinku za hodinu', 'Tolik se vrací, i když jsi vzhůru. Ve vlaku se skoro neunavíš.']],
  ['koupel', n => ['warm', '+' + n, 'odpočinku z koupele', 'Jednou za den. Zahřeje tě úplně a rýma přejde.']],
  ['syti', n => ['food', `+${n} %`, 'sytosti z jídla', 'Stejné zásoby vydrží tobě i partě o čtvrtinu déle.']],
  ['zel', n => ['plant', '+' + n, 'zeleniny za den', 'Ráno je v nákladu. Každý další skleník přidá stejně.']],
  ['oprava', n => ['wrench', `+${n} %`, 'stavu strojů za den', 'Lokomotivy se spravují samy, i za jízdy. Každá další dílna přidá stejně.']],
  ['vcas', () => ['eye', '1.', 'v boji začínáš', 'O přepadení se ví předem, první tah je tvůj.']],
  ['nocni', () => ['eye', '1.', 'v noci začínáš boj', 'Lupiče oslní světlo, první tah je tvůj.']],
  ['noc', n => ['moon', `−${n} %`, 'nočních přepadení', 'Další takový vagon ubere z toho, co zbylo.']],
  ['lupici', n => ['gun', `−${n} %`, 'lupičů', 'Přijde jich míň. Další takový vagon ubere z toho, co zbylo.']],
  ['rany', n => ['skull', `−${n} %`, 'jejich životů', 'Stráž po nich střílí už venku.']],
  ['proraz', n => ['zavora', `+${n} %`, 'k volbě Plný výkon', 'Když vlak někdo přepadne a ty se rozjedeš proti nim.']],
  ['ruce', n => ['people', String(n), 'člověka posádky nahradí', 'Velký stroj pak chce o člověka míň.']],
  ['trat', n => ['kolej', `−${n} %`, 'času na opravu trati', 'Když si vlak rozbitou trať spravuje cestou. Materiálu to chce stejně.']],
  ['teplo', n => ['warm', `+${n}°`, 've vlaku', 'O tolik je ve vagonech tepleji, i když kamna nehoří.']],
  ['proud', () => ['torch', '100 %', 'baterka', 'Ve vlaku se nevybíjí a sama se dobije.']],
  ['cest', n => ['person', String(n), mn(n, 'místo', 'místa', 'míst').replace(/^\S+ /, '') + ' pro cestující', 'Kde nesedíš ty a parta, tam si zaplatí cizí. Jen po opravené trati.']],
  ['jizdne', n => ['coin', `+${n} %`, 'od cestujících', 'Za pohodlí si připlatí.']],
  ['nalada', n => ['music', '+' + des(n), 'nálady party za den', 'Spokojená parta neodchází a v boji líp trefuje.']]
]; // prettier-ignore
const STAN: Record<string, (l: number) => Prinos> = {
  lekar: l => ['plus', des(Math.round((1 + 0.8 * l) * 10) / 10) + '×', 'rychlejší hojení', 'Tobě i partě, pořád. Ve spánku nejvíc.'],
  vysilacka: () => ['radio', '', 'vysílačka', 'Volá se z ní domů i do okolí, odkudkoliv.'],
  kamna: () => ['fire', '', 'kamna a vaření', 'Hřeje, vaří se na nich a suší.']
};
/** Tohle platí jen jednou, z nejlepšího vagonu. */
const JEDNOU: (keyof Dava)[] = ['odp', 'koupel', 'syti', 'vcas', 'nocni', 'ruce', 'teplo', 'proud'];
/** Co vagon dává, od nejdůležitějšího. `ostatni` = vagony, které už vlak má: co umí i bez něj, to se řekne a jde až na konec.
 * `jinde` = kolik míst v partě dává jiná souprava: místa se mezi vlaky nesčítají, platí ta s nejvíc místy.
 * `sam` = hráč umí vést velký stroj bez pomocníků, takže vagon, který je nahrazuje, nic nepřidá. */
export function prinosy(id: string, ostatni: string[] = [], jinde = 0, sam = false): Prinos[] {
  const v = VAG[id];
  if (!v) return [];
  const S = Object.entries(v.st || {}).map(([k, l]): Prinos => {
      const m = MISTA[k as Misto];
      return STAN[k]?.(l) || [m?.[1] || 'check', '', (m?.[0] || k).toLowerCase(), m?.[2] || ''];
    }),
    uz = (k: keyof Dava) => (k === 'ruce' && sam) || (JEDNOU.includes(k) && nejV(ostatni, k) >= v.d[k]!),
    D = P.filter(([k]) => v.d[k])
      .sort(([a], [b]) => +uz(a) - +uz(b))
      .map(([k, f]): Prinos => {
        const p = f(v.d[k]!);
        if (k === 'parta' && jinde) {
          const mel = Math.max(jinde, soucetV(ostatni, 'parta')),
            bude = Math.max(jinde, soucetV(ostatni, 'parta') + v.d.parta!);
          if (bude - mel < v.d.parta!)
            return [
              p[0],
              '+' + (bude - mel),
              'lidí v partě',
              `Místa už dává jiná tvoje souprava. Platí jen ta, která jich má nejvíc: ${mel} → ${bude}.`
            ];
        }
        if (!uz(k)) return p;
        return [
          p[0],
          'už máš',
          p[2],
          k === 'ruce' && sam ? 'Jako Strojvůdce zvládneš stroj i bez pomocníků.' : 'Dělá to už jiný vagon ve vlaku. Další k tomu nic nepřidá.'
        ];
      });
  // vagon s ošetřovnou nebo dílnou je hlavně kvůli ní; u služebního vozu jsou na prvním místě kamna
  return [...S, ...D];
}
/** Dvě nejdůležitější čísla na dlaždici. */
export const hlavni = (id: string, ostatni?: string[], sam = false) => prinosy(id, ostatni, 0, sam).slice(0, 2);
