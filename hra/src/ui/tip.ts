// Vysvětlivky: jedna plovoucí cedulka pro celé rozhraní. Najede se myší (prstem podržet) a řekne, co to je, kolik to dělá a co s tím.
// Pravidla jsou dole v RULE: [výběr prvku, co o něm říct]. Bere se nejbližší prvek směrem ven, který něco umí říct.
import { cenaPrevleku, vymena, vynika } from './porovnej';
import { STUPNE_B } from '../data/bohatstvi';
import { kOdneseni, minutOdnest, podobaB, pridaUtulna } from '../game/zarid';
import { rozsviceno, naHlidce } from '../game/obyvatele';
import { krestni, primluva } from '../game/vzpominky';
import { doBytu, maDomov, domov, jeOsada } from '../game/svet';
import { MESTO } from '../data/cities';
import { vazne, zatimNe } from '../game/odjinud';
import { koho } from '../data/zbozi';
import { hlidkuji, jedlici, praceTed, zahreje } from '../game/domov';
import { maRys } from '../game/lide';
import { KOL_SPI, VODA } from '../data/boj';
import { uspany } from '../game/umim';
import { popisUVeci } from '../game/uveci';
import { vydaniTu } from '../game/vydani';
import { stavZdravi, lezi, mujClovek, slouziDruhu } from '../game/parta';
import { JOBS } from '../data/rules';
import { rysJm } from '../game/lide';
import { hori, jeTreba, paliva, hreje, radiatory, vydrzi } from '../game/stanice';
import { odkudKratce } from '../data/odkud';
import { JIST, PIT, SAMOVAR, proudTu } from '../game/paluba';
import { naVlaku } from '../game/souprava';
import { odstavene, vlakTady, vypisVag } from '../game/odstavna';
import { radkyVyroby } from './vyrabi';
import { ohni, mn } from '../core/rod';
import type { Ui } from './ui';
import { plnovous } from '../game/tvar';
import { jeFiltr, ochranaKusu } from '../game/vystroj';
import { prinos } from './vycisli';
import { cityS, hodCs, jeZam, prizen, radsiNe, boureCeka, propusti, prehrati, svetloZ, maSvetlo, celovka, nabiti } from '../core/state';
import { bezSverenych, priplatky } from '../game/obchod';
import { S, St, Crew, it, has, kg, maxKg, brzda, maxHp, maxAp, mod, need, temp, pocasi, hour, clamp, val } from '../core/state';
import { Slot, Cat } from '../data/items';
import { UPR } from '../data/dilna';
import { JM, JM_DRUH, LEDOVKA_OD } from '../data/pojmenovane';
import { uziti } from '../data/uziti';
import { jidloZ, prijdesO, ucinkyJidla } from '../game/hrnec';
import { tadyUdela, hroziZle, spravi } from '../game/pouziti';
import { UCINKY } from '../data/ucinky';
import { bod, bodNadpis, hodnota, zdroje } from '../game/bonusy';
import { dalekKrok } from '../game/plizeni';
import { ATTR, BEH_NRG, Attr, FOES, MOD, Mod, MYRULES, PERKS, RULES, STATIONS, TRAIT, Trait, rank, RANKS } from '../data/rules';
import { TAHY } from '../data/najezdy';
import { jmenoPana, panDomova } from '../game/pani';
import { KULOMET, RUCNE, STAVBY, KOPANI, LOZ_CS, jmHaldy } from '../data/vyroba';
import { cenaStroje } from '../game/vliv';
import type { Stavba } from '../data/vyroba';
import { POV, rodem } from '../data/postava';
import { neustoupi, SKILL, KAM as MIR, Part, ranaPesti, ADRENALIN, poKyseline } from '../game/combat';
import { znaJmeno } from '../game/people';
import { hodiny, slunce, obloha, POCASI } from '../game/nebe';
import { TYDEN, denObdobi, doObdobi, zaDni } from '../game/rok';
import { smiVic } from './vchod';
import { bytDomovnika, kdeDomovnik } from '../game/domovnik';
import { delat, delatUvnitr, dlazdice, trvaV } from '../game/venku';
import { AUT } from '../data/auta';
import { radkyKraje, venkuVydrzi } from '../game/pravidla';
import { sklon, volby } from '../core/volby';
import { krajS, obdobi, OBDOBI, dayN } from '../core/state';
import type { Unit } from '../game/units';
import { hk } from '../game/game';
import { bytCs, cile, radkyCilu } from '../game/adresa';
import { predpoved, topiMesto } from '../game/krajove';
import { mas } from './zdroje';
import { vlastnich } from '../game/dvory';
import { kwTady } from './omeste';
import { remesloK } from '../data/remesla';
import { dni, ic, im, facts, stitekQ, U, vw, vh, obr, imK, potrva, vytahni } from './kit';
import { ITEMS } from '../data/items';
import { titul } from '../game/smery';

type Row = [string, string | number, (1 | -1 | 0)?];
/** ic = obrázek vlevo, h = nadpis, p = jedna věta, r = řádky s čísly, d = co s tím. */
interface T {
  ic?: string;
  h: string;
  s?: string;
  p?: string;
  r?: Row[];
  d?: string;
}
type Say = (e: HTMLElement, t: Tip) => T | null;

/** Číslo česky: desetinná čárka a opravdové minus. */
const cs = (v: number) => String(v).replace('.', ',').replace('-', '−'),
  sg = (v: number) => (v > 0 ? '+' : '−') + cs(Math.abs(Math.round(v * 10) / 10));
const cas = (min: number) =>
  !isFinite(min) || min > 5760 ? 'dlouho' : min < 90 ? Math.max(1, Math.round(min)) + ' min' : Math.round(min / 60) + ' h';
/** Předpověď ze sondy: na který den je. */
const DNY3 = ['zítra', 'pozítří', 'za tři dny'];
const hod = (h: number) => hodCs(Math.round(h * 60));
const key = (k: string) => `Klávesa ${k}`;

/** Zhaslé tlačítko bez vlastní cedulky: co chybí, se pozná z ceny vedle něj. */
function zhasle(e: HTMLElement): T | null {
  if (!(e instanceof HTMLButtonElement) || !e.disabled) return null;
  let L: HTMLElement[] = [];
  for (let b = e.parentElement, i = 0; b && !L.length && i < 3; b = b.parentElement, i++) L = [...b.querySelectorAll('.c1.no')] as HTMLElement[];
  const co = L.map(x => {
    const i = (x.querySelector('[data-i]') as HTMLElement)?.dataset.i,
      m = /(\d+)\s*\/\s*(\d+)/.exec(x.textContent || '');
    return i && m ? `${+m[2] - +m[1]}× ${it(i).cs}` : '';
  }).filter(Boolean);
  return co.length ? { h: e.textContent!.trim(), p: `Chybí ${co.join(', ')}.` } : null;
}
export class Tip {
  private e = document.createElement('div');
  private at: HTMLElement | null = null;
  private html = '';
  private wait = 0;
  private warm = 0;
  private tick = 0;
  private x = 0;
  private y = 0;
  private hold = 0;
  private eat = false;
  /** kde se naposledy kliklo: dokud se myš nehne, bublina mlčí, ať nezakryje, co se pod ní otevřelo */ private ticho: [number, number] | null = null;
  free: { t: T; x: number; y: number; bok: boolean; zive?: () => T | null } | null = null;
  constructor(public ui: Ui) {
    this.e.id = 'tip';
    this.e.className = 'dk';
    ui.root.append(this.e);
    const r = ui.root;
    r.addEventListener('pointerover', e => {
      if (e.pointerType === 'mouse' && !this.ticho) this.over(e.target as HTMLElement);
    });
    // poloha se zapíše dřív, než se o ni řekne plátnu pod myší, jinak by cedulka naskočila na minulém místě
    r.addEventListener('pointermove', e => ((this.x = e.clientX), (this.y = e.clientY)), true);
    r.addEventListener('pointermove', e => {
      const o = this.ticho;
      if (!o || e.buttons || Math.hypot(e.clientX - o[0], e.clientY - o[1]) < 5) return;
      this.ticho = null;
      if (e.pointerType === 'mouse') this.over(e.target as HTMLElement);
    });
    r.addEventListener('pointerleave', () => {
      this.ticho = null;
      this.hide();
    });
    // prstem: podržet; ťuknutí po podržení už nic nespustí
    r.addEventListener(
      'pointerdown',
      e => {
        this.x = e.clientX;
        this.y = e.clientY;
        clearTimeout(this.hold);
        this.hide();
        this.ticho = null;
        // po podržení prohlížeč ťuknutí někdy ani nepošle: další dotyk už je nový a platí
        this.eat = false;
        if (e.pointerType === 'mouse') return void (this.ticho = [e.clientX, e.clientY]);
        const t = e.target as HTMLElement;
        this.hold = window.setTimeout(() => {
          if (this.find(t)) {
            this.eat = true;
            this.over(t, 0);
          }
        }, 430);
      },
      true
    );
    for (const k of ['pointerup', 'pointercancel'])
      r.addEventListener(
        k,
        e => {
          clearTimeout(this.hold);
          if ((e as PointerEvent).pointerType !== 'mouse' && this.at) setTimeout(() => this.hide(), 1800);
        },
        true
      );
    r.addEventListener(
      'click',
      e => {
        if (this.eat) {
          this.eat = false;
          e.stopPropagation();
          e.preventDefault();
        }
      },
      true
    );
    addEventListener('keydown', () => this.hide());
    addEventListener('blur', () => this.hide());
    r.addEventListener('wheel', () => this.hide(), { passive: true });
  }
  get G() {
    return this.ui.G;
  }

