// Nálezy ze společné prohlídky mechanik: co se rozbilo až tehdy, když se dvě věci potkaly.
import '../../src/game/mesto';
import '../../src/game/vzhledy';
import { S, add, mk, volne } from '../../src/core/state';
import { SPD } from '../../src/game/units';
import * as D from '../../src/game/doprava';
import * as C from '../../src/game/cestuj';
import * as P from '../../src/game/paluba';
import * as J from '../../src/game/jizda-vlaku';
import * as OB from '../../src/game/obyvatele';
import { KONEC, prekvapeni, rozestup } from '../../src/ui/cesta';
import { kapacita, zabira } from '../../src/game/obchod';
import { hledany, vUkolech } from '../../src/game/ukoly';
import { zaplat } from '../../src/game/rezie';
import { VYS, volby, vysli } from '../../src/game/vysilani';
import { rng } from '../../src/core/rng';
import { soucetV } from '../../src/data/vagony';
import { auto, boj, kolej, konec, nova, over, pocet } from './svet';

SPD.sim = true;

// ═════════ 1. hledá se někdo v bytě, který mezitím zabral hráč: hledání se přestěhuje i s ním ═════════
for (const m of ['saratov', 'vorkuta'])
  for (const osud of ['zije', 'mrtvy', 'vzkaz']) {
    const { G } = nova(m, 4242),
      k0 = G.volnyByt();
    S.ukoly = [
      { id: 'u1', k: 'najit', kdo: 'x', cs: 'Najít bratra', ic: 'quest', n: 1, h: 0, mesto: S.city, od: S.t, osud, jm: 'Ivan', key: k0 }
    ] as any;
    const u = S.ukoly![0] as any,
      hromadky = () => Object.keys(G.c.boxes).filter(k => k.startsWith('pytel|') && /: Ivan$/.test(k));
    if (osud === 'zije') G.adresat(k0);
    else vUkolech.byt(G, k0);
    over(hromadky().length === (osud === 'zije' ? 0 : 1), `${m} ${osud}: na začátku ${hromadky().length} hromádek`);
    // vchod teď patří hráči
    G.c.own.push(k0);
    (G.c.houses[k0.split('/').slice(0, 2).join('/')] ||= {} as any).mine = true;
    G.srovnejUkoly();
    over(u.key && u.key !== k0, `${m} ${osud}: hledá se pořád v hráčově bytě`);
    if (osud === 'zije') {
      const id = G.c.adr?.[u.key];
      over(!!id && hledany(G, id) === u, `${m}: hledaný se do nového bytu nepřestěhoval`);
    } else {
      over(!hromadky().length, `${m} ${osud}: stará hromádka zůstala: ${hromadky()}`);
      vUkolech.byt(G, u.key);
      over(
        hromadky().length === 1 && hromadky()[0].startsWith(`pytel|${u.key.split('/').slice(0, 3).join('/')}|`),
        `${m} ${osud}: v novém bytě ${hromadky()}`
      );
    }
    // uložená hra, kde se hledaný ztratil už dřív, se srovná sama
    if (osud === 'zije') {
      delete G.c.adr[u.key];
      G.srovnejUkoly();
      over(!!G.c.adr?.[u.key], `${m}: ztracený hledaný se nevrátil`);
    }
  }
