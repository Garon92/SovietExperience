// POZOR, PROZRAZUJE: malé hlasy. Drobná volání z obyčejných měst, skládají se za běhu a čtvrtina z nich je jinak, než zní.
import type { Fx, Vol } from './events';
import type { Anim } from '../render/actors';
import type { Druh, Lek } from './hlasy';
import type { Moc } from './hlasy-moc';
/** Předloha malého hlasu. Město, jméno a kraj dodá hra. {jm} = kdo volá, {muž|žena} podle něj, [muž|žena] podle hráče. */
export interface Maly {
  id: string;
  d: Druh;
  ic: string;
  cs: string;
  ru: string;
  /** co je slyšet, nejvýš osm slov */ v: string[];
  t: string;
  s: string;
  chce?: [string, number][];
  vez: string[];
  /** věk toho, kdo volá: 0 mladý až 3 starý; bez něj tam nikdo nestojí */ kdo?: number;
  /** 1 = je to žena, 0 = muž; bez toho kdokoliv */ zena?: 0 | 1;
  o: Vol[];
  /** co kolem něj stojí; první věc je ta, ke které se jde */ kul: string[];
  dar: [string, string];
  zli?: [string, number][];
  lek?: Lek;
  hra?: string;
  /** jen v těchto krajích a ročních obdobích */ kr?: string[];
  obd?: number[];
  /** jen jednou za hru */ jednou?: 1;
  w?: number;
  /** o kolik hůř než ve městě kolem */ neb?: number;
  /** kdo je tam s ním: kolik jich je, co dělají a u které věci mají svá místa. `par` = ten druhý z dvojice */
  spolu?: { n: number; dite?: 1; par?: 1; a?: Anim; u?: string };
  /** vede k něčemu, co hra už má (data/hlasy-moc.ts) */ moc?: Moc;
  /** jak to zní a vypadá po první půlnoci: světlo zhaslo, ale pořád se čeká */ po?: { v: string; t: string; s: string };
  /** věta při příchodu, když záleží na tom, kolik je hodin */ sT?: (/** hodina, 0–23 */ h: number) => string;
  /** čtvrtina hlasů dopadne jinak; kdo dobře poslouchá, ten to z věty pozná */ jinak?: Partial<Omit<Maly, 'id' | 'jinak'>>;
}
const V = (cs: string, ic: string, p: number, ok: Fx, no?: Fx, x: Partial<Vol> = {}): Vol => ({ cs, ic, p, ok, no, ...x });
const dal = (t: string, cs = 'Nechat to být') => V(cs, 'end', 100, { t });
const HODIN =
  'půlnoc,jednu,dvě,tři,čtyři,pět,šest,sedm,osm,devět,deset,jedenáct,dvanáct,jednu,dvě,tři,čtyři,pět,šest,sedm,osm,devět,deset,jedenáct'.split(',');
