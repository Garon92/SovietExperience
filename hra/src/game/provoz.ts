// Živo v domech, které lidé hráči postavili: kdo v nich pracuje, kdo přijde a co se tam dá udělat. Večer se v kině promítá.
// Nejsou to postavy ze hry: nebojují, nedají se okrást a nic neutratí. Obchodníci u pultu jsou skuteční.
import { strana } from '../core/strana';
import * as THREE from 'three';
import type { Hra } from './base';
import type { Game } from './game';
import type { Floor, Room } from '../world/interior';
import type { Bld, BK } from '../world/panelak';
import type { P2 } from '../world/level';
import type { Entry } from '../world/estate';
import { S, clamp, dayN, hour, maxHp, storm, type City } from '../core/state';
import { hash, R, rng } from '../core/rng';
import { PRACUJE, PROVOZ, SLUZBY, VENKU_U, ZACHRANENI, type Role, type Sluzba } from '../data/provoz';
import { audio } from '../audio/audio';
import { Kinofilm } from '../world/kinofilm';
import { PLATNO } from '../world/props-verejne';
import { vstan, zacni } from './cinnost';
import { fk, hk } from './klice';
import { veta } from './lide';
import { opraveny, patraHaly, zije } from './obyvatele';
import { VYNOS } from './vynosy';
import { zivoty } from './parta';
import { clovekTady } from './people';
import { hned, nalezene, obrazTehdy } from './pohlednice';
import { obytne, verejnaStavba } from './pristav';
import { soused } from './sousede';
import { dejUc, zrusUc } from './ucinky';
import { SPD, Unit } from './units';

/** Kde se na čem sedí: místa podél věci, jak daleko od středu a kam se kouká. */
const SEDI: Record<string, { x: number[]; z: number; ry?: number; y?: number }> = {
  sedadla: { x: [0, -1.12, 1.12, -0.56, 0.56], z: 0.06 },
  lavice_skolni: { x: [-0.22, 0.22], z: 0.24, ry: Math.PI },
  lavice_cekarna: { x: [-0.95, 0.95, 0], z: 0.05 },
  zidle: { x: [0], z: 0.05 },
  kreslo: { x: [0], z: 0.05 }
};
interface Misto {
  /** dlaždice, na kterou dojde */ p: P2;
  /** na čem tam sedí */ na?: string;
  /** kde pak přesně je */ x: number;
  z: number;
  ry: number;
  sedi: boolean;
  room: number;
}
interface Clovek {
  id: string;
  u: Unit;
  r: Role;
  m: Misto;
  /** přichází, je tu, odchází */ st: 'jde' | 'tu' | 'pryc';
  /** za kolik vteřin vykročí */ za: number;
  zena: boolean;
  rekl: number;
  /** kolik vteřin ještě mluví */ ml?: number;
}
let L: Clovek[] = [],
  patro: Floor | null = null,
  klic = '',
  kontrola = 0;
