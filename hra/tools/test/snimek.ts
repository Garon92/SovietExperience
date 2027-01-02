// Snímek z družice: první zůstává, jaký byl; lidé na něm hledají svoje město; a na místě přistání na něj někdo čeká.
import { S, mk } from '../../src/core/state';
import { CITIES, MESTO } from '../../src/data/cities';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { dayN } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { novyClovek, uloz } from '../../src/game/lide';
import { CTVRTI_M } from '../../src/data/moskva';
import { bunky } from '../../src/ui/bunky';
import { ukazat, vyfotZvrchu, mestoNaSnimku, slovoKeSnimku, svitiTed } from '../../src/game/snimek';
import { cekaNaSnimek, mluvKasym, usadKasyma, uKasyma, znackyKasym } from '../../src/game/kasym';
import { moznostiDruh, odpovezDruh } from '../../src/game/druh';
import { PRIH_Z } from '../../src/data/zacatky';
import { nove, objev } from '../../src/game/cestuj';
import { hlavniZ } from '../../src/game/moc';
import { jeVidet } from '../../src/game/svet';
import { konec, nova, osoba, over } from './svet';

const { G } = nova('tula', 4242) as any;
over(!S.sni, 'snímek je dřív než družice');
(S.svit ||= {} as any).tula = 1;
over(vyfotZvrchu() && S.sni!.sv.join() === svitiTed().join() && S.sni!.sv.includes('tula'), 'na snímku není, co svítí');
const prvni = JSON.stringify(S.sni);
(S.svit as any).bratsk = 1;
over(!vyfotZvrchu() && JSON.stringify(S.sni) === prvni, 'druhý start přepsal první snímek');
over(svitiTed().includes('bratsk'), 'dnešní snímek nové světlo nevidí');

// parťáci: každý jednou; komu chybí jeho město, ten ho chce vidět znovu, až se rozsvítí
for (const [n, mesto, jak] of [
  [1, 'bratsk', 'sviti'],
  [2, 'vorkuta', 'tma']
] as const) {
  const q = osoba(G, n, { ver: 50, mood: 0 });
  S.parta.push(q);
  const k = S.lide[q.id];
  k.puv = mesto;
  over(mestoNaSnimku(k) === jak, `${mesto}: čeká se ${jak}`);
  const m = () => moznostiDruh(G, q, 'ptat').find(x => x.id === 'snimek')!;
  over(m() && !m().off, `${mesto}: ukázat nejde: ${m()?.off}`);
  const v = q.ver!,
    o = odpovezDruh(G, q, 'snimek');
  over(q.ver! > v && o.t.length > 5 && !/[{}[\]|]/.test(o.t) && o.t.length <= 90, `${mesto}: ${o.t}`);
  over(!!m().off && !ukazat(k), `${mesto}: jde to pořád dokola`);
  if (jak === 'tma') {
    (S.svit as any)[mesto] = 1;
    over(!m().off, `${mesto}: svítí, a ukázat znovu to nejde`);
    odpovezDruh(G, q, 'snimek');
    over(!!m().off, `${mesto}: potřetí`);
  }
}
for (let i = 0; i < 300; i++)
  for (const j of ['sviti', 'tma', ''] as const) over(slovoKeSnimku('x' + i, j, 'Petropavlovsk-Kamčatskij').length <= 90, 'dlouhá věta');
over(CITIES.length > 300, 'mapa');

