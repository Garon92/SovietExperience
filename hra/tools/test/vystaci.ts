// Co hra slíbí, to vystačí: jídlo na tři dny počítá s místem ve voze, darované jídlo zažene hlad do rána, srovnaný batoh má nabitou
// zbraň a v nabídce na ošetření se dá použít přesně to, co opravdu něco spraví.
import '../../src/game/mesto';
import { S, add, dayN, it, kusy, maxHp } from '../../src/core/state';
import type { St } from '../../src/core/state';
import { AUT } from '../../src/data/auta';
import { ITEMS } from '../../src/data/items';
import { JIDLO_DARY } from '../../src/data/lide';
import { JIDLA } from '../../src/data/kuchyne';
import * as O from '../../src/game/obchod';
import * as N from '../../src/game/naklad';
import * as P from '../../src/game/pouziti';
import * as D from '../../src/game/druh';
import { nastavNosit } from '../../src/core/state';
import { denDoma } from '../../src/game/domov';
import { srovnej } from '../../src/game/veci';
import { klicKusu } from '../../src/game/rozhovor';
import { auto, konec, nova, osoba, over } from './svet';

const pocet = (L: St[]) => L.reduce((n, s) => n + s.n, 0);

// ——— 1. tři dny jídla: slíbené je naložené, a lépe by to z téhož místa nešlo ———
{
  const { G: G0 } = nova('vorkuta', 777) as any;
  const JIDLO = Object.values(ITEMS).filter(d => (d.food || 0) > 8 && !d.slot),
    NAB: [string, number][][] = [
      [
        ['tusonka', 12],
        ['suchary', 10]
      ],
      [['tusonka', 12]],
      [
        ['brambory', 40],
        ['tusonka', 20],
        ['suchary', 20],
        ['chleb', 20]
      ],
      JIDLO.map(d => [d.id, 4])
    ];
  let tesnych = 0;
  for (const t of Object.keys(AUT))
    for (const lidi of [0, 2])
      for (const nab of NAB)
        for (const volno of [0, 0.2, 0.5, 0.8, 3]) {
          const a = auto(t, 'v', 'vorkuta');
          S.auta = [a];
          S.parta = Array.from({ length: lidi }, (_, i) => osoba(G0, 50 + i));
          S.store = nab.filter(([i]) => ITEMS[i]).map(([i, n]) => kusy(i, n));
          const plne = Math.max(0, Math.floor((O.kapacita(a) - volno) / O.objem('ocel')));
          if (plne) a.nak = [kusy('ocel', plne)];
          const pred = N.vydrzi(a, 'jidlo'),
            J = N.jidloNa(a),
            slib = pocet(J.L.map(([, s, n]) => ({ ...s, n }))),
            dal = N.dopln(a, 'jidlo'),
            jak = `${t}, party ${lidi}, volno ${volno}, nabídka ${nab.length}`;
          over(slib === dal, `${jak}: slíbeno ${slib} porcí, naloženo ${dal}`);
          over(Math.abs(N.vydrzi(a, 'jidlo') - J.dni) < 1e-6, `${jak}: slíbeno ${J.dni.toFixed(2)} dne, veze na ${N.vydrzi(a, 'jidlo').toFixed(2)}`);
          over(!O.prelozeno(a), `${jak}: přeložené vozidlo`);
          if (J.dni < pred + 3 - 1e-6) {
            if (J.plno) tesnych++;
            // žádný druh sám by z toho místa nevydržel déle
            for (const [i, n] of nab) {
              if (!ITEMS[i]) continue;
              const b = auto(t, 'w', 'vorkuta', { nak: plne ? [kusy('ocel', plne)] : [] }),
                m = Math.min(n, Math.floor(O.volnoNa(b, i) / O.objem(i) + 1e-6));
              if (m) add(b.nak, kusy(i, m));
              const sam = Math.min(pred + 3, N.vydrzi(b, 'jidlo'));
              over(sam <= J.dni + 1e-6, `${jak}: samotné ${i} vydrží ${sam.toFixed(2)} dne, tlačítko naložilo na ${J.dni.toFixed(2)}`);
            }
          } else over(!J.plno, `${jak}: tři dny jsou, a přesto hlásí plno`);
        }
  over(tesnych > 20, `těsných vozů jen ${tesnych}`);
  // palivo: co se vejde, to se opravdu naloží
  for (const t of Object.keys(AUT)) {
    if (!AUT[t].pali) continue;
    for (const volno of [0, 0.3, 1, 5]) {
      const a = auto(t, 'v', 'vorkuta');
      S.auta = [a];
      S.store = [kusy(AUT[t].pali![0], 300)];
      const plne = Math.max(0, Math.floor((O.kapacita(a) - volno) / O.objem('cihly')));
      if (plne) a.nak = [kusy('cihly', plne)];
      const V = N.vejdeZ(a, N.davkaZ(a, 'pal')).reduce((n, q) => n + q, 0);
      over(V === N.dopln(a, 'pal'), `${t}, volno ${volno}: paliva se mělo vejít ${V}`);
    }
  }
  S.auta = [];
  S.parta = [];
}

