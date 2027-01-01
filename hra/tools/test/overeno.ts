// Co hráč čte, než se rozhodne, to pak dostane: granát přímo na soupeře, nový signál, vagon pro Strojvůdce a značka u odložených věcí.
import { S, add, kusy, mk } from '../../src/core/state';
import { ITEMS } from '../../src/data/items';
import { sance } from '../../src/ui/tip';
import { prinosy } from '../../src/ui/prinosy';
import { noveCidlo, rozsvit, vychoziSignal, SIGNALY } from '../../src/game/rizeni';
import { chybiRuce, dopad, planCesty, samVlak, zaplatCestu } from '../../src/game/doprava';
import { HROMADKA, kolikJe, odlozeno, prepisOdl, zapis } from '../../src/game/odlozene';
import { AUT } from '../../src/data/auta';
import { VAG } from '../../src/data/vagony';
import { mista } from '../../src/game/misto';
import { boj, konec, nova, over } from './svet';

// ——— 1. granát: kdo stojí vedle cíle, ten je v popisku, ať se míří na soupeře nebo na zem ———
for (const d of Object.values(ITEMS).filter(d => d.hod))
  for (const [x, z] of [
    [7, 3],
    [9, 4],
    [5, 3]
  ]) {
    const { G, f, postav, parta } = boj() as any,
      cil = postav('lupic', 8, 3),
      druh = parta(x, z);
    f.my = true;
    f.hazi = mk(d.id, 1);
    S.inv = [f.hazi];
    const [moji] = f.kohoHod(cil.x, cil.z),
      r = sance(cil, { G } as any).r!.find(q => q[0] === 'odnese to i');
    over(!!r === !!moji.length, `${d.cs}, ${druh.name || 'parťák'} na ${x},${z}: popisek ${r?.[1]}, zasáhne ${moji}`);
    over(
      moji.every((n: string) => String(r?.[1]).includes(n)),
      `${d.cs}: v popisku chybí ${moji}`
    );
  }

// ——— 2. nový signál čeká na barvu, která už něco hlídá, a nikdy sám na sebe ———
{
  const P = (i: string) => ({ p: [noveCidlo('z', i)] }) as any;
  for (let n = 0; n < SIGNALY.length; n++) {
    const L = SIGNALY.map(() => ({ p: [] })) as any[];
    L[n] = P('uhli');
    over(vychoziSignal(L) === n, `svítit umí jen ${n}, nový čeká na ${vychoziSignal(L)}`);
    over(vychoziSignal(L, n) !== n, `signál ${n} čeká sám na sebe`);
    over(vychoziSignal([], n) !== n, `prázdný signál ${n} čeká sám na sebe`);
  }
  over(noveCidlo('s', '', 3).s === 3, 'čidlo si barvu nevzalo');
  over(Array.isArray(rozsvit([], {} as any)), 'signály bez nastavení');
}

// ——— 3. Strojvůdci vagon s lidmi navíc ruce neslibuje, protože mu žádné nechybějí ———
const RUK = Object.values(VAG).filter(v => v.d.ruce),
  STROJ = Object.keys(AUT).filter(t => (AUT[t].lidi || 1) > 1);
over(RUK.length && STROJ.length, 'není co zkoušet');
for (const sam of [false, true]) {
  nova('vorkuta', 4242);
  if (sam) S.umi.push('rizVlak');
  over(samVlak() === sam, 'schopnost Strojvůdce se nečte');
  for (const t of STROJ) over(chybiRuce(t) > 0 !== sam, `${t}: ${sam ? 'Strojvůdci' : 'samotnému'} chybí ${chybiRuce(t)}`);
  for (const v of RUK) {
    const marne = prinosy(v.id, [], 0, samVlak()).some(p => /Jako Strojvůdce/.test(p[3]));
    over(marne === sam, `${v.cs}: ${sam ? 'neřekne, že to Strojvůdce nepotřebuje' : 'mluví o Strojvůdci, i když jím hráč není'}`);
  }
}

