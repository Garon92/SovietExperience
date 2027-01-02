// POZOR, PROZRAZUJE: kdo bývá ve veřejných budovách, v domcích a v podzemí. Stejné semínko = stejní lidé.
import type { City } from '../core/state';
import { pan, neb, navic } from '../core/state';
import type { Game, Occ } from './game';
import type { Bld, BK } from '../world/panelak';
import type { Floor, Room } from '../world/interior';
import type { RT } from '../world/plan';
import type { P2 } from '../world/level';
import { hloubka, jeByty, jeDum, patro, ucelDomu } from '../world/domy';
import { rng, hash, Rng } from '../core/rng';
import { FOES } from '../data/rules';
import { SPRAVCI } from '../data/spravci';
import { SEFOVE } from '../data/nepratele';
import { slabina } from './hlas-moc';
import { clovekTady } from './people';
import { partaV } from './prespolni';
import { verejnaStavba } from './pristav';
import { KRAJ } from '../data/kraje';
import { misto } from '../data/mista';
/** kdo, váha (d = o kolik roste s nebezpečím), od, do, ve kterých místnostech */
type Radek = [string, number, number, number, number, RT[]?, ('sedi' | 'klid')?];
interface Obs {
  /** kolik skupin na patře */ n: [number, number];
  g: Radek[];
}
const O = (n: [number, number], ...g: Radek[]): Obs => ({ n, g });
/** Klíč je druh budovy; „druh-“ je podzemí, „druh-2“ druhé podzemí a hloub. */
const KDO: Record<string, Obs> = {
  gastronom: O(
    [1, 2],
    ['lupic', 30, 2, 1, 2, ['obchod']],
    ['krysa', 20, 0, 2, 3, ['sklad']],
    ['clovek', 24, 0, 1, 1, ['obchod']],
    ['obchodnik', 14, 0, 1, 1, ['obchod']],
    ['pes', 10, 0, 2, 3],
    ['maroder', 0, 5, 1, 2]
  ),
  trznice: O([2, 4], ['obchodnik', 44, 0, 1, 1, ['trznice']], ['clovek', 30, 0, 1, 1, ['trznice']], ['lupic', 16, 2, 1, 2], ['krysa', 10, 0, 2, 3]),
  skola: O(
    [1, 3],
    ['najemnik', 24, 0, 1, 2, ['trida']],
    ['krysa', 16, 0, 2, 4],
    ['lupic', 24, 2, 1, 2],
    ['pes', 12, 0, 2, 3, ['chodba', 'jidelna']],
    ['clovek', 24, 0, 1, 1, ['jidelna', 'trida']],
    ['maroder', 0, 6, 1, 2]
  ),
  poliklinika: O(
    [1, 3],
    ['lupic', 26, 2, 1, 2, ['ordinace', 'sklad']],
    ['clovek', 28, 0, 1, 1, ['cekarna']],
    ['najemnice', 22, 0, 1, 2, ['ordinace', 'cekarna']],
    ['krysa', 12, 0, 2, 3],
    ['maroder', 0, 6, 1, 2],
    ['chemik', 0, 2, 1, 1, ['ordinace']]
  ),
  nemocnice: O(
    [2, 4],
    ['najemnice', 26, 1, 1, 2, ['luzka', 'ordinace']],
    ['lupic', 22, 2, 1, 2, ['lekarna', 'sklad']],
    ['clovek', 24, 0, 1, 1, ['cekarna', 'luzka']],
    ['maroder', 0, 7, 1, 2],
    ['omrzlik', 6, 1, 1, 2, ['luzka']],
    ['krysa', 12, 0, 2, 3]
  ),
  'nemocnice-': O([1, 3], ['krysa', 34, 0, 3, 4], ['omrzlik', 28, 1, 1, 2, ['marnice']], ['maroder', 12, 4, 1, 2], ['chemik', 0, 3, 1, 1, ['sklad']]),
  kotelna: O([1, 1], ['lupic', 34, 2, 1, 2], ['krysa', 22, 0, 2, 3], ['clovek', 32, 0, 1, 1], ['maroder', 0, 4, 1, 2]),
  kino: O([1, 2], ['najemnik', 44, 0, 3, 5, ['sal'], 'sedi'], ['lupic', 26, 2, 1, 2], ['clovek', 16, 0, 1, 1, ['foyer']], ['maroder', 0, 6, 1, 2]),
  urad: O(
    [2, 3],
    ['najemnik', 34, 1, 1, 2, ['prepazky', 'kancelar']],
    ['najemnice', 22, 0, 1, 1, ['kancelar', 'archiv']],
    ['strazny', 4, 4, 1, 1, ['chodba', 'velin']],
    ['maroder', 0, 6, 1, 2],
    ['clovek', 16, 0, 1, 1, ['prepazky', 'cekarna']]
  ),
  hotel: O(
    [1, 3],
    ['najemnik', 18, 1, 1, 1, ['hpokoj']],
    ['najemnice', 16, 1, 1, 1, ['hpokoj']],
    ['clovek', 26, 0, 1, 1, ['hpokoj', 'recepce', 'bar']],
    ['lupic', 20, 2, 1, 2],
    ['obchodnik', 9, 0, 1, 1, ['recepce', 'bar', 'jidelna']],
    ['maroder', 0, 5, 1, 2]
  ),
  lazne: O(
    [1, 3],
    ['najemnice', 24, 1, 1, 2, ['lazen', 'hpokoj']],
    ['omrzlik', 12, 1, 1, 2, ['bazen']],
    ['clovek', 24, 0, 1, 1, ['recepce', 'hpokoj']],
    ['lupic', 20, 2, 1, 2],
    ['maroder', 0, 5, 1, 2],
    ['krysa', 8, 0, 2, 3]
  ),
  kulturak: O(
    [1, 3],
    ['clovek', 32, 0, 1, 1, ['hudebna', 'foyer', 'knihovna']],
    ['najemnik', 26, 0, 2, 4, ['sal'], 'sedi'],
    ['lupic', 24, 2, 1, 2],
    ['maroder', 0, 5, 1, 2],
    ['obchodnik', 8, 0, 1, 1, ['foyer']]
  ),
  tovarna: O(
    [2, 3],
    ['metac', 6, 2, 1, 1, ['hala', 'hala_pec']],
    ['lupic', 24, 1, 1, 2, ['hala', 'sklad']],
    ['maroder', 8, 6, 1, 2],
    ['ostraha', 6, 3, 1, 1, ['velin', 'kancelar']],
    ['plechovy', 0, 2, 1, 1, ['hala', 'hala_pec']],
    ['clovek', 14, 0, 1, 1, ['satna_p', 'dilna']],
    ['pes', 12, 0, 2, 3]
  ),
  sklad: O([1, 3], ['maroder', 14, 6, 1, 3], ['pes', 26, 0, 2, 3], ['lupic', 26, 1, 1, 2], ['ostraha', 4, 3, 1, 1], ['krysa', 14, 0, 2, 4]),
  stodola: O([1, 2], ['pes', 20, 0, 2, 3], ['lupic', 24, 1, 1, 2], ['clovek', 32, 0, 1, 1], ['krysa', 20, 0, 2, 4], ['maroder', 0, 3, 1, 2]),
  hangar: O([1, 2], ['vojak', 10, 5, 1, 2], ['lupic', 24, 1, 1, 2], ['pes', 18, 0, 2, 3], ['maroder', 8, 5, 1, 2], ['clovek', 16, 0, 1, 1]),
  nadrazi: O(
    [2, 4],
    ['clovek', 38, 0, 1, 1, ['cekarna_n', 'jidelna']],
    ['obchodnik', 16, 0, 1, 1, ['cekarna_n']],
    ['lupic', 24, 2, 1, 2],
    ['pes', 12, 0, 2, 3],
    ['maroder', 0, 5, 1, 2],
    ['najemnik', 8, 0, 1, 2, ['kancelar', 'hpokoj']]
  ),
  kasarna: O(
    [2, 4],
    ['vojak', 40, 5, 1, 2, ['noclehy', 'jidelna_v']],
    ['strazny', 10, 4, 1, 1, ['straznice']],
    ['kulometcik', 0, 1.5, 1, 1, ['zbrojnice']],
    ['maroder', 10, 4, 1, 2],
    ['pes', 12, 0, 2, 3],
    ['omrzlik', 8, 0, 1, 2, ['noclehy']]
  ),
  kostel: O([1, 2], ['clovek', 48, 0, 1, 1, ['chram', 'sin']], ['lupic', 16, 1, 1, 2], ['krysa', 10, 0, 2, 3], ['poutnik', 8, 1, 1, 2, ['chram']]),
  'kostel-': O([1, 2], ['krysa', 32, 0, 3, 4], ['omrzlik', 28, 1, 1, 2], ['maroder', 4, 5, 1, 2], ['lupic', 18, 0, 1, 2, ['poklad', 'archiv']]),
  medresa: O([1, 3], ['clovek', 38, 0, 1, 1, ['nadvori', 'cela_m']], ['obchodnik', 22, 0, 1, 1, ['nadvori', 'cajovna']], ['lupic', 26, 3, 1, 2]),
  metro: O([1, 2], ['clovek', 34, 0, 1, 1], ['lupic', 30, 2, 1, 2], ['obchodnik', 10, 0, 1, 1]),
  'metro-': O(
    [3, 5],
    ['obchodnik', 28, 0, 1, 1, ['trh_metro']],
    ['clovek', 32, 0, 1, 1, ['noclehy_m', 'prestup']],
    ['metrar', 18, 4, 1, 2, ['prestup', 'velin']],
    ['krysa', 16, 0, 2, 4, ['sklad']]
  ),
  'metro-2': O(
    [3, 5],
    ['metrar', 34, 4, 1, 2, ['nastupiste']],
    ['krysa', 26, 0, 3, 5, ['tunel']],
    ['strazny', 0, 4, 1, 1, ['nastupiste']],
    ['omrzlik', 10, 1, 1, 2, ['tunel']],
    ['clovek', 10, 0, 1, 1, ['nastupiste']]
  ),
  bunkr: O([1, 1], ['strazny', 40, 0, 1, 1], ['vojak', 40, 0, 1, 2], ['pes', 20, 0, 2, 2]),
  'bunkr-': O(
    [2, 4],
    ['vojak', 36, 2, 1, 2, ['noclehy', 'jidelna_v']],
    ['strazny', 24, 2, 1, 1, ['chodba_b', 'ordinace']],
    ['krysa', 16, 0, 2, 4],
    ['laborant', 10, 0, 1, 1, ['ordinace']]
  ),
  'bunkr-2': O(
    [2, 4],
    ['strazny', 28, 2, 1, 1],
    ['plechovy', 8, 4, 1, 1, ['velin_b', 'silo', 'pocitace']],
    ['laborant', 26, 0, 1, 2, ['laborator', 'pocitace']],
    ['kulometcik', 6, 2, 1, 1, ['zbrojnice', 'trezorova']]
  ),
  dul: O([1, 1], ['havir', 40, 0, 1, 1], ['lupic', 20, 0, 1, 2], ['clovek', 40, 0, 1, 1]),
  'dul-': O([2, 4], ['havir', 44, 3, 1, 2, ['stola', 'sloj']], ['krysa', 26, 0, 3, 4], ['clovek', 8, 0, 1, 1, ['dilna_d']], ['lupic', 12, 0, 1, 2]),
  'dul-2': O(
    [2, 4],
    ['havir', 36, 3, 1, 3, ['stola', 'sloj', 'ruda']],
    ['krysa', 20, 0, 3, 5],
    ['omrzlik', 16, 1, 1, 2],
    ['ozarpes', 4, 3, 1, 3, ['ruda', 'jeskyne']]
  ),
  lod: O(
    [1, 3],
    ['paserak', 28, 2, 1, 2],
    ['krysa', 24, 0, 2, 4],
    ['clovek', 18, 0, 1, 1, ['kajuta', 'jidelna']],
    ['lupic', 18, 1, 1, 2],
    ['maroder', 0, 4, 1, 2]
  ),
  'lod-': O([2, 3], ['krysa', 40, 0, 3, 5], ['paserak', 26, 3, 1, 2], ['lupic', 14, 0, 1, 2]),
  elektrarna: O(
    [2, 3],
    ['ostraha', 16, 4, 1, 2],
    ['clovek', 24, 0, 1, 1, ['velin']],
    ['lupic', 20, 1, 1, 2],
    ['plechovy', 0, 2, 1, 1, ['turbiny']],
    ['maroder', 0, 5, 1, 2]
  ),
  laborator: O(
    [2, 3],
    ['laborant', 30, 2, 1, 2, ['laborator']],
    ['najemnik', 18, 0, 1, 1, ['kancelar']],
    ['plechovy', 0, 3, 1, 1],
    ['ostraha', 10, 2, 1, 1],
    ['lupic', 14, 0, 1, 2],
    ['clovek', 12, 0, 1, 1, ['kancelar', 'archiv']]
  ),
  'laborator-': O(
    [2, 3],
    ['ozarpes', 26, 2, 1, 3, ['cela']],
    ['laborant', 30, 2, 1, 2, ['pokus', 'laborator']],
    ['plechovy', 4, 4, 1, 1],
    ['chemik', 14, 1, 1, 1, ['mraznice', 'pokus']]
  ),
  veznice: O(
    [2, 4],
    ['ostraha', 26, 3, 1, 2, ['straznice', 'chodba']],
    ['gopnik', 24, 0, 1, 2, ['cela']],
    ['clovek', 26, 0, 1, 1, ['cela']],
    ['rvac', 12, 1, 1, 1, ['cela']],
    ['lupic', 12, 0, 1, 2]
  ),
  benzinka: O([1, 1], ['obchodnik', 34, 0, 1, 1], ['clovek', 24, 0, 1, 1], ['lupic', 28, 3, 1, 2], ['maroder', 0, 5, 1, 2]),
  /** sklep pod paneláky a chalupami */ 'sklep-': O(
    [0, 2],
    ['krysa', 44, 0, 2, 4],
    ['lupic', 20, 2, 1, 2],
    ['pes', 10, 0, 1, 2],
    ['clovek', 14, 0, 1, 1],
    ['maroder', 0, 2, 1, 2]
  )
};
/** Kde se poslední správce schová, když je pod budovou pořádné podzemí. */
const HLUBINA: BK[] = ['metro', 'bunkr', 'dul', 'kostel', 'lod', 'laborator'];
/**
 * Nejvyšší patro, kam se dá z přízemí vyjít. Vysoké sály (kino, kotelna) mají jen přízemí, i když jsou zvenku vyšší: nahoře by na
 * hráče čekal někdo, za kým se nedá.
 */
