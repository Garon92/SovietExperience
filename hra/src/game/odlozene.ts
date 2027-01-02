// Co si hráč kde odložil: hromádka na zemi nebo cizí skříň. Nic se neztratí, místo je na plánu města i na mapě.
import type { Game } from './game';
import type { City, St } from '../core/state';
import { S, add, it, kgOf, mk } from '../core/state';
import { maDomov } from './svet';
import type { P2 } from '../world/level';
import { mn } from '../core/rod';
/** Hromádka, kterou udělal hráč sám. */
export const HROMADKA = 'Odložené věci';
/** Hromádka u nohou, nebo o krok vedle; '' = tady nic neleží. Jde se zeptat i na místo, kam hráč teprve dojde. */
export function uNohou(G: Game, X = G.me.x, Z = G.me.z): string {
  const id = G.floor ? G.floor.lvl.id : 'ulice';
  let nej = '',
    D = 1.5;
  for (const [k, l] of Object.entries(G.c.boxes)) {
    const q = k.split('|');
    if (q[0] !== 'pytel' || q[1] !== id || q[3] !== HROMADKA || !l.length) continue;
    const [x, z] = q[2].split(',').map(Number),
      d = Math.hypot(x - X, z - Z);
    if (d < D && G.lvl.los([X, Z], [x, z])) ((nej = k), (D = d));
  }
  return nej;
}
/** Kolik čeho je ve skříni, po druzích. */
const poKusech = (L: St[]) => {
  const n: Record<string, number> = {};
  for (const s of L) n[s.i] = (n[s.i] || 0) + s.n;
  return n;
};
/**
 * Zapamatuje si, že do téhle skříně nebo hromádky dal hráč svoje věci.
 * @param x co tam zrovna přibylo: ve skříni, kde už něco cizího leželo, se pak za hráčovo počítá jen tohle
 */
export function zapis(c: City, k: string, x?: St) {
  const nove = !(c.odl ||= []).includes(k);
  if (nove) c.odl.push(k);
  if (!x) return;
  // o skříni ze starší hry se neví, co z ní je čí: bere se všechno
  const moje = nove ? ((c.odlM ||= {})[k] = {}) : c.odlM?.[k];
  if (moje) moje[x.i] = Math.min(moje[x.i] || 0, (poKusech(c.boxes[k] || [])[x.i] || 0) - x.n) + x.n;
}
/** Co z té skříně nebo hromádky je hráčovo. Co tam leželo před ním, to se nepočítá. */
function mojeV(c: City, k: string): St[] {
  const L = c.boxes[k] || [],
    moje = c.odlM?.[k];
  if (!moje) return L;
  const zb = { ...moje };
  return L.flatMap(s => {
    const n = Math.min(s.n, zb[s.i] || 0);
    if (n <= 0) return [];
    zb[s.i] -= n;
    return [n === s.n ? s : { ...s, n }];
  });
}
/** Skříň se přestěhovala nebo přejmenovala: zápis jde s ní. */
export function prepisOdl(c: City, klic: (k: string) => string | null) {
  if (!c.odlM) return;
  const M = c.odlM;
  c.odlM = {};
  for (const [k, v] of Object.entries(M)) {
    const n = klic(k);
    if (n) c.odlM[n] = v;
  }
}
/** Skříň zmizela a její obsah leží jinde. Co z něj bylo hráčovo, to zůstane jeho i tam; na cizí věci v té druhé si nárok nedělá. */
export function prelozOdl(c: City, z: string, na: string) {
  const moje = poKusech(mojeV(c, z)),
    tam = c.odl?.includes(na) ? { ...(c.odlM?.[na] || poKusech(c.boxes[na] || [])) } : {};
  for (const s of c.boxes[z] || []) add((c.boxes[na] ||= []), s);
  delete c.boxes[z];
  for (const [i, n] of Object.entries(moje)) tam[i] = (tam[i] || 0) + n;
  c.odl = [...(c.odl || []).filter(k => k !== z && k !== na), na];
  if (c.odlM) delete c.odlM[z];
  (c.odlM ||= {})[na] = tam;
}
/**
 * Byt se změnil a skříň, do které hráč něco dal, v něm už nestojí: leží to na hromádce tam, kde stála.
 * Platí to pro každou přestavbu, ať za ni může kdokoliv. Vrátí, kolik hromádek přibylo.
 */
