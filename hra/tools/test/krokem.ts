// Nejblíž je to, kam je to nejmíň kroků. A dům je na plánu i v bublině tak vysoký, kam až v tom vchodě vedou schody.
import { S } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { nove } from '../../src/game/cestuj';
import { postav } from '../../src/game/svet';
import { krokyNa } from '../../src/game/venku';
import { kamUkol } from '../../src/ui/kam';
import { kusyD, vyskaD } from '../../src/ui/plan-cil';
import * as M from '../../src/game/misto';
import { konec, nova, over } from './svet';

// ═════════ Nejblíž vede k nejbližšímu vchodu krokem ═════════
let meril = 0,
  jinak = 0;
for (const id of ['vorkuta', 'pskov', 'kalinin', 'tbilisi', 'saratov', 'jaroslavl', 'kursk', 'novgorod'].filter(m => MESTO[m])) {
  const { G } = nova(id, 777),
    L = G.city.lvl,
    ui: any = { G, close() {}, map() {}, vejdi() {}, cur: '' };
  for (let z = 6; z < L.h - 6; z += 21)
    for (let x = 6; x < L.w - 6; x += 21) {
      if (!L.free(x, z)) continue;
      Object.assign(G.me, { x, z, px: x + 0.5, pz: z + 0.5 });
      const na = krokyNa(G),
        cesta = (p: [number, number]) => L.mine(() => L.path([x, z], p, { near: false, shut: true }))?.length ?? -1,
        cile: [number, number][] = [];
      // kam by to hráče poslalo, se pozná z toho, kam vyrazí
      G.act = (T: [number, number]) => void cile.push(T);
      const k: any = kamUkol(ui, 'vchod');
      if (!k || k.ic !== 'door') continue;
      k.f();
      const V = G.city.entries.filter((e: any) => !(e.b === G.c.base.b && e.sec === G.c.base.sec)),
        T = cile[0];
      if (!T) continue;
      const sel = V.find((e: any) => Math.abs(e.out[0] - T[0]) + Math.abs(e.out[1] - T[1]) <= 1);
      if (!sel) continue;
      meril++;
      const kroku = na(sel.out);
      over(kroku >= 0, `${id} z ${x},${z}: poslalo by ho to tam, kam se nedojde`);
      // vchod, který hra nenabízí, může být blíž: mezi stejně dobrými (bytovými) ale žádný
      const byt = V.filter((e: any) => G.city.blds[e.b].kind === G.city.blds[sel.b].kind && na(e.out) >= 0),
        nej = Math.min(...byt.map((e: any) => na(e.out)));
      over(kroku <= nej, `${id} z ${x},${z}: poslalo by ho to ${kroku} kroků, nejblíž je to ${nej}`);
      over(kroku === cesta(sel.out), `${id} z ${x},${z}: napočítáno ${kroku} kroků, cesta jich má ${cesta(sel.out)}`);
      const vzd = [...byt].sort((a: any, b: any) => Math.hypot(a.out[0] - x, a.out[1] - z) - Math.hypot(b.out[0] - x, b.out[1] - z))[0] as any;
      if (na(vzd.out) > kroku) jinak++;
    }
}
over(meril > 60 && jinak > 3, `změřeno ${meril} míst, vzdušnou čarou by to dopadlo jinak u ${jinak}`);

// ═════════ pobořené křídlo ═════════
nova('vorkuta', 777);
let zbor = 0;
for (const id of Object.keys(MESTO)) {
  const C = postav((S.cities[id] ||= nove(id)), false);
  for (const b of C.blds) {
    const K = kusyD(b);
    if (!b.top?.some(t => t != null && t < b.floors)) {
      over(K.length === 1 && K[0].h === vyskaD(b), `${id} č. ${b.no}: celý dům je rozdělený`);
      continue;
    }
    if (b.vyska) continue;
    zbor++;
    over(K.length === b.tpl.length, `${id} č. ${b.no}: ${K.length} kusů na ${b.tpl.length} vchodů`);
    for (const q of K)
      over(
        q.h === (b.top[q.sec] ?? b.floors) * 2.8,
        `${id} č. ${b.no}, vchod ${q.sec + 1}: na plánu ${q.h / 2.8} pater, schody vedou do ${b.top[q.sec] ?? b.floors}`
      );
    const plocha = K.reduce((a, q) => a + q.w * q.d, 0);
    over(Math.abs(plocha - b.L * b.D) < 0.01, `${id} č. ${b.no}: kusy pokryjí ${plocha} z ${b.L * b.D}`);
  }
}
over(zbor > 5, `pobořených domů jen ${zbor}`);
void M;
konec();