const vHod = ([a, b]: [number, number], h = hour()) => (a < b ? h >= a && h < b : h >= a || h < b);
/** Je v tomhle domě živo? Postavili ho hráčovi lidé, nebo ho hráč získal a dal do pořádku. */
export function zivyDum(c: City, b: Bld, sec = 0): boolean {
  if (!PROVOZ[b.kind as BK] || obytne({ k: b.kind })) return false;
  const h = c.houses[hk(b.id, sec)];
  return !!verejnaStavba(c, b.id) || (!!h?.mine && opraveny(h) && (c.lidi || 0) > 0);
}
/** Kdo na tomhle patře pracuje nebo sem chodí. */
export function roleV(G: { c: City }, b: Bld, sec: number, f: number): Role[] {
  const c = G.c,
    z = zivyDum(c, b, sec) ? PROVOZ[b.kind as BK]! : [],
    k = hk(b.id, sec),
    h = c.houses[k];
  // převzatá budova: dole pracují ti, které odtud hráč dostal, jinak jeho lidé; doma a v hale se žije a vyrábí po svém
  if (f || !h?.mine || obytne({ k: b.kind }) || verejnaStavba(c, b.id) || (c.base?.b === b.id && c.base.sec === sec)) return z;
  if (c.haly && patraHaly(G as Hra, k).includes(0)) return z;
  return h.lide ? [...z, ZACHRANENI] : z.length || !VYNOS[b.kind as BK] ? z : PRACUJE;
}
/** Místnosti, kde se dá pracovat, od největší. */
const NEPRACUJE = /^(schody|skala|koupelna|umyvarna|wc|chodba)$/;
const kolik = (r: Role, c: City) => {
  const k = clamp(zije(c) / 90);
  return r.prac ? Math.max(1, Math.round(r.n[0] + (r.n[1] - r.n[0]) * k)) : zije(c) ? Math.round(r.n[0] + (r.n[1] - r.n[0]) * k) : 0;
};
const bod = (p: { x: number; z: number; ry: number }, x: number, z: number): P2 => [
  p.x + Math.cos(p.ry) * x + Math.sin(p.ry) * z,
  p.z - Math.sin(p.ry) * x + Math.cos(p.ry) * z
];
/** Nejbližší volná dlaždice místnosti k tomuhle bodu. */
function volna(F: Floor, R0: Room, x: number, z: number, max = 2.2, plno?: Set<string>): P2 | null {
  let o: P2 | null = null,
    nej = max;
  for (const [a, b] of R0.cells) {
    const d = Math.hypot(a + 0.5 - x, b + 0.5 - z);
    if (d < nej && F.lvl.free(a, b) && !plno?.has(a + ',' + b)) ((nej = d), (o = [a, b]));
  }
  return o;
}
/** Najde místo pro každého, kdo tu v tuhle hodinu má být. Pro stejný den a hodinu vyjde vždycky stejně. */
export function rozpis(G: { c: City }, F: Floor, h = hour()): { id: string; r: Role; m: Misto }[] {
  const c = G.c,
    o: { id: string; r: Role; m: Misto }[] = [],
    plno = new Set<string>(),
    ex = [...(F.exit || []), ...(F.up ? [F.up.at] : []), ...(F.down ? [F.down.at] : [])];
  for (const p of ex) plno.add(p.join());
  // obchodník za pultem je skutečný a stojí tu dřív než ostatní
  const pult = vHod(OTEVRENO, h) ? mistoObchodu(G, F) : null;
  if (pult) plno.add(pult.kde.join());
  for (const r of roleV(G, F.b, F.sec, F.f)) {
    if (!vHod(r.h, h)) continue;
    const q = rng(hash([c.seed, F.lvl.id, r.id, dayN()].join('/'))),
      M = r.kde.length
        ? r.kde.flatMap(t => F.rooms.filter(R0 => (R0.type as string) === t))
        : F.rooms
            .filter(R0 => !NEPRACUJE.test(R0.type))
            .sort((a, b) => b.cells.length - a.cells.length)
            .slice(0, 2),
      n = kolik(r, c),
      mist: Misto[] = [];
    for (const R0 of M) {
      const V = F.puts.filter(p => p.room === R0.id && !p.broken);
      if (r.sedi)
        for (const p of V.filter(p => r.sedi!.includes(p.k as string))) {
          const s = SEDI[p.k as string];
          for (const dx of s.x) {
            const [x, z] = bod(p, dx, s.z),
              [a, b] = bod(p, dx, 1),
              k = volna(F, R0, a, b, 2.4);
            if (k) mist.push({ p: k, na: p.k, x, z, ry: p.ry + (s.ry || 0), sedi: true, room: R0.id });
          }
        }
      else if (r.u)
        for (const p of r.u.flatMap(u => V.filter(p => p.k === u))) {
          const bx = r.bok?.[0] ?? q.f(-0.8, 0.8),
            k = (r.za && volna(F, R0, ...bod(p, bx, -1), 0.8, plno)) || volna(F, R0, ...bod(p, bx, r.bok?.[1] ?? 1), 2.2, plno);
          if (!k || plno.has(k.join()) || mist.some(m => m.p[0] === k[0] && m.p[1] === k[1])) continue;
          const ry = Math.atan2(p.x - k[0] - 0.5, p.z - k[1] - 0.5);
          mist.push({ p: k, x: k[0] + 0.5, z: k[1] + 0.5, ry: r.na ? ry : r.za || r.bok?.[1] === 1 ? p.ry : ry + Math.PI, sedi: false, room: R0.id });
        }
      else {
        const C = R0.cells.filter(p => F.lvl.free(...p) && !plno.has(p.join()));
        for (let i = r.kde.length ? 1 : n; i > 0 && C.length; i--) {
          const k = q.pick(C);
          C.splice(C.indexOf(k), 1);
          mist.push({ p: k, x: k[0] + 0.5, z: k[1] + 0.5, ry: q.f(0, 6.28), sedi: false, room: R0.id });
        }
      }
    }
    // kdo tu pracuje, bere nejlepší místo; ostatní si sednou, kam se komu chce, ale ne na klín
    let P = r.prac ? mist : q.shuf(mist);
    // za školy sedí děti tam, kde někdo učí, a jedna lavice zbude pro hosta; zbytek má družinu
    if (r.dite && r.kde.includes('trida')) {
      const uci = new Set(o.filter(x => x.r.sl === 'hodina').map(x => x.m.room)),
        trida = (m: Misto) => (F.rooms.find(R0 => R0.id === m.room)?.type as string) === 'trida',
        T = P.filter(m => trida(m) && uci.has(m.room)),
        host = new Set([...uci].map(id => T.filter(m => m.room === id && m.na === NA_CEM.hodina).pop()));
      P = [...T.filter(m => !host.has(m)), ...P.filter(m => !trida(m))];
    }
    let i = 0;
    for (const m of P) {
      if (i >= n) break;
      const k = m.sedi ? m.x.toFixed(1) + ';' + m.z.toFixed(1) : m.p.join();
      if (plno.has(k)) continue;
      plno.add(k);
      o.push({ id: `${r.id}${dayN()}:${i++}`, r, m });
    }
  }
  return o;
}
function podobaRole(c: City, id: string, r: Role) {
  let k = r.prac ? r.id + c.seed + id.split(':')[1] : id,
    l = soused(c, k, !!r.dite);
  // jméno práce říká, kdo ji dělá: najde se soused, který to sedí
  for (let i = 0; r.zena != null && !!l.female !== r.zena && i < 40; i++) l = soused(c, (k = r.id + c.seed + '~' + i), false);
  return { ...l, hand: undefined, nese: undefined, pack: false, ...r.look, ...(r.look?.col ? { col: { ...l.col, ...r.look.col } } : {}) } as typeof l;
}
function usad(p: Clovek) {
  p.st = 'tu';
  p.u.at(...p.m.p);
  if (p.m.sedi) zacni(p.u, 'sit', p.m.ry, p.m.x, p.m.z, SEDI_Y[p.r.dite ? 1 : 0]);
  else zacni(p.u, p.r.a || 'idle', p.m.ry);
}
/** Dítě je menší: aby sedělo na sedáku, a ne pod ním, zvedne se o kousek. */
const SEDI_Y = [0, 0.12];
const pryc = (p: Clovek) => {
  p.u.a.root.removeFromParent();
  p.u.dispose();
  L = L.filter(q => q !== p);
};
export function zrusProvoz() {
  for (const p of [...L]) pryc(p);
  zhasni();
  patro = null;
  klic = '';
}
function prijd(G: Hra, F: Floor, q: { id: string; r: Role; m: Misto }, hned: boolean, i: number) {
  const l = podobaRole(G.c, q.id, q.r),
    u = new Unit('pv' + q.id, l, q.m.p[0], q.m.p[1], F.y, 'npc'),
    p: Clovek = { ...q, u, st: 'jde', za: 0.4 + i * 1.3, zena: !!l.female, rekl: 0 };
  u.spd = q.r.dite ? 1.9 : 1.35;
  G.e.scene.add(u.a.root);
  L.push(p);
  const od = F.exit?.[1] || F.up?.at || F.down?.at;
  if (hned || !od) usad(p);
  else {
    u.at(...od, F.y);
    u.vis = false;
  }
}
const OTEVRENO: [number, number] = [6, 19];
/** Kde stojí skutečný obchodník: za pultem, a když se tam nevejde, před ním. */
function mistoObchodu(G: { c: City }, F: Floor): { k: string; kde: P2; ry: number } | null {
  const b = F.b;
  if (F.f !== 0 || !['gastronom', 'trznice'].includes(b.kind) || !zivyDum(G.c, b, F.sec)) return null;
  const k = fk(b.id, F.sec, 0, 1) + ':pult',
    R0 = F.rooms.find(q => (q.type as string) === (b.kind === 'trznice' ? 'trznice' : 'obchod')),
    P = F.puts.filter(p => p.room === R0?.id && p.k === ('pult_obchod' as string)),
    // stojí za tím pultem, za který se vejde
    p = P.find(p => volna(F, R0!, ...bod(p, -0.6, -1), 0.9)) || P[P.length - 1];
  if (!R0 || !p || G.c.dead[k]) return null;
  const kde = volna(F, R0, ...bod(p, -0.6, -1), 0.9) || volna(F, R0, ...bod(p, 0, 1), 3);
  return kde && { k, kde, ry: p.ry };
}
const zaPult = (u: Unit, ry: number) => {
  u.ry = u.tr = u.cinR = ry;
  u.cin = 'idle';
};
/** Obchodník za pultem je skutečný: dá se s ním obchodovat jako s každým jiným. `prijde` = hráč už je uvnitř, tak přijde dveřmi. */
export function obchodVDome(G: Game, F: Floor, prijde = false): void {
  const m = vHod(OTEVRENO) ? mistoObchodu(G, F) : null;
  if (!m || G.units.some(u => u.id === m.k)) return;
  const od = prijde && (F.exit?.[1] || F.up?.at || F.down?.at),
    cesta = od && F.lvl.path(od, m.kde, { near: true, shut: true, max: 6000 }),
    u = G.npc(clovekTady(m.k, hash(m.k + G.c.seed), true), cesta ? od : m.kde, G.units, F.y);
  if (cesta?.length) {
    u.spd = 1.35;
    u.goto(cesta);
    jdou.set(u, { kde: m.kde, ry: m.ry });
  } else zaPult(u, m.ry);
}
/** Kdo z obchodníků je na cestě: k pultu, nebo po zavření domů. */
const jdou = new Map<Unit, { kde: P2; ry: number; pryc?: 1 }>();
/** Otevírací dobu drží obchodník, i když hráč stojí uvnitř: ráno přijde, večer odejde. */
function hlidejObchod(G: Game, F: Floor, dt: number) {
  for (const [u, j] of jdou) {
    if (!G.units.includes(u)) jdou.delete(u);
    else if (!u.path.length) {
      jdou.delete(u);
      if (j.pryc) {
        if (u.vis) dvere();
        u.a.root.removeFromParent();
        u.dispose();
        G.units = G.units.filter(q => q !== u);
      } else {
        u.at(...j.kde, F.y);
        zaPult(u, j.ry);
      }
    }
  }
  if ((obchodT -= dt) > 0) return;
  obchodT = 1.5;
  if (vHod(OTEVRENO)) return obchodVDome(G, F, true);
  const k = fk(F.b.id, F.sec, 0, 1) + ':pult',
    u = G.mode === 'volno' && !G.ui.cur && !G.lock && G.units.find(u => u.id === k && u.st !== 'mrtvy'),
    od = F.exit?.[1] || F.up?.at || F.down?.at;
  if (!u || !od || jdou.has(u)) return;
  const p = F.lvl.path([u.x, u.z], od, { near: true, shut: true, max: 6000 });
  u.cin = undefined;
  if (p?.length) u.goto(p);
  jdou.set(u, { kde: od, ry: 0, pryc: 1 });
}
let obchodT = 0;
// ——— plátno ———
let film: {
    f: Kinofilm;
    m: THREE.Mesh;
    t: THREE.CanvasTexture;
    od: number;
    fotky: HTMLImageElement[];
    room: number;
    x: number;
    z: number;
    ry: number;
  } | null = null,
  hudba = 0;
