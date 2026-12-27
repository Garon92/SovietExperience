// Kam v podzemí ukazuje značka, tam se dá dojít a zase zpátky: před zapnutím proudu, po něm i po odčerpání vody.
import { Game } from '../../src/game/game';
import { postav, seminko } from '../../src/game/svet';
import { silaM } from '../../src/game/sila';
import { velikost } from '../../src/game/mesto';
import { mistoU } from '../../src/game/podzemi';
import { POV } from '../../src/data/postava';
import { semeno } from '../../src/data/mista';
import { MESTO } from '../../src/data/cities';
import { KRAJ } from '../../src/data/kraje';
import { mestaP } from '../../src/data/podzemi';
import { Floor } from '../../src/world/interior';
import { setS, newSave } from '../../src/core/state';
type P = [number, number];
let zle = 0,
  cest = 0;
const chyba = (t: string) => ++zle < 20 && console.log('CHYBA ' + t);
for (const svet of (process.env.SVETY || '123458').split(',').map(Number)) {
  setS(null as any);
  semeno(svet);
  const k = KRAJ.sever,
    start = Game.fresh(k.start, svet, 1, k.biome as any, { kraj: k.id, vel: velikost(MESTO[k.start] as any), prvni: true } as any);
  newSave({ cls: 'hornik', name: 'Z', zena: false, tvar: {}, rod: k.id, str: [], a: { ...(POV as any).hornik.a } } as any, svet, k.start, start);
  for (const id of mestaP()) {
    const m = MESTO[id] as any,
      c = Game.fresh(id, seminko(id), silaM(id), KRAJ[m.kraj].biome as any, { kraj: m.kraj, vel: velikost(m) } as any),
      E = postav(c, false),
      pz = c.pz as any;
    if (!pz) {
      chyba(`${svet}/${id}: chybí podzemí`);
      continue;
    }
    for (const [f, sv, vo] of [
      [0, 0, 0],
      [-1, 0, 0],
      [-2, 0, 0],
      [-2, 1, 0],
      [-2, 1, 1]
    ]) {
      // prettier-ignore
      const F = new Floor(E.blds[pz.b], pz.sec, f, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj, pz: { ...pz, sv, vo } } as any) as any,
        jde = (a?: P | null, b?: P | null) => !!a && !!b && F.lvl.free(...a) && F.lvl.free(...b) && F.lvl.mine(() => F.lvl.path(a, b, { shut: true })) != null,
        obe = (a: P, b: P | null, co: string) => {
          cest++;
          if (!jde(a, b) || !jde(b, a)) chyba(`${svet}/${id} patro ${f}, proud ${sv}, odčerpáno ${vo}: ${co} ${a} ↔ ${b}`);
        };
      for (const d of F.lvl.doors) F.setDoor(d, false);
      if (f > -2) obe(f ? F.up?.at : F.exit?.[1], F.down?.at, 'schody');
      else {
        for (const k of ['z0', 'z1', 'z2', sv ? (vo ? 'srdce' : 'cerp') : 'stroj']) obe(F.up?.at, mistoU(F, k), k);
        if (!vo && jde(F.up?.at, mistoU(F, 'srdce'))) chyba(`${svet}/${id}: do zatopené části se dá dojít`);
      }
      F.dispose();
    }
  }
}
console.log(zle ? `chyb: ${zle}` : `ke všem značkám v podzemí se dá dojít: ${cest} cest tam a zpět`);
if (zle) process.exitCode = 1;
