// Tahový boj přímo ve světě: akce, procenta zásahu, části těla, účinky, morálka, parťáci, prostředí a domovní řády silných soupeřů.
import { naSvuj } from './chuze';
import { LEDOVKA_OD } from '../data/pojmenovane';
import { blahoM } from '../data/bohatstvi';
import { poBojiV, vedle, vykrik, vztah, zuri } from './vztahy';
import { zahod } from '../render/uklid';
import { dojemStrach } from './dojem';
import { domuLide, volnoDoma } from './obyvatele';
import { zvukZbrane } from './strelba';
import { LAZARET, jeJmeno } from '../data/rules';
import { dluznik } from './dluznik';
import { rozprchni, pridejSe } from './civil';
import { svedci, znamyPadl, znamySeVzdal, znamyVBoji } from './osudy';
import { cz } from './obchod';
import { drzi } from './dvory';
import { cilPatro } from './obsazeni';
import { maRys } from './lide';
import * as THREE from 'three';
import type { Lamp } from '../render/engine';
import type { Game } from './game';
import type { Dvur } from './dvur';
import type { Mach } from '../core/state';
import { RANA } from './plizeni';
import { Unit, wait, SPD } from './units';
import { opotrV } from './vliv';
import {
  S,
  mod,
  maxAp,
  maxHp,
  weapon,
  it,
  spend,
  has,
  take,
  add,
  mk,
  kusy,
  St,
  Crew,
  clamp,
  um,
  spolu,
  cesta,
  povol,
  stranka,
  dnes,
  pouzij,
  temp,
  maJm,
  dayN,
  neb,
  propusti,
  prehrati,
  stat,
  jeZam,
  maSvetlo,
  nabiti,
  volne,
  svetloZ,
  dobijSvetlo,
  zRuky,
  pancirKusu,
  kapsa,
  svoje
} from '../core/state';
import { R, hash } from '../core/rng';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import type { Door, P2 } from '../world/level';
import { obytny, jeDum } from '../world/domy';
import { ITEMS, Item } from '../data/items';
import {
  domu,
  druzinaSem,
  srovnejDruzinu,
  kdeLeky,
  lezi,
  osetreni,
  osetri,
  roste,
  ulehl,
  zmizi,
  kamNovy,
  akceDruha,
  trefaDruha,
  zUprav,
  DOHLED_DRUHA
} from './parta';
import { akciNaRanu, prebitAp, zasekne } from './vystroj';
import { zajmi } from './umeni';
import { vyrizeno } from './domovnik';
import { pustiSchody } from './moskva-vez';
import { hk } from './klice';
import { misto } from '../data/mista';
import { maDomov, domov } from './svet';
import { podMestem, vMetru } from './podzemi';
import { dosahl, hledejPasti, vidiPast, zezadu } from './umim';
import { BODNUTI, DOSAH_HODU, KOL_SPI, KRIT, KRIT_DRUHA, FX, Fx, PAPIRY, RADY, SKILL, SLABINA, TRIK, UMI_ZBRAN, VODA, ZARE } from '../data/boj';
import { rozkaz } from './rozkazy';
import { druhVeci } from '../data/dilna';
import { vzdal, say } from './people';
import { cvic } from './vyvoj';
import { dejUc, rozsvit, zrusUc } from './ucinky';
import { Efekty } from './efekty';
import { castice, podNohama, zasahni } from './zivot';
import { SEFOVE, jeVojak } from '../data/nepratele';
import { jmenovana } from './nalezy';
import { cenaSefa, sefDohoda, sefPadl } from './moc';
import { samo } from './samo';
import { konecStretu, ubyloStret, zbyvaZe } from './stret';
import { primluva } from './vzpominky';
export { SKILL };
export type Part = 'telo' | 'hlava' | 'ruce' | 'nohy';
/** Míření: o kolik klesne šance a kolikrát víc to bolí. */
export const KAM: Record<Part, [number, number, string, string]> = {
  hlava: [-24, 1.65, 'hlava', 'nejvíc bolí'],
  telo: [0, 1, 'tělo', 'jistota'],
  ruce: [-14, 0.75, 'ruce', 'příště hůř trefí'],
  nohy: [-8, 0.8, 'nohy', 'dva tahy se vleče']
};
/** Tlačítko v boji navíc: schopnost, nápad, trik na silného soupeře. */
export interface Tlac {
  id: string;
  cs: string;
  ic: string;
  ap: number;
  t: string;
  ok: boolean;
  n?: string;
}
/** Doklad se jen ukáže a zůstane. */
/** Kolik nábojů v batohu je hráčových: ty svěřené na převoz ne, zamčené ano, těmi se střílet dá. */
const mojeNaboje = (i: string) => Math.max(0, has(S.inv, i) - drzi(S.inv, i));
const doklad = (i: string) => i === 'razitko' || i === 'propustka';
/** Který papír se ukáže: nejdřív doklad, teprve potom to, co se tím spotřebuje. Zamčeného se to nedotkne. */
export const papirKUkazani = (): string => (['razitko', 'propustka'].find(i => has(S.inv, i)) || PAPIRY.find(i => zRuky([S.inv], i))) ?? '';
const LIDE = ['lupic', 'maroder', 'vojak'];
/** Umí mluvit: jde mu nabídnout peníze, zastrašit ho, vzdá se. */
export const clovek = (u: Unit) => u.a.look.kind === 'clovek' && !u.foe?.stroj;
/** Pán kraje: odejde jen za peníze, po řeči, nebo když padne. Křik ho nezastaví. */
const jePan = (u: Unit) => !!u.foe?.id.startsWith('sef_');
/** Kdo tu velí, v kraji i v moskevské věži: jedním slovem ho z jeho sálu nikdo nevykáže. */
const veli = (u: Unit) => jePan(u) || !!u.foe?.id.startsWith('pan_');
const poslechne = (u: Unit) => clovek(u) && !veli(u);
/** Morálka s ním nehne: neuteče ani se nevzdá, ať je na ní jak chce zle. */
export const neustoupi = (u: Unit) => !!u.foe && (!!u.foe.boss || !!u.foe.stroj || u.foe.id === 'domovnik');
export const najemnik = (u: Unit) => u.a.look.kind === 'najemnik';
export const zvire = (u: Unit) => u.a.look.kind !== 'clovek' && u.a.look.kind !== 'najemnik';
/** Plyn uspí na pár hodin. Kdo jen dřímá na hlídce, spí, dokud ho něco nevzbudí: výstřel, nebo rvačka u vedlejší židle. */
const usnul = (u: Unit) => (u.spi || 0) > 1e11,
  podPlynem = (u: Unit) => (u.spi || 0) > S.t && !usnul(u);
/** Kolik akcí stojí jedna rána do zamčených dveří. */
const VYRAZIT = 4;
const skupina = (u: Unit) => u.id.replace(/:[^:]*$/, '');
/** Rána kyselinou a kolik pancíře přitom rozežere. */
const KYSELINA: [number, number] = [8, 16],
  LEPTA = 9;
/** Kolik pancíře soupeři po kyselině zbude. */
export const poKyseline = (u: Unit) => Math.max(0, u.foe!.arm - LEPTA);
/** Kolik akcí přidá adrenalin, než se odečte podání. */
export const ADRENALIN = 6;
/** O kolik procent hůř se trefí do toho, kdo je za krytem. */
export const KRYT = 18;
/** Teplé světlo, které se nízko mihotá, je oheň: ten zkrat nezhasne. `y` = podlaha patra. */
const zOhne = (l: Lamp, y: number) => l.y - y < 2.2 && (l.flicker || 0) >= 0.2 && ((l.color >> 16) & 255) > (l.color & 255) * 1.3,
  /** Pod stropem, nebo klidné světlo z proudu: do toho se dá trefit. Televize ani svíčka lampa není. */
  jeLampa = (l: Lamp, y: number) => l.int > 0 && l.on !== false && (l.y - y >= 2.2 || (l.flicker || 0) < 0.2);

/** Lup, který má zloděj ještě u sebe: tím, že padl nebo ho pustil, přestává být ukradený. */
function lup(G: Game, u: Unit): St | undefined {
  const l = u.raid?.loot,
    r = (G as any).rd;
  if (!l) return undefined;
  if (r) {
    const z = (r.stolen.get(l.i) || 0) - l.n;
    z > 0 ? r.stolen.set(l.i, z) : r.stolen.delete(l.i);
  }
  if (G.c.korba?.L) G.c.korba.L = G.c.korba.L.filter(s => s !== l);
  u.raid!.loot = undefined;
  return l;
}
/** Z nájezdu ubyl jeden, ať ho vyřadil kdokoli. */
const zNajezdu = (G: Game, u: Unit) => {
  if (u.raid && (G as any).rd) (G as any).rd.dead++;
};
/** Čím jde stáhnout kůži. */
const OSTRE = ['nuz', 'sekera', 'savle', 'kosa', 'lopatka'];
/** Ze zvěře je maso a kůže, ale chce to něco ostrého; kdo to umí, dostane víc. */
function stahni(G: Game, u: Unit, L: St[]) {
  const id = u.foe!.id,
    umi = um('varZver');
  if (!umi && !OSTRE.some(i => has(S.inv, i) || S.eq.zbran?.i === i || S.eq.zbran2?.i === i)) {
    if (!S.stats.stahni) {
      S.stats.stahni = 1;
      G.ui.toast('Stáhnout zvíře jde jen nožem', 'knife', -1);
    }
    return;
  }
  const m = umi ? (id === 'medved' ? 5 : 2) : id === 'medved' ? 2 : R.ch(0.6) ? 1 : 0;
  if (m) add(L, mk('maso', m));
  if (R.ch(umi ? 0.8 : 0.45)) add(L, mk(id === 'pes' ? 'kuze' : 'kozesina', 1));
}
/** Co držel v ruce, to u něj zůstane: ohmatané a skoro vystřílené. Vrátí, která zbraň to byla. */
function vRuce(u: Unit, L: St[]): string {
  const i = (u.vypadlo || u.a.look.hand) as string | undefined;
  if (!i || !ITEMS[i]?.dmg || L.some(s => s.i === i)) return '';
  const s = mk(i, 1);
  if (druhVeci(it(s))) s.o = R.int(55, 88);
  if (it(s).mag) s.z = R.int(0, Math.ceil(it(s).mag! / 2));
  add(L, s);
  return i;
}
/** Kořist z těla. */
export function korist(G: Game, u: Unit): St[] {
  const L: St[] = [],
    f = u.foe!,
    T = f.loot;
  let zbran = '';
  // co hráči sebral, to má pořád u sebe
  if (u.lup) add(L, u.lup);
  u.lup = undefined;
  if (u.dluh) {
    kapsa(u.dluh);
    dluznik.zrus(u.smenka);
    G.ui.toast(`Dluh je zaplacený: ${cz(u.dluh)} ₽`, 'coin', 1);
    u.dluh = 0;
  }
  if (u.elite)
    add(
      L,
      mk(
        R.pick([
          'usanka',
          'vatnik',
          'bagancata',
          'batoh',
          'nuz',
          'sekera',
          'pacidlo',
          'pistole',
          'brokovnice',
          'helma',
          'vesta',
          'gp5',
          'valenky',
          'revolver',
          'plast',
          'savle',
          'tankukla'
        ]),
        1,
        60,
        // velitel nosí to nejlepší, co se v tomhle kraji dá sehnat, nikdy ale nic běžného
        1,
        Math.min(1, blahoM(S.city) + 0.6)
      )
    );
  const lp = lup(G, u);
  if (lp) add(L, lp);
  if (zvire(u)) {
    if (f.id !== 'krysa') stahni(G, u, L);
  } else zbran = vRuce(u, L) || '';
  // pán kraje má u sebe věc, kterou nikdo jiný nemá
  if (f.id.startsWith('sef_')) {
    const jm = SEFOVE[f.id.slice(4)].jm;
    if (jm) {
      S.stats['jm:' + jm] = 1;
      add(L, jmenovana(jm));
    }
  }
  if (!T.length) return L;
  const n = R.int(1, 2) + (f.id === 'domovnik' ? 2 : 0),
    tot = T.reduce((a, x) => a + x[1], 0),
    // obyčejný chlap nenosí dvě stejné zbraně: místo druhé má u sebe díly na tu první
    zbrane = new Set([zbran]),
    jednou = !u.elite && !f.id.startsWith('sef_');
  for (let i = 0; i < n; i++) {
    let k = R() * tot;
    for (const x of T) {
      k -= x[1];
      if (k <= 0) {
        if (jednou && ITEMS[x[0]].dmg && ITEMS[x[0]].slot) {
          if (zbrane.has(x[0])) {
            add(L, mk('soucastky', 2));
            break;
          }
          zbrane.add(x[0]);
        }
        const s = mk(x[0], R.int(1, x[2] || 1), mod('rare'));
        if (druhVeci(it(s))) s.o = R.int(15, 60);
        add(L, s);
        break;
      }
    }
  }
  return L;
}
/** Co umí zbraň sama od sebe; prázdné = nic navíc. */
type Umi = Partial<(typeof UMI_ZBRAN)[string]>;

const KM = new THREE.Matrix4(),
  KB = [new THREE.Color(0xe8452a), new THREE.Color(0x7fae4a), new THREE.Color(0x6d6a5c)];
const MIRIS = 'míříš na ',
  KAM_CS: Record<Part, string> = { hlava: 'hlavu', telo: 'tělo', ruce: 'ruce', nohy: 'nohy' },
  /** Bodnutí bajonetem: rozhoduje ruka, ne puška. */ silaBodnuti = () => 1 + mod('melee') / 100;
/** O kolik víc bolí rána do zad. */
const ZEZADU = 1.25,
  /** rána, na kterou si odstřelovač celé kolo mířil */ MIRENA = 1.9,
  /** rána z přikrčení, než se soupeři vzpamatují */ ZE_TMY = 1.5;
