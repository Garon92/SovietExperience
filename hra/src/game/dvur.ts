// Dvůr ve hře: opravy, kopání, úklid a noční nájezdy. Když u nájezdu jsi, běží živě; když ne, dopočítá se podle obrany.
import { vejde } from './obchod';
import { rozprchni, najezdPomoc, najezdKonec } from './civil';
import { maDomov } from './svet';
import { Game, Kudy } from './game';
import { Fight } from './combat';
import { S, St, Mach, add, mk, has, spend, take, it, stat, dayN, clamp, mod, prizen, um, neb, cesta, pocasi } from '../core/state';
import { najezdV, najezdSila } from './vliv';
import { KULOMET, KOPANI, NA_HALDE, Lozisko, VEZ, DELO, STUPNE, KOUR_NAJEZD, UKLID, STROMY, praceUklidu } from '../data/vyroba';
import { propBox } from '../world/props';
import { silaN } from './vyzkum';
import { DRUHY_NAJEZDU, Forma, HORI, JIDLO_STROJE } from '../data/najezdy';
import { ITEMS } from '../data/items';
import { PORTRAITS } from '../data/rules';
import { R, rng, hash } from '../core/rng';
import { audio } from '../audio/audio';
import type { Unit } from './units';
import { wait } from './units';
import { platny, predtucha } from './domov';
import { ZABRANY } from './yard';
import { poruchaSit } from './tovarna';
import { cvic } from './vyvoj';
import { obecM } from '../data/mista';
import type { P2 } from '../world/level';
const Y_VODA = (Y: { y: { m: Mach[] } }) => Y.y.m.some(m => m.k === 'delo' && m.hp > 0);
const pov = (k: string) => S.pov[k] || 0;
const STAVBY_OBRANA = new Set(['kulomet', 'delo', 'vez', 'reflektor', 'sirena']);
const ZDROJE = ['kotel', 'agregat', 'vetrnik', 'vodni', 'akumulator', 'rozvadec'];
export interface Raid {
  foes: Unit[];
  all: number;
  t: number;
  broke: string[];
  stolen: Map<string, number>;
  from: P2;
  dead: number;
  /** kdo přišel */ f: Forma;
}
/** „Sklad, Pec, Sklad“ → „2× Sklad, Pec“. */
const pohromade = (L: string[], max: number) => {
  const P = new Map<string, number>();
  for (const x of L) P.set(x, (P.get(x) || 0) + 1);
  return [...P]
    .slice(0, max)
    .map(([x, n]) => (n > 1 ? `${n}× ${x}` : x))
    .join(', ');
};
export class Dvur extends Game {
  rd: Raid | null = null;
  guards: Unit[] = [];
  private gunT = new Map<number, number>();
  private rT = 0;
  private boom = 0;
  morning: string[] = [];
  count(i: string) {
    return has(S.inv, i) + has(S.store, i);
  }
  can(c: [string, number][]) {
    return c.every(([i, n]) => this.count(i) >= n);
  }
  pay(c: [string, number][]) {
    for (const [i, n] of c) spend([S.store, S.inv], i, n);
  }
  checkGoals() {}
  defense() {
    return 0;
  }
  spust(v: { s: any; k: any }, kde: any, zpozdeni = 480): void {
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
    if (!c.length || !this.can(c)) return false;
    this.pay(c);
    m.hp = Y.hpMax(m.k);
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
    this.pass(dead ? 5 : 2);
    this.checkGoals();
    this.save();
    return true;
  }
  /** Opravář přes noc: stojící stroje spraví ze skladu, potichu a bez hráče. Vrátí, kolik jich bylo. */
  spraviSam(n: number): number {
    const Y = this.yard;
    let k = 0;
    for (const m of this.rozbite().L) {
      if (k >= n) break;
      const c = Y.fixCost(m);
      if (!c.every(([i, q]) => has(S.store, i) >= q)) continue;
      for (const [i, q] of c) spend([S.store], i, q);
      m.hp = Y.hpMax(m.k);
      m.oh = 0;
      k++;
    }
    if (k) {
      Y.index();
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
        [a, b] = praceUklidu(p.k);
      min += a;
      nrg += b;
      strom ||= STROMY.has(p.k);
    }
    const ma = (i: string) => this.count(i) > 0 || Object.values(S.eq).some(s => s?.i === i);
    return { min, nrg, ne: strom && !ma('sekera') && !ma('pila') ? 'Na strom to chce sekeru nebo pilu' : S.nrg < nrg ? 'Na úklid nemáš sílu' : '' };
  }
  /** Uklidí věci ze dvora. Co z nich zbude i co v nich leželo, jde do skladu. */
  uklid(I: number[]): boolean {
    const P = I.map(i => ({ i, p: this.city.props[i] })).filter(q => q.p && !q.p.off),
      c = this.uklidCena(P.map(q => q.i));
    if (!P.length) return true;
    if (c.ne) {
      this.ui.toast(c.ne, S.nrg < c.nrg ? 'nrg' : 'sekera', -1);
      return false;
    }
    S.nrg = clamp(S.nrg - c.nrg, 0, 100);
    if (P.some(q => !STROMY.has(q.p.k))) audio.sfx('wreck', { vol: 0.6 });
    for (const { i, p } of P) {
      const { x, z } = propBox(p),
        b = this.city.lvl.boxes.find(q => q.kind === p.k && q.x === x && q.z === z),
        L: [string, number][] = [...(UKLID[p.k] || [])];
      for (const [k, n] of UKLID[p.k] || []) add(S.store, mk(k, n));
      if (b) {
        for (const s of this.c.boxes[b.id] || this.roll(b)) {
          add(S.store, s);
          L.push([s.i, s.n]);
        }
        this.c.boxes[b.id] = [];
      }
      this.dropProp(i);
      L.slice(0, 6).forEach(([k, n], j) => setTimeout(() => this.ui.float([p.x, 1.2, p.z], `+${n} ${ITEMS[k].cs}`, '#f0dca0'), j * 180));
      this.xp(3);
      stat('uklizeno');
    }
    this.pass(c.min);
    this.look2();
    this.ui.hud();
    this.save();
    return true;
  }
  /** Kopání z haldy vlastníma rukama. Dá se, ale stroj to zvládne líp. */
  dig(h: { k: string; x: number; z: number }) {
    const T: P2[] = [];
    for (let z = 0; z < 3; z++) for (let x = 0; x < 3; x++) T.push([h.x + x, h.z + z]);
    this.act(T, true, async () => {
      if (S.nrg < 5) {
        this.ui.toast('Nemáš sílu', 'nrg', -1);
        return;
      }
      // na vlastním dvoře to jde rovnou do skladu, jinde se to musí odnést
      const doma = this.yard.inZone(h.x + 1, h.z + 1),
        L = R.pick(KOPANI[h.k]).map(([i, n]) => [i, doma ? n : Math.min(n, vejde('batoh', i))] as [string, number]);
      if (!L.some(q => q[1] > 0)) return void this.ui.toast('Batoh je plný, víc neuneseš', 'weight', -1);
      this.me.face(h.x + 1, h.z + 1);
      this.lock = true;
      this.me.play('attack');
      audio.sfx('dig');
      const ok = await this.ui.busy(1500, NA_HALDE[h.k as Lozisko]?.d || 'Kopu');
      this.lock = false;
      this.me.play('idle');
      if (!ok || this.mode !== 'volno') return;
      S.nrg = clamp(S.nrg - 4, 0, 100);
      L.forEach(([i, n], j) => {
        if (n <= 0) return;
        add(doma ? S.store : S.inv, mk(i, n));
        setTimeout(() => this.ui.float([h.x + 1.5, 1.4, h.z + 1.5], `+${n} ${ITEMS[i].cs}`, '#f0dca0'), j * 200);
      });
      this.pass(15);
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
    return this.yard ? this.yard.y.m.filter(m => m.hp > 0 && (this.yard.def(m.k).recs || m.k === 'sklad')).length : 0;
  }
  /** Číslo noci: noc patří k večeru, kterým začala. */
  nid() {
    return Math.floor((S.t - 720) / 1440);
  }
  /** Minuta, kdy dnes v noci přijdou, nebo 0. Pro danou noc vždycky stejná. */
  raidAt(): number {
    const n = this.nid(),
      y = this.yard?.y;
    // noc patří k večeru, kterým začala: klid platí až do rána
    if (!y || y.raid === n || n < 0 || !maDomov(this.c) || (this.c.klidDo || 0) > n + 1) return 0;
    const P = this.prod(),
      r = rng(hash(this.c.seed + '/najezd/' + n)),
      kdy = n * 1440 + 720 + Math.round((9.2 + r() * 4.4) * 60);
    if ((this.c.vynuc || 0) === n + 1) return n * 1440 + 720 + 640;
    const V = najezdV();
    if (P < 3) return n > 1 && r.ch((0.16 + this.windows() * 0.02) * V) ? kdy : 0;
    if (!this.yard.tally('kulomet') && (P < 7 || n < 3)) return 0;
    return r.ch((y.wave ? 0.4 + Math.min(0.35, P * 0.025) : 1) * V) ? kdy : 0;
  }
  /** O kolik lidí víc přijde za kouřem z pecí a kotlů. */
  kourem() {
    return this.yard ? Math.min(4, this.yard.kour() / KOUR_NAJEZD) : 0;
  }
  /** Co je doma a dá se odnést, v rublech. */
  bohatstvi() {
    return S.store.reduce((a, s) => a + it(s).val * s.n, 0);
  }
  /** Kolik jich přijde: podle světla, bohatství, dvora a pověsti. */
  size() {
    const y = this.yard.y,
      P = this.prod(),
      w = this.windows(),
      D = this.c.danger;
    if (P < 3) return clamp(Math.round(0.8 + w * 0.3 + D * 0.4 + dayN() * 0.05), 1, 4);
    const b = Math.log2(1 + this.bohatstvi() / 500),
      m = pov('m:' + obecM(S.city));
    return clamp(
      Math.round(
        (1.3 +
          Math.min(5, y.wave * 0.4) +
          Math.min(6, P * 0.09) +
          this.kourem() +
          Math.sqrt(w) * 0.5 +
          b * 0.45 +
          D * 0.45 -
          (m > 40 ? 1 : 0) +
          (m < -30 ? 1 : 0)) *
          najezdSila()
      ),
      2,
      16
    );
  }
  /** Kdo přijde: losuje se jednou za noc a nechává stopy. Kdo tu byl nedávno, přijde spíš až za čas. */
  kdoPrijde(): Forma {
    const y = this.yard.y,
      n = this.nid();
    if (y.kdo && y.stopa === n) return y.kdo as Forma;
    const r = rng(hash(this.c.seed + '/kdo/' + n)),
      B = y.byli || {},
      w = this.windows(),
      zima = this.yard.env.obd === 0 || this.yard.env.snih,
      hori = has(S.store, 'uhli') + has(S.store, 'drevo') + has(S.store, 'ropa') * 2 + has(S.store, 'kanystr') * 4,
      V: [Forma, number][] = [
        ['zlodeji', 10],
        ['smecka', (zima ? 5 : 1.5) + (['jakut', 'vsibir', 'sever', 'kazach'].includes(this.c.kraj || '') ? 3 : 0)],
        ['armada', this.yard.kw > 0 && prizen('armada') < 1 ? 4 - pov('f:armada') * 0.09 : 0],
        ['vorove', prizen('vor') >= 2 ? 0 : 3 + Math.min(4, this.bohatstvi() / 2500) - pov('f:vor') * 0.09],
        ['zhari', 3 + Math.min(3, hori / 80)],
        ['tezky', w > 9 ? 2 + w / 14 : 0]
      ];
    let s: Forma = 'zlodeji';
    if (this.prod() >= 3 && y.wave > 0) {
      const L = V.filter(([k, v]) => v > 0 && DRUHY_NAJEZDU[k].od <= y.wave).map(
        ([k, v]) => [k, v * (y.byl === k ? 0.25 : B[k] ? 1 : 1.8)] as [Forma, number]
      );
      let q = r() * L.reduce((a, l) => a + l[1], 0);
      s = (L.find(l => (q -= l[1]) <= 0) || L[0])[0];
    }
    y.kdo = s;
    y.stopa = n;
    return s;
  }
  /** Stopa, kterou nechali; pro danou noc vždycky stejná. */
  stopa() {
    const S0 = DRUHY_NAJEZDU[this.kdoPrijde()].stopa;
    return S0[hash(this.c.seed + '/stopa/' + this.nid()) % S0.length];
  }
  odds(n = this.size()) {
    const Y = this.yard,
      f = this.kdoPrijde(),
      Q = DRUHY_NAJEZDU[f],
      bezi = (k: string) => Y.y.m.filter(m => m.k === k && Y.rt.get(m)?.st === 'jede').length,
      lit = bezi('reflektor') > 0,
      H = this.c.crew.filter(q => q.job === 'hlida' && platny(q) > 0),
      V = Math.min(H.length, Y.tally('vez')),
      atk = Math.round(n * (9 + Math.min(40, dayN()) * 0.35 + neb(this.c) * 2.5) * (f === 'tezky' ? 1.35 : f === 'smecka' ? 0.8 : 1));
    let d = this.defense() * 0.3 + Math.min(20, Y.tally('plot') * 0.8) * (f === 'smecka' ? 2 : 1) + Math.min(40, Y.tally('zed') * 2.2);
    for (const m of Y.y.m)
      if (m.k === 'kulomet' && m.hp > 0)
        d +=
          (m.am ? 15 + (Math.min(KULOMET.max, m.am) / KULOMET.max) * 9 : 1) * STUPNE[m.lv || 0].k * (1 + silaN('n_palba')) * (lit ? 1.18 : 1) * Q.kul;
    for (const q of H) d += 10 * platny(q);
    if (prizen('armada') >= 4) d += 26;
    d += V * 14 + Math.min(3, Y.tally('delo')) * (f === 'zhari' ? 26 : 11) * (has(S.store, 'voda') > 3 ? 1 : 0.2);
    if (bezi('sirena')) d *= 1.12;
    d += Math.min(30, this.minyVenku() * 9) * (f === 'tezky' ? 1.6 : 1);
    return { atk, def: Math.round(d), n, f };
  }
  /** Vlastní pasti a miny položené venku. */
  private minyVenku() {
    return (this.c.pasti || []).filter(p => p.k === 'ulice').length;
  }
  /** Co čeká dům příští noc. n = kolik jich přijde, vi = ví se to jistě (večer už jsou vidět stopy). */
  hrozba() {
    const at = this.yard ? this.raidAt() : 0;
    return { ...this.odds(), vi: !!at, at, stopa: at ? this.stopa() : '' };
  }
  venku(min: number): void {
    void min;
  }
  pass(min: number, o: { rest?: boolean; fire?: boolean; flow?: boolean; pytel?: boolean } = {}) {
    super.pass(min, o);
    this.watch();
    this.venku(min);
  }
  /** Je čas? Přes den stopy, večer varování, v noci siréna. */
  /** Na kolik procent se dvůr ubrání bez hráče: stejný výpočet jako v `auto`. */
  ubrani(q = this.odds()) {
    const k = (q.def * (um('velObrana') ? 1.35 : 1)) / Math.max(1, q.atk);
    return Math.round(clamp((k - 0.75) / 0.55, 0, 1) * 100);
  }
  private tW = 0;
  update(dt: number) {
    super.update(dt);
    // nájezd přijde včas, i když se zrovna nic neděje a čas neběží po hodinách
    if ((this.tW -= dt) > 0) return;
    this.tW = 1;
    if (this.mode !== 'volno' || this.rd || this.lock || !this.yard || !this.me) return;
    const at = this.raidAt();
    if (at && S.t >= at) this.watch();
  }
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
        const f = this.kdoPrijde();
        if (this.prod() >= 3) {
          this.ui.toast(this.stopa(), DRUHY_NAJEZDU[f].ic, -1);
          if (f === 'vorove') setTimeout(() => this.vyber(), 2600);
        }
      }
      const vic = this.yard.y.m.some(m => m.k === 'sirena' && this.yard.rt.get(m)?.st === 'jede');
      if (left < (predtucha() || vic ? 480 : 160) && y.warn !== n) {
        y.warn = n;
        const f = DRUHY_NAJEZDU[this.kdoPrijde()];
        this.ui.toast(vic ? `Dnes v noci: ${f.cs.toLowerCase()}, asi ${this.size()}` : 'V noci někdo přijde', 'sirena', -1);
        audio.sfx('horn', { vol: 0.3 });
        this.predem();
      }
      return;
    }
    if (this.mode !== 'volno' || this.lock) return;
    y.raid = n;
    if (y.arm !== n) return; // dvůr stojí až od téhle chvíle, dnes ještě nikdo nejde
    const e = this.gate();
    if (!this.floor && e && Math.hypot(this.me.x - e[0], this.me.z - e[1]) < 48 && left > -200) this.live();
    else if (this.isHome() && left > -200) {
      const q = this.odds();
      audio.sfx('horn');
      this.ui.siren(
        q,
        () => {
          this.exit();
          setTimeout(() => this.live(), 700);
        },
        () => this.auto()
      );
    } else this.auto();
  }
  /** Stín jim v noci poškodí tábor, kupec si klid koupí. */
  private predem() {
    const f = this.kdoPrijde(),
      stin = cesta('stin'),
      kupec = cesta('kupec') && f !== 'vorove';
    if (this.prod() < 3 || !(stin || kupec)) return;
    const cena = Math.max(80, Math.round((this.bohatstvi() * 0.09 + this.windows() * 14) / 10) * 10),
      klid = (dni: number) => () => {
        this.yard.y.raid = this.nid();
        this.c.klidDo = Math.max(this.c.klidDo || 0, dayN() + dni);
        return dni > 1 ? `Klid na ${dni} dny` : 'Dnes v noci klid';
      },
      zver = f === 'smecka';
    this.spust(
      {
        s: {
          id: 'predem',
          kde: ['dvur'],
          ic: DRUHY_NAJEZDU[f].ic,
          t: zver ? 'Víš, kde se smečka schází. Je to kousek.' : 'Víš, kde dnes táboří. Je to hodina cesty.',
          o: [
            ...(stin
              ? [
                  {
                    cs: zver ? 'Odlákat je' : 'Poškodit jim výstroj',
                    ic: 'moon',
                    p: 42,
                    m: 'quiet',
                    ok: { t: zver ? 'Vyjí o tři kopce dál.' : 'Do rána budou hledat boty.', xp: 40, h: 2, nrg: -14, dov: ['tic', 6], fce: klid(2) },
                    no: { t: 'Praskla větvička. Samozřejmě.', h: 1, nrg: -8, boj: [zver ? 'vlk' : 'lupic', 2] }
                  }
                ]
              : []),
            ...(kupec
              ? [
                  zver
                    ? { cs: 'Nechat jim maso', ic: 'meat', p: 100, da: [['maso', 4]], ok: { t: 'Olizují se. Dnes už nikam nejdou.', fce: klid(2) } }
                    : {
                        cs: 'Poslat jim peníze',
                        ic: 'coin',
                        p: 100,
                        rub: cena,
                        ok: { t: 'Vzkázali, že tě mají rádi.', dov: ['obc', 6], fce: klid(3) }
                      }
                ]
              : []),
            { cs: 'Počkat doma', ic: 'home', p: 100, ok: { t: 'Ať přijdou.' } }
          ]
        },
        k: {}
      } as any,
      'dvur',
      700
    );
  }
  /** Vorové si nejdřív pošlou posla: zaplatit, usmlouvat, nebo počkat na noc. */
  private vyber() {
    if (this.prod() < 3 || !this.isHome()) return;
    const cena = Math.max(60, Math.round((this.bohatstvi() * 0.07 + this.windows() * 12) / 10) * 10),
      klid = (dni: number) => () => {
        this.yard.y.raid = this.nid();
        this.c.klidDo = Math.max(this.c.klidDo || 0, dayN() + dni);
        (this.yard.y.byli ||= {}).vorove = (this.yard.y.byli!.vorove || 0) + 1;
        this.yard.y.byl = 'vorove';
        return dni > 1 ? `Klid na ${dni} dny` : 'Dnes v noci klid';
      };
    this.spust(
      {
        s: {
          id: 'vor_vyber',
          kde: ['dvur'],
          ic: 'vor',
          t: 'Kluk se zlatým zubem: „Máš to tu hezké. Hoří to?“',
          o: [
            { cs: 'Zaplatit', ic: 'coin', p: 100, rub: cena, ok: { t: '„S tebou je radost.“', pov: { 'f:vor': 6 }, fce: klid(3) } },
            {
              cs: 'Smlouvat',
              ic: 'talk',
              p: 48,
              m: 'talk',
              rub: Math.round(cena / 2),
              ok: { t: '„Dobře. Dneska mám měkké srdce.“', pov: { 'f:vor': 3 }, dov: ['rec', 5], fce: klid(2) },
              no: { t: '„Tak v noci.“ Zlatý zub se blýskl.', rub: Math.round(cena / 2), fce: () => void this.yard.y.wave++ }
            },
            { cs: 'Vyhodit ho', ic: 'exit', p: 100, ok: { t: '„Tak v noci.“ Usmíval se.', pov: { 'f:vor': -4 }, nal: 1 } }
          ]
        },
        k: {}
      },
      'dvur',
      400
    );
  }
  /** Místo před domem. */ gate(): P2 | null {
    const c = this.c;
    return this.city.entries.find(e => e.b === c.base.b && e.sec === c.base.sec)?.out || null;
  }
  /** Nájezd naživo: přijdou ze tmy na jedné straně. Každý druh jde po něčem jiném. */
  live() {
    if (this.rd || this.floor || this.mode === 'konec') return;
    const Y = this.yard,
      L = this.lvl,
      g = this.gate(),
      M = Y.y.m.filter(m => m.hp > 0 && !ZABRANY.has(m.k)),
      maly = this.prod() < 3;
    if (!M.length && !g) return;
    const cx = maly && g ? g[0] : M.reduce((a, m) => a + m.x, 0) / M.length,
      cz = maly && g ? g[1] : M.reduce((a, m) => a + m.z, 0) / M.length,
      n = this.size(),
      f = this.kdoPrijde(),
      Q = DRUHY_NAJEZDU[f],
      st = clamp(Math.floor((neb(this.c) - 1) * 0.6 + Y.y.wave * 0.16 + R() * 1.6), 0, Q.foes.length - 1),
      kind = maly ? ['lupic', 'lupic', 'najemnik'] : Q.foes[Y.y.wave ? st : 0];
    let from: P2 | null = null;
    for (let i = 0; i < 90 && !from; i++) {
      const a = R() * 6.283,
        d = R.f(21, 29),
        x = Math.round(cx + Math.cos(a) * d),
        z = Math.round(cz + Math.sin(a) * d);
      if (!L.free(x, z) || (this.vis[L.i(x, z)] && i < 60)) continue;
      const kam = maly || !M.length ? [g!] : Y.cells(R.pick(M));
      if (L.mine(() => L.path([x, z], kam as P2[], { near: true, max: 9000 }))) from = [x, z];
    }
    if (!from) return this.auto();
    const rd: Raid = (this.rd = { foes: [], all: n, t: 0, broke: [], stolen: new Map(), from, dead: 0, f }),
      F = from,
      rada = kind.filter(k => k !== 'domovnik' && k !== 'velitel' && k !== 'plechovy' && k !== 'medved'),
      spec = kind.filter(k => k === 'domovnik' || k === 'velitel' || k === 'plechovy' || k === 'medved');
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
      u.raid = { t: R.f(0, 1), m: null, home: p, flee: false, bad: 0 };
      u.spd *= u.a.look.kind === 'najemnik' ? 1.7 : 1.25;
      u.vis = this.sees(u);
      rd.foes.push(u);
    }
    // vorové mají na dvoře svého člověka: jeden kulomet mlčí
    if (f === 'vorove') {
      const k = Y.y.m.filter(m => m.k === 'kulomet' && m.hp > 0 && (m.am || 0) > 0);
      if (k.length > 1) {
        const m = R.pick(k);
        m.am = 0;
        const [x, z] = Y.mid(m);
        setTimeout(() => this.ui.float([x, 2, z], 'Někdo vyndal náboje!', '#ff9a78', true), 1800);
      }
    }
    this.units = this.street;
    this.guard();
    for (const [i, u] of rozprchni(this, cx, cz, 34).entries()) if (i < 4) this.guards.push(najezdPomoc(this, u));
    audio.sfx('horn');
    this.ui.banner(
      maly ? 'V domě je zloděj' : 'NÁJEZD',
      maly ? 'Jdou ke dveřím' : `${Q.kdo}. ${n === 1 ? 'Je jeden' : n > 4 ? 'Je jich ' + n : 'Jsou ' + n}.`
    );
    this.music();
    this.ui.hud();
  }
  /** Parťáci na hlídce vyběhnou ven s puškou. */
  private guard() {
    const g = this.gate();
    if (!g) return;
    const V = this.yard.y.m.filter(m => m.k === 'vez' && m.hp > 0),
      Q = this.c.crew.filter(q => q.job === 'hlida' && platny(q) > 0).slice(0, 4 + V.length);
    for (const [i, q] of Q.entries()) {
      let p: P2 | null = null;
      const vez = V[i];
      if (vez) p = [vez.x + (vez.r % 2), vez.z + 1];
      for (let r = 1; r < 6 && !p; r++)
        for (let a = -r; a <= r && !p; a++)
          for (let b = -r; b <= r && !p; b++)
            if (this.lvl.free(g[0] + a + i, g[1] + b) && !this.occu(g[0] + a + i, g[1] + b)) p = [g[0] + a + i, g[1] + b];
      if (!p) continue;
      const u = this.npc(
        { id: 'h' + q.id, por: q.por, name: q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
        p,
        this.street,
        vez ? 4.05 : 0
      );
      if (vez) {
        const [vx, vz] = this.yard.mid(vez);
        u.px = vx;
        u.pz = vz;
        u.a.root.position.set(vx, 4.05, vz);
        u.vez = vez;
      }
      u.side = 'druh';
      u.a.setLook({ ...((PORTRAITS as any)[q.por]?.look || u.a.look), hand: 'samopal' });
      u.k = q.lvl;
      u.t = R();
      this.guards.push(u);
    }
    // armáda si svých lidí váží: k velkému nájezdu pošle dva vojáky
    if (prizen('armada') >= 4 && this.prod() >= 3)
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
  private unguard() {
    for (const u of this.guards) {
      if (u.docasny) {
        najezdKonec(u);
        continue;
      }
      u.dispose();
      for (const L of [this.street, this.units]) {
        const i = L.indexOf(u);
        if (i >= 0) L.splice(i, 1);
      }
    }
    this.guards = [];
  }
  ytick(dt: number) {
    const r = this.rd;
    if (this.floor || this.mode !== 'volno') return;
    dt = Math.min(0.1, dt);
    this.hori(dt);
    if (!r) return;
    r.t += dt;
    this.boom -= dt;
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
    if (r.dead >= Math.ceil(r.all * (this.houka() ? 0.34 : 0.62)) && r.f !== 'tezky')
      for (const u of r.foes) if (u.raid && !u.raid.flee) u.raid.flee = true;
    if (!r.foes.length) this.finish();
    else if (r.t > 240 || (this.hourNow() > 5.5 && this.hourNow() < 12)) for (const u of r.foes) if (u.raid) u.raid.flee = true;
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
    u.vis = this.sees(u);
    if ((q.led = (q.led || 0) - dt) > 0) return; // přimrzl
    q.t -= dt;
    const near = u.dist(this.me);
    // smečka jde i po lidech, ostatní si hráče všimnou, až když jim stojí v cestě
    if (near <= (q.flee ? 1 : u.foe!.ai === 'smecka' ? 6.5 : 3) && L.los([u.x, u.z], [this.me.x, this.me.z])) {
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
    if (q.dum) return this.kDomu(u, r);
    if (!q.m || !Y.y.m.includes(q.m) || q.m.hp <= 0) q.m = this.prey(u, r.f);
    if (!q.m) {
      // na dvoře není nic pro ně: zkusí to rovnou do domu, vlci utečou
      if (r.f === 'smecka' || !this.gate()) q.flee = true;
      else q.dum = 1;
      return;
    }
    const C = Y.cells(q.m);
    if (C.some(([x, z]) => Math.abs(x - u.x) + Math.abs(z - u.z) === 1)) {
      // vybrat sklad i nažrat se chvíli trvá, ať se to dá ještě stihnout
      if (r.f === 'vorove' && q.m.k === 'sklad' && !q.kutal) {
        q.kutal = true;
        q.t = R.f(4, 6);
        u.play('search');
        if (u.vis) this.ui.float(u.head, 'Vybírá sklad', '#ffb09a');
      }
      if (q.t <= 0) {
        q.t = r.f === 'smecka' && !ZABRANY.has(q.m.k) ? 3 : 1.1;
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
    if (this.rd?.f === 'smecka' && ++q.bad > 5) {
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
    if (!g || um('zamZavora')) return void (q.flee = true);
    if (Math.abs(u.x - g[0]) + Math.abs(u.z - g[1]) <= 1) {
      if (q.dum === 1) {
        q.dum = 2;
        q.t = R.f(3.5, 5.5);
        audio.sfx('door', { vol: 0.7 });
        if (u.vis) this.ui.float(u.head, 'Páčí dveře', '#ffb09a');
      } else if (q.t <= 0) this.ukradni(u, r, 0.22);
      else if (q.t > 0) u.play('search');
      return;
    }
    const p = this.lvl.path([u.x, u.z], g, { near: true, busy: this.obsazeno(u), max: 9000 });
    if (p?.length) u.goto(p.slice(0, 14));
    else this.skrz(u, [g]);
  }
  /** Co si zloděj vezme: radši cenné než plevel, ale jen co unese a schová pod kabát. */
  private lup(L: St[], dil: number): [St, number] | null {
    const strop = 40 + this.bohatstvi() * 0.01,
      V = L.map(s => {
        const d = it(s),
          n = Math.min(
            Math.ceil(s.n),
            Math.max(1, Math.ceil(s.n * dil)),
            Math.max(1, Math.ceil(strop / Math.max(0.5, d.val))),
            Math.max(1, Math.floor(15 / Math.max(0.05, d.kg)))
          );
        return [s, n, Math.sqrt(d.val * n)] as [St, number, number];
      });
    let q = R() * V.reduce((a, v) => a + v[2], 0);
    const v = V.find(v => (q -= v[2]) <= 0) || V[0];
    return v ? [v[0], v[1]] : null;
  }
  /** Sebere něco ze zásob a utíká s tím pryč. Vorové berou nejdražší. */
  private ukradni(u: Unit, r: Raid, dil: number) {
    const L = S.store.filter(s => !it(s).slot && !s.jm && s.n >= 1);
    u.raid!.flee = true;
    if (!L.length) return;
    const s = L.sort((a, b) => it(b).val * Math.ceil(b.n * dil) - it(a).val * Math.ceil(a.n * dil))[0],
      [w, n] = r.f === 'vorove' ? [s, clamp(Math.ceil(s.n * dil), 1, 14)] : this.lup(L, dil)!,
      g = take(S.store, w, n);
    if (!g) return;
    u.raid!.loot = g;
    r.stolen.set(g.i, (r.stolen.get(g.i) || 0) + g.n);
    if (u.vis) this.ui.float(u.head, 'Mám to!', '#ffb09a');
    audio.sfx('loot', { vol: 0.5 });
  }
  /** Co je pro ně nejzajímavější: zlodějům sklad, vojákům proud, smečce jídlo, žhářům všechno, co hoří. */
  private prey(u: Unit, f: Forma): Mach | null {
    let b: Mach | null = null,
      bd = 1e9;
    for (const m of this.yard.y.m) {
      if (m.hp <= 0 || ZABRANY.has(m.k) || m.k === 'vyhybka' || u.raid!.ne?.has(m.id)) continue;
      const o = STAVBY_OBRANA.has(m.k);
      if (f === 'smecka' && !JIDLO_STROJE.has(m.k)) continue;
      if (f === 'zhari' && (m.oh || 0) > 0) continue;
      if (f === 'vorove' && m.k !== 'sklad') continue;
      const vaha =
        f === 'zlodeji'
          ? m.k === 'sklad'
            ? -9
            : m.k === 'sloup'
              ? 5
              : o
                ? -1
                : 0
          : f === 'armada'
            ? m.k === 'sloup'
              ? -16
              : ZDROJE.includes(m.k)
                ? -12
                : o
                  ? -3
                  : 0
            : f === 'zhari'
              ? HORI.has(m.k)
                ? -9
                : 6
              : f === 'tezky'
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
    if (!zabrana && r.f === 'zhari') {
      this.zapal(m, 1);
      u.raid!.m = null;
      // láhev měl jednu, málokdo dvě
      if (++u.raid!.bad > 1 || R.ch(0.6)) u.raid!.flee = true;
      return;
    }
    if (!zabrana && r.f === 'smecka') {
      // žerou zásoby, stroj nechají být
      const L = S.store.filter(s => it(s).food);
      const s = L.length ? R.pick(L) : null,
        g = s && take(S.store, s, clamp(Math.ceil(s.n * 0.12), 1, 6));
      if (g) {
        r.stolen.set(g.i, (r.stolen.get(g.i) || 0) + g.n);
        if (u.vis) this.ui.float(u.head, `−${g.n} ${it(g).cs}`, '#ffb09a');
      }
      audio.sfx('eat', { vol: 0.5 });
      if (!g || ++u.raid!.bad > 2) u.raid!.flee = true;
      return;
    }
    if (!zabrana && r.f === 'vorove') return this.ukradni(u, r, 0.35);
    const d =
      R.f(7, 12) * u.k * (zver ? 0.55 : K === 'najemnik' ? 1.25 : u.foe!.id === 'plechovy' ? 2.2 : 1) * (r.f === 'armada' && !zabrana ? 1.35 : 1);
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
      if (!zver && r.f !== 'armada' && r.f !== 'tezky') this.ukradni(u, r, 0.25);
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
    const P = this.c.crew.filter(q => !q.vyp && !((q.zran || 0) > S.t));
    if (P.length && (this.kyble -= dt) <= 0) {
      this.kyble = 5.4 / (0.7 + P.length * 0.3);
      const m = [...L].sort((a, b) => a.hp - b.hp)[0];
      this.uhas(m, R.pick(P).name.split(' ')[0] + ' hasí');
    }
    for (const m of L) {
      m.oh! -= dt;
      m.hp -= dt * Math.max(2.6, Y.hpMax(m.k) * 0.035);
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
    u.dispose();
    for (const L of [this.street, this.units]) {
      const i = L.indexOf(u);
      if (i >= 0) L.splice(i, 1);
    }
  }
  // ——— střelba ———
  private aimAt(m: Mach, F: Unit[]): [Unit, number] | null {
    const Y = this.yard,
      [x, z] = Y.mid(m),
      lit = Y.y.m.some(q => q.k === 'reflektor' && Y.rt.get(q)?.st === 'jede' && Math.hypot(q.x - m.x, q.z - m.z) < 9),
      D = KULOMET.dost + (lit ? 3 : 0);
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
      m.am!--;
      this.gunT.set(m.id, (KULOMET.cad * R.f(0.9, 1.15)) / STUPNE[m.lv || 0].k / (1 + silaN('n_palba')));
      this.fire(m, u, R() < 0.9 - far * 0.35);
    }
    for (const g of this.guards) {
      g.t -= dt;
      if (g.t > 0) continue;
      if (g.vez && g.vez.hp <= 0) {
        // věž spadla i s ním: dál střílí ze země
        g.vez = undefined;
        g.a.root.position.y = 0;
      }
      let b: Unit | null = null,
        bd = g.vez ? VEZ.dost : 11;
      for (const u of r.foes) {
        const d = Math.hypot(u.px - g.px, u.pz - g.pz);
        if (u.st !== 'mrtvy' && d < bd && (g.vez || this.lvl.los([g.x, g.z], [u.x, u.z]))) {
          bd = d;
          b = u;
        }
      }
      if (!b) {
        g.t = 0.4;
        continue;
      }
      g.t = g.vez ? VEZ.cad * R.f(0.85, 1.2) : R.f(1, 1.5);
      g.face(b.x, b.z);
      g.play('shoot');
      const hit = R() < (g.vez ? 0.66 : 0.5) + g.k * 0.05;
      this.yv.shot(g.px + Math.sin(g.tr) * 0.8, g.vez ? 5.4 : 1.35, g.pz + Math.cos(g.tr) * 0.8, b.px, 1.1, b.pz);
      if (this.boom <= 0) {
        this.boom = 0.07;
        audio.sfx('rifle', { vol: 0.5 });
      }
      if (hit) this.wound(b, (g.vez ? R.f(...VEZ.dmg) : R.f(8, 13)) + g.k * 2);
    }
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
    if (t > 0 || !ok || !spend([S.store], 'voda', 1)) return;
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
    if (hit) this.wound(u, R.f(...KULOMET.dmg) * (u.foe!.id === 'plechovy' ? 0.45 : 1));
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
    stat('zabito');
    if (this.rd) this.rd.dead++;
    const L: St[] = (Fight.prototype.drop as any).call({ G: this }, u),
      x = Math.round(u.foe!.xp * 0.6);
    if (L.length) this.drop(u.x, u.z, L, u.name || u.foe!.cs, false);
    this.xp(x);
  }
  /** Kulomety v tahovém boji: každý vystřelí jednou za kolo. */
  async support(F: Fight) {
    if (this.floor || !this.yard) return;
    for (const m of this.yard.y.m) {
      if (m.k !== 'kulomet' || m.hp <= 0 || (m.am || 0) < 2 || F.over) continue;
      const q = this.aimAt(m, F.foes);
      if (!q) continue;
      const [u] = q,
        [x, z] = this.yard.mid(m);
      m.am! -= 2;
      this.yv.aim.set(m.id, Math.atan2(u.px - x, u.pz - z));
      const hit = R() < 0.82;
      this.yv.shot(x, 0.98, z, u.px, 1, u.pz);
      audio.sfx('turret');
      if (hit) await F.harm(u, R.f(...KULOMET.dmg) * 1.3);
      else this.ui.float(u.head, 'vedle', '#b9b29c');
      await wait(140);
    }
    // hlídka a kamarádi nestojí s rukama v kapsách
    for (const g of this.guards) {
      if (F.over) return;
      const b = F.foes
        .filter(
          u => u.st !== 'mrtvy' && Math.hypot(u.px - g.px, u.pz - g.pz) < (g.vez ? VEZ.dost : 11) && (g.vez || this.lvl.los([g.x, g.z], [u.x, u.z]))
        )
        .sort((a, c) => a.dist(g) - c.dist(g))[0];
      if (!b) continue;
      g.face(b.x, b.z);
      g.play('shoot');
      this.yv.shot(g.px + Math.sin(g.tr) * 0.8, g.vez ? 5.4 : 1.35, g.pz + Math.cos(g.tr) * 0.8, b.px, 1.1, b.pz);
      audio.sfx('rifle', { vol: 0.6 });
      if (R() < (g.vez ? 0.66 : 0.5) + g.k * 0.05) await F.harm(b, (g.vez ? R.f(...VEZ.dmg) : R.f(8, 13)) + g.k * 2);
      else this.ui.float(b.head, 'vedle', '#b9b29c');
      await wait(160);
    }
  }
  // ——— konec nájezdu ———
  private finish() {
    const r = this.rd;
    if (!r) return;
    this.rd = null;
    const B = r.broke,
      ok = !B.length && !r.stolen.size;
    this.zapisNajezd(r.f);
    if (ok) stat('odrazeno');
    this.unguard();
    this.ui.banner(
      ok ? 'Odraženi' : 'Je po všem',
      ok
        ? r.dead
          ? `Vyřazeno jich ${r.dead}`
          : 'Ani jeden neprošel'
        : B.length
          ? (r.f === 'zhari' ? 'Shořelo: ' : 'Rozbito: ') + pohromade(B, 3)
          : r.f === 'smecka'
            ? 'Nažrali se a šli'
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
  private zapisNajezd(f: Forma) {
    const y = this.yard.y;
    if (this.prod() >= 3 || y.wave) y.wave++;
    (y.byli ||= {})[f] = (y.byli![f] || 0) + 1;
    y.byl = f;
    y.kdo = undefined;
    this.c.vynuc = undefined;
    this.c.raid++;
    stat('najezdy');
  }
  /** Nájezd bez hráče: dopočítá se podle obrany, následky podle toho, kdo přišel. */
  auto(n = this.size()) {
    const y = this.yard.y,
      f = this.rd?.f || this.kdoPrijde(),
      Q = DRUHY_NAJEZDU[f],
      q = this.odds(n),
      // zástupce velí, i když hráč není doma
      k = (q.def * (um('velObrana') ? 1.35 : 1)) / Math.max(1, q.atk * R.f(0.75, 1.3)),
      N: string[] = [],
      kolik = n === 1 ? 'v noci přišel jeden' : n < 5 ? `v noci přišli ${n}` : `v noci jich přišlo ${n}`,
      G = y.m.filter(m => m.k === 'kulomet' && m.hp > 0 && m.am);
    let s = n * 5;
    for (const m of G) {
      const u = Math.min(m.am!, Math.ceil(s / G.length));
      m.am! -= u;
    }
    if (f !== 'smecka' && Y_VODA(this.yard)) spend([S.store], 'voda', Math.min(has(S.store, 'voda'), n));
    this.zapisNajezd(f);
    // co venku bouchlo nebo sklaplo, to už tam neleží
    let min = Math.ceil(n / 2);
    this.c.pasti = (this.c.pasti || []).filter(p => p.k !== 'ulice' || min-- <= 0);
    const doma = um('zamZavora');
    if (k >= 1) {
      stat('odrazeno');
      N.push(`${Q.cs}: ${kolik}. Neprošel nikdo.`);
      this.xp(20 + n * 5);
      if (R.ch(0.6)) {
        const i = R.pick(
          f === 'armada'
            ? ['naboje762', 'cigarety', 'suchary']
            : f === 'zhari'
              ? ['kanystr', 'zapalky', 'vodka']
              : f === 'smecka'
                ? ['maso', 'kuze']
                : ['cigarety', 'naboje9', 'tusonka', 'obvaz', 'vodka']
        );
        if (ITEMS[i]) {
          add(S.store, mk(i, 1));
          N.push('Zbylo po nich: ' + ITEMS[i].cs);
        }
      }
    } else {
      const zle = 1 - k,
        M = y.m.filter(m => m.hp > 0 && m.k !== 'vyhybka' && !ZABRANY.has(m.k)),
        rozbij = (L: Mach[], b: number) => {
          const X: string[] = [];
          for (let i = 0; i < b && L.length; i++) {
            const m = L.splice(R.int(0, L.length - 1), 1)[0];
            m.hp = 0;
            m.oh = 0;
            X.push(this.yard.def(m.k).cs);
          }
          return X;
        },
        vezmi = (L: St[], kusu: number, dil: number) => {
          const X: string[] = [];
          for (let i = 0; i < (doma ? 0 : kusu) && L.length; i++) {
            const [s, k] = f === 'vorove' || f === 'smecka' ? [L[0], Math.ceil(L[0].n * dil)] : this.lup(L, dil)!,
              g = S.store.includes(s) && take(S.store, s, k);
            L.splice(L.indexOf(s), 1);
            if (g) X.push(`${g.n}× ${it(g).cs}`);
          }
          return X;
        },
        b = clamp(Math.round(zle * M.length * 0.5), 1, 6);
      let X: string[] = [],
        V: string[] = [];
      if (f === 'smecka')
        V = vezmi(
          S.store.filter(s => it(s).food).sort(() => R() - 0.5),
          3,
          0.4
        );
      else if (f === 'vorove')
        V = vezmi(
          S.store.filter(s => s.n > 0 && !s.jm).sort((a, b) => it(b).val * b.n - it(a).val * a.n),
          3,
          0.45
        );
      else if (f === 'zhari') {
        // hoří to pohromadě: první stroj a co stojí vedle
        const o = R.pick(M.filter(m => HORI.has(m.k)).length ? M.filter(m => HORI.has(m.k)) : M);
        if (o) {
          const [x, z] = this.yard.mid(o);
          X = rozbij(M.filter(m => Math.hypot(this.yard.mid(m)[0] - x, this.yard.mid(m)[1] - z) < 5).slice(0, b + 1), b + 1);
        }
        V = vezmi(
          S.store.filter(s => ['uhli', 'drevo', 'prkna', 'papir', 'ropa', 'kanystr'].includes(s.i)),
          2,
          0.4
        );
      } else if (f === 'armada')
        X = rozbij(
          M.filter(m => m.k === 'sloup' || ZDROJE.includes(m.k)),
          b + 1
        );
      else if (f === 'tezky') X = rozbij(M.filter(m => STAVBY_OBRANA.has(m.k)).concat(M.filter(m => !STAVBY_OBRANA.has(m.k)).slice(0, 2)), b + 1);
      else {
        if (M.length) X = rozbij(M, this.prod() < 3 ? 0 : b);
        V = vezmi(
          S.store.filter(s => !it(s).slot && s.n > 1),
          2,
          0.3
        );
      }
      N.push(`${Q.cs}: ${kolik}.` + (X.length ? ` ${f === 'zhari' ? 'Shořelo' : 'Rozbito'}: ${pohromade(X, 4)}.` : ''));
      if (V.length) N.push((f === 'smecka' ? 'Snědli ' : f === 'zhari' ? 'Spálili ' : 'Odnesli ') + V.join(', ') + '.');
      else if (doma && f !== 'armada' && f !== 'tezky') N.push('Závora na dveřích držela.');
    }
    this.yard.index();
    this.solids();
    s = 0;
    if (this.rd) {
      for (const u of this.rd.foes) this.gone(u, this.rd);
      this.rd = null;
      this.unguard();
    }
    if (this.sleeping) this.morning.push(...N);
    else for (const t of N.slice(0, 2)) this.ui.toast(t, 'sirena', k >= 1 ? 1 : -1);
    this.checkGoals();
    this.save();
    return k >= 1;
  }
  sleeping = false;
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
void mod;
