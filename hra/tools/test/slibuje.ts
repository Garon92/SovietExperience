// Co hra řekne před kliknutím, to potom platí: jak těžký bude batoh po práci venku, kde se která surovina tady opravdu vyrábí,
// která obrana se zvedne, kudy se vyleze z podzemí a kolik podlaží se dá projít.
import { konec, nova, over, pocet, presun, umi } from './svet';
import * as D from '../../src/game/dilna';
import { RECEPTY } from '../../src/data/kraft';
import { ITEMS } from '../../src/data/items';
import { KRAJ } from '../../src/data/kraje';
import { CITIES } from '../../src/data/cities';
import { PORADI, STAVBY } from '../../src/data/vyroba';
import { MYRULES } from '../../src/data/rules';
import { odkudJe, odkudKratce } from '../../src/data/odkud';
import { pravidloT } from '../../src/game/bonusy';
import { obranaM } from '../../src/game/obyvatele';
import { domov } from '../../src/game/svet';
import { nejvys, podlazi } from '../../src/game/obsazeni';
import { odchod, vylezyDole } from '../../src/game/podzemi';
import { MIN_DOMA, MIN_ZEBRIK, minutChuze, odhadChuze, trasa } from '../../src/game/adresa';
import { dilyVeci, druhVeci } from '../../src/data/dilna';
import { Floor } from '../../src/world/interior';
import { jeByty } from '../../src/world/domy';
import { S, add, cityS, hladK, kdyby, kg, kusy, maxKg, mk, mod, zPravidel, type St } from '../../src/core/state';

