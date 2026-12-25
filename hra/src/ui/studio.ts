// Studio: stůl ve tmě, jedna lampa, velký mikrofon a červené světlo. Hráč vybere list, řekne ho celému Svazu, a pak se v šumu čeká, jestli někdo odpoví.
import type { Hra } from '../game/base';
import type { Ui } from './ui';
import { ic } from './kit';
import { T } from './rozhovor';
import { promluv } from './hlas';
import { tvarPana } from './panfoto';
import { PH, PW, lin, pristroj, rad, rr } from './pristroj';
import { audio } from '../audio/audio';
import { S, clamp } from '../core/state';
import { R, rng } from '../core/rng';
import type { Rng } from '../core/rng';
import { STANICE } from '../data/radio';
import { misto } from '../data/mista';
import { panDomova, jmenoPana } from '../game/pani';
import { Odkud, Odpoved, Rec, Volba, Vysledek, bezi, pasky, tedNe, volby, vysli } from '../game/vysilani';

export const STUCSS = `
.w.sdw{position:absolute;inset:0;padding:0;border:0;border-radius:0;background:#040405;box-shadow:none;max-width:none;max-height:none;overflow:hidden;animation:stin .7s both}@keyframes stin{from{opacity:0}}.sdw>.in{position:absolute;inset:0}.sdw>.x{right:14px;top:calc(8px + var(--st))}.sdc{position:absolute;inset:0;width:100%;height:100%;display:block}
.sdt{position:absolute;left:22px;top:calc(16px + var(--st));transition:opacity .5s}.sdt h2{font-size:19px;letter-spacing:.1em;color:var(--t2);margin:0 0 8px}.sdt span{display:flex;gap:8px;align-items:center;font:15px 'PT Mono';color:var(--t2);margin-top:5px;text-shadow:0 1px 4px #000}.sdt svg{font-size:18px;color:var(--zar)}.sdt em{font:inherit;color:var(--t3)}.sdt .ne{color:var(--zar2);font:17px 'PT Sans Narrow'}
.sdl{position:absolute;left:0;right:0;bottom:calc(16px + var(--sb));display:grid;grid-template-columns:repeat(7,minmax(0,198px));gap:11px;justify-content:center;align-items:end;padding:0 18px;transition:transform .7s cubic-bezier(.6,0,.3,1),opacity .5s}
.sdi{position:relative;min-height:176px;padding:13px 13px 12px;border-radius:2px;text-align:left;color:#1d150b;background:repeating-linear-gradient(#0000 0 21px,#7a653b1c 21px 22px),linear-gradient(155deg,#d3c294,#b19d70 62%,#8d7a52);box-shadow:0 12px 26px #000d,inset 0 0 0 1px #fff3c81c;transform:rotate(var(--r));transition:transform .2s cubic-bezier(.2,.9,.3,1.3),filter .2s,box-shadow .2s;filter:brightness(var(--j));cursor:pointer;display:flex;flex-direction:column;gap:7px}
.sdi>svg{font-size:33px;color:#3a2a14}.sdi b{font:400 17px/1.12 'Russo One';text-wrap:balance}.sdi p{margin:0;font:16.5px/1.18 'PT Sans Narrow';color:#3b2d17;text-wrap:balance}.sdi:hover:not(.ne),.sdi:focus-visible:not(.ne){transform:translateY(-14px);filter:brightness(1.16);box-shadow:0 26px 34px #000d,0 0 34px #ffb4543d,inset 0 0 0 1px #fff3c855;outline:0}.sdi.ne{cursor:default;filter:brightness(.52) saturate(.6)}.sdi.ne p{color:#6b1d0d}
.sdi .sdk{display:flex;align-items:center;gap:4px;margin:0 -5px}.sdi .sdk button{width:26px;height:26px;border-radius:2px;color:#3a2a14;font:20px/1 'Russo One';flex:none}.sdi .sdk button:hover{background:#3a2a1426}.sdi .sdk span{flex:1;font:14.5px/1.1 'PT Mono';text-align:center;letter-spacing:-.03em}
.sdi.sdp{padding:11px 10px 10px;cursor:default;gap:6px}.sdi.sdp:hover{transform:rotate(var(--r));filter:brightness(var(--j))}.sdi.sdp h4{margin:0;display:flex;gap:9px;align-items:center;font:400 15px/1.1 'Russo One';color:#1d150b}.sdi.sdp .pf{width:44px;height:44px;font-size:24px;flex:none}.sdi.sdp button{display:grid;grid-template-columns:22px 1fr;gap:0 7px;align-items:center;text-align:left;padding:6px 8px;border-radius:2px;color:#1d150b;background:#3a2a1417;box-shadow:inset 0 0 0 1px #3a2a1440}.sdi.sdp button svg{font-size:20px;grid-row:1/3;color:#3a2a14}.sdi.sdp button b{font-size:15px}.sdi.sdp button p{font-size:14.5px;line-height:1.08}.sdi.sdp button:hover:not(:disabled){background:#ffe9b0a0;box-shadow:inset 0 0 0 1.5px #3a2a14}.sdi.sdp button:disabled{opacity:.5}
.sdo.mluvi .sdl{transform:translateY(125%);opacity:0;pointer-events:none}.sdo.mluvi .sdt{opacity:0}
.sdm{position:absolute;left:0;right:0;bottom:calc(92px + var(--sb));padding:0 24px;text-align:center;pointer-events:none;min-height:96px;transition:opacity .5s}.sdm{display:flex;justify-content:center;align-items:center;gap:20px}.sdm .pf{width:104px;height:104px;font-size:52px;flex:none;animation:stin .5s both}.sdm .pf~div{text-align:left}.sdm p{margin:0;max-width:900px;font:400 38px/1.22 'PT Sans Narrow';text-wrap:balance}.sdm span{animation:nslovo .3s ease-out}.sdm .ja{color:#ffe6dc;text-shadow:0 0 26px #ff4a2c99,0 2px 8px #000}.sdm .od{color:#ffe9c2;text-shadow:0 0 30px #ff9a3c80,0 2px 8px #000}.sdm small{display:block;margin-top:7px;font:17px 'PT Mono';color:var(--t2);text-shadow:0 1px 5px #000}.sdm .sds{display:inline-block;width:2.1em;height:.62em;border-radius:2px;opacity:.5;background:repeating-linear-gradient(90deg,#ffe9c255 0 1px,#0000 1px 3px,#ffe9c233 3px 4px,#0000 4px 7px);animation:none}
.sdv{position:absolute;left:50%;bottom:calc(30px + var(--sb));transform:translateX(-50%);display:flex;gap:16px;align-items:center;padding:13px 16px;border-radius:4px;background:linear-gradient(100deg,#2b1c0cf2,#120d08f2);box-shadow:inset 0 0 0 1px #8c6a34,0 12px 34px #000c;font:20px/1.2 'PT Sans Narrow';color:var(--t1);animation:fd .3s both;max-width:calc(100% - 30px)}.sdv>svg{font-size:30px;color:var(--zar);flex:none}.sdv .bt{min-height:42px;white-space:nowrap}
@media(max-width:1000px){.sdl{grid-template-columns:repeat(4,minmax(0,1fr));max-height:58vh;overflow:auto}.sdi{min-height:128px;padding:9px}.sdm p{font-size:28px}}@media(max-width:620px){.sdl{grid-template-columns:repeat(2,minmax(0,1fr))}.sdv{flex-wrap:wrap}}
`;

