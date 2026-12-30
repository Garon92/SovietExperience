// Město si pamatuje, co v něm hráč udělal: po úkolu se rozsvítí okno, vyšlape cestička a ve dne u dveří někdo stojí.
import { S } from '../../src/core/state';
import { Game } from '../../src/game/game';
import { rozestav } from '../../src/game/ulice';
import { znamyVe } from '../../src/game/oziveni';
import { postav } from '../../src/game/svet';
import { jeByty } from '../../src/world/domy';
import { konec, nova, over } from './svet';
const je = (t: string, a: unknown, b: unknown) => over(a === b, `${t} (${a}, má být ${b})`);

const den = (n: number, h = 11) => (S.t = 1440 * n + h * 60);
function mesto(id: string, seed: number) {
  const { G, zpravy } = nova(id, seed),
    P = Game.prototype as any;
  Object.assign(G, { svetloBytu: P.svetloBytu, occ: P.occ, lit: () => 0, save: () => 0 });
  G.ui.hud = () => 0;
  G.npc = (n: any, p: any, L: any[]) => {
    const u: any = { id: n.id, npc: n, x: p[0], z: p[1], path: [], a: { setLook: () => 0 }, goto: () => 0, st: 'klid' };
    L.push(u);
    return u;
  };
  G.foe = (k: string, id: string, p: any, L: any[]) => {
    const u: any = { id, k, side: 'zly', x: p[0], z: p[1], path: [], st: 'klid' };
    L.push(u);
    return u;
  };
  G.koho = (k: string) => k;
  const trh = G.city.spots.find((s: any) => s.t === 'trh') || { x: G.city.w >> 1, z: G.city.h >> 1 };
  Object.assign(G.me, { x: trh.x, z: trh.z, px: trh.x, pz: trh.z });
  return { G, zpravy };
}
let oken = 0,
  uDveri = 0,
  cest = 0;
for (const [id, seed] of [
  ['saratov', 11],
  ['vorkuta', 12],
  ['omsk', 13],
  ['tallinn', 14],
  ['taskent', 15]
] as const) {
  const { G, zpravy } = mesto(id, seed),
    c = G.c;
  den(20);
  const pred = (G.city.cesty || []).length;
  for (let i = 0; i < 5; i++) {
    const j = { id: 'z' + i, k: ['zabij', 'byt', 'parta'][i % 3], i: 'lupic', n: 1, h: 1, r: [], on: true } as any;
    c.board = [j];
    G.jobHave = () => 1;
    G.jobDone(j);
  }
  je(`${id}: po pěti úkolech`, (c.dobro || []).length >= 4, true);
  je(`${id}: poprvé se to řekne, podruhé už ne`, zpravy.filter((t: string) => t.startsWith('Večer se tu někde rozsvítí')).length, 1);
  for (const [k] of c.dobro || []) {
    const [b, s, f, n] = k.split('/').map(Number);
    je(`${id} ${k}: v okně se svítí`, G.svetloBytu(b, s, f, n) != null, true);
    je(`${id} ${k}: bydlí tam lidé`, G.occ(b, s, f, n), 'lide');
    je(`${id} ${k}: je to byt a není hráčův`, jeByty(G.city.blds[b]) && !c.own.includes(k), true);
    oken++;
  }
  je(`${id}: každý úkol jiný vchod`, new Set((c.dobro || []).map((q: any) => q[0].split('/').slice(0, 2).join('/'))).size, c.dobro?.length);
  // den po pomoci u dveří někdo stojí a má co říct; v noci tam není nikdo
  den(21);
  G.street = [];
  rozestav(G);
  const V = G.street.filter((u: any) => u.id.startsWith('dk:'));
  je(`${id}: ve dne u dveří někdo je`, V.length > 0, true);
  uDveri += V.length;
  for (const u of V) {
    const e = G.city.entries.find((q: any) => 'dk:' + q.b + '/' + q.sec === u.id);
    je(`${id}: stojí u svých dveří a mluví`, !!u.npc.line && Math.hypot(e.out[0] - u.x, e.out[1] - u.z) < 6, true);
  }
  den(21, 23);
  G.street = [];
  rozestav(G);
  je(`${id}: v noci nikdo nevyčkává`, G.street.filter((u: any) => /^(dk:|ck|zk)/.test(u.id)).length, 0);
  // cestička přibude, až se město postaví znovu
  const E = postav(c, false);
  cest += (E.cesty || []).length - pred;
  je(`${id}: ke dveřím vede cestička`, (E.cesty || []).length > pred, true);
}
// čím víc pomoci, tím míň zlých venku
{
  const kolik = (dobra: number) => {
    const { G } = mesto('saratov', 77);
    G.c.dobro = Array.from({ length: dobra }, (_, i) => ['9999/0/0/' + i, 'sezen', 5]);
    let zle = 0,
      lide = 0;
    for (let d = 20; d < 80; d++) {
      den(d);
      G.street = [];
      rozestav(G);
      zle += G.street.filter((u: any) => u.side === 'zly').length;
      lide += G.street.filter((u: any) => u.npc).length;
    }
    return [zle, lide, znamyVe(G.c)];
  };
  const [z0, l0] = kolik(0),
    [z1, l1, zn] = kolik(12);
  je('známost nepřeteče', zn, 1);
  je(`zlých ubude (${z0} → ${z1})`, z1 < z0 * 0.92, true);
  je(`lidí přibude (${l0} → ${l1})`, l1 > l0, true);
}
// úkolů může být víc, než si město pamatuje
{
  const { G } = mesto('omsk', 13);
  den(20);
  for (let i = 0; i < 30; i++) {
    G.c.board = [];
    G.jobHave = () => 1;
    G.jobDone({ id: 'q' + i, k: 'zabij', i: 'lupic', n: 1, h: 1, r: [], on: true });
  }
  je('paměť má strop', G.c.dobro.length <= 14, true);
}
console.log(`oken ${oken}, lidí u dveří ${uDveri}, cestiček ${cest}`);
konec();
