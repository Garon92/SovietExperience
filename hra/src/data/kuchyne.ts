// Hrnec: tři suroviny, jeden výsledek. Znak = konkrétní věc, bez něj druh; * je cokoliv k snědku, nebo nic.
import { ITEMS, Druh } from './items';
export interface Jidlo {
  id: string;
  cs: string;
  z: string[];
  /** účinky a jak dlouho drží (minuty) */ e: [string, number][];
  food: number;
  water?: number;
  warm?: number;
  hp?: number;
  /** co přejde */ lek?: string;
}
const J = (id: string, cs: string, z: string, e: string, food: number, o: Partial<Jidlo> = {}): Jidlo => ({
  id,
  cs,
  z: z.split(' '),
  e: e
    .split(' ')
    .filter(Boolean)
    .map(x => [x.split(':')[0], +x.split(':')[1]] as [string, number]),
  food,
  ...o
});
/** Pořadí je důležité: přesnější recept vyhrává. */
export const JIDLA: Jidlo[] = [
  J('sekyrka', 'Kaše ze sekery', '=sekera zrno tuk/koreni', 'zrno:1440 hostina:720', 40),
  J('carske', 'Carské bliny', '=mouka =kaviar *', 'hostina:1200 sladke:900', 34),
  J('chlebkaviar', 'Chleba s kaviárem', '=chleb/suchary =kaviar *', 'hostina:900', 22),
  J('borsc', 'Boršč', '=repa =maso/tusonka =brambory/cibule/cesnek', 'borsc:900 koren:720', 30, { warm: 20 }),
  J('subou', 'Sleď pod kožichem', '=sproty/ryba =repa =brambory', 'ryba:1080 hostina:360', 24),
  J('olivier', 'Salát Olivier', '=tusonka/maso =brambory =okurky', 'hostina:900', 26),
  J('ucha', 'Ucha', 'ryba =brambory koreni', 'ryba:960 koren:480', 22, { warm: 18 }),
  J('harco', 'Charčo', '=ryze =maso =cesnek', 'koreni:1200 maso:600', 26, { warm: 22 }),
  J('plov', 'Plov', '=ryze maso koreni', 'maso:960 koreni:600', 34),
  J('besbarmak', 'Bešbarmak', '=maso =mouka =kumys', 'maso:1080 hostina:480', 32),
  J('cachochbili', 'Čachochbili', 'maso =vino koreni', 'maso:900 hostina:480', 24, { warm: 14 }),
  J('pelmene', 'Pelmeně', '=mouka maso koreni', 'maso:1080 zrno:480', 32),
  J('lagman', 'Lagman', '=mouka maso koren', 'maso:720 koren:720', 32, { warm: 18 }),
  J('namornicke', 'Těstoviny po námořnicku', '=mouka =tusonka *', 'zrno:720 maso:480', 30),
  J('rassolnik', 'Rassolnik', '=okurky zrno maso', 'koren:900 zrno:480', 24, { warm: 16, lek: 'kocovina' }),
  J('soljanka', 'Soljanka', '=okurky maso koreni', 'maso:720 koreni:720', 22, { warm: 18, lek: 'kocovina' }),
  J('sci', 'Ščí', 'maso koren koreni', 'koren:960 maso:480', 24, { warm: 20 }),
  J('saslik', 'Šašlik', '=maso =maso koreni', 'maso:1440', 28),
  J('stroganina', 'Stroganina', 'ryba ryba =sul', 'ryba:1440', 16),
  J('rybaryze', 'Ryba s rýží', '=ryze ryba *', 'ryba:900 zrno:480', 24),
  J('kulebjaka', 'Rybí koláč', '=mouka ryba *', 'ryba:720 zrno:720', 28),
  J('vareniky', 'Vareniky', '=mouka =brambory koreni', 'zrno:960 koreni:360', 28),
  J('draniky', 'Draniky', '=mouka =brambory tuk', 'zrno:840 koren:480', 30),
  J('pirohy', 'Pirohy s houbami', '=mouka =houby *', 'zrno:900 koreni:480', 26),
  J('bliny', 'Bliny', '=mouka sladke *', 'sladke:960 zrno:360', 24),
  J('vojenska', 'Vojenská kaše', '=pohanka =tusonka *', 'zrno:960 maso:480', 30),
  J('kasespek', 'Kaše na špeku', '=pohanka =salo *', 'zrno:1080', 26),
  J('kutja', 'Kuťja', '=obili/pohanka/ryze =med *', 'zrno:840 sladke:720', 22),
  J('spekove', 'Brambory na špeku', '=brambory =salo *', 'koren:720 zrno:360', 30),
  J('chlebspek', 'Chleba se špekem', '=chleb/suchary =salo =cesnek/cibule/sul', 'odvaha:420 zrno:420', 26),
  J('houbovka', 'Houbovka', '=houby koren *', 'koren:1080', 18, { warm: 18 }),
  J('cesnecka', 'Česnečka', '=cesnek koren/zrno *', 'koren:600 koreni:480', 16, { warm: 24, lek: 'nachlaz' }),
  J('cibulacka', 'Cibulačka', '=cibule zrno *', 'koren:600 zrno:360', 18, { warm: 18 }),
  J('okroska', 'Okroška', '=okurky koren =kumys/voda', 'koreni:900', 14, { water: 40 }),
  J('svarak', 'Svařák', '=vino sladke *', 'zahrati:960 opily:120', 4, { warm: 40, lek: 'nachlaz' }),
  J('kapitan', 'Čaj po kapitánsku', '=caj =vodka *', 'zahrati:840 odvaha:240 opily:60', 2, { warm: 38 }),
  J('sbiten', 'Sbiteň', '=med koreni *', 'zahrati:1200', 8, { warm: 36, water: 18, lek: 'nachlaz' }),
  J('medovina', 'Medovina', '=med alkohol *', 'hostina:600 opily:240', 6, { warm: 20 }),
  J('kakao', 'Kakao', '=cokolada =sguscenka/cukr *', 'sladke:1200 zahrati:480', 14, { warm: 24, water: 14 }),
  J('nocnikava', 'Káva na noc', '=kava sladke *', 'bystry:1080 sladke:300', 6, { water: 14 }),
  J('kvas', 'Kvas', '=chleb/suchary =cukr *', 'koreni:480', 8, { water: 46 }),
  J('kisel', 'Kisel', '=kompot sladke *', 'sladke:840', 14, { water: 24 }),
  J('turja', 'Ťurja', '=chleb/suchary =voda koreni', 'zrno:300', 14, { water: 24 }),
  J('sladkakase', 'Sladká kaše', 'zrno sladke *', 'zrno:600 sladke:480', 18),
  // co zbude, podle toho, čeho je nejvíc
  J('z_maso', 'Guláš', 'maso * *', 'maso:480', 18, { warm: 12 }),
  J('z_ryba', 'Rybí polévka', 'ryba * *', 'ryba:480', 14, { warm: 12 }),
  J('z_zrno', 'Kaše', 'zrno * *', 'zrno:480', 14),
  J('z_koren', 'Polévka', 'koren * *', 'koren:480', 12, { warm: 14 }),
  J('z_sladke', 'Sladkost', 'sladke * *', 'sladke:420', 8),
  J('z_tuk', 'Smaženice', 'tuk * *', 'zrno:300', 14),
  J('z_koreni', 'Vývar', 'koreni * *', 'koreni:360', 4, { warm: 18, water: 14 }),
  J('z_alkohol', 'Hřejivý nápoj', 'alkohol * *', 'zahrati:360 opily:120', 2, { warm: 24 })
];
export const JD: Record<string, Jidlo> = Object.fromEntries(JIDLA.map(j => [j.id, j]));
/** Čím se jídlo pozná na první pohled, když recept chce jen druh. */
const ZASTUPCE: Record<string, string> = {
  maso: 'maso',
  ryba: 'ryba',
  zrno: 'pohanka',
  koren: 'brambory',
  koreni: 'cibule',
  sladke: 'med',
  tuk: 'salo',
  alkohol: 'vodka'
};
/** Hlavní surovina jídla. Mouka, chleba a voda jsou jen základ, pozná se podle toho druhého. */
export const hlavniSur = (id: string): string | null => {
  const L = (JD[id]?.z || []).filter(t => t !== '*').map(t => (t[0] === '=' ? t.slice(1).split('/')[0] : ZASTUPCE[t.split('/')[0]]));
  return L.find(i => !['mouka', 'chleb', 'voda'].includes(i)) || L[0] || null;
};
/** Do hrnce patří všechno s druhem, voda a jedna sekera. */
export const doHrnce = (i: string) => !!ITEMS[i]?.druh || i === 'voda' || i === 'sekera';
/** Hodí se tahle surovina na tohle místo receptu? */
export const sedi = (t: string, i?: string): boolean =>
  t === '*'
    ? !i || (i !== 'sekera' && doHrnce(i))
    : !!i && (t[0] === '=' ? t.slice(1).split('/').includes(i) : t.split('/').includes(ITEMS[i]?.druh || ''));
