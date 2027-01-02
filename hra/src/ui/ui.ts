import { kramOkno, znackyKram } from './kram';
import { znackaVagonu } from '../game/vagon';
import { Zarid } from './zarid';
import { UliceE } from './ulice';
import { krokVeTme, uchoFrame } from './ucho';
import { plizObraz } from './pliz';
import { prepniPlizeni, spech } from '../game/plizeni';
import { kOdneseni, prepniTelevizi } from '../game/zarid';
import { odnestPop } from './odnest';
import { jeLuzko } from '../game/cinnost';
import { uvodZnacky, uvodRadio, uvodTicho, zapalSvicku, krokU } from '../game/uvod';
import { znackyVez } from '../game/moskva-vez';
import { znackyUlice } from '../game/moskva-ulice';
import { znackyVystavy } from '../game/moskva-vystava';
import { vystavaOkno } from './moskva-vystava';
import { mapaDole, mistoDole, znackyMetro } from '../game/moskva-metro';
import { uvodRadek } from './uvod';
import { doNich, domuPak, napadni } from '../game/misto';
import { T as TT } from './rozhovor';
import { daSeBydlet } from '../game/stehovani';
import { pohDoma, pohVedle, pohZnacky, vyfotScena } from './pohlednice';
import { novych } from '../game/pohlednice';
// Obrazovka hry: horní a spodní lišta, značky ve světě, mapka, hlášky, boj a malá okénka. Velká okna jsou v panels.ts.
import { doBytu, maDomov, domov, jeOsada } from '../game/svet';
import { jmeno } from '../game/people';
import { RT_CS } from '../world/plan';
import { jmenoMistnosti } from '../game/podzemi';
import type { UI } from '../game/game';
import { TAHY } from '../data/najezdy';
import { drziVse, jmenoPana } from '../game/pani';
import { zpetOkno } from '../game/tahy';
import { daleko, drobnost, nocniHud } from './nochud';
import { ociFrame, vecNaMusce, zaZdi, znackyZOci, type MysZOci } from './zoci';
import { Z } from '../game/zoci';
import type { Cil } from './ukazatel';
import { POR } from '../data/poruchy';
import { setri, ZABRANY } from '../game/yard';
import { sance, stesti } from '../core/stesti';
import { fk, hk } from '../game/game';
import { hledany, pinMesto, proPin, shanim, stavHledaneho, vzitS } from '../game/dilna';
import { ITEMS } from '../data/items';
import type { Unit } from '../game/units';
import type { Box, Door } from '../world/level';
import type { Entry } from '../world/estate';
import { dlazdiceVeci, type Flat } from '../world/interior';
import { jmenoDomu, jmenoPatra, obytny, schodyKam } from '../world/domy';
import { jedeVlak, naVlaku, vlakJa } from '../game/souprava';
import { kdeSpat, obsazeno } from '../game/luzka';
import { vByte } from '../game/stanice';
import { lideKolem, oslov, sluzba } from '../game/provoz';
import { SLUZBY } from '../data/provoz';
import { koupel, proudTu } from '../game/paluba';
import { uVeciTu } from '../game/uveci';
import { vydaniTu } from '../game/vydani';
import { vydaniOkno } from './vydani';
import { krokOkno } from './krok';
import { snimekOkno } from './snimek';
import { znackyKasym } from '../game/kasym';
import { miniTrat } from './mini-trat';
import { vagony } from './vlak';
import { pruhVanice, zasypaneDvere } from './vanice';
import { znackySlidy } from './slidy';
import { planPodz, pruhPodz, znackyPodz } from './podzemi';
import { hlidejNahore } from './nahore';
import { DRUHY_P } from '../data/podzemi';
import { adresa, bytCs, cile, cilePodleVchodu, CIL_CS, minutKam, napis, radkyCilu, tipJob, tipUkol, ukolCs, zamceno } from '../game/adresa';
import { tipVe } from '../game/schovky';
import {
  dalna,
  mistoZbrani,
  S,
  St,
  it,
  add,
  take,
  has,
  maxHp,
  maxKg,
  kg,
  need,
  clockS,
  dayN,
  obdobi,
  OBDOBI,
  temp,
  pocasi,
  weapon,
  House,
  mod,
  clamp,
  val,
  sviti,
  um,
  prehrati,
  dobijSvetlo,
  svetloZ,
  maSvetlo,
  nabiti,
  dnes
} from '../core/state';
import { RULES, FOES, PNAMES, PORTRAITS, SPOTREBICE } from '../data/rules';
import { bezSverenych } from '../game/obchod';
import { boj, bojCmd } from './boj';
import { drz } from './drz';
import { jasneLepsi, lepsiNaDruha, score, VLASTNI } from './porovnej';
import { el, ic, im, imK, itm, prekresli, por, porCss, small, setBetter, asset, U, vw, vh, obr } from './kit';
import { karty } from './karty';
import { STOLKY, spoluhraci } from '../game/karty';
import { hrnec } from './hrnec';
import { audio } from '../audio/audio';
import { sklon, volby } from '../core/volby';
import { rng, hash, lerp } from '../core/rng';
import { metru, wait, SPD, tempo } from '../game/units';
import { Panels } from './panels';
import { Stavby } from './stavba';
import { studioOkno } from './studio';
import type { Odkud } from '../game/vysilani';
import { Tip } from './tip';
import { vyvojOkno } from './vyvoj';
import { mocOkno, trafoPop } from './moc';
import { raketaOkno } from './raketa';
import { doDni, ks, mn, ohni } from '../core/rod';
import { ceka as mocCeka, rozsv, zijeProblem, postupPlanu } from '../game/moc';
import { PROBL } from '../data/problemy';
import { MESTO } from '../data/cities';
import { ceka } from '../game/vyvoj';
import { lezi, stavZdravi } from '../game/parta';
import { doplnOkno } from './batoh';
import { STAVBY, Stavba, Uzel, naHalde, Lozisko, LOZ_CS, KOPANI } from '../data/vyroba';
import { cil } from '../game/vyzkum';
import { dverePop, vchodPop, vytahPop, nadPop, oknoPop, smiVic, soused, trezorPop } from './vchod';
import { bytDomovnika, jeDomovnik, kdeDomovnik } from '../game/domovnik';
import { halaOkno } from './tovarna';
import { vchodHaly } from '../game/tovarna';
import { znackyKasy } from './kasa';
import type { Crew, Hala } from '../core/state';
import * as umim from '../game/umim';
import { sluchDveri } from '../game/paceni';
import { UCINKY } from '../data/ucinky';
import { rozsvit } from '../game/ucinky';
import { znackyOhne } from './ohen';
import { okolo, dlazdice, pouzijUvnitr, pouzijVenku, sklidRadu, trvaV, VENKU_D, vPokoji } from '../game/venku';
import { kdoTo, mluviHlas, otevriHlas, znacka } from '../game/uhlasu';
import { znackyNadrazi } from '../game/nadrazi';
import { znackyLinky } from './linka';
import { retezOkno } from './retez';
import { hlidejCestu, znackyZast } from './zastavka';
import { noveHlasy } from '../game/hlasy';
import { prijimac } from '../game/radio';
import { oddech } from '../game/oddech';
import { DEF_AUTA } from '../world/auta3d';
import { AUT, AUTA } from '../data/auta';
import { stavStroje } from './stroj';
import { type Kam, kamByt, kamJob, kamSlib, kamNastenka, kamUkol, kdoVadi, kObrane, strojUkolu } from './kam';
import type { P2 } from '../world/level';
import { POCASI, obloha } from '../game/nebe';
import { TYDEN, denObdobi } from '../game/rok';
import { PROPS } from '../world/props';
import { uOhnu } from '../world/hori';
import { MOD, Mod } from '../data/rules';
import { hodnota } from '../game/bonusy';
import { CITIES } from '../data/cities';
import { misto } from '../data/mista';
import { hotovoZ } from '../game/ukoly';
import { naNastence, vyhlaska } from '../game/nastenka';
export interface Mk {
  k: string;
  p: [number, number, number];
  ic: string;
  c: string;
  l?: string;
  f: (run: boolean) => void;
  /** kolikrát po sobě se to udělá: celá řada záhonů */ n?: number;
}
const NEED: [keyof typeof S & string, string, string][] = [
  ['food', 'food', 'Jídlo'],
  ['water', 'water', 'Voda'],
  ['warm', 'warm', 'Teplo'],
  ['nrg', 'nrg', 'Odpočinek'],
  ['rad', 'rad', 'Záření']
] as any;
/** Kolik vteřin visí nápis nad hlavou: číslo jen mihne, věta zůstane, dokud se nestihne přečíst. */
export const naPrecteni = (t: string, rec: boolean) => (rec ? 2 + t.length * 0.07 : /\d/.test(t) ? 1.15 : Math.max(1.15, 0.9 + t.length * 0.07));
/** Jak daleko to po klepnutí na šipku opravdu je: v minutách skutečnou cestou, a kam cesta nevede, aspoň v metrech. */
const kolikTam = (G: Ui['G'], x: number, z: number): string => {
  const m = minutKam(G, G.city.entries.some(e => e.out[0] === x && e.out[1] === z) ? [x, z] : G.around1(x, z));
  return m == null ? Math.round(Math.hypot(x - G.me.x, z - G.me.z)) + ' m' : Math.max(1, Math.round(m)) + ' min';
};
export class Ui extends Panels implements UI {
  root: HTMLElement;
  /** která ikona je zrovna na tlačítku domova */ private dumIc = 'home';
  mk: HTMLElement;
  ts: HTMLElement;
  cb: HTMLElement;
  rg: HTMLElement;
  fx: HTMLElement;
  R: Record<string, HTMLElement> = {};
  /** w = půl šířky popisku, u = kam naposledy značka uhnula */ marks = new Map<
    string,
    {
      e: HTMLElement;
      m: Mk;
      x: number;
      y: number;
      w: number;
      u: number;
      /** z očí: není za zdí */ vi?: boolean;
      /** z očí: jak je velká */ k?: number;
    }
  >();
  /** co má hráč pod myší, z očí uprostřed obrazu */ namireno: Cil | null = null;
  /** věc na ulici, na kterou se naposledy díval */ private mir = -1;
  mysOci?: MysZOci;
  /** w = půl šířky bubliny řeči, u nápisů 0 */ fls: { e: HTMLElement; p: [number, number, number]; t: number; d: number; y: number; w: number }[] =
    [];
  dirty = true;
  tS = 0;
  tM = 0;
  cover: DOMRect[] = [];
  fms = new Map<Unit, HTMLElement>();
  mini!: HTMLCanvasElement;
  plan?: HTMLCanvasElement;
  planT = 0;
  ptr: HTMLElement[] = [];
  cancel = false;
  lastTap: [number, string] = [0, ''];
  st = new Stavby(this);
  byt = new Zarid(this);
  ulc = new UliceE(this);
  /** Zařizování, které je zrovna otevřené: byt, nebo ulice. */
  get zar(): Zarid | UliceE {
    return this.ulc.on ? this.ulc : this.byt;
  }
  private mocT = 0;
  constructor(root: HTMLElement) {
    super();
    this.root = root;
    stesti.rekni = jiste => this.toast(jiste ? 'Štěstí: povedlo se i tohle' : 'Štěstí: vyšlo to napodruhé', 'luck', 1);
    root.innerHTML = `<div id="mk"></div><div id="hud"><div class="me"><div class="face" data-a="postava"><i></i><b>1</b></div><div class="bars"><div class="hp" data-a="n:hp"><i></i><span></span></div><div class="xp"><i></i></div><div class="nd">${NEED.map(n => `<div data-n="${n[0]}" data-a="n:${n[0]}">${ic(n[1])}<span></span><i></i></div>`).join('')}</div></div></div><div class="tr"><div class="clk dk"><span class="w"></span><div><b class="t" style="font-weight:400"></b><small></small></div><div class="tm"></div><button class="ib shr" data-a="shora" style="width:32px;height:32px;font-size:18px">${ic('druzice')}</button><button class="ib vlo" data-a="oci" style="width:32px;height:32px;font-size:18px">${ic('eye')}</button><button class="ib" data-a="menu" style="width:32px;height:32px;font-size:17px">${ic('gear')}</button></div><div id="hrz"></div><div class="mini" data-a="map"><canvas width="300" height="300"></canvas></div><span class="mn-t"></span></div></div><div id="dum"></div><div id="gl"></div>
    <div id="pth"></div><div id="bar"><div class="wp"></div><div class="nav pl">${[
      ['bag', 'bag', 'Batoh', 'I'],
      ['postava', 'body', 'Postava', 'K'],
      ['base', 'home', 'Domov', 'H'],
      ['stavba', 'stavba', 'Stavět', 'B'],
      ['map', 'map', 'Mapa', 'M'],
      ['radio', 'radio', 'Rádio', 'P'],
      ['moc', 'bulb', 'Moc', 'L'],
      ['rest', 'moon', 'Čas', 'N'],
      ['zapisnik', 'zapisnik', 'Zápisník', 'J']
    ]
      .map(([a, i, t, k]) => `<button class="nb" data-a="${a}">${ic(i)}${t}<s>${k}</s></button>`)
      .join(
        ''
      )}</div><div class="tg"><button class="ib" data-a="pliz">${ic('pliz')}</button><button class="ib" data-a="boots">${ic('boots')}</button><button class="ib" data-a="torch">${ic('torch')}<small></small></button></div></div><div id="cb"></div><div id="rg"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="24"/><circle cx="30" cy="30" r="24"/></svg><b></b></div><div id="ts"></div><div id="bn"></div><div id="wn"></div><div id="fx"></div>`;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    this.mk = q('#mk');
    this.ts = q('#ts');
    this.bn = q('#bn');
    this.cb = q('#cb');
    this.rg = q('#rg');
    this.fx = q('#fx');
    this.wn = q('#wn');
    this.mini = q('.mini canvas') as any;
    this.znackaShora();
    for (const [k, s] of Object.entries({
      hud: '#hud',
      bar: '#bar',
      gl: '#gl',
      pth: '#pth',
      dum: '#dum',
      face: '.face i',
      lvl: '.face b',
      hp: '.hp i',
      hpt: '.hp span',
      xp: '.xp i',
      sky: '.clk .w',
      time: '.clk .t',
      day: '.clk small',
      temp: '.clk .tm',
      wp: '.wp',
      torch: '[data-a=torch]',
      pliz: '[data-a=pliz]',
      boots: '[data-a=boots]',
      mt: '.mn-t'
    }))
      this.R[k] = q(s);
    root.addEventListener('click', e => {
      const t = (e.target as HTMLElement).closest('[data-a]') as HTMLElement;
      if (t) this.cmd(t.dataset.a!, t);
    });
    // arch věcí je na proměnnou v CSS moc dlouhý (mez 2 MB), proto vlastní pravidlo
    document.head.append(
      Object.assign(document.createElement('style'), {
        textContent: `.im{background-image:url(${asset('items.webp')})}.im.imu{background-image:url(${asset('urovne.webp')})}`
      })
    );
    document.documentElement.style.setProperty('--por', `url(${asset('portraits.webp')})`);
    document.documentElement.style.setProperty('--lide', `url(${asset('lide.webp')})`);
    document.head.append(
      el(`<style>.aim{background-image:url(${asset('auta.webp')});background-size:${AUTA.length * 100}% 200%;background-repeat:no-repeat}</style>`)
    );
    for (let i = 0; i < 7; i++) {
      const e = el('<div class="ptr"><i></i><span></span></div>');
      e.children[0].addEventListener('click', ev => {
        ev.stopPropagation();
        this.kSipce(i);
      });
      this.mk.append(e);
      this.ptr.push(e);
    }
    setBetter(s => this.lepsi(s));
    this.tip = new Tip(this);
  }
  /** Čí výbava se právě kreslí: v okně party se věci měří s tím, co má na sobě vybraný člověk, ne hráč. */ komu?: Crew;
  proKoho<X>(q: Crew, f: () => X): X {
    this.komu = q;
    try {
      return f();
    } finally {
      this.komu = undefined;
    }
  }
  /** Je věc lepší než to, co má na stejném místě na sobě? */
  lepsi(s: St, q = this.komu) {
    const c = this.misto(s, q);
    return q ? s !== c && !!lepsiNaDruha(it(s).slot!, [s], c, q) : jasneLepsi(s, c);
  }
  /** S čím se věc porovnává: s tím, co kvůli ní půjde do batohu. Kdo má u pasu místo, měří střelnou se střelnou a sečnou se sečnou. */
  misto(s: St, q = this.komu): St | undefined {
    const d = it(s);
    // kdo od hráče zbraň nedostal, má svoje páčidlo: s ním se porovnává
    if (q) return q.eq?.[d.slot!] || (d.slot === 'zbran' ? VLASTNI : undefined);
    if (d.slot !== 'zbran') return S?.eq[d.slot!] || undefined;
    if (S?.eq.zbran && S.eq.zbran2) return S.eq[mistoZbrani(s)];
    const R = [S?.eq.zbran, S?.eq.zbran2].filter((x): x is St => !!x);
    return R.filter(x => dalna(x) === dalna(s)).sort((a, b) => score(b) - score(a))[0];
  }
  tma(on: boolean) {
    this.root.classList.toggle('tma', on);
  }
  show(on: boolean) {
    for (const k of ['hud', 'bar', 'gl', 'dum']) this.R[k].style.visibility = on ? '' : 'hidden';
    this.mk.style.visibility = on ? '' : 'hidden';
  }
  /** Tlačítka lišty i klávesy. */
  cmd(a: string, t?: HTMLElement) {
    const G = this.G;
    if (!G?.me || this.cur === 'event') return;
    if (a === 'menu') {
      audio.sfx('click');
      return this.menu();
    }
    // sklonit kameru jde vždycky, stejně jako klávesou: v boji, při stavění i při zařizování
    if (a === 'shora' || a === 'oci') return this.prepniShora(a === 'oci');
    if (G.mode === 'boj') return a.startsWith('n:') ? undefined : bojCmd(this, a);
    if (a.startsWith('n:')) return G.lock || G.mode === 'konec' ? undefined : doplnOkno(this, a.slice(2));
    if (G.mode === 'konec' || G.lock) return;
    if (a.startsWith('clovek:')) {
      audio.sfx('open');
      return this.base('lide', a.slice(7));
    }
    if (a === 'zarid') return this.byt.open();
    if (a === 'ulice') return this.ulice();
    if (a === 'kram') return kramOkno(this);
    // ve vlaku je doma vlak: místo bytu jsou vagony a dvůr žádný není
    if (naVlaku() && a === 'base') {
      const bylo = this.cur;
      audio.sfx(bylo === 'vagony' ? 'close' : 'open');
      if (bylo) this.close();
      return bylo === 'vagony' ? undefined : vagony(this, vlakJa()!);
    }
    if (naVlaku() && a === 'stavba') return this.toast('Dvůr je doma. Ve vlaku přibývají vagony (H)', 'train');
    if (this.zar.on) return;
    if (a === 'stavba') {
      // uvnitř vlastního vchodu se staví hala; z tvého bytu vede stavění vždycky na dvůr
      const v = !this.st.on && !this.cur && vchodHaly(this.G);
      return v ? halaOkno(this as any, v) : this.yard();
    }
    if (a === 'zpet') {
      // každý kus a člověk má svůj řádek a svoje okno
      const q = drziVse()[+(t?.dataset.kdo || 0)];
      return void (q && this.G.mode === 'volno' && !this.cur && zpetOkno(G as any, q[0], q[1].id));
    }
    if (a === 'obrana') return this.st.on ? this.st.cmd('c:obrana') : kObrane(this);
    if (this.st.on) return;
    if (a === 'donich') return doNich(G as any);
    const open = this.cur;
    if (a === 'map' && !open && (mapaDole(G as any) || planPodz(this))) return;
    if (a === 'map' && open === 'podzemi') return void (audio.sfx('close'), this.close());
    if (a === 'pin') return S.pin ? this.dilna('vyrob', undefined, undefined, S.pin) : undefined;
    if (['bag', 'postava', 'base', 'map', 'moc', 'rest', 'level', 'radio', 'zapisnik'].includes(a)) {
      audio.sfx(open === a ? 'close' : 'open');
      // přijímač se k otevřené mapě jen přisune a zase odsune
      if (this.mapaS && open !== a && (a === 'map' || (a === 'radio' && !krokU()))) return this.mapaS.prijimac(a === 'radio');
      if (open) this.close();
      if (open === a) return;
      if (a === 'postava') return vyvojOkno(this);
      if (a === 'moc') return mocOkno(this);
      (this as any)[a]();
    } else if (a === 'torch') {
      if (!maSvetlo()) return this.toast('Nemáš čím svítit', 'torch', -1);
      // ve vlaku s elektrárnou bere svítilna proud odtud, náhradní baterie na to nepadne
      if (nabiti() <= 0 && proudTu()) S.light = 1;
      if (nabiti() <= 0) {
        if (!dobijSvetlo()) return this.toast(svetloZ().i === 'kanystr' ? 'Chybí benzín do lampy' : 'Chybí baterie', 'torch', -1);
      }
      rozsvit(!S.torch);
      audio.sfx('click');
      G.look2();
      G.sense();
      this.hud();
      // klávesa funguje i s otevřeným batohem: co lampa spálila, to v něm hned ubude
      if (this.cur === 'bag') this.batohZnovu?.();
    } else if (a === 'pliz') prepniPlizeni(G);
    else if (a === 'boots') {
      // zouvá se jen u cizích, jinde klávesa nesmí víc než tlačítko
      if (!G.floor || (G.isHome() && S.boots)) return this.toast(G.floor ? 'Doma chodíš potichu i tak' : 'Zouvá se jen u cizích v domě', 'boots');
      S.boots = !S.boots;
      audio.sfx('step_floor');
      this.toast(S.boots ? 'Obuto' : 'V ponožkách', S.boots ? 'boots' : 'slip');
      G.dress();
      this.hud();
    } else if (a === 'w1' || a === 'w2') {
      S.hold = a === 'w1' ? 'zbran' : 'zbran2';
      audio.sfx('clank', { vol: 0.4 });
      G.dress();
      this.hud();
    } else if (a === 'dmv') {
      this.kDomovnikovi();
    } else if (a.startsWith('r:')) {
      const id = a.slice(2);
      if (id === 'zout') this.cmd('boots');
      else if (id === 'zhasni') this.cmd('torch');
      else if (id === 'darek') G.gift();
      else this.toast(RULES[id].how, RULES[id].ic);
    } else super.pcmd(a, t);
  }
  /** Překreslí otevřený batoh, když se v něm něco změnilo zvenčí. */
  batohZnovu?: () => void;
  /** Zařídit ulici: z domu tě rovnou vyvede před dveře. */
  ulice(kram = false) {
    const G = this.G,
      F = G.floor,
      otevri = () => (this.ulc.open(), kram && this.ulc.vemKram());
    this.close();
    if (!F || !(G.house(F.b.id, F.sec).mine || (F.b.id === G.c.base.b && F.sec === G.c.base.sec))) return void otevri();
    this.ven(otevri);
  }
  /** Vyjde z domu a teprve venku udělá `pak`. Čeká na konec filmu, ne na hodiny: na pomalém stroji trvá déle. */
  private ven(pak: () => void) {
    const G = this.G;
    G.exit();
    let stoji = 0;
    const t = setInterval(() => {
      if (G.lock) return;
      if (G.floor && ++stoji < 66) return;
      clearInterval(t);
      if (!G.floor) setTimeout(pak, 260);
    }, 60);
  }
  /** Stavět: z domu tě rovnou vyvede na dvůr. `k` = stroj, který bude rovnou v ruce. */
  yard(k: Stavba | null = null, kat = '') {
    const G = this.G,
      F = G.floor,
      neDvur = maDomov(G.c) ? 'Stavět jde na vlastním dvoře' : 'Tady nebydlíš. Dvůr budeš mít, až se tu usadíš';
    audio.sfx('open');
    this.close();
    if (F) {
      if (G.house(F.b.id, F.sec).mine || (F.b.id === G.c.base.b && F.sec === G.c.base.sec)) {
        this.ven(() => this.st.open(k, kat));
      } else this.toast(neDvur, 'home', -1);
      return;
    }
    if (!G.naDvore()) return this.toast(neDvur, 'home', -1);
    this.st.open(k, kat);
  }
  popAt(p: [number, number, number], html: string, k: string) {
    return this.pop(p, html, k);
  }
  refit(e: HTMLElement) {
    this.fit(e);
  }
  hud() {
    this.dirty = true;
  }
  /** Noční Svaz, jak ho vyfotila družice. */
  snimek(kdy?: 'prvni' | 'dnes') {
    snimekOkno(this, kdy);
  }
  /** Po společném tanci: vymyslet třetí krok. */
  krok(q: Crew) {
    krokOkno(this, q);
  }
  /** Zítřejší noviny: jeden výtisk, nebo oba vedle sebe. */
  vydani(n: 1 | 2 | 3) {
    vydaniOkno(this, n);
  }
  /** Vlastní dětská raketa: pověsit na ni světelný řetěz, nebo do ní vlézt. */
  retez(i: number) {
    retezOkno(this, i);
  }
  /** Stůl s mikrofonem: odtud hráč mluví k celému Svazu. */
  studio(kde: Odkud) {
    studioOkno(this.G, kde);
  }
  /** Přijímač a vedle něj mapa. `prvni` = první večer: všechno ostatní zhasne a hraje jen on. */
  radio(prvni = false) {
    // dokud běží úvod, má rádio svoji chvíli a nikdo si ji nevezme dřív
    if (!prvni && uvodRadio(this.G as any)) return;
    this.map('zeme', undefined, { prvni });
  }
  zasypano(pak: () => void) {
    return zasypaneDvere(this, pak);
  }
  hrnec(L: string[] = []) {
    hrnec(this as any, L);
  }
  /** Tvrdý režim: ve stejném světě začne někdo nový. Napojuje main.ts. */
  stafeta: () => void = () => {};
  /** Hra se nahradila jinou (ze souboru, ze zálohy) a rozjede se od ní. Napojuje main.ts. */
  odZnova: () => void = () => {};
  /** Kdo jde s hráčem: tvář, kolik mu zbývá a co mu je. */
  private partaS() {
    const G = this.G;
    this.set(
      this.R.pth,
      S.parta
        .map(q => {
          const [h, m] = stavZdravi(G, q),
            p = Math.round((h / m) * 100),
            zle = lezi(q),
            b = zle ? 'bandage' : (q.ver ?? 50) < 20 ? 'exit' : q.prani ? 'heart' : '';
          return `<button data-a="clovek:${q.id}" class="${zle ? 'zle' : ''}" style="--p:${p}%;--b:${p > 60 ? '#8fae4a' : p > 30 ? '#d59a3a' : '#c0402c'}" ${TT(
            q.name,
            zle
              ? 'Stůně a nebojuje.'
              : p < 60
                ? 'Potřebuje ošetřit nebo se vyspat.'
                : q.prani
                  ? 'Něco by chtěl' + (q.f ? 'a' : '') + '.'
                  : 'Jde s tebou.',
            [
              ['zdraví', `${h} z ${m}`, p > 60 ? 1 : -1],
              ['úroveň', q.lvl],
              ['věrnost', Math.round(q.ver ?? 50)]
            ],
            'Klik: otevře kartu.'
          )}>${por(q.por, true)}${b ? `<em>${ic(b)}</em>` : ''}</button>`;
        })
        .join('')
    );
    this.root.classList.toggle('sparta', S.parta.length > 0);
  }
  private ucinky() {
    let e = this.root.querySelector('#uc') as HTMLElement;
    if (!e) {
      e = el('<div id="uc"></div>');
      this.root.querySelector('.me')!.append(e);
    }
    const cas = (m: number) => (m > 1440 ? Math.round(m / 1440) + ' d' : m > 90 ? Math.round(m / 60) + ' h' : Math.max(1, Math.round(m)) + ' min');
    this.set(
      e,
      S.uc
        .filter(u => u.do > S.t && UCINKY[u.id])
        .map(u => {
          const d = UCINKY[u.id];
          return `<i class="${d.dob ? 'd' : ''}" data-tic="${d.ic}" data-tip="${d.cs}|${d.t}|${(Object.entries(d.m || {}) as [Mod, number][])
            .map(([m, v]) => `${MOD[m][0]}=${hodnota(m, v * (u.n || 1))}`)
            .concat(d.hp ? [`zdraví za hodinu=${String(d.hp).replace('-', '−')}`] : [])
            .join(
              ';'
            )}|${d.lek ? 'Pomůže: ' + d.lek.map(l => it(l).cs.toLowerCase()).join(', ') : ''}">${ic(d.ic)}${d.boj ? '' : cas(u.do - S.t)}</i>`;
        })
        .join('')
    );
  }
  set(e: HTMLElement, v: string) {
    if (e.innerHTML !== v && (e as any)._v !== v) {
      e.innerHTML = v;
      (e as any)._v = v;
    }
  }
  private draw() {
    const G = this.G,
      R = this.R;
    if (!G?.me) return;
    this.dirty = false;
    // odložená nová úroveň nepřekryje velký nápis uprostřed
    if (
      this.lvlCeka &&
      !uvodTicho() &&
      this.klid() &&
      !this.cur &&
      !this.st.on &&
      !this.zar.on &&
      G.mode === 'volno' &&
      !G.lock &&
      !G.rd &&
      !this.bn.innerHTML &&
      oddech() &&
      !G.me.path.length
    )
      setTimeout(
        () =>
          this.lvlCeka &&
          !this.cur &&
          !this.st.on &&
          !this.zar.on &&
          !this.bn.innerHTML &&
          G.mode === 'volno' &&
          !G.lock &&
          !G.rd &&
          !G.plizi &&
          !G.me.path.length &&
          this.level(),
        500
      );
    const face = porCss('ja', true);
    if ((R.face as any)._s !== face) {
      R.face.style.cssText = face;
      (R.face as any)._s = face;
    }
    this.set(R.lvl, ceka() ? '+' : String(S.lvl));
    R.lvl.className = ceka() ? 'up' : '';
    R.hp.style.width = (S.hp / maxHp()) * 100 + '%';
    this.set(R.hpt, Math.ceil(S.hp) + ' / ' + maxHp());
    R.xp.style.width = (S.xp / need(S.lvl)) * 100 + '%';
    for (const d of this.root.querySelectorAll('.nd>div') as any as HTMLElement[]) {
      const k = d.dataset.n!,
        v = (S as any)[k] as number;
      if (k === 'rad') {
        d.style.display = v >= 1 ? '' : 'none';
        d.className = v > 70 ? 'low crit' : v > 30 ? 'low' : '';
      } else d.className = (v < 12 ? 'low crit' : v < 30 ? 'low' : '') + (k === 'warm' && prehrati(!!G.floor) > 6 ? ' vdr' : '');
      d.children[1].textContent = String(Math.round(v));
      (d.children[2] as HTMLElement).style.width = v + '%';
    }
    const nb = pocasi(),
      pj = nb.sila > 0.25 && nb.druh ? (nb.druh === 'snih' && nb.sila > 0.4 ? 'vanice' : nb.druh) : '';
    this.set(R.sky, ic(pj ? POCASI[pj][1] : obloha()));
    this.set(R.time, clockS());
    this.set(R.day, `${OBDOBI[obdobi()][0]} ${denObdobi()}/${TYDEN} · den ${dayN()}`);
    this.set(R.temp, `<span style="${temp() < -10 && !G.floor ? 'color:var(--chlad)' : ''}">${String(temp()).replace('-', '−')}°</span>`);
    this.set(
      R.wp,
      (['zbran', 'zbran2'] as const)
        .map((s, i) => {
          const w = S.eq[s],
            d = w && it(w),
            z = d?.mag ? w!.z || 0 : 0,
            u = d?.ammo ? has(S.inv, d.ammo) : 0;
          // nabito v zbrani / u sebe
          return `<div class="sl q${w?.q || 0} ${S.hold === s ? 'on' : ''}" data-a="w${i + 1}">${w ? imK(w) : `<div class="g">${ic('fist')}</div>`}${d?.ammo ? `<span class="n" style="${z + u ? '' : 'color:var(--zle)'}">${d.mag ? z + '/' : ''}${u}</span>` : ''}</div>`;
        })
        .join('')
    );
    R.torch.className = 'ib ' + (S.torch ? 'on' : '');
    R.torch.style.opacity = maSvetlo() ? '' : '0.45';
    this.set(R.torch.querySelector('small')!, maSvetlo() ? Math.round(nabiti()) + ' %' : '–');
    R.pliz.style.display = G.isHome() || G.mode !== 'volno' ? 'none' : '';
    R.pliz.className = 'ib ' + (G.plizi ? 'on' : '');
    // doma se zouvat nemusí, ale kdo přišel v ponožkách, ten se tu zase obuje
    R.boots.style.display = G.floor && (!G.isHome() || !S.boots) ? '' : 'none';
    R.boots.className = 'ib ' + (S.boots ? '' : 'on');
    this.set(R.boots, ic(S.boots ? 'boots' : 'slip'));
    (this.root.querySelector('[data-a=postava].nb') as HTMLElement).classList.toggle('dot', ceka() > 0);
    (this.root.querySelector('[data-a=zapisnik].nb') as HTMLElement).classList.toggle('dot', novych() > 0);
    // kolik lidí volá a hráč je ještě neslyšel
    const vola = S.hl && !uvodTicho() && prijimac(G as any) ? noveHlasy() : 0,
      rb = this.root.querySelector('[data-a=radio].nb') as HTMLElement;
    rb.classList.toggle('vola', vola > 0);
    rb.dataset.n = String(vola);
    // co čeká v okně Moc, se počítá nejvýš jednou za dvě vteřiny
    if (performance.now() - this.mocT > 2000) {
      this.mocT = performance.now();
      (this.root.querySelector('[data-a=moc].nb') as HTMLElement).classList.toggle('dot', mocCeka(G) > 0);
    }
    const over = kg() > maxKg();
    this.set(
      this.root.querySelector('[data-a=bag].nb')!,
      ic('bag') + `<span style="${over ? 'color:var(--zle)' : ''}">${Math.round(kg())}/${maxKg()} kg</span><s>I</s>`
    );
    this.ucinky();
    this.partaS();
    pruhVanice(this);
    pruhPodz(this);
    hlidejCestu(this);
    this.set(this.root.querySelector('#hrz')!, this.hrozbaS());
    const F = G.floor;
    if (F && !G.isHome()) {
      const H = G.house(F.b.id, F.sec);
      if (H.mine || (F.b.podz && F.f === -2)) this.set(R.dum, '');
      else {
        const k = H.klid,
          bad = (id: string) =>
            id === 'zout'
              ? S.boots
              : id === 'zhasni'
                ? S.torch && G.room()?.type === 'schody'
                : id === 'pozdrav'
                  ? G.units.some(u => u.greet > 0 && u.greet < 2 && u.vis)
                  : id === 'dvere'
                    ? !!G.left && G.room()?.type === 'schody'
                    : id === 'darek'
                      ? !H.gift
                      : id === 'papir'
                        ? !has(S.inv, 'propustka') && !has(S.inv, 'razitko')
                        : false;
        const dk = bytDomovnika(G, F.b.id, F.sec),
          dmv = dk
            ? `<button class="dmv" data-a="dmv">${ic('keys')}Domovník: ${+dk.split('/')[2] === F.f ? 'tady, ' + bytCs(G, dk) : kdeDomovnik(G, dk)}</button>`
            : '';
        this.set(
          R.dum,
          H.rules.length
            ? `<div class="klid"><i style="width:${k}%;background:${k >= 60 ? 'linear-gradient(var(--p2),#28506e)' : k >= 30 ? 'linear-gradient(#b8892e,#6e4c14)' : 'linear-gradient(#b83a2a,#661610)'}"></i><span>${k >= 60 ? (G.night() ? 'DŮM SPÍ' : 'V DOMĚ JE KLID') : k >= 30 ? 'DŮM SI TĚ VŠIML' : 'DŮM JE PROTI TOBĚ'}</span></div><div class="sg">${H.rules.map(r => `<button class="en ${bad(r) ? 'rd' : ''}" data-a="r:${r}">${ic(RULES[r].ic)}${small() ? '' : RULES[r].cs}</button>`).join('')}</div>${dmv}`
            : dmv
        );
      }
    } else this.set(R.dum, this.najezd());
    // ve vlaku je místo domova souprava a dvůr tam není; v osadě vlastní byt, ale domov je jinde
    const v = naVlaku(),
      cim = v ? 'train' : jeOsada(G.c) ? 'stan' : 'home';
    if (this.dumIc !== cim) {
      this.dumIc = cim;
      this.root.classList.toggle('vevl', v);
      R.bar.querySelector('[data-a=base]')!.innerHTML = `${ic(cim)}${v ? 'Vagony' : cim === 'stan' ? 'Osada' : 'Domov'}<s>H</s>`;
    }
    const c = G.c,
      J = (c.board || [])
        .filter(j => j.on)
        .map(j => ({
          cs: G.jobName(j),
          ic: j.i === 'dopis' ? 'dopis' : j.k === 'byt' ? 'search' : j.k === 'parta' ? 'swords' : 'quest',
          n: j.n,
          have: () => G.jobHave(j),
          h: '',
          t: G.jobHave(j) >= j.n ? 'zpět k nástěnce' : j.key ? adresa(G, j.key, false) : zamceno(j) ? 'zamčené ' + zamceno(j) : '',
          tip: tipJob(G, j),
          jdi: () => (G.jobHave(j) >= j.n ? kamNastenka(this) : kamJob(this, j))
        })),
      // co hráč někomu slíbil tady ve městě
      sliby = (S.ukoly || [])
        .filter(u => !u.hot && u.mesto === S.city)
        .slice(0, small() ? 1 : 2)
        .map(u => ({
          cs: ukolCs(u),
          ic: u.ic,
          n: u.n,
          have: () => hotovoZ(u),
          h: '',
          t: u.do ? doDni(u.do - dayN()) : u.key ? adresa(G, u.key, false) : '',
          tip: tipUkol(G, u),
          jdi: () => kamSlib(this, u)
        })),
      // dva cíle, sliby a lístky; dohromady nejvýš čtyři řádky
      g = (
        uvodRadek(this)
          ? []
          : [
              ...G.naListku()
                .slice(0, small() ? 1 : 2)
                .map(x => ({ ...x, t: x.t || chybiCs(G.chybiNa(x.id)) || strojUkolu(this, x.id)?.cs || '', jdi: () => kamUkol(this, x.id) })),
              ...sliby,
              ...J.slice(0, small() ? 1 : 2 - sliby.length)
            ]
      ).map(x => ({ t: '', tip: '', ...x }));
    this.listky = g.map(x => x.jdi);
    this.set(
      R.gl,
      g
        .map(
          (x, i) =>
            `<div class="gl pp" data-a="zapisnik" data-li="${i}" ${x.tip ? `data-tip="${x.tip}" data-tic="${x.ic}"` : ''}>${ic(x.ic)}<span>${x.cs}${x.t || (x.h && S.lvl < 4) ? `<small>${x.t || x.h}</small>` : ''}</span>${x.n > 1 ? `<b>${Math.min(x.have(), x.n)}/${x.n}</b>` : ''}</div>`
        )
        .join('') +
        this.pinLst() +
        this.mocLst()
    );
  }
  /** Dojde ke vchodu a vejde. Kdo umí číst okna, pozná hlídku ještě před domem. */
  vejdi(e: Entry, beh = false) {
    const G = this.G;
    G.act(
      e.out,
      false,
      () => {
        const k = um('strOkno') && !G.c.houses[hk(e.b, e.sec)]?.mine ? umim.oknem(G, e.b, e.sec) : '';
        k ? oknoPop(this, e, k) : G.enter(e);
      },
      beh
    );
  }
  /** Kam vede který lístek v rohu; pravé tlačítko tam hráče rovnou pošle. */ listky: (() => Kam | null)[] = [];
  kListku(i: number) {
    if (this.G.mode !== 'volno' || this.G.lock || this.st.on || this.zar.on) return;
    const k = this.listky[i]?.();
    audio.sfx('click', { vol: 0.5 });
    k ? k.f() : this.cmd('zapisnik');
  }
  /** Recept, na který hráč shání věci: co ještě chybí. */
  private pinLst() {
    const r = hledany();
    if (!r) return '';
    const { C, ne } = stavHledaneho(this.G, r),
      // vyrábí se jinde: ať je vidět kde, a co z toho leží ve skladu rovnou tady
      m = C.length || ne ? pinMesto(this.G) : '',
      tady = C.map(([i, n]) => [i, vzitS(this.G, i, n)] as const).filter(q => q[1] > 0);
    return `<div class="gl gm zl pn" data-a="pin" data-tip="Sháníš: ${ITEMS[r.out].cs}|${tady.length ? `Vezmi odsud: ${tady.map(([i, n]) => `${n}× ${ITEMS[i].cs.toLowerCase()}`).join(', ')}.` : C.length ? 'Věci, které chybí, mají v kořisti lísteček.' : ne ? 'Suroviny máš, ' + ne + '.' : 'Máš všechno.'}||Klik: otevře recept">${im(r.out)}<span>${ITEMS[r.out].cs}${m ? ' · ' + m : ''}<small>${
      C.slice(0, 3)
        .map(
          ([i, n]) =>
            `${ITEMS[i].cs.toLowerCase()} ${proPin(this.G, i)}/${proPin(this.G, i) + n}${vzitS(this.G, i, n) ? `, tady ${vzitS(this.G, i, n)}` : ''}`
        )
        .concat(C.length > 3 ? [`a ještě ${mn(C.length - 3, 'věc', 'věci', 'věcí')}`] : [])
        .join('<br>') ||
      // město už stojí v názvu, podruhé se nepíše
      (m ? ne.replace(` (${m})`, '') : ne) ||
      'jde vyrobit'
    }</small></span></div>`;
  }
  /** Dva lístky z okna Moc: co hoří ve městě a jak jde pětiletka. */
  private mocLst() {
    if (!S.moc) return '';
    const p = zijeProblem().sort((a, b) => a.do - b.do)[0],
      q = postupPlanu(),
      dn = p ? Math.max(0, p.do - dayN()) : 0;
    return (
      (p
        ? `<div class="gl gm" data-a="moc" data-tip="${MESTO[p.m].cs}|${PROBL[p.id].cs}. Vyřeš to v okně Moc.|zbývá=${dn ? `${dn} ${dn === 1 ? 'den' : dn < 5 ? 'dny' : 'dní'}` : 'jen dnes'}=-1|${zijeProblem().length > 1 ? 'Podobných je víc.' : ''}">${ic(PROBL[p.id].ic)}<span>${PROBL[p.id].cs}</span><b>${dn ? dn + ' d' : 'dnes'}</b></div>`
        : '') +
      (q
        ? `<div class="gl gm zl" data-a="moc" data-tip="Pětiletka: ${q.P.cs}|${q.P.cil.replace('{n}', String(q.n))}.|hotovo=${q.ma} z ${q.n}">${ic(q.P.ic)}<span>${q.P.cs}</span><b>${q.ma}/${q.n}</b></div>`
        : '')
    );
  }
  /** Dnes v noci: kdo asi přijde, podle stop. Výřečnější, když hlídá siréna. */
  private hrozbaS() {
    const G = this.G,
      y = G.yard?.y,
      // koho nebo co si pán odvezl: dokud to hráč neřeší, je to pořád na očích
      zpet =
        y && !G.rd
          ? drziVse()
              .map(
                ([k, x], i) =>
                  `<div class="hz dk zle" data-a="zpet" data-kdo="${i}" data-tic="${x.typ === 'clovek' ? 'person' : 'truck'}" data-tip="${x.cs}|Má to u sebe ${jmenoPana(k)}.|samo se vrátí=za ${mn(Math.max(1, x.do - G.nid()), 'den', 'dny', 'dní')}|Klik: jak to dostat zpátky.">${ic(x.typ === 'clovek' ? 'person' : 'truck')}<span>Dostat zpátky: ${x.cs}</span></div>`
              )
              .join('')
          : '';
    if (!y || G.rd || y.arm !== G.nid()) return zpet;
    const h = G.hrozba();
    if (!h.vi || h.at < S.t) return zpet;
    const D = TAHY[h.t],
      k = G.pan(),
      bude = D.jak !== 'nic',
      maly = G.prod() < 3,
      vic = y.m.some(m => m.k === 'sirena' && G.yard.rt.get(m)?.st === 'jede'),
      kdy = `${String(Math.floor((h.at % 1440) / 60)).padStart(2, '0')}:${String(Math.floor(h.at % 60)).padStart(2, '0')}`,
      R = [
        ...(k ? ['posílá=' + jmenoPana(k)] : []),
        'nejspíš=' + D.cs.toLowerCase(),
        ...(vic ? [...(bude ? ['kolik=asi ' + h.n] : []), 'kdy=' + kdy] : []),
        ...(bude ? ['dvůr se ubrání=' + G.ubrani(h) + ' %'] : [])
      ];
    return `${zpet}<div class="hz dk ${bude && h.def < h.atk ? 'zle' : ''}" ${maly ? '' : 'data-a="obrana"'} data-tic="${D.ic}" data-tip="Dnes v noci|${h.stopa}. Chtějí ${D.chce}.|${R.join(';')}|Pomůže: ${D.rada}.${maly || !bude ? '' : ' Klik: stavět obranu.'}">${ic(D.ic)}<span>Dnes v noci</span></div>`;
  }
  goal() {
    this.dirty = true;
  }
  /** Plán výstaviště v Moskvě. */ vystava = (k = '') => vystavaOkno(this, k);
  // ——— hlášky ———
  /** co zrovna svítí dole: text, kolikrát, kdy zhasne */ private oznamy = new Map<
    HTMLElement,
    { t: string; n: number; T?: ReturnType<typeof setTimeout> }
  >();
  toast(t: string, i = '', q = 0) {
    if (drobnost(q)) return;
    t = ohni(t);
    // to samé podruhé nepřibude jako další řádek, jen se připíše počet
    let e = [...this.oznamy].find(([, o]) => o.t === t)?.[0];
    if (!e) this.oznamy.set((e = el(`<div class="ts q${q}">${i ? ic(i) : ''}<span>${t}</span></div>`)), { t, n: 0 });
    const o = this.oznamy.get(e)!;
    if (++o.n > 1) {
      e.querySelector('b')?.remove();
      e.append(el(`<b>${o.n}×</b>`));
    }
    this.ts.prepend(e);
    while (this.ts.children.length > 4) {
      const x = this.ts.lastChild as HTMLElement;
      this.oznamy.delete(x);
      x.remove();
    }
    clearTimeout(o.T);
    o.T = setTimeout(
      () => {
        this.oznamy.delete(e);
        e.style.transition = 'opacity .4s';
        e.style.opacity = '0';
        setTimeout(() => e.remove(), 400);
      },
      1700 + t.length * 45
    );
  }
  /** Hráč si ve vlaku sám něco vzal: u ukazatele se na chvilku objeví, co to bylo. */
  vzal(k: 'food' | 'water', i: string) {
    const d = SPD.sim ? null : this.root.querySelector(`.nd [data-n="${k}"]`);
    if (!d) return;
    d.querySelector('em')?.remove();
    const e = document.createElement('em');
    e.innerHTML = im(i);
    e.addEventListener('animationend', () => e.remove());
    d.append(e);
  }
  float(p: [number, number, number], t: string, c = '#f0e2b4', big = false) {
    t = ohni(t);
    // čísla stačí zahlédnout, na větu je potřeba čas podle délky
    const say = t.length > 6 && !/\d/.test(t) && !big,
      e = el(`<div class="fl ${big ? 'b' : ''} ${say ? 'say' : ''}" style="color:${c}">${t}</div>`);
    this.mk.append(e);
    const n = this.fls.filter(f => Math.hypot(f.p[0] - p[0], f.p[2] - p[2]) < 1.5 && f.t < 0.5).length;
    this.fls.push({ e, p: [...p], t: 0, d: naPrecteni(t, say), y: n * 22, w: say ? e.offsetWidth / 2 + 3 : 0 });
  }
  banner(a: string, b = '') {
    this.bn.innerHTML = `<h1>${ohni(a)}</h1>${b ? `<p>${ohni(b)}</p>` : ''}`;
    clearTimeout((this as any)._b);
    (this as any)._b = setTimeout(() => ((this.bn.innerHTML = ''), this.hud()), 3300);
  }
  /** Výzkum doběhl: nápis, co je nového, a když nic dalšího nečeká, připomene to tlačítko ve stavění. */
  vyzkumHotov(u: Uzel) {
    const d = u.d.map(k => STAVBY[k]!.cs).join(', ');
    this.banner('Výzkum: ' + u.cs, d ? 'Nově postavíš: ' + d : u.h[0].toUpperCase() + u.h.slice(1));
    if (!cil()) this.toast('Ústav nemá další úkol', 'vyzkum', -1);
    this.st.obnov();
  }
  /** Nová čtvrť: malý nápis nahoře, nic nezastaví. */
  ctvrt(a: string, b: string) {
    this.root.querySelector('.ctv')?.remove();
    const e = el(`<div class="ctv"><b>${a}</b><small>${b}</small></div>`);
    this.root.append(e);
    setTimeout(() => e.remove(), 3600);
  }
  flash() {
    this.fx.style.transition = 'none';
    this.fx.style.opacity = '.75';
    requestAnimationFrame(() => {
      this.fx.style.transition = '';
      this.fx.style.opacity = S.hp < maxHp() * 0.22 ? '.35' : '0';
    });
  }
  /** od kdy postava pracuje: druhý klik dvojkliku práci neruší */ busyOd = 0;
  /** práce, která zrovna běží, a jak ji ukončit */ private prace: { cs: string; konec: (cele: boolean) => void } | null = null;
  busy(ms: number, cs: string) {
    if (SPD.sim) return Promise.resolve(true);
    if (this.prace) {
      // druhý klik na totéž nic nezačne podruhé; kdo se chopí něčeho jiného, ten rozdělané nechá být
      if (this.prace.cs === cs) return new Promise<boolean>(() => {});
      this.prace.konec(false);
    }
    const c = this.rg.querySelectorAll('circle')[1] as any;
    this.rg.style.display = 'block';
    this.rg.querySelector('b')!.textContent = cs;
    this.cancel = false;
    const t0 = (this.busyOd = performance.now());
    return new Promise<boolean>(r => {
      const p = {
        cs,
        konec: (cele: boolean) => {
          if (this.prace !== p) return;
          this.prace = null;
          this.rg.style.display = 'none';
          r(cele);
        }
      };
      this.prace = p;
      const f = () => {
        if (this.prace !== p) return;
        const k = Math.min(1, ((performance.now() - t0) * tempo()) / ms);
        c.style.strokeDashoffset = 151 * (1 - k);
        // nad hlavou postavy, a z očí, kde hlava není vidět, hned pod zaměřovačem
        const s = Z.on ? { x: vw() / 2, y: vh() / 2 + 52 } : this.kde(this.G.me.px, this.G.me.y + 2.5, this.G.me.pz);
        this.rg.style.left = s.x + 'px';
        this.rg.style.top = s.y + 'px';
        if (k >= 1 || this.cancel) {
          if (this.cancel && this.G.mode === 'volno') this.toast('Nedokončeno', 'x', -1);
          p.konec(!this.cancel);
        } else requestAnimationFrame(f);
      };
      f();
    });
  }
  // ——— značky ve světě ———
  private scan(): Mk[] {
    const G = this.G,
      L = G.lvl,
      me = G.me,
      o: Mk[] = [],
      F = G.floor,
      y = L.y;
    if (G.mode !== 'volno' || G.lock || this.st.on || this.zar.on) return o;
    const D = (x: number, z: number) => Math.hypot(x - me.x, z - me.z),
      mid = (b: Box): [number, number, number] => [b.x + b.w / 2, y + Math.min(b.h || 0.8, 1.5) + 0.4, b.z + b.d / 2],
      c = G.c;
    let stored = false;
    // první úkol chce dvě součástky a ty jsou doma ve sporáku
    const naRypadlo = !S.goals.rypadlo && G.count('soucastky') < 2;
    const zdeByt = F ? F.room(me.x, me.z)?.flat : undefined;
    for (const b of L.boxes) {
      const d = D(b.x + b.w / 2 - 0.5, b.z + b.d / 2 - 0.5);
      if (d > (F ? 12 : 13)) continue;
      const own = G.isStore(b);
      if (F && !(b.room != null && G.visRooms.has(b.room))) continue;
      // z chodby je vidět jen to, na co hráč opravdu dohlédne
      if (!(F && (own || F.rooms[b.room!]?.flat === zdeByt)) && !G.vis[L.i(b.x, b.z)] && !G.boxTiles(b).some(t => G.vis[L.i(...t)])) continue;
      const e = G.empty(b),
        tip = !own && tipVe(G, b);
      if (e && !tip) {
        // starý sporák nebo lednička doma nejsou sklad, ale součástky
        const stary = own && SPOTREBICE.has(b.kind as string);
        if (own && !stary && !stored && d < 7) {
          stored = true;
          o.push({ k: 'b' + b.id, p: mid(b), ic: 'crate', c: 'e', l: 'Sklad', f: () => this.bag('sklad') });
        } else if (d < (own ? (stary ? 7 : 2) : 4.5) && G.scrap(b))
          o.push({
            k: 'x' + b.id,
            p: mid(b),
            ic: 'hammer',
            c: stary ? (naRypadlo ? 'p l' : 'l') : 'e s' + (d < 2.6 ? ' l' : ''),
            l: 'Rozebrat',
            f: () => G.takeApart(b)
          });
        continue;
      }
      const body = b.id.startsWith('u:') || b.id.startsWith('pytel'),
        jeHrob = (b.kind as string) === 'hrob',
        // vykopaný hrob, ve kterém něco zůstalo, je dál k prohledání
        hrob = jeHrob && !G.opened(b);
      // hřbitov není skladiště: nabídne se jen hrob, u kterého hráč stojí
      if (jeHrob && d > 3.2) continue;
      // z hromady venku se nabírá znovu a znovu, druhou značku nepotřebuje
      if (!G.floor && VENKU_D[b.kind as string] && !jeHrob && (b.kind as string) !== 'hlidkova_vez') continue;
      o.push({
        k: 'b' + b.id,
        p: mid(b),
        ic: tip ? 'crate' : body ? 'bag' : hrob ? 'hrob' : G.opened(b) ? 'crate' : b.tbl === 'trezor' ? 'safe' : 'search',
        c: tip ? 'p l' : body ? 'p' : hrob ? 'e s l' : jeHrob ? 's' : '',
        l: b.cs,
        f: r => G.search(b, r)
      });
    }
    // jedna značka u toho nejlepšího, co je na dosah; když je toho víc, vybírá se v okénku
    const odn = kOdneseni(G as any),
      b0 = odn[0];
    if (b0)
      o.push({
        k: 'odn' + b0.id,
        p: [b0.x + b0.w / 2, y + Math.min(b0.h || 0.8, 1.5) + 1, b0.z + b0.d / 2],
        ic: 'presun',
        c: 'e s',
        l: 'Odnést domů: ' + b0.cs + (odn.length > 1 ? ` a další (${odn.length - 1})` : ''),
        f: () => odnestPop(this)
      });
    for (const b of G.kRozebrani())
      o.push({
        k: 'x' + b.id,
        p: mid(b),
        ic: 'hammer',
        c: 'e s',
        l: (b.kind as string) === 'sut' ? 'Odklidit suť' : 'Rozebrat: ' + b.cs,
        f: () => G.takeApart(b)
      });
    for (const u of G.units) {
      // kdo právě odchází, s tím už řeč není
      if (!u.vis || u.st === 'mrtvy' || D(u.x, u.z) > 16 || (u.side === 'npc' && !u.npc)) continue;
      const h: [number, number, number] = [u.px, u.y + 2.35, u.pz];
      if (u.side === 'npc')
        o.push({
          k: 'u' + u.id,
          p: h,
          ic: mluviHlas(u) ? 'radio' : u.npc?.trader ? 'scales' : 'talk',
          c: 'p l',
          l: mluviHlas(u)
            ? kdoTo(u)
            : u.npc?.trader
              ? u.npc.f
                ? 'Obchodnice'
                : 'Obchodník'
              : u.cin === 'spi'
                ? 'Spí'
                : u.npc?.known
                  ? jmeno(u.npc)
                  : '',
          f: () => (smiVic(this, u) ? nadPop(this, u) : G.talk(u))
        });
      else if (u.side === 'druh') {
        if (D(u.x, u.z) < 5) o.push({ k: 'u' + u.id, p: h, ic: 'talk', c: 'e', l: (u.crew?.name || u.npc?.name)?.split(' ')[0], f: () => G.talk(u) });
      } else if (u.a.look.kind === 'najemnik' && !u.angry) {
        // značka zůstane, dokud soused stojí poblíž: pozdravit jde i pozdě a kdo už pozdravil, ten s ním prohodí slovo
        if (D(u.x, u.z) < 8)
          o.push(
            jeDomovnik(u)
              ? { k: 'u' + u.id, p: h, ic: 'keys', c: 't', l: 'Domovník', f: () => soused(this, u) }
              : umim.uspany(u)
                ? { k: 'u' + u.id, p: h, ic: 'sleep', c: 'e', l: 'Spí', f: () => soused(this, u) }
                : { k: 'u' + u.id, p: h, ic: 'talk', c: G.zdravil(u) ? 'e' : 't', l: G.zdravil(u) ? '' : 'Pozdravit', f: () => soused(this, u) }
          );
      } else
        o.push({
          k: 'u' + u.id,
          p: [u.px, u.y + (u.a.look.kind === 'clovek' || u.a.look.kind === 'najemnik' ? 2.35 : 1.4), u.pz],
          ic: 'swords',
          c: 'x l' + (u.elite ? ' el' : ''),
          l: (u.spi || 0) > S.t ? 'Spí' : u.name || u.foe?.cs,
          f: () => (smiVic(this, u) ? nadPop(this, u) : napadni(G as any, u))
        });
    }
    for (const q of G.floor ? lideKolem(G as any, 9) : []) {
      const D0 = q.sl && SLUZBY[q.sl],
        jde = D0 && !q.hotovo;
      o.push({
        k: 'pv' + q.id,
        p: [q.x, q.y, q.z],
        ic: jde ? D0.ic : 'talk',
        c: jde ? 'l' : q.mluvil ? 'e s' : 's',
        l: jde ? q.l || D0.cs : q.cs,
        f: () => (jde ? void sluzba(G as any, q.sl!, q.id) : oslov(G as any, q.id))
      });
    }
    for (const q of G.skryte)
      if (q.vidi && D(q.x, q.z) < 9)
        o.push({
          k: 'past' + q.id,
          p: [q.x + 0.5, y + 0.7, q.z + 0.5],
          ic: 'trap',
          c: 'x',
          l: 'Zneškodnit ' + sance(umim.sancePast(), 'past').p + ' %',
          f: () => umim.zneskodni(G, q)
        });
    if (c.pasti?.length)
      for (const q of umim.mojePast(G))
        if (D(q.x, q.z) < 5)
          o.push({
            k: 'mpast' + q.x + ',' + q.z,
            p: [q.x + 0.5, y + 0.6, q.z + 0.5],
            ic: 'trap',
            c: 'e',
            l: 'Sebrat',
            f: () => umim.seberPast(G, q)
          });
    const zed = D(G.me.x, G.me.z) < 1 && G.mode === 'volno' && !G.me.path.length ? umim.stena(G) : null;
    if (zed)
      o.push({
        k: zed.k,
        p: [zed.x + (zed.side === 'N' ? 0.5 : 0), y + 1.3, zed.z + (zed.side === 'W' ? 0.5 : 0)],
        ic: 'hammer',
        c: 'e',
        l: 'Probourat',
        f: () => umim.probourej(G, zed)
      });
    if (F) {
      const rm = G.room(),
        st = rm?.type === 'schody',
        dk = bytDomovnika(G, F.b.id, F.sec),
        // byty, o kterých hráč slyšel nebo je má v úkolu: dveře i schody k nim svítí
        tipy = cile(G)
          .map(t => ({ ...t, q: t.k.split('/').map(Number) }))
          .filter(t => t.q[0] === F.b.id && t.q[1] === F.sec);
      for (const d of L.doors) {
        if (d.kind !== 'byt') continue;
        const dd = D(d.x, d.z);
        if (dd > 9 || (!st && rm?.flat !== d.flat)) continue;
        const mine = c.own.includes(fk(F.b.id, F.sec, F.f, d.flat)),
          cil = mine ? undefined : tipy.find(t => t.q[2] === F.f && t.q[3] === d.flat),
          dmv = !mine && dk === fk(F.b.id, F.sec, F.f, d.flat),
          p: [number, number, number] = d.side === 'N' ? [d.x + 0.5, y + 1.5, d.z] : [d.x, y + 1.5, d.z + 0.5];
        if (d.brick) {
          o.push({ k: 'd' + d.id, p, ic: 'brick', c: 'e d', l: 'Zazděno', f: r => G.atDoor(d, r) });
          continue;
        }
        o.push({
          k: 'd' + d.id,
          p,
          ic: mine ? 'home' : cil ? cil.ic : dmv ? 'keys' : d.lock && !d.open ? 'zamek' : 'door',
          c: 'd ' + (mine || cil || dmv ? 'p' : d.open ? 'e' : '') + (st || cil ? ' l' : ''),
          l: mine
            ? 'Doma'
            : `Byt ${d.no ?? F.flat(d.flat)?.no ?? ''}` + (cil ? ' · ' + CIL_CS[cil.t] : dmv ? ' · domovník' : d.open ? ' · zavřít' : ''),
          f: r => G.atDoor(d, r)
        });
      }
      const top = (F.b.top?.[F.sec] ?? F.b.floors) - 1;
      if (F.up && F.f < top && (st || D(...F.up.at) < 9)) {
        const t = F.up.tiles[0] || F.up.at;
        o.push({
          k: 'up',
          p: [t[0] + 0.5, y + (F.podesta?.up ? F.podesta.up.P + 0.35 : 1.7), t[1] + 0.5],
          ic: 'up',
          c: tipy.some(t => t.q[2] > F.f) ? 'p l' : 'l',
          l:
            F.b.podz && F.f === -2
              ? `Nahoru do sklepa, ${F.b.id === G.c.base.b ? 'tvůj dům' : jmenoDomu(F.b).toLowerCase()}`
              : schodyKam(F.f + 1, F.f),
          f: r => G.act(F.up!.at, false, () => G.stairs(true), r)
        });
      }
      // v hale: nad strojem to, co zrovna vyrábí
      if (F.hala?.stroje.length) {
        const m = F.hala.stroje.filter(q => q.room === rm?.id).sort((a, b) => D(a.x, a.z) - D(b.x, b.z))[0],
          h = F.o.hala!.h as Hala,
          R = G.yard.halaRec(h),
          stav = G.yard.stavHaly(F.b.id + '/' + F.sec, h);
        if (m)
          o.push({
            k: 'hala' + m.room,
            p: [m.x, y + 1.9, m.z],
            ic: 'hala',
            c: stav === 'jede' ? 'e l' : 'p l',
            l: !R
              ? 'Vybrat, co vyrábět'
              : stav === 'jede'
                ? it(R.out).cs
                : stav.startsWith('ceka')
                  ? (setri(G.c, stav.slice(5)) ? 'Šetří ' : 'Chybí ') + it(stav.slice(5)).cs.toLowerCase()
                  : 'Hala stojí',
            f: () => halaOkno(this as any, F.b.id + '/' + F.sec)
          });
      }
      // opravený výtah jde přivolat odkudkoliv; rozbitý se spravuje dole u vchodu
      if (F.o.vytah) {
        const v = F.puts.find(p => p.k === 'vytah');
        if (v)
          o.push({
            k: 'vytah',
            p: [v.x, y + 2.2, v.z],
            ic: 'up',
            c: 'p l',
            l: 'Výtah',
            f: r => G.act([Math.floor(v.x), Math.floor(v.z)], false, () => vytahPop(this), r)
          });
      }
      // k sobě domů jedním klikem z kteréhokoliv patra
      const zb = G.c.base,
        sch = F.f < zb.floor ? F.up : F.down;
      if (sch && F.b.id === zb.b && F.sec === zb.sec && F.f !== zb.floor) {
        const t = sch.tiles[0] || sch.at;
        o.push({
          k: 'domu',
          // cestou dolů je pod schody ještě „Ven“, tak sedí nad nimi; z očí musí viset na schodech, vedle nich už je zeď
          p:
            sch === F.up
              ? Z.on
                ? [t[0] + 0.5, y + (F.podesta?.up ? F.podesta.up.P + 0.35 : 1.7) - 0.75, t[1] + 0.5]
                : [t[0] + 1.6, y + 1.1, t[1] + 1.6]
              : [t[0] + 0.5, y + 2, t[1] + 0.5],
          ic: 'home',
          c: 'p l',
          l: doBytu(G.c),
          f: r => domuPak(G as any, () => {}, r)
        });
      }
      if (F.down) {
        const t = F.down.tiles[0] || F.down.at;
        o.push({
          k: 'dn',
          p: [t[0] + 0.5, y + 0.9, t[1] + 0.5],
          ic: 'dolu',
          c: tipy.some(t => t.q[2] < F.f) ? 'p l' : 'l',
          l: F.b.podz && F.f === -1 ? `Dolů: ${DRUHY_P[F.b.podz.d].cs}` : schodyKam(F.f - 1, F.f),
          f: r => G.act(F.down!.at, false, () => G.stairs(false), r)
        });
        // z prvního patra je „Přízemí“ stejně blízko
        if (F.f > 1 || (F.f > 0 && G.mujVchod()))
          o.push({
            k: 'ven',
            p: Z.on ? [t[0] + 0.5, y + 0.3, t[1] + 0.5] : [t[0] + 1.6, y + 0.3, t[1] + 1.6],
            ic: 'exit',
            c: 'l',
            l: 'Ven',
            f: r => G.ven(r)
          });
      }
      // za jízdy se nevystupuje, tak se to ani nenabízí
      if (F.exit && !jedeVlak())
        o.push({
          k: 'ex',
          p: [F.exit[0][0] + 0.5, y + 1.3, F.exit[0][1] + 0.5],
          ic: 'exit',
          c: 'l',
          l: naVlaku() ? 'Vystoupit' : 'Ven',
          f: r => G.act(F.exit![1] || F.exit![0], false, () => G.exit(), r)
        });
      const poj = F.pojistky;
      if (F.f === 0 && F.exit && !G.isHome())
        o.push({
          k: 'vch',
          p: poj
            ? [poj.x + (poj.s === 'W' ? 0.14 : poj.s === 'E' ? 0.86 : 0.5), y + 1.4, poj.z + (poj.s === 'N' ? 0.14 : poj.s === 'S' ? 0.86 : 0.5)]
            : [F.exit[1][0] - 0.5, y + 1.2, F.exit[1][1] - 0.5],
          ic: 'keys',
          c: 'p',
          l: 'Vchod',
          f: r => G.act(F.exit![1], false, () => vchodPop(this), r)
        });
      if (F.f === 0 && F.exit && G.rule('darek') && !G.house(F.b.id, F.sec).gift)
        o.push({
          k: 'gift',
          p: [F.exit[1][0] + (F.side ? -0.5 : 1.5), y + 1, F.exit[1][1] - 0.5],
          ic: 'gift',
          c: 'p l',
          l: 'Nechat dárek',
          f: () => G.gift()
        });
      for (const p of F.puts)
        if ((p.k as string) === 'nastenka' && !p.broken && (p.room === rm?.id || G.visRooms.has(p.room)))
          o.push({
            k: 'nas' + p.x + ',' + p.z,
            p: [p.x, y + 1.9, p.z],
            ic: 'quest',
            c: naNastence(F) ? 'p l' : '',
            l: 'Nástěnka',
            f: r => G.act(dlazdiceVeci(p), true, () => (naNastence(F) ? this.board() : this.toast(vyhlaska(F, p), 'note')), r)
          });
      if (G.isHome()) {
        // doma jednou za byt, ve vlaku jednou za vagon: každý vůz má svoje postele i stoly
        const uz = new Set<string>(),
          jednou = (co: string, p: { room: number }) => {
            const kl = naVlaku() ? co + p.room : co;
            return uz.has(kl) ? '' : (uz.add(kl), kl);
          };
        const vagon = naVlaku() ? new Set<number>() : null,
          kamnaV = vByte(G as any, 'kamna');
        let kl = '';
        for (const p of F.puts) {
          if (F.rooms[p.room]?.flat !== rm?.flat && !G.visRooms.has(p.room)) continue;
          const P: [number, number, number] = [p.x, y + 1.5, p.z],
            k = p.k as string;
          if (k === 'kamna' && G.c.stations.kamna && kamnaV !== undefined && F.rooms[p.room]?.flat !== kamnaV)
            // hřeje se a vaří u těch, která si hráč postavil; tyhle jsou studené, dokud sem ty svoje nepřestěhuje
            o.push({
              k: 'kamna' + p.x + ',' + p.z,
              p: P,
              ic: 'hand',
              c: '',
              l: 'Přestěhovat sem kamna',
              f: () => G.act(dlazdiceVeci(p), true, () => this.base('stavba'))
            });
          else if (k === 'kamna' && !G.c.stations.kamna)
            o.push({
              k: 'kamna' + p.x + ',' + p.z,
              p: P,
              ic: 'fire',
              c: 'p l',
              l: 'Spravit kamna',
              f: () => G.act(dlazdiceVeci(p), true, () => this.base('stavba'))
            });
          else if (k === 'kamna')
            (o.push({
              k: 'kamna' + p.x + ',' + p.z,
              p: P,
              ic: 'fire',
              c: 'p',
              l: 'Ohřát se',
              f: () => G.act(dlazdiceVeci(p), true, () => G.warmUp())
            }),
              o.push({
                k: 'hrnec' + p.x + ',' + p.z,
                p: [p.x, y + 1.1, p.z],
                ic: 'kotlik',
                c: '',
                l: 'Vařit',
                f: () => G.act(dlazdiceVeci(p), true, () => this.hrnec())
              }));
          // kuchyň v jídelním voze: vaří se na ní stejně jako na kamnech
          else if (k === 'linka' && naVlaku())
            o.push({
              k: 'hrnec' + p.x + ',' + p.z,
              p: P,
              ic: 'kotlik',
              c: '',
              l: 'Vařit',
              f: () => G.act(dlazdiceVeci(p), true, () => this.hrnec())
            });
          else if (jeLuzko(k)) {
            // shora jedna značka za byt nebo vůz, z očí u každého lůžka, na které se dá lehnout
            const hlavni = kdeSpat(G, p.room) === p;
            if (!hlavni && (!Z.on || p.broken || obsazeno(G, p))) continue;
            if ((kl = hlavni ? jednou('bed', p) : 'bed:' + p.x + ',' + p.z))
              o.push({ k: kl, p: P, ic: 'bed', c: '', l: 'Spát', f: () => G.act(dlazdiceVeci(p), true, () => this.rest()) });
          } else if (k === 'televize' && !p.broken && !naVlaku()) {
            o.push({
              k: 'tv' + p.x + ',' + p.z,
              p: P,
              ic: 'tv',
              c: '',
              l: p.on ? 'Vypnout' : 'Zapnout',
              f: () => G.act(dlazdiceVeci(p), true, () => prepniTelevizi(G as any, !p.on, p))
            });
          } else if (
            STOLKY.has(k) &&
            spoluhraci(G as any).length &&
            // na šachovém stolku se hrají šachy; karty na něm, jen když doma jiný stůl není
            !(
              k === 'sachy_stolek' &&
              F.puts.some(q => q.k !== p.k && STOLKY.has(q.k as string) && (naVlaku() ? q.room === p.room : F.rooms[q.room]?.flat === rm?.flat))
            )
          ) {
            if ((kl = jednou('karty', p)))
              o.push({
                k: kl,
                p: [p.x, y + (k === 'sachy_stolek' ? 2 : 1.25), p.z],
                ic: 'karty',
                c: '',
                l: 'Karty',
                f: () => G.act(dlazdiceVeci(p), true, () => karty(this as any))
              });
          } else if (k === 'ponk') (kl = jednou('ponk', p)) && o.push({ k: kl, p: P, ic: 'hammer', c: '', l: 'Dílna', f: () => this.dilna() });
          else if (k === 'siciak' && G.c.stations.sici)
            (kl = jednou('sici', p)) && o.push({ k: kl, p: P, ic: 'sicistroj', c: '', l: 'Šít', f: () => this.dilna('vyrob', undefined, 'sici') });
          else if (k === 'lekar' && G.c.stations.lekar)
            (kl = jednou('lek', p)) &&
              o.push({
                k: kl,
                p: P,
                ic: 'plus',
                c: '',
                l: 'Ošetřovna',
                f: () => G.act(dlazdiceVeci(p), true, () => this.dilna('vyrob', undefined, 'lekar'))
              });
          else if (k === 'zbrojnice' && G.c.stations.zbrojnice)
            o.push({
              k: 'zbr' + p.x + ',' + p.z,
              p: P,
              ic: 'gun',
              c: '',
              l: 'Zbrojnice',
              f: () => G.act(dlazdiceVeci(p), true, () => this.dilna('vyrob', undefined, 'zbrojnice'))
            });
          else if (vagon && !vagon.has(p.room) && (k === 'regal' || k === 'nadrz_vuz')) {
            // nákladní vůz a cisterna: jedna ikona na vagon otevře náklad
            vagon.add(p.room);
            o.push({
              k: 'nak' + p.x + ',' + p.z,
              p: P,
              ic: k === 'regal' ? 'crate' : 'fuel',
              c: '',
              l: 'Náklad',
              f: () => G.act(dlazdiceVeci(p), true, () => this.naklad(vlakJa()!.id))
            });
          } else if (vagon && !vagon.has(p.room) && k === 'vana') {
            vagon.add(p.room);
            o.push({
              k: 'vana',
              p: P,
              ic: 'water',
              c: dnes('koupel') ? 'l' : 'p',
              l: 'Vykoupat se',
              f: () => G.act(dlazdiceVeci(p), true, () => koupel(G as any))
            });
          } else if (k === 'vysilacka') o.push({ k: 'vys', p: P, ic: 'radio', c: '', l: 'Rádio', f: () => this.radio() });
          else if (k === 'prijimac')
            o.push({
              k: 'pri' + p.x + ',' + p.z,
              p: [p.x, y + 1.35, p.z],
              ic: 'radio',
              c: noveHlasy() && !uvodTicho() ? 'p' : '',
              l: 'Rádio',
              f: () => G.act(dlazdiceVeci(p), true, () => this.radio())
            });
          else if (k === 'svicka' && !p.on)
            o.push({ k: 'svi', p: P, ic: 'svicka', c: '', l: 'Zapálit', f: () => G.act(dlazdiceVeci(p), true, () => void zapalSvicku(G as any)) });
        }
      }
      const vyd = vydaniTu(G as any);
      if (vyd)
        o.push({
          k: 'vyd',
          p: [vyd.p[0], y + 1.4, vyd.p[1]],
          ic: vyd.ic,
          c: 'p l',
          l: vyd.l,
          f: r => G.act([Math.floor(vyd.p[0]), Math.floor(vyd.p[1])], true, vyd.f, r)
        });
      for (const q of uVeciTu(G as any))
        o.push({
          k: 'uv' + q.p.k,
          p: [q.p.x, y + 1.5, q.p.z],
          ic: q.ic,
          c: q.jde ? 'p l' : 'e',
          l: q.cs,
          f: r => G.act(dlazdiceVeci(q.p), true, () => q.f(G as any), r)
        });
      for (const v of vPokoji(G))
        o.push({
          k: 'w' + v.i,
          p: [v.p.x, y + Math.min(2, Math.max(1.3, PROPS[v.p.k].h * 0.7 + 0.5)), v.p.z],
          ic: v.d.ic,
          // lavice jen naznačit, hra a telefon mají být v pokoji vidět
          c: /lavic/.test(v.p.k) ? 'e' : '',
          l: v.d.cs,
          f: r => G.act(dlazdiceVeci(v.p), true, () => void pouzijUvnitr(G, v.i), r)
        });
      const jde = rm?.flat && !G.isHome() ? G.canSettle(F.b.id, F.sec, F.f, rm.flat) : '',
        vadi = jde === 'Někdo tu je' ? kdoVadi(G, rm!.flat) : null;
      if (jde === 'ok' || vadi) {
        // žárovka visí v největším pokoji, na který je zrovna vidět; když tu ještě někdo je, řekne kdo
        const r = F.rooms.filter(q => q.flat === rm!.flat && G.visRooms.has(q.id)).sort((a, b) => b.cells.length - a.cells.length)[0];
        if (r)
          o.push({
            k: 'set',
            p: [(r.x0 + r.x1) / 2 + 0.5, y + 2.2, (r.z0 + r.z1) / 2 + 0.5],
            ic: 'bulb',
            c: vadi ? 'l' : 'p l',
            l: vadi ? vadi.cs : domov() ? 'Založit osadu' : 'Zabydlet se',
            f: () => (vadi ? vadi.jdi() : this.settle(rm!.flat))
          });
      }
    } else {
      const vch = cilePodleVchodu(G);
      for (const e of G.city.entries) {
        const d = D(...e.out);
        if (d > 24) continue;
        const home = e.b === c.base.b && e.sec === c.base.sec,
          h = c.houses[hk(e.b, e.sec)],
          C = vch.get(e.b + '/' + e.sec),
          tip = C && napis(G, C);
        o.push({
          k: 'e' + e.b + '/' + e.sec,
          p: [e.out[0] + 0.5 - (e.side === 'W' ? 1 : 0), 2.1, e.out[1] + 0.5 - (e.side === 'N' ? 1 : 0)],
          ic: home ? 'home' : tip ? tip.ic : h?.mine ? 'flag' : h && h.klid < 30 ? 'skull' : 'door',
          c: 'd ' + (home || h?.mine || tip ? 'p l' : h && h.klid < 30 ? 'x l' : d < 9 ? 'l' : ''),
          l: home ? doBytu(c) : tip ? tip.l : obytny(G.city.blds[e.b]) ? `Vchod ${e.sec + 1}` : jmenoDomu(G.city.blds[e.b]),
          f: r => {
            if (home) return domuPak(G as any, () => {}, r);
            this.vejdi(e, r);
          }
        });
      }
      const Y = G.yard,
        mez = G.chybiPas();
      if (mez.length) {
        const [x, z] = mez[mez.length >> 1];
        o.push({ k: 'mezera', p: [x + 0.5, 1, z + 0.5], ic: 'pas', c: 'p l', l: 'Chybí pás', f: () => this.yard() });
      }
      for (const h of Y.heaps)
        if (!G.rd && D(h.x + 1, h.z + 1) < 11)
          o.push({
            k: 'h' + h.x + ',' + h.z,
            p: [h.x + 1.5, 1.9, h.z + 1.5],
            ic: naHalde(h)?.ic || 'lopata',
            c: D(h.x + 1, h.z + 1) < 5 ? 'l' : '',
            l: naHalde(h)?.l || 'Kopat',
            f: () => G.dig(h)
          });
      // po nájezdu se neobíhá stroj po stroji: jedna značka spraví celý dvůr
      const RZ = Y.y.m.filter(m => m.hp <= 0 && !m.oh && D(m.x, m.z) <= 15);
      if (RZ.length > 2 && !G.rd) {
        const S0 = RZ.map(m => Y.mid(m)),
          px = S0.reduce((a, q) => a + q[0], 0) / S0.length,
          pz = S0.reduce((a, q) => a + q[1], 0) / S0.length;
        o.push({
          k: 'opravse',
          p: [px, 3.6, pz],
          ic: 'oprava',
          c: 'p l',
          l: 'Opravit vše: ' + G.rozbite().L.length,
          f: () => this.opravVse([px, 2.4, pz])
        });
      }
      for (const m of Y.y.m) {
        const d = D(m.x, m.z);
        if (d > 15 || (ZABRANY.has(m.k) && m.hp > 0)) continue;
        // rozbitý dvůr: všechno zastane jedna značka, jednotlivé klíče jen na dosah
        if (m.hp <= 0 && RZ.length > 2 && d > 4 && !(m.oh || 0)) continue;
        if ((m.oh || 0) > 0) {
          const [ox, oz] = Y.mid(m);
          o.push({ k: 'o' + m.id, p: [ox, 2.4, oz], ic: 'ohen', c: 'x l', l: 'Uhasit', f: run => G.hasit(m, run) });
          continue;
        }
        const bad = m.hp <= 0,
          r = Y.rt.get(m),
          [cx, cz] = Y.mid(m),
          warn = !bad && m.k === 'kulomet' && (m.am || 0) < 4,
          plno = !bad && m.k === 'sklad' ? Y.ucpano(m) : '';
        if (
          !bad &&
          !warn &&
          !m.po &&
          !(m.k === 'sklad' && r?.us === 'plno') &&
          (d > 7 || !r || r.us === 'jede' || ['sloup', 'reflektor', 'vez', 'delo', 'sirena', 'opravna', 'akumulator'].includes(m.k))
        )
          continue;
        o.push({
          k: 'm' + m.id,
          p: [cx, bad ? 1.7 : 2.3, cz],
          ic: bad ? 'oprava' : m.po ? POR[m.po].ic : warn ? 'kulomet' : plno ? 'crate' : 'gears',
          c: bad && RZ.length > 2 ? 'e' : bad || m.po || plno ? 'p l' : warn ? 'x' : 'e',
          l: bad
            ? G.can(Y.fixCost(m))
              ? 'Opravit'
              : 'Rozbité'
            : m.po
              ? POR[m.po].cs
              : warn
                ? 'Nabít'
                : plno
                  ? 'Plno: ' + it(plno).cs.toLowerCase()
                  : r && r.us !== 'jede'
                    ? `${Y.def(m.k).cs}: ${stavStroje(this, m)[0].replace(/^./, z => z.toLowerCase())}`
                    : Y.def(m.k).cs,
          f: run =>
            this.G.act(
              Y.cells(m),
              true,
              () => {
                G.me.face(cx - 0.5, cz - 0.5);
                if (m.po && !m.pd && m.hp > 0) G.porucha(m);
                else this.st.machine(m);
              },
              run
            )
        });
      }
      for (const p of G.city.props)
        if (p.k === 'nastenka' && D(p.x, p.z) < 16)
          o.push({
            k: 'nas' + p.x + ',' + p.z,
            p: [p.x, 2.5, p.z],
            ic: 'quest',
            c: 'p l',
            l: 'Nástěnka',
            f: r => G.act(G.around1(p.x, p.z), false, () => this.board(), r)
          });
      const od = G.vozy?.odst;
      if (od) {
        const [vx, vz] = G.vozy!.kraj(od, G.me.px, G.me.pz);
        if (D(vx, vz) < 9)
          o.push({
            k: 'odst',
            p: [vx, 3.4, vz],
            ic: 'vlak',
            c: 'p',
            l: od.videt > 1 ? 'Tvoje vagony' : 'Tvůj vagon',
            f: r =>
              G.act(
                od.cs.map(i => [i % G.lvl.w, Math.floor(i / G.lvl.w)] as P2),
                true,
                () => this.odstavene(),
                r
              )
          });
      }
      for (const v of G.vozy?.L.values() || [])
        // dlouhý vlak se bere od svého nejbližšího vozu, ne jen od prostředka
        if (D(v.x, v.z) < (v.vrak ? 9 : 13) || (v.cs.length > 60 && D(...G.vozy!.kraj(v, G.me.px, G.me.pz)) < 7)) {
          const [vx, vz] = Z.on && v.cs.length > 60 ? G.vozy!.kraj(v, G.me.px, G.me.pz) : [v.x, v.z];
          o.push({
            k: 'voz' + v.id,
            p: [vx, Math.min(3.4, DEF_AUTA[v.t].h + 0.7), vz],
            ic: AUT[v.t].ic,
            c: v.vrak ? 'e' : 'p',
            l: v.vrak ? 'Vrak' : S.auta?.find(a => a.id === v.id)?.jm || AUT[v.t].cs,
            f: r =>
              G.act(
                v.pl.map(i => [i % G.lvl.w, Math.floor(i / G.lvl.w)] as P2),
                true,
                () => this.auta(v.id),
                r
              )
          });
        }
      (G.city.trafo || []).forEach((i, n) => {
        const p = G.city.props[i];
        if (!p || D(p.x, p.z) > 17 || sviti()) return;
        const ok = !!((c.trafo || 0) & (1 << n)),
          jde = ok && D(p.x, p.z) < 12 && rozsv(G, S.city).jde;
        o.push({
          k: 'tr' + n,
          p: [p.x, 3.3, p.z],
          ic: jde ? 'bulb' : 'bolt',
          c: jde ? 'p l' : ok ? 'e' : 'p l',
          l: jde ? 'Hlavní vypínač' : ok ? 'Trafostanice' : 'Opravit trafo',
          f: r => G.act(dlazdice(p), true, () => this.trafo(n), r)
        });
      });
      // strom, na který se hráč podíval, značku dostane, i když je kolem věcí víc
      this.mir = vecNaMusce(this) ?? this.mir;
      for (const v of okolo(G, 7, this.mir)) {
        const h = PROPS[v.p.k].h;
        o.push({
          k: 'v' + v.i,
          p: [v.p.x, Math.min(3.2, Math.max(1.3, h * 0.7 + 0.5)), v.p.z],
          ic: v.d.ic,
          c: 'e',
          l: v.rada ? `Celou řadu (${v.rada.length})` : v.d.cs,
          n: v.rada?.length,
          f: r => G.act(dlazdice(v.p), true, () => void (v.rada ? sklidRadu(G, v.rada) : pouzijVenku(G, v.i)), r, trvaV(v.d))
        });
      }
      o.push(...znackyNadrazi(G as any, D), ...znackyLinky(G as any, D));
      if (G.city.oprava)
        o.push(
          ...znackyZast(this, D, (x, z, r) => {
            const L: P2[] = [];
            for (let a = -r; a <= r; a++)
              for (let b = -r; b <= r; b++) if (G.lvl.free(Math.floor(x) + a, Math.floor(z) + b)) L.push([Math.floor(x) + a, Math.floor(z) + b]);
            return L;
          })
        );
      // i dojitá stopa po sobě něco nechala: kdo k tomu přijde, dozví se, co s tím je
      if (S.sl || S.slz?.length)
        o.push(
          ...znackySlidy(this, D, (x, z, r) => {
            const L: P2[] = [];
            for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (G.lvl.free(x + a, z + b)) L.push([x + a, z + b]);
            return L;
          })
        );
      o.push(...(znackyKasym(G as any) as Mk[]));
      o.push(...(znackaVagonu(G as any, D) as Mk[]));
      const hz = znacka(G as any),
        hs = hz && G.city.spots.find(s => (s.t as string) === 'hlas');
      if (hz && hs && D(hs.x, hs.z) < 24)
        o.push({
          k: 'hlas',
          p: [hs.x + 0.5, 2.1, hs.z + 0.5],
          ic: hz.ic,
          c: hz.c,
          l: hz.l,
          f: r => G.act(G.around1(hs.x, hs.z), false, () => void otevriHlas(G as any), r)
        });
    }
    o.push(...znackyOhne(this, F ? y : 0));
    o.push(...(F ? pohDoma(this) : pohZnacky(this)));
    if (G.city.vyst && !F) o.push(...znackyVystavy(G as any));
    if (F?.b.kind === 'nadrazi') znackyKasy(this, o);
    return znackyKram(this, znackyPodz(this, znackyMetro(G as any, znackyUlice(G as any, znackyVez(G as any, uvodZnacky(G as any, o) as Mk[])))), D);
  }
  /** Místo z pohlednice: stará fotka přes dnešek a vlastní snímek. */
  pohled(id: string) {
    if (this.cur) this.close();
    void vyfotScena(this, id);
  }
  /** Lišta nájezdu: kdo přišel, kolik jich ještě zbývá a co už napáchali. */
  private najezd(): string {
    const r = this.G.rd;
    if (!r) return '';
    const D = TAHY[r.tah],
      L = r.foes.filter(u => u.st !== 'mrtvy'),
      kr = [...r.stolen.values()].reduce((a, b) => a + b, 0),
      R: string[] = [`zbývá=${L.length} z ${r.all}`];
    if (r.broke.length) R.push(`rozbili=${mn(r.broke.length, 'stroj', 'stroje', 'strojů')}=-1`);
    if (kr) R.push(`odnesli=${ks(kr)}=-1`);
    if (r.pan) R.unshift('posílá=' + jmenoPana(r.pan));
    if (r.stroj && r.nakl) R.push(`nakládají=${Math.min(100, Math.round(r.nakl * 4))} %=-1`);
    if (r.nese) R.push(`vedou s sebou=${r.nese.q.name}=-1`);
    // o tichých se zatím neví: kdo je uslyší, ten se podívá
    if (r.ticho)
      return `<div class="klid naj" data-tic="${D.ic}" data-tip="Někdo tu je|Psi mlčí a sklad je otevřený."><i style="width:100%;background:linear-gradient(#5a4a3a,#241c14)"></i><span>NĚKDO TU JE</span></div>`;
    return `<div class="klid naj" data-tic="${D.ic}" data-tip="${D.cs}|Chtějí ${D.chce}.|${R.join(';')}|Platí na ně: ${D.rada}."><i style="width:${(L.length / Math.max(1, r.all)) * 100}%;background:linear-gradient(#b83a2a,#661610)"></i><span>${
      L.length && L.every(u => u.raid?.flee) ? 'UTÍKAJÍ' : r.f === 'kouka' ? 'KOUKAJÍ' : 'NÁJEZD'
    } · ${D.cs} ${L.length}/${r.all}</span></div>${
      this.G.mode === 'volno' && L.length
        ? `<button class="tb donich" data-a="donich" ${TT('Do nich!', 'Rozběhneš se k nejbližšímu a začne boj.')}>${ic('swords')}Do nich! <kbd>mezera</kbd></button>`
        : ''
    }`;
  }
  /** Vlastní skříň, kterou už hráč vybral: bere se z ní celý sklad. */
  prazdna(b: Box) {
    return this.G.isStore(b) && this.G.empty(b);
  }
  /** Mezerník: napřed neprohledané krabice, pak lidé a dveře. Schody nebo postel, jen když u nich hráč stojí. */
  nejblizsi(): Mk | undefined {
    // z očí má přednost to, na co se hráč dívá
    const na = Z.on ? this.namireno : null;
    if (na?.zn) return na.zn;
    if (na?.b && this.prazdna(na.b))
      return { k: 'b' + na.b.id, p: [na.px, 0, na.pz], ic: 'crate', c: '', l: 'Sklad', f: r => void this.G.search(na.b!, r) };
    const me = this.G.me;
    let o: Mk | undefined,
      min = 12;
    for (const { m } of this.marks.values()) {
      const kdo = m.k[0] === 'u' && m.k !== 'up';
      if (m.c.includes('e') || (kdo && m.c.includes('x'))) continue;
      const d = Math.hypot(m.p[0] - me.px, m.p[2] - me.pz),
        v = d + (/^b(?!ed)/.test(m.k) ? 0 : kdo ? 1.5 : /^d(?!n|omu)/.test(m.k) ? 3 : d < 2.2 ? 5 : 99);
      if (v < min) {
        min = v;
        o = m;
      }
    }
    return o;
  }
  private place(dt: number) {
    this.tS -= dt;
    if (this.tS <= 0) {
      this.tS = 0.16;
      pohVedle(this);
      if (this.G.rd && !this.G.floor) this.set(this.R.dum, this.najezd());
      const L = this.scan(),
        seen = new Set<string>();
      for (const m of L) {
        seen.add(m.k);
        let r = this.marks.get(m.k);
        if (!r) {
          const n = el(`<button class="mk"><span></span><em></em></button>`);
          r = { e: n, m, x: 0, y: 0, w: 0, u: 0 };
          this.marks.set(m.k, r);
          const R0 = r;
          n.addEventListener('click', ev => {
            ev.stopPropagation();
            const now = performance.now(),
              run = (this.lastTap[1] === R0.m.k && now - this.lastTap[0] < 380) || (ev as MouseEvent).shiftKey;
            this.lastTap = [now, R0.m.k];
            audio.sfx('click', { vol: 0.5 });
            R0.m.f(run);
          });
          // pravé tlačítko doběhne, stejně jako na zemi
          n.addEventListener('contextmenu', ev => {
            ev.preventDefault();
            ev.stopPropagation();
            audio.sfx('click', { vol: 0.5 });
            R0.m.f(true);
          });
          this.mk.append(n);
        }
        r.m = m;
        const cls = 'mk ' + m.c;
        if (r.e.className.replace(/ (pod|pres|dal|mir)/g, '') !== cls) r.e.className = cls;
        this.set(
          r.e.children[0] as HTMLElement,
          m.ic === 'up' || m.ic === 'dolu' ? `<b style="font:17px 'Russo One'">${m.ic === 'up' ? '▲' : '▼'}</b>` : ic(m.ic)
        );
        const t = r.e.children[1] as HTMLElement;
        if (t.textContent !== (m.l || '')) {
          t.textContent = m.l || '';
          r.w = t.offsetWidth / 2 + 1;
        }
      }
      for (const [k, r] of this.marks)
        if (!seen.has(k)) {
          r.e.remove();
          this.marks.delete(k);
        }
      this.cover = [
        ...this.root.querySelectorAll(
          '.me, .clk, .mini, .mn-t, #pth button, #gl, #dum, #bar .nav, #bar .wp, #bar .tg, .fo .fc, .mt2>div, .cbb .cbx, .trn'
        )
      ]
        .map(obr)
        .filter(b => b.width > 4);
      if (Z.on) zaZdi(this);
    }
    if (Z.on) return znackyZOci(this);
    // každá značka drží místo i se svým popiskem
    const P: { l: number; r: number; t: number; b: number }[] = [],
      me = this.G.me,
      hla = this.kde(me.px, me.y + 1.85, me.pz),
      nohy = this.kde(me.px, me.y, me.pz);
    // místo si berou napřed ty důležité, drobné se jim vyhnou
    const jeMala = (r: { m: Mk }) => /^e\b/.test(r.m.c),
      V = [...this.marks.values()];
    for (const r of [...V.filter(r => !jeMala(r)), ...V.filter(jeMala)]) {
      const s = this.kde(...r.m.p),
        mala = jeMala(r),
        lem = / l\b/.test(' ' + r.m.c),
        [bok, nad, pod] = mala ? [10, 10, 10] : [Math.max(15, lem ? r.w : 0), 15, lem ? 28 : 15],
        /* na obsazeném místě uhne nejkratší cestou; kterou si vybrala minule, té se drží, ať neskáče */ uhni = (svisle: boolean) => {
          for (let i = 0; i < 8; i++) {
            const q = P.find(q => s.x - bok < q.r && s.x + bok > q.l && s.y - nad < q.b && s.y + pod > q.t);
            if (!q) return;
            const K = [
                [0, q.t - pod - s.y],
                [0, q.b + nad - s.y],
                [q.l - bok - s.x, 0],
                [q.r + bok - s.x, 0]
              ],
              cena = K.map(([a, b], n) => Math.abs(a) + Math.abs(b) * (n === 1 ? 1.4 : 1) - (n === r.u ? 9 : 0)),
              n = svisle ? (s.y > vh() / 2 ? 0 : 1) : cena.indexOf(Math.min(...cena));
            if (!svisle) r.u = n;
            s.x += K[n][0];
            s.y += K[n][1];
          }
        };
      let okraj = false;
      if (r.m.k === 'dn' || r.m.k === 'ex') {
        const sm = small(),
          y0 = s.y;
        s.x = Math.max(34, Math.min(vw() - 34, s.x));
        s.y = Math.max(sm ? 170 : 96, Math.min(vh() - (sm ? 190 : 130), s.y));
        okraj = s.y !== y0;
      }
      // velká značka nikdy nezakryje vlastní postavu: uhne jí nad hlavu
      if (!mala && Math.abs(s.x - nohy.x) < (nohy.y - hla.y) * 0.3 + 14 && s.y > hla.y - 14 && s.y < nohy.y - 8) s.y = hla.y - 20;
      const { x: x0, y: y0 } = s;
      uhni(okraj);
      const cov = this.cover.find(b => s.x > b.left - 13 && s.x < b.right + 13 && s.y > b.top - 13 && s.y < b.bottom + 13),
        imp = !!cov && lem && s.y < vh() + 60;
      if (cov && imp) s.y = cov.top > vh() / 2 ? cov.top - 30 : cov.bottom + 20;
      // značky odsunuté na okraj se srovnají nad sebe
      if (cov && imp) uhni(true);
      // u kraje obrazovky by značka byla uříznutá, tam ji zastane šipka
      // a drobná, která by musela daleko od své věci, se radši neukáže
      const hid = (!!cov && !imp) || s.x < 24 || s.x > vw() - 24 || (mala && Math.hypot(s.x - x0, s.y - y0) > 26);
      if (!hid) P.push({ l: s.x - bok, r: s.x + bok, t: s.y - nad, b: s.y + pod });
      r.x = s.x;
      r.y = s.y;
      r.e.classList.toggle('pod', hid);
      r.e.classList.toggle('dal', daleko(this, r.m.p));
      // malá značka přes vlastní postavu zprůhlední
      r.e.classList.toggle('pres', mala && s.y > hla.y - 8 && s.y < nohy.y + 4 && Math.abs(s.x - nohy.x) < (nohy.y - hla.y) * 0.3 + 10);
      r.e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`;
    }
  }
  /** x, z, ikona, barva, kolik jich tam je, co tam hráče čeká */ sipky: [number, number, string, string, number?, [string, string][]?][] = [];
  /** Klik na šipku na okraji: dojde tam. Domů i dovnitř, k cizím dveřím jen před ně. */
  private kSipce(i: number) {
    const G = this.G,
      s = this.sipky[i];
    // v boji ukáže, kde soupeř je: kamera se k němu posune a s prvním krokem se vrátí
    if (s && G.F) {
      const p = this.kde(s[0] + 0.5, 0.8, s[1] + 0.5),
        o = G.e.offset;
      o.set(
        clamp(o.x + (p.x - vw() / 2) * U.k, -innerWidth * 0.6, innerWidth * 0.6),
        clamp(o.y - (p.y - vh() / 2) * U.k, -innerHeight * 0.6, innerHeight * 0.6)
      );
      return;
    }
    if (!s || s[2] === 'skull' || G.mode !== 'volno' || G.lock) return;
    audio.sfx('click', { vol: 0.5 });
    const en = G.city.entries.find(e => e.out[0] === s[0] && e.out[1] === s[1]);
    if (s[2] === 'home') domuPak(G as any, () => {});
    else if (en) G.act(en.out, false, () => {}, spech(G));
    else G.act(G.around1(s[0], s[1]), false, () => {}, spech(G));
  }
  /** Šipky na okraji obrazovky: domů a k tipům. */
  private point() {
    const G = this.G,
      L: [number, number, string, string, number?, [string, string][]?][] = (this.sipky = []);
    if (!G.floor && G.mode === 'volno' && (!this.st.on || G.rd)) {
      const h = G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
      if (h) L.push([h.out[0], h.out[1], 'home', '#ffcf7a']);
      // tři nejbližší vchody, kde má hráč něco zařídit
      const kam: [number, number, string, string, number?, [string, string][]?][] = [];
      for (const [v, C] of cilePodleVchodu(G)) {
        const [b, s] = v.split('/').map(Number),
          e = G.city.entries.find(e => e.b === b && e.sec === s);
        if (e) kam.push([e.out[0], e.out[1], napis(G, C).ic, '#e2d5a8', undefined, radkyCilu(G, C)]);
      }
      const dal = (q: [number, number, ...any[]]) => Math.hypot(q[0] - G.me.x, q[1] - G.me.z);
      L.push(...kam.sort((a, b) => dal(a) - dal(b)).slice(0, 3));
      const sp = !S.stats.mluvil && uOhnu(G.city)[0];
      if (sp) L.push([sp.x, sp.z, 'fire', '#ff9a4a']);
      if (G.rd) {
        L.length = Math.min(L.length, 1);
        for (const u of [...G.rd.foes].sort((a, b) => a.dist(G.me) - b.dist(G.me))) {
          const g = L.find(l => l[2] === 'skull' && Math.hypot(l[0] - u.x, l[1] - u.z) < 9);
          if (g) g[4]!++;
          else L.push([u.x, u.z, 'skull', '#ff6a4a', 1]);
        }
      }
      // kdo hráče zahlédl a běží k němu
      else for (const u of G.units) if (u.honi > 0 && u.st !== 'mrtvy') L.unshift([u.x, u.z, 'skull', '#ff6a4a', 1]);
    }
    // v boji ke každému, kdo je mimo obrazovku
    if (G.F)
      for (const u of [...G.F.foes].sort((a, b) => a.dist(G.me) - b.dist(G.me))) {
        const g = L.find(l => Math.hypot(l[0] - u.x, l[1] - u.z) < 4);
        if (g) g[4]!++;
        else L.push([u.x, u.z, 'skull', '#ff6a4a', 1]);
      }
    const stoji: [number, number][] = [];
    this.ptr.forEach((p, i) => {
      const t = L[i];
      if (!t) {
        p.style.display = 'none';
        return;
      }
      const s = this.kde(t[0] + 0.5, 1, t[1] + 0.5),
        W = vw(),
        H = vh(),
        m = 46,
        top = small() ? 120 : 90,
        bot = small() ? 150 : 100;
      // co je vidět i se svou značkou, šipku nepotřebuje
      const znacka = [...this.marks.values()].some(
        r => !r.e.classList.contains('pod') && r.y > 24 && r.y < H - 60 && Math.hypot(r.x - s.x, r.y - s.y) < 70
      );
      if (znacka || (s.x > m && s.x < W - m && s.y > top && s.y < H - bot)) {
        p.style.display = 'none';
        return;
      }
      const cx = W / 2,
        cy = H / 2,
        dx = s.x - cx,
        dy = s.y - cy,
        k = Math.min((W / 2 - m) / Math.abs(dx || 1), (dy < 0 ? cy - top : H - bot - cy) / Math.abs(dy || 1));
      let x = cx + dx * k,
        y = cy + dy * k;
      // pod mapku, hodiny ani lístky s úkoly šipka nezaleze a dvě stejným směrem nestojí přes sebe: nejbližší volné místo
      const volno = (x: number, y: number) =>
        !this.cover.some(b => x > b.left - 28 && x < b.right + 28 && y > b.top - 34 && y < b.bottom + 28) &&
        !stoji.some(q => Math.abs(q[0] - x) < 46 && Math.abs(q[1] - y) < 46);
      if (!volno(x, y)) {
        const X = [x, ...this.cover.flatMap(b => [b.left - 30, b.right + 30]), ...stoji.flatMap(q => [q[0] - 50, q[0] + 50])],
          Y = [y, ...this.cover.flatMap(b => [b.top - 36, b.bottom + 32]), ...stoji.flatMap(q => [q[1] - 48, q[1] + 48])],
          [x0, y0] = [x, y];
        let min = Infinity;
        for (const a of X)
          for (const b of Y) {
            const d = Math.hypot(a - x0, b - y0);
            if (d < min && a >= m && a <= W - m && b >= m && b <= H - bot && volno(a, b)) [min, x, y] = [d, a, b];
          }
      }
      stoji.push([x, y]);
      p.style.display = '';
      p.dataset.k = t[2];
      p.style.color = t[3];
      p.style.transform = `translate(${x}px,${y}px)`;
      this.set(p.children[0] as HTMLElement, ic(t[2]));
      // u nepřátel jde o to kolik jich je, ne jak dlouho se k nim jde
      p.children[1].textContent =
        t[2] === 'skull'
          ? (t[4]! > 1 ? t[4] + '× ' : '') + (G.F ? Math.round(Math.hypot(t[0] - G.me.x, t[1] - G.me.z)) + ' m' : '')
          : (t[4]! > 1 ? t[4] + '× ' : '') + kolikTam(G, t[0], t[1]);
    });
  }
  // ——— mapka ———
  /** Plán města na plátno: jen to, co už hráč viděl. */
  drawPlan(k = 4): HTMLCanvasElement {
    const G = this.G,
      C = G.city,
      doz = has(S.inv, 'dozimetr') > 0,
      hx = G.floor ? -99 : G.me.x,
      hz = G.floor ? -99 : G.me.z,
      c = this.plan && this.plan.width === C.w * k ? this.plan : (this.plan = document.createElement('canvas'));
    c.width = C.w * k;
    c.height = C.h * k;
    const x = c.getContext('2d')!,
      M = G.view.mask,
      sp = C.splat,
      d = x.createImageData(C.w, C.h),
      p = d.data;
    for (let j = 0; j < C.h; j++)
      for (let i = 0; i < C.w; i++) {
        const n = j * C.w + i,
          kn = M[n * 4 + 1] / 255,
          q = sp.pole(i, j);
        if (doz && sp.d[q + 3] > 89 && (kn >= 0.1 || Math.hypot(i - hx, j - hz) < 34)) {
          p[n * 4] = 150;
          p[n * 4 + 1] = 160;
          p[n * 4 + 2] = 38;
          p[n * 4 + 3] = 235;
          continue;
        }
        if (kn < 0.1) continue;
        const as = sp.d[q] > 120,
          pa = sp.d[q + 1] > 90 || sp.d[q + 2] > 120,
          bu = sp.d[q + 3] > 100,
          s = C.lvl.solid[n];
        const col = bu ? [50, 44, 37] : as ? [150, 140, 112] : pa ? [128, 116, 88] : s ? [66, 66, 50] : [92, 88, 66];
        p[n * 4] = col[0];
        p[n * 4 + 1] = col[1];
        p[n * 4 + 2] = col[2];
        p[n * 4 + 3] = 235 * Math.min(1, kn * 1.2);
      }
    const t = document.createElement('canvas');
    t.width = C.w;
    t.height = C.h;
    t.getContext('2d')!.putImageData(d, 0, 0);
    x.imageSmoothingEnabled = true;
    x.drawImage(t, 0, 0, c.width, c.height);
    for (const b of C.blds) {
      const w = b.dir ? b.D : b.L,
        h = b.dir ? b.L : b.D;
      let v = 0;
      for (const [i, j] of [
        [b.x - 1, b.z - 1],
        [b.x + w, b.z - 1],
        [b.x - 1, b.z + h],
        [b.x + w, b.z + h],
        [b.x + w / 2, b.z + h],
        [b.x + w, b.z + h / 2]
      ])
        if (C.lvl.in(Math.floor(i), Math.floor(j)) && M[C.lvl.i(Math.floor(i), Math.floor(j)) * 4 + 1] > 60) v = 1;
      if (!v) continue;
      const own = b.tpl.some((_, s) => G.c.houses[hk(b.id, s)]?.mine),
        home = b.id === G.c.base.b;
      x.fillStyle = own || home ? '#7a5a24' : '#2a251c';
      x.strokeStyle = own || home ? '#ffcf7a' : '#c3b184';
      x.lineWidth = k * 0.4;
      x.fillRect(b.x * k, b.z * k, w * k, h * k);
      x.strokeRect(b.x * k, b.z * k, w * k, h * k);
      const n = b.tpl.length;
      if (n > 1)
        for (let s = 1; s < n; s++) {
          x.globalAlpha = 0.4;
          x.beginPath();
          if (b.dir) {
            x.moveTo(b.x * k, (b.z + (h * s) / n) * k);
            x.lineTo((b.x + w) * k, (b.z + (h * s) / n) * k);
          } else {
            x.moveTo((b.x + (w * s) / n) * k, b.z * k);
            x.lineTo((b.x + (w * s) / n) * k, (b.z + h) * k);
          }
          x.stroke();
          x.globalAlpha = 1;
        }
    }
    return c;
  }
  /** Chodí se právě volně, takže se dá dívat i vlastníma očima? V boji, při stavění a zařizování ne. */
  get jdouOci() {
    return this.G.mode !== 'boj' && !this.st.on && !this.zar.on;
  }
  /** Shora, nebo vlastníma očima; druhý stisk vrátí pohled šikmo. Místo pod kamerou, vybraný stroj i přiblížení zůstanou. V boji a při stavění se jen sklání kamera. */
  prepniShora(oci = false) {
    if (this.jdouOci) {
      const cil = oci ? 2 : 1;
      volby.shora = volby.shora === cil ? 0 : cil;
      // boj a stavění začnou šikmo, dokud si hráč neřekne jinak
      if (volby.shora === 2) ((volby.naklon = 0), this.mysOci?.vezmi());
    } else if (oci) return;
    else if (volby.shora === 2) volby.naklon = volby.naklon ? 0 : 1;
    else volby.shora = volby.shora ? 0 : 1;
    this.znackaShora();
    audio.sfx('click', { vol: 0.5 });
  }
  znackaShora() {
    const jde = !!this.G?.me && this.jdouOci,
      k = jde ? volby.shora || 0 : sklon();
    for (const b of this.root.querySelectorAll<HTMLElement>('.shr')) b.classList.toggle('on', k === 1);
    for (const b of this.root.querySelectorAll<HTMLElement>('.vlo')) {
      b.classList.toggle('on', k === 2);
      b.style.display = jde ? '' : 'none';
    }
  }
  private drawMini() {
    const G = this.G,
      c = this.mini,
      x = c.getContext('2d')!,
      n = c.width,
      k = 2.35;
    if (naVlaku()) {
      miniTrat(x, n);
      const r = G.room();
      this.set(this.R.mt, r?.type === 'w_tambur' && r.x0 < 10 ? 'Plošina' : (r && RT_CS[r.type]) || 'Vlak');
      return;
    }
    const me = G.floor ? G.city.entries.find(e => e.b === G.floor!.b.id && e.sec === G.floor!.sec)!.out : [G.me.px, G.me.pz];
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.fillStyle = '#15150f';
    x.fillRect(0, 0, n, n);
    x.setTransform(k, k * 0.62, -k, k * 0.62, n / 2 - (me[0] - me[1]) * k, n / 2 - (me[0] + me[1]) * k * 0.62);
    if (this.plan) x.drawImage(this.plan, 0, 0, G.city.w, G.city.h);
    x.setTransform(1, 0, 0, 1, 0, 0);
    const P = (a: number, b: number): [number, number] => [n / 2 + (a - me[0] - (b - me[1])) * k, n / 2 + (a - me[0] + (b - me[1])) * k * 0.62],
      dot = (a: number, b: number, col: string, r: number) => {
        const [u, v] = P(a, b),
          d = Math.hypot(u - n / 2, v - n / 2),
          m = n / 2 - 14,
          q = d > m ? m / d : 1;
        x.fillStyle = col;
        x.strokeStyle = '#000';
        x.lineWidth = 2;
        x.beginPath();
        x.arc(n / 2 + (u - n / 2) * q, n / 2 + (v - n / 2) * q, r, 0, 7);
        x.fill();
        x.stroke();
      };
    const h = G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
    if (h) dot(h.out[0], h.out[1], '#ffcf7a', 7);
    for (const v of cilePodleVchodu(G).keys()) {
      const [b, s] = v.split('/').map(Number),
        e = G.city.entries.find(e => e.b === b && e.sec === s);
      if (e) dot(...e.out, '#cfe0ff', 5);
    }
    if (!G.floor)
      for (const u of G.units) if ((u.vis || G.F?.foes.includes(u)) && u.st !== 'mrtvy') dot(u.px, u.pz, u.side === 'zly' ? '#e0503a' : '#9fd67a', 5);
    x.save();
    x.translate(n / 2, n / 2);
    const a = G.me.ry,
      vx = Math.sin(a) - Math.cos(a),
      vy = (Math.sin(a) + Math.cos(a)) * 0.62;
    x.rotate(Math.atan2(vy, vx));
    x.fillStyle = '#fff2c4';
    x.strokeStyle = '#000';
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(13, 0);
    x.lineTo(-8, 8);
    x.lineTo(-4, 0);
    x.lineTo(-8, -8);
    x.closePath();
    x.stroke();
    x.fill();
    x.restore();
    const F = G.floor;
    const r = F && G.room();
    this.set(
      this.R.mt,
      F
        ? mistoDole() || ((r && F.jmenoBytu(r.flat)) || (r && r.flat > 0 && jmenoMistnosti(r.type)) || jmenoDomu(F.b)) + ' · ' + jmenoPatra(F.f)
        : cityName(G.c.id)
    );
  }
  frame(dt: number) {
    const G = this.G;
    if (!G?.me) return;
    const zmena = this.dirty;
    if (zmena) this.draw();
    hlidejNahore(this.root, zmena);
    this.tip?.frame(dt);
    this.st.frame(dt);
    this.zar.frame(dt);
    ociFrame(this, dt, this.mysOci);
    uchoFrame(this, dt);
    plizObraz(this, dt);
    // mapa zakryje celou obrazovku, značky ani plánek pod ní nikdo nevidí
    const pod = this.cur === 'map' || this.cur === 'radio';
    if (!pod) {
      this.place(dt);
      this.point();
    }
    // co říká jeden, nesmí zakrýt, co říká druhý: novější bublina sedí nad starší
    const reci: [number, number, number][] = [];
    for (const f of this.fls) {
      f.t += dt;
      const k = f.t / f.d,
        s = this.kde(...f.p),
        vys = s.y - (1 - (1 - Math.min(1, k * 1.6)) ** 3) * 34;
      if (f.w) {
        const q = reci.filter(q => Math.abs(q[0] - s.x) < q[2] + f.w && Math.abs(q[1] - (vys - f.y)) < 27).sort((a, b) => a[1] - b[1])[0];
        if (q) f.y = vys - q[1] + 27;
        reci.push([s.x, vys - f.y, f.w]);
      }
      const sy = vys - f.y;
      f.e.style.transform = `translate(-50%,-50%) translate(${s.x}px,${sy}px) scale(${lerp(0.6, 1, Math.min(1, f.t * 9))})`;
      f.e.style.opacity = String(k > 0.75 ? (1 - k) * 4 : 1);
      if (k >= 1) f.e.remove();
    }
    this.fls = this.fls.filter(f => f.t < f.d);
    this.tM -= dt;
    if (this.tM <= 0 && !pod) {
      this.tM = 0.12;
      this.planT -= 0.12;
      if (this.planT <= 0 || !this.plan) {
        this.planT = G.floor ? 4 : 1.1;
        this.drawPlan();
      }
      this.drawMini();
      nocniHud(this);
    }
    if (G.F) {
      G.F.tick();
      for (const [u, e] of this.fms) {
        const s = this.kde(...u.head);
        e.style.transform = `translate(-50%,-100%) translate(${s.x}px,${s.y - 8}px)`;
        // koho nevidí, toho aspoň slyší: ucho a vzdálenost v místě, kde je
        e.style.display = G.F.foes.includes(u) ? '' : 'none';
        e.classList.toggle('tma', !u.vis);
        if (!u.vis) this.set(e.children[3] as HTMLElement, ic('ear') + `<b>${metru(u, G.me)} m</b>`);
      }
    }
  }
  krokVeTme(id: string, x: number, y: number, z: number, d: number, dal: number) {
    krokVeTme(this, id, x, y, z, d, dal);
  }
  // ——— boj ———
  combat(on: boolean) {
    boj(this, on);
  }
  /** Kde je bod světa na obrazovce, v jednotkách rozhraní. */
  kde(x: number, y: number, z: number) {
    const s = this.G.e.worldToScreen(x, y, z);
    s.x /= U.k;
    s.y /= U.k;
    return s;
  }
  setHtml(e: HTMLElement, v: string) {
    this.set(e, v);
  }
  // ——— malá okénka u věcí ———
  private pop(p: [number, number, number], html: string, k: string) {
    const e = el(`<div class="pop2 pl">${html}</div>`),
      s = this.kde(...p);
    if (this.cur === 'dead') return e;
    this.odsun(k);
    this.close();
    this.cur = k;
    this.wn.className = 'on';
    this.wn.append(e);
    this.fit(e, s);
    return e;
  }
  private fit(e: HTMLElement, s = (e as any)._s) {
    (e as any)._s = s;
    // u pravého okraje by se okénko smrsklo podle toho, kde zrovna stojí: měří se od levého kraje
    e.style.left = '0px';
    const W = vw(),
      H = vh(),
      // při stavění končí obrazovka nad řádkem s nápovědou
      stav = this.st.on || this.zar.on ? obr(document.querySelector('.sth') || document.querySelector('.stb')!).top : 0,
      bot = stav > 0 ? H - stav + 8 : small() ? 130 : 96,
      nad = small() ? 92 : 60;
    // vyšší než místo mezi ukazateli a lištou být nemůže, na malém displeji je smí zakrýt; co se nevejde, to se posouvá uvnitř
    e.style.maxHeight = Math.min(H - 16, Math.max(H - bot - nad, 440)) + 'px';
    const r = obr(e),
      dole = Math.max(8, H - r.height - bot),
      Y = (y: number) => clamp(y, Math.min(nad, dole), dole),
      me = this.G.me,
      vlevo = s.x - r.width - 40,
      // okénko nemá zakrýt postavu: když by na ni vpravo sedlo a vlevo ne, otevře se vlevo
      kryje = (x: number, w: number) => {
        const n = this.kde(me.px, me.y, me.pz),
          h = this.kde(me.px, me.y + 1.8, me.pz),
          t = Y(s.y - r.height / 2);
        return n.x > x - 16 && n.x < x + w + 16 && n.y > t - 8 && h.y < t + r.height + 8;
      };
    let x = s.x + 40,
      y = s.y - r.height / 2;
    if ((e as any)._l == null)
      (e as any)._l = !!me && vlevo > 8 && kryje(x, Math.max(r.width, 230)) && !kryje(s.x - 40 - Math.max(r.width, 230), Math.max(r.width, 230));
    if ((e as any)._l || x + r.width > W - 8) x = vlevo;
    if (x < 8) {
      x = (W - r.width) / 2;
      y = s.y + 50;
    }
    e.style.left = clamp(x, 6, Math.max(6, W - r.width - 6)) + 'px';
    e.style.top = Y(y) + 'px';
  }
  async loot(b: Box, L: St[], first: boolean) {
    const G = this.G,
      own = G.isStore(b),
      // do cizí skříně nebo hromádky se dá něco odložit; k mrtvému ne
      sem = !own && !b.id.startsWith('u:');
    if (own && !L.length && !first) return this.bag('sklad');
    const e = this.pop([b.x + b.w / 2, G.lvl.y + 1, b.z + b.d / 2], '', 'loot'),
      // místo pro věci, které se teprve objeví, je vidět od začátku: okénko se po otevření už nehne ani nezmění šířku
      draw = (n: number) =>
        // seznam zůstane odrolovaný tam, kde byl
        prekresli(
          e,
          `<h3>${ic(b.id.startsWith('u:') ? 'bag' : 'crate')}${b.cs}<small>${Math.round(kg())}/${maxKg()} kg</small></h3><div class="gr scr">${
            L.map((s, i) =>
              itm(s, i, i >= n ? 'ceka' : i === n - 1 && first ? 'pop' : '', shanim(G, s.i) ? `<span class="zk sh">${ic('note')}</span>` : '')
            ).join('') || `<div style="padding:12px 8px;font:16px 'PT Mono';color:var(--t3)">Prázdno.</div>`
          }</div>${
            L.length
              ? `<button class="bt g ${n < L.length ? 'ceka' : ''}" data-l="all" style="width:100%;margin-top:9px">${ic('hand')}Vzít vše<kbd>mezera</kbd></button>${L.some(s => s.n > 1) ? `<div class="kpr ${n < L.length ? 'ceka' : ''}">pravé tlačítko: jeden kus, drž a jedou další</div>` : ''}`
              : ''
          }${sem ? `<button class="tb" data-l="sem" style="width:100%;margin-top:6px;justify-content:center" data-tip="Dát sem svoje věci|Počkají tu na tebe. Místo najdeš na plánu města.">${ic('bag')}Dát sem něco</button>` : ''}`
        );
    e.classList.add('nal');
    const grab = (s: St, n = s.n) => {
      const lehky = kg() <= maxKg(),
        x = take(L, s, n);
      if (x) {
        add(S.inv, x);
        audio.sfx((s.q || 0) >= 2 ? 'loot_rare' : 'loot');
      }
      // ozve se jednou, když se přehoupne přes mez, ne u každé další věci
      if (lehky && kg() > maxKg()) this.toast('Od teď tě náklad zpomaluje', 'bag', -1);
      this.hud();
      G.checkGoals();
    };
    e.addEventListener('click', ev => {
      const t = ev.target as HTMLElement;
      ev.stopPropagation();
      if (t.closest('[data-l=sem]')) {
        this.close();
        G.save();
        return this.bag(undefined, { id: b.id, cs: b.cs, zem: b.id.startsWith('pytel|'), b });
      }
      if (t.closest('[data-l=all]')) {
        for (const s of [...L]) grab(s);
        this.close();
        G.vybrano(b);
        G.save();
        return;
      }
      const i = t.closest('.it') as HTMLElement;
      if (i) {
        const s = L[+i.dataset.k!];
        if (!s) return; // druhý klik téhož dvojkliku
        grab(s);
        first = false;
        if (!L.length) {
          this.close();
          G.vybrano(b);
          G.save();
        } else draw(L.length);
      }
    });
    // pravé tlačítko bere po jednom, ať se batoh nemusí přetížit celou hromádkou
    drz(
      e,
      ev => {
        const i = (ev.target as HTMLElement).closest('.it') as HTMLElement,
          s = i && L[+i.dataset.k!];
        if (!s) return null;
        this.tip?.hide();
        return n => {
          const m = L.includes(s) ? Math.min(n, s.n) : 0;
          if (!m) return 0;
          grab(s, m);
          first = false;
          if (L.length) draw(L.length);
          return m;
        };
      },
      m => {
        if (!m || !e.isConnected) return;
        if (L.length) return;
        this.close();
        G.vybrano(b);
        G.save();
      }
    );
    e.addEventListener('contextmenu', ev => ev.preventDefault());
    draw(first ? 0 : L.length);
    // teprve teď je jasné, jak je okénko velké a jestli by zakrylo postavu
    delete (e as any)._l;
    this.fit(e);
    const g = e.querySelector('.gr')!;
    // plná bedna je širší, ať se v ní míň roluje; šířka pak zůstane, i když věcí ubude
    if (g.scrollHeight > g.clientHeight + 1) {
      e.classList.add('vel');
      delete (e as any)._l;
      this.fit(e);
    }
    if (!first) return;
    for (let i = 1; i <= L.length; i++) {
      await wait(i === 1 ? 120 : 330);
      // kdo si mezitím něco vzal, má už všechno odkryté
      if (this.cur !== 'loot' || !e.isConnected || !first) return;
      draw(i);
      const s = L[i - 1];
      if (!s) return;
      const rare = (s.q || 0) >= 2 || it(s).q >= 2;
      audio.sfx(rare ? 'loot_rare' : 'loot');
      if (rare) G.e.flash = 0.12;
    }
    if (!L.length) {
      audio.sfx('close', { vol: 0.5 });
      setTimeout(() => {
        if (e.isConnected) this.close();
      }, 900);
    }
  }
  /** Co je slyšet za dveřmi. Bystřejší postava slyší víc. */
  hear(d: Door): [string, string] {
    const F = this.G.floor!,
      o = this.G.occ(F.b.id, F.sec, F.f, d.flat),
      r = rng(hash(d.id + 'ucho')),
      L = umim.zaDvermi(this.G, d),
      al = L.length > 0,
      // po zaklepání se ozve každý, kdo uvnitř je
      ok = r() * 100 < sluchDveri() || !!this.G.house(F.b.id, F.sec).rung?.[d.id];
    if (!ok) return ['search', 'nic neslyšíš'];
    if (!al) return ['quiet', 'ticho'];
    if (L.every(umim.uspany)) return ['sleep', 'někdo chrápe'];
    // televize hraje, jen když tam nějaká stojí a jde; jinak je slyšet člověk
    const tv = F.puts.some(p => p.k === 'televize' && p.on && !p.broken && F.rooms[p.room]?.flat === d.flat);
    return (
      (
        {
          najemnik: tv ? ['tv', 'hraje televize'] : ['people', 'někdo kašle'],
          najemnice: tv ? ['tv', 'hraje televize'] : ['people', 'cinkla lžička'],
          dva: tv ? ['tv', 'televize a kroky'] : ['people', 'tichý hovor'],
          domovnik: ['skull', 'těžké kroky'],
          lide: ['people', 'hlasy'],
          lupici: ['threat', 'šramot'],
          krysy: ['rat', 'škrábání'],
          psi: ['dog', 'vrčení'],
          marod: ['gun', 'cvakl závěr']
        } as any
      )[o] || ['quiet', 'ticho']
    );
  }
  door(d: Door, f: Flat) {
    dverePop(this, d, f);
  }
  trezor(b: Box) {
    trezorPop(this, b);
  }
  trafo(i: number) {
    trafoPop(this, i);
  }
  velkeStavby() {
    mocOkno(this, 'stavby');
  }
  rampa() {
    raketaOkno(this);
  }
  /** Celý dvůr najednou: co to bude stát a na co zrovna mám. */
  opravVse(kde: [number, number, number]) {
    const G = this.G,
      { L, c } = G.rozbite(),
      jde = L.some(m => G.can(G.yard!.fixCost(m))),
      e = this.pop(
        kde,
        `<h3>${ic('oprava')}Opravit dvůr</h3><div class="pp" style="padding:9px 11px;margin-bottom:8px">${this.cost(c)}<div style="font:14px 'PT Mono';margin-top:6px">${mn(L.length, 'stroj', 'stroje', 'strojů')}. Nejdřív ty úplně rozbité.</div></div><button class="bt g" style="width:100%" ${jde ? '' : 'disabled ' + TT('Chybí materiál', 'Na žádný z nich ho není dost.')}>${ic('oprava')}${G.can(c) ? 'Opravit všechno' : 'Opravit, na co stačí'}</button>`,
        'opravse'
      );
    e.querySelector('button')!.addEventListener('click', ev => {
      ev.stopPropagation();
      if ((ev.currentTarget as HTMLButtonElement).disabled) return;
      this.close();
      const n = G.fixVse();
      this.toast(n < L.length ? `Opraveno ${n} z ${L.length}, víc materiálu není` : 'Všechno opraveno', 'oprava', 1);
      this.hud();
    });
  }
  /** Co leží na dvoře, který k bytu patří. Bez šrotu se továrna rozjíždí těžko, tak ať to hráč ví předem. */
  private naDvore(b: number, sec: number) {
    const L = this.G.haldyU(b, sec, true),
      srot = L.some(h => h.k === 'halda_srot');
    return `<div class="nadv"><b>Na dvoře</b>${L.map(h => `<span ${TT(LOZ_CS[h.k], 'Dá se tu kopat a stavět rypadlo.', h.q > 1 ? [['bohaté', '×' + h.q]] : [])}>${im(KOPANI[h.k][0][0][0])}${h.n > 1 ? h.n + '×' : ''}</span>`).join('')}${
      srot ? '' : `<span class="ne" ${TT('Šrot tu není', 'Dělá se z něj ocel i součástky. Budeš ho sem muset vozit.')}>${im('srot')}</span>`
    }</div>`;
  }
  /** Zabydlet se: první místo je domov, každé další osada. */
  settle(n: number) {
    const G = this.G,
      F = G.floor,
      r = F?.rooms.filter(q => q.flat === n).sort((a, b) => b.cells.length - a.cells.length)[0];
    // klik na značku bytu, ze kterého hráč mezitím odešel
    if (!r) return;
    const c = G.flatCost(),
      osada = !!domov(),
      e = this.pop(
        [(r.x0 + r.x1) / 2, G.lvl.y + 1.5, (r.z0 + r.z1) / 2],
        `<h3>${ic(osada ? 'stan' : 'bulb')}${osada ? 'Založit osadu' : 'Zabydlet se tady'}</h3><div class="pp" style="padding:9px 11px;margin-bottom:8px">${this.cost(c, bezSverenych)}<div style="font:14px 'PT Mono';margin-top:6px">${osada ? 'Postel, sklad a dvůr. Povede ji správce' : 'Domov: postel, sklad, dvůr'} · 1,5 h</div>${this.naDvore(F.b.id, F.sec)}</div><button class="bt g" style="width:100%" ${G.mamNaByt() ? '' : 'disabled ' + TT('Chybí materiál', 'Červená čísla ještě musíš sehnat.')}>${ic('bulb')}Rozsvítit</button>${
          osada && daSeBydlet(S.city)
            ? `<button class="tb" data-sem style="width:100%;margin-top:7px" ${TT('Bydlet tady', 'Domov bude tady a začneš s tím, co máš s sebou. Z toho starého bude osada.')}>${ic('home')}Bydlet tady</button>`
            : ''
        }`,
        'settle'
      );
    e.querySelector('button')!.addEventListener('click', ev => {
      ev.stopPropagation();
      this.close();
      G.settle(n);
    });
    e.querySelector('[data-sem]')?.addEventListener('click', ev => {
      ev.stopPropagation();
      this.close();
      this.novyDomov(S.city, { b: F!.b.id, sec: F!.sec, floor: F!.f, flat: n });
    });
  }
  /** Klik na „Domovník: 4. patro“: o patro výš, a kdo už na jeho patře stojí, jde k jeho dveřím. */
  private kDomovnikovi() {
    const G = this.G,
      F = G.floor,
      k = F && bytDomovnika(G, F.b.id, F.sec);
    if (!F || !k || G.lock || G.mode !== 'volno') return;
    const [, , f, n] = k.split('/').map(Number),
      d = G.lvl.doors.find(q => q.kind === 'byt' && q.flat === n);
    audio.sfx('click');
    if (F.f < f && F.up) G.act(F.up.at, false, () => G.stairs(true));
    else if (d) G.atDoor(d);
  }
  rules(h: House, no: number, after?: () => void) {
    if (this.G.mode === 'konec') return;
    this.close();
    this.cur = 'rules';
    if (this.G.mode === 'volno') this.G.mode = 'okno';
    audio.sfx('clank', { vol: 0.6 });
    this.wn.className = 'on dim';
    const e = el(
      `<div style="text-align:center;pointer-events:auto"><h2 style="font-size:26px;color:var(--t1);margin-bottom:18px;text-shadow:0 2px 6px #000">DOMOVNÍ ŘÁD · ${(this.G.floor ? jmenoDomu(this.G.floor.b, this.G.floor.sec) : 'Dům ' + no).toUpperCase()}</h2><div class="sg big" style="justify-content:center;gap:16px;flex-wrap:wrap">${h.rules.map(r => `<div class="en">${ic(RULES[r].ic)}${RULES[r].cs}<small>${RULES[r].how}</small></div>`).join('')}</div><div class="mono" style="color:var(--t2);margin:20px 0 14px;font-size:17px">Dodržuj ho a nájemníci tě nechají být.</div><button class="bt" style="margin:0 auto;min-width:180px">Rozumím</button></div>`
    );
    this.wn.append(e);
    e.querySelector('button')!.addEventListener('click', () => this.close());
    // cesta pokračuje, ať se okno zavře jakkoli
    this.po = () => {
      if (h.rules.includes('zout') && S.boots) this.toast('Zuj se: tlačítko vpravo dole', 'slip');
      after?.();
    };
  }
}
/** „chybí 1× cihly, 2× drát“; co se na lístek nevejde, to se spočítá. */
const chybiCs = (C: [string, number][]) =>
  C.length
    ? 'chybí ' +
      C.slice(0, 2)
        .map(([i, n]) => `${n}× ${ITEMS[i].cs.toLowerCase()}`)
        .join(', ') +
      (C.length > 2 ? ` +${C.length - 2}` : '')
    : '';
const cap = (s: string) =>
  (({ ГАСТРОНОМ: 'Gastronom', ШКОЛА: 'Škola', ПОЛИКЛИНИКА: 'Poliklinika', КОТЕЛЬНАЯ: 'Kotelna', КИНО: 'Kino' }) as any)[s] ||
  s.charAt(0) + s.slice(1).toLowerCase();
export const cityName = (id: string) => CITIES.find(c => c.id === id)?.cs || misto(id)?.cs || id;
export { FOES, PNAMES, PORTRAITS, mod, val, weapon, cap };
