// Plán města: zmenšené sídliště na starém papíře. Domy jsou špalíčky s okny; svítí ta, která svítí i ve hře.
// Táhnutím se posouvá, kolečkem nebo dvěma prsty přibližuje, klepnutí na vchod ukáže, co o něm hráč ví.
import { ohni } from '../core/rod';
import type { Hra } from '../game/base';
import { hk, fk } from '../game/game';
import { S, clamp, lasts, mod } from '../core/state';
import { RULES } from '../data/rules';
import { ic, el, small, U, vw, vh } from './kit';
import { audio } from '../audio/audio';
import type { P2 } from '../world/level';
import type { Tip } from './tip';
import { mista, dojdi, Misto } from '../game/misto';
import { IC } from './icons.gen';
import { jmenoDomu, ikonaDomu, obytny, jeDum, hloubka } from '../world/domy';
import { coDa } from '../game/vynosy';
import { casti, jmenoCasti, doCastiJak, doCasti, JakCast } from '../game/cestuj';
import { T } from './rozhovor';
import { halaJde } from '../game/tovarna';
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0'),
  hhmm = (m: number) => (m < 60 ? Math.max(1, Math.round(m)) + ' min' : (m / 60).toFixed(1).replace('.0', '').replace('.', ',') + ' h');
export function cityPlan(host: HTMLElement, G: Hra, plan: HTMLCanvasElement, tip?: Tip, naHalu?: (k: string) => void): void {
  const C = G.city,
    D = Math.min(2.5, (devicePixelRatio || 1) * U.k),
    W = vw(),
    H = vh(),
    c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    YS = 0.56,
    HS = 0.92,
    sm = small(),
    R = C.w + C.h;
  c.width = W * D;
  c.height = H * D;
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab';
  host.append(c);
  const me: P2 = G.floor ? C.entries.find(q => q.b === G.floor!.b.id && q.sec === G.floor!.sec)!.out : [G.me.px, G.me.pz],
    kFit = Math.min((W * 0.95) / R, (H * 0.86) / (R * YS)),
    kMin = kFit * 0.9,
    kMax = Math.max(9, kFit * 3);
  let k = Math.max(kFit, Math.min(4.2, (H * 0.62) / (R * YS))),
    ox = 0,
    oy = 0;
  if (k > kFit * 1.05) {
    ox = -(me[0] - C.w / 2 - (me[1] - C.h / 2)) * k;
    oy = -(me[0] - C.w / 2 + (me[1] - C.h / 2)) * k * YS;
  }
  const sx = (a: number, b: number) => W / 2 + ox + (a - C.w / 2 - (b - C.h / 2)) * k,
    sy = (a: number, b: number, h = 0) => H / 2 + 26 + oy + (a - C.w / 2 + (b - C.h / 2)) * k * YS - h * k * HS,
    M = G.view.mask,
    night = G.night();
  const known = (b: (typeof C.blds)[0]) => {
      const w = b.dir ? b.D : b.L,
        h = b.dir ? b.L : b.D;
      for (let i = -1; i <= w; i += 3)
        for (const j of [-1, h]) {
          const X = Math.floor(b.x + i),
            Z = Math.floor(b.z + j);
          if (C.lvl.in(X, Z) && M[C.lvl.i(X, Z) * 4 + 1] > 60) return true;
        }
      for (let j = -1; j <= h; j += 3)
        for (const i of [-1, w]) {
          const X = Math.floor(b.x + i),
            Z = Math.floor(b.z + j);
          if (C.lvl.in(X, Z) && M[C.lvl.i(X, Z) * 4 + 1] > 60) return true;
        }
      return b.id === G.c.base.b;
    },
    K = new Map(C.blds.map(b => [b.id, known(b)]));
  const img = new Image();
  const MI = mista(G),
    CE: Record<string, Path2D[]> = {},
    cesty = (k: string) => (CE[k] ||= [...(IC[k] || '').matchAll(/ d="([^"]+)"/g)].map(q => new Path2D(q[1]))),
    naMiste = (px: number, py: number) =>
      MI.find(m => Math.hypot(sx(m.p[0] + 0.5, m.p[1] + 0.5) - px, sy(m.p[0] + 0.5, m.p[1] + 0.5) - 26 - py) < 22);
  let hov: Misto | undefined;
  let paper: CanvasPattern | null = null,
    sel: (typeof C.entries)[0] | null = null,
    card: HTMLElement | null = null,
    req = 0;
  const poly = (p: [number, number][], f: string, s?: string, w = 1) => {
    x.beginPath();
    p.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
    x.closePath();
    x.fillStyle = f;
    x.fill();
    if (s) {
      x.strokeStyle = s;
      x.lineWidth = w;
      x.stroke();
    }
  };
  const txt = (t: string, X: number, Y: number, col: string, f: string, w = 4) => {
    x.font = f;
    x.lineWidth = w;
    x.strokeStyle = '#0b0a07';
    x.strokeText(t, X, Y);
    x.fillStyle = col;
    x.fillText(t, X, Y);
  };
  /** Obdélníky popisků nakreslených v tomhle snímku. */ let OB: [number, number, number, number][] = [];
  const volno = (r: [number, number, number, number]) => !OB.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
  /** Popisek, který si najde volné místo: pod značkou, vedle, nebo nad ní. */
  const lab = (t: string, X: number, Y: number, dol: number, bok: number, col: string, f: string) => {
    x.font = f;
    const w = x.measureText(t).width / 2 + 3,
      K: [number, number][] = [
        [X, Y + dol],
        [X + bok + w, Y + 5],
        [X - bok - w, Y + 5],
        [X, Y - dol + 8],
        [X, Y + dol + 15],
        [X, Y + dol + 30]
      ],
      p = K.find(([a, b]) => volno([a - w, b - 13, a + w, b + 4])) || K[0];
    OB.push([p[0] - w, p[1] - 13, p[0] + w, p[1] + 4]);
    txt(t, p[0], p[1], col, f);
  };
  const draw = () => {
      OB = [];
      req = 0;
      x.setTransform(D, 0, 0, D, 0, 0);
      x.globalCompositeOperation = 'source-over';
      x.fillStyle = '#0e0d0a';
      x.fillRect(0, 0, W, H);
      x.lineJoin = 'round';
      x.textAlign = 'center';
      const Q = (a: number, b: number, h = 0): [number, number] => [sx(a, b), sy(a, b, h)];
      // list mapy
      const e = 6,
        sh: [number, number][] = [Q(-e, -e), Q(C.w + e, -e), Q(C.w + e, C.h + e), Q(-e, C.h + e)];
      x.save();
      x.shadowColor = '#000';
      x.shadowBlur = 40;
      x.shadowOffsetY = 14;
      poly(sh, '#8a7a54');
      x.restore();
      x.save();
      x.beginPath();
      sh.forEach((q, i) => (i ? x.lineTo(...q) : x.moveTo(...q)));
      x.clip();
      if (paper) {
        x.fillStyle = paper;
        x.fillRect(0, 0, W, H);
      }
      x.fillStyle = `rgba(26,20,8,${0.42 + night * 0.2})`;
      x.fillRect(0, 0, W, H);
      x.save();
      x.transform(k, k * YS, -k, k * YS, sx(0, 0), sy(0, 0));
      x.strokeStyle = 'rgba(30,20,6,.32)';
      x.lineWidth = 0.16;
      for (let i = 0; i <= C.w; i += 10) {
        x.beginPath();
        x.moveTo(i, 0);
        x.lineTo(i, C.h);
        x.stroke();
      }
      for (let i = 0; i <= C.h; i += 10) {
        x.beginPath();
        x.moveTo(0, i);
        x.lineTo(C.w, i);
        x.stroke();
      }
      x.globalAlpha = 0.9;
      x.drawImage(plan, 0, 0, C.w, C.h);
      x.globalAlpha = 1;
      x.strokeStyle = 'rgba(40,26,8,.85)';
      x.lineWidth = 0.5;
      x.strokeRect(0, 0, C.w, C.h);
      x.restore();
      x.restore();
      // stromy a věci, které už hráč viděl
      for (const p of C.props) {
        const i = C.lvl.in(Math.floor(p.x), Math.floor(p.z)) ? C.lvl.i(Math.floor(p.x), Math.floor(p.z)) : -1;
        if (i < 0 || M[i * 4 + 1] < 70) continue;
        const X = sx(p.x, p.z),
          Y = sy(p.x, p.z),
          u = k / 4;
        if (p.k === 'briza' || p.k === 'topol') {
          x.strokeStyle = '#1d1810';
          x.lineWidth = Math.max(0.7, u);
          x.beginPath();
          x.moveTo(X, Y);
          x.lineTo(X, Y - 13 * u);
          x.moveTo(X, Y - 6 * u);
          x.lineTo(X - 3 * u, Y - 11 * u);
          x.moveTo(X, Y - 7 * u);
          x.lineTo(X + 3 * u, Y - 12 * u);
          x.stroke();
        } else if (p.k === 'barel' || p.k === 'ohniste') {
          x.save();
          x.shadowColor = '#ff8a36';
          x.shadowBlur = 12;
          x.fillStyle = '#ffa24a';
          x.beginPath();
          x.arc(X, Y - 2, 2.6 * Math.max(1, u), 0, 7);
          x.fill();
          x.restore();
        } else if (p.k === 'autobus' || p.k === 'vrak' || p.k === 'zigulik' || p.k === 'bmp' || p.k === 'vrtulnik') {
          x.fillStyle = '#2b2416';
          x.beginPath();
          x.ellipse(X, Y - 2 * u, 7 * u * (p.k === 'vrtulnik' || p.k === 'autobus' ? 2 : 1), 3.6 * u, 0, 0, 7);
          x.fill();
        }
      }
      // domy odzadu dopředu
      for (const b of [...C.blds].sort((a, z) => a.x + a.z - (z.x + z.z))) {
        const w = b.dir ? b.D : b.L,
          d = b.dir ? b.L : b.D,
          h = b.floors * 2.8,
          X0 = b.x,
          X1 = b.x + w,
          Z0 = b.z,
          Z1 = b.z + d,
          base = b.id === G.c.base.b;
        if (!K.get(b.id)) {
          x.save();
          x.setLineDash([5, 5]);
          poly([Q(X0, Z0), Q(X1, Z0), Q(X1, Z1), Q(X0, Z1)], 'rgba(24,18,8,.42)', 'rgba(20,14,4,.7)', 1.2);
          x.restore();
          txt('?', sx(X0 + w / 2, Z0 + d / 2), sy(X0 + w / 2, Z0 + d / 2) + 6, '#c3b184', `${sm ? 17 : 22}px 'Russo One'`);
          continue;
        }
        x.save();
        poly([Q(X1, Z0), Q(X1 + h * 0.5, Z0 + 2), Q(X1 + h * 0.5, Z1 + 2), Q(X1, Z1)], 'rgba(8,6,2,.36)');
        x.restore();
        const L1 = base ? '#8f7646' : '#6e664c',
          L2 = base ? '#6b5631' : '#4d4836',
          T = base ? '#c4a463' : '#a0977a',
          ink = '#17120a';
        poly([Q(X0, Z1), Q(X1, Z1), Q(X1, Z1, h), Q(X0, Z1, h)], L1, ink);
        poly([Q(X1, Z1), Q(X1, Z0), Q(X1, Z0, h), Q(X1, Z1, h)], L2, ink);
        poly([Q(X0, Z0, h), Q(X1, Z0, h), Q(X1, Z1, h), Q(X0, Z1, h)], T, ink, 1.1);
        const flats = obytny(b);
        let U = 0;
        b.tpl.forEach((t, s) => {
          const tw = t.rows[0].length,
            top = b.top?.[s] ?? b.floors,
            P = (u: number, y: number): [number, number] => (b.dir ? Q(X1, Z1 - u, y) : Q(X0 + u, Z1, y));
          if (s) {
            x.strokeStyle = 'rgba(16,12,6,.55)';
            x.lineWidth = 0.8;
            x.beginPath();
            x.moveTo(...P(U, 0));
            x.lineTo(...P(U, h));
            x.stroke();
          }
          if (top < b.floors) poly([P(U, top * 2.8), P(U + tw, top * 2.8), P(U + tw, h), P(U, h)], '#1a150c');
          for (let f = 0; f < top; f++)
            for (const n of [1, 2]) {
              const key = fk(b.id, s, f, n),
                l = G.view.lit.get(key),
                own = G.c.own.includes(key),
                cx = U + tw * (n === 1 ? 0.23 : 0.77),
                ww = tw * 0.13,
                y = f * 2.8 + 0.95,
                q: [number, number][] = [P(cx - ww, y), P(cx + ww, y), P(cx + ww, y + 1.25), P(cx - ww, y + 1.25)];
              if (l != null && (flats || own)) {
                x.save();
                x.shadowColor = hex(l);
                x.shadowBlur = own ? 16 : 6;
                const col = own ? '#ffcf86' : hex(l);
                poly(q, col);
                if (own) poly(q, col);
                x.restore();
              } else poly(q, 'rgba(14,12,8,.72)');
            }
          U += tw;
        });
        const mx = X0 + w / 2,
          mz = Z0 + d / 2;
        if (!flats && !jeDum(b)) lab(jmenoDomu(b), sx(mx, mz), sy(mx, mz, h) + 4, 0, 0, '#f0e2b4', `${sm ? 11 : 14}px 'Russo One'`);
        else {
          x.save();
          x.font = `${Math.max(10, k * 3.4)}px 'Russo One'`;
          x.fillStyle = base ? '#3a2606' : '#2c2718';
          x.fillText(String(b.no), sx(mx, mz), sy(mx, mz, h) + k * 1.1);
          x.restore();
        }
      }
      // jména čtvrtí, kde už hráč byl
      for (const q of C.ctvrti || []) {
        const X = Math.floor((q.x0 + q.x1) / 2),
          Z = Math.floor(q.z1 - 3);
        if (!G.c.met['ctv:' + q.x0 + ',' + q.z0]) continue;
        x.save();
        x.globalAlpha = 0.85;
        txt(q.cs.toUpperCase(), sx(X, Z), sy(X, Z) + 4, '#cdbb8a', `${sm ? 10 : Math.round(clamp(k * 2.6, 11, 18))}px 'Russo One'`, 3);
        x.restore();
      }
      // vchody
      for (const en of C.entries) {
        if (!K.get(en.b)) continue;
        const h = G.c.houses[hk(en.b, en.sec)],
          own = G.c.own.some(o => o.startsWith(en.b + '/' + en.sec + '/')),
          X = sx(en.out[0] + 0.5, en.out[1] + 0.5),
          Y = sy(en.out[0] + 0.5, en.out[1] + 0.5),
          col = h?.mine || own ? '#ffb35a' : h?.known ? (h.klid < 30 ? '#e0563a' : '#8fc7ff') : '#cfc39a',
          r = sel === en ? 7 : own || h?.mine ? 5.5 : 4;
        x.save();
        if (own || h?.mine || sel === en) {
          x.shadowColor = col;
          x.shadowBlur = 14;
        }
        x.fillStyle = col;
        x.strokeStyle = '#120e06';
        x.lineWidth = 2;
        x.beginPath();
        x.arc(X, Y, r, 0, 7);
        x.fill();
        x.stroke();
        x.restore();
      }
      for (const t of G.c.tips) {
        const [b, s, f] = t.key.split('/').map(Number),
          en = C.entries.find(q => q.b === b && q.sec === s);
        if (en) txt(`✕ ${f + 1}. patro`, sx(...en.out), sy(...en.out) + 22, '#ffb08a', `${sm ? 13 : 15}px 'PT Mono'`);
      }
      for (const m of MI) {
        const X = sx(m.p[0] + 0.5, m.p[1] + 0.5),
          Y = sy(m.p[0] + 0.5, m.p[1] + 0.5) - 26,
          r = hov === m ? 19 : 16;
        x.save();
        x.shadowColor = '#000';
        x.shadowBlur = 8;
        x.fillStyle = hov === m ? '#ffe9a8' : '#e2c26a';
        x.strokeStyle = '#1a140a';
        x.lineWidth = 2;
        x.beginPath();
        x.arc(X, Y, r, Math.PI * 0.75, Math.PI * 2.25);
        x.lineTo(X, Y + r + 9);
        x.closePath();
        x.fill();
        x.stroke();
        x.restore();
        x.save();
        x.translate(X - r * 0.62, Y - r * 0.62);
        x.scale((r * 1.24) / 512, (r * 1.24) / 512);
        x.fillStyle = '#1a140a';
        for (const p of cesty(m.ic)) x.fill(p);
        x.restore();
        OB.push([X - r, Y - r, X + r, Y + r + 8]);
      }
      for (const m of MI)
        lab(m.cs, sx(m.p[0] + 0.5, m.p[1] + 0.5), sy(m.p[0] + 0.5, m.p[1] + 0.5) - 26, 40, 20, '#ffe3a0', `${sm ? 12 : 14}px 'Russo One'`);
      const X = sx(me[0], me[1]),
        Y = sy(me[0], me[1]);
      x.save();
      x.shadowColor = '#fff0c0';
      x.shadowBlur = 12;
      x.strokeStyle = '#fff2c4';
      x.lineWidth = 2.6;
      x.beginPath();
      x.ellipse(X, Y, 13, 8, 0, 0, 7);
      x.stroke();
      x.restore();
      lab('TY', X, Y, 26, 16, '#fff2c4', "14px 'Russo One'");
      const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, 'rgba(6,5,2,0)');
      g.addColorStop(1, 'rgba(4,3,1,.86)');
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    },
    ask = () => {
      if (!req) req = requestAnimationFrame(draw);
    };
  const info = () => {
    card?.remove();
    card = null;
    if (!sel) return;
    const en = sel,
      B = C.blds[en.b],
      h = G.c.houses[hk(en.b, en.sec)],
      own = G.c.own.filter(o => o.startsWith(en.b + '/' + en.sec + '/')).length,
      p = C.lvl.path([Math.floor(me[0]), Math.floor(me[1])], en.out, { near: false }),
      t = (p?.length || 0) * 0.42 * 2,
      [m, why] = lasts(),
      fl = B.top?.[en.sec] ?? B.floors,
      title = jmenoDomu(B, en.sec);
    card = el(
      `<div class="crd pp" style="pointer-events:auto"><h3 style="font-size:20px;display:flex;gap:8px;align-items:center">${ic(ikonaDomu(B))}${title}</h3><div class="mono" style="font-size:14px;margin:8px 0;line-height:1.45">${h?.mine ? 'Vchod je tvůj.' : h?.known ? `Klid ${Math.round(h.klid)} %` : ohni('Tady jsi ještě nebyl.')}${own ? `<br>Tvoje okna: ${own}` : ''}<br>${fl} ${fl === 1 ? 'patro' : fl < 5 ? 'patra' : 'pater'}${hloubka(B) ? `, ${hloubka(B)} pod zemí` : ''}${t ? `<br>Tam a zpět ${hhmm(t)}` : ''}${coDa(B.kind) ? `<br><b>${h?.mine ? 'Dává' : 'Když ho získáš'}:</b> ${coDa(B.kind)}` : ''}</div>${h?.known && !h.mine && h.rules.length ? `<div class="sg" style="margin-bottom:8px;flex-wrap:wrap">${h.rules.map(r => `<div class="en">${ic(RULES[r].ic)}${RULES[r].cs}</div>`).join('')}</div>` : ''}<div style="font:14px 'PT Sans Narrow';color:${t > m * 0.8 ? '#a3301c' : '#4d5a20'}">Venku vydržíš ${m > 6000 ? 'dlouho' : hhmm(m)} (${why})</div>${h?.mine && naHalu && (G.c.haly?.[hk(en.b, en.sec)] || !halaJde(G as any, hk(en.b, en.sec))) ? `<button class="bt g" data-hala="1" style="margin-top:9px;width:100%">${ic('hala')}Hala</button>` : ''}</div>`
    );
    host.parentElement!.append(card);
    card.addEventListener('click', ev => {
      ev.stopPropagation();
      if ((ev.target as HTMLElement).closest('[data-hala]')) naHalu?.(hk(en.b, en.sec));
    });
  };
  /** Co je pod myší: vchod (tečka), jinak dům. */
  const najed = (px: number, py: number) => {
    const m = naMiste(px, py);
    if (m !== hov) {
      hov = m;
      ask();
    }
    if (m) {
      c.style.cursor = 'pointer';
      return tip?.say({ ic: ic(m.ic), h: m.cs, p: m.t, d: 'Klik: dojdeš tam.' }, px * U.k, py * U.k);
    }
    let b: typeof sel = null,
      bd = 16;
    for (const en of C.entries) {
      if (!K.get(en.b)) continue;
      const d = Math.hypot(sx(en.out[0] + 0.5, en.out[1] + 0.5) - px, sy(en.out[0] + 0.5, en.out[1] + 0.5) - py);
      if (d < bd) {
        bd = d;
        b = en;
      }
    }
    c.style.cursor = b ? 'pointer' : pts.size ? 'grabbing' : 'grab';
    if (b) {
      const B = C.blds[b.b],
        h = G.c.houses[hk(b.b, b.sec)],
        own = G.c.own.some(o => o.startsWith(b!.b + '/' + b!.sec + '/'));
      tip?.say(
        {
          ic: ic(ikonaDomu(B)),
          h: jmenoDomu(B, b.sec),
          p: h?.mine || own ? 'Tady svítíš ty.' : h?.known ? (h.klid < 30 ? 'Dům je vzhůru, čekají tě.' : 'Už jsi tu byl.') : 'Tady jsi ještě nebyl.',
          d: 'Klik: jak daleko to je a jaká tam platí pravidla.'
        },
        px * U.k,
        py * U.k
      );
      return;
    }
    // dům: bod pod myší převedený na zem, zkusí se i výška domu
    for (const q of C.blds) {
      const w = q.dir ? q.D : q.L,
        d = q.dir ? q.L : q.D;
      for (let h = q.floors * 2.8; h >= 0; h -= 2.8) {
        const u = (px - W / 2 - ox) / k,
          v = (py - H / 2 - 26 - oy + h * k * HS) / (k * YS),
          X = (u + v) / 2 + C.w / 2,
          Z = (v - u) / 2 + C.h / 2;
        if (X > q.x && X < q.x + w && Z > q.z && Z < q.z + d) {
          const kn = K.get(q.id);
          tip?.say(
            kn
              ? {
                  ic: ic(ikonaDomu(q)),
                  h: jmenoDomu(q),
                  s: `${q.floors} pater`,
                  p: q.id === G.c.base.b ? 'Tady bydlíš.' : 'Svítí ta okna, která vidíš i z ulice.'
                }
              : { h: 'Neznámý dům', p: 'Dojdi k němu a mapa se doplní.' },
            px * U.k,
            py * U.k
          );
          return;
        }
      }
    }
    tip?.say(null);
  };
  c.addEventListener('pointerleave', () => tip?.say(null));
  // ovládání
  const pts = new Map<number, P2>();
  let moved = 0,
    pd = 0;
  const zoom = (f: number, px: number, py: number) => {
    const n = clamp(k * f, kMin, kMax),
      q = n / k;
    ox = px - W / 2 - (px - W / 2 - ox) * q;
    oy = py - H / 2 - 26 - (py - H / 2 - 26 - oy) * q;
    k = n;
    ask();
  };
  c.addEventListener('pointerdown', e => {
    e.stopPropagation();
    tip?.say(null);
    pts.set(e.pointerId, [e.clientX / U.k, e.clientY / U.k]);
    moved = 0;
    try {
      c.setPointerCapture(e.pointerId);
    } catch {}
    if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pd = Math.hypot(a[0] - b[0], a[1] - b[1]);
    }
  });
  c.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse') najed(e.clientX / U.k, e.clientY / U.k);
      return;
    }
    const dx = e.clientX / U.k - p[0],
      dy = e.clientY / U.k - p[1];
    pts.set(e.pointerId, [e.clientX / U.k, e.clientY / U.k]);
    moved += Math.abs(dx) + Math.abs(dy);
    if (pts.size === 2) {
      const [a, b] = [...pts.values()],
        d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pd) zoom(d / pd, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      pd = d;
      return;
    }
    const lim = R * k * 0.5;
    ox = clamp(ox + dx, -lim, lim);
    oy = clamp(oy + dy, -lim * YS, lim * YS);
    ask();
  });
  const up = (e: PointerEvent) => {
    if (!pts.delete(e.pointerId)) return;
    pd = 0;
    if (moved > 9 || e.type === 'pointercancel') return;
    const m = naMiste(e.clientX / U.k, e.clientY / U.k);
    if (m) {
      audio.sfx('click');
      G.ui.close();
      return dojdi(G, m.id);
    }
    let b: typeof sel = null,
      bd = 30;
    for (const en of C.entries) {
      if (!K.get(en.b)) continue;
      const d = Math.hypot(sx(en.out[0] + 0.5, en.out[1] + 0.5) - e.clientX / U.k, sy(en.out[0] + 0.5, en.out[1] + 0.5) - e.clientY / U.k);
      if (d < bd) {
        bd = d;
        b = en;
      }
    }
    if (b) audio.sfx('click');
    sel = b;
    info();
    ask();
  };
  c.addEventListener('pointerup', up);
  c.addEventListener('pointercancel', up);
  c.addEventListener('click', e => e.stopPropagation());
  c.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      e.stopPropagation();
      zoom(Math.exp(-e.deltaY * 0.0014), e.clientX / U.k, e.clientY / U.k);
    },
    { passive: false }
  );
  img.onload = () => {
    paper = x.createPattern(img, 'repeat');
    ask();
  };
  img.src = getComputedStyle(document.documentElement)
    .getPropertyValue('--paper')
    .trim()
    .replace(/^url\(["']?/, '')
    .replace(/["']?\)$/, '');
  draw();
  // velké město má víc čtvrtí: přepnutí stojí čas, mýto nebo nervy
  const CA = casti(S.city);
  if (CA.length > 1) {
    const e = el(`<div class="cvr"></div>`),
      kresli = (kam?: string) => {
        e.innerHTML =
          `<div class="rad">${CA.map(id => `<button data-c="${id}" class="${id === S.city ? 'on' : id === kam ? 'vy' : ''}" ${T(jmenoCasti(id), id === S.city ? 'Tady jsi.' : S.cities[id] ? 'Už jsi tam byl.' : 'Tam jsi ještě nebyl.')}>${ic(id === S.city ? 'pin' : S.cities[id] ? 'home' : 'eye')}${jmenoCasti(id)}</button>`).join('')}</div>` +
          (kam
            ? `<div class="jak">${doCastiJak(G)
                .map(
                  j =>
                    `<button data-j="${j.id}" ${j.ne ? 'disabled' : ''} ${T(j.cs, j.ne ? 'Nejde to: ' + j.ne : j.t)}>${ic(j.ic)}<b>${j.cs}</b><small>${j.min} min${j.cena ? ` · ${j.cena} ₽` : ''}</small></button>`
                )
                .join('')}</div>`
            : '');
      };
    let kam = '';
    kresli();
    e.addEventListener('click', ev => {
      ev.stopPropagation();
      const t = ev.target as HTMLElement,
        c = t.closest('[data-c]') as HTMLElement,
        j = t.closest('[data-j]') as HTMLButtonElement;
      if (c && c.dataset.c !== S.city) {
        audio.sfx('click');
        kam = kam === c.dataset.c ? '' : c.dataset.c!;
        kresli(kam);
      } else if (j && !j.disabled && kam) {
        if (G.units.some(u => u.side === 'zly' && u.vis && u.st !== 'mrtvy')) return G.ui.toast('Teď ne', 'threat', -1);
        G.ui.close();
        void doCasti(G, kam, j.dataset.j as JakCast);
      }
    });
    host.parentElement!.append(e);
  }
  void S;
  void mod;
  void R;
}
