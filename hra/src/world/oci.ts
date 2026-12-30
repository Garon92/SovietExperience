// Pohled z očí: jen pro vzácné chvíle. Světla pohasnou, kamera bez střihu sjede k hráči, chvíli se dívá ven a zase se vrátí nahoru.
// Tady je společný běh záběru; co je v něm vidět, staví pohled-ven.ts (skutečné město) a pohled-krajina.ts (země za oknem).
import * as THREE from 'three';
import type { Game } from '../game/game';
import { mixMood } from '../render/engine';
import type { Lamp, Mood, Oko } from '../render/engine';
import { S } from '../core/state';
import { clamp } from '../core/rng';
import { audio } from '../audio/audio';
import { SPD } from '../game/units';
import { naladaVenku } from '../game/nebe';
import { volby } from '../core/volby';
import { jeviste, nebe } from './jeviste';
import { hladce, hladceji, mocne, mezi, V3 } from './pohled-ramy';
import { okno, svicka } from './pohled-ven';
import { odjezd } from './pohled-odjezd';
import { vchod } from './pohled-schody';
import { vlak, vuz } from './pohled-krajina';
import { vez } from './pohled-vez';
import { mesto } from './pohled-prijezd';

export type Pohled = 'okno' | 'vchod' | 'svicka' | 'vlak' | 'vez' | 'vuz' | 'odjezd' | 'mesto';
export interface VolbyPohledu {
  /** kam se dívat nebo kde se to děje; každý pohled si bez toho poradí sám */ x?: number;
  y?: number;
  z?: number;
  /** směr pohledu v radiánech (0 = +Z) */ ry?: number;
  fov?: number;
  /** jak dlouho se dívat, v ms */ ms?: number;
  /** průběh 0–1, volá se každý snímek a nakonec s 1 */ behem?: (p: number) => void;
  /** čím se jede (auta.ts), město, kam se jede nebo odkud se odjíždí */ auto?: string;
  mesto?: string;
  /** vylepšení vozu: pancíř je vidět i zevnitř */ up?: string[];
  /** kolik kilometrů do něj od místa, kde se kouká, ještě je */ zbyva?: number;
  /** jméno a řádek pod ním, když se poprvé otevřou oči */ napis?: [string, string];
  /** po pohledu zůstane tma: hned na něj navazuje další, nebo se mezitím přehodí svět */ potme?: boolean;
  /** kolik je hodin tam, kam se kouká: cestou jindy než na hodinách hry, a tma i počasí musí sedět */ cas?: number;
}
/** Jeden záběr připravený k promítnutí. */
export interface Zaber {
  /** kolik vteřin trvá poprvé a kolik pak */ s: [number, number];
  /** sklo, ke kterému kamera shora sjede, a směr ven; bez toho se jen setmí a rozední jinde */ sklo?: { p: V3; ven: V3 };
  /** vlastní jeviště: město se na tu chvíli schová */ jeviste?: THREE.Group;
  nalada: Mood;
  /** lampy scény; bez udání ty městské */ lampy?: Lamp[];
  /** kolem čeho svítí a stíní světla: jak daleko před očima a jak velký kus */ pred?: number;
  kus?: number;
  /** o kolik níž než oko je střed sněžení a stínů; bez udání podle země */ dolu?: number;
  /** nastaví svět pro čas t (vteřiny) a průběh p (0–1) a vrátí, odkud a kam se dívat */ tik(t: number, p: number, dt: number): Oko;
  /** co se děje, než kamera sjede ke sklu (0–1) */ sjezd?(p: number): void;
  /** rozednění a zatmění na krajích */ kraj?: [number, number];
  konec?(): void;
}

let bezi: ((rychle: boolean) => void) | null = null;
/** Právě teď se hráč dívá z očí. */
export const vOcich = () => !!bezi;
/** Pohled hned skončí (boj, konec hry). */
export const zavriOci = () => bezi?.(true);

/** Ukázal by se teď tenhle pohled? Vzácná chvíle nesmí přijít dvakrát po sobě stejná; výhled z věže a to, co je déle než tři dny, ano. */
export const smiOci = (G: Game, k: Pohled) =>
  !SPD.sim &&
  volby.oci &&
  !bezi &&
  !G.e.film &&
  !!G.me &&
  !G.rd &&
  G.mode !== 'boj' &&
  G.mode !== 'konec' &&
  (S.ociP !== k || k === 'vez' || S.t - (S.ociT ?? S.t) > 4320);
