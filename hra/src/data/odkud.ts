// Kde se která věc bere. Počítá se rovnou z kořisti, receptů, strojů a trhu, takže se s hrou nikdy nerozejde.
import { KRAJOVA, JEN_Z } from './krajove';
import { ITEMS, LOOT } from './items';
import { S, cityS, um } from '../core/state';
import { RECEPTY, Recept, VENKU_BERE, nutne, zbude } from './kraft';
import { STAVBY, Lozisko, Rec } from './vyroba';
import { ZBOZI } from './zbozi';
import { FOES, SCRAP } from './rules';
import { PROPS } from '../world/props';
import { NEPRATELE } from './nepratele';
import { patri, vKraji } from './korist';
import { vahaZ } from './bohatstvi';
import { KRAJ } from './kraje';
/** Kam hráč sahá, česky. */
export const TRUHLY: Record<string, string> = {
  kuchyn: 'kuchyně',
  lednice: 'lednice',
  obyvak: 'obývák',
  satnik: 'šatník',
  botnik: 'botník',
  postel: 'pod postelí',
  knihy: 'knihovna',
  koupelna: 'koupelna',
  lekar: 'lékárnička',
  dilna: 'dílna',
  kufr: 'kufr',
  krabice: 'krabice',
  bedna: 'bedna',
  trezor: 'trezor',
  zbrane: 'skříň na zbraně',
  zasoby: 'zásoby',
  auto: 'vrak auta',
  autobus: 'autobus',
  odpad: 'popelnice',
  kiosek: 'kiosek',
  garaz: 'garáž',
  vojsko: 'vojenská bedna',
  schranky: 'schránky',
  sklep: 'kolna',
  trida: 'škola',
  ordinace: 'ordinace',
  kancelar: 'kancelář',
  pult: 'obchod',
  stroj: 'továrna',
  skrinka: 'šatna',
  oltar: 'kostel',
  hrob: 'hřbitov',
  uhlak: 'hromada uhlí',
  nafta: 'sudy nafty',
  obili: 'pytle obilí',
  bavlna: 'pytle bavlny',
  vino: 'sudy vína',
  dzbany: 'hliněné džbány',
  ovoce: 'stánek s ovocem',
  siti: 'šicí stroj',
  kozesiny: 'saně',
  stavba: 'staveniště',
  trafo: 'trafostanice',
  naklad: 'nákladní vagon',
  paluba: 'loď',
  dul: 'důl',
  archiv: 'archiv',
  laborator: 'laboratoř',
  kompoty: 'police kompotů',
  brambory: 'hromada brambor',
  kotel: 'varný kotel',
  mrazak: 'mrazák',
  haky: 'háky v mrazírně',
  pracka: 'pračka',
  truhla: 'malovaná truhla',
  jurta: 'jurta',
  cajovna: 'čajovna',
  bazar: 'tržní stánek',
  kasa: 'pokladna',
  straz: 'strážní budka',
  pricna: 'vězení',
  pocitac: 'sál s počítači',
  zila: 'rudná žíla',
  spaleniste: 'vyhořelý dům',
  sarkofag: 'kamenná rakev',
  kombajn: 'kombajn',
  truhlarna: 'pila',
  site: 'rybářské sítě',
  sporak: 'sporák'
};
export interface Zdroj {
  ic: string;
  /** jak se to dělá: najít, vyrobit… */ jak: string;
  cs: string;
  r?: Recept;
  /** stroj to umí jen v těchhle krajích */ kr?: string[];
  /** a tady, kde hráč je, to neumí */ jinde?: boolean;
}
/** Co stojí skoro v každém domě nebo ulici. Rada „hledej v kostele“ je k ničemu, když je to i v kuchyni. */
const BEZNE = new Set(
  'kuchyn sporak lednice obyvak satnik botnik postel knihy koupelna pracka siti krabice kufr schranky auto autobus odpad garaz sklep kiosek zasoby bedna dilna'.split(
    ' '
  )
);
const nej = new Map<string, [string, number][]>();
/** Ve kterých skříních se na to narazí nejspíš, od nejlepší. Vzácná místa se počítají za třetinu. */
export function lezi(i: string): [string, number][] {
  let L = nej.get(i);
  if (L) return L;
  L = [];
  const d = ITEMS[i];
  for (const t in LOOT) {
    if (!TRUHLY[t]) continue;
    let w = 0,
      c = 0;
    for (const x of LOOT[t]) {
      c += x[1];
      if (x[0] === i) w += x[1];
    }
    if (d.kr && patri(i, t)) w += d.slot || d.q > 2 ? 0.5 : 1.4;
    if (w) L.push([t, (w / c) * (BEZNE.has(t) ? 1 : 0.35)]);
  }
  L.sort((a, b) => b[1] - a[1]);
  nej.set(i, L);
  return L;
}
/**
 * Jak často na tu věc hráč narazí v téhle schránce v tomhle kraji, 0 až 1. Počítá se stejně jako kořist: co je z jiného kraje,
 * to tu v konkrétním ponku neleží, i když jinde v ponku bývá.
 */
