// Stavění na dvoře: nabídka strojů, pásy, podchody a potrubí tažením, řady strojů, kopírování, vylepšování a krok zpět.
import { posuvka } from './posuvka';
import { poKoleji } from '../data/auta';
import { vrakyTu } from '../game/doprava';
import { dilaTu, neznamy } from '../game/krajove';
import { mn } from '../core/rod';
import type { Ui } from './ui';
import type { Stavba as K } from '../data/vyroba';
import {
  STAVBY,
  PORADI,
  KATEG,
  NABOJE,
  STROMY,
  praceUklidu,
  procZustane,
  UZEL,
  JE_PAS,
  STUPEN_PASU,
  PODCHOD,
  DRAT,
  jmHaldy,
  Lozisko,
  VYKRESY
} from '../data/vyroba';
import { DIR, key, nejblizDvere, slovyRoste, umiStavet } from '../game/yard';
import { jmenoDomu } from '../world/domy';
import * as tov from '../game/tovarna';
import { cil, davek, hotovoD, maVyz, otevreny } from '../game/vyzkum';
import { brzdy } from '../game/planovac';
import { dosahStavby, dosahy } from '../game/dosah';
import { RUCNE, STUPNE, VYZKUM } from '../data/vyroba';
import { vyzkumOkno } from './tovarna';
import { prehledOkno } from './prehled';
import { kdoVyrobi, strojOkno, stavStroje } from './stroj';
import { T } from './rozhovor';
import { kwTady } from './omeste';
import { remesloK } from '../data/remesla';
import type { Belt, Mach, Sablona } from '../core/state';
import type { Uklizeno } from '../game/dvur';
import { S, it, save, clamp, add, mk, zasoba } from '../core/state';
import { PROPS, propBox } from '../world/props';
import { ITEMS } from '../data/items';
import { autoIm, el, ic, im, klavPole, poKliku, prekresli, small, U } from './kit';
import { mas } from './zdroje';
import { thumbs } from '../world/yardview';
import { audio, type Sfx } from '../audio/audio';
import { cvic } from '../game/vyvoj';
import { cenaStroje, slevaStroju } from '../game/vliv';
import { uklidit } from '../game/mojeulice';
import type { P2 } from '../world/level';
import { STROJE, type StrojKind } from '../world/stroje';
const MAT = ['srot', 'uhli', 'ocel', 'soucastky', 'cihly', 'prkna', 'drat', 'hrebiky', 'trubka', 'lozisko', 'panel'];
type MSab = Sablona['m'][number];
/** Nástroje, se kterými se táhne obdélník. */
type Obdel = 'vzor' | 'kopie' | 'vystrih' | 'povys';
const OBDEL = new Set<string>(['vzor', 'kopie', 'vystrih', 'povys']);
type Tool = K | 'bourat' | 'sablona' | Obdel | null;
const NENI_STROJ = new Set<string>(['bourat', 'sablona', ...OBDEL]);
/** Co se kreslí tažením po dlaždicích. */
const KRESLI = new Set<string>(['pas', 'pas2', 'pas3', 'plot', 'zed', 'potrubi', 'podchod']);
/** Otočí obdélníkovou šablonu o čtvrt otáčky doprava. */
const otoc = (s: Sablona): Sablona => ({
  ...s,
  w: s.d,
  d: s.w,
  m: s.m.map(m => {
    const r = (m.r + 1) % 4,
      S0 = rozmer(m.k, m.r),
      smer = (d: number) => (d + 1) % 4;
    return {
      ...m,
      r,
      x: s.d - m.z - S0[1],
      z: m.x,
      vf: m.vf && Object.fromEntries(Object.entries(m.vf).map(([d, i]) => [smer(+d), i])),
      vp: m.vp == null ? undefined : smer(m.vp)
    };
  }),
  b: s.b.map(b => ({ ...b, x: s.d - 1 - b.z, z: b.x, d: (b.d + 1) % 4 })),
  t: s.t?.map(([x, z]) => [s.d - 1 - z, x])
});
const rozmer = (k: string, r: number): [number, number] => {
  const d = STROJE[k as keyof typeof STROJE];
  return r % 2 ? [d.d, d.w] : [d.w, d.d];
};
/** Jeden krok stavění: dotčené dlaždice a co na nich bylo předtím. */
interface Krok {
  c: Set<number>;
  s: Sablona;
  /** co se při tom uklidilo (stromy, harampádí) */ u: Uklizeno[];
  /** co se má uklidit znovu, když se jde zase vpřed */ z: number[];
  /** v jakém stavu stroje byly: kde stál, který to je a co na něm zůstane */ st: [number, number, string, Partial<Mach>][];
  /** stroje, které se jen otočily: kde stojí, který to je a kam mířil a pod kterými díly potrubí stál předtím volno */ ot: [
    number,
    number,
    string,
    number,
    P2[]
  ][];
  /** stroje, které dostaly na místě stupeň nebo přestavbu: kde stojí, který to je a co měl předtím */ uv: [
    number,
    number,
    string,
    Pick<Mach, 'lv' | 'pr'>
  ][];
  /** stroje, které na místě změnily nastavení: kde stojí, který to je a co na nich bylo */ na: [number, number, string, Sablona['m'][number]][];
}
/** Co ke stroji patří, ale do šablony ne: porucha, kdy se spraví, dnešní start rampy, náboj akumulátoru, hnojivo, rozdělaný kus navíc a mazlíček. */
const stavS = (m: Mach): Partial<Mach> => ({
  obl: m.obl,
  po: m.po,
  pd: m.pd,
  den: m.den,
  e: m.e,
  hn: m.hn,
  hz: m.hz,
  vb: m.vb,
  vbp: m.vbp && { ...m.vbp }
});
const novyKrok = (): Krok => ({ c: new Set(), s: { cs: '', w: 0, d: 0, m: [], b: [], t: [] }, u: [], z: [], st: [], ot: [], uv: [], na: [] });
/** Co z věci na dvoře zbude, když se uklidí. Co patří na stavbu domu, to se nerozebírá. */
/** Proč tu věc musí zůstat stát. */
const procStoji = (p: { txt?: string }) => (/^byd/.test(p.txt || '') ? 'bydlí v něm lidé' : 'patří to na stavbu');
const minuty = (m: number) => (m < 60 ? m + ' min' : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
/** O kolik polí jde obraz odsunout od hráče nebo od dvora, na který hra najela. */
const OKRUH = 60;
export class Stavby {
  on = false;
  tool: Tool = null;
  /** šablona v ruce (už otočená) a obdélník při výběru */ sab: Sablona | null = null;
  private vz0: [number, number] | null = null;
  private obdel: Obdel | 'vybour' | null = null;
  /** okno otevřené ze stavění: po zavření se staví dál */ podokno = false;
  r = 1;
  cat = 'vyroba';
  e!: HTMLElement;
  private pts = new Map<number, [number, number]>();
  private mode: '' | 'pan' | 'draw' | 'tap' | 'erase' | 'pinch' | 'pend' | 'rada' | 'nastav' = '';
  private st: [number, number] = [0, 0];
  private pin = 0;
  private last: { x: number; z: number; own?: boolean; pend?: boolean; mach?: boolean; d?: number } | null = null;
  private moved = false;
  private had = false;
  private said = 0;
  private tR = 0;
  private info = '';
  /** první konec podchodu, čeká na druhý */ private kotva: [number, number] | null = null;
  /** řada strojů: kde začala a kolik jich stojí */ private rada: { x: number; z: number; n: number; m?: Mach } | null = null;
  /** poslední nastavení zkopírované kapátkem nebo Shiftem */ private vzorM: MSab | null = null;
  /** co se naposledy vybralo u kterého stroje */ private posl = new Map<string, MSab>();
  /** vystřižený kus dvora */ private schranka: Sablona | null = null;
  private zpetL: Krok[] = [];
  private vpredL: Krok[] = [];
  private krok: Krok | null = null;
  pic: Record<string, string> = {};
  constructor(public ui: Ui) {}
  get G() {
    return this.ui.G;
  }
  get Y() {
    return this.ui.G.yard;
  }
  open(k: Tool = null, kat = '') {
    this.podokno = false;
    const G = this.G;
    if (this.on || !G.me || G.mode !== 'volno') return;
    this.ui.close();
    this.on = true;
    G.me.path = [];
    G.goalAct = null;
    G.cam = { x: G.me.px, z: G.me.pz + 2 };
    // stavění má svoje přiblížení: pamatuje si ho a po zavření se vrátí to z ulice
    this.zUlice = G.zoom;
    G.zoom = this.zDvur || G.zoom;
    this.pic = thumbs(G.e);
    this.tool = k;
    if (k && !NENI_STROJ.has(k) && STAVBY[k as K]) this.cat = STAVBY[k as K]!.cat;
    // první pás: rovnou do ruky a pohled k místu, kde chybí
    if (kat) this.cat = kat;
    const D = (k && k !== 'pas') || kat ? [] : G.chybiPas();
    if (D.length) {
      const [x, z] = D[D.length >> 1];
      this.cat = 'pasy';
      this.tool = 'pas';
      G.cam = { x, z: z + 2 };
      this.stred = [x, z];
    }
    this.zpetL = [];
    this.vpredL = [];
    this.kotva = null;
    this.ui.root.classList.add('stavba');
    this.e = el(
      `<div id="st"><div class="stl"><div class="stm dk"></div></div><div class="stb pl"><div class="sth pp"></div><div class="stc"></div><div class="sts"></div></div></div>`
    );
    this.ui.root.append(this.e);
    posuvka(this.e.querySelector('.sts')!);
    this.e.addEventListener('click', ev => {
      const t = (ev.target as HTMLElement).closest('[data-s]') as HTMLElement;
      if (t) this.cmd(t.dataset.s!);
    });
    G.yv.grid.visible = true;
    G.yv.popisky = true;
    G.yv.zoneTex();
    G.look2();
    G.moodNow(0.5);
    audio.sfx('open');
    this.dira();
    this.draw();
    this.mats();
    this.ui.tS = 0;
    // lišta dole zabírá místo: dvůr posunout nad ni
    const e = G.e,
      sh = ((this.e.querySelector('.stb') as HTMLElement).offsetHeight * U.k) / 2,
      a = e.screenToPlane(e.w / 2, e.h / 2, 0),
      b = e.screenToPlane(e.w / 2, e.h / 2 + sh, 0),
      q = e.ppm / (G.basePpm() * G.zoom * (e.w < 700 ? 1.22 : 0.84));
    G.cam.x += (b.x - a.x) * q;
    G.cam.z += (b.z - a.z) * q;
  }
  private zUlice = 1;
  private zDvur = 0;
  close() {
    if (!this.on) return;
    const G = this.G;
    this.on = false;
    this.tool = null;
    this.mode = '';
    this.krok = null;
    this.kotva = null;
    this.pts.clear();
    this.e.remove();
    this.ui.close();
    this.ui.root.classList.remove('stavba');
    G.cam = null;
    this.stred = null;
    this.zDvur = G.zoom;
    G.zoom = this.zUlice;
    G.mys = null;
    G.yv.grid.visible = false;
    G.yv.popisky = false;
    this.bezNahledu();
    G.yv.showDira([]);
    G.fast = 1;
    G.look2();
    G.moodNow(0.5);
    audio.sfx('close');
    this.ui.hud();
    this.ui.tS = 0;
    G.checkGoals();
    G.save();
  }
  private bezNahledu() {
    const v = this.G.yv;
    v.showGhost(null);
    v.showPlan(null);
    v.showRect(null);
    v.showDosah(null);
    this.dos = '';
  }
  /** Vezme do ruky jiný nástroj. */
  private vem(t: Tool) {
    this.tool = t;
    this.kotva = null;
    this.otocil = false;
    this.info = '';
    // rozdělaný výběr plochy se zahodí i s rámečkem
    if (this.obdel && this.mode === 'draw') this.mode = '';
    this.obdel = this.vz0 = null;
    this.bezNahledu();
    if (t !== 'sablona') this.sab = null;
    if (t) this.ui.close();
  }
  cmd(a: string) {
    audio.sfx('click', { vol: 0.5 });
    if (a === 'x') return this.close();
    if (a === 'ul') return (this.close(), this.ui.ulc.open());
    if (a.startsWith('c:')) {
      this.cat = a.slice(2);
      this.vem(null);
    } else if (a.startsWith('dilo:')) {
      this.vem(null);
      this.podokno = true;
      // stroj na koleje se zakládá na nádraží, tam je vidět i kam pak pojede
      if (poKoleji(a.slice(5))) return this.ui.nadrazi(false, a.slice(5));
      return this.ui.auta('st:' + a.slice(5));
    } else if (a === 'vy' || a.startsWith('vy:')) {
      this.vem(null);
      this.podokno = true;
      return vyzkumOkno(this.ui, a.slice(3));
    } else if (a === 'pr') {
      // druhý klik okno zase zavře
      if (this.ui.cur === 'prehled') return this.ui.close();
      this.vem(null);
      this.podokno = true;
      return prehledOkno(this.ui);
    } else if (OBDEL.has(a)) this.vem(this.tool === a ? null : (a as Obdel));
    else if (a.startsWith('s:')) {
      const s = S.sablony?.[+a.slice(2)];
      this.vem(s ? 'sablona' : null);
      this.sabI = +a.slice(2);
      this.sab = s || null;
    } else if (a.startsWith('sx:')) {
      // zahozená šablona se nevrátí, tak napoprvé jen zčervená
      if (this.sxJo !== +a.slice(3)) {
        this.sxJo = +a.slice(3);
        this.draw();
        return void setTimeout(() => {
          this.sxJo = -1;
          this.draw();
        }, 2500);
      }
      this.sxJo = -1;
      S.sablony?.splice(+a.slice(3), 1);
      this.vem(null);
      save();
    } else if (a.startsWith('sj:')) {
      return this.pojmenuj(+a.slice(3));
    } else if (a === 'r') this.turn();
    else if (a === 'z') return this.zpet();
    else if (a === 'zz') return this.vpred();
    else if (a === 'b') this.vem(this.tool === 'bourat' ? null : 'bourat');
    else if (a === 'f') this.G.fast = this.G.fast > 1 ? 1 : 5;
    else if (a === 'vazne') return this.uzko.f();
    else if (a === 'pz') this.G.fast = this.G.fast ? 0 : 1;
    else if (a === 'opr') {
      const z = this.roz,
        n = this.G.fixVse();
      this.ui.toast(n ? (n < z ? `Opraveno ${n} z ${z}, víc materiálu není` : 'Všechno opraveno') : 'Na opravu chybí materiál', 'oprava', n ? 1 : -1);
      this.ui.hud();
    } else if (a.startsWith('k:')) {
      const k = a.slice(2) as K;
      this.vzorM = null;
      this.vem(this.tool === k ? null : k);
    }
    this.draw();
  }
  turn() {
    if (this.tool === 'sablona' && this.sab) {
      this.sab = otoc(this.sab);
      if (this.gx != null) this.plan(this.gx, this.gz!);
      return;
    }
    // bez nástroje se točí tím, na co ukazuje myš
    if (!this.tool && this.hx != null) {
      const { m } = this.pod(this.gx!, this.gz!);
      if (m) return void this.otocStroj(m);
    }
    if (!this.tool) return void this.ui.toast('Vyber, co stavíš, nebo najeď na stroj a stiskni R', 'tocit');
    this.r = (this.r + 1) % 4;
    this.otocil = true;
    if (this.tool && !NENI_STROJ.has(this.tool) && this.gx != null) this.ghost(this.gx, this.gz!);
  }
  /** Otočí stroj o čtvrt kola. Ať klávesou, nebo z okna stroje, je to jeden krok, který jde vzít zpátky. */
  otocStroj(m: Mach): boolean {
    let ok = false;
    this.jakoKrok(() => {
      const r = m.r,
        T = this.naSmer(m, (r + 1) % 4);
      ok = !!T;
      if (T) this.krok?.ot.push([m.x, m.z, m.k, r, T]);
    });
    return ok;
  }
  /** Přetočí stroj na místě. Nic jiného se na něm nemění, ani když se to bere zpátky. Vrátí potrubí, které mu uhnulo; null = otočit nejde. */
  private naSmer(m: Mach, r: number): P2[] | null {
    const Y = this.Y,
      // co stojí na místě, to se jen přetočí; kdo mění půdorys, ten musí projít stejně jako nová stavba
      ne = Y.cells({ ...m, r }).every(([a, b]) => Y.at.get(key(a, b)) === m)
        ? ''
        : Y.why(m.k as any, m.x, m.z, r, (a, b) => !tov.nekdoTu(this.G, a, b), undefined, m);
    if (ne) {
      this.ui.toast(ne === 'Tady už něco stojí' ? 'Nemá se kam otočit' : `Otočit nejde. ${this.kdoStoji(ne, Y.cells({ ...m, r }))}`, 'x', -1);
      return null;
    }
    // potrubí pod novým místem se rozebere stejně, jako když se tam stroj staví
    const T = Y.cells({ ...m, r }).filter(([a, b]) => Y.trubkaPryc(a, b));
    m.r = r;
    this.G.yv.aim.delete(m.id);
    Y.index();
    this.G.solids();
    this.sfx('clank', 0.4);
    return T;
  }
  // ——— krok zpět a vpřed ———
  /** Zapamatuje si, co na dlaždici je, než se změní. */
  dotkni(x: number, z: number) {
    const q = this.krok,
      Y = this.Y,
      k = key(x, z);
    if (!q || q.c.has(k)) return;
    const o = Y.at.get(k);
    if (o && !Y.isBelt(o)) {
      for (const [a, b] of Y.cells(o)) q.c.add(key(a, b));
      // rozbitý stroj se zpátky nevrátí
      if (o.hp > 0) {
        q.s.m.push({ ...tov.opis(this.G, o), hp: o.hp, nv: o.nv, sl: o.sl });
        q.st.push([o.x, o.z, o.k, stavS(o)]);
      }
      return;
    }
    q.c.add(k);
    for (const b of [o, Y.at2.get(k)]) if (b && Y.isBelt(b)) q.s.b.push({ x, z, d: b.d, x2: b.x2, l: b.l, u: b.u });
    if (Y.tr.has(k)) q.s.t!.push([x, z]);
  }
  private zacniKrok() {
    this.krok = novyKrok();
  }
  private konecKroku() {
    const q = this.krok;
    this.krok = null;
    if (!q || (!q.c.size && !q.u.length && !q.ot.length && !q.uv.length && !q.na.length)) return;
    this.zpetL.push(q);
    if (this.zpetL.length > 60) this.zpetL.shift();
    this.vpredL = [];
  }
  /** Obalí jednu akci jako krok, který jde vzít zpátky. */
  jakoKrok(f: () => void) {
    if (!this.on || this.krok) return f();
    this.zacniKrok();
    f();
    this.konecKroku();
  }
  /** Vylepší stroj na místě. Krok zpět mu pak sundá jen to, co dostal, a stroj přitom jede dál. */
  naMiste(m: Mach, f: () => boolean) {
    this.jakoKrok(() => {
      const byl = { lv: m.lv, pr: m.pr && { ...m.pr } };
      if (f()) this.krok?.uv.push([m.x, m.z, m.k, byl]);
    });
  }
  /** Změní nastavení stroje na místě. Krok zpět vrátí jen to, co se změnilo: palivo, náklad ani rozdělaná práce se nehnou. */
  nastav(m: Mach, f: () => void) {
    this.jakoKrok(() => {
      const byl = tov.opis(this.G, m);
      f();
      if (JSON.stringify(byl) !== JSON.stringify(tov.opis(this.G, m))) this.krok?.na.push([m.x, m.z, m.k, byl]);
    });
  }
  /** Stojí zrovna někdo tam, kam se má při kroku zpět nebo vpřed vrátit stroj? */
  private nekdoStoji(q: Krok): boolean {
    const vadi = (m: Pick<Mach, 'k' | 'x' | 'z' | 'r'>) => this.Y.cells(m as Mach).some(([x, z]) => !this.Y.mach(x, z) && tov.nekdoTu(this.G, x, z));
    return q.s.m.some(m => vadi(m as Mach)) || q.ot.some(([x, z, k, r]) => this.Y.mach(x, z)?.k === k && vadi({ k, x, z, r } as Mach));
  }
  private vrat(q: Krok): Krok {
    const G = this.G,
      Y = this.Y,
      o = (this.krok = novyKrok()),
      T0 = [...q.c].map(k => [k % 1000, Math.floor(k / 1000)] as P2);
    for (const [x, z] of T0) this.dotkni(x, z);
    this.krok = null;
    for (const [x, z] of T0) {
      if (Y.at.has(key(x, z))) Y.take(x, z);
      if (Y.tr.has(key(x, z))) Y.trubkaPryc(x, z);
    }
    // strom i harampádí se vrátí na svoje místo, při kroku vpřed zase zmizí
    const nejde = [...q.u].reverse().filter(u => {
      const ok = G.neuklid(u);
      if (ok) o.z.unshift(u.i);
      return !ok;
    });
    if (nejde.length) this.ui.toast(`${nejde[0].cs}: materiál už je pryč, nejde to vrátit`, 'x', -1);
    if (q.z.length) G.uklid(q.z, o.u);
    if (q.u.length || q.z.length) {
      G.yv.zoneTex();
      this.ui.hud();
    }
    if ((q.s.m.length || q.s.b.length || q.s.t!.length) && !tov.postavSablonu(G, q.s, 0, 0, true)) {
      // na všechno materiál není: vrátí se, co jde
      const kus = (s: Partial<Sablona>) => tov.postavSablonu(G, { cs: '', w: 0, d: 0, m: [], b: [], ...s }, 0, 0, true);
      let n = 0;
      for (const m of q.s.m) if (!kus({ m: [m] })) n++;
      for (const b of q.s.b) if (!kus({ b: [b] })) n++;
      for (const t of q.s.t!) if (!kus({ t: [t] })) n++;
      if (n) this.ui.toast('Na všechno není materiál', 'x', -1);
    }
    for (const m of q.s.m) {
      const n = Y.mach(m.x, m.z),
        ted = o.s.m.find(q => q.x === m.x && q.z === m.z && q.k === m.k);
      if (n && m.hp) n.hp = Math.min(Y.hpMax(n), ted?.hp || m.hp);
    }
    // krok zpět není oprava ani nový stroj: porucha, dnešní start i náboj v akumulátoru zůstanou, jak byly
    for (const [x, z, k, v] of q.st) {
      const n = Y.mach(x, z);
      if (n?.k !== k) continue;
      // stroj, který celou dobu stál, žil dál: co mezitím spotřeboval, to krok zpět nevrátí
      const ted = o.st.find(q => q[0] === x && q[1] === z && q[2] === k)?.[3];
      Object.assign(n, ted || v);
      // mazlíček je na dvoře jeden a platí ten, kterého si hráč vybral naposled
      if (!ted && n.obl && Y.y.m.some(q => q !== n && q.obl)) delete n.obl;
    }
    Y.index();
    for (const [x, z, k, r, tr] of q.ot) {
      const m = Y.mach(x, z),
        byl = m?.r,
        T = m?.k === k && this.naSmer(m, r);
      if (!T) continue;
      o.ot.push([x, z, k, byl!, T]);
      // potrubí, které stroj odsunul, se vrátí na svoje místo za to, co se za něj dostalo
      const c = cenaStroje('potrubi');
      let chybi = false;
      for (const [a, b] of tr)
        if (!G.can(c)) chybi = true;
        else if (Y.trubka(a, b)) G.pay(c);
      if (chybi) this.ui.toast('Na všechno není materiál', 'x', -1);
    }
    for (const [x, z, k, v] of q.uv) {
      const m = Y.mach(x, z);
      if (m?.k !== k) continue;
      const byl = { lv: m.lv, pr: m.pr && { ...m.pr } };
      if (tov.naStav(G, m, v)) o.uv.push([x, z, k, byl]);
      else this.ui.toast(m.hp > 0 ? 'Na všechno není materiál' : 'Napřed je potřeba ho opravit', 'x', -1);
    }
    for (const [x, z, k, s] of [...q.na].reverse()) {
      const m = Y.mach(x, z);
      if (m?.k !== k) continue;
      const byl = tov.opis(G, m);
      if (!tov.naNastaveni(G, m, s)) this.ui.toast(m.hp > 0 ? 'Na všechno není materiál' : 'Napřed je potřeba ho opravit', 'x', -1);
      o.na.push([x, z, k, byl]);
    }
    if (q.uv.length || q.na.length) Y.index();
    G.solids();
    G.save();
    this.draw();
    return o;
  }
  zpet() {
    const q = this.zpetL.pop();
    if (!q) return void this.ui.toast('Není co vracet', 'x', -1);
    if (this.nekdoStoji(q)) return void (this.zpetL.push(q), this.ui.toast('Někdo tam stojí, počkej, až odejde', 'x', -1));
    this.vpredL.push(this.vrat(q));
    this.sfx('unplace', 0.7);
    this.draw();
  }
  vpred() {
    const q = this.vpredL.pop();
    if (!q) return;
    if (this.nekdoStoji(q)) return void (this.vpredL.push(q), this.ui.toast('Někdo tam stojí, počkej, až odejde', 'x', -1));
    this.zpetL.push(this.vrat(q));
    this.sfx('place', 0.6);
    this.draw();
  }
  // ——— lišta ———
  private draw() {
    // překreslení by hráči vzalo rozepsané jméno šablony
    if (!this.on || this.e.querySelector('.sjm')) return;
    const G = this.G,
      t = this.tool,
      q = (s: string) => this.e.querySelector(s) as HTMLElement,
      c = cil(),
      hot = c ? Math.min(1, hotovoD(c) / davek(c)) : 0;
    this.nv = this.vyzva();
    this.zas = zasoba();
    this.roz = this.rozb().L.length;
    this.lepsi();
    prekresli(
      q('.stc'),
      KATEG.map(([k, cs, i]) => `<button class="tb ${this.cat === k ? 'on' : ''}" data-s="c:${k}" ${T(cs)}>${ic(i)}<span>${cs}</span></button>`).join(
        ''
      ) +
        `<button class="tb ${this.cat === 'sab' ? 'on' : ''}" data-s="c:sab" ${T('Šablony', 'Kus dvora si uložíš a postavíš jinde jedním klikem.')}>${ic('sablona')}<span>Šablony</span></button><button class="tb vyz ${this.nv ? 'jde' : ''}" data-s="vy" ${T(
          'Výzkum',
          c ? c.cs + ': ' + c.h + '.' : 'Vyber, na čem mají ústavy pracovat.',
          c ? [['hotovo', Math.floor(hot * 100) + ' %']] : [],
          'V'
        )}>${ic('vyzkum')}<span>Výzkum</span>${this.nv ? '<em>!</em>' : ''}${c ? `<i class="vp" style="width:${hot * 100}%"></i>` : ''}</button><button class="tb" data-s="pr" ${T('Přehled', 'Kolik se čeho vyrobí za minutu, co brzdí a plánovač.', [], 'P')}>${ic('graf')}<span>Přehled</span></button><i class="gap"></i>${
          this.roz
            ? `<button class="ib opr ${G.can(this.rozb().c) ? '' : 'malo'}" data-s="opr" ${T(
                'Opravit všechno',
                `Poškozených strojů: ${this.roz}. Když je materiálu málo, začne se tím, co stojí.`,
                this.rozb().c.map(([a, n]) => [it(a).cs, `${n} (${mas(G, a)})`] as [string, string])
              )}>${ic('oprava')}<u>${this.roz}</u></button>`
            : ''
        }<button class="ib" data-s="ul" ${T('Zařídit ulici', 'Lampy, lavičky, stromy a sochy před domem.', [], 'Z')}>${ic('lampaU')}</button><button class="ib ${G.fast ? '' : 'on'}" data-s="pz" ${T('Pauza', 'Čas stojí, stavět můžeš dál. Nájezd nepočká.', [], 'mezerník')}><b style="font-size:11px;letter-spacing:.1em;text-indent:.1em">❚❚</b></button><button class="ib ${G.fast > 1 ? 'on' : ''}" data-s="f" ${T('Zrychlit čas', 'Pětkrát rychleji, dokud stavíš.')}><b>▶▶</b></button><button class="ib ${this.zpetL.length ? '' : 'off'}" data-s="z" ${T('Krok zpět', 'Vrátí poslední stavbu i bourání.', [], 'Ctrl Z')}>${ic('undo')}</button><button class="ib" data-s="r" ${T('Otočit', '', [], 'R')}>${ic('tocit')}</button><button class="ib ${t === 'povys' ? 'on' : ''}" data-s="povys" ${this.tipLep()}>${ic('stupen')}${this.lep ? `<u class="lp">${this.lep}</u>` : ''}</button><button class="ib ${t === 'bourat' ? 'on' : ''}" data-s="b" ${T('Bourat', 'Materiál se vrátí. Se Shiftem celou plochu.', [], 'X')}>${ic('bourat')}</button><button class="bt g" data-s="x" ${T('Hotovo', 'Zpátky do světa. Stroje běží dál.', [], 'B')}>${ic('check')}Hotovo</button>`
    );
    prekresli(q('.sts'), this.dlazdice());
    this.hint();
  }
  /** Co jde vzít do ruky: stroje jedné záložky, nebo šablony. */
  private dlazdice(): string {
    const G = this.G,
      t = this.tool;
    if (this.cat === 'sab') {
      return (
        `<button class="sk ${t === 'vzor' ? 'on' : ''}" data-s="vzor" ${T('Nová šablona', 'Táhni myší přes stroje a pásy, které chceš uložit.')}><i class="ik">${ic('plus')}</i><b>Nová šablona</b></button>` +
        `<button class="sk ${t === 'kopie' ? 'on' : ''}" data-s="kopie" ${T('Kopírovat', 'Táhni přes kus dvora a postav ho hned vedle.', [], 'Ctrl C, Ctrl V')}><i class="ik">${ic('kopie')}</i><b>Kopírovat</b></button>` +
        `<button class="sk ${t === 'vystrih' ? 'on' : ''}" data-s="vystrih" ${T('Přestěhovat', 'Táhni přes kus dvora. Zbourá se a jinde ho postavíš jako nový, i když byl poškozený.', [], 'Ctrl X')}><i class="ik">${ic('strih')}</i><b>Přestěhovat</b></button>` +
        (S.sablony || [])
          .map((s, i) => {
            const u = tov.ucetSablony(G, s),
              c = u.c;
            return `<button class="sk ${t === 'sablona' && this.sabI === i ? 'on' : ''} ${G.can(c) ? '' : 'no'}" data-s="s:${i}" ${T(
              s.cs,
              `${mn(s.m.length, 'stroj', 'stroje', 'strojů')} a ${mn(s.b.length, 'díl', 'díly', 'dílů')} pásu.` +
                (u.navic.length ? ' Cena je i s vylepšením, na které máš.' : '') +
                (u.misto ? ` Bez sazenic tu porostou: ${u.misto}.` : ''),
              c.map(([a, n]) => [it(a).cs, `${n} (${mas(G, a)})`] as [string, string]),
              'Klik: vzít do ruky. R otáčí.'
            )}><i class="ma">${this.mapka(s)}</i><b>${s.cs}</b><span>${c
              .slice(0, 3)
              .map(([a, n]) => `<u class="${G.count(a) >= n ? '' : 'no'}">${im(a)}${n}</u>`)
              .join(
                ''
              )}</span><s class="jm" data-s="sj:${i}" ${T('Přejmenovat')}>${ic('note')}</s><s class="${this.sxJo === i ? 'jo' : ''}" data-s="sx:${i}" ${T('Zahodit šablonu', 'Klikni dvakrát.')}>${ic('x')}</s></button>`;
          })
          .join('')
      );
    }
    // o strojích z cizích krajů se dozvíš, až když jejich věc jednou držíš v ruce
    let o = PORADI.filter(k => STAVBY[k]!.cat === this.cat && !neznamy(k))
      .sort((a, b) => +!umiStavet(a) - +!umiStavet(b))
      .map(k => {
        const d = STAVBY[k]!,
          // kdo drží kopii i s vylepšením, tomu karta řekne, co za ni opravdu dá
          cena = t === k ? this.cenaV(k) : cenaStroje(k),
          ok = G.can(cena);
        if (!umiStavet(k))
          return `<button class="sk zam" data-s="vy:${d.v}" ${T(d.cs, d.h[0].toUpperCase() + d.h.slice(1) + '.', [], 'Nejdřív výzkum: ' + UZEL[d.v!].cs + '. Klik ho ukáže.')}><i style="background-image:url(${this.pic[k]})"></i>${ic('zamek')}<b>${d.cs}</b></button>`;
        return `<button class="sk ${t === k ? 'on' : ''} ${ok ? '' : 'no'} ${cena.length > 3 ? 'c4' : ''}" data-s="k:${k}" ${T(
          d.cs,
          d.h[0].toUpperCase() + d.h.slice(1) + '.',
          [
            ...cena.map(([i, n]) => [it(i).cs, `${n} (${mas(G, i)})`] as [string, string]),
            ...(d.kw ? [[d.kw > 0 ? 'bere' : 'dává', (d.kw > 0 ? d.kw : kwTady(G.c.id, k)) + ' kW'] as [string, string]] : []),
            ...(remesloK(G.c.id, k) ? [['řemeslo města', `+${Math.round(remesloK(G.c.id, k) * 100)} %`, 1] as any] : []),
            ...(k === 'sloup' ? [['k dalšímu sloupu', mn(Math.floor(DRAT), 'políčko', 'políčka', 'políček')] as [string, string]] : []),
            ...(dosahStavby(k) ? [['dosah', mn(Math.round(dosahStavby(k)), 'políčko', 'políčka', 'políček')] as [string, string]] : []),
            ...(d.kour ? [['kouří', String(d.kour)] as [string, string]] : []),
            ...(k === 'sklad' ? [['místa na každou věc', `${this.Y.cap()} → ${this.Y.cap() + 60}`] as [string, string]] : [])
          ],
          this.Y.tally(k) ? 'Na dvoře už stojí ' + this.Y.tally(k) + '.' : ''
        )}><i style="background-image:url(${this.pic[k]})"></i><b>${d.cs}</b><span>${cena.map(([i, n]) => `<u class="${G.count(i) >= n ? '' : 'no'}">${im(i)}${n}</u>`).join('')}</span></button>`;
      })
      .join('');
    // co se staví od podvozku, neleží na dvoře, ale v ruce to začíná stejně
    if (this.cat === 'pasy')
      o += dilaTu(this.G.c)
        .map(
          d =>
            `<button class="sk ${G.can(d.kos) ? '' : 'no'}" data-s="dilo:${d.t}" ${T(
              d.cs,
              d.p,
              d.kos.map(([i, n]) => [it(i).cs, `${n} (${mas(G, i)})`] as [string, string]),
              vrakyTu().some(a => a.dil && a.t === d.t) ? 'Jedna kostra už venku čeká. Klikem ji doděláš.' : ''
            )}>${autoIm(d.t, true)}<b>${d.cs}</b><span>${d.kos.map(([i, n]) => `<u class="${G.count(i) >= n ? '' : 'no'}">${im(i)}${n}</u>`).join('')}</span></button>`
        )
        .join('');
    return o;
  }
  private nv = false;
  /** co bylo po ruce, když se lišta kreslila */ private zas = '';
  private sabI = -1;
  /** šablona, u které už hráč jednou klikl na křížek */ private sxJo = -1;
  /** Vlastní jméno šablony: píše se rovnou do dlaždice. */
  private pojmenuj(i: number) {
    const s = S.sablony?.[i],
      b = this.e.querySelector(`.sk[data-s="s:${i}"] b`);
    if (!s || !b) return;
    const p = el(`<input class="sjm" maxlength="18" value="${s.cs.replace(/"/g, '')}">`) as HTMLInputElement;
    b.replaceWith(p);
    p.focus();
    p.select();
    let hot = false;
    const uloz = () => {
      if (hot) return;
      hot = true;
      p.classList.remove('sjm');
      s.cs = p.value.replace(/[<>&"|;=]/g, '').trim() || s.cs;
      save();
      poKliku(() => this.on && this.draw());
    };
    p.addEventListener('blur', uloz);
    p.addEventListener('click', ev => ev.stopPropagation());
    p.addEventListener('keydown', ev => klavPole(ev, p, uloz));
  }
  /** Ústavy nemají co dělat, i když by mohly. */
  private vyzva() {
    return !cil() && (this.Y.tally('ustav') > 0 || this.G.count('v_cerv') > 0) && VYZKUM.some(otevreny);
  }
  /** Šablona zmenšená na obrázek: stroje jako kostky, pásy jako čáry. */
  private mapka(s: Sablona) {
    const B: Record<string, string> = {
      vyroba: '#b98a4a',
      dily: '#a9b069',
      veda: '#8fa9c9',
      jidlo: '#7fa85a',
      proud: '#e6c14e',
      pasy: '#8f8b78',
      obrana: '#c0614a'
    };
    return `<svg viewBox="-1 -1 ${s.w + 2} ${s.d + 2}">${(s.t || []).map(([x, z]) => `<rect x="${x + 0.3}" y="${z + 0.3}" width=".4" height=".4" fill="#6f93a8"/>`).join('')}${s.b
      .map(b => `<rect x="${b.x + 0.15}" y="${b.z + 0.15}" width=".7" height=".7" fill="${['#5d5a4a', '#96502f', '#456b8c'][b.l || 0]}"/>`)
      .join('')}${s.m
      .map(m => {
        const [w, d] = rozmer(m.k, m.r);
        return `<rect x="${m.x + 0.06}" y="${m.z + 0.06}" width="${w - 0.12}" height="${d - 0.12}" rx=".2" fill="${B[STAVBY[m.k as K]!.cat]}"/>`;
      })
      .join('')}</svg>`;
  }
  /** Dokud chybí první pás, svítí políčka, kam patří. */
  private mezera = 0;
  private chybi: [number, number][] = [];
  private dira() {
    // kdo zrovna píše jméno šablony, toho pás do ruky nevyruší: počká, až dopíše
    if (this.e?.contains(document.activeElement) && document.activeElement?.matches('input,textarea')) return;
    const D = this.G.chybiPas(),
      n = this.mezera;
    this.mezera = D.length;
    this.chybi = D;
    this.G.yv.showDira(D.map(([x, z]) => [x, z, this.smerPasu(x, z)]));
    // rypadlo se právě rozjelo a chybí mu pás: rovnou do ruky, ať svítící políčka něco říkají
    if (!n && D.length && !this.tool) {
      this.cat = 'pasy';
      this.tool = 'pas';
      this.info = '';
      this.draw();
    }
    if (!!n !== !!D.length) this.hint();
  }
  /** bad = proč to nejde; uklid = co stavba napřed uklidí */
  private hint(bad = '', uklid = '') {
    if (!this.on) return;
    const h = this.e.querySelector('.sth') as HTMLElement,
      t = this.tool,
      d = t && !NENI_STROJ.has(t) ? STAVBY[t as K] : null,
      s =
        bad ||
        uklid ||
        this.info ||
        (!this.G.fast && !t
          ? 'Čas stojí. Mezerník ho zase pustí.'
          : t === 'bourat'
            ? 'Klikni nebo táhni, co má zmizet. Shift bere celou plochu.'
            : t === 'pas' && this.mezera
              ? this.mezera > 1
                ? 'Táhni myší po oranžových políčkách. Pás se natočí sám.'
                : 'Klikni na oranžové políčko. Pás se natočí sám.'
              : t === 'vzor'
                ? 'Táhni myší přes kus dvora, který chceš uložit.'
                : t === 'kopie'
                  ? 'Táhni přes kus dvora, který chceš zkopírovat.'
                  : t === 'vystrih'
                    ? 'Táhni přes kus dvora, který chceš přestěhovat.'
                    : t === 'povys'
                      ? 'Klikni na stroj se šipkou, nebo táhni přes víc strojů i pásů.'
                      : t === 'sablona'
                        ? `<b>${this.sab?.cs}</b> · klikni, kam ji postavit. R otáčí.`
                        : t === 'podchod' && this.kotva
                          ? 'Teď klikni, kde má vyjet ven.' + (this.dos ? ` <b>${this.dos}</b>` : '')
                          : d
                            ? `<b>${d.cs}</b> · ${this.dos || d.h}${d.kw && d.kw > 0 ? ` · ${d.kw} kW` : d.kw ? ` · dá ${kwTady(this.G.c.id, t!)} kW` : ''}`
                            : this.Y.y.m.length
                              ? 'Q kapátko · R otočit · Ctrl C kopie · F1 všechny klávesy'
                              : 'Vyber stroj dole a klikni na dvůr.');
    if ((h as any)._h !== s) {
      h.innerHTML = s;
      (h as any)._h = s;
    }
    h.classList.toggle('bad', !!bad);
  }
  /** Řádek pod myší, když není nic v ruce: co to je a co mu je. */
  private popis(px: number, pz: number) {
    const Y = this.Y,
      v = this.pred(px, pz),
      { m, tr } = v < 0 ? this.pod(px, pz) : { m: null, tr: false };
    if (m) {
      const [s, ok] = stavStroje(this.ui, m),
        r = Y.rec(m);
      this.info = `<b>${STAVBY[m.k as K]!.cs}</b> · ${r?.out ? it(r.out).cs.toLowerCase() + ' · ' : ''}<span class="${ok}">${s}</span>${this.G.yv.lepsi.has(m) ? ` · <span class="lp">${ic('stupen')}jde vylepšit</span>` : ''}`;
    } else if (v < 0 && Y.belt(Math.floor(px), Math.floor(pz))) {
      // pás řekne, co veze, kam to jde a proč to případně stojí
      const b = Y.belt(Math.floor(px), Math.floor(pz))!,
        k = Y.konec(b),
        L = [...new Set([...b.its.map(q => q[0]), ...(Y.src.get(b) || [])])].slice(0, 4).map(i => it(i).cs.toLowerCase()),
        cs = k.m ? STAVBY[k.m.k as K]!.cs.toLowerCase() : '',
        stoji = k.m && k.i && k.m.k !== 'vyhybka' && !Y.accept(k.m, k.i);
      this.info = `<b>Pás</b> · ${L.join(', ') || 'prázdný'} · ${
        !k.m
          ? '<span class="no">nikam nevede</span>'
          : stoji && k.m.k === 'sklad'
            ? '<span class="no">sklad je plný</span>'
            : stoji && !Y.patri(k.m, k.i)
              ? `<span class="no">${cs}: ${it(k.i).cs.toLowerCase()} sem nepatří</span>`
              : `<span class="ok">→ ${cs}${stoji && Y.plno(k.m, k.i) ? ': ' + Y.plno(k.m, k.i) : ''}</span>`
      }`;
    } else if (tr) this.info = `<b>${STAVBY.potrubi!.cs}</b> · ${STAVBY.potrubi!.h}`;
    else {
      const h = v < 0 && Y.heaps.find(h => px >= h.x && px < h.x + 3 && pz >= h.z && pz < h.z + 3);
      this.info = h
        ? `<b>${jmHaldy(h)}</b> · ${h.q && h.q > 1 ? `kope se ${String(h.q).replace('.', ',')}× rychleji` : 'rypadlo musí stát hned vedle'} · nevytěží se`
        : this.popisVeci(px, pz);
    }
    this.hint();
  }
  /** Bourání: co zmizí, dostane červený rámeček a lišta to pojmenuje. */
  private popisBourani(px: number, pz: number) {
    const c = this.cil(px, pz);
    this.G.yv.showRect(c ? c.r : null, true);
    this.info = c
      ? `<b>${c.cs}</b> · ${c.i == null ? 'zbourá se a materiál se vrátí celý' : 'uklidí se · ' + minuty(praceUklidu(this.Y.E.props[c.i])[0])}`
      : '';
    this.hint();
  }
  /** Co by se klikem zbouralo: stroj, pás, potrubí, nebo věc ze dvora. */
  private cil(px: number, pz: number): { x: number; z: number; r: [number, number, number, number]; cs: string; i?: number } | null {
    const Y = this.Y,
      x = Math.floor(px),
      z = Math.floor(pz),
      v = this.pred(px, pz, true),
      { m, b, tr } = v < 0 ? this.pod(px, pz) : { m: null, b: null, tr: false };
    if (m) {
      const [w, d] = Y.size(m.k, m.r);
      return { x: m.x, z: m.z, r: [m.x, m.z, m.x + w - 1, m.z + d - 1], cs: STAVBY[m.k as K]!.cs };
    }
    if (b || tr) return { x, z, r: [x, z, x, z], cs: b ? (b.u ? 'Podchod' : 'Pás') : 'Potrubí' };
    const i = this.podMysi(px, pz, true);
    if (i < 0) return null;
    const q = propBox(Y.E.props[i]);
    return { x, z, r: [q.x, q.z, q.x + q.w - 1, q.z + q.h - 1], cs: PROPS[Y.E.props[i].k].cs, i };
  }
  /** Strom, lavička nebo suť pod myší: jde to pryč? */
  private popisVeci(px: number, pz: number): string {
    const i = this.podMysi(px, pz);
    if (i < 0) return '';
    const p = this.Y.E.props[i],
      k = p.k;
    return `<b>${PROPS[k].cs}</b> · ${p.sta ? procStoji(p) : p.ul ? 'klikni a rozeber · přenést jde v ulici (Z)' : uklidit(p) ? `klikni a ${STROMY.has(k) ? 'pokácej' : p.okl === 'vagon' ? 'rozeber' : 'ukliď'} · ${minuty(praceUklidu(p)[0])}` : procZustane(k)}`;
  }
  /** Materiál, který se v téhle záložce hodí: napřed to, co chce nejvíc strojů. */
  private maty(): string[] {
    if (this.cat === 'sab') return MAT;
    const n: Record<string, number> = {};
    for (const k of PORADI) {
      if (STAVBY[k]!.cat !== this.cat || !umiStavet(k)) continue;
      for (const [i] of cenaStroje(k)) n[i] = (n[i] || 0) + (this.tool === k ? 50 : 1);
    }
    const L = Object.keys(n)
      .sort((a, b) => n[b] - n[a] || MAT.indexOf(b) - MAT.indexOf(a))
      .slice(0, 12);
    if (this.cat === 'veda') L.push(...VYKRESY.filter(i => this.G.count(i) > 0));
    return L;
  }
  /** Zvenku: něco se změnilo, lišta se překreslí. */
  obnov() {
    if (this.on && !this.podokno) this.draw();
  }
  private mats() {
    const G = this.G,
      Y = this.Y,
      h = this.e.querySelector('.stm') as HTMLElement,
      s =
        (['warm', 'water', 'food', 'nrg'] as const)
          .filter(k => S[k] < 35)
          .map(k => `<span class="no">${ic(k)}${Math.round(S[k])}</span>`)
          .join('') +
        this.maty()
          .map(i => `<span ${T(ITEMS[i].cs, 'U sebe a v zásobách.')}>${im(i)}${G.count(i)}</span>`)
          .join('') +
        `<span class="kw ${Y.kwNeed > Y.kw ? 'no' : ''}" ${T('Proud', 'Kolik stroje chtějí a kolik ho je.', [
          ['chtějí', Math.round(Y.kwNeed) + ' kW'],
          ['je', Math.round(Y.kw) + ' kW']
        ])}>${ic('bolt')}${Math.round(Y.kwNeed)}/${Math.round(Y.kw)}</span>`;
    if ((h as any)._h !== s) {
      h.innerHTML = s;
      (h as any)._h = s;
    }
  }
  /** Co výrobu brzdí, jednou větou. Klik udělá to, co pomůže. */
  private uzko: { sig: string; f: () => void } = { sig: '', f: () => {} };
  private vazne() {
    const G = this.G,
      Y = this.Y,
      B = brzdy(Y),
      male = (i: string) => ITEMS[i].cs.toLowerCase(),
      // co si hráč omezil sám, to mu nikdo nevyčítá
      P = B.filter(b => b.proc === 'plno' && b.out && Y.plny(b.out) && !(G.c.lim && b.out in G.c.lim)),
      b = B.find(b => b.proc !== 'plno'),
      n = P.reduce((a, b) => a + b.n, 0),
      roz = this.rozb().L.filter(m => m.hp <= 0).length,
      jm = b ? STAVBY[b.k as K]!.cs : '',
      uz = b?.kde.m && b.proc !== 'proud' ? stavStroje(this.ui, b.kde.m)[0] : '',
      // s jedním rypadlem a bez jediného zdroje proud ještě nikomu nechybí
      bezZdroje = Y.kw <= 0,
      brzy = b?.proc === 'proud' && bezZdroje && Y.y.m.filter(m => (STAVBY[m.k as K]?.kw || 0) > 0).length < 2,
      mimo = b?.proc === 'proud' && !bezZdroje && !!b.kde.m && (Y.rt.get(b.kde.m)?.net ?? -1) < 0;
    let q: { ic: string; t: string; zle?: boolean; tip: string; klik: string; f: () => void } | null = null;
    if (roz)
      q = {
        ic: 'oprava',
        zle: true,
        t: `${mn(roz, 'stroj je rozbitý', 'stroje jsou rozbité', 'strojů je rozbitých')}`,
        tip: 'Spraví se všechno naráz. Když je materiálu málo, začne se tím, co stojí.',
        klik: 'Klik: opravit vše.',
        f: () => this.cmd('opr')
      };
    else if (b && !brzy && (!n || b.n > n))
      q =
        b.proc === 'proud'
          ? mimo
            ? {
                ic: 'bolt',
                zle: true,
                t: `${jm} není na síti`,
                tip: `Nedosáhne na něj žádný sloup. Bez proudu jede na ${RUCNE * 100} %.`,
                klik: 'Klik: ukáže to.',
                f: () => this.ukaz(b.kde)
              }
            : {
                ic: 'bolt',
                zle: true,
                t: bezZdroje ? 'Stroje jedou bez proudu' : `Málo proudu: ${Math.round(Y.kw)} z ${Math.round(Y.kwNeed)} kW`,
                tip: bezZdroje ? `Rukama jedou jen na ${RUCNE * 100} %. Postav zdroj a spoj ho s nimi sloupy.` : 'Stroje jedou pomaleji nebo stojí.',
                klik: 'Klik: co dává proud.',
                f: () => this.cmd('c:proud')
              }
          : {
              ic: 'uzka',
              zle: true,
              t:
                b.proc === 'konec'
                  ? 'Podchod nemá druhý konec'
                  : `${b.duv[0].n > 1 ? b.duv[0].n + '× ' : ''}${jm}: ${uz.charAt(0).toLowerCase()}${uz.slice(1)}`,
              tip:
                b.duv.length > 1
                  ? `Tady výroba vázne. ${b.duv
                      .slice(1, 3)
                      .map(d => `${d.n}× ${d.kde.m ? stavStroje(this.ui, d.kde.m)[0].toLowerCase() : ''}`)
                      .join(', ')}.`
                  : 'Tady výroba vázne.',
              klik: 'Klik: ukáže to.',
              f: () => this.ukaz(b.kde)
            };
    else if (n) {
      const L = P.map(b => male(b.out)),
        muze = umiStavet('sklad');
      q = {
        ic: 'crate',
        t: `Sklad je plný: ${L.slice(0, 3).join(', ')}${L.length > 3 ? ' a další' : ''}`,
        tip: `Kvůli tomu stojí ${mn(n, 'stroj', 'stroje', 'strojů')}. Zásoby použij nebo prodej, případně postav další sklad: přidá 60 kusů od všeho.`,
        klik: muze ? 'Klik: sklad do ruky.' : 'Klik: ukáže to.',
        f: () => {
          if (!muze) return this.ukaz(P[0].kde);
          this.cat = STAVBY.sklad!.cat;
          this.cmd('k:sklad');
        }
      };
    }
    const h = this.e.querySelector('.stl') as HTMLElement,
      sig = q ? q.t + q.tip : '';
    if (q) this.uzko.f = q.f;
    if (sig === this.uzko.sig && !!h.querySelector('.stv') === !!q) return;
    this.uzko.sig = sig;
    h.querySelector('.stv')?.remove();
    if (q)
      h.append(el(`<button class="stv ${q.zle ? 'zle' : ''}" data-s="vazne" ${T(q.t, q.tip, [], q.klik)}>${ic(q.ic)}<span>${q.t}</span></button>`));
  }
  /** Poškozené stroje a cena opravy všech naráz. */
  private rozb() {
    return this.G.rozbite();
  }
  private roz = 0;
  /** kolik strojů jde hned vylepšit */ private lep = 0;
  /** Spočítá, co jde vylepšit, a dá to vědět šipkám na dvoře. S jiným strojem v ruce šipky nepřekážejí. */
  private lepsi(): number {
    const L = tov.jdeVylepsit(this.G).filter(q => q.ok);
    this.G.yv.lepsi = new Set(!this.tool || this.tool === 'povys' ? L.map(q => q.m) : []);
    return (this.lep = L.length);
  }
  private tipLep(): string {
    const V = tov.jdeVylepsit(this.G),
      P = new Map<string, [number, number]>();
    for (const { m, ok } of V) {
      const p = P.get(m.k) || [0, 0];
      P.set(m.k, [p[0] + 1, p[1] + (ok ? 1 : 0)]);
    }
    const dal = STUPNE.find(s => s.v && !maVyz(s.v)),
      R = [...P].slice(0, 7).map(([k, [n, ok]]) => [STAVBY[k as K]!.cs, ok ? `${ok}×` : 'chybí materiál', ok ? 1 : -1] as [string, string, number]);
    if (dal && !V.length) R.push(['další stupeň', `výzkum ${UZEL[dal.v].cs}`, 0]);
    return T(
      'Vylepšit',
      this.lep
        ? 'Klikni na stroj se zlatou šipkou, nebo táhni přes víc strojů i pásů naráz.'
        : V.length
          ? 'Na další stupeň chybí materiál.'
          : 'Stroje teď výš nejdou. Pásy ano, táhni přes ně.',
      R as any,
      'U'
    );
  }
  frame(dt: number) {
    if (!this.on) return;
    // výzkum, ranní zprávy, porucha stroje: stavění počká pod oknem a pak pokračuje
    if (this.G.mode === 'okno') return void (this.podokno = true);
    if (this.podokno) {
      this.podokno = false;
      if (this.G.mode === 'volno') this.draw();
    }
    if (this.G.mode !== 'volno') {
      this.close();
      return;
    }
    this.tR -= dt;
    if (this.tR <= 0) {
      this.tR = 0.4;
      this.mats();
      this.vazne();
      this.dira();
      // řádek pod myší nesmí zestárnout, když se stroj mezitím opravil nebo zasekl
      if (!this.tool && this.info && this.gx != null) this.popis(this.gx, this.gz!);
      // přibylo nebo ubylo materiálu: ceny v liště se srovnají i s čísly u surovin
      const zas = zasoba();
      const c = cil(),
        vp = this.e.querySelector('.vp') as HTMLElement;
      const bylo = this.lep;
      if (zas !== this.zas || this.lepsi() !== bylo || this.vyzva() !== this.nv || !!c !== !!vp || this.rozb().L.length !== this.roz) this.draw();
      else if (c && vp) vp.style.width = Math.min(100, (hotovoD(c) / davek(c)) * 100) + '%';
      // stavba v ruce se přebarví, i když se myší nehne: materiál dorazí sám
      if (this.tool && this.gx != null && !this.pts.size && this.G.yv.vRuce) this.ghost(this.gx, this.gz!);
      this.G.look2();
    }
    const c = this.G.cam;
    if (c && this.pan[0] | this.pan[1]) {
      const v = (dt * 16) / this.G.zoom,
        [r, u] = this.pan;
      c.x += (r - u) * v * 0.7;
      c.z += (-r - u) * v * 0.7;
      this.lim();
    }
    this.dorovnej();
  }
  pan: [number, number] = [0, 0];
  /** kam se naposled najelo z Přehledu: i kolem vzdáleného dvora se dá s obrazem hýbat */ private stred: P2 | null = null;
  /** Obraz se smí odsunout jen kousek od hráče nebo od dvora, na který hra sama najela. Mezi nimi neskáče, drží se toho bližšího. */
  private lim() {
    const c = this.G.cam!,
      E = this.Y.E,
      me = this.G.me,
      [x, z] = [[me.px, me.pz] as P2, ...(this.stred ? [this.stred] : [])]
        .map(([sx, sz]): P2 => [
          clamp(c.x, Math.max(0, sx - OKRUH), Math.min(E.w, sx + OKRUH)),
          clamp(c.z, Math.max(0, sz - OKRUH), Math.min(E.h, sz + OKRUH))
        ])
        .reduce((a, b) => (Math.hypot(b[0] - c.x, b[1] - c.z) < Math.hypot(a[0] - c.x, a[1] - c.z) ? b : a));
    c.x = x;
    c.z = z;
    this.G.e.snap(c.x, 0.9, c.z);
  }
  // ——— ukazatel ———
  private at(x: number, y: number) {
    return this.G.e.screenToPlane(x, y, 0);
  }
  /** na co dosáhne stavba v ruce, píše se do lišty */ private dos = '';
  gx: number | null = null;
  gz: number | null = null;
  /** dlaždice pod myší */ hx: number | null = null;
  hz: number | null = null;
  private ghost(px: number, pz: number) {
    this.gx = px;
    this.gz = pz;
    const k = this.tool;
    if (k === 'sablona') return this.plan(px, pz);
    if (!k || NENI_STROJ.has(k)) return;
    if (k === 'podchod' && this.kotva) return this.nahledPodchodu(Math.floor(px), Math.floor(pz));
    const s = k as K,
      [w, d] = this.Y.size(s, this.r),
      x = Math.round(px - w / 2),
      z = Math.round(pz - d / 2),
      y = this.why(s, x, z),
      cena = this.cenaV(s),
      poor = !this.G.can(cena),
      dos = JE_PAS(k) ? null : dosahy(this.Y, s, x + w / 2, z + d / 2, undefined, this.r);
    this.G.yv.showDosah(dos ? dos.L : null);
    this.dos =
      s === 'pole' || s === 'vrt'
        ? `tady dá: ${this.Y.umim(STAVBY[s]!.recs!)
            .map(q => it(q.out).cs.toLowerCase())
            .join(', ')}${s === 'pole' ? ' · ' + slovyRoste(this.Y.c.kraj) : ''}`
        : s === 'tavic' && !this.Y.env.snih
          ? 'teď tu není sníh, co tavit' + kdoVyrobi(this.Y, 'voda', 'vodu')
          : dos?.t || '';
    this.G.yv.showGhost(s, x, z, JE_PAS(k) && !y ? this.smerPasu(x, z) : this.r, !y && !poor);
    this.hint(y || (poor ? this.malo(cena) : ''), this.uklidi(this.vCeste(this.Y.cells({ k: s, x, z, r: this.r }))) || this.navicV(s));
  }
  /** Věci, které na těch políčkách stojí a jdou uklidit. */
  private vCeste(C: P2[]): number[] {
    const o = new Set<number>();
    for (const [a, b] of C) {
      const i = this.prop(a, b);
      if (i >= 0) o.add(i);
    }
    return [...o];
  }
  /** Co se před stavbou uklidí a kolik to dá práce. */
  private uklidi(I: number[]): string {
    if (!I.length) return '';
    const c = this.G.uklidCena(I),
      n = new Map<string, number>();
    for (const i of I) {
      const cs = PROPS[this.Y.E.props[i].k].cs;
      n.set(cs, (n.get(cs) || 0) + 1);
    }
    return `Napřed se uklidí: <b>${[...n].map(([cs, k]) => (k > 1 ? k + '× ' : '') + cs).join(', ')}</b> · ${minuty(c.min)} · odpočinek −${c.nrg}`;
  }
  /** Políčka, která zabere celá šablona. */
  private polickaSablony(s: Sablona, x: number, z: number): P2[] {
    return [
      ...s.m.flatMap(m => this.Y.cells({ ...m, x: x + m.x, z: z + m.z })),
      ...s.b.map(b => [x + b.x, z + b.z] as P2),
      ...(s.t || []).map(([a, b]) => [x + a, z + b] as P2)
    ];
  }
  /** Co na stavbu chybí a kolik toho je potřeba sehnat. */
  private malo(c: [string, number][]) {
    const L = c.filter(([i, n]) => this.G.count(i) < n).map(([i, n]) => `${it(i).cs.toLowerCase()} ${n - this.G.count(i)}×`);
    return 'Chybí ' + L.slice(0, 3).join(', ') + (L.length > 3 ? ' a další' : '');
  }
  /** Šablona pod myší: kam padne a co jí vadí. */
  private plan(px: number, pz: number) {
    const s = this.sab!,
      x = Math.round(px - s.w / 2),
      z = Math.round(pz - s.d / 2),
      j = tov.sablonaJde(this.G, s, x, z, this.uklidim),
      // rypadlo bez haldy se vynechá i s tím, co by se kvůli němu uklízelo
      bude = tov.naMiste(this.G, s, x, z, this.uklidim),
      uklid = this.vCeste(this.polickaSablony(bude, x, z)),
      vadi = j.vadi || this.G.uklidCena(uklid).ne,
      ucet = tov.ucetSablony(this.G, bude),
      cena = ucet.c,
      poor = !this.G.can(cena);
    this.gx = px;
    this.gz = pz;
    this.G.yv.showPlan(s, x, z, !vadi && !poor);
    this.hint(
      vadi || (poor ? this.malo(cena) : ''),
      this.uklidi(uklid) ||
        [
          ucet.navic.length
            ? `I s vylepšením, to vezme navíc: <b>${ucet.navic.map(([i, n]) => `${n}× ${it(i).cs.toLowerCase()}`).join(', ')}</b>`
            : '',
          ucet.misto ? `Bez sazenic tu porostou: <b>${ucet.misto}</b>` : ''
        ]
          .filter(Boolean)
          .join(' · ')
    );
    return { x, z, uklid, bude, ok: !vadi && !poor };
  }
  /** Když v cestě stojí sám hráč, tak ať se to dozví. */
  private kdoStoji = (w: string, C: P2[]) =>
    w === 'Někdo tu stojí' && C.some(([a, b]) => this.G.me?.x === a && this.G.me?.z === b) ? 'Stojíš v cestě' : w;
  private uklidim = (a: number, b: number) => this.prop(a, b) >= 0;
  private why(k: K, x: number, z: number): string {
    const C = this.Y.cells({ k, x, z, r: this.r }),
      w = this.Y.why(k, x, z, this.r, (a, b) => !tov.nekdoTu(this.G, a, b), this.uklidim);
    return w === 'Překáží' ? this.coPrekazi(C) : w === 'Mimo tvůj dvůr' ? this.ciJe(C) : this.kdoStoji(w, C) || this.G.uklidCena(this.vCeste(C)).ne;
  }
  /** Ke kterému vchodu místo patří: dvůr jde až tam, kam to má ze všech dveří nejblíž hráč. */
  private ciJe(C: P2[]): string {
    const E = this.Y.E,
      [a, b] = C.find(q => !this.Y.inZone(...q))!,
      e = E.lvl.in(a, b) ? nejblizDvere(E, a, b) : undefined,
      B = this.G.c.base;
    if (!e) return 'Mimo tvůj dvůr';
    const moje = this.G.c.houses[e.b + '/' + e.sec]?.mine || (e.b === B.b && e.sec === B.sec);
    return moje ? 'Ke dveřím musí zůstat průchod' : `Mimo tvůj dvůr. Patří k: ${jmenoDomu(E.blds[e.b], e.sec)}`;
  }
  /** Která věc nebo dům stavbě stojí v cestě a proč nejde pryč. */
  private coPrekazi(C: P2[]): string {
    const E = this.Y.E;
    for (const [a, b] of C) {
      if (!E.lvl.solid[E.lvl.i(a, b)] || this.uklidim(a, b)) continue;
      if (E.blds.some(d => a >= d.x && b >= d.z && a < d.x + (d.dir ? d.D : d.L) && b < d.z + (d.dir ? d.L : d.D))) return 'Tady stojí dům';
      if (this.Y.heaps.some(h => a >= h.x && a < h.x + 3 && b >= h.z && b < h.z + 3)) return 'Tady je halda, tu jen vykopeš';
      const i = this.vec(a, b);
      if (i >= 0) return `${PROPS[E.props[i].k].cs}: ${E.props[i].sta ? procStoji(E.props[i]) : procZustane(E.props[i].k)}`;
    }
    return 'Tady je překážka';
  }
  /** Uvolní místo pro stavbu. */
  private uvolni(C: P2[]): boolean {
    const I = this.vCeste(C);
    if (!I.length) return true;
    if (!this.G.uklid(I, this.krok?.u)) return false;
    if (this.G.yv.grid.visible) this.G.yv.zoneTex();
    return true;
  }
  down(ev: PointerEvent) {
    this.pts.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (this.pts.size === 2) {
      const [a, b] = [...this.pts.values()];
      this.pin = Math.hypot(a[0] - b[0], a[1] - b[1]);
      this.mode = 'pinch';
      this.pend = null;
      this.st = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      this.G.yv.showGhost(null);
      return;
    }
    this.st = [ev.clientX, ev.clientY];
    this.moved = false;
    const p = this.at(...this.st),
      x = Math.floor(p.x),
      z = Math.floor(p.z);
    // Shift jako ve Factoriu: pravé tlačítko nastavení vezme, levé ho vloží
    if (ev.shiftKey && !this.tool) {
      const { m } = this.pod(p.x, p.z);
      if (ev.button === 2 && m) {
        this.vzorM = tov.opis(this.G, m);
        this.ui.toast('Nastavení zkopírováno', 'kopie', 1);
        audio.sfx('click');
        this.mode = '';
        this.pts.delete(ev.pointerId);
        return;
      }
      if (ev.button === 0 && this.vzorM) {
        this.zacniKrok();
        this.mode = 'nastav';
        if (m) this.vloz(m);
        return;
      }
    }
    if (ev.button === 1 || ev.button === 2) {
      this.mode = 'pan';
      return;
    }
    if (ev.pointerType !== 'mouse' && this.tool && (KRESLI.has(this.tool) || this.tool === 'bourat' || OBDEL.has(this.tool))) {
      this.mode = 'pend';
      this.pend = [x, z];
      return;
    }
    this.begin(x, z, p.x, p.z, ev.pointerType === 'mouse', ev.shiftKey);
  }
  private pend: [number, number] | null = null;
  private vloz(m: Mach) {
    if (!this.vzorM || m.k !== this.vzorM.k || (this.last && this.last.x === m.id)) return;
    this.last = { x: m.id, z: 0 };
    const byl = JSON.stringify(tov.opis(this.G, m));
    let chybi: string[] = [];
    this.nastav(m, () => (chybi = tov.nastavPodle(this.G, m, this.vzorM!)));
    const [x, z] = this.Y.mid(m);
    // potvrdí se jen to, co se povedlo; co k tomu chybělo, to se řekne
    if (!chybi.length || byl !== JSON.stringify(tov.opis(this.G, m))) this.ui.float([x, 1.8, z], 'Nastaveno', '#cfe08a');
    if (chybi.length) this.ui.toast('Chybí ' + chybi.map(i => it(i).cs.toLowerCase()).join(', '), this.Y.def(m.k).ic || 'x', -1);
    audio.sfx('click', { vol: 0.6 });
  }
  private begin(x: number, z: number, px: number, pz: number, mys = false, shift = false) {
    const t = this.tool,
      Y = this.Y;
    if (t && JE_PAS(t)) {
      this.zacniKrok();
      this.mode = 'draw';
      this.last = null;
      this.had = false;
      // chybějící pás: políčka mají směr dopředu, ať je hráč táhne odkud chce
      this.trasa = new Map(this.chybi.map(([a, c]) => [key(a, c), this.smerPasu(a, c)]));
      const m = Y.mach(x, z),
        b = Y.belt(x, z);
      if (m) this.last = { x, z, mach: true };
      else if (b) {
        this.last = { x, z, own: true };
        // rychlejší pás starý rovnou vylepší, stejný ho klepnutím otočí; na křížení se napřed čeká, kterým směrem se potáhne
        if (!b.x2 && (STUPEN_PASU[t as K] || 0) > (b.l || 0)) this.lay(x, z, b.d);
        else this.had = true;
      } else if (this.lay(x, z, this.smerPasu(x, z))) this.last = { x, z, own: true };
    } else if (t === 'podchod') {
      this.mode = 'draw';
      if (!this.kotva) {
        const w = this.why('podchod', x, z);
        if (w) {
          this.hint(w);
          audio.sfx('miss', { vol: 0.5 });
          this.mode = '';
          return;
        }
        this.kotva = [x, z];
        this.had = false;
        audio.sfx('click', { vol: 0.5 });
      } else this.had = true;
      this.nahledPodchodu(x, z);
    } else if (t === 'plot' || t === 'zed' || t === 'potrubi') {
      this.zacniKrok();
      this.mode = 'draw';
      this.last = { x, z };
      this.kus(t, x, z, false);
    } else if (t === 'bourat') {
      if (shift) {
        this.mode = 'draw';
        this.obdel = 'vybour';
        this.vz0 = [x, z];
        this.G.yv.showRect([x, z, x, z], true);
        return;
      }
      const c = this.cil(px, pz);
      this.zacniKrok();
      this.mode = 'erase';
      this.last = { x, z };
      this.G.yv.showRect(null);
      if (c?.i != null) this.clear(c.i);
      else if (c) this.erase(c.x, c.z, true);
    } else if (t && OBDEL.has(t)) {
      this.mode = 'draw';
      this.obdel = t as Obdel;
      this.vz0 = [x, z];
      this.G.yv.showRect([x, z, x, z], t === 'vystrih');
    } else if (t && t !== 'sablona' && mys) {
      // stroj: první stojí hned, tažením přibude řada
      const k = t as K,
        [w, d] = Y.size(k, this.r),
        x0 = Math.round(px - w / 2),
        z0 = Math.round(pz - d / 2);
      this.zacniKrok();
      this.mode = 'rada';
      this.rada = { x: x0, z: z0, n: 0 };
      const m = this.put(k, x0, z0);
      if (m) {
        this.rada.n = 1;
        this.rada.m = m;
        this.G.yv.showGhost(null);
      } else this.ghost(px, pz);
    } else {
      this.mode = 'tap';
      if (t) this.ghost(px, pz);
    }
  }
  /** kde na obrazovce leží myš; na dotyku nikde */ private kurz: [number, number] | null = null;
  /** Myš nad dvorem bez stisku: náhled stavby nebo popis toho, co pod ní je. */
  private nad(c: [number, number]) {
    const p = this.at(...c);
    this.kurz = c;
    this.G.mys = [p.x, p.z];
    this.hx = Math.floor(p.x);
    this.hz = Math.floor(p.z);
    if (!this.tool) {
      this.gx = p.x;
      this.gz = p.z;
      this.popis(p.x, p.z);
    } else if (this.tool === 'bourat') this.popisBourani(p.x, p.z);
    else if (!OBDEL.has(this.tool)) this.ghost(p.x, p.z);
  }
  /** Pohled se pod ležící myší pohnul (sklon, přiblížení, posun): náhled musí ukazovat místo, kam by se teď kliklo. */
  private dorovnej() {
    if (!this.kurz || this.pts.size || !this.G.mys) return;
    const p = this.at(...this.kurz);
    if (Math.abs(p.x - this.G.mys[0]) + Math.abs(p.z - this.G.mys[1]) > 0.01) this.nad(this.kurz);
  }
  move(ev: PointerEvent) {
    const c: [number, number] = [ev.clientX, ev.clientY];
    if (ev.pointerType === 'mouse') this.kurz = c;
    if (!this.pts.has(ev.pointerId)) {
      if (ev.pointerType === 'mouse') this.nad(c);
      return;
    }
    const o = this.pts.get(ev.pointerId)!;
    this.pts.set(ev.pointerId, c);
    const G = this.G;
    if (this.mode === 'pinch' && this.pts.size === 2) {
      const [a, b] = [...this.pts.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      G.zoom = clamp((G.zoom * d) / (this.pin || d), 0.5, 2.2);
      this.pin = d;
      this.drag(this.st, m);
      this.st = m;
      return;
    }
    if (!this.moved && Math.hypot(c[0] - this.st[0], c[1] - this.st[1]) > 9) {
      this.moved = true;
      if (this.mode === 'pend' && this.pend) {
        const [a, b] = this.pend;
        this.pend = null;
        this.begin(a, b, a + 0.5, b + 0.5);
      }
      if (this.mode === 'tap') {
        this.mode = 'pan';
        if (ev.pointerType !== 'mouse') G.yv.showGhost(null);
      }
    }
    if (this.mode === 'pan') {
      this.drag(o, c);
      return;
    }
    const p = this.at(...c),
      x = Math.floor(p.x),
      z = Math.floor(p.z);
    if (ev.pointerType === 'mouse') this.G.mys = [p.x, p.z];
    this.hx = x;
    this.hz = z;
    if (this.mode === 'nastav') {
      const m = this.Y.mach(x, z);
      if (m) this.vloz(m);
    } else if (this.mode === 'rada') this.tahniRadu(p.x, p.z);
    else if (this.mode === 'draw' && this.obdel && this.vz0) {
      const [a, b] = this.vz0;
      G.yv.showRect([Math.min(a, x), Math.min(b, z), Math.max(a, x), Math.max(b, z)], this.obdel === 'vybour' || this.obdel === 'vystrih');
    } else if (this.mode === 'draw') {
      if (this.tool && JE_PAS(this.tool)) this.extend(x, z);
      else if (this.tool === 'podchod') this.nahledPodchodu(x, z);
      else if (this.tool) this.cestou(x, z, (a, b) => this.kus(this.tool as K, a, b, true));
    } else if (this.mode === 'erase' && this.moved) this.cestou(x, z, (a, b) => this.erase(a, b, false));
  }
  /** Projde dlaždice od poslední k téhle, ať rychlá myš nic nepřeskočí. */
  private cestou(tx: number, tz: number, f: (x: number, z: number) => void) {
    for (let g = 0; g < 80 && this.last; g++) {
      const dx = tx - this.last.x,
        dz = tz - this.last.z;
      if (!dx && !dz) return;
      if (Math.abs(dx) >= Math.abs(dz)) this.last.x += Math.sign(dx);
      else this.last.z += Math.sign(dz);
      f(this.last.x, this.last.z);
    }
  }
  private kus(k: K, x: number, z: number, quiet: boolean) {
    if (k !== 'potrubi') return void this.put(k, x, z, quiet);
    if (this.Y.tr.has(key(x, z)) || this.Y.mach(x, z)) return;
    const w = this.why(k, x, z);
    if (w) return this.hint(w);
    if (!this.pay(k)) return;
    this.uvolni([[x, z]]);
    this.dotkni(x, z);
    this.Y.trubka(x, z);
    this.sfx('belt', 0.6);
  }
  /** Řada stejných strojů: těsně vedle sebe, sloupy na dosah drátu. */
  private tahniRadu(px: number, pz: number) {
    const q = this.rada!,
      k = this.tool as K,
      [w, d] = this.Y.size(k, this.r),
      nx = Math.round(px - w / 2) - q.x,
      nz = Math.round(pz - d / 2) - q.z,
      poX = Math.abs(nx) >= Math.abs(nz),
      krok = k === 'sloup' ? Math.floor(DRAT) : poX ? w : d,
      n = Math.min(24, Math.floor(Math.abs(poX ? nx : nz) / krok)),
      s = Math.sign(poX ? nx : nz);
    for (let i = 1; i <= n; i++) {
      const x = q.x + (poX ? s * i * krok : 0),
        z = q.z + (poX ? 0 : s * i * krok);
      if (this.Y.mach(x, z) || this.why(k, x, z)) continue;
      const m = this.put(k, x, z, true);
      if (!m) return;
      q.n++;
    }
  }
  up(ev: PointerEvent) {
    const had = this.pts.delete(ev.pointerId);
    if (!had) return;
    if (this.mode === 'pend' && this.pend && ev.type !== 'pointercancel') {
      const [a, b] = this.pend;
      this.pend = null;
      this.begin(a, b, a + 0.5, b + 0.5);
    }
    const m = this.mode;
    if (this.pts.size) {
      this.mode = 'pan';
      this.moved = true;
      return;
    }
    this.mode = '';
    if (ev.type === 'pointercancel') {
      this.konecKroku();
      this.obdel = null;
      this.rada = null;
      return;
    }
    // pravé tlačítko bez tažení odloží, co je v ruce
    if (m === 'pan' && !this.moved && ev.button === 2) {
      if (this.kotva) {
        this.kotva = null;
        this.bezNahledu();
        this.hint();
      } else if (this.tool) this.keydown('escape');
      return;
    }
    const p = this.at(ev.clientX, ev.clientY),
      x = Math.floor(p.x),
      z = Math.floor(p.z);
    this.last = m === 'draw' && this.tool && JE_PAS(this.tool) ? this.last : null;
    if (m === 'draw' && this.obdel && this.vz0) {
      const [a, b] = this.vz0;
      this.plocha(this.obdel, Math.min(a, x), Math.min(b, z), Math.max(a, x), Math.max(b, z));
      this.vz0 = null;
      this.obdel = null;
      this.G.yv.showRect(null);
      this.draw();
      return;
    }
    if (m === 'draw' && this.tool === 'podchod') {
      const k = this.kotva;
      if (k && (this.had || k[0] !== x || k[1] !== z)) this.podchod(k, x, z);
      this.draw();
      this.G.checkGoals();
      return;
    }
    if (m === 'draw' && this.tool && JE_PAS(this.tool)) {
      const b = this.Y.belt(x, z),
        l = this.last;
      if (!this.moved && this.had && b && !b.x2 && !b.u) {
        this.dotkni(x, z);
        b.d = this.trasa.get(key(x, z)) ?? (b.d + 1) % 4;
        this.r = b.d;
        for (const i of b.its) i[2] = b.d;
        this.Y.index();
        this.sfx('belt');
      } else if (!this.moved && this.had && b?.x2) {
        // klepnutí na křížení rychlejším pásem vylepší obě větve
        for (const q of [b, this.Y.at2.get(key(x, z))]) if (q && (STUPEN_PASU[this.tool as K] || 0) > (q.l || 0)) this.lay(x, z, q.d);
      } else if (l?.own && !this.trasa.size) this.dotoc(l.x, l.z);
      else if (l?.pend && !this.trasa.size) {
        // poslední díl stejného směru se taky vylepší
        const q = this.Y.belt(l.x, l.z);
        if (q && q.d === l.d && (STUPEN_PASU[this.tool as K] || 0) > (q.l || 0)) this.lay(l.x, l.z, q.d);
      }
      this.last = null;
    }
    if (m === 'rada') {
      const q = this.rada;
      this.rada = null;
      this.konecKroku();
      this.draw();
      this.G.checkGoals();
      if (q?.n === 1 && q.m) this.popoloz(q.m);
      return;
    }
    if (m === 'tap') this.tap(p.x, p.z, x, z);
    if (ev.pointerType !== 'mouse') this.G.yv.showGhost(null);
    this.konecKroku();
    if (m === 'draw' || m === 'erase') {
      this.draw();
      this.G.checkGoals();
    }
  }
  /** Co se stane s obdélníkem, který se právě natáhl. */
  private plocha(t: Obdel | 'vybour', x0: number, z0: number, x1: number, z1: number) {
    const G = this.G;
    if (t === 'vzor') {
      const s = tov.ulozSablonu(G, x0, z0, x1, z1);
      if (s) {
        audio.sfx('paper');
        this.ui.toast('Šablona uložena: ' + s.cs, 'sablona', 2);
        this.vem(null);
      } else this.ui.toast('Tady nic není', 'x', -1);
      return;
    }
    if (t === 'povys') {
      this.zacniKrok();
      const [b, s, chybi] = tov.povysPlochu(
        G,
        x0,
        z0,
        x1,
        z1,
        (x, z) => this.dotkni(x, z),
        (m, byl) => this.krok!.uv.push([m.x, m.z, m.k, byl])
      );
      this.konecKroku();
      const co = [b ? mn(b, 'díl', 'díly', 'dílů') + ' pásu' : '', s ? mn(s, 'stroj', 'stroje', 'strojů') : ''].filter(Boolean).join(' a ');
      this.ui.toast(
        co ? 'Vylepšeno: ' + co + (chybi ? '. Na další chybí materiál' : '') : chybi ? this.malo(chybi) : 'Lepší už to nebude',
        'stupen',
        co ? 2 : -1
      );
      return;
    }
    const s = t === 'vybour' ? null : tov.vystrihni(G, x0, z0, x1, z1);
    if (t !== 'vybour' && !s) return void this.ui.toast('Tady nic není', 'x', -1);
    if (t !== 'kopie') {
      this.zacniKrok();
      let n = 0;
      for (let z = z0; z <= z1; z++)
        for (let x = x0; x <= x1; x++) {
          const m = this.Y.mach(x, z);
          // stroj, který kouká ven z obdélníku, zůstane stát
          if (m && !this.Y.cells(m).every(([a, b]) => a >= x0 && a <= x1 && b >= z0 && b <= z1)) continue;
          if (this.Y.at.has(key(x, z)) || this.Y.tr.has(key(x, z))) {
            this.dotkni(x, z);
            if (this.Y.at.has(key(x, z))) this.Y.take(x, z);
            if (this.Y.tr.has(key(x, z))) this.Y.trubkaPryc(x, z);
            n++;
          }
        }
      this.konecKroku();
      if (n) {
        this.sfx('unplace');
        G.solids();
      }
    }
    if (s) {
      this.schranka = s;
      this.vem('sablona');
      this.sab = s;
      this.sabI = -1;
      this.ui.toast(t === 'kopie' ? 'Zkopírováno' : 'Teď to postav jinam', 'kopie', 1);
      audio.sfx('paper');
    }
    G.save();
  }
  private drag(a: [number, number], b: [number, number]) {
    const p = this.at(...a),
      q = this.at(...b),
      c = this.G.cam!;
    c.x -= q.x - p.x;
    c.z -= q.z - p.z;
    this.lim();
  }
  private sfx(n: Sfx, vol = 1) {
    audio.sfx(n, { vol, rate: 0.94 + Math.random() * 0.12 });
  }
  // ——— co prst udělá ———
  private pay(k: K, c: [string, number][] = cenaStroje(k)) {
    const G = this.G;
    if (!G.can(c)) {
      if (performance.now() - this.said > 1500) {
        this.said = performance.now();
        this.ui.toast(this.malo(c), 'x', -1);
        audio.sfx('miss', { vol: 0.5 });
      }
      return false;
    }
    G.pay(c);
    return true;
  }
  /** Položí nebo vylepší díl pásu. Přes cizí pás rovně = křížení. Rychlejší pás se kreslením nezhorší. */
  /** Kam se má nový pás dívat: po cestě, která chybí; jinak dál od pásu, který sem ústí; jinak do souseda, co na něj čeká. */
  private smerPasu(x: number, z: number): number {
    const Y = this.Y,
      i = this.chybi.findIndex(p => p[0] === x && p[1] === z);
    if (i >= 0) return Y.smery(this.chybi)[i];
    // vede sem nějaký pás? pokračuj stejně, když je kam
    let od = -1;
    for (let d = 0; d < 4; d++) {
      const q = Y.belt(x - DIR[d][0], z - DIR[d][1]);
      if (q && q.d === d && !q.u) od = d;
    }
    if (od < 0 || this.otocil) return this.r;
    const volno = (d: number) => {
        const a = x + DIR[d][0],
          b = z + DIR[d][1],
          q = Y.belt(a, b);
        return q ? q.d !== (d + 2) % 4 : !!Y.mach(a, b);
      },
      L = [od, (od + 1) % 4, (od + 3) % 4].filter(volno);
    return L[0] ?? od;
  }
  /** Hráč si pás natočil sám (R): platí jeho směr. */ private otocil = false;
  private lay(x: number, z: number, d: number, cross = false) {
    const k = this.tool as K,
      Y = this.Y,
      w = this.why(k, x, z);
    if (w) {
      this.hint(w);
      return false;
    }
    const o = Y.belt(x, z),
      q = Y.at2.get(key(x, z)),
      c = o && (q && q.d % 2 === d % 2 ? q : o),
      novy = !o || (cross && o.d % 2 !== d % 2 && !q),
      l = novy ? STUPEN_PASU[k] || 0 : Math.max(STUPEN_PASU[k] || 0, c!.l || 0);
    if (novy) {
      if (!this.pay(k)) return false;
    } else if (l > (c!.l || 0)) {
      const stare = Y.cenaPasu(c!);
      if (!this.pay(k)) return false;
      // za starý díl se materiál vrátí; u podchodu jen za jeho dřívější vylepšení
      for (const [i, n] of c!.u ? (c!.l ? (cenaStroje('pas2') as [string, number][]) : []) : stare) add(S.store, mk(i, n));
    }
    if (novy) this.uvolni([[x, z]]);
    this.dotkni(x, z);
    Y.lay(x, z, d, cross, l as 0 | 1 | 2);
    this.sfx('belt', 0.7);
    return true;
  }
  /** Pás se kreslí dlaždici po dlaždici; přes cizí pás rovně = křížení, konec na pásu = napojení. */
  /** Směry políček, kam patří chybějící pás; platí po celé jedno tažení. */ private trasa = new Map<number, number>();
  /** Konec tažení: když před pásem nic není a hned vedle začíná jiný, který vede odsud, zahne do něj. */
  private dotoc(x: number, z: number) {
    const Y = this.Y,
      b = Y.belt(x, z);
    if (!b || b.u || b.x2 || Y.belt(x + DIR[b.d][0], z + DIR[b.d][1]) || Y.mach(x + DIR[b.d][0], z + DIR[b.d][1])) return;
    const L = [(b.d + 1) % 4, (b.d + 3) % 4].filter(s => {
      const q = Y.belt(x + DIR[s][0], z + DIR[s][1]);
      return q && q.d === s && !q.u && !Y.y.b.some(o => o !== q && o.x + DIR[o.d][0] === q.x && o.z + DIR[o.d][1] === q.z);
    });
    if (L.length !== 1) return;
    this.dotkni(x, z);
    b.d = this.r = L[0];
    for (const i of b.its) i[2] = b.d;
    Y.index();
  }
  private extend(tx: number, tz: number) {
    for (let g = 0; g < 80; g++) {
      const l = this.last;
      if (!l) {
        if (this.Y.mach(tx, tz)) this.last = { x: tx, z: tz, mach: true };
        else if (this.lay(tx, tz, this.r)) this.last = { x: tx, z: tz, own: true };
        return;
      }
      const dx = tx - l.x,
        dz = tz - l.z;
      if (!dx && !dz) return;
      const d = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 1 : 3) : dz > 0 ? 2 : 0,
        x = l.x + DIR[d][0],
        z = l.z + DIR[d][1],
        m = this.Y.mach(x, z),
        b = this.Y.belt(x, z);
      if (!m && !b) {
        const w = this.why(this.tool as K, x, z);
        if (w) {
          this.hint(w);
          return;
        }
      }
      if (l.pend && this.trasa.size) {
        // po hotovém pásu se jen přejíždí, jeho směr zůstává
      } else if (l.pend) {
        const o = this.Y.belt(l.x, l.z);
        if (o?.u && o.d !== d) {
          this.hint('Tady je podchod');
          return;
        }
        if (o && l.d === d && o.d % 2 !== d % 2) {
          if (!this.lay(l.x, l.z, d, true)) return;
        } else if (!this.lay(l.x, l.z, d)) return;
      } else if (l.own && !this.trasa.has(key(l.x, l.z)) && !(this.had && this.trasa.has(key(x, z)))) {
        const o = this.Y.belt(l.x, l.z);
        if (o?.x2) {
          // tah z křížení patří té větvi, po které vede; druhá zůstane kolmo
          const q = [o, this.Y.at2.get(key(l.x, l.z))].find(q => q && q.d % 2 === d % 2);
          if (q && (q.d !== d || (STUPEN_PASU[this.tool as K] || 0) > (q.l || 0)) && !this.lay(l.x, l.z, d)) return;
        } else if (o && o.d !== d && !o.u) {
          this.dotkni(l.x, l.z);
          o.d = d;
          this.Y.index();
        }
      }
      this.r = d;
      if (m) {
        this.last = { x, z, mach: true };
        continue;
      }
      if (b) {
        if (l.own && !this.trasa.size && (b.d + 2) % 4 === d && !b.its.length && !b.u) {
          this.last = { x, z, own: true };
          continue;
        }
        this.last = { x, z, pend: true, d };
        continue;
      }
      if (!this.lay(x, z, this.trasa.get(key(x, z)) ?? d)) return;
      this.last = { x, z, own: true };
    }
  }
  /** Kam až podchod od kotvy k myši dosáhne: rovně, nejvýš PODCHOD dlaždic pod zemí. */
  private konecPodchodu([ax, az]: P2, x: number, z: number): { x: number; z: number; d: number; n: number } {
    const dx = x - ax,
      dz = z - az,
      poX = Math.abs(dx) >= Math.abs(dz),
      n = Math.min(PODCHOD + 1, Math.abs(poX ? dx : dz)),
      d = poX ? (dx >= 0 ? 1 : 3) : dz >= 0 ? 2 : 0;
    return { x: ax + DIR[d][0] * n, z: az + DIR[d][1] * n, d, n };
  }
  private nahledPodchodu(x: number, z: number) {
    const k = this.kotva!,
      q = this.konecPodchodu(k, x, z),
      I = this.vCeste([k, [q.x, q.z]]),
      l = q.n < 2 ? 0 : this.Y.rychlostPodchodu(...k, q.d),
      cena = this.Y.cenaPodchodu(l),
      w = q.n < 2 ? '' : this.why('podchod', q.x, q.z) || this.G.uklidCena(I).ne || (this.G.can(cena) ? '' : this.malo(cena));
    // jakmile je jasné, kudy povede, je vidět i to, co bude stát
    this.dos =
      q.n < 2
        ? ''
        : `${l ? `${l === 2 ? 'expresní' : 'rychlý'} jako pás, který do něj vede · ` : ''}${cena.map(([i, n]) => `${n}× ${it(i).cs.toLowerCase()}`).join(', ')}`;
    this.G.yv.showGhost('podchod', q.x, q.z, q.n ? q.d : this.r, !w && q.n > 1);
    this.G.yv.showRect([Math.min(k[0], q.x), Math.min(k[1], q.z), Math.max(k[0], q.x), Math.max(k[1], q.z)]);
    this.hint(w, q.n < 2 ? '' : this.uklidi(I));
  }
  /** Postaví vjezd a výjezd. Rychlost má podle pásu, který do něj vede. */
  private podchod(k: P2, x: number, z: number) {
    const Y = this.Y,
      q = this.konecPodchodu(k, x, z);
    if (q.n < 2) return this.hint('Táhni aspoň o dvě dlaždice.');
    const C: P2[] = [k, [q.x, q.z]],
      // každý konec zvlášť by úklid zvládl, oba dohromady nemusí
      w = this.why('podchod', ...k) || this.why('podchod', q.x, q.z) || this.G.uklidCena(this.vCeste(C)).ne;
    if (w) {
      this.hint(w);
      audio.sfx('miss', { vol: 0.5 });
      return;
    }
    const l = Y.rychlostPodchodu(...k, q.d);
    if (!this.pay('podchod', Y.cenaPodchodu(l))) return;
    this.zacniKrok();
    this.uvolni(C);
    for (const [a, b] of C) {
      this.dotkni(a, b);
      if (Y.belt(a, b)) Y.take(a, b);
    }
    Y.lay(...k, q.d, false, l, 1);
    Y.lay(q.x, q.z, q.d, false, l, 2);
    this.konecKroku();
    this.sfx('place', 0.8);
    this.r = q.d;
    this.kotva = null;
    this.bezNahledu();
    cvic('mec', 4, 'stavba:podchod');
  }
  /** Kopie vzatá kapátkem jako šablona o jednom stroji: cenu, stupeň i moduly jí počítá totéž, co šablonám. */
  private jakoVzor(k: K): Sablona | null {
    const v = this.vzorM?.k === k ? this.vzorM : null;
    return v && { cs: '', w: 1, d: 1, m: [{ ...v, x: 0, z: 0, r: this.r }], b: [] };
  }
  /** Co bude stavba v ruce stát: kopie i s tím, co na ní je, pokud na to materiál stačí. */
  private cenaV(k: K): [string, number][] {
    const s = this.jakoVzor(k);
    return s ? tov.ucetSablony(this.G, s).c : cenaStroje(k);
  }
  /** Čím bude kopie jiná než holá stavba, a co k tomu chybí. */
  private navicV(k: K): string {
    const s = this.jakoVzor(k);
    if (!s) return '';
    const u = tov.ucetSablony(this.G, s),
      // kolik by to chtělo celé: co z toho po ruce není, bez toho kopie vznikne
      chce = new Map(tov.cenaSablony(this.G, s, true));
    for (const [i, n] of tov.doplnkySablony(s)) chce.set(i, (chce.get(i) || 0) + n);
    const schazi = this.G.can(u.c)
      ? [...chce].filter(([i, n]) => this.G.count(i) < n).map(([i, n]) => `${it(i).cs.toLowerCase()} ${n - this.G.count(i)}×`)
      : [];
    return [
      u.navic.length ? `I s vylepšením, to vezme navíc: <b>${u.navic.map(([i, n]) => `${n}× ${it(i).cs.toLowerCase()}`).join(', ')}</b>` : '',
      schazi.length ? `Všechno vylepšení to nebude, chybí ${schazi.slice(0, 3).join(', ')}${schazi.length > 3 ? ' a další' : ''}` : ''
    ]
      .filter(Boolean)
      .join(' · ');
  }
  private put(k: K, x: number, z: number, quiet = false): Mach | null {
    const w = this.why(k, x, z);
    if (w) {
      if (!quiet) {
        this.hint(w);
        this.ui.toast(w, 'x', -1);
        audio.sfx('miss', { vol: 0.5 });
      }
      return null;
    }
    const kop = this.jakoVzor(k),
      lep = !!kop && this.G.can(tov.cenaSablony(this.G, kop, true));
    if (!this.pay(k, kop ? tov.cenaSablony(this.G, kop, lep) : undefined)) return null;
    const Y = this.Y,
      C = Y.cells({ k, x, z, r: this.r });
    this.uvolni(C);
    for (const [a, b] of C) this.dotkni(a, b);
    const m = Y.put(k as any, x, z, this.r),
      vz = this.vzorM?.k === k ? this.vzorM : null,
      po = this.posl.get(k);
    if (vz) {
      // stupeň napřed: od něj záleží, kolik modulů se na stroj vejde
      if (lep) tov.jakoVylepseny(this.G, m, vz);
      tov.nastavPodle(this.G, m, vz);
    } else if (po)
      tov.nastavPodle(
        this.G,
        m,
        { ...po, vf: undefined, vp: undefined, mo: undefined, bv: undefined, kdy: undefined, pt: undefined, jen: undefined },
        false
      );
    this.G.solids();
    this.sfx('place', k === 'plot' || k === 'zed' ? 0.5 : 1);
    this.G.e.shake = Math.max(this.G.e.shake, k === 'plot' ? 0.08 : 0.28);
    if (Y.rekord(k, Y.tally(k))) this.G.xp(['plot', 'sloup', 'zed'].includes(k) ? 1 : 6);
    m.nv = S.stats.stroje = (S.stats.stroje || 0) + 1;
    m.sl = slevaStroju() ? 1 : 0;
    if (!quiet) cvic('mec', k === 'plot' || k === 'sloup' ? 4 : 16, 'stavba:' + k);
    return m;
  }
  /** Přistaví ke stroji sklad, ať má vedlejší produkt kam téct. */
  skladK(m: Mach) {
    const p = tov.mistoSkladu(this.G, m),
      r = this.r;
    if (!p) return;
    this.r = 0;
    this.jakoKrok(() => this.put('sklad', p[0], p[1]));
    this.r = r;
    this.G.save();
  }
  /** Po položení jednoho stroje se otevře výběr výrobku; podruhé už si ho pamatuje. */
  private popoloz(m: Mach) {
    if (this.vzorM?.k === m.k || (this.posl.has(m.k) && m.k !== 'vydej')) return;
    if ((this.Y.recs(m).length > 1 && m.k !== 'kotel') || m.k === 'vydej') setTimeout(() => this.on && this.machine(m), 60);
  }
  /** Čidla si příští stroj sám nenastaví, na to je kapátko; jen se uloží hra. */
  pamatujRizeni(m: Mach) {
    const p = this.posl.get(m.k);
    if (p) p.kdy = p.pt = undefined;
    this.G.save();
  }
  /** Hráč v okénku stroje něco vybral: příští stejný bude stejný. */
  pamatuj(m: Mach) {
    this.posl.set(m.k, tov.opis(this.G, m));
  }
  private tap(px: number, pz: number, x: number, z: number) {
    const k = this.tool;
    if (k === 'sablona' && this.sab) {
      const p = this.plan(px, pz),
        s = this.sab,
        // jen to, co se opravdu postaví: kvůli vynechanému stroji se nic nekácí ani nevrací
        n = p.bude;
      if (p.ok) {
        this.zacniKrok();
        if (p.uklid.length) this.uvolni(this.polickaSablony(n, p.x, p.z));
        for (const m of n.m) for (const [a, b] of this.Y.cells({ ...m, x: p.x + m.x, z: p.z + m.z })) this.dotkni(a, b);
        for (const b of n.b) this.dotkni(p.x + b.x, p.z + b.z);
        for (const [a, b] of n.t || []) this.dotkni(p.x + a, p.z + b);
        if (tov.postavSablonu(this.G, s, p.x, p.z)) {
          this.konecKroku();
          this.G.yv.showPlan(null);
          this.ui.toast('Postaveno: ' + s.cs, 'sablona', 2);
        } else {
          // co se uklidilo, jde vrátit i tak
          this.krok = { ...novyKrok(), u: this.krok!.u };
          this.konecKroku();
        }
      } else audio.sfx('miss', { vol: 0.5 });
      this.draw();
      this.G.checkGoals();
      return;
    }
    if (k && !NENI_STROJ.has(k)) {
      const s = k as K,
        [w, d] = this.Y.size(s, this.r);
      this.zacniKrok();
      const m = this.put(s, Math.round(px - w / 2), Math.round(pz - d / 2));
      this.konecKroku();
      this.draw();
      if (m) {
        this.G.yv.showGhost(null);
        this.popoloz(m);
      } else this.ghost(px, pz);
      this.G.checkGoals();
      return;
    }
    const m = this.pred(px, pz) < 0 && this.pod(px, pz).m;
    if (m) return this.machine(m);
    const i = this.podMysi(px, pz);
    if (i >= 0) return this.ask(i);
    this.ui.close();
  }
  /** Kapátko: vezme do ruky to, na co ukazuje myš, i s nastavením. */
  private kapatko() {
    const Y = this.Y;
    if (this.hx == null) return;
    const { m, b, tr } = this.pod(this.gx ?? this.hx + 0.5, this.gz ?? this.hz! + 0.5);
    let k: K | null = null;
    if (m) k = m.k as K;
    else if (b) k = b.u ? 'podchod' : b.l === 2 ? 'pas3' : b.l === 1 ? 'pas2' : 'pas';
    else if (tr) k = 'potrubi';
    if (k && !umiStavet(k)) return void this.ui.toast('Nejdřív výzkum: ' + UZEL[STAVBY[k]!.v!].cs, 'zamek', -1);
    this.vem(k);
    this.vzorM = m ? tov.opis(this.G, m) : null;
    if (k) {
      this.r = m ? m.r : b ? b.d : this.r;
      this.cat = STAVBY[k]!.cat;
      audio.sfx('click');
    }
    this.draw();
    if (this.gx != null) this.ghost(this.gx, this.gz!);
  }
  /** Co je pod myší: napřed to, co na té dlaždici opravdu leží, a teprve na holé zemi vršek stroje, který ji zakrývá. Platí pro popis, kapátko i bourání. */
  private pod(px: number, pz: number): { m: Mach | null; b: Belt | null; tr: boolean } {
    const Y = this.Y,
      x = Math.floor(px),
      z = Math.floor(pz),
      m = Y.mach(x, z),
      b = m ? null : Y.belt(x, z),
      tr = !m && !b && Y.tr.has(key(x, z));
    return { m: m || (b || tr ? null : this.near(px, pz)), b, tr };
  }
  /** Vysoký stroj zakrývá i dlaždice za sebou: klepnutí na jeho vršek ho taky najde. Jde se po paprsku ke kameře, shora i šikmo, a jen do výšky toho stroje. */
  near(px: number, pz: number): Mach | null {
    const d = this.G.e.keKamere(px, this.G.lvl.y, pz);
    for (let h = 2.5; h > 0.2; h -= 0.25) {
      const m = this.Y.mach(Math.floor(px + (d.x / d.y) * h), Math.floor(pz + (d.z / d.y) * h));
      if (m && this.Y.size(m.k, m.r)[0] > 1 && h <= (STROJE[m.k as StrojKind]?.h || 0) * 0.85) return m;
    }
    return null;
  }
  /** Věc na dlaždici; jen = jenom to, co jde uklidit. */
  private vec(x: number, z: number, jen = false): number {
    const P = this.Y.E.props;
    if (!this.Y.inZone(x, z)) return -1;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.off || (jen && !uklidit(p)) || Math.abs(p.x - x) > 11 || Math.abs(p.z - z) > 11) continue;
      const b = propBox(p);
      if (x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.h) return i;
    }
    return -1;
  }
  prop(x: number, z: number) {
    return this.vec(x, z, true);
  }
  /** Věc pod myší: ta, co stojí vpředu, ta na dlaždici, nebo kmen a sloup, který dlaždici zakrývá. */
  private podMysi(px: number, pz: number, jen = false): number {
    const i = this.pred(px, pz, jen);
    if (i >= 0) return i;
    const k = this.vec(Math.floor(px), Math.floor(pz), jen);
    return k >= 0 ? k : this.telo(px, pz, jen, true);
  }
  /** Nízká věc před strojem ho zakrývá: klik na její tělo patří jí. */
  private pred(px: number, pz: number, jen = false) {
    return this.telo(px, pz, jen, false);
  }
  /** Věc, jejímž tělem prochází pohled na tuhle dlaždici; tenke = kmeny a sloupy. */
  private telo(px: number, pz: number, jen: boolean, tenke: boolean): number {
    const P = this.Y.E.props;
    for (let h = 2.1; h > 0.2; h -= 0.3) {
      const x = px + h / 0.92,
        z = pz + h / 0.92,
        k = this.vec(Math.floor(x), Math.floor(z), jen);
      if (k < 0) continue;
      const d = PROPS[P[k].k];
      if (d.h >= h && d.h >= 2.4 === tenke && (d.w * d.d > 1 || Math.hypot(x - P[k].x, z - P[k].z) < 0.45)) return k;
    }
    return -1;
  }
  private ask(i: number) {
    const p = this.Y.E.props[i],
      jde = uklidit(p),
      c = jde ? this.G.uklidCena([i]) : { min: 0, nrg: 0, ne: '' },
      e = this.ui.popAt(
        [p.x, 1.2, p.z],
        `<h3>${ic('bourat')}${PROPS[p.k].cs}</h3>${
          jde
            ? `<div class="cst pp" style="padding:8px 10px;margin-bottom:8px">${jde.map(([k, n]) => `<span class="c1">${im(k)}+${n}</span>`).join('')}</div><button class="bt r" style="width:100%"${c.ne ? ' disabled' : ''}>${ic(STROMY.has(p.k) ? 'sekera' : 'bourat')}${STROMY.has(p.k) ? 'Pokácet' : 'Uklidit'}<small>${minuty(c.min)}</small></button><small style="display:block;margin-top:6px;text-align:center">${c.ne || 'odpočinek −' + c.nrg}</small>`
            : `<p style="margin:0">Nechám to tak: ${p.sta ? procStoji(p) : procZustane(p.k)}.</p>`
        }`,
        'uklid'
      );
    e.querySelector('button')?.addEventListener('click', ev => {
      ev.stopPropagation();
      this.ui.close();
      this.jakoKrok(() => this.clear(i));
    });
  }
  private clear(i: number) {
    const G = this.G,
      p = this.Y.E.props[i];
    if (!p || p.off || !G.uklid([i], this.krok?.u)) return;
    if (this.G.yv.grid.visible) G.yv.zoneTex();
  }
  erase(x: number, z: number, first: boolean) {
    const Y = this.Y,
      m = Y.mach(x, z);
    if (m && !first) return;
    this.dotkni(x, z);
    const r = Y.take(x, z);
    if (r) {
      this.sfx(r.k === 'pas' ? 'belt' : 'unplace', r.k === 'pas' ? 0.6 : 1);
      this.G.solids();
      r.back.slice(0, 3).forEach(([i, n], j) => setTimeout(() => this.ui.float([x + 0.5, 1, z + 0.5], `+${n} ${it(i).cs}`, '#f0dca0'), j * 160));
      return;
    }
    if (Y.trubkaPryc(x, z)) return this.sfx('belt', 0.6);
    if (first) {
      const i = this.prop(x, z);
      if (i >= 0) this.clear(i);
    }
  }
  // ——— okénko stroje ———
  machine(m: Mach) {
    if (!this.pic.pas) this.pic = thumbs(this.G.e);
    strojOkno(this.ui, m, this.pic);
  }
  /** Najede na místo na dvoře; je-li tam stroj, otevře jeho okénko. Z domu nejdřív vyjde ven. */
  ukaz(k: { x: number; z: number; m?: Mach }) {
    const G = this.G,
      hra = S,
      jdi = () => {
        this.podokno = false;
        const [x, z] = k.m ? this.Y.mid(k.m) : [k.x + 0.5, k.z + 0.5];
        G.cam = { x, z: z + 2 };
        this.stred = [x, z];
        this.draw();
        setTimeout(() => {
          if (!this.on || S !== hra) return;
          if (k.m && k.m.hp > 0) this.machine(k.m);
          else G.yv.showDosah([{ t: 0, x, z, a: 1.2, b: 1.2 }]);
        }, 420);
      };
    if (this.on) return jdi();
    this.ui.yard();
    const t0 = performance.now(),
      t = setInterval(() => {
        if (!this.on && performance.now() - t0 < 5000) return;
        clearInterval(t);
        if (this.on && S === hra) jdi();
      }, 80);
  }
  /** Zbourá stroj z jeho okénka. */
  zbourej(m: Mach) {
    this.jakoKrok(() => this.erase(m.x, m.z, true));
    this.draw();
  }
  keydown(k: string, ev?: KeyboardEvent) {
    const c = !!(ev?.ctrlKey || ev?.metaKey);
    // pod oknem výzkumu a přehledu se nestaví, jen se přepíná a zavírá
    if (this.podokno && this.ui.cur && !['escape', 'p', 'v'].includes(k)) return false;
    if (c) {
      if (k === 'z') ev!.shiftKey ? this.vpred() : this.zpet();
      else if (k === 'y') this.vpred();
      else if (k === 'c') this.cmd('kopie');
      else if (k === 'x') this.cmd('vystrih');
      else if (k === 'v') {
        const s = this.schranka || S.sablony?.[0];
        if (!s) this.ui.toast('Nejdřív něco zkopíruj', 'kopie', -1);
        else {
          this.vem('sablona');
          this.sab = s;
          this.sabI = -1;
          this.draw();
          if (this.gx != null) this.plan(this.gx, this.gz!);
        }
      } else return false;
      return true;
    }
    if (k === 'alt') {
      this.G.yv.popisky = !this.G.yv.popisky;
      return true;
    }
    if (k === 'r') {
      this.turn();
      return true;
    }
    if (k === 'q') {
      this.kapatko();
      return true;
    }
    if (k === ' ') {
      this.cmd('pz');
      return true;
    }
    if (k === 'z') {
      this.cmd('ul');
      return true;
    }
    if (k === 'x' || k === 'delete') {
      this.cmd('b');
      return true;
    }
    if (k === 'u') {
      this.cmd('povys');
      return true;
    }
    if (k === 'p') {
      this.cmd('pr');
      return true;
    }
    // čím se stavění otevřelo, tím se i zavře
    if (k === 'b') {
      if (this.ui.cur) this.ui.close();
      this.close();
      return true;
    }
    if (k === 'escape') {
      if (this.ui.cur) this.ui.close();
      else if (this.tool || this.kotva) {
        this.vem(null);
        this.vzorM = null;
        this.draw();
      } else this.close();
      return true;
    }
    const n = +k;
    if (n >= 1 && n <= 9) {
      const q = (this.e.querySelectorAll('.sk')[n - 1] as HTMLElement)?.dataset.s;
      if (q) this.cmd(q);
      return true;
    }
    if (k === 'v') {
      this.cmd('vy');
      return true;
    }
    if (k === 'tab') {
      const i = KATEG.findIndex(c => c[0] === this.cat);
      this.cmd('c:' + KATEG[(i + (ev?.shiftKey ? KATEG.length - 1 : 1)) % KATEG.length][0]);
      return true;
    }
    return false;
  }
}
export { NABOJE, key, small };
export type { P2 };
