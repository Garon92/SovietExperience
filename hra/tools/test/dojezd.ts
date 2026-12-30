// Cesta je jedna: ať vlak jede rovnou, zabrzdí cestou, nebo si to rozmyslí, na stejném místě ho to stojí stejně času, paliva
// i materiálu. Co slíbí karta, to platí, a co se odmítne, to nic nevezme.
import { over, konec, nova, nacti, presun, auto, osoba, pocet, druhe, kolej, NA_TRATI, bez } from './svet';
import { minutNa, mistoJizdy, slozPrubeh, vratPrubeh, zkratPrubeh } from '../../src/core/prubeh';
import * as J from '../../src/game/jizda-vlaku';
import * as D from '../../src/game/doprava';
import * as K from '../../src/game/koleje';
import * as N from '../../src/game/naklad';
import * as O from '../../src/game/obchod';
import * as P from '../../src/game/paluba';
import { chybiRuce } from '../../src/game/doprava';
import { usekZ } from '../../src/data/zastavky';
import { S, add, dayN, has, it, kg, kgNaSobe, kusy, mk } from '../../src/core/state';

const text = (x: unknown) => JSON.stringify(x),
  u1 = K.klicTrati('vorkuta', 'inta'),
  u2 = K.klicTrati('inta', 'pecora');
/** Vlak ve Vorkutě připravený vyjet. */
function vlak(t: string, nak: any[], trate = [u1, u2], vag = ['sluzba']) {
  const q = kolej('vorkuta', vag);
  q.a.t = t;
  q.a.nak = nak;
  S.trate = trate;
  S.umi.push('rizVlak');
  S.inv = [kusy('chleb', 40)];
  O.zapisCeny();
  return q;
}
/** Vyjede do `cil`, případně hned zabrzdí na první zastávce, a dojede. */
function jed(q: ReturnType<typeof vlak>, cil: string, brzda = false, oprav = true) {
  const { G, a } = q;
  over(J.nastup(G, a), 'nenastoupil');
  const plan = D.planCesty(G, cil, a, 'vorkuta', oprav),
    r = J.rozjed(G, plan),
    j = S.vlak!.j!;
  over(r === 'ok' && !!j, `do ${cil} nevyjel: ${r}`);
  if (!j) return null;
  if (brzda) J.zabrzdi(G);
  const o = { kam: j.kam, km: j.km, min: j.t1 - j.t0, plan };
  j.ud = [];
  S.t = j.t1;
  J.dojel(G, a, j);
  return { ...o, trate: [...S.trate!].sort() };
}

// ═════════ průběh jízdy: zdržení je na místě, kde vzniklo, čas i místo jen rostou ═════════
for (const zdr of [
  [],
  [[0.3, 1]],
  [
    [0.3, 1],
    [0.8, 0.5]
  ]
] as [number, number][][])
  for (const sucho of [undefined, [0.6, 0.4] as [number, number]]) {
    const prub = slozPrubeh([0, 0.5, 1], [1, 2], zdr, sucho),
      j: any = { t0: 1000, t1: 1000 + prub.at(-1)![0], prub },
      t = `zdržení ${text(zdr)}, došlo ${text(sucho)}: `;
    let min = -1;
    for (let k = 0; k <= 20; k++) {
      const m = minutNa(j, k / 20);
      over(m >= min - 1e-6, t + `na ${k / 20} dřív než před tím`);
      min = m;
      const x = mistoJizdy(j, j.t0 + m);
      if (m > 80) over(Math.abs(x - k / 20) < 1e-6, t + `po ${m} minutách je na ${x}, ne na ${k / 20}`);
    }
    over(Math.abs(minutNa(j, 1) - (j.t1 - j.t0)) < 1e-6, t + 'celá cesta trvá jinak');
    for (const kde of [0.05, 0.4, 0.7]) {
      const ted = j.t0 + (j.t1 - j.t0) * kde,
        tu = mistoJizdy(j, ted);
      for (const cil of [0.75, 0.9]) {
        if (cil <= tu + 0.02) continue;
        const kr: any = { t0: j.t0, prub: zkratPrubeh(j, cil, ted) };
        kr.t1 = j.t0 + kr.prub.at(-1)[0];
        over(
          Math.abs(kr.t1 - j.t0 - Math.max(minutNa(j, cil), ted - j.t0 + 1)) < 1.01,
          t + `zkrácená na ${cil} trvá ${kr.t1 - j.t0}, měla ${minutNa(j, cil)}`
        );
        over(Math.abs(mistoJizdy(kr, ted) * cil - tu) < 1e-3, t + `po zabrzdění poskočil z ${tu} na ${mistoJizdy(kr, ted) * cil}`);
        const zp: any = { t0: j.t0, t1: j.t1, prub: vratPrubeh(j, tu, ted) };
        over(Math.abs(mistoJizdy(zp, ted) - tu) < 1e-3, t + `po rozmyšlení poskočil z ${tu} na ${mistoJizdy(zp, ted)}`);
      }
    }
  }

