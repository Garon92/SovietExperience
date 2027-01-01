// Co hra slíbí předem, to se pak stane: cena v jiném městě, tempo haly, splněné přání, věrnost, nálada i natočení skříně.
import { S, has, maxHp, kusy, mk, prizen } from '../../src/core/state';
import { MESTO } from '../../src/data/cities';
import { ZBOZI } from '../../src/data/zbozi';
import { ITEMS } from '../../src/data/items';
import { STAVBY } from '../../src/data/vyroba';
import { SIT } from '../../src/data/situace';
import { PROPS } from '../../src/world/props';
import { Floor } from '../../src/world/interior';
import { Zarid } from '../../src/ui/zarid';
import * as O from '../../src/game/obchod';
import { splnDruhovi, pribyloVer, verNavic, moznostiDruh } from '../../src/game/druh';
import { vUkolech } from '../../src/game/ukoly';
import { ucin } from '../../src/game/rezie';

import { vyrobyHaly } from '../../src/game/tovarna';
import { rozsviceno } from '../../src/game/obyvatele';
import { setri, vKrabici } from '../../src/game/yard';
import { konec, nova, osoba, over, presun } from './svet';

// ═════════ cena v jiném městě je ta, kterou tam hráč dostane ═════════
{
  let prodal = 0,
    koupil = 0,
    prodelal = 0;
  const MESTA = Object.keys(MESTO).filter(m => MESTO[m].pop > 1 && m !== 'vorkuta');
  for (let j = 0; j < 36; j++) {
    const m = MESTA[(j * 37) % MESTA.length],
      doma = [0, 100, 40][j % 3],
      tam = [100, 0, -30][j % 3],
      { G } = nova('vorkuta', 4242);
    S.rod = j % 4 ? 'sever' : 'asie';
    S.umi = j % 5 ? [] : ['obcJediny'];
    S.pov = { 'm:vorkuta': doma, ['m:' + m]: tam };
    O.zapisCeny(m);
    const slib = ZBOZI.map(z => ({ z, B: O.bedna(z.id, m, false), C: O.bedna(z.id, m, true), K: O.kamS(z.id, 3) }));
    for (const { z, B } of slib)
      if (B?.n) over(B.tady === O.naCenu(O.cenaProdeje(kusy(z.i, B.n), B.n)), `${m}, ${z.id}: „tady by dali“ ${B.tady} neplatí`);
    presun(G, m);
    for (const { z, B, C, K } of slib) {
      if (B?.n) {
        const je = O.naCenu(O.cenaProdeje(kusy(z.i, B.n), B.n));
        prodal++;
        over(Math.abs(je - B.prodej) <= 1, `${m}, ${z.id}, pověst ${doma} → ${tam}: slíbeno ${B.prodej} ₽, dostane ${je} ₽`);
        if (B.prodej < B.koupe) prodelal++;
      }
      if (C?.n) {
        const je = O.naCenu(O.cenaKoupe(z.i, C.n));
        koupil++;
        over(Math.abs(je - C.koupe) <= 1, `${m}, ${z.id}, pověst ${doma} → ${tam}: nákup slíben za ${C.koupe} ₽, stojí ${je} ₽`);
      }
      if (K?.mesto === m) {
        const je = K.prodat ? O.cenaProdeje(kusy(z.i, K.n), K.n) : O.cenaKoupe(z.i, K.n);
        over(Math.abs(je - K.tam) <= Math.max(1, je * 0.01), `${m}, ${z.id}: rada na trhu slibuje ${K.tam.toFixed(1)}, je to ${je.toFixed(1)}`);
      }
    }
  }
  over(prodal > 200 && koupil > 100 && prodelal > 20, `prodejů ${prodal}, nákupů ${koupil}, ztrátových ${prodelal}`);
}

