// Moskva je velkoměsto: v každé čtvrti stojí domy hustě, do všech se dá dojít a za okrajem město pokračuje. Kdo ji už zná, tomu nic nezmizí.
import { konec, nova, over, presun } from './svet';
import { postav } from '../../src/game/svet';
import { klicVenku } from '../../src/game/mojeulice';
import { klicVeci, odnes, Estate, Prop } from '../../src/world/estate';
import { makeMesto } from '../../src/world/mesto2';
import { domyOkraje, paterNaDohled, rozvrhOkraje, stranyMesta, VELKOMESTO, ZA_MESTEM } from '../../src/world/mesto-okraj';
import { casti, okoli } from '../../src/data/mista';
import { CITIES } from '../../src/data/cities';
import { kvartal } from '../../src/world/mesto-dole';
import { jeVestibul } from '../../src/world/metro-vestibul';
import { Vyhled } from '../../src/world/moskva-vyhled';
import { VEZ_D, VEZ_L } from '../../src/world/moskva-vez';
import { Floor } from '../../src/world/interior';
import { PROPS } from '../../src/world/props';
import { rng } from '../../src/core/rng';
import { S } from '../../src/core/state';

type Q4 = [number, number, number, number];
const obrys = (b: Estate['blds'][0]): Q4 => [b.x, b.z, b.x + (b.dir ? b.D : b.L), b.z + (b.dir ? b.L : b.D)],
  pres = (a: Q4, b: Q4, m = 0) => a[0] < b[2] - m && b[0] < a[2] - m && a[1] < b[3] - m && b[1] < a[3] - m,
  znak = (p: Prop) => `${p.k}|${p.x.toFixed(1)}|${p.z.toFixed(1)}`,
  jm = (c: number) => 'moskva' + (c ? '#' + (c + 1) : ''),
  // čísla jdou po ulicích a nový soused zavře okna, která by koukala do jeho zdi; jinak se starý dům nesmí hnout
  kostra = (b: Estate['blds'][0]) => JSON.stringify({ ...b, no: 0, slep: 0 });

// ——— domy: staré zůstaly, nové přibyly a ke každému se dojde ———
for (let c = 0; c < 7; c++)
  for (const s0 of [4242 + c * 13, 90210 + c * 7]) {
    const O = { kraj: 'moskva', vel: 3, n: 30, tags: [], cast: c, obd: 0, ruin: 0.3 } as any,
      A = makeMesto(s0, O),
      E = makeMesto(s0, { ...O, husto: true }),
      kde = `čtvrť ${c}, semínko ${s0}`;
    over(
      A.blds.every((b, i) => kostra(b) === kostra(E.blds[i])),
      `${kde}: starý dům se změnil`
    );
    over(E.blds.length >= A.blds.length * 1.8, `${kde}: domů je jen ${E.blds.length} místo ${A.blds.length}`);
    const D = E.lvl.dosah(E.start![0], E.start![1]),
      ne = E.entries.filter(e => !D[E.lvl.i(...e.out)]).length;
    over(!ne, `${kde}: k ${ne} vchodům se nedá dojít`);
    over(
      E.blds.every((_, i) => E.entries.some(e => e.b === i)) || A.blds.some((_, i) => !A.entries.some(e => e.b === i)),
      `${kde}: do nového domu nevedou dveře`
    );
    const B = E.blds.map(obrys);
    for (let i = A.blds.length; i < B.length; i++) {
      over(!B.some((q, j) => j !== i && pres(q, B[i])), `${kde}: dům ${i} stojí v jiném`);
      over(B[i][0] >= 0 && B[i][1] >= 0 && B[i][2] <= E.w && B[i][3] <= E.h, `${kde}: dům ${i} čouhá z mapy`);
      over(!E.roads.some(q => pres(q as unknown as Q4, B[i], 0.5)), `${kde}: dům ${i} stojí na silnici`);
    }
    const N = new Set(E.lvl.boxes.map(b => b.id));
    over(!A.lvl.boxes.some(b => !N.has(b.id)), `${kde}: na ulici chybí skříň, která tam byla`);
    // ——— za okrajem ———
    const P = rozvrhOkraje(E);
    over(P.length > 20, `${kde}: za okrajem je jen ${P.length} bloků`);
    for (const s of ['S', 'J', 'Z', 'V']) over(P.filter(b => b.s === s).length >= 4, `${kde}: na straně ${s} město končí`);
    P.forEach((b, i) => {
      over(!pres(b.q, [0, 0, E.w, E.h]), `${kde}: blok za okrajem leží v mapě`);
      over(!P.some((q, j) => j > i && pres(q.q, b.q)), `${kde}: bloky za okrajem se kryjí`);
      const r = rng(s0 + i);
      for (const d of domyOkraje(E, b, r).domy) {
        over(
          d.x - d.w / 2 > b.q[0] - 0.1 && d.x + d.w / 2 < b.q[2] + 0.1 && d.z - d.d / 2 > b.q[1] - 0.1 && d.z + d.d / 2 < b.q[3] + 0.1,
          `${kde}: dům čouhá z bloku za okrajem`
        );
        // z jihu a z východu se kouká přes ně: nesmí zakrýt ulici, po které hráč chodí
        const dal = Math.max(d.z - d.d / 2 - E.h, d.x - d.w / 2 - E.w);
        if ((b.s === 'J' || b.s === 'V') && typeof d.co !== 'string')
          over(d.co.pater <= Math.max(1, paterNaDohled(dal)), `${kde}: dům ${d.co.pater} pater vysoký zakryje kus města`);
      }
    });
  }

