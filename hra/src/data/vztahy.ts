// POZOR, PROZRAZUJE: co se mezi lidmi v partě stane.
import type { Fx } from './events';
/** Stav dvojice od nejhoršího. */
export type StavV = 'nepratele' | 'spor' | 'znami' | 'pratele' | 'par' | 'manzele';
export const STAV_V: Record<StavV, { cs: string; ic: string; b: string; t: string }> = {
  nepratele: { cs: 'nesnesou se', ic: 'knife', b: '#b0402c', t: 'V boji si překážejí, doma kazí náladu. Jeden z nich jednou odejde.' },
  spor: { cs: 've při', ic: 'broken', b: '#a5673a', t: 'Vedle sebe hůř míří a hůř pracují.' },
  znami: { cs: 'znají se', ic: 'people', b: '#7c7663', t: 'Zatím nic zvláštního.' },
  pratele: { cs: 'přátelé', ic: 'hand', b: '#e0a63e', t: 'Vedle sebe líp míří a kryjí se. Jeden druhého obváže.' },
  par: { cs: 'pár', ic: 'love', b: '#d8556a', t: 'V boji jeden za druhého zuří. Odloučení nesou těžce.' },
  manzele: { cs: 'manželé', ic: 'prsten', b: '#f0c65a', t: 'Svoji. V boji se kryjí nejlíp ze všech a nikdy neodejdou jeden bez druhého.' }
};
export interface VolbaV {
  cs: string;
  ic: string;
  p?: number;
  m?: string;
  da?: [string, number][];
  /** dává se to někomu z ruky: zamčené se nevezme */ dar?: 1;
  jid?: number;
  ok: Fx & Zmena;
  no?: Fx & Zmena;
}
export interface Zmena {
  /** o kolik se dvojice sblíží nebo rozejde */ v?: number;
  /** co se do nástěnky zapíše */ z?: string;
  par?: 1;
  rozchod?: 1;
  /** svatba za tolik dní */ svatba?: number;
  /** kdo odejde: 1 první, 2 druhý */ pryc?: 1 | 2;
  /** věrnost prvního a druhého */ ver1?: number;
  ver2?: number;
  /** kdo si něco odnese za ránu: 1 nebo 2, na hodin */ lezi?: [1 | 2, number];
  /** povaha druhého vyjde najevo */ rys?: 1;
  /** kdo chodil s hráčem, zůstane doma u svého */ domu?: 1;
  dite?: string;
}
export interface Scena {
  id: string;
  stav: StavV[];
  ic: string;
  w: number;
  t: string[];
  o: VolbaV[];
  /** jen doma / jen na cestě s hráčem */ kde?: 'doma' | 'parta';
  jednou?: 1;
  /** stačí, že by k sobě mohli patřit */ laska?: 1;
  /** jen když se povahy bijí */ smir?: 1;
  /** první z dvojice má tuhle povahu */ rys?: string;
  /** jeden je s hráčem, druhý doma */ dal?: 1;
  /** jen když venku leží sníh */ snih?: 1;
  od?: number;
  do?: number;
  /** o kolik let smí být jeden starší; mladší je pak v textu první */ let?: [number, number];
  /** co je z téhle skupiny, stane se jen jednou za hru */ skup?: string;
  kdy?: 'svatba' | 'dite';
}
const V = (cs: string, ic: string, ok: VolbaV['ok'], x: Partial<VolbaV> = {}): VolbaV => ({ cs, ic, ok, ...x });
const ZNAMI: StavV[] = ['spor', 'znami', 'pratele'],
  ZLE: StavV[] = ['spor', 'nepratele'],
  VSECHNY: StavV[] = ['spor', 'znami', 'pratele', 'par', 'manzele'];
