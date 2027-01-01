// Přes moře se nechodí po asfaltu: na Sachalin, Kurily a Novou zemi i přes Kaspik vede přívoz, po ostrově samotném silnice. Auto na
// palubě nic nespálí, kolem hráče je tam moře a rozpis přepadení dá dohromady přesně to, co říká karta.
import { kusy, S } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { okoli } from '../../src/data/mista';
import * as D from '../../src/game/doprava';
import type { Auto } from '../../src/game/obchod';
import { konec, nova, over } from './svet';

const PEVNINA = ['sovetskaja-gavan', 'vladivostok', 'nachodka', 'chabarovsk', 'nikolajevsk-na-amuru', 'komsomolsk-na-amuru', 'moskva', 'jakutsk'],
  SEVER = ['archangelsk', 'severodvinsk', 'narjan-mar', 'amderma', 'murmansk'],
  SACHALIN = ['juzno-sachalinsk', 'alexandrovsk-sachalinskij', 'ocha'],
  KURILY = ['juzno-kurilsk'],
  ZEME = ['belusja-guba'],
  vuz = (t: string, kde: string): Auto =>
    ({ id: 'a' + t, t, kde, st: 100, nak: [kusy(t === 'uaz' ? 'kanystr' : 'ropa', 400)], up: [] }) as unknown as Auto;
for (const id of [...PEVNINA, ...SEVER, ...SACHALIN, ...KURILY, ...ZEME])
  over(
    CITIES.some(c => c.id === id),
    `${id} na mapě není`
  );

// ═════════ z břehu na břeh vždycky přívozem, po pořadí a tam i zpátky stejně ═════════
let plaveb = 0;
const pres = (A: string[], B: string[], kolik: number[]) => {
  for (const a of A)
    for (const b of B)
      for (const [x, y] of [
        [a, b],
        [b, a]
      ]) {
        const s = D.poSouse(x, y),
          zp = D.poSouse(y, x),
          U = s.U || [];
        plaveb++;
        over(
          s.voda > 20 && kolik.includes(U.filter(q => q.voda).length),
          `${x} → ${y}: po vodě ${s.voda} km, plavby ${U.filter(q => q.voda).length}`
        );
        over(U[0].a === x && U.at(-1)!.b === y && U.every((q, i) => !i || U[i - 1].b === q.a), `${x} → ${y}: kusy na sebe nenavazují`);
        over(Math.abs(s.km + s.voda - zp.km - zp.voda) < 2, `${x} ↔ ${y}: tam ${s.km + s.voda}, zpátky ${zp.km + zp.voda}`);
        over(D.kmCesty(x, y) === s.km + s.voda, `${x} → ${y}: „odsud“ říká ${D.kmCesty(x, y)} km`);
      }
};
nova('vorkuta', 4242);
pres(PEVNINA, SACHALIN, [1]);
pres(PEVNINA, KURILY, [2]);
pres(SACHALIN, KURILY, [1]);
pres([...SEVER, 'moskva', 'vorkuta'], ZEME, [1]);
// po ostrově a na pevnině se nikam nepluje, ani do malých míst kolem
for (const a of SACHALIN) for (const b of SACHALIN) if (a !== b) over(!D.poSouse(a, b).voda, `${a} → ${b}: po ostrově přívozem`);
for (const a of PEVNINA) for (const b of PEVNINA) if (a !== b) over(!D.poSouse(a, b).voda, `${a} → ${b}: po pevnině přívozem`);
for (const u of [...SACHALIN, ...KURILY, ...ZEME, 'sovetskaja-gavan'])
  for (const m of okoli(u)) {
    over(!D.poSouse(u, m.id).voda, `${u} → ${m.cs}: kousek za město přívozem`);
    const jinam = u === 'sovetskaja-gavan' ? 'ocha' : 'moskva';
    over(D.poSouse(m.id, jinam).voda > 0, `${m.cs} → ${jinam}: z ostrova po silnici`);
  }

// ═════════ plán: spotřeba a čas jen za to, co se opravdu jede, kolem je moře a rozpis přepadení sedí ═════════
let planu = 0,
  odectu = 0;
const soucet = (c: D.Cesta) =>
  (c.zneb || []).reduce((n, [, v]) => {
    const m = /^([−+]?)(\d+) %$/.exec(v);
    return m ? n + (m[1] === '−' ? -1 : 1) * +m[2] : n;
  }, 0);
for (const [od, L] of [
  ['juzno-sachalinsk', ['juzno-kurilsk', 'sovetskaja-gavan', 'chabarovsk', 'ocha', 'nikolajevsk-na-amuru']],
  ['sovetskaja-gavan', ['juzno-sachalinsk', 'alexandrovsk-sachalinskij', 'juzno-kurilsk', 'vladivostok']],
  ['archangelsk', ['belusja-guba', 'moskva']],
  ['baku', CITIES.filter(c => D.poSouse('baku', c.id).voda).map(c => c.id)]
] as [string, string[]][]) {
  const { G } = nova(od, 4242);
  S.t = 18 * 1440 + 600;
  const a = vuz('uaz', od);
  S.auta = [a] as any;
  for (const kam of L)
    for (const auto of [null, a]) {
      const c = D.planCesty(G, kam, auto, od, false),
        s = D.poSouse(od, kam),
        U = D.usekyCesty(c, od),
        jak = `${od} → ${kam} ${auto ? 'autem' : 'pěšky'}: `;
      planu++;
      over((c.voda || 0) === s.voda, jak + `po vodě ${c.voda}, má být ${s.voda}`);
      over(U.some(q => q[1] === 'more') === s.voda > 0, jak + 'kolem je ' + JSON.stringify(U));
      if (auto && !s.km) over(!c.pal, jak + `na palubě pálí ${c.pal}`);
      if (auto && s.km && c.pal) {
        const poZemi = D.planCesty(G, kam, auto, od, false).km - s.voda;
        over(c.pal[1] <= poZemi * 0.02 + 3, jak + `na ${poZemi} km po souši spálí ${c.pal[1]}`);
      }
      if (c.neb > 1) over(soucet(c) === c.neb, jak + `karta říká ${c.neb} %, rozpis ${soucet(c)}: ${JSON.stringify(c.zneb)}`);
      if (!s.km) over(!c.neb && c.zneb!.every(q => !/^\d/.test(q[1])), jak + 'na palubě se počítá s přepadením: ' + JSON.stringify(c.zneb));
      if (s.voda && s.km > 100) odectu += +c.zneb!.some(q => /na přívozu/.test(q[0]));
      if (s.voda) {
        const plaveb = s.U!.filter(x => x.voda).length,
          R = plaveb > 1 ? /^přívozem \d×/ : od === 'baku' && kam !== 'belusja-guba' ? /^přívoz Baku/ : /^přívoz na /;
        over(
          c.rych!.some(q => R.test(q[0])),
          jak + 'rozpis cesty: ' + JSON.stringify(c.rych)
        );
      }
    }
}
over(planu > 200 && plaveb > 60 && odectu > 100, `plánů ${planu}, plaveb ${plaveb}, odečtů za přívoz ${odectu}`);
// koleje přes moře nevedou
for (const k of [...SACHALIN, ...KURILY]) over(!D.poKolejich('chabarovsk', k, false), `Chabarovsk – ${k} po kolejích`);
konec();