// ═════════ přímo a s brzdou: stejná zastávka, stejné kilometry, čas, palivo i materiál, a to i v tom, čím se platilo ═════════
const ZAST = J.cestouZ({ pres: ['vorkuta', 'inta', 'pecora'] })[0].id;
const MAT = () => [kusy('ocel', 60), kusy('prkna', 60), kusy('hrebiky', 60)],
  KOLEJE = () => [kusy('kolej', 12), kusy('prkna', 60), kusy('hrebiky', 60)];
for (const [cs, t, nak] of [
  ...[6, 8, 9, 10, 79].map(n => [`uhlí ${n}`, 'parni', () => [kusy('uhli', n)]] as const),
  ['dřevo', 'parni', () => [kusy('drevo', 300)]],
  ['dřevo a uhlí', 'parni', () => [kusy('uhli', 3), kusy('drevo', 300)]],
  ['vodka', 'motorova', () => [kusy('vodka', 40)]],
  ['nafta a vodka', 'motorova', () => [kusy('kanystr', 1), kusy('vodka', 40)]]
] as [string, string, () => any[]][])
  for (const [stav, trate, mat] of [
    ['hotová', [u1, u2], () => []],
    ['první rozbitá, ocel', [u2], MAT],
    ['první rozbitá, kolejnice', [u2], KOLEJE],
    ['druhá rozbitá', [u1], MAT],
    ['celá rozbitá', [], KOLEJE]
  ] as [string, string[], () => any[]][]) {
    if (stav !== 'hotová' && /^uhlí (6|8|9|10)$/.test(cs)) continue;
    const vys = [false, true].map(brzda => {
        const q = vlak(t, [...nak(), ...mat()], [...trate]);
        S.umi.push('varPalenka');
        const r = jed(q, brzda ? 'pecora' : ZAST, brzda);
        return (
          r && {
            kam: r.kam,
            km: r.km,
            min: Math.round(r.min),
            trate: r.trate,
            nak: text(['uhli', 'drevo', 'kanystr', 'vodka', 'kolej', 'ocel', 'prkna', 'hrebiky'].map(i => has([...q.a.nak, ...S.inv], i))),
            nad: Math.round((q.a.nad || 0) * 10)
          }
        );
      }),
      [p, b] = vys,
      jm = `${cs}, trať ${stav}: `;
    if (!p || !b) continue;
    over(p.kam === b.kam && p.km === b.km, jm + `přímo ${p.kam} ${p.km} km, s brzdou ${b.kam} ${b.km} km`);
    // když palivo nestačí, zaokrouhluje se jeho spotřeba na celé kusy: kus je pár minut sbírání dřeva
    over(Math.abs(p.min - b.min) <= (/^uhlí (6|8|9|10)$/.test(cs) ? 14 : 2), jm + `přímo ${p.min} minut, s brzdou ${b.min}`);
    over(text(p.trate) === text(b.trate), jm + `opravené tratě ${text(p.trate)} a ${text(b.trate)}`);
    over(p.nak === b.nak && Math.abs(p.nad - b.nad) <= 1, jm + `zbylo přímo ${p.nak} (${p.nad}), s brzdou ${b.nak} (${b.nad})`);
  }

// ═════════ čety: buď vyrazí všechny za to, co je na kartě, nebo se nestane nic ═════════
for (const kolejnic of [0, 5, 12, 13, 40])
  for (const rub of [0, 219, 220, 850, 5000]) {
    const { G } = kolej();
    S.trate = [];
    S.parta = [];
    S.inv = [];
    S.store = [kusy('kolej', kolejnic || 1), kusy('prkna', 200), kusy('hrebiky', 200), kusy('ocel', 5)];
    S.rub = rub;
    S.svit = { vorkuta: 8 } as any;
    const U: [string, string][] = [
        ['vorkuta', 'inta'],
        ['inta', 'pecora']
      ],
      c = K.cenaVice(U),
      ne = K.chybiVice(U),
      pred = text([S.store, S.rub, S.prace]),
      r = K.opravUseky(U),
      jm = `čety, ${kolejnic} kolejnic, ${rub} ₽: `;
    over((r === 'ok') === (!ne && rub >= c.mzda), jm + `karta „${ne}“, mzda ${c.mzda}, výsledek ${r}`);
    if (r !== 'ok') over(pred === text([S.store, S.rub, S.prace]), jm + 'odmítnutá výprava něco vzala');
    else
      over(S.prace!.length === 2 && Math.abs(rub - S.rub - c.mzda) < 1e-6, jm + `vyšlo ${S.prace!.length} čet za ${rub - S.rub}, na kartě ${c.mzda}`);
    void G;
  }

