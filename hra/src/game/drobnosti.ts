// Drobnosti, které něco otevřou: noviny, dopisy, kazety, mapy, fotky, ryby. Každá vede k něčemu dalšímu.
import { chceFotku, vyfoceno } from './moc';
import { uPohledu } from './pohlednice';
import { jeVlak, kMestu, obecM, odVlaku, vodaMista, type DruhVody } from '../data/mista';
import type { Hra } from './base';
import { S, St, Job, add, mk, it, stat, dnes, pouzij, um, clamp, krajS, hour, obdobi, mod, dayN, temp, kapsa } from '../core/state';
import { popisJob } from './adresa';
import { R } from '../core/rng';
import { KRAJE, KRAJ } from '../data/kraje';
import { odmena } from './nastenka';
import { MESTO, vodaMesta } from '../data/cities';
import { audio } from '../audio/audio';
import { obytny, jeDum, jmenoDomu } from '../world/domy';
import type { Bld } from '../world/panelak';
import type { MrtvaVoda } from '../world/estate';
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
export function dopis(
  G: Hra,
  k = G.volnyByt(),
  /** přivezl ho odjinud: platí se víc */ zdaleka = false,
  /** zprávu napíše ten, kdo ho doručuje */ tise = zdaleka
): boolean {
  if (!k) return false;
  const r = odmena(zdaleka ? R.f(32, 56) : R.f(18, 34), '', 0);
  // k tomu někdy něco na památku
  if (R.ch(zdaleka ? 0.55 : 0.35)) add(r, mk(R.pick(['hodinky', 'kazeta', 'medaile', 'mapa', 'deska', 'kompas']), 1));
  const j: Job = { id: 'd' + Math.floor(R() * 1e9), k: 'byt', i: 'dopis', n: 1, h: 0, r, on: true, key: k };
  (G.c.board ||= []).push(j);
  G.adresat(k);
  popisJob(G, j);
  if (!tise) G.ui.toast(`Dopis pro: ${j.kdo || 'neznámé jméno'} · ${j.kde}`, 'dopis', 1);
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
/** Kolik je k domu od hráče: měří se ke zdi, ne ke středu, a dům za zády je „dál“. */
const kDomu = (G: Hra, b: Bld): number => {
  const [w, h] = b.dir ? [b.D, b.L] : [b.L, b.D],
    dx = clamp(G.me.px, b.x, b.x + w) - G.me.px,
    dz = clamp(G.me.pz, b.z, b.z + h) - G.me.pz,
    d = Math.hypot(dx, dz);
  return d * (d < 0.01 || (dx * Math.sin(G.me.tr) + dz * Math.cos(G.me.tr)) / d > 0.35 ? 1 : 3);
};
/** Co je v hledáčku a k čemu ta fotka bude. Říká to předem a spoušť podle toho cvakne. */
export function vHledacku(G: Hra): { jm: string; klic: string; alb: string; zvl: boolean; c: number; komu: string | null } | null {
  if (G.floor) return null;
  const [d, b] = G.city.blds.map(b => [kDomu(G, b), b] as const).sort((p, q) => p[0] - q[0])[0] || [99];
  if (!b || d > 26) return null;
  const zvl = !obytny(b) && !jeDum(b),
    klic = S.city + ':' + b.id,
    // úřad nebo kino si redakce vezme každé, obyčejný dům z města jen jeden
    alb = zvl ? klic : S.city + ':dum';
  return {
    jm: jmenoDomu(b),
    klic,
    alb,
    zvl,
    c: (S.album || []).includes(alb) ? 0 : Math.round((zvl ? 14 : 5) * (1 + mod('trade') / 50) + G.c.danger * 2),
    komu: chceFotku(klic)
  };
}
/** Fotka domu, před kterým hráč stojí. V albu jsou jen pohlednice. Vrátí, jestli za ni padl film. */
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
  const B = vHledacku(G);
  // fotka, o kterou nikdo nestojí, film nestojí
  if (!B || (!B.c && !B.komu)) {
    G.ui.toast(B ? (B.zvl ? 'Tohle už redakce má' : 'Dům odsud už redakce má') : 'Není co fotit', 'foto');
    return false;
  }
  G.e.flash = 0.9;
  audio.sfx('foto');
  G.pass(5);
  // koho to s foťákem v ruce složilo, ten nic neposlal: film i místo v redakci mu zůstanou
  if (G.poSmrti()) return false;
  if (B.c) {
    A.push(B.alb);
    kapsa(B.c);
  }
  G.xp(!B.c ? 6 : B.zvl ? 30 : 12);
  vyfoceno(B.klic);
  stat('fotky');
  G.ui.toast(B.jm + ': ' + [B.c && `redakce dala ${B.c} ₽`, B.komu && `počítá se pro ${B.komu}`].filter(Boolean).join(', '), 'foto', 1);
  return true;
}
/** Jak daleko je nejbližší voda (řeka, přístav, moře). */
export const kVode = (G: Hra) =>
  Math.min(1e9, ...(G.city.voda || []).map(([a, b, c, d]) => Math.hypot(Math.max(a - G.me.x, 0, G.me.x - c), Math.max(b - G.me.z, 0, G.me.z - d))));