export const SCENY: Scena[] = [
  // ——— mezi lidmi, co se teprve oťukávají ———
  {
    id: 'posledni',
    stav: ZNAMI,
    ic: 'food',
    w: 9,
    t: ['Zbyla jedna konzerva. {jm} ji drží za jednu stranu, {jm2} za druhou.', 'Poslední krajíc. {jm} se dívá na nůž, {jm2} na chleba.'],
    o: [
      V('Rozdělit napůl', 'knife', { t: 'Každý má půlku. Obě jsou menší než ta druhá.', v: 8, z: 'dělili se o poslední' }),
      V('Přidat svoje jídlo', 'gift', { t: 'Najednou je dost. Vypráví se do noci.', v: 15, nal: 0.4, z: 'hostina z ničeho' }, { jid: 1 }),
      V('Hodit si mincí', 'coin', { t: 'Padl orel. {jm} žvýká a kouká z okna.', v: -3, ver1: 5, ver2: -4 })
    ]
  },
  {
    id: 'chrapani',
    stav: ZNAMI,
    ic: 'sleep',
    w: 7,
    t: ['{jm} chrápe tak, že drnčí okno. {jm2} už tři noci nespí.'],
    o: [
      V('Vyrobit špunty', 'latka', { t: 'Trocha látky a vosku. Zázrak.', v: 11, z: 'špunty do uší' }, { da: [['latka', 1]] }),
      V('Přestavět postele', 'presun', { t: 'Mezi nimi je teď skříň. Pomohlo to.', v: 7, h: 1 }),
      V('To není hotel', 'fist', { t: 'Od té noci duní i stěna. Bouchá do ní {jm2}.', v: -10, z: 'probdělé noci' })
    ]
  },
  {
    id: 'sachy',
    stav: ['znami', 'pratele'],
    ic: 'sach',
    w: 8,
    t: ['{jm} a {jm2} hrají šachy. Věž chybí, stojí za ni patrona.', 'Na šachovnici zbyli dva králové a pěšec. Nikdo nechce uhnout.'],
    o: [
      V('Přisednout', 'tea', { t: 'Hrálo se do tmy. Vyhrál čaj.', v: 11, h: 1, nal: 0.3, z: 'šachy do noci' }),
      V(
        'Poradit potichu',
        'talk',
        { t: 'Mat třetím tahem. {jm} se směje, {jm2} taky.', v: 9, ver1: 3 },
        { p: 60, no: { t: 'Rada stála dámu. Mlčí oba.', v: -5 } }
      ),
      V('Nechat je', 'quiet', { t: 'Remíza. Zítra znovu.', v: 6 })
    ]
  },
  {
    id: 'hlas2',
    stav: ['znami', 'pratele', 'par'],
    ic: 'music',
    w: 7,
    t: ['{jm} si brouká starou písničku. {jm2} se přidá druhým hlasem.'],
    o: [
      V('Zpívat s nimi', 'music', { t: 'Zpívá celé schodiště. Nikdo nezná třetí sloku.', v: 12, nal: 0.5, z: 'zpívali spolu' }),
      V('Poslouchat', 'ear', { t: 'Dozpívali a chvíli bylo ticho jako kdysi.', v: 9, z: 'zpívali spolu' })
    ]
  },
  {
    id: 'uci',
    stav: ['znami', 'pratele'],
    ic: 'book',
    w: 7,
    t: ['{jm} kreslí na zeď, jak se co dělá. {jm2} si to opisuje.'],
    o: [
      V('Dát jim volno', 'clock', { t: 'Do večera to uměli oba.', v: 12, dovp: 4, dovo: 1, h: 2, z: 'učili se spolu' }),
      V('Až po práci', 'hammer', { t: 'Zeď zůstala popsaná. Dodělají to potají.', v: 4 })
    ]
  },
  {
    id: 'fotka',
    stav: ['spor', 'znami', 'pratele'],
    ic: 'klepat',
    w: 5,
    jednou: 1,
    let: [0, 6],
    skup: 'fotka',
    t: ['V bedně leží fotka z pionýrského tábora. {jm} ukazuje do druhé řady. {jm2} si sedá: „To jsme my.“'],
    o: [
      V('Dát fotku do rámu', 'okno2', { t: 'Visí nad stolem. Oba kolem ní chodí po špičkách.', v: 26, nal: 0.4, z: 'znali se už jako děti' }),
      V('Nechat je o samotě', 'quiet', { t: 'Vrátili se za hodinu. Oči červené, ale smějí se.', v: 22, z: 'znali se už jako děti' })
    ]
  },
  {
    id: 'fotka_oddil',
    stav: ['spor', 'znami', 'pratele'],
    ic: 'klepat',
    w: 5,
    jednou: 1,
    let: [7, 22],
    skup: 'fotka',
    t: ['V bedně leží fotka z pionýrského tábora. {jm} sedí v první řadě. Za oddílem stojí s píšťalkou {jm2}.'],
    o: [
      V('Dát fotku do rámu', 'okno2', { t: 'Visí nad stolem. Píšťalka se našla v zásuvce.', v: 26, nal: 0.4, z: 'byli spolu na jednom táboře' }),
      V('Nechat je o samotě', 'quiet', { t: 'Za hodinu zpívali táborovou. Celou, i druhou sloku.', v: 22, z: 'byli spolu na jednom táboře' })
    ]
  },
  {
    id: 'fotka_mama',
    stav: ['spor', 'znami', 'pratele'],
    ic: 'klepat',
    w: 5,
    jednou: 1,
    let: [23, 42],
    skup: 'fotka',
    t: ['V bedně leží stará školní fotka. {jm2} je na ní ještě v lavici. {jm} ukazuje vedle: „Tohle je moje máma.“'],
    o: [
      V('Dát fotku do rámu', 'okno2', { t: 'Visí nad stolem. Večer se u ní vypráví.', v: 26, nal: 0.4, z: 'mámu znali oba' }),
      V('Nechat je o samotě', 'quiet', { t: 'Vrátili se za hodinu. Teď znají mámu oba.', v: 22, z: 'mámu znali oba' })
    ]
  },
  {
    id: 'fotka_babicka',
    stav: ['spor', 'znami', 'pratele'],
    ic: 'klepat',
    w: 5,
    jednou: 1,
    let: [43, 99],
    skup: 'fotka',
    t: ['V bedně leží fotka z tancovačky. {jm2} se na ní směje. {jm} ukazuje vedle: „To je babička. Ještě bez brýlí.“'],
    o: [
      V('Dát fotku do rámu', 'okno2', { t: 'Visí nad stolem. Večer se u ní vypráví.', v: 26, nal: 0.4, z: 'babičku znali oba' }),
      V('Nechat je o samotě', 'quiet', { t: 'Za dveřmi se zkoušel valčík.', v: 22, z: 'babičku znali oba' })
    ]
  },
  {
    id: 'hlidka',
    stav: ['znami', 'pratele', 'spor'],
    ic: 'moon',
    w: 6,
    t: ['Po noční hlídce {jm} mlčí a {jm2} taky. Něco si řekli.'],
    o: [
      V('Neptat se', 'quiet', { t: 'Večer si vzali další hlídku. Zase spolu.', v: 9, z: 'společná hlídka' }),
      V('Zeptat se', 'talk', { t: '„Každý něco nesl. Teď to neseme dva.“', v: 6, rys: 1, z: 'společná hlídka' })
    ]
  },
  // ——— podle povahy ———
  {
    id: 'pijan',
    rys: 'opilec',
    stav: VSECHNY,
    ic: 'vodka',
    w: 12,
    t: ['{jm} usíná na schodech s prázdnou lahví. {jm2} stojí opodál s dekou i s bačkorou.'],
    o: [
      V('Vzít deku', 'latka', { t: 'Ráno byla deka složená a na ní omluva z krajíce.', v: 12, z: 'deka na schodech' }),
      V('Vzít bačkoru', 'boots', { t: 'Plesk. Smál se i ten na schodech.', v: 5, nal: 0.2 }),
      V('Schovat zbylé lahve', 'zamek', { t: 'Tři dny ticho. Čtvrtý den: „Díky.“', v: 9, ver1: -4, ver2: 5, z: 'schované lahve' })
    ]
  },
  {
    id: 'modlitba',
    rys: 'pobozny',
    stav: VSECHNY,
    ic: 'svicka',
    w: 11,
    t: ['{jm} zapaluje svíčku za ty, co nedošli. {jm2} se zastaví ve dveřích.'],
    o: [
      V(
        'Přidat druhou svíčku',
        'svicka',
        { t: 'Dvě světýlka. A tři lidé, kteří chvíli nespěchají.', v: 14, ver1: 6, ver2: 3, z: 'svíčka za ty druhé' },
        { da: [['svicka', 1]] }
      ),
      V('Nechat pootevřeno', 'door', { t: '{jm2} vejde. Neříkají nic. Je to hodně.', v: 10, z: 'svíčka za ty druhé' })
    ]
  },
  {
    id: 'vtip',
    rys: 'vtipalek',
    stav: VSECHNY,
    ic: 'face',
    w: 11,
    t: ['V čajníku plave plastová moucha. {jm} se dusí smíchy. {jm2} má prázdný hrnek.'],
    o: [
      V(
        'Smát se taky',
        'heart',
        { t: 'Odplata přišla v noci: bota plná sněhu.', v: 10, nal: 0.4, z: 'moucha v čajníku' },
        { p: 74, no: { t: '„To byl poslední čaj.“ Nikdo se nesměje.', v: -9, z: 'moucha v čajníku' } }
      ),
      V('Uvařit nový', 'tea', { t: 'Druhý hrnek je bez mouchy. Zkontrolovali to třikrát.', v: 9 }, { dar: 1, da: [['caj', 1]] })
    ]
  },
  {
    id: 'pohadka',
    rys: 'upovidany',
    stav: VSECHNY,
    ic: 'talk',
    w: 10,
    t: ['{jm} mluví už druhou hodinu. {jm2} si do uší cpe chleba.'],
    o: [
      V('Zeptat se na konec', 'book', { t: 'Konec byl krásný. {jm2} vytahuje chleba a chce další díl.', v: 13, h: 1, z: 'příběh na dvě hodiny' }),
      V('Dát hlasu práci u rádia', 'radio', { t: 'Mluví do éteru. Někdo tam venku se poprvé usmál.', v: 5, ver1: 6 })
    ]
  },
  {
    id: 'karty2',
    rys: 'hrac',
    stav: VSECHNY,
    ic: 'karty',
    w: 11,
    t: ['{jm} prohrál{|a} botu. {jm2} má teď tři a neví, co s tou třetí.'],
    o: [
      V(
        'Vyhrát ji zpátky',
        'dice',
        { t: 'Bota je doma. {jm} líbá podrážku.', v: 12, ver1: 6, z: 'prohraná bota' },
        { p: 55, no: { t: 'Teď jsou boty čtyři.', v: 3 } }
      ),
      V('Vyměnit za cigarety', 'cig', { t: 'Obchod je obchod. Bota je na noze.', v: 8 }, { dar: 1, da: [['cigarety', 2]] }),
      V('Hra je hra', 'karty', { t: '{jm} chodí po schodech a každý druhý krok pleskne.', v: -6, nal: 0.2 })
    ]
  },
  {
    id: 'poradek',
    rys: 'pedant',
    stav: VSECHNY,
    ic: 'rule',
    w: 11,
    t: ['{jm} srovnal{|a} všechny plechovky podle abecedy. {jm2} bere jednu z prostředka.'],
    o: [
      V('Vrátit ji na místo', 'crate', { t: 'Srovnáno. Oba si oddychli, každý z jiného důvodu.', v: 6, ver1: 4 }),
      V(
        'Přejmenovat ji',
        'papir',
        { t: 'Na štítku je teď „Prostřední“. Geniální.', v: 13, z: 'plechovky podle abecedy' },
        { p: 66, no: { t: 'To už nebyla abeceda. To byl útok.', v: -8 } }
      )
    ]
  },
  {
    id: 'kridla',
    rys: 'blazen',
    stav: VSECHNY,
    ic: 'dark',
    w: 11,
    t: ['{jm} mluví s radiátorem. {jm2} se zeptá, co říká. A opravdu čeká na odpověď.'],
    o: [
      V('Taky poslouchat', 'ear', { t: 'Bublalo to v něm. Možná to něco znamenalo.', v: 13, z: 'co říkal radiátor' }),
      V('Odvzdušnit radiátor', 'wrench', { t: 'Zmlkl. {jm} se na tebe dívá jako na vraha.', v: 3, ver1: -5 })
    ]
  },
  {
    id: 'hrdina2',
    rys: 'hrdina',
    stav: VSECHNY,
    ic: 'shield',
    w: 10,
    t: ['{jm} chce na střechu pro anténu. Fouká jako blázen. {jm2} drží provaz a kleje.'],
    o: [
      V('Jistit ve třech', 'rope', { t: 'Anténa je dole. Kolena se klepou až teď.', v: 15, dovp: 3, z: 'provaz na střeše' }),
      V('Zakázat to', 'x', { t: '{jm} mlčí. {jm2} potichu děkuje.', v: 2, ver1: -4, ver2: 6 })
    ]
  },
  {
    id: 'zlodej2',
    rys: 'dlouhoprsty',
    stav: VSECHNY,
    ic: 'hand',
    w: 12,
    t: ['{jm2} hledá hodinky po tátovi. {jm} se dívá do stropu.'],
    o: [
      V(
        'Počkat do rána',
        'moon',
        { t: 'Ráno ležely na stole. Natažené a vyleštěné.', v: 10, ver1: 6, z: 'hodinky na stole' },
        { p: 62, no: { t: 'Ráno tam nebylo nic.', v: -14, ver2: -5, z: 'ztracené hodinky' } }
      ),
      V('Říct to nahlas', 'talk', { t: 'Hodinky přistály na stole. Omluva ne.', v: -7, rys: 1, z: 'ztracené hodinky' })
    ]
  },
  {
    id: 'polevka',
    rys: 'kuchar',
    stav: VSECHNY,
    ic: 'pot',
    w: 10,
    t: ['{jm} vaří a nikoho nepustí k hrnci. {jm2} ochutnává prstem. Je z toho aféra.'],
    o: [
      V('Rozsoudit lžící', 'food', { t: 'Chybí sůl. Oba měli pravdu. Oba jsou nesnesitelní.', v: 11, nal: 0.3, food: 8, z: 'aféra u hrnce' }),
      V('Vyhnat všechny', 'fist', { t: 'Oběd byl výborný a tichý.', v: -2, ver1: 5 })
    ]
  },
  // ——— všední chvíle ———
  {
    id: 'rukavice',
    stav: ZNAMI,
    ic: 'warm',
    w: 7,
    t: ['{jm} má jednu rukavici, {jm2} taky. Obě levé.'],
    o: [
      V('Ušít dvě pravé', 'latka', { t: 'Jedna je zelená. Nikomu to nevadí.', v: 13, z: 'dvě levé rukavice' }, { da: [['latka', 1]] }),
      V('Střídat po hodině', 'clock', { t: 'Hlídají čas přesněji než nádražní hodiny.', v: 8, z: 'dvě levé rukavice' })
    ]
  },
  {
    id: 'strihani',
    stav: ['znami', 'pratele', 'par'],
    ic: 'face',
    w: 7,
    t: ['{jm} stříhá, {jm2} drží zrcadlo a dělá, že je to dobré. Není.'],
    o: [
      V('Pochválit', 'star', { t: 'Smích až na dvůr. Příště zase.', v: 9, nal: 0.3, z: 'účes od kamaráda' }),
      V('Dorovnat to', 'knife', { t: 'Teď je to krátké. Ale rovné.', v: 7 }, { p: 60, no: { t: 'Teď je to krátké.', v: 4, nal: 0.2 } })
    ]
  },
  {
    id: 'snih',
    snih: 1,
    stav: ['znami', 'pratele', 'par', 'spor'],
    ic: 'snow',
    w: 8,
    t: ['Sněhová koule. Pak druhá. {jm} se kryje za sudem, {jm2} láduje.'],
    o: [
      V('Přidat se', 'fist', { t: 'Bitva o dvůr skončila remízou a mokrými ponožkami.', v: 13, nal: 0.4, warm: -6, z: 'bitva o dvůr' }),
      V('Krýt slabší stranu', 'shield', { t: 'Vyhráli jste. Sud ne.', v: 9, ver1: 4 })
    ]
  },
  {
    id: 'dopis2',
    stav: ['znami', 'pratele'],
    ic: 'dopis',
    w: 6,
    t: ['{jm} píše dopis na adresu, která už není. {jm2} podává známku.'],
    o: [
      V('Vhodit do schránky', 'dopis', { t: 'Víko klaplo. Některé věci se prostě mají odeslat.', v: 14, z: 'dopis na starou adresu' }),
      V('Uložit k ostatním', 'chest', { t: 'Krabice od bot je skoro plná.', v: 9, z: 'dopis na starou adresu' })
    ]
  },
  // ——— spory ———
  {
    id: 'povaha',
    stav: ['znami', 'spor'],
    smir: 1,
    ic: 'broken',
    w: 12,
    t: ['{jm} a {jm2} si nesednou. Dneska kvůli hrnku.', '„S tímhle člověkem já nejím,“ říká {jm}. {jm2} si bere druhou porci.'],
    o: [
      V(
        'Posadit je k sobě',
        'talk',
        { t: 'Tři hodiny. Pak si podali ruku. Skoro.', v: 16, h: 1, z: 'usmíření' },
        { p: 48, m: 'talk', no: { t: 'Skončilo to rozbitým hrnkem.', v: -10, z: 'hádka' } }
      ),
      V('Dát každému jinou práci', 'swap', { t: 'Potkávají se jen na schodech. Stačí to.', v: 4 }),
      V('Dát za pravdu jednomu', 'scales', { t: '{jm} má co chtěl. {jm2} si to pamatuje.', v: -9, ver1: 7, ver2: -7, z: 'křivda' })
    ]
  },
  {
    id: 'pest',
    stav: ZLE,
    ic: 'fist',
    w: 10,
    t: ['Rána. Židle. Další rána. {jm} a {jm2} se perou na chodbě.'],
    o: [
      V(
        'Vběhnout mezi ně',
        'body',
        { t: 'Každého za jeden límec. Dost.', v: 8, z: 'rvačka' },
        { p: 58, m: 'melee', no: { t: 'Loket ti přistál v oku.', hp: -9, v: -3, z: 'rvačka' } }
      ),
      V('Kbelík ledové vody', 'vedro', { t: 'Stojí, kape z nich a smějí se jako blázni.', v: 14, z: 'kbelík vody' }),
      V(
        'Ať se vybouří',
        'eye',
        { t: 'Potom seděli na schodech a dělili se o cigaretu.', v: 24, lezi: [1, 10], z: 'poctivá rvačka' },
        { p: 42, no: { t: 'Tohle už nebyla rvačka. Tohle bylo zlé.', v: -18, lezi: [2, 30], z: 'zlá rvačka' } }
      )
    ]
  },
  {
    id: 'cigarety',
    stav: ['spor', 'nepratele', 'znami'],
    ic: 'cig',
    w: 7,
    t: ['Zmizely cigarety. {jm} ukazuje na dveře, za kterými spí {jm2}.'],
    o: [
      V(
        'Prohledat pokoj',
        'search',
        { t: 'Jsou za radiátorem. Spadly. {jm} se omlouvá, {jm2} kouří.', v: 13, z: 'cigarety za radiátorem' },
        { p: 62, m: 'find', no: { t: 'Nic. Teď se zlobí oba.', v: -8, z: 'krádež, která nebyla' } }
      ),
      V('Dát svoje', 'gift', { t: 'Krabička uprostřed stolu. Klid.', v: 9, ver1: 4 }, { da: [['cigarety', 3]] }),
      V('Věřit obvinění', 'badge', { t: '{jm2} mlčí. To je horší než křik.', v: -14, ver2: -10, z: 'křivé obvinění' })
    ]
  },
  {
    id: 'cara',
    stav: ZLE,
    ic: 'rule',
    w: 6,
    t: ['Uprostřed místnosti je křídou čára. {jm} vlevo, {jm2} vpravo. Kamna stojí přesně na ní.'],
    o: [
      V('Poslat je pro dřevo', 'wood', { t: 'Jedna pila, dva konce. Jinak to nešlo.', v: 16, skl: [['drevo', 6]], h: 2, z: 'jedna pila' }),
      V(
        'Smazat čáru',
        'hand',
        { t: 'Za hodinu tam byla znovu. Ale křivá, od smíchu.', v: 11 },
        { p: 50, m: 'talk', no: { t: 'Za hodinu tam byla znovu. Tlustší.', v: -7 } }
      ),
      V('Čára je dobrý nápad', 'check', { t: 'Aspoň je ticho.', v: -5, nal: -0.2 })
    ]
  },
  {
    id: 'jaaneboon',
    stav: ['nepratele'],
    ic: 'exit',
    w: 14,
    do: -48,
    t: ['Sbalený kufr u dveří. „{jm}, nebo já,“ říká {jm2}.'],
    o: [
      V(
        'Zůstanou oba',
        'fist',
        { t: 'Kufr se vrátil pod postel. Podali si ruce, bez očí.', v: 30, z: 'kufr u dveří' },
        { p: 40, m: 'talk', no: { t: 'Dveře. Kroky. Sníh.', pryc: 2, nal: -0.6 } }
      ),
      V('Ať jde {jm}', 'exit', { t: '{jm} se neotočil{|a}.', pryc: 1, ver2: 12, nal: -0.4 }),
      V('Šťastnou cestu', 'kompas', { t: '{jm2} jde a nebouchá dveřmi.', pryc: 2, ver1: 8, nal: -0.4 })
    ]
  },
  // ——— přátelé ———
  {
    id: 'futro',
    stav: ['pratele'],
    ic: 'nail',
    w: 6,
    jednou: 1,
    t: ['Ve futrech jsou vyryté dvě čárky. {jm} a {jm2} se měří. Rozdíl dva centimetry a hodně řečí.'],
    o: [
      V('Přidat svou čárku', 'rule', { t: 'Tři čárky. Barák vás přežije.', v: 10, nal: 0.4, ver1: 4, ver2: 4, z: 'čárky ve futrech' }),
      V('Rozsoudit to', 'scales', { t: '„Stejně.“ Oba jsou uražení. Aspoň jednou za stejnou věc.', v: 8 })
    ]
  },
  {
    id: 'cokolada',
    stav: ['pratele', 'par'],
    ic: 'gift',
    w: 6,
    t: ['Na polštáři leží kousek čokolády. {jm2} se ptá, od koho je. {jm} usilovně zametá.'],
    o: [
      V('Neprozradit', 'quiet', { t: 'Zametá i podruhé. Podlaha se leskne.', v: 11, z: 'čokoláda na polštáři' }),
      V('Prozradit', 'talk', { t: 'Smáli se všichni kromě koštěte.', v: 9, nal: 0.3, z: 'čokoláda na polštáři' })
    ]
  },
  {
    id: 'prisaha',
    stav: ['pratele'],
    od: 72,
    ic: 'flask',
    w: 6,
    jednou: 1,
    t: ['{jm} a {jm2} stojí nad jednou skleničkou. „Kdyby něco, ten druhý dojde za oba.“'],
    o: [
      V('Nalít si taky', 'vodka', { t: 'Tři sklenky, jedna přísaha.', v: 14, ver1: 8, ver2: 8, z: 'přísaha' }, { da: [['vodka', 1]] }),
      V('Být svědkem', 'eye', { t: 'Nikdo to nezapsal. Není třeba.', v: 12, ver1: 4, ver2: 4, z: 'přísaha' })
    ]
  },
  // ——— láska ———
  {
    id: 'valcik',
    stav: ['pratele'],
    laska: 1,
    ic: 'radio',
    w: 16,
    t: ['Z rádia jde valčík. {jm} a {jm2} tančí mezi bednami a nikoho nevidí.'],
    o: [
      V('Zesílit', 'sound', { t: 'Hráli ještě tři. Pak už rádio nikdo neposlouchal.', v: 18, par: 1, nal: 0.4, z: 'valčík mezi bednami' }),
      V('Zavřít dveře zvenku', 'door', { t: 'Ráno pijí čaj z jednoho hrnku.', v: 16, par: 1, z: 'valčík mezi bednami' }),
      V('Vypnout to', 'mute', { t: 'Ticho. Každý kouká jinam.', v: -16, nal: -0.4, z: 'vypnutý valčík' })
    ]
  },
  {
    id: 'papirek',
    stav: ['pratele'],
    laska: 1,
    ic: 'dopis',
    w: 14,
    t: ['{jm} ti strčí do kapsy složený papír. „Dej to dál. Však víš komu.“'],
    o: [
      V('Doručit', 'hand', { t: '{jm2} čte a nedýchá. Pak běží po schodech.', v: 20, par: 1, z: 'složený papír' }),
      V(
        'Ať to řekne nahlas',
        'talk',
        { t: 'Řečeno. Koktavě, ale řečeno.', v: 24, par: 1, z: 'vyznání' },
        { p: 62, no: { t: 'Slova došla v půlce schodů.', v: -4 } }
      ),
      V('Přečíst si to', 'eye', { t: 'Bylo to krásné. A teď to víš ty místo toho druhého.', v: -8, ver1: -12, ver2: -6 })
    ]
  },
  {
    id: 'hvezdy',
    stav: ['par', 'manzele'],
    ic: 'star',
    w: 5,
    t: ['Na střeše sedí {jm} a {jm2} pod jednou dekou. Počítají světla dole.'],
    o: [
      V(
        'Přinést jim čaj',
        'tea',
        { t: 'Posunuli se. Pod deku se vejdou tři.', v: 6, ver1: 5, ver2: 5, nal: 0.3, z: 'světla ze střechy' },
        { da: [['caj', 1]] }
      ),
      V('Neplašit je', 'quiet', { t: 'Napočítali jich víc než včera.', v: 6, z: 'světla ze střechy' })
    ]
  },
  {
    id: 'stesk',
    stav: ['par', 'manzele'],
    dal: 1,
    ic: 'broken',
    w: 22,
    t: ['{jm} kouká k domovu. {jm2} je tam, ne tady.'],
    o: [
      V('Poslat domů', 'home', { t: 'Batoh je sbalený od včerejška.', v: 8, domu: 1, ver1: 8 }),
      V('Slíbit, že už brzy', 'talk', { t: '„Dobře. Ale brzy.“', v: -4, ver1: 2 }),
      V('Zavolat přes rádio', 'radio', { t: 'Šum, praskot a jedno slovo. Stačilo.', v: 9, nal: 0.2, z: 'hlas z domova' }, { da: [['baterie', 1]] })
    ]
  },
  {
    id: 'hadka2',
    stav: ['par', 'manzele'],
    ic: 'broken',
    w: 4,
    t: ['Letí talíř. Naštěstí plechový. {jm} křičí, {jm2} křičí taky a nikdo neví proč.'],
    o: [
      V(
        'Chytit druhý talíř',
        'hand',
        { t: 'Ozvalo se jen „pardon“. Dvakrát.', v: 5 },
        { p: 65, no: { t: 'Vedle. Ale rozesmálo je to.', v: 2, hp: -2 } }
      ),
      V('Vyjít na vzduch s jedním', 'walk', { t: '„Asi mám hlad.“ Tak to bylo celé.', v: 7, h: 1 }),
      V('Počkat za dveřmi', 'door', { t: 'Za chvíli je ticho. Pak smích.', v: 1 })
    ]
  },
  {
    id: 'kufry',
    stav: ['par'],
    do: 76,
    ic: 'kufr',
    w: 26,
    t: ['Dva kufry, dvoje dveře. {jm} a {jm2} si dělí hrnky.'],
    o: [
      V(
        'Vzít jeden hrnek a nalít',
        'tea',
        { t: 'Pili z jednoho. Kufry zůstaly prázdné.', v: 24, z: 'jeden hrnek' },
        { p: 46, m: 'talk', no: { t: 'Čaj vystydl. Hrnky jsou rozdělené.', rozchod: 1, v: -20, nal: -0.5, z: 'rozchod' } }
      ),
      V('Nechat je jít', 'broken', { t: 'Každý má tři hrnky a nikdo žízeň.', rozchod: 1, v: -12, nal: -0.3, z: 'rozchod' })
    ]
  },
  {
    id: 'prsten',
    stav: ['par'],
    od: 78,
    kde: 'doma',
    ic: 'prsten',
    w: 26,
    t: ['{jm} zavře dveře a šeptá: „{jm2}. A já. Navždycky. Jenže nemám prsten.“'],
    o: [
      V(
        'Obětovat zlaté hodinky',
        'prsten',
        { t: 'Z pouzdra je prsten. „Ano,“ slyší celý barák.', svatba: 2, v: 14, ver1: 15, ver2: 8, z: 'zlatý prsten' },
        { dar: 1, da: [['hodinky', 1]] }
      ),
      V(
        'Vysoustružit z matky',
        'gear',
        { t: 'Ocelový. Nezreziví. „Ano.“', svatba: 2, v: 14, ver1: 10, h: 2, z: 'prsten z matky' },
        { da: [['soucastky', 2]] }
      ),
      V('Ještě počkat', 'clock', { t: 'Přikývne. Dveře zavře o něco hlasitěji.', v: -5 })
    ]
  },
  {
    id: 'svatba',
    stav: ['par'],
    kde: 'doma',
    kdy: 'svatba',
    ic: 'prsten',
    w: 99,
    t: ['Celý dvůr je vzhůru. {jm} a {jm2} stojí na schodech a nevědí, co s rukama.'],
    o: [
      V(
        'Vystrojit hostinu',
        'food',
        { t: 'Hořko! Hořko!', v: 20, nal: 1.6, ver1: 15, ver2: 15, z: 'svatba' },
        { jid: 8, dar: 1, da: [['vodka', 2]] }
      ),
      V('Chléb a sůl', 'chleb', { t: 'Hořko! Hořko!', v: 18, nal: 1, ver1: 9, ver2: 9, z: 'svatba' }, { jid: 2 }),
      V('Jen světla a hudbu', 'music', { t: 'Hořko! Hořko!', v: 16, nal: 0.7, ver1: 6, ver2: 6, z: 'svatba' })
    ]
  },
  {
    id: 'dite',
    stav: ['manzele'],
    kde: 'doma',
    kdy: 'dite',
    jednou: 1,
    ic: 'baby',
    w: 99,
    t: ['V noci se domem rozlehl křik. Tenký, zlostný, nový. {jm} a {jm2} se smějí a brečí. „Jak se bude jmenovat?“'],
    o: [
      V('Naděžda', 'heart', {
        t: 'Naděje. V celém domě se nahlas nemluví. Zato se svítí.',
        dite: 'Naděžda',
        nal: 2,
        ver1: 20,
        ver2: 20,
        v: 10,
        z: 'narodila se Naděžda'
      }),
      V('Jurij', 'raketa', { t: 'Po tom, co se smál z oběžné dráhy.', dite: 'Jurij', nal: 2, ver1: 20, ver2: 20, v: 10, z: 'narodil se Jurij' }),
      V('Zarja', 'sun', { t: 'Záře. Přesně to teď potřebujeme.', dite: 'Zarja', nal: 2, ver1: 20, ver2: 20, v: 10, z: 'narodila se Zarja' })
    ]
  }
];
/** Co si řeknou v boji. */
export const VYKRIK: Record<string, string[]> = {
  kryje: ['Kryju tě!', 'Za mnou!', 'Mám tě!'],
  obvaze: ['Drž se.', 'Nehýbej se.', 'Tohle přežiješ.'],
  zuri: ['Ne!', 'Za tohle zaplatíte!', 'Vstaň! Vstávej!'],
  spor: ['Uhni!', 'Pleteš se mi!', 'Koukej na sebe!']
};
