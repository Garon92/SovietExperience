// K čemu všemu je která věc dobrá. Z toho je řádek „Hodí se na“ ve vysvětlivce i kontrola, že nic není k ničemu.
import { ITEMS } from './items';
import { RECEPTY, ROZ } from './kraft';
import { MAT, UPRAVY, DILY } from './dilna';
import { STATIONS } from './rules';
import { STAVBY } from './vyroba';
import { CO_CHCE, LEKY_CHCE, CO_DAR, JIDLO_DARY } from './lide';
import { UCINKY } from './ucinky';
import { JIDLA } from './kuchyne';
/** Co se dá s věcí udělat přímo a není to vidět z dat. */
export const PRIMO: Record<string, string[]> = {
  noviny: ['ke čtení', 'izolace do kabátu'],
  kniha: ['k učení'],
  dopis: ['ke čtení', 'doručit'],
  mapa: ['ukáže kraj'],
  kompas: ['zkrátí cestu'],
  lyze: ['rychlejší cesta sněhem'],
  fotak: ['fotky do zakázek'],
  film: ['do foťáku'],
  samovar: ['nálada doma'],
  matrjoska: ['skrýš při přepadení', 'dárek'],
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
  budik: ['odláká celý dům'],
  televizor: ['uklidní celý vchod', 'nálada doma'],
  ikona: ['věřící zaplatí víc', 'nálada doma'],
  zlato: ['všude stejná cena', 'na černém trhu platí jako peníze'],
  dolary: ['platí na černém trhu'],
  sputnik: ['pověst u vědců'],
  misa: ['nálada doma'],
  mic: ['nálada doma'],
  hra: ['nálada doma'],
  razitko: ['úřední výhody', 'propustky'],
  propustka: ['projdeš závorou', 'úřední výhody'],
  talony: ['výplata řidičů', 'smění se za rubly'],
  radio: ['zprávy o cenách'],
  vysilacka: ['zprávy o cenách'],
  dozimetr: ['ukáže záření'],
  filtr: ['do plynovky'],
  gp5: ['do záření a plynu'],
  klice: ['otevře dveře', 'dům nezačne poplach'],
  paklice: ['lepší odemykání', 'tiché dveře'],
  pila: ['víc dřeva z nábytku'],
  naradi: ['ponk na cesty', 'poruchy na silnici'],
  svarecka: ['odřízne zamčené dveře', 'opravy strojů za půl'],
  dalekohled: ['rozhled z ulice'],
  baterie: ['do baterky'],
  baterka: ['svítí'],
  petrolejka: ['svítí a hřeje'],
  svicka: ['zahřeje', 'zažene strach ze tmy'],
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
  uran: ['dva týdny proudu v kotli', 'na černém trhu platí jako peníze'],
  turbina: ['velké stavby', 'zakázky'],
  trafo: ['rozsvítí město', 'velké stavby'],
  panel: ['velké stavby'],
  kolej: ['oprava tratí', 'velké stavby'],
  cement: ['velké stavby'],
  motor: ['oprava aut', 'velké stavby'],
  pneu: ['oprava aut'],
  aku: ['oprava aut'],
  kanystr: ['palivo do auta', 'pohon generátoru'],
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
  druzice: ['start z kosmodromu']
};
/** Jeden důvod na řádek, nejdůležitější první. */
export function uziti(i: string): string[] {
  const d = ITEMS[i],
    U: string[] = [...(PRIMO[i] || [])];
  if (d.slot && d.slot !== 'svetlo') U.push(d.slot === 'zbran' ? 'boj' : 'nošení');
  if (d.hod) U.push('do boje');
  if (d.cat === 'naboje') U.push('střelivo');
  if (d.food || d.water || d.hp || d.rad || d.nrg || d.warm) U.push(d.hp || d.rad ? 'ošetření' : 'k snědku');
  if (Object.values(UCINKY).some(u => u.lek?.includes(i))) U.push('léčí');
  if (d.druh || JIDLA.some(j => j.z.some(z => z[0] === '=' && z.slice(1).split('/').includes(i)))) U.push('do hrnce');
  const V = [...new Set(RECEPTY.filter(r => r.need.some(n => n[0] === i)).map(r => ITEMS[r.out].cs.toLowerCase()))];
  if (V.length) U.push('výroba: ' + V.slice(0, 3).join(', '));
  if (MAT[i] && Object.values(DILY).some(D => D.some(x => x.na.includes(i)))) U.push('díl do výbavy');
  const P = UPRAVY.filter(u => u.need.some(n => n[0] === i)).map(u => u.cs.toLowerCase());
  if (P.length) U.push('úprava: ' + P.slice(0, 2).join(', '));
  if (STATIONS.some(s => s.cost.some(c => c.some(n => n[0] === i)))) U.push('stavba doma');
  if (Object.values(STAVBY).some(s => s && ((s as any).cost?.some((n: any) => n[0] === i) || JSON.stringify(s).includes(`"${i}"`))))
    U.push('stroje na dvoře');
  if (CO_CHCE.includes(i) || LEKY_CHCE.includes(i) || CO_DAR.includes(i) || JIDLO_DARY.includes(i)) U.push('dárek');
  if (ROZ[i] || d.slot) U.push('rozebrat');
  return [...new Set(U)];
}
