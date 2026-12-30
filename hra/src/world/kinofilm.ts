// Film v kině, které postavili hráčovi lidé: stínohra na plátně prokládaná tím, jak vypadala města z pohlednic, co hráč našel.
import { hash, rng } from '../core/rng';
type Ctx = CanvasRenderingContext2D;
export const FW = 576,
  FH_ = 220;
const { sin, cos, PI, max, min, floor, abs } = Math,
  sm = (a: number, b: number, x: number) => {
    const t = max(0, min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
const obloha = (g: Ctx, a: string, b: string) => {
  const q = g.createLinearGradient(0, 0, 0, FH_);
  q.addColorStop(0, a);
  q.addColorStop(1, b);
  g.fillStyle = q;
  g.fillRect(0, 0, FW, FH_);
};
const kruh = (g: Ctx, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.arc(x, y, r, 0, PI * 2);
  g.fill();
};
const kopce = (g: Ctx, y: number, v: number, f: number, x0: number, c: string) => {
  g.fillStyle = c;
  g.beginPath();
  g.moveTo(0, FH_);
  for (let x = 0; x <= FW; x += 8) g.lineTo(x, y + sin((x + x0) * f) * v + sin((x + x0) * f * 2.7 + 1) * v * 0.4);
  g.lineTo(FW, FH_);
  g.fill();
};
const T = '#17130f',
  T2 = '#3b342b',
  T3 = '#6d6353';
const smrk = (g: Ctx, x: number, y: number, h: number, c: string) => {
  g.fillStyle = c;
  for (let i = 0; i < 4; i++) {
    const a = y - h * (0.12 + i * 0.22),
      w = h * (0.28 - i * 0.06);
    g.beginPath();
    g.moveTo(x - w, a);
    g.lineTo(x, a - h * 0.34);
    g.lineTo(x + w, a);
    g.fill();
  }
  g.fillRect(x - h * 0.02, y - h * 0.14, h * 0.04, h * 0.14);
};
/** Postava ze strany: k = krok, r = výška. */
const clovek = (g: Ctx, x: number, y: number, r: number, k: number, o: { sukne?: 1; ruka?: number; c?: string } = {}) => {
  const c = o.c || T;
  g.strokeStyle = g.fillStyle = c;
  g.lineCap = 'round';
  g.lineWidth = r * 0.11;
  const b = y - r * 0.46;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.moveTo(x, b);
    g.lineTo(x + sin(k) * s * r * 0.17, y);
    g.stroke();
  }
  if (o.sukne) {
    g.beginPath();
    g.moveTo(x - r * 0.08, y - r * 0.62);
    g.lineTo(x - r * 0.24 - sin(k) * r * 0.05, y - r * 0.2);
    g.lineTo(x + r * 0.24 - sin(k) * r * 0.05, y - r * 0.2);
    g.lineTo(x + r * 0.08, y - r * 0.62);
    g.fill();
  }
  g.lineWidth = r * 0.2;
  g.beginPath();
  g.moveTo(x, b);
  g.lineTo(x, y - r * 0.74);
  g.stroke();
  g.lineWidth = r * 0.075;
  const ru = o.ruka ?? sin(k + PI) * 0.5;
  g.beginPath();
  g.moveTo(x, y - r * 0.76);
  g.lineTo(x + sin(ru) * r * 0.34, y - r * 0.76 + cos(ru) * r * 0.34);
  g.stroke();
  kruh(g, x, y - r * 0.92, r * 0.095, c);
};
/** Jeden záběr: t = kolik vteřin běží, d = jak je dlouhý. */
type Zaber = (g: Ctx, t: number, d: number) => void;
const ZABERY: Zaber[] = [
  // noční vlak přes most, okna svítí a odrážejí se v řece
  (g, t) => {
    obloha(g, '#4a4438', '#b9ab8d');
    kruh(g, 450, 48, 20, '#efe6cc');
    kopce(g, 128, 12, 0.016, t * 4, T3);
    g.fillStyle = '#8c8069';
    g.fillRect(0, 168, FW, 60);
    g.fillStyle = T;
    g.fillRect(0, 126, FW, 7);
    for (let x = -40; x < FW; x += 96) {
      g.fillRect(x, 130, 9, 50);
      g.strokeStyle = T;
      g.lineWidth = 3;
      g.beginPath();
      for (let i = 0; i < 4; i++) {
        g.moveTo(x + i * 24, i % 2 ? 98 : 126);
        g.lineTo(x + i * 24 + 24, i % 2 ? 126 : 98);
      }
      g.moveTo(x, 98);
      g.lineTo(x + 96, 98);
      g.stroke();
    }
    const X = FW + 60 - t * 92;
    for (let i = 0; i < 6; i++) {
      const x = X + i * 78 + (i ? 26 : 0);
      g.fillStyle = T;
      g.fillRect(x, 100, i ? 74 : 98, 26);
      if (!i) {
        g.fillRect(x + 12, 88, 12, 14);
        g.fillRect(x + 66, 92, 30, 10);
        for (let k = 0; k < 9; k++)
          kruh(g, x + 18 + k * 17 + t * 3, 80 - k * 6 - sin(t * 3 + k) * 3, 6 + k * 2.6, `rgba(230,222,200,${0.34 - k * 0.034})`);
      } else
        for (let k = 0; k < 5; k++) {
          g.fillStyle = '#fff3cf';
          g.fillRect(x + 6 + k * 13.5, 106, 8, 9);
          g.fillStyle = `rgba(255,243,207,${0.22 + 0.1 * sin(t * 6 + k + i)})`;
          g.fillRect(x + 6 + k * 13.5 + sin(t * 4 + k) * 2, 176, 8, 26);
        }
    }
  },
  // panelák, na kterém se večer rozsvěcí jedno okno za druhým
  (g, t, d) => {
    obloha(g, '#3a362e', '#a4967a');
    for (const [x, h, c] of [
      [20, 92, T3],
      [420, 110, T3]
    ] as [number, number, string][]) {
      g.fillStyle = c;
      g.fillRect(x, 186 - h, 130, h);
    }
    g.fillStyle = T;
    g.fillRect(150, 34, 276, 152);
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 14; i++) {
        const k = ((i * 37 + j * 61) % 98) / 98,
          sviti = t / d > k * 0.86;
        g.fillStyle = sviti ? (k > 0.8 ? '#cfe0e8' : '#ffeec0') : T2;
        g.fillRect(160 + i * 19, 42 + j * 20, 11, 12);
        if (sviti && k < 0.25) kruh(g, 165 + i * 19 + sin(t * 0.8 + i) * 2, 52 + j * 20, 2.6, T);
      }
    g.fillStyle = '#d8cdb2';
    g.fillRect(0, 186, FW, 40);
    clovek(g, 90 + t * 13, 206, 34, t * 6);
    clovek(g, 72 + t * 13, 207, 22, t * 8);
    snih(g, t, 90);
  },
  // moře, plachetnice a rackové
  (g, t) => {
    obloha(g, '#8d8371', '#ede3c8');
    kruh(g, 150, 70, 26, '#fffaf0');
    for (let j = 0; j < 9; j++) {
      g.fillStyle = `rgba(40,36,30,${0.18 + j * 0.05})`;
      g.beginPath();
      g.moveTo(0, FH_);
      for (let x = 0; x <= FW; x += 8) g.lineTo(x, 112 + j * 12 + sin(x * 0.03 + t * (0.6 + j * 0.14) + j * 2) * (1 + j * 0.7));
      g.lineTo(FW, FH_);
      g.fill();
    }
    const x = 520 - t * 22,
      y = 146 + sin(t * 1.3) * 3;
    g.save();
    g.translate(x, y);
    g.rotate(sin(t * 1.1) * 0.05);
    g.fillStyle = T;
    g.beginPath();
    g.moveTo(-46, 0);
    g.lineTo(46, -3);
    g.lineTo(32, 14);
    g.lineTo(-34, 14);
    g.fill();
    g.fillRect(-2, -88, 3, 88);
    g.fillStyle = '#f7f0dc';
    g.beginPath();
    g.moveTo(-5, -84);
    g.lineTo(-40, -8);
    g.lineTo(-5, -8);
    g.fill();
    g.fillStyle = '#d8cfb8';
    g.beginPath();
    g.moveTo(5, -76);
    g.lineTo(38, -10);
    g.lineTo(5, -8);
    g.fill();
    g.restore();
    g.strokeStyle = T;
    g.lineWidth = 2;
    for (let i = 0; i < 5; i++) {
      const a = 60 + i * 96 + t * (9 + i * 2),
        b = 40 + sin(i * 3 + t * 0.7) * 14 + i * 5,
        w = 7 + 3 * sin(t * 6 + i * 2);
      g.beginPath();
      g.moveTo(a - 11, b - w + 5);
      g.quadraticCurveTo(a - 4, b - 5, a, b);
      g.quadraticCurveTo(a + 4, b - 5, a + 11, b - w + 5);
      g.stroke();
    }
  },
  // řetízkový kolotoč na pouti
  (g, t) => {
    obloha(g, '#6b6252', '#dccfae');
    kopce(g, 176, 5, 0.02, 0, T2);
    for (let i = 0; i < 9; i++) smrk(g, 20 + i * 68 + ((i * 31) % 23), 184, 34 + ((i * 17) % 22), T3);
    const cx = 288;
    g.fillStyle = T;
    g.fillRect(cx - 7, 54, 14, 134);
    g.beginPath();
    g.moveTo(cx - 116, 58);
    g.lineTo(cx, 26);
    g.lineTo(cx + 116, 58);
    g.lineTo(cx + 100, 66);
    g.lineTo(cx - 100, 66);
    g.fill();
    for (let i = 0; i < 12; i++) {
      kruh(g, cx - 105 + i * 19, 62, 2.6, sin(t * 7 + i * 1.7) > 0 ? '#fff6d8' : '#a89873');
      const a = (i / 12) * PI * 2 + t * 1.15,
        dal = sin(a) < 0,
        x0 = cx + cos(a) * 92,
        x1 = cx + cos(a) * 132,
        y1 = 128 + sin(a) * 9,
        c = dal ? T3 : T;
      g.strokeStyle = c;
      g.lineWidth = dal ? 1 : 1.6;
      g.beginPath();
      g.moveTo(x0, 64);
      g.lineTo(x1, y1);
      g.stroke();
      kruh(g, x1, y1 - 3, dal ? 4 : 5, c);
      g.fillStyle = c;
      g.fillRect(x1 - 4, y1, 8, dal ? 10 : 13);
      g.fillRect(x1 - 4 - cos(a + PI / 2) * 8, y1 + 9, 8, 3);
    }
    for (let i = 0; i < 6; i++) clovek(g, 60 + i * 92, 206, 36, 0.4, { sukne: i % 2 ? 1 : undefined, ruka: 2.5 + sin(t * 4 + i) * 0.4 });
  },
  // tanec na dvoře pod žárovkami
  (g, t) => {
    obloha(g, '#2f2b25', '#7c705b');
    g.fillStyle = T;
    for (let i = 0; i < 6; i++) g.fillRect(i * 104 - 20, 40 + ((i * 29) % 40), 92, 170);
    g.strokeStyle = '#b9ab8d';
    g.lineWidth = 1.2;
    g.beginPath();
    for (let x = 0; x <= FW; x += 8) g.lineTo(x, 56 + 16 * abs(sin((x / FW) * PI * 3)));
    g.stroke();
    for (let i = 0; i < 18; i++) {
      const x = 16 + i * 32,
        y = 60 + 16 * abs(sin((x / FW) * PI * 3));
      kruh(g, x, y, 10, 'rgba(255,240,200,.16)');
      kruh(g, x, y, 3.6, '#fff4d2');
    }
    g.fillStyle = '#97896c';
    g.fillRect(0, 184, FW, 40);
    for (let i = 0; i < 6; i++) {
      const x = 62 + i * 92 + sin(t * 0.9 + i * 2) * 26,
        q = cos(t * 1.8 + i) * 9,
        y = 202 + (i % 2) * 8;
      clovek(g, x - q, y, 62, sin(t * 3.6 + i) * 0.5, { ruka: 1.4 });
      clovek(g, x + q, y, 56, sin(t * 3.6 + i + 1) * 0.5, { sukne: 1, ruka: -1.4 });
    }
  },
  // letadlo nad žitným polem
  (g, t) => {
    obloha(g, '#a19680', '#f0e6cb');
    for (let i = 0; i < 5; i++)
      for (let k = 0; k < 5; k++)
        kruh(g, ((i * 150 + k * 22 - t * 7 + 900) % 800) - 100, 44 + ((i * 47) % 40) - (k % 2) * 7, 17 - abs(k - 2) * 4, 'rgba(255,252,240,.5)');
    kopce(g, 150, 8, 0.012, 40, T3);
    for (let j = 0; j < 3; j++) {
      g.strokeStyle = [T3, T2, T][j];
      g.lineWidth = 1.6 + j * 0.8;
      g.beginPath();
      for (let x = -10; x < FW + 10; x += 7 - j) {
        const v = 9 * sin(x * 0.018 - t * 2.2 + j) + 4,
          y = 176 + j * 20;
        g.moveTo(x, y + 30);
        g.quadraticCurveTo(x, y, x + v, y - 14 - ((x * 13 + 1300) % 9));
      }
      g.stroke();
    }
    g.save();
    g.translate(-60 + t * 58, 74 + sin(t * 1.4) * 9);
    g.rotate(-0.04 + sin(t * 1.4 + 1) * 0.05);
    g.fillStyle = T;
    g.beginPath();
    g.ellipse(0, 0, 40, 7, 0, 0, PI * 2);
    g.fill();
    for (const y of [-15, 5]) g.fillRect(-4, y, 24, 3.4);
    g.fillRect(0, -14, 2, 20);
    g.fillRect(15, -14, 2, 20);
    g.beginPath();
    g.moveTo(-38, 0);
    g.lineTo(-46, -17);
    g.lineTo(-30, -3);
    g.fill();
    g.fillStyle = `rgba(23,19,15,${0.3 + 0.3 * abs(sin(t * 40))})`;
    g.fillRect(40, -14, 2.4, 28);
    g.restore();
    clovek(g, 420, 196, 40, 0, { ruka: 2.6 + sin(t * 6) * 0.45 });
  },
  // člověk na nástupišti čeká, vlak přijíždí a někdo z něj vystoupí
  (g, t, d) => {
    obloha(g, '#5a5347', '#c8bb9b');
    kopce(g, 120, 10, 0.02, 90, T3);
    g.fillStyle = T2;
    g.fillRect(20, 66, 150, 120);
    g.fillStyle = '#f6ecd0';
    kruh(g, 95, 90, 13, '#f6ecd0');
    g.strokeStyle = T;
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(95, 90);
    g.lineTo(95, 80);
    g.moveTo(95, 90);
    g.lineTo(95 + 8 * sin(t * 0.4), 90 - 8 * cos(t * 0.4));
    g.stroke();
    const k = sm(0, 0.5, t / d),
      X = 640 - k * 430;
    g.fillStyle = T;
    for (let i = 0; i < 4; i++) {
      g.fillRect(X + i * 126, 116, 120, 56);
      for (let q = 0; q < 5; q++) {
        g.fillStyle = '#fbeec6';
        g.fillRect(X + 10 + i * 126 + q * 22, 126, 13, 16);
        g.fillStyle = T;
      }
    }
    g.fillStyle = '#a4967a';
    g.fillRect(0, 180, FW, 40);
    const jde = sm(0.58, 0.95, t / d);
    clovek(g, 190 + jde * 34, 204, 52, jde && jde < 1 ? t * 7 : 0, { ruka: jde > 0.9 ? 1.5 : 0 });
    if (jde) clovek(g, 330 - jde * 78, 204, 48, jde < 1 ? t * 7 : 0, { sukne: 1, ruka: jde > 0.9 ? -1.5 : 0.2 });
    snih(g, t, 60);
  }
];
function snih(g: Ctx, t: number, n: number) {
  g.fillStyle = 'rgba(255,252,240,.8)';
  for (let i = 0; i < n; i++) {
    const v = 14 + (i % 5) * 7,
      x = (i * 71 + t * 9 + sin(t + i) * 8) % FW,
      y = (i * 47 + t * v) % 200;
    g.fillRect(x, y, 1.6 + (i % 3) * 0.7, 1.6 + (i % 3) * 0.7);
  }
}
/** Jak dlouho trvá záběr a fotka (vteřiny). */
const ZAB = 13,
  FOT = 8,
  UVOD = 6;
