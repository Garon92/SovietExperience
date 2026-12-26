// Nástěnka „kdo s kým“: fotky lidí na korku a mezi nimi nitě. Červená láska, žlutá přátelství, rezavý drát spor.
// Kdo se má rád, visí blízko sebe; kdo se nesnese, na opačných koncích.
import type { Ui } from './ui';
import { S, clamp, dayN, type Crew } from '../core/state';
import { hash, rng } from '../core/rng';
import { mn } from '../core/rod';
import { STAV_V } from '../data/vztahy';
import { chemie, dvojice, stavV, vsichni, vztah, protejsek } from '../game/vztahy';
import { ic, por } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';

const W = 1000,
  H = 560,
  jm = (q: Crew) => q.name.split(' ')[0];
type Bod = { q: Crew; x: number; y: number; r: number };
/** Rozvěsí fotky: přátelé se přitahují, ostatní odpuzují. Stejná parta vyjde pokaždé stejně. */
export function rozves(L: Crew[]): Bod[] {
  const r = rng(hash(L.map(q => q.id).join())),
    P: Bod[] = L.map((q, i) => {
      const u = (i / L.length) * Math.PI * 2 - Math.PI / 2;
      return { q, x: W / 2 + Math.cos(u) * 320 + r.f(-20, 20), y: H / 2 + Math.sin(u) * 170 + r.f(-14, 14), r: r.f(-5, 5) };
    }),
    // vlastní fotka visí uprostřed a nehýbe se
    ja = { x: W / 2, y: H / 2 },
    min = L.length > 9 ? 128 : 158;
  for (let k = 0; k < 220; k++) {
    const s = 1 - k / 260;
    for (const [a, b] of dvojice(L)) {
      const A = P[L.indexOf(a)],
        B = P[L.indexOf(b)],
        v = vztah(a, b).v,
        dx = B.x - A.x,
        dy = (B.y - A.y) * 1.25,
        d = Math.hypot(dx, dy) || 1,
        chci = v > 40 ? min + 12 : v < -25 ? 560 : 300,
        f = d < min ? (d - min) * 0.4 : (d - chci) * (v > 40 ? 0.05 : v < -25 ? 0.02 : 0.004);
      A.x += (dx / d) * f * s;
      A.y += (dy / d) * f * s * 0.8;
      B.x -= (dx / d) * f * s;
      B.y -= (dy / d) * f * s * 0.8;
    }
    for (const p of P) {
      const dx = p.x - ja.x,
        dy = (p.y - ja.y) * 1.25,
        d = Math.hypot(dx, dy) || 1;
      if (d < min + 14) ((p.x += (dx / d) * (min + 14 - d) * 0.4), (p.y += (dy / d) * (min + 14 - d) * 0.32));
      p.x = clamp(p.x, 62, W - 62);
      p.y = clamp(p.y, 74, H - 84);
    }
  }
  // roztáhne se přes celou nástěnku, ať jsou nitě vidět
  const kx = Math.min(1.7, 415 / Math.max(120, ...P.map(p => Math.abs(p.x - W / 2)))),
    ky = Math.min(1.7, 200 / Math.max(90, ...P.map(p => Math.abs(p.y - H / 2))));
  for (const p of P) {
    p.x = clamp(W / 2 + (p.x - W / 2) * Math.max(1, kx), 62, W - 62);
    p.y = clamp(H / 2 + (p.y - H / 2) * Math.max(1, ky), 74, H - 84);
  }
  return P;
}
let KOREK = '';
/** Zrnitý korek, nakreslí se jednou. */
const korek = () => {
  if (KOREK) return KOREK;
  const c = document.createElement('canvas'),
    r = rng(11);
  c.width = c.height = 220;
  const x = c.getContext('2d')!;
  x.fillStyle = '#6b4826';
  x.fillRect(0, 0, 220, 220);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = r.pick(['#8a6136', '#4a2f16', '#a57a48', '#3a2410', '#7a5430', '#94693c']) + r.pick(['55', '88', 'cc']);
    x.beginPath();
    x.ellipse(r.f(0, 220), r.f(0, 220), r.f(0.6, 3.4), r.f(0.5, 1.9), r.f(0, 3.2), 0, 7);
    x.fill();
  }
  return (KOREK = c.toDataURL('image/jpeg', 0.85));
};
/** Prověšená nit mezi dvěma špendlíky. */
const nit = (a: { x: number; y: number }, b: { x: number; y: number }, s: number) => {
  const y1 = a.y - 52,
    y2 = b.y - 52;
  return `M${a.x.toFixed(1)} ${y1.toFixed(1)}Q${((a.x + b.x) / 2).toFixed(1)} ${((y1 + y2) / 2 + s).toFixed(1)} ${b.x.toFixed(1)} ${y2.toFixed(1)}`;
};
/** Ostnatý drát: nit s krátkými příčkami. */
const osten = (a: Bod, b: Bod, s: number) => {
  let o = '';
  for (let i = 1; i < 12; i++) {
    const t = i / 12,
      y1 = a.y - 52,
      y2 = b.y - 52,
      cx = (a.x + b.x) / 2,
      cy = (y1 + y2) / 2 + s,
      x = (1 - t) ** 2 * a.x + 2 * t * (1 - t) * cx + t * t * b.x,
      y = (1 - t) ** 2 * y1 + 2 * t * (1 - t) * cy + t * t * y2;
    o += `M${(x - 5).toFixed(1)} ${(y - 5).toFixed(1)}l10 10m0 -10l-10 10`;
  }
  return o;
};
const kdyCs = (d: number) => {
  const n = dayN() - d;
  return n <= 0 ? 'dnes' : n === 1 ? 'včera' : `před ${mn(n, 'dnem', 'dny', 'dny')}`;
};
let vybrany = '';
export function vztahyTab(ui: Ui, host: HTMLElement, zpet: (id?: string) => void) {
  const L = vsichni().slice(0, 16),
    B = rozves(L),
    ja = { x: W / 2, y: H / 2 },
    D = dvojice(L).map(([a, b]) => ({ a, b, A: B[L.indexOf(a)], B: B[L.indexOf(b)], q: vztah(a, b), st: stavV(a, b) }));
  if (!L.some(q => q.id === vybrany)) vybrany = '';
  const nite = () =>
      D.filter(d => d.st !== 'znami')
        .sort((a, b) => Math.abs(a.q.v) - Math.abs(b.q.v))
        .map(d => {
          const c = STAV_V[d.st].b,
            k = 16 + (hash(d.a.id + d.b.id) % 26),
            sil = d.st === 'manzele' ? 5 : d.st === 'par' ? 4.2 : 2 + Math.abs(d.q.v) / 40,
            on = !vybrany || d.a.id === vybrany || d.b.id === vybrany,
            zl = d.st === 'spor' || d.st === 'nepratele';
          return `<g class="vzn ${on ? '' : 'pryc'}"><path d="${nit(d.A, d.B, k + 5)}" stroke="#0007" stroke-width="${sil + 1.5}"/><path d="${nit(d.A, d.B, k)}" stroke="${c}" stroke-width="${sil}"/>${zl ? `<path d="${osten(d.A, d.B, k)}" stroke="${c}" stroke-width="2"/>` : ''}${d.st === 'manzele' ? `<path d="${nit(d.A, d.B, k - 7)}" stroke="${c}" stroke-width="2"/>` : ''}</g>`;
        })
        .join(''),
    fotka = (q: Crew, p: { x: number; y: number }, r: number, cls = '', pod = '') =>
      `<button class="vzf ${cls} ${vybrany === q.id ? 'on' : ''}" data-vz="${q.id}" style="left:${((p.x / W) * 100).toFixed(2)}%;top:${((p.y / H) * 100).toFixed(2)}%;--r:${r.toFixed(1)}deg"><i></i>${por(q.por, true)}<b>${jm(q)}</b>${pod}</button>`,
    /** Co s kým: řádek v kartě vpravo. */
    radek = (a: Crew, b: Crew) => {
      const q = vztah(a, b),
        st = stavV(a, b),
        s = STAV_V[st],
        ch = chemie(a, b);
      return `<div class="vzr" ${T(
        `${jm(a)} a ${jm(b)}: ${s.cs}`,
        s.t,
        ch.z.slice(0, 5).map(([t, v]) => [t, (v > 0 ? '+' : '−') + Math.abs(v), v > 0 ? 1 : -1] as [string, string, number])
      )}>${por(b.por, true)}<div><b>${jm(b)}<span style="color:${s.b}">${ic(s.ic)}${s.cs}</span></b><u><i style="${q.v >= 0 ? `left:50%;width:${q.v / 2}%` : `right:50%;width:${-q.v / 2}%`};background:${s.b}"></i></u>${q.h?.length ? `<small>${q.h[0][0]} · ${kdyCs(q.h[0][1])}</small>` : ''}${q.dite ? `<small>${ic('baby')}${q.dite}</small>` : ''}${q.sv ? `<small>${ic('prsten')}svatba ${q.sv <= dayN() ? 'dnes odpoledne' : `za ${mn(q.sv - dayN(), 'den', 'dny', 'dní')}`}</small>` : ''}</div></div>`;
    },
    karta = () => {
      const q = L.find(x => x.id === vybrany);
      if (!q) {
        const S0 = D.filter(d => d.st !== 'znami').sort((a, b) => Math.abs(b.q.v) - Math.abs(a.q.v));
        return `<h4>${ic('people')}Kdo s kým</h4><p>Klikni na fotku. Lidé se sbližují v boji, u společného stolu a ve chvílích, do kterých můžeš mluvit.</p>${(
          Object.keys(STAV_V) as (keyof typeof STAV_V)[]
        )
          .filter(k => k !== 'znami')
          .reverse()
          .map(
            k =>
              `<div class="vzl" ${T(STAV_V[k].cs, STAV_V[k].t)}><i style="background:${STAV_V[k].b}"></i>${ic(STAV_V[k].ic)}<b>${STAV_V[k].cs}</b><span>${S0.filter(d => d.st === k).length || ''}</span></div>`
          )
          .join('')}`;
      }
      const p = protejsek(q);
      return `<h4>${q.name}</h4>${p ? `<p>${ic(stavV(q, p) === 'manzele' ? 'prsten' : 'love')} ${stavV(q, p) === 'manzele' ? 'Svoji s:' : 'Pár s:'} ${jm(p)}</p>` : ''}${L.filter(
        x => x !== q
      )
        .sort((a, b) => Math.abs(vztah(q, b).v) + (vztah(q, b).t ? 99 : 0) - Math.abs(vztah(q, a).v) - (vztah(q, a).t ? 99 : 0))
        .map(x => radek(q, x))
        .join('')}<button class="bt sm" data-vzk="${q.id}">${ic('search')}Karta člověka</button>`;
    },
    draw = () => {
      host.innerHTML = `<div class="vzx"><div class="vzb" style="--k:url(${korek()})"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${L.map(
        (q, i) => {
          const v = q.ver ?? 50;
          return `<path class="vzn ${vybrany && vybrany !== q.id ? 'pryc' : ''}" d="${nit(B[i], ja, 12)}" stroke="#d8cba4" stroke-opacity="${(0.08 + v / 180).toFixed(2)}" stroke-width="${(0.8 + v / 45).toFixed(1)}" stroke-dasharray="${v < 25 ? '5 7' : ''}"/>`;
        }
      ).join('')}${nite()}</svg>${fotka({ id: '', por: 'ja', name: 'Ty' } as any, ja, -1.5, 'ja')}${B.map(p =>
        fotka(p.q, p, p.r, S.parta.includes(p.q) ? 'ven' : '', S.parta.includes(p.q) ? `<em>${ic('walk')}</em>` : '')
      ).join('')}</div><div class="vzk pp">${karta()}</div></div>`;
    };
  host.onclick = ev => {
    const x = (ev.target as HTMLElement).closest('[data-vz],[data-vzk]') as HTMLElement | null;
    if (!x) return;
    ev.stopPropagation();
    if (x.dataset.vzk) {
      host.onclick = null;
      return zpet(x.dataset.vzk);
    }
    vybrany = vybrany === x.dataset.vz ? '' : x.dataset.vz!;
    audio.sfx('paper', { vol: 0.4 });
    draw();
  };
  draw();
}
export const VZTCSS = `
.vzx{display:grid;grid-template-columns:1fr 296px;gap:10px;height:min(calc(var(--vh)*66),560px)}
.vzb{position:relative;border-radius:5px;overflow:hidden;background:radial-gradient(ellipse at 50% 42%,#ffcf8a14 0,#0000 38%,#000b),var(--k);box-shadow:inset 0 0 0 7px #2e2115,inset 0 0 0 8px #0008,inset 0 6px 30px #000a}
.vzb svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke-linecap:round;pointer-events:none;z-index:4;filter:drop-shadow(1px 2px 1px #0008)}.vzn{transition:opacity .2s;opacity:1}.vzn.pryc{opacity:.13}
.vzf{position:absolute;width:82px;transform:translate(-50%,-50%) rotate(var(--r));padding:6px 6px 3px;background:linear-gradient(#e9dfc4,#d2c39c);box-shadow:0 5px 12px #000a,0 0 0 1px #0003;color:#33281a;cursor:pointer;transition:transform .14s;border-radius:1px}.vzf:hover,.vzf.on{transform:translate(-50%,-50%) rotate(0deg) scale(1.09);z-index:5}.vzf.on{box-shadow:0 5px 16px #000c,0 0 0 3px var(--zar)}
.vzf .por{width:70px;height:78px;display:block;filter:sepia(.28)}.vzf b{display:block;font:400 14px/1.25 'Caveat','PT Serif',serif;font-style:italic;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vzf>i{position:absolute;left:50%;top:-6px;width:13px;height:13px;margin-left:-6px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ff9d86,#b22a1c 60%,#6a130c);box-shadow:2px 4px 4px #0009;z-index:2}
.vzf em{position:absolute;right:2px;top:2px;width:22px;height:22px;border-radius:50%;background:#1d1a12e0;color:var(--zar);display:grid;place-items:center;font-size:14px}.vzf.ja{width:92px;background:linear-gradient(#f3ead0,#dccda4)}.vzf.ja .por{width:80px;height:88px}.vzf.ja>i{background:radial-gradient(circle at 35% 30%,#fff0a8,#c9942a 60%,#6d4b10)}
.vzk{overflow:auto;padding:12px 13px;border-radius:5px}.vzk h4{margin:0 0 7px;font:400 18px 'Russo One';color:var(--t1);display:flex;gap:7px;align-items:center}.vzk p{margin:0 0 10px;color:var(--t2);font:16px/1.3 'PT Sans Narrow'}
.vzl{display:grid;grid-template-columns:26px 22px 1fr auto;gap:8px;align-items:center;padding:6px 0;color:var(--t2);cursor:help}.vzl i{height:4px;border-radius:2px}.vzl b{font:400 16px 'PT Sans Narrow'}.vzl span{font:15px 'PT Mono'}
.vzk p .i{font-size:18px;vertical-align:-3px;color:#d8556a}
.vzr{display:grid;grid-template-columns:42px 1fr;gap:9px;align-items:center;padding:6px 0;border-bottom:1px solid #7a653633;cursor:help}.vzr .por{width:42px;height:46px}.vzr b{display:flex;justify-content:space-between;gap:6px;font:400 16px 'PT Sans Narrow';color:var(--t1)}.vzr b span{display:flex;gap:4px;align-items:center;font-size:14px}.vzr u{display:block;position:relative;height:5px;margin:4px 0;border-radius:3px;background:#ffffff14;text-decoration:none}.vzr u::before{content:'';position:absolute;left:50%;top:-2px;width:1px;height:9px;background:#ffffff40}.vzr u i{position:absolute;top:0;bottom:0;border-radius:3px}.vzr small{display:flex;gap:4px;align-items:center;font:13px 'PT Mono';color:var(--t3)}.vzk .bt{margin-top:11px;width:100%}
@media(max-width:900px),(max-height:520px){.vzx{grid-template-columns:1fr 210px;height:calc(var(--vh)*58)}.vzf{width:52px;padding:4px 4px 1px}.vzf .por{width:44px;height:44px}.vzf b{font-size:11px}.vzf.ja{width:56px}.vzf.ja .por{width:48px;height:48px}}
@media(max-height:520px){.vzx{height:calc(var(--vh)*48)}.vzf{width:44px;padding:3px 3px 0}.vzf .por{width:38px;height:32px}.vzf b{font-size:10px;line-height:1.1}.vzf.ja{width:48px}.vzf.ja .por{width:42px;height:36px}.vzf>i{width:9px;height:9px;top:-4px;margin-left:-4px}.vzf em{width:15px;height:15px;font-size:10px}}
`;
