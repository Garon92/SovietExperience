// POZOR, PROZRAZUJE: hlasy na rádiu. Kdo volá, odkud, co chce a jak to dopadne. Obsah hráč číst nemá, ať na něj narazí až v noci u stupnice.
import type { Fx, Vol } from './events';
import type { Dava } from '../game/dary';
/** Každý druh se jinak poslouchá, jinak hledá a jinak končí. */
export type Druh = 'prosba' | 'nabidka' | 'nahravka' | 'past' | 'souper' | 'pisnicka' | 'cisla' | 'ticho' | 'cesta' | 'moc';
export const DRUHYH: Record<Druh, { cs: string; ic: string; t: string }> = {
  prosba: { cs: 'prosba', ic: 'prosba', t: 'Někdo něco potřebuje. Vezmi to s sebou, na místě to neseženeš.' },
  nabidka: { cs: 'nabídka', ic: 'trade', t: 'Vymění věc, kterou nikdo jiný nemá.' },
  nahravka: { cs: 'smyčka', ic: 'kopie', t: 'Říká pořád totéž.' },
  past: { cs: 'nabídka', ic: 'gift', t: 'Zve každého, kdo slyší.' },
  souper: { cs: 'závod', ic: 'hodiny', t: 'Slyšel to i někdo jiný. Kdo přijde první, bere všechno.' },
  pisnicka: { cs: 'písnička', ic: 'music', t: 'Neví se odkud. Každé město, ze kterého ji posloucháš, kruh zmenší.' },
  cisla: { cs: 'čísla', ic: 'klavesy', t: 'Spočítej pípání. Číslo se bude hodit u dveří.' },
  ticho: { cs: 'ticho', ic: 'mute', t: 'Stanice přestala vysílat. Bez opravy se neozve.' },
  moc: { cs: 'město', ic: 'crown', t: 'Kdo městu pomůže, tomu město pomůže k moci.' },
  cesta: { cs: 'na cestě', ic: 'train', t: 'Neustále se hýbe. Počkej na něj ve městě, kterým pojede.' }
};
/** Drobné leknutí u smyček: co se stane, když jsi skoro u ní. */
export type Lek = 'stop' | 'zhasne' | 'dvere' | 'stin' | 'odpoved' | 'zvoni';
export interface Velky {
  id: string;
  d: Druh;
  kraj: string;
  /** město, u kterého to je, a o kolik kilometrů na východ a na jih od něj */ u: string;
  p: [number, number];
  cs: string;
  /** co to je za místo */ ru: string;
  ic: string;
  neb: number;
  /** co je slyšet, nejvýš osm slov */ v: string;
  /** co přivezeš: věci, nebo @ikona:popis */ vez: string[];
  /** věta na mapě */ t: string;
  /** co chtějí */ chce?: [string, number][];
  /** jméno, věk (0 mladý až 3 starý) a jestli je to žena: ze jména se to poznat nedá */ kdo?: [string, number, ('m' | 'z')?];
  /** co se děje na místě */ s: string;
  o: Vol[];
  /** co pak stojí doma a co tam dělá */ dar: [string, string, Dava?];
  /** kdo čeká v pasti nebo se žene k témuž místu */ zli?: [string, number][];
  rival?: string;
  lek?: Lek;
  /** nástroj, kterým hlas zní */ hra?: string;
  /** města na trase a kolik dní mezi nimi */ trasa?: string[];
  den?: number;
  /** jen v těchto ročních obdobích */ obd?: number[];
}
const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
const dal = (t: string, cs = 'Nechat to být') => V(cs, 'end', 100, { t });
type Zbytek = Omit<Velky, 'id' | 'd' | 'kraj' | 'u' | 'p' | 'cs' | 'ru' | 'ic' | 'neb' | 'v' | 'vez' | 't'>;
const H = (
  id: string,
  d: Druh,
  u: string,
  p: [number, number],
  cs: string,
  ru: string,
  ic: string,
  neb: number,
  v: string,
  vez: string[],
  t: string,
  x: Zbytek
): Velky => ({ id, d, kraj: id.replace(/\d+$/, ''), u, p, cs, ru, ic, neb, v, vez, t, ...x });
export const VELKE: Velky[] = [
  // ——— sever ———
  H(
    'sever0',
    'prosba',
    'vorkuta',
    [31, 24],
    'Závětří',
    'Osada v závěji',
    'komin',
    0,
    'Dohořívá nám. Máme tu osm dětí.',
    ['@dog:štěně'],
    'Jediný komín, ze kterého se ještě kouří.',
    {
      chce: [['uhli', 5]],
      kdo: ['Šura Zimina', 2, 'z'],
      s: '„Uhlí máme do půlnoci. Pak už jen školní lavice.“',
      o: [
        V(
          'Dát jim uhlí',
          'uhli',
          100,
          { t: 'Kotel zabral. Děti ti přinesly to nejcennější, co mají. Kňučí to.', hl: 1, zver: 'pes', xp: 70, pov: { m: 6 } },
          undefined,
          { da: [['uhli', 5]] }
        ),
        V(
          'Štípat s nimi lavice',
          'wood',
          62,
          { t: '{Do} hořelo. Nikdo se od kamen nehnul, ani štěně.', hl: 1, zver: 'pes', xp: 70, h: 8, nrg: -32 },
          { t: '{K} to zhaslo. Přežili. Odešli tmou a nikdo neví kam.', hl: 2, h: 8, nrg: -32, warm: -30, xp: 15 },
          { a: ['sil', 4] }
        ),
        dal('Dveře se zavřely úplně potichu.', 'Mám vlastní zimu')
      ],
      dar: ['sanky', 'Sáňky ze Závětří. Někdo na nich pořád jezdí.']
    }
  ),
  H(
    'sever1',
    'nahravka',
    'kem',
    [40, -46],
    'Maják Čornyj',
    'Maják na skále',
    'majak',
    1,
    'Maják volá loď. Maják volá loď.',
    ['petrolejka', '@majak:světlo z majáku'],
    'Točí se. Nikdo ho neobsluhuje.',
    {
      s: 'Magnetofon na baterie. Vedle hrnek, v něm led až po okraj.',
      lek: 'stop',
      o: [
        V('Vypnout ho', 'mute', 100, { t: 'Ticho. Až teď slyšíš moře.', hl: 1, loot: 'sklep', n: 4, give: 'kazeta', xp: 60 }),
        V(
          'Nechat ho volat',
          'majak',
          100,
          { t: 'Vyměnil jsi baterii. Třeba jednou odpoví.', hl: 1, poh: 'dalny', loot: 'sklep', n: 3, xp: 90, nal: 0.4 },
          undefined,
          { da: [['baterie', 1]] }
        ),
        V(
          'Namluvit, kde bydlíš',
          'nahrat',
          58,
          { t: '{Kdy} přirazil člun. Hledali právě tebe.', hl: 1, crew: true, h: 9, xp: 80 },
          { t: 'Čekal jsi {do}. Přiletěl racek.', hl: 1, h: 9, xp: 40 },
          { ma: ['magnetofon'] }
        )
      ],
      dar: ['lucerna', 'Lampa z majáku Čornyj. Nezhasíná.']
    }
  ),
  H(
    'sever2',
    'cisla',
    'severomorsk',
    [44, 22],
    'Objekt Ledňáček',
    'Skrytý přístav',
    'zamek',
    4,
    'Tady Ledňáček. Opakuji skupinu.',
    ['oblek', '@safe:co je za dveřmi'],
    'Na mapě je tu jen skála.',
    {
      s: 'Dveře se otevřely samy. Uvnitř voní čerstvý chléb.',
      o: [
        V('Vzít, co unesu', 'crate', 100, { t: 'Zásoby pro sto lidí. Těch sto nikde.', hl: 1, loot: 'zasoby', n: 6, give: 'oblek', xp: 120 }),
        V(
          'Jít za tou vůní',
          'chleb',
          55,
          { t: 'Kuchař. Peče každý den. Pro posádku, prý se vrátí.', hl: 1, crew: true, loot: 'zasoby', n: 4, xp: 150 },
          { t: 'Kuchyně prázdná. Chleba teplý. Rychle pryč.', hl: 1, loot: 'zasoby', n: 5, give: 'chleb', calm: -5, xp: 120 }
        )
      ],
      dar: ['kormidlo', 'Kormidlo ponorky. Otočíš jím a něco v dálce zahučí.']
    }
  ),
  H(
    'sever3',
    'past',
    'kotlas',
    [-44, 30],
    'Hostina u trati',
    'Nádražní hala',
    'chleb',
    3,
    'Tady je teplo a jídlo. Přijďte všichni.',
    ['tusonka', 'chleb', 'vodka', '@bed:postel'],
    'Okna svítí na míle daleko.',
    {
      zli: [
        ['rvac', 1],
        ['lupic', 3]
      ],
      s: 'Stoly jsou prostřené. V kleci za halou někdo sedí.',
      o: [
        V('Otevřít klec', 'key', 100, { t: 'Přišel tě hledat jako první. Teď ti dluží život.', hl: 1, crew: true, loot: 'zasoby', n: 4, xp: 110 }),
        V('Vzít jen jídlo', 'food', 100, { t: 'Klec mlčela, když jsi šel kolem.', hl: 1, loot: 'zasoby', n: 7, nal: -0.5, xp: 40 })
      ],
      dar: ['zvon', 'Zvonek, kterým zvali k jídlu. Už zve jen tvoje lidi.']
    }
  ),
  H(
    'sever4',
    'pisnicka',
    'petrozavodsk',
    [50, -38],
    'Ostrov Dedy Gavrily',
    'Dřevěný kostel na ledu',
    'music',
    1,
    'Harmonika. Nikdo nemluví, jen dýchá.',
    ['harmonika', '@people:muzikant'],
    'Kostel bez jediného hřebíku a za ním tma.',
    {
      hra: 'harmonika',
      kdo: ['Gavrila Onežský', 3, 'm'],
      s: '„Hraju, aby led věděl, že tu někdo je.“',
      o: [
        V(
          'Pozvat ho k sobě',
          'music',
          62,
          { t: 'Zavřel kostel na klíč. Klíč dal tobě.', hl: 1, crew: true, jm: 'sirena', xp: 90 },
          { t: '„Kdo by pak hrál ledu?“ Harmoniku ti ale dal. Má druhou.', hl: 1, jm: 'sirena', xp: 70 },
          { m: 'talk' }
        ),
        V('Sednout si a poslouchat', 'ear', 100, {
          t: '{Do} jsi nemyslel na nic. Poprvé.',
          hl: 1,
          poh: 'jakut',
          h: 7,
          nrg: 30,
          nal: 0.5,
          give: 'harmonika',
          xp: 60
        })
      ],
      dar: ['lavicka', 'Lavička z ostrova. Večer na ní někdo hraje.']
    }
  ),
  H(
    'sever5',
    'cesta',
    'uchta',
    [0, 0],
    'Uhelný vlak',
    'Vlak bez jízdního řádu',
    'train',
    2,
    'Jede uhelný. Zastavíme, kde se svítí.',
    ['uhli', 'kolej', '@train:svezení'],
    'Jede pomalu a nikdo neví proč.',
    {
      trasa: ['vorkuta', 'inta', 'pecora', 'uchta', 'syktyvkar', 'kotlas'],
      den: 2,
      kdo: ['Strojvedoucí Fedot', 2, 'm'],
      s: '„Topič mi umrzl. Kdo chvíli přikládá, ten jede.“',
      o: [
        V(
          'Přikládat s ním',
          'uhli',
          78,
          { t: 'Lopata, oheň, kopce. Dal ti půl tendru a svůj ešus.', hl: 1, jm: 'nevadi', skl: [['uhli', 24]], xp: 80, nrg: -35, h: 6 },
          { t: 'Zaspal jsi u páry. Vysadil tě, uhlí nechal.', hl: 1, skl: [['uhli', 10]], hp: -12, h: 5, xp: 40 },
          { a: ['vyd', 4] }
        ),
        V(
          'Vyměnit za jídlo',
          'trade',
          100,
          {
            t: 'Koleje má ve vagoně. Prý už je nikdo nepoloží.',
            hl: 1,
            skl: [
              ['uhli', 12],
              ['kolej', 4]
            ],
            xp: 60
          },
          undefined,
          { jid: 3 }
        ),
        dal('Vlak zahoukal dvakrát. Jednou pro topiče.')
      ],
      dar: ['uhelny_vozik', 'Vozík od Fedota. Plní se, když se nikdo nedívá.', { i: ['uhli', 6, 3] }]
    }
  ),
  // ——— střed ———
  H(
    'stred0',
    'nabidka',
    'tula',
    [-26, 21],
    'Perníkárna',
    'Pekárna, co jede',
    'chleb',
    0,
    'Pec jede. Dochází nám mouka a cukr.',
    ['samovar', '@chleb:čerstvé pečivo'],
    'Komín voní na tři kilometry.',
    {
      chce: [
        ['mouka', 3],
        ['cukr', 2]
      ],
      kdo: ['Klavdija Tulská', 2, 'z'],
      s: '„Peču z posledního pytle. Zítra by šla pec vyhasnout.“',
      o: [
        V(
          'Dát mouku a cukr',
          'gift',
          100,
          {
            t: 'Fronta stála až k lesu. Samovar je tvůj.',
            hl: 1,
            jm: 'carsky',
            skl: [
              ['chleb', 8],
              ['suchary', 6]
            ],
            xp: 80,
            pov: { m: 8 }
          },
          undefined,
          {
            da: [
              ['mouka', 3],
              ['cukr', 2]
            ]
          }
        ),
        V(
          'Smlouvat',
          'talk',
          46,
          { t: '„Dobrá, polovinu. Ale nikomu to neříkej.“', hl: 1, give: 'samovar', skl: [['chleb', 5]], xp: 90 },
          { t: '„Od hladových neberu a chytrákům nedávám.“', xp: 10 },
          {
            m: 'talk',
            dar: 1,
            da: [
              ['mouka', 2],
              ['cukr', 1]
            ]
          }
        ),
        dal('Vůně tě doprovodila až na silnici.')
      ],
      dar: ['stanek', 'Stánek Perníkárny. Klavdija sem posílá, co zbylo.', { i: ['chleb', 2, 3] }]
    }
  ),
  H(
    'stred1',
    'nahravka',
    'kaluga',
    [26, -24],
    'Hvězdárna Start',
    'Hvězdárna',
    'hvezdy',
    2,
    'Deset. Devět. Osm. Sedm. Šest. Deset.',
    ['sputnik', 'dalekohled'],
    'Kopule otevřená, nebe taky.',
    {
      s: 'Odpočítávání na pásku. U nuly je pásek ustřižený.',
      lek: 'odpoved',
      o: [
        V(
          'Slepit pásek',
          'spoj',
          66,
          { t: 'Nula. Na obzoru něco vyletělo a už nepřestalo stoupat.', hl: 1, give: 'sputnik', plan: '?', xp: 130 },
          { t: 'Přetrhl se znovu. Něco nahoře to asi ví.', hl: 1, give: 'sputnik', xp: 70 },
          { da: [['izolepa', 1]] }
        ),
        V('Vypnout ho', 'mute', 100, { t: 'Poslední slovo bylo „šest“.', hl: 1, poh: 'kazach', give: 'dalekohled', loot: 'pocitac', n: 3, xp: 70 })
      ],
      dar: ['raketa', 'Raketa z kalužského hřiště. Děti znají odpočet nazpaměť.']
    }
  ),
  H(
    'stred2',
    'past',
    'smolensk',
    [41, 26],
    'Zvláštní vlak',
    'Nástupiště',
    'train',
    3,
    'Evakuace odjíždí v šest. Místa je dost.',
    ['@train:cesta pryč', 'dolary', 'tusonka'],
    'Vlak stojí pod párou. Lokomotivu nemá.',
    {
      zli: [
        ['maroder', 2],
        ['vojak', 1]
      ],
      s: 'Kufry leží v řadě podle velikosti. Majitelé nikde.',
      o: [
        V('Otevřít kufry', 'crate', 100, { t: 'Fotky, mýdlo, dětské boty. A co se dá prodat.', hl: 1, jm: 'kosile', loot: 'uspory', n: 4, xp: 80 }),
        V('Sepsat jména z visaček', 'papir', 100, {
          t: 'Čtyřicet dva jmen. Někdo se na ně přijde zeptat.',
          hl: 1,
          poh: 'zsibir',
          loot: 'uspory',
          n: 3,
          pov: { k: 10 },
          h: 2,
          xp: 130
        })
      ],
      dar: ['hodiny_ulice', 'Nádražní hodiny. Jdou. Šest už bylo.']
    }
  ),
  H(
    'stred3',
    'souper',
    'voronez',
    [-58, 22],
    'Pole za Voroněží',
    'Převrácená cisterna',
    'fuel',
    2,
    'V poli leží cisterna. Je plná.',
    ['kanystr', '@fuel:benzín pro celou zimu'],
    'Koleje v oranici vedou jedním směrem.',
    {
      rival: 'Grišova parta',
      zli: [['maroder', 3]],
      s: 'Benzín kape do sněhu. Zapálit si by nebylo dobré.',
      o: [
        V('Stočit, co půjde', 'fuel', 100, { t: 'Každá nádoba, co se našla. I samovar.', hl: 1, skl: [['kanystr', 10]], xp: 80, h: 2 }),
        V(
          'Postavit ji na kola',
          'gear',
          50,
          { t: 'Stála. Dotáhl jsi ji domů celou.', hl: 1, skl: [['kanystr', 22]], xp: 140, h: 6, nrg: -30 },
          { t: 'Lehla si na druhý bok a vytekla.', hl: 1, bezDaru: 1, skl: [['kanystr', 5]], xp: 40, h: 4 },
          { dov: ['mec', 24], ma: ['lano'] }
        )
      ],
      dar: ['cisterna', 'Cisterna z Voroněže. Benzín je pryč, řidiči do ní dnes stáčejí naftu.', { i: ['ropa', 4, 4] }]
    }
  ),
  H(
    'stred4',
    'pisnicka',
    'jaroslavl',
    [-47, -31],
    'Zvonice Tišina',
    'Zvonice u řeky',
    'bell',
    1,
    'Zvony. Jeden z nich je prasklý.',
    ['ikona', '@bell:zvon'],
    'Bílé zdi a modré kopule. Jedna chybí.',
    {
      hra: 'zvony',
      kdo: ['Zvoník Pimen', 3, 'm'],
      s: '„Zvoním na každého, kdo už nepřijde. Dneska jsem čekal tebe.“',
      o: [
        V('Zatáhnout za provaz', 'bell', 100, { t: 'Slyšeli to až na druhém břehu. Rozsvítili.', hl: 1, pov: { k: 12, m: 10 }, nal: 0.5, xp: 90 }),
        V(
          'Odvézt ten prasklý',
          'rope',
          60,
          { t: 'Čtyři chlapi a lano. Pimen ho pohladil.', hl: 1, give: 'ikona', xp: 110, nrg: -20 },
          { t: 'Spadl do sněhu. Zazněl krásně. Naposled.', hl: 1, bezDaru: 1, skl: [['cu', 20]], xp: 60 },
          { a: ['sil', 5] }
        )
      ],
      dar: ['zvon', 'Zvon z Tišiny. Zazvoní sám, když někdo jde.', { obrana: 15 }]
    }
  ),
  H(
    'stred5',
    'cisla',
    'tambov',
    [44, 33],
    'Lesní škola č. 9',
    'Dveře v lese',
    'les',
    3,
    'Děti, otevřete sešity. Diktát.',
    ['cip', '@key:co je za dveřmi'],
    'Škola tu nikdy nestála. Dveře ano.',
    {
      s: 'Učebna patnáct metrů pod zemí. Na tabuli je dnešní datum.',
      o: [
        V('Prohledat kabinet', 'search', 100, { t: 'Pomůcky k předmětu, který se nikde neučí.', hl: 1, loot: 'pocitac', n: 5, give: 'cip', xp: 120 }),
        V('Opsat, co je na tabuli', 'plan', 100, { t: 'Křídou, dětským písmem. A funguje to.', hl: 1, plan: '?', loot: 'trida', n: 4, xp: 140 })
      ],
      dar: ['globus', 'Globus z Lesní školy. Jedna země na něm přebývá.']
    }
  ),
  // ——— Povolží ———
  H(
    'povolzi0',
    'prosba',
    'saratov',
    [24, 29],
    'Přívoz Tichý',
    'Přívoz přes řeku',
    'lod',
    0,
    'Lano prasklo. Na druhém břehu čekají.',
    ['ryba', '@lod:cesta přes řeku'],
    'Prám uprostřed řeky a na něm lucerna.',
    {
      chce: [['lano', 2]],
      kdo: ['Převozník Osip', 3, 'm'],
      s: '„Druhý den tam stojí. Přestali už i mávat.“',
      o: [
        V(
          'Navázat nové lano',
          'rope',
          100,
          { t: 'Prám se hnul. První vystoupila babička s husou.', hl: 1, skl: [['ryba', 10]], xp: 80, pov: { m: 8 } },
          undefined,
          { da: [['lano', 2]] }
        ),
        V(
          'Přitáhnout je rukama',
          'hand',
          48,
          { t: 'Dlaně do krve. Všichni jsou na břehu.', hl: 1, skl: [['ryba', 10]], hp: -10, nrg: -30, xp: 100, pov: { m: 10 } },
          { t: 'Proud byl silnější. Lucerna plula dál sama.', hl: 2, hp: -8, nrg: -30, warm: -25, xp: 20 },
          { a: ['sil', 6] }
        ),
        dal('Lucerna na prámu blikla. Možná pozdrav.')
      ],
      dar: ['lodka', 'Osipova loďka. Voní po dehtu a po lidech.', { i: ['ryba', 2, 4] }]
    }
  ),
  H(
    'povolzi1',
    'souper',
    'astrachan',
    [36, 52],
    'Rákosí za Astrachaní',
    'Uvázlá barka',
    'ryby',
    2,
    'Barka plná kaviáru uvízla v rákosí.',
    ['kaviar', '@coin:zboží za jmění'],
    'Racci už to vědí.',
    {
      rival: 'Lidé od přístavu',
      zli: [['prevoznik', 3]],
      s: 'Sudy v ledu. Na každém razítko, že jsou na vývoz.',
      o: [
        V('Naložit sudy', 'crate', 100, {
          t: 'Lžící byste to jedli rok.',
          hl: 1,
          skl: [
            ['kaviar', 7],
            ['ryba', 8]
          ],
          xp: 90
        }),
        V('Nechat půlku vesnici', 'gift', 100, {
          t: 'Vesnice měla kaviár k snídani, k obědu i k smíchu.',
          hl: 1,
          skl: [['kaviar', 4]],
          pov: { m: 14, k: 6 },
          nal: 0.4,
          xp: 120
        })
      ],
      dar: ['susak_ryb', 'Sušák z delty. Kočky ho mají za svatyni.', { i: ['ryba', 2, 3] }]
    }
  ),
  H(
    'povolzi2',
    'nahravka',
    'elista',
    [-49, 31],
    'Budka v stepi',
    'Telefonní budka',
    'telefon',
    1,
    'Zvedněte to. Prosím vás. Zvedněte to.',
    ['@safe:číslo k trezoru', 'talony'],
    'Jedna budka, jedna lampa a step až k obzoru.',
    {
      s: 'Zvoní to. Drát vede tři metry a tam končí.',
      lek: 'zvoni',
      o: [
        V('Zvednout sluchátko', 'telefon', 100, { t: '„Konečně,“ řekl ženský hlas a nadiktoval ti číslo.', hl: 1, kod: 1, plan: '?', xp: 110 }),
        V('Nechat to zvonit', 'end', 100, { t: 'Ještě v noci jsi to slyšel. Doma.', hl: 1, poh: 'kazach', jm: 'vecna', give: 'talony', xp: 60 })
      ],
      dar: ['telefon_boudy', 'Budka ze stepi. Drát nemá. Občas zvoní.']
    }
  ),
  H(
    'povolzi3',
    'cisla',
    'volgograd',
    [-43, -29],
    'Závod pod kopcem',
    'Podzemní hala',
    'tank',
    4,
    'Směna C. Hlaste se čísly.',
    ['pancir', 'ocel'],
    'Kopec, který nikdy nebyl kopec.',
    {
      s: 'Pás se rozjel. Na konci pásu čekají rukavice a svačina.',
      o: [
        V(
          'Odpracovat směnu',
          'gear',
          72,
          {
            t: 'V osm zahoukalo a dostal jsi výplatu. V plechu.',
            hl: 1,
            give: 'pancir',
            skl: [
              ['ocel', 16],
              ['soucastky', 10]
            ],
            h: 8,
            nrg: -35,
            xp: 140
          },
          {
            t: 'Pás byl rychlejší. Prst máš, svačinu ne.',
            hl: 1,
            skl: [
              ['ocel', 12],
              ['soucastky', 8]
            ],
            hp: -18,
            h: 4,
            xp: 80
          },
          { dov: ['mec', 20] }
        ),
        V('Vypnout proud a brát', 'crate', 100, {
          t: 'Potmě to vypadalo jako obyčejný sklad.',
          hl: 1,
          skl: [
            ['ocel', 20],
            ['soucastky', 12],
            ['lozisko', 6]
          ],
          xp: 100
        })
      ],
      dar: ['pomnik_tank', 'Poslední kus z linky. Závod prý vyrábí dál.', { obrana: 30 }]
    }
  ),
  H(
    'povolzi4',
    'cesta',
    'kujbysev',
    [0, 0],
    'Parník Rodina',
    'Parník na Volze',
    'lod',
    2,
    'Parník Rodina pluje. Světla máme.',
    ['kompot', 'hodinky', '@people:cestující'],
    'Na palubě tančí. Pořád tutéž písničku.',
    {
      trasa: ['kazan', 'uljanovsk', 'kujbysev', 'saratov', 'volgograd', 'astrachan'],
      den: 2,
      obd: [1, 2, 3],
      kdo: ['Kapitánka Nonna', 2, 'z'],
      s: '„Jezdíme dokola. Dokud se tančí, nic se nestalo.“',
      o: [
        V('Zatančit si', 'music', 100, {
          t: 'Orchestr hrál {do}. Boty máš od laku.',
          hl: 1,
          poh: 'jih',
          nal: 0.8,
          nrg: 20,
          give: 'hodinky',
          h: 6,
          xp: 80
        }),
        V(
          'Říct jim pravdu',
          'talk',
          45,
          { t: 'Hudba přestala. Tři lidé si vzali kufry a šli s tebou.', hl: 1, crew: 3, pov: { k: 10 }, xp: 130 },
          { t: 'Kapelník zvedl taktovku. Nikdo tě neslyšel.', hl: 1, give: 'kompot', xp: 60 },
          { m: 'talk' }
        ),
        dal('Světla zajela za ohyb. Hudba ještě dlouho ne.')
      ],
      dar: ['jeviste', 'Pódium z parníku. V sobotu se tančí.']
    }
  ),
  H(
    'povolzi5',
    'past',
    'toljatti',
    [34, -20],
    'Parkoviště Zítřek',
    'Plocha nových aut',
    'auto',
    3,
    'Nová auta zdarma. Klíčky jsou uvnitř.',
    ['@auto:nové auto', 'kanystr', 'cigarety'],
    'Čtyřicet stejných aut a jedno z nich bliká.',
    {
      zli: [
        ['gopnik', 3],
        ['rvac', 1]
      ],
      s: 'Klíčky opravdu jsou uvnitř. V jednom ze čtyřiceti.',
      o: [
        V(
          'Zkoušet jedno po druhém',
          'key',
          78,
          { t: 'Třicáté třetí. Voní novotou.', hl: 1, auto: 'ziguli', xp: 120, h: 3 },
          {
            t: 'Třicet devět. To poslední nemá motor.',
            hl: 1,
            skl: [
              ['soucastky', 14],
              ['aku', 1]
            ],
            xp: 70,
            h: 4
          }
        ),
        V('Rozebrat pár na díly', 'wrench', 100, {
          t: 'Kapoty nahoru. Bylo z čeho brát.',
          hl: 1,
          jm: 'hladove',
          skl: [
            ['soucastky', 18],
            ['pneu', 4],
            ['aku', 1]
          ],
          xp: 80,
          h: 3
        })
      ],
      dar: ['tabule_cti', 'Tabule cti z autozávodu. Tvoje fotka je první zleva.']
    }
  ),
  // ——— Ural ———
  H(
    'ural0',
    'nabidka',
    'magnitogorsk',
    [28, -23],
    'Kovárna Žár',
    'Pec v lese',
    'ohen',
    0,
    'Přines šrot. Ukovu ti, co chceš.',
    ['helma', 'sekera'],
    'V noci je tu vidět na čtení.',
    {
      chce: [['srot', 10]],
      kdo: ['Kovář Demid', 2, 'm'],
      s: '„Pec nesmí vychladnout. Od toho je to pec.“',
      o: [
        V('Helmu', 'shield', 100, { t: 'Ještě teplá. Uvnitř má vyklepané tvoje jméno.', hl: 1, give: 'helma', xp: 70 }, undefined, {
          dar: 1,
          da: [['srot', 10]]
        }),
        V('Sekeru', 'sekera', 100, { t: 'Rozsekla kovadlinu. „Tu platit nemusíš.“', hl: 1, jm: 'ledovka', xp: 70 }, undefined, {
          dar: 1,
          da: [['srot', 16]]
        }),
        V('Chvíli mu dmýchat', 'fire', 100, {
          t: 'Naučil tě poznat barvu, při které se kov přizná.',
          hl: 1,
          plan: '?',
          h: 5,
          nrg: -25,
          dov: ['mec', 2],
          xp: 80
        }),
        dal('Ještě u silnice ti hřálo na záda.')
      ],
      dar: ['panev', 'Pánev z první tavby. V noci rudě dýchá.', { i: ['ocel', 2, 4] }]
    }
  ),
  H(
    'ural1',
    'cisla',
    'celjabinsk',
    [-38, 41],
    'Závora 40',
    'Brána uzavřeného města',
    'zavora',
    4,
    'Pozor, brána. Přijímám propustku.',
    ['propustka', 'dozimetr', '@map:město, které není na mapě'],
    'Silnice, kterou nikdo nestavěl.',
    {
      s: 'Závora se zvedla. Strážný zasalutoval a nikoho při tom neviděl.',
      o: [
        V('Vzít si propustku', 'papir', 100, {
          t: 'Datum platnosti: navždy.',
          hl: 1,
          poh: 'zsibir',
          give: 'propustka',
          loot: 'straz',
          n: 5,
          objev: 'celjabinsk-40',
          xp: 130
        }),
        V(
          'Promluvit na strážného',
          'talk',
          54,
          { t: '„Vystřídání? Konečně.“ Podal ti klíče a šel domů.', hl: 1, give: 'propustka', objev: 'celjabinsk-40', loot: 'vojsko', n: 4, xp: 160 },
          { t: 'Neslyší. Možná už dlouho.', hl: 1, give: 'propustka', objev: 'celjabinsk-40', xp: 110 },
          { m: 'talk' }
        )
      ],
      dar: ['zavora', 'Závora ze čtyřicítky. Zvedne se jen před tebou.', { obrana: 20 }]
    }
  ),
  H(
    'ural2',
    'nahravka',
    'serov',
    [-46, -27],
    'Šachta Dvě sestry',
    'Zavřený důl',
    'dul',
    3,
    'Haló, nahoře. Slyší nás někdo?',
    ['krumpac', 'ruda'],
    'Výtah jezdí. Nahoru prázdný, dolů taky.',
    {
      s: 'Klepeš na trubku třikrát. Trubka odpoví. Třikrát.',
      lek: 'odpoved',
      o: [
        V(
          'Sjet dolů',
          'dolu',
          52,
          { t: 'Seděli u lampy a hráli karty. „Už je po směně?“', hl: 1, crew: true, skl: [['ruda', 14]], h: 4, xp: 160 },
          { t: 'Dole nikdo. Jen trubka, a z ní klepání. Shora.', hl: 1, skl: [['ruda', 14]], loot: 'dul', n: 4, h: 4, calm: -5, xp: 110 },
          { m: 'quiet' }
        ),
        V('Vyklepat jim konec směny', 'klepat', 100, {
          t: 'Klepání přestalo. Výtah vyvezl klec plnou rudy.',
          hl: 1,
          skl: [['ruda', 24]],
          loot: 'dul',
          n: 3,
          xp: 100
        })
      ],
      dar: ['zvon', 'Důlní zvonec. Třikrát znamená, že všichni vyjeli.']
    }
  ),
  H(
    'ural3',
    'souper',
    'ufa',
    [53, -34],
    'Kámen v Ačitu',
    'Spálený les',
    'hvezdy',
    3,
    'Spadlo to za lesem. Ještě to žhne.',
    ['titan', '@hvezdy:kus nebe'],
    'Stromy leží jako paprsky kolem jednoho bodu.',
    {
      rival: 'Ústav z města',
      zli: [['laborant', 3]],
      s: 'Kámen velký jako kráva. Sníh kolem něj neroztál. Vykvetl.',
      o: [
        V('Uštípnout kus', 'pick', 100, { t: 'Lehké jako chleba, tvrdé jako osud.', hl: 1, skl: [['titan', 8]], xp: 110 }, undefined),
        V(
          'Odvézt ho celý',
          'rope',
          56,
          { t: 'Kobyly i auta před ním uhýbaly.', hl: 1, skl: [['titan', 14]], xp: 150, h: 5, nrg: -25 },
          { t: 'Pukl. Uvnitř byl dutý a prázdný. Skoro.', hl: 1, skl: [['titan', 6]], xp: 90, h: 4 },
          { da: [['lano', 1]], a: ['sil', 5] }
        )
      ],
      dar: ['kamen_zar', 'Kus nebe z Ačitu. Leží na něm kočka, protože hřeje.']
    }
  ),
  H(
    'ural4',
    'pisnicka',
    'zlatoust',
    [33, 26],
    'Buchar Něžnost',
    'Hala, která hraje',
    'factory',
    2,
    'Rány do kovu. Je v nich melodie.',
    ['kladivo', '@people:muzikanti'],
    'Celá hala dýchá v tříčtvrtečním taktu.',
    {
      hra: 'plechy',
      kdo: ['Mistrová Arina', 2, 'z'],
      s: '„Buchary jedou naprázdno. Tak ať aspoň hrajou.“',
      o: [
        V(
          'Přidat se',
          'hammer',
          60,
          { t: 'Ztratil jsi rytmus jen jednou. Zapsali tě do směny.', hl: 1, crew: true, jm: 'argument', dov: ['mec', 2], xp: 110 },
          { t: 'Buchar je buchar. Ale tleskali.', hl: 1, hp: -10, give: 'kladivo', xp: 70 },
          { a: ['mrs', 5] }
        ),
        V(
          'Poručit si písničku',
          'music',
          100,
          { t: 'Čtyři tuny oceli zahrály ukolébavku.', hl: 1, poh: 'vsibir', nal: 0.7, plan: '?', xp: 90 },
          undefined,
          { jid: 2 }
        )
      ],
      dar: ['bubny', 'Bicí z Něžnosti. Kdo na ně sedne, ten je doma.']
    }
  ),
  H(
    'ural5',
    'past',
    'perm',
    [-37, 33],
    'Sklad Teplé nohy',
    'Sklad obuvi',
    'boots',
    3,
    'Rozdáváme valenky. Stačí přijít sám.',
    ['valenky', 'vatnik', 'chleb', 'med'],
    'Hora bot. Žádné dva stejné.',
    {
      zli: [
        ['ostraha', 2],
        ['domovnik', 1]
      ],
      s: 'Každý pár je jiný. Některé jsou ještě zavázané.',
      o: [
        V('Vybrat si svoji velikost', 'boots', 100, { t: 'Sedí. Raději nemyslíš na to, komu.', hl: 1, jm: 'domovoj', loot: 'satnik', n: 5, xp: 80 }),
        V('Rozdat je po vsích', 'gift', 100, {
          t: 'Lidé poznávali vzory. Někteří si sedli do sněhu.',
          hl: 1,
          give: 'valenky',
          pov: { k: 14, m: 8 },
          h: 5,
          xp: 140
        })
      ],
      dar: ['snura_bot', 'Šňůra bot z Permu. Kdo svoje pozná, ať si je vezme.']
    }
  ),
  // ——— západní Sibiř ———
  H(
    'zsibir0',
    'prosba',
    'surgut',
    [27, -26],
    'Pochodeň č. 6',
    'Vrt v tundře',
    'ropa',
    0,
    'Zhasl nám plamen. Bez něj zmrzneme.',
    ['kanystr', '@fire:plamen na obzoru'],
    'Věž, u které má být světlo. Není.',
    {
      chce: [['zapalky', 1]],
      kdo: ['Vrtmistr Ševket', 1, 'm'],
      s: '„Plyn jde. Jen to nikdo nedokáže zapálit a neutéct.“',
      o: [
        V(
          'Zapálit ji a utíkat',
          'fire',
          80,
          { t: 'Tma uskočila o deset kilometrů. Kožich ti jen trochu voní.', hl: 1, skl: [['kanystr', 6]], xp: 80, warm: 40 },
          { t: 'Neutekl jsi dost daleko. Ale hoří to.', hl: 1, skl: [['kanystr', 6]], hp: -22, warm: 60, xp: 80 },
          { da: [['zapalky', 1]], a: ['mrs', 4] }
        ),
        V('Světlicí z dálky', 'flare', 100, { t: 'Oblouk, tečka, den. Někdo zatleskal.', hl: 1, skl: [['kanystr', 8]], xp: 110 }, undefined, {
          da: [['svetlice', 1]]
        }),
        dal('Za zády ti zůstala jen černá čára věže.')
      ],
      dar: ['kolonka', 'Kolonka ze Šestky. Kape z ní poctivě.', { i: ['voda', 4, 2] }]
    }
  ),
  H(
    'zsibir1',
    'nahravka',
    'salechard',
    [44, 27],
    'Mrtvá trať',
    'Vlak v lese',
    'train',
    2,
    'Vlak číslo sedm stojí. Čekejte.',
    ['kolej', '@bed:vagon'],
    'Koleje začínají v lese a v lese končí.',
    {
      s: 'Ve služebním kupé běží magnetofon. Na věšáku visí mokrý kabát.',
      lek: 'dvere',
      o: [
        V('Vypnout hlášení', 'mute', 100, {
          t: 'Vlak si oddechl. Všechny vagony naráz.',
          hl: 1,
          skl: [
            ['kolej', 8],
            ['ocel', 10]
          ],
          loot: 'kufr',
          n: 4,
          xp: 90
        }),
        V('Ohlásit odjezd', 'nahrat', 100, {
          t: '„Vlak číslo sedm odjíždí.“ Kabát už tam nevisel.',
          hl: 1,
          skl: [['kolej', 10]],
          loot: 'uspory',
          n: 3,
          calm: -4,
          xp: 120
        })
      ],
      dar: ['vagon_osobni', 'Vagon číslo sedm. Kabát visí uvnitř, suchý.', { luzka: 2 }]
    }
  ),
  H(
    'zsibir2',
    'pisnicka',
    'tomsk',
    [-42, 29],
    'Skleník Ústavu radosti',
    'Rozsvícený skleník',
    'plant',
    1,
    'Gramofon. Pod ním zpívají ptáci.',
    ['bylinky', 'penicilin', '@plant:zahrada'],
    'Uprostřed zimy zelené světlo.',
    {
      hra: 'flasinet',
      kdo: ['Docentka Vesna', 2, 'z'],
      s: '„Palmám pouštím valčíky. Mrkvi to je jedno.“',
      o: [
        V('Pomoct jí přesadit', 'plant', 100, {
          t: 'Hlína pod nehty a uprostřed ledna léto.',
          hl: 1,
          poh: 'asie',
          skl: [
            ['bylinky', 10],
            ['cibule', 8]
          ],
          give: 'penicilin',
          h: 3,
          nal: 0.4,
          xp: 80
        }),
        V(
          'Přemluvit ji k stěhování',
          'talk',
          55,
          { t: 'Vzala si gramofon, lopatku a jednu palmu.', hl: 1, crew: true, skl: [['bylinky', 8]], xp: 120 },
          { t: '„A kdo by jim pouštěl?“ Dala ti sazenice.', hl: 1, skl: [['bylinky', 10]], xp: 80 },
          { m: 'talk' }
        )
      ],
      dar: ['sklenik', 'Skleník z Tomska. Svítí zeleně a je v něm pořád květen.', { i: ['bylinky', 3, 3] }]
    }
  ),
  H(
    'zsibir3',
    'cisla',
    'novosibirsk',
    [38, 36],
    'Ústav spánku',
    'Podzemní lůžka',
    'sleep',
    4,
    'Lůžko tři. Lůžko osm. Lůžko…',
    ['cip', 'morfium'],
    'Tři sta postelí. Některé jsou ustlané.',
    {
      s: 'Přístroje pípají. U jedné postele jinak než u ostatních.',
      o: [
        V(
          'Probudit ho',
          'sun',
          58,
          { t: '„Který je rok?“ Odpověděl jsi. Dlouho se smál.', hl: 1, crew: true, loot: 'laborator', n: 5, xp: 160 },
          { t: 'Obrátil se na druhý bok. Usmíval se.', hl: 1, loot: 'laborator', n: 6, xp: 110 },
          { m: 'heal' }
        ),
        V('Lehnout si vedle', 'bed', 100, {
          t: 'Zdálo se ti o moři. Po probuzení jsi uměl něco navíc.',
          hl: 1,
          h: 10,
          nrg: 100,
          hp: 40,
          plan: '?',
          loot: 'laborator',
          n: 3,
          xp: 120
        })
      ],
      dar: ['salovy_pocitac', 'Skříň z Ústavu spánku. Počítá, kolik lidí v domě spí.']
    }
  ),
  H(
    'zsibir4',
    'past',
    'omsk',
    [47, -29],
    'Ordinace v polích',
    'Osamělá klinika',
    'pills',
    3,
    'Lékař přijímá. Bez peněz, i v noci.',
    ['penicilin', 'lekarnicka', 'morfium', 'obvaz'],
    'Bílé světlo a žádné stopy ven.',
    {
      zli: [
        ['laborant', 3],
        ['maroder', 1]
      ],
      s: 'V čekárně sedí zdraví lidé a bojí se vyjít.',
      o: [
        V('Pustit všechny domů', 'door', 100, {
          t: 'Rozběhli se. Doktorka jediná zůstala stát.',
          hl: 1,
          crew: true,
          loot: 'lekar',
          n: 5,
          pov: { k: 8 },
          xp: 130
        }),
        V('Vybrat lékárnu', 'pills', 100, { t: 'Štítky bez názvů. Většinu poznáš podle barvy.', hl: 1, jm: 'chirurg', loot: 'lekar', n: 8, xp: 70 })
      ],
      dar: ['operacni_stul', 'Stůl z polní ordinace. Doktorka na něm krájí chleba.', { i: ['obvaz', 1, 3] }]
    }
  ),
  H(
    'zsibir5',
    'cesta',
    'kemerovo',
    [0, 0],
    'Obrněný Granit',
    'Obrněný vlak',
    'tank',
    4,
    'Tady Granit. Uvolněte koleje.',
    ['naboje762', 'granat'],
    'Jede bez světel. Pražce o něm vědějí dřív.',
    {
      trasa: ['omsk', 'novosibirsk', 'kemerovo', 'novokuzneck', 'barnaul', 'rubcovsk'],
      den: 2,
      kdo: ['Velitelka Tamara', 1, 'z'],
      s: '„Zásoby máme. Důvod jet dál ne. Máš nějaký?“',
      o: [
        V(
          'Dát jí důvod',
          'flag',
          48,
          {
            t: '„To stačí,“ řekla a nechala ti půl muničního vozu.',
            hl: 1,
            jm: 'dlouhanoc',
            skl: [
              ['naboje762', 60],
              ['granat', 3]
            ],
            pov: { k: 10 },
            xp: 150
          },
          { t: '„Slyšela jsem lepší.“ Na rozloučenou ti hodila bednu.', hl: 1, skl: [['naboje762', 20]], xp: 70 },
          { m: 'talk' }
        ),
        V(
          'Koupit munici',
          'ammo',
          100,
          {
            t: 'Účet ti napsala na nábojnici.',
            hl: 1,
            poh: 'pobalti',
            skl: [
              ['naboje762', 40],
              ['naboje12', 20]
            ],
            xp: 80
          },
          undefined,
          { rub: 240 }
        ),
        dal('Granit zmizel do tmy a koleje ještě chvíli zpívaly.')
      ],
      dar: ['bedna_munice', 'Bedna z Granitu. Na víku je křídou „důvod“.', { obrana: 15 }]
    }
  ),
  // ——— východní Sibiř ———
  H(
    'vsibir0',
    'prosba',
    'bratsk',
    [29, 25],
    'Stavidlo Paduň',
    'Hráz nad vesnicí',
    'prehrada',
    0,
    'Stavidlo se zaseklo. Voda stoupá.',
    ['cu', '@bolt:proud'],
    'Pod hrází je pět oken a všechna svítí.',
    {
      chce: [
        ['lano', 1],
        ['soucastky', 2]
      ],
      kdo: ['Hrázná Ulja', 1, 'z'],
      s: '„Dole nikdo spát nejde. Koukají nahoru.“',
      o: [
        V(
          'Opravit převod',
          'wrench',
          100,
          { t: 'Zaskřípělo to, povolilo a řeka spadla do svého.', hl: 1, skl: [['cu', 12]], xp: 90, pov: { m: 10 } },
          undefined,
          {
            da: [
              ['lano', 1],
              ['soucastky', 2]
            ]
          }
        ),
        V(
          'Páčit ho ručně',
          'hand',
          52,
          { t: 'Povolilo o vteřinu dřív než ty.', hl: 1, skl: [['cu', 12]], nrg: -35, hp: -8, xp: 110, pov: { m: 12 } },
          { t: 'Zlomilo se páčidlo. Vesnice stihla kopec.', hl: 2, nrg: -35, hp: -14, xp: 30 },
          { a: ['sil', 6] }
        ),
        dal('Dole někdo zhasl. A pak další.')
      ],
      dar: ['vetrnik', 'Oběžné kolo z Paduně. Točí se i v bezvětří.']
    }
  ),
  H(
    'vsibir1',
    'nahravka',
    'vanavara',
    [61, -28],
    'Tábor Sedm',
    'Povalený les',
    'hvezdy',
    3,
    'Nesedí nám hvězdy. Opakuji, nesedí hvězdy.',
    ['kompas', 'uran'],
    'Stromy leží na všechny strany od ničeho.',
    {
      s: 'V deníku výpravy je poslední zápis datovaný příští týden.',
      lek: 'zhasne',
      o: [
        V('Vzít deník', 'book', 100, { t: 'Rukopis poznáváš. Je tvůj.', hl: 1, plan: '?', jm: 'sever', loot: 'laborator', n: 4, xp: 140 }),
        V('Nechat ho a dopsat datum', 'papir', 100, {
          t: 'Dnešní. Hvězdy na okamžik seděly.',
          hl: 1,
          poh: 'jakut',
          give: 'kompas',
          loot: 'laborator',
          n: 5,
          nal: 0.3,
          xp: 130
        })
      ],
      dar: ['antena_talir', 'Přístroj z Tábora Sedm. Míří na jedno prázdné místo.', { dosah: 90 }]
    }
  ),
  H(
    'vsibir2',
    'cisla',
    'krasnojarsk-26',
    [29, -22],
    'Portál Devítka',
    'Brána ve skále',
    'metro',
    5,
    'Vlak do práce. Dveře se zavírají.',
    ['titan', 'cip'],
    'Metro, které jede jenom dovnitř hory.',
    {
      s: 'Ulice pod horou. Kavárna, park, umělé nebe. Pršelo.',
      o: [
        V('Projít se městem', 'walk', 100, {
          t: 'Všude otevřeno, nikde nikdo. Nakoupil jsi.',
          hl: 1,
          loot: 'zasoby',
          n: 6,
          give: 'cip',
          skl: [['titan', 8]],
          xp: 160
        }),
        V(
          'Rozsvítit umělé slunce',
          'sun',
          56,
          { t: 'Rozednilo se. V jednom okně někdo roztáhl závěs.', hl: 1, crew: true, skl: [['titan', 8]], loot: 'zasoby', n: 4, xp: 200 },
          { t: 'Pojistky. Umělé nebe zhaslo hvězdu po hvězdě.', hl: 1, skl: [['titan', 6]], loot: 'zasoby', n: 5, xp: 120 },
          { dov: ['mec', 30] }
        )
      ],
      dar: ['hodiny_ulice', 'Hodiny z města pod horou. Ukazují jejich čas.']
    }
  ),
  H(
    'vsibir3',
    'pisnicka',
    'irkutsk',
    [66, 20],
    'Led, co zpívá',
    'Stan na jezeře',
    'led',
    2,
    'Jezero. Zní to, jako by zpívalo.',
    ['ryba', '@music:píseň z ledu'],
    'Bílo, ticho a jedny rovné stopy.',
    {
      hra: 'led',
      kdo: ['Rybář Bajar', 3, 'm'],
      s: '„Vrtám díry podle sluchu. Tahle ještě ladí do moll.“',
      o: [
        V('Přiložit ucho k ledu', 'ear', 100, {
          t: 'Někdo tam dole zpívá druhý hlas.',
          hl: 1,
          uc: ['hudba', 2],
          nal: 0.4,
          skl: [['ryba', 8]],
          xp: 100
        }),
        V(
          'Vyvrtat s ním poslední tón',
          'music',
          58,
          { t: 'Akord. Praskliny se rozběhly až k druhému břehu a vydržely.', hl: 1, skl: [['ryba', 14]], plan: '?', xp: 130 },
          { t: 'Falešně. Led se urazil a prasklo ti pod nohama.', hl: 1, warm: -40, skl: [['ryba', 8]], xp: 80 },
          { a: ['mrs', 5] }
        )
      ],
      dar: ['ledove_bloky', 'Led z Bajkalu. Netaje. V mrazu tiše zní.']
    }
  ),
  H(
    'vsibir4',
    'souper',
    'norilsk',
    [-43, 38],
    'Let 1912',
    'Letadlo v tundře',
    'letadlo',
    4,
    'Letadlo leží u jezera. Je celé.',
    ['hlinik', '@plane:stroj, co létal'],
    'Sníh na křídlech, světlo v kabině.',
    {
      rival: 'Lidé z huti',
      zli: [['ostraha', 3]],
      s: 'Pásy jsou zapnuté, tácky s obědem taky. Vedle stojí An-2, který pro ně přiletěl.',
      o: [
        V('Rozebrat vrak', 'wrench', 100, {
          t: 'Křídla ti půjčila dvacet čtverečních metrů hliníku.',
          hl: 1,
          skl: [
            ['hlinik', 26],
            ['kabel', 10]
          ],
          xp: 110,
          h: 4
        }),
        V(
          'Nahodit An-2',
          'vrtule',
          40,
          { t: 'Zakašlal, zahřměl a setřásl sníh. V kabině se rozsvítilo.', hl: 1, auto: 'an2', xp: 220, h: 3 },
          {
            t: 'Motor řekl své poslední slovo. Sprosté.',
            hl: 1,
            skl: [
              ['hlinik', 20],
              ['motor', 1]
            ],
            xp: 110,
            h: 3
          },
          { dov: ['mec', 36], da: [['kanystr', 3]] }
        )
      ],
      dar: ['vlajky', 'Vlajka z ocasu letu 1912. Ukazuje, odkud fouká.']
    }
  ),
  H(
    'vsibir5',
    'cesta',
    'tajset',
    [0, 0],
    'Cirkus Tajga',
    'Cirkus na korbách',
    'stan',
    1,
    'Cirkus jede. Medvěd je krotký.',
    ['@people:komedianti', 'cukr'],
    'Pět náklaďáků a jeden z nich vrčí.',
    {
      trasa: ['krasnojarsk', 'acinsk', 'tajset', 'bratsk', 'ust-kut', 'irkutsk'],
      den: 2,
      kdo: ['Principál Arkadij', 2, 'm'],
      s: '„Nemáme diváky. Medvěd už to bere osobně.“',
      o: [
        V('Zahrát si diváka', 'people', 100, {
          t: 'Tleskal jsi za tři stovky lidí. Medvěd se uklonil.',
          hl: 1,
          poh: 'moskva',
          nal: 0.8,
          give: 'cukr',
          xp: 80,
          h: 2
        }),
        V(
          'Nabídnout jim domov',
          'home',
          60,
          { t: 'Akrobatka zůstala. Zbytek dorazí, až bude komu hrát.', hl: 1, crew: true, xp: 120 },
          { t: '„Cirkus, co stojí, je zoo.“', hl: 1, give: 'cukr', xp: 70 },
          { m: 'talk' }
        ),
        V(
          'Vlézt do klece',
          'medved',
          50,
          { t: 'Olízl ti obličej. Od té doby se vlci drží stranou.', hl: 1, uc: ['odvaha', 3], pov: { k: 12 }, xp: 140 },
          { t: 'Krotký ano. Taky ale unavený.', hl: 1, hp: -30, xp: 70 },
          { a: ['mrs', 5] }
        ),
        dal('Poslední korba zahrála na trubku.')
      ],
      dar: ['kolotoc', 'Kolotoč Tajga. Točí se, i když na něm nikdo není.']
    }
  ),
  // ——— Jakutsko ———
  H(
    'jakut0',
    'nabidka',
    'jakutsk',
    [26, -27],
    'Tři urasy',
    'Tábor pastevců',
    'jurta',
    0,
    'Soby mám. Čaj nemám.',
    ['@fur:sobí spřežení', 'kozich'],
    'Kouř stojí rovně. Bude ještě hůř.',
    {
      chce: [['caj', 2]],
      kdo: ['Ajta Kyllach', 1, 'z'],
      s: '„Bez čaje se nedá mlčet. Bez mlčení se tu nedá žít.“',
      o: [
        V(
          'Uvařit čaj',
          'tea',
          100,
          { t: 'Mlčeli jste tři hodiny. Pak ti dala saně i se soby.', hl: 1, auto: 'sobi', give: 'kozich', h: 3, warm: 50, xp: 80 },
          undefined,
          { dar: 1, da: [['caj', 2]] }
        ),
        V(
          'Zůstat a hlídat stádo',
          'wolf',
          60,
          { t: 'Vlci přišli, podívali se a odešli.', hl: 1, auto: 'sobi', h: 8, nrg: -25, xp: 100 },
          { t: 'Vlci přišli. Dva sobi chybí a Ajta mlčí jinak.', hl: 2, h: 8, nrg: -25, hp: -10, xp: 30 },
          { m: 'gun' }
        ),
        dal('Sobi se za tebou dívali ještě za kopcem.')
      ],
      dar: ['susak_ryb', 'Sušák od Ajty. Nikdy nebývá úplně prázdný.', { i: ['ryba', 2, 4] }]
    }
  ),
  H(
    'jakut1',
    'nahravka',
    'ojmjakon',
    [38, -31],
    'Stanice Mínus',
    'Zamrzlá meteostanice',
    'cold',
    3,
    'Mínus sedmdesát jedna. Mínus sedmdesát dva.',
    ['baterie', '@cold:kožich, o kterém se mluví'],
    'Teploměr má jen záporná čísla.',
    {
      s: 'U teploměru sedí meteorolog. Pero v ruce, jinovatka na řasách.',
      lek: 'stin',
      o: [
        V('Dopsat dnešní teplotu', 'papir', 100, {
          t: 'Zavřel jsi knihu. Číslo přestalo klesat.',
          hl: 1,
          poh: 'dalny',
          jm: 'bilatma',
          xp: 130,
          warm: -20
        }),
        V('Vzít mu kožich', 'fur', 100, {
          t: 'Nebránil se. Ve dveřích jsi zaslechl „mínus sedmdesát tři“.',
          hl: 1,
          jm: 'bilatma',
          loot: 'zasoby',
          n: 4,
          calm: -5,
          xp: 90
        })
      ],
      dar: ['teplomer', 'Teploměr ze stanice Mínus. Ukazuje, jak ti bylo.']
    }
  ),
  H(
    'jakut2',
    'souper',
    'mirnyj',
    [-31, 26],
    'Jáma Naděje',
    'Diamantová jáma',
    'dul',
    4,
    'Na dně se to blýská. Pospěš si.',
    ['zlato', '@coin:co se blýská'],
    'Díra tak velká, že do ní padá počasí.',
    {
      rival: 'Kopáči ze Severu',
      zli: [['lovec', 3]],
      s: 'Dole to nejsou diamanty. Je to sklo, a pod sklem dveře.',
      o: [
        V('Rozbít sklo', 'hammer', 100, { t: 'Trezor dolu. Přece jen se to blýská.', hl: 1, skl: [['zlato', 5]], loot: 'trezor', n: 4, xp: 130 }),
        V('Počkat na poledne', 'sun', 100, { t: 'Slunce sjelo po stěnách a ukázalo, kde kopat.', hl: 1, skl: [['zlato', 9]], do: 12, xp: 150 })
      ],
      dar: ['zila_ruda', 'Kámen z Naděje. V poledne hází po dvoře světýlka.']
    }
  ),
  H(
    'jakut3',
    'cisla',
    'tiksi',
    [42, 30],
    'Kra Severní pól 0',
    'Základna na ledu',
    'sero',
    5,
    'Kra se hýbe. Poloha následuje.',
    ['cip', 'elektronka'],
    'Radar kreslí břeh, který tu není.',
    {
      s: 'Radar ukazuje tebe. A tři tečky za tebou.',
      o: [
        V(
          'Otočit se',
          'eye',
          60,
          { t: 'Tři muži s kufry. „Už jede loď?“', hl: 1, crew: 3, loot: 'pocitac', n: 5, xp: 200 },
          { t: 'Nikdo. Na obrazovce o krok blíž.', hl: 1, loot: 'pocitac', n: 6, calm: -6, xp: 140 },
          { a: ['mrs', 6] }
        ),
        V('Vypnout radar', 'mute', 100, { t: 'Tečky zmizely. Všechny čtyři.', hl: 1, loot: 'pocitac', n: 6, give: 'cip', xp: 130 })
      ],
      dar: ['radar', 'Radar z kry. Když se blíží nájezd, píská dřív než psi.', { obrana: 35 }]
    }
  ),
  H(
    'jakut4',
    'pisnicka',
    'viljujsk',
    [-37, -30],
    'Kruh z klů',
    'Kruh mamutích klů',
    'fire',
    2,
    'Bručení. Jako by hrála sama zem.',
    ['kozesina', '@eye:věštba'],
    'Oheň uprostřed a kolem něj kly místo stromů.',
    {
      hra: 'drumla',
      kdo: ['Stará Kydaana', 3, 'z'],
      s: '„Sedni. Duchové už tě mají rozkoukaného.“',
      o: [
        V('Zeptat se, co bude', 'eye', 100, { t: '„Moskva svítí kvůli tobě. Ještě to neví.“', hl: 1, uc: ['odvaha', 4], xp: 120, h: 3 }),
        V(
          'Zahrát jí svou',
          'music',
          55,
          { t: 'Poprvé po letech se smála. Dala ti kel vysoký jako dveře.', hl: 1, poh: 'sever', nal: 0.6, skl: [['kozesina', 10]], xp: 140 },
          { t: 'Oheň zhasl. „To nic. Jemu se nelíbí nikdo.“', hl: 1, skl: [['kozesina', 5]], xp: 80 },
          { ma: ['harmonika', 'kytara'] }
        )
      ],
      dar: ['kly', 'Kly z kruhu. Mezi nimi nikdy nefouká.']
    }
  ),
  H(
    'jakut5',
    'past',
    'lensk',
    [42, 33],
    'Cizí oheň',
    'Oheň v lese',
    'fire',
    3,
    'Bloudím. Vidíš můj oheň? Pojď blíž.',
    ['kozesina', 'vodka', '@people:parťák'],
    'Někdo sedí u ohně a vůbec se nehýbe.',
    {
      zli: [['lovec', 3]],
      s: 'U ohně sedí panák z kabátu a slámy. V rukávu má rádio.',
      o: [
        V('Vzít, co nalákali', 'crate', 100, { t: 'Devět batohů. Některé patřily přátelům.', hl: 1, jm: 'septanda', loot: 'zasoby', n: 7, xp: 100 }),
        V('Posadit panáka k sobě domů', 'people', 100, {
          t: 'Nikdo se nepřiznal, kdo mu dává čepici.',
          hl: 1,
          loot: 'zasoby',
          n: 5,
          nal: 0.3,
          xp: 100
        })
      ],
      dar: ['strasak', 'Panák od cizího ohně. Ráno sedí pokaždé jinak.']
    }
  ),
  // ——— Dálný východ ———
  H(
    'dalny0',
    'prosba',
    'nachodka',
    [26, -4],
    'Loď Sněžnyj',
    'Loď na mělčině',
    'lod',
    0,
    'Sedíme na mělčině. Čerpadlo dosluhuje.',
    ['kava', 'dziny'],
    'Loď se naklání a svítí jako dům.',
    {
      chce: [['soucastky', 3]],
      kdo: ['Kuchař Ljoša', 1, 'm'],
      s: '„Podpalubí je plné zboží. A po kolena vody.“',
      o: [
        V(
          'Opravit čerpadlo',
          'wrench',
          100,
          {
            t: 'Loď se srovnala. Zaplatili tím, co neteče.',
            hl: 1,
            skl: [
              ['kava', 3],
              ['dziny', 2],
              ['cigarety', 4]
            ],
            xp: 90
          },
          undefined,
          { da: [['soucastky', 3]] }
        ),
        V(
          'Nosit vodu s nimi',
          'vedro',
          58,
          {
            t: 'Příliv udělal zbytek. Kávu jste pili vestoje.',
            hl: 1,
            skl: [
              ['kava', 3],
              ['cigarety', 4]
            ],
            nrg: -35,
            warm: -20,
            h: 6,
            xp: 90
          },
          { t: 'Moře nosilo rychleji. Posádka je na břehu, zboží ne.', hl: 2, nrg: -35, warm: -30, h: 6, xp: 30 },
          { a: ['vyd', 5] }
        ),
        dal('Zahoukala za tebou. Spíš zaúpěla.')
      ],
      dar: ['kotva', 'Kotva Sněžného. Drží tu všechno na místě.']
    }
  ),
  H(
    'dalny1',
    'nahravka',
    'juzno-kurilsk',
    [-2, -28],
    'Observatoř Kudrjavyj',
    'Stanice na sopce',
    'hory',
    4,
    'Zem dýchá. Kdo poslouchá, ať odejde.',
    ['sira', 'baterie'],
    'Černý písek, pára a jeden rozsvícený domek.',
    {
      s: 'Seismograf kreslí sám. Je to něčí podpis. Pořád dokola.',
      lek: 'odpoved',
      o: [
        V('Odtrhnout ten papír', 'papir', 100, {
          t: 'Pero na okamžik zaváhalo a začalo psát tvůj.',
          hl: 1,
          loot: 'laborator',
          n: 5,
          plan: '?',
          xp: 140
        }),
        V('Poslechnout a odejít', 'run', 100, {
          t: 'Od lodi jsi viděl, jak se domek pomalu sesouvá.',
          hl: 1,
          poh: 'jakut',
          loot: 'laborator',
          n: 3,
          xp: 170,
          uc: ['odvaha', 2]
        })
      ],
      dar: ['skala', 'Kus sopky. Na jaře kolem ní roztává sníh první.']
    }
  ),
  H(
    'dalny2',
    'past',
    'vladivostok',
    [44, 0],
    'Falešný maják',
    'Světlo na útesu',
    'majak',
    4,
    'Námořníku, pojď za světlem.',
    ['dziny', 'dolary', 'kava', 'hodinky'],
    'Maják je na mapě jinde. Tenhle taky svítí.',
    {
      zli: [
        ['paserak', 3],
        ['snajpr', 1]
      ],
      s: 'Reflektor na hřebeni a pod ním šest vraků.',
      o: [
        V('Otočit reflektor na moře', 'reflektor', 100, {
          t: 'První loď proplula v noci. Zahoukala třikrát.',
          hl: 1,
          pov: { k: 14 },
          loot: 'naklad',
          n: 5,
          xp: 150
        }),
        V('Vybrat jejich skladiště', 'crate', 100, {
          t: 'Šest lodí, šest účetních knih, všechno sedí.',
          hl: 1,
          loot: 'naklad',
          n: 8,
          skl: [['dziny', 3]],
          xp: 90
        })
      ],
      dar: ['reflektor', 'Reflektor z útesu. V noci tvůj dvůr nemá stíny.', { obrana: 25 }]
    }
  ),
  H(
    'dalny3',
    'souper',
    'magadan',
    [41, -36],
    'Rokle na Kolymské',
    'Náklaďák v rokli',
    'truck',
    4,
    'Náklaďák se zlatem je v rokli.',
    ['zlato'],
    'Svodidla vyražená, koleje čerstvé.',
    {
      rival: 'Zlatokopové',
      zli: [['maroder', 4]],
      s: 'Řidič žije. Bedny taky. Auto visí na jedné bříze.',
      o: [
        V('Nejdřív vytáhnout řidiče', 'hand', 100, {
          t: 'Bříza vydržela přesně do té doby. Dvě bedny zůstaly nahoře.',
          hl: 1,
          crew: true,
          skl: [['zlato', 3]],
          xp: 160
        }),
        V(
          'Nejdřív bedny',
          'crate',
          52,
          { t: 'Stihl jsi obojí. On ví, v jakém pořadí.', hl: 1, skl: [['zlato', 10]], pov: { k: -6 }, xp: 120 },
          { t: 'Bříza praskla. Slyšel jsi to až dole.', hl: 1, bezDaru: 1, skl: [['zlato', 7]], pov: { k: -14 }, nal: -0.8, xp: 60 },
          { a: ['mrs', 5] }
        )
      ],
      dar: ['briza', 'Bříza z rokle. Sazenice té, která vydržela.']
    }
  ),
  H(
    'dalny4',
    'pisnicka',
    'ochotsk',
    [-14, 18],
    'Brána velryb',
    'Kosti na pláži',
    'ryby',
    2,
    'Hluboký hlas z moře. Pak ženský.',
    ['ryba', '@music:píseň z moře'],
    'Žebra vyšší než domy a mezi nimi světlo.',
    {
      hra: 'velryba',
      kdo: ['Nutau', 3, 'z'],
      s: '„Zpívám jí každý večer. Odpovídá až zítra.“',
      o: [
        V('Zazpívat s ní', 'music', 100, {
          t: 'Moře se zvedlo a zase si lehlo. Bylo to blízko.',
          hl: 1,
          nal: 0.7,
          skl: [['ryba', 12]],
          xp: 130,
          h: 3
        }),
        V('Zeptat se, jak dlouho', 'talk', 100, {
          t: '„Než přijde někdo, kdo to převezme.“ Dívala se na tebe.',
          hl: 1,
          poh: 'pobalti',
          uc: ['hudba', 3],
          skl: [['ryba', 8]],
          pov: { k: 8 },
          xp: 120
        })
      ],
      dar: ['kly', 'Dvě žebra z Brány velryb. Když fouká od moře, zpívají.']
    }
  ),
  H(
    'dalny5',
    'cisla',
    'uelen',
    [14, 16],
    'Poslední dům',
    'Dům na konci země',
    'rozhled',
    5,
    'Na druhé straně bliká světlo. Odpověz.',
    ['dolary', 'vysilacka'],
    'Za tímhle oknem už končí mapa.',
    {
      s: 'Přes průliv blikl reflektor. Tečka, čárka. Zdvořile čeká.',
      o: [
        V('Zablikat zpátky', 'bulb', 100, {
          t: '{Celou} jste si psali světlem. Pak připlula bedna.',
          hl: 1,
          skl: [
            ['dolary', 6],
            ['kava', 4],
            ['dziny', 2]
          ],
          h: 8,
          xp: 200
        }),
        V('Zhasnout', 'moon', 100, { t: 'Chvíli čekali. Pak taky zhasli.', hl: 1, loot: 'archiv', n: 6, give: 'vysilacka', xp: 130 })
      ],
      dar: ['rozhlas', 'Tlampač z konce země. Občas z něj promluví cizí řeč.', { dosah: 60 }]
    }
  ),
  // ——— jih ———
  H(
    'jih0',
    'prosba',
    'taganrog',
    [27, -24],
    'Mlýn Vějíř',
    'Větrný mlýn',
    'mill',
    0,
    'Mlýn stojí. Chybí mu jedno kolo.',
    ['mouka', '@mill:mouka každý týden'],
    'Obilí pod střechou a křídla bez hnutí.',
    {
      chce: [['soucastky', 3]],
      kdo: ['Mlynářka Oksana', 1, 'z'],
      s: '„Vítr máme. Obilí máme. Kolečko nemáme.“',
      o: [
        V(
          'Vyrobit nové kolo',
          'gear',
          100,
          { t: 'Křídla se zachvěla, zavrzala a chytila vítr.', hl: 1, skl: [['mouka', 10]], xp: 80, pov: { m: 8 } },
          undefined,
          { da: [['soucastky', 3]] }
        ),
        V('Mlít zatím ručně', 'hand', 100, { t: 'Tři pytle a dva puchýře. Kolo musí počkat.', skl: [['mouka', 3]], h: 6, nrg: -30, xp: 30 }),
        dal('Křídla mlýna ti ukázala záda.')
      ],
      dar: ['vetrnik', 'Malý bratr Vějíře. Dokud se točí, posílá Oksana mouku.', { i: ['mouka', 4, 7] }]
    }
  ),
  H(
    'jih1',
    'nahravka',
    'soci',
    [4, 20],
    'Sanatorium Tichý příliv',
    'Sanatorium u moře',
    'vlna',
    3,
    'Vážení hosté, večeře se podává.',
    ['vino', 'kompot'],
    'Všechna okna svítí. Příbory jsou rovně.',
    {
      s: 'Dvě stě talířů. Na jednom se ještě kouří.',
      lek: 'zhasne',
      o: [
        V('Sednout si a najíst se', 'food', 100, {
          t: 'Výborné. Když ses otočil, bylo prostřeno na zítra.',
          hl: 1,
          poh: 'kavkaz',
          food: 80,
          water: 60,
          hp: 30,
          give: 'vino',
          calm: -4,
          xp: 110
        }),
        V(
          'Podívat se do kuchyně',
          'door',
          55,
          { t: 'Číšník. „Hosté se zdrželi na pláži.“ Šel s tebou, když jsi ho chytil za loket.', hl: 1, crew: true, loot: 'zasoby', n: 5, xp: 150 },
          { t: 'Hrnce se vařily a kuchyně byla prázdná.', hl: 1, loot: 'zasoby', n: 7, xp: 110 },
          { m: 'quiet' }
        )
      ],
      dar: ['stul_hostina', 'Stůl z Tichého přílivu. Vždycky je na něm o talíř víc.', { i: ['kompot', 1, 3] }]
    }
  ),
  H(
    'jih2',
    'souper',
    'stavropol',
    [48, 29],
    'Pole u Vrtulníku',
    'Vrtulník v poli',
    'vrtule',
    3,
    'Vrtulník přistál. Nikdo nevystoupil.',
    ['naboje762', 'vysilacka'],
    'Rotor se ještě pomalu točí.',
    {
      rival: 'Stepní banda',
      zli: [['kozak', 3]],
      s: 'V kabině jen rádio. Vysílá odpověď na něco, co ještě nezaznělo.',
      o: [
        V('Vybrat, co se dá', 'crate', 100, { t: 'Munice, mapy a termoska. Horká.', hl: 1, jm: 'oko', loot: 'vojsko', n: 5, xp: 120 }),
        V('Zapsat si, co hlásí', 'nahrat', 100, {
          t: 'Zítra uslyšíš otázku. Odpověď už máš.',
          hl: 1,
          loot: 'vojsko',
          n: 4,
          plan: '?',
          kod: 1,
          xp: 150
        })
      ],
      dar: ['vlajky', 'Rukáv z přistávací plochy. Ví o větru všechno.']
    }
  ),
  H(
    'jih3',
    'pisnicka',
    'pjatigorsk',
    [-31, -28],
    'Sklep Dvanáct hlasů',
    'Vinný sklep ve skále',
    'hrozny',
    1,
    'Sbor. Jeden hlas je pokaždé navíc.',
    ['vino', 'salo'],
    'Zpívá skála a dveře jsou zamčené zevnitř.',
    {
      hra: 'sbor',
      kdo: ['Ataman Prochor', 3, 'm'],
      s: '„Bylo nás dvanáct. Zpíváme ve třinácti. Nepočítáme se.“',
      o: [
        V('Vzít si basy', 'music', 100, { t: 'Hlas navíc umlkl. Bylo místo jen pro jednoho.', hl: 1, nal: 0.7, skl: [['vino', 8]], xp: 120, h: 4 }),
        V(
          'Připít si se všemi',
          'cup',
          60,
          {
            t: 'Třináct sklenic. Všechny prázdné.',
            hl: 1,
            poh: 'ukraj',
            skl: [
              ['vino', 12],
              ['salo', 4]
            ],
            pov: { k: 8 },
            xp: 120
          },
          { t: 'Nakonec jsi byl ve sklepě [sám|sama]. Dvanáct židlí teplých.', hl: 1, skl: [['vino', 8]], hp: -10, h: 9, xp: 90 },
          { a: ['vyd', 5] }
        )
      ],
      dar: ['sudy_vino', 'Sudy ze sklepa. V noci si broukají.', { i: ['vino', 1, 5] }]
    }
  ),
  H(
    'jih4',
    'cisla',
    'novorossijsk',
    [2, 34],
    'Tunel Cementka',
    'Tunel u moře',
    'dul',
    4,
    'Přístav uzavřen. Heslo dne následuje.',
    ['cement', 'kabel'],
    'Hora cementu a v ní železná vrata.',
    {
      s: 'V tunelu stojí nová tramvaj. Koleje vedou pod moře.',
      o: [
        V('Vypakovat tramvaj', 'crate', 100, {
          t: 'Zboží pro město, které ještě nepostavili.',
          hl: 1,
          skl: [
            ['cement', 30],
            ['kabel', 14]
          ],
          loot: 'naklad',
          n: 4,
          xp: 130
        }),
        V('Projet se kousek', 'train', 100, {
          t: 'Zastávka Mořské dno. Vystoupila jedna paní.',
          hl: 1,
          crew: true,
          skl: [
            ['cement', 16],
            ['kabel', 8]
          ],
          xp: 180
        })
      ],
      dar: ['tramvaj', 'Tramvaj z tunelu. Jízdenky se nekontrolují.', { luzka: 2 }]
    }
  ),
  H(
    'jih5',
    'past',
    'machackala',
    [-36, 25],
    'Čistá studna',
    'Studna v písku',
    'studna',
    3,
    'Čistá voda zadarmo. Berte, kolik unesete.',
    ['voda', 'sul', 'chleb'],
    'Studna, lampa a kolem ní moc rovný písek.',
    {
      zli: [
        ['kozak', 2],
        ['metac', 1]
      ],
      s: 'Voda je opravdu čistá. Proto to fungovalo.',
      o: [
        V('Nechat ji volně přístupnou', 'water', 100, {
          t: 'Do týdne tu stál první dům.',
          hl: 1,
          pov: { k: 14 },
          loot: 'zasoby',
          n: 5,
          skl: [['voda', 12]],
          xp: 140
        }),
        V('Vzít lup a jet', 'crate', 100, { t: 'Písek byl místy čerstvě urovnaný.', hl: 1, loot: 'zasoby', n: 7, xp: 80 })
      ],
      dar: ['studna', 'Vahadlo od Čisté studny. Voda z ní chutná po jihu.', { i: ['voda', 5, 2] }]
    }
  ),
  // ——— Ukrajina ———
  H(
    'ukraj0',
    'prosba',
    'zitomir',
    [-28, 25],
    'Včelín Stepana Hluchého',
    'Včelín v sadu',
    'vcely',
    0,
    'Včely přežily. Já už asi ne.',
    ['med', '@vcely:včely'],
    'Sad, úly a jedno slabé světlo.',
    {
      chce: [['bylinky', 2]],
      kdo: ['Stepan Hluchý', 3, 'm'],
      s: '„Mně stačí něco na kašel. Hlavně ať je neruší.“',
      o: [
        V(
          'Uvařit mu bylinky',
          'tea',
          100,
          { t: 'Ještě chvíli kašlal. Pak si řekl o med.', hl: 1, skl: [['med', 5]], xp: 80, pov: { m: 6 } },
          undefined,
          { dar: 1, da: [['bylinky', 2]] }
        ),
        V('Dát mu penicilin', 'pills', 100, { t: 'Za dva dny tancoval mezi úly.', hl: 1, skl: [['med', 8]], xp: 120, pov: { m: 10 } }, undefined, {
          da: [['penicilin', 1]]
        }),
        V(
          'Jen u něj zůstat',
          'people',
          55,
          { t: 'Vyprávěl úlům, kdo jsi. {Kdy} mu bylo líp.', hl: 1, skl: [['med', 4]], h: 9, xp: 90 },
          { t: 'Usnul {k}. Úly bzučely ještě dlouho.', hl: 1, skl: [['med', 4]], h: 9, nal: -0.4, xp: 60 },
          { a: ['vyd', 4] }
        ),
        dal('Včely tě doprovodily k plotu.')
      ],
      dar: ['vcelin', 'Úl od Stepana. Ví o tobě všechno.', { i: ['med', 1, 4] }]
    }
  ),
  H(
    'ukraj1',
    'nahravka',
    'cernigov',
    [-34, -18],
    'Lunapark Pátek',
    'Lunapark',
    'houpacka',
    3,
    'Zítra otevíráme. Vezměte celou rodinu.',
    ['cokolada', '@houpacka:kolotoč'],
    'Kolo stojí. Zdálky vypadá, že čeká.',
    {
      s: 'Pokladna svítí. V okénku leží lístek. Na tvoje jméno.',
      lek: 'zhasne',
      o: [
        V('Svézt se', 'vrtak', 100, {
          t: 'Nahoře jsi viděl všechna světla, co ještě svítí. Je jich víc, než sis myslel.',
          hl: 1,
          poh: 'jih',
          nal: 0.8,
          loot: 'kiosek',
          n: 5,
          mapa: 3,
          xp: 140
        }),
        V('Vypnout ho', 'mute', 100, { t: 'Kolo se ještě jednou otočilo. Ze zdvořilosti.', hl: 1, loot: 'kiosek', n: 7, skl: [['kabel', 8]], xp: 90 })
      ],
      dar: ['houpacka', 'Houpačka z Pátku. V bezvětří se houpe jen jedna.']
    }
  ),
  H(
    'ukraj2',
    'pisnicka',
    'lvov',
    [34, 28],
    'Kavárna Pod zemí',
    'Kavárna ve sklepě',
    'cup',
    1,
    'Housle a lžičky o porcelán.',
    ['kava', '@people:houslistka'],
    'Po schodech dolů voní káva a vosk.',
    {
      hra: 'housle',
      kdo: ['Houslistka Mila', 1, 'z'],
      s: '„Hraju, dokud je káva. Káva je, dokud hraju.“',
      o: [
        V('Přinést zrnka', 'cup', 100, { t: 'Slíbila ti koncert. Přijela s kufrem.', hl: 1, crew: true, nal: 0.6, xp: 120 }, undefined, {
          da: [['kava', 1]]
        }),
        V('Poslouchat do zavíračky', 'ear', 100, {
          t: 'Nezavírá se. Poznal jsi to až {kdy}.',
          hl: 1,
          poh: 'pobalti',
          h: 7,
          nrg: 40,
          give: 'kava',
          uc: ['hudba', 3],
          xp: 90
        })
      ],
      dar: ['piano', 'Klavír z kavárny. Ladí ho nejspíš myši.']
    }
  ),
  H(
    'ukraj3',
    'cisla',
    'dnepropetrovsk',
    [37, -31],
    'Hala Hvězdná',
    'Raketová hala',
    'stupen',
    5,
    'Hala tři. Kontrola těsnosti. Čísla.',
    ['hlinik', 'cip'],
    'Vrata vysoká jako kostel. A stejně tichá.',
    {
      s: 'Raketa je hotová. Na žebříku visí teplá mikina.',
      o: [
        V('Rozebrat ji', 'wrench', 100, {
          t: 'Šrouby povolovaly nerady.',
          hl: 1,
          skl: [
            ['hlinik', 24],
            ['titan', 6]
          ],
          give: 'cip',
          h: 4,
          xp: 150
        }),
        V('Podepsat se na plášť', 'papir', 100, {
          t: 'Podpisů je tam čtyři sta. Jeden schne.',
          hl: 1,
          plan: '?',
          skl: [['hlinik', 14]],
          give: 'cip',
          xp: 180
        })
      ],
      dar: ['stupen_rakety', 'Stupeň z Hvězdné. Tvůj podpis drží.']
    }
  ),
  H(
    'ukraj4',
    'souper',
    'cherson',
    [-39, 26],
    'Kolona v blátě',
    'Zapadlé náklaďáky',
    'truck',
    2,
    'Kolona uvízla v blátě. Řidiči utekli.',
    ['@truck:náklaďák', 'pneu'],
    'Šest korb po nápravy v černozemi.',
    {
      rival: 'Lidé od Dněpru',
      zli: [['maroder', 3]],
      s: 'Motor prvního je teplý. Vysílačka volá řidiče jménem.',
      o: [
        V(
          'Vytáhnout nejlepší',
          'truck',
          58,
          { t: 'Bláto ho pustilo s mlasknutím.', hl: 1, auto: 'zil', xp: 160, h: 4, nrg: -30 },
          { t: 'Zapadl o náklaďák hloub. Náklad jsi zachránil.', hl: 1, loot: 'naklad', n: 7, xp: 90, h: 4 },
          { ma: ['lano'], a: ['sil', 5] }
        ),
        V('Vyložit korby', 'crate', 100, { t: 'Matrace, pneumatiky a tři sta lžiček.', hl: 1, loot: 'naklad', n: 7, skl: [['pneu', 6]], xp: 90 })
      ],
      dar: ['kontejnery', 'Korba z kolony. Žije v ní teta s kočkami.', { luzka: 1 }]
    }
  ),
  H(
    'ukraj5',
    'past',
    'uzhorod',
    [38, -4],
    'Klášter Azyl',
    'Klášter v horách',
    'soud',
    4,
    'Azyl pro každého. Zbraně nechte venku.',
    ['@bed:střecha', 'chleb', 'vino', 'med'],
    'Před branou leží hromada pušek.',
    {
      zli: [
        ['poutnik', 3],
        ['snajpr', 1]
      ],
      s: 'Praví mniši sedí ve sklepě. Živí.',
      o: [
        V('Pustit je', 'door', 100, {
          t: 'Nejdřív se pomodlili za ty, co leží na dvoře.',
          hl: 1,
          pov: { 'f:verici': 18, k: 8 },
          loot: 'zbrane',
          n: 4,
          give: 'ikona',
          xp: 150
        }),
        V('Vybrat si z hromady', 'gun', 100, { t: 'Některé měly na pažbě vyryté jméno.', hl: 1, jm: 'posledni', loot: 'zbrane', n: 6, xp: 100 })
      ],
      dar: ['altan', 'Kaplička z Azylu. Zbraně se tu odkládají dobrovolně.']
    }
  ),
  // ——— Pobaltí a Bělorusko ———
  H(
    'pobalti0',
    'nabidka',
    'daugavpils',
    [25, -22],
    'Chata Osm antén',
    'Rádiová chata',
    'antena',
    0,
    'Stavím rádia. Chybí mi elektronky.',
    ['radio', '@radio:delší dosah'],
    'Mezi borovicemi víc drátů než větví.',
    {
      chce: [['elektronka', 2]],
      kdo: ['Radista Imants', 2, 'm'],
      s: '„Slyším celý Svaz. Jen mi to nemá kdo věřit.“',
      o: [
        V(
          'Dát mu elektronky',
          'bulb',
          100,
          { t: 'Zapojil je a ztišil hlas. „Teď uslyšíš i ty.“', hl: 1, give: 'radio', dosah: 180, xp: 90 },
          undefined,
          { da: [['elektronka', 2]] }
        ),
        V(
          'Držet mu anténu v bouřce',
          'bolt',
          60,
          { t: 'Vlasy ti stály ještě u oběda. Slyšet je ale všechno.', hl: 1, give: 'radio', dosah: 180, hp: -10, xp: 110 },
          { t: 'Blesk si vybral tebe. Imants si udělal poznámku.', hl: 1, hp: -30, give: 'radio', xp: 50 },
          { a: ['vyd', 4] }
        ),
        dal('Dráty nad tebou bzučely až na hranu lesa.')
      ],
      dar: ['antenky', 'Stožár od Imantse. Díky němu slyšíš o kus dál.', { dosah: 80 }]
    }
  ),
  H(
    'pobalti1',
    'nahravka',
    'klajpeda',
    [-14, 24],
    'Ves pod dunou',
    'Zasypaná ves',
    'pousta',
    2,
    'Písek bere dům po domě. Zbývá náš.',
    ['ikona', '@poklad:rodinná truhla'],
    'Komíny čouhají z písku. Z jednoho se kouří.',
    {
      s: 'Dům je plný písku po okna. Rádio stojí na skříni.',
      lek: 'stop',
      o: [
        V('Vykopat, co půjde', 'lopata', 100, {
          t: 'Truhla, porcelán a ikona, které po tváři stéká písek.',
          hl: 1,
          jm: 'placici',
          loot: 'truhla',
          n: 4,
          h: 4,
          nrg: -25,
          xp: 110
        }),
        V('Zhasnout za nimi', 'moon', 100, {
          t: 'Duna se přes práh převalila, sotva jsi vyšel. Ikonu ti dali do ruky.',
          hl: 1,
          jm: 'placici',
          xp: 100,
          nal: 0.2
        })
      ],
      dar: ['altan', 'Veranda z domu pod dunou. Písek v ní občas přibude.']
    }
  ),
  H(
    'pobalti2',
    'pisnicka',
    'riga',
    [50, -6],
    'Varhany v Mlze',
    'Kostel se světlem',
    'music',
    1,
    'Varhany. Někdo zkouší jedno místo znovu.',
    ['kniha', '@people:varhanice'],
    'Červené cihly, mlha a okna do modra.',
    {
      hra: 'varhany',
      kdo: ['Varhanice Līga', 1, 'z'],
      s: '„Ten takt mi nejde od té noci. Pomůžeš mi šlapat měchy?“',
      o: [
        V('Šlapat měchy', 'vitr', 100, {
          t: 'Zahrála to celé. Pak se rozplakala a sbalila noty.',
          hl: 1,
          crew: true,
          nal: 0.6,
          h: 3,
          nrg: -20,
          xp: 130
        }),
        V('Jen zavřít dveře', 'door', 100, {
          t: 'Hrála dál. Na schodech ležela kniha s tvým jménem.',
          hl: 1,
          poh: 'stred',
          give: 'kniha',
          plan: '?',
          xp: 80
        })
      ],
      dar: ['lavicka', 'Lavice z kostela v Mlze. Kdo sedí, ten slyší.']
    }
  ),
  H(
    'pobalti3',
    'cisla',
    'paldiski',
    [16, 12],
    'Bazén Delfín',
    'Cvičná ponorka',
    'vodnik',
    4,
    'Posádka na místa. Číslo hloubky.',
    ['oblek', 'aku'],
    'Ponorka, která nikdy neviděla moře.',
    {
      s: 'Hala, bazén a v něm ponorka. Hloubkoměr klesá.',
      o: [
        V(
          'Otevřít poklop',
          'zamek2',
          56,
          { t: 'Šest kadetů. Mysleli si, že je to zkouška.', hl: 1, crew: 6, give: 'oblek', skl: [['aku', 2]], xp: 180 },
          { t: 'Zevnitř někdo zavřel. Slušně, ale pevně.', hl: 1, give: 'oblek', skl: [['aku', 2]], xp: 110 },
          { m: 'talk' }
        ),
        V('Vypustit bazén', 'water', 100, {
          t: 'Na dně ležely mince. Přání na celý ročník.',
          hl: 1,
          give: 'oblek',
          skl: [
            ['aku', 3],
            ['cu', 14]
          ],
          xp: 130
        })
      ],
      dar: ['periskop_dvur', 'Periskop z Delfína. Je v něm vidět moře. Vždycky.']
    }
  ),
  H(
    'pobalti4',
    'past',
    'pinsk',
    [38, 22],
    'Světýlka na Jasoldě',
    'Bažina',
    'svicka',
    3,
    'Cesta bažinou je bezpečná. Držte se světel.',
    ['@map:zkratka', 'med', 'cigarety'],
    'Lucerny v řadě. Poslední je moc nízko.',
    {
      zli: [['partyzan', 3]],
      s: 'Pod poslední lucernou je mělčina plná batohů.',
      o: [
        V('Přestavět lucerny', 'bulb', 100, {
          t: 'Teď vedou na suché. Už po nich přešla rodina s kravou.',
          hl: 1,
          pov: { k: 14 },
          loot: 'zasoby',
          n: 4,
          h: 3,
          xp: 150
        }),
        V('Vylovit batohy', 'crate', 100, { t: 'Rašelina uchová všechno. I dopisy.', hl: 1, loot: 'potopeno', n: 8, xp: 90 })
      ],
      dar: ['lucerna', 'Lucerna z Jasoldy. Teď ukazuje, kde je sucho.']
    }
  ),
  H(
    'pobalti5',
    'cesta',
    'kisinev',
    [0, 0],
    'Svatební autobus',
    'Autobus se stuhami',
    'heart2',
    1,
    'Svatební autobus. Hledáme svědka.',
    ['vino'],
    'Harmonika, troubení a nevěsta na střeše.',
    {
      trasa: ['kisinev', 'tiraspol', 'odesa', 'nikolajev', 'cherson', 'simferopol'],
      den: 1,
      kdo: ['Ženich Vasja', 0, 'm'],
      s: '„Svědek nám usnul v Bendera. Umíš se podepsat?“',
      o: [
        V('Podepsat se', 'papir', 100, {
          t: 'Hořké! Hořké! Víc si nepamatuješ.',
          hl: 1,
          poh: 'ukraj',
          nal: 0.9,
          skl: [['vino', 6]],
          h: 8,
          hp: -6,
          xp: 100
        }),
        V(
          'Podepsat a dát dar',
          'gift',
          100,
          { t: 'Nevěsta ti dala stuhu. „Přijedeme na křtiny.“ Přijeli.', hl: 1, nal: 0.9, crew: true, skl: [['vino', 4]], h: 8, xp: 140 },
          undefined,
          { dar: 1, da: [['mydlo', 1]] }
        ),
        dal('Autobus zatroubil Mendelssohna.')
      ],
      dar: ['autobus', 'Svatební autobus. Stuhy nikdo nesundal.', { luzka: 2 }]
    }
  ),
  // ——— Kavkaz ———
  H(
    'kavkaz0',
    'nabidka',
    'kutaisi',
    [24, -25],
    'Věž Tamada',
    'Kamenná věž',
    'hrad',
    0,
    'Víno je. Není s kým pít.',
    ['vino', 'nuz'],
    'Dlouhý stůl a prostřeno pro třicet.',
    {
      kdo: ['Tamada Guram', 3, 'm'],
      s: '„Kdo přinese zákusku, ten sedí. Kdo sedí, ten je bratr.“',
      o: [
        V(
          'Přinést zákusku',
          'food',
          100,
          { t: 'Připíjelo se na matky, na hory a na ty, co nedošli.', hl: 1, skl: [['vino', 8]], give: 'nuz', nal: 0.6, h: 5, xp: 90 },
          undefined,
          { jid: 1 }
        ),
        V(
          'Pít nalačno',
          'cup',
          48,
          { t: 'Vstal jsi od stolu poslední. Zapsali to do kamene.', hl: 1, skl: [['vino', 8]], give: 'nuz', pov: { k: 12 }, h: 6, xp: 130 },
          { t: 'Probudil ses pod stolem. Přikryt{ý} a s polštářem.', hl: 1, skl: [['vino', 5]], hp: -12, h: 10, xp: 60 },
          { a: ['vyd', 6] }
        ),
        dal('„Příště přijď hladov{ý}!“ neslo se údolím.')
      ],
      dar: ['stul_hostina', 'Půlka Guramova stolu. Druhá prý čeká na tebe.', { i: ['okurky', 1, 3] }]
    }
  ),
  H(
    'kavkaz1',
    'nahravka',
    'suchumi',
    [32, -23],
    'Školka Institutu',
    'Zarostlé klece',
    'trap',
    3,
    'Nepouštějte je ven. Nepouštějte je ven.',
    ['morfium'],
    'Palmy, klece a všechna dvířka dokořán.',
    {
      s: 'Na podlaze mokré stopy. Malé. Drží se za ruce.',
      lek: 'stin',
      o: [
        V(
          'Nechat jim čokoládu',
          'gift',
          100,
          {
            t: 'Za chvíli byl obal úhledně složený. Vedle tvoje rukavice. A ještě jedny.',
            hl: 1,
            jm: 'kapsar',
            loot: 'laborator',
            n: 6,
            plan: '?',
            xp: 150
          },
          undefined,
          { dar: 1, da: [['cokolada', 1]] }
        ),
        V(
          'Prohledat a zmizet',
          'search',
          62,
          { t: 'Koruny šuměly. Ani lístek přitom nefouklo.', hl: 1, loot: 'laborator', n: 6, xp: 110 },
          { t: 'Něco ti sebralo čepici. A pak se to smálo.', hl: 1, loot: 'laborator', n: 4, lose: 2, xp: 90 },
          { m: 'quiet' }
        )
      ],
      dar: ['klec', 'Klec z Institutu. Dvířka jsou otevřená. Tak to má být.']
    }
  ),
  H(
    'kavkaz2',
    'souper',
    'baku',
    [24, 20],
    'Plošina Pět',
    'Vrtné věže na moři',
    'ropa',
    4,
    'Plošina je prázdná. Ropa teče dál.',
    ['ropa', 'kanystr'],
    'Ulice z prken a pod nimi černé moře.',
    {
      rival: 'Rybáři z Absheronu',
      zli: [['prevoznik', 4]],
      s: 'Pumpy jedou. V jídelně hraje rádio a čaj je hotový.',
      o: [
        V('Převzít směnu', 'ropa', 100, {
          t: 'Zapsal ses do knihy. Předtím tam byl rok nikdo.',
          hl: 1,
          skl: [
            ['ropa', 30],
            ['kanystr', 8]
          ],
          h: 6,
          xp: 140
        }),
        V(
          'Zavřít ventily',
          'zavora',
          60,
          { t: 'Moře se po týdnu zase zelenalo.', hl: 1, skl: [['ropa', 14]], pov: { k: 14 }, xp: 160 },
          { t: 'Ventil zůstal v ruce. Teče to víc.', hl: 1, skl: [['ropa', 20]], pov: { k: -4 }, xp: 80 },
          { dov: ['mec', 26] }
        )
      ],
      dar: ['pumpa', 'Kozlík z Plošiny Pět. Kývá, že jo.', { i: ['ropa', 5, 3] }]
    }
  ),
  H(
    'kavkaz3',
    'pisnicka',
    'stepanakert',
    [-36, -24],
    'Pastýř na Průsmyku',
    'Ovčín pod mraky',
    'hory',
    2,
    'Duduk. Hraje, jako by někdo odcházel.',
    ['papacha', '@music:poslední píseň hor'],
    'Zvonky v mlze a cesta, po které nikdo nechodí.',
    {
      hra: 'duduk',
      kdo: ['Pastýř Hrant', 3, 'm'],
      s: '„Stádo jsem rozdal. Zvonky jsem si nechal.“',
      o: [
        V(
          'Pomoct mu dolů',
          'steps',
          58,
          { t: 'Šel pomalu a hrál. Za vámi šly ovce.', hl: 1, crew: true, jm: 'hrda', h: 5, xp: 130 },
          { t: '„Dole je hluk.“ Dal ti čepici, ať ti nefouká do snů.', hl: 1, jm: 'hrda', xp: 90 },
          { m: 'talk' }
        ),
        V('Přespat u ohně', 'fire', 100, {
          t: 'Zdálo se ti o všech najednou. A bylo to dobré.',
          hl: 1,
          poh: 'asie',
          h: 9,
          nrg: 60,
          nal: 0.4,
          give: 'papacha',
          xp: 90
        })
      ],
      dar: ['zidka_kamen', 'Zídka z Průsmyku. Zvonky v ní cinkají samy.']
    }
  ),
  H(
    'kavkaz4',
    'past',
    'batumi',
    [20, 2],
    'Zátoka Poslední loď',
    'Pašerácká zátoka',
    'lod',
    4,
    'Loď za hranice. Dnes v noci.',
    ['@lod:cesta ven', 'dolary', 'kava', 'zlato'],
    'Na molu kufry. Loď žádná.',
    {
      zli: [
        ['horal', 3],
        ['paserak', 1]
      ],
      s: 'V jeskyni padesát pasů a jeden kompas.',
      o: [
        V('Vrátit pasy lidem', 'papir', 100, {
          t: 'Trvalo to. Tři z nich otevřely dveře samy fotky.',
          hl: 1,
          poh: 'jih',
          pov: { k: 16 },
          loot: 'uspory',
          n: 4,
          h: 6,
          xp: 160
        }),
        V('Vzít jejich pokladnu', 'coin', 100, { t: 'Cena jízdenky: všechno, co máš.', hl: 1, rub: 420, loot: 'uspory', n: 6, xp: 90 })
      ],
      dar: ['molo', 'Kus mola ze Zátoky. Čeká se na něm dobře.']
    }
  ),
  H(
    'kavkaz5',
    'prosba',
    'tbilisi',
    [31, 29],
    'Lanovka Orlí',
    'Zaseklá lanovka',
    'hory',
    2,
    'Visíme v lanovce. Už třetí den.',
    ['@people:přátelé na celý život', 'vino'],
    'Kabina nad propastí a v ní svíčka.',
    {
      chce: [['kabel', 3]],
      kdo: ['Dispečerka Nino', 1, 'z'],
      s: '„Je jich tam pět. Včera ještě zpívali.“',
      o: [
        V(
          'Opravit pohon',
          'bolt',
          100,
          { t: 'Kolo se protočilo a údolím se neslo hurá.', hl: 1, crew: true, skl: [['vino', 6]], pov: { k: 12 }, xp: 140 },
          undefined,
          { da: [['kabel', 3]] }
        ),
        V(
          'Lézt pro ně po laně',
          'rope',
          45,
          { t: 'Pětkrát tam a pětkrát zpátky. Dolů ses nepodíval.', hl: 1, crew: true, pov: { k: 18 }, nrg: -50, xp: 220 },
          { t: 'V půlce ti došly ruce. Vytáhli tě oni.', hl: 1, hp: -25, nrg: -50, pov: { k: 6 }, xp: 90 },
          { a: ['mrs', 6], ma: ['lano'] }
        ),
        dal('Svíčka v kabině zhasla. Šetří si ji.')
      ],
      dar: ['kiosek', 'Kabina Orlí. Nino z ní prodává čaj.', { i: ['caj', 2, 3] }]
    }
  ),
  // ——— Kazachstán ———
  H(
    'kazach0',
    'prosba',
    'karaganda',
    [26, 28],
    'Bílá jurta',
    'Jurty ve stepi',
    'jurta',
    0,
    'Stádo se rozuteklo. Vlci jsou blízko.',
    ['kumys', '@velbloud:velbloud'],
    'Step, tři jurty a prázdná ohrada.',
    {
      zli: [['vlk', 3]],
      kdo: ['Aže Sauleš', 3, 'z'],
      s: '„Zvířata se vrátí za hlasem. Můj už nedoletí.“',
      o: [
        V(
          'Volat s ní',
          'tlampac',
          70,
          {
            t: 'První přišel velbloud. Ostatní za ním, uraženě.',
            hl: 1,
            skl: [
              ['kumys', 5],
              ['kuze', 6]
            ],
            xp: 80
          },
          { t: 'Přišla polovina. Druhou vedl vlk.', hl: 1, skl: [['kumys', 3]], xp: 60, boj: ['vlk', 2] },
          { a: ['vyr', 4] }
        ),
        V(
          'Vystřelit do tmy',
          'gun',
          100,
          {
            t: 'Vlci se rozběhli. Bohužel i kozy. Ale do ohrady.',
            hl: 1,
            skl: [
              ['kumys', 5],
              ['kuze', 6]
            ],
            xp: 80
          },
          undefined,
          { strel: 2 }
        ),
        dal('Prázdná ohrada vrzala ve větru.')
      ],
      dar: ['velbloud', 'Velbloud od Bílé jurty. Nic nedělá a všichni ho mají rádi.', { i: ['latka', 1, 4] }]
    }
  ),
  H(
    'kazach1',
    'nahravka',
    'bajkonur',
    [47, -34],
    'Kapsle Orel',
    'Kapsle ve stepi',
    'raketa',
    4,
    'Tady Orel. Země, ozvěte se.',
    ['oblek', 'cip'],
    'Padák ještě dýchá. Poklop je otevřený zevnitř.',
    {
      s: 'Sedadlo teplé, stopy vedou do stepi a po dvaceti krocích končí.',
      lek: 'odpoved',
      o: [
        V('Odpovědět do mikrofonu', 'radio', 100, {
          t: '„Slyším vás, Orle.“ Dlouhé ticho. „Děkuju, Země.“',
          hl: 1,
          poh: 'moskva',
          plan: '?',
          give: 'cip',
          nal: 0.5,
          xp: 180
        }),
        V('Vzít skafandr', 'maska2', 100, {
          t: 'V kapse byla fotka tvého domu. Shora.',
          hl: 1,
          jm: 'jurij',
          give: 'oblek',
          loot: 'pocitac',
          n: 4,
          xp: 120
        })
      ],
      dar: ['pomnik_raketa', 'Pomník Orla. Ví se o něm jen to, že děkoval.']
    }
  ),
  H(
    'kazach2',
    'souper',
    'aralsk',
    [-30, 36],
    'Loď Karakum',
    'Loď v poušti',
    'lod',
    3,
    'Loď stojí v písku. Podpalubí je zamčené.',
    ['ryba', '@lod:lodní náklad'],
    'Nejbližší voda je sto kilometrů daleko.',
    {
      rival: 'Písečná karavana',
      zli: [['basmac', 3]],
      s: 'V podpalubí je po kolena vody. Slané. S rybami.',
      o: [
        V('Vynést náklad', 'crate', 100, { t: 'Bedny z přístavu, který už není na mapě.', hl: 1, loot: 'naklad', n: 7, skl: [['ryba', 6]], xp: 120 }),
        V('Zatroubit na sirénu', 'sirena', 100, { t: 'Ze stepi odpověděla druhá loď. A třetí.', hl: 1, loot: 'naklad', n: 5, mapa: 3, xp: 150 })
      ],
      dar: ['vrak_lode', 'Záď Karakumu. Při západu je v ní slyšet příboj.']
    }
  ),
  H(
    'kazach3',
    'cisla',
    'semipalatinsk',
    [-46, 31],
    'Městečko Zkouška',
    'Cvičné město',
    'strach',
    5,
    'Obyvatelům: zůstaňte v oknech.',
    ['uran', 'dozimetr'],
    'Domy bez zadních stěn a u stolu rodina.',
    {
      s: 'Figuríny sedí u večeře. Jedna židle je volná. Předtím nebyla.',
      o: [
        V('Posadit se', 'people', 100, {
          t: 'Nikdo nic neřekl. Bylo to skoro jako doma.',
          hl: 1,
          loot: 'laborator',
          n: 6,
          rad: 12,
          plan: '?',
          xp: 170
        }),
        V(
          'Spočítat figuríny',
          'search',
          58,
          { t: 'Čtyřicet jedna. A jedna, co se směje.', hl: 1, crew: true, loot: 'laborator', n: 4, rad: 10, xp: 190 },
          { t: 'Pokaždé ti vyšlo jiné číslo. Vždycky o jednu víc.', hl: 1, loot: 'laborator', n: 6, rad: 14, calm: -6, xp: 130 },
          { a: ['roz', 5] }
        )
      ],
      dar: ['figurina', 'Figurína ze Zkoušky. V okně, kde má výhled.']
    }
  ),
  H(
    'kazach4',
    'nabidka',
    'alma-ata',
    [33, 26],
    'Sad Aport',
    'Jabloně pod horami',
    'jablko',
    1,
    'Jablka hnijí. Vezmi si, kolik uneseš.',
    ['kompot', '@plant:jabloně'],
    'Jablka velká jako dětská hlava.',
    {
      chce: [['sklo', 4]],
      kdo: ['Sadař Muchtar', 3, 'm'],
      s: '„Zavařil bych je. Kdyby bylo do čeho.“',
      o: [
        V('Přivézt sklenice', 'gift', 100, { t: 'Za chvíli stála na dvoře zeď z kompotu.', hl: 1, skl: [['kompot', 14]], xp: 90 }, undefined, {
          da: [['sklo', 4]]
        }),
        V('Trhat s ním', 'jablko', 100, { t: 'Boty plné rosy a kapsy plné zítřka.', hl: 1, skl: [['kompot', 7]], h: 6, nrg: -25, nal: 0.4, xp: 80 }),
        V(
          'Vyprosit si roub',
          'plant',
          55,
          { t: '„Zasaď ho tam, kde chceš zestárnout.“', hl: 1, skl: [['kompot', 5]], pov: { k: 6 }, xp: 110 },
          { t: '„Roub? Vnučku bych ti dal spíš.“', hl: 1, skl: [['kompot', 5]], xp: 60 },
          { m: 'talk' }
        )
      ],
      dar: ['jablon', 'Jabloň Aport. Kvete, i když se nehodí.', { i: ['kompot', 1, 4] }]
    }
  ),
  H(
    'kazach5',
    'past',
    'emba',
    [39, -21],
    'Pošta Konečná',
    'Pošta ve stepi',
    'dopis',
    3,
    'Pošta. Máte tu balík. Na jméno.',
    ['@gift:balík', 'talony', 'cigarety'],
    'Pošta, vlajka a kolem dokola nic.',
    {
      zli: [
        ['jezdec', 3],
        ['rvac', 1]
      ],
      s: 'Balík tu opravdu je. Adresa sedí.',
      o: [
        V('Rozbalit ho', 'gift', 100, {
          t: 'Vlněné ponožky. Stejné, jaké pletla ona.',
          hl: 1,
          poh: 'povolzi',
          warm: 40,
          nal: 0.8,
          loot: 'uspory',
          n: 4,
          xp: 130
        }),
        V('Roznést ostatní balíky', 'dopis', 100, {
          t: 'Den a noc po stepi. V každé jurtě čaj. Brašna zůstala tobě.',
          hl: 1,
          poh: 'ural',
          jm: 'bezedny',
          pov: { k: 18 },
          h: 20,
          loot: 'uspory',
          n: 5,
          xp: 180
        })
      ],
      dar: ['schranka', 'Schránka z Konečné. Občas v ní něco je.', { i: ['neco', 1, 4] }]
    }
  ),
  // ——— Střední Asie ———
  H(
    'asie0',
    'prosba',
    'samarkand',
    [-27, 23],
    'Karavanseráj Sedm vrat',
    'Dvůr karavan',
    'studna',
    0,
    'Studna vyschla. Karavana čeká tři dny.',
    ['caj', 'bavlna'],
    'Velbloudi leží, lidé taky. Nikdo se nehádá.',
    {
      chce: [
        ['lano', 1],
        ['trubka', 2]
      ],
      kdo: ['Karavanbaši Rustam', 2, 'm'],
      s: '„Voda je tam. Jen o deset loktů hloub, než máme provaz.“',
      o: [
        V(
          'Prodloužit čerpadlo',
          'water',
          100,
          {
            t: 'První vědro dostal velbloud. Tak se to dělá.',
            hl: 1,
            skl: [
              ['caj', 6],
              ['bavlna', 8]
            ],
            xp: 90,
            pov: { m: 10 }
          },
          undefined,
          {
            da: [
              ['lano', 1],
              ['trubka', 2]
            ]
          }
        ),
        V(
          'Slézt dolů a kopat',
          'lopata',
          55,
          {
            t: 'Nahoře zpívali, aby ses nebál. Pak zpívali jinak.',
            hl: 1,
            skl: [
              ['caj', 6],
              ['bavlna', 8]
            ],
            nrg: -40,
            h: 5,
            xp: 120,
            pov: { m: 12 }
          },
          { t: 'Stěna povolila. Vytáhli tě. Studnu ne.', hl: 2, hp: -24, nrg: -30, h: 5, xp: 30 },
          { a: ['vyd', 5] }
        ),
        dal('Velbloud se na tebe podíval jako na dlužníka.')
      ],
      dar: ['kasna', 'Kašna ze Sedmi vrat. Voda v ní šeptá jinou řečí.', { i: ['voda', 5, 2] }]
    }
  ),
  H(
    'asie1',
    'nahravka',
    'darvaza',
    [18, -14],
    'Brána',
    'Hořící kráter',
    'ohen',
    3,
    'Hoří to dál. Nehaste to.',
    ['plyn', 'sira'],
    'Díra v poušti a v ní den.',
    {
      s: 'Magnetofon leží na kraji. Pásek je opálený a stejně hraje.',
      lek: 'stin',
      o: [
        V('Hodit pásek do ohně', 'fire', 100, {
          t: 'Plamen zmodral. Hlas z něj promluvil naposled. Děkoval.',
          hl: 1,
          loot: 'laborator',
          n: 5,
          uc: ['odvaha', 3],
          xp: 140
        }),
        V('Nechat ho hrát', 'music', 100, { t: 'Někdo to tu hlídat musí.', hl: 1, loot: 'laborator', n: 6, xp: 110, warm: 60 })
      ],
      dar: ['ohniste', 'Oheň z Brány. Nepřikládá se do něj a nezhasne.']
    }
  ),
  H(
    'asie2',
    'pisnicka',
    'buchara',
    [31, -29],
    'Zahrada za zdí',
    'Zahrada u minaretu',
    'hrozny',
    1,
    'Dutar a voda. Někdo se tiše směje.',
    ['@music:píseň zahrady'],
    'Hliněná zeď, za ní zeleno.',
    {
      hra: 'dutar',
      kdo: ['Slepá Zuhra', 3, 'z'],
      s: '„Kdo sem trefí, ten poslouchal. Sedni, stín je zadarmo.“',
      o: [
        V('Vyprávět jí, co je venku', 'talk', 100, {
          t: 'Naladila to na strunu a zahrála ti to zpátky. Bylo to snesitelnější.',
          hl: 1,
          poh: 'stred',
          nal: 0.7,
          uc: ['hudba', 4],
          xp: 130,
          h: 4
        }),
        V(
          'Prosit o písničku pro svůj dům',
          'music',
          60,
          { t: 'Poslala s tebou vnuka i dutar.', hl: 1, crew: true, xp: 140 },
          { t: '„Písničku ti dám. Vnuka až příště.“', hl: 1, uc: ['hudba', 4], xp: 90 },
          { m: 'talk' }
        )
      ],
      dar: ['koberce', 'Koberec od Zuhry. Vzor vede ke dveřím.']
    }
  ),
  H(
    'asie3',
    'past',
    'termez',
    [-14, -18],
    'Karavana Měsíc',
    'Stany v dunách',
    'moon',
    4,
    'Čaj a hedvábí. Přijďte až za tmy.',
    ['caj', 'zlato', 'hodinky', 'vino'],
    'Dvanáct stanů a ani jeden velbloud.',
    {
      zli: [['basmac', 4]],
      s: 'Pod kobercem ve velkém stanu je poklop. Klepe se na něj zespodu.',
      o: [
        V('Zvednout poklop', 'door', 100, {
          t: 'Skutečná karavana. Dlužili ti čaj do konce života.',
          hl: 1,
          crew: true,
          skl: [['caj', 10]],
          pov: { k: 12 },
          xp: 170
        }),
        V('Vzít zboží a jít', 'crate', 100, {
          t: 'Klepání tě doprovodilo až k silnici.',
          hl: 1,
          skl: [['caj', 14]],
          loot: 'bazar',
          n: 6,
          nal: -0.6,
          xp: 80
        })
      ],
      dar: ['bazar', 'Stan z Měsíce. Opravdová karavana v něm nechává vzorky.', { i: ['neco', 1, 3] }]
    }
  ),
  H(
    'asie4',
    'cisla',
    'murgab',
    [-29, -23],
    'Hvězdárna Střecha',
    'Observatoř v horách',
    'hvezdy',
    5,
    'Souřadnice: nahoru. Opakuji: nahoru.',
    ['cip', 'dalekohled'],
    'Výš už bydlí jen hvězdy.',
    {
      s: 'Dalekohled míří na Zemi. V okuláru je tvoje okno. Svítí.',
      o: [
        V('Podívat se, kdo je doma', 'eye', 100, {
          t: 'Všichni. Někdo ti drží večeři.',
          hl: 1,
          poh: 'moskva',
          nal: 0.9,
          give: 'dalekohled',
          mapa: 6,
          xp: 200
        }),
        V(
          'Otočit ho k nebi',
          'hvezdy',
          60,
          { t: 'Jedna hvězda uhnula. Zapsal sis kam.', hl: 1, plan: '?', give: 'cip', loot: 'pocitac', n: 4, xp: 200 },
          { t: 'Ložisko zamrzlo. Hleděl na tebe dál.', hl: 1, give: 'cip', loot: 'pocitac', n: 5, xp: 130 },
          { dov: ['mec', 24] }
        )
      ],
      dar: ['antena_talir', 'Mísa ze Střechy. Poslouchá nahoru.', { dosah: 120 }]
    }
  ),
  H(
    'asie5',
    'cesta',
    'cardzou',
    [0, 0],
    'Karavana Hedvábí',
    'Karavana',
    'karavana',
    1,
    'Karavana Hedvábí. Zítra u vás.',
    ['caj', 'papacha', 'kniha'],
    'Zvonky je slyšet den předem.',
    {
      trasa: ['taskent', 'samarkand', 'buchara', 'cardzou', 'mary', 'aschabad'],
      den: 2,
      kdo: ['Kupkyně Gulnara', 2, 'z'],
      s: '„Mám všechno kromě toho, co hledáš. To mám u bratra.“',
      o: [
        V(
          'Vyměnit naslepo',
          'dice',
          56,
          { t: '„Dobré oko.“ Sama vypadala překvapeně.', hl: 1, loot: 'bazar', n: 7, jm: '?', xp: 130 },
          { t: 'Koberec. Vlastně hezký.', hl: 1, loot: 'bazar', n: 4, xp: 70 },
          { rub: 90 }
        ),
        V(
          'Obchodovat poctivě',
          'scales',
          100,
          { t: 'Smlouvali jste do hvězd. Oba jste odešli spokojení.', hl: 1, poh: 'kavkaz', loot: 'bazar', n: 6, h: 3, xp: 90 },
          undefined,
          { rub: 120 }
        ),
        dal('Zvonky odešly, čaj zůstal.')
      ],
      dar: ['koberce', 'Vzorník od Gulnary. Každý měsíc přibude barva.']
    }
  )
];
/** Co chybí každému z nich: stojí to na kartě hlasu i u stožáru. */
const DILY_VYS: [string, number][] = [
  ['elektronka', 3],
  ['kabel', 3],
  ['soucastky', 4]
];
/** Vysílače čtrnácti krajů: ozvou se, až když stanice, kterou už znáš, umlkne. */
const T = (kraj: string, u: string, p: [number, number], cs: string, stanice: string, s: string, zli: [string, number][], neb: number): Velky => ({
  id: 'vys_' + kraj,
  d: 'ticho',
  kraj,
  u,
  p,
  cs,
  ru: 'Vysílač kraje',
  ic: 'vysilac',
  neb,
  v: `${stanice} mlčí. Slyšíš jen nosnou.`,
  vez: ['@radio:hlasy z daleka', 'kazeta'],
  chce: DILY_VYS,
  t: 'Stožár je vidět dřív než město. Světlo na něm ne.',
  s,
  zli,
  o: [
    V('Opravit vysílač', 'wrench', 100, { t: 'Červené světlo na špičce. A pod ním znovu hudba.', hl: 1, xp: 180, pov: { k: 14 } }, undefined, {
      da: DILY_VYS
    }),
    dal('Bez dílů to nepůjde. Stožár počká.', 'Vrátit se s díly')
  ],
  dar: ['radar', '']
});
export const VYSILACE: Velky[] = [
  T('sever', 'vologda', [-33, -41], 'Stožár Lednaja', 'Leningrad', 'Lampy ve skříni jsou prasklé mrazem. Jedna ještě žhne.', [['vlk', 3]], 2),
  T('stred', 'vladimir', [38, 24], 'Stožár Šabolka', 'Tula', 'Mikrofon je zapnutý. Celou dobu slyšel tvoje kroky.', [['metrar', 2]], 3),
  T('povolzi', 'uljanovsk', [-31, 29], 'Stožár Vjaz', 'Volgograd', 'Hlasatelka odešla uprostřed věty. Je v deníku.', [['lupic', 2]], 2),
  T('ural', 'kurgan', [-42, -23], 'Stožár Rudyj', 'Sverdlovsk', 'Někdo vytrhal kabely a pečlivě je smotal.', [['ostraha', 2]], 3),
  T('zsibir', 'barnaul', [36, -28], 'Stožár Altaj', 'Novosibirsk', 'Ve studiu hoří lampička „vysíláme“. Kabel k ní nevede.', [['vlk', 4]], 3),
  T('vsibir', 'ulan-ude', [-29, 34], 'Stožár Selenga', 'Krasnojarsk', 'Na střeše sedí sovy. Každá na jedné anténě.', [['lovec', 2]], 3),
  T('jakut', 'aldan', [32, 27], 'Stožár Tundra', 'Jakutsk', 'Technik nechal vzkaz: „Hned jsem zpátky.“ Před lety.', [['omrzlik', 1]], 4),
  T('dalny', 'chabarovsk', [27, -33], 'Stožár Amur', 'Vladivostok', 'Popínavé růže prorostly až do vysílací lampy.', [['lovec', 2]], 3),
  T('jih', 'krasnodar', [-28, 31], 'Stožár Kubáň', 'Rostov', 'V sále čeká sbor židlí a jeden pult s notami.', [['kozak', 2]], 3),
  T('ukraj', 'poltava', [35, 26], 'Stožár Lyra', 'Kyjev', 'Na gramofonu se točí deska. Jehla je v kapse kabátu.', [['maroder', 2]], 3),
  T('pobalti', 'vilnius', [-34, 23], 'Stožár Borovice', 'Minsk', 'Pult je zapnutý a potichu si kontroluje sám sebe.', [['partyzan', 2]], 3),
  T('kavkaz', 'kirovabad', [28, -27], 'Stožár Orlí hnízdo', 'Tbilisi', 'Vítr hraje na stožár. Skoro to zní jako vysílání.', [['horal', 2]], 3),
  T('kazach', 'celinograd', [41, 25], 'Stožár Celina', 'Alma-Ata', 'Step obrostla dveře. Uvnitř voní čerstvý lak.', [['jezdec', 2]], 3),
  T('asie', 'frunze', [-33, 21], 'Stožár Issyk', 'Taškent', 'Ve střižně visí pásky jako prádlo.', [['basmac', 2]], 4)
];
export const VSECHNY: Velky[] = [...VELKE, ...VYSILACE];
export const VEL: Record<string, Velky> = Object.fromEntries(VSECHNY.map(v => [v.id, v]));
/** Hlas Moskvy: slyšet je odkudkoliv od prvního večera. Mění se podle toho, co hráč ve Svazu udělal, a nikdy po něm nic nechce.
 *  {s} = na které straně od ní naposledy přibylo světlo, {n} = kolik jich z věže vidí, {m} = kolik svítí jejích vlastních věží. */
