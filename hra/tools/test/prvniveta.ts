// Komu hráč pomohl, ten to řekne při prvním oslovení, ne až při druhém. A když k tomu má i dárek, věta nezapadne: zazní příště.
import { S, dayN } from '../../src/core/state';
import { JOBI } from '../../src/data/rules';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { MISTA, OCEM, type DruhMista } from '../../src/data/vzpominky';
import * as V from '../../src/game/vzpominky';
import { zapisDobro } from '../../src/game/oziveni';
import { adresatN } from '../../src/game/adresa';
import { Game } from '../../src/game/game';
import { Hra } from '../../src/game/base';
import { osloveni } from '../../src/game/rozhovor';
import { pamatuj } from '../../src/game/lide';
import { zapomenLidi } from '../../src/game/people';
import { nova, over, konec } from './svet';

const ZIJE = [...JOBI.map(x => x[0]), 'zabij', 'oprav', 'byt', 'parta', 'dopis'];
let slysel = 0;
KRAJE_SVAZU.forEach(({ start }, m) => {
  for (const [i, druh] of ZIJE.entries()) {
    if (i % 2 !== m % 2 && druh !== 'dopis') continue;
    // každý případ začíná s lidmi, které hráč ještě nepotkal
    zapomenLidi();
    const { G } = nova(start, 900 + m * 31 + i) as any;
    for (const k of ['svetloBytu', 'occ', 'house']) G[k] = (Game.prototype as any)[k] || (Hra.prototype as any)[k];
    G.cekaji = () => false;
    S.t = 1440 * 20 + 12 * 60;
    const sezen = JOBI.some(x => x[0] === druh),
      j: any = {
        id: 'j' + i,
        k: sezen ? 'sezen' : druh,
        i: sezen ? druh : '',
        n: 3,
        h: 3,
        r: [],
        on: true,
        od: i % 3 ? 'Věra Morozova' : 'Oleg Sokolov'
      };
    zapisDobro(G, j);
    const k = (G.c.dobro || []).at(-1)?.[0] as string,
      v = k && (G.c.vzp?.[k] as V.Vzp),
      kdo = `${start}, ${druh}`;
    if (!v) continue;
    const n = adresatN(G, k)!,
      u = { npc: n, x: 1, z: 1, st: 'klid', a: { look: { kind: 'clovek' } }, play() {}, klidne() {} } as any;
    n.line = 'Co je?';
    if (i % 4 === 0) n.hot.nese = 1;
    // komu hráč předal dopis, ten už ho zná a mluví o něm od druhého dne
    if (druh === 'dopis') {
      pamatuj(n.c!, 'dopis');
      n.known = true;
      S.t += 1440;
    }
    const veta = V.oKom(OCEM[v.i].d[0], v, !!n.f),
      a = osloveni(G, u);
    over(!a.ev, `${kdo}: místo přivítání přišla příhoda`);
    over(a.line === veta, `${kdo}: napoprvé „${a.line}“, má být „${veta}“`);
    over(osloveni(G, u).line === veta, `${kdo}: podruhé týž den to neřekne`);
    over(v.f === 1 && n.known && (druh === 'dopis' || v.t === dayN()), `${kdo}: neví, kdo přišel`);
    slysel++;
    // druhý den, i když mezitím měl na jazyku něco jiného, ne jako cizí
    S.t += 1440;
    const b = osloveni(G, u);
    over(!b.ev && b.line === veta, `${kdo}: druhý den „${b.line}“`);
  }
  // místa pro lidi: kdo je vede, přivítá hráče svou větou hned
  for (const d of Object.keys(MISTA) as DruhMista[]) {
    zapomenLidi();
    const { G } = nova(start, 1700 + m) as any;
    for (const k of ['svetloBytu', 'occ', 'house']) G[k] = (Game.prototype as any)[k] || (Hra.prototype as any)[k];
    G.cekaji = () => false;
    S.t = 1440 * 20 + 12 * 60;
    zapisDobro(G, { id: 'm' + d, k: 'sezen', i: 'chleb', n: 3, h: 3, r: [], on: true, od: 'Věra Morozova' } as any);
    const k = (G.c.dobro || []).at(-1)?.[0] as string,
      v = k && (G.c.vzp?.[k] as any);
    if (!v) continue;
    const n = adresatN(G, k)!,
      u = { npc: n, x: 1, z: 1, st: 'klid', a: { look: { kind: 'clovek' } }, play() {}, klidne() {} } as any;
    // napřed se potkali, pak tam vyrostlo místo, a hráč přišel znovu
    osloveni(G, u);
    S.t += 2 * 1440;
    Object.assign(v, { m: d, f: 2, t: dayN() - 1 });
    n.line = 'Co je?';
    const a = osloveni(G, u),
      veta = V.oKom(MISTA[d].d, v, !!n.f);
    over(!a.ev && a.line === veta, `${start}, ${d}: „${a.line}“, má být „${veta}“`);
  }
});
over(slysel > 150, `vyzkoušelo se jen ${slysel} lidí`);
konec();
