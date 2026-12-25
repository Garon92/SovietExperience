// Projde všechny situace a každou jejich volbu, jednou s dobrým a jednou se špatným koncem. Hledá pády, zaseknutí a díry v textech.
//   node tools/build.mjs --robot && node tools/test/situace.mjs [oken]
import { G as G0, ui as ui0, spi, nemackej } from './robot';
import { S, add, mk, maxHp, dayN } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import { SIT, SITM } from '../../src/data/situace';
import type { Vol } from '../../src/data/events';
import { smi } from '../../src/game/rezie';
import { novyClovek, znami } from '../../src/game/lide';
import { R } from '../../src/core/rng';
import { CITIES } from '../../src/data/cities';
import { prestup } from '../../src/game/cestuj';
import { prijezd, zavrene, lodTyp } from '../../src/game/pravidla';
import { prepadeni, porucha, ledPraskl } from '../../src/game/prepad';
import { denDluhu } from '../../src/game/vymahaci';

const G = G0 as any,
  ui = ui0 as any,
  w = window as any;
/** Připraví všechno, co volba chce, ať jde opravdu vybrat. */
function priprav(v: Vol, k: any) {
  S.hp = maxHp();
  S.food = S.water = S.warm = S.nrg = 80;
  S.rad = 0;
  S.uc = [];
  S.rub = 9000;
  for (const [i, n] of v.da || []) add(S.inv, mk(i, n));
  if (v.ma) {
    const i = v.ma.find(x => x[0] !== '#');
    if (i) add(S.inv, mk(i, 1));
  }
  if (v.um && !S.umi.includes(v.um)) S.umi.push(v.um);
  if (v.cls) S.cls = v.cls as any;
  if (v.str && !S.str.includes(v.str)) S.str.push(v.str);
  if (v.dov) S.dov[v.dov[0]] = 100;
  if (v.a) (S.a as any)[v.a[0]] = 11;
  if (v.rys) {
    const q = G.c.crew[G.c.crew.length - 1];
    if (q && !q.rysy?.includes(v.rys)) q.rysy = [v.rys, ...(q.rysy || [])].slice(0, 3);
  }
  void k;
}
function obsad(s: (typeof SIT)[number]) {
  while (G.c.crew.length < 3) G.c.crew.push(G.novyCrew(null));
  if (!s.kdo) return {};
  if (s.kdo === 'cizi' || s.kdo === 'znamy')
    return { c: (s.kdo === 'znamy' && znami(R, S.city + '/zkouska')) || novyClovek('t' + Math.floor(R() * 1e9), R, G.c.kraj || 'sever') };
  const q = G.c.crew[0];
  if (s.rys) q.rysy = [s.rys[0], ...(q.rysy || []).filter((x: string) => x !== s.rys![0])].slice(0, 3);
  return s.kdo === 'dva' ? { q, q2: G.c.crew[1] } : { q };
}
const VADA = /undefined|NaN|\[object|\{|\}|null|Infinity/;
interface Zapis {
  situaci: number;
  voleb: number;
  koncu: number;
  boju: number;
  nejde: string[];
  vady: string[];
  prazdne: number;
  dlouhe: string[];
  druhy: Record<string, number>;
}
const Z: Zapis = { situaci: 0, voleb: 0, koncu: 0, boju: 0, nejde: [], vady: [], prazdne: 0, dlouhe: [], druhy: {} };
w.Zs = Z;
/** Ukáže jednu situaci, vybere danou volbu a dojde až na konec. */
async function jedna(s: any, k: any, i: number, v: Vol, konec: any, kdo: string) {
  priprav(v, k);
  G.mode = 'volno';
  G.lock = false;
  const x = { ...v, p: 100, ok: konec },
    kde = s.kde.find((q: string) => (q === 'dum' || q === 'vytah' || q === 'noc') === !!G.floor) || s.kde[0],
    m = smi(x, G, kde);
  if (!m.ok) return void Z.nejde.push(kdo + ': ' + (m.proc || 'není vidět'));
  const pred = JSON.stringify(S);
  let konecno = false;
  void ui.situace({ s: { ...s, o: s.o.map((q: any, j: number) => (j === i ? x : q)) }, k }, kde).then(
    () => (konecno = true),
    (e: any) => (Z.vady.push(kdo + ' SPADLO ' + String(e?.stack || e).slice(0, 300)), (konecno = true))
  );
  await Promise.resolve();
  const e = document.querySelector<HTMLElement>('.pri'),
    b = e?.querySelector<HTMLElement>(`[data-v="${i}"]`);
  if (!e || !b) {
    Z.vady.push(kdo + ' OKNO NENÍ');
    ui.close();
    return;
  }
  const pretece = (co: string) => {
    const r = e.getBoundingClientRect();
    if (r.bottom > innerHeight + 1 || r.top < -1 || e.scrollHeight > e.clientHeight + 2)
      Z.vady.push(`${kdo} ${co} SE NEVEJDE ${Math.round(r.height)}`);
  };
  if (VADA.test(e.innerText)) Z.vady.push(kdo + ' ZADÁNÍ ' + e.innerText.match(VADA)![0]);
  pretece('ZADÁNÍ');
  for (const q of e.querySelectorAll<HTMLElement>('.o')) if (q.scrollWidth > q.clientWidth + 2) Z.vady.push(kdo + ' TLAČÍTKO PŘETÉKÁ');
  try {
    b.click();
  } catch (err: any) {
    Z.vady.push(kdo + ' KLIK ' + String(err?.stack || err).slice(0, 300));
  }
  Z.koncu++;
  if (VADA.test(e.innerText)) Z.vady.push(kdo + ' KONEC ' + e.innerText.match(VADA)![0]);
  if (konec.t.length > 90) Z.dlouhe.push(kdo + ' ' + konec.t.length);
  pretece('KONEC');
  if (Object.keys(konec).length > 1 && JSON.stringify(S) === pred) {
    Z.prazdne++;
    Z.nejde.push(kdo + ': konec nic nezměnil (' + Object.keys(konec).join(',') + ')');
  }
  const d = e.querySelector<HTMLElement>('[data-e]');
  if (!d) Z.vady.push(kdo + ' BEZ POKRAČOVÁNÍ');
  else d.click();
  for (let j = 0; j < 60 && !konecno; j++) await spi(5);
  if (!konecno) Z.vady.push(kdo + ' VISÍ');
  if (konec.dal && !SITM[konec.dal[0]]) Z.vady.push(kdo + ' POKRAČOVÁNÍ NENÍ ' + konec.dal[0]);
  await spi(0);
  if (G.mode === 'boj' || G.F) {
    Z.boju++;
    G.F?.end('zkouška', true);
    await spi(5);
  }
  // co příhoda nechala otevřené
  for (let j = 0; j < 8 && ui.cur; j++) {
    ui.close();
    await spi(0);
  }
  document.querySelectorAll('.pri').forEach(q => q.remove());
  S.parta = S.parta.slice(0, 2);
  S.navaz = [];
}
function zacni() {
  nemackej();
  SPD.k = 1e6;
  SPD.sim = true;
  w.se.e.frame = () => {};
  S.goals.uvod = 1;
  S.lvl = 15;
  G.c.stations.postel = 3;
}
export async function situace(o: { cast: number; casti: number }) {
  zacni();
  for (let n = o.cast; n < SIT.length; n += o.casti) {
    const s = SIT[n];
    Z.situaci++;
    for (let i = 0; i < s.o.length; i++) {
      const v = s.o[i] as Vol;
      Z.voleb++;
      for (const konec of v.no ? [v.ok, v.no] : [v.ok])
        await jedna(s, obsad(s), i, v, konec, s.id + ' ' + (i + 1) + (konec === v.ok ? ' ok' : ' ne'));
    }
  }
  return JSON.stringify(Z);
}
/** Příhody, které si skládají pravidla krajů a cest: každá v několika podobách, pokaždé čerstvá. */
export async function kraje() {
  zacni();
  const auto = (t = 'uaz') => {
      const a: any = { id: 'zk', t, kde: S.city, st: 70, nak: [mk('ocel', 12), mk('caj', 9), mk('uhli', 20)], up: [] };
      S.auta = [a];
      return a;
    },
    cesta = (t?: string) => {
      const a = t === '' ? null : auto(t);
      return { kam: 'moskva', auto: a, cs: 'Autem', ic: 'auto', km: 600, den: 0.6, pal: null, riz: 0.2 } as any;
    };
  const vse = async (jm: string, dej: () => any) => {
    const prvni = dej();
    if (!prvni?.s) return void Z.nejde.push(jm + ': situace nevznikla');
    Z.situaci++;
    Z.druhy[jm] = (Z.druhy[jm] || 0) + 1;
    for (let i = 0; i < prvni.s.o.length; i++) {
      Z.voleb++;
      for (const dobre of [true, false]) {
        const { s, k } = dej() || {};
        const v = s?.o[i] as Vol | undefined;
        if (!v || (!dobre && !v.no)) continue;
        await jedna(s, k, i, v, dobre ? v.ok : v.no, `${jm} ${i + 1}${dobre ? ' ok' : ' ne'}`);
      }
    }
  };
  // kdo situaci pustí přes G.spust, toho chytí tady
  let chyceno: any = null;
  const spust = G.spust.bind(G);
  const chyt = (f: () => void) => () => {
    chyceno = null;
    G.spust = (v: any) => void (chyceno = v);
    try {
      f();
    } finally {
      G.spust = spust;
    }
    return chyceno;
  };
  const jdi = (id: string) => {
    G.F?.end('zkouška', true);
    ui.close();
    G.mode = 'volno';
    G.lock = false;
    prestup(G, id, 0);
    ui.close();
    G.mode = 'volno';
    G.lock = false;
  };
  const zavr = CITIES.filter(c => zavrene(c.id)).map(c => c.id);
  w.zavr = zavr.length;
  for (const id of CITIES.filter(c => c.kraj === 'jih' && !zavrene(c.id))
    .slice(0, 2)
    .map(c => c.id)) {
    jdi(id);
    await vse('mýto autem', () => ((S.stats.myto = 0), prijezd(G, auto(), true)));
    await vse('mýto pěšky', () => ((S.stats.myto = 0), prijezd(G, null, true)));
  }
  for (const id of CITIES.filter(c => c.kraj === 'kavkaz')
    .slice(0, 2)
    .map(c => c.id)) {
    jdi(id);
    await vse('hostina', () => ((G.c.met = {}), prijezd(G, null, true)));
  }
  for (const id of zavr.slice(0, 2)) {
    jdi(id);
    await vse('vrátnice autem', () => ((G.c.met = {}), prijezd(G, auto(), true)));
    await vse('vrátnice pěšky', () => ((G.c.met = {}), prijezd(G, null, true)));
  }
  jdi('vladivostok');
  const byly = new Set<string>();
  for (let d = 0; d < 60 && byly.size < 5; d++) {
    S.t += 1440;
    const t = lodTyp();
    if (byly.has(t)) continue;
    byly.add(t);
    if (t !== 'nic') await vse('loď ' + t, () => ((G.c.met = {}), prijezd(G, null, true)));
  }
  jdi('moskva');
  for (let i = 0; i < 6; i++) {
    await vse('přepadení', () => prepadeni(G, cesta()));
    await vse('přepadení pěšky', () => prepadeni(G, cesta('')));
  }
  for (const t of ['uaz', 'zil', 'vlak']) await vse('porucha ' + t, () => porucha(G, cesta(t)));
  await vse('led', () => ledPraskl(G, cesta()));
  await vse(
    'vymahači',
    chyt(() => {
      S.dluhy = [{ kdo: 'vor', kolik: 400, do: dayN() - 3, mesto: S.city, den: dayN() - 20 }];
      for (let i = 0; i < 40 && !chyceno; i++) denDluhu(G, []);
    })
  );
  return JSON.stringify(Z);
}
w.situaceZkus = situace;
w.krajeZkus = kraje;
