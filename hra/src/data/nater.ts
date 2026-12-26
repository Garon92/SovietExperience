// Nátěry vlaku: pár hotových na jedno kliknutí a k nim ladění po barvách. Všechno je tlumené, vlak má vypadat jako ocel, co už něco zažila.
// Ukládá se do Auto.up jako 'n:<nátěr>' pro celou soupravu, 'nL:' jen pro lokomotivy a 'n3:' pro čtvrtý vagon.
export interface BarvaD {
  id: string;
  cs: string;
  b: string;
}
export const BARVY: BarvaD[] = [
  { id: 'ocel', cs: 'Ocel', b: '#666d6e' },
  { id: 'saze', cs: 'Saze', b: '#34373a' },
  { id: 'oliva', cs: 'Oliva', b: '#4a513c' },
  { id: 'khaki', cs: 'Khaki', b: '#73694c' },
  { id: 'hlina', cs: 'Hlína', b: '#5c4837' },
  { id: 'rez', cs: 'Rez', b: '#603a27' },
  { id: 'surik', cs: 'Suřík', b: '#65332a' },
  { id: 'vapno', cs: 'Vápno', b: '#a5a69c' },
  { id: 'pulnoc', cs: 'Půlnoc', b: '#2c3f5c' },
  { id: 'popel', cs: 'Popel', b: '#77756f' }
];
export const VZORY: { id: string; cs: string }[] = [
  { id: 'nic', cs: 'Jednobarevný' },
  { id: 'skvrny', cs: 'Skvrny' },
  { id: 'pasy', cs: 'Pásy' },
  { id: 'trist', cs: 'Tříšť' },
  { id: 'oprys', cs: 'Oprýskaný' },
  { id: 'nahoz', cs: 'Nahozený' }
];
export const ZNACKY: BarvaD[] = [
  { id: 'kost', cs: 'Kostěná', b: '#a99f84' },
  { id: 'seda', cs: 'Šedá', b: '#868c8c' },
  { id: 'pisek', cs: 'Písková', b: '#947f4e' },
  { id: 'cihla', cs: 'Cihlová', b: '#8f4430' },
  { id: 'cerna', cs: 'Černá', b: '#1d1e1f' }
];
/** Základ, druhá barva, vzor a barva nápisů a značek. */
export type Ctyri = [string, string, string, string];
export interface Nater {
  id: string;
  cs: string;
  n: Ctyri;
  cena: number;
}
export const NATERY: Nater[] = [
  { id: 'holy', cs: 'Holá ocel', n: ['ocel', 'saze', 'nic', 'kost'], cena: 300 },
  { id: 'saze', cs: 'Saze', n: ['saze', 'popel', 'nahoz', 'seda'], cena: 300 },
  { id: 'rez', cs: 'Rez', n: ['rez', 'saze', 'oprys', 'pisek'], cena: 300 },
  { id: 'tajga', cs: 'Tajga', n: ['oliva', 'saze', 'skvrny', 'kost'], cena: 600 },
  { id: 'zima', cs: 'Zimní vápno', n: ['vapno', 'oliva', 'nahoz', 'cerna'], cena: 600 },
  { id: 'noc', cs: 'Noční', n: ['pulnoc', 'saze', 'pasy', 'seda'], cena: 600 },
  { id: 'step', cs: 'Step', n: ['khaki', 'hlina', 'skvrny', 'cerna'], cena: 600 },
  { id: 'surik', cs: 'Suřík', n: ['surik', 'ocel', 'oprys', 'kost'], cena: 600 },
  { id: 'mlha', cs: 'Mlha', n: ['popel', 'pulnoc', 'trist', 'kost'], cena: 1200 },
  { id: 'pozar', cs: 'Po požáru', n: ['saze', 'rez', 'skvrny', 'cihla'], cena: 1200 }
];
export const NATER: Record<string, Nater> = Object.fromEntries(NATERY.map(n => [n.id, n]));
const B = Object.fromEntries(BARVY.map(b => [b.id, b])),
  ZN = Object.fromEntries(ZNACKY.map(b => [b.id, b]));
