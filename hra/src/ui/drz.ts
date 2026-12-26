// Držené pravé tlačítko: věci jedou po kusech samy, dokud ho hráč nepustí. První kus hned, po chvilce další a pak čím dál rychleji.
// U kurzoru běží počítadlo, ať jde pustit včas.
import { U } from './kit';
/** Přesune až n kusů a vrátí, kolik jich opravdu šlo; 0 = dál to nejde. */
export type Krok = (n: number) => number;
/** Kolik kusů najednou, když už jich jelo m: u velké hromádky to nesmí trvat věčně. */
export const davka = (m: number) => (m < 12 ? 1 : m < 40 ? 2 : m < 100 ? 5 : m < 300 ? 10 : 25);
/**
 * @param vyber co se má přesouvat; null = na tomhle místě nic (nebo jen obyčejné kliknutí)
 * @param hotovo po puštění, s celkovým počtem
 */
export function drz(e: HTMLElement, vyber: (ev: MouseEvent) => Krok | null, hotovo?: (m: number) => void) {
  let kdy = -1e9;
  const jed = (ev: PointerEvent, krok: Krok) => {
    let m = krok(1),
      T = 0;
    if (!m) return hotovo?.(0);
    const c = document.createElement('div');
    c.className = 'drz';
    const kam = (q: MouseEvent) => {
      c.style.left = q.clientX / U.k + 'px';
      c.style.top = q.clientY / U.k + 'px';
    };
    kam(ev);
    const konec = () => {
      clearTimeout(T);
      c.remove();
      kdy = performance.now();
      removeEventListener('pointerup', pust, true);
      removeEventListener('pointercancel', konec, true);
      removeEventListener('blur', konec);
      removeEventListener('pointermove', pohyb, true);
      hotovo?.(m);
    };
    const pust = (q: PointerEvent) => void (q.button === 2 && konec());
    const pohyb = (q: PointerEvent) => (q.buttons & 2 ? kam(q) : konec());
    const dal = (ceka: number) => {
      T = window.setTimeout(() => {
        if (!e.isConnected) return konec();
        const n = krok(davka(m));
        m += n;
        if (!n || !e.isConnected) return konec();
        c.textContent = '×' + m;
        if (!c.isConnected) document.getElementById('ui')!.append(c);
        dal(Math.max(55, ceka * 0.9));
      }, ceka);
    };
    addEventListener('pointerup', pust, true);
    addEventListener('pointercancel', konec, true);
    addEventListener('blur', konec);
    addEventListener('pointermove', pohyb, true);
    // delší pauza po prvním kusu: kdo jen klikne, přesune jeden
    T = window.setTimeout(() => dal(130), 260);
  };
  e.addEventListener('pointerdown', ev => {
    if (ev.button !== 2) return;
    const k = vyber(ev);
    if (!k) return;
    kdy = 1e12;
    ev.stopPropagation();
    jed(ev, k);
  });
  // nabídka prohlížeče se objeví při stisku (Mac), nebo až po puštění (Windows): v obou případech už je hotovo
  e.addEventListener('contextmenu', ev => {
    const k = vyber(ev);
    if (!k) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
    if (performance.now() - kdy < 400) return;
    hotovo?.(k(1));
  });
}
export const DRZCSS = `.drz{position:fixed;z-index:62;pointer-events:none;transform:translate(14px,-34px);padding:3px 9px;border-radius:4px;font:17px 'Russo One';color:#211a0c;background:linear-gradient(#e0b45c,#b9853a);box-shadow:0 2px 8px #000a,inset 0 0 0 1px #ffe0a0}`;
