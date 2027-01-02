// Fotorežim: hra stojí, kamera se dá natočit kamkoliv, vloží se film a rámeček a obrázek se uloží.
import { audio } from '../audio/audio';
import { S, clamp, dayN, obrazek, smazObrazek, snimky, ulozObrazek } from '../core/state';
import { CITIES } from '../data/cities';
import { FILMY, POZY, RAMY, SVETLA, type FilmD, type Vrstva } from '../data/filmy';
import { misto } from '../data/mista';
import { azbuka } from '../data/tuning';
import type { Game } from '../game/game';
import { zavriOci } from '../game/zoci';
import type { Unit } from '../game/units';
import { MOODS, type Mood, type Oko } from '../render/engine';
import { WU } from '../render/materials';
import { jeviste, nebe } from '../world/jeviste';
import { el, ic } from './kit';
import { pohAlbum } from './pohlednice';
import { T } from './rozhovor';
import type { Ui } from './ui';

export const FOTOCSS = `
.ftv{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.ftr{position:fixed;inset:0;z-index:70;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none}.ftr.tahne{cursor:grabbing}
.ftr .ftp{position:absolute;left:0;right:0;bottom:0;display:grid;justify-items:center;gap:9px;padding:34px 12px calc(12px + var(--sb));background:linear-gradient(#0000,#060504d9 46%);pointer-events:none;cursor:default;zoom:var(--u)}.ftr .ftp>*{pointer-events:auto}
.ftr .fch{display:flex;gap:7px;max-width:min(1420px,100%);overflow-x:auto;scrollbar-width:none;padding:3px;align-items:stretch}.ftr .fch::-webkit-scrollbar{display:none}
.ftr .fch button{flex:none;min-height:42px;padding:0 13px;border:0;border-radius:4px;background:#1c1912e0;box-shadow:inset 0 0 0 1px #ffffff1c;color:#efe2b8;font:400 14.500px 'Russo One';cursor:pointer;display:flex;gap:7px;align-items:center;white-space:nowrap}.ftr .fch button:hover{background:#2c271be8}.ftr .fch button.on{box-shadow:inset 0 0 0 2px var(--zar);color:var(--zar)}
.ftr .fch button.fil{padding:0;width:92px;height:62px;position:relative;overflow:hidden;align-items:flex-end;justify-content:center}.ftr .fch button.fil i{position:absolute;inset:0;background-size:cover;background-position:center}.ftr .fch button.fil span{position:relative;width:100%;padding:9px 2px 4px;font-size:12px;text-align:center;background:linear-gradient(#0000,#000c)}
.ftr .fch .fdl{flex:none;width:1px;margin:4px 4px;background:#ffffff2e}.ftr .fch label{display:flex;gap:12px;align-items:center;padding:0 14px;min-height:42px;border-radius:4px;background:#1c1912e0;box-shadow:inset 0 0 0 1px #ffffff1c;color:#efe2b8;font:400 14.500px 'Russo One'}.ftr .fch input{width:min(230px,36vw);accent-color:#ffb454}.ftr .fch label b{min-width:52px;text-align:right;color:var(--zar);font-weight:400}
.ftr .fza{display:flex;gap:6px;align-items:center;justify-content:center}.ftr .fza button.fzt{width:74px;height:56px;border:0;border-radius:5px;background:none;color:#cdc09a;font:400 12px 'Russo One';display:grid;justify-items:center;align-content:center;gap:4px;cursor:pointer;text-shadow:0 1px 4px #000}.ftr .fza button.fzt svg{font-size:23px}.ftr .fza button.fzt:hover{color:#fff0cc}.ftr .fza button.fzt.on{color:var(--zar);box-shadow:inset 0 -3px 0 var(--zar)}
.ftr .spo{width:74px;height:74px;margin:0 12px;border-radius:50%;border:4px solid #f3e7c8;background:radial-gradient(circle at 38% 32%,#ffce86,#d5792a 62%,#8c4614);box-shadow:0 0 0 3px #0009,0 5px 16px #000c,inset 0 0 0 3px #0005;cursor:pointer;transition:transform .1s}.ftr .spo:hover{filter:brightness(1.1)}.ftr .spo:active{transform:scale(.92)}
.ftr .ftn{position:absolute;left:50%;top:calc(12px + var(--st));translate:-50% 0;padding:7px 14px;border-radius:4px;background:#0c0b08b8;color:#efe2b8;font:16px 'PT Sans Narrow';white-space:nowrap;pointer-events:none;transition:opacity .8s;zoom:var(--u)}
.ftr .ftz{position:absolute;right:calc(12px + env(safe-area-inset-right));top:calc(10px + var(--st));display:flex;gap:8px;zoom:var(--u)}.ftr .ftz .ib,.ftk1 .ib{pointer-events:auto}
.ftb{position:fixed;inset:0;z-index:74;background:#fff;pointer-events:none;animation:ftb .5s ease-out forwards}@keyframes ftb{to{opacity:0}}
.ftk1{position:fixed;inset:0;z-index:72;display:grid;place-content:center;justify-items:center;gap:18px;padding:16px;background:#070604e0;cursor:default}
.ftk1 img{max-width:min(1100px,92vw);max-height:calc(100dvh - 150px);display:block;box-shadow:0 18px 60px #000,0 2px 8px #000;rotate:-1.200deg;animation:ftvyv 2.600s ease-out both}@keyframes ftvyv{0%{filter:brightness(2.200) contrast(.15) sepia(.8);transform:translateY(60vh) rotate(9deg)}22%{transform:none}30%{filter:brightness(2) contrast(.2) sepia(.8)}100%{filter:none}}
.ftk1 .ftpl{display:flex;gap:14px;align-items:center;justify-content:center;font:19px/1.25 'PT Sans Narrow';color:#efe2b8;zoom:var(--u)}.ftk1 .ftpl img{height:74px;max-width:130px;animation:none;rotate:2deg}.ftk1 .ftpl span{max-width:330px}.ftk1.hned img{animation:none;rotate:none}.ftk1 .rd{display:flex;gap:9px;flex-wrap:wrap;justify-content:center;zoom:var(--u)}
.fta{width:min(1080px,calc(var(--vw)*100 - 36px));max-height:calc(var(--vh)*84);overflow:auto}.fta .hl{display:flex;gap:8px;align-items:center;margin-bottom:14px;flex-wrap:wrap}.fta .hl h2{margin:0 10px 0 0;display:flex;gap:9px;align-items:center}
.fta .mr{display:grid;grid-template-columns:repeat(auto-fill,minmax(196px,1fr));gap:20px 18px;padding:6px 10px 14px}.fta .mr button{border:0;background:none;padding:0;cursor:pointer;display:grid;place-items:center;transition:transform .15s}.fta .mr button:nth-child(3n){rotate:1.500deg}.fta .mr button:nth-child(3n+1){rotate:-1.300deg}.fta .mr button:hover{transform:scale(1.050)}.fta .mr img{max-width:100%;max-height:176px;display:block;box-shadow:0 4px 14px #000b}
body.foti #ui>*{opacity:0!important;pointer-events:none!important;transition:none}
@media(max-height:520px){.ftr .ftp{gap:4px;padding-top:20px;padding-bottom:6px}.ftr .spo{width:56px;height:56px}.ftr .fza button.fzt{height:46px;width:66px}.ftr .fch button.fil{height:48px;width:80px}.ftr .fch button,.ftr .fch label{min-height:36px}.ftr .ftn{top:6px}}
@media(max-width:560px){.ftr .fza{gap:0}.ftr .fza button.fzt{width:58px;font-size:11px}.ftr .spo{margin:0 5px;width:64px;height:64px}.ftr .ftn{top:calc(62px + var(--st))}.ftr .fch{max-width:100%;justify-self:stretch}}
`;

