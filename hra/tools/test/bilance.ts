// Dvůr bez hráče nevyrobí nic z ničeho a nic nezahodí: každý stroj a každý výrobek, ručně naložený i s přísunem, s odjezdem v různé
// chvíli. Co je venku hotové, co zbylo ve strojích a co se spotřebovalo, musí dát dohromady totéž, jako kdyby u něj hráč stál.
import { makeEstate } from '../../src/world/estate';
import { Yard } from '../../src/game/yard';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import { UZEL } from '../../src/data/vyroba';
import { S, newSave, has, it, kusy, obdobi, temp } from '../../src/core/state';
import { sezona } from '../../src/world/sezona';
import { barvy, hotovoD, zarad } from '../../src/game/vyzkum';
import { denDvoru, zapisTok, MIN_DEN } from '../../src/game/dvory';
let zle = 0,
  n = 0,
  nej = 0;
const over = (ok: unknown, t: string) => (n++, ok || (++zle < 40 && console.log('CHYBA ' + t)));
const a = { sil: 4, mrs: 4, vyd: 4, roz: 4, vyr: 4, ste: 4 },
  E = makeEstate(777, { biome: 'sever', first: true, ruin: 0.29 } as any),
  kus = (i: string) => it(i).stack || 1;
type Dv = { c: any; Y: Yard; G: any };
function dvur(kraj = 'sever', id = 'vorkuta'): Dv {
  const c: any = { id, kraj, seed: 777, danger: 1, biome: 'sever', base: E.home, own: [], houses: {}, doors: {}, boxes: {}, dead: {}, seen: '' };
  Object.assign(c, { stations: {}, puts: {}, crew: [], day: 1, trail: [], tips: [], news: [], raid: 0, met: {} });
  newSave({ name: 'Z', cls: 'hornik', zena: false, tvar: {}, rod: 'sever', str: [], a } as any, 777, id, c);
  S.vyz = VYZKUM.filter(u => !u.nek).map(u => u.id);
  // vrcholné léto: roste i teče všechno a tři dny nato pořád
  S.t = (7 * 2 + 1) * 1440 + 720;
  S.store = [];
  const Y = new Yard(c, E),
    G = { c, city: E, yard: Y };
  pocasi(Y);
  return { c, Y, G };
}
const pocasi = (Y: Yard) => {
  const o = obdobi(),
    s = sezona(Y.c.kraj!, o);
  Y.env = { vitr: 0, T: temp(), led: !!s.led, snih: s.snih > 0.04, obd: o, spi: !s.rost };
};
/** Kolik krabiček věci je v dvoře i ve skladu dohromady, i s tím, co je v zaplacené várce. */
function vsude({ c, Y }: Dv): Record<string, number> {
  const o: Record<string, number> = {},
    dej = (i: string, k: number) => (o[i] = (o[i] || 0) + k);
  for (const s of S.store) dej(s.i, s.n / kus(s.i));
  for (const b of c.yard.b) for (const q of b.its) dej(q[0], 1);
  for (const m of c.yard.m) {
    const R = Y.rec(m);
    for (const L of [m.in, m.bed || {}]) for (const [i, k] of Object.entries(L as Record<string, number>)) dej(i, k);
    if (R && m.out) dej(R.out, m.out);
    if (R?.b && m.ob) dej(R.b[0], m.ob);
  }
  return o;
}
/** Tři dny jinde, nebo tři dny vedle strojů. */
function dny(D: Dv, pryc: boolean, k = 3) {
  if (pryc) zapisTok(D.G);
  for (let d = 0; d < k; d++) {
    S.t += 1440;
    const t0 = performance.now();
    if (pryc) denDvoru(D.G, [], true);
    else (pocasi(D.Y), D.Y.run(60 * MIN_DEN));
    if (pryc) nej = Math.max(nej, performance.now() - t0);
  }
}
const kde = [34, 27] as const;
function stroj(D: Dv, k: string, r: number) {
  const m = D.Y.put(k as any, kde[0], kde[1], 0);
  D.Y.put('sklad', kde[0] - 2, kde[1] - 1, 0);
  D.Y.vyber(m, r);
  D.Y.index();
  return m;
}
const PALI = new Set(['kotel', 'agregat', 'turbo', 'teplarna', 'cajovna']);

