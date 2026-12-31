// Prodané zboží zůstane tím, čím je, vozy platí i při rychlé jízdě, dělo rozstřílí zátaras, Zápisník neposílá nadarmo a vlastnosti dělají, co říkají.
import { NA_TRATI, auto, konec, kolej, nacti, nova, osoba, over, pocet, presun, umi } from './svet';
import { S, add, dayN, maxHp, mk } from '../../src/core/state';
import { CITIES, MESTO } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { KRAJ } from '../../src/data/kraje';
import { KRAJOVA } from '../../src/data/krajove';
import { ZB, ZBI, ZBOZI, zastane } from '../../src/data/zbozi';
import { VAG } from '../../src/data/vagony';
import { STATIONS, FOES } from '../../src/data/rules';
import { RECEPTY } from '../../src/data/kraft';
import { DAR } from '../../src/data/moc';
import { STAVBY } from '../../src/data/vyroba';
import { sanceV } from '../../src/data/odkud';
import * as O from '../../src/game/obchod';
import { IX } from '../../src/game/svaz';
import { cestuj } from '../../src/game/cestuj';
import * as D from '../../src/game/doprava';
import { nacekani } from '../../src/game/sila-vlaku';
import { tma } from '../../src/game/nebe';
import { smi } from '../../src/game/rezie';
import { smir } from '../../src/game/pravidla';
import { cenaOpravyStroje, vydrzStroje } from '../../src/game/yard';
import { usekZ } from '../../src/data/zastavky';
import { mistVeVlaku, trefaDruha } from '../../src/game/parta';
import { prinosy } from '../../src/ui/prinosy';
import { byvaVByte, mestoSVeci } from '../../src/ui/kam';
import { SIT } from '../../src/data/situace';
import { zacniStret } from '../../src/game/stret';

const M = ZBOZI.length,
  START = [
    ...new Set([
      ...Object.values(KRAJ)
        .map((k: any) => k.start as string)
        .filter(Boolean),
      'moskva'
    ])
  ];