// zdálky je vidět totéž z družice, z věže i z vlaku: Moskvu prozradí kterýkoli maják, zatemněné město nikdo nevidí
{
  const bylo = { ...S.svit },
    maj = S.mos?.maj;
  (S.mos ||= { den: 1, maj: {}, pan: {}, vez: {}, vys: {}, pet: 0, st: {}, tun: {}, dole: 0, dnes: {}, byl: {}, pav: {} } as any).maj = {} as any;
  delete (S.svit as any).moskva;
  over(!jeVidet('moskva') && !svitiTed().includes('moskva'), 'Moskva svítí bez jediného majáku');
  over(CTVRTI_M.length === 7, `čtvrtí je ${CTVRTI_M.length}`);
  for (const m of CTVRTI_M.keys()) {
    S.mos!.maj = { [m]: 1 } as any;
    over(jeVidet('moskva') && svitiTed().includes('moskva'), `${m}: maják svítí, a Moskva z družice vidět není`);
    const q = osoba(G, 40, { ver: 50, mood: 0 });
    S.parta.push(q);
    S.lide[q.id].puv = 'moskva';
    over(mestoNaSnimku(S.lide[q.id]) === 'sviti', `${m}: parťák z Moskvy ji na snímku nevidí`);
    S.parta.pop();
  }
  S.mos!.maj = maj || ({} as any);
  for (const { start: m } of KRAJE_SVAZU) {
    S.cities[m] ||= nove(m);
    (S.svit as any)[m] = 1;
    over(jeVidet(m) && svitiTed().includes(m), `${m}: svítí, a vidět není`);
    hlavniZ(m)!.vyhl = 'tma';
    over(!jeVidet(m) && !svitiTed().includes(m), `${m}: zatemněné město je vidět`);
    const q = osoba(G, 41, { ver: 50, mood: 0 }),
      o = S.lide[q.id];
    S.parta.push(q);
    o.puv = m;
    delete (o as any).sni;
    over(mestoNaSnimku(o) === 'tma', `${m}: parťák vidí světlo, které nesvítí`);
    const nab = () => moznostiDruh(G, q, 'ptat').find(x => x.id === 'snimek')!;
    odpovezDruh(G, q, 'snimek');
    over(!!nab().off, `${m}: zatemněný snímek jde ukazovat dokola`);
    delete hlavniZ(m)!.vyhl;
    over(!nab().off && mestoNaSnimku(o) === 'sviti', `${m}: po zatemnění se znovu neukáže`);
    S.parta.pop();
  }
  S.svit = bylo as any;
}
// kdo začínal přistáním, toho po návratu čeká tentýž stařec; kdo jinak, toho nečeká nikdo
over(!uKasyma() && !cekaNaSnimek(), 'stařec čeká na každého');
over(PRIH_Z.o_jurta.o.map(v => v.ok.z?.kas).join() === '1,2,3', 'odpověď u čaje se neuloží');
const m = 'tula~n.orbita';
S.cities[m] = nove(m);
objev(m);
S.city = m;
S.kasym = { m, o: 2 };
G.city = { zac: { jurta: [98, 43], kopec: [62, 42] }, props: [], lvl: G.city.lvl };
G.street = [];
G.floor = null;
G.mode = 'volno';
G.npc = (n: any, p: any, L: any[]) => {
  const u = { id: n.id, npc: n, x: p[0], z: p[1], face() {}, play() {}, head: [0, 0, 0], st: 'klid' };
  L.push(u);
  return u;
};
usadKasyma(G);
usadKasyma(G);
over(G.street.length === 1, `starců je ${G.street.length}`);
G.act = (_p: any, _n: any, f: () => void) => f();
G.me = { x: 97, z: 43, face() {} };
S.t = Math.floor(S.t / 1440) * 1440 + 23 * 60;
over(
  znackyKasym(G).some(x => x.k === 'kasblik'),
  'po tmě se z kopce nedá odpovědět'
);
S.t += 12 * 60;
over(!znackyKasym(G).length, 've dne se bliká');
let sit: any;
G.spust = (v: any) => (sit = v.s);
over(mluvKasym(G, G.street[0]) && sit?.id === 'kasym' && sit.plati(), 'setkání nezačne');
for (const o of [1, 2, 3] as const) {
  S.kasym!.o = o;
  delete S.kasym!.k;
  sit = null;
  mluvKasym(G, G.street[0]);
  const v = sit.o[0];
  over(sit.t.length <= 90 && v.cs.length <= 26 && v.ok.t.length <= 90, `${o}: text se nevejde (${v.ok.t.length})`);
  v.ok.fce();
  over(!!S.kasym!.k && !cekaNaSnimek(), `${o}: snímek mu nezůstal`);
  over(
    znackyKasym(G).some(x => x.k === 'kassni'),
    `${o}: snímek v jurtě není vidět`
  );
}
// snímek počká, ale miska je i při tom jedna za den, stejně velká a stejně dlouhá jako jindy
{
  delete S.sni;
  delete S.kasym!.k;
  S.kasym!.caj = 0;
  vyfotZvrchu();
  sit = null;
  mluvKasym(G, G.street[0]);
  const caj = sit.o[1].ok;
  over(caj.food > 0 && caj.water > 0 && caj.warm > 0 && Math.round(caj.h * 60) === 20, `čaj u snímku: ${JSON.stringify(caj)}`);
  const f0 = S.food,
    w0 = S.water;
  Object.assign(S, { food: 20, water: 20, warm: 20 });
  const t0 = S.t;
  delete S.kasym!.k;
  S.kasym!.k = 1;
  mluvKasym(G, G.street[0]);
  over(S.food - 20 === caj.food && S.water - 20 === caj.water && S.warm - 20 === caj.warm, 'miska se snímkem a bez něj není stejná');
  S.t = t0;
  delete S.kasym!.k;
  S.kasym!.caj = 0;
  Object.assign(S, { food: f0, water: w0 });
  caj.fce();
  over(S.kasym!.caj === dayN(), 'čaj se nezapsal');
  sit = null;
  mluvKasym(G, G.street[0]);
  over(
    sit?.o[0].cs === 'Ukázat mu snímek' && !['food', 'water', 'warm', 'h'].some(k => sit.o[1].ok[k]),
    'druhá miska týž den, nebo snímek už nejde ukázat'
  );
  over(sit.o[1].cs.length <= 26 && sit.o[1].ok.t.length <= 90, 'text se nevejde');
  S.kasym!.k = 1;
}
// čaj jednou za den
sit = null;
Object.assign(S, { food: 40, water: 40, warm: 40 });
S.kasym!.caj = 0;
mluvKasym(G, G.street[0]);
const f1 = S.food;
over(f1 > 40 && !sit, 'čaj nic nedá');
mluvKasym(G, G.street[0]);
over(S.food === f1, 'čaj jde pít donekonečna');
void mk;
// kdo se k hráči přidá, na svoje město nezapomene: ani v partě, ani doma, a ani když ho hráč odveze jinam
for (const [n, { start }] of KRAJE_SVAZU.entries())
  for (const kam of ['parta', 'doma'] as const)
    for (const svitilo of [true, false]) {
      const { G } = nova(start, 300 + n) as any,
        kdo = `${start}, ${kam}, ${svitilo ? 'svítí' : 'tma'}`;
      S.svit = (svitilo ? { [start]: 1 } : {}) as any;
      vyfotZvrchu();
      const c = novyClovek(start + '/c' + n, rng(n + 5), MESTO[start].kraj);
      if (c.prani === 'domu') c.prani = c.pn = undefined;
      uloz(c);
      const pred = mestoNaSnimku(c),
        kdoTo = { c, id: c.id } as any;
      // stojí u hráče na ulici, takže se pro partu nehledá nové místo
      G.units = [{ npc: kdoTo }];
      const q = G.recruit(kdoTo, kam);
      if (!q) {
        over(false, `${kdo}: nepřidá se`);
        continue;
      }
      over(c.mesto === '', `${kdo}: pořád chodí po svém městě`);
      over(pred === (svitilo ? 'sviti' : 'tma') && mestoNaSnimku(c) === pred, `${kdo}: před náborem ${pred}, potom ${mestoNaSnimku(c)}`);
      // ptá se u sebe doma: je u toho i ten, kdo zůstává v bytě
      G.isHome = () => true;
      const o = odpovezDruh(G, q, 'snimek');
      over(o.t === slovoKeSnimku(c.id, pred, MESTO[start].cs).replace(/\{([^|}]*)\|([^}]*)\}/g, c.f ? '$2' : '$1'), `${kdo}: říká „${o.t}“`);
      over(ukazat(c) === false, `${kdo}: jde to pořád dokola`);
      (S.svit as any)[start] = 1;
      over(ukazat(c) === !svitilo, `${kdo}: po rozsvícení ${svitilo ? 'chce totéž znovu' : 'už to vidět nechce'}`);
      // odejde, usadí se jinde a přidá se znovu: odkud je, se tím nemění. Kam chce domů, to platí víc
      c.mesto = 'omsk';
      G.novyCrew(c);
      over(c.puv === start && mestoNaSnimku(c) === 'sviti', `${kdo}: po návratu je z města ${c.puv}`);
      S.vezu = [{ id: c.id, kam: 'vorkuta' } as any];
      over(mestoNaSnimku(c) === (start === 'vorkuta' ? 'sviti' : 'tma'), `${kdo}: domů chce jinam, než odkud je na snímku`);
    }