// ——— velká města v krajích: za posledním domem není hned les, menší krajské má otevřenou jen jednu stranu ———
{
  const { G } = nova('vorkuta', 41);
  let velka = 0;
  for (const m of CITIES.filter(m => m.n >= 17 && m.id !== 'moskva'))
    for (const id of casti(m.id)) {
      presun(G, id);
      const E = postav(S.cities[id], false),
        ST = stranyMesta(E),
        P = rozvrhOkraje(E);
      velka++;
      over(E.cele === m.n, `${id}: čtvrť neví, jak velké je její město`);
      over(ST.length === (m.n >= VELKOMESTO || E.kraj === 'stred' ? 4 : m.n >= 22 ? 3 : 2), `${id}: zástavba je na ${ST.length} stranách`);
      for (const s of ['S', 'J', 'Z', 'V'] as const) {
        const L = P.filter(b => b.s === s),
          voda = (E.voda || []).some(q => (s === 'J' ? Math.max(q[1], q[3]) >= E.h - 1 : s === 'S' ? Math.min(q[1], q[3]) <= 1 : false));
        // u vody se bydlí na druhé straně: u menšího města se na ni zástavba nesmí vyplýtvat
        over(!(voda && ST.includes(s) && m.n < VELKOMESTO && E.kraj !== 'stred'), `${id}: zástavba je na straně ${s}, kde je voda`);
        over(ST.includes(s) ? voda || L.length >= 2 : !L.length, `${id}: na straně ${s} je ${L.length} bloků`);
      }
      P.forEach((b, i) => {
        over(!pres(b.q, [0, 0, E.w, E.h]), `${id}: blok za okrajem leží v mapě`);
        over(!P.some((q, j) => j > i && pres(q.q, b.q)), `${id}: bloky za okrajem se kryjí`);
        // krajina začíná až za posledním domem
        over(Math.max(-b.q[0], b.q[2] - E.w, -b.q[1], b.q[3] - E.h) < ZA_MESTEM, `${id}: blok stojí v kopcích`);
      });
    }
  over(velka > 100, `velkých čtvrtí je jen ${velka}`);
  // vesnice a základny kolem velkých měst ale stojí v krajině, ne mezi paneláky
  const druhy = new Set<string>();
  for (const m of CITIES)
    for (const k of okoli(m.id)) {
      if (druhy.has(k.typ + (m.id === 'moskva'))) continue;
      druhy.add(k.typ + (m.id === 'moskva'));
      presun(G, k.id);
      const E = postav(S.cities[k.id], false);
      over(stranyMesta(E).length === (k.typ === 'vystava' ? 4 : 0), `${k.id} (${k.typ}): kolem malého místa stojí velkoměsto`);
    }
  over(druhy.size > 25, `druhů malých míst je jen ${druhy.size}`);
  for (const m of CITIES.filter(m => m.n < 14).slice(0, 12)) {
    presun(G, m.id);
    const E = postav(S.cities[m.id], false);
    if (E.kraj !== 'stred') over(!stranyMesta(E).length, `${m.id}: malé město má kolem sebe velkoměsto`);
  }
}

