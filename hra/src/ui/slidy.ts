// Stopy ve sněhu: značky ve městě a okénko, ve kterém je hráč čte.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { S, it } from '../core/state';
import { audio } from '../audio/audio';
import * as Sl from '../game/slidy';
import { obrazek } from '../game/otisky';
import { text, ucin } from '../game/rezie';
import { prace } from './zastavka';
import { ic } from './kit';

type Zn = { k: string; p: [number, number, number]; ic: string; c: string; l: string; f: (r?: boolean) => void };
export function znackySlidy(ui: Ui, D: (x: number, z: number) => number, cely: (x: number, z: number, r: number) => [number, number][]): Zn[] {
  const G = ui.G as unknown as Hra,
    s = S.sl,
    o: Zn[] = [];
  if (G.floor) return o;
  for (const p of S.slz?.length ? G.city.props : []) {
    const d = p.sl && Sl.popisPo(p);
    if (d && D(p.x, p.z) < 3.4) o.push({ k: 'slp' + p.sl, p: [p.x, 1.3, p.z], ic: d[0], c: 'e s', l: d[1], f: () => ui.toast(d[2], d[0], 0) });
  }
  if (!s || s.c !== S.city) return o;
  const q = Sl.slida();
  if (!q) return o;
  const L = s.L,
    kon = L.length - 1,
    na = (i: number, y: number): [number, number, number] => [L[i][0] + 0.5, y, L[i][1] + 0.5],
    jdi = (i: number, f: () => void, r?: boolean) => G.act(cely(L[i][0], L[i][1], 1), true, f, r),
    tady = (): Zn => ({ k: 'slidak', p: na(kon, 1.1), ic: 'search', c: 'p l', l: 'Tady to končí', f: r => jdi(kon, () => void dojdi(ui), r) });
  if (!s.jde) {
    if (D(L[0][0], L[0][1]) < 24)
      o.push({
        k: 'slida',
        p: na(0, 0.6),
        ic: 'stopy2',
        c: 'p l',
        l: Sl.naSnehu() ? 'Čerstvé stopy' : 'Něco tu leží',
        f: r => jdi(0, () => cteni(ui), r)
      });
    // kdo na konec narazil dřív než na stopu, stojí u téhož příběhu
    if (Sl.konecSl()?.k && D(L[kon][0], L[kon][1]) < 7) o.push(tady());
    return o;
  }
  const ci = Sl.cestouI();
  if (q.cestou && !s.vz && s.i >= ci - 9 && D(L[ci][0], L[ci][1]) < 20)
    o.push({ k: 'slidav', p: na(ci, 0.7), ic: q.cestou[0], c: 'e', l: q.cestou[1], f: r => jdi(ci, () => void seber(ui), r) });
  // kdo si cestou udělal okruh, tomu chybí kus stopy, ale u věci na jejím konci stojí doopravdy
  if (s.i >= kon || (Sl.konecSl()?.k && D(L[kon][0], L[kon][1]) < 7)) o.push(tady());
  else o.push({ k: 'slida', p: na(s.i, 0.6), ic: 'stopy2', c: 'p l', l: 'Po stopách', f: r => jdi(s.i, () => {}, r) });
  return o;
}
/** Přečíst, kdo tudy šel. */
function cteni(ui: Ui) {
  const G = ui.G as unknown as Hra,
    s = S.sl,
    q = Sl.slida();
  if (!s || !q) return;
  G.me.play('search');
  audio.sfx(Sl.naSnehu() ? 'step_snow' : 'paper', { vol: 0.5 });
  const e = ui.popAt(
    [s.L[0][0] + 0.5, 1.1, s.L[0][1] + 0.5],
    `<div class="slk">${obrazek(q.krok, Sl.naSnehu() ? undefined : q.drob)}<p>${text(q.cs)}</p>${q.um && S.a.roz >= 5 ? `<p class="u">${ic('brain')}${text(q.um)}</p>` : ''}<small>${ic('clock')}${Sl.cerstve()}</small><div class="slb"><button class="bt mal" data-ne>Nechat být</button><button class="bt mal g" data-jo>${ic('stopy2')}${Sl.naSnehu() ? 'Jít po nich' : 'Jít po stopě'}</button></div></div>`,
    'slida'
  );
  e.querySelector('[data-ne]')!.addEventListener('click', ev => {
    ev.stopPropagation();
    ui.close();
    Sl.nech(G);
  });
  e.querySelector('[data-jo]')!.addEventListener('click', ev => {
    ev.stopPropagation();
    ui.close();
    if (!S.sl) return;
    S.sl.jde = 1;
    S.sl.i = Math.min(8, S.sl.L.length - 1);
    audio.sfx('paper', { vol: 0.4 });
    ui.hud();
  });
}
async function seber(ui: Ui) {
  const G = ui.G as unknown as Hra,
    q = Sl.slida();
  // značka mizí až s dalším překreslením: podruhé už tu nic neleží
  if (!q?.cestou || !S.sl || S.sl.vz) return;
  S.sl.vz = 1;
  G.me.play('search');
  audio.sfx('loot', { vol: 0.6 });
  const f = q.cestou[2],
    { got } = ucin(G, f, {}, 'ulice');
  ui.toast(text(f.t) + got.map(s => ` +${s.n > 1 ? s.n + '× ' : ''}${it(s).cs}`).join(','), q.cestou[0], got.length ? 1 : 0);
  ui.hud();
}
async function dojdi(ui: Ui) {
  if (!(await prace(ui, 900, 'Rozhlížím se', Sl.naSnehu() ? 'step_snow' : 'step_floor', 5))) return;
  await Sl.nakonec(ui.G as unknown as Hra);
}
export const SLCSS = `
.slk{width:min(330px,calc(var(--vw)*86));display:grid;gap:9px;padding:0 0 11px}.slk .slo{display:block;width:100%;height:104px;border-radius:4px 4px 0 0;box-shadow:inset 0 0 40px #0b1420}.slk p{margin:0 13px;font:18px/1.22 'PT Sans Narrow';color:var(--t1)}.slk p.u{display:flex;gap:8px;align-items:center;color:var(--zar)}.slk p.u .i{flex:none;font-size:18px}
.slk small{margin:0 13px;display:flex;gap:7px;align-items:center;font:15px 'PT Mono';color:var(--t2)}.slb{display:flex;gap:8px;justify-content:flex-end;margin:3px 12px 0}
`;
