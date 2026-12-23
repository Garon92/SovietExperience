// Drobnosti, které něco otevřou: noviny, dopisy, kazety, mapy, fotky, ryby. Každá vede k něčemu dalšímu.
import { obecM } from '../data/mista';
import type { Hra } from './base';
import { S, St, add, mk, it, stat, dnes, pouzij, um, clamp, krajS, hour, obdobi, mod, dayN } from '../core/state';
import { R } from '../core/rng';
import { KRAJE, KRAJ } from '../data/kraje';
import { JOBR } from '../data/rules';
import { MESTO } from '../data/cities';
import { audio } from '../audio/audio';
import { obytny, jeDum, jmenoDomu } from '../world/domy';
import { cvic } from './vyvoj';
import { zapis } from './denik';
import { dejUc } from './ucinky';
import { prozrad } from './pravidla';
import { kmM } from './doprava';
/** Noviny: zpráva z trhu, a když žádná není, tip na místo ve městě. */
export function noviny(G: Hra) {
  const z = G.zpravaTrhu();
  if (z) return void G.ui.toast(z, 'dopis', 1);
  G.c.tips.push({ key: G.volnyByt() || '0/0/0/1', ic: 'crate' });
  G.ui.toast('V inzerci je adresa skladu', 'crate', 1);
  G.ui.hud();
}
export function kazeta(G: Hra, s: St): boolean {
  const P = (S.pasky ||= []),
    k =
      s.u?.[0] ||
      (P.includes(krajS().id)
        ? R.pick(
            KRAJE.map(q => q.id)
              .filter(q => !P.includes(q))
              .concat(krajS().id)
          )
        : krajS().id);
  if (!P.includes(k)) {
    P.push(k);
    G.xp(25);
    G.ui.banner('Nová kazeta', KRAJ[k].cs);
    zapis('music', 'Kazeta: ' + KRAJ[k].cs);
  }
  dejUc('hudba', 600);
  audio.sfx('radio');
  cvic('rec', 20, 'kazeta');
  G.pass(15);
  G.hrajKazetu(k);
  return true;
}
/** Cizí dopis: má adresu. Kdo ho donese, dostane víc než poštovné. */
export function dopis(G: Hra): boolean {
  const k = G.volnyByt();
  if (!k) return false;
  const r: St[] = [];
  add(r, mk(...(R.pick(JOBR) as [string, number])));
  if (R.ch(0.35)) add(r, mk(R.pick(['hodinky', 'kazeta', 'medaile', 'mapa', 'ikona', 'kompas']), 1));
  (G.c.board ||= []).push({ id: 'd' + Math.floor(R() * 1e9), k: 'byt', i: 'dopis', n: 1, h: 0, r, on: true, key: k } as any);
  G.c.tips.push({ key: k, ic: 'dopis' });
  const [b, s, f] = k.split('/').map(Number);
  G.ui.toast(`Adresát: dům ${G.city.blds[b].no}, vchod ${s + 1}, ${f + 1}. patro`, 'dopis', 1);
  G.ui.hud();
  return true;
}
export function mapaKraje(G: Hra) {
  const k = krajS().id,
    M = (S.mapy ||= []);
  G.view.reveal(G.me.x, G.me.z, 400);
  G.packSeen();
  if (!M.includes(k)) {
    M.push(k);
    G.xp(30);
  }
  const z = prozrad(S.city.split(/[~#]/)[0], kmM);
  if (z) setTimeout(() => G.ui.banner('Není na mapě', MESTO[z].cs), 1200);
  G.ui.toast('Znáš ' + krajS().cs + ' o něco líp', 'map', 1);
  G.look2();
}
/** Fotka domu: album jde na dlouho a redakce platí. */
export function vyfot(G: Hra): boolean {
  const A = (S.album ||= []);
  if (G.floor) {
    G.ui.toast('Uvnitř je málo světla', 'foto', -1);
    add(S.inv, mk('film', 1));
    return false;
  }
  const B = G.city.blds
      .map(b => ({ b, d: Math.hypot(b.x + (b.dir ? b.D : b.L) / 2 - G.me.px, b.z + (b.dir ? b.L : b.D) / 2 - G.me.pz) }))
      .filter(q => q.d < 26)
      .sort((p, q) => +obytny(p.b) - +obytny(q.b) || p.d - q.d)[0],
    zvl = !!B && !obytny(B.b) && !jeDum(B.b),
    k = S.city + ':' + (zvl ? B.b.id : 'dum');
  G.e.flash = 0.9;
  audio.sfx('foto');
  G.pass(5);
  if (!B || A.includes(k)) {
    G.ui.toast(B ? 'Tohle už v albu máš' : 'Není co fotit', 'foto');
    add(S.inv, mk('film', 1));
    return false;
  }
  A.push(k);
  const c = Math.round((zvl ? 14 : 5) * (1 + mod('trade') / 200) + G.c.danger * 2);
  S.rub += c;
  G.xp(zvl ? 30 : 12);
  stat('fotky');
  G.ui.toast(((zvl && jmenoDomu(B.b)) || MESTO[S.city.split(/[~#]/)[0]]?.cs || 'Sídliště') + ' v albu, redakce posílá ' + c + ' ₽', 'foto', 1);
  return true;
}
/** Chytání: hodina na mrazu, výsledek nejistý. V zimě v díře v ledu, kde je voda blízko, berou víc. */
export async function ryby(G: Hra) {
  if (G.floor) return void G.ui.toast('Tady nic neplave', 'ryby', -1);
  if (dnes('ryby') > 3) return void G.ui.toast('Dnes už neberou', 'ryby', -1);
  G.lock = true;
  G.me.play('sit');
  audio.sfx('splouch');
  const ok = await G.ui.busy(2200, 'Chytáš');
  G.lock = false;
  G.me.play('idle');
  if (!ok || G.mode !== 'volno') return;
  G.pass(60, { rest: true });
  pouzij('ryby');
  const v = ['dalny', 'povolzi', 'pobalti', 'jih', 'vsibir', 'jakut'].includes(krajS().id) ? 20 : 0,
    rano = hour() < 9 || hour() > 18 ? 12 : 0,
    p = 42 + v + rano + S.a.ste * 3 - (obdobi() === 0 ? 8 : 0) - dnes('ryby') * 6;
  cvic('var', 18, 'ryby');
  if (R() * 100 < p) {
    const n = R.ch(0.25) ? 2 : 1;
    add(S.inv, mk('ryba', n));
    if (v && R.ch(0.03)) add(S.inv, mk('kaviar', 1));
    G.ui.float(G.me.head, '+' + n + ' ryba', '#f0dca0');
    audio.sfx('loot');
    G.xp(6);
  } else {
    const x = R.w({ nic: 60, holinky: 6, srot: 16, klice: 6, sklo: 8, medaile: 3, lano: 5 });
    if (x === 'nic') return void G.ui.toast(R.pick(['Neberou', 'Utrhla se', 'Jen zima']), 'ryby');
    add(S.inv, mk(x, 1));
    G.ui.toast('Vytáhl' + (S.zena ? 'a' : '') + ' jsi: ' + it(x).cs, 'ryby');
  }
}
/** Kdo hráče viděl krást nebo byl okraden. */
export function pomluva(G: Hra, n: number, t = 'Mluví se o tobě') {
  const k = 'm:' + obecM(S.city);
  S.pov[k] = clamp((S.pov[k] || 0) - n, -100, 100);
  if (n >= 3) G.ui.toast(t, 'people', -1);
}
export { um, dayN };
