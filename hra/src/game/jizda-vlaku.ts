// Nastoupit, jet a vystoupit: vlak je po celou cestu domov, ve kterém se dá spát, vařit i bojovat.
import type { Hra } from './base';
import type { P2 } from '../world/level';
import { S, clamp, dayN, stat } from '../core/state';
import { cvic } from './vyvoj';
import type { JizdaV } from '../core/state';
import { R } from '../core/rng';
import { audio } from '../audio/audio';
import { kMestu, misto, odVlaku } from '../data/mista';
import type { Auto } from './obchod';
import { jedeVlak, maVagon, nejdeNastoupit, vlakJa, vlakU, zastavka } from './souprava';
import { tikObraz, vlakVen } from './vlak-obraz';
import { zapisTok } from './dvory';
import { druzinaSem } from './parta';
import { zacatek } from '../data/vagony';
import { VLAK_X, VLAK_Z } from '../world/souprava';
import { dorazil, dozen, nocNaCeste, nove } from './cestuj';
import { odjelH, prijelH } from './hlasy';
import { kmM, odjezdi, opraveno, planCesty, spalPalivo, vrakyTu } from './doprava';
import type { Cesta } from './doprava';
import { hotovyUsek, klicTrati, rekniDepo, zaplatUsek } from './koleje';
import { naCeste, vyber } from './rezie';
import { porucha, prepadeni } from './prepad';
import { uOdstavne } from './nadrazi';
import { kolik } from '../ui/cesta';
import { lista } from '../ui/vlak';
import { ukazSoupravu, venku, zpatkyDovnitr } from './vlak-pohled';