// ——— vrstvy filmu ———
type Rct = [x: number, y: number, w: number, h: number];
/** Šum, škrábance a jiskry mají být pokaždé stejné, ať se náhled neliší od fotky. */
const nahoda = (s: number) => () => ((s = (s * 16807) % 2147483647), (s - 1) / 2147483646);
let zrnoK: HTMLCanvasElement | null = null;
function zrno(): HTMLCanvasElement {
  if (zrnoK) return zrnoK;
  const k = (zrnoK = document.createElement('canvas')),
    n = 256,
    r = nahoda(77);
  k.width = k.height = n;
  const c = k.getContext('2d')!,
    d = c.createImageData(n, n);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (r() + r() + r() - 1.5) * 150;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  c.putImageData(d, 0, 0);
  return k;
}
const pruhl = (c: string, a: number) => {
  const n = parseInt(c.length < 5 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
};
function vrstva(c: CanvasRenderingContext2D, [, co, barva, sila]: Vrstva, [x, y, w, h]: Rct) {
  const r = nahoda(4242),
    m = Math.max(w, h);
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  if (co === 'barva') {
    c.fillStyle = pruhl(barva, sila);
    c.fillRect(x, y, w, h);
  } else if (co === 'okraj') {
    const g = c.createRadialGradient(x + w / 2, y + h / 2, m * 0.26, x + w / 2, y + h / 2, m * 0.64);
    g.addColorStop(0, pruhl(barva, 0));
    g.addColorStop(1, pruhl(barva, sila));
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  } else if (co === 'unik') {
    // světlo, které se do foťáku dostalo škvírou
    for (const [a, b, q, s] of [
      [1.02, 0.2, 0.42, 1],
      [0.93, 0.95, 0.3, 0.7],
      [-0.03, 0.62, 0.24, 0.55]
    ]) {
      const g = c.createRadialGradient(x + w * a, y + h * b, 0, x + w * a, y + h * b, m * q);
      g.addColorStop(0, pruhl(barva, sila * s));
      g.addColorStop(0.45, pruhl(barva, sila * s * 0.38));
      g.addColorStop(1, pruhl(barva, 0));
      c.fillStyle = g;
      c.fillRect(x, y, w, h);
    }
  } else if (co === 'zrno') {
    c.globalAlpha = sila;
    const q = Math.max(1, m / 1300),
      p = c.createPattern(zrno(), 'repeat')!;
    p.setTransform(new DOMMatrix().scale(q));
    c.fillStyle = p;
    c.fillRect(x, y, w, h);
  } else if (co === 'skraby') {
    for (let i = 0; i < 15; i++) {
      const X = x + r() * w,
        Y = y + r() * h * 0.7,
        d = h * (0.05 + r() * 0.5);
      c.strokeStyle = pruhl(barva, sila * (0.12 + r() * 0.4));
      c.lineWidth = Math.max(0.6, (m / 1500) * (0.6 + r()));
      c.beginPath();
      c.moveTo(X, Y);
      c.quadraticCurveTo(X + (r() - 0.5) * w * 0.012, Y + d / 2, X + (r() - 0.5) * w * 0.018, Y + d);
      c.stroke();
    }
    for (let i = 0; i < 46; i++) {
      c.fillStyle = pruhl(barva, sila * r() * 0.7);
      c.beginPath();
      c.arc(x + r() * w, y + r() * h, (m / 1500) * (0.5 + r() * 2), 0, 7);
      c.fill();
    }
  } else if (co === 'jiskry') {
    // částice, které prošly filmem: tečky a krátké stopy
    c.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const X = x + r() * w,
        Y = y + r() * h,
        a = r() * 7,
        d = r() < 0.18 ? (m / 90) * r() : 0;
      c.strokeStyle = pruhl(barva, sila * (0.2 + r() * 0.8));
      c.lineWidth = (m / 1400) * (0.7 + r() * r() * 3.4);
      c.beginPath();
      c.moveTo(X, Y);
      c.lineTo(X + Math.cos(a) * d + 0.01, Y + Math.sin(a) * d);
      c.stroke();
    }
  } else {
    // západ za obzorem: nahoře fialová, dole tyrkysová, mezi nimi růžový pruh
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, pruhl('#3a1470', sila));
    g.addColorStop(0.42, pruhl('#ff4fa0', sila * 0.85));
    g.addColorStop(0.56, pruhl('#ff9a5a', sila * 0.6));
    g.addColorStop(1, pruhl('#0e7f94', sila * 0.8));
    c.fillStyle = g;
    c.fillRect(x, y, w, h);
  }
  c.restore();
}