  /** Najde nejbližší prvek, o kterém je co říct. */
  private find(t: HTMLElement | null): [HTMLElement, T] | null {
    for (let e = t; e && e !== this.ui.root; e = e.parentElement) {
      if (e.title) {
        e.dataset.tt = e.title;
        e.removeAttribute('title');
      } // cedulka prohlížeče by se překrývala s naší
      for (const [q, f] of RULE)
        if (e.matches(q)) {
          let r: T | null = null;
          try {
            r = f(e, this);
          } catch {
            r = null;
          }
          if (r) return [e, r];
        }
      if (e.dataset.tt) return [e, { h: e.dataset.tt }];
      const z = zhasle(e);
      if (z) return [e, z];
    }
    return null;
  }
  private over(t: HTMLElement, ms = performance.now() - this.warm < 450 ? 60 : 300) {
    const r = this.find(t);
    if (r && r[0] === this.at) return;
    clearTimeout(this.wait);
    if (this.at) this.hide();
    if (!r) return;
    this.wait = window.setTimeout(() => {
      const q = r[0].isConnected ? this.find(r[0]) : null;
      if (q) this.show(q[0], q[1]);
    }, ms);
  }
  private show(a: HTMLElement, t: T) {
    this.at = a;
    this.html = this.draw(t);
    this.e.innerHTML = this.html;
    this.e.classList.add('on');
    this.kVeci(a);
  }
  hide() {
    clearTimeout(this.wait);
    if (this.at || this.free) this.warm = performance.now();
    this.at = null;
    this.free = null;
    this.e.classList.remove('on');
  }
  /** Cedulka u myši, pro věci nakreslené na plátně (města na mapě). `zive` ji drží aktuální, dokud svítí. */
  say(t: T | null, x = this.x, y = this.y, bok = false, zive?: () => T | null) {
    if (!t) {
      if (this.free) this.hide();
      return;
    }
    this.at = null;
    this.free = { t, x, y, bok, zive };
    this.html = this.draw(t);
    this.e.innerHTML = this.html;
    this.e.classList.add('on');
    this.kMysi(x, y, bok);
  }
  private kMysi(x: number, y: number, bok: boolean) {
    // v boji stojí stranou, ať nezakrývá, kdo kde stojí
    if (bok) {
      const w = this.e.offsetWidth,
        h = this.e.offsetHeight,
        l = x / U.k > vw() * 0.62;
      this.e.style.transform = `translate(${Math.round(l ? 14 : vw() - w - 14)}px,${Math.round(clamp(vh() * 0.34, 6, vh() - h - 150))}px)`;
    } else this.fit(new DOMRect(x / U.k - 12, y / U.k - 12, 24, 24));
  }
  /** Rozpis zásahu pro cedulku nad soupeřem v boji. */
  sance(u: Unit) {
    return sance(u, this);
  }
  private draw(t: T) {
    return ohni(this.kresba(t));
  }
  private kresba(t: T) {
    return `<h4>${t.ic || ''}<span>${t.h}</span>${t.s && t.s !== t.h ? `<small>${t.s}</small>` : ''}</h4>${t.p ? `<p>${t.p}</p>` : ''}${t.r?.length ? `<dl>${t.r.map(([a, b, q]) => `<dt>${a}</dt><dd class="${q === 1 ? 'ok' : q === -1 ? 'no' : ''}">${b}</dd>`).join('')}</dl>` : ''}${t.d ? `<em>${t.d}</em>` : ''}`;
  }
  /** U nálezů stojí cedulka vedle okénka, ať nezakryje ostatní věci v něm. */
  private kVeci(a: HTMLElement) {
    const o = a.closest('.nal'),
      b = obr(a);
    if (!o) return this.fit(b);
    const k = obr(o),
      w = this.e.offsetWidth,
      h = this.e.offsetHeight,
      x = k.right + 9 + w < vw() - 6 ? k.right + 9 : k.left - 9 - w;
    if (x < 6) return this.fit(b);
    this.e.style.transform = `translate(${Math.round(x)}px,${Math.round(clamp(b.top, 6, vh() - h - 6))}px)`;
  }
  private fit(b: DOMRect) {
    const w = this.e.offsetWidth,
      h = this.e.offsetHeight,
      W = vw(),
      H = vh(),
      g = 9;
    let y = b.bottom + g;
    if (y + h > H - 6) y = b.top - h - g;
    let x = b.left + b.width / 2 - w / 2;
    if (y < 6) {
      y = clamp(b.top + b.height / 2 - h / 2, 6, H - h - 6);
      x = b.right + g;
      if (x + w > W - 6) x = b.left - w - g;
    }
    this.e.style.transform = `translate(${Math.round(clamp(x, 6, W - w - 6))}px,${Math.round(clamp(y, 6, H - h - 6))}px)`;
  }
  /** Rozhraní se překresluje pod rukou: cedulka se drží toho, co je zrovna pod myší, a čísla v ní žijí. */
  frame(dt: number) {
    if ((!this.at && !this.free?.zive) || (this.tick -= dt) > 0) return;
    this.tick = 0.3;
    const F = this.free;
    if (F) {
      const t = F.zive!();
      if (!t) return this.hide();
      const h = this.draw(t);
      if (h !== this.html) {
        this.html = h;
        this.e.innerHTML = h;
        this.kMysi(F.x, F.y, F.bok);
      }
      return;
    }
    let r = this.at.isConnected ? this.find(this.at) : null;
    if (!r) r = this.find(document.elementFromPoint(this.x, this.y) as HTMLElement);
    if (!r) return this.hide();
    this.at = r[0];
    const h = this.draw(r[1]);
    if (h !== this.html) {
      this.html = h;
      this.e.innerHTML = h;
    }
    this.kVeci(this.at);
  }
}

// ——— co o čem říct ———
/** Věc z obrázku: itm() a im() do něj píšou, co to je. */
const stack = (e: HTMLElement): St => ({
  i: e.dataset.i!,
  n: +(e.dataset.n || 1),
  q: +(e.dataset.q || 0),
  m: e.dataset.mody ? JSON.parse(e.dataset.mody) : undefined,
  ...(e.dataset.dal ? JSON.parse(e.dataset.dal) : {})
});
const KAM: Partial<Record<Slot, string>> = {
  zbran: 'zbraň',
  zbran2: 'zbraň',
  hlava: 'na hlavu',
  oblicej: 'na obličej',
  telo: 'na tělo',
  vesta: 'přes kabát',
  nohy: 'na nohy',
  zada: 'na záda',
  svetlo: 'světlo'
};
const vec = (s: St, e: HTMLElement, t: Tip): T => {
  const d = it(s),
    // v okně party platí to, co s věcí svede vybraný člověk
    kid = e.closest<HTMLElement>('[data-komu]')?.dataset.komu,
    komu = kid ? [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)].find(q => q.id === kid) : undefined,
    F = facts(s, komu).filter(f => (f !== d.hint && !/ kg$/.test(f)) || /nosnost/.test(f));
  const r: Row[] = [],
    // v boji: kolik akcí ta věc opravdu stojí, spočítané stejně, jako se pak odečte
    vBoji = t.G?.F && e.dataset.a?.startsWith('q:') ? t.G.F.cenaVeci(s) : 0;
  if (vBoji) r.push([d.hod ? 'hod stojí' : 'stojí', mn(vBoji, 'akci', 'akce', 'akcí'), t.G!.F!.ap < vBoji ? -1 : 0]);
  for (const f of F) {
    const a = f.match(/^(\d+) akc[eí]$/),
      za = f.match(/^(\d+)× za tah$/),
      k = a
        ? ['', 'jedna rána', mn(+a[1], 'akce', 'akce', 'akcí')]
        : za
          ? ['', 'za jeden tah', +za[1] ? mn(+za[1], 'rána', 'rány', 'ran') : 'nestihneš']
          : f.match(/^(.*?)\s+([+−]?[\d–]+.*)$/);
    if (!k) {
      r.push([f, '']);
      continue;
    }
    const o = r.find(x => x[0] === k[1]),
      num = (v: string | number) => parseFloat(String(v).replace('−', '-').replace(',', '.'));
    if (o) {
      const u = k[2].replace(/^[+−]?[\d,]+/, ''),
        v = num(o[1]) + num(k[2]);
      o[1] = (String(o[1])[0] === '+' || v < 0 ? sg(v) : String(Math.round(v * 10) / 10)) + u;
    } else r.push([k[1], k[2], k[2][0] === '−' ? (k[1] === 'záření' ? 1 : -1) : 0]);
  }
  if (d.ammo && komu) r.push(['náboje', 'má vlastní', 1]);
  else if (d.ammo) {
    const u = has(S.inv, d.ammo),
      doma = has(S.store, d.ammo),
      cizi = !!e.closest('.trd');
    r.push(['střílí', ITEMS[d.ammo].cs.toLowerCase()]);
    if (d.mag && !cizi) r.push(['nabito', s.z == null ? (u ? 'nabije se, než začneš střílet' : 'ne') : `${s.z} z ${d.mag}`]);
    r.push(['u sebe máš', u, u || s.z ? 0 : -1]);
    if (doma) r.push(['ve skladu', doma]);
  }
  r.push(['váha', `${cs(Math.round(d.kg * s.n * 100) / 100)} kg${d.slot && d.kg >= 0.2 ? `, na sobě ${cs(Math.round(d.kg * 50) / 100)}` : ''}`]);
  const tr = e.closest('.trd') && t.ui.kup,
    k = e.dataset.k?.[0];
  if (tr && k) r.push([s.n > 1 ? 'dohromady tady' : 'cena tady', cs(Math.round(t.ui.cenaTu(e.dataset.k!) * 10) / 10) + ' ₽']);
  else r.push(['hodnota', Math.round(val(s)) + ' ₽']);
  // výkup platí jen část hodnoty, tak ať je vidět, kolik doopravdy
  const vyk = e.querySelector('.hdn')?.textContent;
  if (vyk && tr && k) s.n > 1 && r.push(['další kus', vyk + ' ₽', k === 'a' || k === 'x' ? 1 : 0]);
  else if (vyk) {
    if (e.closest('[data-of]')) r.push(...priplatky(s));
    const vse = e.querySelector<HTMLElement>('.hdn')!.dataset.vse,
      [n, za] = (vse || '').split('|').map(Number);
    r.push([s.n > 1 ? 'další kus' : 'dají za to', vyk + ' ₽', 1]);
    if (jeZam(s)) r.push(['zamčené', 'odemkneš v batohu', -1]);
    if (za) r.push([n < s.n ? `Shift: ${cs(n)} ks, zbytek si necháváš` : `Shift: všech ${cs(n)}`, cs(Math.round(za * 10) / 10) + ' ₽', 1]);
    else if (vse && n === 0) r.push(['na prodej', 'nic, tolik si necháváš', -1]);
  }
  const own = t.G && !e.closest('.pas') ? has(S.inv, s.i) + has(S.store, s.i) : 0,
    mam = d.slot && !e.closest('.pas') ? t.ui.misto(s, komu) : undefined;
  if (komu && d.slot === 'telo' && maRys(komu, 'zimomrivy'))
    r.push(['v mrazu', zahreje(s) ? 'zahřeje, dělá naplno' : 'nezahřeje', zahreje(s) ? 1 : -1]);
  if (komu && jeZam(s) && mam !== s) r.push(['zamčené', 'odemkneš v batohu', -1]);
  if (komu && s.m?.some(m => d.dmg || m[0] !== 'arm')) r.push(['bonusy', 'využiješ je jen ty']);
  // co na věci s jménem je zvláštního, to neumí každý a neplatí pořád
  if (komu && s.jm && !JM_DRUH.has(s.jm)) r.push(['zvláštnost', 'platí jen u tebe', -1]);
  if (s.jm === 'ledovka') r.push(['teď venku', `${cs(temp())}°, ${temp() <= LEDOVKA_OD ? 'platí' : 'neplatí'}`, temp() <= LEDOVKA_OD ? 1 : -1]);
  if (!komu && mam && mam !== s && e.closest('.btv') && (d.slot !== 'zbran' || (S.eq.zbran && S.eq.zbran2)))
    r.push([S.store.includes(s) ? 'do skladu půjde' : 'do batohu půjde', it(mam).cs]);
  // co převléknutí stojí: váhu nese hráč celou a lidé koukají na celý oděv
  if (!komu && d.slot && d.slot !== 'zbran' && mam !== s && e.closest('.btv')) {
    const c = cenaPrevleku([s], S.store.includes(s) ? S.store : S.inv);
    if (c) r.push(['když si to vezmeš', c, -1]);
  }
  if (!d.slot && !e.closest('.btv,.trd') && own) r.push(['doma i u sebe', own]);
  if (s.o && s.o > 4) r.push(['opotřebení', Math.round(s.o) + ' %', s.o > 45 ? -1 : 0]);
  for (const u of s.up || [])
    r.push(komu && !slouziDruhu(s, u) ? [UPR[u].cs.toLowerCase(), 'platí jen u tebe', -1] : [UPR[u].cs.toLowerCase(), prinos(s, u), 1]);
  // masky chrání podle toho, jak jsou na tom teď: filtr dochází a plnovous pod gumou netěsní
  if (d.slot === 'oblicej') {
    const gp = s.i === 'gp5',
      zb = Math.round(S.filt || 0),
      nove = has(S.inv, 'filtr'),
      jde = jeFiltr();
    r.push(['proti záření', ochranaKusu(s) + ' %', 1]);
    if (gp && plnovous() && jde) r.push(['plnovous netěsní', '−20 %', -1]);
    if (gp) r.push(['filtr', zb > 0 ? `na ${mn(zb, 'minutu', 'minuty', 'minut')}` : nove ? 'vezme se nový' : 'prázdný', jde ? 0 : -1]);
  } else if (d.ochr) r.push(['proti záření', ochranaKusu(s) + ' %', 1]);
  const jidlo = s.i === 'esus' && s.u ? jidloZ(s) : null;
  if (jidlo) for (const [a, b] of ucinkyJidla(jidlo)) r.push([a.toLowerCase(), b, 1]);
  if (jidlo)
    for (const [u, m] of prijdesO(jidlo))
      r.push(['přijdeš o', `${UCINKY[u].cs.toLowerCase()}, ještě ${m < 90 ? Math.max(1, Math.round(m)) + ' min' : Math.round(m / 60) + ' h'}`, -1]);
  const zle = t.G ? hroziZle(t.G, s) : 0;
  if (zle) r.push(['může ti být zle', Math.round(zle * 100) + ' %', -1]);
  if (!e.closest('.pas,.trd')) {
    for (const u of spravi(s)) r.push(['teď spraví', UCINKY[u].cs.toLowerCase(), 1]);
    if (t.G && !t.G.F) r.push(...tadyUdela(t.G, s));
  }
  const U = uziti(s.i).filter((x, _, A) => !A.some(y => y !== x && y.includes(x))),
    kde = odkudKratce(s.i, true),
    z = s.jm || d.slot || jidlo || !maDomov(cityS()) ? undefined : vazne(s.i);
  return {
    ic: `<i class="ti">${imK(s)}</i>`,
    h: d.cs + (s.n > 1 ? ` ×${s.n}` : ''),
    s: (s.jm ? 'má jméno ' : '') + (d.slot ? stitekQ(s) : ''),
    p:
      s.i === 'adrenalin' && vBoji
        ? `Potřebuješ ${mn(vBoji, 'akci', 'akce', 'akcí')}. Po podání budeš mít o ${ADRENALIN - vBoji} víc.`
        : s.jm
          ? cap(JM[s.jm].t) + '.'
          : d.hint
            ? cap(d.hint) + '.'
            : '',
    r: [
      // ve vlastním krámu leží vedle sebe zásoby domácí i ty na cestu
      ...(e.closest('.kxi') && maDomov(cityS()) ? [['vystavíš', k === 's' ? 'ze skladu' : 'z batohu'] as Row] : []),
      ...(e.closest('.kxi') && cizichZ(k === 's' ? S.store : S.inv, s)
        ? [['svěřené, zůstanou', cizichZ(k === 's' ? S.store : S.inv, s) + '×', -1] as Row]
        : []),
      ...r,
      ...(U.length && !jidlo ? [['hodí se', U.slice(0, 3).join(', ')] as [string, string]] : []),
      ...(s.jm || jidlo ? [] : radkyVyroby(s.i)),
      ...(!s.jm && !d.slot && !jidlo && kde ? [['kde vzít', kde] as [string, string]] : []),
      // co se tady nedá vyrobit pořád dokola, protože tu chybí surovina
      ...(z
        ? [
            [
              'natrvalo',
              z.i === s.i ? (zatimNe(s.i) ? 'chce to výzkum, zatím dovozem' : 'jen dovozem, tady nevzniká') : 'chce to dovézt ' + koho(z)
            ] as [string, string]
          ]
        : [])
    ],
    d: d.slot && !e.closest('.vyf,.wp,.pas') ? proti(s, mam, t.ui.lepsi(s, komu), komu) : ''
  };
};
/** Jak si kus stojí proti tomu, co má hráč na sobě: co přidá i co ubere. */
const proti = (s: St, mam: St | undefined, lepsi: boolean, komu?: Crew) => {
  if (!mam) return lepsi ? `▲ nic takového nemá${komu ? '' : 'š'}` : '';
  const v = mam !== s && (lepsi || komu || vynika(s, mam)) ? vymena(s, mam, 4, komu) : '';
  return lepsi ? `▲ lepší než ${it(mam).cs}${v ? ': ' + v : ''}` : v ? `Proti ${it(mam).cs}: ${v}` : '';
};
const metry = (v: number) => cs(Math.round(v * 10) / 10) + ' m';
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const CO: Record<string, [string, string, string]> = {
  food: ['Jídlo', 'Ubývá pořád, spánkem pomaleji.', 'Sněz něco z batohu.'],
  water: ['Voda', 'Ubývá rychleji než jídlo.', 'Napij se. Tavič na dvoře ji dělá ze sněhu.'],
  warm: ['Teplo', 'Rozhoduje oblečení a to, kde stojíš.', 'Ohřej se u ohně, kamen, kotle nebo pece.'],
  nrg: ['Odpočinek', 'Ubývá, dokud jsi vzhůru.', 'Vyspi se doma. Pomůže i sgušonka nebo čaj.'],
  rad: ['Záření', 'Přibývá v kráterech, samo nezmizí.', 'Pomůže jód. Plynovka ho zastaví skoro celé.']
};
/** Proč teploty přibývá nebo ubývá: oheň, kamna, nebo jen teplé oblečení. */
const hrejeCo = (G: Tip['G'], f: number) =>
  f < -0.02
    ? 'mrzneš'
    : G.fireNear()
      ? 'hřeje tě oheň'
      : hreje(G)
        ? 'hřejí tě kamna'
        : radiatory(G)
          ? 'hřeje tě radiátor'
          : f > 0.02
            ? 'v oblečení je ti teplo'
            : 'teplo drží';
