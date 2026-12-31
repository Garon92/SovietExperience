// Účinky na čas: zranění, nemoci, jídlo, nálada. Každý má ikonu na liště, vysvětlivku a čísla ve společném slovníku bonusů.
import type { Mod } from './rules';
export interface UcD {
  cs: string;
  ic: string;
  t: string;
  /** dobrý účinek */ dob?: 1;
  /** drží do konce boje, hodiny se u něj neukazují */ boj?: 1;
  m?: Partial<Record<Mod, number>>;
  /** zdraví za hodinu */ hp?: number;
  /** co ho zruší */ lek?: string[];
}
export const UCINKY: Record<string, UcD> = {
  krvaci: { cs: 'Krvácení', ic: 'krvaci', t: 'Obvaž to, jinak ubývá zdraví.', hp: -14, lek: ['obvaz', 'lekarnicka'] },
  zlom: { cs: 'Zlomenina', ic: 'zlom', t: 'Slabší rány a menší nosnost.', m: { melee: -25, kg: -8, dodge: -5 }, lek: ['dlaha', 'lekarnicka'] },
  nachlaz: {
    cs: 'Nachlazení',
    ic: 'cold',
    t: 'Kašel je slyšet. Pomůže čaj a teplo.',
    m: { quiet: -15, hit: -4 },
    lek: ['prasky', 'med', 'caj', 'cesnek']
  },
  otrava: { cs: 'Otrava', ic: 'otrava', t: 'Ubývá zdraví, třesou se ruce.', hp: -5, m: { hit: -8, melee: -8 }, lek: ['uhlicko', 'lekarnicka'] },
  ozar: { cs: 'Nemoc z ozáření', ic: 'rad', t: 'Jód a odpočinek, nic jiného.', m: { hp: -20, ap: -1 }, lek: ['jod'] },
  nakaza: { cs: 'Nákaza', ic: 'nemoc', t: 'Přenese se na partu. Penicilin.', hp: -3, m: { hp: -12, kg: -4 }, lek: ['penicilin'] },
  opily: { cs: 'V náladě', ic: 'opily', t: 'Silnější rány, horší muška, veselá řeč.', dob: 1, m: { melee: 12, hit: -12, talk: 8, heat: 5 } },
  kocovina: { cs: 'Kocovina', ic: 'omracen', t: 'Pomalejší ve všem. Okurky pomůžou.', m: { ap: -1, talk: -6 }, lek: ['okurky'] },
  abstak: { cs: 'Chybí cigarety', ic: 'cig', t: 'Třesou se ti ruce.', m: { hit: -8, talk: -8, lock: -10 }, lek: ['cigarety'] },
  zvyk: { cs: 'Tělo si zvyklo', ic: 'leky', t: 'Chce to další dávku. Vydrž dva dny.', m: { hit: -8, talk: -8, hp: -8 } },
  svedomi: { cs: 'Špatné svědomí', ic: 'heart2', t: 'Pomoz někomu, přejde to dřív.', m: { talk: -12, xp: -10 } },
  tma: { cs: 'Strach ze tmy', ic: 'dark', t: 'Rozsviť si.', m: { hit: -10, dodge: -6 } },
  doma: { cs: 'Vyspalý doma', ic: 'home', t: 'Čím útulnější byt, tím víc to pomáhá.', dob: 1, m: { hp: 3, hit: 1, talk: 1 } },
  vyspany: { cs: 'Odpočinuto', ic: 'sleep', t: 'Hlava funguje, ruce taky.', dob: 1, m: { xp: 10, hit: 3 } },
  maso: { cs: 'Maso v břiše', ic: 'syty', t: 'Silnější rány.', dob: 1, m: { melee: 12 } },
  koren: { cs: 'Kořenová zelenina', ic: 'syty', t: 'Hřeje zevnitř.', dob: 1, m: { heat: 5 } },
  zrno: { cs: 'Chleba a kaše', ic: 'syty', t: 'Víc zdraví.', dob: 1, m: { hp: 14 } },
  koreni: { cs: 'Ostré jídlo', ic: 'syty', t: 'Rychlejší nohy i ruce.', dob: 1, m: { dodge: 7, hit: 3 } },
  ryba: { cs: 'Rybí jídlo', ic: 'syty', t: 'Hlava se líp učí.', dob: 1, m: { xp: 12 } },
  sladke: { cs: 'Něco sladkého', ic: 'syty', t: 'Lepší oko i nálada.', dob: 1, m: { crit: 5, talk: 5 } },
  plamen: { cs: 'Svíčka hoří', ic: 'svicka', t: 'Strach ze tmy nepřijde, dokud nedohoří.', dob: 1 },
  zahrati: { cs: 'Zahřátí', ic: 'cup', t: 'Mráz tolik nebolí.', dob: 1, m: { heat: 7 } },
  borsc: { cs: 'Boršč', ic: 'pot', t: 'Akce navíc až do zítřka.', dob: 1, m: { ap: 1 } },
  bystry: { cs: 'Bystrá hlava', ic: 'brain', t: 'Vidíš víc.', dob: 1, m: { light: 3, crit: 3 } },
  kino: { cs: 'Po filmu', ic: 'eye', t: 'Na chvíli bylo všechno jako dřív.', dob: 1, m: { talk: 8, xp: 6 } },
  hudba: { cs: 'Písnička v hlavě', ic: 'music', t: 'Lidem se s tebou líp mluví.', dob: 1, m: { talk: 8 } },
  hostina: { cs: 'Po hostině', ic: 'syty', t: 'Všem je na chvíli dobře.', dob: 1, m: { talk: 6, xp: 8, hp: 8 } },
  odvaha: { cs: 'Odvaha', ic: 'heart', t: 'Teď tě nic nezastaví.', dob: 1, m: { crit: 6, melee: 6, gun: 6 } },
  improvizace: { cs: 'Pancíř z ničeho', ic: 'shield', t: 'Ochrana do konce boje.', dob: 1, boj: 1, m: { arm: 8 } },
  cisty: { cs: 'Umyto', ic: 'water', t: 'Lidé si k tobě stoupnou blíž.', dob: 1, m: { talk: 6, trade: 1 } },
  maska: { cs: 'Cizí průkaz', ic: 'badge', t: 'Berou tě za jednoho z nich.', dob: 1 },
  stopa: { cs: 'Někdo tě sleduje', ic: 'spy', t: 'Čekej návštěvu.' }
};
