// Okénko „odkud to brát“: co tady nevzniká, to se vozí. Kolik dá zdejší trh a jak si to nechat vozit pořád.
import { audio } from '../audio/audio';
import { S, it } from '../core/state';
import { mn } from '../core/rod';
import { jeMale, misto, odVlaku } from '../data/mista';
import type { Zbozi } from '../data/zbozi';
import { dennePribude, kdeMaji, zatimNe } from '../game/odjinud';
import { autaTu, ks, naSklade } from '../game/obchod';
import { mujSklad } from '../game/dvory';
import * as D from '../game/doprava';
import { naVlaku } from '../game/souprava';
import { im, ic } from './kit';
import type { Ui } from './ui';

export const ODJCSS = `.odkb{width:100%;margin:6px 0;justify-content:center;gap:8px}.odkb .im{width:26px;height:26px}.odj{width:min(520px,calc(var(--vw)*92))}.odj h2{display:flex;gap:10px;align-items:center;margin:0 34px 4px 0}.odj h2 .im{width:38px;height:38px;flex:none}.odj>p{font:16px 'PT Mono';color:var(--t2);margin:0 0 10px}.odj .cty{display:grid;grid-template-columns:34px 1fr auto;gap:4px 10px;align-items:center;padding:11px 12px;margin-top:8px}.odj .cty>.i{font-size:26px;color:var(--zar)}.odj .cty b{font:400 17px 'Russo One';color:var(--t1)}.odj .cty p{grid-column:2;margin:0;font:15px 'PT Mono';color:var(--t2)}.odj .cty .bt{grid-column:3;grid-row:1/3}`;
/** Co má trasa vozit zpátky, když se k ní hráč dostal odsud. Platí, jen dokud je otevřená ta mapa. */
export const vozit: { z: string; w: Element | null } = { z: '', w: null };
export function odjinudOkno(ui: Ui, z: Zbozi) {
  // trasa vyjíždí z města, ve kterém hráč je, a vozit do skladu jde jen tam, kde nějaký má
  const tu = odVlaku(S.city),
    m = kdeMaji(z, tu),
    lezi = naSklade(z.i),
    den = dennePribude(z),
    trh = !jeMale(S.city) && !naVlaku(),
    auto = autaTu().some(a => a.st > 0),
    jinde = !auto && (S.auta || []).some(a => a.st > 0 && !a.trasa),
    jezdi = mujSklad(tu) && !jeMale(tu) && !naVlaku(),
    e = ui.win(
      'odjinud',
      `<h2>${im(z.i)}${it(z.i).cs}</h2><p>${zatimNe(z.i) ? 'Tady to půjde taky, napřed to chce výzkum. Do té doby se to vozí.' : `Na dvoře to tady nevyrobíš. Nejvíc toho mají: ${z.kde}.`}</p>${
        trh
          ? `<div class="cty pp">${ic('scales')}<b>Zdejší trh</b><p>Leží tam ${ks(lezi)} ks, za den přibude asi ${ks(Math.max(den, 0.6) + 0.5)}.${den < 12 ? ' Pro stroje je to málo.' : ''}</p></div>`
          : ''
      }<div class="cty pp">${ic('karavana')}<b>${jezdi ? 'Stálá trasa' : 'Cesta'}</b><p>${
        !m
          ? 'Teď nikde poblíž nemají dost. Zkus to za pár dní.'
          : (jezdi ? 'Vozí se to samo a rovnou do skladu ke strojům. ' : 'Dojeď pro to a přivez plné auto. ') +
            `Nejblíž toho mají dost: ${misto(m.id)!.cs}, ${mn(Math.round(m.km), 'kilometr', 'kilometry', 'kilometrů')}.` +
            (auto || naVlaku() ? '' : jinde ? ' Auto ale teď stojí jinde.' : ' Chce to auto: koupíš ho na autoplacu, nebo spravíš vrak.')
      }</p>${m ? `<button class="bt g" data-map>${ic('map')}Na mapě</button>` : ''}</div>`,
      { cls: 'odj' }
    );
  e.addEventListener('click', ev => {
    if (!(ev.target as HTMLElement).closest('[data-map]') || !m) return;
    ev.stopPropagation();
    audio.sfx('click');
    // na trasu se musí vybrat vůz: mapa sama by nabídla cestu pěšky, když v něm zrovna není palivo
    const vuz = jezdi ? autaTu().find(a => a.st > 0 && !D.planCesty(ui.G, m.id, a).ne) : undefined;
    ui.map('zeme', m.id, undefined, vuz?.id);
    if (vuz) {
      vozit.z = z.id;
      vozit.w = (ui as any).wn.firstElementChild;
      ui.toast('Klikni na Trasa, zboží už je vybrané', 'karavana', 1);
    }
  });
}
