// Nezáleží na tom, v jakém pořadí věci leží nebo auta stojí, a nic se přitom neztratí: maso pro psy a pro lidi, lepší kus výbavy,
// náboje v prodané zbrani i mezi dvěma zbraněmi v ruce, podchod podle pásu, který do něj opravdu vede, a kopie i s vylepšením.
import '../../src/game/mesto';
import { S, add, has, it } from '../../src/core/state';
import type { St } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import * as O from '../../src/game/obchod';
import { planCesty } from '../../src/game/doprava';
import { jidloNa, krmivaZaDen, porciZaDen } from '../../src/game/naklad';
import { jasneHorsi } from '../../src/ui/porovnej';
import { VYZKUM } from '../../src/data/vyroba';
import * as tov from '../../src/game/tovarna';
import { auto, konec, nova, over, presun, sestava } from './svet';

const V = (i: string, x: Partial<St> = {}) => ({ i, n: 1, d: 100, q: 1, ...x }) as St;
const mnoho = (i: string, n: number) => ({ i, n, d: 100, q: 1 }) as St;

// ——— 1. psí sáně: totéž maso se nepočítá dvakrát a na pořadí vozidel nezáleží ———
{
  const { G } = nova('vorkuta', 4242) as any;
  S.inv = [];
  S.store = [];
  let ruzne = 0;
  for (const maso of [1, 3, 8, 20, 60])
    for (const vAute of [0, 5, 25])
      for (const tus of [0, 6]) {
        const vysl = [0, 1].map(k => {
          const s = auto('sane', 's', 'vorkuta', { nak: [mnoho('maso', maso), ...(tus ? [mnoho('tusonka', tus)] : [])] }),
            b = auto('uaz', 'b', 'vorkuta', { nak: vAute ? [mnoho('maso', vAute)] : [] });
          S.auta = k ? [s, b] : [b, s];
          return ['inta', 'pecora', 'uchta'].map(kam => {
            const c = planCesty(G, kam, s);
            over(c.mam >= 0 && c.mam <= maso + tus + vAute, `${kam}: jídla ${c.mam} z ${maso + tus + vAute}`);
            return [c.den, c.pal, c.mam, c.jidlo, c.ne].join('|');
          });
        });
        over(vysl[0].join() === vysl[1].join(), `sáně s ${maso} masa, v autě ${vAute}: podle pořadí vozidel vyjde ${vysl[0][0]} nebo ${vysl[1][0]}`);
        if (vysl[0][0] !== vysl[0][2]) ruzne++;
      }
  over(ruzne > 3, 'plán cesty na saních se vzdáleností nemění');
  // tři dny zásob opravdu vydrží psům i lidem dohromady
  for (const [maso, tus] of [
    [200, 0],
    [200, 3],
    [200, 40],
    [12, 40]
  ]) {
    const s = auto('sane', 's', 'vorkuta');
    S.auta = [s];
    S.store = [mnoho('maso', maso), ...(tus ? [mnoho('tusonka', tus)] : [])];
    const { L, dni } = jidloNa(s),
      vzato = (i: string) => L.reduce((n, [, x, k]) => n + (x.i === i ? k : 0), 0),
      psi = krmivaZaDen(s) * dni,
      lidi = porciZaDen(s) * dni,
      m = vzato('maso');
    over(psi > 0, 'psi nic nežerou');
    // co psi sežerou z masa, to lidem nezbude
    over(
      vzato('tusonka') + Math.max(0, m - psi) >= lidi - 1.01,
      `sáně: na ${dni.toFixed(1)} dne je masa ${m} a tušonek ${vzato('tusonka')}, psi sežerou ${psi.toFixed(1)}`
    );
  }
}

// ——— 2. podřadné je jen to, co je opravdu horší ———
{
  nova('vorkuta', 4242);
  let n = 0;
  for (const d of Object.values(ITEMS)) {
    if (!d.slot) continue;
    n++;
    const nova_ = V(d.id),
      stara = V(d.id, { o: 30 });
    over(!jasneHorsi(nova_, [stara], [nova_]), `${d.id}: nový kus je podřadný proti obnošenému`);
    over(!jasneHorsi(nova_, [V(d.id)], [nova_]), `${d.id}: jediná náhrada je podřadná`);
    over(jasneHorsi(stara, [nova_], [stara]), `${d.id}: obnošený kus proti novému podřadný není`);
    const dva = [V(d.id), V(d.id)];
    over(dva.filter(x => jasneHorsi(x, [V(d.id)], dva)).length === 1, `${d.id}: ze dvou stejných v záloze nezůstane jeden`);
    const obr = [dva[1], dva[0]];
    over(obr.filter(x => jasneHorsi(x, [V(d.id)], obr)).length === 1, `${d.id}: na pořadí dvou stejných záleží`);
  }
  over(n > 50, `výbavy jen ${n}`);
}