const potreba: Say = (e, t) => {
  const k = e.dataset.n as 'food' | 'water' | 'warm' | 'nrg' | 'rad',
    v = S[k],
    [h, p, d] = CO[k],
    r: Row[] = [['teď', Math.round(v) + ' ze 100', k === 'rad' ? (v > 30 ? -1 : 0) : v < 30 ? -1 : 0]];
  if (k === 'rad') {
    r.push(['nad 70', 'ubývá zdraví', v > 70 ? -1 : 0]);
    return { ic: ic(k), h, p, r, d };
  }
  const [tj, tv, tt, tn] = t.G.tok(),
    f = k === 'food' ? -tj : k === 'water' ? -tv : k === 'nrg' ? -tn : -tt,
    ved = prehrati(!!t.G.floor);
  if (k === 'warm') {
    r.push(['tady', hrejeCo(t.G, f), f > 0.02 ? 1 : f < -0.02 ? -1 : 0]);
    if (f < 0) r.push(['vydrží', cas(v / -f), v / -f < 90 ? -1 : 0]);
  } else r.push(f < 0 ? ['vydrží', cas(v / -f), v / -f < 120 ? -1 : 0] : ['tady', 'neubývá', 1]);
  if (ved >= 1 && (k === 'warm' || k === 'water' || k === 'nrg'))
    r.push(k === 'warm' ? ['vedro', 'svlékni se'] : ['vedro ubírá', `o ${Math.round(ved * (k === 'water' ? 6 : 5))} % víc`, -1]);
  if (k === 'nrg') r.push(['sto kroků během', '−' + cs(Math.round(BEH_NRG * 1000) / 10)]);
  r.push(['na nule', 'ubývá zdraví', v <= 0 ? -1 : 0]);
  if (naVlaku() && k !== 'warm') {
    // ve vlaku se jí a pije samo: tady je vidět, kdy se to stane, odkud se bere a co to bylo naposled
    const V = (S.vlak!.vzal || []).filter(q => (q[1] === SAMOVAR) === (k === 'water'));
    if (k !== 'nrg')
      for (const [kdy, i] of V.slice(0, 3)) r.push([hodCs(kdy), i === SAMOVAR ? 'čaj ze samovaru' : it({ i } as St).cs.toLowerCase(), 1]);
    return {
      ic: ic(k),
      h,
      p:
        k === 'food'
          ? `Ve vlaku si sám vezmeš z nákladu, když klesne pod ${JIST}. Nejlevnější věci první, zamčené nikdy.`
          : k === 'water'
            ? `Ve vlaku piješ čaj ze samovaru, když klesne pod ${PIT}. Zásoby to nestojí nic.`
            : 'Ve vlaku se samo doplní jen jídlo a pití. Spát si musíš jít.',
      r,
      d: k === 'nrg' ? (S.vlak!.j ? 'Prospat cestu jde nahoře v liště.' : 'Klik: odpočinek.') : 'Klik: co z batohu pomůže.'
    };
  }
  return { ic: ic(k), h, p, r, d: k === 'nrg' ? 'Klik: odpočinek.' : 'Klik: co z batohu pomůže.' };
};
const vlastnost = (a: Attr): T => ({ ic: ic(ATTR[a][1]), h: ATTR[a][0], s: String(S.a[a]), p: bodNadpis(a), r: bod(a) });
const STAT: Record<string, string> = {
  zdraví: 'Kolik ran vydržíš. Zvedá Výdrž a úroveň.',
  akce: 'Kolik toho stihneš v jednom tahu. Zvedá Mrštnost.',
  ochrana: 'O kolik je menší každá rána, kterou dostaneš.',
  teplo: 'Do jaké zimy tě oblečení udrží.',
  přesnost: 'Přičítá se k šanci, že zasáhneš.',
  kritický: 'Šance na ránu ×1,8.',
  úhyb: 'O kolik hůř tě trefí.',
  nosnost: 'Kolik uneseš, než tě náklad zpomalí. Zvedá Síla, batoh a parta.',
  ticho: 'O kolik později si tě všimnou.'
};
const CISLO: Record<string, Mod> = {
  zdraví: 'hp',
  akce: 'ap',
  ochrana: 'arm',
  teplo: 'heat',
  přesnost: 'hit',
  kritický: 'crit',
  úhyb: 'dodge',
  nosnost: 'kg',
  ticho: 'quiet'
};
/** Z čeho je číslo složené: kdo k němu kolik přidal. */
const dily = (n: string): Row[] => zdroje(CISLO[n]).map(([k, v]): Row => [k, sg(v) + (n === 'teplo' ? '°' : ''), v > 0 ? 1 : -1]);
const stats = (n: string): Row[] => [...dily(n), ...navic(n)];
/** Co číslo znamená v praxi. */
const navic = (n: string): Row[] =>
  n === 'ochrana'
    ? [['rány menší o', Math.round((1 - propusti(mod('arm'))) * 100) + ' %', 1]]
    : n === 'teplo'
      ? [
          ['bez mrznutí do', `${cs(Math.round(16 - mod('heat')))}°`],
          ['teď venku', `${cs(temp())}°`, temp() < 16 - mod('heat') ? -1 : 1],
          ...(prehrati() >= 1 ? [['vedro ubírá vodu', `+${Math.round(prehrati() * 6)} %`, -1] as Row] : [])
        ]
      : [];