// ═════════ ekonomika: co hráč prodá, to na trhu leží. Zrno z vodky nebude ═════════
{
  let zkouseno = 0;
  const VECI = Object.keys(ITEMS).filter(i => ITEMS[i].zb && !ITEMS[i].slot);
  for (const m of ['vorkuta', 'saratov', 'tula', 'moskva']) {
    const { G } = nova('vorkuta', 4242);
    if (m !== 'vorkuta') presun(G, m);
    G.c.board ||= [];
    const c = IX[m];
    for (const i of VECI) {
      // načtení hry vymění svaz za nový
      const x = O.svaz(),
        zb = ZB[ITEMS[i].zb!],
        q = c * M + ZBI[zb.id],
        s0 = x.s[q],
        t0 = x.t[q],
        lezi0 = x.leziTu(c, i),
        dni0 = x.vystaciDni(m, zb.id),
        cena0 = x.m[q],
        t = `${m}, ${i}: `;
      S.inv = S.inv.filter(s => s.i !== i);
      add(S.inv, mk(i, 20));
      const s = S.inv.find(s => s.i === i)!,
        mel = pocet(S.inv, i),
        n = O.naProdej('batoh', i),
        p: any = { s: { ...s, n }, c: 0, kam: 'batoh' };
      if (n < 1) continue;
      O.predProdejem(p);
      p.c = O.prodat(G, s, n, 'batoh', p);
      if (!p.c) continue;
      zkouseno++;
      if (zb.i === i) {
        over(x.s[q] > s0 - 1e-3, t + 'základní věc zásobu doplní');
        over(Math.abs(x.t[q] - t0) < 1e-3, t + 'základní věc neleží bokem');
      } else {
        over(Math.abs(x.s[q] - s0) < 1e-3, t + `město dostalo ${(x.s[q] - s0).toFixed(1)}× ${zb.i}, i když nikdo nic takového neprodal`);
        over(x.leziTu(c, i) - lezi0 >= n - 1e-3, t + `prodalo se ${n}, na trhu leží ${lezi0} → ${x.leziTu(c, i)}`);
        over(x.m[q] < cena0 + 1e-6, t + 'cena po prodeji neklesla');
        const vic = x.vystaciDni(m, zb.id) - dni0;
        over(zastane(i) > 0 ? vic > -1e-6 : Math.abs(vic) < 1e-3, t + `výhled zásob se změnil o ${vic.toFixed(2)} dne`);
        over(O.naSklade(i) >= n || O.samiShani(i, m), t + `koupit zpátky jde jen ${O.naSklade(i)} z ${n}`);
      }
      // po uložení a načtení leží na trhu pořád to samé
      if (zb.i !== i && zkouseno % 9 === 0) {
        const l = x.leziTu(c, i);
        S.svaz = x.uloz() as any;
        nacti();
        over(Math.abs(O.svaz().leziTu(c, i) - l) < 1e-3, t + 'po načtení z trhu zmizelo');
      }
      const y = O.svaz();
      over(O.vratProdej(G, p), t + 'prodej nejde vzít zpátky');
      over(Math.abs(y.leziTu(c, i) - (zb.i === i ? y.leziTu(c, i) : lezi0)) < 1e-2, t + 'po vrácení na trhu něco zbylo');
      over(pocet(S.inv, i) === mel, t + 'po vrácení je v batohu ' + pocet(S.inv, i));
    }
  }
  over(zkouseno > 150, 'vyzkoušelo se málo věcí: ' + zkouseno);
  // pečivo a konzervy nakrmí, vodka, pneumatika ani papír ne
  for (const [i, ano] of [
    ['chleb', 1],
    ['mouka', 1],
    ['vodka', 0],
    ['pneu', 0],
    ['papir', 0]
  ] as [string, number][])
    if (ITEMS[i]?.zb) over(!!zastane(i) === !!ano, `${i}: ${ano ? 'má' : 'nemá'} nahradit základní věc`);
  // časem se to rozebere
  const { G } = nova('vorkuta', 4242);
  add(S.inv, mk('vodka', 32));
  O.prodat(
    G,
    S.inv.find(s => s.i === 'vodka')!,
    32,
    'batoh'
  );
  const x = O.svaz(),
    a = x.leziTu(IX.vorkuta, 'vodka');
  for (let d = 0; d < 30; d++) x.den();
  over(a >= 30 && x.leziTu(IX.vorkuta, 'vodka') < a * 0.2, `vodka se za měsíc nerozebrala: ${a} → ${x.leziTu(IX.vorkuta, 'vodka')}`);
}

// ═════════ Zápisník: k sousedům jen pro to, co se tam opravdu najde ═════════
{
  const V_BYTE = ['kuchyn', 'lednice', 'obyvak', 'satnik', 'botnik', 'postel', 'knihy', 'koupelna', 'lekar', 'dilna', 'kufr', 'krabice'];
  let kraj = 0,
    byt = 0;
  for (const m of START)
    for (const i in ITEMS) {
      const k = MESTO[m].kraj,
        sance = Math.max(...V_BYTE.map(t => sanceV(i, t, k, m)));
      if (byvaVByte(i, k, m)) {
        byt++;
        over(sance >= 0.002, `${m}: Zápisník posílá k sousedům pro ${i}, šance ${(sance * 100).toFixed(3)} %`);
      }
      const d = ITEMS[i],
        K = d.jen ? [d.jen] : d.kr || [];
      if (!K.length) continue;
      const c = mestoSVeci(i, m);
      kraj++;
      over(!!c && K.includes(MESTO[c.id].kraj), `${m}: ${i} má mapa ukázat v kraji ${K}, ukazuje ${c?.id}`);
      over(
        !!c && !CITIES.some(q => K.includes(q.kraj) && (d.jen || O.naSklade(i, q.id) > 0) && D.kmCesty(m, q.id) < c.km - 1),
        `${m}: ${i} je někde blíž než v ${c?.id}`
      );
    }
  over(kraj > 200 && byt > 800, `málo dvojic: ${kraj}, ${byt}`);
  // krajová věc je doma tam, odkud je
  for (const [k, q] of Object.entries(KRAJOVA) as [string, any][]) {
    const m = CITIES.find(c => c.kraj === k && c.pop > 1)!.id,
      c = mestoSVeci(q.vec, m)!;
    over(c.id === m && c.km < 1, `${q.vec}: z ${m} posílá do ${c.id}`);
  }
  over(byvaVByte('hlaven', 'stred', 'tula') && byvaVByte('krystal', 'pobalti', 'daugavpils'), 'doma se krajová věc v bytě najde');
}

