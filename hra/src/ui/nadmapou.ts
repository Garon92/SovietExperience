// Okno nad mapou: dokud je otevřené, mapa pod ním nereaguje. Každé jen jednou a po zavření je vidět zase mapa.
import type { Ui } from './ui';
import { audio } from '../audio/audio';
import { el } from './kit';

export const NADMCSS = `
.nadm{position:absolute;inset:0;z-index:6;background:#05070a8c;pointer-events:auto;cursor:default;touch-action:pan-y}
`;
/** Položí okno `w` nad mapu v `host`. Vrátí, čím se zavře; `mimo` řekne, jestli ho smí zavřít i klik vedle. */
export function nadMapou(ui: Ui, host: HTMLElement, w: HTMLElement, hotovo: () => void, mimo: () => boolean = () => true): () => void {
  const zpet0 = ui.zpet,
    klav0 = ui.klav,
    clona = el('<div class="nadm"></div>'),
    // myš, Tab ani čtečka se k mapě pod oknem nedostanou
    pod = [...host.children].filter((e): e is HTMLElement => e instanceof HTMLElement && !e.inert),
    zavri = () => {
      if (!clona.isConnected) return;
      for (const e of pod) e.inert = false;
      ui.zpet = zpet0;
      ui.klav = klav0;
      clona.remove();
      hotovo();
    };
  host.querySelector(':scope > .nadm')?.remove();
  for (const e of pod) e.inert = true;
  clona.append(w);
  host.append(clona);
  for (const u of ['pointerdown', 'pointermove', 'pointerup', 'wheel', 'dblclick'] as const)
    clona.addEventListener(u, ev => ev.stopPropagation(), { passive: true });
  clona.addEventListener('click', ev => {
    ev.stopPropagation();
    if (ev.target === clona && mimo()) (audio.sfx('close', { vol: 0.5 }), zavri());
  });
  ui.zpet = () => (audio.sfx('close', { vol: 0.5 }), zavri(), true);
  ui.klav = () => false;
  return zavri;
}
