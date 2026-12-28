// Kým se můžeš stát. Pět směrů, které mají společné úkoly, hodnosti a výhody. Jde jít za jedním i za všemi, nic z toho hru neukončí.
import type { Mod } from './rules';
import type { PropKind } from '../world/props';

export type SmerId = 'zakl' | 'svet' | 'kons' | 'obch' | 'mosk';
export interface Smer {
  id: SmerId;
  cs: [string, string];
  ic: string;
  /** o co jde, jednou větou */ t: string;
  /** pět hodností a pět úkolů; hodnost přidá kterýkoli z nich, na pořadí nezáleží */ hod: [on: string, ona: string, ukol: string][];
  /** co která hodnost přidá natrvalo */ m: Partial<Record<Mod, number>>[];
  /** co po poslední hodnosti stojí doma */ dar: [PropKind, string];
}
export const SMERY: Smer[] = [
  {
    id: 'zakl',
    cs: ['Zakladatel', 'Zakladatelka'],
    ic: 'home',
    t: 'Z jednoho okna velkoměsto.',
    hod: [
      ['Nájemník', 'Nájemnice', 'kamna'],
      ['Domovník', 'Domovnice', 'domy'],
      ['Předseda domu', 'Předsedkyně domu', 'o20'],
      ['Starosta', 'Starostka', 'o100'],
      ['Zakladatel', 'Zakladatelka', 'o500']
    ],
    m: [{ heat: 2 }, { hp: 10 }, { veleni: 10 }, { def: 25 }, { ap: 1 }],
    dar: ['stela_mesto', 'Jméno tvého města. Už se na ně dá i přijet.']
  },
  {
    id: 'svet',
    cs: ['Světlonoš', 'Světlonoška'],
    ic: 'bulb',
    t: 'Kde se svítí, tam se dá žít.',
    hod: [
      ['Posluchač', 'Posluchačka', 'hlasem'],
      ['Lampář', 'Lampářka', 'svetlo'],
      ['Správce kraje', 'Správkyně kraje', 'kraj'],
      ['Noční hlídač Svazu', 'Noční hlídačka Svazu', 'kraje5'],
      ['Světlonoš', 'Světlonoška', 'svaz']
    ],
    m: [{ quiet: 6 }, { light: 2 }, { talk: 10 }, { dodge: 6 }, { hit: 10 }],
    dar: ['majak', 'Maják. Je vidět i tam, kam cesta nevede.']
  },
  {
    id: 'kons',
    cs: ['Konstruktér', 'Konstruktérka'],
    ic: 'gears',
    t: 'Od jednoho pásu až na oběžnou dráhu.',
    hod: [
      ['Učeň', 'Učnice', 'ocel'],
      ['Mistr', 'Mistrová', 'hala'],
      ['Inženýr', 'Inženýrka', 'modre'],
      ['Vedoucí závodu', 'Vedoucí závodu', 'zlate'],
      ['Hlavní konstruktér', 'Hlavní konstruktérka', 'raketa']
    ],
    m: [{ oprava: 10 }, { arm: 4 }, { chem: 15 }, { nafta: -10 }, { xp: 15 }],
    dar: ['jerab_vez', 'Tvůj jeřáb. Světlo na něm nehasne ani v noci.']
  },
  {
    id: 'obch',
    cs: ['Obchodník', 'Obchodnice'],
    ic: 'coin',
    t: 'Nikde nic není. A ty to vezeš.',
    hod: [
      ['Vetešník', 'Vetešnice', 'prodej'],
      ['Kramář', 'Kramářka', 'zakazka'],
      ['Obchodník', 'Obchodnice', 'trasa'],
      ['Velkoobchodník', 'Velkoobchodnice', 'vydelek'],
      ['Král silnic', 'Královna silnic', 'milion']
    ],
    m: [{ kg: 4 }, { trade: 3 }, { kg: 8 }, { trade: 5 }, { rare: 15 }],
    dar: ['cajovna', 'Čajovna. Všechny velké obchody se dělají tady.']
  },
  {
    id: 'mosk',
    cs: ['Pán Moskvy', 'Paní Moskvy'],
    ic: 'crown',
    t: 'Volá od první noci. Jít nemusíš.',
    hod: [
      ['Host', 'Host', 'm_dojed'],
      ['Soused', 'Sousedka', 'm_ctvrt1'],
      ['Hlas Moskvy', 'Hlas Moskvy', 'm_vysilej'],
      ['Pán tří věží', 'Paní tří věží', 'm_ctvrt3'],
      ['Pán Moskvy', 'Paní Moskvy', 'm_ctvrt7']
    ],
    m: [{ loot: 6 }, { melee: 8 }, { talk: 10 }, { gun: 8 }, { crit: 8 }],
    dar: ['metro', 'Vchod do metra. Vlaky tudy ještě nejezdí.']
  }
];
export const SMER = Object.fromEntries(SMERY.map(s => [s.id, s])) as Record<SmerId, Smer>;
/** Který úkol patří do kterého směru, v pořadí, v jakém na něj přijde řada. */
export const UKOLY: Record<SmerId, string[]> = {
  zakl: 'krabice sud vchod kamna okno topeni dilna clovek domovnik kulomet najezd domy radio mesto osada o5 o10 o20 pristav lidi50 o35 o60 ctvrt lidi200 o100 o200 o500'.split(
    ' '
  ),
  svet: 'poslech hlasem soused trafo svetlo problem frakce hlasy5 mesta3 vysilac pan zatrat soused5 kraj stavba5 hlasy25 kraje5 soused13 petiletka svaz mest343'.split(
    ' '
  ),
  kons: 'rypadlo pas srot vrak pec ocel proud kreslirna cervene ustav vyzkum zarovky stupen hala hotove zelene norma modre voziky moduly zlate raketa druzice5 bezkonce'.split(
    ' '
  ),
  obch: 'prodej cesta zakazka auto trasa vydelek trasy5 dalka milion'.split(' '),
  mosk: 'm_dojed m_ctvrt1 m_dolu m_vysilej m_ctvrt3 m_ctvrt7'.split(' ')
};
export const smerCile: Record<string, SmerId> = Object.fromEntries((Object.keys(UKOLY) as SmerId[]).flatMap(s => UKOLY[s].map(i => [i, s])));
/** Čím člověka na ulici pozdraví ten, kdo už o něm slyšel. */
export const POVIDA_SE: Record<SmerId, string[]> = {
  zakl: ['U tebe prý teče teplá voda.', 'Nemáš ještě volný byt?', 'Říkají, že tam u vás hrají děti.'],
  svet: ['Tvoje světla vidíme až od nás.', 'Kde ty projdeš, tam se rozsvítí.', 'Večer se kvůli tobě dívám z okna.'],
  kons: ['Ty jsi od těch strojů, viď?', 'Prý ti to jede samo.', 'Nespravíš mi rádio?'],
  obch: ['Co vezeš tentokrát?', 'O tvých cenách se mluví.', 'Prý seženeš i pomeranče.'],
  mosk: ['Ty jsi z Moskvy. To se pozná.', 'Dole v metru o tobě vyprávějí.', 'Tak co je tam nového?']
};
