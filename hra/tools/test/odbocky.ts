// Odbočky: nabízí se jen neznámé místo skoro po cestě a jen u cesty, kterou hráč ještě nejel; kdo se zastaví, tomu zbyde na zbytek cesty,
// a kdo projede, tomu místo zůstane na mapě.
import { S, add, dayN, kg, maxKg, mk, it } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { DRUHY, NA_SMEROVCE, jeMale, kMestu, misto } from '../../src/data/mista';
import { azbuka } from '../../src/data/tuning';
import { TAHY } from '../../src/world/dominanty';
import { cestuj, dorazil, nove, objev, zna } from '../../src/game/cestuj';
import * as D from '../../src/game/doprava';
import { ZAJIZDKA, jdeOdbocit, nabidniOdb, naDalsi, odbocka, pakKam, zastavCestou } from '../../src/game/odbocky';
import { kmM } from '../../src/game/vzdalenosti';
import { SPOJ } from '../../src/game/koleje';
import { postaDo } from '../../src/game/posta';
import * as B from '../../src/game/obchod';
import { postav } from '../../src/game/svet';
import { Yard } from '../../src/game/yard';
import { slibeni, svezou } from '../../src/game/ukoly';

import { auto, konec, nova, osoba, over, umi } from './svet';

const OD = ['vorkuta', 'jakutsk', 'tula', 'kyjev', 'samarkand', 'irkutsk', 'saratov', 'tbilisi'].filter(id => misto(id)),
  zasob = () => {
    S.inv = [mk('chleb', 4)];
    S.store = [mk('kanystr', 30), mk('tusonka', 60), mk('chleb', 30), mk('brambory', 40)];
    S.food = S.water = S.warm = S.nrg = 100;
  };
/** hráčův vůz; vraky, které leží u cesty, se nepočítají */
const vuz = (): any => (S.auta || []).find(q => q.id === 'v') || null;
let cest = 0,
  odb = 0,
  zastavek = 0;