// ——— bloky domů při pohledu z výšky ———
for (let i = 0; i < 160; i++) {
  const r = rng(i * 31 + 5),
    w = 24 + (i % 7) * 7,
    h = 24 + (i % 5) * 8,
    K = kvartal(r, 10, -20, 10 + w, -20 + h),
    q = (d: any): Q4 => [d.x - d.w / 2, d.z - d.d / 2, d.x + d.w / 2, d.z + d.d / 2];
  over(
    K.domy.every(d => q(d)[0] > 9.9 && q(d)[1] > -20.1 && q(d)[2] < 10.1 + w && q(d)[3] < -19.9 + h),
    `blok ${i}: dům čouhá do ulice`
  );
  over(!K.domy.some((a, j) => K.domy.some((b, k) => k > j && pres(q(a), q(b)))), `blok ${i}: domy stojí v sobě`);
}

// ——— výhled z věže: dům pod ní nezakryje podlahu, po které hráč chodí ———
for (let i = 0; i < 4000; i++) {
  const r = rng(i * 7 + 1),
    s = r.f(0.17, 0.6),
    h = r.f(9, 21),
    [x, z, w, d] = [r.f(-70, 70), r.f(-70, 70), r.f(8, 60), r.f(8, 40)],
    H = Vyhled.prototype.strop.call({ s, h } as any, x, z, w, d),
    [a, b] = [VEZ_L / 2, VEZ_D / 2];
  if (Math.abs(x) * s < a + (w / 2) * s && Math.abs(z) * s < b + (d / 2) * s) continue;
  // vrcholky střechy, které jsou nad podlahou, se promítnou po směru pohledu na její rovinu
  const top = Math.min(H, 60) * s - h;
  let kryje = false;
  for (let y = 0.2; y <= top; y += 0.4)
    for (const u of [-0.5, -0.25, 0, 0.25, 0.5])
      for (const v of [-0.5, -0.25, 0, 0.25, 0.5]) kryje ||= Math.abs((x + u * w) * s - y / 0.92) < a && Math.abs((z + v * d) * s - y / 0.92) < b;
  over(!kryje, `výhled ${i}: dům zakryje podlahu`);
  over(H > 0, `výhled ${i}: dům by musel být celý pod zemí`);
}

// ——— stará uložená hra: co hráč odnesl a vybral, zůstane odnesené a vybrané, a nic jiného nezmizí ———
for (let c = 0; c < 7; c++) {
  const { G } = nova('vorkuta', 300 + c);
  presun(G, jm(c));
  const C = S.cities[jm(c)],
    r = rng(c + 9);
  C.hust = 0;
  delete C.zab;
  const A = postav(C, false),
    stale = A.props.slice(0, A.stale).map((p, i) => [p, i] as const),
    vezmi = stale.filter(([p]) => !p.off && PROPS[p.k].solid && r() < 0.12).slice(0, 25),
    vybrane = stale.filter(([p]) => !p.off && !p.sez && !p.dar && r() < 0.1).slice(0, 25);
  over(vezmi.length > 5 && vybrane.length > 5, `čtvrť ${c}: není co odnést`);
  C.gone = Object.fromEntries(vezmi.map(([p, i]) => [klicVeci(A, i), /strom|smrk|topol|briza/.test(p.k) ? 2 : 1])) as any;
  C.venku = Object.fromEntries(vybrane.map(([p, i]) => [klicVenku(A, i, p), 1e9]));
  C.gone!['byt|1/0/0/0'] = 1;
  C.seen = btoa('\x01');
  const B0 = A.blds.map(kostra),
    pryc = new Set(vezmi.map(([p]) => znak(p)));
  delete C.hust;
  const E = postav(C, false),
    pred = new Map(E.props.map((p, i) => [i, [p, znak(p), !!p.off] as const])),
    kv = new Set(
      E.props
        .map((p, i) => [klicVenku(E, i, p), znak(p)] as const)
        .filter(([k]) => C.venku![k])
        .map(q => q[1])
    );
  over((C.hust as any) === 1, `čtvrť ${c}: nedostavěla se`);
  over(
    B0.every((b, i) => b === kostra(E.blds[i])),
    `čtvrť ${c}: v uložené hře se změnil starý dům`
  );
  over(C.gone!['byt|1/0/0/0'] === 1, `čtvrť ${c}: ztratil se zápis o bytě`);
  odnes(E, C.gone!);
  const zmizelo = [...pred.values()].filter(([p, z, off]) => !off && (p.off || znak(p) !== z)).map(q => q[1]);
  over(
    zmizelo.every(z => pryc.has(z)),
    `čtvrť ${c}: zmizelo i to, co hráč neodnesl: ${zmizelo.filter(z => !pryc.has(z)).slice(0, 3)}`
  );
  const zbylo = E.props.filter(p => !p.off && pryc.has(znak(p))).map(znak);
  over(!zbylo.length, `čtvrť ${c}: vrátilo se, co hráč odnesl: ${zbylo.slice(0, 3)}`);
  const V = new Set(vybrane.map(([p]) => znak(p))),
    tam = [...V].filter(z => [...pred.values()].some(q => q[1] === z));
  over(tam.every(z => kv.has(z)) && [...kv].every(z => V.has(z)), `čtvrť ${c}: vybrané jsou jiné věci než dřív`);
  // podruhé už se nic nepřevádí
  const g = JSON.stringify([C.gone, C.venku]);
  postav(C, false);
  over(g === JSON.stringify([C.gone, C.venku]), `čtvrť ${c}: záznamy se převedly dvakrát`);
}

