// Ulice nelže: co činnost venku slibuje, to z ní padne, a co z ní padá, to slibuje. Hodiny ukazují čas hry a led je jen, když mrzne.
import { S } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { KRAJE } from '../../src/data/kraje';
import { VENKU_D, hodinyUlice } from '../../src/game/venku';
import { klicVenku } from '../../src/game/mojeulice';
import { sezona } from '../../src/world/sezona';
import { JDOU } from '../../src/world/hodiny';
import { konec, nova, over } from './svet';

const { G } = nova('saratov', 41);
let cinnosti = 0,
  veci = 0;
const bezPadu: string[] = [];
for (const [k, d0] of Object.entries(VENKU_D)) {
  for (const d of new Set([d0, d0.jinak?.({ k, x: 5, z: 5, ry: 0, on: true, broken: true } as any)]))
    if (d?.f) {
      cinnosti++;
      const padlo: Record<string, number> = {};
      let chyba = '';
      const N = 240;
      for (let i = 0; i < N; i++) {
        S.nrg = S.warm = 60;
        S.food = S.water = 60;
        S.hp = 90;
        try {
          const v = d.f(G, { k, x: 5, z: 5, ry: 0, seed: i } as any);
          for (const j of new Set(((v && v.dej) || []).map(q => q[0]))) padlo[j] = (padlo[j] || 0) + 1;
        } catch (e) {
          chyba = String(e);
          break;
        }
      }
      if (chyba) {
        bezPadu.push(k);
        continue;
      }
      const da = d.da || [],
        mozna = d.mozna || [];
      for (const i of Object.keys(padlo)) {
        veci++;
        over(!!ITEMS[i], `${k}: dává ${i}, které neexistuje`);
        // co se najde jen zřídka, to je překvapení a nikde se neslibuje
        if (padlo[i] / N > 0.3)
          over(
            da.includes(i) || mozna.includes(i),
            `${k} „${d.cs}“: padá z toho ${ITEMS[i]?.cs} (${Math.round((padlo[i] / N) * 100)} %), ale nikde to není napsané`
          );
        if (da.includes(i)) over(padlo[i] / N > 0.45, `${k} „${d.cs}“: slibuje ${ITEMS[i]?.cs}, padne jen v ${Math.round((padlo[i] / N) * 100)} %`);
      }
      for (const i of [...da, ...mozna]) over(!!padlo[i], `${k} „${d.cs}“: slibuje ${i}, ale nikdy to nedá`);
    }
}
// rozhledny otevírají výhled v okně hry, bez něj se nedají vyzkoušet
over(bezPadu.length < 13, 'bez okna hry nešlo vyzkoušet: ' + bezPadu);
over(cinnosti > 60 && veci > 25, `vzorek je malý: činností ${cinnosti}, věcí ${veci}`);
// ——— led a rampouchy ———
for (const q of KRAJE)
  for (const obd of [0, 1, 2, 3]) {
    const s = sezona(q.id, obd);
    if (s.led) over(s.mrzne, `${q.id} ${obd}: řeka zamrzlá, ale nemrzne`);
    if (obd === 2) over(!s.led || s.snih > 0.5, `${q.id}: v létě led bez sněhu`);
  }
over(
  KRAJE.some(q => !sezona(q.id, 2).mrzne),
  'v létě mrzne všude'
);
// ——— hodiny na ulici ———
{
  const p: any = { k: 'hodiny_ulice', x: 9.5, z: 9.5, ry: 0 },
    E = G.city;
  E.props.push(p);
  let ukazuje = -1;
  G.view.jdouHodiny = (L: any[], t: number) => void (ukazuje = L.some(q => q.txt === JDOU) ? t : -1);
  const klic = klicVenku(E, E.props.length - 1, p);
  hodinyUlice(G);
  over(p.txt === undefined, 'nenatažené hodiny jdou');
  (G.c.venku ||= {})[klic] = S.t + 600;
  hodinyUlice(G);
  over(p.txt === JDOU && ukazuje === S.t, 'natažené hodiny nejdou podle času hry');
  S.t += 700;
  hodinyUlice(G);
  over(p.txt === String((S.t - 100) % 720), `hodiny se zastavily na ${p.txt}, má být ${(S.t - 100) % 720}`);
}
console.log(`činností ${cinnosti}, věcí ${veci}, nešlo zkusit: ${bezPadu.join(' ') || 'nic'}`);
konec();
