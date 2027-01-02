// POZOR, PROZRAZUJE: drobnosti, které nikdo nevysvětlí. Kroky nad hlavou, telefon v zasypané budce, okno, které se rozsvítí a zase zhasne.
// Každá je vzácná, dlouho se neopakuje, nic nebere a nikam nevede. Čím víc světla kolem, tím je jich míň. Další oblasti si svoje přidají přes pridejJev().
import * as THREE from 'three';
import type { Hra } from './base';
import { S, hour, kdeSviti, obdobi, sviti } from '../core/state';
import { R } from '../core/rng';
import { audio, type Sfx } from '../audio/audio';
import { obecM } from '../data/mista';
import { SPD } from './units';
import { nocT } from './tma';
import { blikni, bylLek, smiLek, stin, uDivu, zachvej } from './strach';
import { castice } from './zivot';
import { svetylka } from '../world/svetylka';
import { maVytah } from './umim';

export interface Jev {
  id: string;
  /** kde se to smí stát */ kde: 'ulice' | 'byt' | 'oboje';
  /** jak často proti ostatním */ w: number;
  /** kolik dní se neopakuje (nejmíň 12) */ dni: number;
  /** je to velké leknutí: nejvýš jedno za noc */ velke?: 1;
  kdy?: (G: Hra) => boolean;
  /** udělá to; false = zrovna nebylo kde */ dej: (G: Hra) => boolean;
}
const zvuk = (id: Sfx, vol: number, pan = 0, rate = 1) => audio.sfx(id, { vol, pan, rate });
const poRade = (n: number, ms: number, f: (i: number) => void) => {
  for (let i = 0; i < n; i++) setTimeout(() => f(i), i * ms);
};
/** Odkud to zní, když je to na mapě tam a tam. */
const smer = (G: Hra, x: number, z: number) => Math.max(-0.85, Math.min(0.85, (x - z - G.me.px + G.me.pz) / 26));
const vec = (G: Hra, k: string, d: number) => G.city.props.find(p => p.k === k && !p.off && Math.hypot(p.x - G.me.px, p.z - G.me.pz) < d);
/** Cizí byt nebo chodba, ve kterém hráč zrovna je a nikoho v něm nevidí. */
const samV = (G: Hra) => !!G.floor && !G.units.some(u => u.st !== 'mrtvy' && u.side !== 'druh' && u.vis);