// ═════════ rychlá jízda: vozy, které o lupičích vědí nebo po nich střílí, platí stejně jako uvnitř ═════════
{
  const SESTAVY: string[][] = [
    ['sluzba'],
    ['sluzba', 'radio'],
    ['sluzba', 'velitelsky'],
    ['sluzba', 'svetlomet'],
    ['sluzba', 'obranny'],
    ['sluzba', 'radio', 'obranny']
  ];
  for (const vag of SESTAVY)
    for (const h of [13, 23]) {
      const { G, a } = kolej('vorkuta', vag);
      S.t = 8 * 1440 + h * 60;
      S.uvnitr = 0;
      const c = D.planCesty(G, 'inta', a);
      over(!c.ne, `${vag}: do Inty to jede: ${c.ne}`);
      S.nacestu = { ...(S.nacestu || {}), jede: { boj: ['maroder', 3] } } as any;
      cestuj(G, c);
      const ceka = nacekani(a, tma()),
        t = `${vag} ve ${h} h: `;
      over(!!S.stret, t + 'střet se ohlásil');
      over(!!S.stret?.vl?.prvni === !!ceka.prvni, t + 'kdo začíná, je jiné než uvnitř');
      over((S.stret?.vl?.zi || 1) === (ceka.zi || 1), t + 'životy lupičů jsou jiné než uvnitř');
      if (vag.includes('radio') || vag.includes('velitelsky')) over(S.stret?.vl?.prvni, t + 'o lupičích se ví předem');
      if (vag.includes('obranny')) over((S.stret?.vl?.zi || 1) < 1, t + 'stráž po nich střílela');
      // a střet to opravdu použije
      const J: any[] = [];
      G.jump = (...x: any[]) => void J.push(x);
      nacti();
      const vl = JSON.stringify(S.stret?.vl || {});
      zacniStret(G);
      over(J.length === 1 && JSON.stringify(J[0][3] || {}) === vl, t + 'po načtení se na vozy zapomnělo');
    }
}

// ═════════ dělový vůz: zátaras pána rozstřílí, závěj ne ═════════
for (const typ of ['pan', 'zavej'] as const)
  for (const [vag, up] of [
    [['sluzba'], []],
    [['sluzba', 'delovy'], []],
    [['sluzba'], ['pluh', 'pluh2', 'pluh3']]
  ] as [string[], string[]][])
    for (const z of NA_TRATI()) {
      const { G, a } = kolej('vorkuta', vag);
      a.up = up;
      S.uvnitr = 0;
      S.zatar = [{ k: usekZ(z), z: z.id, t: typ, kr: z.kraj, od: dayN(), do: dayN() + 11 }];
      const c = D.planCesty(G, 'pecora', a),
        projede = typ === 'pan' ? vag.includes('delovy') : up.length > 0,
        t = `${typ} u ${z.id}, ${vag} ${up}: `;
      over(!c.ne === projede, t + (projede ? 'nejde projet: ' + c.ne : 'projede bez vybavení'));
      if (!projede) continue;
      over(
        c.rych.some(q => /dělo|fréza/.test(q[0])),
        t + 'mapa neřekne, že to vlak uklidí'
      );
      const V: string[] = [];
      G.vzkazy = Object.assign([], { push: (...x: string[]) => V.push(...x) }) as any;
      over(cestuj(G, c) === 'ok' && !S.zatar.length, t + 'po průjezdu na trati pořád něco leží');
      over(
        V.some((v: string) => /zátaras|závěj/.test(v)),
        t + 'hráč se nedozví, že je trať volná'
      );
    }
