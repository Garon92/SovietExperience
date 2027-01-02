// Co hráč dal, to se počítá: výbava parťáka na výpravě, dárek podle toho, jak to dopadlo, a jeho místo před domem.
import { over, konec, nova, osoba } from './svet';
import { S, mk } from '../../src/core/state';
import { nebezpeci, VYPRAVY, type TypV } from '../../src/game/vyprava';
import { darHlasu, uzavri } from '../../src/game/hlasy';
import { radkyDaru, vynosDaru } from '../../src/game/dary';
import { DAR_PODLE, VEL } from '../../src/data/hlasy';
import { postav } from '../../src/game/svet';
import { PROPS } from '../../src/world/props';
import * as U from '../../src/game/mojeulice';

{
  const { G } = nova('vorkuta', 11);
  const q = osoba(G, 1, { lvl: 3 });
  const s = (zbran?: string, up?: any, zbytek: any = {}) => {
    q.eq = { ...(zbran && { zbran: { ...mk(zbran, 1), ...up } }), ...zbytek } as any;
  };
  for (const t of Object.keys(VYPRAVY) as TypV[]) {
    const r = (...a: Parameters<typeof s>) => (s(...a), nebezpeci(G.c, t, [q]));
    const nic = r(),
      nuz = r('nuz'),
      sam = r('samopal'),
      vse = r('samopal', {}, { vesta: mk('pancir', 1), hlava: mk('helma', 1) });
    over(nuz < nic, `${t}: nůž pomůže (${nic} → ${nuz})`);
    over(sam < nuz, `${t}: samopal pomůže víc než nůž (${nuz} → ${sam})`);
    over(vse < sam, `${t}: pancíř pomůže taky (${sam} → ${vse})`);
    over(nebezpeci(G.c, t, [q], true) === nic, `${t}: bez výbavy to vyjde stejně jako s holýma rukama`);
  }
}
// komu strom nedali, tomu doma nevyroste; kompoty posílá jinak
{
  const { G } = nova('vorkuta', 11);
  const id = 'kazach4';
  for (const [i, o] of (VEL[id].o || []).entries())
    for (const ok of [1, 0] as const) {
      if (!ok && !o.no) continue;
      S.hl = { ...S.hl!, h: {}, dary: [], jak: {}, dal: {}, po: undefined } as any;
      (S.hl as any).L = [{ id, sl: 'dal' }];
      uzavri(G, id, 1, [i, ok]);
      const d = darHlasu(id)!;
      over((d[0] === 'jablon') === !!ok, `volba ${i}/${ok}: doma ${d[0]}`);
      over(
        radkyDaru(id).some(r => /kompot/i.test(r[1])),
        `volba ${i}/${ok}: kompoty chodí`
      );
      over(PROPS[d[0] as keyof typeof PROPS], `${d[0]} existuje`);
    }
}
for (const [id, D] of Object.entries(DAR_PODLE))
  for (const k of Object.keys(D)) {
    const o = VEL[id]?.o?.[parseInt(k)];
    over(o && (!k.endsWith('n') || o.no), `${id}: volba ${k} existuje`);
  }
// dárek jde přenést a zůstane tam i po načtení
for (const [m, sem] of [
  ['vorkuta', 11],
  ['tula', 4],
  ['jakutsk', 7]
] as [string, number][]) {
  const { G } = nova(m, sem);
  S.hl = { h: {}, L: [], dal: {}, dary: [{ id: 'kazach4', od: 0 }], jak: {} } as any;
  let E = ((G as any).city = postav(G.c, true));
  const p = E.props.find(x => x.dar === 'kazach4');
  if (!p) {
    over(false, m + ': strom před domem nestojí');
    continue;
  }
  const o = U.dvereU(G.c, E)!;
  over(U.jdeZvednout(p), m + ': dárek jde zvednout');
  (G as any).bezDvora = (f: () => void) => f();
  (G as any).view = { rechunk() {} };
  (G as any).outLamps = () => {};
  const v = U.zvedniU(G as any, p)!;
  over(v?.odkud?.dar === 'kazach4' && !E.props.some(x => x.dar && !x.off), m + ': drží ho v ruce');
  over(U.rozebratNe(v) && !U.zbudeU(v).length, m + ': dárek se nerozebírá');
  let kam: [number, number] | undefined;
  for (let r = 6; r < 40 && !kam; r += 2)
    for (let a = 0; a < 6.28 && !kam; a += 0.4) {
      const x = Math.round(o[0] + Math.cos(a) * r) + 0.5,
        z = Math.round(o[1] + Math.sin(a) * r) + 0.5;
      if (Math.hypot(x - v.odkud!.x, z - v.odkud!.z) > 5 && !U.smiU(G as any, v.k, x, z, 0)) kam = [x, z];
    }
  if (!kam) {
    over(false, m + ': není kam ho dát');
    continue;
  }
  over(U.polozU(G as any, v, kam[0], kam[1], 0), m + ': stojí na novém místě');
  const po = () => E.props.filter(x => x.dar === 'kazach4' && !x.off);
  over(po().length === 1 && Math.hypot(po()[0].x - kam[0], po()[0].z - kam[1]) < 0.6, m + ': stojí jednou a tam, kam patří');
  E = (G as any).city = postav(G.c, true);
  over(po().length === 1 && Math.hypot(po()[0].x - kam[0], po()[0].z - kam[1]) < 0.6, m + ': po načtení je na stejném místě');
  let n = 0;
  for (let d = 0; d < 28; d++) vynosDaru((i, k) => void (i === 'kompot' && (n += k)), d);
  over(n === 7, `${m}: nosí kompoty dál (${n})`);
}
konec();
