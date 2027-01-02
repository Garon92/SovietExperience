// Napřed svoje: ošetření, střelba v příhodě, dárek i srovnání batohu sáhnou na náklad pro zákazníka, jen když nic vlastního na dosah není, a řeknou to předem.
// A co hráč vidí před kliknutím, to se taky stane: čepice pro sněhuláka, sázka, zásah výbuchem, čidla v kusech, dříví do kamen a síla po cestě vlakem.
import { S, add, has, it, kusy, mk, jeZam, zamkni, type St } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { SIT } from '../../src/data/situace';
import type { Vol } from '../../src/data/events';
import { NA_CESTE } from '../../src/data/cesta';
import { SLIDY } from '../../src/data/slidy';
import { drzi } from '../../src/game/dvory';
import * as RZ from '../../src/game/rezie';
import * as V from '../../src/game/veci';
import * as D from '../../src/game/dilna';
import { osetreni, osetri } from '../../src/game/parta';
import { RECEPTY } from '../../src/data/kraft';
import { FOES } from '../../src/data/rules';
import { stoji } from '../../src/ui/prihoda';
import { silaVeVoze, SPANEK } from '../../src/game/paluba';
import { boj, konec, nova, osoba, over, pocet } from './svet';

const zak = (i: string, n: number, kde: string, x: any = {}) =>
  ({ id: 'a' + i, typ: 'odvoz', i, n, z: 'vorkuta', kam: 'inta', cena: 900, pok: 900, do: 99, den: 1, kdo: 'Z', u: [[kde, n]], ...x }) as any;
const svet = (doma = true) => {
  const { G } = nova('vorkuta', 4242) as any;
  G.isHome = () => doma;
  G.ui.vzal = () => {};
  S.inv = [];
  S.store = [];
  S.zak = [];
  return G;
};
const vZasilce = (i: string, L: St[] = S.inv) => drzi(L, i);

// ——— 1. ošetření parťáka ———
for (const i of ['zelenka', 'obvaz', 'penicilin', 'lekarnicka'])
  for (const [b, d] of [
    [0, 0],
    [1, 0],
    [0, 1],
    [2, 3]
  ])
    for (const lezi of [false, true]) {
      const G = svet(),
        q = osoba(G, 1);
      S.parta = [q];
      G.druzi = [];
      q.hp = 20;
      if (lezi) q.zran = S.t + 80 * 60;
      S.inv = [kusy(i, 5 + b)];
      if (d) S.store = [kusy(i, d)];
      S.zak = [zak(i, 5, 'batoh')];
      const co = `${i}, vlastních ${b}+${d}${lezi ? ', leží' : ''}`,
        o = osetreni(G, q)!;
      over(!!o?.s, `${co}: není čím ošetřit`);
      if (!o?.s || o.zbyt) continue;
      over(!!o.cizi === !(b + d), `${co}: ${o.cizi ? 'hlásí zásilku, a má vlastní' : 'mlčí, že bere ze zásilky'}`);
      over(!!osetri(G, q), `${co}: neošetřil`);
      over(vZasilce(i) === (b + d ? 5 : 4) && pocet(S.inv, i) + pocet(S.store, i) === 4 + b + d, `${co}: v zásilce zbylo ${vZasilce(i)} z 5`);
    }
{
  // slabší vlastní má přednost před silnějším cizím
  const G = svet(),
    q = osoba(G, 1);
  S.parta = [q];
  G.druzi = [];
  q.hp = 20;
  S.inv = [kusy('lekarnicka', 5)];
  S.store = [kusy('obvaz', 3)];
  S.zak = [zak('lekarnicka', 5, 'batoh')];
  const o = osetreni(G, q)!;
  over(o.s?.i === 'obvaz' && !o.cizi, `vybral ${o.s?.i} místo vlastního obvazu`);
  // zamčené vlastní zůstane a řekne se, že jde o zásilku
  zamkni(S.store[0]);
  over(jeZam(S.store[0]) && osetreni(G, q)!.s?.i === 'lekarnicka' && !!osetreni(G, q)!.cizi, 'zamčený obvaz');
}

// ——— 2. srovnání batohu: kolik nosit se počítá z vlastních ———
for (const i of ['naboje762', 'konzerva', 'obvaz'].filter(i => ITEMS[i]))
  for (const ciz of [0, 4, 8, 25])
    for (const [b, d] of [
      [0, 10],
      [0, 30],
      [3, 2],
      [14, 0]
    ]) {
      const G = svet();
      S.nosit = { [i]: 10 };
      S.inv = ciz + b ? [kusy(i, ciz + b)] : [];
      S.store = d ? [kusy(i, d)] : [];
      S.zak = ciz ? [zak(i, ciz, 'batoh')] : [];
      const co = `${i}: nosit 10, vlastních ${b}+${d}, cizích ${ciz}`,
        r = V.srovnej(),
        ma = Math.min(10, b + d);
      over(pocet(S.inv, i) === ciz + ma, `${co}: v batohu ${pocet(S.inv, i)}, má být ${ciz + ma}`);
      over(V.kusu(i) === ma && V.naPrevoz(i) === ciz && vZasilce(i) === ciz, `${co}: počítá ${V.kusu(i)} a na převoz ${V.naPrevoz(i)}`);
      over((r.chybi.find(x => x[0] === i)?.[1] || 0) === 10 - ma, `${co}: chybí ${JSON.stringify(r.chybi)}`);
      over(!V.srovnej().vzal, `${co}: podruhé ještě něco doplnil`);
    }
