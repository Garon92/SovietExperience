// POZOR, PROZRAZUJE: plán výstaviště. Čtrnáct světel cesty: co už svítí, co chybí a odkud to je.
import { spech } from '../game/plizeni';
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import type { P2 } from '../world/level';
import { S } from '../core/state';
import { KRAJ } from '../data/kraje';
import { KRAJOVA } from '../data/krajove';
import { ITEMS } from '../data/items';
import { AUT } from '../data/auta';
import { misto } from '../data/mista';
import { PORADI } from '../world/moskva-vystava';
import { cimUkaze, ukazka, kolikSviti, rozsvitPavilon, svitiPav } from '../game/moskva-vystava';
import { vystO } from '../game/vystava-stav';
import { ic, im } from './kit';
import { T } from './rozhovor';
export const VYSCSS = `
.vystok{width:min(560px,calc(var(--vw)*88))}.vystok h2{display:flex;align-items:center;gap:10px;margin:0 0 14px}.vystok h2 small{margin-left:auto;font:400 17px 'PT Mono';color:var(--t2)}
.vystok .vyr{display:grid;grid-template-columns:repeat(7,1fr);gap:8px;margin-bottom:18px}
.vystok .vyr button{aspect-ratio:1;display:grid;place-items:center;background:#0b0f12;border:1px solid #26323a;border-radius:4px;color:#4c5b64;font-size:26px;padding:0;cursor:pointer}
.vystok .vyr button.pul{color:#a3917a}.vystok .vyr button.sv{color:var(--am);border-color:#6b4a1c;box-shadow:0 0 18px #ffb35a33 inset}.vystok .vyr button.on{outline:2px solid var(--t1);outline-offset:1px}
.vystok .vyde{display:flex;gap:16px;align-items:center;min-height:104px}.vystok .vyde .im{flex:none;width:76px;height:76px}.vystok .vyde b{display:block;font:400 18px 'Russo One';color:var(--t0)}
.vystok .vyde p{margin:4px 0 0;color:var(--t2)}.vystok .vyb{display:flex;align-items:center;gap:14px;min-height:48px;margin-top:12px}.vystok .vyb small{color:var(--t2);font-size:15px}`;
/** Plán: nahoře čtrnáct světel, dole to, na které se hráč dívá. */
export function vystavaOkno(ui: Ui, vyber = '') {
  const G = ui.G as any as Hra,
    v = G.city.vyst;
  if (!v) return;
  const st = vystO().st,
    kde = (k: string) => {
      const P = v.pav.find(p => p.k === k)!;
      return Math.hypot(P.x - G.me.x, P.z - G.me.z);
    },
    k = vyber || PORADI.find(q => !svitiPav(q) && cimUkaze(q)) || [...PORADI].sort((a, b) => kde(a) - kde(b))[0],
    P = v.pav.find(p => p.k === k)!,
    K = KRAJOVA[k],
    U = ukazka(k),
    cim = U?.co,
    /** které auto to veze nebo ukáže, a kde v Moskvě zrovna stojí */
    auto = U?.a && `${U.a.jm || AUT[U.a.t].cs}, ${U.a.kde === S.city ? 'stojí před branou' : 'stojí tu: ' + (misto(U.a.kde)?.cs || 'Moskva')}`,
    sv = svitiPav(k),
    tu = kde(k) < 6,
    w = ui.win(
      'vystava',
      `<div class="vystok"><h2>${ic('fontana')}Výstava Svazu<small>${kolikSviti()} / 14</small></h2>
      <div class="vyr">${PORADI.map(
        q =>
          `<button data-vyk="${q}" class="${svitiPav(q) ? 'sv' : st[q] ? 'pul' : ''} ${q === k ? 'on' : ''}" ${T(KRAJ[q].cs, svitiPav(q) ? 'Svítí.' : ITEMS[KRAJOVA[q].vec].cs)}>${ic(KRAJ[q].ic)}</button>`
      ).join('')}</div>
      <div class="vyde">${im(K.vec)}<div><b>${KRAJ[k].cs}: ${ITEMS[K.vec].cs}</b><p>${
        sv
          ? `Svítí od ${S.mos!.pav[k]}. dne.`
          : cim === 'auto'
            ? `Kraj tu ukáže ${auto}.`
            : cim
              ? auto
                ? `Veze to ${auto}.`
                : 'Máš to s sebou.'
              : `Kde to je: ${K.kde}.`
      }</p></div></div>
      <div class="vyb">${
        tu
          ? !sv && cim
            ? '<button class="bt g" data-vyu>Ukázat</button><small>Zůstane ti to.</small>'
            : ''
          : '<button class="bt" data-vyj>Dojít tam</button>'
      }</div></div>`
    );
  w.querySelectorAll<HTMLElement>('[data-vyk]').forEach(b => b.addEventListener('click', () => vystavaOkno(ui, b.dataset.vyk)));
  w.querySelector('[data-vyu]')?.addEventListener('click', () => {
    ui.close();
    void rozsvitPavilon(G, k);
  });
  w.querySelector('[data-vyj]')?.addEventListener('click', () => {
    ui.close();
    const x = Math.floor(P.x),
      z = Math.floor(P.z);
    G.act([[x, z] as P2, ...G.around1(x, z)], false, () => vystavaOkno(ui, k), spech(G));
  });
}
