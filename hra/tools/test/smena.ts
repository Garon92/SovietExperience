// Směna za pultem: když se u něj láme den, nikdo za hráče neprodává, a koho doma nechá, ten prodá zase až po něm.
// Co se nabízí přes pult navíc, patří do téhož oddělení, a potvrzení ukáže obě věci.
import { S, add, dayN, it } from '../../src/core/state';
import { KRAJE_SVAZU } from '../../src/data/kraje';
import { ITEMS } from '../../src/data/items';
import { OBORY } from '../../src/data/kram';
import * as K from '../../src/game/kram';
import * as P from '../../src/game/pult';
import { denLidi } from '../../src/game/obyvatele';
import { konec, nova, osoba, over } from './svet';

const kramV = (G: any, l: number, t: number): any => {
    S.store = [
      { i: 'chleb', n: 100 },
      { i: 'uhli', n: 100 }
    ] as any;
    S.inv = [];
    Object.assign(G.c, { lidi: 35, crew: [], kasa: 0 });
    S.lvl = 12;
    S.t = t;
    return (S.kram = {
      m: S.city, p: [20, 20, 0], l, jm: 'ЗАРЯ', b: 0, Z: [], c: {}, d: {}, t: S.t, pov: 75, D: [], dn: [0, 0, 0, 0], den: dayN(), ch: {}, pr: {}, ob: [], dl: []
    } as any); // prettier-ignore
  },
  dej = (k: any, i: string, n = 20) => {
    const s = add(S.store, { i, n } as any);
    over(K.vystav(S.store, s, n) === n, `${i}: nedalo se vystavit`);
    return k.Z.find((q: any) => q.i === i);
  },
  kusu = (k: any) => k.Z.reduce((a: number, s: any) => a + s.n, 0);
let noci = 0,
  bezHrace = 0;
for (const { start } of KRAJE_SVAZU)
  for (const l of [1, 2, 3])
    for (const sam of [true, false]) {
      const { G } = nova(start, 4242) as any;
      const noc = (hrac: boolean) => {
        const k = kramV(G, l, 17 * 1440 + 1436);
        if (!sam) G.c.crew = [osoba(G, 1, { job: 'prodava', ver: 70, mood: 0, dov: { obc: 60 } })];
        K.naObor(G, 'leky');
        for (const i of ['obvaz', 'prasky', 'jod', 'penicilin', 'zelenka', 'lekarnicka']) dej(k, i);
        K.cenaRegalu(k, 'leky', -0.5);
        k.hud = S.t + 1440;
        if (hrac) over(P.stoupniSi(G), `${start}: za pult to nejde`);
        const mel = S.rub,
          bylo = kusu(k),
          N: string[] = [];
        S.t += 40;
        K.denKram(N);
        over(dayN() === 19 && k.den === 19, `${start}: den se nezlomil`);
        denLidi(G, G.c, N, (i: string, n: number) => add(S.store, { i, n } as any), true);
        P.kramTick(G, 1 / 60);
        const o = { k, ubylo: bylo - kusu(k), rub: S.rub - mel - (G.c.kasa || 0) };
        return o;
      };
      const a = noc(true);
      over(a.ubylo === 0 && Math.abs(a.rub) < 0.5, `${start}, krám ${l}: o půlnoci se za hráče prodalo ${a.ubylo} ks za ${a.rub}`);
      over(a.k.D.length === 1 && a.k.dn[1] === 0, `${start}: kniha za půlnoc ${JSON.stringify(a.k.D)} ${a.k.dn}`);
      // hráč odejde: krám zase běží od téhle chvíle, ne zpětně
      P.odejdi(G);
      over(a.k.t === S.t, `${start}: po odchodu se dohání, co hráč odstál`);
      noci++;
      // a bez hráče se o půlnoci prodává dál jako vždycky
      bezHrace += noc(false).ubylo;
      P.odejdi(G);
    }
over(noci === KRAJE_SVAZU.length * 6, `nocí ${noci}`);
over(bezHrace > 5, `bez hráče se v noci neprodalo skoro nic: ${bezHrace}`);
// navíc se nabízí jen to, co do krámu patří, a v potvrzení je obojí
let nabidek = 0,
  obojich = 0;
for (const [obor, a, b] of [
  ['jidlo', 'cukr', 'voda'],
  ['leky', 'obvaz', 'jod'],
  ['odev', 'usanka', 'vatnik'],
  ['odev', 'dziny', 'vatnik'],
  ['starina', 'odznak', 'kniha'],
  ['lov', 'naboje9', 'naboje12'],
  ['dilna', 'drat', 'prkna'],
  ['', 'cukr', 'voda']
])
  for (const l of [1, 2, 3]) {
    const { G } = nova('tula', 4242) as any,
      k = kramV(G, l, 17 * 1440 + 700);
    if (obor) K.naObor(G, obor);
    G.c.lidi = 70;
    for (const i of [a, b, 'kniha', 'sul'])
      if (!k.Z.some((s: any) => s.i === i) && k.Z.length < 6) K.cenaVeci(k, dej(k, i, ITEMS[i].slot ? 1 : 20), -0.5);
    for (let i = 0; i < 260; i++) {
      const h = P.dalsi(G);
      if (!h || h.typ !== 'kup') continue;
      const v = h.volby.find(x => x.cs.startsWith('Nabídnout i'));
      if (!v) continue;
      const [s, q] = v.da!.map(x => x[0]),
        m = s.n,
        n = q.n;
      nabidek++;
      over(K.katK(obor || undefined, s.i) === K.katK(obor || undefined, q.i), `${obor}: k ${s.i} se nabízí ${q.i}`);
      if (obor && OBORY[obor].kat.includes(K.katK(obor, s.i))) over(K.doOboru(k, q.i), `${obor}: nabízí se ${q.i}, které sem nepatří`);
      const o = v.f();
      if (q.n < n) {
        obojich++;
        over(o.dal?.i === s.i && o.dal2?.i === q.i && o.dal2?.n === 1, `${obor}: potvrzení ukazuje ${o.dal?.i} a ${o.dal2?.i} místo ${s.i} a ${q.i}`);
      } else over(!o.dal2, `${obor}: potvrzení ukazuje ${o.dal2?.i}, a nikdo to nekoupil`);
      if (s.n < m) s.n = m;
      if (!k.Z.includes(s)) k.Z.push(s);
      if (q.n < n) q.n = n;
      if (!k.Z.includes(q)) k.Z.push(q);
    }
  }
void it;
over(nabidek > 60 && obojich > 20, `nabídek ${nabidek}, obojí ${obojich}`);
konec();
