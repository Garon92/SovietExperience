// Pec na ikony předmětů. Spouští ji tools/kiln/items.mjs (řízený Chrome); stránka sama jen vystaví window.K.
import * as THREE from 'three';
import { Kiln } from './items/pt';
import { I, IDS } from './items/reg';
import { jakost } from './items/jakost';
import './items/vse'; // seznam píše items.mjs podle toho, co ve složce je

const FF = '/node_modules/@fontsource/',
  fonts: [string, string, string, number][] = [];
for (const [fam, dir, ws] of [
  ['Russo One', 'russo-one', [400]],
  ['Oswald', 'oswald', [400, 500, 600, 700]],
  ['PT Sans Narrow', 'pt-sans-narrow', [400, 700]],
  ['PT Mono', 'pt-mono', [400]]
] as const)
  for (const w of ws)
    for (const s of ['cyrillic', 'latin'])
      fonts.push([
        fam,
        `${FF}${dir}/files/${dir}-${s}-${w}-normal.woff2`,
        s === 'latin' ? 'U+0000-00FF,U+2013-2026' : 'U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116',
        w
      ]);
let kiln: Kiln;
const post = (p: string, b: Blob) => fetch('/save?path=' + p, { method: 'POST', body: b });
const png = (d: ImageData) =>
  new Promise<Blob>(ok => {
    const c = document.createElement('canvas');
    c.width = d.width;
    c.height = d.height;
    c.getContext('2d')!.putImageData(d, 0, 0);
    c.toBlob(b => ok(b!), 'image/png');
  });
async function boot() {
  await Promise.all(
    fonts.map(async ([f, u, r, w]) => {
      const x = new FontFace(f, `url(${u})`, { unicodeRange: r, weight: String(w) });
      (document as any).fonts.add(await x.load());
    })
  );
  kiln = new Kiln(192, 4);
}
const ready = boot();
/** Vypálí jeden předmět, uloží dlaždici (a na přání velký náhled). */
async function fire(id: string, o: { spp?: number; big?: boolean; q?: number } = {}) {
  await ready;
  const t = performance.now(),
    it = I[id](),
    tb = performance.now() - t,
    kam = o.q == null ? id : `q${o.q}/${id}`;
  if (o.q != null) jakost(it.g, o.q);
  const r = kiln.render(it.g, it.v, Math.round((o.spp ?? 28) * ((it.v as any).q ?? 1)), o.big);
  await post(`.tmp/items/cells/${kam}.png`, await png(r.cell));
  if (r.big) await post(`.tmp/items/big/${id}.png`, await png(r.big));
  return `${id} ${r.tris}△ stavba ${tb | 0} ms, BVH ${r.ms[0]}, světlo ${r.ms[1]}, malba ${r.ms[2]}`;
}
(window as any).K = { fire, ids: IDS, I, THREE, kiln: () => kiln, have: () => Object.keys(I), ready };
