// První snímek z družice: kde se ten večer svítilo. Dá se ukázat lidem doma a tomu, kdo na něj čeká ve stepi.
import { S, dayN, type Clovek } from '../core/state';
import { hash } from '../core/rng';
import { CITIES } from '../data/cities';
import { obecM } from '../data/mista';
import { domov, jeVidet } from './svet';
import { zapis } from './denik';

export interface SnimekS {
  /** den prvního startu */ d: number;
  /** města, která ten večer svítila */ sv: string[];
  dom: string;
}
/** Co je vidět shora právě teď. */
export const svitiTed = () => CITIES.filter(c => jeVidet(c.id)).map(c => c.id);
/** Družice pošle snímek po každém startu, schová se ten první. */
export function vyfotZvrchu(): boolean {
  if (S.sni) return false;
  S.sni = { d: dayN(), sv: svitiTed(), dom: domov() };
  zapis('foto', `První snímek z družice. Svítí ${S.sni.sv.length} z ${CITIES.length} měst`);
  return true;
}
/** Které město je jeho: kam ho má hráč dovézt domů, jinak odkud ho zná. Kdo s hráčem žije, na to svoje nezapomněl. */
export const rodne = (k: Clovek): string => obecM(S.vezu?.find(v => v.id === k.id)?.kam || (k.prani === 'domu' && k.pn) || k.puv || k.mesto);
/** Jak je na tom na snímku jeho město: svítí, je tam tma, nebo se na fotku nevešlo (vesnice, čtvrť). */
export const mestoNaSnimku = (k: Clovek): 'sviti' | 'tma' | '' => {
  const m = rodne(k);
  return !CITIES.some(c => c.id === m) ? '' : jeVidet(m) ? 'sviti' : 'tma';
};
/** Má smysl mu snímek ukázat? Komu na něm chybělo jeho město, ten ho chce vidět znovu, až se rozsvítí. */
export const ukazat = (k: Clovek): boolean => !!S.sni && (!k.sni || (k.sni === 1 && mestoNaSnimku(k) === 'sviti'));
const SLOVA: Record<'sviti' | 'tma' | 'nic', string[]> = {
  sviti: [
    'Tady. Tohle je {m}. Svítí.',
    'To světlo znám. {m}. Ještě chvíli mi to nech.',
    '{m}. Vypadá menší, než jak si ho pamatuju.',
    'Počkej. {m} svítí? Kdo tam je?'
  ],
  tma: ['{m} tam není. Ukaž mi to, až tam bude.', 'Tady má být {m}. Je tam jenom tma.', '{m} jsem {našel|našla} podle řeky. Nesvítí.'],
  nic: ['Hledám nás. Jsme moc malí.', 'My tam nejsme. Ale to světlo vedle, to znám.']
};
/** Co k tomu řekne. Každý něco jiného, tentýž člověk pořád totéž. */
export const slovoKeSnimku = (id: string, jak: ReturnType<typeof mestoNaSnimku>, m: string): string => {
  const L = SLOVA[jak || 'nic'];
  return L[hash('snimek' + id) % L.length].replace('{m}', m);
};