/** Nastoupí do vlaku, který stojí ve městě. Město zůstane, jak bylo. */
export function nastup(G: Hra, a: Auto, pak?: () => void): boolean {
  if (nejdeNastoupit(a) || a.kde !== S.city || G.lock) return false;
  const mesto = S.city;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.7 });
  G.fade(() => {
    G.lock = false;
    const c = G.c;
    if (!G.floor) G.packSeen();
    zapisTok(G);
    c.left = S.t;
    c.sklad = S.store;
    S.vlak = { a: a.id };
    vlakU(a, mesto);
    S.kde = undefined;
    G.load();
    dovnitr(G);
    stat('vevlaku');
    G.save();
    pak?.();
  });
  return true;
}
/** Z můstku rovnou ke kamnům, parta s ním. */
function dovnitr(G: Hra) {
  const x = VLAK_X + zacatek(0) + 4,
    z = VLAK_Z + 2;
  if (!G.floor || !G.lvl.free(x, z)) return;
  G.me.at(x, z, G.floor.y);
  G.me.face(x + 1, z + 1);
  druzinaSem(G as any);
  G.look2();
  G.e.snap(G.me.px, 0.6, G.me.pz);
}
/** Kde se u vlaku stojí: kousek od jeho lokomotivy. */
function uVlaku(G: Hra, a: Auto): { p: P2; ry: number } | null {
  const v = G.vozy?.L.get(a.id),
    L = G.city.lvl;
  if (v)
    for (let r = 2; r < 9; r++)
      for (let k = 0; k < 24; k++) {
        const u = (k / 24) * Math.PI * 2 + 0.8,
          p: P2 = [Math.round(v.x + Math.cos(u) * r), Math.round(v.z + Math.sin(u) * r)];
        if (L.in(...p) && L.free(...p)) return { p, ry: Math.atan2(v.x - p[0], v.z - p[1]) + Math.PI };
      }
  return uOdstavne(G.city);
}
/** Vystoupí tam, kde vlak stojí. Za jízdy to nejde. */
export function vystup(G: Hra): boolean {
  const a = vlakJa();
  if (!a || G.lock) return false;
  if (S.vlak!.j) {
    G.ui.toast('Vlak jede. Vystoupíš, až zastaví', 'train');
    return false;
  }
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.7 });
  G.fade(() => {
    G.lock = false;
    naPeron(G, a);
  });
  return true;
}
function naPeron(G: Hra, a: Auto) {
  const mesto = odVlaku(S.city),
    { km = 0 } = S.vlak!,
    nov = !S.cities[mesto],
    od = S.vlak!.od || mesto;
  delete S.cities[S.city];
  S.vlak = undefined;
  if (nov) S.cities[mesto] = nove(mesto);
  S.city = mesto;
  if (km) prijelH();
  const n = S.cities[mesto];
  S.store = n.sklad || [];
  delete n.sklad;
  S.kde = undefined;
  G.load();
  vrakyTu();
  const p = uVlaku(G, a);
  if (p) G.naUlici(p.p, p.ry);
  if (km) dorazil(G, { km, auto: a }, od, dayN(), nov);
  else {
    const N = dozen(G);
    if (N.length) G.ui.news(N, 'Mezitím');
  }
  G.save();
}
/** Kolik herních minut uběhne za vteřinu, když vlak jede. */
export const TEMPO = [2, 8, 30];
export const tempo = () => TEMPO[S.vlak?.tempo ?? 1];
/** Co se cestou stane a kdy. Kdo vlak přepadne, čeká na tmu, pokud se nějaká cestou naskytne. */
function udalosti(c: Cesta): [number, string][] {
  const [max, n] = kolik(c),
    L: string[] = [],
    noc = nocNaCeste(c.den);
  if (R.ch(c.neb / 100)) L.push('prepad');
  if (c.por && R.ch(c.por / 100)) L.push('porucha');
  L.length = Math.min(L.length, max);
  while (L.length < n) L.push('pribeh');
  R.shuf(L);
  const o = L.map((t, i): [number, string] => {
    const k = clamp((i + R.f(0.25, 0.85)) / L.length, 0.12, 0.9);
    return [t === 'prepad' && noc >= 0 ? noc + R.f(0, 0.04) : k, t];
  }).sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < o.length; i++) o[i][0] = Math.min(0.95, Math.max(o[i][0], o[i - 1][0] + 0.07));
  return o;
}
/** Vlak se rozjede i s hráčem uvnitř. Vrátí 'ok', nebo proč to nejde. */
export function rozjed(G: Hra, c: Cesta): string {
  const a = vlakJa();
  if (!a || c.auto !== a) return 'Nejsi ve vlaku';
  if (S.vlak!.j) return 'Vlak už jede';
  if (c.ne) return c.ne;
  if (c.pal && c.pal[2] < c.pal[1]) return 'Málo paliva';
  const od = odVlaku(S.city);
  for (const [x, y] of c.oprava?.U || []) {
    if (!opraveno(x, y)) zaplatUsek(x, y);
    G.vzkazy.push(hotovyUsek(klicTrati(x, y)), ...rekniDepo(klicTrati(x, y)));
    G.xp(90);
    cvic('mec', 60, 'trat');
  }
  if (c.pal) spalPalivo(c.pal[0], c.pal[1], a);
  odjezdi(c, od);
  stat('km', c.km);
  // hlasy města zůstanou za vlakem
  if (!S.vlak!.km) odjelH();
  S.vlak!.od ||= od;
  S.vlak!.j = {
    od,
    kam: c.kam,
    t0: S.t,
    t1: S.t + Math.max(10, Math.round(c.den * 1440)),
    km: c.km,
    pres: c.pres && c.pres.length > 1 ? c.pres : [od, c.kam],
    ud: udalosti(c)
  };
  audio.sfx('houkani', { vol: 0.5 });
  audio.sfx('steam', { vol: 0.3 });
  G.ui.hud();
  G.save();
  ukazSoupravu(G as any);
  return 'ok';
}
/** Kde na trati zrovna je: 0 na začátku, 1 v cíli. */
export const kdeJede = (j: JizdaV) => clamp((S.t - j.t0) / Math.max(1, j.t1 - j.t0), 0, 1);
/** U kterého města po cestě je vlak nejblíž. */
function nejbliz(j: JizdaV): string {
  const D = j.pres.slice(1).map((m, i) => kmM(j.pres[i], m)),
    L = D.reduce((a, b) => a + b, 0) || 1;
  let x = kdeJede(j) * L;
  for (let i = 0; i < D.length; i++) {
    if (x <= D[i]) return x < D[i] / 2 ? j.pres[i] : j.pres[i + 1];
    x -= D[i];
  }
  return j.kam;
}
/** Kde se objeví ten, kdo do vlaku vleze: mezi vagony, pár kroků od hráče a na očích. */
export function nalodeni(G: Hra, n: number): P2[] {
  const m = G.me,
    L: [P2, number][] = [];
  for (let x = m.x - 11; x <= m.x + 11; x++)
    for (let z = m.z - 4; z <= m.z + 4; z++) {
      const d = Math.abs(x - m.x);
      if (d < 3 || !G.lvl.in(x, z) || !G.lvl.free(x, z) || G.occu(x, z) || !G.lvl.los([m.x, m.z], [x, z])) continue;
      // co nejdál od hráče a z obou stran
      L.push([[x, z], -d + (x < m.x ? 0.5 : 0) + R.f(0, 0.4)]);
    }
  L.sort((a, b) => a[1] - b[1]);
  const o: P2[] = [];
  for (const [p] of L) if (o.length < n && !o.some(q => q[0] === p[0] && q[1] === p[1])) o.push(p);
  return o;
}
let zbyva = 0,
  /** právě se řeší, co vlak zastavilo */ resi = false,
  mesto = '';