// náklad leží doma ve skladu: do batohu se doplní jen to, co je hráčovo
for (const [d, ciz] of [
  [2, 8],
  [0, 20],
  [15, 5]
]) {
  const G = svet(),
    i = 'naboje762';
  void G;
  S.nosit = { [i]: 10 };
  S.store = [kusy(i, d + ciz)];
  S.zak = [zak(i, ciz, '@vorkuta')];
  V.srovnej();
  const ma = Math.min(10, d);
  over(
    pocet(S.inv, i) === ma && vZasilce(i, S.store) === ciz,
    `sklad ${d}+${ciz} cizích: v batohu ${pocet(S.inv, i)}, v zásilce doma ${vZasilce(i, S.store)}`
  );
}

// ——— 3. střelba v příhodách ———
const VSE: [string, Vol][] = [...SIT, ...NA_CESTE, ...SLIDY.flatMap(s => s.kon.map(k => ({ id: s.id, o: k.o })))].flatMap(s =>
    ((s.o || []) as Vol[]).map((o): [string, Vol] => [s.id, o])
  ),
  STR = VSE.filter(([, o]) => o.strel);
over(STR.length >= 3, `voleb se střelbou jen ${STR.length}`);
const zbran = (i: string, z: number) => Object.assign(mk(i, 1), { z });
const PUSKA = Object.keys(ITEMS).find(i => ITEMS[i].ammo === 'naboje762' && ITEMS[i].mag)!,
  REV = Object.keys(ITEMS).find(i => ITEMS[i].ammo && ITEMS[i].ammo !== 'naboje762' && ITEMS[i].mag)!;
over(!!PUSKA && !!REV, 'dvě zbraně různé ráže');
for (const [id, o] of STR)
  for (const hold of ['zbran', 'zbran2'] as const)
    for (const obr of [false, true]) {
      const G = svet(false);
      // prázdná puška a k ní jen cizí náboje, nabitý revolver s vlastními
      S.eq[obr ? 'zbran2' : 'zbran'] = zbran(PUSKA, 0);
      S.eq[obr ? 'zbran' : 'zbran2'] = zbran(REV, 6);
      S.hold = hold;
      S.inv = [kusy('naboje762', 8)];
      S.zak = [zak('naboje762', 8, 'batoh')];
      const m = RZ.smi({ ...o, dov: undefined, a: undefined, um: undefined } as Vol, G, 'ulice' as any),
        co = `${id}: ${o.cs}, v ruce ${it(S.eq[hold]!).cs}`;
      over(m.ok && m.im === REV && !m.cizi, `${co}: bere ${m.im}, cizích ${m.cizi}`);
      RZ.zaplat({ strel: o.strel } as Vol, 'ulice' as any, G);
      over(vZasilce('naboje762') === 8 && pocet(S.inv, 'naboje762') === 8, `${co}: ze zásilky zbylo ${pocet(S.inv, 'naboje762')}`);
      over([S.eq.zbran, S.eq.zbran2].find(s => s!.i === REV)!.z === 6 - o.strel!, `${co}: v revolveru ${S.eq.zbran2?.z}`);
      // jen cizí náboje: jde to, ale řekne se to předem i s počtem
      delete S.eq.zbran2;
      S.eq.zbran = zbran(PUSKA, 0);
      S.hold = 'zbran';
      const c = RZ.smi({ strel: o.strel, cs: 'x', p: 100 } as any, G, 'ulice' as any);
      over(c.ok && c.cizi === o.strel, `${co}: o zásilce mlčí (${c.cizi})`);
      over(/zásilce/.test(stoji({ ...o, da: undefined, jid: undefined } as any, c)), `${co}: nápověda o zásilce mlčí`);
      // vlastní doma ve skladu mají přednost před cizími v batohu
      S.store = [kusy('naboje762', 5)];
      G.isHome = () => true;
      const e = RZ.smi({ strel: o.strel, cs: 'x', p: 100 } as any, G, 'parta' as any);
      if (e.ok && !e.cizi) {
        RZ.zaplat({ strel: o.strel } as Vol, 'parta' as any, G);
        over(pocet(S.inv, 'naboje762') === 8 && pocet(S.store, 'naboje762') === 5 - o.strel!, `${co}: doma vzal z batohu`);
      }
    }
{
  // z jednou nabité zbraně v ruce se střílí napřed, i když leží v druhém pouzdře
  const G = svet(false);
  S.eq.zbran = zbran(PUSKA, 5);
  S.eq.zbran2 = zbran(REV, 6);
  for (const h of ['zbran', 'zbran2'] as const) {
    S.hold = h;
    over(RZ.smi({ strel: 1, cs: 'x', p: 100 } as any, G, 'ulice' as any).im === S.eq[h]!.i, `v ruce ${S.eq[h]!.i}, střílí jinou`);
  }
}

