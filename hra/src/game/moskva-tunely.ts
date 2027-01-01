// POZOR, PROZRAZUJE: Moskva. Tunely mezi stanicemi: co se v nich ozve, co se v nich pohne a jak se tomu dá projít.
// Pravidla strachu: nejdřív je něco slyšet, pak vidět a teprve potom to něco udělá. Zpátky se dá vždycky a nic nezabíjí.
import { spech } from './plizeni';
import { strana } from '../core/strana';
import * as THREE from 'three';
import type { Mk } from '../ui/ui';
import type { Vol } from '../data/events';
import type { P2 } from '../world/level';
import type { Lamp, Mood } from '../render/engine';
import { SPD, type Unit } from './units';
import { podoba } from './podoba';
import { S, clamp, dayN, jeLampa, mod, propusti, maSvetlo, nabiti, temp } from '../core/state';
import { R, hash, lerp, rng } from '../core/rng';
import { FOES } from '../data/rules';
import { lampyTunelu, teloTunelu, tvarTunelu, TvarTunelu, vlakTunelu, zdiTunelu } from '../world/moskva-metro';
import { STANICE_M, TUNEL, TUNELY, VZKAZY, type Tunel } from '../data/moskva-metro';
import { audio, type Sfx } from '../audio/audio';
import { bylM, cM, dnesM, oknoM, stalo, uzDnes } from './moskva';
import { kolo } from './moskva-fx';
import { bylLek, smiLek } from './strach';
import { Vyhled } from '../world/moskva-vyhled';
import { mericUlice } from '../ui/moskva';
import { type Dole, cinkni, dejPet, doleTed, naZemi, odkudTunelem, povestDole, postava, proslyT, volnoD, znackaD, zTunelu } from './moskva-metro';

