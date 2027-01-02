// Dvory tam, kde hráč zrovna není: jedou dál podle toho, co uměly, když u nich byl naposledy. O ostatní se stará správce.
import type { Hra } from './base';
import type { Cidlo, City, Hala, Mach, St } from '../core/state';
import {
  S,
  add,
  cesta,
  clamp,
  dayN,
  kusy,
  has,
  it,
  jeZam,
  naKopii,
  naKopiiPo,
  obdobi,
  spend,
  stat,
  svoje,
  take,
  temp,
  vitr,
  volne,
  vyrobene,
  hlidejCizi
} from '../core/state';
import { hash } from '../core/rng';
import { naraz, pujc, type Kousky } from '../core/pokouskach';
import type { Estate } from '../world/estate';
import type { Rec, Stavba } from '../data/vyroba';
import { KONTEJNER, STAVBY } from '../data/vyroba';
import { sezona } from '../world/sezona';
import { ITEMS } from '../data/items';
import { cil, davek, dohotov, hotovoD, pridejDavky } from './vyzkum';
import { zavlaha } from './moc';
import { maDomov, domov, jeDomov, postav } from './svet';
import { cisloObd } from './obdobi';
import { HNOJIVA, HORI, Yard, ZABRANY, doplnuje, halaVzala, kybl, maNaDavku, podleKlice, poradiHal, proStroje, znamRecept } from './yard';
import { meze, rekne } from './rizeni';
import { tma } from './nebe';
import { zapisDruhy } from './vynosy';
import { denOsad, doTydne, prodejPrebytek } from './osady';
import { kabatyV, sondaLeti } from './krajove';
import { dvurV, kdyzSmi, stojiVTme } from './vliv';
import { tempoLidi } from './obyvatele';
import { normaPryc, prapor } from './norma';
import { zajK } from './umeni';
import { obecM, odVlaku } from '../data/mista';
import { denPultu } from './jentady';
/** Kolik minut práce dvora se vejde do dne, kdy na něj nikdo nedohlíží. Lidé u strojů jsou už v rychlosti dvora (`yspeed`). */
export const MIN_DEN = 14.4;
const kus = (i: string) => it(i).stack || 1;
/** Kolik krabiček jedné věci se vejde do skladů na dvoře. */
export const kapDvora = (c: City) => (c.yard?.m || []).reduce((a, m) => a + (m.k === 'sklad' && m.hp > 0 ? 60 + KONTEJNER * (m.pr?.ko || 0) : 0), 60);
export const mujSklad = (m: string) => !!S.cities[m] && maDomov(S.cities[m]);
export const skladV = (m: string) => (m === S.city ? S.store : S.cities[m] ? (S.cities[m].sklad ||= []) : null);
/** Kolik kusů si hráč ve městě nechává doma: to se neprodá a řidiči to neodvezou. */
export const necha = (m: string, i: string) => (S.cities[m]?.min?.[i] || 0) * kus(i);
/** Zakázka na převoz: náklad patří zákazníkovi. */
type Prevoz = { typ: string; i: string; n: number; /** kde leží: vůz svým číslem, 'batoh', nebo sklad jako '@' a město */ u?: [string, number][] };
const svereno = (z: Prevoz) => z.typ === 'odvoz' || z.typ === 'tajny';
/** Kolik kusů má hráč jen svěřených: má je někam dovézt a kdo je nedoveze, platí. Hromadně se neprodají ani neodvezou. */
export const sverene = (i: string) => (S.zak || []).reduce((a, z) => a + (z.i === i && svereno(z) ? z.n : 0), 0);
const skladM = (m: string) => (m === S.city ? S.store : S.cities[m]?.sklad);
const podleJmena = (k: string): St[] | undefined =>
  k === 'batoh' ? S.inv : k[0] === '@' ? skladM(k.slice(1)) : S.auta?.find(a => a.id === k && !a.trasa)?.nak;
/** Jak se hromada jmenuje v zakázce. Ve vlaku je sklad totéž co jeho náklad, a to jede s ním. */
function jmenoHromady(L: St[]): string {
  if (L === S.inv) return 'batoh';
  const a = S.auta?.find(a => a.nak === L);
  if (a) return a.id;
  const m = L === S.store ? S.city : Object.keys(S.cities).find(m => S.cities[m].sklad === L);
  return m ? '@' + m : '';
}
/**
 * Kde všude může svěřená věc ležet, když se ztratila z místa, kde ji zakázka má: napřed u hráče, pak jinde. Každá hromada je tu jednou.
 */
export function* hromady(): Generator<St[]> {
  const bylo = new Set<St[]>(),
    nova = (l?: St[]): l is St[] => !!l && !bylo.has(l) && !!bylo.add(l),
    tady = odVlaku(S.city),
    A = (S.auta || []).filter(a => !a.trasa);
  for (const a of A) if ((a.kde === tady || S.vlak?.a === a.id) && nova(a.nak)) yield a.nak;
  if (nova(S.inv)) yield S.inv;
  if (nova(S.store)) yield S.store;
  // dál se jde, jen dokud se hledá: měst může být několik set a dvůr se ptá pořád
  for (const a of A) if (nova(a.nak)) yield a.nak;
  for (const m in S.cities) {
    const l = skladM(m);
    if (nova(l)) yield l;
  }
}
/** Která zakázka má kolik kusů v které hromadě. Kam hráč náklad dal, tam se hlídá; vlastní věci jinde ho nezastoupí. */
export function rozdeleno(i: string): { z: Prevoz; L: St[]; n: number }[] {
  const Z = ((S.zak || []) as Prevoz[]).filter(z => z.i === i && svereno(z)),
    O: { z: Prevoz; L: St[]; n: number }[] = [];
  if (!Z.length) return O;
  const vzato = new Map<St[], number>(),
    zb = Z.map(z => z.n),
    dej = (k: number, L: St[], max: number) => {
      const bylo = vzato.get(L) || 0,
        n = Math.min(zb[k], max, volne(L, i) - bylo);
      if (!(n > 0)) return;
      zb[k] -= n;
      vzato.set(L, bylo + n);
      const o = O.find(q => q.z === Z[k] && q.L === L);
      if (o) o.n += n;
      else O.push({ z: Z[k], L, n });
    };
  Z.forEach((z, k) =>
    z.u?.forEach(([j, n]) => {
      const L = podleJmena(j);
      if (L) dej(k, L, n);
    })
  );
  if (zb.some(n => n > 0))
    for (const L of hromady()) {
      zb.forEach((n, k) => dej(k, L, n));
      if (!zb.some(n => n > 0)) break;
    }
  return O;
}
/** Kolik svěřených kusů leží právě v téhle hromadě. Dohromady jich všechny hromady drží přesně tolik, kolik je svěřeno. */
export const drzi = (L: St[], i: string): number => rozdeleno(i).reduce((a, q) => a + (q.L === L ? q.n : 0), 0);
hlidejCizi(drzi);
/** Zapíše, kde svěřený náklad právě leží: než hráč odjede a pokaždé, když ho přendá. */
export function zapisZasilky(i?: string) {
  for (const x of i ? [i] : new Set((S.zak || []).filter(svereno).map(z => z.i as string))) {
    const O = rozdeleno(x);
    for (const z of (S.zak || []) as Prevoz[])
      if (z.i === x && svereno(z)) z.u = O.filter(q => q.z === z).map((q): [string, number] => [jmenoHromady(q.L), q.n]);
  }
}
/**
 * Přendá kusy z hromady na hromadu a s nimi i to, co je svěřené. Vlastní věci jdou napřed a náklad až naposled;
 * jen když ho hráč ze skladu nakládá `rucne`, je to obráceně: nakládá to, co má odvézt.
 */