// ═════════ výroba mimo domov: batoh váží, co slíbila karta, a přes mez nejde nikdy ═══
{
  let zkouseno = 0,
    plnych = 0;
  for (const re of RECEPTY)
    for (const plny of [0, 1]) {
      const { G } = nova('vorkuta', 777),
        zem: St[] = [];
      G.isHome = () => false;
      G.drop = ((_x: number, _z: number, L: St[]) => (zem.push(...L), '')) as any;
      G.pass = ((m: number) => void (S.t += m)) as any;
      S.goals.uvod = 1;
      Object.assign(S.dov, { mec: 90, lec: 90, var: 90 });
      umi('mecDilna');
      S.plany.push(re.id);
      S.inv = [];
      for (const [i, n] of D.nutne(re)) add(S.inv, ITEMS[i].slot ? mk(i, n) : kusy(i, n * 3));
      add(S.inv, kusy('varic', 1));
      // skoro plný batoh: k tomu, co se zpracuje, závaží až k pevné mezi
      if (plny) {
        const zbyva = maxKg() * 1.25 - kg();
        if (zbyva > ITEMS.uhli.kg) add(S.inv, kusy('uhli', Math.floor(zbyva / ITEMS.uhli.kg)));
      }
      const k = D.nejvic(G, re, ITEMS[re.out].slot ? 1 : 3);
      if (!k) continue;
      const B = D.batohPo(G, re, k)!,
        pred = kg(),
        mel = pocet(S.inv, re.out);
      if (!D.vyrobVse(G, re, k)) continue;
      zkouseno++;
      const T = `${re.id} ×${k}${plny ? ' s plným batohem' : ''}`;
      over(Math.abs(kg() - B.kg) < 0.06, `${T}: batoh má vážit ${B.kg.toFixed(2)}, váží ${kg().toFixed(2)}`);
      over(pocet(zem, re.out) === B.zem, `${T}: na zem mělo přijít ${B.zem}, přišlo ${pocet(zem, re.out)}`);
      over(kg() <= Math.max(pred, maxKg() * 1.25) + 0.01, `${T}: batoh ${pred.toFixed(1)} → ${kg().toFixed(1)}, mez ${(maxKg() * 1.25).toFixed(1)}`);
      over(pocet(S.inv, re.out) - mel + pocet(zem, re.out) >= re.n * k, `${T}: něco se ztratilo`);
      if (B.zem) plnych++;
    }
  over(zkouseno > 60, `venku se vyzkoušelo jen ${zkouseno} výrob`);
  over(plnych > 3, `na zem něco přišlo jen ${plnych}×`);
  const { G } = nova('vorkuta', 777);
  G.isHome = () => true;
  over(D.batohPo(G, RECEPTY[0], 1) === null, 'doma jde všechno do skladu, batoh se tam nehlásí');
}
// ═════════ stroj, který to v tomhle kraji neumí, se neukáže jako cesta ═══
{
  const { G } = nova('vorkuta', 777),
    mesto = new Map<string, string>();
  for (const c of CITIES) if (!mesto.has(c.kraj as string)) mesto.set(c.kraj as string, c.id);
  let jinde = 0;
  for (const kraj of Object.keys(KRAJ)) {
    const m = mesto.get(kraj);
    if (!m) continue;
    presun(G, m);
    over(cityS().kraj === kraj, `${m}: kraj ${cityS().kraj} místo ${kraj}`);
    for (const i of Object.keys(ITEMS)) {
      const R = PORADI.flatMap(k => (STAVBY[k]!.recs || []).filter(r => !r.h && (r.out === i || r.b?.[0] === i)).map(r => ({ k, r })));
      if (!R.length) continue;
      const Z = odkudJe(i),
        L = Z.filter(z => z.jak === 'na dvoře');
      for (const z of L) {
        const umi = R.some(({ k, r }) => z.cs.toLowerCase().startsWith(STAVBY[k]!.cs.toLowerCase()) && (!r.kr || r.kr.includes(kraj)));
        over(umi === !z.jinde, `${kraj}, ${i}: „${z.cs}“ ${umi ? 'tu jde a píše se, že ne' : 'tu nejde a nepíše se to'}`);
        over(!z.jinde || /tady ne/.test(z.cs), `${kraj}, ${i}: u „${z.cs}“ chybí, že tady ne`);
        if (z.jinde) jinde++;
      }
      over(new Set(L.map(z => z.cs)).size === L.length, `${kraj}, ${i}: stejná cesta dvakrát`);
      const prvni = Z.findIndex(z => z.jinde);
      over(prvni < 0 || Z.slice(prvni).filter(z => !z.jinde && !z.r).length === 0, `${kraj}, ${i}: napřed se radí, co tu nejde`);
      if (Z.some(z => !z.jinde)) over(!/tady ne/.test(odkudKratce(i)), `${kraj}, ${i}: krátká rada posílá jinam: ${odkudKratce(i)}`);
    }
  }
  over(jinde > 40, `jiný kraj se ukázal jen ${jinde}×`);
}
// ═════════ pravidlo vchodu: obrana města, kde ten vchod stojí ═══
{
  const { G } = nova('vorkuta', 777),
    def = MYRULES.find(r => r.m.def)!;
  for (const m of ['vorkuta', 'inta', 'moskva']) {
    if (m !== 'vorkuta') presun(G, m);
    const c = cityS(),
      h: any = (c.houses['0/0'] ||= {} as any);
    for (const puv of [undefined, MYRULES.find(r => !r.m.def)!.id, def.id]) {
      h.my = undefined;
      const bez = obranaM(c);
      h.my = def.id;
      const s = obranaM(c);
      h.my = puv;
      const t = pravidloT(h, def, c).join(' ');
      over(s > bez, `${m}: pravidlo obranu nezvedlo`);
      over(t.includes(`${bez}\u00a0→\u00a0${s}`), `${m}: karta říká „${t}“, obrana jde z ${bez} na ${s}`);
      over(/osady/.test(t) === (c.id !== domov()), `${m}: „${t}“ mluví o jiném městě`);
      over(h.my === puv, `${m}: zkouška na kartě změnila pravidlo domu`);
    }
    h.my = undefined;
  }
}
// ═════════ teplo a hlad z vlastních domů: kolik je z nich a kolik z oblečení ═══
{
  const { G } = nova('vorkuta', 777),
    teplo = MYRULES.find(r => r.m.heat)!,
    jidlo = MYRULES.find(r => r.m.eat)!,
    c = cityS(),
    bez = mod('heat'),
    hlad = hladK();
  over(zPravidel('heat') === 0, 'bez pravidla hřejí domy');
  c.houses['0/0'] = { ...(c.houses['0/0'] || {}), my: teplo.id } as any;
  c.houses['1/0'] = { ...(c.houses['1/0'] || {}), my: jidlo.id } as any;
  over(zPravidel('heat') === teplo.m.heat, `domy přidají ${zPravidel('heat')}, pravidlo ${teplo.m.heat}`);
  over(Math.abs(mod('heat') - zPravidel('heat') - bez) < 0.01, `oblečení: ${mod('heat') - zPravidel('heat')} místo ${bez}`);
  over(Math.abs(kdyby('eat', -zPravidel('eat'), hladK) - hlad) < 0.01, 'hlad bez domů nesedí');
  over(hladK() < hlad, 'jídlo z domů hlad nezmenšilo');
  presun(G, 'inta');
  over(zPravidel('heat') === 0, 'pravidla platí i v jiném městě');
}
// ═════════ z podzemí: odhad měří ten východ, kterým se opravdu vyleze ═══
{
  let vic = 0;
  for (const m of ['vorkuta', 'moskva', 'kyjev', 'baku', 'sverdlovsk', 'novosibirsk']) {
    const { G } = nova(m === 'vorkuta' ? 'inta' : 'vorkuta', 4242);
    presun(G, m);
    const c: any = G.c,
      pz = c.pz;
    if (!pz?.p?.length) continue;
    const b = G.city.blds[pz.b];
    pz.o = pz.p.map((_: any, i: number) => i);
    const F = (G.floor = new Floor(b, pz.sec, -2, c.seed, { own: new Set(), fixed: {}, kraj: c.kraj, pz } as any));
    G.lvl = F.lvl;
    const R = F.rooms.filter((r: any) => r.cells?.length > 3);
    for (let j = 0; j < 6; j++) {
      const [x, z] = R[(j * 7) % R.length].cells[1];
      if (!F.lvl.free(x, z)) continue;
      G.me.x = x;
      G.me.z = z;
      const V = vylezyDole(G);
      if (!V.length) continue;
      for (const en of G.city.entries.filter((_: any, i: number) => i % 9 === j)) {
        const od = odchod(G, en.out),
          v = vylezyDole(G, en.out)[0],
          T = `${m} ${x},${z} → dům ${en.b}/${en.sec}`;
        over(od.p.join() === v.p.join() && od.zebrik === v.i >= 0, `${T}: odhad ${od.p}, vyleze se ${v.p}`);
        const delky = V.map(q => {
            const p = trasa(G, q.p, en.out);
            return p ? q.c.length + p.length : 1e9;
          }),
          nej = Math.min(...delky),
          p = trasa(G, od.p, en.out);
        if (nej > 1e8 || !p) continue;
        over(od.dole.length + p.length <= nej * 1.12 + 6, `${T}: ${od.dole.length + p.length} kroků, jiným východem ${nej}`);
        if (V.length > 1 && v.i !== V[0].i) vic++;
        const min = minutChuze(G, p, false, od);
        over(Math.abs(min - minutChuze(G, p) - od.dole.length * MIN_DOMA - (od.zebrik ? MIN_ZEBRIK : 0)) < 0.01, `${T}: cesta dole v odhadu chybí`);
        over(odhadChuze(G, p, false, od).sil >= odhadChuze(G, p).sil, `${T}: cesta dole nic nestojí`);
      }
    }
  }
  over(vic > 10, `jiný východ než nejbližší vyšel jen ${vic}×`);
}
// ═════════ podlaží na kartě jsou ta, na která se dá vyjít ═══
{
  const { G } = nova('vorkuta', 777);
  let salu = 0;
  for (const m of ['vorkuta', 'inta', 'moskva', 'kyjev', 'minsk', 'taskent', 'riga', 'omsk']) {
    if (m !== 'vorkuta') presun(G, m);
    for (const b of G.city.blds)
      b.tpl.forEach((_: any, s: number) => {
        const t = podlazi(b, s),
          n = nejvys(b, s) + 1;
        over(t === 'Vysoké přízemí' ? n === 1 : t === `${n} podlaží`, `${m}, dům ${b.no} (${b.kind}): „${t}“, projít jde ${n}`);
        over(!jeByty(b) || t === `${b.top?.[s] ?? b.floors} podlaží`, `${m}, dům ${b.no}: bytový dům má „${t}“`);
        if (t === 'Vysoké přízemí') salu++;
      });
  }
  over(salu > 4, `vysokých sálů je jen ${salu}`);
}
// ═════════ výměna dílu za stejný materiál nic nenabízí ═══
{
  const { G } = nova('vorkuta', 777);
  for (const i of Object.keys(ITEMS)) {
    if (!ITEMS[i].slot || !druhVeci(ITEMS[i])) continue;
    const s = mk(i, 1),
      P = dilyVeci(ITEMS[i]);
    s.o = 50;
    P.forEach((p, j) => {
      const ted = D.dily(s)[j],
        po = D.poVymene(G, s, j, ted);
      over(p.na.includes(ted) || !!po, `${i}: díl ${j} je z něčeho, z čeho se nedělá`);
      over(String(D.dily(po)) === String(D.dily(s)), `${i}: stejný materiál změnil díly`);
    });
  }
}
konec();
