// Číselný zámek ve tmě: plech, tři bubínky a páka. Známé číslice už stojí, zbytek hráč natočí a zatáhne.
import type { Ui } from './ui';
import { U } from './kit';
import { audio } from '../audio/audio';
import { clamp } from '../core/state';
import { rng } from '../core/rng';
import { SPD } from '../game/units';
import { MOSAZ, lin, rad, rr } from './pristroj';

const W = 600,
  H = 356,
  /** středy bubínků, okénko a osa páky */ BX = [128, 216, 304],
  BY = 186,
  BW = 62,
  BH = 108,
  OSA = [456, 236] as const,
  RAMENO = 112;
export const ZAMCSS = `
.w.zmo{background:none;border:0;box-shadow:none;padding:0;overflow:visible}.zmo .x{right:-6px;top:-6px;z-index:2}.zmk canvas{display:block;width:min(${W}px,calc(var(--vw)*96));aspect-ratio:${W}/${H};touch-action:none;filter:drop-shadow(0 24px 50px #000)}
`;
/** Dveřní plech. Jen to, co se nehýbe. */
function plech(k: number): HTMLCanvasElement {
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!,
    r = rng(11);
  c.width = Math.ceil(W * k);
  c.height = Math.ceil(H * k);
  x.scale(k, k);
  rr(x, 6, 6, W - 12, H - 12, 9);
  x.fillStyle = lin(x, 0, 0, W * 0.4, H, [
    [0, '#5b656a'],
    [0.4, '#3f484d'],
    [1, '#262d31']
  ]);
  x.fill();
  x.save();
  x.clip();
  // stará barva, rez a škrábance
  for (let i = 0; i < 420; i++) {
    x.fillStyle = r() < 0.5 ? `rgba(255,255,255,${r() * 0.03})` : `rgba(0,0,0,${r() * 0.07})`;
    x.fillRect(r() * W, r() * H, 1 + r() * 30, 0.6 + r() * 1.2);
  }
  for (let i = 0; i < 26; i++) {
    const a = r() < 0.5 ? r() * W : r() < 0.5 ? 10 : W - 10,
      b = r() < 0.6 ? H - r() * 40 : r() * H,
      q = 6 + r() * 30;
    x.fillStyle = rad(x, a, b, 0, q, [
      [0, `rgba(122,62,24,${0.3 + r() * 0.35})`],
      [1, 'rgba(90,40,12,0)']
    ]);
    x.fillRect(a - q, b - q, 2 * q, 2 * q);
  }
  for (let i = 0; i < 30; i++) {
    x.strokeStyle = `rgba(210,222,228,${0.05 + r() * 0.12})`;
    x.lineWidth = 0.5 + r() * 0.8;
    const a = r() * W,
      b = r() * H;
    x.beginPath();
    x.moveTo(a, b);
    x.lineTo(a + r() * 70 - 35, b + r() * 26 - 13);
    x.stroke();
  }
  x.restore();
  rr(x, 7, 7, W - 14, H - 14, 8);
  x.lineWidth = 1.4;
  x.strokeStyle = 'rgba(214,226,232,.28)';
  x.stroke();
  for (const [a, b] of [
    [26, 26],
    [W - 26, 26],
    [26, H - 26],
    [W - 26, H - 26],
    [W / 2 + 60, 26],
    [W / 2 + 60, H - 26]
  ]) {
    x.fillStyle = 'rgba(0,0,0,.5)';
    x.beginPath();
    x.arc(a + 1, b + 2, 8, 0, 7);
    x.fill();
    x.fillStyle = rad(
      x,
      a,
      b,
      0,
      8,
      [
        [0, '#a9b4ba'],
        [0.6, '#566167'],
        [1, '#2b3236']
      ],
      a - 2.4,
      b - 3
    );
    x.beginPath();
    x.arc(a, b, 7, 0, 7);
    x.fill();
  }
  x.font = "17px 'Russo One'";
  (x as any).letterSpacing = '9px';
  x.textAlign = 'center';
  x.fillStyle = 'rgba(226,214,180,.5)';
  x.fillText('ШИФР', BX[1] + 5, 96);
  (x as any).letterSpacing = '0px';
  // rám bubínků
  rr(x, BX[0] - 58, BY - 72, BX[2] - BX[0] + 116, 144, 8);
  x.fillStyle = 'rgba(0,0,0,.55)';
  x.fill();
  rr(x, BX[0] - 55, BY - 69, BX[2] - BX[0] + 110, 138, 7);
  x.fillStyle = lin(x, BX[0] - 50, BY - 70, BX[2] + 40, BY + 70, MOSAZ);
  x.fill();
  for (const b of BX) {
    rr(x, b - BW / 2 - 4, BY - BH / 2 - 4, BW + 22, BH + 8, 5);
    x.fillStyle = '#0b0805';
    x.fill();
  }
  // štěrbina páky
  x.save();
  x.translate(OSA[0], OSA[1]);
  x.lineCap = 'round';
  x.lineWidth = 19;
  x.strokeStyle = 'rgba(0,0,0,.62)';
  x.beginPath();
  x.arc(0, 0, RAMENO - 34, -1.98, -0.12);
  x.stroke();
  x.lineWidth = 13;
  x.strokeStyle = '#080a0b';
  x.stroke();
  x.restore();
  return c;
}
/** Otevře zámek. `znam` má na místě neznámých číslic otazníky. Jeden pokus na jedno otevření. */
export function zamekOkno(ui: Ui, kod: string, znam: string): Promise<'ok' | 'zle' | 'pryc'> {
  if (SPD.sim) return Promise.resolve(kod === znam ? 'ok' : 'pryc');
  return new Promise(vysledek => {
    const w = ui.win('zamek', '<div class="zmk"><canvas></canvas></div>', { cls: 'zmo' }),
      c = w.querySelector('canvas')!,
      x = c.getContext('2d')!,
      zna = [0, 1, 2].map(i => /[1-9]/.test(znam[i] || '')),
      /** kam bubínky míří a kde zrovna jsou; celá čísla jsou číslice */ cil = [0, 1, 2].map(i => (zna[i] ? +znam[i] : 0)),
      je = cil.slice(),
      v = [0, 0, 0];
    let k = 0,
      deska: HTMLCanvasElement,
      ted = zna.findIndex(q => !q),
      tah: { i: number; y: number; od: number; hnul: boolean } | null = null,
      paka = 0,
      pakaV = 0,
      drzi = false,
      konec: '' | 'ok' | 'zle' = '',
      konecT = 0,
      tres = 0,
      raf = 0,
      t0 = performance.now(),
      lx = W / 2,
      ly = H * 0.55,
      sx = lx,
      sy = ly,
      dal: 'ok' | 'zle' | 'pryc' = 'pryc';
    if (ted < 0) ted = 2;
    const cislo = (i: number) => ((Math.round(cil[i]) % 10) + 10) % 10,
      cvak = (i: number) => {
        // správná číslice dosedne o chlup hlouběji: kdo ve tmě poslouchá, ten to pozná
        const sedi = String(cislo(i)) === kod[i];
        audio.sfx('ui_zoubek', { vol: sedi ? 0.62 : 0.5, rate: sedi ? 0.86 : 1 });
      },
      toc = (i: number, o: number) => {
        if (konec) return;
        ted = i;
        cil[i] = Math.round(cil[i]) + o;
        cvak(i);
      },
      zatahni = () => {
        if (konec) return;
        konec = [0, 1, 2].every(i => String(cislo(i)) === kod[i]) ? 'ok' : 'zle';
        dal = konec;
        konecT = 0;
        audio.sfx('paka', { vol: 0.8 });
        setTimeout(() => audio.sfx(konec === 'ok' ? 'zavora' : 'zasek', { vol: 0.9 }), 260);
        if (konec === 'zle') setTimeout(() => (tres = 1), 260);
        setTimeout(() => c.isConnected && ui.cur === 'zamek' && ui.close(), konec === 'ok' ? 1250 : 1050);
      },
      misto = (ev: PointerEvent | WheelEvent): [number, number] => {
        const r = c.getBoundingClientRect();
        return [((ev.clientX - r.left) / r.width) * W, ((ev.clientY - r.top) / r.height) * H];
      },
      naB = (a: number, b: number) => BX.findIndex(q => a > q - BW / 2 - 6 && a < q + BW / 2 + 20 && Math.abs(b - BY) < BH / 2 + 10),
      uhel = () => -1.98 + paka * 1.72,
      naP = (a: number, b: number) => {
        const u = uhel();
        return Math.hypot(a - OSA[0] - Math.cos(u) * RAMENO, b - OSA[1] - Math.sin(u) * RAMENO) < 34 || Math.hypot(a - OSA[0], b - OSA[1]) < 40;
      },
      dolu = (ev: PointerEvent) => {
        ev.stopPropagation();
        const [a, b] = misto(ev),
          i = naB(a, b);
        if (konec) return;
        if (i >= 0) {
          ted = i;
          tah = { i, y: b, od: cil[i], hnul: false };
        } else if (naP(a, b)) drzi = true;
      },
      hni = (ev: PointerEvent) => {
        const [a, b] = misto(ev);
        lx = a;
        ly = b;
        c.style.cursor = konec ? 'default' : naB(a, b) >= 0 ? 'ns-resize' : naP(a, b) ? 'grab' : 'default';
        if (tah) {
          const p = cislo(tah.i),
            d = (tah.y - b) / 34;
          if (Math.abs(d) > 0.12) tah.hnul = true;
          cil[tah.i] = tah.od + d;
          if (cislo(tah.i) !== p) cvak(tah.i);
        }
        if (drzi) {
          const u = Math.atan2(b - OSA[1], a - OSA[0]);
          paka = clamp((u + 1.98) / 1.72);
          pakaV = 0;
          if (paka > 0.86) {
            drzi = false;
            zatahni();
          }
        }
      },
      nahoru = (ev: PointerEvent) => {
        if (tah) {
          const [, b] = misto(ev);
          // ťuknutí nad střed přidá, pod střed ubere
          if (!tah.hnul) toc(tah.i, b < BY ? -1 : 1);
          else cil[tah.i] = Math.round(cil[tah.i]);
        }
        // kdo na páku jen klikne, ten ji chce zatáhnout
        if (drzi && paka < 0.12) zatahni();
        tah = null;
        drzi = false;
      },
      kolecko = (ev: WheelEvent) => {
        ev.preventDefault();
        const i = naB(...misto(ev));
        if (i >= 0 && Math.abs(ev.deltaY) > 2) toc(i, ev.deltaY > 0 ? 1 : -1);
      };
    const bubinek = (i: number) => {
      const b = BX[i],
        p = je[i],
        on = i === ted && !konec;
      x.save();
      rr(x, b - BW / 2, BY - BH / 2, BW, BH, 4);
      x.clip();
      x.fillStyle = '#141210';
      x.fillRect(b - BW / 2, BY - BH / 2, BW, BH);
      x.font = "58px 'Russo One'";
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      const z = Math.round(p);
      for (let j = z - 2; j <= z + 2; j++) {
        const u = (j - p) * 0.72;
        if (Math.abs(u) > 1.45) continue;
        x.save();
        x.translate(b, BY + Math.sin(u) * 74 + 3);
        x.scale(1, Math.cos(u));
        const jo = zna[i] && j === z;
        x.fillStyle = jo ? '#ffd07c' : '#e6dcbc';
        if (jo) {
          x.shadowColor = '#ff9a34';
          x.shadowBlur = 16 * k;
        }
        x.globalAlpha = Math.cos(u) ** 1.6;
        x.fillText(String(((j % 10) + 10) % 10), 0, 0);
        x.restore();
        // drážka mezi číslicemi
        const q = BY + Math.sin(u + 0.36) * 74;
        x.fillStyle = 'rgba(0,0,0,.55)';
        x.fillRect(b - BW / 2, q, BW, 1.6);
        x.fillStyle = 'rgba(255,255,255,.07)';
        x.fillRect(b - BW / 2, q + 1.6, BW, 0.8);
      }
      x.fillStyle = lin(x, 0, BY - BH / 2, 0, BY + BH / 2, [
        [0, 'rgba(0,0,0,.92)'],
        [0.28, 'rgba(0,0,0,.18)'],
        [0.45, 'rgba(255,255,255,.05)'],
        [0.72, 'rgba(0,0,0,.22)'],
        [1, 'rgba(0,0,0,.94)']
      ]);
      x.fillRect(b - BW / 2, BY - BH / 2, BW, BH);
      x.restore();
      // vroubkované kolečko po straně, točí se s bubínkem
      const X = b + BW / 2 + 3;
      x.save();
      rr(x, X, BY - BH / 2, 12, BH, 3);
      x.clip();
      x.fillStyle = '#6d5122';
      x.fillRect(X, BY - BH / 2, 12, BH);
      for (let j = -9; j <= 9; j++) {
        const u = (((j / 9) * 1.5 - ((p * 0.72) % (1.5 / 9)) + 4.5) % 3) - 1.5,
          y = BY + Math.sin(u) * (BH / 2);
        x.fillStyle = `rgba(255,232,170,${0.5 * Math.cos(u)})`;
        x.fillRect(X, y - 1.2 * Math.cos(u), 12, 1.6 * Math.cos(u));
      }
      x.fillStyle = lin(x, 0, BY - BH / 2, 0, BY + BH / 2, [
        [0, 'rgba(0,0,0,.85)'],
        [0.4, 'rgba(0,0,0,0)'],
        [1, 'rgba(0,0,0,.85)']
      ]);
      x.fillRect(X, BY - BH / 2, 12, BH);
      x.restore();
      if (on) {
        rr(x, b - BW / 2 - 3, BY - BH / 2 - 3, BW + 20, BH + 6, 5);
        x.lineWidth = 1.8;
        x.strokeStyle = 'rgba(255,190,96,.75)';
        x.stroke();
      }
    };
    const pakaK = () => {
      const u = uhel(),
        a = Math.cos(u) * RAMENO,
        b = Math.sin(u) * RAMENO;
      x.save();
      x.translate(OSA[0], OSA[1]);
      x.lineCap = 'round';
      x.strokeStyle = 'rgba(0,0,0,.5)';
      x.lineWidth = 17;
      x.beginPath();
      x.moveTo(5, 8);
      x.lineTo(a + 6, b + 10);
      x.stroke();
      x.strokeStyle = lin(x, -b * 0.06, a * 0.06, b * 0.06, -a * 0.06, [
        [0, '#2f373c'],
        [0.5, '#a8b4bb'],
        [1, '#3a4348']
      ]);
      x.lineWidth = 13;
      x.beginPath();
      x.moveTo(0, 0);
      x.lineTo(a, b);
      x.stroke();
      x.fillStyle = rad(
        x,
        0,
        0,
        0,
        26,
        [
          [0, '#aab6bc'],
          [0.5, '#4f5a60'],
          [1, '#23292d']
        ],
        -7,
        -9
      );
      x.beginPath();
      x.arc(0, 0, 24, 0, 7);
      x.fill();
      x.fillStyle = '#14181a';
      x.fillRect(-11, -2, 22, 4);
      // koule na konci páky
      x.fillStyle = rad(
        x,
        a,
        b,
        0,
        20,
        [
          [0, '#e58a68'],
          [0.35, '#9c2f18'],
          [1, '#3b0c05']
        ],
        a - 6,
        b - 7
      );
      x.beginPath();
      x.arc(a, b, 18, 0, 7);
      x.fill();
      x.restore();
    };
    const tik = (now: number) => {
      if (!c.isConnected) return;
      raf = requestAnimationFrame(tik);
      const dt = Math.min(0.04, (now - t0) / 1000),
        nk = Math.min(3, Math.max(0.5, ((devicePixelRatio || 1) * U.k * (c.clientWidth || W)) / W));
      t0 = now;
      if (Math.abs(nk - k) > 0.01) {
        k = nk;
        c.width = Math.ceil(W * k);
        c.height = Math.ceil(H * k);
        deska = plech(k);
      }
      for (let i = 0; i < 3; i++) {
        v[i] += ((cil[i] - je[i]) * 420 - v[i] * 26) * dt;
        je[i] += v[i] * dt;
      }
      if (konec) {
        konecT += dt;
        // po zatažení páka dopadne až dolů; když závora drží, odskočí zpátky
        const kam = konec === 'ok' ? 1 : konecT < 0.26 ? 0.82 : 0;
        pakaV += ((kam - paka) * 260 - pakaV * 20) * dt;
      } else if (!drzi) pakaV += (-paka * 200 - pakaV * 22) * dt;
      if (!drzi) paka = clamp(paka + pakaV * dt, 0, 1.04);
      tres *= Math.exp(-dt * 7);
      sx += (lx - sx) * (1 - Math.exp(-dt * 14));
      sy += (ly - sy) * (1 - Math.exp(-dt * 14));
      x.setTransform(1, 0, 0, 1, 0, 0);
      x.clearRect(0, 0, c.width, c.height);
      const o = tres * 5;
      x.setTransform(k, 0, 0, k, k * o * Math.sin(now / 13), k * o * 0.6 * Math.cos(now / 11));
      x.drawImage(deska, 0, 0, W, H);
      for (let i = 0; i < 3; i++) bubinek(i);
      pakaK();
      // žárovka nad pákou
      const B = konec && konecT > 0.28 ? (konec === 'ok' ? [120, 255, 150] : [255, 84, 50]) : null;
      x.fillStyle = '#0a0c0d';
      x.beginPath();
      x.arc(OSA[0], 62, 15, 0, 7);
      x.fill();
      x.fillStyle = B
        ? `rgb(${B})`
        : rad(
            x,
            OSA[0],
            62,
            0,
            11,
            [
              [0, '#6a5a48'],
              [1, '#221a12']
            ],
            OSA[0] - 3,
            58
          );
      x.beginPath();
      x.arc(OSA[0], 62, 10.5, 0, 7);
      x.fill();
      // tma a kužel baterky, který jde za rukou
      x.save();
      rr(x, 5, 5, W - 10, H - 10, 10);
      x.clip();
      const m = 0.97 + 0.03 * Math.sin(now / 90) * Math.sin(now / 37);
      x.fillStyle = rad(x, sx, sy, 0, 300 * m, [
        [0, 'rgba(20,10,2,.02)'],
        [0.3, 'rgba(12,7,3,.22)'],
        [0.62, 'rgba(6,5,5,.72)'],
        [1, 'rgba(3,4,6,.95)']
      ]);
      x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = rad(x, sx, sy, 0, 210, [
        [0, 'rgba(255,190,110,.20)'],
        [0.5, 'rgba(255,150,70,.07)'],
        [1, 'rgba(255,140,50,0)']
      ]);
      x.fillRect(0, 0, W, H);
      if (B) {
        x.fillStyle = rad(x, OSA[0], 62, 4, 170, [
          [0, `rgba(${B},.6)`],
          [0.2, `rgba(${B},.2)`],
          [1, `rgba(${B},0)`]
        ]);
        x.fillRect(0, 0, W, H);
      }
      // číslice, které hráč slyšel, září samy
      for (let i = 0; i < 3; i++)
        if (zna[i]) {
          x.fillStyle = rad(x, BX[i], BY, 0, 58, [
            [0, 'rgba(255,170,70,.34)'],
            [1, 'rgba(255,140,40,0)']
          ]);
          x.fillRect(BX[i] - 58, BY - 58, 116, 116);
          x.globalAlpha = 0.6 * Math.max(0, 1 - 2.4 * Math.abs(je[i] - Math.round(je[i])));
          x.fillStyle = '#ffb454';
          x.font = "58px 'Russo One'";
          x.textAlign = 'center';
          x.textBaseline = 'middle';
          x.fillText(String(cislo(i)), BX[i], BY + 3);
          x.globalAlpha = 1;
        }
      x.globalCompositeOperation = 'source-over';
      x.restore();
    };
    c.addEventListener('pointerdown', dolu);
    c.addEventListener('wheel', kolecko, { passive: false });
    addEventListener('pointermove', hni);
    addEventListener('pointerup', nahoru);
    ui.po = () => {
      cancelAnimationFrame(raf);
      removeEventListener('pointermove', hni);
      removeEventListener('pointerup', nahoru);
      vysledek(dal);
    };
    ui.klav = kl => {
      if (/^[0-9]$/.test(kl)) {
        // nejkratší cestou na danou číslici, a rovnou na další bubínek
        const d = ((+kl - cislo(ted) + 15) % 10) - 5;
        if (d) toc(ted, d);
        else cvak(ted);
        if (ted < 2) ted++;
      } else if (kl === 'arrowleft') ted = (ted + 2) % 3;
      else if (kl === 'arrowright') ted = (ted + 1) % 3;
      else if (kl === 'arrowup') toc(ted, 1);
      else if (kl === 'arrowdown') toc(ted, -1);
      else if (kl === 'enter' || kl === ' ') zatahni();
      else return false;
      return true;
    };
    document.fonts.load("58px 'Russo One'", 'ШИФР 0').then(() => (k = 0));
    audio.sfx('clank', { vol: 0.35, rate: 0.7 });
    raf = requestAnimationFrame(tik);
  });
}