export const MALE: Maly[] = [
  {
    id: 'vymena',
    d: 'nabidka',
    ic: 'trade',
    cs: 'Výměna pod lampou',
    ru: 'Stolek s krabičkou',
    v: ['Měním cennosti. Za cokoliv k jídlu.', 'Zlaté hodinky za bochník. Za půl bochníku.', 'Mám všechno kromě jídla. Přijďte.'],
    t: 'Čeká pod lampou, dokud má čím svítit.',
    s: '„Krabička je po mámě. Nesmlouvej, prosím tě.“',
    vez: ['zlato', 'hodinky'],
    kdo: 2,
    o: [
      V(
        'Dát jídlo',
        'chleb',
        100,
        { t: 'Jedl{|a} ve stoje. Krabičku ti podal{|a} zavřenou.', hl: 1, loot: 'uspory', n: 4, pov: { m: 4 }, xp: 45 },
        undefined,
        { jid: 3 }
      ),
      V(
        'Dát víc, než chce',
        'gift',
        100,
        { t: 'Krabičku ti stejně strčil{|a} do kapsy. I s fotkou.', hl: 1, loot: 'uspory', n: 5, pov: { m: 10, k: 3 }, nal: 0.3, xp: 75 },
        undefined,
        { jid: 6 }
      ),
      V(
        'Vytrhnout {mu|jí} krabičku',
        'fist',
        72,
        { t: 'Nekřičel{|a}. To bylo horší.', hl: 2, loot: 'uspory', n: 4, pov: { m: -12 } },
        { t: 'Byl{|a} rychlejší, než vypadal{|a}.', hl: 2, hp: -14, pov: { m: -8 } },
        { m: 'melee' }
      ),
      dal('Krabičku schoval{|a} a sedl{|a} si zpátky.')
    ],
    kul: ['stul', 'lucerna', 'kufr'],
    dar: ['lavicka', 'Lavička z výměny. Někdy na ní leží něco k jídlu.'],
    jinak: {
      v: ['Měním prstýnek. Jenom jeden. Za jídlo.', 'Dva prstýnky mám. Jeden už nepotřebuju.'],
      vez: ['zlato'],
      s: '„Vlastně ho měnit nechci. Jen se mi nechtělo jíst {samotnému|samotné}.“',
      o: [
        V(
          'Sníst to {s ním|s ní}',
          'chleb',
          100,
          {
            t: 'Vyprávěl{|a} o {ní|něm} dvě hodiny. Pak ti dal{|a} kabát, co {jí byl velký|mu byl malý}.',
            hl: 1,
            give: 'vatnik',
            nal: 0.6,
            xp: 80,
            h: 2,
            pov: { m: 8 }
          },
          undefined,
          { jid: 2 }
        ),
        V(
          'Přemluvit {ho|ji}',
          'conv',
          55,
          { t: 'Prstýnek ti položil{|a} na dlaň a zavřel{|a} ti ji.', hl: 1, give: 'zlato', xp: 40, pov: { m: -4 } },
          { t: 'Zavrtěl{|a} hlavou a zhasl{|a}.', hl: 2, pov: { m: -3 } },
          { m: 'talk' }
        ),
        dal('Popřál{|a} ti dobrou chuť, ať budeš jíst cokoliv.')
      ]
    }
  },
  {
    id: 'horecka',
    d: 'prosba',
    ic: 'nemoc',
    cs: 'Třetí den horečka',
    ru: 'Stan u ohně',
    v: ['Třetí den horečka. Má někdo prášky?', 'Dýchá rychle. Pospěšte si, prosím.', 'Potřebuju penicilin. Na ničem jiném nezáleží.'],
    t: 'Každá hodina se počítá. Nejvíc jim.',
    s: '„Ze spaní volá tebe. Jak tě mohl znát?“',
    chce: [['penicilin', 1]],
    vez: ['@heart:vděčnost', '@people:pověst'],
    kdo: 1,
    o: [
      V(
        'Dát penicilin',
        'pills',
        100,
        { t: 'Horečka klesla do hodiny. Chtěl vidět, kdo to byl.', hl: 1, pov: { m: 12, k: 4 }, nal: 0.3, loot: 'uspory', n: 2, xp: 85 },
        undefined,
        { da: [['penicilin', 1]] }
      ),
      V(
        'Zábaly a bylinky',
        'plant',
        58,
        { t: '{Celou} jsi měnil mokrá plátna. Pak chtěl jíst.', hl: 1, h: 8, nrg: -30, pov: { m: 12 }, dov: ['lec', 4], xp: 110 },
        { t: 'Nehnuli jste se od něj {do}. Odvezli ho dál. Snad dojeli.', hl: 2, h: 8, nrg: -30, pov: { m: 5 }, xp: 30 },
        { dar: 1, da: [['bylinky', 2]], m: 'heal' }
      ),
      dal('Zatáhl{|a} plachtu, ať dovnitř netáhne.', 'Nic u sebe nemám')
    ],
    kul: ['luzko_plachta', 'ohniste', 'sane_naklad'],
    dar: ['houpacka', 'Houpačka pro kluka, který se vyležel.'],
    jinak: {
      v: ['Nejí. Nehlídá. Ani hlavu nezvedne.', 'Je mi osmdesát a on je nemocný.'],
      s: 'Pod dekou leží pes. „Smějte se. Nikoho jiného nemám.“',
      kdo: 3,
      o: [
        V(
          'Dát penicilin psovi',
          'dog',
          100,
          { t: 'Za hodinu olízl misku. Pak tebe.', hl: 1, pov: { m: 10 }, nal: 0.6, loot: 'uspory', n: 4, xp: 90 },
          undefined,
          { da: [['penicilin', 1]] }
        ),
        V('Zůstat u nich', 'tea', 100, { t: 'Nakonec vstal sám. Potřeboval jenom společnost.', hl: 1, h: 5, pov: { m: 8 }, nal: 0.4, xp: 60 }),
        dal('Pes se na tebe podíval, jako by ti rozuměl.')
      ],
      dar: ['psi_bouda', 'Bouda pro psa, který už zase štěká.']
    }
  },
  {
    id: 'ztraceny',
    d: 'prosba',
    ic: 'mlha',
    cs: 'Hlas v bílém',
    ru: 'Vyhaslé ohniště',
    v: ['Haló? Vidím jenom bílo. Haló?', 'Šel jsem za světlem. Zhaslo.', 'Nevím, kde jsem. Vás ale slyším.'],
    t: 'Neví, kde je. Jdi po zvuku.',
    s: '„Tys mě fakt [našel|našla]. Nikdo mě ještě nikdy nenašel.“',
    chce: [['drevo', 2]],
    vez: ['@people:nový člověk', '@map:cesta dál'],
    kdo: 0,
    o: [
      V(
        'Rozdělat oheň',
        'fire',
        100,
        { t: 'Ruce {mu|jí} rozmrzaly hodinu. Pak se {ho|jí} nedalo zbavit.', hl: 1, crew: true, h: 1, xp: 60 },
        undefined,
        { da: [['drevo', 2]] }
      ),
      V(
        'Dát {mu|jí} kompas',
        'kompas',
        100,
        { t: 'Nechal{|a} ti svou mapu. Popsanou z obou stran.', hl: 1, mapa: 3, xp: 70, pov: { m: 4 } },
        undefined,
        { da: [['kompas', 1]] }
      ),
      V('Dovést {ho|ji} domů', 'walk', 100, {
        t: 'Bydlel{|a} dvě ulice odtud. Celou dobu.',
        hl: 1,
        h: 2,
        nrg: -14,
        loot: 'kuchyn',
        n: 4,
        pov: { m: 8 },
        xp: 55
      }),
      dal('Zůstal{|a} sedět, kde byl{|a}. Aspoň už ví kde.')
    ],
    kul: ['parez', 'kufr', 'sane_naklad'],
    dar: ['lucerna', 'Lucerna, aby se už nikdo neztratil.'],
    obd: [0, 3, 1],
    jinak: {
      v: ['Haló. Nikam nespěchám. Haló.', 'Jsem tady pořád. Kdyby někdo chtěl.'],
      s: '„Neztratil{|a} jsem se. Chtěl{|a} jsem, aby někdo přišel.“',
      chce: undefined,
      vez: ['@people:nový člověk'],
      o: [
        V('Posedět {s ním|s ní}', 'fire', 100, { t: 'Mlčeli jste čtyři hodiny. Bylo to dobré mlčení.', hl: 1, h: 4, nal: 0.8, nrg: 20, xp: 80 }),
        V('Vzít {ho|ji} s sebou', 'people', 100, { t: 'Kufr měl{|a} sbalený od jara.', hl: 1, crew: true, xp: 60 }),
        V('Vynadat {mu|jí}', 'vztek', 100, { t: 'Přikývl{|a}. Taky to byl nějaký rozhovor.', hl: 2, nal: -0.3, xp: 15 })
      ]
    }
  },
  {
    id: 'obrana',
    d: 'prosba',
    ic: 'shield',
    cs: 'Dnes v noci přijdou',
    ru: 'Zatlučené okno',
    v: ['Dnes v noci přijdou zase. Jsme tři.', 'Zabouchali. Prý se vrátí po setmění.', 'Jedna puška, dva náboje. Kdo pomůže?'],
    t: 'Zhasli, aby to vypadalo prázdně.',
    s: '„Řekli jedenáct. Bývají přesní.“',
    // čeká se na ně dvě hodiny: co řekli, to musí vyjít
    sT: h => (h >= 18 || h < 4 ? `„Řekli ${HODIN[(h + 2) % 24]}. Bývají přesní.“` : '„V noci si nás obhlédli. Za dvě hodiny jsou zpátky.“'),
    chce: [['naboje9', 8]],
    vez: ['@shield:dům, kde tě schovají', 'tusonka'],
    kdo: 2,
    o: [
      V('Počkat na ně', 'fist', 100, {
        t: 'Ztichli jste. Kroky pod oknem. Teď.',
        hl: 1,
        h: 2,
        boj: ['rvac', 3],
        loot: 'zasoby',
        n: 5,
        pov: { m: 14 },
        xp: 90
      }),
      V(
        'Dát jim náboje',
        'ammo',
        100,
        { t: 'Nemuseli vystřelit. Stačilo, jak to cinkalo.', hl: 1, pov: { m: 9 }, loot: 'zasoby', n: 3, xp: 60 },
        undefined,
        { da: [['naboje9', 8]] }
      ),
      V(
        'Jít za nimi první',
        'talk',
        46,
        { t: 'Hledali jenom teplo. Teď topí spolu.', hl: 1, pov: { m: 16, k: 4 }, xp: 120, h: 2 },
        { t: 'Poslechli si tě. A pak přišli o hodinu dřív.', hl: 1, boj: ['rvac', 3], loot: 'zasoby', n: 2 },
        { m: 'talk' }
      ),
      dal('Zabouchl{|a}. Slyšíš, jak posouvá skříň.')
    ],
    kul: ['prekazky', 'pytle', 'ohniste'],
    spolu: { n: 2, a: 'uohne', u: 'ohniste' },
    dar: ['boudicka_straz', 'Strážní budka. V noci se u ní střídají, zadarmo.']
  },
  {
    id: 'poklad',
    d: 'nahravka',
    ic: 'lopata',
    cs: 'Pod hruškou',
    ru: 'Magnetofon na větvi',
    v: ['Pod hruškou. Dva metry. Promiň.', 'Kdo tohle slyší, ať kope.', 'Nestihli jsme to odvézt. Je to vaše.'],
    t: 'Hlas z větve. Baterie vydrží déle než lidi.',
    s: 'Magnetofon visí na větvi. Pod ním je zem měkčí.',
    vez: ['@chest:co nestihli odvézt'],
    lek: 'stop',
    o: [
      V(
        'Kopat',
        'lopata',
        70,
        { t: 'Bedna v novinách z osmdesátého šestého. Suchá.', hl: 1, loot: 'zasoby', n: 7, nrg: -18, h: 1, xp: 60 },
        { t: 'Voda byla rychlejší. Něco zbylo.', hl: 1, loot: 'zasoby', n: 3, nrg: -18, h: 1, xp: 30 }
      ),
      V('Doposlouchat pásku', 'nahrat', 100, {
        t: 'Na konci šeptá, ze které strany to není zaminované.',
        hl: 1,
        loot: 'zbrane',
        n: 4,
        nrg: -18,
        h: 2,
        xp: 80
      }),
      dal('Páska dojela a začala znovu. Nebylo to pro tebe.')
    ],
    kul: ['jablon', 'krabice'],
    dar: ['jablon', 'Hrušeň z větve, na které visel hlas. Letos chytla.'],
    jinak: {
      v: ['Pod hruškou. Prosím, jenom zalít.', 'Pod hruškou. Měl ji rád.'],
      s: 'Pod měkkou hlínou je malý křížek. „Šarik, 1971 až 1985.“',
      o: [
        V('Zalít hrušku', 'water', 100, { t: 'Na pásce někdo poděkoval. Pokaždé na stejném místě.', hl: 1, nal: 0.5, xp: 70, loot: 'uspory', n: 2 }),
        V('Stejně kopat', 'lopata', 100, { t: 'Obojek a medaile za statečnost. Nic víc.', hl: 2, give: 'medaile', nal: -0.4 }),
        V('Vzít magnetofon', 'nahrat', 100, { t: 'V tichu to tam vypadá úplně jinak.', hl: 2, give: 'magnetofon', nal: -0.2 })
      ]
    }
  },
  {
    id: 'sachy',
    d: 'nabidka',
    ic: 'sachy',
    cs: 'Kdo bere černé?',
    ru: 'Šachový stolek',
    v: ['E dva, e čtyři. Kdo bere černé?', 'Hledám soupeře. Poslední už nepřijde.', 'Jedenáct let mi nikdo nedal mat.'],
    t: 'Rozehranou partii má rozloženou od podzimu.',
    s: '„Bílé jsou moje. Vždycky byly.“',
    vez: ['sachy', '@brain:lekce'],
    kdo: 3,
    o: [
      V(
        'Hrát doopravdy',
        'sachy',
        44,
        { t: 'Mat ve dvaadvaceti tazích. Šachovnici ti {vnutil|vnutila}.', hl: 1, give: 'sachy', xp: 120, h: 2, nal: 0.3 },
        { t: 'Prohrál jsi. Ukázal{|a} ti ale, ve kterém tahu.', hl: 1, xp: 90, h: 2, dov: ['tic', 3] },
        { m: 'crit' }
      ),
      V('Nechat {ho|ji} vyhrát', 'heart', 100, {
        t: 'Poznal{|a} to. A stejně se smál{|a}.',
        hl: 1,
        h: 1,
        pov: { m: 7 },
        nal: 0.4,
        loot: 'uspory',
        n: 2,
        xp: 50
      }),
      V(
        'Vsadit rubly',
        'coin',
        44,
        { t: 'Zaplatil{|a} v drobných. Do poslední kopějky.', hl: 1, rub: 160, xp: 60, h: 2 },
        { t: 'Rubly {srovnal|srovnala} do komínku. „Přijďte zas.“', hl: 1, h: 2, xp: 30 },
        { rub: 60 }
      ),
      dal('Posunul{|a} za tebe koněm.')
    ],
    kul: ['sachy', 'lucerna'],
    dar: ['sachy', 'Šachový stolek. Ráno bývá táhnuto.']
  },
  {
    id: 'mlade',
    d: 'nabidka',
    ic: 'dog',
    cs: 'Poslední z vrhu',
    ru: 'Krabice u zdi',
    v: ['Pět už má domov. Jedno zbylo.', 'Dám štěně. Jenom do dobrých rukou.', 'Je malé, ale hlídá. Kdo si přijde?'],
    t: 'V krabici to kňučí a hřeje.',
    s: '„Vybírá si samo. Dejte ruku dolů a počkejte.“',
    vez: ['@dog:štěně'],
    kdo: 0,
    jednou: 1,
    o: [
      V('Podat ruku', 'dog', 100, { t: 'Čichlo si, kýchlo a usnulo ti v rukávu.', hl: 1, zver: 'pes', nal: 0.6, xp: 50 }),
      V(
        'Nechat za něj jídlo',
        'meat',
        100,
        { t: '„Tak si vezměte i misku.“ Byla stříbrná.', hl: 1, zver: 'pes', give: 'zlato', nal: 0.6, pov: { m: 6 }, xp: 65 },
        undefined,
        { jid: 2 }
      ),
      dal('Krabice se za tebou dívala dvěma očima.')
    ],
    kul: ['krabice', 'ohniste'],
    dar: ['psi_bouda', 'Bouda. Kdo v ní spí, ten taky hlídá.'],
    jinak: {
      ic: 'cat',
      v: ['Čtyři už má domov. Jedno zbylo. Mňouká.', 'Dám kotě. Myši zdarma.'],
      s: 'Kotě sedí na cihle, jako by tu stavělo dům.',
      vez: ['@cat:kotě'],
      o: [
        V('Podat ruku', 'cat', 100, { t: 'Seklo tě a pak si na tebe lehlo.', hl: 1, zver: 'kocka', nal: 0.6, xp: 50 }),
        V(
          'Nechat za něj jídlo',
          'ryby',
          100,
          { t: 'Kotě si jídlo prohlédlo jako první.', hl: 1, zver: 'kocka', nal: 0.6, pov: { m: 6 }, loot: 'kuchyn', n: 2, xp: 60 },
          undefined,
          { jid: 2 }
        ),
        dal('Kotě se otočilo dřív než ty.')
      ],
      dar: ['drevnik', 'Dřevník. Spí na něm kočka z celého okolí.']
    }
  },
  {
    id: 'struna',
    d: 'nabidka',
    ic: 'music',
    cs: 'Pět strun',
    ru: 'Muzikant u sudu',
    v: ['Hraju na pět strun. Šestá praskla.', 'Kdo má drát, má u mě píseň.', 'Bez téhle struny to není ona.'],
    t: 'Hraje pořád dokola to, co jde na pět strun.',
    s: '„Tenký drát stačí. Zbytek dodělá smutek.“',
    chce: [['drat', 1]],
    vez: ['kazeta', '@music:písnička'],
    kdo: 0,
    o: [
      V(
        'Dát {mu|jí} strunu',
        'drat',
        100,
        { t: 'Zahrál{|a}. Okna se otevírala jedno po druhém.', hl: 1, nal: 0.7, give: 'kazeta', pov: { m: 7 }, xp: 65 },
        undefined,
        { da: [['drat', 1]] }
      ),
      V(
        'Nabídnout střechu',
        'home',
        60,
        { t: '„A smí se u vás zpívat v noci?“ Smí.', hl: 1, crew: true, nal: 0.5, xp: 80 },
        { t: '„Můj dům je tam, kde je sud.“', hl: 1, nal: 0.2, xp: 30 },
        { m: 'talk' }
      ),
      V('Zazpívat k tomu', 'sound', 100, { t: 'Zpíváš falešně. Přidal se celý dvůr.', hl: 1, nal: 0.5, h: 1, pov: { m: 5 }, xp: 45 }),
      dal('Hrál{|a} dál, jako bys tam ještě stál.')
    ],
    kul: ['barel', 'lavicka'],
    hra: 'kytara',
    dar: ['piano', 'Pianino z chodby. Každý večer na něm hraje někdo jiný.']
  },
  {
    id: 'vyprodej',
    d: 'nabidka',
    ic: 'coin',
    cs: 'Všechno pryč',
    ru: 'Peřiny na káře',
    v: ['Odjíždím. Všechno pryč, i dveře.', 'Prodám celý byt. Dnes. Komukoliv.', 'Beru jen kufr. Zbytek je váš.'],
    t: 'Vlak prý jede ráno. Který, to se neví.',
    s: '„Neptejte se kam. Ptejte se za kolik.“',
    vez: ['@crate:cizí domácnost'],
    kdo: 2,
    o: [
      V('Vzít bednu naslepo', 'crate', 100, { t: 'Porcelán, nářadí, čísi dopisy.', hl: 1, loot: 'bazar', n: 5, xp: 40 }, undefined, { rub: 60 }),
      V(
        'Koupit úplně všechno',
        'coin',
        100,
        { t: 'Podal{|a} ti klíče od bytu, který už není.', hl: 1, loot: 'bazar', n: 12, mapa: 1, xp: 80 },
        undefined,
        { rub: 170 }
      ),
      V(
        'Přidat na cestu',
        'gift',
        100,
        { t: 'Rubly {spočítal|spočítala} dvakrát. Pak ti {řekl|řekla}, kam jede.', hl: 1, mapa: 3, loot: 'bazar', n: 2, pov: { m: 6 }, xp: 60 },
        undefined,
        { rub: 30 }
      ),
      dal('Káru odtlačil{|a} o kus dál a volal{|a} znovu.')
    ],
    kul: ['vuz', 'kufr', 'bedna'],
    dar: ['koberce', 'Koberec z vyprodaného bytu. Klepou ho každou sobotu.']
  },
  {
    id: 'zdarma',
    d: 'past',
    ic: 'gift',
    cs: 'Polévka zdarma',
    ru: 'Prostřený stůl',
    v: ['Polévka zdarma. Pro každého. Přijďte sami.', 'Teplo, jídlo, postel. Zbraně nechte venku.', 'Nikdo vám nic neudělá. Přijďte.'],
    t: 'Ze stolu se kouří. Židle je jen jedna.',
    s: 'Talíře jsou přibité. Pod stolem leží osm párů bot.',
    vez: ['tusonka', 'penicilin', 'dolary'],
    zli: [
      ['gopnik', 2],
      ['rvac', 1]
    ],
    o: [
      V('Vzít, co nasbírali', 'crate', 100, { t: 'Boty jsi nechal. Ostatní ti bylo.', hl: 1, loot: 'zasoby', n: 6, xp: 60 }),
      V('Odemknout sklep', 'key', 100, {
        t: 'Vyšli po jednom a mžourali. Jeden zůstal u tebe.',
        hl: 1,
        crew: true,
        pov: { m: 14, k: 5 },
        loot: 'zasoby',
        n: 2,
        xp: 90
      })
    ],
    kul: ['stul_hostina', 'ohniste', 'lucerna'],
    dar: ['stul_hostina', 'Dlouhý stůl. Teď u něj jí každý, kdo přijde.'],
    neb: 1
  },
  {
    id: 'generator',
    d: 'prosba',
    ic: 'bolt',
    cs: 'Světlo do půlnoci',
    ru: 'Generátor na dvoře',
    v: ['Svítíme do půlnoci. Pak dojde benzín.', 'Bliká to. Až zhasne, neozveme se.', 'Slyšíte ten motor? Taky už sotva.'],
    t: 'Jediné okno, které široko daleko svítí.',
    s: '„Ve tmě se tu děti počítají nahlas. Aby seděl počet.“',
    po: {
      v: 'Zhaslo to. Děti počítáme po hlase.',
      t: 'Lampa zhasla. Pořád tam ale někdo je.',
      s: '„Zhaslo to o půlnoci. Od té doby se tu děti počítají nahlas.“'
    },
    chce: [['kanystr', 1]],
    vez: ['@bulb:lampa', '@people:pověst'],
    kdo: 1,
    o: [
      V(
        'Nalít kanystr',
        'fuel',
        100,
        { t: 'Žárovka se rozsvítila a všichni zmlkli.', hl: 1, pov: { m: 12, k: 3 }, loot: 'dilna', n: 4, xp: 70 },
        undefined,
        { da: [['kanystr', 1]] }
      ),
      V(
        'Spravit karburátor',
        'wrench',
        60,
        { t: 'Ručičky od oleje a motor přede. Vydrží do jara.', hl: 1, pov: { m: 14 }, dov: ['mec', 4], loot: 'dilna', n: 4, xp: 100, h: 2 },
        { t: 'Zakašlal a ztichl. Někdo potmě začal počítat.', hl: 2, nal: -0.4, h: 2, xp: 20 },
        { m: 'oprava' }
      ),
      dal('Světlo ještě chvíli bylo vidět. Pak ne.')
    ],
    kul: ['generator', 'lucerna', 'sudy_nafty'],
    spolu: { n: 4, dite: 1 },
    dar: ['lucerna', 'Lampa z jejich dvora. Svítí, dokud svítí oni.']
  },
  {
    id: 'svatba',
    d: 'nabidka',
    ic: 'love',
    cs: 'Chybí nám svědek',
    ru: 'Stůl a dvě židle',
    v: ['Bereme se. Svědek nepřišel.', 'Máme prsteny a hudbu. Hosty nemáme.', 'Kdo dojde do večera, ten je rodina.'],
    t: 'Zpívá se tam ve dvou, aby to znělo jako víc.',
    s: '„Stačí stát vedle mě. A nebrečet dřív než já.“',
    vez: ['vodka', '@heart:dobrá nálada'],
    kdo: 0,
    o: [
      V('Jít za svědka', 'heart', 100, {
        t: 'Podepsal ses do knihy, kterou nikdo nevede.',
        hl: 1,
        nal: 0.8,
        h: 3,
        give: 'vino',
        loot: 'kuchyn',
        n: 3,
        xp: 80,
        pov: { m: 8 }
      }),
      V(
        'Přinést láhev',
        'vodka',
        100,
        { t: 'Hořko! Hořko! A pak už bylo sladko všem.', hl: 1, nal: 1, h: 4, loot: 'uspory', n: 4, xp: 95, pov: { m: 12 } },
        undefined,
        { da: [['vodka', 1]] }
      ),
      V(
        'Vyfotit je',
        'foto',
        100,
        { t: 'Nehýbali se ani po cvaknutí.', hl: 1, nal: 0.6, h: 1, loot: 'uspory', n: 3, xp: 90, pov: { m: 9 } },
        undefined,
        { ma: ['fotak'] }
      ),
      dal('Popřáli ti šťastnou cestu. Tobě.')
    ],
    kul: ['stul_hostina', 'girlanda', 'lavicka'],
    spolu: { n: 1, par: 1 },
    hra: 'harmonika',
    dar: ['girlanda', 'Svatební žárovky. Nikdo je nechce sundat.'],
    jinak: {
      v: ['Bereme se. Ženich se jen opozdil.', 'Bereme se. Už třetí rok.'],
      s: '„Přijde. Slíbil to. Zatím jedzte, ať to nevystydne.“',
      kdo: 2,
      zena: 1,
      // ten druhý nepřišel
      spolu: { n: 0, par: 1 },
      o: [
        V('Zatančit si', 'music', 100, {
          t: 'Vedla lehce a dívala se ti přes rameno na cestu.',
          hl: 1,
          h: 2,
          nal: 0.5,
          loot: 'uspory',
          n: 4,
          xp: 90
        }),
        V('Čekat s ní', 'hodiny', 100, { t: 'Nepřišel nikdo. {Kdy} sundala závoj a uvařila čaj.', hl: 1, h: 8, nal: 0.3, crew: true, xp: 110 }),
        V('Říct jí pravdu', 'talk', 100, { t: '„Já vím,“ řekla. „Ale ten dort byl drahý.“', hl: 1, xp: 60, nal: 0.2, loot: 'kuchyn', n: 5 })
      ]
    }
  },
  {
    id: 'smena',
    d: 'prosba',
    ic: 'hodiny',
    cs: 'Hlídka číslo tři',
    ru: 'Závora u skladu',
    v: ['Hlídka tři. Kdy mě vystřídáte?', 'Směna trvá šestý rok. Čekám na rozkaz.', 'Stůj, kdo tam? Prosím, ať tam někdo je.'],
    t: 'Závora je dole a kolem ní vede vyšlapaná cesta.',
    s: '„Heslo je ‚jaro‘. Odpověď už si nepamatuju.“',
    vez: ['naboje762', '@shield:výstroj'],
    kdo: 1,
    o: [
      V('Vystřídat {ho|ji}', 'medaile', 100, {
        t: 'Zasalutoval{|a}, odevzdal{|a} klíče a poprvé si sedl{|a}.',
        hl: 1,
        h: 3,
        loot: 'vojsko',
        n: 5,
        xp: 90,
        pov: { m: 5 }
      }),
      V(
        'Přečíst rozkaz o konci',
        'papir',
        56,
        { t: 'Rozepnul{|a} si límec. „Tak kam jdeme?“', hl: 1, crew: true, loot: 'vojsko', n: 2, xp: 100 },
        { t: '„Tohle není náš úřední jazyk,“ {řekl|řekla} a natáhl{|a} závěr.', boj: ['strazny', 2] },
        { m: 'talk' }
      ),
      V(
        'Prolézt plotem',
        'door',
        52,
        { t: 'Sklad byl skoro prázdný. Hlídal{|a} zvyk.', hl: 2, loot: 'vojsko', n: 4, pov: { m: -6 } },
        { t: 'Šest let čekal{|a}, že to někdo zkusí.', hl: 2, boj: ['strazny', 2] },
        { m: 'quiet' }
      ),
      dal('„Tak zítra,“ {řekl|řekla} a srovnal{|a} pušku.')
    ],
    kul: ['boudicka_straz', 'zavora', 'ohniste'],
    dar: ['sibenice_vlajka', 'Stožár hlídky tři. Vlajka je z povlečení.']
  },
  {
    id: 'kino',
    d: 'prosba',
    ic: 'tv',
    cs: 'Poslední kotouč',
    ru: 'Plátno na zdi',
    v: ['Mám film. Nemám žárovku.', 'Dnes hrajeme naposledy. Chybí nám světlo.', 'Poslední kotouč. Kdo přinese žárovku, sedí vpředu.'],
    t: 'Židle stojí v řadách. Ve sněhu a rovně.',
    s: '„Konec znám. Ale chci ho vidět s někým.“',
    chce: [['zarovka', 1]],
    vez: ['film', '@heart:dobrá nálada'],
    kdo: 3,
    o: [
      V(
        'Dát {mu|jí} žárovku',
        'bulb',
        100,
        { t: 'Plátno, prach a smích. Na hodinu bylo léto.', hl: 1, nal: 1, h: 2, give: 'film', pov: { m: 11 }, xp: 85 },
        undefined,
        { da: [['zarovka', 1]] }
      ),
      V(
        'Svítit baterkou',
        'torch',
        55,
        { t: 'Ruka se ti třásla a hrdina s ní. Tleskal{|a} za celý sál.', hl: 1, nal: 0.7, h: 2, pov: { m: 9 }, xp: 90 },
        { t: 'Baterka zhasla před polibkem. Dořekli jste si ho.', hl: 1, nal: 0.4, h: 1, xp: 50 },
        { ma: ['baterka'] }
      ),
      dal('Seděl{|a} v první řadě a díval{|a} se na zeď.')
    ],
    kul: ['promitacka', 'sedadla', 'lucerna'],
    dar: ['promitacka', 'Promítačka. V sobotu je na zdi domu léto.']
  },
  {
    id: 'telefon',
    d: 'nahravka',
    ic: 'telefon',
    cs: 'Zvedněte to někdo',
    ru: 'Telefonní budka',
    v: ['Zvedněte to někdo. Prosím vás.', 'Volám už týden. Vím, že tam jste.', 'Haló. Slyším, jak dýcháte.'],
    t: 'Zvoní tam. Dráty jsou přestřižené.',
    s: 'Sluchátko visí. Někdo v něm dýchá.',
    vez: ['@map:adresa', '@ghost:hlas'],
    lek: 'zvoni',
    o: [
      V('Přiložit k uchu', 'telefon', 100, { t: 'Řekl jméno města a číslo domu. Potom tvoje jméno.', hl: 1, mapa: 2, tip: true, xp: 70, nal: -0.1 }),
      V(
        'Říct „tady jsem“',
        'talk',
        50,
        { t: 'Dlouhé ticho. „Tak ty žiješ,“ a pláč. Nebyl jsi to ty.', hl: 1, xp: 110, nal: 0.4 },
        { t: '„Lžeš,“ řekl hlas a bylo slyšet, jak vstal.', hl: 2, xp: 60, nal: -0.5 },
        { m: 'talk' }
      ),
      V('Zavěsit', 'mute', 100, { t: 'O dvě ulice dál zhaslo okno.', hl: 1, xp: 40 }),
      V('Vyrvat přístroj', 'wrench', 100, { t: 'Součástky jsou dobré. Zvoní ti v batohu.', hl: 2, loot: 'pocitac', n: 3, xp: 20 })
    ],
    kul: ['telefon_boudy', 'lavicka'],
    dar: ['telefon_boudy', 'Budka. Zvoní jen v noci. Zatím to nikdo nezvedl.']
  },
  {
    id: 'klepani',
    d: 'prosba',
    ic: 'klepat',
    cs: 'Klepání do trubky',
    ru: 'Zasypaný sklep',
    v: ['Tři krátká, tři dlouhá. A pak pomaleji.', 'Neumí mluvit, tak klepe. Slyšíte ho?', 'Někdo klepe do trubky. Čím dál pomaleji.'],
    t: 'Ze sklepa se ozývá klepání.',
    s: 'Sutina. A pod ní, úplně zřetelně, klepání.',
    vez: ['@people:možná někdo živý', '@crate:co bylo dole'],
    lek: 'odpoved',
    o: [
      V('Odvalit panel', 'str', 100, { t: 'Podal ti ruku. Druhou držel klepátko.', hl: 1, crew: true, nrg: -25, h: 2, xp: 90 }, undefined, {
        a: ['sil', 6]
      }),
      V(
        'Prokopat se',
        'lopata',
        62,
        { t: 'Čtyři hodiny. Vylezla celá rodina a kočka.', hl: 1, h: 4, nrg: -35, pov: { m: 15, k: 4 }, loot: 'sklep', n: 4, xp: 110 },
        { t: 'Strop se pohnul. Klepání se přesunulo jinam.', hl: 2, hp: -16, h: 3, nrg: -30, xp: 30, nal: -0.4 }
      ),
      V(
        'Zavolat na to',
        'talk',
        100,
        { t: 'Zespodu ti řekli, kde je druhý vchod.', hl: 1, h: 1, loot: 'sklep', n: 3, pov: { m: 8 }, xp: 60 },
        undefined,
        { a: ['roz', 6] }
      ),
      dal('Klepání zrychlilo. Pak už ne.', 'Odejít')
    ],
    kul: ['sut_velka', 'panel_lezi', 'lucerna'],
    dar: ['hodiny_ulice', 'Hodiny z rozvalin. Klepou v rytmu, který znáš.'],
    jinak: {
      v: ['Klepe to. Dva dny. Pořád stejně rychle.', 'Klepání. Ani jednou nezpomalilo.'],
      s: 'Pod sutinou kape voda na trubku. Přesně, dokola.',
      kdo: undefined,
      o: [
        V('Kopat pro jistotu', 'lopata', 100, { t: 'Nikdo tam nebyl. Zato zavařeniny ano.', hl: 1, h: 3, nrg: -25, loot: 'sklep', n: 6, xp: 70 }),
        V('Odklepat to nazpátek', 'klepat', 100, { t: 'Přestalo to. Potom to odklepalo tebe.', hl: 1, xp: 90, nal: -0.3, h: 1 }),
        dal('Kape to dál. Ale ty už to neslyšíš jako kapky.', 'Odejít')
      ]
    }
  },
  {
    id: 'dopis',
    d: 'prosba',
    ic: 'dopis',
    cs: 'Poslední poštovní taška',
    ru: 'Přepážka pod širákem',
    v: ['Mám dopis pro toho, kdo mlčí.', 'Pošta. Ještě tři adresy a jdu domů.', 'Nedoručitelné zásilky. Kdo jede dál?'],
    t: 'Taška je skoro prázdná. Skoro.',
    s: '„Tyhle tři už sama nedonesu. Znáte ty končiny?“',
    vez: ['@map:tři adresy', 'talony'],
    kdo: 2,
    zena: 1,
    o: [
      V('Vzít je s sebou', 'dopis', 100, { t: 'Na obálkách jsou města, o kterých se nemluví.', hl: 1, mapa: 3, xp: 80, pov: { k: 4 } }),
      V('Otevřít je', 'spy', 100, { t: 'Uvnitř peníze a vlasy v papíru. Nechal sis to první.', hl: 2, rub: 90, mapa: 1, pov: { m: -8 }, nal: -0.3 }),
      V('Doručit aspoň ten zdejší', 'walk', 100, {
        t: 'Otevřel chlapík v trenkách a rozbrečel se.',
        hl: 1,
        h: 2,
        loot: 'uspory',
        n: 4,
        pov: { m: 10 },
        xp: 85,
        nal: 0.3
      }),
      dal('Srovnala razítka a čekala na dalšího.')
    ],
    kul: ['stanek', 'kufr', 'lucerna'],
    dar: ['schranka', 'Schránka. Občas v ní něco opravdu je.']
  },
  {
    id: 'ucitelka',
    d: 'prosba',
    ic: 'book',
    cs: 'Dvanáct dětí, jedna kniha',
    ru: 'Třída pod plachtou',
    v: ['Dvanáct dětí, jedna kniha. Umíme ji zpaměti.', 'Hledáme cokoliv ke čtení. I jízdní řád.', 'Kdo přinese knihu, smí si sednout dozadu.'],
    t: 'Zpod plachty je slyšet násobilka.',
    s: '„Pozdravte, děti. Tohle je člověk, který přišel.“',
    chce: [['kniha', 1]],
    vez: ['@brain:lekce', '@people:pověst'],
    kdo: 1,
    zena: 1,
    o: [
      V(
        'Dát jim knihu',
        'book',
        100,
        { t: 'Četla nahlas. Dvanáct pus a ani jedna se nehnula.', hl: 1, pov: { m: 13, k: 4 }, nal: 0.5, plan: '?', xp: 90 },
        undefined,
        { da: [['kniha', 1]] }
      ),
      V('Vyprávět jim', 'conv', 100, {
        t: 'Chtěly slyšet, jak vypadá moře. Trochu sis vymýšlel.',
        hl: 1,
        h: 2,
        nal: 0.5,
        pov: { m: 9 },
        dov: ['rec', 3],
        xp: 70
      }),
      V('Půjčit si tu jejich', 'book', 100, { t: 'Dali ti ji hned. Kluk vzadu ji odříkával dál.', hl: 2, give: 'kniha', nal: -0.5, pov: { m: -6 } }),
      dal('„Na shledanou,“ řeklo dvanáct hlasů naráz.')
    ],
    kul: ['trida_plachta', 'lavicka', 'ohniste'],
    spolu: { n: 12, dite: 1, u: 'trida_plachta' },
    dar: ['piskoviste', 'Pískoviště. V písku bývají napsaná písmena.']
  },
  {
    id: 'auto',
    d: 'nabidka',
    ic: 'auto',
    cs: 'Auto za kanystr',
    ru: 'Vůz v závěji',
    v: ['Stojím v závěji. Auto za kanystr.', 'Dám vůz. Potřebuju se jenom zahřát.', 'Motor je dobrý. Řidič už ne.'],
    t: 'Světla ještě svítí. Čím dál míň.',
    s: '„Klíče jsou v zapalování. Já dál nejedu, mně už stačilo.“',
    chce: [['kanystr', 1]],
    vez: ['@truck:auto'],
    kdo: 2,
    jednou: 1,
    w: 0.7,
    o: [
      V(
        'Dát {mu|jí} kanystr',
        'fuel',
        100,
        { t: 'Polil{|a} jím hranici dřeva a natáhl{|a} ruce. Auto je tvoje.', hl: 1, auto: 'ziguli', xp: 70 },
        undefined,
        { da: [['kanystr', 1]] }
      ),
      V(
        'Dát {mu|jí} kožich',
        'cold',
        100,
        { t: 'Obrátil{|a} se na bok a usnul{|a}. Klíče máš ty.', hl: 1, auto: 'ziguli', pov: { m: 6 }, xp: 80 },
        undefined,
        { da: [['kozich', 1]] }
      ),
      V('Vzít auto a jet', 'volant', 100, {
        t: 'V zrcátku ještě chvíli mával{|a}. Snad mával{|a}.',
        hl: 2,
        auto: 'ziguli',
        pov: { m: -15, k: -5 },
        nal: -0.6
      }),
      dal('Světla zhasla, než jsi zašel za roh.')
    ],
    kul: ['vrak', 'ohniste'],
    obd: [0, 3],
    dar: ['houpacka_pneu', 'Pneumatika na provaze. Děti v ní lítají nad závějí.']
  },
  {
    id: 'kopani',
    d: 'prosba',
    ic: 'hrob',
    cs: 'Zem je tvrdá',
    ru: 'Dvě lopaty',
    v: ['Potřebuju pomoc. Zem je moc tvrdá.', 'Mám dvě lopaty. A jenom dvě ruce.', 'Nechci ho nechat přes noc venku.'],
    t: 'Nevolá nahlas. Spíš to jen zkouší říct.',
    s: '„Nemusíte nic říkat. Jenom kopat.“',
    vez: ['@heart:co se neříká'],
    kdo: 2,
    obd: [0, 3],
    o: [
      V('Vzít druhou lopatu', 'lopata', 100, {
        t: 'Kopali jste do tmy. Pak {řekl|řekla}, jak se jmenoval.',
        hl: 1,
        h: 3,
        nrg: -30,
        loot: 'uspory',
        n: 4,
        pov: { m: 12 },
        xp: 95,
        nal: 0.2
      }),
      V(
        'Rozehřát zem ohněm',
        'fire',
        100,
        { t: 'Oheň hořel, zem povolila, sníh padal potichu.', hl: 1, h: 2, loot: 'uspory', n: 4, pov: { m: 12 }, xp: 90 },
        undefined,
        { da: [['drevo', 3]] }
      ),
      dal('Slyšel jsi ještě dvě rány do zmrzlé hlíny.')
    ],
    kul: ['hrob', 'svicky', 'sane_naklad'],
    dar: ['svicky', 'Svíčky. Hoří za někoho, koho jsi neznal.']
  }
];