/** Okno v domě, kde nikdo nebydlí: rozsvítí se, chvíli svítí, zhasne. */
function okno(G: Hra): boolean {
  const V = ((G.view as any).shells as any[])
    .flatMap(s => s.wins as any[])
    .filter(w => {
      if (w.floor < 1 || G.view.lit.has([w.b, w.sec, w.floor, w.flat].join('/'))) return false;
      const p = G.e.worldToScreen(w.x, w.y, w.z);
      return p.x > G.e.w * 0.12 && p.x < G.e.w * 0.88 && p.y > G.e.h * 0.08 && p.y < G.e.h * 0.6;
    });
  if (!V.length) return false;
  const w = R.pick(V),
    m = new THREE.MeshBasicMaterial({ color: 0xffb765, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
    q = new THREE.Mesh(new THREE.PlaneGeometry(w.w * 0.92, w.h * 0.92), m),
    t0 = performance.now(),
    T = R.f(4500, 8000);
  if (w.n) q.rotation.y = Math.PI / 2;
  q.position.set(w.x + (w.n ? 0.05 : 0), w.y, w.z + (w.n ? 0 : 0.05));
  G.e.scene.add(q);
  const krok = () => {
    const t = performance.now() - t0,
      pryc = G.floor || !G.me;
    // žárovka naskočí na dvakrát, zhasne naráz
    m.opacity = t > T ? 0 : t < 260 ? (t < 90 || t > 170 ? 0.55 : 0.1) : 0.82;
    if (t > T + 60 || pryc) {
      q.removeFromParent();
      q.geometry.dispose();
      m.dispose();
      return;
    }
    requestAnimationFrame(krok);
  };
  krok();
  zvuk('pojistky', 0.12, smer(G, w.x, w.z), 1.4);
  return true;
}
/** Stopy v čistém sněhu, které vedou k místu, kde nikdo nestojí. */
function stopy(G: Hra): boolean {
  if (obdobi() !== 0) return false;
  const L = G.lvl,
    me = G.me;
  for (let k = 0; k < 40; k++) {
    const a = R.f(0, 6.28),
      d = R.f(7, 12),
      x = me.px + Math.cos(a) * d,
      z = me.pz + Math.sin(a) * d,
      b = R.f(0, 6.28);
    let ok = true;
    for (let i = 0; i < 9 && ok; i++) ok = L.free(Math.round(x + Math.cos(b) * i), Math.round(z + Math.sin(b) * i));
    if (!ok) continue;
    for (let i = 0; i < 13; i++) {
      const s = i % 2 ? 0.13 : -0.13,
        f = i * 0.62;
      G.view.trail.stamp(x + Math.cos(b) * f - Math.sin(b) * s, z + Math.sin(b) * f + Math.cos(b) * s, Math.atan2(Math.cos(b), Math.sin(b)));
    }
    return true;
  }
  return false;
}
export const JEVY: Jev[] = [
  {
    id: 'kroky',
    kde: 'byt',
    w: 3,
    dni: 14,
    dej: G => {
      // nejdřív jestli je tu hráč sám, až potom zvuk: jinak by kroky zazněly a stalo by se něco jiného
      if (!samV(G) && !G.isHome()) return false;
      const p = R.f(-0.7, 0.7),
        n = R.int(4, 7);
      // přejdou místnost nad tebou a zastaví se přímo nad hlavou
      poRade(n, 620, i => zvuk('step_floor', 0.5 + i * 0.06, p * (1 - i / (n - 1)), 0.62));
      return true;
    }
  },
  {
    id: 'telefon',
    kde: 'oboje',
    w: 2,
    dni: 16,
    kdy: G => !!G.floor || !!vec(G, 'budka', 26),
    dej: G => {
      const b = G.floor ? null : vec(G, 'budka', 26);
      poRade(3, 2300, i => zvuk('telefon', 0.32 - i * 0.03, b ? smer(G, b.x, b.z) : R.f(-0.6, 0.6)));
      return true;
    }
  },
  { id: 'okno', kde: 'ulice', w: 3, dni: 12, dej: okno },
  { id: 'stopy', kde: 'ulice', w: 2, dni: 15, kdy: () => obdobi() === 0, dej: stopy },
  {
    id: 'houpacka',
    kde: 'ulice',
    w: 2,
    dni: 14,
    kdy: G => !!vec(G, 'houpacka', 22),
    dej: G => {
      const h = vec(G, 'houpacka', 22)!;
      // a kdo se podívá, ten uvidí, že se opravdu houpe
      G.view.rozhybej(h as never)?.roztoc(0, 0.34, false);
      poRade(7, 1150, i => zvuk('squeak', 0.34 * (1 - i / 9), smer(G, h.x, h.z), 0.62 + (i % 2) * 0.08));
      return true;
    }
  },
  {
    id: 'postava',
    kde: 'ulice',
    w: 1.4,
    dni: 18,
    velke: 1,
    dej: G => {
      const ok = stin(G, { d: R.f(12, 16), ms: 14000 });
      if (ok) audio.ztis(0.15, 6);
      return ok;
    }
  },
  {
    id: 'radio',
    kde: 'byt',
    w: 2,
    dni: 13,
    dej: () => {
      zvuk('static', 0.3);
      setTimeout(() => audio.hlas('nikdo', { zena: true, vek: 40, nalada: -0.2, n: 6, vol: 0.28 }), 700);
      setTimeout(() => zvuk('static', 0.24, 0, 0.8), 3300);
      return true;
    }
  },
  {
    id: 'baterka',
    kde: 'oboje',
    w: 2,
    dni: 12,
    kdy: () => S.torch,
    dej: G => {
      zachvej(G, G.me.px, G.me.pz, 9, 1300);
      blikni();
      zvuk('pojistky', 0.16, 0, 1.6);
      return true;
    }
  },
  {
    id: 'vytah',
    kde: 'byt',
    w: 2,
    dni: 15,
    kdy: G => !!G.floor && maVytah(G.floor.b) && !!G.city.sviti,
    dej: () => {
      zvuk('vytah', 0.3, 0.5, 0.85);
      setTimeout(() => zvuk('door', 0.22, 0.5, 0.8), 3600);
      return true;
    }
  },
  {
    id: 'ukolebavka',
    kde: 'oboje',
    w: 1.2,
    dni: 20,
    dej: G => {
      const p = G.floor ? 0.6 : R.f(-0.6, 0.6);
      zvuk('ukolebavka', 0.34, p);
      return true;
    }
  },
  {
    id: 'caj',
    kde: 'byt',
    w: 2,
    dni: 14,
    kdy: G => !G.isHome() && samV(G),
    dej: G => {
      const s = G.floor!.puts.find(p => /stul|stolek/.test(p.k) && Math.hypot(p.x - G.me.px, p.z - G.me.pz) < 9);
      if (!s) return false;
      // hrnek ještě hřeje, a v bytě nikdo není
      poRade(
        16,
        520,
        () => G.floor && castice(G).dej('para', s.x + 0.4, G.me.y + 0.95, s.z + 0.4, { n: 1, roz: 0.03, v: [0, 0.28, 0], rv: 0.05, d: 1.7, s: 0.45 })
      );
      return true;
    }
  },
  {
    id: 'tlampac',
    kde: 'ulice',
    w: 1.6,
    dni: 14,
    kdy: G => !!vec(G, 'rozhlas', 40),
    dej: G => {
      const h = vec(G, 'rozhlas', 40)!;
      zvuk('static', 0.24, smer(G, h.x, h.z), 0.7);
      setTimeout(() => zvuk('breath', 0.5, smer(G, h.x, h.z), 0.55), 900);
      setTimeout(() => zvuk('breath', 0.42, smer(G, h.x, h.z), 0.5), 2700);
      return true;
    }
  },
  {
    id: 'vrany',
    kde: 'ulice',
    w: 2,
    dni: 12,
    dej: () => {
      const p = R.f(-0.7, 0.7);
      poRade(6, 130, i => zvuk('vrana', 0.34 - i * 0.03, p + i * 0.12, 0.9 + i * 0.05));
      setTimeout(() => audio.ztis(0, 3.4), 1300);
      return true;
    }
  },
  {
    id: 'dvere',
    kde: 'byt',
    w: 2,
    dni: 13,
    kdy: G => !G.isHome() && samV(G),
    dej: G => {
      zvuk('door', 0.55, -0.6, 0.74);
      G.e.shake = Math.max(G.e.shake, 0.12);
      return true;
    }
  },
  {
    id: 'ticho',
    kde: 'oboje',
    w: 2,
    dni: 12,
    dej: () => {
      audio.ztis(0, 5);
      setTimeout(() => zvuk('breath', 0.3, 0.8, 0.6), 2600);
      return true;
    }
  },
  {
    id: 'auto',
    kde: 'ulice',
    w: 1.8,
    dni: 16,
    dej: G => {
      const s = svetylka(G, 'auto', '#ffe6b0', 1);
      if (!s) return false;
      setTimeout(() => s.zhasni(), 5200);
      return true;
    }
  },
  {
    id: 'oci',
    kde: 'ulice',
    w: 2,
    dni: 12,
    dej: G => {
      const s = svetylka(G, 'oci', '#d8e88a', 1);
      if (!s) return false;
      setTimeout(() => s.zhasni(true), R.int(4200, 7000));
      return true;
    }
  },
  {
    id: 'zahrivani',
    kde: 'byt',
    w: 1.4,
    dni: 15,
    kdy: () => S.warm < 80,
    dej: G => {
      // na jednom místě dýchne pára, jako by tam někdo stál
      const me = G.me,
        x = me.px + 1.3,
        z = me.pz - 0.4;
      poRade(3, 1500, () => G.floor && castice(G).dej('dech', x, me.y + 1.6, z, { n: 4, roz: 0.06, v: [-0.25, 0.05, 0.1], rv: 0.1, d: 1.3 }));
      zvuk('breath', 0.3, 0.7, 0.7);
      return true;
    }
  }
];
/** Další drobnost odjinud: rádio, cesta, mlha. */
export const pridejJev = (j: Jev) => void (JEVY.some(x => x.id === j.id) || JEVY.push({ ...j, dni: Math.max(12, j.dni) }));

/** Kolik je kolem světla, 0–1. Ve tmavém městě žádné: kolik jich svítí jinde, na tom tam nezáleží. */
export const kolikSvetla = () => (sviti(obecM(S.city)) ? 0.55 + Math.min(0.4, kdeSviti().length * 0.012) : 0);
let cekat = 90;
/** Jednou za vteřinu, jen v noci nebo ve tmě. Průměrně jedna za několik minut hraní. */
export function krokJevu(G: Hra) {
  if (SPD.sim || G.mode !== 'volno' || G.lock || G.ui.cur || G.rd || G.F || !G.me || G.scena) return;
  const h = hour();
  if (h >= 6.5 && h < 19.5) return;
  // hráč, který jen stojí v menu dvora, se nebojí, a u světla, o které se někdo stará, taky ne
  if (G.cam || uDivu(G, G.me.px, G.me.pz) || --cekat > 0) return;
  cekat = R.int(75, 150) * (1 + kolikSvetla() * 2.2);
  if (!R.ch(0.62)) return;
  zkusJev(G);
}
/** Vybere jednu, která se tu a teď smí stát, a udělá ji. Vrátí její jméno. */
export function zkusJev(G: Hra, id?: string): string {
  const N = (S.neklid ||= { d: {} }).d,
    n = nocT(),
    L = JEVY.filter(
      j =>
        (!id || j.id === id) &&
        (id || n - (N[j.id] ?? -99) >= j.dni) &&
        (j.kde === 'oboje' || (j.kde === 'byt') === !!G.floor) &&
        (!j.velke || smiLek()) &&
        (!j.kdy || j.kdy(G))
    );
  // svět na chvíli ztichne, jinak by to tiché za ním nikdo neslyšel
  audio.ztis(0.15, 8);
  for (let i = 0; i < 4 && L.length; i++) {
    const j = L[+R.w(Object.fromEntries(L.map((x, q) => [q, x.w])))];
    if (j.dej(G)) {
      N[j.id] = n;
      if (j.velke) bylLek();
      return j.id;
    }
    L.splice(L.indexOf(j), 1);
  }
  audio.ztis(1);
  return '';
}