/** Tunel, jak jím hráč jde: osa od vchodu k východu, kde na ní je a jak rychle. */
export interface TunelTed {
  T: TvarTunelu;
  k: Tunel;
  /** prošel jím hráč už někdy? */ klid: boolean;
  /** od které stanice jde: 0 = a, 1 = b */ od: 0 | 1;
  /** osa po půl metru ve směru chůze */ osa: P2[];
  /** kolik metrů po ose ušel, z kolika a jaký je to díl */ m: number;
  L: number;
  kk: number;
  /** jak daleko je od osy */ bok: number;
  /** metry za vteřinu, vyhlazené */ jde: number;
  t: number;
  /** do kdy ho po ráně nic netrefí */ po: number;
}
const tt = (q: Dole) => q.d.tt as TunelTed;
/** Bod osy v metrech od vchodu. */
const bod = (T: TunelTed, m: number): P2 => T.osa[clamp(Math.round(m * 2), 0, T.osa.length - 1)];
/** Kolmice k ose, do zadní zdi. */
const kolmo = (T: TunelTed, m: number): P2 => {
  const i = clamp(Math.round(m * 2), 1, T.osa.length - 2),
    [a, b] = [T.osa[i - 1], T.osa[i + 1]],
    l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
    n: P2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
  return n[0] + n[1] > 0 ? [-n[0], -n[1]] : n;
};
const bunka = (q: Dole, m: number, bok = 0): P2 => {
  const T = tt(q),
    [x, z] = bod(T, m),
    [a, b] = kolmo(T, m);
  return volnoD(q, Math.floor(x + a * bok), Math.floor(z + b * bok), 3) || [Math.floor(x), Math.floor(z)];
};
/** Zvuk z místa: podle dálky a strany. */
function zv(q: Dole, n: Sfx, p: P2, vol: number, o: { rate?: number; tlum?: number } = {}) {
  const me = q.G.me,
    dx = p[0] - me.px,
    dz = p[1] - me.pz,
    d = Math.hypot(dx, dz);
  audio.sfx(n, { vol: vol * clamp(1.05 - d / 30, 0.05, 1), pan: clamp(strana(dx, dz) / 13, -0.85, 0.85), tlum: clamp(d / 45, 0, 0.6), ...o });
}
const cekej = (ms: number) => new Promise<void>(r => setTimeout(r, SPD.sim ? 0 : ms));
/** Je hráč pořád v tomhle tunelu a nic ho nezaměstnává? */
const tady = (q: Dole) => doleTed() === q && q.G.mode === 'volno' && !q.G.lock;
/** Výklenek, ve kterém hráč stojí; -1 = v žádném. */
function vyklenekTed(q: Dole): number {
  const me = q.G.me,
    L = q.F.lvl;
  return tt(q).T.vyk.findIndex(v => Math.hypot(L.ox + v.x + 1 - me.px, L.oz + v.z + 1 - me.pz) < 1.35);
}
const stredV = (q: Dole, i: number): P2 => {
  const v = tt(q).T.vyk[i];
  return [q.F.lvl.ox + v.x + 1, q.F.lvl.oz + v.z + 1];
};
/** Rána v tunelu: potluče, vrátí kus zpátky, nikdy nezabije. */
function rana(q: Dole, n: number, co: string, kam?: P2) {
  const G = q.G,
    T = tt(q),
    u = Math.min(Math.round(n * Math.max(0.5, propusti(mod('arm')))), Math.max(0, Math.floor(S.hp) - 9));
  if (u > 0) G.hurt(u);
  else {
    G.e.shake = 0.5;
    G.ui.toast('Nohy tě neposlechnou. Odpočiň si', 'nrg', -1);
  }
  G.ui.float(G.me.head, co, '#ff8a6a', true);
  G.me.path = [];
  G.goalAct = null;
  if (kam) G.me.at(kam[0], kam[1], q.F.y);
  G.me.play('hit', { once: () => G.me.play('idle') });
  T.po = T.t + 2;
  G.look2();
}
const zhasni = (q: Dole) => {
  if (!S.torch) return;
  S.torch = false;
  // baterce vypadne kontakt, plamen sfoukne průvan
  if (jeLampa()) audio.sfx('satek', { vol: 0.6, rate: 1.3 });
  else audio.sfx('lek_zarovka', { vol: 0.35 });
  q.G.look2();
  q.G.ui.hud();
};
/** Pás po celé délce tunelu, v dané šířce a výšce: voda, kouř u země. */
function pas(q: Dole, sir: number, y: number, m: THREE.Material): THREE.Mesh {
  const T = tt(q),
    d = T.T.dr[0],
    P: number[] = [],
    I: number[] = [];
  d.b.forEach(([x, z], i) => {
    const a = d.b[Math.max(0, i - 1)],
      b = d.b[Math.min(d.b.length - 1, i + 1)],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1,
      n: P2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l],
      w = d.w[i] + sir;
    P.push(q.F.lvl.ox + x - n[0] * w, y, q.F.lvl.oz + z - n[1] * w, q.F.lvl.ox + x + n[0] * w, y, q.F.lvl.oz + z + n[1] * w);
    if (i) I.push(i * 2 - 2, i * 2, i * 2 - 1, i * 2 - 1, i * 2, i * 2 + 1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  const o = new THREE.Mesh(g, m);
  o.renderOrder = 3;
  return o;
}
const lampa = (q: Dole, p: P2, y: number, color: number, int: number, dist: number, flicker = 0.12, prio = 0): Lamp => {
  const l = { x: p[0], y: q.F.y + y, z: p[1], color, int, dist, flicker, prio } as Lamp;
  q.d.lampy.push(l);
  q.G.e.lamps.push(l);
  return l;
};
/** Práce na místě s kolečkem. */
async function praci(q: Dole, ms: number, cs: string): Promise<boolean> {
  const G = q.G;
  G.me.play('search');
  const ok = await G.ui.busy(ms, cs);
  G.me.play('idle');
  return ok && doleTed() === q;
}

// ═════════ co se v kterém tunelu děje ═════════
interface Udalost {
  vejdi?(q: Dole): void;
  /** co na místě zůstane, i když už se tu nic neděje */ potom?(q: Dole): void;
  tik?(q: Dole, dt: number, me: Unit): void;
  zn?(q: Dole): Mk[];
  /** obraz, který běží, i když je otevřené okno */ obraz?(q: Dole, dt: number): void;
  konec?(q: Dole): void;
  nalada?(M: Mood): Mood;
}
const temno = (M: Mood, k = 0.42): Mood => ({
  ...M,
  hemI: M.hemI * k,
  sunI: M.sunI * 0.3,
  haze: 0x030405,
  hazeA: 0.3,
  bg: 0x020304,
  vig: 1,
  sat: 0.82
});

// ——— kroky: čeho se bojíš, na to počkej ———
const kroky: Udalost = {
  vejdi(q) {
    q.d.bl = 0;
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q);
    if (d.stary) return spolu(q, dt);
    const zad = bod(T, T.m - lerp(10, 2.4, d.bl));
    if (T.jde > 0.7) {
      d.st = 0;
      d.slo = 1;
      d.bl = Math.min(1, d.bl + dt * 0.014);
      if ((d.ck = (d.ck ?? 0.3) - dt) < 0) {
        d.ck = T.jde > 4.6 ? 0.31 : 0.47;
        if (T.m > 5) zv(q, 'step_floor', zad, 0.2 + 0.55 * d.bl, { rate: 0.8 });
      }
    } else {
      d.st = (d.st || 0) + dt;
      if (d.slo && d.st > 0.5) {
        // ten jeden krok navíc, když už sám stojíš
        d.slo = 0;
        d.bl = Math.min(1, d.bl + 0.22);
        zv(q, 'step_floor', zad, 0.35 + 0.6 * d.bl, { rate: 0.76 });
        if ((d.nav = (d.nav || 0) + 1) === 2) G.ui.float(me.head, 'Ten krok nebyl tvůj.', '#c9bfa4');
      }
      if (d.st > 3 && T.kk > 0.16 && !d.jde) void prijde(q);
    }
    audio.napeti(0.2 + 0.6 * d.bl);
    if (T.kk > 0.9 && !d.dech && !d.jde) {
      d.dech = 1;
      audio.ztis(0.05, 2.6);
      setTimeout(() => {
        if (!tady(q)) return;
        zv(q, 'breath', bod(T, T.m - 1.5), 0.6);
        G.ui.float(me.head, '„Spadla ti rukavice.“', '#e8dcc0');
      }, 1300);
    }
  },
  konec: () => audio.napeti(0)
};
async function prijde(q: Dole) {
  const { G, d } = q,
    T = tt(q);
  d.jde = 1;
  for (let i = 0; i < 6; i++) {
    if (doleTed() !== q) return;
    // kdo se zase rozejde, za tím jdou dál jen kroky
    if (T.jde > 0.7 && i < 5) return void (d.jde = 0);
    zv(q, 'step_floor', bod(T, T.m - 6 + i * 0.9), 0.5 + i * 0.08, { rate: 0.78 });
    await cekej(520);
  }
  if (!tady(q)) return void (d.jde = 0);
  const p = bunka(q, T.m - 2),
    u = postava(q, 'mm:stary', { ...(podoba('l44', 4417, 'moskva') as any), hand: undefined }, p);
  u.face(G.me.x, G.me.z);
  G.me.face(p[0], p[1]);
  G.look2();
  d.stary = u;
  audio.napeti(0);
  const ted = () => void (d.spolu = 1);
  await oknoM(
    G,
    'obchuzkar',
    'boots',
    'Obchůzkář s francouzákem a bez lampy. „Ty svítíš. Já už si odvykl.“',
    [
      {
        cs: 'Jít kus spolu',
        ic: 'steps',
        p: 100,
        // podruhé je to už jen společná cesta
        ok: bylM('obchuzka')
          ? { t: 'Kroky byly pořád dvoje. Už to nevadilo.', fce: ted }
          : { t: 'Kroky byly pořád dvoje. Už to nevadilo.', xp: 60, fce: () => (stalo('obchuzka'), povestDole(G, 3), ted()) }
      },
      ...(bylM('obchuzkar')
        ? []
        : [
            {
              cs: 'Dát mu žárovku',
              ic: 'bulb',
              p: 100,
              da: [['zarovka', 1]],
              vp: '+5 pětníků',
              ok: {
                t: 'Dal si ji do kapsy u srdce. „Schovám ji. Na slavnost.“',
                xp: 80,
                fce: () => (stalo('obchuzkar'), povestDole(G, 6), dejPet(G, 5, true), ted())
              }
            }
          ]),
      { cs: 'Zeptat se, na co čeká', ic: 'talk', p: 100, ok: { t: '„Na vlak ve 23.40. Vždycky měl zpoždění.“', fce: ted } }
    ] as unknown as Vol[],
    { por: 'l44', name: 'Obchůzkář', f: false }
  );
  d.spolu = 1;
}
/** Kdo jde s hráčem: drží se dva kroky za ním. */
function spolu(q: Dole, dt: number) {
  const { d } = q,
    u = d.stary as Unit;
  if (!d.spolu || (d.ss = (d.ss ?? 0) - dt) > 0) return;
  d.ss = 0.5;
  const me = q.G.me;
  if (Math.hypot(u.px - me.px, u.pz - me.pz) < 2.4) return;
  const c = bunka(q, tt(q).m - 1.6);
  u.path = q.F.lvl.path([u.x, u.z], c, { near: true, max: 5000 }) || [];
}

// ——— voda: co jde za světlem ———
const voda: Udalost = {
  vejdi(q) {
    const { d, g } = q,
      T = tt(q);
    d.p = T.L * 0.55;
    d.luc = [T.L * 0.34, T.L * 0.68].map(m => ({ m, l: null as Lamp | null, do: 0 }));
    if (SPD.sim) return;
    d.hlad = pas(
      q,
      0.3,
      q.F.y + 0.24,
      new THREE.MeshPhongMaterial({ color: 0x1c3a3c, specular: 0x9fc4c4, shininess: 70, transparent: true, opacity: 0.72, depthWrite: false })
    );
    g.add(d.hlad);
    d.vln = [];
    for (const l of d.luc) lucernaTelo(q, l.m);
  },
  // voda opadla, lucerny tu visí dál
  potom(q) {
    const L = tt(q).L;
    q.g.add(
      pas(
        q,
        0.3,
        q.F.y + 0.07,
        new THREE.MeshPhongMaterial({ color: 0x1c3a3c, specular: 0x9fc4c4, shininess: 70, transparent: true, opacity: 0.6, depthWrite: false })
      )
    );
    for (const m of [L * 0.34, L * 0.68]) lucernaTelo(q, m);
  },
  obraz(q, dt) {
    for (const v of (q.d.vln || []) as THREE.Mesh[]) {
      const u = v.userData;
      if (!v.visible) continue;
      u.t += dt / u.d;
      if (u.t >= 1) {
        v.visible = false;
        continue;
      }
      v.scale.setScalar(lerp(u.a, u.b, u.t));
      (v.material as THREE.MeshBasicMaterial).opacity = u.s * (1 - u.t);
    }
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      sviti = S.torch && nabiti() > 0,
      luc = d.luc.filter((l: any) => l.do > T.t).sort((a: any, b: any) => Math.abs(a.m - d.p) - Math.abs(b.m - d.p))[0];
    for (const l of d.luc)
      if (l.l && l.do <= T.t) {
        l.l.int = 0;
        l.l = null;
        audio.sfx('lek_zarovka', { vol: 0.2 });
      }
    // kam to jde: nejdřív za lucernou, pak za baterkou, jinak domů
    const dal = Math.abs(d.p - T.m),
      utek = d.utek > T.t,
      cil = utek ? (d.p < T.m ? 4 : T.L - 4) : luc ? luc.m : sviti && dal < 26 ? T.m : T.L * 0.55 + Math.sin(T.t * 0.25) * 5,
      v = utek ? 4.5 : luc ? 2.6 : sviti ? lerp(1.5, 2.7, clamp((T.t - 4) / 12, 0, 1)) : 1;
    d.p += clamp(cil - d.p, -v * dt, v * dt);
    const p = bod(T, d.p);
    if ((d.cv = (d.cv ?? 1) - dt) < 0) {
      const jede = Math.abs(cil - d.p) > 0.5;
      d.cv = jede ? 0.42 : 1.5;
      vlnka(q, p[0] + R.f(-0.3, 0.3), p[1] + R.f(-0.3, 0.3), jede ? 1.5 : 0.8, jede ? 0.5 : 0.24);
      if (dal < 24 && (jede || R.ch(0.4))) zv(q, 'splouch', p, jede ? 0.55 : 0.25, { rate: 0.7 });
    }
    if (T.jde > 0.7 && (d.mv = (d.mv ?? 0) - dt) < 0) {
      d.mv = 0.5;
      vlnka(q, me.px, me.pz, 0.9, 0.2);
      audio.sfx('splouch', { vol: 0.12, rate: 1.2 });
    }
    audio.napeti(clamp(1 - dal / 14, 0, 0.9) * (sviti || dal < 4 ? 1 : 0.6));
    if (!d.rada && sviti && dal < 15) {
      d.rada = 1;
      G.ui.float(me.head, 'Jde to za světlem.', '#c9bfa4');
    }
    if (dal > 1.3 || utek || T.t < T.po) return;
    if (sviti) {
      zv(q, 'splouch', p, 1, { rate: 0.6 });
      for (let i = 0; i < 4; i++) vlnka(q, p[0], p[1], 1.4 + i * 0.7, 0.7);
      zhasni(q);
      G.e.shake = 0.8;
      rana(q, 17, 'Něco tě strhlo pod vodu');
      d.utek = T.t + 7;
    } else if (!d.otrel) {
      d.otrel = 1;
      G.ui.float(me.head, 'Něco se ti otřelo o nohu.', '#c9bfa4');
      zv(q, 'splouch', p, 0.5, { rate: 0.6 });
      audio.srdce(0.7, 5);
    }
  },
  zn(q) {
    const T = tt(q);
    return q.d.luc
      .filter((l: any) => l.do <= T.t && Math.abs(l.m - T.m) < 9)
      .map((l: any, i: number) => {
        const [x, z] = bod(T, l.m),
          [a, b] = kolmo(T, l.m);
        return znackaD(q, 'luc' + i, [x + a * 2, z + b * 2], 'fire', 'Rozsvítit lucernu', () => void zapal(q, l), { y: 1.9 });
      });
  },
  konec: () => audio.napeti(0)
};
async function zapal(q: Dole, l: { m: number; l: Lamp | null; do: number }) {
  if (!(await praci(q, 800, 'Lucerna'))) return;
  const T = tt(q),
    [x, z] = bod(T, l.m),
    [a, b] = kolmo(T, l.m);
  l.do = T.t + 17;
  l.l = lampa(q, [x + a * 2.2, z + b * 2.2], 1.9, 0xffb050, 15, 11, 0.2, 6);
  audio.sfx('zapalka', { vol: 0.5 });
  q.G.look2();
}
/** Lucerna na zadní zdi. */
function lucernaTelo(q: Dole, m: number) {
  const T = tt(q),
    i = clamp(Math.round(m * 2), 0, T.osa.length - 1),
    [x, z] = T.osa[i],
    [a, b] = kolmo(T, m),
    w = T.T.dr[0].w[T.od ? T.osa.length - 1 - i : i] + 0.35,
    o = zdiTunelu('lucerna');
  o.position.set(x + a * w, q.F.y + 1.75, z + b * w);
  o.rotation.y = Math.atan2(-a, -b);
  q.g.add(o);
}
function vlnka(q: Dole, x: number, z: number, r: number, sila: number) {
  if (SPD.sim) return;
  const L = (q.d.vln ||= []) as THREE.Mesh[];
  let v = L.find(o => !o.visible);
  if (!v) {
    if (L.length > 22) return;
    v = new THREE.Mesh(
      new THREE.RingGeometry(0.86, 1, 28).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xa8cccc, transparent: true, opacity: 0, depthWrite: false })
    );
    v.renderOrder = 4;
    L.push(v);
    q.g.add(v);
  }
  v.visible = true;
  v.position.set(x, q.F.y + 0.26, z);
  v.userData = { t: 0, d: 1.5, a: 0.15, b: r, s: sila };
}