/** Z čeho se skládá šance na zásah: rovnou z boje, ať to vždycky sedí. */
export const sance = (u: Unit, t: Tip): T => {
  const F = t.G.F!,
    f = u.foe!,
    r: Row[] = [
      ['životy', `${Math.max(0, Math.ceil(u.hp))} / ${u.max}`],
      ['soupeřova rána', `${Math.round(f.dmg[0] * u.k * F.silaRany(u))}–${Math.round(f.dmg[1] * u.k * F.silaRany(u))}`, u.bez ? 1 : 0],
      ['pancíř', f.arm]
    ],
    mir = F.mirenaRana(u);
  // komu patří červená čára a kolik bude stát: počítá se to jako rána sama
  if (mir) r.splice(2, 0, [`mířená na ${mir.na === t.G.me ? 'tebe' : mir.na.name.split(' ')[0]}`, `${mir.r[0]}–${mir.r[1]}`, -1]);
  if (F.my && F.hazi) {
    const h = it(F.hazi),
      rana = F.ranaHodu(u),
      R = F.dosahHodu(h);
    if (!F.dohodi(u.x, u.z)) r.push(['hod', 'nedohodíš', -1]);
    else {
      if (rana) r.push(['rána uprostřed', `${rana[0]}–${rana[1]}`]);
      r.push(['zasáhne', R > 10 ? 'celou místnost' : 'do ' + cs(R) + ' m']);
      if (h.hod === 'kyselina' && f.arm) r.push(['pancíř potom', poKyseline(u) || 'pryč', 1]);
      // vlastní kyselina hráče neleptá; výbuch si nevybírá a plyn bez masky taky ne
      const ja = F.odnesu(u.x, u.z);
      if (ja) r.push(['dosáhne i na tebe', ja, -1]);
      // stejný seznam jako u hodu na prázdné místo: kdo stojí vedle cíle, ten se neztratí
      const [moji] = F.kohoHod(u.x, u.z);
      if (moji.length) r.push(['odnese to i', moji.join(', '), -1]);
      if (h.hod === 'plyn' && !u.foe!.stroj && u.a.look.face !== 'gp5') r.push(['vynechá', `${KOL_SPI} tahy, rána ho probudí dřív`, 1]);
    }
  } else if (F.my && !F.mimo(u)) {
    const c = F.chance(u);
    if (!c) r.push(['zásah', 'nedosáhneš', -1]);
    else {
      const [a, b] = F.odhad(u);
      r.push(['tvůj zásah', c + ' %', c > 74 ? 1 : c < 40 ? -1 : 0], ['tvoje rána', `${a}–${b}`]);
      if (F.selze()) r.push(['zbraň se zasekne', F.selze() + ' %', -1]);
      for (const [n, v] of F.rozpis(u)) r.push(['  ' + n, sg(Math.round(v)) + ' %', n === 'základ' ? 0 : v > 0 ? 1 : -1]);
    }
  }
  if (f.id === 'domovnik') r.push(['morálka', 'neuteče ani se nevzdá', -1]);
  else if (!neustoupi(u)) r.push(['morálka', Math.max(0, Math.round(u.mor)), u.mor < 45 ? 1 : 0]);
  return {
    h: u.name || f.cs,
    s: f.boss
      ? 'šéf'
      : u.bez
        ? 'beze zbraně'
        : u.elite
          ? 'silnější kus'
          : { strelec: 'střílí', smecka: 'smečka', odstrel: 'odstřelovač', velitel: 'velí', zblizka: 'zblízka' }[f.ai],
    p: !u.vis ? 'Mimo dohled, prozradil se zvukem.' : f.hod ? 'Umí házet. Hlídej si červený kruh.' : '',
    r,
    d: F.coKlik(u)
  };
};
const POVAHA: Record<Trait, string> = {
  poctivy: 'Drží slovo, chce poctivou cenu.',
  lakomy: 'Chce za všechno víc a sám dá málo.',
  zoufaly: 'Bere i málo, jídlo mu dej draho nebo zadarmo.',
  lhar: 'Občas podstrčí něco jiného.',
  blazen: 'Nikdy nevíš.',
  drsny: 'Nezastrašíš ho, sám hrozí rád.',
  hodny: 'Dá slevu, rád se přidá.'
};
const RADY_STROJ: Partial<Record<Stavba, string>> = {
  rypadlo: 'Musí stát hned u haldy.',
  vodni: 'Musí stát u řeky nebo jezera.',
  vez: 'Chce hlídače: doma u lidí dej někomu Hlídá.',
  delo: 'Bere vodu ze zásob a chce proud.',
  opravna: 'Dosáhne 16 metrů a bere součástky ze zásob. Spraví poškození, závady i krysy. Kde je potřeba člověk, tam se čeká na tebe.',
  akumulator: 'Nabíjí se, když proud zbývá.',
  pas: 'Táhni myší od stroje ke stroji. Klik na hotový pás ho otočí.'
};
const vyroba = (k: Stavba, t: Tip): T => {
  const d = STAVBY[k]!,
    r: Row[] = [],
    umi = t.G.yard?.umim(d.recs || []) || [];
  for (const q of umi)
    if (q.out)
      r.push([
        q.in.map(([i, n]) => `${n}× ${it(i).cs.toLowerCase()}`).join(' + ') || (k === 'rypadlo' ? 'z haldy' : 'ze země'),
        `${q.n > 1 ? q.n + '× ' : ''}${it(q.out).cs.toLowerCase()} za ${String(q.t).replace('.', ',')} s`
      ]);
    else r.push(['1× ' + it(q.in[0][0]).cs.toLowerCase(), `proud na ${q.t} s`]);
  if (d.kw)
    r.push([
      d.kw > 0 ? 'chce proud' : k === 'akumulator' ? 'dá až' : 'dává proud',
      (d.kw > 0 ? d.kw : kwTady(t.G.c.id, k)) + ' kW',
      d.kw > 0 ? 0 : 1
    ]);
  const rem = remesloK(t.G.c.id, k);
  if (rem) r.push(['řemeslo města', `+${Math.round(rem * 100)} %${d.kw && d.kw < 0 ? ' proudu' : ''}`, 1]);
  if (d.kw && d.kw > 0 && umi.length) r.push(['bez proudu', `jede na ${RUCNE * 100} %`]);
  if (d.mraz) r.push(['zamrzá pod', `${d.mraz}°`.replace('-', '−')]);
  for (const [i, n] of cenaStroje(k as any)) {
    const h = t.G.count(i);
    r.push(['stojí ' + it(i).cs.toLowerCase(), `${n} (${mas(t.G, i)})`, h >= n ? 1 : -1]);
  }
  return { h: d.cs, p: cap(d.h) + '.', r, d: RADY_STROJ[k] || (d.recs && !umi.length ? 'V tomhle kraji nemá co dělat.' : '') };
};
/** Kolik z hromádky hráč někomu veze: to se nevystaví ani nezpracuje. */
const cizichZ = (L: St[], s: St) => Math.ceil(s.n - vlastnich(L)(s));
/** Od koho se cizí vchod přebírá a kde přesně bydlí. */
const drziHo = (G: Tip['G'], b: number, s: number): Row[] => {
  const k = bytDomovnika(G, b, s);
  return k ? [['domovník', kdeDomovnik(G, k), 1]] : [];
};
/** Co klik opravdu udělá. Když se k tomu jde, pravé tlačítko tam doběhne. */
const klik = (co: string, beh = true) => `Klik: ${co}.` + (beh ? ' Pravé tlačítko: poběžíš.' : '');
const znacka: Say = (e, t) => {
  let k = '';
  for (const [a, r] of t.ui.marks) if (r.e === e) k = a;
  if (!k) return null;
  const G = t.G,
    m = t.ui.marks.get(k)!.m;
  const uv = k.startsWith('uv') && popisUVeci(k.slice(2));
  if (uv)
    return {
      h: uv.cs,
      p: uv.jde?.() === false ? 'Voda je ledová. Teplá poteče, až bude město svítit.' : uv.t,
      r: uv.min ? [['trvá', uv.min + ' min']] : [],
      d: klik('jít tam a začít')
    };
  const vyd = k === 'vyd' ? vydaniTu(G as never) : null;
  if (vyd) return { h: vyd.l, p: vyd.t, d: klik('jít tam a začít') };
  if (k[0] === 'u' && k !== 'up') {
    const u = G.units.find(q => 'u' + q.id === k);
    if (u?.side === 'zly') {
      // soused, který se nezlobí, má u sebe jen pozdrav; komu jde udělat i něco jiného než ránu, u toho klik otevře výběr
      const soused = u.a.look.kind === 'najemnik' && !u.angry,
        kdo = soused && G.floor ? primluva(G.c, G.floor.b.id, G.floor.sec) : undefined;
      return {
        h: (soused && (u.name || u.foe?.cs)) || m.l || '',
        p: kdo ? `${krestni(kdo)} se tu za tebe přimlouvá: dokud nezačneš ty, nezačne nikdo.` : undefined,
        r: [
          ['životy', u.hp < u.max ? `${Math.max(1, Math.ceil(u.hp))} / ${u.max}` : u.max],
          ['rána', `${Math.round(u.foe!.dmg[0] * u.k)}–${Math.round(u.foe!.dmg[1] * u.k)}`]
        ],
        d: !u.vis
          ? ''
          : soused
            ? uspany(u)
              ? 'Spí a o ničem neví. Klik: vybereš si, co dál.'
              : u.foe!.id === 'domovnik'
                ? 'Drží klíče od vchodu. Klik: domluvit se, pohrozit, nebo zaútočit.'
                : G.zdravil(u)
                  ? 'Klik: vybereš si, co dál.'
                  : 'Klik: pozdravit.'
            : smiVic(t.ui, u)
              ? 'Klik: vybereš si, co dál.'
              : 'Klik: začít boj, první tah máš ty.'
      };
    }
    // vlastní člověk, ať jde s hráčem, pracuje kolem domu, nebo stojí na hlídce
    const q = mujClovek(u);
    if (q) {
      const [z, max] = stavZdravi(G, q);
      return {
        h: q.name,
        p: lezi(q) ? 'Stůně a nebojuje.' : S.parta.includes(q) ? 'Jde s tebou.' : `Je z tvých. ${JOBS[praceTed(q)]?.[0] || 'Pomáhá doma'}.`,
        r: [
          ['zdraví', `${z} z ${max}`, z > max * 0.6 ? 1 : -1],
          ['úroveň', q.lvl]
        ],
        d: G.rd
          ? 'Teď nemá čas.'
          : 'Klik: promluvit, něco mu dát nebo ho vzít s sebou.'.replace('mu', q.f ? 'jí' : 'mu').replace(' ho ', q.f ? ' ji ' : ' ho ')
      };
    }
    if (u?.side === 'druh') return { h: u.name || u.npc?.name || '', p: 'Hlídá dvůr.', d: '' };
    const c = u?.npc?.c,
      zna = !!u?.npc && znaJmeno(u.npc),
      vz = c?.vz || 0;
    return {
      h: m.l || '',
      p: u?.npc?.trader
        ? 'Má věci na výměnu.'
        : !zna
          ? 'Nevíš, jak se zachová.'
          : vz > 30
            ? 'Vidí tě rád' + (c!.f ? 'a' : '') + '.'
            : vz > 8
              ? 'Máte se docela rádi.'
              : vz < -30
                ? 'Nemůže tě vystát.'
                : vz < -8
                  ? 'Moc ti nevěří.'
                  : 'Znáte se od vidění.',
      r: zna && c && !u!.npc!.trader ? c.zn.slice(0, 3).map(x => ['povaha', rysJm(x, c.f)] as Row) : undefined,
      d: u && smiVic(t.ui, u) ? 'Klik: vybereš si, co dál.' : 'Klik: promluvit.'
    };
  }
  if (k[0] === 'e' && k !== 'ex') {
    const [b, s] = k.slice(1).split('/').map(Number),
      h = G.c.houses[hk(b, s)];
    if (m.ic === 'home') return { h: doBytu(G.c), p: 'Po schodech až do tvého bytu.', r: proc(t, b + '/' + s + '/'), d: klik('jít až domů') };
    return {
      h: m.l || 'Vchod',
      p: h?.mine ? 'Vchod je tvůj.' : h ? (h.klid < 30 ? 'Dům je proti tobě, čekají tě.' : 'Tady už jsi byl.') : 'Tady jsi ještě nebyl.',
      r: [
        ...proc(t, b + '/' + s + '/'),
        ...(h ? drziHo(G, b, s) : []),
        ...((h && !h.mine
          ? [['klid', Math.round(h.klid) + ' %', h.klid < 30 ? -1 : 0], ...(h.rules || []).map(q => ['pravidlo', RULES[q].how.toLowerCase()] as Row)]
          : []) as Row[]),
        // čím je vchod cenný: kdo ho ovládne, smí stavět u těchhle ložisek
        ...(h?.mine ? (MYRULES.filter(q => q.id === h.my).map(q => ['pravidlo', q.cs]) as Row[]) : lozU(G, b, s))
      ],
      d: klik('vejít dovnitř')
    };
  }
  if (k[0] === 'd' && k !== 'dn' && k !== 'domu') {
    const d = G.lvl.doors.find(q => 'd' + q.id === k),
      F = G.floor;
    if (m.ic === 'home')
      return { h: 'Tvůj byt', p: 'Tady svítíš ty.', d: G.isHome() ? klik(d?.open ? 'zavřít dveře' : 'otevřít dveře', false) : klik('jít domů') };
    return {
      h: (m.l || 'Dveře').split(' · ')[0],
      p: d?.brick ? 'Zazděné. Prokopat nebo prorazit se ale dá.' : d?.open ? 'Otevřeno.' : d?.lock ? 'Zamčeno.' : 'Odemčeno.',
      r: [
        ...(d && F ? proc(t, [F.b.id, F.sec, F.f, d.flat].join('/')) : []),
        ...((d && d.lock && !d.open && !d.brick
          ? [
              ['zámek', '▮'.repeat(d.lock)],
              ['drátem', G.lockChance(d) + ' %'],
              ['silou', G.crowChance(d) + ' %, rámus']
            ]
          : []) as Row[])
      ],
      d: d?.open
        ? 'Klik: zavřít dveře.'
        : d?.brick
          ? 'Klik: jak na ně.'
          : d?.lock
            ? 'Klik: zaklepat, odemknout nebo vyrazit.'
            : 'Klik: zaklepat, nebo otevřít.'
    };
  }
  if (/^h\d/.test(k)) {
    const h = G.yard?.heaps.find(q => k === 'h' + q.x + ',' + q.z),
      nas = !!h && G.yard!.inZone(h.x + 1, h.z + 1);
    return {
      h: h ? jmHaldy(h) : 'Halda',
      p: (nas ? 'Rukama to jde do skladu. Rypadlo hned vedle kope samo.' : 'Co nabereš, to si odneseš v batohu.') + ' Nikdy se nevytěží.',
      r: h ? KOPANI[h.k][0].map(([i, n]) => [it(i).cs, n + '×'] as Row) : [],
      d: klik('dojít tam a kopat', false)
    };
  }
  if (/^m\d/.test(k)) {
    const s = G.yard?.y.m.find(q => k === 'm' + q.id),
      plny = m.ic === 'crate';
    return {
      h: m.l || '',
      p: plny
        ? s && G.yard.ucpano(s) && G.yard.svujStrop(G.yard.ucpano(s))
          ? 'Víc jí ve skladu mít nechceš a pás stojí. Zvedni strop, který jsi u ní ve skladu nastavil' + (S.zena ? 'a' : '') + '.'
          : 'Víc se nevejde a pás stojí. Postav další sklad, nebo zásoby použij či prodej.'
        : s?.po
          ? 'Porucha. Dokud ji nevyřešíš, stroj stojí.'
          : m.c.includes('p')
            ? 'Rozbitý stroj. Oprava stojí míň než nový.'
            : m.c === 'x'
              ? 'Kulometu docházejí náboje.'
              : 'Stroj zrovna stojí.',
      d: plny ? 'Klik: co se do skladu vejde.' : s?.po ? 'Klik: co s ní.' : 'Klik: ukázat, co mu chybí.'
    };
  }
  if (k[0] === 'x') {
    const q = k.match(/:([a-z_]+?)\d/)?.[1] || '',
      cizi = !!G.floor && !G.isHome(),
      b = [...G.lvl.boxes, ...G.kRozebrani()].find(b => 'x' + b.id === k),
      z = b && G.zRozebrani(b);
    return {
      h: q === 'sut' ? 'Odklidit suť' : b ? 'Rozebrat: ' + b.cs : 'Rozebrat',
      p: cizi ? `Nadělá to rámus: kdo je poblíž, přijde.${q === 'sut' ? '' : ' A pozor, ať tě nikdo nevidí.'}` : '',
      r: [
        ...(z?.co || []).map(c => [ITEMS[c.i].cs, c.od === c.do ? String(c.od) : `${c.od}–${c.do}`] as Row),
        ...(z ? [['trvá', z.min + ' min'] as Row] : []),
        ...(z && !z.cele ? [['bez páčidla, sekery a hasáku', 'jen polovina', -1] as Row] : [])
      ],
      d: klik(q === 'sut' ? 'dojít tam a odklidit ji' : 'dojít tam a rozebrat to', false)
    };
  }
  if (k.startsWith('odn')) {
    const L = kOdneseni(G as any),
      kolik = (b: (typeof L)[0]) => `útulno +${pridaUtulna(G.c, b.kind as string, false, podobaB(G, b))}, ${minutOdnest(b)} min`;
    return {
      h: L.length > 1 ? 'Odnést domů' : m.l || '',
      // komora je v tom městě, kde kus stál: ve vedlejším domově ho hráč nenajde
      p: `${domov() === S.city ? 'Půjde doma do komory' : `Půjde do komory ve městě ${MESTO[S.city]?.cs}`} a klávesou Z ho postavíš.`,
      r: L.slice(0, 6).map(b => [b.cs, kolik(b)] as Row),
      d: klik(L.length > 1 ? 'vybrat, co odnést' : 'dojít tam a odnést to', false)
    };
  }
  // sklad, ošetřovna a palanda ve vlastním bytě nejsou nic k prohledání
  if (m.l === 'Sklad' && m.c === 'e')
    return { h: 'Sklad', p: 'Společný pro celý tvůj domov. Bere z něj dílna, stavění i opravy.', d: 'Klik: batoh a sklad.' };
  if (k[0] === 'b' && k !== 'bed')
    return {
      h: m.l || '',
      p:
        m.ic === 'bag'
          ? 'Jsou v něm věci. Odnes si je, než přijde někdo jiný.'
          : m.ic === 'safe'
            ? 'Zamčený. Klikni a uvidíš, čím na něj a s jakou šancí.'
            : m.ic === 'crate'
              ? 'Tady jsi už hledal, něco tam zbylo.'
              : m.ic === 'hrob'
                ? 'Zapálíš tu svíčku, nebo budeš kopat. To druhé lidi neodpouštějí.'
                : 'Ještě neprohledané. Co vybereš, to už se nedoplní.',
      r: m.ic === 'bag' ? [] : bohatB(G, k.slice(1)),
      d: klik(
        m.ic === 'bag'
          ? 'dojít tam a vzít si je'
          : m.ic === 'safe'
            ? 'dojít k němu'
            : m.ic === 'crate'
              ? 'dojít tam a vzít si zbytek'
              : m.ic === 'hrob'
                ? 'co s ním'
                : 'dojít tam a prohledat to'
      )
    };
  const X: Record<string, [string, string]> = {
    up: ['Nahoru', 'Čím výš, tím silnější nájemníci i lepší kořist.'],
    dn: ['Dolů', ''],
    ex: ['Ven', 'Na dvůr.'],
    ven: ['Ven', 'Po schodech až dolů. Když někoho uvidíš, zastavíš se.'],
    domu: [doBytu(G.c), 'Po schodech až do tvého bytu.'],
    gift: ['Dárek', 'Pravidlo domu: nech u vchodu nějakou věc.'],
    bed: ['Postel', 'Vyspat se nebo počkat.'],
    set: ['Zabydlet se tady', 'Tvůj domov: postel, sklad a dvůr.'],
    ponk: ['Dílna', 'Výroba a vylepšování výbavy.'],
    vys: ['Rádio', 'Poslechnout si, kdo dneska volá.'],
    sici: ['Šicí stroj', 'Oděv, batohy a záplaty.'],
    vch: ['Celý vchod', 'Schránky, sklep a co se dá s domem udělat.'],
    mezera: ['Chybí pás', 'Tady se to přetrhlo a nic neprojede.']
  };
  if (k === 'odst') {
    const L = odstavene(S.city);
    return {
      ic: ic('vlak'),
      h: L.length > 1 ? 'Tvoje vagony' : 'Tvůj vagon',
      p: `${vypisVag(L.map(o => o.v))}. Dokud je nepřipojíš k vlaku, nic nedávají.`,
      d: klik(vlakTady() ? 'dojít k nim a připojit je' : 'dojít k nim')
    };
  }
  if (k.startsWith('voz')) {
    const v = t.G.vozy?.L.get(k.slice(3));
    if (v) {
      const A = AUT[v.t];
      return {
        ic: ic(A.ic),
        h: A.cs,
        p: v.vrak ? 'Vrak. Když ho opravíš, je tvůj.' : 'Tvoje. Odveze tebe i náklad.',
        r: v.vrak
          ? [
              ['uveze', cs(A.bedny) + ' beden'],
              ['za den', A.km + ' km']
            ]
          : [
              ['stav', Math.round(v.st) + ' %', v.st < 40 ? -1 : 0],
              ['naloženo', Math.round(v.nak * 100) + ' %'],
              ['za den', A.km + ' km']
            ],
        d: klik(v.vrak ? 'dojít k němu, co mu chybí' : 'dojít k němu, opravit ho nebo naložit')
      };
    }
  }
  if (/^[vw]\d+$/.test(k) && (k[0] === 'v' || t.G.floor)) {
    const uvn = k[0] === 'w',
      p = (uvn ? t.G.floor!.puts : t.G.city.props)[+k.slice(1)] as never as Parameters<typeof delat>[0],
      d = p && (uvn ? delatUvnitr(t.G as never, p) : delat(p)),
      ne = d?.ne?.(t.G, p),
      // s dozimetrem se pozná předem, co se tam za tu dobu schytá i z té nejlepší strany
      zar = !uvn && d && !ne ? Math.round(t.G.ciste(dlazdice(p as never), trvaV(d))?.davka || 0) : 0;
    if (d)
      return {
        ic: ic(d.ic),
        h: d.cs,
        p: d.t,
        r: [
          ...(ne ? [['teď ne', ne, -1] as Row] : []),
          ...((d.vic?.(p) || []) as Row[]),
          // celá řada je víc práce po sobě, mezi záhony se ještě přechází
          m.n ? ['trvá', `${m.n} × ${trvaV(d)} min = ${potrva(m.n * trvaV(d))} + chůze`] : ['trvá', trvaV(d) + ' min'],
          ...(zar ? [['ozáření', '+' + zar, -1] as Row] : []),
          ...(d.dny ? (d.dny >= 1 ? [['znovu za', d.dny === 1 ? 'den' : d.dny + ' dny'] as Row] : []) : [['', 'jen jednou'] as Row])
        ],
        d: ne ? '' : d.varuj?.(t.G, p) ? `${d.varujT || 'Nic vlastního na to nemáš.'} Napoprvé se jen zeptá.` : klik('dojít tam a pustit se do toho')
      };
  }
  // schody: co hráče čeká nad ním a pod ním
  if ((k === 'up' || k === 'dn') && G.floor) {
    const F = G.floor,
      dk = bytDomovnika(G, F.b.id, F.sec);
    return {
      h: m.l || X[k][0],
      p: X[k][1],
      r: cile(G)
        .map(c => ({ c, q: c.k.split('/').map(Number) }))
        .filter(({ q }) => q[0] === F.b.id && q[1] === F.sec && (k === 'up' ? q[2] > F.f : q[2] < F.f))
        .map(({ c }) => [bytCs(G, c.k), c.cs] as Row)
        .concat(k === 'up' && dk && +dk.split('/')[2] > F.f ? drziHo(G, F.b.id, F.sec) : []),
      d: klik(k === 'up' ? 'jít nahoru' : 'jít dolů')
    };
  }
  if (k === 'set') {
    const osada = !!domov();
    return {
      h: osada ? 'Založit osadu' : X.set[0],
      p: osada ? 'Postel, sklad a dvůr v tomhle městě. Povede je správce.' : X.set[1],
      r: [
        ...G.flatCost().map(([i, n]) => {
          const m = bezSverenych(i);
          return [ITEMS[i].cs, `${m}/${n}`, m < n ? -1 : 0] as Row;
        }),
        ...(G.floor ? lozU(G, G.floor.b.id, G.floor.sec, true) : [])
      ],
      d: klik(m.l === 'Zabydlet se' ? 'zabydlet se' : m.l === 'Založit osadu' ? 'založit osadu' : 'nejdřív vyřešit tohle', false)
    };
  }
  if (k === 'gift') {
    const s = G.darek();
    return { h: X.gift[0], p: X.gift[1], r: [s ? ['necháš', it(s).cs] : ['teď ne', G.neDarek(), -1]], d: s ? klik('nechat to u vchodu', false) : '' };
  }
  if (k.startsWith('kamna') && G.floor) {
    const P = paliva(),
      h = P.reduce((a, [i, n]) => a + (vydrzi(G, i) * n) / 60, 0);
    return {
      h: 'Kamna',
      p: hori(G)
        ? 'Hoří a hřejí.'
        : jeTreba(G)
          ? h
            ? 'Vyhasla. Zatopíš, když se u ní ohřeješ nebo něco uvaříš.'
            : 'Studená. Není čím topit.'
          : 'Je teplo, topit není třeba.',
      r: [...P.map(([i, n]) => [ITEMS[i].cs, String(n), n ? 0 : -1] as Row), ['vydrží', h > 72 ? dni(Math.floor(h / 24)) : Math.round(h) + ' h']],
      d: 'Klik: ohřát se, 20 minut.'
    };
  }
  const q =
    X[k] ||
    (k.startsWith('sud')
      ? ['Oheň', 'Ohřeje tě, trvá to 20 minut. Dá se na něm i vařit.']
      : k.startsWith('svar')
        ? ['Vařit na ohni', 'Uvaříš na něm jako doma na kamnech.']
        : k.startsWith('nas')
          ? ['Nástěnka', 'Úkoly za odměnu, každý den nové.']
          : k.startsWith('hrnec')
            ? ['Hrnec', 'Z obyčejného jídla uvaří teplé a vydatnější.']
            : k.startsWith('mpast')
              ? ['Tvoje past', 'Sebereš ji a položíš jinde.']
              : k.startsWith('past')
                ? ['Cizí past', 'Když to nevyjde, sklapne. Obejít ji jde taky.']
                : k.startsWith('tr')
                  ? ['Trafostanice', 'Bez nich se město nerozsvítí.']
                  : /^o\d/.test(k)
                    ? ['Hoří', 'Uhas to dřív, než oheň přeskočí na další stroj.']
                    : k.startsWith('zed')
                      ? ['Probourat', 'Projdeš rovnou do vedlejšího pokoje. Slyší to celý dům.']
                      : null);
  // [co klik udělá, jestli jde pravým doběhnout]
  const K: [RegExp, string, boolean?][] = [
    [/^sud/, 'dojít tam a ohřát se'],
    [/^svar/, 'dojít tam a vařit'],
    [/^nas/, 'dojít tam a vybrat si'],
    [/^hrnec/, 'vařit', false],
    [/^mpast/, 'sebrat ji', false],
    [/^past/, 'zkusit ji zneškodnit', false],
    [/^tr\d/, 'dojít tam, co k ní chybí'],
    [/^o\d/, 'běžet hasit', false],
    [/^zed/, 'pustit se do ní', false],
    [/^ex$/, 'vyjít ven'],
    [/^ven$/, 'jít až ven'],
    [/^domu$/, 'jít až domů'],
    [/^bed$/, 'vybrat, na jak dlouho', false],
    [/^ponk$/, 'co se dá vyrobit', false],
    [/^sici$/, 'co se dá ušít', false],
    [/^vys$/, 'zapnout ji', false],
    [/^vch$/, 'co se dá se vchodem'],
    [/^mezera$/, 'položit pás', false]
  ];
  const co = K.find(([x]) => x.test(k)),
    d = co ? klik(co[1], co[2]) : klik('dojít tam', false);
  return q ? { h: m.l || q[0], p: q[1], d } : { h: m.l || '', d };
};
const SIPKA: Record<string, [string, string]> = {
  home: ['Domů', 'Dojdeš až do svého bytu.'],
  crate: ['Tip', 'Byt, o kterém jsi slyšel.'],
  dopis: ['Dopis', 'Někdo tu na něj čeká.'],
  search: ['Něco najít', 'Někdo o to stojí.'],
  coin: ['Dluh', 'Tady bydlí, kdo ti dluží.'],
  crown: ['Pán kraje', 'Tady sídlí.'],
  bag: ['Tvoje věci', 'Počkají tu, dokud si pro ně nepřijdeš.'],
  window: ['Rozsvícené okno', 'Někdo tam svítí.'],
  quest: ['Něco zařídit', 'Máš tu víc věcí najednou.'],
  fire: ['Oheň', 'U sudů stávají lidé.'],
  skull: ['Nájezdníci', 'Jdou odtud.']
};
/** Proč do toho domu nebo bytu jít: dopis, tip, dluh… */
/** Ložiska, u kterých by šlo stavět, kdyby vchod patřil hráči. */
const lozU = (G: Ui['G'], b: number, s: number, dum = false): Row[] => {
  const L = G.haldyU(b, s, dum);
  return L.length
    ? [[dum ? 'na dvoře' : 'ložisko', L.map(h => LOZ_CS[h.k].toLowerCase()).join(', ')]]
    : dum
      ? [['na dvoře', 'žádné ložisko', -1]]
      : [];
};
const proc = (t: Tip, zac: string): Row[] =>
  radkyCilu(
    t.G,
    cile(t.G).filter(q => (q.k + '/').startsWith(zac.endsWith('/') ? zac : zac + '/'))
  );