// kdo u zátarasu stojí a dělo připojí až tam, ten projede taky
{
  const z = NA_TRATI()[0],
    { G, a } = kolej('vorkuta', ['sluzba']);
  S.uvnitr = 0;
  S.zatar = [{ k: usekZ(z), z: z.id, t: 'pan', kr: z.kraj, od: dayN(), do: dayN() + 11 }];
  cestuj(G, D.planCesty(G, z.id, a));
  over(S.city === z.id && !!D.planCesty(G, 'inta', a).ne, 'bez děla se u zátarasu končí');
  a.vag.push('delovy');
  const c = D.planCesty(G, 'inta', a);
  over(!c.ne, 's dělem se jede dál: ' + c.ne);
  cestuj(G, c);
  over(!S.zatar.length, 'zátaras, u kterého vlak stál, zůstal ležet');
}

// ═════════ psi, lež a klid ═════════
{
  const { G } = nova('vorkuta', 77),
    F = G as any,
    pes = F.foe('pes', 'zk:pes', [G.me.x + 3, G.me.z], G.units, 0, 'zly'),
    lupic = F.foe('lupic', 'zk:lupic', [G.me.x + 4, G.me.z], G.units, 0, 'zly');
  G.units = [pes];
  pes.uhyba = lupic.uhyba = null;
  const kdo: any[] = [];
  G.fight = (_: any, u: any) => void kdo.push(u);
  G.look2 = () => {};
  G.lvl = { path: () => [], free: () => true, los: () => true } as any;
  G.occu = (() => false) as any;
  G.lvl.path = () => [
    [G.me.x + 2, G.me.z],
    [G.me.x + 1, G.me.z]
  ];
  S.str = [];
  F.vzbudi();
  over(kdo.length === 1 && kdo[0] === pes, 'cizí pes spáče vzbudí');
  S.str = ['psi'];
  F.vzbudi();
  over(kdo.length === 1, 'pes vzbudil někoho, koho psi milují');
  G.units = [pes, lupic];
  F.vzbudi();
  over(kdo.length === 2 && kdo[1] === lupic, 'opravdový nepřítel spáče pořád najde');
}
{
  const { G } = nova('vorkuta', 78),
    lzi = SIT.flatMap(s => s.o.filter((v: any) => v.lez).map((v: any) => [s.id, v]));
  over(lzi.length > 0, 'žádná volba není označená jako lež');
  for (const [id, v] of lzi) {
    S.str = [];
    const bez = smi(v, G, 'parta' as any);
    S.str = ['pravda'];
    const s = smi(v, G, 'parta' as any);
    over(bez.ok && !s.ok && /lhát/.test(s.proc || ''), `${id}: kdo neumí lhát, tomu to nesmí jít (${bez.proc || ''} | ${s.proc || ''})`);
  }
  // co se tváří jako lež, to má být označené
  for (const s of SIT)
    for (const v of s.o) if (/^(Zalhat|Lhát|Nalhat|Tvářit se)/.test(v.cs)) over(v.lez, `${s.id}: „${v.cs}“ je lež a není označená`);
}
{
  const { G } = nova('vorkuta', 79),
    F = G as any;
  S.umi = [];
  const druhy = Object.keys(FOES)
      .filter(i => !FOES[i].boss && !/^(sef|spr)_/.test(i))
      .slice(0, 40),
    L = druhy.map((id, k) => F.foe(id, 'uh:' + k, [G.me.x + 5, G.me.z + k], [], 0, 'zly')).filter(Boolean),
    slabi = L.filter((u: any) => u.max < maxHp() * 0.75);
  for (const u of L) u.mily = null;
  over(slabi.length > 3 && slabi.length < L.length, `slabých ${slabi.length} z ${L.length}`);
  const pred = slabi.filter((u: any) => smir(u)).length;
  umi('tezStrach');
  over(
    slabi.every((u: any) => u.max >= maxHp() * 0.75 || smir(u)),
    'kdo se to právě naučil, tomu ti, co už tu jsou, z cesty nejdou'
  );
  over(pred < slabi.length, 'bez dovednosti uhýbají taky všichni');
  over(
    L.filter((u: any) => u.max >= maxHp() * 0.75).every((u: any) => !u.pritel),
    'silní nemají uhýbat'
  );
  // napadený, nájezdník a pán kraje neuhnou
  const u: any = slabi[0];
  u.raid = {};
  over(!smir(u), 'nájezdník uhýbá');
  delete u.raid;
  u.angry = true;
  over(!F.klidny(u), 'napadený se nebrání');
  u.angry = false;
  u.pritel = false;
  over(!smir(u), 'kdo si na hráče počkal, ten si to rozmyslel');
  const sef = Object.keys(FOES).find(i => /^sef_/.test(i))!,
    p: any = F.foe(sef, 'uh:sef', [G.me.x + 5, G.me.z + 2], [], 0, 'zly');
  p.mily = null;
  p.max = 5;
  over(!smir(p), 'pán kraje uhýbá');
}

