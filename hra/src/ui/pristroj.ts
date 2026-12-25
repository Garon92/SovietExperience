// Přijímač Сверчок: bakelit, mosaz a stupnice, která svítí jen kolem jehly. Tohle ho jen kreslí, ladění je v naslouch.
import { MOSKVA_X, NA_STUPNICI, STANICE, khz } from '../data/radio';
import { rng } from '../core/rng';

/** Rozměr v jednotkách rozhraní. */
export const PW = 380,
  PH = 266;
/** Sklo stupnice, okénko s elektronkami, plátno, páčka a knoflík. */
export const SKLO = [25, 26, 330, 122] as const,
  KNOF = [320, 207, 41] as const,
  PACKA = [22, 222, 86, 32] as const,
  OKO = [193, 207, 22] as const;
const X0 = SKLO[0] + 14,
  XS = (SKLO[2] - 28) / 100;
/** Místo na stupnici (0–100) na bod v plátně a zpátky. */
export const naPx = (x: number) => X0 + x * XS,
  zPx = (px: number) => Math.max(0, Math.min(100, (px - X0) / XS));

export interface Vzhled {
  /** kde stojí jehla (0–100) */ x: number;
  /** jak jsou žhavé elektronky 0–1 */ zhav: number;
  /** jak svítí stupnice 0–1 */ svit: number;
  /** magické oko: 0 nic, 1 dosednuto */ sig: number;
  /** kolik je v tom šumu 0–1 */ sum: number;
  /** zrovna se mluví 0–1 */ hlas: number;
  zap: boolean;
  /** hlasy, které hráč na stupnici našel */ zn: { x: number; b: string; on: boolean }[];
  /** teplejší místo na skle: tam ještě někdo je */ tuseni: number[];
  /** štítek Moskvy se rozsvítí, když jehla dojde až k ní, 0–1 */ moskva: number;
}
type Ctx = CanvasRenderingContext2D;
const FONT = "'Russo One'",
  PI = Math.PI;
