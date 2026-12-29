// Tam a zpátky nic nepřibude ani nezmizí: výroba a rozebrání, sklizeň, nábytek, nábor, odtah, lodě. A v boji platí jeden cíl
// pro rámeček, slovo, rozkaz i kulomet.
import { over, konec, nova, auto, osoba, boj, nacti, bez } from './svet';
import { RECEPTY, ROZ, zbude } from '../../src/data/kraft';
import { ITEMS } from '../../src/data/items';
import { FOES } from '../../src/data/rules';
import { UTULNE } from '../../src/data/nabytek';
import { ULICE } from '../../src/data/ulice';
import { MESTO } from '../../src/data/cities';
import { FRAKCE } from '../../src/data/moc';
import * as UL from '../../src/game/mojeulice';
import * as Z from '../../src/game/zarid';
import * as MOC from '../../src/game/moc';
import * as VZ from '../../src/game/vztahy';
import * as D from '../../src/game/doprava';
import { kteraVystroj, zMist } from '../../src/game/koleje';
import { kolikParty, kdePryc, zdravy } from '../../src/game/parta';
import { ROZKAZY, nastavRozkaz } from '../../src/game/rozkazy';
import { S, dayN, kusy, mk } from '../../src/core/state';

const J = (x: unknown) => JSON.stringify(x);

// ═════════ co se vyrobí jedním způsobem, z toho při rozebrání nezbude víc, než do toho přišlo ═════════
nova();
for (const r of RECEPTY)
  for (const u of [0.5, 0.75]) {
    const co = new Map(r.need.map(([i, n]) => [i, n / r.n] as [string, number]));
    if (!ITEMS[r.out]?.slot) continue;
    const Z = zbude(r.out, u, r.id),
      cena = (L: [string, number][]) => L.reduce((a, [i, n]) => a + ITEMS[i].val * n, 0);
    over(cena(Z) <= cena([...co]) + 1e-6, `${r.id}: rozebráním se vydělá, z ${cena([...co])} je ${cena(Z)}`);
    // u pár věcí je napsáno, co z nich zbude (z nože šrot), jinak smí zbýt jen to, co do nich přišlo
    if (r.id !== r.out || !ROZ[r.out])
      for (const [i, n] of Z) over((co.get(i) || 0) >= n - 1e-6, `${r.id}: rozebráním vznikne ${i} ${n}, přišlo do toho ${co.get(i) || 0}`);
  }

// ═════════ ulice a nábytek: sklizené se po přestavění nesklidí hned znovu a krása nezávisí na pořadí ═════════
for (const k of Object.keys(ULICE)) {
  const { G } = nova(),
    c = G.c;
  c.vybr = undefined;
  over(UL.cekaNaUrodu(c, k) === 0, `${k}: čeká na úrodu, i když se nic nesklidilo`);
  const zpet = UL.pamatujVybrane(c, k, S.t + 5000);
  over(UL.cekaNaUrodu(c, k) === S.t + 5000, `${k}: přestavěný by šel hned sklidit znovu`);
  over(
    Object.keys(ULICE).every(x => x === k || !UL.cekaNaUrodu(c, x)),
    `${k}: čeká i něco jiného`
  );
  nacti();
  over(UL.cekaNaUrodu(S.cities[c.id], k) === S.t + 5000, `${k}: po načtení se na čekání zapomnělo`);
  if (S.cities[c.id] === c) (zpet(), over(!UL.cekaNaUrodu(c, k), `${k}: krok zpět nezrušil čekání`));
  S.t += 6000;
  over(!UL.cekaNaUrodu(S.cities[c.id], k), `${k}: čeká, i když už je čas`);
}
{
  const { G } = nova(),
    c = G.c,
    byt = c.own[0],
    L = Object.keys(UTULNE);
  for (const k of L) {
    c.puts[byt] = [];
    const prvni = Z.pridaUtulna(c, k),
      pred = Z.bodyUtulna(c);
    c.puts[byt] = [{ k, x: 1, z: 1, ry: 0 } as any];
    over(Z.bodyUtulna(c) - pred === prvni, `${k}: slíbil ${prvni}, přidal ${Z.bodyUtulna(c) - pred}`);
    over(Z.pridaUtulna(c, k, true) === prvni, `${k}: když stojí, říká ${Z.pridaUtulna(c, k, true)}, ne ${prvni}`);
    const druhy = Z.pridaUtulna(c, k);
    c.puts[byt].push({ k, x: 2, z: 1, ry: 0 } as any);
    over(Z.bodyUtulna(c) - pred - prvni === druhy, `druhý ${k}: slíbil ${druhy}, přidal ${Z.bodyUtulna(c) - pred - prvni}`);
  }
}