// ——— krysy: dokud svítíš, nejdou blíž ———
const krysy: Udalost = {
  vejdi(q) {
    const { d, G } = q,
      T = tt(q);
    d.vypne = 7;
    d.sv = T.T.vyk.map(() => null);
    d.kr = [];
    for (let i = 0; i < 6; i++) {
      const p = bunka(q, T.L * 0.25 + i * 3, i % 2 ? 1 : -1),
        u = postava(q, 'mm:k' + i, FOES.krysa.look[i % FOES.krysa.look.length], p);
      u.spd = 4.4;
      d.kr.push({ u, s: i % 3 ? 1 : -1, r: 6 + (i % 3) * 1.4, b: i % 2 ? 1.2 : -1.2, c: 0 });
    }
    G.look2();
    if (!SPD.sim) for (let i = 0; i < T.T.vyk.length; i++) svickaV(q, i, false);
  },
  potom(q) {
    for (let i = 0; i < tt(q).T.vyk.length; i++) svickaV(q, i, false);
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      uSvetla = d.sv.some((l: Lamp | null) => l && Math.hypot(l.x - me.px, l.z - me.pz) < 3.4),
      sviti = (S.torch && nabiti() > 0) || uSvetla;
    if (S.torch && nabiti() > 0) {
      if ((d.vypne -= dt) < 0) {
        d.vypne = R.f(8, 13);
        zhasni(q);
        d.kont = 1;
        if (!d.rada) G.ui.float(me.head, jeLampa() ? 'Průvan! Lampa zhasla.' : 'Kontakt! Zatřást s ní.', '#ffd86a');
        d.rada = 1;
        zv(q, 'squeak', bod(T, T.m + 5), 0.7);
      }
    } else if (S.torch === false && d.kont && uSvetla) d.vypne = Math.max(d.vypne, 4);
    let bliz = 99;
    for (const k of d.kr) {
      const u = k.u as Unit,
        dd = Math.hypot(u.px - me.px, u.pz - me.pz);
      bliz = Math.min(bliz, dd);
      if ((k.c -= dt) > 0) continue;
      k.c = R.f(0.3, 0.6);
      // na světle couvají, ve tmě jdou k botám
      const m = clamp(T.m + k.s * (sviti ? k.r : 0.7), 1, T.L - 1);
      if (sviti && dd > k.r - 1.5 && dd < k.r + 5 && R.ch(0.6)) continue;
      u.path = q.F.lvl.path([u.x, u.z], bunka(q, m, sviti ? k.b : R.f(-0.6, 0.6)), { near: true, max: 4000 }) || [];
      if (R.ch(0.16)) zv(q, 'squeak', [u.px, u.pz], 0.4, { rate: R.f(0.9, 1.25) });
    }
    audio.napeti(sviti ? 0.25 : 0.75);
    if (sviti || bliz > 1.7) return void (d.hl = 0);
    d.hl = (d.hl || 0) + dt;
    if (d.hl > 1.1) {
      d.hl = 0;
      if (S.hp > 14) G.hurt(4);
      zv(q, 'squeak', [me.px + 0.5, me.pz], 0.8, { rate: 0.85 });
      G.ui.float(me.head, 'Kousnutí', '#ff8a6a');
    }
  },
  zn(q) {
    const { d, G } = q,
      T = tt(q),
      o: Mk[] = [];
    if (d.kont && !S.torch && maSvetlo() && nabiti() > 0)
      o.push({
        k: 'mmtb',
        p: [G.me.px, G.me.y + 2.7, G.me.pz],
        ic: jeLampa() ? 'svicka' : 'torch',
        c: 'p l',
        l: jeLampa() ? 'Zapálit lampu' : 'Zatřást baterkou',
        f: () => {
          if (jeLampa()) audio.sfx('zapalka', { vol: 0.5 });
          d.kont = 0;
          d.vypne = R.f(8, 13);
          (G.ui as any).cmd('torch');
        }
      } as Mk);
    T.T.vyk.forEach((_, i) => {
      if (d.sv[i]) return;
      const [x, z] = stredV(q, i);
      if (Math.hypot(x - G.me.px, z - G.me.pz) < 9)
        o.push(znackaD(q, 'sv' + i, [x, z], 'svicka', 'Rozsvítit', () => void svicka(q, i), { y: 1.6, c: 'l' }));
    });
    return o;
  },
  konec: () => audio.napeti(0)
};
async function svicka(q: Dole, i: number) {
  if (!(await praci(q, 500, 'Svíčka'))) return;
  const [x, z] = stredV(q, i);
  audio.sfx('zapalka', { vol: 0.5 });
  q.d.sv[i] = lampa(q, [x, z], 1.2, 0xffb050, 10, 9, 0.25, 4);
  svickaV(q, i, true);
  q.G.look2();
}
function svickaV(q: Dole, i: number, on: boolean) {
  if (SPD.sim) return;
  const v = tt(q).T.vyk[i],
    [x, z] = stredV(q, i);
  q.d['sk' + i]?.removeFromParent();
  const o = (q.d['sk' + i] = zdiTunelu(on ? 'svicka1' : 'svicka0'));
  o.position.set(x + v.nx * 0.75, q.F.y, z + v.nz * 0.75);
  q.g.add(o);
}

