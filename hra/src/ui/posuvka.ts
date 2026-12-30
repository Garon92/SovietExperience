// Dlouhá řada tlačítek dole: posouvá se kolečkem i šipkami a je poznat, že za krajem ještě něco je.
import { audio } from '../audio/audio';
import { T } from './rozhovor';
import { el } from './kit';
/** Rozhýbe řadu `s`. Šipky se ukážou jen na té straně, kde je co schovaného. */
export function posuvka(s: HTMLElement) {
  const sip = (k: -1 | 1) => {
      const b = el(
        `<button class="spo ${k < 0 ? 'l' : 'p'}" hidden ${T(k < 0 ? 'Zpátky' : 'Další', 'Posouvá se i kolečkem myši.')}>${k < 0 ? '◀' : '▶'}</button>`
      );
      b.addEventListener('click', ev => {
        ev.stopPropagation();
        audio.sfx('click', { vol: 0.4 });
        s.scrollBy({ left: k * Math.max(120, s.clientWidth * 0.8), behavior: 'smooth' });
      });
      s.after(b);
      return b;
    },
    l = sip(-1),
    p = sip(1),
    obnov = () => {
      l.hidden = s.scrollLeft < 4;
      p.hidden = s.scrollLeft + s.clientWidth > s.scrollWidth - 4;
      for (const b of [l, p]) b.style.top = s.offsetTop + s.offsetHeight / 2 + 'px';
    };
  s.addEventListener('scroll', obnov, { passive: true });
  s.addEventListener(
    'wheel',
    ev => {
      if (s.scrollWidth <= s.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      s.scrollLeft += ev.deltaY;
      ev.preventDefault();
      ev.stopPropagation();
    },
    { passive: false }
  );
  new ResizeObserver(obnov).observe(s);
  new MutationObserver(obnov).observe(s, { childList: true });
  obnov();
}
