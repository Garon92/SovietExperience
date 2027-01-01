// Plížení: přikrčený hráč jde pomalu a potichu. Každý krok je slyšet jen do určité dálky a kdo hráče zahlédne přikrčeného, potřebuje chvíli, než mu dojde, co vidí.
import { strana } from '../core/strana';
import type { Game } from './game';
import type { Unit } from './units';
import type { P2 } from '../world/level';
import { S, clamp, kg, maxKg, maJm, storm, um, weapon, it, ztiseni } from '../core/state';
import { R } from '../core/rng';
import { audio } from '../audio/audio';
import { povrch } from './sluch';
import { vstan } from './cinnost';
import { cvic } from './vyvoj';
import * as umim from './umim';
import { KROK, KROK_BEH } from '../data/rules';
/** Po čem je krok slyšet dál a po čem míň. */
const NESE: Partial<Record<ReturnType<typeof povrch>, number>> = {
  snih: 0.85,
  zaves: 0.7,
  voda: 1.3,
  kov: 1.45,
  sterk: 1.3,
  led: 1.1,
  koberec: 0.55,
  trava: 0.8,
  mokro: 1.1,
  drevo: 1.1
};
/** Na kolik metrů je teď slyšet hráčův krok. */
export function dalekKrok(G: Game, run = G.me.run, pliz = G.me.pliz): number {
  // v Domovojových valenkách není v domě slyšet nic
  if (G.floor && maJm('domovoj')) return 0;
  return (
    (run ? KROK_BEH : pliz ? 1.7 : KROK) *
    (NESE[povrch(G, G.me.x, G.me.z)] ?? 1) *
    ztiseni() *
    (kg() > maxKg() ? 1.35 : 1) *
    (S.boots && !um('ticBoty') ? 1 : 0.7) *
    (G.floor ? 1 : 1 - 0.45 * storm())
  );
}
/** Kudy jde postava sama, třeba z plánu města, tam běží. Kdo se plíží, plíží se dál: o běh si řekne pravým tlačítkem. */
export const spech = (G: { plizi: boolean }) => !G.plizi;
/** Přikrčit se, nebo vstát. */
export function prepniPlizeni(G: Game, na = !G.plizi) {
  if (G.mode !== 'volno' || G.scena || !G.me || na === G.plizi) return;
  G.plizi = na;
  if (!G.me.path.length) G.me.run = false;
  G.me.pliz = na && !G.me.run;
  if (G.me.path.length) G.me.spd = G.speed(G.me.run);
  audio.sfx('satek', { vol: 0.3 });
  if (na && !S.goals.pliz) {
    S.goals.pliz = 1;
    G.ui.toast('Kruh ukazuje, kam jsi slyšet. G: hodit kamínek k myši', 'pliz');
  }
  // kdo vstane někomu před očima, ten je vidět hned
  if (!na) {
    for (const u of G.units) u.pozor = 0;
    G.sense();
  }
  G.ui.hud();
}
/** Zpozorní: zastaví se, otočí se po zvuku a rozhlíží se. */
function zpozorni(G: Game, u: Unit, x: number, z: number, jdi: boolean) {
  u.slys = 9;
  u.path = [];
  u.face(x, z);
  G.ui.float(u.head, '?', '#ffd86a', true);
  if (u.vis) audio.sfx('zpozorni', { vol: 0.4 });
  if (!jdi || u.foe?.boss || u.rec || u.raid) return;
  vstan(u);
  if (u.st === 'sedi' || u.st === 'klid' || u.st === 'zira') u.st = 'bloudi';
  u.lure = [x, z];
  u.t = 0;
}
const nevi = (G: Game, u: Unit) => !!u.foe && u.side === 'zly' && u.st !== 'mrtvy' && !u.raid && !u.rec && !(u.honi > 0) && !G.klidny(u);
/** Přes mříž si hráče všimne až na polovinu dálky: kdo sedí v cele, kouká mezi pruty do šera. */
export const SKRZ_MRIZ = 0.5;
export const skrzMriz = (G: { lvl: Game['lvl']; me: { x: number; z: number } }, u: { x: number; z: number }) =>
  G.lvl.mrize && G.lvl.zaMrizi([u.x, u.z], [G.me.x, G.me.z]) ? SKRZ_MRIZ : 1;