export const rr = (x: Ctx, a: number, b: number, w: number, h: number, r: number | number[]) => {
  x.beginPath();
  x.roundRect(a, b, w, h, r);
};
export const lin = (x: Ctx, a: number, b: number, c: number, d: number, L: [number, string][]) => {
  const g = x.createLinearGradient(a, b, c, d);
  for (const [k, b] of L) g.addColorStop(k, b);
  return g;
};
export const rad = (x: Ctx, a: number, b: number, r0: number, r: number, L: [number, string][], fx = a, fy = b) => {
  const g = x.createRadialGradient(fx, fy, r0, a, b, r);
  for (const [k, c] of L) g.addColorStop(k, c);
  return g;
};
/** Přechod staré mosazi. */
export const MOSAZ: [number, string][] = [
  [0, '#f4dc9c'],
  [0.18, '#c79a4c'],
  [0.42, '#7d5a22'],
  [0.6, '#d9b465'],
  [0.82, '#8a662b'],
  [1, '#4f3812']
];
/** Skříň: hrany a stíny napevno, ať se každý snímek kreslí jen to, co svítí. */
function skrin(R: number): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    r = rng(5);
  c.width = Math.ceil(PW * R);
  c.height = Math.ceil(PH * R);
  x.scale(R, R);
  const telo = () => rr(x, 5, 5, 370, 256, [36, 36, 15, 15]);
  telo();
  x.fillStyle = lin(x, 0, 5, 0, 261, [
    [0, '#8a5636'],
    [0.03, '#5d3520'],
    [0.14, '#3b2015'],
    [0.55, '#24120b'],
    [0.9, '#140905'],
    [1, '#0b0502']
  ]);
  x.fill();
  x.save();
  telo();
  x.clip();
  // mramorování bakelitu
  for (let i = 0; i < 90; i++) {
    const a = r() * 420 - 20,
      b = r() * 280,
      l = 40 + r() * 120;
    x.beginPath();
    x.moveTo(a, b);
    x.bezierCurveTo(a + l * 0.3, b + r() * 26 - 13, a + l * 0.7, b + r() * 26 - 13, a + l, b + r() * 18 - 9);
    x.lineWidth = 0.6 + r() * 3.4;
    x.strokeStyle = r() < 0.55 ? `rgba(255,170,110,${0.012 + r() * 0.035})` : `rgba(0,0,0,${0.05 + r() * 0.12})`;
    x.stroke();
  }
  // lesk horní hrany a boků
  x.fillStyle = rad(
    x,
    190,
    -46,
    0,
    250,
    [
      [0, 'rgba(255,226,190,.30)'],
      [0.32, 'rgba(255,214,170,.10)'],
      [0.6, 'rgba(255,200,150,0)']
    ],
    190,
    -46
  );
  x.fillRect(0, 0, PW, 60);
  for (const [a, b] of [
    [5, 20],
    [375, 360]
  ]) {
    x.fillStyle = lin(x, a, 0, b, 0, [
      [0, 'rgba(0,0,0,.55)'],
      [1, 'rgba(0,0,0,0)']
    ]);
    x.fillRect(Math.min(a, b), 0, 15, PH);
  }
  x.restore();
  rr(x, 6, 6, 368, 254, [35, 35, 14, 14]);
  x.lineWidth = 1.2;
  x.strokeStyle = lin(x, 0, 5, 0, 261, [
    [0, 'rgba(255,224,186,.65)'],
    [0.2, 'rgba(255,200,150,.16)'],
    [1, 'rgba(255,180,120,.05)']
  ]);
  x.stroke();
  // mosazná linka po obvodu
  rr(x, 13.5, 13.5, 353, 239, [28, 28, 9, 9]);
  x.lineWidth = 3;
  x.strokeStyle = 'rgba(0,0,0,.5)';
  x.stroke();
  x.lineWidth = 1.5;
  x.strokeStyle = lin(x, 0, 13, 380, 252, MOSAZ);
  x.stroke();

  // rám stupnice
  const [sx, sy, sw, sh] = SKLO;
  rr(x, sx - 7, sy - 7, sw + 14, sh + 14, 13);
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fill();
  rr(x, sx - 3, sy - 3, sw + 6, sh + 6, 10);
  x.lineWidth = 5;
  x.strokeStyle = lin(x, sx, sy, sx + sw * 0.5, sy + sh, MOSAZ);
  x.stroke();
  x.lineWidth = 0.8;
  x.strokeStyle = 'rgba(30,14,4,.9)';
  rr(x, sx - 0.4, sy - 0.4, sw + 0.8, sh + 0.8, 8);
  x.stroke();

  // plátno reproduktoru
  const [px, py, pw, ph] = [118, 162, 150, 90];
  rr(x, px - 3, py - 3, pw + 6, ph + 6, 11);
  x.fillStyle = 'rgba(0,0,0,.62)';
  x.fill();
  x.save();
  rr(x, px, py, pw, ph, 8);
  x.clip();
  x.fillStyle = '#4a3a22';
  x.fillRect(px, py, pw, ph);
  for (let i = 0; i < pw; i += 2)
    for (let j = 0; j < ph; j += 2) {
      const k = ((i >> 1) + (j >> 1)) % 2;
      x.fillStyle = k ? `rgba(196,160,96,${0.16 + r() * 0.2})` : `rgba(18,10,2,${0.3 + r() * 0.25})`;
      x.fillRect(px + i, py + j, 2, 2);
    }
  x.fillStyle = rad(x, px + pw / 2, py + ph / 2, 10, 92, [
    [0, 'rgba(0,0,0,.05)'],
    [1, 'rgba(0,0,0,.72)']
  ]);
  x.fillRect(px, py, pw, ph);
  // mosazné lišty přes plátno
  for (const y of [178, 236]) {
    x.fillStyle = 'rgba(0,0,0,.55)';
    x.fillRect(px, y + 2, pw, 3);
    x.fillStyle = lin(x, 0, y - 2, 0, y + 2, [
      [0, '#f0d694'],
      [0.5, '#a67c37'],
      [1, '#5b4117']
    ]);
    x.fillRect(px, y - 2, pw, 4);
  }
  x.restore();
  // objímka oka
  const [ox, oy, or] = OKO;
  x.beginPath();
  x.arc(ox, oy + 2, or + 8, 0, 7);
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fill();
  x.beginPath();
  x.arc(ox, oy, or + 5.5, 0, 7);
  x.fillStyle = lin(x, ox - 24, oy - 26, ox + 20, oy + 26, MOSAZ);
  x.fill();
  x.beginPath();
  x.arc(ox, oy, or + 1.2, 0, 7);
  x.fillStyle = '#0a0703';
  x.fill();
  // jméno
  x.font = `8.5px ${FONT}`;
  x.textAlign = 'center';
  x.fillStyle = 'rgba(0,0,0,.7)';
  (x as any).letterSpacing = '2.6px';
  x.fillText('СВЕРЧОК', ox + 1.3, 247.8);
  x.fillStyle = lin(x, 0, 240, 0, 249, [
    [0, '#f6e2a8'],
    [1, '#a57c38']
  ]);
  x.fillText('СВЕРЧОК', ox + 1.3, 247);
  (x as any).letterSpacing = '0px';

  // okénko do skříně: někdo ho kdysi opravoval a už nezakryl
  rr(x, 19, 159, 88, 58, 8);
  x.fillStyle = 'rgba(0,0,0,.6)';
  x.fill();
  rr(x, 22, 162, 82, 52, 6);
  x.fillStyle = lin(x, 0, 162, 0, 214, [
    [0, '#050302'],
    [1, '#120a05']
  ]);
  x.fill();
  x.lineWidth = 1;
  x.strokeStyle = 'rgba(214,168,92,.35)';
  x.stroke();
  // patice
  for (const e of [44, 82]) {
    rr(x, e - 9, 206, 18, 8, 2);
    x.fillStyle = lin(x, e - 9, 0, e + 9, 0, [
      [0, '#1a100a'],
      [0.4, '#4a3524'],
      [1, '#120a06']
    ]);
    x.fill();
  }
  // páčka: štítek a zdířka
  rr(x, 24, 226, 40, 22, 4);
  x.fillStyle = 'rgba(0,0,0,.55)';
  x.fill();
  rr(x, 24, 225, 40, 21, 4);
  x.fillStyle = lin(x, 24, 225, 60, 246, MOSAZ);
  x.fill();
  rr(x, 33, 231, 22, 9, 4.5);
  x.fillStyle = '#0c0603';
  x.fill();
  x.font = `8px ${FONT}`;
  x.textAlign = 'left';
  (x as any).letterSpacing = '1.2px';
  x.fillStyle = 'rgba(226,190,124,.72)';
  x.fillText('СЕТЬ', 70, 239);
  (x as any).letterSpacing = '0px';
  // lůžko knoflíku a rysky kolem něj
  const [kx, ky, kr] = KNOF;
  x.beginPath();
  x.arc(kx, ky, kr + 5, 0, 7);
  x.fillStyle = 'rgba(0,0,0,.45)';
  x.fill();
  x.strokeStyle = 'rgba(214,168,92,.5)';
  x.lineWidth = 1.1;
  for (let i = 0; i <= 10; i++) {
    const a = PI * 0.75 + (i / 10) * PI * 1.5,
      z = i % 5 ? 3 : 5;
    x.beginPath();
    x.moveTo(kx + Math.cos(a) * (kr + 5), ky + Math.sin(a) * (kr + 5));
    x.lineTo(kx + Math.cos(a) * (kr + 5 + z), ky + Math.sin(a) * (kr + 5 + z));
    x.stroke();
  }
  return c;
}
/** Vroubkovaný věnec knoflíku, jediné, co se na něm otáčí. */
function venec(R: number): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    k = KNOF[2] + 2;
  c.width = c.height = Math.ceil(2 * k * R);
  x.scale(R, R);
  x.translate(k, k);
  x.beginPath();
  const n = 44;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * 2 * PI,
      q = i % 2 ? KNOF[2] : KNOF[2] - 2.2;
    x.lineTo(Math.cos(a) * q, Math.sin(a) * q);
  }
  x.closePath();
  x.fillStyle = '#21120a';
  x.fill();
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.25) / n) * 2 * PI;
    x.strokeStyle = 'rgba(255,196,140,.17)';
    x.lineWidth = 1.1;
    x.beginPath();
    x.moveTo(Math.cos(a) * (KNOF[2] - 9), Math.sin(a) * (KNOF[2] - 9));
    x.lineTo(Math.cos(a) * (KNOF[2] - 1), Math.sin(a) * (KNOF[2] - 1));
    x.stroke();
  }
  // ryska na víčku
  x.fillStyle = '#ffe6b0';
  x.beginPath();
  x.roundRect(-1.3, -30, 2.6, 11, 1.3);
  x.fill();
  return c;
}
/** Písmo stupnice: jména měst, pravítko a čísla. Kreslí se dvakrát, jednou tmavé a jednou rozsvícené. */
function pismo(R: number, sv: boolean): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    [sx, sy, sw, sh] = SKLO,
    J = sv ? '#ffd796' : '#c98f45',
    M = sv ? '#ffa27c' : '#c4603c';
  c.width = Math.ceil(sw * R);
  c.height = Math.ceil(sh * R);
  x.scale(R, R);
  x.translate(-sx, -sy);
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const Y = sy + 93,
    mx = naPx(MOSKVA_X);
  // pravítko
  x.fillStyle = x.strokeStyle = J;
  x.fillRect(X0 - 5, Y, 100 * XS + 10, 1);
  for (let i = 0; i <= 100; i++) {
    const h = i % 10 ? (i % 5 ? 3.5 : 6) : 9;
    x.globalAlpha = i % 5 ? 0.5 : 0.95;
    x.fillRect(naPx(i) - 0.45, Y - h, 0.9, h);
  }
  x.globalAlpha = 0.85;
  x.font = "8.5px 'PT Mono'";
  for (let i = 5; i <= 95; i += 10) x.fillText(String(Math.round(khz(i) / 10) * 10), naPx(i), Y + 11);
  x.textAlign = 'left';
  // města ve čtyřech řadách, od každého vlásek k pravítku
  x.textAlign = 'center';
  const L = NA_STUPNICI.map(k => STANICE[k]);
  x.font = `9.3px ${FONT}`;
  L.forEach((s, i) => {
    const X = naPx(s.x),
      y = sy + 13 + (i % 4) * 14.2,
      t = s.ru.toUpperCase(),
      w = x.measureText(t).width / 2;
    x.globalAlpha = 1;
    x.fillText(t, Math.max(sx + 7 + w, Math.min(sx + sw - 7 - w, X)), y);
    x.globalAlpha = 0.32;
    const pres = Math.abs(X - mx) < 40;
    x.fillRect(X - 0.35, y + 6.5, 0.7, (pres ? Y - 28.5 : Y - 12) - y - 6.5);
    x.globalAlpha = 1;
    x.beginPath();
    x.moveTo(X - 2.2, Y - 12.5);
    x.lineTo(X + 2.2, Y - 12.5);
    x.lineTo(X, Y - 9.4);
    x.fill();
  });
  // Moskva má vlastní řadu, vlastní barvu a tmavý štítek, ať ji nepřesvítí ani jehla těsně vedle
  x.globalAlpha = sv ? 1 : 0.9;
  rr(x, mx - 38, Y - 28, 76, 16.5, 2.5);
  x.fillStyle = 'rgba(17,5,2,.9)';
  x.fill();
  x.lineWidth = 0.8;
  x.strokeStyle = sv ? 'rgba(255,120,80,.75)' : 'rgba(190,80,50,.6)';
  x.stroke();
  x.fillStyle = M;
  x.globalAlpha = 1;
  x.font = `11.5px ${FONT}`;
  (x as any).letterSpacing = '2.2px';
  x.fillText('МОСКВА', mx + 1.1, Y - 19.2);
  (x as any).letterSpacing = '0px';
  x.beginPath();
  x.moveTo(mx - 2.8, Y - 11.6);
  x.lineTo(mx + 2.8, Y - 11.6);
  x.lineTo(mx, Y - 7.6);
  x.fill();
  return c;
}

