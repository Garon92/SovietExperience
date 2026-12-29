// Život na palubě: ve vlaku se jí a pije samo a vagony dělají, co mají napsané. Stejně platí, když se jede po mapě.
import type { Hra } from './base';
import { S, clamp, dnes, it, pouzij, svetloZ, type St } from '../core/state';
import { audio } from '../audio/audio';
import { MUSTEK, nejV, soucetV, VAG, VAG_D, VAG_L, zacatek } from '../data/vagony';
import { VLAK_X, VLAK_Z } from '../world/souprava';
import { stupen } from '../data/tuning';
import type { Auto } from './obchod';
import { kolikDa, snezTise, snimSam } from './pouziti';
import { naVlaku, vlakJa } from './souprava';
import { druzinaPryc, druzinaSem } from './parta';
import { zrusUc } from './ucinky';

/** Pod kolik jídla a vody si hráč ve vlaku něco vezme, a kam až voda ze samovaru doplní. */
export const JIST = 45,
  PIT = 60;
/** Co je v nákladu k snědku: od nejlevnějšího, a teprve když tam nic není, tak z batohu. Zamčené, vzácné a syrové zůstane. */
export const kJidlu = (G: Hra): [St[], St][] =>
  [S.store, S.inv].flatMap(L =>
    L.filter(s => snimSam(G, s))
      .sort((a, b) => it(a).val / kolikDa(G, a, 'food') - it(b).val / kolikDa(G, b, 'food'))
      .map(s => [L, s] as [St[], St])
  );
