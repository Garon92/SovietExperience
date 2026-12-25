// Svaz v noci: rozsvícená města, kraje, koleje, trasy a karavany nad skutečným terénem. Karta cesty a cesta sama.
import { domovMesto } from '../game/svet';
import { mn } from '../core/rod';
import type { Ui } from './ui';
import type { WorldMap } from '../map/worldmap';
import { createWorldMap, project } from '../map/worldmap';
import M from '../../assets/ussr.json';
import KR from '../../assets/kraje.json';
import { S, it, has, dayN, stat, clamp, obdobi, OBDOBI, um, mod, cityS, sviti } from '../core/state';
import { mujSklad, skladV } from '../game/dvory';
import { ST5, HLAVNI } from '../data/moc';
import { zijeProblem, hodnost } from '../game/moc';
import { hash, rng, R } from '../core/rng';
import { CITIES, MESTO } from '../data/cities';
import { KRAJE, KRAJ } from '../data/kraje';
import { misto, okoli, jeMale, DRUH, Male, kMestu, obecM } from '../data/mista';
import { ITEMS } from '../data/items';
import { AUT } from '../data/auta';
import { ZBOZI, ZB } from '../data/zbozi';
import { ic, el, im, dni, obr as rozmer } from './kit';
import { IC } from './icons.gen';
import { audio } from '../audio/audio';
import { T } from './rozhovor';
import * as D from '../game/doprava';
import * as O from '../game/obchod';
import * as TR from '../game/trasy';
import { cestuj, zna } from '../game/cestuj';
import { prepadeni, porucha, ledPraskl } from '../game/prepad';
import { vyber, naCeste } from '../game/rezie';
import { prihoda } from './prihoda';
import { svaz, cz } from '../game/obchod';
import { N as NM } from '../game/svaz';

