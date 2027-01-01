// Fronta před krámem: ať se krám otočí kamkoli, lidé stojí venku na volných místech, nikdo ve zdi ani v suti, jeden za druhým.
// Kde se k pultu nedá dostat, tam krám postavit nejde, a když před něj později přibyde stroj, řada se stočí nebo zkrátí.
import { KRAMY } from '../../src/data/kram';
import { PROPS, propBox, type PropKind } from '../../src/world/props';
import { smiU } from '../../src/game/mojeulice';
import * as K from '../../src/game/kram';
import { konec, nova, over } from './svet';

const STRANY = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
let zatocene = 0,
  rovne = 0,
  nejde = 0;
for (const [mesto, seed] of [
  ['vorkuta', 4242],
  ['saratov', 171995],
  ['jakutsk', 777]
] as const) {
  const { G } = nova(mesto, seed),
    E = G.city,
    L = E.lvl,
    en = E.entries.find((e: any) => e.b === G.c.base.b && e.sec === G.c.base.sec).out;
  for (const l of [1, 2, 3] as const)
    for (const ry of STRANY) {
      const d = PROPS[KRAMY[l - 1].k as PropKind],
        [w, h] = Math.abs(Math.round(Math.sin(ry))) ? [d.d, d.w] : [d.w, d.d];
      for (let x = Math.max(4, en[0] - 30); x < Math.min(E.w - 8, en[0] + 30); x += 2)
        for (let z = Math.max(4, en[1] - 30); z < Math.min(E.h - 8, en[1] + 30); z += 2) {
          const k = { p: [x + w / 2, z + h / 2, ry] as [number, number, number], l };
          if (smiU(G, KRAMY[l - 1].k as PropKind, k.p[0], k.p[1], ry)) continue;
          const jak = `${mesto} ${l} @ ${k.p.map(v => v.toFixed(1))}: `,
            R = K.rada(E, k, 4),
            o = propBox({ k: KRAMY[l - 1].k, x: k.p[0], z: k.p[1], ry } as any);
          if (K.neLide(E, k)) {
            nejde++;
            // u pultu je volno a kolem taky: pak se tam fronta vejít musí
            const [a, b] = K.predPult(k as any),
              okoli = [-2, -1, 0, 1, 2]
                .flatMap(i => [-2, -1, 0, 1, 2].map(j => [Math.floor(a) + i, Math.floor(b) + j]))
                .filter(q => !(q[0] >= o.x && q[0] < o.x + o.w && q[1] >= o.z && q[1] < o.z + o.h));
            over(!okoli.every(q => L.free(q[0], q[1])), jak + 'kolem pultu je volno, a krám tam stát nesmí');
            over(R.length < 3, jak + 'místo tam je, ale krám stát nesmí');
            continue;
          }
          over(R.length >= 3, jak + `ve frontě stojí ${R.length}`);
          const pred = K.predPult(k as any);
          over(Math.hypot(R[0][0] - pred[0], R[0][1] - pred[1]) < 0.01, jak + 'první nestojí u pultu');
          R.forEach(([a, b], i) => {
            const [i0, j0] = [Math.floor(a), Math.floor(b)];
            over(L.free(i0, j0) && !(i0 >= o.x && i0 < o.x + o.w && j0 >= o.z && j0 < o.z + o.h), jak + `${i + 1}. stojí v překážce`);
            if (!i) return;
            const v = Math.hypot(a - R[i - 1][0], b - R[i - 1][1]);
            over(v > 0.8 && v < 1.5, jak + `${i + 1}. je od předchozího ${v.toFixed(2)} m`);
            over(!!L.path([Math.floor(R[i - 1][0]), Math.floor(R[i - 1][1])], [i0, j0], { max: 60 }), jak + `k ${i + 1}. se nedá dojít`);
          });
          const rovna = R.every((q, i) => Math.hypot(q[0] - K.predPult(k as any, i)[0], q[1] - K.predPult(k as any, i)[1]) < 0.01);
          rovna ? rovne++ : zatocene++;
          // kde před krámem nic není, tam fronta vede rovně jako dřív
          const volno = [0, 1, 2, 3].every(i => {
            const [a, b] = K.predPult(k as any, i);
            return [-0.6, 0, 0.6].every(u => [-0.6, 0, 0.6].every(v => L.free(Math.floor(a + u), Math.floor(b + v)) || (i === 0 && !L.free(0, 0))));
          });
          if (volno) over(rovna, jak + 'na volném místě se fronta kroutí');
        }
    }
}
over(rovne > 200 && zatocene > 20 && nejde > 5, `vzorek: rovně ${rovne}, zatočené ${zatocene}, nejde ${nejde}`);
console.log(`rovně ${rovne}, zatočené ${zatocene}, nejde ${nejde}`);

// stroj, který přibyl před otevřeným krámem: řada se mu vyhne, a když ho obestaví ze všech stran, zkrátí se
{
  const { G } = nova('vorkuta', 4242),
    E = G.city,
    p = K.mistoKramu(G, 1)!,
    k = { p: [p[0], p[1], 0] as [number, number, number], l: 1 as const },
    L = E.lvl,
    bylo = K.rada(E, k, 4);
  over(bylo.length === 4, `na místě od hry se vejde ${bylo.length}`);
  const [a, b] = bylo[1].map(Math.floor);
  L.solid[L.i(a, b)] = 1;
  const R = K.rada(E, k, 4);
  over(R.length === 4 && R.every(q => Math.floor(q[0]) !== a || Math.floor(q[1]) !== b), `po postavení stroje ${R.length}`);
  const [c, d] = bylo[0].map(Math.floor);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i || j) L.solid[L.i(c + i, d + j)] = 1;
  over(K.rada(E, k, 4).length <= 1, 'obestavěný pult má pořád frontu');
}
konec();