// ——— 2. darované jídlo ———
{
  const dar = (i: string, sklad: number, batoh: number, hladRano = false) => {
    const { G } = nova('vorkuta', 4242) as any;
    G.isHome = () => true;
    G.oblecParty = () => {};
    G.pass = (m: number) => (S.t += m);
    S.t = 1440 * 6 + 22 * 60;
    S.parta = [];
    const q = osoba(G, 60);
    Object.assign(q, { ver: 50, mood: 0, job: 'hlida', rysy: [] });
    if (S.lide[q.id]) Object.assign(S.lide[q.id], { rysy: [], prani: undefined, pn: undefined, jed: undefined });
    if (hladRano) q.hl = dayN();
    G.c.crew = [q];
    S.store = sklad ? [kusy(i, sklad)] : [];
    S.inv = batoh ? [kusy(i, batoh)] : [];
    return { G, q };
  };
  for (const i of JIDLO_DARY) {
    const p = dar(i, 1, 0);
    over(D.jakMu(p.G, p.q).k !== 'hlad', `${i}: má hlad, i když ráno snídal`);
    D.odpovezDruh(p.G, p.q, 'dej:' + klicKusu(kusy(i, 1)));
    const po1 = p.q.ver! - 50;
    over(D.jakMu(p.G, p.q).k === 'rano', `${i}: po daru poslední porce je „${D.jakMu(p.G, p.q).k}“`);
    const d = dar(i, 2, 0);
    D.odpovezDruh(d.G, d.q, 'dej:' + klicKusu(kusy(i, 1)));
    over(Math.abs(d.q.ver! - 50 - po1) < 1e-6, `${i}: poslední porce potěší o ${po1.toFixed(2)}, předposlední o ${(d.q.ver! - 50).toFixed(2)}`);
    // kdo ráno opravdu nejedl, toho jídlo potěší víc, a pak už neprosí
    const h = dar(i, 0, 1, true);
    over(D.jakMu(h.G, h.q).k === 'hlad', `${i}: nesnídal a hlad nemá`);
    D.odpovezDruh(h.G, h.q, 'dej:' + klicKusu(kusy(i, 1)));
    over(h.q.ver! - 50 > po1 - 1e-6 && D.jakMu(h.G, h.q).k !== 'hlad', `${i}: nasycený pořád prosí`);
    // půlnoc: dar není horší než nechat jídlo ve skladu, a předpověď sedí
    const rano = (x: { G: any; q: any }) => {
      const V = D.vernostZitra(x.G, x.q),
        pred = x.q.ver;
      S.t = 1440 * 7 + 5;
      denDoma(x.G, [], () => {});
      over(
        [V.v, V.h].some(v => Math.abs(x.q.ver - Math.min(100, Math.max(0, pred + v))) < 0.01),
        `${i}: předpověď ${V.v.toFixed(2)}/${V.h.toFixed(2)}, ráno ${(x.q.ver - pred).toFixed(2)}`
      );
      return x.q.ver as number;
    };
    const A = dar(i, 1, 0);
    D.odpovezDruh(A.G, A.q, 'dej:' + klicKusu(kusy(i, 1)));
    const sDarem = rano(A),
      B = dar(i, 1, 0),
      veSkladu = rano(B);
    over(sDarem >= veSkladu - 0.01, `${i}: po daru je věrnost ${sDarem.toFixed(2)}, bez něj ${veSkladu.toFixed(2)}`);
  }
}

