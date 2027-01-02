// Základna, dny, ovládnutí domů, cesta do jiného města. Rozšiřuje jádro hry.
import type { CasO } from './game';
import { PO, klidne, naraz, type Kousky } from '../core/pokouskach';
import { dilySednou, druhVeci } from '../data/dilna';
import { zapisDobro } from './oziveni';
import { kolikMist, mestSMisty, ohlas } from './vzpominky';
import { srovnejDvur } from './sousede';
import { denVztahu, sparuj } from './vztahy';
import { darPodz, podMestem, vMetru } from './podzemi';
import { dejUc, prosle } from './ucinky';
import { dorovnejPalandy, zaridDomov, zUtulna } from './zarid';
import { sedne } from '../render/actors';
import { dalsiPlan, jmenoPlanu, maHo, misto as kdeLezi, uroven, ZDOK_MIN } from './dilna';
import { uvodTicho } from './uvod';
import { mluvZac } from './zacatky';
import { dosahDveri, mistoProRypadlo } from './yard';
import { jeLuzko, usadDoma, vstan, vzbud } from './cinnost';
import { cenaStroje } from './vliv';
import { Lozisko, type Stavba } from '../data/vyroba';
import { najemniku, novyListek, zkusenost } from './nastenka';
import { denPrespolnich, kolikPadlo, parta, vyhralTu } from './prespolni';
import { dolej, jdeTopit, jenZasilka, jeTreba, kdeCs, kdeStoji, klicZasuvek, NADRZ, paliva, proud, tady, vemKus, vTomhle, zatop } from './stanice';
import { PROPS } from '../world/props';
import { svolaniObchodnici } from './ulice';
import { dluznik } from './dluznik';
import { UI } from './game';
import { hk, fk } from './klice';
import { bytDomovnika, hrozil } from './domovnik';
import { Dvur } from './dvur';
import { Fight } from './combat';
import { DRUH, NAJEMNICI_FOE } from '../data/nepratele';
import { ceka, horsi, val, jeZam, nahravka, svoje, tuzsi, prizen, storm, zKrabic, kPraci, zRuky, dost, pribude, kapsa } from '../core/state';
import { denVyprav } from './vyprava';
import { denUmeni } from './umeni';
import { denRoku } from './rok';
import {
  S,
  City,
  Crew,
  hojeniV,
  add,
  mk,
  has,
  pridejBonus,
  spend,
  take,
  mod,
  save,
  dayN,
  it,
  maxHp,
  clamp,
  stat,
  St,
  hour,
  kgOf,
  temp
} from '../core/state';
import { ITEMS } from '../data/items';
import { lezi } from '../data/odkud';
import { STATIONS, MYRULES, SAY } from '../data/rules';
import { R, rng, hash } from '../core/rng';
import { audio } from '../audio/audio';
import { wait, Unit } from './units';
import { oddech } from './oddech';
import { Npc, zClovek } from './people';
import { novyClovek, uHrace, uloz, rysJm, veta, pamatuj } from './lide';
import { novyCrew as zKoho, denDoma, platny, praceTed } from './domov';
import { denSvazu, zpravaTrhu, zasobaMesta, visi } from './obchod';
import { denDluhu } from './vymahaci';
import { denDvoruPo } from './dvory';
import { denKram } from './kram';
import { zKterych } from './koleje';
import { cilPatro } from './obsazeni';
import { SPRAVCI } from '../data/spravci';
import { denKrajove, ukolVraku } from './krajove';
import { denNormy } from './norma';
import { denTras } from './trasy';
import { denPraci } from './cestuj';
import { srovnej } from './noviny';
import { maPokracovat, vyber, povest } from './rezie';
import { vUkolech, diky, odnesStopu } from './ukoly';
import { snezEsus } from './hrnec';
import { podobaParty } from './podoba';
import { druzinaSem, kamNovy, mujClovek, zdravy } from './parta';
import { NEMA_CAS } from '../data/druh';
import type { Clovek, Cislo } from '../core/state';
import { RYS } from '../data/lide';
import type { Box, P2 } from '../world/level';
import { bytyPatra, obytny, jeDum, jmenoDomu, ikonaDomu, ucelDomu } from '../world/domy';
import { denPoruch, vylepsenych } from './tovarna';
import { cisla, denMoci, kolikSviti, prizenMax, kontrolaPrizne, zkusPlan, sefPadl } from './moc';
import { ST5 } from '../data/moc';
import type { StavS } from '../core/state';
import { vynosDomu, coDa } from './vynosy';
import { splnenoMoc, srovnejSliby } from './hlas-moc';
import { denZdi } from './divy';
import { maDomov, domov, domovMesto, jineObdobi, jeDomov } from './svet';
import { predzvest } from './obdobi';
import { bydliDoma, denLidi, denTela } from './osudy';
import { krajVeci } from './dojem';
import { cenaBytu, noveMisto, osady } from './osady';
import { cenaDalsi, denDomova, zTruhliku } from './domov';
import { obranaM, prepocti, rozsviceno } from './obyvatele';
import { jeMale, misto, hlasMista, obecM, odVlaku } from '../data/mista';
import { JOBF, FOES } from '../data/rules';
import { pouzijVec } from './pouziti';
import * as drob from './drobnosti';
import { mluvVez, smiSchody } from './moskva-vez';
import { mluvKasym } from './kasym';
import { doMetra, mluvMetro } from './moskva-metro';
import * as umim from './umim';
import { vezmi, koristZ } from './umim';
import {
  adresa,
  adresatN,
  adresatPryc,
  bezAdresata,
  chuzeMin,
  cile,
  hledanaVec,
  maVchod,
  odstehovany,
  popisJob,
  popisUkol,
  ukolCs,
  pytle,
  SCHOVKA,
  pryTam,
  VECI
} from './adresa';
import { jeSidlo } from './sefove';
import { tipBezSkrine, tipyDoma, vyjmenuj } from './schovky';
import { PO_DOPISE } from '../data/lide';
import { mn } from '../core/rod';
import { korist } from './combat';
import { vyfot } from '../render/portret/foto';
import { stranka, cesta } from '../core/state';
import { zapis } from './denik';
import { volnoU, zapis as odlozil } from './odlozene';
import { pockej } from './pockej';
import { denTvare, podoba } from './tvar';
import { rano, zrada, msta } from './pravidla';
import { predNoci, prijeli } from './tahy';
import { denNoci } from './noc';
import { krokPana } from './panrec';
import { zDalky } from './daleko';
import { nocT } from './tma';
import { jeNapeti, krokNeklidu, neusnes, smiNoc, vzbudit, zaspal } from './neklid';
import { denPanu } from './pani';
import { krokTmy, srovnejSvetla } from './svetlo';
import type { Tah } from '../data/najezdy';
import { listekHlasu, mluviHlas, otevriHlas } from './uhlasu';
import { tma } from './nebe';
import { denHlasu } from './hlasy';
import { denVysilani } from './vysilani';
import { denStavby, ukolyDomova } from './pristav';
import { podleSmeru, ukolySmeru, zkusHodnosti } from './smery';
import { ukolyCesty } from './dalsikraj';
import { smerCile } from '../data/smery';
import type { Job, Ukol } from '../core/state';
import { nalodeni, tikVlak, vystup } from './jizda-vlaku';
import { krokStani } from './stojan';
import { denVanice, krokVanice } from './vanice';
import { denVydani, drziVyd } from './vydani';
import { dohromady, naStole, odpracuj, stranou } from './prace';
import { jedeVlak, maVagon, naVlaku, vlakJa } from './souprava';
import { stupen } from '../data/tuning';
import { uOhne } from './ohen';
import { nacekani } from './sila-vlaku';
import { poSnidani, ranoVeVlaku, sklizenVeVlaku, SPANEK } from './paluba';
export interface Goal {
  id: string;
  cs: string;
  ic: string;
  n: number;
  have(): number;
  xp: number;
  h?: string;
  /** kde se cíl plní, když to není tady */ t?: string;
  /** tady a teď nedává smysl; ukáže se, až dávat bude */ mimo?: boolean;
}
/** První kroky jdou jeden po druhém, teprve pak se cesty rozejdou. */
const UVOD = ['krabice', 'rypadlo', 'pas', 'sud', 'vchod', 'kamna', 'okno', 'topeni', 'srot'];
/** Cíle, které jdou splnit jen na vlastním dvoře. */
const NA_DVORE = new Set(
  'rypadlo vrak pas kamna okno topeni srot pec ocel proud kulomet najezd kreslirna cervene ustav vyzkum zarovky dilna stupen hala hotove zelene radio norma modre voziky moduly zlate raketa druzice5 bezkonce'.split(
    ' '
  )
);
/** Práce na celém městě. Dřív než po prvním vlastním vchodu se nenabízí. */
const MESTSKE = new Set('trafo svetlo problem frakce mesta3'.split(' '));
const RYS_ID = Object.keys(RYS);
/** Čím je kdo doopravdy: horal je taky lupič nebo marodér a nájemnice je nájemník. */
const druhM = (id: string) => DRUH[id] || (NAJEMNICI_FOE.has(id) ? 'najemnik' : id);
export class Hra extends Dvur {
  F: Fight | null = null;
  /** stavba, která byla dnes ráno hotová: ukáže se */ poStavbe: StavS | null = null;
  /**
   * Začne boj. `kdo` ho vyvolal a je v něm vždycky; když v dosahu nikdo není, nestane se nic.
   * `first` = začíná hráč, `vedi` = všimli si ho dřív, takže i když začne, nepřekvapí je.
   */
  fight(first: boolean, kdo?: Unit, vedi = false) {
    if (this.F || this.mode === 'boj' || this.mode === 'konec') return;
    // kdo se mezitím vzdal, utekl nebo padl, ten už boj nevyvolá
    if (kdo && (!kdo.foe || kdo.side !== 'zly' || kdo.st === 'mrtvy')) kdo = undefined;
    // komu hráč marně hrozil, ten má první ránu, jak bylo řečeno, ať se do sebe pustí jakkoliv
    if (kdo && hrozil(this, kdo)) first = false;
    if (!kdo && !this.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && this.naDosah(u))) return;
    this.F = new Fight(this, first, kdo, vedi);
    if (!this.F.foes.length) this.F.end('');
  }
  /** Kdo padl do pasti nebo ve spánku: vchod po domovníkovi, kraj po pánovi, místo v nájezdu. */
  naraz(f: () => void) {
    if (this.F) this.F.naraz(f);
    else f();
  }
  /** V boji dostane parťák ránu podle pravidel boje: kdo padne, je z něj venku a ještě jednou nevystřelí. */
  zranU(u: Unit, n: number) {
    if (this.F?.mates.includes(u)) return this.F.mateZasah(u, 0, Math.max(1, Math.round(n)));
    super.zranU(u, n);
  }
  padl(u: Unit) {
    const id = u.foe!.id,
      f = this.floor,
      F = this.F;
    if (id.startsWith('sef_')) sefPadl(this, id.slice(4));
    if (f && !vMetru(f) && (id === 'domovnik' || /^(spr|sef)_/.test(id))) {
      const b = f.b.id,
        s = f.sec;
      if (F) (F as any).won = [b, s];
      else this.capture(b, s);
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
    // co mělo cestou přestat, přestalo: na vodku před zajetím navázala kocovina a tu už okurky vyženou
    prosle(this.ui);
    this.smenaUlice();
    this.catchUp(t1 - t0);
  }
  /** Smrt uprostřed boje: boj musí skončit taky, jinak by žádný další nezačal. */
  async die() {
    this.F?.end('');
    this.poVyhre = null;
    // rozeslavený večer končí taky: po porážce ani po předání se nedotančí
    delete S.slavi;
    return super.die();
  }
  /** Co by hráč nechal u vchodu: nejlevnější obyčejná věc z batohu. Zamčené ani vzácná nahrávka to nebude. */
  darek(): St | undefined {
    return S.inv.filter(x => !it(x).slot && !svoje(x) && !jeZam(x)).sort((a, b) => it(a).val - it(b).val)[0];
  }
  neDarek(): string {
    return S.inv.some(jeZam) ? 'zbytek je zamčený' : S.inv.some(nahravka) ? 'máš jen vzácnou nahrávku' : 'nemáš co dát';
  }
  /** Dárek u vchodu. */
  gift() {
    const F = this.floor;
    if (!F) return;
    const h = this.house(F.b.id, F.sec),
      s = this.darek();
    if (h.gift) return;
    // seznam pravidel visí i ve sklepě, dárek se ale nechává u vchodu
    if (!F.exit) return this.ui.toast('Jen v přízemí u dveří', 'gift', -1);
    if (!s) {
      const ne = this.neDarek();
      this.ui.toast(ne === 'nemáš co dát' ? 'Nemáš co dát' : 'Nemáš co dát, ' + ne, 'gift', -1);
      return;
    }
    this.act(F.exit[1], false, () => {
      // cestou ke dveřím se mohla zamknout, sníst nebo vyhodit
      if (h.gift) return;
      if (jeZam(s) || svoje(s) || !take(S.inv, s)) return void this.ui.toast('Dárek už nemáš', 'gift', -1);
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
    if (!smiSchody(this, up) || doMetra(this, up)) return;
    this.bezDarku(this.floor!.f + (up ? 1 : -1));
    super.stairs(up);
  }
  /** Od vchodu nahoru, po schodech i výtahem: kdo u dveří nic nenechal, tomu to dům jednou spočítá. */
  bezDarku(kam: number) {
    const F = this.floor!,
      h = this.house(F.b.id, F.sec);
    if (F.f > 0 || kam < 1 || h.gift || !this.rule('darek')) return;
    h.gift = true;
    this.calm(-25, 'Bez dárku', 'gift');
  }
  /** Ve výtahu se občas něco přihodí, nanejvýš jednou za dva dny. */
  jelVytahem() {
    const k = 'vytah' + (dayN() >> 1);
    if (this.c.met[k] || !R.ch(0.3)) return;
    this.c.met[k] = 1;
    setTimeout(() => this.mode === 'volno' && !this.hrozi() && this.prihoda('vytah', 1, 0), 700);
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
  dopis(k?: string) {
    return drob.dopis(this, k);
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
  polozPast(t: 'past' | 'mina', s: St) {
    umim.polozPast(this, t, s);
  }
  hrajKazetu(k: string) {
    audio.kazeta(k);
  }
  zpravaTrhu(): string {
    return zpravaTrhu();
  }
  /** Byt, kam hráče někdo pošle: nejdřív takový, kde ještě nebyl a kam ho neposílá nic jiného. */
  volnyByt(/** napřed v tomhle domě */ dum = -1) {
    const c = this.c,
      ma = new Set(cile(this).map(q => q.k)),
      tu = dum < 0 ? [] : this.volneByty(ma).filter(k => +k.split('/')[0] === dum && !c.met['ev:' + k] && !c.met['v:' + k]);
    if (tu.length) return R.pick(tu);
    let z = '';
    for (let i = 0; i < 40; i++) {
      const k = this.spotFlat();
      // na patře, kde hráč zrovna stojí, už jsou lidé rozestavění
      if (this.floor && k.startsWith([this.floor.b.id, this.floor.sec, this.floor.f, ''].join('/'))) continue;
      if (!k || ma.has(k) || c.houses[k.split('/').slice(0, 2).join('/')]?.mine || !maVchod(this, k) || odstehovany(this, k)) continue;
      if (c.adr?.[k] || c.dead[k + ':0'] || drziVyd(c, k)) continue;
      if (!c.met['ev:' + k] && !c.met['v:' + k]) return k;
      z ||= k;
    }
    return z || this.kterykoliByt(ma);
  }
  /** Najde se tu vůbec byt, kam jde hráče poslat? Nic nelosuje, takže se dá ptát předem. */
  jeVolnyByt() {
    return this.volneByty(new Set(cile(this).map(q => q.k)), true).length > 0;
  }
  /** Náhoda se netrefila, i když někde ještě někdo cizí bydlí: projde se dům po domu. */
  private kterykoliByt(ma: Set<string | undefined>) {
    const L = this.volneByty(ma);
    return L.length ? R.pick(L) : '';
  }
  private volneByty(ma: Set<string | undefined>, /** stačí vědět, že nějaký je */ prvni = false): string[] {
    const c = this.c,
      L: string[] = [];
    for (const b of this.city.blds.filter(obytny))
      for (let s = 0; s < b.tpl.length; s++) {
        if (c.houses[hk(b.id, s)]?.mine || !maVchod(this, hk(b.id, s))) continue;
        const dmv = bytDomovnika(this, b.id, s);
        for (let f = 0; f <= this.kamPosila(b, s); f++) {
          if (this.floor && this.floor.b.id === b.id && this.floor.sec === s && this.floor.f === f) continue;
          for (const n of bytyPatra(b, s, f)) {
            const k = fk(b.id, s, f, n);
            // byt, který má zůstat prázdný, adresu nedostane
            if (k === dmv || c.own.includes(k) || ma.has(k) || c.adr?.[k] || c.dead[k + ':0'] || drziVyd(c, k)) continue;
            L.push(k);
            if (prvni) return L;
          }
        }
      }
    return L;
  }
  vyberNepritele(n: number) {
    return this.koho(n > 1 || R.ch(0.3) ? 'maroder' : 'lupic', 'sv' + Math.floor(S.t));
  }
  snez(s: St): boolean {
    return snezEsus(this, s);
  }
  /** Hoří kousek ode mě oheň? */
  fireNear(): boolean {
    return this.warmSpot() || !!uOhne(this);
  }
  videl(u: Unit) {
    if (!u.npc || u.npc.trait === 'drsny') return;
    u.npc.mood -= 1;
    if (u.npc.c) pamatuj(u.npc.c, 'videl', false);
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
  /** Fotka v rohu ukazuje, co má postava na sobě. Fotí se až chvíli po převlečení a nikdy uprostřed boje. */
  fotoZnovu() {
    clearTimeout(this.fotoT);
    const k = JSON.stringify(podoba());
    if (S.foto && S.fotoK === k) return;
    this.fotoT = setTimeout(() => {
      if (this.mode === 'boj' || this.rd || this.lock) return this.fotoZnovu();
      void vyfot(podoba(), undefined, undefined, true).then(u => {
        if (!u) return;
        S.foto = u;
        S.fotoK = k;
        this.ui.hud();
      });
    }, 900);
  }
  private fotoT: any = 0;
  dress() {
    super.dress();
    this.fotoZnovu();
  }
  dluh(kdo: string, kolik: number, dni: number) {
    (S.dluhy ||= []).push({ kdo, kolik, do: dayN() + dni, mesto: odVlaku(S.city) });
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
      zapis(ik, `${ik === 'boot' ? 'Boty zůstaly' : 'Batoh zůstal'} v domě ${this.city.blds[F.b.id].no}`);
    } else zapis(ik, `${ik === 'boot' ? 'Boty zůstaly' : 'Batoh zůstal'} na ulici, kde mě dostali`);
  }
  /** Gang si věci odnesl do bytu ve městě; na mapě zůstane značka. Kde pro ně byt není, tam je pohodili venku. Vrátí, kde teď jsou. */
  skrysGangu(L: St[]): string {
    if (naVlaku()) {
      this.drop(this.me.x, this.me.z, L, 'Tvoje věci');
      return 'nechali to ležet';
    }
    const k = this.volnyByt();
    if (!k) {
      const E = this.city,
        od = E.start || E.entries[0]?.out || ([0, 0] as P2),
        V = E.entries.map(e => e.out).filter(Boolean),
        id = ['pytel', 'ulice', volnoU(E.lvl, V.length ? R.pick(V) : od, od).join(','), 'Tvoje věci'].join('|');
      for (const s of L) add((this.c.boxes[id] ||= []), s);
      odlozil(this.c, id);
      zapis('poklad', 'Gang nechal moje věci na ulici');
      return 'nechali to na ulici';
    }
    const [b, s, f, n] = k.split('/').map(Number),
      id = [b, s, f].join('/');
    (this.c.boxes[['pytel', id, '?' + n, 'Tvoje věci'].join('|')] ||= []).push(...L);
    this.c.tips.push({ key: k, ic: 'poklad' });
    zapis('poklad', 'Gang odnesl moje věci do domu ' + this.city.blds[b].no);
    return 'víš, kam to odnesli';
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
    const i = this.units.indexOf(u);
    if (i >= 0) this.units.splice(i, 1);
    if (u.npc) {
      // pořád je to týž člověk: pod svým jménem padne, vzdá se i odejde
      f.clo = u.npc.c;
      f.znamy = u.npc.c?.id;
      const sm = dluznik.podle(u.npc.dluzi);
      if (sm) {
        // směnka platí, dokud není po všem: když se boj přeruší nebo hráč uteče, dlužník bydlí dál tam, kde bydlel
        f.dluh = sm.kolik;
        f.smenka = u.npc.dluzi!;
      } else {
        u.npc.left = true;
        this.c.met[u.npc.id] = 1;
      }
    }
    setTimeout(() => this.fight(false, f), 350);
  }
  /** Kdo venku usne, k tomu se může někdo přikrást: nejbližší, kdo se k němu dostane. */
  private vzbudi() {
    const me = this.me,
      jde = (u: Unit) => this.lvl.path([u.x, u.z], [me.x, me.z], { boj: true, shut: u.foe!.ai !== 'smecka', max: 4000 }),
      u = this.units
        .filter(u => u.side === 'zly' && u.st !== 'mrtvy' && !this.klidny(u) && u.dist(me) < 24)
        .sort((a, b) => a.dist(me) - b.dist(me))
        .find(jde),
      p = u && jde(u);
    if (!u || !p) return;
    // zastihne hráče na pár kroků, ne až u hlavy
    const q = p[Math.max(0, p.length - 3)];
    if (q && !this.occu(...q)) u.at(...q);
    this.look2();
    this.ui.toast(`Vzbudil tě hluk. ${u.name || u.foe!.cs} je u tebe`, 'threat', -1);
    this.fight(false, u);
  }
  // ——— příhody ———
  /** Kdy se naposledy něco stalo (skutečný čas), ať příhody nechodí v houfu. */
  private evT = 0;
  /** Příhody, které čekají na volné ruce. */
  private prihCeka = new Set<string>();
  /** Zkusí najít situaci pro dané místo a pustí ji. */
  prihoda(kde: 'ulice' | 'dum' | 'vytah' | 'noc' | 'parta' | 'mesto' | 'dvur', p = 1, zpozdeni = 480): boolean {
    // ve věži se děje jen to, co patří věži, a v moskevském metru jen to, co metru
    if (this.floor?.b.vez != null || (this.floor?.b.stanic != null && this.floor.f < 0) || !R.ch(p)) return false;
    // ve stokách a sklepeních nikdo nebydlí: příhody z bytů tam nepatří
    if (podMestem(this.floor) && ['dum', 'vytah'].includes(kde)) return false;
    // co patří k jednomu místu, to by po chvíli klidu přišlo jinde: hned po jiném okně se radši nestane nic
    if (['ulice', 'dum', 'vytah'].includes(kde) && !oddech()) return false;
    const v = vyber(this, kde);
    if (!v) return false;
    stat('prihody');
    this.spust(v, kde, zpozdeni);
    return true;
  }
  /** Pustí danou situaci, jakmile má hráč volné ruce. `chtel` = řekl si o ni sám, na klid po jiném okně se nečeká. */
  spust(v: { s: any; k: any; probehla?: () => void }, kde: any, zpozdeni = 480, chtel = false) {
    // dvojklik na totéž místo: jedna a ta samá příhoda se neotevře podruhé
    const id = v.s.id as string;
    if (id && this.prihCeka.has(id)) return;
    if (id) this.prihCeka.add(id);
    const konec = () => void this.prihCeka.delete(id);
    this.evT = performance.now();
    let n = 0;
    const mesto = S.city,
      hra = S;
    const pust = () => {
      // kdo mezitím odjel, toho už se to netýká
      if (S !== hra || S.city !== mesto) return konec();
      // rozestavěný dvůr nikdo neruší, počká se, až hráč skončí
      if (this.ui.st.on || this.ui.zar?.on) return void setTimeout(pust, 1500);
      if (this.mode !== 'volno' || this.lock) return void (n++ < 40 ? setTimeout(pust, 1500) : konec());
      // otevřená skříň nebo okénko u dveří: příhoda počká, až si hráč vezme, co našel
      if (this.ui.cur) return void (n++ < 60 ? setTimeout(pust, 600) : konec());
      if (!chtel && !oddech()) return void setTimeout(pust, 600);
      // než na to došlo, mohlo se to vyřídit jinde: pak se nestane nic, nebo přijde to, co platí teď
      if (v.s.plati && !v.s.plati()) {
        const w = v.s.znovu?.();
        if (!w) return konec();
        v = w;
      }
      this.me.path = [];
      this.goalAct = null;
      void Promise.resolve(this.ui.situace(v, kde)).finally(konec);
    };
    setTimeout(pust, zpozdeni);
  }
  /** byt, ve kterém se zrovna něco děje */ prihByt = '';
  entered(k: string) {
    const c = this.c;
    this.vByte(k);
    // kde se má na co vracet, tam se ví, kdo přišel
    const zpet = maPokracovat(k);
    if (podMestem(this.floor) || (!zpet && (c.own.includes(k) || c.met['ev:' + k])) || this.mode !== 'volno') return;
    c.met['ev:' + k] = 1;
    if (this.hrozi()) return;
    this.prihByt = k;
    this.prihoda('dum', zpet || !S.stats.prihody ? 1 : 0.24);
  }
  /** Na tenhle byt čekal nějaký úkol? Dopis si vezme adresát, hledaná věc se najde i tam, kde už není co otevřít. */
  private vByte(k: string) {
    const c = this.c,
      F = this.floor!,
      n = +k.split('/')[3];
    this.predej(k);
    vUkolech.byt(this, k);
    tipBezSkrine(this, k);
    for (const j of [...(c.board || [])])
      if (j.on && j.k === 'byt' && j.i !== 'dopis' && j.key === k && !j.h)
        if (!F.lvl.boxes.some(b => b.room != null && F.rooms[b.room]?.flat === n && !c.boxes[b.id])) this.nasel(j);
  }
  /** Dopis do ruky: ve dveřích, nebo když hráč vejde. Bez živého adresáta se nic nepředá. */
  predej(k: string) {
    const c = this.c,
      L = (c.board || []).filter(j => j.on && j.i === 'dopis' && j.key === k),
      slib = (S.ukoly || []).filter(u => u.k === 'vzkaz' && u.key === k && !u.hot && u.mesto === S.city);
    if (!L.length && !slib.length) return;
    const u = this.units.find(q => q.npc?.id === c.adr?.[k] && q.st !== 'mrtvy' && q.side === 'npc');
    if (!u) {
      if (bezAdresata(this, k) || adresatPryc(this, k)) this.vyridUkoly();
      return;
    }
    const q = u.npc!;
    for (const j of L) {
      j.h = 1;
      const g = this.jobDone(j);
      this.ui.toast(`Doručeno. ${q.name.split(' ')[0]} ti dal${q.f ? 'a' : ''}: ` + g.map(s => it(s).cs).join(', '), 'dopis', 2);
    }
    for (const s of slib) vUkolech.doruceno(this, s);
    u.path = [];
    u.face(this.me.x, this.me.z);
    this.ui.float(u.head, R.pick(['Pro mě?', 'Od koho…?', 'Takže žije.']), '#ffd9a0');
    q.known = true;
    q.mood += 1;
    q.line = veta(R.pick(PO_DOPISE), q.f);
    q.vst = true;
    if (q.c) pamatuj(q.c, 'dopis');
  }
  /** Výtah jede: komu na nástěnce scházel, tomu je hotovo. */
  opraveno(vchod: string) {
    for (const j of this.c.board || [])
      if (j.on && j.k === 'oprav' && j.key === vchod && !j.h) {
        j.h = 1;
        this.ui.toast('Výtah je opravený. Zpět k nástěnce', 'check', 2);
      }
  }
  private nasel(j: Job) {
    j.h = 1;
    this.ui.toast(`${S.zena ? 'Našla' : 'Našel'} jsi ${hledanaVec(j)}. Zpět k nástěnce`, 'check', 2);
  }
  /**
   * Slíbený dopis, který už na své adrese nikdo nepřevezme. Kdo se přidal k hráči nebo u něj bydlí, dostane ho rovnou;
   * jinak si ho vezme příbuzný o pár domů dál, pod svým vlastním jménem. Vrátí, jestli dopis ještě někam vede.
   */
  private jinam(u: Ukol): boolean {
    const c = adresatN(this, u.key!)?.c;
    if (c && !c.mrtvy && (uHrace(c.id) || bydliDoma(c))) {
      vUkolech.doruceno(this, u);
      return false;
    }
    const k = this.volnyByt();
    if (!k) {
      // není komu: slib tím končí a nikdo ho hráči nevyčte
      S.ukoly = S.ukoly!.filter(x => x !== u);
      const kdo = u.kdo ? S.lide[u.kdo] : undefined;
      if (kdo?.prani === 'vzkaz') kdo.prani = kdo.pn = undefined;
      this.vzkazy.push(`${ukolCs(u)}. Už ho nemá kdo převzít`);
      return false;
    }
    const byl = u.pro;
    u.key = k;
    u.pro = undefined;
    this.adresat(k);
    popisUkol(this, u);
    if (byl) this.vzkazy.push(`${byl} už tu nebydlí. Dopis převezme ${u.pro}`);
    return true;
  }
  /** Totéž uprostřed hry: řekne to hned. */
  vyridUkoly() {
    this.srovnejUkoly();
    for (const t of this.vzkazy.splice(0)) this.ui.toast(t, 'dopis');
    this.ui.hud();
  }
  /** Dopisy a hledání, které už nejdou splnit: adresát nežije, nebo v tom bytě bydlím já. A k ostatním jméno a adresa. */
  srovnejUkoly() {
    const c = this.c,
      za: St[] = [],
      muj = (k: string) => c.own.includes(k) || !!c.houses[k.split('/').slice(0, 2).join('/')]?.mine;
    // úkol v domě, do kterého nevede vchod, nejde splnit: lístek zmizí a slib dostane jinou adresu
    c.board = c.board?.filter(j => !j.key || j.h || j.i === 'dopis' || maVchod(this, j.key));
    c.tips = c.tips.filter(t => !['crate', 'skull'].includes(t.ic) || maVchod(this, t.key));
    // když jsou všechny vchody moje, není už koho zahnat: přijatý lístek je splněný, nepřijatý zmizí
    if (c.board?.some(j => j.k === 'zabij' && j.i === 'najemnik' && j.h < j.n) && !najemniku(this))
      c.board = c.board.filter(j => j.k !== 'zabij' || j.i !== 'najemnik' || (j.on && (j.h = j.n)));
    let nikdo = 0,
      rub = 0;
    for (const j of [...(c.board || [])]) {
      if (!j.key || !j.on) continue;
      const pryc = () => (c.board = c.board!.filter(x => x !== j));
      if (j.i === 'dopis' && j.h) {
        // doručený ve starší hře, zaplaceno za něj ještě nebylo
        j.r.forEach(s => (add(maDomov(c) ? S.store : S.inv, { ...s }), add(za, { ...s })));
        pryc();
      } else if (j.i === 'dopis' && bezAdresata(this, j.key)) {
        nikdo++;
        rub += 4 + (hash(j.id) % 9);
        pryc();
      } else {
        if (j.k === 'oprav' || j.k === 'byt') this.uzMam(j);
        // starší verze při převzetí vchodu odečetla jednoho přespolního, který dál stojí v bytě
        else if (j.k === 'parta' && muj(j.key)) ((j.h = 0), kolikPadlo(c, j));
        popisJob(this, j);
      }
    }
    for (const u of S.ukoly || []) {
      // komu hráč slíbil budovu, ten na ni čeká dál, i když už v ní hráč bydlí
      if (u.mesto !== S.city || !u.key || u.hot || u.hl) continue;
      if (u.k === 'vzkaz') {
        if (adresatPryc(this, u.key) && !this.jinam(u)) continue;
      } else if (muj(u.key) || !maVchod(this, u.key)) {
        const k = this.volnyByt();
        if (k) (odnesStopu(this, u), (u.key = k));
      }
      // koho hráč hledá živého, ten v tom bytě opravdu je, i když se hledání muselo přestěhovat
      if (u.k === 'najit' && u.osud === 'zije') this.adresat(u.key);
      popisUkol(this, u);
    }
    // vybraný pytel už nikam nevede
    const P = pytle(c).map(p => p.k.split('/').slice(0, 3).join('/') + '/');
    c.tips = c.tips.filter(t => !VECI.includes(t.ic) || P.some(p => t.key.startsWith(p)));
    // schovka čeká i ve vchodě, který mezitím patří hráči. Zmizí, jen když v tom bytě sám bydlí
    const doma = tipyDoma(this);
    if (doma.length) this.vzkazy.push('Schovka v novém bytě: ' + vyjmenuj(doma));
    c.tips = c.tips.filter(t => !muj(t.key) || !['quest', 'dopis', 'coin', 'crown'].includes(t.ic));
    if (za.length) this.vzkazy.push('Za doručené dopisy: ' + za.map(s => `${s.n} ${it(s).cs}`).join(', '));
    if (nikdo) {
      kapsa(rub);
      this.vzkazy.push(
        (nikdo === 1 ? 'Jeden dopis už nemá kdo převzít.' : `${mn(nikdo, 'dopis', 'dopisy', 'dopisů')} už nemá kdo převzít.`) +
          ` Bylo v ${nikdo === 1 ? 'něm' : 'nich'} ${rub} ₽`
      );
    }
    // byt po adresátovi, který se odstěhoval, je zase volný
    if (Object.keys(c.adr || {}).length) prepocti(this);
  }
  /** Boj hned teď: nepřátelé vylezou kousek od hráče. `sam` = začal si ho hráč, takže je na tahu první. */
  jump(id: string, n: number, sam = false, /** co s nimi udělal vlak, když k tomu došlo cestou */ vl = naVlaku() ? nacekani(vlakJa(), tma()) : {}) {
    const me = this.me,
      P: P2[] = naVlaku() ? nalodeni(this, n) : [];
    if (vl.prvni && !sam) {
      sam = true;
      this.ui.toast('Z vlaku o nich víš. Začínáš.', 'eye', 1);
    }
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
    // kdo spí nebo sedí, ten vyskočí
    if (naVlaku()) this.druzi.forEach(vstan);
    const g = 'ev' + Math.floor(R() * 1e8);
    P.forEach((p, i) => {
      const u = this.foe(id, g + ':' + i, p, this.units, me.y, 'zly', P.length);
      u.angry = true;
      // kulomet v okně obranného vozu je přivítal už venku
      if (vl.zi) u.hp = Math.max(1, Math.round(u.hp * vl.zi));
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
  /** Lístky: každý den tři nové. Co si hráč vzal, nové neblokuje, a dopisy na nástěnku vůbec nepatří. */
  jobs2(): Job[] {
    const c = this.c;
    if (c.bday !== dayN() || !c.board) {
      const L = (c.board || []).filter(j => j.on || j.k === 'parta'),
        cil = L.length + 3;
      for (let i = 0; i < 24 && L.length < cil; i++) {
        const j = novyListek(this, L);
        if (j) L.push(j);
      }
      c.board = L;
      c.bday = dayN();
    }
    c.board.forEach(j => popisJob(this, j));
    return c.board.filter(j => j.i !== 'dopis');
  }
  /** Kolik lístků z nástěnky má hráč rozdělaných; víc než čtyři najednou mu nedají. */
  mamListku() {
    return (this.c.board || []).filter(j => j.on && j.i !== 'dopis' && j.k !== 'parta').length;
  }
  jobHave(j: Job) {
    if (j.k === 'parta' && this.c.board?.includes(j)) return kolikPadlo(this.c, j);
    // cizímu se dává jen to, co hráč nemá zamčené
    return j.k === 'sezen' ? Math.min(zRuky([S.inv, S.store], j.i), kPraci(S.inv, j.i) + kPraci(S.store, j.i)) : j.h;
  }
  jobName(j: Job) {
    if (j.k === 'sezen') return 'Sežeň: ' + it(j.i).cs;
    if (j.k === 'zabij') return 'Zažeň ' + (JOBF.find(x => x[0] === j.i)?.[j.n > 1 ? 3 : 4] || FOES[j.i].cs.toLowerCase());
    if (j.k === 'oprav') return 'Oprav výtah';
    if (j.k === 'parta') return 'Vyžeň přespolní ' + (j.kdo || '');
    if (!j.kde) popisJob(this, j);
    return j.i === 'dopis' ? 'Dopis pro: ' + (j.kdo || 'adresáta') : 'Najdi: ' + hledanaVec(j);
  }
  /** Kde se úkol plní, když má adresu. */
  jobKde(j: Job): string {
    if (j.key && !j.kde) popisJob(this, j);
    return j.kde || '';
  }
  /** Co je na lístku hotové už předem. Výtah se koupí vchodu neopraví; co mělo ležet v bytě, je s bytem moje. */
  private uzMam(j: Job) {
    const c = this.c;
    if (j.k === 'oprav') j.h = c.houses[j.key!]?.vytah ? 1 : 0;
    else if (j.k === 'byt' && j.i !== 'dopis' && !j.h && (c.own.includes(j.key!) || c.houses[j.key!.split('/').slice(0, 2).join('/')]?.mine)) j.h = 1;
  }
  jobTake(j: Job) {
    if (this.mamListku() >= 4) return;
    j.on = true;
    this.uzMam(j);
    audio.sfx('paper');
    this.save();
    this.ui.hud();
  }
  /** Lístek zpátky na nástěnku. Bez toho by tři nesplnitelné úkoly zabraly místo novým. */
  jobDrop(j: Job) {
    j.on = false;
    if (j.k === 'zabij') j.h = 0;
    audio.sfx('paper');
    this.save();
    this.ui.hud();
  }
  jobDone(j: Job): St[] {
    if (this.jobHave(j) < j.n) return [];
    if (j.k === 'sezen' && !this.pay([[j.i, j.n]])) return [];
    this.c.board = this.c.board!.filter(x => x !== j);
    if (j.k === 'parta') this.c.presp = dayN() + 5 + R.int(0, 4);
    this.c.tips = this.c.tips.filter(t => !j.key || t.key !== j.key);
    j.r.forEach(s => add(S.inv, s));
    if (j.rub) kapsa(j.rub);
    stat('ukoly');
    this.xp(zkusenost(j));
    zapisDobro(this, j);
    if (j.i !== 'dopis') povest('m', 1 + Math.min(3, (j.hod || 40) / 40));
    audio.sfx('loot_rare');
    this.save();
    this.ui.hud();
    return j.r;
  }
  /** Někoho hráč vyřídil: v boji, potichu, nebo oknem z ulice. */
  killed(id: string) {
    // tudy projde každý, ať padl jakkoliv: počítá se tady a nikde jinde
    stat('zabito');
    stat('z:' + id);
    vUkolech.zabit(this, id, druhM(id));
    // frakce si všímají, koho máš na svědomí
    if (FOES[id]?.fr) povest('f:' + FOES[id].fr, -3);
    else if (id === 'lupic' || DRUH[id] === 'lupic') (povest('f:vor', -0.5), povest('f:armada', 0.4));
    this.zahnan(id);
  }
  /** Někdo tu už není: lístek „Zažeň“ počítá i toho, kdo utekl nebo si nechal říct. */
  zahnan(id: string) {
    const d = druhM(id);
    for (const j of this.c.board || [])
      if (j.on && j.k === 'zabij' && (j.i === id || j.i === d)) {
        j.h++;
        if (j.h === j.n) this.ui.toast('Hotovo. Zpět k nástěnce', 'check', 2);
      }
  }
  /** Po boji: jsou přespolní pryč? A kolik lidí tu už hráče zná? */
  poBoji(vyhra: boolean) {
    const c = this.c,
      j = parta(c),
      h = j?.h || 0;
    if (j && h < j.n && kolikPadlo(c, j) >= j.n) this.ui.toast('Přespolní jsou pryč. Zpět k nástěnce', 'check', 2);
    if (vyhra && vyhralTu(c)) this.ui.toast('Už tě tu znají. Slabší ti jdou z cesty', 'people', 1);
  }
  searched(k: string, L: St[] = []) {
    vUkolech.byt(this, k);
    // stín: čtyři vybrané byty bez boje prozradí schovku celého vchodu
    const h = this.floor?.byty && !this.c.met['v:' + k] ? this.house(this.floor.b.id, this.floor.sec) : null;
    if (h) {
      this.c.met['v:' + k] = 1;
      h.vybr = (h.vybr || 0) + 1;
      const S5 = cesta('stin') && h.vybr >= 4 && !h.boj && !h.schov ? koristZ(this, 'trezor', 2) : [];
      if (S5.length) {
        // schovka patří hráči hned: kdo teď odejde nebo hru zavře, ten ji tu najde i potom
        h.schov = 1;
        const F = this.floor!,
          id = this.drop(this.me.x, this.me.z, S5, SCHOVKA, false);
        setTimeout(() => {
          const b = this.lvl.boxes.find(x => x.id === id);
          if (this.floor !== F || this.mode === 'boj' || this.mode === 'konec' || !b || !this.c.boxes[id]?.length) return;
          audio.sfx('locked');
          this.ui.close();
          this.ui.loot(b, this.c.boxes[id], true);
          setTimeout(() => this.bags(), 1200);
        }, 1400);
      }
    }
    // tip platí, dokud hráč neotevře tu pravou schránku
    this.c.tips = this.c.tips.filter(t => t.key !== k || ['quest', 'coin', 'crate', 'skull', 'zpet', ...VECI].includes(t.ic));
    for (const j of this.c.board || []) if (j.on && j.k === 'byt' && j.i !== 'dopis' && j.key === k && !j.h) this.nasel(j);
  }
  /** Do kterého patra se hráč posílá: pěšky nejvýš do pátého, výtahem kamkoliv. */
  private kamPosila(b: Hra['city']['blds'][number], s: number) {
    // v sídle patří poslední patro pánovi
    const top = (b.top?.[s] ?? b.floors) - (jeSidlo(this.c, b, s) ? 2 : 1);
    return this.vytahTu(b.id, s) ? top : Math.min(5, top);
  }
  private spotFlat(): string {
    const B = this.city.blds.filter(obytny);
    if (!B.length) return '';
    const b = R.pick(B),
      s = R.int(0, b.tpl.length - 1),
      f = R.int(0, this.kamPosila(b, s)),
      L = bytyPatra(b, s, f);
    if (!L.length) return '';
    const k = fk(b.id, s, f, R.pick(L));
    return this.c.own.includes(k) || k === bytDomovnika(this, b.id, s) ? '' : k;
  }
  // ——— cíle: krátké, postupně se odemykají, pak nekonečná řada oken ———
  goals(): Goal[] {
    return this.serad(this.vsechnyUkoly().filter(g => !S.goals[g.id] && !g.mimo));
  }
  /** Dva na lístku vlevo nahoře: krok směru, kterým hráč jde, a vedle něj ten nejbližší odjinud. */
  naListku(): Goal[] {
    // kde někdo volá, tam je jen jedna věc
    const H = listekHlasu();
    if (H) return [H];
    // co se dělá ve městě, to ve vlaku nejde
    if (naVlaku()) return [];
    const L = this.goals(),
      jdu = S.smery?.jdu,
      a = jdu && L.find(g => smerCile[g.id] === jdu),
      b = a && L.find(g => smerCile[g.id] !== jdu);
    return a && b ? [a, b] : L.slice(0, 2);
  }
  /** Všechny úkoly hry, splněné i ty, na které řada teprve přijde. */
  vsechnyUkoly(): Goal[] {
    const c = this.c,
      // co hráč dokázal doma, platí i na cestách: počítá se nejlepší z jeho měst
      M = Object.values(S.cities),
      // čtvrti Moskvy jsou jedno město: co hráč dokázal v jedné, to platí i ve vedlejší
      nej = (f: (x: City) => number) => {
        const m: Record<string, number> = {};
        for (const x of M) m[obecM(x.id)] = (m[obecM(x.id)] || 0) + f(x);
        return Math.max(0, ...Object.values(m));
      },
      w = nej(rozsviceno),
      opraveno = (co: 'el' | 'top') => nej(x => Object.values(x.houses).filter(h => h[co]).length),
      G: Goal[] = [
        {
          id: 'krabice',
          cs: 'Prohledej dvě skříně',
          ic: 'search',
          n: 2,
          have: () => S.stats.prohledano || 0,
          xp: 15,
          h: 'nejblíž jsou doma, klikni na lupu'
        },
        {
          id: 'rypadlo',
          cs: 'Oprav rypadlo na dvoře',
          ic: 'oprava',
          n: 1,
          have: () => (this.mades('srot') > 0 || this.yard?.y.m.some(m => m.k === 'rypadlo' && m.hp > 0) ? 1 : 0),
          // domov bez starého rypadla nemá co opravovat
          mimo: jeDomov(c) && !this.yard?.y.m.some(m => m.k === 'rypadlo'),
          xp: 30,
          // dokud není čím, říká se napřed, kde to vzít
          h:
            this.count('soucastky') < 2 && this.yard?.y.m.some(m => m.k === 'rypadlo' && m.hp <= 0)
              ? 'chce 2 součástky, rozeber starý sporák nebo ledničku'
              : 'stojí venku u hromady šrotu'
        },
        {
          id: 'pas',
          cs: 'Doplň chybějící pás',
          ic: 'pas',
          n: 1,
          // kdo pustil šrot rovnou do pece, ten už pás taky zvládl
          have: () => (this.del('srot') > 0 || this.mades('ocel') > 0 ? 1 : 0),
          mimo: jeDomov(c) && !this.yard?.y.m.length,
          xp: 35,
          h: !this.pasCeka()
            ? 'dole Stavět, pak táhni myší'
            : S.goals.rypadlo
              ? 'pás je celý, šrot už jede do skladu'
              : 'pás je celý, teď oprav rypadlo'
        },
        {
          id: 'poslech',
          cs: 'Zapni rádio',
          ic: 'radio',
          n: 1,
          have: () => (S.stats.zapRadio || S.hl?.L.some(h => h.st > 0) || S.stats.hlasu ? 1 : 0),
          xp: 20,
          h: tma() > 0.35 || !S.hl ? 'v noci je slyšet, kdo volá' : 'hlasy se ozvou, až se setmí'
        },
        {
          id: 'sud',
          cs: 'Promluv si se sousedem',
          ic: 'talk',
          n: 1,
          have: () => S.stats.mluvil || 0,
          xp: 15,
          // u sudu se sedává mezi paneláky, v osadě o třech domech ne
          mimo: jeMale(S.city),
          h: this.floor ? 'lidé stávají dole u sudu s ohněm' : 'stojí tam, kam ukazuje plamínek'
        },
        {
          id: 'vchod',
          cs: 'Prohledej cizí byt',
          ic: 'door',
          n: 1,
          mimo: jeMale(S.city),
          have: () => S.stats.byty || 0,
          xp: 25,
          h:
            this.floor && !this.house(this.floor.b.id, this.floor.sec).mine
              ? 'otevři některý byt a podívej se do skříní'
              : 'vejdi do vedlejšího vchodu'
        },
        {
          id: 'hlasem',
          cs: 'Dojdi za hlasem',
          ic: 'map',
          n: 1,
          have: () => S.stats.hlasu || 0,
          xp: 90,
          h: 'v rádiu vyber, kdo volá, a vydej se tam'
        },
        {
          id: 'kamna',
          cs: 'Zatop v kamnech',
          ic: 'fire',
          n: 1,
          have: () => nej(x => (x.stations.kamna && (x.topi || 0) > S.t ? 1 : 0)),
          xp: 40,
          h: S.cities[domov()]?.stations.kamna ? 'stojí doma, chtějí jen přiložit' : 'stojí v obýváku a chtějí spravit'
        },
        { id: 'okno', cs: 'Oprav v domě proud', ic: 'bolt', n: 1, have: () => opraveno('el'), xp: 60, h: 'pojistky jsou dole u dveří vchodu' },
        {
          id: 'topeni',
          cs: 'Oprav v domě topení',
          ic: 'fire',
          n: 1,
          have: () => opraveno('top'),
          xp: 80,
          h: 'dole u dveří vchodu. Kde se svítí a topí, tam přijdou lidé'
        },
        { id: 'srot', cs: 'Dopravuj šrot do skladu', ic: 'pas', n: 30, have: () => this.del('srot'), xp: 40 },
        {
          id: 'prodej',
          cs: 'Prodej něco na tržišti',
          ic: 'coin',
          n: 1,
          have: () => (S.stats.prodano || S.stats.zakazky ? 1 : 0),
          // kde trh není, tam se nedá nic chtít
          mimo: !this.city.spots.some(s => s.t === 'trh'),
          xp: 40,
          h: 'klávesa O tě tam dovede'
        },
        {
          id: 'pec',
          cs: 'Postav pec',
          ic: 'pec',
          n: 1,
          have: () => (this.yard?.tally('pec') || this.mades('ocel') ? 1 : 0),
          xp: 50,
          h: 'chce cihly, pak uhlí a šrot'
        },
        { id: 'ocel', cs: 'Vyrob ocel', ic: 'pec', n: 10, have: () => this.kusu('ocel'), xp: 70, h: 'uhlí a šrot na pásu do pece' },
        {
          id: 'proud',
          cs: 'Zapoj stroj na proud',
          ic: 'bolt',
          n: 1,
          have: () =>
            this.yard?.y.m.some(m => (this.yard.def(m.k).kw || 0) > 0 && (this.yard.nets[this.yard.rt.get(m)?.net ?? -1]?.have || 0) > 0) ? 1 : 0,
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
          id: 'cesta',
          cs: 'Vydej se na první cestu',
          ic: 'map',
          n: 1,
          have: () => ((S.stats.km || 0) > 0 ? 1 : 0),
          xp: 90,
          h: 'Mapa, pak klik na město. Jde to i bez auta'
        },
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
        { id: 'zarovky', cs: 'Vyráběj žárovky', ic: 'bulb', n: 10, have: () => this.kusu('zarovka'), xp: 150, h: 'na nich stojí další okna' },
        {
          id: 'clovek',
          cs: 'Najdi si parťáka',
          ic: 'people',
          n: 1,
          have: () => S.parta.length + nej(x => x.crew.length),
          xp: 60,
          h: 'zkus lidi u sudů a v bytech'
        },
        {
          id: 'domovnik',
          cs: 'Převezmi vchod od domovníka',
          ic: 'keys',
          h: 'bydlí nahoře: domluv se, pohroz, nebo bojuj',
          n: 1,
          have: () => nej(x => Object.values(x.houses).filter(h => h.mine).length),
          xp: 120
        },
        { id: 'dilna', cs: 'Postav ponk', ic: 'hammer', n: 1, have: () => nej(x => (x.stations.ponk ? 1 : 0)), xp: 60 },
        {
          id: 'domy',
          cs: 'Ovládni tři vchody',
          ic: 'flag',
          n: 3,
          have: () => M.reduce((a, x) => a + Object.values(x.houses).filter(h => h.mine).length, 0),
          xp: 250,
          h: 'počítají se ze všech měst'
        },
        { id: 'stupen', cs: 'Vylepši tři stroje', ic: 'stupen', n: 3, have: vylepsenych, xp: 180, h: 'výzkum Mazání, pak klik na stroj' },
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
          cs: 'Smontuj první přístroj',
          ic: 'radio',
          n: 1,
          have: () => this.kusu('radio') + this.kusu('televizor') + this.kusu('motor'),
          xp: 300,
          h: 'v montážní hale: rádio, televizor nebo motor'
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
        { id: 'radio', cs: 'Postav vysílačku', ic: 'radio', n: 1, have: () => nej(x => (x.stations.vysilacka ? 1 : 0)), xp: 150 },
        { id: 'mesto', cs: 'Založ osadu', ic: 'stan', n: 1, have: () => osady().length, xp: 400, h: 'zabydli byt v jiném městě, nebo opuštěné místo' }
      ],
      st = (k: string) => () => S.stats[k] || 0,
      // velká hra: od první trafostanice po celý Svaz
      V: [string, Goal][] = [
        ['domy', { id: 'trafo', cs: 'Oprav trafostanici', ic: 'bolt', n: 1, have: st('trafa'), xp: 140, h: 'najdeš ji na plánu města' }],
        ['trafo', { id: 'svetlo', cs: 'Rozsviť celé město', ic: 'bulb', n: 1, have: kolikSviti, xp: 400, h: 'co chybí, ukáže tlačítko Moc' }],
        ['svetlo', { id: 'problem', cs: 'Vyřeš problém města', ic: 'threat', n: 1, have: st('problemu'), xp: 160, h: 'tlačítko Moc' }],
        ['problem', { id: 'frakce', cs: 'Získej si frakci', ic: 'hand', n: 1, have: prizenMax, xp: 160, h: 'Moc, záložka Frakce' }],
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
        [
          'mesta3',
          {
            id: 'voziky',
            cs: 'Pusť na dvůr vozíky',
            ic: 'vozik',
            n: 1,
            have: () => (S.stats.vozilo || S.stats.voziku ? 1 : 0),
            xp: 380,
            h: 'vozovna, a stroj, kterému něco chybí'
          }
        ],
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
          have: () => Object.values(S.cities).reduce((a, x) => a + rozsviceno(x), 0),
          xp: n * 14
        }
      ]);
    V.push(
      ['o5', { id: 'misto1', cs: 'Otevři byt lidem', ic: 'people', n: 1, have: kolikMist, xp: 180, h: 'vrať se tam, kde se díky tobě svítí' }],
      [
        'mesto',
        {
          id: 'misto3',
          cs: 'Místa pro lidi ve třech městech',
          ic: 'people',
          n: 3,
          have: mestSMisty,
          xp: 600,
          h: 'pomáhej lidem z nástěnky a za pár dní se vrať'
        }
      ]
    );
    V.push(...ukolySmeru(), ...ukolyDomova(), ...ukolVraku(this), ...ukolyCesty());
    for (const [za, g] of V) G.splice(G.findIndex(x => x.id === za) + 1, 0, g);
    return G;
  }
  /** Co z toho jde na řadu teď a v jakém pořadí. */
  private serad(L: Goal[]): Goal[] {
    const c = this.c,
      M = Object.values(S.cities),
      w = Math.max(this.windows(), ...M.map(x => x.own.length));
    // na cestách napřed to, co jde udělat tady, a u ostatního je napsané, kde to je
    const cestou = !jeDomov(c) && !!domov();
    if (cestou) {
      const D = L.filter(g => NA_DVORE.has(g.id));
      for (const g of D) g.t = 'doma: ' + misto(domovMesto())!.cs;
      L = [...L.filter(g => !NA_DVORE.has(g.id)), ...D];
    }
    // celé město je daleko, dokud hráč nemá ani jeden vchod
    if (S.lvl > 4 || dayN() > 3 || S.smery?.jdu || !L.some(g => UVOD.includes(g.id)))
      L = podleSmeru(L, id => w < 5 && !S.goals.domovnik && MESTSKE.has(id));
    else L = L.filter(g => smerCile[g.id] !== 'mosk');
    // v noci přijdou: kulomet nepočká
    const k =
      !cestou && this.yard && this.yard.y.arm === this.nid() && this.prod() >= 3 && this.raidAt() > S.t ? L.findIndex(g => g.id === 'kulomet') : -1;
    if (k > 0) L.unshift(...L.splice(k, 1));
    return L;
  }
  /** Kde chybí kus pásu, dokud je to úkol: hned po prohledaném bytu, ať jde pás doplnit i před opravou rypadla. Mezera uprostřed má přednost před koncem. */
  chybiPas(): P2[] {
    if (S.goals.pas || !(S.goals.rypadlo || S.goals.krabice) || !this.yard || this.del('srot') > 0) return [];
    const D = this.yard.dira();
    return D.length ? D : this.yard.konecPasu();
  }
  /** Pás už vede od rypadla až tam, kde šrot někdo vezme, jen po něm ještě nic nejede. */
  pasCeka() {
    return !S.goals.pas && !!S.goals.krabice && !!this.yard?.y.m.length && !this.chybiPas().length && this.yard.pasDojede();
  }
  /** Kolik čeho vyrobily stroje a kolik toho přijelo do skladu. */
  mades(i: string) {
    return Object.values(S.cities).reduce((a, x) => a + (x.yard?.made[i] || 0), 0);
  }
  /** Kolik kusů hráč vyrobil celkem: ve strojích i vlastníma rukama v dílně. */
  kusu(i: string) {
    return this.mades(i) + (S.stats['v:' + i] || 0);
  }
  del(i: string) {
    return this.mades('>' + i);
  }
  checkGoals() {
    // prodej, který jde vzít zpátky, ještě nic nesplnil: počká se, až hráč od pultu odejde
    if (visi.jde()) return;
    kontrolaPrizne(this);
    if (S.ukoly?.some(u => u.hl)) srovnejSliby(this);
    vUkolech.stav(this);
    const P = zkusPlan(this);
    if (P) {
      this.splnenPlan = P;
      setTimeout(() => this.ohlasPlan(), 1600);
    }
    // hlídají se všechny najednou: splněný je cíl ve chvíli, kdy ho hráč udělá, ne až na něj v seznamu přijde řada
    const H = this.vsechnyUkoly().filter(g => !S.goals[g.id] && !g.mimo && g.have() >= g.n);
    if (!H.length && S.stats.cile) return;
    // co má postava hotové od začátku, to se neslaví
    const ticho = !S.stats.cile;
    S.stats.cile = 1;
    for (const g of H) {
      S.goals[g.id] = 1;
      if (ticho || uvodTicho()) {
        if (!ticho) this.xp(g.xp);
        continue;
      }
      audio.sfx('level_up', { vol: 0.6 });
      this.ui.toast('Splněno: ' + g.cs, 'check', 2);
      this.xp(g.xp);
    }
    zkusHodnosti(this, ticho, () => audio.sfx('zvon', { vol: 0.5 }));
    this.ui.goal();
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
  power() {
    return proud(this.c);
  }
  defense() {
    return obranaM(this.c);
  }
  /** Nábytek, který v mém bytě stojí odjakživa a dá se z něj stanice zprovoznit: třeba šicí stroj po babičce. */
  zaklad(id: string): { k: string; p: { k: any; x: number; z: number; room: number } } | null {
    const F = this.floor,
      prop = STATIONS.find(s => s.id === id)!.prop;
    if (!F || this.c.stations[id] || !this.isHome()) return null;
    for (const p of F.puts) {
      if (p.k !== prop) continue;
      const k = fk(F.b.id, F.sec, F.f, F.rooms[p.room].flat);
      if (this.c.own.includes(k)) return { k, p };
    }
    return null;
  }
  /** Stačí doma kus, který tam už stojí, jen spravit? Zvenku se kouká do bytu, kam hráč dojde. */
  maZaklad(id: string): boolean {
    if (this.isHome()) return !!this.zaklad(id);
    const c = S.cities[domov()] || this.c,
      prop = STATIONS.find(s => s.id === id)!.prop,
      patro = [c.base.b, c.base.sec, c.base.floor, ''].join('/');
    return maDomov(c) && !c.stations[id] && c.own.some(k => k.startsWith(patro) && c.puts[k]?.some(p => p.k === prop));
  }
  /** Co stojí další stupeň stanice. Co už v bytě stojí, stačí spravit za polovic. */
  cenaStanice(id: string, c = this.c): [string, number][] | undefined {
    const l = c.stations[id] || 0,
      q = STATIONS.find(s => s.id === id)!.cost[l] as [string, number][] | undefined;
    return q && !l && this.maZaklad(id) ? q.map(([i, n]) => [i, Math.ceil(n / 2)] as [string, number]) : q;
  }
  /** Kolik minut zabere postavit stanici, nebo ji z tohohle stupně zvednout na další. */
  minutStanice(l: number) {
    return 60 + l * 60;
  }
  async build(id: string) {
    const st = STATIONS.find(s => s.id === id)!,
      l = this.c.stations[id] || 0,
      c = this.cenaStanice(id);
    if (!c || !this.can(c) || !this.isHome() || (l && !tady(this, id))) return false;
    // nejdřív místo, potom práce a platí se až hotové: kdo hru zavře uprostřed, má pořád všechen materiál
    const F = this.floor,
      misto = l ? () => {} : this.mistoStanice(id);
    if (!misto) {
      this.ui.toast('Není ji kam dát. Rozeber nějaký nábytek', 'hammer', -1);
      return false;
    }
    this.lock = true;
    this.me.play('search');
    audio.sfx('build');
    const cele = await this.ui.busy(1500, st.cs);
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno') {
      if (!l && this.floor === F) this.rebuild();
      return false;
    }
    // dvůr mezitím běžel a mohl si materiál vzít
    const z = this.floor === F && (this.c.stations[id] || 0) === l ? stranou([S.store, S.inv], c) : null;
    if (!z) {
      if (!l && this.floor === F) this.rebuild();
      this.ui.toast('Materiál mezitím došel', 'hammer', -1);
      return false;
    }
    if (!odpracuj(this, this.minutStanice(l), z)) return false;
    misto();
    this.c.stations[id] = l + 1;
    stat('postaveno');
    if (id === 'generator' && !l) this.c.benz = NADRZ;
    // každý stupeň paland je jedna skutečná palanda v bytě; na ostatním vybavení přibudou další kusy
    if (id === 'palanda') dorovnejPalandy(this);
    this.rebuild();
    this.xp(25 + l * 25);
    this.checkGoals();
    this.save();
    this.ui.hud();
    return true;
  }
  /** Stojí hráč na patře, kde má vlastní byt? */
  mojePatro() {
    const F = this.floor;
    return !!F && F.flats.some(q => this.c.own.includes(fk(F.b.id, F.sec, F.f, q.n)));
  }
  /** Postaví stanici na místo, které jí našel. */
  placeStation(id: string): boolean {
    const f = this.mistoStanice(id);
    f?.();
    return !!f;
  }
  /** Najde stanici místo: nejdřív v bytě, kde hráč stojí, pak ve vedlejším na stejném patře. Zapíše ho, až se zavolá, co vrátila. */
  mistoStanice(id: string): (() => void) | null {
    const F = this.floor!,
      prop = STATIONS.find(s => s.id === id)!.prop,
      tu = this.room()?.flat,
      z = this.zaklad(id);
    if (z)
      return () => {
        const L = (this.c.puts[z.k] ||= F.puts.filter(q => F.rooms[q.room].flat === F.rooms[z.p.room].flat).map(q => ({ ...q }))),
          i = L.findIndex(q => q.k === z.p.k && Math.abs(q.x - z.p.x) < 0.1 && Math.abs(q.z - z.p.z) < 0.1),
          p = i >= 0 && L.splice(i, 1)[0];
        // stanice je v seznamu nábytku vždycky ta poslední svého druhu; opravená už není rozbitá a co bylo v zásuvkách, tam zůstalo
        if (p) {
          delete p.broken;
          if ((PROPS[p.k] as { box?: string }).box && !this.c.boxes[klicZasuvek(z.k, p)]) p.plny = 1;
          L.push(p);
        }
        (this.c.stan ||= {})[id] = z.k;
      };
    const rs = F.rooms
      .filter(r => this.c.own.includes(fk(F.b.id, F.sec, F.f, r.flat)) && r.type !== 'koupelna' && r.type !== 'schody')
      .sort((a, b) => +(b.flat === tu) - +(a.flat === tu) || b.cells.length - a.cells.length);
    for (const r of rs) {
      const p = F.place(r, prop as any, { walls: 'NW', on: true }) || F.place(r, prop as any, { on: true });
      if (p)
        return () => {
          const k = fk(F.b.id, F.sec, F.f, r.flat);
          (this.c.puts[k] ||= F.puts.filter(q => F.rooms[q.room].flat === r.flat && q !== p).map(q => ({ ...q }))).push({ ...p });
          (this.c.stan ||= {})[id] = k;
          // nová stanice má zásuvky prázdné, i kdyby na jejím místě dřív stála cizí skříň
          if ((PROPS[p.k] as { box?: string }).box) this.c.boxes[klicZasuvek(k, p)] = [];
        };
    }
    return null;
  }
  /** Přenese stanici z bytu, kde stojí, do toho, kde je hráč. */
  async premisti(id: string) {
    const c = this.c,
      st = STATIONS.find(s => s.id === id)!,
      od = kdeStoji(c, id);
    if (!od || !this.isHome() || vTomhle(this, id)) return false;
    const F = this.floor,
      misto = this.mistoStanice(id);
    if (!misto) {
      this.ui.toast('Není ji kam dát. Rozeber nějaký nábytek', 'hammer', -1);
      return false;
    }
    this.lock = true;
    this.me.play('search');
    audio.sfx('build');
    const cele = await this.ui.busy(1500, st.cs);
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno' || this.floor !== F) {
      if (this.floor === F) this.rebuild();
      return false;
    }
    if (!odpracuj(this, 60)) return false;
    const i = (c.puts[od] || []).findLastIndex(q => q.k === st.prop),
      stara = i >= 0 ? vemKus(c, od, i) : null;
    misto();
    // co v ní bylo, stěhuje se s ní
    const k = kdeStoji(c, id)!,
      p = c.puts[k].findLast(q => q.k === st.prop)!;
    if (stara && (PROPS[p.k] as { box?: string }).box) {
      const sem = klicZasuvek(k, p);
      if (stara.obsah?.length) for (const s of stara.obsah) add((c.boxes[sem] ||= []), s);
      else if (stara.plny && !c.boxes[sem]?.length) (delete c.boxes[sem], (p.plny = 1));
    }
    S.nrg = clamp(S.nrg - 8, 0, 100);
    this.rebuild();
    this.ui.toast(st.cs + ': přestěhováno', st.ic, 1);
    this.save();
    this.ui.hud();
    return true;
  }
  upCost(s: St): [string, number][] {
    const q = (s.q || 0) + 1;
    return [
      ['soucastky', q * 2],
      ['izolepa', Math.ceil(q / 2)],
      ...((it(s).cat === 'odev' ? [['latka', q * 2], ...(q > 2 ? [['kuze', q - 1]] : [])] : [['hrebiky', q], ...(q > 2 ? [['ocel', q]] : [])]) as [
        string,
        number
      ][])
    ];
  }
  /** Nejlepší jakost, na jakou tu jde věc zdokonalit. Ze Západu se nic nevyrobí, to se musí najít. */
  stropDilny() {
    // s Pojízdnou dílnou kdekoliv, stejně jako výroba
    return Math.min(3, uroven(this, 'ponk') * 2 - 2);
  }
  /** Na deficit a na import padne na díly ještě druhý kus, jehož díly sednou, aspoň tak dobrý jako ten první. Všechny takové, nejhorší první. */
  kNaDilum(s: St): St[] {
    const q = s.q || 0,
      sedne = dilySednou(ITEMS[s.i]);
    return (this.isHome() ? [...S.inv, ...S.store] : [...S.inv])
      .filter(x => x !== s && sedne(ITEMS[x.i]) && (x.q || 0) >= q && !x.jm && !x.up?.length && !x.mt?.length && !jeZam(x))
      .sort((a, b) => horsi(a, b) || val(a) - val(b));
  }
  /** Který z nich se vezme sám. O dva stupně lepší kus je škoda: ten si hráč musí vybrat. */
  naDily(s: St): St | undefined {
    return this.kNaDilum(s).find(x => (x.q || 0) <= (s.q || 0) + 1);
  }
  upgrade(s: St, dil = this.naDily(s)) {
    const q = s.q || 0;
    if (!q) dil = undefined;
    if (this.poSmrti() || !maHo(s) || q >= this.stropDilny() || (q > 0 && !(dil && this.kNaDilum(s).includes(dil)))) return false;
    const stul = dil ? dohromady(naStole(kdeLezi(s), s), naStole(kdeLezi(dil), dil)) : naStole(kdeLezi(s), s);
    if (!odpracuj(this, ZDOK_MIN, dohromady(stul, stranou(this.isHome() ? [S.store, S.inv] : [S.inv], this.upCost(s))))) return false;
    // starší kusy se ke svému kraji znají podle bonusů: než se změní, zapíše se, odkud jsou
    if (!s.kr && !s.jm) s.kr = krajVeci(s);
    if (dil) {
      for (const L of [S.inv, S.store]) if (L.includes(dil)) L.splice(L.indexOf(dil), 1);
      // co bylo v zásobníku, to se nezahodí
      if (dil.z! > 0 && it(dil).ammo) add(S.inv, { i: it(dil).ammo!, n: dil.z! });
    }
    s.q = q + 1;
    s.m = (s.m || []).map(e => [e[0], Math.round(e[1] * 1.25)] as any);
    pridejBonus(s);
    audio.sfx('build');
    audio.sfx('loot_rare');
    this.dress();
    this.xp(20);
    return true;
  }
  /** Z čeho se staví to, co chce úkol; do jeho vysvětlivky, ať je hned vidět, co chybí. */
  naUkol(id: string): [string, number][] {
    const doma = ({ kamna: 'kamna', dilna: 'ponk', radio: 'vysilacka' } as Record<string, string>)[id];
    if (id === 'okno') return cenaDalsi(this, 'el');
    if (id === 'topeni') return cenaDalsi(this, 'top');
    if (doma) {
      const c = S.cities[domov()] || this.c;
      // kamna už stojí: teď chtějí jen přiložit
      if (c.stations[doma]) return id === 'kamna' && !paliva().some(q => q[1] > 0) ? [['drevo', 1]] : [];
      return this.cenaStanice(doma, c) || [];
    }
    if (id === 'vrak') {
      const m = this.yard?.y.m.find(m => m.kv && m.hp <= 0);
      return m ? this.yard!.fixCost(m) : [];
    }
    // co už na dvoře stojí, na to se materiál nepočítá: kulomet pak chce jen nabít
    return ['pec', 'kreslirna', 'ustav', 'kulomet'].includes(id) && !this.yard?.y.m.some(m => m.k === id) ? cenaStroje(id as Stavba) : [];
  }
  /** Co z toho hráč ještě nemá a kolik. Počítá se i domácí sklad, ať stojí kdekoliv. */
  chybiNa(id: string): [string, number][] {
    return this.naUkol(id)
      .map(([i, n]) => [i, n - this.count(i)] as [string, number])
      .filter(q => q[1] > 0);
  }
  /** Kořist skříně. Co hráč shání na úkol, to se po pár marných skříních najde, ale jen tam, kde to opravdu bývá. */
  roll(b: Box): St[] {
    const o = super.roll(b),
      M = (S.marne ||= {});
    for (const i of new Set(this.goals().flatMap(g => this.chybiNa(g.id).map(q => q[0])))) {
      const L = lezi(i);
      if (ITEMS[i].q > 1 || ITEMS[i].val > 20 || !L.some(x => x[0] === b.tbl && x[1] > L[0][1] * 0.25)) continue;
      M[i] = (M[i] || 0) + 1;
      const nasel = o.some(s => s.i === i);
      if (!nasel && !R.ch((M[i] - 1) * 0.25)) continue;
      delete M[i];
      if (nasel) continue;
      add(o, mk(i, 1));
      break;
    }
    return o;
  }
  /** Co stojí zabydlet se v místě, kde hráč ještě nic nemá. Platí se i z vozů, které stojí před domem. */
  flatCost(): [string, number][] {
    return cenaBytu();
  }
  mamNaByt() {
    return dost(zKterych(), this.flatCost());
  }
  /** Ložiska na dosah vchodu: u kterých by se vešlo rypadlo, kdyby tu hráč bydlel nebo vchod ovládl. Druh → kolik jich je a jak bohatá. */
  haldyU(b: number, sec: number, dum = false): { k: Lozisko; n: number; q: number }[] {
    const e = this.city.entries.find(e => e.b === b && e.sec === sec),
      o = new Map<Lozisko, { k: Lozisko; n: number; q: number }>();
    if (e)
      for (const h of this.city.heaps) {
        if (!mistoProRypadlo(this.city, h, dosahDveri(this.city, e, dum))) continue;
        const k = h.k as Lozisko,
          x = o.get(k) || { k, n: 0, q: 0 };
        x.n++;
        x.q = Math.max(x.q, h.q || 1);
        o.set(k, x);
      }
    return [...o.values()];
  }
  /** Byt, kde se hráč může zabydlet: jeden v každém místě. O ostatní se postarají ti, kdo přijdou. */
  canSettle(b: number, sec: number, f: number, n: number) {
    const k = fk(b, sec, f, n),
      c = this.c,
      F = this.floor;
    if (c.own.includes(k) || !F || maDomov(c)) return '';
    const B = this.city.blds[b];
    if (f < 0 || !(obytny(B) || jeDum(B)) || !F.flat(n)) return 'Tady se bydlet nedá';
    if (F.flat(n)?.brick) return 'Zazděno';
    if (this.units.some(u => u.npc && !u.npc.hired && F.room(u.x, u.z)?.flat === n)) return 'Někdo tu bydlí';
    if (this.units.some(u => u.side === 'zly' && u.st !== 'mrtvy' && F.room(u.x, u.z)?.flat === n)) return 'Někdo tu je';
    return 'ok';
  }
  async settle(n: number) {
    const F = this.floor!,
      k = fk(F.b.id, F.sec, F.f, n),
      c = this.flatCost();
    if (this.canSettle(F.b.id, F.sec, F.f, n) !== 'ok' || !this.mamNaByt()) return false;
    this.lock = true;
    this.me.play('search');
    audio.sfx('build');
    const cele = await this.ui.busy(2000, 'Svítím');
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno') return false;
    // platí se až ve chvíli, kdy se rozsvítí: zavřená hra uprostřed nic nevezme
    if (this.floor !== F || this.canSettle(F.b.id, F.sec, F.f, n) !== 'ok') return false;
    const z = stranou(zKterych(), c);
    if (!z) {
      this.ui.toast('Materiál mezitím došel', 'hammer', -1);
      return false;
    }
    if (!odpracuj(this, 90, z)) return false;
    this.c.base = { b: F.b.id, sec: F.sec, floor: F.f, flat: n };
    this.c.own.push(k);
    this.vyridUkoly();
    stat('rozsviceno');
    this.c.dead[k] = 1;
    zaridDomov(F, n, this.c);
    this.c.puts[k] = F.puts.filter(p => F.rooms[p.room].flat === n).map(p => ({ ...p, on: p.k !== 'televize' }));
    this.rebuild();
    this.yard.setZone();
    this.yv.relight = true;
    audio.sfx('light_on');
    noveMisto(this.c);
    prepocti(this);
    this.ui.banner(this.c.id === domov() ? 'Nový domov' : 'Nová osada', misto(this.c.id)?.cs || '');
    this.xp(40);
    this.lit();
    this.music();
    this.checkGoals();
    this.save();
    return true;
  }
  /** Vchod patří hráči, a to hned. `rec` = co u toho domovník řekl, zůstane v okně k přečtení; `za` = kdy nejdřív se okno ukáže. */
  capture(b: number, sec: number, rec = '', za = 1100) {
    const h = this.house(b, sec);
    if (h.mine) return;
    h.mine = true;
    h.klid = 100;
    h.rules = [];
    prepocti(this);
    stat('domy');
    audio.sfx('light_on');
    this.lit();
    this.xp(80);
    this.yard.setZone();
    this.vyridUkoly();
    splnenoMoc(this, 'dum', hk(b, sec));
    const B = this.city.blds[b];
    (this.c.prav ||= []).push([hk(b, sec), rec]);
    this.nabidniPravidla(za);
    const da = coDa(ucelDomu(B), this.c);
    if (da) this.ui.toast(`${jmenoDomu(B)}: ${da}`, ikonaDomu(B), 1);
    this.checkGoals();
    this.save();
  }
  private pravT: any = 0;
  /** Co bude ve vchodě platit, se hra zeptá, až má hráč klid: nepřebije jiné okno a otázka přežije i zavření hry. */
  nabidniPravidla(za = 1100) {
    clearTimeout(this.pravT);
    const c = this.c;
    if (!c.prav?.length) return void delete c.prav;
    this.pravT = setTimeout(() => {
      if (this.c !== c || this.mode === 'konec') return;
      const q = c.prav?.[0];
      if (!q) return;
      if (!c.houses[q[0]]?.mine || c.houses[q[0]].my) {
        c.prav!.shift();
        return this.nabidniPravidla(0);
      }
      if (this.ui.cur || this.lock || this.mode !== 'volno' || this.rd || this.ui.st.on || this.ui.zar?.on) return this.nabidniPravidla(500);
      this.ui.captured(q[0], false, q[1]);
    }, za);
  }
  /** Domovník je pryč, a vchod přitom nikomu nepatří: hráč omdlel hned po něm, nebo hru zavřel v půlce. Vchod je jeho. */
  dedictvi() {
    if (this.mode === 'konec') return;
    for (const k in this.c.dead) {
      if (!k.endsWith(':d')) continue;
      const [b, s, f] = k.split('/').map(Number),
        B = this.city.blds[b];
      if (!B || B.vez != null || this.c.houses[hk(b, s)]?.mine) continue;
      // u domu domovník, u kina, dolu nebo úřadu ten, kdo ho drží; pán kraje má vlastní konec
      if (obytny(B) || (SPRAVCI[B.kind] && f === cilPatro(B, s) && this.c.sef !== hk(b, s))) this.capture(b, s);
    }
    this.nabidniPravidla(2500);
  }
  myRule(k: string, id: string) {
    // okno mohlo počkat přes prohru a hráč už stojí v jiném městě
    if (this.c.houses[k]) this.c.houses[k].my = id;
    if (this.c.prav) {
      this.c.prav = this.c.prav.filter(q => q[0] !== k);
      this.nabidniPravidla(900);
    }
    this.save();
    this.ui.hud();
  }
  // ——— den a noc ———
  /** Čekání po hodinách. Přeruší ho hlad, žízeň, zima, nájezd nebo cizí kroky; vrátí, kolik hodin uteklo a proč konec. */
  pockej(h: number, lehne = false): [number, string] {
    const g = this;
    // prettier-ignore
    return naraz(this.pockejPo(h, lehne, function* (m, o) { g.pass(m, o); }));
  }
  /** Totéž, ale obraz se při tom nezastaví. */
  async pockejKlidne(h: number, lehne = false): Promise<[number, string]> {
    if (!PO.smi()) return this.pockej(h, lehne);
    const l = this.lock;
    this.lock = true;
    try {
      return await klidne(this.pockejPo(h, lehne));
    } finally {
      this.lock = l;
    }
  }
  private *pockejPo(h: number, lehne: boolean, pass = (m: number, o: CasO): Kousky => this.passPo(m, o)): Kousky<[number, string]> {
    /** kdo si lehne, odpočine si jako ve vlastní posteli */
    const spi = lehne && this.isHome() && !neusnes(this);
    const chybi = () => this.chybiMi([S.food, S.water, S.warm]);
    let n = 0;
    while (n < h - 0.01) {
      // vlak už je na místě a brzdí: dokud nezastaví, čekat nejde
      if (jedeVlak() && S.t >= vzbudit(this)) return [n, 'vlak brzdí'];
      // skončí se ve chvíli, kdy něco začne docházet, ne až s koncem hodiny. Kdo se dal do čekání už žíznivý, vydrží nejdéle do nuly
      const dojde = this.krokCekani([S.food, S.water, S.warm]);
      if (dojde < 0.5 && chybi()) return [n, chybi()];
      // čeká se přesně do chvíle, kdy venku ztichne, ne až o hodinu déle
      const at = vzbudit(this),
        k = Math.min(1, h - n, Math.max(1, Math.floor(dojde)) / 60, at > S.t ? Math.max(1 / 60, (at - S.t) / 60) : 1);
      yield* pass(k * 60, { rest: true });
      yield;
      n += k;
      if (this.poSmrti()) return [n, ''];
      S.nrg = clamp(S.nrg + (spi ? SPANEK : 7) * (stranka('spi') ? 2 : 1) * k, 0, 100);
      if (at && S.t >= at) return [n, naVlaku() ? (jedeVlak() ? 'vlak brzdí' : 'někdo jde po kolejích') : 'venku je najednou ticho'];
      const kdo = this.hrozi();
      if (kdo) return [n, 'je tu ' + (kdo.name || kdo.foe!.cs)];
      if (chybi() && n < h - 0.01) return [n, chybi()];
    }
    return [n, ''];
  }
  /** Kolik zdraví přidá `h` hodin spánku v bezpečí, když doma stojí ošetřovna `lek`. Okno Čas s tím počítá stejně. */
  zaSpanek(h: number, lek: number) {
    return Math.min(1, h / 5) * maxHp() * (0.13 + lek * 0.2) * hojeniV() * (darPodz('klaster') ? 1.5 : 1);
  }
  async sleep(h = 8) {
    if (this.mode !== 'volno' || this.rd) return;
    if (neusnes(this)) return this.ui.toast('Teď se usnout nedá. Venku je moc ticho', 'moon');
    const doma = this.isHome(),
      safe = doma || (this.vKostele() && prizen('verici') >= 2),
      at = vzbudit(this),
      end = S.t + h * 60;
    // vlak už brzdí: než zastaví, usnout se nestihne
    if (naVlaku() && at && at <= S.t) return this.ui.toast('Vlak brzdí, teď se neusne', 'train');
    let wake = doma && at > S.t && at < end ? at : 0;
    if (wake) h = (wake - S.t) / 60;
    this.sleeping = !wake;
    this.usnul = true;
    this.lock = true;
    audio.sfx('sleep');
    await this.dim(1, 500);
    const pytel = !safe && (has(S.inv, 'spacak') > 0 || S.a.vyd >= 8),
      jak = { rest: true, fire: safe && !doma, pytel };
    let zbyva = h,
      naspal = 0;
    // kdo se ze spaní neprobudí, ten už nic nedospí ani se nevyléčí
    const konec = () => {
      if (!this.poSmrti()) return false;
      this.sleeping = this.usnul = false;
      void this.dim(0, 700);
      return true;
    };
    if (safe) {
      stat('spal');
      // noční příhody jen v noci: kdo si zdřímne odpoledne, má klid
      if (!naVlaku() && (hour() >= 19 || hour() < 4) && h > 2 && (!S.stats.snil || R.ch(0.3))) {
        await wait(350);
        const v = vyber(this, 'noc');
        if (v) {
          stat('snil');
          // noční příhoda probudí uprostřed noci, ne hned po ulehnutí
          const k = h * R.f(0.3, 0.6);
          await this.passKlidne(k * 60, jak);
          if (konec()) return;
          naspal = k;
          this.ui.hud();
          await this.ui.situace(v, 'noc');
          if (konec()) return;
          // příhoda mohla zabrat hodiny: vstává se pořád ve stejnou chvíli a planý poplach, který mezitím přešel, už nebudí
          if (wake && S.t >= wake && !(this.yard?.live() && this.raidAt())) {
            wake = 0;
            this.sleeping = true;
          }
          zbyva = Math.max(0, ((wake || end) - S.t) / 60);
        }
        this.lock = true;
      }
    }
    const kam = tady(this, 'kamna'),
      lek = doma ? tady(this, 'lekar') : 0;
    // spánek přes poledne: odpoledne už patří k další noci a její návštěva spáče vzbudí, i když si lehl ještě dopoledne
    const dopol = (nocT() + 1) * 1440 + 720 - S.t;
    if (dopol > 0 && zbyva * 60 > dopol) {
      await this.passKlidne(dopol, jak);
      if (konec()) return;
      naspal += dopol / 60;
      zbyva -= dopol / 60;
      const v = doma ? vzbudit(this) : 0;
      if (v > S.t && v < end) {
        wake = v;
        zbyva = (v - S.t) / 60;
        this.sleeping = false;
      }
    }
    await this.passKlidne(zbyva * 60, jak);
    if (konec()) return;
    if (kam && jeTreba(this) && !jdeTopit(this, paliva()))
      this.ui.toast(jenZasilka() ? 'Kamna vyhasla. Zbyl jen náklad na zakázku' : 'Kamna vyhasla. Chybí dřevo nebo uhlí', 'fire', -1);
    this.sleeping = this.usnul = false;
    S.nrg = clamp(S.nrg + (naspal + zbyva) * (safe ? SPANEK : pytel ? 11 : 9) * (stranka('spi') ? 2 : 1), 0, 100);
    // zdraví přibývá za naspaný čas: po pěti hodinách celá dávka, dvě půlhodiny dají stejně jako jedna hodina
    if (safe) S.hp = clamp(S.hp + this.zaSpanek(naspal + zbyva, lek), 0, maxHp());
    const ut = zUtulna(this);
    if (ut && naspal + zbyva >= 4) dejUc('doma', 960, ut);
    this.lock = false;
    void this.dim(0, 700);
    if (!safe && R.ch(stranka('chrape') ? 0.7 : 0.3)) this.vzbudi();
    this.look2();
    this.moodNow(0.2);
    this.save();
    this.ui.hud();
    if (doma && !wake) zaspal(this);
    this.ranoTed(!wake);
    if (wake && naVlaku()) {
      const j = jedeVlak();
      if (j) S.t >= j.t1 - 0.01 ? this.ui.toast('Vlak dojíždí do stanice', 'train') : this.ui.toast('Vlak brzdí. Něco je na trati', 'train', -1);
      return;
    }
    if (wake) {
      this.nap = end;
      this.ui.toast('Něco tě vzbudilo', 'moon', -1);
      this.watch();
    }
  }
  /** Do kdy chtěl spát, když ho něco přerušilo. */ nap = 0;
  live() {
    // vyběhl ven: na dospání už nedojde
    this.nap = 0;
    return super.live();
  }
  /** Zase klid: kdo se kvůli tomu vzbudil, ten se dospí. */
  dospi() {
    const h = (this.nap - S.t) / 60;
    this.nap = 0;
    if (h > 0.5 && this.isHome()) setTimeout(() => this.sleep(h), 900);
  }
  // ——— noc: páni krajů, tma na okraji světla a neklid ———
  predNoci(t: Tah) {
    predNoci(this, t);
  }
  zVlaku() {
    vystup(this);
  }
  tikVlak(dt: number) {
    tikVlak(this, dt);
  }
  prijeli(pozde: boolean) {
    void prijeli(this, pozde);
  }
  nocniKrok() {
    if (this.mode === 'konec' || !this.me) return;
    denPanu();
    krokStani(this);
    krokVanice(this);
    if (this.mode === 'volno' && !this.lock && !this.ui.cur) {
      srovnejSvetla(this);
      this.srovnejPatro();
      this.srovnejHaly();
    }
    // na kolejích tma nikoho nedohoní
    if (naVlaku() || !smiNoc()) return;
    krokTmy(this);
    zDalky(this);
    krokNeklidu(this);
    krokPana(this);
  }
  async warmUp() {
    if (S.warm > 96) return this.ui.toast('Zima ti není', 'fire', -1);
    // u cizího ohně se nepřikládá, u svých kamen ano
    if (!this.fireNear() && !zatop(this))
      return this.ui.toast(
        !tady(this, 'kamna') && this.c.stations.kamna ? 'Kamna stojí: ' + kdeCs(this, 'kamna') : 'Není čím topit. Chce to dřevo nebo uhlí',
        'fire',
        -1
      );
    this.lock = true;
    const o = uOhne(this);
    if (o) this.me.face(Math.floor(o.x), Math.floor(o.z));
    this.me.play(o ? 'hreje' : 'sit');
    audio.sfx('breath');
    const cele = await this.ui.busy(1300, 'Ohřívám se');
    this.lock = false;
    this.me.play('idle');
    if (cele === false || this.mode !== 'volno') return;
    this.pass(20, { fire: true, rest: true });
  }
  *newDayPo(): Kousky {
    denTela();
    const c = this.c,
      N: string[] = [],
      bezel = this.power() > 1,
      jede = dolej(c),
      P = this.power(),
      out = new Map<string, number>(),
      get = (i: string, n = 1) => {
        pribude(S.store, i, n, 10);
        out.set(i, (out.get(i) || 0) + zKrabic(i, n));
      };
    if (bezel && !jede && jeDomov(c)) N.push('Generátor stojí. Došel benzín');
    const jineOb = predzvest();
    if (jineOb) N.push(jineOb);
    const b = zTruhliku(c, P);
    if (b) get('brambory', b);
    denStavby(N);
    vynosDomu(this, c, get, N, dayN());
    denSvazu(this, N);
    denTras(this, N);
    // co dnes přijede po rádiu, z osad a z ostatních dvorů, to leží ve skladu dřív, než se doma jí a topí
    denPraci(this, N);
    yield* denDvoruPo(this, N);
    denDluhu(this, N);
    const zeSkleniku = sklizenVeVlaku(N, get);
    denDoma(this, N, get);
    denDomova(this, N, get);
    poSnidani(zeSkleniku);
    // krám si bere ze skladu, až se doma najedli
    denKram(N);
    denLidi(this, N);
    rano(this, N, get);
    vUkolech.den(this);
    denPoruch(this, N);
    denPrespolnich(this, N);
    denKrajove(this, N);
    denNormy(this, N);
    denVyprav(this, N);
    denUmeni(this, N, get);
    denRoku(N);
    denMoci(this, N);
    denZdi(N);
    denNoci(this, N);
    denTvare(this, N);
    denHlasu(N);
    denVanice(N);
    denVysilani(this, N);
    denVztahu(this);
    denVydani(this, N);
    N.push(...ohlas(this));
    ranoVeVlaku();
    // co se přes noc změnilo, je ráno z okna vidět
    if (jineObdobi(this.city) && this.floor) this.prekresli();
    if (svolaniObchodnici(c) && !S.stats.svolani) {
      S.stats.svolani = 1;
      N.push('Vysílání slyšeli i obchodníci. Ve dne na tebe čekají před domem.');
    }
    const plne = (jeDomov(c) && this.yard?.novePlne()) || [];
    for (const [svuj, t] of [
      [false, 'Sklad je plný'],
      [true, 'Strop, který máš nastavený ve skladu, je dosažen']
    ] as const) {
      const L = plne.filter(i => this.yard.svujStrop(i) === svuj);
      if (L.length) N.push(`${t}: ${L.map(i => it(i).cs.toLowerCase()).join(', ')}. Další se nevejde`);
    }
    if (out.size)
      N.unshift(
        [...out]
          .sort((a, b) => it(b[0]).val * b[1] - it(a[0]).val * a[1])
          .map(([i, n]) => `+${n} ${it(i).cs}`)
          .join(', ')
      );
    this.srovnejUkoly();
    N.push(...this.vzkazy.splice(0));
    c.day = dayN();
    if (N.length) c.news = N;
    // včerejší noviny nikdo nečetl: co je v obou, se sečte
    const Q = ceka();
    Q.r = srovnej([...(Q.r || []), ...N]);
    Q.dni++;
  }
  /** Co se stalo přes noc, řekne se až ráno, ne minutu po půlnoci. @param vstal právě se probudil: zprávy nečekají na šestou */
  ranoTed(vstal = false) {
    const Q = ceka(),
      N = Q.r || (Q.noc.length ? [] : null);
    // cestou ho nezdržuje: počká, až dojde a udělá, pro co šel
    if (!vstal && (this.me.path.length || this.goalAct)) return;
    if (!N || this.sleeping || hour() < (vstal ? 3 : 6) || this.mode !== 'volno' || this.lock || this.rd || this.F || this.ui.cur || !oddech())
      return;
    // za hlasem ve tmě se noviny nečtou: počkají, až bude vyřešený, nebo na příští město
    const h = hlasMista(S.city);
    if (h && !S.hl?.h[h] && !jeDomov(this.c)) return;
    Q.r = null;
    // co přišlo v noci, patří na první řádek
    const noc = [...new Set(Q.noc.splice(0))],
      dni = Q.dni;
    Q.dni = 0;
    if (N.length || noc.length) this.ui.news([...noc, ...N], 'Den ' + dayN(), { noc: noc.length, dni });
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
    // kdo přišel už včera a pořád tu stojí, ten neklepe podruhé
    const d = this.isHome() && diky(this.units.flatMap(u => (u.st !== 'mrtvy' && u.npc?.c ? [u.npc.c.id] : [])));
    if (d) {
      // je to pořád on: má svoji povahu, svůj ranec, a co s ním hráč dnes už dělal, to platí i tady
      const n = zClovek('dik' + Math.floor(S.t), d.c, hash(d.c.id));
      Object.assign(n, {
        known: true,
        line: d.u.zle ? 'Tak co? Našla se nějaká stopa?' : veta('Doufám, že nebudím. Je to hotové, slyšel{|a} jsem.', d.c.f)
      });
      const p = this.uDveri();
      if (p) {
        this.npc(n, p, this.units, this.me.y);
        this.jednou();
        this.look2();
        this.ui.toast(`${d.c.name.split(' ')[0]} klepe. Pouštíš ${d.c.f ? 'ji' : 'ho'} dál`, 'door', 1);
        return;
      }
    }
    if (this.isHome() && this.c.crew.length + S.parta.length)
      this.prihoda(R.ch(0.6) ? 'parta' : R.ch(0.5) ? 'mesto' : 'dvur', dayN() > 2 ? 0.5 : 0, 1200);
    else if (dayN() > 3) this.prihoda('mesto', 0.22, 1200);
  }
  /** Parťáci se převlékli, někdo přibyl nebo zůstal doma. */
  oblecParty() {
    const kde = new Map<string, P2>();
    for (const u of [...this.druzi])
      if (!S.parta.includes(u.crew!)) {
        kde.set(u.crew!.id, [u.x, u.z]);
        this.pustDruha(u);
      }
    for (const u of this.druzi) u.a.setLook(podobaParty(u.crew!));
    srovnejDvur(this);
    druzinaSem(this);
    const novi = this.domaci(undefined, kde);
    if (this.floor && novi.length) usadDoma(this, this.floor, novi);
    this.look2();
  }
  /** Volné místo pár kroků od hráče. */
  /** Místo co nejblíž domovním dveřím, kam je z postele vidět: tam zůstane stát ranní návštěva. */
  private uDveri(): P2 | null {
    const F = this.floor,
      d = F?.lvl.doors.find(d => d.kind === 'byt' && d.flat === this.c.base.flat),
      ja: P2 = [this.me.x, this.me.z];
    if (!F || !d) return F ? this.volnePole(3) : null;
    let p: P2 | null = null,
      q = 1e9;
    for (let z = ja[1] - 12; z <= ja[1] + 12; z++)
      for (let x = ja[0] - 12; x <= ja[0] + 12; x++) {
        if (F.room(x, z)?.flat !== d.flat || !F.lvl.free(x, z) || this.occu(x, z) || Math.hypot(x - ja[0], z - ja[1]) < 2) continue;
        const l = Math.abs(Math.hypot(x - d.x, z - d.z) - 1.5);
        if (l < q && F.lvl.los(ja, [x, z])) ((p = [x, z]), (q = l));
      }
    return p || this.volnePole(3);
  }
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
    if (
      this.floor ||
      this.mode !== 'volno' ||
      this.lock ||
      this.rd ||
      // do ticha před nájezdem se nikdo nepřimotá
      jeNapeti() ||
      this.ui.st.on ||
      this.ui.zar?.on ||
      !!this.cam ||
      // na vlastním dvoře se pracuje, příhody počkají za plotem
      (!!this.yard && this.yard.inZone(this.me.x, this.me.z)) ||
      storm() > 0.75 ||
      min > 30 ||
      performance.now() - this.evT < 170000 ||
      S.t < 480
    )
      return;
    if (this.hrozi()) return;
    msta(this);
    this.prihoda('ulice', 0.0045 * min, 300);
  }
  /** Nový člověk do party, zatím bez místa u stolu. */
  novyCrew(c: Clovek | null): Crew {
    const k = c || novyClovek(S.city + '/c' + Math.floor(R() * 1e9), R, this.c.kraj);
    uloz(k);
    // co ví o tomhle městě, to platí tady, ať s hráčem odjede kamkoliv
    if (k.taj) k.tajm ||= S.city;
    k.puv ||= obecM(k.mesto || S.city);
    k.mesto = '';
    const q = zKoho(k);
    // kdo hledal práci, ten ji právě dostal: je to splněná prosba jako každá jiná
    if (k.prani === 'prace') {
      k.prani = k.pn = undefined;
      q.ver = clamp((q.ver ?? 50) + 25, 0, 100);
      pamatuj(k, 'splnil');
      stat('prosby');
    }
    return q;
  }
  /** Parťák, kterého si hráč vybral. Kdo přijde sám, ten jde mezi obyvatele a jméno neříká. */
  recruit(n: Npc, kam = kamNovy()): Crew | null {
    // tentýž člověk se nepřidá podruhé, i kdyby u dveří stál dvakrát
    const uz = n.c && uHrace(n.c.id);
    if (uz) return uz;
    if (n.c?.mrtvy) return null;
    if (!kam) return null;
    const q = this.novyCrew(n.c || null);
    // kdo ještě stůně, jde se k hráči domů vyležet, na cestu zatím nemůže
    if (kam === 'parta' && !zdravy(q) && domov()) {
      kam = 'doma';
      this.ui.toast(`${q.name.split(' ')[0]} ještě stůně, jde k tobě domů`, 'bandage');
    }
    if (kam === 'doma') S.cities[domov()].crew.push(q);
    else {
      S.parta.push(q);
      // s kým hráč zrovna mluví, ten se přidá, až hovor skončí
      if (!this.units.some(u => u.npc?.c?.id === q.id)) druzinaSem(this);
    }
    sparuj();
    stat('parta');
    return q;
  }
  /** Naučí hráče plán. Bez id vybere nějaký, který ještě neumí. */
  naucPlan(id?: string): string {
    const p = dalsiPlan(id);
    if (!p) {
      this.xp(25);
      return '';
    }
    S.plany.push(p);
    zapis('plan', 'Nový plán: ' + jmenoPlanu(p));
    audio.sfx('paper');
    return jmenoPlanu(p);
  }
  /** Čísla města: lidé, jídlo, teplo, proud, strach. */
  cislo(k: Cislo, n: number) {
    const x = cisla(this.c);
    x[k] = clamp(x[k] + n, 0, 100);
  }
  zasobaMesta(zbozi: string, krat: number, mesto?: string) {
    zasobaMesta(zbozi, krat, mesto);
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
            temp() < -20
              ? 'Bude hůř. Kolena mi to říkají.'
              : temp() < 1
                ? 'Obleva? Kolena říkají, že jo.'
                : temp() > 22
                  ? 'V takovém vedru se zkazí i sůl.'
                  : 'Bude pršet. Kolena mi to říkají.',
            'Psi chodí za světlem. A lidi za psy.',
            'Kdo má cigarety, má všechno.',
            this.city.sviti && this.city.typ !== 'objekt'
              ? 'Zase svítí lampy. Děcka jsou venku i po setmění.'
              : this.windows() > 6
                ? 'Mluví se o tvých oknech. Hezky i ošklivě.'
                : 'V noci je tu tma jak v pytli. Někdo by měl rozsvítit.'
          ])
    );
    return R.pick(o.slice(0, 4));
  }
  /** Kdo tu ještě je a jaký je. */
  kdoTuJe(lhar: boolean, mluvi?: Clovek): string {
    const L = Object.values(S.lide).filter(
        c => c !== mluvi && !c.mrtvy && c.mesto === S.city && c.zn.length < c.rysy.length && !this.c.crew.some(q => q.id === c.id)
      ),
      v = this.units.filter(u => u.npc?.c && u.npc.c !== mluvi && !u.npc.hired && !u.npc.gone).map(u => u.npc!.c!),
      c = R.pick(L.concat(v));
    if (!c) return 'Nikdo, za koho bych dal ruku do ohně.';
    const x = lhar ? R.pick(RYS_ID) : R.pick(c.rysy);
    if (!lhar && !c.zn.includes(x)) c.zn.push(x);
    uloz(c);
    return `${c.name}? ${rysJm(x, c.f)[0].toUpperCase() + rysJm(x, c.f).slice(1)}. To ví každý.`;
  }
  // ——— lidé ———
  talk(u: Unit, run = false) {
    const muj = mujClovek(u);
    if (u.st === 'mrtvy' || (!u.npc && !muj) || mluvZac(this as any, u) || mluvKasym(this, u) || mluvVez(this, u) || mluvMetro(this, u)) return;
    // kdo volal z rádia, ten nejdřív řekne, proč
    if (mluviHlas(u)) return void this.act([[u.x, u.z]], true, () => void otevriHlas(this), run);
    // voják, hlídka za nájezdu ani ten, koho právě táhnou pryč, na řeč čas nemá
    if (u.npc?.hired && !muj) return this.ui.float(u.head, R.pick(NEMA_CAS[u.docasny ? 'unos' : 'vojak']), '#f4ead0');
    if (muj && this.rd) return this.ui.float(u.head, R.pick(NEMA_CAS.najezd), '#f4ead0');
    const osloveni = () => {
      // raněný si povídá vleže
      if (!u.stune) vzbud(this, u);
      // kdo hraje nebo jí vsedě, ten kvůli řeči nevstane, jen toho nechá
      if (sedne(u.cin)) u.play('sit');
      else if (u.stune) u.vsiml = true;
      else if (u.cin !== 'sit') {
        u.vsiml = true;
        u.face(this.me.x, this.me.z);
        u.play('talk');
      }
      this.me.face(u.x, u.z);
      audio.sfx('click');
      // „Promluv si se sousedem“ neplní řeč s vlastními
      if (!muj) stat('mluvil');
      this.mode = 'okno';
      this.ui.talk(u);
      setTimeout(() => u.st !== 'mrtvy' && u.klidne(), 1500);
      this.checkGoals();
    };
    // kdo jde s hráčem, ten stojí vedle něj: není kam chodit
    if (muj && this.druzi.includes(u) && u.dist(this.me) < 4) return osloveni();
    // kdo šel kolem, ten na zavolání počká
    if (!u.crew && u.side === 'npc') pockej(u);
    if (!this.act([u.path[0] || [u.x, u.z]], true, osloveni, run) || !muj) return;
    this.volam = u;
    u.path = u.path.slice(0, 1);
  }
  /** Tip od člověka. Lhář si vymýšlí a pozná se to až v bytě. */
  tip(n: { c?: Clovek; trait?: string }): string {
    return this.dejTip(R.w({ zasoby: 46, leky: 20, zbrane: 16, cennosti: 18 }), n.c ? n.c.rysy.includes('lhar') : n.trait === 'lhar');
  }
  /** Zbývá ve městě byt, o kterém by se dalo poradit? */
  maTip(): boolean {
    return this.city.blds.some(obytny) && !!this.volnyByt();
  }
  /** Označí byt, kde má něco být, a vrátí větu s adresou. Prázdná je, když ve městě žádný vhodný není. */
  dejTip(co = 'zasoby', bad = false, /** napřed v tomhle domě */ dum = -1): string {
    const c = this.c;
    // v malém místě nemusí být jediný panelák
    if (!this.city.blds.some(obytny)) return '';
    const k = this.volnyByt(dum);
    if (!k) return '';
    // co je lež, se pozná až na místě
    c.tips.push({ key: k, ic: 'crate', bad: bad || undefined, co });
    const a = adresa(this, k),
      t = chuzeMin(this, k);
    return `${a[0].toUpperCase() + a.slice(1)}${t > 4 ? `, asi ${t} min pěšky` : ''}. ${pryTam(co)}.`;
  }
  /** Dvůr pracoval, zatímco u něj hráč nebyl. Vrátí větu, co přibylo. */
  catchUp(sec: number): string {
    return naraz(this.catchUpPo(sec));
  }
  *catchUpPo(sec: number): Kousky<string> {
    if (!this.yard?.live()) return '';
    const m0 = { ...this.yard.y.made };
    // počasí a roční doba, jaké doopravdy byly, ne zima z výchozího nastavení
    this.okoliDvora();
    if (!(S.t < (this.c.stoji || 0))) yield* this.yard.runPo(Math.min(900, sec), this.yspeed());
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
      c = this.c,
      o: string[] = this.vzkazy.splice(0);
    if (h < 0.4) return o;
    const d = this.catchUp(h * 220);
    if (d) o.push(d);
    if (!c.crew.length) return o;
    for (const q of c.crew) {
      // kdo je na cestě nebo leží, ten doma nic neudělal
      if (!zdravy(q)) continue;
      const n = Math.floor((h / 3) * (praceTed(q, c) === 'hleda' ? 1 + q.lvl * 0.4 : 0.5) * this.power() + R());
      if (n > 0) {
        const i = R.pick(['prkna', 'soucastky', 'drat', 'latka', 'voda', 'chleb', 'cihly', 'zarovka']);
        add(S.store, mk(i, n));
        o.push(`${q.name}: +${n} ${it(i).cs}`);
      }
    }
    return o;
  }
}
export { SAY, MYRULES, hour, save, kgOf, rng, wait };
export type { P2, City, UI };