// ——— rámečky ———
interface Ram {
  /** kde je samotný obrázek */ vnitr: Rct;
  /** co se uloží */ cely: Rct;
  /** dokreslí papír, perforaci a popisek */ kresli(c: CanvasRenderingContext2D): void;
}
const stred = (W: number, H: number, w: number, h: number): Rct => [Math.round((W - w) / 2), Math.round((H - h) / 2), Math.round(w), Math.round(h)];
const vejde = (W: number, H: number, pomer: number, k: number): [number, number] => {
  const h = Math.min(H * k, (W * k) / pomer);
  return [h * pomer, h];
};
/** `dole` = jakou část výšky zabírá ovládání: rámeček se vejde nad něj. */
export function ramecek(id: string, W: number, H0: number, kde: string, den: string, dole = 0): Ram {
  const H = H0 * (1 - dole);
  if (id === 'kino') {
    const [w, h] = vejde(W, H, 2.35, 1),
      v = stred(W, H, w, h);
    return {
      vnitr: v,
      cely: v,
      kresli(c) {
        c.font = `italic ${h * 0.05}px 'PT Sans Narrow'`;
        c.textAlign = 'center';
        c.fillStyle = '#f3e6bd';
        c.shadowColor = '#000';
        c.shadowBlur = h * 0.02;
        c.fillText(`${kde}. ${den}.`, v[0] + w / 2, v[1] + h * 0.93);
      }
    };
  }
  if (id === 'momentka') {
    const h = Math.min(H * 0.9, W * 0.9 * 1.19),
      w = h / 1.19,
      q = stred(W, H, w, h),
      m = w * 0.06,
      s = w - 2 * m,
      v: Rct = [q[0] + m, q[1] + m, s, s];
    return {
      vnitr: v,
      cely: q,
      kresli(c) {
        papir(c, q, v, '#efe7d3');
        c.fillStyle = '#2b3350';
        c.textAlign = 'center';
        c.font = `italic ${w * 0.062}px 'Bradley Hand','Segoe Print','Marck Script',cursive`;
        c.fillText(`${kde}, ${den}`, q[0] + w / 2, q[1] + h - w * 0.075);
      }
    };
  }
  if (id === 'album') {
    const [w, h] = vejde(W, H, 1.46, 0.9),
      q = stred(W, H, w, h),
      m = w * 0.036,
      v: Rct = [q[0] + m, q[1] + m, w - 2 * m, h - 2 * m];
    return {
      vnitr: v,
      cely: q,
      kresli(c) {
        // vroubkovaný okraj, jaký dělala řezačka ve fotoateliéru
        const n = Math.round(w / (m * 0.42)),
          k = Math.round(h / (m * 0.42)),
          r = m * 0.115;
        papir(c, q, v, '#f1e9d6');
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = '#000';
        for (let i = 0; i <= n; i++) for (const y of [q[1], q[1] + h]) (c.beginPath(), c.arc(q[0] + (w * i) / n, y, r, 0, 7), c.fill());
        for (let i = 0; i <= k; i++) for (const x of [q[0], q[0] + w]) (c.beginPath(), c.arc(x, q[1] + (h * i) / k, r, 0, 7), c.fill());
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#6b5a3c';
        c.font = `${m * 0.44}px 'PT Mono'`;
        c.textAlign = 'right';
        c.fillText(`${kde} · ${den}`, q[0] + w - m * 1.1, q[1] + h - m * 0.33);
      }
    };
  }
  if (id === 'pohled') {
    const [w, h] = vejde(W, H, 1.5, 0.9),
      q = stred(W, H, w, h),
      m = w * 0.026,
      v: Rct = [q[0] + m, q[1] + m, w - 2 * m, h - 2 * m];
    return {
      vnitr: v,
      cely: q,
      kresli(c) {
        papir(c, q, v, '#efe6cf');
        const jm = azbuka(kde) || kde.toUpperCase();
        let vel = h * 0.17;
        c.font = `${vel}px 'Russo One'`;
        const sir = c.measureText(jm).width;
        if (sir > v[2] * 0.9) c.font = `${(vel *= (v[2] * 0.9) / sir)}px 'Russo One'`;
        c.textAlign = 'left';
        c.lineJoin = 'round';
        const x = v[0] + w * 0.035,
          y = v[1] + v[3] - h * 0.055;
        c.shadowColor = '#0009';
        c.shadowBlur = h * 0.03;
        c.strokeStyle = '#f6ecd2';
        c.lineWidth = vel * 0.17;
        c.strokeText(jm, x, y);
        c.shadowBlur = 0;
        const g = c.createLinearGradient(0, y - vel * 0.75, 0, y);
        g.addColorStop(0, '#e2a33a');
        g.addColorStop(1, '#b8402a');
        c.fillStyle = g;
        c.fillText(jm, x, y);
        c.font = `italic ${h * 0.075}px 'Bradley Hand','Segoe Print','Marck Script',cursive`;
        c.lineWidth = h * 0.014;
        c.fillStyle = '#2b3350';
        c.strokeText('Привет!', x + vel * 0.05, y - vel * 0.98);
        c.fillText('Привет!', x + vel * 0.05, y - vel * 0.98);
      }
    };
  }
  if (id === 'pas') {
    const [w, h] = vejde(W, H, 1.24, 0.94),
      q = stred(W, H, w, h),
      s = h * 0.115,
      b = w * 0.018,
      v: Rct = [q[0] + b, q[1] + s, w - 2 * b, h - 2 * s];
    return {
      vnitr: v,
      cely: q,
      kresli(c) {
        papir(c, q, v, '#15110d', false);
        const n = 11,
          pw = (w / n) * 0.5,
          ph = s * 0.42;
        for (const y of [q[1] + s * 0.36, q[1] + h - s * 0.36 - ph])
          for (let i = 0; i < n; i++) {
            c.fillStyle = '#d9cfb6';
            c.beginPath();
            c.roundRect(q[0] + (w * (i + 0.5)) / n - pw / 2, y, pw, ph, ph * 0.22);
            c.fill();
          }
        c.fillStyle = '#e39a3c';
        c.font = `${s * 0.2}px 'Russo One'`;
        c.textAlign = 'left';
        c.fillText(`${(dayN() % 36) + 1}`, q[0] + w * 0.045, q[1] + s * 0.25);
        c.fillText(`▸ ${(dayN() % 36) + 1}А`, q[0] + w * 0.52, q[1] + s * 0.25);
        c.fillText(`ФОТО-64   ${azbuka(kde) || kde}`, q[0] + w * 0.045, q[1] + h - s * 0.09);
        c.textAlign = 'right';
        c.fillText(den, q[0] + w * 0.955, q[1] + h - s * 0.09);
      }
    };
  }
  return { vnitr: [0, 0, W, H0], cely: [0, 0, W, H0], kresli: () => {} };
}
/** Papír kolem obrázku: uprostřed díra, lehce zažloutlé kraje. */
function papir(c: CanvasRenderingContext2D, q: Rct, v: Rct, barva: string, stin = true) {
  const g = c.createLinearGradient(q[0], q[1], q[0] + q[2], q[1] + q[3]);
  g.addColorStop(0, barva);
  g.addColorStop(1, stin ? '#dccfae' : barva);
  c.fillStyle = g;
  c.beginPath();
  c.rect(...q);
  c.rect(v[0], v[1] + v[3], v[2], -v[3]);
  c.fill('evenodd');
  c.strokeStyle = stin ? '#5b482a66' : '#000';
  c.lineWidth = Math.max(1, q[2] / 900);
  c.strokeRect(...v);
}

