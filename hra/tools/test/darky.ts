// Věci v ulici: každá ví, komu patří a co v ní je, ať se s ní udělá cokoliv. Přenesená vypadá stejně hned i po načtení.
import { over, konec, nova } from './svet';
import { S, add, has, mk } from '../../src/core/state';
import { VSECHNY } from '../../src/data/hlasy';
import { SMER } from '../../src/data/smery';
import { PROPS, propBox } from '../../src/world/props';
import { najdiMisto } from '../../src/world/pridane';
import { postav } from '../../src/game/svet';
import { darPod, postavDary } from '../../src/game/kulisy';
import { hl } from '../../src/game/hlasy';
import { polozU, uklidit, vratU, zbudeU, zvedniU } from '../../src/game/mojeulice';
import { CENA_RETEZU, povesRetez } from '../../src/game/retez';
import { cenaU } from '../../src/data/ulice';

const boxyU = (E: any, p: any) => {
  const q = propBox(p);
  return E.lvl.boxes.filter((b: any) => b.kind === p.k && b.x === q.x && b.z === q.z);
};
const skladem = () => S.store.reduce((a, s) => a + s.n, 0);

// ——— 1. dárky z cest: nikdy to není skříň, ať se přenesou, vrátí, nebo město postaví znovu ———
const DARKY = [
  ...VSECHNY.filter(v => v.dar?.[0]).map(v => [v.id, v.dar[0]]),
  ...Object.entries(SMER).flatMap(([id, s]: any) => (s.dar ? [['s:' + id, s.dar[0]]] : []))
];
let sBednou = 0;
for (const [id, k] of DARKY) {
  const { G } = nova('tula', 4242);
  hl().dary = [{ id } as any];
  G.bezDvora(() => postavDary(G.c, G.city));
  const E = G.city,
    najdi = (F = E) => F.props.find((p: any) => p.dar === id && !p.off);
  let p: any = najdi();
  over(p, `${id} (${k}): dárek stojí`);
  if (!p) continue;
  if ((PROPS as any)[k].box) sBednou++;
  over(!boxyU(E, p).length, `${id}: postavený dárek jde prohledat`);
  over(uklidit(p) === undefined || !uklidit(p)!.length, `${id}: dárek se rozebírá na díly`);
  for (let j = 0; j < 3; j++) {
    const byl = [p.x, p.z],
      v = zvedniU(G, p)!;
    over(!darPod(E, byl[0], byl[1]), `${id}: po zvednutí je pořád vidět popisek`);
    if (j === 1) vratU(G, v);
    else {
      const q = najdiMisto(E, k, p.x + 9, p.z + 7, { max: 60, ry: p.ry });
      if (!q) break;
      over(polozU(G, v, q[0], q[1], p.ry), `${id}: dárek se položí`);
    }
    p = najdi();
    over(p && !boxyU(E, p).length, `${id}: po ${j === 1 ? 'vrácení' : 'přenesení'} jde prohledat`);
    if (!p) break;
    over(darPod(E, p.x, p.z)?.id === id, `${id}: na novém místě se neví, co to je`);
    if (Math.hypot(byl[0] - p.x, byl[1] - p.z) > 14) over(!darPod(E, byl[0], byl[1]), `${id}: na starém místě zůstal popisek`);
  }
  if (!p) continue;
  const E2 = postav(G.c, true),
    p2 = najdi(E2);
  over(p2 && Math.hypot(p2.x - p.x, p2.z - p.z) < 1.6 && !boxyU(E2, p2).length, `${id}: po načtení stojí jinde nebo jde prohledat`);
  over(E2.props.filter((q: any) => q.dar === id).length === 1, `${id}: je tu dvakrát`);
}
over(DARKY.length > 40 && sBednou > 5, `dárků ${DARKY.length}, z toho se schránkou ${sBednou}`);

