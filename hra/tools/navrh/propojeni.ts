// Obrázek do plánu: jak do sebe části hry zapadají. Uprostřed světlo, kolem dokola sedm částí a mezi nimi, co si předávají.
import { host, vec, ic } from './spol';
import { porCss } from '../../src/ui/kit';
type P = [number, number];
export async function propojeni() {
  const W = innerWidth,
    H = innerHeight,
    cx = W / 2,
    cy = H / 2 + 6,
    RX = 470,
    RY = 292;
  const U: [string, string, string][] = [
      ['TOVÁRNA', 'soucastky', ''],
      ['OBCHOD', 'ropa', ''],
      ['KRAJE', 'radio', ''],
      ['FRAKCE', 'odznak', ''],
      ['LIDÉ', '', 'babka'],
      ['POSTAVA', '', 'hornik'],
      ['DOMY', 'klice', '']
    ],
    at = (i: number): P => {
      const a = -Math.PI / 2 + (i / 7) * Math.PI * 2;
      return [cx + Math.cos(a) * RX, cy + Math.sin(a) * RY];
    };
  const MEZI = [
    'zboží',
    'vlaky a zakázky',
    'komu to tam patří',
    'spojenec, nebo nájezd',
    'parťáci, triky, tipy',
    'nová cesta dovnitř',
    'materiál a plány'
  ];
  let s = '',
    t = '';
  const sip = (A: P, B: P, r1: number, r2: number, ben: number, col: string, w: number, l = '', k = 0.5, off = 0) => {
    const dx = B[0] - A[0],
      dy = B[1] - A[1],
      L = Math.hypot(dx, dy),
      nx = -dy / L,
      ny = dx / L,
      m: P = [(A[0] + B[0]) / 2 + nx * ben, (A[1] + B[1]) / 2 + ny * ben],
      q = (t: number): P => [
        (1 - t) ** 2 * A[0] + 2 * t * (1 - t) * m[0] + t * t * B[0],
        (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * m[1] + t * t * B[1]
      ],
      a = r1 / L,
      b = 1 - r2 / L,
      P0: P[] = Array.from({ length: 30 }, (_, i) => q(a + ((b - a) * i) / 29)),
      e = P0[29],
      f = P0[27],
      an = Math.atan2(e[1] - f[1], e[0] - f[0]),
      h = w * 2.9;
    s += `<path d="M${P0.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/><path d="M${e[0] + Math.cos(an) * h * 0.8} ${e[1] + Math.sin(an) * h * 0.8}L${e[0] + Math.cos(an + 2.45) * h} ${e[1] + Math.sin(an + 2.45) * h}L${e[0] + Math.cos(an - 2.45) * h} ${e[1] + Math.sin(an - 2.45) * h}Z" fill="${col}"/>`;
    if (l) {
      const c = q(a + (b - a) * k);
      t += `<div class="lb" style="left:${c[0] + nx * off}px;top:${c[1] + ny * off}px;--c:${col}">${l}</div>`;
    }
  };
  for (let i = 0; i < 7; i++) sip(at(i), at((i + 1) % 7), 82, 86, -34, '#d9a441', 5, MEZI[i], 0.5, i === 3 ? -20 : -4);
  const c: P = [cx, cy];
  sip(at(0), c, 84, 92, 0, '#ffe2a0', 7, 'proud', 0.46);
  sip(c, at(4), 92, 88, 0, '#ffe2a0', 7, 'přitáhne lidi', 0.56);
  sip(c, at(3), 92, 88, 0, '#e8705a', 7, 'přitáhne i nájezdníky', 0.56);
  sip(at(2), at(0), 88, 92, 26, '#8fb0d8', 4, 'suroviny, co doma nejsou', 0.46);
  sip(at(0), at(5), 88, 90, 24, '#8fb0d8', 4, 'výbava', 0.52);
  const uz = U.map(([n, v, p], i) => {
    const [x, y] = at(i);
    return `<div class="uz pp" style="left:${x}px;top:${y}px"><div class="ob">${v ? vec(v) : `<div class="por" style="width:76px;height:76px;border-radius:50%;${porCss(p, true)}"></div>`}</div><b>${n}</b></div>`;
  }).join('');
  host.innerHTML = `<style>.uz{position:absolute;transform:translate(-50%,-50%);width:150px;height:124px;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;box-shadow:inset 0 0 30px #4a34149c,0 0 0 2px #0b0a08,0 0 0 3.5px #6b6a4e,0 10px 22px #000b}.uz b{font:400 19px 'Russo One';letter-spacing:.05em;color:#2a1c0a}.ob{position:relative;width:84px;height:80px;display:grid;place-items:center}.ob .im{position:absolute;inset:0}.lb{position:absolute;transform:translate(-50%,-50%);font:18px 'PT Mono';color:#f1e2b0;background:#14150ff2;border-radius:3px;padding:4px 10px;box-shadow:0 0 0 1.5px var(--c);white-space:nowrap}</style><div class="dk" style="position:absolute;inset:0"></div><div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 51%,#ffb35a4d,#ffb35a14 24%,#0000 44%)"></div><svg style="position:absolute;inset:0" width="${W}" height="${H}">${s}</svg><div style="position:absolute;left:${cx}px;top:${cy}px;transform:translate(-50%,-50%);width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,#fff0c4,#ffc05e 44%,#a35a16 100%);box-shadow:0 0 70px 16px #ffb35a88,0 0 0 3px #ffe2a0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#3a1c06">${ic('bulb').replace('class="i"', 'class="i" style="font-size:82px"')}<b style="font:400 25px 'Russo One';letter-spacing:.06em">SVĚTLO</b></div>${uz}${t}`;
}
