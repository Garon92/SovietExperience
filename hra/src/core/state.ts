// Stav hry: hráč, zásoby, města. Ukládá se do prohlížeče, čte se z něj všechno ostatní.
import type { Kus, VRuce } from '../game/zarid';
import { hash } from './rng';
import { rodPodle } from './rod';
import { blahoM, skalaQ, stropQ } from '../data/bohatstvi';
import { ITEMS, Item, Slot, QN } from '../data/items';
import { Attr, Mod, PERKS, MYRULES } from '../data/rules';
import { BODY, CESTY, DOV, Dov, DOVN, POV, SCH, SPOLU, STR, zFotky } from '../data/postava';
import { UCINKY } from '../data/ucinky';
import { MESTO } from '../data/cities';
import { sJakosti, slozeny } from '../data/dilna';
import { receptZ } from '../data/kuchyne';
import { JM } from '../data/pojmenovane';
import { SMERY, SmerId } from '../data/smery';
import { KRAJ } from '../data/kraje';
import { mrazM } from '../data/podnebi';
import { STUPNE_F } from '../data/moc';
import { R, clamp } from './rng';
import { dodelej, pujc, type Kousky } from './pokouskach';
import type { Put } from '../world/interior';
import type { P2 } from '../world/level';
export interface St {
  i: string;
  n: number;
  q?: number;
  m?: [Mod, number][];
  /** náboje v zásobníku */ z?: number;
  /** opotřebení 0–100 */ o?: number;
  /** materiál a úpravy z dílny */ mt?: string[];
  up?: string[];
  /** kusy výbavy, které na úpravách jsou (baterka na čelovce): při sundání se vrátí zase ony */ dil?: Record<string, St>;
  /** pojmenovaná věc */ jm?: string;
  /** kraj, jehož střihem je lepší kus ušitý: podle něj vypadá */ kr?: string;
  /** co je v ešusu, nahrávka na kazetě… */ u?: string[];
  /** zamčená: neprodat, nerozebrat, nezahodit */ zam?: 1;
  /** výbava vyrobená jiným než základním postupem: podle něj z ní i něco zbude */ rc?: string;
  /** vlastní cenovka kusu výbavy na regálu v krámu: násobek obvyklé ceny */ cn?: number;
}
/** Podoba: z těchhle voleb skládačka obličejů vyrobí fotku do pasu. */
export interface Tvar {
  zena?: 1;
  tvar?: 'hubeny' | 'kulaty' | 'hranaty' | 'dlouhy';
  vek?: 0 | 1 | 2 | 3;
  nos?: 0 | 1 | 2;
  kuze?: 0 | 1 | 2 | 3 | 4;
  oci?: 0 | 1 | 2 | 3 | 4;
  vlasy?: 'ne' | 'jezek' | 'kratke' | 'patka' | 'delsi' | 'dlouhe' | 'cop';
  barva?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  vousy?: 'ne' | 'strniste' | 'knir' | 'kozi' | 'kratke' | 'plne' | 'dlouhe';
  jizva?: 1;
  omrzlina?: 1;
  saze?: 1;
  bryle?: 1;
  cepice?: 'ne' | 'usanka' | 'kulich' | 'kepka' | 'helma' | 'satek' | 'kapuce';
  odev?: 'vatnik' | 'kabat' | 'kozich' | 'parka' | 'bunda';
  hlava?: number[];
  /** drobné odchylky od měr obličeje, ať nejsou dva stejní */ miry?: Record<string, number>;
  svetlo?: 'ohen' | 'zima' | 'foto';
  bg?: number;
  /** hlas: hluboký, střední, vysoký, chraplavý */ hlas?: 0 | 1 | 2 | 3;
}
/** Účinek na čas: id z data/ucinky.ts, do = herní minuta konce, n = síla. */
export interface Ucin {
  id: string;
  do: number;
  n?: number;
}
/** Člověk, kterého hráč poznal: přežije odchod, pamatuje si a mluví o tobě. */
export interface Clovek {
  id: string;
  name: string;
  f: boolean;
  /** portrét z obsazení, nebo číslo tváře v atlasu lidí */ por: string;
  vek: number;
  kraj: string;
  /** povaha; zn = co už o ní hráč ví */ rysy: string[];
  zn: string[];
  prani?: string;
  /** co přesně by chtěl nebo chtěla */ pn?: string;
  taj?: string;
  tajz?: 1;
  /** město, kterého se to týká: po odjezdu se z něj nestane tip na cizí byt */ tajm?: string;
  /** Zpovědníkovi už něco o svém domě řekl */ svr?: 1;
  /** kdy naposled od hráče dostal najíst (den) */ jed?: number;
  /** posledních pět věcí, které jí nebo jemu hráč udělal: [co, kdy] */ pam: [string, number][];
  vz: number;
  fr?: string;
  mesto: string;
  /** odkud je: kdo žije s hráčem, ten v `mesto` nic nemá, ale na svoje město nezapomněl */ puv?: string;
  kde?: string;
  rod?: string[];
  lvl: number;
  /** kus další úrovně, který si odnesl od hráče */ xp?: number;
  dov: Partial<Record<Dov, number>>;
  /** řemeslo, které o něm řekl příběh: pod ním se představí, místo vylosovaného */ rem?: string;
  /** odešel zraněný: do kdy se léčí, ať je kdekoliv */ zran?: number;
  /** odešel po svých, ale potlučený: kolik mu zbývalo z plného zdraví a kdy to bylo */ rana?: [number, number];
  /** recept už prozradil */ rec?: 1;
  /** snímek z družice viděl: 1 = jeho město na něm nesvítilo */ sni?: 1 | 2;
  /** co se přihodilo, když u toho hráč nebyl: [co, den, už to od něj slyšel, s kým] */ os?: [string, number, 0 | 1, string];
  /** den, kdy ulehl s horečkou */ nem?: number;
  /** chodí s lupiči; má stánek; má miminko */ gang?: 1;
  kram?: 1;
  /** první chvíle s hráčem už byla: podruhé se neopakuje */ vst?: 1;
  dite?: 1;
  /** přijal pozvání a bydlí i s rodinou v hráčově domě */ prist?: 1;
  mrtvy?: 1;
  /** co má dneska v ranci: [den, věci, rubly, nálada, co se spolu dělo, kolik dostal darů, co se usmlouvalo, co si prodali] */ dnes?: [
    number,
    St[],
    number,
    number,
    Record<string, number>,
    number,
    number?,
    import('../game/people').Ucet?
  ];
}
/** Pohlednice: jak to někde vypadalo. K ní vlastní fotka z téhož místa a nakonec dvojice na zdi. */
export interface Poh {
  /** den, kdy ji našel */ d: number;
  /** den, kdy tam vyfotil svou */ t?: number;
  /** na jeho fotce už město svítí */ s?: 1;
  /** den jeho první fotky, ještě za tmy: zůstává vedle té nové */ p?: number;
  /** ve dvojici jsou jeho dva večery místo staré pohlednice, v albu i doma na zdi */ m?: 1;
  /** kolikátá visí doma */ v?: number;
  /** kolik lidí z toho města je teprve na cestě sem */ l?: number;
  /** 2 = hráč ji ještě nedržel v ruce, 1 = v albu si ji ještě neprohlédl */ n?: 1 | 2;
}
/** Parťák: člověk, který jde s hráčem nebo pro něj pracuje doma. */
export interface Crew {
  id: string;
  name: string;
  por: string;
  job: string;
  lvl: number;
  f: boolean;
  mood: number;
  /** věrnost 0–100 */ ver?: number;
  /** společný krok s hráčem a kdy ho naposled udělali (game/krok.ts) */ krok?: import('../game/krok').Krok;
  krokD?: number;
  rysy?: string[];
  zn?: string[];
  prani?: string;
  pn?: string;
  taj?: string;
  tajz?: 1;
  dov?: Partial<Record<Dov, number>>;
  eq?: Partial<Record<Slot, St>>;
  hp?: number;
  /** zraněný do */ zran?: number;
  /** u pultu jen zaskakuje za toho, kdo stůně */ zas?: 1;
  /** co dělal, než šel k pultu: tam se pak vrátí */ pred?: string;
  xp?: number;
  kraj?: string;
  fr?: string;
  vek?: number;
  /** není po ruce: id výpravy, 'pan' = drží ho pán kraje, 'cesta' = veze se s hráčem, 'trasa' = řídí vůz, 'hlidka' = drží světlo v jiném městě */ vyp?: string;
  /** který den se z hlídky vrátí a odkud */ vypDo?: [number, string];
  /** u koho se doma učí a které práci */ uci?: { u: string; p: string };
  /** práce, které se vyučil: zůstane u ní, i když jinou umí líp */ vyuc?: string;
  /** recept, který uměl, už řekl */ rec?: 1;
  zaj?: 1;
  /** na která místa už od hráče dostal výbavu */ obl?: string[];
  /** kde má při nájezdu stát; jinak si vybere */ stoji?: 'vez' | 'brana' | 'okno';
  /** co se s ním dneska dělo: [den, kolikrát co] */ dnes?: [number, Record<string, number>];
  /** kdy mu hráč naposled dal najíst a kdy na něj naposled nezbyla snídaně */ jed?: number;
  hl?: number;
}
export interface House {
  klid: number;
  rules: string[];
  /** pravidlo, které přidala pětiletka: s ní zase zmizí */ nav?: string;
  known?: boolean;
  mine?: boolean;
  /** co je to za budovu: výnos se počítá, i když je hráč v jiném městě */ druh?: string;
  my?: string;
  left: number;
  boss?: boolean;
  gift?: boolean;
  rung?: Record<string, number>;
  /** televize na chodbě: nájemníci mají klid. Patro, kde stojí, plus jedna */ tv?: number;
  /** do kdy je ve vchodě vypnutý proud */ tma?: number;
  vytah?: number;
  sklep?: number;
  schr?: number;
  /** pracují v něm ti, které odtud hráč dostal: dává dvojnásob */ lide?: 1;
  /** jeden klíč už otevřel celý vchod */ klic?: number;
  /** s kolika svazky klíčů už hráč které dveře zkusil */ kl?: Record<string, number>;
  /** kolik bytů tu hráč vybral, jestli se tu bojovalo a jestli už našel schovku */ vybr?: number;
  boj?: 1;
  schov?: 1;
  /** tiché páčení a kouzelný zámek už tu byly */ paka?: number;
  /** záření v domě, 0–1 */ zar?: number;
  /** kdo vchod drží: frakce, nebo gang */ fr?: string;
  /** den, kdy hráč opravil proud a topení; teprve pak se sem dá nastěhovat */ el?: number;
  top?: number;
  /** kolik bytů je tu k bydlení; spočítá se u domu, čte se i z dálky */ byt?: number;
  /** kolik má chalupa nebo jurta doopravdy cizích bytů, a tedy oken; jinde není */ okn?: number;
  /** kolik druhých a třetích pokojů obydlených bytů má okno do ulice: do nich přijdou palandy */ pok?: number;
}
/** Úvod: který krok je na řadě a co už hoří. */
export interface UvodS {
  k: 'tma' | 'kamna' | 'okno' | 'skrine' | 'vchod' | 'vecer' | 'radio';
  /** svíčka hoří */ sv?: 1;
}
/** Dům, který si hráč ve svém domově přistavěl. */
export interface PristavS {
  /** druh domu */ k: string;
  x: number;
  z: number;
  /** kam kouká vchodem */ d: number;
  /** vchodů a pater */ n: number;
  p: number;
  /** den, kdy se začalo, a den, kdy bude stát */ od: number;
  do: number;
  /** číslo domu ve městě; podle něj se počítají jeho vchody a byty */ b: number;
  /** stojí a bydlí se v něm */ ok?: 1;
  /** co na parcele leželo, je už sklizené: co tam hráč dal potom, to tam patří */ vyk?: 1;
}
/** Past: kde leží a kdo ji položil. */
export interface Past {
  k: string;
  x: number;
  z: number;
  t: 'past' | 'mina' | 'drat';
  moje?: 1;
}
/** Pět čísel, podle kterých se pozná, jak je městu. */
export type Cislo = 'lide' | 'jidlo' | 'teplo' | 'proud' | 'strach';
/** Slib člověku, dodávka, zakázka: cokoliv, co se plní mimo nástěnku. */
export interface Ukol {
  id: string;
  k: string;
  kdo?: string;
  cs: string;
  ic: string;
  co?: string;
  n: number;
  h: number;
  mesto: string;
  key?: string;
  /** adresa a komu je dopis: píše se i z jiného města */ kde?: string;
  pro?: string;
  od: number;
  do?: number;
  /** hotovo, člověk přijde poděkovat */ hot?: 1;
  /** hledaný člověk nežije */ zle?: 1;
  /** jak to s hledaným je: rozhodne se, když to hráč slíbí, a v bytě po něm zůstala stopa */ osud?: 'zije' | 'mrtvy' | 'vzkaz';
  /** jméno hledaného */ jm?: string;
  /** kde bydlí, kdo o to prosil: [byt, adresa slovy] */ dum?: [string, string];
  /** slíbeno hlasu z rádia: jeho id; splní se samo, až se to stane */ hl?: string;
}
/** Kdo přišel na světlici. */
export interface Prisel {
  id: string;
  s: number;
  o: boolean;
  p: [number, number];
  k: string;
  c?: string;
}
export interface City {
  id: string;
  /** co tu hráč našel svítit, viz world/divy.ts */ div?: string;
  /** kdy někdo přečte, co hráč napsal na zeď hledaných; -1 = už přišel (game/venku.ts) */ zed?: number;
  /** svatební stůl na dvoře stojí do tohoto dne a kde (game/vztahy.ts) */ svatba?: number;
  svm?: [number, number];
  /** co se na místě jiného začátku změnilo (game/zacatky.ts) */ prolog?: Record<string, number>;
  /** kdy tu hráč byl naposledy v kině, ve škole nebo u lékařky (game/provoz.ts) */ dnesSl?: Record<string, number>;
  /** kdo v těch bytech bydlí, co mu hráč přinesl a co z bytu vyrostlo (game/vzpominky.ts) */ vzp?: Record<string, import('../game/vzpominky').Vzp>;
  /** komu tu hráč pomohl a kde se od té doby svítí (game/oziveni.ts) */ dobro?: import('../game/oziveni').Dobro[];
  /** všechny adresy, kde se díky tomu zase bydlí: `dobro` se krátí, tohle ne */ dobB?: string[];
  /** kolik z lidí doma jsou malé děti: bydlí a jedí, ale nepracují a neplatí */ deti?: number;
  /** výjevy v domech, které už hráč viděl (game/vyjevy.ts) */ vyj?: string[];
  /** který výjev patří na které patro: v jednom městě se žádný neopakuje */ vyv?: Record<string, [patro: string, mistnost: number]>;
  /** podzemí pod velkým městem (game/podzemi.ts) */ pz?: import('../game/podzemi').Pz;
  seed: number;
  danger: number;
  biome: string;
  base: { b: number; sec: number; floor: number; flat: number };
  own: string[];
  houses: Record<string, House>;
  doors: Record<string, 0 | 1 | 2>;
  boxes: Record<string, St[]>;
  /** hráč je pryč: kolik dní už doma odpracovali, co za ně přibylo a co se tam stalo */ bez?: {
    dni: number;
    co: Record<string, number>;
    N: string[];
  };
  /** skříně a hromádky, do kterých hráč dal svoje věci (klíče z boxes) */ odl?: string[];
  /** kolik čeho z těch skříní je jeho; kde záznam chybí, bere se všechno */ odlM?: Record<string, Record<string, number>>;
  /** skříně na ulici už mají číslo podle místa, ne podle pořadí */ bx?: 1;
  dead: Record<string, 1>;
  /** koho hráč uspal a do kdy: přežije schody i uložení */ spi?: Record<string, number>;
  /** se kterými sousedy se dnes už pozdravil: číslo dne */ zdrav?: Record<string, number>;
  /** kdo přišel na světlice: kde stojí, do které směny počká a jestli je to známý */ svet?: Prisel[];
  seen: string;
  /** hráč sem poprvé nedošel, donesli ho: první návštěva se počítá, až přijde po svých */ donesen?: 1;
  /** vojenská mapa rozložená ve vlaku u nástupiště: město se odkryje, až do něj hráč vystoupí */ mapa?: 1;
  stations: Record<string, number>;
  /** ve kterém bytě která stanice stojí */ stan?: Record<string, string>;
  /** do kdy hoří kamna a na kolik dní má generátor benzín */ topi?: number;
  benz?: number;
  /** den, kdy tu hráč naposled uvařil: polní kuchyně krmí město, ve kterém stála */ varil?: number;
  puts: Record<string, Put[]>;
  /** uklizený nábytek, čeká na místo */ komora?: Kus[];
  /** kus zvednutý ze země, dokud ho hráč nepostaví: kdyby se hra zavřela, vrátí se zpátky */ vruce?: VRuce;
  crew: Crew[];
  day: number;
  trail: P2[];
  /** označené byty; co = co tam má být, bad = kdo to řekl, lhal, kde = schránka, ve které to je */ tips: {
    key: string;
    ic: string;
    bad?: boolean;
    co?: string;
    kde?: string;
  }[];
  news: string[];
  raid: number;
  met: Record<string, number>;
  /** co zmizelo: 1 = nic nezbylo, 2 = po stromu zůstal pařez, víc = kdy si sousedé rozebrali zeď */ gone?: Record<string, number>;
  /** adresáti dopisů: byt → kdo tam bydlí */ adr?: Record<string, string>;
  board?: Job[];
  /** od kterého dne sem může přijít parta odjinud */ presp?: number;
  /** kolik bojů tu hráč vyhrál */ vyh?: number;
  bday?: number;
  yard?: YardS;
  /** kdy odsud hráč odjel */ left?: number;
  /** 2 = nový generátor podle kraje; bez čísla starý, ať se rozvržení nezmění */ gen?: number;
  /** Moskva: 1 = čtvrť je dostavěná (world/moskva-husto.ts), 0 = zůstává řídká, protože v ní stojí hráčovy domy */ hust?: 0 | 1;
  /** kde měl hráč svoje věci, když se čtvrť dostavovala: tam žádný dům nestojí */ zab?: [number, number, number, number][];
  kraj?: string;
  /** 1 malé, 2 střední, 3 velké; cast = která čtvrť velkého města */ vel?: number;
  cast?: number;
  pasti?: Past[];
  /** uličky mezi vzdálenými dvory, políčka z×1000+x, viz ulicky.ts */ ulicky?: number[][];
  /** cizí pasti, které už hráč našel nebo spustil */ hot?: Record<string, 1>;
  /** komu už hráč sahal do kapsy a který den */ okr?: Record<string, number>;
  /** do kterého dne nepřijde nájezd a kdy přijde určitě */ klidDo?: number;
  vynuc?: number;
  /** co nájezd právě odnáší: po obnovení hry začne nájezd znovu, a tohle se proto vrátí */ korba?: { m?: Mach; L?: St[] };
  /** do kdy stojí dvůr */ stoji?: number;
  /** kolik vydělal prodej */ kasa?: number;
  /** ložiska: druh, místo, vydatnost */ loz?: [string, number, number, number][];
  /** nejvýš tolik kusů pustí sklad dovnitř */ lim?: Record<string, number>;
  /** kolik si nechat doma: pod tuhle hranici se nic neprodá ani neodveze */ min?: Record<string, number>;
  /** o čem už hráč ví, že se to do skladu nevejde */ plno?: string[];
  /** co dvůr přidá do skladu za minutu, když tu hráč není; tokV = dávek výzkumu */ tok?: Record<string, number>;
  tokV?: number;
  /** co za minutu opravdu vyrobí, i když si to dvůr hned zase vezme */ tokM?: Record<string, number>;
  /** za jakých okolností to platí: období, co ve skladu došlo a čeho je po strop; bez toho se přeměří */ tokK?: string;
  /** na co při tom něco čekalo a ve skladu to nebylo: jakmile to přibude, přeměří se */ tokC?: string[];
  /** průměr za celý den, když se přes den střídá, co jede */ tokD?: Record<string, number>;
  /** kolik dávek za minutu která hala stihne, a jestli zrovna má z čeho; v `tok` už jsou započítané */ tokH?: Record<string, [number, 0 | 1]>;
  /** z čeho ve strojích dvůr žije, a nikdo to nedoplňuje: 'stroj:věc' → kolik za minutu ubude; '' = dojíždí poslední várka */ tokR?: Record<
    string,
    number
  >;
  /** kousky, které na dálku ještě nedaly celou věc: počkají na příště */ zlom?: Record<string, number>;
  /** převzaté vchody, kde ještě hráč neřekl, co tam bude platit: klíč a co u toho kdo řekl */ prav?: [string, string][];
  /** čísla města 0 až 100 */ cis?: Record<Cislo, number>;
  /** co má hráč ve městě, když je jinde */ sklad?: St[];
  /** co krajové stroje dávají městu: čím se topí domům, co se nalévá, stožár vysílá */ krs?: { t?: string; c?: 'caj' | 'vino' | 'bylinky'; s?: 1 };
  /** kolik lidí tu dostalo teplý kabát */ kab?: number;
  /** kabáty visí přes léto na věšáku */ vesak?: 1;
  /** účet v místě, kde neplatí peníze */ ucet?: number;
  /** do kdy je věc na ulici vybraná: klicVenku() → čas */ venku?: Record<string, number>;
  /** věci v domech, u kterých se už sedělo nebo hřálo: odkdy to jde zase */ uveci?: Record<string, number>;
  /** ohně, které tu hráč rozdělal; hoří, dokud neodjede */ roz?: string[];
  /** vybrané věci, které hráč rozebral: druh a do kdy by se na nich nic neurodilo */ vybr?: [string, number][];
  /** do kdy je tu hráč hostem, kterého nikdo nenapadne */ host?: number;
  /** u města na hráče ještě někdo čeká; čím přijel, prázdné = pěšky */ uv?: string;
  /** kolik chtějí u závory po nepovedeném smlouvání */ draz?: number;
  /** nabídka zakázek a den, kdy vznikla */ zak?: any[];
  zakD?: number;
  /** pult pod pultem a jestli o něm hráč ví */ pult?: any;
  /** regál armády a kooperativy */ regal?: any;
  /** pult s krajovou věcí: kolik jí zbylo a kdy se to počítalo; r = nikdo z něj ještě nebral a tolik tehdy přibývalo za den */ jen?: {
    d: number;
    n: number;
    r?: number;
  };
  /** co se dnes na trhu přetočilo tam a zpátky: věc → [kolik kusů má hráč navíc, nejvíc, nejmíň] */ toc?: {
    d: number;
    m: Record<string, [number, number, number]>;
  };
  /** zajatci na práci: do kterého dne */ zaj?: number[];
  pultik?: 1;
  /** vraky už jsou rozmístěné */ vraky?: 1;
  /** směnky na prodej */ smen?: any[];
  smenD?: number;
  /** haly v ovládnutých vchodech: 'dům/vchod' */ haly?: Record<string, Hala>;
  // ——— moc ———
  /** opravené trafostanice (bity) a kolik kW odsud může do města */ trafo?: number;
  kwp?: number;
  /** kolik z toho dávají obsazené budovy: druh → kolik jich je a kolik kW dají dohromady */ kwb?: Record<string, [n: number, kw: number]>;
  /** druhy budov, které tu hráč drží */ druhy?: string[];
  /** vyhláška a kdy se dala */ vyhl?: string;
  vyhlD?: number;
  /** kde sídlí pán kraje: 'dům/vchod'; prázdné = nikde */ sef?: string;
  /** co ve městě přibylo po vyřešených problémech a velkých stavbách: [věc, x, z, otočení, etapa stavby] */ nove?: [
    string,
    number,
    number,
    number,
    string?
  ][];
  /** hroby, na kterých hoří hráčova svíčka: 'x/z' */ svicky?: string[];
  // ——— domov ———
  /** kolik lidí tu bydlí; jména mají jen ti z party */ lidi?: number;
  /** nejvíc, kolik jich tu kdy bylo */ lidiMax?: number;
  /** kolik maringotek tu po stěhování stojí, než budou domy */ vag?: number;
  /** vagon, ve kterém přijeli první sousedé */ vagon?: import('../game/vagon').VagonD;
  /** den, kdy přišli první */ lidiOd?: number;
  /** kolik dní jim chybí jídlo nebo teplo */ zle?: {
    jidlo?: number;
    teplo?: number;
    /** půlka velkého kusu uhlí, která ještě hřeje */ zar?: number;
  };
  /** na co se vrhnou nejdřív */ hlavne?: 'stroje' | 'hlidka' | 'sber' | 'zahrady';
  /** co už je na ulici vidět, že tu přibylo: druh stopy → den */ stopy?: Record<string, number>;
  /** kde která věc kolem domova stojí, ať se nestěhuje */ okoli?: Record<string, [number, number] | [number, number, number] | 0>;
  /** co si hráč rozmístil na ulici: druh, střed, natočení, podoba, jestli to patřilo městu, a stálé číslo */ ulice?: [
    string,
    number,
    number,
    number,
    number,
    (0 | 1)?,
    number?
  ][];
  /** poslední číslo, které dostala věc na ulici */ uid?: number;
  /** co hráč na ulici zrovna zvedl: jeho věc, nebo zápis o věci města. Kdyby se hra zavřela, vrátí se to zpátky */ vruceU?: {
    v?: City['ulice'][0];
    g?: string;
  };
  /** nejhezčí stupeň, jaký ulice kdy měla */ uliceMax?: number;
  /** číslo rakety na hřišti, na které visí světelný řetěz */ retez?: number;
  /** obnovená linka 13: od kterého dne jezdí, u které zastávky staví a kdo ji řídí */ linka?: {
    d: number;
    z: [number, number];
    jm: string;
    /** nemá kudy jet */ ne?: 1;
  };
  /** domy, které hráč přistavěl */ pristav?: PristavS[];
  /** čtvrti, o které město povyrostlo za původní kraj */ ctvrte?: { od: number; do: number; ok?: 1 }[];
  /** šířka mapy, pro kterou platí `seen`; nová čtvrť ji změní */ sir?: number;
}
export interface ProbS {
  id: string;
  /** město */ m: string;
  do: number;
  /** velikost: násobí cenu i odměnu */ k: number;
  /** jak se vyřešil a kdy */ jak?: 'sila' | 'obchod' | 'tech';
  den?: number;
  /** hlas z rádia, který kvůli tomu volal */ hl?: string;
}
export interface ZadF {
  /** počítá se podle oken, za kterými někdo bydlí */ okna?: 1;
  /** co chtějí: věc, nebo skutek (pořadí v seznamu frakce) */ i?: string;
  s?: number;
  n: number;
  /** stav počítadla na začátku */ od?: number;
  /** kolikátým postaveným strojem to začalo */ sn?: number;
  /** komu už hráč kvůli tomu něco dal: dvakrát tentýž je pořád jeden */ kdo?: string[];
  do: number;
}
export interface StavS {
  id: string;
  /** město */ m: string;
  /** hotové fáze a kolik čeho už je na místě */ f: number;
  dano: Record<string, number>;
  /** do kdy se staví rozdělaná fáze */ do?: number;
  /** cíl dálkové trati */ kam?: string;
  /** její koleje už leží */ kol?: 1;
  /** záznam čtvrti, ve které stojí staveniště */ kde?: string;
  hotovo?: number;
}
/** Pán čtvrti: 0 ještě se neviděli, 1 mluvili spolu, 2 spojenec, 3 poražený. */
export interface PanCtvrti {
  s: 0 | 1 | 2 | 3;
  /** kdy se to stalo */ d: number;
  /** do kterého dne se zlobí, že hráč drží s jeho sokem */ zlo?: number;
  /** co na něj hráč už ví nebo co mu dokázal */ vi?: Record<string, number>;
}
/** Moskva: sedm pánů, sedm věží, město pod zemí a mikrofon. Kdo tam nebyl, ten nic z toho nemá a nic mu nechybí. */
export interface MosS {
  /** den prvního příjezdu */ den: number;
  /** rozsvícené věže: čtvrť → den */ maj: Record<number, number>;
  pan: Record<number, PanCtvrti>;
  /** hotová patra věží: 'čtvrť/patro' */ vez: Record<string, number>;
  /** nejvyšší patro, kam se hráč v které věži dostal */ vys: Record<number, number>;
  /** pětníky: dole se jinak neplatí */ pet: number;
  /** stanice, které hráč zná: kdy tam byl poprvé */ st: Record<string, number>;
  /** prošlé tunely: číslo → den */ tun: Record<string, number>;
  /** kterým koncem hráč do tunelu vešel */ kon?: 0 | 1;
  /** kudy hráč do metra sešel, když to nebylo v téhle čtvrti: tam nahoru se neplatí */ vstup?: string;
  /** pověst dole 0 až 100 */ dole: number;
  /** co je dnes vyřízené: klíč → den */ dnes: Record<string, number>;
  /** co se stalo jednou provždy */ byl: Record<string, number>;
  /** pavilony výstaviště: kraj → den */ pav: Record<string, number>;
  /** co už je rozsvícené a ještě za to není odměna: scéna nedoběhla do konce */ dluzi?: string[];
  /** sestup z výstaviště do metra už běží: dojde se až dolů, i když se hra zavře na půl cesty */ dolu?: 1;
  /** hráč omdlel a ještě se neprobral: 'čtvrť/patro' věže, nebo 'ulice' */ mdlo?: string;
  /** hráč padá o patro níž: čtvrť, patro, co se řekne, kolik to bolí. Platí, i když se hra zavře dřív, než dopadne */ pad?: [
    number,
    number,
    string,
    number
  ];
}
export interface MocS {
  /** kraj → kdy padl jeho pán (kladné), nebo kdy se s ním hráč dohodl (záporné) */ sef: Record<string, number>;
  /** kraje, které svítí celé */ kraje: Record<string, number>;
  /** trať k sousedům, která se otevřela, když skončil pán: kraj → kam vede */ trat?: Record<
    string,
    { k: string; m: string; po: string; den: number }
  >;
  prob: ProbS[];
  /** kdy se který problém naposledy stal */ bylo: Record<string, number>;
  zad: Record<string, ZadF>;
  /** dosažené stupně přízně, ať se nový ohlásí jednou */ stup: Record<string, number>;
  st: StavS[];
  /** vedení: město → odkud do něj vede */ ved: Record<string, string>;
  /** osady: místo → od kdy a kdo je vede; malé i města, kde má hráč byt a nebydlí */ osady: Record<string, { den: number; kdo: string }>;
  /** přirážka cen z tisku talónů, 0 až 1 */ infl: number;
  dary: string[];
  hacky: string[];
  nab?: string[];
  p5?: { id: string; od: number; z: number };
  hot: { id: string; den: number; za: number }[];
  /** kosmodrom: co je na rampě, kolikrát se letělo a jaké družice krouží */ rak?: {
    dano: Record<string, number>;
    n: number;
    dru: Record<string, number>;
  };
}
export const novaMoc = (): MocS => ({
  sef: {},
  kraje: {},
  prob: [],
  bylo: {},
  zad: {},
  stup: {},
  st: [],
  ved: {},
  osady: {},
  infl: 0,
  dary: [],
  hacky: [],
  hot: []
});
/** Čidlo: na co se dívá a kdy řekne ano. z zásoba věci, a akumulátory v %, n noc, r nájezd, t teplota, k kouř, s signál z velínu. */
export interface Cidlo {
  k: 'z' | 'a' | 'n' | 'r' | 't' | 'k' | 's';
  /** věc, na kterou se dívá */ i?: string;
  /** 1 nad, −1 pod hranicí */ o?: 1 | -1;
  n?: number;
  /** až sem to má dojet, než zase vypne */ m?: number;
  /** číslo signálu */ s?: number;
  /** opak: ve dne, v klidu, když nesvítí */ ne?: 1;
  /** paměť: právě říká ano */ on?: 1;
}
/** Kdy má něco běžet. a = stačí jedno čidlo. */ export interface Rizeni {
  p: Cidlo[];
  a?: 1;
}
/** Signál z velínu: žárovka, na kterou čekají stroje. h = dát vědět, když se rozsvítí. */ export interface Signal extends Rizeni {
  on?: 1;
  h?: 1;
}
/** Stroj na dvoře. in = zásoba vstupů, out = hotové kusy, p = rozdělaná práce 0–1, f = co vydává (výdej), am = rány v kulometu. */ export interface Mach {
  id: number;
  k: string;
  x: number;
  z: number;
  r: number;
  hp: number;
  rec: number;
  in: Record<string, number>;
  out: number;
  p: number;
  f?: string;
  /** kulomet: kolik má ran, a kolik kusů které ráže to je */ am?: number;
  nb?: Record<string, number>;
  /** stupeň: 1 a 2 = vylepšený */ lv?: number;
  /** porucha: stojí, dokud ji někdo nevyřeší; pd = den, kdy se spraví sama */ po?: string;
  pd?: number;
  /** hoří ještě tolik sekund */ oh?: number;
  /** akumulátor: kolik má v sobě kW·s */ e?: number;
  /** mazlíček: jede třikrát rychleji */ obl?: 1;
  /** na kolik várek ještě stačí hnojivo; hz = které, bez toho ledek */ hn?: number;
  hz?: string;
  /** který výrobek dělá: pořadí receptů se výzkumem mění */ co?: string;
  /** moduly ve stroji a rozdělaný kus navíc */ mo?: string[];
  vb?: number;
  /** totéž zvlášť pro každou vyráběnou věc */ vbp?: Record<string, number>;
  /** výhybka: co smí kterým směrem a kam přednostně */ vf?: Record<number, string>;
  vp?: number;
  /** výhybka: věc, kterou drží, je ze zásob, ne nově vyrobená */ fz?: 1;
  /** vozovna: kolik má vozíků */ voz?: number;
  /** vozíky sem nemají jezdit */ bv?: 1;
  /** kolik vedlejšího produktu čeká, až bude mít kam téct */ ob?: number;
  /** jede naplno: rychleji, ale dýmí a kazí se */ dor?: 1;
  /** přestavby krajovou věcí: tulská hlaveň, uralský plát, velké podvozky, kontejnery navrch */ pr?: Partial<
    Record<'hl' | 'pl' | 'pv' | 'ko', number>
  >;
  /** bedna u stroje: co mu smíšený pás podal navíc */ bed?: Record<string, number>;
  /** vrak z prvního dne: opraví se jinými díly než ostatní stroje */ kv?: 1;
  /** překladiště a kombajn: co má na rampě nebo v násypce */ pri?: [string, number][];
  /** překladiště: jen tuhle věc sem auta vozí, bez ní cokoli */ jen?: string;
  /** elektrolýza: kolik vteřin už lázeň tuhne */ zt?: number;
  /** lázeň: rozjetá várka doběhne na starý příkon, i když stroj mezitím dostal modul nebo stupeň */ dob?: number;
  /** rampa: kdy naposled vystřelila */ den?: number;
  /** kdy má běžet; bez něj pořád */ kdy?: Rizeni;
  /** proud dostane: 1 první, −1 až co zbude */ pt?: 1 | -1;
  /** ústav: pro který výzkum je rozdělaná dávka */ vy?: string;
  /** kolikátý postavený: podle toho se pozná, co přibylo od zadání úkolu */ nv?: number;
  /** stavěl se se slevou od Odborů? Tolik se za něj i vrátí. Starší stroje to nevědí */ sl?: 0 | 1;
}
/** Hala v ovládnutém vchodě: která stavba, který recept, kolik pater. */ export interface Hala {
  k: string;
  rec: number;
  n: number;
  p: number;
  st?: string;
  co?: string;
  kdy?: Rizeni;
  pt?: 1 | -1;
  /** která patra to jsou, od prvního přestavěného */ pa?: number[];
}
/** Šablona: kus dvora, který jde postavit znovu. */ export interface Sablona {
  cs: string;
  w: number;
  d: number;
  /** co = co stroj vyrábí: pořadí receptů se kraj od kraje liší */
  m: {
    k: string;
    x: number;
    z: number;
    r: number;
    rec: number;
    co?: string;
    f?: string;
    mo?: string[];
    vf?: Record<number, string>;
    vp?: number;
    /** stupeň vylepšení a kolik vydrží (jen pro krok zpět) */ lv?: number;
    hp?: number;
    /** kolikátý postavený stroj to byl a jestli byl se slevou (jen pro krok zpět a stěhování) */ nv?: number;
    sl?: 0 | 1;
    voz?: number;
    bv?: 1;
    dor?: 1;
    pr?: Mach['pr'];
    kdy?: Rizeni;
    pt?: 1 | -1;
    /** překladiště: co jediné se na něj vykládá */ jen?: string;
  }[];
  b: { x: number; z: number; d: number; x2?: 1; l?: 1 | 2; u?: 1 | 2 }[];
  /** potrubí */ t?: [number, number][];
}
/** Díl pásu: d = směr 0 S, 1 V, 2 J, 3 Z; its = věci od nejdál k nejblíž [co, poloha 0–1, odkud přijely]. */ export interface Belt {
  x: number;
  z: number;
  d: number;
  /** věc, kde na pásu je, odkud přijela, a jestli je ze zásob (nikdo ji teď nevyrobil) */ its: [string, number, number, 1?][];
  x2?: 1;
  /** rychlejší pás */ l?: 1 | 2;
  /** podchod: 1 vjezd, 2 výjezd */ u?: 1 | 2;
}
export interface YardS {
  m: Mach[];
  b: Belt[];
  n: number;
  /** noc posledního nájezdu a posledního varování */ raid?: number;
  warn?: number;
  arm?: number;
  wave: number;
  made: Record<string, number>;
  /** kolikrát už který druh přišel a kdo naposled */ byli?: Record<string, number>;
  byl?: string;
  /** nejvíc kusů, kolik kdy stálo: zkušenost se dává jen za nové */ nej?: Record<string, number>;
  /** potrubí: dlaždice z×1000+x */ tr?: number[];
  /** co mají vozíky zrovna naložené, ať se to při zavření hry neztratí */ nv?: [string, number, 1?][];
  /** co teče v potrubí: [jedna z jeho dlaždic, co, kolik] */ tq?: [number, string, number][];
  /** plán závodu: co, kolik, kolik už bylo na začátku */ norma?: Norma;
  /** kolik plánů po sobě je splněných */ serie?: number;
  /** signály z velínu */ sig?: Signal[];
  /** 0 = při nájezdu nemá obrana přednost */ obr?: 0;
}
/** Plán závodu na pár dní. */ export interface Norma {
  od: number;
  do: number;
  c: [string, number, number][];
  /** jak to vypadalo o půlnoci, když čas běžel ve velkém kuse: splněno, nebo ne */ pul?: 0 | 1;
}
/** Úkol z nástěnky. */ export interface Job {
  id: string;
  k: 'sezen' | 'zabij' | 'byt' | 'oprav' | 'parta';
  i: string;
  n: number;
  h: number;
  r: St[];
  on?: boolean;
  key?: string;
  /** číslo domu ze starších her */ no?: number;
  /** adresa a adresát: úkol se píše i v zápisníku, když je hráč v jiném městě */ kde?: string;
  kdo?: string;
  /** kdo lístek napsal */ od?: string;
  /** hodnota práce: podle ní je odměna i zkušenost */ hod?: number;
  /** k věcem i tolik rublů */ rub?: number;
  /** ve městě je toho málo, proto víc platí */ mal?: 1;
  /** přespolní: jak je zle tam, odkud přišli */ sil?: number;
  /** do kterého dne se zdrží */ do?: number;
}
/** Hlas na stupnici rádia. */
export interface HlasS {
  /** id velkého hlasu, nebo 'm:předloha:semínko:město' */ id: string;
  /** místo, kam se za ním jede; u těch, co se hýbou, odkud vyjeli */ m: string;
  /** kde na stupnici */ x: number;
  /** od kterého a do kterého dne je slyšet */ od: number;
  do: number;
  /** 0 nikdo ho ještě neposlouchal, 1 slyšel jsi ho, 2 byls u něj */ st: 0 | 1 | 2;
  /** 0 blízký, 1 troufalý, 2 daleký */ sl: 0 | 1 | 2;
  /** nejsilnější signál, na jaký ho hráč slyšel: podle něj ví, co říká a odkud */ s?: number;
  /** nevěří mu */ ver?: 0;
  /** číslo ke dveřím a co z něj bylo slyšet, ? = nebylo */ kod?: string;
  vi?: string;
  /** písnička: města, ze kterých ji poslouchal */ kde?: string[];
  /** kdy je na místě soupeř (minuty) */ r?: number;
  /** ten, co jezdí, čeká na hráče v tomhle městě */ tu?: string;
  /** hráč už na tom místě byl */ byl?: 1;
  /** donesla ho noční obloha: slyšet je, i když je půl Svazu daleko */ nebe?: 1;
}
export interface DarS {
  id: string;
  /** kde a ve kterém městě stojí; bez čísel ještě nestojí nikde */ x?: number;
  z?: number;
  ry?: number;
  m?: string;
  /** kolikrát ho hráč odklidil kvůli stavbě */ off?: number;
  /** od kterého dne doma stojí */ od?: number;
  /** místo mu vybral hráč: stojí přesně tam, kam ho dal */ muj?: 1;
}
export interface Smery {
  hod: Partial<Record<SmerId, number>>;
  jdu?: SmerId;
}
export interface HlasyS {
  L: HlasS[];
  /** jak který dopadl: 1 dobře, 2 je po něm */ h: Record<string, 1 | 2>;
  /** co u něj hráč zvolil a jestli se to povedlo: podle toho místo vypadá i napříště */ jak?: Record<string, [volba: number, ok: 0 | 1]>;
  /** kdy se na kterém místě stupnice ozve další */ dal: [number, number, number];
  /** kraje, kde hráč opravil vysílač */ pre: string[];
  /** kraje, jejichž stanice zmlkla a nikdo ji ještě neopravil, i když už se o tom nemluví */ nem?: string[];
  /** kraj, odkud se má někdo ozvat jako další */ zve?: string;
  dary: DarS[];
  /** o kolik kilometrů dál slyší */ dosah: number;
  /** poslední předlohy malých hlasů, ať se hned neopakují */ mal: string[];
  /** malý hlas, u kterého hráč zrovna byl: než odejde, zůstane všechno stát */ po?: { id: string; m: string; zle?: 1 };
  /** kolikrát už slyšel Moskvu a co mu řekla posledně */ mos?: number;
  mosS?: string;
  /** co se stalo doma, zatímco byl hráč u hlasu; řekne se to v příštím městě */ vzk?: string[];
  /** darované sáně už stojí, kde mají: starší hra se srovnává jen jednou */ sane?: 1;
  /** závody, o kterých hráč ví: kdy tam soupeř dorazí. Platí, i když volání mezitím utichlo */ zav?: Record<string, number>;
}
/** Tma, která si bere zpátky: co zhaslo, komu to hrozí a kde hráč světlo podržel. */
export interface TmaS {
  /** zhaslá města: od které noci, který pán, do které noci to nejdéle potrvá */ m: Record<
    string,
    {
      n: number;
      k: string;
      zp: number;
      op?: 1;
      rek?: 1;
      /** kolik lidí odtamtud přečkává u hráče doma */ u?: number;
      /** a ve kterém jeho městě kolik */ uk?: Record<string, number>;
    }
  >;
  /** kdo je na řadě: město, noc, kdy to přijde, a pán, který za tím je */ hr?: { m: string; n: number; k: string; rek?: 1; hl?: 1 };
  /** před touhle nocí se nic nového nezačne */ od: number;
  /** město → do které noci určitě vydrží */ st: Record<string, number>;
  /** město → kolik lamp navíc tam hráč poslal (zůstávají) */ la: Record<string, number>;
  /** města, kde místní hlídku vyučili hráčovi lidé */ vy?: Record<string, 1>;
}
/** Co si pán odvezl a hráč to může získat zpátky: člověk z party, nebo celý stroj. */
export interface VzalS {
  typ: 'clovek' | 'stroj';
  id: string;
  cs: string;
  /** do které noci to nejdéle drží, pak se to vrátí samo */ do: number;
  m?: Mach;
  /** ve kterém městě stroj stál */ kde?: string;
  /** zaplacený nebo vybojovaný na dálku: čeká, až bude hráč doma */ zpet?: 1;
  /** už se o tom mluvilo */ rek?: 1;
}
/** Co si pán kraje o hráči pamatuje a co chystá. */
export interface PanS {
  /** noc, na kterou něco chystá, a co to bude (vybere si to až ten den) */ noc?: number;
  tah?: string;
  tahN?: number;
  /** poslední tahy, nejnovější první */ byly: string[];
  /** kolikrát přišel, odešel s prázdnou, uspěl a dostal zaplaceno */ n: number;
  odr: number;
  usp: number;
  plat: number;
  /** do které noci drží slovo */ klid?: number;
  /** co hráči vzal a dá se to získat zpátky */ ma?: VzalS[];
  /** která noc mluvil naposled a čím, ať se neopakuje */ rekl?: number;
  vety?: string[];
  /** co na něj hráč ví od těch, kdo mu platili */ slab?: 'straze' | 'dopis' | 'upis';
  /** jak dopadla poslední noc */ posl?: 'odrazen' | 'otocen' | 'uspel' | 'plat' | 'nic';
}
/** Neklid: co se které noci už stalo, ať je strach vzácný a poctivý. */
export interface NeklidS {
  /** drobnost → noc, kdy byla naposled */ d: Record<string, number>;
  /** noc, na kterou platí plán, a co v ní bude */ n?: number;
  typ?: 'klid' | 'plane' | 'najezd';
  /** kolik znamení už zaznělo */ kr?: number;
  /** poslední plané poplachy, ať se neopakují */ byly?: string[];
}
/** Co hráč řekl celému Svazu a jak dlouho to ještě působí (viz game/vysilani.ts). */
export interface VysS {
  /** která noc už svoje vysílání měla a kolik jich bylo celkem */ noc: number;
  n: number;
  /** do kterého dne chodí lidé za hlasem a čekají kupci */ lide?: number;
  trh?: number;
  /** o co si hráč kupcům řekl: s tím přijedou */ chce?: string[];
  /** do které noci města hlídají */ tma?: number;
  /** který den zaklepe pomocník a kdo to je: ozval se už v rádiu */ ruce?: number;
  jde?: Clovek;
  /** kdy který pán slyšel vzkaz a kdy hrála která kazeta */ pan?: Record<string, number>;
  pasky?: Record<string, number>;
}
export interface Save {
  v: 4;
  name: string;
  cls: string;
  // ——— postava ———
  zena?: boolean;
  tvar: Tvar;
  /** hotová fotka (data URL) */ foto?: string;
  /** co na sobě měl hráč, když se fotil */ fotoK?: string;
  /** rodný kraj */ rod: string;
  str: string[];
  dov: Record<Dov, number>;
  /** vybrané schopnosti */ umi: string[];
  cesty: string[];
  /** co si má ještě vybrat: [dovednost, práh] */ volby: [Dov, number][];
  /** proti opakování: klíč → [kdy, kolikrát] */ cv: Record<string, [number, number]>;
  uc: Ucin[];
  /** kolikrát dnes: klíč → [den, počet] */ dnes: Record<string, [number, number]>;
  rub: number;
  // ——— lidé a svět ———
  parta: Crew[];
  /** co osady poslaly od poslední zprávy */ osy?: {
    od: number;
    rub: number;
    v: Record<string, number>;
    /** z podzemí kterého města kolik kusů */ p?: Record<string, number>;
  };
  /** kde je hráč v úvodu; hotový úvod tu není */ uvod?: UvodS;
  lide: Record<string, Clovek>;
  /** pověst: k:kraj, f:frakce, m:město → −100 až 100 */ pov: Record<string, number>;
  /** režisér: co hráč kdy naposledy viděl (den) */ vid: Record<string, number>;
  plany: string[];
  hrnec: string[];
  /** jídla od lidí: kdo je hráče naučil, kde a co k tomu řekl; s = už si k němu sedli spolu */ odKoho?: Record<
    string,
    { id: string; jm: string; f: boolean; m: string; v: number; s?: 1 }
  >;
  /** z čeho už byla břečka: suroviny podle abecedy, spojené plusem */ brecky?: string[];
  /** generátor doma smí pálit i pálenku */ lihem?: 1;
  /** deník: [kdy, ikona, řádek] */ denik?: [number, string, string][];
  seed: number;
  city: string;
  cities: Record<string, City>;
  t: number;
  hp: number;
  food: number;
  water: number;
  warm: number;
  nrg: number;
  rad: number;
  /** náboj baterky v procentech */ light: number;
  /** kolik procent benzínu je v petrolejce; s baterkou nemá nic společného */ lamp?: number;
  torch: boolean;
  boots: boolean;
  xp: number;
  lvl: number;
  pts: number;
  /** body z pasu, které si hráč na začátku nerozdal: zvednou jen vlastnost, zvyk k nim nepatří */ pasB?: number;
  a: Record<Attr, number>;
  perks: Record<string, number>;
  inv: St[];
  eq: Partial<Record<Slot, St>>;
  hold: 'zbran' | 'zbran2';
  store: St[];
  goals: Record<string, number>;
  stats: Record<string, number>;
  last: number;
  /** co se hráč teprve dozví: noviny na ráno, co se stalo v noci, vzkazy na první volnou chvíli */ ceka?: {
    r: string[] | null;
    dni: number;
    noc: string[];
    vz: string[];
  };
  /** časy ranních záloh z posledních dnů: k nim se dá vrátit */ zal?: number[];
  over?: boolean;
  pick?: string[];
  evs?: string[];
  /** nebezpečí: 0 menší, 1 běžné, 2 větší */ dif?: number;
  /** město, kde hra začala: podle něj je daná síla všech míst */ zac?: string;
  /** kolik minut v záření ještě vydrží filtr v plynovce */ filt?: number;
  /** smrt je konec */ tvrdy?: boolean;
  /** kolikrát po sobě se co nepovedlo */ smula?: Record<string, number>;
  /** nalezené kazety a zachycené rozhlasové stanice (kraje) */ pasky?: string[];
  stanice?: string[];
  /** hlasy za tmy */ hl?: HlasyS;
  /** vlastní vysílání */ vys?: VysS;
  /** kým se hráč stává: kolikátou hodnost má v kterém směru a za kterým zrovna jde */ smery?: Smery;
  /** která noc už měla své velké leknutí */ lek?: number;
  /** okraj světla: co tma vzala a co chce */ tma?: TmaS;
  /** pánové krajů: co si pamatují a co chystají */ pani?: Record<string, PanS>;
  neklid?: NeklidS;
  /** kolikrát už hráč viděl který pohled z očí: napoprvé trvá déle */ oci?: Record<string, number>;
  /** který pohled z očí byl poslední: dvakrát po sobě se neukáže */ ociP?: string;
  /** a kdy to bylo */ ociT?: number;
  /** kraje, kam už hráč přijel vlakem */ vlakK?: string[];
  /** město, kde má hráč hlavní domov */ dom?: string;
  mapy?: string[];
  /** co už hráč vyfotil: město:dům */ album?: string[];
  /** pohlednice z celého Svazu */ poh?: Record<string, Poh>;
  /** sliby lidem a jiné závazky */ ukoly?: Ukol[];
  /** co má přijít později: příhoda, den, s kým */ navaz?: { id: string; den: number; kdo?: string; /** ve kterém městě a bytě */ u?: string }[];
  /** obce, kde hráč opravil studnu: pije v nich zadarmo */ studny?: string[];
  /** co hráč zahlédl z cesty na místě, kde ještě nebyl: až tam přijde, najde to */ nalezy?: Record<string, string[]>;
  /** město, které svítilo pod křídlem a na mapě není: délka, šířka a den */ svetla?: [lon: number, lat: number, den: number][];
  /** co si hráč při výjezdu odložil na cestu: odkud to vzal a co to je. Kdo nedojel, tomu se to vrátí */ nacestu?: {
    /** co s tělem udělaly příhody cestou: přičte se při příjezdu */ telo?: Partial<Record<'food' | 'water' | 'warm' | 'nrg', number>>;
    L: [string, St][];
    rub?: number;
    nad?: [string, number | undefined];
    /** výstroj přibalená při odjezdu: odkud, kam a co */ prib?: [string, string, St][];
    /** cestou se už něco stalo: kam a čím se jelo a kdo si na hráče u cíle počká; taková cesta se po načtení dojede */ jede?: {
      c: any;
      boj?: [string, number];
    };
  };
  /** pes, kočka */ zver?: string[];
  /** kolik čísel k trezorům zná */ kody?: number;
  /** kde hráč při uložení stál: město a políčko, uvnitř i dům, vchod a patro */ kde?: {
    m: string;
    x: number;
    z: number;
    r: number;
    b?: number;
    s?: number;
    f?: number;
  };
  /** koho hráč slíbil odvézt a kam; kde na to čeká ten, kdo u hráče nebydlí; jede = už nastoupil */ vezu?: {
    id: string;
    kam: string;
    kde?: string;
    jede?: 1;
  }[];
  /** auta: kde stojí, v jakém jsou stavu, co vezou */ auta?: any[];
  /** ekonomika: den, zásoby, otřesy */ svaz?: any;
  /** rozsvícená města: který den */ svit?: Record<string, number>;
  /** do kdy je nebe čisté: večer, kdy se město rozsvítí */ jasno?: number;
  /** co hráč ví o cenách: město → [den, dvanáct znaků] */ cenik?: Record<string, [number, string]>;
  krivky?: Record<string, [number, string]>;
  /** známé otřesy */ zpr?: string[];
  zak?: any[];
  trasy?: any[];
  /** kdo je z domova na výpravě a kdy se vrátí */ vypravy?: import('../game/vyprava').Vyprava[];
  /** kdo s kým z party a z domova vychází (game/vztahy.ts); klíč jsou dvě id s čárou */ vzt?: Record<string, import('../game/vztahy').Vztah>;
  /** kdy se mezi nimi smí zase něco stát */ vztT?: number;
  /** svatba, která se právě slaví: kdo, kde a do kdy se tančí. Kdo hru zavřel uprostřed, tomu zbytek večera uběhne po načtení */
  slavi?: { a: string; b: string; m: string; do: number };
  /** která chvíle mezi lidmi byla naposledy kdy */ vztB?: Record<string, number>;
  /** vlastní krám (game/kram.ts) */ kram?: import('../game/kram').Kram;
  /** zavřené krámy v bývalých domovech: město → krám */ kramy?: Record<string, import('../game/kram').Kram>;
  /** opravené úseky kolejí a rozdělané práce v kraji */ trate?: string[];
  /** projeté cesty mezi městy, každá jednou: 'a|b' podle abecedy */ pout?: string[];
  /** hráč se cestou zastavil: kde, a kam měl namířeno */ pak?: {
    z: string;
    kam: string;
    /** krmení na druhý úsek: cestou na zastávku ho nikdo nesní */ krm?: [string, number];
  };
  /** města, kde podle železničářů stojí v depu stará pára */ depa?: string[];
  prace?: { typ: string; k: string; do: number; od?: number }[];
  /** koupená auta z nabídek, ať se neobjeví znovu */ koupA?: string[];
  /** známá malá místa */ zna?: string[];
  /** opravené zastávky na trati a kdy to bylo */ zast?: Record<string, number>;
  /** přehrazené úseky trati: kde, čím, kdo a do kdy */ zatar?: ZatarS[];
  /** vagony z trati, které čekají na připojení */ vagNaz?: string[];
  /** komu hráč pomohl na silnici (game/zachranar.ts) */ zachr?: import('../game/zachranar').Zachraneny[];
  /** zítřejší noviny (game/vydani.ts) */ vyd?: import('../game/vydani').VydS;
  /** první snímek z družice (game/snimek.ts) */ sni?: import('../game/snimek').SnimekS;
  /** kdo čeká na místě přistání (game/kasym.ts) */ kasym?: import('../game/kasym').KasymS;
  /** malá místa, odkud už hráčovo letadlo jednou vzlétlo: tam zase sedne */ drahy?: string[];
  /** odpojené vagony, které stojí na nádraží */ odst?: { v: string; kde: string; n?: string }[];
  /** uložená složení vlaku */ sest?: string[][];
  /** den, kdy vyjel expres přes celou zemi */ expres?: number;
  /** kdy vyjel z první stanice a odkdy se jezdí */ exOd?: [number, number];
  /** u kterého zátarasu hráč vystoupil z osobního vlaku a na které straně */ zs?: { z: string; s: number };
  /** kolik z Velké cesty už bylo oslaveno */ vcM?: number;
  /** zboží koupené po rádiu na cestě */ dodavky?: { i: string; n: number; do: number; kam: string }[];
  /** rozjetá cesta, když ji něco přerušilo */ jede?: any;
  /** 0 = s obytným vlakem se cestuje postaru, po mapě */ uvnitr?: 0;
  /** hráč dovolil přitopit na příští cestě i svěřeným nákladem */ topSv?: 1;
  /** 0 = kolo, sáně a drezína nejedou osobním vlakem s hráčem, zůstanou stát */ zavaz?: 0;
  /** velká vánice: ohlášená, nebo už zuří */ van?: VanS;
  /** jiný začátek: hraje se první noc mimo domov, viz game/zacatky.ts */ prolog?: import('../game/zacatky').ZacS;
  /** střet, který příhoda ohlásila a ještě není dobojovaný: kdo, kolik jich zbývá, ve kterém městě a kdo z mluvících to byl */ stret?: {
    kdo: string;
    n: number;
    m: string;
    u?: string;
    /** hráč přijel autem a to stojí vedle něj */ vuz?: 1;
    /** přijel vlastním vlakem: kdo začíná a s kolika životy se k němu dostali */ vl?: { prvni?: 1; zi?: number };
  };
  /** karty: kolikrát se hrálo, výhry, prohry a kolikrát dnes */ karty?: { n: number; v: number; p: number; den?: number; dnes?: number };
  /** rozehraná partie: co leží na stole a s kým se hraje. Kdyby se hra zavřela, vrátí se to */ stul?: {
    z: import('../game/karty').Sazka;
    kdo: string;
  };
  /** stopa ve sněhu, kterou hráč našel */ sl?: SlidaS;
  /** co ho čeká na konci stopy, kterou už došel, a kde to je */ slk?: { id: string; kn: number; c: string; kl?: string };
  /** co na konci stopy stojí dál, i když hráč odejde: sněhulák, bouda. stav = jak to dopadlo, do = kdy to zmizí */ slz?: {
    kl: string;
    k: string;
    c: string;
    x: number;
    z: number;
    ry: number;
    do: number;
    stav?: string;
  }[];
  /** po velké vánici: kdy skončila, odkdy byla a kde */ povan?: { d: number; od: number; kr: string };
  /** vlak stojí mezi městy: kde, odkdy, kdy k němu někdo přijde a jestli už to hráč ví */ vst?: {
    id: string;
    od: number;
    v: number;
    h?: 1;
    /** už na ně hráč zahoukal */ p?: 1;
  };
  /** hráč je ve svém vlaku; j = kam vlak zrovna jede, km = kolik ujel od posledního vystoupení, od = kde to bylo, tempo = jak rychle za jízdy utíká čas */ vlak?: {
    a: string;
    tempo?: number;
    km?: number;
    od?: string;
    j?: JizdaV;
    /** ve kterém městě se hráč z vlaku rozhlédl periskopem: až vystoupí, má okolí nádraží na plánu */ rozh?: string;
    /** co ráno dozrálo ve skleníku: den, a u každé zeleniny kolik se snědlo k snídani a kolik je v nákladu */ uroda?: {
      d: number;
      c: [string, number, number][];
      zbylo?: number;
      /** do kdy přepravka stojí; jinak do poledne */ do?: number;
    };
    /** co si hráč ve vlaku vzal sám: kdy a co, nejnovější první; „samovar“ = čaj */ vzal?: [number, string][];
  };
  /** kde už hráči nabídli, ať se přistěhuje, a kdy naposled */ nabK?: string[];
  nabD?: number;
  /** koupené cizí dluhy */ smenky?: any[];
  /** pevná cena: které zboží, za kolik, do kdy */ pevna?: { zb: string; m: number; do: number };
  /** co už je vyzkoumané */ vyz: string[];
  /** na čem ústavy dělají, co mají hotové, co je ve frontě a kolikátý stupeň má výzkum bez konce */ vyzT?: string;
  vyzP?: Record<string, number>;
  /** vrak, na který dvůr šetří díly; r = co si kvůli němu hráč nechává: město, věc, kolik to bylo předtím a kolik teď */ hlid?: {
    a: string;
    r?: [string, string, number, number][];
  };
  vyzF?: string[];
  vyzN?: Record<string, number>;
  /** města, frakce, velké stavby, pětiletky */ moc: MocS;
  /** trofeje, které už doma jsou, a kdo z party si doma udělal kout: den; záporný = kdy začal chodit s hráčem */ trof?: Record<string, number>;
  kout?: Record<string, number>;
  /** Moskva, když v ní hráč byl */ mos?: MosS;
  /** uložené kusy dvora */ sablony?: Sablona[];
  /** kolik čeho chce hráč nosit u sebe */ nosit?: Record<string, number>;
  /** recept, na který hráč shání věci */ pin?: string;
  /** město s dílnou, pro kterou je shání */ pinM?: string;
  /** druhy věcí, které už měl v ruce */ znam?: string[];
  /** krajové věci, které už držel: kraj → den */ krj?: Record<string, number>;
  /** světelná mapa doma: kraj → den, kdy z něj hráč něco přinesl domů; `ma` = mapu už dostal */ mapaD?: Record<string, number>;
  /** do kterého dne platí předpověď ze sondy */ sonda?: number;
  /** věc na úkol → kolik skříní, kde bývá, bylo prohledáno marně */ marne?: Record<string, number>;
  /** ranní zprávy: den, nadpis, řádky */ zpravy?: [number, string, string[]][];
  /** batoh se srovná sám, když hráč přijde domů */ samo?: 1;
  /** dřívější volba pro všechny vozy naráz; teď ji má každý svou, viz `vyl` u vozu */ vylV?: 1;
  /** druhy věcí pod zámkem */ zamky?: string[];
  /** co dělají parťáci v boji; bez záznamu bojují po svém */ rozkaz?: 'sami' | 'umne' | 'kryj' | 'cil' | 'ticho';
  /** komu hráč dluží a do kterého dne */ dluhy?: {
    kdo: string;
    kolik: number;
    do: number;
    mesto: string;
    den?: number;
    /** do kterého dne je započítaný úrok */ ur?: number;
    /** pokuta, ne půjčka */ pok?: 1;
  }[];
}
export const hook = {
  /** těsně před uložením */ pred: () => {},
  saved: () => {},
  /** nová hra nebo načtená */ nacteno: () => {},
  /** běžné úložiště hru nevzalo; `nic` = nevzala ji ani záloha */ plno: (_nic: boolean) => {}
};
export let S: Save = null as any;
rodPodle(() => !!S?.zena);
/** Velká vánice. */
export interface SlidaS {
  id: string;
  /** město, ve kterém leží */ c: string;
  /** která ze dvou nebo tří věcí je na konci */ kn: number;
  /** kudy vede, po dlaždicích */ L: [number, number][];
  /** kam až po ní hráč došel */ i: number;
  od: number;
  do: number;
  jde?: 1;
  /** co leželo cestou, už má */ vz?: 1;
  /** kde přesně na konci něco stojí a jestli už to hráč viděl */ p?: [number, number, number];
  vi?: 1;
}
export interface VanS {
  od: number;
  do: number;
  kr: string;
  /** kdy přijde další díl */ dal: number;
  /** co už se stalo */ b: string[];
  /** začala */ zac?: 1;
  /** ve kterých domech jsou utěsněná okna a na kterých dvorech natažené lano; 1 = doma, ze starší hry */ ut?: 1 | string[];
  lano?: 1 | string[];
  /** kdy hráč naposledy odházel dveře */ dv?: number;
  /** kolik dní bylo doma zle (starší hry: jen součet) */ zle?: number;
  /** kde lidem chybělo jídlo nebo teplo a kolikrát */ kde?: Record<string, number>;
}
/** Přehrazená trať: pán kraje na ni poslal lidi, nebo ji zavál sníh. */
export interface ZatarS {
  /** úsek a zastávka, u které to je */ k: string;
  z: string;
  t: 'pan' | 'zavej';
  kr: string;
  od: number;
  do: number;
}
/** Kam vlak jede a co ho cestou čeká. */
export interface JizdaV {
  od: string;
  kam: string;
  /** odjezd a příjezd (S.t) */ t0: number;
  t1: number;
  km: number;
  /** města, kolem kterých jede */ pres: string[];
  /** průběh: po kolika minutách je vlak na kterém podílu kilometrů */ prub?: [number, number][];
  /** co se cestou stane: podíl času jízdy a druh */ ud: [number, string][];
  /** cestující: kolik jich je, kolik v cíli zaplatí a z čeho se losuje, kdo to je */ cest?: [number, number, number?];
  /** kolik paliva cesta spálí: [čím, kolik] */ pal?: [string, number];
  /** z čeho se palivo při odjezdu vzalo, i náhražky, a co v nádrži bylo předtím a potom */ vz?: { co: [string, number][]; nad: [number, number] };
  /** čím se zaplatily koleje spravované cestou, a kolik volné oceli po tom ve vlaku zbylo */ mat?: { co: [string, number][]; ocel: number };
  /** kilometry a opotřebení se připíšou až v cíli, podle toho, kam vlak opravdu dojel */ vc?: 1;
  /** kolik kilometrů k témuž cíli ujel před zastávkou */ uz?: number;
  /** Řízení při výjezdu, kolik lekcí toho dne už bylo a kolik cesta zatím přidala */ uc?: [number, number, number];
  /** úseky, které se cestou spravují: co stojí a kolik minut zaberou. Hotové jsou, až vlak dojede */ opr?: {
    k: string;
    co: [string, number][];
    min: number;
  }[];
  /** původní cesta, když hráč nechal zastavit u zastávky */ puv?: Omit<JizdaV, 'puv' | 'od'> & {
    /** podíl cesty, na kterém ta zastávka leží */ kz?: number;
  };
}
/** Vlak, ve kterém hráč zrovna je, visí mezi městy jen potichu: patří k vozidlu, ne na mapu, a ukládá se s ním. */
export function zavesVlak(s: Save) {
  const a = s?.vlak && s.auta?.find(q => q.id === s.vlak!.a);
  if (!a?.ves) return;
  Object.defineProperty(s.cities, s.city, { value: a.ves, enumerable: false, configurable: true, writable: true });
  s.store = a.nak;
}
export const setS = (s: Save) => {
  S = s;
  zavesVlak(s);
  hook.nacteno();
};
/** Jako před prvním spuštěním: nová hra se staví bez ohledu na tu, která se nedala otevřít. */
export const bezHry = () => void (S = null as any);
/** Spočítá něco na kopii hry. Se skutečnou se nestane nic, ať se v ní děje cokoliv. */
export function naKopii<T>(f: (s: Save) => T): T {
  const p = S,
    k = kopie;
  S = structuredClone(p);
  kopie = true;
  try {
    return f(S);
  } finally {
    S = p;
    kopie = k;
  }
}
/** Totéž po kouskách: mezi nimi hra pokračuje na té skutečné. */
export function naKopiiPo<T>(f: (s: Save) => Kousky<T>): Kousky<T> {
  let K = structuredClone(S);
  return pujc(f(K), () => {
    const p = S,
      k = kopie;
    S = K;
    kopie = true;
    return () => {
      K = S;
      S = p;
      kopie = k;
    };
  });
}
/** Právě se jen počítá na kopii: nic se nehlásí hráči. */ export let kopie = false;
/** Verze uložené hry. Čtyřka má jiná města, starší hry se do ní nevejdou: zůstanou, kde jsou, a nikdo na ně nesáhne. */
const VER = 4,
  KEY = 'sovietexperience.v4',
  STARE = ['sovietexperience.v3', 'sovietexperience.v2'],
  /** předpona záloh v databázi prohlížeče, ať se neperou se starou hrou */ ZAL = 'v4:';