// shluk světel: střed každého patří jen jemu, a kdo míří vedle, tomu se ozve nejbližší
{
  const r = rng(77),
    uvnitr = (P: [number, number][], x: number, y: number) =>
      P.length > 2 && P.every((p, i) => (P[(i + 1) % P.length][0] - p[0]) * (y - p[1]) - (P[(i + 1) % P.length][1] - p[1]) * (x - p[0]) >= -1e-6);
  for (const n of [1, 5, 60, 340]) {
    const B = Array.from({ length: n }, () => [r.f(0, 900), r.f(0, 600)] as [number, number]),
      P = bunky(B, 14);
    B.forEach((b, i) =>
      over(uvnitr(P[i], 0, 0) && B.every((c, j) => j === i || !uvnitr(P[j], b[0] - c[0], b[1] - c[1])), `${n} světel: střed ${i} patří jinému`)
    );
    for (let k = 0; k < 400; k++) {
      const x = r.f(0, 900),
        y = r.f(0, 600),
        V = B.map((b, i) => [Math.hypot(b[0] - x, b[1] - y), i] as const).sort((a, b) => a[0] - b[0]),
        kde = B.flatMap((b, i) => (uvnitr(P[i], x - b[0], y - b[1]) ? [i] : []));
      over(V[0][0] > 14 || kde.includes(V[0][1]), `${n} světel: v [${x.toFixed(0)}, ${y.toFixed(0)}] se nejbližší neozve`);
      over(kde.length < 2, `${n} světel: ozvou se dvě najednou`);
    }
  }
}
konec();
