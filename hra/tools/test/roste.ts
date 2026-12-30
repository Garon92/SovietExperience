// Co hráč udělá, je vidět: vylepšené vybavení má víc kusů, sklizený záhon je prázdný a nádraží z vlaku je totéž co z ulice.
import { konec, nova, over } from './svet';
import { S } from '../../src/core/state';
import { GB } from '../../src/render/geo';
import { PROPS, addProp } from '../../src/world/props';
import { STATIONS } from '../../src/data/rules';
import { stupenKusu } from '../../src/game/stanice';
import { VENKU_D, okolo, radaZahonu, urodaUlice } from '../../src/game/venku';
import { nastavSezonu } from '../../src/world/sezona';
import { sezona } from '../../src/world/sezona';
import { CITIES } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { stanice } from '../../src/game/vlak-obraz';
import { naPerone } from '../../src/world/jizda-vlaku';
import { topiSe } from '../../src/world/trat-mesta';

const { G } = nova('vorkuta', 4242);
const kus = (k: string, o: any) => {
  const g = new GB(7);
  addProp(g, k as any, 7, o);
  const q = g.build();
  q.computeBoundingBox();
  return { n: q.attributes.position.count, b: q.boundingBox! };
};
// ——— vybavení domova: každý stupeň něco přidá, nic neubere a zůstane na svých dlaždicích ———
for (const s of STATIONS) {
  if (s.id === 'palanda') continue;
  const L = [1, 2, 3].map(st => kus(s.prop, { st })),
    d = PROPS[s.prop as keyof typeof PROPS];
  over(L[1].n > L[0].n * 1.1, `${s.cs}: druhý stupeň není vidět (${L.map(q => q.n)})`);
  over(L[2].n > L[1].n * 1.1, `${s.cs}: třetí stupeň není vidět (${L.map(q => q.n)})`);
  for (const [i, q] of L.entries()) {
    const m = 0.16;
    over(
      q.b.min.x > Math.min(-d.w / 2, L[0].b.min.x) - m &&
        q.b.max.x < Math.max(d.w / 2, L[0].b.max.x) + m &&
        q.b.max.z < Math.max(d.d / 2, L[0].b.max.z) + m &&
        q.b.min.z > -d.d / 2 - m,
      `${s.cs} ${i + 1}: přečuhuje ze svých dlaždic (${q.b.min.x.toFixed(2)}…${q.b.max.x.toFixed(2)}, ${q.b.min.z.toFixed(2)}…${q.b.max.z.toFixed(2)})`
    );
    over(
      q.b.max.y < 2.62 && q.b.min.y > -0.05,
      `${s.cs} ${i + 1}: neprojde pod stropem nebo je v podlaze (${q.b.min.y.toFixed(2)}…${q.b.max.y.toFixed(2)})`
    );
  }
}
{
  // vylepšený je jen ten kus, který hráč postavil, ne stejný po sousedech
  const c = G.c,
    k = [c.base.b, c.base.sec, c.base.floor, c.base.flat].join('/'),
    muj = { k: 'ponk', x: 3, z: 4, ry: 0, seed: 1, room: 0 } as any,
    cizi = { ...muj, x: 8 };
  (c.puts[k] ||= []).push(cizi, muj);
  if (!c.own.includes(k)) c.own.push(k);
  (c.stan ||= {}).ponk = k;
  for (const l of [1, 2, 3]) {
    c.stations.ponk = l;
    over(stupenKusu(c, k, muj) === (l > 1 ? l : 0), `ponk ${l}. stupně se kreslí jako ${stupenKusu(c, k, muj)}`);
    over(!stupenKusu(c, k, cizi), 'vylepšil se i ponk po sousedech');
    over(!stupenKusu(c, '9/9/9/1', muj), 'vylepšil se ponk v cizím bytě');
  }
}
// ——— úroda: plody zmizí se sklizní a narostou, až je zase co sklízet ———
nastavSezonu(sezona('kavkaz', 3));
const PLODY = Object.keys(VENKU_D).filter(k => VENKU_D[k].pole);
over(PLODY.length > 6, `málo plodin: ${PLODY}`);
for (const k of PLODY) {
  const a = kus(k, {}),
    b = kus(k, { skl: true });
  over(b.n < a.n, `${k}: po sklizni vypadá stejně (${a.n} a ${b.n})`);
  over(b.n > a.n * 0.2, `${k}: po sklizni zmizí i rostlina (${a.n} a ${b.n})`);
}
let rad = 0;
for (const id of ['baku', 'charkov', 'krasnodar', 'cardzou', 'tbilisi']) {
  const { G } = nova(id, 77);
  S.t = 25 * 1440 + 720;
  G.city = postav(S.cities[id], false);
  const jine: any[] = [];
  (G as any).view = { prekresli: (L: any[]) => jine.push(...L) };
  urodaUlice(G);
  over(!jine.length, `${id}: na nedotčeném poli chybí úroda`);
  const P = G.city.props,
    i = P.findIndex((p, i) => PLODY.includes(p.k) && !p.off && radaZahonu(G, i).length > 1);
  if (i < 0) continue;
  rad++;
  const L = radaZahonu(G, i);
  over(L[0] === i && new Set(L).size === L.length && L.every(n => P[n].k === P[i].k), `${id}: v řadě jsou jiné rostliny`);
  over(
    L.every((n, j) => !j || Math.hypot(P[n].x - P[L[j - 1]].x, P[n].z - P[L[j - 1]].z) < 7),
    `${id}: řada přeskakuje přes pole`
  );
  (G as any).me = { px: P[i].x, pz: P[i].z, moving: false };
  const Z = okolo(G).filter(v => v.d.pole && v.p.k === P[i].k);
  over(Z.length === 2 && Z.some(v => (v as any).rada?.length > 1), `${id}: u pole je ${Z.length} nabídek místo dvou`);
}
over(rad > 2, `málo řad k měření: ${rad}`);
// ——— nádraží: z vlaku i z ulice stejná strana, stejné světlo a velikost podle lidí ———
let stanic = 0,
  velkych = 0;