// ——— 4. odložené věci: počítá se jen hráčovo, a když si to vezme, značka zmizí ———
{
  const { G } = nova('vorkuta', 4242) as any,
    c = G.c,
    k = '3/0/2:s1';
  c.boxes = { [k]: [kusy('uhli', 9), mk('chleb', 2)] };
  const dej = (i: string, n: number) => {
    const s = kusy(i, n);
    add(c.boxes[k], { ...s });
    zapis(c, k, s);
  };
  const moje = () =>
    odlozeno(c)
      .flatMap(o => o.L.map(s => s.i + s.n))
      .join(' ');
  dej('drevo', 4);
  over(moje() === 'drevo4', 'cizí uhlí se počítá za hráčovo: ' + moje());
  dej('uhli', 3);
  over(/uhli3/.test(moje()) && /drevo4/.test(moje()), 'přidané uhlí: ' + moje());
  over(/^7 kusů/.test(kolikJe(odlozeno(c)[0].L)), 'na značce je ' + kolikJe(odlozeno(c)[0].L));
  // část si vezme zpátky: cizí zůstane, hráčova ubude až pod počet
  c.boxes[k].find((s: any) => s.i === 'uhli').n = 2;
  over(/uhli2/.test(moje()), 'víc, než tam je: ' + moje());
  over(odlozeno(c)[0].v!.get(2)!.join() === k, 've kterém patře a skříni: ' + [...odlozeno(c)[0].v!]);
  // přejmenovaná skříň zápis neztratí
  const novy = '3/0/2:s9';
  c.boxes[novy] = c.boxes[k];
  delete c.boxes[k];
  c.odl = [novy];
  prepisOdl(c, q => (q === k ? novy : q));
  over(/drevo4/.test(moje()) && !/chleb/.test(moje()), 'po přejmenování: ' + moje());
  // všechno svoje zpátky: skříň je dál plná, značka ne
  c.boxes[novy] = [kusy('chleb', 2)];
  over(moje() === '' && !c.odl && !c.odlM, 'značka po vybrání zůstala: ' + moje());
  over(!mista(G).some(m => m.id.startsWith('odl')), 'značka je dál na plánu');
  // hromádka na ulici je celá jeho
  const h = ['pytel', 'ulice', '20,20', HROMADKA].join('|');
  c.boxes[h] = [kusy('ropa', 5)];
  zapis(c, h);
  over(moje() === 'ropa5', 'hromádka: ' + moje());
}

// ——— 5. odpočatost na kartě cesty je přesně ta, se kterou hráč dorazí, a cesta únavou nikdy nezabije ———
for (const nrg of [90, 50, 12, 3])
  for (const kam of ['inta', 'salechard', 'pecora', 'moskva']) {
    const { G } = nova('vorkuta', 4242) as any;
    S.nrg = nrg;
    S.hp = 100;
    add(S.inv, kusy('tusonka', 60));
    const c = planCesty(G, kam, null);
    if (!c || c.ne || !c.den) continue;
    const slib = dopad(c).nrg,
      bude = (c.den < 0.4 ? 'krátká ' : 'dlouhá ') + kam;
    zaplatCestu(G, c);
    over(Math.round(S.nrg) === slib, `${bude}, na začátku ${nrg}: slíbeno ${slib}, je ${S.nrg}`);
    over(S.nrg >= Math.min(nrg, 5), `${bude}: dorazí s ${S.nrg}`);
  }
// stejná cesta zkrácená na pár hodin: unaví, nikdy neosvěží
for (const nrg of [90, 30, 4])
  for (const den of [0.1, 0.33, 0.39]) {
    const { G } = nova('vorkuta', 4242) as any;
    add(S.inv, kusy('tusonka', 60));
    const c = { ...planCesty(G, 'inta', null), den, jidlo: 0 } as any;
    S.nrg = nrg;
    const slib = dopad(c).nrg;
    zaplatCestu(G, c);
    over(Math.round(S.nrg) === slib && slib <= nrg && slib >= Math.min(nrg, 5), `${den} dne s ${nrg}: slíbeno ${slib}, je ${S.nrg}`);
  }
konec();