// ═════════ opravy za polovic platí i pro stroje na dvoře ═════════
{
  const { G } = nova('vorkuta', 80);
  let ruzne = 0;
  const druhy = Object.keys(STAVBY),
    cena = (m: any) => cenaOpravyStroje(G.c, m, [[]]).reduce((a, [, n]) => a + n, 0);
  const stavy = druhy.flatMap(k => [0, 0.05, 0.5].map(h => ({ k, id: 1, x: 0, z: 0, hp: 0, h }) as any));
  for (const m of stavy) m.hp = Math.floor(vydrzStroje(m) * m.h);
  const bez = stavy.map(cena);
  umi('mecLevne');
  stavy.forEach((m, i) => {
    const s = cena(m);
    over(s <= bez[i] && s >= Math.min(1, bez[i]) && s >= bez[i] / 2 - 1, `${m.k} na ${m.h}: ${bez[i]} → ${s}`);
    over(bez[i] < 2 || s < bez[i], `${m.k} na ${m.h}: sleva neplatí (${bez[i]})`);
    if (s < bez[i]) ruzne++;
  });
  over(ruzne > druhy.length, `sleva platí jen u ${ruzne} případů`);
}

// ═════════ místa v partě: druhá souprava je nepřidá, a obchod to řekne předem ═════════
{
  const { a } = kolej('vorkuta', ['sluzba', 'kasarna']),
    b = auto('parni', 'v2', 'vorkuta', { vag: ['sluzba'] });
  S.auta!.push(b);
  const mel = mistVeVlaku(),
    P = prinosy('kasarna', b.vag, mistVeVlaku(b)).find(p => p[0] === 'people')!;
  b.vag.push('kasarna');
  over(P[1] === '+' + (mistVeVlaku() - mel), `karta slibuje ${P[1]}, přibylo ${mistVeVlaku() - mel}`);
  over(P[3].includes(`${mel} → ${mistVeVlaku()}`), 'karta neřekne, kolik jich bude: ' + P[3]);
  over(prinosy('kasarna', [], 0).find(p => p[0] === 'people')![1] === '+' + VAG.kasarna.d.parta, 'na první soupravě přidá celý počet');
  void a;
}
// ═════════ nálada party je v boji znát, kapky a popisky sedí ═════════
{
  const { G } = nova('vorkuta', 81),
    q = osoba(G, 3);
  q.mood = 0;
  const a = trefaDruha(q, true);
  q.mood = 3;
  over(trefaDruha(q, true) > a, 'spokojený parťák netrefuje líp');
  q.mood = -3;
  over(trefaDruha(q, true) === a, 'mrzutý parťák nemá být horší než dřív');
  over(DAR.zsibir.t.includes(ITEMS.ropa.cs.toLowerCase().replace(/a$/, '')), `ropovod slibuje „${DAR.zsibir.t}“ a dává ${ITEMS.ropa.cs}`);
  const sici = STATIONS.find(s => s.id === 'sici')!,
    lvl = (i: string) => (RECEPTY as any[]).find(r => r.st === 'sici' && r.id.split('.')[0] === i)?.lvl;
  over(lvl('kozich') === 2 && /kožich/.test(sici.fx[1]) && !/kožich/.test(sici.fx[2]), 'kožich se šije na druhém stupni a popis říká něco jiného');
  over(lvl('krosna') === 3 && /krosn/.test(sici.fx[2]) && !/krosn/.test(sici.fx[1]), 'krosna se šije na třetím stupni a popis říká něco jiného');
}
konec();