// ═════════ 2. čepice daná z hlavy zmizí i na postavě ═════════
for (const kde of ['hlava', 'batoh']) {
  const { G } = nova('vorkuta', 4242);
  let obleceno = 0;
  G.dress = () => obleceno++;
  S.inv = kde === 'batoh' ? [mk('usanka', 1)] : [];
  S.eq.hlava = mk('usanka', 1);
  zaplat({ cepice: 1 } as any, undefined, G);
  over(!!S.eq.hlava === (kde === 'batoh') && obleceno === +(kde === 'hlava'), `čepice z ${kde}: na hlavě ${!!S.eq.hlava}, překresleno ${obleceno}×`);
}
// ═════════ 3. do rádia se neříká nulová vzdálenost, ani když hráč nikde nebydlí ═════════
for (const bez of [false, true]) {
  let vet = 0,
    vse = '';
  for (let i = 0; i < 12; i++) {
    const { G } = nova('saratov', 100 + i);
    if (bez) for (const c of Object.values(S.cities) as any[]) ((c.base = { b: -1 }), (c.own = []), (c.houses = {}));
    S.pasky = ['povolzi', 'sever', 'stred'];
    for (const id of volby('vez')
      .filter(v => !v.ne)
      .map(v => v.id)) {
      const v = vysli(G, id, 'vez');
      const t = JSON.stringify(v);
      vet += t.length;
      vse += t;
      over(!/\b0 km/.test(t), `${bez ? 'bez domova' : 'doma'} ${id}: ${t.match(/.{0,40}\b0 km.{0,20}/)?.[0]}`);
    }
  }
  over(vet > 500 && /\d km/.test(vse), 'rádio nikomu neřekne, jak je daleko');
}
// ═════════ 4. přepad na ranveji a rozestupy: co je naplánované, to se cestou opravdu stane ═════════
{
  const r = rng(5);
  for (let i = 0; i < 3000; i++) {
    const L = Array.from({ length: r.int(1, 7) }, () => ({ k: r.f(0.1, 0.97) })),
      n = L.length;
    rozestup(L);
    over(L.length === n && L.every(q => q.k <= KONEC && q.k > 0), `rozestup ${i}: ${L.map(q => q.k.toFixed(2))}`);
    over(
      L.every((q, j) => !j || q.k - L[j - 1].k >= 0.0699),
      `rozestup ${i}: moc u sebe ${L.map(q => q.k.toFixed(2))}`
    );
  }
  for (const t of ['an2', 'uaz']) {
    const { G } = nova('vorkuta', 4242),
      a = auto(t, 'a', 'vorkuta');
    S.auta = [a];
    S.store = [mk('kanystr', 400), mk('ropa', 400)];
    const c = D.planCesty(G, 'inta', a);
    Object.assign(c, { neb: 100, led: 0, por: 0, noc: false });
    let bylo = 0;
    for (let i = 0; i < 80; i++) {
      const L = prekvapeni(G, c, async () => {}, () => false); // prettier-ignore
      rozestup(L);
      bylo += +L.some(q => q.zem && q.k <= KONEC);
    }
    over(bylo === 80, `${t}: jistý přepad se stal ${bylo}× z 80`);
  }
}
// ═════════ 5. přitopit zásilkou se smí jen na té cestě, u které to hráč dovolil ═════════
for (const cim of ['pesky', 'uaz']) {
  const { G } = nova('vorkuta', 4242);
  S.auta = [auto('uaz', 'u', 'vorkuta', { nad: 0.5, nak: [mk('kanystr', 12)] })];
  S.store = [mk('chleb', 60)];
  S.umi.push('rizSnih');
  S.topSv = 1;
  const c = D.planCesty(G, 'inta', cim === 'uaz' ? S.auta[0] : null);
  over(!c.ne, `${cim}: cesta nejde: ${c.ne}`);
  C.cestuj(G, c);
  over(!S.topSv, `${cim}: dovolení přitopit zásilkou zůstalo i po cestě`);
}
// ═════════ 6. skleník ve vlaku: přepravka čeká i po dlouhé cestě a do plného vlaku se neslibuje ═════════
{
  const { G, a } = kolej('vorkuta', ['sluzba', 'sklenik']);
  const u = auto('uaz', 'u', 'vorkuta', { nad: 0.5, nak: [mk('kanystr', 12)] });
  S.auta.push(u);
  S.parta = [];
  S.store = [mk('chleb', 90), mk('kanystr', 80)];
  S.umi.push('rizSnih');
  over(!a.zral, 'úroda čeká dřív, než dozrála');
  const d = S.t;
  C.cestuj(G, D.planCesty(G, 'moskva', u));
  over(S.t - d > 1440 && a.zral! > 0, `po ${((S.t - d) / 1440).toFixed(1)} dnech cesty přepravka ${a.zral ? 'čeká' : 'nečeká'}`);
}
// co uzrálo, to čeká: přestavba vlaku úrodu z minulé noci nezdvojí ani neztratí
{
  const V = (n: number) => ['sluzba', 'nakladni', ...Array(n).fill('sklenik')],
    kusu = (n: number) => P.uroda({ vag: V(n) } as any).reduce((x, q) => x + q[1], 0);
  for (let noc = 0; noc < 4; noc++)
    for (let pak = 0; pak < 4; pak++) {
      const { G, a } = kolej('vorkuta', V(noc));
      G.ui.toast = () => {};
      P.zrajeBezHrace();
      a.vag = V(pak);
      const T: string[] = [];
      G.ui.toast = (t: string) => T.push(t);
      J.nastup(G, a);
      const ma = ['okurky', 'brambory'].reduce((n, i) => n + pocet(S.store, i), 0);
      over(ma === kusu(noc), `skleníků přes noc ${noc}, při nástupu ${pak}: naloží se ${ma}, dozrálo ${kusu(noc)}`);
      over(!T.some(t => /není ji kam/.test(t)) && T.some(t => /dozrálo/.test(t)) === noc > 0, `skleníků ${noc} → ${pak}: ${T.join(' / ')}`);
      over(!a.zral, 'přepravka je jen jedna');
      // další noc už podle toho, co veze teď
      S.vlak = undefined;
      P.zrajeBezHrace();
      P.zrajeBezHrace();
      over((a.zral || 0) === soucetV(V(pak), 'zel'), `druhá noc: ${a.zral}`);
    }
}
for (const misto of ['prázdno', 'kousek', 'plno']) {
  const { G, a } = kolej('vorkuta', ['sluzba', 'sklenik']);
  P.zrajeBezHrace();
  const U = P.uroda(a),
    chce = U.reduce((n, q) => n + q[1], 0);
  if (misto !== 'prázdno') {
    add(a.nak, mk('ocel', Math.floor(kapacita(a) - zabira(a))));
    for (let i = 0; i < 9999 && kapacita(a) - zabira(a) >= 0.02; i++) add(a.nak, mk('hrebiky', 1));
    // uvolní se místo právě na jednu okurku
    if (misto === 'kousek') {
      const o = a.nak.find((s: any) => s.i === 'ocel');
      o.n -= 1;
      while (kapacita(a) - zabira(a) >= 2 * 0.5 && a.nak.length < 400) add(a.nak, mk('hrebiky', 1));
    }
  }
  const T: string[] = [];
  G.ui.toast = (t: string) => T.push(t);
  const bylo = U.reduce((n, [i]) => n + volne(a.nak, i), 0);
  J.nastup(G, a);
  const pribylo = U.reduce((n, [i]) => n + pocet(S.store, i), 0) - bylo,
    t = T.find(x => /skleník/i.test(x)) || '',
    slib = [...t.matchAll(/(\d+)× (?!\s*$)/g)].filter(m => !t.slice(0, m.index).endsWith('nevešlo se ')).reduce((n, m) => n + +m[1], 0);
  over(slib === pribylo, `${misto}: hláška „${t}“, naloženo ${pribylo}`);
  over(!!a.zral === !pribylo, `${misto}: přepravka ${a.zral ? 'čeká' : 'zmizela'}, naloženo ${pribylo} z ${chce}`);
  if (misto === 'prázdno') over(pribylo === chce, `naloženo ${pribylo} z ${chce}`);
  if (misto === 'plno') over(!pribylo && /počká/.test(t), `plný vlak: „${t}“`);
}
// ═════════ 7. dětí není nikdy víc než lidí ═════════
{
  const { G } = nova('vorkuta', 4242);
  Object.assign(G.c, { lidi: 2, deti: 5 });
  OB.denLidi(G, G.c, [], () => {}, true);
  over(G.c.deti <= Math.max(2, G.c.lidi), `dětí ${G.c.deti}, lidí ${G.c.lidi}`);
}
// ═════════ 8. náhled hodu se jen ptá: nic přitom nehlásí ═════════
{
  const { G, f, postav } = boj() as any;
  postav('lupic', 3, 0);
  let vet = 0;
  const f0 = G.ui.float;
  G.ui.float = () => vet++;
  f.hazi = mk('svetlice', 1);
  S.eq.oblicej = mk('svarbryle', 1);
  for (let i = 0; i < 5; i++) over(f.odnesu(G.me.x, G.me.z) === '', `s brýlemi hrozí ${f.odnesu(G.me.x, G.me.z)}`);
  over(!vet, `náhled hodu vyhodil ${vet} hlášek`);
  delete S.eq.oblicej;
  over(/nevidíš/.test(f.odnesu(G.me.x, G.me.z)), 'bez brýlí se nevaruje');
  G.ui.float = f0;
}
over(VYS.drzi > 0, '');
konec();
