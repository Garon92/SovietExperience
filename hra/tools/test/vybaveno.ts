// Verze 2.33.0: obchod se pozná podle cedule, Kaspik se nepřechází suchou nohou, sklizeň ve vlaku sedí a zbraně jdou prohodit.
import { auto, konec, nova, over, pocet } from './svet';
import { S, mk, mistoZbrani, prohodZbrane } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { Floor } from '../../src/world/interior';
import { NAPISY } from '../../src/world/zarizeni-verejne';
import { DEF_OBCHOD } from '../../src/world/props-obchod';
import { PROPS } from '../../src/world/props';
import { kmM, planCesty, poSouse } from '../../src/game/doprava';
import { coVeSkleniku, poSnidani, prepravka, sklizenVeVlaku, uroda } from '../../src/game/paluba';
import { ITEMS } from '../../src/data/items';
import { VLAK } from '../../src/data/mista';
import { VAGONY } from '../../src/data/vagony';

// ——— obchod, pošta a radnice podle cedule ———
const POZNAT: Record<string, string[]> = {
    МОЛОКО: ['prepravky', 'konve_mleko'],
    ХЛЕБ: ['regal_chleb', 'okno_vydej', 'pytle'],
    ГАСТРОНОМ: ['haky_uzenin', 'konve_mleko', 'vitrina_zamek'],
    ТОВАРЫ: ['kartony', 'vitrina_zamek'],
    ПОЧТА: ['trideni', 'pytle_posta', 'vozik_posta'],
    ГОРСОВЕТ: ['plan_ulic', 'otisky_zed', 'skrin_listky']
  },
  bylo: Record<string, number> = {};
