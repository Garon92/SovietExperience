// Snímek z družice: noční Svaz na papíře. Svítí na něm přesně to, co hráč rozsvítil; první snímek zůstává, jaký byl.
import type { Ui } from './ui';
import M from '../../assets/ussr.json';
import { S, dayN } from '../core/state';
import { hash, rng } from '../core/rng';
import { mn } from '../core/rod';
import { CITIES, MESTO } from '../data/cities';
import { misto } from '../data/mista';
import { project } from '../map/worldmap';
import { svitiTed } from '../game/snimek';
import { audio } from '../audio/audio';
import { kolikMaj } from '../game/moskva';
import { domov } from '../game/svet';
import { bunky } from './bunky';
import { ic } from './kit';
import { T } from './rozhovor';

export const SNIMEKCSS = `
.snk{display:grid;justify-items:center;gap:14px}.snk .snp{position:relative;width:min(980px,calc(var(--vw)*90),calc((var(--vh)*100 - 190px)*1.42));padding:14px 14px 0;background:#e9e2cf;box-shadow:0 14px 40px #000c,0 1px 0 #fff8 inset;border-radius:2px;transform:rotate(-.6deg)}
.snk .sno{position:relative;aspect-ratio:3/2;overflow:hidden;background:#05070c}.snk canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.snk .sno>i{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;pointer-events:none}.snk .sno b{position:absolute;pointer-events:auto}.snk .sno>i:hover{box-shadow:0 0 0 1.5px #ffe2a8}
.snk .snt{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:50px;color:#3a3a44;font:italic 22px/1.2 'Bradley Hand','Segoe Print','Ink Free',cursive}.snk .snt small{font:13px 'PT Mono';color:#7d7563;font-style:normal}
.snk .snb{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;min-height:44px;align-items:center}.snk .snb button{white-space:nowrap}
@media(max-width:760px){.snk .snt{font-size:16px;min-height:40px}.snk .snp{padding:8px 8px 0}.snk .snt small{display:none}}
`;
const [X0, Y0, X1, Y1] = M.box as [number, number, number, number],
  W = 1500,
  H = 1000,
  K = Math.min(W / (X1 - X0), H / (Y1 - Y0)),
  /** město na snímku v procentech */ naP = (id: string): [number, number] => {
    const c = misto(id)!,
      [x, y] = project(c.lat, c.lon);
    return [((x - X0) * K + (W - (X1 - X0) * K) / 2) / W, ((y - Y0) * K + (H - (Y1 - Y0) * K) / 2) / H];
  };