export function preloz(z: St[], kam: St[], s: St, n = s.n, rucne = false): St | null {
  const i = s.i,
    sv = svoje(s) || !sverene(i) ? 0 : drzi(z, i),
    vlastni = sv ? volne(z, i) - sv : 0;
  if (sv) zapisZasilky(i);
  const odkud = sv ? jmenoHromady(z) : '',
    x = take(z, s, n);
  if (!x) return null;
  add(kam, x);
  const tam = sv ? jmenoHromady(kam) : '';
  if (!tam) return x;
  let m = Math.min(sv, rucne && odkud[0] === '@' && tam[0] !== '@' ? x.n : Math.max(0, x.n - vlastni));
  for (const q of (S.zak || []) as Prevoz[]) {
    const u = m > 0 && q.i === i && svereno(q) ? q.u?.find(u => u[0] === odkud) : undefined;
    if (!u) continue;
    const k = Math.min(m, u[1]),
      v = q.u!.find(u => u[0] === tam);
    u[1] -= k;
    m -= k;
    if (v) v[1] += k;
    else q.u!.push([tam, k]);
    q.u = q.u!.filter(u => u[1] > 0);
  }
  return x;
}
/** Vůz přišel o jméno, protože se připojil k jinému: co vezl svěřeného, je teď v něm. */
export function prejmenujZasilky(z: string, na: string) {
  for (const q of (S.zak || []) as Prevoz[]) for (const u of q.u || []) if (u[0] === z) u[0] = na;
}
/** Kolik si z té hromady smí vzít dům sám: do strojů, do kamen i na talíř. Svěřený náklad není jeho. */
export const svych = (L: St[], i: string) => volne(L, i) - drzi(L, i);
/** Kolik je z které hromádky hráčovo: svěřený náklad se nejí ani nepálí. Za svěřené se berou napřed kusy, které hráč zamkl. */
export function vlastnich(L: St[]): (s: St) => number {
  const M = new Map<St, number>();
  for (const i of new Set(L.map(s => s.i))) {
    let z = sverene(i) ? drzi(L, i) : 0;
    for (const s of z ? L.filter(s => s.i === i && !svoje(s)).sort((a, b) => +jeZam(b) - +jeZam(a)) : []) {
      const k = Math.min(z, s.n);
      z -= k;
      M.set(s, s.n - k);
    }
  }
  return s => M.get(s) ?? s.n;
}
/** Hromada bez svěřeného nákladu, jen ke čtení. */
export function bezCizich(L: St[]): St[] {
  const v = vlastnich(L);
  return L.flatMap(s => (v(s) === s.n ? [s] : v(s) > 0 ? [{ ...s, n: v(s) }] : []));
}
/** Kolik kusů je doma nad to, co si hráč nechává. */
export const nadZasobu = (m: string, i: string) => has(skladV(m) || [], i) - necha(m, i);
/** Kolik smí řidič naložit: jen obyčejné kusy. Pojmenované a upravené zůstanou doma, do nechaných se ale počítají. Pod nulou = ještě chybí do zásoby. */
export const proRidice = (m: string, i: string) => Math.min(volne(skladV(m) || [], i), nadZasobu(m, i) - drzi(skladV(m) || [], i));
/** Kolik věci jde ze skladu ve městě pryč. */
export const kPrevozu = (m: string, i: string) => Math.max(0, proRidice(m, i));
/** Kolik se ještě vejde do skladu v jiném městě. Pod nulou = je tam o tolik víc, než se vejde. */
export const mistoV = (m: string, i: string) => {
  const c = S.cities[m],
    L = skladV(m);
  return c && L ? Math.floor((Math.min(kapDvora(c), c.lim?.[i] ?? Infinity) + 60) * kus(i) - has(L, i)) : 0;
};
export const volnoV = (m: string, i: string) => Math.max(0, mistoV(m, i));
/** Kolik krabiček si hráč nejvýš nechá ve skladu; bez stropu undefined. */
const limV = (c: City, i: string) => (c.lim?.[i] == null ? undefined : Math.min(kapDvora(c), c.lim[i]));
/** Co dvůr udělá za minutu, dokud má z čeho brát a kam dávat: pohyb skladu, hrubá výroba a výzkum. */
interface Tok {
  s: Record<string, number>;
  m: Record<string, number>;
  v: number;
  /** na co stroje čekaly a ve skladu to nebylo */ ch?: string[];
  /** haly zvlášť: kolik dávek za minutu která stihne. V `s` ani `m` nejsou, dělají se po celých dávkách ze skutečného skladu */ h?: Record<
    string,
    number
  >;
  /** co ubývá ve strojích a nikdo to nedoplňuje, za minutu; viz `naZasobe` ve dvoře */ r?: Record<string, number>;
}
/** Pohyb pod tuhle mez je jen šum měření. Hnojiva ubývá pomalu, i to se ale musí spočítat. */
const MALO = 0.004;
const jen = (q: Record<string, number>) => {
  const o: Record<string, number> = {};
  for (const [i, n] of Object.entries(q)) if (ITEMS[i] && Math.abs(n) > MALO) o[i] = Math.round(n * 1000) / 1000;
  return o;
};
/** Co haly za minutu dají a vezmou, když jedou. `k` = -1 je zase odečte. */
const sHalami = (c: City, q: Pick<Tok, 's' | 'm'>, H: City['tokH'], k = 1): Pick<Tok, 's' | 'm'> => {
  const s = { ...q.s },
    m = { ...q.m };
  for (const [d, [v, jede]] of Object.entries(H || {})) {
    const R = jede ? receptHaly(c, d) : undefined;
    if (!R) continue;
    for (const [i, n] of R.in) s[i] = (s[i] || 0) - k * v * n;
    s[R.out] = (s[R.out] || 0) + k * v * R.n;
    m[R.out] = (m[R.out] || 0) + k * v * R.n;
  }
  return { s: jen(s), m: jen(m) };
};
const zapis = (c: City, q: Tok, stoji?: Set<string>) => {
  if (q.h && Object.keys(q.h).length)
    c.tokH = Object.fromEntries(Object.entries(q.h).map(([d, v]) => [d, [Math.round(v * 1000) / 1000, stoji?.has(d) ? 0 : 1]]));
  else delete c.tokH;
  const o = sHalami(c, q, c.tokH);
  c.tok = o.s;
  c.tokM = o.m;
  c.tokV = Math.round(q.v * 100) / 100 || undefined;
  if (q.ch?.length) c.tokC = q.ch;
  else delete c.tokC;
  if (q.r && Object.keys(q.r).length) c.tokR = q.r;
  else delete c.tokR;
};
/** Běží v tom městě něco, i když u toho hráč není? Stačí i samotná hala ve vchodě. */
export const dvurZije = (c: City) => !!c.yard?.m.length || Object.keys(c.haly || {}).length > 0;
/** Co dvůr za minutu dá a vezme v průměru za celý den. */
export const tokDne = (c?: City): Record<string, number> => c?.tokD || c?.tok || {};
/** Hráč odchází z města: zapíše se, co dvůr za minutu dá a vezme. První den bez něj se to ještě přeměří. */
export function zapisTok(G: Hra) {
  const c = G.c,
    Y = G.yard;
  // co mají vozíky a potrubí v sobě právě teď, ne co měly při posledním uložení
  Y?.naloz();
  zapisDruhy(G);
  PAM.delete(c);
  delete c.tokK;
  delete c.tokC;
  delete c.tokD;
  delete c.tokH;
  delete c.tokR;
  if (!Y?.live()) {
    delete c.tok;
    delete c.tokM;
    delete c.tokV;
    return;
  }
  const q = Y.zaMin(900);
  // chvilka na dvoře nic neříká, platí starší údaj
  if (q.t < 40 && c.tok) return;
  zapis(c, q);
}
/**
 * Jak to na dvoře vypadá v noci, když u něj hráč není: kolik se z něj kouří a co má proud. Nechá se chvíli běžet na kopii hry,
 * takže platí totéž, co kdyby u něj stál: filtry, palivo, sloupy, čidla i vypnuté stroje.
 */
