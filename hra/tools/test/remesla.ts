// Proč bydlet zrovna tam: řemeslo města zrychlí dvůr přesně o tolik, kolik stojí na kartě, do malého města chodí míň nájezdníků
// a o domově se dá rozhodnout i až na místě, aniž by se cestou cokoliv ztratilo.
import { over, konec, nova, sestava, osoba, pocet, presun, druhe, volno } from './svet';
import { S, kusy, mk, has } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { klidM, remesloK, remesloM, REMESLA } from '../../src/data/remesla';
import { STAVBY, type Stavba } from '../../src/data/vyroba';
import { okoli } from '../../src/data/mista';
import { TAHY, type Tah } from '../../src/data/najezdy';
import { dvorekZdalky, kolik } from '../../src/game/obrana';
import { klicTrati } from '../../src/game/koleje';
import { Yard } from '../../src/game/yard';
import { fakta, kwTady } from '../../src/ui/omeste';
import { sem } from '../../src/game/stehovani';

const M = CITIES.filter(m => m.id !== 'moskva');
// ═════════ každé město něčím žije, menší víc, a řemeslo mluví jen o strojích, které existují ═════════
{
  const kolikrat: Record<string, number> = {};
  for (const r of Object.values(REMESLA))
    for (const s of r.stroje) {
      over(STAVBY[s as Stavba], `řemeslo ${r.id}: stroj ${s} není`);
      over((STAVBY[s as Stavba]?.kw || 0) < 0 === !!r.proud, `řemeslo ${r.id}: ${s} ${r.proud ? 'není' : 'je'} zdroj`);
    }
  for (const m of M) {
    const r = remesloM(m.id);
    over(r, `${m.cs}: nemá řemeslo`);
    if (!r) continue;
    kolikrat[r[0].id] = (kolikrat[r[0].id] || 0) + 1;
    for (const n of M) if (n.pop < m.pop) over(remesloM(n.id)![1] > r[1], `${n.cs} je menší než ${m.cs}, a řemeslo má slabší`);
  }
  over(!remesloM('moskva'), 'Moskva má řemeslo');
  for (const id of Object.keys(REMESLA)) over((kolikrat[id] || 0) >= 4, `řemeslem ${id} nežije skoro nikdo: ${kolikrat[id] || 0}`);
  const kraje = new Map<string, Set<string>>();
  for (const m of M) (kraje.get(m.kraj) || kraje.set(m.kraj, new Set()).get(m.kraj)!).add(remesloM(m.id)![0].id);
  for (const [k, s] of kraje) over(s.size > 1, `kraj ${k}: všude žijí stejně`);
}
// ═════════ karta města: lidé, teploty, řemeslo i klid u každého místa, a čísla jsou ta, podle kterých hra počítá ═════════
{
  nova('vorkuta', 171995);
  for (const m of M) {
    const F = fakta(m.id),
      r = remesloM(m.id)!,
      v = (jm: string) => F.find(f => f.jm === jm);
    over(v('žilo tu')?.cele.includes('lidí'), `${m.cs}: nepíše, kolik tu žilo lidí`);
    over(
      /°.*°/.test(v('zima a léto')?.cele || '') && !/[−+]0°/.test(v('zima a léto')!.cele),
      `${m.cs}: nepíše, jak tu mrzne: ${v('zima a léto')?.cele}`
    );
    over(v(r[0].cs.toLowerCase())?.cele.includes(`+${Math.round(r[1] * 100)} %`), `${m.cs}: řemeslo na kartě neříká, o kolik`);
    over(!!v('nájezdníků') === klidM(m.id) < 1, `${m.cs}: klid na kartě nesedí`);
    for (const f of F) over(f.cele && f.tip[0] && f.tip[1] && !/undefined|NaN/.test(f.cele + f.tip.join()), `${m.cs}: ${f.jm} je prázdné`);
  }
  for (const m of M.flatMap(q => okoli(q.id)))
    for (const f of fakta(m.id)) over(!/undefined|NaN/.test(f.cele + f.tip.join()), `${m.cs}: ${f.jm} ${f.cele}`);
}
// ═════════ stroj jede opravdu o tolik rychleji, co stojí u stavby, a zdroj dá tolik proudu ═════════
{
  const { G } = nova('vorkuta', 171995),
    Y = G.yard as Yard & any,
    doma = G.c.id,
    vzor = Object.fromEntries(
      Object.values(REMESLA).map(r => [r.id, M.filter(m => remesloM(m.id)![0].id === r.id).sort((a, b) => a.pop - b.pop)[0].id])
    );
  for (const r of Object.values(REMESLA))
    for (const k of r.stroje) {
      const z = volno(Y, k);
      if (!z) continue;
      const m = Y.put(k, z[0], z[1], 0);
      Y.index();
      G.c.id = 'moskva';
      const bez = Y.tempoStale(m),
        nove = Y.tempoNove(k);
      G.c.id = vzor[r.id];
      const s = remesloK(G.c.id, k);
      over(s > 0, `${r.id}: ${k} v ${G.c.id} nic nedostane`);
      if (r.proud) {
        over(Y.tempoStale(m) === bez, `${k}: zdroj jede rychleji, a tím i víc žere`);
        const pal = Y.rec(m)?.in[0]?.[0];
        if (pal) m.in[pal] = 20;
        m.hp = 100;
        const kw = Y.vykon(m);
        over(!kw || kw === kwTady(G.c.id, k), `${k}: slibuje ${kwTady(G.c.id, k)} kW a dává ${kw}`);
        over(kwTady(G.c.id, k) > kwTady('moskva', k), `${k}: proudu není víc`);
      } else {
        over(Math.abs(Y.tempoStale(m) - bez - s) < 1e-9, `${k}: stojící stroj je rychlejší o ${Y.tempoStale(m) - bez}, má být o ${s}`);
        over(Y.tempoNove(k) > nove, `${k}: nová stavba neříká, že tu pojede rychleji`);
      }
      // co není místní řemeslo, tomu se nic nezmění
      over(Y.remeslo('sklad') === 0, 'sklad má řemeslo');
      G.c.id = doma;
      Y.y.m.splice(Y.y.m.indexOf(m), 1);
      Y.index();
    }
  // skutečná výroba: katr na stejném dvoře ve městě dřevorubců a v Moskvě
  const udela = (id: string) => {
    const q = nova('vorkuta', 171995),
      y = q.G.yard as any;
    q.G.c.id = id;
    const [m] = sestava(y, [['katr', 0, 0]]);
    m.in.drevo = 400;
    m.hp = 100;
    y.power = () => 1;
    y.run(600);
    return { n: Object.values(m.out as Record<string, number>).reduce((a, n) => a + n, 0) + pocet(S.store, 'prkna'), p: m.p };
  };
  const a = udela('moskva'),
    b = udela(vzor.drevo);
  over(a.n === 0 || b.n >= a.n, `katr: v městě dřevorubců ${b.n}, v Moskvě ${a.n}`);
}
// ═════════ klid: stejně bohatý dvůr láká v malém městě menší tlupu ═════════
{
  const { G } = nova('vorkuta', 171995);
  S.t = 1440 * 60;
  G.c.yard.wave = 9;
  const sklad = [kusy('ocel', 400), kusy('motor', 60), mk('zlato', 30)],
    T = (Object.keys(TAHY) as Tah[]).filter(t => TAHY[t].jak !== 'nic'),
    N = (id: string) => ((G.c.id = id), T.reduce((a, t) => a + kolik(d, t) / T.length, 0)),
    k = (p: number) => M.filter(m => m.pop === p && m.kraj === 'stred').map(m => m.id);
  let d: Parameters<typeof kolik>[0];
  const A = k(1).concat(k(2)),
    B = k(4).concat(k(5), k(3));
  // u chudého dvora i u pořádné továrny
  for (const stroju of [0, 20]) {
    for (let i = 0; i < stroju; i++) G.c.yard.m.push({ id: 900 + i, k: 'pec', x: 0, z: 0, r: 0, hp: 100, in: {}, out: {}, p: 0 });
    G.c.id = 'vorkuta';
    d = { ...dvorekZdalky(G.c), sklad };
    let mala = 0,
      velka = 0;
    for (const id of A) mala += N(id) / A.length;
    for (const id of B) velka += N(id) / B.length;
    over(mala < velka * 0.9, `klid, strojů ${stroju}: do malých měst chodí ${mala.toFixed(1)}, do velkých ${velka.toFixed(1)}`);
    over(mala > velka * 0.6, `klid, strojů ${stroju}: do malých měst nechodí skoro nikdo: ${mala.toFixed(1)} proti ${velka.toFixed(1)}`);
  }
}
// ═════════ kde se dá bydlet, tam to mapa nabídne ═════════
{
  nova('vorkuta', 171995);
  druhe('inta');
  over(sem('inta') === 'jde' && sem('vorkuta') === '', 'mapa nenabízí domov tam, kde se dá bydlet');
  over(sem('tynda') === 'napred', 'o městě, kde hráč nebyl, mapa neřekne, že se tam dá bydlet');
}
konec();