/** Holá pěst: rána odrůstá se silou, v boji i v popisku. */
export const ranaPesti = (): [number, number] => [2 + Math.floor(S.a.sil / 3), 5 + Math.floor(S.a.sil / 2)];
/** Kolik minut se léčí parťák, který padl v boji. */
const poRane = () => (um('lecHoji') ? 720 : 2880);
/** Střílí se s tím? Kosa dosáhne o pole dál, ale pořád se s ní seká. */
export const strili = (d: Pick<Item, 'rng'>) => (d.rng || 0) > 2;
/** Probudí výstřel z ní dům? */
const hlucna = (s?: St) => !!s && !!it(s).ammo && (it(s).noise || 0) > 6;
/** Kam až zbraň dosáhne. Stejně pro hráče i pro partu. */
export const dosahZ = (d: Pick<Item, 'rng' | 'ammo'>) => ((d.rng || 0) > 1 ? d.rng! + (d.ammo ? 1 : 0.6) : 1.5);
/** Kolik nábojů spolkne skládací kulomet. */
const nabKul = () => (spolu('mecKulomet') ? 5 : 10);
/** Ví hráč, kam tohohle soupeře rána bolí nejvíc? Doktorka a kdo umí anatomii hned, ostatní po osmém poraženém. */
export const znaSlabinu = (id: string) => um('lecSlabina') || povol('doktorka') || (S.stats['z:' + id] || 0) >= 8;
/** Neuklouzne v nich hráč, když v mrazu běží po ulici? */
export const drziNaLedu = (s?: St | null) => !!s && !!it(s).led;
export class Fight {
  foes: Unit[] = [];
  /** v tomhle boji už padl hlučný výstřel, ať ho pálil kdokoliv */ hlucno = false;
  /** parťáci v boji a ti, co už leží */ mates: Unit[] = [];
  down: Unit[] = [];
  /** komu leží na zemi někdo blízký */ zuri = new Set<Unit>();
  my = true;
  ap = 0;
  part: Part = 'telo';
  round = 0;
  busy = false;
  over = false;
  cd = 0;
  sure = false;
  twice = false;
  far = 0;
  /** v tomhle kole po sobě obě strany střílely nebo se praly: boj běží, ať stojí jak chtějí daleko */ private zive = false;
  /** jednou za boj */ used = new Set<string>();
  dark = false;
  /** soupeři o hráči ještě nevěděli */ zaloha = false;
  /** první tah má hráč */ zacal = false;
  /** hráč se k nim připlížil: první rána sedne líp a víc bolí */ zeTmy = false;
  /** druhá rána osudu: tohle kolo ještě stojím */ posledni = false;
  /** něco hráče právě zachránilo: oheň ho nezabije dřív, než přijde na řadu */ private dech = false;
  /** příměří: kolik kol lidi neútočí */ klid = 0;
  /** kdo udeřil naposled, po tom jde řád „do fronty“ */ bil: Unit | null = null;
  tiles: THREE.InstancedMesh;
  reach = new Map<string, number>();
  tgt: Unit | null = null;
  /** koho si hráč v boji vybral; kdo platí právě teď, říká `terc()` */ cil: Unit | null = null;
  tring: THREE.Mesh;
  /** vystřelené šipky: po boji se půlka najde */ sipky = 0;
  /** kruhy pod nohama: kdo je s kým */ kruhy: THREE.InstancedMesh;
  hazi: St | null = null;
  /** hráčovy tahy se hrají samy */ sam = false;
  krokuje = false;
  ef: Efekty;
  pad = 0;
  constructor(
    public G: Game,
    first: boolean,
    kdo?: Unit,
    /** hráče si už všimli: může začínat, ale nikoho nepřekvapí */ vedi = false
  ) {
    const g = new THREE.PlaneGeometry(0.26, 0.26).rotateX(-Math.PI / 2);
    this.tiles = new THREE.InstancedMesh(
      g,
      new THREE.MeshBasicMaterial({ color: 0xe6d6a0, transparent: true, opacity: 0.34, depthWrite: false }),
      900
    );
    this.tiles.frustumCulled = false;
    this.tring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xe0503a, transparent: true, opacity: 0.9, depthWrite: false })
    );
    this.kruhy = new THREE.InstancedMesh(
      new THREE.RingGeometry(0.35, 0.45, 32).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }),
      24
    );
    this.kruhy.frustumCulled = false;
    this.kruhy.count = 0;
    G.e.scene.add(this.tiles, this.tring, this.kruhy);
    this.ef = new Efekty(G);
    this.zaloha = first && !vedi;
    if (povol('veteran') || cesta('strelec')) first = true;
    this.zacal = first;
    // z přikrčení na někoho, kdo o hráči nevěděl
    this.zeTmy = this.zaloha && G.plizi;
    G.plizi = G.me.pliz = false;
    for (const u of G.units) u.pozor = 0;
    // kdo boj začal, ten v něm je, i kdyby na něj zrovna nebylo vidět
    if (kdo && kdo.st !== 'mrtvy') this.pridej(kdo);
    this.join();
    srovnejDruzinu(G);
    this.mates = G.druzi.filter(u => u.st !== 'mrtvy' && u.crew && !lezi(u.crew));
    for (const u of this.mates) {
      u.path = [];
      u.fx = {};
    }
    G.me.fx = {};
    G.mode = 'boj';
    G.lvl.boj = true;
    naSvuj(G);
    G.goalAct = null;
    G.me.run = false;
    if (maJm('hrda') || this.mates.some(m => this.maDruh(m, 'hrda'))) for (const u of this.foes) u.mor -= 28;
    // jak hráč vypadá, to soupeř vidí dřív než zbraň
    const st = dojemStrach();
    if (st) for (const u of this.foes) if (clovek(u)) u.mor -= st;
    if (cesta('strelec') && this.foes.length) {
      // léčka: než si všimnou, první dva zakopnou
      for (const u of this.foes.slice(0, 2)) u.slow = 2;
      G.ui.toast('Léčka sklapla', 'trap', 1);
    }
    const pan = this.foes.some(u => u.foe!.id.startsWith('sef_'));
    if (pan) audio.sfx('gong', { vol: 0.7 });
    audio.scene('combat', { danger: clamp(this.foes.length * 0.25, 0.2, 1), sef: pan });
    // co hráč zrovna dělal, to nechá být a udělá to potom
    G.ui.cancel = true;
    G.ui.odsun('boj');
    G.ui.close();
    G.ui.combat(true);
    G.moodNow(0.7);
    G.fstep = () => {
      G.look2();
      hledejPasti(G);
    };
    void this.start(first);
  }
  join() {
    const G = this.G,
      my = new Set(this.foes.map(skupina)),
      cand = G.units.filter(u => u.side === 'zly' && u.foe && u.st !== 'mrtvy' && !this.foes.includes(u)).sort((a, b) => a.dist(G.me) - b.dist(G.me));
    for (const u of cand) {
      const tlupa = my.has(skupina(u));
      // koho uspal plyn, toho nevzbudí ani tohle. Kdo s hráčem nic nemá, ten se do cizí rvačky neplete, dokud nejde o jeho tlupu
      if (podPlynem(u) || (!tlupa && !najemnik(u) && G.klidny(u))) continue;
      if ((G.naDosah(u) && (this.foes.length < 3 || u.dist(G.me) < 4)) || (tlupa && u.dist(G.me) < (u.raid ? 7 : 13))) {
        if (najemnik(u) && !u.angry && G.floor && (G.house(G.floor.b.id, G.floor.sec).klid >= 30 || primluva(G.c, G.floor.b.id, G.floor.sec)))
          continue;
        this.pridej(u);
        my.add(skupina(u));
      }
    }
  }
  /** Než se začne, každý stojí na svém políčku. Při nájezdu se totiž tlačí jeden na druhém. */
  private async rozestup() {
    const G = this.G,
      B = new Set([G.me.x + ',' + G.me.z]);
    for (const u of [...this.mates, ...this.foes]) {
      let k = u.x + ',' + u.z;
      for (let r = 1; r < 5 && B.has(k); r++)
        for (let a = -r; a <= r && B.has(k); a++)
          for (let b = -r; b <= r && B.has(k); b++) {
            const X = u.x + a,
              Z = u.z + b;
            if (Math.max(Math.abs(a), Math.abs(b)) !== r || B.has(X + ',' + Z) || !G.lvl.free(X, Z) || G.occu(X, Z)) continue;
            const p = G.lvl.path([u.x, u.z], [X, Z], { shut: true, max: 240 });
            if (!p?.length || p.length > r + 2) continue;
            u.goto(p);
            k = X + ',' + Z;
          }
      B.add(k);
    }
    for (let i = 0; i < 30 && [...this.mates, ...this.foes].some(u => u.path.length); i++) await wait(50);
  }
  private pridej(u: Unit) {
    u.path = [];
    u.st = 'zly';
    u.moving = true;
    u.angry = true;
    u.honi = 0;
    u.fx = {};
    // koho hráč napadne ve spánku, toho tím vzbudí
    u.spi = 0;
    delete this.G.c.spi?.[u.id];
    u.uteka = false;
    u.prib = false;
    u.behu = 0;
    u.zn ||= S.a.roz >= 6;
    this.foes.push(u);
  }
  /** Rána přivolá další z okolí místa, odkud se ozvala, až na `dal` metrů. */
  private hluk(n: number, od: { x: number; z: number } = this.G.me, dal = n * 0.75) {
    const G = this.G;
    if (n < 12 || this.foes.length > 6) return;
    for (const u of G.units)
      if (
        u.side === 'zly' &&
        u.st !== 'mrtvy' &&
        !this.foes.includes(u) &&
        !najemnik(u) &&
        !podPlynem(u) &&
        (usnul(u) || !G.klidny(u)) &&
        u.dist(od) < dal &&
        this.foes.length < 7
      )
        this.pridej(u);
  }
  async start(first: boolean) {
    this.busy = true;
    await this.rozestup();
    await wait(350);
    if (!this.foes.length) return this.end('Klid');
    const zna = znamyVBoji(this.G as any, this.foes);
    if (zna) {
      await wait(1100);
      this.odejde(zna, 0.5);
      if (this.over) return;
    }
    // lepší nabídka: nejslabší z party přejde k hráči na jeden boj
    const lidi = this.foes.filter(u => clovek(u) && !u.elite && !u.foe!.id.startsWith('sef_') && !u.foe!.id.startsWith('spr_') && !u.raid);
    if (um('recPretah') && lidi.length > 1 && !dnes('pretah')) {
      pouzij('pretah');
      this.prebehne(lidi.sort((a, b) => a.max - b.max)[0]);
      cvic('rec', 60, 'pretah');
      await wait(700);
    }
    // vážné slovo: slabší to ani nezkusí
    if (um('recVaha'))
      for (const u of [...this.foes])
        if (clovek(u) && u.max < 48 + S.lvl * 2 && R.ch(0.5)) {
          this.G.ui.float(u.head, 'Nic nechci!', '#ffe2b0', true);
          this.yield(u);
        }
    if (this.over) return;
    this.okoli();
    if (!first) {
      const d = Math.min(...this.foes.map(u => u.dist(this.G.me))),
        zver = this.foes.every(zvire),
        jeden = this.foes.length === 1,
        // hlas, na který hráč přišel, byl nastražený
        lecka = this.foes.some(u => u.hlas && this.G.c.met[`hl:${u.hlas}/past`]);
      this.G.ui.banner(
        lecka ? 'Léčka' : d <= 3 ? 'Přepadli tě' : zver ? (jeden ? 'Zavětřil tě' : 'Zavětřili tě') : jeden ? 'Všiml si tě' : 'Všimli si tě'
      );
      await wait(500);
      this.my = false;
      await this.enemies();
    } else this.mine();
  }
  /** Kolemjdoucí: kdo tě má rád, pomůže. Ostatní utečou do nejbližšího vchodu. */
  private okoli() {
    const G = this.G;
    if (G.floor || this.over || !this.foes.some(u => !zvire(u) || u.max > 40)) return;
    for (const u of rozprchni(G, G.me.x, G.me.z, 11).slice(0, 2)) this.mates.push(pridejSe(G, u));
  }
  mine() {
    if (this.over) return;
    const me = this.G.me;
    this.round++;
    this.my = true;
    this.busy = false;
    const drzi = this.posledni || this.dech;
    this.posledni = this.dech = false;
    this.ap =
      maxAp() -
      (prehrati(!!this.G.floor) > 8 ? 1 : 0) -
      (me.slow ? 2 : 0) -
      (me.fx.omracen ? 4 : 0) -
      (me.fx.mrzne ? 2 : 0) +
      (this.round === 1 && this.zacal && S.a.mrs >= 10 ? 2 : 0);
    if (stranka('krev') && S.uc.some(u => u.id === 'krvaci')) this.ap -= 2;
    this.ap = Math.max(2, this.ap);
    me.slow = 0;
    if (me.fx.hori) {
      const n = Math.round(maxHp() * 0.05) + 1;
      // koho právě něco zachránilo, ten má svůj tah jistý: uhořet může až po něm
      if (S.hp - n > 0) this.G.hurt(n);
      else if (drzi) S.hp = 1;
      else if (!this.zachrana()) this.G.hurt(n);
      // tah navíc je ten, který právě začíná
      this.posledni = this.dech = false;
      this.G.ui.toast('Hoříš! Utíkej z ohně', 'hori', -1);
      if (S.hp <= 0) return;
    }
    this.ubyva(me);
    if (this.cd) this.cd--;
    this.join();
    this.calc();
    this.G.look2();
    this.G.ui.combat(true);
    // zbyl jen někdo ve tmě: hráč má vědět, proč boj neskončil
    const N = this.foes.length;
    if (N && !this.used.has('tma') && !this.foes.some(u => u.vis)) {
      this.used.add('tma');
      const f = this.foes[0];
      this.G.ui.toast(
        N === 1 ? (f.name || f.foe!.cs) + (this.zamcene(f) ? ' je za zamčenými dveřmi' : ' je mimo dohled') : `Mimo dohled: ${N}×`,
        'ear',
        -1
      );
    }
  }
  occ(x: number, z: number) {
    return this.G.units.some(u => u.st !== 'mrtvy' && u.x === x && u.z === z);
  }
  /** Stojí na tom políčku někdo, ať je to kdokoliv: hráč se mezi ostatní nepočítá. */
  private stojiTu(x: number, z: number) {
    return this.occ(x, z) || (this.G.me.x === x && this.G.me.z === z);
  }
  /** Parťák, se kterým se dá prohodit místo. Kdo leží u kulometu, ten se nehne. */
  partak(x: number, z: number) {
    return this.mates.find(m => m.st !== 'mrtvy' && m.x === x && m.z === z && !(m as any).kulomet);
  }
  /** Co mi v boji opravdu stojí v cestě: kolem parťáka se protáhnu i ve dveřích. */
  plno(x: number, z: number) {
    const p = this.partak(x, z);
    return this.G.units.some(u => u !== p && u.st !== 'mrtvy' && u.x === x && u.z === z);
  }
  private delka(p: P2[], x: number, z: number) {
    let c = 0;
    for (const s of p) {
      c += s[0] !== x && s[1] !== z ? 1.4 : 1;
      [x, z] = s;
    }
    return c;
  }
  /** Parťák udělá místo: přejde na dlaždici, ze které jde ten, komu uhýbá. */
  private async pustMe(m: Unit, kam: P2) {
    const o = m.spd;
    m.spd = 4.6;
    m.goto([kam]);
    for (let i = 0; m.path.length && i < 60; i++) await wait(16);
    if (m.path.length) m.at(kam[0], kam[1]);
    m.spd = o;
  }
  /** Střelec nebo raněný parťák pustí dopředu toho, kdo se kvůli němu nedostane k nepříteli. */
  private async vystrida(u: Unit, f: Unit): Promise<boolean> {
    const plny = this.busyFor(u),
      s = this.G.lvl.path([u.x, u.z], [f.x, f.z], { boj: true, shut: true, max: 5000, busy: (x, z) => plny(x, z) && !this.partak(x, z) })?.[0],
      m = s && this.partak(s[0], s[1]),
      strelec = (o: Unit) => !!o.crew?.eq?.zbran && (it(o.crew.eq.zbran).rng || 1) > 2;
    if (!m || m === u || strelec(u) || !(strelec(m) || (m.hp < m.max * 0.35 && u.hp > u.max * 0.5))) return false;
    const zpet = this.pustMe(m, [u.x, u.z]);
    await this.krok(u, s);
    await zpet;
    return true;
  }
  /** Moje cesta v boji. Přes parťáka jen tehdy, když se to volnou cestou nedá nebo je delší. */
  cesta(kam: P2, boj = false): P2[] | null {
    const { x, z } = this.G.me,
      // zavřené dveře nestojí nic navíc, stejně jako na vyznačených polích; jen když je to nastejno, jde se tudy, kde je otevřeno
      o = { boj, shut: true, max: 3000, dvere: 0.01 },
      najdi = (vadi: (x: number, z: number) => boolean) => {
        const a = this.G.lvl.path([x, z], kam, { ...o, busy: (x, z) => this.occ(x, z) || vadi(x, z) }),
          b = this.G.lvl.path([x, z], kam, { ...o, busy: (x, z) => this.plno(x, z) || vadi(x, z) });
        return a && b && this.delka(a, x, z) > this.delka(b, x, z) + 0.05 ? b : a || b;
      },
      primo = najdi(() => false);
    // past, o které hráč ví, obejde, když to není daleko
    if (!primo?.some(p => vidiPast(this.G, ...p))) return primo;
    const kolem = najdi((x, z) => vidiPast(this.G, x, z));
    return kolem && this.delka(kolem, x, z) <= (boj ? this.delka(primo, x, z) + 3 : this.ap + 0.01) ? kolem : primo;
  }
  /** Kam dojdu za zbylé akce. */
  calc() {
    this.G.lvl.mine(() => this.calc1());
  }
  /** Pole na dosah a kolik stojí. Přes pasti, o kterých hráč ví, se počítá jen tam, kam se jinudy nedostane. */
  private dosah(pasti: boolean): Map<string, number> {
    const G = this.G,
      L = G.lvl,
      m = new Map([[G.me.x + ',' + G.me.z, 0]]),
      q: [number, number, number][] = [[0, G.me.x, G.me.z]];
    while (q.length) {
      q.sort((a, b) => a[0] - b[0]);
      const [c, x, z] = q.shift()!;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          if ((!a && !b) || !L.step(x, z, a, b, true) || this.plno(x + a, z + b)) continue;
          if (!pasti && vidiPast(G, x + a, z + b)) continue;
          const n = c + (a && b ? 1.4 : 1),
            k = x + a + ',' + (z + b);
          if (n > this.ap + 0.01 || (m.get(k) ?? 99) <= n) continue;
          m.set(k, n);
          q.push([n, x + a, z + b]);
        }
    }
    return m;
  }
  private calc1() {
    const G = this.G,
      L = G.lvl,
      m = (this.reach = this.dosah(false));
    if (G.skryte.some(p => p.vidi)) for (const [k, n] of this.dosah(true)) if (!m.has(k)) m.set(k, n);
    let i = 0;
    const M = new THREE.Matrix4();
    if (this.my && !this.over)
      for (const k of m.keys()) {
        const [x, z] = k.split(',').map(Number);
        if (i < 900 && (x !== G.me.x || z !== G.me.z)) this.tiles.setMatrixAt(i++, M.makeTranslation(x + 0.5, L.y + 0.05, z + 0.5));
      }
    this.tiles.count = i;
    this.tiles.instanceMatrix.needsUpdate = true;
  }
  // ——— zbraň v ruce ———
  /** Kolik nábojů je v zásobníku. Nová zbraň přijde nabitá, pokud je z čeho: napřed ale patří náboje té, kterou hráč drží. */
  nabito(w: St): number {
    const d = it(w);
    if (!d.mag) return has(S.inv, d.ammo!);
    if (w.z == null) {
      const v = weapon(),
        vRuce = v && v !== w && it(v).mag && it(v).ammo === d.ammo ? Math.max(0, it(v).mag! - this.nabito(v)) : 0,
        // náboje svěřené na převoz se do zbraně samy nenabijí
        n = clamp(mojeNaboje(d.ammo!) - vRuce, 0, d.mag);
      spend([S.inv], d.ammo!, n);
      w.z = n;
    }
    return Math.max(0, w.z);
  }
  /** Nabije obě nové zbraně dřív, než se z lišty čte, co je v nich a co v batohu: od té chvíle už se náboje samy nestěhují. */
  nabij() {
    for (const w of [weapon(), S.eq.zbran, S.eq.zbran2]) if (w && it(w).mag) this.nabito(w);
  }
  /** hráč už v tomhle boji slyšel, že střílí náboje ze zakázky */ private reklCizi = false;
  /** Zbývá na další ránu už jen munice, kterou hráč veze někomu jinému? */
  zCizich(w: St | null = weapon()): boolean {
    const d = w && it(w);
    return !!d?.ammo && (d.mag ? this.nabito(w!) : 0) + mojeNaboje(d.ammo) < (d.use || 1) && this.maNaRanu(w!);
  }
  w(): St | null {
    const w = weapon();
    return w && it(w).ammo && !this.maNaRanu(w) ? null : w;
  }
  /** Dá se s ní ještě vystřelit, třeba po přebití? Dávce nestačí jeden náboj navíc, když jich chce víc. */
  maNaRanu(w: St): boolean {
    const d = it(w),
      n = this.nabito(w);
    return n + (d.mag ? has(S.inv, d.ammo!) : 0) >= (d.use || 1);
  }
  /**
   * Bajonet: v zásobníku není ani na ránu, ale na délku paže se dá bodnout. Do těla vždycky sedne a je tichý; mířit jinam je těžší jako s každou zbraní.
   * Bez cíle = v batohu není čím nabít, takže nic jiného než bodnout tahle zbraň nesvede.
   */
  private bod(u?: { x: number; z: number }): Item | null {
    const w = weapon(),
      d = w && it(w);
    if (!w || this.hazi || !d!.ammo || !d!.ef?.bajonet || this.nabito(w) >= (d!.use || 1)) return null;
    if (u ? Math.hypot(u.x - this.G.me.x, u.z - this.G.me.z) > 1.5 : this.maNaRanu(w)) return null;
    return { ...d!, ...BODNUTI };
  }
  d(): Item {
    if (this.hazi) return it(this.hazi);
    const b = this.bod();
    if (b) return b;
    const w = this.w();
    return w ? it(w) : { ...ITEMS.nuz, id: 'pest', dmg: ranaPesti(), ap: 3, rng: 1, hit: 6, crit: 0, look: null as any, ammo: undefined, use: 0 };
  }
  cost() {
    const d = this.d();
    return this.hazi || this.bod() ? Math.max(1, d.ap!) : akciNaRanu(d);
  }
  /** Kolik akcí by rána stála s touhle zbraní v ruce a jestli by to byla jen pěst: bez nábojů se střílet nedá. */
  cena(w: St | null | undefined): [ap: number, pest: boolean] {
    const d = w && it(w);
    if (!d) return [3, true];
    if (d.ammo && !this.maNaRanu(w!)) return d.ef?.bajonet ? [d.ap!, false] : [3, true];
    return [akciNaRanu(d), false];
  }
  /** Bonus k ráně, kterou hráč opravdu dá: pěsti ani hodu nepomůže, co je na zbrani v ruce. */
  private bonus(m: 'hit' | 'crit' | 'melee' | 'gun') {
    return mod(m, !!this.hazi || (!this.leti && !this.w()));
  }
  /** Kulka je venku a ještě nedopadla: patří ke zbrani, i kdyby byla poslední a zásobník už zůstal prázdný. */
  private leti = false;
  /** Kolikrát víc rána bere podle toho, co se o cíli ví předem. Totéž platí v odhadu na kartě. */
  private nasobky(u: Unit, d: Item, p: Part) {
    return (
      KAM[p][1] *
      (this.slabina(u) === p ? 1.35 : 1) *
      (this.zaloha && d.ammo && um('strStin') ? 2 : 1) *
      (u.rad === 'zpravy' && (u.kouka || u.fx.omracen) ? 1.6 : 1) *
      (this.zady(u) ? ZEZADU : 1) *
      (this.zeTmy && this.zaloha ? ZE_TMY : 1)
    );
  }
  /** Rána, která vážně zraní určitě, ne jen se štěstím. */
  private jiste(u: Unit, d: Item) {
    return this.sure || this.used.has('+jiste') || !!u.fx.spi || (this.jmZbrane(d) === 'atamanka' && !this.used.has('atamanka'));
  }
  prebitAp() {
    return prebitAp();
  }
  async prebij() {
    const w = weapon(),
      d = w && it(w);
    if (!w || !d?.mag || !this.my || this.busy || this.nabito(w) >= d.mag) return;
    if (!has(S.inv, d.ammo!)) return this.G.ui.toast('Došly náboje', 'ammo', -1);
    if (this.ap < this.prebitAp()) return this.G.ui.toast('Málo akcí', 'bolt', -1);
    // napřed vlastní; do zakázky sáhne jen tehdy, když by jinak nebylo čím vystřelit
    const cizi = this.zCizich(w),
      n = Math.min(d.mag - w.z!, cizi ? has(S.inv, d.ammo!) : mojeNaboje(d.ammo!));
    if (n <= 0) return this.G.ui.toast('Zbytek nábojů vezeš na zakázku', 'ammo', -1);
    if (cizi) this.G.ui.toast('Nabito náboji ze zakázky, budou chybět', 'ammo', -1);
    spend([S.inv], d.ammo!, n);
    w.z! += n;
    this.ap -= this.prebitAp();
    audio.sfx('reload');
    this.after();
  }
  // ——— šance ———
  /** Téhle zbrani nevadí kryt ani dálka. */
  skrzKryt(d = this.d()) {
    return this.jmZbrane(d) === 'oko';
  }
  /** Z čeho se skládá šance na zásah: [popis, procenta]. Prázdné = nedosáhnu. */
  rozpis(u: Unit, p = this.part): [string, number][] {
    const G = this.G,
      b = this.bod(u),
      d = b || this.d(),
      r = Math.hypot(u.x - G.me.x, u.z - G.me.z),
      o: [string, number][] = [];
    if (this.hazi || r > dosahZ(d) || !G.lvl.los([G.me.x, G.me.z], [u.x, u.z], strili(d))) return o;
    const P = (a: string, v: number) => {
      if (Math.abs(v) >= 0.5) o.push([a, v]);
    };
    if (b) {
      P('bajonet', 100);
      P(MIRIS + KAM_CS[p], KAM[p][0]);
      return o;
    }
    P('základ', 72);
    P('tvoje muška', this.bonus('hit'));
    P('uhýbá', -(u.fx.omracen || u.fx.spi || u.kouka ? 0 : u.foe!.dodge));
    P(MIRIS + KAM_CS[p], KAM[p][0]);
    if (strili(d)) {
      const oko = this.skrzKryt(d);
      if (!oko) P('dálka', -Math.max(0, r - d.rng! * 0.45) * (60 / d.rng!));
      if (d.rng! > 12 && r < 2.5) P('moc blízko', -14);
      if (!oko && this.cover(u)) P('je krytý', -KRYT);
      if (this.ef.vKouri(G.me.x, G.me.z, u.x, u.z)) P('kouř', -40);
      if (S.a.mrs < 6 && this.d().kg > 4) P('těžká střelná zbraň', -6);
    } else P('zblízka', 10);
    const tma = (G.night() > 0.6 && !S.torch && !G.floor) || this.dark;
    if (tma && strili(d) && !povol('hornik') && !stranka('nocni') && !(d.ef?.svetlo && S.light > 0))
      P(d.ef?.svetlo ? 'tma, vybitá svítilna' : 'tma', this.dark ? -10 : -16);
    if (this.sure) P('jistá ruka', 60);
    if (u.hurt) P('je zraněný', 4);
    if (u.fx.omracen || u.fx.spi || u.kouka) P('nehýbe se', 25);
    if (G.me.fx.oslepen) P('oslepení', -40);
    if (stranka('strachpsi') && ['pes', 'vlk'].includes(u.a.look.kind)) P('bojíš se psů', -20);
    if (stranka('kratko') && r > 2.5) P('špatně vidíš na dálku', -8);
    if (this.zady(u)) P('je k tobě zády', 10);
    if (this.zeTmy && this.zaloha) P('neví o tobě', 25);
    return o;
  }
  chance(u: Unit, p = this.part): number {
    const o = this.rozpis(u, p);
    if (!o.length) return 0;
    const b = this.bod(u),
      d = b || this.d();
    // první rána z krytu a jistota nejdou minout
    if (this.sure || this.used.has('+jiste') || (um('strPrvni') && d.ammo && !this.used.has('prvni') && this.mycover(u))) return 100;
    if (this.jmZbrane(d) === 'posledni' && weapon()!.z === 1) return 100;
    return Math.round(
      clamp(
        o.reduce((a, x) => a + x[1], 0),
        4,
        b ? 100 : 97
      )
    );
  }
  /** Kolik rána průměrně udělá: ať je z čeho vybírat, kam mířit. */
  odhad(u: Unit, p = this.part): [number, number] {
    const b = this.bod(u),
      d = b || this.d();
    if (!d.dmg) return [0, 0];
    if (!b && this.podriznout(u, this.jmZbrane(d))) return [Math.ceil(u.hp), Math.ceil(u.hp)];
    const k = (b ? silaBodnuti() : this.sila(d)) * this.nasobky(u, d, p) * (this.jiste(u, d) ? KRIT : 1),
      // Kladivo na pancíře ho rozbije dřív, než rána dopadne
      a = 100 / (100 + this.pancir(um('tezStroj') && !d.ammo ? ({ ...u, foe: { ...u.foe!, arm: 0 } } as Unit) : u, d) * 6);
    return [Math.max(1, Math.round(d.dmg[0] * k * a)), Math.max(1, Math.round(d.dmg[1] * k * a))];
  }
  /** Kladivo na pancíře: první rána zblízka ho rozbije a sama už jde do živého, ať je to nůž, bajonet, nebo rozmach. */
  private rozbij(u: Unit, d: Item) {
    if (!um('tezStroj') || d.ammo || !u.foe!.arm) return;
    u.foe = { ...u.foe!, arm: 0 };
    this.G.ui.float(u.head, 'Pancíř pryč', '#c8f07a', true);
  }
  private sila(d: Item) {
    const w = weapon();
    return (1 + this.bonus(d.ammo ? 'gun' : 'melee') / 100) * this.mrazi(this.jmZbrane(d));
  }
  /** Ledovka v mrazu bije dvojnásob, ať ji drží kdokoliv. */
  private mrazi(jm: string) {
    return jm === 'ledovka' && temp() <= LEDOVKA_OD ? 2 : 1;
  }
  /** Irakliho dýka: zezadu stačí jedna rána, ale opravdu zezadu. Šéfa ani silnější kus tak nedostane. */
  private podriznout(u: Unit, jm: string, kdo: Unit = this.G.me) {
    return jm === 'dyka' && !u.elite && !/^(sef|spr)_/.test(u.foe!.id) && zezadu(this.G, u, kdo);
  }
  /** Dívá se jinam, třeba na parťáka: rána zezadu sedne líp a víc bolí. */
  zady(u: Unit, kdo: Unit = this.G.me) {
    return !u.fx.spi && zezadu(this.G, u, kdo);
  }
  /** jméno zbraně, kterou se zrovna útočí: s posledním nábojem už by se to z ní nepoznalo */ private bije = '';
  /** Jméno zbraně, kterou hráč právě teď opravdu uhodil. Prázdná zbraň, pěst, bajonet ani hozená věc cizí schopnost nemají. */
  private jmZbrane(d: Item): string {
    const w = weapon();
    return this.hazi || !w || d.id !== it(w).id ? '' : w.jm || '';
  }
  /** Totéž u parťáka: jméno toho, co drží. Půjčený kulomet ani holé ruce žádné nemají. */
  private jmDruha(u: Unit): string {
    return (u as any).kulomet ? '' : u.crew?.eq?.zbran?.jm || '';
  }
  /** Má to parťák na sobě? */
  private maDruh(u: Unit, jm: string) {
    return Object.values(u.crew?.eq || {}).some(s => s?.jm === jm);
  }
  /** Pancíř proti tomu, co není ze zbraně: výbuch, oheň, past. Kdo splnil „Zouvat se!“, tomu nepřekáží žádný. */
  private holyPancir(u: Unit, lepta = 0) {
    return u.rad === 'zout' && !S.boots ? 0 : Math.max(0, u.foe!.arm - lepta) + (u.D ?? this.G.c.danger);
  }
  /** `kdo` = kdo ránu dal: záleží na tom, odkud přišla a co v ruce drží on, ne hráč. */
  private pancir(u: Unit, d: Item, kdo: Unit = this.G.me) {
    const f = u.foe!;
    let a = f.arm + (u.D ?? this.G.c.danger);
    if (TRIK[f.id] === 'zada' && this.zady(u, kdo)) a *= 0.3;
    if (u.rad === 'zout' && !S.boots) a = 0;
    if (u.rad === 'dvere' && this.dvereOtevrene(u)) a += 8;
    if ((kdo === this.G.me ? this.jmZbrane(d) : this.jmDruha(kdo)) === 'uralka') return 0;
    a -= (d.ef?.prurez || 0) + ((u as any).lept || 0) * 2;
    return Math.max(0, a * (1 - (UMI_ZBRAN[d.id]?.pr || 0)) - (u.fx.hori ? 1 : 0));
  }
  slabina(u: Unit): Part | null {
    return SLABINA[u.foe!.id] || (u.foe!.slab as Part) || null;
  }
  zeSlabina(u: Unit) {
    return znaSlabinu(u.foe!.id);
  }
  private dvereOtevrene(u: Unit) {
    return this.G.lvl.doors.some(d => d.open && Math.abs(d.x - u.x) + Math.abs(d.z - u.z) < 7);
  }
  cover(u: Unit) {
    return this.kryt(u.x, u.z, this.G.me.x, this.G.me.z);
  }
  /** Stojí na (x,z) za něčím nízkým, když se na něj míří z (ax,az)? Chrání jen to, přes co střela opravdu přiletí; přesně rohem i to, co stojí na rohu. */
  private kryt(x: number, z: number, ax: number, az: number) {
    const L = this.G.lvl,
      dx = ax - x,
      dz = az - z;
    return [
      [Math.abs(dx) >= Math.abs(dz) ? Math.sign(dx) : 0, 0],
      [0, Math.abs(dz) >= Math.abs(dx) ? Math.sign(dz) : 0],
      Math.abs(dx) === Math.abs(dz) ? [Math.sign(dx), Math.sign(dz)] : [0, 0]
    ].some(([a, b]) => (a || b) && L.in(x + a, z + b) && L.solid[L.i(x + a, z + b)] && L.low[L.i(x + a, z + b)]);
  }
  mycover(u: { x: number; z: number }) {
    return this.kryt(this.G.me.x, this.G.me.z, u.x, u.z);
  }
  // ——— můj tah ———
  async click(x: number, z: number) {
    if (!this.my || this.busy || this.over) return;
    if (this.hazi) return this.hod(x, z);
    const u = this.foes.find(f => f.st !== 'mrtvy' && f.x === x && f.z === z);
    if (u) return this.attack(u);
    const k = x + ',' + z,
      c = this.reach.get(k);
    if (c == null || !c) return;
    const p = this.G.lvl.mine(() => this.cesta([x, z]));
    if (!p) return;
    await this.dojdi(p, c);
    if (this.over || S.hp <= 0) return;
    this.uklouz(p.length);
    this.after();
  }
  /** Na ulici v mrazu běh klouže. Valenky, holinky a hroty v podrážce drží. */
  private uklouz(n: number) {
    if (this.G.floor || n < 6 || temp() > -8 || drziNaLedu(S.eq.nohy) || !R.ch(0.14)) return;
    this.ap = 0;
    this.G.me.play('hit');
    this.G.ui.toast('Uklouzl' + (S.zena ? 'a' : '') + ' jsi na ledu', 'cold', -1);
  }
  /** Dojde tam a zaplatí za to. Koho cestou zastaví past, ten platí jen za kus, který ušel. */
  private async dojdi(p: P2[], c: number) {
    const R0 = this.reach,
      me = this.G.me,
      kam = p[p.length - 1];
    await this.run(p);
    const kus = me.x === kam[0] && me.z === kam[1] ? c : (R0.get(me.x + ',' + me.z) ?? c);
    this.ap = Math.max(0, +(this.ap - kus).toFixed(1));
  }
  /** Dveře, kterými se v boji prošlo, zůstanou otevřené i po načtení. */
  private otevri(d: Door) {
    const G = this.G;
    if (!G.floor) return;
    G.floor.setDoor(d, true);
    G.c.doors[d.id] = 1;
  }
  private async run(p: P2[]) {
    const G = this.G,
      me = G.me;
    // o které pasti hráč věděl už předtím, na tu šlape schválně
    const videl = new Set(p.filter(q => vidiPast(G, ...q)).map(q => q.join()));
    this.busy = true;
    this.tiles.count = 0;
    me.spd = 4.6;
    for (const q of p) {
      const e = G.lvl.doorAt(me.x, me.z, Math.sign(q[0] - me.x), Math.sign(q[1] - me.z));
      if (e && !e.open) this.otevri(e);
      const m = this.partak(q[0], q[1]),
        zpet = m && this.pustMe(m, [me.x, me.z]);
      me.goto([q]);
      while (me.path.length && !this.over) await wait(16);
      await zpet;
      if (this.over) break;
      // cizí past sklapne i v boji; a kdo ji zahlédne před sebou, zastaví se, jako kdykoli jindy
      if (dosahl(G) || p.slice(p.indexOf(q) + 1).some(s => vidiPast(G, ...s) && !videl.has(s.join()))) break;
    }
    if (S.hp <= 0) return;
    if (me.fx.hori && !this.ef.vOhni(me.x, me.z)) delete me.fx.hori;
    this.busy = false;
    G.look2();
    this.join();
  }
  after() {
    if (this.over) return;
    this.calc();
    this.G.ui.combat(true);
    if (this.ap < 1 && !(this.prebitAp() === 0 && this.maPrebit())) void this.done();
  }
  maPrebit() {
    const w = weapon(),
      d = w && it(w);
    return !!d?.mag && this.nabito(w!) < d.mag && (mojeNaboje(d.ammo!) > 0 || this.zCizich(w));
  }
  /** Zasáhne zbraň v ruce u toho, kdo stojí na (x, z)? Dlouhá zbraň o pole dál, přes zeď žádná a mezi pruty mříže jen střela. */
  private dostane(x: number, z: number, u: Unit, d = this.d()): boolean {
    return Math.hypot(u.x - x, u.z - z) <= dosahZ(d) && this.G.lvl.los([x, z], [u.x, u.z], strili(d));
  }
  /** Dojde k němu a ještě mu dá ránu, nebo na ni akce nezbudou? */
  stihne(u: Unit): boolean {
    if (this.dostane(this.G.me.x, this.G.me.z, u)) return this.ap >= this.cost();
    const [q, c] = this.kNemu(u),
      [x, z] = q?.[q.length - 1] || [this.G.me.x, this.G.me.z];
    return !!q && this.dostane(x, z, u) && this.ap - c >= this.cost();
  }
  /** Kde bude hráč stát, když na něj teď půjde. */
  konecK(u: Unit): P2 {
    const me = this.G.me;
    return this.kNemu(u)[0]?.at(-1) || [me.x, me.z];
  }
  /** Uhodí ho odtamtud? */
  dosahneZ(x: number, z: number, u: Unit): boolean {
    return this.dostane(x, z, u);
  }
  /** Kam až k němu dojde za akce, které zbývají: cesta a její cena. Bez cesty null. */
  private kNemu(u: Unit): [P2[] | null, number] {
    const d = this.d();
    if (d.rng! > 1 && !d.ammo) {
      // s dlouhou zbraní se nechodí až k němu: stačí nejbližší místo, odkud dosáhne
      let kde: P2 | null = null,
        za = 99;
      for (const [k, c] of this.reach) {
        const [x, z] = k.split(',').map(Number);
        if (c && c < za && this.dostane(x, z, u, d)) ((kde = [x, z]), (za = c));
      }
      const p = kde && this.G.lvl.mine(() => this.cesta(kde!));
      if (p) return [p, za];
    }
    const me = this.G.me,
      p = this.cesta([u.x, u.z], true),
      q: P2[] = [];
    if (!p) return [null, 0];
    let c = 0,
      px = me.x,
      pz = me.z;
    for (const s of p) {
      const n = c + (s[0] !== px && s[1] !== pz ? 1.4 : 1);
      if (n > this.ap) break;
      c = n;
      q.push(s);
      [px, pz] = s;
    }
    return [q, c];
  }
  /** Dveře, které k němu brání v cestě, a jak k nim dojít: zamčené, nebo zavřené, když stojí hned za nimi. null = vede k němu i jiná cesta, nebo vůbec žádná. */
  dvereK(u: Unit): { d: Door; p: P2[] } | null {
    const G = this.G,
      L = G.lvl,
      busy = (x: number, z: number) => (x !== u.x || z !== u.z) && this.plno(x, z);
    if (!G.floor || this.cesta([u.x, u.z], true)) return null;
    const q = L.mine(() => L.path([G.me.x, G.me.z], [u.x, u.z], { shut: 2, max: 5000, busy })),
      p: P2[] = [];
    let [x, z]: P2 = [G.me.x, G.me.z];
    for (const s of q || []) {
      const d = s[0] === x || s[1] === z ? L.doorAt(x, z, s[0] - x, s[1] - z) : undefined;
      if (d && !d.open && (d.lock > 0 || (s[0] === u.x && s[1] === u.z))) return { d, p };
      p.push(s);
      [x, z] = s;
    }
    return null;
  }
  /** Zamčené dveře, za kterými je. */
  zamcene(u: Unit) {
    const z = this.dvereK(u);
    return z?.d.lock ? z : null;
  }
  /** Klik na toho, kdo je za dveřmi: dojde k nim. Odemčené rovnou otevře, a kdo stojí u zamčených, ten je zkusí vyrazit. */
  private async keDverim(u: Unit) {
    const z = this.dvereK(u);
    if (!z) return void this.G.ui.toast('Nedostaneš se k němu', 'x', -1);
    if (!z.p.length && z.d.lock) return this.udelej('zamek');
    const q: P2[] = [];
    let c = 0,
      [x, y]: P2 = [this.G.me.x, this.G.me.z];
    for (const s of z.p) {
      const n = c + (s[0] !== x && s[1] !== y ? 1.4 : 1);
      if (n > this.ap) break;
      c = n;
      q.push(s);
      [x, y] = s;
    }
    const u0 = z.d.lock || q.length < z.p.length || this.ap - c < 1;
    if (u0 && !q.length) return void this.G.ui.toast('Málo akcí', 'bolt', -1);
    if (q.length) await this.dojdi(q, c);
    if (this.over || S.hp <= 0) return;
    if (!u0 && this.otevriMezi(this.G.me, u)) {
      this.ap = +(this.ap - 1).toFixed(1);
      if (this.ap >= this.cost()) return this.attack(u);
    }
    this.after();
  }
  /** Stojí proti sobě a dělí je jen zavřené dveře: otevře je, aniž by se hnul z místa. */
  private otevriMezi(a: Unit, b: Unit): boolean {
    const d = this.G.lvl.zaDvermi([a.x, a.z], [b.x, b.z]);
    if (!d || !this.G.floor) return false;
    a.face(b.x, b.z);
    this.otevri(d);
    audio.sfx('door');
    this.G.look2();
    return true;
  }
  /** Je na dohled, ale do téhle rvačky nepatří: neútočí a útočit se na něj nedá, dokud se nepřidá. */
  mimo(u: Unit) {
    return u.side === 'zly' && u.st !== 'mrtvy' && !this.foes.includes(u);
  }
  /** Co udělá kliknutí na nepřítele. Stejné rozhodování jako v `attack`, ať vysvětlivka nelže. */
  coKlik(u: Unit): string {
    if (!this.my || this.busy || this.over) return '';
    if (this.mimo(u) && !this.hazi) return 'Do boje se zatím neplete.';
    const G = this.G,
      me = G.me,
      d = this.d(),
      ap = this.cost(),
      w = weapon(),
      strela = !!d.ammo;
    if (this.hazi) return !this.dohodi(u.x, u.z) ? 'Tam nedohodíš.' : this.ap < ap ? 'Na hod nemáš akce.' : 'Klik: hodíš to sem.';
    const bodak = this.bod(u),
      rana = bodak || this.bod() ? 'bodneš' : 'udeříš';
    if (strela && w && !bodak && this.nabito(w) < (d.use || 1))
      return this.maNaRanu(w)
        ? this.ap >= this.prebitAp()
          ? this.zCizich(w)
            ? 'Klik: nabiješ náboje ze zakázky.'
            : 'Klik: nabiješ.'
          : 'Na nabití nemáš akce.'
        : 'Prázdný zásobník.';
    if (this.ap < ap) return 'Na ránu nemáš akce.';
    if (this.chance(u)) return strela && !bodak ? 'Klik: vystřelíš.' : `Klik: ${rana}.`;
    if (strili(d))
      return G.lvl.los([me.x, me.z], [u.x, u.z], true)
        ? 'Je moc daleko.'
        : this.zamcene(u)
          ? 'Je za zamčenými dveřmi. Dojdi k nim a vyraz je.'
          : this.dvereK(u)
            ? 'Stojí hned za dveřmi. Otevři je.'
            : 'Nevidíš na něj.';
    const [q, c] = this.kNemu(u);
    if (!q) {
      const z = this.dvereK(u);
      if (z && !z.d.lock) {
        const zbude = this.ap - this.delka(z.p, me.x, me.z) - 1;
        return zbude < 0
          ? 'Klik: přiblížíš se, na dveře už akce nezbudou.'
          : zbude < ap
            ? 'Klik: otevřeš dveře, na ránu už akce nezbudou.'
            : `Klik: otevřeš dveře a ${rana}.`;
      }
      return !z
        ? 'Nedostaneš se k němu.'
        : z.p.length
          ? 'Je za zamčenými dveřmi. Klik: dojdeš k nim.'
          : this.ap < VYRAZIT
            ? 'Na vyražení dveří nemáš akce.'
            : `Klik: zkusíš vyrazit dveře (${G.crowChance(z.d)} %).`;
    }
    const [x, z] = q[q.length - 1] || [me.x, me.z],
      stihne = this.dostane(x, z, u, d) && this.ap - c >= ap;
    if (stihne && q.some(s => this.partak(s[0], s[1]))) return `Klik: protáhneš se kolem parťáka a ${rana}.`;
    return stihne ? `Klik: dojdeš k němu a ${rana}.` : 'Klik: přiblížíš se, na ránu už akce nezbudou.';
  }
  async attack(u: Unit) {
    if (!this.my || this.busy || this.over) return;
    if (this.hazi) return this.hod(u.x, u.z);
    const G = this.G,
      me = G.me,
      d = this.d(),
      ap = this.cost(),
      w = weapon();
    // kam se míří, to se rozhodne povelem; klik během výstřelu platí až pro další ránu
    const part = this.part;
    this.cil = u;
    if (d.ammo && w && !this.bod(u) && this.nabito(w) < (d.use || 1)) {
      if (this.ap >= this.prebitAp() && this.maNaRanu(w)) return this.prebij();
      G.ui.toast('Prázdný zásobník', 'ammo', -1);
      return;
    }
    if (this.ap < ap) {
      G.ui.toast('Málo akcí', 'bolt', -1);
      return;
    }
    let ch = this.chance(u);
    if (!ch && d.rng! <= 2) {
      const [q, c] = this.kNemu(u);
      if (!q) return this.keDverim(u);
      if (q.length) {
        await this.dojdi(q, c);
        if (this.over || S.hp <= 0) return;
        // rozběhnout se na někoho klouže stejně jako běh na volné místo
        this.uklouz(q.length);
      }
      ch = this.chance(u);
      if (!ch || this.ap < ap) return this.after();
    }
    if (!ch) {
      const vidim = G.lvl.los([me.x, me.z], [u.x, u.z], true),
        zam = !vidim && this.zamcene(u);
      G.ui.toast(vidim ? 'Moc daleko' : zam ? 'Je za zamčenými dveřmi' : 'Nevidím na něj', zam ? 'lock' : 'eye', -1);
      return;
    }
    this.busy = true;
    this.tiles.count = 0;
    me.face(u.x, u.z);
    await wait(140);
    const n = this.twice ? 2 : 1,
      bodak = this.bod(u),
      Z = UMI_ZBRAN[d.id] || {};
    this.ap = +(this.ap - ap).toFixed(1);
    this.bije = bodak ? '' : this.jmZbrane(d);
    let padla = !!bodak,
      ran = 0;
    // výstřel může přivolat další: kdo vyhrál, to se pozná, až dozní
    this.dozniva = true;
    for (let i = 0; i < n; i++) {
      if (u.st === 'mrtvy' || this.over) break;
      if (bodak) {
        // bodnutí je rána zblízka jako každá jiná: míří se s ní, překazí tah a spotřebuje, co hráč na příští ránu nachystal
        const hit = R() * 100 < this.chance(u, part);
        await this.blow(me, u, bodak, hit, G);
        cvic('tez', 30, 'b:' + u.foe!.id);
        if (hit) await this.zasah(u, bodak, {}, part, true);
        else {
          G.ui.float(u.head, 'vedle', '#b9b29c');
          audio.sfx('miss');
        }
        this.used.delete('+jiste');
        this.sure = false;
        this.zaloha = false;
        continue;
      }
      // Dvě rány: na druhou se mezi výstřely dobije z batohu, co v zásobníku chybí
      if (d.ammo && w && ((i && !this.dobij(w, d)) || this.nabito(w) < (d.use || 1))) break;
      // šance se počítá s nábojem v komoře: až po dobití, ale ještě před výstřelem
      const c = this.chance(u, part);
      if (d.ammo && w) {
        this.vystrel(w, d, d.use || 1);
        this.leti = true;
        ran++;
        if (this.zasek(w)) {
          audio.sfx('locked');
          G.ui.float(me.head, 'Zasekla se!', '#ff8a6a', true);
          await wait(260);
          this.leti = false;
          continue;
        }
      }
      const hit = R() * 100 < c,
        zKrytu = this.mycover(u);
      padla = true;
      await this.blow(me, u, d, hit, G);
      this.opotrebuj(w, d);
      cvic(d.ammo ? 'str' : 'tez', 24 + (100 - c) * 0.5 + u.max * 0.12, 'b:' + u.foe!.id);
      if (hit) await this.zasah(u, d, Z, part);
      else {
        G.ui.float(u.head, 'vedle', '#b9b29c');
        audio.sfx('miss');
      }
      this.leti = false;
      // první výstřel z krytu nespotřebuje rána nožem ani pěstí, a ani výstřel mimo kryt
      if (d.ammo && zKrytu) this.used.add('prvni');
      this.used.delete('+jiste');
      this.sure = false;
      this.zaloha = false;
    }
    // na druhou ránu nebylo z čeho: počká, až bude
    if (n > 1 && d.ammo && !bodak && ran < 2 && u.st !== 'mrtvy' && !this.over) G.ui.toast('Na druhou ránu nejsou náboje. Počká', 'ammo', -1);
    else this.twice = false;
    this.bije = '';
    this.bil = me;
    // hluk dělá to, čím se opravdu útočilo: bodnutí dům neprobudí
    const r = bodak || d,
      // zaseknutá zbraň jen cvakne, dům neprobudí
      no = padla ? r.noise || 0 : 0;
    this.slyset(r, no);
    this.busy = this.dozniva = false;
    this.check();
    this.after();
  }
  /** Co rána udělá s domem a s okolím: ruší klid a výstřel přivolá další, ať mířil na kohokoliv nebo na lampu. */
  private slyset(r: Item, no: number) {
    const G = this.G;
    // tichá střela dům nebudí, ať ji vystřelil hráč nebo parťák; rána kladivem ano
    if (r.ammo ? no > 6 : no >= 6) G.calm(-no * 1.7, r.ammo ? 'Výstřel' : 'Rámus', r.ammo ? 'gun' : 'hammer');
    if (!r.ammo || !no) return;
    if (no > 6) this.hlucno = true;
    this.hluk(no);
    this.rozzuri(no);
  }
  /** Kdo chce mít v domě ticho, toho výstřel rozzuří, ať střílel kdokoliv. */
  private rozzuri(no: number) {
    for (const f of this.foes)
      if (f.rad === 'ticho' && no > 6) {
        f.elite = Math.max(f.elite, 3);
        f.zn = true;
        this.G.ui.float(f.head, RADY.ticho.cs, '#ff8a6a', true);
      }
  }
  /** První rána z party probudí dům zpola proti hráčově; kde už se střílelo, tam další nic nemění. */
  private slysetPartu(u: Unit, d: Item) {
    const no = d.noise || 0;
    if (!d.ammo || no <= 6 || this.hlucno) return;
    this.hlucno = true;
    this.G.calm(-no * 0.85, 'Výstřel', 'gun');
    this.hluk(no, u, no * 0.4);
    this.rozzuri(no);
  }
  /** Výstřel vezme náboje ze zbraně. Šeptandě se šipky vracejí, obyčejné zůstanou ležet a po boji se seberou. */
  private vystrel(w: St, d: Item, n: number) {
    if (w.jm === 'septanda') return;
    if (d.mag) w.z = this.nabito(w) - n;
    else {
      if (mojeNaboje(d.ammo!) < n && !this.reklCizi) {
        this.reklCizi = true;
        this.G.ui.toast('Střílíš náboje ze zakázky, budou chybět', 'ammo', -1);
      }
      spend([S.inv], d.ammo!, n);
    }
    if (d.ammo === 'sipky') this.sipky++;
  }
  /** Mezi dvěma ranami doplní do zásobníku, co na druhou chybí. Vrátí, jestli je z čeho střílet. */
  private dobij(w: St, d: Item): boolean {
    const chybi = (d.use || 1) - this.nabito(w);
    if (chybi <= 0) return true;
    if (!d.mag || mojeNaboje(d.ammo!) < chybi) return false;
    spend([S.inv], d.ammo!, chybi);
    w.z = this.nabito(w) + chybi;
    audio.sfx('reload');
    return true;
  }
  /** Kolik ran ze sta skončí jen cvaknutím. */
  selze(w: St | null = weapon()): number {
    return w ? Math.round(zasekne(w, !this.G.floor)) : 0;
  }
  private zasek(w: St) {
    return R() * 100 < this.selze(w);
  }
  private opotrebuj(w: St | null, d: Item) {
    if (!w || w.i !== d.id) return;
    w.o = Math.min(
      100,
      (w.o || 0) +
        (d.ammo ? 0.35 * Math.sqrt(d.use || 1) : 0.45) * (stranka('smolar') ? 1.5 : 1) * (d.id === 'kytara' ? 12 : 1) * (d.ot ?? 1) * opotrV()
    );
  }
  /** Rána sedla: kolik, kam a co udělá navíc. `bodl` = bylo to bajonetem, ne zbraní samotnou. */
  private async zasah(u: Unit, d: Item, Z: any, p = this.part, bodl = false) {
    const G = this.G,
      jm = this.jmZbrane(d),
      cr = R() * 100 < (bodl ? 15 : this.bonus('crit')) || this.jiste(u, d),
      k = R.f(d.dmg![0], d.dmg![1]) * (bodl ? silaBodnuti() : this.sila(d)) * this.nasobky(u, d, p) * (cr ? KRIT : 1);
    if (this.zeTmy && this.zaloha) G.ui.float(u.head, 'Ze tmy!', '#ffd86a', true);
    this.rozbij(u, d);
    if (p === 'nohy') u.slow = 2;
    if (p === 'ruce') u.fx.oslepen = Math.max(u.fx.oslepen || 0, 1);
    // dobře mířená rána mu to překazí
    if ((u.plan?.t === 'zare' && p === 'hlava') || (u.plan?.t === 'buseni' && p === 'ruce')) {
      G.ui.float(u.head, u.plan.t === 'zare' ? 'Obraz zhasl!' : 'Hasák mu vypadl!', '#a8d060', true);
      this.ef.zrusPlan(u);
      u.plan = undefined;
    }
    if (jm === 'atamanka') this.used.add('atamanka');
    if (this.podriznout(u, jm)) {
      G.ui.float(u.head, 'Zezadu!', '#ffd86a', true);
      return this.naJistotu(u);
    }
    this.trefen(u, d, jm, Z);
    if (jm === 'chirurg' && cr) {
      const k = this.pridej0(9);
      if (k) G.ui.float(G.me.head, `+${k} zdraví`, '#a8d060', true);
    }
    if (cr && um('tezVyraz') && !d.ammo && !u.bez && !zvire(u)) {
      this.vyraz(u);
      // mířil a už nemá čím
      if (u.plan?.t === 'mir') {
        this.ef.zrusPlan(u);
        u.plan = undefined;
      }
    }
    const okno = !d.ammo && cr && this.oknoU(u);
    // kdo stojí vedle: rozmach, broky, kulka skrz
    const vedle: [Unit, number][] = [],
      // rozmach jde od hráče, broky a kulka od toho, koho trefily. Přes zeď nic z toho nedosáhne
      odMe = (f: Unit) => G.lvl.los([G.me.x, G.me.z], [f.x, f.z]),
      odNej = (f: Unit) => G.lvl.los([u.x, u.z], [f.x, f.z], strili(d));
    let skrz: { f: Unit; t: number } | null = null;
    for (const f of this.foes) {
      if (f === u || f.st === 'mrtvy') continue;
      const D = Math.hypot(f.x - u.x, f.z - u.z);
      if (d.ammo && um('strDva')) {
        const ax = u.x - G.me.x,
          az = u.z - G.me.z,
          l = Math.hypot(ax, az) || 1,
          bx = f.x - u.x,
          bz = f.z - u.z,
          t = (bx * ax + bz * az) / l;
        // kulka letí dál k tomu, kdo je za ním nejblíž, ne k tomu, kdo je dřív v seznamu
        if (t > 0.5 && t < 5 && Math.abs(bx * az - bz * ax) / l < 0.8 && (!skrz || t < skrz.t) && odNej(f)) skrz = { f, t };
      }
      if (jm === 'smrtka' && f.dist(G.me) <= 2 && odMe(f)) vedle.push([f, 0.8]);
      else if (jm === 'dlouhanoc' && D < 2.3 && odNej(f)) vedle.push([f, 0.5]);
      else if (!d.ammo && um('tezRozmach') && f.dist(G.me) <= 1 && D < 2.3 && odMe(f)) vedle.push([f, 0.5]);
      else if (Z.siroka && D < 1.6 && odNej(f)) vedle.push([f, Z.siroka]);
    }
    // kdo stojí v dráze a schytal by to i jako soused, dostane jen tu silnější ránu
    const za = skrz && vedle.find(v => v[0] === skrz!.f);
    if (za) za[1] = Math.max(za[1], 0.7);
    else if (skrz) vedle.push([skrz.f, 0.7]);
    await this.harm(u, k, cr, d);
    if (okno && u.st !== 'mrtvy' && this.foes.includes(u)) {
      G.ui.float(u.head, 'Z okna!', '#ffd86a', true);
      audio.sfx('glass');
      await this.naJistotu(u);
    }
    for (const [f, q] of vedle)
      if (f.st !== 'mrtvy' && this.foes.includes(f)) {
        this.rozbij(f, d);
        this.trefen(f, d, jm, Z);
        await this.harm(f, k * q, false, d);
      }
  }
  /** Co zbraň udělá každému, koho trefila: tomu, na koho se míří, i tomu vedle něj nebo za ním. */
  private trefen(u: Unit, d: Item, jm: string, Z: any) {
    if (u.st === 'mrtvy') return;
    this.ucinky(u, d, jm, Z);
    if (d.ammo) u.uhnul += (Z.tlak || 0) + (um('strKryci') ? 2 : 0);
  }
  /** Zbraň, její úpravy z dílny i jméno: každému zasaženému zvlášť a právě jednou, ať ji drží hráč, nebo parťák. */
  private ucinky(u: Unit, d: Item, jm: string, Z: Umi) {
    this.zbranTrefi(u, d, Z);
    this.upravyTrefi(u, d);
    this.jmTrefi(u, jm);
  }
  /** Co umí zbraň sama od sebe, ať ji drží hráč, nebo parťák: podrazí nohy, zraní, omráčí nebo zapálí. */
  private zbranTrefi(u: Unit, d: Item, Z: Umi) {
    if (Z.nohy && R() * 100 < Z.nohy) u.slow = 2;
    if (Z.fx && R() * 100 < Z.fx[1]) this.fx(u, Z.fx[0], Z.fx[0] === 'omracen' ? 1 : 3);
    if (d.id === 'raketnice') {
      this.fx(u, 'hori', 2);
      u.fx.oslepen = Math.max(u.fx.oslepen || 0, 1);
    }
  }
  /** Hřeby, proud a kyselá drážka: dělají totéž, ať zbraň drží hráč, nebo parťák. */
  private upravyTrefi(u: Unit, d: Item) {
    if (d.ef?.krvaci && R() * 100 < d.ef.krvaci && !u.foe!.stroj) this.fx(u, 'krvaci', 3);
    if (d.ef?.omracen && R() * 100 < d.ef.omracen) this.fx(u, 'omracen', 1);
    if (d.ef?.lept) (u as any).lept = Math.min(6, ((u as any).lept || 0) + 1);
  }
  /** … a co k tomu přidá pojmenovaná zbraň, ať ji drží hráč, nebo parťák. */
  private jmTrefi(u: Unit, jm: string) {
    if (jm === 'plamen') this.fx(u, 'hori', 3);
    if (jm === 'kotva') {
      // kdo je přibitý, ten do konce boje neodejde. Vzdát se může
      u.slow = 4;
      u.prib = true;
      u.uteka = false;
      this.G.ui.float(u.head, 'Přibitý!', '#ffd86a');
    }
    if (jm === 'domaci') {
      this.fx(u, 'omracen', 1);
      u.slow = 2;
    }
  }
  /** Rána, kterou nikdo nepřežije, ať má na sobě jakýkoliv plech. */
  private naJistotu(u: Unit) {
    return this.harm(u, u.max * 2 * (1 + this.holyPancir(u) * 0.06), true);
  }
  /** Stojí u okna aspoň v prvním patře? */
  private oknoU(u: Unit) {
    const F = this.G.floor;
    if (!F || F.f < 1) return false;
    const L = this.G.lvl;
    return [
      [0, 0, 'n'],
      [0, 1, 'n'],
      [0, 0, 'w'],
      [1, 0, 'w']
    ].some(([a, b, s]: any) => {
      const i = L.i(u.x + a, u.z + b);
      return (s === 'n' ? L.wn[i] : L.ww[i]) === 4;
    });
  }
  /** Rána: pohyb útočníka, záblesk, zvuk. */
  private async blow(a: Unit, b: Unit, d: any, hit: boolean, G: Game) {
    this.zive = true;
    if (d.rng > 2 && d.id !== 'kosa') {
      a.play('aim');
      await wait(240);
      a.play('shoot');
      const tich = d.id === 'kuse',
        tl = !tich && !!d.tich;
      audio.sfx(zvukZbrane(d));
      const L = {
        x: a.px + Math.sin(a.ry) * 0.9,
        y: a.y + 1.35,
        z: a.pz + Math.cos(a.ry) * 0.9,
        color: 0xffd08a,
        // ve dne je záblesk sotva vidět, potmě osvítí celou ulici
        int: tich ? 0 : tl ? 5 : G.floor ? 42 : 14 + 46 * G.night(),
        dist: 13,
        prio: 99
      };
      G.e.lamps.unshift(L);
      const sx = Math.sin(a.ry),
        sz = Math.cos(a.ry),
        Ca = castice(G);
      if (!tich) {
        G.e.shake = Math.max(G.e.shake, tl ? 0.08 : 0.25);
        Ca.dej('jiskra', L.x, L.y, L.z, { n: tl ? 2 : 9, roz: 0.05, rv: 1.6, v: [sx * 5, 0.4, sz * 5], d: 0.22, s: 1.3 });
        Ca.dej('dym', L.x, L.y, L.z, { n: 5, roz: 0.08, rv: 0.4, v: [sx * 1.3, 0.25, sz * 1.3], d: 1.5 });
      }
      const g = new THREE.BufferGeometry().setFromPoints([
          new THREE.Vector3(L.x, L.y, L.z),
          new THREE.Vector3(b.px + (hit ? 0 : R.f(-0.8, 0.8)), b.y + (hit ? 1.2 : R.f(0.6, 2)), b.pz + (hit ? 0 : R.f(-0.8, 0.8)))
        ]),
        // vedle: kulka zvedne prach nebo sníh kus za cílem
        vedle =
          !hit &&
          Ca.dej(G.floor ? 'prach' : podNohama() || 'prach', b.px + sx * 1.6, b.y + 0.1, b.pz + sz * 1.6, {
            n: 9,
            roz: 0.12,
            rv: 0.9,
            v: [sx * 0.8, 1.5, sz * 0.8],
            d: 0.8,
            s: 1.2
          }),
        ln = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: tich ? 0.4 : 0.9 }));
      G.e.scene.add(ln);
      await wait(70);
      G.e.lamps = G.e.lamps.filter(x => x !== L);
      zahod(ln);
      await wait(160);
      a.play('idle');
    } else {
      const p = a.anim('attack');
      await wait(230);
      if (hit) audio.sfx(zvire(a) ? 'bark' : 'hit');
      void p.then(() => {
        if (a.st !== 'mrtvy' && !a.path.length) a.play('idle');
      });
      await wait(60);
    }
  }
  /** Má na očích svářečské brýle? Hráč i parťák; záře pak nic neudělá a je vidět proč. */
  private bryle(u: Unit): boolean {
    if ((u === this.G.me ? S.eq : u.crew?.eq)?.oblicej?.i !== 'svarbryle') return false;
    this.G.ui.float(u.head, 'Brýle to vydržely', '#a8d060', true);
    return true;
  }
  /** Přidá soupeři (nebo komukoliv) účinek na pár kol. */
  fx(u: Unit, f: Fx, n: number) {
    if (u.foe?.stroj && f !== 'omracen') return;
    if ((f === 'oslepen' || f === 'spi') && u.a.look.face === 'gp5') {
      if (f === 'spi') return this.G.ui.float(u.head, 'má masku', '#b9b29c');
    }
    if (!u.fx[f]) this.G.ui.float(u.head, FX[f].cs, FX[f].col);
    u.fx[f] = Math.max(u.fx[f] || 0, n);
  }
  async harm(u: Unit, k: number, cr = false, d?: Item, kdo: Unit = this.G.me) {
    const G = this.G;
    if (u.st === 'mrtvy') return;
    const D = Math.max(1, Math.round((k * 100) / (100 + (d ? this.pancir(u, d, kdo) : this.holyPancir(u)) * 6)));
    u.hp -= D;
    u.hurt = 1;
    // ať to byla kulka, granát, nebo parťák: teď už o hráči vědí
    this.zaloha = false;
    delete u.fx.spi;
    u.mor -= (D / u.max) * 60 + (cr ? 12 : 0);
    audio.sfx('hit_flesh');
    G.ui.float(u.head, (cr ? '✸ ' : '') + D, cr ? '#ffb04a' : '#ff8a70', cr);
    this.blood(u);
    zasahni(G, u, cr);
    G.e.shake = Math.max(G.e.shake, cr ? 0.5 : 0.15);
    if (u.hp <= 0) return this.kill(u);
    u.play('hit');
    await wait(210);
  }
  private yield(u: Unit) {
    const G = this.G;
    this.foes = this.foes.filter(f => f !== u);
    u.side = 'npc';
    u.st = 'klid';
    u.fx = {};
    const cs = u.name || u.foe!.cs,
      strili = !!S.eq[S.hold] && !!it(S.eq[S.hold]!).ammo;
    u.npc =
      znamySeVzdal(u, 'v' + dayN() + u.id, u.id.length * 99 + G.c.seed) ||
      vzdal('v' + dayN() + u.id, u.id.length * 99 + G.c.seed + Math.floor(S.t), cs, jeJmeno(u.name) ? u.name : '', !!u.a.look.female);
    Object.assign(u.npc, { trader: false, line: strili ? 'Nestřílej! Dám ti všechno.' : 'Dost! Už dost! Dám ti všechno.', mood: 1, beaten: true });
    if (u.npc.c && !u.znamy) {
      u.npc.c.prani = undefined;
      u.npc.c.vz = 6;
      u.npc.c.pam = [['zil', Math.round(S.t)]];
    }
    // co odnesl hráči ze skladu nebo z kapsy, to vrátí hned. Kořist je jen to, co je jeho: tu mu jde nechat
    const zKapsy = u.lup,
      zeSkladu = lup(G, u);
    u.lup = undefined;
    if (zKapsy) add(S.inv, zKapsy);
    if (zeSkladu) add(S.store, zeSkladu);
    if (zKapsy || zeSkladu)
      G.ui.toast(
        'Vrátil ti: ' + [zKapsy, zeSkladu].flatMap(s => (s ? [it(s).cs.toLowerCase() + (s.n > 1 ? ' ×' + s.n : '')] : [])).join(', '),
        'hand',
        1
      );
    u.npc!.goods = korist(G, u);
    u.play('idle');
    G.ui.float(u.head, 'Vzdávám se!', '#ffe2b0', true);
    G.xp(Math.round(u.foe!.xp * 0.7));
    cvic('rec', 30, 'vzdal');
    // když se bije samo, léky zůstanou v batohu; jinak se bere jen to, co je po ruce a není zamčené
    const obvaz = this.sam ? undefined : kdeLeky(G).find(L => L.some(s => s.i === 'obvaz' && !jeZam(s)));
    if (obvaz && clovek(u) && um('lecNepritel') && (kamNovy() || volnoDoma()) && !dnes('prisaha') && spend([obvaz], 'obvaz', 1)) {
      // ošetřený nepřítel zůstane
      pouzij('prisaha');
      const q = kamNovy() ? (G as any).recruit(u.npc!) : null;
      if (q || domuLide(1)) {
        u.npc!.goods = [];
        G.ui.toast(q ? `${q.name} jde s tebou` : 'Jde bydlet k tobě domů', 'people', 2);
        setTimeout(() => u.st !== 'mrtvy' && this.over && zmizi(G, u), 2500);
      }
    } else if (clovek(u) && (um('velZajatci') || cesta('nacelnik'))) {
      // pracuje se tam, kde hráč bydlí: z cizího města jde zajatec k němu domů
      const doma = maDomov(G.c) ? G.c : S.cities[domov()];
      if (doma) {
        const plno = zajmi(doma);
        G.ui.toast(doma === G.c ? 'Zajatec si to odpracuje na dvoře' : `Zajatec si to jde odpracovat: ${misto(doma.id)?.cs}`, 'hammer', 1);
        if (plno) G.ui.toast(plno, 'people');
      }
    }
    // kdo se vzdal, ten tu příště nebude stát znovu: na lístku „Zažeň“ se to počítá, mezi padlé ne
    G.c.dead[u.id] = 1;
    zNajezdu(G, u);
    G.zahnan(u.foe!.id);
    if (G.floor) {
      G.tlupaPryc(u);
      this.dobyto(u, G.floor);
    }
    this.check();
  }
  drop(u: Unit): St[] {
    return korist(this.G, u);
  }
  /** Kapsář: po ráně sáhne do batohu a utíká. Na zamčené a vzácné věci si netroufne. */
  private okrade(u: Unit) {
    if (TRIK[u.foe!.id] !== 'kapsar' || u.lup || u.elite || this.used.has('kapsar') || !R.ch(0.3)) return;
    const L = S.inv.filter(s => !jeZam(s) && !s.jm && (s.q || 0) < 3 && it(s).val > 0 && it(s).q < 3);
    if (!L.length) return;
    const s = R.pick(L),
      n = Math.max(1, Math.min(s.n, Math.ceil(s.n * 0.4)));
    this.used.add('kapsar');
    u.lup = take(S.inv, s, n) || undefined;
    if (!u.lup) return;
    u.uteka = !u.prib;
    this.G.ui.float(u.head, 'A to je moje!', '#ffd86a', true);
    this.G.ui.toast(`Sebral ti ${it(u.lup).cs.toLowerCase()}${n > 1 ? ' ×' + n : ''} a utíká`, 'hand', -1);
    this.G.ui.hud();
  }
  private kill(u: Unit) {
    const G = this.G;
    u.st = 'mrtvy';
    u.path = [];
    u.fx = {};
    this.ef.zrusPlan(u);
    u.play('die');
    G.c.dead[u.id] = 1;
    zNajezdu(G, u);
    G.killed(u.foe!.id);
    znamyPadl(u);
    audio.sfx('death', { vol: 0.5 });
    const x = Math.round(u.foe!.xp * (1 + ((u.D ?? neb(G.c)) - 1) * 0.15) * (u.elite ? 2.2 : 1));
    setTimeout(() => G.ui.float(u.head, '+' + x + ' zk.', '#d8c56a'), 400);
    const L = this.drop(u);
    if (L.length) G.drop(u.x, u.z, L, u.name || u.foe!.cs, false);
    this.foes = this.foes.filter(f => f !== u);
    const sef = u.foe!.id.startsWith('sef_');
    for (const f of this.foes) f.mor -= sef ? 60 : u.elite || u.foe!.id === 'domovnik' ? 34 : 20;
    if (sef) sefPadl(G as any, u.foe!.id.slice(4));
    if (this.tgt === u) this.tgt = null;
    if (this.cil === u) this.cil = null;
    G.xp(x);
    if (this.my && this.bije === 'dedova') this.pridejAp(4, maxAp() + 4);
    if (um('tezZnovu') && this.my && !this.used.has('znovu' + this.round) && this.foes.length && this.pridejAp(4, maxAp()))
      this.used.add('znovu' + this.round);
    if (G.floor) {
      G.tlupaPryc(u);
      this.dobyto(u, G.floor);
    }
    this.check();
  }
  /** Přidá akce nejvýš do stropu. Kdo jich má víc (třeba po adrenalinu), o žádnou nepřijde. Vrátí, kolik jich opravdu přibylo. */
  private pridejAp(n: number, strop: number): number {
    const p = +(Math.max(this.ap, Math.min(strop, this.ap + n)) - this.ap).toFixed(1);
    if (p <= 0) return 0;
    this.ap = +(this.ap + p).toFixed(1);
    this.G.ui.float(this.G.me.head, `+${String(p).replace('.', ',')} akce`, '#ffd86a', true);
    return p;
  }
  /** Padl šéf vchodu, nebo je horní patro zvláštní budovy prázdné: vchod patří hráči. */
  private dobyto(u: Unit, F: NonNullable<Game['floor']>) {
    // věž nejde zabrat jako vchod, tu má na starosti moskva-vez, a metro nepatří k domu, kterým se do něj vešlo
    if (F.b.vez != null || vMetru(F)) return;
    const top = cilPatro(F.b, F.sec),
      nikdo = !this.G.units.some(q => q.side === 'zly' && q.st !== 'mrtvy' && q !== u);
    // správce nové budovy bývá i pod zemí; v chalupě stačí, že je prázdná
    if (u.foe!.id === 'domovnik' || /^(spr|sef)_/.test(u.foe!.id) || (!obytny(F.b) && F.f === top && nikdo && (!F.b.styl || jeDum(F.b))))
      (this as any).won = [F.b.id, F.sec];
  }
  private blood(u: Unit) {
    const G = this.G,
      m = new THREE.Mesh(
        new THREE.CircleGeometry(R.f(0.1, 0.26), 9).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: najemnik(u) ? 0x1b2a3a : 0x3a0d0a, transparent: true, opacity: 0.75, depthWrite: false })
      );
    m.position.set(u.px + R.f(-0.4, 0.4), u.y + 0.035, u.pz + R.f(-0.4, 0.4));
    m.scale.set(R.f(0.7, 1.6), 1, R.f(0.7, 1.4));
    (G.floor ? G.floor.root : G.view.root).add(m);
  }
  // ——— házení ———
  /** Co už v batohu není, tím se nedá mířit. */
  private srovnejHod() {
    if (this.hazi && !S.inv.includes(this.hazi)) this.hazi = null;
    return !!this.hazi;
  }
  /** Dohodí hráč to, co drží, na tohle místo? */
  dohodi(x: number, z: number) {
    const { me, lvl } = this.G;
    return !!this.hazi && Math.hypot(x - me.x, z - me.z) <= it(this.hazi).rng! + 1 && lvl.los([me.x, me.z], [x, z], true);
  }
  /** Jak daleko od místa dopadu hozená věc ještě zasáhne. */
  dosahHodu(d: Item, moje = true) {
    if (moje && d.hod === 'plyn' && um('chePlyn')) return 4.5;
    // kdo světlice umí, tomu osvítí celou místnost; za roh ani přes zeď nejde
    return moje && d.hod === 'zar' && um('cheSvetlo') ? 14 : DOSAH_HODU[d.hod!];
  }
  /** Zasáhne výbuch na (x, z) toho, kdo stojí opodál? Měří se rovnou čarou a přes zeď to nejde. */
  dopadneNa(x: number, z: number, u: { x: number; z: number }, r: number): boolean {
    return Math.hypot(u.x - x, u.z - z) <= r && this.G.lvl.los([x, z], [u.x, u.z], true);
  }
  private silaHodu(moje: boolean) {
    return 1 + (moje ? mod('chem') : 13) / 100;
  }
  /** Rána hozené věci tomu, na koho dopadne přímo. Co nezraňuje, vrátí null. */
  ranaHodu(u: Unit): [number, number] | null {
    const d = this.hazi && it(this.hazi),
      zakl = d && (d.hod === 'kyselina' ? KYSELINA : d.dmg);
    if (!d || !zakl) return null;
    // kyselina napřed rozežere pancíř a teprve pak zraní
    const arm = this.holyPancir(u, d.hod === 'kyselina' ? LEPTA : 0),
      k = (this.silaHodu(true) * 100) / (100 + arm * 6);
    return [Math.max(1, Math.round(zakl[0] * k)), Math.max(1, Math.round(zakl[1] * k))];
  }
  async hod(x: number, z: number) {
    if (!this.srovnejHod()) return this.G.ui.combat(true);
    const G = this.G,
      s = this.hazi!,
      d = it(s);
    if (!this.dohodi(x, z)) return G.ui.toast('Tam nedohodíš', 'x', -1);
    if (this.ap < d.ap!) return G.ui.toast('Málo akcí', 'bolt', -1);
    this.hazi = null;
    this.busy = true;
    this.tiles.count = 0;
    take(S.inv, s);
    this.ap = +(this.ap - d.ap!).toFixed(1);
    G.me.face(x, z);
    await G.me.anim('attack');
    cvic('che', 40, 'hod');
    await this.dopad(d, x, z, G.me);
    this.bil = G.me;
    this.busy = false;
    if (!this.over) this.after();
  }
  /** Co vlastní hozený plyn nebo světlice udělá hráči, když u toho stojí. Prázdné = nic: má masku, brýle, nebo je dost daleko. */
  odnesu(x: number, z: number): string {
    const d = this.hazi && it(this.hazi),
      me = this.G.me;
    if (!d || !this.dopadneNa(x, z, me, this.dosahHodu(d))) return '';
    if (d.hod === 'plyn') return S.eq.oblicej?.i === 'gp5' ? '' : 'příští tah −4 akce';
    // jen se ptá: hláška o brýlích patří až k opravdovému záblesku
    if (d.hod === 'zar') return S.eq.oblicej?.i === 'svarbryle' || um('cheSvetlo') ? '' : 'do konce tahu nevidíš';
    return d.hod === 'ohen' || d.hod === 'vybuch' ? 'raní i tebe' : '';
  }
  /**
   * Kdo ze zlých stojí v dosahu hozené věci, i když se do boje ještě nezapojil: výbuch se na to neptá.
   * Komu hráč nevadí, toho se hod netýká, ať ho náhled neslibuje a hráč si z něj neudělá nepřítele omylem.
   */
  private opodal(x: number, z: number, r: number): Unit[] {
    const G = this.G;
    return G.units.filter(
      u =>
        u.side === 'zly' &&
        !!u.foe &&
        u.st !== 'mrtvy' &&
        !this.foes.includes(u) &&
        (usnul(u) || podPlynem(u) || !G.klidny(u)) &&
        this.dopadneNa(x, z, u, r)
    );
  }
  /** Koho připravený hod na tomhle místě zasáhne: jména vlastních lidí, kterým ublíží, a počet soupeřů, o kterých hráč ví. */
  kohoHod(x: number, z: number): [string[], number] {
    const d = this.hazi && it(this.hazi);
    if (!d) return [[], 0];
    const r = this.dosahHodu(d),
      v = <T extends Unit>(L: T[]) => L.filter(u => u.st !== 'mrtvy' && this.dopadneNa(x, z, u, r));
    return [
      // vlastní lidi raní výbuch a oheň; kyselina se jim vyhne a kouř, plyn ani světlice je neraní
      d.hod === 'ohen' || d.hod === 'vybuch' ? v(this.mates).map(u => (u.name || u.crew?.name || 'parťák').split(' ')[0]) : [],
      v(this.foes).length + this.opodal(x, z, r).filter(u => u.vis).length
    ];
  }
  /** Dopad házené věci. Stejná pravidla pro hráče i soupeře, schopnosti se počítají jen tomu, kdo hází. */
  async dopad(d: Item, x: number, z: number, kdo: Unit) {
    const G = this.G,
      moje = kdo.side !== 'zly',
      blizko = (u: { x: number; z: number }, r: number) => Math.hypot(u.x - x, u.z - z) <= r,
      ch = this.silaHodu(moje),
      r = this.dosahHodu(d, moje),
      vsichni = (r: number) => {
        // koho to zasáhne, ten je od té chvíle v boji, i kdyby jich už bylo plno
        for (const u of this.opodal(x, z, r)) this.pridej(u);
        return [...this.foes, ...this.mates, G.me].filter(u => u.st !== 'mrtvy' && this.dopadneNa(x, z, u, r));
      };
    if (d.hod === 'ohen' || d.hod === 'vybuch') {
      if (d.hod === 'ohen') audio.sfx('glass');
      audio.sfx('explosion');
      G.e.shake = d.hod === 'ohen' ? 1 : 1.6;
      G.e.flash = 0.8;
      if (d.hod === 'ohen') this.ef.ohen(x, z, 3);
      else this.ef.vybuch(x, z);
      // kdo vyhrál, to se pozná, až výbuch zasáhne všechny a okolí se ozve
      this.dozniva = true;
      for (const u of vsichni(r)) {
        const k = R.f(d.dmg![0], d.dmg![1]) * ch * (blizko(u, 0.9) ? 1 : 0.65);
        if (u === G.me) this.meZasah(k * 0.6, null);
        else if (u.side === 'zly') {
          if (d.hod === 'ohen') this.fx(u, 'hori', 3);
          await this.harm(u, k);
        } else this.mateZasah(u, k * 0.6);
        u.mor -= 15;
      }
      G.calm(-(d.noise || 12) * 2, d.hod === 'ohen' ? 'Oheň' : 'Výbuch', 'fire');
      // slyší ji ten, kdo je blízko výbuchu, ne blízko toho, kdo hodil
      this.hluk(24, { x, z });
      this.dozniva = false;
      this.check();
    } else if (d.hod === 'kour') {
      this.ef.kour(x, z, r, 3);
      audio.sfx('steam', { vol: 0.5 });
      G.ui.toast('V kouři netrefí skoro nikdo', 'smoke', 1);
    } else if (d.hod === 'kyselina') {
      audio.sfx('glass');
      // míří se na protistranu: vlastní lidi nepoleptá ani hráč, ani soupeř
      for (const u of vsichni(r)) {
        if ((u.side === 'zly') !== moje) continue;
        const k = R.f(...KYSELINA) * ch;
        if (u === G.me) {
          for (const s of ['telo', 'vesta', 'hlava'] as const) {
            const w = S.eq[s];
            if (w) w.o = Math.min(100, (w.o || 0) + 6 * (it(w).ot ?? 1) * opotrV());
          }
          G.ui.float(u.head, 'Leptá ti výstroj', '#c8f07a', true);
          this.meZasah(k * 0.6, null);
        } else if (moje) {
          const pred = u.foe!.arm,
            zb = poKyseline(u);
          u.foe = { ...u.foe!, arm: zb };
          G.ui.float(u.head, !pred ? 'Leptá' : zb ? `Pancíř −${pred - zb}, zbývá ${zb}` : 'Pancíř pryč', '#c8f07a', true);
          await this.harm(u, k);
        } else this.mateZasah(u, k * 0.6);
      }
    } else if (d.hod === 'zar') {
      audio.sfx('svetlice');
      G.e.flash = 1;
      this.ef.zar(x, z);
      for (const u of vsichni(r)) {
        // cizí světlice oslepí na celý příští tah, vlastní na zbytek toho svého. Kdo ji hodil, ten se odvrátil
        if (u === G.me) {
          if (!this.bryle(u) && !(moje && um('cheSvetlo'))) this.fx(u, 'oslepen', moje ? 1 : 2);
        } else if (u.side === 'zly') u !== kdo && this.fx(u, 'oslepen', 2);
        else if (!moje && !this.bryle(u)) this.fx(u, 'oslepen', 1);
      }
    } else if (d.hod === 'plyn') {
      audio.sfx('steam');
      this.ef.kour(x, z, r - 0.2, 2, 0xb8c84a);
      for (const u of vsichni(r)) {
        if (u === G.me) {
          if (S.eq.oblicej?.i !== 'gp5') this.fx(u, 'omracen', 1);
        } else if (u.side === 'zly') this.fx(u, 'spi', KOL_SPI);
        else if (!moje && u.a.look.face !== 'gp5') this.fx(u, 'omracen', 1);
      }
    }
    // rána, oheň ani světlice se nepřeslechnou, i kdyby nikoho netrefily; kouř a plyn přijdou potichu
    if (d.hod !== 'kour' && d.hod !== 'plyn') this.zaloha = false;
    await wait(180);
  }
  /** Přidá hráči zdraví a řekne, o kolik ho opravdu přibylo. */
  private pridej0(k: number): number {
    const p = S.hp;
    S.hp = clamp(p + k, 0, maxHp());
    return Math.round(S.hp - p);
  }
  /** Kdo je zrovna na mušce: vybraný, a dokud nikdo vybraný není, ten nejblíž hráči. Stejně pro rámeček, řeč, povely i parťáky. */
  terc(): Unit | undefined {
    if (this.cil && this.foes.includes(this.cil) && this.cil.st !== 'mrtvy') return this.cil;
    const me = this.G.me;
    return this.foes.filter(f => f.st !== 'mrtvy').sort((a, b) => a.dist(me) - b.dist(me))[0];
  }
  // ——— dovednost povolání ———
  /** Koho opaří vařící voda a proč to teď nejde. Koho si hráč vybral sám, ten platí; jinak nejbližší na dosah. */
  naVodu(): { u?: Unit; ne: string } {
    const me = this.G.me,
      jde = (f: Unit) => (f.dist(me) > VODA ? 'moc daleko' : this.G.lvl.los([me.x, me.z], [f.x, f.z], true) ? '' : 'stojí za zdí'),
      L = this.foes.filter(f => f.st !== 'mrtvy').sort((a, b) => a.dist(me) - b.dist(me)),
      u = this.cil && L.includes(this.cil) ? this.cil : L.find(f => !jde(f)) || L[0];
    return { u, ne: u ? jde(u) : 'nikdo tu není' };
  }
  async skill() {
    const G = this.G,
      k = SKILL[S.cls] || SKILL.hornik;
    if (!this.my || this.busy || this.cd || this.ap < k.ap) return;
    // co měl v ruce na hození, zase schová
    this.hazi = null;
    const nej = [...this.foes].sort((a, b) => a.dist(G.me) - b.dist(G.me)),
      u = this.terc()!,
      F = async (f: () => Promise<any> | void) => {
        this.busy = true;
        this.ap = +(this.ap - k.ap).toFixed(1);
        try {
          await f();
        } finally {
          this.busy = false;
        }
      };
    // za zeď nedosáhne ani krumpáč, ani pánev; otevřenými dveřmi ano
    const vidi = (f: Unit) => G.lvl.los([G.me.x, G.me.z], [f.x, f.z]);
    if (S.cls === 'hornik') {
      const L = this.foes.filter(f => f.dist(G.me) <= 1 && vidi(f));
      if (!L.length) return G.ui.toast('Nikdo u tebe', 'swords', -1);
      await F(async () => {
        await G.me.anim('attack');
        audio.sfx('hit');
        // s puškou v ruce se rozmáchne pažbou
        const d0 = this.d(),
          // pažba nemá úpravy hlavně ani střeliva
          d = d0.ammo || !d0.dmg ? { ...d0, id: 'paz', ammo: undefined, ef: undefined, rng: 1, dmg: [6, 11] as [number, number] } : d0;
        // jeden rozmach je jedna rána: co umí zbraň, to dostanou všichni, na které dosáhne
        const jm = this.jmZbrane(d),
          cr = jm === 'atamanka' && !this.used.has('atamanka');
        this.bije = jm;
        this.dozniva = true;
        if (jm === 'atamanka') this.used.add('atamanka');
        for (const f of L) {
          if (f.st === 'mrtvy' || !this.foes.includes(f)) continue;
          this.rozbij(f, d);
          this.trefen(f, d, jm, UMI_ZBRAN[d.id] || {});
          await this.harm(f, R.f(d.dmg![0], d.dmg![1]) * this.sila(d) * (cr ? KRIT : 1), cr, d);
        }
        this.dozniva = false;
        this.bije = '';
        this.bil = G.me;
      });
    } else if (S.cls === 'doktorka') {
      const krev = S.uc.some(q => q.id === 'krvaci');
      if (!krev && S.hp > maxHp() - 1) return G.ui.toast('Nic ti není', 'plus', -1);
      await F(() => {
        const k = this.pridej0(maxHp() * 0.32);
        zrusUc('krvaci');
        audio.sfx('heal');
        G.ui.float(G.me.head, k ? '+' + k : 'Krvácení stojí', '#9fd67a', true);
        cvic('lec', 40, 'pomoc');
      });
    } else if (S.cls === 'zlodejka')
      await F(() => {
        this.sure = true;
        G.ui.toast('Příští rána sedne', 'eye', 1);
      });
    else if (S.cls === 'veteran')
      await F(() => {
        this.twice = true;
        G.ui.toast('Příště dvakrát', 'target', 1);
      });
    else if (S.cls === 'elektrikar')
      await F(() => {
        audio.sfx('explosion', { vol: 0.4 });
        G.e.flash = 0.7;
        for (const f of this.foes) f.uhnul += 2;
        if (nej[0]) this.fx(nej[0], 'omracen', 1);
      });
    else if (S.cls === 'ridic')
      await F(() => {
        this.ap += 4;
        audio.sfx('breath');
        G.ui.float(G.me.head, '+4 akce', '#ffd86a', true);
      });
    else if (S.cls === 'kuchar') {
      const { u, ne } = this.naVodu();
      if (!u || ne) return G.ui.toast(`${u?.name || u?.foe?.cs || 'Voda'}: ${ne}`, 'hori', -1);
      await F(async () => {
        G.me.face(u.x, u.z);
        await G.me.anim('attack');
        audio.sfx('steam');
        this.fx(u, 'omracen', 1);
        await this.harm(u, R.f(9, 16) * (1 + S.dov.var / 90));
        this.bil = G.me;
      });
    } else if (S.cls === 'mechanik')
      await F(() => {
        // drží do konce boje, ať trvá jak chce dlouho: uklidí ho až konec
        dejUc('improvizace', 1440);
        audio.sfx('build');
        G.ui.toast('Pancíř z ničeho', 'shield', 1);
      });
    else if (S.cls === 'ucitel') {
      if (!u || zvire(u)) return G.ui.toast('Tenhle neposlouchá', 'conv', -1);
      await F(() => {
        G.ui.float(G.me.head, R.pick(['Sedni!', 'Ticho ve třídě!', 'A dost!']), '#ffe2b0', true);
        this.fx(u, 'omracen', 1);
        u.mor -= 12;
      });
    } else
      await F(() => {
        audio.sfx('radio');
        for (const f of this.foes) {
          f.mor -= 26;
          G.ui.float(f.head, 'Au!', '#e0b0ff');
        }
      });
    // kdo na ně křičí nebo jim vyhodí pojistky, o tom už vědí
    if (['elektrikar', 'ucitel', 'hudebnik'].includes(S.cls)) this.zaloha = false;
    this.cd = k.cd;
    G.ui.hud();
    this.check();
    this.after();
  }
  // ——— co ještě jde udělat ———
  /** Tlačítka navíc podle schopností, soupeřů a místa. */
  umi(): Tlac[] {
    const G = this.G,
      o: Tlac[] = [],
      w = weapon(),
      gun = !!w && !!it(w).ammo,
      T = (id: string, cs: string, ic: string, ap: number, t: string, ok = true, n?: string) =>
        o.push({ id, cs, ic, ap, t, ok: ok && this.ap >= ap, n }),
      jednou = (id: string) => !this.used.has(id),
      cil = this.terc();
    if (gun && it(w!).mag)
      T(
        'prebit',
        'Přebít',
        'ammo',
        this.prebitAp(),
        this.zCizich(w) ? 'Zbyly jen náboje, které vezeš na zakázku. Budou ti chybět.' : 'Doplní zásobník z batohu.',
        this.maPrebit(),
        `${this.nabito(w!)}/${it(w!).mag}`
      );
    if (um('strJiste') && jednou('jiste'))
      T('jiste', 'Jistota', 'target', 0, 'Příští rána nemine a bude kritická.', !this.used.has('+jiste'), `${this.used.has('jiste1') ? 1 : 2}×`);
    if (um('strLampa') && gun && !this.dark && G.floor) {
      const nab = this.nabito(w!) >= 1,
        l = this.lampa();
      T(
        'lampa',
        'Zhasni',
        'bulb',
        3,
        !l
          ? 'Tady žádná lampa nesvítí.'
          : nab
            ? `${Math.max(1, Math.round(Math.hypot(l.x - G.me.px, l.z - G.me.pz)))} m odsud, zkrat zhasne celé patro. Ve tmě tě trefí mnohem hůř. ${w!.jm === 'septanda' ? 'Šipka se vrátí.' : 'Stojí náboj.'}${(it(w!).noise || 0) >= 12 ? ' Výstřel přivolá další.' : ''}`
            : 'Není čím střelit. Napřed přebij.',
        nab && !!l
      );
    }
    if (um('ticZmiz') && jednou('zmiz')) T('zmiz', 'Zmizet', 'flee', 4, 'Vytratíš se z boje.');
    if ((um('mecKulomet') || cesta('inzenyr')) && jednou('kulomet')) {
      const kam = !!this.volno(G.me.x, G.me.z, 1),
        nab = nabKul(),
        moje = mojeNaboje('naboje762'),
        cizi = has(S.inv, 'naboje762') - moje;
      T(
        'kulomet',
        'Kulomet',
        'turret',
        4,
        !kam
          ? 'Kolem tebe není volné místo, kam ho postavit.'
          : moje >= nab
            ? `Rozložíš kulomet. Chce ${nab} nábojů 7,62.`
            : `Chce ${nab} nábojů 7,62, máš ${moje}.${cizi > 0 ? ` Dalších ${cizi} vezeš zákazníkovi.` : ''}`,
        kam && moje >= nab
      );
    }
    if (um('mecDalka') && !G.floor && this.kulomety().length) {
      const k = this.dalka();
      T('dalka', 'Na dálku', 'antena', 2, k ? 'Nejbližší kulomet na dvoře vystřelí hned.' : 'Žádný nabitý kulomet teď na nikoho nedosáhne.', !!k);
    }
    if (um('cheSignal') && !dnes('signal')) {
      const n = this.volna(G.me.x, G.me.z, 3, 2).length;
      T(
        'signal',
        'Signál',
        'flare',
        3,
        n > 1
          ? 'Přivolá dva spojence. Jednou za den.'
          : n
            ? 'Místo je tu jen pro jednoho spojence. Jednou za den.'
            : 'Kolem tebe není volné místo, kam by přiběhli.',
        n > 0
      );
    }
    if (this.down.length && (um('lecVstan') || has(S.inv, 'adrenalin')))
      T(
        'vstan',
        'Vstávej!',
        'people',
        4,
        this.lezici(2) && !this.lezici(2, true) ? 'Nemá se kde postavit, kolem něj je plno.' : 'Zvedne nejbližšího parťáka, na kterého dosáhneš.',
        !!this.lezici(2, true)
      );
    if ((um('obcUplatek') || cesta('kupec')) && cil && clovek(cil) && cil.foe!.id !== 'sef_moskva') {
      const c = this.cenaUplatku(cil),
        kdo = cil.name || cil.foe!.cs;
      T(
        'uplatek',
        'Všimné',
        'coin',
        3,
        jePan(cil) ? `${kdo} půjde za ${c} ₽ do penze a vezme své lidi s sebou.` : `${kdo} za ${c} ₽ zmizí.`,
        S.rub >= c,
        c + ' ₽'
      );
    }
    const velitel = this.foes.find(veli);
    if (um('recDost') && jednou('dost') && this.foes.some(poslechne))
      T(
        'dost',
        'Dost!',
        'hand',
        4,
        `Lidi přestanou bojovat na ${this.sanceDost()} %.` + (velitel ? ` ${velitel.name || velitel.foe!.cs} zůstane.` : ''),
        true,
        this.sanceDost() + ' %'
      );
    if (S.a.vyr >= 6 && cil && clovek(cil) && !neustoupi(cil) && !this.used.has('slovo' + this.round))
      T('slovo', 'Promluvit', 'talk', 2, 'Soupeři ubude chuť bojovat. Jednou za kolo.');
    if (S.a.vyr >= 8 && jednou('primeri') && this.foes.some(clovek)) T('primeri', 'Příměří', 'conv', 3, 'Lidi jedno kolo neútočí.');
    const ran = this.ranenyMate(),
      pec = ran && osetreni(G, ran.crew!);
    if (ran && pec)
      T(
        'osetri',
        pec.cizi ? 'Ošetřit ze zásilky' : 'Ošetřit parťáka',
        'bandage',
        um('lecObvaz') ? 1 : 3,
        pec.s
          ? `${ran.name.split(' ')[0]} dostane ${pec.hp} životů. Ubude: ${it(pec.s).cs.toLowerCase()}${pec.cizi ? ', a zákazníkovi bude chybět' : ''}.`
          : 'Nemáš u sebe obvaz ani nic podobného.',
        !!pec.s
      );
    if (S.a.sil >= 8 && !!this.lezici(1)) T('odnes', 'Na záda', 'hand', 2, 'Odneseš parťáka z boje do bezpečí. Vyleží se za polovinu času.');
    const d = this.blizkeDvere();
    if (d && G.floor) T('dvere', d.open ? 'Zavřít' : 'Otevřít', 'door', 1, d.open ? 'Soupeře to stojí dvě akce.' : 'Otevře cestu.');
    const zam = this.zavrene();
    if (zam) T('zamek', `Vyrazit ${G.crowChance(zam)} %`, 'door', VYRAZIT, 'Jedna rána do zamčených dveří. Je ji slyšet po celém patře.');
    if (G.me.fx.hori) T('has', 'Uhasit se', 'hori', 2, 'Přestaneš hořet.');
    for (const f of this.foes) {
      if (!f.rad || (!f.zn && this.round < 2)) continue;
      if (f.rad === 'pozdrav') T('pozdrav', 'Pozdravit', 'talk', 2, RADY.pozdrav.t + this.zase('pozdrav'), !this.ceka('pozdrav'));
      if (f.rad === 'poradek')
        T(
          'smeti',
          'Odhodit smetí',
          'crate',
          2,
          this.smeti()
            ? `${RADY.poradek.t} Zahodíš: ${it(this.smeti()!).cs.toLowerCase()}.${this.zase('smeti')}`
            : 'Nemáš u sebe nic, co se smí zahodit.',
          !!this.smeti() && !this.ceka('smeti')
        );
      if (f.rad === 'papir' && !this.used.has('papir'))
        T(
          'papir',
          'Ukázat papír',
          'razitko',
          2,
          papirKUkazani()
            ? `Ukážeš: ${ITEMS[papirKUkazani()].cs}. ${doklad(papirKUkazani()) ? 'Zůstane ti.' : 'Už ti ho nevrátí.'} ${RADY.papir.t.split('. ').pop()}`
            : PAPIRY.some(i => has(S.inv, i))
              ? 'Máš jen zamčené papíry. Odemkneš v batohu.'
              : RADY.papir.t,
          !!papirKUkazani()
        );
      if (f.rad === 'zout') T('boty', S.boots ? 'Zout se' : 'Obout se', 'boot', 1, RADY.zout.t);
      if (f.rad === 'zhasni') {
        const sviti = S.torch && nabiti() > 0,
          // stejně jako mimo boj: čím svítit a z čeho
          proc = sviti
            ? ''
            : !maSvetlo()
              ? 'Nemáš u sebe čím svítit.'
              : nabiti() <= 0 && !volne(S.inv, svetloZ().i)
                ? svetloZ().i === 'kanystr'
                  ? 'Chybí benzín do lampy.'
                  : 'Chybí baterie.'
                : '';
        T('baterka', sviti ? 'Zhasnout' : 'Rozsvítit', 'torch', 0, proc || RADY.zhasni.t, !proc);
      }
    }
    return o;
  }
  /** V kterém kole se na domovní řád hrálo naposled. Každé kolo by na to nikdo neskočil. */
  private radKolo: Record<string, number> = {};
  /** Za kolik kol na to zase skočí. */
  private ceka(id: 'pozdrav' | 'smeti') {
    const k = this.radKolo[id];
    return k === undefined ? 0 : Math.max(0, k + { pozdrav: 3, smeti: 2 }[id] - this.round);
  }
  private zase(id: 'pozdrav' | 'smeti') {
    const n = this.ceka(id);
    return n
      ? ` Znovu za ${mn(n, 'kolo', 'kola', 'kol')}.`
      : id === 'pozdrav'
        ? ' Skočí na to jednou za tři kola.'
        : ' Skočí na to jednou za dvě kola.';
  }
  private smeti() {
    return S.inv.filter(s => !it(s).slot && !svoje(s) && !jeZam(s)).sort((a, b) => it(a).val - it(b).val)[0];
  }
  private kulomety(): Mach[] {
    return (this.G.yard?.y.m || []).filter(m => m.k === 'kulomet' && m.hp > 0 && (m.am || 0) >= 2);
  }
  /** Nejbližší kulomet, který má teď koho trefit. */
  private dalka(): Mach | undefined {
    const { x, z } = this.G.me,
      d = (m: Mach) => Math.hypot(m.x - x, m.z - z);
    return this.kulomety()
      .filter(m => (this.G as Dvur).aimAt(m, this.foes))
      .sort((a, b) => d(a) - d(b))[0];
  }
  cenaUplatku(u: Unit) {
    // pán kraje si řekne o totéž, co chce za penzi, když se s ním mluví
    if (jePan(u)) return cenaSefa(u.foe!.id.slice(4));
    return Math.max(
      8,
      Math.round(
        ((spolu('obcUplatek') ? 0.67 : 1) *
          (u.foe!.xp * (1.1 + (u.D ?? this.G.c.danger) * 0.15) * (u.elite ? 2.4 : 1) * (0.5 + (u.hp / u.max) * 0.5))) /
          (1 + mod('trade') / 30)
      )
    );
  }
  sanceDost() {
    const L = this.foes.filter(poslechne);
    return Math.round(clamp(26 + mod('talk') * 0.5 + (100 - L.reduce((a, u) => a + u.mor, 0) / Math.max(1, L.length)) * 0.6 - L.length * 5, 5, 95));
  }
  private blizkeDvere() {
    const { x, z } = this.G.me;
    return this.G.lvl.doors.find(
      d =>
        !d.brick && ((d.x === x && d.z === z) || (d.side === 'N' ? d.x === x && d.z - 1 === z : d.x - 1 === x && d.z === z)) && !(d.lock && !d.open)
    );
  }
  /** Zamčené dveře cizího bytu, u kterých hráč stojí. Když jsou dvoje, platí ty, za kterými někdo je. */
  private zavrene(): Door | undefined {
    const { me, floor: F, lvl } = this.G,
      { x, z } = me;
    if (!F || S.prolog) return;
    const u = (d: Door) => (d.x === x && d.z === z) || (d.side === 'N' ? d.x === x && d.z - 1 === z : d.x - 1 === x && d.z === z),
      L = lvl.doors.filter(d => d.kind === 'byt' && !d.brick && !d.open && d.lock > 0 && u(d));
    return L.find(d => this.foes.some(f => F.room(f.x, f.z)?.flat === d.flat)) || L[0];
  }
  async udelej(id: string) {
    const t = this.umi().find(x => x.id === id),
      G = this.G;
    if (!t || !this.my || this.busy || this.over) return;
    if (!t.ok) return G.ui.toast(this.ap < t.ap ? 'Málo akcí' : 'Teď to nejde', t.ic, -1);
    if (id === 'prebit') return this.prebij();
    const cil = this.terc()!,
      dalka = id === 'dalka' ? this.dalka() : undefined;
    this.ap = +(this.ap - t.ap).toFixed(1);
    this.used.add(id);
    audio.sfx('click');
    if (id === 'jiste') {
      this.used.add('+jiste');
      // jde to dvakrát za boj
      if (!this.used.has('jiste1')) (this.used.add('jiste1'), this.used.delete('jiste'));
    } else if (id === 'lampa') {
      const w = weapon()!,
        d = it(w),
        l = this.lampa()!;
      G.me.face(l.x, l.z);
      this.zhasni(l);
      this.vystrel(w, d, 1);
      audio.sfx(zvukZbrane(d));
      audio.sfx('glass');
      this.slyset(d, d.noise || 0);
    } else if (id === 'zmiz') {
      audio.sfx('breath');
      // chvíli tě nikdo nehledá; pak si zas dají pozor sami
      S.stats.kourdo = S.t + 12;
      for (const f of this.foes) f.angry = false;
      return this.end('Jsi pryč');
    } else if (id === 'kulomet') {
      spend([S.inv], 'naboje762', nabKul());
      this.spojenec('kulomet');
      audio.sfx('build');
    } else if (id === 'dalka') {
      this.busy = true;
      if (dalka) await (G as Dvur).vystrelZ(this, dalka);
      this.busy = false;
    } else if (id === 'signal') {
      pouzij('signal');
      G.e.flash = 0.6;
      const n = +this.spojenec('pomoc') + +this.spojenec('pomoc');
      G.ui.toast(n > 1 ? 'Přiběhli na světlici' : 'Na světlici přiběhl jeden', 'flare', 1);
    } else if (id === 'vstan') {
      const u = this.lezici(2, true)!;
      if (!um('lecVstan')) spend([S.inv], 'adrenalin', 1);
      this.zvedni(u);
      cvic('lec', 60, 'vstan');
    } else if (id === 'osetri') {
      const u = this.ranenyMate()!;
      G.me.face(u.x, u.z);
      G.ui.float(u.head, osetri(G, u.crew!), '#9fd67a', true);
    } else if (id === 'odnes') {
      const u = this.lezici(1)!;
      this.down = this.down.filter(q => q !== u);
      G.pustDruha(u);
      // koho hráč odnese, ten se vyleží dvakrát rychleji než ten, kdo zůstal do konce ležet
      u.crew!.zran = 0;
      G.ui.toast(ulehl(G, u.crew!, poRane() / 2), 'people', 1);
    } else if (id === 'uplatek') {
      kapsa(-this.cenaUplatku(cil));
      cvic('obc', 45, 'uplatek');
      G.ui.float(cil.head, 'Nic jsem neviděl.', '#ffe2b0', true);
      // s pánem kraje odejdou i jeho lidé, stejně jako když se dohodne předem
      if (jePan(cil)) for (const u of this.foes.filter(f => f !== cil && /:s\d+$/.test(f.id))) this.odejde(u, 0);
      this.odejde(cil, jePan(cil) ? 0 : 0.6);
    } else if (id === 'dost') {
      const ok = R() * 100 < this.sanceDost();
      G.ui.float(G.me.head, 'DOST!', '#ffe2b0', true);
      cvic('rec', 60, 'dost');
      if (!(await this.chvili(500))) return;
      if (ok) for (const u of this.foes.filter(poslechne)) this.odejde(u, 0.6);
      else G.ui.toast('Neposlouchají tě', 'hand', -1);
    } else if (id === 'slovo' && cil) {
      this.used.add('slovo' + this.round);
      G.me.face(cil.x, cil.z);
      G.ui.float(
        G.me.head,
        R.pick(['Tohle za to nestojí.', 'Doma na tebe čekají.', 'Kvůli komu tu jsi?', 'Dneska nikdo umřít nemusí.']),
        '#ffe2b0',
        true
      );
      cil.mor -= 14 + S.a.vyr * 1.5 + Math.max(0, mod('talk')) * 0.15;
      cvic('rec', 36, 'slovo');
      if (!(await this.chvili(500))) return;
      G.ui.float(cil.head, cil.mor < 40 ? R.pick(['…možná máš pravdu.', 'Já nevím…']) : R.pick(['Ticho!', 'Nech toho.']), '#ffd9a0', true);
    } else if (id === 'primeri') {
      this.klid = 1;
      G.ui.toast('Chvíli mluvíte', 'conv', 1);
      cvic('rec', 45, 'primeri');
    } else if (id === 'dvere') {
      const d = this.blizkeDvere();
      if (d && G.floor) {
        G.floor.setDoor(d, !d.open);
        G.c.doors[d.id] = d.open ? 1 : 2;
        audio.sfx('door');
        G.look2();
      }
    } else if (id === 'zamek') {
      const d = this.zavrene()!;
      this.marne = this.stejne = 0;
      this.busy = true;
      G.me.face(...((d.side === 'N' ? [d.x, d.z === G.me.z ? d.z - 1 : d.z] : [d.x === G.me.x ? d.x - 1 : d.x, d.z]) as P2));
      await G.me.anim('attack');
      this.busy = false;
      if (this.over || S.hp <= 0) return;
      G.vyrazVBoji(d);
      this.hluk(RANA.dvere, { x: d.x, z: d.z });
      this.join();
    } else if (id === 'has') delete G.me.fx.hori;
    else if (id === 'pozdrav') {
      this.radKolo.pozdrav = this.round;
      const b = this.foes.find(f => f.rad === 'pozdrav')!;
      G.ui.float(G.me.head, 'Dobrý den!', '#ffe2b0');
      setTimeout(() => G.ui.float(b.head, 'Dobrý den…', '#a9d2ff'), 500);
      b.uhnul += 5;
    } else if (id === 'smeti') {
      this.radKolo.smeti = this.round;
      const s = this.smeti();
      if (s) take(S.inv, s);
      this.srovnejHod();
      const b = this.foes.find(f => f.rad === 'poradek')!;
      G.ui.float(b.head, 'Kdo to uklidí?!', '#a9d2ff', true);
      b.uhnul += 6;
    } else if (id === 'papir') {
      const i = papirKUkazani();
      if (!i) return;
      if (!doklad(i)) spend([S.inv], i, 1);
      const b = this.foes.find(f => f.rad === 'papir')!;
      G.ui.float(b.head, 'Hm. Hmmm.', '#a9d2ff', true);
      this.fx(b, 'omracen', i === 'razitko' ? 3 : 2);
    } else if (id === 'boty') {
      S.boots = !S.boots;
      G.dress();
    } else if (id === 'baterka') rozsvit(!(S.torch && nabiti() > 0) && maSvetlo() && (nabiti() > 0 || dobijSvetlo()));
    this.check();
    if (!this.over) this.after();
  }
  /** Řeč v boji chvíli trvá a do té doby se nedá dělat nic dalšího. Vrátí, jestli je pořád s kým mluvit. */
  private async chvili(ms: number): Promise<boolean> {
    this.busy = true;
    await wait(ms);
    this.busy = false;
    return !this.over && S.hp > 0;
  }
  /** Lampa, na kterou je odsud vidět a která opravdu svítí: nejbližší. Do kamen ani do svíčky se nestřílí. */
  lampa(): Lamp | null {
    const { floor: F, me, lvl } = this.G;
    if (!F || this.dark) return null;
    let b: Lamp | null = null,
      bd = 1e9;
    for (const l of F.lamps) {
      if (!jeLampa(l, F.y)) continue;
      const d = Math.hypot(l.x - me.x - 0.5, l.z - me.z - 0.5);
      if (d < bd && lvl.los([me.x, me.z], [Math.floor(l.x), Math.floor(l.z)], true)) ((b = l), (bd = d));
    }
    return b;
  }
  /** Která to bude: nad lampou se ukáže značka. */
  ukazLampu() {
    const l = this.my && this.lampa();
    if (l) this.G.ui.float([l.x, l.y - 0.2, l.z], 'Tahle lampa', '#ffd86a');
  }
  /** Jedna lampa praskne a zkrat vezme celé patro. Oheň hoří dál. */
  private zhasni(l: Lamp) {
    const G = this.G;
    this.dark = true;
    G.ui.float([l.x, l.y, l.z], 'Prásk!', '#ffe2b0', true);
    if (G.floor) for (const q of G.floor.lamps) if (!zOhne(q, G.floor.y)) q.int = 0;
    G.ui.toast('Zkrat, patro je potmě. Trefí tě mnohem hůř', 'dark', 1);
  }
  /** Zbraň letí z ruky: nemá čím střílet, nemá čím mířit a je to na něm vidět. */
  vyraz(u: Unit) {
    u.bez = true;
    u.vypadlo = (u.a.look.hand as string) || null;
    u.a.setLook({ hand: null });
    audio.sfx('clank');
    this.G.ui.float(u.head, 'Bez zbraně!', '#ffd86a', true);
  }
  /** Jakou část své rány teď dá: komu vyrazili zbraň, ten mlátí rukama. */
  /** Koho má odstřelovač na mušce a za kolik ta rána bude, kritická stranou. null = nikoho si nevybral. */
  mirenaRana(u: Unit): { na: Unit; r: [number, number] } | null {
    if (u.plan?.t !== 'mir' || u.bez) return null;
    const [a, b] = u.foe!.dmg;
    return { na: u.plan.na || this.G.me, r: [Math.round(a * u.k * MIRENA), Math.round(b * u.k * MIRENA)] };
  }
  silaRany(u: Unit) {
    return u.bez ? 0.6 * (u.foe!.ai === 'strelec' ? 0.75 : 1) : 1;
  }
  /** Kolik akcí stojí věc z batohu. */
  cenaVeci(s: St): number {
    const d = it(s);
    return d.hod ? d.ap! : (d.cat === 'leky' || d.hp) && um('lecObvaz') ? 1 : 3;
  }
  /** Přivolaná pomoc do konce boje: skládací kulomet, nebo spojenci na světlici. */
  private spojenec(k: 'kulomet' | 'pomoc'): boolean {
    const G = this.G,
      p = this.volno(G.me.x, G.me.z, k === 'kulomet' ? 1 : 3);
    if (!p) return false;
    const q: Crew = {
        id: 'p' + Math.floor(R() * 1e9),
        name: k === 'kulomet' ? 'Kulomet' : R.pick(['Gríša', 'Venja', 'Koljan', 'Saša']),
        f: false,
        por: k === 'kulomet' ? 'maskovany' : 'vojak',
        job: 'hlida',
        lvl: 2 + Math.floor(S.lvl / 5),
        mood: 3,
        eq: { zbran: mk('samopal') }
      },
      u = G.druhSem(q, p, k === 'kulomet');
    u.docasny = true;
    this.mates.push(u);
    return true;
  }
  volno(x: number, z: number, r: number): P2 | null {
    return this.volna(x, z, r, 1)[0] || null;
  }
  /** Nejvýš `n` volných míst kolem, nejbližší první. */
  private volna(x: number, z: number, r: number, n: number): P2[] {
    const o: P2[] = [];
    for (let k = 1; k <= r + 2; k++)
      for (let a = -k; a <= k; a++)
        for (let b = -k; b <= k; b++)
          if (
            Math.max(Math.abs(a), Math.abs(b)) === k &&
            this.G.lvl.free(x + a, z + b) &&
            !this.stojiTu(x + a, z + b) &&
            this.G.lvl.los([x, z], [x + a, z + b])
          )
            if (o.push([x + a, z + b]) >= n) return o;
    return o;
  }
  /** Přes zeď na parťáka nikdo nedosáhne, i když je blízko. */
  private dosahnu(u: Unit, r: number) {
    return u.dist(this.G.me) <= r && this.G.lvl.los([this.G.me.x, this.G.me.z], [u.x, u.z]);
  }
  /** Kde se postaví, kdo leží: na svém, a když tam zrovna někdo stojí, hned vedle. */
  private kdeVstane(u: Unit): P2 | undefined {
    return this.stojiTu(u.x, u.z) ? this.volna(u.x, u.z, -1, 1)[0] : [u.x, u.z];
  }
  /** Nejbližší ležící parťák na dosah; `vstane` = jen ten, kdo se má kde postavit. */
  private lezici(r: number, vstane = false): Unit | undefined {
    return this.down.filter(u => this.dosahnu(u, r) && (!vstane || this.kdeVstane(u))).sort((a, b) => a.dist(this.G.me) - b.dist(this.G.me))[0];
  }
  /** Parťák na dosah, kterému je nejhůř. Škrábnutí se neléčí. */
  private ranenyMate(): Unit | undefined {
    return this.mates.filter(u => u.crew && !u.docasny && u.hp < u.max * 0.75 && this.dosahnu(u, 2)).sort((a, b) => a.hp / a.max - b.hp / b.max)[0];
  }
  zvedni(u: Unit) {
    const kde = this.kdeVstane(u);
    if (!kde) return;
    this.down = this.down.filter(q => q !== u);
    if (kde[0] !== u.x || kde[1] !== u.z) u.at(...kde);
    u.st = 'klid';
    u.hp = Math.round(u.max * 0.4);
    u.moving = false;
    u.play('idle');
    delete u.crew!.zran;
    this.mates.push(u);
    this.G.ui.float(u.head, 'Jsem v pořádku!', '#9fd67a', true);
    audio.sfx('heal');
  }
  /** Soupeř přejde na stranu hráče: stojí, kde stál, vypadá stejně a má svou zbraň i svoje zdraví. Jen do konce boje. */
  private prebehne(u: Unit) {
    const G = this.G,
      f = u.foe!,
      ruka = u.a.look.hand || '',
      zb = u.bez ? '' : ITEMS[ruka]?.dmg ? ruka : f.ai === 'strelec' ? 'pistole' : 'pacidlo';
    G.ui.float(u.head, 'Kolik dáváš? Beru!', '#ffe2b0', true);
    this.ef.zrusPlan(u);
    u.side = 'druh';
    this.odpis(u, 0);
    u.crew = {
      id: 'p' + Math.floor(R() * 1e9),
      name: u.name || f.cs,
      f: !!u.a.look.female,
      por: f.por,
      job: 'hlida',
      lvl: 2 + Math.floor(S.lvl / 5),
      mood: 3,
      eq: zb ? { zbran: mk(zb) } : {}
    };
    u.name ||= f.cs;
    u.foe = undefined;
    u.npc = undefined;
    u.rad = undefined;
    u.plan = undefined;
    u.uteka = u.angry = false;
    u.docasny = u.prebehlik = true;
    u.path = [];
    u.fx = {};
    u.st = 'klid';
    G.druzi.push(u);
    this.mates.push(u);
    this.check();
  }
  /** Soupeř odejde ze hry po svých: úplatek, útěk, dohoda. */
  odejde(u: Unit, xp = 0.5) {
    u.st = 'mrtvy';
    this.odpis(u, xp);
    this.G.zmizi(u);
    this.check();
  }
  /** Proti hráči už nestojí, ať odešel, nebo změnil stranu: patro, lístky i dluhy to vědí. */
  private odpis(u: Unit, xp: number) {
    const G = this.G;
    this.foes = this.foes.filter(f => f !== u);
    G.c.dead[u.id] = 1;
    if (u.smenka && dluznik.zrus(u.smenka)) G.ui.toast(`${u.name || 'Dlužník'} odešel i s dluhem`, 'coin', -1);
    u.dluh = 0;
    // pán, který odejde, už nevládne: jinak by kraj čekal na někoho, kdo se nikdy nevrátí
    if (jePan(u)) sefDohoda(G as any, u.foe!.id.slice(4));
    const l = lup(G, u);
    if (l) add(S.store, l);
    zNajezdu(G, u);
    // odešel sám, ale je pryč: na lístku „Zažeň“ se to počítá
    G.zahnan(u.foe!.id);
    G.xp(Math.round(u.foe!.xp * xp));
    if (G.floor) {
      G.tlupaPryc(u);
      this.dobyto(u, G.floor);
    }
  }
  item(s: St) {
    if (!this.my || this.busy) return;
    const d = it(s);
    if (d.hod) {
      this.hazi = this.hazi === s ? null : s;
      this.G.ui.combat(true);
      return;
    }
    const ap = this.cenaVeci(s);
    if (this.ap < ap) return this.G.ui.toast('Málo akcí', 'bolt', -1);
    this.ap -= ap;
    if (s.i === 'adrenalin') {
      take(S.inv, s);
      this.ap += ADRENALIN;
      // kolik jich přibylo doopravdy: podání samo něco stálo
      this.G.ui.float(this.G.me.head, `+${mn(ADRENALIN - ap, 'akce', 'akce', 'akcí')}`, '#ffd86a', true);
      audio.sfx('heal');
    } else if (!this.G.use(s)) {
      this.ap += ap;
      return;
    }
    this.after();
  }
  async done() {
    if (!this.my || this.busy || this.over) return;
    this.my = false;
    this.tiles.count = 0;
    this.hazi = null;
    this.G.ui.combat(true);
    await wait(220);
    try {
      const hr = (u: Unit) => (maRys(u.crew, 'hrdina') ? 1 : 0);
      for (const u of [...this.mates].sort((a, b) => hr(b) - hr(a))) {
        if (this.over) return;
        if (u.st !== 'mrtvy' && this.mates.includes(u)) await this.mateTurn(u);
      }
      if (this.over) return;
      await (this.G as any).support?.(this);
      if (this.over) return;
      await this.enemies();
    } catch (e) {
      // chyba nesmí boj zaseknout: tah se vrátí hráči
      console.error(e);
      this.foes = this.foes.filter(u => u.foe && u.st !== 'mrtvy');
      if (this.over) return;
      if (!this.foes.length) this.check();
      else this.mine();
    }
  }
  // ——— parťáci ———
  private async mateTurn(u: Unit) {
    const G = this.G,
      q = u.crew!,
      // potichu: kdo má hlučnou pušku, nechá ji na zádech, dokud se nezačne střílet
      ticho = rozkaz() === 'ticho' && !this.hlucno && !(u as any).kulomet && hlucna(q.eq?.zbran),
      s = ticho ? undefined : q.eq?.zbran,
      d = s ? it(s) : ITEMS[(u as any).kulomet ? 'samopal' : 'pacidlo'],
      jm = ticho ? '' : this.jmDruha(u),
      dal = strili(d),
      dosah = Math.min(DOHLED_DRUHA, dosahZ(d)),
      rz = rozkaz();
    let ap = akceDruha(q);
    // pálí ho to jako hráče, i když se nemůže hnout; v ohni nezůstane stát
    if (u.fx.hori) {
      this.mateZasah(u, 0, Math.round(u.max * 0.05) + 1);
      if ((u.st as string) === 'mrtvy') return;
    }
    if (u.fx.omracen) {
      this.ubyva(u);
      return;
    }
    const slepy = !!u.fx.oslepen;
    if (u.fx.hori) {
      // rozložený kulomet neuhne, ani když pod ním hoří
      const ven = !(u as any).kulomet && this.ef.vOhni(u.x, u.z) && this.zOhne(u);
      if (ven) {
        ap--;
        await this.krok(u, ven);
      }
    }
    this.ubyva(u);
    // kdo je mu blízký a leží, za toho se bije o to hůř pro ně
    const zuri = this.zuri.has(u),
      ved = vedle(u, this.mates);
    if (zuri) ap += 4;
    if (ved.n && !this.used.has('ved' + q.id)) {
      this.used.add('ved' + q.id);
      G.ui.float(u.head, vykrik(ved.n > 0 ? 'kryje' : 'spor'), ved.n > 0 ? '#ffd9a0' : '#d98a6a');
    }
    // přítel přítele obváže, jednou za boj
    const ran = this.mates.find(
      x => x !== u && x.crew && x.hp < x.max * 0.4 && x.dist(u) <= 2.3 && vztah(q, x.crew).v >= 45 && G.lvl.los([u.x, u.z], [x.x, x.z])
    );
    if (ran && !this.used.has('obv' + q.id)) {
      this.used.add('obv' + q.id);
      const k = 14 + q.lvl * 4;
      ran.hp = Math.min(ran.max, ran.hp + k);
      u.face(ran.x, ran.z);
      G.ui.float(u.head, vykrik('obvaze'), '#ffd9a0');
      G.ui.float(ran.head, '+' + k, '#9fd67a');
      audio.sfx('heal');
      await wait(620);
      ap -= 4;
    }
    // zbabělý parťák uteče domů, když jde do tuhého
    if (maRys(q, 'zbabely') && u.hp < u.max * 0.4 && !u.docasny) {
      G.ui.float(u.head, 'Na tohle nemám!', '#ffd9a0');
      this.mates = this.mates.filter(x => x !== u);
      q.ver = clamp((q.ver ?? 50) - 3, 0, 100);
      await wait(500);
      const dom = domu(G, q);
      if (!dom) G.pustDruha(u);
      G.ui.toast(`${q.name} utekl${q.f ? 'a' : ''}${dom ? ' domů' : ', po boji se vrátí'}`, 'flee', -1);
      return;
    }
    // lékař v partě nejdřív pomůže
    if (q.job === 'leci' && S.hp < maxHp() * 0.4 && this.dosahnu(u, 5.9) && !this.used.has('leci' + this.round)) {
      this.used.add('leci' + this.round);
      S.hp = clamp(S.hp + 10 + q.lvl * 4, 0, maxHp());
      G.ui.float(G.me.head, '+' + (10 + q.lvl * 4), '#9fd67a');
      audio.sfx('heal');
      return;
    }
    // kdo kryje, stoupne si napřed mezi hráče a soupeře; teprve pak střílí nebo se ohání
    if (rz === 'kryj' && !(u as any).kulomet) {
      const f = this.foes.filter(x => x.st !== 'mrtvy').sort((a, b) => a.dist(G.me) - b.dist(G.me))[0];
      let s: P2 | null = null;
      while (f && ap >= 1 && (s = this.kMne(u, f))) {
        ap -= s[0] !== u.x && s[1] !== u.z ? 1.4 : 1;
        await this.krok(u, s);
        G.look2();
      }
      if (f && !s && !this.predeMnou(u, f) && !this.used.has('odtud' + q.id)) {
        this.used.add('odtud' + q.id);
        G.ui.float(u.head, 'Kryju tě odtud!', '#ffd9a0');
      }
    }
    let g = 0;
    const tlacil = new Set<Unit>();
    while (ap > 0 && g++ < 9 && !this.over && this.foes.length) {
      const f = this.komu(u, dosah);
      if (!f) {
        // drží se u hráče a nikdo není na dosah: vrátí se k němu a počká
        const s = !(u as any).kulomet && u.dist(G.me) > 2 && this.kMne(u, null);
        if (!s || ap < 1) return;
        ap -= s[0] !== u.x && s[1] !== u.z ? 1.4 : 1;
        await this.krok(u, s);
        G.look2();
        continue;
      }
      const r = Math.hypot(f.x - u.x, f.z - u.z),
        see = G.lvl.los([u.x, u.z], [f.x, f.z], strili(d));
      if (see && r <= dosah) {
        if (ap < d.ap!) break;
        ap -= d.ap!;
        u.face(f.x, f.z);
        await wait(110);
        const h =
            trefaDruha(q, dal) +
            zUprav(s, 'hit') +
            (um('velCil') && f === this.terc() ? 15 : 0) +
            vedle(u, this.mates).n -
            // oslepený parťák trefuje stejně špatně jako oslepený hráč
            (slepy ? 40 : 0) -
            // a v kouři taky
            (dal && this.ef.vKouri(u.x, u.z, f.x, f.z) ? 40 : 0) -
            f.foe!.dodge -
            (dal ? (jm === 'oko' ? 0 : Math.max(0, r - 6) * 3) : -6),
          hit = R() * 100 < clamp(h, 8, 95);
        await this.blow(u, f, d, hit, G);
        this.slysetPartu(u, d);
        this.bil = u;
        if (hit) {
          const prvni = 'atamanka' + q.id,
            cr = (jm === 'atamanka' && !this.used.has(prvni)) || R.ch(KRIT_DRUHA + zUprav(s, 'crit') / 100),
            k =
              R.f(d.dmg![0], d.dmg![1]) *
              (0.75 + q.lvl * 0.07) *
              (1 + mod('veleni') / 100) *
              (zuri ? 1.3 : 1) *
              this.mrazi(jm) *
              (um('velCil') && f === this.terc() ? 1.25 : 1);
          if (jm === 'atamanka') this.used.add(prvni);
          if (this.podriznout(f, jm, u)) {
            G.ui.float(f.head, 'Zezadu!', '#ffd86a', true);
            await this.naJistotu(f);
          } else {
            // kdo stojí vedle, na toho dosáhne kosa kolem parťáka a dávka nebo broky kolem toho, koho trefil
            const Z: Umi = UMI_ZBRAN[d.id] || {},
              sousedi = this.foes.filter(
                x =>
                  x !== f &&
                  x.st !== 'mrtvy' &&
                  ((!!Z.siroka && Math.hypot(x.x - f.x, x.z - f.z) < 1.6 && G.lvl.los([f.x, f.z], [x.x, x.z], strili(d))) ||
                    (jm === 'smrtka' && x.dist(u) <= 2 && G.lvl.los([u.x, u.z], [x.x, x.z])) ||
                    (jm === 'dlouhanoc' && Math.hypot(x.x - f.x, x.z - f.z) < 2.3 && G.lvl.los([f.x, f.z], [x.x, x.z])))
              );
            // palba přitlačí jen jednou za jeho tah, jinak by se soupeř přes víc parťáků nikdy nedostal ke slovu
            if (Z.tlak && !tlacil.has(f)) {
              tlacil.add(f);
              f.uhnul += Z.tlak;
            }
            this.ucinky(f, d, jm, Z);
            if (jm === 'chirurg' && cr && u.hp < u.max) {
              u.hp = Math.min(u.max, u.hp + 9);
              G.ui.float(u.head, '+9', '#9fd67a');
            }
            // hvězdička znamená totéž co u hráče; kdo stojí vedle, ten dostane obyčejnou ránu
            await this.harm(f, k * (cr ? KRIT : 1), cr, d, u);
            for (const x of sousedi)
              if ((x.st as string) !== 'mrtvy' && this.foes.includes(x)) {
                this.ucinky(x, d, jm, Z);
                await this.harm(x, k * (jm === 'smrtka' ? 0.8 : jm === 'dlouhanoc' ? 0.5 : Z.siroka!), false, d, u);
              }
          }
          if (jm === 'dedova' && (f.st as string) === 'mrtvy') ap += 4;
        } else G.ui.float(f.head, 'vedle', '#b9b29c');
        cvic('vel', 26, 'parta');
      } else {
        if ((u as any).kulomet) return;
        // kryje hráče a nikdo se k němu ještě nedostal: stoupne si před něj a dál nejde
        const stit = rz === 'kryj' && f.dist(G.me) > 2.5;
        if (stit) {
          const s = this.kMne(u, f);
          if (!s || ap < 1) return;
          ap -= s[0] !== u.x && s[1] !== u.z ? 1.4 : 1;
          await this.krok(u, s);
          G.look2();
          continue;
        }
        const p = this.cestaK(u, f, true);
        if (p && !p.length && ap >= 1 && this.otevriMezi(u, f)) {
          ap -= 1;
          await wait(200);
          continue;
        }
        if (!p?.length && ap >= 1 && (await this.vystrida(u, f))) {
          ap -= 1.4;
          continue;
        }
        if (!p?.length || ap < 1) return;
        // nehoní nikoho do tmy: drží se nablízku a počká, až přijdou. Na střelce si dojde.
        const odMe = Math.hypot(p[0][0] - G.me.x, p[0][1] - G.me.z);
        if (rz === 'umne' && odMe > 3.2 && odMe > u.dist(G.me)) return;
        if (r > 3 && odMe > (rz === 'cil' || f.foe!.ai === 'strelec' || f.foe!.ai === 'odstrel' ? 14 : 8) && odMe > u.dist(G.me)) return;
        ap -= p[0][0] !== u.x && p[0][1] !== u.z ? 1.4 : 1;
        await this.krok(u, p[0]);
        G.look2();
      }
    }
  }
  /** Na koho parťák půjde. Rozhoduje rozkaz, který hráč nechal zapnutý. */
  private komu(u: Unit, dosah: number): Unit | undefined {
    const me = this.G.me,
      // kdo spí, toho nikdo nebudí: rána ho postaví na nohy. Na výslovný povel do něj půjde
      L = this.foes.filter(x => x.st !== 'mrtvy' && (!x.fx.spi || (rozkaz() === 'cil' && x === this.terc()))),
      kde = (o: Unit) => L.sort((a, b) => o.dist(a) - o.dist(b)),
      // na šikmo je to dál: měří se stejně jako při samotné ráně
      trefi = (f: Unit) => Math.hypot(f.x - u.x, f.z - u.z) <= dosah && this.G.lvl.los([u.x, u.z], [f.x, f.z], dosah > 2);
    // kulomet neposlouchá a nikam nejde: střílí po tom, na koho vidí. Kdo je na mušce, má přednost
    if ((u as any).kulomet) {
      const t = this.terc();
      return t && rozkaz() === 'cil' && trefi(t) ? t : kde(u).find(trefi);
    }
    switch (rozkaz()) {
      case 'cil':
        return this.terc() || kde(u)[0];
      case 'umne':
        return kde(u).find(trefi) || kde(me).find(f => f.dist(me) <= 3.2);
      case 'kryj':
        // kdo už stojí u hráče, má přednost; jinak ten, kdo stojí parťákovi v cestě
        return kde(me).find(f => f.dist(me) <= 2.5) || kde(u).find(trefi) || kde(me)[0];
      default:
        return kde(u)[0];
    }
  }
  /** Stojí parťák hned u hráče a na straně soupeře? Jen tak bere rány na sebe. */
  private predeMnou(u: Unit, f: Unit) {
    const me = this.G.me;
    return u.dist(me) < 1.6 && u.dist(f) <= f.dist(me);
  }
  /** Další krok k hráči. Se soupeřem si stoupne před hráče na jeho stranu; null = už tam stojí nebo to nejde. */
  private kMne(u: Unit, f: Unit | null): P2 | null {
    const { x, z } = this.G.me,
      L = this.G.lvl,
      o = { boj: true, shut: true, busy: this.busyFor(u), max: 1500 },
      T: [P2, number][] = [];
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const X = x + a,
          Z = z + b;
        if ((!a && !b) || !L.free(X, Z) || (this.occ(X, Z) && !(u.x === X && u.z === Z)) || !L.los([x, z], [X, Z])) continue;
        T.push([[X, Z], f ? Math.hypot(f.x - X, f.z - Z) : u.dist({ x: X, z: Z } as Unit)]);
      }
    for (const [c] of T.sort((a, b) => a[1] - b[1]).slice(0, 4)) {
      if (c[0] === u.x && c[1] === u.z) return null;
      const p = L.path([u.x, u.z], c, o);
      if (p?.length) return p[0];
    }
    return null;
  }
  /** Nejbližší políčko, kde nehoří. */
  private zOhne(u: Unit): P2 | undefined {
    const L = this.G.lvl,
      o: P2[] = [];
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++)
        if ((a || b) && L.step(u.x, u.z, a, b, true) && !this.busyFor(u)(u.x + a, u.z + b) && !this.ef.vOhni(u.x + a, u.z + b))
          o.push([u.x + a, u.z + b]);
    return o.sort((p, q) => Math.hypot(p[0] - this.G.me.x, p[1] - this.G.me.z) - Math.hypot(q[0] - this.G.me.x, q[1] - this.G.me.z))[0];
  }
  /** Parťák dostal ránu. `primo` = kolik ubyde bez ohledu na to, co má na sobě. */
  mateZasah(u: Unit, k: number, primo = 0, strop = 1e9) {
    const G = this.G,
      // chrání ho všechno, co má na sobě, ne jen vesta
      zbroj = Object.values(u.crew?.eq || {}).reduce((a, s) => a + (s ? pancirKusu(s) : 0), 0),
      D = primo || Math.min(strop, Math.max(1, Math.round(k * propusti(4 + (u.crew?.lvl || 1) * 2 + zbroj))));
    u.hp -= D;
    G.ui.float(u.head, '−' + D, '#ff9a70');
    audio.sfx('hit_flesh');
    if (u.hp > 0) {
      u.play('hit');
      return;
    }
    u.st = 'mrtvy';
    u.play('die');
    this.mates = this.mates.filter(q => q !== u);
    // kdo k domu nepatří, toho není kam odnést
    if (u.docasny || !u.crew) return;
    this.down.push(u);
    for (const x of this.mates)
      if (zuri(x, u)) {
        this.zuri.add(x);
        setTimeout(() => G.ui.float(x.head, vykrik('zuri'), '#ff8a5a', true), 420);
      }
    u.crew.zran = S.t + 2880;
    G.ui.toast(u.name + ' leží na zemi', 'people', -1);
  }
  // ——— nepřátelé ———
  private async krok(u: Unit, s: P2) {
    const G = this.G,
      e = G.lvl.doorAt(u.x, u.z, Math.sign(s[0] - u.x), Math.sign(s[1] - u.z));
    if (e && !e.open && G.floor) {
      this.otevri(e);
      audio.sfx('door', { vol: 0.5 });
    }
    const o = u.spd;
    u.spd = Math.max(o * 2.1, 4.6);
    // kdo ze tmy zrovna vychází, ten je vidět už od prvního kroku
    u.vis = G.sees(u) || G.sees({ x: s[0], z: s[1] });
    u.goto([s]);
    let q = 0;
    while (u.path.length && q++ < 90) await wait(u.vis ? 16 : 1);
    if (u.path.length) u.at(s[0], s[1]);
    u.spd = o;
  }
  /** Účinkům ubude jedno kolo. */
  private ubyva(u: Unit) {
    for (const k of Object.keys(u.fx) as Fx[]) if (--u.fx[k]! <= 0) delete u.fx[k];
  }
  /** Na koho půjde. Nejblíž, ale řád „do fronty“ a zranění to mění. */
  private koho(u: Unit): Unit {
    const G = this.G,
      L = [G.me, ...this.mates.filter(m => m.st !== 'mrtvy')];
    if (u.rad === 'fronta' && this.bil && L.includes(this.bil)) return this.bil;
    // kdo hráče kryje, stojí soupeři v ráně
    const kryje = rozkaz() === 'kryj',
      kus = (c: Unit) => u.dist(c) - (c === G.me ? 0.6 : kryje && c.dist(G.me) < 1.6 ? 2.6 : 0);
    return L.sort((a, b) => kus(a) - kus(b))[0];
  }
  /** Kdo už nebojuje a stojí ostatním v cestě (třeba se vzdal ve dveřích), ustoupí stranou. Jinak by se přes něj nikdo nedostal. */
  private async uhnou() {
    const G = this.G,
      L = G.lvl,
      boj = [G.me, ...this.mates, ...this.foes],
      // koho uspal plyn nebo je omráčený, ten se sám nehne ani neotevře dveře
      hneSe = (o: Unit) => !podPlynem(o) && !o.fx.spi && !o.fx.omracen,
      stoji = G.units.filter(o => o.st !== 'mrtvy' && !boj.includes(o) && hneSe(o));
    if (!stoji.length) return;
    const o = { boj: true, shut: true, max: 5000 };
    // cesta soupeře ke mně i moje k němu
    for (const [u, c] of this.foes.flatMap(u =>
      u.st === 'mrtvy'
        ? []
        : [
            [u, this.koho(u)],
            [G.me, u]
          ]
    ) as [Unit, Unit][]) {
      // kolem parťáka se protáhnu, kolem cizího ne
      const ja = u === G.me;
      if (L.path([u.x, u.z], [c.x, c.z], { ...o, busy: ja ? (x, z) => this.plno(x, z) : this.busyFor(u) })) continue;
      const q = L.path([u.x, u.z], [c.x, c.z], {
        ...o,
        busy: (x, z) => boj.some(b => b !== u && b.st !== 'mrtvy' && b.x === x && b.z === z && !(ja && this.partak(x, z)))
      });
      if (!q) continue;
      const cesta = new Set(q.map(p => p.join()));
      for (const n of stoji) {
        if (!cesta.has(n.x + ',' + n.z)) continue;
        let kam: P2[] | null = null;
        for (let a = -5; a <= 5; a++)
          for (let b = -5; b <= 5; b++) {
            const x = n.x + a,
              z = n.z + b;
            if ((!a && !b) || !L.free(x, z) || cesta.has(x + ',' + z) || this.occ(x, z)) continue;
            const p = L.path([n.x, n.z], [x, z], { shut: true, busy: this.busyFor(n), max: 400 });
            if (p?.length && (!kam || p.length < kam.length)) kam = p;
          }
        if (kam) for (const s of kam) await this.krok(n, s);
        else if (u !== G.me && hneSe(u)) {
          // není kam ustoupit: protáhnou se kolem sebe, ale jen když stojí těsně u sebe. Stojí ho to krok a zavřené dveře k tomu
          const [dx, dz] = [n.x - u.x, n.z - u.z];
          if (Math.max(Math.abs(dx), Math.abs(dz)) > 1 || !L.step(u.x, u.z, dx, dz, true)) continue;
          const e = L.doorAt(u.x, u.z, Math.sign(dx), Math.sign(dz)),
            odkud: P2 = [u.x, u.z];
          u.uhnul += e && !e.open ? 3 : 1;
          await Promise.all([this.krok(u, [n.x, n.z]), this.pustMe(n, odkud)]);
          n.play('idle');
          if (this.over) return;
          break;
        }
        n.play('idle');
      }
    }
  }
  async enemies() {
    this.busy = true;
    const G = this.G,
      me = G.me;
    this.ef.kolo();
    await this.uhnou();
    for (const u of [me, ...this.mates]) if (this.ef.vOhni(u.x, u.z)) u.fx.hori = 2;
    for (const u of [...this.foes].sort((a, b) => a.dist(me) - b.dist(me))) {
      if (this.over || S.hp <= 0) break;
      if (u.st === 'mrtvy' || !this.foes.includes(u)) continue;
      // jakmile se někdo z nich probere a jedná, o hráči už vědí
      if (!u.fx.omracen && !u.fx.spi) this.zaloha = false;
      await this.foeTurn(u);
    }
    this.tgt = null;
    if (this.over || S.hp <= 0) return;
    if (this.klid) this.klid--;
    G.pass(1);
    if (S.hp <= 0 || this.over) return;
    // kdo po hráči střílí nebo na něj míří, toho nesetřásl, i když je daleko
    const uNas = (u: Unit) => [me, ...this.mates].some(c => (u.plan?.t === 'mir' || u.dist(c) < 12) && G.lvl.los([u.x, u.z], [c.x, c.z], true));
    this.far = this.zive || this.foes.some(uNas) ? 0 : this.far + 1;
    this.zive = false;
    if (this.far >= 2) return this.end('Setřásl jsi je');
    if (this.marnost()) return this.end(this.foes.some(u => this.zamcene(u)) ? 'Ven nevylezou' : 'Nemůžou k tobě');
    this.mine();
  }
  /** Zlomí se? Člověk prosí nebo utíká, zvíře uteče, nájemník se vrátí k televizi. */
  private zlomi(u: Unit) {
    if (neustoupi(u) || u.uteka) return false;
    if (u.hp > u.max * 0.34 && u.mor > 30) return false;
    if (!R.ch(clamp((46 - u.mor) / 100 + (u.hp < u.max * 0.34 ? 0.3 : 0), 0, 0.8))) return false;
    if (clovek(u) && R.ch(0.6)) {
      this.yield(u);
      return true;
    }
    if (u.prib) return false;
    u.uteka = true;
    this.G.ui.float(u.head, zvire(u) ? 'Utíká' : najemnik(u) ? 'Jdu domů…' : 'Pryč odsud!', '#e0b0ff', true);
    return false;
  }
  private async foeTurn(u: Unit) {
    const G = this.G,
      f = u.foe!;
    this.tgt = u;
    if (this.ef.vOhni(u.x, u.z)) this.fx(u, 'hori', 2);
    for (const [k, p] of [
      ['krvaci', 0.06],
      ['hori', 0.09]
    ] as const)
      if (u.fx[k]) {
        await this.harm(u, Math.max(3, u.max * p) * (k === 'hori' ? 1.3 : 1.15));
        if (u.st === 'mrtvy' || this.over) return;
      }
    const stoji = u.fx.omracen || u.fx.spi,
      zprava = u.rad === 'zpravy' && this.round % 3 === 0;
    let ap =
      f.ap +
      Math.max(0, u.elite - 1) -
      (u.slow ? 3 : 0) -
      (u.fx.mrzne ? 2 : 0) -
      (u.fx.hori && !zvire(u) ? 3 : 0) -
      u.uhnul +
      (u.rad === 'zout' && S.boots ? 1 : 0) -
      (this.oslnen(u) ? 3 : 0);
    u.uhnul = 0;
    u.slow = Math.max(0, u.slow - 1);
    const slepy = !!u.fx.oslepen;
    u.kouka = false;
    this.ubyva(u);
    if (zprava) {
      G.ui.float(u.head, RADY.zpravy.cs, '#a9d2ff', true);
      u.zn = true;
      // do příštího svého tahu je bezbranný, ten už ale odehraje
      u.kouka = true;
      await wait(300);
      return;
    }
    if (stoji) {
      await wait(160);
      return;
    }
    // silný soupeř hned na začátku zakřičí svůj řád
    if (u.rad && !(u as any).krik) {
      (u as any).krik = true;
      u.zn = true;
      G.ui.float(u.head, RADY[u.rad].cs, '#ff8a6a', true);
      G.ui.toast(RADY[u.rad].cs + ' ' + RADY[u.rad].t, RADY[u.rad].ic);
      await wait(450);
    }
    if (this.zlomi(u)) return;
    if (u.uteka) return this.prchni(u, ap);
    if (this.klid && clovek(u)) return;
    if (TRIK[f.id] === 'namesic' && !u.vzhuru) {
      if (u.hp < u.max) {
        u.vzhuru = true;
        G.ui.float(u.head, 'Probuzený!', '#ff8a6a', true);
        audio.sfx('klepani');
        ap += 3;
        await wait(260);
      } else if (this.koho(u).dist(u) > 1.5) {
        // ostatní jsou pryč a tenhle o ničem neví
        if (this.round > 1 && this.foes.every(q => TRIK[q.foe!.id] === 'namesic' && !q.vzhuru && q.hp >= q.max))
          return this.end('Spí dál. Nech ho být');
        G.ui.float(u.head, R.pick(['Zzz…', 'Ještě pět minut…', 'Mami?']), '#a9d2ff');
        const V = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => [u.x + x, u.z + z] as P2).filter(q => G.lvl.free(...q) && !this.busyFor(u)(...q) && G.lvl.path([u.x, u.z], q, { max: 40 })?.length === 1); // prettier-ignore
        if (V.length && R.ch(0.6)) await this.krok(u, R.pick(V));
        return;
      } else G.ui.float(u.head, 'Zzz…', '#a9d2ff');
    }
    if (u.plan) {
      const p = u.plan;
      this.ef.zrusPlan(u);
      u.plan = undefined;
      if (p.t === 'hod' && !G.lvl.los([u.x, u.z], [p.x, p.z], true)) {
        // mezitím se zavřely dveře: přes ně nehodí
        G.ui.float(u.head, 'Nemá kudy hodit', '#b9b29c');
      } else if (p.t === 'hod') {
        ap -= 4;
        u.face(p.x, p.z);
        await u.anim('attack');
        await this.dopad(ITEMS[f.hod || 'molotov'], p.x, p.z, u);
        u.play('idle');
        if (this.over || S.hp <= 0) return;
      } else if (p.t === 'zare') {
        ap -= 4;
        await this.zazari(u);
      } else if (p.t === 'buseni') {
        ap -= 4;
        await this.svola(u);
        if (this.over) return;
      } else if (p.t === 'skok') {
        ap -= 5;
        if (!(await this.skoc(u, p, slepy)) || this.over || S.hp <= 0) return;
      } else if (!u.bez) {
        // střílí jen po tom, koho má na mušce: kdo mu zmizel z dohledu, toho ztratil, a nikdo jiný ránu nečeká
        const c = p.na || G.me,
          jeTu = c === G.me || (this.mates.includes(c) && c.st !== 'mrtvy');
        if (jeTu && G.lvl.los([u.x, u.z], [c.x, c.z], true)) {
          ap -= 5;
          // oslepený míří naslepo, i když si ranou připravoval
          await this.strel(u, c, slepy ? 26 - 45 : 26, MIRENA);
          if (S.hp <= 0) return;
        } else G.ui.float(u.head, c === G.me ? 'Ztratil tě' : 'Ztratil cíl', '#b9b29c');
      }
    }
    let g = 0;
    // koho odveta zabila uprostřed tahu, ten už se nerozmáchne
    while (ap > 0 && g++ < 9 && S.hp > 0 && !this.over && (u.st as string) !== 'mrtvy') {
      const c = this.koho(u),
        d = Math.hypot(u.x - c.x, u.z - c.z),
        see = G.lvl.los([u.x, u.z], [c.x, c.z], true),
        gun = (f.ai === 'strelec' || f.ai === 'odstrel') && !u.bez,
        // mezi pruty projde kulka, ruka s nožem ne
        near = d < 1.5 && see && !G.lvl.zaMrizi([u.x, u.z], [c.x, c.z]);
      if (f.ai === 'velitel' && !this.used.has('v' + u.id + this.round) && this.foes.length > 1) {
        this.used.add('v' + u.id + this.round);
        for (const q of this.foes) if (q !== u) q.mor = Math.min(100, q.mor + 18);
        G.ui.float(u.head, R.pick(['Za mnou!', 'Držte se!', 'Kupředu!']), '#ffd86a', true);
        ap -= 2;
      }
      if (f.ai === 'odstrel' && gun && see && d > 3 && !u.plan && ap >= 4) {
        u.plan = { t: 'mir', x: c.x, z: c.z, na: c };
        this.ef.plan(u);
        G.ui.float(u.head, c === G.me ? 'Míří na tebe' : 'Míří na: ' + c.name.split(' ')[0], '#ff6a4a', true);
        return;
      }
      if (TRIK[f.id] === 'buseni' && !u.plan && !this.used.has('t' + u.id) && ap >= 3) {
        this.used.add('t' + u.id);
        u.plan = { t: 'buseni', x: u.x, z: u.z };
        this.ef.plan(u);
        G.ui.float(u.head, 'Buší do topení', '#ff6a4a', true);
        audio.sfx('klepani');
        return;
      }
      if (TRIK[f.id] === 'zare' && see && d > 1.5 && d < 7 && !u.plan && !this.used.has('z' + u.id + (this.round >> 1)) && R.ch(0.65) && ap >= 3) {
        this.used.add('z' + u.id + (this.round >> 1));
        u.plan = { t: 'zare', x: u.x, z: u.z };
        u.face(c.x, c.z);
        this.ef.plan(u);
        G.ui.float(u.head, 'Tvář mu sílí', '#ff6a4a', true);
        audio.sfx('static', { vol: 0.5 });
        return;
      }
      if (f.hod && see && d > 2.4 && d < 9 && !u.plan && !this.used.has('h' + u.id) && R.ch(0.45) && ap >= 3) {
        this.used.add('h' + u.id);
        u.plan = { t: 'hod', x: c.x, z: c.z };
        this.ef.plan(u);
        G.ui.float(u.head, 'Chystá se házet', '#ff6a4a', true);
        ap -= 3;
        continue;
      }
      if (
        TRIK[f.id] === 'skok' &&
        see &&
        d > 2.2 &&
        d < 6.5 &&
        !u.plan &&
        ap >= 3 &&
        !u.fx.mrzne &&
        !this.used.has('s' + u.id + (this.round >> 1)) &&
        R.ch(0.5)
      ) {
        this.used.add('s' + u.id + (this.round >> 1));
        u.plan = { t: 'skok', x: c.x, z: c.z };
        u.face(c.x, c.z);
        this.ef.plan(u);
        G.ui.float(u.head, 'Krčí se ke skoku', '#ff6a4a', true);
        return;
      }
      if (TRIK[f.id] === 'bok' && gun && see && d > 2.4 && this.kryt(c.x, c.z, u.x, u.z) && !this.used.has('b' + u.id + this.round)) {
        this.used.add('b' + u.id + this.round);
        const k = this.zBoku(u, c);
        if (k && ap >= k.length * f.step * 1.2 + 4) {
          G.ui.float(u.head, 'Obchází', '#ff9a6a');
          for (const s of k) {
            await this.krok(u, s);
            if ((u.st as string) === 'mrtvy' || this.over) return;
            ap -= f.step * 1.2;
          }
          continue;
        }
      }
      if (f.ai === 'strelec' && gun && see && d > 3 && !this.kryt(u.x, u.z, c.x, c.z) && !this.used.has('k' + u.id + this.round)) {
        this.used.add('k' + u.id + this.round);
        const k = this.keKrytu(u, c);
        if (k && ap >= k.length * 1.2 + 4) {
          for (const s of k) {
            await this.krok(u, s);
            if ((u.st as string) === 'mrtvy' || this.over) return;
            ap -= 1.2;
          }
          continue;
        }
      }
      // z dálky nebo potmě by střílel jen do zdi: radši se přiblíží, když je kudy
      const slepe = gun && see && !near && d > 4 && this.sanceNa(u, c, slepy ? -45 : 0, true) < 16 && !!this.cestaK(u, c, true)?.length;
      if ((gun && see && d < f.see && !slepe) || near) {
        if (ap < 4) break;
        ap -= 4;
        // prázdný zásobník: přebití stojí tolik co výstřel, a teprve pak se střílí dál
        if (gun && !near && TRIK[f.id] === 'nabiji' && u.ran === 0) {
          u.ran = undefined;
          G.ui.float(u.head, 'Přebíjí', '#ffd86a', true);
          audio.sfx('reload', { vol: 0.5 });
          await wait(320);
          continue;
        }
        const pack = f.ai === 'smecka' ? this.foes.filter(q => q !== u && q.st !== 'mrtvy' && q.dist(c) <= 1).length * 6 : 0;
        if (gun && !near) await this.strel(u, c, slepy ? -45 : 0, 1);
        else await this.udri(u, c, pack - (slepy ? 30 : 0));
        if (S.hp <= 0 || this.over || (u.st as string) === 'mrtvy') return;
        await wait(170);
      } else {
        const p = this.cestaK(u, c, f.ai !== 'smecka');
        if (!p || !p.length) {
          if (p && ap >= 2 && this.otevriMezi(u, c)) {
            ap -= 2;
            await wait(260);
            continue;
          }
          // nedostane se k nikomu a střílí se po něm: nebude čekat, až na něj dojde
          if (!p && u.hp < u.max * 0.75 && !f.boss && !u.prib) u.uteka = true;
          break;
        }
        const s = p[0],
          e = G.lvl.doorAt(u.x, u.z, Math.sign(s[0] - u.x), Math.sign(s[1] - u.z)),
          k = f.step * (s[0] !== u.x && s[1] !== u.z ? 1.4 : 1) + (e && !e.open ? 2 : 0);
        if (ap < k * 0.7) break;
        ap -= k;
        await this.krok(u, s);
        // mohl šlápnout na past
        if ((u.st as string) === 'mrtvy' || this.over) return;
        if (this.ef.vOhni(u.x, u.z) && !u.fx.hori) this.fx(u, 'hori', 2);
      }
    }
  }
  /** Obrazovka místo tváře se rozzáří: kdo na ni vidí, chvíli skoro nic netrefí. */
  private async zazari(u: Unit) {
    const G = this.G;
    await u.anim('attack');
    audio.sfx('static');
    G.e.flash = 0.9;
    const vidi = (c: Unit) => c.st !== 'mrtvy' && Math.hypot(u.x - c.x, u.z - c.z) <= ZARE && G.lvl.los([u.x, u.z], [c.x, c.z], true);
    if (vidi(G.me)) {
      if (!this.bryle(G.me)) this.fx(G.me, 'oslepen', 2);
    } else G.ui.float(G.me.head, 'Nevidíš na něj', '#a8d060', true);
    for (const m of this.mates) if (vidi(m) && !this.bryle(m)) this.fx(m, 'oslepen', 1);
    u.play('idle');
    await wait(260);
  }
  /** Rány do trubek slyší celý vchod: přijdou sousedi z patra, a když žádní nejsou, jeden ze schodů. */
  private async svola(u: Unit) {
    const G = this.G,
      F = G.floor;
    for (let i = 0; i < 3; i++) {
      audio.sfx('clank');
      G.e.shake = 0.3;
      await wait(150);
    }
    const L = G.units
      .filter(
        q =>
          q.side === 'zly' &&
          q.st !== 'mrtvy' &&
          !q.pritel &&
          najemnik(q) &&
          !podPlynem(q) &&
          !this.foes.includes(q) &&
          q.foe!.id !== 'domovnik' &&
          q.dist(u) < 20
      )
      .filter(q => G.lvl.path([q.x, q.z], [u.x, u.z], { boj: true, shut: true, max: 5000 }))
      .sort((a, b) => a.dist(u) - b.dist(u))
      .slice(0, 2);
    if (!L.length && F && (F.up || F.down)) {
      const at = (F.down || F.up)!.at,
        p = [0, 1, 2, 3]
          .flatMap(r => [...Array((2 * r + 1) ** 2).keys()].map(i => [at[0] + (i % (2 * r + 1)) - r, at[1] + Math.floor(i / (2 * r + 1)) - r] as P2))
          .find(([x, z]) => G.lvl.in(x, z) && G.lvl.free(x, z) && ![G.me, ...G.units].some(q => q.st !== 'mrtvy' && q.x === x && q.z === z));
      if (p) L.push(G.foe('najemnik', 'dum:' + u.id, p, G.units, F.y, 'zly', 2));
    }
    if (!L.length) return G.ui.float(u.head, 'Nikdo nejde…', '#b9b29c');
    for (const q of L) {
      q.vzhuru = true;
      this.pridej(q);
      G.ui.float(q.head, R.pick(['Co je to za rámus?!', 'Už jdu!', 'Kdo to tam řádí?']), '#ff8a6a', true);
    }
    G.ui.toast(L.length > 1 ? 'Přišli sousedi' : 'Přišel soused', 'people', -1);
    G.look2();
    G.ui.combat(true);
    await wait(320);
  }
  /** Cesta na dosah ruky. Když je kolem cíle plno, aspoň co nejblíž. */
  private cestaK(u: Unit, c: Unit, shut: boolean): P2[] | null {
    const L = this.G.lvl,
      plno = this.busyFor(u),
      p = L.path([u.x, u.z], [c.x, c.z], { boj: true, shut, busy: plno, max: 5000 });
    if (p) return p;
    const q =
      L.path([u.x, u.z], [c.x, c.z], { boj: true, shut, max: 5000 }) ||
      (shut ? L.path([u.x, u.z], [c.x, c.z], { boj: 'dvere', shut, busy: plno, max: 5000 }) : null);
    return q && q.length && !plno(q[0][0], q[0][1]) ? q : q && [];
  }
  /** Kolik kol po sobě si nikdo nic neudělal a nikdo na nikoho nedosáhne. */
  private marne = 0;
  /** Kolik kol po sobě se nikomu nezměnilo zdraví, ať už na sebe dosáhnou, nebo ne. */
  private stejne = 0;
  private stav0 = '';
  private marnost() {
    const G = this.G,
      s = [S.hp, ...this.foes.map(u => Math.round(u.hp)), ...this.mates.map(u => Math.round(u.hp))].map(Math.round).join();
    if (s !== this.stav0) {
      this.stav0 = s;
      this.marne = this.stejne = 0;
      return false;
    }
    this.stejne++;
    const dosah = this.foes.some(u =>
      [G.me, ...this.mates].some(
        c =>
          (G.lvl.los([u.x, u.z], [c.x, c.z], true) && (u.foe!.ai === 'strelec' || u.foe!.ai === 'odstrel' || u.foe!.hod)) ||
          !!G.lvl.path([u.x, u.z], [c.x, c.z], { boj: true, shut: u.foe!.ai !== 'smecka', max: 5000 }) ||
          (u.foe!.ai !== 'smecka' && !!G.lvl.path([u.x, u.z], [c.x, c.z], { boj: 'dvere', shut: true, max: 5000 }))
      )
    );
    this.marne = dosah ? 0 : this.marne + 1;
    if (this.marne < 2 && this.stejne < 12) return false;
    for (const u of this.foes) u.marny = true;
    return true;
  }
  /** Bojí se světla a hráč na něj svítí. */
  oslnen(u: Unit) {
    return TRIK[u.foe!.id] === 'svetlo' && !!S.torch && !this.dark && u.dist(this.G.me) < 7;
  }
  /** Skočí na místo, kde před kolem někdo stál. Kdo uhnul, má soupeře na zemi. Vrací, jestli může bojovat dál. */
  private async skoc(u: Unit, { x, z }: { x: number; z: number }, slepy = false): Promise<boolean> {
    const G = this.G,
      c = [G.me, ...this.mates.filter(m => m.st !== 'mrtvy')]
        .filter(m => Math.hypot(m.x - x, m.z - z) < 1.1)
        .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0],
      plno = this.busyFor(u),
      dosahne = (q: P2) => !c || G.lvl.los(q, [c.x, c.z]),
      // dopadne na to místo, nebo co nejblíž k němu ze své strany, a radši tam, odkud na něj dosáhne
      kam = [0, 1, 2, 3, 4, 5, 6, 7, 8]
        .map(i => [x + (i % 3) - 1, z + Math.floor(i / 3) - 1] as P2)
        .filter(q => G.lvl.free(...q) && !plno(...q) && G.lvl.los([u.x, u.z], q))
        .sort(
          (a, b) =>
            (dosahne(a) ? 0 : 9) +
            Math.hypot(a[0] - x, a[1] - z) * 2 +
            Math.hypot(a[0] - u.x, a[1] - u.z) -
            (dosahne(b) ? 0 : 9) -
            Math.hypot(b[0] - x, b[1] - z) * 2 -
            Math.hypot(b[0] - u.x, b[1] - u.z)
        )[0];
    if (!kam) {
      G.ui.float(u.head, 'Nemá kam skočit', '#b9b29c');
      return true;
    }
    audio.sfx('growl', { vol: 0.7 });
    const o = u.spd;
    u.vis = true;
    u.spd = 11;
    u.goto([kam]);
    for (let q = 0; u.path.length && q < 60; q++) await wait(16);
    u.spd = o;
    // mohl dopadnout na past, a kdo to nepřežil, ten už nekousne
    if ((u.st as string) === 'mrtvy' || !this.foes.includes(u) || this.over || S.hp <= 0) return false;
    if (u.path.length) u.at(...kam);
    // výbuch mohl vzít i toho, po kom skočil
    if (c && c !== G.me && !this.mates.includes(c)) return true;
    if (c && u.dist(c) <= 1.5) {
      if (dosahne([u.x, u.z])) {
        // oslepený kouše naslepo i ve skoku
        await this.udri(u, c, slepy ? 25 - 30 : 25, 1.35);
        return true;
      }
      // mezi nimi jsou zavřené dveře nebo zeď: skočil do nich
      audio.sfx('hit');
      G.ui.float(u.head, 'Narazil', '#a8d060', true);
    } else G.ui.float(u.head, 'Přeskočil tě', '#a8d060', true);
    this.fx(u, 'omracen', 1);
    await wait(260);
    return false;
  }
  /** Odkud na cíl vidí, aniž by ho něco krylo. */
  private zBoku(u: Unit, c: Unit): P2[] | null {
    const L = this.G.lvl;
    let b: P2[] | null = null;
    for (let a = -4; a <= 4; a++)
      for (let e = -4; e <= 4; e++) {
        const x = u.x + a,
          z = u.z + e,
          d = Math.hypot(x - c.x, z - c.z);
        if (
          (!a && !e) ||
          d < 2 ||
          d >= u.foe!.see ||
          !L.free(x, z) ||
          this.occ(x, z) ||
          this.kryt(c.x, c.z, x, z) ||
          !L.los([x, z], [c.x, c.z], true)
        )
          continue;
        const p = L.path([u.x, u.z], [x, z], { shut: true, busy: this.busyFor(u), max: 200 });
        if (p && p.length <= 4 && (!b || p.length < b.length)) b = p;
      }
    return b;
  }
  /** Nejbližší kryt, ze kterého na cíl ještě dostřelí. */
  private keKrytu(u: Unit, c: Unit): P2[] | null {
    let b: P2[] | null = null;
    for (let a = -3; a <= 3; a++)
      for (let e = -3; e <= 3; e++) {
        const x = u.x + a,
          z = u.z + e;
        if ((!a && !e) || Math.hypot(x - c.x, z - c.z) >= u.foe!.see) continue;
        if (!this.G.lvl.free(x, z) || this.occ(x, z) || !this.kryt(x, z, c.x, c.z) || !this.G.lvl.los([x, z], [c.x, c.z], true)) continue;
        const p = this.G.lvl.path([u.x, u.z], [x, z], { shut: true, busy: this.busyFor(u), max: 200 });
        if (p && p.length <= 4 && (!b || p.length < b.length)) b = p;
      }
    return b;
  }
  /** Šance soupeře na zásah. */
  sanceNa(u: Unit, c: Unit, plus = 0, gun = false) {
    const G = this.G,
      d = Math.hypot(u.x - c.x, u.z - c.z),
      ja = c === G.me;
    let h = u.foe!.hit + ((u.D ?? neb(G.c)) - 1) * 2 + plus - (ja ? mod('dodge') : 6 + (c.crew?.lvl || 1) * 2) - (gun ? Math.max(0, d - 6) * 3.4 : 0);
    if (gun && (ja ? this.mycover(u) : this.kryt(c.x, c.z, u.x, u.z))) h -= 20;
    if (gun && this.ef.vKouri(u.x, u.z, c.x, c.z)) h -= 45;
    if (c.crew) h -= vedle(c, this.mates).n;
    if (this.dark) h -= 24;
    if (u.rad === 'zhasni') h += S.torch ? 12 : -34;
    if (this.oslnen(u)) h -= 12;
    if (ja && this.sit() === 'silnice' && um('rizKryt')) h -= 22;
    if (ja && S.a.mrs >= 8 && jeVojak(u.foe!)) h -= 12;
    return clamp(h, 6, 95);
  }
  private sit() {
    return (this.G as any).misto || '';
  }
  private async strel(u: Unit, c: Unit, plus: number, k: number) {
    const f = u.foe!,
      hit = R() * 100 < this.sanceNa(u, c, plus, true);
    if (TRIK[f.id] === 'nabiji') u.ran = Math.max(0, (u.ran ?? 5) - 1);
    u.face(c.x, c.z);
    await wait(130);
    await this.blow(u, c, { rng: 9, id: f.wpn === 'rifle' ? 'samopal' : 'pistole' }, hit, this.G);
    this.rana(u, c, hit, k, true);
  }
  private async udri(u: Unit, c: Unit, plus: number, k = 1) {
    u.face(c.x, c.z);
    await wait(130);
    const hit = R() * 100 < this.sanceNa(u, c, plus);
    await this.blow(u, c, { rng: 1 }, hit, this.G);
    const sedla = this.rana(u, c, hit, k * (u.bez ? this.silaRany(u) : u.foe!.ai === 'strelec' ? 0.75 : 1));
    // krade jen ten, kdo opravdu trefil a sám to ustál
    if (sedla && c === this.G.me && S.hp > 0 && u.st !== 'mrtvy' && !u.fx.omracen) this.okrade(u);
  }
  /** Dopad rány nebo střely. Vrátí, jestli to toho druhého opravdu zasáhlo. */
  private rana(u: Unit, c: Unit, hit: boolean, k: number, strela = false): boolean {
    const G = this.G,
      f = u.foe!;
    if (!hit) {
      G.ui.float(c.head, 'vedle', '#b9b29c');
      audio.sfx('miss', { vol: 0.5 });
      return false;
    }
    if (c === G.me && maJm('kosile') && !this.used.has('kosile')) {
      this.used.add('kosile');
      G.ui.float(c.head, 'Košile štěstí!', '#ffd86a', true);
      audio.sfx('miss');
      return false;
    }
    if (c !== G.me && this.maDruh(c, 'kosile') && !this.used.has('kosile' + c.crew!.id)) {
      this.used.add('kosile' + c.crew!.id);
      G.ui.float(c.head, 'Košile štěstí!', '#ffd86a', true);
      audio.sfx('miss');
      return false;
    }
    const cr = R.ch(0.07),
      q = R.f(f.dmg[0], f.dmg[1]) * u.k * (cr ? 1.7 : 1) * k * (u.rad === 'zout' && S.boots ? 1.2 : 1);
    if (c !== G.me) {
      this.mateZasah(c, q, 0, strela && this.maDruh(c, 'olovo') ? 15 : 1e9);
      return true;
    }
    c.play('hit');
    this.meZasah(q, u, cr, strela);
    return true;
  }
  /** Hráč dostal ránu a teprve potom ji vrátí: kdo koho dostal, to se pozná, až když jsou započítané obě. */
  meZasah(q: number, u: Unit | null, cr = false, strela = false) {
    this.meRana(q, u, cr, strela);
    // kdo jen vystřelil, ten na hráče nesáhl
    if (!u || strela || S.hp <= 0 || !maJm('jantar') || u.st === 'mrtvy' || !this.foes.includes(u)) return;
    this.fx(u, 'omracen', 1);
    this.G.ui.float(u.head, 'Kopnul tě jantar!', '#ffd86a', true);
    void this.harm(u, 8 + S.lvl * 0.6);
  }
  /** Rána do hráče: pancíř, krvácení, poslední šance. */
  private meRana(q: number, u: Unit | null, cr: boolean, strela: boolean) {
    const G = this.G,
      me = G.me,
      k0 = Math.max(1, Math.round(q * propusti(mod('arm')))),
      // kulka je kulka i na krok daleko
      k = strela && maJm('olovo') ? Math.min(15, k0) : k0;
    G.ui.float(me.head, '−' + k, '#ff5a44', cr);
    audio.sfx('hit_flesh');
    if (cr) this.fx(me, 'omracen', 1);
    if (u?.foe?.fx && R() * 100 < u.foe.fx[1]) {
      if (u.foe.fx[0] === 'krvaci') dejUc('krvaci', 180) && G.ui.toast('Krvácíš. Obvaž to', 'krvaci', -1);
      else this.fx(me, u.foe.fx[0] as Fx, 2);
    }
    for (const s of ['telo', 'vesta', 'hlava'] as const) {
      const w = S.eq[s];
      if (w) w.o = Math.min(100, (w.o || 0) + 0.5 * (it(w).ot ?? 1) * opotrV());
    }
    if (u && (zvire(u) || cr) && R.ch(cr ? 0.4 : 0.16) && dejUc('krvaci', 180)) G.ui.toast('Krvácíš. Obvaž to', 'krvaci', -1);
    if (cr && k > maxHp() * 0.22 && R.ch(0.3) && !um('lecHoji') && dejUc('zlom', 2880)) G.ui.toast('Zlomenina. Chce to dlahu', 'zlom', -1);
    if (S.hp - k <= 0 && (this.posledni || this.zachrana())) return;
    G.hurt(k, false, 'rany', u ? { id: u.foe!.id, cs: u.name || u.foe!.cs, k: u.a.look.kind } : null);
  }
  /** Co hráče jednou denně podrží, když by měl padnout: ranou i v ohni. Vrátí, jestli to pomohlo. */
  private zachrana(): boolean {
    const G = this.G,
      zive = (k: string, h: string, t: string) => {
        pouzij(k);
        this.dech = true;
        S.hp = 1;
        G.ui.banner(h, t);
        G.ui.hud();
        return true;
      };
    if (S.a.vyd >= 10 && !dnes('vydrz')) return zive('vydrz', 'Ještě stojíš', 'Výdrž');
    if (um('lecKolo') && !dnes('kolo')) return ((this.posledni = true), zive('kolo', 'Ještě ne', 'Jedno kolo navíc'));
    if (maJm('placici') && !dnes('placici')) return (audio.sfx('level_up', { vol: 0.5 }), zive('placici', 'Ikona pláče', 'Ještě není čas'));
    return false;
  }
  /** Utíká z boje; když zmizí z dohledu, je pryč. */
  private async prchni(u: Unit, ap: number) {
    const G = this.G;
    let kroku = 0;
    for (let i = 0; i < 7 && ap > 0; i++) {
      let b: P2 | null = null,
        bd = -1;
      for (let a = -1; a <= 1; a++)
        for (let c = -1; c <= 1; c++) {
          if ((!a && !c) || !G.lvl.step(u.x, u.z, a, c, true) || this.busyFor(u)(u.x + a, u.z + c)) continue;
          const d = Math.hypot(u.x + a - G.me.x, u.z + c - G.me.z) + R() * 0.4;
          if (d > bd) {
            bd = d;
            b = [u.x + a, u.z + c];
          }
        }
      if (!b) break;
      ap -= 1;
      kroku++;
      await this.krok(u, b);
      // na útěku mohl šlápnout do pasti: komu to zlomilo vaz, ten už nikam neodejde
      if ((u.st as string) === 'mrtvy' || this.over) return;
    }
    // třetí kolo na útěku a je pryč, ať se nikdo nehoní donekonečna. V domě stačí pár kroků, ale koho hráč zahnal do kouta, ten nezmizí hned
    if (u.dist(G.me) > 9 || !G.sees(u) || (G.floor && kroku) || ++u.behu >= 3) this.odejde(u, 0.5);
  }
  private busyFor(u: Unit) {
    return (x: number, z: number) =>
      (this.G.me.x === x && this.G.me.z === z) || this.G.units.some(o => o !== u && o.st !== 'mrtvy' && o.x === x && o.z === z);
  }
  // ——— konec ———
  canFlee() {
    const G = this.G,
      F = G.floor,
      { x, z } = G.me,
      // stojí na schodech, nebo na ně jde jedním krokem: přes zeď ani přes zamčené dveře ne
      near = (p?: P2) =>
        !!p &&
        Math.max(Math.abs(p[0] - x), Math.abs(p[1] - z)) <= 1 &&
        ((p[0] === x && p[1] === z) || G.lvl.mine(() => G.lvl.step(x, z, p[0] - x, p[1] - z, true)));
    if (F) return F.exit?.some(p => near(p)) ? 'ven' : near(F.up?.at) && pustiSchody(G as any, true) ? 'nahoru' : near(F.down?.at) ? 'dolu' : null;
    return this.foes.every(u => u.dist(G.me) > 9) ? 'pryc' : null;
  }
  flee() {
    const h = this.canFlee();
    if (!h || this.busy || !this.my || this.ap < 2) return;
    const G = this.G;
    this.end('Utekl' + (S.zena ? 'a' : '') + ' jsi');
    if (h === 'ven') G.exit();
    else if (h === 'nahoru') G.stairs(true);
    else if (h === 'dolu') G.stairs(false);
  }
  /** Co zasáhne víc lidí najednou, to se vyhodnotí, až to dostanou všichni. */
  naraz(f: () => void) {
    const d = this.dozniva;
    this.dozniva = true;
    f();
    this.dozniva = d;
    if (!d) this.check();
  }
  /** Rána nebo výbuch ještě doznívá: vítězství počká, až dostanou všichni a okolí se ozve. */ private dozniva = false;
  check() {
    // kdo padl s posledním soupeřem, ten nevyhrál; boj uzavře prohra
    ubyloStret(zbyvaZe(this.foes));
    if (!this.foes.length && !this.over && !this.dozniva && S.hp > 0) this.end('Vítězství', true);
  }
  end(t: string, vyhra = false) {
    if (this.over) return;
    this.over = true;
    this.sam = false;
    SPD.sam = 1;
    const G = this.G;
    G.lvl.boj = false;
    for (const o of [this.tiles, this.tring, this.kruhy]) zahod(o);
    this.kruhy.dispose();
    this.ef.konec();
    G.mode = S.hp > 0 ? 'volno' : 'konec';
    G.moodNow(1.2);
    if (this.sipky > 1 && S.hp > 0) {
      const n = Math.floor(this.sipky / 2);
      add(S.inv, kusy('sipky', n));
      G.ui.toast('Šipky zpátky: ' + n, 'sipka', 1);
    }
    // co drží do konce boje, to s ním končí
    for (const u of [G.me, ...this.mates, ...this.foes]) {
      u.prib = false;
      u.slow = 0;
    }
    for (const u of this.foes)
      if (u.st !== 'mrtvy') {
        u.st = 'bloudi';
        u.t = 2;
        u.fx = {};
        u.plan = undefined;
      }
    zrusUc('improvizace');
    G.me.fx = {};
    G.me.play('idle');
    this.poBoji(vyhra);
    // polní lazaret: kdo si umí zavázat rány, ten je po výhře nemusí nést až domů
    if (vyhra && S.hp > 0 && S.perks.felcar) {
      const pred = S.hp;
      S.hp = Math.min(maxHp(), S.hp + maxHp() * LAZARET * S.perks.felcar);
      if (S.hp - pred >= 1) G.ui.toast(`Rány zavázané: zdraví +${Math.round(S.hp - pred)}`, 'bandage', 1);
    }
    if (vyhra && !G.floor && S.hp > 0 && this.round > 1) svedci(G as any, 'ubranil', 18);
    (G as any).F = null;
    konecStretu();
    G.misto = '';
    vyrizeno(G);
    // vchod patří hráči, i když v tom samém boji padl
    const w0 = (this as any).won;
    if (w0 && S.hp <= 0) {
      Object.assign(G.house(w0[0], w0[1]), { mine: true, klid: 100, rules: [] });
      // na první pravidlo se hra zeptá, až se hráč probere
      (G.c.prav ||= []).push([hk(w0[0], w0[1]), '']);
      stat('domy');
      G.yard.setZone();
    }
    G.ui.combat(false);
    G.look2();
    // domluva ani planý poplach není útěk
    const k = vyhra ? 'vyhry' : /^(Utekl|Jsi pryč|Setřásl)/.test(t) ? 'utek' : 'klid',
      po = G.poStretu;
    G.poStretu = null;
    if (S.hp <= 0) po?.('prohra');
    else {
      S.stats[k] = (S.stats[k] || 0) + 1;
      if (t) G.ui.toast(t, 'swords', 1);
      G.poBoji(vyhra);
      // mimo boj se zásobník doplní sám
      for (const s of [S.eq.zbran, S.eq.zbran2]) {
        const d = s && it(s);
        if (!s || !d?.mag) continue;
        const n = Math.min(d.mag - (s.z || 0), mojeNaboje(d.ammo!));
        if (n <= 0) continue;
        spend([S.inv], d.ammo!, n);
        s.z = (s.z || 0) + n;
      }
      setTimeout(() => G.music(), 500);
      const f = vyhra && G.poVyhre;
      G.poVyhre = null;
      if (f) setTimeout(f, 1100);
      const w = (this as any).won;
      if (w) (G as any).capture(w[0], w[1], '', f ? 2400 : 1100);
      po?.(k === 'vyhry' ? 'vyhra' : k);
      G.save();
    }
  }
  /** Co bude s těmi, kdo leží, a s pomocníky na jeden boj. */
  private poBoji(vyhra: boolean) {
    const G = this.G;
    if (G.floor && !podMestem(G.floor)) G.house(G.floor.b.id, G.floor.sec).boj = 1;
    if (vyhra)
      roste(
        G,
        this.mates.flatMap(u => (u.crew ? [u.crew] : [])),
        14 + G.c.danger * 5
      );
    if (vyhra)
      poBojiV(
        [...this.mates, ...this.down].flatMap(u => (u.crew ? [u.crew] : [])),
        this.down.flatMap(u => (u.crew ? [u.crew] : []))
      );
    for (const u of [...G.druzi])
      if (u.docasny)
        if (u.prebehlik && u.st !== 'mrtvy' && vyhra) {
          // přeběhlík se rozloučí a odejde po svých
          G.druzi = G.druzi.filter(x => x !== u);
          this.mates = this.mates.filter(x => x !== u);
          u.docasny = u.prebehlik = false;
          u.crew = undefined;
          G.ui.float(u.head, R.pick(['Tak já mizím.', 'Jsme si kvit.', 'Tohle zůstane mezi námi.']), '#ffe2b0', true);
          G.zmizi(u);
        } else G.pustDruha(u);
    for (const u of this.down) {
      if (u.docasny) continue;
      const q = u.crew!,
        umre = !povol('doktorka') && !um('lecVstan') && R.ch(vyhra ? 0.16 : 0.5);
      G.pustDruha(u);
      if (umre) G.ztrata(q, 'boj');
      else {
        q.zran = 0;
        G.ui.toast(ulehl(G, q, poRane()), 'plus', -1);
        cvic('lec', 50, 'zachrana');
      }
    }
    for (const u of this.mates) if (u.crew) u.crew.hp = Math.max(1, Math.round(u.hp));
    this.down = [];
    // kdo nemá kam jít, ten se belhá dál; kdo se bál, ten se vrátí
    if (S.hp > 0) druzinaSem(G);
  }
  tick() {
    const t = this.tgt || null,
      r = this.tring;
    r.visible = !!t && t.vis;
    if (t) r.position.set(t.px, t.y + 0.05, t.pz);
    let n = 0;
    for (const [L, zli] of [
      [this.foes, 1],
      [this.mates, 0]
    ] as [Unit[], number][])
      for (const u of L) {
        if (u.st === 'mrtvy' || !u.vis || u === t || n > 23) continue;
        KM.makeScale(u.k, 1, u.k).setPosition(u.px, u.y + 0.06, u.pz);
        this.kruhy.setMatrixAt(n, KM);
        this.kruhy.setColorAt(n++, zli ? (u.fx.spi || u.fx.omracen || u.kouka ? KB[2] : KB[0]) : KB[1]);
      }
    this.kruhy.count = n;
    this.kruhy.instanceMatrix.needsUpdate = true;
    if (this.kruhy.instanceColor) this.kruhy.instanceColor.needsUpdate = true;
    this.ef.tick();
    samo(this);
  }
}
export { say, take, hash, LIDE };