// ═════════ ručně naložený stroj: vyrobí přesně to, na co měl, ať hráč odjede kdykoliv ═════════
{
  let ruznych = 0;
  for (const [k, B] of Object.entries(STAVBY)) {
    if (!B.recs || PALI.has(k) || k === 'rampa') continue;
    for (let r = 0; r < B.recs.length; r++) {
      const zkus = (pryc: boolean, odjezd: number) => {
        const D = dvur(),
          m = stroj(D, k, r),
          R = D.Y.rec(m);
        if (!R || !R.in.length) return null;
        for (const [i, q] of R.in) S.store.push(kusy(i, q * 2 * kus(i)));
        D.Y.naplnit(m);
        S.store = [];
        const mel = vsude(D);
        D.Y.run(odjezd);
        // co do odjezdu doteklo do skladu, se počítá taky
        dny(D, pryc);
        return { R, mel, ma: vsude(D), made: D.c.yard.made[R.out] || 0, tok: D.c.tok };
      };
      const doma = zkus(false, 0.3);
      if (!doma) continue;
      ruznych++;
      const T = Math.max(4, Math.min(200, doma.R.t));
      for (const x of [0.3, T * 0.4, T * 0.9, T * 1.3]) {
        const q = zkus(true, x)!,
          t = `${k} → ${doma.R.out}, odjezd po ${x.toFixed(0)} s: `;
        // hotové kusy z hnojiv a modulů nejsou, proto na kus přesně
        over(q.made === doma.made, t + `vyrobeno ${q.made}, na místě ${doma.made}`);
        for (const i of new Set([...Object.keys(q.ma), ...Object.keys(doma.ma)]))
          over(Math.abs((q.ma[i] || 0) - (doma.ma[i] || 0)) < 1e-6, t + `${i}: ${q.ma[i] || 0}, na místě ${doma.ma[i] || 0}`);
        over(!Object.values(q.tok || {}).some((v: any) => v > 0), t + `slibuje dál ${JSON.stringify(q.tok)}`);
      }
    }
  }
  over(ruznych > 40, `málo výrobků: ${ruznych}`);
}
// ═════════ výzkum: použité a zbylé výkresy dají dohromady, kolik jich hráč vložil ═════════
for (const sad of [1, 2, 5, 8])
  for (const ustavu of [1, 2])
    for (const x of [0.3, 20, 50]) {
      const D = dvur(),
        u = UZEL.n_tempo,
        m = D.Y.put('ustav' as any, kde[0], kde[1], 0);
      if (ustavu > 1) D.Y.put('ustav' as any, kde[0] + D.Y.size('ustav')[0], kde[1], 0);
      D.Y.index();
      zarad(u.id);
      for (const i of barvy(u)) S.store.push(kusy(i, sad));
      D.Y.naplnit(m);
      D.Y.run(x);
      dny(D, true);
      const zbylo = Math.min(...barvy(u).map(i => D.c.yard.m.reduce((a: number, m: any) => a + (m.in[i] || 0), 0)));
      over(
        Math.abs(hotovoD(u) + zbylo - sad) < 1e-6 && !zbylo,
        `výzkum ${sad} sad, ${ustavu}× ústav, po ${x} s: hotovo ${hotovoD(u)}, zbylo ${zbylo}`
      );
    }
