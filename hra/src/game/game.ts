// Hra: drží svět, hráče a čas. Každá akce stojí minuty; zbytek (boj, lidé, základna, UI) se k ní připojuje.
import { maNosic, Nosic } from '../world/nosic';
import { uvidelVyjev } from './vyjevy';
import { drziVyd, svickaVydani, svitiVyd, vyjevyMesta, zapisVyjev } from './vydani';
import { vztahTik } from './vztahy';
import { kramTick } from './pult';
import { dorovnejPalandy, vratNaMisto } from './zarid';
import { dorovnejTrofeje, sledujDruzinu, vratSkryte, zabydli } from './pamet';
import { dorovnejMapu, dovezl, prinesl } from './dalsikraj';
import { denPultu } from './jentady';
import { zapis } from './denik';
import { ozveSe } from './obchod';
import { KRAJ } from '../data/kraje';
import { hodinyUlice, urodaUlice, vratTelefon } from './venku';
import { bezRetezu, horiDal, pamatujVybrane, rozdelal, vratZRuky, type VecU } from './mojeulice';
import { VYROBIT, cenaKusu } from '../data/nabytek';
import { partaNaDvore } from './sousede';
import { lampyVchodu, oblecDomy } from './dum';
import { odkryto, obytne, verejnaStavba } from './pristav';
import { obchodVDome, stojiTu, tikProvoz } from './provoz';
import { tikZver } from './zver';
import { hloucekStoji } from './hloucek';
import { odMista } from './chuze';
import { vratZCesty } from './doprava';
import { vratVklady } from './karty';
import { probral, zacPad, zacPatro, zacTma, zacTu, zacUlice } from './zacatky';
import { krokU, polozSvicku, uSvicky, uvodDen, uvodNalada, uvodAura, uvodTick, uvodTicho } from './uvod';
import { okoliTick, zivyDvur, predDomem } from './okoli';
import { poVlaku } from './vagon';
import { tikPockej } from './pockej';
import { bydli, oken, palandyV, patraHaly, pokojePaland, srovnejSousedy, svetloOkna } from './obyvatele';
import { denniSvetlo } from '../world/paprsky';
import { hk, fk } from './klice';
import { oznacPosledni, pohVKrabici } from './pohlednice';
import { opora, zij, vzbud, vstan, partakVeVlaku, usadVenku, usadUCaje, usadDoma } from './cinnost';
import { civilTick, rozpustSchovane, type Schovany } from './civil';
import {
  bezZasuvek,
  hori,
  hreje,
  jeStanice,
  jeTreba,
  paliva,
  prazdnaStanice,
  proud,
  radiatory,
  srovnejVybavu,
  stupenKusu,
  stojiV,
  tady,
  topeni
} from './stanice';
import { snihNaOknech, zimaNavic } from './vanice';
import { hlasDvora, hlasSignal, objevy, zacatekKraje, zapisKr } from './krajove';
import { adresatN, MIN_BEH, MIN_DOMA, MIN_DVUR, MIN_KROK, mujPytel, odstehovany, SILA_BEH, silaKroku } from './adresa';
import { mestoMa, veta } from './lide';
import { vsem } from '../world/najemnici';
import { hoste, mistoV, primluva, rekniPrimluvu, verejneByty, zamcenoNaNoc } from './vzpominky';
import { hlasSrovnani } from '../ui/batoh';
import { bezNul, poznej, srovnej } from './veci';
import * as THREE from 'three';
import { Engine, Lamp, Mood } from '../render/engine';
import { WU, wmat } from '../render/materials';
import { GB } from '../render/geo';
import { Estate, Entry } from '../world/estate';
import { CityView } from '../world/cityview';
import { Vozy } from '../world/vozy';
import { AUT } from '../data/auta';
import { upV } from '../data/tuning';
import { vezeCo } from './doprava';
import { kartonKasy, lampyVlaku, nadrazi, usadVlak } from './nadrazi';
import { lampyLinky, naTrase, tikLinka, usadBus } from './linka';
import { lampyRetezu, tikRetez } from './retez';
import { kruhy, tikStinu } from './stiny';
import { tikKroku } from './krok';
import { usadKasyma } from './kasym';
import { Floor, Flat, Put, Room, MODRA, OHNE, VISI_NA } from '../world/interior';
import { planUlic } from '../world/props-obchod';
import { prepravka } from './paluba';
import { Level, P2, Box, Door, E_NONE, E_OPEN } from '../world/level';
import { FH, Bld } from '../world/panelak';
import { PROPS, propBox, STAVI } from '../world/props';
import { vyradNezname } from './nezname';
import {
  hladK,
  ceka,
  S,
  City,
  House,
  St,
  add,
  POLEVKA,
  mk,
  mod,
  has,
  take,
  jeZam,
  spend,
  cityS,
  hour,
  dayN,
  temp,
  storm,
  pocasi,
  maxHp,
  maxKg,
  tihne,
  kg,
  it,
  save,
  stat,
  need,
  weapon,
  maxAp,
  um,
  povol,
  stranka,
  cesta,
  ucin,
  maJm,
  maNastroj,
  obdobi,
  sviti,
  vitr,
  mrazV,
  hladV,
  HLAD_ZA_MIN,
  zizenV,
  prizen,
  dnes,
  pouzij,
  neb,
  navic,
  prehrati,
  hori as sviVRuce,
  svetloZ,
  maSvetlo,
  nabiti,
  svit,
  tokTepla,
  ztiseni,
  hojeniV
} from '../core/state';
import { ITEMS, LOOT, THEME } from '../data/items';
import { dozrajiPlany, planZVraku } from './dilna';
import { vUkolech } from './ukoly';
import { dluznik } from './dluznik';
import { patri, vKraji } from '../data/korist';
import { blahoB, blahoM, pocetB, sesleQ, vahaZ, zdrojB } from '../data/bohatstvi';
import { druhVeci } from '../data/dilna';
import { MISTNI, pojmenovana } from './nalezy';
import { ELITE, FOES, SCRAP, PERKS, TRAIT, type Attr, RAD_BYT, RAD_KRAJE, RULES, jmenoElity } from '../data/rules';
import type { Crew, Prisel } from '../core/state';
import { odpracuj, stranou } from './prace';
import { sklon, volby } from '../core/volby';
import { rng, R, hash, clamp, lerp, type Rng } from '../core/rng';
import { Unit, wait, SPD } from './units';
import { uhnout } from './uhnout';
import { clovekTady, makeNpc, odesel, say, zapomenLidi, zClovek, objednany, ulozRance } from './people';
import { druhSem, pustDruha, ztrata, zmizi, druzinaPryc, druzinaSem, zaMnou, hojeni, lezi, pridejZdravi, ulehl } from './parta';
import { cekaUroven, cvic, doplnVolby } from './vyvoj';
import { behDvora, hlidejNormu } from './norma';
import { PO, dodelej, klidne, kousek, naraz, podil, type Kousky } from '../core/pokouskach';
import { platny } from './domov';
import { dejUc, rozsvit, ucHp, ucTik, zrusUc } from './ucinky';
import { hod, STROP } from '../core/stesti';
import { RADY } from '../data/boj';
import { uzitecny } from './bonusy';
import { KRAJANE, DRUH, POVAHY } from '../data/nepratele';
import { panUvod, ppmVeze, naladaVeze, tikVez, vezTed, vstupVez } from './moskva-vez';
import { tikUlice } from './moskva-ulice';
import { tikVystava, usadVystavu } from './moskva-vystava';
import { dokonciSestup, naladaMetra, teploDole, tikMetro, vstupMetro } from './moskva-metro';
import { srovnejVenku, zapis as odlozil, zbylePoSkrinich } from './odlozene';
import { mistoU, naladaPodz, obsadPodz, opustPodz, svetlaPlanu, teploPodz, tikPodz, vstupPodz } from './podzemi';
import * as umim from './umim';
import { cimPaci, pacRozpis, pacSance, type Cim } from './paceni';
import { vyberTip } from './schovky';
import { svitBaterky } from './strach';
import { podoba, podobaDoma, podobaVenku, naTelo } from './podoba';
import { stupne, stupZbrane, uhneDojmu, vystrojSoupere } from './dojem';
import { audio } from '../audio/audio';
import type { Look } from '../render/actors';
import './vzhledy';
import { POV, postavicka, SATY } from '../data/postava';
import { Yard, ZABRANY } from './yard';
import { sezona } from '../world/sezona';
import { YardView } from '../world/yardview';
import { dropProp, klicVeci, odnes, pokacProp } from '../world/estate';
import { STROMY } from '../data/vyroba';
import type { Prop } from '../world/estate';
import { MENSI, hrobDo, mistoPro, ohne, pridej, stavbaNaMisto, zapal, type Nove } from '../world/pridane';
import { obecM, jeCast, jeVlak, odVlaku } from '../data/mista';
import { SEFOVE } from '../data/nepratele';
import { jeSidlo, sefCeka, sefUvod } from './sefove';
import { hlavniZ, odemceno, zavlaha } from './moc';
import { pustiMaska } from './vystroj';
import { DOMY, bytyPatra, hloubka, jeByty, jeDum, maVytah, obytny } from '../world/domy';
import { tikObdobi } from './obdobi';
import { tikSlidy } from './slidy';
import { tikLidi, vratPozvane } from './osudy';
import { postav, maDomov, prvni, jineObdobi, domov, jeDomov } from './svet';
import { rozestav, smena } from './ulice';
import { darPryc } from './kulisy';
import { uHlasuZiji } from './hlasy';
import { usad, hlidejHlas } from './uhlasu';
import { tikZOci } from './zoci';
import { naladaVenku, naladaUvnitr, tma, mokro, dohled, slunce, ohneHori } from './nebe';
import { zivot, krok as krokV, dopad } from './zivot';
import { prostor, svitMesta, zvukSveta } from './zvuk';
import { dvereZvuk, krokCizi, krokZvuk } from './sluch';
import { dalekKrok, plizFrame, RANA, rana, skrzMriz, slysiKrok, zvoni } from './plizeni';
import { ctvrtTady } from './vynosy';
import * as vliv from './vliv';
import { silaD, tvrdost, zacatek } from './sila';
import { kolikPadlo, odtahli, partaV, postavPartu, znajiTe } from './prespolni';
import { tempoDvora, tempoLidu } from './dvory';
import { vidiK, dohledK, zizenK, teploK, smir, zareniK, blato } from './pravidla';
import { hlidky, obsad, oknoOcc, straze, vBytech, vDomku } from './obsazeni';
import { RAD_KDO } from '../data/spravci';
import { jedeVlak, naVlaku, vlakJa } from './souprava';
import { odstavene } from './odstavna';
import { teploVoze } from './sila-vlaku';
import { naladaVlaku, obdobiObrazu, postavObraz, zrusObraz } from './vlak-obraz';
import { odpV, palubaKus, palubaOdhad, proudTu, UNAVA } from './paluba';
import { poSoustu, snezTise, vecerni } from './pouziti';
import { hrozil } from './domovnik';
/** Kde může ležet cihla nebo hrst součástek. */
/** Kde je na první pohled vidět, že je plno. */
const PLNE = ['haky', 'uhlak', 'obili', 'bavlna', 'kozesiny', 'vojsko', 'hrob', 'kompoty', 'brambory', 'zila', 'truhlarna', 'sarkofag'];
/** Kde se dobrá věc najít má: bývá za zámkem, u vojska, nebo k ní vede jiná práce. */
/** Kdo vejde potichu, má na své straně překvapení. Kdo dveře vyrazí, na toho uvnitř čekají. */
const ZASKOCI = 30;
/** Kdo slyší za dveře, ví, kde kdo stojí. */
const SLUCH = 20;
const DO_KAMEN = ['krabice', 'bedna', 'dilna', 'garaz', 'sklep', 'odpad', 'kocarek'];
export interface UI {
  /** zítřejší noviny (ui/vydani.ts) */ vydani(n: 1 | 2 | 3): void;
  /** třetí krok společného tance (ui/krok.ts) */ krok(q: Crew): void;
  /** snímek z družice (ui/snimek.ts) */ snimek(kdy?: 'prvni' | 'dnes'): void;
  vyklid(): void;
  /** obraz se stmívá: značky míst nemají svítit do tmy */ tma(on: boolean): void;
  hud(): void;
  toast(t: string, ic?: string, q?: number): void;
  float(p: [number, number, number], t: string, c?: string, big?: boolean): void;
  /** hráč si sám vzal něco k jídlu nebo k pití: ukáže to u ukazatele */ vzal?(k: 'food' | 'water', i: string): void;
  loot(b: Box, L: St[], first: boolean): void;
  /** stavění na dvoře; `on`, když je otevřené */ st: { on: boolean };
  /** zařizování bytu */ zar: { on: boolean };
  /** kroky, které hráč jen slyší */ krokVeTme(id: string, x: number, y: number, z: number, d: number, dal: number): void;
  door(d: Door, f: Flat): void;
  /** zamčený trezor: čím na něj */ trezor(b: Box): void;
  talk(u: Unit): void;
  close(): void;
  rules(h: House, no: number, after?: () => void): void;
  /** přeruší práci, která zrovna běží */ cancel: boolean;
  combat(on: boolean): void;
  /** Rozečtený přehled odloží stranou a vrátí ho, až se zavře to, co ho překrylo. */ odsun(k: string): void;
  dead(): void;
  level(sama?: boolean): void;
  banner(a: string, b?: string): void;
  ctvrt(a: string, b: string): void;
  busy(ms: number, cs: string): Promise<boolean>;
  news(L: string[], t: string, o?: { noc?: number; dni?: number }): void;
  goal(): void;
  /** ústav něco dokončil */ vyzkumHotov?(u: any): void;
  captured(k: string, again?: boolean, rec?: string): void;
  flash(): void;
  situace(v: any, kde: any): Promise<void>;
  /** dveře zapadly sněhem: nejdřív se musí odházet, potom `pak` */ zasypano(pak: () => void): boolean;
  hrnec(): void;
  /** vyfotí místo z pohlednice */ pohled(id: string): void;
  bag(): void;
  rest(): void;
  trh(tab?: any): void;
  /** otevřené okno, nebo nic */ cur?: any;
  trafo(i: number): void;
  /** velké stavby: co chybí a jak daleko to je */ velkeStavby(): void;
  rampa(): void;
  auta(kdo?: string): void;
  /** nádraží; nastoupit = klik na stojící vlak, co = který stroj má být vybraný */ nadrazi(nastoupit?: boolean, co?: string): void;
  /** jízdenky na malé stanici: oba směry */ jizdenky(): void;
  /** nový domov, rovnou s místem i bytem */ novyDomov(kam?: string, byt?: City['base']): void;
  board(): void;
  radio(prvni?: boolean): void;
  map(z?: any, id?: string): void;
}
export type Occ = 'nic' | 'najemnik' | 'najemnice' | 'dva' | 'lide' | 'lupici' | 'krysy' | 'psi' | 'marod' | 'domovnik';
export { hk, fk };
/** Příjmení na cedulku u dveří; dlužníka zná hráč jen křestním. */
/** Kudy se na patro přišlo; „zpet“ = pokračuje se v uložené hře. */
/** Kde se stojí před výtahem. */
export const uVytahu = (F: Floor): P2 | null => {
  const p = F.puts.find(p => p.k === 'vytah');
  return p ? [Math.floor(p.x), Math.floor(p.z)] : null;
};
/** Jídlo, voda a teplo za danou dobu, odpočinek navíc, zdraví a po kolika minutách by došlo (0 = nedojde). */
/** Jak čas běží: odpočívá se, svítí oheň, plyne sám od sebe, spí se ve spacáku. */
export type CasO = { rest?: boolean; fire?: boolean; flow?: boolean; pytel?: boolean };
export type Odhad = [
  jidlo: number,
  voda: number,
  teplo: number,
  nrg: number,
  hp: number,
  umre: number,
  /** za kolik minut čekání samo skončí, −1 = nic ho nezastaví */ stuj: number,
  proc: string
];
export type Kudy = 'domu' | 'vchod' | 'nahoru' | 'dolu' | 'zpet' | 'sachta' | 'vytah';
const prijmeni = (jm: string) => jm.split(' ').slice(1).join(' ');
const WARM = 0xffb35a,
  BLUE = MODRA;