// ——— vestibul metra: ode dveří se dojde k eskalátoru i k pokladně, do šachty se nespadne ———
for (const kraj of ['moskva', 'sever', 'stred'])
  for (let i = 0; i < 12; i++) {
    const E = makeMesto(700 + i * 17, {
        kraj,
        vel: 3,
        n: 30,
        tags: kraj === 'moskva' ? [] : ['metro'],
        cast: kraj === 'moskva' ? i % 7 : 0,
        obd: 0,
        ruin: 0.3
      } as any),
      b = E.blds.find(b => b.kind === 'metro');
    if (!b) continue;
    const F = new Floor(b, 0, 0, 40 + i, { kraj } as any),
      L = F.lvl,
      R = F.rooms.find(q => jeVestibul(b, 0, q)),
      kde = `metro ${kraj} ${i}`;
    over(R, `${kde}: nemá halu`);
    over(F.down, `${kde}: nemá kudy dolů`);
    if (!R || !F.down) continue;
    const [x, z] = F.down.at,
      D = L.dosah(x, z);
    over(L.free(x, z), `${kde}: před eskalátorem něco stojí`);
    over(
      F.down.tiles.every(p => !L.free(...p)),
      `${kde}: do šachty se dá spadnout`
    );
    let nedojde = 0;
    for (const Q of F.rooms) for (let b = Q.z0; b < Q.z1; b++) for (let a = Q.x0; a < Q.x1; a++) if (L.free(a, b) && !D[L.i(a, b)]) nedojde++;
    over(nedojde < 3, `${kde}: k eskalátoru se nedojde z ${nedojde} políček`);
  }

// ——— místnost má to, podle čeho se pozná: kotelna kotel, úřad přepážky, lázně bazén ———
{
  const HLAVNI: Record<string, string> = {
      kotle: 'kotel_parni',
      prepazky: 'prepazka',
      turbiny: 'turbina',
      bazen: 'bazen',
      lazen: 'vana_lecebna',
      recepce: 'recepce',
      herna: 'kulecnik',
      bar: 'bar'
    },
    je: Record<string, [number, number]> = {},
    { G } = nova('vorkuta', 52),
    byl: Record<string, number> = {};
  for (const m of CITIES.filter((_, i) => i % 9 === 1)) {
    presun(G, m.id);
    const E = postav(S.cities[m.id], false);
    for (const b of E.blds) {
      if (!b.kind || (byl[b.kind + m.kraj] = (byl[b.kind + m.kraj] || 0) + 1) > 2) continue;
      // v panelácích tyhle místnosti nejsou, jen malý sklep s kamny
      if (/^p\d|stalinka|vez|vysotka|chalupa|drevak|mestan/.test(b.kind)) continue;
      for (let f = 0; f < Math.min(b.floors, 2); f++) {
        let F: Floor;
        try {
          F = new Floor(b, 0, f, 900 + b.id * 7 + f, { kraj: m.kraj } as any);
        } catch {
          continue;
        }
        for (const R of F.rooms) {
          const co = HLAVNI[R.type];
          if (!co) continue;
          const q = (je[R.type] ||= [0, 0]);
          q[0]++;
          if (F.puts.some(p => p.room === R.id && p.k === co)) q[1]++;
        }
      }
    }
  }
  for (const [t, co] of Object.entries(HLAVNI)) {
    const [n, k] = je[t] || [0, 0];
    over(n && k >= n * 0.95, `${t}: ${co} stojí jen v ${k} z ${n} místností`);
  }
}
konec();