// ——— fotorežim ———
/** Jak se fotilo naposled: příště se začne stejně. */
const MINULE = { film: 'jak', ram: 'nic' };
let bezi: { konec(): void; tik(dt: number): void } | null = null;
/** Svět stojí a fotí se. */
export const fotiSe = () => !!bezi;
export const zavriFoto = () => bezi?.konec();
export function smiFotit(ui: Ui): boolean {
  const G = ui.G as unknown as Game;
  return (
    !bezi &&
    !!G.me &&
    !G.lock &&
    !G.scena &&
    !G.e.film &&
    !G.e.reziser &&
    (!G.e.oko || G.e.zOci) &&
    !ui.st.on &&
    !ui.zar.on &&
    (G.mode === 'volno' || G.mode === 'okno') &&
    !G.me.path.length
  );
}
type Zal = 'film' | 'ram' | 'svetlo' | 'poza' | 'sklo';
export function fotorezim(ui: Ui) {
  const G = ui.G as unknown as Game;
  if (ui.cur) ui.close();
  if (!smiFotit(ui)) return;
  // fotka má kameru vlastní a hráč na ní smí být
  if (G.e.zOci) {
    zavriOci(G);
    G.me.a.root.visible = true;
    // hra při focení stojí, tak se zdi a měřítko srovnají rovnou: jinak by fotka prozradila pokoje, kam hráč ještě nenahlédl
    G.floor?.view(G.visRooms, G.curRoom, 9);
    G.e.ppm = G.e.ppmGoal = G.basePpm() * G.zoom;
  }
  const e = G.e,
    F = G.floor,
    cv = e.r.domElement,
    nalada0 = e.mood,
    puv = {
      goal: e.goal.clone(),
      ppm: e.ppm,
      ppmGoal: e.ppmGoal,
      lampK: e.lampK,
      wind: e.wind,
      zare: e.zare,
      off: e.offset.clone(),
      cut: WU.uCutR.value,
      rez: WU.uRez.value.clone(),
      up: WU.uP.value.clone()
    },
    // venku se svět odkryje a hra se drží zpátky stejně jako při jiných pohledech z očí
    J = F ? null : jeviste(G, { s: [0, 0], nalada: nalada0, tik: () => oko(), dolu: 0 }),
    me = G.me,
    kde = CITIES.find(c => c.id === S.city)?.cs || misto(S.city)?.cs || S.city,
    den = `${dayN()}. den`,
    yaw0 = Math.PI / 4,
    pit0 = Math.asin(0.92 / Math.hypot(1, 0.92, 1)),
    K = { x: me.px, y: me.y + 0.95, z: me.pz, yaw: yaw0, pit: pit0, d: 20, f: 30, roll: 0 },
    /** ohnisko v milimetrech: kolik toho sklo vezme */ mm = () => Math.round(12 / Math.tan((K.f * Math.PI) / 360)),
    lidi = G.units.filter(u => u.side === 'druh' && u.vis && u.st !== 'mrtvy' && u.y === me.y);
  // uvnitř stojí stěny jen vzadu: zepředu se dá chodit s kamerou, ale ne kolem dokola
  const meze = F ? { yaw: 0.72, p0: 0.26, p1: 1.36, d0: 2.2, d1: 34, dal: 6 } : { yaw: 99, p0: -0.06, p1: 1.5, d0: 2, d1: 70, dal: 16 };
  K.d = clamp(e.h / e.ppm / 2 / Math.tan((K.f * Math.PI) / 360), meze.d0, meze.d1);
  let zal: Zal = 'film',
    film = FILMY.find(f => f.id === MINULE.film) || FILMY[0],
    ram = MINULE.ram,
    svetlo = 'ted',
    poza = 'jak',
    celem = false,
    spolu = false,
    blesk = false,
    hotovo = false,
    /** jakou část obrazu dole zabírá ovládání */ dole = 0,
    nahled = '',
    pryc = false;
  const oko = (): Oko => {
    const cp = Math.cos(K.pit),
      L = SVETLA.find(x => x.id === svetlo)!,
      N = nebe();
    let y = K.y + K.d * Math.sin(K.pit);
    if (!F) y = Math.max(y, 0.35);
    return {
      p: [K.x + K.d * cp * Math.sin(K.yaw), y, K.z + K.d * cp * Math.cos(K.yaw)],
      l: [K.x, K.y, K.z],
      f: K.f,
      roll: K.roll,
      niz: ram === 'nic' ? 0 : -dole / 2,
      near: F ? 0.3 : 0.25,
      far: 620,
      opar: F ? 400 : 34 + K.d,
      dal: F ? 500 : 230,
      vlocky: 1.3,
      box: 40,
      hvezdy: L.h ?? N.hvezdy,
      den: L.d ?? N.den,
      mraky: L.n ? (L.snih ? 0.9 : 0.25) : N.mraky
    };
  };
  const nasvit = () => {
    const L = SVETLA.find(x => x.id === svetlo)!,
      m: Mood = L.n ? { ...(MOODS as Record<string, Mood>)[L.n], ...(L.snih !== undefined ? { snow: L.snih } : {}) } : nalada0;
    e.nalada(m);
    e.wind = L.vitr ?? puv.wind;
    e.zare = L.zare ?? puv.zare;
    e.lampK = L.l ?? puv.lampK;
  };

  // ——— obrazovka ———
  const vr: HTMLCanvasElement[] = [],
    rk = el('<canvas class="ftv"></canvas>') as unknown as HTMLCanvasElement,
    W =
      el(`<div class="ftr"><div class="ftn">${matchMedia('(pointer:coarse)').matches ? 'Prst otáčí · dva prsty posouvají a přibližují' : 'Myš otáčí · pravé tlačítko posouvá · kolečko přibližuje'}</div>
    <div class="ftz"><button class="ib" data-alb ${T('Moje fotky', '')}>${ic('obraz')}</button><button class="ib" data-kon ${T('Zpátky do hry', '')}>${ic('x')}</button></div>
    <div class="ftp"><div class="fch"></div><div class="fza"></div></div></div>`),
    fch = W.querySelector('.fch') as HTMLElement,
    fza = W.querySelector('.fza') as HTMLElement;
  rk.style.zIndex = '4';
  const platno = () => {
    dole = clamp((W.querySelector('.ftp') as HTMLElement).getBoundingClientRect().height / innerHeight - 0.03, 0, 0.4);
    const d = Math.min(2, devicePixelRatio || 1),
      w = Math.round(innerWidth * d),
      h = Math.round(innerHeight * d),
      R = ramecek(ram, w, h, kde, den, dole);
    while (vr.length) vr.pop()!.remove();
    cv.style.filter = film.f;
    film.v.forEach(q => {
      const k = document.createElement('canvas');
      k.className = 'ftv';
      k.width = w;
      k.height = h;
      k.style.mixBlendMode = q[0];
      vrstva(k.getContext('2d')!, q, R.vnitr);
      cv.parentElement!.append(k);
      vr.push(k);
    });
    rk.width = w;
    rk.height = h;
    const c = rk.getContext('2d')!;
    R.kresli(c);
    // co se nevejde do rámečku, ztmavne, ale je vidět, co je kolem
    c.globalCompositeOperation = 'destination-over';
    c.shadowBlur = 0;
    c.fillStyle = '#060504e0';
    c.beginPath();
    c.rect(0, 0, w, h);
    c.rect(R.cely[0], R.cely[1] + R.cely[3], R.cely[2], -R.cely[3]);
    c.fill('evenodd');
    cv.parentElement!.append(rk);
  };
  const kresli = () => {
    const on = (x: boolean) => (x ? 'on' : '');
    fch.innerHTML =
      zal === 'film'
        ? FILMY.map(
            f =>
              `<button class="fil ${on(f === film)}" data-film="${f.id}"><i style="${nahled ? `background-image:url(${nahled});` : ''}filter:${f.f || 'none'}"></i><span>${f.cs}</span></button>`
          ).join('')
        : zal === 'ram'
          ? RAMY.map(([k, cs]) => `<button class="${on(k === ram)}" data-ram="${k}">${cs}</button>`).join('')
          : zal === 'svetlo'
            ? `<button class="${on(blesk)}" data-bl ${T('Blesk', 'Posvítí na toho, koho fotíš.')}>${ic('flare')}Blesk</button><i class="fdl"></i>` +
              (F ? [] : SVETLA).map(q => `<button class="${on(q.id === svetlo)}" data-sv="${q.id}">${q.cs}</button>`).join('')
            : zal === 'poza'
              ? (lidi.length
                  ? `<button class="${on(spolu)}" data-sp ${T('Společná fotka', 'Parta si stoupne vedle tebe.')}>${ic('koop')}Společná</button>`
                  : '') +
                `<button class="${on(celem)}" data-ce ${T('Dívat se do foťáku', '')}>${ic('eye')}Do foťáku</button><i class="fdl"></i>` +
                POZY.map(q => `<button class="${on(q.id === poza)}" data-po="${q.id}">${ic(q.ic)}${q.cs}</button>`).join('')
              : `<label>${ic('lupa')}Objektiv<input type="range" min="0" max="100" value="${Math.round(((Math.log(mm()) - Math.log(14)) / (Math.log(110) - Math.log(14))) * 100)}" data-mm><b>${mm()} mm</b></label><label>${ic('otoc')}Náklon<input type="range" min="-30" max="30" value="${Math.round((K.roll * 180) / Math.PI)}" data-na><b>${Math.round((K.roll * 180) / Math.PI)}°</b></label>`;
    const Z: [Zal, string, string][] = [['film', 'fotak', 'Film'], ['ram', 'obraz', 'Rámeček'], ['svetlo', 'sun', 'Světlo'], ['poza', 'person', 'Postava'], ['sklo', 'lupa', 'Objektiv']]; // prettier-ignore
    const L = Z,
      t = ([k, i, cs]: (typeof Z)[0]) => `<button class="fzt ${on(k === zal)}" data-z="${k}">${ic(i)}${cs}</button>`,
      p = 3;
    fza.innerHTML =
      L.slice(0, p).map(t).join('') +
      `<button class="spo" data-cvak aria-label="Vyfotit" ${T('Vyfotit', '', [], 'mezerník')}></button>` +
      L.slice(p).map(t).join('');
    fch.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  // ——— postavy ———
  /** Kam si kdo stoupne: vedle, za rameno, nebo dál do strany; v pokoji jen tam, kde není zeď. */
  const MISTA_S: [number, number][] = [[0.86, 0.12], [-0.86, 0.12], [0.45, 0.8], [-0.45, 0.8], [1.7, 0.3], [-1.7, 0.3], [1.3, 1], [-1.3, 1], [0, 1.5], [2.5, 0.5], [-2.5, 0.5]], // prettier-ignore
    vejdeSe = (x: number, z: number) => {
      const X = Math.floor(x),
        Z = Math.floor(z);
      return (X === me.x && Z === me.z) || (G.lvl.free(X, Z) && (!F || F.room(X, Z)?.id === F.room(me.x, me.z)?.id));
    };
  const byly = new Map<Unit, { p: [number, number, number]; ry: number; a: string; vis: boolean }>(),
    stoj = (u: Unit) => {
      if (!byly.has(u))
        byly.set(u, { p: u.a.root.position.toArray() as [number, number, number], ry: u.a.root.rotation.y, a: '', vis: u.a.root.visible });
      return byly.get(u)!;
    },
    vzhled0 = { pod: me.a.look.pod, hudba: me.a.look.hudba },
    postav = () => {
      const p = POZY.find(q => q.id === poza)!,
        M = stoj(me);
      me.a.root.visible = poza !== 'pryc';
      const a = p.a || (spolu ? 'idle' : '');
      if (M.a !== a + (p.pod || '')) {
        me.a.setLook({ pod: p.pod ?? vzhled0.pod, hudba: p.hudba ?? vzhled0.hudba });
        if (a) me.a.play(a as any);
        else me.klidne();
        M.a = a + (p.pod || '');
      }
      // vedle sebe, napříč k pohledu, kam se kdo vejde
      const L = spolu ? lidi : [],
        bere = [] as [number, number][];
      L.forEach(u => {
        const s = stoj(u),
          m = MISTA_S.filter(q => !bere.includes(q)).map(q => ({
            q,
            x: M.p[0] + Math.cos(K.yaw) * q[0] - Math.sin(K.yaw) * q[1],
            z: M.p[2] - Math.sin(K.yaw) * q[0] - Math.cos(K.yaw) * q[1]
          })),
          { q, x, z } = m.find(w => vejdeSe(w.x, w.z)) || m[0],
          st = Math.sign(q[0]);
        bere.push(q);
        if (s.a !== 'spolu') (u.a.play('idle'), (s.a = 'spolu'));
        u.a.root.position.set(x, M.p[1], z);
        u.a.root.rotation.y = K.yaw - st * 0.16;
        u.a.root.visible = true;
      });
      if (!spolu)
        for (const u of lidi) {
          const s = byly.get(u);
          if (!s || !s.a) continue;
          u.a.root.position.set(...s.p);
          u.a.root.rotation.y = s.ry;
          u.klidne();
          s.a = '';
        }
      me.a.root.rotation.y = celem || spolu ? K.yaw : M.ry;
    };

  // ——— smyčka ———
  const tik = (dt: number) => {
    // rozhlížení klávesami
    const q = (a: string, b: string) => (kl.has(a) || kl.has(b) ? 1 : 0),
      r = q('d', 'arrowright') - q('a', 'arrowleft'),
      f = q('w', 'arrowup') - q('s', 'arrowdown'),
      n = q('e', 'pageup') - q('q', 'pagedown');
    if (r || f || n) posun(r * dt * K.d * 0.5, n * dt * K.d * 0.4, f * dt * K.d * 0.5);
    J?.drz();
    if (F) {
      WU.uCutR.value = 0;
      e.offset.set(0, 0);
    }
    if (poza !== 'pryc') me.a.root.visible = true;
    postav();
    me.a.update(dt);
    for (const u of G.units) if (u.a.root.visible && u.st !== 'mrtvy') u.a.update(dt);
    const o = oko();
    // blesk svítí kousek nad objektivem a nese jen k tomu, na co se míří
    const dx = o.l[0] - o.p[0],
      dz = o.l[2] - o.p[2];
    e.kuzely = blesk
      ? [
          {
            p: [o.p[0] - dz * 0.02, o.p[1] + 0.35, o.p[2] + dx * 0.02],
            l: o.l,
            barva: 0xfff1dc,
            int: 4.5 + K.d * 1.15,
            uhel: clamp((K.f * Math.PI) / 260, 0.2, 0.9),
            dal: K.d * 1.7 + 4,
            mlha: 0
          }
        ]
      : [];
    if (J) {
      const L = SVETLA.find(x => x.id === svetlo)!;
      if (L.l !== undefined) e.lampK = L.l;
      J.divej(o, e.h / Math.max(40, Math.min(90, K.d * 2.4)), Math.min(22, K.d));
    } else {
      e.oko = o;
      e.goal.set(K.x, me.y, K.z);
      e.target.copy(e.goal);
    }
  };
  const posun = (prava: number, nahoru: number, vpred: number) => {
      const s = Math.sin(K.yaw),
        c = Math.cos(K.yaw);
      K.x += prava * c - vpred * s;
      K.z += -prava * s - vpred * c;
      K.y = clamp(K.y + nahoru, me.y + 0.1, me.y + (F ? 2.4 : 26));
      const dx = K.x - me.px,
        dz = K.z - me.pz,
        d = Math.hypot(dx, dz);
      if (d > meze.dal) ((K.x = me.px + (dx / d) * meze.dal), (K.z = me.pz + (dz / d) * meze.dal));
    },
    otoc = (dx: number, dy: number) => {
      K.yaw = yaw0 + clamp(K.yaw - yaw0 - dx * 0.0052, -meze.yaw, meze.yaw);
      K.pit = clamp(K.pit + dy * 0.0046, meze.p0, meze.p1);
    },
    bliz = (k: number) => (K.d = clamp(K.d * k, meze.d0, meze.d1));

  // ——— ovládání ———
  const pr = new Map<number, [number, number, number]>(),
    kl = new Set<string>();
  let rozpeti = 0;
  W.addEventListener('contextmenu', ev => ev.preventDefault());
  W.addEventListener('pointerdown', ev => {
    if ((ev.target as HTMLElement).closest('.ftp>*,.ftz')) return;
    W.setPointerCapture?.(ev.pointerId);
    pr.set(ev.pointerId, [ev.clientX, ev.clientY, ev.button]);
    W.classList.add('tahne');
    (W.querySelector('.ftn') as HTMLElement).style.opacity = '0';
    rozpeti = 0;
  });
  W.addEventListener('pointermove', ev => {
    const p = pr.get(ev.pointerId);
    if (!p) return;
    const dx = ev.clientX - p[0],
      dy = ev.clientY - p[1],
      m = (2 * K.d * Math.tan((K.f * Math.PI) / 360)) / innerHeight;
    p[0] = ev.clientX;
    p[1] = ev.clientY;
    if (pr.size === 2) {
      const [a, b] = [...pr.values()],
        r = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (rozpeti) bliz(rozpeti / Math.max(20, r));
      rozpeti = r;
      posun((-dx * m) / 2, (dy * m) / 2, 0);
    } else if (p[2] === 2 || p[2] === 1 || ev.shiftKey) posun(-dx * m, dy * m, 0);
    else otoc(dx, dy);
  });
  const pust = (ev: PointerEvent) => {
    pr.delete(ev.pointerId);
    rozpeti = 0;
    if (!pr.size) W.classList.remove('tahne');
  };
  W.addEventListener('pointerup', pust);
  W.addEventListener('pointercancel', pust);
  W.addEventListener('wheel', ev => (ev.preventDefault(), bliz(Math.exp(clamp(ev.deltaY, -120, 120) * 0.0016))), { passive: false });
  W.addEventListener('input', ev => {
    const i = ev.target as HTMLInputElement;
    if (i.dataset.mm !== undefined) {
      // delší sklo ustoupí dozadu: to, na co se míří, zůstane stejně velké a mění se jen pozadí
      const f0 = Math.tan((K.f * Math.PI) / 360),
        v = Math.exp(Math.log(14) + (+i.value / 100) * (Math.log(110) - Math.log(14)));
      K.f = (Math.atan(12 / v) * 360) / Math.PI;
      K.d = clamp((K.d * f0) / Math.tan((K.f * Math.PI) / 360), meze.d0, meze.d1);
      i.parentElement!.querySelector('b')!.textContent = Math.round(v) + ' mm';
    } else {
      K.roll = (+i.value * Math.PI) / 180;
      i.parentElement!.querySelector('b')!.textContent = i.value + '°';
    }
  });
  W.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b) return;
    const q = b.dataset;
    if (q.kon !== undefined) return konec();
    if (q.alb !== undefined) return (konec(), void fotky(ui));
    if (q.cvak !== undefined) return void cvak();
    audio.sfx('click', { vol: 0.4 });
    if (q.z) zal = q.z as Zal;
    else if (q.film) ((film = FILMY.find(f => f.id === q.film)!), (MINULE.film = film.id), platno());
    else if (q.ram) ((ram = MINULE.ram = q.ram), platno());
    else if (q.sv) ((svetlo = q.sv), nasvit());
    else if (q.bl !== undefined) blesk = !blesk;
    else if (q.po) poza = q.po;
    else if (q.ce !== undefined) celem = !celem;
    else if (q.sp !== undefined) spolu = !spolu;
    kresli();
  });
  const dolu = (ev: KeyboardEvent) => {
      if ((ev.target as HTMLElement)?.tagName === 'INPUT' && ev.key.startsWith('Arrow')) return;
      ev.stopPropagation();
      const k = ev.key.toLowerCase(),
        nad = document.querySelector('.ftk1') as HTMLElement | null;
      if (k === 'escape') return void (nad ? nad.remove() : konec());
      if (nad) return;
      if (k === ' ' || k === 'enter') return (ev.preventDefault(), ev.repeat ? undefined : void cvak());
      if (k.startsWith('arrow')) ev.preventDefault();
      kl.add(k);
    },
    nahoru = (ev: KeyboardEvent) => void kl.delete(ev.key.toLowerCase());

  /** Snímek z plátna: kreslí se hned po vykreslení, jinak by v plátně nic nezůstalo. */
  const snimek = (sir: number): HTMLCanvasElement => {
    e.frame(0, true);
    const w = cv.width,
      h = cv.height,
      R = ramecek(ram, w, h, kde, den, dole),
      [x, y, q, r] = R.cely,
      k = Math.min(1, sir / q),
      o = document.createElement('canvas'),
      c = o.getContext('2d')!;
    o.width = Math.round(q * k);
    o.height = Math.round(r * k);
    c.scale(k, k);
    c.translate(-x, -y);
    c.save();
    c.beginPath();
    c.rect(...R.vnitr);
    c.clip();
    if (film.f) c.filter = film.f;
    c.drawImage(cv, 0, 0);
    c.filter = 'none';
    c.restore();
    for (const v of film.v) {
      const p = document.createElement('canvas');
      p.width = w;
      p.height = h;
      vrstva(p.getContext('2d')!, v, R.vnitr);
      c.globalCompositeOperation = v[0];
      c.drawImage(p, 0, 0);
    }
    c.globalCompositeOperation = 'source-over';
    if (ram !== 'nic') {
      const p = document.createElement('canvas');
      p.width = w;
      p.height = h;
      R.kresli(p.getContext('2d')!);
      c.drawImage(p, 0, 0);
    }
    return o;
  };
  async function cvak() {
    if (pryc || document.querySelector('.ftk1')) return;
    pryc = true;
    audio.sfx('foto');
    await new Promise(r => setTimeout(r, 60));
    // mezitím odešel: nic se nevyfotilo
    if (hotovo) return;
    const k = snimek(2560),
      bl = el('<div class="ftb"></div>');
    document.body.append(bl);
    setTimeout(() => bl.remove(), 520);
    const png = ram === 'album',
      velky = await new Promise<Blob | null>(r => k.toBlob(r, png ? 'image/png' : 'image/jpeg', 0.93));
    // do alba jde menší, ať album nezabere celé úložiště
    const m = document.createElement('canvas'),
      z = Math.min(1, 1280 / k.width);
    m.width = Math.round(k.width * z);
    m.height = Math.round(k.height * z);
    const mc = m.getContext('2d')!;
    mc.imageSmoothingQuality = 'high';
    mc.drawImage(k, 0, 0, m.width, m.height);
    const id = 'foto/' + String(Date.now()),
      maly = m.toDataURL(png ? 'image/webp' : 'image/jpeg', 0.86);
    // do plného alba se nová fotka vejde, až když se hráč sám vzdá té nejstarší
    const L = await snimky('foto/'),
      stara = L.length >= NEJVIC ? L[0] : undefined,
      misto = stara && !hotovo ? { k: stara, u: await obrazek(stara), uloz: () => smazObrazek(stara).then(() => ulozObrazek(id, maly)) } : undefined;
    if (!misto) void ulozObrazek(id, maly);
    pryc = false;
    // kdo foťák mezitím schoval, tomu se už nic přes obrazovku neotevře
    if (hotovo) return ui.toast(misto ? 'Album je plné, fotka v něm není' : 'Fotka je v albu', 'obraz', misto ? -1 : 1);
    if (velky) ukaz(ui, velky, `${kde}-${dayN()}`, () => {}, id, false, misto);
  }
  function konec() {
    if (hotovo) return;
    hotovo = true;
    bezi = null;
    removeEventListener('keydown', dolu, true);
    removeEventListener('keyup', nahoru, true);
    removeEventListener('resize', platno);
    document.querySelector('.ftk1')?.remove();
    W.remove();
    rk.remove();
    vr.forEach(k => k.remove());
    cv.style.filter = '';
    document.body.classList.remove('foti');
    // každý zpátky na svoje místo
    spolu = celem = false;
    poza = 'jak';
    postav();
    for (const [u, s] of byly) {
      u.a.root.visible = s.vis;
      u.place();
    }
    me.a.setLook({ pod: vzhled0.pod, hudba: vzhled0.hudba });
    me.klidne();
    G.ring.visible = kruh;
    for (const u of G.units) u.a.setRim(0);
    e.reziser = null;
    if (J) J.vrat();
    else {
      e.oko = null;
      e.kuzely = [];
      WU.uCutR.value = puv.cut;
      e.goal.copy(puv.goal);
      e.target.copy(puv.goal);
      e.ppm = puv.ppm;
      e.ppmGoal = puv.ppmGoal;
    }
    e.offset.copy(puv.off);
    e.wind = puv.wind;
    e.zare = puv.zare;
    e.lampK = puv.lampK;
    G.moodNow(0.01);
    G.look2();
    audio.sfx('close', { vol: 0.5 });
  }

  // ——— začátek ———
  if (J) {
    J.prehod();
    // focený člověk na rozdíl od jiných pohledů nemizí
    J.ukaz(me.a.root);
  }
  bezi = { konec, tik };
  e.reziser = tik;
  document.body.classList.add('foti');
  document.body.append(W);
  addEventListener('keydown', dolu, true);
  addEventListener('keyup', nahoru, true);
  addEventListener('resize', platno);
  kresli();
  platno();
  // azbuka na pohlednici a na okraji filmu se dotahuje, až když ji někdo chce
  void document.fonts.load("20px 'Russo One'", azbuka(kde) + 'ФОТО').then(() => !hotovo && platno());
  const kruh = G.ring.visible;
  G.ring.visible = false;
  // zblízka by linky a prosvítání kolem postav rušily
  for (const u of [me, ...G.units]) (u.a.setLinka(0), u.a.setObrys(null), u.a.setRim(0.35));
  audio.sfx('open', { vol: 0.5 });
  // náhled pro tlačítka s filmy: co je před objektivem hned na začátku
  setTimeout(() => {
    if (hotovo) return;
    e.frame(0, true);
    const k = document.createElement('canvas');
    k.width = 184;
    k.height = 124;
    const p = Math.max(184 / cv.width, 124 / cv.height) * 1.9;
    k.getContext('2d')!.drawImage(cv, 92 - (cv.width * p) / 2, 62 - (cv.height * p) / 2, cv.width * p, cv.height * p);
    nahled = k.toDataURL('image/jpeg', 0.8);
    kresli();
  }, 120);
  setTimeout(() => ((W.querySelector('.ftn') as HTMLElement).style.opacity = '0'), 6500);
}