const zvireci = (u: Unit) => ['pes', 'krysa', 'vlk', 'medved'].includes(u.a.look.kind as string);
/** Pytel s věcmi na zemi. */
let SACK: THREE.BufferGeometry | null = null;
const sack = () => {
  if (!SACK) {
    const g = new GB('pytel');
    g.at(
      0,
      0,
      0,
      g =>
        g.lathe(
          [
            [0.2, 0],
            [0.29, 0.1],
            [0.27, 0.26],
            [0.13, 0.4],
            [0.06, 0.44],
            [0.1, 0.52]
          ],
          '#7a6641',
          { j: 0.16, seg: 9 }
        ),
      0.4
    );
    g.at(0.05, 0.4, 0, g =>
      g.lathe(
        [
          [0.085, 0],
          [0.085, 0.05]
        ],
        '#3c2c18',
        { seg: 8 }
      )
    );
    g.at(-0.26, 0, 0.16, g => g.box(0.22, 0.13, 0.16, '#4a4f3a', { j: 0.1 }), 0.5);
    SACK = g.build();
  }
  const m = new THREE.Mesh(SACK, wmat({ grunge: 0.5 }));
  m.castShadow = true;
  return m;
};
export class Game {
  city!: Estate;
  view!: CityView;
  floor: Floor | null = null;
  lvl!: Level;
  me!: Unit;
  units: Unit[] = [];
  street: Unit[] = [];
  mode: 'volno' | 'boj' | 'okno' | 'konec' = 'volno';
  lock = false;
  aura: Lamp = { x: 0, y: 1.8, z: 0, color: 0xffc58a, int: 0, dist: 9, prio: 30, quiet: true };
  vis = new Uint8Array(1);
  visRooms = new Set<number>();
  curRoom = -1;
  /** při zařizování: pokoj pod myší, jeho zdi stojí celé */ pokoj: number | null = null;
  /** byl hráč při posledním rozhlédnutí doma? null = ještě se nerozhlédl */ private doma: boolean | null = null;
  goalAct: (() => void) | null = null;
  /** kam má dojít, než se `goalAct` stane */ private goalKam: P2 | null = null;
  zoom = 1;
  tNeed = 0;
  tAI = 0;
  sit = 0;
  lastDay = 1;
  prints!: THREE.InstancedMesh;
  private pi = 0;
  ring!: THREE.Mesh;
  mark!: THREE.Mesh;
  ambush = false;
  /** parťáci, kteří jsou zrovna ve světě s hráčem */ druzi: Unit[] = [];
  /** kdo hráče porazil: podle toho se pozná, co bude dál */ zabil: { id: string; cs: string; k: string } | null = null;
  /** kde se zrovna bojuje: '' běžně, 'silnice' na cestě */ misto = '';
  /** co se stane, až hráč tenhle boj vyhraje */ poVyhre: (() => void) | null = null;
  /** co se stane, až tenhle boj skončí, ať dopadl jakkoliv */ poStretu: ((jak: 'vyhra' | 'utek' | 'klid' | 'prohra') => void) | null = null;
  /** cizí pasti na patře a modely vlastních */ skryte: umim.Skryta[] = [];
  pastiM: THREE.Object3D[] = [];
  /** do kdy je hráč rozhlédnutý dalekohledem */ rozhled = 0;
  left: Door | null = null;
  paused = false;
  radT = 0;
  yard!: Yard;
  yv!: YardView;
  /** Kamera utržená od hráče: stavění na dvoře. */ cam: { x: number; z: number } | null = null;
  /** město bez strojů a aut */ base0: [Uint8Array, Uint8Array] | null = null;
  private yver = -1;
  private fT = 0;
  flowing = false;
  /** Čas při stavění: 0 stojí, 1 běží, 5 zrychlený. */ fast = 1;
  rd: any = null;
  /** Hráč se plíží. Běh ho na chvíli napřímí. */ plizi = false;
  /** Kamínek ve vzduchu a potom vlna tam, kde ťukl; r = kam až je slyšet. */ kamen: {
    a: number[];
    b: number[];
    t: number;
    T: number;
    r: number;
  } | null = null;
  constructor(
    public e: Engine,
    public ui: UI
  ) {
    const g = new THREE.RingGeometry(0.36, 0.46, 28).rotateX(-Math.PI / 2),
      m = new THREE.MeshBasicMaterial({ color: 0xd9c78a, transparent: true, opacity: 0.55, depthWrite: false });
    this.ring = new THREE.Mesh(g, m);
    this.mark = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.3, 20).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe8d9a0, transparent: true, opacity: 0, depthWrite: false })
    );
    this.prints = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.17, 0.3).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0x1c2126, transparent: true, opacity: 0.34, depthWrite: false }),
      700
    );
    this.prints.count = 0;
    this.prints.frustumCulled = false;
    e.scene.add(this.ring, this.mark, this.prints);
  }
  get c(): City {
    return cityS();
  }
  /** Zápis nového města. Domov má jen to první; jinde si ho hráč najde sám. */
  static fresh(id: string, seed: number, danger: number, biome: string, o: { kraj: string; vel: number; prvni?: boolean; cast?: number }): City {
    const c: City = {
      id,
      seed,
      danger,
      biome,
      gen: 2,
      kraj: o.kraj,
      vel: o.vel,
      ...(o.cast ? { cast: o.cast } : {}),
      base: { b: -1, sec: 0, floor: 0, flat: 1 },
      own: [],
      houses: {},
      doors: {},
      boxes: {},
      dead: {},
      seen: '',
      stations: {},
      puts: {},
      crew: [],
      day: dayN(S?.t ?? 0),
      trail: [],
      tips: [],
      news: [],
      raid: 0,
      met: {}
    };
    if (o.prvni) {
      const h = (c.base = postav(c, true).home);
      c.own = [fk(h.b, h.sec, h.floor, h.flat)];
    }
    return c;
  }
  // ——— parta ———
  druhSem(q: Crew, p: P2, kulomet = false) {
    return druhSem(this, q, p, kulomet);
  }
  pustDruha(u: Unit) {
    pustDruha(this, u);
  }
  ztrata(q: Crew, proc: string) {
    ztrata(this, q, proc);
  }
  zmizi(u: Unit) {
    zmizi(this, u);
  }
  // ——— svět ———
  /** Co hra vyřídila sama a řekne to, až bude komu. */ get vzkazy(): string[] {
    return ceka().vz;
  }
  /** Uklidí dopisy a hledání, které už nejdou splnit; ví to až vyšší vrstva. */
  srovnejUkoly() {}
  predej(k: string) {
    void k;
  }
  /** město se právě staví, na postavu se zatím nedá spolehnout */ private nacita = false;
  load(first = false) {
    this.nacita = true;
    vyradNezname();
    // hra zavřená, když hráč první noc omdlel: najdou ho i tak
    probral();
    // hra zavřená uprostřed cesty: nikam se nedojelo, zásoby na cestu jsou zpátky. Když se cestou už něco stalo, dojede se
    if (!S.nacestu?.jede) vratZCesty();
    // ani od karet se neodchází s prázdnou: vklady z rozehrané partie jdou zpátky
    vratVklady();
    vratSkryte();
    bezNul();
    vratPozvane();
    // co drží do konce boje, to zavřenou hru nepřežije
    zrusUc('improvizace');
    doplnVolby();
    dozrajiPlany(this as any);
    dluznik.uklid();
    oznacPosledni();
    for (const L of [S.inv, S.store])
      for (const s of L.filter(s => s.i === 'esus' && !s.jm)) ((s.u ||= [...POLEVKA]), L.splice(L.indexOf(s), 1), add(L, s));
    zapomenLidi();
    druzinaPryc(this);
    this.goalAct = null;
    zrusObraz();
    this.view?.dispose();
    this.floor?.dispose();
    this.floor = null;
    WU.uJama.value.set(0, 0, -1, -1);
    for (const u of [...this.units, ...this.street]) u.dispose();
    this.me?.dispose();
    this.units = [];
    this.street = [];
    const c = this.c;
    this.mesto(first);
    // co na pultu leží dnes, to se nezmění tím, že se město večer rozsvítí
    denPultu();
    this.me = new Unit('ja', this.look(postavicka(POV[S.cls].look, S.tvar)), 0, 0, 0, 'ja', false);
    this.pastiM = [];
    this.e.scene.add(this.me.a.root);
    this.lvl = this.city.lvl;
    this.unpack(c.seen);
    if (c.mapa) {
      delete c.mapa;
      this.view.reveal(this.city.w / 2, this.city.h / 2, Math.max(400, Math.hypot(this.city.w, this.city.h)));
      this.packSeen();
    }
    this.bags();
    const hb = this.city.blds[c.base.b];
    if (hb) this.view.reveal(hb.x + (hb.dir ? hb.D : hb.L) / 2, hb.z + (hb.dir ? hb.L : hb.D) / 2, 40);
    else this.view.reveal(...this.city.start!, 26);
    this.lit();
    if (!this.naMisto())
      try {
        this.domu();
      } catch (x) {
        // ani domů to nejde: začne se na ulici. Vlak žádnou nemá, tam to řekne titul
        if (first || naVlaku()) throw x;
        this.bezPatra(x);
        this.naUlici(this.city.start!, 0.8);
        this.look2();
      }
    dokonciSestup(this as any);
    this.nacita = false;
  }
  /** Zapíše, kde hráč stojí, ať po načtení pokračuje odtamtud. V boji platí místo, kde byl před ním. */
  zapisKde() {
    const m = this.me,
      F = this.floor;
    if (!m || this.nacita || (this.mode !== 'volno' && this.mode !== 'okno') || (!F && this.lvl !== this.city.lvl)) return;
    S.kde = { m: S.city, x: m.x, z: m.z, r: +m.ry.toFixed(2), ...(F ? { b: F.b.id, s: F.sec, f: F.f } : {}) };
  }
  /** Patro, které se nedalo postavit, nesmí zůstat napůl. */
  private bezPatra(x: unknown) {
    console.error(x);
    this.floor?.dispose();
    this.floor = null;
    WU.uJama.value.set(0, 0, -1, -1);
    this.lvl = this.city.lvl;
  }
  /** Po načtení stojí hráč tam, kde hru nechal. Když to nejde, začne doma. */
  private naMisto(): boolean {
    const k = S.kde;
    if (!k || k.m !== S.city) return false;
    if (k.b == null) {
      if (!this.city.lvl.in(k.x, k.z)) return false;
      this.naUlici([k.x, k.z], k.r);
      this.spawnStreet();
      this.look2();
      return true;
    }
    if (!this.city.entries.some(e => e.b === k.b && e.sec === k.s)) return false;
    this.spawnStreet();
    try {
      this.enterFloor(k.b, k.s!, k.f!, 'zpet', k);
    } catch (x) {
      // patro ze starší hry se nedá postavit: hráč začne doma
      this.bezPatra(x);
      return false;
    }
    return true;
  }
  /** Adresa na byt, který v domě není, vede vedle: starší hry takové v úzkých domech rozdávaly. */
  private adresy() {
    const sem = (o: { key?: string }) => {
      const [b, s, f, n] = (o.key || '').split('/').map(Number),
        B = this.city.blds[b];
      if (!n || !B || !obytny(B) || !B.tpl[s]) return;
      const L = bytyPatra(B, s, f);
      if (L.length && !L.includes(n)) o.key = fk(b, s, f, L[0]);
    };
    this.c.tips.forEach(sem);
    this.c.board?.forEach(sem);
    this.c.board?.filter(j => j.i === 'dopis' && !j.h).forEach(j => this.adresat(j.key!));
    S.ukoly?.filter(u => u.mesto === S.city).forEach(sem);
    S.smenky?.filter(s => s.mesto === S.city).forEach(sem);
    this.srovnejUkoly();
  }
  /** V tomhle bytě někdo čeká na dopis. */
  adresat(k: string) {
    if (!this.c.own.includes(k)) (this.c.adr ||= {})[k] ??= 'adr-' + k;
  }
  /** Postaví město a dvůr ze zápisu. */
  private mesto(first = false) {
    const c = this.c;
    vratZRuky(c);
    // přespolní, kterým mezitím vypršel čas, tu na hráče nečekají
    const pryc = odtahli(c, S.kde?.m === c.id && S.kde.b !== undefined ? [S.kde.b, S.kde.s, ''].join('/') : '');
    if (pryc) this.vzkazy.push(pryc);
    this.city = postav(c, first || prvni(c));
    odnes(this.city, c.gone || {});
    ohne(this.city, ohneHori());
    horiDal(c, this.city);
    vratTelefon(this as any);
    this.adresy();
    oblecDomy(this);
    mestoMa.byty = this.city.blds.some(obytny);
    this.yv?.dispose();
    this.vozy?.dispose();
    this.vozy = null;
    // do dalšího města přijede s hráčem
    this.nosic?.dispose();
    this.nosic = undefined;
    this.cam = null;
    const neu = !c.yard;
    // staví se totéž město znovu: co je na cestě, se převezme ze starého dvora
    this.yard?.naloz();
    this.yard = new Yard(c, this.city);
    this.yard.ja = () => (this.floor || !this.me ? null : [this.me.x, this.me.z]);
    this.yard.vozy3d = () => this.vozy?.pod() || [];
    this.yard.hlas = (m, co) => hlasDvora(this as any, m, co);
    this.yard.hlasSig = s => hlasSignal(this as any, s);
    if (neu) this.starter();
    this.view = new CityView(this.e, this.city);
    this.yv = new YardView(this.e, this.yard, this.view.mask, this.city.biome.snow);
    this.yv.onLamps = () => this.outLamps();
    this.base0 = null;
    this.solids();
    this.vozySem();
    // co stálo naložené na korbě, když hra skončila, je zpátky na dvoře
    (this as any).vratKorbu?.();
    srovnejVenku(this);
    setTimeout(() => (this as any).dedictvi?.(), 1500);
    this.e.scene.add(this.ring, this.mark, this.prints);
    this.prints.count = 0;
  }
  vozy: Vozy | null = null;
  /** Auta a vraky stojí na ulici tam, kde opravdu jsou. */
  vozySem() {
    const c = this.c;
    if (!this.vozy) {
      const e = this.city.entries.find(e => e.b === c.base.b && e.sec === c.base.sec);
      this.vozy = new Vozy(this.city, this.view.pm, e ? e.out : null);
      this.vozy.dvur = (x, z) => this.yard.zabrano(x, z) || naTrase(this.city, x, z);
      this.vozy.lide = () => this.street.filter(u => u.st !== 'mrtvy');
      this.view.root.add(this.vozy.root);
    }
    const L = ((S.auta || []) as any[]).filter(a => a.kde === c.id && !a.trasa),
      uhnuli = uhnout(this, () =>
        this.vozy!.srovnej(
          L.map(a => ({
            id: a.id,
            t: a.t,
            st: a.st,
            up: upV(a),
            vrak: a.vrak,
            nak: Math.min(1, vezeCo(a) / (AUT[a.t].bedny || 1)),
            vag: a.vag,
            za: a.vrak && L.some(q => !q.vrak && q.id === a.vlek) ? a.vlek : undefined
          })),
          this.me && !this.floor ? [this.me.x, this.me.z] : [-9, -9],
          odstavene(c.id)
        )
      );
    if (uhnuli.includes(this.me)) this.look2();
  }
  /** Přišlo jiné roční období: město se postaví znovu, hráč zůstane, kde je. */
  prekresli() {
    const F = this.floor;
    if (!F) return;
    this.packSeen();
    this.view.dispose();
    this.mesto();
    this.unpack(this.c.seen);
    this.lit();
    // co venku nebylo vidět předtím, neukáže se ani teď: ve vlaku by přes krajinu zůstalo stát nádraží
    this.podzem(this.bezVen);
    if (naVlaku()) obdobiObrazu(this);
    this.view.cut(F.f < 0 ? null : F.b.id, F.y);
    for (const u of this.street) u.dispose();
    this.street = [];
    this.spawnStreet();
  }
  /** Místo se změnilo hráči před očima: postaví se znovu a on zůstane stát, kde byl. */
  obnovVen() {
    if (this.floor || !this.me) return;
    const { x, z, ry } = this.me;
    this.packSeen();
    druzinaPryc(this);
    this.view.dispose();
    this.mesto();
    this.unpack(this.c.seen);
    this.lit();
    for (const u of this.street) u.dispose();
    this.street = [];
    this.units = this.street;
    const L = this.city.lvl;
    let kam: P2 = [x, z];
    // kde teď něco stojí, tam se zůstat nedá
    for (let r = 0; r < 14 && !L.free(...kam); r++)
      for (let a = -r; a <= r && !L.free(...kam); a++)
        for (let b = -r; b <= r && !L.free(...kam); b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && L.free(x + a, z + b)) kam = [x + a, z + b];
    this.naUlici(kam, ry);
    this.spawnStreet();
    this.look2();
  }
  /** právě dojel z cesty: domů se přichází z ulice, ať je vidět, že se tam svítí */ prijel = false;
  /** Tam, kde se hra otevírá: doma, po návratu z cesty kus od domu, nebo u vjezdu do města, kde hráč zatím nebydlí. */
  domu() {
    const b = this.c.base,
      pred = this.prijel && predDomem(this);
    if (pred) {
      this.naUlici(pred.p, pred.ry);
      this.spawnStreet();
      this.look2();
      return;
    }
    if (naVlaku()) {
      this.spawnStreet();
      this.enterFloor(0, 0, 0, 'vchod');
      return;
    }
    if (maDomov(this.c)) {
      this.spawnStreet();
      this.enterFloor(b.b, b.sec, b.floor, 'domu');
      return;
    }
    const s = this.city.start!;
    this.naUlici(s, 0.8);
    this.spawnStreet();
    this.look2();
  }
  /** Postaví hráče ven na dané místo a přepne svět na ulici. */
  naUlici(p: P2, ry: number) {
    // v ponožkách se na sníh nechodí
    S.boots = true;
    druzinaPryc(this);
    this.goalAct = null;
    this.nezavrel();
    if (this.floor) {
      this.floor.dispose();
      this.units.forEach(u => u.dispose());
    }
    this.floor = null;
    // co dole zůstalo běžet, doběhne hned: ať je to v pozici, která se teď uloží
    opustPodz();
    this.lvl = this.city.lvl;
    this.units = this.street;
    this.podzem(false);
    this.view.cut(null);
    // co hráč mezitím opravil nebo kdo se nastěhoval, je vidět hned, jak vyjde ven
    const jine = oblecDomy(this);
    if (jine.length) {
      this.view.prestav(jine);
      this.lit();
    }
    this.e.snowRect.value.set(0, 0, -1, -1);
    WU.uRez.value.set(0, 0, -1, -1);
    WU.uJama.value.set(0, 0, -1, -1);
    const o =
      [
        p,
        ...[1, 2, 3].flatMap(
          d =>
            [
              [p[0] + d, p[1]],
              [p[0], p[1] + d],
              [p[0] - d, p[1]],
              [p[0], p[1] - d]
            ] as P2[]
        )
      ].find(q => this.lvl.free(...q) && !this.units.some(u => u.x === q[0] && u.z === q[1])) || p;
    this.me.at(o[0], o[1], 0);
    this.me.ry = this.me.tr = ry;
    druzinaSem(this);
    this.skryte = [];
    umim.kresliPasti(this);
    this.outLamps();
    this.e.snap(o[0], 0, o[1]);
    this.dress();
    this.look2();
    this.moodNow(0.4);
    this.music();
    this.ui.hud();
  }
  /** Kamera na chvíli patří scéně: rozsvícení města, hotová stavba. */ scena: {
    x: number;
    z: number;
    ppm: number;
    y?: number;
    /** natočení záběru */ uhel?: number;
    /** co v něm nesmí zůstat za domem; jinak hráč */ vidno?: [number, number];
  } | null = null;
  /** Záznam čtvrti, do které se přidává: záznam platí přesně, jméno města znamená čtvrť, kde hráč zrovna je. */
  private kamPridat(id: string): City | undefined {
    // z vlaku se staví ve městě, u kterého stojí, ne ve vagonu
    return !jeVlak(id) && jeCast(id)
      ? S.cities[id] || hlavniZ(id)
      : this.c && !jeVlak(this.c.id) && obecM(this.c.id) === obecM(id)
        ? this.c
        : hlavniZ(id);
  }
  /** Přidá do města věc, která tam zůstane. Když je hráč jinde, objeví se při příští návštěvě. */
  pridejVec(id: string, k: string): Prop | null {
    const c = this.kamPridat(id);
    if (!c || !(PROPS as any)[k]) return null;
    const n: Nove = [k, -1, -1, 0];
    (c.nove ||= []).push(n);
    if (c !== this.c) return null;
    const E = this.city,
      p = mistoPro(E, k, this.neTady(k));
    if (!p) return null;
    [n[1], n[2]] = p;
    return this.vystav(() => ({ p: E.props[pridej(E, k, p[0], p[1], 0, { on: true })], pryc: [] }));
  }
  /** Kam se nová věc nepostaví: na hráčův dvůr ani nikomu na hlavu. */
  private neTady(k: string) {
    const E = this.city,
      c = this.c,
      { w, d } = (PROPS as any)[k],
      he = maDomov(c) ? E.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out : null,
      lide = this.floor ? [] : [this.me, ...this.units.filter(u => u.st !== 'mrtvy')];
    return (x: number, z: number) =>
      (!!he && Math.hypot(x - he[0], z - he[1]) < 37) ||
      lide.some(u => Math.abs(x - u.x) < Math.max(w, d) / 2 + 3 && Math.abs(z - u.z) < Math.max(w, d) / 2 + 3);
  }
  /** Změní ulici před očima: co tu hráč nechal ve staré věci, leží vedle, a nová skříň začíná prázdným zápisem. */
  private vystav(f: () => { p: Prop; pryc: Prop[] } | null): Prop | null {
    const E = this.city;
    srovnejVenku(this);
    const skrini = new Set(E.lvl.boxes.map(b => b.id));
    let q: { p: Prop; pryc: Prop[] } | null = null;
    this.bezDvora(() => (q = f()));
    for (const b of E.lvl.boxes) if (!skrini.has(b.id)) delete this.c.boxes[b.id];
    srovnejVenku(this);
    if (!this.floor) this.bags();
    if (!q) return null;
    const { p, pryc } = q as { p: Prop; pryc: Prop[] };
    for (const x of [p, ...pryc]) this.view.rechunk(x);
    this.outLamps();
    return p;
  }
  /** Koho hráč pohřbil, ten má na hřbitově hrob se jménem. Z vlaku se kope v tom městě, kde vlak stojí. */
  pohrbi(jm: string): boolean {
    const c = jeVlak(S.city) ? S.cities[odVlaku(S.city)] : this.c;
    if (!c || this.city.vlastni) return false;
    const q: Nove = ['hrob', -1, -1, 0, jm];
    if (c !== this.c) return ((c.nove ||= []).push(q), true);
    const p = this.vystav(() => {
      const i = hrobDo(this.city, q, this.neTady('hrob'));
      return i < 0 ? null : { p: this.city.props[i], pryc: [] };
    });
    if (p) (c.nove ||= []).push(q);
    return !!p;
  }
  /** Velká stavba na své parcele: `etapa` = st0 až st3, dokud se staví. Stojí-li tu už její staveniště, vyroste přesně z něj. */
  stavbaVeMeste(id: string, k: string, etapa: string): { c: City; q: Nove; p: Prop | null } | null {
    const c = S.cities[id] || hlavniZ(id);
    if (!c || !(PROPS as any)[k]) return null;
    const L = (c.nove ||= []);
    let q = L.find(q => STAVI.test(q[4] || '') && (q[0] === k || q[0] === MENSI[k])) as Nove;
    if (!q) L.push((q = [k, -1, -1, 0]));
    q[4] = etapa;
    if (c !== this.c) return { c, q, p: null };
    const E = this.city,
      p = this.vystav(() => {
        const j = q[1] < 0 ? -1 : E.props.findIndex(p => p.k === q[0] && p.x === q[1] && p.z === q[2] && !p.off);
        if (j >= 0) dropProp(E, j);
        return stavbaNaMisto(E, q, this.neTady(k));
      });
    // z hotové věže se začne kouřit
    this.view.prestav([]);
    this.lit();
    return { c, q, p };
  }
  /** Svíčka na hrobě zůstane hořet, i až se sem hráč vrátí. */
  zapalSvicku(p: Prop) {
    const k = `${p.x}/${p.z}`;
    if (this.floor || !zapal(this.city, k)) return;
    (this.c.svicky ||= []).push(k);
    this.view.rechunk(p);
    this.outLamps();
  }
  /** Vyhaslé ohniště zase hoří a rozsvítí kus tmy kolem. */
  rozdelejOhen(p: Prop) {
    rozdelal(this.c, this.city, p);
    this.view.rechunk(p);
    this.outLamps();
  }
  /** Změní pevné věci města, aniž by se do nich zapsaly stroje na dvoře. */
  bezDvora(f: () => void) {
    const L = this.city.lvl;
    if (this.base0) {
      L.solid.set(this.base0[0]);
      L.low.set(this.base0[1]);
    }
    f();
    this.base0 = null;
    this.solids();
  }
  /** město kolem se nekreslí: hráč je pod zemí, ve věži nebo ve vlaku */ bezVen = false;
  /** Pod zemí není vidět město ani sníh. */
  podzem(on: boolean) {
    if (!on) this.lideNahore(false);
    this.bezVen = on;
    this.view.root.visible = this.yv.root.visible = !on;
  }
  /** Kdo zůstal na ulici, toho pod zemí vidět není, ať ho do scény přidal kdokoliv. */
  private lideNahore(pryc: boolean) {
    for (const o of this.e.scene.children) {
      const u = o.userData.u as Unit | undefined;
      if (!u || u === this.me || (pryc && this.druzi.includes(u))) continue;
      u.skryt = pryc;
      if (pryc) o.visible = false;
    }
  }
  get dole() {
    return !!this.floor && this.floor.f < 0;
  }
  /** Na první stroje a na vchod má být vidět: strom, který by je zakrýval, tady neroste. */
  private vyhled() {
    const { E, y } = this.yard,
      { b, sec } = this.c.base,
      e = E.entries.find(e => e.b === b && e.sec === sec),
      P: P2[] = [...y.m.flatMap(m => this.yard.cells(m)), ...y.b.map(b => [b.x, b.z] as P2), ...this.yard.dira(), ...(e ? [e.out] : [])];
    E.props.forEach((p, i) => {
      const h = PROPS[p.k].h;
      if (p.off || p.dar || !STROMY.has(p.k)) return;
      // kamera se dívá šikmo dolů: strom vysoký h zakryje i to, co je h dlaždic za ním
      const kryje = P.some(([x, z]) => {
        const t = (p.x - x + p.z - z) / 2;
        return t > 0 && t < h && Math.abs(p.x - x - (p.z - z)) < 3.4 - (t / h) * 1.8;
      });
      if (!kryje) return;
      (this.c.gone ||= {})[klicVeci(E, i)] = 1;
      dropProp(E, i);
    });
  }
  /** První stroje na dvoře (jen v prvním městě). */ starter() {
    if (!prvni(this.c)) return;
    this.yard.starter();
    zacatekKraje(this.c);
    this.vyhled();
    if (has(S.store, 'srot') + has(S.inv, 'srot') < 8) add(S.store, mk('srot', 8));
  }
  outLamps() {
    if (!this.floor)
      this.e.lamps = [
        ...this.city.lamps,
        ...lampyVchodu(this),
        ...this.yv.lamps,
        ...lampyVlaku(this.city),
        ...lampyLinky(this.city),
        ...lampyRetezu(),
        this.aura
      ];
  }
  /** Stroje překážejí v chůzi, zábrany jen cizím. */
  solids() {
    const L = this.city.lvl,
      Y = this.yard;
    if (!this.base0) this.base0 = [L.solid.slice(), L.low.slice()];
    Y.pevne = this.base0[0];
    L.solid.set(this.base0[0]);
    L.low.set(this.base0[1]);
    usadVlak(this.city);
    usadBus(this.city);
    const s = (L.soft = L.soft?.fill(0) || new Uint8Array(L.solid.length));
    for (const m of Y.y.m) {
      const d = Y.def(m.k);
      if (!d.solid || (ZABRANY.has(m.k) && m.hp <= 0)) continue;
      for (const [x, z] of Y.cells(m)) {
        const i = L.i(x, z);
        L.solid[i] = 1;
        L.low[i] = d.low ? 1 : 0;
        if (ZABRANY.has(m.k)) s[i] = 1;
      }
    }
    L.stroje = Y.skviry();
    // kde teď stojí stroj, odtud auto přeparkuje
    if (this.vozy?.usad()) this.vozySem();
    this.yver = Y.ver;
  }
  /** Věc zmizí z ulice. Strom se skácí a může po něm zůstat pařez. */
  dropProp(i: number, parez = false): (() => void) | undefined {
    const p = this.city.props[i];
    if (!p || p.off) return;
    // jak to tu vypadalo, ať jde úklid na dvoře vzít zpátky
    const E = this.city,
      { x: X, z: Z, w: W, h: H } = propBox(p),
      druh = p.k,
      klic = klicVeci(E, i),
      B = this.base0 || [E.lvl.solid, E.lvl.low],
      bunky: [number, number, number][] = [],
      lampy = E.lamps,
      skrine = E.lvl.boxes.filter(q => q.kind === p.k && q.x === X && q.z === Z);
    for (let b = Z; b < Z + H; b++)
      for (let a = X; a < X + W; a++) if (E.lvl.in(a, b)) bunky.push([E.lvl.i(a, b), B[0][E.lvl.i(a, b)], B[1][E.lvl.i(a, b)]]);
    if (STROMY.has(p.k)) this.view.skacej(p, this.me.px, this.me.pz, (x, z) => dopad(this, p.x, p.z, x, z));
    // co sem přišlo s hlasem nebo jako dárek, to příště stojí jinde nebo vůbec: pamatovat si číslo věci nemá smysl
    const ul = p.ul,
      okl = p.okl && this.c.okoli?.[p.okl];
    let znovu = () => {};
    if (p.dar) darPryc(p.dar);
    else if (p.sl) {
      // co patřilo k příběhu ve sněhu, to si pamatuje příběh
      const o = S.slz;
      S.slz = o?.filter(q => q.kl !== p.sl);
      znovu = () => void (S.slz = o);
    } else if (ul) {
      // z vlastního stromu zbude vlastní pařez: stojí tu dál, i když hráč hru zavře nebo ho zrovna drží v ruce
      const n: VecU | undefined = parez ? ['parez', ul[1], ul[2], ul[3], ul[4], 1, ul[6]] : undefined;
      this.c.ulice = this.c.ulice!.flatMap(q => (q !== ul ? [q] : n ? [n] : []));
      if (n) p.ul = n;
      else {
        const vybr = pamatujVybrane(this.c, druh, this.c.venku?.['u:' + ul[6]]),
          retez = bezRetezu(this.c, ul[6]);
        znovu = () => (vybr(), retez());
      }
    } else if (p.okl) (this.c.okoli ||= {})[p.okl] = 0;
    else if (!p.hl && !p.sta && !p.sez) (this.c.gone ||= {})[klicVeci(this.city, i)] = parez ? 2 : 1;
    if (this.base0) {
      const L = this.city.lvl;
      L.solid.set(this.base0[0]);
      L.low.set(this.base0[1]);
    }
    (parez ? pokacProp : dropProp)(this.city, i);
    this.base0 = null;
    this.solids();
    this.view.rechunk(p);
    this.outLamps();
    return () => {
      p.off = false;
      p.k = druh;
      if (this.c.gone) delete this.c.gone[klic];
      if (ul) {
        this.c.ulice = [...(this.c.ulice || []).filter(q => q !== p.ul), ul];
        p.ul = ul;
      }
      znovu();
      if (p.okl && okl) this.c.okoli![p.okl] = okl;
      this.bezDvora(() => {
        for (const [q, s, l] of bunky) {
          E.lvl.solid[q] = s;
          E.lvl.low[q] = l;
        }
      });
      E.lvl.boxes.push(...skrine.filter(q => !E.lvl.boxes.includes(q)));
      E.lamps = [...E.lamps, ...lampy.filter(l => !E.lamps.includes(l))];
      this.view.nepadej(p);
      this.view.rechunk(p);
      this.outLamps();
    };
  }
  /** Jsem na svém dvoře, kde něco běží? Tam plyne čas sám. */
  atYard() {
    return !this.floor && !!this.yard && this.yard.live() && (!!this.cam || this.yard.inZone(this.me.x, this.me.z));
  }
  /** Řekne dvoru, jak je venku: tma, vítr, mráz, led na řece a sníh. */
  okoliDvora() {
    const c = this.c,
      o = obdobi(),
      s = sezona(c.kraj || 'sever', o);
    this.yard.night = this.night() > 0.45;
    this.yard.env = {
      vitr: vitr(),
      T: temp(),
      led: !!this.city.led,
      snih: s.snih > 0.04,
      obd: o,
      spi: !s.rost,
      najezd: !!(this as any).rd,
      zavlaha: zavlaha(c.kraj)
    };
    zapisKr(this as any);
  }
  yspeed() {
    return tempoLidu(this) * tempoDvora(this.c);
  }
  /** Vzhled hráče podle výbavy. */
  look(b: Look): Look {
    const q = S.eq,
      w = weapon(),
      z = q[S.hold === 'zbran2' ? 'zbran' : 'zbran2'],
      h = q.hlava ? it(q.hlava).look : null,
      t = q.telo ? it(q.telo).look : null,
      // kapuce patří ke kabátu z fotky; bez kabátu je člověk ve svetru
      head = (h as any) || (b.head === 'kapuce' && t === S.tvar.odev ? 'kapuce' : 'nic'),
      body = (t as any) || 'svetr';
    return {
      ...b,
      hand: (w ? it(w).look : null) as any,
      head,
      body,
      col: { ...b.col, body: SATY[body], head: SATY[head] },
      face: q.oblicej ? ((it(q.oblicej).look || 'gp5') as any) : b.face,
      pack: q.zada ? naTelo(q.zada.i) : false,
      rukavice: !!q.ruce,
      vest: q.vesta ? naTelo(q.vesta.i) : false,
      stup: stupne(q),
      zb: stupZbrane(w),
      zal: z && it(z.i).look ? { h: it(z.i).look as any, zb: stupZbrane(z) } : undefined,
      lampa: q.svetlo ? { k: q.svetlo.i === 'petrolejka' ? 'petrolejka' : 'baterka', on: sviVRuce() } : undefined,
      legs: !S.boots && this.floor ? 'papuce' : q.nohy ? (it(q.nohy).look as any) : b.legs
    };
  }
  /** vozík, který jede za mechanikem */ private nosic?: Nosic;
  private tikNosic(dt: number) {
    if (!maNosic()) return;
    const me = this.me,
      ven = !this.floor && this.mode !== 'boj';
    if (!this.nosic) {
      if (!ven) return;
      this.nosic = new Nosic();
      this.nosic.zaHrace(me.px, me.pz, me.ry);
      this.e.scene.add(this.nosic.root);
    }
    // dovnitř nejezdí: čeká, kde hráč vešel. Pod zemí a na trati vidět není
    this.nosic.root.visible = !this.floor || this.view.root.visible;
    this.nosic.krok(dt, me.px, me.pz, me.ry, ven, this.night(), (x, z, a) => this.view.trail.stamp(x, z, a, 0.46, 0.17));
  }
  /** svítí lampa, kterou má na sobě: model se mění jen při přepnutí */ private lampaSviti = false;
  dress() {
    // kdo si sundal poslední světlo, ten zhasl
    if (S.torch && !maSvetlo()) S.torch = false;
    this.me?.a.setLook(this.look(postavicka(POV[S.cls].look, S.tvar)));
    // zdraví navíc odejde s tím, co ho dávalo. Až po celém převlékání: mezi dvěma kusy by se ztratilo i to, co druhý zase přidá
    queueMicrotask(() => {
      if (!(S?.hp > maxHp())) return;
      S.hp = maxHp();
      this.ui.hud();
    });
  }
  house(b: number, sec: number): House {
    const k = hk(b, sec);
    let h = this.c.houses[k];
    if (!h) {
      const r = rng(hash(this.c.seed + '/dum/' + k)),
        B = this.city.blds[b],
        n = clamp(1 + Math.floor(this.c.danger / 2) + (r.ch(0.4) ? 1 : 0), 1, 3);
      h = this.c.houses[k] = {
        klid: 100,
        rules: jeSidlo(this.c, B, sec)
          ? SEFOVE[this.c.kraj!].rad.filter(x => RULES[x]) // některé řády platí jen v boji
          : prvni(this.c) && b === this.c.base.b && sec === this.c.base.sec
            ? ['pozdrav']
            : !obytny(B)
              ? jeDum(B) && r.ch(0.45)
                ? [RAD_KRAJE[this.c.kraj || ''] || 'pozdrav']
                : B.styl
                  ? DOMY[B.kind].rad?.slice() || []
                  : []
              : this.radDomu(r.shuf(RAD_BYT), n + 1),
        left: 1,
        rung: {}
      };
    }
    // pravidlo navíc platí, dokud běží plán, který ho přinesl: i v domech, které hráč už zná
    if (vliv.pravidelNavic() > 0 !== (h.nav !== undefined)) this.srovnejRad(h, b, sec);
    return h;
  }
  /** Přidá do vchodu pravidlo od pětiletky, nebo ho s ní zase zruší. Prázdné `nav` = tady není co přidat. */
  private srovnejRad(h: House, b: number, sec: number) {
    if (!vliv.pravidelNavic()) {
      const nav = h.nav;
      delete h.nav;
      if (nav && !h.mine) h.rules = h.rules.filter(x => x !== nav);
      return;
    }
    h.nav = '';
    if (h.mine || !obytny(this.city.blds[b]) || jeSidlo(this.c, this.city.blds[b], sec)) return;
    if (prvni(this.c) && b === this.c.base.b && sec === this.c.base.sec) return;
    const nav = rng(hash(this.c.seed + '/nav/' + hk(b, sec)))
      .shuf(RAD_BYT)
      .find(x => !h.rules.includes(x));
    if (nav) ((h.nav = nav), (h.rules = [...h.rules, nav]));
  }
  /** Pětiletka začala nebo skončila: kdo už tu stojí, zesílí nebo zeslábne s ní. */
  srovnejHacky() {
    const v = vliv.soupeV();
    for (const u of new Set([...this.units, ...this.street])) {
      const k = v / u.sv;
      if (!u.foe || k === 1) continue;
      u.k *= k;
      u.hp *= k;
      u.max *= k;
      u.sv = v;
    }
  }
  /** Pravidla obytného vchodu: v novém městě má kraj to svoje skoro vždycky. */
  private radDomu(L: string[], n: number) {
    const m = this.c.gen === 2 ? RAD_KRAJE[this.c.kraj || ''] : '';
    return (m ? [m, ...L.filter(x => x !== m)] : L).slice(0, n);
  }
  /** Kdo bydlí v bytě. Stejný výsledek pro modrá okna zvenku i pro patro uvnitř. */
  occ(b: number, sec: number, f: number, n: number): Occ {
    const k = fk(b, sec, f, n);
    return !this.c.own.includes(k) && bydli(this as any, k) ? 'lide' : this.occZaklad(b, sec, f, n);
  }
  /** Kdo by v bytě byl, kdyby se nikdo nenastěhoval. */
  occZaklad(b: number, sec: number, f: number, n: number): Occ {
    const c = this.c,
      k = fk(b, sec, f, n);
    if (c.own.includes(k) || drziVyd(c, k)) return 'nic';
    const P = partaV(c, k);
    if (P) return kolikPadlo(c, P) >= P.n ? 'nic' : 'marod';
    // dlužník a adresát dopisu na hráče čekají doma
    if (dluznik.tady(k, c.id)) return 'lide';
    if (c.adr?.[k]) return odstehovany(this, k) ? 'nic' : 'lide';
    const B = this.city.blds[b],
      r = rng(hash(c.seed + '/kdo/' + k)),
      h = c.houses[hk(b, sec)];
    if (h?.mine) return 'nic';
    // u hlasu nebydlí nikdo cizí: kde se svítí, tam jsou lidé z toho místa, jinak nanejvýš krysy
    if (this.city.vlastni) return B.sv && !f && n === 1 && uHlasuZiji(c.id) ? 'lide' : r.ch(0.18) ? 'krysy' : 'nic';
    const flats = obytny(B),
      top = (B.top?.[sec] ?? B.floors) - 1;
    // do města, které svítí, se lidé vracejí
    const novi = sviti(c.id) && hash(c.seed + '/svit/' + k) % 100 < 35;
    if (B.styl && !flats) return n > 1 ? 'nic' : jeDum(B) ? vDomku(c, B, k, f) : oknoOcc(c, B, sec, f);
    if (f < 0) return 'nic';
    if (flats && f === top && n === 1) return c.dead[k + ':d'] ? 'nic' : 'domovnik';
    const near = b === c.base.b && sec === c.base.sec && f <= c.base.floor,
      d = neb(c) + f * 0.18 + (b === c.base.b ? 0 : 0.8);
    if (near) return f === c.base.floor ? 'nic' : r.w<Occ>({ nic: 62, najemnice: 22, krysy: 16 });
    if (!flats && f === top) return d > 2.2 && r.ch(0.5) ? 'marod' : 'lupici';
    if (!flats) return r.w<Occ>({ nic: 34, lupici: 22 + d * 3, marod: d * 7, krysy: 18, najemnik: 14, dva: 10 + d * 2, psi: 8 });
    const o = r.w<Occ>({
      nic: 40,
      najemnik: 17 + d,
      najemnice: 15 + d,
      dva: 4 + d * 2,
      lide: 9,
      lupici: 4 + d * 2.2,
      krysy: 7,
      psi: 3,
      marod: d * 1.4
    });
    return novi && (o === 'nic' || o === 'krysy' || o === 'psi') ? 'lide' : o;
  }
  /** Čím svítí okno: teplá = lidé, modrá = nájemníci u televize, nic = prázdno, nebo se tam někdo krčí potmě. */
  svetloBytu(b: number, s: number, f: number, n: number): number | undefined {
    const c = this.c,
      k = fk(b, s, f, n);
    if (c.own.includes(k)) return WARM;
    // v hale se svítí, když se v ní dělá
    if (c.haly && patraHaly(this as any, hk(b, s)).includes(f))
      // bez proudu se dělá rukama při lampách
      return c.haly[hk(b, s)].st !== 'jede' ? undefined : this.city.sviti || this.yard.halaSviti(hk(b, s)) ? WARM : 0xc8602c;
    if (this.city.vlastni) return this.city.blds[b].sv;
    if (bydli(this as any, k)) return svetloOkna(k, c.seed) ?? WARM;
    // v obsazené budově pracují tvoji lidé
    if (c.houses[hk(b, s)]?.mine && f >= 0 && !obytny(this.city.blds[b])) return WARM;
    if (svitiVyd(c, k)) return WARM;
    if (c.dead[k]) return;
    // kam chodí lidé, tam se topí a svítí, i když je ten, kdo to vede, zrovna venku
    if (mistoV(c, k)) return zamcenoNaNoc(c, k) ? 0x9c4a24 : 0xe08a3c;
    const o = this.occ(b, s, f, n),
      r = hash(k + c.seed) % 100;
    if (o === 'najemnik' || o === 'najemnice' || o === 'dva') return r < 70 ? BLUE : undefined;
    if (o === 'domovnik') return BLUE;
    // hlídka, ze které už nikdo nežije, nesvítí
    if (o === 'marod') return r < 60 && hlidky(this, b, s, f, n).length ? 0xc8602c : undefined;
    // kdo odešel, ten zhasl
    if (o === 'lide') return dluznik.tady(k) || !(c.adr?.[k] ? odstehovany(this, k) : c.met[k]) ? 0xe08a3c : undefined;
  }
  /** Co se na patře svítí a topí. */
  private svetlaPatra(b: number, sec: number, f: number) {
    const hala = f >= 0 && patraHaly(this as any, hk(b, sec)).includes(f) ? this.c.haly![hk(b, sec)] : undefined;
    return {
      hala: hala && { h: hala, proud: !!this.city.sviti || this.yard.halaSviti(hk(b, sec)) },
      bl: blahoM(this.c.id),
      prvni: (n: number) => this.c.id === zacatek() && this.c.own[0] === fk(b, sec, f, n),
      proud: !!this.city.sviti || !!this.c.houses[hk(b, sec)]?.el,
      karton: f === 0 ? kartonKasy(this.city, this.city.blds[b]) : '',
      // maják na střeše věže už hráč rozsvítil
      sviti: this.city.blds[b].vez != null && !!S.mos?.maj?.[this.city.blds[b].vez!],
      sklizen: prepravka(),
      plan: this.city.blds[b].name === 'ГОРСОВЕТ' ? planUlic(this.city, this.c.houses) : '',
      pz: this.c.pz,
      svetla: svetlaPlanu(this as any),
      topi: hori(this) && !!this.c.stations.kamna,
      snih: snihNaOknech(this.c.kraj),
      prazdne: (id: string) => !!this.c.boxes[id] && !this.c.boxes[id].length,
      bezProudu: this.bezProudu(b, sec),
      agregat: this.c.benz !== 0,
      zima: temp() < 14,
      ohenV: this.c.stations.kamna ? stojiV(this.c, 'kamna', b, sec, f) : undefined,
      novy: this.c.pristav?.some(p => p.b === b && obytne(p)) ? (n: number) => !bydli(this as any, fk(b, sec, f, n)) : undefined,
      zije: !!verejnaStavba(this.c, b),
      vyjevy: f < 0 ? undefined : vyjevyMesta(this, b, sec, f),
      svicka: svickaVydani(this.c, b, sec, f),
      tv: this.c.houses[hk(b, sec)]?.tv === f + 1,
      vytah: this.vytahTu(b, sec),
      poVlaku: f === 0 ? poVlaku(this.c, hk(b, sec)) : undefined,
      svetlo: (n: number) => this.svetloBytu(b, sec, f, n),
      palandy: (n: number) => palandyV(this as any).get(fk(b, sec, f, n)) || [],
      ted: S.t,
      stupen: (n: number, p: Put) => stupenKusu(this.c, fk(b, sec, f, n), p),
      bydli: (n: number) => bydli(this as any, fk(b, sec, f, n)),
      misto: (n: number) => mistoV(this.c, fk(b, sec, f, n))
    };
  }
  /** Jede v tomhle vchodě výtah? undefined = žádný tu není. Věže v Moskvě mají svůj. */
  vytahTu(b: number, sec: number): boolean | undefined {
    const B = this.city.blds[b],
      h = this.c.houses[hk(b, sec)];
    if (B.vez != null || !maVytah(B) || (B.top?.[sec] ?? B.floors) < 3) return undefined;
    return !!h?.vytah && !((h.tma || 0) > S.t) && this.tece(b, sec);
  }
  /** Doma, kde ještě nikdo neopravil pojistky, svítí jen svíčka a kamna. Generátor bez benzínu nesvítí. Jinde než doma se to neví. */
  private bezProudu(b: number, s: number): boolean | undefined {
    const c = this.c;
    return c.id === domov() ? !this.city.sviti && proud(c) <= 1 && !c.houses[hk(b, s)]?.el : undefined;
  }
  /** Podle čeho se na patře svítí: když se to změní, zatímco tu hráč stojí, patro se přestaví. */
  private proudKlic = (F = this.floor) =>
    F
      ? [
          F.b.id,
          F.sec,
          F.f,
          !!this.city.sviti,
          !!this.c.houses[hk(F.b.id, F.sec)]?.el,
          !!this.c.houses[hk(F.b.id, F.sec)]?.tv,
          !!F.o.vytah === !!this.vytahTu(F.b.id, F.sec),
          !!F.o.hala && (!!this.city.sviti || this.yard.halaSviti(hk(F.b.id, F.sec))),
          this.bezProudu(F.b.id, F.sec),
          this.c.benz !== 0,
          (F.o.sklizen || '') === prepravka()
        ].join()
      : '';
  private postaveno = '';
  private halyKlic = '';
  private halyT = 0;
  /** Hala se rozjela, zastavila nebo přišla o proud: její okna to zvenku ukážou samy. */
  srovnejHaly() {
    const H = this.c.haly;
    if (!H || performance.now() - this.halyT < 4000) return;
    const k = [this.c.id, ...Object.keys(H).map(q => (H[q].st === 'jede' ? (this.yard.halaSviti(q) ? 2 : 1) : 0))].join();
    if (k === this.halyKlic) return;
    const poprve = !this.halyKlic.startsWith(this.c.id + ',');
    this.halyKlic = k;
    this.halyT = performance.now();
    if (!poprve) this.lit();
  }
  private bylaTma = false;
  /** Proud se vrátil nebo došel sám od sebe: světla na patře to poznají hned, ne až po návratu. */
  srovnejPatro() {
    if (!this.floor) return;
    if (this.postaveno && this.postaveno !== this.proudKlic()) this.rebuild();
    if (this.bylaTma !== umim.vTme(this)) this.tmaVeVchode();
  }
  /** Jde do vchodu proud? Buď svítí město, nebo jsi tu pánem, nebo tu odkudsi teče do televize. */
  tece(b: number, s: number): boolean {
    const h = this.c.houses[hk(b, s)],
      B = this.city.blds[b];
    // v obytném domě musí hráč napřed opravit pojistky, i když mu patří
    if (this.city.sviti || h?.el || (h?.mine && !obytny(B))) return true;
    for (let f = 0; f < (B.top?.[s] ?? B.floors); f++)
      for (const n of [1, 2]) if (!this.c.own.includes(fk(b, s, f, n)) && [WARM, BLUE].includes(this.svetloBytu(b, s, f, n)!)) return true;
    return false;
  }
  /** V budově bez bytů a bez proudu svítí jen ten, kdo tu je: lampu má u sebe. */
  private svitiSi(F: Floor) {
    if (F.f < 0 || this.city.sviti || F.rooms.some(R => R.flat)) return;
    const w = this.svetloBytu(F.b.id, F.sec, F.f, 1) ?? this.svetloBytu(F.b.id, F.sec, F.f, 2);
    if (w === undefined || w === BLUE) return;
    for (const u of this.units)
      if (u.st !== 'mrtvy' && u.side !== 'druh' && u.a.look.kind === 'clovek') {
        const R = F.room(u.x, u.z);
        if (R) return F.rozsvitPokoj(R, w === WARM ? undefined : 0xff9a4a);
      }
  }
  /** V kamnech mezitím zhaslo, nebo naopak chytlo: pokoj to má ukázat. */
  private kamnaJinak() {
    const F = this.floor;
    return !!F && F.f >= 0 && F.o.topi !== hori(this) && F.puts.some(p => OHNE.has(p.k) && F.o.own?.has(F.rooms[p.room].flat));
  }
  /** Rozsvícená okna. */
  lit() {
    if (zacTu() && zacTma(this)) return this.view.setLit(new Map());
    const L = new Map<string, number>(),
      tma = krokU() === 'tma';
    for (const b of this.city.blds)
      for (let s = 0; s < b.tpl.length; s++)
        for (let f = 0; f < (b.top?.[s] ?? b.floors); f++)
          for (const n of [1, 2]) {
            const w = this.svetloBytu(b.id, s, f, n);
            if (w !== undefined && !(tma && this.c.own.includes(fk(b.id, s, f, n)))) L.set(fk(b.id, s, f, n), w);
          }
    this.view.druhe = pokojePaland(this as any);
    this.view.setLit(L, this.upravSvetla(L));
    this.proudDomu();
    this.kouri(true);
    srovnejSousedy(this as any);
  }
  /** Při nájezdu svítí domov jinak, viz dvůr. */
  protected upravSvetla(L: Map<string, number>): Set<string> | null {
    void L;
    return null;
  }
  private kourT = -1;
  /** Z komína se kouří tam, kde opravdu někdo topí. V teple se jen ráno a večer vaří. */
  private kouri(hned = false) {
    const cas = Math.floor(S.t / 10);
    if (!hned && cas === this.kourT) return;
    this.kourT = cas;
    const c = this.c,
      zima = jeTreba(this),
      hod = (S.t / 60) % 24,
      vari = (hod > 5 && hod < 9) || (hod > 16 && hod < 21),
      kde = new Map<string, [number, number, number]>();
    for (const [k, w] of this.view.lit) {
      const [b, s] = k.split('/').map(Number);
      if (w !== BLUE && !c.own.includes(k) && (zima || (vari && hash(b * 7 + s + c.seed) % 3 === 0)))
        kde.set(hk(b, s), [b, s, obytny(this.city.blds[b]) ? 2 : 1]);
    }
    for (const b of this.city.blds)
      if (!obytny(b)) b.tpl.forEach((_, s) => (this.city.sviti || c.houses[hk(b.id, s)]?.mine) && kde.set(hk(b.id, s), [b.id, s, 2]));
    if (c.base && hori(this)) kde.set(hk(c.base.b, c.base.sec), [c.base.b, c.base.sec, 2]);
    this.view.kour.topi(kde.values(), hned);
  }
  /** Bez proudu svítí jen dům, ve kterém hráč bydlí. `navic`: kam už došla vlna při rozsvícení města. */
  proudDomu(navic?: Set<number>) {
    const moje = new Set([
      ...this.city.blds.filter(b => b.stav?.k.some(Boolean)).map(b => b.id),
      ...[...this.c.own, ...Object.keys(this.c.houses).filter(k => this.c.houses[k].el)].map(k => +k.split('/')[0])
    ]);
    this.view.proud(id => moje.has(id) || (navic ? navic.has(id) : !!this.city.sviti || !!this.city.blds[id].sv));
  }
  /** Jde v domě proud? Podle stejného pravidla svítí okna. */
  maProud(b: number) {
    const B = this.city.blds[b],
      sem = (k: string) => +k.split('/')[0] === b;
    return !!(
      this.city.sviti ||
      B.sv ||
      B.stav?.k.some(Boolean) ||
      this.c.own.some(sem) ||
      Object.keys(this.c.houses).some(k => sem(k) && this.c.houses[k].el)
    );
  }
  windows() {
    return oken(this.c);
  }
  /** Která směna je zrovna na ulici. */ private ulSm = '';
  /** Lidé a tvorové venku. `prubezne`: hráč se dívá, tak nikdo nezmizí ani se neobjeví před očima. */
  spawnStreet(prubezne = false) {
    rozpustSchovane(this);
    const parta = this.floor ? [] : this.druzi,
      venku = prubezne && !this.floor && !!this.me,
      zustane = venku ? this.street.filter(u => !parta.includes(u) && (u.vis || !!u.raid || u.dist(this.me) < 24)) : [];
    for (const u of this.street) if (!parta.includes(u) && !zustane.includes(u)) u.dispose();
    this.street = [...parta, ...zustane];
    if (naVlaku()) return;
    if (zacTu()) {
      zacUlice(this);
      if (!this.floor) this.units = this.street;
      return;
    }
    this.ulSm = smena(this).k;
    rozestav(this, venku ? (x, z) => Math.hypot(x - this.me.x, z - this.me.z) < 27 : undefined);
    usad(this as any);
    usadVystavu(this as any);
    usadVenku(this, this.street);
    usadUCaje(this, this.street);
    usadKasyma(this);
    partaNaDvore(this, this.street);
    this.poSvetlici();
    this.jednou();
    if (!this.floor) this.units = this.street;
    zivyDvur(this);
  }
  /** Kdo je zrovna u hráče uvnitř, ten nestojí zároveň venku. */
  jednou() {
    if (!this.floor || this.units === this.street) return;
    const tu = new Set(this.units.flatMap(u => (u.st !== 'mrtvy' && u.npc?.c ? [u.npc.c.id] : [])));
    for (const u of this.street.filter(u => u.npc?.c && tu.has(u.npc.c.id))) {
      u.dispose();
      this.street.splice(this.street.indexOf(u), 1);
    }
  }
  /** Koho přivolala světlice, ten počká stejně dlouho jako ostatní na ulici: do soumraku nebo do svítání. */
  private poSvetlici() {
    const c = this.c,
      // starší hra si pamatovala jen posledního
      L = ([] as Prisel[]).concat(c.svet || []).filter(q => q.k === this.ulSm && !c.met[q.id] && !c.dead[q.id]);
    if (!L.length) return void delete c.svet;
    c.svet = L;
    for (const q of L) {
      if (this.street.some(u => u.id === q.id)) continue;
      const znamy = q.c && S.lide[q.c];
      if (znamy && (znamy.mrtvy || this.street.some(u => u.npc?.c === znamy))) continue;
      this.npc(znamy ? zClovek(q.id, znamy, q.s, q.o) : makeNpc(q.id, q.s, q.o, c.kraj), q.p, this.street, 0);
    }
  }
  /** kdo se před rvačkou schoval do vchodu */ schovani: Schovany[] = [];
  /** Se soumrakem a s úsvitem se ulice vymění. */
  smenaUlice() {
    if (this.mode === 'boj' || this.mode === 'konec' || (this as any).rd || !this.me || smena(this).k === this.ulSm) return;
    this.spawnStreet(true);
  }
  npc(n: any, p: P2, L: Unit[], y: number) {
    const u = new Unit(
      n.id,
      (this.floor && L !== this.street ? podoba : podobaVenku)(n.por || 'maskovany', hash(n.id), this.c?.kraj),
      p[0],
      p[1],
      y,
      'npc'
    );
    u.npc = n;
    u.ry = u.tr = R.f(-1, 1.6);
    this.e.scene.add(u.a.root);
    L.push(u);
    return u;
  }
  /** síla těch, kdo právě přicházejí odjinud (nájezd): místo síly města */ napor?: number;
  /** kdo z nich je určitě vůdce */ velitel?: string;
  /** m = kolik jich přišlo pohromadě: v tlupě je každý o něco slabší, první dny taky. */
  foe(id: string, uid: string, p: P2, L: Unit[], y: number, st: Unit['st'] = 'bloudi', m = 1) {
    const f = FOES[id],
      // kdo se objeví venku, ten nemá sílu patra, na kterém hráč zrovna čeká
      F = L === this.street ? null : this.floor,
      D = this.napor ?? neb(this.c),
      e = ELITE[id],
      // tlupa má jednoho vůdce, velká na každých šest lidí jednoho
      [sk, ix] = /^(.*):(\d+)$/.exec(uid)?.slice(1) || [uid, '0'],
      vudce = (q: string) => hash(q + 'e' + this.c.seed) % 100 < 6 + D * 3 + Math.min(8, dayN() * 0.5),
      // první dva dny jsou na rozkoukání: vůdci chodí až od třetího
      pred = e && (uid === this.velitel || (dayN() > 2 && vudce(uid))) ? [...Array(+ix).keys()].filter(i => vudce(sk + ':' + i)).length : 99,
      el = e && pred < 1 + Math.floor(+ix / 6) ? e[(hash(uid) + pred) % e.length] : null,
      // jak silný je, to určuje místo, ne den ani hráč: kdo zesílí, ten to doma pozná
      k =
        (silaD(D) + (F && !(F.b.stanic != null && F.f < 0) ? Math.abs(F.f) * (F.f < 0 ? 0.07 : 0.035) : 0)) *
        [1, 1, 0.82, 0.68, 0.6][Math.min(4, m)] *
        Math.min(1, 0.82 + dayN() * 0.03) *
        [0.76, 1, 1.45][S.dif ?? 1] *
        vliv.soupeV(),
      // v horších místech bijí tvrději: víc rány než zdraví, ať se boj nevleče
      tvrde = tvrdost(D),
      u = new Unit(
        uid,
        vystrojSoupere(
          el ? { ...f.look[hash(uid) % f.look.length], tall: (f.look[0].tall || 1) * 1.1 } : f.look[hash(uid) % f.look.length],
          hash(sk + 'saty'),
          D,
          !!el,
          this.c.kraj
        ),
        p[0],
        p[1],
        y,
        'zly'
      );
    u.foe = f;
    u.D = D;
    u.k = k * (1 + 0.42 * tvrde) * (el ? el[2] : 1);
    u.sv = vliv.soupeV();
    u.elite = el ? 1 + el[3] : 0;
    u.name = el ? jmenoElity(el[0], hash(uid + this.c.seed), /^(vojak|maroder)$/.test(id) && !/Mitěk/.test(el[0])) : f.cs;
    u.hp = u.max = Math.round(
      f.hp *
        k *
        (1 + 0.12 * tvrde) *
        (el ? el[1] : 1) *
        // kdo v domě bydlí, ten je pořád stejně silný, ať hráč sejde ze schodů kolikrát chce
        (F ? 0.88 + (hash(uid + this.c.seed + 'zivoty') % 1000) / 4167 : R.f(0.88, 1.12))
    );
    u.spd = f.spd;
    u.st = st;
    // koho hráč uspal, ten spí i potom, co se patro postavilo znovu
    if ((this.c?.spi?.[uid] || 0) > S.t) u.spi = this.c.spi![uid];
    if (this.zdravil(u)) u.greet = 2;
    if (hrozil(this, u)) u.angry = true;
    if (id === 'omrzlik') u.angry = true;
    // slabší jdou z cesty tomu, kdo je dost velký strašák nebo koho tu znají
    if (!/^(sef|spr)_/.test(id)) {
      const c = this.c,
        clovek = u.a.look.kind === 'clovek',
        odjinud = !!this.napor;
      u.uhyba = () => {
        const moje = maxHp();
        if (um('tezStrach')) return u.max < moje * 0.75 || (clovek && znajiTe(c, uid, u.max, moje));
        return clovek && !odjinud && (uhneDojmu(u.max, moje) || znajiTe(c, uid, u.max, moje));
      };
    }
    u.mily = () => vliv.pratelsky((f as any).fr, DRUH[id] || (id === 'lupic' ? 'lupic' : undefined), hash(uid + 'pratele'));
    u.t = R.f(0, 4);
    u.ry = u.tr = R.f(-3, 3);
    if (st === 'sedi') u.play('sit');
    if (f.vel) u.a.root.scale.setScalar(f.vel);
    // silný soupeř má vlastní domovní řád; pořád stejný
    if (id === 'domovnik' || RAD_KDO[id]) {
      const K = RAD_KDO[id] || Object.keys(RADY);
      u.rad = K[hash(uid + this.c.seed + 'rad') % K.length];
      u.zn = S.a.roz >= 6 || !!this.c.met['rad:' + uid];
    }
    this.e.scene.add(u.a.root);
    L.push(u);
    return u;
  }
  /** Kdo se tu skrývá pod obecným jménem: v každém kraji někdo jiný. */
  koho(druh: 'lupic' | 'maroder' | 'pes' | 'vlk' | 'vojak', klic: string, D = neb(this.c)): string {
    const L = (KRAJANE[this.c.kraj || ''] || []).filter(([f, , od]) => od <= D && DRUH[f] === druh),
      r = rng(hash(klic + this.c.seed + 'kdo'));
    if (druh === 'lupic' && this.c.gen !== 2 && !L.length) return r.ch(0.3) ? 'gopnik' : 'lupic';
    const W: Record<string, number> = { [druh]: 7 };
    if (druh === 'lupic') W.gopnik = 4;
    if (druh === 'maroder' && D >= 2.5) Object.assign(W, { metac: 1.6, rvac: 1.8, ...(D >= 4.5 ? { velitel: 0.7, chemik: 1, snajpr: 0.8 } : {}) });
    if (druh === 'vojak' && D >= 3.5) Object.assign(W, { strazny: 3, kulometcik: D >= 5.5 ? 1 : 0 });
    for (const [f, w] of L) W[f] = w * 1.5;
    return r.w(W);
  }
  /** Který z nájemníků to je: v lepších domech jsou všichni stejní, v horších má každý svoje. */
  sousedKdo(id: string, klic: string, D = neb(this.c)): string {
    if (id !== 'najemnik' && id !== 'najemnice') return id;
    const W: Record<string, number> = { [id]: 7 };
    for (const [f, w, od, za] of POVAHY) if (D >= od && za.includes(id)) W[f] = w * (1 + Math.min(4, D - od) * 0.45);
    return rng(hash(klic + this.c.seed + 'povaha')).w(W);
  }
  // ——— přechody ———
  async dim(to: number, ms = 160) {
    const F = this.e.fade;
    if (SPD.sim) return;
    if (to < 0.5 && F.value > 0.99) await this.e.zahrej();
    this.ui.tma(to > 0.5);
    return new Promise<void>(r => {
      const a = F.value,
        t0 = performance.now(),
        s = () => {
          const k = Math.min(1, ((performance.now() - t0) * SPD.k) / ms);
          F.value = lerp(a, to, k);
          k < 1 ? requestAnimationFrame(s) : r();
        };
      s();
    });
  }
  async fade(f: () => void | Promise<void>, ms = 160) {
    await this.dim(1, ms);
    try {
      await f();
    } catch (e) {
      // když se za dveřmi něco nepovede, hráč nesmí zůstat ve tmě bez ovládání
      this.lock = false;
      console.error('CHYBA při přechodu', e);
    }
    await wait(40);
    void this.dim(0, ms);
  }
  /** Poslal hráče někdo do tohohle bytu? Takový nebude zazděný. */
  private cekaji(k: string) {
    return (
      this.c.tips.some(t => t.key === k) ||
      !!dluznik.tady(k) ||
      !!this.c.dobB?.includes(k) ||
      !!this.c.board?.some(j => j.on && j.key === k) ||
      !!S.ukoly?.some(u => u.key === k && u.mesto === S.city) ||
      // od domovníka se vchod přebírá: za zdí by ho nikdo nenašel
      this.occ(...(k.split('/').map(Number) as [number, number, number, number])) === 'domovnik'
    );
  }
  enterFloor(b: number, sec: number, f: number, via: Kudy, na?: { x: number; z: number; r: number }) {
    const c = this.c;
    druzinaPryc(this);
    // co měl hráč rozdělané na minulém patře, tady už neplatí
    this.goalAct = null;
    this.nezavrel();
    this.floor?.dispose();
    if (this.floor) this.units.forEach(u => u.dispose());
    // hra se zavřela s nábytkem v ruce: stojí zase tam, kde stál
    if (c.vruce) vratNaMisto(c, c.vruce);
    srovnejVybavu(c);
    const own = new Set<number>(),
      fixed: any = {};
    for (const n of [1, 2]) {
      const k = fk(b, sec, f, n);
      if (c.own.includes(k)) {
        own.add(n);
        if (c.puts[k]) fixed[n] = c.puts[k];
      } else if (this.cekaji(k)) (c.gone ||= {})['byt|' + k] ||= 1;
      // kdo se nastěhoval za zeď, ten si ji napřed rozebral
      else if (bydli(this as any, k)) (c.gone ||= {})['byt|' + k] ||= S.t;
    }
    let F = (this.floor = new Floor(this.city.blds[b], sec, f, c.seed, { own, fixed, gone: c.gone, kraj: c.kraj, ...this.svetlaPatra(b, sec, f) }));
    zapisVyjev(c, F);
    this.lvl = F.lvl;
    this.e.scene.add(F.root);
    if ((f < 0 || naVlaku()) && !this.bezVen) this.lideNahore(true);
    this.podzem(f < 0 || naVlaku());
    if (naVlaku()) postavObraz(this);
    this.view.cut(f < 0 ? null : b, F.y);
    const B = this.city.blds[b];
    this.e.snowRect.value.set(B.x, B.z, B.x + (B.dir ? B.D : B.L), B.z + (B.dir ? B.L : B.D));
    this.e.snowY.value = F.y;
    WU.uRez.value.set(...(f < 0 ? ([0, 0, -1, -1] as [number, number, number, number]) : F.pudorys()));
    WU.uRezY.value = F.y;
    WU.uJama.value.set(...F.jama);
    this.units = [];
    const h = this.house(b, sec);
    // byt se zařídí, když do něj hráč vejde poprvé, ať se v něm hra otevřela, nebo k němu přišel po schodech (jiné začátky)
    const D = c.base,
      kD = fk(D.b, D.sec, D.floor, D.flat);
    if ((via === 'domu' && !Object.keys(fixed).length) || (b === D.b && sec === D.sec && f === D.floor && c.own.includes(kD) && !c.puts[kD])) {
      this.baseInit(F, fk(b, sec, f, D.flat), D.flat);
      F = this.floor!;
    }
    for (const d of F.lvl.doors) {
      const s = c.doors[d.id];
      if (s == null) continue;
      // co už někdo jednou otevřel, to se samo nezamkne
      d.lock = 0;
      F.setDoor(d, s === 1);
    }
    // kde se na noc zamyká, tam je v noci zavřeno; kdo zaklepe, tomu otevřou
    for (const d of F.lvl.doors)
      if (d.kind === 'byt' && zamcenoNaNoc(c, fk(b, sec, f, d.flat))) {
        F.setDoor(d, false);
        d.lock = 1;
      }
    this.bags();
    if ([1, 2].some(n => c.puts[fk(b, sec, f, n)])) {
      const L = bezZasuvek(c, F.lvl.id, F.lvl.boxes);
      for (const s of L) add(S.store, s);
      if (L.length) this.ui.toast('Co leželo ve starých zásuvkách, je ve skladu', 'crate', 1);
    }
    verejneByty(this, F);
    zbylePoSkrinich(this, F);
    this.people(F, b, sec, f);
    rekniPrimluvu(this as any, b, sec);
    usadDoma(this, F);
    this.svitiSi(F);
    let p: P2 = F.lvl.kind ? [F.lvl.ox, F.lvl.oz] : [0, 0];
    if (via === 'domu') {
      const L0 = F.rooms.filter(r => r.flat === c.base.flat).sort((x, y) => y.cells.length - x.cells.length),
        // v domku ani ubytovně obývák být nemusí: tak největší místnost bytu, ne chodba
        R0 = L0.find(r => r.type === 'obyvak') || L0[0] || F.rooms[0];
      p = R0.cells
        .filter(q => F.lvl.free(...q))
        .sort(
          (x, y) =>
            Math.hypot(x[0] - (R0.x0 + R0.x1) / 2, x[1] - (R0.z0 + R0.z1) / 2) - Math.hypot(y[0] - (R0.x0 + R0.x1) / 2, y[1] - (R0.z0 + R0.z1) / 2)
        )[0];
    } else if (via === 'zpet' && na) {
      const blizko = (q: P2) => Math.hypot(q[0] - na.x, q[1] - na.z),
        R0 = F.lvl.in(na.x, na.z) ? F.room(na.x, na.z) : undefined;
      p =
        (R0 || F.rooms[0]).cells
          .filter(q => F.lvl.free(...q) && !this.units.some(u => u.x === q[0] && u.z === q[1]))
          .sort((x, y) => blizko(x) - blizko(y))[0] ||
        F.up?.at ||
        F.down?.at ||
        F.exit?.[1] ||
        p;
    } else if (via === 'sachta') p = mistoU(F, 'z' + na!.x) || F.up!.at;
    else if (via === 'vytah') p = uVytahu(F) || (F.down || F.up)!.at;
    else if (via === 'vchod') p = F.exit![1];
    else if (via === 'nahoru') p = F.down!.at;
    else p = F.up!.at;
    const u = via === 'domu' ? uSvicky(this) : null;
    if (u) p = u.p;
    this.me.at(p[0], p[1], F.y);
    this.me.ry = this.me.tr = na?.r ?? u?.r ?? 0.8;
    druzinaSem(this);
    umim.nastrazene(this);
    umim.kresliPasti(this);
    this.bylaTma = umim.vTme(this);
    this.postaveno = this.proudKlic();
    this.e.lamps = this.bylaTma ? [this.aura] : [...F.lamps, this.aura];
    this.e.snap(p[0] + 0.5, F.y + 0.6, p[1] + 0.5);
    if (own.size && !naVlaku()) {
      const pal = dorovnejPalandy(this as any),
        drive = dovezl(),
        kraje = prinesl(),
        mapa = dorovnejMapu(this.c),
        nove = dorovnejTrofeje(this.c),
        kdo = uvodTicho() ? '' : zabydli(this as any);
      if (pal || kdo || mapa === 2) this.rebuild();
      const zprava =
        mapa === 1
          ? 'V komoře čeká světelná mapa. Pověsíš ji klávesou Z'
          : mapa === 2 && kraje.length
            ? `Na mapě se rozsvítil${kraje.length > 1 ? 'o' : ' kraj'}: ${kraje
                .slice(0, 2)
                .map(k => KRAJ[k].cs)
                .join(', ')}${kraje.length > 2 ? ` a ${kraje.length - 2} další` : ''}`
            : kdo
              ? `${kdo} má u tebe svůj kout`
              : nove.length > 1
                ? `V komoře čeká ${nove.length} ${nove.length < 5 ? 'trofeje' : 'trofejí'}. Pověsíš je klávesou Z`
                : nove.length
                  ? `${nove[0]} čeká v komoře. Pověsíš klávesou Z`
                  : '';
      if (zprava) setTimeout(() => this.isHome() && this.ui.toast(zprava, kdo ? 'gauc' : 'trophy', 1), 1400);
      // první věc z cizího kraje se roznese: překupník doma přitvrdí
      const zve = ozveSe();
      if (zve || (kraje.length && !drive && !sviti() && this.c.danger < 4)) {
        zapis('spy', zve ? 'Chlap s dlouhou bednou čeká na tržišti, pod pultem' : 'Pod pultem doma teď mívají lepší zbraně');
        const t = zve
          ? 'U nádraží se po tobě ptal chlap s dlouhou bednou. Najdeš ho na tržišti, pod pultem'
          : 'Rozkřiklo se to. Pod pultem teď doma mívají lepší zbraně';
        setTimeout(() => this.isHome() && this.ui.toast(t, 'spy', 1), zprava ? 5600 : 1600);
      }
    }
    vstupVez(this as any, this.floor);
    vstupMetro(this as any, this.floor);
    vstupPodz(this as any, this.floor);
    this.dress();
    this.look2();
    // do podzemí se vchází rovnou do tmy, ne přes šedou mlhu z ulice
    this.moodNow(0.4);
    if (teploPodz() != null) this.e.naladaHned();
    this.music();
    sefCeka(this as any);
    if (
      this.vKostele() &&
      prizen('verici') >= 1 &&
      (S.hp < maxHp() * 0.95 || S.uc.some(u => ['krvaci', 'zlom', 'nachlaz', 'otrava'].includes(u.id)))
    ) {
      if (dnes('kostel')) this.ui.toast('Dnes už tě tu ošetřili. Přijď zítra', 'svicka');
      else {
        pouzij('kostel');
        S.hp = maxHp();
        for (const u of ['krvaci', 'zlom', 'nachlaz', 'otrava']) zrusUc(u);
        audio.sfx('heal');
        this.ui.toast('Ošetřili tě. Nic za to nechtějí', 'svicka', 2);
      }
    }
    if (via === 'vchod' && maSvetlo() && nabiti() > 3 && !S.torch && (h.mine || !h.rules.includes('zhasni'))) {
      rozsvit(true);
      audio.sfx('light_on', { vol: 0.4 });
    }
    // první večer žádná okna s výkladem: řád visí nahoře v rohu, vysvětlí se, až se rozkouká
    if (!h.known && via === 'vchod' && !uvodTicho(this)) {
      h.known = true;
      if (h.rules.length) this.ui.rules(h, B.no);
    }
    if (via !== 'domu' && via !== 'zpet') this.vratny(F);
    this.ui.hud();
    F.view(this.visRooms, this.curRoom, 9);
    // venku mezitím přišlo jiné roční období
    if (via === 'vchod' && jineObdobi(this.city)) this.prekresli();
  }
  /** „Jen s propustkou“: na každém novém patře chtějí vidět papír. */
  private vratny(F: Floor) {
    const k = ['prop', F.b.id, F.sec, F.f, dayN()].join('/');
    if (!this.rule('papir') || this.c.met[k]) return;
    this.c.met[k] = 1;
    if (has(S.inv, 'propustka') || has(S.inv, 'razitko')) this.ui.toast('Propustka platí', 'razitko', 1);
    // rozhodnuto je hned u dveří, jen se to řekne, až se patro ukáže
    else this.calm(-13, 'Bez propustky', 'razitko', 600);
  }
  /** „Pořádek musí být“: kdo vybere bednu do dna, naštve dům. */
  vybrano(b: Box) {
    // z čeho se bere, co je na tom vidět, na tom po vybrání nic nezůstane
    if (VISI_NA.has(b.kind as string) && this.empty(b)) this.rebuild();
    const k = 'por:' + b.id;
    if (!this.rule('poradek') || this.c.met[k] || b.id.startsWith('u:') || mujPytel(b.id) || this.isStore(b)) return;
    this.c.met[k] = 1;
    this.calm(-9, 'Nic tam nezbylo', 'crate');
  }
  /** „Nepředbíhat!“: kolem lidí se chodí obloukem. */
  private fronta() {
    if (!this.rule('fronta') || umim.skryty(this)) return;
    for (const u of this.units) {
      if (
        u.st === 'mrtvy' ||
        u.angry ||
        u.side === 'druh' ||
        u.side === 'ja' ||
        !u.vis ||
        zvireci(u) ||
        u.predb > S.t ||
        umim.uspany(u) ||
        u.cin === 'spi'
      )
        continue;
      if (Math.max(Math.abs(u.x - this.me.x), Math.abs(u.z - this.me.z)) > 1) continue;
      u.predb = S.t + 25;
      this.calm(-6, 'Předbíháš', 'people');
      this.ui.float(u.head, 'Fronta!', '#ffd86a');
    }
  }
  /** Kdo je na patře. `jen` = přidá lidi z jediného bytu, který se právě otevřel, ostatní nechá být. */
  private people(F: Floor, b: number, sec: number, f: number, jen?: number) {
    const c = this.c,
      r = rng(hash(F.lvl.id + c.seed + 'lidi')),
      B = F.b;
    if (zacTu()) return zacPatro(this, F);
    // věže a moskevské metro si lidi staví samy
    if (B.vez != null || (B.stanic != null && f < 0) || B.kind === 'souprava') return;
    if (B.podz && f === -2) return obsadPodz(this as any, F, fk(b, sec, f, 1));
    // veřejné budovy a všechno pod zemí má vlastní obsazení po místnostech
    if (B.styl && (f < 0 || !(jeByty(B) || jeDum(B)))) {
      obsad(this, F, fk(b, sec, f, 1));
      obchodVDome(this, F);
      return;
    }
    for (const fl of F.flats) {
      if (jen && fl.n !== jen) continue;
      const k = fk(b, sec, f, fl.n),
        sm = fl.brick ? undefined : dluznik.tady(k),
        ad = c.adr?.[k],
        o = fl.brick ? 'nic' : this.occ(b, sec, f, fl.n);
      if (o === 'nic') continue;
      const rooms = F.rooms.filter(q => q.flat === fl.n && q.type !== 'koupelna'),
        cells = rooms.flatMap(q => q.cells).filter(p => F.lvl.free(...p));
      if (!cells.length) continue;
      const spot = (): P2 => {
          for (let i = 0; i < 30; i++) {
            const p = r.pick(cells);
            if (!this.units.some(u => u.x === p[0] && u.z === p[1])) return p;
          }
          return cells[0];
        },
        // kdo tu bydlí, sedí tam, kde se svítí
        uLampy = (): P2 => {
          const L = cells.filter(p => F.lamps.some(l => l.room === F.room(...p)?.id) && !this.units.some(u => u.x === p[0] && u.z === p[1]));
          return L.length ? r.pick(L) : spot();
        },
        F1 = (id: string, i: number | string, st: Unit['st'] = 'bloudi', at?: P2, m = 1) => {
          const uid = k + ':' + i;
          if (c.dead[uid]) return;
          const u = this.foe(id, uid, at || spot(), this.units, F.y, st, m);
          u.home = cells;
          return u;
        },
        P = partaV(c, k);
      if (P) postavPartu(this as any, P, (id, i) => F1(id, i, 'bloudi', undefined, P.n));
      else if (o === 'najemnik' || o === 'najemnice' || o === 'dva') {
        const ks = o === 'dva' ? ['najemnik', 'najemnice'] : [o];
        // ve vlastním vchodě jsou jen ti obyčejní
        const doma = b === c.base.b && sec === c.base.sec;
        ks.forEach((q0, i) => {
          const q = doma ? q0 : this.sousedKdo(q0, k + i),
            s =
              q !== 'najemnik' && q !== 'najemnice' && q !== 'hlasatel' ? undefined : F.seats.filter(s => F.room(s.x, s.z)?.flat === fl.n && s.tv)[i];
          if (r.ch(0.75) && s && !c.dead[k + ':' + i]) {
            const u = F1(q, i, 'sedi', [s.x, s.z], ks.length)!;
            u.px = s.x + 0.5;
            u.ry = u.tr = s.ry;
            u.place();
          } else F1(q, i, 'bloudi', undefined, ks.length);
        });
      } else if (o === 'domovnik') {
        const sef = jeSidlo(c, B, sec);
        F1(sef ? 'sef_' + c.kraj : 'domovnik', 'd');
        // pán kraje bez vlastní budovy sedí v nejvyšším bytě a není sám
        if (sef) straze(c.kraj!).forEach((id, i) => F1(id, 's' + i, 'bloudi', undefined, 2));
      } else if (o === 'lide') {
        const nas = !sm && !ad && bydli(this as any, k);
        // kdo spí na palandě u sousedů, je ve svém pokoji
        if (nas)
          for (const [ch, sv] of palandyV(this as any).get(k) || []) {
            const id = k + '/' + ch,
              L = sv ? cells.filter(p => F.room(...p)?.ch === ch && !this.units.some(u => u.x === p[0] && u.z === p[1])) : [];
            if (L.length && !c.met[id] && !odesel(id)) this.npc(clovekTady(id, hash(id + c.seed)), r.pick(L), this.units, F.y);
          }
        if (sm || ad) {
          const n = sm ? objednany('dl-' + sm.id, hash(k + sm.id), sm.kdo) : adresatN(this, k)!;
          fl.name = n.cedule = prijmeni(n.name) || fl.name;
          if (sm) {
            n.dluzi = dluznik.klic(sm);
            n.line = 'Já nic nepodepsal' + (n.f ? 'a' : '') + '!';
          }
          if (!n.gone && !n.left && !c.met[n.id] && !c.dead[n.id]) this.npc(n, uLampy(), this.units, F.y);
          // kde je otevřeno pro všechny, tam přes den někdo sedí
          const H = hoste(c, k),
            M = H.length ? cells.filter(p => vsem(fl, F.room(...p)!) && F.room(...p)!.type !== 'kuchyn') : [];
          for (const h of H) {
            const q = makeNpc(h.id, hash(h.id + c.seed)),
              L = M.filter(p => !this.units.some(u => u.x === p[0] && u.z === p[1]));
            if (!L.length) break;
            q.line = veta(h.line, q.f);
            this.npc(q, r.pick(L), this.units, F.y);
          }
        } else {
          // u lidí od hráče se svítí, takže po tom, kdo se odstěhoval, tu bydlí další
          const id = (nas ? [k, k + '+', k + '++', k + '+++'] : [k]).find(q => !c.met[q] && !odesel(q));
          if (!id) continue;
          const n = clovekTady(id, hash(id + c.seed), r.ch(0.3));
          fl.name = n.cedule = prijmeni(n.name) || fl.name;
          this.npc(n, uLampy(), this.units, F.y);
        }
      } else {
        const [id, a, z] = ({ lupici: ['lupic', 1, 2], krysy: ['krysa', 2, 4], psi: ['pes', 2, 3], marod: ['maroder', 1, 2] } as any)[o],
          m0 = r.int(a, z),
          m =
            o === 'lupici' || o === 'marod'
              ? vBytech(c, k)
              : m0 +
                navic(
                  c,
                  k,
                  [...Array(m0).keys()].some(i => c.dead[k + ':' + i])
                );
        for (let i = 0; i < m; i++) F1(id === 'krysa' ? id : this.koho(id, k + i), i, 'bloudi', undefined, m);
      }
    }
    if (jen) return;
    if (prvni(c) && b === c.base.b && sec === c.base.sec && f === c.base.floor - 1 && F.up && !c.dead['soused']) {
      const q = [
        [1, 0],
        [0, 1],
        [-1, 0],
        [0, -1],
        [1, 1],
        [2, 0],
        [0, 2],
        [2, 1]
      ]
        .map(([a, d]) => [F.up!.at[0] + a, F.up!.at[1] + d] as P2)
        .find(p => F.lvl.free(...p) && F.room(...p)?.type === 'schody' && !(F.down && p[0] === F.down.at[0] && p[1] === F.down.at[1]));
      if (q) {
        const u = this.foe('najemnice', 'soused', q, this.units, F.y, 'klid');
        u.elite = 0;
        u.name = 'Sousedka';
        u.face(...F.up.at);
        u.ry = u.tr;
      }
    }
    this.domaci(r);
  }
  /** Kdo s hráčem bydlí a je zrovna doma, je v bytě. Platí i během pobytu: kdo se vrátil, objeví se, a kdo šel pryč, tu nezůstane stát. */
  domaci(r: Rng = R, kde = new Map<string, P2>()): Unit[] {
    const c = this.c,
      F = this.floor,
      novi: Unit[] = [];
    if (!F || !c.base || zacTu() || F.b.vez != null || F.b.kind === 'souprava') return novi;
    if (F.f !== c.base.floor || F.b.id !== c.base.b || F.sec !== c.base.sec) return novi;
    const L = c.crew.filter(q => !q.vyp);
    for (const u of this.units.filter(u => u.npc?.hired && !u.crew && !L.some(q => q.id === u.id))) {
      this.units = this.units.filter(x => x !== u);
      u.dispose();
    }
    for (const [i, q] of L.entries()) {
      const tu = this.units.find(u => u.id === q.id);
      if (tu) {
        // dostal od hráče jiné vybavení, nebo jinou práci
        if (!tu.crew) tu.a?.setLook(podobaDoma(q));
        continue;
      }
      const cells = F.rooms
        .filter(x => c.own.includes(fk(F.b.id, F.sec, F.f, x.flat)) && x.type !== 'koupelna')
        .flatMap(x => x.cells)
        .filter(p => F.lvl.free(...p) && !this.units.some(u => u.x === p[0] && u.z === p[1]));
      if (!cells.length) break;
      const b = kde.get(q.id),
        u = this.npc(
          { id: q.id, por: q.por, name: q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
          cells.find(p => b && p[0] === b[0] && p[1] === b[1]) || r.pick(cells),
          this.units,
          F.y
        );
      u.side = 'druh';
      u.a?.setLook(podobaDoma(q));
      u.home = cells;
      u.t = i * 2;
      novi.push(u);
    }
    return novi;
  }
  baseInit(F: Floor, k: string, flat: number) {
    const c = this.c;
    F.puts = F.puts.filter(p => F.rooms[p.room].flat !== flat);
    F.lvl.boxes = F.lvl.boxes.filter(b => F.rooms[b.room!].flat !== flat);
    const R0 = F.rooms.filter(r => r.flat === flat);
    for (const r of R0)
      for (const p of r.cells) {
        F.lvl.solid[F.lvl.i(...p)] = 0;
      }
    // vlastní náhoda: kde co stojí, nesmí záviset na tom, kolik se toho na patře předtím nakreslilo
    const nahoda = rng(hash([c.seed, k, 'domov'].join('/'))),
      G = (t: string) => R0.find(r => r.type === t),
      P = (t: string, k2: any, o: any = {}) => {
        const r = G(t);
        return !!r && !!F.place(r, k2, { r: nahoda, ...o });
      };
    const n0 = F.puts.length;
    polozSvicku(this, F, flat, nahoda);
    P('obyvak', 'pohovka', { walls: 'WN' });
    P('obyvak', 'kamna', { on: false, walls: 'NW' });
    P('obyvak', 'lampa', { on: true, walls: 'NW' });
    // přijímač nesmí chybět v žádném bytě, i kdyby měl stát v kuchyni; za úvodu se rozsvítí, až když se někdo ozve
    for (const t of ['obyvak', 'loznice', 'kuchyn', 'predsin'])
      if (P(t, 'prijimac', { on: !S.uvod, walls: 'NW' }) || P(t, 'prijimac', { on: !S.uvod })) break;
    P('obyvak', 'kober_zed', { walls: 'NW' });
    P('obyvak', 'kober_zem', { mid: true });
    P('obyvak', 'skrin', { walls: 'NW' });
    // k přední zdi ne, tam je okno
    P('obyvak', 'kufr', { walls: 'NWE' });
    P('kuchyn', 'linka', { walls: 'NW' });
    // starý sporák: z něj jsou první součástky na rypadlo
    P('kuchyn', 'sporak', { walls: 'NWE' });
    P('kuchyn', 'kuch_stul');
    P('kuchyn', 'zidle');
    P('loznice', 'postel');
    P('loznice', 'krabice');
    // v pokojích, kde už nikdo nespí, zůstalo to, co se nevyplatilo brát s sebou
    for (const r of R0.filter(q => q !== G('loznice') && /^(loznice|detsky)$/.test(q.type)))
      for (const [q, w] of nahoda.pick([
        [
          ['kresby', 'NW'],
          ['hracky', '']
        ],
        [
          ['kresby', 'NW'],
          ['noviny_stoh', ''],
          ['krabice', '']
        ],
        [
          ['hracky', ''],
          ['kybliky', '']
        ]
      ]))
        F.place(r, q as any, { r: nahoda, ...(w && { walls: w }) });
    P('predsin', 'botnik', { walls: 'NW' });
    P('koupelna', 'vana');
    P('koupelna', 'zachod');
    c.puts[k] = F.puts.slice(n0).map(p => ({ ...p }));
    this.rebuild();
  }
  rebuild() {
    const F = this.floor;
    if (!F) return;
    const p: P2 = [this.me.x, this.me.z],
      st = { b: F.b.id, s: F.sec, f: F.f },
      own = new Set<number>(),
      fixed: any = {},
      seen = F.rooms.map(r => r.seen),
      /** kdo na patře sedí na nábytku */ sedi = this.units.filter(u => u.st === 'sedi' && F.seats.some(q => q.x === u.x && q.z === u.z)),
      opreni = this.units.filter(u => opora(F, u));
    for (const n of [1, 2]) {
      const k = fk(st.b, st.s, st.f, n);
      if (this.c.own.includes(k)) {
        own.add(n);
        if (this.c.puts[k]) fixed[n] = this.c.puts[k];
      }
    }
    const N = new Floor(F.b, st.s, st.f, this.c.seed, { own, fixed, gone: this.c.gone, kraj: this.c.kraj, ...this.svetlaPatra(st.b, st.s, st.f) });
    N.rooms.forEach((r, i) => (r.seen = seen[i]));
    F.dispose();
    this.floor = N;
    this.lvl = N.lvl;
    // komu hráč odnesl křeslo, ten vstane
    for (const u of sedi)
      if (!N.seats.some(q => q.x === u.x && q.z === u.z)) {
        u.st = 'bloudi';
        u.t = 0;
        u.klidne();
      }
    // stejně tak ten, kdo si doma sedl nebo lehl, a teď pod sebou nic nemá
    for (const u of opreni) if (!opora(N, u)) vstan(u);
    this.bags();
    for (const d of N.lvl.doors) {
      const s = this.c.doors[d.id];
      if (s == null) continue;
      d.lock = 0;
      N.setDoor(d, s === 1);
    }
    // dveře, za kterými hráč zrovna je, jsou po přestavbě jiný předmět
    if (this.left) this.left = N.lvl.doors.find(d => d.id === this.left!.id) || null;
    this.e.scene.add(N.root);
    vstupPodz(this as any, N);
    this.svitiSi(N);
    this.bylaTma = umim.vTme(this);
    this.postaveno = this.proudKlic();
    this.e.lamps = this.bylaTma ? [this.aura] : [...N.lamps, this.aura];
    for (const p of this.skryte) if (p.m) N.root.add(p.m);
    umim.kresliPasti(this);
    if (!N.lvl.free(...p)) {
      const q =
        N.lvl.path(
          p,
          N.rooms.flatMap(r => r.cells).filter(c => N.lvl.free(...c) && this.room()?.id === N.room(...c)?.id)
        ) || [];
      if (q.length) this.me.at(...q[q.length - 1]);
    }
    this.look2();
    N.view(this.visRooms, this.pokoj ?? this.curRoom, 9);
  }
  exit() {
    if (this.lock || !this.floor) return;
    if (naVlaku()) return void this.zVlaku();
    if (this.ui.zasypano(() => this.exit())) return;
    this.lock = true;
    this.ui.vyklid();
    if (this.night() < 0.45) S.torch = false;
    const F = this.floor!,
      en = this.city.entries.find(x => x.b === F.b.id && x.sec === F.sec)!;
    this.fade(() => {
      this.lock = false;
      const L = this.city.lvl,
        o =
          [2, 1, 0]
            .map(n => (en.side === 'W' ? [en.out[0] + n, en.out[1]] : [en.out[0], en.out[1] + n]) as P2)
            .find(p => L.free(...p) && !this.street.some(u => u.x === p[0] && u.z === p[1])) || en.out;
      this.naUlici(o, en.side === 'W' ? 1.57 : 0);
      // kdo byl na dvoře, je tam pořád
      zivyDvur(this);
      this.lit();
      this.save();
    });
    dvereZvuk(F.b.kind);
  }
  /** Vystoupit z vlaku a jet jím; umí to až vyšší vrstva. */ zVlaku() {}
  tikVlak(dt: number) {
    void dt;
  }
  enter(en: Entry) {
    if (this.lock || this.floor) return;
    this.lock = true;
    this.ui.vyklid();
    dvereZvuk(this.city.blds[en.b]?.kind);
    this.fade(() => {
      this.lock = false;
      this.packSeen();
      this.enterFloor(en.b, en.sec, 0, 'vchod');
      this.pass(1);
      this.save();
    });
  }
  stairs(up: boolean) {
    const F = this.floor!,
      to = F.f + (up ? 1 : -1);
    if (this.lock || !F || to < -hloubka(F.b) || !(up ? F.up : F.down)) return;
    this.lock = true;
    this.ui.vyklid();
    audio.sfx('step_floor');
    this.fade(() => {
      this.lock = false;
      this.enterFloor(F.b.id, F.sec, to, up ? 'nahoru' : 'dolu');
      this.pass(1);
      S.nrg = clamp(S.nrg - 0.4, 0, 100);
      this.save();
    }, 120);
  }
  /** Je tenhle vchod můj, nebo v něm bydlím? */
  mujVchod(): boolean {
    const F = this.floor,
      b = this.c.base;
    return !!F && (this.house(F.b.id, F.sec).mine || (F.b.id === b.b && F.sec === b.sec));
  }
  /** Po schodech až ven. Z vlastního domu rovnou, v cizím patro po patře. */
  ven(run = false) {
    const F = this.floor;
    if (!F || this.lock || this.mode !== 'volno') return;
    if (F.f < 0) return F.up ? this.naPatro(0, run, () => this.ven(run)) : void this.ui.toast('Nejdřív najdi cestu nahoru', 'up', -1);
    if (F.f === 0) return void (F.exit && this.act(F.exit[1] || F.exit[0], false, () => this.exit(), run));
    if (F.down && this.mujVchod()) return void this.act(F.down.at, false, () => this.exit(), run);
    this.naPatro(0, run, () => this.ven(run));
  }
  /** Po schodech do patra f a tam udělá `pak`. Jakmile někoho zlého uvidí, zastaví se. */
  naPatro(f: number, run: boolean, pak: () => void) {
    const F = this.floor;
    if (!F || this.lock || this.mode !== 'volno') return;
    if (F.f === f) return pak();
    const nahoru = F.f < f,
      schody = nahoru ? F.up : F.down;
    if (!schody) return;
    this.act(
      schody.at,
      false,
      () => {
        const n = F.f + (nahoru ? 1 : -1);
        this.stairs(nahoru);
        // čeká se na konec filmu, ne na hodiny: na pomalém stroji trvá déle
        let stoji = 0;
        const t = setInterval(() => {
          if (this.mode !== 'volno' || (!this.lock && ++stoji > 66)) return clearInterval(t);
          if (this.lock || this.floor?.f !== n) return;
          clearInterval(t);
          setTimeout(() => {
            if (this.floor?.f === n && !this.lock && !this.ui.cur && !this.goalAct && !this.hrozi()) this.naPatro(f, run, pak);
          }, 300);
        }, 60);
      },
      run
    );
  }
  /** Ze schodiště vlastního vchodu rovnou k sobě. */
  kSobe(run = false) {
    const F = this.floor,
      b = this.c.base;
    if (!F?.up || F.b.id !== b.b || F.sec !== b.sec || F.f >= b.floor) return;
    this.act(
      F.up.at,
      false,
      () => {
        if (this.lock) return;
        this.lock = true;
        this.ui.vyklid();
        audio.sfx('step_floor');
        const n = b.floor - F.f;
        this.fade(() => {
          this.lock = false;
          this.enterFloor(b.b, b.sec, b.floor, 'nahoru');
          this.pass(n);
          S.nrg = clamp(S.nrg - 0.4 * n, 0, 100);
          this.save();
        }, 120);
      },
      run
    );
  }
  /** Ve svatém domě: kdo má přízeň věřících, tu dostane ošetření i klidnou noc. */
  vKostele() {
    return !!this.floor && ['kostel', 'medresa'].includes(this.floor.b.kind);
  }
  /** Na vlastním dvoře, nebo pár kroků od něj: dá se tu zavolat na lidi doma. */
  naDvore(r = 4) {
    const Y = this.yard,
      m = this.me;
    return (
      !this.floor &&
      !!Y &&
      !!m &&
      maDomov(this.c) &&
      [
        [0, 0],
        [r, 0],
        [-r, 0],
        [0, r],
        [0, -r]
      ].some(([a, b]) => Y.inZone(m.x + a, m.z + b))
    );
  }
  isHome() {
    const F = this.floor;
    if (!F) return false;
    const r = F.room(this.me.x, this.me.z);
    return !!r && this.c.own.includes(fk(F.b.id, F.sec, F.f, r.flat)) && r.flat > 0;
  }
  room(): Room | undefined {
    return this.floor?.room(this.me.x, this.me.z);
  }
  // ——— světlo, viditelnost ———
  night() {
    return tma();
  }
  /** Sudy na ulici: v zimě a v noci hoří, za tepla vyhasnou. */
  private sudy() {
    if (this.city.ohen === ohneHori()) return;
    for (const u of this.street) if (u.cin === 'hreje' || u.cin === 'uohne') vstan(u);
    for (const k of new Set(ohne(this.city, ohneHori()).map(p => Math.floor(p.x / 38) + ',' + Math.floor(p.z / 38)))) this.view.chunk(k);
    this.outLamps();
  }
  moodNow(sec = 2) {
    if (this.mode === 'volno') this.sudy();
    if (!this.floor) (hodinyUlice(this as any), urodaUlice(this as any));
    let m: Mood = this.floor ? naladaVlaku(naladaPodz(naladaMetra(naladaVeze(naladaUvnitr(this.floor.f))))) : naladaVenku();
    if (this.floor && this.floor.f >= 0) {
      const p = pocasi();
      denniSvetlo((1 - tma()) * uvodDen(this), slunce(), (1 - storm()) * (p.druh ? 1 - p.sila * 0.9 : 1), naladaVenku().sky, sec < 0.5);
    }
    const nb = pocasi();
    this.e.wind = this.floor
      ? 0
      : nb.druh === 'prach'
        ? nb.sila * 0.55
        : nb.druh === 'dest'
          ? nb.sila * 0.12
          : Math.max(storm(), nb.druh === 'snih' ? nb.sila * 0.25 : 0);
    this.e.pada = nb.druh === 'dest' ? 1 : nb.druh === 'prach' ? 2 : 0;
    WU.uWet.value = this.floor ? 0 : mokro();
    if (this.cam) {
      const n = this.night();
      // při zařizování musí být vidět i do pokoje, kde se nesvítí
      m = this.floor
        ? { ...m, hemI: m.hemI * 2.4, vig: m.vig * 0.45, hazeA: 0 }
        : { ...m, hemI: m.hemI * (1 + n * 0.55), vig: m.vig * 0.7, hazeA: m.hazeA * 0.6 };
    }
    // scéna: čistý vzduch, ať jsou světla vidět až na konec města
    if (this.scena) m = { ...m, hazeA: m.hazeA * 0.3, fog: m.fog * 0.35, vig: m.vig * 0.6, hemI: m.hemI * 1.15 };
    if (this.mode === 'boj') m = { ...m, hemI: m.hemI * 1.2, expo: m.expo * 1.05, vig: m.vig * 0.8, hazeA: m.hazeA * 0.85 };
    m = uvodNalada(this, m);
    this.e.lampK = this.floor ? 1 : 0.22 + 0.78 * this.night();
    this.e.setMood(m, sec);
  }
  sight() {
    const n = Math.max(this.night(), storm() * 0.75),
      T = S.torch && nabiti() > 0;
    const slepy = umim.vTme(this) && !T;
    return this.floor
      ? Math.round((slepy ? (povol('hornik') ? 9 : 5) : 14) + mod('light'))
      : Math.round(
          (lerp(26 + dohledK(), T || povol('hornik') ? 15 : stranka('nocni') ? 13 : 9, n) + mod('light') + (this.rozhled > S.t ? 10 : 0)) * dohled()
        );
  }
  /** Co hráči naposled doma chybělo: totéž se mu při každém projití dveří neopakuje. */
  private chybelo = '';
  /** Přišel domů a chce, aby se batoh srovnal sám. Co chybí, to se dozví, i když se nepohnul jediný kus. */
  private srovnat() {
    const r = srovnej(),
      ted = JSON.stringify([r.chybi, r.tezke]);
    if (ted === this.chybelo) ((r.chybi = []), (r.tezke = []));
    this.chybelo = ted;
    if (r.dal || r.vzal || r.chybi.length || r.tezke.length) hlasSrovnani(this.ui as any, r);
  }
  /** Spočítá, co hráč vidí. */
  look2() {
    const L = this.lvl,
      n = L.w * L.h,
      V = this.vis.length === n ? this.vis.fill(0) : (this.vis = new Uint8Array(n)),
      R0 = this.sight(),
      mx = this.me.x,
      mz = this.me.z;
    const ray = (ox: number, oz: number, tx: number, tz: number) => {
      const steps = Math.max(Math.abs(tx - ox), Math.abs(tz - oz));
      let px = ox,
        pz = oz;
      for (let i = 1; i <= steps; i++) {
        const x = Math.round(ox + ((tx - ox) * i) / steps),
          z = Math.round(oz + ((tz - oz) * i) / steps);
        if (!L.in(x, z)) return;
        if (!L.los([px, pz], [x, z], true)) {
          V[L.i(x, z)] = Math.max(V[L.i(x, z)], L.kind === 'ulice' ? 1 : 0);
          return;
        }
        V[L.i(x, z)] = 1;
        if (L.solid[L.i(x, z)] && !L.low[L.i(x, z)]) return;
        if (Math.hypot(x - ox, z - oz) > R0) return;
        px = x;
        pz = z;
      }
    };
    // v boji vidí hráč i to, co vidí jeho parťáci
    const oci: [number, number][] = [[mx, mz]];
    for (const m of (this as any).F?.mates || []) if (m.st !== 'mrtvy' && L.in(m.x, m.z)) oci.push([m.x, m.z]);
    for (const [ox, oz] of oci) {
      V[L.i(ox, oz)] = 1;
      for (let i = -R0; i <= R0; i++) {
        ray(ox, oz, ox + i, oz - R0);
        ray(ox, oz, ox + i, oz + R0);
        ray(ox, oz, ox - R0, oz + i);
        ray(ox, oz, ox + R0, oz + i);
      }
    }
    if (!this.floor) {
      this.glow(V);
      this.doma = false;
    }
    if (this.floor) {
      const F = this.floor,
        cnt = new Map<number, number>();
      for (let i = 0; i < n; i++) if (V[i]) cnt.set(F.map[i], (cnt.get(F.map[i]) || 0) + 1);
      this.visRooms = new Set([...cnt].filter(([r, c]) => this.e.zOci || c / F.rooms[r].cells.length > 0.22 || c > 5).map(e => e[0]));
      this.curRoom = F.map[L.i(mx, mz)];
      this.visRooms.add(this.curRoom);
      const d = this.isHome();
      if (d && this.doma === false && S.samo) this.srovnat();
      this.doma = d;
      // vlastní byt na patře svítí a hráč ho zná, i když zrovna stojí na schodech
      for (const r of F.rooms)
        if (r.flat > 0 && this.c.own.includes(fk(F.b.id, F.sec, F.f, r.flat))) {
          this.visRooms.add(r.id);
          r.seen = true;
        }
    } else {
      const c = this.city,
        W = c.w,
        svit = kruhy(this);
      this.view.see((x, z) => {
        const i = z * W + x;
        if (V[i]) return 1;
        const k = svit.get(i);
        if (k) return k;
        const b = c.lvl.solid[i] ? V[i - 1] || V[i + 1] || V[i - W] || V[i + W] || V[i + W * 3] || V[i + 3] : 0;
        return b ? 0.85 : 0;
      });
    }
    for (const u of this.units) {
      const v = this.sees(u);
      u.vis = v;
      if (v) u.seen = true;
    }
  }
  /** Co osvětlují vlastní stroje, to je vidět i na dálku. */
  private glow(V: Uint8Array) {
    const Y = this.yard,
      W = this.city.w;
    if (!Y) return;
    if (this.cam) {
      for (let i = 0; i < V.length; i++) if (Y.zone[i]) V[i] = 1;
      return;
    }
    for (const m of Y.y.m) {
      const R =
        m.hp <= 0
          ? 0
          : m.k === 'kulomet'
            ? m.am
              ? 9
              : 4
            : Y.rt.get(m)?.st !== 'jede'
              ? 0
              : m.k === 'sloup'
                ? 8
                : m.k === 'reflektor'
                  ? 12
                  : m.k === 'kotel' || m.k === 'pec'
                    ? 5
                    : 0;
      if (!R) continue;
      for (let b = -R; b <= R; b++)
        for (let a = -R; a <= R; a++) {
          const x = m.x + a,
            z = m.z + b;
          if (a * a + b * b <= R * R && x >= 0 && z >= 0 && x < W && z < this.city.h) V[z * W + x] = 1;
        }
    }
  }
  sees(u: { x: number; z: number; okno?: unknown }) {
    // kdo stojí v rozsvíceném okně, toho je vidět vždycky
    return !!u.okno || (this.lvl.in(u.x, u.z) && !!this.vis[this.lvl.i(u.x, u.z)]);
  }
  /** Je ze stroje nebo stavby vidět aspoň kus? Zepředu si zadní roh zakrývá sama. */
  seesM(m: { k: string; x: number; z: number; r?: number }) {
    const [w, h] = this.yard.size(m.k, m.r);
    for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) if (this.sees({ x: m.x + a, z: m.z + b })) return true;
    return false;
  }
  packSeen() {
    const M = this.view.mask,
      n = this.city.w * this.city.h,
      b = new Uint8Array(Math.ceil(n / 8));
    for (let i = 0; i < n; i++) if (M[i * 4 + 1] > 100) b[i >> 3] |= 1 << (i & 7);
    let s = '';
    for (let i = 0; i < b.length; i += 4096) s += String.fromCharCode(...b.subarray(i, i + 4096));
    this.c.seen = btoa(s);
    this.c.sir = this.city.w;
  }
  unpack(s: string) {
    const M = this.view.mask,
      { w, h } = this.city;
    if (s) {
      const b = atob(s),
        // s novou čtvrtí je mapa širší, než když se zapisovala
        w0 = this.c.sir || w;
      for (let i = 0; i < b.length * 8; i++)
        if ((b.charCodeAt(i >> 3) >> (i & 7)) & 1) {
          const x = i % w0,
            z = Math.floor(i / w0);
          if (x < w && z < h) M[(z * w + x) * 4 + 1] = 255;
        }
    }
    if (jeDomov(this.c)) for (const q of odkryto(this.c, this.city)) this.view.reveal(...q);
    this.view.maskTex.needsUpdate = true;
  }
  music() {
    if (this.mode === 'boj') {
      audio.scene('combat', { danger: 0.5 });
      return;
    }
    const n = this.night() > 0.5,
      V = this.floor && vezTed(),
      zli = this.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && u.dist(this.me) < 22);
    if (V) audio.scene('vez', { patro: V.f, danger: Math.max(zli ? 0.6 : 0.15, V.mer / 100), night: n });
    else if (this.floor && this.c.kraj === 'moskva' && prostor(this) === 'metro') audio.scene('metro', { danger: zli ? 0.6 : 0.1 });
    else if (!this.floor)
      audio.scene('street', { night: n, danger: zli ? 0.6 : 0.1, snow: Math.max(0.4, storm()), factory: this.hum(), svit: svitMesta(this) });
    else if (this.isHome()) audio.scene('home', { windows: this.windows(), topi: hori(this), night: n, factory: this.hum() });
    else audio.scene('house', { danger: 1 - this.house(this.floor.b.id, this.floor.sec).klid / 100, night: n });
  }
  /** Jak moc je dvůr slyšet v hudbě (0–1). */
  hum() {
    if (!this.yard || (!this.floor && !this.yard.inZone(this.me.x, this.me.z))) return 0;
    const n = this.yard.running();
    return n ? clamp(0.12 + n / 14, 0, 1) : 0;
  }
  // ——— čas a potřeby ———
  /** O kolik se za minutu hráč ohřeje (nebo prochladne) tam, kde zrovna je. */
  warmFlow(o: { rest?: boolean; fire?: boolean; pytel?: boolean } = {}) {
    const home = this.isHome(),
      T = temp() + teploK(this) - zimaNavic(this) + (S.a.vyd >= 6 ? storm() * 9 : 0),
      kam = hreje(this),
      // ve vagonech hřeje i topení vlaku a za jízdy kotel
      vuz = naVlaku() ? teploVoze(vlakJa(), T, !!S.vlak!.j) + (o.rest ? 9 : 0) : -99,
      room =
        o.fire || this.fireNear() || teploDole()
          ? 24
          : teploPodz() != null
            ? teploPodz()!
            : home && kam
              ? Math.max(18 + kam * 3, vuz)
              : vuz > -99
                ? vuz
                : this.floor
                  ? Math.max(radiatory(this), T * 0.35 + 2 + (o.rest ? (home ? 12 : 5) : home ? 3 : 0))
                  : T;
    return tokTepla(room, o.pytel, o.fire);
  }
  /** Kolik čeho ubyde za minutu: jídlo, voda, teplo, odpočinek. */
  tok(o: { rest?: boolean; fire?: boolean; pytel?: boolean } = {}): [number, number, number, number] {
    // svačina na cestu platí za jízdy stejně, ať se jede po mapě, nebo uvnitř
    const eat = hladK() * (o.rest ? 0.5 : 1) * (jedeVlak() && um('varCesta') ? 0.5 : 1),
      h = prehrati(!!this.floor);
    return [
      HLAD_ZA_MIN * eat * hladV(),
      0.066 * eat * zizenK(!!this.floor) * zizenV() * (1 + h * 0.06),
      -this.warmFlow(o),
      // spací vůz odpočinek vrací: počítá se dohromady, ať o únavě nerozhodne, po jak dlouhých kouscích čas běží
      o.rest ? 0 : UNAVA * (1 + h * 0.05) - (naVlaku() ? odpV() : 0)
    ];
  }
  /** Projde čas, který právě uplynul, po kouscích: topí se jen, dokud je čím, a účinek platí jen, dokud trvá. Jeden dlouhý spánek
   * tak dopadne stejně jako několik kratších. `nanecisto` = přikládá se jen z vypsaných zásob; null = tady se netopí. */
  useky(
    min: number,
    o: { rest?: boolean; fire?: boolean; pytel?: boolean },
    kus: (d: number, ub: number[], posl: boolean) => boolean | void,
    nanecisto?: [string, number][] | null
  ) {
    const konec = S.t;
    let t = konec - min;
    do {
      let d = konec - t;
      if (d > 0) {
        // hranice jsou na hodinách vždycky stejné, ať se čeká najednou, nebo nadvakrát
        d = Math.min(d, (Math.floor(t / 30 + 1e-6) + 1) * 30 - t);
        for (const u of S.uc) if (u.do > t + 0.01) d = Math.min(d, u.do - t);
        if (nanecisto !== null) {
          S.t = t + d;
          topeni(this, d, nanecisto);
          // dohořelo uprostřed: zbytek už je bez tepla
          const h = (this.c.topi || 0) - t;
          if (h > 0.01 && h < d) d = h;
        }
      }
      S.t = t + d / 2;
      const ub = this.tok(o).map(x => x * d);
      t += d;
      const posl = t >= konec - 1e-6;
      S.t = posl ? konec : t;
      if (kus(d, ub, posl) === false) break;
    } while (S.t < konec);
    S.t = konec;
  }
  /** Proč už se nedá jen čekat; '' = ještě to jde. */
  chybiMi([jidlo, voda, teplo]: number[]): string {
    return voda < 14 ? 'máš žízeň' : jidlo < 14 ? 'máš hlad' : teplo < 14 ? 'je ti zima' : '';
  }
  /** Kolik minut se dá čekat vkuse, než něco začne docházet. Nejvýš hodina. */
  krokCekani(mam: number[]): number {
    const u = this.tok({ rest: true });
    return Math.min(60, ...mam.slice(0, 3).map((x, i) => (u[i] > 0 ? Math.max(0, x > 14 ? x - 13.9 : x) / u[i] : 60)));
  }
  /** Jak na tom hráč bude za `min` minut na tomhle místě: jídlo, voda a teplo, a kolik odpočinku mu přidá, co ve vlaku sní. Nic se nespálí ani nesní. */
  odhad(min: number, o: { rest?: boolean; fire?: boolean; pytel?: boolean; bdi?: boolean }): Odhad {
    const t = S.t,
      /** kdo si večer rád přihne a bdí, ten si dá, stejně jako se to pak opravdu stane */ lahve =
        o.bdi && stranka('pije') ? S.inv.filter(vecerni) : [],
      c = this.c,
      topi = c.topi,
      v = [S.food, S.water, S.warm, 0],
      topivo = paliva(),
      uc = S.uc,
      // i to, že si dnes už přihnul, je jen nanečisto
      dnesek = S.dnes,
      vezmeSi = palubaOdhad(this as any, topivo);
    let pil = -1,
      vypito = 0,
      hp = S.hp,
      umre = 0,
      sil = S.nrg,
      zar = S.rad,
      /** jak dlouho už v záření stojí: podle toho dojde filtr v masce */ vZone = 0,
      /** ikona jednou za den zachrání a ten čas už pak nezabije */ ikona = maJm('placici') && !dnes('placici'),
      /** kdy a proč čekání samo skončí */ stuj = -1,
      proc = '';
    // kdo se dá do čekání už žíznivý, hladový nebo promrzlý, vydrží nejdéle hodinu: stejně to dělá pockej()
    const hned = o.bdi ? this.chybiMi(v) : '',
      krok = hned ? this.krokCekani(v) : 0,
      prvni = hned ? Math.max(1, Math.floor(krok)) : 0;
    if (hned && krok < 0.5) ((stuj = 0), (proc = hned));
    S.uc = uc.map(u => ({ ...u }));
    S.dnes = { ...dnesek };
    S.t += min;
    try {
      this.useky(
        min,
        o,
        (d, ub) => {
          const pred = [v[0], v[1], v[2], sil],
            zar0 = zar;
          for (let i = 0; i < 3; i++) v[i] = clamp(v[i] - ub[i], 0, 100);
          sil = clamp(sil - ub[3], 0, 100);
          S.t -= d / 2;
          const k = this.rad();
          S.t += d / 2;
          if (k) {
            zar = clamp(zar + this.davka(vZone + d, k) - this.davka(vZone, k), 0, 100);
            vZone += d;
            if (zar > 60) dejUc('ozar', 1440);
          }
          // rány, nemoci, hlad, mráz i záření berou zdraví stejně, jako to pak udělá skutečný čas
          const z = this.zdraviKus(d, pred, [v[0], v[1], v[2], sil], ub, !!o.rest, zar0, zar);
          if (!umre) {
            hp = Math.min(maxHp(), hp + z.hoji + ucHp(d) - z.bere);
            if (hp <= 0 && ikona) hp = 1;
            else if (hp <= 0) ((hp = 0), (umre = Math.max(1, Math.round(S.t - t))));
          }
          S.uc = S.uc.filter(u => u.do > S.t);
          vezmeSi(v);
          if (o.bdi && stuj < 0 && S.t - t >= prvni && (proc = this.chybiMi(v))) {
            const kdy = Math.min(
              ...[0, 1, 2].map(i =>
                v[i] < 14 ? (pred[i] > 14 ? S.t - t - d + Math.floor((d * (pred[i] - 13.9)) / Math.max(1e-6, pred[i] - v[i])) : prvni) : 1e9
              )
            );
            stuj = Math.round(clamp(kdy, Math.max(prvni, 1), S.t - t));
          }
          const l = lahve[0];
          if (!l || hour() < 19 || dnes('pil') || pil === dayN()) return;
          pil = dayN();
          if (++vypito >= l.n) (lahve.shift(), (vypito = 0));
          const q = it(l);
          [0, q.water || 0, q.warm || 0].forEach((x, i) => (v[i] = clamp(v[i] + x, 0, 100)));
          v[3] += q.nrg || 0;
          poSoustu(this as any, l);
        },
        topivo
      );
    } finally {
      S.t = t;
      S.uc = uc;
      S.dnes = dnesek;
      if (topi === undefined) delete c.topi;
      else c.topi = topi;
    }
    return [v[0], v[1], v[2], v[3], hp, umre, stuj, stuj < 0 ? '' : proc];
  }
  /** Co jeden kousek času udělá se zdravím: kolik se zahojí a kolik vezme hlad, žízeň, zima, vyčerpání a záření. Počítá s tím skutečný čas i odhad. */
  private zdraviKus(d: number, pred: number[], po: number[], ub: number[], rest: boolean, rad: number, radPo: number) {
    // bolí jen ta část času, po kterou něco opravdu chybělo; kdo spí nebo čeká, tomu odpočinek nechybí
    const boli = po.map((v, i) => (v > 0 || (i === 3 && rest) ? 0 : pred[i] <= 0 || ub[i] <= 0 ? 1 : clamp(1 - pred[i] / ub[i], 0, 1))),
      // a záření teprve od chvíle, kdy ho je v těle moc
      zar = radPo > 70 ? (rad > 70 ? 1 : clamp((radPo - 70) / (radPo - rad), 0, 1)) : 0,
      bad = boli.reduce((a, v) => a + v, 0) + zar,
      klid = 1 - Math.max(zar, ...boli);
    return {
      boli,
      bad,
      bere: d * 0.11 * bad,
      hoji:
        klid > 0 && (pred[0] + po[0]) / 2 > 35 && (pred[1] + po[1]) / 2 > 35
          ? d * klid * (rest ? 0.05 : 0.015) * hojeniV() * (1 + tady(this, 'lekar') * 0.8)
          : 0
    };
  }
  /**
   * Čas poběží o `min` minut. Přes půlnoc se dopočítává celý den, i dvory jinde: když se to stane mezi dvěma kroky nebo za jízdy,
   * počítá se po kouskách mezi obrázky a co zatím uplyne, připíše se potom.
   */
  pass(min: number, o: CasO = {}) {
    if (PO.smi() && !PO.uvnitr) {
      const drobne = min < 3 && !o.rest;
      if (PO.g && drobne) return void (PO.dluh += min);
      dodelej();
      if (drobne && dayN(S.t + min) !== dayN()) {
        PO.g = this.passPo(min, o);
        return void kousek(4);
      }
    }
    naraz(this.passPo(min, o));
  }
  /** Delší doba najednou: kdo spí nebo čeká, tomu se obraz nezastaví. */
  async passKlidne(min: number, o: CasO = {}) {
    PO.smi() ? await klidne(this.passPo(min, o)) : this.pass(min, o);
  }
  *passPo(min: number, o: CasO = {}): Kousky {
    const d0 = dayN(),
      vazne = () => maJm('placici') && !!dnes('placici'),
      /** ve vlaku si hráč bere jídlo a pití sám */ palu = naVlaku();
    let k = this.rad(),
      /** ikona zachránila hráče během téhle doby: její zbytek ho už nezabije, ať ho předtím zachránila včera, nebo nikdy */ zachr = false;
    S.t += min;
    if (!o.flow && this.yard && !(S.t < (this.c.stoji || 0))) {
      this.okoliDvora();
      yield* behDvora(this, min);
    }
    // kdo spí nebo čeká, nesvítí
    if (o.rest) S.torch = false;
    this.useky(min, o, (d, ub, posl) => {
      const pred = [S.food, S.water, S.warm, S.nrg],
        rad = S.rad;
      S.food = clamp(S.food - ub[0], 0, 100);
      S.water = clamp(S.water - ub[1], 0, 100);
      S.nrg = clamp(S.nrg - ub[3], 0, 100);
      S.warm = clamp(S.warm - ub[2], 0, 100);
      if (palu) palubaKus(this as any, d);
      // zóna dýchá: záření se bere podle toho, kolik je zrovna hodin, ne kolik bylo na začátku
      S.t -= d / 2;
      const zar0 = this.rad();
      S.t += d / 2;
      k = Math.max(k, zar0);
      if (zar0) this.ozareni(d, zar0);
      const { boli, bad, bere, hoji } = this.zdraviKus(d, pred, [S.food, S.water, S.warm, S.nrg], ub, !!o.rest, rad, S.rad),
        zbylo = S.hp,
        plakala = vazne();
      // hojí se a krvácí zároveň: o životě nesmí rozhodnout, co z toho hra spočítá dřív
      S.hp += hoji;
      this.telo(d, posl, zachr);
      if (zachr) S.hp = Math.max(1, Math.min(zbylo, S.hp));
      // koho tělo zradilo, toho už nic neunaví; jen den se dopočítá
      if (this.poSmrti()) return false;
      if (!plakala && vazne()) zachr = true;
      // stejná doba nesmí dorazit toho, koho ikona zachránila před chvílí
      if (bad && !zachr) {
        const zima = boli[2] > 0 && boli[2] >= Math.max(boli[0], boli[1], boli[3]);
        this.hurt(bere, true, zima ? 'mraz' : boli.some(v => v > 0) ? 'hlad' : 'rany');
        if (this.poSmrti()) return false;
        if (!plakala && vazne()) zachr = true;
      }
      // co přidával účinek, který už skončil, to skončilo s ním
      S.hp = Math.min(S.hp, maxHp());
    });
    if (this.poSmrti()) {
      if (dayN() !== d0) yield* this.pulnoc();
      return;
    }
    if (!this.floor && prehrati() > 6 && !dnes('vedro')) {
      pouzij('vedro');
      this.ui.toast('Je ti vedro. Svlékni něco, ušetříš vodu', 'sun', -1);
    }
    hojeni(this, min, !!o.rest, 1 + tady(this, 'lekar') * 0.8);
    if (S.torch && !proudTu()) {
      const lampa = svetloZ().i === 'kanystr',
        { novych, sviti } = svit(min),
        prepl = lampa && sviti && svetloZ().i !== 'kanystr';
      if (prepl) this.dress();
      if (!sviti) {
        S.torch = false;
        this.ui.toast(lampa ? 'Petrolejka dohořela' : 'Baterka zhasla', 'torch');
      } else if (prepl) this.ui.toast('Petrolejka dohořela, svítíš dál baterkou', 'torch');
      else if (novych) this.ui.toast((lampa ? 'Dolito z kanystru' : 'Nová baterie') + (novych > 1 ? ` ${novych}×` : ''), 'torch');
    }
    // strach se ptá, jestli se svítí teď, ne jestli se svítilo na začátku: na tom, po kolika minutách čas běžel, nezáleží
    if (
      stranka('tma') &&
      !S.torch &&
      !S.uc.some(u => u.id === 'plamen' && u.do > S.t) &&
      !this.isHome() &&
      (this.floor ? umim.vTme(this) : this.night() > 0.7)
    )
      dejUc('tma', 12);
    if (k) {
      audio.sfx('geiger', { vol: Math.min(1, k * 1.4) });
      if (!this.radT) {
        this.radT = 1;
        this.ui.toast('Záření!', 'rad', -1);
      }
    } else this.radT = 0;
    if (this.floor) {
      const h = this.house(this.floor.b.id, this.floor.sec);
      h.klid = clamp(h.klid + min * 0.08, 0, 100);
    }
    if (dayN() !== d0) yield* this.pulnoc();
    this.smenaUlice();
    this.ranoTed();
    this.moodNow(3);
    this.warn();
    this.ui.hud();
  }
  /** Kolik záření pustí oblečení, když maska pustí `m`. */
  private propusti(m: number) {
    const oc = (sl: keyof typeof S.eq) => 1 - clamp((S.eq[sl] && (sl !== 'nohy' || S.boots) && it(S.eq[sl]!).ochr) || 0, 0, 100) / 100;
    return maJm('jurij')
      ? 0
      : (['telo', 'nohy', 'hlava', 'vesta', 'ruce'] as const).reduce((a, sl) => a * oc(sl), m * (stranka('plice') ? 0.5 : 1)) * vliv.zareniV();
  }
  /** Co by hráč za `min` minut v záření síly `k` schytal. Jen odhad: na filtry se nesahá. */
  davka(min: number, k: number) {
    const m = S.eq.oblicej,
      projde = pustiMaska(m);
    let g = projde;
    if (m?.i === 'gp5') {
      const zb = Math.min(min, (S.filt || 0) + 90 * has(S.inv, 'filtr'));
      g = min > 0 ? (zb * projde + (min - zb) * pustiMaska(m, false)) / min : projde;
    }
    return min * k * this.propusti(g);
  }
  /** Co do těla pustí maska a oblečení za `min` minut v záření síly `k`. */
  private ozareni(min: number, k: number) {
    S.rad = clamp(S.rad + min * k * this.propusti(maJm('jurij') ? 0 : this.maska(min)), 0, 100);
    if (S.rad > 60 && dejUc('ozar', 1440)) this.ui.toast('Nemoc z ozáření. Jód!', 'rad', -1);
  }
  /** Co hráče naposled složilo, když to nebyl soupeř: podle toho se pozná, jak ho kdo našel. */
  cim: 'mraz' | 'hlad' | 'rany' | '' = '';
  /** Spánek ve vlastní posteli i jinde: kdo spí, sám nic nedělá. */
  spi() {
    return false;
  }
  /** Prohra už začala: čas, který měl ještě uběhnout, se hráče netýká. */
  poSmrti() {
    return S.hp <= 0 || this.mode === 'konec';
  }
  /** Kuřák, který dlouho nekouřil. Ptá se i po příjezdu: cestou se čas počítal zvlášť. */
  chceKourit() {
    if (stranka('kurak') && S.t - (S.stats.kour ??= S.t) > 900 && dejUc('abstak', 600))
      this.ui.toast('Dal bys půl království za cigaretu'.replace('Dal', S.zena ? 'Dala' : 'Dal'), 'cig', -1);
  }
  /** Účinky na čas, návyky a strachy. */
  private telo(min: number, posl: boolean, drzi = false) {
    if (ucTik(min, this.ui) > 0 && S.hp <= 0) {
      if (!drzi) return this.hurt(1, true);
      S.hp = 1;
    }
    this.chceKourit();
    // láhev v batohu večer nevydrží
    if (stranka('pije') && hour() >= 19 && this.mode === 'volno' && !this.spi() && !dnes('pil')) {
      // zamčená láhev vydrží. Udělá totéž, jako když si ji hráč dá sám
      const l = S.inv.find(vecerni);
      if (l) {
        snezTise(this as any, S.inv, l);
        this.ui.toast('Jen jednu. Na zahřátí', 'vodka', -1);
      }
    }
    if (ucin('nakaza') && !um('lecNakaza') && R.ch(min / 900)) for (const q of S.parta) if (!lezi(q) && R.ch(0.4)) pridejZdravi(this, q, -12);
    // mráz, který trvá: z prochladnutí je nachlazení
    if (S.warm < 14 && !stranka('otuzilec') && R.ch((min / 160) * vliv.nemocV()) && dejUc('nachlaz', 1440))
      this.ui.toast('Nachlazení. Chce to čaj', 'cold', -1);
  }
  private low = new Set<string>();
  /** Když něco dochází, řekne to jednou, i když ukazatele nejsou zrovna vidět. */
  private warn() {
    for (const [k, cs] of [
      ['warm', this.floor ? 'Mrzneš. Zatop' : 'Mrzneš. Najdi oheň'],
      ['water', 'Máš žízeň'],
      ['food', 'Máš hlad'],
      ['nrg', 'Padáš únavou']
    ] as const) {
      const v = S[k];
      if (v < 22 && !this.low.has(k)) {
        this.low.add(k);
        this.ui.toast(cs, k, -1);
        audio.sfx('miss', { vol: 0.5 });
      } else if (v > 40) this.low.delete(k);
    }
  }
  /** Oheň nablízku; hra k tomu přidá sudy a ohniště. */
  fireNear(): boolean {
    return this.warmSpot();
  }
  /** U běžícího kotle a pece je teplo. */
  warmSpot() {
    if (this.floor || !this.yard) return false;
    for (const m of this.yard.y.m)
      if (
        (m.k === 'kotel' || m.k === 'pec' || m.k === 'pekarna') &&
        this.yard.rt.get(m)?.st === 'jede' &&
        Math.abs(m.x + 0.5 - this.me.x) < 4 &&
        Math.abs(m.z + 0.5 - this.me.z) < 4
      )
        return true;
    return false;
  }
  /** Kolik záření projde maskou. Plynovka si sama vezme nový filtr z batohu. */
  private maska(min: number) {
    const m = S.eq.oblicej,
      projde = pustiMaska(m);
    if (m?.i !== 'gp5') return projde;
    // filtr chrání jen tolik minut, kolik v něm zbývá; na zbytek se vezme další, a když není, prochází půlka
    let zb = min,
      novy = false;
    while (zb > 1e-6) {
      if (!(S.filt! > 1e-6)) {
        const f = S.inv.find(s => s.i === 'filtr');
        if (!f) break;
        take(S.inv, f);
        S.filt = 90;
        novy = true;
      }
      const k = Math.min(zb, S.filt!);
      S.filt! -= k;
      zb -= k;
    }
    S.filt = S.filt! > 1e-6 ? S.filt : 0;
    if (novy) this.ui.toast('Nový filtr v plynovce', 'mask', 1);
    if (zb < min && !S.filt && !has(S.inv, 'filtr')) this.ui.toast('Filtr je plný', 'mask', -1);
    const bez = pustiMaska(m, false);
    return min > 0 ? ((min - zb) * projde + zb * bez) / min : S.filt ? projde : bez;
  }
  newDay() {
    naraz(this.newDayPo());
  }
  *newDayPo(): Kousky {}
  /** Nový den uprostřed běžícího času. */
  private *pulnoc(): Kousky {
    if (PO.smi()) yield* this.newDayPo();
    else this.newDay();
  }
  /** Zprávy z noci a ranní návštěva počkají, až je hráč vzhůru. */
  ranoTed() {}
  /** Záření v místě hráče (jednotky za minutu). */
  rad(x = this.me.x, z = this.me.z) {
    if (this.floor) return this.house(this.floor.b.id, this.floor.sec).zar || 0;
    const s = this.city.splat,
      v = s.d[s.pole(x, z) + 3] / 255;
    return v > 0.35 ? v * 0.9 * zareniK() : 0;
  }
  /** `kdo` = čí rána to byla; bez něj za pád nemůže nikdo, ani ten, kdo hráče složil minule. */
  hurt(n: number, soft = false, cim: 'mraz' | 'hlad' | 'rany' = 'rany', kdo: Game['zabil'] = null) {
    // kdo už padl, tomu další rána nic neudělá a nezmění, na co padl
    if (this.mode === 'konec' && S.hp <= 0) return;
    this.cim = cim;
    this.zabil = kdo;
    S.hp -= n;
    if (S.hp <= 0 && maJm('placici') && !dnes('placici')) {
      pouzij('placici');
      S.hp = 1;
      this.ui.banner('Ikona pláče', 'Ještě není čas');
    }
    if (!soft) {
      this.e.flash = 0.5;
      this.e.shake = Math.min(1.2, n / 12);
      this.ui.flash();
    }
    if (S.hp <= 0) {
      S.hp = 0;
      if (this.mode !== 'konec') this.die();
    }
    this.ui.hud();
  }
  /** Co vrátit, kdyby hráč padl uprostřed práce: materiál, který si na ni odložil. */
  rozdelano: (() => void) | undefined;
  async die() {
    this.rozdelano?.();
    if (zacTu()) return zacPad(this);
    this.mode = 'konec';
    this.lock = true;
    this.me.path = [];
    stat('smrti');
    // v tvrdém režimu platí konec hned: obnovená stránka nesmí mrtvého vrátit do hry
    if (S.tvrdy) {
      S.hp = 0;
      save(false);
    }
    audio.sfx('death');
    audio.scene('prohra');
    this.me.st = 'mrtvy';
    this.me.play('die');
    await wait(1800);
    this.ui.dead();
  }
  /** Uložená hra, ve které postava v tvrdém režimu zemřela: zůstává po ní svět a štafeta, nic víc. */
  poKonci() {
    if (!S.tvrdy || S.hp > 0) return false;
    this.mode = 'konec';
    this.lock = true;
    this.me.path = [];
    this.me.st = 'mrtvy';
    this.me.play('die');
    audio.scene('prohra');
    this.ui.dead();
    return true;
  }
  /** Po prohře: hra pokračuje doma. */
  revive(uloz = true) {
    this.me.st = 'klid';
    this.me.moving = false;
    this.me.play('idle');
    this.me.fx = {};
    this.mode = 'volno';
    this.lock = false;
    this.zabil = null;
    this.cim = '';
    if (!this.floor) this.packSeen();
    this.domu();
    if (uloz) this.save();
  }
  /** Přidá zkušenosti. Vrátí, kolik jich s bonusy opravdu přibylo. */
  xp(n: number): number {
    // nová úroveň vrací život, mrtvého ale nevzkřísí
    if (this.poSmrti()) return 0;
    const zisk = Math.round(n * (1 + mod('xp') / 100));
    S.xp += zisk;
    const pred = S.lvl;
    while (S.xp >= need(S.lvl)) {
      S.xp -= need(S.lvl);
      S.lvl++;
      S.pts++;
      S.hp = maxHp();
      // nabídka, kterou si hráč už prohlédl a odložil, na něj počká; další se losuje, až si vybere
      if (!S.pick?.length) S.pick = this.offer();
      if (!uvodTicho()) audio.sfx('level_up');
    }
    // okno s výběrem nechá napřed doznít, co se právě stalo: výsledek, hodnost, světla kolem
    if (S.lvl > pred) SPD.sim ? this.ui.level() : this.povyseni();
    this.ui.hud();
    return zisk;
  }
  private povysT = 0;
  /** Výběr schopnosti počká, až dohraje scéna nebo pohled z očí a až se zavře okno, které je zrovna otevřené. */
  private povyseni() {
    clearTimeout(this.povysT);
    this.povysT = window.setTimeout(() => {
      if (!S || !cekaUroven() || this.ui.cur === 'level') return;
      // komu se zrovna někdo dívá přes rameno, toho výběr nevyruší
      this.scena || this.e.reziser || this.ui.cur || this.plizi || this.mode === 'boj' ? this.povyseni() : this.ui.level(true);
    }, 900);
  }
  /** Tři karty zvyků na novou úroveň. `uz` = co už leží na stole: zůstane, dokud to hráči má co dát. `r` = čím se losuje. */
  offer(uz: string[] = [], r: Rng = R): string[] {
    const l = mod('rare'),
      // karta, která s žádným číslem nehne, by byla jen promarněná volba
      P = PERKS.filter(p => (S.perks[p.id] || 0) < (p.max || 1) && uzitecny(p)),
      o = uz.filter(id => P.some(p => p.id === id));
    while (o.length < 3 && o.length < P.length) {
      const q = (r.w({ 0: 58, 1: 28, 2: 11 + l / 12, 3: 3 + l / 20, 4: 1 + l / 40 } as any) as any) * 1,
        c = P.filter(p => p.q === q && !o.includes(p.id));
      if (c.length) o.push(r.pick(c).id);
    }
    return o;
  }
  /**
   * Karty, které si hráč vybere k vlastnosti `a`. Bod z ní se počítá napřed: co už s ním nic nepřidá, to vystřídá jiná karta
   * na stejném místě. Losuje se pořád stejně, takže u téže vlastnosti leží vždycky totéž.
   */
  offerK(a: Attr, uz: string[] = S.pick || []): string[] {
    S.a[a]++;
    try {
      const n = this.offer(uz, rng([S.seed, S.lvl, S.pts, a, ...uz].join())),
        nove = n.filter(id => !uz.includes(id));
      return uz.length ? [...uz.map(id => (n.includes(id) ? id : nove.shift())), ...nove].filter((id): id is string => !!id) : n;
    } finally {
      S.a[a]--;
    }
  }
  // ——— klid domu ———
  calm(d: number, why: string, ic = 'quiet', za = 0) {
    const F = this.floor;
    if (!F) return;
    const h = this.house(F.b.id, F.sec);
    // pod městem už domovní řád neplatí
    if (h.mine || teploPodz() != null || (!h.rules.length && d < 0 && d > -15)) return;
    if (d < 0) d *= (um('ticKlid') ? 0.15 : S.perks.domovnik ? 0.5 : 1) * (h.tv ? 0.4 : 1);
    const a = h.klid;
    h.klid = clamp(h.klid + d, 0, 100);
    if (za) return void (setTimeout(() => this.floor === F && this.klidRekni(a, h.klid, d, why, ic), za), this.ui.hud());
    this.klidRekni(a, h.klid, d, why, ic);
  }
  /** Co se s klidem domu stalo, `a` → `b`. */
  private klidRekni(a: number, b: number, d: number, why: string, ic: string) {
    if (Math.abs(d) >= 3) {
      this.ui.toast(why + ' ' + (d > 0 ? '+' : '−') + Math.abs(Math.round(d)), ic, d > 0 ? 1 : -1);
      if (d < 0) audio.sfx('topeni', { vol: 0.8, pan: R.f(-0.6, 0.6) });
    }
    if (a >= 30 && b < 30) {
      this.ui.banner('Dům se probudil', 'Nájemníci už nejsou zdvořilí');
      audio.sfx('siren', { vol: 0.4 });
    } else if (a >= 60 && b < 60) this.ui.toast('Nájemníci zneklidněli', 'tv', -1);
    this.music();
    this.ui.hud();
  }
  rule(id: string) {
    const F = this.floor;
    return !!F && teploPodz() == null && this.house(F.b.id, F.sec).rules.includes(id) && !this.house(F.b.id, F.sec).mine;
  }
  // ——— krok hráče ———
  /** Odchází od cizích dveří, které nechal otevřené. */
  private nezavrel() {
    const d = this.left;
    this.left = null;
    if (d?.open && this.floor && this.rule('dvere')) this.calm(-12, 'Nezavřeno', 'door');
  }
  krokHrace = (u: Unit) => {
    const F = this.floor,
      run = u.run,
      hm = !!F && this.isHome();
    if (hm && !this.wasHome) S.torch = false;
    this.wasHome = hm;
    if (F && !hm && teploPodz() == null) {
      const h = this.house(F.b.id, F.sec);
      if (!h.known && !h.mine && !uvodTicho(this)) {
        h.known = true;
        if (h.rules.length) {
          const rest = u.path.slice(),
            ga = this.goalAct;
          u.path = [];
          this.goalAct = null;
          this.ui.rules(h, F.b.no, () => {
            if (rest.length) this.me.goto(rest);
            this.goalAct = ga;
          });
        }
      }
    }
    const bl = F ? 1 : blato(this, u.x, u.z),
      sily = S.nrg > SILA_BEH;
    if (!this.flowing) this.pass((F ? MIN_DOMA : (run ? MIN_BEH : MIN_KROK) * bl) * (u.pliz ? 1.5 : 1));
    // kolik to bere síly, říká předem i nabídka Dojít a Běžet
    S.nrg = clamp(S.nrg - silaKroku(bl, run), 0, 100);
    if (!F) ctvrtTady(this as any);
    if (run) {
      // proč se neběhá pořád: řekne se to jednou, při prvním běhu
      if (!S.goals.beh) {
        S.goals.beh = 1;
        // na kolik metrů, to záleží na tom, v čem a po čem se běží
        const m = Math.round(dalekKrok(this, true));
        this.ui.toast(`Běh: jsi rychlejší, ale ${m ? `je tě slyšet na ${m} m a ` : ''}unaví tě`, 'run');
      }
    }
    // došly mu síly: zpomalí hned, ne až při příštím kliknutí
    if (run && sily !== S.nrg > SILA_BEH) this.rozbehni(this.chceBeh);
    krokZvuk(this, u, run);
    slysiKrok(this);
    if (!F && this.city.biome.snow > 0.3) this.print(u);
    krokV(this, u, run);
    stat('kroky');
    umim.dosahl(this);
    this.look2();
    umim.hledejPasti(this);
    // potichu kolem někoho, kdo o hráči neví
    if (!run && this.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && !u.angry && u.vis && u.dist(this.me) < 7) && R.ch(0.3))
      cvic('tic', 26, 'krok');
    if (F) {
      const r = this.room();
      uvidelVyjev(this as any, r);
      if (r?.type === 'schody' || r?.flat) {
        if (this.rule('zout') && S.boots && !this.isHome()) this.calm(-0.9, '');
        if (this.rule('ticho') && run && !maJm('domovoj')) this.calm(-2, '');
        if (this.rule('zhasni') && S.torch && r?.type === 'schody') this.calm(-1.6, '');
      }
      this.fronta();
      if (this.left && r?.type === 'schody') {
        const d = this.left;
        if (d.open && Math.abs(d.x - u.x) + Math.abs(d.z - u.z) > 2 && this.rule('dvere')) {
          this.nezavrel();
        }
      } else if (r?.flat) {
        const d = F.lvl.doors.find(d => d.kind === 'byt' && d.flat === r.flat);
        if (d?.open) this.left = d;
      }
      if (r?.flat && r.flat !== this.inFlat) this.entered(fk(F.b.id, F.sec, F.f, r.flat));
      this.inFlat = r?.flat || 0;
    }
    this.sense();
  };
  wasHome = false;
  inFlat = 0;
  /** Hráč vešel do bytu. */ entered(k: string) {
    void k;
  }
  poBoji(vyhra: boolean) {
    void vyhra;
  }
  killed(id: string) {
    void id;
  }
  zahnan(id: string) {
    void id;
  }
  searched(k: string, L: St[] = []) {
    void k;
    void L;
  }
  private print(u: Unit) {
    const p = this.prints,
      s = this.pi++ % 2 ? 0.11 : -0.11,
      m = new THREE.Matrix4().makeRotationY(u.tr).setPosition(u.px + Math.cos(u.tr) * s, 0.03, u.pz - Math.sin(u.tr) * s);
    const i = this.pi % 700;
    p.setMatrixAt(i, m);
    p.count = Math.max(p.count, Math.min(700, i + 1));
    p.instanceMatrix.needsUpdate = true;
  }
  /** Všimne si mě někdo? */
  /** pán kraje právě mluví, nikdo do toho neskočí */ uvod = false;
  sense() {
    if (this.mode !== 'volno') return;
    const h = this.floor && this.house(this.floor.b.id, this.floor.sec),
      vTme = umim.vTme(this);
    if (this.uvod) return;
    // kouř, nebo „zmizet“: pár minut ho nikdo nevidí
    if ((S.stats.kourdo || 0) > S.t) return;
    if (this.units.some(u => u.rec && u.vis && u.st !== 'mrtvy' && u.dist(this.me) <= 10))
      return void (this.floor?.b.vez != null ? panUvod(this as any) : sefUvod(this as any));
    for (const u of this.units) {
      if (!this.vnima(u)) continue;
      const d = u.dist(this.me),
        ten = u.a.look.kind === 'najemnik';
      if (!u.seen || (d <= 9 && !u.greet)) {
        if (ten && d <= 5 && !u.greet && !umim.uspany(u) && !vTme && !(h && h.tv)) {
          u.greet = 0.01;
          if (this.rule('pozdrav')) this.ui.toast('Pozdrav souseda', 'talk');
          if (Math.random() < 0.5) this.ui.float(u.head, say('najemnik'), '#a9d2ff');
        }
      }
      // přikrčeného si všímají postupně, to hlídá plížení
      if (this.me.pliz && !u.raid) continue;
      const see = this.kamVidi(u);
      if (see && d <= see * skrzMriz(this, u) && this.lvl.los([u.x, u.z], [this.me.x, this.me.z], true)) {
        // za plotem nebo za zastavěnými dveřmi: jen kouká, dokud k hráči nevede cesta
        if (u.marny && !this.lvl.path([u.x, u.z], [this.me.x, this.me.z], { boj: true, shut: u.foe!.ai !== 'smecka', max: 5000 })) continue;
        u.marny = false;
        this.alarm(u);
        return;
      }
    }
  }
  /** Kdo je vzhůru, na očích a hráče by vůbec řešil. */
  vnima(u: Unit): boolean {
    if (u.side !== 'zly' || u.st === 'mrtvy' || !u.vis || (u.spi || 0) > S.t) return false;
    if (stranka('psi') && (u.a.look.kind === 'pes' || u.foe!.id === 'ozarpes') && !u.angry) return false;
    return u.angry || !zvireci(u) || !maJm('kozichmatky');
  }
  /** Na kolik metrů si soupeř hráče právě teď všimne. 0 = nechá ho být. `zad` = počítá se, jako by k hráči stál zády. */
  kamVidi(u: Unit, zad = umim.zezadu(this, u)): number {
    const h = this.floor && this.house(this.floor.b.id, this.floor.sec),
      vTme = umim.vTme(this),
      pliz = this.me.pliz && !u.raid;
    if ((S.stats.kourdo || 0) > S.t) return 0;
    if (u.a.look.kind === 'najemnik' && !u.angry && h && (h.klid >= 30 || vTme)) return 0;
    if (!u.angry && smir(u)) return 0;
    // vojáci hrdinu nechají projít a v noci venku bílou tmu nevidí nikdo; kdo už po hráči jde nebo přišel plenit, ten se nedá
    if (!u.angry && !u.raid && ((u.foe!.fr === 'armada' && maJm('hvezda')) || (!this.floor && this.night() > 0.5 && maJm('bilatma')))) return 0;
    // kdo nevidí, ten pozná jen toho, do koho skoro narazí; přikrčeného ani to
    if (u.foe!.slepy) return pliz ? 0 : 1.4;
    const see =
      (u.raid ? Math.min(4.5, u.foe!.see) : u.foe!.see) *
      (this.floor ? 1 : vidiK() * dohled()) *
      ztiseni() *
      (S.torch && this.night() > 0.4 ? 1.35 : 1) *
      (this.me.run ? 1.35 : 1) *
      (this.night() > 0.6 && !S.torch ? 0.7 : 1) *
      (um('ticStin') ? 0.67 : 1) *
      (!this.floor && this.night() > 0.5 && maJm('bilatma') ? 0.1 : 1) *
      (u.foe!.fr === 'armada' && !u.angry && maJm('hvezda') ? 0 : 1) *
      (zad ? (um('ticOmrac') ? 0.28 : 0.6) : 1) *
      (vTme ? 0.45 : 1) *
      // přikrčený: zepředu o kus blíž, za zády skoro až k němu, a ve tmě ještě víc
      (pliz ? (zad ? 0.28 : 0.68) * (this.night() > 0.6 && !S.torch ? 0.8 : 1) : 1);
    return pliz ? see : Math.max(1, see);
  }
  /** Kdo sám nezaútočí: spí, je to klidný soused, nebo se s hráčem znají v dobrém. */
  klidny(u: Unit): boolean {
    if ((u.spi || 0) > S.t) return true;
    if (u.angry) return false;
    const h = this.floor && this.house(this.floor.b.id, this.floor.sec);
    return (
      (u.a.look.kind === 'najemnik' && !!h && (h.klid >= 30 || umim.vTme(this) || !!primluva(this.c, this.floor!.b.id, this.floor!.sec))) ||
      (stranka('psi') && (u.a.look.kind === 'pes' || u.foe!.id === 'ozarpes')) ||
      (zvireci(u) && maJm('kozichmatky')) ||
      smir(u)
    );
  }
  /** První, kdo hráče ohrožuje: zlý a na dohled. Klidný soused na schodech není důvod zůstat stát. */
  hrozi(): Unit | undefined {
    return this.units.find(u => u.side === 'zly' && u.st !== 'mrtvy' && u.vis && !this.klidny(u));
  }
  /** Tak blízko a na dohled musí soupeř být, aby začal boj. */
  naDosah(u: Unit) {
    return this.sees(u) && u.dist(this.me) <= u.foe!.see * 0.8 + 1;
  }
  alarm(u: Unit) {
    // když má obraz scéna nebo pohled z očí, nikdo do nich neskočí. Nájezd ano, ten je naopak ukončí
    if ((this.scena || this.e.reziser) && !u.raid) return;
    const zdalky = !u.raid && !this.naDosah(u);
    if (u.honi > 0 && zdalky) return;
    this.ui.float(u.head, '!', '#ff6a4a', true);
    const k = u.a.look.kind as string;
    audio.sfx(
      u.foe!.stroj
        ? 'pipnuti'
        : k === 'medved'
          ? 'medved'
          : k === 'vlk'
            ? 'vyti'
            : k === 'krysa'
              ? 'squeak'
              : u.foe!.ai === 'smecka'
                ? 'growl'
                : k === 'najemnik'
                  ? 'static'
                  : 'clank'
    );
    if (zdalky) {
      vstan(u);
      u.honi = 10;
      u.lure = undefined;
      u.t = 0;
      return this.ui.toast(`${u.name || u.foe!.cs} běží k tobě`, 'threat', -1);
    }
    this.fight(R() * 100 < 35 + mod('quiet') * 0.6 + (stranka('sest') ? 30 : 0) - (this.me.run ? 25 : 0) + this.zaskoci(u), u, true);
  }
  /** Běží za hráčem, kterého zahlédl z dálky. Boj začne, až bude blízko; když se mu hráč ztratí, nechá toho. */
  private zaHracem(u: Unit, dt: number, d: number): boolean {
    const F = u.foe!,
      kam = u.path[u.path.length - 1];
    u.honi -= dt;
    // v kouři hráče nevidí ani ten, kdo za ním už běží: doběhne tam, kde ho viděl naposled, a nechá toho
    const skryt = (S.stats.kourdo || 0) > S.t;
    let dal = u.honi > 0 && d < F.see * 2.6 && (u.spi || 0) <= S.t && !(skryt && !u.path.length);
    if (dal && !skryt && this.naDosah(u) && this.lvl.los([u.x, u.z], [this.me.x, this.me.z], true)) {
      u.honi = 0;
      u.path = [];
      this.alarm(u);
    } else if (dal && !skryt && u.t <= 0 && (!kam || Math.hypot(kam[0] - this.me.x, kam[1] - this.me.z) > 2)) {
      const p = this.lvl.path([u.x, u.z], [this.me.x, this.me.z], { boj: true, shut: F.ai !== 'smecka', busy: this.occu, max: 3000 });
      u.t = 0.5;
      u.run = true;
      u.spd = Math.max(F.spd * 2.1, 4.6);
      if (p) u.goto(p);
      else dal = false;
    }
    if (dal && u.honi > 0) return true;
    // setřásl ho, nebo už začal boj: zase chodí jako předtím
    u.honi = 0;
    u.run = false;
    u.spd = F.spd;
    if (!dal) u.path = [];
    if (this.mode === 'volno') {
      u.st = 'bloudi';
      u.t = 3;
    }
    return true;
  }
  fight(first: boolean, kdo?: Unit, vedi?: boolean) {
    void first;
    void kdo;
    void vedi;
  }
  // ——— co jde udělat ———
  /** Parťák, za kterým hráč zrovna jde. Počká na něj: kdyby si šli naproti, sešli by se na jedné dlaždici. */
  volam: Unit | null = null;
  /**
   * Kdo má dozimetr, ten se k práci na ulici postaví z té strany, kde to nezáří, a jde tam čistým polem. Bez něj jde nejkratší cestou.
   * Vrací cestu a kolik ozáření tam za `min` minut dostane; `null` = není co vybírat.
   */
  ciste(goal: P2[], min: number): { p: P2[]; davka: number } | null {
    if (this.floor || !has(S.inv, 'dozimetr')) return null;
    const S4: P2[] = [
        [0, 1],
        [0, -1],
        [1, 0],
        [-1, 0]
      ],
      busy = (x: number, z: number) => this.units.some(u => u.st !== 'mrtvy' && u.x === x && u.z === z),
      K = new Map<string, { q: P2; r: number }>();
    for (const [x, z] of goal)
      for (const [dx, dz] of S4) {
        const q: P2 = [x + dx, z + dz];
        if (this.lvl.free(...q) && [E_NONE, E_OPEN].includes(this.lvl.edge(q[0], q[1], -dx, -dz)) && !busy(...q))
          K.set(q.join(), { q, r: this.rad(...q) });
      }
    const L = [...K.values()];
    if (!L.some(k => k.r > 0)) return null;
    // nejdřív strany, kde to nezáří vůbec, pak ta nejslabší
    for (const r of [...new Set(L.map(k => k.r))].sort((a, b) => a - b)) {
      const p = this.lvl.path(
        [this.me.x, this.me.z],
        L.filter(k => k.r === r).map(k => k.q),
        { shut: true, busy, zar: (x, z) => this.rad(x, z) * 12 }
      );
      if (p) return { p, davka: this.davka(min, r) };
    }
    return null;
  }
  act(goal: P2 | P2[], near: boolean, f: () => void, run = false, /** kolik minut se tam bude stát */ min = 0): boolean {
    if (this.mode !== 'volno' || this.lock) return false;
    this.volam = null;
    this.ui.close();
    const busy = (x: number, z: number) => this.units.some(u => u.st !== 'mrtvy' && u.x === x && u.z === z),
      from: P2 = [this.me.x, this.me.z],
      p =
        (near && min && this.ciste((Array.isArray(goal[0]) ? goal : [goal]) as P2[], min)?.p) ||
        this.lvl.mine(() => this.lvl.path(from, goal, { near, shut: true, busy }) || this.lvl.path(from, goal, { near, shut: true }));
    if (!p) {
      const q = this.floor && this.lvl.path(from, goal, { near, shut: 2, busy });
      let a = from;
      for (const b of q || []) {
        const d = this.lvl.doorAt(a[0], a[1], b[0] - a[0], b[1] - a[1]);
        if (d && !d.open && d.kind === 'byt' && !this.mine(d)) {
          this.atDoor(d, run);
          return false;
        }
        a = b;
      }
      const zavren = !this.floor && this.yard?.live() && this.yard.odriznuto(from);
      this.ui.toast(zavren ? 'Cestu ti zavřely stroje. Zbourej některý (B)' : 'Tam se nedostanu', 'x', -1);
      return false;
    }
    this.aside(p);
    this.goalAct = f;
    this.goalKam = p[p.length - 1] || null;
    this.zbytek = null;
    this.rozbehni(run);
    this.me.goto(odMista(this, p));
    // kdo od rozdělané práce odejde, ten ji na dálku nedodělá
    if (p.length) this.ui.cancel = true;
    else {
      this.goalAct = null;
      f();
    }
    return true;
  }
  /** Zastaví hráče kvůli scéně, kterou nečekal. Vrácená funkce ho po ní pošle dál tam, kam šel. */
  zadrz(): () => void {
    const kam = this.me.path[this.me.path.length - 1],
      f = this.goalAct,
      run = this.me.run,
      kde = S.city,
      F = this.floor;
    this.me.path = [];
    this.goalAct = null;
    return () => {
      if (!kam || S.city !== kde || this.floor !== F || this.goalAct || this.me.path.length) return;
      if (this.act(kam, false, f || (() => {}), run) && !f) this.goalAct = null;
    };
  }
  /** Kdo stojí v cestě, ustoupí stranou, aby nikdo nezablokoval úzkou chodbu. */
  aside(p: P2[]) {
    const on = new Set(p.map(q => q.join()));
    for (const u of this.units) {
      if (u.st === 'mrtvy' || !on.has(u.x + ',' + u.z)) continue;
      let ok = false;
      for (let r = 1; r < 5 && !ok; r++)
        for (let a = -r; a <= r && !ok; a++)
          for (let b = -r; b <= r && !ok; b++) {
            const X = u.x + a,
              Z = u.z + b;
            if (Math.max(Math.abs(a), Math.abs(b)) !== r || !this.lvl.free(X, Z) || on.has(X + ',' + Z) || this.occu(X, Z)) continue;
            const q = this.lvl.path([u.x, u.z], [X, Z], { shut: true, max: 240 });
            if (q && q.length <= r + 3) {
              if (u.st === 'sedi') u.st = 'klid';
              u.goto(q);
              ok = true;
            }
          }
    }
  }
  /** Dveře do vlastního bytu. */
  mine(d: Door) {
    const F = this.floor;
    return !!F && d.kind === 'byt' && this.c.own.includes(fk(F.b.id, F.sec, F.f, d.flat));
  }
  /** Vnitřní dveře a dveře vlastního bytu se před hráčem otevřou samy. */
  otevriPred(x: number, z: number, a: number, b: number) {
    const F = this.floor,
      d = F && this.lvl.doorAt(x, z, a, b);
    if (!d || d.open || (d.kind !== 'vnitrni' && !this.mine(d))) return;
    F.setDoor(d, true);
    this.c.doors[d.id] = 1;
    dvereZvuk(d.mriz ? 'veznice' : F.b.kind, { vol: 0.35, dovnitr: d.kind === 'byt', f: F.f });
    this.look2();
  }
  /** Chce hráč běžet? S velkým nákladem mu běh nepřidá, tak jde krokem, ať klikl, nebo drží klávesu. */
  private chceBeh = false;
  rozbehni(chce: boolean) {
    this.chceBeh = chce;
    // kdo nemá sílu, jde krokem doopravdy: pomaleji, tišeji a bez příplatku za běh
    this.me.run = chce && S.nrg > SILA_BEH && tihne(true) > tihne() * 1.1;
    this.me.spd = this.speed(this.me.run);
  }
  speed(run: boolean) {
    return (this.floor ? 3.1 : 3.6) * (this.plizi && !run ? 0.55 : 1) * tihne(run && S.nrg > SILA_BEH) * (S.boots || !this.floor ? 1 : 0.85);
  }
  walk(x: number, z: number, run = false) {
    if (this.mode !== 'volno' || this.lock) return;
    let g: P2 = [x, z];
    const L = this.lvl;
    if (!L.mine(() => L.free(x, z))) {
      let b: P2 | null = null,
        bd = 9;
      for (let a = -3; a <= 3; a++)
        for (let c = -3; c <= 3; c++)
          if (L.free(x + a, z + c)) {
            const d = Math.hypot(a, c);
            if (d < bd) {
              bd = d;
              b = [x + a, z + c];
            }
          }
      if (!b) return;
      g = b;
    }
    if (this.act(g, false, () => {}, run)) this.goalAct = null;
    (this.mark.material as any).opacity = 0.9;
    this.mark.position.set(g[0] + 0.5, L.y + 0.05, g[1] + 0.5);
  }
  /** Věci položené na zem (batoh po smrti, kořist z těla). Zůstanou i po návratu. */
  drop(x: number, z: number, L: St[], cs: string, show = true) {
    // schody a chodba jsou byt 0: i to se zapíše, jinak by si pytel vypůjčil adresu z bytu vedle
    const F = this.floor,
      k = ['pytel', F ? F.lvl.id : 'ulice', x + ',' + z, cs, ...(F ? [F.rooms[F.map[this.lvl.i(x, z)]]?.flat ?? 0] : [])].join('|');
    // co leží venku, ukáže plán města
    if (!F && mujPytel(k)) odlozil(this.c, k);
    if (this.c.boxes[k]) for (const s of L) add(this.c.boxes[k], s);
    else this.c.boxes[k] = L;
    this.bags(show);
    return k;
  }
  private sacks: THREE.Object3D[] = [];
  bags(show = true) {
    const id = this.floor ? this.floor.lvl.id : 'ulice',
      L = this.lvl;
    for (const o of this.sacks) o.removeFromParent();
    this.sacks = [];
    for (const [k, l] of Object.entries(this.c.boxes)) {
      if (!k.startsWith('pytel|' + id + '|')) continue;
      if (!l.length) {
        delete this.c.boxes[k];
        L.boxes = L.boxes.filter(b => b.id !== k);
        continue;
      }
      const q = k.split('|');
      // schované věci: přesné místo se najde, až když tam hráč přijde
      if (q[2][0] === '?' && this.floor) {
        const n = +q[2].slice(1),
          C = this.floor.rooms
            .filter(r => r.flat === n)
            .flatMap(r => r.cells)
            .filter(p => L.free(...p)),
          p = C[hash(k) % Math.max(1, C.length)];
        if (!p) continue;
        // byt zůstane v názvu: podle něj se na mapě pozná, za kterými dveřmi pytel leží
        const h = ['pytel', id, p.join(','), q[3], n].join('|'),
          tam = this.c.boxes[h];
        delete this.c.boxes[k];
        // leží-li tam už jeden, obsah se sejde v něm: nic se nesmí přepsat
        if (tam) for (const s of l) add(tam, s);
        else this.c.boxes[h] = l;
        return this.bags(show);
      }
      const [x, z] = q[2].split(',').map(Number);
      if (!L.in(x, z)) continue;
      if (!L.boxes.some(b => b.id === k))
        L.boxes.push({
          id: k,
          kind: 'kufr',
          cs: q[3],
          x,
          z,
          w: 1,
          d: 1,
          tbl: 'kufr',
          seed: 1,
          h: 0.3,
          room: this.floor ? this.floor.map[L.i(x, z)] : undefined
        });
      if (q[3] === 'Tvůj batoh' || show) {
        const m = sack();
        m.position.set(x + 0.5, L.y, z + 0.5);
        (this.floor ? this.floor.root : this.view.root).add(m);
        this.sacks.push(m);
      }
    }
  }
  boxTiles(b: Box): P2[] {
    const t: P2[] = [];
    for (let z = 0; z < b.d; z++) for (let x = 0; x < b.w; x++) t.push([b.x + x, b.z + z]);
    return t;
  }
  opened(b: Box) {
    return !!this.c.boxes[b.id];
  }
  empty(b: Box) {
    const L = this.c.boxes[b.id];
    // zařízení vagonů je koupené z depa, ne cizí byt: slouží jako sklad
    if (naVlaku() && this.isStore(b)) return true;
    // vlastní ponk nebo ošetřovna nic neschovává, i když do ní hráč ještě nesáhl
    return L ? !L.length : this.isStore(b) && prazdnaStanice(this.c, this.klicBytu(b), b);
  }
  /** Skříň, ve které může něco být a hráč se do ní ještě nepodíval. Sem posílají úkoly i rady, kde co hledat. */
  neprohledana(b: Box) {
    return !this.opened(b) && !this.empty(b);
  }
  /** Ve kterém bytě ta věc stojí. */
  klicBytu(b: Box) {
    const F = this.floor!;
    return fk(F.b.id, F.sec, F.f, F.rooms[b.room!].flat);
  }
  isStore(b: Box) {
    const F = this.floor;
    return !!F && b.room != null && this.c.own.includes(fk(F.b.id, F.sec, F.f, F.rooms[b.room].flat));
  }
  async search(b: Box, run = false, odemceno = false) {
    this.act(
      this.boxTiles(b),
      true,
      async () => {
        this.me.face(b.x + (b.w - 1) / 2, b.z + (b.d - 1) / 2);
        const c = this.c;
        if (this.isStore(b) && this.empty(b)) return this.ui.bag();
        if (c.boxes[b.id]) {
          vyberTip(this, b, c.boxes[b.id]);
          this.ui.loot(b, c.boxes[b.id], false);
          vUkolech.hromadka(this as any, b.id);
          return;
        }
        const z = umim.zvlast(b),
          trez = z === 'trezor';
        // zlatý klíč otevře každý trezor sám, jinak se hráč nejdřív rozhodne, jak na něj. Co už jednou odemkl, na to se neptá
        if (z && !odemceno && !c.gone?.['trez|' + b.id] && !(trez && maJm('zlatyklic'))) return this.ui.trezor(b);
        this.lock = true;
        this.me.play('search');
        audio.sfx('search');
        const ok = await this.ui.busy(this.isStore(b) ? 500 : 1050, b.cs);
        this.lock = false;
        this.me.play('idle');
        if (!ok || this.mode !== 'volno') return;
        this.pass(8);
        if (this.poSmrti()) return;
        const L = (c.boxes[b.id] = this.roll(b));
        if (trez && um('zamTrezor')) add(L, mk(R.pick(['dolary', 'kava', 'vonavka', 'dziny', 'hodinky', 'cip', 'kazeta', 'cokolada']), 1, 40));
        stat('prohledano');
        const own = this.isStore(b);
        if (this.floor && !own && b.room != null && this.floor.rooms[b.room].flat > 0) {
          // byt je jen to, kde se bydlí: strojovna ani sklep ne
          if (this.floor.byty) stat('byty');
          pohVKrabici(b.tbl);
          this.searched(fk(this.floor.b.id, this.floor.sec, this.floor.f, this.floor.rooms[b.room].flat), L);
        }
        vyberTip(this, b, L);
        if (!own) this.xp(3);
        this.ui.loot(b, L, true);
        if (!own) this.svedek();
        this.save();
      },
      run
    );
  }
  /** Trezor, hrob, rakev: způsob si hráč vybral v okénku. Vrací, jestli se otevřelo; „hotovo“ = není co prohledávat. */
  async trezorDo(b: Box, how: string): Promise<boolean | 'hotovo'> {
    const ok = await this.naTrezor(b, how);
    // odemčené zůstane odemčené, i když prohledávání něco přeruší
    if (ok === true) {
      (this.c.gone ||= {})['trez|' + b.id] = 1;
      this.save();
    }
    return ok;
  }
  private async naTrezor(b: Box, how: string): Promise<boolean | 'hotovo'> {
    this.me.face(b.x + (b.w - 1) / 2, b.z + (b.d - 1) / 2);
    if (how === 'svicka') return (await umim.svicka(this, b), 'hotovo');
    if (how === 'kopat') return umim.vykopat(this);
    if (how === 'viko') return umim.viko(this);
    if (how === 'kouzlo') return (umim.dnesKouzlo(true), true);
    if (how === 'kod') {
      S.kody!--;
      this.ui.toast('Kód seděl', 'safe', 1);
      return true;
    }
    if (how === 'vrtat') {
      // diamant projde vším: jistota za cenu korunky a rámusu
      if (!has(S.inv, 'vrtak')) return false;
      this.lock = true;
      this.me.play('search');
      audio.sfx('svar');
      const ok = await this.ui.busy(2200, 'Trezor');
      this.lock = false;
      this.me.play('idle');
      // nedokončená práce nic nestojí a nic nezmění
      if (ok === false || this.mode !== 'volno' || !odpracuj(this as never, 20, stranou([S.inv], [['vrtak', 1]]))) return false;
      cvic('mec', 40, 'trezor');
      this.calm(-8, 'Vrtání', 'gears');
      rana(this, b.x, b.z, RANA.dvere);
      this.ui.toast('Provrtáno', 'safe', 1);
      return true;
    }
    const silou = how === 'silou',
      p = this.sanceTrezor();
    this.lock = true;
    this.me.play(silou ? 'attack' : 'search');
    audio.sfx(silou ? 'clank' : 'locked');
    const cele = await this.ui.busy(1300, silou ? 'Panty' : 'Trezor');
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno') return false;
    this.pass(12);
    if (this.poSmrti()) return false;
    if (silou) {
      // kdo na to má, vyrve dvířka i s panty
      this.e.shake = 0.5;
      S.nrg = clamp(S.nrg - 6, 0, 100);
      cvic('tez', 56, 'trezor');
      this.calm(-14, 'Rána', 'fist');
      this.ui.toast('Panty povolily', 'fist', 1);
      rana(this, b.x, b.z, RANA.dum);
      return true;
    }
    const ok = hod(p, 'trezor').ok,
      jiste = umim.dratDrzi();
    cvic('zam', ok ? 78 : 58, 'trezor');
    if (!jiste) spend([S.inv], 'drat', 1);
    if (ok) return true;
    this.ui.toast(jiste ? 'Zámek drží' : 'Drát praskl', 'lock', -1);
    this.calm(-4, 'Rámus', 'lock');
    rana(this, b.x, b.z, RANA.naradi);
    return false;
  }
  /** Vidí někdo, jak hráč sahá na cizí? Ozve se a dům si to zapamatuje. */
  svedek(hur = 1) {
    if (!this.floor || um('ticKradez')) return;
    const skryty = umim.skryty(this),
      w =
        !skryty &&
        this.units.find(
          u =>
            u.foe &&
            u.a.look.kind === 'najemnik' &&
            u.st !== 'mrtvy' &&
            !umim.uspany(u) &&
            u.vis &&
            u.dist(this.me) < 9 &&
            this.lvl.los([u.x, u.z], [this.me.x, this.me.z])
        );
    if (w) {
      this.ui.float(w.head, R.pick(['To není vaše!', 'Zloděj!', 'Pusťte to!']), '#a9d2ff');
      this.calm(-14 * hur, w.a.look.female ? 'Nájemnice tě viděla' : 'Nájemník tě viděl', 'eye');
      w.face(this.me.x, this.me.z);
      w.zjev = 6;
      if (R.ch(0.25 * hur)) w.angry = true;
    }
    // kdo spí, ten nic neviděl, pokud ho to nevzbudí
    for (const u of this.units) if (u.cin === 'spi' && !umim.uspany(u) && u.dist(this.me) < 9 && R.ch(0.3 * hur)) vzbud(this, u);
    const z =
      !skryty && this.units.find(u => u.side === 'npc' && u.cin !== 'spi' && !umim.uspany(u) && u.vis && u.npc && !u.crew && u.dist(this.me) < 9);
    if (z) this.videl(z);
  }
  /** Jde ten kus rozebrat? Vlastní nábytek taky, jen ne postavená stanice: ta se stěhuje. */
  scrap(b: Box) {
    // co si lidé postavili a zařídili, to se jim pod rukama nerozebírá
    if (!SCRAP[b.kind as string] || !this.floor || b.room == null || this.floor.o.zije) return false;
    if (!this.isStore(b)) return true;
    if (naVlaku()) return false;
    // k palandám patří všechny, které jejich vylepšením přibyly
    return !jeStanice(this.c, this.klicBytu(b), b) && !((b.kind as string) === 'palanda' && this.c.stations.palanda);
  }
  /** Co z toho kusu bude: nejmíň a nejvíc. Bez nářadí se půlka zničí, doma je ale na všechno čas. */
  zRozebrani(b: Box) {
    const naradi = this.crowKind() !== 'noha' || has(S.inv, 'hasak') > 0 || [S.eq.zbran, S.eq.zbran2].some(s => s?.i === 'hasak'),
      cele = naradi || this.isStore(b),
      umi = 1 + mod('oprava') / 100,
      // co si hráč stloukl sám, z toho nedostane víc, než do toho dal: vždycky o kousek míň
      strop = this.vlastniVyrobek(b) ? Object.fromEntries(cenaKusu(b.kind as string).map(([i, n]) => [i, Math.max(1, n - 1)])) : {};
    return {
      naradi,
      cele,
      min: naradi ? 12 : 25,
      co: (SCRAP[b.kind as string] || []).map(([i, n]) => {
        const x = Math.min((cele ? n : n / 2) * umi * (i === 'prkna' && has(S.inv, 'pila') ? 1.5 : 1), strop[i] ?? 1e9);
        return { i, x, od: Math.max(1, Math.floor(x)), do: Math.max(1, Math.ceil(x)) };
      })
    };
  }
  /** Nábytek, který si hráč postavil doma a umí ho sám vyrobit. */
  vlastniVyrobek(b: Box): boolean {
    return (
      VYROBIT.includes(b.kind as string) &&
      this.isStore(b) &&
      !!this.c.puts[this.klicBytu(b)]?.some(p => p.k === b.kind && Math.abs(p.x - b.x - b.w / 2) < 0.1 && Math.abs(p.z - b.z - b.d / 2) < 0.1)
    );
  }
  /** Prázdný nábytek na dosah, od nejbližšího. */
  kRozebrani(): Box[] {
    const F = this.floor;
    // co stojí na obydlené stanici, to někomu patří
    if (!F || this.me.moving || (F.b.stanic != null && F.f < 0)) return [];
    const d = (b: Box) => Math.hypot(b.x + b.w / 2 - this.me.px, b.z + b.d / 2 - this.me.pz) - (b.w + b.d - 2) * 0.25;
    return F.nabytek()
      .filter(b => this.scrap(b) && this.visRooms.has(b.room!) && d(b) < 2.1)
      .sort((a, b) => d(a) - d(b))
      .slice(0, 2);
  }
  async takeApart(b: Box) {
    this.act(this.boxTiles(b), true, async () => {
      const moje = this.isStore(b),
        sut = (b.kind as string) === 'sut',
        vlastni = this.vlastniVyrobek(b),
        z = this.zRozebrani(b);
      this.me.face(b.x + (b.w - 1) / 2, b.z + (b.d - 1) / 2);
      this.lock = true;
      this.me.play('attack');
      audio.sfx('clank');
      const ok = await this.ui.busy(z.naradi ? 1200 : 2200, sut ? 'Odklízím' : 'Rozebírám');
      this.lock = false;
      this.me.play('idle');
      if (!ok || this.mode !== 'volno') return;
      this.pass(z.min);
      if (this.poSmrti()) return;
      S.nrg = clamp(S.nrg - 3, 0, 100);
      if (!moje) {
        this.calm(this.rule('ticho') ? -20 : -7, 'Rámus', 'hammer');
        if (!sut) this.svedek(1.5);
      }
      const got: St[] = [];
      for (const { i, x } of z.co) {
        const m = Math.max(1, Math.floor(x + R()));
        add(S.inv, mk(i, m));
        add(got, mk(i, m));
      }
      cvic('mec', 24, 'rozebrat');
      // na tom, co si hráč stloukl sám, se nic nového nenaučí
      if (!vlastni) this.zRozebraneho(b.kind as string);
      if (moje) {
        const k = this.klicBytu(b),
          i = (this.c.puts[k] || []).findIndex(p => p.k === b.kind && Math.abs(p.x - b.x - b.w / 2) < 0.1 && Math.abs(p.z - b.z - b.d / 2) < 0.1);
        if (i >= 0) this.c.puts[k].splice(i, 1);
        else (this.c.gone ||= {})[b.id] = 1;
      } else (this.c.gone ||= {})[b.id] = 1;
      audio.sfx('build');
      got.forEach((s, j) =>
        setTimeout(() => this.ui.float([b.x + b.w / 2, this.lvl.y + 1, b.z + b.d / 2], `+${s.n} ${it(s).cs}`, '#f0dca0'), j * 260)
      );
      this.rebuild();
      if (!moje) rana(this, b.x, b.z, RANA.naradi);
      this.xp(2);
      this.ui.hud();
      this.save();
    });
  }
  /** Náhodná kořist podle schránky, nájemníka a štěstí. */
  /** Patro se bourá na halu: co kde leželo nebo ještě leží schované, odnesou dělníci do skladu. Vrací počet kusů. */
  vynesPatro(b: number, sec: number, f: number): number {
    const c = this.c,
      id = [b, sec, f].join('/'),
      ja = this.floor,
      tady = ja && ja.lvl.id === id,
      F = tady ? ja : new Floor(this.city.blds[b], sec, f, c.seed, { gone: c.gone, kraj: c.kraj, ...this.svetlaPatra(b, sec, f) });
    let n = 0;
    const dej = (L: St[]) => {
      for (const s of L) add(S.store, s);
      n += L.reduce((a, s) => a + s.n, 0);
    };
    this.floor = F;
    for (const q of F.lvl.boxes) if (!c.boxes[q.id]) dej(this.roll(q));
    this.floor = ja;
    if (!tady) F.dispose();
    for (const k of Object.keys(c.boxes))
      if (k.startsWith(id + ':') || k.startsWith(`pytel|${id}|`)) {
        dej(c.boxes[k]);
        delete c.boxes[k];
      }
    return n;
  }
  roll(b: Box): St[] {
    const F = this.floor,
      fl = F && b.room != null ? F.flat(F.rooms[b.room].flat) : null,
      th = fl ? THEME[fl.theme] : null,
      base = LOOT[b.tbl] || LOOT.krabice,
      kraj = this.c.kraj,
      T = base.concat(th?.add.filter(a => patri(a[0], b.tbl)).map(a => [a[0], a[1] * 1.1, a[2]] as any) || []).concat(
        (MISTNI[kraj] || [])
          .filter(i => patri(i, b.tbl))
          // čeho je v kraji plná halda, to neleží po jednom kusu
          .map(i => [i, ITEMS[i].slot || ITEMS[i].q > 2 ? 0.5 : 1.4, ITEMS[i].jen && ITEMS[i].val < 10 ? 8 : undefined] as any)
      ),
      luck = mod('rare'),
      // co ve skříni je, záleží na tom, jak na tom bylo město a člověk, který tu bydlel
      bl = fl && th && (F!.byty || jeDum(F!.b)) && !this.c.own.includes(fk(F!.b.id, F!.sec, F!.f, fl.n)) ? blahoB(fl.bl) : blahoM(this.c.id),
      W = (x: [string, number, number?]) =>
        x[1] * (ITEMS[x[0]].q >= 2 ? 1 + luck / 100 : 1) * vKraji(ITEMS[x[0]].kr, kraj) * vahaZ(x[0], this.c.id, bl),
      out: St[] = [],
      poor = fl?.theme === 'prazdny' ? 0.45 : 1,
      far = F ? 1 + F.f * 0.04 : 1,
      // jakou jakost výbava má, o tom rozhoduje město, dům, byt nebo místnost a nakonec schránka
      vByte = !!fl && !!th && (F!.byty || jeDum(F!.b)),
      z = clamp(
        zdrojB(this.c.id, {
          byt: vByte ? fl!.bl : undefined,
          dum: F?.b.kind,
          mistnost: F && b.room != null ? F.rooms[b.room].type : '',
          tbl: b.tbl
        }) +
          // co je zazděné nebo dobře schované, to si někdo šetřil
          (fl?.brick || umim.zvlast(b) ? 0.12 : 0),
        -1,
        1
      ),
      avg = (b.tbl === 'garaz' || b.tbl === 'vojsko' ? 3 : b.tbl === 'odpad' ? 1.1 : 1.75) * poor * far * pocetB(bl) * (1 + mod('loot') / 100);
    let n = Math.floor(avg + R.f(-0.9, 1.3));
    if (R.ch(0.13) && !(b.tbl === 'vojsko')) n = 0;
    if (R.ch(0.06)) n += 2;
    // plný pytel ani hromada nemůžou být prázdné
    n = clamp(n, b.tbl === 'trezor' ? 2 : PLNE.includes(b.tbl) ? 1 : 0, 6);
    // v trezoru je vždycky aspoň jedna věc, kvůli které ho někdo zamykal
    const cenne = b.tbl === 'trezor' ? T.filter(x => ITEMS[x[0]].q >= 2) : T;
    for (let i = 0; i < n; i++) {
      const L = i ? T : cenne;
      let k = R() * L.reduce((a, x) => a + W(x), 0);
      for (const x of L) {
        k -= W(x);
        if (k <= 0) {
          const s = mk(x[0], R.int(1, x[2] || 1), luck + (F ? F.f * 2 : 0), 0, z);
          if (druhVeci(it(s))) s.o = sesleQ(z, s.q || 0, R());
          add(out, s);
          break;
        }
      }
    }
    const jm = pojmenovana(
      kraj,
      { trezor: 0.03, zbrane: 0.016, vojsko: 0.02, kufr: 0.004, sklep: 0.008, oltar: 0.02, sarkofag: 0.03, truhla: 0.004 }[b.tbl as 'trezor'] ||
        0.0008
    );
    if (jm) out.push(jm);
    // na začátku se brzy najde, co chce rypadlo a kamna; ale jen tam, kde to může být
    if ((S.stats.nakamna || 0) < 2 && (S.stats.prohledano || 0) < 60 && DO_KAMEN.includes(b.tbl)) {
      const d = S.stats.nakamna || 0;
      add(out, d ? mk('cihly', 1) : mk('soucastky', 2));
      S.stats.nakamna = d + 1;
    }
    return out.sort((a, c) => it(a).q + (a.q || 0) - (it(c).q + (c.q || 0)));
  }
  // ——— dveře ———
  doorTiles(d: Door): P2[] {
    return d.side === 'N'
      ? [
          [d.x, d.z],
          [d.x, d.z - 1]
        ]
      : [
          [d.x, d.z],
          [d.x - 1, d.z]
        ];
  }
  atDoor(d: Door, run = false) {
    if (!this.floor) return;
    const F = this.floor!,
      T = this.doorTiles(d),
      mine = F.flat(d.flat) && this.c.own.includes(fk(F.b.id, F.sec, F.f, d.flat));
    this.act(
      T,
      false,
      () => {
        this.me.face(...(T.find(t => t[0] !== this.me.x || t[1] !== this.me.z) || T[0]));
        // k sobě domů se rovnou vejde, ne jen otevře
        if (mine && !this.isHome()) return this.dovnitr(d);
        if (d.kind !== 'byt' || mine || d.open) {
          this.setDoor(d, !d.open);
          return;
        }
        this.ui.door(d, F.flat(d.flat)!);
      },
      run
    );
  }
  /** Otevře vlastní dveře a dojde za práh. */
  private dovnitr(d: Door) {
    const F = this.floor!;
    if (!d.open) this.setDoor(d, true);
    const p = this.lvl.path(
      [this.me.x, this.me.z],
      F.rooms
        .filter(r => r.flat === d.flat)
        .flatMap(r => r.cells)
        .filter(c => this.lvl.free(...c) && Math.abs(c[0] - d.x) + Math.abs(c[1] - d.z) > 1),
      { shut: true }
    );
    if (p) this.act(p[p.length - 1] || [this.me.x, this.me.z], false, () => {});
  }
  /** Zámek je překonaný. Počítá se jen cizí, který opravdu držel, a každý jednou. */
  private odemkl(d: Door) {
    const F = this.floor!;
    if (d.lock > 0 && !this.c.own.includes(fk(F.b.id, F.sec, F.f, d.flat))) {
      odemceno(d.id);
      stat('dvere');
    }
    d.lock = 0;
  }
  setDoor(d: Door, open: boolean, how = '') {
    const F = this.floor!;
    F.setDoor(d, open);
    this.c.doors[d.id] = open ? 1 : 2;
    dvereZvuk(d.mriz ? 'veznice' : F.b.kind, { vol: how === 'pacidlo' ? 1 : 0.6, dovnitr: d.kind === 'byt', f: F.f });
    if (d.kind === 'byt' && open) {
      const h = this.house(F.b.id, F.sec),
        mine = this.c.own.includes(fk(F.b.id, F.sec, F.f, d.flat));
      if (!mine && how !== 'balkon' && this.rule('zvon') && !h.rung?.[d.id]) this.calm(-24, 'Bez klepání', 'klepat');
    }
    if (!open && this.left === d) {
      this.left = null;
      if (this.rule('dvere')) this.calm(2, '');
    }
    this.look2();
    this.sense();
    if (this.floor) this.floor.lvl.doors = this.floor.lvl.doors;
  }
  /** Z čeho se skládá šance na zámek: [popis, body]. */
  lockRozpis(d: Door): [string, number][] {
    const o: [string, number][] = [
      ['základ', 66],
      ['dovednost a výbava', Math.round(mod('lock'))]
    ];
    if (d.lock) o.push(['zámek ' + ['', 'běžný', 'dobrý', 'trezorový'][d.lock], -d.lock * 26]);
    if (has(S.inv, 'paklice')) o.push(['sada paklíčů', 12]);
    return o;
  }
  crowRozpis(d: Door): [string, number][] {
    return pacRozpis(d.lock, this.crowKind());
  }
  trezorRozpis(): [string, number][] {
    const o: [string, number][] = [
      ['základ', 16],
      ['dovednost a výbava', Math.round(mod('lock'))]
    ];
    if (has(S.inv, 'paklice')) o.push(['sada paklíčů', 12]);
    return o;
  }
  sanceTrezor() {
    return clamp(
      this.trezorRozpis().reduce((a, x) => a + x[1], 0),
      5,
      95
    );
  }
  lockChance(d: Door) {
    return Math.round(
      clamp(
        this.lockRozpis(d).reduce((a, x) => a + x[1], 0),
        5,
        97
      )
    );
  }
  crowKind(): Cim {
    return cimPaci();
  }
  crowChance(d: Door) {
    return pacSance(this.crowRozpis(d));
  }
  /** Kdo otevřel, ten přijde ke dveřím a stoupne si tak, aby ho hráč viděl. `kdo` = koho volá nejdřív, `pak` = co se stane, až dojde. */
  private kDverim(d: Door, kdo?: string, pak: () => void = () => {}) {
    const F = this.floor!,
      L = umim.zaDvermi(this, d).filter(u => !umim.uspany(u)),
      u = L.find(u => kdo && u.npc?.id === kdo) || L[0];
    if (!u) return pak();
    if (u.st === 'sedi') {
      u.st = 'klid';
      u.moving = true;
    }
    if (u.cin === 'spi') vzbud(this, u);
    vstan(u);
    const [dx, dz] = d.side === 'N' ? [d.x + 0.5, d.z] : [d.x, d.z + 0.5],
      dal = (c: P2) => Math.hypot(c[0] + 0.5 - dx, c[1] + 0.5 - dz),
      C = F.rooms
        .filter(r => r.flat === d.flat)
        .flatMap(r => r.cells)
        // o krok dál od prahu, ať se dá projít dovnitř
        .filter(c => this.lvl.free(...c) && dal(c) > 1 && dal(c) < 5)
        .map(c => [c, dal(c) + (this.lvl.los([this.me.x, this.me.z], c) ? 0 : 5)] as [P2, number])
        .sort((a, b) => a[1] - b[1])
        .map(x => x[0]);
    for (const c of C.slice(0, 7)) {
      const p = c[0] === u.x && c[1] === u.z ? [] : this.lvl.path([u.x, u.z], c, { shut: true, busy: this.occu });
      if (!p) continue;
      u.goto(p);
      u.t = 12;
      break;
    }
    if (SPD.sim) return pak();
    const t0 = performance.now(),
      cekej = () => {
        if (this.floor !== F || (u.st as string) === 'mrtvy' || this.mode === 'boj') return;
        if (u.path.length && performance.now() - t0 < 4000) return void setTimeout(cekej, 120);
        u.face(this.me.x, this.me.z);
        pak();
      };
    setTimeout(cekej, 250);
  }
  /** Jak se hráč naposledy dostal do cizího bytu: potichu, nebo s ránou. Podle toho začne boj s tím, kdo je uvnitř. */
  private vpad: { byt: string; tise: boolean; t: number } | null = null;
  private vstoupil(d: Door, tise: boolean) {
    const F = this.floor!;
    this.vpad = { byt: fk(F.b.id, F.sec, F.f, d.flat), tise, t: S.t };
  }
  /** O kolik líp nebo hůř začíná boj v bytě, kam hráč právě vešel. */
  private zaskoci(u: Unit): number {
    const F = this.floor,
      v = this.vpad,
      r = F?.room(u.x, u.z);
    return F && v && r && S.t - v.t < 15 && v.byt === fk(F.b.id, F.sec, F.f, r.flat)
      ? (v.tise ? ZASKOCI : -ZASKOCI) + (um('zamSluch') ? SLUCH : 0)
      : 0;
  }
  async doorDo(d: Door, how: string) {
    if (!this.floor?.flat(d.flat)) return;
    // patro se mezitím mohlo postavit znovu: platí dveře, které jsou vidět
    d = this.lvl.doors.find(q => q.id === d.id) || d;
    const F = this.floor!,
      fl = F.flat(d.flat)!,
      h = this.house(F.b.id, F.sec),
      k = fk(F.b.id, F.sec, F.f, d.flat),
      who = this.occ(F.b.id, F.sec, F.f, d.flat),
      uvnitr = umim.zaDvermi(this, d),
      // koho hráč uspal, ten klepání neslyší a otevřít nepřijde
      alive = uvnitr.some(u => !umim.uspany(u));
    if (how === 'zvonit') {
      (h.rung ||= {})[d.id] = Math.max(1, S.t);
      this.me.play('search');
      audio.sfx('klepani');
      await wait(950);
      this.me.play('idle');
      this.pass(1);
      if (this.rule('zvon')) this.calm(3, 'Slušné', 'klepat');
      cvic('rec', 8, 'zvonek');
      if (alive && who === 'lide') {
        this.ui.float([d.x + 0.5, F.y + 1.6, d.z + 0.5], 'Kdo je?', '#ffd9a0');
        d.lock = 0;
        this.setDoor(d, true);
        // kdo čekal na dopis, dostane ho rovnou mezi dveřmi
        this.kDverim(d, this.c.adr?.[k], () => this.predej(k));
        return 'otevreno';
      }
      if (alive && ['najemnik', 'najemnice', 'dva', 'domovnik'].includes(who)) {
        this.ui.float([d.x + 0.5, F.y + 1.6, d.z + 0.5], 'Šššš…', '#a9d2ff');
        if (h.klid > 70 && R.ch(0.45)) {
          d.lock = 0;
          this.setDoor(d, true);
          this.kDverim(d);
          return 'otevreno';
        }
        return 'sum';
      }
      if (alive) {
        this.ui.float([d.x + 0.5, F.y + 1.6, d.z + 0.5], R.pick(['Šramot…', 'Ticho!']), '#ffb09a');
        return 'nekdo';
      }
      if (uvnitr.length) {
        this.ui.float([d.x + 0.5, F.y + 1.6, d.z + 0.5], 'Chrr…', '#a9d2ff');
        return 'spi';
      }
      return 'nikdo';
    }
    if (how === 'otevrit' && !d.lock) {
      this.setDoor(d, true);
      return 'otevreno';
    }
    if (how === 'klice') {
      if (!h.klic) {
        const n = has(S.inv, 'klice'),
          p = umim.sanceKlice(d);
        this.lock = true;
        this.me.play('search');
        audio.sfx('locked', { vol: 0.4 });
        const cele = await this.ui.busy(700 + Math.min(4, n) * 260, 'Klíč po klíči');
        this.lock = false;
        this.me.play('idle');
        if (cele === false || this.mode !== 'volno') return 'nic';
        this.pass(2 + 2 * Math.min(4, n));
        if (this.poSmrti()) return 'nic';
        (h.kl ||= {})[d.id] = n;
        if (!hod(p, 'klice').ok) {
          cvic('zam', 8, 'klic');
          this.ui.toast('Žádný klíč nesedl', 'key', -1);
          return 'nic';
        }
        if (um('zamVchod')) h.klic = 1;
      }
      this.odemkl(d);
      this.vstoupil(d, true);
      this.setDoor(d, true);
      this.xp(5);
      cvic('zam', 12, 'klic');
      return 'otevreno';
    }
    if (['kouzlo', 'kyselina', 'svarecka', 'zed', 'dynamit', 'kopat', 'balkon'].includes(how)) return this.doorSilou(d, how, h);
    const p = how === 'drat' ? this.lockChance(d) : this.crowChance(d),
      tise = how === 'pacidlo' && um('tezPaka') && !h.paka;
    this.lock = true;
    this.me.play(how === 'drat' ? 'search' : 'attack');
    if (how === 'pacidlo') audio.sfx(this.crowKind() === 'pacidlo' ? 'paceni' : 'clank', { vol: tise ? 0.15 : 1 });
    else audio.sfx('locked');
    const cele = await this.ui.busy(
      how === 'drat' ? 1100 : 700,
      how === 'drat' ? 'Zámek' : { pacidlo: 'Páčidlo', sekera: 'Sekera', noha: 'Kopanec' }[this.crowKind()]
    );
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno') return 'nic';
    this.pass(how === 'drat' ? 6 : 3);
    // koho dorazí až kopanec, ten už dveře neotevře
    if (!this.poSmrti() && how === 'pacidlo' && this.crowKind() === 'noha') this.hurt(2, true);
    if (this.poSmrti()) return 'nic';
    if (tise) h.paka = 1;
    const v = hod(p, how === 'drat' ? 'zamek' : 'paceni');
    if (how === 'drat') {
      if (!umim.dratDrzi()) spend([S.inv], 'drat', 1);
      cvic('zam', (v.ok ? 34 : 20) + d.lock * 18, 'zamek' + d.lock);
    } else cvic('tez', 20 + d.lock * 10, 'dvere');
    if (how === 'pacidlo') {
      if (!tise) this.calm(this.rule('ticho') ? -28 : -11, 'Rána', 'crow');
      S.nrg = clamp(S.nrg - 2, 0, 100);
      if (this.crowKind() === 'noha') {
        S.nrg = clamp(S.nrg - 4, 0, 100);
      }
      if (!tise) rana(this, d.x, d.z, RANA.dvere);
    }
    if (v.ok) {
      this.vstoupil(d, how === 'drat' || tise);
      this.xp(6 + d.lock * 3);
      this.odemkl(d);
      this.setDoor(d, true, how);
      return 'otevreno';
    }
    audio.sfx('locked');
    this.ui.toast(how === 'drat' ? (umim.dratDrzi() ? 'Zámek drží' : 'Drát praskl') : 'Drží', 'lock', -1);
    void k;
    void fl;
    return 'nic';
  }
  /** Jedna rána do zamčených dveří uprostřed boje: stejná šance, síla i rámus jako jindy, jen se na nic nečeká. */
  vyrazVBoji(d: Door): boolean {
    const k = this.crowKind(),
      v = hod(this.crowChance(d), 'paceni');
    audio.sfx(k === 'pacidlo' ? 'paceni' : 'clank');
    cvic('tez', 20 + d.lock * 10, 'dvere');
    this.calm(this.rule('ticho') ? -28 : -11, 'Rána', 'crow');
    S.nrg = clamp(S.nrg - (k === 'noha' ? 6 : 2), 0, 100);
    if (!v.ok) {
      audio.sfx('locked');
      this.ui.toast('Drží', 'lock', -1);
      return false;
    }
    this.xp(6 + d.lock * 3);
    this.odemkl(d);
    this.setDoor(d, true, 'pacidlo');
    return true;
  }
  /** Cesty, které neselžou, ale něco stojí. */
  private async doorSilou(d: Door, how: string, h: House) {
    this.lock = true;
    this.me.play(how === 'kouzlo' || how === 'kyselina' || how === 'balkon' ? 'search' : 'attack');
    audio.sfx(how === 'kyselina' ? 'steam' : how === 'kouzlo' ? 'locked' : how === 'balkon' ? 'step_snow' : 'clank');
    const cele = await this.ui.busy(
      how === 'kopat' ? 2600 : 900,
      {
        kouzlo: 'Kouzlo',
        kyselina: 'Kyselina',
        svarecka: 'Svářečka',
        zed: 'Zeď',
        dynamit: 'Doutnák',
        kopat: 'Cihla po cihle',
        balkon: 'Nedívat se dolů'
      }[how]!
    );
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno') return 'nic';
    this.pass({ kouzlo: 1, kyselina: 3, svarecka: 12, zed: 6, dynamit: 2, kopat: 60, balkon: 5 }[how]!);
    if (this.poSmrti()) return 'nic';
    if (how === 'kouzlo') umim.dnesKouzlo(true);
    if (how === 'kyselina' && !(um('cheKyselina') && R.ch(0.8))) spend([S.inv], 'kyselina', 1);
    if (how === 'dynamit') {
      spend([S.inv], 'dynamit', 1);
      audio.sfx('explosion');
      this.e.shake = 1.4;
      this.e.flash = 0.6;
    }
    if (how === 'zed') {
      S.nrg = clamp(S.nrg - 8, 0, 100);
      this.calm(-30, 'Rána', 'brick');
      cvic('tez', 66, 'cihly');
    } else if (how === 'dynamit') this.calm(-45, 'Výbuch', 'burst');
    else if (how === 'kopat') S.nrg = clamp(S.nrg - 10, 0, 100);
    else if (how === 'svarecka') this.calm(-6, 'Smrad ze svářečky', 'hori');
    if (how === 'kyselina' || how === 'dynamit') cvic('che', 48, how);
    if (how === 'kouzlo') cvic('zam', 40, how);
    if (how === 'balkon') cvic('tic', 52, how);
    if (how === 'svarecka') cvic('mec', 44, how);
    this.xp(10);
    // zeď se vyrazí a dům to slyší; kdo ji rozebírá cihlu po cihle, toho ne
    const slyset = how === 'zed' || how === 'dynamit' ? () => rana(this, d.x, d.z, RANA.dum) : () => 0;
    if (d.brick) {
      (this.c.gone ||= {})['cihly|' + d.id] = 1;
      add(S.inv, mk('cihly', 3));
      stat('zazdene');
      this.c.doors[d.id] = 1;
      this.rebuild();
      // kdo byl za zdí, je tam hned, ne až se hráč vrátí
      const N = this.floor!;
      this.people(N, N.b.id, N.sec, N.f, d.flat);
      this.look2();
      slyset();
      this.sense();
      this.save();
      return 'otevreno';
    }
    if (how === 'balkon') d.lock = 0;
    else this.odemkl(d);
    this.vstoupil(d, how !== 'dynamit' && how !== 'zed');
    this.setDoor(d, true, how);
    slyset();
    void h;
    return 'otevreno';
  }
  /** Dnes už se s ním hráč pozdravil. Zítra je zase nový den, i když ze schodů neodejde. */
  zdravil(u: Unit) {
    return this.c?.zdrav?.[u.id] === dayN();
  }
  /** Pozdraví souseda. Podruhé si s ním jen prohodí slovo, odměna je za první pozdrav a za včasný větší. */
  greet(u: Unit) {
    // první pozdrav za den se počítá jednou, ať hráč mezitím odejde na jiné patro, nebo hru načte
    const Z = (this.c.zdrav ||= {}),
      znovu = this.zdravil(u),
      vcas = u.greet !== 3;
    for (const id in Z) if (Z[id] !== dayN()) delete Z[id];
    Z[u.id] = dayN();
    u.greet = 2;
    this.me.face(u.x, u.z);
    this.me.play('talk');
    setTimeout(() => this.me.play('idle'), 900);
    if (!znovu) this.ui.float(this.me.head, R.pick(['Dobrý večer.', 'Zdravím, sousede.', 'Dobrý den.']), '#ffe2b0');
    u.face(this.me.x, this.me.z);
    setTimeout(() => this.ui.float(u.head, say('najemnik'), '#a9d2ff'), znovu ? 200 : 650);
    if (znovu) return;
    this.calm(this.rule('pozdrav') && vcas ? 9 : 4, 'Slušnost', 'talk');
    this.xp(2);
    cvic('rec', 16, 'pozdrav');
  }
  /** Napojí se v base.ts: co se děje, když hráč něco použije, ukradne nebo rozebere. */
  use(s: St): boolean {
    void s;
    return false;
  }
  videl(u: Unit) {
    void u;
  }
  zlodej(u: Unit) {
    void u;
  }
  /** Z rozebraného spotřebiče občas vykoukne, jak je udělaný. */
  zRozebraneho(k: string) {
    planZVraku(
      this as any,
      um('mecPlan')
        ? 1
        : ['televize', 'pracka', 'lednice', 'siciak', 'sporak'].includes(k) || povol('mechanik')
          ? povol('mechanik')
            ? 0.45
            : 0.1
          : 0.02
    );
  }
  vSklepe() {}
  /** Opravený výtah: nástěnka na něj mohla čekat. */ opraveno(_vchod: string) {}
  fotoZnovu() {}
  povest(k: string, n: number) {
    S.pov[k] = clamp((S.pov[k] || 0) + n, -100, 100);
  }
  dluh(kdo: string, kolik: number, dni: number) {
    void kdo;
    void kolik;
    void dni;
  }
  tipSem(ic: string) {
    void ic;
  }
  skrysGangu(L: St[]): string {
    void L;
    return '';
  }
  /** Soupeř omráčený mimo boj: leží, má věci u sebe a nikdo nic neslyšel. */
  potichu(u: Unit) {
    u.st = 'mrtvy';
    u.path = [];
    u.play('die');
    this.c.dead[u.id] = 1;
    this.killed(u.foe!.id);
    stat('potichu');
    this.xp(Math.round(u.foe!.xp * 0.8));
    this.tlupaPryc(u);
    this.lit();
    this.kapsy(u);
    this.padl(u);
  }
  kapsy(u: Unit) {
    void u;
  }
  /** Z tlupy na patře nikdo nezbyl: už se neobnoví a její okno zhasne. */
  tlupaPryc(u: Unit) {
    const k = u.id.replace(/:[^:]*$/, '');
    if (this.floor && !this.units.some(q => q.side === 'zly' && q.st !== 'mrtvy' && q.id.startsWith(k + ':'))) this.c.dead[k] = 1;
  }
  /** Zasáhne to víc lidí najednou: kdo vyhrál, to se pozná, až to dostanou všichni i s hráčem. */
  naraz(f: () => void) {
    f();
  }
  /** Někdo padl mimo tahový boj; co z toho plyne, ví až vyšší vrstva. */
  padl(u: Unit) {
    void u;
  }
  /** Rána mimo tahový boj (past, mina). */
  zranU(u: Unit, n: number) {
    u.hp -= n;
    u.hurt = 1;
    this.ui.float(u.head, '−' + Math.round(n), '#ff8a6a', true);
    // parťák si ránu nese na kartě, i když se zrovna nebojuje; kdo padne, jde se vyležet jako po každém boji
    if (u.crew && S.parta.includes(u.crew)) {
      if (u.hp <= 0) return void this.ui.toast(ulehl(this, u.crew, um('lecHoji') ? 720 : 2880), 'plus', -1);
      u.crew.hp = u.hp;
    }
    if (u.hp > 0) return void u.play('hit');
    if (u.side === 'zly') this.potichu(u);
  }
  /** Po vypnutí nebo zapnutí pojistek. */
  tmaVeVchode() {
    const F = this.floor;
    if (!F) return;
    this.bylaTma = umim.vTme(this);
    this.e.lamps = this.bylaTma ? [this.aura] : [...F.lamps, this.aura];
    this.look2();
    this.moodNow(0.3);
    this.music();
    this.ui.hud();
  }
  lure() {
    const F = this.floor!,
      p: P2 = [this.me.x, this.me.z];
    for (const u of this.units)
      if (u.foe && u.a.look.kind === 'najemnik' && u.st !== 'mrtvy' && !umim.uspany(u)) {
        u.lure = p;
        u.st = 'bloudi';
        u.t = 0;
      }
    // zvoní dlouho a hodně nahlas: přijde se podívat i lupič od vedle
    zvoni(this, ...p);
    this.ui.toast('Budík zvoní. Zmiz!', 'bell');
    this.pass(1);
    void F;
  }
  /** Cesta přerušená otevřeným oknem: co z ní zbývá, kde to bylo, který krok se ještě dodělává a co mělo být na konci. */
  private zbytek: { p: P2[]; L: Level; krok: P2[]; f: (() => void) | null } | null = null;
  /** Dokud je otevřené okno, postava dokročí a stojí. Cíl cesty tak nikdy nepřebije to, na co se hráč dívá. Pak dojde, kam měla namířeno, a teprve tam něco otevře. */
  private pocka(cte: boolean) {
    const me = this.me;
    if (cte) {
      if (me.path.length > 1) this.zbytek = { p: me.path.splice(1), L: this.lvl, krok: me.path, f: this.goalAct };
      return;
    }
    const z = this.zbytek;
    if (!z) return;
    this.zbytek = null;
    if (this.mode !== 'volno') return;
    const [x, y] = me.path[0] || [me.x, me.z];
    // naváže se jen na tutéž cestu: kdo mezitím dostal nový cíl nebo stojí jinde, ten starou nedochází
    if (!this.lock && z.krok === me.path && z.L === this.lvl && Math.max(Math.abs(z.p[0][0] - x), Math.abs(z.p[0][1] - y)) === 1) {
      me.path.push(...z.p);
      // v okně mohl odložit krosnu nebo přibrat náklad
      this.rozbehni(this.chceBeh);
    } else if (this.goalAct === z.f) this.goalAct = null;
  }
  // ——— snímek ———
  private cilT = 0;
  private stojiT = 0;
  update(dt: number) {
    const me = this.me;
    if (!me) return;
    const e = this.e;
    // rozdělaný den se dopočítá mezi obrázky, a až pak poběží čas dál
    if (PO.g && !PO.ceka) kousek(podil(dt));
    else if (PO.dluh && !PO.g && this.mode !== 'okno') {
      const d = PO.dluh;
      PO.dluh = 0;
      this.pass(d);
    }
    SPD.vb = this.mode === 'boj';
    const cte = this.mode === 'okno' && !!this.ui.cur && this.ui.cur !== 'pohled';
    this.pocka(cte);
    me.tick(dt, this.mode === 'boj' ? this.fstep : this.krokHrace);
    // kdo doběhl, ten stojí; mezi dvěma kroky s drženou klávesou se to ještě nepočítá
    if (me.path.length) this.stojiT = 0;
    else if (me.run && (this.stojiT += dt) > 0.12) me.run = false;
    // co je splněné, to se odškrtne hned, i když hráč zrovna nikde nic nestaví
    if (this.mode === 'volno' && !this.lock && (this.cilT += dt) > 3) {
      this.cilT = 0;
      this.checkGoals();
      this.ranoTed();
    }
    if (this.mode !== 'boj' && !cte && !me.path.length && this.goalAct) {
      const f = this.goalAct,
        k = this.goalKam;
      this.goalAct = null;
      // zastavilo ho něco cestou: na dálku nic neotevře
      if (!k || (k[0] === me.x && k[1] === me.z)) f();
    }
    if (this.mode === 'volno' && me.path.length && !me.volne) {
      const [x, z] = me.path[0];
      this.otevriPred(me.x, me.z, Math.sign(x - me.x), Math.sign(z - me.z));
    }
    this.tAI -= dt;
    const ai = this.tAI <= 0;
    if (ai) this.tAI = 0.35;
    for (const u of this.units) {
      u.tick(dt, u.side === 'zly' ? this.ustep : this.cstep);
      if (u.zjev > 0) u.zjev -= dt;
      if (ai && this.mode === 'volno' && u.st !== 'mrtvy' && !u.raid && !u.kryt) this.idle(u, 0.35);
    }
    if (ai) civilTick(this, 0.35);
    okoliTick(this, dt);
    kramTick(this as any, dt);
    vztahTik(this as any, dt);
    uvodTick(this, dt);
    // dokud je otevřené okénko u dveří nebo skříně, patro se pod ním nemění
    if (ai && this.mode === 'volno' && !this.lock && !this.ui.cur && !me.path.length && !this.goalAct && this.kamnaJinak()) this.rebuild();
    if (ai) this.kouri();
    e.floorY = this.floor ? me.y : 0;
    zivot(this, dt);
    tikVez(this as any, dt);
    tikUlice(this as any, dt);
    tikVystava(this as any);
    tikMetro(this as any, dt);
    tikPodz(this as any, dt);
    this.tikVlak(dt);
    tikProvoz(this as any, dt);
    tikZver(this, dt);
    tikPockej(this as any, dt);
    nadrazi(this, dt);
    tikLinka(this, dt);
    tikRetez(this as any, dt);
    tikStinu(this, dt);
    tikKroku(this, dt);
    if (this.me) this.vozy?.krok(dt, this.me.x, this.me.z);
    tikObdobi(this, dt);
    tikSlidy(this as any, dt);
    tikLidi(this, dt);
    zvukSveta(this, dt);
    hlidejHlas(this as any, dt);
    this.tikNosic(dt);
    if (!this.floor)
      for (const u of [me, ...this.units])
        if (u.path.length && u.st !== 'mrtvy') {
          const k = u.a.look.kind;
          this.view.trail.walk(u, u.px, u.pz, k === 'clovek' || k === 'najemnik' ? 'clovek' : 'zvire', u.k);
        }
    const T = S.torch && nabiti() > 0;
    if (T !== this.lampaSviti) {
      this.lampaSviti = T;
      if (maSvetlo()) this.dress();
    }
    const fx = Math.sin(me.ry),
      fz = Math.cos(me.ry),
      y = me.y,
      tl = e.torch;
    tl.intensity = lerp(tl.intensity, T ? svitBaterky() * (this.floor ? 26 : 24) * (nabiti() < 12 ? 0.5 + Math.random() * 0.4 : 1) : 0, 0.2);
    // kužel končí u první zdi: baterka nesvítí skrz dům ven ani za zavřené dveře
    let ruka = 0.6;
    if (this.floor && T) {
      let r = 1;
      while (r < 20 && this.lvl.los([me.x, me.z], [Math.floor(me.px + fx * r), Math.floor(me.pz + fz * r)], true)) r++;
      if (r === 1) ruka = 0.2;
      tl.distance = lerp(tl.distance || 6, r + 2.4, 0.25);
      e.torchStop = lerp(Math.min(e.torchStop, 20), Math.max(0.05, r - 0.5 - ruka), 0.25);
    } else {
      tl.distance = 20 + mod('light');
      e.torchStop = 99;
    }
    tl.position.set(me.px + fx * ruka, y + 1.5, me.pz + fz * ruka);
    tl.target.position.set(me.px + fx * 6, y + 0.35, me.pz + fz * 6);
    const A = this.aura;
    A.x = me.px + 0.9;
    A.y = y + (this.floor ? 3.9 : 4.4);
    A.z = me.pz + 0.9;
    // v dešti, vánici a mlze je šero i ve dne: hráč nesmí v šedi zmizet
    const nb = pocasi(),
      sero = nb.druh === 'dest' ? 0.75 : nb.druh === 'mlha' || nb.druh === 'snih' ? 0.6 : nb.druh === 'prach' ? 0.4 : 0.12,
      dark = this.floor ? 0.55 + this.night() * 0.3 : Math.max(this.night(), nb.sila * sero, 0.12);
    A.int = (this.isHome() ? 15 : T ? 11 : this.floor ? 7 : 11) * dark * (this.floor ? 1.75 : 1.25);
    if (this.mode === 'boj') A.int = A.int * 1.45 + (this.floor ? 8 : 2);
    // u ohně ať svítí hlavně oheň, jinak by přebil jeho stíny
    if (!this.floor) A.int *= 1 - 0.6 * e.uOhne(me.px, me.pz);
    A.dist = this.floor ? (this.mode === 'boj' ? 13 : 10) : 13;
    A.color = this.isHome() ? 0xffb870 : T ? 0xffd9a8 : 0x9fb8d6;
    uvodAura(this, A);
    if (this.yard) {
      this.flowing = this.mode === 'volno' && !PO.g && this.atYard();
      if (this.yver !== this.yard.ver) this.solids();
      if (this.flowing) {
        const k = Math.min(0.12, dt * SPD.k),
          fast = this.rd ? 1 : this.fast;
        this.okoliDvora();
        if (!(S.t < (this.c.stoji || 0))) for (let i = 0; i < fast; i++) this.yard.step(k, this.yspeed());
        this.fT += k * MIN_DVUR * fast;
        if (this.fT >= 0.25) {
          const m = this.fT;
          this.fT = 0;
          this.pass(m, { flow: true });
          if ((this.gT = (this.gT + 1) % 4) === 0) {
            // při stavění to visí nahoře pořád, tam se to nehlásí podruhé
            const plne = this.yard.novePlne();
            if (!this.ui.st?.on) for (const i of plne) this.ui.toast(this.yard.plnoVeta(i), 'crate', -1);
            this.checkGoals();
            hlidejNormu(this);
          }
        }
      }
      this.ytick(dt);
      // pauza při stavění zastaví i pásy; nájezd na ni nečeká
      this.yv.hrac.set(this.me.px, this.scena ? -99 : this.me.y + 0.9, this.me.pz);
      this.yv.tick(dt, this.flowing && (this.fast > 0 || !!this.rd));
    }
    if (this.floor) {
      this.floor.view(this.visRooms, this.pokoj ?? this.curRoom, dt, this.mode === 'boj');
      for (const u of this.units) u.a.setDim?.(1);
    } else this.view.tick(dt);
    this.obrysy();
    // při stavění se dům rozestoupí tam, kam ukazuje myš, v boji přede všemi, kdo se perou, jinak před postavou
    const mys = this.cam && !this.floor ? this.mys : null,
      [vx, vz] = this.scena?.vidno || [me.px, me.pz],
      par = this.mode === 'boj' && !this.floor && !this.cam ? this.kdoZaDomem() : null,
      zaDomem = this.cam
        ? mys && this.yard.inZone(Math.floor(mys[0]), Math.floor(mys[1]))
          ? this.hidden(...mys)
          : 0
        : par
          ? par.r > 0
            ? par.dum
            : 0
          : this.hidden(vx, vz),
      cd = WU.uCutD,
      cp = WU.uCutP.value,
      // mezi dvěma místy za domem se průhled přesune, jinak se otevře rovnou na místě
      posun = WU.uCutR.value > 0.3 ? (par ? 0.12 : 0.3) : 1;
    WU.uP.value.set(me.px, y + 0.9, me.pz);
    if (mys) {
      if (zaDomem) cp.set(lerp(cp.x, mys[0], posun), 0.9, lerp(cp.z, mys[1], posun));
    } else if (par) {
      if (zaDomem) cp.lerp(par.p, posun);
    } else cp.set(vx, y + (this.scena?.vidno ? 2.4 : 0.9), vz);
    if (zaDomem) cd.value = WU.uCutR.value < 0.05 ? zaDomem - 1 : lerp(cd.value, zaDomem - 1, 0.12);
    WU.uCutR.value = lerp(WU.uCutR.value, zaDomem ? (mys ? 6 : par ? par.r : 4.4) : 0, 0.12);
    WU.uStav.value = lerp(WU.uStav.value, this.cam && !this.floor && !(this.ui as any).ulc?.on ? 1 : 0, 0.14);
    this.pruhledy();
    let gx = me.px,
      gz = me.pz,
      boj = 1;
    if (this.mode === 'boj') {
      const f = (this as any).F?.foes.filter((u: Unit) => u.vis) || [];
      if (f.length) {
        const q = 0.34;
        gx = lerp(gx, f.reduce((a: number, u: Unit) => a + u.px, 0) / f.length, q);
        gz = lerp(gz, f.reduce((a: number, u: Unit) => a + u.pz, 0) / f.length, q);
        // přiblížit tak, aby se celá šarvátka vešla i s kusem okolí
        let r = Math.hypot(me.px - gx, me.pz - gz);
        for (const u of f) r = Math.max(r, Math.hypot(u.px - gx, u.pz - gz));
        const b = this.basePpm();
        boj = clamp(Math.min(e.w, e.h * 1.5) / (r * 2.1 + 9) / b, 0.92, 1.42);
        // dole je bojová lišta: šarvátka patří doprostřed toho, co nad ní zbývá
        const s0 = e.screenToPlane(0, 0),
          s1 = e.screenToPlane(0, e.h * 0.06);
        gx += s1.x - s0.x;
        gz += s1.z - s0.z;
      }
    }
    e.shora = this.scena ? 0 : sklon();
    e.natoc = this.scena?.uhel || 0;
    e.nadhled = this.floor ? 5 : 9;
    e.vyska = this.floor ? y + 3 : this.nejvyssi(e.target.x, e.target.z);
    if (this.scena) e.goal.set(this.scena.x, this.scena.y ?? 0.9, this.scena.z);
    else if (this.cam) e.goal.set(this.cam.x, this.floor ? y + 0.6 : 0.9, this.cam.z);
    else e.goal.set(gx, y + (this.floor ? 0.6 : 0.9), gz);
    e.ppmGoal = this.scena
      ? this.scena.ppm
      : this.basePpm() *
        this.zoom *
        boj *
        (this.cam ? (this.floor ? 1.05 : this.e.w < 700 ? 1.22 : 0.84) : this.rd && !this.floor && this.mode === 'volno' ? 0.82 : 1);
    this.ring.position.set(me.px, me.skryt ? -50 : y + 0.04, me.pz);
    plizFrame(this, dt);
    const m = this.mark.material as any;
    m.opacity = Math.max(0, m.opacity - dt * 1.1);
    this.mark.scale.setScalar(1 + (1 - m.opacity) * 0.5);
    tikZOci(this, dt);
    this.sit -= dt;
    if (this.sit < 0) {
      this.sit = 4;
      if (this.mode === 'volno') this.music();
    }
  }
  private gT = 0;
  checkGoals() {}
  /** Obrana a nájezdy, běží s dvorem. */ ytick(dt: number) {
    void dt;
  }
  /** Uvnitř: schová ho až po hrudník vysoký nábytek? Nízká zeď nebo stůl zakryjí jen nohy, to nevadí. */
  private zaNabytkem(u: Unit) {
    const L = this.lvl,
      F = this.floor!,
      R = (x: number, z: number) => F.map[L.i(Math.floor(x), Math.floor(z))],
      tady = R(u.px, u.pz) === this.curRoom;
    if (this.e.shora) return false;
    for (let k = 0.3; k < 0.95; k += 0.2) {
      const x = Math.floor(u.px + k),
        z = Math.floor(u.pz + k);
      if (!L.in(x, z)) return false;
      const i = L.i(x, z);
      // nábytek z vedlejší místnosti se před hráčem rozplyne sám
      if (L.solid[i] && !L.low[i] && (!tady || R(x, z) === this.curRoom)) return true;
    }
    return false;
  }
  /** Kdo je pro hráče důležitý a stojí za strojem, stromem, autem nebo skříní, prosvítá barevným obrysem. */
  private obrysy() {
    const b = this.mode === 'boj',
      N = b || !!this.rd,
      // v boji i ten, koho hráč zakrývá vlastním tělem
      zaTelem = (u: Unit) => {
        const x = this.me.px - u.px,
          z = this.me.pz - u.pz;
        return b && x + z > 0.6 && x + z < 5 && Math.abs(x - z) < 0.9;
      },
      // z očí se skrz zeď nevidí
      schova = (u: Unit) => !this.e.zOci && (!this.floor || this.zaNabytkem(u) || zaTelem(u));
    this.me.a.setObrys(this.scena || !schova(this.me) ? null : 0xd8b566, true);
    this.me.a.setRim(1.6 - (this.floor ? 0.9 : this.night() * 0.75));
    this.me.a.setLinka(this.scena ? 0 : 1.3 / this.e.ppm);
    for (const u of this.units) {
      const c =
        u.zjev > 0
          ? 0xe8e0c0
          : u.st === 'mrtvy' || !u.vis || !schova(u)
            ? null
            : u.side === 'zly'
              ? b || u.angry || u.a.look.kind !== 'najemnik'
                ? 0xc23a24
                : 0x8fa3b5 // klidný soused není nepřítel
              : N && (u.side === 'druh' || !!u.crew)
                ? 0x7fa04a
                : null;
      u.a.setObrys(c);
    }
  }
  /** Kdo se pere za domem: střed a poloměr průhledu, do kterého se vejdou všichni. Poloměr 0 = nikdo; dum: 2 = je to dům, 1 = jen stroj nebo vrak. */
  private kdoZaDomem(): { p: THREE.Vector3; r: number; dum: number } {
    const F = (this as any).F,
      p = new THREE.Vector3(),
      L = [this.me, ...(F?.foes || []), ...(F?.mates || [])].filter(
        (u: Unit) => u.st !== 'mrtvy' && (u === this.me || u.vis || u.crew) && this.hidden(u.px, u.pz)
      ) as Unit[];
    if (!L.length) return { p, r: 0, dum: 0 };
    for (const u of L) p.add(new THREE.Vector3(u.px, u.y + 0.9, u.pz));
    p.divideScalar(L.length);
    const V = this.e.keKamere(p.x, p.y, p.z);
    let r = 0,
      zad = 0;
    for (const u of L) {
      const d = new THREE.Vector3(u.px, u.y + 0.9, u.pz).sub(p),
        t = d.dot(V);
      zad = Math.min(zad, t);
      r = Math.max(r, d.addScaledVector(V, -t).length());
    }
    // měří se od toho nejvzadu, ať zmizí všechno, co stojí mezi ním a kamerou
    return { p: p.addScaledVector(V, zad), r: clamp(r + 3.2, 4.4, 12), dum: Math.max(...L.map(u => this.hidden(u.px, u.pz))) };
  }
  /** Venku v boji: stromy, lampy a boudy před těmi, kdo se perou, se rozestoupí. */
  private pruhledy() {
    const L = !this.floor && this.mode === 'boj' ? this.units.filter(u => u.vis && u.st !== 'mrtvy' && u.dist(this.me) < 14) : [];
    L.sort((a, b) => a.dist(this.me) - b.dist(this.me));
    WU.uBoj.value.forEach((v, i) => {
      const u = L[i];
      v.w = lerp(v.w, u ? 1 : 0, 0.12);
      if (u) v.set(u.px, u.y + 0.8, u.pz, v.w);
    });
  }
  /** Kam při stavění ukazuje myš (místo na zemi). */ mys: [number, number] | null = null;
  private vysoke: { E: unknown; n: number; L: [number, number, number, number, number][] } | null = null;
  /** Jak vysoko sahají domy a věže kolem místa. Nízká zástavba se nepočítá, tu kamera shora přehlédne vždycky. */
  private nejvyssi(x: number, z: number): number {
    const E = this.city,
      // přistavěný dům i nová věž se počítají hned
      n = E.blds.length * 1e5 + E.props.length;
    if (this.vysoke?.E !== E || this.vysoke.n !== n)
      this.vysoke = {
        E,
        n,
        L: [
          ...E.blds.map(
            b =>
              [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D), (b.vyska ?? b.floors * FH + 1) + 2] as [
                number,
                number,
                number,
                number,
                number
              ]
          ),
          ...E.props
            .filter(p => PROPS[p.k].h > 18)
            .map(p => [p.x - 4, p.z - 4, p.x + 4, p.z + 4, PROPS[p.k].h] as [number, number, number, number, number])
        ].filter(q => q[4] > 18)
      };
    let v = 18;
    for (const q of this.vysoke.L) if (q[4] > v && Math.hypot(Math.max(q[0] - x, 0, x - q[2]), Math.max(q[1] - z, 0, z - q[3])) < 40) v = q[4];
    return v;
  }
  /** Stojí mezi kamerou a tímhle místem dům (2), stroj nebo jiná velká věc (1), nebo nic (0)? */
  hidden(px: number, pz: number): number {
    if (this.floor) return 0;
    const L = this.city.lvl,
      // šikmo je to vždycky úhlopříčka, shora záleží na tom, kde na obrazu to místo je
      V = this.e.keKamere(px, 1, pz),
      dal = Math.max(Math.abs(V.x), Math.abs(V.z), 0.01),
      [kx, kz, strmo] = [V.x / dal, V.z / dal, V.y / dal];
    let co = 0;
    for (let k = 1; k < 34 && k * strmo < 70; k++) {
      const x = Math.floor(px + k * kx),
        z = Math.floor(pz + k * kz);
      if (!L.in(x, z)) break;
      if (!L.solid[L.i(x, z)] || L.low[L.i(x, z)]) continue;
      const b = this.city.blds.find(b => x >= b.x && z >= b.z && x < b.x + (b.dir ? b.D : b.L) && z < b.z + (b.dir ? b.L : b.D));
      if ((b ? (b.vyska ?? b.floors * FH + 1) : 2.6) <= 1 + k * strmo) continue;
      if (b) return 2;
      co = 1;
    }
    return co;
  }
  basePpm() {
    const m = Math.min(this.e.w, this.e.h * 1.5),
      vez = ppmVeze(m);
    if (this.floor && vez) return vez;
    return this.floor ? clamp(m / 17.5, 27, 86) : clamp(m / 28, 18, 52);
  }
  fstep: (u: Unit) => void = () => {};
  private cstep = (u: Unit) => krokCizi(this, u);
  private ustep = (u: Unit) => {
    umim.doslapl(this, u);
    krokCizi(this, u);
    u.vis = this.sees(u) || (this.floor == null && u.dist(this.me) < 3);
  };
  /** Co dělají ostatní, když se nebojuje. */
  private idle(u: Unit, dt: number) {
    u.vis = this.sees(u);
    // hlídač na věži a v okně zůstane, kde je
    if (u.vez || u.okno) return;
    if (u.crew && this.druzi.includes(u)) {
      if (this.volam === u && this.goalAct) return;
      if (!naVlaku()) return zaMnou(this, u);
      // vagony jsou otevřené: parťák je vidět i vedle
      u.vis = true;
      return partakVeVlaku(this, u, dt);
    }
    u.t -= dt;
    // po boji se z něj mohl stát zajatec nebo někdo z tvých: ten už nikoho nehoní
    if (u.honi > 0 && (u.side !== 'zly' || !u.foe)) u.honi = 0;
    if (u.honi > 0 && this.zaHracem(u, dt, u.dist(this.me))) return;
    // kdo spí, nic nerozhoduje a nikam nejde
    if (umim.uspany(u)) {
      u.path = [];
      // ani si nezapamatuje, co kde zaslechl
      u.lure = undefined;
      return;
    }
    if (u.cin) return zij(this, u);
    const h = this.floor && this.house(this.floor.b.id, this.floor.sec),
      ten = u.a.look.kind === 'najemnik',
      d = u.dist(this.me);
    if (u.greet > 0 && u.greet < 2 && !umim.skryty(this)) {
      u.greet += dt / 5;
      if (u.greet >= 1 && u.greet < 2) {
        u.greet = 3;
        if (this.rule('pozdrav')) this.calm(-14, 'Nepozdravil jsi', 'talk');
      }
    }
    // potmě a v kouři si hráče nevšimne nikdo, koho sám nenapadl
    if (ten && u.side === 'zly' && u.vis && h && (u.angry || (h.klid < 60 && !umim.skryty(this)))) {
      if (u.st === 'sedi') {
        u.st = 'zira';
        u.moving = true;
      }
      if (h.klid < 30 || u.angry) {
        if (d <= (this.me.pliz || (S.stats.kourdo || 0) > S.t ? this.kamVidi(u) : 6) && this.lvl.los([u.x, u.z], [this.me.x, this.me.z])) {
          this.alarm(u);
          return;
        }
      }
      u.face(this.me.x, this.me.z);
      if (d > 3 && !u.path.length && u.t < 0) {
        const p = this.lvl.path([u.x, u.z], [this.me.x, this.me.z], { near: true, busy: this.occu });
        if (p) u.goto(p.slice(0, 2));
        u.t = 2.2;
      }
      return;
    }
    if (u.lure && !u.path.length) {
      const p = this.lvl.path([u.x, u.z], u.lure, { near: true, shut: true, busy: this.occu });
      if (p?.length) u.goto(p);
      u.lure = undefined;
      u.t = 14;
      return;
    }
    if (u.st !== 'bloudi' && u.side !== 'druh') {
      if ((u.npc || (ten && u.st === 'klid')) && u.vis && d < 7) u.face(this.me.x, this.me.z);
      return;
    }
    if (u.t > 0 || u.path.length) return;
    u.t = R.f(3, 9);
    const C = u.home || this.around(u, 6);
    if (!C.length) return;
    const q = R.pick(C),
      p = this.lvl.path([u.x, u.z], q, { busy: this.occu, max: 900 });
    if (p && p.length < 14) u.goto(p);
    if (u.side === 'zly') this.sense();
  }
  occu = (x: number, z: number) =>
    (this.me.x === x && this.me.z === z) || this.units.some(u => u.st !== 'mrtvy' && u.x === x && u.z === z) || stojiTu(x, z) || hloucekStoji(x, z);
  private around(u: Unit, r: number): P2[] {
    const o: P2[] = [];
    for (let i = 0; i < 8; i++) {
      const x = u.x + R.int(-r, r),
        z = u.z + R.int(-r, r);
      if (this.lvl.free(x, z)) o.push([x, z]);
    }
    return o;
  }
  save() {
    if (this.mode === 'konec') return;
    if (!this.floor) this.packSeen();
    poznej();
    objevy(this as any);
    ulozRance();
    sledujDruzinu();
    save();
  }
}
export { PROPS, TRAIT, FH, E_OPEN, maxAp };
export type { Bld };
