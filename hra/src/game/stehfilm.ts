// Stěhování domova jako velká chvíle: poslední pohled z peróna, noc na cestě, svítání na novém místě a první rozsvícené okno.
import type { Hra } from './base';
import { S } from '../core/state';
import { misto } from '../data/mista';
import { audio } from '../audio/audio';
import { zOci } from '../world/oci';
import { potme } from '../world/jeviste';
import type { P2 } from '../world/level';
import { SPD } from './units';
import { prestehuj, StehPlan, tadyNe, Vylozeno, zacniTady } from './stehovani';
import { dorazil, nocNaCeste } from './cestuj';
import { priStehovani } from './domov';
import { prisli, vyklid, vystupTady } from './nadrazi';
import { mn } from '../core/rod';
import { odkudVlak, poKolejich } from './koleje';
import { nasedli } from './ukoly';
import { stehujKram } from './kram';
import { domov, maDomov } from './svet';
import { AUT } from '../data/auta';
import { kapacita } from './obchod';

/** Naloží, odjede, dojede a vyloží. Vrátí, jestli se jelo. */
export async function stehujSe(G: Hra, P: StehPlan): Promise<boolean> {
  if (P.ne || G.lock) return false;
  // vyráží se z okna a to hru drží: dokud je otevřené, nejde se nikam
  G.ui.close();
  if (G.mode !== 'volno') return false;
  const od = P.zDaleka ? domov() : S.city,
    // sedí se v tom, co opravdu jede: ve vlastním, v půjčeném náklaďáku, nebo na kole
    moje = P.jedou.filter(a => AUT[a.t].pali).sort((a, b) => kapacita(b) - kapacita(a))[0]?.t,
    cim = P.auto?.t || (P.vlak ? 'parni' : moje || (P.vozu ? 'zil' : P.jedou[0]?.t || 'zil'));
  if (SPD.sim) {
    const v = prestehuj(G, P);
    if (v) hotovo(G, P, v);
    return !!v;
  }
  G.lock = true;
  // mezi pohledy je tma a v ní nemá svítit lišta
  document.body.classList.add('scena');
  // kdo čeká na místě, ten nikam nejede: uvidí až první vůz, který přijede za ním
  if (!P.zDaleka) {
    audio.sfx(P.vlak ? 'houkani' : 'motor', { vol: 0.8 });
    await zOci(G, 'odjezd', { auto: cim, mesto: P.kam, potme: true });
  }
  G.lock = true;
  await G.dim(1, P.zDaleka ? 1400 : 500);
  // jede se i přes noc: z okna je vidět ona, ne hodina odjezdu
  const noc = nocNaCeste(P.den);
  // celou cestu na přívozu se neřídí: venku je jen tma a houkačka
  if (P.zDaleka) audio.sfx(P.vlak ? 'houkani' : 'motor', { vol: 0.35 });
  else if (!P.vlak && P.voda >= P.km) audio.sfx('horn', { vol: 0.4, rate: 0.7 });
  else await zOci(G, P.vlak ? 'vlak' : 'vuz', { auto: cim, mesto: P.kam, potme: true, cas: S.t + P.den * 1440 * Math.max(0, noc) });
  G.lock = true;
  await G.dim(1, 200);
  // jeden prázdný snímek, ať obrazovka opravdu ztmavne, než se začne stavět nové město
  await new Promise(r => setTimeout(r, 60));
  let v: Vylozeno | null = null;
  try {
    v = prestehuj(G, P);
  } finally {
    G.lock = false;
    if (!v) {
      document.body.classList.remove('scena');
      void G.dim(0, 500);
    }
  }
  if (!v) return false;
  const N = hotovo(G, P, v);
  await prijezd(G, P, v, od);
  const Z = [
    ...(v.rozebrano ? [`${mn(v.rozebrano, 'stroj čeká', 'stroje čekají', 'strojů čeká')} rozebrané ve skladu, na dvoře na ně není místo`] : []),
    ...(v.zustalo > 2 ? [`${misto(v.od)!.cs}: zbytek skladu tam hlídá správce`] : []),
    ...N
  ].slice(0, 20);
  if (Z.length) {
    G.c.news = Z;
    G.ui.news(Z, misto(S.city)!.cs);
  }
  return true;
}
/** Domov je hned tady a nic se nevozí. Když tu hráč ještě nemá zabydlený byt, zabydlí napřed ten, ve kterém stojí. */
export async function bydletTady(G: Hra, byt?: number): Promise<boolean> {
  if (G.lock) return false;
  G.ui.close();
  if (G.mode !== 'volno') return false;
  if (byt != null && !maDomov(G.c) && !(await G.settle(byt))) return false;
  if (!zacniTady(G)) return (G.ui.toast(tadyNe(G) || 'Teď to nejde', 'home', -1), false);
  G.prekresli();
  // krám jde s hráčem: postaví se tu prázdný
  stehujKram(G);
  audio.sfx('light_on');
  G.lit();
  G.ui.banner('Nový domov', misto(S.city)!.cs);
  G.ui.hud();
  G.music();
  G.checkGoals();
  G.save();
  return true;
}
/** Dny na cestě se odžijí a hra se uloží; od téhle chvíle je domov jinde. */
function hotovo(G: Hra, P: StehPlan, v: Vylozeno): string[] {
  // kdo ve starém městě čekal na odvoz právě sem, jede taky
  nasedli(P.kam, null, v.od);
  const N = priStehovani(() => dorazil(G, { km: P.km, auto: null }, v.od, v.d0, v.nov, true));
  G.xp(v.nov ? 200 : 60);
  // maringotky a nový dvůr jsou vidět, až když se město postaví znovu
  G.prekresli();
  // krám se postaví hned: na staré adrese se už neprodává
  stehujKram(G);
  G.checkGoals();
  G.save();
  return N;
}
async function prijezd(G: Hra, P: StehPlan, v: Vylozeno, od: string) {
  const E = G.city,
    en = E.entries.find(e => e.b === G.c.base.b && e.sec === G.c.base.sec);
  if (!en) {
    document.body.classList.remove('scena');
    return void G.dim(0, 600);
  }
  const dvere = en.out as P2,
    st = P.vlak ? vystupTady(G, odkudVlak(poKolejich(od, S.city, false)?.L) || od) : null,
    // kolona zastaví kousek od domu
    p = st?.p || kousek(G, dvere, 13) || dvere;
  G.naUlici(p, st?.ry ?? 0);
  G.view.reveal(p[0], p[1], 30);
  G.view.reveal(dvere[0], dvere[1], 30);
  vyklid(G, [p, dvere], 30);
  prisli(G, Math.min(9, 2 + Math.ceil((v.lidi + S.parta.length) / 4)), [p[0], p[1]], dvere);
  // dvakrát se kouká jinam: napřed na lidi u vlaku, pak na dům, kde se poprvé rozsvítí
  const B = E.blds[G.c.base.b];
  let dal = () => {};
  const el = document.createElement('div'),
    kl = (e: Event) => {
      e.stopPropagation();
      e.preventDefault();
      dal();
    },
    cekej = (ms: number) =>
      new Promise<void>(r => {
        const t = setTimeout(r, ms / SPD.k);
        dal = () => (clearTimeout(t), r());
        if (nejde()) dal();
      }),
    // nájezd ani boj na konec scény nečekají
    nejde = () => !!G.rd || G.mode !== 'volno';
  el.style.cssText = 'position:fixed;inset:0;z-index:61;cursor:pointer';
  el.onpointerdown = kl;
  addEventListener('keydown', kl, true);
  document.body.append(el);
  const hlida = setInterval(() => nejde() && dal(), 200);
  G.lock = true;
  G.scena = { x: p[0], z: p[1], ppm: G.basePpm() * 0.92 };
  G.e.snap(p[0], 0, p[1]);
  G.e.ppm = G.scena.ppm;
  await potme(G);
  audio.sfx(P.vlak ? 'steam' : 'pneu', { vol: 0.6 });
  await G.dim(0, 1400);
  G.ui.banner('Nový domov', misto(S.city)!.cs);
  await cekej(4600);
  G.scena = { x: dvere[0], z: dvere[1], y: Math.min(6, (B?.floors || 1) * 1.1), ppm: G.basePpm() * 0.72 };
  await cekej(2300);
  audio.sfx('light_on', { vol: 0.9 });
  G.lit();
  nadDvermi(G, dvere);
  await cekej(2600);
  clearInterval(hlida);
  removeEventListener('keydown', kl, true);
  el.remove();
  document.body.classList.remove('scena');
  G.scena = null;
  G.lock = false;
  G.music();
}
/** Nad vchodem blikne a chytne žárovka: okna bytu můžou koukat na druhou stranu a světlo má být vidět vždycky. */
function nadDvermi(G: Hra, [x, z]: P2) {
  const l = { x: x + 0.5, y: 2.7, z: z + 0.5, color: 0xffb45c, int: 0, dist: 13, flicker: 0.04 },
    t0 = performance.now(),
    krok = () => {
      const t = (performance.now() - t0) / 1000;
      l.int = t > 0.95 ? 21 : (t > 0.12 && t < 0.22) || (t > 0.45 && t < 0.6) || t > 0.8 ? 15 : 1.5;
      if (t < 1) requestAnimationFrame(krok);
    };
  // mezi lampy města: vydrží, dokud se odsud neodjede
  G.city.lamps.push(l);
  G.outLamps();
  krok();
}
/** Volné místo kousek ode dveří, kde se dá zastavit. */
function kousek(G: Hra, k: P2, od: number): P2 | null {
  const L = G.city.lvl;
  for (let r = od; r < od + 10; r++)
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8,
        q: P2 = [Math.round(k[0] + Math.cos(a) * r), Math.round(k[1] + Math.sin(a) * r)];
      if (L.in(...q) && L.free(...q) && L.path(q, k, { near: true, max: 20000 })) return q;
    }
  return null;
}
