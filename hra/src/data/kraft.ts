// Recepty: co z čeho, na kterém místě, jak vysoko musí být a kdo to umí.
import { ITEMS } from './items';
import type { Dov } from './postava';
import { um } from '../core/state';
export type Misto = 'ruce' | 'ponk' | 'sici' | 'lekar' | 'zbrojnice' | 'kamna';
/** Co je na výrobu potřeba. Kdo umí domácí prach, dělá náboje bez kovu. */
export const nutne = (r: Recept): [string, number][] =>
  um('chePrach') && ITEMS[r.out].cat === 'naboje' ? r.need.filter(([i]) => !['ocel', 'srot', 'cu', 'soucastky'].includes(i)) : r.need;
export interface Recept {
  /** id receptu = výrobek; varianta přidá tečku */ id: string;
  out: string;
  n: number;
  need: [string, number][];
  st: Misto;
  lvl: number;
  /** nejdřív plán */ plan?: 1;
  dov?: [Dov, number];
  /** minut práce */ min: number;
}
/** Recepty, které berou i něco zvenku: co, a kdy to nejde. */
export const VENKU_BERE: Record<string, [string, string]> = { voda: ['sníh zvenku', 'venku není sníh'] };
export const MISTA: Record<Misto, [string, string, string]> = {
  ruce: ['V ruce', 'hand', 'Jde to kdekoliv.'],
  ponk: ['Ponk', 'hammer', 'Železo, dřevo, elektrika.'],
  sici: ['Šicí stroj', 'sicistroj', 'Oděv, batohy, látka.'],
  lekar: ['Ošetřovna', 'plus', 'Léky a obvazy.'],
  zbrojnice: ['Zbrojnice', 'gun', 'Střelivo a zbraně.'],
  kamna: ['Kamna', 'fire', 'Mouka, chléb, sušení.']
};
const N = (s: string): [string, number][] => s.split(' ').map(x => [x.split(':')[0], +(x.split(':')[1] || 1)]);
/** výrobek[*] | kusů | suroviny | úroveň místa | minut | dovednost práh ; * = chce plán */
const L = (st: Misto, t: string): Recept[] =>
  t
    .trim()
    .split('\n')
    .map(r => {
      const [a, n, need, lvl, min, d] = r.split('|').map(x => x.trim()),
        p = a.endsWith('*'),
        id = p ? a.slice(0, -1) : a;
      return {
        id,
        out: id.split('.')[0],
        n: +n,
        need: N(need),
        st,
        lvl: +lvl || 1,
        min: +min || 10,
        plan: p ? 1 : undefined,
        dov: d ? ([d.split(' ')[0], +d.split(' ')[1]] as [Dov, number]) : undefined
      };
    });
