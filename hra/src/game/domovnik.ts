// Klidný domovník: jak od něj dostat vchod bez boje. Po dobrém, nebo hrozbou.
import type { Game } from './game';
import type { Unit } from './units';
import { S, add, mk, mod, clamp, dayN, stat, maxHp } from '../core/state';
import { R } from '../core/rng';
import { hod } from '../core/stesti';
import { cvic } from './vyvoj';
import { dojemStrach } from './dojem';
import { bytCs } from './adresa';
import { fk, hk } from './klice';
import { jeSidlo } from './sefove';
import { jeDum, jmenoPatra, obytny } from '../world/domy';
import { audio } from '../audio/audio';
type Hra = Game & { capture(b: number, s: number, rec?: string): void };
type Sance = { p: number; z: [string, number][] };
/** Byt domovníka, od kterého se vchod přebírá; '' = nikdo takový tam není. Pán kraje se neprozrazuje. */
export function bytDomovnika(G: Game, b: number, s: number): string {
  const B = G.city.blds[b];
  if (!B || jeDum(B) || !obytny(B) || G.c.houses[hk(b, s)]?.mine || jeSidlo(G.c, B, s)) return '';
  const f = (B.top?.[s] ?? B.floors) - 1;
  return G.occ(b, s, f, 1) === 'domovnik' ? fk(b, s, f, 1) : '';
}
/** „4. patro, byt 9“ */
export const kdeDomovnik = (G: Game, k: string) => `${jmenoPatra(+k.split('/')[2])}, ${bytCs(G, k)}`;
export const jeDomovnik = (u: Unit) => u.foe?.id === 'domovnik';
/** Den, kdy o vchodu odmítl mluvit. */
const zn = (u: Unit) => 'dv:' + u.id;
export const uzNechce = (G: Game, u: Unit) => G.c.met[zn(u)] === dayN();
const sance = (zaklad: number, L: [string, number][]): Sance => {
  const z = L.map(([a, b]) => [a, Math.round(b)] as [string, number]).filter(q => q[1]);
  return { p: Math.round(clamp(zaklad + z.reduce((a, q) => a + q[1], 0), 5, 95)), z };
};
/** Po dobrém: rozhoduje řeč a jak se v tom domě hráč chová. */
export const sanceDomluva = (G: Game, u: Unit): Sance => {
  const h = G.house(G.floor!.b.id, G.floor!.sec);
  return sance(24, [
    ['řeč', mod('talk') * 0.6],
    ['klid v domě', (h.klid - 60) * 0.5],
    ['pozdrav', u.greet === 2 ? 8 : 0]
  ]);
};
/** Hrozba: rozhoduje, kdo je silnější, kolik lidí za hráčem stojí a jak vypadá. */
export const sanceHrozba = (G: Game, u: Unit): Sance =>
  sance(26, [
    ['síla', clamp((maxHp() / u.max - 1) * 45, -24, 30)],
    ['tvoji lidé', Math.min(24, G.druzi.length * 9)],
    ['jak vypadáš', dojemStrach()],
    ['řeč', mod('talk') * 0.2]
  ]);
/** Pustil dům: nechá klíče, odejde a vchod patří hráči. */
function pustil(G: Hra, u: Unit, t: string) {
  const F = G.floor!,
    b = F.b.id,
    s = F.sec,
    kde = S.city;
  G.ui.float(u.head, t, '#a9d2ff');
  audio.sfx('loot');
  add(S.inv, mk('klice', 2));
  stat('vchodRec');
  G.xp(Math.round(u.foe!.xp * 0.8));
  G.zmizi(u);
  // nejdřív to dořekne a odejde, pak se ukáže okno a v něm ta věta zůstane
  setTimeout(() => {
    if (S.city !== kde) return;
    G.c.dead[u.id] = 1;
    G.capture(b, s, t);
  }, 2600);
}
/** Dojde až k němu a pak teprve mluví. */
function uNej(G: Game, u: Unit, f: () => void) {
  G.act([[u.x, u.z]], true, () => {
    if (G.mode !== 'volno' || u.st === 'mrtvy' || u.side !== 'zly' || u.angry || !G.floor) return;
    u.path = [];
    G.me.face(u.x, u.z);
    u.face(G.me.x, G.me.z);
    if (u.greet !== 2) u.greet = 2;
    G.me.play('talk');
    setTimeout(() => G.mode === 'volno' && G.me.play('idle'), 900);
    f();
  });
}
export function domluv(G: Hra, u: Unit) {
  uNej(G, u, () => {
    cvic('rec', 40, 'domovnik');
    if (hod(sanceDomluva(G, u).p, 'domluva').ok)
      return pustil(G, u, R.pick(['Už mě ty schody nebaví. Tady máš klíče.', 'Ať se tu aspoň svítí. Klíče jsou tvoje.']));
    G.c.met[zn(u)] = dayN();
    G.ui.float(u.head, R.pick(['Dneska ne. Přijď zítra.', 'Klíče nedám. Dneska ne.']), '#a9d2ff');
    G.save();
  });
}
export function pohroz(G: Hra, u: Unit) {
  uNej(G, u, () => {
    G.ui.float(G.me.head, R.pick(['Klíče. Hned.', 'Ten dům je teď můj.']), '#ffb09a');
    if (hod(sanceHrozba(G, u).p, 'hrozba').ok) {
      cvic('rec', 30, 'hrozba');
      return void setTimeout(
        // okno otevřené mezitím nesmí klíče připravit
        () =>
          G.floor &&
          G.units.includes(u) &&
          u.side === 'zly' &&
          u.st !== 'mrtvy' &&
          pustil(G, u, R.pick(['Dobře, dobře. Už jdu.', 'Neblázni. Tady je máš.'])),
        1500
      );
    }
    u.angry = true;
    G.ui.float(u.head, R.pick(['Z mého domu? Ty?', 'Tak to zkus.']), '#ff6a4a', true);
    setTimeout(() => G.mode === 'volno' && u.st !== 'mrtvy' && G.fight(false, u), 1300);
  });
}
