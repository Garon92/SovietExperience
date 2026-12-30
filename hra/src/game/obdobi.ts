// POZOR, PROZRAZUJE: roční období jako událost. Přelom se odehraje před očima, každé období nechá ve městech něco, co jindy není.
import type { Game } from './game';
import type { City } from '../core/state';
import { dropProp, type Estate, type Prop } from '../world/estate';
import type { P2 } from '../world/level';
import { dlazdiceVeci } from '../world/interior';
import type { PropKind } from '../world/props';
import { S, cityS, dayN, mrazS, obdobi, tuzsi } from '../core/state';
import { hash, rng } from '../core/rng';
import { AZ_TED, JESTE_MRZNE, NALEZY, Nalez, Obd, PREDZVEST, PREDZVEST_MRAZ, PREDZVEST_SUCHO, PRELOM } from '../data/obdobi';
import { PROPS } from '../world/props';
import { hlubina, najdiMisto, pridej } from '../world/pridane';
import { vezmi } from './kulisy';
import { podneb, sezona } from '../world/sezona';
import { jeMale } from '../data/mista';
import { audio } from '../audio/audio';
import { castice } from './zivot';
import { slunce } from './nebe';
import { jeNapeti } from './neklid';
import { SPD } from './units';
import { zapis } from './denik';
import { klicPristavu } from './pristav';
import { STROMY } from '../data/vyroba';

// sníh, listí a led se řídí městem, ne průměrem celého kraje
podneb.f = (kraj, o) => (S && cityS()?.kraj === kraj ? mrazS()[o] : undefined);
/** Kolikáté období od začátku světa. */
export const cisloObd = (t = S.t) => Math.floor((dayN(t) - 1) / 7);
const snezi = (c: City, o: Obd) => sezona(c.kraj || 'stred', o).snih > 0.3;
/** Co by se v tomhle městě dalo letos v tomhle období najít, v pořadí, jak se to zkouší. */
function nalezy(c: City, o: Obd): Nalez[] {
  const r = rng(hash(`${c.seed}/obd/${cisloObd()}`)),
    // kde celou zimu nic neleželo pod sněhem, tam na jaře nic neroztaje; kde ještě mrzne, tam se to musí vysekat
    bily = snezi(c, 0),
    drzi = mrazi(c, o),
    L = (NALEZY[o] || []).flatMap(n =>
      (n.kr && !n.kr.includes(c.kraj || '')) || (n.snih && !bily) || (drzi && n.mraz === null)
        ? []
        : [{ ...n, ...(!bily || (o === 3 && sucho(c)) ? n.sucho : drzi ? n.mraz : null) }]
    );
  return r.shuf(L.slice());
}
/** Drží na jaře ještě led a na podzim už mráz? */
const mrazi = (c: City, o: Obd) => {
  const s = sezona(c.kraj || 'stred', o);
  return o === 1 ? s.led : o === 3 && s.snih > 0.5;
};
/** V poušti a na stepi se houby nesbírají. */
const sucho = (c: City) => ['asie', 'kazach'].includes(c.kraj || '');
const N = new WeakMap<Prop, Nalez>();
export const nalezU = (p: Prop) => N.get(p);
/** Kamera se dívá šikmo dolů: dům vysoký h schová i to, co je h dlaždic za ním. */
const zaDomem = (E: Estate, x: number, z: number) =>
  E.blds.some(b => {
    const h = b.floors * 2.9 + 3,
      [w, d] = b.dir ? [b.D, b.L] : [b.L, b.D];
    for (let t = 1; t < h; t += 1) if (x + t > b.x && x + t < b.x + w && z + t > b.z && z + t < b.z + d) return true;
    return false;
  });
