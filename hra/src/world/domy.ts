// Rejstřík budov druhé generace: jak se jmenují, jak jsou velké a jaká mají patra. Půdorysy jsou písmenkové mapy jako v plan.ts,
// navíc smí mít každé patro vlastní a budova může pokračovat pod zem (patra −1, −2…).
import { hash, rng, Rng } from '../core/rng';
import { mirror, RT, SPECIAL, Tpl } from './plan';
import { patraBytu } from './byty';
import type { BK, Bld } from './panelak';
import { patraVeze, VEZ_D, VEZ_L, VEZ_P } from './moskva-vez';
import { pudorysVlaku, VAG_D, vlakTed } from '../data/vagony';
import { sklepni, sklepVchodu, verejna } from './pudorysy2';
const rep = (r: [string, number][]) => r.flatMap(([s, n]) => Array(n).fill(s) as string[]);
/** r = [řádek, kolikrát], map = písmeno → místnost, doors = dvojice s dveřmi ('X!' = vchod), volne = dvojice bez zdi. */
const T = (r: [string, number][], map: Record<string, RT>, doors: string, volne = ''): Tpl => ({
  rows: rep(r),
  map: { '0': 'schody', X: 'skala', ...map },
  doors: doors.split(' ').filter(Boolean),
  volne: volne.split(' ').filter(Boolean)
});
// ——— venkov ———
const CHALUPA: Tpl[] = [
  T(
    [
      ['KKKKKBBBB', 4],
      ['HHHLLLLLL', 4]
    ],
    { K: 'kuchyn_pec', B: 'loznice', H: 'sin', L: 'svetnice' },
    'HK HL LB H!'
  ),
  T(
    [
      ['BBBBKKKKK', 4],
      ['LLLLLLHHH', 4]
    ],
    { K: 'kuchyn_pec', B: 'loznice', H: 'sin', L: 'svetnice' },
    'HK HL LB H!'
  ),
  T(
    [
      ['CCCKKKKKK', 3],
      ['CCCKKKKKK', 1],
      ['HHHKKKKKK', 1],
      ['HHHLLLLLL', 3]
    ],
    { C: 'komora', K: 'kuchyn_pec', H: 'sin', L: 'svetnice' },
    'HC HK KL H!'
  )
];
/** Chalupa se sklepem: schody dolů jsou v síni. */
const CHALUPA_S: Tpl[] = [
  T(
    [
      ['000KKKKKKBB', 4],
      ['HHHKKKKKKBB', 0],
      ['HHHLLLLLLBB', 4]
    ],
    { K: 'kuchyn_pec', B: 'komora', H: 'sin', L: 'svetnice' },
    'H0 HL LK LB H!'
  )
];
const JURTA = T([['JJJJJJ', 6]], { J: 'jurta' }, 'J!');
// ——— veřejné budovy ———
const NEM0 = T(
  [
    ['AAAAAABBBBBBCCCCC0000DDDDEEE', 5],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['WWWWWWWWWRRRRRRRROOOOOOTTTTT', 5]
  ],
  { A: 'ordinace', B: 'rentgen', C: 'lekarna', D: 'sklad', E: 'umyvarna', H: 'chodba', W: 'cekarna', R: 'recepce', O: 'ordinace', T: 'satna' },
  'HA HB HC H0 HD HE HW HR HO HT R!'
);
const NEM1 = T(
  [
    ['AAAAABBBBBCCCCC0000DDDDDEEEE', 5],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['FFFFFFFGGGGGGGSSSSSSIIIIIIII', 5]
  ],
  { A: 'luzka', B: 'luzka', C: 'luzka', D: 'luzka', E: 'umyvarna', H: 'chodba', F: 'luzka', G: 'luzka', S: 'ordinace', I: 'operace' },
  'HA HB HC H0 HD HE HF HG HS HI'
);
const NEM_P = T(
  [
    ['AAAAAAAAAA0000BBBBBBBB', 4],
    ['HHHHHHHHHHHHHHHHHHHHHH', 2],
    ['CCCCCCCCDDDDDDDDDDDDDD', 4]
  ],
  { A: 'marnice', B: 'kotle', C: 'sklad', D: 'sklep', H: 'chodba_b' },
  'H0 HA HB HC HD'
);
const URAD0 = T(
  [
    ['AAAAAA0000KKKKKKKKTTTTTT', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['PPPPPPPPPPPPPPPPOOOOOOOO', 6]
  ],
  { A: 'archiv', K: 'kancelar', T: 'umyvarna', H: 'chodba', P: 'prepazky', O: 'kancelar' },
  'HA H0 HK HT HO P!',
  'HP'
);
const URAD1 = T(
  [
    ['AAAAAA0000BBBBBBBCCCCCCC', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['DDDDDDDEEEEEEEEEEFFFFFFF', 6]
  ],
  { A: 'kancelar', B: 'kancelar', C: 'archiv', D: 'kancelar', E: 'zasedacka', F: 'kancelar', H: 'chodba' },
  'HA H0 HB HC HD HE HF'
);
const URAD2 = T(
  [
    ['AAAAAA0000BBBBBBBBBBBBBB', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['EEEEEEEEERRRRRRRRRRRRRRR', 6]
  ],
  { A: 'archiv', B: 'velin', E: 'cekarna', R: 'reditel', H: 'chodba' },
  'HA H0 HB HE ER'
);
const HOTEL0 = T(
  [
    ['KKKKKKK0000SSSSSBBBBBBBBBB', 5],
    ['JJJJJJJJFFFFFFFFFFCCCCCCCC', 7]
  ],
  { K: 'kuchyn', S: 'sklad', B: 'herna', J: 'jidelna', F: 'recepce', C: 'bar' },
  'JK FJ F0 FS FB CB FC F!'
);
const HOTEL1 = T(
  [
    ['AAAABBBB0000CCCCDDDDEEEEEE', 5],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['GGGGGIIIIIJJJJJKKKKKLLLLLL', 5]
  ],
  {
    A: 'hpokoj',
    B: 'hpokoj',
    C: 'hpokoj',
    D: 'hpokoj',
    E: 'umyvarna',
    G: 'hpokoj',
    I: 'hpokoj',
    J: 'hpokoj',
    K: 'hpokoj',
    L: 'hpokoj',
    H: 'chodba_h'
  },
  'HA HB H0 HC HD HE HG HI HJ HK HL'
);
const LAZNE0 = T(
  [
    ['BBBBBBBBBBB0000VVVVVVVVVVV', 6],
    ['BBBBBBBBBBBRRRRVVVVVVVVVVV', 1],
    ['SSSSSSSRRRRRRRRRRROOOOOOOO', 5]
  ],
  { B: 'bazen', V: 'lazen', S: 'satna', R: 'recepce', O: 'ordinace' },
  'RB R0 RV RS RO SB R!'
);
const KULT0 = T(
  [
    ['SSSSSSSSSSSSSSSSSSKKKKKKKK', 4],
    ['SSSSSSSSSSSSSSSSSS0000KKKK', 4],
    ['OOOOOFFFFFFFFFFFFFFFFCCCCC', 6]
  ],
  { S: 'sal', K: 'knihovna', O: 'kancelar', F: 'foyer', C: 'satna' },
  'FS F0 FO FC CK F!'
);
const KULT1 = T(
  [
    ['PPPPPPHHHHHHHHHHHHKKKKKKKK', 4],
    ['PPPPPPHHHHHHHHHHHH0000KKKK', 4],
    ['BBBBBBBBBBBAAAAAAAAAAMMMMM', 6]
  ],
  { P: 'promitac', H: 'chodba', K: 'knihovna', B: 'hudebna', A: 'trida', M: 'kancelar' },
  'HP H0 HK HB HA AM'
);
const TOV0 = T(
  [
    ['HHHHHHHHHHHHHHHHHHHHHHHH0000SSSSSS', 5],
    ['HHHHHHHHHHHHHHHHHHHHHHHHSSSSSSSSSS', 4],
    ['TTTTTTHHHHHHHHHHHHHHHHHHRRRRRRRRRR', 5]
  ],
  { H: 'hala', S: 'sklad', T: 'satna_p', R: 'rozvodna' },
  'HS HT HR H0 H!'
);
const TOV1 = T(
  [
    ['PPPPPPPPPPPPPPPPPPPPPPPP0000KKKKKK', 5],
    ['PPPPPPPPPPPPPPPPPPPPPPPPKKKKKKKKKK', 4],
    ['MMMMMMMMMMPPPPPPPPPPPPPPDDDDDDDDDD', 5]
  ],
  { P: 'hala_pec', K: 'kancelar', M: 'velin', D: 'dilna' },
  'PM P0 PK PD'
);
const SKLAD0 = T(
  [
    ['SSSSSSSSSSSSSSSSSSKKKKKK', 5],
    ['SSSSSSSSSSSSSSSSSSCCCCCC', 7]
  ],
  { S: 'sklad_v', K: 'kancelar', C: 'sklad' },
  'SK SC S!'
);
const STODOLA0 = T(
  [
    ['SSSSSSSSSSSSSSSSCCCC', 5],
    ['SSSSSSSSSSSSSSSSDDDD', 6]
  ],
  { S: 'stodola', C: 'komora', D: 'dilna' },
  'SC SD S!'
);
const HANGAR0 = T(
  [
    ['SSSSSSSSSSSSSSSSKKKKKK', 6],
    ['SSSSSSSSSSSSSSSSDDDDDD', 8]
  ],
  { S: 'hangar', K: 'velin', D: 'dilna' },
  'SK SD S!'
);
const NADR0 = T(
  [
    ['UUUUUU0000KKKKKKRRRRRRRRRR', 4],
    ['HHHHHHHHHHHHHHHHRRRRRRRRRR', 7]
  ],
  { U: 'uschovna', K: 'pokladna', R: 'jidelna', H: 'cekarna_n' },
  'HU H0 HK HR H!'
);
const NADR1 = T(
  [
    ['AAAAAA0000BBBBBBCCCCCCCCCC', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['VVVVVVVVVVDDDDDDDDEEEEEEEE', 5]
  ],
  { A: 'kancelar', B: 'archiv', C: 'noclehy', H: 'chodba', V: 'velin', D: 'hpokoj', E: 'kancelar' },
  'HA H0 HB HC HV HD HE'
);
const KAS0 = T(
  [
    ['ZZZZZZ0000JJJJJJJJJJJJKKKKKK', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['VVVVVVVGGGGGGSSSSSSSTTTTTTTT', 5]
  ],
  { Z: 'zbrojnice', J: 'jidelna_v', K: 'kuchyn_v', H: 'chodba', V: 'velitel', G: 'straznice', S: 'satna_p', T: 'umyvarna' },
  'HZ H0 HJ JK HV HG HS HT G!'
);
const KAS1 = T(
  [
    ['AAAAAAAA0000BBBBBBBBBBTTTTTT', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['CCCCCCCCCDDDDDDDDDDEEEEEEEEE', 5]
  ],
  { A: 'noclehy', B: 'noclehy', T: 'umyvarna', H: 'chodba', C: 'noclehy', D: 'noclehy', E: 'trida' },
  'HA H0 HB HT HC HD HE'
);
const KOSTEL0 = T(
  [
    ['SSSOOOOOOKKK', 4],
    ['LLLLLLLLLLLL', 10],
    ['VVVVVVVVVVVV', 3]
  ],
  { S: 'sakristie', O: 'oltar', K: 'schody', L: 'chram', V: 'sin' },
  'LS LO LK LV V!'
);
const KRYPTA = T(
  [
    ['0000HHHHHHHHAAAAA', 4],
    ['BBBBHHHHHHHHAAAAA', 1],
    ['BBBBHHHHHHHHCCCCC', 4]
  ],
  { H: 'krypta', A: 'krypta', B: 'archiv', C: 'poklad' },
  'H0 HA HB HC'
);
const MEDR0 = T(
  [
    ['AAAABBBBMMMMMMCCCCDDDD', 4],
    ['NNNNNNNNNNNNNNNNNNNNNN', 6],
    ['KKKKKKKNNNNNNNNEEEEEEE', 4]
  ],
  { A: 'cela_m', B: 'cela_m', M: 'mihrab', C: 'cela_m', D: 'cela_m', N: 'nadvori', K: 'knihovna', E: 'cajovna' },
  'NA NB NC ND NK NE N!',
  'NM'
);
const METRO0 = T(
  [
    ['0000000000', 4],
    ['VVVVVVVVVV', 4]
  ],
  { V: 'vestibul' },
  'V!',
  'V0'
);
const METRO1 = T(
  [
    ['AAAAAAXXX0000XXXBBBBBBBB', 4],
    ['AAAAAAHHHHHHHHHHBBBBBBBB', 2],
    ['HHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['CCCCCCCCCDDDDDDDEEEEEEEE', 5]
  ],
  { A: 'trh_metro', B: 'noclehy_m', H: 'prestup', C: 'noclehy_m', D: 'velin', E: 'sklad' },
  'H0 HA HB HC HD HE'
);
const METRO2 = T(
  [
    ['ttttttttttttttttttttttttttttttttttttt', 3],
    ['0000NNNNNNNNNNNNNNNNNNNNNNNNNNNNNDDDD', 4],
    ['XXXXNNNNNNNNNNNNNNNNNNNNNNNNNNNNNDDDD', 2],
    ['ooooooooooooooooooooooooooooooooooooo', 3]
  ],
  { t: 'tunel', N: 'nastupiste', o: 'tunel', D: 'velitel' },
  'N0 ND',
  'Nt No'
);
const BUNK0 = T(
  [
    ['SSS0000G', 4],
    ['GGGGGGGG', 3]
  ],
  { S: 'sklad', G: 'straznice' },
  'GS G0 G!'
);
const BUNK1 = T(
  [
    ['AAAAAAAA0000JJJJJJJJKKKKKK', 5],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['BBBBBBBBUUUUUUSSSSSSSOOOOO', 5]
  ],
  { A: 'noclehy', J: 'jidelna_v', K: 'kuchyn_v', H: 'chodba_b', B: 'noclehy', U: 'umyvarna', S: 'sklad_v', O: 'ordinace' },
  'HA H0 HJ JK HB HU HS HO'
);
const BUNK2 = T(
  [
    ['PPPPPPPPPP0000LLLLLLLLLLLL', 6],
    ['PPPPPPPPPPHHHHLLLLLLLLLLLL', 1],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['VVVVVVVZZZZZZZDDDDDDDDDDDD', 5]
  ],
  { P: 'velin_b', L: 'laborator', H: 'chodba_b', V: 'velitel', Z: 'zbrojnice', D: 'pocitace' },
  'HP H0 HL HV HZ HD'
);
const BUNK3 = T(
  [
    ['RRRRRRRRRR0000GGGGGGGGGG', 6],
    ['RRRRRRRRRRHHHHGGGGGGGGGG', 2],
    ['RRRRRRRRRRHHHHTTTTTTTTTT', 5]
  ],
  { R: 'silo', H: 'chodba_b', G: 'strojovna', T: 'trezorova' },
  'HR H0 HG HT'
);
const LOD0 = T(
  [
    ['AAAABBBB0000JJJJJJCCCCNNNN', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['DDDDDDEEEEHHHHHFFFFFGGGGGG', 3]
  ],
  { A: 'kajuta', B: 'kajuta', J: 'jidelna', C: 'kajuta', N: 'sklad', H: 'chodba_l', D: 'kajuta', E: 'umyvarna', F: 'kajuta', G: 'sklad_l' },
  'HA HB H0 HJ HC HN HD HE HF HG H!'
);
const LOD1 = T(
  [
    ['MMMMMMMM0000KKKKKKKPPPPPPP', 4],
    ['MMMMMMMMHHHHHHHHHHHPPPPPPP', 2],
    ['MMMMMMMMRRRRRRRRRRRPPPPPPP', 3]
  ],
  { M: 'mustek', K: 'kapitan', H: 'chodba_l', R: 'radio', P: 'paluba' },
  'HM H0 HK HR HP'
);
const LOD_P = T(
  [
    ['SSSSSSSSSS0000NNNNNNNNNNNN', 4],
    ['SSSSSSSSSSHHHHNNNNNNNNNNNN', 5]
  ],
  { S: 'strojovna_l', H: 'chodba_l', N: 'podpalubi' },
  'HS H0 HN'
);
const ELE0 = T(
  [
    ['TTTTTTTTTTTTTTTTTTRR0000RRRR', 5],
    ['TTTTTTTTTTTTTTTTTTRRRRRRRRRR', 4],
    ['SSSSSSTTTTTTTTTTTTRRRRRRRRRR', 5]
  ],
  { T: 'turbiny', R: 'rozvodna', S: 'satna_p' },
  'TR R0 TS T!'
);
const ELE1 = T(
  [
    ['KKKKKKKKKKAAAAAAAAHH0000MMMM', 5],
    ['HHHHHHHHHHHHHHHHHHHHHHHHMMMM', 2],
    ['VVVVVVVVVVVVVVVVDDDDDDDDDDDD', 7]
  ],
  { K: 'kancelar', A: 'archiv', H: 'chodba', M: 'sklad', V: 'velin', D: 'dilna' },
  'HK HA H0 HM HV HD'
);
const LAB0 = T(
  [
    ['AAAAAAAA0000BBBBBBBBTTTTTT', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['PPPPPPPPPPVVVVVVVSSSSSSSSS', 5]
  ],
  { A: 'trida', B: 'knihovna', T: 'umyvarna', H: 'chodba', P: 'sal', V: 'straznice', S: 'satna' },
  'HA H0 HB HT HP HV HS V!'
);
const LAB1 = T(
  [
    ['AAAAAAAA0000BBBBBBBCCCCCCC', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHH', 2],
    ['DDDDDDDDDEEEEEEEEEFFFFFFFF', 5]
  ],
  { A: 'laborator', B: 'laborator', C: 'pocitace', D: 'laborator', E: 'kancelar', F: 'mraznice', H: 'chodba' },
  'HA H0 HB HC HD HE HF'
);
const LAB_P = T(
  [
    ['LLLLLLLLLL0000CCCCCCCC', 5],
    ['HHHHHHHHHHHHHHHHHHHHHH', 2],
    ['MMMMMMMMZZZZZZZZZZZZZZ', 5]
  ],
  { L: 'laborator', C: 'cela', H: 'chodba_b', M: 'mraznice', Z: 'pokus' },
  'HL H0 HC HM HZ'
);
const VEZ0 = T(
  [
    ['AAAAAAAA0000JJJJJJJJJJKKKKKK', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHHHH', 3],
    ['VVVVVVVGGGGGGGSSSSSSSTTTTTTT', 5]
  ],
  { A: 'archiv', J: 'jidelna_v', K: 'kuchyn_v', H: 'chodba_b', V: 'velitel', G: 'straznice', S: 'skladiste_v', T: 'umyvarna' },
  'HA H0 HJ JK HV HG HS HT G!'
);
const VEZ1 = T(
  [
    ['AAAABBBBCCCC0000DDDDEEEEFFFF', 4],
    ['HHHHHHHHHHHHHHHHHHHHHHHHHHHH', 3],
    ['IIIIJJJJKKKKLLLLMMMMNNNNSSSS', 5]
  ],
  {
    A: 'cela',
    B: 'cela',
    C: 'cela',
    D: 'cela',
    E: 'cela',
    F: 'cela',
    H: 'chodba_b',
    I: 'cela',
    J: 'cela',
    K: 'cela',
    L: 'cela',
    M: 'cela',
    N: 'cela',
    S: 'straznice'
  },
  'HA HB HC H0 HD HE HF HI HJ HK HL HM HN HS'
);
const BENZ0 = T(
  [
    ['SSSSSSKKKK', 3],
    ['PPPPPPPPPP', 4]
  ],
  { S: 'sklad', K: 'kancelar', P: 'obchod' },
  'PS PK P!'
);
const TRZ0 = T(
  [
    ['SSSSSSSSKKKKKKKCCCCCCCCC', 4],
    ['PPPPPPPPPPPPPPPPPPPPPPPP', 8]
  ],
  { S: 'sklad', K: 'kancelar', C: 'cajovna', P: 'trznice' },
  'PS PK PC P!'
);
const DUL0 = T(
  [
    ['LLLLL0000CCCCC', 4],
    ['SSSSSSSSSSSSSS', 5]
  ],
  { L: 'lampovna', C: 'kancelar', S: 'satna_p' },
  'SL S0 SC S!'
);
const SKL_P = T(
  [
    ['AAAABBBB0000CCCCDDDD', 4],
    ['HHHHHHHHHHHHHHHHHHHH', 2],
    ['EEEEEFFFFFGGGGGIIIII', 4]
  ],
  { A: 'sklep', B: 'sklep', C: 'sklep', D: 'kotle', H: 'chodba_b', E: 'sklep', F: 'sklep', G: 'sklep', I: 'sklep' },
  'HA HB H0 HC HD HE HF HG HI'
);
const SKL_CH = T(
  [
    ['000SSS', 4],
    ['HHHSSS', 3]
  ],
  { H: 'sklep', S: 'sklep' },
  'H0 HS'
);
/** Kamenný sklep pod dřevěným domem: brambory, soudky a schody do dvora. */
const SKL_D = T(
  [
    ['AAAAA0000BBBBB', 4],
    ['HHHHHHHHHHCCCC', 4]
  ],
  { A: 'sklep', B: 'sklep', C: 'sklep', H: 'chodba_b' },
  'HA H0 HB HC'
);
/** Sklep, který dostane dům bez sklepa, když pod ním má být vchod do podzemí města. */
export const sklepPod = (kind: BK) => (kind === 'drevak' ? SKL_D : SKL_P);
/** Každý vchod bytového domu má svůj sklep, a to přímo pod sebou. */
export function dejSklepy(b: Bld) {
  b.podV = undefined;
  if (!b.pod?.length || !obytny(b)) return;
  const L = b.tpl.map((t, i) => sklepVchodu(t, rng(hash([b.seed, b.id, i, 'sklep'].join('/')))));
  if (L.every(q => q)) b.podV = L as Tpl[];
}
/** Je patro pod zemí přímo pod svým vchodem? */
export const podVchodem = (b: Bld, f: number) => f === -1 && !!b.podV;
/** Štola: vylámané chodby ve skále, na koncích sloje. Pokaždé jiná. hl = hloubka od 1. */
export function stola(r: Rng, hl: number, dna: boolean): Tpl {
  const W = 34,
    H = 24,
    M: string[][] = Array.from({ length: H }, () => Array(W).fill('X')),
    put = (x0: number, z0: number, w: number, h: number, c: string, over = false) => {
      for (let z = Math.max(1, z0); z < Math.min(H - 1, z0 + h); z++)
        for (let x = Math.max(1, x0); x < Math.min(W - 1, x0 + w); x++) if (over || M[z][x] === 'X') M[z][x] = c;
    };
  // klec a hlavní chodba
  const sx = r.int(4, 24),
    sz = r.int(3, 6);
  put(sx, sz, 4, 4, '0', true);
  const hz = sz + 4;
  put(2, hz, W - 4, 3, 'H');
  const map: Record<string, RT> = { H: 'stola' },
    dv = ['H0'],
    vo: string[] = [],
    L = 'ABCDEFG',
    typy: RT[] = r.shuf(['sloj', 'sloj', 'ruda', 'sloj', hl > 1 ? 'zaval' : 'sloj', 'dilna_d', dna ? 'jeskyne' : 'sloj'] as RT[]);
  let n = 0;
  const kom = (x: number, z: number, w: number, h: number) => {
    if (n >= L.length) return;
    const c = L[n];
    // komora nesmí přepsat jinou komoru
    let volno = 0;
    for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) if (b > 0 && b < H - 1 && a > 0 && a < W - 1 && M[b][a] === 'X') volno++;
    if (volno < w * h * 0.7) return;
    put(x, z, w, h, c);
    // utržené rohy
    for (const [a, b] of [
      [x, z],
      [x + w - 1, z],
      [x, z + h - 1],
      [x + w - 1, z + h - 1]
    ])
      if (M[b]?.[a] === c && r.ch(0.7)) M[b][a] = 'X';
    map[c] = typy[n++];
    vo.push('H' + c);
  };
  const chci = r.int(3, 5);
  for (let q = 0; q < 26 && n < chci; q++) {
    const d = r.ch(0.4) ? -1 : 1,
      x = r.int(3, W - 9),
      l = d < 0 ? r.int(2, Math.max(2, hz - 5)) : r.int(3, 6),
      z = d < 0 ? hz - l : hz + 3;
    if (d < 0 && Math.abs(x - sx) < 7) continue;
    let ok = true;
    for (let i = 0; i < l; i++) if (M[z + i]?.[x] !== 'X' || M[z + i]?.[x + 1] !== 'X') ok = false;
    if (!ok) continue;
    const w = r.int(6, 10),
      h = d < 0 ? Math.min(6, Math.max(3, z - 1)) : r.int(5, 7),
      kx = Math.max(1, Math.min(W - 1 - w, x - r.int(1, w - 3))),
      kz = d < 0 ? Math.max(1, z - h) : z + l,
      kh = d < 0 ? Math.min(h, z - kz) : Math.min(h, H - 1 - kz);
    if (kh < 3) continue;
    // místo pro komoru i s okrajem skály musí být volné
    let vol = true;
    for (let b = kz - 1; b < kz + kh + 1; b++)
      for (let a = kx - 1; a < kx + w + 1; a++) if (M[b]?.[a] && M[b][a] !== 'X' && !(M[b][a] === 'H' && b >= hz && b < hz + 3)) vol = false;
    if (!vol) continue;
    put(x, z, 2, l, 'H');
    kom(kx, kz, w, kh);
  }
  if (n < 2) {
    put(16, hz + 3, 2, 4, 'H');
    kom(12, hz + 7, 10, Math.min(7, H - 9 - hz));
  }
  const t: Tpl = { rows: M.map(q => q.join('')), map: { '0': 'schody', X: 'skala', ...map }, doors: dv, volne: vo };
  return t;
}
/** Osazení: kdo v budově bývá. Váhy se násobí nebezpečím města. */
export interface DruhB {
  cs: string;
  ic: string;
  /** nápisy na střeše */ n?: string[];
  /** délka a hloubka jedné sekce, rozsah pater, kolik je jich pod zemí */ L: number;
  D: number;
  p: [number, number];
  pod?: [number, number];
  byty?: boolean;
  /** domov jedné rodiny */ dum?: boolean;
  /** patra: přízemí, běžné, poslední; podzemí shora dolů */ t?: Tpl[];
  tp?: Tpl[];
  /** řád budovy */ rad?: string[];
}
const D = (cs: string, ic: string, L: number, Dp: number, p: [number, number], o: Partial<DruhB> = {}): DruhB => ({ cs, ic, L, D: Dp, p, ...o });
/** Benzinka: jak daleko od dveří na obě strany stojí ostrůvky se stojany a v kolikáté řadě dlaždic před průčelím. */
export const STOJANY = { x: 3.15, rada: 1 };
export const DOMY: Record<BK, DruhB> = {
  p5: D('Pětipatrák', 'home', 16, 11, [4, 5], { byty: true, pod: [1, 1], tp: [SKL_P] }),
  p9: D('Panelák', 'home', 16, 11, [8, 9], { byty: true, pod: [1, 1], tp: [SKL_P] }),
  vez: D('Věžák', 'home', 16, 11, [10, 14], { byty: true, pod: [1, 1], tp: [SKL_P] }),
  stalinka: D('Starý činžák', 'home', 20, 12, [4, 5], { byty: true, pod: [1, 1], tp: [SKL_P] }),
  drevak: D('Dřevěný dům', 'home', 16, 9, [2, 2], { byty: true }),
  mestan: D('Městský dům', 'home', 9, 11, [2, 4], { byty: true, pod: [0, 1], tp: [SKL_CH] }),
  chalupa: D('Chalupa', 'home', 9, 8, [1, 1], { dum: true, t: CHALUPA }),
  jurta: D('Jurta', 'jurta', 6, 6, [1, 1], { dum: true, t: [JURTA] }),
  gastronom: D('Obchod', 'cart', 18, 11, [1, 1], { n: ['ГАСТРОНОМ', 'МОЛОКО', 'ХЛЕБ', 'ТОВАРЫ'], t: [SPECIAL.gastronom] }),
  trznice: D('Tržnice', 'trade', 24, 12, [1, 1], { n: ['РЫНОК', 'БАЗАР'], t: [TRZ0] }),
  skola: D('Škola', 'book', 30, 11, [2, 3], { n: ['ШКОЛА'], t: [SPECIAL.skola], rad: ['ticho'] }),
  poliklinika: D('Poliklinika', 'leky', 20, 11, [2, 4], { n: ['ПОЛИКЛИНИКА', 'АПТЕКА'], t: [SPECIAL.poliklinika] }),
  kotelna: D('Kotelna', 'fire', 14, 11, [1, 2], { t: [SPECIAL.kotelna] }),
  kino: D('Kino', 'tv', 18, 13, [1, 2], { n: ['КИНО МИР', 'РОДИНА', 'СПУТНИК'], t: [SPECIAL.kino] }),
  nemocnice: D('Nemocnice', 'leky', 28, 12, [3, 5], { n: ['БОЛЬНИЦА'], t: [NEM0, NEM1], tp: [NEM_P], pod: [1, 1], rad: ['zout'] }),
  urad: D('Úřad', 'star', 24, 12, [3, 4], { n: ['ГОРСОВЕТ', 'ПОЧТА'], t: [URAD0, URAD1, URAD2], rad: ['papir', 'fronta'] }),
  hotel: D('Hotel', 'bed', 26, 12, [5, 8], { n: ['ГОСТИНИЦА', 'ОТЕЛЬ'], t: [HOTEL0, HOTEL1], rad: ['pozdrav'] }),
  lazne: D('Sanatorium', 'leky', 26, 12, [3, 5], { n: ['САНАТОРИЙ'], t: [LAZNE0, HOTEL1], rad: ['zout'] }),
  kulturak: D('Kulturní dům', 'tv', 26, 14, [2, 2], { n: ['ДОМ КУЛЬТУРЫ', 'КЛУБ'], t: [KULT0, KULT1], rad: ['ticho'] }),
  tovarna: D('Továrna', 'hut', 34, 14, [2, 2], { n: ['ЗАВОД'], t: [TOV0, TOV1] }),
  sklad: D('Sklad', 'crate', 24, 12, [1, 1], { n: ['СКЛАД'], t: [SKLAD0] }),
  stodola: D('Stodola', 'obili', 20, 11, [1, 1], { t: [STODOLA0] }),
  hangar: D('Hangár', 'plane', 22, 14, [1, 1], { t: [HANGAR0] }),
  nadrazi: D('Nádraží', 'train', 26, 11, [2, 2], { n: ['ВОКЗАЛ'], t: [NADR0, NADR1] }),
  kasarna: D('Kasárna', 'gun', 28, 11, [2, 3], { n: ['ЧАСТЬ'], t: [KAS0, KAS1], rad: ['poradek', 'pozdrav'] }),
  kostel: D('Kostel', 'star', 12, 17, [1, 1], { t: [KOSTEL0], tp: [KRYPTA], pod: [1, 1], rad: ['ticho', 'zhasni'] }),
  medresa: D('Medresa', 'star', 22, 14, [1, 1], { t: [MEDR0], rad: ['zout', 'ticho'] }),
  metro: D('Metro', 'metro', 10, 8, [1, 1], { n: ['МЕТРО'], t: [METRO0], tp: [METRO1, METRO2], pod: [2, 2] }),
  bunkr: D('Bunkr', 'secret', 8, 7, [1, 1], { t: [BUNK0], tp: [BUNK1, BUNK2, BUNK3], pod: [2, 3] }),
  dul: D('Důl', 'pick', 14, 9, [1, 1], { n: ['ШАХТА'], t: [DUL0], pod: [2, 4] }),
  lod: D('Loď', 'lod', 26, 9, [2, 2], { t: [LOD0, LOD1], tp: [LOD_P], pod: [1, 1] }),
  elektrarna: D('Elektrárna', 'elektro', 28, 14, [2, 2], { n: ['ТЭЦ'], t: [ELE0, ELE1] }),
  laborator: D('Ústav', 'atom', 26, 11, [3, 4], { n: ['ИНСТИТУТ', 'НИИ'], t: [LAB0, LAB1], tp: [LAB_P], pod: [1, 1], rad: ['papir'] }),
  veznice: D('Věznice', 'lock', 28, 12, [2, 3], { t: [VEZ0, VEZ1], rad: ['fronta', 'ticho'] }),
  benzinka: D('Benzinka', 'fuel', 10, 7, [1, 1], { n: ['АЗС'], t: [BENZ0] }),
  souprava: D('Vlak', 'train', 14, VAG_D, [1, 1]),
  vysotka: D('Věž', 'majak', VEZ_L, VEZ_D, [VEZ_P, VEZ_P], { t: patraVeze(0) })
};
/** Má budova byty se dveřmi a sousedy? */
export const jeByty = (b: { kind: BK }) => !!DOMY[b.kind].byty;
/** Dům s byty v obou generacích: ty staré se poznají podle toho, že nemají jméno. */
export const obytny = (b: Bld) => (b.styl ? jeByty(b) : !b.name && b.kind !== 'kotelna');
/** Odbavovací hala letiště: stojí ve stejném domě jako nádraží, jen s řídicí věží, a žádný vlak k ní nejezdí. */
export const naLetisti = (b: Pick<Bld, 'kind' | 'name'>) => b.kind === 'nadrazi' && b.name === 'АЭРОПОРТ';
/** Čím dům je pro toho, kdo ho drží: podle toho dává a podle toho v něm někdo velí. */
export const ucelDomu = (b: Pick<Bld, 'kind' | 'name'>): string => (naLetisti(b) ? 'letiste' : b.kind);
/** Jak se domu říká a jakou má ikonu. */
export const jmenoDomu = (b: Bld, sec?: number) =>
  obytny(b)
    ? `Dům ${b.no}` + (sec != null && b.tpl.length > 1 ? `, vchod ${sec + 1}` : '')
    : jeDum(b)
      ? DOMY[b.kind].cs + ' ' + b.no
      : naLetisti(b)
        ? 'Letištní hala'
        : DOMY[b.kind].cs;
export const ikonaDomu = (b: Bld) => (naLetisti(b) ? 'plane' : DOMY[b.kind].ic);
export const jmenoPatra = (f: number) => (f > 0 ? f + '. patro' : f ? `${-f}. patro pod zemí` : 'přízemí');
/** Nápis u schodů: je z něj poznat směr i to, kam vedou. */
export const schodyKam = (f: number, z: number) =>
  `${f > z ? 'Nahoru' : 'Dolů'} do ${f > 0 ? f + '. patra' : f ? `${-f}. patra pod zemí` : 'přízemí'}`;
/** Bydlí tu někdo sám pro sebe (chalupa, jurta)? */
export const jeDum = (b: { kind: BK }) => !!DOMY[b.kind].dum;
/** Půdorys patra; f pod nulou je podzemí. */
export function patro(b: Bld, sec: number, f: number): Tpl {
  if (f < 0) return (f === -1 && b.podV?.[sec]) || b.pod![-f - 1];
  const P = b.patra?.[sec];
  return P ? P[Math.min(f, P.length - 1)] : b.tpl[sec];
}
/** Které byty na patře vůbec jsou: 1 vlevo (v půdorysu velká písmena), 2 vpravo (malá). Úzké domy mají jen jeden. */
export function bytyPatra(b: Bld, sec: number, f: number): number[] {
  const t = patro(b, sec, f),
    L = new Set<number>();
  for (const r of t?.rows || []) for (const ch of r) if (ch !== '0' && t.map[ch]) L.add(ch === ch.toUpperCase() ? 1 : 2);
  return [...L].sort();
}
/** Je v domě výtah? Jen ve vysokých s byty. */
export const maVytah = (b: Bld) => obytny(b) && b.floors > 5;
/** Kolik pater vede pod zem. */
export const hloubka = (b: Bld) => b.pod?.length ?? 0;
/** Do podzemí pod městem vedou schody jen z jednoho vchodu. */
export const hloubkaV = (b: Bld, sec: number) => hloubka(b) - (b.podz && b.podz.sec !== sec ? 1 : 0);
/** Vybere půdorysy nové budovy. n = počet sekcí (jen bytové domy). */
export function pudorysy(kind: BK, r: Rng, n: number, floors: number, o: { pod?: number; sirka?: number } = {}): Pick<Bld, 'tpl' | 'patra' | 'pod'> {
  if (kind === 'souprava') {
    const p = pudorysVlaku(vlakTed.vag);
    return { tpl: [T([[p.kraj, 1], [p.radek, VAG_D - 2], [p.kraj, 1]], p.map, p.doors.join(' '))] }; // prettier-ignore
  }
  const d = DOMY[kind],
    mir = (t: Tpl) => (r.ch(0.5) ? mirror(t) : t);
  let tpl: Tpl[], patra: Tpl[][] | undefined;
  if (d.byty) {
    patra = Array.from({ length: n }, (_, i) => patraBytu(kind, r, floors, mirror, [i === 0, i === n - 1]));
    tpl = patra.map(p => p[0]);
  } else if (d.dum) {
    const sk = kind === 'chalupa' && r.ch(0.4);
    tpl = [mir(sk ? r.pick(CHALUPA_S) : r.pick(d.t!))];
    if (sk) return { tpl, pod: [mir(SKL_CH)] };
    return { tpl };
  } else {
    const z = r.ch(0.5),
      m = (t: Tpl) => (z ? mirror(t) : t),
      t = d.t!,
      V = verejna(kind, r, floors, o.sirka);
    // přízemí, běžná patra, u tří druhů i vlastní poslední patro
    const P: Tpl[] = [];
    if (V) P.push(...V);
    else for (let f = 0; f < floors; f++) P.push(m(t.length > 2 && f === floors - 1 && f > 0 ? t[2] : t[Math.min(f, 1, t.length - 1)]));
    tpl = [P[0]];
    patra = [P];
  }
  const np = o.pod ?? (d.pod ? r.int(...d.pod) : 0);
  let pod: Tpl[] | undefined;
  if (np)
    pod =
      kind === 'dul'
        ? Array.from({ length: np }, (_, i) => stola(rng(r.int(1, 1e9)), i + 1, i === np - 1))
        : Array.from({ length: Math.min(np, d.tp!.length) }, (_, i) => mir(sklepni(kind, r) ?? d.tp![i]));
  return { tpl, patra, pod };
}
