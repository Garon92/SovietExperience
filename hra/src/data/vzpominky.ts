// POZOR, PROZRAZUJE: co se stane s lidmi, kterým hráč pomohl, co o nich řeknou sousedé a co z jejich bytu může vyrůst
/** Místo pro lidi: byt, do kterého se díky hráči někdo vrátil a otevřel ho ostatním. */
export type DruhMista = 'skola' | 'ohrivarna' | 'kuchyne' | 'osetrovna' | 'poslech' | 'dilna' | 'klub';
/**
 * Co se stalo s tím, co hráč přinesl. `s` říká soused venku, `d` ten, kdo v tom bytě bydlí.
 * <muž|žena> je rod toho, o kom je řeč, {muž|žena} rod toho, kdo mluví, [muž|žena] rod hráče. Jméno jen v prvním pádě.
 */
export const OCEM: Record<string, { s: string[]; d: string[] }> = {
  prkna: {
    s: ['{jm} z těch prken <zatloukl|zatloukla> okno. Už tam netáhne.', 'Z těch prken je postel. {jm} poprvé nespí na zemi.'],
    d: ['Z tvých prken je podlaha. Poslechni. Nevrže.']
  },
  obvaz: {
    s: ['{jm} už nestříhá prostěradla. Má ty tvoje obvazy.', 'Ty obvazy stačily. {jm} už zase chodí.'],
    d: ['Jeden obvaz jsem si nechal{|a}. Pro štěstí.']
  },
  chleb: {
    s: ['{jm} ten chleba <krájel|krájela> nití, ať vyjde na celé schody.', 'Na schodech voněl chleba. To tu nebylo tři roky.'],
    d: ['Kůrku si schovávám. Ne z hladu. Na památku.']
  },
  drevo: {
    s: [
      '{jm} <zatopil|zatopila>. Chodili jsme se koukat na kouř.',
      'Dvě noci se tam topilo. {jm} <nechal|nechala> dveře dokořán, ať hřeje i schody.'
    ],
    d: ['Ještě mám pár polen. Šetřím je na největší mráz.']
  },
  zarovka: {
    s: ['{jm} rozsvěcí dřív, než je tma. Jen aby to bylo vidět.', 'Jednu žárovku má {jm} na schodech. Poprvé vidíme, po čem šlapeme.'],
    d: ['Jednu mám v lampě a jednu v šuplíku. Náhradní! Víš, co to je?']
  },
  soucastky: {
    s: ['{jm} z těch součástek <spravil|spravila> čerpadlo. Voda teče až nahoru.', 'Zase jdou hodiny na chodbě. {jm} je natahuje každé ráno.'],
    d: ['Slyšíš ty hodiny? Stály od té noci.']
  },
  latka: {
    s: ['{jm} z té látky <ušil|ušila> zimníky. Poznáš je, jsou všechny stejné.', 'Mám novou podšívku. {jm} za ni nic <nechtěl|nechtěla>.'],
    d: ['Zbyl metr. Bude z něj závěs, ať to tu vypadá jako doma.']
  },
  cigarety: {
    s: ['Na schodech se zase stojí a kouří. {jm} nabídne každému.', '{jm} má cigarety a nekouří. Chodíme tam všichni.'],
    d: ['Já nekouřím. Ale kdo si zapálí, ten zůstane a mluví.']
  },
  baterie: {
    s: ['{jm} má zase hlas v rádiu. Večer otevře dveře, ať slyšíme taky.', 'V tom bytě včera někdo zpíval. Jen rádio. Stejně.'],
    d: ['Šetřím je. Pouštím jen zprávy a jednu písničku.']
  },
  voda: {
    s: ['{jm} tu vodu <rozlil|rozlila> do hrnců. Nikdo se nehádal.', 'Po té vodě přestaly děti zvracet. {jm} jim ji <vařil|vařila>.'],
    d: ['Uvařil{|a} jsem z ní čaj. Chutnal po ničem. Krása.']
  },
  elektronka: {
    s: ['{jm} po nocích něco pájí. Včera to poprvé zapraskalo.', 'Z toho bytu zase hučí trafo. Jako když byl svět v pořádku.'],
    d: ['Poslouchej. Předtím to jen hučelo.']
  },
  kniha: {
    s: ['{jm} z té knihy čte nahlas. Dveře nechává schválně pootevřené.', 'Jsme u páté kapitoly. {jm} čte vždycky jen jednu.'],
    d: ['Jsem na straně sto. Nespěchám. Další nemám.']
  },
  uhli: {
    s: ['{jm} už netopí nábytkem. Skříň prý zůstane skříní.', 'Z toho komína se kouří. Poznáš podle něj, že je ráno.'],
    d: ['Do jara to vydrží. Počítal{|a} jsem to třikrát.']
  },
  cihly: {
    s: ['{jm} z těch cihel <postavil|postavila> pec. Hřeje i nás nad ní.', 'Ta pec kouří, ale hřeje. {jm} ji <stavěl|stavěla> čtyři dny.'],
    d: ['Pec táhne. Když se rozehřála, musel{|a} jsem si sednout.']
  },
  hrebiky: {
    s: [
      '{jm} <přibil|přibila> zábradlí. Babky zase chodí na dvůr samy.',
      'Celý den se tam zatloukalo. {jm} <spravil|spravila> každé dveře na schodech.'
    ],
    d: ['Poslední hřebík mám nad dveřmi. Na kabát pro hosta.']
  },
  drat: {
    s: ['{jm} <natáhl|natáhla> šňůru přes dvůr. Schne na ní prádlo.', 'Z toho drátu je zvonek. {jm} se lekne pokaždé, když zazvoní.'],
    d: ['Z drátu je anténa. Nic nechytá. Zatím.']
  },
  ocel: {
    s: ['{jm} <vyztužil|vyztužila> vrata. V noci už nikdo nedrží hlídku.', 'Nové dveře do sklepa. {jm} má klíč a spí s ním.'],
    d: ['Plát je na dveřích zevnitř. Spí se za ním líp.']
  },
  papir: {
    s: ['{jm} píše dopisy za ty, co neumějí. Fronta je až na dvůr.', '{jm} píše seznam, kdo tu bydlel. Chodíme diktovat.'],
    d: ['Píšu si, kdo tu bydlel. Všechny. Ať to někde je.']
  },
  mouka: {
    s: [
      '{jm} <napekl|napekla> placky. Voněly až na ulici a nikdo nic neukradl.',
      'Na každých dveřích visela placka v papíru. {jm} se k tomu nehlásí.'
    ],
    d: ['Kvásek se chytil. Ten už nenechám umřít.']
  },
  cukr: {
    s: ['Děti dostaly po jedné kostce. {jm} na ně <dohlížel|dohlížela> jak na zlato.', '{jm} dává cukr tomu, kdo brečí. Brečí nás teď nějak víc.'],
    d: ['Kostku cukru mám v hrníčku. Kdo je smutný, dostane.']
  },
  caj: {
    s: ['{jm} <svolal|svolala> na čaj celý vchod. Hrnky si nesl každý svoje.', 'Ten čaj louhujeme počtvrté. {jm} říká, že je pořád dobrý.'],
    d: ['Louhuju ho potřetí. Pořád je to čaj.']
  },
  jod: {
    s: ['Kluk ze třetího nepřišel o prst. {jm} <měl|měla> jód.', '{jm} natírá odřená kolena. I těm, co už mají vousy.'],
    d: ['Lahvička stojí u dveří. Každý ví, kde je.']
  },
  prasky: {
    s: ['Horečka přešla. {jm} u té holky <seděl|seděla> tři noci.', '{jm} ty prášky <půlil|půlila> nožem. Vyšlo to na všechny.'],
    d: ['Zbyly dva. Schovávám je. Snad zbytečně.']
  },
  filtr: {
    s: ['{jm} už nekašle. Nebo míň, a to se taky počítá.', '{jm} chodí pro vodu s maskou. Nosí ji i za nás.'],
    d: ['V noci mi filtr leží u hlavy. Spím pak jako dřív.']
  },
  izolepa: {
    s: ['{jm} <zalepil|zalepila> okna na celém patře. Už nehvízdají.', 'Na oknech jsou kříže z izolepy. {jm} říká, že kdyby náhodou.'],
    d: ['Drží na ní půlka bytu. Ta lepší.']
  },
  lano: {
    s: ['{jm} tahá vodu do okna na laně. Chodíme se dívat.', 'Díky tomu lanu jsme vytáhli Míťu ze studny. Celého.'],
    d: ['Studna je zase studna, když je na čem spustit vědro.']
  },
  // ostatní lístky: bez věci
  dopis: {
    s: ['{jm} ten dopis čte nahlas. Už ho umíme všichni.', '{jm} na něj každý večer píše odpověď. Nemá ji po kom poslat.'],
    d: ['Umím ho zpaměti. Stejně ho každý večer vybalím.']
  },
  zabij: {
    s: ['{jm} zase chodí pro vodu {sám|sama} a bez sekery.', 'V noci je ticho. {jm} říká, že si na něj musí zvyknout.'],
    d: ['Sekera už nestojí u postele. Stojí u dveří. To je pokrok.']
  },
  oprav: {
    s: ['{jm} jezdí výtahem nahoru a dolů. Jen tak.', 'Babičku shora jsme viděli poprvé po letech. {jm} ji <přivezl|přivezla> dolů.'],
    d: ['Slyšíš ho? Jezdí. Zase jsme jeden dům.']
  },
  // v opraveném domě už nebyl volný byt: bydlí o pár domů dál
  oprav2: {
    s: ['{jm} se chodí vozit výtahem. Do cizího domu, nahoru a dolů.', 'O pár domů dál zase jezdí výtah. {jm} o tom mluví celé dny.'],
    d: ['O pár domů dál zase jezdí výtah. Chodím se tam vozit. Nesměj se.']
  },
  byt: {
    s: ['{jm} to má pod polštářem. To, co se našlo.', '{jm} to drží v ruce i u jídla. Nikdo se neptá.'],
    d: ['Leží to na stole. Nesahám na to. Jen vím, že to tam je.']
  },
  parta: {
    s: ['{jm} zase nechává klíč pod rohožkou. Přespolní už nechodí.', 'Přespolní jsou pryč. {jm} <smyl|smyla> to jejich znamení ze dveří.'],
    d: ['Včera někdo zaklepal. Otevřel{|a} jsem bez nože v ruce.']
  }
};
/** Dvě cesty, kterými se může byt vydat podle toho, co do něj hráč přinesl. */
export const KAM_ROSTE: Record<string, [DruhMista, DruhMista]> = {
  prkna: ['skola', 'dilna'],
  obvaz: ['osetrovna', 'skola'],
  chleb: ['kuchyne', 'klub'],
  drevo: ['ohrivarna', 'kuchyne'],
  zarovka: ['skola', 'osetrovna'],
  soucastky: ['dilna', 'poslech'],
  latka: ['osetrovna', 'klub'],
  cigarety: ['klub', 'poslech'],
  baterie: ['poslech', 'klub'],
  voda: ['kuchyne', 'osetrovna'],
  elektronka: ['poslech', 'dilna'],
  kniha: ['skola', 'klub'],
  uhli: ['ohrivarna', 'kuchyne'],
  cihly: ['ohrivarna', 'kuchyne'],
  hrebiky: ['dilna', 'skola'],
  drat: ['poslech', 'dilna'],
  ocel: ['dilna', 'ohrivarna'],
  papir: ['skola', 'poslech'],
  mouka: ['kuchyne', 'skola'],
  cukr: ['skola', 'kuchyne'],
  caj: ['klub', 'ohrivarna'],
  jod: ['osetrovna', 'skola'],
  prasky: ['osetrovna', 'ohrivarna'],
  filtr: ['osetrovna', 'dilna'],
  izolepa: ['ohrivarna', 'dilna'],
  lano: ['dilna', 'klub'],
  dopis: ['poslech', 'klub'],
  zabij: ['klub', 'ohrivarna'],
  oprav: ['dilna', 'osetrovna'],
  oprav2: ['dilna', 'osetrovna'],
  byt: ['skola', 'poslech'],
  parta: ['klub', 'osetrovna']
};
export interface MistoD {
  cs: string;
  ic: string;
  /** co se o něm píše na tlačítku, kterým vznikne */ vol: string;
  /** čím se začne: z hráčova batohu */ da: [string, number];
  /** co na to řekne ten, kdo tam bydlí */ vznik: string;
  /** co už navždy přidává městu */ cislo: ['jidlo' | 'teplo' | 'strach' | 'lide', number];
  /** co se tam dá jednou za den udělat */ akce: { cs: string; ic: string; t: string; rec: string };
  /** sousedé o něm */ s: string[];
  /** ten, kdo ho vede */ d: string;
  /** hosté uvnitř */ host: string[];
  /** v kolik je v něm lidí nejvíc */ h: [number, number];
  /** po čase přijde ještě jedno rozhodnutí */ dal: { t: string; o: [Cesta2, Cesta2] };
}
export interface Cesta2 {
  cs: string;
  ic: string;
  /** hned po volbě */ t: string;
  /** co o tom potom říkají sousedé */ s: string;
  /** pověst ve městě a strach */ pov: number;
  strach: number;
  /** co z toho bude mít hráč, až tam příště přijde: píše se na tlačítku i u akce */ co: string;
  /** o co se změní, co místo dává; co tu není, zůstává jako dřív */ fx?: Partial<Record<'warm' | 'nrg' | 'food' | 'water' | 'hp', number>>;
  /** kdo tam od té doby sedává a co říká */ host: string[];
  /** jiné hodiny, kdy tam někdo je */ h?: [number, number];
  /** na noc se zamyká, kdo zaklepe, tomu otevřou */ noc?: 1;
  /** řeči, které se tam uslyší navíc */ drb?: 1;
  /** co si odtud hráč pokaždé odnese */ dej?: [string, number];
}
export const MISTA: Record<DruhMista, MistoD> = {
  skola: {
    cs: 'Škola',
    ic: 'book',
    vol: 'Škola',
    da: ['papir', 3],
    vznik: 'Lavice seženu. Zítra se začíná.',
    cislo: ['strach', -5],
    akce: { cs: 'Sednout si do lavice', ic: 'book', t: 'Hodina a půl.', rec: 'Dívej se na tabuli, ne z okna.' },
    s: ['{jm} učí číst. Za hodinu se platí jedním polenem.', 'Na dveřích visí cedule Škola. Nikdo se nesmál.'],
    d: 'Dnes jich přišlo devět. Včera osm.',
    host: ['Ticho. Píšeme diktát.', 'Učím se to odznova. Ruka si pamatuje víc než já.'],
    h: [8, 17],
    dal: {
      t: 'Před dveřmi stojí dospělí. Stydí se říct, že neumějí psát.',
      o: [
        {
          cs: 'Učit je po večerech',
          ic: 'moon',
          t: 'Lavice vržou do deseti. Nikdo si nestěžuje.',
          s: 'Táta se ve čtyřiceti podepsal. Předtím dělal křížek.',
          pov: 5,
          strach: -2,
          co: 'naučíš se i jednat s lidmi',
          h: [8, 22],
          host: ['Tužku držím jako lopatu. Ale držím.', 'Syn mě zkouší z abecedy. Je přísný.']
        },
        {
          cs: 'Nechat školu dětem',
          ic: 'people',
          t: 'Dospělí odešli. Dva zůstali stát pod oknem a poslouchali.',
          s: 'Ráno je slyšet násobilku. Až na dvůr.',
          pov: 2,
          strach: -6,
          co: 'naučíš se tu dvakrát tolik',
          host: ['Nerušte. Máme násobilku sedmi.', 'Čekám na vnučku. Ona čte, já poslouchám.']
        }
      ]
    }
  },
  ohrivarna: {
    cs: 'Ohřívárna',
    ic: 'fire',
    vol: 'Ohřívárna',
    da: ['drevo', 4],
    vznik: 'Kamna vím kde vzít. Přijď zítra, bude tu teplo.',
    cislo: ['teplo', 6],
    akce: { cs: 'Ohřát se u kamen', ic: 'warm', t: 'Hodina v teple.', rec: 'Boty dej blíž. Ne tak blízko.' },
    s: ['{jm} topí pro všechny. Kdo jde kolem, přinese prkno.', 'Na těch schodech je teplo. Zapomněli jsme, jaké to je.'],
    d: 'Přikládám i v noci. Stejně bych nespal{|a}.',
    host: ['Sedni si blíž, ještě to sálá.', 'Doma mám na stole led. Tady cítím prsty.'],
    h: [6, 23],
    dal: {
      t: 'Ráno spal u kamen cizí člověk. Nikdo neví, odkud přišel.',
      o: [
        {
          cs: 'Nezamykat ani v noci',
          ic: 'door',
          t: 'Druhou noc jich tu spalo sedm. Nic se neztratilo.',
          s: 'Loni na těch schodech někdo umrzl. Letos se tam nezamyká.',
          pov: 6,
          strach: 2,
          co: 'u kamen uslyšíš řeči pocestných',
          h: [0, 24],
          drb: 1,
          host: ['Jdu už osmý den. Tohle jsou první teplé dveře.', 'Nikdo se neptal, jak se jmenuju. Díky za to.']
        },
        {
          cs: 'Na noc zamykat',
          ic: 'lock',
          t: 'Klíč dostali sousedé. Kdo zaklepe, toho pustí.',
          s: 'Klíč od tepla visí u nás. Poprvé mi někdo něco svěřil.',
          pov: 2,
          strach: -5,
          co: 'odpočinek +14, v noci stačí zaklepat',
          noc: 1,
          fx: { nrg: 14 },
          host: ['Dneska držím klíč já. Zaklepej a máš to.', 'Je tu ticho. Slyšíš, jak dřevo praská.']
        }
      ]
    }
  },
  kuchyne: {
    cs: 'Vývařovna',
    ic: 'pot',
    vol: 'Vývařovna',
    da: ['mouka', 2],
    vznik: 'Kotel mám vyhlédnutý. Zítra se vaří.',
    cislo: ['jidlo', 6],
    akce: { cs: 'Dát si polévku', ic: 'pot', t: 'Jedna miska.', rec: 'Jez, dokud je horká. A misku vrať.' },
    s: ['{jm} vaří v poledne. Hodinky nemá nikdo a přijdou všichni.', 'Voní to až sem. Jdu se zeptat, jestli nechtějí umýt kotel.'],
    d: 'Dneska je to hlavně z brambor. Včera taky.',
    host: ['Kdo nemá misku, půjčí si moji.', 'Včera v tom bylo i maso. Nikdo se neptal jaké.'],
    h: [10, 19],
    dal: {
      t: 'Kotel nestačí. Na poslední ve frontě zbývá jen vývar.',
      o: [
        {
          cs: 'Ředit, ať je pro všechny',
          ic: 'water',
          t: 'Je řídká, ale nikdo neodešel s prázdnou.',
          s: 'Polívka je řídká. Dostane ji i ten, kdo nic nepřinesl.',
          pov: 6,
          strach: -2,
          co: 'tobě jídlo +15, voda +18',
          fx: { food: 15, water: 18 },
          host: ['Je to voda, co viděla mrkev. Ale horká.', 'Dneska se dostalo i na posledního. Na mě.', 'Přidat si můžeš. Je toho plný kotel.']
        },
        {
          cs: 'Vařit hustou, dokud je',
          ic: 'pot',
          t: 'Lžíce v ní stojí. Poslední tři odešli domů.',
          s: 'Do fronty si stoupám ve čtyři ráno. Za tu hustou to stojí.',
          pov: 2,
          strach: -4,
          co: 'tobě jídlo +34',
          h: [10, 15],
          fx: { food: 34, water: 4 },
          host: ['Kdo přijde pozdě, ten jen čichá.', 'Lžíce stojí. Takhle to má být.']
        }
      ]
    }
  },
  osetrovna: {
    cs: 'Ošetřovna',
    ic: 'heart',
    vol: 'Ošetřovna',
    da: ['obvaz', 2],
    vznik: 'Prostěradla vyvařím ještě dnes. Zítra otevřu.',
    cislo: ['lide', 4],
    akce: { cs: 'Nechat se ošetřit', ic: 'heart', t: 'Hodina na lůžku.', rec: 'Nehýbej se. A nedívej se na to.' },
    s: ['{jm} převazuje i v noci. Stačí zaklepat dvakrát.', 'Od té doby jsme z našeho vchodu nikoho nevynášeli.'],
    d: 'Vaří se mi tu nůžky. Chceš čaj?',
    host: ['Řekli mi, ať počkám. Čekám {rád|ráda}.', 'Už to nebolí. Je to dobře, nebo špatně?'],
    h: [7, 21],
    dal: {
      t: 'Přinesli lupiče s prostřeleným bokem. Sousedé ho chtějí vyhodit.',
      o: [
        {
          cs: 'Ošetřit každého',
          ic: 'heart2',
          t: 'Zašili ho bez umrtvení. Poděkoval.',
          s: 'Zašili i lupiče. Teď nám nosí dřevo a nedívá se do očí.',
          pov: 4,
          strach: 1,
          co: 'při ošetření dostaneš i dvě dřeva',
          h: [0, 24],
          dej: ['drevo', 2],
          host: ['Vedle mě leží lupič. Půjčil mi polštář.', 'Tady se neptají, odkud tu díru máš.']
        },
        {
          cs: 'Jen lidi odsud',
          ic: 'door',
          t: 'Zavřeli dveře. Do rána bylo na schodech ticho.',
          s: 'Lupiče nechali na schodech. Do rána bylo ticho.',
          pov: 2,
          strach: -6,
          co: 'tobě zdraví +35',
          fx: { hp: 35 },
          host: ['Je nás tu pár a všichni se známe.', 'Lůžka jsou volná. Lehni si, kam chceš.']
        }
      ]
    }
  },
  poslech: {
    cs: 'Poslechárna',
    ic: 'radio',
    vol: 'Poslechárna',
    da: ['drat', 2],
    vznik: 'Anténu natáhnu z okna. Zítra poslouchej se mnou.',
    cislo: ['strach', -5],
    akce: { cs: 'Poslouchat s nimi', ic: 'radio', t: 'Hodina u přijímače.', rec: 'Pšt. Zrovna se to chytá.' },
    s: ['Večer se tam sedí potmě a poslouchá. Je nás víc než v kině.', '{jm} píše, co kdo zachytil. Už má plný sešit.'],
    d: 'Dneska jen šum. Ale hezký.',
    host: ['Tenhle hlas znám. Nevím odkud.', 'Mlč chvíli. Teď něco řekl.'],
    h: [15, 24],
    dal: {
      t: 'Chytil se hlas, který jen předčítá jména. Některá tu lidé znají.',
      o: [
        {
          cs: 'Pouštět ho nahlas',
          ic: 'rozhlas',
          t: 'Seděli do rána. Třikrát někdo vstal a odešel.',
          s: 'V tom rádiu řekli mého bratra. Seděl{|a} jsem tam do rána.',
          pov: 5,
          strach: 3,
          co: 'tip už za dva dny',
          host: ['Pusť to víc nahlas. Třeba řekne i naše.', 'Slyšet je to až na dvůr. Nikdo nezavírá okno.']
        },
        {
          cs: 'Jen ta jména zapsat',
          ic: 'note',
          t: 'Seznam visí za dveřmi, písmem dovnitř.',
          s: 'Jména visí za dveřmi. Kdo chce, přečte si je {sám|sama}.',
          pov: 3,
          strach: -4,
          co: 'k tipu uslyšíš i novinku',
          drb: 1,
          host: ['Hledám na seznamu jedno jméno. Ještě tu není.', 'Píšu to čitelně. Někdo to bude číst potmě.']
        }
      ]
    }
  },
  dilna: {
    cs: 'Dílna pro lidi',
    ic: 'hammer',
    vol: 'Dílna pro lidi',
    da: ['soucastky', 3],
    vznik: 'Vyklidím stěnu a dám tam ponk. Zítra.',
    cislo: ['lide', 4],
    akce: { cs: 'Spravit si výbavu', ic: 'wrench', t: 'Hodina u ponku.', rec: 'Podej mi to. Takhle se to nedrží.' },
    s: ['{jm} spraví všechno kromě lidí. <Sám|Sama> to říká.', 'Z toho bytu je slyšet pilník. Usínám u něj.'],
    d: 'Ten hrnec má třetí dno. Pořád je to on.',
    host: ['Nesu hrnec. Třetí dno, pořád stejný hrnec.', 'Ponk je společný. Nářadí si nos svoje.'],
    h: [8, 20],
    dal: {
      t: 'Kluk z vedlejšího vchodu tu spravil pušku. Ptá se, jestli smí další.',
      o: [
        {
          cs: 'Ať spravují všechno',
          ic: 'gun',
          t: 'Do týdne jich tu stálo pět. Všechny střílejí.',
          s: 'V té dílně spravují i pušky. Spí se líp, i když by nemělo.',
          pov: 3,
          strach: -5,
          co: 'tobě spraví i zbraň, o 30 %',
          host: ['Tahle puška byla dědova. Táhne doleva.', 'Závěr vyčistím, pažbu slepím. Do večera střílí.']
        },
        {
          cs: 'Jen hrnce, boty a zámky',
          ic: 'boot',
          t: 'Kluk pušku odnesl. Druhý den přinesl boty.',
          s: 'Mám boty se dvěma podrážkami. Obě drží.',
          pov: 6,
          strach: 0,
          co: 'zbraň ti nespraví, oblečení o 45 %',
          host: ['Šiju podrážku. Jehla je z jízdního kola.', 'Zámek drží. Teď ještě najít dveře.']
        }
      ]
    }
  },
  klub: {
    cs: 'Klub',
    ic: 'cup',
    vol: 'Klub',
    da: ['caj', 1],
    vznik: 'Židle si přinesou svoje. Já dám čaj a světlo.',
    cislo: ['strach', -5],
    akce: { cs: 'Posedět s ostatními', ic: 'cup', t: 'Hodina u stolu.', rec: 'Sedni si. Tahle židle už nikomu nepatří.' },
    s: ['Hraje se tam o knoflíky. Já už na kabátě žádný nemám.', '{jm} zhasíná o půlnoci. Dřív nikdo neodejde.'],
    d: 'Hrnků je pět a nás devět. Pije se na směny.',
    host: ['Mlčíme tu. Ale společně.', 'Včera se tu někdo zasmál. Lekli jsme se.'],
    h: [14, 24],
    dal: {
      t: 'Někdo začal vyprávět o té noci. Půlka lidí vstala od stolu.',
      o: [
        {
          cs: 'Ať se o tom mluví',
          ic: 'talk',
          t: 'Mluvili až do rána. Dva se poznali podle hlasu.',
          s: 'Mluví se tam o té noci. Poprvé jsem řekl{|a} všechno.',
          pov: 5,
          strach: 2,
          co: 'uslyšíš tam o jednu věc víc',
          drb: 1,
          host: ['Včera jsem to {řekl|řekla} nahlas. Od té doby spím.', 'Teď je řada na tobě. Nemusíš.']
        },
        {
          cs: 'U stolu jen veselé věci',
          ic: 'music',
          t: 'Vytáhli harmoniku. Ten, co vyprávěl, hrál taky.',
          s: 'Chodím tam na vtipy. Jsou pořád stejné. Díky bohu.',
          pov: 3,
          strach: -5,
          co: 'tobě odpočinek +18',
          fx: { nrg: 18 },
          host: ['Znáš ten o ponorce? Já taky. Povídej.', 'Harmonika má tři hluché klávesy. Hrajeme kolem nich.']
        }
      ]
    }
  }
};
/** Čím začne ten, kdo chce svůj byt otevřít ostatním. */
export const NAPAD = [
  'Lidi sem chodí za světlem. Napadlo mě, že by z toho něco mohlo být.',
  'Ten velký pokoj je prázdný. Škoda ho. Co bys s ním udělal[|a] ty?',
  'Nechci tu sedět {sám|sama}. Otevřel{|a} bych dveře všem. Jen nevím pro co.'
];
/** Za kolik dní po první návštěvě přijde s nápadem a za kolik dní po otevření s dalším rozhodnutím. */
export const NAPAD_ZA = 3,
  DRUHE_ZA = 9,
  /** nejvýš tolik takových bytů ve městě a po kolika dnech další */ NEJVIC_MIST = 3,
  DALSI_ZA = 5;

