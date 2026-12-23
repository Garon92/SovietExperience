// Společné věci pro kreslené návrhy obrazovek (do plánu). Používají stejná písma, materiály a obrázky jako hra.
import { CSS, textures } from '../../src/ui/css';
import { FONTS, ic, im, asset } from '../../src/ui/kit';
import { ORDER } from '../../src/data/items';
export const host = document.getElementById('ui')!;
export const NOVE: Record<string, string> = {
  obili: '/.tmp/items/big/obili.png',
  sul: '/.tmp/items/big/sul.png',
  ropa: '/.tmp/items/big/ropa.png',
  bavlna: '/.tmp/items/big/bavlna.png'
};
/** Obrázek věci ze hry, nebo zboží, které v atlasu ještě není. */
export const vec = (id: string) =>
  NOVE[id] ? `<div class="im" style="background:url(${NOVE[id]}) center/contain no-repeat"></div>` : ORDER.includes(id) ? im(id) : '';
export const it = (id: string, px = 54, st = '', x = '') => `<div class="it ${x}" style="width:${px}px;height:${px}px;${st}">${vec(id)}</div>`;
export const NAVRH = `<div style="position:absolute;right:14px;bottom:10px;z-index:50;font:14px 'PT Mono';letter-spacing:.12em;color:#f1e2b088;text-shadow:0 1px 3px #000">NÁVRH</div>`;
export async function styl(extra = '') {
  const st = document.createElement('style');
  st.textContent = FONTS + CSS + extra;
  document.head.append(st);
  textures();
  const r = document.documentElement.style;
  r.setProperty('--items', `url(${asset('items.webp')})`);
  r.setProperty('--por', `url(${asset('portraits.webp')})`);
  await Promise.all(
    ['15px "Russo One"', '15px "PT Mono"', '15px "PT Sans Narrow"', '700 15px "PT Sans Narrow"'].map(f => document.fonts.load(f, 'Ažščř'))
  );
}
export const ZB: [string, string, string][] = [
  ['obili', 'Obilí', 'obili'],
  ['ryby', 'Ryby', 'sproty'],
  ['sul', 'Sůl', 'sul'],
  ['caj', 'Čaj', 'caj'],
  ['uhli', 'Uhlí', 'uhli'],
  ['ropa', 'Ropa', 'ropa'],
  ['kov', 'Ocel', 'ocel'],
  ['drevo', 'Dřevo', 'prkna'],
  ['bavlna', 'Bavlna', 'bavlna'],
  ['leky', 'Léky', 'lekarnicka'],
  ['elektro', 'Elektronika', 'elektronka'],
  ['naboje', 'Náboje', 'naboje762']
];
export { ic };
