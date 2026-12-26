// Byt si pamatuje: trofej přijde jen jednou a každá vypadá jinak, zbraň na zdi není zapíchnutá v omítce, při stěhování nic nezůstane ve starém bytě.
import { newSave, setS, S, mk, type City } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { SEFOVE } from '../../src/data/nepratele';
import { GB } from '../../src/render/geo';
import { addProp, PROPS, type PropKind } from '../../src/world/props';
import { NASTENNE } from '../../src/world/najemnici';
import { dorovnejTrofeje, jmenoPameti, pamatky, pametKusu, txtZbrane, vetaPameti } from '../../src/game/pamet';
let bad = 0,
  ok = 0;
const T = (n: string, v: boolean, x: any = '') => {
  if (v) ok++;
  else {
    bad++;
    console.log('✗', n, typeof x === 'string' ? x : JSON.stringify(x));
  }
};
setS(
  newSave(
    { name: 'x', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a: { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 } } as any,
    777,
    'vorkuta',
    { id: 'vorkuta', seed: 777 } as any
  )
);
const tvar = (k: PropKind, txt: string) => {
  const g = new GB(7);
  addProp(g, k, 7919, { txt });
  const o = g.odlij(),
    m = [9, 9, 9],
    M = [-9, -9, -9];
  for (let i = 0; i < o.p.length; i++) {
    m[i % 3] = Math.min(m[i % 3], o.p[i]);
    M[i % 3] = Math.max(M[i % 3], o.p[i]);
  }
  return { n: o.p.length, m, M, cisla: [...o.p, ...o.n].every(Number.isFinite) };
};
const vejde = (n: string, k: PropKind, q: ReturnType<typeof tvar>) => {
  const d = PROPS[k];
  T(n + ': samá čísla', q.cisla);
  T(n + ': vejde se na šířku', q.m[0] > -d.w / 2 - 0.12 && q.M[0] < d.w / 2 + 0.12, [q.m[0], q.M[0]]);
  T(n + ': nesahá pod zem ani nad strop', q.m[1] > -0.02 && q.M[1] < d.h + 0.1, [q.m[1], q.M[1]]);
  T(n + ': není ve zdi a netrčí do pokoje', q.m[2] > -0.56 && q.M[2] < 0.5, [q.m[2], q.M[2]]);
};
const VSE = [...Object.keys(SEFOVE), ...[0, 1, 2, 3, 4, 5, 6].map(i => 'm' + i)],
  velikosti = new Set<number>(),
  jmena = new Set<string>();
for (const k of VSE) {
  const q = tvar('trofej', k);
  vejde('trofej ' + k, 'trofej', q);
  velikosti.add(q.n);
  jmena.add(jmenoPameti('trofej', { txt: k }));
  T('trofej ' + k + ' má větu', !!vetaPameti('trofej', { txt: k }));
}
T('každá trofej má svoje jméno', jmena.size === VSE.length, [...jmena]);
T('trofeje vypadají různě', velikosti.size >= Object.keys(SEFOVE).length, velikosti.size);
for (let i = 0; i < 8; i++) vejde('koutek ' + i, 'koutek', tvar('koutek', String(i)));
let zbrani = 0;
for (const [i, d] of Object.entries(ITEMS))
  if (d.cat === 'zbran' && d.look && !d.stack)
    for (const q of [0, 2, 4]) {
      const s = { ...mk(i), q },
        z = tvar('zbran_zed', txtZbrane(s));
      vejde(`${d.cs} ${q}`, 'zbran_zed', z);
      T(`${d.cs}: na zdi opravdu něco visí`, z.n > tvar('zbran_zed', 'nic').n + 90, z.n);
      zbrani++;
    }
T('zbraně se vyzkoušely', zbrani > 30, zbrani);
T('trofej i zbraň patří na zeď', NASTENNE.has('trofej') && NASTENNE.has('zbran_zed') && !NASTENNE.has('koutek'));
// ——— trofej jen jednou, stěhování ———
const c = { own: ['1/0/0/1'], puts: { '1/0/0/1': [{ k: 'stul', x: 1, z: 1, ry: 0, seed: 1, room: 0 }] } } as unknown as City;
S.moc.sef = { sever: 4, jih: -9 };
T('poražený i ten v penzi', dorovnejTrofeje(c).length === 2 && c.komora!.length === 2, c.komora);
T('podruhé už nic', !dorovnejTrofeje(c).length && c.komora!.length === 2);
S.moc.sef.ural = 12;
T('další přijde sama', dorovnejTrofeje(c).join() === jmenoPameti('trofej', { txt: 'ural' }));
const zbran = mk('samopal'),
  kus = { k: 'zbran_zed' as PropKind, x: 2, z: 0.5, ry: 0, seed: 1, room: 0, txt: txtZbrane(zbran), vec: zbran, den: 3 };
T('kus si nese, co na něm je', JSON.stringify(pametKusu(kus)) === JSON.stringify({ txt: kus.txt, vec: zbran, den: 3 }), pametKusu(kus));
c.puts['1/0/0/1'].push(kus);
const P = pamatky(c);
T('stěhuje se všechno', P.length === 4 && P.some(p => p.vec === zbran), P);
T('ve starém bytě zůstal jen stůl', c.puts['1/0/0/1'].length === 1 && c.puts['1/0/0/1'][0].k === 'stul' && !c.komora!.length);
console.log(`paměť bytu: ${ok} v pořádku, ${bad} chyb`);
if (bad) process.exit(1);
