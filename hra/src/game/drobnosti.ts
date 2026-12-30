// Drobnosti, které něco otevřou: noviny, dopisy, kazety, mapy, fotky, ryby. Každá vede k něčemu dalšímu.
import { vyfoceno } from './moc';
import { uPohledu } from './pohlednice';
import { jeVlak, obecM, odVlaku } from '../data/mista';
import type { Hra } from './base';
import { S, St, Job, add, mk, it, stat, dnes, pouzij, um, clamp, krajS, hour, obdobi, mod, dayN, temp, kapsa } from '../core/state';
import { popisJob } from './adresa';
import { R } from '../core/rng';
import { KRAJE, KRAJ } from '../data/kraje';
import { odmena } from './nastenka';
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
  const t = G.dejTip();
  if (!t) return void G.ui.toast('Samé staré zprávy', 'dopis');
  G.ui.toast('V inzerci: ' + t[0].toLowerCase() + t.slice(1), 'crate', 1);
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
  G.hrajKazetu(k);
  return true;
}
/** Cizí dopis: má adresu. Kdo ho donese, dostane víc než poštovné. */
export function dopis(G: Hra, k = G.volnyByt()): boolean {
  if (!k) return false;
  const r = odmena(R.f(18, 34), '', 0);
  // k tomu někdy něco na památku
  if (R.ch(0.35)) add(r, mk(R.pick(['hodinky', 'kazeta', 'medaile', 'mapa', 'deska', 'kompas']), 1));
  const j: Job = { id: 'd' + Math.floor(R() * 1e9), k: 'byt', i: 'dopis', n: 1, h: 0, r, on: true, key: k };
  (G.c.board ||= []).push(j);
  G.adresat(k);
  popisJob(G, j);
  G.ui.toast(`Dopis pro: ${j.kdo || 'neznámé jméno'} · ${j.kde}`, 'dopis', 1);
  G.ui.hud();
  return true;
}
export function mapaKraje(G: Hra) {
  const k = krajS().id,
    M = (S.mapy ||= []);
  // ve vlaku mapa ukazuje město u nástupiště: odkryje se, až do něj hráč vystoupí
  const venku = jeVlak(S.city) && S.cities[odVlaku(S.city)];
  if (venku) venku.mapa = 1;
  else {
    G.view.reveal(G.me.x, G.me.z, 400);
    G.packSeen();
  }
  if (!M.includes(k)) {
    M.push(k);
    G.xp(30);
  }
  const z = prozrad(S.city.split(/[~#]/)[0], kmM);
  if (z) setTimeout(() => G.ui.banner('Není na mapě', MESTO[z].cs), 1200);
  G.ui.toast('Znáš ' + krajS().cs + ' o něco líp', 'map', 1);
  G.look2();
}
/** Fotka domu: každé místo jednou, redakce platí. V albu jsou jen pohlednice. Vrátí, jestli za ni padl film. */
export function vyfot(G: Hra): boolean {
  const A = (S.album ||= []),
    q = uPohledu(G);
  // na místě z pohlednice cvakne ta pravá fotka a film zůstane
  if (q?.tady) {
    G.ui.pohled(q.p.id);
    return false;
  }
  if (G.floor) {
    G.ui.toast('Uvnitř je málo světla', 'foto', -1);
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
  // koho to s foťákem v ruce složilo, ten nic neposlal: film i místo v redakci mu zůstanou
  if (G.poSmrti()) return false;
  if (!B || A.includes(k)) {
    G.ui.toast(B ? 'Tohle už redakce má' : 'Není co fotit', 'foto');
    return false;
  }
  A.push(k);
  const c = Math.round((zvl ? 14 : 5) * (1 + mod('trade') / 200) + G.c.danger * 2);
  kapsa(c);
  G.xp(zvl ? 30 : 12);
  vyfoceno(k);
  stat('fotky');
  G.ui.toast(((zvl && jmenoDomu(B.b)) || MESTO[S.city.split(/[~#]/)[0]]?.cs || 'Sídliště') + ': fotku vzala redakce, +' + c + ' ₽', 'foto', 1);
  return true;
}
/** Jak daleko je nejbližší voda (řeka, přístav, moře). */
export const kVode = (G: Hra) =>
  Math.min(1e9, ...(G.city.voda || []).map(([a, b, c, d]) => Math.hypot(Math.max(a - G.me.x, 0, G.me.x - c), Math.max(b - G.me.z, 0, G.me.z - d))));
/** Proč se tu teď chytat nedá; '' = dá. Ptá se napřed, ať udice kvůli odmítnutí nikam neputuje. */
export function nechyta(G: Hra): string {
  if (G.floor) return 'Tady nic neplave';
  const k = kVode(G);
  if (k > 5) return k < 1e3 ? 'Tady nic neplave. K vodě je to asi ' + Math.ceil((k * 0.42) / 5) * 5 + ' min' : 'V tomhle městě není řeka ani moře';
  return dnes('ryby') > 3 ? 'Dnes už neberou' : '';
}
/** Chytání: hodina na mrazu, výsledek nejistý. V zimě v díře v ledu, kde je voda blízko, berou víc. */
export async function ryby(G: Hra) {
  const ne = nechyta(G);
  if (ne) return void G.ui.toast(ne, 'ryby', -1);
  G.lock = true;
  G.me.play('sit');
  audio.sfx('splouch');
  const ok = await G.ui.busy(2200, 'Chytáš');
  G.lock = false;
  G.me.play('idle');
  if (!ok || G.mode !== 'volno') return;
  G.pass(60, { rest: true });
  // koho to u vody složilo, ten už nic nevytáhne
  if (G.poSmrti()) return;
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
    if (x === 'nic') return void G.ui.toast(R.pick(['Neberou', 'Utrhla se', temp() < 4 ? 'Jen zima' : 'Jen komáři']), 'ryby');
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