// ——— 3. srovnaný batoh má nabitou zbraň ———
{
  nova('vorkuta', 777);
  for (const d of Object.values(ITEMS)) {
    if (!d.mag || !d.slot) continue;
    for (const obracene of [false, true]) {
      const Z = (): St[] => {
        const L = [
          { i: d.id, n: 1, q: 1, z: 0 },
          { i: d.id, n: 1, q: 1, z: d.mag }
        ] as St[];
        return obracene ? L.reverse() : L;
      };
      S.eq = {} as any;
      S.nosit = {};
      nastavNosit(d.id, 1);
      S.inv = [];
      S.store = Z();
      srovnej();
      over(S.inv.length === 1 && S.inv[0].z === d.mag, `${d.id}: ze skladu si vzal ${S.inv[0]?.z} nábojů z ${d.mag}`);
      S.store = [];
      S.inv = Z();
      srovnej();
      over(S.inv.length === 1 && S.inv[0].z === d.mag, `${d.id}: uklidil nabitou a prázdnou nechal`);
    }
  }
  S.nosit = {};
}

// ——— 4. ošetřit se: použít jde přesně to, co něco spraví ———
{
  const { G } = nova('vorkuta', 777) as any,
    LEKY = Object.values(ITEMS).filter(d => d.cat === 'leky' && !d.slot);
  G.pass = () => {};
  let jde = 0,
    nejde = 0;
  for (const d of LEKY)
    for (const rad of [0, 5, 40])
      for (const nrg of [30, 87, 99])
        for (const hp of [0.5, 1]) {
          S.uc = [];
          Object.assign(S, { rad, nrg, hp: Math.round(maxHp() * hp), food: 60, water: 60, warm: 70 });
          const s = kusy(d.id, 1);
          S.inv = [s];
          S.store = [];
          const slib = P.pomuze(s),
            k = P.krome(G, s),
            pred = [S.rad, S.nrg, S.hp];
          if (P.pomocZdravi(G, s) <= 0) continue;
          P.pouzijVec(G, s);
          over(
            slib === !S.inv.length,
            `${d.id} při záření ${rad}, odpočinku ${nrg}, zdraví ${hp}: nabídka říká ${slib ? 'pomůže' : 'teď ne'}, lék ${S.inv.length ? 'zůstal' : 'zmizel'}`
          );
          if (slib) {
            jde++;
            over(
              Math.abs(pred[0] - S.rad - k.rad) < 0.6 && Math.abs(S.nrg - pred[1] - k.nrg) < 0.6,
              `${d.id}: slíbené záření ${k.rad} a odpočinek ${k.nrg} nesedí`
            );
          } else {
            nejde++;
            over(!k.rad && !k.nrg, `${d.id}: „teď ne“ a přesto něco slibuje`);
          }
        }
  over(jde > 20 && nejde > 5, `léků pomohlo ${jde}, nepomohlo ${nejde}`);
  // hotové jídlo, které léčí, je v nabídce taky
  let jidel = 0;
  for (const j of JIDLA)
    for (const mam of [true, false]) {
      S.uc = mam && j.lek ? [{ id: j.lek, do: S.t + 800, od: S.t } as any] : [];
      const s = { ...kusy('esus', 1), u: [j.id, 40] } as any as St;
      S.inv = [s];
      const nabidne = P.pomocZdravi(G, s) > 0;
      over(nabidne === (mam && !!j.lek), `${j.id}: v nabídce na ošetření ${nabidne ? 'je' : 'není'}`);
      if (nabidne) {
        jidel++;
        P.pouzijVec(G, s);
        over(!S.uc.some(u => u.id === j.lek), `${j.id}: nevyléčilo to`);
      }
    }
  over(jidel >= 5, `léčivých jídel jen ${jidel}`);
}
void it;
konec();