export function nejvys(b: Bld, sec = 0): number {
  const top = (b.top?.[sec] ?? b.floors) - 1;
  if (jeByty(b)) return top;
  let f = 0;
  while (f < top && maSchody(b, sec, f) && maSchody(b, sec, f + 1)) f++;
  return f;
}
/** Kolik podlaží se dá opravdu projít. Kde je dům vyšší než jeho patra, tam jde strop přízemí až nahoru. */
export function podlazi(b: Bld, sec = 0): string {
  const n = nejvys(b, sec) + 1,
    venku = b.top?.[sec] ?? b.floors;
  return n === 1 && venku > 1 ? 'Vysoké přízemí' : `${n} podlaží`;
}
/** Patro, které se musí vyčistit, aby budova byla hráčova. */
export const cilPatro = (b: Bld, sec = 0) => {
  // moskevské metro patří lidem, co v něm žijí: žádný správce, nedá se zabrat
  if (b.stanic != null) return 99;
  if (HLUBINA.includes(b.kind) && hloubka(b)) return -hloubka(b);
  return nejvys(b, sec);
};
/** Adresa pána kraje „dům/vchod/patro/1“: sedí nahoře, v podzemí úplně dole. */
export function kdeSidli(G: Game): string | undefined {
  const k = G.c.sef;
  if (!k) return;
  const [b, s] = k.split('/').map(Number),
    B = G.city.blds[b];
  return B && `${k}/${cilPatro(B, s)}/1`;
}
export interface Skup {
  /** FOES id, 'clovek' nebo 'obchodnik' */ kdo: string;
  n: number;
  kde?: RT[];
  st?: 'sedi' | 'klid';
  /** přípona klíče: podle ní se pamatuje, kdo je mrtvý */ g: string;
  /** stojí ve stejné místnosti jako správce */ u?: 1;
}
/** Lidé, kteří stojí kolem pána kraje. Kdo jim řekl, že hoří sklad, toho čeká jen polovina. */
export const straze = (k: string) => SEFOVE[k].s.slice(0, slabina(k) === 'straze' ? Math.ceil(SEFOVE[k].s.length / 2) : undefined);
const klicObs = (b: Bld, f: number) =>
  f >= 0 ? b.kind : KDO[b.kind + '-'] ? (f < -1 && KDO[b.kind + '-2'] ? b.kind + '-2' : b.kind + '-') : 'sklep-';
