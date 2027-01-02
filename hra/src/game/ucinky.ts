// Účinky na čas: přidat, zrušit, odtikat. Seznam je v data/ucinky.ts, čísla se přičítají v mod().
import { S, ucin, clamp, dnes, maxHp, pouzij, St, it, um } from '../core/state';
import { UCINKY } from '../data/ucinky';
import type { UI } from './game';
/** Co se chytí z jídla, vody, zimy a od lidí. */
export const NEMOCI = ['nakaza', 'otrava', 'nachlaz'];
/** Karanténa: na koho nemoci nemůžou, na toho nemůžou odnikud. Totéž pravidlo platí pro předpověď i pro samotné jídlo. */
export const chranen = (id: string) => NEMOCI.includes(id) && um('lecNakaza');
/** Přidá účinek na počet herních minut. Stejný účinek se jen prodlouží. */
export function dejUc(id: string, min: number, n?: number) {
  if (!UCINKY[id]) return false;
  if (chranen(id)) return false;
  // po čemkoliv, co se motá v hlavě, už dnes další láhev neláká
  if (id === 'opily' && !dnes('pil')) pouzij('pil');
  const u = S.uc.find(x => x.id === id);
  if (u) {
    u.do = Math.max(u.do, S.t + min);
    if (n) u.n = Math.max(u.n || 1, n);
    return false;
  }
  S.uc.push({ id, do: S.t + min, ...(n ? { n } : {}) });
  return true;
}
export const zrusUc = (id: string) => {
  const k = S.uc.length;
  S.uc = S.uc.filter(u => u.id !== id);
  return S.uc.length < k;
};
/** Zapne nebo zhasne světlo v ruce. Kdo si opravdu posvítí, toho strach pustí hned, jako u svíčky. */
export const rozsvit = (on: boolean) => {
  S.torch = on;
  if (on) zrusUc('tma');
};
/** Co všechno věc vyléčí. Vrátí jména toho, co zmizelo. */
export function vylec(s: St): string[] {
  const o: string[] = [];
  for (const u of [...S.uc])
    if (UCINKY[u.id]?.lek?.includes(s.i) && zrusUc(u.id)) {
      o.push(UCINKY[u.id].cs);
      if (u.id === 'krvaci' && it(s).hp) continue;
    }
  return o;
}
/** Kolik zdraví vezmou krvácení a nemoci za příštích `min` minut, když je nikdo neošetří. `samo` = kolik za hodinu tělo zvládne zahojit. */
export function ztrataUc(min: number, samo = 0): number {
  const L = S.uc.map(u => [Math.min(u.do - S.t, min), -(UCINKY[u.id]?.hp || 0)] as const).filter(([d, h]) => d > 0 && h > 0),
    hr = [...new Set(L.map(l => l[0]))].sort((a, b) => a - b);
  let od = 0,
    v = 0;
  for (const d of hr) {
    const h = L.reduce((a, l) => a + (l[0] >= d ? l[1] : 0), 0);
    v += (Math.max(0, h - samo) * (d - od)) / 60;
    od = d;
  }
  return v;
}
/** O kolik se za posledních `min` minut změnilo zdraví jen kvůli krvácení a nemocem; ubylo = záporné. */
export const ucHp = (min: number): number =>
  S.uc.reduce((d, u) => d + ((UCINKY[u.id]?.hp || 0) * Math.min(min, Math.max(0, u.do - (S.t - min)))) / 60, 0);
/** Běh času: krvácení a nemoci berou zdraví, prošlé účinky zmizí a ohlásí se. Vrátí, kolik zdraví ubylo. */
export function ucTik(min: number, ui: UI): number {
  const d = ucHp(min);
  prosle(ui);
  if (d < 0) S.hp = clamp(S.hp + d, 0, maxHp());
  return -d;
}
/** Co už mělo skončit, skončí. Po cestě se volá samo o sobě, spotřebu na cestě počítá cesta. */
export function prosle(ui: UI) {
  const pryc = S.uc.filter(u => u.do <= S.t);
  if (pryc.length) {
    S.uc = S.uc.filter(u => u.do > S.t);
    for (const u of pryc) {
      const q = UCINKY[u.id];
      if (!q) continue;
      // kocovina začala, když vyprchalo pití, ne až když si toho hra po cestě všimla
      if (u.id === 'opily' && u.do + 420 > S.t) dejUc('kocovina', u.do + 420 - S.t);
      ui.toast('Už nepůsobí: ' + q.cs.toLowerCase(), q.ic, q.dob ? undefined : 1);
    }
  }
}
export { ucin };
