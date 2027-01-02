// POZOR, PROZRAZUJE: dva výtisky zítřejších novin vedle sebe a okno, kterým se liší. Dům na fotce je opravdový dům z města.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { S, dayN } from '../core/state';
import { hash, rng } from '../core/rng';
import { misto } from '../data/mista';
import { azbuka } from '../data/tuning';
import { adresa } from '../game/adresa';
import { cetl, naselOkno, oknoVydani } from '../game/vydani';
import { audio } from '../audio/audio';
import { ic } from './kit';
import { T } from './rozhovor';

export const VYDCSS = `
.vydn{display:flex;gap:22px;justify-content:center;align-items:flex-start}.vyl{position:relative;width:min(400px,calc(var(--vw)*44),calc((var(--vh)*100 - 190px)*.78));aspect-ratio:78/100;background:#d6ccb0;color:#221e18;box-shadow:0 12px 34px #000c,0 1px 0 #fff6 inset;transform:rotate(var(--n));animation:vyl .5s cubic-bezier(.2,.8,.3,1) backwards}
.vyl:nth-child(2){animation-delay:.18s}@keyframes vyl{from{transform:translateY(60px) rotate(calc(var(--n)*4));opacity:0}}
.vyl svg{position:absolute;inset:0;width:100%;height:100%}.vyl:after{content:'';position:absolute;inset:0;pointer-events:none;background:linear-gradient(90deg,#0000 48.6%,#0002 50%,#fff2 51%,#0000 53%),linear-gradient(#0000 49%,#0002 50%,#fff2 50.8%,#0000 53%)}
.vyl .vok{cursor:pointer;outline:none}.vyl .vok:hover rect.vob,.vyl .vok:focus-visible rect.vob{stroke:#7a1f12;stroke-width:1.1}
.vyl .vkr{fill:none;stroke:#a32a18;stroke-width:1.5;stroke-linecap:round;stroke-dasharray:90;animation:vkr .7s ease-out both}@keyframes vkr{from{stroke-dashoffset:90}to{stroke-dashoffset:0}}
.vydp{display:flex;gap:12px;align-items:center;justify-content:center;min-height:44px;margin-top:16px}.vydp p{margin:0;display:flex;align-items:center;gap:8px;font:19px/1.25 'PT Sans Narrow';color:var(--t1)}
@media(max-width:760px){.vydn{gap:8px}.vyl{width:min(calc(var(--vw)*42),calc((var(--vh)*100 - 190px)*.78))}.vydn.jeden .vyl{width:min(calc(var(--vw)*80),calc((var(--vh)*100 - 190px)*.78))}.vydp{flex-wrap:wrap}}
`;
const INK = '#26221b';
/** Fotka domu v noci, rastrem. `sviti` = okno, které na ní svítí, `kdo` = někdo pod ním stojí. */
function fotka(G: Hra, o: string, sviti: boolean, kdo: boolean): string {
  const [B, s0, f0, n0] = o.split('/').map(Number),
    b = G.city.blds[B],
    r = rng(hash(o + 'foto')),
    n = b.tpl.length,
    P = Math.max(...b.tpl.map((_, s) => b.top?.[s] ?? b.floors)),
    W = 66,
    w = Math.min(15, (W - 8) / n),
    h = Math.min(7.4, 38 / P),
    x0 = 6 + (W - w * n) / 2,
    dno = 74,
    O: string[] = [`<rect x="6" y="28" width="${W}" height="52" fill="#4a463c"/>`, `<rect x="6" y="${dno}" width="${W}" height="6" fill="#b9b098"/>`];
  // zasněžená zem, holý strom a dům
  for (let i = 0; i < 7; i++) O.push(`<ellipse cx="${r.f(8, 70)}" cy="${r.f(dno, dno + 5)}" rx="${r.f(4, 11)}" ry=".7" fill="#cfc6ae"/>`);
  for (let s = 0; s < n; s++) {
    const p = b.top?.[s] ?? b.floors,
      x = x0 + s * w,
      y = dno - p * h - 1.6;
    O.push(
      `<rect x="${x}" y="${y}" width="${w}" height="${p * h + 1.6}" fill="#85806f"/><rect x="${x}" y="${y}" width="${w}" height="1" fill="#d5ccb4"/>`
    );
    O.push(`<rect x="${x + w - 0.25}" y="${y}" width=".3" height="${p * h + 1.6}" fill="#5f5b4f"/>`);
    O.push(`<rect x="${x + w * 0.42}" y="${dno - h * 0.78}" width="${w * 0.16}" height="${h * 0.78}" fill="#2b2821"/>`);
    for (let f = 0; f < p; f++)
      for (const q of [1, 2]) {
        const jo = s === s0 && f === f0 && q === n0,
          X = x + (q === 1 ? w * 0.07 : w * 0.62),
          Y = dno - (f + 1) * h + h * 0.24,
          c = jo && sviti ? '#f6efd6' : r.ch(0.2) ? '#3a362d' : '#302d26';
        O.push(
          `<g class="vok" data-o="${s}/${f}/${q}"><rect class="vob" x="${X - 0.4}" y="${Y - 0.5}" width="${w * 0.31 + 0.8}" height="${h * 0.52 + 1}" fill="#0000"/>${[
            0, 1
          ]
            .map(i => `<rect x="${X + i * w * 0.17}" y="${Y}" width="${w * 0.14}" height="${h * 0.52}" fill="${i && jo && sviti ? '#e6dcbc' : c}"/>`)
            .join('')}</g>`
        );
      }
  }
  // na posledním snímku pod oknem někdo stojí a dívá se nahoru
  if (kdo) {
    const x = Math.min(68, Math.max(10, x0 + s0 * w + w * (n0 === 1 ? 0.24 : 0.78)));
    O.push(
      `<g fill="#17150f"><ellipse cx="${x + 1.6}" cy="${dno + 4.1}" rx="3.4" ry=".55" opacity=".5"/><path d="M${x - 1.1} ${dno + 4}l.25 -4.3q.1 -1.3 .9 -1.4q.9 .1 1 1.4l.25 4.3h-.85l-.3 -2.1l-.35 2.1z"/><circle cx="${x + 0.02}" cy="${dno - 2.2}" r=".78"/></g>`
    );
  }
  return O.join('');
}
const SLOVA = 'ДОМ СВЕТ ОКНО СНЕГ УЛИЦА ВЧЕРА ЗИМА ХЛЕБ ТЕПЛО ПОЕЗД ДОРОГА ВЕЧЕР ТИШИНА ПИСЬМО ГОРОД МОРОЗ ЛАМПА СОСЕД УТРО РАДИО'.split(' ');
/** Jedna stránka: název, fotka a sloupce, které se z té dálky nedají přečíst. */
function strana(G: Hra, n: 1 | 2 | 3, o: string, kruh: boolean): string {
  const r = rng(hash(S.vyd!.m + 'strana')),
    mes = azbuka(misto(S.vyd!.m)?.cs || ''),
    [s, f, q] = o.split('/').slice(1).map(Number),
    b = G.city.blds[+o.split('/')[0]],
    w = Math.min(15, 58 / b.tpl.length),
    P = Math.max(...b.tpl.map((_, i) => b.top?.[i] ?? b.floors)),
    h = Math.min(7.4, 38 / P),
    cx = 6 + (66 - w * b.tpl.length) / 2 + s * w + (q === 1 ? w * 0.225 : w * 0.775),
    cy = 74 - (f + 1) * h + h * 0.5,
    sl: string[] = [];
  for (let c = 0; c < 4; c++)
    for (let y = 0; y < 6; y++)
      sl.push(`<rect x="${6 + c * 16.8}" y="${85 + y * 1.9}" width="${y === 5 ? r.f(5, 12) : r.f(14.4, 15.6)}" height=".75" fill="#6f6858"/>`);
  return `<div class="vyl" style="--n:${[0, -1.6, 1.3, -0.8][n]}deg" ${T(
    n === 3 ? 'Dnes' : 'Zítra',
    n === 3 ? 'Dnešní vydání.' : n === 1 ? 'První vydání.' : 'Druhé vydání.'
  )}><svg viewBox="0 0 78 100"><defs><pattern id="vyr" width="1.1" height="1.1" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><circle cx=".55" cy=".55" r=".3" fill="#1d1a14" opacity=".34"/></pattern></defs>
<text x="39" y="14" text-anchor="middle" font-family="'Russo One'" font-size="12.5" fill="${INK}" textLength="${n === 3 ? 62 : 52}" lengthAdjust="spacingAndGlyphs">${n === 3 ? 'СЕГОДНЯ' : 'ЗАВТРА'}</text>
<path d="M6 17h66M6 23.6h66" stroke="${INK}" stroke-width=".5"/><g font-family="'PT Sans Narrow'" font-size="4" fill="${INK}"><text x="6" y="21.8">${mes}</text><text x="72" y="21.8" text-anchor="end">№ ${S.vyd!.k >= 2 && S.vyd!.d ? S.vyd!.d + 1 : dayN() + 1}${n === 3 ? '' : n === 1 ? ' · I' : ' · II'}</text></g>
<text x="39" y="26.9" text-anchor="middle" font-family="'PT Sans Narrow'" font-size="2.6" fill="#57503f" letter-spacing=".5">${r.shuf(SLOVA).slice(0, 5).join(' ')}</text>
${fotka(G, o, n !== 1, n === 3)}<rect x="6" y="28" width="66" height="52" fill="url(#vyr)" pointer-events="none"/><rect x="6" y="28" width="66" height="52" fill="none" stroke="${INK}" stroke-width=".4" pointer-events="none"/>
${kruh ? `<ellipse class="vkr" cx="${cx}" cy="${cy}" rx="${w * 0.3 + 1.6}" ry="${h * 0.5 + 1.2}" transform="rotate(-7 ${cx} ${cy})"/>` : ''}${sl.join('')}</svg></div>`;
}
export function vydaniOkno(ui: Ui, n: 1 | 2 | 3) {
  const G = ui.G as unknown as Hra,
    V = S.vyd;
  if (!V) return;
  const prvni = n === 3 && V.k === 3;
  cetl(n);
  const o = oknoVydani(G as never);
  if (!o) return void ui.toast('Písmo se rozmazalo. Přečíst se nedá nic', 'note', -1);
  audio.sfx('paper');
  const oba = n !== 3 && V.r === 3,
    adr = adresa(G as never, o, true),
    kresli = () => {
      const e = ui.win(
        'vydani',
        `<div class="vydn ${oba ? '' : 'jeden'}">${oba ? strana(G, 1, o, V.k > 0) + strana(G, 2, o, V.k > 0) : strana(G, n, o, false)}</div><div class="vydp">${
          !oba
            ? ''
            : V.k
              ? `<p>${ic('window')} ${adr[0].toUpperCase() + adr.slice(1)}</p><button class="bt g" data-kde>${ic('map')}Ukázat na plánu</button>`
              : '<p>Čím se liší?</p>'
        }</div>`,
        { cls: 'pvw' }
      );
      e.querySelector('[data-kde]')?.addEventListener('click', () => {
        ui.close();
        ui.map('mesto');
      });
      if (oba && !V.k)
        e.querySelectorAll<SVGGElement>('.vok').forEach(g =>
          g.addEventListener('click', () => {
            if (o.split('/').slice(1).join('/') !== g.dataset.o) return audio.sfx('click');
            naselOkno(G as never);
            audio.sfx('paper');
            kresli();
          })
        );
    };
  kresli();
  if (prvni) {
    G.xp(40);
    G.moodNow(2.4);
  }
  G.save();
}