export function nocniDvur(c: City): { kour: number; bezi(k: string): number } {
  if (!c.yard?.m.some(m => m.hp > 0 && !ZABRANY.has(m.k))) return { kour: 0, bezi: () => 0 };
  return naKopii(s => {
    const id = c.id,
      k = s.cities[id];
    if (id !== s.city) {
      s.store = k.sklad || [];
      s.city = id;
    }
    const E = postav(k),
      Y = new Yard(k, E),
      B = new Map<string, number>(),
      v = tempoLidu({ c: k, yard: { y: k.yard! } }) * tempoDvora(k);
    let kour = 0;
    Y.night = true;
    // tuhle noc fouká, jak fouká, ne jako v průměru za den
    Y.env = { ...okoliV(k, E), vitr: vitr() };
    // napřed z toho, co mají stroje v sobě, a pak ještě jednou, až jim vozíky a pásy něco přivezou
    for (const sec of [2, 18]) {
      Y.run(sec, v);
      const N: Record<string, number> = {};
      for (const m of Y.poplach()) N[m.k] = (N[m.k] || 0) + 1;
      for (const q in N) B.set(q, Math.max(B.get(q) || 0, N[q]));
      kour = Math.max(kour, Y.kour());
    }
    return { kour, bezi: q => B.get(q) || 0 };
  });
}
/** V jakém počasí a období dvůr bez hráče jede: vítr v průměru za celý den. */
function okoliV(c: City, E: Estate): Yard['env'] {
  const o = obdobi(),
    z = sezona(c.kraj || 'sever', o);
  let v = 0;
  for (let h = 0; h < 24; h++) v += vitr(S.t + h * 60) / 24;
  return { vitr: v, T: temp(), led: !!E.led, snih: z.snih > 0.04, obd: o, spi: !z.rost, zavlaha: zavlaha(c.kraj) };
}
/** Kolikrát rychleji dvůr jede díky lidem u strojů a praporu za splněné normy. */
export const tempoLidu = (G: { c: City; yard?: { y: { serie?: number } } }) => (1 + tempoLidi(G.c)) * prapor(G);
/** Kolikrát rychleji jede díky všemu ostatnímu: vyhlášky, dary, zajatci, kabáty v mrazu a co umí hráč. */
export const tempoDvora = (c: City) => dvurV() * zajK(c) * kabatyV(temp()) * (cesta('inzenyr') ? 1.2 : 1);
/** Podle čeho se pozná, že dvůr jede jinou rychlostí, než když se měřil. Lidí přibývá po jednom, kvůli každému se neměří. */
const stupenTempa = (c: City) =>
  tam(c.id, () =>
    kdyzSmi(() => `t${Math.round(tempoDvora(c) * 1000)}/${Math.round(tempoLidu({ c, yard: c.yard ? { y: c.yard } : undefined }) * 20)}`)
  );