export const MOSKVA = {
  v: {
    zacatek: ['Moskva nespí. Slyšíme tě.', 'Tady Moskva. Svítíme pro tebe.', 'Moskva volá. Místo tu máš.', 'Moskva. Půlnoc. Pořád jsme tady.'],
    pomohl: ['Moskva. Někdo tam venku odpovídá. Díky.', 'Moskva. Je slyšet víc hlasů než dřív.'],
    svetlo: ['Moskva. {s} se něco rozsvítilo.', 'Moskva. {s} zase svítí. Jsi to ty?'],
    svetla: ['Moskva. Z věže jsme napočítali {n}.', 'Moskva. {s} přibylo světlo. Zapisujeme.'],
    mluvil: ['Moskva. Slyšeli jsme tě. Bylo tu úplné ticho.', 'Moskva. Děti si tě tu přehrávají z pásku.'],
    byl: ['Moskva. Nechali jsme ti rozsvíceno.', 'Moskva. Na nádraží se po tobě ptali.'],
    majak: ['Moskva. Svítí {m} ze sedmi.', 'Moskva. Lidé zase chodí spát se světlem.'],
    vez: ['Moskva. Mikrofon je pořád tam, kde byl.', 'Moskva. V Ostankinu po tobě zbyl hrnek.'],
    sedm: ['Moskva. Sedm světel. Vidíš nás?', 'Moskva. Dnes v noci je tu slyšet hudba.']
  },
  t: 'Volá každou noc. Nikdo neví, kdo tam zbyl. Nespěchá to.',
  znas: 'Volá každou noc. Ty už víš, kdo tam zbyl.'
};
export type StupenMoskvy = keyof typeof MOSKVA.v;
/** Co zbude na památku, když to hráč vyřešil jinak: hlas → která volba → co stojí doma. */
/** Klíč je číslo volby; s „n“ na konci platí, jen když se nepovedla. */
export const DAR_PODLE: Record<string, Record<string, Velky['dar']>> = {
  // cisterna zůstala v poli, domů se vrátily jen nádoby
  stred3: { 0: ['samovar_stolek', 'Samovar z Voroněže. Čaj z něj ještě trochu voní benzínem.', { i: ['caj', 2, 3] }] },
  ukraj3: { 0: ['tryska', 'Tryska z Hvězdné. Víc z té rakety nezbylo.'] },
  // roub nedal: strom doma nevyroste, ale kompoty posílá
  kazach4: { '2n': ['krabice', 'Bedna od Muchtara. Prázdnou mu pošli zpátky.', { i: ['kompot', 1, 4] }] }
};
/** Co po hlasu zůstane doma: záleží na tom, jak to hráč vyřešil a jak to dopadlo. */
export const darPodle = (id: string, jak?: [number, 0 | 1]): Velky['dar'] | undefined =>
  (jak && ((jak[1] ? undefined : DAR_PODLE[id]?.[jak[0] + 'n']) || DAR_PODLE[id]?.[jak[0]])) || VEL[id]?.dar;