/** Magické oko: zelené stínítko, na kterém se stín svírá, čím je signál čistší. */
export function kresliOko(x: Ctx, ox: number, oy: number, or: number, sig: number, Z: number, sum: number, now: number) {
  const c = or * 0.33;
  x.save();
  x.beginPath();
  x.arc(ox, oy, or, 0, 7);
  x.clip();
  x.fillStyle = '#04100a';
  x.fillRect(ox - or, oy - or, 2 * or, 2 * or);
  if (Z > 0.02) {
    x.globalAlpha = Math.min(1, Z);
    x.fillStyle = rad(x, ox, oy, or * 0.27, or, [
      [0, '#8dffc0'],
      [0.35, '#35ef8d'],
      [0.8, '#12a35a'],
      [1, '#0a5c33']
    ]);
    x.fillRect(ox - or, oy - or, 2 * or, 2 * or);
    const w = PI * (0.36 - 0.35 * Math.max(0, Math.min(1, sig))) + 0.02 * sum * Math.sin(now / 21);
    x.fillStyle = 'rgba(2,20,11,.93)';
    x.beginPath();
    x.moveTo(ox, oy);
    x.arc(ox, oy, or + 1, PI / 2 - w, PI / 2 + w);
    x.fill();
    x.strokeStyle = 'rgba(190,255,220,.55)';
    x.lineWidth = 0.7;
    for (const s of [-1, 1]) {
      x.beginPath();
      x.moveTo(ox + Math.cos(PI / 2 + s * w) * c, oy + Math.sin(PI / 2 + s * w) * c);
      x.lineTo(ox + Math.cos(PI / 2 + s * w) * or, oy + Math.sin(PI / 2 + s * w) * or);
      x.stroke();
    }
    x.globalAlpha = 1;
  }
  x.fillStyle = rad(
    x,
    ox,
    oy,
    0,
    c + 0.2,
    [
      [0, '#4b524d'],
      [0.4, '#1b201d'],
      [1, '#060807']
    ],
    ox - c * 0.33,
    oy - c * 0.39
  );
  x.beginPath();
  x.arc(ox, oy, c, 0, 7);
  x.fill();
  x.fillStyle = lin(x, ox - or * 0.64, oy - or * 0.82, ox + 4, oy + 4, [
    [0, 'rgba(255,255,255,.26)'],
    [0.6, 'rgba(255,255,255,0)']
  ]);
  x.beginPath();
  x.ellipse(ox - or * 0.23, oy - or * 0.41, or * 0.59, or * 0.36, -0.5, 0, 7);
  x.fill();
  x.restore();
  if (Z <= 0.02) return;
  x.globalCompositeOperation = 'lighter';
  x.fillStyle = rad(x, ox, oy, or * 0.8, or + 20, [
    [0, `rgba(60,255,150,${(0.13 + 0.13 * sig) * Z})`],
    [1, 'rgba(30,200,110,0)']
  ]);
  x.fillRect(ox - or - 22, oy - or - 22, 2 * or + 44, 2 * or + 44);
  x.globalCompositeOperation = 'source-over';
}