// ═════════ zraněný ani odpočívající u kolejí nepracuje, doma ani v partě ═════════
for (const kde of ['parta', 'doma'])
  for (const stav of ['zdravý', 'leží']) {
    const { G } = kolej(),
      q = osoba(G, 41);
    S.parta = [];
    S.trate = [];
    if (stav === 'leží') q.zran = S.t + 4000;
    if (kde === 'parta') S.parta = [q];
    else G.c.crew.push(q);
    const bezN = (() => {
      const [p, c] = [S.parta, G.c.crew];
      S.parta = [];
      G.c.crew = [];
      const r = [K.cenaUseku('vorkuta', 'inta').sam, K.cetaLidi('vorkuta', 'inta'), chybiRuce('parni', ['sluzba'])];
      S.parta = p;
      G.c.crew = c;
      return r;
    })();
    const s = [K.cenaUseku('vorkuta', 'inta').sam, K.cetaLidi('vorkuta', 'inta'), chybiRuce('parni', ['sluzba'])];
    if (stav === 'leží') over(text(s) === text(bezN), `${kde}, ${stav}: pracuje, ${text(bezN)} → ${text(s)}`);
    else over(text(s) !== text(bezN), `${kde}, ${stav}: nepomáhá`);
  }

// ═════════ zátaras ani závěj depo nepřestěhuje ═════════
for (const load of [false, true]) {
  const { G } = kolej();
  S.auta = [];
  const z = NA_TRATI()[0],
    pred = K.depo('sever');
  S.zatar = [{ k: usekZ(z), z: z.id, t: 'pan', kr: z.kraj, od: dayN(), do: dayN() + 11 }];
  if (load) nacti();
  over(K.depo('sever') === pred, `depo se kvůli zátarasu přestěhovalo z ${pred} do ${K.depo('sever')}`);
  void G;
}

// ═════════ zásoby na cestu: co hra naloží, to platí, a naloží jen to, co se na cestě spotřebuje ═════════
{
  // zásoba na trať sčítá kolejnice s ocelí a druhé stisknutí přidá dalších sto kilometrů
  const q = kolej('vorkuta', ['sluzba']);
  S.trate = [];
  S.store = [kusy('kolej', 40), kusy('prkna', 200), kusy('hrebiky', 200)];
  q.a.nak = [kusy('uhli', 60)];
  let pred = N.vydrzi(q.a, 'trat');
  for (let i = 0; i < 3; i++) {
    N.dopln(q.a, 'trat');
    const po = N.vydrzi(q.a, 'trat');
    over(po >= pred + 99, `doplnění na trať: z ${pred} jen na ${po} km`);
    pred = po;
  }
  // zástupné palivo se počítá v ukazateli, v doplnění i při vyložení
  for (const [t, i, n] of [
    ['parni', 'drevo', 300],
    ['motorova', 'vodka', 40]
  ] as const) {
    const w = kolej('vorkuta', ['sluzba']);
    w.a.t = t;
    w.a.nak = [];
    S.umi.push('varPalenka');
    S.store = [kusy(i, n)];
    N.dopln(w.a, 'pal');
    over(has(w.a.nak, i) > 0 && N.vydrzi(w.a, 'pal') > 0, `${i} se jako palivo nenaložilo`);
    const je = has(w.a.nak, i);
    N.vyloz(w.a);
    over(has(w.a.nak, i) === je, `vyložení vzalo palivo ${i}: ${je} → ${has(w.a.nak, i)}`);
  }
  // zamčené maso do psích saní samo nejde
  for (const zam of [true, false]) {
    const w = kolej('vorkuta', []);
    w.a.t = 'sane';
    delete w.a.vag;
    w.a.nak = [];
    S.store = [kusy('maso', 15)];
    if (zam) S.zamky = ['maso'] as any;
    N.dopln(w.a, 'pal');
    over(has(w.a.nak, 'maso') > 0 === !zam, `${zam ? 'zamčené' : 'volné'} maso, v saních ${has(w.a.nak, 'maso')}`);
  }
}