// ——— zával: strop poslouchá ———
const zaval: Udalost = {
  vejdi(q) {
    const { d, g } = q,
      T = tt(q);
    d.hl = 0;
    d.pad = [];
    // vyhrabaný člověk počká, dokud si s ním hráč nepromluví
    d.muz = bylM('zaval') ? 2 : bylM('zavalVen') ? 1 : 0;
    d.mm = T.L * (T.od ? 0.39 : 0.61);
    if (SPD.sim) return;
    // v projitém tunelu už nic nepadá, ale suť tu leží dál a kdo je pod ní, ten čeká
    if (T.klid && d.muz === 2) return;
    const r = rng(hash('suť' + q.t));
    for (let i = 0; i < 26; i++) {
      const m = r.f(6, T.L - 6),
        [x, z] = bod(T, m),
        [a, b] = kolmo(T, m),
        o = zdiTunelu('kamen' + r.int(0, 2)),
        s = r.f(0.25, 0.7);
      o.position.set(x + a * r.f(1.7, 2.3), q.F.y, z + b * r.f(1.7, 2.3));
      o.scale.setScalar(s);
      o.rotation.y = r.f(0, 6);
      g.add(o);
    }
    if (d.muz === 1) zasypany(q);
    if (d.muz) return;
    const h = zdiTunelu('hromada'),
      [x, z] = bod(T, d.mm),
      [a, b] = kolmo(T, d.mm);
    h.position.set(x + a * 2.6, q.F.y, z + b * 2.6);
    d.hrom = h;
    g.add(h);
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      ticho = !S.boots;
    if (T.klid) return;
    d.hl = clamp(d.hl + (T.jde > 0.7 ? (T.jde > 4.4 ? 34 : 15) * (ticho ? 0.35 : 1) : -24) * dt, 0, 100);
    mericUlice({ ic: 'polom', mer: ['strop', d.hl] });
    audio.napeti(d.hl / 130);
    if (d.hl > 55 && (d.pr = (d.pr ?? 0) - dt) < 0) {
      d.pr = lerp(0.5, 0.12, (d.hl - 55) / 45);
      const X = me.px + R.f(-2.5, 2.5),
        Z = me.pz + R.f(-2.5, 2.5);
      q.cast.dej(X, q.F.y + 3, Z, { v: [0, -2.6, 0], s: [0.2, 0.7], a: 0.4, d: 1, c: 0x9a8c78 });
      if (!d.rada) {
        d.rada = 1;
        G.ui.float(me.head, ticho ? 'Pomalu.' : 'Stát. V ponožkách je tišeji.', '#ffd86a');
      }
      if (R.ch(0.3)) zv(q, 'scale', [X, Z], 0.25, { rate: 0.5 });
    }
    if (d.hl >= 100) {
      d.hl = 42;
      audio.sfx('hrom', { vol: 0.35, rate: 0.7 });
      G.e.shake = 0.7;
      // první kámen míří tam, kde hráč stojí, další okolo; na všechny je vteřina a kousek
      for (let i = 0; i < 5; i++) {
        const [x, z] = i ? [me.px + R.f(-3.4, 3.4), me.pz + R.f(-3.4, 3.4)] : [me.px, me.pz];
        spustKamen(q, x, z, 1.15 + i * 0.22);
      }
    }
    for (const k of d.pad as Kamen[]) {
      k.t += dt;
      const u = k.t / k.za;
      if (k.stin) (k.stin.material as THREE.MeshBasicMaterial).opacity = 0.25 + 0.55 * u * u;
      if (k.o) k.o.position.y = q.F.y + 9 * (1 - clamp((u - 0.72) / 0.28, 0, 1) ** 2);
      if (k.o) k.o.visible = u > 0.72;
      if (u < 1) continue;
      k.hot = true;
      k.stin?.removeFromParent();
      zv(q, 'wreck', [k.x, k.z], 0.8);
      G.e.shake = Math.max(G.e.shake, 0.45);
      for (let i = 0; i < 5; i++)
        q.cast.dej(k.x, q.F.y + 0.2, k.z, { v: [R.f(-1.6, 1.6), R.f(0.4, 1.4), R.f(-1.6, 1.6)], s: [0.5, 1.9], a: 0.45, d: 1.3, c: 0x9a8c78 });
      if (T.t > T.po && Math.hypot(me.px - k.x, me.pz - k.z) < 0.95) rana(q, 15, 'Kámen');
    }
    d.pad = d.pad.filter((k: Kamen) => !k.hot);
  },
  zn(q) {
    const { d } = q,
      T = tt(q);
    if (d.muz === 2 || Math.abs(d.mm - T.m) > 10) return [];
    const [x, z] = bod(T, d.mm),
      [a, b] = kolmo(T, d.mm);
    return [
      znackaD(
        q,
        'suť',
        [x + a * 2, z + b * 2],
        d.muz ? 'talk' : 'ear',
        d.muz ? 'Kdo jsi?' : d.hazi ? 'Odházet kamení' : 'Někdo tam klepe',
        () => void odhaz(q),
        { y: 1.8 }
      )
    ];
  },
  konec() {
    audio.napeti(0);
    mericUlice(null);
  }
};
interface Kamen {
  x: number;
  z: number;
  t: number;
  za: number;
  o: THREE.Object3D | null;
  stin: THREE.Mesh | null;
  hot?: boolean;
}
function spustKamen(q: Dole, x: number, z: number, za: number) {
  const k: Kamen = { x, z, t: 0, za, o: null, stin: null };
  if (!SPD.sim) {
    k.stin = kolo(1.25, 0xff7a4a, 0.2);
    k.stin.position.set(x, q.F.y + 0.2, z);
    k.o = zdiTunelu('kamen' + R.int(0, 2));
    k.o.position.set(x, q.F.y + 9, z);
    k.o.visible = false;
    q.g.add(k.stin, k.o);
  }
  q.d.pad.push(k);
}
async function odhaz(q: Dole) {
  const { G, d } = q,
    T = tt(q);
  if (d.muz === 1) return mluvZasypany(q);
  if (!d.hazi) {
    d.hazi = 1;
    zv(q, 'klepani', bod(T, d.mm), 0.8);
    return void G.ui.float(G.me.head, 'Tři krátké, tři dlouhé. A pak kýchnutí.', '#e8dcc0');
  }
  if (!(await praci(q, 2200, 'Kamení'))) return;
  d.hl = Math.min(88, d.hl + 20);
  audio.sfx('wreck', { vol: 0.35, rate: 1.2 });
  if (d.hrom) d.hrom.scale.y = 1 - (d.hazi / 3) * 0.8;
  if (++d.hazi < 4) return;
  d.muz = 1;
  stalo('zavalVen');
  zasypany(q);
  G.look2();
  await mluvZasypany(q);
}
/** Vyhrabaný stojí u stěny, kde ho hráč našel. */
function zasypany(q: Dole) {
  const { G, d } = q,
    T = tt(q),
    [x, z] = bod(T, d.mm),
    [a, b] = kolmo(T, d.mm),
    p = volnoD(q, Math.floor(x + a * 1.4), Math.floor(z + b * 1.4), 3);
  if (p) postava(q, 'mm:zas', { ...(podoba('l30', 3301, 'moskva') as any), hand: undefined }, p).face(G.me.x, G.me.z);
}
/** Co s lístkem: vyřízené je to, teprve když si hráč vybere. */
async function mluvZasypany(q: Dole) {
  const { G, d } = q,
    hotovo = (povest: number, pet = 0) => {
      d.muz = 2;
      stalo('zaval');
      povestDole(G, povest);
      if (pet) dejPet(G, pet, true);
    };
  await oknoM(
    G,
    'zasypany',
    'hand',
    '„Já si jen odskočil,“ řekl a oklepal se. „V březnu.“ V ruce držel čtyři pětníky na lístek.',
    [
      {
        cs: 'Vzít si jeden',
        ic: 'coin',
        p: 100,
        vp: '+1 pětník',
        ok: { t: 'Zbylé tři ti strčil do kapsy taky. „Já už nikam nejedu.“', xp: 120, fce: () => hotovo(8, 4) }
      },
      {
        cs: 'Nechat mu je',
        ic: 'heart',
        p: 100,
        ok: { t: 'Na Kyjevské ho chvíli nikdo nepoznal. Pak mu někdo dal polévku a bylo jasno.', xp: 120, fce: () => hotovo(14) }
      }
    ] as unknown as Vol[],
    { por: 'l30', name: 'Zasypaný', f: false }
  );
}