async function zastav(G: Hra, a: Auto, j: JizdaV) {
  resi = true;
  const [, typ] = j.ud.shift()!;
  try {
    const c = planCesty(G, j.kam, a, j.od, false);
    naCeste(c);
    if (typ === 'prepad') {
      audio.sfx('horn', { vol: 0.4 });
      if (maVagon('radio', a)) G.ui.toast('Vysílačka je slyšela dřív, než přišli', 'radio', 1);
    }
    const v = typ === 'prepad' ? prepadeni(G, c) : typ === 'porucha' ? porucha(G, c) : vyber(G, 'cesta');
    if (v) await G.ui.situace(v as any, 'cesta');
    G.ui.hud();
  } finally {
    naCeste(null);
    resi = false;
  }
  G.save();
}
/** Vlak zastavil v cíli. */
function dojel(G: Hra, a: Auto, j: JizdaV) {
  const V = S.vlak!,
    usek = [kMestu(j.od), kMestu(j.kam)].sort();
  a.kde = j.kam;
  V.km = (V.km || 0) + j.km;
  delete V.j;
  if (usek[0] !== usek[1] && !(S.pout ||= []).includes(usek.join('|'))) S.pout.push(usek.join('|'));
  vlakU(a, j.kam);
  mesto = '';
  audio.sfx('steam', { vol: 0.4 });
  G.ui.banner(misto(j.kam)!.cs, 'Vlak stojí ve stanici');
  G.ui.hud();
  G.save();
}
/** Každý snímek: vlak jede, čas běží. */
export function tikVlak(G: Hra, dt: number) {
  const j = jedeVlak(),
    a = vlakJa(),
    V = vlakVen();
  if (!j || !a) {
    lista(G, null);
    return tikObraz(G, dt, 0);
  }
  const k = kdeJede(j),
    u = j.ud[0],
    /** hráč je volný, nic se nečte ani neřeší */ volno = G.mode === 'volno' && !G.lock && !G.ui.cur && !resi && !G.ui.zar?.on,
    boj = G.mode === 'boj' || !!G.F || G.hrozi() != null,
    stoji = resi || boj || (!!u && k >= u[0]);
  // kdo se dívá zvenku, vrátí se dovnitř dřív, než se něco stane
  if (venku() && (stoji || k >= 1)) zpatkyDovnitr();
  if (k >= 1 && !stoji && V) {
    // nástupiště se blíží: dojede k němu a zastaví přesně
    if (V.cil == null) {
      V.nastupiste(95);
      audio.sfx('brzdy', { vol: 0.4 });
    }
    tikObraz(G, dt, 1);
    lista(G, j);
    if (volno && V.v < 0.02 && V.cil != null && V.cil - V.s < 0.5) {
      V.cil = null;
      dojel(G, a, j);
    }
    return;
  }
  tikObraz(G, dt, stoji ? 0 : 1);
  if (u && k >= u[0] && volno && !boj && (V?.v ?? 0) < 0.25) void zastav(G, a, j);
  else if (volno && !stoji && (V?.v ?? 9) > 4) {
    zbyva += Math.min(dt, 0.1) * tempo();
    // po minutách, ale nikdy přes to, co vlak zastaví, ani přes cíl
    const kroku = Math.min(zbyva, Math.max(0.01, (u ? j.t0 + (j.t1 - j.t0) * u[0] : j.t1) - S.t + 0.01));
    if (zbyva >= 0.25) {
      zbyva = 0;
      G.pass(kroku, { flow: true });
    }
    const m = nejbliz(j);
    if (m !== mesto) {
      mesto = m;
      if (odVlaku(S.city) !== m) vlakU(a, m);
      V?.zmenKraj(misto(m)!.kraj);
    }
  }
  lista(G, j);
}
/** Dojede rovnou k příští zastávce: hráč si lehne, nebo čeká u okna. */
export function dojed(G: Hra) {
  const j = jedeVlak();
  if (!j || G.lock || G.mode !== 'volno' || resi) return;
  const h = ((zastavka() || j.t1) - S.t) / 60;
  if (h <= 0.02) return;
  G.lock = true;
  G.fade(() => {
    G.lock = false;
    const [n, proc] = G.pockej(h);
    if (proc && kdeJede(j) < 1 && !(j.ud[0] && kdeJede(j) >= j.ud[0][0])) G.ui.toast(proc[0].toUpperCase() + proc.slice(1), 'clock', -1);
    void n;
    const m = nejbliz(j),
      a = vlakJa()!;
    if (odVlaku(S.city) !== m) vlakU(a, m);
    G.look2();
    G.ui.hud();
  });
}
