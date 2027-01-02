// Myš nad světem: co pod ní je, rohy na zemi kolem toho, správný kurzor a cedulka. V boji ukáže i cenu kroku.
import { jmeno } from '../game/people';
import * as THREE from 'three';
import type { Mk, Ui } from './ui';
import { ciloZOci } from './zoci';
import type { Unit } from '../game/units';
import type { Box } from '../world/level';
import type { Mach } from '../core/state';
import { praceTed } from '../game/domov';
import { S, maxHp, weapon, it } from '../core/state';
import { JOBS } from '../data/rules';
import { FR } from '../data/moc';
import { ic, im } from './kit';
import { mn } from '../core/rod';
import { cimUderi } from '../game/sila';
import type { Fight } from '../game/combat';
import { lezi, mujClovek, stavZdravi } from '../game/parta';
import { naladaCs } from '../game/druh';
import { smir } from '../game/pravidla';
import { stavStroje } from './stroj';
import { jmHaldy, naHalde, type Lozisko } from '../data/vyroba';
import { vidiKus, darPod } from '../game/kulisy';
import { radkyDaru } from '../game/dary';
import { DOSAH, dvereU } from '../game/mojeulice';
import { sanceOmracit, smiOmracit, uspany } from '../game/umim';
import { coZeTmy } from './pliz';
import { podMysi } from '../game/zarid';
import { jmenoPameti, vetaPameti } from '../game/pamet';
import { obrys, type Put } from '../world/interior';
import type { Hra } from '../game/base';

/** Co leží pod bodem na obrazovce. Podle téhož se rozhoduje i kliknutí. */
export interface Cil {
  x: number;
  z: number;
  px: number;
  pz: number;
  u: Unit | null;
  m: Mach | null;
  b: Box | null;
  h: { x: number; z: number } | null;
  /** kde na obrazovce se mířilo */ mys?: [number, number];
  /** z očí: značka věci na mušce */ zn?: Mk | null;
  /** z očí: na tohle místo na zemi není vidět */ mimo?: boolean;
  /** z očí: zavřené vnitřní dveře, `x` a `z` je krok za prahem */ dv?: boolean;
}
export function naCo(ui: Ui, sx: number, sy: number): Cil {
  if (ui.G.e.zOci) return ciloZOci(ui, sx, sy);
  const G = ui.G,
    e = G.e,
    y = G.lvl.y,
    near = (x: number, h: number, z: number) => {
      const p = e.worldToScreen(x, h, z);
      return Math.hypot(p.x - sx, p.y - sy);
    },
    // postava je na velkém obrazu větší, ať se do ní myš trefí celá
    dosah = Math.max(34, e.ppm * 0.62);
  let u: Unit | null = null,
    bd = dosah;
  for (const q of G.units) {
    if (!q.vis || q.st === 'mrtvy') continue;
    const d = Math.min(near(q.px, q.y + 1, q.pz), near(q.px, q.y + 0.3, q.pz) + 6);
    // kdo jde s hráčem, stojí mu pořád za zády: klik vedle něj patří zemi, ne jemu
    if (d < bd && (d < dosah * 0.5 || !G.druzi?.includes(q))) {
      bd = d;
      u = q;
    }
  }
  const p = e.screenToPlane(sx, sy, y),
    x = Math.floor(p.x),
    z = Math.floor(p.z),
    o: Cil = { x, z, px: p.x, pz: p.z, u, m: null, b: null, h: null };
  if (G.mode === 'boj') return o;
  if (!G.floor && G.yard) {
    const m = G.yard.mach(x, z) || ui.st.near(p.x, p.z);
    if (m && m.k !== 'plot' && G.seesM(m)) o.m = m;
    if (!G.rd) o.h = G.yard.heaps.find(h => x >= h.x && x < h.x + 3 && z >= h.z && z < h.z + 3) || null;
  }
  const b =
    G.lvl.boxes.find(b => x >= b.x && x < b.x + b.w && z >= b.z && z < b.z + b.d) ||
    G.lvl.boxes.find(b => near(b.x + b.w / 2, y + (b.h || 0.8) * 0.6, b.z + b.d / 2) < 24 && !G.empty(b));
  if (b && (!G.floor || G.visRooms.has(b.room!)) && !(G.empty(b) && !G.isStore(b))) o.b = b;
  return o;
}
/** Jak těžký soupeř to pro hráče je: poměr ran, které kdo potřebuje. Slova bez rodu, soupeř může být i žena. */
export function hrozba(u: Unit): [string, 1 | 0 | -1] {
  const f = u.foe!,
    // prázdná puška nikoho nezastraší: počítá se to, čím by hráč opravdu udeřil
    w = cimUderi(),
    d = w ? w.dmg! : [3 + S.a.sil / 2, 6 + S.a.sil / 2],
    ja = Math.max(1, (d[0] + d[1]) / 2 - f.arm * 0.6) * (w ? 1 : 1.3),
    on = ((f.dmg[0] + f.dmg[1]) / 2) * u.k,
    q = u.max / ja / Math.max(0.5, maxHp() / on);
  return q < 0.35
    ? ['mnohem slabší než ty', 1]
    : q < 0.8
      ? ['slabší než ty', 1]
      : q < 1.5
        ? ['asi jako ty', 0]
        : q < 2.6
          ? ['silnější než ty', -1]
          : ['smrtelné nebezpečí', -1];
}
const BARVY: Record<string, number> = { zly: 0xff5a3c, npc: 0xffd77a, druh: 0x8fd0ff, stroj: 0xffd77a, krok: 0xe9e0c0, ne: 0x7a6a58 };