// ——— vlak: když koleje zpívají, jde se do výklenku ———
const ZPIV = 4.6;
const vlak: Udalost = {
  vejdi(q) {
    q.d.za = 6.5;
    q.d.kde = null;
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      sv = bylM('vlaky');
    if (d.kde == null) {
      d.za -= dt;
      if (d.za < ZPIV) {
        if (!d.zpiva) {
          d.zpiva = 1;
          if (!d.rada) G.ui.float(me.head, 'Koleje zpívají.', '#ffd86a');
          d.rada = 1;
        }
        const k = 1 - d.za / ZPIV;
        if ((d.zz = (d.zz ?? 0) - dt) < 0) {
          d.zz = lerp(0.6, 0.16, k);
          audio.sfx('zvon', { vol: 0.12 + 0.3 * k, rate: 1.9 + k * 0.5 });
        }
        G.e.shake = Math.max(G.e.shake, 0.06 + 0.2 * k * k);
        audio.napeti(0.3 + 0.6 * k);
      }
      if (d.za > 0) return;
      // jede zezadu, nebo proti: pokaždé jinak
      d.smer = hash(`${q.t}/${dayN()}/${(d.kolik = (d.kolik || 0) + 1)}`) % 2 ? 1 : -1;
      d.kde = d.smer > 0 ? -20 : T.L + 20;
      d.zpiva = 0;
      audio.sfx('horn', { vol: 0.35, rate: 1.3 });
      if (!SPD.sim) {
        d.v = [0, 1, 2].map(i => vlakTunelu(sv, i));
        for (const v of d.v) q.g.add(v);
        d.cel = lampa(q, bod(T, d.kde), 1.9, 0xffe2a8, sv ? 26 : 12, 17, 0, 50);
      }
      return;
    }
    d.kde += d.smer * (sv ? 9 : 16) * dt;
    stavVlaku(q);
    if ((d.zz = (d.zz ?? 0) - dt) < 0) {
      d.zz = 0.13;
      zv(q, 'clank', bod(T, d.kde), 0.75, { rate: 0.7 });
      G.e.shake = Math.max(G.e.shake, 0.5 * clamp(1.2 - Math.abs(d.kde - T.m) / 24, 0, 1));
    }
    // čelo už u něj je a poslední vůz ho ještě neminul
    const u = (d.kde - T.m) * d.smer;
    if (u > -2 && u < 20 && vyklenekTed(q) < 0 && T.t > T.po && !d.trefa) {
      d.trefa = 1;
      if (sv) {
        audio.sfx('horn', { vol: 0.5, rate: 1.5 });
        G.ui.float(me.head, '„Uhni, kamaráde!“', '#e8dcc0');
      } else {
        audio.sfx('horn', { vol: 0.8, rate: 1.1 });
        G.e.flash = 0.8;
        // smete ho tlak vzduchu do nejbližšího výklenku, vlak projede kolem
        const i = T.T.vyk.map((_, i) => ({ i, d: Math.hypot(stredV(q, i)[0] - me.px, stredV(q, i)[1] - me.pz) })).sort((a, b) => a.d - b.d)[0].i,
          p = volnoD(q, q.F.lvl.ox + T.T.vyk[i].x, q.F.lvl.oz + T.T.vyk[i].z, 2);
        rana(q, 24, 'Smetl tě vzduch', p || undefined);
      }
    }
    if (d.smer > 0 ? d.kde > T.L + 34 : d.kde < -34) {
      d.kde = null;
      d.trefa = 0;
      d.za = R.f(15, 20);
      audio.napeti(0.1);
      for (const v of d.v || []) v.removeFromParent();
      if (d.cel) d.cel.int = 0;
      if (!d.okna && !sv) {
        d.okna = 1;
        G.ui.float(me.head, 'V oknech nikdo neseděl.', '#c9bfa4');
      }
    }
  },
  zn(q) {
    const { d, G } = q,
      T = tt(q);
    if (vyklenekTed(q) >= 0) return [];
    return T.T.vyk
      .map((v, i) => ({ v, i, p: stredV(q, i) }))
      .filter(o => Math.hypot(o.p[0] - G.me.px, o.p[1] - G.me.pz) < (d.zpiva ? 13 : 7))
      .map(o => ({
        ...znackaD(q, 'vy' + o.i, [o.p[0], o.p[1]], 'steps', 'Do výklenku', () => {}, { y: 1.4, c: d.zpiva ? 'p l' : 'l' }),
        f: () => void G.act([[q.F.lvl.ox + o.v.x, q.F.lvl.oz + o.v.z]], false, () => {}, spech(G))
      }));
  },
  konec: () => audio.napeti(0)
};
function stavVlaku(q: Dole) {
  const { d } = q,
    T = tt(q);
  if (!d.v) return;
  (d.v as THREE.Object3D[]).forEach((o, i) => {
    const m = d.kde - d.smer * (3.4 + i * 7),
      [x, z] = naOse(T, m),
      [a, b] = naOse(T, m + 1);
    o.position.set(x, q.F.y, z);
    // vlak má čelo na +x: otočí se po ose, ve směru jízdy
    o.rotation.y = -Math.atan2(b - z, a - x) + (d.smer > 0 ? 0 : Math.PI);
  });
  const [x, z] = naOse(T, d.kde + d.smer * 1.5);
  d.cel.x = x;
  d.cel.z = z;
}
/** Bod na ose i kus před tunelem a za ním. */
function naOse(T: TunelTed, m: number): P2 {
  const n = T.osa.length - 1,
    u = m * 2,
    i = clamp(Math.floor(u), 0, n - 1),
    [a, b] = [T.osa[i], T.osa[i + 1]],
    k = u - i;
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

// ——— hlídka: lampa tam a zase zpátky ———
const idHlidky = (q: Dole) => 'mm:hl' + q.t + '/' + dayN();
const hlidka: Udalost = {
  vejdi(q) {
    const { d } = q,
      T = tt(q);
    d.poz = 0;
    // kdo dnes padl, ten tu dnes znovu nechodí
    if (volnoNahoruTed() || q.G.c.dead[idHlidky(q)]) return;
    const u = postava(q, 'mm:hlid', FOES.metrar.look[0], bunka(q, T.L * 0.62));
    u.spd = 1.7;
    d.u = u;
    d.sm = -1;
    d.lam = lampa(q, [u.px, u.pz], 1.4, 0xffd9a0, 13, 11, 0, 20);
    if (SPD.sim) return;
    d.kuz = zdiTunelu('kuzel');
    q.g.add(d.kuz);
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      u = d.u as Unit | undefined;
    if (!u || u.st === 'mrtvy') return;
    const mu = nejbliz(T, u.px, u.pz);
    if (!u.path.length && !d.stoji && !G.ui.cur) {
      if (d.sm < 0 ? mu < T.L * 0.16 : mu > T.L * 0.86) {
        d.stoji = 1.8;
        d.sm *= -1;
      } else u.path = q.F.lvl.path([u.x, u.z], bunka(q, clamp(mu + d.sm * 7, 2, T.L - 2)), { near: true, max: 5000 }) || [];
    }
    if (d.stoji) d.stoji = Math.max(0, d.stoji - dt);
    const fx = Math.sin(u.ry),
      fz = Math.cos(u.ry);
    d.lam.x = u.px + fx * 1.4;
    d.lam.z = u.pz + fz * 1.4;
    if (d.kuz) {
      d.kuz.position.set(u.px, q.F.y + 0.16, u.pz);
      d.kuz.rotation.y = u.ry - Math.PI / 2;
    }
    if ((d.kr = (d.kr ?? 0) - dt) < 0 && u.path.length) {
      d.kr = 0.62;
      zv(q, 'step_floor', [u.px, u.pz], 0.5, { rate: 0.95 });
    }
    // vidí před sebe; výklenek ho schová, dokud nestojí hned vedle
    const dx = me.px - u.px,
      dz = me.pz - u.pz,
      dd = Math.hypot(dx, dz) || 1,
      vVyk = vyklenekTed(q) >= 0,
      dosah = vVyk ? 1.5 : S.torch && nabiti() > 0 ? 13 : 8.5,
      pred = (dx * fx + dz * fz) / dd,
      vidi = dd < dosah && pred > 0.72 && T.t > T.po;
    d.poz = clamp(d.poz + (vidi ? (dd < 4 ? 170 : 85) : -45) * dt, 0, 100);
    if (d.poz > 4 || d.mer) mericUlice((d.mer = d.poz > 4) ? { ic: 'eye', mer: ['všiml si', d.poz] } : null);
    audio.napeti(clamp(d.poz / 100 + (dd < 9 ? 0.3 : 0), 0, 0.9));
    if (vidi && !d.kdo) {
      d.kdo = 1;
      G.ui.float(u.head, '„Kdo je tam?“', '#ffd86a');
      zv(q, 'pipnuti', [u.px, u.pz], 0.4);
    }
    if (d.poz === 0) d.kdo = 0;
    if (d.poz >= 100 && tady(q)) void chyti(q, u);
  },
  zn(q) {
    const { d, G } = q,
      T = tt(q),
      u = d.u as Unit | undefined;
    if (!u || vyklenekTed(q) >= 0) return [];
    return T.T.vyk
      .map((v, i) => ({ v, i, p: stredV(q, i) }))
      .filter(o => Math.hypot(o.p[0] - G.me.px, o.p[1] - G.me.pz) < 8)
      .map(o => ({
        ...znackaD(q, 'vy' + o.i, [o.p[0], o.p[1]], 'steps', 'Do výklenku', () => {}, { y: 1.4, c: 'l' }),
        f: () => void G.act([[q.F.lvl.ox + o.v.x, q.F.lvl.oz + o.v.z]], false, () => {}, spech(G))
      }));
  },
  konec() {
    audio.napeti(0);
    mericUlice(null);
  }
};
const volnoNahoruTed = () => !!S.moc?.sef.moskva;
async function chyti(q: Dole, u: Unit) {
  const { G, d } = q,
    T = tt(q);
  d.poz = 0;
  T.po = T.t + 9999;
  // stvrzenka platí celý den, i když se hra mezitím zavřela
  if (uzDnes('hlidka' + q.t)) return void G.ui.float(u.head, 'Stvrzenku máš. Projdi', '#ffd86a');
  u.path = [];
  u.face(G.me.x, G.me.z);
  G.me.path = [];
  audio.sfx('siren', { vol: 0.25 });
  let jak = 'zpet';
  await oknoM(
    G,
    'hlidka',
    'eye',
    '„Stát! Provoz zastaven, chodci zakázáni.“ Lampa ti svítí do očí.',
    [
      {
        cs: 'Zaplatit pokutu',
        ic: 'coin',
        p: 100,
        pet: 3,
        vp: '3 pětníky',
        ok: { t: 'Napsal ti stvrzenku na rub jízdenky. „S tímhle projdeš.“', fce: () => (dnesM('hlidka' + q.t), void (jak = 'volno')) }
      },
      {
        cs: 'Ukázat papír',
        ic: 'razitko',
        p: 100,
        ma: ['propustka', 'razitko'],
        ok: { t: 'Četl ho dlouho a vzhůru nohama. „V pořádku.“', fce: () => void (jak = 'volno') }
      },
      { cs: 'Srazit mu lampu', ic: 'swords', p: 100, ok: { t: 'Zhasla. A pak už to šlo ráz naráz.', fce: () => void (jak = 'boj') } },
      { cs: 'Vrátit se', ic: 'exit', p: 100, ok: { t: 'Dovedl tě na začátek a ještě ti posvítil na schod.' } }
    ] as unknown as Vol[],
    { por: 'maskovany', name: 'Metrař', f: false }
  );
  if (doleTed() !== q) return;
  T.po = T.t + 3;
  if (jak === 'zpet') {
    const p = bunka(q, 2);
    G.me.at(p[0], p[1], q.F.y);
    G.look2();
    d.sm = 1;
    return;
  }
  const p: P2 = [u.x, u.z];
  if (jak === 'boj') {
    zrus(q, u);
    d.u = undefined;
    d.lam.int = 0;
    d.kuz?.removeFromParent();
    mericUlice(null);
    G.foe('metrar', idHlidky(q), p, G.units, q.F.y, 'zly', 1).angry = true;
    G.look2();
    return void G.fight(true);
  }
  T.po = T.t + 9999;
}
function zrus(q: Dole, u: Unit) {
  u.dispose();
  const i = q.G.units.indexOf(u);
  if (i >= 0) q.G.units.splice(i, 1);
  q.lidi = q.lidi.filter(x => x !== u);
}
const nejbliz = (T: TunelTed, x: number, z: number): number => {
  let n = 0,
    m = 1e9;
  for (let i = 0; i < T.osa.length; i++) {
    const d = Math.hypot(T.osa[i][0] - x, T.osa[i][1] - z);
    if (d < m) ((m = d), (n = i));
  }
  return n / 2;
};

// ——— dítě: kus cesty za ruku ———
const dite: Udalost = {
  vejdi(q) {
    const { d } = q,
      T = tt(q);
    if (bylM('dite')) return;
    // čeká vždycky dál od táty: ten je na Arbatské
    d.md = T.L * 0.45;
    const r = rng(hash('dite' + S.seed)),
      u = postava(
        q,
        'mm:dite',
        { ...(podoba('l' + r.int(0, 57), 771, 'moskva') as any), tall: 0.62, vous: 'ne', hand: undefined, pack: false },
        bunka(q, d.md, 1)
      );
    u.play('sit');
    u.cin = 'sit';
    d.u = u;
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      u = d.u as Unit | undefined;
    if (!u) return;
    const dd = Math.hypot(u.px - me.px, u.pz - me.pz),
      sviti = S.torch && nabiti() > 0;
    if (!d.ruka) {
      if ((d.pl = (d.pl ?? 1) - dt) < 0) {
        d.pl = R.f(2.4, 4);
        if (dd < 34) audio.hlas('dite' + S.seed, { n: 3, tlum: clamp(dd / 34, 0, 0.8) } as any);
        if (dd < 12 && !d.sl) {
          d.sl = 1;
          G.ui.float(me.head, 'Někdo popotahuje.', '#c9bfa4');
        }
      }
      return;
    }
    // jde jen tam, kde je světlo a teplá ruka
    const jde = sviti || dd < 1.6 || nabiti() <= 0;
    if ((d.c = (d.c ?? 0) - dt) < 0) {
      d.c = 0.35;
      if (jde && dd > 1.8 && dd < 12) {
        u.cin = undefined;
        u.path = q.F.lvl.path([u.x, u.z], bunka(q, T.m - (d.kam > 0 ? 1.2 : -1.2)), { near: true, max: 5000 }) || [];
      } else if (!jde) u.path = [];
    }
    d.sam = dd > 7 || !jde ? (d.sam || 0) + dt : 0;
    if (d.sam > 1.4) {
      d.sam = -5;
      G.ui.float(u.head, dd > 7 ? '„Počkej na mě!“' : '„Rozsviť. Prosím.“', '#e8dcc0');
      audio.hlas('dite' + S.seed, { n: 4 } as any);
    }
    // jeden chlad po zádech, nic víc
    if (!d.lek && T.m > T.L * 0.62 === d.kam > 0 && Math.abs(T.m - d.md) > 7) {
      d.lek = 1;
      if (sviti && smiLek()) {
        bylLek();
        const zp = () => {
          if (doleTed() !== q) return;
          S.torch = true;
          G.look2();
          G.ui.float(u.head, '„Už odešla.“', '#e8dcc0');
        };
        zhasni(q);
        audio.ztis(0.05, 3);
        audio.srdce(0.9, 5);
        setTimeout(() => doleTed() === q && G.ui.float(u.head, '„Ta paní támhle na nás kouká.“', '#e8dcc0'), 900);
        setTimeout(zp, 3000);
      }
    }
  },
  zn(q) {
    const { d, G } = q,
      u = d.u as Unit | undefined;
    if (!u || d.ruka || Math.hypot(u.px - G.me.px, u.pz - G.me.pz) > 14) return [];
    return [znackaD(q, 'dite', [u.px, u.pz], 'heart2', 'Podat ruku', () => void ruka(q), { y: 1.8 })];
  },
  konec: () => audio.ztis(1)
};
async function ruka(q: Dole) {
  const { G, d } = q,
    T = tt(q),
    u = d.u as Unit;
  await oknoM(
    G,
    'dite',
    'heart2',
    'Kluk, tak šest let, a v náručí budík. „Táta hraje na Arbatské. Já znám cestu, jenom ji nevidím.“',
    [
      {
        cs: 'Vzít ho za ruku',
        ic: 'heart2',
        p: 100,
        ok: { t: 'Měl ledové prsty. „Musíš svítit,“ řekl. „Jinak jdou taky.“', fce: () => void (d.ruka = 1) }
      },
      { cs: 'Zatím tu počkej', ic: 'steps', p: 100, hned: 1, ok: { t: '' } }
    ] as unknown as Vol[],
    { por: 'l20', name: 'Míťa', f: false }
  );
  if (!d.ruka) return;
  // Arbatská je konec b
  d.kam = T.od ? -1 : 1;
  u.cin = undefined;
  u.play('idle');
  u.spd = 3.4;
}
/** Došel s ním až k tátovi? Volá se při východu z tunelu. */
export function zapisDite(q: Dole, doB: boolean) {
  const { d, G } = q,
    u = d.u as Unit | undefined;
  if (!d.ruka || !u || bylM('dite')) return;
  if (!doB) return void G.ui.toast('Míťa zůstal v tunelu. Táta je na druhém konci', 'heart2', -1);
  if (Math.hypot(u.px - G.me.px, u.pz - G.me.pz) > 9) return void G.ui.toast('Míťa zůstal v tunelu', 'heart2', -1);
  stalo('dite');
  povestDole(G, 10);
  dejPet(G, 12, true);
  setTimeout(() => {
    cinkni(G, 12);
    G.ui.toast('Míťův táta hraje dneska jen pro tebe', 'heart2', 2);
    audio.sfx('kytara', { vol: 0.6 });
  }, 1500);
}

// ——— most: jediné místo, kde je z metra vidět nebe ———
const most: Udalost = {
  vejdi(q) {
    const { G, F, d } = q;
    d.za = 5;
    if (SPD.sim) return;
    const c = cM() ?? 0;
    d.vyh = new Vyhled({
      c,
      f: 3,
      x: F.lvl.ox + 32,
      z: F.lvl.oz + 13,
      y: F.y,
      E: G.city,
      domy: G.view.shells,
      vx: F.b.x + 5,
      vz: F.b.z + 5,
      maj: S.mos?.maj || {},
      vysila: bylM('ostankino'),
      most: true
    });
    G.e.scene.add(d.vyh.root);
  },
  obraz(q, dt) {
    const { G, d } = q;
    d.vyh?.tik(dt, G.me.px, G.me.pz, G.night(), 0.6 + (d.vitr || 0), [0.05, 0.07, 0.1]);
    // v létě tu nesněží
    if (SPD.sim || temp() > 1) return;
    d.sn = (d.sn || 0) + dt * (10 + 60 * (d.vitr || 0));
    while (d.sn > 1) {
      d.sn--;
      const v = 3 + 13 * (d.vitr || 0);
      q.cast.dej(G.me.px + R.f(-13, 13), q.F.y + R.f(0.2, 3.6), G.me.pz - R.f(2, 9), {
        v: [R.f(-0.4, 0.4), -0.4, v],
        s: [0.1, 0.16],
        a: 0.8,
        d: 1.2,
        c: 0xeaf2fa
      });
    }
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q);
    d.za -= dt;
    S.warm = Math.max(0, S.warm - dt * 0.25);
    // nejdřív to zahučí v obloucích, za vteřinu a půl to přijde
    if (d.za < 1.7 && !d.huci) {
      d.huci = 1;
      audio.sfx('wind', { vol: 0.7 });
      G.ui.float(me.head, 'Drž se!', '#ffd86a');
    }
    if (d.za < 0) {
      d.vitr = 1;
      d.huci = 0;
      d.do = T.t + 2.4;
      d.za = R.f(5.5, 8.5);
      audio.sfx('wind', { vol: 1, rate: 1.2 });
    }
    if (d.vitr && T.t > d.do) d.vitr = 0;
    if (d.vitr) {
      G.e.shake = Math.max(G.e.shake, 0.16);
      if (T.jde > 0.8 && T.t > T.po) {
        S.warm = Math.max(0, S.warm - 12);
        rana(q, 11, 'Srazil tě vítr', bunka(q, Math.max(1, T.m - 5)));
      }
    }
    if (T.kk > 0.45 && !d.kouka) {
      d.kouka = 1;
      const n = Object.keys(S.mos?.maj || {}).length;
      G.ui.float(
        me.head,
        !n ? 'Nad městem nesvítí nic.' : n === 1 ? 'Nad městem svítí jedna věž. Tvoje.' : `Nad městem svítí ${n} ${n < 5 ? 'věže' : 'věží'}. Tvoje.`,
        '#e8dcc0'
      );
    }
  },
  konec: q => q.d.vyh?.dispose(),
  nalada: M => ({
    ...M,
    hemI: M.hemI * 0.8,
    sunI: M.sunI * 0.7,
    sky: 0x54708c,
    sun: 0x9fc0e6,
    haze: 0x0a121c,
    hazeA: 0.4,
    bg: 0x070d15,
    vig: 0.8,
    cold: 0.5
  })
};