export function zbylePoSkrinich(G: Game, F: NonNullable<Game['floor']>): number {
  const c = G.c,
    L = F.lvl,
    tu = new Set(L.boxes.map(b => b.id)),
    od = F.down?.at || F.up?.at || F.exit[1],
    bytu = (x: number, z: number) => (L.in(x, z) ? F.rooms[F.map[L.i(x, z)]] : undefined);
  let n = 0;
  for (const k of [...(c.odl || [])]) {
    if (!k.startsWith(L.id + ':') || tu.has(k) || !c.boxes[k]?.length) continue;
    const q = /(\d+),(\d+)$/.exec(k),
      p: P2 = q ? [+q[1], +q[2]] : od,
      R = bytu(...p),
      bliz = (a: P2, b: P2) => Math.hypot(a[0] - p[0], a[1] - p[1]) - Math.hypot(b[0] - p[0], b[1] - p[1]),
      // napřed tatáž místnost, potom zbytek bytu: přes zeď k sousedům se nic neodnese
      K = [(r: (typeof F.rooms)[number]) => r === R, (r: (typeof F.rooms)[number]) => !!R && r !== R && r.flat === R.flat].flatMap(je =>
        F.rooms
          .filter(je)
          .flatMap(r => r.cells)
          .filter(u => L.free(...u))
          .sort(bliz)
      ),
      u = K.slice(0, 60).find(u => L.path(od, u, { shut: 2 })) || K[0] || volnoU(L, p, od);
    prelozOdl(c, k, ['pytel', L.id, u.join(','), HROMADKA, bytu(...u)?.flat ?? 0].join('|'));
    n++;
  }
  if (n) G.bags();
  return n;
}
/** Skříň, která stojí venku. */
const venkovni = (k: string) => /^u(\d+$|@)/.test(k);
/**
 * Srovná skříně na ulici se zápisem. Co hráč uložil do něčeho, co mezitím zmizelo (dostavěné staveniště),
 * leží na hromádce tam, kde to stálo, a na plánu je to vidět.
 */
