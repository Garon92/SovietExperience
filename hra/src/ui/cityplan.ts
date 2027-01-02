// Plán města: zmenšené sídliště na starém papíře. Domy jsou špalíčky s okny; svítí ta, která svítí i ve hře.
// Táhnutím se posouvá, kolečkem nebo dvěma prsty přibližuje, klepnutí na vchod ukáže, co o něm hráč ví.
import { venkuVydrzi } from '../game/pravidla';
import { ohni } from '../core/rod';
import type { Hra } from '../game/base';
import { hk, fk } from '../game/game';
import { S, clamp, it, mod } from '../core/state';
import { MYRULES, RULES } from '../data/rules';
import { ic, el, small, U, vw, vh } from './kit';
import { audio } from '../audio/audio';
import type { P2 } from '../world/level';
import type { Tip } from './tip';
import { mista, dojdi, keDverim, znamDum, Misto } from '../game/misto';
import { naUliciBy, odchod } from '../game/podzemi';
import { podlazi } from '../game/obsazeni';
import { IC } from './icons.gen';
import { hori } from '../world/hori';
import { jmenoDomu, ikonaDomu, obytny, jeDum, hloubkaV, ucelDomu } from '../world/domy';
import { bytDomovnika, kdeDomovnik } from '../game/domovnik';
import { cilePodleVchodu, kdeCil, minutChuze, napis, radkyCilu, trasa } from '../game/adresa';
import { coDa } from '../game/vynosy';
import { jmenoCasti, doCastiJak, doCasti, JakCast } from '../game/cestuj';
import { kamMestem } from '../game/moskva';
import { SLOVA, slovoM } from '../game/sila';
import { petCs } from '../game/moskva-metro';
import { maDomov } from '../game/svet';
import { cz } from '../game/obchod';
import { T } from './rozhovor';
import { hhmm, tamHtml } from './tam';
import { halaJde } from '../game/tovarna';
import { cestaK, dojdiKNalozisti, naloziste, pracuje, rypadloTx, type Naloziste } from '../game/naloziste';
import { KOPANI, LOZ_BARVA } from '../data/vyroba';
import { nejblizsi, rozloz } from './rozloz';
import { dumPodMysi, kusyD, odzadu, vyberCil, vyskaD, type Obdelnik } from './plan-cil';
import { stavStroje } from './stroj';
import type { Ui } from './ui';
import { shora, SKLON, VYSKA, type Shora } from './mesto-shora';
export interface Plan {
  /** kresba, nebo skutečné město shora */ zive(on: boolean): void;
  konec(): void;
}
const hex = (n: number) => '#' + n.toString(16).padStart(6, '0');
/** Hráč vybírá místo pro nový dům: volné pozemky na plánu a obrys domu, který by na nich stál. */
export interface Vyber {
  L: { x: number; z: number; w: number; h: number }[];
  /** kolik pater dům bude mít */ p: number;
  sel: number;
  klik: (i: number) => void;
  tip: (i: number) => Parameters<Tip['say']>[0];
  /** překreslí plán, když se výběr změní */ kresli?: () => void;
}
/** Vchod, jehož pravidla hráč ještě nečetl. U sebe doma ale přece jen bydlí. */
export const neznamy = (G: Hra, b: number, sec: number): string =>
  G.c.base.b === b && G.c.base.sec === sec && !!G.c.base.flat
    ? 'Tady bydlíš. Pravidla vchodu zatím neznáš.'
    : G.c.own.some(o => o.startsWith(b + '/' + sec + '/'))
      ? 'Máš tu byt. Pravidla vchodu zatím neznáš.'
      : ohni('Tady jsi ještě nebyl.');
