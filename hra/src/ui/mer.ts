// Oko přijímače vedle plánku: svírá se, čím je hráč blíž tomu, kdo volá.
import type { Ui } from './ui';
import { ic, U } from './kit';
import { MOSAZ, kresliOko, lin } from './pristroj';

export const MERCSS = `
#mer{position:absolute;right:166px;top:calc(74px + var(--st));width:72px;height:72px;opacity:0;transform:scale(.7);transition:opacity .5s,transform .5s cubic-bezier(.2,1.4,.4,1);pointer-events:none}#mer.on{opacity:1;transform:none;pointer-events:auto;cursor:help}#mer canvas{display:block;width:72px;height:72px}#mer svg{position:absolute;left:0;right:0;bottom:-19px;margin:auto;font-size:17px;color:var(--t2);filter:drop-shadow(0 1px 3px #000)}
@media(max-width:760px){#mer{right:116px;top:calc(16px + var(--st));transform-origin:100% 0;scale:.8}}
`;
const R = 27;
let e: HTMLElement | null = null,
  x: CanvasRenderingContext2D,
  cil: number | null = null,
  v = 0,
  z = 0,
  ikona = '',
  raf = 0,
  t0 = 0;
const krok = (now: number) => {
  const dt = Math.min(0.05, (now - t0) / 1000);
  t0 = now;
  v += ((cil ?? 0) - v) * (1 - Math.exp(-dt * 5));
  z += ((cil === null ? 0 : 1) - z) * (1 - Math.exp(-dt * 4));
  // zhaslo a nikdo nevolá: dál se nekreslí
  if (cil === null && z < 0.02) return void (raf = 0);
  raf = requestAnimationFrame(krok);
  const k = Math.min(3, (devicePixelRatio || 1) * U.k),
    w = Math.round(72 * k);
  if (x.canvas.width !== w) x.canvas.width = x.canvas.height = w;
  x.setTransform(k, 0, 0, k, 0, 0);
  x.clearRect(0, 0, 72, 72);
  x.beginPath();
  x.arc(36, 37.5, R + 7, 0, 7);
  x.fillStyle = 'rgba(0,0,0,.55)';
  x.fill();
  x.beginPath();
  x.arc(36, 36, R + 5, 0, 7);
  x.fillStyle = lin(x, 10, 8, 58, 66, MOSAZ);
  x.fill();
  x.beginPath();
  x.arc(36, 36, R + 1.2, 0, 7);
  x.fillStyle = '#0a0703';
  x.fill();
  // u zdroje se oko sevře úplně a rozechvěje
  kresliOko(x, 36, 36, R, Math.min(1, v * 1.04) * (1 - 0.05 * (1 - v) * Math.sin(now / 170)), z * (0.94 + 0.06 * Math.sin(now / 60)), 1 - v, now);
};
/** Ukáže, jak blízko je zdroj hlasu (0–1). null oko schová. */
export function hlasMer(ui: Ui, h: number | null, o: { ic?: string; t?: string } = {}) {
  if (h === null && !e) return;
  if (!e || !e.isConnected) {
    e = document.createElement('div');
    e.id = 'mer';
    e.innerHTML = '<canvas></canvas><span></span>';
    x = e.querySelector('canvas')!.getContext('2d')!;
    ikona = '';
    (ui.root.querySelector('#hud') || ui.root).append(e);
  }
  if (h !== null && o.ic && o.ic !== ikona) {
    ikona = o.ic;
    e.querySelector('span')!.innerHTML = ic(o.ic);
    e.dataset.tip = `${o.t || 'Hlas'}|Čím užší stín, tím jsi blíž.`;
  }
  cil = h;
  e.classList.toggle('on', h !== null);
  if (!raf && h !== null) {
    t0 = performance.now();
    raf = requestAnimationFrame(krok);
  }
}
