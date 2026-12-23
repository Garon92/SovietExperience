// Návrhy obrazovek do plánu: /tools/navrh/navrh.html?co=<jméno>. Fotí je tools/navrh/navrh.mjs.
import { styl } from './spol';
import { svaz } from './svaz';
import { trh } from './trh';
import { pas } from './pas';
import { vyvoj } from './vyvoj';
import { kraft } from './kraft';
import { propojeni } from './propojeni';
import { cas } from './cas';
import { ceny } from './ceny';
import { petiletka } from './petiletka';
import { lide } from './lide';
const CO: Record<string, () => Promise<void>> = { svaz: () => svaz(), trh, pas, vyvoj, kraft, propojeni, cas, ceny, petiletka, lide };
await styl();
try {
  await CO[new URLSearchParams(location.search).get('co') || 'svaz']();
  await new Promise(r => setTimeout(r, 400));
  (window as any).hotovo = 1;
} catch (e) {
  console.error('NÁVRH SPADL', (e as Error).stack);
  (window as any).hotovo = 2;
}
