// Bohatství: v Moskvě se najdou lepší věci než v Jakutsku, byty podle toho vypadají a rada, kde hledat, s tím počítá.
import { over, konec, nova } from './svet';
import { Floor } from '../../src/world/interior';
import { ITEMS } from '../../src/data/items';
import { LOOT } from '../../src/data/items';
import { CITIES } from '../../src/data/cities';
import { mk } from '../../src/core/state';
import { SILA_Q, silaO, sJakosti } from '../../src/data/dilna';
import { sesleQ, skalaQ, stropQ, zdrojB, blahoM, DVOJI, KATEGORIE, kategorie, LUXUS, podobaN, stupenB, vahaB, vahaZ } from '../../src/data/bohatstvi';
import { sanceV } from '../../src/data/odkud';
import { PROPS } from '../../src/world/props';
import { bodyUtulna, pridaUtulna } from '../../src/game/zarid';

// ——— 1. města ———
const K: Record<string, number> = {};
for (const c of CITIES) {
  const b = blahoM(c.id);
  over(b >= -1 && b <= 1, `${c.id}: bohatství ${b}`);
  K[kategorie(c.id)[1]] = (K[kategorie(c.id)[1]] || 0) + 1;
}
for (const k of KATEGORIE) over(K[k[1]] >= 5, `kategorie ${k[1]}: jen ${K[k[1]] || 0} měst`);
over(blahoM('moskva') > blahoM('saratov') && blahoM('saratov') > blahoM('jakutsk'), 'Moskva, Saratov a Jakutsk nejdou po sobě');
over(blahoM('moskva#3') === blahoM('moskva'), 'čtvrť má jiné bohatství než město');

// ——— 2. každá věc z tabulek se dá najít všude ———
const V = new Set(
  Object.values(LOOT)
    .flat()
    .map(x => (x as unknown as [string])[0])
);
for (const i of V)
  for (const id of ['moskva', 'jakutsk', 'vorkuta', 'baku']) {
    const w = vahaZ(i, id);
    over(w > 0.1 && w < 7, `${i} v ${id}: váha ${w}`);
  }
over(vahaB('dziny', 1) > 2 && vahaB('dziny', -1) < 0.5 && vahaB('brambory', -1) > vahaB('brambory', 1), 'džíny a brambory se bohatstvím neliší');

// ——— 3. skříně a byty ———
const mer = (id: string) => {
  const { G } = nova(id, 777) as any;
  let v = 0,
    n = 0,
    lepsi = 0,
    lux = 0,
    byty = 0,
    kusu = 0,
    p = 0;
  const st = [0, 0, 0, 0, 0];
  for (const b of G.city.blds.filter((b: any) => !b.name && b.tpl?.length && b.floors > 1)) {
    for (const f of [1, 2]) {
      if (f >= b.floors || p >= 24) continue;
      const F = new Floor(b, 0, f, G.c.seed, { gone: {}, kraj: G.c.kraj, bl: blahoM(id) } as any) as any;
      if (!F.byty) continue;
      p++;
      const D = new Floor(b, 0, f, G.c.seed, { gone: {}, kraj: G.c.kraj, bl: blahoM(id) } as any) as any;
      over(JSON.stringify(D.puts) === JSON.stringify(F.puts), `${id} ${b.id}/${f}: podruhé je zařízený jinak`);
      for (const x of F.flats)
        if (!x.brick) {
          byty++;
          st[x.bl]++;
          const R = F.rooms.filter((r: any) => r.flat === x.n),
            P = F.puts.filter((q: any) => R.some((r: any) => r.id === q.room));
          kusu += P.length;
          lux += P.filter((q: any) => q.txt === LUXUS).length;
          over(!P.some((q: any) => podobaN(q.txt) && !DVOJI.has(q.k)), `${id}: podobu má kus, který ji neumí`);
          if (x.bl === 4) over(!P.some((q: any) => q.txt === 'bid'), `${id}: otlučený kus v zámožném bytě`);
          if (x.bl === 0) over(!P.some((q: any) => q.txt === LUXUS), `${id}: drahý kus v chudém bytě`);
        }
      G.floor = F;
      G.lvl = F.lvl;
      for (const bx of F.lvl.boxes)
        for (let t = 0; t < 3; t++) {
          n++;
          for (const s of G.roll({ ...bx, seed: bx.seed + t * 991 })) {
            v += (ITEMS[s.i].val || 0) * (s.n || 1);
            if (vahaB(s.i, 1) > 2) lepsi++;
          }
        }
    }
  }
  return { v: v / n, lepsi: lepsi / n, lux: lux / byty, kusu: kusu / byty, st };
};
const M = mer('moskva'),
  J = mer('jakutsk'),
  A = mer('saratov');