let podklad: HTMLCanvasElement | null = null;
/** Země bez světel se nakreslí jednou: moře, souš, řeky a oblačnost. */
function zeme(): HTMLCanvasElement {
  if (podklad) return podklad;
  const c = document.createElement('canvas'),
    g = c.getContext('2d')!,
    r = rng(1957);
  c.width = W;
  c.height = H;
  const more = g.createLinearGradient(0, 0, W, H);
  more.addColorStop(0, '#0a1018');
  more.addColorStop(1, '#05080d');
  g.fillStyle = more;
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate((W - (X1 - X0) * K) / 2, (H - (Y1 - Y0) * K) / 2);
  g.scale(K, K);
  g.translate(-X0, -Y0);
  const cara = (l: number[], od: number, zavri: boolean) => {
    let x = 0,
      y = 0;
    for (let i = od; i < l.length; i += 2) {
      x += l[i];
      y += l[i + 1];
      i === od ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    if (zavri) g.closePath();
  };
  const plocha = (L: number[][], barva: string) => {
    g.beginPath();
    for (const l of L) cara(l, 0, true);
    g.fillStyle = barva;
    g.fill('evenodd');
  };
  plocha(M.land as number[][], '#161d28');
  g.save();
  g.beginPath();
  for (const l of M.land as number[][]) cara(l, 0, true);
  g.clip('evenodd');
  // hory a sníh na severu
  for (const l of M.ranges as number[][]) {
    g.beginPath();
    cara(l, 2, false);
    g.lineWidth = l[0] * 1.5;
    g.strokeStyle = `rgba(150,170,200,${0.05 * l[1]})`;
    g.stroke();
  }
  const snih = g.createLinearGradient(0, Y0, 0, Y1);
  snih.addColorStop(0, 'rgba(150,170,200,.2)');
  snih.addColorStop(0.62, 'rgba(150,170,200,.05)');
  snih.addColorStop(1, 'rgba(150,170,200,0)');
  g.fillStyle = snih;
  g.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  g.restore();
  plocha(M.lakes as number[][], '#080c13');
  g.strokeStyle = 'rgba(8,12,19,.8)';
  for (const l of M.rivers as number[][]) {
    g.beginPath();
    cara(l, 2, false);
    g.lineWidth = Math.max(5, l[1]);
    g.stroke();
  }
  g.restore();
  // oblačnost v táhlých pásech
  for (let i = 0; i < 300; i++) {
    const p = r.int(0, 6),
      t = r(),
      x = t * W * 1.2 - W * 0.1,
      y = H * (0.08 + p * 0.145) + Math.sin(t * 5 + p * 1.7) * 62 + r.f(-34, 34),
      R = r.f(28, 120),
      o = g.createRadialGradient(x, y, 0, x, y, R);
    o.addColorStop(0, `rgba(168,182,204,${r.f(0.012, 0.05)})`);
    o.addColorStop(1, 'rgba(168,182,204,0)');
    g.fillStyle = o;
    g.fillRect(x - R, y - R, 2 * R, 2 * R);
  }
  return (podklad = c);
}
function nakresli(c: HTMLCanvasElement, sv: string[]) {
  const g = c.getContext('2d')!;
  c.width = W;
  c.height = H;
  g.drawImage(zeme(), 0, 0);
  g.globalCompositeOperation = 'lighter';
  for (const id of sv) {
    const m = MESTO[id];
    if (!m) continue;
    const [px, py] = naP(id),
      x = px * W,
      y = py * H,
      r = rng(hash('snimek' + id)),
      R = 9 + m.pop * 5,
      o = g.createRadialGradient(x, y, 0, x, y, R);
    o.addColorStop(0, 'rgba(255,214,150,.95)');
    o.addColorStop(0.22, 'rgba(255,178,92,.55)');
    o.addColorStop(1, 'rgba(255,150,60,0)');
    g.fillStyle = o;
    g.fillRect(x - R, y - R, 2 * R, 2 * R);
    for (let i = 0; i < 5 + m.pop * 5; i++) {
      const a = r() * 6.28,
        d = r() ** 1.6 * (3 + m.pop * 2.4);
      g.fillStyle = `rgba(255,${r.int(205, 240)},${r.int(160, 215)},${r.f(0.5, 1)})`;
      g.fillRect(x + Math.cos(a) * d - 0.9, y + Math.sin(a) * d - 0.9, 1.8, 1.8);
    }
  }
  g.globalCompositeOperation = 'source-over';
  // zrno filmu a řádky přenosu
  const z = rng(sv.length * 31 + 7);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = z() < 0.5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.09)';
    g.fillRect(z() * W, z() * H, 1.6, 1.6);
  }
  g.fillStyle = 'rgba(0,0,0,.1)';
  for (let y = 0; y < H; y += 4) g.fillRect(0, y, W, 1);
  const v = g.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.62);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,.6)');
  g.fillStyle = v;
  g.fillRect(0, 0, W, H);
}
/** Co na první snímek přidal ten, komu ho hráč nechal. */
function stopa(): string {
  const q = S.kasym;
  if (!q?.k || !S.sni) return '';
  if (q.o === 1) {
    // kroužek kolem místa, kde hráč přistál
    const [x, y] = naP(q.m);
    return `<svg viewBox="0 0 150 100" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none"><ellipse cx="${x * 150}" cy="${y * 100}" rx="4.6" ry="3.6" transform="rotate(-12 ${x * 150} ${y * 100})" fill="none" stroke="#c0392b" stroke-width=".7" stroke-linecap="round" stroke-dasharray="25 1.6"/></svg>`;
  }
  if (q.o === 2)
    return `<span style="position:absolute;left:50%;top:6px;font-size:30px;color:#c9a13b;filter:drop-shadow(0 3px 3px #000a)">${ic('star')}</span>`;
  return '<span style="position:absolute;right:9%;bottom:12%;width:15%;aspect-ratio:1;border-radius:50%;border:5px solid #a9762a55;box-shadow:inset 0 0 0 2px #a9762a22"></span>';
}
/** Štítek světla platí jen tam, kde mu žádné jiné není blíž: ve shluku se pod myší i prstem ozve to, na které se míří. */
function rozdel(o: HTMLElement) {
  const I = [...o.querySelectorAll<HTMLElement>('i>b')],
    R = matchMedia('(pointer:coarse)').matches ? 22 : 14,
    B = bunky(
      I.map(({ parentElement: p }) => [(parseFloat(p!.style.left) / 100) * o.clientWidth, (parseFloat(p!.style.top) / 100) * o.clientHeight]),
      R
    );
  I.forEach((e, i) => {
    e.style.inset = 11 - R + 'px';
    e.style.clipPath = `polygon(${B[i].map(([x, y]) => `${(x + R).toFixed(1)}px ${(y + R).toFixed(1)}px`).join(',')})`;
  });
}
export function snimekOkno(ui: Ui, kdy: 'prvni' | 'dnes' = 'dnes') {
  const N = S.sni;
  if (!N) return;
  const ted = svitiTed(),
    dnesDoma = domov(),
    zmena = ted.length !== N.sv.length || ted.some(id => !N.sv.includes(id)) || dnesDoma !== N.dom;
  let co = zmena ? kdy : 'prvni';
  audio.sfx('paper', { vol: 0.6 });
  const e = ui.win('snimek', '<div class="snk"></div>', { cls: 'pvw' }),
    kresli = () => {
      const sv = co === 'prvni' ? N.sv : ted,
        ceka = !!S.kasym && !S.kasym.k;
      e.querySelector('.snk')!.innerHTML = `<div class="snp"><div class="sno"><canvas></canvas>${sv
        .filter(id => MESTO[id])
        .map(id => {
          const [x, y] = naP(id);
          return `<i style="left:${x * 100}%;top:${y * 100}%"><b ${T(MESTO[id].cs, id === (co === 'prvni' ? N.dom : dnesDoma) ? 'Domov.' : id === 'moskva' && co !== 'prvni' && kolikMaj() < 7 ? `Svítí ${kolikMaj()} ze 7 majáků.` : 'Svítí.')}></b></i>`;
        })
        .join('')}${co === 'prvni' ? stopa() : ''}</div><div class="snt"><span>${co === 'prvni' ? `Den ${N.d}` : `Den ${dayN()}`} · ${
        sv.length ? `svítí ${mn(sv.length, 'město', 'města', 'měst')}` : 'samá tma'
      }</span><small>z ${CITIES.length}</small></div></div><div class="snb">${
        zmena
          ? `<button class="tb ${co === 'prvni' ? 'on' : ''}" data-k="prvni">${ic('raketa')}První snímek</button><button class="tb ${co === 'dnes' ? 'on' : ''}" data-k="dnes">${ic('moon')}Dnes v noci</button>`
          : ''
      }${ceka ? `<button class="bt" data-kas ${T('Starý Kasym', 'Přál si, aby mu shora někdo řekl, jestli ještě někde svítí.')}>${ic('map')}Ukázat ho Kasymovi</button>` : ''}</div>`;
      nakresli(e.querySelector('canvas')!, sv);
      vel.disconnect();
      vel.observe(e.querySelector('.sno')!);
    },
    vel = new ResizeObserver(([q]) => rozdel(q.target as HTMLElement));
  kresli();
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest<HTMLElement>('[data-k],[data-kas]');
    if (!b) return;
    ev.stopPropagation();
    if (b.dataset.kas != null) return (ui.close(), ui.map('zeme', S.kasym!.m));
    co = b.dataset.k as typeof co;
    audio.sfx('click', { vol: 0.5 });
    kresli();
  });
}
