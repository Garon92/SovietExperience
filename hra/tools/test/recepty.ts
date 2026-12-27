// Co stroj dělá, to si nesmí sám změnit: žádný dokončený výzkum nesmí přepnout recept ani sníst rozdělanou várku.
import '../../src/game/mesto';
import { newSave, S } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { KRAJ } from '../../src/data/kraje';
import { STAVBY, PORADI, VYZKUM, UZEL, type Rec } from '../../src/data/vyroba';
import { Yard, podleKlice, rid, umiStavet } from '../../src/game/yard';
import { receptTady } from '../../src/game/tovarna';
import { dokonci } from '../../src/game/vyzkum';
import { radkyVyroby } from '../../src/ui/vyrabi';
import { makeEstate } from '../../src/world/estate';
let zle = 0;
const chyba = (t: string) => ++zle < 20 && console.log('CHYBA ' + t);
const E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
  c: any = { id: 'vorkuta', seed: 777, danger: 1, biome: 'sever', kraj: 'sever', base: E.home, own: [], houses: {}, doors: {}, boxes: {} };
Object.assign(c, { dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], met: {} });
const a = { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 };
newSave({ name: 'Z', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a } as any, 777, c.id, c);
const Y = new Yard(c, E),
  vse = VYZKUM.filter(q => !q.nek).map(q => q.id),
  stroje = PORADI.filter(k => STAVBY[k]!.recs?.length),
  cs = (r?: Rec) => (r ? r.in.map(([i, n]) => n + '× ' + i).join(' + ') + ' → ' + r.out : 'nic');
let voleb = 0,
  starych = 0;
for (const k of stroje) {
  const R = STAVBY[k]!.recs!;
  // klíč musí recept určit; stejný smí být jen u jiné haldy nebo ve dvou krajích, které se nepotkají
  R.forEach((r, i) =>
    R.slice(0, i).forEach(q => {
      if (rid(r) === rid(q) && r.h === q.h && (!r.kr || !q.kr || r.kr.some(x => q.kr!.includes(x)))) chyba(`${k}: dva recepty mají klíč ${rid(r)}`);
    })
  );
  if (k === 'rypadlo') continue;
  // na výběr má vliv jen tenhle výzkum; rozhlas je za všechny ostatní
  const vliv = [...new Set([...R.map(r => r.v).filter(Boolean), 'tezke', 'rozhlas'])] as string[];
  for (const kraj in KRAJ) {
    c.kraj = kraj;
    for (const u of vliv) {
      const bez = vse.filter(q => q !== u);
      S.vyz = [...bez];
      Y.y.m.length = 0;
      const m = Y.put(k as any, 35, 35, 0),
        L = Y.recs(m);
      for (let j = 0; j < L.length; j++) {
        S.vyz = [...bez];
        Y.vyber(m, j);
        const pred = Y.rec(m);
        dokonci(UZEL[u]);
        voleb++;
        if (Y.rec(m) !== pred) chyba(`${k} / ${kraj} / výzkum ${u}: ${cs(pred)} se přepnulo na ${cs(Y.rec(m))}`);
      }
    }
    // uložené hry mají klíč jen s prvním vstupem
    S.vyz = [...vse];
    const L = Y.umim(R);
    L.forEach((r, n) => {
      const co = r.out + '<' + (r.in[0]?.[0] || '');
      starych++;
      if (podleKlice(L, co, n) !== r || receptTady(L, { rec: n, co }) !== n || Y.rec({ k, rec: n, co } as any) !== r) chyba(`starý klíč ${k} ${co}`);
    });
  }
}
// rozdělaná várka dopadne stejně, ať se mezitím dokončí cokoliv
c.kraj = 'sever';
const varka = (u?: string) => {
  S.vyz = vse.filter(q => q !== 'rozhlas' && q !== u);
  Y.y.m.length = 0;
  const m = Y.put('pec', 35, 35, 0);
  Y.vyber(
    m,
    Y.recs(m).findIndex(r => r.in.some(q => q[0] === 'koks'))
  );
  m.in = { srot: 3, koks: 1 };
  Y.step(0.25);
  if (u) dokonci(UZEL[u]);
  for (let t = 0; t < 80; t++) Y.step(0.25);
  return m.out;
};
const cekam = varka();
for (const u of ['rozhlas', 'tezke']) if (varka(u) !== cekam) chyba(`várka oceli po výzkumu ${u}: ${varka(u)} místo ${cekam}`);
// co nápověda nabízí bez dodatku, to musí jít udělat hned
let rad = 0;
for (const kraj in KRAJ) {
  c.kraj = kraj;
  for (const V of [[], ['elektro', 'slevarna', 'rafinerie', 'kabelovna', 'montaz'], vse.filter(q => q !== 'tezke'), vse]) {
    S.vyz = [...V];
    for (const i in ITEMS)
      for (const [, t] of radkyVyroby(i)) {
        if (t.includes('(') || t.startsWith('rypadlo')) continue;
        rad++;
        const k = stroje.find(k => t.split(':')[0] === STAVBY[k]!.cs.toLowerCase())!;
        if (!umiStavet(k) || !Y.umim(STAVBY[k]!.recs!).some(r => r.out === i || r.b?.[0] === i)) chyba(`nápověda ${i} (${kraj}): ${t}`);
      }
  }
}
console.log(zle ? `chyb: ${zle}` : `recepty drží: ${voleb} voleb, ${starych} starých klíčů, ${rad} řádků nápovědy`);
if (zle) process.exitCode = 1;