// ═════════ žádosti frakcí: jeden člověk, dveře nebo místo se počítá jednou ═════════
for (const [skutek, f] of [
  ['dary', MOC.obdarovan],
  ['dvere', MOC.odemceno],
  ['fotky', MOC.vyfoceno]
] as const) {
  nova();
  let zkouseno = 0;
  for (const F of FRAKCE) {
    const s = F.skutek.findIndex((q: any) => q[0] === skutek);
    if (s < 0) continue;
    zkouseno++;
    S.moc.zad = { [F.id]: { s, n: 5, od: 0, do: dayN() + 8 } } as any;
    const kolik = () => (S.moc.zad[F.id] as any).kdo?.length || 0;
    f('a');
    f('a');
    over(kolik() === 1, `${F.id} ${skutek}: totéž se počítá ${kolik()}×`);
    f('b');
    nacti();
    f('b');
    over(kolik() === 2, `${F.id} ${skutek}: po načtení ${kolik()} ze dvou různých`);
  }
  over(zkouseno > 0, `${skutek}: nikdo to nechce`);
}

// ═════════ výbava na práci: vezme se nejhorší kus odkudkoliv, ne ten první ═════════
for (const kde of ['store', 'inv'] as const) {
  nova();
  const dobra = Object.assign(mk('kulomet'), { q: 3, z: 47 }),
    horsi = Object.assign(mk('kulomet'), { q: 0, z: 0, o: 60 });
  S.store = [dobra];
  S[kde].push(horsi);
  over(kteraVystroj('kulomet', 1)[0]?.[2] === horsi, `na střechu by šel lepší kus, horší je v ${kde}`);
  zMist('kulomet', 1);
  over(
    [...S.store, ...S.inv].some(s => s.q === 3 && s.z === 47),
    'na střechu šel lepší kus'
  );
}

// ═════════ odtah: táhne jen auto, které samo dojede ═════════
for (const st of [5, 100])
  for (const trasa of [undefined, 'x']) {
    nova('vorkuta', 171995);
    S.auta = [auto('kamaz', 'k', 'vorkuta', { st, trasa }), auto('uaz', 'u'), auto('ziguli', 'v', 'vorkuta', { vrak: 1, st: 5 })];
    const L = D.utahnou().map(a => a.id);
    over(L.includes('k') === (st === 100 && !trasa), `KamAZ ${st} %${trasa ? ' na trase' : ''}: táhnou ${L}`);
    over(L.includes('u') && !L.includes('v'), `táhnou ${L}`);
  }

// ═════════ lodě: kdy rozmrzne, tehdy se opravdu dá plout, a překladiště není výchozí ani cílový přístav ═════════
{
  nova('vorkuta', 171995);
  const P = Object.keys(MESTO).filter(m => D.pristav(m));
  over(P.length > 10, `přístavů je jen ${P.length}`);
  for (let den = 1; den <= 57; den += 7) {
    S.t = den * 1440 + 600;
    for (const a of P)
      for (const b of P) {
        if (a === b) continue;
        const c = D.poVode(a, b, false),
          led = D.poVode(a, b, true);
        if (c) over(c.L[0] === a && c.L.at(-1) === b && new Set(c.L).size === c.L.length, `${a}→${b}: ${c.L}`);
        if (!c) over(!led, `${a}→${b}: v ledu to jde a bez ledu ne`);
        const r = D.rozmrzne(a, b);
        if (led) over(r === 0, `${a}→${b} den ${den}: jede se, a hlásí den ${r}`);
        else if (c && r)
          over(
            r > dayN() && !!D.poVode(a, b, true, S.t + (r - dayN()) * 1440) && !D.poVode(a, b, true, S.t + (r - dayN() - 1) * 1440),
            `${a}→${b} den ${den}: rozmrznout má den ${r}`
          );
      }
  }
}

