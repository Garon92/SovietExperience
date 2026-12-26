// Plynulost: počítač chvíli nestíhá, pak zase stíhá, nebo stíhá jen tak tak. Obraz má ubrat, vrátit se zpátky a neskákat sem a tam.
import { DNO, Hlidac } from '../../src/render/hlidac';
const chyby: string[] = [];
/** Obraz, který trvá podle ostrosti a kvality; zatez(t) = kolikrát je počítač pomalejší v t vteřinách. */
function beh(vterin: number, zaklad: number, zatez: (t: number) => number, o: { q?: number; userQ?: boolean } = {}, nejmin = 0) {
  let zmen = 0;
  const e = {
      res: 1,
      q: o.q ?? 2,
      userQ: !!o.userQ,
      setRes(r: number) {
        e.res = Math.min(1, Math.max(DNO, r));
        zmen++;
      },
      setQ(q: number) {
        e.q = q;
        zmen++;
      }
    },
    h = new Hlidac(e as any),
    L: { t: number; res: number; q: number; zmen: number }[] = [];
  let t = 0,
    d = 0;
  while (t < vterin) {
    // kreslení ostrosti a kvality, obrazovka jede po šedesátinách
    const ms = zaklad * (0.35 + 0.65 * e.res * e.res) * [0.45, 0.72, 1][e.q] * zatez(t),
      od = Math.max(nejmin, Math.max(1, Math.ceil(ms / 16.67 - 0.02)) * 16.67) / 1000;
    t += od;
    h.snimek(od);
    if (t >= d) (L.push({ t, res: +e.res.toFixed(2), q: e.q, zmen }), (d += 10));
  }
  return { e, L, zmen };
}
const ok = (co: string, plati: boolean, info = '') => {
  console.log((plati ? '  ok    ' : '  CHYBA ') + co, info);
  if (!plati) chyby.push(co);
};
let r = beh(3600, 12, () => 1);
ok('rychlý počítač: obraz se ani nehne', !r.zmen, `změn ${r.zmen}`);
r = beh(900, 12, t => (t > 60 && t < 180 ? 6 : 1));
ok(
  'dvě minuty vedle něco běželo: obraz ubral',
  r.L.some(x => x.res < DNO + 0.01 && x.q < 2)
);
const zpet = r.L.find(x => x.t > 180 && x.res > 0.99 && x.q === 2)?.t || 1e9;
ok('a pak se celý vrátil do čtyř minut', zpet < 420, `za ${Math.round(zpet - 180)} s`);
r = beh(3600, 17.6, () => 1);
ok(
  'stíhá jen o stupeň měkčí obraz: za hodinu nejvýš osm pokusů o ostřejší',
  r.zmen <= 17,
  `změn ${r.zmen}, ostrost ${r.e.res.toFixed(2)}, kvalita ${r.e.q}`
);
r = beh(3600, 60, () => 1);
ok('pomalá grafika: skončí na nižší kvalitě a drží ji', r.e.q < 2 && r.zmen <= 24, `změn ${r.zmen}, ostrost ${r.e.res.toFixed(2)}, kvalita ${r.e.q}`);
r = beh(3600, 14, t => (Math.floor(t / 90) % 2 ? 1.6 : 1));
ok('náročné náměstí a klidná ulice se střídají po minutě a půl', r.zmen <= 40, `změn ${r.zmen}`);
r = beh(1200, 60, t => (t < 400 ? 1 : 0.15), { userQ: true });
ok('kvalitu, kterou si hráč vybral, hlídač nemění', r.L.every(x => x.q === 2) && r.e.res > 0.99, `ostrost ${r.e.res.toFixed(2)}`);
r = beh(1800, 12, () => 1, {}, 33.3);
ok(
  'úspora baterie drží třicet snímků: ubírání nepomůže, tak se obraz vrátí',
  r.L.filter(x => x.res > 0.99 && x.q === 2).length > r.L.length * 0.9,
  `změn ${r.zmen}`
);
r = beh(900, 12, t => (t % 1.1 < 0.03 ? 5 : 1));
ok('škobrtnutí jednou za vteřinu obraz nekazí', !r.zmen, `změn ${r.zmen}`);
if (chyby.length) {
  console.error('plynulost: ' + chyby.length + ' chyb');
  process.exit(1);
}
console.log('plynulost v pořádku');
