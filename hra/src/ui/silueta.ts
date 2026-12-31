// Domov, jak je vidět zdálky v noci: každý tvůj dům a v něm každé okno. Svítí tam, kde někdo bydlí, tmavé čeká. Co se
// staví, roste i tady. Kolik je doma lidí, se tak pozná dřív, než se přečte číslo.
import type { Hra } from '../game/base';
import { S, obdobi } from '../core/state';
import { hash, rng } from '../core/rng';
import { bytyPatra, jeDum, obytny } from '../world/domy';
import { bydli, LAMPA, opraveny, pokojePaland, svetloOkna } from '../game/obyvatele';
import { krokU } from '../game/uvod';
import { patraTed, rozestavene } from '../game/pristav';
import { obloha } from '../game/nebe';
import { T } from './rozhovor';
/** Okno, mezera mezi okny, patro. */
const OW = 5,
  OH = 5.4,
  KROK = 8,
  PATRO = 10;
interface Dilek {
  /** vchod, na který se dá kliknout; staveniště žádný nemá */ k: string;
  dum: string;
  cs: string;
  w: number;
  p: number;
  /** patro po patře: které okno jakou barvou, prázdné = tma */ okna: string[][];
  sviti: number;
  bytu: number;
  jde: boolean;
  /** topí se v něm */ kour: boolean;
  /** lampa u dveří */ lampa: boolean;
  sedlo: boolean;
  /** kolik pater má mít, když ještě roste */ roste?: number;
  doma: boolean;
}
/** Barvy oken: žárovka, petrolejka, televize a tvoje vlastní. */
const BARVY = ['var(--zar)', '#e08a3c', '#7db8ff', 'var(--zar2)'];
const barva = (k: string, c: Hra['c']) => {
  if (c.own.includes(k)) return BARVY[3];
  const v = svetloOkna(k, c.seed);
  return v === undefined ? BARVY[0] : v === 0x7db8ff ? BARVY[2] : BARVY[1];
};
function dilky(G: Hra): Dilek[] {
  const c = G.c,
    doma = c.base.b + '/' + c.base.sec,
    // než chytne první svíčka, je tmavé i tvoje okno
    svoje = krokU() !== 'tma',
    // druhý pokoj, kam patří palandy: tma, nebo lampa, stejně jako na domě venku
    druhy = new Map([...pokojePaland(G)].map(([p, v]) => [p.slice(0, p.lastIndexOf('/')), v])),
    L: Dilek[] = [];
  for (const k of new Set([doma, ...Object.keys(c.houses).filter(k => c.houses[k].mine || opraveny(c.houses[k]))])) {
    const [b, s] = k.split('/').map(Number),
      B = G.city.blds[b],
      h = c.houses[k];
    if (!B || !(obytny(B) || jeDum(B))) continue;
    const p = B.top?.[s] ?? B.floors;
    if (p < 1 || rozestavene(c).some(q => q.b === b)) continue;
    const okna: string[][] = [];
    let sviti = 0,
      bytu = 0,
      w = 1;
    for (let f = 0; f < p; f++) {
      const P = jeDum(B) ? (f ? [] : [1, 2]) : bytyPatra(B, s, f),
        r: string[] = [];
      for (const n of P) {
        const key = `${b}/${s}/${f}/${n}`,
          on = c.own.includes(key) ? svoje : bydli(G, key),
          v = on ? barva(key, c) : '';
        bytu++;
        if (on) sviti++;
        r.push(v, !on || !druhy.has(key) ? v : druhy.get(key) === LAMPA ? BARVY[1] : '');
      }
      w = Math.max(w, r.length);
      okna.push(r);
    }
    L.push({
      k,
      dum: String(b),
      cs: `Dům ${B.no}${B.tpl.length > 1 ? ', vchod ' + (s + 1) : ''}`,
      w: Math.max(3, w) * KROK + 5,
      p,
      okna,
      sviti,
      bytu,
      jde: opraveny(h),
      kour: !!h?.top || (k === doma && !!c.stations.kamna),
      lampa: k === doma && !!h?.el,
      sedlo: jeDum(B) || /drevak|mestan/.test(B.kind),
      doma: k === doma
    });
  }
  for (const q of rozestavene(c))
    for (let s = 0; s < q.n; s++)
      L.push({
        k: '',
        dum: 's' + q.b,
        cs: 'Staveniště',
        w: 5 * KROK + 5,
        p: Math.max(0, patraTed(q)),
        okna: [],
        sviti: 0,
        bytu: 0,
        jde: false,
        kour: false,
        lampa: false,
        sedlo: false,
        roste: q.p,
        doma: false
      });
  return L;
}
/** Rozdělí domy do řad za sebou: vpředu ten, kde bydlíš, vzadu poslední přistavěné. */
function rady(L: Dilek[]): Dilek[][] {
  const D = new Map<string, Dilek[]>();
  for (const d of L) D.set(d.dum, [...(D.get(d.dum) || []), d]);
  const W = L.reduce((a, d) => a + d.w, 0) + D.size * 16,
    n = Math.max(1, Math.min(5, Math.ceil(W / 760))),
    R: Dilek[][] = [[]];
  let w = 0;
  for (const V of D.values()) {
    const x = V.reduce((a, d) => a + d.w, 16);
    if (w + x / 2 > W / n && R.length < n) (R.push([]), (w = 0));
    R[R.length - 1].push(...V);
    w += x;
  }
  return R;
}
export function silueta(G: Hra): string {
  const R = rady(dilky(G)),
    r = rng(hash(G.c.seed + '/silueta')),
    snih = obdobi() === 0,
    sirka = (V: Dilek[]) => V.reduce((a, d, i) => a + d.w + (i && V[i - 1].dum !== d.dum ? 16 : 0), 0),
    vyska = (V: Dilek[]) => Math.max(...V.map(d => (d.roste || d.p) * PATRO + (d.sedlo ? 12 : d.roste ? 26 : 8)), 30),
    // každá další řada stojí o kus výš, aby přes tu před sebou bylo vidět
    posun = R.map((_, i) => R.slice(0, i).reduce((a, V) => a + vyska(V) * 0.62 + 6, 0)),
    H = Math.max(...R.map((V, i) => vyska(V) + posun[i])) + 34,
    // ať je země pod domy přes celý obrázek
    W = Math.max(Math.max(...R.map(sirka)) + 120, H * 4.1),
    zem = H - 12;
  let o = '';
  // ve dne je nad domy jen šedá obloha
  for (let i = 0; i < 22 && obloha() === 'moon'; i++)
    o += `<circle cx="${r.f(4, W - 4).toFixed(1)}" cy="${r.f(3, H * 0.5).toFixed(1)}" r="${r.f(0.4, 0.9).toFixed(2)}" fill="#cfe0ff" opacity="${r.f(0.12, 0.4).toFixed(2)}"/>`;
  for (let i = R.length - 1; i >= 0; i--) {
    const V = R[i],
      y0 = zem - posun[i],
      // zadní řady mizí ve tmě
      dal = i / Math.max(1, R.length),
      O: Record<string, string> = {};
    let x = (W - sirka(V)) / 2 + (i % 2 ? 14 : 0),
      tma = '',
      zdi = '',
      nad = '';
    if (i) o += `<rect x="0" y="${(y0 + 0.5).toFixed(1)}" width="${W}" height="${(zem - y0).toFixed(1)}" fill="#0b0d10" opacity=".55"/>`;
    V.forEach((d, j) => {
      if (j && V[j - 1].dum !== d.dum) x += 16;
      const v = d.p * PATRO + 4,
        y = y0 - v;
      zdi += `<g ${d.k ? `data-vchod="${d.k}" ` : ''}${T(d.cs, d.roste ? `Hotovo ${d.p} z ${d.roste} pater.` : d.jde ? '' : 'Chce to proud a topení.', d.roste ? [] : [['svítí bytů', `${d.sviti}/${d.bytu}`]])}><path d="M${x.toFixed(1)} ${y0}v${-v}${
        d.sedlo ? `l${d.w / 2} -10l${d.w / 2} 10` : `h${d.w}`
      }v${v}z" fill="${d.jde || d.doma ? '#1c1a17' : '#121110'}" stroke="#00000088"/></g>`;
      if (snih) nad += d.sedlo ? `M${x - 1} ${y}l${d.w / 2 + 1} -10.4l${d.w / 2 + 1} 10.4` : `M${x} ${y - 0.4}h${d.w}`;
      d.okna.forEach((P, f) => {
        const od = x + (d.w - P.length * KROK + KROK - OW) / 2;
        P.forEach((b, n) => {
          const q = `M${(od + n * KROK).toFixed(1)} ${(y0 - 3 - (f + 1) * PATRO + (PATRO - OH) / 2 + 3).toFixed(1)}h${OW}v${OH}h${-OW}z`;
          if (b) O[b] = (O[b] || '') + q;
          else tma += q;
        });
      });
      if (d.kour && d.sviti) {
        const kx = x + d.w * 0.7,
          ky = y - (d.sedlo ? 5 : 0);
        nad += `M${kx} ${ky}v-6`;
        o += `<path class="sik" d="M${kx} ${ky - 7}c-5 -5 5 -9 0 -15s4 -8 1 -13" style="animation-delay:-${(j * 1.7) % 6}s"/>`;
      }
      // jeřáb nad rozestavěným domem
      if (d.roste && j === V.findIndex(q => q.dum === d.dum)) {
        const t = y0 - d.roste * PATRO - 18;
        nad += `M${x - 6} ${y0}V${t}M${x - 16} ${t + 4}H${x + 52}M${x - 6} ${t - 5}L${x + 40} ${t + 4}M${x + 38} ${t + 4}v14`;
        O[BARVY[0]] = (O[BARVY[0]] || '') + `M${x - 7} ${t - 7}h2v2h-2z`;
      }
      if (d.lampa) {
        nad += `M${x - 9} ${y0}v-16h4`;
        o += `<circle cx="${x - 5}" cy="${y0 - 15}" r="13" fill="url(#silz)"/><circle cx="${x - 5}" cy="${y0 - 15}" r="1.6" fill="var(--zar2)"/>`;
      }
      x += d.w;
    });
    o += `<g opacity="${(1 - dal * 0.45).toFixed(2)}">${zdi}<path d="${tma}" fill="#090b0f"/><path d="${nad}" fill="none" stroke="${snih ? '#b9c6d8' : '#4a443a'}" stroke-width="1.3" opacity=".7"/>${Object.entries(
      O
    )
      .map(([b, d]) => `<path class="sio" d="${d}" fill="${b}"/>`)
      .join('')}</g>`;
  }
  o += `<path d="M0 ${zem}h${W}" stroke="${snih ? '#aab7c9' : '#3c372e'}" stroke-width="1.6" opacity=".6"/>`;
  // les na obou koncích, ať je znát, že dál už nic není
  let les = '';
  for (const [a, b] of [
    [2, 46],
    [W - 46, W - 2]
  ])
    for (let i = 0; i < 6; i++) {
      const x = r.f(a, b),
        v = r.f(12, 26);
      les += `M${(x - v * 0.24).toFixed(1)} ${zem}L${x.toFixed(1)} ${(zem - v).toFixed(1)}L${(x + v * 0.24).toFixed(1)} ${zem}z`;
    }
  return `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" preserveAspectRatio="xMidYMax meet"><defs><radialGradient id="silz"><stop offset="0" stop-color="#ffc774" stop-opacity=".6"/><stop offset="1" stop-color="#ffb454" stop-opacity="0"/></radialGradient></defs>${o}<path d="${les}" fill="#0c100e"/></svg>`;
}
/** Jaká je teď nad domy obloha: noc, šero, den. */
export const oblohaS = () => ({ sun: 'den', sero: 'ser' })[obloha()] || '';
/** Dá se na něj dívat, jen když je na co: bez bytu a bez města nic. */
export const maSiluetu = (G: Hra) => !!S && G.c.base.b >= 0 && !!G.city.blds[G.c.base.b];
export const SILCSS = `
.sil g[data-vchod]:hover path{stroke:var(--t1)}.sil{grid-column:1/-1;height:clamp(110px,calc(var(--vh)*90 - 510px),290px);border-radius:4px;overflow:hidden;background:linear-gradient(#0a0e15,#10141b 62%,#1a1a1c);box-shadow:inset 0 0 0 1px var(--l1),inset 0 0 60px #000a;display:block;width:100%}.sil.den{background:linear-gradient(#333c46,#4b5259 62%,#57544e)}.sil.ser{background:linear-gradient(#141b29,#2c2a35 58%,#5a3b2c)}.sil[data-t]{cursor:pointer}.gd+.sil{margin-top:12px}
.sil svg{width:100%;height:100%;display:block}.sil g>g:hover path{fill:#2b2620}
.sio{filter:drop-shadow(0 0 2.6px #ffb454aa)}.sik{fill:none;stroke:#cfc6ae;stroke-width:2.6;stroke-linecap:round;opacity:.2;stroke-dasharray:22 14;animation:sik 7s linear infinite}@keyframes sik{to{stroke-dashoffset:-72}}
@media(prefers-reduced-motion:reduce){.sik{animation:none}}
`;
