// Stará nádražní budova: v okénku nikdo není, ale někdo na mříž přivázal karton, kde se odbavuje dnes.
import type { Ui, Mk } from './ui';
import { ic } from './kit';
import { audio } from '../audio/audio';
import { jmenoCasti, kMestu } from '../data/mista';
import { S } from '../core/state';
import { dlazdiceVeci } from '../world/interior';
import { kartonKasy, uCekarny, zajizdi } from '../game/nadrazi';
import { dojdi } from '../game/misto';
import type { Hra } from '../game/base';

/** Karton v okénku: přečte se kliknutím a rovnou se podle něj dá jít. */
export function znackyKasy(ui: Ui, L: Mk[]): Mk[] {
  const G = ui.G as unknown as Hra,
    F = G.floor,
    p = F?.puts.find(p => p.k === 'pokladna' && p.txt);
  if (!F || !p || !G.visRooms.has(p.room) || Math.hypot(p.x - G.me.x, p.z - G.me.z) > 12) return L;
  L.push({
    k: 'karton',
    p: [p.x, F.y + 2.4, p.z],
    ic: 'train',
    c: 'e l',
    l: 'Karton na mříži',
    f: r => G.act(dlazdiceVeci(p), true, () => karton(ui, [p.x, F.y + 1.6, p.z]), r)
  });
  return L;
}
function karton(ui: Ui, kde: [number, number, number]) {
  const G = ui.G as unknown as Hra,
    tady = !!uCekarny(G.city),
    tx = tady
      ? zajizdi()
        ? 'Kasa zavřená. Vlaky staví u čekárny na kraji města.'
        : 'Kasa zavřená. Ptejte se v čekárně na kraji města.'
      : kartonKasy(G.city, G.floor!.b) === 'ТАМ'
        ? `Kasa zavřená. Vlaky staví jinde: ${jmenoCasti(kMestu(S.city))}.`
        : 'Kasa zavřená. Do odvolání.';
  audio.sfx('paper');
  const e = ui.popAt(
    kde,
    `<h3>${ic('train')}Psáno rukou</h3><div class="pp" style="padding:12px 14px;max-width:300px"><div class="mono" style="font-size:16px;line-height:1.4">${tx}</div>${
      tady ? `<button class="bt" style="margin-top:11px;width:100%">${ic('boots')}Dojít tam</button>` : ''
    }</div>`,
    'karton'
  );
  e.querySelector('button')?.addEventListener('click', ev => {
    ev.stopPropagation();
    audio.sfx('click');
    ui.close();
    dojdi(G, 'nadrazi');
  });
}