for (const [n, od] of OD.entries()) {
  const { G } = nova(od, 40 + n);
  zasob();
  const A = auto('uaz', 'v', od),
    V = [A, null];
  S.auta = [A];
  const cile = CITIES.filter(c => c.id !== od && kmM(od, c.id) < 900)
    .sort((a, b) => kmM(od, a.id) - kmM(od, b.id))
    .filter((_, i) => i % 3 === n % 3)
    .slice(0, 16);
  for (const m of cile)
    for (const a of V) {
      if (!a && kmM(od, m.id) > 300) continue;
      const c = D.planCesty(G, m.id, a);
      if (c.ne) continue;
      cest++;
      const o = odbocka(G, c);
      over(JSON.stringify(odbocka(G, c)?.id) === JSON.stringify(o?.id), `${od} → ${m.id}: podruhé nabízí jiné místo`);
      if (!o) continue;
      odb++;
      over(jeMale(o.id) && !zna(o.id), `${od} → ${m.id}: ${o.id} už hráč zná`);
      over(!o.id.split('~')[1].match(/[a-z]{4}/) || !!o.m.typ, `${o.id} není obyčejné místo`);
      over(o.km <= ZAJIZDKA.km && o.min <= ZAJIZDKA.min && o.km >= 0 && o.min >= 0, `${o.id}: zajížďka ${o.km} km, ${o.min} min`);
      over(o.k >= 0.2 && o.k <= 0.8, `${o.id}: odbočuje se hned u města, ${o.k}`);
      over(!o.tam.ne && !o.dal.ne && o.tam.kam === o.id && o.dal.kam === m.id, `${o.id}: nedá se tam nebo odtud`);
      const N = naDalsi(o);
      if (N.ne) continue;
      over(
        N.L.every(([l, s, k]) => l.includes(s) && k > 0 && k <= s.n && Number.isInteger(k)),
        `${o.id}: bere, co není`
      );
    }
  // kdo zastaví, dojede: po zastávce je z čeho jet i jíst
  for (const a of V) {
    const L = cile.filter(m => a || kmM(od, m.id) < 300);
    for (const m of L) {
      const { G } = nova(od, 40 + n);
      zasob();
      S.auta = a ? [auto('uaz', 'v', od)] : [];
      const c = D.planCesty(G, m.id, S.auta[0] || null),
        o = !c.ne && !(c.pal && c.pal[2] < c.pal[1]) && c.jidlo <= c.mam && D.dopad(c).hp < S.hp ? odbocka(G, c) : null;
      if (!o || naDalsi(o).ne) continue;
      const pred = [S.store, S.inv, ...S.auta.map(q => q.nak)].flat().reduce((x, s) => x + s.n, 0);
      over(zastavCestou(o) === '', `${o.id}: zastávka nejde`);
      over([S.store, S.inv, ...S.auta.map(q => q.nak)].flat().reduce((x, s) => x + s.n, 0) === pred, `${o.id}: při nakládání se něco ztratilo`);
      over(!!a || kg() <= maxKg() + 1e-6, `${o.id}: batoh ${kg()} / ${maxKg()}`);
      over(S.pak?.z === o.id && S.pak.kam === m.id && pakKam() === undefined, 'mapa si cíl nepamatuje, nebo ho nabízí už doma');
      const c1 = D.planCesty(G, o.id, vuz());
      if (cestuj(G, c1) !== 'ok') {
        over(false, `${o.id}: nevyjede se`);
        continue;
      }
      zastavek++;
      // porucha na silnici je náhoda jako při každé jiné cestě
      if (vuz()) vuz().st = 90;
      over(S.city === o.id && pakKam() === m.id, `${o.id}: po zastávce mapa neví, kam dál`);
      const c2 = D.planCesty(G, m.id, vuz());
      over(!c2.ne && !(c2.pal && c2.pal[2] < c2.pal[1] - 0.11), `${o.id} → ${m.id}: ${c2.ne || `paliva ${c2.pal}`}`);
      over(c2.mam >= c2.jidlo - 1, `${o.id} → ${m.id}: jídla ${c2.mam} z ${c2.jidlo}`);
      cestuj(G, c2);
      over(!S.pak, `${m.id}: v cíli mapa pořád ukazuje dál`);
    }
  }
}
over(odb > cest * 0.3 && odb < cest, `odbočku má ${odb} z ${cest} cest`);
over(zastavek > 20, `zkoušených zastávek jen ${zastavek}`);
// kdo má cíl až za zastávkou, nastupuje doma: slíbený člověk i dopis dojedou stejně, ať se cestou zastaví, nebo ne
{
  let jizd = 0;
  for (const [n, od] of OD.entries())
    for (const m of CITIES.filter(c => c.id !== od && kmM(od, c.id) < 800)
      .sort((a, b) => kmM(od, a.id) - kmM(od, b.id))
      .slice(0, 14)) {
      const jed = (stavit: boolean) => {
        const { G } = nova(od, 40 + n);
        zasob();
        S.auta = [auto('uaz', 'v', od)];
        const c = D.planCesty(G, m.id, vuz()),
          o = !c.ne && !(c.pal && c.pal[2] < c.pal[1]) && c.jidlo <= c.mam && D.dopad(c).hp < S.hp ? odbocka(G, c) : null;
        if (!o || naDalsi(o).ne) return null;
        // jeden jede až do cíle, druhý jen k zastávce, třetí úplně jinam a ten zůstane
        const lide = [m.id, o.id, 'petropavlovsk'].map((kam, i) => {
          const q = osoba(G, 60 + i, {});
          S.lide[q.id] ||= { ...q, mesto: od, pam: [], rysy: [], zn: [] } as any;
          S.lide[q.id].mesto = od;
          (S.vezu ||= []).push({ id: q.id, kam: kMestu(kam), kde: od } as any);
          (S.ukoly ||= []).push({ id: 'u' + i, k: 'domu', kdo: q.id, mesto: kMestu(kam), n: 1, h: 0, cs: 'x', ic: 'home', od: i } as any);
          return q.id;
        });
        S.store.push({ i: 'dopis', n: 2, u: [m.id] } as any);
        const karta = svezou(m.id, vuz()).jede;
        if (stavit) {
          over(zastavCestou(o) === '', `${o.id}: zastávka nejde`);
          const s = slibeni(o.id, vuz(), od);
          cestuj(G, D.planCesty(G, o.id, vuz()));
          if (S.city !== o.id) return null;
          vuz().st = 90;
          // místo pod stejným městem je pro pasažéra už doma
          over(
            s >= 1 && (S.vezu!.some(v => v.id === lide[0] && v.jede) || S.ukoly!.some(u => u.kdo === lide[0] && u.hot)),
            `${od} → ${m.id} přes ${o.id}: pasažér zůstal doma`
          );
          over(postaDo(m.id) === 2, `${od} → ${m.id} přes ${o.id}: u zastávky má hráč ${postaDo(m.id)} dopisů ze 2`);
        }
        const c2 = D.planCesty(G, m.id, vuz());
        if (c2.ne) return null;
        cestuj(G, c2);
        return S.city !== m.id
          ? null
          : {
              o: o.id,
              karta: karta.includes(lide[0]),
              hot: !!S.ukoly!.find(u => u.kdo === lide[0])?.hot,
              doma: (S.cities[od].sklad || []).some((s: any) => s.i === 'dopis'),
              ceka: S.vezu!.some(v => v.id === lide[2] && !v.jede)
            };
      };
      const A = jed(false),
        B = A && jed(true);
      if (!A || !B) continue;
      jizd++;
      over(A.karta && A.hot && !A.doma, `${od} → ${m.id} rovnou: ${JSON.stringify(A)}`);
      over(JSON.stringify(A) === JSON.stringify(B), `${od} → ${m.id}: rovnou ${JSON.stringify(A)}, se zastávkou ${JSON.stringify(B)}`);
      over(B.ceka, `${od} → ${m.id}: svezl se i ten, kdo jede jinam`);
    }
  over(jizd > 15, `srovnaných jízd jen ${jizd}`);
}
// kdo projede, tomu místo zůstane na mapě, a podruhé se na té cestě nic nenabízí
{
  const { G } = nova('tula', 3);
  zasob();
  S.auta = [auto('uaz', 'v', 'tula')];
  const m = CITIES.find(c => c.id !== 'tula' && kmM('tula', c.id) < 600 && odbocka(G, D.planCesty(G, c.id, S.auta![0] as any)))!,
    c = D.planCesty(G, m.id, S.auta[0] as any),
    o = odbocka(G, c)!;
  over(!!o, 'z Tuly žádná odbočka');
  cestuj(G, { ...c, odb: o.id });
  over(zna(o.id) && S.city === m.id, 'minuté místo na mapě není');
  const z = D.planCesty(G, 'tula', S.auta[0] as any);
  over(!jdeOdbocit(z) && !odbocka(G, z), 'po téže cestě se nabízí další');
  over(!S.pak, 'kdo projel, ten se nezastavil');
  // smazaná stopa: jiný cíl než původní
  S.pak = { z: S.city, kam: 'tula' };
  over(pakKam() === 'tula', 'cíl se ztratil');
  S.pak = { z: S.city, kam: 'neexistuje' };
  over(pakKam() === undefined, 'neznámý cíl shodí mapu');
  delete S.pak;
}
// kdo cestou zastavil a jede dál, tomu se další zajížďka nenabízí; směrovku u silnice ale uvidí
{
  let dalsi = 0;
  for (const [n, od] of OD.entries()) {
    const { G } = nova(od, 70 + n);
    zasob();
    for (const c of CITIES.filter(c => c.id !== od && kmM(od, c.id) < 700)) {
      const o = odbocka(G, D.planCesty(G, c.id, null, od));
      if (!o) continue;
      const bylo = S.city;
      S.cities[o.id] ||= nove(o.id);
      S.city = o.id;
      const z = D.planCesty(G, c.id, null, o.id);
      if (odbocka(G, z)) {
        over(!!nabidniOdb(G, z), `${o.id}: jinam se má zastávka nabídnout`);
        S.pak = { z: o.id, kam: c.id };
        over(!nabidniOdb(G, z), `${o.id} → ${c.id}: po zastávce se nabízí další`);
        over(!!odbocka(G, z), `${o.id} → ${c.id}: zmizela i směrovka`);
        delete S.pak;
        dalsi++;
      }
      S.city = bylo;
    }
  }
  over(dalsi > 3, `na trasách není žádné druhé místo (${dalsi})`);
}
// spřežení: maso je zároveň krmení i jídlo. Na oba úseky zbyde psům, lidem se počítá jen to ostatní a nic se nenaloží dvakrát
{
  let psu = 0,
    dosly = 0;
  const KDE = ['sklad', 'batoh', 'sáně'] as const;
  for (const [n, od] of OD.entries())
    for (const kde of KDE)
      for (const [masa, konzerv] of [
        [3, 12],
        [6, 4],
        [14, 0],
        [2, 30]
      ]) {
        const { G } = nova(od, 40 + n);
        S.t = 720;
        S.food = S.water = S.warm = S.nrg = 100;
        const A = auto('sane', 'v', od);
        A.up = [];
        S.auta = [A];
        S.inv = [];
        S.store = [];
        add(kde === 'sklad' ? S.store : kde === 'batoh' ? S.inv : A.nak, mk('maso', masa));
        if (konzerv) add(S.store, mk('tusonka', konzerv));
        for (const m of CITIES.filter(c => c.id !== od && kmM(od, c.id) < 500).slice(0, 14)) {
          const c = D.planCesty(G, m.id, A);
          if (c.ne || !c.pal || c.pal[2] < c.pal[1]) continue;
          const o = odbocka(G, c);
          if (!o) continue;
          psu++;
          const N = naDalsi(o),
            K = new Map<any, number>(),
            kdo = `${od} → ${m.id} přes ${o.id}, ${masa} masa (${kde}) a ${konzerv} konzerv`;
          for (const [, s, k] of N.L) K.set(s, (K.get(s) || 0) + k);
          over(
            [...K].every(([s, k]) => k <= s.n),
            `${kdo}: z jedné hromádky se bere dvakrát`
          );
          const treba = o.tam.pal![1] + o.dal.pal![1];
          over(!!N.ne || treba <= masa, `${kdo}: krmení je ${masa} z ${treba}, a přesto jde zastavit`);
          over(o.cela.mam <= Math.max(0, masa - treba) + konzerv, `${kdo}: krmení se počítá i lidem`);
          if (N.ne) continue;
          // celá cesta opravdu: psi dostanou na obou úsecích svoje a karta řekla pravdu o jídle
          const Z = JSON.stringify([S.inv, S.store, A.nak]),
            ceka = o.cela;
          over(zastavCestou(o) === '', `${kdo}: nejde zastavit`);
          const c1 = D.planCesty(G, o.id, A);
          over(!c1.ne && !!c1.pal && c1.pal[2] >= c1.pal[1], `${kdo}: na první úsek není krmení`);
          const dom = S.store,
            ma = () => [S.inv, dom, A.nak].flat().reduce((x, s) => x + (it(s).food ? s.n : 0), 0),
            a0 = ma();
          over(cestuj(G, c1) === 'ok', `${kdo}: nevyjede`);
          A.st = 90;
          const c2 = D.planCesty(G, m.id, A);
          over(!c2.ne && !!c2.pal && c2.pal[2] >= c2.pal[1], `${kdo}: na druhý úsek zbylo krmení ${c2.pal}`);
          const snedl = a0 - ma();
          over(snedl <= c1.pal![1] + c1.jidlo, `${kdo}: na prvním úseku zmizelo ${snedl}`);
          // kdo měl podle karty jídla dost, ten ho má i na druhém úseku
          if (ceka.mam >= ceka.jidlo) {
            dosly++;
            over(c2.mam >= c2.jidlo, `${kdo}: karta slíbila jídlo na obě, na druhý úsek je ${c2.mam} z ${c2.jidlo}`);
          }
          // zpátky, ať další cíl začíná stejně
          const [i, s, k] = JSON.parse(Z);
          S.inv = i;
          S.store = s;
          A.nak = k;
          A.kde = od;
          S.city = od;
          S.food = S.water = S.warm = S.nrg = 100;
          S.hp = 100;
          S.t = 720;
          delete S.pak;
          delete S.pout;
          for (const id of Object.keys(S.cities)) if (jeMale(id)) delete S.cities[id];
        }
      }
  over(psu > 60 && dosly > 20, `spřežení zkoušeno jen ${psu}×, s dost jídlem ${dosly}×`);
}
// co karta ukáže, když se hráč rozhodne zastavit: součet obou úseků, ne přímá cesta
{
  let R = 0;
  for (const [n, od] of OD.entries()) {
    const { G } = nova(od, 90 + n);
    zasob();
    S.auta = [auto('uaz', 'v', od)];
    for (const m of CITIES.filter(c => c.id !== od && kmM(od, c.id) < 700)) {
      const c = D.planCesty(G, m.id, S.auta[0] as any),
        o = odbocka(G, c);
      if (!o) continue;
      R++;
      over(o.cela.km === o.tam.km + o.dal.km, `${m.id}: kilometry nesedí`);
      over(D.minutCesty(o.cela) === D.minutCesty(o.tam) + D.minutCesty(o.dal), `${m.id}: čas ${D.minutCesty(o.cela)}`);
      over(o.cela.jidlo === o.tam.jidlo + o.dal.jidlo, `${m.id}: jídlo nesedí`);
      over(Math.abs(o.cela.pal![1] - o.tam.pal![1] - o.dal.pal![1]) < 0.06, `${m.id}: palivo ${o.cela.pal}`);
      over(o.cela.kam === m.id, `${m.id}: jiný cíl`);
    }
  }
  over(R > 40, `porovnáno jen ${R} cest`);
}
// vrak na laně jede dál i ze zastávky: karta s ním počítá na obou úsecích a na cestu, na kterou by palivo nestačilo, nepustí
{
  let tahl = 0,
    nestaci = 0;
  for (const [n, od] of OD.entries())
    for (const t of ['ziguli', 'zil'])
      for (const m of CITIES.filter(c => c.id !== od && kmM(od, c.id) < 560)
        .sort((a, b) => kmM(od, a.id) - kmM(od, b.id))
        .slice(0, 9)) {
        const { G } = nova(od, 120 + n),
          A = auto(t as any, 'v', od) as any,
          W = auto('ziguli', 'w', od, { vrak: 1, st: 10 }) as any,
          kdo = `${od} → ${m.id} (${t})`;
        S.inv = [];
        S.auta = [A, W];
        S.store = [mk('kanystr', 30), mk('ropa', 240), mk('tusonka', 30)];
        S.food = S.water = S.warm = S.nrg = S.hp = 100;
        umi('rizVlek');
        W.vlek = A.id;
        const c = D.planCesty(G, m.id, A),
          o = !c.ne && odbocka(G, c);
        if (!o) continue;
        tahl++;
        over(!!o.tam.vlek && !!o.dal.vlek, `${kdo}: na druhém úseku vrak zmizel`);
        // palivo, které karta ukázala, je přesně to, co ta cesta opravdu vezme
        const ukazal = o.cela.pal![1],
          kolik = Math.ceil(ukazal - 1e-6),
          palivo = c.pal![0];
        const jen = (x: number) => (S.store = [mk(palivo, x), mk('tusonka', 30)]);
        if (kolik > Math.ceil(c.pal![1] - 1e-6)) {
          jen(kolik - 1);
          const c0 = D.planCesty(G, m.id, A),
            o0 = !c0.ne && odbocka(G, c0);
          if (o0) {
            nestaci++;
            over(!!naDalsi(o0).ne, `${kdo}: s ${kolik - 1} z ${ukazal} ${palivo} ho odbočit nechá`);
          }
        }
        jen(kolik);
        const c1 = D.planCesty(G, m.id, A),
          o1 = odbocka(G, c1)!;
        if (naDalsi(o1).ne) continue;
        over(zastavCestou(o1) === '', `${kdo}: nejde zastavit`);
        over(cestuj(G, D.planCesty(G, o1.id, A)) === 'ok', `${kdo}: nevyjede`);
        over(S.city === o1.id && W.kde === o1.id, `${kdo}: vrak zůstal v ${W.kde}`);
        const c2 = D.planCesty(G, m.id, A);
        over(!!c2.vlek && !c2.ne && c2.pal![2] >= c2.pal![1], `${kdo}: ze zastávky s vrakem nedojede (${c2.ne || c2.pal})`);
      }
  over(tahl > 15 && nestaci > 2, `s vrakem zkoušeno jen ${tahl}×, málo paliva ${nestaci}×`);
}
// palivo zákazníka není hráčovo: na obě cesty se naloží jeho vlastní, dojede se a náklad se odevzdá celý
{
  let jizd = 0,
    malo = 0;
  for (const od of ['vorkuta', 'saratov', 'tula', 'omsk', 'jakutsk', 'kyjev'])
    for (const d of [6, 11, 16, 18])
      for (const doma of [240, 30]) {
        const { G } = nova(od, 4242) as any,
          a = auto('zil', 'v', od);
        G.load = () => {
          G.c = S.cities[S.city];
          G.city = postav(G.c);
          G.yard = new Yard(G.c, G.city);
        };
        S.t = (d - 1) * 1440 + 720;
        Object.assign(S, {
          inv: [],
          auta: [a],
          store: [mk('ropa', doma), mk('tusonka', 40)],
          zak: [],
          food: 100,
          water: 100,
          warm: 100,
          nrg: 100,
          hp: 100
        });
        for (const z of B.nabidky()
          .filter(z => z.typ === 'odvoz' && z.i === 'ropa')
          .slice(0, 2)) {
          S.zak = [];
          a.nak = [];
          if (B.vezmiZak(G, z, a.id)) continue;
          const c = D.planCesty(G, z.kam, a),
            o = odbocka(G, c);
          if (!o || c.ne || D.nedojede(c)) continue;
          const kdo = `${od} → ${z.kam} přes ${o.m.cs}, svěřeno ${z.n}, doma ${doma}`,
            N = naDalsi(o),
            potreba = o.tam.pal![1] + o.dal.pal![1];
          if (potreba > doma - 1) {
            over(!!N.ne, `${kdo}: pustí na cestu, na kterou vlastní nafta nestačí`);
            malo++;
            continue;
          }
          if (N.ne) continue;
          over((N.V.find(q => q[0] === 'ropa')?.[1] || 0) >= potreba - 1e-6, `${kdo}: naloží ${JSON.stringify(N.V)}, potřebuje ${potreba}`);
          over(!zastavCestou(o) && cestuj(G, D.planCesty(G, o.id, a)) === 'ok', `${kdo}: nevyjede`);
          const c2 = D.planCesty(G, z.kam, a);
          over(!c2.ne && c2.pal![2] >= c2.pal![1], `${kdo}: ze zastávky nedojede (${c2.ne || c2.pal})`);
          over(cestuj(G, c2) === 'ok' && !!B.predejZak(G, z), `${kdo}: zakázku neodevzdá`);
          jizd++;
          break;
        }
      }
  over(jizd > 5 && malo > 4, `s cizí naftou jen ${jizd} jízd, málo ${malo}×`);
}
// kdo umí topit pálenkou, tomu se počítá i na zastávku: po celých lahvích a každý úsek zvlášť
{
  let jizd = 0,
    malo = 0;
  for (const od of OD)
    for (const t of ['ural', 'ziguli', 'uaz'])
      for (const lahvi of [25, 6, 2])
        for (const kde of ['v autě', 'doma']) {
          const { G } = nova(od, 4242) as any,
            a = auto(t, 'v', od),
            vodka = [mk('vodka', lahvi)];
          G.load = () => {
            G.c = S.cities[S.city];
            G.city = postav(G.c);
            G.yard = new Yard(G.c, G.city);
          };
          umi('varPalenka');
          S.t = 17 * 1440 + 720;
          a.nak = kde === 'doma' ? [] : vodka;
          Object.assign(S, {
            inv: [mk('tusonka', 6)],
            auta: [a],
            store: kde === 'doma' ? vodka : [],
            zak: [],
            food: 100,
            water: 100,
            warm: 100,
            nrg: 100,
            hp: 100
          });
          const o = CITIES.filter(m => m.id !== od && kmM(od, m.id) < 600)
            .sort((x, y) => kmM(od, x.id) - kmM(od, y.id))
            .map(m => D.planCesty(G, m.id, a))
            .filter(c => !c.ne && !D.nedojede(c))
            .map(c => odbocka(G, c))
            .find(o => o && !D.nedojede(o.cela));
          if (!o) continue;
          const kdo = `${t} z ${od} přes ${o.m.cs}, ${lahvi} lahví ${kde}`,
            N = naDalsi(o),
            treba = D.lahvi(o.tam.pal![1]) + D.lahvi(o.dal.pal![1]);
          if (N.ne) {
            over(lahvi < treba || /vejde|neuneseš/.test(N.ne), `${kdo}: nepustí, i když stačí ${treba} (${N.ne})`);
            malo += +(lahvi < treba);
            continue;
          }
          over(lahvi >= treba, `${kdo}: pustí s málem, potřebuje ${treba}`);
          over(!zastavCestou(o) && cestuj(G, D.planCesty(G, o.id, a)) === 'ok', `${kdo}: nevyjede`);
          const c2 = D.planCesty(G, o.dal.kam, a);
          over(!c2.ne && c2.pal![2] >= c2.pal![1] && cestuj(G, c2) === 'ok', `${kdo}: ze zastávky nedojede (${c2.ne || c2.pal})`);
          jizd++;
        }
  over(jizd > 30 && malo > 5, `s pálenkou jen ${jizd} jízd, málo ${malo}×`);
}
// do malého místa, po kolejích, po vodě ani cizím vlakem se neodbočuje
{
  const { G } = nova('tula', 5);
  const z = { kam: 'kyjev', km: 400, auto: null } as any;
  over(jdeOdbocit(z), 'pěšky se odbočit má');
  over(!jdeOdbocit({ ...z, ne: 'x' }) && !jdeOdbocit({ ...z, voda: 30 }) && !jdeOdbocit({ ...z, km: 30 }), 'odbočuje se, kde nemá');
  over(!jdeOdbocit({ ...z, auto: { t: 'vlak', up: [] } }) && !jdeOdbocit({ ...z, auto: { t: 'an2', up: [] } }), 'odbočuje vlak nebo letadlo');
  over(!jdeOdbocit({ ...z, auto: SPOJ() }), 'odbočuje osobní vlak');
  void G;
}
// každý druh místa má na směrovce něco k přečtení a písmo to umí napsat
for (const d of DRUHY) {
  const t = NA_SMEROVCE[d.id] ?? azbuka(d.jm[0]);
  over(t.length > 2 && t.length <= 16 && [...t].every(z => z === ' ' || !!TAHY[z]), `${d.id}: směrovka „${t}“ se nenapíše`);
  over(d.id === 'vesnice' || !!NA_SMEROVCE[d.id], `${d.id}: na směrovce by bylo české jméno`);
}
(void add, dayN, it, kMestu, dorazil, objev);
console.log(`odbočka na ${odb} z ${cest} cest, zastávek ${zastavek}`);
konec();
