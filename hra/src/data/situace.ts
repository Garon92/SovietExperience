// POZOR, PROZRAZUJE: situace s podmínkami: kdo, kde, co komu chybí. Vybírá je režisér (game/rezie.ts). Obsah hráč číst nemá, ať na něj narazí až ve hře.
// {jm} jméno člověka z příhody, {jm2} druhého, {muž|žena} podle něj, [muž|žena] podle hráče.
import { DAL } from './situace-dal';
import { NA_CESTE, ridi } from './cesta';
import { Ev, Fx, Vol, ROAD, HOUSE, LIFT, HOME } from './events';
import { ZACHRANA } from './zachranar';
import type { City, Crew } from '../core/state';
export type Kde = 'cesta' | 'ulice' | 'dum' | 'vytah' | 'noc' | 'parta' | 'mesto' | 'dvur' | 'hlas';
export interface Kon {
  /** vorové hráče chrání, takže mu ochranu nenabízejí */ vorKlid: boolean;
  /** má hráč nějaké boty, na sobě nebo po ruce */ boty: boolean;
  den: number;
  noc: boolean;
  /** patro, kde hráč je, a kolik jich má tenhle vchod */ patro: number;
  pater: number;
  c: City;
  kraj: string;
  pop: number;
  tag: (t: string) => boolean;
  /** venku mrzne */ mraz: boolean;
  /** 0 zima, 1 jaro, 2 léto, 3 podzim */ rok: number;
  ma: (i: string, n?: number) => boolean;
  /** všichni lidé hráče a ti, co jsou právě s ním */ lidi: Crew[];
  s: Crew[];
  okna: number;
  stroju: number;
  auto: boolean;
  /** co pálí auto, kterým se jede: ropa = nafta, kanystr = benzín */ pal: string;
  jidla: number;
  rub: number;
  /** kde se to má stát */ kde: Kde;
  /** stupně venku; leží sníh */ T: number;
  snih: boolean;
  /** čím se právě cestuje: pesky, silnice, koleje, voda, vzduch */ cim: string;
  /** po čem se právě jede: zem, more, reka, jezero */ povrch: string;
  /** hráč tu opravil studnu */ studna: boolean;
  /** na čem přesně: id vozidla, prázdné = pěšky */ vuz: string;
  /** co má lokomotiva na předku: 0 nic, 1 pluh, 2 klín, 3 fréza */ pluh: number;
  /** doma: svítí se tu, hraje rádio, topí se, kolik má dům vchodů a jestli nade mnou ještě někdo je */ proud: boolean;
  radio: boolean;
  kamna: boolean;
  vchodu: number;
  nahore: boolean;
  /** jezdí sem vlaky */ vlak?: boolean;
  /** člověk z příhody */ q?: Crew;
}
export interface Sit extends Ev {
  id: string;
  kde: Kde[];
  /** váha */ w?: number;
  /** váha podle toho, kým hráč je */ vaha?: () => number;
  /** za kolik dní se smí opakovat, když je to dřív než obvykle */ znova?: () => number;
  kdy?: (k: Kon) => boolean;
  /** kdo v příhodě vystupuje: někdo z party (rys: s jakou povahou), známý, cizí */ kdo?: 'parta' | 'dva' | 'cizi' | 'znamy';
  rys?: string[];
  kraj?: string[];
  /** jen když se cestuje takhle; jinak pěšky a po silnici */ cim?: string[];
  jednou?: 1;
  /** jen jako pokračování jiné příhody */ jen?: 1;
  /** … a jen v tom samém bytě, kde začala */ doma?: 1;
  /** co hráči pomůže, když mu to chybí */ pro?: 'jidlo' | 'teplo' | 'leky' | 'rub' | 'lide' | 'dily' | 'klid';
  /** napínavé 1, klidné −1 */ nap?: number;
  /** platí to ještě? Ptá se těsně před otevřením i před zaplacením */ plati?: () => boolean;
  /** co ukázat místo toho, když se to mezitím změnilo; nic = neotevře se */ znovu?: () => { s: any; k: any } | null;
}
const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
const pryc = (t: string, cs = 'Jít dál') => V(cs, 'end', 100, { t });
const S = (id: string, kde: Kde | Kde[], ic: string, t: string, o: Vol[], x: Partial<Sit> = {}): Sit => ({
  id,
  kde: Array.isArray(kde) ? kde : [kde],
  ic,
  t,
  o,
  ...x
});
const auto = (k: Kon) => k.auto;
export const NOVE: Sit[] = [
  // ——— co hráč v bytě začal, to v něm za pár dní pokračuje ———
  S(
    'd_lavice2',
    'dum',
    'book',
    'Lavice jsou už tři řady. Kluk stojí u tabule a zkouší ostatní.',
    [
      V('Přihlásit se', 'hand', 100, { t: '„Správně,“ řekl. Zní přesně jako ty.', nrg: 12, pov: { m: 5 }, xp: 30 }),
      V('Nechat jim svíčky', 'svicka', 100, { t: 'Večer je to jediné okno v patře, které nezhasne.', pov: { m: 10 }, calm: 25, xp: 20 }, undefined, {
        da: [['svicka', 2]],
        dar: 1
      })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_boty2',
    'dum',
    'bed',
    'Postel je ustlaná. Na ní stojí boty a lístek: UŽ JE NEPOTŘEBUJU.',
    [
      V('Vzít si je', 'hand', 100, { t: 'Uvnitř je ještě teplo.', loot: 'boty', n: 1, xp: 15 }),
      V('Nechat je stát', 'end', 100, { t: 'Ať tu stojí. Třeba se vrátí a bude mráz.', calm: 14, nrg: 8, xp: 10 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_pes2',
    'dum',
    'dog',
    'Pes už čeká za dveřmi. V misce ti nechal půlku.',
    [
      V('Podrbat ho', 'hand', 100, { t: 'Lehl si na prah, hlavou ven. Hlídá teď celé patro.', calm: 30, xp: 20 }),
      V('Jít za ním', 'steps', 100, { t: 'Sedl si k cizím dveřím. Dál už to našlo tebe.', tip: true, pov: { m: 5 }, xp: 15 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_sala2',
    'dum',
    'cold',
    'Šála vede ze dveří a po schodech dolů. Stařenka plete dál.',
    [
      V('Jít podél ní', 'steps', 100, { t: 'Končí venku na lampě. Uvázaná na mašli, aby trefil domů.', nrg: 14, pov: { m: 5 }, xp: 25 }),
      V('Držet jí konec', 'hand', 100, { t: '„Teď už se neztratíš,“ řekla a utáhla uzel.', warm: 25, nrg: 8 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_cihly2',
    'dum',
    'brick',
    'Zeď stojí. Je v ní okénko a v něm dva hrnky, z každé strany jeden.',
    [
      V('Dolít jim čaj', 'tea', 100, { t: 'Mluvili oba naráz. O tobě, a hezky.', pov: { m: 10 }, calm: 20, xp: 25 }, undefined, { da: [['caj', 1]] }),
      V('Poslouchat', 'ear', 100, { t: 'Přou se, čí cihla je křivá. Šťastně.', calm: 16, nrg: 8 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_mrkev2',
    'dum',
    'plant',
    'Ve vaně je zeleno až po kachličky. Jeden řádek má cedulku TVŮJ.',
    [
      V('Sklidit si ho', 'hand', 100, { t: 'Těžší, než na vanu patří.', skl: [['repa', 4]], food: 10 }),
      V('Nechat ho růst', 'water', 100, { t: 'Druhý den na cedulce stálo NÁŠ.', pov: { m: 8 }, calm: 18, xp: 15 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_hodiny2',
    'dum',
    'clock',
    'Sto hodin jde správně. V předsíni sedí lidé a jen poslouchají.',
    [
      V('Sednout si k nim', 'ear', 100, { t: 'Odbilo celou. Nikdo nevstal, dokud nedoznělo poslední.', h: 1, nrg: 18, calm: 14, xp: 15 }),
      V('Vzít si jedny', 'hand', 100, { t: 'Zabalili ti je sami. Prý abys trefil[|a] zpátky včas.', give: 'budik', xp: 10 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'd_valcik2',
    'dum',
    'music',
    'Valčík hraje zase. Tentokrát živě: housle, hrnec a hřeben.',
    [
      V('Přidat se', 'music', 100, { t: 'Zespodu ťukali do topení. Poprvé ne ze zlosti.', calm: 35, nrg: 10, pov: { m: 6 }, xp: 15 }),
      V('Zatančit si', 'steps', 100, { t: 'Hodinu se v celém vchodě nikdo nebál.', h: 1, warm: 20, nrg: 16, xp: 15 })
    ],
    { jen: 1, jednou: 1, doma: 1, nap: -1 }
  ),
  S(
    'u_pohreb2',
    'ulice',
    'hrob',
    'Zastavil tě muž s věncem přes rameno. Je na něm jeho jméno.',
    [
      V('Podat mu ruku', 'hand', 100, { t: 'Teplá. „Věnec si nechám, je hezký.“', pov: { m: 6 }, nrg: 10, xp: 40 }),
      V('Vzít mu tep', 'heart', 100, { t: 'Šedesát osm. Na nebožtíka slušné.', nrg: 16, xp: 30 })
    ],
    { jen: 1, jednou: 1 }
  ),
  // ——— cesta ———
  S(
    'c_pneu',
    'cesta',
    'auto',
    'Prasklá pneumatika. Do města je daleko.',
    [
      V('Vyměnit', 'wrench', 100, { t: 'Hotovo za půl hodiny.', dov: ['mec', 2] }, undefined, { da: [['pneu', 1]] }),
      V(
        'Zalepit',
        'oprava',
        58,
        { t: 'Drží. Nedívej se na to.', h: 1, dov: ['mec', 2] },
        { t: 'Záplata nedrží. Lepíš až do tmy.', h: 4, warm: -18 },
        { m: 'oprava' }
      ),
      V('Jet po ráfku', 'truck', 100, { t: 'Slyšeli tě v celém okrese.', h: 3, nrg: -10 })
    ],
    { kdy: auto }
  ),
  S(
    'c_porod',
    'cesta',
    'baby',
    'V autobuse u cesty rodí žena.',
    [
      V(
        'Pomoct',
        'bandage',
        48,
        { t: 'Holka. Křičí jako siréna.', xp: 45, pov: { k: 8 }, bez: 'svedomi', dov: ['lec', 4] },
        { t: 'Dělal[|a] jsi, co šlo.', nrg: -15, uc: ['tma', 1] },
        { m: 'heal' }
      ),
      V('Zatopit jí', 'fire', 100, { t: 'Zvládla to sama. Teplo stačilo.', xp: 25, pov: { k: 5 }, h: 3 }, undefined, { da: [['drevo', 2]] }),
      V('Jet dál', 'end', 100, { t: 'Křik slyšíš ještě za kopcem.', uc: ['svedomi', 2] })
    ],
    { jednou: 1 }
  ),
  S(
    'c_kanystr',
    'cesta',
    'fuel',
    'U silnice stojí kanystr. Kolem čerstvé stopy.',
    [
      V('Vzít ho', 'hand', 64, { t: 'Plný. Díky, neznámý.', give: 'kanystr' }, { t: 'Byla to návnada.', boj: ['lupic', 2] }, { m: 'quiet' }),
      pryc('Ze křoví zaznělo zklamané zaklení.')
    ],
    { nap: 1, pro: 'dily' }
  ),
  S(
    'c_starec',
    'cesta',
    'walk',
    'Stařec jde pěšky k oceánu. Ze Lvova.',
    [
      V(
        'Ošetřit mu nohy',
        'heart',
        100,
        { t: 'Puchýře od Lvova až sem. Nakreslil ti, kudy nejít.', mapa: 1, h: 1, pov: { k: 5 }, xp: 25 },
        undefined,
        { umi: ['doktorka', 'lec', 25] }
      ),
      V('Dát mu chleba', 'food', 100, { t: 'Zlomil ho napůl. Půlku ti vrátil.', xp: 25, pov: { k: 3 }, food: 8, bez: 'svedomi' }, undefined, {
        da: [['chleb', 1]]
      }),
      V('Nabídnout odvoz', 'truck', 100, { t: 'Nechce. Slíbil to ženě.', xp: 12 }),
      V('Ptát se na cestu', 'map', 70, { t: 'Znal zkratku. Šel tudy dvakrát.', h: -3 }, { t: 'Zkratka vedla v kruhu.', h: 3 })
    ],
    { nap: -1 }
  ),
  S(
    'c_sanitka',
    'cesta',
    'plus',
    'Sanitka v poli. Majáček se ještě točí.',
    [
      V(
        'Otevřít',
        'door',
        62,
        { t: 'Nosítka prázdná, skříňky plné.', loot: 'lekar', n: 3 },
        { t: 'Pacient tu byl. S nákazou.', uc: ['nakaza', 4], loot: 'lekar', n: 1 },
        { m: 'loot' }
      ),
      V('Otevřít s maskou', 'mask', 100, { t: 'Vzduch stál, léky zůstaly.', loot: 'lekar', n: 4 }, undefined, { ma: ['gp5'] }),
      pryc('Majáček bliká v zrcátku dál.')
    ],
    { pro: 'leky' }
  ),
  S(
    'c_konvoj',
    'cesta',
    'truck',
    'Konvoj s obilím. Řidiči spí u volantů.',
    [
      V('Vzbudit je', 'bell', 100, { t: 'Vlci už byli u kol. Dali ti pytel.', give: 'mouka', pov: { k: 5, 'f:koop': 4 }, xp: 20 }),
      V(
        'Odsypat si',
        'hand',
        54,
        { t: 'Čtyři pytle. Nikdo se nehnul.', skl: [['obili', 18]], pov: { k: -4 }, uc: ['svedomi', 1] },
        { t: 'Nespali.', boj: ['lupic', 2], pov: { 'f:koop': -5 } },
        { m: 'quiet' }
      ),
      pryc('Ať spí.')
    ],
    { pro: 'jidlo' }
  ),
  S(
    'c_deti',
    'cesta',
    'coin',
    'Tři děti prodávají u cesty knoflíky.',
    [
      V('Naučit je počítat', 'book', 100, { t: 'Sedm knoflíků po dvou. Spočítaly ti i slevu.', pov: { k: 8 }, h: 1, xp: 25 }, undefined, {
        umi: ['ucitel', 'rec', 25]
      }),
      V(
        'Koupit hrst',
        'coin',
        22,
        { t: 'Jeden je zlatý. Vážně.', give: 'zlato', pov: { k: 3 } },
        { t: 'Obyčejné. Ale děti se smály.', pov: { k: 4 }, nrg: 6 },
        { rub: 5 }
      ),
      V('Dát jim jídlo', 'food', 100, { t: 'Rozdělily to na čtyři díly.', pov: { k: 6 }, xp: 20, bez: 'svedomi' }, undefined, { jid: 1 }),
      pryc('Zamávaly. I tak.', 'Jet dál')
    ],
    { nap: -1 }
  ),
  S('c_letadlo', 'cesta', 'plane', 'V korunách visí letadlo. Pilot taky.', [
    V(
      'Vylézt tam',
      'rope',
      56,
      { t: 'V kabině byla brašna a pistole.', loot: 'vojsko', n: 2, give: 'pistole' },
      { t: 'Větev nevydržela.', hp: -20, uc: ['zlom', 3] },
      { m: 'dodge' }
    ),
    V('Pohřbít ho', 'hrob', 100, { t: 'V kapse měl fotku a mapu.', poh: 1, xp: 40, tip: true, pov: { k: 3 }, h: 1, bez: 'svedomi' }, undefined, {
      ma: ['lopatka', 'krumpac']
    }),
    pryc('Vítr s ním pomalu otáčí.')
  ]),
  S(
    'c_nafta',
    'cesta',
    'fuel',
    'Motor kašle. Nafta v něm houstne na med.',
    [
      V('Ohřát vařičem', 'fire', 100, { t: 'Zavrčel. Poděkoval{|}.', dov: ['riz', 2] }, undefined, { ma: ['varic', 'svarecka'] }),
      V(
        'Zapálit pod ním oheň',
        'hori',
        70,
        { t: 'Staré triky jsou nejlepší.', h: 1, dov: ['riz', 3] },
        { t: 'Chytil. Uhasil[|a] jsi ho kabátem.', hp: -14, warm: -10, h: 2 },
        { da: [['drevo', 2]] }
      ),
      V('Počkat, až povolí', 'wait', 100, { t: 'Povolil. Po šesti hodinách.', h: 6, warm: -10 })
    ],
    { kdy: k => k.auto && k.pal === 'ropa' && k.mraz }
  ),
  S(
    'c_eskorta',
    'cesta',
    'zajatec',
    'Dva strážní vedou jednoho vězně.',
    [
      V('Vykoupit ho', 'coin', 100, { t: 'Ruce má mozolnaté. Děkuje.', crew: true, pov: { 'f:vor': 4 } }, undefined, { rub: 30 }),
      V('Ukázat propustku', 'badge', 100, { t: 'Předali ti ho. S razítkem.', crew: true }, undefined, { ma: ['propustka'] }),
      V('Pustit se do nich', 'fist', 100, { t: 'Vězeň si lehl na zem.', boj: ['strazny', 2], pov: { 'f:armada': -8, 'f:vor': 8 } }),
      pryc('Vězeň se neotočil.')
    ],
    { pro: 'lide' }
  ),
  S('c_obrazy', 'cesta', 'foto', 'Autobus plný obrazů z galerie. Okna rozbitá.', [
    V('Zakrýt je', 'latka', 100, { t: 'Někdo ti jednou poděkuje.', xp: 35, pov: { 'f:verici': 6, 'f:vedci': 4 }, h: 1 }, undefined, {
      da: [['latka', 2]]
    }),
    V('Vzít jeden', 'hand', 100, { t: 'Svatý se dívá vyčítavě.', give: 'ikona', uc: ['svedomi', 2] }),
    pryc('Krajina se senem se dívala za tebou.')
  ]),
  S(
    'c_pohadka',
    'cesta',
    'radio',
    'Autorádio hraje pohádku pro děti.',
    [
      V('Poslouchat', 'music', 100, { t: 'Dobře to dopadlo. V pohádce.', nrg: 18, h: 1 }),
      V('Přeladit', 'antena', 50, { t: 'Někdo hlásí volný sklad.', tip: true }, { t: 'Jen šum. A dech.' })
    ],
    { nap: -1, kdy: k => k.noc || k.auto }
  ),
  S('c_mapa', 'cesta', 'map', 'Muž prodává mapu pokladu. Dnes desátou.', [
    V('Koupit', 'coin', 38, { t: 'Křížek sedí. Neuvěřitelné.', tip: true, xp: 20 }, { t: 'Dům číslo nula. Haha.' }, { rub: 15 }),
    V(
      'Vyměnit za cigarety',
      'cig',
      55,
      { t: 'Přikreslil i vchod.', tip: true },
      { t: 'Mapa vlasti pro třetí třídu.', give: 'mapa' },
      { da: [['cigarety', 2]], dar: 1 }
    ),
    pryc('Prodává dál.', 'Projet')
  ]),
  S(
    'c_kolona2',
    'cesta',
    'people',
    'Kolona lidí s peřinami. Jdou odtamtud, kam jedeš.',
    [
      V(
        'Zeptat se proč',
        'talk',
        74,
        { t: 'Došla voda a nervy. Nakup tam levně.', cena: ['leky', 1.8], xp: 10 },
        { t: 'Nikdo neodpověděl.' },
        { m: 'talk' }
      ),
      V('Rozdat vodu', 'water', 100, { t: 'Dva se otočili a šli s tebou.', crew: 2, pov: { k: 6 } }, undefined, { da: [['voda', 3]] }),
      pryc('Peřiny vlají jako vlajky.')
    ],
    { pro: 'lide' }
  ),
  S(
    'c_vlak',
    'cesta',
    'train',
    'Rovnoběžně s tebou jede vlak. Strojvedoucí mává.',
    [
      V(
        'Závodit',
        'truck',
        52,
        { t: 'O půl kola. Hodil ti láhev.', give: 'vodka', h: -2, dov: ['riz', 4] },
        { t: 'Příkop. Vlak zahoukal soucitně.', hp: -10, h: 3 },
        { zd: 'riz' }
      ),
      V('Zamávat', 'hand', 100, { t: 'Zatroubil celou písničku.', uc: ['hudba', 1] })
    ],
    { nap: -1 }
  ),
  S('c_hranice', 'cesta', 'badge', 'Závora uprostřed ničeho. Celník chce clo.', [
    V('Zaplatit', 'coin', 100, { t: 'Razítko. Pro pořádek.', pov: { 'f:koop': 2 } }, undefined, { rub: 12 }),
    V('Napsat si potvrzení', 'razitko', 100, { t: 'Úřední razítko zmůže všechno.', xp: 15 }, undefined, { ma: ['razitko', 'propustka'] }),
    V('Objet to polem', 'truck', 60, { t: 'Závora stojí dál. Na stráži.' }, { t: 'Pole bylo rybník.', h: 4, warm: -20 }, { m: 'dodge' })
  ]),
  S(
    'c_ohen',
    'cesta',
    'fire',
    'U ohně sedí čtyři lidé a pátá konvice.',
    [
      V(
        'Uvařit z toho, co mají',
        'pot',
        100,
        { t: 'Pátá konvice čekala na někoho, kdo to umí.', food: 40, warm: 25, h: 1, pov: { k: 6 }, xp: 25 },
        undefined,
        { umi: ['kuchar', 'var', 25] }
      ),
      V(
        'Přisednout',
        'cup',
        72,
        { t: 'Vyprávěli {do}.', warm: 35, nrg: 15, tip: true, h: 3 },
        { t: 'Po probuzení chyběla konvice. A kus tvých věcí.', lose: 2, h: 3 },
        { m: 'talk' }
      ),
      V('Zahrát jim', 'music', 100, { t: 'Zpívali všichni. I ten němý.', uc: ['hudba', 1], pov: { k: 5 }, food: 20, warm: 30 }, undefined, {
        ma: ['harmonika', 'kytara']
      }),
      pryc('Ohlédli se. Neřekli nic.')
    ],
    { kdy: k => k.noc || k.mraz }
  ),
  // ——— cesta podle krajů ———
  S(
    'r_sever1',
    ['cesta', 'ulice'],
    'star',
    'Polární záře. Lidi i psi stojí a koukají.',
    [
      V('Dívat se taky', 'eye', 100, { t: 'Na chvíli nebylo nic zlého.', nrg: 20, uc: ['odvaha', 1] }),
      V(
        'Využít toho',
        'hand',
        68,
        { t: 'Tři kapsy, žádný křik.', rub: 28, uc: ['svedomi', 1] },
        { t: 'Jeden se nedíval nahoru.', pov: { m: -6 }, hp: -8 },
        { m: 'quiet' }
      )
    ],
    { kraj: ['sever', 'jakut'], nap: -1 }
  ),
  S(
    'r_sever2',
    'cesta',
    'ryby',
    'V ledu je díra a u ní opuštěná udice.',
    [
      V('Chytat', 'ryby', 66, { t: 'Braly jako před válkou.', skl: [['ryba', 4]], h: 2 }, { t: 'Zabrala bota. Pravá.', h: 2, warm: -12 }),
      V('Vzít udici', 'hand', 100, { t: 'Na vlasci bylo jméno.', give: 'udice' })
    ],
    { kraj: ['sever', 'jakut', 'dalny', 'zsibir'], pro: 'jidlo' }
  ),
  S(
    'r_stred1',
    ['cesta', 'ulice'],
    'metro',
    'Poklop metra je teplý. Zespodu to hučí.',
    [
      V(
        'Slézt',
        'dolu',
        56,
        { t: 'Zapomenutý sklad krytu.', loot: 'bedna', n: 4 },
        { t: 'Nebyl opuštěný.', rad: 10, boj: ['metrar', 2] },
        { m: 'quiet' }
      ),
      V('Zaťukat', 'hand', 55, { t: 'Tři krátké zpátky. A pytel léků.', loot: 'lekar', n: 2 }, { t: 'Hučení přestalo.' }, { m: 'talk' }),
      pryc('Boty máš teplé ještě chvíli.')
    ],
    { kraj: ['moskva'], nap: 1 }
  ),
  S(
    'r_stred3',
    ['cesta', 'ulice'],
    'cup',
    'Na stolku u cesty stojí samovary. Jeden píská.',
    [
      V('Dát si čaj', 'cup', 100, { t: 'Chutná trochu po prachu. Hřeje.', warm: 30, water: 30, pov: { k: 1 } }, undefined, { rub: 3 }),
      V(
        'Podívat se na ten, co píská',
        'search',
        54,
        { t: 'To není samovar. Je to závěr od pušky, celý.', loot: 'garaz', n: 2, give: 'soucastky', dov: ['mec', 3] },
        { t: 'Pískal schválně. Zpod stolu míří hlaveň.', boj: ['strazny', 1] },
        { m: 'loot' }
      ),
      pryc('Píská ještě za zatáčkou.')
    ],
    { kraj: ['stred'] }
  ),
  S(
    'r_stred2',
    'cesta',
    'rad',
    'Kráter. Na dně svítí voda.',
    [
      V('Nabrat vzorek', 'acid', 100, { t: 'Vědci za to dají cokoliv.', rad: 6, pov: { 'f:vedci': 9 }, rub: 40 }, undefined, {
        ma: ['gp5', 'oblek']
      }),
      V(
        'Slézt k vraku',
        'dolu',
        52,
        { t: 'Vůz ministerstva. I s kufříkem.', loot: 'trezor', n: 2, rad: 16 },
        { t: 'Voda svítila víc, než vypadala.', rad: 30, uc: ['ozar', 3] }
      ),
      V('Obejít', 'walk', 100, { t: 'Oklika, ale zdravá.', h: 3 })
    ],
    { kraj: ['stred', 'ukraj', 'ural'], nap: 1 }
  ),
  S(
    'r_povolzi1',
    'cesta',
    'boots',
    'Volha je zamrzlá. Led zpívá.',
    [
      V('Přejít po ledu', 'walk', 70, { t: 'Zpíval celou cestu. Vydržel.', h: -4 }, { t: 'Přestal zpívat.', warm: -40, lose: 2 }),
      V('Sondovat tyčí', 'search', 100, { t: 'Pomalu a suchou nohou.', h: -1 }, undefined, { ma: ['pacidlo', 'krumpac', 'lyze'] }),
      V('Po břehu', 'map', 100, { t: 'Dlouho. Ale na zemi.', h: 4 })
    ],
    { kraj: ['povolzi'], kdy: k => k.mraz }
  ),
  S(
    'r_povolzi2',
    'cesta',
    'lod',
    'Bárka s obilím uvízla na mělčině.',
    [
      V('Pomoct s ní', 'hand', 100, { t: 'Povolila na čtvrtý pokus.', nrg: -16, skl: [['mouka', 3]], pov: { k: 6 } }),
      V(
        'Vrátit se v noci',
        'moon',
        58,
        { t: 'Lehčí bárka se uvolnila sama.', skl: [['obili', 24]], pov: { k: -6 } },
        { t: 'Lodník spal s puškou.', hp: -18, pov: { k: -6 } },
        { m: 'quiet' }
      ),
      pryc('Lodník kouří a čeká na jaro.')
    ],
    { kraj: ['povolzi', 'jih', 'ukraj'], pro: 'jidlo' }
  ),
  S(
    'r_ural1',
    'cesta',
    'drat',
    'Cedule: TOTO MĚSTO NENÍ. Za ní stojí město.',
    [
      V('Ukázat propustku', 'badge', 100, { t: 'Zasalutovali. Skříně nezamykají.', loot: 'vojsko', n: 4 }, undefined, { ma: ['propustka'] }),
      V(
        'Prolézt plotem',
        'slip',
        46,
        { t: 'Zbrojnice. Na štítku rok 1961.', loot: 'zbrane', n: 2 },
        { t: 'Plot taky nebyl opuštěný.', boj: ['ostraha', 2] },
        { m: 'quiet' }
      ),
      pryc('V zrcátku tam opravdu nic není.', 'Couvat')
    ],
    { kraj: ['ural', 'zsibir', 'kazach'], nap: 1 }
  ),
  S(
    'r_ural2',
    ['cesta', 'ulice'],
    'hut',
    'Z hutě teče struska přes silnici. Svítí.',
    [
      V('Ohřát se', 'fire', 100, { t: 'Nejlepší topení v kraji.', warm: 50, h: 1 }),
      V('Nabrat ocel', 'pick', 64, { t: 'Ještě teplá, ale tvoje.', skl: [['ocel', 9]] }, { t: 'Bota se vypařila. Druhá skoro.', hp: -16 })
    ],
    { kraj: ['ural', 'ukraj'], pro: 'dily' }
  ),
  S(
    'r_zsibir1',
    'cesta',
    'hori',
    'Hoří plyn. Kolem roste tráva, uprostřed zimy.',
    [
      V('Přespat tu', 'sleep', 100, { t: 'Spal[|a] jsi v tričku.', h: 6, nrg: 38, warm: 60 }),
      V('Načepovat plyn', 'plyn', 58, { t: 'Lahev syčí spokojeně.', give: 'plyn' }, { t: 'Obočí doroste.', hp: -20 }, { m: 'chem' })
    ],
    { kraj: ['zsibir'], pro: 'teplo' }
  ),
  S(
    'r_zsibir2',
    'cesta',
    'vlna',
    'Dřevěná cesta mizí v bažině.',
    [
      V('Zkusit to', 'walk', 54, { t: 'Prkno za prknem.', h: -3 }, { t: 'Bažina si vzala daň.', lose: 2, h: 5 }, { m: 'dodge' }),
      V('Obejít', 'map', 100, { t: 'Komáři šli s tebou.', h: 5, hp: -3 })
    ],
    { kraj: ['zsibir', 'pobalti'], kdy: k => !k.mraz }
  ),
  S(
    'r_vsibir1',
    'cesta',
    'les',
    'Tajga. Dva dny nic a pak jedny dveře.',
    [
      V(
        'Zaklepat',
        'hand',
        62,
        { t: 'Poustevník. Nalil čaj a mlčel.', nrg: 20, warm: 40, give: 'med' },
        { t: 'Lovec. Z tajgy neodcházejí svědci.', boj: ['lovec', 1] },
        { m: 'talk' }
      ),
      V('Nechat dárek', 'gift', 100, { t: 'Ráno ležela na prahu kožešina.', give: 'kozesina' }, undefined, { da: [['sul', 1]], dar: 1 }),
      pryc('Kouř z komína tě chvíli sledoval.')
    ],
    { kraj: ['vsibir', 'jakut', 'dalny'] }
  ),
  S(
    'r_vsibir2',
    'cesta',
    'dog',
    'Medvěd sedí u silnice jako pes.',
    [
      V('Hodit mu maso', 'meat', 100, { t: 'Šel s tebou až k řece.', xp: 30, uc: ['odvaha', 1] }, undefined, { dar: 1, da: [['maso', 1]] }),
      V('Čekat', 'wait', 74, { t: 'Zívl a odešel.', h: 2 }, { t: 'Nečekal on.', boj: ['medved', 1] }),
      V('Na něj', 'swords', 100, { t: 'Vstal. Je ho hodně.', boj: ['medved', 1] })
    ],
    { kraj: ['vsibir', 'dalny', 'ural'], nap: 1 }
  ),
  S(
    'r_jakut1',
    ['cesta', 'ulice'],
    'mrzne',
    'Minus šedesát. Dech padá na zem a cinká.',
    [
      V('Rozdělat oheň', 'fire', 100, { t: 'Plamen je taky zmrzlý. Ale hřeje.', warm: 25 }, undefined, { da: [['drevo', 2]] }),
      V(
        'Neztratit krok',
        'run',
        48,
        { t: '[Došel|Došla] jsi dřív než mráz.', nrg: -15, xp: 15 },
        { t: 'Došel dřív on.', warm: -45, uc: ['nachlaz', 3] }
      ),
      V('Zahrabat se', 'snow', 100, { t: 'Ve sněhu je tepleji. Skoro.', h: 5, warm: -8 })
    ],
    { kraj: ['jakut'], nap: 1, kdy: k => k.mraz }
  ),
  S(
    'r_jakut2',
    'cesta',
    'lebka',
    'Ze zmrzlé země čouhá kel.',
    [
      V(
        'Vykopat',
        'pick',
        78,
        { t: 'Mamut. Kooperativa zaplatila hned.', rub: 130, h: 2 },
        { t: 'Zlomil se. Kus aspoň zbyl.', rub: 35, h: 2 },
        { ma: ['krumpac', 'lopatka'] }
      ),
      V('Zapsat místo', 'map', 100, { t: 'Vědci ti pošlou děkovný dopis.', pov: { 'f:vedci': 8 }, xp: 25 })
    ],
    { kraj: ['jakut', 'vsibir'], pro: 'rub', jednou: 1 }
  ),
  S(
    'r_dalny1',
    ['cesta', 'ulice'],
    'lod',
    'V zátoce bliká člun bez vlajky.',
    [
      V(
        'Zablikat zpátky',
        'torch',
        62,
        { t: 'Pašeráci. Spletli si tě s kupcem.', give: 'dziny', pov: { 'f:vor': 5 } },
        { t: 'Špatný signál.', boj: ['paserak', 2] },
        { m: 'talk' }
      ),
      V('Nahlásit je', 'badge', 100, { t: 'Vojáci děkují. Vorové ne.', pov: { 'f:armada': 7, 'f:vor': -8 }, rub: 25 }),
      pryc('Zhasl. Neviděl[|a] jsi nic.')
    ],
    { kraj: ['dalny', 'pobalti', 'jih'] }
  ),
  S(
    'r_dalny2',
    'cesta',
    'lod',
    'Vrak lodi. V podpalubí někdo bubnuje.',
    [
      V(
        'Jít dovnitř',
        'dolu',
        58,
        { t: 'Lodník. Bubnoval si pro radost.', crew: true, rem: ['riz', 'lodník', 1] },
        { t: 'Bubnoval, aby tě přilákal.', boj: ['paserak', 2] }
      ),
      V('Bubnovat taky', 'music', 100, { t: 'Skladba na čtyři ruce. Hodil lano a bednu.', loot: 'bedna', n: 2, uc: ['hudba', 1] }, undefined, {
        cls: 'hudebnik'
      }),
      pryc('Rytmus máš v hlavě až do večera.')
    ],
    { kraj: ['dalny', 'sever', 'asie'] }
  ),
  S(
    'r_jih1',
    'cesta',
    'coin',
    'Mýto na silnici: deset rublů, nebo bota.',
    [
      V('Zaplatit', 'coin', 100, { t: 'Dostal[|a] jsi účtenku.' }, undefined, { rub: 10 }),
      V('Dát botu', 'boots', 100, { t: 'Levou. Pravou příště.', warm: -14 }),
      V('Projet', 'run', 46, { t: 'Závora byla z papíru.', xp: 15 }, { t: 'Kozáci ne.', boj: ['kozak', 2] }, { m: 'melee' })
    ],
    { kraj: ['jih', 'ukraj', 'kavkaz'] }
  ),
  S(
    'r_jih2',
    ['cesta', 'ulice'],
    'vlna',
    'Lázně. Voda je pořád teplá.',
    [
      V('Vlézt tam', 'warm', 100, { t: 'Dvě hodiny bez konce světa.', h: 2, warm: 60, nrg: 25, bez: 'nachlaz' }),
      V(
        'Projít šatnu',
        'search',
        60,
        { t: 'Lidé si odkládají i starosti.', loot: 'kufr', n: 3, uc: ['svedomi', 1] },
        { t: 'Lázeňský má tvrdou ruku.', hp: -10, pov: { m: -4 } },
        { m: 'quiet' }
      )
    ],
    { kraj: ['jih', 'kavkaz'], nap: -1, pro: 'teplo' }
  ),
  S(
    'r_ukraj1',
    'cesta',
    'rad',
    'Zóna. Ruské kolo se točí samo.',
    [
      V(
        'Svézt se',
        'star',
        60,
        { t: 'Shora je vidět všechno. I sklad.', tip: true, uc: ['odvaha', 1], rad: 5 },
        { t: 'Zastavilo nahoře. Na hodinu.', rad: 22, h: 1 }
      ),
      V(
        'Vypnout ho',
        'bolt',
        100,
        {
          t: 'Ticho. Vzal[|a] sis motor.',
          skl: [
            ['civka', 2],
            ['cu', 2]
          ],
          rad: 6
        },
        undefined,
        { dov: ['mec', 15] }
      ),
      pryc('Točí se, dokud ho vidíš.')
    ],
    { kraj: ['ukraj', 'pobalti'], nap: 1 }
  ),
  S(
    'r_ukraj2',
    'cesta',
    'uhli',
    'Halda hoří zevnitř. Je na ní teplo.',
    [
      V('Přespat', 'sleep', 100, { t: 'Zem pod tebou oddechovala.', h: 6, nrg: 30, warm: 45 }),
      V('Nakopat uhlí', 'pick', 100, { t: 'Plný kýbl. A další.', skl: [['uhli', 16]], nrg: -14 })
    ],
    { kraj: ['ukraj', 'kazach', 'sever'], pro: 'teplo' }
  ),
  S(
    'r_pobalti1',
    'cesta',
    'hrob',
    'Rašelina vrátila muže v kabátu. Starého sto let.',
    [
      V('Pohřbít ho', 'krize', 100, { t: 'Někdo se díval z lesa. Kývl.', pov: { k: 7 }, xp: 25, h: 1 }),
      V('Prohledat', 'hand', 100, { t: 'Car mu dal medaili.', give: 'medaile', uc: ['svedomi', 2], pov: { k: -3 } })
    ],
    { kraj: ['pobalti'], jednou: 1 }
  ),
  S(
    'r_pobalti2',
    'cesta',
    'svicka',
    'V lese svítí lampičky. Desítky.',
    [
      V(
        'Jít za nimi',
        'walk',
        58,
        { t: 'Lidé z lesa. Nakrmili tě.', food: 45, water: 30, pov: { k: 6 } },
        { t: 'Bludičky. Bažina se smála.', h: 5, warm: -22 },
        { m: 'light' }
      ),
      V('Zapálit svou', 'fire', 100, { t: 'Jedna se oddělila a dovedla tě na cestu.', h: -2, xp: 15 }, undefined, { da: [['svicka', 1]] }),
      pryc('Jedna po druhé zhasly.')
    ],
    { kraj: ['pobalti', 'vsibir'], kdy: k => k.noc }
  ),
  S(
    'r_kavkaz1',
    ['cesta', 'ulice'],
    'cup',
    'Cizí vesnice. Prostírají pro tebe.',
    [
      V('Sednout si', 'food', 100, { t: 'Sedm přípitků. Na každého jeden.', h: 3, food: 60, water: 40, pov: { k: 8 }, uc: ['hostina', 1] }),
      V('Přinést víno', 'gift', 100, { t: 'Teď jsi rodina.', h: 3, food: 60, pov: { k: 18 }, uc: ['hostina', 1], xp: 25 }, undefined, {
        da: [['vino', 1]]
      }),
      V('Spěchám', 'end', 100, { t: 'Tohle se tu neříká.', pov: { k: -8 } })
    ],
    { kraj: ['kavkaz'], nap: -1, pro: 'jidlo' }
  ),
  S(
    'r_kavkaz2',
    'cesta',
    'hory',
    'Lanovka visí nad propastí. Prý drží.',
    [
      V('Nastoupit', 'hand', 72, { t: 'Orel letěl vedle tebe.', h: -4, xp: 15 }, { t: 'Prý. Skočil[|a] jsi do příkopu.', hp: -22, h: 2 }),
      V('Opravit lano', 'wrench', 100, { t: 'Vesnice má zase školu.', h: -2, pov: { k: 9 } }, undefined, { da: [['lano', 1]], dov: ['mec', 12] }),
      V('Pěšky', 'walk', 100, { t: 'Kolena to nezapomenou.', h: 4, nrg: -18 })
    ],
    { kraj: ['kavkaz', 'asie'] }
  ),
  S(
    'r_kazach1',
    'cesta',
    'velbloud',
    'Stepí táhne karavana velbloudů.',
    [
      V(
        'Vyměnit cigarety',
        'cig',
        100,
        {
          t: 'Kumys, kožešina a kletba navrch.',
          skl: [
            ['kumys', 2],
            ['kozesina', 1]
          ]
        },
        undefined,
        { da: [['cigarety', 2]], dar: 1 }
      ),
      V('Jít s nimi', 'walk', 100, { t: 'Velbloud ti snědl čepici. Skoro.', h: 4, food: 20, water: 20, nrg: 8, pov: { k: 4 } }),
      pryc('Zvonky slyšíš, i když už nejsou.')
    ],
    { kraj: ['kazach', 'asie'] }
  ),
  S(
    'r_kazach2',
    'cesta',
    'raketa',
    'Ve stepi leží stupeň rakety. Ještě teplý.',
    [
      V(
        'Rozebrat',
        'bourat',
        62,
        {
          t: 'Titan. Skoro nic neváží.',
          skl: [
            ['titan', 2],
            ['hlinik', 5]
          ],
          h: 2
        },
        { t: 'Palivo ještě spalo.', hp: -16, rad: 10 },
        { m: 'oprava' }
      ),
      V('Zavolat vědce', 'veda', 100, { t: 'Přijeli za hodinu. S dortem.', pov: { 'f:vedci': 11 }, food: 25 }, undefined, { ma: ['vysilacka'] }),
      pryc('Praská, jak chladne.')
    ],
    { kraj: ['kazach'], pro: 'dily' }
  ),
  S(
    'r_asie1',
    ['cesta', 'ulice'],
    'water',
    'Studna. Vedle ní stařec s puškou.',
    [
      V('Zaplatit', 'coin', 100, { t: 'Studená. Zuby cinkají.', water: 70 }, undefined, { rub: 5 }),
      V('Opravit čerpadlo', 'wrench', 100, { t: 'Teď piješ zadarmo. Napořád.', water: 80, pov: { k: 9 }, studna: 1 }, undefined, {
        dov: ['mec', 14]
      }),
      V(
        'Počkat na tmu',
        'moon',
        54,
        { t: 'Spal s otevřenýma očima. Ale spal.', water: 70 },
        { t: 'Nespal.', boj: ['basmac', 1], pov: { k: -5 } },
        { m: 'quiet' }
      )
    ],
    { kraj: ['asie', 'kazach', 'kavkaz'], kdy: k => !k.studna }
  ),
  S(
    'r_studna',
    'ulice',
    'water',
    'Stařec u studny zvedne ruku. Puška visí na hřebíku.',
    [
      V('Napít se', 'water', 100, { t: 'Nabral ti sám. Čerpadlo ani nevrzlo.', water: 80, nrg: 6 }),
      V('Rozlomit s ním chleba', 'food', 100, { t: 'Ze studny vytáhl chladný meloun.', water: 70, food: 30, nrg: 14, xp: 15 }, undefined, {
        da: [['chleb', 1]],
        dar: 1
      })
    ],
    { kraj: ['asie', 'kazach', 'kavkaz'], kdy: k => k.studna, nap: -1 }
  ),
  S(
    'r_asie2',
    'cesta',
    'mesita',
    'Písek odkryl mozaiku. Celou zeď.',
    [
      V('Dívat se', 'eye', 100, { t: 'Modrá, jakou jsi zapomněl[|a].', xp: 25, nrg: 10 }),
      V('Vysekat kus', 'pick', 100, { t: 'Vejde se do batohu. Modrá zůstala na prstech.', give: 'misa', pov: { k: -7 }, uc: ['svedomi', 1] }),
      V('Vyfotit', 'foto', 100, { t: 'Kdo ví, jestli tu bude zítra.', poh: 'asie', rub: 25, pov: { k: 4 } }, undefined, { ma: ['fotak'] })
    ],
    { kraj: ['asie'], nap: -1 }
  ),
  // ——— ulice ———
  S(
    'u_fronta',
    'ulice',
    'people',
    'Fronta. Nikdo neví na co.',
    [
      V(
        'Stoupnout si',
        'wait',
        62,
        { t: 'Na všechno. A ještě zbylo.', h: 2, loot: 'kiosek', n: 3 },
        { t: 'Došlo to. Přesně na tobě.', h: 2 },
        { m: 'loot' }
      ),
      V(
        'Předběhnout',
        'fist',
        36,
        { t: 'Nikdo si netroufl.', loot: 'kiosek', n: 2, pov: { m: -3 } },
        { t: 'Troufli si všichni.', hp: -10, pov: { m: -5 } },
        { m: 'talk' }
      ),
      V('Prodat své místo', 'coin', 100, { t: 'Nejlepší obchod dne.', h: 1, rub: 18 }, undefined, { dov: ['obc', 12] })
    ],
    { pro: 'jidlo' }
  ),
  S(
    'u_pohreb',
    'ulice',
    'hrob',
    'Čtyři nesou rakev. Pátý chybí.',
    [
      V('Poslechnout rakev', 'ear', 100, { t: 'Tluče to. Pomalu, ale tluče.', pov: { m: 10 }, xp: 40, dal: ['u_pohreb2', 5] }, undefined, {
        umi: ['doktorka', 'lec', 25]
      }),
      V('Vzít za roh', 'hand', 100, { t: 'Nebyla těžká. To bylo to nejhorší.', nrg: -10, pov: { m: 7 }, xp: 15, bez: 'svedomi', h: 1 }),
      V('Smeknout', 'head', 100, { t: 'Někdo si toho všiml.', pov: { m: 1 } })
    ],
    { nap: -1 }
  ),
  S(
    'u_sachy',
    'ulice',
    'brain',
    'Dva dědové hrají šach o poslední cigaretu.',
    [
      V('Poradit bílému', 'talk', 52, { t: 'Mat třetím tahem.', pov: { m: 3 }, tip: true }, { t: 'Oba jsou uražení.', pov: { m: -2 } }),
      V('Vyzvat vítěze', 'fist', 100, { t: 'Remíza po dvou hodinách. Pozvali tě na čaj.', h: 2, warm: 20, pov: { m: 5 } }, undefined, {
        a: ['roz', 6]
      }),
      V('Dát jim druhou', 'cig', 100, { t: 'Teď nehrají o nic. A přece hrají.', pov: { m: 5 } }, undefined, { da: [['cigarety', 1]] })
    ],
    { nap: -1 }
  ),
  S(
    'u_koule',
    'ulice',
    'snow',
    'Děti házejí koule po tvém stínu.',
    [
      V('Vrátit jim to', 'hand', 100, { t: 'Prohrál[|a] jsi na celé čáře.', warm: -8, uc: ['odvaha', 1], pov: { m: 4 } }),
      V('Zavrčet', 'vztek', 100, { t: 'Utekly. Jedno ztratilo rukavice.', give: 'rukavice', pov: { m: -2 } })
    ],
    { nap: -1, kdy: k => k.mraz && !k.noc }
  ),
  S(
    'u_stopy',
    'ulice',
    'boots',
    'Tvoje vlastní stopy. Vedou do zdi.',
    [
      V('Zaťukat na zeď', 'hand', 46, { t: 'Dutá. A za ní plno.', loot: 'bedna', n: 3 }, { t: 'Něco zaťukalo zpátky.', uc: ['tma', 1] }),
      V('Zamést je', 'snow', 100, { t: 'Lepší nevědět.', calm: 0, xp: 8 })
    ],
    { nap: 1, kdy: k => k.noc }
  ),
  S(
    'u_autobus',
    'ulice',
    'bus',
    'Autobus číslo nula. Prázdný. Otevřel dveře.',
    [
      V(
        'Nastoupit',
        'door',
        54,
        { t: 'Vystoupil[|a] jsi u bedny. Bus zmizel.', loot: 'bedna', n: 3, h: 1 },
        { t: 'Jezdil dokola {do}.', h: 6, nrg: 15 }
      ),
      V('Zamávat řidiči', 'hand', 100, { t: 'Volant se otočil sám. Asi vítr.' })
    ],
    { nap: 1 }
  ),
  S('u_opilec', 'ulice', 'vodka', 'Opilec objímá lampu a zpívá jí.', [
    V('Odvést ho domů', 'home', 100, { t: 'Doma měl sedm dětí a čaj.', h: 1, pov: { m: 5 }, warm: 15 }),
    V('Zpívat s ním', 'music', 100, { t: 'Druhý hlas ti jde.', uc: ['hudba', 1], h: 1 }),
    V(
      'Obrat ho',
      'hand',
      70,
      { t: 'Měl víc, než vypadal.', rub: 22, uc: ['svedomi', 1] },
      { t: 'Lampa to viděla. A celý dům taky.', pov: { m: -8 } },
      { m: 'quiet' }
    )
  ]),
  S(
    'u_kontrola',
    'ulice',
    'badge',
    'Páska na rukávu: KONTROLA DOKLADŮ.',
    [
      V('Ukázat pas', 'badge', 74, { t: 'Fotka sedí. Jméno taky.' }, { t: 'Něco se jim nezdálo. Pokuta.', rub: -20 }, { m: 'talk' }),
      V('Ukázat odznak', 'medaile', 100, { t: 'Srazili paty.', pov: { 'f:armada': 2 }, xp: 10 }, undefined, { ma: ['odznak', 'propustka'] }),
      V('Zmizet', 'run', 58, { t: 'Křičeli číslo domu. Špatné.' }, { t: 'Doběhli tě.', boj: ['strazny', 1] }, { m: 'quiet' })
    ],
    { nap: 1, kdy: k => k.pop > 1 }
  ),
  S(
    'u_rozhlas',
    'ulice',
    'radio',
    'Rozhlas na sloupu čte jména. Jedno je tvoje.',
    [
      V('Poslouchat dál', 'ear', 54, { t: 'Balík na poště. Okénko tři.', poh: 1, tip: true, xp: 15 }, { t: 'Pak přečetl datum.', uc: ['tma', 1] }),
      V('Ustřihnout drát', 'wire', 100, { t: 'Čte dál. Bez drátu.', skl: [['drat', 3]] })
    ],
    { nap: 1 }
  ),
  S(
    'u_rampouch',
    'ulice',
    'cold',
    'Rampouch velký jako raketa. Pod ním batoh.',
    [
      V('Pro batoh', 'run', 60, { t: 'Spadl až za tebou.', loot: 'kufr', n: 3 }, { t: 'Nespadl celý. Naštěstí.', hp: -20 }, { m: 'dodge' }),
      V('Sestřelit ho', 'target', 100, { t: 'Vystřelil[|a] jsi zimu.', loot: 'kufr', n: 3 }, undefined, { dov: ['str', 12], strel: 1 }),
      pryc('Batoh tu bude i zítra. Nebo ne.')
    ],
    { kdy: k => k.mraz, nap: 1 }
  ),
  S(
    'u_kocka',
    'ulice',
    'cat',
    'Kočka vede za sebou tři lidi. Jdou potichu.',
    [
      V('Jít taky', 'walk', 62, { t: 'Zapomenutý sklad ryb. Kočka věděla.', loot: 'ryby', n: 3 }, { t: 'Vedla vás na procházku.', h: 1, nrg: 5 }),
      V('Pohladit ji', 'hand', 45, { t: 'Od teď jde s tebou.', zver: 'kocka', xp: 15 }, { t: 'Podívala se skrz tebe.' })
    ],
    { nap: -1 }
  ),
  S(
    'u_petice',
    'ulice',
    'list',
    'Podepiš petici za zrušení zimy.',
    [
      V('Podepsat', 'note', 100, { t: 'Číslo 4 812.', pov: { m: 2 } }),
      V('Chtít za to čaj', 'cup', 62, { t: 'Férová nabídka.', give: 'caj' }, { t: 'Podpis bez přesvědčení nechtějí.' }, { m: 'talk' }),
      V('Založit další', 'crown', 100, { t: 'Za zrušení pondělí. Chytlo se to.', pov: { m: 7 }, xp: 20 }, undefined, { dov: ['rec', 18] })
    ],
    { nap: -1, kdy: k => k.mraz }
  ),
  S(
    'u_slepec',
    'ulice',
    'ear',
    'Slepec poznal tvoje kroky. „Zase ty.“',
    [
      V('Sednout si', 'cup', 100, { t: 'Slyší celé město. Řekl ti kousek.', h: 1, tip: true }),
      V('Dát cigaretu', 'cig', 100, { t: 'Dělal v bance. Pamatuje si čísla.', kod: 1 }, undefined, { da: [['cigarety', 1]] })
    ],
    { nap: -1 }
  ),
  S(
    'u_klice',
    'ulice',
    'keys',
    'Paní prodává klíče od domů, které už nestojí.',
    [
      V('Poznat ty živé', 'key', 100, { t: 'Jeden ještě něco otevře. Paní zbledla a dala ti ho.', give: 'klice', xp: 20 }, undefined, {
        umi: ['zlodejka', 'zam', 25]
      }),
      V('Koupit svazek', 'coin', 100, { t: 'Jeden něco otevře. Vždycky.', give: 'klice', pov: { m: 1 } }, undefined, { rub: 12 }),
      V('Vyslechnout ji', 'heart', 100, { t: 'Číslo 7, tam se tančilo.', h: 1, xp: 12, bez: 'svedomi' })
    ],
    { nap: -1 }
  ),
  S(
    'u_lednice',
    'ulice',
    'fist',
    'Dva se perou o ledničku. Prázdnou.',
    [
      V(
        'Rozsoudit je',
        'talk',
        54,
        { t: 'Jeden má dveře, druhý zbytek.', pov: { m: 6 }, xp: 15 },
        { t: 'Shodli se. Na tobě.', hp: -12 },
        { m: 'talk' }
      ),
      V('Počkat', 'wait', 100, {
        t: 'Oba odpadli. Lednička je tvoje.',
        h: 1,
        skl: [
          ['civka', 1],
          ['cu', 1],
          ['soucastky', 4]
        ]
      }),
      V('Vážně se podívat', 'vztek', 100, { t: 'Omluvili se jí i tobě.', pov: { m: 4 } }, undefined, { um: 'recVaha' })
    ],
    { pro: 'dily' }
  ),
  S(
    'u_fotograf',
    'ulice',
    'foto',
    'Fotograf chce tvůj obličej do výlohy.',
    [
      V('Zapózovat', 'face', 100, { t: 'Lidé si na tebe ukazují. Hezky.', poh: 1, pov: { m: 6 }, h: 1 }),
      V('Vzít si honorář', 'coin', 58, { t: 'Umění něco stojí.', rub: 14, pov: { m: 2 } }, { t: 'Vyfotil radši koně.' }, { m: 'trade' })
    ],
    { nap: -1, jednou: 1 }
  ),
  S(
    'u_odvod',
    'ulice',
    'armada',
    'Vojáci berou lidi rovnou z ulice.',
    [
      V('Zavelet rozchod', 'rozhlas', 100, { t: 'Poslechli. Ze zvyku.', pov: { m: 8 }, xp: 30 }, undefined, { umi: ['veteran', 'vel', 25] }),
      V('Schovat se', 'quiet', 66, { t: 'Popelnice má své výhody.' }, { t: 'Kopal[|a] jsi zákop {do}.', h: 8, nrg: -30 }, { m: 'quiet' }),
      V('Přihlásit se na den', 'hand', 100, { t: 'Zákop, polévka, žold.', h: 8, rub: 38, food: 25, nrg: -25, pov: { 'f:armada': 9 } }),
      V('Uplatit je', 'coin', 100, { t: 'Neviděli tě. Dvakrát.' }, undefined, { rub: 15 })
    ],
    { nap: 1, pro: 'rub', kdy: k => k.den > 3 }
  ),
  S('u_cisterna', 'ulice', 'water', 'Cisterna s vodou. Ventil hlídá dítě.', [
    V('Koupit', 'coin', 100, { t: 'Přesně odměřeno. Bude z něj ministr.', water: 60, skl: [['voda', 2]] }, undefined, { rub: 4 }),
    V('Dát čokoládu', 'gift', 100, { t: 'Ventil teče, ministr žvýká.', water: 60, skl: [['voda', 8]], pov: { m: 4 } }, undefined, {
      da: [['cokolada', 1]]
    }),
    V('Utáhnout ventil', 'wrench', 100, { t: 'Kapal týden. Teď ne.', water: 60, pov: { m: 5 } }, undefined, { dov: ['mec', 8] }),
    pryc('Dítě si tě zapsalo.')
  ]),
  S(
    'u_sirena',
    'ulice',
    'sirena',
    'Siréna. Všichni si lehnou. Nic neletí.',
    [
      V('Lehnout si', 'dolu', 100, { t: 'Vedle tebe ležel kdosi a smál se.', warm: -8, pov: { m: 1 } }),
      V('Zůstat stát', 'person', 100, { t: 'Pamatují si, kdo stál.', uc: ['odvaha', 1], pov: { m: 3 } }),
      V(
        'Obejít kapsy',
        'hand',
        62,
        { t: 'Leželi hezky v řadě.', rub: 34, uc: ['svedomi', 2] },
        { t: 'Jeden ležel čelem k tobě.', hp: -14, pov: { m: -12 } },
        { m: 'quiet' }
      )
    ],
    { nap: 1 }
  ),
  S(
    'u_strom',
    'ulice',
    'les',
    'Uprostřed dvora stojí jolka. Holá.',
    [
      V('Dát tam žárovku', 'bulb', 100, { t: 'Do večera jich viselo dvacet.', nal: 1, pov: { m: 9 }, xp: 20 }, undefined, { da: [['zarovka', 1]] }),
      V('Pokácet', 'sekera', 100, { t: 'Hoří jako obyčejné dřevo.', skl: [['drevo', 7]], pov: { m: -7 } }),
      pryc('Sníh na ní vypadá jako ozdoby.')
    ],
    { kdy: k => k.rok === 0 && k.snih, nap: -1, jednou: 1 }
  ),
  S(
    'u_zubar',
    'ulice',
    'person',
    'Zubař ordinuje na lavičce. Kleště má čisté.',
    [
      V('Nechat si pomoct', 'face', 100, { t: 'Ani ses nenadechl[|a].', hp: -4, uc: ['vyspany', 1], xp: 8 }, undefined, { rub: 8 }),
      V('Prodat mu líh', 'vodka', 100, { t: 'Půlku vypil pacient.', rub: 32 }, undefined, { da: [['vodka', 1]] }),
      pryc('Další, prosím!')
    ],
    { pro: 'rub' }
  ),
  S(
    'u_papousek',
    'ulice',
    'note',
    'Papoušek na drátě opakuje pořád jedno číslo.',
    [
      V('Zapsat si ho', 'note', 100, { t: 'Tři, sedm, tři, jedna. Někam patří.', kod: 1 }),
      V(
        'Naučit ho větu',
        'talk',
        56,
        { t: 'Teď celá ulice zná tvoje jméno.', pov: { m: 8 } },
        { t: 'Naučil on tebe. Je to sprosté.', uc: ['hudba', 1] },
        { m: 'talk' }
      )
    ],
    { nap: -1, jednou: 1 }
  ),
  S(
    'u_zlodej',
    'ulice',
    'run',
    'Někdo ti sáhl do batohu a běží.',
    [
      V(
        'Běžet za ním',
        'run',
        56,
        { t: 'Zakopl. Vrátil to. I něco navíc.', loot: 'kufr', n: 2 },
        { t: 'Zná dvory líp než ty.', lose: 1, nrg: -10 },
        { m: 'dodge' }
      ),
      V('Zakřičet jméno', 'talk', 100, { t: 'Trefil[|a] ses! Zastavil a vrátil to.', xp: 15 }, undefined, { str: 'pamet' }),
      V('Mávnout rukou', 'hand', 100, { t: 'Snad to potřeboval víc.', lose: 1, bez: 'svedomi' })
    ],
    { nap: 1 }
  ),
  S(
    'u_kazatel',
    'ulice',
    'krize',
    'Kazatel na bedně. „Světlo se vrátí!“',
    [
      V('Ukázat na svá okna', 'window', 100, { t: 'Klekli si. Trapné, ale milé.', pov: { m: 8, 'f:verici': 10 } }, undefined, {}),
      V('Dát svíčku', 'svicka', 100, { t: 'Zapálil ji od druhé.', pov: { 'f:verici': 7 }, bez: 'svedomi' }, undefined, { da: [['svicka', 1]] }),
      V(
        'Hádat se',
        'conv',
        46,
        { t: 'Vyhrál[|a] jsi. Bedna je tvoje.', loot: 'bedna', n: 2, pov: { 'f:vedci': 4 } },
        { t: 'Vyhrál dav.', hp: -8, pov: { 'f:verici': -6 } },
        { m: 'talk' }
      )
    ],
    { kdy: k => k.okna > 3 }
  ),
  S(
    'u_stavka',
    'ulice',
    'hlasuj',
    'Stávka. Nesou transparent bez nápisu.',
    [
      V('Napsat jim ho', 'barva', 100, { t: 'CHLEBA. Prosté a pravdivé.', pov: { 'f:odbory': 9, m: 4 } }, undefined, { dar: 1, da: [['barva', 1]] }),
      V('Přidat se', 'people', 100, { t: 'Šli jste třikrát kolem bloku.', h: 2, pov: { 'f:odbory': 5 } }),
      V(
        'Nabídnout práci',
        'hammer',
        58,
        { t: 'Jeden odložil tyč a šel.', crew: true, pov: { 'f:odbory': -3 } },
        { t: 'Stávkokaz! Rozprchli jste se.', hp: -8, pov: { 'f:odbory': -5 } },
        { m: 'veleni' }
      )
    ],
    { kdy: k => k.pop > 1, pro: 'lide' }
  ),
  S(
    'u_pes',
    'ulice',
    'dog',
    'Za tebou jde pes. Už hodnou chvíli.',
    [
      V('Dát mu maso', 'meat', 100, { t: 'Rozhodnuto. Je tvůj.', zver: 'pes', xp: 20 }, undefined, { da: [['maso', 1]] }),
      V('Zavolat ho', 'talk', 60, { t: 'Přiběhl jako kulka.', zver: 'pes', xp: 15 }, { t: 'Přiběhla celá smečka.', boj: ['pes', 3] }, { m: 'talk' }),
      V('Zahnat ho', 'vztek', 100, { t: 'Ohlédl se jen jednou.' })
    ],
    { jednou: 1 }
  ),
  // ——— dům ———
  S(
    'd_pohadka',
    'dum',
    'key',
    'Kluk na schodech má klíč. Chce za něj pohádku.',
    [
      V('Vyprávět', 'talk', 70, { t: 'Usnul před koncem. Klíč ti nechal.', give: 'klice', calm: 8 }, { t: '„Tuhle znám. Vlk umře.“' }, { m: 'talk' }),
      V('Dát čokoládu', 'gift', 100, { t: 'A ještě ukázal, kam pasuje.', give: 'klice', tip: true, calm: 5 }, undefined, { da: [['cokolada', 1]] })
    ],
    { nap: -1 }
  ),
  S(
    'd_lavice',
    'dum',
    'book',
    'Byt plný školních lavic. V jedné sedí kluk.',
    [
      V('Učit', 'book', 100, { t: 'Zítra přijdou i ostatní.', dal: ['d_lavice2', 4], h: 1, pov: { m: 8 }, xp: 30 }, undefined, {
        umi: ['ucitel', 'rec', 25]
      }),
      V('Sednout si vedle', 'person', 100, { t: 'Naučil tě násobilku sedmi.', dal: ['d_lavice2', 4], xp: 18, h: 1 }),
      V('Dát mu knihu', 'gift', 100, { t: 'Začal číst nahlas. Pěkně.', dal: ['d_lavice2', 4], calm: 14, pov: { m: 4 } }, undefined, {
        da: [['kniha', 1]]
      })
    ],
    { nap: -1 }
  ),
  S('d_hospoda', 'dum', 'cup', 'V kuchyni je hospoda. Cedule: TICHO, PIJE SE.', [
    V('Dát si jednu', 'vodka', 100, { t: 'Barman šeptá adresy.', uc: ['opily', 1], tip: true }, undefined, { rub: 6 }),
    V('Zahrát si', 'dice', 48, { t: 'Odcházíš bohatší a rychle.', rub: 26 }, { t: 'Kostky mají svůj názor.', rub: -18 }, { az: 18 }),
    V('Udat je', 'badge', 100, { t: 'Zavřeli. Celý dům tě nenávidí.', pov: { 'f:odbory': 6, 'f:vor': -9 }, calm: -30 })
  ]),
  S(
    'd_palirna',
    'dum',
    'pot',
    'Aparát bublá. Nikdo u něj není.',
    [
      V('Ochutnat', 'vodka', 56, { t: 'Hladké jako sníh.', give: 'vodka', uc: ['opily', 1] }, { t: 'Metyl. Skoro.', uc: ['otrava', 2] }),
      V('Rozebrat', 'bourat', 100, {
        t: 'Měď se hodí vždycky.',
        skl: [
          ['cu', 3],
          ['trubka', 2]
        ],
        calm: -14
      }),
      V('Doladit ho', 'acid', 100, { t: 'Teď je to lék na všechno.', skl: [['vodka', 3]], pov: { 'f:vor': 4 } }, undefined, { dov: ['che', 12] })
    ],
    { pro: 'dily' }
  ),
  S('d_hodiny', 'dum', 'clock', 'Sto hodin. Každé jdou jinak.', [
    V('Seřídit je', 'wrench', 100, { t: 'Odbily najednou. Dům si oddechl.', dal: ['d_hodiny2', 6], calm: 25, give: 'hodinky' }, undefined, {
      dov: ['mec', 14]
    }),
    V('Zastavit je', 'mute', 70, { t: 'Ticho má tvar.', calm: 12 }, { t: 'Sto prvních bije dál.', calm: -12 }),
    V('Vzít jedny', 'hand', 100, { t: 'Devadesát devět si toho všimlo.', give: 'hodinky', calm: -16 })
  ]),
  S(
    'd_syn',
    'dum',
    'heart',
    '„Není můj syn s tebou?“ ptá se žena ve dveřích.',
    [
      V('Říct pravdu', 'talk', 100, { t: 'Kývla. Stejně nechala rozsvíceno.', xp: 12, calm: 5 }),
      V('Slíbit, že ho najdeš', 'heart', 100, { t: 'Dala ti jeho fotku.', dal: ['d_syn2', 4], calm: 12 }),
      V(
        'Říct, že brzy přijde',
        'conv',
        62,
        { t: 'Rozzářila se. Bude ti hůř než jí.', calm: 10, food: 25, uc: ['svedomi', 1] },
        { t: 'Poznala to.', calm: -12 },
        { m: 'talk' }
      )
    ],
    { jednou: 1 }
  ),
  S(
    'd_syn2',
    ['ulice', 'cesta', 'noc'],
    'foto',
    'Kluk z té fotky. Prodává noviny.',
    [
      V('Poslat ho domů', 'home', 100, { t: 'Běžel, až ztratil čepici.', pov: { m: 12 }, xp: 50, bez: 'svedomi' }),
      V('Vzít ho k sobě', 'people', 100, { t: 'Mámě napsal dopis. Prý přijede.', crew: true, pov: { m: 4 } })
    ],
    { jen: 1, jednou: 1 }
  ),
  S('d_tapeta', 'dum', 'wall', 'Za tapetou jsou dveře.', [
    V('Strhnout ji', 'hand', 68, { t: 'Spíž. Plná od roku 1980.', loot: 'zasoby', n: 4 }, { t: 'Za dveřmi je další tapeta.', calm: -8 }),
    V('Vyrazit zeď', 'hammer', 100, { t: 'Dvě místnosti navíc. A trezor na zemi.', loot: 'trezor', n: 2, calm: -12 }, undefined, { um: 'tezZed' }),
    V('Zaťukat', 'hand', 50, { t: 'Někdo podal zavařeninu.', give: 'kompot', calm: 6 }, { t: 'Klika se pohnula.', calm: -15, uc: ['tma', 1] })
  ]),
  S(
    'd_mrkev',
    'dum',
    'plant',
    'Vana plná hlíny. Roste v ní mrkev.',
    [
      V('Zalít ji', 'water', 100, { t: 'Lístek na zrcadle: DĚKUJEME.', dal: ['d_mrkev2', 8], calm: 18, pov: { m: 2 } }, undefined, {
        da: [['voda', 1]]
      }),
      V('Sklidit', 'hand', 100, { t: 'Křupe. Dům se dívá.', skl: [['repa', 5]], food: 10, calm: -14 }),
      V(
        'Vzít si semínka',
        'plant',
        100,
        {
          t: 'Doma jich vzejde půlka.',
          skl: [
            ['repa', 2],
            ['cibule', 2]
          ],
          calm: 0
        },
        undefined,
        { dov: ['var', 10] }
      )
    ],
    { pro: 'jidlo' }
  ),
  S(
    'd_led',
    'dum',
    'cold',
    'Byt zamrzl i s nábytkem. Pod ledem je kufr.',
    [
      V(
        'Vysekat ho',
        'pick',
        74,
        { t: 'Suchý. Zvláštní kufr.', poh: 1, loot: 'trezor', n: 2, h: 1, calm: -10 },
        { t: 'Led praskl špatným směrem.', warm: -28 },
        { ma: ['krumpac', 'sekera'] }
      ),
      V('Rozmrazit', 'fire', 100, { t: 'Kape to až do sklepa.', loot: 'trezor', n: 2, h: 2, calm: 4 }, undefined, { da: [['drevo', 3]] }),
      pryc('Na gauči zamrzly i noviny.')
    ],
    { kdy: k => k.mraz }
  ),
  S(
    'd_loutky',
    'dum',
    'person',
    'U stropu visí loutky. Jedna se klaní.',
    [
      V('Uklonit se', 'hand', 100, { t: 'Zatleskaly dřevěně.', calm: 14 }),
      V('Vzít ji', 'gift', 58, { t: 'V břiše měla schovanou další.', give: 'matrjoska' }, { t: 'Ostatní se otočily.', calm: -20, uc: ['tma', 1] }),
      V('Zahrát divadlo', 'mask', 100, { t: 'Publikum přišlo z celého vchodu.', calm: 35, pov: { m: 6 }, h: 1 }, undefined, {
        umi: ['hudebnik', 'rec', 30]
      })
    ],
    { nap: 1 }
  ),
  S('d_schuze', 'dum', 'hlasuj', 'Domovní schůze. Volí nového důvěrníka.', [
    V('Kandidovat', 'crown', 46, { t: 'Zvolen[|a]! Dvanáct ku jedné.', calm: 45, pov: { m: 9 } }, { t: 'Vyhrála pračka.', calm: -8 }, { m: 'talk' }),
    V('Hlasovat', 'hand', 100, { t: 'Zvedl[|a] jsi ruku. Všichni zvedli ruku.', calm: 10 }),
    V(
      'Projít byty',
      'mask',
      66,
      { t: 'Nejlepší schůze roku.', loot: 'obyvak', n: 4, uc: ['svedomi', 1] },
      { t: 'Bod tři programu: ty.', calm: -40 },
      { m: 'quiet' }
    )
  ]),
  S(
    'd_kapky',
    'dum',
    'blood',
    'Kapky vedou pod vanu.',
    [
      V('Podívat se', 'eye', 56, { t: 'Lékařská brašna. A mapa.', loot: 'lekar', n: 2, tip: true }, { t: 'Krysy taky krvácejí.', boj: ['krysa', 4] }),
      V('Ošetřit ho', 'bandage', 100, { t: 'Kluk s kulkou v noze. Zapamatuje si tě.', calm: 15, pov: { m: 7 }, xp: 25 }, undefined, {
        dar: 1,
        da: [['obvaz', 1]]
      }),
      pryc('Zavřel[|a] jsi dveře hodně potichu.')
    ],
    { nap: 1 }
  ),
  S('d_sifra', 'dum', 'brain', 'Šifra na zdi. Někdo ji napůl smazal.', [
    V('Dopočítat', 'brain', 100, { t: 'Čtyři čísla. Teď víš.', kod: 1, xp: 15 }, undefined, { a: ['roz', 6] }),
    V('Hádat', 'dice', 34, { t: 'Štěstí má taky vzdělání.', kod: 1 }, { t: 'Vyšel ti rok narození.' }),
    pryc('Zeď má tajemství. Ty taky.')
  ]),
  S('d_cihly', 'dum', 'brick', 'Dva sousedi zdí chodbu. Každý z jedné strany.', [
    V(
      'Usmířit je',
      'talk',
      52,
      { t: 'Nechali okénko. Na sůl.', dal: ['d_cihly2', 5], calm: 32, pov: { m: 5 } },
      { t: 'Zeď je teď vyšší.', calm: -10 },
      { m: 'talk' }
    ),
    V('Prodat jim cihly', 'coin', 100, { t: 'Oběma. Za stejnou cenu.', dal: ['d_cihly2', 5], rub: 24, calm: 4 }, undefined, { da: [['cihly', 4]] }),
    V('Rozebrat to', 'bourat', 100, { t: 'Konečně se na něčem shodli.', skl: [['cihly', 9]], calm: -22 })
  ]),
  S('d_boj', 'dum', 'fist', 'V kuchyni boxuje muž s lednicí. Vede na body.', [
    V('Dělat rozhodčího', 'talk', 100, { t: 'Knokaut ve třetím kole. Lednice vstala.', calm: 8, xp: 12 }),
    V(
      'Vyzvat ho',
      'fist',
      52,
      { t: 'Podal ti ruku. A pás šampiona.', give: 'kuze', uc: ['odvaha', 1], dov: ['tez', 4] },
      { t: 'Lednice měla štěstí.', hp: -20, dov: ['tez', 3] },
      { m: 'melee' }
    )
  ]),
  S(
    'd_vlastni',
    'dum',
    'home',
    'Tenhle byt znáš. Bydlel[|a] jsi v něm. Asi.',
    [
      V('Sednout si', 'bed', 100, { t: 'Křeslo si tě pamatuje.', nrg: 22, h: 1, calm: 6 }),
      V(
        'Podívat se pod parket',
        'hand',
        64,
        { t: 'Schovával[|a] sis to na horší časy.', loot: 'trezor', n: 2 },
        { t: 'Někdo jiný měl horší časy dřív.' }
      )
    ],
    { nap: -1, jednou: 1 }
  ),
  // ——— výtah ———
  S(
    'v_dolu',
    'vytah',
    'dolu',
    'Výtah jede dolů. Pod sklep.',
    [
      V(
        'Nechat ho jet',
        'dolu',
        52,
        { t: 'Patro mínus tři. Civilní obrana.', loot: 'bedna', n: 4 },
        { t: 'Patro mínus tři. Krysy.', rad: 10, boj: ['krysa', 5] }
      ),
      V('Zastavit ho', 'x', 100, { t: 'Stál mezi patry a dýchal.' })
    ],
    { nap: 1 }
  ),
  S(
    'v_zrcadlo',
    'vytah',
    'face',
    'V zrcadle výtahu je vás o jednoho víc.',
    [
      V('Pozdravit', 'hand', 64, { t: 'Podržel ti dveře.', calm: 10 }, { t: 'Vystoupil dřív. S něčím z tvého batohu.', lose: 1 }),
      V('Vystoupit', 'stairs', 100, { t: 'Pěšky je to zdravější.', nrg: -5 })
    ],
    { nap: 1 }
  ),
  S('v_tlacitko', 'vytah', 'hand', 'Je tu tlačítko navíc. Bez čísla.', [
    V(
      'Zmáčknout',
      'hand',
      55,
      { t: 'Skříňka za panelem. Číslo a klíče.', kod: 1, give: 'klice' },
      { t: 'Zhaslo v celém domě.', calm: -10, uc: ['tma', 1] }
    ),
    V(
      'Vyšroubovat',
      'wrench',
      100,
      {
        t: 'Vedlo do rozvaděče. Teď do kapsy.',
        skl: [
          ['kabel', 1],
          ['elektronka', 1]
        ]
      },
      undefined,
      { dov: ['mec', 10] }
    )
  ]),
  // ——— noc doma ———
  S(
    'h_sen',
    'noc',
    'bulb',
    'Zdálo se ti, že svítí celá země.',
    [V('Zapamatovat si to', 'star', 100, { t: 'Vstával[|a] jsi líp než jindy.', nrg: 14, uc: ['odvaha', 1] })],
    { nap: -1, kdy: k => k.okna > 2 }
  ),
  S(
    'h_trubka',
    'noc',
    'water',
    'Praskla trubka. Voda mrzne na schodech.',
    [
      V('Vyměnit ji', 'wrench', 100, { t: 'Dům ti děkuje kapáním.', pov: { m: 4 }, xp: 15 }, undefined, { da: [['trubka', 1]] }),
      V('Zalepit', 'oprava', 66, { t: 'Izolepa drží svět pohromadě.', xp: 8 }, { t: 'Nedrží.', warm: -22, nrg: -12 }, { da: [['izolepa', 1]] }),
      V('Sekat led', 'pick', 100, { t: 'Do rána byly vidět schody.', nrg: -22 })
    ],
    { kdy: k => k.mraz }
  ),
  S(
    'h_krysy',
    'noc',
    'rat',
    'Krysy objevily sklad.',
    [
      V('Pustit na ně kočku', 'cat', 100, { t: 'Ráno ležely v řadě. Podle velikosti.', xp: 10 }, undefined, { ma: ['#kocka'] }),
      V('Nastražit past', 'trap', 100, { t: 'Klaplo to šestkrát.', xp: 10 }, undefined, { da: [['past', 1]] }),
      V('Hlídat do rána', 'eye', 100, { t: 'Dívaly se na tebe celou noc.', nrg: -24 }),
      V('Spát dál', 'sleep', 100, { t: 'Slyšel[|a] jsi, jak si dávají přídavek.', ztr: 0.3 })
    ],
    { kdy: k => k.jidla > 12 }
  ),
  S('h_soused', 'noc', 'bulb', 'Soused klepe. „Nemáte jedno světlo navíc?“', [
    V('Dát žárovku', 'bulb', 100, { t: 'Za chvíli se rozsvítilo naproti.', pov: { m: 8 }, xp: 15 }, undefined, { da: [['zarovka', 1]] }),
    V('Prodat', 'coin', 100, { t: 'Počítal kopejky dlouho.', rub: 16, pov: { m: -1 } }, undefined, { da: [['zarovka', 1]], dar: 1 }),
    V('Zavřít', 'door', 100, { t: 'Poděkoval. To bylo horší.', pov: { m: -3 } })
  ]),
  S(
    'h_kocka',
    'noc',
    'cat',
    'V tvojí posteli leží kočka. Má tam své místo.',
    [
      V('Lehnout si vedle', 'sleep', 100, { t: 'Přede v rytmu kamen.', zver: 'kocka', warm: 15, nrg: 8 }),
      V('Vyhodit ji', 'door', 100, { t: 'Seděla za dveřmi do rána a hleděla.' })
    ],
    { nap: -1, jednou: 1 }
  ),
  S(
    'h_konzerva',
    'noc',
    'food',
    'Chybí konzerva. Ze tmy je slyšet mlaskání.',
    [
      V('Nechat to být', 'heart', 100, { t: '{jm} ráno nosil{|a} dřevo za dva.', ver: 12, ztr: 0.05 }),
      V('Rozsvítit', 'bulb', 100, { t: '{jm} stojí se lžící a rudne.', ver: -4, nal: 0 }),
      V('Snížit příděl', 'scales', 100, { t: 'Všem. Kvůli jednomu.', ver: -10, nal: -1 })
    ],
    { kdo: 'parta', kdy: k => k.lidi.length > 1 }
  ),
  S(
    'h_heslo',
    'noc',
    'radio',
    'V éteru někdo čte tvoje heslo.',
    [
      V('Změnit ho', 'lock', 100, { t: 'Hlas se odmlčel uprostřed slova.', najezd: 1 }),
      V('Odpovědět', 'antena', 52, { t: 'Obchodník. Hledal právě tebe.', tip: true, rub: 20 }, { t: 'Teď ví i adresu.', najezd: -1 }, { m: 'talk' })
    ],
    { nap: 1, kdy: k => (k.c.stations.vysilacka || 0) > 0 }
  ),
  S(
    'h_narozeniny',
    'noc',
    'star',
    'Máš dneska narozeniny. Nikdo to neví.',
    [
      V('Říct jim to', 'people', 100, { t: 'Našli i svíčku. Jednu za všechny roky.', nal: 1, uc: ['hostina', 1], xp: 20 }, undefined, { lidi: 1 }),
      V('Nechat si to', 'gift', 100, { t: 'Čokoláda schovaná na tenhle den. Je pořád dobrá.', give: 'cokolada', xp: 15 })
    ],
    { jednou: 1, nap: -1, kdy: k => k.den > 4 }
  ),
  S(
    'h_kour',
    'noc',
    'smoke',
    'Kamna táhnou zpátky. Dům se plní kouřem.',
    [
      V('Vyčistit komín', 'hammer', 100, { t: 'Vylétla vrána. Naštvaná.', nrg: -14, xp: 10 }),
      V('Větrat', 'window', 100, { t: 'Čerstvý vzduch. Teplo odešlo s kouřem.', warm: -28 }),
      V('Spát', 'sleep', 40, { t: 'Přešlo to.' }, { t: 'Vzbudili tě kopancem. Naštěstí.', hp: -24, uc: ['otrava', 2] })
    ],
    { nap: 1, kdy: k => (k.c.stations.kamna || 0) > 0 }
  ),
  S(
    'h_volno',
    'noc',
    'hlasuj',
    'Odmítají vstát. Chtějí vodku a neděli.',
    [
      V('Dát vodku', 'vodka', 100, { t: 'Neděle byla krásná. Bylo úterý.', nal: 2, stuj: 6 }, undefined, { da: [['vodka', 1]] }),
      V(
        'Promluvit s nimi',
        'talk',
        56,
        { t: 'Domluvili jste se na čtvrtku.', nal: 1 },
        { t: 'Domluvili se. Bez tebe.', nal: -1, stuj: 8 },
        { m: 'veleni' }
      ),
      V('Vstát dřív než oni', 'sun', 100, { t: 'Přidali se beze slova.', nrg: -20, nal: 1 })
    ],
    { kdy: k => k.lidi.length > 2 }
  ),
  S(
    'h_brana',
    'noc',
    'gun',
    'Hlídka spí. Brána je dokořán.',
    [
      V('Zavřít a mlčet', 'lock', 100, { t: '{jm} to ráno {pochopil|pochopila}.', ver: 9 }),
      V('Vzbudit výstřelem', 'gun', 100, { t: 'Vzbudil[|a] jsi celý blok.', ver: -8, najezd: 1, pov: { m: -2 } }, undefined, { strel: 1 }),
      V('Hlídat za {něj|ni}', 'eye', 100, { t: 'Za plotem se někdo otočil a odešel.', nrg: -18, ver: 14, najezd: 1 })
    ],
    { kdo: 'parta', kdy: k => k.stroju > 4 }
  ),
  S(
    'h_obalka',
    'noc',
    'dopis',
    'Pod dveřmi obálka. Uvnitř padesát rublů.',
    [
      V('Nechat si je', 'coin', 100, { t: 'Jsou pravé. To je podezřelé.', rub: 50, dal: ['h_obalka2', 3] }),
      V('Spálit je', 'fire', 100, { t: 'Venku někdo zaklel a odešel.', warm: 5, pov: { 'f:vor': -4 } })
    ],
    { jednou: 1, pro: 'rub', kdy: k => k.den > 5 }
  ),
  S(
    'h_obalka2',
    'noc',
    'spy',
    '„Těch padesát. Přišli jsme si pro laskavost.“',
    [
      V('Vrátit sto', 'coin', 100, { t: 'Úrok z úsměvu.', pov: { 'f:vor': 3 } }, undefined, { rub: 100 }),
      V(
        'Schovat jim bednu',
        'crate',
        66,
        { t: 'Vyzvedli si ji. Něco v ní ubylo.', loot: 'zbrane', n: 1, pov: { 'f:vor': 10 } },
        { t: 'Našli ji vojáci.', pov: { 'f:armada': -12, 'f:vor': 4 } },
        { m: 'quiet' }
      ),
      V('Vyhodit je', 'fist', 100, { t: 'Odešli pomalu. Vrátí se rychle.', najezd: -2, pov: { 'f:vor': -12 }, uc: ['odvaha', 1] })
    ],
    { jen: 1, nap: 1 }
  ),
  // ——— parta ———
  S(
    'p_polstar',
    'parta',
    'food',
    '{jm} schovává jídlo do polštáře.',
    [
      V('Nechat to být', 'quiet', 100, { t: 'Za týden přestal{|a}.', ver: 9 }),
      V('Rozdat to', 'people', 100, { t: 'Ostatní se najedli. {jm} nespal{|a}.', nal: 1, ver: -10 })
    ],
    { kdo: 'parta', rys: ['zoufaly', 'lakomy', 'plachy'] }
  ),
  S(
    'p_nemluvi',
    'parta',
    'vztek',
    '{jm} a {jm2} spolu nemluví.',
    [
      V('Promluvit s oběma', 'talk', 56, { t: 'Šlo o lžičku. O lžičku.', ver: 6, nal: 1 }, { t: 'Teď nemluví ani s tebou.', nal: -1 }, { m: 'talk' }),
      V(
        'Poslat je spolu ven',
        'walk',
        66,
        { t: 'Vrátili se kamarádi.', nal: 1, skl: [['drevo', 6]] },
        { t: 'Vrátil se jeden. Druhý kulhá.', zran: 3 }
      ),
      V('Neplést se do toho', 'end', 100, { t: 'Večeře v tichu.', ver: -4 })
    ],
    { kdo: 'dva', kdy: k => k.lidi.length > 1 }
  ),
  S(
    'p_laska',
    'parta',
    'love',
    '{jm} nosí čaj na druhý konec domu. Třikrát denně.',
    [
      V('Dát jim volno', 'heart', 100, { t: '{jm} a {jm2} přišli za ruku.', ver: 14, nal: 1, stuj: 4 }),
      V('Dělat, že nic', 'quiet', 100, { t: 'Všichni dělají, že nic.', ver: 4 }),
      V('Zakázat to', 'x', 100, { t: 'Čaj přestal. Práce taky.', ver: -18, nal: -1 })
    ],
    { kdo: 'dva', jednou: 1, nap: -1, kdy: k => k.lidi.length > 2 }
  ),
  S(
    'p_dopis',
    'parta',
    'dopis',
    '{jm} dostal{|a} dopis z domova.',
    [
      V('Pustit {ho|ji} na návštěvu', 'home', 100, { t: 'Vrátí se. {Slíbil|Slíbila} to.', ver: 22, zran: 4 }),
      V('Zeptat se', 'talk', 100, { t: 'Nečetl{|a} ho nahlas. Ale usmál{|a} se.', ver: 7 }),
      V(
        'Přečíst si ho tajně',
        'eye',
        60,
        { t: 'Psali i o skladu za městem.', tip: true, uc: ['svedomi', 1] },
        { t: '{jm} stál{|a} za tebou.', ver: -22 },
        { m: 'quiet' }
      )
    ],
    { kdo: 'parta' }
  ),
  S(
    'p_oslava',
    'parta',
    'gift',
    '{jm} má narozeniny. Prozradil{|a} se.',
    [
      V('Upéct dort', 'chleb', 100, { t: 'Křivý a nejlepší na světě.', ver: 16, nal: 1 }, undefined, {
        da: [
          ['mouka', 1],
          ['cukr', 1]
        ]
      }),
      V('Popřát', 'hand', 100, { t: 'Stačilo to. Skoro.', ver: 5 }),
      V('Zapomenout', 'end', 100, { t: 'Nikdo nic neřekl. To bylo slyšet.', ver: -7 })
    ],
    { kdo: 'parta', nap: -1 }
  ),
  S(
    'p_zbran',
    'parta',
    'knife',
    '{jm} chce zbraň. Prý slyší kroky.',
    [
      V('Dát nůž', 'knife', 100, { t: 'Spí s ním a spí líp.', ver: 12 }, undefined, { da: [['nuz', 1]] }),
      V(
        'Poslouchat taky',
        'ear',
        54,
        { t: 'Měl{|a} pravdu. Zahnali jste je spolu.', ver: 14, najezd: 2, xp: 20 },
        { t: 'Byl to výtah.', nrg: -10, ver: 5 }
      ),
      V('Odmítnout', 'x', 100, { t: '{Vzal|Vzala} si pánev.', ver: -5 })
    ],
    { kdo: 'parta' }
  ),
  S(
    'p_horecka',
    'parta',
    'nemoc',
    '{jm} leží a nemluví. Čelo jako kamna.',
    [
      V('Dát penicilin', 'pills', 100, { t: 'K ránu {chtěl|chtěla} polévku.', ver: 26, dov: ['lec', 4] }, undefined, { da: [['penicilin', 1]] }),
      V(
        'Zábaly a čaj',
        'cup',
        56,
        { t: 'Teta by na tebe byla pyšná.', ver: 14, zran: 2, dov: ['lec', 5] },
        { t: 'Nezabralo to.', zran: 7, ver: 3 },
        { m: 'heal', dar: 1, da: [['caj', 1]] }
      ),
      V('Nechat vyspat', 'sleep', 100, { t: 'Prospal{|a} skoro týden.', zran: 5, ver: -7 })
    ],
    { kdo: 'parta', nap: 1, kdy: k => k.mraz }
  ),
  S(
    'p_more',
    'parta',
    'vlna',
    '{jm} by {chtěl|chtěla} jednou vidět moře.',
    [
      V('Slíbit to', 'heart', 100, { t: 'Koupil{|a} si plavky. Kde, to nikdo neví.', ver: 11 }),
      V('Ukázat ho na mapě', 'map', 100, { t: 'Prst mu na něm zůstal dlouho.', ver: 7 }),
      V('Zasmát se', 'face', 100, { t: 'Smál[|a] ses jen ty.', ver: -10 })
    ],
    { kdo: 'parta', jednou: 1, nap: -1 }
  ),
  S(
    'p_uceni',
    'parta',
    'book',
    '{jm} se od tebe chce něco naučit.',
    [
      V('Učit do noci', 'book', 100, { t: 'Příště budeš koukat ty.', h: 2, ver: 9, dovp: 6 }),
      V(
        'Učit při práci',
        'hammer',
        60,
        { t: 'Dvě mouchy, jedna kladivem.', dovp: 4, ver: 6 },
        { t: 'Kladivem do prstu.', zran: 1, dovp: 2 },
        { m: 'veleni' }
      ),
      V('Teď ne', 'end', 100, { t: 'Zeptá se znovu. Možná.', ver: -4 })
    ],
    { kdo: 'parta' }
  ),
  S(
    'p_cukr',
    'parta',
    'hand',
    'Zmizel cukr. {jm} se olizuje.',
    [
      V('Odpustit', 'heart', 100, { t: 'Ráno ležely na stole hodinky. Něčí.', ver: 8, give: 'hodinky' }),
      V('Prohledat postel', 'search', 100, { t: 'Cukr, tři lžíce a tvoje rukavice.', ver: -10, skl: [['cukr', 2]] }),
      V('Vyhnat', 'exit', 100, { t: '{Odešel|Odešla} s hlavou nahoře a s pánví.', odejde: 1, nal: -1 })
    ],
    { kdo: 'parta', rys: ['dlouhoprsty', 'lhar', 'vypocitavy'] }
  ),
  S(
    'p_vynalez',
    'parta',
    'gears',
    '{jm} sestavil{|a} něco z budíku.',
    [
      V(
        'Zapnout to',
        'bolt',
        64,
        { t: 'Dělá to díru do čehokoliv.', skl: [['mina', 2]], ver: 8 },
        { t: 'Dělá to díru do stolu. A do tebe.', hp: -14, ver: 3 }
      ),
      V('Rozebrat', 'bourat', 100, {
        t: 'Budík zvoní i v krabici.',
        skl: [
          ['soucastky', 4],
          ['civka', 1]
        ],
        ver: -7
      }),
      V('Zeptat se jak', 'talk', 100, { t: 'Nakreslil{|a} ti to.', plan: '?', ver: 10, h: 1 }, undefined, { dov: ['mec', 16] })
    ],
    { kdo: 'parta', rys: ['chytry', 'pracovity', 'pedant'] }
  ),
  S(
    'p_hraje',
    'parta',
    'music',
    '{jm} hraje. Celý barák je potichu.',
    [
      V('Otevřít okna', 'window', 100, { t: 'Tleskali i z protějšího domu.', nal: 1, pov: { m: 5 }, uc: ['hudba', 1], warm: -6 }),
      V('Poslouchat ze schodů', 'stairs', 100, { t: 'Poslední tón dozněl až ve sklepě.', nal: 1, nrg: 8 })
    ],
    { kdo: 'parta', rys: ['hudebnik', 'vtipalek'], nap: -1 }
  ),
  S(
    'p_srna',
    'parta',
    'meat',
    '{jm} přinesl{|a} úlovek. Sám{|a} ho dotáhl{|a}.',
    [
      V('Uvařit všem', 'pot', 100, { t: 'Ticho u stolu. Nejlepší pochvala.', nal: 1, food: 40, ver: 6 }),
      V('Do skladu', 'crate', 100, { t: 'Na horší časy.', skl: [['maso', 5]] }),
      V('Prodat na rohu', 'coin', 100, { t: 'Za deset minut bylo pryč.', rub: 45, pov: { m: 3 } })
    ],
    { kdo: 'parta', rys: ['strelec', 'silak', 'hrdina', 'otuzily'], pro: 'jidlo', nap: -1 }
  ),
  S(
    'p_oltar',
    'parta',
    'krize',
    '{jm} postavil{|a} v kůlně oltář. Z pračky.',
    [
      V('Zapálit svíčku', 'svicka', 100, { t: 'Přišla půlka domu. I ti nevěřící.', nal: 1, ver: 12, pov: { 'f:verici': 7 } }, undefined, {
        da: [['svicka', 1]]
      }),
      V('Nechat ho', 'quiet', 100, { t: 'Pračka si zaslouží klid.', ver: 5 }),
      V('Vrátit do provozu', 'gears', 100, { t: 'Pere. Kletby taky.', ver: -22, skl: [['motor', 1]] })
    ],
    { kdo: 'parta', rys: ['pobozny'], jednou: 1 }
  ),
  S(
    'p_kompas',
    'parta',
    'vodka',
    '{jm} vypil{|a} líh z kompasu.',
    [
      V('Na vzduch s {ním|ní}', 'walk', 100, { t: 'Sever už ukazuje zase správně.', zran: 1, ver: -3 }),
      V('Dolít', 'vodka', 100, { t: 'Vyprávěl{|a} do rána. I o skladu.', tip: true, ver: 11, uc: ['opily', 1] }, undefined, {
        dar: 1,
        da: [['vodka', 1]]
      }),
      V('Vylít zbytek', 'x', 100, { t: 'Nenávist na dva dny, střízlivost na tři.', ver: -8 })
    ],
    { kdo: 'parta', rys: ['opilec'] }
  ),
  S(
    'p_hledaji',
    'parta',
    'spy',
    'Dva muži se ptají, kde bydlí {jm}.',
    [
      V(
        'Zapřít {ho|ji}',
        'mask',
        60,
        { t: 'Poděkovali a šli špatně.', ver: 24 },
        { t: '{jm} vykoukl{|a} z okna.', boj: ['lupic', 2], ver: 14 },
        { m: 'talk' }
      ),
      V('Zaplatit dluh', 'coin', 100, { t: 'Papír roztrhli na místě.', ver: 28 }, undefined, { rub: 40 }),
      V('Ukázat na okno', 'hand', 100, { t: 'Neohlédl{|a} se.', odejde: 1, uc: ['svedomi', 4], nal: -1, rub: 30 })
    ],
    { kdo: 'parta', jednou: 1, nap: 1 }
  ),
  S(
    'p_plot',
    'parta',
    'ear',
    '{jm} si v noci povídá s někým za plotem.',
    [
      V(
        'Sledovat',
        'eye',
        62,
        { t: 'Nosí tam chleba. Bratrovi.', ver: 6, xp: 15 },
        { t: 'Zakopl[|a] jsi o kýbl. Zmizeli.', ver: -6 },
        { m: 'quiet' }
      ),
      V(
        'Zeptat se přímo',
        'talk',
        58,
        { t: '{Přiznal|Přiznala} se. Nabízeli peníze za klíč.', ver: 12, najezd: 2 },
        { t: '{Zapřel|Zapřela} to. Špatně.', ver: -4 },
        { m: 'talk' }
      ),
      V('Zdvojit hlídky', 'gun', 100, { t: 'Nikdo se nevyspal.', najezd: 2, nal: -1 })
    ],
    { kdo: 'parta', nap: 1, kdy: k => k.den > 6 }
  ),
  S(
    'p_strecha',
    'parta',
    'moon',
    '{jm} stál{|a} celou noc na střeše. Nikdo nepřišel.',
    [
      V('Uvařit kávu', 'cup', 100, { t: 'Voněla až dolů.', ver: 18 }, undefined, { dar: 1, da: [['kava', 1]] }),
      V('Poděkovat', 'hand', 100, { t: '„Příště zase.“', ver: 8, najezd: 1 }),
      V('Poslat spát', 'bed', 100, { t: 'Spal{|a} i s čepicí.', ver: 4 })
    ],
    { kdo: 'parta', rys: ['nespavec', 'hrdina', 'verny', 'cernovidec'], nap: -1 }
  ),
  S(
    'p_led',
    'parta',
    'cold',
    '{jm} se koupe v ledu a láká ostatní.',
    [
      V('Skočit taky', 'run', 100, { t: 'Křičeli jste jako děti.', warm: -22, uc: ['odvaha', 1], nal: 1, ver: 8 }),
      V('Držet ručník', 'hand', 100, { t: 'Moudrá role.', ver: 4 })
    ],
    { kdo: 'parta', rys: ['otuzily', 'blazen', 'hrdina', 'vtipalek'], nap: -1, kdy: k => k.mraz }
  ),
  S(
    'p_odchod',
    'parta',
    'exit',
    '{jm} má sbaleno.',
    [
      V('Nechat jít', 'hand', 100, { t: 'Podal{|a} ti ruku. To se dneska nedělá.', odejde: 1, pov: { m: 3 } }),
      V('Nabídnout peníze', 'coin', 100, { t: 'Vybalil{|a} pomalu.', ver: 24 }, undefined, { rub: 50 }),
      V('Poprosit', 'talk', 46, { t: '„Tak ještě týden.“', ver: 20 }, { t: 'Zavřel{|a} za sebou potichu.', odejde: 1 }, { m: 'talk' })
    ],
    { kdo: 'parta', w: 4, kdy: k => !!k.q && (k.q.ver ?? 50) < 24 }
  ),
  S(
    'p_velitel',
    'parta',
    'crown',
    '{jm} by {chtěl|chtěla} vést lidi. Aspoň dva.',
    [
      V('Povýšit', 'medaile', 100, { t: 'Píšťalku už {měl|měla}.', ver: 16, dovp: 5 }),
      V('Ještě ne', 'wait', 100, { t: 'Píská si aspoň potichu.', ver: -5 })
    ],
    { kdo: 'parta', kdy: k => !!k.q && k.q.lvl > 2, jednou: 1 }
  ),
  S(
    'p_boty',
    'parta',
    'dice',
    '{jm} prohrál{|a} v kostkách tvoje boty.',
    [
      V('Vyhrát je zpět', 'dice', 52, { t: 'I s ponožkami soupeře.', give: 'latka', ver: 6 }, { t: 'Teď dlužíš ještě kabát.', rub: -25 }, { az: 25 }),
      V('Zaplatit', 'coin', 100, { t: 'Boty voní cizím tabákem.', ver: 9 }, undefined, { rub: 18 }),
      V('Vybít to na {něm|ní}', 'fist', 100, { t: 'Boty zpátky, úsměv pryč.', ver: -16 })
    ],
    { kdo: 'parta', rys: ['hrac'], kdy: k => k.boty }
  ),
  S(
    'p_vtip',
    'parta',
    'face',
    '{jm} {vyprávěl|vyprávěla} vtip. Nikdo se nesmál. Pak všichni.',
    [
      V('Přidat svůj', 'talk', 60, { t: 'Slzy tekly i kamnům.', nal: 1, ver: 6 }, { t: 'Ticho. Pak se smáli tomu tichu.', nal: 1 }, { m: 'talk' }),
      V('Zapsat si ho', 'note', 100, { t: 'Zítra ho dáš do rozhlasu.', pov: { m: 4 } })
    ],
    { kdo: 'parta', rys: ['vtipalek', 'upovidany', 'cynik'], nap: -1 }
  ),
  S(
    'p_jama',
    'parta',
    'dark',
    '{jm} tvrdí, že dům dýchá.',
    [
      V(
        'Dýchat s {ním|ní}',
        'quiet',
        62,
        { t: 'Našli jste zazděnou šachtu.', loot: 'bedna', n: 2, ver: 7 },
        { t: 'Teď to slyšíš taky.', uc: ['tma', 1], ver: 5 }
      ),
      V('Uklidnit {ho|ji}', 'heart', 100, { t: 'Přestal{|a} o tom mluvit. Dům ne.', ver: 4 })
    ],
    { kdo: 'parta', rys: ['blazen', 'cernovidec', 'plachy'], nap: 1 }
  ),
  S(
    'p_vareni',
    'parta',
    'pot',
    '{jm} vaří a nikdo neví z čeho.',
    [
      V('Ochutnat první', 'food', 74, { t: 'Lepší nevědět. Přidat!', food: 35, nal: 1, ver: 6 }, { t: 'Špatný nápad.', uc: ['otrava', 1], ver: 2 }),
      V('Dát cibuli a sůl', 'gift', 100, { t: 'Z ničeho byl boršč.', food: 45, nal: 2, uc: ['borsc', 1], ver: 8 }, undefined, {
        da: [
          ['cibule', 1],
          ['sul', 1]
        ]
      })
    ],
    { kdo: 'parta', nap: -1, pro: 'jidlo' }
  ),
  // ——— s partou na výpravě ———
  S(
    's_zkratka',
    ['ulice', 'cesta'],
    'map',
    '{jm} zná zkratku. Prý určitě.',
    [
      V(
        'Věřit {mu|jí}',
        'heart',
        62,
        { t: 'Znal{|a}. A na konci stála bedna.', ver: 10, loot: 'bedna', n: 2 },
        { t: 'Zkratka vedla k tetě. Dala vám koláč.', h: 3, food: 25, ver: 4 }
      ),
      V('Držet se cesty', 'walk', 100, { t: '{jm} pak celou cestu mlčí.', ver: -3 })
    ],
    { kdo: 'parta', kdy: k => k.s.length > 0 }
  ),
  S(
    's_batoh',
    ['ulice', 'cesta'],
    'bag',
    '{jm} nese víc než ty. A mlčí o tom.',
    [
      V('Vzít si půlku', 'hand', 100, { t: 'Nikdo nic neřekl. Bylo to hezké.', nrg: -10, ver: 12 }),
      V('Vyhodit zbytečnosti', 'x', 100, { t: 'Letěl i tvůj budík.', ver: 5 }),
      V('Nevšimnout si', 'end', 100, { t: 'Všiml{|a} si, že sis nevšiml[|a].', ver: -6 })
    ],
    { kdo: 'parta', kdy: k => k.s.length > 0 }
  ),
  S(
    's_navrat',
    'ulice',
    'home',
    '{jm} se zastavil{|a}. Tady dřív bydlel{|a}.',
    [
      V('Jít tam s {ním|ní}', 'door', 100, { t: 'Zbyla jen fotka a krabice.', poh: 1, h: 1, ver: 18, loot: 'krabice', n: 2 }),
      V('Počkat venku', 'wait', 100, { t: 'Vrátil{|a} se s červenýma očima.', ver: 9 }),
      V('Není čas', 'run', 100, { t: '{Kývl|Kývla}. Otočil{|a} se ještě třikrát.', ver: -8 })
    ],
    { kdo: 'parta', jednou: 1, kdy: k => k.s.length > 0 }
  ),
  // ——— město ráno ———
  S(
    'm_uprchlici',
    'mesto',
    'bus',
    'Před domem stojí autobus lidí. Došla nafta.',
    [
      V('Pustit je dál', 'door', 100, { t: 'Večer svítilo o tři okna víc.', mesto: { lide: 7, jidlo: -10 }, pov: { m: 10 }, crew: true }),
      V('Dát jim naftu', 'fuel', 100, { t: 'Zamávali celým autobusem.', pov: { m: 6, k: 6 } }, undefined, { da: [['ropa', 5]] }),
      V('Zhasnout a čekat', 'dark', 100, { t: 'K ránu odešli pěšky.', uc: ['svedomi', 3], pov: { m: -6 } })
    ],
    { pro: 'lide', kdy: k => k.okna > 2 }
  ),
  S(
    'm_kasel',
    'mesto',
    'nemoc',
    'Půlka ulice kašle.',
    [
      V('Rozdat léky', 'pills', 100, { t: 'Do týdne kašlal jen komín.', pov: { m: 18 }, mesto: { strach: -10 }, dov: ['lec', 6] }, undefined, {
        da: [['penicilin', 2]]
      }),
      V(
        'Vyhlásit karanténu',
        'lock',
        58,
        { t: 'Nadávali a přežili.', pov: { m: 3 }, mesto: { strach: 4 } },
        { t: 'Nedodržel ji nikdo.', mesto: { lide: -5, strach: 8 } },
        { m: 'veleni' }
      ),
      V('Obejít byty', 'bandage', 100, { t: 'Znáš teď každý hrnek v ulici.', h: 5, pov: { m: 15 }, mesto: { strach: -8 } }, undefined, {
        um: 'lecNakaza'
      }),
      V('Nevycházet', 'home', 100, { t: 'V neděli bylo víc rakví.', mesto: { lide: -6, strach: 10 }, pov: { m: -4 } })
    ],
    { kdy: k => k.den > 5, nap: 1 }
  ),
  S(
    'm_proud',
    'mesto',
    'bolt',
    'Světla blikají. Někdo krade proud.',
    [
      V(
        'Najít přípojku',
        'search',
        64,
        { t: 'Babka a její skleník. Domluvili jste se.', skl: [['repa', 4]], pov: { m: 5 } },
        { t: 'Drát vede do země. Dál ne.', nrg: -10 }
      ),
      V('Nechat to být', 'heart', 100, { t: 'Někde se díky tobě svítí.', pov: { m: 4 }, mesto: { proud: -6 } }),
      V('Pustit do drátu víc', 'bolt', 100, { t: 'Rána. A tma u sousedů.', pov: { m: -8 }, mesto: { strach: 5 } })
    ],
    { kdy: k => k.okna > 4 }
  ),
  S(
    'm_trh',
    'mesto',
    'scales',
    'Na rohu vznikl trh. Chtějí tvoje povolení.',
    [
      V('Povolit', 'check', 100, { t: 'První den prodali i tvoji židli.', pov: { m: 7, 'f:koop': 5 }, mesto: { jidlo: 6 } }),
      V('Vzít desátek', 'coin', 100, { t: 'Usmívají se. Zuby vidět nejsou.', rub: 45, pov: { m: -4 } }),
      V('Zakázat', 'x', 100, { t: 'Přestěhoval se o ulici dál.', pov: { m: -9, 'f:odbory': 4 } })
    ],
    { pro: 'rub', kdy: k => k.okna > 5, jednou: 1 }
  ),
  S(
    'm_pozar',
    'mesto',
    'hori',
    'Hoří vedlejší vchod.',
    [
      V(
        'Hasit',
        'water',
        60,
        { t: 'Zachránili jste schodiště i kanárka.', nrg: -25, pov: { m: 16 }, xp: 35 },
        { t: 'Zachránili jste aspoň lidi.', hp: -22, nrg: -25, pov: { m: 9 } }
      ),
      V('Vynášet věci', 'hand', 100, { t: 'Část jsi vrátil[|a]. Část ne.', loot: 'obyvak', n: 4, pov: { m: -5 } }),
      V('Strhnout střechu', 'hammer', 100, { t: 'Oheň neměl kam jít.', nrg: -20, pov: { m: 18 }, skl: [['prkna', 8]] }, undefined, { um: 'tezZed' })
    ],
    { nap: 1 }
  ),
  S(
    'm_komise',
    'mesto',
    'razitko',
    'Přijela komise. Nikdo neví odkud.',
    [
      V('Pohostit je', 'vodka', 100, { t: 'Odjeli zpívajíce. Razítko zapomněli.', give: 'razitko', pov: { 'f:odbory': 4 } }, undefined, {
        da: [['vodka', 1]]
      }),
      V(
        'Ukázat papíry',
        'list',
        56,
        { t: 'Papíry od krup prošly.', pov: { 'f:odbory': 5 } },
        { t: 'Pokuta za barvu dveří.', rub: -30 },
        { m: 'talk' }
      ),
      V('Vyhodit je', 'fist', 100, { t: 'Přijeli i s ochrankou.', boj: ['strazny', 2], pov: { 'f:odbory': -8, m: 6 } })
    ],
    { kdy: k => k.okna > 3 }
  ),
  S(
    'm_cepice',
    'mesto',
    'search',
    'Ztratila se holka v červené čepici.',
    [
      V(
        'Hledat',
        'eye',
        66,
        { t: 'Spala v boudě. Se psem.', h: 3, pov: { m: 16 }, xp: 25 },
        { t: 'Našla se sama. Pak hledali tebe.', h: 5, warm: -20, pov: { m: 6 } }
      ),
      V('Poslat psa', 'dog', 100, { t: 'Přivedl ji za rukáv.', pov: { m: 14 }, xp: 20 }, undefined, { ma: ['#pes'] }),
      V('Rozsvítit všechna okna', 'window', 100, { t: 'Došla za světlem.', pov: { m: 14 }, najezd: -1 }, undefined, {}),
      pryc('Matka volala do rána.', 'Zavřít okno')
    ],
    { kdy: k => k.mraz }
  ),
  S(
    'm_konec',
    'mesto',
    'radio',
    'Rozhlas na sloupu hlásí, že válka skončila. Zase.',
    [
      V('Slavit', 'vodka', 100, { t: 'Potřetí je to pořád hezké.', nal: 1, uc: ['hostina', 1], pov: { m: 5 } }, undefined, { da: [['vodka', 1]] }),
      V('Ověřit to', 'antena', 58, { t: 'Vysílač je za městem. A plný.', tip: true }, { t: 'Hlas se zakuckal. Je to páska.', xp: 10 })
    ],
    { nap: -1 }
  ),
  S(
    'm_kamen',
    'mesto',
    'raketa',
    'V noci spadlo něco z oblohy. Kouří se z toho.',
    [
      V(
        'Jít tam první',
        'run',
        60,
        {
          t: 'Družice. Titan a zlaté dráty.',
          skl: [
            ['titan', 3],
            ['cip', 1]
          ],
          h: 2
        },
        { t: 'Teplo z ní nebylo teplo.', rad: 24, h: 2 }
      ),
      V('Prodat místo vědcům', 'veda', 100, { t: 'Přišli s kladívky a radostí.', rub: 40, pov: { 'f:vedci': 8 } }),
      V(
        'Vzít oblek',
        'mask',
        100,
        {
          t: 'Klidně a po kouskách.',
          skl: [
            ['titan', 4],
            ['cip', 2]
          ],
          h: 3,
          rad: 3
        },
        undefined,
        { ma: ['oblek', 'gp5'] }
      )
    ],
    { jednou: 1, pro: 'dily', kdy: k => k.den > 4 }
  ),
  S(
    'm_svatba',
    'mesto',
    'love',
    'Svatba ve vchodě tři. Chtějí tě za svědka.',
    [
      V('Jít s dárkem', 'gift', 100, { t: 'Tančilo se na betonu.', pov: { m: 13 }, uc: ['hostina', 1], h: 4, food: 40 }, undefined, {
        da: [['vodka', 1]],
        dar: 1
      }),
      V('Jít s prázdnou', 'hand', 100, { t: 'Podpis stačil. Pohledy ne.', pov: { m: 4 }, h: 3, food: 25 }),
      V('Zahrát jim', 'music', 100, { t: 'Nevěsta plakala správným způsobem.', pov: { m: 16 }, rub: 20, h: 4 }, undefined, {
        ma: ['harmonika', 'kytara']
      })
    ],
    { nap: -1, kdy: k => k.okna > 2 }
  ),
  S(
    'm_vor',
    'mesto',
    'vor',
    'Muž v koženém kabátě nabízí ochranu.',
    [
      V('Zaplatit', 'coin', 100, { t: 'Týden se nic nestalo. Vůbec nic.', najezd: 7, pov: { 'f:vor': 7 } }, undefined, { rub: 35 }),
      V('Odmítnout', 'x', 100, { t: 'Uklonil se. V noci prasklo okno.', najezd: -1, pov: { 'f:vor': -5 } }),
      V(
        'Nabídnout ochranu jemu',
        'fist',
        48,
        { t: 'Zasmál se. Pak zaplatil.', rub: 40, pov: { 'f:vor': 9 } },
        { t: 'Zasmál se.', najezd: -2, pov: { 'f:vor': -8 } },
        { m: 'talk' }
      )
    ],
    // koho mají vorové rádi, tomu ochranu nenabízejí: už ji má
    { nap: 1, kdy: k => k.okna > 3 && k.den > 5 && !k.vorKlid }
  ),
  S(
    'm_skola',
    'mesto',
    'book',
    'Děti píšou úhlem na zeď. Je to abeceda.',
    [
      V('Dát jim papír', 'papir', 100, { t: 'Z tvého domu je škola. Dopoledne.', pov: { m: 12 }, xp: 25 }, undefined, { da: [['papir', 2]] }),
      V('Dopsat písmeno', 'note', 100, { t: 'Chybělo Ď. Nikdo si nevšiml.', pov: { m: 3 } }),
      V('Umýt zeď', 'water', 100, { t: 'Druhý den tam byla znovu. Větší.', pov: { m: -4 } })
    ],
    { nap: -1, jednou: 1 }
  ),
  // ——— dvůr a dílna ———
  S(
    'y_pasy',
    'dvur',
    'cold',
    'Pásy přimrzly.',
    [
      V('Zatopit pod nimi', 'fire', 100, { t: 'Rozjely se s vrzáním.', xp: 10 }, undefined, { da: [['drevo', 3]] }),
      V('Mlátit do nich', 'hammer', 62, { t: 'Zase jedou. Trochu křivě.', nrg: -12 }, { t: 'Něco křuplo.', rozbij: 1, nrg: -12 }, { m: 'oprava' }),
      V('Počkat, až povolí', 'wait', 100, { t: 'Povolily až po šesti hodinách.', stuj: 6 })
    ],
    { kdy: k => k.mraz && k.stroju > 4 }
  ),
  S(
    'y_kabel',
    'dvur',
    'rat',
    'Krysy přehlodaly kabel.',
    [
      V('Vyměnit', 'wire', 100, { t: 'Pro jistotu i dvě vedlejší.', xp: 10, dov: ['mec', 2] }, undefined, { da: [['drat', 3]] }),
      V(
        'Spojit pod proudem',
        'bolt',
        54,
        { t: 'Jiskra a potlesk.', dov: ['mec', 5], xp: 15 },
        { t: 'Vlasy ti stojí dodnes.', hp: -22, rozbij: 1 },
        { m: 'oprava' }
      ),
      V('Nechat na zítřek', 'end', 100, { t: 'Dvůr měl volnou noc.', stuj: 9 })
    ],
    { kdy: k => k.stroju > 5 }
  ),
  S(
    'y_kotel',
    'dvur',
    'para',
    'Kotel hučí o tón výš než včera.',
    [
      V(
        'Upustit páru',
        'para',
        72,
        { t: 'Syčel jako had. A zmlkl.', dov: ['mec', 4], xp: 15 },
        { t: 'Ventil letěl přes ulici.', hp: -24, rozbij: 2 },
        { m: 'oprava' }
      ),
      V('Vyhasit ho', 'water', 100, { t: 'Studený kotel nebouchá.', stuj: 8 }),
      V('Utéct', 'run', 100, { t: 'Rána byla menší, než čekali.', rozbij: 1 })
    ],
    { nap: 1, kdy: k => k.stroju > 8 && k.c.yard?.m.some((m: any) => m.k === 'kotel') === true }
  ),
  S(
    'y_navic',
    'dvur',
    'gears',
    'Stroj vyrobil něco, co na výkrese není.',
    [
      V('Vyzkoušet to', 'hand', 58, { t: 'Nikdo neví, jak to udělal. Funguje to.', loot: 'vynalez', n: 1, xp: 20 }, { t: 'Kouslo tě to.', hp: -10 }),
      V('Prodat to', 'coin', 100, { t: 'Kupec se neptal. Ty taky ne.', rub: 30 }),
      V('Pustit to znovu', 'gears', 100, { t: 'Zapsal[|a] sis postup.', plan: '?' }, undefined, { dov: ['mec', 25] })
    ],
    { kdy: k => k.stroju > 6 }
  ),
  S(
    'y_pet',
    'dvur',
    'people',
    'U brány stojí pět lidí. Chtějí práci za polévku.',
    [
      V(
        'Vzít je na den',
        'pot',
        100,
        {
          t: 'Dvůr nikdy neběžel líp.',
          skl: [
            ['ocel', 8],
            ['prkna', 6]
          ],
          pov: { m: 6, 'f:odbory': 4 }
        },
        undefined,
        { jidD: [0.15, 5] }
      ),
      V('Vybrat jednoho', 'person', 100, { t: 'Ostatní mu popřáli.', crew: true }),
      V('Zavřít bránu', 'lock', 100, { t: 'Seděli tam do večera.', pov: { m: -4 } })
    ],
    { pro: 'lide', kdy: k => k.stroju > 4 }
  ),
  S(
    'y_kbelik',
    'dvur',
    'srot',
    'Ze dvora mizí šrot. Po kbelících.',
    [
      V(
        'Číhat v noci',
        'moon',
        64,
        { t: 'Děda s vozíkem. Staví si raketu.', nrg: -18, pov: { m: 4 }, xp: 20 },
        { t: 'Usnul[|a] jsi. Kbelík taky zmizel.', nrg: -8 },
        { m: 'quiet' }
      ),
      V('Nechat vzkaz', 'note', 100, { t: 'Ráno tam ležela láhev a slovo DÍKY.', give: 'vodka', pov: { m: 3 } }),
      V('Nastražit past', 'trap', 100, { t: 'Klaplo to. Křik poznala celá ulice.', pov: { m: -8 } }, undefined, { da: [['past', 1]] })
    ],
    { kdy: k => k.stroju > 3 }
  ),
  S(
    'y_klavir',
    'dvur',
    'music',
    'Mezi šrotem ležel klavír. Hraje.',
    [
      V('Nechat ho na dvoře', 'music', 100, { t: 'Stroje teď buší v rytmu.', nal: 2, pov: { m: 6 }, uc: ['hudba', 1] }),
      V('Roztavit', 'pec', 100, {
        t: 'Struny vydržely nejdéle.',
        skl: [
          ['ocel', 10],
          ['cu', 2],
          ['drevo', 6]
        ]
      }),
      V('Prodat', 'coin', 100, { t: 'Koupila ho babka. Bez prstů. Proč ne.', rub: 60 })
    ],
    { jednou: 1, nap: -1, kdy: k => k.stroju > 5 }
  ),
  S(
    'y_mistr',
    'dvur',
    'wrench',
    'Starý mistr se přišel jen podívat.',
    [
      V('Pozvat ho dál', 'cup', 100, { t: 'Ukázal na tři chyby a jeden zázrak.', dov: ['mec', 12], plan: '?', h: 1 }, undefined, {
        da: [['caj', 1]],
        dar: 1
      }),
      V(
        'Zeptat se na názor',
        'talk',
        60,
        { t: '„Támhleten stroj máš obráceně.“ Měl pravdu.', dov: ['mec', 7] },
        { t: 'Jen vzdychl.' },
        { m: 'talk' }
      ),
      V(
        'Nabídnout místo',
        'people',
        40,
        { t: '„Už jsem myslel, že se nezeptáš.“', crew: true, rem: ['mec', 'starý mistr', 3] },
        { t: '„Jsem v důchodu. Od roku 1961.“' },
        { m: 'veleni' }
      )
    ],
    { jednou: 1, kdy: k => k.stroju > 4 }
  )
];
/** Cesta vlakem, lodí a letadlem má svoje příhody. */
const JINAK: Sit[] = [
  S(
    'j_stoji',
    'cesta',
    'kolej',
    'Stojíš v polích. Návěst svítí červeně už od války.',
    [
      V('Počkat na zelenou', 'wait', 54, { t: 'Přepnula. Nikdo u ní není.', h: 3, xp: 15 }, { t: 'Nepřepnula.', h: 9, food: -10 }),
      V('Rozbít žárovku', 'hammer', 100, { t: 'Tma znamená volno.', xp: 10 })
    ],
    { cim: ['koleje'], kdy: ridi }
  ),
  S(
    'j_babka',
    'cesta',
    'baby',
    'Na nástupišti bez nádraží prodává babka pirožky.',
    [
      V('Koupit tašku', 'coin', 100, { t: 'Se zelím. A s knoflíkem.', food: 40, warm: 10 }, undefined, { rub: 6 }),
      V('Svézt ji', 'people', 100, { t: 'Vystoupila uprostřed lesa. Poděkovala.', food: 25, xp: 15 }),
      pryc('Mávala šátkem.', 'Nezastavovat')
    ],
    { cim: ['koleje'], pro: 'jidlo', kdy: ridi }
  ),
  S(
    'j_vyhybka',
    'cesta',
    'kolej',
    'Výhybka je přehozená. Obě koleje jsou lesklé.',
    [
      V('Přehodit ji zpátky', 'wrench', 72, { t: 'Cvaklo to. Správně.', xp: 20 }, { t: 'Zarezlá. Trvalo to {do}.', h: 7, nrg: -14 }, { m: 'oprava' }),
      V(
        'Jet, kam vede',
        'train',
        48,
        { t: 'Zapomenutá vlečka. A na ní vagon.', loot: 'naklad', n: 5, xp: 25 },
        { t: 'Konec trati. Couvalo se dlouho.', h: 8 }
      )
    ],
    { cim: ['koleje'], kdy: ridi }
  ),
  S(
    'j_boje',
    'cesta',
    'bulb',
    'Bóje svítí, i když proud tu není tři roky.',
    [
      V(
        'Vytáhnout ji',
        'rope',
        58,
        { t: 'Pod ní visela síť plná beden.', loot: 'bedna', n: 4, xp: 20 },
        { t: 'Byla těžší než ty.', warm: -26, hp: -6 }
      ),
      pryc('Zhasla, až když ses otočil.', 'Obeplout')
    ],
    { cim: ['voda'], kdy: ridi }
  ),
  S(
    'j_mlha',
    'cesta',
    'mlha',
    'Mlha nad vodou. Někdo v ní zvoní.',
    [
      V(
        'Zazvonit zpátky',
        'bell',
        56,
        { t: 'Rybář. Dal ti půl úlovku.', give: 'ryba', food: 20, xp: 15 },
        { t: 'Zvonění se přiblížilo. Pak nic.', nrg: -10 }
      ),
      V('Stát tiše', 'quiet', 100, { t: 'Přešlo to kolem.', h: 2 })
    ],
    { cim: ['voda'] }
  ),
  S(
    'j_domino',
    'cesta',
    'karty',
    'Na palubě hrají lodníci domino. Jedna židle je volná.',
    [
      V('Přisednout', 'karty', 54, { t: 'Čaj, sůl a dobrá společnost.', rub: 45, nrg: 8, xp: 15 }, { t: 'Domino tu hrají třicet let.', rub: -30 }),
      V('Jen se ohřát u kamen', 'fire', 100, { t: 'Nikdo se na nic neptal.', warm: 18 })
    ],
    { cim: ['voda'], kdy: k => k.vuz !== 'lod' }
  ),
  S(
    'j_racci',
    'cesta',
    'rozhled',
    'Kolem paluby krouží racci. Už tři roky je nikdo nekrmil.',
    [
      V('Hodit jim kus jídla', 'food', 100, { t: 'Letěli s vámi až do přístavu.', food: -6, nrg: 14, xp: 12 }),
      pryc('Zůstali u majáku.', 'Dívat se na vodu')
    ],
    { cim: ['voda'], kdy: k => k.vuz !== 'lod' && k.povrch === 'more' }
  ),
  S(
    'j_svetla',
    'cesta',
    'window',
    'Pod tebou svítí město. Na mapě žádné není.',
    [
      V('Sletět níž', 'dolu', 52, { t: 'Zamávali baterkami. A něco shodili nahoru, asi.', kod: 1, xp: 30 }, { t: 'Zhaslo. Celé naráz.', nrg: -8 }),
      V('Zakreslit si ho', 'note', 100, { t: 'Křížek do prázdna.', svetla: 1, xp: 20 })
    ],
    { cim: ['vzduch'] }
  ),
  S(
    'j_vez',
    'cesta',
    'radio',
    '„Letadlo bez čísla, ohlaste se,“ ozvalo se z rádia.',
    [
      V(
        'Vymyslet si číslo',
        'talk',
        60,
        { t: '„Vítejte zpátky,“ řekla věž dojatě.', xp: 25, nrg: 10 },
        { t: 'To číslo spadlo v pětasedmdesátém.', nrg: -10 },
        { m: 'talk' }
      ),
      V('Mlčet', 'mute', 100, { t: 'Volali ještě hodinu.' })
    ],
    { cim: ['vzduch'] }
  )
];
/** Příhody na cestě, které jdou zažít i jinak než pěšky a po silnici. */
const CIM: Record<string, string[]> = {
  c6: ['pesky', 'silnice', 'koleje'],
  c7: ['pesky'],
  c9: ['pesky', 'silnice', 'koleje'],
  c12: ['silnice'],
  c_pohadka: ['silnice'],
  c_vlak: ['silnice'],
  c_nafta: ['silnice'],
  c_pneu: ['silnice'],
  r_dalny1: ['pesky', 'silnice', 'voda'],
  r_dalny2: ['pesky', 'silnice', 'voda'],
  r_povolzi2: ['pesky', 'silnice', 'voda'],
  r_ukraj2: ['pesky', 'silnice', 'koleje'],
  d_syn2: ['pesky', 'silnice', 'koleje']
};
const den = (k: Kon) => !k.noc,
  vMeste = (k: Kon) => k.kde === 'ulice';
/** Kdy příhoda dává smysl: denní doba, počasí, místo. Platí navíc k tomu, co má příhoda sama. */
const SMYSL: Record<string, (k: Kon) => boolean> = {
  // na ulici
  u_fronta: den,
  u_pohreb: den,
  u_sachy: k => den(k) && k.T > -14,
  u_stopy: k => k.snih,
  u_opilec: k => k.T > -22,
  u_kontrola: den,
  u_petice: den,
  u_slepec: den,
  u_klice: den,
  u_lednice: den,
  u_fotograf: den,
  u_odvod: den,
  u_cisterna: k => den(k) && k.T > -8,
  u_sirena: den,
  u_zubar: k => den(k) && k.T > -4,
  u_papousek: k => den(k) && k.T > -4,
  u_kazatel: den,
  u_stavka: den,
  // kraje
  r_sever1: k => k.noc,
  r_sever2: k => k.mraz,
  r_stred1: k => vMeste(k) && k.tag('velkomesto'),
  r_povolzi2: k => !k.mraz && ridi(k),
  r_ural2: k => !vMeste(k) || k.tag('ocel'),
  r_zsibir1: k => k.mraz,
  r_jakut1: k => k.T <= -42,
  r_dalny1: k => k.noc && (!vMeste(k) || k.tag('pristav')),
  r_kavkaz1: k => !vMeste(k),
  r_asie1: den,
  // na cestě
  c7: k => k.snih && k.mraz,
  c9: k => ridi(k) && ['sever', 'jakut', 'dalny'].includes(k.kraj),
  c15: k => k.mraz,
  c_letadlo: k => !['asie', 'kazach'].includes(k.kraj),
  c_pohadka: k => k.auto,
  c6: k => k.radio && ridi(k),
  // kvůli haldě ani vraku spoj nezastaví
  r_ukraj2: ridi,
  r_dalny2: ridi,
  // cizí byt
  d20: k => k.mraz,
  // doma v noci
  h1: k => k.proud,
  h3: k => k.snih && k.mraz,
  h5: k => k.radio,
  h7: k => k.kamna,
  h8: k => !k.nahore,
  h9: k => !k.ma('budik'),
  h12: k => k.rok !== 2,
  h_kour: k => k.T < 8,
  h_kocka: k => k.kamna,
  h_konzerva: k => k.jidla > 0,
  h_brana: k => !!k.q && k.q.job === 'hlida',
  p_more: k => !k.tag('pristav'),
  // dvůr
  y_pasy: k => (k.c.yard?.b.length || 0) > 3,
  y_kabel: k => k.proud,
  // město kolem domova
  m_pozar: k => k.vchodu > 1,
  m_svatba: k => k.vchodu > 2,
  m_uprchlici: k => k.okna > 2
};
/** Starší příhody dostanou číslo podle pořadí a stejná pravidla. */
const stare = (L: Ev[], p: string, kde: Kde): Sit[] => L.map((e, i) => ({ ...e, id: p + i, kde: [kde] }));
export const SIT: Sit[] = [
  ...stare(ROAD, 'c', 'cesta'),
  ...stare(HOUSE, 'd', 'dum'),
  ...stare(LIFT, 'v', 'vytah'),
  ...stare(HOME, 'h', 'noc'),
  ...NOVE,
  ...JINAK,
  ...NA_CESTE,
  ...DAL,
  ...ZACHRANA
].map(s => {
  const a = SMYSL[s.id],
    b = s.kdy;
  return { ...s, cim: s.cim || CIM[s.id], kdy: a ? (b ? (k: Kon) => a(k) && b(k) : a) : b };
});
export const SITM: Record<string, Sit> = Object.fromEntries(SIT.map(s => [s.id, s]));
/** První chvíle s cizím člověkem: podle povahy se může stát tohle. */
export const VSTUP: Record<string, Ev[]> = {
  drsny: [
    {
      ic: 'fist',
      t: '„Batoh na zem. A pomalu.“',
      o: [
        V('Dát {mu|jí} něco', 'bag', 100, { t: 'Vzal{|a} si, co se {mu|jí} líbilo.', lose: 1, vz: 4 }),
        V(
          'Ani náhodou',
          'fist',
          42,
          { t: '{Zaváhal|Zaváhala}. „Tak dobře.“', vz: 14, xp: 12 },
          { t: '„Jak chceš.“', boj: ['lupic', 1] },
          { m: 'melee' }
        ),
        V('Vážně se podívat', 'vztek', 100, { t: 'Uhnul{|a} očima.', vz: 10, xp: 10 }, undefined, { um: 'recVaha' })
      ]
    }
  ],
  zoufaly: [
    {
      ic: 'food',
      t: '{jm} se dívá na tvůj batoh a polyká.',
      o: [
        V('Dát chleba', 'food', 100, { t: 'Snědl{|a} ho na tři kousnutí.', vz: 30, xp: 12, bez: 'svedomi' }, undefined, { da: [['chleb', 1]] }),
        V(
          'Držet batoh',
          'hand',
          68,
          { t: '„Promiň. Už nevím, co dělám.“', vz: 2 },
          { t: 'Vytrhl{|a} ti jídlo a běží.', lose: 1, vz: -6, odejde: 1 },
          { m: 'dodge' }
        )
      ]
    }
  ],
  zbabely: [
    {
      ic: 'strach',
      t: '„Nestřílej! Vezmi si to!“ Hodil{|a} ti ranec.',
      o: [
        V('Vrátit ho', 'heart', 100, { t: '{Nemohl|Nemohla} tomu uvěřit.', vz: 32, pov: { m: 3 }, xp: 12 }),
        V('Nechat si ho', 'bag', 100, { t: 'Zmizel{|a} za rohem.', loot: 'kufr', n: 2, odejde: 1, uc: ['svedomi', 1] })
      ]
    }
  ],
  hodny: [
    {
      ic: 'heart',
      t: '„Vypadáš hůř než já. Na, jez.“',
      o: [
        V('Vzít si', 'food', 100, { t: 'Chleba s máslem. S máslem!', food: 25, vz: 10 }),
        V('Rozdělit se', 'people', 100, { t: 'Jedli jste mlčky a bylo to fajn.', food: 14, vz: 22, warm: 5 })
      ]
    }
  ],
  hrac: [
    {
      ic: 'dice',
      t: '„Sudá, nebo lichá? O deset rublů.“',
      o: [
        V('Sudá', 'dice', 50, { t: 'Čtyři. Zaplatil{|a} se smíchem.', rub: 10, vz: 6 }, { t: 'Tři. Příště.', rub: -10, vz: 8 }),
        V('Vyměnit kostku', 'eye', 100, { t: 'Šest. „Moje vlastní kostka! Líbíš se mi.“', rub: 10, vz: 14 }, undefined, { a: ['roz', 6] }),
        V('Nehraju', 'x', 100, { t: '„Škoda. Máš šťastný obličej.“' })
      ]
    }
  ],
  blazen: [
    {
      ic: 'ghost',
      t: '{jm} ti podává neviditelný deštník.',
      o: [
        V('Otevřít ho', 'hand', 62, { t: 'Začalo sněžit. Na tebe ne.', vz: 24, uc: ['odvaha', 1], xp: 10 }, { t: '„Blázne. Pod střechou?“', vz: 6 }),
        V('Poděkovat', 'heart', 100, { t: 'Uklonil{|a} se a zazpíval{|a} telefonní číslo.', kod: 1, vz: 8 })
      ]
    },
    {
      ic: 'music',
      t: '{jm} valí po chodbě pneumatiku. „Jede do Moskvy.“',
      o: [
        V('Koupit lístek', 'coin', 100, { t: 'Jízdenka je pravý zlatý papírek.', vz: 18, give: 'talony' }, undefined, { rub: 3 }),
        V('Popřát cestu', 'hand', 100, { t: 'Zahoukal{|a} a odvalil{|a} se.', vz: 6 })
      ]
    }
  ],
  lhar: [
    {
      ic: 'x',
      t: '„Mám klíč od skladu. Dvacet rublů a je tvůj.“',
      o: [
        V(
          'Koupit',
          'coin',
          34,
          { t: 'Opravdu něco otevřel.', give: 'klice', tip: true },
          { t: 'Klíč je od krabičky sardinek.', give: 'klice', vz: 4 },
          { rub: 20 }
        ),
        V(
          '„Dám deset.“',
          'conv',
          58,
          { t: 'Moc rychle souhlasil{|a}. Ale klíč je klíč.', rub: -10, give: 'klice' },
          { t: '„Urážíš mě.“ Mrkl{|a}.' },
          { m: 'trade', az: 10, vp: '10 ₽' }
        ),
        V('Zasmát se', 'face', 100, { t: 'Zasmál{|a} se taky. Zkusit se to musí.', vz: 10 })
      ]
    }
  ],
  opilec: [
    {
      ic: 'vodka',
      t: '{jm} tě objal{|a}. „Bráchooo!“ Nejste příbuzní.',
      o: [
        V('Obejmout taky', 'heart', 100, { t: 'Plakal{|a} a řekl{|a} ti adresu.', vz: 18, tip: true }),
        V(
          'Sáhnout do kapsy',
          'hand',
          74,
          { t: 'Je{ho|jí} kapsa, tvoje štěstí.', rub: 16, uc: ['svedomi', 1] },
          { t: 'I {opilý|opilá} má ruce.', hp: -6, vz: -20 },
          { m: 'quiet' }
        )
      ]
    }
  ],
  pobozny: [
    {
      ic: 'krize',
      t: '{jm} ti dělá kříž na čelo. Nikdo se neptal.',
      o: [
        V('Sklonit hlavu', 'krize', 100, { t: 'Je ti líp. Proč, to nevíš.', vz: 16, bez: 'svedomi', nrg: 8 }),
        V('Ucuknout', 'x', 100, { t: '„On počká.“', vz: -4 })
      ]
    }
  ],
  zvedavy: [
    {
      ic: 'search',
      t: '„Odkud jdeš? A co tam mají v obchodech?“',
      o: [
        V('Vyprávět', 'talk', 100, { t: 'Poslouchal{|a} s pusou dokořán.', vz: 18, h: 1, dov: ['rec', 2] }),
        V(
          'Přibarvit to',
          'mask',
          60,
          { t: 'Banány! Uvěřil{|a} i banánům.', vz: 26, pov: { m: 3 } },
          { t: '„Banány? Nedělej si ze mě legraci.“', vz: -8 },
          { m: 'talk' }
        )
      ]
    }
  ],
  podezrivy: [
    {
      ic: 'eye',
      t: '„Heslo?“',
      o: [
        V('„Sněží.“', 'snow', 38, { t: '„…a bude.“ Pustil{|a} tě blíž.', vz: 20 }, { t: '„Špatně.“ Ustoupil{|a} o krok.', vz: -6 }),
        V('Ukázat prázdné ruce', 'hand', 74, { t: 'Přikývl{|a}. Pomalu.', vz: 10 }, { t: '„To umí každý.“' }, { m: 'talk' })
      ]
    }
  ],
  sberatel: [
    {
      ic: 'matr',
      t: '{jm} ti kouká na klopu. „Kde máš odznak?“',
      o: [
        V('Dát svůj', 'gift', 100, { t: 'Rozbalil{|a} sbírku. Vyber si.', loot: 'sbirka', n: 1, vz: 24 }, undefined, { da: [['odznak', 1]] }),
        V('Obdivovat sbírku', 'eye', 100, { t: 'Hodina o razítkách. Něco z toho byla pravda.', h: 1, vz: 14, tip: true })
      ]
    }
  ],
  hrdy: [
    {
      ic: 'crown',
      t: '{jm} sedí rovně na bedně jako na trůnu.',
      o: [
        V('Pozdravit první', 'hand', 100, { t: '{Pokynul|Pokynula} hlavou. Smíš si sednout.', vz: 16 }),
        V('Sednout si bez ptaní', 'bed', 100, { t: 'Ticho mohlo krájet chleba.', vz: -10 })
      ]
    }
  ]
};