// ——— 4. co odejde jmenovitě, jde z vlastních, ať leží kdekoli ———
for (const i of ['chleb', 'konzerva', 'caj'].filter(i => ITEMS[i])) {
  const G = svet();
  S.inv = [kusy(i, 10)];
  S.store = [kusy(i, 3)];
  S.zak = [zak(i, 10, 'batoh')];
  const o = { cs: 'x', p: 100, da: [[i, 2]] } as any;
  const m = RZ.smi(o, G, 'parta' as any);
  if (m.ok) {
    RZ.zaplat(o, 'parta' as any, G);
    over(pocet(S.inv, i) === 10 && pocet(S.store, i) === 1, `${i}: dáno z batohu ${10 - pocet(S.inv, i)}, ze skladu ${3 - pocet(S.store, i)}`);
  }
  if (!ITEMS[i].food) continue;
  S.store = [kusy(i, 3)];
  const j = { cs: 'x', p: 100, jid: 2 } as any;
  if (RZ.smi(j, G, 'parta' as any).ok) {
    RZ.zaplat(j, 'parta' as any, G);
    over(pocet(S.inv, i) === 10 && pocet(S.store, i) === 1, `${i}: snězeno z batohu ${10 - pocet(S.inv, i)}`);
  }
}

// ——— 5. čepice pro sněhuláka ———
{
  const G = svet(false),
    HL = Object.keys(ITEMS).filter(i => ITEMS[i].slot === 'hlava');
  over(HL.length >= 6, `pokrývek hlavy ${HL.length}`);
  for (const i of HL)
    for (const kde of ['hlava', 'batoh']) {
      S.inv = kde === 'batoh' ? [mk(i, 1)] : [];
      S.eq.hlava = kde === 'hlava' ? mk(i, 1) : undefined;
      const o = { cs: 'x', p: 100, cepice: 1 } as any,
        m = RZ.smi(o, G, 'ulice' as any),
        helma = i === 'helma' || i === 'tankukla';
      over(m.ok === !helma, `${i} (${kde}): ${m.ok ? 'bere se jako čepice' : 'nejde dát'}`);
      if (!m.ok) continue;
      const t = stoji(o, m);
      over(t.includes(ITEMS[i].cs.toLowerCase()) && t.includes(kde === 'batoh' ? 'z batohu' : 'z hlavy'), `${i}: ${t}`);
      RZ.zaplat(o, 'ulice' as any, G);
      over(!S.inv.length && !S.eq.hlava, `${i} (${kde}): zůstala`);
    }
}

// ——— 6. sázka je vidět předem a sedí s tím, co hráč prohraje ———
{
  const A = VSE.filter(([, o]) => o.az && o.p < 100 && (o.no?.rub || 0) < 0);
  over(A.length >= 2, `sázek ${A.length}`);
  for (const [id, o] of A) {
    svet(false);
    over(RZ.vSazce(o) === -o.no!.rub! && RZ.vSazce(o) <= o.az!, `${id}: v sázce ${RZ.vSazce(o)}, prohraje ${o.no!.rub}, chce ${o.az}`);
    over(stoji(o, {}).includes(String(RZ.vSazce(o))), `${id}: ${stoji(o, {})}`);
    S.rub = o.az! - 1;
    const m = RZ.smi({ ...o, dov: undefined } as Vol, undefined, 'ulice' as any);
    over(!m.ok && !!m.proc?.includes(`${o.az} ₽`), `${id}: proč to nejde: ${m.proc}`);
  }
}

