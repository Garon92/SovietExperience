// Sluch ve tmě: krok, který hráč neviděl, ale slyšel, se na chvíli rozplyne jako kruh na zemi. Čím blíž, tím přesnější a rudší.
import type { Ui } from './ui';
import { clamp } from '../core/state';
import { el, ic, U } from './kit';
interface Krok {
  e: HTMLElement;
  t: number;
  p: [number, number, number];
}
const K = new Map<string, Krok>();
const TRVA = 1.7;
let vrstva: HTMLElement | null = null;
/** Ozval se krok. `d` je vzdálenost, `dal` kam až je teď slyšet. */
export function krokVeTme(ui: Ui, id: string, x: number, y: number, z: number, d: number, dal: number) {
  if (ui.cur && ui.cur !== 'loot' && ui.cur !== 'door') return;
  if (!vrstva?.isConnected) ui.mk.append((vrstva = el('<div class="uchv"></div>')));
  K.get(id)?.e.remove();
  // nejvýš čtyři najednou: dav je jeden dupot
  if (!K.has(id) && K.size >= 4) return;
  // z dálky je slyšet jen přibližně odkud
  const o = Math.max(0, d - 4) * 0.16,
    u = Math.random() * 6.28,
    b = clamp(1 - (d - 2.5) / 7, 0, 1),
    e = el(
      `<div class="ucho" style="--b:${Math.round(b * 100)}%;--s:${(0.7 + b * 0.5).toFixed(2)};--a:${(0.45 + 0.55 * (1 - d / dal)).toFixed(2)}"><i></i><i></i><span>${ic('ear')}${Math.round(d)} m</span></div>`
    );
  vrstva.append(e);
  K.set(id, { e, t: 0, p: [x + Math.cos(u) * o, y + 0.05, z + Math.sin(u) * o] });
}
export function uchoFrame(ui: Ui, dt: number) {
  if (!K.size) return;
  const G = ui.G,
    pryc = G.mode !== 'volno' || !!G.scena,
    W = innerWidth / U.k,
    H = innerHeight / U.k;
  for (const [id, k] of K) {
    k.t += dt;
    const u = G.units.find(q => q.id === id);
    // kdo vyšel na světlo, toho už není třeba poslouchat
    if (k.t > TRVA || pryc || !u || u.vis || u.st === 'mrtvy') {
      k.e.remove();
      K.delete(id);
      continue;
    }
    const s = ui.kde(...k.p),
      x = clamp(s.x, 34, W - 34),
      y = clamp(s.y, 60, H - 110);
    k.e.style.transform = `translate(${x}px,${y}px)`;
  }
}
export const UCHOCSS = `.uchv{position:absolute;inset:0;pointer-events:none}.ucho{--c:color-mix(in srgb,#ff6a45 var(--b),#d9c08a);position:absolute;left:0;top:0;color:var(--c);opacity:var(--a)}.ucho i{position:absolute;left:-46px;top:-23px;width:92px;height:46px;border-radius:50%;box-shadow:0 0 0 2px var(--c),0 0 14px var(--c),inset 0 0 12px var(--c);transform:scale(.1);opacity:0;animation:ucho 1.6s cubic-bezier(.2,.7,.3,1) forwards}.ucho i+i{animation-delay:.22s}.ucho span{position:absolute;transform:translate(-50%,-34px);display:flex;align-items:center;gap:4px;white-space:nowrap;font:14px 'PT Mono';text-shadow:0 0 4px #000,0 1px 2px #000;animation:uchot 1.7s ease-out forwards}.ucho span svg{font-size:19px;filter:drop-shadow(0 0 3px #000)}@keyframes ucho{0%{transform:scale(.1);opacity:.9}100%{transform:scale(var(--s));opacity:0}}@keyframes uchot{0%{opacity:0}12%{opacity:1}65%{opacity:.9}100%{opacity:0}}`;
