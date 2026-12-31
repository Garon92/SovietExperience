// K čemu všemu je která věc dobrá. Z toho je řádek „Hodí se na“ ve vysvětlivce i kontrola, že nic není k ničemu.
import { ITEMS } from './items';
import { RECEPTY, RECM, zbude } from './kraft';
import { MAT, UPRAVY, DILY } from './dilna';
import { STATIONS } from './rules';
import { STAVBY } from './vyroba';
import { CO_CHCE, LEKY_CHCE, CO_DAR, JIDLO_DARY } from './lide';
import { UCINKY } from './ucinky';
import { JIDLA } from './kuchyne';
import { STAVBY5 } from './moc';
/** Co se dá s věcí udělat přímo a není to vidět z dat. */
export const PRIMO: Record<string, string[]> = {
  noviny: ['ke čtení', 'izolace do kabátu'],
  kniha: ['k učení'],
  dopis: ['ke čtení', 'doručit'],
  mapa: ['odkryje okolí'],
  kompas: ['zkrátí cestu'],
  lyze: ['rychlejší cesta sněhem'],
  fotak: ['fotky do zakázek'],
  film: ['do foťáku'],
  samovar: ['nálada doma'],
  matrjoska: ['při přepadení v ní schováš jednu drobnost', 'dárek'],
  odznak: ['respekt u vojáků', 'dárek'],
  medaile: ['respekt u vojáků', 'dárek'],
  harmonika: ['uklidní dům', 'nálada doma'],
  kytara: ['uklidní dům', 'nálada doma'],
  magnetofon: ['pouští kazety', 'nálada doma'],
  kazeta: ['hudba do magneťáku', 'dárek'],
  deska: ['hudba', 'nálada doma'],
  sachy: ['přátelství', 'nálada doma'],
  mydlo: ['umyješ se: lepší řeč i ceny'],
  cigarety: ['na nervy', 'drobný úplatek'],
  vodka: ['drobný úplatek'],
  budik: ['odláká celé patro'],
  televizor: ['uklidní celý vchod', 'nálada doma'],
  ikona: ['věřící zaplatí víc', 'nálada doma'],
  zlato: ['výkup všude za stejnou cenu', 'na černém trhu platí jako peníze'],
  dolary: ['platí na černém trhu'],
  sputnik: ['pověst u vědců'],
  misa: ['nálada doma'],
  mic: ['nálada doma'],
  hra: ['nálada doma'],
  razitko: ['úřední výhody', 'propustky'],
  propustka: ['projdeš závorou', 'úřední výhody'],
  talony: ['výplata řidičů', 'smění se za rubly'],
  radio: ['hlasy slyšíš i na cestě', 'zprávy o cenách'],
  vysilacka: ['hlasy slyšíš i na cestě', 'zprávy o cenách'],
  dozimetr: ['ukáže záření'],
  filtr: ['do plynovky'],
  gp5: ['do záření a plynu'],
  klice: ['otevře dveře', 'dům nezačne poplach'],
  paklice: ['lepší odemykání', 'tiché dveře'],
  pila: ['víc dřeva z nábytku'],
  naradi: ['ponk na cesty', 'opravy cestou'],
  svarecka: ['odřízne zamčené dveře', 'opravy strojů za půl'],
  dalekohled: ['rozhled z ulice'],
  baterie: ['do baterky'],
  baterka: ['svítí'],
  petrolejka: ['svítí a hřeje'],
  svicka: ['hodinu hřeje', 'hodinu drží strach ze tmy dál'],
  zapalky: ['rozdělá oheň'],
  lano: ['vytáhne auto z ledu'],
  udice: ['ryby', 'jídlo na cestě'],
  varic: ['vaření kdekoliv', 'teplo na cestě'],
  spacak: ['spánek kdekoliv', 'nocleh na cestě'],
  past: ['na zvěř', 'na lupiče u dveří'],
  mina: ['na cestu nájezdníkům', 'do brány dvora'],
  dynamit: ['probourá zeď', 'do boje'],
  granat: ['do boje', 'na černém trhu platí jako peníze'],
  molotov: ['do boje', 'zapálí celý kout'],
  kourovka: ['do boje', 'útěk bez rány do zad'],
  plyn: ['do boje', 'uspí celou místnost'],
  adrenalin: ['akce navíc v boji', 'zažene únavu'],
  morfium: ['utlumí bolest', 'na černém trhu platí jako peníze'],
  ledek: ['hnojivo do skleníku a na pole', 'lidé ho shánějí'],
  sira: ['hnojivo do skleníku a na pole'],
  sipky: ['půlka se po boji najde'],
  cip: ['oprava počítače', 'na černém trhu platí jako peníze'],
  svetlice: ['přivolá pomoc'],
  uran: ['palivo do turbogenerátoru', 'na černém trhu platí jako peníze'],
  turbina: ['zakázky'],
  trafo: ['rozsvítí město'],
  kolej: ['oprava tratí'],
  motor: ['oprava aut'],
  pneu: ['oprava aut'],
  aku: ['oprava aut'],
  kanystr: ['palivo do auta', 'generátor doma', 'petrolejka'],
  ropa: ['palivo do náklaďáku', 'agregát na dvoře', 'rafinerie'],
  obili: ['mouka', 'krmivo'],
  esus: ['jídlo s účinkem'],
  voda: ['vaření'],
  avoska: ['víc uneseš'],
  svarbryle: ['neoslepí tě světlice'],
  kukla: ['zlá pověst drží napůl'],
  raketnice: ['zapálí i oslepí'],
  kaviar: ['na černém trhu platí jako peníze'],
  helma: ['chrání hlavu'],
  ruda: ['v peci z ní je měď'],
  pisek: ['v peci z něj je sklo'],
  spoj: ['moduly', 'zlaté výkresy'],
  v_cerv: ['platí se jimi výzkum'],
  v_zel: ['platí se jimi výzkum'],
  v_modr: ['platí se jimi výzkum'],
  v_cern: ['platí se jimi výzkum obrany'],
  v_zlat: ['platí se jimi velký výzkum'],
  v_hvez: ['platí se jimi výzkum bez konce', 'za jeden start jich je sto'],
  m_tempo: ['do stroje na dvoře'],
  m_uspora: ['do stroje na dvoře'],
  m_vytezek: ['do stroje na dvoře'],
  dil_rak: ['start z kosmodromu'],
  vorkut: ['hoří dvakrát déle než uhlí', 'koks do pece'],
  koks: ['třikrát víc oceli z pece'],
  dehet: ['guma a barva z rafinerie', 'hoří v pochodni'],
  mazut: ['topí celému městu z teplárny', 'hoří v pochodni'],
  surova: ['nafta, guma i bakelit z rafinerie'],
  bauxit: ['hliník z elektrolýzy'],
  hlaven: ['na kulomet a na věž na dvoře'],
  plat: ['na stroj na dvoře'],
  podvozek: ['velké vozíky na dvoře', 'vlastní náklaďák z garáže'],
  diamant: ['korunky do hlubinného vrtu', 'všude ho rádi vykoupí'],
  vrtak: ['hlubinný vrt kope kdekoliv'],
  lodnik: ['na sklad na dvoře', 'na překladiště'],
  lista: ['kombajn na pole'],
  letmotor: ['letadlo z garáže', 'turbína'],
  krystal: ['rádiový stožár', 'vysílačky a družice'],
  sazenice: ['čaj a réva ve skleníku'],
  tryska: ['rampa pro sondy', 'díl rakety'],
  dlbavlna: ['zimníky pro všechny', 'plátno na křídla'],
  druzice: ['start z kosmodromu']
};
/** Čtvrtý pád nemocí: „pomůže na…“ */
const NA_CO: Record<string, string> = {
  Krvácení: 'krvácení',
  Zlomenina: 'zlomeninu',
  Nachlazení: 'nachlazení',
  Otrava: 'otravu',
  'Nemoc z ozáření': 'ozáření',
  Nákaza: 'nákazu',
  Kocovina: 'kocovinu',
  'Chybí cigarety': 'nervy'
};
/** Jeden důvod na řádek, nejdůležitější první. Do popisku se vejde pár názvů, hledání potřebuje `vse`. */
export function uziti(i: string, vse = false): string[] {
  const d = ITEMS[i],
    U: string[] = [...(PRIMO[i] || [])];
  if (d.slot && d.slot !== 'svetlo') U.push(d.slot === 'zbran' ? 'boj' : 'nošení');
  if (d.hod) U.push('do boje');
  if (d.cat === 'naboje') U.push('střelivo');
  if (d.food || d.water || d.hp || d.rad || d.nrg || d.warm) U.push(d.hp || d.rad ? 'ošetření' : !d.food && d.water ? 'k pití' : 'k snědku');
  const L = Object.values(UCINKY)
    .filter(u => u.lek?.includes(i))
    .map(u => NA_CO[u.cs] || u.cs.toLowerCase());
  if (L.length) U.push('pomůže na ' + L.join(' a '));
  if (d.druh || JIDLA.some(j => j.z.some(z => z[0] === '=' && z.slice(1).split('/').includes(i)))) U.push('do hrnce');
  const V = [...new Set(RECEPTY.filter(r => r.need.some(n => n[0] === i)).map(r => ITEMS[r.out].cs.toLowerCase()))];
  if (V.length) U.push('výroba: ' + V.slice(0, vse ? undefined : 3).join(', '));
  if (MAT[i] && Object.values(DILY).some(D => D.some(x => x.na.includes(i)))) U.push('díl do výbavy');
  const P = UPRAVY.filter(u => u.need.some(n => n[0] === i)).map(u => u.cs.toLowerCase());
  if (P.length) U.push('úprava: ' + P.slice(0, vse ? undefined : 2).join(', '));
  if (STATIONS.some(s => s.cost.some(c => c.some(n => n[0] === i)))) U.push('stavba doma');
  if (Object.values(STAVBY).some(s => s && ((s as any).cost?.some((n: any) => n[0] === i) || JSON.stringify(s).includes(`"${i}"`))))
    U.push('stroje na dvoře');
  if (STAVBY5.some(s => s.f.some(f => f[1].some(n => n[0] === i)))) U.push('velké stavby');
  if (CO_DAR.includes(i) || JIDLO_DARY.includes(i)) U.push('dárek');
  else if (CO_CHCE.includes(i) || LEKY_CHCE.includes(i)) U.push('když si o to někdo řekne');
  if (zbude(i).length || (d.slot && !RECM[i])) U.push('rozebrat');
  return [...new Set(U)];
}
const HLEDA: Record<string, string> = {};
/** Text bez háčků a velkých písmen, ať na nich při hledání nezáleží. */
export const bezHacku = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
/** Najde věc podle jména, podle druhu (pojmenovaná sekera je pořád sekera) i podle toho, na co všechno je. */
export function hledaSe(s: { i: string }, jmeno: string, co: string): boolean {
  const q = bezHacku(co.trim());
  return bezHacku(jmeno).includes(q) || (HLEDA[s.i] ||= bezHacku([ITEMS[s.i].cs, ...uziti(s.i, true)].join('|'))).includes(q);
}