// ——— tma: kolejnice ví kudy ———
const tma: Udalost = {
  vejdi(q) {
    const T = tt(q);
    q.d.b = 0;
    q.d.body = Array.from({ length: Math.floor((T.L * 0.8) / 6.5) }, (_, i) => T.L * 0.12 + i * 6.5);
    q.d.jis = lampa(q, bod(T, T.L * 0.12), 0.4, 0x9fd0ff, 0, 5, 0.3, 30);
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      uvnitr = T.kk > 0.09 && T.kk < 0.91;
    if (uvnitr && S.torch) {
      zhasni(q);
      if (!d.rada) G.ui.float(me.head, jeLampa() ? 'Průvan lampu sfoukl.' : 'Baterka jen cvakla.', '#c9bfa4');
      d.rada = 1;
    }
    if (!uvnitr) {
      d.jis.int = 0;
      return audio.napeti(0.2);
    }
    while (d.b < d.body.length - 1 && T.m > d.body[d.b] - 1.6) d.b++;
    const p = bod(T, d.body[d.b]);
    d.jis.x = p[0];
    d.jis.z = p[1];
    // zazvoní, zableskne se, a zase nic; v půlce jednou zůstane ticho
    const ticho = T.kk > 0.5 && !d.byl;
    if (ticho) {
      d.byl = 1;
      d.zz = 4.5;
      audio.ztis(0.03, 4);
      setTimeout(() => doleTed() === q && audio.sfx('breath', { vol: 0.75, pan: -0.5 }), 2300);
    }
    if ((d.zz = (d.zz ?? 0.5) - dt) < 0) {
      d.zz = 2;
      d.zab = 1;
      zv(q, 'zvon', p, 0.7, { rate: 1.35 });
      q.cast.dej(p[0], q.F.y + 0.25, p[1], { v: [0, 0.2, 0], s: [0.9, 0.2], a: 1, d: 0.9, c: 0x9fd0ff, svit: true });
    }
    d.zab = Math.max(0, (d.zab || 0) - dt * 0.8);
    d.jis.int = 9 * d.zab;
    audio.napeti(0.45 + clamp(T.bok / 9, 0, 0.4));
    // kdo sejde z kolejí, toho něčí ruka po chvíli vrátí
    d.mimo = T.bok > 3.4 ? (d.mimo || 0) + dt : Math.max(0, (d.mimo || 0) - dt * 2);
    if (d.mimo > 2.2 && !d.sepot) {
      d.sepot = 1;
      audio.sfx('breath', { vol: 0.5, pan: R.pick([-0.7, 0.7]) });
      G.ui.float(me.head, 'Kolejnice už není slyšet.', '#c9bfa4');
    }
    if (d.mimo > 5.5) {
      d.mimo = 0;
      d.sepot = 0;
      audio.srdce(0.9, 4);
      const k = bunka(q, Math.max(1, (d.body[d.b - 1] ?? 3) - 1));
      G.me.path = [];
      G.me.at(k[0], k[1], q.F.y);
      G.look2();
      G.ui.float(me.head, 'Něčí ruka tě otočila zpátky.', '#ff8a6a');
    }
  },
  konec: () => audio.napeti(0),
  nalada: M => temno(M, 0.2)
};

