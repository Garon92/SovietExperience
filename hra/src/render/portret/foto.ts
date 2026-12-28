// Fotka do pasu: poskládaný obličej se vyvolá na pozadí a vrátí se jako malý obrázek, který se ukládá s hrou.
import { pec, Pec } from './pec';
import { Podoba, sloz } from './slozit';
let P: Pec | null | undefined,
  cislo = 0,
  S = 2,
  klid: any = 0;
const cache = new Map<string, string>(),
  nap = (ms: number) => new Promise(r => setTimeout(r, ms));
/** Vyvolá fotku. null = mezitím přišla novější, nebo prohlížeč neumí WebGL2. `klidne`: hra vedle běží, fotka se vyvolává po kouscích. */
export async function vyfot(t: Podoba, w = 240, h = 300, klidne = false): Promise<string | null> {
  const k = JSON.stringify(t) + w,
    c = cache.get(k),
    me = ++cislo;
  if (c) return c;
  clearTimeout(klid);
  if (P === undefined) P = pec(S);
  if (!P) return null;
  const cast = sloz(t);
  P.chystej(cast);
  for (let i = 0; i < 200 && !P.hotovo(cast); i++) {
    await nap(16);
    if (me !== cislo || !P) return null;
  }
  await nap(0);
  if (me !== cislo || !P) return null;
  const ms = klidne ? 0 : P.render(cast, 7);
  if (klidne && !(await P.klidne(cast, 7, () => me === cislo && !!P))) return null;
  if (!P) return null;
  const o = document.createElement('canvas');
  o.width = w;
  o.height = h;
  const x = o.getContext('2d')!;
  x.imageSmoothingQuality = 'high';
  x.drawImage(P.cv, 0, 0, w, h);
  const u = o.toDataURL('image/webp', 0.82);
  cache.set(k, u);
  if (cache.size > 60) cache.delete(cache.keys().next().value!);
  // slabá grafika: příště bez dvojnásobného rozlišení
  if (ms > 1500 && S > 1) {
    P.konec();
    P = undefined;
    S = 1;
  }
  klid = setTimeout(zavri, 90000);
  return u;
}
/** Uvolní paměť grafiky, když už se nefotí. */
export function zavri() {
  P?.konec();
  P = undefined;
}
