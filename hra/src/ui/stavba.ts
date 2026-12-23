// Stavění na dvoře: nabídka strojů, pásy, podchody a potrubí tažením, řady strojů, kopírování, vylepšování a krok zpět.
import type { Ui } from './ui';
import type { Stavba as K } from '../data/vyroba';
import { STAVBY, PORADI, KATEG, NABOJE, UKLID, UZEL, JE_PAS, STUPEN_PASU, PODCHOD, DRAT, LOZ_CS, Lozisko, VYKRESY } from '../data/vyroba';
import { DIR, key, umiStavet } from '../game/yard';
import * as tov from '../game/tovarna';
import { cil, davek, hotovoD, otevreny } from '../game/vyzkum';
import { VYZKUM } from '../data/vyroba';
import { vyzkumOkno } from './tovarna';
import { prehledOkno } from './prehled';
import { strojOkno, stavStroje } from './stroj';
import { T } from './rozhovor';
import type { Mach, Sablona } from '../core/state';
import { S, it, save, clamp, add, mk } from '../core/state';
import { PROPS } from '../world/props';
import { propBox } from '../world/estate';
import { ITEMS } from '../data/items';
import { el, ic, im, small, U } from './kit';
import { thumbs } from '../world/yardview';
import { audio } from '../audio/audio';
import { cvic } from '../game/vyvoj';
import { cenaStroje } from '../game/vliv';
import type { P2 } from '../world/level';
import { STROJE } from '../world/stroje';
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
}
const novyKrok = (): Krok => ({ c: new Set(), s: { cs: '', w: 0, d: 0, m: [], b: [], t: [] } });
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
  open(k: Tool = null) {
    this.podokno = false;
    const G = this.G;
    if (this.on || !G.me || G.mode !== 'volno') return;
    this.ui.close();
    this.on = true;
    G.me.path = [];
    G.goalAct = null;
    G.cam = { x: G.me.px, z: G.me.pz + 2 };
    this.pic = thumbs(G.e);
    this.tool = k;
    this.zpetL = [];
    this.vpredL = [];
    this.kotva = null;
    this.ui.root.classList.add('stavba');
    this.e = el(
      `<div id="st"><div class="stm dk"></div><div class="stb pl"><div class="sth pp"></div><div class="stc"></div><div class="sts"></div></div></div>`
    );
    this.ui.root.append(this.e);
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
    G.yv.grid.visible = false;
    G.yv.popisky = false;
    this.bezNahledu();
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
    v.showKruh(null);
  }
  /** Vezme do ruky jiný nástroj. */
  private vem(t: Tool) {
    this.tool = t;
    this.kotva = null;
    this.info = '';
    this.bezNahledu();
    if (t !== 'sablona') this.sab = null;
    if (t) this.ui.close();
  }
  cmd(a: string) {
    audio.sfx('click', { vol: 0.5 });
    if (a === 'x') return this.close();
    if (a.startsWith('c:')) {
      this.cat = a.slice(2);
      this.vem(null);
    } else if (a === 'vy' || a.startsWith('vy:')) {
      this.vem(null);
      this.podokno = true;
      return vyzkumOkno(this.ui, a.slice(3));
    } else if (a === 'pr') {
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
      S.sablony?.splice(+a.slice(3), 1);
      this.vem(null);
      save();
    } else if (a === 'r') this.turn();
    else if (a === 'z') return this.zpet();
    else if (a === 'zz') return this.vpred();
    else if (a === 'b') this.vem(this.tool === 'bourat' ? null : 'bourat');
    else if (a === 'f') this.G.fast = this.G.fast > 1 ? 1 : 5;
    else if (a.startsWith('k:')) {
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
      const m = this.Y.mach(this.hx, this.hz!) || this.near(this.gx!, this.gz!);
      if (m) return void this.otocStroj(m);
    }
    this.r = (this.r + 1) % 4;
    if (this.tool && !NENI_STROJ.has(this.tool) && this.gx != null) this.ghost(this.gx, this.gz!);
  }
  otocStroj(m: Mach): boolean {
    const Y = this.Y,
      r = (m.r + 1) % 4,
      plno = Y.cells({ ...m, r }).some(([a, b]) => {
        const o = Y.at.get(b * 1000 + a);
        return (o && o !== m) || !Y.inZone(a, b) || (!o && !!Y.E.lvl.solid[Y.E.lvl.i(a, b)]);
      });
    if (plno) {
      this.ui.toast('Nemá se kam otočit', 'x', -1);
      return false;
    }
    m.r = r;
    this.G.yv.aim.delete(m.id);
    Y.index();
    this.G.solids();
    this.sfx('clank', 0.4);
    return true;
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
      if (o.hp > 0) q.s.m.push({ ...tov.opis(this.G, o), hp: o.hp });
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
    if (!q?.c.size) return;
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
      const n = Y.mach(m.x, m.z);
      if (n && m.hp) n.hp = Math.min(Y.hpMax(n.k), m.hp);
    }
    Y.index();
    G.solids();
    G.save();
    this.draw();
    return o;
  }
  zpet() {
    const q = this.zpetL.pop();
    if (!q) return void this.ui.toast('Není co vracet', 'x', -1);
    this.vpredL.push(this.vrat(q));
    this.sfx('unplace', 0.7);
    this.draw();
  }
  vpred() {
    const q = this.vpredL.pop();
    if (!q) return;
    this.zpetL.push(this.vrat(q));
    this.sfx('place', 0.6);
    this.draw();
  }
  // ——— lišta ———
  private draw() {
    if (!this.on) return;
    const G = this.G,
      t = this.tool,
      q = (s: string) => this.e.querySelector(s) as HTMLElement,
      c = cil(),
      hot = c ? Math.min(1, hotovoD(c) / davek(c)) : 0;
    this.nv = this.vyzva();
    q('.stc').innerHTML =
      KATEG.map(([k, cs, i]) => `<button class="tb ${this.cat === k ? 'on' : ''}" data-s="c:${k}" ${T(cs)}>${ic(i)}<span>${cs}</span></button>`).join(
        ''
      ) +
      `<button class="tb ${this.cat === 'sab' ? 'on' : ''}" data-s="c:sab" ${T('Šablony', 'Kus dvora si uložíš a postavíš jinde jedním klikem.')}>${ic('sablona')}<span>Šablony</span></button><button class="tb vyz ${this.nv ? 'jde' : ''}" data-s="vy" ${T(
        'Výzkum',
        c ? c.cs + ': ' + c.h + '.' : 'Vyber, na čem mají ústavy pracovat.',
        c ? [['hotovo', Math.floor(hot * 100) + ' %']] : [],
        'V'
      )}>${ic('vyzkum')}<span>Výzkum</span>${this.nv ? '<em>!</em>' : ''}${c ? `<i class="vp" style="width:${hot * 100}%"></i>` : ''}</button><button class="tb" data-s="pr" ${T('Přehled', 'Kolik se čeho vyrobí za minutu, co brzdí a plánovač.', [], 'P')}>${ic('graf')}<span>Přehled</span></button><i class="gap"></i><button class="ib ${G.fast > 1 ? 'on' : ''}" data-s="f" ${T('Zrychlit čas', 'Pětkrát rychleji, dokud stavíš.')}><b>▶▶</b></button><button class="ib ${this.zpetL.length ? '' : 'off'}" data-s="z" ${T('Krok zpět', 'Vrátí poslední stavbu i bourání.', [], 'Ctrl Z')}>${ic('undo')}</button><button class="ib" data-s="r" ${T('Otočit', '', [], 'R')}>${ic('tocit')}</button><button class="ib ${t === 'povys' ? 'on' : ''}" data-s="povys" ${T('Vylepšit plochu', 'Táhni přes pásy a stroje.', [], 'U')}>${ic('stupen')}</button><button class="ib ${t === 'bourat' ? 'on' : ''}" data-s="b" ${T('Bourat', 'Materiál se vrátí. Se Shiftem celou plochu.', [], 'X')}>${ic('bourat')}</button><button class="bt g" data-s="x">${ic('check')}Hotovo</button>`;
    const sc = q('.sts'),
      x = sc.scrollLeft;
    if (this.cat === 'sab') {
      sc.innerHTML =
        `<button class="sk ${t === 'vzor' ? 'on' : ''}" data-s="vzor" ${T('Uložit kus dvora', 'Táhni myší přes stroje a pásy, které chceš uložit.')}><i class="ik">${ic('plus')}</i><b>Uložit kus dvora</b></button>` +
        `<button class="sk ${t === 'kopie' ? 'on' : ''}" data-s="kopie" ${T('Kopírovat', 'Táhni přes kus dvora a postav ho hned vedle.', [], 'Ctrl C, Ctrl V')}><i class="ik">${ic('kopie')}</i><b>Kopírovat</b></button>` +
        `<button class="sk ${t === 'vystrih' ? 'on' : ''}" data-s="vystrih" ${T('Přestěhovat', 'Táhni přes kus dvora. Zbourá se a postavíš ho jinde.', [], 'Ctrl X')}><i class="ik">${ic('strih')}</i><b>Přestěhovat</b></button>` +
        (S.sablony || [])
          .map((s, i) => {
            const c = tov.cenaSablony(G, s);
            return `<button class="sk ${t === 'sablona' && this.sabI === i ? 'on' : ''} ${G.can(c) ? '' : 'no'}" data-s="s:${i}" ${T(
              s.cs,
              `${s.m.length} strojů a ${s.b.length} dílů pásu.`,
              c.map(([a, n]) => [it(a).cs, `${n} (máš ${G.count(a)})`] as [string, string]),
              'Klik: vzít do ruky. R otáčí.'
            )}><i class="ma">${this.mapka(s)}</i><b>${s.cs}</b><span>${c
              .slice(0, 3)
              .map(([a, n]) => `<u class="${G.count(a) >= n ? '' : 'no'}">${im(a)}${n}</u>`)
              .join('')}</span><s data-s="sx:${i}" ${T('Zahodit šablonu')}>${ic('x')}</s></button>`;
          })
          .join('');
      sc.scrollLeft = x;
      return this.hint();
    }
    sc.innerHTML = PORADI.filter(k => STAVBY[k]!.cat === this.cat)
      .sort((a, b) => +!umiStavet(a) - +!umiStavet(b))
      .map(k => {
        const d = STAVBY[k]!,
          cena = cenaStroje(k),
          ok = G.can(cena);
        if (!umiStavet(k))
          return `<button class="sk zam" data-s="vy:${d.v}" ${T(d.cs, d.h[0].toUpperCase() + d.h.slice(1) + '.', [], 'Nejdřív výzkum: ' + UZEL[d.v!].cs + '. Klik ho ukáže.')}><i style="background-image:url(${this.pic[k]})"></i>${ic('lock')}<b>${d.cs}</b></button>`;
        return `<button class="sk ${t === k ? 'on' : ''} ${ok ? '' : 'no'} ${cena.length > 3 ? 'c4' : ''}" data-s="k:${k}" ${T(
          d.cs,
          d.h[0].toUpperCase() + d.h.slice(1) + '.',
          [
            ...cena.map(([i, n]) => [it(i).cs, `${n} (máš ${G.count(i)})`] as [string, string]),
            ...(d.kw ? [[d.kw > 0 ? 'bere' : 'dává', Math.abs(d.kw) + ' kW'] as [string, string]] : []),
            ...(d.kour ? [['kouří', String(d.kour)] as [string, string]] : [])
          ],
          this.Y.tally(k) ? 'Stojí ti jich tu ' + this.Y.tally(k) + '.' : ''
        )}><i style="background-image:url(${this.pic[k]})"></i><b>${d.cs}</b><span>${cena.map(([i, n]) => `<u class="${G.count(i) >= n ? '' : 'no'}">${im(i)}${n}</u>`).join('')}</span></button>`;
      })
      .join('');
    sc.scrollLeft = x;
    this.hint();
  }
  private nv = false;
  private sabI = -1;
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
  private hint(bad = '') {
    if (!this.on) return;
    const h = this.e.querySelector('.sth') as HTMLElement,
      t = this.tool,
      d = t && !NENI_STROJ.has(t) ? STAVBY[t as K] : null,
      s =
        bad ||
        this.info ||
        (t === 'bourat'
          ? 'Klepni nebo táhni, co má zmizet. Shift bere celou plochu.'
          : t === 'vzor'
            ? 'Táhni myší přes kus dvora, který chceš uložit.'
            : t === 'kopie'
              ? 'Táhni přes kus dvora, který chceš zkopírovat.'
              : t === 'vystrih'
                ? 'Táhni přes kus dvora, který chceš přestěhovat.'
                : t === 'povys'
                  ? 'Táhni přes pásy a stroje, které chceš vylepšit.'
                  : t === 'sablona'
                    ? `<b>${this.sab?.cs}</b> · klikni, kam ji postavit. R otáčí.`
                    : t === 'podchod' && this.kotva
                      ? 'Teď klikni, kde má vyjet ven.'
                      : d
                        ? `<b>${d.cs}</b> · ${d.h}${d.kw && d.kw > 0 ? ` · ${d.kw} kW` : d.kw ? ` · dá ${-d.kw} kW` : ''}`
                        : this.Y.y.m.length
                          ? 'Q kapátko · R otočit · Ctrl C kopie · Shift+pravé nastavení'
                          : 'Vyber stroj dole a klepni na dvůr.');
    if ((h as any)._h !== s) {
      h.innerHTML = s;
      (h as any)._h = s;
    }
    h.classList.toggle('bad', !!bad);
  }
  /** Řádek pod myší, když není nic v ruce: co to je a co mu je. */
  private popis(px: number, pz: number) {
    const Y = this.Y,
      m = Y.mach(Math.floor(px), Math.floor(pz)) || this.near(px, pz);
    if (m) {
      const [s, ok] = stavStroje(this.ui, m),
        r = Y.rec(m);
      this.info = `<b>${STAVBY[m.k as K]!.cs}</b> · ${r?.out ? it(r.out).cs.toLowerCase() + ' · ' : ''}<span class="${ok}">${s}</span>`;
    } else {
      const h = Y.heaps.find(h => px >= h.x && px < h.x + 3 && pz >= h.z && pz < h.z + 3);
      this.info = h
        ? `<b>${LOZ_CS[h.k as Lozisko] || 'Halda'}</b> · ${h.q && h.q > 1 ? `kope se ${String(h.q).replace('.', ',')}× rychleji` : 'rypadlo musí stát hned vedle'}`
        : '';
    }
    this.hint();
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
  frame(dt: number) {
    if (!this.on) return;
    if (this.podokno) {
      if (this.G.mode === 'okno') return;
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
      this.e
        .querySelectorAll('.sk[data-s^="k:"]')
        .forEach(b => b.classList.toggle('no', !this.G.can(cenaStroje((b as HTMLElement).dataset.s!.slice(2) as K))));
      const c = cil(),
        vp = this.e.querySelector('.vp') as HTMLElement;
      if (this.vyzva() !== this.nv || !!c !== !!vp) this.draw();
      else if (c && vp) vp.style.width = Math.min(100, (hotovoD(c) / davek(c)) * 100) + '%';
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
  }
  pan: [number, number] = [0, 0];
  private lim() {
    const c = this.G.cam!,
      E = this.Y.E,
      me = this.G.me;
    c.x = clamp(c.x, Math.max(0, me.px - 60), Math.min(E.w, me.px + 60));
    c.z = clamp(c.z, Math.max(0, me.pz - 60), Math.min(E.h, me.pz + 60));
    this.G.e.snap(c.x, 0.9, c.z);
  }
  // ——— ukazatel ———
  private at(x: number, y: number) {
    return this.G.e.screenToPlane(x, y, 0);
  }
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
      poor = !this.G.can(cenaStroje(s));
    this.G.yv.showGhost(s, x, z, this.r, !y && !poor);
    this.hint(y || (poor ? 'Chybí materiál' : ''));
  }
  /** Šablona pod myší: kam padne a co jí vadí. */
  private plan(px: number, pz: number) {
    const s = this.sab!,
      x = Math.round(px - s.w / 2),
      z = Math.round(pz - s.d / 2),
      j = tov.sablonaJde(this.G, s, x, z),
      poor = !this.G.can(tov.cenaSablony(this.G, s));
    this.gx = px;
    this.gz = pz;
    this.G.yv.showPlan(s, x, z, !j.vadi && !poor);
    this.hint(j.vadi || (poor ? 'Chybí materiál' : ''));
    return { x, z, ok: !j.vadi && !poor };
  }
  private why(k: K, x: number, z: number) {
    return this.Y.why(
      k,
      x,
      z,
      this.r,
      (a, b) => !this.G.units.some(u => u.st !== 'mrtvy' && u.x === a && u.z === b) && !(this.G.me.x === a && this.G.me.z === b)
    );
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
      const m = this.Y.mach(x, z) || this.near(p.x, p.z);
      if (ev.button === 2 && m) {
        this.vzorM = tov.opis(this.G, m);
        this.ui.toast('Nastavení zkopírováno', 'kopie', 1);
        audio.sfx('click');
        this.mode = '';
        this.pts.delete(ev.pointerId);
        return;
      }
      if (ev.button === 0 && this.vzorM) {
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
    tov.nastavPodle(this.G, m, this.vzorM);
    const [x, z] = this.Y.mid(m);
    this.ui.float([x, 1.8, z], 'Nastaveno', '#cfe08a');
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
      const m = Y.mach(x, z),
        b = Y.belt(x, z);
      if (m) this.last = { x, z, mach: true };
      else if (b) {
        this.last = { x, z, own: true };
        // rychlejší pás starý rovnou vylepší, stejný ho klepnutím otočí
        if ((STUPEN_PASU[t as K] || 0) > (b.l || 0)) this.lay(x, z, b.d);
        else this.had = true;
      } else if (this.lay(x, z, this.r)) this.last = { x, z, own: true };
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
      this.zacniKrok();
      this.mode = 'erase';
      this.last = { x, z };
      this.erase(x, z, true);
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
  move(ev: PointerEvent) {
    const c: [number, number] = [ev.clientX, ev.clientY];
    if (!this.pts.has(ev.pointerId)) {
      if (ev.pointerType === 'mouse') {
        const p = this.at(...c);
        this.hx = Math.floor(p.x);
        this.hz = Math.floor(p.z);
        if (!this.tool) {
          this.gx = p.x;
          this.gz = p.z;
          this.popis(p.x, p.z);
        } else if (this.tool !== 'bourat' && !OBDEL.has(this.tool)) this.ghost(p.x, p.z);
      }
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
        b.d = (b.d + 1) % 4;
        this.r = b.d;
        for (const i of b.its) i[2] = b.d;
        this.Y.index();
        this.sfx('belt');
      } else if (l?.pend) {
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
      const [b, s, chybi] = tov.povysPlochu(G, x0, z0, x1, z1, (x, z) => this.dotkni(x, z));
      this.konecKroku();
      const co = [b ? b + ' dílů pásu' : '', s ? s + (s === 1 ? ' stroj' : s < 5 ? ' stroje' : ' strojů') : ''].filter(Boolean).join(' a ');
      this.ui.toast(co ? 'Vylepšeno: ' + co : chybi ? 'Chybí materiál' : 'Lepší už to nebude', 'stupen', co ? 2 : -1);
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
  private sfx(n: string, vol = 1) {
    (audio.sfx as any)(n, { vol, rate: 0.94 + Math.random() * 0.12 });
  }
  // ——— co prst udělá ———
  private pay(k: K, c: [string, number][] = cenaStroje(k)) {
    const G = this.G;
    if (!G.can(c)) {
      const m = c.find(([i, n]) => G.count(i) < n)!;
      if (performance.now() - this.said > 1500) {
        this.said = performance.now();
        this.ui.toast(
          'Chybí ' + it(m[0]).cs.toLowerCase() + (['srot', 'uhli', 'cihly', 'prkna'].includes(m[0]) ? '. Nakopej z hromady.' : ''),
          'x',
          -1
        );
        audio.sfx('miss', { vol: 0.5 });
      }
      return false;
    }
    G.pay(c);
    return true;
  }
  /** Položí nebo vylepší díl pásu. Přes cizí pás rovně = křížení. Rychlejší pás se kreslením nezhorší. */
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
    this.dotkni(x, z);
    Y.lay(x, z, d, cross, l as 0 | 1 | 2);
    this.sfx('belt', 0.7);
    return true;
  }
  /** Pás se kreslí dlaždici po dlaždici; přes cizí pás rovně = křížení, konec na pásu = napojení. */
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
      if (l.pend) {
        const o = this.Y.belt(l.x, l.z);
        if (o?.u && o.d !== d) {
          this.hint('Tady je podchod');
          return;
        }
        if (o && l.d === d && o.d % 2 !== d % 2) {
          if (!this.lay(l.x, l.z, d, true)) return;
        } else if (!this.lay(l.x, l.z, d)) return;
      } else if (l.own) {
        const o = this.Y.belt(l.x, l.z);
        if (o && o.d !== d && !o.u) {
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
        if (l.own && (b.d + 2) % 4 === d && !b.its.length && !b.u) {
          this.last = { x, z, own: true };
          continue;
        }
        this.last = { x, z, pend: true, d };
        continue;
      }
      if (!this.lay(x, z, d)) return;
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
      w = q.n < 2 ? '' : this.why('podchod', q.x, q.z);
    this.G.yv.showGhost('podchod', q.x, q.z, q.n ? q.d : this.r, !w && q.n > 1);
    this.G.yv.showRect([Math.min(k[0], q.x), Math.min(k[1], q.z), Math.max(k[0], q.x), Math.max(k[1], q.z)]);
    this.hint(w);
  }
  /** Postaví vjezd a výjezd. Rychlost má podle pásu, který do něj vede. */
  private podchod(k: P2, x: number, z: number) {
    const Y = this.Y,
      q = this.konecPodchodu(k, x, z);
    if (q.n < 2) return this.hint('Táhni aspoň o dvě dlaždice.');
    const w = this.why('podchod', ...k) || this.why('podchod', q.x, q.z);
    if (w) {
      this.hint(w);
      audio.sfx('miss', { vol: 0.5 });
      return;
    }
    const pred = Y.belt(k[0] - DIR[q.d][0], k[1] - DIR[q.d][1]) || Y.belt(...k),
      l = pred?.l || 0,
      c = new Map<string, number>();
    for (const u of [1, 2] as const) for (const [i, n] of Y.cenaPasu({ l: l || undefined, u })) c.set(i, (c.get(i) || 0) + n);
    if (!this.pay('podchod', [...c])) return;
    this.zacniKrok();
    for (const [a, b] of [k, [q.x, q.z] as P2]) {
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
    if (!this.pay(k)) return null;
    const Y = this.Y;
    for (const [a, b] of Y.cells({ k, x, z, r: this.r })) this.dotkni(a, b);
    const m = Y.put(k as any, x, z, this.r),
      vz = this.vzorM?.k === k ? this.vzorM : null,
      po = this.posl.get(k);
    if (vz) tov.nastavPodle(this.G, m, vz);
    else if (po) tov.nastavPodle(this.G, m, { ...po, vf: undefined, vp: undefined, mo: undefined, bv: undefined }, false);
    this.G.solids();
    this.sfx('place', k === 'plot' || k === 'zed' ? 0.5 : 1);
    this.G.e.shake = Math.max(this.G.e.shake, k === 'plot' ? 0.08 : 0.28);
    if (Y.rekord(k, Y.tally(k))) this.G.xp(['plot', 'sloup', 'zed'].includes(k) ? 1 : 6);
    S.stats.stroje = (S.stats.stroje || 0) + 1;
    if (!['plot', 'sloup', 'zed'].includes(k)) S.stats.strojeP = (S.stats.strojeP || 0) + 1;
    if (!quiet) cvic('mec', k === 'plot' || k === 'sloup' ? 4 : 16, 'stavba:' + k);
    return m;
  }
  /** Po položení jednoho stroje se otevře výběr výrobku; podruhé už si ho pamatuje. */
  private popoloz(m: Mach) {
    if (this.vzorM?.k === m.k || (this.posl.has(m.k) && m.k !== 'vydej')) return;
    if ((this.Y.recs(m).length > 1 && m.k !== 'kotel') || m.k === 'vydej') setTimeout(() => this.on && this.machine(m), 60);
  }
  /** Hráč v okénku stroje něco vybral: příští stejný bude stejný. */
  pamatuj(m: Mach) {
    this.posl.set(m.k, tov.opis(this.G, m));
  }
  private tap(px: number, pz: number, x: number, z: number) {
    const k = this.tool;
    if (k === 'sablona' && this.sab) {
      const p = this.plan(px, pz),
        s = this.sab;
      if (p.ok) {
        this.zacniKrok();
        for (const m of s.m) for (const [a, b] of this.Y.cells({ ...m, x: p.x + m.x, z: p.z + m.z })) this.dotkni(a, b);
        for (const b of s.b) this.dotkni(p.x + b.x, p.z + b.z);
        for (const [a, b] of s.t || []) this.dotkni(p.x + a, p.z + b);
        if (tov.postavSablonu(this.G, s, p.x, p.z)) {
          this.konecKroku();
          this.G.yv.showPlan(null);
          this.ui.toast('Postaveno: ' + s.cs, 'sablona', 2);
        } else this.krok = null;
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
    const m = this.Y.mach(x, z) || this.near(px, pz);
    if (m) return this.machine(m);
    const i = this.prop(x, z);
    if (i >= 0) return this.ask(i);
    this.ui.close();
  }
  /** Kapátko: vezme do ruky to, na co ukazuje myš, i s nastavením. */
  private kapatko() {
    const Y = this.Y;
    if (this.hx == null) return;
    const m = Y.mach(this.hx, this.hz!) || (this.gx != null ? this.near(this.gx, this.gz!) : null),
      b = Y.belt(this.hx, this.hz!);
    let k: K | null = null;
    if (m) k = m.k as K;
    else if (b) k = b.u ? 'podchod' : b.l === 2 ? 'pas3' : b.l === 1 ? 'pas2' : 'pas';
    else if (Y.tr.has(key(this.hx, this.hz!))) k = 'potrubi';
    if (k && !umiStavet(k)) return void this.ui.toast('Nejdřív výzkum: ' + UZEL[STAVBY[k]!.v!].cs, 'lock', -1);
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
  /** Vysoký stroj zakrývá i dlaždice za sebou: klepnutí na jeho vršek ho taky najde. */
  near(px: number, pz: number): Mach | null {
    for (let h = 0.5; h < 2.6; h += 0.5) {
      const x = Math.floor(px + h / 0.92),
        z = Math.floor(pz + h / 0.92),
        m = this.Y.mach(x, z);
      if (m && this.Y.size(m.k, m.r)[0] > 1) return m;
    }
    return null;
  }
  prop(x: number, z: number) {
    const P = this.Y.E.props;
    if (!this.Y.inZone(x, z)) return -1;
    for (let i = 0; i < P.length; i++) {
      const p = P[i];
      if (p.off || !UKLID[p.k] || Math.abs(p.x - x) > 7 || Math.abs(p.z - z) > 7) continue;
      const b = propBox(p);
      if (x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.h) return i;
    }
    return -1;
  }
  private ask(i: number) {
    const p = this.Y.E.props[i],
      e = this.ui.popAt(
        [p.x, 1.2, p.z],
        `<h3>${ic('bourat')}${PROPS[p.k].cs}</h3><div class="cst pp" style="padding:8px 10px;margin-bottom:8px">${UKLID[p.k].map(([k, n]) => `<span class="c1">${im(k)}+${n}</span>`).join('')}</div><button class="bt r" style="width:100%">${ic('bourat')}Uklidit</button>`,
        'uklid'
      );
    e.querySelector('button')!.addEventListener('click', ev => {
      ev.stopPropagation();
      this.ui.close();
      this.clear(i);
    });
  }
  private clear(i: number) {
    const G = this.G,
      p = this.Y.E.props[i];
    if (!p || p.off) return;
    if (S.nrg < 3) {
      this.ui.toast('Na to už nemáš sílu', 'nrg', -1);
      return;
    }
    G.clean(i, UKLID[p.k]);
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
  /** Zbourá stroj z jeho okénka. */
  zbourej(m: Mach) {
    this.jakoKrok(() => this.erase(m.x, m.z, true));
    this.draw();
  }
  keydown(k: string, ev?: KeyboardEvent) {
    const c = !!(ev?.ctrlKey || ev?.metaKey);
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