/** Jak rychle dvůr jede, když jet smí. Hodiny, kdy se při zatemnění stojí, má na starosti rozdělení dne. */
const rychlost = (G: Hra, c: City, Y: Yard): number => kdyzSmi(() => Object.create(G, { c: { value: c }, yard: { value: Y } }).yspeed?.() ?? 1);
/** Spočítané běhy dvora podle okolností; platí, dokud u něj hráč zase nebyl. */
const PAM = new WeakMap<City, Map<string, Tok>>();
/**
 * Jak dvůr jede, když ve skladu něco došlo nebo je něčeho po strop. Nechá se běžet na kopii hry podle stejných pravidel, jako když
 * u něj hráč stojí, takže se zastaví jen to, co na chybějící věci opravdu závisí. Ostatního má kopie pořád akorát.
 */
function zkusDvur(G: Hra, id: string, doslo: Set<string>, plno: Set<string>, noc: boolean, stoji: Set<string>): Kousky<Tok> {
  return naKopiiPo(function* (s) {
    const c = s.cities[id];
    if (id !== s.city) {
      s.store = c.sklad || [];
      s.city = id;
    }
    // zásoby v kopii jsou jen na oko: buď se právě doplňuje, co si hráč nechává, a nikdo jiný nic nedostane, nebo na tom nezáleží
    c.min = Object.fromEntries(spori(c, s.store).map(i => [i, 1e9]));
    // a svěřené v nich není nic: kolik z toho patří zákazníkovi, hlídá ten, kdo počítá, co ve skladu došlo
    s.zak = [];
    const strop = (i: string) => limV(c, i) ?? kapDvora(c),
      ma = (i: string) => has(s.store, i) / kus(i),
      dej = (i: string, n: number) => {
        s.store = s.store.filter(x => x.i !== i || svoje(x));
        if (n > 0) add(s.store, kusy(i, n * kus(i)));
      },
      puvodni = new Set(s.store.map(x => x.i).filter(i => !doslo.has(i) && !plno.has(i) && ma(i) >= 1)),
      srovnej = () => {
        for (const i of new Set([...puvodni, ...s.store.map(x => x.i)])) {
          if (plno.has(i) || doslo.has(i)) continue;
          const k = strop(i),
            n = ma(i);
          if (n > k * 0.7 || (puvodni.has(i) && n < k * 0.3)) dej(i, Math.max(1, Math.round(k / 2)));
        }
      };
    for (const i of doslo) dej(i, 0);
    for (const i of plno) dej(i, strop(i));
    // co došlo, to už není ani ve strojích a na pásech
    for (const m of c.yard!.m) {
      for (const i of doslo) if (m.in) delete m.in[i];
      if (m.hn && doslo.has(m.hz || HNOJIVA[0])) m.hn = 0;
    }
    for (const b of c.yard!.b) b.its = b.its.filter(q => !doslo.has(q[0]));
    if (c.yard!.tq) c.yard!.tq = c.yard!.tq.filter(q => !doslo.has(q[1]));
    const E = postav(c),
      Y = new Yard(c, E);
    Y.env = okoliV(c, E);
    Y.night = noc;
    Y.oko = { r: {}, stoji };
    // čidla se dívají na to, co je doma doopravdy. Zásoby v kopii jsou jen na oko, podle nich by stroje stály, nebo jely pořád
    const vidi = new Map(cidla(c).map(q => [q.i || '', has(S.store, q.i || '')]));
    Y.hodnoty.zasoba = i => vidi.get(i) ?? has(S.store, i);
    const ch = new Set<string>(),
      /** kdo na co čeká, a není to: až to někdo doveze, pojede dvůr jinak */ ceka = (i: string) =>
        void (ITEMS[i] && !doslo.has(i) && ma(i) < 1 && ch.add(i));
    const rych = rychlost(G, c, Y),
      /** nechá dvůr běžet a vrátí, v jakých mezích se ve druhé půlce drželo, co je venku */ bez = function* (
        sec: number
      ): Kousky<Record<string, [number, number]>> {
        const M: Record<string, [number, number]> = {};
        let prvni = true;
        for (let t = 0; t < sec; t += 10) {
          srovnej();
          yield* Y.runPo(10, rych);
          for (const m of c.yard!.m) if (m.hp > 0 && Y.rt.get(m)?.st === 'ceka') ceka(Y.rt.get(m)!.miss);
          if (t < sec / 2) continue;
          const V = Y.venku();
          for (const k of new Set([...Object.keys(V), ...Object.keys(M)])) {
            const n = V[k] || 0,
              q = (M[k] ||= prvni ? [n, n] : [0, n]);
            q[0] = Math.min(q[0], n);
            q[1] = Math.max(q[1], n);
          }
          prvni = false;
        }
        return M;
      };
    let sonda = false;
    Y.hlas = (_, co) => void (co === 'start' && (sonda = true));
    const ubylo = Y.naZasobe(),
      ROZBEH = 80,
      mer = clamp(60000 / (c.yard!.m.length + c.yard!.b.length), 130, 600),
      zac = Y.venku();
    // napřed se rozběhne, pak se měří. Malý dvůr déle, ať se trefí i pomalé stroje
    yield* bez(ROZBEH);
    let ubyva: Record<string, number> = {};
    for (let kolo = 0; ; kolo++) {
      const od = Y.venku();
      Y.kyb.length = 0;
      Y.kyb.push(kybl());
      Y.oko.r = {};
      const M = yield* bez(mer);
      if (!kolo) {
        ubyva = ubylo();
        // co venku zbylo, nabilo se nebo se opravilo, to se stane jen jednou: takový den se musí odpracovat doopravdy
        if (sonda || hnuloSe(zac, M)) ubyva[''] = 1;
      }
      // dokud to dojíždí, není to tempo, které by šlo násobit
      if (kolo > 2 || !hnuloSe(od, M)) break;
    }
    // bez hnojiva se nečeká, jen je z toho méně
    if (c.yard!.m.some(m => (m.k === 'pole' || m.k === 'sklenik') && m.hp > 0) && !HNOJIVA.some(i => ma(i) >= 1)) HNOJIVA.forEach(ceka);
    const { s: pohyb, m, v: vyz, t } = Y.zaMin(900),
      h = Object.fromEntries(Object.entries(Y.oko.r).map(([d, n]) => [d, (n * 60) / t])),
      r = Object.fromEntries(Object.entries(ubyva).map(([k, n]) => [k, (n * 60) / (ROZBEH + mer)]));
    return { s: jen(pohyb), m: jen(m), v: vyz, ch: [...ch].sort(), h, r };
  });
}
/** Změnilo se od začátku, co je venku, víc, než kolik se to při ustálené práci samo vlní? Viz Yard.venku. */
const hnuloSe = (zac: Record<string, number>, M: Record<string, [number, number]>): boolean =>
  [...new Set([...Object.keys(zac), '~e', '~hp'])].some(k => {
    const a = zac[k] || 0,
      [lo, hi] = M[k] || [0, 0],
      // zboží dojede, akumulátor se vybije i nabije, stroj se dá spravit
      d = k === '~e' ? Math.max(a - hi, lo - a) : k === '~hp' ? lo - a : a - hi;
    return d > 1 - 1e-6 && d > hi - lo;
  });