type Ctx = CanvasRenderingContext2D;
/** Výkres je 1600 × 900; okno z něj ukáže, co se do něj vejde, a stůl je vždycky dole. */
const SI = 1600,
  VY = 900,
  /** zadní hrana stolu, místo, kde na něm věci stojí, a střed mikrofonu */ HRANA = 588,
  STOJI = 672,
  MX = 800,
  MY = 452;
const plocha = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
};
const kruh = (x: Ctx, a: number, b: number, r: number) => {
  x.beginPath();
  x.arc(a, b, r, 0, 7);
};
const KOV: [number, string][] = [
  [0, '#f2e3c2'],
  [0.16, '#b7a88a'],
  [0.4, '#6d6556'],
  [0.7, '#37332d'],
  [1, '#1a1816']
];

/** Domy za oknem. Rozsvícená okna se střádají do čtyř vrstev: čím víc lidí poslouchá, tím víc jich svítí. */
function domy(x: Ctx, O: Ctx[], r: Rng, a0: number, a1: number, y: number, m: number) {
  for (const [c, h, w, d] of [
    ['#1a2136', 150, 44, -16],
    ['#111728', 118, 62, -4],
    ['#090d18', 74, 92, 8]
  ] as [string, number, number, number][])
    for (let a = a0 - r() * 40; a < a1;) {
      const q = w * m * (0.6 + r() * 0.9),
        v = h * m * (0.4 + r() * 0.75),
        Y = y + d;
      x.fillStyle = c;
      x.fillRect(a, Y - v, q, v + 30);
      if (r() < 0.25) x.fillRect(a + q * 0.45, Y - v - 14 * m, 2, 14 * m);
      for (let i = 5; i < q - 6; i += 8 * m)
        for (let j = 7; j < v - 4; j += 11 * m)
          if (r() < 0.42) {
            const k = O[Math.min(3, Math.floor(r() ** 0.55 * 4))];
            k.fillStyle = r() < 0.85 ? `rgba(255,${176 + r() * 40},${92 + r() * 40},${0.55 + r() * 0.45})` : 'rgba(170,205,255,.7)';
            k.fillRect(a + i, Y - v + j, 3.1 * m, 4.6 * m);
          }
      a += q + r() * 9;
    }
}
/** Sedm věží na obzoru; na těch, které hráč rozsvítil, hoří maják. */
function veze(x: Ctx, O: Ctx, a0: number, a1: number, y: number) {
  const sv = Object.keys(S.mos?.maj || {}).length;
  for (let i = 0; i < 7; i++) {
    const a = a0 + ((i + 0.5) / 7) * (a1 - a0) + (i % 2 ? 26 : -18),
      m = 0.8 + ((i * 5) % 4) * 0.13;
    // zespodu je ozařuje město, nahoře splývají s nocí
    x.fillStyle = lin(x, 0, y - 236 * m, 0, y, [[0, '#1c2543'], [1, '#2a2c48']]); // prettier-ignore
    for (const [w, h] of [
      [104, 74],
      [68, 118],
      [42, 164],
      [22, 196],
      [5, 236]
    ])
      x.fillRect(a - (w * m) / 2, y - h * m, w * m, h * m + 20);
    const Y = y - 236 * m;
    O.fillStyle = i < sv ? rad(O, a, Y, 0, 30, [[0, 'rgba(255,226,150,1)'], [0.16, 'rgba(255,186,80,.8)'], [1, 'rgba(255,150,40,0)']]) : rad(O, a, Y, 0, 9, [[0, 'rgba(255,70,40,.9)'], [1, 'rgba(255,40,20,0)']]); // prettier-ignore
    O.fillRect(a - 30, Y - 30, 60, 60);
  }
}
/** Mikrofon: stojan, vidlice a pouzdro s mřížkou. Zleva na něj svítí lampa. */
function mikrofon(x: Ctx) {
  const Y = STOJI + 14;
  x.save();
  x.translate(MX, 0);
  x.fillStyle = rad(x, 30, Y + 10, 10, 190, [[0, 'rgba(0,0,0,.75)'], [1, 'rgba(0,0,0,0)']]); // prettier-ignore
  x.save();
  x.scale(1, 0.24);
  x.translate(0, (Y + 6) / 0.24 - Y - 6);
  x.fillRect(-170, Y - 190, 400, 400);
  x.restore();
  // podstavec
  for (const [w, h, y, L] of [
    [122, 27, Y, KOV],
    [96, 19, Y - 12, KOV],
    [36, 9, Y - 23, KOV]
  ] as [number, number, number, [number, string][]][]) {
    x.beginPath();
    x.ellipse(0, y, w, h, 0, 0, 7);
    x.fillStyle = lin(x, -w, y - h, w, y + h, L);
    x.fill();
    x.strokeStyle = 'rgba(255,238,200,.24)';
    x.lineWidth = 1.2;
    x.stroke();
  }
  x.fillStyle = lin(x, -10, 0, 11, 0, KOV);
  x.fillRect(-10, MY + 128, 20, Y - MY - 148);
  // vidlice
  x.lineCap = 'round';
  for (const [w, c] of [
    [17, '#0a0908'],
    [13, '']
  ] as [number, string][]) {
    x.strokeStyle = c || lin(x, -104, 0, 104, 0, KOV);
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(-98, MY - 14);
    x.bezierCurveTo(-98, MY + 112, -62, MY + 148, 0, MY + 148);
    x.bezierCurveTo(62, MY + 148, 98, MY + 112, 98, MY - 14);
    x.stroke();
  }
  // pouzdro
  rr(x, -78, MY - 142, 156, 270, 62);
  x.fillStyle = lin(x, -78, MY - 90, 78, MY + 60, KOV);
  x.fill();
  x.strokeStyle = 'rgba(0,0,0,.7)';
  x.lineWidth = 3;
  x.stroke();
  rr(x, -75, MY - 139, 150, 264, 59);
  x.strokeStyle = lin(x, -78, MY - 142, 60, MY + 60, [[0, 'rgba(255,246,220,.85)'], [0.5, 'rgba(255,240,205,.15)'], [1, 'rgba(255,240,205,0)']]); // prettier-ignore
  x.lineWidth = 2;
  x.stroke();
  for (const [y, h, q] of [
    [MY - 124, 122, [48, 48, 8, 8]],
    [MY + 40, 72, [8, 8, 48, 48]]
  ] as [number, number, number[]][]) {
    x.save();
    rr(x, -62, y, 124, h, q);
    x.fillStyle = '#060505';
    x.fill();
    x.clip();
    // za mřížkou je tušit membránu
    x.fillStyle = rad(x, -18, y + h / 2, 0, 74, [[0, 'rgba(150,116,66,.5)'], [1, 'rgba(60,44,24,0)']]); // prettier-ignore
    x.fillRect(-62, y, 124, h);
    for (let j = y - 2; j < y + h; j += 8.5) {
      x.fillStyle = lin(x, -62, 0, 62, 0, [[0, '#e0d0ac'], [0.3, '#8c8069'], [0.75, '#3a362f'], [1, '#22201c']]); // prettier-ignore
      x.fillRect(-62, j, 124, 4.6);
      x.fillStyle = 'rgba(0,0,0,.5)';
      x.fillRect(-62, j + 4.6, 124, 1.4);
    }
    x.fillStyle = 'rgba(8,7,6,.8)';
    for (const a of [-34, -2, 30]) x.fillRect(a, y, 4, h);
    x.restore();
  }
  // štítek
  rr(x, -46, MY + 6, 92, 26, 3);
  x.fillStyle = lin(x, -46, MY + 6, 46, MY + 32, [[0, '#f0cf86'], [0.5, '#a57a34'], [1, '#5a3d14']]); // prettier-ignore
  x.fill();
  x.font = "15px 'Russo One'";
  x.textAlign = 'center';
  x.fillStyle = '#221504';
  (x as any).letterSpacing = '5px';
  x.fillText('ЭХО', 2.5, MY + 24.5);
  (x as any).letterSpacing = '0px';
  for (const s of [-1, 1]) {
    kruh(x, s * 91, MY - 20, 15);
    x.fillStyle = rad(x, s * 91, MY - 20, 0, 15, [[0, '#d9c9a6'], [0.6, '#6a6253'], [1, '#24211d']], s * 91 - 5, MY - 26); // prettier-ignore
    x.fill();
    x.strokeStyle = 'rgba(0,0,0,.7)';
    x.lineWidth = 2;
    x.stroke();
  }
  x.restore();
}
/** Lampa s plechovým stínidlem. */
function lampa(x: Ctx, a: number) {
  const y = STOJI - 4;
  x.fillStyle = 'rgba(0,0,0,.55)';
  x.beginPath();
  x.ellipse(a + 12, y + 8, 74, 17, 0, 0, 7);
  x.fill();
  x.beginPath();
  x.ellipse(a, y, 62, 15, 0, 0, 7);
  x.fillStyle = lin(x, a - 62, y - 14, a + 62, y + 14, [[0, '#2c5043'], [0.45, '#173027'], [1, '#081310']]); // prettier-ignore
  x.fill();
  x.lineCap = 'round';
  for (const [w, c] of [
    [11, '#0a0806'],
    [7.5, '#8d6a30'],
    [2.4, '#f3d592']
  ] as [number, string][]) {
    x.strokeStyle = c;
    x.lineWidth = w;
    x.beginPath();
    x.moveTo(a - 6 - (w < 3 ? 1.6 : 0), y - 6);
    x.bezierCurveTo(a - 34, y - 170, a - 26, y - 268, a + 74, y - 262);
    x.stroke();
  }
  // stínidlo
  x.save();
  x.translate(a + 92, y - 246);
  x.rotate(0.42);
  x.beginPath();
  x.moveTo(-22, -26);
  x.bezierCurveTo(-34, -8, -74, 26, -86, 52);
  x.lineTo(86, 52);
  x.bezierCurveTo(74, 26, 34, -8, 22, -26);
  x.closePath();
  x.fillStyle = lin(x, -86, 0, 86, 0, [[0, '#3f7360'], [0.3, '#24493c'], [0.7, '#10241d'], [1, '#071210']]); // prettier-ignore
  x.fill();
  x.strokeStyle = 'rgba(190,240,215,.2)';
  x.lineWidth = 1.5;
  x.stroke();
  x.beginPath();
  x.ellipse(0, 52, 86, 17, 0, 0, 7);
  x.fillStyle = rad(x, 0, 52, 0, 86, [[0, '#fffbe6'], [0.35, '#ffe0a0'], [1, '#d08a34']]); // prettier-ignore
  x.fill();
  x.restore();
}
/** Pohár čaje v kovovém držáku. */
function caj(x: Ctx, a: number) {
  const y = STOJI + 6;
  x.fillStyle = 'rgba(0,0,0,.5)';
  x.beginPath();
  x.ellipse(a + 10, y + 3, 40, 10, 0, 0, 7);
  x.fill();
  x.fillStyle = lin(x, a - 21, 0, a + 21, 0, [[0, '#d98a3c'], [0.35, '#8c3f12'], [1, '#3a1606']]); // prettier-ignore
  x.fillRect(a - 20, y - 62, 40, 58);
  x.fillStyle = 'rgba(255,246,226,.16)';
  x.fillRect(a - 21, y - 76, 42, 16);
  x.fillStyle = 'rgba(255,250,236,.5)';
  x.fillRect(a - 17, y - 74, 3, 68);
  x.strokeStyle = lin(x, a - 24, 0, a + 24, 0, KOV);
  x.lineWidth = 4;
  x.strokeRect(a - 22, y - 38, 44, 36);
  x.beginPath();
  x.arc(a + 32, y - 20, 13, -1.6, 1.6);
  x.stroke();
  for (let i = -14; i < 18; i += 9) {
    x.beginPath();
    x.moveTo(a + i, y - 37);
    x.lineTo(a + i, y - 3);
    x.lineWidth = 1.6;
    x.stroke();
  }
}
/** Ručička, která ukazuje, jak nahlas se mluví. */
const RUKA = [598, STOJI - 40] as const;
function merak(x: Ctx) {
  const [a, y] = RUKA;
  x.fillStyle = 'rgba(0,0,0,.5)';
  x.fillRect(a - 62, y + 32, 140, 14);
  rr(x, a - 66, y - 52, 132, 90, 8);
  x.fillStyle = lin(x, a - 66, y - 52, a + 66, y + 38, [[0, '#4a4338'], [0.4, '#28241e'], [1, '#100e0c']]); // prettier-ignore
  x.fill();
  x.strokeStyle = 'rgba(255,236,196,.22)';
  x.lineWidth = 1.4;
  x.stroke();
  rr(x, a - 55, y - 42, 110, 62, 5);
  x.fillStyle = lin(x, a - 55, y - 42, a + 55, y + 20, [[0, '#f4e2b4'], [1, '#a98a4e']]); // prettier-ignore
  x.fill();
  x.lineWidth = 2.4;
  for (const [c, a0, a1] of [
    ['#2a1d0c', -2.45, -1.15],
    ['#a92812', -1.15, -0.7]
  ] as [string, number, number][]) {
    x.strokeStyle = c;
    x.beginPath();
    x.arc(a, y + 24, 50, a0, a1);
    x.stroke();
  }
  x.fillStyle = '#2a1d0c';
  x.font = "11px 'PT Mono'";
  x.textAlign = 'center';
  x.fillText('УРОВЕНЬ', a, y + 12);
}