export function cityPlan(host: HTMLElement, G: Hra, plan: HTMLCanvasElement, tip?: Tip, naHalu?: (k: string) => void, vyber?: Vyber): Plan {
  const C = G.city,
    D = Math.min(2.5, (devicePixelRatio || 1) * U.k),
    W = vw(),
    H = vh(),
    c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    sm = small(),
    R = C.w + C.h;
  /** kolik ze sklonu a z výšky je vidět: kresba má svoje, skutečné město podle kamery hry */
  let YS = 0.56,
    HS = 0.92,
    Z: Shora | null = null;
  c.width = W * D;
  c.height = H * D;
  c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;cursor:grab';
  host.append(c);
  const me: P2 = naUliciBy(G),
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
  // seznam domů vlevo zakrývá kus plánu: město se posune vedle něj
  if (vyber && !sm) ox += 178;
  const sx = (a: number, b: number) => W / 2 + ox + (a - C.w / 2 - (b - C.h / 2)) * k,
    sy = (a: number, b: number, h = 0) => H / 2 + 26 + oy + (a - C.w / 2 + (b - C.h / 2)) * k * YS - h * k * HS,
    M = G.view.mask,
    night = G.night();
  const K = new Map(C.blds.map(b => [b.id, znamDum(G, b)]));
  const img = new Image();
  const MI = vyber ? [] : mista(G),
    CE: Record<string, Path2D[]> = {},
    cesty = (k: string) => (CE[k] ||= [...(IC[k] || '').matchAll(/ d="([^"]+)"/g)].map(q => new Path2D(q[1]))),
    naMiste = (px: number, py: number) => MI[nejblizsi(MI.map(kde), px, py)];
  /** Kde na plánu je špendlík místa. Co by se překrývalo, rozestoupí se vedle sebe. */
  let kdeJe: { k: string; m: Map<Misto, [number, number]> } | undefined;
  const kde = (m: Misto): [number, number] => {
    const klic = [W, H, k, ox, oy, YS].join();
    if (kdeJe?.k !== klic) {
      const B = rozloz(MI.map(q => [sx(q.p[0] + 0.5, q.p[1] + 0.5), sy(q.p[0] + 0.5, q.p[1] + 0.5) - 26]));
      kdeJe = { k: klic, m: new Map(MI.map((q, i) => [q, B[i]])) };
    }
    return kdeJe.m.get(m)!;
  };
  let hov: Misto | undefined;
  /** Ložiska: co se kde těží. Značka leží přímo na haldě; co by se překrývalo, rozestoupí se. */
  const LO = vyber ? [] : naloziste(G),
    // co o rypadle říká dvůr, to říká i plán; čas při otevřené mapě stojí, tak se to zjistí jednou
    stavy = new Map(LO.flatMap(n => (n.m && G.yard.rt.get(n.m) ? [[n, stavStroje(G.ui as unknown as Ui, n.m)] as const] : []))),
    stavR = (n: Naloziste) => stavy.get(n),
    kopeL = (n: Naloziste) => pracuje(n, stavR(n));
  let loJe: { k: string; B: [number, number][] } | undefined, selL: Naloziste | undefined, hovL: Naloziste | undefined;
  /** Zdálky jsou značky menší, ať nezakryjí vchody. */
  const rL = () => clamp(k * 3.2, 6.5, 9);
  const kdeL = () => {
    const klic = [W, H, k, ox, oy, YS].join();
    if (loJe?.k !== klic)
      loJe = {
        k: klic,
        B: rozloz(
          LO.map(n => [sx(...n.p), sy(...n.p)]),
          2.3 * rL(),
          2.1 * rL()
        )
      };
    return loJe.B;
  };
  /** Ložisko pod myší. U vchodu rozhoduje, co je blíž. */
  const loPod = (px: number, py: number, prst = false): Naloziste | undefined => {
    const B = kdeL(),
      i = nejblizsi(B, px, py, prst ? 17 : 12);
    if (i < 0) return;
    const d = Math.hypot(B[i][0] - px, B[i][1] - py);
    return C.entries.some(e => K.get(e.b) && kVchodu(e, px, py) < d) ? undefined : LO[i];
  };
  /** Proč kam jít: odznaky u vchodů, a kde na obrazovce zrovna jsou. */
  const CI = vyber ? (new Map() as ReturnType<typeof cilePodleVchodu>) : cilePodleVchodu(G),
    OD = new Map<(typeof C.entries)[0], [number, number]>(),
    cileU = (en: (typeof C.entries)[0]) => CI.get(en.b + '/' + en.sec) || [];
  /** Jak daleko je myš od vchodu nebo od jeho odznaku. */
  const kVchodu = (en: (typeof C.entries)[0], px: number, py: number) => {
    const o = OD.get(en);
    return Math.min(
      Math.hypot(sx(en.out[0] + 0.5, en.out[1] + 0.5) - px, sy(en.out[0] + 0.5, en.out[1] + 0.5) - py),
      o ? Math.hypot(o[0] - px, o[1] - py) : Infinity
    );
  };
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
  /** Obdélníky popisků nakreslených v tomhle snímku. */ let OB: Obdelnik[] = [],
    /** Jména na plánu: na co ukazují. Klik na jméno je klik na to místo. */ JM: { r: Obdelnik; m?: Misto; b?: number }[] = [],
    /** Jména ložisek zvlášť: domy a místa mají přednost. */ JL: { r: Obdelnik; n: Naloziste }[] = [];
  const volno = (r: [number, number, number, number]) => !OB.some(o => r[0] < o[2] && r[2] > o[0] && r[1] < o[3] && r[3] > o[1]);
  /** Popisek, který si najde volné místo: pod značkou, vedle, nebo nad ní. */
  const lab = (t: string, X: number, Y: number, dol: number, bok: number, col: string, f: string, ceho: { m?: Misto; b?: number } = {}) => {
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
    const r: Obdelnik = [p[0] - w, p[1] - 13, p[0] + w, p[1] + 4];
    OB.push(r);
    if (ceho.m || ceho.b != null) JM.push({ r, ...ceho });
    txt(t, p[0], p[1], col, f);
  };
  /** Koleje s pražci a nástupiště: podle nich se pozná, kudy a kam jezdí vlak. */
  const koleje = () => {
    const T = C.trat;
    if (!T) return;
    const cara = (n: number, a: number, b: number) => {
        x.beginPath();
        T.svisle ? (x.moveTo(n, a), x.lineTo(n, b)) : (x.moveTo(a, n), x.lineTo(b, n));
        x.stroke();
      },
      kolej = (n: number, a: number, b: number) => {
        x.strokeStyle = 'rgba(38,25,9,.8)';
        x.lineWidth = 2.7;
        x.setLineDash([0.55, 1.25]);
        cara(n, a, b);
        x.setLineDash([]);
        x.strokeStyle = '#d9c794';
        x.lineWidth = 0.3;
        for (const o of [-0.75, 0.75]) cara(n + o, a, b);
      };
    if (!T.holo) {
      x.fillStyle = 'rgba(214,196,148,.5)';
      const [n0, n1] = T.nast,
        [a0, a1] = T.an;
      T.svisle ? x.fillRect(n0, a0, n1 - n0, a1 - a0) : x.fillRect(a0, n0, a1 - a0, n1 - n0);
      kolej(T.od, ...T.ao);
    }
    kolej(T.hl, ...T.a);
  };
  /** Volné pozemky; na vybraném stojí dům, jak bude vypadat. */
  let nadP = -1;
  const pozemky = (Q: (a: number, b: number, h?: number) => [number, number]) =>
    vyber!.L.forEach((q, i) => {
      const on = i === vyber!.sel,
        nad = i === nadP,
        [a, b, c, d] = [q.x, q.z, q.x + q.w, q.z + q.h];
      x.save();
      if (on) {
        x.shadowColor = '#ffb454';
        x.shadowBlur = 18;
      } else x.setLineDash([7, 5]);
      poly(
        [Q(a, b), Q(c, b), Q(c, d), Q(a, d)],
        on ? 'rgba(255,180,84,.30)' : nad ? 'rgba(255,236,196,.30)' : 'rgba(246,236,208,.13)',
        on ? '#ffb454' : '#f6ecd0',
        on ? 2.6 : 1.7
      );
      x.restore();
      if (!on && !nad) return;
      const h = vyber!.p * 2.8;
      x.save();
      x.globalAlpha = on ? 0.82 : 0.45;
      poly([Q(a, d), Q(c, d), Q(c, d, h), Q(a, d, h)], '#a4783a', '#ffcf86', 1);
      poly([Q(c, d), Q(c, b), Q(c, b, h), Q(c, d, h)], '#7c5a2b', '#ffcf86', 1);
      poly([Q(a, b, h), Q(c, b, h), Q(c, d, h), Q(a, d, h)], '#e0b061', '#ffcf86', 1);
      for (let f = 0; f < vyber!.p; f++)
        for (let u = 1.6; u < c - a - 1.8; u += 3.2) {
          const y = f * 2.8 + 0.95;
          poly([Q(a + u, d, y), Q(a + u + 1.5, d, y), Q(a + u + 1.5, d, y + 1.2), Q(a + u, d, y + 1.2)], '#ffe2a6');
        }
      x.restore();
    });
  /** Pozemek pod myší. */
  const pozemekPod = (px: number, py: number) => {
    const u = (px - W / 2 - ox) / k,
      v = (py - H / 2 - 26 - oy) / (k * YS),
      X = (u + v) / 2 + C.w / 2,
      Z = (v - u) / 2 + C.h / 2;
    return vyber!.L.findIndex(q => X > q.x - 1 && X < q.x + q.w + 1 && Z > q.z - 1 && Z < q.z + q.h + 1);
  };
  /** Jména domů, která se teprve napíšou, a kterého domu jsou. */ let JD: [string, number, number, number][] = [];
  const draw = () => {
      OB = [];
      JD = [];
      JM = [];
      JL = [];
      req = 0;
      x.setTransform(D, 0, 0, D, 0, 0);
      x.globalCompositeOperation = 'source-over';
      if (Z) return zivy();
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
      koleje();
      x.strokeStyle = 'rgba(40,26,8,.85)';
      x.lineWidth = 0.5;
      x.strokeRect(0, 0, C.w, C.h);
      x.restore();
      x.restore();
      // krátery: val a tma uprostřed
      for (const [a, b, d] of C.kratery || []) {
        if (!C.lvl.in(Math.floor(a), Math.floor(b)) || M[C.lvl.i(Math.floor(a), Math.floor(b)) * 4 + 1] < 70) continue;
        const X = sx(a, b),
          Y = sy(a, b);
        for (const [q, c] of [
          [1.5, 'rgba(44,33,16,.55)'],
          [1, '#1a130a']
        ] as [number, string][]) {
          x.fillStyle = c;
          x.beginPath();
          x.ellipse(X, Y, d * q * k * 1.4, d * q * k * 1.4 * YS, 0, 0, 7);
          x.fill();
        }
      }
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
        } else if (hori(p)) {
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
      for (const b of odzadu(C.blds)) {
        const w = b.dir ? b.D : b.L,
          d = b.dir ? b.L : b.D,
          h = vyskaD(b),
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
        // pobořené křídlo končí tam, kde v něm končí schody
        const kusy = kusyD(b);
        for (const q of kusy) {
          const [a, c, e, f] = [q.x, q.x + q.w, q.z, q.z + q.d];
          poly([Q(a, f), Q(c, f), Q(c, f, q.h), Q(a, f, q.h)], L1, ink);
          poly([Q(c, f), Q(c, e), Q(c, e, q.h), Q(c, f, q.h)], L2, ink);
          poly([Q(a, e, q.h), Q(c, e, q.h), Q(c, f, q.h), Q(a, f, q.h)], q.zbor ? '#3b3325' : T, ink, 1.1);
        }
        const flats = obytny(b),
          okna = G.view.okna();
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
            x.lineTo(...P(U, kusy.length > 1 ? 0 : h));
            x.stroke();
          }
          for (let f = 0; f < top; f++)
            for (const n of [1, 2]) {
              const key = fk(b.id, s, f, n),
                l = G.view.lit.get(key),
                own = G.c.own.includes(key),
                cx = U + tw * (n === 1 ? 0.23 : 0.77),
                ww = tw * 0.13,
                y = f * 2.8 + 0.95,
                q: [number, number][] = [P(cx - ww, y), P(cx + ww, y), P(cx + ww, y + 1.25), P(cx - ww, y + 1.25)];
              // svítí to, co je vidět z ulice: i škola, hotel nebo dílna, když v ní někdo je
              if (l != null && (own || okna.has(key))) {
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
          mz = Z0 + d / 2,
          // číslo leží na střeše toho křídla, které je uprostřed
          hs = kusy.find(q => mx >= q.x && mx <= q.x + q.w && mz >= q.z && mz <= q.z + q.d)?.h ?? h;
        // jména domů až po značkách, ať jim je značka nezakryje
        if (!flats && !jeDum(b)) JD.push([jmenoDomu(b), sx(mx, mz), sy(mx, mz, h) + 4, b.id]);
        else {
          x.save();
          x.font = `${Math.max(10, k * 3.4)}px 'Russo One'`;
          x.fillStyle = base ? '#3a2606' : '#2c2718';
          x.fillText(String(b.no), sx(mx, mz), sy(mx, mz, hs) + k * 1.1);
          x.restore();
        }
      }
      znacky();
    },
    /** Skutečné město je pod mapou: tady jen jména domů, čísla a co hráč ještě nezná. */
    zivy = () => {
      x.clearRect(0, 0, W, H);
      x.lineJoin = 'round';
      x.textAlign = 'center';
      const Q = (a: number, b: number, h = 0): [number, number] => [sx(a, b), sy(a, b, h)];
      for (const b of C.blds) {
        const w = b.dir ? b.D : b.L,
          d = b.dir ? b.L : b.D,
          h = vyskaD(b),
          mx = b.x + w / 2,
          mz = b.z + d / 2;
        if (!K.get(b.id)) {
          txt('?', sx(mx, mz), sy(mx, mz) + 6, '#8e866f', `${sm ? 17 : 22}px 'Russo One'`);
          continue;
        }
        if (b.id === G.c.base.b) {
          // domov má teplý obrys střechy, ať je hned vidět
          x.save();
          x.shadowColor = '#ffb454';
          x.shadowBlur = 16;
          poly(
            [Q(b.x, b.z, h), Q(b.x + w, b.z, h), Q(b.x + w, b.z + d, h), Q(b.x, b.z + d, h)],
            'rgba(255,180,84,.08)',
            'rgba(255,196,110,.85)',
            1.6
          );
          x.restore();
        }
        // pavilony výstaviště mají u sebe špendlík s jménem kraje
        if (C.vyst) continue;
        if (!obytny(b) && !jeDum(b)) JD.push([jmenoDomu(b), sx(mx, mz), sy(mx, mz, h) + 4, b.id]);
        else txt(String(b.no), sx(mx, mz), sy(mx, mz, h) + 5, '#f0e6c8', `${Math.max(11, Math.min(20, k * 3.2))}px 'Russo One'`, 3.5);
      }
      znacky();
    },
    /** Vchody, úkoly, místa a hráč: stejné na kresbě i nad skutečným městem. */
    znacky = () => {
      const Q = (a: number, b: number, h = 0): [number, number] => [sx(a, b), sy(a, b, h)];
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
      if (vyber) pozemky(Q);
      LO.forEach((n, i) => {
        const [X, Y] = kdeL()[i],
          on = n === hovL || n === selL,
          r = rL() + (on ? 2 : 0);
        x.save();
        x.shadowColor = kopeL(n) || on ? '#ffd27a' : '#000';
        x.shadowBlur = kopeL(n) || on ? 12 : 5;
        x.fillStyle = LOZ_BARVA[n.h.k as keyof typeof LOZ_BARVA] || '#5a4a30';
        x.strokeStyle = kopeL(n) ? '#ffc35c' : n.m ? '#e0603a' : on ? '#fff0c0' : '#120e06';
        x.lineWidth = n.m ? 2.4 : 1.8;
        x.beginPath();
        x.roundRect(X - r, Y - r, r * 2, r * 2, 4);
        x.fill();
        x.stroke();
        x.restore();
        x.save();
        x.translate(X - r * 0.72, Y - r * 0.72);
        x.scale((r * 1.44) / 512, (r * 1.44) / 512);
        x.fillStyle = '#f6ecd0';
        for (const p of cesty(n.ic)) x.fill(p);
        x.restore();
        OB.push([X - r, Y - r, X + r, Y + r]);
      });
      OD.clear();
      for (const en of C.entries) {
        const L = cileU(en);
        if (!L.length) continue;
        const X = sx(en.out[0] + 0.5, en.out[1] + 0.5),
          Y = sy(en.out[0] + 0.5, en.out[1] + 0.5) + 23,
          r = sel === en ? 15 : 13;
        x.save();
        x.shadowColor = '#000';
        x.shadowBlur = 8;
        x.fillStyle = '#f6ecd0';
        x.strokeStyle = '#1a140a';
        x.lineWidth = 2;
        x.beginPath();
        x.arc(X, Y, r, 0, 7);
        x.fill();
        x.stroke();
        x.restore();
        x.save();
        x.translate(X - r * 0.68, Y - r * 0.68);
        x.scale((r * 1.36) / 512, (r * 1.36) / 512);
        x.fillStyle = '#5a2a12';
        for (const p of cesty(napis(G, L).ic)) x.fill(p);
        x.restore();
        if (L.length > 1) txt(String(L.length), X + r + 5, Y + 5, '#fff0c0', "15px 'Russo One'");
        OD.set(en, [X, Y]);
        OB.push([X - r, Y - r, X + r + 12, Y + r]);
      }
      for (const m of MI) {
        const [X, Y] = kde(m),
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
      // kde stojí hráč, má přednost před jmény míst
      OB.push([X - 13, Y - 8, X + 13, Y + 8]);
      lab('TY', X, Y, 26, 16, '#fff2c4', "14px 'Russo One'");
      for (const [t, X, Y, b] of JD) lab(t, X, Y, 0, 0, '#f0e2b4', `${sm ? 11 : 14}px 'Russo One'`, { b });
      for (const m of MI) lab(m.cs, ...kde(m), 40, 20, '#ffe3a0', `${sm ? 12 : 14}px 'Russo One'`, { m });
      // jména ložisek jen tam, kde pro ně zbylo místo; značku i barvu má každé
      LO.forEach((n, i) => {
        const [X, Y] = kdeL()[i],
          r0 = rL(),
          t = n.cs + (n.q > 1 ? ` ${n.q}×` : '');
        x.font = `${sm ? 11 : 13}px 'PT Sans Narrow'`;
        const w = x.measureText(t).width / 2 + 3,
          P = [
            [X, Y + r0 + 12],
            [X + r0 + 3 + w, Y + 4],
            [X - r0 - 3 - w, Y + 4],
            [X, Y - r0 - 4]
          ].find(([a, b]) => volno([a - w, b - 11, a + w, b + 3]));
        if (!P) return;
        const r: Obdelnik = [P[0] - w, P[1] - 11, P[0] + w, P[1] + 3];
        OB.push(r);
        JL.push({ r, n });
        txt(t, P[0], P[1], kopeL(n) ? '#ffd58a' : '#e6dcc0', x.font, 3);
      });
      // jména čtvrtí, kde už hráč byl: až po ostatních popiscích, ať se s nimi nekryjí
      for (const q of C.ctvrti || []) {
        const X = Math.floor((q.x0 + q.x1) / 2),
          Z = Math.floor(q.z1 - 3);
        if (!G.c.met['ctv:' + q.x0 + ',' + q.z0]) continue;
        const t = q.cs.toUpperCase(),
          f = `${sm ? 10 : Math.round(clamp(k * 2.6, 11, 18))}px 'Russo One'`;
        x.save();
        x.font = f;
        const w = x.measureText(t).width / 2 + 3,
          a = sx(X, Z),
          c = sy(X, Z) + 4,
          M = [
            [a, c],
            [a, c + 26],
            [a, c - 26],
            [a - w - 34, c],
            [a + w + 34, c],
            [a, c + 48],
            [a, c - 48]
          ].find(([i, j]) => volno([i - w, j - 13, i + w, j + 4]));
        if (M) {
          x.globalAlpha = 0.85;
          txt(t, M[0], M[1], '#cdbb8a', f, 3);
          OB.push([M[0] - w, M[1] - 13, M[0] + w, M[1] + 4]);
        }
        x.restore();
      }
      const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.72);
      g.addColorStop(0, 'rgba(6,5,2,0)');
      g.addColorStop(1, Z ? 'rgba(4,3,1,.6)' : 'rgba(4,3,1,.86)');
      x.fillStyle = g;
      x.fillRect(0, 0, W, H);
    },
    ask = () => {
      if (!req) req = requestAnimationFrame(draw);
    };
  /** Karta ložiska: co se tu kope, jestli sem dosáhne rypadlo a cesta tam. */
  const infoL = (n: Naloziste) => {
    const od = odchod(G, [n.h.x + 1, n.h.z + 1]),
      dvoje = tamHtml(G, cestaK(G, od.p, n.h), '', od);
    card = el(
      `<div class="crd pp" style="pointer-events:auto"><h3 style="font-size:20px;display:flex;gap:8px;align-items:center">${ic(n.ic)}${n.cs}</h3><div class="mono" style="font-size:14px;margin:8px 0;line-height:1.45">Jedno kopání: ${KOPANI[
        n.h.k
      ][0]
        .map(([i, q]) => `${q}× ${it(i).cs.toLowerCase()}`)
        .join(
          ', '
        )}<br>Nikdy se nevytěží.${n.q > 1 ? `<br>Bohaté: rypadlo tu kope ${n.q}× rychleji.` : ''}<br>${rypadloTx(G, n, stavR(n))}</div>${dvoje ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px">${dvoje}</div>` : ''}</div>`
    );
    host.parentElement!.append(card);
    card.addEventListener('click', ev => {
      ev.stopPropagation();
      const q = (ev.target as HTMLElement).closest('[data-tam]') as HTMLButtonElement | null;
      if (!q || q.disabled) return;
      audio.sfx('click');
      G.ui.close();
      dojdiKNalozisti(G, n.h, q.dataset.tam === '1');
    });
  };
  const info = () => {
    card?.remove();
    card = null;
    if (selL) return infoL(selL);
    if (!sel) return;
    const en = sel,
      B = C.blds[en.b],
      h = G.c.houses[hk(en.b, en.sec)],
      own = G.c.own.filter(o => o.startsWith(en.b + '/' + en.sec + '/')).length,
      // z podzemí se počítá ten východ, kterým hráč opravdu vyleze
      od = odchod(G, en.out),
      p = trasa(G, od.p, en.out),
      t = p?.length ? minutChuze(G, p, false, od) * 2 : 0,
      [m, why] = venkuVydrzi(),
      title = jmenoDomu(B, en.sec),
      proc = cileU(en)
        .map(
          q =>
            `<div style="display:flex;gap:7px;align-items:center;font:15px 'PT Sans Narrow';margin:3px 0;color:var(--zle)">${ic(q.ic)}<span><b>${kdeCil(G, q)}</b> · ${q.cs}</span></div>`
        )
        .join(''),
      dvoje = tamHtml(G, p, '', od),
      tam = dvoje ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:9px">${dvoje}</div>` : '',
      venku = `<div style="font:14px 'PT Sans Narrow';color:${t > m * 0.8 ? 'var(--zle)' : 'var(--dobre)'}">Venku vydržíš ${m > 6000 ? 'dlouho' : hhmm(m)} (${why})</div>`;
    card = el(
      !K.get(en.b)
        ? `<div class="crd pp" style="pointer-events:auto"><h3 style="font-size:20px">Neznámý dům</h3><div class="mono" style="font-size:14px;margin:8px 0;line-height:1.45">${t ? `Tam a zpět ${hhmm(t)}` : 'Stojíš u něj.'}</div>${proc}${venku}${tam}</div>`
        : `<div class="crd pp" style="pointer-events:auto"><h3 style="font-size:20px;display:flex;gap:8px;align-items:center">${ic(ikonaDomu(B))}${title}</h3><div class="mono" style="font-size:14px;margin:8px 0;line-height:1.45">${h?.mine ? 'Vchod je tvůj.' : h?.known ? `Klid ${Math.round(h.klid)} %` + (bytDomovnika(G, en.b, en.sec) ? `<br>Domovník: ${kdeDomovnik(G, bytDomovnika(G, en.b, en.sec))}` : '') : neznamy(G, en.b, en.sec)}${own ? `<br>Tvoje okna: ${own}` : ''}${B.stanic != null ? '<br>Schody dolů do metra' : `<br>${podlazi(B, en.sec)}${hloubkaV(B, en.sec) ? `, ${hloubkaV(B, en.sec)} pod zemí` : ''}`}${t ? `<br>Tam a zpět ${hhmm(t)}` : ''}${coDa(ucelDomu(B), G.c) ? `<br><b>${h?.mine ? 'Dává' : 'Když ho získáš'}:</b> ${coDa(ucelDomu(B), G.c)}` : ''}</div>${proc}${h?.known && !h.mine && h.rules.length ? `<div class="sg" style="margin-bottom:8px;flex-wrap:wrap">${h.rules.map(r => `<div class="en">${ic(RULES[r].ic)}${RULES[r].cs}</div>`).join('')}</div>` : ''}${venku}${tam}${h?.mine && naHalu && (G.c.haly?.[hk(en.b, en.sec)] || !halaJde(G as any, hk(en.b, en.sec))) ? `<button class="bt g" data-hala="1" style="margin-top:9px;width:100%">${ic('hala')}Hala</button>` : ''}</div>`
    );
    host.parentElement!.append(card);
    card.addEventListener('click', ev => {
      ev.stopPropagation();
      const b = ev.target as HTMLElement;
      if (b.closest('[data-hala]')) naHalu?.(hk(en.b, en.sec));
      else if (b.closest('[data-tam]')) {
        const q = b.closest('[data-tam]') as HTMLButtonElement;
        if (q.disabled) return;
        audio.sfx('click');
        G.ui.close();
        keDverim(G, en, q.dataset.tam === '1');
      }
    });
  };
  const dumPod = (px: number, py: number) => dumPodMysi(C, { k, ox, oy, W, H, YS, HS }, id => !!K.get(id), px, py);
  /** Vchod domu, ke kterému je to odsud nejblíž. */
  const vchodDomu = (id: number) =>
    C.entries
      .filter(en => en.b === id)
      .sort((a, b) => Math.hypot(a.out[0] - me[0], a.out[1] - me[1]) - Math.hypot(b.out[0] - me[0], b.out[1] - me[1]))[0] || null;
  /**
   * Na co hráč ukazuje. Bublina i klik se ptají tady, ať vždycky mluví o tomtéž: nahoře leží špendlíky a jména,
   * pak tečky vchodů, pod nimi domy. Teprve na volné ploše stačí být u vchodu blízko.
   */
  const cil = (px: number, py: number, prst = false): { m?: Misto; n?: Naloziste; en?: (typeof C.entries)[0]; q?: (typeof C.blds)[0] } => {
    const n = naMiste(px, py) ? undefined : loPod(px, py, prst) || JL.findLast(({ r }) => px > r[0] && px < r[2] && py > r[1] && py < r[3])?.n;
    if (n) return { n };
    const V = C.entries.filter(e => K.get(e.b)).map(en => ({ en, d: kVchodu(en, px, py), znak: OD.has(en) })),
      z = vyberCil(naMiste(px, py), JM, V, () => dumPod(px, py), px, py, prst);
    if (z.b == null) return z;
    // pavilon výstaviště nemá vchod: dům ukazuje na stejné místo jako jeho špendlík
    const pav = C.vyst?.pav.find(p => p.b === z.b),
      mp = pav && MI.find(m => m.id === 'pav' + pav.k);
    if (mp) return { m: mp };
    return { q: C.blds[z.b], en: (K.get(z.b) && C.entries.find(e => e.b === z.b && e.sec === z.sec)) || vchodDomu(z.b) || undefined };
  };
  const najed = (px: number, py: number) => {
    if (vyber) {
      const i = pozemekPod(px, py);
      if (i !== nadP) {
        nadP = i;
        ask();
      }
      c.style.cursor = i >= 0 ? 'pointer' : 'grab';
      return tip?.say(i >= 0 ? vyber.tip(i) : null, px * U.k, py * U.k);
    }
    const { m, n, en: b, q } = cil(px, py);
    if (m !== hov || n !== hovL) {
      hov = m;
      hovL = n;
      ask();
    }
    if (n) {
      c.style.cursor = 'pointer';
      return tip?.say(
        {
          ic: ic(n.ic),
          h: n.cs,
          p: 'Nikdy se nevytěží. ' + rypadloTx(G, n, stavR(n)),
          r: [
            ['jedno kopání', KOPANI[n.h.k][0].map(([i, q]) => `${q}× ${it(i).cs.toLowerCase()}`).join(', ')] as [string, string],
            ...(n.q > 1 ? [['bohaté, rypadlo kope', n.q + '× rychleji'] as [string, string]] : [])
          ],
          d: 'Klik: jak je to daleko a cesta tam.'
        },
        px * U.k,
        py * U.k
      );
    }
    if (m) {
      c.style.cursor = 'pointer';
      return tip?.say(
        {
          ic: ic(m.ic),
          h: m.cs,
          p: m.t,
          d: G.plizi ? `Klik: připlížíš se ${m.kam || 'tam'}. Pravým doběhneš.` : `Klik: doběhneš ${m.kam || 'tam'}.`
        },
        px * U.k,
        py * U.k
      );
    }
    c.style.cursor = b ? 'pointer' : pts.size ? 'grabbing' : 'grab';
    if (b && !q) {
      const B = C.blds[b.b],
        h = G.c.houses[hk(b.b, b.sec)],
        own = G.c.own.some(o => o.startsWith(b.b + '/' + b.sec + '/'));
      tip?.say(
        {
          ic: ic(ikonaDomu(B)),
          h: jmenoDomu(B, b.sec),
          p:
            h?.mine || own
              ? 'Tady svítíš ty.'
              : h?.known
                ? h.klid < 30
                  ? 'Dům je proti tobě, čekají tě.'
                  : 'Už jsi tu byl.'
                : 'Tady jsi ještě nebyl.',
          r: [
            ...radkyCilu(G, cileU(b)),
            ...MYRULES.filter(q => h?.mine && q.id === h.my).map(q => ['pravidlo', q.cs] as [string, string]),
            ...(h?.known && bytDomovnika(G, b.b, b.sec) ? [['domovník', kdeDomovnik(G, bytDomovnika(G, b.b, b.sec))] as [string, string]] : [])
          ],
          d: 'Klik: jak je to daleko, co tam platí a cesta tam.'
        },
        px * U.k,
        py * U.k
      );
      return;
    }
    if (!q) return tip?.say(null);
    tip?.say(
      K.get(q.id)
        ? {
            ic: ic(ikonaDomu(q)),
            h: jmenoDomu(q, b?.sec),
            s: podlazi(q, b?.sec),
            p: q.id === G.c.base.b ? 'Tady bydlíš.' : 'Svítí ta okna, která vidíš i z ulice.',
            r: b ? radkyCilu(G, cileU(b)) : [],
            d: b ? 'Klik: jak je to daleko, co tam platí a cesta tam.' : ''
          }
        : { h: 'Neznámý dům', p: 'Dojdi k němu a mapa se doplní.', d: 'Klik: cesta tam.' },
      px * U.k,
      py * U.k
    );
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
    if (vyber) {
      const i = pozemekPod(e.clientX / U.k, e.clientY / U.k);
      if (i >= 0) vyber.klik(i);
      return;
    }
    const { m, n, en: b } = cil(e.clientX / U.k, e.clientY / U.k, e.pointerType !== 'mouse');
    if (m) {
      audio.sfx('click');
      G.ui.close();
      return dojdi(G, m.id, e.button === 2 || undefined);
    }
    if (b || n) audio.sfx('click');
    sel = (!n && b) || null;
    selL = n;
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
  /** Střed obrazovky na zemi a měřítko pro kameru hry. */
  const kamera = () => {
      const u = -ox / k + (C.w - C.h) / 2,
        v = -(26 + oy) / (k * YS) + (C.w + C.h) / 2;
      return { x: (u + v) / 2, z: (v - u) / 2, ppm: k * U.k * Math.SQRT2 };
    },
    ovl: Plan = {
      zive(on) {
        if (on === !!Z) return;
        // starý obrázek se rozplyne do nového
        const s = document.createElement('canvas'),
          y = oy / YS;
        s.width = c.width;
        s.height = c.height;
        s.getContext('2d')!.drawImage(c, 0, 0);
        s.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;transition:opacity .5s';
        host.append(s);
        requestAnimationFrame(() => requestAnimationFrame(() => (s.style.opacity = '0')));
        setTimeout(() => s.remove(), 700);
        YS = on ? SKLON : 0.56;
        HS = on ? VYSKA : 0.92;
        oy = y * YS;
        if (on) Z = shora(G, kamera);
        else {
          Z!.konec();
          Z = null;
        }
        // kresba leží na stole, skutečné město je za sklem
        host.parentElement!.classList.toggle('zive', on);
        document.getElementById('ui')!.classList.toggle('mzive', on);
        draw();
      },
      konec() {
        cancelAnimationFrame(req);
        document.getElementById('ui')!.classList.remove('mzive');
        Z?.konec();
        Z = null;
      }
    };
  draw();
  if (vyber) {
    vyber.kresli = ask;
    return ovl;
  }
  // velké město má víc čtvrtí: přepnutí stojí čas, mýto nebo nervy
  const CA = kamMestem(S.city);
  if (CA.length > 1) {
    const e = el(`<div class="cvr"></div>`),
      kresli = (kam?: string) => {
        e.innerHTML =
          `<div class="rad">${CA.map(id => `<button data-c="${id}" class="${id === S.city ? 'on' : id === kam ? 'vy' : ''}" ${T(jmenoCasti(id), id === S.city ? 'Tady jsi.' : S.cities[id] ? 'Tam to znáš.' : 'Tam to ještě neznáš.', id === S.city ? [] : [['proti tomu, co máš', SLOVA[slovoM(id)].cs, SLOVA[slovoM(id)].k]])}>${ic(id === S.city ? 'boots' : !S.cities[id] ? 'eye' : maDomov(S.cities[id]) ? 'home' : 'map')}${jmenoCasti(id)}</button>`).join('')}</div>` +
          (kam
            ? `<div class="jak">${doCastiJak(G, kam)
                .map(
                  j =>
                    `<button data-j="${j.id}" ${j.vuz ? `data-v="${j.vuz}"` : ''} ${j.ne ? 'disabled' : ''} ${T(j.cs, j.ne ? 'Nejde to: ' + j.ne : j.t, j.nak ? [['veze', j.nak]] : [])}>${ic(j.ic)}<b>${j.cs}</b><small>${j.min} min${j.pet ? ` · ${petCs(j.pet)}` : ''}${j.nak ? ` · ${ic('crate')}` : ''}${j.cena ? ` · ${j.cena} ₽` : ''}</small></button>`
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
        const kdo = G.hrozi();
        if (kdo) return G.ui.toast(`Teď ne, je tu ${kdo.name || kdo.foe!.cs}`, 'threat', -1);
        G.ui.close();
        void doCasti(G, kam, j.dataset.j as JakCast, undefined, j.dataset.v);
      }
    });
    host.parentElement!.append(e);
  }
  void S;
  void mod;
  return ovl;
}