/** Všechna čidla ve dvoře: na strojích, v halách i u signálů. */
const vsechnaCidla = (c: City): Cidlo[] => [
  ...(c.yard?.m || []).flatMap(m => m.kdy?.p || []),
  ...Object.values(c.haly || {}).flatMap(h => h.kdy?.p || []),
  ...(c.yard?.sig || []).flatMap(q => q?.p || [])
];
/** Ta, co hlídají zásobu ve skladu. */
const cidla = (c: City) => vsechnaCidla(c).filter(q => q.k === 'z' && ITEMS[q.i || '']);
/** Něco, co záleží na městě, spočítané tak, jako by tam hráč byl. */
function tam<T>(id: string, f: () => T): T {
  const b = S.city;
  S.city = id;
  try {
    return f();
  } finally {
    S.city = b;
  }
}
/** Den ve městě po kusech: [tma, jaká část dne, stojí se kvůli zatemnění]. Rozdělí se, jen když na tom ve dvoře někomu záleží. */
function castiDne(c: City): [boolean, number, boolean][] {
  const nocni = vsechnaCidla(c).some(q => q.k === 'n');
  if (!nocni && !stojiVTme(c.id, 0)) return [[false, 1, false]];
  const o: [boolean, number, boolean][] = [];
  tam(c.id, () => {
    for (let h = 0.25; h < 24; h += 0.5) {
      const n = nocni && tma(h) > 0.45,
        z = stojiVTme(c.id, h),
        p = o[o.length - 1];
      if (p && p[0] === n && p[2] === z) p[1] += 1 / 48;
      else o.push([n, 1 / 48, z]);
    }
  });
  return o;
}
/** Nejvýš tolik milisekund denně se smí měřit; obří dvůr dopočítá zbytek až zítra, ať cesta nestojí. */
const NEJDEL = 4000;
let mereno = 0;
/** Započítá jen dobu, kdy se opravdu počítá, ne obrázky mezi tím. */
function* zmerene<T>(g: Kousky<T>): Kousky<T> {
  for (;;) {
    const t0 = performance.now(),
      q = g.next();
    mereno += performance.now() - t0;
    if (q.done) return q.value;
    yield;
  }
}
function* jakJede(G: Hra, id: string, doslo: Set<string>, plno: Set<string>, noc: boolean, stoji: Set<string>): Kousky<Tok | null> {
  const c = S.cities[id],
    P = PAM.get(c) || PAM.set(c, new Map()).get(c)!,
    L = skladV(id)!,
    // ústav jede podle toho, co se zkoumá: jaké výkresy to chce a jak dlouho trvá dávka
    u = c.yard?.m.some(m => m.k === 'ustav' && m.hp > 0) ? cil() : null,
    // co zrovna říkají čidla. Paměť mají stejnou, jako když u nich hráč stojí
    H = { zasoba: (i: string) => Math.floor(has(L, i) / kus(i)), T: tam(id, () => temp()) } as Parameters<typeof rekne>[1],
    rika = vsechnaCidla(c)
      .filter(q => q.k === 'z' || q.k === 't')
      .map(q => +rekne(q, H))
      .join(''),
    k = [
      cisloObd(),
      [...doslo].sort(),
      [...plno].sort(),
      (noc ? 'n' : 'd') + rika + (S.cities[obecM(id)]?.vyhl === 'brigada' ? 'b' : ''),
      ...(u === null ? [] : [u ? u.b + u.t : '-']),
      'd' + otisk(c),
      stupenTempa(c),
      'h' + [...stoji].sort(),
      ...(spori(c, L).length ? ['m' + spori(c, L)] : [])
    ].join('|'),
    // co tehdy chybělo a teď je: platilo to za jiných okolností
    plati = (ch?: string[]) => !ch?.some(i => proStroje(c, L, i) / kus(i) >= 1);
  let q = P.get(k);
  if (q && !plati(q.ch)) q = undefined;
  if (!q && c.tokK === k && plati(c.tokC)) {
    const o = sHalami(c, { s: c.tok || {}, m: c.tokM || {} }, c.tokH, -1);
    P.set(k, (q = { ...o, v: c.tokV || 0, ch: c.tokC, r: c.tokR, h: Object.fromEntries(Object.entries(c.tokH || {}).map(([d, x]) => [d, x[0]])) }));
  }
  if (!q) {
    if (mereno > NEJDEL) return null;
    try {
      q = yield* zmerene(zkusDvur(G, id, doslo, plno, noc, stoji));
    } catch (e) {
      // cesta se kvůli tomu nesmí zastavit, dvůr pojede podle posledního údaje
      console.error('CHYBA přeměření dvora', id, e);
      q = { s: c.tok || {}, m: c.tokM || {}, v: c.tokV || 0 };
    }
    P.set(k, q);
    delete c.tokK;
  }
  if (c.tokK !== k) {
    zapis(c, q, stoji);
    c.tokK = k;
  }
  return q;
}
/** Co na dvoře stojí a co z toho běhá: když se cokoliv rozbije, spraví nebo zmizí, jede dvůr jinak a musí se přeměřit. */
const otisk = (c: City) => hash((c.yard?.m || []).map(m => `${m.id}${m.k}${m.hp > 0 ? (m.po ? 'p' : 1) : 0}${m.rec ?? ''}/${m.lv || 0}`).join());
/** Za jak dlouho některé čidlo změní názor a o kolik se do té doby zásoba pohne. */
function prepne(c: City, tok: Record<string, number>, mimo: Set<string>): { t: number; i: string; x: number } | null {
  let o: { t: number; i: string; x: number } | null = null;
  const L = skladV(c.id)!;
  for (const z of cidla(c)) {
    const i = z.i!,
      v = tok[i] || 0;
    if (Math.abs(v) <= MALO || mimo.has(i)) continue;
    const h = Math.floor(has(L, i) / kus(i)),
      [n, m] = meze(z),
      pod = (z.o || -1) < 0,
      // kladné = musí přibýt, záporné = musí ubýt
      x = pod ? (z.on ? m - h : n - 1 - h) : z.on ? m - h : n + 1 - h;
    if (x * v <= 0) continue;
    const t = x / v;
    if (!o || t < o.t) o = { t, i, x: Math.abs(x) };
  }
  return o;
}
/** Dva způsoby, jak dvůr jede, promíchané: `w` z prvního, zbytek z druhého. */
function smichej(a: Tok, b: Tok, w: number): Tok {
  const f = (p: Record<string, number>, r: Record<string, number>) => {
    const o: Record<string, number> = {};
    for (const i of new Set([...Object.keys(p), ...Object.keys(r)])) o[i] = (p[i] || 0) * w + (r[i] || 0) * (1 - w);
    return o;
  };
  return { s: f(a.s, b.s), m: f(a.m, b.m), v: a.v * w + b.v * (1 - w), h: f(a.h || {}, b.h || {}), r: f(a.r || {}, b.r || {}) };
}
/** Co se ve které hale dělá. */
function receptHaly(c: City, d: string): Rec | undefined {
  const h = c.haly?.[d],
    L = (STAVBY[h?.k as Stavba]?.recs || []).filter(r => znamRecept(r) && (!r.kr || r.kr.includes(c.kraj || '')));
  return h && ((h.co && podleKlice(L, h.co, h.rec)) || L[h.rec]);
}
/** Kolik se domů vejde dalších dávek téhle haly; vlastní strop se nepřekročí, bez něj se přebytek prodá. */
const vejdeH = (c: City, d: string, R: Rec, ma: number) => {
  const l = limV(c, R.out);
  if (l == null) return true;
  let n = 0;
  for (const [q, h] of Object.entries(c.haly!)) if (q !== d && h.p > 0 && receptHaly(c, q)?.out === R.out) n += receptHaly(c, q)!.n;
  return l - ma - n >= Math.min(R.n, l);
};
/** Kolik z věci ve stroji zbývá i s tím, co zrovna hoří. */
const veStroji = (c: City, k: string): number => {
  const [id, i] = k.split(':'),
    m = c.yard?.m.find(m => String(m.id) === id);
  return m ? (m.in[i] || 0) + (m.bed?.[i] || 0) + (HORI.has(m.k) ? Math.max(0, m.p) : 0) : 0;
};
/** Vezme ze stroje, co za tu dobu spotřeboval a nikdo mu to nedoplnil. */
function uberZeStroje(c: City, k: string, x: number, cele: (k: string, x: number) => number) {
  const [id, i] = k.split(':'),
    m = c.yard?.m.find(m => String(m.id) === id);
  if (!m) return;
  if (HORI.has(m.k)) {
    const zb = Math.max(0, (m.in[i] || 0) + Math.max(0, m.p) - x);
    m.in[i] = Math.floor(zb);
    m.p = zb - m.in[i];
    return;
  }
  let n = cele('r:' + k, x);
  const zBedny = Math.min(n, m.bed?.[i] || 0);
  if (zBedny > 0) {
    m.bed![i] -= zBedny;
    n -= zBedny;
  }
  if (n > 0) m.in[i] = Math.max(0, (m.in[i] || 0) - n);
}
/** Dojde během dne něco, co hráč do strojů nasypal ručně, nebo dojíždí poslední várka? Pak se nedá počítat, že dvůr pojede pořád stejně. */
const dojede = (c: City, q: Tok): boolean => Object.entries(q.r || {}).some(([k, v]) => !k || veStroji(c, k) < v * MIN_DEN);
/**
 * Den, který dvůr bez hráče odpracuje doopravdy, krok za krokem jako u něj: ručně naložené stroje dodělají, co v nich je, a zastaví se.
 * Dělá se jen tehdy, když by odhad počítal s něčím, co do večera dojde.
 */
