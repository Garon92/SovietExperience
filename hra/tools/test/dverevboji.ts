// Dveře v boji: odemčené otevře každý, kdo u nich stojí, zamčené zastaví všechny a hráč je může vyrazit.
// Klik na toho, kdo je za nimi, dovede ke dveřím; co hra slibuje v bublině, to klik udělá.
import { E_LOCK, E_OPEN, E_WALL, type Door } from '../../src/world/level';
import { S } from '../../src/core/state';
import { boj, konec, over } from './svet';

const kde = (lock: number, otevrit = true, kdeU = 12) => {
  const { G, f, postav } = boj() as any,
    L = G.lvl;
  // zeď přes celé patro, v ní jedny dveře mezi (9,3) a (10,3)
  for (let z = 0; z < 7; z++) L.setEdge(10, z, 'W', E_WALL);
  const d: Door = { id: 'd1', x: 10, z: 3, side: 'W', kind: 'byt', flat: 1, a: 0, b: 1, open: false, lock };
  L.doors.push(d);
  L.setEdge(10, 3, 'W', E_LOCK);
  G.floor = {
    lvl: L,
    lamps: [],
    setDoor: (q: Door, o: boolean) => ((q.open = o), L.setEdge(q.x, q.z, q.side, o ? E_OPEN : E_LOCK)),
    room: (x: number) => ({ flat: x >= 10 ? 1 : 0 })
  };
  G.c.doors = {};
  G.look2 = () => {};
  G.crowChance = () => (otevrit ? 100 : 0);
  const rany: number[] = [];
  G.vyrazVBoji = (q: Door) => {
    rany.push(1);
    if (!otevrit) return false;
    q.lock = 0;
    G.floor.setDoor(q, true);
    return true;
  };
  delete f.calc;
  f.calc = () => (f.reach = f.dosah(true));
  G.me.goto = ([p]: any) => Object.assign(G.me, { x: p[0], z: p[1], path: [] });
  Object.assign(f, { my: true, busy: false, over: false, ap: 12 });
  L.boj = true;
  const u = postav('lupic', kdeU);
  f.calc();
  return { G, f, L, d, u, rany };
};
const kon = (f: any) => f.reach.has('10,3');