/** Voda, u které hráč stojí, když v ní nic nežije: kaluž, bazén, solné pole. */
export function mrtvaVoda(G: Hra): MrtvaVoda | undefined {
  const d = (v: readonly (number | string)[]) => Math.hypot(Math.max(+v[0] - G.me.x, 0, G.me.x - +v[2]), Math.max(+v[1] - G.me.z, 0, G.me.z - +v[3])),
    [m] = [...(G.city.mrtva || [])].sort((a, b) => d(a) - d(b));
  return m && d(m) <= kVode(G) + 0.01 ? m[4] : undefined;
}
/** Jaká voda je hráči na dosah: odtud ví pití i udice, co to je. V zimě pod ledem žádná. */
export function vodaU(G: Hra): DruhVody | undefined {
  const E = G.city,
    m = G.me,
    q = (E.voda || []).find(q => m.px > q[0] - 4 && m.px < q[2] + 4 && m.pz > q[1] - 4 && m.pz < q[3] + 4);
  if (!q || E.led) return undefined;
  // široká voda od kraje mapy až dolů je to, u čeho město leží; uprostřed města teče řeka
  return (
    E.mrtva?.find(v => v[0] === q[0] && v[1] === q[1] && v[2] === q[2] && v[3] === q[3])?.[4] ||
    vodaMista(S.city) ||
    (q[0] <= 0 && q[3] >= E.h - 1 ? vodaMesta(kMestu(S.city)) : 'reka')
  );
}
/** Co se vytáhne z vody bez ryb. Hráč to ví dřív, než hodí: ryby tu nejsou a trvá to jen chvíli. */
const ZE_DNA: Record<MrtvaVoda, { t: string; co: Record<string, number>; mince?: number }> = {
  kaluz: { t: 'V kaluži ryby nejsou. Na dně něco leží', co: { nic: 45, holinky: 14, srot: 30, lano: 6, klice: 5 } },
  bazen: { t: 'V bazénu ryby nejsou. Na dně se něco leskne', co: { nic: 40, klice: 6, sklo: 8 }, mince: 46 },
  sul: { t: 'V soli ryby nežijí. Háček drhne o dno', co: { nic: 34, sul: 40, srot: 16, lano: 6 } }
};
async function zeDna(G: Hra, m: MrtvaVoda) {
  const Z = ZE_DNA[m];
  G.ui.toast(Z.t, 'ryby');
  G.lock = true;
  G.me.play('sit');
  audio.sfx('splouch');
  const ok = await G.ui.busy(2200, 'Taháš háček po dně');
  G.lock = false;
  G.me.play('idle');
  if (!ok || G.mode !== 'volno') return;
  G.pass(20, { rest: true });
  if (G.poSmrti()) return;
  pouzij('ryby');
  const x: string = R.w({ ...Z.co, ...(Z.mince ? { mince: Z.mince } : {}) } as Record<string, number>);
  if (x === 'nic') return void G.ui.toast('Jen bahno', 'ryby');
  if (x === 'mince') {
    const n = R.int(1, 3);
    kapsa(n);
    G.ui.float(G.me.head, `+${n} ₽`, '#ffd86a');
    return void audio.sfx('loot');
  }
  add(S.inv, mk(x, 1));
  audio.sfx('loot');
  G.ui.toast('Vytáhl' + (S.zena ? 'a' : '') + ' jsi: ' + it(x).cs, 'ryby');
}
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
  const m = mrtvaVoda(G);
  if (m) return zeDna(G, m);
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