function denDoopravdy(G: Hra, id: string, casti: [boolean, number, boolean][], dal: (i: string, n: number) => void, N: string[]): Kousky {
  const c = S.cities[id],
    den = zmerene(odpracujDen(G, id, id !== S.city, casti, dal, N));
  if (id === S.city) return den;
  return pujc(den, () => {
    const mesto = S.city,
      doma = S.store;
    S.store = c.sklad ||= [];
    S.city = id;
    return () => {
      c.sklad = S.store;
      S.store = doma;
      S.city = mesto;
    };
  });
}
function* odpracujDen(
  G: Hra,
  id: string,
  /** hráč je v jiném městě */ jinde: boolean,
  casti: [boolean, number, boolean][],
  dal: (i: string, n: number) => void,
  N: string[]
): Kousky {
  const c = S.cities[id],
    E = jinde || G.yard?.c !== c ? postav(c) : G.yard.E,
    Y = jinde || G.yard?.c !== c ? new Yard(c, E) : G.yard,
    pred = { ...c.yard!.made },
    { env, night } = Y;
  Y.env = okoliV(c, E);
  // u dvora, který hráč nevidí, start nikdo neukáže, ale předpověď platí
  if (Y !== G.yard)
    Y.hlas = (_, co) => {
      if (co !== 'start') return;
      sondaLeti(G as any);
      N.push('Sonda odstartovala, předpověď platí tři dny');
    };
  // co se nevejde, prodá se, jako každý jiný den bez hráče
  Y.vyvoz = (i, n) => {
    const m = Math.max(0, Math.min(n, Math.floor(volnoV(id, i) / kus(i))));
    if (n > m) prodejPrebytek(i, (n - m) * kus(i));
    return m;
  };
  const rych = rychlost(G, c, Y);
  for (const [noc, cast, stoji] of casti) {
    if (stoji) continue;
    Y.night = noc;
    yield* Y.runPo(MIN_DEN * 60 * cast, rych);
  }
  Y.vyvoz = undefined;
  Object.assign(Y, { env, night });
  if (Y !== G.yard) Y.naloz();
  for (const [k, n] of Object.entries(c.yard!.made)) if (k[0] === '>' && n > (pred[k] || 0)) dal(k.slice(1), n - (pred[k] || 0));
  PAM.delete(c);
  delete c.tokK;
  delete c.tokD;
}
/** Čeho je míň, než kolik si hráč nechává: všechno, co přijde, napřed zůstane. */
const spori = (c: City, L: St[]) =>
  Object.keys(c.min || {})
    .filter(i => ITEMS[i] && doplnuje(c, L, i))
    .sort();
