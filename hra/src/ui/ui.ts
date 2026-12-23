// Obrazovka hry: horní a spodní lišta, značky ve světě, mapka, hlášky, boj a malá okénka. Velká okna jsou v panels.ts.
import type { UI } from '../game/game';
import { DRUHY_NAJEZDU } from '../data/najezdy';
import { POR } from '../data/poruchy';
import { ZABRANY } from '../game/yard';
import { fk, hk } from '../game/game';
import type { Hra } from '../game/base';
import type { Unit } from '../game/units';
import type { Box, Door } from '../world/level';
import type { Flat } from '../world/interior';
import { jmenoDomu, jmenoPatra, obytny } from '../world/domy';
import {
  S,
  St,
  it,
  add,
  take,
  has,
  maxHp,
  maxKg,
  maxAp,
  kg,
  need,
  clockS,
  dayN,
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
  svetloZ
} from '../core/state';
import { RULES, FOES, PNAMES, PORTRAITS } from '../data/rules';
import { boj, bojCmd } from './boj';
import { el, ic, im, itm, por, porCss, facts, qn, small, pct, setBetter, asset, U, vw, vh, obr } from './kit';
import { hrnec } from './hrnec';
import { audio } from '../audio/audio';
import { rng, hash, lerp } from '../core/rng';
import { wait, SPD } from '../game/units';
import { Panels } from './panels';
import { Stavby } from './stavba';
import { Tip } from './tip';
import { vyvojOkno } from './vyvoj';
import { mocOkno, trafoPop } from './moc';
import { raketaOkno } from './raketa';
import { radioOkno } from './radio';
import { ohni } from '../core/rod';
import { ceka as mocCeka, rozsv, zijeProblem, postupPlanu } from '../game/moc';
import { PROBL } from '../data/problemy';
import { MESTO } from '../data/cities';
import { ceka } from '../game/vyvoj';
interface Mk {
  k: string;
  p: [number, number, number];
  ic: string;
  c: string;
  l?: string;
  f: (run: boolean) => void;
}
const NEED: [keyof typeof S & string, string, string][] = [
  ['food', 'food', 'Jídlo'],
  ['water', 'water', 'Voda'],
  ['warm', 'warm', 'Teplo'],
  ['nrg', 'nrg', 'Odpočinek'],
  ['rad', 'rad', 'Záření']
] as any;
import { doplnOkno } from './batoh';
import { STAVBY, Uzel } from '../data/vyroba';
import { cil } from '../game/vyzkum';
import { dverePop, vchodPop, nadPop, oknoPop, smiVic, VCHCSS } from './vchod';
import * as umim from '../game/umim';
import { UCINKY } from '../data/ucinky';
import { okolo, dlazdice, pouzijVenku } from '../game/venku';
import { DEF_AUTA } from '../world/auta3d';
import { AUT } from '../data/auta';
import type { P2 } from '../world/level';
import { POCASI } from '../game/nebe';
import { PROPS } from '../world/props';
import { MOD, Mod } from '../data/rules';
export class Ui extends Panels implements UI {
  root: HTMLElement;
  mk: HTMLElement;
  ts: HTMLElement;
  cb: HTMLElement;
  rg: HTMLElement;
  fx: HTMLElement;
  R: Record<string, HTMLElement> = {};
  marks = new Map<string, { e: HTMLElement; m: Mk; x: number; y: number }>();
  fls: { e: HTMLElement; p: [number, number, number]; t: number; d: number; y: number }[] = [];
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
  private mocT = 0;
  constructor(root: HTMLElement) {
    super();
    this.root = root;
    root.innerHTML = `<div id="mk"></div><div id="hud"><div class="me"><div class="face" data-a="postava"><i></i><b>1</b></div><div class="bars"><div class="hp" data-a="n:hp"><i></i><span></span></div><div class="xp"><i></i></div><div class="nd">${NEED.map(n => `<div data-n="${n[0]}" data-a="n:${n[0]}">${ic(n[1])}<span></span><i></i></div>`).join('')}</div></div></div><div class="tr"><div class="clk dk"><span class="w"></span><div><b class="t" style="font-weight:400"></b><small></small></div><div class="tm"></div><button class="ib" data-a="menu" style="width:32px;height:32px;font-size:17px">${ic('gear')}</button></div><div id="hrz"></div><div class="mini" data-a="map"><canvas width="300" height="300"></canvas></div><span class="mn-t"></span></div></div><div id="dum"></div><div id="gl"></div>
    <div id="bar"><div class="wp"></div><div class="nav pl">${[
      ['bag', 'bag', 'Batoh', 'I'],
      ['postava', 'body', 'Postava', 'K'],
      ['base', 'home', 'Domov', 'H'],
      ['stavba', 'stavba', 'Stavět', 'B'],
      ['map', 'map', 'Mapa', 'M'],
      ['moc', 'bulb', 'Moc', 'L'],
      ['rest', 'moon', 'Čas', 'N']
    ]
      .map(([a, i, t, k]) => `<button class="nb" data-a="${a}">${ic(i)}${t}<s>${k}</s></button>`)
      .join(
        ''
      )}</div><div class="tg"><button class="ib" data-a="boots">${ic('boots')}</button><button class="ib" data-a="torch">${ic('torch')}<small></small></button></div></div><div id="cb"></div><div id="rg"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="24"/><circle cx="30" cy="30" r="24"/></svg><b></b></div><div id="ts"></div><div id="bn"></div><div id="wn"></div><div id="fx"></div>`;
    const q = (s: string) => root.querySelector(s) as HTMLElement;
    this.mk = q('#mk');
    this.ts = q('#ts');
    this.bn = q('#bn');
    this.cb = q('#cb');
    this.rg = q('#rg');
    this.fx = q('#fx');
    this.wn = q('#wn');
    this.mini = q('.mini canvas') as any;
    for (const [k, s] of Object.entries({
      hud: '#hud',
      bar: '#bar',
      gl: '#gl',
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
      boots: '[data-a=boots]',
      mt: '.mn-t'
    }))
      this.R[k] = q(s);
    root.addEventListener('click', e => {
      const t = (e.target as HTMLElement).closest('[data-a]') as HTMLElement;
      if (t) this.cmd(t.dataset.a!, t);
    });
    // arch věcí je na proměnnou v CSS moc dlouhý (mez 2 MB), proto vlastní pravidlo
    document.head.append(Object.assign(document.createElement('style'), { textContent: `.im{background-image:url(${asset('items.webp')})}` }));
    document.documentElement.style.setProperty('--por', `url(${asset('portraits.webp')})`);
    document.documentElement.style.setProperty('--lide', `url(${asset('lide.webp')})`);
    document.head.append(
      el(`<style>.aim{background-image:url(${asset('auta.webp')});background-size:1000% 200%;background-repeat:no-repeat}</style>`)
    );
    for (let i = 0; i < 7; i++) {
      const e = el('<div class="ptr"><i></i><span></span></div>');
      this.mk.append(e);
      this.ptr.push(e);
    }
    setBetter(s => this.lepsi(s));
    this.tip = new Tip(this);
  }
  /** Je věc lepší než to, co má hráč na stejném místě na sobě? */
  lepsi(s: St) {
    const d = it(s),
      c = S?.eq[d.slot === 'zbran2' ? 'zbran' : d.slot!];
    return !c || score(s) > score(c) + 0.4;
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
    if (G.mode === 'boj') return a.startsWith('n:') ? undefined : bojCmd(this, a);
    if (a.startsWith('n:')) return G.lock || G.mode === 'konec' ? undefined : doplnOkno(this, a.slice(2));
    if (G.mode === 'konec' || G.lock) return;
    if (a === 'stavba') return this.yard();
    if (this.st.on) return;
    const open = this.cur;
    if (['bag', 'postava', 'base', 'map', 'moc', 'rest', 'level', 'radio'].includes(a)) {
      audio.sfx(open === a ? 'close' : 'open');
      if (open) this.close();
      if (open === a) return;
      if (a === 'postava') return vyvojOkno(this);
      if (a === 'moc') return mocOkno(this);
      (this as any)[a]();
    } else if (a === 'torch') {
      if (!S.eq.svetlo) return this.toast('Chybí baterka', 'torch', -1);
      if (S.light <= 0) {
        if (!dobijSvetlo()) return this.toast(svetloZ().i === 'kanystr' ? 'Chybí benzín do lampy' : 'Chybí baterie', 'torch', -1);
      }
      S.torch = !S.torch;
      audio.sfx('click');
      G.look2();
      G.sense();
      this.hud();
    } else if (a === 'boots') {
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
    } else if (a.startsWith('r:')) {
      const id = a.slice(2);
      if (id === 'zout') this.cmd('boots');
      else if (id === 'zhasni') this.cmd('torch');
      else if (id === 'darek') G.gift();
      else this.toast(RULES[id].how, RULES[id].ic);
    } else super.pcmd(a, t);
  }
  /** Stavět: z domu tě rovnou vyvede na dvůr. */
  yard() {
    const G = this.G,
      F = G.floor;
    audio.sfx('open');
    this.close();
    if (F) {
      if (G.house(F.b.id, F.sec).mine || (F.b.id === G.c.base.b && F.sec === G.c.base.sec)) {
        G.exit();
        const t = setInterval(() => {
          if (G.floor || G.lock) return;
          clearInterval(t);
          setTimeout(() => this.st.open(), 260);
        }, 60);
        setTimeout(() => clearInterval(t), 4000);
      } else this.toast('Stavět jde na vlastním dvoře', 'home', -1);
      return;
    }
    if (!G.yard.inZone(G.me.x, G.me.z) && !G.yard.inZone(G.me.x + 4, G.me.z) && !G.yard.inZone(G.me.x, G.me.z + 4))
      return this.toast('Stavět jde na vlastním dvoře', 'home', -1);
    this.st.open();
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
  radio() {
    radioOkno(this);
  }
  hrnec(L: string[] = []) {
    hrnec(this as any, L);
  }
  /** Tvrdý režim: ve stejném světě začne někdo nový. Napojuje main.ts. */
  stafeta: () => void = () => {};
  /** Hra se nahradila jinou (ze souboru, ze zálohy) a rozjede se od ní. Napojuje main.ts. */
  odZnova: () => void = () => {};
  private ucinky() {
    let e = this.root.querySelector('#uc') as HTMLElement;
    if (!e) {
      e = el('<div id="uc"></div>');
      this.root.querySelector('.me')!.append(e);
    }
    const cas = (m: number) => (m > 1440 ? Math.round(m / 1440) + ' d' : m > 90 ? Math.round(m / 60) + ' h' : Math.max(1, Math.round(m)) + ' m');
    this.set(
      e,
      S.uc
        .filter(u => u.do > S.t && UCINKY[u.id])
        .map(u => {
          const d = UCINKY[u.id];
          return `<i class="${d.dob ? 'd' : ''}" data-tic="${d.ic}" data-tip="${d.cs}|${d.t}|${Object.entries(d.m || {})
            .map(([m, v]) => `${MOD[m as Mod]?.[0] || m}=${v! > 0 ? '+' : '−'}${Math.abs(v! * (u.n || 1))}`)
            .concat(d.hp ? [`zdraví za hodinu=${String(d.hp).replace('-', '−')}`] : [])
            .join(';')}|${d.lek ? 'Pomůže: ' + d.lek.map(l => it(l).cs.toLowerCase()).join(', ') : ''}">${ic(d.ic)}${cas(u.do - S.t)}</i>`;
        })
        .join('')
    );
  }
  private set(e: HTMLElement, v: string) {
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
    if (this.lvlCeka && !this.cur && !this.st.on && G.mode === 'volno' && !G.lock && !G.rd && !this.bn.innerHTML)
      setTimeout(() => this.lvlCeka && !this.cur && !this.bn.innerHTML && G.mode === 'volno' && this.level(), 500);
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
    for (const d of this.root.querySelectorAll('.nd div') as any as HTMLElement[]) {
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
    this.set(R.sky, ic(pj ? POCASI[pj][1] : G.night() < 0.5 ? 'sun' : 'moon'));
    this.set(R.time, clockS());
    this.set(R.day, 'den ' + dayN());
    this.set(R.temp, `<span style="${temp() < -10 && !G.floor ? 'color:#9fc8ff' : ''}">${String(temp()).replace('-', '−')}°</span>`);
    this.set(
      R.wp,
      (['zbran', 'zbran2'] as const)
        .map((s, i) => {
          const w = S.eq[s],
            d = w && it(w);
          return `<div class="sl q${w?.q || 0} ${S.hold === s ? 'on' : ''}" data-a="w${i + 1}">${w ? im(w.i) : `<div class="g">${ic('fist')}</div>`}${d?.ammo ? `<span class="n" style="${has(S.inv, d.ammo) ? '' : 'color:#ff8a6a'}">${has(S.inv, d.ammo)}</span>` : ''}</div>`;
        })
        .join('')
    );
    R.torch.className = 'ib ' + (S.torch ? 'on' : '');
    this.set(R.torch.querySelector('small')!, Math.round(S.light) + ' %');
    R.boots.style.display = G.floor && !G.isHome() ? '' : 'none';
    R.boots.className = 'ib ' + (S.boots ? '' : 'on');
    this.set(R.boots, ic(S.boots ? 'boots' : 'slip'));
    (this.root.querySelector('[data-a=postava].nb') as HTMLElement).classList.toggle('dot', ceka() > 0);
    // co čeká v okně Moc, se počítá nejvýš jednou za dvě vteřiny
    if (performance.now() - this.mocT > 2000) {
      this.mocT = performance.now();
      (this.root.querySelector('[data-a=moc].nb') as HTMLElement).classList.toggle('dot', mocCeka(G) > 0);
    }
    const over = kg() > maxKg();
    this.set(
      this.root.querySelector('[data-a=bag].nb')!,
      ic('bag') + `<span style="${over ? 'color:#ff8a6a' : ''}">${Math.round(kg())}/${maxKg()} kg</span><s>I</s>`
    );
    this.ucinky();
    this.set(this.root.querySelector('#hrz')!, this.hrozbaS());
    const F = G.floor;
    if (F && !G.isHome()) {
      const H = G.house(F.b.id, F.sec);
      if (H.mine) this.set(R.dum, '');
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
        this.set(
          R.dum,
          H.rules.length
            ? `<div class="klid"><i style="width:${k}%;background:${k >= 60 ? 'linear-gradient(#4f86a8,#28506e)' : k >= 30 ? 'linear-gradient(#b8892e,#6e4c14)' : 'linear-gradient(#b83a2a,#661610)'}"></i><span>${k >= 60 ? 'DŮM SPÍ' : k >= 30 ? 'DŮM SI TĚ VŠIML' : 'DŮM JE VZHŮRU'}</span></div><div class="sg">${H.rules.map(r => `<button class="en ${bad(r) ? 'rd' : ''}" data-a="r:${r}">${ic(RULES[r].ic)}${small() ? '' : RULES[r].cs}</button>`).join('')}</div>`
            : ''
        );
      }
    } else this.set(R.dum, '');
    const c = G.c,
      J = (c.board || [])
        .filter(j => j.on)
        .slice(0, small() ? 1 : 2)
        .map(j => ({ cs: G.jobName(j), ic: 'quest', n: j.n, have: () => G.jobHave(j), h: '' })),
      g = [...G.goals().slice(0, small() || J.length ? 1 : 2), ...J];
    this.set(
      R.gl,
      g
        .map(
          x =>
            `<div class="gl pp">${ic(x.ic)}<span>${x.cs}${x.h && S.lvl < 4 ? `<small>${x.h}</small>` : ''}</span>${x.n > 1 ? `<b>${Math.min(x.have(), x.n)}/${x.n}</b>` : ''}</div>`
        )
        .join('') + this.mocLst()
    );
  }
  /** Dva lístky z okna Moc: co hoří ve městě a jak jde pětiletka. */
  private mocLst() {
    if (!S.moc) return '';
    const p = zijeProblem().sort((a, b) => a.do - b.do)[0],
      q = postupPlanu(),
      dn = p ? p.do - dayN() + 1 : 0;
    return (
      (p
        ? `<div class="gl gm" data-a="moc" data-tip="${MESTO[p.m].cs}|${PROBL[p.id].cs}. Vyřeš to v okně Moc.|zbývá=${dn} ${dn === 1 ? 'den' : dn < 5 ? 'dny' : 'dní'}=-1|${zijeProblem().length > 1 ? 'Podobných je víc.' : ''}">${ic(PROBL[p.id].ic)}<span>${PROBL[p.id].cs}</span><b>${dn} d</b></div>`
        : '') +
      (q
        ? `<div class="gl gm zl" data-a="moc" data-tip="Pětiletka: ${q.P.cs}|${q.P.cil.replace('{n}', String(q.n))}.|hotovo=${q.ma} z ${q.n}">${ic(q.P.ic)}<span>${q.P.cs}</span><b>${q.ma}/${q.n}</b></div>`
        : '')
    );
  }
  /** Dnes v noci: kdo asi přijde, podle stop. Výřečnější, když hlídá siréna. */
  private hrozbaS() {
    const G = this.G,
      y = G.yard?.y;
    if (!y || G.rd || y.arm !== G.nid() || G.prod() < 3) return '';
    const h = G.hrozba();
    if (!h.vi || h.at < S.t) return '';
    const D = DRUHY_NAJEZDU[h.f],
      vic = y.m.some(m => m.k === 'sirena' && G.yard.rt.get(m)?.st === 'jede');
    return `<div class="hz dk ${h.def < h.atk ? 'zle' : ''}" data-tic="${D.ic}" data-tip="Dnes v noci|${h.stopa}. ${D.umi}|nejspíš=${D.cs.toLowerCase()};${vic ? `kolik=asi ${h.n};kdy=${String(Math.floor((h.at % 1440) / 60)).padStart(2, '0')}:${String(Math.floor(h.at % 60)).padStart(2, '0')};` : ''}oni=${h.atk};ty=${h.def}|Pomůže: ${D.rada}.">${ic(D.ic)}<span>Dnes v noci</span></div>`;
  }
  goal() {
    this.dirty = true;
  }
  // ——— hlášky ———
  toast(t: string, i = '', q = 0) {
    t = ohni(t);
    const e = el(`<div class="ts q${q}">${i ? ic(i) : ''}<span>${t}</span></div>`);
    this.ts.prepend(e);
    while (this.ts.children.length > 4) this.ts.lastChild!.remove();
    setTimeout(
      () => {
        e.style.transition = 'opacity .4s';
        e.style.opacity = '0';
        setTimeout(() => e.remove(), 400);
      },
      1700 + t.length * 45
    );
  }
  float(p: [number, number, number], t: string, c = '#f0e2b4', big = false) {
    t = ohni(t);
    const say = t.length > 6 && !/\d/.test(t) && !big,
      e = el(`<div class="fl ${big ? 'b' : ''} ${say ? 'say' : ''}" style="color:${c}">${t}</div>`);
    this.mk.append(e);
    const n = this.fls.filter(f => Math.hypot(f.p[0] - p[0], f.p[2] - p[2]) < 1.5 && f.t < 0.5).length;
    this.fls.push({ e, p: [...p], t: 0, d: say ? 1.6 + t.length * 0.06 : 1.15, y: n * 22 });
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
  busy(ms: number, cs: string) {
    if (SPD.sim) return Promise.resolve(true);
    const c = this.rg.querySelectorAll('circle')[1] as any;
    this.rg.style.display = 'block';
    this.rg.querySelector('b')!.textContent = cs;
    this.cancel = false;
    const t0 = performance.now();
    return new Promise<boolean>(r => {
      const f = () => {
        const k = Math.min(1, ((performance.now() - t0) * SPD.k) / ms);
        c.style.strokeDashoffset = 151 * (1 - k);
        const s = this.kde(this.G.me.px, this.G.me.y + 2.5, this.G.me.pz);
        this.rg.style.left = s.x + 'px';
        this.rg.style.top = s.y + 'px';
        if (k >= 1 || this.cancel) {
          this.rg.style.display = 'none';
          r(!this.cancel);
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
    if (G.mode !== 'volno' || G.lock || this.st.on) return o;
    const D = (x: number, z: number) => Math.hypot(x - me.x, z - me.z),
      mid = (b: Box): [number, number, number] => [b.x + b.w / 2, y + Math.min(b.h || 0.8, 1.5) + 0.4, b.z + b.d / 2],
      c = G.c;
    let stored = false;
    for (const b of L.boxes) {
      const d = D(b.x + b.w / 2 - 0.5, b.z + b.d / 2 - 0.5);
      if (d > (F ? 12 : 13)) continue;
      if (F ? !(b.room != null && G.visRooms.has(b.room)) : !G.vis[L.i(b.x, b.z)] && !G.boxTiles(b).some(t => G.vis[L.i(...t)])) continue;
      const own = G.isStore(b),
        e = G.empty(b);
      if (e) {
        if (own && !stored && d < 7) {
          stored = true;
          o.push({ k: 'b' + b.id, p: mid(b), ic: 'crate', c: 'e', l: 'Sklad', f: () => this.bag(true) });
        } else if (!own && d < 4.5 && G.scrap(b))
          o.push({ k: 'x' + b.id, p: mid(b), ic: 'hammer', c: 'e s' + (d < 2.6 ? ' l' : ''), l: 'Rozebrat', f: () => G.takeApart(b) });
        continue;
      }
      const body = b.id.startsWith('u:') || b.id.startsWith('pytel');
      o.push({
        k: 'b' + b.id,
        p: mid(b),
        ic: body ? 'bag' : G.opened(b) ? 'crate' : b.tbl === 'trezor' ? 'lock' : 'search',
        c: body ? 'p' : '',
        l: b.cs,
        f: r => G.search(b, r)
      });
    }
    for (const u of G.units) {
      if (!u.vis || u.st === 'mrtvy' || D(u.x, u.z) > 16) continue;
      const h: [number, number, number] = [u.px, u.y + 2.35, u.pz];
      if (u.side === 'npc')
        o.push({
          k: 'u' + u.id,
          p: h,
          ic: u.npc?.trader ? 'scales' : 'talk',
          c: 'p l',
          l: u.npc?.trader ? 'Obchodník' : u.npc?.known ? u.npc.name : u.npc?.f ? 'Cizinka' : 'Cizinec',
          f: () => (smiVic(this, u) ? nadPop(this, u) : G.talk(u))
        });
      else if (u.side === 'druh') {
        if (D(u.x, u.z) < 5)
          o.push({ k: 'u' + u.id, p: h, ic: 'people', c: 'e', l: u.crew?.name.split(' ')[0] || u.npc?.name, f: () => this.base('lide') });
      } else if (u.a.look.kind === 'najemnik' && !u.angry) {
        if (u.greet < 2 && D(u.x, u.z) < 8) o.push({ k: 'u' + u.id, p: h, ic: 'talk', c: 't', l: 'Pozdravit', f: () => G.greet(u) });
      } else
        o.push({
          k: 'u' + u.id,
          p: [u.px, u.y + (u.a.look.kind === 'clovek' || u.a.look.kind === 'najemnik' ? 2.35 : 1.4), u.pz],
          ic: 'swords',
          c: 'x l' + (u.elite ? ' el' : ''),
          l: (u.spi || 0) > S.t ? 'Spí' : u.name || u.foe?.cs,
          f: () => (smiVic(this, u) ? nadPop(this, u) : G.fight(true))
        });
    }
    for (const q of G.skryte)
      if (q.vidi && D(q.x, q.z) < 9)
        o.push({
          k: 'past' + q.id,
          p: [q.x + 0.5, y + 0.7, q.z + 0.5],
          ic: 'trap',
          c: 'x',
          l: 'Zneškodnit ' + umim.sancePast() + ' %',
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
        st = rm?.type === 'schody';
      for (const d of L.doors) {
        if (d.kind !== 'byt') continue;
        const dd = D(d.x, d.z);
        if (dd > 9 || (!st && rm?.flat !== d.flat)) continue;
        const mine = c.own.includes(fk(F.b.id, F.sec, F.f, d.flat)),
          p: [number, number, number] = d.side === 'N' ? [d.x + 0.5, y + 1.5, d.z] : [d.x, y + 1.5, d.z + 0.5];
        if (d.brick) {
          o.push({ k: 'd' + d.id, p, ic: 'brick', c: 'e d', l: 'Zazděno', f: r => G.atDoor(d, r) });
          continue;
        }
        o.push({
          k: 'd' + d.id,
          p,
          ic: mine ? 'home' : d.lock && !d.open ? 'lock' : 'door',
          c: 'd ' + (mine ? 'p' : d.open ? 'e' : '') + (st ? ' l' : ''),
          l: mine ? 'Doma' : d.open ? 'Zavřít' : `Byt ${d.no ?? F.flat(d.flat)?.no ?? ''}`,
          f: r => G.atDoor(d, r)
        });
      }
      const top = (F.b.top?.[F.sec] ?? F.b.floors) - 1;
      if (F.up && F.f < top && (st || D(...F.up.at) < 9)) {
        const t = F.up.tiles[0] || F.up.at;
        o.push({
          k: 'up',
          p: [t[0] + 0.5, y + 1.7, t[1] + 0.5],
          ic: 'up',
          c: 'l',
          l: F.f + 2 + '. patro',
          f: r => G.act(F.up!.at, false, () => G.stairs(true), r)
        });
      }
      if (F.down && F.f > 0) {
        const t = F.down.tiles[0] || F.down.at;
        o.push({
          k: 'dn',
          p: [t[0] + 0.5, y + 0.9, t[1] + 0.5],
          ic: 'dn',
          c: 'l',
          l: F.f === 1 ? 'Přízemí' : F.f + '. patro',
          f: r => G.act(F.down!.at, false, () => G.stairs(false), r)
        });
      }
      if (F.exit)
        o.push({
          k: 'ex',
          p: [F.exit[0][0] + 0.5, y + 1.3, F.exit[0][1] + 0.5],
          ic: 'exit',
          c: 'l',
          l: 'Ven',
          f: r => G.act(F.exit![1] || F.exit![0], false, () => G.exit(), r)
        });
      if (F.f === 0 && F.exit && !G.isHome())
        o.push({
          k: 'vch',
          p: [F.exit[1][0] - 0.5, y + 1.2, F.exit[1][1] - 0.5],
          ic: 'keys',
          c: 'p',
          l: 'Vchod',
          f: r => G.act(F.exit![1], false, () => vchodPop(this), r)
        });
      if (F.f === 0 && F.exit && G.rule('darek') && !G.house(F.b.id, F.sec).gift)
        o.push({ k: 'gift', p: [F.exit[1][0] + 1.5, y + 1, F.exit[1][1] - 0.5], ic: 'gift', c: 'p l', l: 'Nechat dárek', f: () => G.gift() });
      if (G.isHome()) {
        let bed = 0;
        for (const p of F.puts) {
          if (F.rooms[p.room]?.flat !== rm?.flat && !G.visRooms.has(p.room)) continue;
          const P: [number, number, number] = [p.x, y + 1.5, p.z],
            k = p.k as string;
          if (k === 'kamna')
            (o.push({
              k: 'kamna' + p.x,
              p: P,
              ic: 'fire',
              c: 'p',
              l: 'Ohřát se',
              f: () => G.act([[Math.floor(p.x), Math.floor(p.z)]], true, () => G.warmUp())
            }),
              o.push({
                k: 'hrnec' + p.x,
                p: [p.x, y + 1.1, p.z],
                ic: 'kotlik',
                c: '',
                l: 'Vařit',
                f: () => G.act([[Math.floor(p.x), Math.floor(p.z)]], true, () => this.hrnec())
              }));
          else if (!bed && ['postel', 'palanda', 'pohovka'].includes(k)) {
            bed = 1;
            o.push({ k: 'bed', p: P, ic: 'bed', c: '', l: 'Spát', f: () => G.act([[Math.floor(p.x), Math.floor(p.z)]], true, () => this.rest()) });
          } else if (k === 'ponk') o.push({ k: 'ponk', p: P, ic: 'hammer', c: '', l: 'Dílna', f: () => this.dilna() });
          else if (k === 'siciak' && G.c.stations.sici)
            o.push({ k: 'sici', p: P, ic: 'sicistroj', c: '', l: 'Šít', f: () => this.dilna('vyrob', undefined, 'sici') });
          else if (k === 'vysilacka') o.push({ k: 'vys', p: P, ic: 'radio', c: '', l: 'Rádio', f: () => radioOkno(this) });
        }
      } else if (rm?.flat && G.canSettle(F.b.id, F.sec, F.f, rm.flat) === 'ok') {
        const r = F.rooms.filter(q => q.flat === rm.flat).sort((a, b) => b.cells.length - a.cells.length)[0];
        if (G.visRooms.has(r.id))
          o.push({
            k: 'set',
            p: [(r.x0 + r.x1) / 2 + 0.5, y + 2.2, (r.z0 + r.z1) / 2 + 0.5],
            ic: 'bulb',
            c: 'p l',
            l: 'Rozsvítit byt',
            f: () => this.settle(rm.flat)
          });
      }
    } else {
      for (const e of G.city.entries) {
        const d = D(...e.out);
        if (d > 24) continue;
        const home = e.b === c.base.b && e.sec === c.base.sec,
          h = c.houses[hk(e.b, e.sec)],
          tip = c.tips.find(t => t.key.startsWith(e.b + '/' + e.sec + '/'));
        o.push({
          k: 'e' + e.b + '/' + e.sec,
          p: [e.out[0] + 0.5 - (e.side === 'W' ? 1 : 0), 2.1, e.out[1] + 0.5 - (e.side === 'N' ? 1 : 0)],
          ic: home ? 'home' : h?.mine ? 'flag' : tip ? 'crate' : h && h.klid < 30 ? 'skull' : 'door',
          c: 'd ' + (home || h?.mine || tip ? 'p l' : h && h.klid < 30 ? 'x l' : d < 9 ? 'l' : ''),
          l: home
            ? 'Domů'
            : tip
              ? `Tip: ${+tip.key.split('/')[2] + 1}. patro`
              : obytny(G.city.blds[e.b])
                ? `Vchod ${e.sec + 1}`
                : jmenoDomu(G.city.blds[e.b]),
          f: r =>
            G.act(
              e.out,
              false,
              () => {
                const k = um('strOkno') && !h?.mine && !home ? umim.oknem(G, e.b, e.sec) : '';
                k ? oknoPop(this, e, k) : G.enter(e);
              },
              r
            )
        });
      }
      const Y = G.yard;
      for (const h of Y.heaps)
        if (!G.rd && D(h.x + 1, h.z + 1) < 11)
          o.push({
            k: 'h' + h.x + ',' + h.z,
            p: [h.x + 1.5, 1.9, h.z + 1.5],
            ic: 'lopata',
            c: D(h.x + 1, h.z + 1) < 5 ? 'l' : '',
            l: 'Kopat',
            f: () => G.dig(h)
          });
      for (const m of Y.y.m) {
        const d = D(m.x, m.z);
        if (d > 15 || (ZABRANY.has(m.k) && m.hp > 0)) continue;
        if ((m.oh || 0) > 0) {
          const [ox, oz] = Y.mid(m);
          o.push({
            k: 'o' + m.id,
            p: [ox, 2.4, oz],
            ic: 'ohen',
            c: 'x l',
            l: 'Uhasit',
            f: run =>
              this.G.act(
                Y.cells(m),
                true,
                () => {
                  G.me.face(ox - 0.5, oz - 0.5);
                  G.me.play('search');
                  G.uhas(m);
                },
                run
              )
          });
          continue;
        }
        const bad = m.hp <= 0,
          r = Y.rt.get(m),
          [cx, cz] = Y.mid(m),
          warn = !bad && m.k === 'kulomet' && (m.am || 0) < 4;
        if (
          !bad &&
          !warn &&
          !m.po &&
          (d > 7 || !r || r.st === 'jede' || ['sloup', 'reflektor', 'vez', 'delo', 'sirena', 'opravna', 'akumulator'].includes(m.k))
        )
          continue;
        o.push({
          k: 'm' + m.id,
          p: [cx, bad ? 1.7 : 2.3, cz],
          ic: bad ? 'oprava' : m.po ? POR[m.po].ic : warn ? 'kulomet' : 'gears',
          c: bad || m.po ? 'p l' : warn ? 'x' : 'e',
          l: bad ? (G.can(Y.fixCost(m)) ? 'Opravit' : 'Rozbité') : m.po ? POR[m.po].cs : warn ? 'Nabít' : Y.def(m.k).cs,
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
            k: 'nas' + p.x,
            p: [p.x, 2.5, p.z],
            ic: 'quest',
            c: 'p l',
            l: 'Nástěnka',
            f: r => G.act(G.around1(p.x, p.z), false, () => this.board(), r)
          });
      for (const v of G.vozy?.L.values() || [])
        if (D(v.x, v.z) < (v.vrak ? 9 : 13))
          o.push({
            k: 'voz' + v.id,
            p: [v.x, Math.min(3.4, DEF_AUTA[v.t].h + 0.7), v.z],
            ic: AUT[v.t].ic,
            c: v.vrak ? 'e' : 'p',
            l: v.vrak ? 'Vrak' : AUT[v.t].cs,
            f: r =>
              G.act(
                v.cs.map(i => [i % G.lvl.w, Math.floor(i / G.lvl.w)] as P2),
                true,
                () => this.auta(v.id),
                r
              )
          });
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
      for (const v of okolo(G)) {
        const h = PROPS[v.p.k].h;
        o.push({
          k: 'v' + v.i,
          p: [v.p.x, Math.min(3.2, Math.max(1.3, h * 0.7 + 0.5)), v.p.z],
          ic: v.d.ic,
          c: 'e',
          l: v.d.cs,
          f: r => G.act(dlazdice(v.p), true, () => void pouzijVenku(G, v.i), r)
        });
      }
      for (const s of G.city.spots)
        if (s.t === 'barel' && D(s.x, s.z) < 15)
          o.push({
            k: 'sud' + s.x,
            p: [s.x + 0.5, 1.9, s.z + 0.5],
            ic: 'fire',
            c: 'p',
            l: 'Ohřát se',
            f: r => G.act([[Math.floor(s.x), Math.floor(s.z)]], true, () => G.warmUp(), r)
          });
    }
    return o;
  }
  private place(dt: number) {
    const e = this.G.e;
    this.tS -= dt;
    if (this.tS <= 0) {
      this.tS = 0.16;
      const L = this.scan(),
        seen = new Set<string>();
      for (const m of L) {
        seen.add(m.k);
        let r = this.marks.get(m.k);
        if (!r) {
          const n = el(`<button class="mk"><span></span><em></em></button>`);
          r = { e: n, m, x: 0, y: 0 };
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
          this.mk.append(n);
        }
        r.m = m;
        const cls = 'mk ' + m.c;
        if (r.e.className.replace(' pod', '') !== cls) r.e.className = cls;
        this.set(
          r.e.children[0] as HTMLElement,
          m.ic === 'up' || m.ic === 'dn' ? `<b style="font:17px 'Russo One'">${m.ic === 'up' ? '▲' : '▼'}</b>` : ic(m.ic)
        );
        const t = r.e.children[1] as HTMLElement;
        if (t.textContent !== (m.l || '')) t.textContent = m.l || '';
      }
      for (const [k, r] of this.marks)
        if (!seen.has(k)) {
          r.e.remove();
          this.marks.delete(k);
        }
      this.cover = [...this.root.querySelectorAll('.me, .clk, .mini, #gl, #dum, #bar .nav, #bar .wp, #bar .tg')].map(obr).filter(b => b.width > 4);
    }
    const P: { x: number; y: number }[] = [];
    for (const r of this.marks.values()) {
      const s = this.kde(...r.m.p);
      if (r.m.k === 'dn' || r.m.k === 'ex') {
        const sm = small();
        s.x = Math.max(34, Math.min(vw() - 34, s.x));
        s.y = Math.max(sm ? 170 : 96, Math.min(vh() - (sm ? 190 : 130), s.y));
      }
      /* cesta ven je vidět vždycky, třeba na okraji */ for (const q of P) if (Math.abs(q.x - s.x) < 27 && Math.abs(q.y - s.y) < 24) s.y = q.y - 26;
      const cov = this.cover.find(b => s.x > b.left - 13 && s.x < b.right + 13 && s.y > b.top - 13 && s.y < b.bottom + 13),
        imp = !!cov && / l\b/.test(' ' + r.m.c) && s.y < vh() + 60;
      if (cov && imp) s.y = cov.top > vh() / 2 ? cov.top - 30 : cov.bottom + 20;
      const hid = !!cov && !imp;
      P.push(s);
      r.x = s.x;
      r.y = s.y;
      r.e.classList.toggle('pod', hid);
      r.e.style.transform = `translate(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px)`;
    }
  }
  /** Šipky na okraji obrazovky: domů a k tipům. */
  private point() {
    const G = this.G,
      L: [number, number, string, string, number?][] = [];
    if (!G.floor && G.mode === 'volno' && (!this.st.on || G.rd)) {
      const h = G.city.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
      if (h) L.push([h.out[0], h.out[1], 'home', '#ffcf7a']);
      for (const t of G.c.tips.slice(-3)) {
        const [b, s] = t.key.split('/').map(Number),
          e = G.city.entries.find(e => e.b === b && e.sec === s);
        if (e) L.push([e.out[0], e.out[1], 'crate', '#e2d5a8']);
      }
      const sp = !S.stats.mluvil && G.city.spots.find(s => s.t === 'barel');
      if (sp) L.push([sp.x, sp.z, 'fire', '#ff9a4a']);
      if (G.rd) {
        L.length = Math.min(L.length, 1);
        for (const u of [...G.rd.foes].sort((a, b) => a.dist(G.me) - b.dist(G.me))) {
          const g = L.find(l => l[2] === 'skull' && Math.hypot(l[0] - u.x, l[1] - u.z) < 9);
          if (g) g[4]!++;
          else L.push([u.x, u.z, 'skull', '#ff6a4a', 1]);
        }
      }
    }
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
      if (s.x > m && s.x < W - m && s.y > top && s.y < H - bot) {
        p.style.display = 'none';
        return;
      }
      const cx = W / 2,
        cy = H / 2,
        dx = s.x - cx,
        dy = s.y - cy,
        k = Math.min((W / 2 - m) / Math.abs(dx || 1), (dy < 0 ? cy - top : H - bot - cy) / Math.abs(dy || 1)),
        x = cx + dx * k,
        y = cy + dy * k;
      p.style.display = '';
      p.dataset.k = t[2];
      p.style.color = t[3];
      p.style.transform = `translate(${x}px,${y}px)`;
      this.set(p.children[0] as HTMLElement, ic(t[2]));
      p.children[1].textContent = (t[4]! > 1 ? t[4] + '× ' : '') + Math.round(Math.hypot(t[0] - G.me.x, t[1] - G.me.z)) + ' m';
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
          q = (j * sp.s * C.w * sp.s + i * sp.s) * 4;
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
        const col = bu ? [72, 40, 30] : as ? [150, 140, 112] : pa ? [128, 116, 88] : s ? [66, 66, 50] : [92, 88, 66];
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
  private drawMini() {
    const G = this.G,
      c = this.mini,
      x = c.getContext('2d')!,
      n = c.width,
      k = 2.35,
      me = G.floor ? G.city.entries.find(e => e.b === G.floor!.b.id && e.sec === G.floor!.sec)!.out : [G.me.px, G.me.pz];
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
    for (const t of G.c.tips) {
      const [b, s] = t.key.split('/').map(Number),
        e = G.city.entries.find(e => e.b === b && e.sec === s);
      if (e) dot(...e.out, '#cfe0ff', 5);
    }
    if (!G.floor) for (const u of G.units) if (u.vis && u.st !== 'mrtvy') dot(u.px, u.pz, u.side === 'zly' ? '#e0503a' : '#9fd67a', 5);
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
    this.set(this.R.mt, F ? jmenoDomu(F.b) + ' · ' + jmenoPatra(F.f) : cityName(G.c.id));
  }
  frame(dt: number) {
    const G = this.G;
    if (!G?.me) return;
    if (this.dirty) this.draw();
    this.tip?.frame(dt);
    this.st.frame(dt);
    this.place(dt);
    this.point();
    for (const f of this.fls) {
      f.t += dt;
      const k = f.t / f.d,
        s = this.kde(...f.p),
        sy = s.y - f.y - (1 - (1 - Math.min(1, k * 1.6)) ** 3) * 34;
      f.e.style.transform = `translate(-50%,-50%) translate(${s.x}px,${sy}px) scale(${lerp(0.6, 1, Math.min(1, f.t * 9))})`;
      f.e.style.opacity = String(k > 0.75 ? (1 - k) * 4 : 1);
      if (k >= 1) f.e.remove();
    }
    this.fls = this.fls.filter(f => f.t < f.d);
    this.tM -= dt;
    if (this.tM <= 0) {
      this.tM = 0.12;
      this.planT -= 0.12;
      if (this.planT <= 0 || !this.plan) {
        this.planT = G.floor ? 4 : 1.1;
        this.drawPlan();
      }
      this.drawMini();
    }
    if (G.F) {
      G.F.tick();
      for (const [u, e] of this.fms) {
        const s = this.kde(...u.head);
        e.style.transform = `translate(-50%,-100%) translate(${s.x}px,${s.y - 8}px)`;
        e.style.display = u.vis && G.F.foes.includes(u) ? '' : 'none';
      }
    }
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
    this.close();
    this.cur = k;
    this.wn.className = 'on';
    this.wn.append(e);
    this.fit(e, s);
    return e;
  }
  private fit(e: HTMLElement, s = (e as any)._s) {
    (e as any)._s = s;
    const r = obr(e),
      W = vw(),
      H = vh(),
      bot = small() ? 130 : 96;
    let x = s.x + 40,
      y = s.y - r.height / 2;
    if (x + r.width > W - 8) x = s.x - r.width - 40;
    if (x < 8) {
      x = (W - r.width) / 2;
      y = s.y + 50;
    }
    e.style.left = clamp(x, 6, Math.max(6, W - r.width - 6)) + 'px';
    e.style.top = clamp(y, small() ? 92 : 60, Math.max(8, H - r.height - bot)) + 'px';
  }
  async loot(b: Box, L: St[], first: boolean) {
    const G = this.G,
      own = G.isStore(b);
    if (own && !L.length && !first) return this.bag(true);
    const e = this.pop([b.x + b.w / 2, G.lvl.y + 1, b.z + b.d / 2], '', 'loot'),
      draw = (n: number) => {
        e.innerHTML = `<h3>${ic(b.id.startsWith('u:') ? 'bag' : 'crate')}${b.cs}<small>${Math.round(kg())}/${maxKg()} kg</small></h3><div class="gr">${
          L.slice(0, n)
            .map((s, i) => itm(s, i, i === n - 1 && first ? 'pop' : ''))
            .join('') || (n || !L.length ? `<div style="padding:12px 8px;font:16px 'PT Mono';color:#a59a78">Prázdno.</div>` : '')
        }</div>${L.length && n >= L.length ? `<button class="bt g" data-l="all" style="width:100%;margin-top:9px">${ic('hand')}Vzít vše</button>` : ''}<div class="tipx"></div>`;
        this.fit(e);
      };
    const grab = (s: St, n = s.n) => {
      const x = take(L, s, n);
      if (x) {
        add(S.inv, x);
        audio.sfx((s.q || 0) >= 2 ? 'loot_rare' : 'loot');
      }
      if (kg() > maxKg()) this.toast('Moc těžké, jdeš pomalu', 'bag', -1);
      this.hud();
      G.checkGoals();
    };
    e.addEventListener('click', ev => {
      const t = ev.target as HTMLElement;
      ev.stopPropagation();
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
    e.addEventListener('pointerover', ev => {
      const i = (ev.target as HTMLElement).closest('.it') as HTMLElement,
        s = i && L[+i.dataset.k!],
        q = e.querySelector('.tipx');
      if (s && q) {
        q.innerHTML = `<b>${it(s).cs}</b> ${qn(s)} · ${facts(s).slice(0, 4).join(' · ')}`;
        this.fit(e);
      }
    });
    if (!first) {
      draw(L.length);
      return;
    }
    draw(0);
    for (let i = 1; i <= L.length; i++) {
      await wait(i === 1 ? 120 : 330);
      if (this.cur !== 'loot' || !e.isConnected) return;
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
      al = this.G.units.some(u => u.st !== 'mrtvy' && F.room(u.x, u.z)?.flat === d.flat),
      ok = r() * 10 < 3.2 + S.a.roz * 0.9;
    if (!ok) return ['search', 'nic neslyšíš'];
    if (!al) return ['quiet', 'ticho'];
    return (
      (
        {
          najemnik: ['tv', 'hraje televize'],
          najemnice: ['tv', 'hraje televize'],
          dva: ['tv', 'televize a kroky'],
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
  trafo(i: number) {
    trafoPop(this, i);
  }
  rampa() {
    raketaOkno(this);
  }
  /** Rozsvícení dalšího bytu: ukáže cenu a rovnou to jde udělat. */
  settle(n: number) {
    const G = this.G,
      F = G.floor!,
      r = F.rooms.filter(q => q.flat === n).sort((a, b) => b.cells.length - a.cells.length)[0],
      c = G.flatCost(),
      e = this.pop(
        [(r.x0 + r.x1) / 2, G.lvl.y + 1.5, (r.z0 + r.z1) / 2],
        `<h3>${ic('bulb')}Rozsvítit byt</h3><div class="pp" style="padding:9px 11px;margin-bottom:8px">${this.cost(c)}<div style="font:14px 'PT Mono';margin-top:6px">+2 postele, další okno</div></div><button class="bt g" style="width:100%" ${G.can(c) ? '' : 'disabled'}>${ic('bulb')}Rozsvítit</button>`,
        'settle'
      );
    e.querySelector('button')!.addEventListener('click', ev => {
      ev.stopPropagation();
      this.close();
      G.settle(n);
    });
  }
  rules(h: House, no: number, after?: () => void) {
    if (this.G.mode === 'konec') return;
    this.close();
    this.cur = 'rules';
    if (this.G.mode === 'volno') this.G.mode = 'okno';
    audio.sfx('clank', { vol: 0.6 });
    this.wn.className = 'on dim';
    const e = el(
      `<div style="text-align:center;pointer-events:auto"><h2 style="font-size:26px;color:#f0e2b4;margin-bottom:18px;text-shadow:0 2px 6px #000">DOMOVNÍ ŘÁD · ${(this.G.floor ? jmenoDomu(this.G.floor.b) : 'Dům ' + no).toUpperCase()}</h2><div class="sg big" style="justify-content:center;gap:16px;flex-wrap:wrap">${h.rules.map(r => `<div class="en">${ic(RULES[r].ic)}${RULES[r].cs}<small>${RULES[r].how}</small></div>`).join('')}</div><div class="mono" style="color:#b9ad88;margin:20px 0 14px;font-size:17px">Dodržuj ho a nájemníci tě nechají být.</div><button class="bt" style="margin:0 auto;min-width:180px">Rozumím</button></div>`
    );
    this.wn.append(e);
    e.querySelector('button')!.addEventListener('click', () => {
      this.close();
      if (h.rules.includes('zout') && S.boots) this.toast('Zuj se: tlačítko vpravo dole', 'slip');
      after?.();
    });
  }
}
const score = (s: St) => {
  const d = it(s);
  return d.dmg
    ? ((d.dmg[0] + d.dmg[1]) / 2 / d.ap!) * 3 + (d.rng! > 1 ? 4 : 0) + (s.q || 0) * 1.5
    : (d.arm || 0) + (temp() > 20 ? (d.chlad || 0) * 0.8 - (d.heat || 0) * 0.3 : (d.heat || 0) * 0.5) + (d.cap || 0) * 0.4 + (s.q || 0) * 1.6;
};
const cap = (s: string) =>
  (({ ГАСТРОНОМ: 'Gastronom', ШКОЛА: 'Škola', ПОЛИКЛИНИКА: 'Poliklinika', КОТЕЛЬНАЯ: 'Kotelna', КИНО: 'Kino' }) as any)[s] ||
  s.charAt(0) + s.slice(1).toLowerCase();
import { CITIES } from '../data/cities';
import { misto } from '../data/mista';
export const cityName = (id: string) => CITIES.find(c => c.id === id)?.cs || misto(id)?.cs || id;
export { FOES, PNAMES, PORTRAITS, mod, val, weapon, cap };