export function sanceV(i: string, tbl: string, kraj: string, mesto = ''): number {
  const d = ITEMS[i],
    L = LOOT[tbl] || LOOT.krabice;
  if (!d || (d.jen && d.jen !== kraj)) return 0;
  const vaha = (x: string, w: number) => w * vKraji(ITEMS[x]?.kr, kraj) * (mesto ? vahaZ(x, mesto) : 1);
  let c = 0,
    w = 0;
  for (const [x, v] of L) {
    c += vaha(x, v);
    if (x === i) w += vaha(x, v);
  }
  if (d.kr?.includes(kraj) && !d.zvl && patri(i, tbl)) w += vaha(i, d.slot || d.q > 2 ? 0.5 : 1.4);
  return w / Math.max(c, w, 1e-6);
}
const male = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const V = { ...FOES, ...NEPRATELE } as Record<string, { cs: string; stroj?: 1; boss?: 1; loot?: [string, number, number?][] }>;
const vse = new Map<string, Zdroj[]>();
/** Všechny cesty k věci, nejsnazší první. */
export function odkudJe(i: string): Zdroj[] {
  const u = UMENI[i],
    kraj = (S && cityS()?.kraj) || '',
    Z = zdroje(i).map(z =>
      z.kr && !z.kr.includes(kraj) ? { ...z, cs: `${z.cs} (tady ne, ${z.kr.length > 1 ? 'třeba' : 'jen'} ${KRAJ[z.kr[0]].v})`, jinde: true } : z
    );
  // napřed co jde tady, teprve potom co by šlo v jiném kraji
  if (Z.some(z => z.jinde)) Z.sort((a, b) => +!!a.jinde - +!!b.jinde);
  // co na recept padne a co si postava připraví sama, to záleží na jejích schopnostech
  return [
    ...(u && um(u[0]) ? [{ ic: u[2], jak: 'ráno', cs: u[1] }] : []),
    ...Z.map(z =>
      z.r
        ? {
            ...z,
            cs: [...(VENKU_BERE[i] ? ['sníh zvenku'] : []), ...nutne(z.r).map(n => male(ITEMS[n[0]].cs) + (n[1] > 1 ? ' ' + n[1] : ''))].join(', ')
          }
        : z
    )
  ];
}
/** Co si domácí chemik připraví sám: schopnost, jak často a ikona. */
export const UMENI: Record<string, [string, string, string]> = {
  kourovka: ['cheKoure', 'připravíš si ji každé ráno', 'smoke'],
  svetlice: ['cheSvetlo', 'připravíš si ji každé ráno', 'flare'],
  penicilin: ['chePen', 'ošetřovna ho uvaří každý třetí den', 'pills']
};
/** Cesty k věci, které jsou pro každého stejné. */
function zdroje(i: string): Zdroj[] {
  let Z = vse.get(i);
  if (Z) return Z;
  Z = [];
  const d = ITEMS[i],
    L = lezi(i).filter((x, j, A) => j < 3 && x[1] > A[0][1] * 0.3);
  if (L.length) Z.push({ ic: 'search', jak: L[0][1] < 0.006 ? 'vzácně' : 'najdeš', cs: L.map(x => TRUHLY[x[0]]).join(', ') });
  for (const r of RECEPTY) if (r.out === i) Z.push({ ic: 'hammer', jak: 'vyrobíš', cs: '', r });
  const H = new Set<Lozisko>();
  for (const k in STAVBY)
    for (const r of (STAVBY[k as 'pec']!.recs || []) as Rec[])
      if (r.out === i || r.b?.[0] === i) {
        if (r.h) H.add(r.h as Lozisko);
        else {
          const cs = male(STAVBY[k as 'pec']!.cs) + (r.in.length ? ': ' + r.in.map(n => male(ITEMS[n[0]].cs)).join(', ') : ''),
            uz = Z.find(z => z.jak === 'na dvoře' && z.cs === cs);
          // stejný stroj ze stejných surovin je jedna cesta, i když má v každém kraji vlastní postup
          if (uz) uz.kr = uz.kr && r.kr ? [...new Set([...uz.kr, ...r.kr])] : undefined;
          else Z.push({ ic: STAVBY[k as 'pec']!.ic, jak: 'na dvoře', cs, ...(r.kr ? { kr: [...r.kr] } : {}) });
        }
      }
  if (H.size) Z.push({ ic: 'lopata', jak: 'kopeš', cs: [...H].map(h => HALDU[h]).join(', ') });
  const R = Object.keys(ITEMS).filter(x => zbude(x).some(n => n[0] === i));
  if (R.length && !L.length)
    Z.push({
      ic: 'recycle',
      jak: 'rozebereš',
      cs: R.sort((a, b) => ITEMS[a].val - ITEMS[b].val)
        .slice(0, 3)
        .map(x => male(ITEMS[x].cs))
        .join(', ')
    });
  // vypáčený nábytek: televize dá elektronku, vana železo, suť cihly
  const N0 = Object.keys(SCRAP)
    .filter(k => SCRAP[k].some(n => n[0] === i) && PROPS[k as 'stul'])
    .sort((a, b) => SCRAP[b].find(n => n[0] === i)![1] - SCRAP[a].find(n => n[0] === i)![1]);
  if (N0.length)
    Z.splice(Math.min(1, Z.length), 0, {
      ic: 'hammer',
      jak: 'rozebereš',
      cs: [...new Set(N0.map(k => male(PROPS[k as 'stul'].cs)))].slice(0, 3).join(', ')
    });
  if (ZBOZI.some(z => z.i === i)) Z.push({ ic: 'scales', jak: 'koupíš', cs: 'na každém trhu' });
  // jen druhy běžných nepřátel; velitele ať si každý najde sám
  const N = Object.values(V).filter(f => !f.boss && f.loot?.some(l => l[0] === i));
  if (N.length && Z.length < 2)
    Z.push({
      ic: 'skull',
      jak: 'mívá',
      cs: N.slice(0, 3)
        .map(f => male(f.cs))
        .join(', ')
    });
  if (d.jen)
    // krajová věc: napřed odkud je, teprve pak kde na ni narazit
    Z.unshift({ ic: 'map', jak: 'jen', cs: `${KRAJ[d.jen].v}: ${KRAJOVA[JEN_Z[i]].kde} a trh` });
  else if (d.kr)
    Z.push({
      ic: 'map',
      jak: 'hlavně',
      cs: d.kr
        .slice(0, 3)
        .map(k => KRAJ[k]?.v || k)
        .join(', ')
    });
  if (JINDE[i]) Z.push(JINDE[i]);
  if (ULICE[i]) Z = [ULICE[i], ...Z.filter(z => z.jak !== ULICE[i].jak)];
  if (!Z.length) Z.push({ ic: 'conv', jak: 'od lidí', cs: 'dostaneš nebo vyměníš' });
  // hned za tím, kde věc leží, je stroj, který ji dělá pořád dokola
  const kolik = (z: Zdroj) => (['jen', 'najdeš', 'vzácně'].includes(z.jak) || z === ULICE[i] ? 0 : ['na dvoře', 'kopeš'].includes(z.jak) ? 1 : 2);
  Z.sort((a, b) => kolik(a) - kolik(b));
  vse.set(i, Z);
  return Z;
}
const HALDU: Record<Lozisko, string> = {
  halda_uhli: 'haldu uhlí',
  halda_srot: 'haldu šrotu',
  halda_ruina: 'haldu suti',
  halda_med: 'měděnou rudu',
  halda_polom: 'polom',
  halda_letadla: 'hřbitov letadel',
  halda_vorkut: 'vorkutskou haldu',
  halda_bauxit: 'haldu bauxitu',
  halda_diamant: 'diamantovou zem'
};
/** Co dá ulice a příroda: stojí v seznamu první. */
const ULICE: Record<string, Zdroj> = {
  drevo: { ic: 'sekera', jak: 'pokácíš', cs: 'strom, sekerou nebo pilou' },
  voda: { ic: 'studna', jak: 'nabereš', cs: 'studna, pumpa, kašna' },
  cihly: { ic: 'lopata', jak: 'rozebereš', cs: 'suť v domech i na ulici' },
  pisek: { ic: 'lopata', jak: 'nabereš', cs: 'pískoviště, pytle písku' },
  ryba: { ic: 'ryby', jak: 'nachytáš', cs: 'u řeky, chce to udici' }
};
/** Další cesty, které se z tabulek nepoznají. */
const JINDE: Record<string, Zdroj> = {
  esus: { ic: 'kotlik', jak: 'uvaříš', cs: 'v hrnci ze tří surovin' },
  voda: { ic: 'vlocka', jak: 'rozpustíš', cs: 'v zimě sníh v hrnci' },
  v_hvez: { ic: 'druzice', jak: 'pošle', cs: 'družice, sto za start' },
  uran: { ic: 'penize', jak: 'koupíš', cs: 'výjimečně pod pultem' },
  guma: { ic: 'kolo', jak: 'probereš', cs: 'staré pneumatiky na ulici' },
  ropa: { ic: 'ropa', jak: 'stočíš', cs: 'čerpadlo nebo nádrž na ulici' },
  cu: { ic: 'bolt', jak: 'odmotáš', cs: 'transformátor na ulici' },
  obili: { ic: 'obili', jak: 'nabereš', cs: 'silo' },
  med: { ic: 'vcely', jak: 'vybereš', cs: 'včelí úly' },
  caj: { ic: 'cup', jak: 'natrháš', cs: 'čajovník' },
  bavlna: { ic: 'bavlna', jak: 'natrháš', cs: 'bavlníkové pole' },
  hrozny: { ic: 'hrozny', jak: 'sklidíš', cs: 'vinice' },
  brambory: { ic: 'obili', jak: 'sklidíš', cs: 'zelný záhon' },
  cibule: { ic: 'obili', jak: 'sklidíš', cs: 'zelný záhon, skleník' }
};
/** Dvě nejsnazší cesty do řádku vysvětlivky. Kde má výroba svůj vlastní řádek, tam se vynechá. */
export const odkudKratce = (i: string, bezDvora = false): string => {
  const V = odkudJe(i).filter(z => !bezDvora || !['na dvoře', 'kopeš'].includes(z.jak)),
    Z = V.some(z => !z.jinde) ? V.filter(z => !z.jinde) : V;
  return Z.slice(0, 2)
    .map(z =>
      z.jak === 'vyrobíš'
        ? 'vyrobíš'
        : z.jak === 'najdeš' || (z.jak === 'koupíš' && z.ic === 'scales')
          ? z.cs
          : z.jak === 'na dvoře'
            ? 'dvůr: ' + z.cs.split(':')[0]
            : z.jak + (z.jak === 'jen' ? ' ' : ': ') + z.cs
    )
    .filter((x, j, A) => A.indexOf(x) === j)
    .join(' · ');
};