// ——— tři tunely: jdi, kde se hraje ———
/** Kterou chodbou se v tomhle kole jde: 1 vlevo, 2 rovně, 3 vpravo. */
export const pravaChodba = (t: number, kolo: number) => 1 + (hash(`tri/${t}/${S.seed}/${dayN()}/${kolo}`) % 3);
const hudba: Udalost = {
  vejdi(q) {
    q.d.kolo = 0;
    q.d.hra = [1, 2, 3].map(i => {
      const b = tt(q).T.dr[i].b.at(-1)!;
      return lampa(q, [q.F.lvl.ox + b[0] - 2, q.F.lvl.oz + b[1]], 1.4, 0xffb45e, 0, 12, 0.35, 8);
    });
  },
  tik(q, dt, me) {
    const { G, d, F } = q,
      T = tt(q),
      x = me.px - F.lvl.ox,
      z = me.pz - F.lvl.oz;
    if (T.od || x > 40) {
      // od Tiché vede zpátky jen jedna cesta
      // za mezerou už je ta poslední chodba a jde se dál po svých
      if (x > 40 && x < 45.6 && T.od && !G.lock) prehod(q, [15, 13], 'Zpátky vede jen jedna.');
      return;
    }
    const pr = pravaChodba(q.t, d.kolo),
      konec = (i: number): P2 => {
        const b = T.T.dr[i].b.at(-1)!;
        return [F.lvl.ox + b[0], F.lvl.oz + b[1]];
      };
    d.hra.forEach((l: Lamp, i: number) => (l.int = i + 1 === pr ? 5 + d.kolo * 3 : 0));
    if ((d.zz = (d.zz ?? 0.4) - dt) < 0) {
      d.zz = R.f(1.5, 2.1);
      zv(q, d.nas ? 'kytara' : 'harmonika', konec(pr), 0.75 + d.kolo * 0.1);
      d.nas = !d.nas;
      // falešné chodby hrají taky, jen o kus vedle
      const jina = R.pick([1, 2, 3].filter(i => i !== pr));
      if (R.ch(0.55)) setTimeout(() => doleTed() === q && zv(q, 'harmonika', konec(jina), 0.3, { rate: 0.74 }), 700);
    }
    if (x < 32.5) return;
    const i = z < 9 ? 1 : z < 17 ? 2 : 3;
    if (G.lock) return;
    if (i === pr) {
      d.kolo++;
      if (d.kolo >= 3) prehod(q, [44, 13], 'Tady.');
      else prehod(q, [6, 13], d.kolo === 1 ? 'Je to blíž.' : 'Už je slyšet i noha, jak si klepe.');
    } else prehod(q, [6, 13], S.zena ? 'Tudy jsi už šla.' : 'Tudy jsi už šel.');
  }
};
function prehod(q: Dole, [x, z]: P2, t: string) {
  const { G, F } = q;
  G.lock = true;
  G.me.path = [];
  void G.fade(() => {
    G.lock = false;
    if (doleTed() !== q) return;
    const p = volnoD(q, F.lvl.ox + x, F.lvl.oz + z, 3)!;
    G.me.at(p[0], p[1], F.y);
    G.e.snap(p[0] + 0.5, F.y + 0.6, p[1] + 0.5);
    G.look2();
    G.pass(4);
    G.ui.float(G.me.head, t, '#e8dcc0');
  }, 300);
}

