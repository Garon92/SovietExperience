// Co je u věcí na ulici doopravdy vidět: hráč si sedne, zhoupne se, bruslí nebo tančí a potom je zase tam, kde stál.
import { hour, type Crew } from '../core/state';
import type { Anim } from '../render/actors';
import type { Prop as Put } from '../world/estate';
import { bod, mistaKSezeni, SEDADLA, zacni } from './cinnost';
import type { Game } from './game';
import { zdravy } from './parta';
import { kteryZaves } from '../world/hybe';
import { maDomov } from './svet';
import { SPD, tempo, type Unit } from './units';

type P2 = [number, number];
/** Jak to u věci vypadá: kde hráč je v čase t (vteřiny), všechno v souřadnicích věci. */
interface Misto {
  a: Anim;
  /** rychlost pohybu těla */ v?: number;
  kde(t: number): { x: number; z: number; ry: number; y?: number };
  /** hráč slezl: věc dojede sama */ pust?(): void;
}
const stoji = (a: Anim, x: number, z: number, ry = 0, y = 0): Misto => ({ a, kde: () => ({ x, z, ry, y }) });
/** Skluzavka: nahoře si sedne, po chobotu sjede a dole chvíli zůstane. */
const CHOBOT: [number, number][] = [
    [0.8, 1.72],
    [1.05, 1.5],
    [1.38, 0.92],
    [1.66, 0.36],
    [2.1, 0.02]
  ],
  poChobotu = (k: number): [number, number] => {
    const q = Math.min(0.999, Math.max(0, k)) * (CHOBOT.length - 1),
      i = Math.floor(q),
      f = q - i;
    return [CHOBOT[i][0] + (CHOBOT[i + 1][0] - CHOBOT[i][0]) * f, CHOBOT[i][1] + (CHOBOT[i + 1][1] - CHOBOT[i][1]) * f];
  };