// ——— 7. výbuch zasáhne každého v dosahu a slyší ho ten, kdo je blízko něj ———
{
  const ID = Object.keys(FOES)
    .filter(i => FOES[i].hp < 200)
    .slice(0, 6);
  for (const id of ID) {
    const { G, f, postav } = boj();
    postav(ID[0], 12, 3);
    const u = postav(id, 9, 3);
    // stojí u toho, ale o hráči neví
    f.foes = f.foes.filter((q: any) => q !== u);
    u.st = 'klid';
    G.klidny = () => false;
    G.zar = G.zar || (() => {});
    const H: any[] = [];
    f.hluk = (n: number, od: any) => H.push([n, od]);
    f.pridej = (q: any) => f.foes.push(q);
    f.dopadneNa = (x: number, z: number, q: any, r: number) => Math.hypot(q.x - x, q.z - z) <= r + 0.5;
    const hp = u.hp,
      d = ITEMS.granat;
    try {
      await f.dopad(d, 9.5, 3, G.me);
    } catch (e) {
      over(false, `${id}: výbuch spadl: ${(e as Error).message}`);
    }
    over(u.hp < hp, `${id}: metr od výbuchu a bez škrábnutí`);
    over(H.length && Math.hypot(H[0][1].x - 9.5, H[0][1].z - 3) < 0.6, `${id}: rána se ozvala jinde ${JSON.stringify(H[0]?.[1]?.x)}`);
  }
}

// ——— 8. dříví do kamen je součást receptu ———
{
  const R = RECEPTY.filter(r => D.NA_OHNI.has(r.id));
  over(R.length > 3, `receptů na ohni ${R.length}`);
  for (const r of R)
    for (const dr of [0, 1, 4]) {
      const G = svet();
      Object.assign(G, { floor: { b: { id: G.c.base.b }, sec: G.c.base.sec, f: G.c.base.floor }, fireNear: () => false });
      G.c.stations = { kamna: 2 };
      G.c.topi = 0;
      for (const [i, n] of D.nutne(r)) add(S.store, kusy(i, n * 3));
      S.store = S.store.filter(s => !['drevo', 'uhli', 'vorkut'].includes(s.i));
      if (D.nutne(r).some(([i]) => ['drevo', 'uhli', 'vorkut'].includes(i))) continue;
      if (dr) S.store.push(kusy('drevo', dr));
      const Z = D.rozpis(G, r);
      if (dr) {
        over(!Z.bezPal || Z.pal.length > 0, `${r.id}: se dřevem chybí topivo`);
        over(
          D.ubude(Z).some(([i, n]) => i === 'drevo' && n >= 1),
          `${r.id}: dřevo do kamen v rozpisu není`
        );
      } else over(Z.bezPal >= 1 && Z.chybi.some(([i]) => i === 'drevo'), `${r.id}: bez topiva a recept nic nechybí`);
      // v teplých kamnech se nepřikládá
      G.c.topi = S.t + 9999;
      const T = D.rozpis(G, r);
      over(!T.pal.length && !T.bezPal, `${r.id}: kamna hoří, a přesto se přikládá`);
    }
}

// ——— 9. čidlo vidí kusy, jak je vidí hráč, a kdo v zimě nepracuje, tomu se nevozí ———
{
  const { G } = nova('vorkuta', 4242) as any,
    Y = G.yard;
  S.store = [];
  for (const i of ['naboje762', 'naboje9', 'naboje12', 'ocel', 'uhli'].filter(i => ITEMS[i])) {
    add(S.store, kusy(i, 47));
    Y.zas.clear();
    over(Y.hodnoty.zasoba(i) === has(S.store, i) && has(S.store, i) === 47, `čidlo ${i}: vidí ${Y.hodnoty.zasoba(i)} ze 47`);
  }
  for (const k of ['kombajn', 'pole', 'tavic'])
    for (const obd of [0, 1, 2, 3])
      for (const snih of [false, true]) {
        Object.assign(Y.env, { obd, snih, spi: false });
        const stoji = k === 'tavic' ? !snih : obd === 0;
        over(Y.odpociva(k) === stoji, `${k}, období ${obd}, sníh ${snih}: odpočívá ${Y.odpociva(k)}`);
        if (stoji) over(!Y.chce({ k, in: {}, hp: 9 }, { tr: [] }).length, `${k}: odpočívá, a přesto chce zásoby`);
      }
  Object.assign(Y.env, { obd: 2, snih: false, spi: false });
  over(!Y.chce({ k: 'kombajn', in: {}, hp: 9 }, { tr: [], pol: [] }).length, 'kombajn bez polí chce vodu');
}

// ——— 10. síla po cestě ve voze: co karta slíbí, to ve voze opravdu ubude a přibude ———
for (const nrg of [95, 60, 22])
  for (const den of [0.2, 0.6, 1.5])
    for (const vag of [undefined, ['spaci']]) {
      svet();
      S.nrg = nrg;
      const r = silaVeVoze(vag, den * 1440);
      over(r.bdi >= 0 && r.spi >= r.bdi && r.spi <= 100, `síla ${nrg}, ${den} dne, ${vag}: ${JSON.stringify(r)}`);
      over(Math.abs(r.spi - Math.min(100, Math.max(r.bdi, nrg + SPANEK * den * 24))) <= 1, `prospaná cesta ${nrg}/${den}: ${r.spi}`);
    }
konec();