for (const m of CITIES) {
  const st = stanice(m.id)!;
  over(st.lidi === m.lidi, `${m.cs}: nástupiště počítá s ${st.lidi} lidmi místo ${m.lidi}`);
  const L = naPerone(st),
    lavic = L.filter(q => q[0] === 'lavicka');
  over(
    lavic.every(q => Math.abs(q[3] - Math.PI) < 0.01),
    `${m.cs}: lavička na nástupišti je zády k vlaku`
  );
  if (m.lidi > 90000) velkych++;
}
over(velkych > 100 && velkych < CITIES.length - 20, `velkých nádraží je ${velkych} z ${CITIES.length}`);
for (const m of CITIES.filter((_, i) => i % 5 === 0)) {
  S.t = 18 * 1440 + 720;
  const E = postav(nove(m.id), false),
    T = E.trat,
    cek = E.props.find(p => p.k === 'cekarna' && !p.off);
  if (!T || !cek) continue;
  stanic++;
  over(!!cek.on === topiSe(cek.txt || ''), `${m.cs}: v čekárně se z vlaku svítí jinak než z ulice`);
  // čekárna, cedule i nástupiště leží na téže straně hlavní koleje
  const kde = (p: any) => (T.svisle ? p.x : p.z) - T.hl;
  over(kde(cek) > 0 && T.nast[0] > T.hl, `${m.cs}: čekárna je přes koleje od nástupiště`);
  for (const p of E.props.filter(p => p.k === 'lavicka' && !p.off && kde(p) > 0 && Math.abs(kde(p) - (T.nast[0] + 2.4 - T.hl)) < 1.4 && !T.holo)) {
    const a = T.svisle ? p.x : p.z,
      u = T.svisle ? p.z : p.x;
    if (a > T.nast[1] + 0.8 || u < T.an[0] || u > T.an[1]) continue;
    const celem = T.svisle ? Math.sin(p.ry) : Math.cos(p.ry);
    over(celem < -0.9, `${m.cs}: lavička na nástupišti se dívá od vlaku`);
  }
}
over(stanic > 30, `málo nádraží: ${stanic}`);
// dlouhé jméno se vejde celé a zalomí se mezi slovy
{
  const cely = (t: string) => kus('cedule_stanice', { txt: t }).n;
  over(cely('КОМСОМОЛЬСК-НА-АМУРЕ') > cely('КОМСОМОЛЬСК-НА-А'), 'cedule uřízne Komsomolsk na Amuru');
  over(cely('АЛЕКСАНДРОВСК-САХАЛИНСКИЙ') > cely('АЛЕКСАНДРОВСК-СА') * 1.2, 'cedule uřízne Alexandrovsk Sachalinskij');
  for (const m of CITIES) {
    const b = kus('cedule_stanice', { txt: (m as any).ru.toUpperCase() }).b;
    over(b.max.x - b.min.x < 5.2, `${m.cs}: jméno přečuhuje z cedule (${(b.max.x - b.min.x).toFixed(1)})`);
  }
}
console.log(`stanic ${stanic}, řad ${rad}, plodin ${PLODY.length}`);
konec();