/** Kam hozená věc dopadne, co to stojí a koho zasáhne, i když to jsou vlastní lidé. */
export function hodSem(F: Fight, x: number, z: number) {
  const d = it(F.hazi!),
    [moji, oni] = F.kohoHod(x, z),
    ja = F.odnesu(x, z),
    ap = F.cost();
  if (!F.dohodi(x, z)) return { ic: im(d.id), h: d.cs, p: 'Tam nedohodíš.' };
  return {
    ic: im(d.id),
    h: d.cs,
    p: '',
    r: [
      ['hod stojí', mn(ap, 'akci', 'akce', 'akcí'), F.ap < ap ? -1 : 0],
      ['zasáhne', oni ? mn(oni, 'soupeře', 'soupeře', 'soupeřů') : 'žádného soupeře', oni ? 1 : 0],
      ...(ja ? [['dosáhne i na tebe', ja, -1]] : []),
      ...(moji.length ? [['odnese to i', moji.join(', '), -1]] : [])
    ] as [string, string, number][],
    d: F.ap < ap ? 'Na hod nemáš akce.' : 'Klik: hodíš to sem. Esc: rozmyslíš si to.'
  };
}
export class Ukazatel {
  private o: THREE.LineSegments;
  private sig = '';
  private klic = '';
  private ceka = 0;
  private p: [number, number] | null = null;
  constructor(
    private ui: Ui,
    private cv: HTMLElement
  ) {
    this.o = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ transparent: true, opacity: 0.95, depthTest: false }));
    this.o.renderOrder = 60;
    this.o.frustumCulled = false;
    this.o.visible = false;
  }
  /** Rohy obdélníku na zemi; tlusté čáry z více rovnoběžek, protože WebGL umí jen jednobodové. */
  private rohy(x: number, z: number, w: number, d: number, y: number, c: number) {
    const s = [x, z, w, d, y, c].join();
    if (s === this.sig) return;
    this.sig = s;
    const P: number[] = [],
      L = Math.min(0.42, Math.min(w, d) * 0.3);
    for (let i = 0; i < 4; i++) {
      const k = -0.03 + i * 0.02,
        a = x + k,
        b = z + k,
        A = x + w - k,
        B = z + d - k;
      for (const [cx, cz, ux, uz] of [
        [a, b, 1, 1],
        [A, b, -1, 1],
        [a, B, 1, -1],
        [A, B, -1, -1]
      ])
        P.push(cx, y, cz, cx + ux * L, y, cz, cx, y, cz, cx, y, cz + uz * L);
    }
    this.o.geometry.dispose();
    this.o.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    (this.o.material as THREE.LineBasicMaterial).color.setHex(c);
  }
  pohyb(x: number, y: number) {
    this.p = [x, y];
  }
  /** Dlaždice pod myší. */
  kde(): [number, number] | null {
    if (!this.p) return null;
    const c = naCo(this.ui, ...this.p);
    return c.mimo ? null : [c.x, c.z];
  }
  pryc() {
    this.p = null;
    this.zhasni();
  }
  private zhasni() {
    this.ui.namireno = null;
    this.o.visible = false;
    this.klic = '';
    clearTimeout(this.ceka);
    this.cv.style.cursor = '';
    this.ui.tip?.say(null);
  }
  /** Trofej, zbraň na zdi nebo něčí kout pod myší: řekne, čí to je. */
  private pamet(): Put | null {
    const G = this.ui.G,
      F = G.floor;
    if (!F || !G.isHome() || G.mode !== 'volno' || !F.puts.some(p => p.txt != null)) return null;
    const bod = (h: number) => G.e.screenToPlane(this.p![0], this.p![1], F.y + h),
      p = podMysi(G as unknown as Hra, bod(0), bod(1));
    return p?.txt != null && G.visRooms.has(p.room) ? p : null;
  }
  /** Volá se jednou za snímek: postavy se pod myší hýbou, i když myš stojí. */
  tik() {
    const ui = this.ui,
      G = ui.G;
    if (!this.p) return;
    if (!G.me || G.lock || G.scena || ui.cur || ui.st.on || ui.zar.on || (G.mode !== 'volno' && G.mode !== 'boj')) {
      if (this.klic || this.o.visible) this.zhasni();
      return;
    }
    if (this.o.parent !== G.e.scene) G.e.scene.add(this.o);
    const c = (ui.namireno = Object.assign(naCo(ui, ...this.p), { mys: this.p })),
      Y = G.lvl.y + 0.06,
      F = G.F;
    let k = '',
      cur = '',
      dar: ReturnType<typeof darPod> = null,
      pam: Put | null = null,
      say: (() => any) | null = null;
    if (F?.hazi && F.my && !F.busy && c.u?.side !== 'zly') {
      // co má hráč v ruce, to tam dopadne: žádné prohození ani krok, dokud si to nerozmyslí
      const [x, z] = c.u && c.u !== G.me ? [c.u.x, c.u.z] : [c.x, c.z];
      if (F.dohodi(x, z) || c.u) {
        k = 'h' + x + ',' + z;
        cur = 'crosshair';
        this.rohy(x, z, 1, 1, Y, F.dohodi(x, z) ? BARVY.zly : BARVY.ne);
        say = () => F.hazi && hodSem(F, x, z);
      }
    } else if (c.u) {
      const u = c.u;
      k = 'u' + u.id;
      cur = u.side === 'zly' ? 'crosshair' : 'pointer';
      this.rohy(u.px - 0.5, u.pz - 0.5, 1, 1, Y, BARVY[u.side] || BARVY.npc);
      say = () => this.clovek(u);
    } else if (F) {
      const q = F.my && !F.busy ? F.reach.get(c.x + ',' + c.z) : undefined;
      if (q) {
        k = 'k' + c.x + ',' + c.z;
        cur = 'pointer';
        this.rohy(c.x, c.z, 1, 1, Y, BARVY.krok);
        say = () => ({
          ic: ic('boots'),
          h: `${Math.round(q * 10) / 10} akce`.replace('.', ','),
          p: `Zbude ti ${String(Math.max(0, Math.round((F.ap - q) * 10) / 10)).replace('.', ',')}.`
        });
      }
    } else if (c.m) {
      const m = c.m,
        [w, d] = G.yard.size(m.k, m.r);
      k = 'm' + m.id;
      cur = 'pointer';
      this.rohy(m.x, m.z, w, d, Y, BARVY.stroj);
      say = () => {
        const [t, q] = stavStroje(ui, m);
        return {
          ic: ic('stavba'),
          h: G.yard.def(m.k).cs,
          p: t + '.',
          r: m.hp < G.yard.hpMax(m) ? [['stav', Math.round((m.hp / G.yard.hpMax(m)) * 100) + ' %', m.hp < G.yard.hpMax(m) * 0.5 ? -1 : 0]] : [],
          s: q === 'ok' ? '' : '!',
          d: 'Klik: ovládání.'
        };
      };
    } else if ((pam = this.pamet())) {
      const p = pam,
        o = obrys(p);
      k = 'p' + p.k + o.x + ',' + o.z;
      this.rohy(o.x, o.z, o.w, o.d, Y, BARVY.stroj);
      say = () => ({
        ic: ic(p.k === 'trofej' ? 'trophy' : p.k === 'mapa_svaz' ? 'map' : p.k === 'koutek' ? 'gauc' : 'swords'),
        h: jmenoPameti(p.k, p),
        p: vetaPameti(p.k, p),
        r: p.den ? [['od dne', String(p.den)] as [string, string]] : []
      });
    } else if (c.zn) {
      // věc drží značka: ta se sama rozsvítí i s popiskem
      k = 'n' + c.zn.k;
      cur = 'pointer';
    } else if (c.b) {
      const b = c.b;
      k = 'b' + b.id;
      cur = 'pointer';
      this.rohy(b.x, b.z, b.w, b.d, Y, BARVY.stroj);
    } else if (c.h) {
      k = 'h' + c.h.x + ',' + c.h.z;
      cur = 'pointer';
      this.rohy(c.h.x, c.h.z, 3, 3, Y, BARVY.stroj);
      const h = c.h as { x: number; z: number; k: Lozisko; q?: number; dil?: 1 };
      say = () => ({
        ic: ic(naHalde(h)?.ic || 'hammer'),
        h: jmHaldy(h),
        p: 'Ber to rukama, nebo hned vedle postav rypadlo.',
        r: h.q && h.q > 1 ? [['bohaté', '×' + String(h.q).replace('.', ',')] as [string, string]] : [],
        d: 'Klik: ' + (naHalde(h)?.l || 'kopat').toLowerCase() + '.'
      });
    } else if (c.mimo) {
      // za zdí nebo v nebi není nač mířit
    } else if (!G.floor && (dar = darPod(G.city, c.x, c.z)) && vidiKus(G, dar)) {
      const D = dar;
      k = 'd' + D.id;
      this.rohy(D.x, D.z, D.w, D.h, Y, BARVY.stroj);
      const o = dvereU(G.c, G.city),
        p = o && Math.hypot(D.x - o[0], D.z - o[1]) <= DOSAH;
      say = () => ({ ic: ic(D.v.ic), h: D.v.cs, p: D.v.dar[1], r: radkyDaru(D.id), ...(p && { d: 'Přenést jde při zařizování ulice (Z).' }) });
    } else if (G.lvl.in(c.x, c.z) && G.lvl.mine(() => G.lvl.free(c.x, c.z)) && (!G.floor || G.sees(c))) {
      k = 'z' + c.x + ',' + c.z;
      this.rohy(c.x, c.z, 1, 1, Y, BARVY.krok);
      (this.o.material as THREE.LineBasicMaterial).opacity = 0.34;
    }
    if (!k) {
      if (this.klic) this.zhasni();
      return;
    }
    this.o.visible = k[0] !== 'n' && !(G.e.zOci && k[0] === 'z' && Math.hypot(c.px - G.me.px, c.pz - G.me.pz) > 9);
    if (k[0] !== 'z') (this.o.material as THREE.LineBasicMaterial).opacity = 0.7 + 0.25 * Math.sin(G.e.t * 5);
    if (k === this.klic) return;
    this.klic = k;
    this.cv.style.cursor = cur;
    clearTimeout(this.ceka);
    ui.tip?.say(null);
    if (say) {
      const f = say;
      this.ceka = window.setTimeout(
        () => {
          if (this.klic === k && this.p && !ui.cur) ui.tip?.say(f(), this.p[0], this.p[1], (!!F && k[0] === 'u') || !!ui.mysOci?.drzi, f);
        },
        F ? 120 : 320
      );
    }
  }
  private clovek(u: Unit) {
    const G = this.ui.G,
      f = u.foe,
      n = u.npc,
      q = mujClovek(u) || u.crew;
    if (G.mode === 'boj' && u.side === 'zly') return this.ui.tip.sance(u);
    const krok = G.mode === 'boj' && G.F?.my && !G.F.busy && G.F.partak(u.x, u.z) ? G.F.reach.get(u.x + ',' + u.z) : 0;
    if (krok)
      return {
        ic: ic('boots'),
        h: u.name || q?.name || '',
        p: `${Math.round(krok * 10) / 10} akce`.replace('.', ','),
        r: [['životy', `${Math.max(0, Math.ceil(u.hp))} / ${u.max}`]],
        d: 'Klik: prohodíte si místo.'
      };
    if (u.side === 'zly' && f) {
      const [t, k] = hrozba(u),
        pl = G.me.pliz;
      return {
        ic: ic('eye'),
        h: u.name || f.cs,
        p: !u.angry && smir(u) ? 'Zatím si tě nevšímá.' : u.st === 'sedi' || pl ? (u.pozor > 0.35 ? 'Něco tuší.' : 'Neví o tobě.') : '',
        r: [
          ['životy', `${Math.max(0, Math.ceil(u.hp))} / ${u.max}`],
          ['síla', t, k],
          ...(weapon() && !cimUderi() ? [['tvoje zbraň', 'není čím nabít', -1] as [string, string, -1]] : []),
          ...(pl && smiOmracit(G, u) ? [['omráčit', sanceOmracit(G, u) + ' %', 1] as [string, string, 1]] : [])
        ],
        d: pl
          ? coZeTmy(this.ui, u, smiOmracit(G, u))
          : u.a.look.kind === 'najemnik' && !u.angry
            ? uspany(u)
              ? 'Spí a o ničem neví. Klik: vybereš si, co dál.'
              : f.id === 'domovnik'
                ? 'Drží klíče od vchodu. Klik: domluvit se, pohrozit, nebo zaútočit.'
                : G.zdravil(u)
                  ? 'Klik: vybereš si, co dál.'
                  : 'Klik: pozdravit.'
            : G.naDosah(u)
              ? 'Klik: začít boj.'
              : 'Klik: doběhnout k němu a začít boj.'
      };
    }
    if (q)
      return {
        ic: ic('hand'),
        h: q.name,
        p: lezi(q) ? 'Je z tvé party a stůně.' : 'Tvoje parta.',
        r: [
          ...(lezi(q) ? [] : [['životy', stavZdravi(G, q).join(' / ')] as [string, string]]),
          ['práce', S.parta.includes(q) ? 'jde s tebou' : JOBS[praceTed(q)]?.[0] || 'pomáhá'],
          ['nálada', naladaCs(q)[0], q.mood > 1.5 ? 1 : q.mood < 0 ? -1 : 0]
        ],
        d: G.mode === 'boj' || G.rd ? '' : 'Klik: promluvit.'
      };
    if (!n) return { h: u.name || 'Někdo' };
    const zn = n.known,
      c = n.c;
    return {
      ic: ic('talk'),
      h: jmeno(n),
      s: n.trader ? 'obchoduje' : '',
      p: c?.fr && zn && FR[c.fr] ? FR[c.fr].cs + '.' : '',
      r:
        zn && c
          ? [
              [
                'vztah k tobě',
                c.vz > 40 ? 'přátelský' : c.vz > 10 ? 'dobrý' : c.vz < -30 ? 'nenávidí tě' : c.vz < -8 ? 'nemá tě rád' : 'nic moc',
                c.vz > 10 ? 1 : c.vz < -8 ? -1 : 0
              ]
            ]
          : [],
      d: u.side === 'npc' ? 'Klik: promluvit.' : ''
    };
  }
}