// ——— hotová fotka ———
/** Kolik fotek se vejde do alba. Samo se z něj nic neztratí. */
const NEJVIC = 60;
/** Plné album: která fotka by musela ven a jak ji vyměnit. */
type Vymena = { k: string; u?: string | null; uloz: () => Promise<unknown> };
function stahni(b: Blob, jm: string) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(b);
  a.download = jm;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 20000);
}
/** Vyvolaná fotka přes celou obrazovku: uložit, poslat, nebo zpátky. */
function ukaz(ui: Ui, b: Blob, jm: string, zpet: () => void, id: string, hned = false, plno?: Vymena) {
  const url = URL.createObjectURL(b),
    soub = `SovietExperience-${jm.normalize('NFD').replace(/[^\w-]+/g, '')}.${b.type === 'image/png' ? 'png' : b.type === 'image/webp' ? 'webp' : 'jpg'}`,
    f = new File([b], soub, { type: b.type }),
    jde = matchMedia('(pointer:coarse)').matches && !!navigator.canShare?.({ files: [f] }),
    o = el(
      `<div class="ftk1 ${hned ? 'hned' : ''}"><img src="${url}" alt="Fotka: ${jm}">${
        plno
          ? `<div class="ftpl">${plno.u ? `<img src="${plno.u}" alt="Nejstarší fotka">` : ''}<span>Album je plné. Aby se do něj tahle vešla, musí ven tvoje nejstarší.</span><button class="bt" data-vy>${ic('obraz')}Vyměnit</button></div>`
          : ''
      }<div class="rd"><button class="bt g" data-ul>${ic('disketa')}Uložit obrázek</button>${jde ? `<button class="bt" data-po>${ic('mobil')}Poslat</button>` : ''}${plno ? '' : `<button class="bt" data-sm>${ic('x')}Zahodit</button>`}<button class="bt" data-zp>${ic('fotak')}${hned ? 'Zpátky do alba' : plno ? 'Nechat album, jak je' : 'Fotit dál'}</button></div></div>`
    ),
    pryc = () => {
      removeEventListener('keydown', klav, true);
      o.remove();
      URL.revokeObjectURL(url);
      zpet();
    },
    /** Dokud je fotka přes obrazovku, klávesy patří jí: Escape zavře ji, ne album pod ní. */
    klav = (ev: KeyboardEvent) => {
      if (!o.isConnected) return (removeEventListener('keydown', klav, true), URL.revokeObjectURL(url));
      ev.stopImmediatePropagation();
      if (ev.key === 'Escape' && !ev.repeat) pryc();
    };
  o.addEventListener('click', ev => {
    ev.stopPropagation();
    const t = (ev.target as HTMLElement).closest('button');
    if (!t) return void (ev.target === o && pryc());
    audio.sfx('click', { vol: 0.5 });
    if (t.dataset.ul !== undefined) {
      stahni(b, soub);
      t.innerHTML = ic('check') + 'Uloženo';
    } else if (t.dataset.vy !== undefined && plno) {
      t.setAttribute('disabled', '');
      void plno.uloz().then(() => {
        o.querySelector('.ftpl')!.innerHTML = `<span>${ic('check')} Je v albu</span>`;
        o.querySelector('[data-zp]')!.innerHTML = ic('fotak') + 'Fotit dál';
      });
    } else if (t.dataset.po !== undefined) void navigator.share({ files: [f] }).catch(() => {});
    else if (t.dataset.sm !== undefined) {
      if (t.dataset.jis === undefined) return void ((t.dataset.jis = '1'), (t.innerHTML = ic('x') + 'Opravdu zahodit?'));
      void smazObrazek(id).then(pryc);
    } else pryc();
  });
  document.body.append(o);
  addEventListener('keydown', klav, true);
}
/** Album vlastních fotek. */
export async function fotky(ui: Ui) {
  const L = (await snimky('foto/')).reverse(),
    O = await Promise.all(L.map(k => obrazek(k))),
    ho = ui.win(
      'fotky',
      `<div class="fta"><div class="hl"><h2>${ic('obraz')} MOJE FOTKY</h2><button class="tb" data-poh>${ic('pohlednice')}Pohlednice</button><button class="tb on">${ic('fotak')}Moje fotky</button></div>${
        L.length
          ? `<div class="mr">${L.map((k, i) => (O[i] ? `<button data-f="${i}"><img src="${O[i]}" alt="Fotka ${i + 1}"></button>` : '')).join('')}</div>`
          : `<p class="mu">Zatím tu nic není. Foťák vytáhneš klávesou U nebo z nastavení.</p>`
      }${smiFotit(ui) ? `<button class="bt g" data-fo>${ic('fotak')}Fotit</button>` : ''}</div>`
    );
  ho.addEventListener('click', ev => {
    const t = (ev.target as HTMLElement).closest('button');
    if (!t) return;
    if (t.dataset.poh !== undefined) return pohAlbum(ui);
    if (t.dataset.fo !== undefined) return fotorezim(ui);
    if (t.dataset.f === undefined) return;
    const i = +t.dataset.f,
      u = O[i]!;
    audio.sfx('paper', { vol: 0.5 });
    void fetch(u)
      .then(r => r.blob())
      .then(b => ukaz(ui, b, 'fotka-' + (L.length - i), () => ui.cur === 'fotky' && void fotky(ui), L[i], true));
  });
}