// ═════════ hala dělá tolik, kolik má na kartě, za každé vyhlášky ═════════
{
  let meril = 0;
  for (const vyhl of ['', 'brigada', 'tma'])
    for (const hod of [12, 23])
      for (const k of vyrobyHaly() as string[]) {
        for (let rec = 0; rec < STAVBY[k as 'dilna']!.recs!.length; rec++) {
          const { G } = nova('saratov', 777),
            Y = G.yard,
            v = G.c.base.b + '/' + G.c.base.sec,
            h = { k, rec, n: 3, p: 0, st: '', pa: [1, 2, 3] } as any,
            R = STAVBY[k as 'dilna']!.recs![rec];
          S.t = 1440 * 20 + hod * 60;
          G.c.vyhl = vyhl || undefined;
          G.c.haly = { [v]: h };
          Y.y.m = [];
          Y.y.b = [];
          for (const [i, n] of R.in) S.store.push(kusy(i, n * vKrabici(i) * 400));
          Y.index();
          if (R.in.some(([i]: [string, number]) => setri(G.c, i)) || Y.stavHaly(v, h) !== 'jede') continue;
          const slib = Y.halaZaMin(v, h, G.yspeed()),
            davka = R.n * vKrabici(R.out);
          // měří se, dokud je kam dávat a dokud nejsou hotové aspoň čtyři várky; rozdělaná se počítá taky
          const hotovo = () => has(S.store, R.out) + h.p * davka;
          let minut = 0,
            kusu = 0;
          while (minut < 14 && kusu < davka * 4) {
            Y.run(5, G.yspeed());
            if (Y.stavHaly(v, { ...h, p: 0 }) !== 'jede') break;
            minut += 5 / 60;
            kusu = hotovo();
          }
          if (minut < 0.2 || (G.yspeed() && kusu < davka)) continue;
          const je = kusu / minut;
          meril++;
          over(
            Math.abs(je - slib) <= slib * 0.03 + 0.01,
            `${k}/${R.out}, ${vyhl || 'bez vyhlášky'} v ${hod} h: na kartě ${slib.toFixed(1)}, udělá ${je.toFixed(1)}`
          );
          over((slib === 0) === (vyhl === 'tma' && hod === 23), `${k}/${R.out}, ${vyhl} v ${hod} h: na kartě ${slib}`);
        }
      }
  over(meril > 12, `změřeno jen ${meril} hal`);
}

// ═════════ přání je splněné ve chvíli, kdy platí ═════════
for (const hod of [8, 12, 23]) {
  const { G } = nova('vorkuta', 4242),
    q = osoba(G, 3);
  S.parta = [q];
  S.t = 1440 * 12 + hod * 60;
  const sv = { id: 'u1', k: 'svetlo', n: rozsviceno(G.c) + 1, h: 0, mesto: 'vorkuta', kdo: q.id, cs: 'Okna', ic: 'bulb' } as any,
    kl = { id: 'u2', k: 'klid', n: 1, h: 0, mesto: 'vorkuta', kdo: q.id, cs: 'Klid', ic: 'quiet' } as any,
    dum = Object.values(G.c.houses)[0] as any;
  dum.klid = 20;
  S.ukoly = [sv, kl];
  vUkolech.stav(G);
  over(!sv.hot && !kl.hot, `v ${hod} h: přání se splnilo samo`);
  G.c.dobB = [...(G.c.dobB || []), '9/0/1/1'];
  dum.klid = 85;
  G.checkGoals = Object.getPrototypeOf(G).checkGoals;
  for (const k of ['vsechnyUkoly']) G[k] = () => [];
  G.ui.goal = () => {};
  G.checkGoals();
  over(sv.hot, `v ${hod} h: okna svítí a přání čeká`);
  over(kl.hot, `v ${hod} h: ve vchodě je klid a přání čeká`);
  over(
    moznostiDruh(G, q).some((m: any) => m.id === 'prani' && /hotové/.test(m.cs)),
    `v ${hod} h: hotové přání nejde odevzdat`
  );
}

// ═════════ napsaná věrnost je ta, která přibude ═════════
for (let ver = 0; ver <= 100; ver++)
  for (const zlomek of [0, 0.4]) {
    const { G } = nova('vorkuta', 4242),
      q = osoba(G, 3, { ver: Math.min(100, ver + zlomek) });
    S.parta = [q];
    const k = S.lide[q.id];
    k.prani = 'dluh';
    k.pn = '45';
    const slib = verNavic(q),
      pred = Math.round(q.ver!),
      t = moznostiDruh(G, q).find((m: any) => m.id === 'prani')?.t || '';
    over(slib ? t.includes(`Věrnost +${slib}.`) : !/\+/.test(t), `věrnost ${ver}: slibuje „${t}“, přibude ${slib}`);
    over(splnDruhovi(G, q, [S.inv]) === '', `věrnost ${ver}: pomoct nejde`);
    over(
      Math.round(q.ver!) - pred === slib && pribyloVer() === slib,
      `věrnost ${ver}: slíbeno ${slib}, přibylo ${Math.round(q.ver!) - pred}, napsáno ${pribyloVer()}`
    );
    over(S.rub === 10000 - 45, `věrnost ${ver}: dluh se nezaplatil`);
  }

