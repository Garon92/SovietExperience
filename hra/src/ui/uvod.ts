// Jedna věta dole uprostřed: co teď svítí a proč. Nic víc první večer hráči do obrazu neleze.
import type { Ui } from './ui';
import { uvodTicho, uvodVeta } from '../game/uvod';
import { zacTu } from '../game/zacatky';
import { ic } from './kit';
let posl = '';
let zaSmer = 0;
/** Šipka a metry se mění při každém kroku a z očí i každým pohledem: jen ony, věta kvůli tomu nebliká. */
export function uvodSmer(ui: Ui, dt: number) {
  if (!posl || (zaSmer -= dt) > 0) return;
  zaSmer = 0.1;
  const b = document.querySelector<HTMLElement>('#uv>b'),
    v = b && uvodVeta(ui.G);
  if (v?.t === posl) ui.set(b!, v.n || '');
}
/** Překreslí větu úvodu; vrací, jestli má v rohu mlčet seznam cílů. */
export function uvodRadek(ui: Ui): boolean {
  const v = uvodVeta(ui.G),
    klic = v ? v.t : '';
  let e = document.getElementById('uv');
  // na místě jiného začátku není domov, mapa ani moc: lišta ukazuje jen to, co tam k něčemu je
  if (ui.root.classList.contains('prol') !== zacTu()) ui.root.classList.toggle('prol', zacTu());
  if (klic !== posl || !e) {
    posl = klic;
    e?.remove();
    if (v) {
      e = document.createElement('div');
      e.id = 'uv';
      e.innerHTML = `${ic(v.ic)}<span>${v.t}</span><b></b>`;
      ui.root.append(e);
    }
  }
  if (v && e) ui.set(e.lastElementChild as HTMLElement, v.n || '');
  return uvodTicho();
}
export const UVOCSS = `
#uv{position:absolute;left:50%;bottom:112px;transform:translateX(-50%);display:flex;gap:12px;align-items:center;pointer-events:none!important;white-space:nowrap;font:400 23px 'PT Sans Narrow';letter-spacing:.3px;color:var(--t0);text-shadow:0 0 14px #000,0 1px 3px #000;animation:uvin 1.4s .25s both}
#uv>svg{font-size:25px;color:var(--zar);filter:drop-shadow(0 0 9px #ffb45488)}#uv b:empty{display:none}#uv b{font:18px 'PT Mono';color:var(--t2)}
#ui:has(#uv) #ts{bottom:calc(164px + var(--sb))}
@keyframes uvin{from{opacity:0;transform:translate(-50%,9px)}}
.mk.uvz>span{animation:uvz 1.9s ease-in-out infinite}.mk.uvz:before{content:'';position:absolute;inset:4px;border-radius:50%;box-shadow:0 0 0 2px var(--zar);animation:uvr 1.9s ease-out infinite;pointer-events:none}
@keyframes uvz{50%{transform:scale(1.16);box-shadow:0 0 0 1.5px var(--zar2),0 0 22px #ffb454aa}}@keyframes uvr{from{opacity:.9;transform:scale(.7)}to{opacity:0;transform:scale(1.7)}}
.uvtma #ui>*:not(#uv):not(#mk):not(#ts):not(#fx):not(#bn):not(.ok):not(.okno):not(#wn){opacity:0!important;pointer-events:none!important}
.prol #vanp,.prol #dum,.prol #bar .nb:not([data-a=bag]):not([data-a=postava]){display:none!important}
@media(max-width:760px){#uv{font-size:18px;bottom:150px;white-space:normal;width:86vw;justify-content:center}}
@media(prefers-reduced-motion:reduce){.mk.uvz>span,.mk.uvz:before{animation:none}}
`;