// ——— 3. náboje zůstanou hráči a vrácená zbraň je zase nabitá ———
{
  const { G } = nova('vorkuta', 4242) as any;
  let n = 0;
  for (const d of Object.values(ITEMS)) {
    if (!d.mag || !d.ammo) continue;
    for (const kam of ['batoh', 'sklad'] as O.Kam[])
      for (const cerne of [true, false]) {
        n++;
        S.inv = [];
        S.store = [];
        S.rub = 100;
        const L = O.nakladK(kam),
          w = V(d.id, { z: d.mag }),
          p = { s: { ...w }, c: 1, kam, cerne } as O.Prodano;
        L.push(w);
        O.predProdejem(p);
        O.vybij(w, kam, p);
        over(has(L, d.ammo) === d.mag && !w.z, `${d.id} (${kam}): prodala se i s náboji`);
        L.splice(L.indexOf(w), 1);
        over(O.vratProdej(G, p), `${d.id} (${kam}): prodej nejde vzít zpátky`);
        const z = L.find(x => x.i === d.id);
        over(z?.z === d.mag && !has(L, d.ammo), `${d.id} (${kam}): vrátila se s ${z?.z} náboji, vedle jich leží ${has(L, d.ammo)}`);
      }
  }
  over(n >= 40, `nabitých zbraní jen ${n}`);
}

// ——— 4. dvě zbraně na stejné náboje: první má, co potřebuje, a dalším pohledem se nic nepřesype ———
{
  const { G } = nova('vorkuta', 4242) as any,
    Z = Object.values(ITEMS).filter(d => d.mag && d.ammo && d.slot === 'zbran'),
    F = await import('../../src/game/combat'),
    nabito = (F.Fight as any).prototype.nabito,
    nabij = (F.Fight as any).prototype.nabij;
  void G;
  let n = 0;
  for (const a of Z)
    for (const b of Z)
      if (a !== b && a.ammo === b.ammo)
        for (const mam of [0, 1, a.mag!, a.mag! + 1, 200]) {
          n++;
          S.eq = { zbran: V(a.id, { z: 0 }), zbran2: V(b.id) } as any;
          delete (S.eq.zbran2 as any).z;
          S.hold = 'zbran';
          S.inv = mam ? [mnoho(a.ammo!, mam)] : [];
          const f = { nabito } as any;
          nabij.call(f);
          const po = [S.eq.zbran!.z || 0, S.eq.zbran2!.z || 0, has(S.inv, a.ammo!)];
          over(po[0] + po[1] + po[2] === mam, `${a.id} a ${b.id}: z ${mam} nábojů je ${po.join(' + ')}`);
          over(po[1] === 0 || po[2] + po[0] >= Math.min(mam, a.mag!), `${a.id} v ruce: náboje sebrala záložní ${b.id}`);
          nabij.call(f);
          over(
            [S.eq.zbran!.z || 0, S.eq.zbran2!.z || 0, has(S.inv, a.ammo!)].join() === po.join(),
            `${a.id} a ${b.id}: druhým pohledem se náboje přesypaly`
          );
        }
  over(n > 10, `dvojic zbraní jen ${n}`);
}

// ——— 5. podchod podle pásu, který do něj vede ———
{
  const { G } = nova('vorkuta', 4242) as any,
    Y = G.yard,
    D = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ];
  let x = 0,
    z = 0;
  hledej: for (z = 4; z < Y.E.h - 8; z++)
    for (x = 4; x < Y.E.w - 8; x++) {
      let ok = true;
      for (let a = -3; a < 4 && ok; a++) for (let b = -3; b < 4 && ok; b++) ok = !Y.why('sloup', x + a, z + b) && !Y.belt(x + a, z + b);
      if (ok) break hledej;
    }
  const ceny = new Set<string>();
  for (let d = 0; d < 4; d++)
    for (const l of [0, 1, 2])
      for (const cizi of [0, 1, 2]) {
        const puv = Y.y.b.length,
          [dx, dz] = D[d],
          bok = D[(d + 1) % 4];
        // pás, který do podchodu ústí, a vedle něj cizí rovnoběžný
        Y.lay(x - dx, z - dz, d);
        Y.lay(x + bok[0], z + bok[1], d);
        Y.index();
        const A = Y.belt(x - dx, z - dz),
          B = Y.belt(x + bok[0], z + bok[1]);
        if (l) A.l = l;
        if (cizi) B.l = cizi;
        Y.index();
        over(
          Y.rychlostPodchodu(x, z, d) === l,
          `podchod směrem ${d}: z pásu rychlosti ${l} vedle cizího ${cizi} vyšel ${Y.rychlostPodchodu(x, z, d)}`
        );
        ceny.add(JSON.stringify(Y.cenaPodchodu(l)));
        Y.y.b.length = puv;
        Y.index();
      }
  over(ceny.size === 3, 'tři rychlosti podchodu nemají tři ceny');
}

// ——— 6. kopie z kapátka: stupeň zaplatí a dostane, a účet je za totéž, co se postaví ———
{
  const { G } = nova('vorkuta', 4242) as any,
    Y = G.yard;
  S.vyz = VYZKUM.filter(u => !u.nek).map(u => u.id);
  for (const k of ['pec', 'vrt', 'katr']) {
    const M = sestava(Y, [[k, 0, 0]]),
      m = M[0];
    if (!m) continue;
    m.lv = 2;
    const sab = { cs: '', w: 1, d: 1, m: [{ ...m, x: 0, z: 0 }], b: [] } as any,
      holy = new Map(tov.cenaSablony(G, sab, false) as [string, number][]),
      plny = new Map(tov.cenaSablony(G, sab, true) as [string, number][]);
    over([...plny].reduce((n, [, q]) => n + q, 0) > [...holy].reduce((n, [, q]) => n + q, 0), `${k}: vylepšená kopie nestojí víc než holá`);
    const n2 = { ...m, lv: 0, id: 'kopie' };
    delete n2.lv;
    tov.jakoVylepseny(G, n2, sab.m[0]);
    over(n2.lv === 2, `${k}: kopie má stupeň ${n2.lv}`);
  }
}
void add;
void it;
void presun;
konec();
