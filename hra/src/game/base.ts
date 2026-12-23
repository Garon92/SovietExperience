// Základna, dny, ovládnutí domů, cesta do jiného města. Rozšiřuje jádro hry.
import { Game, hk, fk, UI } from './game';
import { Dvur } from './dvur';
import { Fight } from './combat';
import { DRUH } from '../data/nepratele';
import { prizen } from '../core/state';
import { denVyprav } from './vyprava';
import { denUmeni } from './umeni';
import { S, City, Crew, add, mk, has, spend, take, mod, save, dayN, it, maxHp, clamp, stat, St, hour, kgOf, temp, maJm, tvrdne } from '../core/state';
import { ITEMS } from '../data/items';
import { PLANY } from '../data/kraft';
import { STATIONS, MYRULES, JOBS, SAY } from '../data/rules';
import { R, hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import { wait, Unit } from './units';
import { Npc, say, worth, makeNpc } from './people';
import { novyClovek, uloz, poznej, rysJm, veta, maRys } from './lide';
import { novyCrew as zKoho, denDoma, platny } from './domov';
import { denSvazu, zpravaTrhu, zasobaMesta } from './obchod';
import { denDluhu } from './vymahaci';
import { denDvoru } from './dvory';
import { denNormy } from './norma';
import { denTras } from './trasy';
import { denPraci } from './cestuj';
import { vyber, povest } from './rezie';
import { vUkolech, diky } from './ukoly';
import { snezEsus } from './hrnec';
import { podobaParty } from './podoba';
import { druzinaSem } from './parta';
import type { Clovek, Cislo } from '../core/state';
import { RYS } from '../data/lide';
import { CITIES } from '../data/cities';
import { kmBetween } from '../map/worldmap';
import type { P2 } from '../world/level';
import { obytny, jeDum, jmenoDomu, ikonaDomu } from '../world/domy';
import { denPoruch } from './tovarna';
import { denMoci, kolikSviti, prizenMax, kontrolaPrizne, zkusPlan, sefPadl } from './moc';
import { ST5 } from '../data/moc';
import type { StavS } from '../core/state';
import { vynosDomu, coDa } from './vynosy';
import { maDomov, jineObdobi } from './svet';
import { misto } from '../data/mista';
import { JOBI, JOBF, JOBR, FOES } from '../data/rules';
import { pouzijVec } from './pouziti';
import * as drob from './drobnosti';
import * as umim from './umim';
import { vezmi, koristZ } from './umim';
import { korist } from './combat';
import { vyfot } from '../render/portret/foto';
import { cvic } from './vyvoj';
import { povol, um, stranka, cesta, kg, maxKg } from '../core/state';
import { zapis } from './denik';
import { denTvare } from './tvar';
import { rano, zrada, msta } from './pravidla';
import type { Job } from '../core/state';
export interface Goal {
  id: string;
  cs: string;
  ic: string;
  n: number;
  have(): number;
  xp: number;
  h?: string;
}
const RYS_ID = Object.keys(RYS);
export class Hra extends Dvur {
  F: Fight | null = null;
  /** stavba, která byla dnes ráno hotová: ukáže se */ poStavbe: StavS | null = null;
  fight(first: boolean) {
    if (this.F || this.mode === 'boj' || this.mode === 'konec') return;
    this.F = new Fight(this, first);
    if (!this.F.foes.length) this.F.end('');
  }
  /** Kdo padl do pasti nebo ve spánku: vchod po domovníkovi, kraj po pánovi, místo v nájezdu. */
  padl(u: Unit) {
    const id = u.foe!.id,
      f = this.floor,
      F = this.F;
    if (id.startsWith('sef_')) sefPadl(this, id.slice(4));
    if (f && (id === 'domovnik' || /^(spr|sef)_/.test(id))) {
      const b = f.b.id,
        s = f.sec,
        kde = S.city;
      if (F) (F as any).won = [b, s];
      else setTimeout(() => S.city === kde && this.capture(b, s), 900);
    }
    if (u.raid && this.rd) this.rd.dead++;
    if (F?.foes.includes(u)) {
      F.foes = F.foes.filter(q => q !== u);
      F.check();
    }
  }
  /** Čas skočil dopředu (cela, bezvědomí): svět mezitím žil dál, den po dni. */
  dohon(t0: number) {
    const t1 = S.t;
    for (let d = Math.floor(t0 / 1440) + 1; d * 1440 <= t1; d++) {
      S.t = d * 1440 + 1;
      this.newDay();
    }
    S.t = Math.max(t1, S.t);
    this.catchUp(t1 - t0);
  }
  /** Smrt uprostřed boje: boj musí skončit taky, jinak by žádný další nezačal. */
  async die() {
    this.F?.end('');
    this.poVyhre = null;
    return super.die();
  }
  /** Dárek u vchodu: nejlevnější věc z batohu. */
  gift() {
    const F = this.floor;
    if (!F) return;
    const h = this.house(F.b.id, F.sec),
      s = S.inv.filter(x => !it(x).slot && !x.jm).sort((a, b) => it(a).val - it(b).val)[0];
    if (h.gift) return;
    // seznam pravidel visí i ve sklepě, dárek se ale nechává u vchodu
    if (!F.exit) return this.ui.toast('Jen v přízemí u dveří', 'gift', -1);
    if (!s) {
      this.ui.toast('Nemáš co dát', 'gift', -1);
      return;
    }
    this.act(F.exit[1], false, () => {
      take(S.inv, s);
      h.gift = true;
      audio.sfx('paper');
      this.me.play('search');
      setTimeout(() => this.me.play('idle'), 700);
      this.calm(10, it(s).cs + ' u dveří', 'gift');
      this.xp(4);
      this.ui.hud();
    });
  }
  stairs(up: boolean) {
    const F = this.floor!,
      h = this.house(F.b.id, F.sec);
    if (up && F.f === 0 && !h.gift && this.rule('darek')) {
      h.gift = true;
      this.calm(-25, 'Bez dárku', 'gift');
    }
    super.stairs(up);
    if (h.known && !h.mine && R.ch(0.05) && !this.c.met['vytah' + (dayN() >> 1)]) {
      this.c.met['vytah' + (dayN() >> 1)] = 1;
      setTimeout(
        () => this.mode === 'volno' && !this.units.some(u => u.side === 'zly' && u.vis && u.st !== 'mrtvy') && this.prihoda('vytah', 1, 0),
        700
      );
    }
  }
  // ——— co se napojuje na jádro hry ———
  use(s: St): boolean {
    const ok = pouzijVec(this, s);
    this.ui.hud();
    this.save();
    return ok;
  }
  noviny() {
    drob.noviny(this);
  }
  kazeta(s: St) {
    return drob.kazeta(this, s);
  }
  dopis() {
    return drob.dopis(this);
  }
  mapaKraje() {
    drob.mapaKraje(this);
  }
  vyfot() {
    return drob.vyfot(this);
  }
  ryby() {
    return drob.ryby(this);
  }
  polozPast(t: 'past' | 'mina') {
    umim.polozPast(this, t);
  }
  hrajKazetu(k: string) {
    audio.kazeta(k);
  }
  zpravaTrhu(): string {
    return zpravaTrhu();
  }
  volnyByt() {
    for (let i = 0; i < 12; i++) {
      const k = this.spotFlat();
      if (k) return k;
    }
    return '';
  }
  vyberNepritele(n: number) {
    return this.koho(n > 1 || R.ch(0.3) ? 'maroder' : 'lupic', 'sv' + Math.floor(S.t));
  }
  snez(s: St): boolean {
    return snezEsus(this, s);
  }
  /** Hoří kousek ode mě sud nebo ohniště? */
  fireNear(): boolean {
    if (this.floor) return false;
    if (this.warmSpot()) return true;
    return this.city.props.some(
      p => (p.k === 'barel' || p.k === 'ohniste') && p.on && !p.off && Math.hypot(p.x - this.me.x - 0.5, p.z - this.me.z - 0.5) < 5
    );
  }
  videl(u: Unit) {
    if (!u.npc || u.npc.trait === 'drsny') return;
    u.npc.mood -= 1;
    this.ui.float(u.head, R.pick(['Já tě vidím.', 'To není tvoje.', 'No teda!']), '#ffd9a0');
    drob.pomluva(this, 2);
  }
  zlodej(u: Unit) {
    drob.pomluva(this, 6);
    if (u.npc && (u.npc.trait === 'drsny' || R.ch(0.3))) this.naNoze(u);
  }
  vSklepe() {
    if (R.ch(0.28)) setTimeout(() => this.mode === 'volno' && this.jump('krysa', R.int(2, 3)), 700);
  }
  fotoZnovu() {
    void vyfot({ ...S.tvar, zena: S.zena ? 1 : undefined, svetlo: 'foto' }).then(u => {
      if (u) S.foto = u;
      this.ui.hud();
    });
  }
  dluh(kdo: string, kolik: number, dni: number) {
    (S.dluhy ||= []).push({ kdo, kolik, do: dayN() + dni, mesto: S.city });
  }
  kapsy(u: Unit) {
    const L = korist(this, u);
    if (L.length) this.drop(u.x, u.z, L, u.name || u.foe!.cs);
  }
  /** Věci zůstaly tam, kde jsi padl: v domě značka u vchodu, venku aspoň zápis v deníku. */
  tipSem(ik: string) {
    const F = this.floor;
    if (F) {
      const k = [F.b.id, F.sec, F.f, this.inFlat || 0].join('/');
      if (!this.c.tips.some(t => t.key === k)) this.c.tips.push({ key: k, ic: ik });
      zapis(ik, 'Batoh zůstal v domě ' + this.city.blds[F.b.id].no);
    } else zapis(ik, 'Batoh zůstal na ulici, kde mě dostali');
  }
  /** Gang si věci odnesl do bytu ve městě; na mapě zůstane značka. */
  skrysGangu(L: St[]): string {
    const k = this.volnyByt();
    if (!k) return '';
    const [b, s, f, n] = k.split('/').map(Number),
      id = [b, s, f].join('/');
    this.c.boxes[['pytel', id, '?' + n, 'Tvoje věci'].join('|')] = L;
    this.c.tips.push({ key: k, ic: 'poklad' });
    zapis('poklad', 'Gang odnesl moje věci do domu ' + this.city.blds[b].no);
    return k;
  }
  /** Z mluvícího člověka se stane soupeř. */
  naNoze(u: Unit) {
    zrada(this);
    u.side = 'zly';
    const f = this.foe('lupic', u.id, [u.x, u.z], this.units, u.y, 'zly');
    f.a.dispose();
    f.a = u.a;
    f.ry = u.ry;
    f.angry = true;
    f.name = u.npc?.name.split(' ')[0] || '';
    this.units.splice(this.units.indexOf(u), 1);
    if (u.npc) {
      u.npc.left = true;
      this.c.met[u.npc.id] = 1;
    }
    setTimeout(() => this.fight(false), 350);
  }
  // ——— příhody ———
  /** Kdy se naposledy něco stalo (skutečný čas), ať příhody nechodí v houfu. */
  private evT = 0;
  /** Zkusí najít situaci pro dané místo a pustí ji. */
  prihoda(kde: 'ulice' | 'dum' | 'vytah' | 'noc' | 'parta' | 'mesto' | 'dvur', p = 1, zpozdeni = 480): boolean {
    if (!R.ch(p)) return false;
    const v = vyber(this, kde);
    if (!v) return false;
    stat('prihody');
    this.spust(v, kde, zpozdeni);
    return true;
  }
  /** Pustí danou situaci, jakmile má hráč volné ruce. */
  spust(v: { s: any; k: any }, kde: any, zpozdeni = 480) {
    this.evT = performance.now();
    let n = 0;
    const mesto = S.city;
    const pust = () => {
      // kdo mezitím odjel, toho už se to netýká
      if (S.city !== mesto) return;
      if (this.mode !== 'volno' || this.lock) return void (n++ < 40 && setTimeout(pust, 1500));
      this.me.path = [];
      this.goalAct = null;
      void this.ui.situace(v, kde);
    };
    setTimeout(pust, zpozdeni);
  }
  entered(k: string) {
    const c = this.c;
    vUkolech.byt(this, k);
    if (c.own.includes(k) || c.met['ev:' + k] || this.mode !== 'volno') return;
    c.met['ev:' + k] = 1;
    if (this.units.some(u => u.side === 'zly' && u.vis && u.st !== 'mrtvy')) return;
    this.prihoda('dum', S.stats.prihody ? 0.24 : 1);
  }
  /** Příhoda skončila rvačkou: nepřátelé vylezou kousek od hráče. */
  /** Boj hned teď. `sam`: začal si ho hráč, takže je na tahu první. */
  jump(id: string, n: number, sam = false) {
    const me = this.me,
      P: P2[] = [];
    for (let r = 1; r < 6 && P.length < n; r++)
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++)
          if (
            Math.max(Math.abs(a), Math.abs(b)) === r &&
            P.length < n &&
            this.lvl.free(me.x + a, me.z + b) &&
            this.lvl.los([me.x, me.z], [me.x + a, me.z + b]) &&
            !this.occu(me.x + a, me.z + b)
          )
            P.push([me.x + a, me.z + b]);
    const g = 'ev' + Math.floor(R() * 1e8);
    P.forEach((p, i) => {
      const u = this.foe(id, g + ':' + i, p, this.units, me.y, 'zly', P.length);
      u.angry = true;
    });
    this.look2();
    this.fight(sam);
  }
  /** Volná místa kolem věci na ulici. */ around1(x: number, z: number): P2[] {
    const o: P2[] = [];
    for (let a = -3; a <= 2; a++)
      for (let b = -3; b <= 2; b++) {
        const X = Math.floor(x) + a,
          Z = Math.floor(z) + b;
        if (this.lvl.free(X, Z)) o.push([X, Z]);
      }
    return o;
  }
  // ——— nástěnka ———
  jobs2(): Job[] {
    const c = this.c;
    if (c.bday !== dayN() || !c.board) {
      const L = (c.board || []).filter(j => j.on),
        dg = 1 + (c.danger - 1) * 0.25 + Math.min(1, dayN() * 0.03);
      while (L.length < 3) {
        const k = R.w<Job['k']>({ sezen: 42, zabij: 34, byt: 24 }),
          r: St[] = [],
          q = R.pick(JOBR);
        add(r, mk(q[0], Math.max(1, Math.round(q[1] * dg))));
        if (R.ch(0.4))
          add(
            r,
            mk(
              R.pick(['usanka', 'vatnik', 'valenky', 'bagancata', 'batoh', 'nuz', 'sekera', 'pistole', 'gp5', 'helma', 'vesta']),
              1,
              60,
              R.ch(0.35) ? 2 : 1
            )
          );
        const id = 'j' + Math.floor(R() * 1e9);
        if (k === 'sezen') {
          const [i, n] = R.pick(JOBI.filter(x => !L.some(j => j.i === x[0])));
          L.push({ id, k, i, n: Math.round(n * dg), h: 0, r });
        } else if (k === 'zabij') {
          const f = R.pick(JOBF.filter(x => x[2] <= c.danger && !L.some(j => j.i === x[0])));
          if (f) L.push({ id, k, i: f[0], n: Math.round(f[1] * dg), h: 0, r });
        } else {
          const t = this.spotFlat();
          if (t) L.push({ id, k, i: '', n: 1, h: 0, r, key: t });
        }
      }
      c.board = L;
      c.bday = dayN();
    }
    return c.board;
  }
  jobHave(j: Job) {
    return j.k === 'sezen' ? this.count(j.i) : j.h;
  }
  jobName(j: Job) {
    if (j.k === 'sezen') return 'Sežeň: ' + it(j.i).cs;
    if (j.k === 'zabij') return 'Zažeň: ' + FOES[j.i].cs;
    const [b, s, f] = j.key!.split('/').map(Number);
    return (j.i === 'dopis' ? 'Dopis: d' : 'D') + `ům ${this.city.blds[b].no}, vchod ${s + 1}, ${f + 1}. patro`;
  }
  jobTake(j: Job) {
    j.on = true;
    if (j.key) this.c.tips.push({ key: j.key, ic: 'quest' });
    audio.sfx('paper');
    this.save();
    this.ui.hud();
  }
  jobDone(j: Job): St[] {
    if (this.jobHave(j) < j.n) return [];
    if (j.k === 'sezen') spend([S.store, S.inv], j.i, j.n);
    this.c.board = this.c.board!.filter(x => x !== j);
    this.c.tips = this.c.tips.filter(t => !j.key || t.key !== j.key);
    j.r.forEach(s => add(S.inv, s));
    stat('ukoly');
    this.xp(35 + this.c.danger * 10);
    audio.sfx('loot_rare');
    this.save();
    this.ui.hud();
    return j.r;
  }
  killed(id: string) {
    vUkolech.zabit(this, id, id);
    // frakce si všímají, koho máš na svědomí
    if (FOES[id]?.fr) povest('f:' + FOES[id].fr, -3);
    else if (id === 'lupic' || DRUH[id] === 'lupic') (povest('f:vor', -0.5), povest('f:armada', 0.4));
    for (const j of this.c.board || [])
      if (j.on && j.k === 'zabij' && j.i === id) {
        j.h++;
        if (j.h === j.n) this.ui.toast('Hotovo. Zpět k nástěnce', 'check', 2);
      }
  }
  searched(k: string) {
    vUkolech.byt(this, k);
    // stín: čtyři vybrané byty bez boje prozradí schovku celého vchodu
    const h = this.floor && !this.c.met['v:' + k] ? this.house(this.floor.b.id, this.floor.sec) : null;
    if (h) {
      this.c.met['v:' + k] = 1;
      h.vybr = (h.vybr || 0) + 1;
      if (cesta('stin') && h.vybr >= 4 && !h.boj && !h.schov) {
        h.schov = 1;
        setTimeout(() => {
          if (!this.floor || this.mode === 'boj' || this.mode === 'konec') return;
          audio.sfx('locked');
          this.ui.close();
          vezmi(this, koristZ(this, 'trezor', 2), 'Schovka ve zdi');
        }, 1400);
      }
    }
    this.c.tips = this.c.tips.filter(t => t.key !== k || t.ic === 'quest');
    for (const j of this.c.board || [])
      if (j.on && j.k === 'byt' && j.key === k && !j.h) {
        j.h = 1;
        this.ui.toast('Našel jsi, co chtěli. Zpět k nástěnce', 'check', 2);
      }
  }
  private spotFlat(): string {
    const B = this.city.blds.filter(obytny);
    if (!B.length) return '';
    const b = R.pick(B),
      s = R.int(0, b.tpl.length - 1),
      top = b.top?.[s] ?? b.floors,
      f = R.int(0, Math.min(5, top - 2)),
      k = fk(b.id, s, Math.max(0, f), R.int(1, 2));
    return top < 2 || this.c.own.includes(k) ? '' : k;
  }
  // ——— cíle: krátké, postupně se odemykají, pak nekonečná řada oken ———
  goals(): Goal[] {
    const c = this.c,
      w = this.windows(),
      G: Goal[] = [
        { id: 'krabice', cs: 'Prohledej svůj byt', ic: 'search', n: 2, have: () => S.stats.prohledano || 0, xp: 15, h: 'klepni na lupu' },
        {
          id: 'rypadlo',
          cs: 'Oprav rypadlo na dvoře',
          ic: 'oprava',
          n: 1,
          have: () =>
            (maDomov(c) && !this.yard?.y.m.length) || (this.yard?.y.made.srot || 0) > 0 || this.yard?.y.m.some(m => m.k === 'rypadlo' && m.hp > 0)
              ? 1
              : 0,
          xp: 30,
          h: 'stojí venku u hromady šrotu'
        },
        {
          id: 'pas',
          cs: 'Doplň chybějící pás',
          ic: 'pas',
          n: 1,
          have: () => ((maDomov(c) && !this.yard?.y.m.length) || this.del('srot') > 0 ? 1 : 0),
          xp: 35,
          h: 'dole Stavět, pak táhni myší'
        },
        { id: 'sud', cs: 'Promluv si u sudu', ic: 'talk', n: 1, have: () => S.stats.mluvil || 0, xp: 15, h: 'po schodech dolů a ven' },
        { id: 'vchod', cs: 'Prohledej cizí byt', ic: 'door', n: 1, have: () => S.stats.byty || 0, xp: 25, h: 'vejdi do vedlejšího vchodu' },
        { id: 'kamna', cs: 'Postav kamna', ic: 'fire', n: 1, have: () => (c.stations.kamna ? 1 : 0), xp: 40, h: 'doma, tlačítko Domov' },
        { id: 'okno', cs: 'Rozsviť druhé okno', ic: 'window', n: 2, have: () => w, xp: 60, h: 'zabydli volný byt u sebe na patře' },
        { id: 'srot', cs: 'Dopravuj šrot do skladu', ic: 'pas', n: 30, have: () => this.del('srot'), xp: 40 },
        {
          id: 'pec',
          cs: 'Postav pec',
          ic: 'pec',
          n: 1,
          have: () => (this.yard?.tally('pec') || this.mades('ocel') ? 1 : 0),
          xp: 50,
          h: 'chce cihly, pak uhlí a šrot'
        },
        { id: 'ocel', cs: 'Vyrob ocel', ic: 'pec', n: 10, have: () => this.mades('ocel'), xp: 70, h: 'uhlí a šrot na pásu do pece' },
        {
          id: 'proud',
          cs: 'Zapoj stroj na proud',
          ic: 'bolt',
          n: 1,
          have: () =>
            this.yard?.y.m.some(m => (this.yard.def(m.k).kw || 0) > 0 && (this.yard.rt.get(m)?.net ?? -1) >= 0 && this.yard.kw > 0) ? 1 : 0,
          xp: 80,
          h: 'kotel, sloup a uhlí'
        },
        {
          id: 'kulomet',
          cs: 'Postav a nabij kulomet',
          ic: 'kulomet',
          n: 1,
          have: () => (this.yard?.y.m.some(m => m.k === 'kulomet' && (m.am || 0) > 0) ? 1 : 0),
          xp: 90,
          h: 'v noci přijdou'
        },
        { id: 'najezd', cs: 'Přežij noční nájezd', ic: 'sirena', n: 1, have: () => S.stats.najezdy || 0, xp: 120 },
        {
          id: 'kreslirna',
          cs: 'Postav kreslírnu',
          ic: 'vyzkum',
          n: 1,
          have: () => (this.yard?.tally('kreslirna') || this.mades('v_cerv') ? 1 : 0),
          xp: 60,
          h: 'Stavět, záložka Věda'
        },
        {
          id: 'cervene',
          cs: 'Nakresli červené výkresy',
          ic: 'vyzkum',
          n: 10,
          have: () => this.mades('v_cerv') + (S.stats.kresleni || 0),
          xp: 70,
          h: 'součástky a drát pásem do kreslírny'
        },
        {
          id: 'ustav',
          cs: 'Postav výzkumný ústav',
          ic: 'mikroskop',
          n: 1,
          have: () => (this.yard?.tally('ustav') || S.stats.vyzkumu ? 1 : 0),
          xp: 80,
          h: 'výkresy do něj veď pásem'
        },
        { id: 'vyzkum', cs: 'Vyzkoumej něco nového', ic: 'vyzkum', n: 1, have: () => S.stats.vyzkumu || 0, xp: 90, h: 'Stavět, tlačítko Výzkum' },
        { id: 'zarovky', cs: 'Vyráběj žárovky', ic: 'bulb', n: 10, have: () => this.mades('zarovka'), xp: 150, h: 'na nich stojí další okna' },
        { id: 'clovek', cs: 'Najdi si parťáka', ic: 'people', n: 1, have: () => c.crew.length, xp: 60, h: 'zkus lidi u sudů a v bytech' },
        { id: 'domovnik', cs: 'Poraz domovníka nahoře', ic: 'skull', n: 1, have: () => Object.values(c.houses).filter(h => h.mine).length, xp: 120 },
        { id: 'dilna', cs: 'Postav ponk', ic: 'hammer', n: 1, have: () => (c.stations.ponk ? 1 : 0), xp: 60 },
        { id: 'domy', cs: 'Ovládni tři vchody', ic: 'flag', n: 3, have: () => Object.values(c.houses).filter(h => h.mine).length, xp: 250 },
        {
          id: 'stupen',
          cs: 'Vylepši tři stroje',
          ic: 'stupen',
          n: 3,
          have: () => S.stats.vylepseno || 0,
          xp: 180,
          h: 'výzkum Mazání, pak klik na stroj'
        },
        {
          id: 'hala',
          cs: 'Rozjeď halu ve vchodě',
          ic: 'hala',
          n: 1,
          have: () => S.stats.hal || 0,
          xp: 260,
          h: 'výzkum Haly, pak dveře vlastního vchodu'
        },
        {
          id: 'hotove',
          cs: 'Smontuj první rádio',
          ic: 'radio',
          n: 1,
          have: () => this.mades('radio') + this.mades('televizor') + this.mades('motor'),
          xp: 300,
          h: 'montážní hala'
        },
        {
          id: 'zelene',
          cs: 'Kresli zelené výkresy',
          ic: 'vyzkum',
          n: 25,
          have: () => this.mades('v_zel'),
          xp: 200,
          h: 'žárovka a trubka do kreslírny'
        },
        { id: 'radio', cs: 'Postav vysílačku', ic: 'radio', n: 1, have: () => (c.stations.vysilacka ? 1 : 0), xp: 150 },
        { id: 'mesto', cs: 'Založ domov v jiném městě', ic: 'map', n: 2, have: () => Object.values(S.cities).filter(maDomov).length, xp: 400 }
      ],
      st = (k: string) => () => S.stats[k] || 0,
      // velká hra: od první trafostanice po celý Svaz
      V: [string, Goal][] = [
        ['domy', { id: 'trafo', cs: 'Oprav trafostanici', ic: 'bolt', n: 1, have: st('trafa'), xp: 140, h: 'najdeš ji na plánu města' }],
        ['trafo', { id: 'svetlo', cs: 'Rozsviť celé město', ic: 'bulb', n: 1, have: kolikSviti, xp: 400, h: 'co chybí, ukáže tlačítko Moc' }],
        ['svetlo', { id: 'problem', cs: 'Vyřeš problém města', ic: 'threat', n: 1, have: st('problemu'), xp: 160, h: 'tlačítko Moc' }],
        ['problem', { id: 'frakce', cs: 'Získej si frakci', ic: 'hand', n: 1, have: prizenMax, xp: 160, h: 'Moc, záložka Frakce' }],
        ['hala', { id: 'osada', cs: 'Založ osadu', ic: 'stan', n: 1, have: st('osad'), xp: 240, h: 'malé místo, ve kterém už nikdo není' }],
        ['mesto', { id: 'mesta3', cs: 'Rozsviť tři města', ic: 'bulb', n: 3, have: kolikSviti, xp: 700 }],
        ['mesta3', { id: 'pan', cs: 'Zbav kraj jeho pána', ic: 'crown', n: 1, have: st('pani'), xp: 600, h: 'sedí v hlavním městě kraje' }],
        ['pan', { id: 'kraj', cs: 'Rozsviť celý kraj', ic: 'map', n: 1, have: st('celychKraju'), xp: 1400, h: 'hlavní město a tři další' }],
        ['kraj', { id: 'stavba5', cs: 'Dokonči velkou stavbu', ic: 'jerab', n: 1, have: st('stavby'), xp: 1200, h: 'Moc, záložka Stavby' }],
        ['stavba5', { id: 'kraje5', cs: 'Rozsviť pět krajů', ic: 'map', n: 5, have: st('celychKraju'), xp: 5000 }],
        ['kraje5', { id: 'petiletka', cs: 'Splň pětiletku', ic: 'petiletka', n: 1, have: st('petiletek'), xp: 4000, h: 'Moc, záložka Svaz' }],
        ['petiletka', { id: 'svaz', cs: 'Rozsviť celý Svaz', ic: 'star', n: 14, have: st('celychKraju'), xp: 20000 }],
        // továrna: každý její krok přijde na řadu po kroku ve světě, ať je vždycky z čeho vybírat
        ['radio', { id: 'norma', cs: 'Splň plán závodu', ic: 'prapor', n: 1, have: st('norem'), xp: 220, h: 'Stavět, Přehled, záložka Norma' }],
        ['mesto', { id: 'modre', cs: 'Kresli modré výkresy', ic: 'vyzkum', n: 25, have: () => this.mades('v_modr'), xp: 320, h: 'chce rafinerii' }],
        ['mesta3', { id: 'voziky', cs: 'Pusť na dvůr vozíky', ic: 'vozik', n: 1, have: st('voziku'), xp: 380, h: 'výzkum Vozíky' }],
        ['pan', { id: 'moduly', cs: 'Osaď stroj modulem', ic: 'modul', n: 1, have: st('modulu'), xp: 400, h: 'výzkum Moduly, pak klik na stroj' }],
        [
          'kraj',
          { id: 'zlate', cs: 'Kresli zlaté výkresy', ic: 'vyzkum', n: 50, have: () => this.mades('v_zlat'), xp: 700, h: 'motor, spoje a kabely' }
        ],
        [
          'kraje5',
          { id: 'raketa', cs: 'Pošli nahoru družici', ic: 'raketa', n: 1, have: st('starty'), xp: 4000, h: 'kosmodrom a deset dílů rakety' }
        ],
        ['petiletka', { id: 'druzice5', cs: 'Pět startů', ic: 'druzice', n: 5, have: st('starty'), xp: 6000 }],
        [
          'svaz',
          {
            id: 'bezkonce',
            cs: 'Posuň výzkum bez konce',
            ic: 'star',
            n: 10,
            have: () => Object.values(S.vyzN || {}).reduce((a, b) => a + b, 0),
            xp: 8000,
            h: 'poslední řádek výzkumu'
          }
        ]
      ];
    for (const [za, n] of [
      ['clovek', 5],
      ['domy', 10],
      ['problem', 20],
      ['radio', 35],
      ['mesta3', 60],
      ['kraj', 100],
      ['kraje5', 200],
      ['svaz', 500]
    ] as [string, number][])
      V.push([
        za,
        {
          id: 'o' + n,
          cs: `Rozsviť ${n} oken`,
          ic: 'window',
          n,
          have: () => Object.values(S.cities).reduce((a, x) => a + x.own.length, 0),
          xp: n * 14
        }
      ]);
    for (const [za, g] of V) G.splice(G.findIndex(x => x.id === za) + 1, 0, g);
    return G.filter(g => !S.goals[g.id]);
  }
  /** Kolik čeho vyrobily stroje a kolik toho přijelo do skladu. */
  mades(i: string) {
    return this.yard?.y.made[i] || 0;
  }
  del(i: string) {
    return this.yard?.y.made['>' + i] || 0;
  }
  checkGoals() {
    kontrolaPrizne(this);
    const P = zkusPlan(this);
    if (P) {
      this.splnenPlan = P;
      setTimeout(() => this.ohlasPlan(), 1600);
    }
    for (const g of this.goals().slice(0, 3))
      if (g.have() >= g.n) {
        S.goals[g.id] = 1;
        audio.sfx('level_up', { vol: 0.6 });
        this.ui.toast('Splněno: ' + g.cs, 'check', 2);
        this.xp(g.xp);
        this.ui.goal();
      }
  }
  private splnenPlan: ReturnType<typeof zkusPlan> = null;
  /** Splněná pětiletka se ohlásí, až na ni bude klid. */
  private ohlasPlan() {
    const P = this.splnenPlan;
    if (!P) return;
    if (this.mode !== 'volno' || this.lock || this.ui.cur) return void setTimeout(() => this.ohlasPlan(), 2500);
    this.splnenPlan = null;
    audio.sfx('horn');
    audio.sfx('level_up');
    this.ui.banner(
      'Pětiletka splněna' + (P.predem ? ' na 140 %' : ''),
      P.P.dar[2][0].toUpperCase() + P.P.dar[2].slice(1) + (P.predem ? '. A bod dovedností navíc' : '')
    );
    this.ui.hud();
  }
  // ——— stavba ———
  beds() {
    const p = this.c.stations.palanda || 0;
    return 1 + (this.windows() - 1) * 2 + p * 2 - this.c.crew.length;
  }
  power() {
    return 1 + [0, 0.25, 0.5, 1][this.c.stations.generator || 0];
  }
  defense() {
    return Math.round(
      (8 +
        [0, 15, 30, 60][this.c.stations.zbrojnice || 0] +
        this.c.crew.reduce((a, q) => a + (q.job === 'hlida' ? 11 * platny(q) : 2), 0) +
        mod('def') +
        S.lvl * 1.5) *
        this.power()
    );
  }
  async build(id: string) {
    const st = STATIONS.find(s => s.id === id)!,
      l = this.c.stations[id] || 0,
      c = st.cost[l];
    if (!c || !this.can(c) || !this.isHome()) return false;
    this.pay(c);
    this.lock = true;
    this.me.play('search');
    audio.sfx('build');
    await this.ui.busy(1500, st.cs);
    this.lock = false;
    this.me.play('idle');
    this.pass(60 + l * 60);
    this.c.stations[id] = l + 1;
    stat('postaveno');
    if (!l) this.placeStation(st.prop);
    this.xp(25 + l * 25);
    this.checkGoals();
    this.save();
    this.ui.hud();
    return true;
  }
  /** Najde stanici místo v některém z vlastních bytů na patře. */
  private placeStation(prop: string) {
    const F = this.floor!,
      rs = F.rooms
        .filter(r => this.c.own.includes(fk(F.b.id, F.sec, F.f, r.flat)) && r.type !== 'koupelna' && r.type !== 'schody')
        .sort((a, b) => b.cells.length - a.cells.length);
    for (const r of rs) {
      const p = F.place(r, prop as any, { walls: 'NW', on: true }) || F.place(r, prop as any, { on: true });
      if (p) {
        const k = fk(F.b.id, F.sec, F.f, r.flat);
        (this.c.puts[k] ||= F.puts.filter(q => F.rooms[q.room].flat === r.flat && q !== p).map(q => ({ ...q }))).push({ ...p });
        this.rebuild();
        return;
      }
    }
  }
  upCost(s: St): [string, number][] {
    const q = (s.q || 0) + 1;
    return [
      ['soucastky', q * 2],
      ['izolepa', Math.ceil(q / 2)],
      ...(it(s).cat === 'odev' ? [['latka', q * 2] as [string, number]] : [['hrebiky', q] as [string, number]])
    ];
  }
  upgrade(s: St) {
    const L = this.c.stations.ponk || 0,
      q = s.q || 0;
    if (q >= Math.min(4, L * 2 - 2) || !this.can(this.upCost(s))) return false;
    this.pay(this.upCost(s));
    this.pass(60);
    const n = mk(s.i, 1, 0, q + 1);
    s.q = q + 1;
    const have = new Set((s.m || []).map(e => e[0])),
      nw = (n.m || []).find(e => !have.has(e[0])) || n.m?.[0];
    s.m = (s.m || []).map(e => [e[0], Math.round(e[1] * 1.25)] as any);
    if (nw && !have.has(nw[0])) s.m.push(nw);
    audio.sfx('build');
    audio.sfx('loot_rare');
    this.dress();
    this.xp(20);
    return true;
  }
  /** Cena za zprovoznění dalšího bytu. Roste pomalu, aby pořád bylo co hledat. */
  flatCost(): [string, number][] {
    const w = this.windows();
    return [
      ['zarovka', 1 + Math.floor(w / 7)],
      ['prkna', 1 + Math.round(w ** 0.8)],
      ['drat', 1 + Math.floor(w ** 0.75 / 2)],
      ['hrebiky', Math.ceil(w ** 0.8 / 2)]
    ].filter(q => q[1]) as [string, number][];
  }
  /** Byty, které jdou osídlit: na patře základny, nebo v ovládnutém vchodě. */
  canSettle(b: number, sec: number, f: number, n: number) {
    const k = fk(b, sec, f, n),
      c = this.c,
      F = this.floor;
    if (c.own.includes(k) || !F) return '';
    const base = b === c.base.b && sec === c.base.sec && Math.abs(f - c.base.floor) <= 1,
      B = this.city.blds[b];
    if (f < 0 || !(obytny(B) || jeDum(B)) || !F.flat(n)) return 'Tady se bydlet nedá';
    // první bydlení v novém městě: kterýkoliv prázdný byt
    if (maDomov(c) && !base && !c.houses[hk(b, sec)]?.mine) return 'Nejdřív domovník';
    if (F.flat(n)?.brick) return 'Zazděno';
    if (this.units.some(u => u.npc && !u.npc.hired && F.room(u.x, u.z)?.flat === n)) return 'Někdo tu bydlí';
    if (this.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && F.room(u.x, u.z)?.flat === n)) return 'Někdo tu je';
    return 'ok';
  }
  async settle(n: number) {
    const F = this.floor!,
      k = fk(F.b.id, F.sec, F.f, n),
      c = this.flatCost();
    if (this.canSettle(F.b.id, F.sec, F.f, n) !== 'ok' || !this.can(c)) return false;
    this.pay(c);
    this.lock = true;
    this.me.play('search');
    audio.sfx('build');
    await this.ui.busy(2000, 'Svítím');
    this.lock = false;
    this.me.play('idle');
    this.pass(90);
    const novy = !maDomov(this.c);
    if (novy) this.c.base = { b: F.b.id, sec: F.sec, floor: F.f, flat: n };
    this.c.own.push(k);
    stat('rozsviceno');
    this.c.puts[k] = F.puts.filter(p => F.rooms[p.room].flat === n).map(p => ({ ...p, on: true }));
    const r = F.rooms.filter(q => q.flat === n && q.type !== 'koupelna').sort((a, b) => b.cells.length - a.cells.length)[0],
      l = r && F.place(r, 'lampa', { on: true });
    if (l) this.c.puts[k].push({ ...l });
    this.c.dead[k] = 1;
    // v novém domově nesmí chybět kde spát
    if (novy && r && !this.c.puts[k].some(p => ['postel', 'palanda', 'pohovka', 'luzko', 'lehatko_jurta', 'kajuta_postel'].includes(p.k))) {
      const q = F.place(r, 'postel');
      if (q) this.c.puts[k].push({ ...q });
    }
    this.rebuild();
    if (novy) {
      this.yard.setZone();
      this.yv.relight = true;
      stat('domovu');
    }
    audio.sfx('light_on');
    if (novy) this.ui.banner('Nový domov', misto(this.c.id)?.cs || '');
    else this.ui.banner('Další okno svítí', this.windows() + '. okno');
    this.xp(40);
    this.lit();
    this.music();
    this.checkGoals();
    this.save();
    return true;
  }
  capture(b: number, sec: number) {
    const h = this.house(b, sec);
    if (h.mine) return;
    h.mine = true;
    h.klid = 100;
    h.rules = [];
    stat('domy');
    audio.sfx('light_on');
    this.lit();
    this.xp(80);
    this.yard.setZone();
    const B = this.city.blds[b];
    this.ui.captured(hk(b, sec));
    if (coDa(B.kind)) this.ui.toast(`${jmenoDomu(B)}: ${coDa(B.kind)}`, ikonaDomu(B), 1);
    this.checkGoals();
    this.save();
  }
  myRule(k: string, id: string) {
    // okno mohlo počkat přes prohru a hráč už stojí v jiném městě
    if (this.c.houses[k]) this.c.houses[k].my = id;
    this.save();
    this.ui.hud();
  }
  // ——— den a noc ———
  async sleep(h = 8) {
    if (this.mode !== 'volno' || this.rd) return;
    const doma = this.isHome(),
      safe = doma || (this.vKostele() && prizen('verici') >= 2),
      at = this.yard?.live() ? this.raidAt() : 0,
      wake = doma && at > S.t && at < S.t + h * 60 ? at : 0,
      end = S.t + h * 60;
    if (wake) h = Math.max(0.1, (wake - S.t) / 60);
    this.sleeping = !wake;
    this.lock = true;
    audio.sfx('sleep');
    await this.dim(1, 500);
    const n1 = !S.stats.spal;
    if (safe) {
      stat('spal');
      if (n1 || R.ch(0.3)) {
        await wait(350);
        const v = vyber(this, 'noc');
        if (v) await this.ui.situace(v, 'noc');
        this.lock = true;
      }
    }
    const pytel = !safe && (has(S.inv, 'spacak') > 0 || S.a.vyd >= 8);
    const wood =
      doma &&
      !!this.c.stations.kamna &&
      ((dayN() % 2 === 0 && this.c.crew.some(q => maRys(q, 'otuzily'))) || spend([S.store, S.inv], 'drevo', 1) || spend([S.store, S.inv], 'uhli', 2));
    this.pass(h * 60, { rest: true, fire: wood || (safe && !doma), pytel });
    if (doma && this.c.stations.kamna && !wood) this.ui.toast('Není čím topit', 'fire', -1);
    this.sleeping = false;
    S.nrg = clamp(S.nrg + h * (safe ? 13 : pytel ? 11 : 9) * (stranka('spi') ? 2 : 1), 0, 100);
    if (safe) S.hp = clamp(S.hp + maxHp() * (0.16 + (this.c.stations.lekar || 0) * 0.2), 0, maxHp());
    this.lock = false;
    void this.dim(0, 700);
    if (!safe && R.ch(stranka('chrape') ? 0.7 : 0.3) && this.units.some(u => u.side === 'zly' && u.st !== 'mrtvy')) {
      this.fight(false);
    }
    this.look2();
    this.moodNow(0.2);
    this.save();
    this.ui.hud();
    if (wake) {
      this.nap = Math.max(0, (end - S.t) / 60);
      this.watch();
    }
  }
  /** Kolik spánku zbylo, když ho přerušila siréna. */ nap = 0;
  live() {
    // vyběhl ven: na dospání už nedojde
    this.nap = 0;
    return super.live();
  }
  auto(n?: number) {
    const r = super.auto(n);
    if (this.nap > 0.5 && this.isHome()) {
      const h = this.nap;
      this.nap = 0;
      setTimeout(() => this.sleep(h), 900);
    }
    this.nap = 0;
    return r;
  }
  async warmUp() {
    this.lock = true;
    this.me.play('sit');
    audio.sfx('breath');
    await this.ui.busy(1300, 'Ohřívám se');
    this.lock = false;
    this.me.play('idle');
    this.pass(20, { fire: true, rest: true });
  }
  jobs(): string[] {
    return Object.keys(JOBS);
  }
  newDay() {
    S.tv = tvrdne();
    if (S.stats.morfium > 0 && R.ch(0.34)) S.stats.morfium--;
    if (jineObdobi(this.city) && this.floor) this.prekresli();
    const c = this.c,
      N: string[] = [],
      P = this.power(),
      out = new Map<string, number>(),
      get = (i: string, n = 1) => {
        add(S.store, mk(i, n, 10));
        out.set(i, (out.get(i) || 0) + n);
      };
    const g = c.stations.truhlik || 0;
    if (g) get('brambory', Math.round([0, 1, 2, 4][g] * P));
    vynosDomu(this, c, get, N, dayN());
    denSvazu(this, N);
    denTras(this, N);
    denPraci(this, N);
    denDluhu(this, N);
    denDoma(this, N, get);
    rano(this, N, get);
    vUkolech.den(this);
    denPoruch(this, N);
    denDvoru(this, N);
    denNormy(this, N);
    denVyprav(this, N);
    denUmeni(this, N, get);
    denMoci(this, N);
    denTvare(this, N);
    if (this.morning.length) {
      N.push(...this.morning);
      this.morning = [];
    }
    if ((c.stations.vysilacka || 0) >= 2 && this.beds() > 0 && R.ch(0.3)) {
      const q = this.recruit(null);
      if (q) N.push(q.name + (q.f ? ' slyšela vysílání a přišla.' : ' slyšel vysílání a přišel.'));
    }
    if (out.size)
      N.unshift(
        [...out]
          .map(([i, n]) => `+${n} ${it(i).cs}`)
          .slice(0, 5)
          .join(', ')
      );
    c.day = dayN();
    this.spawnStreet();
    if (N.length) {
      c.news = N;
      this.ui.news(N, 'Den ' + dayN());
    }
    this.rano();
    const x = this.poStavbe;
    if (x) {
      this.poStavbe = null;
      setTimeout(() => {
        audio.sfx('horn');
        this.ui.banner(ST5[x.id].cs + ' stojí', ST5[x.id].t);
      }, 2600);
    }
  }
  /** Ráno: někdo přijde poděkovat, nebo doma něco řeší. */
  private rano() {
    const d = diky();
    if (d && this.isHome()) {
      const n = makeNpc('dik' + Math.floor(S.t), d.c.id.length * 7 + dayN());
      n.c = d.c;
      Object.assign(n, {
        name: d.c.name,
        f: d.c.f,
        por: d.c.por,
        known: true,
        goods: [],
        line: veta('Klepu. Doufám, že nebudím{|}. Je to hotové, slyšel{|a} jsem.', d.c.f)
      });
      const p = this.floor ? this.volnePole(3) : null;
      if (p) {
        this.npc(n, p, this.units, this.me.y);
        this.look2();
        this.ui.toast(d.c.name.split(' ')[0] + ' klepe na dveře', 'door', 1);
        return;
      }
    }
    if (this.isHome() && this.c.crew.length + S.parta.length)
      this.prihoda(R.ch(0.6) ? 'parta' : R.ch(0.5) ? 'mesto' : 'dvur', dayN() > 2 ? 0.5 : 0, 1200);
    else if (dayN() > 3) this.prihoda('mesto', 0.22, 1200);
  }
  /** Parťáci se převlékli, někdo přibyl nebo zůstal doma. */
  oblecParty() {
    for (const u of [...this.druzi]) if (!S.parta.includes(u.crew!)) this.pustDruha(u);
    for (const u of this.druzi) u.a.setLook(podobaParty(u.crew!));
    druzinaSem(this);
    this.look2();
  }
  /** Volné místo pár kroků od hráče. */
  volnePole(r0 = 2): P2 | null {
    for (let r = r0; r < 7; r++)
      for (let a = -r; a <= r; a++)
        for (let b = -r; b <= r; b++) {
          const x = this.me.x + a,
            z = this.me.z + b;
          if (Math.max(Math.abs(a), Math.abs(b)) === r && this.lvl.free(x, z) && !this.occu(x, z) && this.lvl.los([this.me.x, this.me.z], [x, z]))
            return [x, z];
        }
    return null;
  }
  /** Venku se občas něco přihodí; nejvýš jednou za pár minut hraní. */
  venku(min: number): void {
    if (this.floor || this.mode !== 'volno' || this.lock || this.rd || min > 30 || performance.now() - this.evT < 170000 || S.t < 480) return;
    if (this.units.some(u => u.side === 'zly' && u.vis && u.st !== 'mrtvy')) return;
    msta(this);
    this.prihoda('ulice', 0.0045 * min, 300);
  }
  /** Nový člověk do party, zatím bez místa u stolu. */
  novyCrew(c: Clovek | null): Crew {
    const k = c || novyClovek(S.city + '/c' + Math.floor(R() * 1e9), R, this.c.kraj);
    uloz(k);
    k.mesto = '';
    return zKoho(k);
  }
  recruit(n: Npc | null): Crew | null {
    if (this.beds() <= 0) return null;
    const q = this.novyCrew(n?.c || null);
    this.c.crew.push(q);
    stat('parta');
    return q;
  }
  /** Naučí hráče plán. Bez id vybere nějaký, který ještě neumí. */
  naucPlan(id?: string): string {
    const L = R.shuf(PLANY.filter(p => !S.plany.includes(p) && (!id || p === id)));
    if (!L.length) {
      this.xp(25);
      return '';
    }
    // nejdřív to jednodušší
    const p = L.slice(0, 3).sort((a, b) => ITEMS[a].val - ITEMS[b].val)[0];
    S.plany.push(p);
    zapis('plan', 'Nový plán: ' + ITEMS[p].cs);
    audio.sfx('paper');
    return ITEMS[p].cs;
  }
  /** Čísla města: lidé, jídlo, teplo, proud, strach. */
  cislo(k: Cislo, n: number) {
    const x = (this.c.cis ||= { lide: 40, jidlo: 45, teplo: 45, proud: 20, strach: 45 });
    x[k] = clamp(x[k] + n, 0, 100);
  }
  zasobaMesta(zbozi: string, krat: number) {
    zasobaMesta(zbozi, krat);
  }
  /** Co se povídá. Lhář si vymýšlí. */
  drb(lhar: boolean): string {
    const at = this.raidAt(),
      o: string[] = [];
    if (at) o.push(lhar ? 'Dneska v noci? Klid jak v hrobě.' : 'Dneska v noci spi oblečen' + (S.zena ? 'á' : 'ý') + '.');
    const gang = Object.entries(this.c.houses).filter(h => !h[1].mine && h[1].rules.length > 1)[0];
    if (gang) o.push(`Do domu ${this.city.blds[+gang[0].split('/')[0]].no} nechoď. Mají přísná pravidla.`);
    o.push(
      ...(lhar
        ? ['V kotelně je prý zlato. Přísahám.', 'Zítra otevřou obchod. Od sedmi.', 'Moskva volala. Prý už jedou.']
        : [
            temp() < -20 ? 'Bude hůř. Kolena mi to říkají.' : 'Obleva? Kolena říkají, že jo.',
            'Psi chodí za světlem. A lidi za psy.',
            'Kdo má cigarety, má všechno.',
            this.windows() > 6 ? 'Mluví se o tvých oknech. Hezky i ošklivě.' : 'V noci je tu tma jak v pytli. Někdo by měl rozsvítit.'
          ])
    );
    return R.pick(o.slice(0, 4));
  }
  /** Kdo tu ještě je a jaký je. */
  kdoTuJe(lhar: boolean): string {
    const L = Object.values(S.lide).filter(c => c.mesto === S.city && c.zn.length < c.rysy.length && !this.c.crew.some(q => q.id === c.id)),
      v = this.units.filter(u => u.npc?.c && !u.npc.hired).map(u => u.npc!.c!),
      c = R.pick(L.concat(v));
    if (!c) return 'Nikdo, za koho bych dal ruku do ohně.';
    const x = lhar ? R.pick(RYS_ID) : R.pick(c.rysy);
    if (!lhar && !c.zn.includes(x)) c.zn.push(x);
    uloz(c);
    return `${c.name}? ${rysJm(x, c.f)[0].toUpperCase() + rysJm(x, c.f).slice(1)}. To ví každý.`;
  }
  // ——— lidé ———
  talk(u: Unit) {
    if (u.st === 'mrtvy' || !u.npc) return;
    this.act([[u.x, u.z]], true, () => {
      u.face(this.me.x, this.me.z);
      this.me.face(u.x, u.z);
      u.play('talk');
      audio.sfx('click');
      stat('mluvil');
      this.mode = 'okno';
      this.ui.talk(u);
      setTimeout(() => u.st !== 'mrtvy' && u.play('idle'), 1500);
      this.checkGoals();
    });
  }
  /** Tip na místo: označí byt nebo schránku, lhář pošle do pasti. */
  tip(n: { c?: Clovek; trait?: string }): string {
    const c = this.c,
      B = this.city.blds.filter(obytny);
    // v malém místě nemusí být jediný panelák
    if (!B.length) return '';
    const b = R.pick(B),
      s = R.int(0, b.tpl.length - 1),
      f = R.int(0, Math.min(4, (b.top?.[s] ?? b.floors) - 1));
    if (f < 0) return '';
    const bad = n.c ? n.c.rysy.includes('lhar') : n.trait === 'lhar';
    c.tips.push({ key: fk(b.id, s, f, R.int(1, 2)), ic: bad ? 'skull' : 'crate', bad });
    if (c.tips.length > 6) c.tips.shift();
    const en = this.city.entries.find(e => e.b === b.id && e.sec === s);
    return `Dům ${en?.no ?? b.no}, vchod ${s + 1}, ${f + 1}. patro.`;
  }
  /** Dvůr pracoval, zatímco u něj hráč nebyl. Vrátí větu, co přibylo. */
  catchUp(sec: number): string {
    if (!this.yard?.live()) return '';
    const m0 = { ...this.yard.y.made };
    // počasí a roční doba, jaké doopravdy byly, ne zima z výchozího nastavení
    this.okoliDvora();
    if (!(S.t < (this.c.stoji || 0))) this.yard.run(Math.min(900, sec), this.yspeed());
    const L = Object.entries(this.yard.y.made)
      .filter(([k, v]) => k[0] === '>' && v > (m0[k] || 0))
      .map(([k, v]) => [k.slice(1), v - (m0[k] || 0)] as [string, number])
      .sort((a, b) => b[1] - a[1]);
    return L.length
      ? 'Dvůr: ' +
          L.slice(0, 4)
            .map(([i, n]) => `+${n} ${it(i).cs}`)
            .join(', ')
      : '';
  }
  /** Co se stalo, když hra nebyla puštěná: lidé pracovali dál. */
  offline(): string[] {
    const h = Math.min(12, (Date.now() - (S.last || Date.now())) / 36e5),
      c = this.c;
    if (h < 0.4) return [];
    const o: string[] = [],
      d = this.catchUp(h * 220);
    if (d) o.push(d);
    if (!c.crew.length) return o;
    for (const q of c.crew) {
      const n = Math.floor((h / 3) * (q.job === 'hleda' ? 1 + q.lvl * 0.4 : 0.5) * this.power() + R());
      if (n > 0) {
        const i = R.pick(['prkna', 'soucastky', 'drat', 'latka', 'voda', 'chleb', 'cihly', 'zarovka']);
        add(S.store, mk(i, n));
        o.push(`${q.name}: +${n} ${it(i).cs}`);
      }
    }
    return o;
  }
}
export { SAY, MYRULES, worth, hour, save, kgOf, rng, wait };
export type { P2, City, UI };
