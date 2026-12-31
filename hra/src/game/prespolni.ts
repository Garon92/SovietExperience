// Přespolní: domácí město zůstává tak zlé, jaké je, a kdo zesílí, toho tam po čase nemá co překvapit.
// Proto se do něj jednou za čas nastěhuje parta z místa, kde je hůř. Je tak silná, jak je zle u nich doma, a dál se s hráčem nemění.
import type { Hra } from './base';
import { S, type City, type Job, add, clamp, dayN, it, mk, neb } from '../core/state';
import { R, hash } from '../core/rng';
import { FOES } from '../data/rules';
import { MESTO } from '../data/cities';
import { jmeno } from '../data/jmena';
import { jeDomov } from './svet';
import { silaD, skore, slovo, SLOVA } from './sila';
import { adresa, popisJob } from './adresa';
import { odmena } from './nastenka';
import { drobnost } from './umim';
import { bydli } from './obyvatele';

const ODKUD: Record<string, string> = {
  sever: 'ze severu',
  stred: 'z okolí Moskvy',
  povolzi: 'od Volhy',
  ural: 'z Uralu',
  zsibir: 'od Obu',
  vsibir: 'od Bajkalu',
  jakut: 'od Leny',
  dalny: 'od Amuru',
  jih: 'od Donu',
  ukraj: 'od Dněpru',
  pobalti: 'od Baltu',
  kavkaz: 'z hor',
  kazach: 'ze stepí',
  asie: 'z pouště'
};
/** Jak moc musí být doma lehko, než někdo přijde, a jak těsné to s ním má být (viz skore). */
const LEHKO = 2.6,
  TESNE: [number, number] = [0.9, 1.7];

/** Co po nich zbude: do síly pět a dál. */
const VYBAVA = [
  ['sekera', 'kladivo', 'pistole', 'brokovnice', 'helma', 'bagancata', 'plast', 'rukavice'],
  ['savle', 'puska', 'ppsh', 'sks', 'samopal', 'vesta', 'helma', 'pancir']
];

/** Parta, která zrovna sedí v tomhle městě. */
export const parta = (c: City): Job | undefined => (c.board || []).find(j => j.k === 'parta');
/** Sedí v tomhle bytě? */
export const partaV = (c: City, k: string): Job | undefined => (c.board || []).find(j => j.k === 'parta' && j.key === k);
/** Kolik jich už padlo, uteklo nebo se vzdalo. */
export function kolikPadlo(c: City, j: Job): number {
  let h = 0;
  for (let i = 0; i < j.n; i++) if (c.dead[j.key + ':p' + i]) h++;
  return (j.h = Math.max(j.h, h));
}
export const slovoParty = (j: Job) => SLOVA[slovo(skore(j.sil || 1))].cs;

/** Komu vypršel čas, ten je pryč, i když se na to hráč celou dobu nedíval. `vchod` = kde hráč zrovna je: odtamtud se neztratí. Vrátí zprávu. */
export function odtahli(c: City, vchod = ''): string {
  const j = parta(c);
  if (!j || dayN() <= (j.do || 0) || kolikPadlo(c, j) >= j.n || (vchod && j.key!.startsWith(vchod))) return '';
  c.board = c.board!.filter(x => x !== j);
  c.presp = (j.do || 0) + 4;
  return `Přespolní ${j.kdo} odtáhli dál`;
}
/** Jednou za den: přijdou, zůstanou, nebo odtáhnou. */
export function denPrespolnich(G: Hra, N: string[]) {
  const c = G.c,
    d = dayN();
  if (parta(c)) {
    const z = odtahli(c, G.floor ? [G.floor.b.id, G.floor.sec, ''].join('/') : '');
    if (z) N.push(z);
    return;
  }
  if (!jeDomov(c) || !MESTO[c.id] || d < 9 || d < (c.presp || 0) || G.hrozi()) return;
  const D0 = neb(c),
    s = skore(D0);
  if (s < LEHKO) return;
  const n = prijdou(G, D0 + (s - R.f(...TESNE)) / 0.89);
  if (n) N.push(`Parta ${n.kdo} se usadila: ${adresa(G, n.key!)}. Sousedé za klid zaplatí`);
}
/** Nastěhuje partu téhle síly do volného bytu a lístek o ní dá hráči rovnou do zápisníku. */
export function prijdou(G: Hra, sila: number): Job | null {
  const c = G.c,
    D = Math.round(clamp(sila, neb(c) + 1, 8.5) * 2) / 2;
  let key = '';
  for (let i = 0; i < 12 && !key; i++) {
    const k = G.volnyByt(),
      [b, s] = k ? k.split('/').map(Number) : [-1, 0];
    if (k && !(b === c.base.b && s === c.base.sec) && !bydli(G, k)) key = k;
  }
  if (!key) return null;
  const druh = R.w({ maroder: 5, lupic: 3, ...(D >= 3.5 ? { vojak: 3 } : {}) } as Record<string, number>),
    n = druh === 'lupic' ? 4 : druh === 'vojak' ? 2 : 3,
    kraje = Object.keys(ODKUD).filter(k => k !== c.kraj),
    hod = Math.round(30 + (3 + FOES[druh].xp * 0.62) * n * silaD(D) * 1.4),
    r = odmena(hod * 0.6, '', 0).slice(0, 1);
  add(r, drobnost('trezor'));
  // z horšího místa si přinesli i lepší výbavu; jeden kus je odměna navíc
  add(r, mk(R.pick(VYBAVA[D >= 5 ? 1 : 0]), 1, 0, D >= 6 ? 3 : 2, 0, 3));
  const j: Job = {
    id: 'p' + Math.floor(R() * 1e9),
    k: 'parta',
    i: druh,
    n,
    h: 0,
    r,
    on: true,
    key,
    od: jmeno(c.kraj || 'stred', R.ch(0.55), R),
    kdo: ODKUD[R.pick(kraje)],
    hod,
    rub: Math.round(hod * 0.8),
    sil: D,
    do: dayN() + 9
  };
  // kdyby tu dřív někdo padl, noví jsou noví
  for (let i = 0; i < n; i++) delete c.dead[key + ':p' + i];
  delete c.dead[key];
  (c.board ||= []).push(j);
  c.presp = dayN() + 6 + R.int(0, 4);
  popisJob(G, j);
  return j;
}
/** Postaví je do bytu. Přišli z horšího místa, tak mají jeho sílu a v čele vůdce. */
export function postavPartu(G: Hra, j: Job, dej: (id: string, i: string) => void) {
  G.napor = j.sil;
  G.velitel = j.key + ':p0';
  try {
    for (let i = 0; i < j.n; i++) dej(G.koho(j.i as 'maroder', j.key! + 'p' + i, j.sil), 'p' + i);
  } finally {
    G.napor = G.velitel = undefined;
  }
}
// ——— kdo tu už vyhrál, toho znají ———
const ZNAJI = 10;
/** Ve městě, kde hráč často vyhrává, si na něj slabí netroufnou první. Dva ze tří: aby se občas někdo spletl. */
export const znajiTe = (c: City, uid: string, zdravi: number, moje: number) =>
  (c.vyh || 0) >= ZNAJI && zdravi < moje * 0.5 && hash(uid + 'zna') % 3 > 0;
/** Vyhraný boj ve městě. Vrátí true, když ho tu od téhle chvíle znají. */
export function vyhralTu(c: City): boolean {
  c.vyh = (c.vyh || 0) + 1;
  return c.vyh === ZNAJI && !!MESTO[c.id];
}