// ═════════ Věřící drží náladu i po příhodě ═════════
{
  const ZLE = SIT.flatMap((s: any) => (s.o || []).flatMap((o: any) => [o.ok, o.no].filter((f: any) => f?.nal < 0)));
  over(ZLE.length > 5, `příhod, které kazí náladu, je jen ${ZLE.length}`);
  for (const pov of [0, 59, 60, 85])
    for (const f of ZLE) {
      const { G } = nova('vorkuta', 4242),
        q = osoba(G, 3, { mood: 0 });
      S.parta = [q];
      S.pov = { 'f:verici': pov };
      const r = ucin(G, { t: '', nal: f.nal }),
        drzi = prizen('verici') >= 3;
      over(q.mood === (drzi ? 0 : f.nal), `přízeň ${pov}: nálada ${q.mood}, čekalo se ${drzi ? 0 : f.nal}`);
      over((r.f.nal || 0) === q.mood, `přízeň ${pov}: napsáno ${r.f.nal}, stalo se ${q.mood}`);
      over(r.pozn.length === +drzi, `přízeň ${pov}: proč nálada drží, má být napsané (${r.pozn})`);
    }
  // dobrá zpráva potěší vždycky
  const { G } = nova('vorkuta', 4242),
    q = osoba(G, 3, { mood: 0 });
  S.parta = [q];
  S.pov = { 'f:verici': 85 };
  ucin(G, { t: '', nal: 1 });
  over(q.mood === 1, 'dobrá nálada se ztratila');
}

// ═════════ skříň se sama otočí dvířky do volna ═════════
{
  let mist = 0,
    lepsi = 0;
  for (const m of ['vorkuta', 'saratov', 'pskov', 'kyjev', 'riga', 'minsk'].filter(m => MESTO[m])) {
    const { G } = nova(m, 4242),
      b = G.city.blds[G.c.base.b],
      F = new Floor(b, G.c.base.sec, G.c.base.floor, G.c.seed, { kraj: G.c.kraj, own: new Set([G.c.base.flat]) } as any) as any;
    Object.assign(G, { floor: F, lvl: F.lvl });
    const Z: any = Object.defineProperty(Object.create(Zarid.prototype), 'G', { value: G });
    for (const k of ['skrin', 'botnik', 'knihovna'].filter(k => k in PROPS) as any[]) {
      const d = PROPS[k as 'skrin'];
      for (let z = F.lvl.oz; z < F.lvl.oz + F.lvl.h; z++)
        for (let x = F.lvl.ox; x < F.lvl.ox + F.lvl.w; x++) {
          const ma = (ry: number) => {
              const sw = Math.abs(Math.round(Math.sin(ry))) === 1,
                [w, h] = sw ? [d.d, d.w] : [d.w, d.d],
                [X, Y] = [Math.round(x + 0.5 - w / 2), Math.round(z + 0.5 - h / 2)];
              return { jde: !F.smi(k, X, Y, ry), volno: F.celoVolne(k, X, Y, ry) };
            },
            S4 = [0, Math.PI / 2, Math.PI, -Math.PI / 2].map(ma);
          if (!S4.some(q => q.jde)) continue;
          mist++;
          Z.r = 0;
          const q = ma(Z.keZdi(k, x + 0.5, z + 0.5));
          over(q.jde, `${m}, ${k} na ${x},${z}: samo se otočí tak, že postavit nejde`);
          if (S4.some(q => q.jde && q.volno)) over(q.volno, `${m}, ${k} na ${x},${z}: dvířka míří do věci, i když to jde jinak`);
          else lepsi++;
        }
    }
  }
  over(mist > 150, `zkoušeno ${mist} míst`);
  void lepsi;
}
void [maxHp, mk, ITEMS];
konec();