/** Jak se v bytě žilo: podle toho je, co ve skříních bývá. */
const bohatB = (G: Ui['G'], id: string): Row[] => {
  const F = G.floor,
    b = F?.byty && G.lvl.boxes.find(q => q.id === id),
    f = b && F!.flat(F!.rooms[b.room!]?.flat);
  return f && f.theme !== 'zaklad' && f.bl !== 2 ? [['byt', STUPNE_B[f.bl], f.bl > 2 ? 1 : -1]] : [];
};
/** data-tip="Nadpis|věta|řádek=hodnota;řádek=hodnota|co s tím" */
export const zapis = (e: Pick<HTMLElement, 'dataset' | 'textContent'>): T | null => {
  const [h, p, r = '', d] = e.dataset.tip!.split('|').map((x, i) => (i === 2 ? x : vytahni(x)));
  // bublina, která by jen zopakovala nápis, se neukazuje
  if (h && !p && !r && !d && (e.textContent || '').includes(h)) return null;
  return h
    ? {
        ic: e.dataset.tic ? ic(e.dataset.tic) : undefined,
        h,
        p,
        r: r
          .split(';')
          .filter(Boolean)
          .map(x => {
            const [a, b, q] = x.split('=').map(vytahni);
            return [a, b ?? '', q ? (+q as 1) : 0] as Row;
          }),
        d
      }
    : null;
};
const RULE: [string, Say][] = [
  // lístky v rohu: co chtějí, a kam přesně dovede pravé tlačítko
  [
    '#gl [data-li]',
    (e, t) => {
      const i = +e.dataset.li!,
        k = t.ui.listky[i]?.(),
        x = t.G.naListku()[i],
        d = 'Klik: všechny úkoly.' + (k ? ` Pravé tlačítko: ${k.t[0].toLowerCase()}${k.t.slice(1)}` : '');
      if (e.dataset.tip) return { ...zapis(e)!, d };
      if (!x || !e.textContent!.includes(x.cs)) return null;
      return {
        ic: ic(x.ic),
        h: x.cs,
        p: x.h ? cap(x.h) + '.' : '',
        r: [
          ...(x.n > 1 ? [['hotovo', `${Math.min(x.have(), x.n)} z ${x.n}`] as Row] : []),
          ...t.G.naUkol(x.id).map(([i, n]) => [`${n}× ${ITEMS[i].cs.toLowerCase()}`, `máš ${t.G.count(i)}`, t.G.count(i) < n ? -1 : 1] as Row)
        ],
        d
      };
    }
  ],
  // co do stroje jde a co z něj leze: k tomu, co se děje právě v něm, i všechno o té věci
  [
    '.flw .c1[data-co]',
    (e, t) => {
      const z = zapis(e),
        v = vec({ i: e.dataset.co!, n: 1 }, e, t);
      return { ...v, p: z?.p || v.p, r: [...(z?.r || []), ...v.r.filter(q => q[0] !== 'doma i u sebe')] };
    }
  ],
  // odměna z rádia: který kus výbavy to bude, se odsud nepozná, a jeho čísla by lhala
  ['.nvz span[data-co]', e => ({ ...zapis(e)!, ic: `<i class="ti">${im(e.dataset.co!)}</i>` })],
  ['[data-tip]', zapis],
  ['.ib.x', () => ({ h: 'Zavřít', d: 'Jde to i klávesou Esc nebo pravým tlačítkem vedle okna.' })],
  [
    '.it[data-i], .im[data-i]',
    (e, t) => {
      // výbava má svůj popis i s kvalitou a zásobníkem
      if (e.closest('.wp .sl, .vyf .sl, .flw .c1[data-co], .nvz span[data-co]')) return null;
      const o = (e.closest('.it[data-i], .sl[data-i]') || e) as HTMLElement,
        v = vec(stack(o), o, t),
        // obrázek uvnitř cedulky o téže věci: napřed to, co říká okno (kolik jich chtějí, co udělá modul), pak věc sama
        c = e.closest<HTMLElement>('[data-tip]'),
        z = c && c !== o && c.querySelectorAll('.im').length === 1 ? zapis(c) : null;
      if (!v || z?.h !== v.h.replace(/ ×\d+$/, '')) return v;
      const maj = new Set([
        ...(z.r || []).map(q => q[0]),
        'váha',
        'hodnota',
        ...(z.r?.some(q => /^(máš|doma|po ruce)/.test(q[0])) ? ['doma i u sebe'] : [])
      ]);
      return { ...v, p: z.p || v.p, r: [...(z.r || []), ...v.r.filter(q => !maj.has(q[0]))], d: z.d || v.d };
    }
  ],
  // horní lišta
  ['.nd div[data-n]', potreba],
  [
    '#hud .face',
    () => ({
      ic: ic('body'),
      h: S.name || rodem(POV[S.cls].cs, S.zena),
      s: 'úroveň ' + S.lvl,
      r: [['zkušenosti', `${S.xp} z ${need(S.lvl)}`], ...(titul() ? [['říkají ti', titul()!.cs.toLowerCase()] as [string, string]] : [])],
      d: S.pasB
        ? 'Zbývají ti body z pasu.'
        : S.pts
          ? 'Čeká na tebe nová úroveň.'
          : S.volby.length
            ? 'Můžeš si vybrat schopnost.'
            : `${key('K')}: vývoj postavy.`
    })
  ],
  [
    '#hud .hp',
    () => ({
      ic: ic('heart'),
      h: 'Zdraví',
      s: `${Math.ceil(S.hp)} / ${maxHp()}`,
      p: 'Hojí se samo, když máš jídlo i vodu nad 35. Spánkem rychleji.',
      r: (
        [
          ['jídlo', S.food],
          ['voda', S.water],
          ['teplo', S.warm],
          ['odpočinek', S.nrg]
        ] as [string, number][]
      )
        .filter(x => x[1] <= 0)
        .map(x => [x[0], 'na nule, ubírá', -1])
    })
  ],
  [
    '#hud .xp',
    () => ({
      ic: ic('star'),
      h: 'Zkušenosti',
      p: 'Za boj, hledání, úkoly, stavění i mluvení. Úroveň přidá bod vlastnosti, jeden zvyk a doplní zdraví.',
      r: [['do další úrovně', need(S.lvl) - S.xp]]
    })
  ],
  [
    '.clk .w, .clk > div:nth-child(2)',
    (_, t) => {
      const d = hodiny(),
        e = slunce(),
        h0 = hour(),
        // po západu už se nestmívá, čeká se na ráno: na to zítřejší, před půlnocí
        den = d.up != null && h0 >= d.up && h0 < d.dark!,
        zitra = d.up != null && h0 >= d.dark! ? hodiny(undefined, dayN() + 1) : null,
        n = e < -5,
        nb = pocasi(),
        pj = nb.sila > 0.25 && nb.druh ? (nb.druh === 'snih' && nb.sila > 0.4 ? 'vanice' : nb.druh) : '';
      return {
        ic: ic(pj ? POCASI[pj][1] : obloha(e)),
        h: pj ? POCASI[pj][0] : n ? 'Tma' : e > 4 ? 'Den' : 'Šero',
        r: [
          ...((d.up == null
            ? [['slunce', slunce(12.6) > 0 ? 'nezapadá' : 'nevychází']]
            : zitra && zitra.up == null
              ? [['zítra slunce', slunce(12.6, undefined, dayN() + 1) > 0 ? 'nezapadne' : 'nevyjde']]
              : [[den ? 'stmívá se v' : 'svítá v', hod(den ? d.dark! : (zitra || d).up!)]]) as Row[]),
          [OBDOBI[obdobi()][0], `${denObdobi()}. den ze ${TYDEN}`],
          [OBDOBI[(obdobi() + 1) % 4][0], zaDni(doObdobi())],
          ...(prizen('vedci') >= 2 && boureCeka() > hour() ? [['dnes vánice od', hod(boureCeka()), -1] as Row] : [])
        ],
        p: pj ? POCASI[pj][2] : n ? 'V noci chodí víc nepřátel a je zima.' : 'Ve dne vidíš dál a je tepleji.'
      };
    }
  ],
  [
    '.clk .tm',
    (_, t) => {
      const f = t.G.warmFlow();
      return {
        ic: ic('warm'),
        h: 'Venku ' + cs(temp()) + '°',
        r: [
          ['oblečení stačí do', `${cs(Math.round(16 - mod('heat')))}°`, temp() < 16 - mod('heat') ? -1 : 1],
          ['tady, kde stojíš', hrejeCo(t.G, f), f > 0.02 ? 1 : f < -0.02 ? -1 : 0],
          ...(topiMesto() ? [['v bytech topí', 'teplárna', 1] as Row] : []),
          ...predpoved().map(
            p =>
              [
                DNY3[p.d - 1],
                `${cs(p.od)}° až ${cs(p.do)}°${p.boure < 0 ? '' : p.velka ? (p.boure ? ', velká vánice od ' + hod(p.boure) : ', velká vánice') : ', vánice od ' + hod(p.boure)}`,
                p.boure < 0 ? 0 : -1
              ] as Row
          ),
          ...(prehrati(!!t.G.floor) >= 1 ? [['vedro ubírá vodu', `+${Math.round(prehrati(!!t.G.floor) * 6)} %`, -1] as Row] : [])
        ]
      };
    }
  ],
  [
    '.mini',
    () => ({
      ic: ic(krajS().ic),
      h: krajS().cs,
      r: [
        ...radkyKraje().map(([a, b]) => [a, b] as Row),
        ['<i style="color:var(--zar2)">●</i>', 'domů'],
        ['<i style="color:#cfe0ff">●</i>', 'tip nebo úkol'],
        ['<i style="color:var(--dobre)">●</i>', 'lidé'],
        ['<i style="color:#e0503a">●</i>', 'nepřátelé']
      ],
      d: `${key('M')}: mapa města i země.`
    })
  ],
  [
    '[data-a=shora]',
    (_e, t) => {
      // v boji a při stavění se jen sklání kamera, z očí se dívá ten, kdo chodí
      const jde = t.ui.jdouOci,
        k = jde ? volby.shora || 0 : sklon();
      return {
        ic: ic('druzice'),
        h: 'Pohled shora',
        p: 'Domy nic nezakrývají, zato jsou vidět hlavně střechy.',
        d: `${key('E')}: ${k === 1 ? 'zpátky šikmo' : 'podívat se shora'}.`
      };
    }
  ],
  [
    '[data-a=oci]',
    () => ({
      ic: ic('eye'),
      h: 'Vlastníma očima',
      p: 'Hlavou točí myš a používá se to, na co míří tečka. V boji a při stavění se kamera zvedne a pak se vrátí.',
      d: `${key('Q')}: ${volby.shora === 2 ? 'zpátky šikmo' : 'podívat se vlastníma očima'}.`
    })
  ],
  ['[data-a=menu]', () => ({ h: 'Nastavení', p: 'Hlasitost, kvalita obrazu, obtížnost.', d: key('Esc') })],
  // dole
  [
    '.wp .sl',
    (e, t) => {
      const s = S.eq[e.dataset.a === 'w1' ? 'zbran' : 'zbran2'],
        k = e.dataset.a === 'w1' ? '1' : '2';
      if (!s)
        return {
          ic: ic('fist'),
          h: 'Pěsti',
          p: 'Zbraň nasadíš v batohu.',
          r: [
            ['rána', ranaPesti().join('–')],
            ['akce', 3]
          ],
          d: key(k)
        };
      const v = vec(s, e, t);
      v.r = v.r!.filter(x => x[0] !== 'váha' && x[0] !== 'hodnota');
      const c = t.G.F?.cena(s);
      if (c)
        v.r = [
          ['rána stojí', mn(c[0], 'akci', 'akce', 'akcí') + (c[1] ? ', bez nábojů jen pěstí' : ''), c[1] ? -1 : 0],
          ...v.r!.filter(x => x[0] !== 'jedna rána' && x[0] !== 'zaseknutí')
        ];
      // v boji i s tím, co s ní udělá mráz
      if (t.G.F?.selze(s)) v.r!.splice(1, 0, ['zasekne se', t.G.F.selze(s) + ' %', -1]);
      v.d = S.hold === (k === '1' ? 'zbran' : 'zbran2') ? 'Máš ji v ruce.' : `${key(k)}: vzít do ruky.`;
      return v;
    }
  ],
  [
    '[data-a=boots]',
    () => ({
      ic: ic(S.boots ? 'boots' : 'slip'),
      h: S.boots ? 'Obuto' : 'V ponožkách',
      p: S.boots ? 'V domech, kde se zouvají, tím kazíš klid.' : 'O 35 % tišší. Boty teď ale nehřejí, nekryjí a neplatí nic, co mají navíc.',
      d: `${key('X')}: ${S.boots ? 'zout se' : 'obout se'}.`
    })
  ],
  [
    '[data-a=pliz]',
    (_, t) => ({
      ic: ic('pliz'),
      h: document.querySelector('[data-a=pliz].on') ? 'Plížíš se' : 'Plížit se',
      p: 'Pomalu a potichu. Koho překvapíš, toho první rána bolí víc.',
      r: [
        ['plížení je slyšet na', metry(dalekKrok(t.G, false, true)), 1],
        ['chůze', metry(dalekKrok(t.G, false, false))],
        ['běh', metry(dalekKrok(t.G, true, false)) + ', a unaví', -1],
        ['G', 'hodit kamínek, ať se jdou podívat jinam']
      ],
      d: `${key('C')}: ${document.querySelector('[data-a=pliz].on') ? 'vstát' : 'přikrčit se'}.`
    })
  ],
  [
    '[data-a=torch]',
    () => {
      const z = svetloZ(),
        b = has(S.inv, z.i),
        lampa = z.i === 'kanystr',
        /** vlak s elektrárnou svítilnu dobíjí, i když svítí */ vlak = proudTu() && S.eq.svetlo?.jm !== 'vecna';
      if (!maSvetlo())
        return {
          ic: ic('torch'),
          h: 'Nemáš čím svítit',
          p: 'Nasaď si baterku nebo petrolejku. Svítí i čelovka na čepici a svítilna na zbrani, ty přidělá dílna.',
          r: [['náhradní baterie', b, b ? 0 : -1]],
          d: ''
        };
      return {
        ic: ic('torch'),
        h: lampa ? 'Petrolejka' : S.eq.svetlo && S.eq.svetlo.i !== 'petrolejka' ? 'Baterka' : celovka() ? 'Čelovka' : 'Svítilna na zbrani',
        p: `${vlak ? 'Na palubě se dobíjí, i když svítíš.' : 'Ve tmě uvidíš dál. Tebe je ale taky vidět.'}${!lampa && S.eq.svetlo?.i === 'petrolejka' ? ' Petrolejka je bez benzínu, svítíš tímhle.' : ''}`,
        r: [
          ...(vlak && nabiti() < 100 ? [['za hodinu', '+30 %', 1] as [string, string, number]] : []),
          [vlak ? 'venku vydrží' : 'vydrží', S.eq.svetlo?.jm === 'vecna' ? 'napořád' : cas(nabiti() / z.k), nabiti() < 15 ? -1 : 0],
          [lampa ? 'kanystry benzínu' : 'náhradní baterie', b, b ? 0 : -1]
        ],
        d: `${key('F')}: ${S.torch ? 'zhasnout' : 'rozsvítit'}.`
      };
    }
  ],
  [
    '.nb[data-a=bag]',
    () => {
      const [m, w] = venkuVydrzi();
      return {
        ic: ic('bag'),
        h: 'Batoh a postava',
        r: [
          ['neseš', `${cs(Math.round(kg() * 10) / 10)} z ${maxKg()} kg`, kg() > maxKg() ? -1 : 0],
          ['venku vydržíš', `${cas(m)} (${w})`, m < 150 ? -1 : 0]
        ],
        p: brzda() ? `Náklad ti bere ${brzda()} % rychlosti. S každým kilem o trochu víc.` : '',
        d: key('I')
      };
    }
  ],
  ['.nb[data-a=postava]', () => ({ ic: ic('body'), h: 'Postava', p: 'Dovednosti, schopnosti a tvoje cesta.', d: key('K') })],
  [
    '.vevl .nb[data-a=base]',
    () => ({ ic: ic('train'), h: 'Vagony', p: 'Tvoje souprava. Ve městech se dají vagony připojit i prodat.', d: key('H') })
  ],
  [
    '.nb[data-a=base]',
    (_, t) =>
      jeOsada(t.ui.G.c)
        ? { ic: ic('stan'), h: 'Osada', p: 'Byt a výroba tady. Domov máš jinde, ale můžeš ho mít i tu.', d: key('H') }
        : { ic: ic('home'), h: 'Domov', p: 'Vybavení bytu, výroba, lidé a tvoje vchody.', d: key('H') }
  ],
  [
    '.nb[data-a=stavba]',
    () => ({ ic: ic('stavba'), h: 'Stavět', p: 'Stroje, pásy a obrana na vlastním dvoře. Jede to samo, i když tu nejsi.', d: key('B') })
  ],
  ['.nb[data-a=map]', () => ({ ic: ic('map'), h: 'Mapa', p: 'Celý Svaz a plán města.', d: key('M') })],
  ['.nb[data-a=radio]', () => ({ ic: ic('radio'), h: 'Rádio', p: 'Kdo se ve tmě ozývá a odkud.', d: key('P') })],
  ['.nb[data-a=rest]', () => ({ ic: ic('moon'), h: 'Čas', p: 'Počkat hodinu nebo se vyspat.', d: key('N') })],
  ['.nb[data-a=zapisnik]', () => ({ ic: ic('zapisnik'), h: 'Zápisník', p: 'Co máš rozdělané, co se stalo a kde se co bere.', d: key('J') })],
  // dům
  [
    '#dum .dmv',
    (_, t) => {
      const F = t.G.floor;
      if (!F) return null;
      const zly = t.G.house(F.b.id, F.sec).klid < 30;
      return {
        ic: ic('keys'),
        h: 'Domovník',
        p: zly ? 'Má klíče od vchodu. Dům je proti tobě, takže se s ním budeš prát.' : 'Má klíče od vchodu. Domluv se s ním, pohroz mu, nebo bojuj.',
        d: 'Klik: jít k němu.'
      };
    }
  ],
  [
    '#dum .klid',
    (_, t) => {
      const F = t.G.floor;
      if (!F) return null;
      const k = t.G.house(F.b.id, F.sec).klid;
      return {
        ic: ic('quiet'),
        h: 'Klid domu',
        s: Math.round(k) + ' %',
        p: k >= 60 ? 'Nájemníci si tě nevšímají.' : k >= 30 ? 'Vědí o tobě. Ještě jsou zdvořilí.' : 'Jdou po tobě.',
        r: [
          ['nad 60', 'mají klid'],
          ['pod 30', 'útočí', k < 30 ? -1 : 0],
          ['samo se vrací', '+5 za hodinu']
        ],
        d: 'Kazí ho porušená pravidla, rámus a střelba.'
      };
    }
  ],
  [
    '#dum .en',
    e => {
      const r = RULES[e.dataset.a!.slice(2)],
        bad = e.classList.contains('rd');
      return { ic: ic(r.ic), h: r.cs, p: r.how + '.', d: bad ? 'Zrovna ho porušuješ.' : 'Dodržuješ ho.' };
    }
  ],
  ['.mk', znacka],
  [
    '.ptr',
    (e, t) => {
      const k = e.dataset.k || '',
        i = [...e.parentElement!.querySelectorAll('.ptr')].indexOf(e);
      // v boji ukazuje na konkrétního soupeře
      const F = t.G.F,
        s = t.ui.sipky[i];
      if (F && s) {
        const u = F.foes.find(u => u.x === s[0] && u.z === s[1]);
        return {
          ic: ic('skull'),
          h: s[4]! > 1 ? s[4] + '× soupeř' : u ? u.name || u.foe!.cs : 'Soupeř',
          p: u && !u.vis ? 'Mimo dohled, prozradil se zvukem.' : 'Mimo obrazovku.',
          d: 'Klik: ukáže, kde je.'
        };
      }
      return SIPKA[k]
        ? {
            ic: ic(k),
            h: k === 'home' ? doBytu(t.ui.G.c) : SIPKA[k][0],
            p: SIPKA[k][1],
            r: t.ui.sipky[i]?.[5] as Row[] | undefined,
            d: k === 'skull' ? undefined : 'Klik: dojít tam.'
          }
        : null;
    }
  ],
  // boj
  [
    '.fc',
    (e, t) => {
      const u = t.G.F?.foes[+(e.dataset.a || '').slice(2)];
      return u ? sance(u, t) : null;
    }
  ],
  [
    '.fm',
    (e, t) => {
      for (const [u, x] of t.ui.fms) if (x === e) return sance(u, t);
      return null;
    }
  ],
  [
    '.prt [data-a]',
    e => {
      const p = e.dataset.a!.slice(2) as Part,
        [z, k, cs, t] = MIR[p];
      return {
        ic: ic({ hlava: 'head', telo: 'body', ruce: 'fist', nohy: 'leg' }[p]),
        h: 'Mířit: ' + cs,
        p: cap(t) + '.',
        r: [
          ['zásah', z ? sg(z) + ' %' : 'beze změny', z ? -1 : 0],
          ['rána', '×' + String(k).replace('.', ','), k > 1 ? 1 : k < 1 ? -1 : 0]
        ],
        d: key('Q')
      };
    }
  ],
  [
    '.apx',
    (_, t) => ({
      ic: ic('bolt'),
      h: 'Akce',
      s: `${t.G.F?.ap ?? ''} z ${maxAp()}`,
      p: 'Co stihneš v jednom tahu.',
      r: [
        ['krok', 1],
        ['rána a věc z batohu', 'číslo vlevo nahoře']
      ]
    })
  ],
  [
    '[data-a=skill]',
    (_, t) => {
      const k = SKILL[S.cls] || SKILL.hornik,
        F = t.G.F;
      return {
        ic: ic(k.ic),
        h: k.cs,
        p: k.t,
        r: [
          ['stojí', mn(k.ap, 'akce', 'akce', 'akcí')],
          ['znovu za', mn(k.cd, 'tah', 'tahy', 'tahů')],
          ...(S.cls === 'kuchar'
            ? [
                ['dosah', mn(VODA, 'pole', 'pole', 'polí')] as Row,
                ...(F
                  ? [
                      ((v): Row => ['opaří', (v.u ? v.u.name || v.u.foe!.cs : 'nikoho') + (v.ne && v.u ? ', ' + v.ne : ''), v.ne ? -1 : 1])(
                        F.naVodu()
                      )
                    ]
                  : [])
              ]
            : []),
          // kdo neustoupí, na toho je morálka krátká: ať je to vidět dřív než ty tři akce
          ...(S.cls === 'hudebnik' && F?.foes.some(neustoupi)
            ? [
                [
                  F.foes.every(neustoupi) ? 'tady' : 'neplatí na',
                  F.foes.every(neustoupi) ? 'nikdo neustoupí' : [...new Set(F.foes.filter(neustoupi).map(u => u.name || u.foe!.cs))].join(', '),
                  -1
                ] as Row
              ]
            : []),
          ...(F?.cd ? [['ještě čekáš', mn(F.cd, 'tah', 'tahy', 'tahů'), -1] as Row] : [])
        ]
      };
    }
  ],
  ['[data-a=end]', () => ({ h: 'Konec tahu', p: 'Zbylé akce propadnou a hrají oni.', d: key('mezerník') })],
  [
    '[data-a=flee]',
    e => ({
      h: 'Utéct',
      p: 'Uvnitř dveřmi nebo po schodech, venku když jsou aspoň deset kroků daleko.',
      r: [['stojí', '2 akce'], ...(e.dataset.ne ? [['teď ne', e.dataset.ne, -1] as Row] : [])]
    })
  ],
  // batoh
  [
    '.btv .tb[data-c]',
    e => {
      const k = e.dataset.c as Cat | 'vse',
        L = S.inv.filter(s => k === 'vse' || it(s).cat === k || (k === 'zbran' && it(s).cat === 'naboje'));
      return {
        h: e.dataset.tt || '',
        r: [
          ['v batohu', L.reduce((a, s) => a + s.n, 0) + ' ks'],
          ['váží', cs(Math.round(L.reduce((a, s) => a + it(s).kg * s.n, 0) * 10) / 10) + ' kg']
        ]
      };
    }
  ],
  [
    '.vyf .sl',
    (e, t) => {
      const s = S.eq[e.dataset.s as Slot];
      return s ? vec(s, e, t) : { h: e.dataset.tt || '', p: 'Prázdné. Přetáhni sem věc z batohu.' };
    }
  ],
  [
    '.atr2 span',
    e => {
      const a = (Object.keys(ATTR) as Attr[]).find(k => e.dataset.tt?.startsWith(ATTR[k][0]));
      return a ? vlastnost(a) : null;
    }
  ],
  ['[data-a2]', e => vlastnost(e.dataset.a2 as Attr)],
  [
    '.sts > div, .btc > div',
    e => {
      const n = e.firstChild?.textContent || '';
      // v batohu stojí za číslem ještě rozdíl proti vybrané věci, ten do nadpisu nepatří
      return STAT[n] ? { h: cap(n), s: e.querySelector('b')?.firstChild?.textContent || '', p: STAT[n], r: stats(n) } : null;
    }
  ],
  [
    '.prk .tag',
    e => {
      const p = PERKS.find(x => e.textContent!.startsWith(x.cs));
      return p
        ? {
            ic: ic(p.ic),
            h: p.cs,
            s: `${S.perks[p.id]} z ${p.max || 1}`,
            p: p.t ? p.t(S.perks[p.id]) + '.' : undefined,
            r: (Object.entries(p.m) as [Mod, number][]).map(([m, v]) => [MOD[m][0], hodnota(m, v * S.perks[p.id])])
          }
        : null;
    }
  ],
  [
    '.doll .rank',
    () => {
      const w = Object.values(S.cities).reduce((a, c) => a + rozsviceno(c), 0),
        n = RANKS.find(r => r[0] > w);
      return { h: rank(w), p: 'Hodnost podle rozsvícených oken ve všech městech.', r: [['okna', w], ...(n ? [[n[1], `od ${n[0]}`] as Row] : [])] };
    }
  ],
  // domov
  [
    '.bs .tag',
    (e, t) => {
      const k = e.dataset.tt || '',
        c = t.G.c;
      if (k.startsWith('Rozsv'))
        return {
          ic: ic('window'),
          h: 'Rozsvícená okna',
          s: String(t.G.windows()),
          p: 'Tvůj byt a byty, kde bydlí lidé.',
          d: 'Víc světla taky víc láká nájezdníky.'
        };
      if (k.startsWith('Obrana')) {
        const q = t.G.hrozba(),
          D = TAHY[q.t],
          k0 = panDomova(c),
          hl = hlidkuji(c).length + naHlidce(c);
        // pán kraje už nevládne: sem nikdo nechodí a je dobré to vědět
        if (!q.vi && !k0) return { ic: ic('armor'), h: 'Klidné noci', p: 'V tomhle kraji už nikdo nikoho neposílá.', r: [['obrana', q.def]] };
        return {
          ic: ic('armor'),
          h: 'Příští nájezd',
          p: q.vi ? `Dnes v noci. ${q.stopa}.` : 'Dnes v noci klid. Tolik by jich přišlo příště.',
          r: [
            ...(D.jak === 'nic' && q.vi
              ? []
              : ([
                  ['oni', q.atk],
                  ['ty', q.def, q.def >= q.atk ? 1 : -1],
                  ['dvůr se ubrání', t.G.ubrani(q) + ' %']
                ] as Row[])),
            ['hlídači', hl],
            ...(q.n
              ? ([
                  ['kulomety', t.G.yard.y.m.filter(m => m.k === 'kulomet' && m.hp > 0).length],
                  ['zábrany a zdi', t.G.yard.tally('plot') + t.G.yard.tally('zed')],
                  ...(t.G.kourem() >= 0.5 ? [['kouř přiláká', `+${Math.round(t.G.kourem())}`, -1]] : [])
                ] as Row[])
              : []),
            ...((q.vi ? [['nejspíš', D.cs.toLowerCase()]] : []) as Row[]),
            ...((k0 ? [['posílá je', jmenoPana(k0)]] : []) as Row[])
          ],
          d: q.vi ? 'Pomůže: ' + D.rada + '.' : 'Pomůžou kulomety s náboji, zábrany, hlídači a zbrojnice.'
        };
      }
      if (k.startsWith('Jídlo'))
        return { ic: ic('food'), h: 'Jídlo celkem', p: 'Doma i v batohu. Každý z party sní jedno denně.', r: [['strávníků', jedlici(c).length]] };
      return null;
    }
  ],
  [
    '.cd .lv',
    (e, _t) => {
      const n = e.parentElement!.textContent!.trim(),
        s = STATIONS.find(x => n.startsWith(x.cs));
      return s
        ? { ic: ic(s.ic), h: s.cs, r: s.fx.map((f, i) => [['1. stupeň', '2. stupeň', '3. stupeň'][i], f, (_t.G.c.stations[s.id] || 0) > i ? 1 : 0]) }
        : null;
    }
  ],
  // rozhovor, dveře, příhody, obchod
  [
    '.nm .tag',
    (_, t) => {
      const n = t.ui.kdo;
      return n?.known
        ? { ic: ic(TRAIT[n.trait][1]), h: cap(TRAIT[n.trait][0]), p: POVAHA[n.trait] }
        : { ic: ic('dice'), h: 'Povaha', p: 'Poznáš ji, až něco dáš nebo se zeptáš.' };
    }
  ],
  [
    '.trd [data-d=hagg]',
    () => ({ ic: ic('conv'), h: 'Smlouvat', p: 'Vyjde: spokojí se s míň. Nevyjde: urazí se, počtvrté odejde.', r: [['pomáhá', 'Výřečnost']] })
  ],
  ['.trd svg', () => ({ ic: ic('scales'), h: 'Váhy', p: 'Vlevo co dáváš, vpravo co chceš. Zelená šipka: platí.' })],
  // siréna, nastavení
  [
    '.w .pp > div:has(> .mono)',
    e => {
      const t = e.firstElementChild?.textContent;
      return t === 'Oni'
        ? { h: 'Síla nájezdu', p: 'Kolik jich je a jak dlouho už hraješ. Opravená trať v kraji jim bere sílu.' }
        : t === 'Dvůr'
          ? { h: 'Síla dvora', p: 'Kulomety s náboji, zábrany, hlídači, zbrojnice.' }
          : null;
    }
  ],
  ['[data-w="1"]', e => (e.textContent!.includes('Jít ven') ? { h: 'Jít ven', p: 'Budeš u toho: opravuješ, dobíjíš a bojuješ. Dům pomáhá.' } : null)],
  ['[data-w="0"]', e => (e.textContent!.includes('Ubrání') ? { h: 'Nechat to na dvoru', p: 'Rozhodnou jen čísla nahoře a kousek štěstí.' } : null)],
  [
    '.ra [data-q]',
    e => ({
      h: 'Obraz: ' + e.textContent,
      p: ['Pro slabší počítač: bez stínů lamp a mlhy.', 'Stíny a mlha, menší rozlišení.', 'Všechno.'][+e.dataset.q!]
    })
  ],
  [
    '.w [data-d="0"], .w [data-d="1"], .w [data-d="2"]',
    e => ({ h: 'Nebezpečí: ' + e.textContent, r: [['síla nepřátel', ['−24 %', 'běžná', '+30 %'][+e.dataset.d!]]] })
  ],
  // dvůr
  ['.sk[data-s^="k:"]', (e, t) => vyroba(e.dataset.s!.slice(2) as Stavba, t)],
  [
    '.stm .kw',
    (_, t) => {
      const Y = t.G.yard;
      return {
        ic: ic('bolt'),
        h: 'Proud',
        p: 'Kolik stroje chtějí a kolik zdroje dají. Když chybí, jedou pomaleji.',
        r: [
          ['chtějí', Math.round(Y.kwNeed) + ' kW'],
          ['dávají', Math.round(Y.kw) + ' kW', Y.kw >= Y.kwNeed ? 1 : -1]
        ],
        d: 'Co spojíš sloupy, to je jedna síť. I druhý dvůr, stačí dráty dotáhnout uličkou mezi nimi.'
      };
    }
  ],
  ['.stc [data-s=f]', () => ({ h: 'Zrychlit čas', p: 'Dvůr běží pětkrát rychleji. Tobě taky ubývá jídlo a voda.' })],
  ['.stc [data-s=r]', () => ({ h: 'Otočit', d: key('R') })],
  ['.stc [data-s=b]', () => ({ h: 'Bourat', p: 'Materiál se vrátí. Uklidí i vraky, stromy a sutiny.', d: key('X') })],
  ['.stj .hp', () => ({ h: 'Stav stroje', p: 'Na nule přestane jet. Oprav ho.' })],
  [
    '.stj .mono.sm',
    e =>
      e.textContent!.includes('proud')
        ? { h: 'Proud', p: 'Bez proudu jede stroj na ruční pohon, tedy na půl.', d: 'Postav kotel a sloup poblízku.' }
        : null
  ],
  [
    '.stj .c1',
    (e, t) => {
      const i = (e.querySelector('[data-i]') as HTMLElement)?.dataset.i;
      if (!i) return null;
      const am = !!e.closest('.flw') && /\//.test(e.textContent || '') && i === 'naboje9';
      return am
        ? { ic: `<i class="ti">${im(i)}</i>`, h: 'Náboje v kulometu', p: `Vejde se ${KULOMET.max}. Dosype je pás nebo tlačítko Nabít.` }
        : vec({ i, n: 1 }, e, t);
    }
  ]
];
export { FOES, MYRULES };