interface Scena {
  /** co se nehýbe: zeď s oknem, stůl s věcmi */ zed: HTMLCanvasElement;
  okna: HTMLCanvasElement[];
  stul: HTMLCanvasElement;
  mik: HTMLCanvasElement;
  /** měřítko a posun výkresu na plátno */ k: number;
  ox: number;
  oy: number;
  /** kde je lampa, přijímač a okno */ la: number;
  pr: number;
  ok: [number, number, number, number];
  /** odkud je vidět */ vl: number;
  vr: number;
  vt: number;
}
function postav(w: number, h: number, kde: Odkud): Scena {
  const k = Math.max(w / SI, h / VY),
    ox = (w - SI * k) / 2,
    oy = h - VY * k,
    vl = Math.max(0, -ox / k),
    vr = Math.min(SI, (w - ox) / k),
    vt = Math.max(0, -oy / k),
    nova = (): [HTMLCanvasElement, Ctx] => {
      const c = plocha(w, h),
        x = c.getContext('2d')!;
      x.setTransform(k, 0, 0, k, ox, oy);
      return [c, x];
    },
    r = rng(kde === 'vez' ? 77 : 31),
    [zed, x] = nova(),
    O = [0, 1, 2, 3].map(nova),
    [stul, y] = nova(),
    [mik, z] = nova(),
    la = Math.max(196, vl + 118),
    pr = Math.min(1128, vr - PW - 14),
    ok: [number, number, number, number] =
      kde === 'vez' ? [vl - 10, vt + 96, vr - vl + 20, 440 - vt * 0.7] : [548, vt * 0.7 + 118, 504, 322 - vt * 0.3];
  // ——— zeď ———
  x.fillStyle = lin(x, 0, vt, 0, HRANA, [[0, '#0b0a09'], [1, kde === 'vez' ? '#14120f' : '#1a150e']]); // prettier-ignore
  x.fillRect(vl, vt, vr - vl, HRANA - vt);
  if (kde === 'doma') {
    // kartony od vajec: nejlevnější studio na světě
    for (let j = 0; j * 33 + vt < HRANA; j++)
      for (let i = Math.floor(vl / 33) - 1; i * 33 < vr; i++) {
        const a = i * 33 + (j % 2) * 16 + 16,
          b = vt + j * 33 + 16;
        x.fillStyle = rad(x, a, b, 0, 16, [[0, 'rgba(116,99,72,.5)'], [0.5, 'rgba(62,52,37,.42)'], [1, 'rgba(8,6,4,.62)']], a - 5, b - 2); // prettier-ignore
        x.fillRect(a - 17, b - 17, 34, 34);
      }
    // deka, aby to nebylo slyšet dolů
    x.fillStyle = lin(x, vr - 330, 0, vr, 0, [[0, 'rgba(52,18,12,0)'], [0.16, 'rgba(58,22,15,.96)'], [1, 'rgba(30,11,8,.98)']]); // prettier-ignore
    x.fillRect(vr - 330, vt, 330, HRANA - vt);
    for (let i = 0; i < 9; i++) {
      const a = vr - 290 + i * 34;
      x.fillStyle = lin(x, a, 0, a + 34, 0, [[0, 'rgba(0,0,0,.5)'], [0.5, 'rgba(130,60,40,.14)'], [1, 'rgba(0,0,0,.42)']]); // prettier-ignore
      x.fillRect(a, vt, 34, HRANA - vt);
    }
  }
  // ——— okno do noci ———
  const [a, b, cw, ch] = ok;
  x.save();
  x.beginPath();
  x.rect(a, b, cw, ch);
  x.clip();
  O.forEach(([, o]) => (o.beginPath(), o.rect(a, b, cw, ch), o.clip()));
  x.fillStyle = lin(x, 0, b, 0, b + ch, [[0, '#04060d'], [0.6, '#0d1428'], [1, '#27263a']]); // prettier-ignore
  x.fillRect(a, b, cw, ch);
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(214,226,255,${r() ** 2 * 0.7})`;
    x.fillRect(a + r() * cw, b + r() * ch * 0.6, 1.4, 1.4);
  }
  const L = O.map(o => o[1]);
  if (kde === 'vez') {
    veze(x, L[0], a, a + cw, b + ch - 26);
    domy(x, L, r, a, a + cw, b + ch - 6, 1);
  } else {
    domy(x, L, r, a, a + cw, b + ch - 4, 1.25);
    // vlastní stožár na dvoře
    x.strokeStyle = '#02040a';
    x.lineWidth = 3;
    const m = a + cw * 0.8;
    x.beginPath();
    x.moveTo(m - 17, b + ch);
    x.lineTo(m, b + 46);
    x.lineTo(m + 17, b + ch);
    for (let j = 0; j < 9; j++) {
      const q = b + ch - j * 30,
        s = 17 * (1 - j / 9.6);
      x.moveTo(m - s, q);
      x.lineTo(m + s * 0.86, q - 30);
    }
    x.stroke();
  }
  x.restore();
  // rám
  const sl = kde === 'vez' ? 8 : 2;
  for (let i = 0; i <= sl; i++) {
    const q = a + (cw / sl) * i;
    x.fillStyle = lin(x, q - 8, 0, q + 8, 0, kde === 'vez' ? [[0, '#23262a'], [0.4, '#0c0d0f'], [1, '#050506']] : [[0, '#4a3a24'], [0.5, '#241a0f'], [1, '#0e0a06']]); // prettier-ignore
    x.fillRect(q - 8, b - 8, 16, ch + 16);
  }
  for (const q of [b - 12, b + ch - 2]) {
    x.fillStyle = kde === 'vez' ? '#101214' : '#2a1f12';
    x.fillRect(a - 8, q, cw + 16, 14);
    x.fillStyle = 'rgba(255,230,190,.09)';
    x.fillRect(a - 8, q, cw + 16, 1.6);
  }
  // ——— stůl ———
  y.fillStyle = lin(y, 0, HRANA, 0, VY, [[0, '#17100a'], [0.1, '#2a1c10'], [0.42, '#1c120a'], [1, '#080503']]); // prettier-ignore
  y.fillRect(vl, HRANA, vr - vl, VY - HRANA);
  for (let i = 0; i < 70; i++) {
    y.strokeStyle = `rgba(${r() < 0.5 ? '0,0,0' : '255,196,120'},${r() * 0.07})`;
    y.lineWidth = 1 + r() * 2;
    const q = HRANA + 8 + r() ** 1.4 * 300;
    y.beginPath();
    y.moveTo(vl, q);
    y.bezierCurveTo(500, q + r() * 8 - 4, 1100, q + r() * 10 - 5, vr, q + r() * 6 - 3);
    y.stroke();
  }
  y.fillStyle = 'rgba(255,206,140,.16)';
  y.fillRect(vl, HRANA, vr - vl, 1.8);
  // podložka pod mikrofonem
  y.beginPath();
  y.moveTo(470, HRANA + 26);
  y.lineTo(1100, HRANA + 26);
  y.lineTo(1190, VY);
  y.lineTo(380, VY);
  y.closePath();
  y.fillStyle = lin(y, 0, HRANA + 26, 0, VY, [[0, '#0f2119'], [1, '#050c09']]); // prettier-ignore
  y.fill();
  y.strokeStyle = 'rgba(200,170,96,.2)';
  y.lineWidth = 2;
  y.stroke();
  lampa(y, la);
  if (vr - vl > 1180) caj(y, 1046);
  if (RUKA[0] - 70 > la + 130) merak(y);
  mikrofon(z);
  return { zed, okna: O.map(o => o[0]), stul, mik, k, ox, oy, la, pr, ok, vl, vr, vt };
}

const spi = (ms: number) => new Promise<void>(d => setTimeout(d, ms));
/** Jak dlouho se drží slovo, než přijde další. */
const slovoMs = (w: string) => 92 + w.length * 27 + (/[.?!]$/.test(w) ? 420 : /[,…]$/.test(w) ? 220 : 0);

export function studioOkno(G: Hra, kde: Odkud) {
  const ui = G.ui as Ui,
    w = ui.win(
      'studio',
      '<div class="sdo"><canvas class="sdc"></canvas><div class="sdt"></div><div class="sdm"></div><div class="sdl"></div></div>',
      { cls: 'sdw' }
    ),
    [e, c, ttE, mE, lE] = ['.sdo', '.sdc', '.sdt', '.sdm', '.sdl'].map(q => w.querySelector(q) as HTMLElement),
    pl = c as HTMLCanvasElement,
    x = pl.getContext('2d')!,
    P = pristroj(),
    /** červená záře na mikrofonu */ cer = plocha(1, 1),
    V: Vzh = { x: R.f(30, 70), zhav: 0, svit: 0, sig: 0, sum: 0, hlas: 0, zap: false, zn: [], tuseni: [], moskva: 0 };
  let zive = true,
    sc: Scena,
    kz = pasky()[0] || '',
    /** co se zrovna děje */ stav: 'vybira' | 'mluvi' | 'ceka' | 'konec' = 'vybira',
    /** kdo klikne, přeskočí na další část */ skok = 0,
    cerv = 0,
    cervC = 0,
    /** kolik lidí venku poslouchá 0–1 */ posl = S.vys?.n ? 0.24 : 0.1,
    poslC = posl,
    hlas = 0,
    hlasC = 0,
    ruka = 0,
    odp = 0,
    cil: { x: number; v: number; hotovo: () => void } | null = null,
    zapC = 0,
    sumC = 0,
    sigC = 0,
    raf = 0,
    ted = performance.now(),
    eterZ = false,
    zbyva: (() => void) | null = null;
  const vlocky = Array.from({ length: 70 }, () => [R(), R(), 0.35 + R() * 0.65, R() * 7]),
    prach = Array.from({ length: 26 }, () => [R(), R(), R() * 7, 0.4 + R() * 0.6]),
    para = Array.from({ length: 6 }, (_, i) => i / 6);

  // ——— obraz ———
  const rozmer = () => {
      const d = Math.min(2, devicePixelRatio || 1),
        q = pl.getBoundingClientRect();
      pl.width = Math.max(320, Math.round(q.width * d));
      pl.height = Math.max(240, Math.round(q.height * d));
      sc = postav(pl.width, pl.height, kde);
      P.jemnost(Math.min(3, sc.k * 1.06));
      // červený mikrofon: jen to, co je blíž světlu
      const m = sc.mik;
      cer.width = m.width;
      cer.height = m.height;
      const y = cer.getContext('2d')!;
      y.drawImage(m, 0, 0);
      y.globalCompositeOperation = 'source-atop';
      y.setTransform(sc.k, 0, 0, sc.k, sc.ox, sc.oy);
      y.fillStyle = lin(y, 0, MY - 150, 0, STOJI, [[0, 'rgba(255,58,24,.86)'], [0.4, 'rgba(210,30,10,.5)'], [1, 'rgba(120,12,4,.22)']]); // prettier-ignore
      y.fillRect(MX - 200, MY - 160, 400, 480);
      y.setTransform(1, 0, 0, 1, 0, 0);
      y.globalCompositeOperation = 'source-over';
    },
    kresli = (now: number) => {
      const { k, ox, oy, la, pr, ok, vl, vr, vt } = sc,
        cela = (q: HTMLCanvasElement, a = 1) => {
          if (a <= 0.01) return;
          x.globalAlpha = Math.min(1, a);
          x.drawImage(q, 0, 0);
          x.globalAlpha = 1;
        },
        t = now / 1000,
        /** plamínek v žárovce */ bl = (0.94 + 0.04 * Math.sin(t * 7.3) + 0.02 * Math.sin(t * 31)) * (1 - 0.42 * odp);
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.globalCompositeOperation = 'copy';
      x.drawImage(sc.zed, 0, 0);
      x.globalCompositeOperation = 'lighter';
      sc.okna.forEach((o, i) => cela(o, clamp(posl * 4 - i * 0.9) * (0.9 + 0.1 * Math.sin(t * 1.7 + i * 2))));
      x.globalCompositeOperation = 'source-over';
      x.setTransform(k, 0, 0, k, ox, oy);
      // sníh a červené světlo na stožáru
      x.save();
      x.beginPath();
      x.rect(ok[0], ok[1], ok[2], ok[3]);
      x.clip();
      for (const v of vlocky) {
        const a = ok[0] + ((((v[0] + Math.sin(t * 0.4 + v[3]) * 0.012 + t * 0.006 * v[2]) % 1) + 1) % 1) * ok[2],
          b = ok[1] + ((v[1] + t * 0.05 * v[2]) % 1) * ok[3];
        x.fillStyle = `rgba(220,230,255,${0.5 * v[2]})`;
        x.fillRect(a, b, 2.2 * v[2], 2.2 * v[2]);
      }
      if (kde === 'doma') {
        const a = ok[0] + ok[2] * 0.8,
          b = ok[1] + 44,
          z = Math.max(cerv, 0.25 + 0.75 * Math.max(0, Math.sin(t * 2.1)) ** 3);
        x.globalCompositeOperation = 'lighter';
        x.fillStyle = rad(x, a, b, 0, 46, [[0, `rgba(255,120,80,${z})`], [0.12, `rgba(255,50,24,${0.7 * z})`], [1, 'rgba(255,30,10,0)']]); // prettier-ignore
        x.fillRect(a - 46, b - 46, 92, 92);
        x.globalCompositeOperation = 'source-over';
      }
      x.restore();
      x.setTransform(1, 0, 0, 1, 0, 0);
      cela(sc.stul);
      x.setTransform(k, 0, 0, k, ox, oy);
      // světlo lampy: kužel na zdi, kaluž na stole
      const lx = la + 114,
        ly = STOJI - 206;
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = rad(x, lx + 40, ly + 30, 6, 470, [[0, `rgba(255,190,96,${0.42 * bl})`], [0.22, `rgba(255,160,64,${0.17 * bl})`], [1, 'rgba(255,130,40,0)']]); // prettier-ignore
      x.fillRect(vl, vt, 980, VY - vt);
      x.save();
      x.translate(lx + 190, STOJI + 34);
      x.scale(1, 0.3);
      x.fillStyle = rad(x, 0, 0, 20, 560, [[0, `rgba(255,198,112,${0.5 * bl})`], [0.4, `rgba(232,146,62,${0.2 * bl})`], [1, 'rgba(200,110,40,0)']]); // prettier-ignore
      x.fillRect(-620, -560, 1240, 1160);
      x.restore();
      for (const q of prach) {
        const a = lx - 60 + q[0] * 330 + Math.sin(t * 0.31 + q[2]) * 16,
          b = ly + 20 + ((q[1] + t * 0.013 * q[3]) % 1) * 210;
        x.fillStyle = `rgba(255,214,150,${(0.1 + 0.24 * Math.max(0, Math.sin(t * 0.8 + q[2] * 3))) * q[3] * bl})`;
        x.fillRect(a, b, 1.8, 1.8);
      }
      if (vr - vl > 1180)
        for (const q of para) {
          const u = (q + t * 0.09) % 1;
          x.fillStyle = rad(x, 1046 + Math.sin(t * 0.7 + q * 9) * 9 * u, STOJI - 74 - u * 84, 0, 12 + 26 * u, [[0, `rgba(255,226,190,${0.075 * Math.sin(u * 3.1)})`], [1, 'rgba(255,226,190,0)']]); // prettier-ignore
          x.fillRect(980, STOJI - 220, 140, 170);
        }
      x.globalCompositeOperation = 'source-over';
      // přijímač, který po každém slovu poslouchá, jestli někdo odpoví
      x.fillStyle = 'rgba(0,0,0,.55)';
      x.beginPath();
      x.ellipse(pr + PW / 2 + 8, STOJI + 24, PW * 0.55, 20, 0, 0, 7);
      x.fill();
      P.kresli(V, now);
      x.drawImage(P.c, pr, STOJI + 26 - PH * 1.04, PW * 1.04, PH * 1.04);
      if (RUKA[0] - 70 > la + 130) {
        const u = -2.4 + clamp(ruka) * 1.62;
        x.strokeStyle = '#160d04';
        x.lineWidth = 1.8;
        x.beginPath();
        x.moveTo(RUKA[0] + Math.cos(u) * 12, RUKA[1] + 24 + Math.sin(u) * 12);
        x.lineTo(RUKA[0] + Math.cos(u) * 55, RUKA[1] + 24 + Math.sin(u) * 55);
        x.stroke();
      }
      x.setTransform(1, 0, 0, 1, 0, 0);
      cela(sc.mik);
      cela(cer, cerv * (0.82 + 0.18 * hlas));
      x.setTransform(k, 0, 0, k, ox, oy);
      cedule(vt, t);
      if (cerv > 0.01) {
        x.globalCompositeOperation = 'lighter';
        x.fillStyle = rad(x, MX, vt + 60, 20, 860, [[0, `rgba(255,56,24,${0.34 * cerv})`], [0.3, `rgba(220,32,12,${0.15 * cerv})`], [1, 'rgba(160,10,4,0)']]); // prettier-ignore
        x.fillRect(vl, vt, vr - vl, VY - vt);
        x.globalCompositeOperation = 'source-over';
      }
      // okraje mizí ve tmě; když se čeká na odpověď, zbude jen přijímač
      x.fillStyle = rad(x, MX, 470, 420, 1010, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.86)']]); // prettier-ignore
      x.fillRect(vl, vt, vr - vl, VY - vt);
      if (odp > 0.01) {
        x.fillStyle = rad(x, pr + PW / 2, STOJI - 120, 190, 760, [[0, 'rgba(0,0,0,0)'], [1, `rgba(0,0,0,${0.62 * odp})`]]); // prettier-ignore
        x.fillRect(vl, vt, vr - vl, VY - vt);
      }
    },
    cedule = (vt: number, t: number) => {
      const y = vt + 18,
        on = cerv * (0.95 + 0.05 * Math.sin(t * 40));
      x.fillStyle = '#0b0a09';
      for (const s of [-70, 70]) x.fillRect(MX + s - 2, vt, 4, 20);
      rr(x, MX - 126, y, 252, 66, 9);
      x.fillStyle = lin(x, 0, y, 0, y + 66, [[0, '#3a3631'], [1, '#131210']]); // prettier-ignore
      x.fill();
      rr(x, MX - 118, y + 8, 236, 50, 5);
      x.fillStyle = `rgb(${34 + 214 * on},${8 + 38 * on},${6 + 16 * on})`;
      x.fill();
      if (on > 0.02) {
        x.shadowColor = '#ff3a18';
        x.shadowBlur = 60 * on * sc.k;
        x.fill();
        x.shadowBlur = 0;
      }
      x.font = "34px 'Russo One'";
      x.textAlign = 'center';
      (x as any).letterSpacing = '16px';
      x.fillStyle = `rgba(255,${120 + 120 * on},${96 + 130 * on},${0.24 + 0.76 * on})`;
      x.fillText('ЭФИР', MX + 8, y + 45);
      (x as any).letterSpacing = '0px';
    },
    tik = (now: number) => {
      if (!zive) return;
      const dt = Math.min(0.05, (now - ted) / 1000);
      ted = now;
      const k = (a: number, b: number, r: number) => a + (b - a) * (1 - Math.exp(-dt * r));
      cerv = k(cerv, cervC, 16);
      posl = k(posl, poslC, 0.7);
      hlas = k(hlas, hlasC * (0.45 + 0.55 * Math.abs(Math.sin(now / 71) * Math.sin(now / 173))), 18);
      ruka = k(ruka, hlas * 1.05, 9);
      odp = k(odp, stav === 'ceka' ? 1 : 0, 1.6);
      V.zap = zapC > 0;
      V.zhav = k(V.zhav, zapC, zapC ? 1.5 : 3);
      V.svit = k(V.svit, zapC, zapC ? 2.2 : 4);
      V.sum = k(V.sum, sumC, 4);
      V.sig = k(V.sig, sigC, 5);
      V.hlas = stav === 'ceka' ? hlas : 0;
      if (cil) {
        const d = cil.x - V.x,
          q = Math.min(Math.abs(d), cil.v * dt * (0.35 + 0.65 * clamp(Math.abs(d) / 9)));
        V.x += Math.sign(d) * q;
        if (Math.abs(d) < 0.06) {
          const f = cil.hotovo;
          cil = null;
          f();
        }
      }
      if (eterZ) audio.eter(true, { x: V.x, v: V.zhav * (0.16 + 0.7 * V.sum) });
      kresli(now);
      raf = requestAnimationFrame(tik);
    };

  // ——— listy na stole ———
  const tip = (v: Volba) => T(v.cs, v.ne ? v.ne[0].toUpperCase() + v.ne.slice(1) + '.' : v.ja.join(' ').replace(/"/g, '”'), [['co to udělá', v.co]]),
    listy = () => {
      const L = volby(kde, kz),
        ne = tedNe(kde),
        list = (v: Volba, i: number) => {
          const nej = !!(ne || v.ne);
          return `<div class="sdi ${nej ? 'ne' : ''}" ${nej ? '' : `tabindex="0" role="button" data-r="${v.id}"`} style="--r:${[-1.1, 0.7, -0.5, 0.9, -0.8, 0.6, -0.9][i]}deg;--j:${(1.02 - i * 0.045).toFixed(2)}" ${tip(v)}>${ic(v.ic)}<b>${v.cs}</b>${
            v.id === 'hudba' && kz
              ? `<div class="sdk">${pasky().length > 1 ? '<button data-kz="-1">‹</button>' : ''}<span>${STANICE[kz].kazeta}</span>${pasky().length > 1 ? '<button data-kz="1">›</button>' : ''}</div>`
              : ''
          }<p>${v.ne || v.co}</p></div>`;
        },
        [smir, vyzva] = L.slice(-2),
        pan = panDomova(),
        pul = (v: Volba) => `<button data-r="${v.id}" ${ne || v.ne ? 'disabled' : ''} ${tip(v)}>${ic(v.ic)}<b>${v.cs}</b><p>${v.co}</p></button>`;
      lE.innerHTML =
        L.slice(0, -2).map(list).join('') +
        `<div class="sdi sdp ${ne || smir.ne ? 'ne' : ''}" style="--r:-.9deg;--j:.76">${
          pan
            ? `<h4>${tvarPana(pan)}${jmenoPana(pan)}</h4>${smir.ne ? `<p>${smir.ne}</p>` : pul(smir) + pul(vyzva)}`
            : `${ic('crown')}<b>Vzkaz pánovi</b><p>${smir.ne}</p>`
        }</div>`;
      ttE.innerHTML = `<h2>${kde === 'vez' ? 'OSTANKINO' : 'VYSÍLAČ ' + (misto(S.city)?.cs || '').toUpperCase()}</h2>${ne ? `<span class="ne">${ic('clock')}${ne}</span>` : ''}${bezi()
        .map(b => `<span>${ic(b.ic)}${b.cs} <em>${b.za}</em></span>`)
        .join('')}`;
    };

  // ——— řeč a odpověď ———
  /** Čeká, dokud hráč nekliknutím nepřeskočí dál. */
  const cekej = async (ms: number) => {
      const s = skok,
        do_ = performance.now() + ms;
      while (zive && skok === s && performance.now() < do_) await spi(Math.min(60, Math.max(1, do_ - performance.now())));
    },
    /** Slovo po slovu do řádku dole; po přeskočení tam stojí celá věta. */
    rekni = async (t: string, cls: string, pod: string, zvuk: (v: string, i: number) => void, tvar = '') => {
      const s = skok,
        W = t.split(' ');
      mE.innerHTML = `${tvar}<div><p class="${cls}"></p>${pod ? `<small style="opacity:0">${pod}</small>` : ''}</div>`;
      const p = mE.querySelector('p')!;
      let veta = 0,
        zac = true;
      hlasC = 1;
      for (const [i, q] of W.entries()) {
        if (!zive) return;
        if (zac) {
          const konec = W.findIndex((z, j) => j >= i && /[.?!]$/.test(z));
          zvuk(W.slice(i, konec < 0 ? undefined : konec + 1).join(' '), veta++);
        }
        zac = /[.?!]$/.test(q);
        p.insertAdjacentHTML('beforeend', q === '…' ? '<i class="sds"></i> ' : `<span>${q}</span> `);
        hlasC = zac ? 0.1 : 1;
        if (skok === s) await cekej(slovoMs(q));
      }
      hlasC = 0;
      const m = mE.querySelector('small');
      if (m) ((m.style.transition = 'opacity .5s'), (m.style.opacity = '1'));
    },
    najed = (kam: number, v: number) => new Promise<void>(d => (cil = { x: kam, v, hotovo: d })),
    pust = (o: Odpoved) =>
      rekni(
        o.t.includes('…') ? o.t : `„${o.t}“`,
        'od',
        [o.cs, o.kde].filter(Boolean).join(' · '),
        (v, i) => {
          if (o.pan) promluv({ id: 'pan_' + o.pan, f: !!o.d.zena, vek: 52 }, v, -0.5, 0.75);
          else if (!i) audio.vlna(o.d, { radio: true, sig: 0.86, v: 0.95 });
        },
        o.pan ? tvarPana(o.pan) : ''
      ),
    jed = async (v: Volba) => {
      stav = 'mluvi';
      e.classList.add('mluvi');
      ui.tip?.hide();
      audio.sfx('paper');
      audio.ztis(0);
      const vys: Vysledek = vysli(G, v.id, kde, v.kz);
      // kdo odejde dřív, než někdo odpoví, se aspoň dozví, co jeho slovo udělalo
      zbyva = () => ui.toast(vys.t, v.ic, 1);
      for (const o of vys.od) if (!o.pan) audio.priprav(o.d);
      await cekej(850);
      // tři cvaknutí a svítí to
      for (let i = 0; i < 3 && zive; i++) {
        audio.sfx('ui_rele', { vol: 0.5, rate: 1 + i * 0.05 });
        cervC = 0.16;
        await cekej(120);
        cervC = 0;
        await cekej(420);
      }
      if (!zive) return;
      audio.sfx('paka', { vol: 0.8 });
      cervC = 1;
      poslC = kde === 'vez' ? 0.55 : 0.4;
      await cekej(700);
      await rekni(v.ja.join(' '), 'ja', '', (q, i) =>
        promluv(
          { id: 'ja' + S.name, f: !!S.zena, vek: 34 },
          q,
          v.id === 'vyzva' ? -0.4 : v.id === 'hudba' || v.id === 'lide' ? 0.5 : 0,
          i ? 0.62 : 0.7
        )
      );
      if (!zive) return;
      if (v.kz) {
        // písnička jde do celé země: kousek si ji poslechne i ten, kdo ji pustil
        audio.ztis(1);
        audio.kazeta(v.kz);
        hlasC = 0.8;
        mE.innerHTML = `<div><p class="ja"><span>${STANICE[v.kz].kazeta}</span></p><small>${STANICE[v.kz].kdo}</small></div>`;
        poslC = 0.8;
        await cekej(9000);
        if (!zive) return;
        audio.kazeta(null);
        audio.ztis(0);
        hlasC = 0;
      } else await cekej(900);
      if (!zive) return;
      audio.sfx('paka', { vol: 0.7, rate: 0.84 });
      cervC = 0;
      mE.innerHTML = '';
      // ticho. Nikdo neví, jestli to někdo slyšel
      stav = 'ceka';
      await cekej(2300);
      if (!zive) return;
      zapC = 1;
      eterZ = true;
      audio.sfx('elektronky', { vol: 0.5 });
      sumC = 1;
      await cekej(1500);
      for (const [i, o] of vys.od.entries()) {
        if (!zive) return;
        const s = skok;
        // jehla napřed tápe jinde, a teprve pak zachytí hlas
        if (!i && skok === s) {
          await Promise.race([najed(clamp(o.x + (o.x > 50 ? -26 : 26), 3, 97), 17), cekej(2600)]);
          sigC = 0.34;
          await cekej(420);
          sigC = 0;
          await cekej(380);
        }
        if (!zive) return;
        await Promise.race([najed(o.x, i ? 60 : 15), cekej(i ? 900 : 3400)]);
        cil = null;
        V.x = o.x;
        sumC = 0.18;
        sigC = 0.97;
        poslC = Math.min(1, poslC + 0.2);
        audio.sfx('eter_klik', { vol: 0.35 });
        await cekej(340);
        await pust(o);
        if (skok === s) await cekej(i || vys.od.length < 2 ? 1500 : 2100);
        else await spi(700);
        audio.vlna(null);
        sigC = 0;
        sumC = 0.75;
        await cekej(vys.od[i + 1] ? 420 : 500);
      }
      if (!zive) return;
      konec(v, vys);
    },
    konec = (v: Volba, vys: Vysledek) => {
      stav = 'konec';
      zbyva = null;
      sumC = 0.3;
      const r = vys.h
        ? `<button class="bt g" data-nal>${ic('radio')}Naladit</button><button class="bt" data-dost>Zhasnout</button>`
        : `<button class="bt g" data-dost>${ic('bulb')}Zhasnout</button>`;
      mE.style.opacity = '.55';
      e.insertAdjacentHTML('beforeend', `<div class="sdv">${ic(v.ic)}<span>${vys.t}</span>${r}</div>`);
      audio.sfx('razitko', { vol: 0.4 });
      ui.hud();
    },
    zvol = (id: Rec) => {
      if (stav !== 'vybira') return;
      const v = volby(kde, kz).find(q => q.id === id);
      if (v && !v.ne && !tedNe(kde)) void jed(v);
    };

  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const f = (q: string) => (ev.target as HTMLElement).closest(q) as HTMLElement | null;
    if (f('[data-nal]')) {
      ui.close();
      return ui.radio();
    }
    if (f('[data-dost]')) {
      audio.sfx('close');
      return ui.close();
    }
    const b = f('[data-kz]');
    if (b && stav === 'vybira') {
      const L = pasky();
      kz = L[(L.indexOf(kz) + +b.dataset.kz! + L.length) % L.length];
      audio.sfx('click');
      return listy();
    }
    const q = f('[data-r]');
    if (q && stav === 'vybira') return zvol(q.dataset.r as Rec);
    if (stav === 'mluvi' || stav === 'ceka') skok++;
  });
  ui.klav = (k: string, ev: KeyboardEvent) => {
    if (ev.repeat) return true;
    if (stav === 'vybira') {
      const cil = document.activeElement?.closest?.('[data-r]') as HTMLElement | null;
      if ((k === 'enter' || k === ' ') && cil && e.contains(cil)) return (zvol(cil.dataset.r as Rec), true);
      if (/^[1-7]$/.test(k)) {
        const L: Rec[] = ['lide', 'ceny', 'hudba', 'tma', 'ruce', 'kdo', 'smir'];
        return (zvol(L[+k - 1]), true);
      }
      return false;
    }
    if (k === 'enter' || k === ' ') {
      if (stav === 'konec') (e.querySelector('.sdv .g') as HTMLElement)?.click();
      else skok++;
      return true;
    }
    return false;
  };
  addEventListener('resize', rozmer);
  ui.po = () => {
    zive = false;
    cancelAnimationFrame(raf);
    removeEventListener('resize', rozmer);
    audio.vlna(null);
    audio.eter(false);
    if (audio.hraje?.co === 'kazeta' && stav === 'mluvi') audio.kazeta(null);
    audio.ztis(1);
    zbyva?.();
  };
  audio.ztis(0.12);
  audio.sfx('elektronky', { vol: 0.3 });
  rozmer();
  // písmo na štítcích se napoprvé teprve načítá
  void document.fonts?.load("15px 'Russo One'", 'ЭХО').then(() => zive && rozmer());
  listy();
  raf = requestAnimationFrame(tik);
}
type Vzh = Parameters<ReturnType<typeof pristroj>['kresli']>[0];