// ——— šatna: není slyšet vůbec nic ———
const ticho: Udalost = {
  vejdi(q) {
    const { d, g } = q,
      T = tt(q);
    d.kab = [];
    if (SPD.sim) return;
    const r = rng(hash('satna' + S.seed));
    for (let m = 5; m < T.L - 5; m += 0.95) {
      const i = Math.round(m * 2),
        [x, z] = T.osa[i],
        [a, b] = kolmo(T, m),
        w = T.T.dr[0].w[T.od ? T.osa.length - 1 - i : i] + 0.16,
        o = zdiTunelu('kabat' + r.int(0, 4));
      if (r.ch(0.12)) continue;
      o.position.set(x + a * w, q.F.y, z + b * w);
      o.rotation.y = Math.atan2(-a, -b) + r.f(-0.12, 0.12);
      g.add(o);
      d.kab.push({ o, m, ry: o.rotation.y });
    }
  },
  tik(q, dt, me) {
    const { G, d } = q,
      T = tt(q),
      k = clamp(Math.min(T.kk, 1 - T.kk) / 0.16, 0, 1);
    // zvuk ubývá, až nezbude ani vlastní krok
    audio.ztis(1 - k * 0.98);
    const p = d.kab.find((o: any) => o.m > T.L * 0.72);
    if (!p || d.lek) {
      if (p && d.lek && d.lek < 3) {
        d.lek += dt;
        const dx = me.px - p.o.position.x,
          dz = me.pz - p.o.position.z;
        let u = Math.atan2(dx, dz) - p.o.rotation.y;
        while (u > Math.PI) u -= 2 * Math.PI;
        while (u < -Math.PI) u += 2 * Math.PI;
        p.o.rotation.y += u * Math.min(1, dt * 3);
      }
      return;
    }
    if (Math.abs(p.m - T.m) < 3.2) {
      d.lek = 0.01;
      if (smiLek()) {
        bylLek();
        G.e.shake = 0.35;
        audio.ztis(1, 0);
        audio.sfx('breath', { vol: 0.9 });
        audio.srdce(1, 6);
      }
      G.ui.float([p.o.position.x, q.F.y + 1.9, p.o.position.z], '„Šatna je zavřená.“', '#e8dcc0');
    }
  },
  // kabáty visí dál, jen už jsou to zase jenom kabáty
  potom: q => ticho.vejdi!(q),
  konec: () => audio.ztis(1)
};

const UD: Record<Tunel, Udalost> = { kroky, voda, krysy, zaval, vlak, hlidka, dite, most, tma, hudba, ticho };

// ═════════ napojení ═════════
/** Hráč vešel do tunelu. */
export function vstupTunelu(q: Dole) {
  const { t, F, G, g } = q,
    T = tvarTunelu(t),
    k = TUNELY[t].k,
    klid = proslyT(t),
    od = odkudTunelem(),
    osa = T.dr
      .flatMap((d, i) => (T.dr.length > 1 && i && i < T.dr.length - 1 && i !== 2 ? [] : d.b))
      .map(([x, z]) => [x + F.lvl.ox, z + F.lvl.oz] as P2),
    Q: TunelTed = { T, k, klid, od, osa: od ? osa.reverse() : osa, m: 0, L: (osa.length - 1) / 2, kk: 0, bok: 0, jde: 0, t: 0, po: 0 };
  q.d.tt = Q;
  q.d.lampy = [];
  poloha(q, 0);
  if (!SPD.sim) {
    const M = teloTunelu(t, { on: klid, snih: temp() < 2 });
    M.position.set(F.lvl.ox, F.y, F.lvl.oz);
    g.add(M);
  }
  if (klid) for (const [x, y, z] of lampyTunelu(t)) lampa(q, [F.lvl.ox + x, F.lvl.oz + z], y, 0xffb45e, 8, 9, 0.12);
  const U = UD[k];
  if (!klid || dejeSe(k)) bezpecne(q, U => U.vejdi?.(q));
  else if (!SPD.sim) bezpecne(q, U => U.potom?.(q));
  const N = U.nalada;
  if (N && !(klid && k === 'tma')) q.d.nalada = N;
  if (SPD.sim) return;
  if (klid) G.ui.ctvrt(TUNEL[k].cs, STANICE_M[od ? TUNELY[t].a : TUNELY[t].b].cs);
  else G.ui.banner(TUNEL[k].cs, TUNEL[k].t);
}
/** V projitém tunelu je klid. Most a síň mají svoje pořád, Míťa počká, dokud ho někdo nedovede k tátovi, a zasypaný, dokud ho někdo nevyhrabe a nepromluví si s ním. */
const dejeSe = (k: string) => k === 'most' || k === 'hudba' || (k === 'dite' && !bylM('dite')) || (k === 'zaval' && !bylM('zaval'));
const zije = (q: Dole) => !q.d.ticho && (!tt(q).klid || dejeSe(tt(q).k));
/** Kdyby se v příhodě něco pokazilo, tunel jen ztichne: projít se dá vždycky. */
function bezpecne(q: Dole, f: (U: Udalost) => void) {
  try {
    f(UD[tt(q).k]);
  } catch (e) {
    console.error('tunel', q.t, e);
    q.d.ticho = 1;
    mericUlice(null);
  }
}
export function konecTunelu(q: Dole) {
  UD[tt(q).k].konec?.(q);
  mericUlice(null);
}
function poloha(q: Dole, dt: number) {
  const T = tt(q),
    me = q.G.me,
    m = nejbliz(T, me.px, me.pz),
    [x, z] = bod(T, m);
  T.m = m;
  T.kk = m / T.L;
  T.bok = Math.hypot(me.px - x, me.pz - z);
  if (dt > 0) {
    const v = Math.hypot(me.px - (q.d.px ?? me.px), me.pz - (q.d.pz ?? me.pz)) / dt;
    T.jde = lerp(T.jde, Math.min(v, 9), Math.min(1, dt * 9));
  }
  q.d.px = me.px;
  q.d.pz = me.pz;
}
export function tikTunelu(q: Dole, dt: number, bezi: boolean) {
  const { G, d } = q,
    T = tt(q);
  for (const r of q.F.rooms) G.visRooms.add(r.id);
  for (const l of d.lampy as Lamp[]) if (!G.e.lamps.includes(l)) G.e.lamps.push(l);
  if (zije(q)) bezpecne(q, U => U.obraz?.(q, dt));
  if (!bezi || dt <= 0) return;
  T.t += dt;
  poloha(q, dt);
  if (zije(q)) bezpecne(q, U => U.tik?.(q, dt, G.me));
  if (doleTed() !== q) return;
  if ((d.kap = (d.kap ?? 1) - dt) < 0) {
    d.kap = R.f(2.5, 7);
    if (T.k !== 'most' && T.k !== 'ticho') audio.sfx('kapky', { vol: R.f(0.15, 0.4), pan: R.f(-0.8, 0.8), rate: R.f(0.8, 1.2) });
  }
  // na zdech jsou vzkazy; v klidném tunelu je na ně čas
  if (T.klid && !d.vzkaz && T.kk > 0.4) {
    d.vzkaz = 1;
    G.ui.float(G.me.head, VZKAZY[(q.t + S.seed) % VZKAZY.length], '#c9bfa4');
  }
}
export function znackyTunelu(q: Dole): Mk[] {
  const { G, F, t } = q,
    T = TUNELY[t],
    Q = tt(q),
    B = F.body || {},
    o: Mk[] = [];
  if (zije(q)) bezpecne(q, U => o.push(...(U.zn?.(q) || [])));
  for (const [k, s, b] of [
    ['x0', T.a, B.x0],
    ['x1', T.b, B.x1]
  ] as [string, number, [number, number, number]][]) {
    if (!b || Math.hypot(b[0] - G.me.px, b[1] - G.me.pz) > 15) continue;
    const dal = (k === 'x1') !== (Q.od === 1);
    o.push(
      znackaD(
        q,
        k,
        naZemi(b),
        dal ? 'steps' : 'exit',
        S.mos?.st[s] ? STANICE_M[s].cs : dal ? 'Světlo na konci' : 'Zpátky',
        () => {
          if (Q.k === 'dite') zapisDite(q, k === 'x1');
          zTunelu(G, t, k === 'x1');
        },
        { y: 1.5, c: dal ? 'p l' : 'l' }
      )
    );
  }
  return o;
}
