// Náš krok: kdo si s hráčem jednou zatančil na parketu, má s ním společné gesto. Když se potkají doma, pozdraví jím.
import { S, type Crew, clamp, dayN, hour } from '../core/state';
import { audio } from '../audio/audio';
import type { Game } from './game';
import { pridej } from './druh';
import { pamatuj } from './lide';
import { mujClovek, zdravy } from './parta';
import { Z } from './zoci';
import { SPD, type Unit } from './units';

export type Krok = 'otocka' | 'dupnuti' | 'uklona';
export const KROKY: Record<Krok, [string, string]> = {
  otocka: ['Otočka', 'music'],
  dupnuti: ['Dvakrát dupnout', 'boot'],
  uklona: ['Úklona', 'person']
};
/** S kým se dá na parketu tančit: kdo z hráčových lidí je poblíž, zdravý a vzhůru. */
export function tanecnik(G: Pick<Game, 'units' | 'me' | 'floor'>): { u: Unit; q: Crew; jm: string } | null {
  if (G.floor) return null;
  const jde = (u: Unit) => {
      const q = mujClovek(u);
      return !!q && zdravy(q);
    },
    u = G.units
      .filter(u => u.st !== 'mrtvy' && !u.stune && u.cin !== 'spi' && jde(u) && u.dist(G.me) < 12)
      .sort((a, b) => a.dist(G.me) - b.dist(G.me))[0],
    q = mujClovek(u);
  return q ? { u, q, jm: q.name.split(' ')[0] } : null;
}
/** Dotančili. Stojí to stejně jako hudba u stolu a stejně to potěší. */
export function potesil(q: Crew) {
  const p = pridej(q, 2, 0.4);
  if (S.lide[q.id]) pamatuj(S.lide[q.id], 'hudba', false);
  return p;
}
/** Jedno gesto, asi vteřinu. Kdo zrovna jde, toho nezastaví. */
export function gesto(u: Unit, k: Krok, ja = false) {
  if (SPD.sim || !u.a || u.path.length) return;
  // z očí by otočka zatočila celým světem: vlastní gesto je slyšet, vidět je to druhého
  if (Z.on && ja) return void (k === 'dupnuti' && audio.sfx('step_floor', { vol: 0.7, rate: 0.7 }));
  const t0 = performance.now(),
    T = k === 'uklona' ? 1300 : 950,
    ry = u.ry,
    dy = u.dy,
    rad = u.a.root.rotation.order;
  let hop = 0;
  u.a.root.rotation.order = 'YXZ';
  const krok = () => {
    const t = clamp((performance.now() - t0) / T, 0, 1),
      e = t * t * (3 - 2 * t);
    if (k === 'otocka') u.ry = u.tr = ry + e * Math.PI * 2;
    else if (k === 'uklona') u.a.root.rotation.x = Math.sin(t * Math.PI) * 0.62;
    else {
      const n = Math.floor(t * 2);
      u.dy = dy + Math.abs(Math.sin(t * Math.PI * 2)) * 0.16;
      if (n > hop) ((hop = n), audio.sfx('step_floor', { vol: 0.7, rate: 0.7 }));
    }
    u.place();
    if (t < 1 && u.a && u.st !== 'mrtvy' && !u.path.length) return void requestAnimationFrame(krok);
    u.ry = u.tr = ry;
    u.dy = dy;
    u.a.root.rotation.x = 0;
    u.a.root.rotation.order = rad;
    u.place();
  };
  krok();
}
/** Domluvili se na třetím kroku: předvedou ho oba. */
export function domluv(G: Game, q: Crew, k: Krok) {
  q.krok = k;
  q.krokD = dayN();
  const u = G.units.find(u => mujClovek(u) === q);
  gesto(G.me, k, true);
  if (u) setTimeout(() => (u.face(G.me.x, G.me.z), gesto(u, k)), 700);
  setTimeout(() => (gesto(G.me, k, true), u && gesto(u, k)), 2000);
}
/** Dluží hráči dnešní pozdrav a je zrovna vidět? Kdo jde celý den s hráčem, ten ho zdravit nemusí. */
export function zdravi(u: Unit): boolean {
  const q = mujClovek(u);
  return (
    !!q?.krok && q.krokD !== dayN() && u.vis && !u.path.length && !u.stune && u.cin !== 'spi' && u.st !== 'mrtvy' && zdravy(q) && !S.parta.includes(q)
  );
}
let ceka = 0;
/** Koho hráč dnes potkal poprvé a mají společný krok, ten ho jím pozdraví. Hráč odpoví, když zrovna stojí. */
export function tikKroku(G: Game, dt: number) {
  if (SPD.sim || (ceka -= dt) > 0) return;
  ceka = 0.6;
  if (G.mode !== 'volno' || G.lock || G.ui.cur || G.scena || !G.me) return;
  const h = hour();
  if (h < 6) return;
  // na dvoře i v bytě je to tentýž člověk: kdo pozdravil venku, doma už podruhé nezdraví
  const u = G.units.find(u => zdravi(u) && Math.hypot(u.px - G.me.px, u.pz - G.me.pz) < 7);
  if (!u) return;
  const q = mujClovek(u)!;
  q.krokD = dayN();
  u.face(G.me.x, G.me.z);
  setTimeout(() => gesto(u, q.krok!), 350);
  setTimeout(() => G.mode === 'volno' && !G.lock && gesto(G.me, q.krok!, true), 1700);
}