const PROMITA: [number, number] = [18, 22.5];
/** Promítá se teď v tomhle domě? */
export const promitaSe = (c: City, b: Bld) => b.kind === 'kino' && vHod(PROMITA) && zivyDum(c, b);
function zhasni() {
  if (!film) return;
  film.m.removeFromParent();
  film.m.geometry.dispose();
  (film.m.material as THREE.Material).dispose();
  film.t.dispose();
  film = null;
}
/** Snímky z pohlednic, které hráč našel: nejvýš osm a kreslí se, až když je potřeba. */
async function nacti(G: Hra, f: NonNullable<typeof film>) {
  const r = rng(hash(S.seed + '/program/' + dayN()));
  for (const p of r.shuf(nalezene()).slice(0, 8)) {
    const u = hned(p.id) || (await obrazTehdy(G, p.id).catch(() => ''));
    if (film !== f) return;
    if (!u) continue;
    const i = new Image();
    i.src = u;
    f.fotky.push(i);
  }
}
function rozsvitPlatno(G: Hra, F: Floor) {
  const p = F.puts.find(p => (p.k as string) === 'platno');
  if (!p || SPD.sim) return;
  const f = new Kinofilm(dayN(), S.seed),
    t = new THREE.CanvasTexture(f.c),
    m = new THREE.Mesh(new THREE.PlaneGeometry(PLATNO.w, PLATNO.h), new THREE.MeshBasicMaterial({ map: t, fog: false })),
    [x, z] = bod(p, 0, -0.31);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  m.position.set(x, F.y + PLATNO.y + PLATNO.h / 2, z);
  m.rotation.y = p.ry;
  F.root.add(m);
  const [lx, lz] = bod(p, 0, 1.4),
    l = { x: lx, z: lz, y: F.y + 1.7, color: 0xffe9c4, int: 3.4, dist: 11, flicker: 0.4, room: p.room };
  F.lamps.push(l);
  if (!G.e.lamps.includes(l)) G.e.lamps.unshift(l);
  film = { f, m, t, od: ((hour() - PROMITA[0]) * 60) % 90, fotky: [], room: p.room, x: p.x, z: p.z, ry: p.ry };
  void nacti(G, film);
}
/** Každý snímek uvnitř domu. */
export function tikProvoz(G: Hra, dt: number) {
  const F = G.floor;
  if (!F || G.mode === 'boj' || !roleV(G, F.b, F.sec, F.f).length) {
    if (patro || L.length) zrusProvoz();
    zvukKina(G, dt);
    return;
  }
  dt = Math.min(dt, 0.1);
  hlidejObchod(G as any, F, dt);
  const nove = F !== patro;
  if (nove) {
    // po přestavbě stejného patra lidé zůstanou, kde jsou
    const stejne = patro?.lvl.id === F.lvl.id;
    zhasni();
    if (!stejne) zrusProvoz();
    patro = F;
    kontrola = 0;
  }
  if ((kontrola -= dt) <= 0) {
    kontrola = 1.5;
    const k = [F.lvl.id, dayN(), ...roleV(G, F.b, F.sec, F.f).map(r => r.id + +vHod(r.h)), kolikKlic(G.c)].join();
    if (k !== klic) {
      const prvni = !klic,
        N = rozpis(G, F);
      klic = k;
      for (const p of [...L]) if (!N.some(n => n.id === p.id)) odejdi(F, p);
      let i = 0;
      // kdo přijde, když tu hráč nestojí nebo zrovna vešel, ten už sedí
      for (const n of N) if (!L.some(p => p.id === n.id)) prijd(G, F, n, prvni || !G.visRooms.has(n.m.room), i++);
    }
    const ma = F.b.kind === 'kino' && vHod(PROMITA);
    if (ma && !film) rozsvitPlatno(G, F);
    else if (!ma && film) zhasni();
  }
  for (const p of [...L]) {
    const u = p.u;
    if (p.st !== 'tu' && p.za > 0) {
      if ((p.za -= dt) > 0) {
        u.tick(dt);
        continue;
      }
      const cil = p.st === 'jde' ? p.m.p : F.exit?.[1] || F.up?.at || F.down?.at,
        c = cil ? F.lvl.path([u.x, u.z], cil, { near: true, shut: true, max: 6000 }) : null;
      if (c?.length) u.goto(c);
      else if (p.st === 'jde') usad(p);
      else {
        pryc(p);
        continue;
      }
    }
    u.vis = G.visRooms.has(F.room(u.x, u.z)?.id ?? -1);
    if (p.st !== 'tu' && !u.path.length) {
      if (p.st === 'jde') usad(p);
      else {
        if (u.vis) dvere();
        pryc(p);
        continue;
      }
    }
    // domluvil a vrátí se k práci
    if (p.ml && (p.ml -= dt) <= 0) {
      p.ml = undefined;
      u.tr = p.m.ry;
      u.klidne();
    }
    u.tick(dt);
  }
  if (film) {
    film.od += dt;
    if (G.visRooms.has(film.room) && film.f.kresli(film.od, film.fotky)) film.t.needsUpdate = true;
  }
  zvukKina(G, dt);
}
const kolikKlic = (c: City) => Math.floor(Math.log2(1 + zije(c)));
let dvereT = 0;
const dvere = () => {
  if (performance.now() - dvereT < 1500) return;
  dvereT = performance.now();
  audio.sfx('door', { vol: 0.22 });
};
function odejdi(F: Floor, p: Clovek) {
  if (p.st === 'pryc') return;
  const od = p.m.p;
  if (p.st === 'tu') {
    vstan(p.u);
    p.u.at(...od, F.y);
  }
  p.st = 'pryc';
  p.za = R.f(0.3, 6);
}
/** K filmu vždycky někdo hraje. Uvnitř je to slyšet dobře, před kinem jen tlumeně. */
function zvukKina(G: Hra, dt: number) {
  if (SPD.sim || (hudba -= dt) > 0) return;
  hudba = 3;
  if (G.mode !== 'volno' || !vHod(PROMITA)) return;
  let vol = 0,
    pan = 0;
  if (G.floor) {
    if (!film) return;
    const d = Math.hypot(film.x - G.me.px, film.z - G.me.pz);
    vol = G.visRooms.has(film.room) ? clamp(0.42 - d * 0.012, 0.14, 0.4) : 0.13;
    pan = clamp(strana(film.x - G.me.px, film.z - G.me.pz) / 14, -0.6, 0.6);
  } else {
    const e = G.city.entries.find(e => promitaSe(G.c, G.city.blds[e.b]));
    if (!e) return;
    const d = Math.hypot(e.out[0] - G.me.px, e.out[1] - G.me.pz);
    if (d > 46) return;
    vol = 0.24 * (1 - d / 46) ** 1.2;
    pan = clamp(strana(e.out[0] - G.me.px, e.out[1] - G.me.pz) / 22, -0.8, 0.8);
  }
  if (vol < 0.012) return;
  hudba = R.f(8.5, 11);
  audio.sfx(R.ch(0.62) ? 'kytara' : 'harmonika', { vol, pan, rate: R.pick([0.84, 0.89, 1]) });
}
// ——— řeč a služby ———
export interface LideTu {
  id: string;
  x: number;
  y: number;
  z: number;
  cs: string;
  sl?: Sluzba;
  /** jiný název služby, když v lavicích není místo */ l?: string;
  /** už tu dnes byl */ hotovo: boolean;
  mluvil: boolean;
}
const uzDnes = (c: City, sl: Sluzba) => c.dnesSl?.[sl] === dayN();
/** Kde zrovna někdo sedí: hráčovi lidé i ti, kdo tu dělají svoje. */
export const kdeSedi = (G: Hra): P2[] => [
  ...L.filter(p => p.m.sedi).map(p => [p.m.x, p.m.z] as P2),
  ...G.units.filter(u => u !== G.me && u.cin === 'sit').map(u => [u.px, u.pz] as P2)
];
/** Volná místa k sezení v místnosti, nejbližší první: x, z, kam kouká a dlaždice, ze které se tam sedá. */
function volnaMista(G: Hra, F: Floor, room: number, k: string): { x: number; z: number; ry: number; p: P2 }[] {
  const R0 = F.rooms.find(q => q.id === room),
    s = SEDI[k],
    sedi = kdeSedi(G);
  if (!R0 || !s) return [];
  return F.puts
    .filter(p => p.room === room && (p.k as string) === k && !p.broken)
    .flatMap(p =>
      s.x.flatMap(dx => {
        const [x, z] = bod(p, dx, s.z),
          t = volna(F, R0, ...bod(p, dx, s.ry ? -1 : 1), 2.4) || volna(F, R0, x, z, 2.4);
        return !t || sedi.some(o => Math.hypot(o[0] - x, o[1] - z) < 0.4) ? [] : [{ x, z, ry: p.ry + (s.ry || 0), p: t }];
      })
    )
    .sort((a, b) => Math.hypot(a.x - G.me.px, a.z - G.me.pz) - Math.hypot(b.x - G.me.px, b.z - G.me.pz));
}
const NA_CEM: Partial<Record<Sluzba, string>> = { film: 'sedadla', hodina: 'lavice_skolni' };
/** Kam se kvůli té službě jde: do volné lavice, ke kotli, k lékařce. */
function mistoSluzby(G: Hra, F: Floor, sl: Sluzba, p?: Clovek): { p: P2; ry: number; x?: number; z?: number } | null {
  const room = sl === 'film' ? film?.room : p?.m.room;
  if (room == null) return null;
  if (NA_CEM[sl]) return volnaMista(G, F, room, NA_CEM[sl]!)[0] || null;
  const R0 = F.rooms.find(q => q.id === room)!,
    plno = new Set([...L, ...G.units.map(u => ({ u }))].map(q => q.u.x + ',' + q.u.z)),
    kde = (x: number, z: number, max: number) => volna(F, R0, x, z, max, plno);
  if (sl === 'lekar' && p) {
    const k = kde(...bod({ x: p.u.px, z: p.u.pz, ry: p.m.ry }, 0, 1), 2.2);
    return k && { p: k, ry: Math.atan2(p.u.px - k[0] - 0.5, p.u.pz - k[1] - 0.5) };
  }
  let o: { p: P2; ry: number } | null = null,
    nej = 99;
  for (const q of F.puts)
    if (q.room === room && ['kotel_parni', 'kamna'].includes(q.k as string) && !q.broken)
      for (const dx of [0, 0.9, -0.9]) {
        const k = kde(...bod(q, dx, (q.k as string) === 'kamna' ? 1 : 1.5), 1.2),
          d = k ? Math.hypot(k[0] - G.me.x, k[1] - G.me.z) : 99;
        if (k && d < nej) ((nej = d), (o = { p: k, ry: q.ry + Math.PI }));
      }
  return o;
}
/** Smí se to teď? Prázdné = ano. */
export function sluzbaNejde(G: { c: City }, sl: Sluzba): string {
  if (uzDnes(G.c, sl)) return veta(SLUZBY[sl].hotovo, false);
  if (sl === 'film' && !vHod(PROMITA)) return `Promítá se od ${PROMITA[0]} hodin`;
  if (sl === 'film' && patro && !patro.puts.some(p => (p.k as string) === 'platno')) return 'Plátno tu nevisí';
  if (sl === 'lekar' && S.hp >= maxHp() - 1 && !S.uc.some(u => LECI.includes(u.id))) return 'Nic ti není';
  if (sl === 'kotel' && S.warm > 95) return 'Je ti teplo';
  return '';
}
const LECI = ['krvaci', 'zlom', 'nachlaz', 'otrava'];
/** Koho má hráč na dosah: dva nejbližší, a od každé práce jen toho, k němuž je to nejblíž. */
export function lideKolem(G: Hra, d: number): LideTu[] {
  const dal = (p: Clovek) => Math.hypot(p.u.px - G.me.px, p.u.pz - G.me.pz),
    sl = new Set<Sluzba>();
  let n = 0;
  return L.filter(p => p.st === 'tu' && p.u.vis && dal(p) < d)
    .sort((a, b) => dal(a) - dal(b))
    .filter(p => {
      const s = p.r.sl;
      if (s && !sl.has(s) && !sluzbaNejde(G, s)) return !!sl.add(s);
      return dal(p) < 2.6 && n++ < 2;
    })
    .map(p => ({
      id: p.id,
      x: p.u.px,
      y: p.u.y + (p.m.sedi ? 1.75 : p.r.dite ? 1.75 : 2.3),
      z: p.u.pz,
      cs: p.r.cs || '',
      sl: p.r.sl,
      l: p.r.sl === 'hodina' && G.floor && !volnaMista(G, G.floor, p.m.room, 'lavice_skolni').length ? 'Poslechnout si hodinu' : undefined,
      hotovo: !p.r.sl || !!sluzbaNejde(G, p.r.sl),
      mluvil: !!p.rekl
    }));
}
/** Stojí tu někdo z nich? Kdo sedí, překáží jen svým sedadlem. */
export const stojiTu = (x: number, z: number) => L.some(p => p.st === 'tu' && !p.m.sedi && p.u.x === x && p.u.z === z);
/** Kolik jich je uvnitř: pro zkoušku. */
export const vDome = () => L;
/** Osloví člověka: řekne něco a otočí se. */
export function oslov(G: Hra, id: string) {
  const p = L.find(q => q.id === id);
  if (!p || p.st !== 'tu') return;
  const i = (hash(p.id) + p.rekl++) % p.r.rec.length;
  if (!p.m.sedi) {
    p.u.face(G.me.x, G.me.z);
    p.u.play('talk');
    p.ml = 2.4;
  }
  audio.sfx('hlasy_dvere', { vol: 0.12 });
  G.ui.float(p.u.head, veta(p.r.rec[i], p.zena), '#d9cfb8');
}
/** Jednou za den: film, hodina, lékařka. U kotle se dá ohřát kdykoliv. */
export async function sluzba(G: Hra, sl: Sluzba, id = '', dosel = false) {
  if (G.mode !== 'volno' || G.lock) return;
  const D = SLUZBY[sl],
    ne = sluzbaNejde(G, sl);
  if (ne) return G.ui.toast(ne, D.ic, -1);
  const p = L.find(q => q.id === id),
    F = G.floor!,
    m = mistoSluzby(G, F, sl, p),
    sedi = m?.x != null;
  // kdo klikne přes celou halu, ten nejdřív dojde na místo
  if (m && !dosel && Math.hypot(m.p[0] - G.me.x, m.p[1] - G.me.z) > 1.2) return void G.act(m.p, false, () => void sluzba(G, sl, id, true));
  if (sl === 'film') await divejSe(G);
  else {
    const zpet: P2 = [G.me.x, G.me.z];
    G.lock = true;
    if (sedi) zacni(G.me, 'sit', m!.ry, m!.x, m!.z);
    else {
      if (m && sl !== 'hodina') G.me.ry = G.me.tr = m.ry;
      else if (p) G.me.face(p.u.x, p.u.z);
      G.me.play(sl === 'kotel' ? 'hreje' : sl === 'hodina' ? 'idle' : 'talk');
    }
    const ok = await G.ui.busy(sl === 'kotel' ? 1100 : 1800, sl === 'hodina' && !sedi ? 'Poslouchám ode dveří' : D.cs);
    G.lock = false;
    if (sedi) {
      G.me.cin = undefined;
      G.me.at(...zpet);
    }
    G.me.play('idle');
    if (ok === false || G.mode !== 'volno') return;
  }
  G.pass(D.min);
  if (G.poSmrti()) return;
  if (D.hotovo) (G.c.dnesSl ||= {})[sl] = dayN();
  if (sl === 'film') {
    dejUc('kino', 1440);
    // kdo šel s tebou, ten to viděl taky
    for (const q of S.parta) q.mood = Math.min(3, (q.mood || 0) + 0.25);
    G.ui.toast('V hlavě ti to bude hrát ještě zítra', 'eye', 1);
  } else if (sl === 'hodina') {
    dejUc('bystry', 720);
    G.xp(12);
    G.ui.toast(sedi ? 'Ze zadní lavice je svět vidět líp' : 'Volná lavice nebyla. Slyšet bylo i tak', 'book', 1);
  } else if (sl === 'lekar') {
    for (const u of LECI) zrusUc(u);
    S.hp = Math.min(maxHp(), S.hp + maxHp() * 0.4);
    audio.sfx('heal');
    G.ui.toast('Obvázáno, srovnáno, zapsáno', 'heart', 1);
  } else {
    S.warm = 100;
    G.ui.toast('Teplo až do kostí', 'ohen', 1);
  }
  G.checkGoals();
  G.ui.hud();
  G.save();
}
/** Hráč si sedne mezi diváky a kamera se na chvíli dívá s ním. Klepnutí nebo klávesa film přeskočí. */
async function divejSe(G: Hra) {
  const F = G.floor!,
    f = film;
  if (!f || SPD.sim) return;
  const m = volnaMista(G, F, f.room, 'sedadla')[0],
    zpet: P2 = [G.me.x, G.me.z],
    [cx, cz] = bod({ x: f.x, z: f.z, ry: f.ry }, 0, 2.2);
  G.lock = true;
  G.me.path = [];
  if (m) zacni(G.me, 'sit', m.ry, m.x, m.z);
  const sc = { x: cx, z: cz, y: F.y + 1.5, ppm: G.basePpm() * 1.7 };
  G.scena = sc;
  document.body.classList.add('scena');
  await new Promise<void>(r => {
    const konec = (e?: Event) => {
        if (e?.type === 'keydown' && !['Escape', ' ', 'Enter'].includes((e as KeyboardEvent).key)) return;
        e?.stopPropagation();
        e?.preventDefault();
        clearTimeout(t);
        removeEventListener('pointerdown', konec, true);
        removeEventListener('keydown', konec, true);
        r();
      },
      t = setTimeout(konec, 24000);
    setTimeout(() => {
      addEventListener('pointerdown', konec, true);
      addEventListener('keydown', konec, true);
    }, 500);
  });
  audio.sfx('potlesk', { vol: 0.3 });
  if (G.scena === sc) {
    G.scena = null;
    document.body.classList.remove('scena');
  }
  G.me.cin = undefined;
  G.me.at(...zpet);
  G.me.klidne();
  G.lock = false;
}
// ——— před domem ———
interface Ceka {
  id: string;
  p: P2;
  ry: number;
  dite: boolean;
  /** ke kterým dveřím patří */ dv: P2;
}
/** Kdo čeká venku a v jaké řadě. */
export function predDomy(G: { c: City; city: { blds: Bld[]; entries: Entry[]; lvl: Floor['lvl'] } }, h = hour()): Ceka[] {
  const c = G.c,
    o: Ceka[] = [];
  if (storm() > 0.45 || !zije(c)) return o;
  const k = clamp(zije(c) / 90);
  for (const e of G.city.entries) {
    const b = G.city.blds[e.b],
      V = VENKU_U[b.kind as BK]?.find(v => vHod(v.h, h));
    if (!V || !zivyDum(c, b, e.sec)) continue;
    const n = Math.round(V.n[0] + (V.n[1] - V.n[0]) * k),
      // ode dveří kolmo ven, fronta se potom stáčí podél zdi
      smer: P2 = [Math.sign(e.out[0] - e.in[0]), Math.sign(e.out[1] - e.in[1])],
      podel: P2 = [Math.abs(smer[1]), Math.abs(smer[0])],
      r = rng(hash([c.seed, b.id, dayN(), V.h[0]].join('/')));
    let x = e.out[0] + podel[0],
      z = e.out[1] + podel[1],
      i = 0;
    for (let t = 0; t < 26 && i < n; t++) {
      if (!V.fronta) {
        const a = r.int(-6, 6),
          d = r.int(1, 7);
        x = e.out[0] + podel[0] * a + smer[0] * d;
        z = e.out[1] + podel[1] * a + smer[1] * d;
      }
      if (G.city.lvl.free(x, z) && !o.some(q => q.p[0] === x && q.p[1] === z))
        o.push({
          p: [x, z],
          ry: V.fronta ? Math.atan2(-podel[0], -podel[1]) + r.f(-0.35, 0.35) : r.f(0, 6.28),
          dite: !!V.dite,
          dv: [e.out[0], e.out[1]],
          id: `f${b.kind}${b.id}${dayN()}:${i++}`
        });
      else if (V.fronta && t > 1 && !G.city.lvl.free(x, z)) {
        x += smer[0];
        z += smer[1];
        continue;
      }
      if (V.fronta) {
        x += podel[0];
        z += podel[1];
      }
    }
  }
  return o;
}