// ——— recepty a společný stůl ———
/** Co si člověk k receptu řekne, když ho hráče učí, a jak to dopadlo: to přidá, až si k tomu jídlu sednou spolu. */
export const RUKOPIS: [string, string][] = [
  ['Když přijel vlak, tohle vždycky čekalo na stole.', 'Poslední vlak nepřijel. Stejně jsem to ještě rok {vařil|vařila}.'],
  ['Psáno na obalu od mouky. Jiný papír nebyl.', 'Na druhé straně je telefonní číslo. Nikdo to už nezvedá.'],
  ['Tohle se vařilo, když jsme byli všichni.', 'Jednou jsem {prostřel|prostřela} pro všechny. Ze zvyku.'],
  ['Máma říkala: míchej, dokud nepřestaneš myslet.', 'Míchám už tři roky.'],
  ['Soused za to dal pilu. Tak mu to chutnalo.', 'Pilu ještě mám. Souseda ne.'],
  ['Bratr to jedl studené, přímo z hrnce.', 'Nechávám mu na dně. Hloupost, já vím.'],
  ['V menze to uměli nejlíp. Dvacet kopějek.', 'Ta kuchařka mi to napsala na dlaň. Při evakuaci.'],
  ['Sůl až nakonec. Jinak si to rozmyslí.', 'Táta solil dvakrát. Podruhé za mámu.'],
  ['Na svatbu jsme to vařili v prádelním kotli.', 'Ten kotel měl díru. Řekli nám to až ráno.'],
  ['Tohle voní jako neděle.', 'Dneska je neděle? Nevadí. Bude.'],
  ['Děti to nechtěly jíst. Dneska by snědly i talíř.', 'Ten malý talíř pořád mám. Nedávám na něj nic.'],
  ['Na lodi se to vařilo pro třicet. Míň neumím.', 'Pro jednoho mi to nikdy nevyšlo. Pro dva ano.'],
  ['Babička to šeptala, ať to neslyší sousedka.', 'Sousedka to uměla taky. Bývaly jako sestry.'],
  ['Zapiš si to. Já už zapomínám, kam co přijde.', 'Co to jíme? …Já vím. Jen tě zkouším.']
];
/** U jednoho stolu nad jiným jídlem. */
export const U_STOLU = [
  'Dávno mi nikdo neseděl naproti.',
  'Ve dvou to chutná jinak.',
  'Poslední sousto si nech. Pro štěstí.',
  'Při jídle se mlčí. To je ta nejlepší řeč.',
  'Takhle se dřív večeřelo každý den. Nevážili jsme si toho.'
];
/** Parťák dovede hráče k poklopu, který zná ze svého dřívějšího života. */
export const PROVEDE = [
  'Tudy jsem {chodil|chodila} do školy, když byly mrazy. Dole bylo teplo.',
  'Tady jsme se schovávali před školníkem. Drží to jen na háku.',
  'Táta dělal v teplárně. {Nosil|Nosila} jsem mu sem oběd.',
  'Dole na zdi jsou čárky. Měřili jsme se tu každé léto.',
  'Naposledy jsme tudy utíkali. Od té doby jsem tu {nebyl|nebyla}.'
];