/** Hráč došlápl: kdo to slyšel? Za zdí je slyšet míň, kdo běží, za tím se přijdou podívat. */
export function slysiKrok(G: Game) {
  const me = G.me,
    r = dalekKrok(G);
  if (!r) return;
  for (const u of G.units) {
    if (!u.foe || u.side !== 'zly' || u.st === 'mrtvy' || u.raid || u.slys > 0) continue;
    // kdo nevidí, slyší o to líp a pokaždé
    const sl = u.foe.slepy ? 1.75 : 1,
      d = Math.hypot(u.px - me.px, u.pz - me.pz);
    if (d > r * sl) continue;
    const vid = G.lvl.los([u.x, u.z], [me.x, me.z], true);
    if (d > r * sl * (vid ? 1 : 0.62) || !nevi(G, u)) continue;
    // přikrčeného zblízka zaslechne jen občas
    if (!R.ch(sl > 1 ? (me.pliz ? 0.3 : 0.9) : me.run ? 0.55 : me.pliz ? 0.12 : 0.2)) continue;
    if (me.pliz) u.pozor = Math.min(0.9, u.pozor + 0.3);
    zpozorni(G, u, me.x, me.z, me.run || me.pliz || sl > 1);
  }
}
/** Rána do dveří: kdo ji slyší, jde se tam podívat. Vrátí, kolik jich jde. */
export function slysiRanu(G: Game, x: number, z: number, r: number): number {
  let n = 0;
  for (const u of G.units) {
    if (!nevi(G, u) || umim.uspany(u)) continue;
    if (Math.hypot(u.x - x, u.z - z) > r * (G.lvl.los([u.x, u.z], [x, z], true) ? 1 : 0.75)) continue;
    zpozorni(G, u, x, z, true);
    n++;
  }
  return n;
}
/** Na kolik metrů je co slyšet. `dum` = celé patro, i přes zdi. */
export const RANA = { naradi: 7, dvere: 14, dum: 40 };
/** Hlučná práce: kdo ji slyší, jde se podívat, a hráč se to hned dozví. Vrátí, kolik jich jde. */
export function rana(G: Game, x: number, z: number, r: number): number {
  const n = slysiRanu(G, x, z, r);
  if (n) G.ui.toast(n > 1 ? 'Rána je slyšet. Jdou se podívat' : 'Rána je slyšet. Někdo se jde podívat', 'ear', -1);
  return n;
}
/** Budík na zemi: slyší ho celé patro, i přes dveře. Kdo má proč zůstat, aspoň se otočí. */
export function zvoni(G: Game, x: number, z: number) {
  for (const u of G.units) if (nevi(G, u) && !u.lure && !umim.uspany(u)) zpozorni(G, u, x, z, true);
}
/** Hodí kamínek: kdo ho slyší, jde se tam podívat. */
let hozeno = 0;
export function hodKamen(G: Game, x: number, z: number): P2 | null {
  const me = G.me,
    d = Math.hypot(x - me.x, z - me.z);
  if (G.mode !== 'volno' || G.lock || G.scena || performance.now() < hozeno) return null;
  if (d > 14 || !G.lvl.in(x, z) || !G.lvl.los([me.x, me.z], [x, z], true)) {
    G.ui.toast('Tam nedohodíš', 'x', -1);
    return null;
  }
  hozeno = performance.now() + 2500;
  const kde = G.lvl;
  me.face(x, z);
  audio.sfx('miss', { vol: 0.35 });
  const zvuk = 9 * (G.floor ? 1 : 1 - 0.45 * storm()),
    T = 0.2 + d * 0.035;
  G.kamen = { a: [me.px, me.y + 1.1, me.pz], b: [x, me.y + 0.06, z], t: 0, T, r: zvuk };
  const dopad = () => {
    // kdo mezitím odešel jinam, toho se dopad netýká, a tam, kam přišel, žádný kamínek nespadl
    if (G.lvl !== kde) return void (G.kamen = null);
    // v okně se nic nehýbe: ťukne, až ho hráč zavře
    if (G.mode === 'okno') return void setTimeout(dopad, 80);
    if (G.mode !== 'volno') return;
    audio.sfx('clank', { vol: 0.3, pan: clamp(strana(x - me.px, z - me.pz) / 18, -0.85, 0.85) });
    let n = 0;
    for (const u of G.units) {
      if (!nevi(G, u)) continue;
      const a = Math.hypot(u.x - x, u.z - z);
      if (a > zvuk * (G.lvl.los([u.x, u.z], [x, z], true) ? 1 : 0.7)) continue;
      zpozorni(G, u, x, z, true);
      n++;
    }
    if (n) cvic('tic', 14, 'kamen');
  };
  setTimeout(dopad, T * 1000);
  return [x, z];
}
/** Každý snímek: kdo přikrčeného hráče vidí, tomu to postupně dochází; komu zmizí z očí, ten na něj zapomene. */
export function plizFrame(G: Game, dt: number) {
  const me = G.me;
  // v okně a při práci stojí všechno: nikomu nic nedochází, ale taky nikdo nezapomíná
  if (!me || G.mode === 'okno' || (G.mode === 'volno' && G.lock)) return;
  // doma se není před kým krčit
  if (G.plizi && G.isHome()) G.plizi = false;
  me.pliz = G.plizi && !me.run && G.mode === 'volno';
  for (const u of G.units) {
    if (u.slys > 0) u.slys -= dt;
    if (!u.foe || u.side !== 'zly' || (!me.pliz && !u.pozor)) continue;
    const see = me.pliz && G.mode === 'volno' && !G.lock && !G.scena && !G.uvod && G.vnima(u) ? G.kamVidi(u) * skrzMriz(G, u) : 0,
      d = Math.hypot(u.px - me.px, u.pz - me.pz);
    if (see && d <= see + 0.3 && !(u.honi > 0) && G.lvl.los([u.x, u.z], [me.x, me.z], true)) {
      const pred = u.pozor;
      u.pozor += dt * (0.32 + 1.25 * (1 - d / (see + 0.3))) * (me.moving ? 1.25 : 0.7);
      if (pred < 0.4 && u.pozor >= 0.4 && u.slys <= 0) zpozorni(G, u, me.x, me.z, false);
      if (u.pozor >= 1) {
        u.pozor = 0;
        G.alarm(u);
        return;
      }
    } else if (u.pozor > 0) {
      u.pozor = Math.max(0, u.pozor - dt * 0.2);
      // prošel mu pod nosem a nic: to je ta škola
      if (!u.pozor && !u.mijen && G.mode === 'volno') {
        u.mijen = true;
        cvic('tic', 70, 'pliz');
      }
    }
  }
}
/** Hráč zaútočí první. Kdo se vrhne na klidného souseda, toho si dům zapamatuje, ať na něj šel zpříma, nebo potmě. */
export function zautoc(G: Game, u: Unit) {
  const klidny = u.a.look.kind === 'najemnik' && !u.angry && u.foe?.id !== 'domovnik';
  G.fight(true, u);
  if (klidny && G.mode === 'boj') G.calm(-20, 'Napadení souseda', 'fist');
}
/**
 * Připlížit se k soupeři a udělat, co slibuje nápověda u kurzoru: omráčit ho, nebo udeřit první. Co se jednou začalo potichu,
 * to se cestou nezmění v přepadení. `rovnou` = hráč omračovat nechce.
 */
