// Okénko u dětské rakety: vlézt do ní, nebo na ni pověsit řetěz, který ukazuje signály z velínu.
import type { Ui } from './ui';
import { it } from '../core/state';
import { ic, im } from './kit';
import { T } from './rozhovor';
import type { Hra } from '../game/base';
import type { Prop } from '../world/estate';
import { rozpis } from '../game/koleje';
import { CENA_RETEZU, chceRetez, povesRetez } from '../game/retez';
import { sedniDoRakety } from '../game/venku';
import { prace } from './zastavka';

export function retezOkno(ui: Ui, i: number) {
  const G = ui.G as unknown as Hra,
    p = G.city.props[i] as Prop;
  if (!p || p.off || !chceRetez(p)) return;
  const jde = G.can(CENA_RETEZU),
    e = ui.popAt(
      [p.x, 3, p.z],
      `<h3>${ic('bulb')}Světelný řetěz</h3><div class="pp zsp"><div class="m">${rozpis(CENA_RETEZU)
        .map(
          ([q, n, ma]) =>
            `<span class="${ma < n ? 'z' : ''}" ${T(it(q).cs, '', [
              ['potřeba', n],
              ['po ruce', ma]
            ])}>${im(q)}${ma}/${n}</span>`
        )
        .join('')}</div><p>Šest pásů od země po špičku. Každý svítí, když svítí jeden signál z velínu.</p></div><button class="bt ${
        jde ? 'g' : ''
      }" data-r ${jde ? '' : 'disabled'} ${T('Pověsit řetěz', 'Dole je červený signál, pak žlutý, zelený, modrý, bílý a ve špičce fialový.', [], 'Svítí, jen když je doma proud.')}>${ic(
        'bulb'
      )}Pověsit</button><button class="bt" data-v ${T('Vlézt do rakety', 'Na chvíli zapomeneš, kde jsi.')}>${ic('houpacka')}Vlézt do rakety</button>`,
      'linka'
    );
  e.querySelector('[data-r]')?.addEventListener('click', async ev => {
    ev.stopPropagation();
    if ((ev.currentTarget as HTMLButtonElement).disabled) return;
    ui.close();
    if (!(await prace(ui, 2200, 'Věším žárovky', 'build', 40))) return;
    if (G.mode !== 'volno') return;
    if (!povesRetez(G, p)) return ui.toast('Chybí materiál', 'bulb', -1);
    ui.toast('Raketa ukazuje signály z velínu', 'bulb', 1);
    ui.hud();
    G.save();
  });
  e.querySelector('[data-v]')?.addEventListener('click', ev => {
    ev.stopPropagation();
    ui.close();
    void sedniDoRakety(G, i);
  });
}