/** Rozmístí po městě, co patří k ročnímu období. Volá se při každé stavbě města. */
export function oblecObdobi(c: City, E: Estate) {
  if (!S || !c.kraj || c.kraj === 'moskva' || E.typ === 'objekt' || !E.entries.length) return;
  const o = (E.obd ?? obdobi()) as Obd,
    he = E.entries.find(e => e.b === c.base?.b && e.sec === c.base?.sec)?.out,
    od: P2 = E.start || E.entries[0].out,
    vyhni = (x: number, z: number) => !!he && Math.hypot(x - he[0], z - he[1]) < 24;
  const [bx, bz] = he || od,
    blizko = E.entries
      .map(e => e.out)
      .map(q => [Math.hypot(q[0] - bx, q[1] - bz), q] as const)
      .filter(q => q[0] > 14 && q[0] < 70)
      .sort((a, b) => Math.abs(a[0] - 34) - Math.abs(b[0] - 34))
      .map(q => q[1]);
  if (!blizko.length) blizko.push(od);
  // samota: ke dveřím se jde i dál
  const dvere = E.entries
    .map(e => e.out)
    .sort((a, b) => Math.hypot(a[0] - bx, a[1] - bz) - Math.hypot(b[0] - bx, b[1] - bz))
    .slice(0, 6);
  const vybrane: number[] = [],
    voda = E.led ? [] : hlubina(E),
    pocet = jeMale(c.id) ? 1 : 3;
  let stoji = 0;
  for (const n of nalezy(c, o)) {
    if (stoji >= pocet) break;
    if (!(n.k in PROPS) || (n.u === 'voda' && !voda.length)) continue;
    // každý nález losuje sám za sebe: kde se jeden nevejde, ostatní se kvůli tomu nepřestěhují
    const r = rng(hash(`${c.seed}/kde/${cisloObd()}/${n.k}`)),
      id = cisloObd() + ':' + n.k,
      uz = !!c.venku?.['s:' + id];
    let j = -1;
    for (let t = 0; t < 14 && j < 0; t++) {
      // první je vždycky blízko: od domu, nebo od vjezdu do města
      let e: P2 = stoji
          ? E.entries[r.int(0, E.entries.length - 1)].out
          : n.u && blizko[0] === od
            ? dvere[t % dvere.length]
            : blizko[t % blizko.length],
        // natočení napřed: dlouhá bárka potřebuje jiné místo podél a jiné napříč
        ry = Math.floor(r() * 4) * (Math.PI / 2);
      if (n.u === 'voda') {
        // bod na břehu a loď podél něj
        const [x0, z0, x1, z1] = r.pick(voda),
          podel = r() < (x1 - x0) / (x1 - x0 + z1 - z0);
        e = podel ? [r.f(x0, x1), r.ch(0.5) ? z0 - 2 : z1 + 2] : [r.ch(0.5) ? x0 - 2 : x1 + 2, r.f(z0, z1)];
        ry = podel ? 0 : Math.PI / 2;
        if (!stoji && t < 5 && Math.hypot(e[0] - bx, e[1] - bz) > 80) continue;
      }
      // ke stěně, na kterou je vidět
      else if (n.u === 'dum') ry = r.ch(0.5) ? 0 : Math.PI / 2;
      const a = r.f(0, 6.28),
        q = n.u === 'voda' ? 0 : r.f(4, n.u === 'dum' ? 7 : 11),
        m = najdiMisto(E, n.k, e[0] + Math.cos(a) * q, e[1] + Math.sin(a) * q, {
          max: n.u === 'dum' ? 7 : n.u === 'obydli' ? 5 : 14,
          vyhni,
          ry,
          opri: n.u === 'voda' || n.u === 'dum' ? n.u : undefined
        });
      if (!m) continue;
      // za domem by ho hráč neviděl; až po pár pokusech stačí i takové místo
      if (t < 12 && zaDomem(E, m[0], m[1])) continue;
      const boxu = E.lvl.boxes.length;
      j = pridej(E, n.k as PropKind, m[0], m[1], ry, { on: n.on ?? (n.k === 'ohniste' ? false : undefined), txt: uz ? (n.txtPo ?? n.txt) : n.txt });
      // jeden nález, jedna akce: k tomu žádná bedna na prohledání
      E.lvl.boxes.length = boxu;
      // stačí dojít k libovolnému kraji: vedle středu velké věci je pořád ona sama
      if (!E.lvl.path(od, dlazdiceVeci(E.props[j]), { near: true, max: 60000 })) {
        vezmi(E, j);
        j = -1;
      }
    }
    // co už hráč letos vybral, to se počítá, i když pro to dnes není místo: jinak by přibylo něco navíc
    if (j >= 0 || uz) stoji++;
    if (j < 0) continue;
    E.props[j].sez = id;
    N.set(E.props[j], n);
    // rozebrané a odnesené věci zmizely, ostatní stojí dál, jen v nich už nic není
    if (uz && n.pryc) vybrane.push(j);
  }
  for (const j of vybrane) dropProp(E, j);
}
/** Ranní zpráva dva dny před přelomem. */
export const predzvest = (): string | null => {
  if ((dayN() - 1) % 7 !== 5) return null;
  const o = ((obdobi() + 1) % 4) as Obd,
    c = cityS();
  if (c?.kraj && o === 0 && !snezi(c, 0)) return PREDZVEST_SUCHO;
  if (c?.kraj && o === 1 && mrazi(c, 1)) return PREDZVEST_MRAZ;
  return PREDZVEST[o];
};

// ——— přelom před očima ———
let ceka = 0;
/** Hráč stojí venku a nic se neděje. */
const klid = (G: Game) =>
  !G.floor && G.mode === 'volno' && !G.lock && !G.scena && !G.ui.cur && !G.rd && !G.cam && !jeNapeti() && !document.querySelector('.pri');