// ═════════ ve vlaku stejně: co jde uvnitř, jde i venku, a po částech stejně jako naráz ═════════
{
  // jídelní vůz krmí partu stejně jako hráče, skleník nepřetíží vlak
  const q = kolej('vorkuta', ['sluzba', 'sklenik']);
  J.nastup(q.G, q.a);
  S.store.length = 0;
  add(S.store, mk('uhli', O.vejde('sklad', 'uhli')));
  const N1: string[] = [];
  P.sklizenVeVlaku(N1, (i, n = 1) => void add(S.store, mk(i, n)));
  over(!O.prelozeno(q.a), `skleník vlak přetížil: ${O.zabira(q.a)} z ${O.kapacita(q.a)}`);
}
void [nova, presun, auto, pocet, druhe, bez];
// ═════════ palivo v cíli: když je z čeho, jede i rezerva, a co karta slíbí, to ve vlaku opravdu zbude ═════════
for (const [t, i] of [
  ['parni', 'uhli'],
  ['vlak', 'ropa']
] as const)
  for (const [ve, doma] of [
    [0, 5000],
    [40, 5000],
    [900, 5000],
    [0, 70],
    [0, 0],
    [900, 0]
  ]) {
    const q = vlak(t, [kusy('tusonka', 40), ...(ve ? [kusy(i, ve)] : [])]),
      { G, a } = q;
    S.store = doma ? [kusy(i, doma)] : [];
    const plan = D.planCesty(G, 'inta', a, 'vorkuta', true),
      kdo = `${t}: ve vlaku ${ve}, doma ${doma}: `;
    if (plan.sucho || plan.ne || (plan.pal && plan.pal[2] < plan.pal[1])) continue;
    const nal = D.nalozit(a, plan),
      zbude = D.zbudePaliva(a, plan, nal.L)!,
      potreba = plan.pal![1],
      naKm = D.spalNaKm(a),
      volno0 = O.kapacita(a) - O.zabira(a);
    over(!nal.ne, kdo + nal.ne);
    over(nal.L.reduce((n, [x, k]) => n + O.objem(x) * k, 0) <= volno0 + O.vCisterne(a).volno + 1e-6, kdo + 'naloží se přes míru');
    D.naloz(a, nal.L);
    over(!doma || has(S.store, i) >= Math.floor((doma - Math.max(0, potreba - ve)) / 2), kdo + `rezerva vybrala sklad, zbylo ${has(S.store, i)}`);
    over(J.nastup(G, a), kdo + 'nenastoupil');
    const r = J.rozjed(G, D.planCesty(G, 'inta', a, 'vorkuta', true)),
      j = S.vlak?.j;
    over(r === 'ok' && !!j, kdo + r);
    if (!j) continue;
    j.ud = [];
    S.t = j.t1;
    J.dojel(G, a, j);
    const ma = pocet(a.nak, i) + pocet(S.inv, i);
    over(Math.abs(ma - zbude.n) < 1.01, kdo + `karta slíbila ${zbude.n}, zbylo ${ma}`);
    // z plného skladu se nikdy nedojede na nulu
    if (doma === 5000) over(ma >= D.REZERVA * naKm - 1, kdo + `v cíli jen ${ma}, rezerva je ${Math.ceil(D.REZERVA * naKm)}`);
    if (ve === 900) over(ma === ve - potreba, kdo + `cestou zmizelo ${ve - potreba - ma}`);
    const P = N.palivoVe(a)!;
    over(P.i === i && P.n === pocet(a.nak, i) && Math.abs(P.km - N.vydrzi(a, 'pal')) < 1e-6, kdo + 'batoh ukazuje jiné palivo, než ve vlaku je');
  }

// ═════════ váha: co je na těle, nese se napůl, a dohromady to dá, co neseš ═════════
{
  const q = vlak('parni', []);
  S.inv = [mk('pancir'), kusy('cihly', 3)];
  const w0 = kg(),
    t0 = kgNaSobe();
  S.eq.vesta = S.inv.shift();
  over(
    Math.abs(kgNaSobe() - t0 - it(S.eq.vesta!).kg / 2) < 1e-6 && Math.abs(w0 - kg() - it(S.eq.vesta!).kg / 2) < 1e-6,
    'oblečený pancíř neváží půlku'
  );
  over(q && Math.abs(kg() - kgNaSobe() - 3 * it({ i: 'cihly', n: 1 }).kg) < 1e-6, 'batoh a tělo nedají dohromady, co neseš');
}
konec();