export function srovnejVenku(G: Game) {
  const c = G.c,
    E = G.city,
    L = E.lvl,
    B = new Set(L.boxes.map(b => b.id)),
    dvere = E.entries.find(e => e.b === c.base?.b && e.sec === c.base.sec)?.out,
    od: P2 = E.start || dvere || E.entries[0]?.out || [0, 0],
    presun = (k: string, kam: P2, cs: string) => {
      const h = ['pytel', 'ulice', volnoU(L, kam, od).join(','), cs].join('|'),
        l = c.boxes[k];
      if (h === k) return;
      delete c.boxes[k];
      for (const s of l) add((c.boxes[h] ||= []), s);
      if (!c.odl?.includes(k)) return;
      c.odl = c.odl.filter(q => q !== k);
      prepisOdl(c, q => (q === k ? h : q));
      zapis(c, h);
    };
  if (!c.bx) {
    c.bx = 1;
    for (const b of L.boxes)
      if (b.bylo && !B.has(b.bylo) && c.boxes[b.bylo]) {
        c.boxes[b.id] = c.boxes[b.bylo];
        delete c.boxes[b.bylo];
        if (c.odl) c.odl = c.odl.map(k => (k === b.bylo ? b.id : k));
        prepisOdl(c, k => (k === b.bylo ? b.id : k));
      }
  }
  for (const k of [...(c.odl || [])]) {
    const l = c.boxes[k];
    if (!l?.length || !venkovni(k) || B.has(k)) continue;
    const [, , x, z] = k.split('@').map(Number);
    presun(k, x >= 0 ? [Math.round(x), Math.round(z)] : dvere || od, HROMADKA);
  }
  // co leželo tam, kde teď něco stojí, leží vedle
  for (const k of Object.keys(c.boxes)) {
    const [t, kde, xz, cs] = k.split('|');
    if (t !== 'pytel' || kde !== 'ulice' || !c.boxes[k].length) continue;
    const [x, z] = xz.split(',').map(Number);
    if (L.in(x, z) && !L.free(x, z)) presun(k, [x, z], cs);
  }
  // vlastní past, na kterou se už nedá dojít, protože na ní něco vyrostlo, se vrátí do zásob
  const mesto = G.base0?.[0] || L.solid,
    pod = (c.pasti || []).filter(p => p.moje && p.k === 'ulice' && L.in(p.x, p.z) && mesto[L.i(p.x, p.z)]);
  if (!pod.length) return;
  c.pasti = c.pasti!.filter(p => !pod.includes(p));
  for (const p of pod) add(maDomov(c) ? S.store : S.inv, mk(p.t, 1));
  G.vzkazy.push(`Zpod nové stavby je zpátky: ${pod.map(p => it(p.t).cs.toLowerCase()).join(', ')}`);
}
/** Nejbližší volné místo, na které se dá dojít. */
export function volnoU(L: Game['lvl'], [x, z]: P2, od: P2): P2 {
  const K: [number, P2][] = [];
  for (let b = -9; b <= 9; b++)
    for (let a = -9; a <= 9; a++) if (L.in(x + a, z + b) && L.free(x + a, z + b)) K.push([Math.hypot(a, b), [x + a, z + b]]);
  K.sort((a, b) => a[0] - b[0]);
  return (K.slice(0, 40).find(q => L.path(od, q[1], { max: 60000 })) || K[0] || [0, od])[1];
}
export interface Odlozeno {
  /** dům a vchod; na ulici chybí */ dum?: [number, number];
  /** po patrech toho domu: co leží na kterém */ patra?: Map<number, St[]>;
  /** a v čem přesně: klíče skříní a hromádek po patrech */ v?: Map<number, string[]>;
  p?: [number, number];
  /** co přesně to na ulici je: hromádka nebo skříň, podle klíče v uložených věcech */ k?: string;
  /** skříň na ulici: kontejner, bedna, stará lokomotiva */ box?: string;
  L: St[];
}
/** Kde všude v tom městě něco hráčova leží; prázdná místa se zapomenou. */
export function odlozeno(c: City | undefined): Odlozeno[] {
  if (!c?.odl) return [];
  // co si hráč vzal zpátky, po tom značka nezůstane, i když je skříň dál plná cizích věcí
  c.odl = c.odl.filter(k => mojeV(c, k).length);
  prepisOdl(c, k => (c.odl!.includes(k) ? k : null));
  const o: Record<string, Odlozeno> = {};
  for (const k of c.odl) {
    const q = k.split('|'),
      kde = q[0] === 'pytel' ? q[1] : k.split(':')[0];
    const moje = mojeV(c, k);
    if (venkovni(k)) o[k] = { k, box: k, L: moje };
    else if (kde === 'ulice') o[k] = { k, p: q[2].split(',').map(Number) as [number, number], L: moje };
    else {
      const [b, s, f] = kde.split('/').map(Number),
        q = (o[b + '/' + s] ||= { dum: [b, s], patra: new Map(), v: new Map(), L: [] });
      q.L.push(...moje);
      q.patra!.set(f, [...(q.patra!.get(f) || []), ...moje]);
      q.v!.set(f, [...(q.v!.get(f) || []), k]);
    }
  }
  if (!c.odl.length) (delete c.odl, delete c.odlM);
  return Object.values(o);
}
/** „12 kusů, 34 kg“ */
export const kolikJe = (L: St[]) =>
  `${mn(
    L.reduce((a, s) => a + s.n, 0),
    'kus',
    'kusy',
    'kusů'
  )}, ${Math.max(1, Math.round(kgOf(L)))} kg`;