// odemčené dveře: v boji se jimi projde, mimo boj o nich dál rozhoduje hráč
{
  const { f, L, u, G } = kde(0);
  over(kon(f), 'odemčené dveře: pole za nimi jsou na dosah');
  over(f.zamcene(u) === null, 'odemčené dveře: nic o zámku');
  over(!!L.path([12, 3], [2, 3], { boj: true, shut: true }), 'odemčenými dveřmi projde i protivník');
  const pres = L.path([9, 3], [10, 3], { shut: true });
  over(pres?.length === 1, 'dveře jsou jeden krok');
  L.boj = false;
  over(!L.step(9, 3, 1, 0, true) && L.step(9, 3, 1, 0, 2), 'mimo boj se cizí byt sám neotevře');
  void G;
}
// zamčené: nikdo neprojde, klik dovede ke dveřím, druhý je vyrazí
for (const jde of [true, false]) {
  const { G, f, L, d, u, rany } = kde(2, jde);
  over(!kon(f) && !L.path([12, 3], [2, 3], { boj: true, shut: true }), 'zamčenými neprojde hráč ani protivník');
  const z = f.zamcene(u);
  over(z?.d === d && z.p.at(-1)?.join() === '9,3', 'hra ví, které dveře stojí v cestě a kudy k nim');
  over(/zamčenými dveřmi.*dojdeš/.test(f.coKlik(u)), `bublina: ${f.coKlik(u)}`);
  over(!f.umi().some((t: any) => t.id === 'zamek'), 'z dálky se vyrazit nedají');
  const a0 = f.ap;
  await f.attack(u);
  over(G.me.x === 9 && G.me.z === 3 && !rany.length, `první klik dovede ke dveřím (${G.me.x},${G.me.z})`);
  over(Math.abs(a0 - f.ap - 7) < 0.01, `cesta stála, kolik měří: ${a0 - f.ap}`);
  over(/vyrazit dveře \((100|0) %\)/.test(f.coKlik(u)), `bublina u dveří: ${f.coKlik(u)}`);
  over(!!f.umi().find((t: any) => t.id === 'zamek')?.ok, 'u dveří je tlačítko Vyrazit');
  const a1 = f.ap;
  f.marne = 1;
  await f.attack(u);
  over(rany.length === 1 && Math.abs(a1 - f.ap - 4) < 0.01, `druhý klik stojí čtyři akce (${a1 - f.ap})`);
  over(f.marne === 0, 'kdo mlátí do dveří, tomu boj neskončí');
  over(d.open === jde, jde ? 'dveře povolily' : 'dveře držely');
  f.ap = 9;
  f.calc();
  over(kon(f) === jde, jde ? 'za vyraženými dveřmi jsou pole na dosah' : 'za dveřmi, co drží, pořád není kam');
  f.ap = 2;
  if (!jde) over(/nemáš akce/.test(f.coKlik(u)), `bez akcí to bublina řekne: ${f.coKlik(u)}`);
}
// stojí hned za dveřmi: do jeho pole se vejít nedá, ale otevřít se dá odsud i zevnitř
{
  const { G, f, L, d, u } = kde(0, true, 10);
  over(!f.cesta([10, 3], true), 'nikde není místo, odkud by se na něj dalo dosáhnout');
  over(f.dvereK(u)?.d === d && !f.zamcene(u), 'hra ví, že ho dělí jen zavřené dveře');
  over(/otevřeš dveře a /.test(f.coKlik(u)), `bublina: ${f.coKlik(u)}`);
  let ran = 0;
  const utok = f.attack;
  f.attack = async (q: any) => (d.open ? void ran++ : utok.call(f, q));
  await f.attack(u);
  over(d.open && ran === 1 && G.me.x === 9, `klik dojde, otevře a udeří (${G.me.x}, otevřeno ${d.open}, ran ${ran})`);
  over(Math.abs(12 - 7 - 1 - f.ap) < 0.01, `cesta a dveře stojí, kolik mají: zbylo ${f.ap}`);
  G.floor.setDoor(d, false);
  Object.assign(G.me, { x: 9, z: 3 });
  over(f.cestaK(u, G.me, true)?.length === 0, 'protivník ví, že už je u něj');
  over(f.cestaK(u, G.me, false) === null, 'pes dveře neotevře');
  over(!f.marnost() && !f.marnost() && !f.marnost(), 'boj kvůli nezamčeným dveřím neskončí');
  over(f.otevriMezi(u, G.me) && d.open, 'protivník si otevře zevnitř');
  over(!f.otevriMezi(u, G.me), 'otevřené se neotevírají znovu');
}
{
  const { G, f, d, u } = kde(2, true, 10);
  over(f.zamcene(u)?.d === d, 'i těsně za zamčenými dveřmi se pozná, kde je');
  Object.assign(G.me, { x: 9, z: 3 });
  over(f.cestaK(u, G.me, true) === null && !f.otevriMezi(G.me, u), 'zamčené se jen tak neotevřou');
}
{
  const { f, u } = kde(0, true, 10);
  f.ap = 8;
  f.calc();
  over(/na ránu už akce nezbudou/.test(f.coKlik(u)), `málo akcí: ${f.coKlik(u)}`);
  f.ap = 6;
  f.calc();
  over(/na dveře už akce nezbudou/.test(f.coKlik(u)), `ještě míň: ${f.coKlik(u)}`);
}
// tah protivníka a parťáka: odemčenými projdou, zamčenými ne, těsně za dveřmi si otevřou
for (const [lock, x, otevre] of [
  [0, 10, true],
  [0, 13, true],
  [2, 10, false],
  [2, 13, false]
] as const) {
  const { G, f, d, u } = kde(lock, true, x);
  Object.assign(G.me, { x: 8 + Number(x === 10), z: 3 });
  f.my = false;
  const rany: string[] = [];
  f.udri = async () => void rany.push('rana');
  await f.foeTurn(u);
  over(d.open === otevre, `protivník na ${x}, zámek ${lock}: dveře ${d.open ? 'otevřel' : 'nechal'}`);
  over(!rany.length || otevre, 'skrz zavřené dveře nikdo neuhodí');
}
// bez akcí se nejde nikam a za zdí bez dveří se nic neslibuje
{
  const { f, d, u, L } = kde(1);
  d.brick = true;
  L.setEdge(10, 3, 'W', E_WALL);
  over(f.zamcene(u) === null && /Nedostaneš/.test(f.coKlik(u)), 'zazděné dveře nejdou vyrazit ani slíbit');
}
// vlastní byt zamčený není a v prologu se dveře nelámou
{
  const { f, d, G } = kde(3);
  Object.assign(G.me, { x: 9, z: 3 });
  over(!!f.zavrene(), 'u dveří stojí');
  S.prolog = { id: 'vezeni' } as any;
  over(!f.zavrene(), 'v prologu ne');
  delete (S as any).prolog;
  d.open = true;
  over(!f.zavrene(), 'otevřené se nevyrážejí');
}
konec();
