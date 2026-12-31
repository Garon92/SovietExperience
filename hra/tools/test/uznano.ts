// Co hráč opravdu udělal, to se mu i uzná: výroba v ruce, vchody ve všech městech, peníze ze zakázek, najezený soused a dodávky z podzemí.
import { konec, nova, over, presun } from './svet';
import { clovekTady } from '../../src/game/people';
import { S, add, kusy, dayN } from '../../src/core/state';
import { IC } from '../../src/ui/icons.gen';
import { PAMCS, PAMIC } from '../../src/ui/rozhovor';
import { PAMET, ODP } from '../../src/data/lide';
import { nalada, novyClovek, pamatuj } from '../../src/game/lide';
import { odpovez } from '../../src/game/rozhovor';
import { predejZak, type Zak } from '../../src/game/obchod';
import { brani, vyrob } from '../../src/game/dilna';
import { RECEPTY, nutne } from '../../src/data/kraft';
import { rng } from '../../src/core/rng';
import { denOsad } from '../../src/game/osady';
import { DRUHY_P, mestaP, podzemiM } from '../../src/data/podzemi';
import { it } from '../../src/core/state';

const cil = (G: any, id: string) => G.vsechnyUkoly().find((g: any) => g.id === id)!;
// ——— vchody ve třech čtvrtích i ve třech městech ———
for (const L of [
  ['moskva', 'moskva#2', 'moskva#3'],
  ['vorkuta', 'inta', 'salechard']
]) {
  const { G } = nova(L[0], 4242),
    z = cil(G, 'domy').have();
  L.forEach((id, i) => {
    if (i) presun(G, id);
    Object.assign(G.house(1, 0), { mine: true, el: 1, top: 1 });
    over(cil(G, 'domy').have() === z + i + 1, `${id}: ${i + 1}. vchod se počítá, úkol hlásí ${cil(G, 'domy').have()}`);
  });
  // čtvrti jsou jedno město, takže se v nich sčítá i oprava; ve třech různých městech ne
  over(cil(G, 'topeni').have() === (L[0] === 'moskva' ? 3 : 1), `${L[0]}: opravených vchodů ${cil(G, 'topeni').have()}`);
}
// ——— co vyšlo z ruky, je taky vyrobené ———
{
  const { G } = nova('vorkuta', 7);
  for (const i of ['ocel', 'zarovka', 'motor']) {
    const g = cil(G, { ocel: 'ocel', zarovka: 'zarovky', motor: 'hotove' }[i]!),
      n = g.have();
    S.stats['v:' + i] = (S.stats['v:' + i] || 0) + 3;
    over(g.have() === n + 3, `${i}: tři kusy z dílny se počítají`);
  }
  const r = RECEPTY.find(q => q.out === 'zarovka' && !q.plan) || RECEPTY.find(q => q.out === 'zarovka')!;
  for (const [i, n] of nutne(r)) add(S.inv, kusy(i, n * 12));
  G.c.stations[r.st] = 3;
  S.plany.push(r.id);
  S.umi.push('mecDilna');
  for (const k in S.dov) (S.dov as any)[k] = 90;
  const pred = cil(G, 'zarovky').have();
  let kusu = 0;
  for (let i = 0; i < 3; i++) if (vyrob(G, r)) kusu += r.n;
  over(
    kusu === 3 * r.n && cil(G, 'zarovky').have() === pred + kusu,
    `žárovky z ponku: vyrobeno ${kusu} ${brani(G, r)}, úkol přidal ${cil(G, 'zarovky').have() - pred}`
  );
}
// ——— zakázka je výdělek, a to pokaždé, když se platí ———
for (const typ of ['dovoz', 'staly', 'odvoz'] as const) {
  const { G } = nova('vorkuta', 9),
    z = {
      id: 1,
      typ,
      i: 'uhli',
      n: 5,
      cena: 400,
      kam: 'vorkuta',
      z: 'vorkuta',
      do: dayN() + 9,
      od: dayN(),
      pok: 0,
      x: 0,
      kolik: 3
    } as unknown as Zak;
  S.zak = [z];
  let ceka = 0;
  for (let k = 0; k < (typ === 'staly' ? 2 : 1); k++) {
    add(S.inv, kusy('uhli', 5));
    if (typ === 'odvoz') (S.inv.at(-1) as any).zk = 1;
    (z as any).posl = undefined;
    const r0 = S.rub,
      v0 = cil(G, 'vydelek').have(),
      dal = predejZak(G, z);
    over(dal, `${typ}: odevzdáno`);
    ceka = S.rub - r0;
    over(ceka > 0 && Math.abs(cil(G, 'vydelek').have() - v0 - ceka) < 1, `${typ}: na ruku ${ceka} ₽, do výdělku ${cil(G, 'vydelek').have() - v0} ₽`);
  }
}
// ——— koho hráč nakrmil, ten nemá hlad ———
{
  nova('vorkuta', 11);
  let hladovych = 0;
  for (let i = 0; i < 400; i++) {
    const c = novyClovek('hlad' + i, rng(i), 'sever');
    if (nalada(c) !== 'hlad') continue;
    hladovych++;
    // dárek hlad nezažene, jídlo ano (kdy k jídlu přijde, hlídá test doklepni)
    pamatuj(c, 'dal', false);
    over(nalada(c) === 'hlad', c.id + ': dárkem se nasytil');
    c.jed = dayN();
    over(nalada(c) !== 'hlad', c.id + ': po jídle má pořád hlad');
  }
  over(hladovych > 15, `hladových ${hladovych} z 400`);
}
// ——— každé posezení má svoji vzpomínku ———
for (const k of ['caj', 'hudba', 'sachy', 'pil', 'zahral', 'dal', 'dar']) {
  over(PAMCS[k] && (IC as any)[PAMIC[k]], `${k}: vzpomínka má jméno i obrázek`);
  over(PAMET[k]?.length > 1, `${k}: pozdrav na ni navazuje`);
}
over(new Set(['caj', 'hudba', 'sachy', 'pil', 'zahral'].map(k => PAMIC[k])).size === 5, 'čaj, hudba, šachy, pití a karty mají každé svůj obrázek');
{
  const { G } = nova('vorkuta', 13),
    p = clovekTady('soused', 77),
    u: any = { id: p.id, npc: p, x: 1, z: 1, st: 'klid', side: 'npc', head: null, a: { look: { kind: 'clovek' } }, face: () => {}, dist: () => 1 };
  p.c!.rysy = ['vtipalek'];
  p.c!.prani = undefined as any;
  G.fireNear = () => true;
  for (const id of ['caj', 'hudba', 'sachy'] as const) {
    for (const i of ['caj', 'kytara', 'sachy']) add(S.inv, kusy(i, 2));
    u.npc!.hot = {};
    u.npc!.c!.pam = [];
    odpovez(G, u, id);
    over(u.npc!.c!.pam.at(-1)?.[0] === id, `${id}: zapamatuje si ${u.npc!.c!.pam.at(-1)?.[0]}`);
  }
  // třetí dárek přijme a poděkuje
  over(
    ODP.dost.every(t => /ěkuju|ík/.test(t)),
    'kdo si dárek vezme, ten ho neodmítá'
  );
}
// ——— dodávky z podzemí chodí pod svým jménem ———
for (const id of mestaP().filter((m, i, L) => L.findIndex(q => podzemiM(q) === podzemiM(m)) === i)) {
  const d = DRUHY_P[podzemiM(id)!].dar;
  nova(id, 21);
  S.cities[id].pz = { ...(S.cities[id].pz || { b: 0, sec: 0, p: [], o: [] }), x: 1 } as any;
  const N: string[] = [];
  S.osy = { od: dayN(), rub: 0, v: {}, p: {} };
  for (let i = 0; i < 8; i++) {
    S.t += 1440;
    denOsad(N);
  }
  const t = N.filter(q => /za týden/.test(q)).join(' | ');
  if (!d.den) over(!/Z podzemí/.test(t), `${id}: ${d.cs} nic neposílá, ale ve zprávě je: ${t}`);
  else over(t.includes(d.cs) && t.toLowerCase().includes(it(d.den[0]).cs.toLowerCase()) && !/Osady/.test(t), `${id}: ${d.cs} ve zprávě chybí: ${t}`);
}
konec();