/** Skupiny na patře veřejné budovy (nebo ve sklepě). Čistá funkce: volá ji i osvětlení oken. */
export function skupiny(c: City, b: Bld, sec: number, f: number): Skup[] {
  // pán, který ještě vládne, je doma, i když už vchod patří hráči: jinak by kraj neměl kdo pustit
  const sef = !!c.sef && c.sef === b.id + '/' + sec && !pan(c.kraj) && f === cilPatro(b, sec),
    mine = !!c.houses[b.id + '/' + sec]?.mine;
  // dům, který postavili hráčovi lidé, a jeho vlastní domov cizí osazenstvo nemají
  if (mine && !sef && (verejnaStavba(c, b.id) || (c.base?.b === b.id && c.base.sec === sec))) return [];
  const O = KDO[klicObs(b, f)],
    r: Rng = rng(hash([c.seed, 'obs', b.id, sec, f].join('/'))),
    o: Skup[] = [],
    dn = neb(c) + Math.abs(f) * 0.25;
  if (!O && !sef) return o;
  // vysoké sály (kino, kotelna) mají jen přízemí, i když jsou zvenku vyšší
  if (f > nejvys(b, sec)) return o;
  const m = !O || (mine && sef) ? 0 : clampI(r.int(O.n[0], O.n[1]) + (dn > 3 && r.ch(0.4) ? 1 : 0), 0, 5);
  for (let i = 0; i < m; i++) {
    const W: Record<string, number> = {};
    O.g.forEach((q, j) => (W[j] = mimo(c, b, q[0]) ? 0 : Math.max(0, q[1] + q[2] * (dn - 1))));
    const q = O.g[+r.w(W)];
    if (!q) continue;
    // stejná místnost dvakrát nevadí, stejný člověk jen jednou
    if (o.some(x => x.kdo === q[0]) && r.ch(0.6)) continue;
    o.push({ kdo: q[0], n: r.int(q[3], q[4]), kde: q[5], st: q[6], g: 'g' + i });
  }
  // kdo tu v klidu žil nebo prodával, ten zůstane i potom, co dům patří hráči; ostatní odešli se správcem
  if (mine && !sef) return o.filter(q => q.kdo === 'clovek' || q.kdo === 'obchodnik');
  if (sef || (SPRAVCI[b.kind] && f === cilPatro(b, sec))) {
    o.unshift({ kdo: sef ? 'sef_' + c.kraj : 'spr_' + ucelDomu(b), n: 1, g: 'd' });
    // pán kraje má vlastní lidi, stojí kolem něj
    if (sef) straze(c.kraj!).forEach((k, i) => o.splice(1 + i, 0, { kdo: k, n: 1, g: 's' + i, u: 1 }));
  }
  return o;
}
/** Zmrzlí lidé patří do mrazu a ozáření psi k záření, ať je budova kdekoliv. */
const mimo = (c: City, b: Bld, kdo: string) =>
  (kdo === 'omrzlik' && (KRAJ[c.kraj || '']?.mraz[0] ?? -20) > -12) ||
  (kdo === 'ozarpes' && b.kind !== 'laborator' && !FOES.ozarpes.kr?.includes(c.kraj || '') && !misto(c.id)?.tags.includes('jadro'));