/** Kde a jak se u které věci odpočívá. me = kde vůči věci stojí hráč. */
const JAK: Record<string, (me: P2, p: Put, G: Game) => Misto> = {
  parez: ([x, z]) => stoji('sit', 0, 0, Math.atan2(x, z)),
  // lavice pod přístřeškem: na tu půlku, u které hráč stojí
  zastavka: ([x]) => stoji('sit', x < 0.45 ? 0.05 : 0.85, -0.34, 0, 0.11),
  // na schod altánu, na tu stranu, odkud hráč přišel
  altan: ([x, z]) => {
    const ry = (Math.round(Math.atan2(x, z) / (Math.PI / 2)) * Math.PI) / 2;
    return stoji('sit', Math.sin(ry) * 1.7, Math.cos(ry) * 1.7, ry, -0.09);
  },
  // sedátko a kolo se hýbou samy (hybe.ts), postava se jen drží s nimi
  houpacka: ([x], p, G) => {
    const i = kteryZaves(p, x),
      h = G.view.rozhybej(p);
    h?.roztoc(i, 0.5);
    return {
      a: 'sit',
      pust: () => h?.pust(),
      kde: () => {
        const u = h?.uhel(i) || 0;
        return { x: i ? 0.62 : -0.62, z: -Math.sin(u) * 1.5, y: 0.13 + (1 - Math.cos(u)) * 1.5, ry: 0 };
      }
    };
  },
  kolotoc: ([x, z], p, G) => {
    // na nejbližší ze šesti sedátek
    const h = G.view.rozhybej(p),
      f0 = h?.uhel() || 0,
      s = Math.PI / 3,
      a0 = Math.round((Math.atan2(x, z) - f0 - Math.PI / 2 - 0.2) / s) * s + Math.PI / 2 + 0.2;
    h?.roztoc(0, 2.4);
    return {
      a: 'sit',
      pust: () => h?.pust(),
      kde: () => {
        const a = a0 + (h?.uhel() || 0);
        return { x: Math.sin(a) * 0.62, z: Math.cos(a) * 0.62, ry: a, y: -0.08 };
      }
    };
  },
  raketa: ([x, z]) => stoji('sit', 0, 0, Math.atan2(x, z), 0.12),
  slon: () => ({
    a: 'sit',
    kde: t => {
      const [x, y] = poChobotu((t - 0.7) / 1.5);
      return { x, z: 0, y, ry: Math.PI / 2 };
    }
  }),
  kluziste: () => ({
    a: 'walk',
    v: 0.55,
    kde: t => {
      const u = t * 1.25;
      return { x: Math.sin(u) * 2.5, z: Math.cos(u) * 1.6, ry: Math.atan2(Math.cos(u) * 2.5, -Math.sin(u) * 1.6), y: 0.04 };
    }
  }),
  tanecni: ([x, z]) => ({
    a: 'tanci',
    kde: t => ({ x: Math.sign(x) * 0.7 + Math.sin(t * 1.6) * 0.5, z: Math.sign(z) * 0.7 + Math.cos(t * 1.6) * 0.5, ry: t * 1.6, y: 0.09 })
  }),
  stul_pingpong: ([x]) => {
    const s = x < 0 ? -1 : 1;
    return { a: 'mava', v: 1.6, kde: t => ({ x: s * 1.95, z: Math.sin(t * 3.1) * 0.35, ry: (-s * Math.PI) / 2 }) };
  }
};
/** U ohně a u trubky se stojí s rukama nad teplem. */
const HREJE = new Set(['trubka', 'trubka_brana', 'horak', 'ohniste']);
/** Dá se tu odpočívat tak, aby to bylo vidět? */
export const jeVidet = (k: string) => !!(JAK[k] || SEDADLA[k] || HREJE.has(k) || mistaKSezeni({ k, x: 0, z: 0, ry: 0 } as never).length);
/** S kým se dá hrát: kdo stojí poblíž, jinak doma ten, kdo má zrovna čas. */
export function souper(G: Game): { u?: Unit; q?: Crew; jm: string } | null {
  const u = G.units
    .filter(u => u.st !== 'mrtvy' && !(u as any).kulomet && !u.stune && u.dist(G.me) < 14 && u.cin !== 'spi' && (u.npc || (u.crew && zdravy(u.crew))))
    .sort((a, b) => a.dist(G.me) - b.dist(G.me))[0];
  if (u) return { u, jm: (u.crew?.name || u.npc?.name || '').split(' ')[0] };
  if (!maDomov(G.c)) return null;
  const h = hour(),
    q = h >= 6 && h < 22.5 ? G.c.crew.find(q => zdravy(q) && !G.units.some(u => u.crew === q)) : undefined;
  return q ? { q, jm: q.name.split(' ')[0] } : null;
}
/** Začne to být vidět. Vrátí, čím to skončí: hráč se objeví zase na svém poli. */
export function ukaz(G: Game, p: Put, s?: ReturnType<typeof souper>): () => void {
  const me = G.me;
  if (SPD.sim || !me?.a) return () => {};
  const si = Math.sin(p.ry),
    co = Math.cos(p.ry),
    dx = me.px - p.x,
    dz = me.pz - p.z,
    tam: P2 = [co * dx - si * dz, si * dx + co * dz],
    zpet: P2 = [me.x, me.z];
  if (HREJE.has(p.k)) {
    me.face(Math.floor(p.x), Math.floor(p.z));
    me.play('hreje');
    return () => me.play('idle');
  }
  let M = JAK[p.k]?.(tam, p, G);
  if (!M) {
    // nejbližší volné místo na lavici, v řadě sedadel nebo ve školní lavici
    const m = mistaKSezeni(p as never)
      .filter(([X, Z]) => !G.units.some(u => u !== me && Math.hypot(u.px - X, u.pz - Z) < 0.5))
      .sort((a, b) => Math.hypot(a[0] - me.px, a[1] - me.pz) - Math.hypot(b[0] - me.px, b[1] - me.pz))[0];
    if (m) M = stoji('sit', co * (m[0] - p.x) - si * (m[1] - p.z), si * (m[0] - p.x) + co * (m[1] - p.z), m[2] - p.ry);
  }
  if (!M) {
    me.play('search');
    return () => me.play('idle');
  }
  // protihráč stojí naproti; kdo přišel z domu, ten po partii zase odejde
  let druhy: Unit | undefined, pryc: (() => void) | undefined;
  if (p.k === 'stul_pingpong' && s) {
    const str = tam[0] < 0 ? 1 : -1,
      [x, z] = bod(p, str * 1.95, 0),
      T: P2 = [Math.floor(x), Math.floor(z)];
    if (s.u) {
      const u = (druhy = s.u),
        q: P2 = [u.x, u.z],
        ry = u.ry;
      u.path = [];
      pryc = () => {
        u.cin = undefined;
        u.at(...q);
        u.ry = u.tr = ry;
        u.klidne();
      };
    } else if (s.q) {
      const u = (druhy = G.npc(
        { id: s.q.id, por: s.q.por, name: s.q.name, hired: true, trait: 'hodny', known: true, goods: [], line: '', mood: 1 },
        T,
        G.units,
        me.y
      ));
      u.crew = s.q;
      pryc = () => {
        u.dispose();
        G.units.splice(G.units.indexOf(u), 1);
      };
    }
  }
  let bezi = true,
    t = 0,
    t0 = performance.now();
  const krok = () => {
    if (!bezi) return;
    const n = performance.now();
    t += Math.min(0.1, (n - t0) / 1000) * tempo();
    t0 = n;
    for (const [u, w] of [
      [me, 1],
      [druhy, -1]
    ] as [Unit | undefined, number][]) {
      if (!u) continue;
      const m = M!.kde(t),
        [x, z] = bod(p, m.x * w, m.z * w);
      u.px = x;
      u.pz = z;
      u.dy = m.y || 0;
      u.ry = u.tr = m.ry + p.ry + (w < 0 ? Math.PI : 0);
      u.place();
    }
    requestAnimationFrame(krok);
  };
  me.path = [];
  const m0 = M.kde(0);
  for (const u of [me, druhy]) if (u) (zacni(u, M.a, m0.ry + p.ry + (u === me ? 0 : Math.PI)), u.play(M.a, M.v ? { speed: M.v } : undefined));
  krok();
  return () => {
    bezi = false;
    M!.pust?.();
    me.cin = undefined;
    me.at(...zpet);
    me.klidne();
    pryc?.();
  };
}