/** Čeho je ve skladu po vlastní strop. */
const plneV = (c: City, L: St[]) => new Set(Object.keys(c.lim || {}).filter(i => ITEMS[i] && volne(L, i) / kus(i) >= limV(c, i)!));
/** Haly, které teď nemají z čeho nebo kam vyrábět: neberou ani proud. */
const stojiciH = (c: City, L: St[]) =>
  new Set(
    Object.entries(c.haly || {})
      .filter(([d, h]) => {
        const R = receptHaly(c, d);
        return !R || h.n < 1 || (h.p <= 0 && !(vejdeH(c, d, R, volne(L, R.out) / kus(R.out)) && maNaDavku(c, L, R)));
      })
      .map(q => q[0])
  );
/** Kolikrát za den smí čidlo přepnout doopravdy; potom už se počítá, že stroj drží zásobu na hranici. */
const PREPNUTI = 4;
/** Jeden den jednoho dvora: jede, dokud něco nedojde, není po strop nebo nepřepne čidlo, a pak jede dál to, čemu to nevadí. `dal` = přibylo do skladu. */
function* denJednoho(G: Hra, id: string, dal: (i: string, n: number) => void, N: string[]): Kousky {
  const c = S.cities[id],
    L = skladV(id)!,
    ma = (i: string) => volne(L, i) / kus(i),
    /** co z toho smí stroje: zásoba, kterou si hráč nechává, zůstane */ zbude = (i: string) => Math.max(0, proStroje(c, L, i) / kus(i)),
    d0 = (c.tokK || '').split('|')[1] || '',
    dnes = new Set<string>(),
    doslo = new Set([...d0.split(','), ...Object.keys(c.min || {}), ...(S.zak || []).map(z => z.i)].filter(i => ITEMS[i] && zbude(i) < 1)),
    plnoJe = () => plneV(c, L),
    /** Celé kusy z toho, co za tu dobu přibylo nebo ubylo; zlomek počká na příště. Vstup i výrobek se tak hýbou stejně. */
    cele = (k: string, x: number) => {
      const Z = (c.zlom ||= {}),
        a = (Z[k] || 0) + x,
        n = Math.trunc(a + Math.sign(a) * 1e-6);
      Z[k] = Math.round((a - n) * 1e4) / 1e4;
      return n;
    },
    /** Uloží do skladu, co se vejde; co ne, prodá se. Nad vlastní strop se nevyrábí. */
    uloz = (i: string, x: number) => {
      den[i] = (den[i] || 0) + x;
      const l = limV(c, i),
        m = Math.max(0, Math.min(x, Math.floor(l == null ? volnoV(id, i) / kus(i) : l - ma(i))));
      if (x > m && l == null) prodejPrebytek(i, (x - m) * kus(i));
      if (!m) return;
      vyrobene(L, i, m);
      c.yard!.made['>' + i] = (c.yard!.made['>' + i] || 0) + m;
      dal(i, m);
    },
    /** Haly za `t` minut: jen celé dávky z toho, co ve skladu opravdu leží, stejně jako když je u nich hráč. */
    haly = (r: Record<string, number>, t: number) => {
      const kroku = Math.max(1, Math.ceil((t / MIN_DEN) * 12)),
        zac = (d: string, h: Hala, R: Rec) => {
          if (!vejdeH(c, d, R, ma(R.out)) || !maNaDavku(c, L, R)) return false;
          for (const [i, n] of R.in) {
            spend([L], i, n * kus(i));
            den[i] = (den[i] || 0) - n;
          }
          halaVzala(c, d);
          return true;
        };
      for (let q = 0; q < kroku; q++)
        for (const [d, h] of poradiHal(c)) {
          const R = r[d] ? receptHaly(c, d) : undefined;
          if (!R || h.n < 1) continue;
          if (h.p <= 0) {
            if (!zac(d, h, R)) continue;
            h.p = 1e-6;
          }
          h.p += (r[d] * t) / kroku;
          while (h.p >= 1) {
            c.yard!.made[R.out] = (c.yard!.made[R.out] || 0) + R.n;
            uloz(R.out, R.n);
            h.p -= 1;
            if (!zac(d, h, R)) {
              h.p = 0;
              break;
            }
            h.p = Math.max(1e-6, h.p);
          }
        }
    },
    stojiH = () => stojiciH(c, L),
    casti = castiDne(c),
    /** došlo by dnes něco, co ve strojích leží jen jednou? */ dojedeDnes = function* (): Kousky<boolean> {
      for (const [noc, , stoji] of casti) {
        const q = stoji ? null : yield* jakJede(G, id, new Set(doslo), plnoJe(), noc, stojiH());
        if (q && dojede(c, q)) return true;
      }
      return false;
    },
    /** kolikrát které čidlo dnes přepnulo a jak dvůr jel předtím */ krat = new Map<string, number>(),
    den: Record<string, number> = {};
  let vyz = 0,
    prep = 0,
    michano = false,
    posl: { i: string; q: Tok } | null = null;
  dohotov();
  if (mereno <= NEJDEL && (yield* dojedeDnes())) {
    yield* denDoopravdy(G, id, casti, dal, N);
    // jak pojede dál, až bude, co bylo ve strojích, pryč
    const [noc] = casti.find(q => !q[2])!;
    yield* jakJede(G, id, new Set(), plnoJe(), noc, stojiH());
    return;
  }
  for (const [noc, cast, stoji] of casti) {
    if (stoji) continue;
    let zb = MIN_DEN * cast;
    for (let n = 0; n < 8 + vyz + prep && zb > 0.01; n++) {
      const plno = plnoJe();
      for (const i of dnes) if (limV(c, i) != null && !doslo.has(i)) plno.add(i);
      const stojici = stojiH();
      let q = yield* jakJede(G, id, doslo, plno, noc, stojici);
      if (!q) return;
      const mimo = new Set<string>();
      if (posl && (krat.get(posl.i) || 0) >= PREPNUTI) {
        const a = posl.q.s[posl.i] || 0,
          b = q.s[posl.i] || 0;
        // sem a tam přes tutéž hranici: stroj jede tolik, kolik je potřeba, a zásoba stojí
        if (a * b < 0) {
          q = smichej(posl.q, q, b / (b - a));
          q.s[posl.i] = 0;
          michano = true;
        }
        mimo.add(posl.i);
      }
      posl = null;
      // jak rychle se zásoba opravdu hýbe: dvůr i s halami
      const tok = sHalami(c, q, Object.fromEntries(Object.entries(q.h || {}).map(([d, v]) => [d, [v, stojici.has(d) ? 0 : 1]]))).s;
      let t = zb,
        kdo = '',
        presne = 0;
      // dokončený výzkum uprostřed dne: dál se jede podle toho, co je na řadě po něm
      const u = q.v > 0 ? cil() : undefined,
        hotov = u ? Math.max(0, davek(u) - hotovoD(u)) / q.v : Infinity;
      if (hotov < t && vyz < 12) ((t = hotov), vyz++);
      if (n < 7 + vyz + prep)
        for (const i of Object.keys(q.s)) {
          const l = limV(c, i),
            v = q.s[i] * (tok[i] || 0) > 0 ? tok[i] : 0,
            x = v < -MALO && !doslo.has(i) ? zbude(i) / -v : v > MALO && l != null && !plno.has(i) ? (l - ma(i)) / v : Infinity,
            // až se doplní, co si hráč nechává, začnou z toho zase brát stroje
            y = v > MALO && doplnuje(c, L, i) ? (c.min![i] - svych(L, i) / kus(i)) / v : Infinity;
          if (x < t) ((t = Math.max(0, x)), (kdo = i));
          if (y < t) ((t = y), (kdo = ''));
        }
      const z = prep < 40 ? prepne(c, tok, mimo) : null;
      if (z && z.t < t) {
        ((t = z.t), (kdo = ''), (presne = z.x));
        krat.set(z.i, (krat.get(z.i) || 0) + 1);
        posl = { i: z.i, q };
        prep++;
      }
      if (q.h) haly(q.h, t);
      for (const [k, v] of Object.entries(q.r || {})) if (k) uberZeStroje(c, k, v * t, cele);
      for (const [i, v] of Object.entries(q.s)) {
        const halou = Math.abs((tok[i] || 0) - v) > MALO,
          x = posl?.i === i && !halou ? presne * Math.sign(v) : i === kdo && v < 0 ? -Math.floor(zbude(i)) : cele('s:' + i, v * t);
        if (x < 0) {
          const n = Math.min(Math.floor(zbude(i)), -x);
          if (!n) continue;
          den[i] = (den[i] || 0) - n;
          spend([L], i, n * kus(i));
        } else if (x > 0) uloz(i, x);
      }
      for (const [i, v] of Object.entries(q.m)) {
        const x = ITEMS[i] ? cele('m:' + i, v * t) : 0;
        if (x > 0) c.yard!.made[i] = (c.yard!.made[i] || 0) + x;
      }
      if (u) pridejDavky(t === hotov ? davek(u) - hotovoD(u) : q.v * t);
      if (kdo) {
        dnes.add(kdo);
        if (q.s[kdo] < 0) doslo.add(kdo);
      }
      zb -= t;
    }
  }
  // střídá se to během dne: přehled a trasy potřebují celý den, ne jeho poslední kus
  if (michano || casti.length > 1) {
    c.tokD = {};
    for (const [i, x] of Object.entries(den)) if (Math.abs(x) >= 0.5) c.tokD[i] = Math.round((x / MIN_DEN) * 1000) / 1000;
  } else delete c.tokD;
}
/**
 * Co je do rána spravené samo: doma to, co hráč odložil na dnešek, v osadě všechno, tam je to starost správce a hráči nic nehlásí.
 * Vrátí, jestli se tím něco rozjelo.
 */