/** Na chvíli jsou hodiny jinde: světlo, hvězdy i počasí se počítají pro čas pohledu. */
function vCase<T>(o: VolbyPohledu, f: () => T): T {
  if (o.cas === undefined) return f();
  const t = S.t;
  S.t = o.cas;
  try {
    return f();
  } finally {
    S.t = t;
  }
}
/** Ukáže svět z očí. `behem` dostává průběh 0–1. Vrátí false, když není na co se dívat nebo hráč pohledy vypnul; hra pak pokračuje bez nich. */
export async function zOci(G: Game, k: Pohled, o: VolbyPohledu = {}): Promise<boolean> {
  if (!smiOci(G, k)) return false;
  let z: Zaber | null = null;
  try {
    z = vCase(o, () => ({ okno, vchod, svicka, vlak, vez, vuz, odjezd, mesto })[k](G, o));
  } catch (x) {
    // pohled je jen ozdoba: kvůli němu se hra nesmí zastavit
    console.warn('pohled', k, x);
  }
  if (!z) return false;
  const n = ((S.oci ||= {})[k] = (S.oci[k] || 0) + 1);
  S.ociP = k;
  S.ociT = S.t;
  await promitni(G, k, z, o, n > 1);
  return true;
}

/** Odkud kamera sjíždí. */
const DIR = new THREE.Vector3(1, 0.92, 1).normalize().toArray() as V3;
function promitni(G: Game, jmeno: Pohled, z: Zaber, o: VolbyPohledu, uzNe: boolean): Promise<void> {
  const e = G.e,
    zamek = G.lock,
    J = jeviste(G, z);
  const hned = e.fade.value > 0.97,
    zhas = hned ? 0 : uzNe ? 0.45 : 0.8,
    sjezd = z.sklo ? (uzNe ? 1.7 : 3.4) : 0,
    ven = o.ms ? o.ms / 1000 : z.s[uzNe ? 1 : 0],
    [roz, zat] = z.kraj ?? [0.9, 0.55];
  let faze: 'zhasni' | 'sjezd' | 'ven' | 'zpet' | 'navrat' = 'zhasni',
    t = 0,
    /** kdy naposled přišel snímek: kdyby obraz přestal chodit, hra nesmí zůstat zamčená */ posledni = performance.now(),
    prehozeno = false,
    rychle = false,
    /** jak tmavý byl obraz, když se začal rozsvěcet nebo zhasínat */ zatmeno = 1,
    hotovo: () => void = () => {};
  const konec = new Promise<void>(r => (hotovo = r)),
    el = document.createElement('div');
  el.className = 'film oci';
  el.innerHTML = uzNe ? '' : '<div class="dl">klik: dál</div>';
  if (o.napis) el.insertAdjacentHTML('beforeend', `<div class="nz"><b>${o.napis[0]}</b><small>${o.napis[1]}</small></div>`);
  document.body.append(el);
  document.body.classList.add('kino');
  requestAnimationFrame(() => el.classList.add('jo'));
  const dal = (ev?: Event) => {
    if (ev) {
      // zvuk a celá obrazovka fungují pořád, ostatní klávesy jen přeskočí
      if (ev.type === 'keydown' && ((ev as KeyboardEvent).repeat || (ev as KeyboardEvent).metaKey || /^F\d+$/.test((ev as KeyboardEvent).key)))
        return;
      ev.preventDefault();
      ev.stopPropagation();
    }
    if (faze === 'navrat' || rychle) return;
    rychle = true;
    zatmeno = e.fade.value;
    // dokud se svět nepřehodil, stačí zase rozsvítit
    faze = prehozeno ? 'zpet' : 'navrat';
    t = 0;
  };
  el.addEventListener('pointerdown', dal);
  addEventListener('keydown', dal, true);
  G.lock = true;
  G.me.path = [];
  G.goalAct = null;
  audio.ztis(z.jeviste ? 0.25 : 0.4);

  const nalada0 = z.jeviste ? z.nalada : naladaVenku();
  /** Obraz je černý: svět se vrátí, jak byl, a zase se rozsvítí. */
  const zpatky = () => {
    e.fade.value = zatmeno = 1;
    prehozeno = false;
    J.vrat();
    if (o.potme) return ukliditVse();
    faze = 'navrat';
    t = 0;
  };
  const snimek = (dt: number) => {
    // k oknu mohl hráč jít ve chvíli, kdy se k domu někdo blížil: na nájezd ani na boj se z očí nečeká
    if (G.rd || G.mode === 'boj' || G.mode === 'konec') return ukliditVse();
    t += dt;
    if (faze === 'zhasni') {
      e.fade.value = hned ? 1 : hladce(0, 1, t / zhas);
      if (t < zhas) return;
      prehozeno = true;
      vCase(o, () => J.prehod());
      t = 0;
      faze = sjezd ? 'sjezd' : 'ven';
    }
    if (faze === 'sjezd') {
      J.drz();
      // kamera z výšky plynule sjede až ke sklu: ze vzdáleného pohledu shora se cestou stává pohled očí
      const q = z.sklo!,
        s = t / sjezd,
        a = hladceji(0, 1, s),
        smer = hladceji(0.08, 0.94, s),
        F0: V3 = [J.puv.goal.x, 0.9, J.puv.goal.z],
        f = mezi(F0, q.p, hladceji(0, 0.75, s)),
        D = mocne(260, 1.5, a),
        H = mocne(e.h / J.puv.ppm, 1.36, a),
        d = mezi(DIR, [q.ven[0] + 0.02, 0.03, q.ven[2]], smer),
        L = Math.hypot(...d);
      z.sjezd?.(s);
      e.nalada(misNaladu(nalada0, z.nalada, hladce(0, 0.8, s)));
      J.divej(
        {
          p: [f[0] + (d[0] / L) * D, f[1] + (d[1] / L) * D, f[2] + (d[2] / L) * D],
          l: f,
          f: (Math.atan(H / 2 / D) * 360) / Math.PI,
          opar: Math.max(9, D),
          dal: 36 + 39 * a,
          ...nebe()
        },
        16,
        Math.max(9, D)
      );
      e.fade.value = Math.max(1 - hladce(0, 0.22, s), hladce(0.68, 0.84, s));
      if (s < 0.86) return;
      t = 0;
      faze = 'ven';
    }
    if (faze === 'ven') {
      const p = clamp(t / ven, 0, 1);
      J.drz();
      e.nalada(z.nalada);
      const q = vCase(o, () => ({ ...nebe(), ...z.tik(t, p, dt) }));
      if (o.fov) q.f = o.fov;
      J.divej(q);
      o.behem?.(p);
      e.fade.value = Math.max(1 - hladce(0, roz, t), hladce(ven - zat, ven, t));
      if (t >= ven) zpatky();
      return;
    }
    if (faze === 'zpet') {
      // přeskočeno: obraz se zastaví a rychle zhasne
      J.drz();
      e.fade.value = zatmeno + (1 - zatmeno) * clamp(t / 0.28, 0, 1);
      if (t >= 0.28) zpatky();
      return;
    }
    // zpátky nahoru: obraz se ještě kousek oddálí, jako když se nadechneš
    e.fade.value = zatmeno * (1 - hladce(0, 1, t / 0.7));
    if (t >= 0.7) ukliditVse();
  };
  e.reziser = dt => {
    posledni = performance.now();
    try {
      // první snímek po stavbě jeviště trvá dlouho, film kvůli němu nesmí poskočit
      snimek(Math.min(dt, 0.05));
    } catch (x) {
      // pohled je jen ozdoba, hra kvůli němu nesmí zůstat zamčená
      console.warn('pohled', jmeno, x);
      ukliditVse();
    }
  };
  let uklizeno = false;
  const ukliditVse = () => {
    if (uklizeno) return;
    uklizeno = true;
    clearInterval(hlidac);
    e.reziser = null;
    if (prehozeno) J.vrat();
    else J.skonci();
    e.fade.value = o.potme ? 1 : 0;
    G.lock = zamek;
    bezi = null;
    el.remove();
    document.body.classList.remove('kino');
    removeEventListener('keydown', dal, true);
    audio.ztis(1);
    o.behem?.(1);
    hotovo();
  };
  const hlidac = setInterval(() => {
    if (!document.hidden && performance.now() - posledni > 6000) ukliditVse();
  }, 1500);
  bezi = r => (r ? ukliditVse() : dal());
  return konec;
}
const misNaladu = (a: Mood, b: Mood, k: number) => (k <= 0 ? a : k >= 1 ? b : mixMood(a, b, k));
