// POZOR, PROZRAZUJE: co se děje doma, když je venku několik dní vánice.
import type { Fx, Vol } from './events';
import type { Kon } from './situace';

const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
export interface VanSit {
  id: string;
  ic: string;
  t: string;
  o: Vol[];
  kdy?: (k: Kon) => boolean;
  /** od kolikátého dílu vánice, 0–1 */ od?: number;
}
/** Každá přijde za jednu vánici nejvýš jednou. */
export const VANICE: VanSit[] = [
  {
    id: 'komin',
    ic: 'pec',
    t: 'Kouř se vrací do místnosti. Komín zavál sníh.',
    kdy: k => k.kamna,
    o: [
      V('Vylézt na střechu', 'up', 55, { t: 'Vítr tě skoro shodil. Komín táhne.', warm: -25, nrg: -14, xp: 30, ver: 3 }, { t: 'Sletěl[|a] jsi do závěje. Komín táhne, ale žebra bolí.', hp: -18, warm: -30, xp: 14 }, { a: ['mrs', 4] }), // prettier-ignore
      V('Protáhnout ho drátem zevnitř', 'drat', 100, { t: 'Vypadla vrána a kbelík ledu. Táhne.', nrg: -6, xp: 12 }, undefined, { da: [['drat', 2]] }),
      V('Nechat dnes vyhasnout', 'snow', 100, { t: 'Všichni spí v kabátech.', warm: -40, ver: -4 })
    ]
  },
  {
    id: 'klepani',
    ic: 'door',
    t: 'Někdo buší na dveře. V téhle vánici.',
    o: [
      V('Otevřít', 'door', 82, { t: 'Rodina od vedle. Jejich dům už netopí.', skl: [['chleb', 1]], ver: 6, pov: { m: 5 }, fce: () => LIDI(3) }, { t: 'Nepřišli se ohřát.', boj: ['maroder', 2] }), // prettier-ignore
      V('Zeptat se přes dveře', 'talk', 74, { t: 'Hlas dítěte. Otevíráš.', ver: 5, pov: { m: 4 }, fce: () => LIDI(2) }, { t: 'Nikdo neodpověděl. Kroky odešly.', ver: -2 }, { a: ['roz', 4] }), // prettier-ignore
      V('Neotevírat', 'zavora', 100, { t: 'Bušení přestalo. Doma nikdo nic neřekl.', ver: -8, nal: -1 })
    ]
  },
  {
    id: 'okno',
    ic: 'okno2',
    t: 'Vítr vyrazil okno. Do pokoje se sype sníh.',
    o: [
      V('Zatlouct prkny', 'hammer', 100, { t: 'Tma, ale drží to.', nrg: -6, xp: 10 }, undefined, { da: [['prkna', 3], ['hrebiky', 3]] }), // prettier-ignore
      V('Ucpat peřinou', 'latka', 62, { t: 'Drží to a skoro netáhne.', xp: 10 }, { t: 'Vyfouklo ji to dvakrát. Napotřetí drží.', warm: -28, nrg: -8 }, { da: [['latka', 2]] }), // prettier-ignore
      V('Zavřít pokoj a víc topit', 'fire', 100, { t: 'Kamna jedou naplno.', fce: () => TOPIVO(6) })
    ]
  },
  {
    id: 'horecka',
    ic: 'blood',
    t: 'Jedno z dětí v domě hoří horečkou. Doktor nepřijde.',
    kdy: k => k.okna > 2,
    o: [
      V('Dát penicilin', 'pills', 100, { t: 'K ránu usnulo. Matka ti políbila ruku.', ver: 10, xp: 30, pov: { m: 4 } }, undefined, {
        da: [['penicilin', 1]]
      }),
      V(
        'Obklady a čaj celou noc',
        'food',
        58,
        { t: 'Horečka klesla.', nrg: -30, ver: 8, xp: 30 },
        { t: 'Horečka neklesla. Přežilo, ale je slabé.', nrg: -30, ver: -3 },
        { dov: ['lec', 20] }
      ),
      V('Nechat to na nich', 'end', 100, { t: 'Přes zeď slyšíš každé zakašlání.', ver: -7 })
    ]
  },
  {
    id: 'pisen',
    ic: 'note',
    t: 'Sešli se u kamen. Někdo začal zpívat a ostatní se přidali.',
    kdy: k => k.lidi.length + k.okna > 2,
    o: [
      V('Přinést jídlo pro všechny', 'food', 100, { t: 'Takový večer dům nepamatuje.', ver: 9, nal: 1, xp: 15 }, undefined, { jid: 4 }),
      V('Sednout si k nim', 'people', 100, { t: 'Chvíli není slyšet vítr.', ver: 4, nal: 1 }),
      V('Radši se vyspat', 'moon', 100, { t: 'Usínáš a přes zeď to zní dál.', nrg: 20 })
    ]
  },
  {
    id: 'oko',
    ic: 'sun',
    od: 0.35,
    t: 'Vítr najednou ustal. Nad domem jsou hvězdy. Vydrží to hodinu.',
    o: [
      V('Rychle pro dřevo', 'les', 78, { t: 'Plné sáně.', skl: [['drevo', 14]], nrg: -14, warm: -12, h: 1, xp: 15 }, { t: 'Vrátilo se to dřív. Dovnitř jsi trefil[|a] po hmatu.', skl: [['drevo', 6]], warm: -45, hp: -8, nrg: -18 }), // prettier-ignore
      V('Obejít sousedy', 'people', 70, { t: 'Našli jste je včas.', fce: () => LIDI(4), ver: 6, pov: { m: 6 }, nrg: -14, warm: -15, h: 1, xp: 30 }, { t: 'Nikde nikdo. Ve dveřích závěj po strop.', nrg: -14, warm: -30 }), // prettier-ignore
      V('Zůstat a dívat se', 'okno2', 100, { t: 'Nikdo z vás nepamatuje takové ticho.', nal: 1, nrg: 6 })
    ]
  },
  {
    id: 'svetlo',
    ic: 'bulb',
    od: 0.25,
    t: 'V domě naproti někdo bliká baterkou. Tři krátce, tři dlouze.',
    o: [
      V('Jít tam po laně', 'lano', 88, { t: 'Přivedli jste je všechny.', fce: () => LIDI(5), ver: 9, pov: { m: 9 }, warm: -35, nrg: -20, h: 1, xp: 60 }, { t: 'Lano drželo, dveře ne. Světlo zhaslo.', warm: -45, nrg: -20, h: 1, ver: 2 }, { ma: ['lano'] }), // prettier-ignore
      V('Jít tam naslepo', 'boot', 42, { t: '[Našel|Našla] jsi je. Zpátky vás vedl jen vítr v zádech.', fce: () => LIDI(5), ver: 11, pov: { m: 9 }, warm: -55, hp: -10, nrg: -28, h: 2, xp: 80 }, { t: 'Zabloudil[|a] jsi mezi dvěma domy. Vrátil[|a] ses sotva.', warm: -75, hp: -28, nrg: -35, h: 2 }), // prettier-ignore
      V('Bliknout zpátky a čekat', 'moon', 100, { t: 'Blikalo to do rána. Pak už ne.', ver: -6, nal: -1 })
    ]
  },
  {
    id: 'krysy',
    ic: 'krysa',
    t: 'I krysy se přišly schovat. Do zásob.',
    kdy: k => k.jidla > 8,
    o: [
      V('Přestěhovat zásoby nahoru', 'crate', 100, { t: 'Všechno je v kuchyni pod stropem.', nrg: -14, xp: 10 }),
      V(
        'Hlídat s lopatou',
        'fist',
        64,
        { t: 'Ráno je klid.', nrg: -22, xp: 20 },
        { t: 'Usnul[|a] jsi. Ony ne.', ztr: 0.15, nrg: -10 },
        { a: ['vyd', 4] }
      ),
      V('Nechat je', 'end', 100, { t: 'Šustí to celou noc.', ztr: 0.25 })
    ]
  },
  {
    id: 'hada',
    ic: 'swords',
    od: 0.3,
    t: 'Dva dny v jedné místnosti. Kvůli hrnku teče krev.',
    kdy: k => k.lidi.length > 1,
    o: [
      V(
        'Rozdělit jim práci',
        'gears',
        66,
        { t: 'Jeden štípe, druhý topí. Do večera spolu mluví.', ver: 5, xp: 20 },
        { t: 'Práce hotová, vztek zůstal.', ver: -2 },
        { a: ['roz', 4] }
      ),
      V(
        'Nalít jim',
        'vodka',
        85,
        { t: 'O hrnku už nikdo neví.', ver: 6, nal: 1 },
        { t: 'Teď se perou i ti ostatní.', ver: -5 },
        { da: [['vodka', 1]] }
      ),
      V('Křiknout, ať je ticho', 'talk', 100, { t: 'Ticho je. Jaké, to je jiná věc.', ver: -4 })
    ]
  },
  {
    id: 'strecha',
    ic: 'zavej',
    od: 0.45,
    t: 'Trámy praskají. Na střeše leží dva metry sněhu.',
    o: [
      V('Všichni nahoru s lopatami', 'lopata', 80, { t: 'Sníh letí dolů a střecha si oddechla.', nrg: -24, warm: -25, ver: 5, xp: 35 }, { t: 'Shodili jste to i s kusem okapu.', nrg: -28, warm: -35, hp: -10 }, { lidi: 2 }), // prettier-ignore
      V('Podepřít trámy', 'hammer', 100, { t: 'Nehne se to.', nrg: -10, xp: 20 }, undefined, { da: [['prkna', 6]] }),
      V('Doufat', 'star', 50, { t: 'Vydržela.' }, { t: 'Roh nejhořejšího bytu je na schodech.', ver: -6, rozbij: 1, warm: -20 })
    ]
  }
];
/** Co se stane s lidmi a topivem, ví až hra; napojuje ji game/vanice. */
export const POJ = { lidi: (n: number): string => String(n), topivo: (n: number): string => String(n) };
const LIDI = (n: number) => POJ.lidi(n),
  TOPIVO = (n: number) => POJ.topivo(n);