export function samoSpravi(M: Mach[], doma: boolean): boolean {
  let n = 0;
  for (const m of M) {
    if (m.po && doma && !(m.pd && m.pd <= dayN())) continue;
    if (m.po) n++;
    // termín bez poruchy nic neznamená
    if (m.po || m.pd) m.po = m.pd = undefined;
  }
  return n > 0;
}
/** Dvůr bez hráče se rozjel jinak: přehled ani trasy nesmí do zítřka počítat podle včerejška. */
function* premer(G: Hra, id: string): Kousky {
  const c = S.cities[id],
    L = skladV(id)!,
    usek = castiDne(c).find(q => !q[2]);
  if (!usek) return;
  delete c.tokD;
  yield* jakJede(G, id, new Set(), plneV(c, L), usek[0], stojiciH(c, L));
}
/** Jeden den dvorů, u kterých hráč není. cesta = hráč je na cestě, počítá se i město, kam jede. */
export const denDvoru = (G: Hra, N: string[], cesta = false) => naraz(denDvoruPo(G, N, cesta));
/** Totéž po kouskách. */
export function* denDvoruPo(G: Hra, N: string[], cesta = false): Kousky {
  const sum = new Map<string, number>();
  let n = 0;
  mereno = 0;
  denPultu();
  for (const [id, c] of Object.entries(S.cities)) {
    if (id === S.city && !cesta) continue;
    if (c.tok && dvurZije(c)) {
      n++;
      // hlásí se kusy, ne krabičky: tolik jich přibude i v batohu
      yield* denJednoho(G, id, (i, m) => (id === domov() ? sum.set(i, (sum.get(i) || 0) + m * kus(i)) : doTydne(i, m * kus(i))), N);
    }
    normaPryc(G, c, N);
    // co mělo být ráno spravené, to je spravené, i když je hráč jinde, a od té chvíle dvůr jede jinak
    if (samoSpravi(c.yard?.m || [], jeDomov(c)) && c.tok && dvurZije(c)) yield* premer(G, id);
  }
  if (sum.size)
    N.push(
      'Doma vyrobili: ' +
        [...sum]
          .sort((a, b) => b[1] * it(b[0]).val - a[1] * it(a[0]).val)
          .slice(0, 4)
          .map(([i, n]) => `+${n} ${it(i).cs.toLowerCase()}`)
          .join(', ')
    );
  if (n) stat('dvoruDni', n);
  denOsad(N);
}