const PERM = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0]
];
/** Co se k sobě nehodí. */
const FUJ: [Druh, Druh][] = [
  ['ryba', 'sladke'],
  ['maso', 'sladke'],
  ['ryba', 'alkohol'],
  ['tuk', 'sladke']
];
/** Druhy, které k jídlu podle receptu patří. */
const druhyJidla = new Map<string, Set<string>>();
/** Snese to jídlo ještě tohle navrch? Ryba patří jen do rybího, sladké jen do sladkého a maso do sladkého ne. */
function snese(j: Jidlo, i: string): boolean {
  let D = druhyJidla.get(j.id);
  if (!D) {
    D = new Set(
      j.z.flatMap(t =>
        t === '*'
          ? []
          : t[0] === '='
            ? t
                .slice(1)
                .split('/')
                .map(x => ITEMS[x]?.druh || '')
            : t.split('/')
      )
    );
    druhyJidla.set(j.id, D);
  }
  const d = ITEMS[i]?.druh || '';
  if (['ryba', 'sladke', 'alkohol'].includes(d) && !D.has(d)) return false;
  return !(D.has('sladke') && ['maso', 'ryba', 'tuk'].includes(d));
}
export const BRECKA: Jidlo = { id: 'brecka', cs: 'Břečka', z: [], e: [], food: 6 };
export const receptZ = (id = ''): Jidlo => JD[id] || (id === 'brecka' ? BRECKA : JD.z_koren);
export function coZToho(L: string[]): Jidlo | null {
  const X = L.filter(Boolean);
  // sekera se nerozvaří, dvě by vařily z ničeho
  if (X.length < 2 || X.filter(i => i === 'sekera').length > 1) return null;
  for (const j of JIDLA) {
    if (j.id.startsWith('z_')) break;
    if (PERM.some(p => j.z.every((t, k) => sedi(t, X[p[k]]) && (t !== '*' || !X[p[k]] || snese(j, X[p[k]]))))) return j;
  }
  if (X.includes('sekera')) return BRECKA;
  const D = X.map(i => ITEMS[i].druh).filter(Boolean) as Druh[];
  if (!D.length || FUJ.some(([a, b]) => D.includes(a) && D.includes(b))) return BRECKA;
  const P: Record<string, number> = {},
    V: Druh[] = ['maso', 'ryba', 'koren', 'zrno', 'tuk', 'sladke', 'alkohol', 'koreni'];
  for (const d of D) P[d] = (P[d] || 0) + 1;
  const n = V.filter(d => P[d]).sort((a, b) => P[b] - P[a])[0];
  return JD['z_' + n];
}
export const DRUHY: Record<Druh, [string, string]> = {
  maso: ['maso', 'meat'],
  ryba: ['ryba', 'ryby'],
  zrno: ['zrno', 'klas'],
  koren: ['kořen', 'plant'],
  koreni: ['koření', 'list'],
  sladke: ['sladké', 'heart'],
  tuk: ['tuk', 'pot'],
  alkohol: ['alkohol', 'vodka']
};