export const MAPCSS = `
.mv{position:absolute;inset:0;pointer-events:none;overflow:hidden}.krj{position:absolute;left:0;top:0;text-align:center;white-space:nowrap;color:#b9c4d8;text-shadow:0 0 9px #000,0 0 4px #000,0 1px 2px #000;will-change:transform}
.krj>div{transform:translate(-50%,-50%);display:inline-block;pointer-events:auto;cursor:help}.krj b{display:block;font:400 14px 'Russo One';letter-spacing:.16em}.krj .r{display:flex;gap:2px;justify-content:center}.krj .r i{display:block;width:30px;height:30px;filter:drop-shadow(0 2px 3px #000)}.krj.on{color:#f1e0a8}
.rdo{display:block;width:34px;height:34px}.rdo .im{width:100%;height:100%}.mzb{position:absolute;left:14px;bottom:calc(14px + var(--sb));display:flex;gap:4px;padding:7px;border-radius:4px}.mzb button{width:42px;height:42px;border-radius:3px;background:#0f120cbb;box-shadow:inset 0 0 0 1px #4a5040;padding:3px}.mzb button.on{background:#5c4a1c;box-shadow:inset 0 0 0 1.5px #e2c26a}.mzb button .im{width:36px;height:36px}
.mtr{position:absolute;left:14px;top:calc(92px + var(--st));width:270px;max-height:52vh;overflow:auto;border-radius:4px;padding:10px 12px;color:#d8caa0}.mtr h3{display:flex;gap:7px;align-items:center;font-size:16px;margin:0 0 4px}.mtr .ta{display:grid;grid-template-columns:26px 1fr auto;gap:2px 8px;align-items:center;padding:7px 2px;border-top:1px solid #6b6a4e55;cursor:pointer}.mtr .ta svg{font-size:21px;color:#e2c26a}.mtr .ta b{font:400 14px 'Russo One'}.mtr .ta small{grid-column:2/-1;font:14px 'PT Mono';color:#a99c74}.mtr .ta u{text-decoration:none;font:15px 'PT Mono'}.mtr .ta u.z{color:#ff9a7a}.mtr .ta u.d{color:#b9d77a}.mtr h3 small{margin-left:auto;font:14px 'PT Mono';color:#a99c74;display:flex;gap:4px;align-items:center}.mtr .ta.on{background:#ffffff0d}.mtr .tad{grid-column:1/-1;display:grid;gap:5px;padding:8px 2px 4px}.mtr .tad small{grid-column:auto;line-height:1.25}.mtr .tad p{display:flex;justify-content:space-between;margin:0;font:13px 'PT Mono';color:#a99c74}.mtr .tap{height:4px;border-radius:2px;background:#6b6a4e;margin:9px 12px 5px;position:relative}.mtr .tap i{position:absolute;top:-9px;margin-left:-11px;width:22px;height:22px;border-radius:50%;background:#ffcf7a;display:grid;place-items:center}.mtr .tap svg{font-size:13px!important;color:#1c1306!important}.mtr .tad div:last-child{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:3px}.mtr .tad .bt{min-height:34px;padding:3px 6px;font-size:13px}
.cesp{position:absolute;right:14px;bottom:calc(14px + var(--sb));width:372px;max-height:calc(100vh - 100px);overflow:auto;padding:14px 16px;border-radius:4px;pointer-events:auto}.cesp h3{font-size:23px;display:flex;align-items:center;gap:9px;margin:0}.cesp .pod{font:15px 'PT Mono';color:#5b4a26;margin:2px 0 9px;display:flex;gap:4px 12px;flex-wrap:wrap}.cesp .pod span{display:inline-flex;gap:5px;align-items:center}
.cesp .cim{display:flex;gap:5px;overflow-x:auto;padding-bottom:3px;margin-bottom:8px}.cesp .cim button{flex:0 0 auto;min-width:74px;height:62px;border-radius:3px;background:#2a2113;color:#d9c58e;font:400 13px 'Russo One';display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 7px;box-shadow:inset 0 0 0 1px #6b572f}.cesp .cim button svg{font-size:23px}.cesp .cim button small{font:13px 'PT Mono';color:#a8986a}.cesp .cim button.on{background:linear-gradient(#c9ae5a,#8e7430);color:#1f1606}.cesp .cim button.on small{color:#3a2c0c}.cesp .cim button.ne{opacity:.5}
.cesp .uk{display:grid;grid-template-columns:1fr 1fr;gap:5px 14px;margin:4px 0 9px}.cesp .uk div{display:flex;gap:7px;align-items:center;font:16px 'PT Mono';color:#2c200c;border-bottom:1px solid #6b572f55;padding:4px 0;cursor:help}.cesp .uk svg{font-size:20px;color:#6b4d1e;flex:none}.cesp .uk .z{color:#a02a14}.cesp .uk .z svg{color:#a02a14}.cesp .uk b{font:inherit;margin-left:auto}
.cesp .dok{width:100%;margin:0 0 8px;color:#ffe2b0}
.cesp .zb{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 9px}.cesp .zb span{display:inline-flex;align-items:center;gap:4px;padding:2px 7px 2px 3px;background:#2a211322;box-shadow:inset 0 0 0 1px #6b572f77;border-radius:3px;font:15px 'PT Mono';color:#2c200c;cursor:help}.cesp .zb .im{width:26px;height:26px}.cesp .zb .d{color:#3f5a18}.cesp .zb .z{color:#8a2a14}.cesp .bts{display:flex;gap:8px}.cesp .bts .bt{flex:1}
.cesp .neb{background:#7a2412;color:#ffe2cf;border-radius:3px;padding:8px 10px;font:16px 'PT Sans Narrow';margin-bottom:9px;display:flex;gap:8px;align-items:center}.cesp .kol{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:9px;font:15px 'PT Mono';color:#2c200c}.cesp .kol span{display:inline-flex;align-items:center;gap:4px}.cesp .kol .im{width:28px;height:28px}.cesp .kol .z{color:#a02a14}
.jed{position:absolute;left:50%;top:calc(16px + var(--st));transform:translateX(-50%);display:flex;gap:16px;align-items:center;padding:9px 18px;border-radius:4px;font:17px 'PT Mono';color:#e9dcb0}.jed svg{font-size:22px;color:#e2c26a}.jed b{font:400 18px 'Russo One'}
.hlm{position:relative;display:flex;align-items:center}.hlm>.i{position:absolute;left:8px;font-size:17px;color:#6b572f;pointer-events:none}.hlm input{width:150px;height:100%;min-height:33px;padding:0 8px 0 30px;border:0;border-radius:3px;background:#1a1b14e6;box-shadow:inset 0 0 0 1px #6b572f;color:#e9dcb0;font:15px 'PT Mono';outline:0}.hlm input:focus{box-shadow:inset 0 0 0 1px #d9a441}.hlv{position:absolute;left:0;top:calc(100% + 5px);width:300px;border-radius:4px;overflow:hidden;box-shadow:0 6px 20px #000b;z-index:3}.hlv button{display:grid;grid-template-columns:22px 1fr auto;gap:8px;align-items:center;width:100%;padding:7px 10px;background:#1b1d16f2;border-top:1px solid #6b6a4e44;color:#e9dcb0;font:16px 'PT Mono';text-align:left}.hlv button:hover,.hlv button.on{background:#3a3a26}.hlv small{color:#b3a67f;font-size:14px;white-space:nowrap}.hlv .i{color:#d9b45a}.hlv p{padding:8px 10px;background:#1b1d16f2;color:#b3a67f;font:15px 'PT Mono'}
.tro{width:min(740px,94vw)}.tro .ra{display:grid;grid-template-columns:96px 1fr;gap:10px;align-items:center;margin:9px 0}.tro .ra>span{font:16px 'PT Mono';color:#cbbd92}.tro .vy{display:flex;flex-wrap:wrap;gap:5px}.tro .vy.skla,.tro .vy+.vy{margin-top:5px}.tro .vy.moje{margin-top:7px;padding-top:7px;border-top:1px solid #4a504088;align-items:center}.tro .vy em .i{width:17px;height:17px}.tro .vy.moje em{width:98px}.tro .vy em{font:15px 'PT Mono';color:#cbbd92;font-style:normal;display:flex;gap:6px;align-items:center}.tro .vy button.mj{box-shadow:inset 0 0 0 1px #a9773a}.tro .vy button{height:44px;min-width:44px;padding:3px 8px;border-radius:3px;background:#0f120cbb;box-shadow:inset 0 0 0 1px #4a5040;color:#d8caa0;font:400 14px 'Russo One';display:inline-flex;align-items:center;gap:6px}.tro .vy button.on{background:#5c4a1c;box-shadow:inset 0 0 0 1.5px #e2c26a}.tro .vy.zbo{gap:4px}.tro .vy.zbo button{padding:3px 4px}.tro .vy button+em{margin-left:9px}.tro .vy .im{width:34px;height:34px}.tro .vy em span{display:inline-flex}.tro .vy em span .im{width:30px;height:30px}.tro .od{font:20px 'Russo One';color:#b9d77a}.tro .od.z{color:#ff9a7a}
@media(max-width:760px){.cesp{left:10px;right:10px;width:auto}.mzb{left:10px;right:10px;overflow-x:auto;bottom:auto;top:calc(64px + var(--st))}.mtr{display:none}}
`;
type P2 = [number, number];
/** Kde na mapě stojí jméno kraje. */
const JMK: Record<string, P2> = {
  stred: [55.4, 38.2],
  sever: [66.6, 41.5],
  povolzi: [51.6, 47.4],
  ural: [61.6, 59.4],
  zsibir: [63.6, 77],
  vsibir: [59.6, 101],
  jakut: [66, 127],
  dalny: [57, 141],
  jih: [46.9, 42],
  ukraj: [49.2, 31.4],
  pobalti: [55.6, 25.4],
  kavkaz: [41, 45.6],
  kazach: [48.2, 68],
  asie: [39.9, 61.5]
};
const dec = (o: number[], k = 0): P2[] => {
  const p: P2[] = [];
  let X = 0,
    Y = 0;
  for (let i = k; i < o.length; i += 2) p.push([(X += o[i]), (Y += o[i + 1])]);
  return p;
};
// ——— tvary v kilometrech, spočítají se jednou ———
interface Tvary {
  U: Path2D;
  ven: Path2D;
  hr: Path2D;
  pl: Path2D[];
  kol: Path2D;
  us: Record<string, P2[]>;
}
let TV: Tvary | null = null;
const poly = (L: P2[], zavri = false) => {
  const p = new Path2D();
  L.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1])));
  if (zavri) p.closePath();
  return p;
};
const hladka = (L: P2[], p = new Path2D(), zavri = false) => {
  if (L.length < 3) return (p.addPath(poly(L)), p);
  p.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < L.length - 1; i++) p.quadraticCurveTo(L[i][0], L[i][1], (L[i][0] + L[i + 1][0]) / 2, (L[i][1] + L[i + 1][1]) / 2);
  const z = L[L.length - 1];
  p.lineTo(z[0], z[1]);
  if (zavri) p.closePath();
  return p;
};
function tvary(): Tvary {
  if (TV) return TV;
  const U = new Path2D();
  for (const r of M.ussr) U.addPath(poly(dec(r), true));
  const ven = new Path2D();
  ven.rect(-20000, -20000, 40000, 40000);
  ven.addPath(U);
  const hr = new Path2D();
  for (const l of (KR as any).hr) hladka(dec(l), hr);
  const pl = (KR as any).pl.map((L: number[][]) => {
    const p = new Path2D();
    for (const l of L) hladka(dec(l), p, true);
    return p;
  });
  const kol = new Path2D(),
    us: Record<string, P2[]> = {};
  for (const [a, b, , pts] of D.useky()) {
    const L: P2[] = [bod(a)];
    for (let i = 0; i < pts.length; i += 2) L.push([pts[i], pts[i + 1]]);
    L.push(bod(b));
    us[a + '|' + b] = us[b + '|' + a] = L;
    hladka(L, kol);
  }
  return (TV = { U, ven, hr, pl, kol, us });
}
const BO: Record<string, P2> = {};
const bod = (id: string): P2 => {
  if (BO[id]) return BO[id];
  const c = misto(id);
  return c ? (BO[id] = project(c.lat, c.lon)) : [0, 0];
};
// ——— světla měst: hrst teplých oken jako na snímku z družice ———
const SVE = new Map<string, HTMLCanvasElement>();
function svetlo(u: number, sem: number): HTMLCanvasElement {
  const k = u + '/' + sem;
  let c = SVE.get(k);
  if (c) return c;
  c = document.createElement('canvas');
  const Rr = 10 + u * 7,
    W = Math.ceil(Rr * 6);
  c.width = c.height = W * 2;
  const x = c.getContext('2d')!,
    r = rng(sem * 31 + u * 7),
    gs = () => r() + r() + r() + r() - 2;
  x.scale(2, 2);
  x.translate(W / 2, W / 2);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, Rr * 2.6);
  g.addColorStop(0, `rgba(255,196,110,${0.34 + 0.07 * u})`);
  g.addColorStop(0.35, `rgba(255,160,70,${0.12 + 0.025 * u})`);
  g.addColorStop(1, 'rgba(255,140,50,0)');
  x.fillStyle = g;
  x.fillRect(-W / 2, -W / 2, W, W);
  const n = 20 + u * 44;
  for (let i = 0; i < n; i++) {
    const e = 0.5 + r() * 0.9,
      w = Math.abs(gs()) * 1.25,
      an = r() * 6.283,
      ar = r() < 0.4 ? Math.round(an / 1.047) * 1.047 + gs() * 0.12 : an;
    x.fillStyle =
      r() < 0.82 ? `rgba(255,${(196 + r() * 44) | 0},${(120 + r() * 70) | 0},${0.5 + r() * 0.5})` : `rgba(210,226,255,${0.4 + r() * 0.4})`;
    x.fillRect(Math.cos(ar) * w * Rr, Math.sin(ar) * w * Rr * 0.8, e, e);
  }
  x.fillStyle = 'rgba(255,240,205,.95)';
  x.beginPath();
  x.arc(0, 0, 1.2 + u * 0.4, 0, 7);
  x.fill();
  SVE.set(k, c);
  return c;
}
const CE: Record<string, Path2D[]> = {},
  cesty = (k: string) => (CE[k] ||= [...(IC[k] || '').matchAll(/ d="([^"]+)"/g)].map(q => new Path2D(q[1])));
/** Ikona v plátně. */
function ikona(x: CanvasRenderingContext2D, k: string, px: number, py: number, v: number, barva: string) {
  x.save();
  x.translate(px - v / 2, py - v / 2);
  x.scale(v / 512, v / 512);
  x.fillStyle = barva;
  for (const p of cesty(k)) x.fill(p);
  x.restore();
}
const mrz = (n: number) => (n < 0 ? '−' : '+') + Math.abs(n) + ' °C';
/** Jak dlouho, slovy. */
const jak = (d: number) =>
  d < 0.09 ? 'hodina' : d < 0.3 ? mn(Math.round(d * 24), 'hodina', 'hodiny', 'hodin') : d < 0.8 ? 'půl dne' : dni(Math.round(d) || 1);

export function mapaSvazu(ui: Ui, e: HTMLElement, hst: HTMLElement, ttl: HTMLElement, cil?: string) {
  const G = ui.G,
    E = svaz(),
    TVA = tvary();
  let zbo: string | null = null,
    auto: O.Auto | null = O.autaTu().find(a => AUT[a.t].kudy === 'silnice') || null,
    sel: string | null = null,
    card: HTMLElement | null = null,
    jede = false;
  const lit = Object.keys(S.svit || {}).filter(k => S.svit![k]).length,
    oken = Object.values(S.cities).reduce((a, c) => a + c.own.length, 0);
  ttl.innerHTML = `ROZSVIŤ SVAZ · ${hodnost()}<small class="mono" style="display:block;font-size:15px;color:#ffcf7a;margin-top:3px">${lit ? `svítí ${lit} z ${CITIES.length} měst` : oken ? `zatím svítí jen ${mn(oken, 'tvoje okno', 'tvoje okna', 'tvých oken')}` : `tma ve všech ${CITIES.length} městech`}</small>`;
  const vis: Record<string, number> = {};
  for (const c of Object.values(S.cities))
    vis[obecM(c.id)] = S.svit?.[obecM(c.id)] ? 1 : Math.max(vis[obecM(c.id)] || 0, Math.min(0.8, Math.sqrt(c.own.length / 40)));
  // malá místa, o kterých hráč ví, v dosahu známých měst
  const mala: Male[] = [];
  for (const c of new Set([...Object.keys(S.cities), ...(S.zna || [])].map(kMestu)))
    for (const m of okoli(c)) if (zna(m.id) || m.id === S.city) mala.push(m);
  const krajSviti = KRAJE.map(k => CITIES.reduce((a, c) => a + (c.kraj === k.id && S.svit?.[c.id] ? 1 : 0), 0)),
    svm: [P2, number, number][] = CITIES.map(c => {
      const l = S.svit?.[c.id] ? c.pop : S.cities[c.id]?.own.length ? Math.min(2, 0.5 + S.cities[c.id].own.length / 24) : 0;
      return [bod(c.id), l, hash(c.id) % 5] as [P2, number, number];
    });
  // karavany: největší toky dne; bez rádia jen ty kolem míst, která znáš
  const rad = (G.c.stations.vysilacka || 0) > 0,
    zn = (i: number) => rad || !!S.cenik?.[CITIES[i].id] || CITIES[i].kraj === misto(S.city)?.kraj,
    toky = [...E.toky].filter(t => zn(t.a) || zn(t.b)).slice(0, rad ? 46 : 22);
  const ceny = () => {
    if (!zbo) return [];
    const tu = O.znama(S.city, zbo)?.c || it(ZB[zbo].i).val;
    return Object.keys(S.cenik || {})
      .map(m => [m, O.znama(m, zbo!)] as const)
      .filter(x => x[1])
      .map(([m, z]) => ({ m, c: z!.c, st: z!.stari, k: z!.c / tu }));
  };
  let CN = ceny();
  /** Cenovky, které se při daném měřítku vejdou vedle sebe: město, kde stojíš, pak ceny, na kterých se dá nejvíc vydělat. */
  let cenS = 0,
    cenL: { m: string; c: number; st: number; k: number; w: number }[] = [];
  let polomer = (_: string) => 9;
  const podM = (m: string) => polomer(m) + 10;
  const cenovky = (s: number) => {
    if (cenS && Math.abs(Math.log(s / cenS)) < 0.03) return cenL;
    cenS = s;
    cenL = [];
    const tu = obecM(S.city),
      dul = (c: { m: string; k: number }) => (c.m === tu ? 99 : Math.abs(Math.log(c.k)));
    for (const c of [...CN].sort((a, b) => dul(b) - dul(a))) {
      const p = bod(c.m);
      if (cenL.some(q => Math.abs(bod(q.m)[0] - p[0]) * s < 46 && Math.abs(bod(q.m)[1] - p[1]) * s < 34)) continue;
      cenL.push({ ...c, w: cz(c.c).length * 8 + 12 });
    }
    return cenL;
  };
  /** Zakázky a svěření lidé: kam se má dojet. */
  const cile = () =>
    new Set<string>([
      ...(O.mojeZak()
        .filter(q => q.kam !== obecM(S.city))
        .map(q => q.kam) as string[]),
      ...(S.vezu || []).map(q => q.kam)
    ]);
  // Čím víc světel vedle sebe, tím slabší záře každého z nich: hustý kraj svítí, ale nezbělá.
  const hus = new Float32Array(NM).fill(1);
  let husS = 0;
  const zhusti = (s: number, z: number) => {
    if (husS && Math.abs(s / husS - 1) < 0.03) return;
    husS = s;
    const r2 = (30 * z) ** 2;
    for (let i = 0; i < NM; i++) {
      if (!svm[i][1]) continue;
      let q = 0;
      for (let j = 0; j < NM; j++) {
        if (j === i || !svm[j][1]) continue;
        const a = (svm[i][0][0] - svm[j][0][0]) * s,
          b = (svm[i][0][1] - svm[j][0][1]) * s,
          d = (a * a + b * b) / r2;
        if (d < 5) q += Math.exp(-d) * (0.4 + svm[j][1] * 0.3);
      }
      hus[i] = 1 / (1 + q * 0.62);
    }
  };
  /** Kde končí horní lišta s hledáním: jméno kraje pod ni nezajede. */
  let hlav = { W: 0, l: 0, p: 0, d: 0 };
  const vrstva = (x: CanvasRenderingContext2D, v: { x: number; y: number; s: number }, W: number, H: number, Dp: number, now: number) => {
    const sx = (a: number) => (a - v.x) * v.s + W / 2,
      sy = (b: number) => (b - v.y) * v.s + H / 2,
      svet = () => x.setTransform(Dp * v.s, 0, 0, Dp * v.s, Dp * (W / 2 - v.x * v.s), Dp * (H / 2 - v.y * v.s)),
      obr = () => x.setTransform(Dp, 0, 0, Dp, 0, 0),
      px = 1 / v.s;
    svet();
    x.fillStyle = 'rgba(3,5,9,.55)';
    x.fill(TVA.ven, 'evenodd');
    x.save();
    x.clip(TVA.U, 'evenodd');
    krajSviti.forEach((n, i) => {
      if (!n) return;
      x.fillStyle = `rgba(255,176,84,${Math.min(0.17, 0.045 + n * 0.02)})`;
      x.fill(TVA.pl[i]);
    });
    x.lineWidth = 1.25 * px;
    x.strokeStyle = 'rgba(233,220,176,.42)';
    x.setLineDash([6 * px, 5 * px]);
    x.stroke(TVA.hr);
    x.setLineDash([]);
    x.restore();
    x.strokeStyle = 'rgba(233,220,176,.4)';
    x.lineWidth = px;
    x.stroke(TVA.U);
    x.lineJoin = x.lineCap = 'round';
    x.strokeStyle = 'rgba(160,176,205,.24)';
    x.lineWidth = 1.2 * px;
    x.stroke(TVA.kol);
    x.globalCompositeOperation = 'lighter';
    // hotové koleje svítí
    for (const k of S.trate || []) {
      const L = TVA.us[k];
      if (!L) continue;
      const p = hladka(L);
      for (const [w, a] of [
        [8, 0.07],
        [3.6, 0.16],
        [1.5, 0.75]
      ]) {
        x.strokeStyle = `rgba(255,176,88,${a})`;
        x.lineWidth = w * px;
        x.stroke(p);
      }
    }
    obr();
    // vedení mezi rozsvícenými městy: studené světlo, co běží po drátech
    for (const [k, od] of Object.entries(S.moc.ved)) {
      const a = bod(od),
        b = bod(k),
        zi = sviti(k);
      x.strokeStyle = zi ? 'rgba(140,205,255,.5)' : 'rgba(140,170,200,.28)';
      x.lineWidth = 1.6;
      x.setLineDash([2, 5]);
      x.lineDashOffset = zi ? -now / 45 : 0;
      x.beginPath();
      x.moveTo(sx(a[0]), sy(a[1]));
      x.lineTo(sx(b[0]), sy(b[1]));
      x.stroke();
    }
    x.setLineDash([]);
    // karavany lidí: teplé tečky na cestě mezi městy
    for (const t of toky) {
      const a = bod(CITIES[t.a].id),
        b = bod(CITIES[t.b].id),
        d = Math.hypot(a[0] - b[0], a[1] - b[1]),
        q = (now / (9000 + d * 26) + ((t.a * 37 + t.b * 91 + t.k * 13) % 100) / 100) % 1,
        X = sx(a[0] + (b[0] - a[0]) * q),
        Y = sy(a[1] + (b[1] - a[1]) * q);
      if (X < -9 || Y < -9 || X > W + 9 || Y > H + 9) continue;
      const u = Math.min(1, q * 8, (1 - q) * 8) * 0.8,
        l = Math.max(4, Math.min(16, 70 * v.s)),
        ux = ((b[0] - a[0]) / d) * l,
        uy = ((b[1] - a[1]) / d) * l;
      x.strokeStyle = `rgba(255,190,110,${0.22 * u})`;
      x.lineWidth = 1.5;
      x.beginPath();
      x.moveTo(X - ux, Y - uy);
      x.lineTo(X, Y);
      x.stroke();
      x.fillStyle = `rgba(255,214,150,${u})`;
      x.beginPath();
      x.arc(X, Y, 1.5, 0, 7);
      x.fill();
    }
    // světla měst
    const z = clamp(Math.pow(v.s / 0.16, 0.55), 0.7, 3.4);
    zhusti(v.s, z);
    for (let i = 0; i < NM; i++) {
      const [p, l, sm] = svm[i],
        X = sx(p[0]),
        Y = sy(p[1]);
      if (X < -90 || Y < -90 || X > W + 90 || Y > H + 90) continue;
      if (!l) {
        x.fillStyle = 'rgba(118,160,235,.5)';
        x.fillRect(X - 0.8, Y - 0.8, 1.6, 1.6);
        continue;
      }
      const u = clamp(Math.round(l), 1, 5),
        c = svetlo(u, sm),
        w = (c.width / 2) * z * (l < 1 ? 0.6 : 1),
        bl = 0.93 + 0.07 * Math.sin(now / 900 + i * 2.1);
      x.globalAlpha = bl * Math.min(1, 0.55 + l * 0.25) * hus[i];
      x.drawImage(c, X - w / 2, Y - w / 2, w, w);
      // jádro města zůstane jasné, ať je vidět, kde přesně svítí
      x.globalAlpha = bl * 0.85;
      x.fillStyle = '#ffe9b8';
      x.beginPath();
      x.arc(X, Y, 0.9 + l * 0.28, 0, 7);
      x.fill();
      x.globalAlpha = 1;
    }
    x.globalCompositeOperation = 'source-over';
    // moje trasy a kde na nich auto zrovna je
    for (const t of TR.trasy()) {
      const a = bod(t.a),
        b = bod(t.b),
        A = TR.autoT(t),
        L: P2[] = A && AUT[A.t].kudy === 'koleje' ? (D.poKolejich(t.a, t.b)?.L || [t.a, t.b]).map(bod) : [a, b],
        st = (t.stoji || 0) > dayN();
      x.strokeStyle = st ? 'rgba(224,84,58,.75)' : 'rgba(255,214,140,.72)';
      x.lineWidth = 2;
      x.setLineDash([8, 5]);
      x.lineDashOffset = -now / 60;
      x.beginPath();
      L.forEach((q, i) => (i ? x.lineTo(sx(q[0]), sy(q[1])) : x.moveTo(sx(q[0]), sy(q[1]))));
      x.stroke();
      x.setLineDash([]);
      const c = [sx(a[0] + (b[0] - a[0]) * t.p), sy(a[1] + (b[1] - a[1]) * t.p)];
      x.fillStyle = st ? '#c8452e' : '#ffcf7a';
      x.strokeStyle = '#1a1208';
      x.lineWidth = 1.5;
      x.beginPath();
      x.arc(c[0], c[1], 11, 0, 7);
      x.fill();
      x.stroke();
      ikona(x, st ? 'skull' : A ? AUT[A.t].ic : 'truck', c[0], c[1], 15, '#1c1306');
    }
    // malá místa: malý odznak podle druhu
    const zm = v.s * W > 0 ? clamp((v.s - 0.32) * 5, 0, 1) : 0;
    if (zm > 0.02)
      for (const m of mala) {
        const p = bod(m.id),
          X = sx(p[0]),
          Y = sy(p[1]);
        if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue;
        const byl = !!S.cities[m.id];
        x.globalAlpha = zm;
        x.fillStyle = byl ? '#8d7a4a' : '#d8c48a';
        x.strokeStyle = '#14100a';
        x.lineWidth = 1.6;
        x.beginPath();
        x.arc(X, Y, 11, 0, 7);
        x.fill();
        x.stroke();
        ikona(x, DRUH[m.typ].ic, X, Y, 15, '#1c1408');
        x.globalAlpha = 1;
      }
    // velké stavby a města, která volají o pomoc
    const odz = (id: string, i: string, bar: string, dx: number, dy: number, r = 12) => {
      const p = bod(id),
        X = sx(p[0]) + dx,
        Y = sy(p[1]) + dy;
      x.fillStyle = bar;
      x.strokeStyle = '#14100a';
      x.lineWidth = 1.8;
      x.beginPath();
      x.arc(X, Y, r, 0, 7);
      x.fill();
      x.stroke();
      ikona(x, i, X, Y, r * 1.35, '#fff6dc');
    };
    for (const s of S.moc.st) odz(s.m, s.hotovo ? ST5[s.id].ic : 'jerab', s.hotovo ? '#8a6a1e' : '#4d5a63', 17, -13);
    for (const p of zijeProblem()) odz(p.m, 'threat', '#c1432a', -17, -14 - 2.5 * Math.abs(Math.sin(now / 380)));
    // zakázky a svěření lidé: vlaječky
    for (const id of cile()) {
      const p = bod(id),
        X = sx(p[0]),
        Y = sy(p[1]) - 24 - 3 * Math.abs(Math.sin(now / 520));
      x.fillStyle = '#e0a83a';
      x.strokeStyle = '#1a1208';
      x.lineWidth = 1.6;
      x.beginPath();
      x.arc(X, Y, 11, Math.PI * 0.8, Math.PI * 2.2);
      x.lineTo(X, Y + 18);
      x.closePath();
      x.fill();
      x.stroke();
      ikona(x, 'papir', X, Y, 13, '#1c1306');
    }
    // ceny vybraného zboží
    if (zbo) {
      x.font = "400 13px 'Russo One'";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      for (const c of cenovky(v.s)) {
        const p = bod(c.m),
          X = sx(p[0]),
          Y = sy(p[1]) + podM(c.m);
        if (X < -30 || Y < -10 || X > W + 30 || Y > H + 10) continue;
        const t = cz(c.c),
          w = x.measureText(t).width + 12;
        x.globalAlpha = c.st > 21 ? 0.5 : c.st > 7 ? 0.78 : 1;
        x.fillStyle = c.m === obecM(S.city) ? '#e9dcb0' : c.k > 1.2 ? '#7f9a34' : c.k < 0.84 ? '#3f7fa8' : '#5a553f';
        x.beginPath();
        x.roundRect(X - w / 2, Y - 9, w, 18, 4);
        x.fill();
        x.fillStyle = c.m === obecM(S.city) ? '#1c1306' : '#fff6dc';
        x.fillText(t, X, Y + 1);
        x.globalAlpha = 1;
      }
    }
    // jména krajů: jen z dálky
    if (!hlav.d || hlav.W !== W) {
      const b = rozmer(e.querySelector('.mpt')!);
      hlav = { W, l: b.left - 10, p: b.right + 10, d: b.bottom + 30 };
    }
    const da = clamp((0.36 - v.s) * 7, 0, 1);
    for (const [q, p, w] of JM) {
      q.style.opacity = String(da);
      q.style.visibility = da < 0.03 ? 'hidden' : 'visible';
      if (da < 0.03) continue;
      // pod nadpis s hledáním se jméno kraje neschová, sjede pod něj
      const X = sx(p[0]),
        Y = sy(p[1]),
        pod = Y > 0 && Y < hlav.d && X + w / 2 > hlav.l && X - w / 2 < hlav.p ? hlav.d : Y;
      q.style.transform = `translate(${X.toFixed(1)}px,${pod.toFixed(1)}px)`;
    }
    return true;
  };
  const JM: [HTMLElement, P2, number][] = KRAJE.map((k, i) => {
    const q = el(
      `<div class="krj ${krajSviti[i] ? 'on' : ''}"><div ${T(
        k.cs,
        `${k.pravidlo}: ${k.prav}.`,
        [
          ['veze se odtud', k.zbozi.map(z => ZB[z]?.cs.toLowerCase()).join(', ')],
          [OBDOBI[obdobi()][0] + ' v průměru', mrz(k.mraz[obdobi()])],
          ['svítí měst', krajSviti[i]]
        ],
        S.rod === k.id ? 'Tady ses narodil.' : ''
      )}><b>${k.cs.toUpperCase()}</b><div class="r">${k.zbozi.map(z => `<i>${im(ZB[z].i)}</i>`).join('')}</div></div></div>`
    );
    return [q, project(...(JMK[k.id] as P2)), k.cs.length * 13];
  });
  const wm: WorldMap = createWorldMap(hst, {
    state: { here: obecM(S.city), visited: vis },
    extra: mala,
    bez: id => !zna(id),
    noc: true,
    vrstva,
    stitky: k => [
      ...(k < 0.34 ? JM.map(([, p, w]) => [p[0] * k - w / 2 - 4, p[1] * k - 25, p[0] * k + w / 2 + 4, p[1] * k + 25]) : []),
      ...cenovky(k).map(c => {
        const [X, Y] = bod(c.m),
          y = Y * k + podM(c.m);
        return [X * k - c.w / 2, y - 9, X * k + c.w / 2, y + 9];
      })
    ],
    treba: k =>
      new Set([
        ...cenovky(k).map(c => c.m),
        ...cile(),
        ...zijeProblem().map(q => q.m),
        ...S.moc.st.map(q => q.m),
        ...TR.trasy().flatMap(t => [t.a, t.b])
      ]),
    onPick: id => pick(id),
    onHover: id => {
      if (jede || !id || id === obecM(S.city)) return ui.tip?.say(null);
      const m = misto(id)!,
        km = D.kmM(S.city, id),
        L = zbo ? O.znama(id, zbo) : null;
      ui.tip?.say({
        ic: ic(jeMale(id) ? DRUH[(m as Male).typ].ic : KRAJ[m.kraj].ic),
        h: m.cs,
        s: `${jeMale(id) ? m.ru : KRAJ[m.kraj].cs} · ${cz(km)} km`,
        p: jeMale(id)
          ? DRUH[(m as Male).typ].t
          : S.svit?.[id]
            ? 'Svítí.'
            : S.cities[id]
              ? 'Byl jsi tu.'
              : ['', 'Osada, pár ulic.', 'Menší město.', 'Město.', 'Velké město.', 'Milionové město. Bývalo.'][m.pop],
        d: L ? `${ZB[zbo!].cs}: ${cz(L.c)} ₽${L.stari ? ', ' + dni(L.stari) + ' stará zpráva' : ''}` : 'Klik: cesta tam.'
      } as any);
    }
  });
  polomer = wm.polomer;
  ui.wm = wm;
  const root = hst.firstElementChild as HTMLElement,
    mv = el('<div class="mv"></div>');
  for (const [q] of JM) mv.append(q);
  root.append(mv);
  // hledání: ve třech stech jménech se město očima nenajde
  const hl = el(
      `<div class="hlm">${ic('search')}<input placeholder="najít město" maxlength="20" spellcheck="false" autocomplete="off"><div class="hlv"></div></div>`
    ),
    hli = hl.querySelector('input') as HTMLInputElement,
    hlv = hl.querySelector('.hlv') as HTMLElement,
    holy = (t: string) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''),
    nalez = () => {
      const q = holy(hli.value.trim());
      if (!q) return [];
      return [...CITIES, ...mala]
        .filter(m => zna(m.id) && m.id !== obecM(S.city) && holy(m.cs).includes(q))
        .sort((a, b) => +holy(b.cs).startsWith(q) - +holy(a.cs).startsWith(q) || D.kmM(S.city, a.id) - D.kmM(S.city, b.id))
        .slice(0, 6);
    },
    vypis = () => {
      const L = nalez();
      hlv.innerHTML = L.length
        ? L.map(
            (m, i) =>
              `<button data-hl="${m.id}" class="${i ? '' : 'on'}">${ic(jeMale(m.id) ? DRUH[(m as Male).typ].ic : KRAJ[m.kraj].ic)}<span>${m.cs}</span><small>${KRAJ[m.kraj].cs} · ${cz(D.kmM(S.city, m.id))} km</small></button>`
          ).join('')
        : hli.value.trim()
          ? '<p>Takové město na mapě není.</p>'
          : '';
    },
    jdiNa = (id: string) => {
      hli.value = hlv.innerHTML = '';
      hli.blur();
      wm.focus(id, 900);
      pick(id);
    };
  hli.addEventListener('input', vypis);
  hli.addEventListener('keydown', ev => {
    // písmena patří do políčka, ne hře
    ev.stopPropagation();
    if (ev.key === 'Enter' && nalez()[0]) jdiNa(nalez()[0].id);
    else if (ev.key === 'Escape') {
      hli.value = hlv.innerHTML = '';
      hli.blur();
    }
  });
  hl.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('[data-hl]') as HTMLElement;
    if (b) jdiNa(b.dataset.hl!);
  });
  e.querySelector('.mpt')!.append(hl);
  // zboží: kde co kolik stojí
  const lista = el(
    `<div class="mzb pl">${ZBOZI.map(
      z =>
        `<button data-zb="${z.id}" ${T('Ceny: ' + z.cs, 'Ukáže, kolik stojí tam, odkud máš zprávy.', [
          ['zelená', 'tam prodat'],
          ['modrá', 'tam koupit']
        ])}>${im(z.i)}</button>`
    ).join('')}</div>`
  );
  e.append(lista);
  lista.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('[data-zb]') as HTMLElement;
    if (!b) return;
    audio.sfx('click');
    zbo = zbo === b.dataset.zb ? null : b.dataset.zb!;
    CN = ceny();
    cenS = 0;
    wm.rozloz();
    lista.querySelectorAll('button').forEach(q => q.classList.toggle('on', (q as HTMLElement).dataset.zb === zbo));
    if (!CN.length && zbo) ui.toast('O cenách jinde ještě nic nevíš', 'radio', -1);
    if (sel) pick(sel, false);
  });
  // moje trasy
  const trs = el('<div class="mtr dk"></div>');
  let otev = '';
  const kresliT = () => {
    const L = TR.trasy();
    trs.style.display = L.length ? '' : 'none';
    trs.innerHTML = `<h3>${ic('karavana')}Moje trasy<small ${T('Řidiči', um('rizKolona') ? 'Kolona: tři auta, jeden řidič.' : 'Každé auto má svého.')}>${ic('volant')}${TR.ridicu()}</small></h3>${L.map(
      t => {
        const a = TR.autoT(t),
          v = t.vyd.slice(-7),
          d = v.length ? Math.round(v.reduce((q, w) => q + w, 0) / v.length) : 0,
          st = (t.stoji || 0) > dayN(),
          km = TR.trasaKm(t),
          p = TR.kdeJe(t);
        return `<div class="ta ${otev === t.id ? 'on' : ''}" data-t="${t.id}">${ic(a ? AUT[a.t].ic : 'truck')}<b>${misto(t.b)!.cs}</b>${st ? '<u class="z">stojí</u>' : v.length ? `<u class="${d < 0 ? 'z' : 'd'}">${d < 0 ? '−' : '+'}${Math.abs(d)}/den</u>` : '<u class="d">vyjíždí</u>'}<small>${t.ceka && t.ceka > 1 && !st && otev !== t.id ? TR.coDela(t) : TR.popisT(t)}</small>${
          otev === t.id
            ? `<div class="tad"><div class="tap"><i style="left:${p * 100}%">${ic(t.smer > 0 ? 'dest' : 'zpet')}</i></div><p><span>${misto(t.a)!.cs}</span><span>${cz(km)} km</span><span>${misto(t.b)!.cs}</span></p>
            <small>${a ? O.autoJm(a) : 'Auto'}: ${st ? `spravuje se, ${dni(t.stoji! - dayN())}` : `stav ${Math.round(a?.st ?? 0)} %`} · řídí ${t.ridic || 'najatý'}${t.straz ? ` · stráž ${t.straz}` : ''}</small>
            <small>${TR.coDela(t)}${t.tdo ? ' · tam do skladu' : ''}${t.zdo ? ' · zpět do skladu' : ''}</small>
            <div><button class="bt" data-tuk="${t.id}">${ic('map')}Ukázat</button><button class="bt r" data-tzr="${t.id}">${ic('x')}Zrušit</button></div></div>`
            : ''
        }</div>`;
      }
    ).join('')}`;
  };
  kresliT();
  e.append(trs);
  trs.addEventListener('click', ev => {
    ev.stopPropagation();
    const f = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null;
    let b = f('[data-tuk]');
    if (b) {
      const t = TR.trasy().find(t => t.id === b!.dataset.tuk)!;
      audio.sfx('click');
      return wm.focus(TR.kdeJe(t) < 0.5 ? t.a : t.b, 900);
    }
    if ((b = f('[data-tzr]'))) {
      if (!b.dataset.jo) {
        b.dataset.jo = '1';
        b.textContent = 'Opravdu?';
        return;
      }
      TR.zrusTrasu(TR.trasy().find(t => t.id === b!.dataset.tzr)!);
      otev = '';
      audio.sfx('paper');
      G.save();
      return kresliT();
    }
    if (!(b = f('[data-t]'))) return;
    otev = otev === b.dataset.t ? '' : b.dataset.t!;
    audio.sfx('click');
    kresliT();
  });
  // ——— karta cesty ———
  const cenyTam = (id: string) => {
    if (jeMale(id)) return '';
    const L = ZBOZI.map(z => ({ z, a: O.znama(S.city, z.id)?.c, b: O.znama(id, z.id) })).filter(q => q.a && q.b),
      R2 = L.map(q => ({ ...q, k: q.b!.c / q.a! }))
        .sort((p, q) => Math.abs(Math.log(q.k)) - Math.abs(Math.log(p.k)))
        .slice(0, 4)
        .filter(q => Math.abs(Math.log(q.k)) > 0.16);
    if (!R2.length) return '';
    return `<div class="zb">${R2.map(
      q =>
        `<span class="${q.k > 1 ? 'd' : 'z'}" ${T(q.z.cs, q.k > 1 ? 'Tam to vezmou dráž než tady.' : 'Tam je to levnější, přivez to sem.', [
          ['tady', cz(q.a!) + ' ₽'],
          ['tam', cz(q.b!.c) + ' ₽'],
          ['zpráva', q.b!.stari ? dni(q.b!.stari) + ' stará' : 'dnešní']
        ])}>${im(q.z.i)}${q.k > 1 ? '×' : '÷'}${(q.k > 1 ? q.k : 1 / q.k).toFixed(1).replace('.', ',')}</span>`
    ).join('')}</div>`;
  };
  const pick = (id: string, znova = true) => {
    card?.remove();
    card = null;
    sel = null;
    if (jede || !id || id === obecM(S.city)) return;
    sel = id;
    if (znova) audio.sfx('click', { vol: 0.5 });
    wm.select(id);
    const m = misto(id)!,
      V = D.cim();
    if (auto && !V.includes(auto)) auto = null;
    const P = V.map(a => D.planCesty(G, id, a)),
      c = P[V.indexOf(auto)],
      dop = D.dopad(c),
      st = D.STAVC[D.stavCest(S.city, id)],
      malo = c.pal ? c.pal[2] < c.pal[1] : false,
      dok = malo ? D.dokupit(G, c) : null,
      kusu = (n: number) => String(n).replace('.', ','),
      smrt = dop.hp >= S.hp,
      zak = O.mojeZak().filter(z => z.kam === id),
      ok = !c.ne && !malo && !smrt,
      us = c.chybi && D.cenaUseku(...c.chybi),
      praci = c.chybi && (S.prace || []).find(p => p.k.split('|').every(q => c.chybi!.includes(q)));
    card = el(
      `<div class="cesp pp"><h3>${ic(jeMale(id) ? DRUH[(m as Male).typ].ic : KRAJ[m.kraj].ic)}${m.cs}</h3>
      <div class="pod"><span>${jeMale(id) ? m.ru : KRAJ[m.kraj].cs}</span><span ${T(st[0], st[2])}>${ic(st[1])}${st[0]}</span>${S.svit?.[id] ? `<span>${ic('bulb')}svítí</span>` : ''}</div>
      <div class="cim">${P.map((q, i) => `<button data-a="${i}" class="${q === c ? 'on' : ''} ${q.ne ? 'ne' : ''}" ${T(q.cs, q.ne || '', q.rych as any)}>${ic(q.ic)}${q.auto ? O.autoJm(q.auto) : q.cs}<small>${q.ne ? '–' : jak(q.den)}</small></button>`).join('')}</div>
      ${c.ne ? `<div class="neb">${ic('x')}${c.ne}</div>` : smrt ? `<div class="neb" ${T('Tahle cesta tě zabije', 'Pomůže teplejší oblečení, víc jídla v batohu, nebo auto.')}>${ic('skull')}Tohle bys nepřežil${S.zena ? 'a' : ''}</div>` : ''}
      ${
        us && c.chybi
          ? `<div class="kol"><span>${ic('kolej')}${misto(c.chybi[0])!.cs} – ${misto(c.chybi[1])!.cs}, ${us.km} km</span>${
              praci
                ? `<span>hotovo za ${dni(praci.do - dayN())}</span>`
                : us.co
                    .map(
                      ([i, n]) =>
                        `<span class="${O.poRuce(i) < n ? 'z' : ''}" ${T(it(i).cs, 'Na opravu kolejí.', [
                          ['třeba', n],
                          ['máš', O.poRuce(i)]
                        ])}>${im(i)}${O.poRuce(i)}/${n}</span>`
                    )
                    .join('')
            }</div>`
          : ''
      }
      <div class="uk">
        <div ${T(
          'Vzdálenost a rychlost',
          c.pres && c.pres.length > 2
            ? 'Přes: ' +
                c.pres
                  .slice(1, -1)
                  .map(q => misto(q)!.cs)
                  .join(', ')
            : '',
          c.rych as any
        )}>${ic('clock')}<span>${cz(c.km)} km</span><b>${jak(c.den)}</b></div>
        <div class="${c.jidlo > c.mam ? 'z' : ''}" ${T('Jídlo na cestu', c.jidlo > c.mam ? 'Dorazíš o hladu.' : 'Vezme se to nejlevnější.', [
          ['třeba kusů', c.jidlo],
          ['máš', c.mam]
        ])}>${ic('food')}<span>jídlo</span><b>${c.mam}/${c.jidlo}</b></div>
        ${
          c.pal
            ? `<div class="${malo ? 'z' : ''}" ${T(
                it(c.pal[0]).cs,
                c.pal[0] === 'kanystr' ? 'Kanystry z auta, skladu i batohu. Co nedohoří, zůstane v nádrži.' : 'Bere se z auta, skladu i batohu.',
                [
                  [c.pal[0] === 'kanystr' ? 'spálí kanystrů' : 'spálí', kusu(c.pal[1])],
                  ['máš', kusu(c.pal[2])],
                  ...(c.auto?.nad ? [['z toho v nádrži', kusu(c.auto.nad)] as [string, string]] : [])
                ]
              )}>${ic(c.pal[0] === 'uhli' ? 'uhli' : c.pal[0] === 'maso' ? 'meat' : 'fuel')}<span>${it(c.pal[0]).cs.toLowerCase()}</span><b>${kusu(c.pal[2])}/${kusu(c.pal[1])}</b></div>`
            : ''
        }
        <div class="${c.zima > 6 ? 'z' : ''}" ${T('Zima na cestě', c.zima ? 'Bez tepla ubývá zdraví.' : 'Vydržíš v tom, co máš.', [
          ['nejhůř', mrz(c.mraz)],
          ['oblečení', '+' + Math.round(mod('heat'))],
          ['chybí', c.zima + ' stupňů'],
          ['stojí tě', dop.hp + ' zdraví']
        ])}>${ic('cold')}<span>${mrz(c.mraz)}</span><b>${c.zima ? (dop.hp ? '−' + dop.hp + ' ♥' : 'zima') : 'dobré'}</b></div>
        <div class="${c.neb > 45 ? 'z' : ''}" ${T('Přepadení', 'Šance, že ti cestou někdo zastoupí cestu.', c.zneb as any)}>${ic('bandita')}<span>přepadení</span><b>${c.neb} %</b></div>
        ${
          c.por
            ? `<div class="${c.por > 30 ? 'z' : ''}" ${T('Porucha', 'Čím horší stav auta, tím častější.', [
                ['stav auta', Math.round(c.auto!.st) + ' %'],
                ['řízení', Math.floor(S.dov.riz)]
              ])}>${ic('oprava')}<span>porucha</span><b>${c.por} %</b></div>`
            : ''
        }
        ${c.vlek ? `<div ${T('Vrak na laně', 'Zpomalí tě a víc se spálí. Odpojí se, až budeš v městě, kde bydlíš.')}>${ic('rope')}<span>na laně</span><b>${AUT[c.vlek.t].cs}</b></div>` : ''}
        ${c.led ? `<div class="z" ${T('Tenký led', 'Jede se po řece. Čím těžší auto, tím větší sázka.', [['praskne', c.led + ' %']], 'Rodák z Povolží ví, kudy.')}>${ic('led')}<span>led praskne</span><b>${c.led} %</b></div>` : ''}
      </div>
      ${cenyTam(id)}${zak.length ? `<div class="kol">${zak.map(z => `<span ${T('Zakázka', O.zakJm(z), [['do dne', z.do]])}>${ic('papir')}${im(z.i)}${z.n}×</span>`).join('')}</div>` : ''}
      ${dok ? `<button class="bt dok" data-dok ${T('Dokoupit palivo', 'Koupí se na zdejším trhu a naloží rovnou do auta.', [[it(dok.i).cs.toLowerCase(), dok.n + '×']])}>${ic('fuel')}Dokoupit ${dok.n}× ${it(dok.i).cs.toLowerCase()} za ${cz(dok.cena)}${O.smena() ? '' : ' ₽'}</button>` : ''}
      <div class="bts"><button class="bt g" data-jed ${ok ? '' : 'disabled'}>${ic(c.ic)}Vyrazit</button>${
        O.mamRadio() && !jeMale(id) && O.znama(id, 'uhli')
          ? `<button class="bt" data-rad ${T('Obchod po rádiu', 'Zboží přijde s karavanou.', [
              ['za', dni(O.dnyRadio(id))],
              ['dopravné', '12 %']
            ])}>${ic('radio')}Rádiem</button>`
          : ''
      }${
        us && !praci
          ? `<button class="bt" data-kol ${T('Opravit koleje', 'Materiál se vezme z místa, kde stojíš. Práce trvá.', [['dní', us.dni]])}>${ic('kolej')}Opravit</button>`
          : c.auto && !jeMale(id) && !jeMale(S.city) && !c.ne
            ? `<button class="bt" data-tr ${T('Stálá trasa', 'Auto bude jezdit samo tam a zpátky a obchodovat.')}>${ic('karavana')}Trasa</button>`
            : ''
      }</div></div>`
    );
    card.addEventListener('click', ev => {
      ev.stopPropagation();
      const t = ev.target as HTMLElement,
        a = t.closest('[data-a]') as HTMLElement;
      if (a) {
        auto = V[+a.dataset.a!];
        return pick(id);
      }
      if (t.closest('[data-kol]') && c.chybi) {
        const r = D.opravUsek(...c.chybi);
        if (r !== 'ok') return ui.toast(r, 'kolej', -1);
        audio.sfx('build');
        ui.toast('Četa vyrazila na trať', 'kolej', 1);
        G.save();
        return pick(id);
      }
      if (t.closest('[data-dok]') && dok) {
        const n = O.koupit(G as any, dok.i, dok.n, c.auto!.id);
        audio.sfx(n ? 'trade' : 'locked', { vol: 0.6 });
        if (!n) ui.toast(O.smena() ? 'Rubly tu neberou. Nejdřív něco prodej' : 'Nemáš dost peněz', 'coin', -1);
        else G.save();
        return pick(id);
      }
      if (t.closest('[data-rad]')) return radioOkno(ui, e, id, () => pick(id));
      if (t.closest('[data-tr]')) return trasaOkno(ui, e, c.auto!, S.city, id, () => (kresliT(), pick(id)));
      if (t.closest('[data-jed]') && ok) return void jed(c);
    });
    card.addEventListener('pointerdown', ev => ev.stopPropagation());
    e.append(card);
  };
  ui.wmPick = pick;
  // ——— jede se ———
  const jed = async (c: D.Cesta) => {
    if (G.rd) return void ui.toast('Na dvoře se bojuje', 'sirena', -1);
    jede = true;
    naCeste(c);
    card?.remove();
    ui.tip?.say(null);
    lista.remove();
    trs.remove();
    (e.querySelector('.x') as HTMLElement).style.display = 'none';
    (e.querySelector('.mpt') as HTMLElement).style.display = 'none';
    const kd = misto(c.kam)!,
      pruh = el(`<div class="jed pl">${ic(c.ic)}<b>${kd.cs}</b><span class="jd"></span></div>`),
      jd = pruh.querySelector('.jd') as HTMLElement,
      d0 = dayN(),
      boje: [string, number][] = [];
    e.append(pruh);
    // co se cestou stane, se ví předem jen ve hře
    const n = clamp(Math.floor(c.km / 700 + R.f(0.25, 1.05)), 0, 4),
      L: { k: number; f: () => Promise<void> }[] = [],
      sit = async (v: { s: any; k: any } | null) => {
        if (!v) return;
        audio.sfx('horn', { vol: 0.25 });
        const r = await prihoda(ui, e, v, 'cesta');
        if (r.boj) boje.push(r.boj);
        ui.hud();
      },
      kdy = () => R.f(0.12, 0.9);
    if (R.ch(c.neb / 100)) L.push({ k: kdy(), f: () => sit(prepadeni(G, c)) });
    if (c.por && R.ch(c.por / 100)) L.push({ k: kdy(), f: () => sit(porucha(G, c)) });
    if (c.led && R.ch(c.led / 100)) L.push({ k: kdy(), f: () => sit(ledPraskl(G, c)) });
    for (let i = 0; i < Math.max(jeMale(c.kam) ? 0 : 1, n) && L.length < 4; i++) L.push({ k: kdy(), f: () => sit(vyber(G, 'cesta')) });
    L.sort((a, b) => a.k - b.k);
    for (let i = 1; i < L.length; i++) L[i].k = Math.max(L[i].k, L[i - 1].k + 0.06);
    const t0 = performance.now(),
      ms = 2600 + Math.min(3600, c.km * 1.3),
      tik = setInterval(() => {
        const k = clamp((performance.now() - t0) / ms);
        jd.textContent = `den ${Math.max(d0, Math.round(d0 + c.den * k))}`;
      }, 120);
    const jm = c.auto ? AUT[c.auto.t].kudy : '';
    audio.sfx(
      c.auto
        ? jm === 'silnice'
          ? 'motor'
          : jm === 'koleje'
            ? 'vlak'
            : jm === 'vzduch'
              ? 'vrtule'
              : jm === 'voda'
                ? 'lod'
                : 'step_snow'
        : /vlak/i.test(c.cs) || c.ic === 'train'
          ? 'vlak'
          : 'step_snow'
    );
    audio.scene('cesta', { danger: clamp(c.neb / 100, 0.05, 1) });
    await wm.travel(
      c.kam,
      ms,
      L.filter(q => q.k < 0.98)
    );
    clearInterval(tik);
    naCeste(null);
    const r = cestuj(G, c);
    if (r !== 'ok') {
      ui.close();
      ui.toast(r, 'food', -1);
      return;
    }
    ui.close();
    ui.banner(kd.cs, `${KRAJ[kd.kraj].cs} · den ${dayN()}`);
    if (boje.length)
      setTimeout(() => {
        if (G.mode !== 'volno') return;
        ui.toast(boje[0][1] > 1 ? 'Šli za tebou až k městu' : 'Šlo to za tebou až k městu', 'swords', -1);
        G.jump(boje[0][0], boje[0][1]);
      }, 1500);
  };
  if (cil) {
    wm.focus(obecM(S.city), 10);
    setTimeout(() => ui.wm === wm && pick(cil), 300);
  } else if (S.stats.mapa) wm.focus(obecM(S.city), 10);
  else {
    stat('mapa');
    wm.whole(0);
    setTimeout(() => ui.wm === wm && wm.focus(obecM(S.city), 3200), 2300);
  }
  void um;
  void cityS;
  void MESTO;
}
/** Obrázek jednoho kraje: tvar podle skutečné hranice, uvnitř jeho města. Svítící září. */
export function krajObr(id: string, w = 300, h = 170): HTMLCanvasElement {
  const T0 = tvary(),
    i = KRAJE.findIndex(k => k.id === id),
    c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    L = CITIES.filter(q => q.kraj === id),
    P = L.map(q => bod(q.id)),
    cely = !!S.moc.kraje[id];
  c.width = w;
  c.height = h;
  let x0 = Math.min(...P.map(p => p[0])),
    x1 = Math.max(...P.map(p => p[0])),
    y0 = Math.min(...P.map(p => p[1])),
    y1 = Math.max(...P.map(p => p[1]));
  const m = Math.max(x1 - x0, y1 - y0) * 0.1 + 40;
  ((x0 -= m), (x1 += m), (y0 -= m), (y1 += m));
  const k = Math.min(w / (x1 - x0), h / (y1 - y0)),
    ox = w / 2 - ((x0 + x1) / 2) * k,
    oy = h / 2 - ((y0 + y1) / 2) * k,
    n = L.filter(q => S.svit?.[q.id]).length;
  x.setTransform(k, 0, 0, k, ox, oy);
  x.save();
  x.clip(T0.U, 'evenodd');
  // okolí jen naznačené, samotný kraj plný
  x.fillStyle = 'rgba(70,82,90,.2)';
  x.fill(T0.U);
  x.fillStyle = cely ? '#8a5a18' : n ? '#4d3d22' : '#2c353a';
  x.fill(T0.pl[i]);
  x.lineWidth = 2.4 / k;
  x.strokeStyle = cely ? '#ffd98a' : n ? '#c79a4c' : '#66747b';
  x.stroke(T0.pl[i]);
  x.restore();
  x.lineWidth = 1.5 / k;
  x.strokeStyle = 'rgba(150,165,172,.34)';
  x.stroke(T0.U);
  x.setTransform(1, 0, 0, 1, 0, 0);
  L.forEach((q, j) => {
    const [X, Y] = [P[j][0] * k + ox, P[j][1] * k + oy],
      s = S.svit?.[q.id];
    if (s) {
      const g = x.createRadialGradient(X, Y, 0, X, Y, 9 + q.pop * 4);
      g.addColorStop(0, 'rgba(255,226,150,1)');
      g.addColorStop(0.22, 'rgba(255,184,86,.75)');
      g.addColorStop(1, 'rgba(255,150,40,0)');
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = g;
      x.beginPath();
      x.arc(X, Y, 9 + q.pop * 4, 0, 7);
      x.fill();
      x.globalCompositeOperation = 'source-over';
    }
    const hl = HLAVNI[id] === q.id;
    x.fillStyle = s ? '#fff4cf' : hl ? '#d9e2e6' : '#8fa0a8';
    x.beginPath();
    x.arc(X, Y, hl ? 4.4 : 1.6 + q.pop * 0.28, 0, 7);
    x.fill();
    if (hl) {
      x.strokeStyle = s ? '#fff4cf' : '#d9e2e6';
      x.lineWidth = 1.6;
      x.beginPath();
      x.arc(X, Y, 8, 0, 7);
      x.stroke();
    }
  });
  return c;
}
/** Nákup a prodej na dálku. */
function radioOkno(ui: Ui, host: HTMLElement, id: string, hotovo: () => void) {
  const w = el(
      '<div class="w pl tro" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 18px;border-radius:5px;pointer-events:auto;width:min(720px,calc(var(--vw)*94))"></div>'
    ),
    kresli = () => {
      w.innerHTML = `<div class="plate"><b>Rádiem: ${misto(id)!.cs}</b><span>${O.hotove(S.rub)} ₽</span></div>
      <div class="pp" style="padding:4px 12px;margin:9px 0">${ZBOZI.map((z, i) => {
        const n = z.ks * 10,
          k = O.cenaKoupe(z.i, n, id) * (1 + O.PRES_RADIO),
          p = O.cenaProdeje({ i: z.i, n } as any, n, id) * (1 - O.PRES_RADIO),
          m = O.poRuce(z.i),
          tu = O.znama(S.city, z.id)!.c * n;
        return `<div style="display:grid;grid-template-columns:40px 1fr 92px 150px 150px;gap:9px;align-items:center;border-bottom:1px solid #5d4d2c55;padding:3px 0;color:#2a1c0a;font:15px 'PT Mono'"><span class="rdo">${im(z.i)}</span><b style="font:400 16px 'Russo One'">${z.cs}</b><span ${T('Tady', 'Kolik by stálo deset beden tady.')}>${cz(tu)} ₽</span><button class="bt" data-k="${i}" style="min-height:34px" ${S.rub < k ? 'disabled' : ''} ${T('Koupit deset beden', 'I s dopravou.', [['kusů', n]])}>Koupit ${cz(k)}</button><button class="bt" data-p="${i}" style="min-height:34px" ${m < n ? 'disabled' : ''} ${T(
          'Prodat deset beden',
          'Peníze přijdou, až to dojede.',
          [
            ['třeba', n],
            ['máš', m]
          ]
        )}>Prodat ${cz(p)}</button></div>`;
      }).join('')}</div>
      <div style="display:flex;gap:8px;align-items:center"><span class="mono" style="flex:1;color:#cbbd92">${(S.dodavky || []).length ? `na cestě: ${S.dodavky!.length}` : ''}</span><button class="bt" data-ne>${ic('x')}Zpět</button></div>`;
    };
  kresli();
  host.append(w);
  w.addEventListener('pointerdown', ev => ev.stopPropagation());
  w.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('button') as HTMLElement;
    if (!b) return;
    if (b.dataset.ne !== undefined) return void (audio.sfx('close'), w.remove(), hotovo());
    const z = ZBOZI[+(b.dataset.k ?? b.dataset.p)!],
      r = O.radiem(ui.G as any, id, z.i, z.ks * 10, b.dataset.k !== undefined);
    if (r !== 'ok') return ui.toast(r, 'radio', -1);
    audio.sfx('radio', { vol: 0.5 });
    const kam = b.dataset.k !== undefined && domovMesto() !== S.city ? `. ${misto(domovMesto())!.cs}, tvůj sklad` : '';
    ui.toast(`Dorazí za ${dni(O.dnyRadio(id))}${kam}`, 'karavana', 1);
    ui.G.save();
    kresli();
  });
}
/** Nová stálá trasa: co tam, co zpátky, kolik stráže. Rovnou ukáže odhad. */
export function trasaOkno(ui: Ui, host: HTMLElement, a: O.Auto, x: string, y: string, hotovo: () => void) {
  const G = ui.G;
  let tam = TR.SAM,
    zpet = TR.SAM,
    /** dokud si hráč nevybere sám, jede tolik stráží, kolik se vyplatí nejvíc */
    straz = -1;
  const K: TR.Sklady = {},
    sx = mujSklad(x),
    sy = mujSklad(y),
    /** co z vlastního dvora má smysl vozit: leží toho tam dost, nebo to tam přibývá */
    moje = (m: string) => {
      const L = skladV(m) || [],
        t = S.cities[m]?.tok || {},
        o = new Set(Object.keys(t).filter(i => t[i] > 0));
      for (const s of L) if (!it(s).slot && s.n >= 5) o.add(s.i);
      return [...o]
        .filter(i => ITEMS[i] && !ZBOZI.some(z => z.i === i))
        .sort((p, q) => (t[q] || 0) * it(q).val - (t[p] || 0) * it(p).val || has(L, q) - has(L, p))
        .slice(0, 9);
    },
    w = el(
      '<div class="w pl tro" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 18px;border-radius:5px;pointer-events:auto"></div>'
    ),
    kresli = () => {
      const S4 = [0, 1, 2, 3].map(n => TR.odhad(G, a, x, y, tam, zpet, n, K)),
        st = straz < 0 ? S4.reduce((q, s, n) => (s.den > S4[q].den ? n : q), 0) : straz,
        o = S4[st],
        vyb = (k: string, v: string, od: string, ko: string, jde: boolean) =>
          `<div class="vy"><button data-${k}="${TR.SAM}" class="${v === TR.SAM ? 'on' : ''}" ${T('Co se vyplatí', 'Řidič koupí, co se na druhém konci prodá nejlíp, klidně víc druhů naráz. Stálému zákazníkovi dají lepší cenu.', [], 'Když se nevyplatí nic, počká a nepálí palivo.')}>${ic('scales')}co se vyplatí</button><button data-${k}="" class="${v ? '' : 'on'}" ${T('Nic', 'Tímhle směrem jede naprázdno.')}>nic</button>${v === TR.SAM ? `<em>${dnes(k === 'tam' ? o.tam : o.zpet)}</em>` : ''}</div><div class="vy zbo">${ZBOZI.map(
            z =>
              `<button data-${k}="${z.id}" class="${v === z.id ? 'on' : ''}" ${T(z.cs, '', [
                [misto(od)!.cs, O.znama(od, z.id) ? cz(O.znama(od, z.id)!.c) + ' ₽' : 'nevíš'],
                [misto(ko)!.cs, O.znama(ko, z.id) ? cz(O.znama(ko, z.id)!.c) + ' ₽' : 'nevíš'],
                ...(mujSklad(od) ? [['ve skladu', String(has(skladV(od) || [], z.i))] as [string, string]] : [])
              ])}>${im(z.i)}</button>`
          ).join('')}${
            jde && moje(od).length
              ? `</div><div class="vy moje"><em ${T('Z tvého dvora', 'Jezdí ze skladu do skladu, nic se neprodává.')}>${ic('sklad')}z dvora</em>` +
                moje(od)
                  .map(
                    i =>
                      `<button data-${k}="i:${i}" class="mj ${v === 'i:' + i ? 'on' : ''}" ${T(it(i).cs, 'Z tvého dvora do tvého skladu.', [['ve skladu', String(has(skladV(od) || [], i))]])}>${im(i)}</button>`
                  )
                  .join('')
              : ''
          }</div>`,
        prep = (k: keyof TR.Sklady, jde: boolean, trh: string, tt: string, muj: string, tm: string) =>
          jde
            ? `<button data-sk="${k}" class="${K[k] ? 'on' : ''}" ${K[k] ? T(muj, tm, [], 'Klik: změnit.') : T(trh, tt, [], 'Klik: změnit.')}>${ic(K[k] ? 'sklad' : 'scales')}${K[k] ? muj : trh}</button>`
            : '',
        /** co by řidič naložil teď */
        dnes = (L: TR.Odhad['tam']) =>
          L.length
            ? 'teď by vzal ' +
              L.map(
                q =>
                  `<span ${T(TR.zbCs(q.z), '', [
                    ['kusů', String(q.n)],
                    ['vydělá', '+' + cz(Math.round(q.vynos - q.cena)) + ' ₽']
                  ])}>${im(TR.vecT(q.z))}</span>`
              ).join('')
            : o.stare === undefined
              ? 'rozhodne se na místě'
              : 'teď by nevzal nic',
        cesta = (z: string, ze: keyof TR.Sklady, dk: keyof TR.Sklady, od: boolean, ko: boolean) =>
          !z || z === TR.SAM
            ? ''
            : z.startsWith('i:')
              ? `<div class="vy skla"><em>${ic('sklad')}ze skladu do skladu</em></div>`
              : od || ko
                ? `<div class="vy skla">${prep(ze, od, 'koupit na trhu', 'Řidič koupí zboží za aktuální cenu.', 'vzít ze skladu', 'Vozí to, co vyrobí tvůj dvůr.')}${prep(dk, ko, 'prodat', 'Prodá zboží za tamní cenu.', 'dát do skladu', 'Vyloží to do tvého skladu pro stroje.')}</div>`
                : '';
      w.innerHTML = `<div class="plate"><b>${misto(x)!.cs} – ${misto(y)!.cs}</b><span>${O.autoJm(a)}</span></div>
      <div class="ra"><span>tam</span><div>${vyb('tam', tam, x, y, sx && sy)}${cesta(tam, 'sklad', 'tdo', sx, sy)}</div></div><div class="ra"><span>zpátky</span><div>${vyb('zpet', zpet, y, x, sx && sy)}${cesta(zpet, 'zsk', 'zdo', sy, sx)}</div></div>
      <div class="ra"><span>stráž</span><div class="vy">${[0, 1, 2, 3]
        .map(
          n =>
            `<button data-st="${n}" class="${n === st ? 'on' : ''}" ${T(
              n ? `${n} s puškou` : 'Bez stráže',
              n ? 'Odradí je, a když ne, ubrání náklad.' : 'Co vezeš, to ti může někdo vzít.',
              [
                ['mzda, když se jede', n * TR.MZDA + ' ₽ za den'],
                ['přepadení za den', Math.round(S4[n].neb) + ' %'],
                ...(o.stare === undefined
                  ? []
                  : [['odhad', `${S4[n].den < 0 ? '−' : '+'}${cz(Math.abs(Math.round(S4[n].den)))} ₽`] as [string, string]])
              ]
            )}>${n || 'nikdo'}</button>`
        )
        .join('')}</div></div>
      <div class="ra"><span>odhad</span><div class="od ${o.ne || o.den < 0 ? 'z' : ''}" ${o.stare === undefined && !o.ne ? T('Ceny neznáš', 'Kdo tam jezdí, ten ví. Řidič si na místě poradí i bez tebe.', o.proc, 'Ceny se dozvíš, když tam dojedeš, od lidí a z rádia.') : T('Odhad na dva týdny', o.ne || `Podle cen, které znáš${o.stare ? ` (${dni(o.stare)} staré)` : ''}, i s tím, jak je trasa pohne.`, o.proc, o.uz ? `Už tu ${o.uz === 1 ? 'jezdí jedno tvoje auto' : o.uz < 5 ? `jezdí ${o.uz} tvoje auta` : `jezdí ${o.uz} tvých aut`}, ceny si srážejí navzájem.` : '')}>${o.ne ? o.ne : o.stare === undefined ? 'nevíš, co tam co stojí' : `${o.den < 0 ? '−' : '+'}${cz(Math.abs(Math.round(o.den)))} ₽ za den`}</div></div>
      <div style="display:flex;gap:8px;margin-top:10px"><button class="bt" data-ok style="flex:1">${ic('karavana')}Rozjet trasu</button><button class="bt" data-ne>${ic('x')}Zpět</button></div>`;
    };
  kresli();
  host.append(w);
  w.addEventListener('pointerdown', ev => ev.stopPropagation());
  w.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('button') as HTMLElement;
    if (!b) return;
    if (b.dataset.ne !== undefined) return void (audio.sfx('close'), w.remove());
    if (b.dataset.ok !== undefined) {
      const r = TR.zalozTrasu(G, a, x, y, tam, zpet, straz < 0 ? TR.kolikStrazi(G, a, x, y, tam, zpet, K) : straz, K);
      if (r !== 'ok') return ui.toast(r, 'karavana', -1);
      audio.sfx('klakson');
      ui.toast('Trasa jede', 'karavana', 1);
      G.save();
      w.remove();
      return hotovo();
    }
    audio.sfx('click', { vol: 0.5 });
    if (b.dataset.tam !== undefined) tam = b.dataset.tam;
    if (b.dataset.zpet !== undefined) zpet = b.dataset.zpet;
    if (b.dataset.st !== undefined) straz = +b.dataset.st;
    if (b.dataset.sk) K[b.dataset.sk as keyof TR.Sklady] = !K[b.dataset.sk as keyof TR.Sklady];
    kresli();
  });
}
