// Noty. Vlastní motiv hry: skok o kvintu nahoru na devátý stupeň a krok zpátky (A – E F E D), pak totéž o tón níž.
// Zápis: 'E5:6' = tón a délka v šestnáctinách, '-:4' = pauza, ',' = nádech (konec fráze), "'" = krátce, '|' jen pro oko.
import { midi } from './dsp';
export type Nt = { s: number; d: number; m: number; end?: boolean; st?: boolean };
export type Line = { n: Nt[]; len: number };
export function line(txt: string, at = 0): Line {
  const n: Nt[] = [];
  let s = at;
  for (const w of txt.split(/[\s|]+/)) {
    if (!w) continue;
    const m = /^([A-G][#b]?\d|-):(\d+)([,']*)$/.exec(w);
    if (!m) throw new Error('zápis? ' + w);
    const d = +m[2];
    if (m[1] !== '-') n.push({ s, d, m: midi(m[1]), end: m[3].includes(','), st: m[3].includes("'") });
    else if (n.length) n[n.length - 1].end = true;
    s += d;
  }
  if (n.length) n[n.length - 1].end = true;
  return { n, len: s - at };
}
export type Ch = { b: number; p: number[]; a: number[] };
const ch = (b: string, p: string, a: string): Ch => ({ b: midi(b), p: p.split(' ').map(midi), a: a.split(' ').map(midi) });
/** Akordy: basový tón, držená barva, tóny pro arpeggio. */
export const C = {
  // úvodní akord: devátý stupeň se uvnitř otírá o tercii, pak klesne na základ dalšího
  Dm0: ch('D2', 'D3 A3 E4 F4 A4', 'D4 A4 D5 E5 A5'),
  Dm: ch('D2', 'D3 A3 D4 F4 A4', 'D4 A4 D5 E5 A5'),
  Bb: ch('Bb1', 'Bb2 A3 D4 F4 A4', 'D4 F4 A4 D5 F5'),
  F: ch('F2', 'F3 A3 C4 G4 A4', 'C4 G4 A4 C5 F5'),
  Cs: ch('C2', 'C3 G3 C4 F4 G4', 'C4 G4 C5 D5 F5'),
  C: ch('C2', 'C3 G3 C4 E4 G4', 'C4 G4 C5 D5 E5'),
  Gm: ch('G1', 'G2 Bb3 D4 F4 A4', 'Bb3 D4 A4 D5 F5'),
  As: ch('A1', 'A2 A3 D4 E4 G4', 'A3 E4 A4 D5 E5'),
  A7: ch('A1', 'A2 A3 C#4 E4 G4', 'A3 E4 A4 C#5 E5'),
  // o patro výš pro díl B
  Bb9: ch('Bb1', 'Bb2 D4 F4 A4 C5', 'D4 F4 A4 C5 F5'),
  C9: ch('C2', 'C3 E4 G4 Bb4 D5', 'E4 G4 Bb4 D5 G5'),
  Am: ch('A1', 'A2 E4 G4 A4 C5', 'E4 A4 C5 E5 G5'),
  Dm9: ch('D2', 'D3 F4 A4 C5 D5', 'F4 A4 C5 E5 A5'),
  Gm9: ch('G1', 'G2 D4 F4 Bb4 D5', 'D4 F4 A4 D5 F5'),
  F7: ch('F2', 'F3 E4 G4 A4 C5', 'C4 F4 A4 C5 E5'),
  As2: ch('A1', 'A2 D4 E4 G4 A4', 'A3 E4 G4 D5 E5'),
  A72: ch('A1', 'A2 C#4 E4 G4 A4', 'A3 E4 G4 C#5 E5'),
  // mezihra: lydicky zasněné B
  BbL: ch('Bb1', 'Bb2 F3 A3 D4 E4', 'D4 F4 A4 E5 F5'),
  // domov: tatáž melodie, ale v dur
  Fm7: ch('F2', 'F3 A3 C4 E4', 'C4 F4 A4 C5 E5'),
  Bbh: ch('Bb1', 'Bb2 A3 D4 F4', 'D4 F4 A4 D5 F5'),
  Gmh: ch('G1', 'G2 Bb3 D4 F4 A4', 'Bb3 D4 F4 A4 D5'),
  Amh: ch('A1', 'A2 G3 C4 E4', 'C4 E4 G4 C5 E5'),
  Dmh: ch('D2', 'D3 A3 C4 F4', 'D4 F4 A4 C5 E5'),
  C7s: ch('C2', 'C3 Bb3 D4 F4', 'C4 F4 Bb4 D5 F5'),
  C7: ch('C2', 'C3 Bb3 D4 E4', 'C4 E4 Bb4 D5 E5'),
  F6: ch('F2', 'F3 A3 C4 D4 G4', 'C4 F4 G4 A4 D5'),
  // továrna ve dne: F dur, v druhé půlce bas stoupá krok za krokem
  Fw: ch('F2', 'F3 C4 G4 A4', 'C4 F4 A4 C5 G5'),
  Dw: ch('D2', 'D3 C4 F4 A4', 'D4 F4 A4 C5 F5'),
  Bw: ch('Bb1', 'Bb2 D4 F4 A4', 'D4 F4 A4 D5 F5'),
  Cw: ch('C2', 'C3 D4 E4 G4', 'C4 E4 G4 D5 E5'),
  Bv: ch('Bb1', 'Bb2 D4 F4 C5', 'D4 F4 Bb4 C5 F5'), // melodie tu stojí na b, velká septima by se o ni třela
  Gw: ch('G1', 'G2 Bb3 D4 F4', 'D4 G4 Bb4 D5 F5'),
  Aw: ch('A1', 'A2 C4 E4 G4', 'E4 G4 A4 C5 E5'),
  Fv: ch('F2', 'F3 C4 G4 A4', 'F4 A4 C5 F5 A5')
};
export type CN = keyof typeof C;
const SCALE = [2, 4, 5, 7, 9, 10, 0];
/** Nakročení basu k dalšímu tónu po stupnici d moll (před Dm z A7 citlivým tónem). */
export const lead2root = (from: number, to: number) => {
  if (from % 12 === 9 && to % 12 === 2) return to - 1;
  const d = to > from ? -1 : 1;
  let m = to + d;
  while (!SCALE.includes(m % 12)) m += d;
  return m;
};
/** Harmonie dílu: 'Cs/C' = půl taktu a půl taktu. */
export const prog = (t: string) => t.split(' ').map(b => b.split('/') as CN[]);

export const TITLE = {
  bpm: 92,
  I: { ch: prog('Dm0 Dm0 Bb Bb F Cs/C Gm As/A7'), bell: line('-:20 A4:4 E5:16, -:12 A4:4 F5:4 D5:12, -:12 G4:4 D5:4 C5:12') },
  A: {
    ch: prog('Dm Bb F Cs/C Dm Bb Gm As/A7'),
    lead: line(
      'A4:4 | E5:6 F5:6 E5:4 | D5:12, G4:4 | D5:6 E5:6 D5:4 | C5:12, A4:4 | E5:6 F5:6 G5:4 | A5:12, F5:4 | G5:6 F5:2 E5:4 D5:4 | E5:8 C#5:4,',
      -4
    )
  },
  A2: {
    ch: prog('Dm Bb F Cs/C Dm Bb Gm/A7 Dm'),
    lead: line(
      'A4:4 | E5:6 F5:4 G5:2 E5:4 | D5:6 C5:2 D5:4, G4:4 | D5:6 E5:4 F5:2 D5:4 | C5:12, A4:4 | E5:6 F5:6 G5:4 | A5:6 Bb5:2 A5:4, F5:4 | G5:6 F5:2 E5:4 C#5:4 | D5:14,',
      -4
    ),
    bell: line('-:52 G4:2 C5:2 E5:8, -:54 A4:2 D5:2 E5:2 A5:6')
  },
  B: {
    ch: prog('Bb9 C9 Am Dm9 Gm9 C9 F7 As2/A72'),
    lead: line(
      'F5:6 G5:2 A5:8, | G5:6 A5:2 Bb5:8 | C6:6 A5:2 G5:4 E5:4 | F5:12, E5:4 | D5:6 F5:2 Bb5:8, | A5:6 G5:2 E5:8, | G5:6 F5:2 E5:4 C5:4 | D5:8 C#5:4,'
    )
  },
  // druhý hlas pro vrchol
  A2h: line(
    '-:4 | C5:6 D5:4 E5:2 C5:4 | A4:12, -:4 | A4:6 C5:4 D5:2 A4:4 | G4:12, -:4 | C5:6 D5:6 E5:4 | F5:6 G5:2 F5:4, D5:4 | D5:8 C#5:4 A4:4 | A4:14,',
    -4
  ),
  Bh: line(
    'D5:6 E5:2 F5:8, | E5:6 F5:2 G5:8 | A5:6 F5:2 E5:4 C5:4 | D5:12, C5:4 | Bb4:6 D5:2 G5:8, | F5:6 E5:2 C5:8, | E5:6 D5:2 C5:4 A4:4 | A4:12,'
  ),
  K: { ch: prog('BbL BbL Dm Dm Gm Gm As A7'), bell: line('-:4 A4:4 E5:20, -:4 | F5:4 E5:4 D5:20, -:4 | -:4 G4:4 D5:20, -:4 | D5:8 E5:8 | C#5:12') }
};
export const HOME = {
  bpm: 78,
  A: {
    ch: prog('Dm Bb F Cs/C Dm Bb Gm C7s/C7'),
    lead: line(
      'A4:4 | E5:6 F5:6 E5:4 | D5:12, G4:4 | D5:6 E5:6 D5:4 | C5:12, A4:4 | E5:6 F5:6 G5:4 | A5:12, F5:4 | G5:6 F5:2 E5:4 D5:4 | E5:8 C5:4,',
      -4
    )
  },
  M: {
    ch: prog('Fm7 Bbh Gmh Amh Dmh Bbh Gmh/C7 F6'),
    lead: line(
      'A4:4 | E5:6 F5:4 G5:2 E5:4 | D5:6 C5:2 D5:4, G4:4 | D5:6 E5:4 F5:2 D5:4 | C5:12, A4:4 | E5:6 F5:6 G5:4 | A5:6 Bb5:2 A5:4, F5:4 | G5:6 F5:2 E5:4 C5:4 | D5:14,',
      -4
    )
  },
  B: { ch: prog('Bb9 C9 Am Dm9 Gm9 C9 F7 As2/A72'), lead: TITLE.B.lead },
  E: { ch: prog('Dm Bb F Cs/C Dm Bb Gm/A7 Dm'), lead: TITLE.A2.lead }
};
/** Továrna. Ve dne má stará melodie (`low`) nad sebou o tercii vyšší hlas a z d moll je F dur; v noci zní původní téma z titulu. `home` = druhý hlas zdola pod zpěv domova. */
export const WORKS = {
  A: {
    ch: prog('Fw Dw Bw Cw Gw Aw Bv Cw'),
    lead: line(
      'C5:4 | G5:6 A5:6 G5:4 | F5:12, C5:4 | F5:6 G5:6 F5:4 | E5:12, C5:4 | G5:6 A5:6 Bb5:4 | C6:12, A5:4 | Bb5:6 A5:2 G5:4 F5:4 | G5:12,',
      -4
    ),
    low: line('A4:4 | E5:6 F5:6 E5:4 | D5:12, G4:4 | D5:6 E5:6 D5:4 | C5:12, A4:4 | E5:6 F5:6 G5:4 | A5:12, F5:4 | G5:6 F5:2 E5:4 D5:4 | E5:12,', -4)
  },
  A2: {
    ch: prog('Fw Dw Bw Cw Gw Aw Bv/Cw Fv'),
    lead: line(
      'C5:4 | G5:6 A5:4 Bb5:2 G5:4 | F5:6 E5:2 F5:4, C5:4 | F5:6 G5:4 A5:2 F5:4 | E5:12, C5:4 | G5:6 A5:6 Bb5:4 | C6:6 D6:2 C6:4, A5:4 | Bb5:6 A5:2 G5:4 E5:4 | F5:14,',
      -4
    ),
    low: line(
      'A4:4 | E5:6 F5:4 G5:2 E5:4 | D5:6 C5:2 D5:4, G4:4 | D5:6 E5:4 F5:2 D5:4 | C5:12, A4:4 | E5:6 F5:6 G5:4 | A5:6 Bb5:2 A5:4, F5:4 | G5:6 F5:2 E5:4 C5:4 | A4:14,',
      -4
    )
  },
  B: {
    ch: prog('Bb9 C9 Am Dm9 Gm9 C9 Bv Cw'),
    lead: line(
      'F5:6 G5:2 A5:8, | G5:6 A5:2 Bb5:8 | C6:6 A5:2 G5:4 E5:4 | F5:12, E5:4 | D5:6 F5:2 Bb5:8, | A5:6 G5:2 E5:8, | D5:6 E5:2 F5:4 A5:4 | G5:12,'
    ),
    low: line(
      'D5:6 E5:2 F5:8, | E5:6 F5:2 G5:8 | A5:6 F5:2 E5:4 C5:4 | D5:12, C5:4 | Bb4:6 D5:2 G5:8, | F5:6 E5:2 C5:8, | Bb4:6 C5:2 D5:4 F5:4 | E5:12,'
    )
  },
  K: { ch: prog('BbL BbL Fw Fw Gw Gw Cw Cw'), bell: line('-:4 C5:4 G5:16, -:8 | -:4 A5:4 G5:8 F5:16 | -:4 F5:4 A5:16, -:8 | -:4 G5:4 E5:8 D5:16') },
  home: [
    line('C4:4 | G4:6 A4:6 G4:4 | F4:12, C4:4 | F4:6 G4:6 F4:4 | F4:8 E4:4, C4:4 | G4:6 A4:10 | C5:12, -:4 | D4:6 F4:2 G4:4 A4:4 | G4:12,', -4),
    line(
      'C4:4 | G4:6 A4:4 Bb4:2 G4:4 | F4:6 E4:2 F4:4, C4:4 | F4:6 G4:4 A4:2 F4:4 | E4:12, C4:4 | G4:6 A4:10 | C5:6 D5:2 C5:4, -:4 | D4:6 F4:2 E4:4 G4:4 | A4:14,',
      -4
    ),
    line('D4:6 E4:2 F4:8, | E4:6 F4:2 G4:8 | A4:6 F4:2 E4:4 C4:4 | D4:12, C4:4 | Bb3:6 D4:2 G4:8, | F4:6 E4:2 C4:8, | E4:6 D4:2 C4:4 A3:4 | A3:12,'),
    line(
      '-:4 | C4:6 D4:4 E4:2 C4:4 | A3:12, -:4 | A3:6 C4:4 D4:2 A3:4 | G3:12, -:4 | C4:6 D4:6 E4:4 | F4:6 G4:2 F4:4, D4:4 | D4:8 C#4:4 A3:4 | A3:14,',
      -4
    )
  ]
};
/** Nájezd: prodleva na d, nad ní se smyčce otírají o půltón. Dílky po dvou taktech: bas, nízká barva, smyčce, vrchol sirény. */
const rd = (b: string, p: string, s: string, w: string) => ({ b: midi(b), p: p.split(' ').map(midi), s: s.split(' ').map(midi), w: midi(w) });
export const RAID = {
  bpm: 105,
  ch: [
    rd('D2', 'D2 A2 D3', 'A4 D5 F5', 'A4'),
    rd('D2', 'D2 A2 E3', 'A4 D5 E5', 'A4'),
    rd('D2', 'D2 Bb2 Eb3', 'Bb4 Eb5 G5', 'Bb4'),
    rd('D2', 'D2 A2 D3', 'A4 D5 F5', 'A4'),
    rd('Bb1', 'F2 Bb2 D3', 'Bb4 D5 F5', 'Bb4'),
    rd('G1', 'G2 D3', 'Bb4 D5 G5', 'G4'),
    rd('A1', 'A2 E3', 'Bb4 C#5 G5', 'A4'),
    rd('A1', 'A2 C#3', 'A4 C#5 E5', 'A4')
  ],
  // nízký hlas v druhé půlce: kdo tu bydlí, ten neuteče
  low: line('F4:8 E4:4 F4:4 | D4:14, -:2 | D4:8 F4:4 G4:4 | Bb4:10 A4:4, -:2 | G4:8 F4:4 E4:4 | G4:6 F4:2 E4:6, -:2 | A4:8 G4:4 E4:4 | C#4:14,', 128)
};
/** Útržky motivu pro ulici, domy a mapu. */
export const FRAG = {
  call: line('A4:4 E5:14'),
  theme: line('A4:4 E5:6 F5:6 E5:4 D5:14'),
  low: line('G4:4 D5:6 E5:6 D5:4 C5:14'),
  rise: line('E5:6 F5:6 G5:4 A5:16'),
  sigh: line('F5:6 E5:4 D5:4 E5:16'),
  fall: line('G5:6 F5:2 E5:4 D5:16'),
  semi: line('F5:8 E5:18'),
  deep: line('D5:8 A4:18')
};
export const COMBAT = {
  bpm: 140,
  // V = hnací riff, W = nad ním motiv; akordy holé a studené
  pad: { Dm: 'D4 F4 A4', Bb: 'D4 F4 Bb4', C: 'E4 G4 C5', Gm: 'D4 G4 Bb4', A7: 'C#4 E4 A4' } as Record<string, string>,
  arp: { Dm: 'D4 A4 D5 F5 A5', Bb: 'D4 F4 Bb4 D5 F5', C: 'E4 G4 C5 E5 G5', Gm: 'D4 G4 Bb4 D5 G5', A7: 'E4 A4 C#5 E5 G5' } as Record<string, string>,
  V: {
    ch: prog('Dm Dm Bb C Dm Dm Gm A7'),
    bass: line(
      'D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 | D2:2 D2:2 D2:2 D2:2 F2:2 F2:2 E2:2 C2:2 | Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 D2:2 Bb1:2 | C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 E2:2 C2:2 | D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 | D2:2 D2:2 D2:2 D2:2 F2:2 F2:2 E2:2 D2:2 | G2:2 G2:2 G2:2 G2:2 G2:2 G2:2 F2:2 G2:2 | A1:2 A1:2 A1:2 A1:2 A1:2 A1:2 C#2:2 E2:2'
    ),
    gtr: line(
      'D5:2 A4:2 F5:2 A4:2 E5:2 A4:2 F5:2 E5:2 | D5:2 A4:2 C5:2 A4:2 D5:2 A4:2 E5:2 D5:2 | D5:2 Bb4:2 F5:2 Bb4:2 E5:2 Bb4:2 F5:2 D5:2 | E5:2 C5:2 G5:2 C5:2 E5:2 C5:2 D5:2 C5:2 | D5:2 A4:2 F5:2 A4:2 E5:2 A4:2 F5:2 E5:2 | D5:2 A4:2 C5:2 A4:2 D5:2 A4:2 E5:2 F5:2 | G5:2 D5:2 Bb4:2 D5:2 G5:2 D5:2 F5:2 D5:2 | E5:2 C#5:2 A4:2 C#5:2 E5:2 C#5:2 G5:2 E5:2'
    )
  },
  W: {
    ch: prog('Bb C Dm Dm Bb Gm A7 A7'),
    bass: line(
      'Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 B1:2 | C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 C2:2 C#2:2 | D2:2 D2:2 D2:2 D2:2 D2:2 D2:2 A1:2 C2:2 | D2:2 D2:2 D2:2 D2:2 F2:2 E2:2 D2:2 C2:2 | Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 Bb1:2 D2:2 F2:2 | G2:2 G2:2 G2:2 G2:2 G2:2 G2:2 D2:2 Bb1:2 | A1:2 A1:2 A1:2 A1:2 A1:2 A1:2 A1:2 A1:2 | A1:2 A1:2 E2:2 E2:2 G2:2 E2:2 C#2:2 A1:2'
    ),
    lead: line('D5:6 F5:6 A5:4 | G5:6 E5:6 C5:4 | E5:6 F5:6 E5:4 | D5:12, A4:4 | F5:6 E5:6 D5:4 | Bb5:6 A5:6 G5:4 | A5:12, G5:2 F5:2 | E5:8 C#5:6,')
  }
};
export const TRADE = {
  bpm: 104,
  ch: {
    Am: ch('A1', 'A3 C4 E4', 'E4 A4 C5'),
    Dm: ch('D2', 'A3 D4 F4', 'F4 A4 D5'),
    E7: ch('E2', 'G#3 B3 D4', 'E4 G#4 B4'),
    C: ch('C2', 'G3 C4 E4', 'G4 C5 E5'),
    G7: ch('G2', 'G3 B3 F4', 'G4 B4 D5'),
    F: ch('F2', 'A3 C4 F4', 'F4 A4 C5')
  },
  Ap: 'Am Dm E7 Am Dm Am E7 Am',
  Bp: 'C G7 Am E7 Dm Am E7 Am',
  hi: line("A4:2 C5:2 E5:4' D#5:2 E5:2 C5:4' | D5:2 F5:2 A5:4' G#5:2 A5:2 F5:4' | E5:2 D5:2 B4:2 G#4:2 B4:4' D5:4' | C5:4' A4:4' -:8"),
  lo: line(
    "F4:2' F4:2' E4:2 D4:2 A4:4' F4:4' | E4:2' E4:2' D4:2 C4:2 A4:4' E4:4' | D#4:2 E4:2 F4:2 E4:2 D4:2 B3:2 G#3:4' | A3:4' E4:4' A4:2' -:6",
    64
  ),
  mid: line(
    "G4:4 C5:4 E5:6 D5:2 | D5:4 B4:4 G4:6 -:2 | A4:4 C5:4 E5:6 D5:2 | E5:4 D5:2 C5:2 B4:6 -:2 | F5:6 E5:2 D5:4' F5:4' | E5:6 D5:2 C5:4' E5:4' | D#5:2 E5:2 G#4:4' B4:4' D5:4' | C5:2 A4:2 E4:4' A4:4' -:4"
  )
};
export const MAP = {
  bpm: 84,
  ch: [
    ch('D2', 'D3 A3 C4 E4', 'D4 A4 C5 E5 F5 A5'),
    ch('G1', 'G2 B3 D4 A4', 'D4 G4 A4 B4 D5 G5'),
    ch('F2', 'F3 A3 C4 E4', 'C4 F4 A4 C5 E5 G5'),
    ch('C2', 'C3 G3 B3 E4', 'C4 G4 B4 D5 E5 G5'),
    ch('A1', 'A2 G3 C4 E4', 'C4 E4 A4 C5 D5 G5'),
    ch('Bb1', 'Bb2 A3 D4 F4', 'D4 F4 A4 C5 D5 F5'),
    ch('F2', 'F3 G3 C4 E4', 'C4 E4 G4 A4 C5 E5'),
    ch('G1', 'G2 C4 D4 F4', 'D4 F4 G4 C5 D5 G5')
  ],
  bell: line('-:8 A4:8 E5:16 | D5:16 -:16 | -:8 A4:8 E5:8 F5:8 | E5:16 D5:16 | -:8 G4:8 D5:8 E5:8 | F5:16 D5:16 | C5:24 -:8 | -:8 D5:8 G5:8 F5:8')
};
/** Ulice na severu: nízké, holé akordy ve dne a v noci. */
const ul = (o: Record<string, string>) =>
  Object.fromEntries(
    Object.entries(o).map(([k, v]) => {
      const m = v.split(' ').map(midi);
      return [k, { b: m[0], p: m.slice(1), a: m }];
    })
  ) as Record<string, Ch>;
export const ST = ul({
  Dm: 'D2 D3 A3 E4 A4',
  Bb: 'Bb1 F3 D4 E4 A4',
  Gm: 'G2 D3 Bb3 F4 A4',
  F: 'F2 C4 E4 G4 A4',
  Am: 'A1 E3 C4 D4 G4',
  Dn: 'D2 A2 F3 A3 E4',
  Bm: 'Bb1 Bb2 F3 Db4 C4',
  Gn: 'G1 D3 Bb3 E4',
  An: 'A1 E3 Bb3 E4'
});
/** Tři pořadí akordů ve dne a tři v noci. */
export const ULICE = [
  ['Dm Dm Bb Bb Gm Am Dm F', 'Dm F Bb Gm Gm Am Dm Bb', 'Dm Bb F Gm Dm Bb Am Am'],
  ['Dn Dn Bm Dn Gn An Dn Bm', 'Dn Gn Dn Bm Bm An Gn Dn', 'Dn Bm Gn Dn An Dn Bm An']
];