/** Kolik jídla je ve vlaku po ruce, v bodech sytosti. */
const sytostiTu = (G: Hra) => kJidlu(G).reduce((a, [, s]) => a + kolikDa(G, s, 'food') * s.n, 0);
/** Uběhlo `d` minut ve vlaku. */
export function palubaKus(G: Hra, d: number, spi: boolean) {
  const a = vlakJa();
  if (!a) return;
  if (S.water < PIT) S.water = Math.min(100, PIT + 25);
  for (let i = 0; i < 12 && S.food < JIST; i++) {
    const q = kJidlu(G)[0];
    if (!q) break;
    snezTise(G, q[0], q[1]);
  }
  if (!spi) S.nrg = clamp(S.nrg + (nejV(a.vag, 'odp') * d) / 60, 0, 100);
  if (nejV(a.vag, 'proud') && svetloZ().i === 'baterie') S.light = Math.min(100, S.light + d / 2);
  spravVlak(a, d);
}
/** Dílna za jízdy i ve stanici: lokomotivy se pomalu spravují samy. */
function spravVlak(a: Auto, min: number) {
  const k = (soucetV(a.vag, 'oprava') * min) / 1440;
  if (!k) return;
  a.st = Math.min(100, a.st + k);
  for (const l of a.lok || []) l.st = Math.min(100, l.st + k);
}
/** Koupel v umývárně: jednou za den zahřeje, odpočine a vyžene rýmu. */
export function koupel(G: Hra) {
  const n = nejV(vlakJa()?.vag, 'koupel');
  if (!n || G.lock) return;
  if (dnes('koupel')) return void G.ui.toast('Voda se teprve ohřívá. Zítra bude zase horká', 'water');
  pouzij('koupel');
  G.lock = true;
  audio.sfx('steam', { vol: 0.7 });
  G.fade(() => {
    G.lock = false;
    G.pass(30, { rest: true });
    if (G.poSmrti()) return;
    S.warm = 100;
    S.nrg = clamp(S.nrg + n, 0, 100);
    zrusUc('nachlaz');
    G.ui.float(G.me.head, `odpočinek +${n}`, '#9fd6e8');
    G.ui.hud();
    G.save();
  });
}
/** Ve kterém vagonu hráč stojí; −1 je plošina vpředu. */
export const vagonTu = (G: Pick<Hra, 'me'>) => Math.floor((G.me.x - VLAK_X - MUSTEK) / (VAG_L + MUSTEK));
/** Přejde rovnou do vagonu i s partou: kvůli jedné věci nikdo nechce chodit celým vlakem. */
export function doVagonu(G: Hra, i: number): boolean {
  const n = vlakJa()?.vag?.length || 0;
  if (i < 0 || i >= n || G.lock || G.mode !== 'volno' || !G.floor || i === vagonTu(G)) return false;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.5 });
  G.fade(() => {
    G.lock = false;
    postavDo(G, i);
  });
  return true;
}
/** Kvůli čemu se do vagonu chodí: k tomu se hráč postaví. */
const HLAVNI = ['lekar', 'ponk', 'zbrojnice', 'vysilacka', 'vana', 'linka', 'sporak', 'nadrz_vuz', 'regal'];
/** Postaví hráče do vagonu na první volné místo u toho hlavního, co v něm je. */
export function postavDo(G: Hra, i: number) {
  if (!G.floor) return;
  const L = G.lvl,
    x0 = VLAK_X + zacatek(i),
    V = VAG[vlakJa()?.vag?.[i] || '']?.veci || [],
    h = V.find(v => HLAVNI.includes(v[0])),
    sx = h ? h[1] + 1 : 4.5,
    M: [number, number][] = [];
  for (let x = 0; x < VAG_L; x++) for (let z = 0; z < VAG_D; z++) M.push([x, z]);
  const p = M.sort((a, b) => Math.hypot(a[0] - sx, (a[1] - 2) * 2) - Math.hypot(b[0] - sx, (b[1] - 2) * 2)).find(
    ([x, z]) => L.free(x0 + x, VLAK_Z + z) && !G.units.some(u => u !== G.me && u.st !== 'mrtvy' && u.x === x0 + x && u.z === VLAK_Z + z && !u.crew)
  );
  if (!p) return;
  druzinaPryc(G as any);
  G.me.at(x0 + p[0], VLAK_Z + p[1], G.floor.y);
  G.me.face(x0 + p[0] + 1, VLAK_Z + p[1] + 1);
  druzinaSem(G as any);
  G.look2();
  G.e.snap(G.me.px, 0.6, G.me.pz);
}
/** Svítilna si bere proud z vlaku, baterku nevybíjí. */
export const proudTu = () => naVlaku() && nejV(vlakJa()?.vag, 'proud') > 0;
/** Odhad na `min` minut dopředu: co si hráč za tu dobu vezme. Mění `v` = jídlo, voda, teplo. */
export function palubaOdhad(G: Hra): (v: number[]) => void {
  if (!naVlaku()) return () => {};
  let zas = sytostiTu(G);
  return v => {
    if (v[1] < PIT) v[1] = PIT + 25;
    if (v[0] >= JIST || zas <= 0) return;
    const k = Math.min(zas, JIST + 5 - v[0]);
    v[0] += k;
    zas -= k;
  };
}
/** Nálada party za jeden den ve vlaku. */
const naladaVl = (a: Auto) => soucetV(a.vag, 'nalada') + (nejV(a.vag, 'odp') && stupen(a.up, 'kamna') > 2 ? 0.3 : 0);
const potes = (a: Auto) => {
  const n = naladaVl(a);
  if (n) for (const q of S.parta) q.mood = Math.min(3, q.mood + n);
};
/** Ráno ve vlaku: co ve skleníku dozrálo a jak se parta vyspala. */
export function ranoVeVlaku(get: (i: string, n?: number) => void) {
  const a = vlakJa();
  if (!a) return;
  const z = soucetV(a.vag, 'zel');
  if (z) {
    get('okurky', Math.ceil(z / 2));
    get('brambory', Math.floor(z / 2));
  }
  potes(a);
}
/** Dny, které vlak ujel po mapě: vagony za tu dobu udělaly totéž, co by udělaly s hráčem uvnitř. */
export function dnyVeVlaku(a: Auto, den: number, dej: (i: string, n: number) => void) {
  if (!a.vag?.length) return;
  spravVlak(a, den * 1440);
  const n = Math.floor(den),
    z = soucetV(a.vag, 'zel') * n;
  if (z) {
    dej('okurky', Math.ceil(z / 2));
    dej('brambory', Math.floor(z / 2));
  }
  for (let i = 0; i < n; i++) potes(a);
}