interface Pristroj {
  c: HTMLCanvasElement;
  /** Jemnost: kolik bodů obrazovky na jednu jednotku. */ jemnost(R: number): void;
  kresli(v: Vzhled, now: number): void;
}
export function pristroj(): Pristroj {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    /** kousek stupnice, na který dosáhne světlo jehly */ sv = document.createElement('canvas'),
    sx2 = sv.getContext('2d')!;
  let R = 0,
    A: HTMLCanvasElement,
    V: HTMLCanvasElement,
    P0: HTMLCanvasElement,
    P1: HTMLCanvasElement;
  const [sx, sy, sw, sh] = SKLO,
    [ox, oy, or] = OKO,
    [kx, ky, kr] = KNOF;
  const kresli = (v: Vzhled, now: number) => {
    const jx = naPx(v.x),
      // žárovka stupnice se třese jen trochu; při šumu víc než při hlasu
      kmit =
        1 -
        (0.05 + 0.07 * v.sum) * (0.5 + 0.5 * Math.sin(now / 47 + Math.sin(now / 131) * 3)) * (Math.sin(now / 613) > 0.2 ? 1 : 0.35) +
        v.hlas * 0.05,
      S = v.svit * kmit,
      Z = v.zhav * (1 + 0.04 * Math.sin(now / 83) + v.hlas * 0.16);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.globalCompositeOperation = 'copy';
    x.drawImage(A, 0, 0);
    x.globalCompositeOperation = 'source-over';
    x.setTransform(R, 0, 0, R, 0, 0);

    // ——— sklo stupnice ———
    x.save();
    rr(x, sx, sy, sw, sh, 7);
    x.clip();
    x.fillStyle = lin(x, 0, sy, 0, sy + sh, [
      [0, '#0a0704'],
      [1, '#130c05']
    ]);
    x.fillRect(sx, sy, sw, sh);
    const zar = (px: number, rx: number, a: number, L: [number, string][]) => {
      x.save();
      x.translate(px, sy + sh * 0.62);
      x.scale(rx / 100, 1);
      x.globalAlpha = Math.max(0, Math.min(1, a));
      x.fillStyle = rad(x, 0, 0, 0, 100, L);
      x.fillRect(-100, -100, 200, 200);
      x.restore();
    };
    x.globalCompositeOperation = 'lighter';
    // celé sklo jen žhne, naplno svítí okolí jehly
    zar(sx + sw / 2, 230, S * 0.5, [
      [0, 'rgba(190,96,26,.62)'],
      [0.7, 'rgba(140,60,12,.34)'],
      [1, 'rgba(110,44,8,.16)']
    ]);
    zar(jx, 118, S * 0.96, [
      [0, 'rgba(255,164,66,.62)'],
      [0.2, 'rgba(244,140,46,.5)'],
      [0.55, 'rgba(190,88,20,.24)'],
      [1, 'rgba(150,60,10,0)']
    ]);
    // za sklem je ještě někdo
    for (const t of v.tuseni) {
      const d = Math.max(0, 1 - Math.abs(t - v.x) / 16);
      if (d > 0)
        zar(naPx(t), 16, S * d * (0.34 + 0.2 * Math.sin(now / 260)), [
          [0, 'rgba(255,210,140,.9)'],
          [1, 'rgba(255,150,60,0)']
        ]);
    }
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 0.16 + 0.5 * S;
    x.drawImage(P0, sx, sy, sw, sh);
    x.globalAlpha = 1;
    if (S > 0.02) {
      sx2.globalCompositeOperation = 'copy';
      sx2.drawImage(P1, 0, 0);
      sx2.globalCompositeOperation = 'destination-in';
      const g = sx2.createRadialGradient(0, 0, 0, 0, 0, 100);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.42, 'rgba(255,255,255,.86)');
      g.addColorStop(1, 'rgba(255,255,255,0)');
      sx2.setTransform(R * 0.92, 0, 0, R * 1.5, (jx - sx) * R, sh * 0.6 * R);
      sx2.fillStyle = g;
      sx2.fillRect(-900, -300, 1800, 600);
      sx2.setTransform(1, 0, 0, 1, 0, 0);
      x.globalAlpha = Math.min(1, S * 1.1);
      x.drawImage(sv, sx, sy, sw, sh);
      x.globalAlpha = 1;
    }
    if (v.moskva > 0.01) {
      const X = naPx(MOSKVA_X),
        Y = sy + 74,
        a = v.moskva * S * (0.86 + 0.14 * Math.sin(now / 310));
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = rad(x, X, Y, 4, 62, [
        [0, `rgba(255,96,52,${0.62 * a})`],
        [0.45, `rgba(230,60,26,${0.24 * a})`],
        [1, 'rgba(200,40,10,0)']
      ]);
      x.fillRect(X - 62, Y - 62, 124, 124);
      x.globalCompositeOperation = 'source-over';
    }
    // co hráč našel, to si označil na skle bílou tužkou
    for (const q of v.zn) {
      const X = naPx(q.x),
        Y = sy + 93;
      x.globalAlpha = (0.4 + 0.6 * Math.min(1, S + 0.1)) * (q.on ? 1 : 0.8);
      x.strokeStyle = q.b;
      x.lineCap = 'round';
      x.lineWidth = 1.7;
      x.beginPath();
      x.moveTo(X - 0.6, Y - 15);
      x.lineTo(X + 0.5, Y + 4);
      x.stroke();
      x.lineWidth = 1.2;
      x.beginPath();
      x.ellipse(X, Y - 6, 4.8, 10.5, 0.12, 0.5, 6.5);
      x.stroke();
      if (q.on) {
        x.globalCompositeOperation = 'lighter';
        x.globalAlpha = 0.5 * S;
        x.fillStyle = rad(x, X, Y - 6, 0, 17, [
          [0, q.b],
          [1, 'rgba(255,170,80,0)']
        ]);
        x.fillRect(X - 17, Y - 23, 34, 34);
        x.globalCompositeOperation = 'source-over';
      }
    }
    x.globalAlpha = 1;
    // jehla vrhá na sklo stín
    x.globalCompositeOperation = 'lighter';
    x.fillStyle = lin(x, jx - 8, 0, jx + 8, 0, [
      [0, 'rgba(255,90,40,0)'],
      [0.5, `rgba(255,120,60,${0.3 * S})`],
      [1, 'rgba(255,90,40,0)']
    ]);
    x.fillRect(jx - 8, sy, 16, sh);
    x.globalCompositeOperation = 'source-over';
    x.fillStyle = 'rgba(30,8,0,.6)';
    x.fillRect(jx + 1.2, sy + 3, 2, sh - 6);
    x.fillStyle = lin(x, jx - 1.2, 0, jx + 1.2, 0, [
      [0, S > 0.1 ? '#ff6a3c' : '#8c2a14'],
      [0.45, S > 0.1 ? '#e23a14' : '#a23a20'],
      [1, '#8c1a06']
    ]);
    x.fillRect(jx - 1.1, sy + 2, 2.2, sh - 4);
    x.globalCompositeOperation = 'lighter';
    // když hlas dosedne, stupnice kolem jehly se rozjasní
    if (v.sig > 0.05) {
      x.fillStyle = rad(x, jx, sy + sh * 0.5, 0, 70, [
        [0, `rgba(255,214,140,${0.24 * v.sig * S})`],
        [1, 'rgba(255,190,110,0)']
      ]);
      x.fillRect(jx - 70, sy, 140, sh);
    }
    x.globalCompositeOperation = 'source-over';
    // hrana a odlesk skla
    x.fillStyle = lin(x, 0, sy, 0, sy + 16, [
      [0, 'rgba(0,0,0,.62)'],
      [1, 'rgba(0,0,0,0)']
    ]);
    x.fillRect(sx, sy, sw, 16);
    x.fillStyle = lin(x, sx, sy, sx + 120, sy + sh, [
      [0, 'rgba(255,255,255,.105)'],
      [0.42, 'rgba(255,255,255,.03)'],
      [0.425, 'rgba(255,255,255,0)']
    ]);
    x.fillRect(sx, sy, sw, sh);
    x.restore();

    // ——— elektronky ———
    for (const [i, e] of [44, 82].entries()) {
      const z = Z * (i ? 0.92 + 0.08 * Math.sin(now / 149) : 1);
      x.save();
      rr(x, 22, 162, 82, 52, 6);
      x.clip();
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = rad(x, e, 190, 0, 34, [
        [0, `rgba(255,140,50,${0.55 * z})`],
        [0.5, `rgba(220,84,18,${0.2 * z})`],
        [1, 'rgba(180,60,10,0)']
      ]);
      x.fillRect(22, 162, 82, 52);
      x.globalCompositeOperation = 'source-over';
      // baňka
      x.beginPath();
      x.moveTo(e - 8, 207);
      x.lineTo(e - 8, 176);
      x.bezierCurveTo(e - 8, 166, e - 2.4, 168, e - 1.6, 164.5);
      x.lineTo(e + 1.6, 164.5);
      x.bezierCurveTo(e + 2.4, 168, e + 8, 166, e + 8, 176);
      x.lineTo(e + 8, 207);
      x.closePath();
      x.fillStyle = lin(x, e - 8, 0, e + 8, 0, [
        [0, 'rgba(190,205,220,.20)'],
        [0.2, 'rgba(150,170,190,.05)'],
        [0.8, 'rgba(120,140,160,.05)'],
        [1, 'rgba(170,190,210,.16)']
      ]);
      x.fill();
      x.lineWidth = 0.7;
      x.strokeStyle = 'rgba(200,215,230,.35)';
      x.stroke();
      // zrcátko getru a anoda
      x.fillStyle = 'rgba(120,132,142,.5)';
      x.beginPath();
      x.ellipse(e, 170.6, 5.4, 3, 0, PI, 2 * PI);
      x.fill();
      x.fillStyle = '#16110d';
      rr(x, e - 5, 177, 10, 22, 1.5);
      x.fill();
      x.fillStyle = 'rgba(150,130,108,.28)';
      x.fillRect(e - 5, 177, 1.1, 22);
      // vlákno: prosvítá spárami
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = `rgba(255,170,80,${Math.min(1, z)})`;
      x.fillRect(e - 0.7, 178, 1.4, 20);
      x.fillStyle = `rgba(255,120,40,${Math.min(1, z * 0.9)})`;
      x.fillRect(e - 4, 199, 8, 1.6);
      x.fillRect(e - 3.2, 175, 6.4, 1.3);
      x.fillStyle = rad(x, e, 200, 0, 12, [
        [0, `rgba(255,170,80,${0.7 * z})`],
        [1, 'rgba(255,110,30,0)']
      ]);
      x.fillRect(e - 12, 188, 24, 24);
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = 'rgba(255,255,255,.26)';
      x.fillRect(e - 6, 178, 1, 24);
      x.restore();
    }

    // ——— magické oko ———
    kresliOko(x, ox, oy, or, v.sig, Z, v.sum, now);

    // ——— páčka ———
    x.fillStyle = 'rgba(0,0,0,.5)';
    x.beginPath();
    x.ellipse(44 + (v.zap ? 5 : -5), 238, 7, 4.4, 0, 0, 7);
    x.fill();
    x.fillStyle = rad(
      x,
      44 + (v.zap ? 6 : -6),
      234.5,
      0,
      7.5,
      [
        [0, '#fff3cf'],
        [0.4, '#d0a558'],
        [1, '#5e4318']
      ],
      42 + (v.zap ? 6 : -6),
      231.5
    );
    x.beginPath();
    x.arc(44 + (v.zap ? 6 : -6), 234.5, 6.6, 0, 7);
    x.fill();

    // ——— knoflík ———
    x.save();
    x.translate(kx, ky);
    x.fillStyle = rad(x, 4, 8, 20, kr + 13, [
      [0, 'rgba(0,0,0,.75)'],
      [1, 'rgba(0,0,0,0)']
    ]);
    x.fillRect(-60, -60, 124, 130);
    x.save();
    x.rotate(v.x * 0.26);
    x.drawImage(V, -(kr + 2), -(kr + 2), 2 * (kr + 2), 2 * (kr + 2));
    x.restore();
    // víčko: soustružená mosaz, odlesk drží na místě
    x.globalAlpha = 0.9;
    x.fillStyle = rad(
      x,
      0,
      0,
      0,
      kr - 8,
      [
        [0, '#6f472c'],
        [0.5, '#3b2114'],
        [1, '#1d0e07']
      ],
      -9,
      -12
    );
    x.beginPath();
    x.arc(0, 0, kr - 9, 0, 7);
    x.fill();
    x.globalAlpha = 1;
    const k = (x as any).createConicGradient(0.6, 0, 0) as CanvasGradient;
    for (const [a, b] of [
      [0, '#a37a38'],
      [0.12, '#f3dc9e'],
      [0.25, '#8b652a'],
      [0.42, '#6b4b1c'],
      [0.6, '#f8e6b2'],
      [0.74, '#94702f'],
      [0.9, '#6b4b1c'],
      [1, '#a37a38']
    ] as [number, string][])
      k.addColorStop(a, b);
    x.beginPath();
    x.arc(0, 0, 15.5, 0, 7);
    x.fillStyle = k;
    x.fill();
    x.lineWidth = 0.6;
    x.strokeStyle = 'rgba(60,34,8,.35)';
    for (const q of [4, 7, 10, 13]) {
      x.beginPath();
      x.arc(0, 0, q, 0, 7);
      x.stroke();
    }
    x.strokeStyle = 'rgba(0,0,0,.6)';
    x.lineWidth = 1.2;
    x.beginPath();
    x.arc(0, 0, 15.9, 0, 7);
    x.stroke();
    // ryska se točí s ním
    x.rotate(v.x * 0.26);
    x.fillStyle = S > 0.1 ? '#ffe9b8' : '#b59a68';
    rr(x, -1.4, -(kr - 11.5), 2.8, 12, 1.4);
    x.fill();
    x.restore();

    // světlo stupnice padá na skříň, na mosaz i na knoflík
    if (S > 0.02) {
      x.globalCompositeOperation = 'lighter';
      x.save();
      x.beginPath();
      x.rect(0, 0, PW, PH);
      rr(x, 5, 5, 370, 256, [36, 36, 15, 15]);
      x.clip();
      x.fillStyle = rad(x, jx, sy + sh * 0.7, 30, 210, [
        [0, `rgba(255,150,60,${0.2 * S})`],
        [0.5, `rgba(230,110,36,${0.085 * S})`],
        [1, 'rgba(200,80,20,0)']
      ]);
      x.fillRect(0, 0, PW, PH);
      x.restore();
      x.globalCompositeOperation = 'source-over';
    }
  };
  const vrstvy = () => {
    if (!R) return;
    A = skrin(R);
    V = venec(R);
    P0 = pismo(R, false);
    P1 = pismo(R, true);
    sv.width = P1.width;
    sv.height = P1.height;
  };
  // azbuka se do prohlížeče dotáhne, až když ji někdo chce; bez ní by na skle zůstalo cizí písmo
  Promise.all([`9px ${FONT}`, "9px 'PT Mono'"].map(f => document.fonts.load(f, 'МОСКВА 160'))).then(vrstvy, () => {});
  return {
    c,
    jemnost(r) {
      r = Math.round(r * 100) / 100;
      if (r === R) return;
      R = r;
      c.width = Math.ceil(PW * R);
      c.height = Math.ceil(PH * R);
      vrstvy();
    },
    kresli(v, now) {
      if (R) kresli(v, now);
    }
  };
}