console.log('moskva', M, 'saratov', A, 'jakutsk', J);
over(M.v > J.v * 1.2, `cena věcí: Moskva ${M.v.toFixed(1)}, Jakutsk ${J.v.toFixed(1)}`);
over(M.lepsi > J.lepsi * 2, `lepší věci: Moskva ${M.lepsi.toFixed(2)}, Jakutsk ${J.lepsi.toFixed(2)}`);
over(M.lux > A.lux && A.lux > J.lux, `drahý nábytek nejde po městech: ${M.lux} ${A.lux} ${J.lux}`);
for (const q of [M, A, J]) over(q.st.filter(Boolean).length >= 3 && q.kusu > 18, `byty jsou všechny stejné nebo prázdné: ${q.st} ${q.kusu}`);

// ——— 4. rada, kde hledat, zná město ———
const rada = (i: string, id: string, T = Object.keys(LOOT)) => Math.max(...T.map(t => sanceV(i, t, 'stred', id)));
over(rada('cokolada', 'moskva') > rada('cokolada', 'jakutsk') * 1.5, 'rada neví, že čokoláda je hlavně v Moskvě');
// hromada brambor je z brambor všude, liší se kuchyně
over(rada('brambory', 'jakutsk', ['kuchyn']) > rada('brambory', 'moskva', ['kuchyn']), 'rada neví, že brambory jsou hlavně v chudém městě');

