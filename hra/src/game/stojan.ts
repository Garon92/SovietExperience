// Vlak, který stojí na trati: svítí, kouří a je slyšet. Čím déle stojí, tím spíš po kolejích někdo přijde.
import type { Hra } from './base';
import { S, clamp, hour, pan } from '../core/state';
import { R } from '../core/rng';
import { audio } from '../audio/audio';
import { odVlaku } from '../data/mista';
import { naUseku, opravenaZ, zastM } from './zastavky';
import { panD } from './pani';
import { naVlaku, vlakJa } from './souprava';
import { kolikV } from './sila-vlaku';
import { mn } from '../core/rod';
import type { P2 } from '../world/level';
import { houkU, stupen, upV } from '../data/tuning';
import { zahoukej as houkni } from './houkani';

/** Kolik minut předem jsou slyšet. */
const PREDEM = 25;
/** Vlak zastavil mezi městy: kdy sem nejdřív někdo dojde. U opravené zastávky a na hlídaném úseku nikdo. */
export function zacniStat(id: string) {
  const z = zastM(id);
  delete S.vst;
  if (!z || opravenaZ(id) || naUseku(z.a, z.b).some(q => q.typ === 'z_domek' && opravenaZ(q.id))) return;
  S.vst = { id, od: S.t, v: S.t + Math.round(R.f(3, 7.5) * 60 * (hour() >= 17 || hour() < 3 ? 0.7 : 1)) };
}
/** Je někdo s vlakem právě tam, kde stojí? */
const uNej = () => !!S.vst && odVlaku(S.city) === S.vst.id;
/** Kdy čekajícího u vlaku někdo vyruší; 0 = zatím nikdo. */
export const prijdeV = () => (uNej() ? S.vst!.v : 0);
/** Kolik hodin už vlak na trati stojí a jak je to nebezpečné. */
export function stojiJak(): { h: number; t: string; zle: boolean } | null {
  if (!uNej()) return null;
  const h = (S.t - S.vst!.od) / 60,
    zb = S.vst!.v - S.t;
  return { h, t: zb < PREDEM ? 'někdo jde po kolejích' : h > 3 ? 'už dlouho svítí a kouří' : 'zatím klid', zle: zb < PREDEM };
}
/** Kolik z nich se do stojícího vlaku opravdu dostane. */
export const dovnitrStani = (a: Parameters<typeof kolikV>[0], n: number) => Math.max(1, Math.round(Math.min(n, 4) * kolikV(a)));
/** Co udělá houkačka právě teď: na jednom místě pomůže jednou, za jízdy je jen pro radost. */
export function houkCs(up: string[] = []): string {
  if (!stupen(up, 'pistala')) return 'Jen tak pro radost. Lepší houkačka jde koupit mezi výbavou.';
  if (!uNej()) return 'Teď jen tak pro radost. Když vlak stojí na trati, zdrží to každého, kdo k němu jde.';
  return S.vst!.p
    ? 'Tady už tě slyšeli. Podruhé se nezastaví.'
    : `Kdo jde po kolejích, ten se zdrží o ${mn(houkU(up), 'hodinu', 'hodiny', 'hodin')}. Jednou na každém místě.`;
}
let houklV = 0;
/** Zahoukat. Kdo jde po kolejích ke stojícímu vlaku, ten si to jednou rozmyslí; za jízdy je to jen pro radost. */
export function zahoukej(G: Hra): boolean {
  if (performance.now() - houklV < 3800) return false;
  houklV = performance.now();
  const a = vlakJa(),
    n = stupen(a?.up, 'pistala');
  if (a) houkni({ ...a, up: upV(a) }, 0.8);
  if (n && uNej() && !S.vst!.p) {
    S.vst!.p = 1;
    S.vst!.v += houkU(a!.up) * 60;
    delete S.vst!.h;
    G.ui.toast('Ozvěna běží po trati. Kdo tam je, počká', 'sirena', 1);
  }
  return true;
}
/** Jednou za vteřinu, když hráč u stojícího vlaku je. */
export function krokStani(G: Hra) {
  const s = S.vst;
  if (!s) return;
  if (!uNej() || S.vlak?.j || opravenaZ(s.id)) {
    // odešel jinam nebo je opraveno: tady už na nikoho nikdo nečeká
    if (opravenaZ(s.id) || S.vlak?.j) delete S.vst;
    return;
  }
  if (!s.h && S.t >= s.v - PREDEM) {
    s.h = 1;
    audio.sfx('bark', { vol: 0.35 });
    G.ui.toast(naVlaku() ? 'Po kolejích někdo jde. Vlak je vidět na kilometry' : 'Po kolejích někdo jde', 'bandita', -1);
    return;
  }
  if (S.t < s.v || G.mode !== 'volno' || G.lock || G.ui.cur || G.F) return;
  const z = zastM(s.id)!,
    kr = z.kraj,
    L = kr && !pan(kr) ? panD(kr).s : ['maroder'],
    vlci = R.ch(0.35),
    n = clamp(Math.round(1.6 + R.f(0, 1.6) + (S.parta.length > 1 ? 1 : 0)) + (vlci ? 1 : 0), 2, 5);
  s.v = S.t + Math.round(R.f(4, 8) * 60);
  delete s.h;
  if (naVlaku()) {
    audio.sfx('dvere_kov', { vol: 0.8 });
    G.ui.toast('Jsou ve vlaku', 'bandita', -1);
    // vlci do vlaku nevlezou, lidi ano
    // obranné vozy a výbava jich část nepustí dovnitř, stejně jako za jízdy
    return void G.jump(G.koho(L[0] as any, 'vst' + s.v), dovnitrStani(vlakJa(), n));
  }
  const T = G.city.trat,
    E = G.city,
    vlevo = T ? T.ven[0] || !T.ven[1] : true,
    zz = T ? Math.round(T.hl) : E.h - 8,
    P: P2[] = [];
  for (let r = 0; r < 14 && P.length < n; r++)
    for (let b = -4; b <= 4 && P.length < n; b++) {
      const x = vlevo ? 2 + r : E.w - 3 - r;
      if (E.lvl.in(x, zz + b) && E.lvl.free(x, zz + b) && !P.some(q => Math.abs(q[0] - x) + Math.abs(q[1] - zz - b) < 2)) P.push([x, zz + b]);
    }
  P.forEach((p, i) => {
    const u = G.foe(vlci ? 'vlk' : L[i % L.length], `vst${s.v}:${i}`, p, G.street, 0, 'bloudi', n);
    u.lure = [G.me.x, G.me.z];
  });
  audio.sfx(vlci ? 'vyti' : 'horn', { vol: 0.35 });
  G.ui.toast(vlci ? 'Vlci. Jdou po trati' : 'Došli až k vlaku', vlci ? 'tlapa' : 'bandita', -1);
}
