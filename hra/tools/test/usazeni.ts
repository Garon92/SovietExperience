// Kdo se do vlaku vejde, ten pojede: vlastní parta, slíbený odvoz i cizí s jízdenkou se počítají ze stejných míst.
import { S, kusy } from '../../src/core/state';
import { TAH, VAGONY, soucetV } from '../../src/data/vagony';
import { AUT } from '../../src/data/auta';
import { planCesty, cenaOprav, procNeopravis, stropOpravy, spalNaKm } from '../../src/game/doprava';
import { mistV } from '../../src/game/sila-vlaku';
import { svezou } from '../../src/game/ukoly';
import { kupLok, sVozem, V_DEPU } from '../../src/game/depo';
import { kapacita } from '../../src/game/obchod';
import { VYPRAVY, doNavratu, navratPo, vypravy, denVyprav, type TypV } from '../../src/game/vyprava';
import { kolej, konec, nova, osoba, over } from './svet';

// ═════════ stejná místa pro partu, slíbené i cizí ═════════
{
  let jel = 0,
    nejel = 0,
    spolu = 0;
  const SOUPRAVY = [[], ['sluzba'], ...VAGONY.filter(v => v.d.cest && v.id !== 'sluzba').map(v => ['sluzba', v.id]), ['sluzba', 'spaci', 'spaci']];
  for (const t of Object.keys(TAH))
    for (const vag of SOUPRAVY) {
      if (vag.length > TAH[t]) continue;
      const { G, a } = kolej('vorkuta', vag);
      a.t = t;
      a.nak = [kusy('uhli', 400), kusy('ropa', 400), kusy('kanystr', 400)];
      S.store = [kusy('tusonka', 400)];
      const L = Array.from({ length: 12 }, (_, i) => osoba(G, 60 + i)),
        slibeny = osoba(G, 90);
      S.cities.vorkuta.crew = [slibeny];
      for (let parta = 0; parta <= 11; parta++)
        for (const slib of [false, true]) {
          S.parta = L.slice(0, parta);
          S.vezu = slib ? [{ id: slibeny.id, kam: 'inta', kde: 'vorkuta' }] : [];
          const c = planCesty(G, 'inta', a),
            lidi = 1 + parta,
            mist = mistV(a),
            jm = `${t} + ${vag.join(', ') || 'nic'}, ${lidi} lidí${slib ? ' a slíbený' : ''}: `,
            plno = /^Místo je pro/.test(c.ne || ''),
            sv = svezou('inta', a, 'vorkuta');
          over(mist === Math.max(AUT[t].mist, soucetV(vag, 'cest')), jm + `míst ${mist}`);
          over(plno === lidi > mist, jm + `plán „${c.ne || 'jede'}“, míst ${mist}`);
          plno ? nejel++ : jel++;
          if (plno) continue;
          over(sv.jede.length === (slib && lidi < mist ? 1 : 0), jm + `slíbených jede ${sv.jede.length}`);
          if (c.cest) {
            over(lidi + sv.jede.length + c.cest.n <= Math.max(mist, lidi), jm + `na ${mist} místech jede ${lidi + sv.jede.length + c.cest.n}`);
            const luzek = Math.max(0, soucetV(vag, 'cest') - lidi - sv.jede.length);
            over(c.cest.mist === luzek, jm + `cizím se nabízí ${c.cest.mist} lůžek, volných je ${luzek}`);
            // cizí si nekoupí místo, které chybí slíbenému
            over(!sv.ceka.length || !c.cest.n, jm + 'cizí jedou a slíbený čeká');
            if (sv.jede.length && c.cest.n) spolu++;
          }
        }
    }
  over(jel > 100 && nejel > 20 && spolu > 10, `jelo ${jel}, nejelo ${nejel}, spolu s cizími ${spolu}`);
}
// slíbený, který jde v partě, se nepočítá dvakrát
{
  const { G, a } = kolej('vorkuta', ['sluzba', 'spaci']);
  a.nak = [kusy('uhli', 400)];
  S.parta = [osoba(G, 40), osoba(G, 41)];
  const bez = planCesty(G, 'inta', a).cest?.mist;
  S.vezu = [{ id: S.parta[1].id, kam: 'inta', kde: 'vorkuta' }];
  over(planCesty(G, 'inta', a).cest?.mist === bez, 'slíbený v partě zabral místo dvakrát');
}

// ═════════ v depu je vidět to, co se opravdu koupí ═════════
for (const t of V_DEPU) {
  nova('moskva', 777);
  S.rub = 1e7;
  const nabidka = { t, up: [], vag: sVozem(t) } as any;
  if (kupLok(t) !== 'ok') continue;
  const a = S.auta!.at(-1)!;
  over(kapacita(nabidka) === kapacita(a), `${t}: depo slibuje ${kapacita(nabidka)}, koupený uveze ${kapacita(a)}`);
  over(Math.abs(spalNaKm(nabidka) - spalNaKm(a)) < 1e-9, `${t}: spotřeba v depu neplatí`);
}

// ═════════ opravit se nabízí, jen když to mechanik svede ═════════
for (const mec of [0, 20, 45, 100])
  for (const st of [20, 81, 82, 90, 95, 98, 100])
    for (const lok of [0, 40, 100]) {
      const { a } = kolej('vorkuta');
      S.dov.mec = mec;
      a.st = st;
      a.lok = lok ? [{ t: 'parni', st: lok }] : undefined;
      over(!procNeopravis(a) === cenaOprav(a) > 0, `mechanika ${mec}, stav ${st}/${lok}: „${procNeopravis(a)}“ a cena ${cenaOprav(a)}`);
      if (lok === 40) over(!procNeopravis(a), `mechanika ${mec}: druhá lokomotiva na 40 % prý nejde spravit`);
      if (st < stropOpravy() - 1 && st <= 97) over(!procNeopravis(a), `mechanika ${mec}, stav ${st}: prý už to nejde`);
    }

// ═════════ výprava se vrátí tehdy, kdy to okno slíbilo ═════════
for (const t of Object.keys(VYPRAVY) as TypV[])
  for (const hod of [0, 6, 12, 18, 23]) {
    const { G } = nova('vorkuta', 4242);
    S.t = 1440 * 9 + hod * 60 + 7;
    const q = osoba(G, 12);
    G.c.crew = [q];
    const slib = navratPo(t),
      v: any = { id: 'v1', typ: t, kdo: [q.id], m: 'vorkuta', do: Math.floor(S.t / 1440) + 1 + VYPRAVY[t].dni };
    S.vypravy = [v];
    q.vyp = 'v1';
    over(doNavratu(v) === slib, `${t} v ${hod} h: před odchodem ${slib} min, po něm ${doNavratu(v)}`);
    // těsně před slíbenou chvílí je ještě pryč, v ní už je doma
    S.t += slib - 1;
    denVyprav(G, []);
    over(vypravy().length === 1, `${t} v ${hod} h: vrátili se dřív, než bylo slíbeno`);
    S.t += 1;
    denVyprav(G, []);
    over(!vypravy().length, `${t} v ${hod} h: ve slíbenou chvíli ještě nejsou doma`);
  }
konec();