/** Dnešní program: co se kolikátou vteřinu promítá. Každý den je jiný. */
export class Kinofilm {
  c = document.createElement('canvas');
  private g: Ctx;
  private poradi: number[];
  private zrno: HTMLCanvasElement[] = [];
  private posledni = -1;
  constructor(den: number, sem: number) {
    this.c.width = FW;
    this.c.height = FH_;
    this.g = this.c.getContext('2d')!;
    const r = rng(hash(sem + '/film/' + den));
    this.poradi = r.shuf(ZABERY.map((_, i) => i));
    for (let k = 0; k < 4; k++) {
      const z = document.createElement('canvas');
      z.width = FW / 2;
      z.height = FH_ / 2;
      const q = z.getContext('2d')!,
        D = q.createImageData(z.width, z.height);
      for (let i = 0; i < D.data.length; i += 4) {
        D.data[i] = D.data[i + 1] = D.data[i + 2] = r() * 255;
        D.data[i + 3] = 26;
      }
      q.putImageData(D, 0, 0);
      this.zrno.push(z);
    }
  }
  /** Nakreslí snímek; `fotky` = obrázky měst, která si hráč pamatuje. Vrátí, jestli se něco změnilo. */
  kresli(t: number, fotky: HTMLImageElement[]): boolean {
    const n = floor(t * 12);
    if (n === this.posledni) return false;
    this.posledni = n;
    const g = this.g,
      F = fotky.filter(i => i.complete && i.naturalWidth),
      kus = ZAB + (F.length ? FOT : 0),
      cely = UVOD + kus * this.poradi.length,
      q = t % cely;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    let nab = 1;
    if (q < UVOD) this.uvod(q);
    else {
      const i = floor((q - UVOD) / kus),
        u = (q - UVOD) % kus,
        foto = u >= ZAB,
        v = foto ? u - ZAB : u,
        d = foto ? FOT : ZAB;
      g.save();
      if (foto) this.fotka(F[(i + floor(t / cely)) % F.length], v / d, i);
      else ZABERY[this.poradi[i]](g, v, d);
      g.restore();
      nab = min(sm(0, 0.7, v), 1 - sm(d - 0.7, d, v));
    }
    // hnědý nádech, blikání lampy, šmouhy a zrno
    g.globalCompositeOperation = 'multiply';
    g.fillStyle = '#ecd9b0';
    g.fillRect(0, 0, FW, FH_);
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = `rgba(10,8,6,${1 - nab * (0.93 + 0.07 * sin(n * 2.7) * sin(n * 0.9))})`;
    g.fillRect(0, 0, FW, FH_);
    g.globalCompositeOperation = 'overlay';
    g.drawImage(this.zrno[n % 4], 0, 0, FW, FH_);
    g.globalCompositeOperation = 'source-over';
    const h = hash('s' + floor(n / 5));
    g.strokeStyle = 'rgba(255,246,220,.28)';
    g.lineWidth = 1;
    if (h % 3) {
      g.beginPath();
      g.moveTo((h % FW) + sin(n) * 2, 0);
      g.lineTo((h % FW) + 4, FH_);
      g.stroke();
    }
    if (hash('t' + n) % 7 === 0) kruh(g, hash('x' + n) % FW, hash('y' + n) % FH_, 2 + (hash('r' + n) % 4), 'rgba(15,10,6,.6)');
    // tmavší okraje: lampa svítí nejvíc doprostřed
    const V = g.createRadialGradient(FW / 2, FH_ / 2, 60, FW / 2, FH_ / 2, FW * 0.56);
    V.addColorStop(0, 'rgba(0,0,0,0)');
    V.addColorStop(1, 'rgba(12,8,4,.62)');
    g.fillStyle = V;
    g.fillRect(0, 0, FW, FH_);
    return true;
  }
  /** Odpočet a titulek. */
  private uvod(q: number) {
    const g = this.g;
    if (q < 3) {
      g.fillStyle = '#c9bd9f';
      g.fillRect(0, 0, FW, FH_);
      g.strokeStyle = T;
      g.lineWidth = 2;
      for (const r of [84, 72]) {
        g.beginPath();
        g.arc(FW / 2, FH_ / 2, r, 0, PI * 2);
        g.stroke();
      }
      g.fillStyle = 'rgba(23,19,15,.32)';
      g.beginPath();
      g.moveTo(FW / 2, FH_ / 2);
      g.arc(FW / 2, FH_ / 2, 200, -PI / 2, -PI / 2 + (q % 1) * PI * 2);
      g.fill();
      g.fillStyle = T;
      g.font = "110px 'Russo One', sans-serif";
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(String(3 - floor(q)), FW / 2, FH_ / 2 + 6);
      return;
    }
    g.fillStyle = '#14110d';
    g.fillRect(0, 0, FW, FH_);
    g.fillStyle = `rgba(240,230,200,${min(sm(3, 3.6, q), 1 - sm(5.4, 6, q))})`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = "46px 'Russo One', sans-serif";
    g.fillText('КАК МЫ ЖИЛИ', FW / 2, 96);
    g.font = "17px 'PT Mono', monospace";
    g.fillText('часть первая', FW / 2, 142);
  }
  /** Stará fotka: kamera po ní pomalu jede. */
  private fotka(i: HTMLImageElement, k: number, n: number) {
    const g = this.g,
      s = max(FW / i.naturalWidth, FH_ / i.naturalHeight) * (1.12 + 0.14 * (n % 2 ? 1 - k : k)),
      w = i.naturalWidth * s,
      h = i.naturalHeight * s,
      x = (FW - w) * (n % 3 ? k : 1 - k),
      y = (FH_ - h) * (0.55 + 0.12 * sin(n));
    g.filter = 'grayscale(1) contrast(1.1)';
    g.drawImage(i, x, y, w, h);
    g.filter = 'none';
  }
}
