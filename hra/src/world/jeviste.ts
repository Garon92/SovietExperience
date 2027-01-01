// Jeviště: hra na chvíli ustoupí záběru z očí nebo výhledu na cestu a pak se vrátí přesně tak, jak byla.
import * as THREE from 'three';
import type { Game } from '../game/game';
import type { Lamp, Oko } from '../render/engine';
import { WU } from '../render/materials';
import { storm, pocasi } from '../core/state';
import { clamp } from '../core/rng';
import { tma } from '../game/nebe';
import { zavriOci } from '../game/zoci';
import { uklid } from './pohled-ramy';
import type { Zaber } from './oci';

const BILA = WU.uMask.value;
export interface Jeviste {
  /** kamera a měřítko, odkud se odjíždělo */ puv: { goal: THREE.Vector3; ppm: number };
  /** Svět ustoupí. Volá se, když ho není vidět: ve tmě nebo za oknem. */ prehod(): void;
  /** Co platí v každém snímku: hra si je mezitím nastavila po svém. */ drz(): void;
  /** Nastaví oko a drží u něj světla, stíny i vločky. */ divej(q: Oko, ppm?: number, pred?: number): void;
  /** Tohle se neschová, i když se to jinak schovává. */ ukaz(q: THREE.Object3D): void;
  /** Vrátí svět. */ vrat(): void;
  /** Uklidí, co si záběr vyrobil; samo i při návratu. */ skonci(): void;
}
export function jeviste(G: Game, z: Zaber): Jeviste {
  // kdo se zrovna díval vlastníma očima, vrátí světu, co si půjčil: jinak by si to pohled zapamatoval jako obyčejný stav
  if (G.e.zOci) zavriOci(G);
  const e = G.e,
    F = G.floor,
    V = z.jeviste ? null : G.view,
    // co se na tu chvíli přenastaví, musí se vrátit přesně tak, jak bylo
    puv = {
      goal: e.goal.clone(),
      ppm: e.ppm,
      ppmGoal: e.ppmGoal,
      offset: e.offset.clone(),
      floorY: e.floorY,
      wind: e.wind,
      pada: e.pada,
      lampK: e.lampK,
      zare: e.zare,
      mask: WU.uMask.value,
      info: WU.uMaskInfo.value.clone(),
      rez: WU.uRez.value.clone(),
      jama: WU.uJama.value.clone(),
      rect: e.snowRect.value.clone(),
      okno: WU.uOkno.value.clone(),
      mokro: WU.uWet.value,
      snih: WU.uSnow.value
    },
    skryte: THREE.Object3D[] = [],
    schovej = (q?: THREE.Object3D | null) => {
      if (q?.visible) {
        q.visible = false;
        skryte.push(q);
      }
    };
  let lampy = e.lamps,
    nase: Lamp[] | null = null,
    uklizeno = false;
  const mestske = () => nase || [...G.city.lamps, ...G.yv.lamps],
    skonci = () => {
      if (uklizeno) return;
      uklizeno = true;
      try {
        z.konec?.();
      } catch (x) {
        console.warn('jeviště', x);
      }
      if (z.jeviste) {
        z.jeviste.removeFromParent();
        uklid(z.jeviste);
      }
    };
  return {
    puv,
    skonci,
    ukaz(q) {
      const i = skryte.indexOf(q);
      if (i >= 0) skryte.splice(i, 1);
      q.visible = true;
    },
    prehod() {
      lampy = e.lamps;
      if (z.jeviste) {
        for (const q of e.scene.children) if (!(q as any).isLight && !e.zaklad.has(q)) schovej(q);
        e.scene.add(z.jeviste);
      } else {
        // dům se zavře, hráč zmizí a místo pokoje je venku noc
        if (F) {
          schovej(F.root);
          for (const u of G.units) schovej(u.a.root);
          V!.cut(null);
          V!.root.visible = G.yv.root.visible = true;
        }
        for (const q of [G.me.a.root, G.ring, G.mark, G.prints]) schovej(q);
      }
      e.snowRect.value.set(0, 0, -1, -1);
      e.nalada(z.nalada);
      vzduch(G);
      e.floorY = 0;
    },
    drz() {
      WU.uP.value.set(0, -999, 0);
      WU.uCutR.value = WU.uStav.value = 0;
      WU.uRez.value.set(0, 0, -1, -1);
      WU.uJama.value.set(0, 0, -1, -1);
      for (const b of WU.uBoj.value) b.set(0, -999, 0, 0);
      if (WU.uMask.value !== BILA) {
        WU.uMask.value = BILA;
        WU.uMaskInfo.value.set(-1e4, -1e4, 1 / 2e4, 1 / 2e4);
      }
      e.torch.intensity = 0;
      if (z.lampy) {
        if (e.lamps !== z.lampy) {
          lampy = e.lamps;
          e.lamps = z.lampy;
        }
        e.lampK = 1;
      } else if (V) {
        const L = mestske();
        if (e.lamps !== L) {
          if (e.lamps !== nase) lampy = e.lamps;
          e.lamps = nase = L;
        }
        e.lampK = puv.lampK;
      }
      e.offset.set(0, 0);
      e.shake = 0;
      for (const q of skryte) q.visible = false;
      // kdo mezitím přišel do pokoje, ten by jinak stál před oknem
      if (F && !z.jeviste) for (const u of G.units) schovej(u.a.root);
    },
    divej(q, ppm = e.h / (z.kus ?? 46), pred = z.pred ?? 14) {
      e.oko = q;
      // světla, stíny i vločky se drží kousku země před očima
      const dx = q.l[0] - q.p[0],
        dz = q.l[2] - q.p[2],
        d = Math.hypot(dx, dz) || 1;
      e.goal.set(q.p[0] + (dx / d) * pred, q.p[1] - (z.dolu ?? (z.jeviste ? 0.6 : Math.min(12, q.p[1] - 1))), q.p[2] + (dz / d) * pred);
      e.target.copy(e.goal);
      e.ppm = e.ppmGoal = ppm;
    },
    vrat() {
      e.oko = null;
      e.kuzely = [];
      skonci();
      for (const q of skryte) q.visible = true;
      if (F && V) {
        V.cut(F.f < 0 ? null : F.b.id, F.y);
        // stejně jako před pohledem: ve vlaku nádraží vidět není
        G.podzem(G.bezVen);
      }
      WU.uMask.value = puv.mask;
      WU.uMaskInfo.value.copy(puv.info);
      WU.uRez.value.copy(puv.rez);
      WU.uJama.value.copy(puv.jama);
      WU.uOkno.value.copy(puv.okno);
      WU.uWet.value = puv.mokro;
      WU.uSnow.value = puv.snih;
      e.snowRect.value.copy(puv.rect);
      e.floorY = puv.floorY;
      e.wind = puv.wind;
      e.pada = puv.pada;
      e.lampK = puv.lampK;
      e.zare = puv.zare;
      e.lamps = lampy;
      e.goal.copy(puv.goal);
      e.target.copy(puv.goal);
      e.offset.copy(puv.offset);
      e.ppm = puv.ppm * 1.22;
      e.ppmGoal = puv.ppmGoal;
      G.moodNow(0.01);
    }
  };
}
/** Nové město se napřed vykreslí potmě: první snímek trvá déle a rozednění by přes něj přeskočilo rovnou na konec. */
export async function potme(G: Game) {
  G.e.fade.value = 1;
  G.moodNow(0.01);
  for (let i = 0; i < 3; i++)
    await new Promise<void>(r => {
      // na schované stránce snímky nechodí a hra by zůstala potmě
      const t = setTimeout(r, 1500);
      requestAnimationFrame(() => (clearTimeout(t), r()));
    });
}
/** Vítr a co padá z nebe podle toho, jak je právě v čase `S.t`. */
export function vzduch(G: Game) {
  const p = pocasi(),
    e = G.e;
  e.wind = p.druh === 'prach' ? p.sila * 0.55 : Math.max(storm() * 0.8, p.druh === 'snih' ? p.sila * 0.2 : 0);
  e.pada = p.druh === 'dest' ? 1 : p.druh === 'prach' ? 2 : 0;
}
export const nocVenku = () => clamp(tma() * 1.15 - 0.1, 0, 1);
/** Hvězdy, mraky a denní světlo na nebi podle toho, co je zrovna venku. */
export function nebe(): Partial<Oko> {
  const p = pocasi(),
    b = storm(),
    zatazeno = clamp(b + (p.druh && p.druh !== 'mlha' ? p.sila * 0.9 : p.druh === 'mlha' ? p.sila * 0.6 : 0), 0, 1);
  return { hvezdy: nocVenku() * (1 - zatazeno) ** 2, den: 1 - nocVenku(), mraky: 0.22 + 0.78 * zatazeno };
}