// ——— 5. drahý kus dělá domov útulnější ———
{
  const { G } = nova('saratov', 5) as any,
    c = G.c,
    k = c.own[0],
    bez = (c.puts[k] || []).filter((p: any) => p.k !== 'pohovka');
  c.puts[k] = bez;
  const obyc = pridaUtulna(c, 'pohovka'),
    drahy = pridaUtulna(c, 'pohovka', false, LUXUS),
    z = bodyUtulna(c);
  over(drahy === obyc + 1, `drahá pohovka přidá ${drahy}, obyčejná ${obyc}`);
  c.puts[k] = [...bez, { k: 'pohovka', x: 1, z: 1, ry: 0, seed: 1, room: 1, txt: LUXUS }];
  over(bodyUtulna(c) === z + drahy, 'útulno neodpovídá tomu, co bublina slíbila');
  over(pridaUtulna(c, 'pohovka', true, LUXUS) === drahy, 'postavený kus ukazuje jiné číslo');
  over(pridaUtulna(c, 'pohovka') === 0, 'obyčejná pohovka vedle drahé pořád přidává');
}
// ——— 6. po nastěhování zůstane vymalováno, jak hráč viděl ———
{
  const { G } = nova('leningrad', 777) as any;
  let n = 0;
  for (const b of G.city.blds.filter((b: any) => !b.name && b.tpl?.length && b.floors > 2).slice(0, 10)) {
    const o = { kraj: G.c.kraj, bl: blahoM('leningrad') },
      A = new Floor(b, 0, 1, G.c.seed, o as any) as any;
    if (!A.byty) continue;
    for (const f of A.flats) {
      const B = new Floor(b, 0, 1, G.c.seed, { ...o, own: new Set([f.n]), puts: {} } as any) as any,
        g = B.flat(f.n);
      n++;
      over(['tap', 'pal', 'pod', 'zav'].every(k => g.styl[k] === f.styl[k]) && g.bl === f.bl, `${b.id}/${f.n}: po nastěhování je vymalováno jinak`);
      over(g.styl.stav === 'ok' && g.theme === 'zaklad', `${b.id}/${f.n}: vlastní byt ${g.theme} ${g.styl.stav}`);
    }
  }
  over(n >= 10, `prošlo jen ${n} bytů`);
}
// ——— 7. jakost nálezů: chudý kraj je chudý v celé škále, ne jen na špičce ———
{
  let pred: number[] | undefined;
  for (let z = -1; z <= 1.001; z += 0.1) {
    const P = skalaQ(z),
      od = (q: number) => P.slice(q).reduce((a, x) => a + x, 0);
    over(P.length === 5 && P.every(x => x >= 0) && Math.abs(od(0) - 100) < 1e-6, `bohatství ${z.toFixed(1)}: podíly ${P.map(x => x.toFixed(1))}`);
    const T = [1, 2, 3, 4].map(od);
    if (pred) for (let i = 0; i < 4; i++) over(T[i] >= pred[i] - 1e-9, `bohatství ${z.toFixed(1)}: kusů od jakosti ${i + 1} ubylo`);
    pred = T;
    for (const strop of [2, 3]) {
      const Q = skalaQ(z, strop);
      over(Q.slice(strop + 1).every(x => !x) && Math.abs(Q.reduce((a, x) => a + x, 0) - 100) < 1e-6, `strop ${strop} propustil lepší kus: ${Q}`);
    }
    for (const n of [0, 0.5, 1])
      over(sesleQ(z, 1, n) <= sesleQ(z - 0.1, 1, n) && sesleQ(z, 4, n) <= sesleQ(z, 1, n), `bohatství ${z.toFixed(1)}: opotřebení neklesá`);
  }
  const podil = (mesto: string, od: number, stesti = 0) => {
    nova(mesto, 777);
    let n = 0;
    for (let i = 0; i < 6000; i++) if (mk('vatnik', 1, stesti).q! >= od) n++;
    return n / 60;
  };
  over(stropQ('verchojansk') === 2 && podil('verchojansk', 3, 200) === 0, 've Verchojansku se našel dovoz');
  over(stropQ('jakutsk') === 3 && podil('jakutsk', 4, 200) === 0, 'v Jakutsku se našla věc ze Západu');
  over(stropQ('moskva') === 4 && podil('moskva', 4) > 0.4, `v Moskvě je věcí ze Západu ${podil('moskva', 4)} %`);
  over(podil('moskva', 2) > podil('jakutsk', 2) * 2.5, 'nedostatkové věci jsou v Moskvě jen o chlup častěji');
  for (const m of ['moskva', 'saratov', 'jakutsk']) {
    over(
      zdrojB(m, { byt: 4 }) > zdrojB(m, { byt: 2 }) && zdrojB(m, { byt: 2 }) > zdrojB(m, { byt: 0 }),
      `${m}: zámožný byt nemá lepší věci než chudý`
    );
    over(zdrojB(m, { dum: 'sprava', mistnost: 'reditel' }) > zdrojB(m, { byt: 2 }), `${m}: ředitelna nemá víc než byt v paneláku`);
  }
}
// ——— 8. hlavní staty: lepší kus je lepší, sešlý horší ———
for (const i in ITEMS) {
  const d = ITEMS[i];
  if (!d.slot) continue;
  const sila = (q: number, o = 0) => {
    const x = sJakosti(d, { q, o });
    return [x.dmg ? x.dmg[0] + x.dmg[1] : 0, x.arm || 0, Math.max(0, x.heat || 0), x.cap || 0, x.ochr || 0];
  };
  for (let q = 1; q < 5; q++)
    over(
      sila(q).every((x, k) => x >= sila(q - 1)[k]),
      `${i}: jakost ${q} je v něčem horší než ${q - 1}`
    );
  over(
    sila(1, 100).every((x, k) => x <= sila(1)[k]),
    `${i}: sešlý kus je lepší než nový`
  );
  const hlavni = d.dmg ? 0 : d.arm ? 1 : d.heat && d.heat > 0 ? 2 : d.cap ? 3 : -1;
  if (hlavni >= 0 && sila(1)[hlavni] >= 2)
    over(sila(4)[hlavni] > sila(1)[hlavni] && sila(1)[hlavni] > sila(1, 100)[hlavni], `${i}: na hlavním čísle není jakost ani rez znát`);
}
for (let o = 1; o <= 100; o++) over(silaO(o) <= silaO(o - 1) && silaO(o) > 0.5, `opotřebení ${o} %: síla ${silaO(o)}`);
over(
  SILA_Q.every((x, i) => !i || x > SILA_Q[i - 1] * 1.1),
  'jakosti se v síle skoro neliší'
);
for (const k of DVOJI) over(k in PROPS, `podobu má mít ${k}, který není`);
for (let m = -1; m <= 1; m += 0.1)
  for (let n = 0; n <= 1; n += 0.1) over(stupenB(m, 'smelinar', n) >= stupenB(m, 'opilec', n), 'opilec si žil líp než šmelinář');
konec();
