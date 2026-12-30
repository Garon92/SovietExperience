// V noci ovládání ustoupí, aby byla vidět tma. Zůstane jen to, na čem záleží; myš, dotek i klávesa vrátí hned všechno.
// Pro ostatní: #ui.nocni = venku je noc (popisky jen kolem hráče), #ui.ustup = hráč chvíli nic nedělá a lišty zhasly.
// Co má v noci svítit dál, dostane třídu `vnoci`.
import { tma } from '../game/nebe';
import { SPD } from '../game/units';
import { jeNapeti } from '../game/neklid';
import type { Ui } from './ui';

export const NHCSS = `
#ui #hud>*,#ui #hud .mini,#ui #hud .mn-t,#ui #hud .clk,#ui #hud .rt,#ui #bar>*,#ui #gl,#ui #dum,#ui .mk>span{transition:opacity .28s,transform .12s}
#ui.nocni .mk.dal>span{opacity:.34;transform:scale(.8)}#ui.nocni .mk.dal em{opacity:0}#ui.nocni .mk.dal:hover>span{opacity:1}#ui.nocni .mk.dal:hover em{opacity:1}
#ui.ustup #hud>*,#ui.ustup #hud .mini,#ui.ustup #hud .mn-t,#ui.ustup #hud .clk,#ui.ustup #hud .rt,#ui.ustup #bar>*,#ui.ustup #gl,#ui.ustup .mk>span{transition:opacity 1.9s,transform .3s}
#ui.ustup #hud .me{opacity:.13}#ui.ustup #hud .me:has(.low,.crit,em){opacity:.85}#ui.ustup #hud .clk{opacity:.42}#ui.ustup #hud .mini,#ui.ustup #hud .mn-t,#ui.ustup #hud .rt{opacity:.07}
#ui.ustup #gl{opacity:.07}#ui.ustup #bar .nav{opacity:.05}#ui.ustup #bar .wp{opacity:.16}#ui.ustup #bar .tg{opacity:.4}#ui.ustup .mk>span{opacity:.5}#ui.ustup .mk.dal>span{opacity:.05}#ui.ustup .mk em{opacity:0}
#ui.ustup .vnoci{opacity:1!important}
`;
/** Za jak dlouho nečinnosti lišty zhasnou; když se něco chystá, dřív. */
const KLID = 4200,
  NAPETI = 1500;
let naposled = 0,
  x0 = 0,
  y0 = 0,
  koren: HTMLElement | null = null;
function ziv() {
  naposled = performance.now();
  koren?.classList.remove('ustup');
}
function pohyb(e: PointerEvent) {
  // chvění myši na stole není pohyb
  if (Math.hypot(e.clientX - x0, e.clientY - y0) < 5) return;
  x0 = e.clientX;
  y0 = e.clientY;
  ziv();
}
/** Jednou za chvíli: je noc a hráč se jen dívá? */
export function nocniHud(ui: Ui) {
  if (SPD.sim) return;
  if (!koren) {
    koren = ui.root;
    addEventListener('pointermove', pohyb, { passive: true });
    for (const k of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(k, ziv, { passive: true, capture: true });
  }
  const G = ui.G,
    noc = !!G?.me && tma() > 0.7 && G.mode === 'volno' && !ui.st.on && !ui.zar.on;
  koren.classList.toggle('nocni', noc && !G.floor);
  const klid = noc && !ui.cur && !G.rd && !G.lock && performance.now() - naposled > (jeNapeti() ? NAPETI : KLID);
  koren.classList.toggle('ustup', klid);
}
/** Hlášky, které v noci počkají na ráno nebo na to, až se hráč pohne: drobnosti bez dobré i špatné zprávy. */
export const drobnost = (q: number) => q === 0 && !!koren?.classList.contains('ustup');
/** Popisek jen u toho, co má hráč po ruce. */
export const daleko = (ui: Ui, p: [number, number, number]) => {
  const me = ui.G.me;
  return !!koren?.classList.contains('nocni') && Math.hypot(p[0] - me.px, p[2] - me.pz) > 7.5;
};
