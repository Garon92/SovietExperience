// Co jde dělat u věcí v cizím domě: vykoupat se v lázních, zalézt do stanu, sednout si v sále. Doma a ve vlaku má každá věc svou nabídku.
import { audio } from '../audio/audio';
import { clamp, cityS, dnes, maxHp, pouzij, S, sviti } from '../core/state';
import type { Put } from '../world/interior';
import { bod, zacni } from './cinnost';
import type { Game } from './game';
import { coVeSkleniku } from './paluba';
import { kdeSedi } from './provoz';
import { odVlaku } from '../data/mista';
import { jedeVlak, naVlaku, vlakJa } from './souprava';
import { cizi } from './spolucestujici';
import { dejUc, zrusUc } from './ucinky';
import { zvenku } from './vlak-pohled';

type Hra = Game;
export interface UVeci {
  i: number;
  p: Put;
  cs: string;
  ic: string;
  /** jde to teď? */ jde: boolean;
  f: (G: Hra) => void;
}
/** Koupel v sanatoriu: teplá voda teče, jen když město svítí. Jednou denně, stejně jako v podzemních lázních. */
function vykoupat(G: Hra) {
  if (G.lock || dnes('lazen')) return;
  if (!sviti()) return void G.ui.toast('Voda je ledová. Teplá poteče, až bude město svítit', 'water', -1);
  G.lock = true;
  audio.sfx('steam', { vol: 0.6 });
  G.fade(() => {
    G.lock = false;
    pouzij('lazen');
    G.pass(30, { rest: true });
    if (G.poSmrti()) return;
    S.warm = 100;
    S.nrg = clamp(S.nrg + 20, 0, 100);
    S.hp = Math.min(maxHp(), S.hp + maxHp() * 0.25);
    S.rad = clamp(S.rad - 12, 0, 100);
    zrusUc('nachlaz');
    dejUc('cisty', 1200);
    audio.sfx('splouch', { vol: 0.6 });
    G.ui.toast('Poprvé po letech teplá voda po krk', 'bubliny', 2);
    G.ui.hud();
    G.save();
  });
}
/** Kam až stan zahřeje: na plné teplo je potřeba oheň. */
const STAN_DO = 70;
async function doStanu(G: Hra, p: Put) {
  if (G.lock) return;
  if (S.warm >= STAN_DO) return void G.ui.toast('Zima ti není', 'fire', -1);
  G.lock = true;
  G.me.play('sit');
  audio.sfx('breath');
  const ok = await G.ui.busy(1500, 'Dýchám si na ruce');
  G.lock = false;
  G.me.play('idle');
  if (ok === false || G.mode !== 'volno') return;
  const w = S.warm;
  G.pass(20, { rest: true });
  if (G.poSmrti()) return;
  (cityS().uveci ||= {})[klic(G, p)] = S.t + 360;
  S.warm = clamp(Math.max(S.warm, w) + 24, 0, STAN_DO);
  G.ui.hud();
  G.save();
}
/** Volná sedadla v řadě, nejbližší první. */
const volneVRade = (G: Hra, p: Put) => {
  const S0 = kdeSedi(G as never);
  return [-1.12, -0.56, 0, 0.56, 1.12]
    .map(o => [o, ...bod(p, o, 0.1)] as [number, number, number])
    .filter(
      q => !S0.some(s => Math.hypot(s[0] - q[1], s[1] - q[2]) < 0.4) && !G.units.some(u => u !== G.me && Math.hypot(u.px - q[1], u.pz - q[2]) < 0.5)
    )
    .sort((a, b) => Math.hypot(a[1] - G.me.px, a[2] - G.me.pz) - Math.hypot(b[1] - G.me.px, b[2] - G.me.pz));
};
/** Posadit se do sálu: chvíli klid, dokud jsou nohy unavené. */
function doRady(G: Hra, p: Put) {
  if (G.lock) return;
  const x = volneVRade(G, p)[0];
  if (!x) return void G.ui.toast('Řada je plná', 'nrg', -1);
  return sedni(G, p, x, 'Sedím a koukám');
}
const vVelitelskem = (G: Hra, p: Put) => naVlaku() && (G.floor!.rooms[p.room].type as string) === 'w_velitel';
/** Periskop velitelského vozu: za jízdy pohled na celou soupravu, ve stanici se rozhlédne po okolí a při vystoupení je na plánu města. */
function periskop(G: Hra) {
  if (G.lock) return;
  if (jedeVlak()) return void zvenku(G as never);
  const m = odVlaku(S.city);
  if (S.vlak!.rozh === m) return void G.ui.toast('Okolí nádraží už znáš', 'eye');
  G.pass(5);
  if (G.poSmrti()) return;
  audio.sfx('clank', { vol: 0.35 });
  S.vlak!.rozh = m;
  G.ui.toast('Okolí nádraží máš na plánu města', 'eye', 1);
  G.save();
}
async function sedni(G: Hra, p: Put, x: [number, number, number], rika: string) {
  if (G.lock) return;
  const me = G.me,
    zpet: [number, number] = [me.x, me.z];
  G.lock = true;
  zacni(me, 'sit', p.ry, x[1], x[2]);
  const ok = await G.ui.busy(2600, rika);
  G.lock = false;
  me.cin = undefined;
  me.at(...zpet);
  me.play('idle');
  if (ok === false || G.mode !== 'volno') return;
  G.pass(20, { rest: true });
  if (G.poSmrti()) return;
  S.nrg = clamp(S.nrg + 6, 0, 100);
  (cityS().uveci ||= {})[klic(G, p)] = S.t + 144;
  G.ui.hud();
  G.save();
}
const klic = (G: Hra, p: Put) => `${G.floor!.lvl.id}/${Math.round(p.x * 2)},${Math.round(p.z * 2)}`;
/** `min` a `t` čte popisek: jak dlouho to trvá a k čemu to je. */
const CO: Record<
  string,
  {
    cs: string;
    ic: string;
    min: number;
    /** jen v pojízdném domově: v domech se nehledá */ vlak?: 1;
    t: string;
    kdy?: () => boolean;
    misto?: (G: Hra, p: Put) => boolean;
    jde?: () => boolean;
    f: (G: Hra, p: Put) => void;
  }
