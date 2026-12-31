// POZOR, PROZRAZUJE: co lidé dělali dřív, kde je zastihla ta noc a jakou mají dneska náladu. Pořadí povolání jako PRACE v data/lide.ts.
// {muž|žena} podle mluvčího, {co} jeho povolání, {Co} s velkým písmenem.
export interface Drive {
  /** řekne kdokoliv */ o: string[];
  /** jen muž */ m?: string[];
  /** jen žena */ z?: string[];
}
export const DRIVE: Drive[] = [
  {
    o: [
      'Otevíral{|a} jsem dveře lidem, co si zabouchli klíče.',
      'Měl{|a} jsem klíč od půlky sídliště. Teď jsou dveře vyražené.',
      'Spravoval{|a} jsem zvonky. Dneska se leknu, když někdo zazvoní.',
      'V závodě je šest set skříněk. Ke všem umím číslo.'
    ]
  },
  {
    o: [
      'Točil{|a} jsem hřídele na setinu. Pro koho, to nám neřekli.',
      'Můj soustruh se jmenoval Lída.',
      'Špony jsem nosil{|a} domů v manžetách. Máma nadávala.',
      'Poslední kus mám v kapse. Nikdo si pro něj nepřišel.'
    ]
  },
  {
    o: [
      'Vozil{|a} jsem chleba. Ve čtyři ráno byl ještě teplý.',
      'Sedmnáctka. Konečnou měla u lesa.',
      'Poslední jízdu jsem nedojel{|a}. Autobus tam pořád stojí.',
      'Znám tu každou díru. Půlku jsem jich vyjezdil{|a}.'
    ]
  },
  {
    o: [
      'Sanitka číslo osm. Té noci telefon nezazvonil ani jednou.',
      'Píchal{|a} jsem injekce. Děti přede mnou utíkaly.',
      'Zavázat umím všechno. Kromě toho nejhoršího.',
      'Noční na příjmu. Od té doby nemám rád{|a} telefony.'
    ]
  },
  {
    o: [
      'Učil{|a} jsem chemii. Devátá bé se mě bála a já jí.',
      'Doma mám třicet neopravených písemek. Někdy si jednu opravím.',
      'Ze své třídy jsem potkal{|a} dva. Pořád mě zdraví první.',
      'Na tabuli je dodnes můj úkol na pondělí.'
    ]
  },
  {
    o: [
      'Prodával{|a} jsem boty. Vždycky jen pětačtyřicítky.',
      'Stál{|a} jsem za pultem. Fronta byla i na to, že nic není.',
      'Počítadlo mám pořád. Počítám na něm dny.',
      'Pod pultem jsem schovával{|a} banány. Dneska bych za jeden dal{|a} kabát.'
    ]
  },
  {
    o: [
      'Vařil{|a} jsem pro čtyři sta lidí. Pro jednoho to neumím.',
      'Závodní jídelna. Ve čtvrtek ryba. Vždycky.',
      'Kompot jsem ředil{|a}. Teď už se to říct může.',
      'Mám naběračku. Hrnec zůstal tam.'
    ]
  },
  {
    o: [
      'Zimu jsem byl{|a} ve srubu. O té noci jsem se dozvěděl{|a} v březnu.',
      'Chodil{|a} jsem na soboly. Les se ptal míň než lidi.',
      'Za vlka se platilo. Teď je jich víc než nás.',
      'Stopy čtu líp než noviny. A víc jim věřím.'
    ]
  },
  {
    o: ['Trénoval{|a} jsem děti. V tělocvičně je teď sníh.'],
    m: [
      'Boxoval jsem. Druhé místo kraje. První bydlel vedle.',
      'Nos mám zlomený třikrát. V ringu jen dvakrát.',
      'Rukavice jsem dal synovi. Byly mu velké.'
    ],
    z: ['Kladina. Deset centimetrů. Po římse přejdu i dneska.', 'Na medaili chyběly dvě desetiny.', 'Stojku umím pořád. Jen už nikdo netleská.']
  },
  {
    o: ['Hlas mi znali v celém městě. Tvář nikdo.'],
    m: ['Uváděl jsem večery v kulturáku. Vtipy mi schvalovali předem.', 'Mám frak. V kapse uschla kytka z posledního večera.'],
    z: ['Hlásila jsem počasí. To poslední jsem si vymyslela.', 'Četla jsem zprávy. Tu poslední mi vzali z ruky.']
  },
  {
    o: [
      'Hlídal{|a} jsem sklad. Nikdo mi neřekl, že už nemusím.',
      'Dělal{|a} jsem noční. Město ve dne skoro neznám.',
      'Pes, baterka a termoska. Termoska zbyla.',
      'Každou hodinu obchůzka. Budím se podle ní pořád.'
    ]
  },
  {
    o: [
      'Měl{|a} jsem pod sebou čtyřicet lidí. Jména umím zpaměti.',
      'Plán jsme plnili na sto dva. Na papíře.',
      'Ráno přišla půlka směny. Odpoledne nikdo.',
      'Píšťalku nosím pořád. Občas písknu a poslouchám.'
    ]
  },
  {
    o: ['Na prémie jsme čekali do pátku. Pátek nepřišel.'],
    m: [
      'Fáral jsem. Když to přišlo, byl jsem osm set metrů pod zemí.',
      'Dole bylo teplo a ticho. Stýská se mi.',
      'Vyjeli jsme nahoru a nahoře nikdo nebyl.'
    ],
    z: [
      'Seděla jsem v kabině jeřábu. Viděla jsem to první.',
      'Postavila jsem tři paneláky. Dva ještě stojí.',
      'Z jeřábu bylo vidět až k moři. Dneska je tam mlha.'
    ]
  },
  {
    o: ['Jízdní řád umím zpaměti. Občas si ho říkám před spaním.'],
    m: [
      'Vezl jsem rychlík na jih. Dojel jsem prázdný.',
      'Znám každé návěstidlo na trati. Nesvítí žádné.',
      'Lokomotiva stojí v poli. Topil jsem do posledního kusu.'
    ],
    z: [
      'Nosila jsem ve vlaku čaj. Skleničky slyším cinkat dodnes.',
      'Můj vagon stojí v poli. Občas tam jdu ustlat.',
      'Budila jsem lidi před stanicí. Poslední jsem nechala spát.'
    ]
  },
  {
    o: ['Pojistky. Celý život samé pojistky. A pak vypadly všechny.'],
    m: [
      'Rozsvěcel jsem stromek na náměstí. Ještě tam stojí.',
      'Vypínal jsem proud lidem, co neplatili. Stydím se.',
      'Žárovky jsem nosil domů. Mám jich plnou skříň a není kam.'
    ],
    z: [
      'Zkoušela jsem mléko. Jednoho rána ručička vyjela ven.',
      'Plášť mám pořád bílý. Peru ho každou neděli.',
      'Psala jsem čísla do sešitu. Poslední stránku nikdo nechtěl vidět.'
    ]
  }
];
/** Komu ještě není jedenadvacet. */
export const DRIVE_MLADY: string[] = [
  'Byl{|a} jsem {co}. V červnu mám mít zkoušky.',
  'Byl{|a} jsem {co}. Zvonek už nezvoní, ale v osm vstávám.',
  'Byl{|a} jsem {co}. Zbyla mi tužka.',
  'Byl{|a} jsem {co}. Tašku mám pořád sbalenou.'
];
/** Jak to řekne povaha. Někdy je to silnější než pravda. */
export const DRIVE_RYS: Record<string, string[]> = {
  lhar: ['Kosmonaut. Záložní.', '{Ředitel|Ředitelka} cirkusu. Vážně. Slon má moji podobu.', 'Hrál{|a} jsem ve filmu. Vystřihli mě.'],
  mlcenlivy: ['{Co}.', 'Práce. Dům. Práce.'],
  vtipalek: ['Stál{|a} jsem frontu. Na plný úvazek.', '{Co}. Ale ve volnu jsem byl{|a} {slavný|slavná}.'],
  cynik: ['{Co}. Diplom hořel jedenáct minut.', '{Co}. Na náhrobek se to vejde.'],
  blazen: ['Počítal{|a} jsem hvězdy. Jedna chybí.', 'Zeptej se televize. Ta si to pamatuje.'],
  podezrivy: ['Proč to chceš vědět?', 'Kdo se ptá? Ty, nebo někdo za tebou?'],
  opilec: ['Radši bych to zapomněl{|a}. Nemáš čím?', '{Co}. V pondělí ne.'],
  zoufaly: ['{Co}. Na tom už nezáleží. Nemáš chleba?'],
  hrdy: ['{Co}. {Nejlepší|Nejlepší} v okrese. Diplom visí doma.'],
  plachy: ['Já… nic zvláštního.', '{Co}. Radši… vzadu.'],
  vypocitavy: ['{Co}. A bokem všechno ostatní.', 'Za cigaretu ti to povím celé.'],
  pobozny: ['{Co}. A v neděli jsem zpíval{|a}. Potichu, ať to neslyší ředitel.'],
  pedant: ['{Co}. Od šesti do dvou. Nikdy ani minutu pozdě.'],
  hudebnik: ['{Co}. Ale večer jsem hrál{|a} na tancovačkách.'],
  liny: ['{Co}. Hlavně na papíře.'],
  silak: ['{Co}. A skříně jsem stěhoval{|a} celému vchodu.'],
  sberatel: ['{Co}. Ale odznaků jsem měl{|a} tisíc sto.'],
  hrac: ['{Co}. Výplatu jsem prohrál{|a} vždycky do středy.'],
  zvedavy: ['{Co}. A ty? Ne, vážně, co ty?'],
  hrdina: ['{Co}. A dobrovolný hasič. To hlavně.']
};
/** Kde je zastihla ta noc. Druhá otázka. */
export const TA_NOC: string[] = [
  'Stál{|a} jsem ve frontě. Nikdo z ní neodešel.',
  'Spal{|a} jsem. Vzbudilo mě ticho.',
  'Myl{|a} jsem nádobí. Voda přestala téct uprostřed talíře.',
  'Jel{|a} jsem výtahem. Vytáhli mě za dva dny.',
  'Tančilo se. Kapela hrála ještě chvíli potmě.',
  'Telefonoval{|a} jsem s mámou. Sluchátko mám doma.',
  'Byl{|a} jsem na houbách. Vrátil{|a} jsem se s plným košem. Komu?',
  'Vlak zastavil v poli. Šli jsme po kolejích tři dny.',
  'V kině. Film zhasl a všichni zůstali sedět.',
  'Hlásili, ať zavřeme okna. Moje jsou zavřená pořád.',
  'Lepil{|a} jsem tapety. Půlka pokoje je dodnes modrá.',
  'Seděl{|a} jsem u šachu. Partie je rozehraná. Jsem na tahu.',
  'Vyvolával{|a} jsem fotky. Poslední je celá bílá.',
  'Věšel{|a} jsem prádlo na balkon. Do rána zešedlo.',
  'Čekal{|a} jsem na nádraží. Kytku jsem tam nechal{|a}.'
];
/** Kdo je starý, ten už jednu pamatuje. */
export const TA_NOC_STARY: string[] = [
  'Poznal{|a} jsem to podle ptáků. Podruhé v životě.',
  'Zatemnění jsem měl{|a} ve skříni od války. Hodilo se.',
  'Sbalil{|a} jsem kufr za tři minuty. To se nezapomíná.'
];
export const TA_NOC_MLADY: string[] = [
  'Mysleli jsme, že odpadne škola. Radovali jsme se.',
  'Máma mi řekla, ať počítám do sta. Napočítal{|a} jsem víc.'
];
export const TA_NOC_RYS: Record<string, string[]> = {
  mlcenlivy: ['Ne.', 'O tom ne.'],
  opilec: ['Říkali mi to až druhý den. Myslel{|a} jsem, že žertují.'],
  lhar: ['Já to věděl{|a} dopředu. Nikdo mě neposlouchal.'],
  vtipalek: ['Zrovna jsem zaplatil{|a} nájem. To je smůla, co?'],
  cernovidec: ['Říkal{|a} jsem to roky. Neměl{|a} jsem z toho radost.'],
  nespavec: ['Koukal{|a} jsem z okna. Od té doby nespím.'],
  hudebnik: ['Ladil{|a} jsem klavír. Zůstal o půl tónu níž.'],
  pobozny: ['Klečel{|a} jsem. Svíčka nezhasla.'],
  zbabely: ['Pod postelí. Byl{|a} jsem tam týden.'],
  otuzily: ['Koupal{|a} jsem se v řece. Voda byla najednou teplá.']
};
/** Jakou má dneska náladu. Co znamená, řekne vysvětlivka; čísla jsou v game/lide.ts. */
export interface Nalada {
  cs: [string, string];
  ic: string;
  t: string;
  rec: string[];
}
export const NALADY: Record<string, Nalada> = {
  hlad: {
    cs: ['dnes nejedl', 'dnes nejedla'],
    ic: 'food',
    t: 'Jídlo dnes potěší dvakrát tolik.',
    rec: ['Promiň. Kručí mi v břiše, neslyším se.', 'Voníš chlebem. Nebo se mi to zdá?']
  },
  smutek: {
    cs: ['dnes smutný', 'dnes smutná'],
    ic: 'heart2',
    t: 'Moc toho nepoví. Společnost ale ocení víc než jindy.',
    rec: ['Dneska by byla výplata. A zmrzlina.', 'Dneska má brácha narozeniny. Ať je kde chce.', '{Našel|Našla} jsem starou fotku. Dneska mě nech.']
  },
  radost: {
    cs: ['dnes veselý', 'dnes veselá'],
    ic: 'sun',
    t: 'Dnes půjde všechno líp: řeč, prosba i nábor.',
    rec: ['Ráno zpíval kos! Opravdový kos!', '{Našel|Našla} jsem čokoládu. Celou! Už není.', 'Spal{|a} jsem osm hodin. Osm!']
  },
  strach: {
    cs: ['dnes vystrašený', 'dnes vystrašená'],
    ic: 'eye',
    t: 'Nikam dneska nepůjde. Zato se lekne každého hlasu.',
    rec: ['Tiše. V noci tu někdo chodil.', 'Taky jsi [slyšel|slyšela] ty kroky?', 'Nestůj proti světlu. Prosím tě.']
  },
  spech: {
    cs: ['dnes spěchá', 'dnes spěchá'],
    ic: 'clock',
    t: 'Na povídání nemá čas. Odpoví na dvě otázky.',
    rec: ['Voda teče jen do deseti. Mluv rychle.', 'Drží mi místo ve frontě. Tak co?']
  }
};
