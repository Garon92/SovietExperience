// Odbočky: nabízí se jen neznámé místo skoro po cestě a jen u cesty, kterou hráč ještě nejel; kdo se zastaví, tomu zbyde na zbytek cesty,
// a kdo projede, tomu místo zůstane na mapě.
import { S, add, dayN, kg, maxKg, mk, it } from '../../src/core/state';
import { CITIES } from '../../src/data/cities';
import { DRUHY, NA_SMEROVCE, jeMale, kMestu, misto } from '../../src/data/mista';
import { azbuka } from '../../src/data/tuning';
import { TAHY } from '../../src/world/dominanty';
import { cestuj, dorazil, objev, zna } from '../../src/game/cestuj';
import * as D from '../../src/game/doprava';
import { ZAJIZDKA, jdeOdbocit, naDalsi, odbocka, pakKam, zastavCestou } from '../../src/game/odbocky';
import { kmM } from '../../src/game/vzdalenosti';
import { SPOJ } from '../../src/game/koleje';
import { auto, konec, nova, over } from './svet';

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
