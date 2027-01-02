// Třetí krok: první dva předvedl parťák, třetí si vymyslí hráč. Zůstane jim napořád.
import type { Ui } from './ui';
import type { Crew } from '../core/state';
import { domluv, KROKY, type Krok } from '../game/krok';
import { jeMuj } from '../game/parta';
import { ic } from './kit';

export function krokOkno(ui: Ui, q: Crew) {
  const G = ui.G,
    u = G.units.find(u => u.crew === q);
  // mezitím mohl odejít nebo přijít někdo další: nic se neztratí, zeptá se zase příště
  if (!u || q.krok || G.mode !== 'volno' || G.lock || ui.cur || !jeMuj(q)) return;
  const e = ui.popAt(
    [u.px, u.y + 1.9, u.pz],
    `<h3>${ic('note')}${q.name.split(' ')[0]}</h3><p style="margin:0 0 8px">„Dva kroky znáš. Třetí je tvůj.“</p><div class="op">${(
      Object.keys(KROKY) as Krok[]
    )
      .map(k => `<button class="bt" data-k="${k}">${ic(KROKY[k][1])}${KROKY[k][0]}</button>`)
      .join('')}</div>`,
    'nad'
  );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const k = (ev.target as HTMLElement).closest<HTMLElement>('[data-k]')?.dataset.k as Krok | undefined;
    if (!k) return;
    ui.close();
    domluv(G as any, q, k);
    ui.toast('Tenhle krok už je váš', 'note', 1);
  });
}
