// Dvůr ve hře: opravy, kopání, úklid a noční nájezdy. Když u nájezdu jsi, běží živě; když ne, dopočítá se podle obrany.
import type { CasO } from './game';
import type { Kousky } from '../core/pokouskach';
import { darPodz } from './podzemi';
import { naHlidce, hlidaci, lakadlo, bydli } from './obyvatele';
import { zuri } from './vanice';
import { PLNY_BATOH, vejdeSe } from './obchod';
import { fk } from './klice';
import { rozprchni, najezdPomoc, najezdKonec } from './civil';
import { jeDomov } from './svet';
import { Game, Kudy } from './game';
import { Fight } from './combat';
import { odpracuj, stranou } from './prace';
import {
  ceka,
  S,
  City,
  St,
  Mach,
  Crew,
  add,
  mk,
  has,
  volne,
  dost,
  zaplat,
  spend,
  take,
  it,
  stat,
  clamp,
  nahravka,
  prizen,
  um,
  pocasi,
  kPraci
} from '../core/state';
import { KULOMET, KOPANI, naHalde, Lozisko, VEZ, DELO, REFLEKTOR, STUPNE, UKLID, STROMY, praceUklidu, zbranV } from '../data/vyroba';
import { PROPS, propBox } from '../world/props';
import { silaN } from './vyzkum';
import { HORI, JIDLO_STROJE, Jak, TAHY, Tah } from '../data/najezdy';
import { ITEMS } from '../data/items';
import { PORTRAITS } from '../data/rules';
import { R, hash } from '../core/rng';
import { audio } from '../audio/audio';
import type { Unit } from './units';
import { SPD, wait } from './units';
import { oddech } from './oddech';
import { hlidkuji, platny, predtucha } from './domov';
import { partaNaDvore } from './sousede';
import { podobaParty } from './podoba';
import { silaHlidky, zvukZbrane } from './strelba';
import { Hlidka, HLAVEN_VEZE, STANOVISTE, oknaDomu, rozestav, stanovisteV, zOkna, zVeze } from './hlidky';
import { key as oknoKlic } from '../world/cityview';
import type { Win } from '../world/panelak';
import { ZABRANY, rozeberStroj, spravStroje, vystrel } from './yard';
import { kresliPasti } from './umim';
import { poruchaSit } from './tovarna';
import { cvic } from './vyvoj';
import type { P2 } from '../world/level';
import { odjelVuz, prijelVuz } from '../world/najezd3d';
import { neseSvetla, zhasniSvetylka } from '../world/svetylka';
import { sMlhou } from './nebe';
import { nocT } from './tma';
import { zbudeP } from './mojeulice';
import { smiNoc } from './neklid';
import { Konec, STIHNE, bezHrace, konecNoci, posledniKonec, kdyPrijde, panD, sestava, stopaT, tahNoci, vzalCloveka, vzalStroj } from './pani';
import {
  Dvorek,
  Odhad,
  STAVBY_OBRANA,
  jeZdroj,
  bohatstvi,
  koho,
  kolik,
  kourem,
  kteryStroj,
  lup,
  odhad,
  pohromade,
  prodC,
  silaNajezdu,
  ubrani
} from './obrana';
import { rozsvitLampu, sviticiLampy, zhasniLampu } from '../world/pridane';
import { svych } from './dvory';
import type { Prop } from '../world/estate';
/** Kolik člověkosekund trvá naložit stroj. */
const NAKLAD = 34;
/** Co se uklidilo a jak to dát zpátky. */
export interface Uklizeno {
  i: number;
  cs: string;
  vzal: [string, number][];
  nrg: number;
  zpet: () => void;
}
export interface Raid {
  foes: Unit[];
  all: number;
  t: number;
  broke: string[];
  stolen: Map<string, number>;
  from: P2;
  dead: number;
  /** čím přišli, co na dvoře dělají a kdo je poslal */ tah: Tah;
  f: Jak;
  pan: string;
  /** stroj, pro který si přijeli, jak daleko jsou s nakládáním (s) a že už ho mají */ stroj?: Mach;
  nakl: number;
  odvez?: Mach;
  /** kdo koho vede pryč a koho už odvedli */ nese?: { u: Unit; q: Crew; o: Unit };
  unesli?: Crew;
  /** zvědové už všechno viděli */ videli?: boolean;
  /** ještě o nich nikdo neví */ ticho: boolean;
  /** kolem čeho se to celé točí */ stred: P2;
  /** kolik jich odešlo živých */ utekl?: number;
  /** za jak dlouho zase dopadne těžká bota */ krok?: number;
  /** kamera se za nimi zrovna ohlíží */ ohled?: { x: number; z: number; ppm: number };
}
/** Koho hráč pozná podle vlastního oblečení, tomu se látka nemění. */
const SVOJE = new Set(['vojak', 'velitel', 'snajpr', 'omrzlik', 'stalker', 'basmac', 'horal', 'kozak', 'jezdec', 'partyzan']);
const kdeStoji = (g: Unit) => (g.vez ? 'vez' : g.okno ? 'okno' : 'brana');
export class Dvur extends Game {
  rd: Raid | null = null;
  guards: Unit[] = [];
  private gunT = new Map<number, number>();
  private rT = 0;
  private boom = 0;
  get morning(): string[] {
    return ceka().noc;
  }
  /** Kolik toho jde použít. Zamčená, vylepšená a pojmenovaná výbava se nepočítá: ta se nikdy nespotřebuje. Ani náklad, který hráč někomu veze. */
  count(i: string) {
    return kPraci(S.inv, i) + kPraci(S.store, i);
  }
  can(c: [string, number][]) {
    return dost([S.store, S.inv], c);
  }
  /** Zaplatí celou cenu, nebo nic. */
  pay(c: [string, number][]): boolean {
    return zaplat([S.store, S.inv], c);
  }
  checkGoals() {}
  defense() {
    return 0;
  }
  spust(v: { s: any; k: any; probehla?: () => void }, kde: any, zpozdeni = 480): void {
    void [v, kde, zpozdeni];
  }
  stash(i: string) {
    add(S.store, mk(i, 1));
  }
  // ——— ruce na dvoře ———
  /** Co všechno je na dvoře poškozené a kolik by stála oprava. */
  rozbite(): { L: Mach[]; c: [string, number][] } {
    const Y = this.yard,
      L = (Y?.y.m || []).filter(m => Y.fixCost(m).length).sort((a, b) => (a.hp > 0 ? 1 : 0) - (b.hp > 0 ? 1 : 0)),
      c = new Map<string, number>();
    for (const m of L) for (const [i, n] of Y.fixCost(m)) c.set(i, (c.get(i) || 0) + n);
    return { L, c: [...c] };
  }
  /** Opraví všechno, na co je materiál. Začne tím, co stojí. */
  fixVse(): number {
    let n = 0;
    for (const m of this.rozbite().L) if (this.fix(m, n > 0)) n++;
    return n;
  }
  fix(m: Mach, tise = false): boolean {
    const Y = this.yard,
      c = Y.fixCost(m),
      dead = m.hp <= 0;
    if (!c.length || !odpracuj(this as never, dead ? 5 : 2, stranou([S.store, S.inv], c))) return false;
    m.hp = Y.hpMax(m);
    m.nv ??= 0;
    m.oh = 0;
    Y.index();
    this.solids();
    if (!tise) audio.sfx('repair');
    cvic('mec', dead ? 26 : 9, 'oprava:' + m.k);
    const [x, z] = Y.mid(m);
    this.yv.spark(x, z);
    this.ui.float([x, 1.8, z], dead ? 'Běží!' : 'Opraveno', '#cfe89a');
    this.e.shake = Math.max(this.e.shake, 0.18);
    this.xp(dead ? 12 : 3);
    stat('opraveno');
    this.checkGoals();
    this.save();
    return true;
  }
  /** Opravář přes noc: stojící stroje spraví ze skladu, potichu a bez hráče. Vrátí, kolik jich bylo. */
  spraviSam(n: number): number {
    const k = spravStroje(this.c, S.store, n, [S.store, S.inv]);
    if (k) {
      this.yard.index();
      this.solids();
    }
    return k;
  }
  /** Co obnáší úklid věcí na dvoře: minuty, odpočinek a proč to teď nejde. */
  uklidCena(I: number[]): { min: number; nrg: number; ne: string } {
    let min = 0,
      nrg = 0,
      strom = false;
    for (const i of I) {
      const p = this.city.props[i],
        [a, b] = praceUklidu(p);
      min += a;
      nrg += b;
      strom ||= STROMY.has(p.k);
    }
    const ma = (i: string) => has(S.inv, i) + has(S.store, i) > 0 || Object.values(S.eq).some(s => s?.i === i);
    return { min, nrg, ne: strom && !ma('sekera') && !ma('pila') ? 'Na strom to chce sekeru nebo pilu' : S.nrg < nrg ? 'Na úklid nemáš sílu' : '' };
  }
  /** Co ve věci z ulice leží, jde do skladu, než věc zmizí. Vrátí, co to bylo. */
  vysyp(p: Prop): [string, number][] {
    const { x, z } = propBox(p),
      b = this.city.lvl.boxes.find(q => q.kind === p.k && q.x === x && q.z === z),
      L: [string, number][] = [];
    if (!b) return L;
    for (const s of this.c.boxes[b.id] || this.roll(b)) {
      add(S.store, s);
      L.push([s.i, s.n]);
    }
    this.c.boxes[b.id] = [];
    return L;
  }
  /** Uklidí věci ze dvora. Co z nich zbude i co v nich leželo, jde do skladu. Do `zaz` zapíše, jak to vzít zpátky. */
  uklid(I: number[], zaz?: Uklizeno[]): boolean {
    const P = I.map(i => ({ i, p: this.city.props[i] })).filter(q => q.p && !q.p.off),
      c = this.uklidCena(P.map(q => q.i));
    if (!P.length) return true;
    if (c.ne) {
      this.ui.toast(c.ne, S.nrg < c.nrg ? 'nrg' : 'sekera', -1);
      return false;
    }
    if (!odpracuj(this as never, c.min)) return false;
    S.nrg = clamp(S.nrg - c.nrg, 0, 100);
    if (P.some(q => !STROMY.has(q.p.k))) audio.sfx('wreck', { vol: 0.6 });
    for (const { i, p } of P) {
      const L: [string, number][] = [...(zbudeP(p) || [])];
      // dárek z cest se jen přestěhuje kus dál
      const vzal = [...L];
      for (const [k, n] of L) add(S.store, mk(k, n));
      L.push(...this.vysyp(p));
      const zpet = this.dropProp(i);
      if (zpet && !p.dar) zaz?.push({ i, cs: PROPS[p.k].cs, vzal, nrg: praceUklidu(p)[1], zpet });
      L.slice(0, 6).forEach(([k, n], j) => setTimeout(() => this.ui.float([p.x, 1.2, p.z], `+${n} ${ITEMS[k].cs}`, '#f0dca0'), j * 180));
      // vrátit a uklidit znovu se za práci nepočítá
      if (!p.uz) {
        this.xp(3);
        stat('uklizeno');
      }
      p.uz = true;
    }
    this.look2();
    this.ui.hud();
    this.save();
    return true;
  }
  /** Krok zpět: uklizená věc zase stojí, kde stála, a co z ní bylo, se vezme ze skladu. Co leželo uvnitř, už hráči zůstane. */
  neuklid(u: Uklizeno): boolean {
    if (u.vzal.some(([k, n]) => has(S.store, k) < n)) return false;
    for (const [k, n] of u.vzal) spend([S.store], k, n);
    S.nrg = clamp(S.nrg + u.nrg, 0, 100);
    u.zpet();
    return true;
  }
  /** Kopání z haldy vlastníma rukama. Dá se, ale stroj to zvládne líp. `pro` = pro co si hráč jde: to se bere první, zbytek jen když se ještě vejde. */
  dig(h: { k: string; x: number; z: number }, pro?: string) {
    const T: P2[] = [];
    for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) T.push([h.x + x, h.z + z]);
    this.act(T, true, async () => {
      if (S.nrg < 5) {
        this.ui.toast('Nemáš sílu', 'nrg', -1);
        return;
      }
      // na vlastním dvoře to jde rovnou do skladu, jinde se to musí odnést
      const doma = this.yard.inZone(h.x + 1, h.z + 1),
        co = R.pick(KOPANI[h.k]),
        L = doma ? co : vejdeSe(pro ? [...co].sort((a, b) => +(b[0] === pro) - +(a[0] === pro)) : co);
      // kdo jde pro jednu věc a neunese z ní ani kus, ten tu čtvrthodinu nestráví
      if (!L.some(q => q[1] > 0 && (!pro || q[0] === pro))) return void this.ui.toast(PLNY_BATOH, 'weight', -1);
      this.me.face(h.x + 1, h.z + 1);
      this.lock = true;
      this.me.play('attack');
      audio.sfx('dig');
      const ok = await this.ui.busy(1500, naHalde(h)?.d || 'Kopu');
      this.lock = false;
      this.me.play('idle');
      if (!ok || this.mode !== 'volno' || !odpracuj(this as never, 15)) return;
      S.nrg = clamp(S.nrg - 4, 0, 100);
      L.forEach(([i, n], j) => {
        if (n <= 0) return;
        add(doma ? S.store : S.inv, mk(i, n));
        setTimeout(() => this.ui.float([h.x + 1.5, 1.4, h.z + 1.5], `+${n} ${ITEMS[i].cs}`, '#f0dca0'), j * 200);
      });
      stat('kopano');
      this.xp(3);
      this.checkGoals();
      this.ui.hud();
      this.save();
    });
  }
  /** Porucha: otevře ji jako situaci u stroje. */
  porucha(m: Mach) {
    if (!m.po) return;
    const x = poruchaSit(this, m);
    void this.ui.situace({ s: { id: 'por_' + m.po, kde: ['dvur'], ...x } as any, k: {} }, 'dvur').then(() => {
      this.checkGoals();
      this.save();
      this.ui.hud();
    });
  }
  // ——— noc ———
  /** Kolik je na dvoře strojů, které stojí za řeč. */
  prod() {
    return this.yard ? prodC(this.c) : 0;
  }
  /** Číslo noci: noc patří k večeru, kterým začala. */
  nid() {
    return nocT();
  }
  /** Minuta, kdy dnes v noci přijdou, nebo 0. Rozhoduje pán kraje (game/pani), pro danou noc vždycky stejně. */
  raidAt(): number {
    // na osadu nikdo nechodí, tam hlídá správce; a první večer patří úvodu
    // a do velké vánice taky nikdo nejde
    return this.yard && jeDomov(this.c) && smiNoc() && !zuri(this.c.kraj) ? kdyPrijde(this.c, this.nid()) : 0;
  }
  /** Dvůr, jak ho uvidí nájezd: co opravdu běží, to se počítá. */
  dvorek(): Dvorek {
    const Y = this.yard;
    let L: Set<Mach> | null = null;
    return { c: this.c, sklad: S.store, dum: this.defense(), kour: Y.kour(), bezi: k => [...(L ||= Y.poplach())].filter(m => m.k === k).length };
  }
  /** O kolik lidí víc přijde za kouřem z pecí a kotlů. */
  kourem() {
    return this.yard ? kourem(this.dvorek()) : 0;
  }
  /** Čím na hráče dnes jdou a kdo je poslal. Když dnes nikdo nejde, bere se pro odhad obyčejná parta. */
  tah(): Tah {
    return this.raidAt() || this.rd ? tahNoci(this.c, this.nid()).t : 'nakladak';
  }
  pan(): string {
    return tahNoci(this.c, this.nid()).k;
  }
  /** Kolik jich přijde. */
  size(t = this.tah()) {
    return kolik(this.dvorek(), t);
  }
  /** O kolik procent je dvůr dnes v noci připravenější a na kterou noc to platí. */
  navic: [number, number] = [0, -1];
  priprav(n: number) {
    this.navic = [(this.navic[1] === this.nid() ? this.navic[0] : 0) + n, this.nid()];
  }
  odds(n?: number, t = this.tah()): Odhad {
    return odhad(this.dvorek(), t, n ?? this.size(t), this.navic[1] === this.nid() ? this.navic[0] : 0);
  }
  /** Na kolik procent se dvůr ubrání bez hráče: tahle šance se pak opravdu losuje. */
  ubrani(q = this.odds()) {
    return ubrani(q);
  }
  /** Co čeká dům příští noc. vi = ví se to jistě (přes den už jsou vidět stopy). */
  hrozba() {
    const at = this.yard ? this.raidAt() : 0;
    return { ...this.odds(), vi: !!at && this.yard.y.arm === this.nid(), at, stopa: at ? stopaT(this.c, this.tah()) : '' };
  }
  venku(min: number): void {
    void min;
  }
  *passPo(min: number, o: CasO = {}): Kousky {
    const n = nocT(),
      zije = this.yard?.live();
    yield* super.passPo(min, o);
    // dvůr stál už před polednem: nová noc na něj platí, i když se přeskočila naráz
    if (zije && nocT() !== n && this.yard?.y.arm !== nocT()) {
      const at = this.raidAt();
      if (at && S.t >= at) this.yard.y.arm = nocT();
    }
    this.watch();
    this.venku(min);
  }
  private tW = 0;
  update(dt: number) {
    super.update(dt);
    // nájezd přijde včas, i když se zrovna nic neděje a čas neběží po hodinách
    if ((this.tW -= dt) > 0) return;
    this.tW = 1;
    this.nocniKrok();
    if (this.mode !== 'volno' || this.rd || this.lock || !this.yard || !this.me) return;
    const at = this.raidAt();
    if (at && S.t >= at) this.watch();
  }
  /** Jednou za vteřinu: tma na okraji světla, hlasy pánů, neklid. Plní to Hra. */
  nocniKrok() {}
  /** Na kterou noc už nájezd došel; dokud se nerozhodne, nepřijde podruhé. */
  get prislo() {
    return this.kdyPrislo.s === S ? this.kdyPrislo.n : -1;
  }
  set prislo(n: number) {
    this.kdyPrislo = { s: S, n };
  }
  /** platí jen pro hru, ve které se to stalo: po načtení starší pozice přijdou znovu */ private kdyPrislo: { s: unknown; n: number } = {
    s: null,
    n: -1
  };
  /** Je čas? Přes den stopy, večer hlas, v noci přijdou. */
  watch() {
    if (this.rd || !this.yard || !this.me || this.mode === 'konec') return;
    const at = this.raidAt(),
      y = this.yard.y,
      n = this.nid();
    if (!at) return;
    const left = at - S.t;
    if (left > 0) {
      if (y.arm !== n) {
        y.arm = n;
        const t = this.tah();
        if (TAHY[t].od > 0 || this.prod() >= 3 || predtucha()) this.ui.toast(stopaT(this.c, t), TAHY[t].ic, -1);
      }
      if (left < (predtucha() || this.houka() ? 480 : 300) && y.warn !== n) {
        y.warn = n;
        this.predNoci(this.tah());
      }
      return;
    }
    if (this.mode !== 'volno' || this.lock || this.prislo === n || !oddech()) return;
    // dvůr stojí až od téhle chvíle, dnes ještě nikdo nejde
    if (y.arm !== n) return void (y.raid = n);
    this.prislo = n;
    this.prijeli(left < -STIHNE);
  }
  /** Večer před nájezdem: pán se ozve. Vlastní práci má game/tahy. */
  predNoci(t: Tah): void {
    void t;
  }
  /** Přišli. `pozde` = hráč prospal nebo přeskočil celou noc a zbývá jen říct, jak to dopadlo. */
  prijeli(pozde: boolean): void {
    void pozde;
    this.auto();
  }
  /** Místo před domem. */ gate(): P2 | null {
    const c = this.c;
    return this.city.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out || null;
  }
  /** Nájezd naživo: přijdou ze tmy na jedné straně, nebo zespoda. Každý tah jde po něčem jiném. */
  live() {
    if (this.rd || this.floor || this.mode === 'konec') return;
    const Y = this.yard,
      L = this.lvl,
      g = this.gate(),
      M = Y.y.m.filter(m => m.hp > 0 && !ZABRANY.has(m.k)),
      maly = this.prod() < 3,
      { k, t } = tahNoci(this.c, this.nid()),
      Q = TAHY[t];
    if ((!M.length && !g) || Q.jak === 'nic') return;
    const cx = maly && g ? g[0] : M.reduce((a, m) => a + m.x, 0) / M.length,
      cz = maly && g ? g[1] : M.reduce((a, m) => a + m.z, 0) / M.length,
      n = this.size(t),
      kind = sestava(this.c, k, t),
      stroj = Q.jak === 'stroj' ? kteryStroj(this.c) || undefined : undefined,
      f: Jak = (Q.jak === 'stroj' && !stroj) || (Q.jak === 'clovek' && !koho(this.c)) ? 'krade' : Q.jak,
      zdola = t === 'zespoda' && M.length > 0;
    let from: P2 | null = null;
    for (let i = 0; i < 150 && !from; i++) {
      const a = R() * 6.283,
        d = zdola ? R.f(1.5, 9) : R.f(21, 29),
        x = Math.round(cx + Math.cos(a) * d),
        z = Math.round(cz + Math.sin(a) * d);
      if (!L.free(x, z) || (!zdola && this.vis[L.i(x, z)] && i < 110)) continue;
      // když to jde, ať nepřijdou zpoza domu, kde by je nebylo vidět přicházet
      if (!zdola && i < 90 && this.hidden(x, z)) continue;
      const kam = maly || !M.length ? [g!] : Y.cells(R.pick(M));
      if (L.mine(() => L.path([x, z], kam as P2[], { near: true, max: 9000 }))) from = [x, z];
    }
    if (!from) return void this.auto();
    const rd: Raid = (this.rd = {
        foes: [],
        all: n,
        t: 0,
        broke: [],
        stolen: new Map(),
        from,
        dead: 0,
        tah: t,
        f,
        pan: k,
        stroj,
        nakl: 0,
        ticho: t === 'tisi',
        stred: [cx, cz]
      }),
      F = from,
      ZVL = ['domovnik', 'velitel', 'plechovy', 'medved'],
      rada = kind.filter(k => !ZVL.includes(k)),
      spec = kind.filter(k => ZVL.includes(k)),
      D = panD(k);
    this.napor = silaNajezdu(this.c);
    for (let i = 0; i < n; i++) {
      let p: P2 = F;
      for (let t = 0; t < 40; t++) {
        const q: P2 = [F[0] + R.int(-3, 3), F[1] + R.int(-3, 3)];
        if (L.free(...q) && !rd.foes.some(u => u.x === q[0] && u.z === q[1])) {
          p = q;
          break;
        }
      }
      const u = this.foe(spec[i] || rada[i % rada.length] || kind[0], 'n' + this.nid() + ':' + i, p, this.street, 0, 'klid', n > 2 ? 2 : n);
      // pes, který přišel s lidmi, není toulavý
      if (u.foe?.id === 'pes' && !kind.every(k => k === 'pes' || k === 'vlk' || k === 'medved')) u.name = 'Jejich pes';
      // lidi jednoho pána mají stejnou látku: pozná se, kdo je poslal
      if (k && u.a.look.kind === 'clovek' && !SVOJE.has(u.foe!.id)) u.a.setLook({ ...u.a.look, col: { ...u.a.look.col, body: D.l, akcent: D.b } });
      u.raid = { t: R.f(0, 1) + (zdola ? i * 1.1 : 0), m: null, home: p, flee: false, bad: 0 };
      u.spd *= u.a.look.kind === 'najemnik' ? 1.7 : 1.25;
      u.vis = this.sees(u);
      rd.foes.push(u);
    }
    this.napor = undefined;
    this.units = this.street;
    this.guard();
    this.prichod(rd);
    if (zdola) {
      this.yv.spark(F[0], F[1], 9);
      this.e.shake = Math.max(this.e.shake, 0.6);
      audio.sfx('wreck', { vol: 0.7 });
    }
    // o tichých se neví, dokud je někdo neuvidí nebo se neozve sklad
    if (!rd.ticho) this.poplach(rd);
    this.music();
    this.ui.hud();
  }
  /** Jak je příchod vidět: světla v rukou, náklaďák za plotem, mlha, a kamera se tam na chvíli ohlédne. O tichých se neví nic. */
  private prichod(r: Raid) {
    if (SPD.sim || r.ticho) return;
    const sv = TAHY[r.tah].sv,
      m = this.me;
    if (r.f === 'stroj') prijelVuz(this, r.from, r.stred);
    else if (sv) neseSvetla(this, sv[2] === 'auto' ? 'baterky' : sv[2], sv[0], r.foes);
    if (r.tah === 'mlha') {
      sMlhou.k = 1;
      this.moodNow(2.5);
    }
    if (this.scena || Math.hypot(r.from[0] - m.x, r.from[1] - m.z) > 46) return;
    if (r.f !== 'stroj' && this.hidden(...r.from)) return;
    // oči ve tmě ať zůstanou očima, ostatní je vidět jako obrysy
    const z = (this.scena = { x: r.from[0] * 0.88 + m.x * 0.12, z: r.from[1] * 0.88 + m.z * 0.12, ppm: this.basePpm() * 1.12 });
    if (sv?.[2] !== 'oci') r.ohled = z;
    setTimeout(() => {
      if (this.scena === z) this.scena = null;
    }, 1700);
  }
  /** Odešli, nebo to skončilo jinak: světla, vůz i mlha jdou s nimi. */
  private odchod(nalozeno: boolean) {
    zhasniSvetylka();
    odjelVuz(this, nalozeno);
    if (!sMlhou.k) return;
    sMlhou.k = 0;
    this.moodNow(4);
  }
  /** Všichni už vědí, že jsou tady: houká se, sousedi utíkají nebo jdou pomoct. */
  private poplach(r: Raid) {
    const Q = TAHY[r.tah],
      maly = this.prod() < 3,
      n = r.foes.length;
    r.ticho = false;
    if (r.tah !== 'zvedove')
      for (const [i, u] of rozprchni(this, r.stred[0], r.stred[1], 34).entries()) if (i < 4) this.guards.push(najezdPomoc(this, u));
    this.doOken();
    audio.sfx('horn', { vol: r.tah === 'zvedove' ? 0.25 : 1 });
    this.ui.banner(
      maly && r.f !== 'kouka' ? 'V domě je zloděj' : Q.kdo,
      maly && r.f !== 'kouka'
        ? 'Jdou ke dveřím'
        : n === 1
          ? `Je jeden. Chce ${Q.chce}.`
          : `${n > 4 ? 'Je jich ' + n : 'Jsou ' + n}. Chtějí ${Q.chce}.`
    );
    this.music();
    this.ui.hud();
  }
  /** Kdo z hlídačů ještě stojí venku po denní směně: k nájezdu odtud vyběhne, a ne že tu bude dvakrát. */
  private poSmene(q: Crew): Unit | undefined {
    const on = (u: Unit) => !u.docasny && !this.druzi.includes(u) && (u.crew === q || u.id === q.id);
    this.schovani = this.schovani.filter(o => !on(o.u) || (o.u.dispose(), false));
    return this.street.find(on);
  }
  private zeDvora(u: Unit) {
    u.dispose();
    u.domu = false;
    for (const L of [this.street, this.units]) {
      const i = L.indexOf(u);
      if (i >= 0) L.splice(i, 1);
    }
  }
  /** Doběhne ke dveřím nebo pod věž a tam zmizí. Koho hráč nevidí, ten je tam hned. */
  private zabehne(u: Unit, kam: P2 | undefined): boolean {
    const p = !SPD.sim && !this.floor && u.vis && kam && this.lvl.path([u.x, u.z], kam, { near: true, busy: this.occu, max: 5000 });
    if (!p || !p.length) {
      this.zeDvora(u);
      return false;
    }
    u.domu = u.run = u.moving = true;
    u.spd = 3.4;
    u.goto(p);
    return true;
  }
  /** Kdo doběhl, je pryč, a na věži stojí místo něj hlídač. `hned`: začíná boj, na nikoho se nečeká. */
  private dobehli(hned = false) {
    for (const u of this.street.filter(u => u.domu && (hned || !u.path.length))) this.zeDvora(u);
    for (const g of this.guards)
      if (g.vez && g.zatim && !g.po?.domu) {
        g.zatim = false;
        g.po = undefined;
      }
  }
  private domaVchod(): P2 | undefined {
    return this.city.entries.find(e => e.b === this.c.base.b && e.sec === this.c.base.sec)?.out;
  }
  /** Parťáci na hlídce vyběhnou ven s puškou. */
  private guard() {
    const g = this.gate();
    if (!g) return;
    const V = this.veze(),
      O = this.oknaHlidky();
    for (const { q, kde, i } of rozestav(this.c, V.length, O.length)) {
      const den = this.poSmene(q),
        odkud: P2 | null = den && kde === 'brana' ? [den.x, den.z] : null;
      let bezi = false;
      if (den && odkud) this.zeDvora(den);
      else if (den) bezi = this.zabehne(den, kde === 'vez' && V[i] ? [V[i].x, V[i].z] : this.domaVchod());
      if (kde === 'zaloha') continue;
      let p: P2 | null = null;
      const vez = kde === 'vez' ? V[i] : undefined,
        okno = kde === 'okno' ? O[i] : undefined;
      if (vez) p = [vez.x + (vez.r % 2), vez.z + 1];
      // políčko za zdí: v okně nikomu nepřekáží
      if (okno) p = [Math.floor(okno.x - (okno.n ? 0.6 : 0)), Math.floor(okno.z - (okno.n ? 0 : 0.6))];
      for (let r = 1; r < 6 && !p; r++)
        for (let a = -r; a <= r && !p; a++)
          for (let b = -r; b <= r && !p; b++)
            if (this.lvl.free(g[0] + a + i, g[1] + b) && !this.occu(g[0] + a + i, g[1] + b)) p = [g[0] + a + i, g[1] + b];
      if (!p) continue;
      const u = this.npc(
        { id: 'h' + q.id, por: q.por, name: q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
        odkud || p,
        this.street,
        vez ? 4.05 : 0
      );
      if (bezi) {
        u.po = den;
        u.zatim = true;
      }
      const c = odkud && !SPD.sim && this.lvl.path(odkud, p, { near: true, busy: this.occu, max: 5000 });
      if (c && c.length) {
        u.run = u.moving = true;
        u.spd = 3.4;
        u.goto(c);
      } else if (odkud) u.at(...p);
      if (okno) {
        // boky má na parapetu, nohy za zdí
        u.okno = okno;
        u.px = okno.x + (okno.n ? 0.14 : 0);
        u.pz = okno.z + (okno.n ? 0 : 0.14);
        u.y = okno.y - okno.h / 2 - 0.8;
        u.ry = u.tr = okno.n ? Math.PI / 2 : 0;
        u.a.setPul?.(true);
        u.zatim = true;
        u.place();
      }
      if (vez) {
        const [vx, vz] = this.yard.mid(vez);
        u.px = vx;
        u.pz = vz;
        u.a.root.position.set(vx, 4.05, vz);
        u.vez = vez;
      }
      u.side = 'druh';
      // parťák má na sobě i v ruce to svoje; kdo pušku nemá, dostane na hlídku samopal ze stojanu
      const zb = q.eq?.zbran,
        d = zb && it(zb),
        svou = !!d?.ammo && !d.hod;
      u.a.setLook(
        q.eq
          ? { ...podobaParty(q), ...(svou ? {} : { hand: 'samopal', zb: undefined }) }
          : { ...((PORTRAITS as any)[q.por]?.look || u.a.look), hand: 'samopal' }
      );
      u.str = svou ? { k: silaHlidky(d!), sfx: zvukZbrane(d!) } : undefined;
      u.k = q.lvl;
      u.t = R();
      this.guards.push(u);
    }
    // armáda si svých lidí váží: k nájezdu pošle dva vojáky, ať je dvůr velký, nebo malý
    if (prizen('armada') >= 4)
      for (let i = 0; i < 2; i++) {
        let p: P2 | null = null;
        for (let r = 1; r < 7 && !p; r++)
          for (let a = -r; a <= r && !p; a++) if (this.lvl.free(g[0] + a, g[1] + r) && !this.occu(g[0] + a, g[1] + r)) p = [g[0] + a, g[1] + r];
        if (!p) break;
        const u = this.npc(
          { id: 'hv' + i, por: 'vojak', name: 'Voják', hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
          p,
          this.street,
          0
        );
        u.side = 'druh';
        u.a.setLook({ ...((PORTRAITS as any).vojak?.look || u.a.look), hand: 'samopal' });
        u.k = 4 + Math.floor(S.lvl / 5);
        u.t = R();
        this.guards.push(u);
      }
  }
  /** Kdo by kde stál, kdyby přišli teď. */
  hlidkaTed(): Hlidka[] {
    return rozestav(this.c, this.veze().length, this.oknaHlidky().length);
  }
  /** Věže, které stojí, od té s nejdelším dostřelem: na tu jde nejlepší střelec. */
  veze(): Mach[] {
    return this.yard.y.m.filter(m => m.k === 'vez' && m.hp > 0).sort((a, b) => zbranV(b).dost - zbranV(a).dost);
  }
  /** Okna domova, do kterých se při nájezdu postaví hlídka. */
  oknaHlidky(): Win[] {
    const { b, sec } = this.c.base,
      g = this.gate(),
      s = this.view?.shells?.find(q => q.b.id === b);
    return s && g ? oknaDomu(s.wins, sec, w => this.mujByt(w.b, w.sec, w.floor, w.flat), g) : [];
  }
  private mujByt(b: number, s: number, f: number, n: number) {
    const k = fk(b, s, f, n);
    return this.c.own.includes(k) || bydli(this as any, k);
  }
  /** Která okna domova při nájezdu svítí: jen ta, kde někdo stojí. null = nikdo na nás nejde, svítí se jako vždycky. */
  private bojSvit: Set<string> | null = null;
  protected upravSvetla(L: Map<string, number>) {
    if (!this.bojSvit) return null;
    const { b, sec } = this.c.base,
      sv = this.tece(b, sec) ? 0xffb35a : 0xe08a3c;
    for (const k of [...L.keys()]) {
      const [B, s, f, n] = k.split('/').map(Number);
      if (B === b && s === sec && this.mujByt(b, s, f, n)) L.delete(k);
    }
    for (const k of this.bojSvit) L.set(k, sv);
    return this.bojSvit;
  }
  /** Poplach v domě: zhasne se, a pak se jedno okno po druhém rozsvítí. V každém stojí někdo s puškou. */
  private doOken() {
    const V = this.guards.filter(g => g.okno && g.zatim);
    if (!V.length) return;
    const S = (this.bojSvit = new Set<string>()),
      ukaz = (g: Unit) => {
        g.po = undefined;
        g.zatim = false;
        g.play('aim');
        S.add(oknoKlic(g.okno!));
      };
    if (SPD.sim) return void V.forEach(ukaz);
    this.lit();
    audio.sfx('clank', { vol: 0.25 });
    for (const [i, g] of V.entries()) {
      const k = () => {
        if (this.bojSvit !== S || !this.guards.includes(g)) return;
        // kdo ještě běží po dvoře, ten v okně nestojí
        if (g.po?.domu) return void setTimeout(k, 250);
        ukaz(g);
        this.lit();
        audio.sfx('light_on', { vol: 0.4 });
      };
      setTimeout(k, 900 + i * 420);
    }
  }
  /** Je po všem: nejdřív ještě chvíli koukají, pak se v domě svítí jako předtím. */
  private zOken() {
    const S = this.bojSvit;
    if (!S) return;
    if (SPD.sim) return void (this.bojSvit = null);
    setTimeout(() => {
      if (this.bojSvit !== S) return;
      this.bojSvit = null;
      this.lit();
    }, 1600);
  }
  private unguard() {
    this.zOken();
    const h = this.hourNow(),
      vchod = h > 18.5 || h < 7 ? this.domaVchod() : undefined;
    for (const u of this.guards) {
      if (u.docasny) {
        najezdKonec(u);
        continue;
      }
      // kdo stál na zemi, jde domů po svých; ve dne se hned vrátí ke své práci
      if (!u.okno && !u.vez && vchod) {
        u.side = 'npc';
        this.zabehne(u, vchod);
        continue;
      }
      // kdo stojí v okně, ten tam zůstane, dokud se v něm nezhasne
      if (u.okno && !u.zatim && !SPD.sim) setTimeout(() => u.dispose(), 1600);
      else u.dispose();
      for (const L of [this.street, this.units]) {
        const i = L.indexOf(u);
        if (i >= 0) L.splice(i, 1);
      }
    }
    this.guards = [];
    if (!this.rd && !this.floor) partaNaDvore(this, this.street);
  }
  ytick(dt: number) {
    const r = this.rd;
    if (this.floor || this.mode !== 'volno') return;
    this.dobehli();
    dt = Math.min(0.1, dt);
    this.hori(dt);
    if (!r) return;
    r.t += dt;
    this.boom -= dt;
    if (r.ticho && (r.t > 45 || r.stolen.size || r.foes.some(u => u.vis))) this.poplach(r);
    if (r.nese) this.vedou(r);
    if (r.f === 'zbrane') this.dupou(dt, r);
    this.guns(dt, r);
    this.rT -= dt;
    if (this.rT <= 0) {
      this.rT = 0.25;
      for (const u of [...r.foes]) {
        this.raider(u, 0.25, r);
        // někdo si hráče všiml a začal boj: ostatní už nesmí dostat novou cestu
        if ((this.mode as string) !== 'volno') return;
      }
    }
    r.foes = r.foes.filter(u => u.st !== 'mrtvy' && u.side === 'zly');
    // siréna bere odvahu: stačí, když padne třetina
    if (r.dead >= Math.ceil(r.all * (this.houka() ? 0.34 : 0.62)) && r.f !== 'zbrane')
      for (const u of r.foes) if (u.raid && !u.raid.flee) u.raid.flee = true;
    if (!r.foes.length) this.finish();
    else if (r.t > 240 || (this.hourNow() > 5.5 && this.hourNow() < 12)) for (const u of r.foes) if (u.raid) u.raid.flee = true;
  }
  /** Obrnění: dřív než je hráč uvidí, zachvěje se zem. */
  private dupou(dt: number, r: Raid) {
    if ((r.krok = (r.krok ?? 0.6) - dt) > 0) return;
    const d = Math.min(99, ...r.foes.filter(u => u.moving).map(u => Math.hypot(u.px - this.me.px, u.pz - this.me.pz)));
    r.krok = 0.92;
    if (d > 30) return;
    this.e.shake = Math.max(this.e.shake, 0.22 * (1 - d / 34));
    audio.sfx('dunivy_krok', { vol: 0.25 + 0.5 * (1 - d / 32) });
  }
  private houka() {
    return this.yard.y.m.some(m => m.k === 'sirena' && this.yard.rt.get(m)?.st === 'jede');
  }
  private hourNow() {
    return (S.t % 1440) / 60;
  }
  private raider(u: Unit, dt: number, r: Raid) {
    const q = u.raid;
    if (!q || u.st === 'mrtvy' || u.side !== 'zly') return;
    const Y = this.yard,
      L = this.lvl;
    u.vis = this.sees(u) || (!!r.ohled && this.scena === r.ohled);
    if ((q.led = (q.led || 0) - dt) > 0) return; // přimrzl
    q.t -= dt;
    const near = u.dist(this.me),
      vidi = near < 9 && L.los([u.x, u.z], [this.me.x, this.me.z]);
    // zvědové se nervou: jak je někdo uvidí nebo na ně posvítí, jsou pryč
    if (r.f === 'kouka' && !q.flee && ((vidi && near < 8) || this.posvitil(u))) {
      for (const o of r.foes) if (o.raid) o.raid.flee = true;
      this.ui.float(u.head, 'Vidí nás!', '#ffe0b0', true);
      return;
    }
    // smečka jde i po lidech, ostatní si hráče všimnou, až když jim stojí v cestě
    if (vidi && near <= (q.flee || r.f === 'kouka' ? 1 : u.foe!.ai === 'smecka' ? 6.5 : 3)) {
      u.angry = true;
      this.alarm(u);
      return;
    }
    if (u.path.length) return;
    if (q.flee) {
      if (Math.hypot(u.x - q.home[0], u.z - q.home[1]) < 3 || ++q.bad > 6) {
        this.gone(u, r);
        return;
      }
      const p = L.path([u.x, u.z], q.home, { busy: this.obsazeno(u), max: 9000 }) || L.path([u.x, u.z], q.home, { max: 9000 });
      if (p) u.goto(p);
      else q.bad += 3;
      return;
    }
    // kdo si zrovna razí cestu plotem, ten nejdřív dokončí plot
    const plot = !!q.m && ZABRANY.has(q.m.k) && q.m.hp > 0 && Y.y.m.includes(q.m);
    if (!plot) {
      if (r.f === 'kouka') return this.obhlizi(u, r);
      if (r.f === 'lampy' && this.strilejLampu(u, r)) return;
      if (r.f === 'stroj') return this.naklada(u, r);
      if (q.dum || r.f === 'clovek') return this.kDomu(u, r);
    }
    if (!q.m || !Y.y.m.includes(q.m) || q.m.hp <= 0) q.m = this.prey(u, r.f);
    if (!q.m) {
      // na dvoře není nic pro ně: zkusí to rovnou do domu, vlci utečou
      if (r.f === 'jidlo' || !this.gate()) q.flee = true;
      else q.dum = 1;
      return;
    }
    const C = Y.cells(q.m);
    if (C.some(([x, z]) => Math.abs(x - u.x) + Math.abs(z - u.z) === 1)) {
      // vybrat sklad i nažrat se chvíli trvá, ať se to dá ještě stihnout
      if (r.f === 'podil' && q.m.k === 'sklad' && !q.kutal) {
        q.kutal = true;
        q.t = R.f(4, 6);
        u.play('search');
        if (u.vis) this.ui.float(u.head, 'Vybírá sklad', '#ffb09a');
      }
      if (q.t <= 0) {
        q.t = r.f === 'jidlo' && !ZABRANY.has(q.m.k) ? 3 : 1.1;
        this.smash(u, q.m, r);
      }
      return;
    }
    const p = L.path([u.x, u.z], C, { near: true, busy: this.obsazeno(u), max: 9000 });
    if (p?.length) {
      u.goto(p.slice(0, 12));
      return;
    }
    this.skrz(u, C);
  }
  /** Cesta jen přes zábrany: vezme si na mušku tu první. Smečka radši obchází, a když to nejde, zkusí ji přeskočit. */
  private skrz(u: Unit, C: P2[]) {
    const Y = this.yard,
      L = this.lvl,
      q = u.raid!,
      t = L.mine(() => L.path([u.x, u.z], C, { near: true, max: 9000 }));
    if (!t) {
      // k tomuhle se nedostane: zkusí něco jiného
      if (q.m) (q.ne ||= new Set()).add(q.m.id);
      q.m = null;
      if (++q.bad > 14) q.flee = true;
      return;
    }
    const i = t.findIndex(([x, z]) => {
      const m = Y.mach(x, z);
      return m && ZABRANY.has(m.k) && m.hp > 0;
    });
    if (i < 0) {
      if (++q.bad > 12) q.flee = true;
      return;
    }
    if (this.rd?.f === 'jidlo' && ++q.bad > 5) {
      q.flee = true;
      return;
    }
    q.m = Y.mach(...t[i]);
    if (i) u.goto(t.slice(0, i));
  }
  /** Do domu: dojde ke vchodu, chvíli je uvnitř a vyjde s plnou. */
  private kDomu(u: Unit, r: Raid) {
    const g = this.gate(),
      q = u.raid!;
    // závoru na dveřích nikdo nevyrazí
    if (!g || um('zamZavora') || r.nese) return void (q.flee = true);
    q.dum ||= 1;
    if (Math.abs(u.x - g[0]) + Math.abs(u.z - g[1]) <= 1) {
      if (q.dum === 1) {
        q.dum = 2;
        q.t = R.f(3.5, 5.5);
        audio.sfx('door', { vol: 0.7 });
        if (u.vis) this.ui.float(u.head, 'Páčí dveře', '#ffb09a');
      } else if (q.t > 0) u.play('search');
      else if (r.f === 'clovek') this.odved(u, r);
      else this.ukradni(u, r, 0.22);
      return;
    }
    const p = this.lvl.path([u.x, u.z], g, { near: true, busy: this.obsazeno(u), max: 9000 });
    if (p?.length) u.goto(p.slice(0, 14));
    else this.skrz(u, [g]);
  }
  /** Svítí na něj reflektor? */
  private posvitil(u: Unit) {
    return this.yard.y.m.some(m => m.k === 'reflektor' && this.yard.rt.get(m)?.st === 'jede' && Math.hypot(m.x - u.px, m.z - u.pz) < 10);
  }
  /** Zvědové: obejdou dvůr, třikrát se zastaví a koukají. Kdo je nechá dokoukat, na toho si příště přijdou líp. */
  private obhlizi(u: Unit, r: Raid) {
    const q = u.raid!,
      L = this.lvl,
      [cx, cz] = r.stred;
    if (q.ceka === 1) {
      q.ceka = 2;
      q.t = R.f(4, 6.5);
      u.face(Math.round(cx), Math.round(cz));
      u.play('search');
      return;
    }
    if (q.ceka === 2) {
      if (q.t > 0) return;
      q.ceka = 0;
      q.kolo = (q.kolo || 0) + 1;
    }
    if ((q.kolo || 0) >= 3) {
      r.videli = true;
      for (const o of r.foes) if (o.raid) o.raid.flee = true;
      return;
    }
    for (let i = 0; i < 12; i++) {
      const a = (hash(u.id) % 628) / 100 + (q.kolo || 0) * 1.3 + R.f(-0.4, 0.4),
        d = R.f(11, 18),
        x = Math.round(cx + Math.cos(a) * d),
        z = Math.round(cz + Math.sin(a) * d),
        p = L.free(x, z) && L.path([u.x, u.z], [x, z], { max: 9000 });
      if (!p || !p.length) continue;
      u.goto(p);
      q.ceka = 1;
      return;
    }
    if (++q.bad > 6) q.flee = true;
  }
  /** Lampy, které v noci někdo zhasl; do rána je někdo vymění. */
  private rozbiteLampy: Prop[] = [];
  opravLampy() {
    for (const p of this.rozbiteLampy.splice(0)) if (this.city.sviti && !p.on) rozsvitLampu(this.city, p);
  }
  /** Zhasínači: z dálky střílejí po lampách a reflektorech. Teprve potmě jdou krást. */
  private strilejLampu(u: Unit, r: Raid): boolean {
    const q = u.raid!,
      [cx, cz] = r.stred;
    if (r.t > 80 || this.rozbiteLampy.length > 14) return false;
    const V: [number, number, number, Prop | Mach][] = [
      ...sviticiLampy(this.city, cx, cz)
        .filter(p => Math.hypot(p.x - cx, p.z - cz) < 26)
        .map(p => [p.x, p.z, 4.4, p] as [number, number, number, Prop]),
      ...this.yard.y.m.filter(m => m.k === 'reflektor' && m.hp > 0).map(m => [...this.yard.mid(m), 2, m] as [number, number, number, Mach])
    ];
    if (!V.length) return false;
    const [x, z, y, c] = V.sort((a, b) => Math.hypot(a[0] - u.px, a[1] - u.pz) - Math.hypot(b[0] - u.px, b[1] - u.pz))[0];
    if (Math.hypot(x - u.px, z - u.pz) > 9) {
      const p = this.lvl.path([u.x, u.z], [Math.round(x), Math.round(z)], { near: true, busy: this.obsazeno(u), max: 9000 });
      if (!p?.length) return false;
      u.goto(p.slice(0, 9));
      return true;
    }
    if (q.t > 0) return true;
    q.t = R.f(1.8, 3.2);
    u.face(Math.round(x), Math.round(z));
    void u.anim('shoot').then(() => u.st !== 'mrtvy' && !u.path.length && u.play('idle'));
    this.yv.shot(u.px, 1.4, u.pz, x, y, z);
    audio.sfx('rifle', { vol: 0.45 });
    if (!R.ch(0.62)) return true;
    audio.sfx('sklo_lampy', { vol: 0.6 });
    this.yv.spark(x, z, 4);
    if ('hp' in c) {
      c.hp = Math.max(0, c.hp - 60);
      if (c.hp <= 0) this.znicen(c, r);
    } else {
      zhasniLampu(this.city, c);
      this.rozbiteLampy.push(c);
      this.view.rechunk(c);
      this.outLamps();
    }
    return true;
  }
  /** Náklaďák: společně naloží jeden stroj. Čím víc jich u něj stojí, tím dřív je pryč. */
  private naklada(u: Unit, r: Raid) {
    const Y = this.yard,
      m = r.stroj;
    if (r.odvez) return void (u.raid!.flee = true);
    if (!m || m.hp <= 0 || !Y.y.m.includes(m)) {
      r.stroj = kteryStroj(this.c) || undefined;
      if (!r.stroj) r.f = 'krade';
      return;
    }
    const C = Y.cells(m),
      [x, z] = Y.mid(m);
    if (!C.some(([a, b]) => Math.abs(a - u.x) + Math.abs(b - u.z) === 1)) {
      const p = this.lvl.path([u.x, u.z], C, { near: true, busy: this.obsazeno(u), max: 9000 });
      if (p?.length) u.goto(p.slice(0, 12));
      else this.skrz(u, C);
      return;
    }
    u.tr = Math.atan2(x - u.px, z - u.pz);
    u.play('search');
    const pred = Math.floor(r.nakl / 6);
    r.nakl += 0.25;
    if (Math.floor(r.nakl / 6) !== pred) {
      this.ui.float([x, 2.2, z], `Nakládají ${Math.min(100, Math.round((r.nakl / NAKLAD) * 100))} %`, '#ffb09a', true);
      audio.sfx('clank', { vol: 0.35, rate: 0.7 });
    }
    if (r.nakl < NAKLAD) return;
    r.odvez = m;
    (this.c.korba ||= {}).m = m;
    this.yv.spark(x, z, 6);
    this.pryc(m);
    this.ui.toast(Y.def(m.k).cs + ': odvážejí ho!', 'truck', -1);
    for (const o of r.foes) if (o.raid) o.raid.flee = true;
  }
  /** Stroj zmizí ze dvora celý; kam se poděl, to si pamatuje pán. */
  pryc(m: Mach) {
    const Y = this.yard;
    Y.y.m = Y.y.m.filter(o => o !== m);
    Y.index();
    this.solids();
  }
  /** Stroj stál naložený na korbě a nikdo s ním neodjel. Když je jeho místo mezitím zastavěné, zůstanou z něj aspoň díly. */
  private zKorby(m: Mach): boolean {
    const ok = this.zpet(m);
    if (!ok) rozeberStroj(m, this.yard.rec(m));
    return ok;
  }
  /** Hra skončila uprostřed nájezdu a ten teď začne znovu: co už měli na korbě a v rukou, je zpátky. */
  vratKorbu() {
    const k = this.c.korba;
    if (!k || this.rd) return;
    delete this.c.korba;
    for (const s of k.L || []) add(S.store, s);
    if (k.m) this.zKorby(k.m);
  }
  /** Stroj se vrátil na svoje místo. Když je zabrané, nestane se nic a vrátí se ne. */
  zpet(m: Mach): boolean {
    const Y = this.yard;
    // vrací se i ve chvíli, kdy je hráč uvnitř: dívat se musí na ulici, ne na byt
    const L = this.city.lvl,
      // na uvolněné místo mohlo mezitím zajet auto: to přeparkuje, stroj má přednost
      auta = new Set(this.vozy?.pod());
    // a závěj z poslední vánice se odhází
    const C = Y.cells(m);
    this.city.props.forEach((p, i) => {
      if (p.off || !/^zavej/.test(p.k)) return;
      const b = propBox(p);
      if (C.some(([x, z]) => x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.h)) this.dropProp(i);
    });
    if (C.some(([x, z]) => Y.mach(x, z) || Y.belt(x, z) || (!L.free(x, z) && !auta.has(L.i(x, z))))) return false;
    Y.y.m.push(m);
    Y.index();
    this.solids();
    return true;
  }
  /** Únosce vytáhl z domu jednoho člověka. Dokud s ním neodešel, dá se ještě pustit. */
  private odved(u: Unit, r: Raid) {
    const q = koho(this.c);
    if (!q) return this.ukradni(u, r, 0.22);
    const o = this.npc(
      { id: 'un' + q.id, por: q.por, name: q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 0 },
      [u.x, u.z],
      this.street,
      0
    );
    o.docasny = true;
    r.nese = { u, q, o };
    u.spd *= 0.6;
    this.ui.toast(`${q.name.split(' ')[0]}: táhnou ho pryč!`, 'person', -1);
    this.ui.float(o.head, 'Pusť!', '#ffd0a0', true);
    for (const x of r.foes) if (x.raid) x.raid.flee = true;
  }
  /** Zajatý jde za tím, kdo ho vede. Když únosce padne, je volný. */
  private vedou(r: Raid) {
    const { u, o } = r.nese!;
    if (u.st === 'mrtvy' || u.side !== 'zly') {
      this.ui.float(o.head, 'Díky!', '#cfe89a', true);
      o.play('talk');
      r.nese = undefined;
      setTimeout(() => this.zrus(o), 3800);
      return;
    }
    if (o.path.length || Math.hypot(o.x - u.x, o.z - u.z) < 1.6) return;
    const p = this.lvl.path([o.x, o.z], [u.x, u.z], { near: true, max: 2000 });
    if (p?.length) o.goto(p.slice(0, 4));
  }
  private zrus(o: Unit) {
    o.dispose();
    for (const L of [this.street, this.units]) {
      const i = L.indexOf(o);
      if (i >= 0) L.splice(i, 1);
    }
  }
  /** Sebere něco ze zásob a utíká s tím pryč. Vorové berou nejdražší. */
  private ukradni(u: Unit, r: Raid, dil: number) {
    const L = S.store.filter(s => !it(s).slot && !s.jm && !nahravka(s) && s.n >= 1);
    u.raid!.flee = true;
    // petlice drží, ať u toho hráč stojí, nebo ne
    if (um('zamZavora')) {
      if (u.vis) this.ui.float(u.head, 'Závora drží', '#cfe89a');
      return;
    }
    if (!L.length) return;
    const s = L.sort((a, b) => it(b).val * Math.ceil(b.n * dil) - it(a).val * Math.ceil(a.n * dil))[0],
      [w, n] = r.f === 'podil' ? [s, clamp(Math.ceil(s.n * dil), 1, 14)] : lup(L, dil, bohatstvi(S.store))!,
      // část zásob stihli schovat do krytu
      g = take(S.store, w, darPodz('kryt') ? Math.ceil(n / 2) : n);
    if (!g) return;
    u.raid!.loot = g;
    ((this.c.korba ||= {}).L ||= []).push(g);
    r.stolen.set(g.i, (r.stolen.get(g.i) || 0) + g.n);
    if (u.vis) this.ui.float(u.head, 'Mám to!', '#ffb09a');
    audio.sfx('loot', { vol: 0.5 });
  }
  /** Co je pro ně nejzajímavější: zlodějům sklad, vojákům proud, smečce jídlo, žhářům všechno, co hoří. */
  private prey(u: Unit, f: Jak): Mach | null {
    let b: Mach | null = null,
      bd = 1e9;
    for (const m of this.yard.y.m) {
      if (m.hp <= 0 || ZABRANY.has(m.k) || m.k === 'vyhybka' || u.raid!.ne?.has(m.id)) continue;
      const o = STAVBY_OBRANA.has(m.k);
      if (f === 'jidlo' && !JIDLO_STROJE.has(m.k)) continue;
      if (f === 'ohen' && (m.oh || 0) > 0) continue;
      if (f === 'podil' && m.k !== 'sklad') continue;
      const vaha =
        f === 'krade' || f === 'lampy'
          ? m.k === 'sklad'
            ? -9
            : m.k === 'sloup'
              ? 5
              : o
                ? -1
                : 0
          : f === 'proud'
            ? m.k === 'sloup'
              ? -16
              : jeZdroj(m.k)
                ? -12
                : o
                  ? -3
                  : 0
            : f === 'ohen'
              ? HORI.has(m.k)
                ? -9
                : 6
              : f === 'zbrane'
                ? o
                  ? -14
                  : 0
                : 0;
      const d = Math.hypot(m.x - u.x, m.z - u.z) + vaha + (hash(u.id + m.id) % 50) / 10;
      if (d < bd) {
        bd = d;
        b = m;
      }
    }
    return b;
  }
  private smash(u: Unit, m: Mach, r: Raid) {
    const Y = this.yard,
      [x, z] = Y.mid(m),
      K = u.a.look.kind,
      zver = K === 'pes' || K === 'vlk' || K === 'krysa' || u.foe!.id === 'medved',
      zabrana = ZABRANY.has(m.k);
    u.tr = Math.atan2(x - u.px, z - u.pz);
    void u.anim('attack').then(() => {
      if (u.st !== 'mrtvy' && !u.path.length) u.play('idle');
    });
    if (!zabrana && r.f === 'ohen') {
      this.zapal(m, 1);
      u.raid!.m = null;
      // láhev měl jednu, málokdo dvě
      if (++u.raid!.bad > 1 || R.ch(0.6)) u.raid!.flee = true;
      return;
    }
    if (!zabrana && r.f === 'jidlo') {
      // na zavřený sklad si zuby nebrousí
      if (um('zamZavora')) {
        if (u.vis) this.ui.float(u.head, 'Závora drží', '#cfe89a');
        u.raid!.flee = true;
        return;
      }
      // žerou zásoby, stroj nechají být
      const L = S.store.filter(s => it(s).food);
      const s = L.length ? R.pick(L) : null,
        n = s ? clamp(Math.ceil(s.n * 0.12), 1, 6) : 0,
        // co je v krytu, na to si zuby nebrousí ani smečka
        g = s && take(S.store, s, darPodz('kryt') ? Math.ceil(n / 2) : n);
      if (g) {
        r.stolen.set(g.i, (r.stolen.get(g.i) || 0) + g.n);
        if (u.vis) this.ui.float(u.head, `−${g.n} ${it(g).cs}`, '#ffb09a');
      }
      audio.sfx('eat', { vol: 0.5 });
      if (!g || ++u.raid!.bad > 2) u.raid!.flee = true;
      return;
    }
    if (!zabrana && r.f === 'podil') return this.ukradni(u, r, 0.35);
    const d =
      R.f(7, 12) * u.k * (zver ? 0.55 : K === 'najemnik' ? 1.25 : u.foe!.id === 'plechovy' ? 2.2 : 1) * (r.f === 'proud' && !zabrana ? 1.35 : 1);
    m.hp = Math.max(0, m.hp - d);
    this.yv.hit.set(m.id, 0.18);
    this.yv.spark(x, z, 3);
    if (this.boom <= 0) {
      this.boom = 0.12;
      audio.sfx('clank', { vol: u.vis || this.cam ? 0.5 : 0.2 });
    }
    if (m.hp > 0) return;
    this.znicen(m, r);
    if (!zabrana) {
      if (!zver && r.f !== 'proud' && r.f !== 'zbrane') this.ukradni(u, r, 0.25);
      if (r.broke.length > r.all / 2 + 1) for (const o of r.foes) if (o.raid) o.raid.flee = true;
    }
    u.raid!.m = null;
  }
  /** Stroj padl: ať rukama, nebo ohněm. */
  private znicen(m: Mach, r: Raid | null) {
    m.hp = 0;
    m.oh = 0;
    const Y = this.yard;
    if (r && !ZABRANY.has(m.k)) r.broke.push(Y.def(m.k).cs);
    Y.index();
    audio.sfx('wreck');
    this.e.shake = Math.max(this.e.shake, 0.5);
    if (!ZABRANY.has(m.k)) this.ui.toast(Y.def(m.k).cs + ': rozbito', 'sirena', -1);
  }
  // ——— oheň ———
  /** Stroj chytne. Hoří chvíli, ubírá a skáče na sousedy. */
  zapal(m: Mach, k = 1) {
    if (m.hp <= 0 || (m.oh || 0) > 0 || ZABRANY.has(m.k)) return;
    m.oh = R.f(14, 20) * k;
    const [x, z] = this.yard.mid(m);
    this.ui.float([x, 2, z], 'Hoří!', '#ffb050', true);
    audio.sfx('ohen');
    this.yv.relight = true;
    this.yard.sver++;
  }
  uhas(m: Mach, kdo = '') {
    if (!m.oh) return;
    m.oh = 0;
    this.yard.sver++;
    const [x, z] = this.yard.mid(m);
    this.ui.float([x, 2, z], kdo || 'Uhašeno', '#a8d8f0', true);
    audio.sfx('steam', { vol: 0.6 });
  }
  /** Hasí jeden stroj po druhém, dokud něco hoří nebo dokud hráč nejde jinam. */
  hasit(m: Mach, run = false) {
    const Y = this.yard;
    this.act(
      Y.cells(m),
      true,
      () => {
        const [x, z] = Y.mid(m);
        this.me.face(x - 0.5, z - 0.5);
        this.me.play('search');
        this.uhas(m);
        setTimeout(() => {
          if (this.mode !== 'volno' || !this.yard || this.me.path.length || this.goalAct) return;
          const dal = Y.y.m
            .filter(o => (o.oh || 0) > 0)
            .map(o => [Math.hypot(Y.mid(o)[0] - this.me.px, Y.mid(o)[1] - this.me.pz), o] as [number, Mach])
            .sort((a, b) => a[0] - b[0])[0];
          if (dal) this.hasit(dal[1], true);
        }, 380);
      },
      run
    );
  }
  private ohenT = 0;
  private kyble = 3;
  private hori(dt: number) {
    const Y = this.yard,
      L = Y.y.m.filter(m => (m.oh || 0) > 0);
    if (!L.length) return;
    this.ohenT -= dt;
    // lidi z domu nosí kýble sněhu: čím víc jich je, tím dřív je po ohni
    const P = [...this.c.crew.filter(q => !q.vyp && !((q.zran || 0) > S.t)), ...hlidaci(this.c)];
    if (P.length && (this.kyble -= dt) <= 0) {
      this.kyble = 5.4 / (0.7 + Math.min(12, P.length) * 0.3);
      const m = [...L].sort((a, b) => a.hp - b.hp)[0];
      this.uhas(m, R.pick(P).name.split(' ')[0] + ' hasí');
    }
    for (const m of L) {
      m.oh! -= dt;
      m.hp -= dt * Math.max(2.6, Y.hpMax(m) * 0.035);
      if (m.hp <= 0) this.znicen(m, this.rd);
      else if (m.oh! <= 0) {
        m.oh = 0;
        Y.sver++;
      }
    }
    if (this.ohenT > 0) return;
    this.ohenT = 2.2;
    // jeden oheň zapálí průměrně jeden další, dřevo spíš než železo: dá se to stihnout uhasit, ale nesmí se čekat
    const mokro = Y.env.snih || pocasi().druh ? 0.55 : 1;
    for (const m of L) {
      if (!m.oh || !R.ch((HORI.has(m.k) ? 0.2 : 0.11) * mokro)) continue;
      const [x, z] = Y.mid(m),
        N = Y.y.m
          .filter(o => o !== m && o.hp > 0 && !o.oh && !ZABRANY.has(o.k) && Math.hypot(Y.mid(o)[0] - x, Y.mid(o)[1] - z) < 3.4)
          .flatMap(o => (HORI.has(o.k) ? [o, o, o] : [o]));
      if (N.length) this.zapal(R.pick(N), 0.8);
    }
  }
  /** Obsazená políčka: kde kdo stojí i kam zrovna jde, ať si dva nestoupnou na sebe. */
  private obsazeno(u: Unit) {
    const B = new Set<number>();
    for (const q of [...this.units, this.me]) {
      if (q === u || q.st === 'mrtvy') continue;
      B.add(q.x * 4096 + q.z);
      const c = q.path[q.path.length - 1];
      if (c) B.add(c[0] * 4096 + c[1]);
    }
    return (x: number, z: number) => B.has(x * 4096 + z);
  }
  private gone(u: Unit, r: Raid) {
    r.foes = r.foes.filter(x => x !== u);
    r.utekl = (r.utekl || 0) + 1;
    if (r.nese?.u === u) {
      r.unesli = r.nese.q;
      this.zrus(r.nese.o);
      r.nese = undefined;
    }
    this.zrus(u);
  }
  // ——— střelba ———
  /** Koho kulomet trefí: nejbližšího na dostřel, na kterého vidí. */
  aimAt(m: Mach, F: Unit[]): [Unit, number] | null {
    const Y = this.yard,
      [x, z] = Y.mid(m),
      lit = Y.y.m.some(q => q.k === 'reflektor' && Y.rt.get(q)?.st === 'jede' && Y.dosviti(q, m)),
      D = KULOMET.dost * zbranV(m).dost + (lit ? 3 : 0);
    let b: Unit | null = null,
      bd = D;
    for (const u of F) {
      if (u.st === 'mrtvy' || u.side !== 'zly') continue;
      const d = Math.hypot(u.px - x, u.pz - z);
      if (d < bd && this.lvl.los([m.x, m.z], [u.x, u.z])) {
        bd = d;
        b = u;
      }
    }
    return b ? [b, bd / D] : null;
  }
  private guns(dt: number, r: Raid) {
    const Y = this.yard;
    for (const m of Y.y.m) {
      if (m.hp <= 0) continue;
      if (m.k === 'reflektor') {
        const [x, z] = Y.mid(m);
        let b: Unit | null = null,
          bd = 16;
        for (const u of r.foes) {
          const d = Math.hypot(u.px - x, u.pz - z);
          if (d < bd) {
            bd = d;
            b = u;
          }
        }
        if (b) this.turnTo(m, Math.atan2(b.px - x, b.pz - z), dt * 2.2);
        continue;
      }
      if (m.k === 'delo') {
        this.delo(m, dt, r);
        continue;
      }
      if (m.k !== 'kulomet') continue;
      const t = (this.gunT.get(m.id) || 0) - dt;
      this.gunT.set(m.id, t);
      const q = this.aimAt(m, r.foes);
      if (!q) continue;
      const [u, far] = q,
        [x, z] = Y.mid(m),
        ok = this.turnTo(m, Math.atan2(u.px - x, u.pz - z), dt * 7);
      if (t > 0 || !ok || (m.am || 0) < 1) continue;
      vystrel(m, 1);
      this.gunT.set(m.id, (KULOMET.cad * R.f(0.9, 1.15)) / STUPNE[m.lv || 0].k / (1 + silaN('n_palba')));
      this.fire(m, u, R() < 0.9 - far * 0.35);
    }
    for (const g of this.guards) {
      g.t -= dt;
      if (g.t > 0 || g.zatim) continue;
      if (g.vez && g.vez.hp <= 0) {
        // věž spadla i s ním: dál střílí ze země
        g.vez = undefined;
        g.a.root.position.y = 0;
      }
      const b = this.naMusce(g, r.foes);
      if (!b) {
        g.t = 0.4;
        continue;
      }
      // Palba posílí věž jen s tím, kdo z ní střílí; hlídka na zemi střílí po svém
      const M = stanovisteV(kdeStoji(g), g.vez);
      g.t = R.f(...M.cad);
      const hit = R() < M.tref + g.k * 0.05;
      this.vypali(g, b);
      if (this.boom <= 0) {
        this.boom = 0.07;
        audio.sfx(g.str?.sfx || 'rifle', { vol: 0.5 });
      }
      if (hit) this.wound(b, (g.vez ? R.f(...VEZ.dmg) * zbranV(g.vez).dmg : R.f(8, 13)) * (g.str?.k || 1) + g.k * 2);
    }
  }
  /** Koho má hlídač na mušce: nejbližšího, na kterého odtud vidí a dostřelí. */
  private naMusce(g: Unit, F: Unit[]): Unit | null {
    let b: Unit | null = null,
      bd = stanovisteV(kdeStoji(g), g.vez).dost;
    const dum = (x: number, z: number) =>
      this.city.blds.find(q => x >= q.x && z >= q.z && x < q.x + (q.dir ? q.D : q.L) && z < q.z + (q.dir ? q.L : q.D));
    for (const u of F) {
      const d = Math.hypot(u.px - g.px, u.pz - g.pz);
      if (u.st === 'mrtvy' || d >= bd) continue;
      if (
        !(g.vez
          ? zVeze(g.px, g.pz, u.px, u.pz, dum)
          : g.okno
            ? zOkna(g.okno, u.px, u.pz, this.city.blds[g.okno.b], this.lvl, dum)
            : this.lvl.los([g.x, g.z], [u.x, u.z]))
      )
        continue;
      bd = d;
      b = u;
    }
    return b;
  }
  /** Hlídač se otočí a vystřelí. V okně se natočí jen tak, aby hlaveň nešla do zdi. */
  private vypali(g: Unit, b: Unit) {
    g.face(b.x, b.z);
    if (g.okno) {
      const o = g.okno.n ? Math.PI / 2 : 0,
        d = Math.atan2(Math.sin(g.tr - o), Math.cos(g.tr - o));
      g.tr = o + clamp(d, -1.15, 1.15);
    }
    g.play('shoot');
    this.yv.shot(g.px + Math.sin(g.tr) * 0.8, g.vez ? HLAVEN_VEZE : g.y + 1.35, g.pz + Math.cos(g.tr) * 0.8, b.px, 1.1, b.pz);
  }
  /** Vodní dělo: hasí, v mrazu přimrazí k zemi, jinak odhodí. Bere vodu ze zásob. */
  private delo(m: Mach, dt: number, r: Raid) {
    const Y = this.yard,
      t = (this.gunT.get(m.id) || 0) - dt,
      [x, z] = Y.mid(m);
    this.gunT.set(m.id, t);
    if (Y.rt.get(m)?.st !== 'jede') return;
    const h = Y.y.m.find(q => (q.oh || 0) > 0 && Math.hypot(Y.mid(q)[0] - x, Y.mid(q)[1] - z) < DELO.dost + 2);
    let b: Unit | null = null,
      bd = DELO.dost;
    if (!h)
      for (const u of r.foes) {
        const d = Math.hypot(u.px - x, u.pz - z) + ((u.raid?.led || 0) > 0 ? 6 : 0);
        // kdo utíká nebo už přimrzl dvakrát, toho nechá být
        if (
          u.st !== 'mrtvy' &&
          u.side === 'zly' &&
          u.raid &&
          !u.raid.flee &&
          (u.raid.zm || 0) < 2 &&
          d < bd &&
          this.lvl.los([m.x, m.z], [u.x, u.z])
        ) {
          bd = d;
          b = u;
        }
      }
    if (!h && !b) return;
    const [cx, cz] = h ? Y.mid(h) : [b!.px, b!.pz],
      ok = this.turnTo(m, Math.atan2(cx - x, cz - z), dt * 5);
    // voda svěřená na převoz se nevystříká, nechaná zásoba ano: hašení má přednost
    const zbyva = svych(S.store, 'voda');
    if (t > 0 || !ok || zbyva < 1 || !spend([S.store], 'voda', 1)) return;
    if (zbyva === (this.c.min?.voda || 0)) this.ui.toast('Vodní dělo bere i vodu, kterou si necháváš', 'water', -1);
    this.gunT.set(m.id, (DELO.cad * R.f(0.9, 1.15) * 2) / STUPNE[m.lv || 0].k / (1 + silaN('n_palba')));
    this.yv.voda(x, 1, z, cx, 0.8, cz);
    audio.sfx('steam', { vol: 0.35 });
    if (h) return this.uhas(h);
    const mraz = Y.env.T < 0;
    b!.raid!.led = mraz ? R.f(2.6, 4) : 0.8;
    if (mraz) b!.raid!.zm = (b!.raid!.zm || 0) + 1;
    b!.path = [];
    this.ui.float(b!.head, mraz ? 'Přimrzl' : 'Splávl', '#a8d8f0');
    this.wound(b!, mraz ? R.f(5, 10) : R.f(2, 4));
  }
  private turnTo(m: Mach, a: number, k: number) {
    let c = this.yv.aim.get(m.id) ?? (-m.r * Math.PI) / 2,
      d = (a - c) % 6.2832;
    if (d > Math.PI) d -= 6.2832;
    if (d < -Math.PI) d += 6.2832;
    c += clamp(d, -k, k);
    this.yv.aim.set(m.id, c);
    if (m.k === 'reflektor') this.yv.relight = true;
    return Math.abs(d) < 0.3;
  }
  private fire(m: Mach, u: Unit, hit: boolean) {
    const [x, z] = this.yard.mid(m),
      a = Math.atan2(u.px - x, u.pz - z),
      o = hit ? 0 : R.f(-0.9, 0.9);
    this.yv.shot(x + Math.sin(a) * 0.85, 0.98, z + Math.cos(a) * 0.85, u.px + o, hit ? 1 : R.f(0.2, 1.8), u.pz - o);
    if (this.boom <= 0) {
      this.boom = 0.07;
      audio.sfx('turret', { vol: 0.75 });
    }
    if (hit) this.wound(u, R.f(...KULOMET.dmg) * zbranV(m).dmg * (u.foe!.id === 'plechovy' ? 0.45 : 1));
  }
  private wound(u: Unit, k: number) {
    const D = Math.max(1, Math.round((k * 100) / (100 + (u.foe!.arm + this.c.danger) * 6)));
    u.hp -= D;
    if (u.vis) this.ui.float(u.head, String(D), '#ff9a70');
    if (u.hp <= 0) this.slain(u);
    else if (!u.path.length) u.play('hit');
  }
  /** Padl mimo tahový boj: kořist, zkušenosti, úkoly z nástěnky. */
  slain(u: Unit) {
    if (u.st === 'mrtvy') return;
    u.st = 'mrtvy';
    u.path = [];
    u.play('die');
    this.killed(u.foe!.id);
    audio.sfx('death', { vol: 0.35 });
    if (this.rd) this.rd.dead++;
    const L: St[] = (Fight.prototype.drop as any).call({ G: this }, u),
      x = Math.round(u.foe!.xp * 0.6);
    if (L.length) this.drop(u.x, u.z, L, u.name || u.foe!.cs, false);
    this.xp(x);
  }
  /** Jeden kulomet vystřelí v tahovém boji jednou. */
  async vystrelZ(F: Fight, m: Mach) {
    const q = this.aimAt(m, F.foes);
    if (!q) return;
    const [u] = q,
      [x, z] = this.yard.mid(m);
    vystrel(m, 2);
    this.yv.aim.set(m.id, Math.atan2(u.px - x, u.pz - z));
    const hit = R() < 0.82;
    this.yv.shot(x, 0.98, z, u.px, 1, u.pz);
    audio.sfx('turret');
    if (hit) await F.harm(u, R.f(...KULOMET.dmg) * zbranV(m).dmg * 1.3 * (1 + silaN('n_palba')));
    else this.ui.float(u.head, 'vedle', '#b9b29c');
    await wait(140);
  }
  /** Kulomety v tahovém boji: každý vystřelí jednou za kolo. */
  async support(F: Fight) {
    if (this.floor || !this.yard) return;
    this.dobehli(true);
    for (const m of this.yard.y.m) if (m.k === 'kulomet' && m.hp > 0 && (m.am || 0) >= 2 && !F.over) await this.vystrelZ(F, m);
    // hlídka a kamarádi nestojí s rukama v kapsách
    for (const g of this.guards) {
      if (F.over) return;
      const b = g.zatim ? null : this.naMusce(g, F.foes);
      if (!b) continue;
      this.vypali(g, b);
      audio.sfx(g.str?.sfx || 'rifle', { vol: 0.6 });
      if (R() < STANOVISTE[kdeStoji(g)].tref + g.k * 0.05)
        await F.harm(b, (g.vez ? R.f(...VEZ.dmg) * zbranV(g.vez).dmg * (1 + silaN('n_palba')) : R.f(8, 13)) * (g.str?.k || 1) + g.k * 2);
      else this.ui.float(b.head, 'vedle', '#b9b29c');
      await wait(160);
    }
  }
  // ——— konec nájezdu ———
  private finish() {
    const r = this.rd;
    if (!r) return;
    this.rd = null;
    delete this.c.korba;
    this.odchod(!!r.odvez && !!r.utekl);
    const B = r.broke,
      Y = this.yard;
    // naložený stroj stojí na korbě: když nikdo neodjel, zůstal tady
    if (r.odvez && !r.utekl) {
      this.ui.toast(Y.def(r.odvez.k).cs + (this.zKorby(r.odvez) ? ': zase doma' : ': místo je zabrané, díly jsou ve skladu'), 'truck', 1);
      r.odvez = undefined;
    }
    const ok = !B.length && !r.stolen.size && !r.odvez && !r.unesli && !(r.f === 'kouka' && r.videli);
    this.konec(r.pan, r.tah, ok ? 'odrazen' : 'uspel');
    if (r.odvez) vzalStroj(r.pan, r.odvez, Y.def(r.odvez.k).cs);
    if (r.unesli) vzalCloveka(r.pan, r.unesli);
    this.unguard();
    this.ui.banner(
      ok ? (r.f === 'kouka' ? 'Utekli' : 'Odraženi') : 'Je po všem',
      ok
        ? r.dead
          ? `Vyřazeno jich ${r.dead}`
          : 'Ani jeden neprošel'
        : r.unesli
          ? 'Odvedli: ' + r.unesli.name
          : r.odvez
            ? 'Odvezli: ' + Y.def(r.odvez.k).cs
            : B.length
              ? (r.f === 'ohen' ? 'Shořelo: ' : 'Rozbito: ') + pohromade(B, 3)
              : r.f === 'jidlo'
                ? 'Nažrali se a šli'
                : r.f === 'kouka'
                  ? 'Viděli, co chtěli'
                  : 'Něco odnesli'
    );
    this.xp(25 + r.all * 7 + (ok ? 25 : 0));
    if (r.stolen.size) {
      const lost = [...r.stolen];
      this.ui.toast('Odnesli: ' + lost.map(([i, n]) => `${n}× ${ITEMS[i].cs}`).join(', '), 'bag', -1);
    }
    audio.sfx(ok ? 'level_up' : 'wreck', { vol: 0.6 });
    this.music();
    this.checkGoals();
    this.save();
    this.ui.hud();
  }
  /** Noc je rozhodnutá: zapíše se do dvora i do paměti pána, který to poslal. */
  konec(k: string, t: Tah, jak: Konec) {
    this.konecU(this.c, k, t, jak);
  }
  konecU(c: City, k: string, t: Tah, jak: Konec) {
    konecNoci(c, k, t, jak);
    this.navic = [0, -1];
  }
  /** Nájezd bez hráče: padne přesně ta šance, kterou hráč viděl, a následky podle toho, kdo přišel. */
  auto(n?: number): boolean {
    const r = this.rd,
      { k, t } = r ? { k: r.pan, t: r.tah } : tahNoci(this.c, this.nid()),
      m = n ?? this.size(t),
      d = this.dvorek(),
      bitka = TAHY[t].jak !== 'nic',
      drzi = bitka && R.ch(this.ubrani(this.odds(m, t)) / 100);
    if (r) {
      // co mají v rukou, to položí: o celé noci rozhodne teď ta šance
      for (const u of r.foes) if (u.raid?.loot) add(S.store, u.raid.loot);
      delete this.c.korba;
      for (const u of [...r.foes]) this.gone(u, r);
      if (r.odvez) this.zKorby(r.odvez);
      this.odchod(false);
      this.rd = null;
      this.unguard();
    }
    const N = bezHrace(d, k, t, m, drzi);
    this.navic = [0, -1];
    // kdo se nepral, ten nic neubránil: tam platí, jak noc doopravdy dopadla
    const jak = posledniKonec(),
      dobre = bitka ? drzi : jak !== 'uspel';
    if (bitka ? drzi : jak === 'odrazen') this.xp(20 + m * 5);
    this.yard.index();
    this.solids();
    kresliPasti(this);
    if (this.sleeping) this.morning.push(...N);
    else for (const t of N.slice(0, 3)) this.ui.toast(t, 'sirena', dobre ? 1 : -1);
    this.checkGoals();
    this.save();
    return dobre;
  }
  sleeping = false;
  /** Zrovna spí, i když ho za chvíli něco probudí. */
  usnul = false;
  spi() {
    return this.sleeping || this.usnul;
  }
  dospi() {}
  enterFloor(b: number, sec: number, f: number, via: Kudy, na?: { x: number; z: number; r: number }) {
    const r = this.rd;
    super.enterFloor(b, sec, f, via, na);
    if (r && r.foes.length) this.auto(r.foes.length);
    else if (r) this.finish();
  }
  music() {
    if (this.rd && !this.floor && this.mode === 'volno') {
      audio.scene('raid', { danger: clamp(this.rd.foes.length / 8, 0.25, 1) });
      return;
    }
    super.music();
  }
}