const smi = (G: Game) => klid(G) && slunce() > 3;
/** Je venku postavené město z minulého období? */
const jinaDoba = (G: Game) => G.city.obd != null && G.city.obd !== obdobi();
async function prelom(G: Game) {
  const o = obdobi() as Obd,
    c = G.c,
    D = PRELOM[o],
    bily = snezi(c, 0),
    /** na severu jaro led nehne, hne s ním až léto */ drzi = o === 1 && mrazi(c, 1),
    azTed = o === 2 && mrazi(c, 1),
    { x, z } = G.me,
    casy: number[] = [],
    za = (ms: number, f: () => void) => casy.push(window.setTimeout(() => !hotovo && f(), ms / SPD.k)),
    el = document.createElement('div');
  let hotovo = false,
    /** hráč byl venku, když se to zlomilo: město ještě vypadá postaru */ stare = jinaDoba(G);
  S.stats.obdobi = cisloObd() + 1;
  const konec = () => {
    if (hotovo) return;
    hotovo = true;
    casy.forEach(clearTimeout);
    clearInterval(hlida);
    removeEventListener('keydown', kl, true);
    el.remove();
    document.body.classList.remove('scena');
    G.lock = false;
    G.scena = null;
    // kdo scénu přeskočí, tomu roztaje taky
    if (stare && G.mode === 'volno' && !G.floor && !G.rd) ((stare = false), G.obnovVen());
    void G.dim(0, 200);
    dal();
    zapis(['snow', 'jaro', 'sun', 'list'][o], drzi ? JESTE_MRZNE.cs : azTed ? AZ_TED.cs : D.cs);
    G.xp(20);
  };
  function kl(e: Event) {
    e.stopPropagation();
    e.preventDefault();
    konec();
  }
  const hlida = setInterval(() => (G.rd || G.mode !== 'volno') && konec(), 250);
  el.style.cssText = 'position:fixed;inset:0;z-index:61;cursor:pointer';
  el.onpointerdown = kl;
  document.body.append(el);
  addEventListener('keydown', kl, true);
  document.body.classList.add('scena');
  G.lock = true;
  const dal = G.zadrz();
  ZVUK[azTed ? 1 : o](za, bily && !drzi);
  // město se promění, když na chvíli zavře oči
  if (stare) {
    await G.dim(1, 700 / SPD.k);
    if (hotovo) return;
    stare = false;
    G.obnovVen();
    G.lock = true;
  }
  G.scena = { x, z, ppm: G.basePpm() * 0.6, y: 1 };
  void G.dim(0, 1500 / SPD.k);
  const zpr = o === 0 && tuzsi() ? 'Bude tužší než ta loni.' : drzi ? JESTE_MRZNE.t : azTed ? AZ_TED.t : bily ? D.t : D.bez;
  za(500, () => G.ui.banner(drzi ? JESTE_MRZNE.cs : azTed ? AZ_TED.cs : bily || o === 2 || o === 3 ? D.cs : o ? 'Jaro' : 'Zima', zpr));
  const p = G.city.props.filter(q => q.sez && !q.off).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  if (p && Math.hypot(p.x - x, p.z - z) < 80)
    za(4600, () => {
      G.view.reveal(p.x, p.z, 13);
      G.scena = { x: p.x, z: p.z, ppm: G.basePpm() * 0.95, y: 0.6 };
      if (o === 0 && bily) stopyK(G, p);
      G.ui.banner('', drzi ? JESTE_MRZNE.nal : bily ? D.nal : D.sucho);
    });
  za(p ? 8200 : 5200, konec);
}
type Za = (ms: number, f: () => void) => void;
const ZVUK: Record<Obd, (za: Za, bily: boolean) => void> = {
  0: za => {
    audio.sfx('wind', { vol: 0.5 });
    za(2600, () => audio.sfx('zvon', { vol: 0.16, rate: 0.7, tlum: 0.6 }));
  },
  1: (za, bily) => {
    if (!bily) return void audio.sfx('wind', { vol: 0.25, rate: 1.2 });
    audio.sfx('led_praska', { vol: 0.9 });
    za(900, () => audio.sfx('led_praska', { vol: 0.6, pan: 0.5, rate: 0.8 }));
    za(2300, () => audio.sfx('led_praska', { vol: 0.45, pan: -0.6, rate: 1.15 }));
  },
  2: za => {
    audio.sfx('wind', { vol: 0.25, rate: 1.25 });
    za(2200, () => audio.sfx('hrom', { vol: 0.35, rate: 0.7, tlum: 0.5 }));
  },
  3: za => {
    audio.sfx('wind', { vol: 0.7 });
    za(1900, () => audio.sfx('houkani', { vol: 0.25, rate: 0.9, pan: -0.4 }));
  }
};