// ——— 2. co k domu přibylo samo a má schránku: vybraná zůstane vybraná, i když se přenese ———
let prenesenych = 0;
for (const m of ['vorkuta', 'tula', 'jakutsk', 'saratov']) {
  const { G } = nova(m, 4242);
  G.c.lidi = 260;
  G.city = postav(G.c, true);
  const E = G.city;
  for (const p0 of E.props.filter((p: any) => p.okl && !p.off && (PROPS as any)[p.k].box)) {
    let p: any = p0;
    const b = boxyU(E, p)[0];
    if (!b) continue;
    G.c.boxes[b.id] = [];
    const q = najdiMisto(E, p.k, p.x + 6, p.z + 6, { max: 60, ry: p.ry });
    if (!q) continue;
    polozU(G, zvedniU(G, p)!, q[0], q[1], p.ry);
    p = E.props.find((x: any) => x.okl === p0.okl && !x.off);
    const B = p ? boxyU(E, p) : [];
    over(B.length === 1 && G.c.boxes[B[0].id]?.length === 0, `${m}: ${p0.k} se přenesením zase naplnil`);
    over(E.lvl.boxes.filter((x: any) => x.kind === p0.k && x.id === b.id).length === 1, `${m}: po ${p0.k} zbyla schránka na starém místě`);
    const E2 = postav(G.c, true),
      p2: any = E2.props.find((x: any) => x.okl === p0.okl && !x.off),
      B2 = p2 ? boxyU(E2, p2) : [];
    over(B2.length === 1 && B2[0].id === b.id, `${m}: po načtení má ${p0.k} jinou schránku`);
    prenesenych++;
  }
}
over(prenesenych > 0, `přenesených se schránkou ${prenesenych}`);

// ——— 3. raketa s řetězem: úklid dvora ji rozebere stejně jako ruce, místo na nový se uvolní a jde to vzít zpátky ———
const MESTA = ['vorkuta', 'tula', 'jakutsk', 'saratov', 'bratsk', 'norilsk', 'kazan'];
for (const m of MESTA)
  for (const jak of ['uklid', 'zpet', 'zpetjiny']) {
    const { G } = nova(m, 4242),
      c = G.c,
      E = G.city,
      en = E.entries.find((e: any) => e.b === c.base.b && e.sec === c.base.sec).out;
    S.nrg = 100;
    Object.assign(G.view, { nepadej() {}, skacej() {} });
    (G.yard as any).y.m.push({ k: 'velin', x: 3, z: 3, r: 0, hp: 100 });
    const raketa = (dx: number) => {
      const q = najdiMisto(E, 'raketa', en[0] + dx, en[1] + 6, { max: 60 })!;
      for (const [i, n] of [...cenaU('raketa'), ...CENA_RETEZU]) add(S.store, mk(i, n));
      polozU(G, { k: 'raketa', seed: 1, novy: true } as any, q[0], q[1], 0);
      const p = E.props.filter((x: any) => x.k === 'raketa' && x.ul && !x.off).at(-1);
      return p;
    };
    const p = raketa(6),
      id = p.ul[6];
    over(povesRetez(G, p) && c.retez === id, `${m}: řetěz visí`);
    const ceka = zbudeU({ k: 'raketa', id } as any),
      pred = skladem(),
      zaz: any[] = [];
    over(JSON.stringify(uklidit(p)) === JSON.stringify(ceka), `${m}: dvůr slibuje ${JSON.stringify(uklidit(p))}, ruce ${JSON.stringify(ceka)}`);
    over(G.uklid([E.props.indexOf(p)], zaz), `${m}: uklidí se`);
    over(c.retez === undefined, `${m}: řetěz zmizel s raketou`);
    const dostal = skladem() - pred;
    over(dostal === ceka.reduce((a, q) => a + q[1], 0), `${m}: vrátilo se ${dostal}`);
    if (jak === 'uklid') {
      const n = raketa(-8);
      over(povesRetez(G, n) && c.retez === n.ul[6], `${m}: na novou raketu řetěz jde`);
      continue;
    }
    if (jak === 'zpetjiny') {
      const n = raketa(-8);
      over(povesRetez(G, n), `${m}: druhý řetěz visí`);
      const z = has(S.store, 'zarovka');
      over(G.neuklid(zaz[0]), `${m}: krok zpět`);
      over(
        c.retez === n.ul[6] && has(S.store, 'zarovka') === z,
        `${m}: visí jen jeden a materiál z druhého nezmizel (${has(S.store, 'zarovka')} z ${z})`
      );
      continue;
    }
    over(G.neuklid(zaz[0]), `${m}: krok zpět`);
    over(c.retez === id && skladem() === pred, `${m}: krok zpět vrátí i řetěz (${c.retez}) a materiál sedí (${skladem()} z ${pred})`);
    over(
      E.props.some((x: any) => x.k === 'raketa' && x.ul?.[6] === id && !x.off),
      `${m}: raketa zase stojí`
    );
  }
konec();
