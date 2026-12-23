// Vysvětlivky: jedna plovoucí cedulka pro celé rozhraní. Najede se myší (prstem podržet) a řekne, co to je, kolik to dělá a co s tím.
// Pravidla jsou dole v RULE: [výběr prvku, co o něm říct]. Bere se nejbližší prvek směrem ven, který něco umí říct.
import { ohni } from '../core/rod';
import type { Ui } from './ui';
import { prizen, boureDne, propusti, prehrati, svetloZ } from '../core/state';
import { S, St, it, has, kg, maxKg, maxHp, maxAp, mod, need, lasts, temp, pocasi, hour, clamp, val } from '../core/state';
import { Slot, Cat, QN } from '../data/items';
import { UPR } from '../data/dilna';
import { JM } from '../data/pojmenovane';
import { uziti } from '../data/uziti';
import { jidloZ, sytost, ucinkyJidla } from '../game/hrnec';
import { ATTR, Attr, FOES, JOBS, MOD, MYRULES, PERKS, RULES, STATIONS, TRAIT, Trait, rank, RANKS } from '../data/rules';
import { DRUHY_NAJEZDU } from '../data/najezdy';
import { KULOMET, RUCNE, STAVBY } from '../data/vyroba';
import { cenaStroje } from '../game/vliv';
import type { Stavba } from '../data/vyroba';
import { CITIES } from '../data/cities';
import { POV, rodem } from '../data/postava';
import { SKILL, KAM as MIR, Part } from '../game/combat';
import { worth } from '../game/people';
import { hodiny, slunce, POCASI } from '../game/nebe';
import { VENKU_D } from '../game/venku';
import { AUT } from '../data/auta';
import { radkyKraje } from '../game/pravidla';
import { krajS } from '../core/state';
import type { Unit } from '../game/units';
import { hk } from '../game/game';
import { ic, im, facts, qn, U, vw, vh, obr } from './kit';
import { ITEMS } from '../data/items';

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
const hod = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;
const key = (k: string) => `Klávesa ${k}`;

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
  free: { t: T; x: number; y: number } | null = null;
  constructor(public ui: Ui) {
    this.e.id = 'tip';
    this.e.className = 'dk';
    ui.root.append(this.e);
    const r = ui.root;
    r.addEventListener('pointerover', e => {
      if (e.pointerType === 'mouse' && !this.ticho) this.over(e.target as HTMLElement);
    });
    r.addEventListener('pointermove', e => {
      this.x = e.clientX;
      this.y = e.clientY;
      const o = this.ticho;
      if (!o || e.buttons || Math.hypot(e.clientX - o[0], e.clientY - o[1]) < 5) return;
      this.ticho = null;
      if (e.pointerType === 'mouse') this.over(e.target as HTMLElement);
    });
    r.addEventListener('pointerleave', () => this.hide());
    // prstem: podržet; ťuknutí po podržení už nic nespustí
    r.addEventListener(
      'pointerdown',
      e => {
        this.x = e.clientX;
        this.y = e.clientY;
        clearTimeout(this.hold);
        this.hide();
        this.ticho = null;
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
    this.fit(obr(a));
  }
  hide() {
    clearTimeout(this.wait);
    if (this.at || this.free) this.warm = performance.now();
    this.at = null;
    this.free = null;
    this.e.classList.remove('on');
  }
  /** Cedulka u myši, pro věci nakreslené na plátně (města na mapě). */
  say(t: T | null, x = this.x, y = this.y, bok = false) {
    if (!t) {
      if (this.free) this.hide();
      return;
    }
    this.at = null;
    this.free = { t, x, y };
    this.html = this.draw(t);
    this.e.innerHTML = this.html;
    this.e.classList.add('on');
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
    return `<h4>${t.ic || ''}<span>${t.h}</span>${t.s ? `<small>${t.s}</small>` : ''}</h4>${t.p ? `<p>${t.p}</p>` : ''}${t.r?.length ? `<dl>${t.r.map(([a, b, q]) => `<dt>${a}</dt><dd class="${q === 1 ? 'ok' : q === -1 ? 'no' : ''}">${b}</dd>`).join('')}</dl>` : ''}${t.d ? `<em>${t.d}</em>` : ''}`;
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
    if (!this.at || (this.tick -= dt) > 0) return;
    this.tick = 0.3;
    let r = this.at.isConnected ? this.find(this.at) : null;
    if (!r) r = this.find(document.elementFromPoint(this.x, this.y) as HTMLElement);
    if (!r) return this.hide();
    this.at = r[0];
    const h = this.draw(r[1]);
    if (h !== this.html) {
      this.html = h;
      this.e.innerHTML = h;
    }
    this.fit(obr(this.at));
  }
}

// ——— co o čem říct ———
/** Věc z obrázku: itm() a im() do něj píšou, co to je. */
const stack = (e: HTMLElement): St => ({
  i: e.dataset.i!,
  n: +(e.dataset.n || 1),
  q: +(e.dataset.q || 0),
  m: e.dataset.m ? JSON.parse(e.dataset.m) : undefined,
  ...(e.dataset.x ? JSON.parse(e.dataset.x) : {})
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
const KDE: Record<string, string> = {
  srot: 'Kopej z haldy šrotu, vraky na dvoře.',
  uhli: 'Kopej z uhelné haldy.',
  cihly: 'Kopej z rozvalin.',
  prkna: 'Rozeber nábytek, kopej z rozvalin.',
  ocel: 'Dělá ji pec ze šrotu a uhlí.',
  soucastky: 'Dělá je dílna na dvoře, zbydou i ze spotřebičů.',
  drat: 'Dělá ho dílna na dvoře z oceli.',
  hrebiky: 'Dělá je dílna na dvoře z oceli.',
  zarovka: 'Dělá je elektrodílna, visí v bytech.',
  elektronka: 'Dělá je elektrodílna, bývají v rádiích.'
};
const vec = (s: St, e: HTMLElement, t: Tip): T => {
  const d = it(s),
    F = facts(s).filter(f => (f !== d.hint && !/ kg$/.test(f)) || /nosnost/.test(f));
  const r: Row[] = [];
  for (const f of F) {
    const a = f.match(/^(\d+) akce$/),
      k = a ? ['', 'jedna rána', a[1] + ' akcí'] : f.match(/^(.*?)\s+([+−]?[\d–]+.*)$/);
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
  if (d.ammo) r.push(['náboje', `${ITEMS[d.ammo].cs}, máš ${has(S.inv, d.ammo)}`, has(S.inv, d.ammo) ? 0 : -1]);
  r.push(['váha', `${cs(Math.round(d.kg * s.n * 100) / 100)} kg`]);
  const tr = e.closest('.trd') && t.ui.kup,
    k = e.dataset.k?.[0];
  if (tr && k) r.push(['cena tady', cs(Math.round(worth(tr, s, k === 'a' || k === 'x') * 10) / 10)]);
  else r.push(['cena', Math.round(val(s))]);
  const own = t.G ? t.G.count(s.i) : 0;
  if (!d.slot && !e.closest('.btv,.trd') && own) r.push(['doma i u sebe', own]);
  if (s.o && s.o > 4) r.push(['opotřebení', Math.round(s.o) + ' %', s.o > 45 ? -1 : 0]);
  for (const u of s.up || []) r.push([UPR[u].cs.toLowerCase(), UPR[u].t, 1]);
  if (d.ochr) r.push(['proti záření', d.ochr + ' %', 1]);
  const jidlo = s.i === 'esus' && s.u ? jidloZ(s) : null;
  if (jidlo) {
    r.unshift(['jídlo', sg(sytost(s))]);
    for (const [a, b] of ucinkyJidla(jidlo)) r.push([a.toLowerCase(), b, 1]);
  }
  const U = uziti(s.i);
  return {
    ic: `<i class="ti">${im(s.i)}</i>`,
    h: (jidlo ? jidlo.cs : d.cs) + (s.n > 1 ? ` ×${s.n}` : ''),
    s: s.jm ? 'má jméno' : qn(s) || (d.slot ? KAM[d.slot] : ''),
    p: s.jm ? cap(JM[s.jm].t) + '.' : d.hint ? cap(d.hint) + '.' : KDE[s.i] || '',
    r: U.length && !jidlo ? [...r, ['hodí se', U.slice(0, 3).join(', ')]] : r,
    d: d.slot && t.ui.lepsi(s) && !e.closest('.vyf,.wp') ? '▲ lepší, než co máš na sobě' : ''
  };
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const CO: Record<string, [string, string, string]> = {
  food: ['Jídlo', 'Ubývá pořád, spánkem pomaleji.', 'Sněz něco z batohu.'],
  water: ['Voda', 'Ubývá rychleji než jídlo.', 'Napij se. Tavič na dvoře ji dělá ze sněhu.'],
  warm: ['Teplo', 'Rozhoduje oblečení a to, kde stojíš.', 'Ohřej se u sudu, kamen, kotle nebo pece.'],
  nrg: ['Odpočinek', 'Ubývá, dokud jsi vzhůru.', 'Vyspi se doma. Pomůže i sgušonka nebo čaj.'],
  rad: ['Záření', 'Přibývá v kráterech, samo nezmizí.', 'Pomůže jód. Plynovka ho zastaví skoro celé.']
};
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
    r.push(['tady', f > 0.02 ? 'ohříváš se' : f < -0.02 ? 'mrzneš' : 'drží se', f > 0.02 ? 1 : f < -0.02 ? -1 : 0]);
    if (f < 0) r.push(['vydrží', cas(v / -f), v / -f < 90 ? -1 : 0]);
  } else r.push(['vydrží', cas(v / -f), v / -f < 120 ? -1 : 0]);
  if (ved >= 1 && (k === 'warm' || k === 'water' || k === 'nrg'))
    r.push(k === 'warm' ? ['vedro', 'svlékni se'] : ['vedro ubírá', `o ${Math.round(ved * (k === 'water' ? 6 : 5))} % víc`, -1]);
  r.push(['na nule', 'ubývá zdraví', v <= 0 ? -1 : 0]);
  return { ic: ic(k), h, p, r, d: k === 'nrg' ? 'Klik: odpočinek.' : 'Klik: co z batohu pomůže.' };
};
const VLIV: Record<Attr, [string, number, string][]> = {
  sil: [
    ['nosnost', 3.5, 'kg'],
    ['rány zblízka', 7, '%'],
    ['vyrážení dveří', 6, '%'],
    ['vyhrožování', 5, '%']
  ],
  mrs: [
    ['akce v boji', 0.5, ''],
    ['přesnost', 2, '%'],
    ['úhyb', 2.5, '%'],
    ['zámky', 5, '%'],
    ['ticho', 3, '%']
  ],
  vyd: [
    ['zdraví', 9, ''],
    ['teplo', 1, '°']
  ],
  roz: [
    ['zkušenosti', 3, '%'],
    ['léčení', 6, '%'],
    ['sluch za dveřmi', 9, '%']
  ],
  vyr: [
    ['řeči', 5, '%'],
    ['ceny', 4, '%']
  ],
  ste: [
    ['kořist', 4, '%'],
    ['vzácné věci', 7, '%'],
    ['kritický', 1.5, '%']
  ]
};
const vlastnost = (a: Attr): T => ({
  ic: ic(ATTR[a][1]),
  h: ATTR[a][0],
  s: String(S.a[a]),
  p: 'Každý bod přidá:',
  r: VLIV[a].map(([n, v, u]) => [n, `${sg(v)}${u ? ' ' + u : ''}`])
});
const STAT: Record<string, string> = {
  zdraví: 'Kolik ran vydržíš. Zvedá Výdrž a úroveň.',
  akce: 'Kolik toho stihneš v jednom tahu. Zvedá Mrštnost.',
  ochrana: 'O kolik je menší každá rána, kterou dostaneš.',
  teplo: 'Do jaké zimy tě oblečení udrží.',
  přesnost: 'Přičítá se ke každé ráně.',
  kritický: 'Šance na ránu ×1,8.',
  úhyb: 'O kolik hůř tě trefí.',
  ticho: 'O kolik později si tě všimnou.'
};
const stats = (n: string): Row[] =>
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
const sance = (u: Unit, t: Tip): T => {
  const F = t.G.F!,
    f = u.foe!,
    r: Row[] = [
      ['životy', `${Math.max(0, Math.ceil(u.hp))} / ${u.max}`],
      ['jeho rána', `${Math.round(f.dmg[0] * u.k)}–${Math.round(f.dmg[1] * u.k)}`],
      ['pancíř', f.arm]
    ];
  if (F.my) {
    const c = F.chance(u);
    if (!c) r.push(['zásah', 'nedosáhneš na něj', -1]);
    else {
      const [a, b] = F.odhad(u);
      r.push(['tvůj zásah', c + ' %', c > 74 ? 1 : c < 40 ? -1 : 0], ['tvoje rána', `${a}–${b}`]);
      for (const [n, v] of F.rozpis(u)) r.push(['  ' + n, sg(Math.round(v)) + ' %', n === 'základ' ? 0 : v > 0 ? 1 : -1]);
    }
  }
  if (!f.boss && f.id !== 'domovnik') r.push(['morálka', Math.max(0, Math.round(u.mor)), u.mor < 45 ? 1 : 0]);
  return {
    h: u.name || f.cs,
    s: f.boss
      ? 'šéf'
      : u.elite
        ? 'silnější kus'
        : { strelec: 'střílí', smecka: 'smečka', odstrel: 'odstřelovač', velitel: 'velí', zblizka: 'zblízka' }[f.ai],
    p: f.hod ? 'Umí házet. Hlídej si červený kruh.' : '',
    r,
    d: F.my ? 'Klikni a udeříš.' : ''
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
  opravna: 'Bere součástky ze zásob, dosáhne 16 metrů.',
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
  if (d.kw) r.push([d.kw > 0 ? 'chce proud' : k === 'akumulator' ? 'dá až' : 'dává proud', Math.abs(d.kw) + ' kW', d.kw > 0 ? 0 : 1]);
  if (d.kw && d.kw > 0 && umi.length) r.push(['bez proudu', `jede na ${RUCNE * 100} %`]);
  if (d.mraz) r.push(['zamrzá pod', `${d.mraz} °C`.replace('-', '−')]);
  for (const [i, n] of cenaStroje(k as any)) {
    const h = t.G.count(i);
    r.push(['stojí ' + it(i).cs.toLowerCase(), `${n} (máš ${h})`, h >= n ? 1 : -1]);
  }
  return { h: d.cs, p: cap(d.h) + '.', r, d: RADY_STROJ[k] || (d.recs && !umi.length ? 'V tomhle kraji nemá co dělat.' : '') };
};
const znacka: Say = (e, t) => {
  let k = '';
  for (const [a, r] of t.ui.marks) if (r.e === e) k = a;
  if (!k) return null;
  const G = t.G,
    m = t.ui.marks.get(k)!.m,
    run = 'Klik: dojdi tam. Dvojklik: běž.';
  if (k[0] === 'u' && k !== 'up') {
    const u = G.units.find(q => 'u' + q.id === k);
    if (u?.side === 'zly')
      return {
        h: m.l || '',
        r: [
          ['životy', u.max],
          ['jeho rána', `${Math.round(u.foe!.dmg[0] * u.k)}–${Math.round(u.foe!.dmg[1] * u.k)}`]
        ],
        d: u.vis ? 'Klik: začít boj, první tah máš ty.' : ''
      };
    return { h: m.l || '', p: u?.npc?.trader ? 'Má věci na výměnu.' : 'Nevíš, jak se zachová.', d: 'Klik: promluvit.' };
  }
  if (k[0] === 'e' && k !== 'ex') {
    const [b, s] = k.slice(1).split('/').map(Number),
      h = G.c.houses[hk(b, s)];
    return {
      h: m.l || 'Vchod',
      p: h?.mine ? 'Vchod je tvůj.' : h ? (h.klid < 30 ? 'Dům je vzhůru, čekají tě.' : 'Tady už jsi byl.') : 'Tady jsi ještě nebyl.',
      r:
        h && !h.mine
          ? [['klid', Math.round(h.klid) + ' %', h.klid < 30 ? -1 : 0], ...(h.rules || []).map(q => ['pravidlo', RULES[q].how.toLowerCase()] as Row)]
          : [],
      d: run
    };
  }
  if (k[0] === 'd' && k !== 'dn') {
    const d = G.lvl.doors.find(q => 'd' + q.id === k);
    if (m.ic === 'home') return { h: 'Tvůj byt', p: 'Tady svítíš ty.', d: run };
    return {
      h: m.l || 'Dveře',
      p: d?.brick ? 'Zazděné. Projít nejde.' : d?.open ? 'Otevřeno.' : d?.lock ? 'Zamčeno.' : 'Odemčeno.',
      r:
        d && d.lock && !d.open
          ? [
              ['zámek', '▮'.repeat(d.lock)],
              ['šperhák', G.lockChance(d) + ' %'],
              ['silou', G.crowChance(d) + ' %, rámus']
            ]
          : [],
      d: 'Klik: poslechnout si, co je za nimi.'
    };
  }
  if (k[0] === 'h') return { h: 'Halda', p: 'Dá se kopat rukama, nebo k ní postav rypadlo a kope samo.', d: run };
  if (k[0] === 'm')
    return {
      h: m.l || '',
      p: m.c.includes('p') ? 'Rozbitý stroj. Oprava stojí míň než nový.' : m.c === 'x' ? 'Kulometu docházejí náboje.' : 'Stroj zrovna stojí.',
      d: 'Klik: ukázat, co mu chybí.'
    };
  if (k[0] === 'x') return { h: 'Rozebrat', p: 'Prázdný nábytek. Zbude z něj materiál.', d: run };
  if (k[0] === 'b')
    return {
      h: m.l || '',
      p:
        m.ic === 'lock'
          ? 'Trezor. Chce to klíč nebo šikovné ruce.'
          : m.ic === 'crate'
            ? 'Tady jsi už hledal, něco tam zbylo.'
            : 'Ještě neprohledané.',
      d: run
    };
  const X: Record<string, [string, string]> = {
    up: ['Nahoru', 'Čím výš, tím silnější nájemníci i lepší kořist.'],
    dn: ['Dolů', ''],
    ex: ['Ven', 'Na dvůr.'],
    gift: ['Dárek', 'Pravidlo domu: nech u vchodu nějakou věc.'],
    bed: ['Postel', 'Vyspat se nebo počkat.'],
    set: ['Rozsvítit byt', 'Připojí byt k tvým: další postele a další okno.'],
    ponk: ['Dílna', 'Výroba a vylepšování výbavy.'],
    vys: ['Vysílačka', 'Mapa země a cesty do dalších měst.']
  };
  if (k.startsWith('voz')) {
    const v = t.G.vozy?.L.get(k.slice(3));
    if (v) {
      const A = AUT[v.t];
      return {
        ic: ic(A.ic),
        h: A.cs,
        p: v.vrak ? 'Vrak. Dá se opravit nebo odtáhnout domů.' : 'Tvoje. Odveze tebe i náklad.',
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
        d: run
      };
    }
  }
  if (/^v\d+$/.test(k)) {
    const p = t.G.city.props[+k.slice(1)],
      d = p && VENKU_D[p.k],
      ne = d?.ne?.(t.G, p);
    if (d)
      return {
        ic: ic(d.ic),
        h: d.cs,
        p: d.t,
        r: [
          ...(ne ? [['teď ne', ne, -1] as Row] : []),
          ['trvá', d.min + ' min'],
          ...(d.dny ? (d.dny >= 1 ? [['znovu za', d.dny === 1 ? 'den' : d.dny + ' dny'] as Row] : []) : [['', 'jen jednou'] as Row])
        ],
        d: ne ? '' : run
      };
  }
  const q =
    X[k] ||
    (k.startsWith('kamna') || k.startsWith('sud')
      ? ['Oheň', 'Ohřeje tě. Trvá to 20 minut.']
      : k.startsWith('nas')
        ? ['Nástěnka', 'Úkoly za odměnu, každý den nové.']
        : null);
  return q ? { h: m.l || q[0], p: q[1], d: run } : { h: m.l || '', d: run };
};
const SIPKA: Record<string, [string, string]> = {
  home: ['Domů', 'Tudy k tvému vchodu.'],
  crate: ['Tip', 'Byt, o kterém jsi slyšel nebo máš v úkolu.'],
  fire: ['Oheň', 'U sudů stávají lidé.'],
  skull: ['Nájezdníci', 'Jdou odtud.']
};
const TAG: Record<string, string> = {
  velkomesto: 'velké město',
  vesmir: 'kosmodrom, družice',
  armada: 'armáda, zbraně',
  jadro: 'atom',
  pristav: 'přístav',
  ropa: 'ropa a plyn',
  ocel: 'hutě',
  zima: 'krutá zima',
  hory: 'hory',
  uhli: 'uhlí',
  poust: 'poušť'
};
/** Město na mapě země. */
export const mesto = (id: string, km: number, been: boolean): T => {
  const c = CITIES.find(x => x.id === id)!;
  return {
    h: c.cs,
    s: ['', 'městečko', 'menší město', 'město', 'velké město', 'přes milion lidí'][c.pop],
    r: [['daleko', km + ' km'], ...c.tags.filter(t => TAG[t] && t !== 'velkomesto').map(t => ['', TAG[t]] as Row)],
    d: been ? 'Tady už máš základnu.' : ''
  };
};

/** data-tip="Nadpis|věta|řádek=hodnota;řádek=hodnota|co s tím" */
const zapis = (e: HTMLElement): T | null => {
  const [h, p, r, d] = e.dataset.tip!.split('|');
  // bublina, která by jen zopakovala nápis, se neukazuje
  if (h && !p && !r && !d && (e.textContent || '').includes(h)) return null;
  return h
    ? {
        ic: e.dataset.tic ? ic(e.dataset.tic) : undefined,
        h,
        p,
        r: (r || '')
          .split(';')
          .filter(Boolean)
          .map(x => {
            const [a, b, q] = x.split('=');
            return [a, b ?? '', q ? (+q as 1) : 0] as Row;
          }),
        d
      }
    : null;
};
const RULE: [string, Say][] = [
  ['[data-tip]', zapis],
  [
    '.it[data-i], .im[data-i]',
    (e, t) => {
      const o = (e.closest('.it[data-i], .sl[data-i]') || e) as HTMLElement;
      return vec(stack(o), o, t);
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
      r: [['zkušenosti', `${S.xp} z ${need(S.lvl)}`]],
      d: S.pts ? 'Čeká na tebe nová úroveň.' : S.volby.length ? 'Můžeš si vybrat schopnost.' : `${key('K')}: vývoj postavy.`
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
    () => ({ ic: ic('star'), h: 'Zkušenosti', p: 'Za boj, hledání, úkoly, stavění i mluvení.', r: [['do další úrovně', need(S.lvl) - S.xp]] })
  ],
  [
    '.clk .w, .clk > div:nth-child(2)',
    (_, t) => {
      const d = hodiny(),
        n = t.G.night() > 0.5,
        nb = pocasi(),
        pj = nb.sila > 0.25 && nb.druh ? (nb.druh === 'snih' && nb.sila > 0.4 ? 'vanice' : nb.druh) : '';
      return {
        ic: ic(pj ? POCASI[pj][1] : n ? 'moon' : 'sun'),
        h: pj ? POCASI[pj][0] : n ? 'Tma' : 'Světlo',
        r: [
          ...((d.up == null
            ? [['slunce', slunce(12.6) > 0 ? 'nezapadá' : 'nevychází']]
            : [[n ? 'svítá v' : 'stmívá se v', hod(n ? d.up : d.dark!)]]) as Row[]),
          ...(prizen('vedci') >= 2 && boureDne() > hour() ? [['dnes vánice od', hod(boureDne()), -1] as Row] : [])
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
          ['tady, kde stojíš', f > 0.02 ? 'ohříváš se' : f < -0.02 ? 'mrzneš' : 'teplo drží', f > 0.02 ? 1 : f < -0.02 ? -1 : 0],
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
        ['<i style="color:#ffcf7a">●</i>', 'domů'],
        ['<i style="color:#cfe0ff">●</i>', 'tip nebo úkol'],
        ['<i style="color:#9fd67a">●</i>', 'lidé'],
        ['<i style="color:#e0503a">●</i>', 'nepřátelé']
      ],
      d: `${key('M')}: mapa města i země.`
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
            ['rána', '2–4'],
            ['akce', 3]
          ],
          d: key(k)
        };
      const v = vec(s, e, t);
      v.r = v.r!.filter(x => x[0] !== 'váha' && x[0] !== 'cena');
      v.d = S.hold === (k === '1' ? 'zbran' : 'zbran2') ? 'Máš ji v ruce.' : `${key(k)}: vzít do ruky.`;
      return v;
    }
  ],
  [
    '[data-a=boots]',
    () => ({
      ic: ic(S.boots ? 'boots' : 'slip'),
      h: S.boots ? 'Obuto' : 'V ponožkách',
      p: S.boots ? 'V domech, kde se zouvají, tím kazíš klid.' : 'O 35 % tišší, ale nehřejí ti boty.',
      d: `${key('X')}: ${S.boots ? 'zout se' : 'obout se'}.`
    })
  ],
  [
    '[data-a=torch]',
    () => {
      const z = svetloZ(),
        b = has(S.inv, z.i),
        lampa = z.i === 'kanystr';
      return {
        ic: ic('torch'),
        h: lampa ? 'Petrolejka' : 'Baterka',
        p: 'Ve tmě uvidíš dál. Tebe je ale taky vidět.',
        r: [
          ['vydrží', cas(S.light / z.k), S.light < 15 ? -1 : 0],
          [lampa ? 'kanystry benzínu' : 'náhradní baterie', b, b ? 0 : -1]
        ],
        d: `${key('T')}: ${S.torch ? 'zhasnout' : 'rozsvítit'}.`
      };
    }
  ],
  [
    '.nb[data-a=bag]',
    () => {
      const [m, w] = lasts();
      return {
        ic: ic('bag'),
        h: 'Batoh a postava',
        r: [
          ['neseš', `${cs(Math.round(kg() * 10) / 10)} z ${maxKg()} kg`, kg() > maxKg() ? -1 : 0],
          ['venku vydržíš', `${cas(m)} (${w})`, m < 150 ? -1 : 0]
        ],
        p: kg() > maxKg() ? 'Přetížený chodíš pomalu.' : '',
        d: key('I')
      };
    }
  ],
  ['.nb[data-a=postava]', () => ({ ic: ic('body'), h: 'Postava', p: 'Dovednosti, schopnosti a tvoje cesta.', d: key('K') })],
  ['.nb[data-a=base]', () => ({ ic: ic('home'), h: 'Domov', p: 'Vybavení bytu, výroba, lidé a tvoje vchody.', d: key('H') })],
  [
    '.nb[data-a=stavba]',
    () => ({ ic: ic('stavba'), h: 'Stavět', p: 'Stroje, pásy a obrana na vlastním dvoře. Jede to samo, i když tu nejsi.', d: key('B') })
  ],
  ['.nb[data-a=map]', () => ({ ic: ic('map'), h: 'Mapa', p: 'Plán města a celý Svaz.', d: key('M') })],
  ['.nb[data-a=rest]', () => ({ ic: ic('moon'), h: 'Čas', p: 'Počkat hodinu nebo se vyspat.', d: key('N') })],
  // dům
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
          ['nad 60', 'dům spí'],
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
  [
    '#gl .gl',
    (e, t) => {
      const i = [...e.parentElement!.children].indexOf(e),
        g = [...t.G.goals()].concat(),
        n = g[i];
      const x = n && e.textContent!.includes(n.cs) ? n : null;
      return x
        ? { ic: ic(x.ic), h: x.cs, p: x.h ? cap(x.h) + '.' : '', r: x.n > 1 ? [['hotovo', `${Math.min(x.have(), x.n)} z ${x.n}`]] : [] }
        : { ic: ic('quest'), h: 'Úkol z nástěnky', p: 'Hotový odevzdej u nástěnky na dvoře.' };
    }
  ],
  ['.mk', znacka],
  [
    '.ptr',
    e => {
      const k = e.dataset.k || '';
      return SIPKA[k] ? { ic: ic(k), h: SIPKA[k][0], p: SIPKA[k][1] } : null;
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
        ['rána', 'číslo vlevo na zbrani'],
        ['věc z batohu', 3]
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
        r: [['stojí', k.ap + ' akcí'], ['znovu za', k.cd + ' tahy'], ...(F?.cd ? [['ještě čekáš', F.cd + ' tahy', -1] as Row] : [])]
      };
    }
  ],
  ['[data-a=end]', () => ({ h: 'Konec tahu', p: 'Zbylé akce propadnou a hrají oni.', d: key('mezerník') })],
  ['[data-a=flee]', () => ({ h: 'Utéct', p: 'Jde to u dveří, na schodech, nebo když jsou daleko.', r: [['stojí', '2 akce']] })],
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
    '.sts > div',
    e => {
      const n = e.firstChild?.textContent || '';
      return STAT[n] ? { h: cap(n), s: e.querySelector('b')?.textContent || '', p: STAT[n], r: stats(n) } : null;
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
            r: Object.entries(p.m).map(([m, v]) => [
              MOD[m as keyof typeof MOD][0],
              sg(v! * S.perks[p.id]) + (MOD[m as keyof typeof MOD][1] === '%' ? ' %' : '')
            ])
          }
        : null;
    }
  ],
  [
    '.doll .rank',
    () => {
      const w = Object.values(S.cities).reduce((a, c) => a + c.own.length, 0),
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
          p: 'Každý byt navíc: 2 postele a vyšší hodnost.',
          d: 'Víc světla taky víc láká nájezdníky.'
        };
      if (k.startsWith('Volné'))
        return { ic: ic('bed'), h: 'Volné postele', s: String(t.G.beds()), p: 'Kolik lidí ještě můžeš vzít k sobě. Přidají je byty a palandy.' };
      if (k.startsWith('Obrana')) {
        const q = t.G.hrozba(),
          hl = c.crew.filter(x => x.job === 'hlida').length;
        return {
          ic: ic('armor'),
          h: 'Příští nájezd',
          p: q.vi ? `Dnes v noci. ${q.stopa}.` : 'Dnes v noci klid. Tolik by jich přišlo příště.',
          r: [
            ['oni', q.atk],
            ['ty', q.def, q.def >= q.atk ? 1 : -1],
            ['hlídači', hl],
            ...(q.n
              ? ([
                  ['kulomety', t.G.yard.y.m.filter(m => m.k === 'kulomet' && m.hp > 0).length],
                  ['zábrany a zdi', t.G.yard.tally('plot') + t.G.yard.tally('zed')],
                  ...(t.G.kourem() >= 0.5 ? [['kouř přiláká', `+${Math.round(t.G.kourem())}`, -1]] : []),
                  ...(q.vi ? [['nejspíš', DRUHY_NAJEZDU[q.f].cs.toLowerCase()]] : [])
                ] as Row[])
              : [])
          ],
          d: q.vi ? 'Pomůže: ' + DRUHY_NAJEZDU[q.f].rada + '.' : 'Pomůžou kulomety s náboji, zábrany, hlídači a zbrojnice.'
        };
      }
      if (k.startsWith('Jídlo'))
        return { ic: ic('food'), h: 'Jídlo celkem', p: 'Doma i v batohu. Každý člověk sní jedno denně.', r: [['lidí', c.crew.length]] };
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
        : { ic: ic('dice'), h: 'Povaha', p: 'Poznáš ji, až mu něco dáš nebo se zeptáš.' };
    }
  ],
  [
    '[data-o=hrozit]',
    () => ({
      ic: ic('threat'),
      h: 'Pohrozit',
      p: 'Buď dá všechno, nebo se začne prát.',
      r: [
        ['pomáhá', 'Síla, zbraň v ruce'],
        ['škodí', 'drsná povaha', -1]
      ]
    })
  ],
  [
    '[data-o=nabrat]',
    (_, t) => ({
      ic: ic('people'),
      h: 'Vzít ho domů',
      p: 'Bude u tebe pracovat a jíst.',
      r: [
        ['pomáhá', 'Výřečnost, dárky, dobrá nálada'],
        ['volné postele', t.G.beds(), t.G.beds() > 0 ? 1 : -1]
      ]
    })
  ],
  ['[data-o=ptat]', () => ({ ic: ic('search'), h: 'Zeptat se', p: 'Prozradí tip na byt. Lhář si vymýšlí.' })],
  ['[data-o=dat]', () => ({ ic: ic('food'), h: 'Dát jídlo', p: 'Zlepší mu náladu, líp se pak domluvíte.' })],
  ['[data-o=zvonit]', () => ({ ic: ic('bell'), h: 'Zazvonit', p: 'Zjistíš, jestli někdo je doma. V domech s pravidlem povinné.' })],
  ['[data-o=drat]', () => ({ ic: ic('lock'), h: 'Šperhák', p: 'Potichu. Drát se může zlomit.', r: [['pomáhá', 'Mrštnost']] })],
  ['[data-o=pacidlo]', () => ({ ic: ic('crow'), h: 'Silou', p: 'Rychle, ale slyší to celý dům.', r: [['pomáhá', 'Síla, páčidlo, sekera']] })],
  ['[data-o=klice]', () => ({ ic: ic('key'), h: 'Svazek klíčů', p: 'Otevře jistě a potichu. Jeden svazek na jedny dveře.' })],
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
        ? { h: 'Síla nájezdu', p: 'Kolik jich je a jak dlouho už hraješ.' }
        : t === 'Dvůr'
          ? { h: 'Síla dvora', p: 'Kulomety s náboji, zábrany, hlídači, zbrojnice.' }
          : null;
    }
  ],
  ['[data-w="1"]', e => (e.textContent!.includes('Jít ven') ? { h: 'Jít ven', p: 'Budeš u toho: opravuješ, dobíjíš a bojuješ. Dům pomáhá.' } : null)],
  ['[data-w="0"]', e => (e.textContent!.includes('Ubrání') ? { h: 'Nechat to na dvoru', p: 'Rozhodnou jen čísla nahoře a kousek štěstí.' } : null)],
  [
    '[data-q]',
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
        d: 'Proud nosí sloupy. Stroj musí být blízko některého.'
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