// ═════════ nábor: když není místo, nic se nestane, a kdo leží nebo je pryč, ten nepracuje ═════════
{
  const { G } = nova('vorkuta', 171995);
  for (const [vyp, t] of [
    ['', ''],
    ['pan', 'zajet'],
    ['cesta', 'tebou'],
    ['v1', 'výprav']
  ]) {
    const q = osoba(G, 7, vyp ? { vyp } : {});
    over(kdePryc(q).includes(t) && !!kdePryc(q) === !!vyp && zdravy(q) === !vyp, `${vyp || 'doma'}: „${kdePryc(q)}“`);
  }
  over(kolikParty() >= 1, 'do party se nikdo nevejde');
}

// ═════════ po kom zbyl jen zápis, ten nepřekáží novému vztahu ═════════
for (const co of ['odešel', 'umřel', 'je tu']) {
  const { G } = nova('vorkuta', 171995),
    [a, b, c] = [1, 2, 3].map(i => osoba(G, 80 + i));
  G.c.crew = co === 'je tu' ? [a, b, c] : [a, c];
  S.vzt = { [[a.id, b.id].sort().join('|')]: { v: 90, t: 'par' } } as any;
  if (co === 'umřel' && S.lide[b.id]) S.lide[b.id].mrtvy = 1;
  over(!!VZ.protejsek(a) === (co === 'je tu'), `druhý ${co}: ${VZ.protejsek(a)?.name}`);
}

// ═════════ boj: rámeček, slovo, rozkaz i kulomet mají jeden cíl ═════════
{
  const IDS = Object.keys(FOES)
    .filter(i => FOES[i].hp > 0 && FOES[i].ai !== 'strelec')
    .slice(0, 3);
  for (const rz of ROZKAZY.map(r => r.id))
    for (const vyber of [-1, 0, 1, 2])
      for (const mrtvy of [false, true])
        for (const kulomet of [false, true]) {
          const { G, f, postav, parta } = boj(),
            U = [postav(IDS[0], 4), postav(IDS[1], 6), postav(IDS[2], 9, 4)];
          f.cil = U[vyber] || null;
          if (mrtvy && f.cil) f.cil.st = 'mrtvy';
          nastavRozkaz(rz);
          const zivi = U.filter(u => u.st !== 'mrtvy'),
            nej = [...zivi].sort((a, b) => a.dist(G.me) - b.dist(G.me))[0],
            chce = vyber >= 0 && !mrtvy ? U[vyber] : nej,
            p = parta(3, 4),
            jm = `${rz}, vybraný ${vyber}${mrtvy ? ' padl' : ''}${kulomet ? ', kulomet' : ''}: `;
          p.kulomet = kulomet || undefined;
          over(f.terc() === chce, jm + `cíl je ${U.indexOf(f.terc())}`);
          const k = f.komu(p, 30);
          over(!!k && k.st !== 'mrtvy', jm + 'nemíří na nikoho');
          if (rz === 'cil') over(k === chce, jm + `parťák jde na ${U.indexOf(k)}, v rámečku je ${U.indexOf(chce)}`);
        }
  nastavRozkaz('sami');
}
// hod: kam se dohodí a co způsobí, platí stejně pro kartu i ránu
for (const [i, d] of Object.entries(ITEMS)) {
  if (!d.hod) continue;
  const { f, postav } = boj(),
    u = postav(
      Object.keys(FOES).find(q => FOES[q].hp > 0)!,
      4
    );
  f.hazi = kusy(i, 2);
  const r = f.ranaHodu(u);
  over(f.dosahHodu(d) > 0, `${i}: nedohodí se nikam`);
  if (d.hod !== 'kyselina') over(!!r === !!d.dmg, `${i}: rána ${J(r)}`);
  if (r) over(r[0] >= 1 && r[1] >= r[0], `${i}: rána ${J(r)}`);
}
void bez;
konec();