> = {
  vana_lecebna: {
    cs: 'Vykoupat se',
    ic: 'water',
    min: 30,
    t: 'Teplá voda zahřeje, odpočineš si a spravíš zdraví. Jednou denně.',
    kdy: () => !dnes('lazen'),
    jde: sviti,
    f: vykoupat
  },
  stan_pokoj: { cs: 'Zahřát se ve stanu', ic: 'fire', min: 20, t: 'Pod plachtou se zahřeješ i bez ohně.', kdy: () => S.warm < STAN_DO, f: doStanu },
  sedadla: {
    cs: 'Posadit se',
    ic: 'nrg',
    min: 20,
    t: 'Nohy si odpočinou.',
    kdy: () => S.nrg < 75,
    misto: (G, p) => volneVRade(G, p).length > 0,
    f: doRady
  },
  // křesla v salonním voze: sednout si a koukat z okna
  kreslo: {
    cs: 'Posadit se',
    ic: 'nrg',
    min: 20,
    vlak: 1,
    t: 'Nohy si odpočinou a za oknem ubíhá krajina.',
    kdy: () => S.nrg < 75,
    misto: (G, p) => naVlaku() && (G.floor!.rooms[p.room].type as string) === 'w_salon' && !cizi(p),
    f: (G, p) => sedni(G, p, [0, p.x, p.z], jedeVlak() ? 'Koukám z okna' : 'Sedím a odpočívám')
  },
  salovy_pocitac: {
    cs: 'Trasa vlaku',
    ic: 'map',
    min: 0,
    vlak: 1,
    t: 'Na pultu je vidět, kam vlak jede a kudy.',
    misto: vVelitelskem,
    f: G => G.ui.map('zeme', vlakJa()?.dal?.kam || jedeVlak()?.kam)
  },
  periskop: {
    cs: 'Rozhlédnout se',
    ic: 'eye',
    min: 5,
    vlak: 1,
    t: 'Za jízdy uvidíš celý vlak zvenku. Když stojí, přibude na plánu města okolí nádraží.',
    misto: vVelitelskem,
    f: periskop
  },
  bedna_sklizne: {
    cs: 'Sklizeň',
    ic: 'plant',
    min: 0,
    vlak: 1,
    t: 'Ráno je tu, co přes noc dozrálo: něco k snídani, zbytek do nákladu.',
    misto: () => naVlaku(),
    f: G => G.ui.toast(coVeSkleniku(), 'plant', 1)
  }
};
export const U_VECI = Object.keys(CO);
/** Co se dá dělat u věcí v domech, bez toho, co je jen ve vlaku. */
export const V_DOMECH = U_VECI.filter(k => !CO[k].vlak);
/** Popisek ke značce u věci. */
export const popisUVeci = (k: string) => CO[k] as { cs: string; min: number; t: string; jde?: () => boolean } | undefined;
/** Nabídka kolem hráče: od každého druhu jen to nejbližší, co je vidět a není rozbité. */
export function uVeciTu(G: Hra, r = 6): UVeci[] {
  const F = G.floor;
  if (!F || (G.isHome() && !naVlaku())) return [];
  const o = new Map<string, [number, UVeci]>();
  F.puts.forEach((p, i) => {
    const D = CO[p.k as string];
    if (!D || p.broken || !G.visRooms.has(p.room) || D.kdy?.() === false || D.misto?.(G, p) === false) return;
    const d = Math.hypot(p.x - G.me.px, p.z - G.me.pz),
      z = o.get(p.k as string);
    if (d > r || (z && z[0] <= d) || (G.c.uveci?.[klic(G, p)] || 0) > S.t) return;
    o.set(p.k as string, [d, { i, p, cs: D.cs, ic: D.ic, jde: D.jde?.() ?? true, f: G => D.f(G, p) }]);
  });
  return [...o.values()].map(q => q[1]);
}
