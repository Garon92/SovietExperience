// POZOR, PROZRAZUJE: Moskva. Mozaiky v metru: vlastní náměty z krajiny a z obyčejného života, žádné znaky ani postavy z dějin.
// Obraz se nejdřív namaluje v rozlišení kamínků a pak se každý kamínek položí zvlášť, trochu nakřivo a v jiném odstínu.
import * as THREE from 'three';
import { rng, Rng } from '../core/rng';
import type { Motiv } from '../data/moskva-metro';
type X = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const prechod = (x: X, W: number, H: number, C: string[]) => {
  const g = x.createLinearGradient(0, 0, 0, H);
  C.forEach((c, i) => g.addColorStop(i / Math.max(1, C.length - 1), c));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
};
const mnoho = (x: X, P: [number, number][], c: string) => {
  x.fillStyle = c;
  x.beginPath();
  P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.closePath();
  x.fill();
};
const kruh = (x: X, a: number, b: number, r: number, c: string) => {
  x.fillStyle = c;
  x.beginPath();
  x.arc(a, b, r, 0, TAU);
  x.fill();
};
const cara = (x: X, P: [number, number][], c: string, w = 1) => {
  x.strokeStyle = c;
  x.lineWidth = w;
  x.beginPath();
  P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
  x.stroke();
};
const ptak = (x: X, a: number, b: number, s: number, c: string) => {
  mnoho(
    x,
    [
      [a - s * 1.6, b - s * 0.9],
      [a - s * 0.3, b],
      [a + s * 0.2, b - s * 1.2],
      [a + s * 0.5, b],
      [a + s * 2, b + s * 0.2],
      [a + s * 0.2, b + s * 0.7],
      [a - s * 0.4, b + s * 0.5]
    ],
    c
  );
};
const KRESBY: Record<Motiv, (x: X, W: number, H: number, r: Rng) => void> = {
  slunce(x, W, H) {
    prechod(x, W, H, ['#1f5a72', '#5b98a0', '#e3b45a', '#f0d28a']);
    const cx = W * 0.5,
      cy = H * 0.8;
    for (let i = 0; i < 22; i++) {
      const a = Math.PI + (i / 22) * Math.PI,
        b = a + 0.075;
      mnoho(
        x,
        [
          [cx, cy],
          [cx + Math.cos(a) * W, cy + Math.sin(a) * W],
          [cx + Math.cos(b) * W, cy + Math.sin(b) * W]
        ],
        i % 2 ? '#e9a63c' : '#d9793a'
      );
    }
    kruh(x, cx, cy, H * 0.36, '#ffd45e');
    kruh(x, cx, cy, H * 0.27, '#fff0b4');
    for (let k = 0; k < 4; k++) {
      x.fillStyle = ['#7a8a34', '#5f7a2e', '#8f9a3a', '#4a6428'][k];
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= W; i += 2) x.lineTo(i, H * (0.76 + k * 0.06) + Math.sin(i * 0.06 + k * 2) * 2);
      x.lineTo(W, H);
      x.fill();
    }
  },
  reka(x, W, H) {
    prechod(x, W, H, ['#d9b56a', '#e8d6a4', '#6fa3a2']);
    for (let k = 0; k < 6; k++) {
      x.fillStyle = ['#2b6f86', '#3f8a9a', '#235a74', '#4a98a4', '#1d4c66', '#357f92'][k];
      x.beginPath();
      x.moveTo(0, H);
      for (let i = 0; i <= W; i += 1) x.lineTo(i, H * (0.45 + k * 0.1) + Math.sin(i * 0.16 + k * 1.7) * 1.5);
      x.lineTo(W, H);
      x.fill();
    }
    const L = (a: number, b: number, s: number, c: string) => {
      mnoho(
        x,
        [
          [a - 5 * s, b],
          [a + 5 * s, b],
          [a + 3.4 * s, b + 2.2 * s],
          [a - 3.6 * s, b + 2.2 * s]
        ],
        '#7a3a28'
      );
      mnoho(
        x,
        [
          [a, b - 9 * s],
          [a, b - 0.6 * s],
          [a + 5.4 * s, b - 0.6 * s]
        ],
        c
      );
      mnoho(
        x,
        [
          [a - 0.8 * s, b - 7 * s],
          [a - 0.8 * s, b - 0.6 * s],
          [a - 4 * s, b - 0.6 * s]
        ],
        '#efe6cc'
      );
    };
    L(W * 0.3, H * 0.6, 1.3, '#d8573a');
    L(W * 0.68, H * 0.5, 0.9, '#e6b84a');
    kruh(x, W * 0.86, H * 0.2, 3.6, '#f4e6b0');
  },
  hory(x, W, H) {
    prechod(x, W, H, ['#24324f', '#5a6a8a', '#d79a62']);
    kruh(x, W * 0.78, H * 0.26, H * 0.13, '#f6ecc6');
    for (const [a, h, s, c, c2] of [
      [0.16, 0.72, 0.34, '#4a5a78', '#e6ecf0'],
      [0.5, 0.86, 0.42, '#3a4a68', '#f4f6f4'],
      [0.84, 0.62, 0.32, '#56688a', '#e0e8ee']
    ] as [number, number, number, string, string][]) {
      const X0 = W * a,
        Y = H * (1 - h),
        w = W * s * 0.5;
      mnoho(
        x,
        [
          [X0, Y],
          [X0 + w, H],
          [X0 - w, H]
        ],
        c
      );
      mnoho(
        x,
        [
          [X0, Y],
          [X0 + w, H],
          [X0 + w * 0.12, H]
        ],
        '#2b3852'
      );
      mnoho(
        x,
        [
          [X0, Y],
          [X0 + w * 0.32, Y + H * h * 0.32],
          [X0 + w * 0.1, Y + H * h * 0.25],
          [X0 - w * 0.06, Y + H * h * 0.34],
          [X0 - w * 0.3, Y + H * h * 0.3]
        ],
        c2
      );
    }
    for (let i = 0; i < W; i += 4)
      mnoho(
        x,
        [
          [i, H],
          [i + 2, H - 4 - (i % 3)],
          [i + 4, H]
        ],
        i % 8 ? '#1f4a3a' : '#2c5c44'
      );
  },
  ptaci(x, W, H, r) {
    prechod(x, W, H, ['#e6c27a', '#d8875a', '#6f5478']);
    kruh(x, W * 0.24, H * 0.48, H * 0.26, '#f7dd94');
    const cx = W * 0.72,
      cy = H * 0.3;
    for (let i = 0; i < 7; i++) {
      const k = i < 4 ? i : i - 3,
        s = i < 4 ? 1 : -1;
      ptak(x, cx - k * 9.4, cy + k * 3.1 * s + 4, i ? 2 : 2.7, i % 2 ? '#f6f0e0' : '#ffffff');
    }
    for (let i = 0; i < 26; i++)
      cara(x, [[i * 3.6 + r.f(0, 2), H] as [number, number], [i * 3.6 + r.f(-2, 3), H - r.f(3, 8)]], i % 3 ? '#4a3a56' : '#8a6a3a', 1);
  },
  les(x, W, H, r) {
    prechod(x, W, H, ['#1d3a44', '#3f6f6a', '#c9b070']);
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < 15; i++) {
        const a = i * 6.6 + r.f(-2, 2) + k * 2,
          h = H * (0.86 - k * 0.2) * r.f(0.75, 1),
          b = H - k * 0.4;
        for (let j = 0; j < 4; j++)
          mnoho(
            x,
            [
              [a, b - h * (0.4 + j * 0.2)],
              [a + 4.4 - j * 0.8, b - h * j * 0.2],
              [a - 4.4 + j * 0.8, b - h * j * 0.2]
            ],
            ['#2c5a4a', '#214a3c', '#16382e'][k]
          );
      }
    // jelen na mýtině
    const a = W * 0.5,
      b = H * 0.76;
    x.fillStyle = '#d99a4a';
    x.fillRect(a - 5, b - 5, 10, 4);
    for (const d of [-4.4, -2.6, 2.4, 4]) x.fillRect(a + d, b - 2, 1, 6);
    x.fillRect(a + 4, b - 9, 2, 5);
    x.fillRect(a + 4, b - 10, 4, 2);
    for (const s of [-1, 1]) cara(x, [[a + 5, b - 10] as [number, number], [a + 5 + s * 3, b - 14], [a + 5 + s * 2, b - 17]], '#f0d9a0', 1);
  },
  hvezdy(x, W, H, r) {
    prechod(x, W, H, ['#10183a', '#1d2a5c', '#2d4478']);
    for (let i = 0; i < 90; i++) {
      x.fillStyle = r.pick(['#f6e4a4', '#ffffff', '#cfe0ff', '#e6b84a']);
      x.fillRect(r.f(0, W), r.f(0, H), 1, 1);
    }
    const V: [number, number][] = [
      [0.2, 0.3],
      [0.3, 0.24],
      [0.39, 0.32],
      [0.48, 0.42],
      [0.5, 0.66],
      [0.64, 0.7],
      [0.66, 0.46],
      [0.48, 0.42]
    ].map(([a, b]) => [a * W, b * H]);
    cara(x, V, '#7f94c8', 0.8);
    for (const [a, b] of V) kruh(x, a, b, 1.5, '#ffe9a0');
    // kometa
    mnoho(
      x,
      [
        [W * 0.92, H * 0.18],
        [W * 0.7, H * 0.02],
        [W * 0.72, H * 0.12]
      ],
      '#e8c878'
    );
    kruh(x, W * 0.92, H * 0.18, 2.2, '#fff6d8');
  },
  ozubi(x, W, H) {
    prechod(x, W, H, ['#6a5a48', '#a98a5a', '#5a4a3e']);
    const k = (a: number, b: number, R: number, n: number, c: string, c2: string, o: number) => {
      for (let i = 0; i < n; i++) {
        const u = (i / n) * TAU + o;
        x.save();
        x.translate(a + Math.cos(u) * R, b + Math.sin(u) * R);
        x.rotate(u);
        x.fillStyle = c;
        x.fillRect(-1.6, -1.6, 3.6, 3.2);
        x.restore();
      }
      kruh(x, a, b, R, c);
      kruh(x, a, b, R * 0.68, c2);
      for (let i = 0; i < 5; i++)
        cara(x, [[a, b] as [number, number], [a + Math.cos((i / 5) * TAU + o) * R * 0.8, b + Math.sin((i / 5) * TAU + o) * R * 0.8]], c, 2);
      kruh(x, a, b, R * 0.24, '#f0dca0');
    };
    k(W * 0.24, H * 0.56, H * 0.4, 16, '#c98a3a', '#5f4a36', 0);
    k(W * 0.5, H * 0.4, H * 0.27, 11, '#8fa0a4', '#46525a', 0.2);
    k(W * 0.76, H * 0.62, H * 0.44, 18, '#b0603a', '#4a3630', 0.1);
  },
  noty(x, W, H) {
    prechod(x, W, H, ['#3a2050', '#7a3a5a', '#d88a4a']);
    const vl = (i: number, k: number) => H * 0.3 + k * 3.1 + Math.sin(i * 0.075) * 5;
    for (let k = 0; k < 5; k++)
      cara(
        x,
        Array.from({ length: W + 1 }, (_, i) => [i, vl(i, k)] as [number, number]),
        '#f0d9a0',
        0.8
      );
    for (let i = 0; i < 9; i++) {
      const a = 8 + i * 9.4,
        b = vl(a, [3, 1, 2, 4, 0, 2, 3, 1, 2][i]);
      kruh(x, a, b, 1.9, '#fff4d0');
      cara(x, [[a + 1.6, b] as [number, number], [a + 1.6, b - 8]], '#fff4d0', 1);
      if (i % 2) cara(x, [[a + 1.6, b - 8] as [number, number], [a + 4.6, b - 6]], '#fff4d0', 1.4);
    }
    // harmonika dole uprostřed
    for (let i = 0; i < 9; i++) {
      x.fillStyle = i % 2 ? '#c8402e' : '#f0e0b8';
      x.fillRect(W * 0.5 - 13.5 + i * 3, H - 9 + Math.abs(i - 4) * 0.5, 3, 9);
    }
    x.fillStyle = '#2a1a22';
    x.fillRect(W * 0.5 - 18, H - 10, 5, 10);
    x.fillRect(W * 0.5 + 13, H - 10, 5, 10);
  },
  mesto(x, W, H, r) {
    prechod(x, W, H, ['#152238', '#2f4a68', '#c88a5a']);
    for (let i = 0; i < W;) {
      const w = r.int(5, 10),
        h = r.int(8, H - 6);
      x.fillStyle = r.pick(['#23303f', '#2d3c4c', '#1b2634', '#35404a']);
      x.fillRect(i, H - h, w - 1, h);
      for (let b = H - h + 2; b < H - 1; b += 3)
        for (let a = i + 1; a < i + w - 2; a += 2)
          if (r.ch(0.55)) {
            x.fillStyle = r.pick(['#ffd277', '#ffb74d', '#fff0c0']);
            x.fillRect(a, b, 1, 1);
          }
      i += w;
    }
    kruh(x, W * 0.82, H * 0.2, 3, '#f8eec8');
  },
  kvety(x, W, H) {
    prechod(x, W, H, ['#d9b35a', '#e8cd86', '#c99a44']);
    for (let i = 0; i < 6; i++) {
      const a = W * (0.09 + i * 0.165),
        b = H * (i % 2 ? 0.36 : 0.52),
        c = ['#c03a2c', '#2f6f8a', '#d8703a', '#8a3a68', '#c03a2c', '#2f6f8a'][i];
      cara(x, [[a, b] as [number, number], [a + (i % 2 ? 2 : -2), H]], '#3f6a34', 1.6);
      for (const s of [-1, 1])
        mnoho(
          x,
          [
            [a, H * 0.86],
            [a + s * 6, H * 0.66],
            [a + s * 2, H * 0.72]
          ],
          '#4f7a3a'
        );
      for (let k = 0; k < 8; k++) kruh(x, a + Math.cos((k / 8) * TAU) * 4.3, b + Math.sin((k / 8) * TAU) * 4.3, 2.3, c);
      kruh(x, a, b, 3, '#f6e6a8');
      kruh(x, a, b, 1.3, '#7a4a24');
    }
  },
  draci(x, W, H, r) {
    prechod(x, W, H, ['#4f93a8', '#9ac4bc', '#e6cf8c']);
    for (const [a, b, s, c, d] of [
      [0.24, 0.3, 6, '#c8402e', '#f0c04a'],
      [0.55, 0.22, 7.4, '#e0a030', '#2f6f8a'],
      [0.82, 0.38, 5.4, '#7a4a8a', '#f0e0b0']
    ] as [number, number, number, string, string][]) {
      const X0 = W * a,
        Y = H * b;
      cara(
        x,
        Array.from({ length: 14 }, (_, i) => [X0 - i * 1.5 + Math.sin(i) * 1.2, Y + s + i * 1.4] as [number, number]),
        '#6a4a34',
        0.7
      );
      mnoho(
        x,
        [
          [X0, Y - s],
          [X0 + s * 0.8, Y],
          [X0, Y + s],
          [X0 - s * 0.8, Y]
        ],
        c
      );
      mnoho(
        x,
        [
          [X0, Y - s],
          [X0 + s * 0.8, Y],
          [X0, Y]
        ],
        d
      );
      mnoho(
        x,
        [
          [X0, Y + s],
          [X0 - s * 0.8, Y],
          [X0, Y]
        ],
        d
      );
    }
    x.fillStyle = '#7a8a3a';
    x.fillRect(0, H - 4, W, 4);
    for (let i = 0; i < 7; i++) {
      const a = W * 0.08 + i * 12 + r.f(-2, 2);
      x.fillStyle = r.pick(['#8a3a2e', '#2d4c6a', '#5a3a6a', '#a8702a']);
      x.fillRect(a, H - 8, 2, 4);
      kruh(x, a + 1, H - 9, 1.3, '#f0cfa0');
    }
  },
  houby(x, W, H, r) {
    prechod(x, W, H, ['#2a3a34', '#4a6a4e', '#8a8a4a']);
    for (let i = 0; i < 9; i++) {
      const a = 6 + i * 9.8 + r.f(-1.5, 1.5),
        s = r.f(0.7, 1.25),
        h = 9 * s;
      x.fillStyle = '#f0e6cc';
      x.fillRect(a - 1.3 * s, H - h, 2.8 * s, h);
      x.fillStyle = r.pick(['#c8482e', '#a86a34', '#d89a3a', '#6a5a9a']);
      x.beginPath();
      x.ellipse(a, H - h, 5.6 * s, 4.6 * s, 0, Math.PI, TAU);
      x.fill();
      for (const [q, w] of [
        [-2.6, -1.6],
        [0.4, -3],
        [2.8, -1.3]
      ])
        kruh(x, a + q * s, H - h + w * s, 0.8, '#fff2d8');
    }
    for (let i = 0; i < W; i += 2) cara(x, [[i, H] as [number, number], [i + r.f(-1, 1), H - r.f(1, 4)]], '#7f9a4a', 0.8);
  },
  ryby(x, W, H, r) {
    prechod(x, W, H, ['#8fc4c0', '#3f8f9a', '#1f5a72']);
    for (const [a, b, s, c] of [
      [0.2, 0.34, 1.3, '#e08a3a'],
      [0.48, 0.6, 1.7, '#d8c06a'],
      [0.78, 0.36, 1.2, '#c8503a'],
      [0.84, 0.76, 0.9, '#e6d8a8'],
      [0.12, 0.78, 0.9, '#c8c0d8']
    ] as [number, number, number, string][]) {
      const X0 = W * a,
        Y = H * b;
      x.fillStyle = c;
      x.beginPath();
      x.ellipse(X0, Y, 7 * s, 3 * s, 0, 0, TAU);
      x.fill();
      mnoho(
        x,
        [
          [X0 - 6 * s, Y],
          [X0 - 10.5 * s, Y - 3.4 * s],
          [X0 - 10.5 * s, Y + 3.4 * s]
        ],
        c
      );
      for (let k = 0; k < 3; k++)
        cara(
          x,
          [[X0 - 3 * s + k * 2.4 * s, Y - 2 * s] as [number, number], [X0 - 2 * s + k * 2.4 * s, Y], [X0 - 3 * s + k * 2.4 * s, Y + 2 * s]],
          '#7a3a2a',
          0.7
        );
      kruh(x, X0 + 4.6 * s, Y - 0.6 * s, 0.9, '#1a1a22');
    }
    for (let i = 0; i < 20; i++) kruh(x, r.f(0, W), r.f(0, H), r.f(0.5, 1), '#dff4f0');
  },
  vlny(x, W, H) {
    prechod(x, W, H, ['#14223c', '#24466a', '#8a7a5a']);
    const a = W * 0.5,
      b = H * 0.3;
    for (let i = 9; i > 0; i--) {
      x.strokeStyle = ['#f0c860', '#d8874a', '#7fb0b8'][i % 3];
      x.lineWidth = 1.7;
      x.beginPath();
      x.arc(a, b, i * 5.4, 0, TAU);
      x.stroke();
    }
    mnoho(
      x,
      [
        [a, b - 1],
        [a + 5, H],
        [a + 3, H],
        [a, b + 6],
        [a - 3, H],
        [a - 5, H]
      ],
      '#efe2ba'
    );
    for (const h of [0.55, 0.72, 0.88]) cara(x, [[a - 5 * (h - 0.3), H * h] as [number, number], [a + 5 * (h - 0.3), H * h]], '#efe2ba', 1);
    kruh(x, a, b, 2.4, '#fff4c8');
  },
  vlak(x, W, H, r) {
    prechod(x, W, H, ['#c9a45e', '#e6d0a0', '#7a6a4a']);
    const y = H - 6;
    for (let i = 0; i < 9; i++) kruh(x, W * 0.62 - i * 6.6, 7 + Math.sin(i * 1.3) * 2, 3 + i * 0.35, i % 2 ? '#f4eee0' : '#dcd2c0');
    x.fillStyle = '#26443c';
    x.fillRect(W * 0.46, y - 10, 28, 8);
    x.fillRect(W * 0.46, y - 15, 9, 13);
    x.fillStyle = '#ffd98a';
    x.fillRect(W * 0.46 + 2, y - 13, 5, 4);
    x.fillStyle = '#1b2f2a';
    x.fillRect(W * 0.62, y - 16, 4, 7);
    x.fillStyle = '#b0603a';
    x.fillRect(W * 0.46, y - 4, 32, 2);
    kruh(x, W * 0.46 + 29, y - 7, 2, '#fff0b8');
    for (let i = 0; i < 4; i++) {
      x.fillStyle = i % 2 ? '#7a3a30' : '#3a5a6a';
      x.fillRect(W * 0.46 - 12 - i * 12, y - 11, 11, 9);
      x.fillStyle = '#ffd98a';
      for (let k = 0; k < 3; k++) x.fillRect(W * 0.46 - 10.5 - i * 12 + k * 3, y - 9, 2, 3);
    }
    for (let i = 0; i < 15; i++) kruh(x, 4 + i * 5.6, y - 1, 1.6, '#201c1a');
    x.fillStyle = '#4a3a2c';
    x.fillRect(0, y + 1, W, 1.4);
    for (let i = 0; i < W; i += 3) x.fillRect(i, y + 3, 1.4, 2);
  },
  // okna plná lidí: jediná mozaika, kterou navrhl člověk, co věřil, že se jednou rozsvítí
  okna(x, W, H, r) {
    x.fillStyle = '#1a2130';
    x.fillRect(0, 0, W, H);
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 11; i++) {
        const a = 1.5 + i * 8.1,
          b = 1.5 + j * 9;
        x.fillStyle = r.pick(['#ffd27a', '#ffbc5a', '#ffe2a4', '#f6a94a', '#e8d8b0']);
        x.fillRect(a, b, 6, 7);
        x.fillStyle = '#5a4632';
        x.fillRect(a + 2.6, b, 0.8, 7);
        const c = r.pick(['#3a2c28', '#5a3a4a', '#2f4a5a', '#7a3a2a']),
          q = a + r.f(1.6, 4.2);
        if (r.ch(0.72)) {
          kruh(x, q, b + 3, 1.2, '#e8bf92');
          x.fillStyle = c;
          x.fillRect(q - 1.4, b + 4, 2.8, 3);
          if (r.ch(0.35)) cara(x, [[q + 1, b + 4.6] as [number, number], [q + 2.6, b + 2]], c, 0.9);
        } else {
          x.fillStyle = r.pick(['#4f7a3a', '#c8402e', '#8a4a2a']);
          x.fillRect(a + 1, b + 5, 2, 2);
        }
      }
  }
};
const HOTOVE = new Map<string, THREE.CanvasTexture>();
/** Mozaika 9 × 2,8 m. Kamínek má deset centimetrů. */
export function mozaika(m: Motiv, seed: number): THREE.CanvasTexture {
  const kl = m + seed;
  let t = HOTOVE.get(kl);
  if (t) return t;
  const W = 90,
    H = 28,
    K = 9,
    r = rng(seed * 31 + m.length * 7),
    a = document.createElement('canvas'),
    b = document.createElement('canvas');
  a.width = W;
  a.height = H;
  b.width = W * K;
  b.height = H * K;
  const x = a.getContext('2d', { willReadFrequently: true })!,
    y = b.getContext('2d')!;
  KRESBY[m](x, W, H, r);
  const D = x.getImageData(0, 0, W, H).data;
  y.fillStyle = '#2c2620';
  y.fillRect(0, 0, b.width, b.height);
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      // pár kamínků za ta léta vypadlo
      if (r.ch(0.006)) continue;
      const q = (j * W + i) * 4,
        k = r.f(0.82, 1.14) + (r.ch(0.05) ? 0.25 : 0),
        c = [0, 1, 2].map(n => Math.min(255, Math.round(D[q + n] * k + r.f(-6, 6))));
      y.fillStyle = `rgb(${c.join()})`;
      y.save();
      y.translate(i * K + K / 2, j * K + K / 2);
      y.rotate(r.f(-0.07, 0.07));
      const s = r.f(7.2, 8.4);
      y.fillRect(-s / 2, -s / 2, s, s);
      y.restore();
    }
  t = new THREE.CanvasTexture(b);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  HOTOVE.set(kl, t);
  return t;
}