// ═════════ palivo nasypané rukou hoří, i když u něj nikdo není, a po dohoření je tma ═════════
for (const k of ['kotel', 'agregat', 'turbo', 'teplarna'])
  for (const kolik of [1, 3, 8]) {
    const zkus = (pryc: boolean) => {
        const D = dvur(),
          m = stroj(D, k, 0),
          i = D.Y.rec(m)!.in[0][0];
        m.in[i] = kolik;
        D.Y.run(5);
        const L: number[] = [];
        for (let d = 0; d < 6; d++) {
          if (pryc && !d) zapisTok(D.G);
          S.t += 1440;
          if (pryc) denDvoru(D.G, [], true);
          else D.Y.run(60 * MIN_DEN);
          L.push(Math.round(((m.in[i] || 0) + m.p) * 100) / 100);
        }
        return L;
      },
      a = zkus(true),
      b = zkus(false);
    over(
      a.every((x, j) => Math.abs(x - b[j]) <= 0.02 * kolik + 0.03),
      `${k} s ${kolik} kusy paliva: pryč ${a}, na místě ${b}`
    );
  }
// ═════════ pás, za kterým už nic nejde: co na něm leží, dojede, a víc toho není ═════════
for (const lezi of [6, 30]) {
  const zkus = (pryc: boolean) => {
      const D = dvur(),
        { Y } = D,
        [x, z] = kde;
      Y.put('sklad', x, z, 0);
      const d = 30;
      for (let q = 1; q <= d; q++) Y.lay(x + 1, z + d - q + 2, 3);
      Y.index();
      const B = D.c.yard.b.filter((b: any) => b.x === x + 1);
      let zb = lezi;
      for (const b of B) for (const p of [0.75, 0.25]) if (zb-- > 0) b.its.push(['ocel', p, b.d]);
      const bylo = vsude(D).ocel;
      dny(D, pryc);
      return [bylo, vsude(D).ocel, has(S.store, 'ocel')];
    },
    [bylo, je, doma] = zkus(true),
    [, , vedle] = zkus(false);
  over(bylo === je, `pás s ${lezi} kusy: bylo ${bylo}, je ${je}`);
  over(doma === vedle, `pás s ${lezi} kusy: ve skladu ${doma}, na místě ${vedle}`);
}
// ═════════ co dojíždí, vybije se nebo se opraví, to se stane jednou: totéž, jako kdyby u toho hráč stál, a pak už nic dalšího ═════════
{
  const volno = (Y: Yard, L: [string, number, number, any?][]) => {
      for (let x = 1; x < E.w - 8; x++)
        for (let z = 1; z < E.h - 8; z++) {
          const obs = new Set<number>(),
            jde = L.every(
              ([k, dx, dz]) =>
                !Y.why(k as any, x + dx, z + dz) &&
                Y.cells({ k, x: x + dx, z: z + dz, r: 0 } as any).every(([a, b]) => !obs.has(b * 1000 + a) && obs.add(b * 1000 + a))
            );
          if (jde) return L.map(([k, dx, dz, o]) => Y.put(k as any, x + dx, z + dz, 0, o) as any);
        }
      throw Error('není místo');
    },
    /** všechno, na čem záleží: sklad, pásy, trubky, vstupy, hotové kusy, energie, zdraví */ stav = (D: Dv) => {
      const Y = D.Y,
        o = vsude(D);
      for (const k in o) if (!o[k]) delete o[k];
      for (const t of Y.trub) if (t.q) o[t.co] = (o[t.co] || 0) + t.q;
      // i to, s čím vozíky zůstaly stát bez proudu
      Y.naloz();
      for (const [i, n] of D.c.yard.nv || []) o[i] = (o[i] || 0) + n;
      const e = D.c.yard.m.reduce((a: number, m: any) => a + (m.e || 0), 0);
      return JSON.stringify([Object.entries(o).sort(), Math.round(e / 60), D.c.yard.m.map((m: any) => [m.k, m.hp])]);
    },
    porovnej = (t: string, priprav: () => Dv, v = 0) => {
      const L = ['na místě', 'na cestě', 'v jiném městě'].map((jm, pryc) => {
        const D = priprav();
        if (pryc > 1) (zapisTok(D.G), D.Y.naloz(), (D.G.yard = null), (S.city = 'inta'), (D.c.sklad = S.store), (S.store = []));
        for (let d = 0; d < 3; d++) {
          if (pryc === 1 && !d) zapisTok(D.G);
          S.t += 1440;
          if (pryc) denDvoru(D.G, [], pryc === 1);
          else ((D.Y.env = { ...D.Y.env, vitr: v }), D.Y.run(60 * MIN_DEN));
        }
        if (pryc > 1) ((S.store = D.c.sklad), (D.Y = new Yard(D.c, E)));
        return [stav(D), D, jm] as const;
      });
      for (const [q, , jm] of L.slice(1)) over(L[0][0] === q, `${t}: na místě ${L[0][0]}, ${jm} ${q}`);
      return L[2][1];
    };
  for (const voda of [1, 2, 5, 12])
    porovnej(`v trubce ${voda} vody do skleníku`, () => {
      const D = dvur(),
        { Y } = D,
        [a, k, b] = volno(Y, [['vydej', 0, 0, { f: 'voda' }], ['sklenik', 2, 0], ['sklad', 4, 0]]); // prettier-ignore
      Y.take(k.x, k.z);
      Y.trubka(a.x + 1, a.z);
      Y.index();
      S.store.push(kusy('voda', voda));
      Y.run(8);
      Y.take(a.x, a.z);
      Y.put('sklenik', k.x, k.z, 0);
      Y.index();
      over(Y.trub.reduce((s, t) => s + t.q, 0) === voda && !has(S.store, 'voda') && b, `trubka se nenaplnila: ${voda}`);
      return D;
    });
  for (const kolik of [1, 2, 3, 5]) {
    porovnej(`${kolik} ocelí na pásu`, () => {
      const D = dvur(),
        { Y } = D,
        [s] = volno(Y, [['sklad', 0, 0], ['sklad', 0, 4]]); // prettier-ignore
      for (let q = 1; q <= 6; q++) Y.lay(s.x - q < 1 ? s.x + 1 + q : s.x - q, s.z, s.x - q < 1 ? 3 : 1);
      Y.index();
      let zb = kolik;
      for (const b of D.c.yard.b) if (zb-- > 0) b.its.push(['ocel', 0.3, b.d]);
      return D;
    });
    porovnej(`${kolik} ocelí na překladišti`, () => {
      const D = dvur();
      volno(D.Y, [['prekladiste', 0, 0]]);
      D.Y.index();
      D.Y.privez('ocel', kolik);
      return D;
    });
  }
  for (const davek of [1, 2])
    porovnej(`hotová prkna v katru, ${davek}× dávka`, () => {
      const D = dvur(),
        { Y } = D,
        [k] = volno(Y, [['katr', 0, 0], ['sklad', 4, 0]]); // prettier-ignore
      Y.index();
      S.store = [kusy('drevo', davek * 2)];
      Y.naplnit(k);
      Y.run(180);
      Y.lay(k.x + 2, k.z, 1);
      Y.lay(k.x + 3, k.z, 1);
      Y.index();
      return D;
    });
  for (const e of [0, 900, 5400])
    porovnej(`akumulátor ${e}, vozovna a katr`, () => {
      const D = dvur(),
        { Y } = D,
        [m] = volno(Y, [['akumulator', 0, 4], ['vozovna', 0, 0], ['katr', 5, 0], ['sklad', 5, 4]]); // prettier-ignore
      m.e = e;
      Y.index();
      S.store = [kusy('drevo', 60)];
      return D;
    });
  for (const dilu of [0, 1, 2, 6]) {
    // vítr se za ty dny mění, proto proud z akumulátoru
    const D = porovnej(`údržba a rozbité stroje, ${dilu} součástek`, () => {
      const D = dvur(),
        { Y } = D,
        [, k, a] = volno(Y, [['opravna', 0, 0], ['katr', 3, 0], ['akumulator', 0, 3], ['sklad', 6, 0]]); // prettier-ignore
      k.hp = 0;
      a.e = 5400;
      Y.index();
      S.store = dilu ? [kusy('soucastky', dilu * kus('soucastky'))] : [];
      return D;
    });
    over(D.c.yard.m.find((m: any) => m.k === 'katr').hp > 0 === dilu > 0, `údržba s ${dilu} díly: katr ${JSON.stringify(D.c.yard.m)}`);
  }
  // sonda: start se počítá jednou, ať ho hráč vidí, nebo ne
  for (const pryc of [false, true]) {
    const D = dvur(),
      [m] = volno(D.Y, [['rampa', 0, 0]]),
      N: string[] = [];
    let videl = 0;
    D.Y.hlas = (_: any, co: string) => void (co === 'start' && videl++);
    D.G.xp = () => 0;
    D.Y.index();
    S.store = D.Y.rec(m)!.in.map(([i, q]) => kusy(i, q * kus(i)));
    D.Y.naplnit(m);
    D.Y.run(5);
    if (pryc) (zapisTok(D.G), D.Y.naloz(), (D.G.yard = null), (S.city = 'inta'), (D.c.sklad = S.store), (S.store = []));
    S.stats.sond = 0;
    for (let d = 0; d < 3; d++) ((S.t += 1440), pryc ? denDvoru(D.G, N, false) : D.Y.run(60 * MIN_DEN));
    over(
      pryc ? S.stats.sond === 1 && N.filter(l => /^Sonda/.test(l)).length === 1 : videl === 1,
      `sonda ${pryc ? 'pryč' : 'doma'}: ${S.stats.sond}/${videl} ${N}`
    );
  }
  // prázdná trubka nikoho nezásobí: vodu dovezou vozíky
  for (const trubka of [false, true]) {
    const D = dvur(),
      { Y } = D,
      [v, k] = volno(Y, [['vozovna', 0, 0], ['sklenik', 5, 0], ['akumulator', 0, 4], ['sklad', 8, 3]]); // prettier-ignore
    D.c.yard.m.find((m: any) => m.k === 'akumulator').e = 5400;
    if (trubka) Y.trubka(k.x - 1, k.z);
    Y.index();
    if (trubka) Y.trub[0].co = 'voda';
    S.store = [kusy('voda', 10)];
    Y.run(400);
    over(v && !has(S.store, 'voda'), `vozíky a ${trubka ? 'prázdná trubka' : 'nic'}: ve skladu zbylo ${has(S.store, 'voda')} vody`);
  }
}
// ═════════ zásobovaná linka jede dál stejně rychle jako s hráčem ═════════
let linek = 0;
for (const [k, r] of Object.entries(STAVBY).flatMap(([k, B]) =>
  PALI.has(k) || k === 'rampa' ? [] : (B.recs || []).map((_, r) => [k, r] as [string, number])
)) {
  if (STAVBY[k as 'pec']!.recs![r].in.length !== 1 || linek > 24) continue;
  const zkus = (pryc: boolean) => {
      const D = dvur(),
        m = stroj(D, k, r),
        R = D.Y.rec(m)!;
      for (const [i] of R.in) D.Y.put('vydej', kde[0] + 1 + R.in.findIndex(q => q[0] === i), kde[1] - 1, 0, { f: i } as any);
      D.Y.index();
      for (const [i] of R.in) S.store.push(kusy(i, 5000 * kus(i)));
      D.Y.run(120);
      const od = D.c.yard.made[R.out] || 0;
      if (pryc) dny(D, true, 2);
      else
        for (let d = 0; d < 2; d++) {
          S.t += 1440;
          pocasi(D.Y);
          // jinde se přebytek prodá, tady ho někdo odnáší
          for (let q = 0; q < 60 * MIN_DEN; q += 10) ((S.store = S.store.filter(s => R.in.some(([i]) => i === s.i))), D.Y.run(10));
        }
      return (D.c.yard.made[R.out] || 0) - od;
    },
    p = zkus(true),
    d = zkus(false);
  if (d > 0) linek++;
  over(p > 0 === d > 0 && Math.abs(p - d) <= d * 0.12 + 3, `${k} ${r} s výdejem: pryč ${p}, na místě ${d}`);
}
over(linek > 12, `málo linek: ${linek}`);
console.log(zle ? `chyb: ${zle} z ${n}` : `Dvůr bez hráče nic nevymyslí ani nezahodí: ${n} situací, nejdéle ${nej.toFixed(0)} ms`);
if (zle) process.exitCode = 1;