// ——— co se děje pořád ———
/** Kdy se k nálezu naposled otiskly stopy; nová stavba města má čistý sníh. */
const otisk = new WeakMap<object, Record<string, number>>();
/** Stopy k nálezu: vedou k němu od vchodu do města a nikdy zpátky. */
function stopyK(G: Game, p: Prop) {
  const M = otisk.get(G.view.trail) || {};
  otisk.set(G.view.trail, M);
  if (performance.now() - (M[p.sez!] ?? -1e9) < 240000) return;
  M[p.sez!] = performance.now();
  const c = G.city.lvl.path([Math.round(p.x), Math.round(p.z)], G.city.start || G.city.entries[0].out, { near: true, max: 60000 });
  if (!c || c.length < 4) return;
  const T = c.slice(0, 34).reverse();
  for (let i = 1; i < T.length; i++) {
    const [a, b] = T[i - 1],
      [d, e] = T[i],
      u = Math.atan2(d - a, e - b);
    for (let k = 0; k < 2; k++) {
      const s = k ? 0.12 : -0.12,
        f = k / 2;
      G.view.trail.stamp(a + 0.5 + (d - a) * f + Math.cos(u) * s, b + 0.5 + (e - b) * f - Math.sin(u) * s, u);
    }
  }
}
export function tikObdobi(G: Game, dt: number) {
  if (SPD.sim || G.floor) return;
  const o = obdobi() as Obd;
  // listí padá a vítr ho nese
  if (o === 3) {
    const s = sezona(G.c.kraj || 'stred', 3);
    if (s.list > 0.12 && Math.random() < dt * (1.5 + G.e.wind * 9) * s.list) {
      const a = Math.random() * 6.28,
        q = 2 + Math.random() * 11;
      castice(G).dej('list', G.me.px + Math.cos(a) * q, 3.5 + Math.random() * 3.5, G.me.pz + Math.sin(a) * q, {
        rv: 1.1,
        d: 5,
        v: [G.e.wind * 2, -0.3, G.e.wind]
      });
    }
  }
  if ((ceka -= dt) > 0) return;
  ceka = 0.8;
  // uložená hra z dřívějška začne počítat od teď
  S.stats.obdobi ??= cisloObd() + 1;
  if (S.stats.obdobi < cisloObd() + 1 && smi(G)) return void prelom(G);
  // scénu přerušil boj nebo cesta: město doroste do nového období hned, jak je klid
  if (S.stats.obdobi > cisloObd() && jinaDoba(G) && smi(G)) G.obnovVen();
  // dům nebo čtvrť dostavěli, když byl hráč venku: jakmile se zastaví, stojí to tam i s vchodem
  else if (!G.me.path.length && G.city.pristav != null && G.city.pristav !== klicPristavu(G.c) && klid(G)) {
    G.obnovVen();
    G.yard.setZone();
  }
  if (o === 0 && snezi(G.c, 0)) for (const p of G.city.props) if (p.sez && !p.off && Math.hypot(p.x - G.me.px, p.z - G.me.pz) < 32) stopyK(G, p);
}
/** Blesk si jednou za pár dní vybere strom kousek od hráče. */
export function uder(G: Game): boolean {
  if (G.mode !== 'volno' || G.scena || (S.stats.uder || -9) > dayN() - 3) return false;
  const L = G.city.props
    .map((p, i) => ({ p, i, d: Math.hypot(p.x - G.me.px, p.z - G.me.pz) }))
    .filter(q => STROMY.has(q.p.k) && !q.p.off && !q.p.sez && q.d > 5 && q.d < 15)
    .sort((a, b) => a.d - b.d);
  if (!L.length) return false;
  const { p, i, d } = L[Math.floor(Math.random() * Math.min(3, L.length))];
  S.stats.uder = dayN();
  G.e.blesk();
  G.e.shake = Math.max(G.e.shake, 0.9);
  audio.sfx('hrom', { vol: 1.3, rate: 1.15 });
  G.dropProp(i, true);
  G.bezDvora(() => {
    const j = pridej(G.city, 'ohniste', p.x + 0.9, p.z + 0.9, 0, { on: true });
    G.view.rechunk(G.city.props[j]);
  });
  G.outLamps();
  castice(G).dej('jiskra', p.x, 2, p.z, { n: 34, roz: 0.7, rv: 3.4, v: [0, 2.6, 0], d: 1.6 });
  setTimeout(() => G.ui.toast(d < 9 ? 'Uhodilo pár kroků od tebe' : 'Uhodilo do stromu', 'bolt', -1), 700);
  zapis('bolt', 'Blesk uhodil pár kroků ode mě');
  return true;
}
