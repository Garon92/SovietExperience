// Snímek z družice: první zůstává, jaký byl; lidé na něm hledají svoje město; a na místě přistání na něj někdo čeká.
import { S, mk } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { ukazat, vyfotZvrchu, mestoNaSnimku, slovoKeSnimku, svitiTed } from '../../src/game/snimek';
import { cekaNaSnimek, mluvKasym, usadKasyma, uKasyma, znackyKasym } from '../../src/game/kasym';
import { moznostiDruh, odpovezDruh } from '../../src/game/druh';
import { PRIH_Z } from '../../src/data/zacatky';
import { nove, objev } from '../../src/game/cestuj';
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
  k.mesto = mesto;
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
konec();
