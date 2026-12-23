// Pec na portréty celého obsazení. Samotné malování je v src/render/portret/pec.ts, protože ho používá i hra.
//   /tools/kiln/portraits.html            ukáže celou sérii
//   ?still=1  čeká na window.kiln.render(id) — tak ho pohání portraits.mjs
import { pec } from '../../src/render/portret/pec';
import { CAST, IDS } from './portraits/cast';
import type { Cast } from '../../src/render/portret/odevy';
const P = pec(2)!,
  { cv, W, H } = P;
document.body.append(cv);
/** mode: 0 hotový obraz, 1 jen nasvícená plastika bez malby, 2 hliněný model. */
const render = (id: string, o: { mode?: number; head?: number[]; key?: number[] } = {}) =>
  P.render({ ...CAST[id], ...(o.head ? { head: o.head } : {}), ...(o.key ? { key: o.key } : {}) } as Cast, IDS.indexOf(id) + 1, o);
const grab = () => new Promise<Blob>(r => cv.toBlob(b => r(b!), 'image/png'));
async function shot(id: string, o = {}) {
  const t = render(id, o),
    b = await grab();
  return { t, b };
}
/** Vykreslí a uloží přes vývojový server. */
async function save(id: string, path: string, o = {}) {
  const { t, b } = await shot(id, o);
  await fetch('/save?path=' + path, { method: 'POST', body: b });
  return t;
}
async function sheet(list: [string, any][], path: string, cols = 5, k = 1) {
  const c = document.createElement('canvas'),
    rows = Math.ceil(list.length / cols);
  c.width = cols * W * k;
  c.height = rows * H * k;
  const x = c.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  const T: string[] = [];
  for (let i = 0; i < list.length; i++) {
    const { t, b } = await shot(...list[i]);
    T.push(list[i][0] + ' ' + t);
    x.drawImage(await createImageBitmap(b), (i % cols) * W * k, Math.floor(i / cols) * H * k, W * k, H * k);
  }
  const b = await new Promise<Blob>(r => c.toBlob(b => r(b!), /png$/.test(path) ? 'image/png' : 'image/jpeg', 0.92));
  await fetch('/save?path=' + path, { method: 'POST', body: b });
  return T.join('  ');
}
// atlas po jednom kusu, ať je vidět postup a žádné volání netrvá dlouho
let at: CanvasRenderingContext2D;
function atlas(n: number, cols: number) {
  const c = document.createElement('canvas');
  c.width = cols * W;
  c.height = Math.ceil(n / cols) * H;
  at = c.getContext('2d')!;
  at.fillStyle = '#0b0d10';
  at.fillRect(0, 0, c.width, c.height);
}
async function put(id: string, i: number, cols: number) {
  const { t, b } = await shot(id);
  at.drawImage(await createImageBitmap(b), (i % cols) * W, Math.floor(i / cols) * H);
  return t;
}
async function done(path: string) {
  const b = await new Promise<Blob>(r => at.canvas.toBlob(b => r(b!), 'image/png'));
  await fetch('/save?path=' + path, { method: 'POST', body: b });
  return { w: W, h: H };
}
(window as any).kiln = {
  render,
  save,
  sheet,
  atlas,
  put,
  done,
  IDS,
  W,
  H,
  warm: (ids: string[]) => {
    for (const i of ids) P.chystej(CAST[i]);
  }
};
if (!new URLSearchParams(location.search).has('still'))
  (async () => {
    for (const id of IDS) {
      const { b } = await shot(id),
        i = new Image();
      i.src = URL.createObjectURL(b);
      document.body.append(i);
      await new Promise(r => setTimeout(r, 30));
    }
    cv.remove();
  })();
(window as any).ok = 1;