export function zeTmy(G: Game, u: Unit, rovnou = false, pokus = 0, tise = !rovnou && umim.smiOmracit(G, u)) {
  const w = weapon(),
    d = Math.hypot(u.x - G.me.x, u.z - G.me.z);
  if (tise) {
    if (!umim.smiOmracit(G, u)) return G.ui.toast('Potichu už to nepůjde', 'eye', -1);
    if (u.dist(G.me) <= 1) return umim.omrac(G, u);
  } else {
    const dosah = w ? it(w).rng || 1 : 1;
    if (d <= (dosah > 1 ? dosah : 1.5) && G.sees(u)) return zautoc(G, u);
  }
  if (pokus > 4) return;
  // napřed místo za jeho zády, teprve když je obsazené, tak kterékoliv vedle
  const z: P2 = [Math.round(u.x - Math.sin(u.ry)), Math.round(u.z - Math.cos(u.ry))],
    volne =
      G.lvl.free(z[0], z[1]) &&
      !G.occu(z[0], z[1]) &&
      G.lvl.los(z, [u.x, u.z]) &&
      !!G.lvl.mine(() => G.lvl.path([G.me.x, G.me.z], z, { shut: true }));
  G.act(volne ? z : [u.x, u.z], !volne, () => {
    if (G.mode === 'volno' && u.st !== 'mrtvy' && u.side === 'zly') zeTmy(G, u, rovnou, pokus + 1, tise);
  });
}