const maSchody = (b: Bld, sec: number, f: number) => {
  const t = patro(b, sec, f);
  return !!t && t.rows.some(q => [...q].some(ch => t.map[ch] === 'schody'));
};
const clampI = (a: number, b: number, c: number) => Math.max(b, Math.min(c, a));
/** Kdo bydlí v domku nebo jurtě. */
export function vDomku(c: City, b: Bld, k: string, f: number): Occ {
  const r = rng(hash(c.seed + '/dom/' + k)),
    d = neb(c);
  if (f < 0) return 'nic';
  if (b.klid) return 'lide';
  if (b.kind === 'jurta') return r.w<Occ>({ nic: 14, lide: 72, lupici: 5 + d * 1.5, psi: 4 });
  return r.w<Occ>({
    nic: 26,
    lide: c.kraj === 'kavkaz' ? 78 : 38,
    najemnik: 9,
    najemnice: 8,
    lupici: 9 + d * 2.5,
    krysy: 7,
    psi: 5,
    marod: (d - 1) * 2
  });
}
const ZLI = ['lupic', 'maroder', 'pes', 'vojak'];
/** Kolik jich ve skupině je i s těmi, kdo přišli za padlé. */
const kolikVe = (c: City, id: string, s: Skup) =>
  s.n +
  (ZLI.includes(s.kdo) || s.kdo === 'krysa'
    ? navic(
        c,
        id,
        [...Array(s.n).keys()].some(i => c.dead[id + '.' + i])
      )
    : 0);