nova('vorkuta', 4242);
S.t = 18 * 1440 + 720;
over(
  Object.keys(NAPISY).every(k => POZNAT[k]),
  `nová cedule bez zkoušky: ${Object.keys(NAPISY)}`
);
CITIES.forEach((m, i) => {
  if (i % 3) return;
  const E = postav(nove(m.id), false);
  for (const b of E.blds) {
    const P = POZNAT[b.name || ''];
    if (!P || (bylo[b.name!] || 0) > 45) continue;
    bylo[b.name!] = (bylo[b.name!] || 0) + 1;
    const K = new Set<string>();
    for (let f = 0; f < Math.min(3, b.floors); f++) {
      let F: Floor;
      try {
        F = new Floor(b, 0, f, b.seed + f, { kraj: m.kraj } as any);
      } catch (e) {
        over(false, `${m.cs} ${b.name}/${f}: ${String(e).slice(0, 80)}`);
        continue;
      }
      for (const p of F.puts) {
        K.add(p.k);
        const d = (DEF_OBCHOD as any)[p.k];
        if (d && d.h > 1.6) over(Math.sin(p.ry) + Math.cos(p.ry) > 0, `${m.cs} ${b.name}/${f}: ${p.k} je zády k hráči`);
      }
    }
    over(P.filter(k => K.has(k)).length >= 2, `${m.cs}: ${b.name} se zevnitř nepozná (${P.filter(k => K.has(k))})`);
  }
});
for (const k in POZNAT) over(bylo[k] > 8, `${k}: jen ${bylo[k] || 0} k měření`);
for (const k in DEF_OBCHOD) over(PROPS[k as keyof typeof PROPS], `${k} není mezi věcmi`);
// ——— přes Kaspické moře se jede přívozem ———
let plaveb = 0;
{
  const { G } = nova('baku', 4242),
    Z = ['baku', 'tbilisi', 'machackala', 'sumgait'].filter(id => CITIES.some(c => c.id === id)),
    V = CITIES.filter(c => c.kraj === 'asie' || c.kraj === 'stredniasie' || /krasnovodsk|aschabad|nebit|cardzou|mary/.test(c.id)).map(c => c.id);
  over(V.includes('krasnovodsk'), 'Krasnovodsk na mapě chybí');
  for (const a of Z)
    for (const b of V)
      for (const [x, y] of [
        [a, b],
        [b, a]
      ]) {
        const s = poSouse(x, y);
        over(s.km >= 0 && Number.isFinite(s.km) && Number.isFinite(s.voda), `${x} → ${y}: cesta nemá délku`);
        over(s.km + s.voda >= (kmM(x, y) / 1.12) * 0.98, `${x} → ${y}: ${s.km} + ${s.voda} km je kratší než vzdušnou čarou`);
        if (s.voda) {
          plaveb++;
          over(s.L?.includes('baku') && s.L.includes('krasnovodsk'), `${x} → ${y}: plaví se mimo přístavy`);
        }
      }
  const s = poSouse('baku', 'krasnovodsk');
  over(s.voda > 150 && s.km < 40, `Baku → Krasnovodsk: ${s.km} km po zemi a ${s.voda} po vodě`);
  S.auta = [auto('uaz', 'u', 'baku')] as any;
  S.store = [mk('kanystr', 60), mk('chleb', 200)];
  S.cities.krasnovodsk ||= nove('krasnovodsk');
  const p = planCesty(G, 'krasnovodsk', (S.auta as any)[0], 'baku', false),
    q = planCesty(G, 'krasnovodsk', null, 'baku', false);
  over((p.voda || 0) > 150 && (q.voda || 0) > 150, `plán do Krasnovodsku jede po vodě ${p.voda} a pěšky ${q.voda} km`);
  over(!p.pal, `na palubě pálí auto dál: ${p.pal}`);
  // z Tbilisi do Krasnovodsku shoří tolik co do Baku
  const [a, b] = ['krasnovodsk', 'baku'].map(kam => planCesty(G, kam, (S.auta as any)[0], 'tbilisi', false));
  over(a.voda && a.pal && b.pal && Math.abs(a.pal[1] - b.pal[1]) <= 1, `palivo přes moře ${a.pal}, k přístavu ${b.pal}`);
  over(a.den > b.den + 0.4, `plavba nic netrvá: ${a.den} a ${b.den} dne`);
}
over(plaveb > 10, `málo plaveb: ${plaveb}`);
// ——— skleník ve vlaku: snědené a naložené je dohromady to, co dozrálo ———
for (let n = 0; n <= 3; n++)
  for (const zere of [0, 1, 3, 99]) {
    const { G } = nova('vorkuta', 4242);
    void G;
    const a = auto('vlak', 'vt', 'vorkuta', { vag: ['sluzba', ...Array(n).fill('sklenik')] });
    S.auta = [a] as any;
    S.vlak = { a: 'vt', x: 0 } as any;
    S.city = 'vorkuta' + VLAK;
    a.nak = S.store;
    S.t = 20 * 1440 + 400;
    const zrale = uroda(a).reduce((x, q) => x + q[1], 0),
      N: string[] = [],
      b = sklizenVeVlaku(N, (i, k = 1) => void S.store.push(mk(i, k)));
    over(S.store.reduce((x, s) => x + s.n, 0) === zrale, `${n} skleníků: dozrálo ${zrale}, naložilo se ${S.store.reduce((x, s) => x + s.n, 0)}`);
    let snedl = 0;
    for (const s of S.store) {
      const k = Math.min(zere, s.n);
      ((s.n -= k), (snedl += k));
    }
    S.store = a.nak = S.store.filter(s => s.n > 0);
    poSnidani(b);
    const C = S.vlak!.uroda?.c || [];
    over(
      C.reduce((x, q) => x + q[1], 0) === snedl && C.reduce((x, q) => x + q[2], 0) === zrale - snedl,
      `${n} skleníků, snědlo se ${snedl}: přepravka píše ${JSON.stringify(C)}`
    );
    over(!!prepravka() === zrale > 0, `${n} skleníků: přepravka ${prepravka() ? 'stojí' : 'chybí'}`);
    if (zrale)
      over(
        coVeSkleniku().includes('K snídani') === snedl > 0 && coVeSkleniku().includes('Do nákladu') === zrale > snedl,
        `přepravka: ${coVeSkleniku()}`
      );
    S.t += 8 * 60;
    over(!prepravka(), 'přepravka stojí i odpoledne');
  }
over(Object.keys(VAGONY).length > 5, 'vagony chybí');
// ——— dvě zbraně: prohození nic neztratí a druhá zbraň má svoje místo ———
{
  nova('vorkuta', 4242);
  const Z = ['sekera', 'nuz', 'puska', 'pistole', 'palice', ''].filter(i => !i || ITEMS[i]);
  over(Z.length > 4, `málo zbraní: ${Z}`);
  for (const a of Z)
    for (const b of Z)
      for (const kam of ['zbran', 'zbran2'] as const) {
        S.eq = {} as any;
        if (a) S.eq.zbran = mk(a, 1);
        if (b) S.eq.zbran2 = mk(b, 1);
        const pred = [S.eq.zbran, S.eq.zbran2];
        prohodZbrane(kam);
        over(S.eq.zbran === pred[1] && S.eq.zbran2 === pred[0] && S.hold === kam, `prohození ${a || 'nic'} a ${b || 'nic'} něco ztratilo`);
        if (!a || !b) over(!S.eq[mistoZbrani(mk('sekera', 1))], `nová zbraň jde na obsazené místo (${a}|${b})`);
      }
}
void pocet;
console.log(`obchodů ${Object.values(bylo).reduce((a, b) => a + b, 0)}, plaveb ${plaveb}`);
konec();