/** Jak se dřívější laky jmenují teď. */
const DRIV: Record<string, string> = {
  les: 'tajga',
  noc: 'noc',
  vino: 'surik',
  saze: 'saze',
  smetana: 'step',
  horcice: 'step',
  tyrkys: 'noc',
  svestka: 'noc',
  med: 'rez',
  stribro: 'holy',
  snih: 'zima'
};
/** Zápis nátěru na čtyři díly; vlastní je 'x.saze.rez.skvrny.kost'. */
export const rozloz = (id: string): Ctyri | null => {
  if (NATER[id]) return NATER[id].n;
  const p = id.split('.');
  return p[0] === 'x' && B[p[1]] && B[p[2]] && ZN[p[4]] ? [p[1], p[2], p[3], p[4]] : null;
};
/** Zpátky na zápis; když to vyjde na hotový nátěr, pozná se. */
export const sloz = (n: Ctyri): string => NATERY.find(x => x.n.every((v, i) => v === n[i]))?.id ?? 'x.' + n.join('.');
export const jmenoN = (id: string) => (id ? (NATER[id]?.cs ?? 'Vlastní nátěr') : 'Jak vyjel z dílny');
/** Pro koho nátěr platí: celá souprava, lokomotivy, nebo jeden vagon. */
export type Kam = '' | 'L' | number;
/** Co je napsané přímo pro ten díl; prázdné = platí nátěr soupravy. */
export const naterKde = (up: string[] | undefined, kam: Kam) => up?.find(u => u.startsWith('n' + kam + ':'))?.slice(String(kam).length + 2) || '';
/** Nátěr, který je na dílu vidět. */
export function naterV(up: string[] | undefined, kam: Kam): string {
  if (!up?.length) return '';
  const n = (kam === '' ? '' : naterKde(up, kam)) || naterKde(up, '');
  if (n) return n;
  const d = up.find(u => u.startsWith('b:'))?.slice(2);
  return d ? DRIV[d] || '' : '';
}
/** Čtyři barvy v kódu: základ, druhá, vzor, značka. */
export const barvyN = (id: string): { a: string; b: string; v: string; z: string } | null => {
  const n = rozloz(id);
  return n && { a: B[n[0]].b, b: B[n[1]].b, v: n[2], z: ZN[n[3]].b };
};
/** Nový seznam úprav s nátěrem; prázdné = smazat. Nátěr celé soupravy zruší ty po vagonech. */
export const sNaterem = (up: string[], kam: Kam, id: string): string[] => {
  const ven = kam === '' ? /^(n[L\d]*|b|p|v):/ : new RegExp('^n' + kam + ':');
  return [...up.filter(u => !ven.test(u)), ...(id ? ['n' + kam + ':' + id] : [])];
};
/** Vagony se přeskupily: `kam[i]` je nové místo vagonu i, −1 = zmizel. */
export const presunNater = (up: string[], kam: number[]): string[] =>
  up.flatMap(u => {
    const m = /^n(\d+):(.*)$/.exec(u);
    if (!m) return [u];
    const k = kam[+m[1]] ?? -1;
    return k < 0 ? [] : ['n' + k + ':' + m[2]];
  });

/** Co visí na čele. Nic veselého. */
export interface CeloD {
  id: string;
  cs: string;
  cena: number;
}
export const CELA: CeloD[] = [
  { id: 'lebka', cs: 'Vlčí lebka', cena: 1600 },
  { id: 'majak', cs: 'Rudý maják', cena: 500 },
  { id: 'retezy', cs: 'Řetězy', cena: 900 },
  { id: 'hroty', cs: 'Hroty', cena: 1400 },
  { id: 'maska', cs: 'Plynová maska', cena: 2400 },
  { id: 'zvon', cs: 'Zvon', cena: 3200 }
];
const DRIVC: Record<string, string> = { lampion: 'majak', kotva: 'retezy', kridla: 'hroty', sova: 'maska', slunce: 'zvon', parohy: 'lebka' };
export const celoV = (up: string[] | undefined): string => {
  const c = up?.find(u => u.startsWith('c:'))?.slice(2) || '';
  return CELA.some(x => x.id === c) ? c : DRIVC[c] || '';
};