/** Lupiči a maroděři v bytě: kolik jich je, ví i ten, kdo se dívá z ulice. */
export function vBytech(c: City, k: string): number {
  const m = rng(hash(c.seed + '/kolik/' + k)).int(1, 2);
  return (
    m +
    navic(
      c,
      k,
      [...Array(m).keys()].some(i => c.dead[k + ':' + i])
    )
  );
}
/** Kdo z hlídky za oknem ještě žije. Přesně ti, které hráč uvnitř potká. */
export const hlidky = (G: Game, b: number, sec: number, f: number, n: number): string[] => hlidkyKdo(G, b, sec, f, n).map(q => q[0]);
/** Totéž i s tím, kdo to je: stejný člověk, jakého by hráč potkal uvnitř. */
export function hlidkyKdo(G: Game, b: number, sec: number, f: number, n: number): [string, string][] {
  const c = G.c,
    B = G.city.blds[b],
    k = [b, sec, f, n].join('/'),
    o = G.occ(b, sec, f, n);
  if (o !== 'marod' && o !== 'lupici') return [];
  const P = partaV(c, k),
    L = P
      ? [...Array(P.n).keys()].map((i): [string, string] => [k + ':p' + i, G.koho(P.i as 'maroder', P.key! + 'p' + i, P.sil)])
      : B.styl && !(jeByty(B) || jeDum(B))
        ? skupiny(c, B, sec, f)
            .filter(s => s.g !== 'd')
            .flatMap(s =>
              [...Array(kolikVe(c, k + ':' + s.g, s)).keys()].map((i): [string, string] => [
                k + ':' + s.g + '.' + i,
                ZLI.includes(s.kdo) ? G.koho(s.kdo as any, k + ':' + s.g + i) : s.kdo
              ])
            )
        : [...Array(vBytech(c, k)).keys()].map((i): [string, string] => [k + ':' + i, G.koho(o === 'lupici' ? 'lupic' : 'maroder', k + i)]);
  return L.filter(q => !c.dead[q[0]]);
}
/** Hlavní obyvatel patra, podle něj svítí okna. */
export function oknoOcc(c: City, b: Bld, sec: number, f: number): Occ {
  const L = skupiny(c, b, sec, f),
    ma = (...k: string[]) => L.some(q => k.includes(q.kdo));
  if (!L.length) return 'nic';
  if (ma('clovek', 'obchodnik', 'poutnik')) return 'lide';
  if (ma('najemnik', 'najemnice')) return 'najemnik';
  if (L.some(q => /^(spr|sef)_/.test(q.kdo))) return 'domovnik';
  return ma('krysa', 'pes', 'omrzlik', 'ozarpes') ? 'krysy' : 'marod';
}
/** Postaví na patro lidi a soupeře. */
export function obsad(G: Game, F: Floor, k: string) {
  const c = G.c,
    b = F.b,
    r = rng(hash(F.lvl.id + c.seed + 'lide2')),
    L = skupiny(c, b, F.sec, F.f),
    obs = new Set<number>(),
    ex = new Set<string>([...(F.exit || []), ...(F.up ? [F.up.at] : []), ...(F.down ? [F.down.at] : [])].map(p => p.join()));
  /** Volná místa v místnosti, dál od schodů, ať hráč nevejde rovnou do rány. */
  const mista = (R: Room) =>
    R.cells.filter(
      p =>
        F.lvl.free(...p) &&
        !G.units.some(u => u.x === p[0] && u.z === p[1]) &&
        ![...ex].some(e => Math.hypot(+e.split(',')[0] - p[0], +e.split(',')[1] - p[1]) < 4)
    );
  let trun: Room | undefined;
  for (const s of L) {
    let M = F.rooms.filter(
      R => (s.kde ? s.kde.includes(R.type) : !['schody', 'skala', 'koupelna', 'umyvarna'].includes(R.type)) && R.cells.length > 3
    );
    if (!M.length) M = F.rooms.filter(R => !['schody', 'skala'].includes(R.type) && R.cells.length > 5);
    // největší místnost dostane správce, ostatní si vyberou prázdnou
    M = s.g === 'd' ? M.sort((a, b) => b.cells.length - a.cells.length) : r.shuf(M).sort((a, b) => +obs.has(a.id) - +obs.has(b.id));
    const R = (s.u && trun) || M.find(R => mista(R).length > s.n) || M[0];
    if (!R) continue;
    if (s.g === 'd') trun = R;
    obs.add(R.id);
    let C = mista(R);
    if (!C.length) C = R.cells.filter(p => F.lvl.free(...p));
    if (!C.length) continue;
    const stred = r.pick(C),
      kolem = C.slice().sort((a, b) => Math.hypot(a[0] - stred[0], a[1] - stred[1]) - Math.hypot(b[0] - stred[0], b[1] - stred[1])),
      id = k + ':' + s.g;
    if (s.kdo === 'clovek' || s.kdo === 'obchodnik') {
      if (c.met[id] || c.dead[id]) continue;
      G.npc(clovekTady(id, hash(id + c.seed), s.kdo === 'obchodnik'), stred, G.units, F.y);
      continue;
    }
    const zd = ZLI.includes(s.kdo),
      n = kolikVe(c, id, s);
    for (let i = 0; i < n; i++) {
      const uid = s.g === 'd' ? k + ':d' : id + '.' + i;
      if (c.dead[uid]) continue;
      // obsazená místa už ve výběru nejsou, tak se bere kterékoliv ze zbylých
      const volna = s.st === 'sedi' ? F.seats.filter(q => q.room === R.id && !G.units.some(u => u.x === q.x && u.z === q.z)) : [],
        sd = volna[hash(uid + 'misto') % Math.max(1, volna.length)],
        at: P2 = sd ? [sd.x, sd.z] : kolem[i * 2] || kolem[i] || stred,
        fid = zd ? G.koho(s.kdo as any, id + i) : s.kdo;
      if (!FOES[fid]) continue;
      const u = G.foe(fid, uid, at, G.units, F.y, sd ? 'sedi' : s.st === 'klid' ? 'klid' : 'bloudi', n);
      if (sd) {
        u.px = sd.px ?? sd.x + 0.5;
        u.pz = sd.pz ?? sd.z + 0.5;
        u.ry = u.tr = sd.ry;
        u.place();
      }
      // sousedé bloudí po celé místnosti, správce ji hlídá
      u.home = R.cells.filter(p => F.lvl.free(...p));
    }
  }
}
export { jeDum };
