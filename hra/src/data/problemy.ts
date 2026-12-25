// POZOR, PROZRAZUJE: co se může pokazit ve městech a tři cesty, jak to spravit. Nikdy z toho nic nepsat do popisů ani do chatu.
import type { Cislo5 } from './moc';
import type { Dov } from './postava';
export interface Problem {
  id: string;
  /** které číslo města to stahuje */ co: Cislo5;
  ic: string;
  cs: string;
  t: string;
  /** kdy a kde: období, kraje, štítky města */ ob?: number[];
  kr?: string[];
  tag?: string[];
  /** silou: [co udělat, kdo tam čeká, kolik jich je, jak to dopadlo] */ sila: [string, string, number, string];
  /** obchodem: [co udělat, zboží nebo ₽, jak to dopadlo] */ obchod: [string, [string, number][] | number, string];
  /** technikou: [co udělat, z čeho, dovednost, kolik jí je třeba, jak to dopadlo] */ tech: [string, [string, number][], Dov, number, string];
  /** co po tom ve městě zůstane */ prop?: string;
}
const co = (s: string) => s.split(' ').map(x => [x.split(':')[0], +(x.split(':')[1] || 1)] as [string, number]);
type Kdy = Partial<Pick<Problem, 'ob' | 'kr' | 'tag'>>;
const P = (
  id: string,
  c: Cislo5,
  ic: string,
  cs: string,
  t: string,
  s: [string, string, number, string],
  o: [string, string | number, string],
  q: [string, string, Dov, number, string],
  prop?: string,
  kdy: Kdy = {}
): Problem => ({
  id,
  co: c,
  ic,
  cs,
  t,
  sila: s,
  obchod: [o[0], typeof o[1] === 'number' ? o[1] : co(o[1]), o[2]],
  tech: [q[0], co(q[1]), q[2], q[3], q[4]],
  prop,
  ...kdy
});
export const PROBLEMY: Problem[] = [
  // ——— jídlo ———
  P(
    'fronta',
    'jidlo',
    'chleb',
    'Fronta na chleba',
    'Stojí od čtyř ráno. Chleba došel v pět.',
    ['Rozehnat překupníky', 'gopnik', 3, 'Překupníci teď stojí ve frontě.'],
    ['Dovézt mouku', 'mouka:12', 'Peče se. Voní to až k nádraží.'],
    ['Opravit pekárnu', 'trubka:3 soucastky:6', 'mec', 20, 'Pec zase hřeje. Bez příkazu shora.'],
    'kiosek'
  ),
  P(
    'krysy',
    'jidlo',
    'krysa',
    'Krysy ve skladu',
    'Sežraly i hlášení o krysách.',
    ['Jít tam s baterkou', 'krysa', 6, 'Ticho. Jen kočky jsou uražené.'],
    ['Koupit kočky', 80, 'Dvanáct koček. Pravidla určují ony.'],
    ['Oplechovat sklad', 'ocel:5 drat:4', 'mec', 15, 'Skrz plech se neprokoušou. Zatím.'],
    'kontejner'
  ),
  P(
    'dodavka',
    'jidlo',
    'nemoc',
    'Zelená konzerva',
    'Celý blok má stejnou barvu jako ona.',
    ['Najít dodavatele', 'paserak', 2, 'Snědl vlastní zboží. Celou bednu.'],
    ['Rozdat léky', 'lekarnicka:3', 'Už jsou zase jen bledí.'],
    ['Postavit udírnu', 'cihly:10 drevo:12', 'var', 25, 'Celé město je cítit uzeným.'],
    'susak_ryb'
  ),
  P(
    'zahony',
    'jidlo',
    'lopata',
    'Kdo krade brambory',
    'Záhony jsou prázdné a nikdo nic neviděl.',
    ['Hlídat v noci', 'lupic', 3, 'Viděl jsi všechno. Oni taky.'],
    ['Rozdat sadbu', 'brambory:16', 'Na jaře to vyroste. Prý.'],
    ['Postavit skleník', 'sklo:10 prkna:10', 'var', 20, 'Rajče v lednu. Fronta na dívání.'],
    'sklenik'
  ),
  P(
    'mlyn',
    'jidlo',
    'mill',
    'Mlýn stojí',
    'Obilí je. Mouka ne. Mlynář je na rybách.',
    ['Přivést mlynáře', 'rvac', 2, 'Mele. A nadává do rytmu.'],
    ['Přeplatit mlynáře', 110, 'Za tuhle cenu mele i v noci.'],
    ['Dát nový řemen', 'guma:4 lozisko:2', 'mec', 25, 'Točí se. Mlynář není potřeba.'],
    'pytle_obili'
  ),
  P(
    'kolchoz',
    'jidlo',
    'klas',
    'Kolchoz nedodává',
    'Předseda chce sůl. A trochu respektu.',
    ['Vysvětlit mu to', 'rvac', 3, 'Respekt má teď hlavně on.'],
    ['Poslat sůl', 'sul:12', 'Přijely tři vozy a zelí navíc.'],
    ['Opravit jim traktor', 'soucastky:8 ropa:6', 'mec', 22, 'Traktor jede. Předseda pláče štěstím.'],
    'traktor'
  ),
  P(
    'led_ryby',
    'jidlo',
    'ryby',
    'Rybáři na kře',
    'Kra odplula. Ryby zůstaly s nimi.',
    ['Přetlačit se s medvědem', 'medved', 1, 'Rybáři tleskají. Medvěd ne.'],
    ['Půjčit loď', 'ropa:12', 'Vrátili se. Kru si nechali.'],
    ['Hodit jim lano', 'lano:3', 'tic', 20, 'Přitáhli jste je i s krou.'],
    'site',
    { ob: [1], tag: ['pristav'] }
  ),
  P(
    'sucho',
    'jidlo',
    'pousta',
    'Suchá pole',
    'Zem má praskliny jak starý talíř.',
    ['Zabrat cizí stavidlo', 'basmac', 3, 'Voda teče. Soused kleje.'],
    ['Dovézt obilí', 'obili:24', 'Pytle vykládali i starostové.'],
    ['Vykopat zavlažování', 'trubka:8 lopatka:2', 'mec', 25, 'První kapka. Pak potopa radosti.'],
    'pumpa',
    { ob: [2], kr: ['asie', 'kazach', 'jih', 'povolzi'] }
  ),
  // ——— teplo ———
  P(
    'kotel',
    'teplo',
    'kotel',
    'Kotelna praskla',
    'Z radiátorů teče hněď a pak nic.',
    ['Vyhnat topiče v rukojmí', 'havir', 2, 'Topič byl jeden z nich.'],
    ['Dovézt uhlí', 'uhli:24', 'Topí se v sudech. Je to skoro romantické.'],
    ['Svařit kotel', 'trubka:5 ocel:4', 'mec', 30, 'Drží. Nikdo nesmí kýchnout.'],
    'teplovod',
    { ob: [0, 1, 3] }
  ),
  P(
    'okna',
    'teplo',
    'window',
    'Okna bez skel',
    'Záclony vlají dovnitř.',
    ['Vzít okna skladníkovi', 'lupic', 3, 'Skladník teď bydlí v průvanu.'],
    ['Rozdat látku', 'latka:14', 'Barák vypadá jako vor.'],
    ['Zatlouct okna', 'prkna:16 hrebiky:14', 'mec', 10, 'Tma, ale teplá.'],
    'klady',
    { ob: [0, 3] }
  ),
  P(
    'park',
    'teplo',
    'les',
    'Park mizí',
    'V kamnech skončila i lavička.',
    ['Hlídat stromy', 'gopnik', 2, 'Strom ti nepoděkuje. Pes ano.'],
    ['Dovézt dřevo', 'drevo:26', 'Park slaví. Mlčky, jako vždy.'],
    ['Vyvést teplo z dílen', 'trubka:6', 'mec', 25, 'Lavička se vrátila. Sama.'],
    'lavicka',
    { ob: [0, 1, 3] }
  ),
  P(
    'vagony',
    'teplo',
    'vlak',
    'Uhlí jede jinam',
    'Vagony projely. Ani nezpomalily.',
    ['Zastavit vlak', 'ostraha', 3, 'Strojvedoucí byl rád za společnost.'],
    ['Přeplatit je', 170, 'Vagony couvají. Už potřetí.'],
    ['Přehodit výhybku', 'soucastky:4', 'tic', 25, 'Nikdo neví proč. Vlak je tu.'],
    'uhelny_vozik'
  ),
  P(
    'klicnik',
    'teplo',
    'keys',
    'Topič šel do penze',
    'Klíč od kotelny vzal s sebou.',
    ['Dojít pro klíč', 'najemnik', 2, 'Dal ho. I s kotletou.'],
    ['Přidat k penzi', 'vodka:5', 'Vrátil klíč a zůstal topit.'],
    ['Vypilovat nový', 'ocel:2 srot:4', 'tic', 25, 'Pasuje. I do sousedova sklepa.'],
    'sachy'
  ),
  P(
    'chripka',
    'teplo',
    'nemoc',
    'Chřipka',
    'Půl města kašle. Druhá půl leží.',
    ['Vyhnat mastičkáře', 'chemik', 1, 'Jeho elixír svítí. Nikdo ho nepije.'],
    ['Rozdat prášky', 'prasky:10', 'Kašle už jen vrátný. Ze zvyku.'],
    ['Uvařit bylinky', 'bylinky:8 med:1', 'lec', 25, 'Hořké. Proto to pomohlo.'],
    'stan',
    { ob: [0, 1] }
  ),
  P(
    'motory',
    'teplo',
    'cold',
    'Motory zamrzly',
    'Řidiči pod nimi pálí ohně. Špatný nápad.',
    ['Zabrat vytápěnou garáž', 'rvac', 3, 'Garáž je tvoje. Kamna taky.'],
    ['Dovézt naftu', 'ropa:18', 'Běží. Už se nikdy nevypnou.'],
    ['Vyhřívat vany', 'petrolejka:2 plyn:1', 'mec', 28, 'Šoféři ti salutují pletenou rukavicí.'],
    'sudy_nafty',
    { ob: [0], kr: ['jakut', 'sever', 'vsibir', 'zsibir'] }
  ),
  P(
    'halda',
    'teplo',
    'fire',
    'Hoří halda',
    'Topí zadarmo. Jen celé město kašle.',
    ['Vyhnat paliče', 'metac', 2, 'Zápalky jim zůstaly. Mokré.'],
    ['Zaplatit hasiče', 130, 'Přijeli i se stříkačkou z muzea.'],
    ['Udusit ji hlínou', 'lopatka:3 cement:8', 'mec', 18, 'Kouří už jen lidé.'],
    'hromada_uhli',
    { tag: ['uhli', 'ocel'] }
  ),
  // ——— proud ———
  P(
    'trafo',
    'proud',
    'fire',
    'Trafo hoří',
    'Ulice je tmavá a trochu modrá.',
    ['Chytit zloděje mědi', 'lupic', 3, 'Měděný drát měli kolem krku.'],
    ['Dovézt kabely', 'kabel:4', 'Svítí. Jen semafor bliká morseovku.'],
    ['Převinout cívky', 'cu:8', 'mec', 30, 'Bzučí čistě. Skoro melodie.'],
    'lampa_ulice'
  ),
  P(
    'odber',
    'proud',
    'zkrat',
    'Černý odběr',
    'Někdo topí deseti vařiči. Zdarma.',
    ['Najít ten byt', 'gopnik', 3, 'Měli tam i saunu.'],
    ['Zlevnit proud', 120, 'Najednou platí všichni. I mrtvé duše.'],
    ['Osadit hodiny', 'soucastky:8 drat:5', 'mec', 20, 'Hodiny běží. Účty taky.'],
    'sloup'
  ),
  P(
    'zarovky',
    'proud',
    'bulb',
    'Došly žárovky',
    'V paneláku svítí jedna. Střídají se.',
    ['Najít překupníka', 'maroder', 2, 'Měl jich plnou vanu.'],
    ['Dovézt žárovky', 'zarovka:6', 'Svítí i ve výtahu. Nejezdí, ale svítí.'],
    ['Vyrobit je', 'sklo:8 drat:6', 'mec', 35, 'Trochu bručí. Světlo je světlo.'],
    'lampa_ulice'
  ),
  P(
    'vedeni',
    'proud',
    'sloup',
    'Vedení spadlo',
    'Drát leží přes silnici a prská.',
    ['Odehnat vlky od party', 'vlk', 4, 'Opraváři slezli ze sloupu.'],
    ['Dovézt měď', 'cu:10', 'Visí. Vrány už zkoušejí.'],
    ['Vztyčit sloupy', 'drevo:14 drat:8', 'mec', 16, 'Stojí skoro rovně. Skoro.'],
    'sloup',
    { ob: [0, 1, 3] }
  ),
  P(
    'pocitac',
    'proud',
    'chip',
    'Počítač vypnul město',
    'Zapomněl heslo. Nebo se urazil.',
    ['Vyrazit dveře velína', 'plechovy', 1, 'Vypínač byl za dveřmi.'],
    ['Zaplatit programátora', 200, 'Heslo bylo 1234. Dal si za ně tři dny.'],
    ['Vyměnit mu paměť', 'cip:1 elektronka:6', 'mec', 40, 'Omluvil se. Písemně, na deset metrů.'],
    'antena_talir',
    { tag: ['velkomesto', 'jadro', 'armada', 'vesmir'] }
  ),
  P(
    'nafta_dosla',
    'proud',
    'ropa',
    'Agregát je suchý',
    'Nemocnice jede na svíčky a odvahu.',
    ['Vzít naftu vojákům', 'vojak', 2, 'Kanystry měly ještě plombu.'],
    ['Dovézt naftu', 'ropa:16', 'První světlo: operační sál. Potlesk.'],
    ['Přepojit na baterie', 'aku:1 kabel:2', 'mec', 28, 'Tiché světlo. Sestry šeptají.'],
    'cisterna'
  ),
  // ——— lidé ———
  P(
    'odchod',
    'lide',
    'exit',
    'Lidé odcházejí',
    'Dveře nezamykají. Stejně není co.',
    ['Zastavit převaděče', 'paserak', 3, 'Měli fotky města, které neexistuje.'],
    ['Rozdat příděly', 'tusonka:10', 'Kufry šly zase pod postel.'],
    ['Opravit prázdné byty', 'prkna:14 cement:6', 'mec', 15, 'Přistěhovali se i ti, co neodešli.'],
    'houpacka'
  ),
  P(
    'deti',
    'lide',
    'baby',
    'Děti se nudí',
    'Vykolejily tramvaj. Stojící.',
    ['Zkrotit velké kluky', 'gopnik', 3, 'Teď nosí babičkám nákup.'],
    ['Sehnat sešity', 'papir:12', 'První diktát: „Kde je tramvaj?“'],
    ['Otevřít školu', 'kniha:4 prkna:8', 'rec', 25, 'Zvoní. Všichni dělají, že neslyší.'],
    'kolotoc'
  ),
  P(
    'svatby',
    'lide',
    'love',
    'Dvě svatby, jeden sál',
    'Oba ženichové mají bratry.',
    ['Rozdělit bratry', 'rvac', 2, 'Tancuje se. Bratři sedí a chladí si oči.'],
    ['Zaplatit jim pití', 'vodka:7', 'Ráno nikdo neví, kdo je čí.'],
    ['Postavit pódium', 'prkna:18 hrebiky:12', 'rec', 20, 'Dvojitá svatba. Jedna kapela.'],
    'jeviste'
  ),
  P(
    'vlak_lidi',
    'lide',
    'train',
    'Přišel vlak lidí',
    'Dvě stě lidí a jeden kufr.',
    ['Udržet pořádek', 'gopnik', 4, 'Kufr se našel. Byl prázdný.'],
    ['Nakrmit je', 'chleb:16', 'Zítra jdou všichni do práce.'],
    ['Postavit stany', 'latka:10 prkna:8', 'mec', 14, 'Z nádraží je čtvrť. Má i předsedu.'],
    'stan'
  ),
  P(
    'hokej',
    'lide',
    'tv',
    'Finále bez televize',
    'Dnes hrajeme s Kanadou. Prý.',
    ['Vzít televizi úřadu', 'strazny', 2, 'Koukali jste spolu. Prohráli jsme.'],
    ['Koupit televizi', 160, 'Prodloužení! Celý dvůr u okna.'],
    ['Postavit anténu', 'drat:8 elektronka:3', 'mec', 25, 'Na obraze sněží. Góly ale vidět jsou.'],
    'letni_kino'
  ),
  P(
    'rozhlas',
    'lide',
    'tlampac',
    'Rozhlas mlčí',
    'Bez hymny dnes nikdo nevstal.',
    ['Najít, kdo ho ukradl', 'maroder', 2, 'Hrál si v něm vlastní pořad.'],
    ['Dovézt kazety', 'kazeta:3', 'Hrají jen jednu píseň. Tu správnou.'],
    ['Opravit zesilovač', 'elektronka:4 drat:4', 'mec', 22, 'Šest ráno. Město kleje a vstává.'],
    'rozhlas'
  ),
  P(
    'matriky',
    'lide',
    'papir',
    'Mrtvé duše',
    'Na úřadě žije o tisíc lidí víc.',
    ['Navštívit úředníka', 'strazny', 3, 'Mrtví přestali brát příděl.'],
    ['Koupit seznam', 90, 'Škrtá se do rána. Tužka došla.'],
    ['Spočítat lidi znova', 'papir:10', 'rec', 28, 'Vyšlo to. Jeden přebývá. Ty.'],
    'nastenka'
  ),
  // ——— strach ———
  P(
    'vypalne',
    'strach',
    'bandita',
    'Výpalné',
    'Dávají i účtenky. Razítko mají hezčí než úřad.',
    ['Jít za nimi', 'rvac', 3, 'Vrátili peníze. I s úroky.'],
    ['Vyplatit je', 190, 'Odešli. Účtenka platí do příště.'],
    ['Osvětlit ulice', 'zarovka:4 kabel:3', 'mec', 20, 'Ve světle vypadají menší.'],
    'lampa_ulice'
  ),
  P(
    'noc',
    'strach',
    'moon',
    'Něco chodí v noci',
    'Stopy vedou tam. Zpátky ne.',
    ['Počkat si na to', 'omrzlik', 3, 'Byli to jen lidé. Skoro.'],
    ['Najmout lovce', 150, 'Přinesl kůži. Na nic se neptej.'],
    ['Nastražit pasti', 'srot:10 drat:8', 'tic', 28, 'Ráno cvaklo. Pak už ticho.'],
    'hlidkova_vez',
    { ob: [0, 1, 3] }
  ),
  P(
    'smecka',
    'strach',
    'dog',
    'Smečka u školy',
    'Psi mají rozvrh lepší než učitel.',
    ['Zahnat je', 'pes', 5, 'Jeden se vrátil. Nosí míček.'],
    ['Krmit je jinde', 'maso:8', 'Smečka se přestěhovala k řezníkovi.'],
    ['Postavit plot', 'drat:10 prkna:10', 'mec', 12, 'Psi koukají skrz. Uraženě.'],
    'psi_bouda'
  ),
  P(
    'sirena',
    'strach',
    'sirena',
    'Siréna houká třetí den',
    'Nikdo neví proč. Nikdo nespí.',
    ['Vyrazit strážnici', 'strazny', 2, 'Strážný spal. Se špunty.'],
    ['Rozdat masky', 'gp5:2 filtr:3', 'Vypadají směšně a cítí se bezpečně.'],
    ['Vypnout ji', 'soucastky:2 izolepa:1', 'mec', 18, 'Ticho. Tak krásné, že plakali.'],
    'boudicka_straz'
  ),
  P(
    'konec',
    'strach',
    'star',
    'Konec světa ve středu',
    'Minulou středu taky. Teď ale vážně.',
    ['Rozehnat obřad', 'poutnik', 3, 'Konec se odkládá na čtvrtek.'],
    ['Pozvat je na oběd', 'tusonka:9', 'S plným břichem se to odkládá snáz.'],
    ['Vyložit jim oblohu', 'kniha:2', 'rec', 32, 'Kometa má jízdní řád. Uklidnilo je to.'],
    'stela_mesto'
  ),
  P(
    'utek',
    'strach',
    'pouta',
    'Útěk z vězení',
    'Tři nápadně nenápadní pánové.',
    ['Pochytat je', 'gopnik', 4, 'Jeden se vrátil sám. Zapomněl čepici.'],
    ['Dát jim práci', 'tusonka:6 rukavice:3', 'Staví zeď. Umí to nejlíp ve městě.'],
    ['Vyhlásit to rádiem', 'baterie:6', 'rec', 24, 'Všichni si zamkli. Oni taky.'],
    'klec_ven'
  ),
  P(
    'kamen',
    'strach',
    'rad',
    'Kámen, co svítí',
    'Kluci ho nosí po kapsách.',
    ['Vyhnat sběrače', 'stalker', 2, 'Kámen už svítí jen jim.'],
    ['Vyměnit za jód', 'jod:8', 'Děti piliny jódu nechtějí. Čokoládu ano.'],
    ['Zalít betonem', 'cement:14', 'mec', 18, 'Pod betonem svítí dál. Ale potichu.'],
    'cedule_zareni',
    { tag: ['jadro'] }
  ),
  P(
    'klany',
    'strach',
    'hory',
    'Dvě rodiny',
    'Hádají se o krávu z roku 1931.',
    ['Postavit se mezi ně', 'horal', 3, 'Kráva je společná. Zatím.'],
    ['Uspořádat hostinu', 'maso:8 vino:3', 'Přípitky trvaly do rána. Kráva přežila.'],
    ['Najít starou smlouvu', 'papir:6', 'rec', 30, 'Kráva patřila úplně někomu jinému.'],
    'stul_hostina',
    { kr: ['kavkaz', 'asie'] }
  ),
  P(
    'lod_duchu',
    'strach',
    'lod',
    'Loď bez posádky',
    'Svítí na ní. A nikdo nic neposílal.',
    ['Vlézt na palubu', 'paserak', 3, 'Posádka byla. Jen se styděla.'],
    ['Vykoupit náklad', 180, 'Kafe! Skutečné kafe.'],
    ['Odtáhnout ji', 'lano:5 ropa:8', 'mec', 24, 'Kotví v přístavu. Lampa svítí dál.'],
    'lodka',
    { tag: ['pristav'] }
  )
];
export const PROBL: Record<string, Problem> = Object.fromEntries(PROBLEMY.map(p => [p.id, p]));