export const RECEPTY: Recept[] = [
  ...L(
    'ruce',
    `drevo|1|prkna:2|1|3
    obvaz|1|latka:2|1|4
    sipky|5|drevo hrebiky|1|10
    dlaha|1|prkna latka|1|6
    past|1|drat:2 hrebiky:2|1|15|mec 10
    udice|1|drevo drat lano|1|12
    papir|2|noviny:2|1|6
    zapalky|4|drevo sira|1|10|che 10
    lano|1|latka:2|1|10`
  ),
  ...L(
    'ponk',
    `soucastky|3|srot:4|1|15
    hrebiky|5|srot:3|1|8
    trubka|1|srot:3|1|15
    pacidlo|1|srot:4 izolepa|1|20
    obusek|1|prkna kuze|1|15
    kladivo|1|ocel:2 prkna|1|25|mec 10
    lopatka|1|ocel prkna|1|20
    pila|1|ocel drevo|1|20
    sekera|1|ocel:2 prkna|1|30|mec 15
    nuz|1|ocel latka|1|20
    kanystr|1|ropa:4|2|40|che 10
    lyze|1|prkna:3 kuze|1|60
    varic|1|srot:4 trubka|1|40|mec 20
    petrolejka|1|sklo drat ropa|1|20
    budik|1|soucastky|1|25|mec 10
    baterka|1|srot sklo drat|2|25|mec 15
    zarovka|2|sklo drat|2|20|mec 15
    elektronka|2|sklo drat:3|2|30|mec 30
    krumpac|1|ocel:3 prkna|2|40
    kosa|1|ocel:2 prkna|2|40
    kuse|1|prkna:3 ocel:2 lano|2|60|mec 25
    naradi|1|ocel:3 soucastky:4|2|50|mec 25
    paklice|1|ocel drat:3|2|30|zam 20
    klice|1|cu|2|15|zam 15
    lozisko|2|ocel:2|2|30|mec 25
    civka|3|cu:3 papir|2|30|mec 20
    kabel|2|cu:2 guma|2|25
    baterie|8|cu kyselina papir|2|25|che 20
    aku|1|cu kyselina|2|50|mec 35
    filtr|2|uhli:3 latka:2|2|20
    helma|1|ocel:2 latka|2|45|mec 20
    vesta|1|ocel:4 latka:4 izolepa:2|2|70|mec 30
    dozimetr*|1|elektronka soucastky baterie|2|60|mec 35
    vysilacka*|1|elektronka:2 civka baterie|3|90|mec 45
    radio*|1|elektronka drat:2|2|60|mec 30
    dalekohled*|1|sklo:3 trubka kuze|2|50|mec 25
    gp5*|1|guma:2 sklo|2|50
    svarecka*|1|civka:2 kabel ocel:2|3|120|mec 50
    motor*|1|ocel:4 lozisko:2 civka|3|180|mec 60
    pneu*|1|guma:2 drat|3|60|mec 40
    televizor*|1|elektronka:6 sklo:2 civka:2 bakelit:2|3|150|mec 60
    cip*|1|cu sklo kyselina|3|90|mec 70
    pancir*|1|titan:2 kuze:2|3|150|mec 65
    pancir.p*|1|plat:2 kuze:3|2|120|mec 40
    radio.k|4|krystal drat:6 bakelit|1|60
    vysilacka.k|2|krystal elektronka:2 baterie:4|2|90|mec 25
    kosa.l|3|lista prkna:3|1|40`
  ),
  ...L(
    'sici',
    `latka|3|bavlna:2|1|15
    latka.d|4|dlbavlna:3|1|12
    kabat.d|1|dlbavlna:4 latka:2|1|50
    lano.b|2|bavlna:2|1|15
    batoh|1|latka:4 lano|1|40
    avoska|1|lano|1|15
    sala|1|latka bavlna|1|20
    kukla|1|latka|1|15
    rukavice|2|kuze latka|1|20
    vatnik|1|latka:4 bavlna:2|1|60
    chalat|1|latka:3|1|30
    spacak|1|latka:4 bavlna:3|1|60
    usanka|1|latka:2 bavlna|1|40
    valenky|1|bavlna:2 latka|1|45
    bagancata|1|kuze guma|2|60
    holinky|1|guma|2|40
    tubetejka|1|latka barva|2|30
    papacha|1|kozesina|2|50
    plast|1|guma:2 latka:2|2|50
    dziny*|1|latka:3 barva hrebiky|2|45
    tankukla*|1|kuze latka:2|2|60
    kozich*|1|kozesina:2|2|100
    krosna*|1|latka:5 trubka:2 kuze:2|3|90
    oblek*|1|guma:5 latka:3 gp5|3|150`
  ),
  ...L(
    'lekar',
    `obvaz.b|3|bavlna:2 zelenka|1|12
    zelenka|4|bylinky vodka|1|20
    uhlicko|2|uhli:2|1|15
    lekarnicka|1|obvaz:3 jod zelenka|1|20
    prasky|3|bylinky:3 cukr|2|25|lec 15
    jod|3|sul:2 kyselina|2|30|che 20
    penicilin*|1|chleb:3 cukr:2 sklo|3|120|lec 40`
  ),
  ...L(
    'zbrojnice',
    `naboje12|4|prach papir srot|1|15
    naboje12.z|4|soucastky zapalky|1|15
    naboje9|6|prach cu|2|20
    naboje9.z|5|soucastky zapalky|1|15
    naboje762|5|prach ocel|2|20|str 20
    obrez|1|brokovnice|1|30
    brokovnice*|1|trubka:2 prkna:2 soucastky:3|2|90|mec 30
    pistole*|1|ocel:3 soucastky:4 bakelit|2|90|mec 35
    revolver*|1|ocel:4 soucastky:3 prkna|2|90|mec 35
    puska*|1|ocel:4 prkna:2 soucastky:4|2|120|mec 40
    ppsh*|1|ocel:5 soucastky:6 prkna|3|150|mec 50
    sks*|1|ocel:6 soucastky:6 prkna:2|3|160|mec 55
    samopal*|1|ocel:7 soucastky:8 prkna:2|3|200|mec 65
    svd*|1|ocel:7 soucastky:8 prkna:2 dalekohled|3|240|mec 75
    raketnice|1|trubka soucastky:2 bakelit|2|40
    kulomet.h*|1|hlaven ocel:5 soucastky:6|3|180|mec 55`
  ),
  ...L(
    'kamna',
    `mouka|2|obili:2|1|15
    chleb|3|mouka:2 voda sul|1|50
    chleb.k|2|mouka:2 voda|1|50
    suchary|3|chleb:2|1|30
    uhli|3|drevo:4|1|60
    voda|2|drevo|1|15
    svicka|5|salo latka|1|20
    mydlo|4|salo drevo:2|1|60
    salo|2|maso:2 sul|1|60
    kompot|2|repa cukr voda|1|40
    kompot.j|2|jablka:3 voda|1|30
    vino.h|2|hrozny:5 cukr|1|60`
  )
];
export const RECM: Record<string, Recept> = Object.fromEntries(RECEPTY.map(r => [r.id, r]));
/** Co se hráč musí nejdřív naučit: z rozebraných kusů, od trenéra, nebo z nálezu. */
export const PLANY = RECEPTY.filter(r => r.plan).map(r => r.id);
/** Co zbude z rozebrané věci, když na ni není recept nebo by z něj po půlení nezbylo nic. Víc, než sama váží, z ní nezbude nikdy. */
export const ROZ: Record<string, [string, number][]> = Object.fromEntries(
  `
  hodinky soucastky:1
  fotak sklo:1 soucastky:2
  hra cip:1
  magnetofon civka:1 soucastky:2 bakelit:1
  samovar cu:4
  sputnik hlinik:1 soucastky:1
  misa latka:1 bavlna:1
  kniha papir:1
  deska bakelit:1
  kazeta bakelit:1
  harmonika kuze:1 prkna:1 soucastky:1
  kytara drevo:1 drat:1
  sachy drevo:1
  matrjoska drevo:1
  mic guma:1
  kompas sklo:1
  savle ocel:1
  hokejka drevo:1
  hasak ocel:2
  kulomet ocel:6 soucastky:6
  svarbryle sklo:1
  budik soucastky:1
  vonavka sklo:1
  ikona prkna:1
  trafo civka:2 ocel:1
  turbina titan:1 lozisko:2 trubka:2
  panel cihly:1 srot:1
  kolej srot:3
  motor ocel:1 lozisko:1
  pneu guma:1
  aku srot:1
  radio soucastky:1
  dozimetr sklo:1 soucastky:1
  baterka srot:1
  petrolejka sklo:1
  pila ocel:1
  nuz srot:1
  lopatka ocel:1
  obusek drevo:1
  obrez ocel:1 soucastky:1
  rukavice latka:1
  sala latka:1
  tubetejka latka:1
  kukla latka:1
  avoska latka:1
  papacha kozesina:1
  bagancata kuze:1
  holinky guma:1
  vatnik latka:1 bavlna:1`
    .trim()
    .split('\n')
    .map(r => {
      const [i, ...L] = r.trim().split(' ');
      return [i, L.map(x => [x.split(':')[0], +x.split(':')[1]])];
    })
);
const SLOZENE = new Set(['nastroj', 'cennost', 'zbran', 'odev']);
/** Co z věci zbude: vlastní seznam, nebo část receptu. Suroviny, jídlo, léky a střelivo se nerozebírají. u = jak velký díl se zachrání. */
export function zbude(i: string, u = 0.5, rc?: string): [string, number][] {
  const d = ITEMS[i],
    r = RECM[i],
    v = rc && rc !== i ? RECM[rc] : undefined;
  let L: [string, number][];
  if (v) {
    // vyrobeno jinak: zbude z toho, co do věci opravdu přišlo, a aspoň jeden kus
    const z = v.need.map(([x, n]) => [x, n / v.n] as [string, number]);
    L = z.map(([x, n]) => [x, Math.floor(n * u)]);
    if (!L.some(x => x[1]))
      L = z
        .filter(x => x[1] >= 1)
        .slice(-1)
        .map(([x]) => [x, 1]);
  } else
    L = (ROZ[i] || (r && SLOZENE.has(d?.cat) ? r.need.map(([x, n]) => [x, n / 2 / Math.max(1, r.n)]) : [])).map(
      ([x, n]) => [x, Math.floor(n * u * 2)] as [string, number]
    );
  L = L.filter(x => x[1] > 0);
  const vaha = () => L.reduce((a, [x, n]) => a + ITEMS[x].kg * n, 0),
    kusu = () => L.reduce((a, x) => a + x[1], 0);
  // z pistole nezbudou dvě kila železa
  while (kusu() > 1 && vaha() > d.kg * (u > 0.5 ? 1.15 : 0.9)) {
    const m = L.reduce((a, x) => (ITEMS[x[0]].kg * x[1] > ITEMS[a[0]].kg * a[1] ? x : a));
    m[1]--;
    L = L.filter(x => x[1] > 0);
  }
  return L;
}