let mem: string | null = null;
/** Doplní všechno, co uložená hra nemá. */
export function srovnej(q: any): Save | null {
  if (!q || q.v !== VER || !q.cities || !q.city) return null;
  const s = q as Save,
    p = POV[s.cls] || POV.hornik;
  s.cls = p.id;
  s.zena ??= p.id === 'doktorka' || p.id === 'zlodejka';
  // úrok, který narostl ve starších verzích, se nezapočítá podruhé
  for (const d of s.dluhy || []) if (d.do < dayN(s.t)) d.ur ??= dayN(s.t);
  s.tvar ??= { ...(s.zena ? { zena: 1 as const, vlasy: 'dlouhe' as const } : { vousy: 'kratke' as const }), cepice: 'usanka', odev: 'vatnik' };
  // body z pasu dřív platily za celé úrovně i se zvykem. Co je navíc proti opravdovým úrovním, to je z pasu; vybrané zvyky zůstanou
  if (s.pasB == null && s.pts > 0) {
    const u = Math.min(s.pts, (s.lvl || 1) - 1 + (s.moc?.hot || []).filter((h: any) => h?.za <= 28).length);
    if (s.pts > u) ((s.pasB = s.pts - u), (s.pts = u));
  }
  s.rod ??= 'sever';
  s.str ??= [];
  s.dov = { ...(Object.fromEntries(DOVN.map(d => [d, p.dov[d] || 0])) as Record<Dov, number>), ...(s.dov || {}) };
  s.umi ??= [];
  // vykládat doma samo se dřív zapínalo všem vozům naráz
  if (s.vylV) {
    for (const a of s.auta || []) a.vyl = 1;
    delete s.vylV;
  }
  // dřív měla lampa a baterka náboj dohromady: každé zůstane tolik, kolik ukazovala
  s.lamp ??= s.light;
  // Kladivo dřív nemělo na koho být. Kdo si ho tehdy vzal, vybere si na stovce Těžkých zbraní znovu
  if (s.umi.includes('tezStroj') && !s.stats?.kladivo) {
    s.umi = s.umi.filter(u => u !== 'tezStroj');
    (s.volby ||= []).push(['tez', 100]);
  }
  s.cesty ??= [];
  s.volby ??= [];
  s.cv ??= {};
  // co jen leželo na pultu, platilo dřív za nalezené a už by nikdy nepadlo
  for (const c of Object.values(s.cities))
    for (const p of [c.pult, c.regal])
      for (const x of p?.L || [])
        if (x.s.jm && s.stats?.['jm:' + x.s.jm]) {
          delete s.stats['jm:' + x.s.jm];
          s.stats.jmenovane = Math.max(0, (s.stats.jmenovane || 0) - 1);
        }
  s.uc ??= [];
  s.dnes ??= {};
  s.rub = halere(s.rub ?? p.rub);
  s.parta ??= [];
  s.lide ??= {};
  // kdo odešel z vlaku, ten zůstal ve městě, kde vlak stál
  for (const k of Object.values(s.lide) as Clovek[]) if (k.mesto?.endsWith('~vlak')) k.mesto = k.mesto.slice(0, -5);
  // hotový slib nebo cesta domů někoho, kdo už nežije: dřív na ně zápisník čekal navždy
  s.ukoly = s.ukoly?.filter(u => !(u.kdo && s.lide[u.kdo]?.mrtvy && (u.hot || u.k === 'domu')));
  s.pov ??= {};
  s.vid ??= {};
  s.plany ??= [];
  s.hrnec ??= [];
  s.vyz ??= [];
  s.moc = { ...novaMoc(), ...(s.moc || {}) };
  s.inv = (s.inv || []).filter(x => x.n > 0);
  // věc, kterou hra už nezná, by shodila batoh, sklad i boj
  const zna = (x: any) => !x || !x.i || !!ITEMS[x.i];
  s.inv = s.inv.filter(zna);
  s.store = (s.store || []).filter(zna);
  for (const k in s.eq as any) if (!zna((s.eq as any)[k])) delete (s.eq as any)[k];
  for (const c of [...(s.parta || []), ...Object.values(s.cities).flatMap(c => c.crew || [])] as any[])
    for (const k in c.eq || {}) if (!zna(c.eq[k])) delete c.eq[k];
  // zbraň nemá v zásobníku míň než nic
  for (const x of [...s.inv, ...s.store, ...(Object.values(s.eq || {}) as St[])]) if (x?.z! < 0) x.z = 0;
  for (const c of Object.values(s.cities)) c.kraj ??= MESTO[c.id.split(/[~#]/)[0]]?.kraj || 'stred';
  return s;
}
const ctiKlic = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
/** Zálohy v IndexedDB: poslední stav a jeden na každý ze tří posledních herních dnů. */
const IDB = {
  db: null as Promise<IDBDatabase> | null,
  open() {
    return (this.db ??= new Promise((ok, no) => {
      const q = indexedDB.open('sovietexperience', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('hra');
      q.onsuccess = () => ok(q.result);
      q.onerror = () => no(q.error);
    }));
  },
  /** Zapíše a počká, až je to opravdu na disku. Vrátí, jestli se to povedlo. */
  async put(k: string, v: string | null): Promise<boolean> {
    try {
      const d = await this.open();
      return await new Promise(ok => {
        const t = d.transaction('hra', 'readwrite'),
          o = t.objectStore('hra');
        if (v === null) o.delete(k);
        else o.put(v, k);
        t.oncomplete = () => ok(true);
        t.onerror = t.onabort = () => ok(false);
      });
    } catch {
      return false;
    }
  },
  async klice(): Promise<string[]> {
    try {
      const d = await this.open();
      return await new Promise(ok => {
        const q = d.transaction('hra').objectStore('hra').getAllKeys();
        q.onsuccess = () => ok(q.result.map(String));
        q.onerror = () => ok([]);
      });
    } catch {
      return [];
    }
  },
  async get(k: string): Promise<string | null> {
    try {
      const d = await this.open();
      return await new Promise(ok => {
        const q = d.transaction('hra').objectStore('hra').get(k);
        q.onsuccess = () => ok(q.result || null);
        q.onerror = () => ok(null);
      });
    } catch {
      return null;
    }
  }
};
/** Kdy vznikl nejnovější zápis, který hra zná. Hodiny počítače můžou skočit zpátky, pořadí zápisů ne. */
let posl = 0;
export const ted = () => (posl = Math.max(Date.now(), posl + 1));
/** Běžné úložiště poslední stav nevzalo (bývá plné): platí to, co je v paměti a v záloze. */
let plno = false;
/**
 * Zapíše hru do běžného úložiště. Když se nevejde, jde hned do zálohy a stará kopie z běžného úložiště zmizí,
 * jakmile je záloha opravdu na disku: v něm je vždycky buď poslední stav, nebo nic.
 */
const uloz = (j: string) => {
  mem = j;
  try {
    localStorage.setItem(KEY, j);
    plno = false;
  } catch {
    plno = true;
    void IDB.put(ZAL + 'ted', j).then(ok => {
      if (ok && plno)
        try {
          localStorage.removeItem(KEY);
        } catch {}
      hook.plno(!ok);
    });
  }
};
/** Hra odjinud nebo ze zálohy: od teď je to ta poslední. Platí to i pro zálohu, jinak by se příště nabídla ta před ní. */
export const setRaw = (s: Save) => {
  uloz(JSON.stringify(s));
  if (!plno) void IDB.put(ZAL + 'ted', mem!);
};
let idbT = -1e9;
/** @param zalohy smrt v tvrdém režimu se zapíše jen jako poslední stav: zálohy z minulých dnů zůstanou, jak jsou */
export const save = (zalohy = true) => {
  if (!S) return;
  S.last = ted();
  hook.pred();
  // první uložení dne je jeho ráno: k němu se dá vrátit a večer ho nepřepíše
  const rano = zalohy && (!S.zal?.length || dayN(S.zal.at(-1)) !== dayN());
  if (rano) S.zal = [...(S.zal || []).filter(t => t < S.t), S.t].slice(-DNU - 1);
  uloz(JSON.stringify(S));
  if (rano) void zalozDen(S, mem!);
  if (zalohy && performance.now() - idbT > 20000) {
    idbT = performance.now();
    if (!plno) void IDB.put(ZAL + 'ted', mem!);
  }
  hook.saved();
};
/** Hodina a minuta herního času, třeba 8:05. */
export const hodCs = (t = S.t) => `${Math.floor((t % 1440) / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
/** Zprávy, které ještě nikdo nečetl. Patří ke hře, ne k otevřenému oknu: jiný svět je nedostane a zavřením se neztratí. */
export const ceka = () => (S.ceka ??= { r: null, dni: 0, noc: [], vz: [] });
/** Kolik předchozích dnů zpátky se dá vrátit. */
export const DNU = 3;
/** Každý svět má svá rána zvlášť, ať si je hry navzájem nepřepíšou. */
const denKlic = (s: Save) => ZAL + 'den' + s.seed + '/' + (dayN(s.t) % (DNU + 1));
async function zalozDen(s: Save, j: string) {
  const t = s.t;
  // co se nezapsalo, zkusí příští uložení znovu
  if (!(await IDB.put(denKlic({ ...s, t }), j))) s.zal = s.zal?.filter(x => x !== t);
  await presunStare();
}
let presunuto = false;
/** Zálohy z dřívějška ležely na jedné hromadě pro všechny světy. */
async function presunStare() {
  if (presunuto) return;
  presunuto = true;
  for (const k of ['den0', 'den1', 'den2', 'pred']) {
    const j = await IDB.get(ZAL + k),
      s = cti(j);
    if (!j) continue;
    if (s) {
      const kam = k === 'pred' ? ZAL + 'pred' + s.seed : denKlic(s);
      if (!(await IDB.get(kam)) && !(await IDB.put(kam, j))) continue;
    }
    await IDB.put(ZAL + k, null);
  }
}
const cti = (j: string | null) => {
  try {
    const s: Save | null = j ? srovnej(JSON.parse(j)) : null;
    if (s?.last) posl = Math.max(posl, s.last);
    return s;
  } catch {
    return null;
  }
};
/** Ta z obou, která se zapsala později. Číslo dne nerozhoduje: hráč se mohl vrátit schválně. */
export const novejsi = (a: Save | null, b: Save | null) => (a && b ? ((b.last || 0) > (a.last || 0) ? b : a) : a || b);
/** Rozehraná hra z běžného úložiště; když se tam poslední zápis nevešel, z paměti. */
export const loadRaw = (): Save | null => {
  const a = cti(ctiKlic(KEY));
  return a && !plno ? a : novejsi(a, cti(mem));
};
/** Uložená hra z dřívější verze: číslo dne a jméno, ať ji umíme slušně poznat. Jen se přečte. */
export function staraHra(j?: string): { name: string; den: number } | null {
  for (const t of j === undefined ? STARE.map(ctiKlic) : [j])
    try {
      const q = JSON.parse(t || 'null');
      if (q && q.v < VER && q.cities && q.city) return { name: String(q.name || '').slice(0, 24), den: dayN(+q.t || 0) };
    } catch {}
  return null;
}
/** Poslední stav ze zálohy: pro případ, že běžné úložiště prohlížeč smazal nebo se do něj hra nevešla. */
export const loadIdb = async () => cti(await IDB.get(ZAL + 'ted'));
/** Rána předchozích dnů téhle hry, od nejnovějšího. Co patří ke dnům, ze kterých se hráč už jednou vrátil, to se nenabízí. */
export const zalohy = async () => {
  await presunStare();
  return (await Promise.all(Array.from({ length: DNU + 1 }, async (_, i) => cti(await IDB.get(ZAL + 'den' + S.seed + '/' + i)))))
    .filter((s): s is Save => !!s && s.seed === S.seed && dayN(s.t) < dayN() && (!s.zal || !!S.zal?.includes(s.t)))
    .sort((a, b) => b.t - a.t)
    .slice(0, DNU);
};
/** Zapíše hru stranou: do zálohy, a kde ji prohlížeč nedovolí, do běžného úložiště. */
const stranouDej = async (k: string, l: string, j: string) => {
  if (await IDB.put(k, j)) return true;
  try {
    localStorage.setItem(l, j);
    return true;
  } catch {
    return false;
  }
};
/** Stav, který nahradil jiný stav téže hry: z jiného zařízení nebo ze zálohy. Drží se jen ten poslední. */
const PRED = 'sovietexperience.v4pred';
export const odlozPred = (s: Save) => stranouDej(ZAL + 'pred' + s.seed, PRED + s.seed, JSON.stringify(s));
export const predPrenosem = async () => {
  await presunStare();
  const s = novejsi(cti(await IDB.get(ZAL + 'pred' + S.seed)), cti(ctiKlic(PRED + S.seed)));
  return s && s.seed === S.seed ? s : null;
};
/** Liší se jen tím, kdy se zapsaly? */
export const stejnyStav = (a: Save, b: Save) => a.t === b.t && JSON.stringify({ ...a, last: 0 }) === JSON.stringify({ ...b, last: 0 });
/** Než hru `o` přepíše jiná, schová se. false = není kam a přepsat se nesmí. */
export const uschovej = async (o: Save | null | undefined, za: Save): Promise<boolean> =>
  !o || (o.seed !== za.seed ? odloz(o) : stejnyStav(o, za) || odlozPred(o));
/** Některé prohlížeče zálohy nedovolí (třeba v soukromém okně), odložené hry pak drží běžné úložiště. */
const STRANOU = 'sovietexperience.v4svet';
const stranou = (): string[] => {
  try {
    return Object.keys(localStorage).filter(k => k.startsWith(STRANOU));
  } catch {
    return [];
  }
};
/** Odloží hru stranou, aby ji nová nepřepsala. Každý svět je tam jednou, vždycky ten poslední stav. */
export const odloz = async (s: Save | null | undefined): Promise<boolean> => {
  if (!s) return false;
  const j = JSON.stringify(s),
    k = ZAL + 'svet' + s.seed;
  // co je stranou novější, to starší kopie nepřepíše
  if (((cti(await IDB.get(k)) as Save | null)?.last || 0) > (s.last || 0)) return true;
  return stranouDej(k, STRANOU + s.seed, j);
};
/** Odložené hry kromě té rozehrané, od naposledy hrané. */
export const odlozene = async (krome?: number): Promise<Save[]> =>
  [
    ...(await Promise.all((await IDB.klice()).filter(k => k.startsWith(ZAL + 'svet')).map(async k => cti(await IDB.get(k))))),
    ...stranou().map(k => cti(ctiKlic(k)))
  ]
    .filter((s): s is Save => !!s && s.seed !== krome)
    .sort((a, b) => (b.last || 0) - (a.last || 0))
    .filter((s, i, L) => L.findIndex(x => x.seed === s.seed) === i);
export const zahodHru = (seed: number) => {
  try {
    localStorage.removeItem(STRANOU + seed);
    localStorage.removeItem(PRED + seed);
  } catch {}
  for (let i = 0; i <= DNU; i++) void IDB.put(ZAL + 'den' + seed + '/' + i, null);
  void IDB.put(ZAL + 'pred' + seed, null);
  return IDB.put(ZAL + 'svet' + seed, null);
};
/** Obrázky k rozehrané hře leží vedle ní, ne v ní: psát je s každým uložením znovu by hru brzdilo. */
const OBR = 'obr/';
export const obrazek = (k: string) => IDB.get(OBR + S.seed + '/' + k);
export const ulozObrazek = (k: string, v: string | null) => IDB.put(OBR + S.seed + '/' + k, v);
/** Klíče uložených obrázků, které začínají na `p`, od nejstaršího. */
export const snimky = async (p: string): Promise<string[]> => {
  const z = OBR + S.seed + '/';
  return (await IDB.klice())
    .filter(k => k.startsWith(z + p))
    .map(k => k.slice(z.length))
    .sort();
};
export const smazObrazek = (k: string) => IDB.put(OBR + S.seed + '/' + k, null);
/** Po hrách, které už nejsou, nezůstanou ani obrázky, ani zálohy. */
export async function uklidObrazky() {
  const K = await IDB.klice(),
    svet = ZAL + 'svet',
    zije = new Set([
      S.seed + '',
      ...K.filter(k => k.startsWith(svet)).map(k => k.slice(svet.length)),
      ...stranou().map(k => k.slice(STRANOU.length))
    ]);
  for (const k of K) {
    const cis = k.startsWith(OBR) ? k.split('/')[1] : k.match(/^[^/]*?(?:den|pred)(\d+)(?:\/\d)?$/)?.[1];
    if (cis && !zije.has(cis) && !/den[0-2]$/.test(k)) await IDB.put(k, null);
  }
}
/** Hra jako text do souboru a zpátky. */
export const naText = () => {
  save();
  return mem || JSON.stringify(S);
};
export const zTextu = (t: string) => cti(t.trim());
export const wipe = () => {
  mem = null;
  plno = false;
  try {
    localStorage.removeItem(KEY);
  } catch {}
  void IDB.put(ZAL + 'ted', '');
};
const SLOZ = new Map<string, Item>();
/** Ešus, u kterého nikdo neví, co v něm je: obyčejná polévka. */
export const POLEVKA = ['z_koren', '38'];
/** Jídlo z hrnce: jmenuje se podle receptu a zasytí podle toho, co do něj přišlo. */
const uvarene = (u: string[]): Item => {
  // sytost se drží přesně, ukazuje se celá: jinak by se přendáváním po jedné porci ztrácela, nebo množila
  const f = Math.round(+(u[1] || 38)),
    k = 'esus|' + u[0] + '|' + f;
  let d = SLOZ.get(k);
  if (!d) {
    const j = receptZ(u[0]);
    SLOZ.set(k, (d = { ...ITEMS.esus, cs: j.cs, hint: '', food: f, water: j.water, warm: j.warm || 8 }));
  }
  return d;
};
/** Co věc umí. Výbava slouží podle jakosti a opotřebení; když prošla dílnou nebo má jméno, počítá se i z dílů. Všechno se pamatuje. */
export const it = (s: St | string): Item => {
  if (typeof s === 'string') return ITEMS[s];
  const d0 = ITEMS[s.i];
  if (!d0?.slot) return s.i === 'esus' ? uvarene(s.u || POLEVKA) : !s.mt && !s.up && !s.jm ? d0 : slozena(s, d0);
  return slozena(s, d0);
};
const slozena = (s: St, d0: Item): Item => {
  // opotřebení po dvou procentech, ať se nepočítá znovu po každé ráně
  const o = Math.round((s.o || 0) / 2) * 2,
    k = s.i + '|' + (s.q ?? '') + '|' + (o > 20 ? o : '') + '|' + (s.mt || '') + '|' + (s.up || '') + '|' + (s.jm || '');
  let d = SLOZ.get(k);
  if (!d) SLOZ.set(k, (d = sJakosti(s.mt || s.up || s.jm ? slozeny(d0, s) : d0, { q: s.q, o })));
  return d;
};
/** Má u sebe (nebo na sobě) věc tohohle jména? */
export const maJm = (id: string): boolean => {
  const j = JM[id];
  if (!j) return false;
  if (Object.entries(S.eq).some(([sl, s]) => s?.jm === id && (!sl.startsWith('zbran') || S.hold === sl))) return true;
  return !!j.kapsa && (S.inv.some(s => s.jm === id) || (id === 'carsky' && S.store.some(s => s.jm === id)));
};
/** Totéž u nástroje: na dveře si ho hráč vytáhne, ať je v ruce, v druhém slotu, nebo v batohu. */
export const maNastroj = (id: string): boolean => Object.values(S.eq).some(s => s?.jm === id) || maJm(id);
/** Součet zvláštních účinků toho, co má na sobě. */
export const maEf = (k: keyof NonNullable<Item['ef']>): number =>
  Object.entries(S.eq).reduce((a, [sl, s]) => a + (s && (!sl.startsWith('zbran') || S.hold === sl) ? it(s).ef?.[k] || 0 : 0), 0);
const POOL: Partial<Record<Slot, Mod[]>> = {
  zbran: ['melee', 'gun', 'hit', 'crit', 'ap'],
  hlava: ['heat', 'arm', 'light', 'hp'],
  telo: ['heat', 'arm', 'hp', 'kg'],
  vesta: ['arm', 'hp', 'dodge'],
  nohy: ['quiet', 'heat', 'dodge', 'kg'],
  zada: ['kg', 'loot'],
  oblicej: ['arm', 'hp'],
  svetlo: ['light', 'loot'],
  ruce: ['heat', 'arm', 'quiet']
};
const SIZE: Partial<Record<Mod, number>> = {
  melee: 6,
  gun: 6,
  hit: 3,
  crit: 3,
  ap: 0.34,
  heat: 1.5,
  arm: 1,
  light: 1,
  hp: 5,
  kg: 3,
  quiet: 8,
  dodge: 2.5,
  loot: 6
};
const moznosti = (d: Item): Mod[] => (POOL[d.slot!] || []).filter(m => !(m === 'gun' && !d.ammo) && !(m === 'melee' && d.ammo));
/** Bonusy, které věc ještě nemá a mít může. */
export const volneBonusy = (s: St): Mod[] => moznosti(ITEMS[s.i]).filter(m => !s.m?.some(e => e[0] === m));
/** Zdokonalená věc dostane bonus, který ještě neměla. Když už má všechny, jeden z nich se posílí. */
export function pridejBonus(s: St) {
  const L = volneBonusy(s),
    e = !L.length && s.m?.length ? R.pick(s.m) : null;
  if (e) e[1] += Math.max(1, Math.round((SIZE[e[0]] || 1) * 0.6));
  else if (L.length) (s.m ||= []).push(hodBonus(R.pick(L), s.q || 0));
}
const hodBonus = (x: Mod, q: number): [Mod, number] => [x, Math.max(1, Math.round((SIZE[x] || 1) * (1 + q * 0.55) * R.f(0.75, 1.3)))];
/** Přesně n kusů. mk() počítá náboje po krabičkách, na trhu a v nákladu se počítají po jednom. */
export const kusy = (i: string, n: number, luck = 0, minQ?: number): St => (ITEMS[i].slot ? mk(i, 1, luck, minQ) : { i, n });
/** Kolik kusů je n jednotek z mk(): náboje jsou v krabičkách, všechno ostatní po jednom. Do hlášení patří kusy. */
export const zKrabic = (i: string, n: number) => (ITEMS[i]?.cat === 'naboje' ? n * (ITEMS[i].stack || 1) : n);
/** Vyrobí věc; u výbavy hodí kostkou kvalitu a bonusy. luck = bonus ke vzácnosti v %. */
/** Kolik zbude z importu a věcí ze Západu tam, kde se začínalo: v okolí domova už leckdo hledal. */
export const blizko = (D: number) => clamp(0.5 + (D - 1) * 0.17, 0.5, 1);
/** `z` = jak bohaté je místo, odkud věc je (−1 až 1), `strop` = nejlepší jakost, která se tam vůbec vyskytuje. */
export function mk(
  i: string,
  n = 1,
  luck = 0,
  minQ = 0,
  z = blahoM(S?.city || ''),
  strop = stropQ(S?.city || ''),
  cast = blizko(S?.cities?.[S.city]?.danger ?? 1)
): St {
  const d = ITEMS[i];
  if (i === 'esus') return { i, n, u: [...POLEVKA] };
  if (!d.slot) return { i, n: d.cat === 'naboje' ? n * (d.stack || 1) : n };
  const P = skalaQ(z, strop, luck, cast);
  let q = 0,
    k = R() * 100;
  while (q < 4 && k >= P[q]) k -= P[q++];
  q = Math.max(Math.min(q, strop), Math.min(minQ, strop));
  const pool = moznosti(d),
    m: [Mod, number][] = [];
  for (let c = 0; c < q && pool.length; c++) {
    const x = R.pick(pool);
    if (m.some(e => e[0] === x)) {
      m.find(e => e[0] === x)![1] += Math.max(1, Math.round((SIZE[x] || 1) * 0.6));
      continue;
    }
    m.push(hodBonus(x, q));
  }
  // kde to kdo ušil, se pamatuje u každého kusu: i obyčejný kabát může hráč jednou vylepšit a střih mu zůstane
  const kr = S?.cities?.[S.city]?.kraj;
  return { i, n: 1, q, m, ...(kr ? { kr } : {}) };
}
/** Uvařené jídlo je jedno a totéž, i když vyšlo jednou řidší a jednou hustší. */
export const coJeTo = (s: St) => (s.i === 'esus' ? s.u?.[0] || '' : String(s.u || ''));
/** Po čem bývá zle: sníst se to dá schválně, ale nikdo to nevezme sám od sebe a do zásob se to nepočítá. */
export const radsiNe = (s: St) => s.i === 'esus' && coJeTo(s) === 'brecka';
/** Co má v každém kusu něco jiného: ešus jídlo, kazeta nahrávku. Na pás to nepatří, tam by zbyl jen druh a počet. */
export const JEN_RUKOU = new Set(['esus', 'kazeta']);
export const same = (a: St, b: St) => a.i === b.i && !ITEMS[a.i].slot && !ITEMS[b.i].slot && !a.jm && !b.jm && coJeTo(a) === coJeTo(b);
/** Přidá věc a vrátí kus, který v seznamu opravdu leží: u výbavy je to právě ten přidaný. */
export const add = (L: St[], s: St): St => {
  if (!(s.n > 0)) return s;
  // rozdělaný den se zásobami počítá: napřed se dokončí, a pak se na ně sahá
  dodelej();
  const e = L.find(x => same(x, s));
  if (!e) return L[L.push({ ...s }) - 1];
  // stejné jídlo se slije dohromady, takže zasytí průměrně
  if (e.i === 'esus' && e.u && s.u) e.u = [e.u[0], String(Math.round(((+e.u[1] * e.n + +s.u[1] * s.n) / (e.n + s.n)) * 1e4) / 1e4)];
  e.n += s.n;
  return e;
};
/** Do `L` přibude `n` nových věcí. Výstroj se nekupí, každý kus má svou jakost: musí jich tam být opravdu tolik. */
export function pribude(L: St[], i: string, n = 1, luck = 0) {
  if (n <= 0) return;
  if (!ITEMS[i].slot) add(L, mk(i, n, luck));
  else for (let k = Math.max(1, Math.round(n)); k > 0; k--) add(L, mk(i, 1, luck));
}
/** Nejlepší jakost, jakou jde vyrobit. Kus ze Západu se musí najít. */
export const STROP_VYROBY = 3;
/** Totéž pro výrobky z vlastního dvora: na bohatství města nezáleží, šije se z toho, co je. */
export function vyrobene(L: St[], i: string, n = 1) {
  if (!ITEMS[i].slot) return pribude(L, i, n);
  for (let k = Math.max(1, Math.round(n)); k > 0; k--) add(L, mk(i, 1, 0, 0, 0, STROP_VYROBY, 1));
}
export const take = (L: St[], s: St, n = 1) => {
  const k = L.indexOf(s);
  // nic se nebere: z ničeho nesmí vzniknout ani prázdná kopie, ta by se v ruce zase naplnila
  if (k < 0 || !(n > 0)) return null;
  const m = Math.min(n, s.n);
  s.n -= m;
  if (s.n <= 0) L.splice(k, 1);
  return { ...s, n: m };
};
/** Kazeta, na které je určitá nahrávka. S obyčejnou si ji nikdo splést nesmí. */
export const nahravka = (s: St) => s.i === 'kazeta' && !!s.u?.length;
/** Pojmenovaná, upravená ani zamčená výbava se nikdy nespotřebuje jako obyčejná surovina. Ani vzácná nahrávka. */
export const svoje = (s: St) =>
  !!s.jm || !!s.up?.length || !!s.mt?.length || (!!s.zam && !!ITEMS[s.i].slot) || nahravka(s) || (s.i === 'dopis' && !!s.u?.length);
/** Kolik kusů jde dát, prodat nebo zpracovat; bez pojmenovaných a upravených. */
export const volne = (L: St[], i: string) => L.reduce((a, s) => a + (s.i === i && !svoje(s) ? s.n : 0), 0);
/** Kolik kusů z hromady patří zákazníkovi, kterému je hráč veze. Počítají to převozy, sem jen řeknou jak. */
let cizich: (L: St[], i: string) => number = () => 0;
export const hlidejCizi = (f: typeof cizich) => void (cizich = f);
/** Kolik kusů jde na stavbu, do dílny a na opravy: jen hráčovy. Svěřený náklad se potichu nespotřebuje nikdy. */
export const kPraci = (L: St[], i: string) => Math.max(0, volne(L, i) - cizich(L, i));
const vzacna = (s: St) => !!s.jm && !ITEMS[s.i].slot && ITEMS[s.i].cat !== 'nastroj';
/** Co je po ruce, v jednom řádku: lišty podle něj poznají, že materiál přibyl nebo ubyl. */
export const zasoba = () => [S.inv, S.store].map(L => L.map(s => s.i + s.n).join()).join(';');
export const has = (L: St[], i: string) => L.reduce((a, s) => a + (s.i === i && !vzacna(s) ? s.n : 0), 0);
/** Peníze se počítají na haléře: jinak by z drobných prodejů vznikl jiný součet než z jednoho velkého a koruna by chyběla jen na papíře. */
export const halere = (v: number) => Math.round(v * 100) / 100;
/** Do kapsy, nebo z ní. Jediná cesta, kudy hráči přibývají a ubývají peníze. */
export const kapsa = (n: number) => void (S.rub = halere(S.rub + n));
/** Který kus výbavy oželet dřív: horší, obnošenější a ze stejných ten prázdný. */
export const horsi = (a: St, b: St) => (a.q || 0) - (b.q || 0) || (b.o || 0) - (a.o || 0) || (a.z || 0) - (b.z || 0);
/** Které kusy výbavy se dají: od nejhoršího, ať leží kdekoliv. `strop` = kolik jich smí odejít z které zásoby. */
export const ktereKusy = (Ls: St[][], i: string, n: number, strop: (L: St[]) => number = () => Infinity): (readonly [St[], St])[] => {
  const z = new Map(Ls.map(L => [L, strop(L)]));
  return Ls.flatMap(L => L.filter(s => s.i === i && !svoje(s)).map(s => [L, s] as const))
    .sort((a, b) => horsi(a[1], b[1]))
    .filter(([L]) => {
      const m = z.get(L)!;
      if (m < 1) return false;
      z.set(L, m - 1);
      return true;
    })
    .slice(0, Math.max(0, n));
};
export const spend = (
  Ls: St[][],
  i: string,
  n: number,
  /** kam přijde, co bylo v zásobníku */ naboje = (L: St[]) => L,
  /** kolik kusů smí odejít z které zásoby */ strop?: (L: St[]) => number
) => {
  dodelej();
  if (ITEMS[i]?.slot) {
    // z výbavy padne ten nejhorší kus, ať leží kdekoliv, a co v něm bylo nabito, zůstane ležet na jeho místě
    for (const [L, s] of ktereKusy(Ls, i, n, strop))
      if (take(L, s)) {
        n--;
        if (s.z! > 0 && ITEMS[i].ammo) add(naboje(L), { i: ITEMS[i].ammo!, n: s.z! });
      }
    return n <= 0;
  }
  // kolik smí odkud, to se ví, než se začne brát
  const Z = Ls.map(L => strop?.(L) ?? Infinity);
  Ls.forEach((L, j) => {
    for (const s of [...L]) {
      if (s.i !== i || n <= 0 || svoje(s)) continue;
      const m = Math.min(n, s.n, Z[j]);
      if (m <= 0) break;
      take(L, s, m);
      n -= m;
      Z[j] -= m;
    }
  });
  return n <= 0;
};
/** Vezme n kusů věci i s tím, jaké jsou: co je v ešusu, jak je co obnošené. Vlastních kusů se nedotkne. */
export const vyndej = (L: St[], i: string, n: number): St[] => {
  const K = L.filter(s => s.i === i && !svoje(s)),
    o: St[] = [];
  if (ITEMS[i]?.slot) K.sort(horsi);
  else if (i === 'esus') K.sort((a, b) => +radsiNe(a) - +radsiNe(b));
  for (const s of K) {
    if (n <= 0) break;
    const x = take(L, s, Math.min(n, s.n));
    if (x) ((n -= x.n), o.push(x));
  }
  return o;
};
/** Vezme přesně to, co by z těchhle zásob spotřebovalo placení, ale vrátí to tak, jaké to je: s jakostí, bonusy i zásobníkem. A k tomu, kde to leželo. */
export const vyndejOdkud = (Ls: St[][], i: string, n: number): [St[], St][] => {
  const o: [St[], St][] = [];
  if (!ITEMS[i]?.slot) {
    const Z = Ls.map(L => kPraci(L, i));
    for (const [j, L] of Ls.entries())
      for (const x of vyndej(L, i, Math.min(n, Z[j]))) {
        n -= x.n;
        o.push([L, x]);
      }
    return o;
  }
  for (const [L, s] of ktereKusy(Ls, i, n, L => kPraci(L, i))) {
    const x = take(L, s);
    if (x) o.push([L, x]);
  }
  return o;
};
export const vyndejZe = (Ls: St[][], i: string, n: number): St[] => vyndejOdkud(Ls, i, n).map(q => q[1]);
type Cena = readonly (readonly [string, number])[];
/** Dá se to celé zaplatit tím, co jde z ruky? Věc uvedená dvakrát se počítá dvakrát. `cizi` = smí padnout i svěřený náklad: jen když to hráč výslovně chce. */
export const dost = (Ls: St[][], c: Cena, cizi = false): boolean => {
  const C = new Map<string, number>();
  for (const [i, n] of c) C.set(i, (C.get(i) || 0) + n);
  for (const [i, n] of C) if (Ls.reduce((a, L) => a + (cizi ? volne : kPraci)(L, i), 0) < n - 1e-6) return false;
  return true;
};
/** Zaplatí všechno, nebo nic: nejdřív spočítá, co jde opravdu dát z ruky, a teprve potom bere. */
export const zaplat = (Ls: St[][], c: Cena, cizi = false): boolean => {
  if (!dost(Ls, c, cizi)) return false;
  for (const [i, n] of c) spend(Ls, i, n, undefined, cizi ? undefined : L => kPraci(L, i));
  return true;
};
/** Ubere teplo nebo sílu, ale ne pod dno. Kdo už je pod ním, tomu nic nepřidá. */
export const uber = (k: 'warm' | 'nrg', n: number, dno: number) => void (S[k] = Math.min(S[k], Math.max(dno, S[k] - n)));
/** Kolik kusů jde dát z ruky cizímu člověku: zámek platí i na hromádky. */
export const zRuky = (Ls: St[][], i: string): number =>
  Ls.reduce((a, L) => a + L.reduce((b, s) => b + (s.i === i && !jeZam(s) && !svoje(s) ? s.n : 0), 0), 0);
/** Proč nejde dát z ruky, i když to má. '' = jde, nebo to nemá vůbec. */
export const proNedam = (Ls: St[][], i: string): string =>
  zRuky(Ls, i) ? '' : Ls.some(L => L.some(s => s.i === i && jeZam(s))) ? 'máš jen zamčené' : proDrzi(Ls, i);
/** Věc má, ale z ruky ji nedá: proč. '' = jde dát, nebo ji nemá vůbec. */
export const proDrzi = (Ls: St[][], i: string): string => {
  if (Ls.some(L => volne(L, i) > 0)) return '';
  const s = Ls.flat().find(s => s.i === i && svoje(s));
  return !s
    ? ''
    : s.zam
      ? 'máš jen zamčené'
      : s.jm
        ? 'máš jen pojmenované'
        : s.i === 'dopis'
          ? 'máš jen s adresou'
          : nahravka(s)
            ? 'máš jen vzácnou nahrávku'
            : 'máš jen vylepšené';
};
export const kgOf = (L: St[]) => L.reduce((a, s) => a + it(s).kg * s.n, 0);
/** Cena věci: kvalita ji zvedá, opotřebení sráží až o půlku. */
const CENA_Q = [0.8, 1.3, 2.2, 4, 8];
export const val = (s: St) => it(s).val * (it(s).slot ? CENA_Q[s.q || 0] : 1) * (s.jm ? 4 : 1) * (1 - Math.min(100, s.o || 0) / 160) * s.n;
/** Je to tentýž kus výbavy? U surovin stačí druh. */
export const stejnyKus = (a: St, b: St) =>
  a.i === b.i &&
  // v ešusu záleží na tom, co je uvnitř, a věc se jménem je jen jedna, i když je to obyčejný nástroj
  coJeTo(a) === coJeTo(b) &&
  (a.jm || '') === (b.jm || '') &&
  (!ITEMS[a.i].slot ||
    ((a.q || 0) === (b.q || 0) &&
      (a.o || 0) === (b.o || 0) &&
      a.jm === b.jm &&
      (a.z || 0) === (b.z || 0) &&
      String(a.up || '') === String(b.up || '') &&
      JSON.stringify(a.dil || 0) === JSON.stringify(b.dil || 0) &&
      // díly z jiného materiálu vyměnil hráč v dílně: taková zbraň je jen jedna
      String(a.mt || '') === String(b.mt || '') &&
      a.rc === b.rc &&
      // střih jiného kraje je na kusu vidět
      (a.kr || '') === (b.kr || '') &&
      String(a.m || '') === String(b.m || '')));
// ——— zámek a „nosit u sebe“ ———
/** Výbava a pojmenované věci se zamykají po kusech, ostatní po druzích. */
const poKuse = (s: St) => !!ITEMS[s.i].slot || !!s.jm;
/** Zamčená věc se neprodá, nedá z ruky, nerozebere ani nezahodí. */
export const jeZam = (s: St): boolean => (poKuse(s) ? !!s.zam : !!S?.zamky?.includes(s.i));
export const zamkni = (s: St) => {
  if (poKuse(s)) {
    if (s.zam) delete s.zam;
    else s.zam = 1;
    return;
  }
  const L = (S.zamky ||= []),
    k = L.indexOf(s.i);
  if (k < 0) L.push(s.i);
  else L.splice(k, 1);
};
/** Kolik kusů chce hráč nosit u sebe; 0 = je mu to jedno. */
export const nosit = (i: string) => S.nosit?.[i] || 0;
export const nastavNosit = (i: string, n: number) => {
  const N = (S.nosit ||= {});
  if (n > 0) N[i] = Math.min(999, Math.round(n));
  else delete N[i];
};
export const cityS = () => S.cities[S.city];
/** Každá splněná pětiletka přitvrdí tmu. Rozsvícených míst se to netýká. */
export const pritvrdi = () => Math.min(4, (S.moc?.hot.length || 0) * 0.5);
/** Jak zlé místo zrovna je: pevná síla, ze které ubere světlo a poražený pán kraje. */
export const neb = (c: City = cityS()) =>
  Math.max(1, sviti(c.id.split(/[~#]/)[0]) ? c.danger - 1.5 : c.danger + pritvrdi() - (S.moc?.sef[c.kraj || ''] ? 1 : 0));
/** O kolik lidí je tlupa větší, když je místo zlé. Kde už někdo padl, tam nikdo nepřibude. */
export const navic = (c: City, klic: string, padl: boolean) => {
  const p = (neb(c) - 1.6) * 0.32;
  return p <= 0 || padl ? 0 : Math.min(3, Math.floor(p) + ((hash(klic + c.seed + 'navic') % 1000) / 1000 < p % 1 ? 1 : 0));
};
/**
 * Čím se svítí a jak rychle to ubývá: petrolejka vydrží čtyřikrát déle, ale chce benzín. Prázdná lampa nic nevyřadí: má-li hráč
 * čelovku nebo svítilnu na zbrani s nabitou baterií, svítí tou, a benzín do lampy nalije, až když jinak potmě opravdu je.
 */
export const jeLampa = () =>
  S.eq.svetlo?.i === 'petrolejka' &&
  ((S.lamp ?? 0) > 0 || !(celovka() || naZbrani()) || (S.light <= 0 && (volne(S.inv, 'kanystr') > 0 || !volne(S.inv, 'baterie'))));
/** Baterka přidělaná na čepici svítí stejně jako ta v ruce. */
export const celovka = () => !!S.eq.hlava?.up?.includes('celovka');
/** Hoří to, co má hráč v ruce na svícení? Nestačí, že je zapnuté: musí v tom něco být. */
export const hori = () => !!S.eq.svetlo && !!S.torch && nabiti() > 0 && (S.eq.svetlo.i !== 'petrolejka' || jeLampa());
/** Svítilna přidělaná na zbrani, kterou má hráč v ruce. */
export const naZbrani = () => !!weapon()?.up?.includes('svitilna');
/** Míří s ní ve tmě jako ve dne? Bere si z téže baterie jako každá jiná baterka, bez ní je to jen závaží. */
export const zbranSviti = (w: St | null = weapon()) => !!w?.up?.includes('svitilna') && S.light > 0;
/** Je vůbec čím svítit? */
export const maSvetlo = () => !!S.eq.svetlo || celovka() || naZbrani();
/** Kolik má v sobě to, čím si hráč svítí. Věčné baterce nikdy nedojde, ani když se nasadí místo vybité. */
export const nabiti = () => (S.eq.svetlo?.jm === 'vecna' ? 100 : jeLampa() ? (S.lamp ?? 0) : S.light);
export const svetloZ = () => (jeLampa() ? { i: 'kanystr', k: 0.055 } : { i: 'baterie', k: 0.22 });
const nabij = (v: number) => void (jeLampa() ? (S.lamp = v) : (S.light = v));
/** Vymění baterii, nebo dolije lampu. */
export const dobijSvetlo = () => {
  // napřed čím, pak teprve utratit: s posledním kanystrem by se jinak dobila baterka
  const lampa = jeLampa();
  if (!spend([S.inv], svetloZ().i, 1)) return false;
  if (lampa) S.lamp = 100;
  else S.light = 100;
  return true;
};
/**
 * Svítí se `min` minut v kuse. Co nová baterie nestihla, to jde na její vrub, a když dohoří lampa, svítí se dál čelovkou.
 * Vrátí, kolikrát se měnilo a jestli světlo vydrželo.
 */
export const svit = (min: number): { novych: number; sviti: boolean } => {
  let z = S.eq.svetlo?.jm === 'vecna' ? 0 : min,
    novych = 0;
  for (;;) {
    const ma = nabiti(),
      k = svetloZ().k;
    if (ma > z * k) {
      if (z > 0) nabij(ma - z * k);
      return { novych, sviti: true };
    }
    z = Math.max(0, z - ma / k);
    nabij(0);
    if (nabiti() > 0) continue;
    if (!dobijSvetlo()) return { novych, sviti: false };
    novych++;
  }
};
/** Kolik procent rány projde pancířem. */
export const propusti = (arm: number) => 100 / (100 + Math.max(0, arm) * 4.5);
export const um = (id: string) => !!S?.umi.includes(id),
  cesta = (id: string) => S.cesty.includes(id),
  /** Schopnost k cestě, která by totéž dala sama: sečtou se. */ spolu = (id: string) => um(id) && !!SPOLU[id] && cesta(SPOLU[id][0]),
  stranka = (id: string) => S.str.includes(id),
  povol = (id: string) => S.cls === id,
  ucin = (id: string) => S.uc.some(u => u.id === id && u.do > S.t);
/** Kolikrát dnes už něco bylo; pouzij() to počítá. */
/** Kolik soupeřů porazil ten, za koho se teď hraje. Kdo převzal svět dřív, než se to počítalo, má čistý štít. */
export const mojePadlych = () => Math.max(0, (S.stats.zabito || 0) - (S.stats.zabitoPred ?? (S.stats.stafeta ? S.stats.zabito || 0 : 0)));
export const dnes = (k: string) => (S.dnes[k]?.[0] === dayN() ? S.dnes[k][1] : 0),
  pouzij = (k: string) => {
    S.dnes[k] = [dayN(), dnes(k) + 1];
  };
/** Platí dar kraje ('k:sever') nebo odměna z pětiletky ('vlak')? */
export const dar = (k: string) => !!S?.moc?.dary.includes(k);
/** Platí háček rozjeté pětiletky? */
export const hacek = (k: string) => !!S?.moc?.hacky.includes(k);
/** Kolik družic toho druhu krouží nad hlavou. */
export const druz = (k: string) => S?.moc?.rak?.dru[k] || 0;
/** Sever: mráz bere o třetinu míň. Háček: hlad a žízeň o třetinu rychlejší. Asie: žízeň o polovinu pomalejší. */
export const mrazV = () => (dar('k:sever') ? 0.67 : 1);
/** Rampův skafandr šetří jídlo i vodu tomu, kdo ho má na sobě: ve městě i na cestě. */
export const skafV = () => (maJm('skafandr') ? 0.5 : 1);
/** Kolik jídla ubyde za minutu bdělému člověku. */
export const HLAD_ZA_MIN = 0.047;
export const hladV = () => (hacek('hlad') ? 1.33 : 1) * skafV();
export const zizenV = () => hladV() * (dar('k:asie') ? 0.5 : 1);
/** Žízeň na cestě: háček se do ní nepočítá, voda z hor a skafandr ano. */
export const zizenCesty = () => skafV() * (dar('k:asie') ? 0.5 : 1);
/** Stupeň přízně frakce, 0 až 4. */
/** Přízeň frakce v celých bodech: totéž číslo se ukazuje i porovnává se stupni. */
/** Přízeň, jak ji ukazuje karta frakce: výřečnost přidá deset bodů, nad sto to nejde. */
export const prizenZ = (v: number) => Math.min(100, Math.round(v) + (S?.a?.vyr >= 10 ? 10 : 0));
export const prizenN = (f: string) => prizenZ(S?.pov?.['f:' + f] || 0);
export const prizen = (f: string) => {
  const n = prizenN(f);
  return STUPNE_F.reduce((a, x) => a + (n >= x ? 1 : 0), 0);
};
/** Kdo vládne kraji: 0 pořád sedí jeho pán, 1 padl, −1 dohodl se. */
export const pan = (kraj = '') => Math.sign(S?.moc?.sef?.[kraj] || 0);
/** Drží s hráčem pán téhle moskevské čtvrti (0–6)? */
export const spojenecM = (c: number) => S?.mos?.pan[c]?.s === 2;
/** Svítí město? Čtvrť svítí se svým městem, jen v Moskvě má každá svou věž. Co tma vzala, to nesvítí, dokud se světlo nevrátí. */
export const sviti = (id = S.city) => {
  const [m, c] = id.split('#');
  return (!!S.svit?.[m] && !S.tma?.m[m]) || (m === 'moskva' && !!S.mos?.maj[(+c || 1) - 1]);
};
/** Všechna města, která právě svítí. */
export const kdeSviti = () => Object.keys(S.svit || {}).filter(m => !S.tma?.m[m]);
/** Vlastnosti samotné rány: platí jen u zbraně, kterou má zrovna v ruce. */
const RANA = new Set<Mod>(['melee', 'gun', 'hit', 'crit', 'quiet']);
/** Kolik pancíře dá jeden kus výstroje i s tím, co má navíc. Na hráči i na parťákovi stejně. */
export const pancirKusu = (s: St): number =>
  (it(s).arm || 0) + [...(s.m || []), ...(it(s).mm || [])].reduce((a, [k, n]) => a + (k === 'arm' ? n : 0), 0);
/** Zkouška „co kdyby“: s bonusem navíc se číslo spočítá stejně, jako by ho hráč opravdu měl. */
let NAVIC: [Mod, number] | null = null;
export function kdyby<T>(m: Mod, n: number, f: () => T): T {
  const z = NAVIC;
  NAVIC = [m, n];
  try {
    return f();
  } finally {
    NAVIC = z;
  }
}
/** Kdo k bonusu kolik přidal; sbírá se jen pro vysvětlivku. */
let ZDROJE: { m: Mod; L: [string, number][] } | null = null;
export function odkud(m: Mod): [string, number][] {
  const L: [string, number][] = [],
    o = new Map<string, number>();
  ZDROJE = { m, L };
  mod(m);
  ZDROJE = null;
  for (const [k, n] of L) o.set(k, (o.get(k) || 0) + n);
  return [...o].filter(x => Math.abs(x[1]) >= 0.05).sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
}
/** Kolik z bonusu dělají pravidla vlastních domů ve městě, kde hráč je. Platí i na cestě odsud, v cíli už ne. */
export const zPravidel = (m: Mod): number =>
  Object.values(cityS()?.houses || {}).reduce((a, h) => a + ((h.my && MYRULES.find(r => r.id === h.my)?.m[m]) || 0), 0);
/** Součet všech bonusů: povolání, dovednosti, schopnosti, stránky, účinky, výbava, pravidla vlastních domů. */
export function mod(m: Mod, /** rána pěstí nebo hodem: co má na sobě zbraň v ruce, to jí nepomůže */ naprazdno = false): number {
  const Z = ZDROJE?.m === m ? ZDROJE.L : null,
    P = (n: number | undefined, cs: string) => {
      if (!n) return;
      v += n;
      if (Z) Z.push([cs, n]);
    };
  let v = 0;
  if (NAVIC && NAVIC[0] === m) v += NAVIC[1];
  P(POV[S.cls]?.m[m], 'povolání');
  for (const d of DOVN) {
    const k = DOV[d].m[m];
    if (k) P(k * S.dov[d], DOV[d].cs);
  }
  for (const u of S.umi) P(SCH[u]?.m?.[m], SCH[u]?.cs);
  for (const c of S.cesty) {
    const x = CESTY.find(x => x.id === c);
    P(x?.m[m], x?.cs || '');
  }
  for (const x of S.str) P(STR[x]?.m?.[m], 'povaha');
  if (S.smery) for (const q of SMERY) for (let n = S.smery.hod[q.id] || 0; n--;) P(q.m[n][m], q.cs[S.zena ? 1 : 0]);
  for (const u of S.uc) if (u.do > S.t) P((UCINKY[u.id]?.m?.[m] || 0) * (u.n || 1), UCINKY[u.id]?.cs);
  for (const p of PERKS) if (S.perks[p.id]) P((p.m[m] || 0) * S.perks[p.id], p.cs);
  for (const [sl, s] of Object.entries(S.eq)) {
    // v ponožkách nejsou boty na nohou: nehřejí, nekryjí, nešustí a neuhýbá se v nich. Unést je hráč musí tak jako tak
    if (sl === 'nohy' && !S.boots && m !== 'kg') continue;
    // co patří k ráně, má jen zbraň v ruce; ostatní (třeba akce) platí i od té druhé
    if (!s || (sl.startsWith('zbran') && (naprazdno || S.hold !== sl) && RANA.has(m))) continue;
    const d = it(s);
    let x = 0;
    for (const [k, n] of s.m || []) if (k === m) x += n;
    for (const [k, n] of d.mm || []) if (k === m) x += n;
    if (m === 'arm') x += d.arm || 0;
    // lampa hřeje, jen když opravdu hoří
    if (m === 'heat' && (sl !== 'svetlo' || hori())) x += d.heat || 0;
    if (m === 'kg') x += d.cap || 0;
    if (m === 'quiet' && d.quiet) x += d.quiet;
    if (m === 'crit') x += d.crit || 0;
    if (m === 'hit') x += d.hit || 0;
    P(x, d.cs);
  }
  for (const h of Object.values(cityS()?.houses || {}))
    if (h.my) {
      const r = MYRULES.find(r => r.id === h.my);
      P(r?.m[m], r?.cs || '');
    }
  const a = S.a;
  if (m === 'kg') {
    P(12, 'základ');
    P(a.sil * 4, 'Síla');
    P(
      S.parta.reduce((k, q) => k + (q.rysy?.includes('silak') ? 20 : 8) + (q.eq?.zada ? 10 : 0), 0),
      'parta'
    );
  }
  if (m === 'hp') {
    P(55, 'základ');
    P(a.vyd * 10, 'Výdrž');
    P(S.lvl * 3, 'úroveň');
    P((dar('k:kavkaz') ? 20 : 0) + (dar('zdravi') ? 15 : 0), 'odměny');
  }
  if (m === 'ap') {
    P(5, 'základ');
    P(a.mrs * 0.5, 'Mrštnost');
  }
  if (m === 'rare' && dar('korist')) P(14, 'odměny');
  if (m === 'melee') P((a.sil - 3) * 9, 'Síla');
  if (m === 'hit') P((a.mrs - 3) * 1.5, 'Mrštnost');
  if (m === 'crit') P(a.ste * 2, 'Štěstí');
  if (m === 'dodge') P((a.mrs - 2) * 2, 'Mrštnost');
  if (m === 'heat') {
    P(druz('poc'), 'družice');
    P(a.vyd, 'Výdrž');
    if (!S.zena && (S.tvar?.vousy === 'plne' || S.tvar?.vousy === 'dlouhe')) P(2, 'vousy');
  }
  if (m === 'loot') P(a.ste * 4, 'Štěstí');
  if (m === 'rare') P(a.ste * 7, 'Štěstí');
  if (m === 'lock') P(a.mrs * 5, 'Mrštnost');
  if (m === 'quiet') {
    P(a.mrs * 3, 'Mrštnost');
    if (!S.boots || um('ticBoty')) P(35, S.boots ? 'měkká podrážka' : 'v ponožkách');
  }
  if (m === 'heal') P(a.roz * 6, 'Rozum');
  if (m === 'trade') P(a.vyr * 0.8, 'Výřečnost');
  if (m === 'talk') P(a.vyr * 5, 'Výřečnost');
  if (m === 'xp') {
    P(a.roz * 4, 'Rozum');
    if (dar('zkusenost')) P(16, 'odměny');
  }
  if (m === 'oprava') P(a.roz * 4, 'Rozum');
  if (m === 'eat') P((3 - a.vyd) * 2, 'Výdrž');
  if (m === 'chem') P(a.roz * 5, 'Rozum');
  if (m === 'veleni') P(a.vyr * 3, 'Výřečnost');
  if (m === 'melee' && cesta('hromotluk') && S.hp < maxHpRaw()) P((1 - S.hp / maxHpRaw()) * 60, 'zranění');
  return v;
}
/** Nejmenší spotřeba, na jakou jde hlad a žízeň stlačit. Úplně bez jídla se žít nedá. */
export const HLAD_MIN = 0.25;
/** Kolikrát rychleji než obvykle přichází hlad a žízeň. Stejně počítá čas, zásoby na cestu i to, co hra ukazuje. */
export const hladK = () => Math.max(HLAD_MIN, 1 + mod('eat') / 100);
/** Tichý krok: z jak velkého dílu dálky je hráč ještě vidět a slyšet. +25 znamená čtyři pětiny, +100 polovinu. */
export const ztiseni = () => 100 / (100 + Math.max(0, mod('quiet')));
/** Kolikrát víc vrátí lék a kolikrát rychleji se rány hojí samy. */
export const hojeniV = () => 1 + mod('heal') / 100;
const maxHpRaw = () => Math.max(1, mod('hp'));
export const maxHp = () => Math.max(10, Math.round(mod('hp'))),
  maxAp = () => Math.floor(mod('ap')),
  maxKg = () => Math.round(mod('kg')),
  /** Kolik kus přidá na zádech: v Bezedném batohu jídlo nic neváží. */
  vahaKs = (i: string) => (ITEMS[i].food && maJm('bezedny') ? 0 : ITEMS[i].kg),
  /** Totéž pro určitý kus: popruh ho odlehčí, pláty přitíží. */
  vahaS = (s: St) => (it(s).food && maJm('bezedny') ? 0 : it(s).kg),
  /** co je na těle, nese se líp: váží jen půlku */ kgNaSobe = () => Object.values(S.eq).reduce((a, s) => a + (s ? it(s).kg * 0.5 : 0), 0),
  kg = () => kgOf(maJm('bezedny') ? S.inv.filter(s => !it(s).food) : S.inv) + kgNaSobe();
/** Co z rychlosti nechá náklad. Nad mezí ubývá plynule (dvojnásobek = o 45 %) a běh vyprchá do 160 %; kilo navíc nikdy nezrychlí. */
export const tihne = (beh = false, navic = 0) => {
  const p = Math.max(0, (kg() + navic) / Math.max(1, maxKg()) - 1);
  return Math.max(0.42, 1 - p * 0.45) * (beh ? 1 + 0.65 * Math.max(0, 1 - p / 0.6) : 1);
};
/** O kolik procent náklad zpomaluje; 0 = nezpomaluje. */
export const brzda = () => Math.round((1 - tihne(true) / 1.65) * 100);
export const need = (l: number) => Math.round(60 * l ** 1.45);
export const weapon = (): St | null => S.eq[S.hold] || null;
/** Zbraň z jedné ruky do druhé; co bylo tam, jde na její místo. V ruce zůstane ta, kterou hráč přendal. */
export function prohodZbrane(kam: 'zbran' | 'zbran2') {
  const [a, b] = [S.eq.zbran, S.eq.zbran2];
  delete S.eq.zbran;
  delete S.eq.zbran2;
  if (b) S.eq.zbran = b;
  if (a) S.eq.zbran2 = a;
  S.hold = kam;
}
/** Střílí se s ní na dálku? */
export const dalna = (s: { i: string }) => (it(s.i).rng || 1) > 3;
/** Kam přijde zbraň, kterou si hráč bere do ruky: na volné místo, jinak místo stejného druhu (sekera za nůž, puška za pušku). Když to druh nerozhodne, místo té, kterou drží. */
export function mistoZbrani(s?: St): 'zbran' | 'zbran2' {
  if (!S.eq.zbran) return 'zbran';
  if (!S.eq.zbran2) return 'zbran2';
  if (s) {
    const a = dalna(S.eq.zbran) === dalna(s);
    if (a !== (dalna(S.eq.zbran2) === dalna(s))) return a ? 'zbran' : 'zbran2';
  }
  return S.hold;
}
/** Kdy to bude: dnes jen hodiny, pak „zítra 8:46“, a co je dál než pozítří, to s datem. */
export const kdyS = (t: number) => {
  const z = dayN(t) - dayN();
  return (z > 2 ? `${dayN(t)}. den ` : ['', 'zítra ', 'pozítří '][Math.max(0, z)]) + clockS(t);
};
export const clockS = (t = S.t) => {
    const m = Math.floor(t % 1440);
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
  },
  dayN = (t = S.t) => Math.floor(t / 1440) + 1,
  hour = (t = S.t) => (t % 1440) / 60;
/** Rok má 28 dní: 0 zima, 1 jaro, 2 léto, 3 podzim. */
export const obdobi = (t = S.t) => Math.floor(((dayN(t) - 1) % 28) / 7),
  OBDOBI: [string, string][] = [
    ['zima', 'snow'],
    ['jaro', 'jaro'],
    ['léto', 'sun'],
    ['podzim', 'list']
  ];
export const krajS = () => KRAJ[cityS()?.kraj || 'stred'] || KRAJ.stred;
/** Podnebí města, kde hráč je: teplota ve 14 h podle období. */
export const mrazS = () => mrazM(cityS()?.id || '', cityS()?.kraj);
/** Kolik stupňů je zrovna v jiném městě. */
const vMeste = (c: City, t: number, f: () => number) => {
  const m = S.city,
    ted = S.t;
  S.city = c.id;
  S.t = t;
  try {
    return f();
  } finally {
    S.city = m;
    S.t = ted;
  }
};
export const tempV = (c: City, t = S.t) => vMeste(c, t, temp);
/** Jaká tam v tu chvíli byla bouře. */
export const stormV = (c: City, t = S.t) => vMeste(c, t, storm);
/** O kolik je letošní zima tužší než ta první: každý rok o kousek, nejvýš o deset stupňů. */
export const tuzsi = (t = S.t) => (obdobi(t) === 0 ? Math.min(10, 1.5 * Math.floor((dayN(t) - 1) / 28)) : 0);
/** Teplota bez vánice. Nikdy neskočí: poslední dva dny období už je cítit to příští a výkyv jednoho dne přechází v druhý. */
export const teplota = (t = S.t) => {
  const m = mrazS(),
    x = (t / 1440) % 7,
    hl = (q: number) => q * q * (3 - 2 * q),
    /** kolik je v tom dni období v čase T, i s tím, o kolik je která zima tužší */
    v = (T: number) => m[obdobi(T)] - tuzsi(T) - (obdobi(T) === 0 && hacek('mraz') ? 8 : 0),
    // první den hry žádné minulé období není
    [druhe, q] = x > 5 ? [t + 2880, 0.85 * hl((x - 5) / 2)] : x < 0.6 && t >= 1440 ? [t - 1440, 0.15 * (1 - hl(x / 0.6))] : [t, 0],
    u = t / 1440 - 0.5,
    d = Math.floor(u),
    f = (u - d) ** 2 * (3 - 2 * (u - d)),
    vykyv = Math.sin((d + 1) * 2.3) * (1 - f) + Math.sin((d + 2) * 2.3) * f;
  return v(t) * (1 - q) + v(druhe) * q + Math.cos(((hour(t) - 14) / 24) * 6.283) * 6 + vykyv * 4;
};
/** Od kolika hodin ten den řádí vánice (trvá pět hodin), nebo −1. Přijde, jen když je po celou dobu kolem nuly nebo míň. */
export const boureDne = (d = dayN()) => {
  const c = cityS();
  if (!c || d < 2) return -1;
  const k = Math.abs(Math.sin(d * 127.1 + c.seed * 0.37) * 43758.5) % 1,
    od = 6 + ((k * 40) % 12);
  return k > 0.34 || [0, 2.5, 5].some(h => teplota((d - 1) * 1440 + (od + h) * 60) > 1.4) ? -1 : od;
};
/** Od kolika hodin bude ten den opravdu foukat, nebo −1: sonda a rozsvícené město kus vánice odeženou. */
export const boureCeka = (d = dayN()) => {
  const a = boureDne(d),
    ciste = ((S.jasno || 0) - (d - 1) * 1440) / 60;
  return a < 0 || ciste >= a + 5 ? -1 : Math.max(a, ciste);
};
/** Od kolika hodin ten den zuří ohlášená velká vánice v kraji, kde hráč je; 0 = už od půlnoci, −1 = ten den ne. */
export const velkaDne = (d = dayN()) => {
  const v = S.van,
    t0 = (d - 1) * 1440;
  return !v || cityS()?.kraj !== v.kr || v.do <= Math.max(t0, S.jasno || 0) || v.od >= t0 + 1440
    ? -1
    : Math.max(0, v.od - t0, (S.jasno || 0) - t0) / 60;
};
/** Vánice: některé dny na pár hodin, 0 až 1. V poušti místo ní písečná bouře. */
export const storm = () => {
  if ((S.jasno || 0) > S.t) return 0;
  // velká vánice trvá dny a patří celému kraji
  const v = S.van;
  if (v && S.t > v.od && S.t < v.do && cityS()?.kraj === v.kr) return clamp(Math.min(S.t - v.od, v.do - S.t) / 90, 0.3, 1);
  const a = boureDne(),
    h = hour();
  return a < 0 ? 0 : clamp(Math.min(h - a, a + 5 - h) * 1.2, 0, 1);
};
export interface Pocasi {
  druh: 'snih' | 'dest' | 'prach' | 'mlha' | '';
  /** 0–1 */ sila: number;
}
/** Jak často v kraji prší, práší a padne mlha. */
const NEBE: Record<string, [number, number, number]> = {
  sever: [0.3, 0, 0.14],
  stred: [0.32, 0, 0.12],
  povolzi: [0.25, 0.04, 0.1],
  ural: [0.3, 0, 0.1],
  zsibir: [0.35, 0, 0.24],
  vsibir: [0.28, 0, 0.14],
  jakut: [0.24, 0, 0.12],
  dalny: [0.4, 0, 0.3],
  jih: [0.16, 0.14, 0.05],
  ukraj: [0.28, 0.03, 0.12],
  pobalti: [0.4, 0, 0.24],
  kavkaz: [0.26, 0, 0.15],
  kazach: [0.1, 0.32, 0],
  asie: [0.04, 0.34, 0],
  moskva: [0.34, 0, 0.2]
};
/** Obyčejné sněžení má nejvýš tuhle sílu, nad ní je to vánice. */
export const SNEZI = 0.38;
/** Počasí: stejný den a stejné město, stejné nebe. */
export function pocasi(t = S.t): Pocasi {
  const c = cityS();
  if (!c || (S.jasno || 0) > t) return { druh: '', sila: 0 };
  const b = storm();
  if (b > 0) return { druh: 'snih', sila: b };
  const d = dayN(t),
    n = (a: number, z: number) => Math.abs(Math.sin(d * a + c.seed * z) * 24634.6345) % 1,
    m = mrazS()[obdobi(t)],
    [de, pr, ml] = NEBE[c.kraj || 'stred'] || NEBE.stred,
    k = n(91.7, 1.13),
    od = 1 + n(37.3, 2.71) * 13,
    s = d < 2 ? 0 : clamp(Math.min(hour(t) - od, od + 4 + n(13.9, 0.77) * 8 - hour(t)) * 1.2, 0, 1);
  const y = (d - 1) % 28;
  // první den zimy sněží, i kdyby celý týden potom ne
  if (!y && d > 1 && m <= 0 && boureDne(d) < 0) {
    const p = clamp(Math.min(hour(t) - 5, 21 - hour(t)), 0, 1);
    if (p) return teplota(t) <= 0.5 ? { druh: 'snih', sila: p * SNEZI } : { druh: '', sila: 0 };
  }
  // druhý den léta přijde bouřka všude, kde umí pršet
  if (y === 15 && de > 0.1 && m > 4) {
    const p = clamp(Math.min(hour(t) - 14.5, 20 - hour(t)) * 1.2, 0, 1);
    if (p) return { druh: 'dest', sila: p };
  }
  // mlha patří k chladnému ránu: přijde v noci a s teplem se zvedne, u moře se drží až do odpoledne
  if (d > 1 && m >= -30 && k >= de + (m > 2 ? pr : 0) && k < de + pr + ml) {
    const more = c.kraj === 'dalny' || c.kraj === 'pobalti' ? 3.5 : 0,
      ml1 = clamp(Math.min(hour(t) - n(37.3, 2.71) * 4, 9 + more + n(13.9, 0.77) * 3.5 - hour(t)) * 0.9, 0, 1) * clamp((18 - teplota(t)) / 4, 0, 1);
    return ml1 > 0.02 ? { druh: 'mlha', sila: ml1 } : { druh: '', sila: 0 };
  }
  if (!s) return { druh: '', sila: 0 };
  // v krutém mrazu zamrzne i dech: ledová mlha
  if (m < -30) {
    const p = s * clamp((-30 - teplota(t)) / 3, 0, 1);
    return k < 0.42 && p ? { druh: 'mlha', sila: p } : { druh: '', sila: 0 };
  }
  // po vánici může ještě sněžit, ale nerozprší se
  if (k < de) return teplota(t) <= 0.5 ? { druh: 'snih', sila: s * SNEZI } : boureDne(d) < 0 ? { druh: 'dest', sila: s } : { druh: '', sila: 0 };
  if (k < de + pr && m > 2) return { druh: 'prach', sila: s };
  return { druh: '', sila: 0 };
}
export const temp = () => Math.round(teplota() - storm() * 9);
/** Jak v kterém kraji obvykle fouká. */
const VITR: Record<string, number> = {
  sever: 0.52,
  stred: 0.4,
  povolzi: 0.46,
  ural: 0.42,
  zsibir: 0.4,
  vsibir: 0.3,
  jakut: 0.18,
  dalny: 0.6,
  jih: 0.52,
  ukraj: 0.42,
  pobalti: 0.58,
  kavkaz: 0.36,
  kazach: 0.66,
  asie: 0.32,
  moskva: 0.5
};
/** Vítr 0 až 1: mění se po hodinách, za vánice řve. */
export const vitr = (t = S.t) => {
  const h = t / 60,
    s = S.seed % 97,
    n = Math.sin(h * 0.31 + s) * 0.5 + Math.sin(h * 0.113 + s * 2.1) * 0.35 + Math.sin(h * 0.87 + s * 0.7) * 0.15;
  return clamp((VITR[cityS()?.kraj || ''] ?? 0.42) + n * 0.42 + storm() * 0.6, 0, 1);
};
/** Spočítá něco tak, jako by byl hráč obutý: na cestu se v ponožkách nevydá nikdo, ani když se doma zul. */
export function vBotach<T>(f: () => T): T {
  const b = S.boots;
  S.boots = true;
  try {
    return f();
  } finally {
    S.boots = b;
  }
}
/** O kolik je v tom oblečení tepleji, než by chtělo. Pod nulou je ještě rezerva, v chladnu nevadí nic. */
export function horko(eq: Partial<Record<string, St>> = S.eq): number {
  const T = temp();
  if (T <= 18) return -Infinity;
  let v = (T - 18) * 0.35 - 4;
  for (const [sl, s] of Object.entries(eq))
    if (s && !['zbran', 'zbran2', 'svetlo', 'zada'].includes(sl) && (sl !== 'nohy' || S.boots))
      v += (it(s).heat || 0) * 0.6 - (it(s).chlad || 0) * 1.2;
  return v;
}
/** Vedro: co je v Jakutsku k nezaplacení, je na poušti na obtíž. 0 až 14; uvnitř skoro nic. */
export const prehrati = (uvnitr = false) => {
  const v = horko();
  return clamp(v * (uvnitr ? 0.3 : 1), 0, 14);
};
/** Kolik tepla za minutu přibude nebo ubude tam, kde je `room` stupňů. Komu mráz skoro nic nedělá, ten se ohřívá. */
export function tokTepla(room: number, pytel = false, uOhne = false): number {
  const zima = maJm('srdceledu') ? 0 : clamp(16 - room, 0, 60) * mrazV() * (pytel ? 0.25 : 1);
  // co je v pokoji nad jednadvacet, to je znát: k lepším kamnům se člověk ohřeje dřív
  const navic = clamp(room - 21, 0, 12) * 0.045;
  return clamp((mod('heat') - zima) * 0.011 + (zima < 2 ? 0.5 + navic : 0), -0.34, uOhne ? 1.6 : 0.6 + navic);
}
/** Vyjasní se aspoň na tolik minut. Co mělo trvat déle, to se nezkrátí. */
export const vyjasni = (min: number) => void (S.jasno = Math.max(S.jasno || 0, S.t + min));
/** Kolik minut vydrží hráč venku, než mu něco dojde. */
export const lasts = (/** o kolik stupňů je mu líp, než ukazuje teploměr */ lip = 0, /** kolikrát větší žízeň */ zizen = 1): [number, string] => {
  const w = tokTepla(temp() + lip),
    eat = hladK(),
    L: [number, string][] = [
      [w < 0 ? S.warm / -w : 1e9, 'zima'],
      [S.food / (HLAD_ZA_MIN * eat * hladV()), 'hlad'],
      [S.water / (0.066 * eat * zizen * zizenV() * (1 + prehrati() * 0.06)), 'žízeň'],
      [S.nrg / (0.055 * (1 + prehrati() * 0.05)), 'únava']
    ];
  return L.sort((a, b) => a[0] - b[0])[0];
};
/** Co si hráč zvolil v pasu. */
export interface Pas {
  cls: string;
  name: string;
  zena: boolean;
  tvar: Tvar;
  foto?: string;
  rod: string;
  str: string[];
  a: Record<Attr, number>;
  tvrdy?: boolean;
  /** jiný začátek než doma ve tmě, viz data/zacatky.ts */ zac?: import('../data/zacatky').ZacId;
}
export function newSave(p: Pas, seed: number, cityId: string, city: City): Save {
  const c = POV[p.cls],
    s = srovnej({
      v: VER,
      name: p.name,
      cls: p.cls,
      zena: p.zena,
      tvar: p.tvar,
      foto: p.foto,
      rod: p.rod,
      str: p.str,
      tvrdy: p.tvrdy,
      seed,
      city: cityId,
      cities: { [cityId]: city },
      t: 15 * 60 + 20,
      hp: 1,
      food: 58,
      water: 52,
      warm: 70,
      nrg: 88,
      rad: 0,
      light: 70,
      lamp: 70,
      torch: false,
      boots: true,
      xp: 0,
      lvl: 1,
      pts: 0,
      a: { ...p.a },
      perks: {},
      inv: [],
      eq: {},
      hold: 'zbran',
      store: [],
      goals: {},
      stats: {},
      vyz: p.cls === 'mechanik' ? ['elektro'] : [],
      last: Date.now()
    })!;
  S = s;
  hook.nacteno();
  for (const [i, n] of c.start) add(s.inv, mk(i, n));
  for (const i of c.eq) {
    const d = ITEMS[i],
      x = mk(i, 1, 0, i === c.eq[0] ? 1 : 0);
    s.eq[d.slot!] = x;
  }
  // co má na fotce, to má i na sobě
  for (const i of zFotky(p.tvar)) s.eq[ITEMS[i].slot!] ??= mk(i);
  add(s.store, mk('zarovka', 1));
  add(s.store, mk('prkna', 2));
  add(s.store, mk('drevo', 2));
  add(s.store, mk('cihly', 2));
  add(s.store, mk('soucastky', 1));
  s.uvod = { k: 'tma' };
  // body, které si hráč v pase nerozdal, si rozdá později
  const zbylo = BODY - Object.values(p.a).reduce((a, x) => a + x, 0) - p.str.reduce((a, x) => a + STR[x].s * 2, 0);
  if (zbylo > 0) s.pasB = zbylo;
  s.pov['k:' + p.rod] = 20;
  // řidič má od začátku čím jezdit, i když to drží na drátu
  if (p.cls === 'ridic') s.auta = [{ id: 'a0', t: 'ziguli', kde: cityId, st: 46, nak: [], up: [], bp: 1, nad: 0.4 }];
  if (p.str.includes('cejch')) Object.assign(s.pov, { 'f:armada': -25, 'f:odbory': -12, 'f:vor': 18 });
  if (p.str.includes('dluh')) s.dluhy = [{ kdo: 'lichvar', kolik: 140, do: 6, mesto: cityId }];
  s.hp = maxHp();
  return s;
}
export const stat = (k: string, n = 1) => {
  S.stats[k] = (S.stats[k] || 0) + n;
};
export { QN, clamp };
