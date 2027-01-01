// POZOR, PROZRAZUJE: hra si pamatuje, komu, kde a kdy se co stalo. Cena příhody je přesně to, co zmizí, na řece není maják,
// co hráč zahlédl z cesty, to opravdu někde leží, kdo se ozval v rádiu, ten přijde, a dítě neplatí nájem.
// node tools/test/spust.mjs kdekdy
import { konec, nova, over, pocet, presun } from './svet';
import { it, mk, S } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { CITIES } from '../../src/data/cities';
import { ITEMS } from '../../src/data/items';
import { misto, okoli } from '../../src/data/mista';
import { NA_CESTE } from '../../src/data/cesta';
import { SCENY } from '../../src/data/vztahy';
import { weapon, zbranSviti, maSvetlo } from '../../src/core/state';
import { postav } from '../../src/game/svet';
import { delat } from '../../src/game/venku';
import { novyClovek, uloz } from '../../src/game/lide';
import { novyCrew } from '../../src/game/domov';
import { drziNaLedu } from '../../src/game/combat';
import { naSouS } from '../../src/ui/cesta';
import { stoji } from '../../src/ui/prihoda';
import { cisla as cislaV } from '../../src/ui/vycisli';
import * as D from '../../src/game/doprava';
import * as C from '../../src/game/cestuj';
import * as O from '../../src/game/obyvatele';
import * as OZ from '../../src/game/oziveni';
import * as M from '../../src/game/moc';
import * as RE from '../../src/game/rezie';
import * as V from '../../src/game/vysilani';
import * as VZ from '../../src/game/vztahy';

const km = (x: [number, number], m: { lon: number; lat: number }) =>
  Math.hypot((x[0] - m.lon) * Math.cos((m.lat * Math.PI) / 180), x[1] - m.lat) * 111;

// ═════════ cena jídlem: co karta slíbí, to přesně zmizí ═════════
{
  const { G } = nova('vorkuta', 4242),
    J = Object.keys(ITEMS).filter(i => (ITEMS[i].food || 0) > 4 && !/ešus|esus|brecka/.test(i)),
    r = rng(7);
  let zkus = 0,
    sverenych = 0;
  for (let k = 0; k < 400; k++) {
    const jid = r.int(1, 6),
      A = r.shuf([...J]).slice(0, r.int(1, 4)),
      nak = A.map(i => mk(i, r.int(1, 5)));
    S.inv = nak as any;
    S.store = [];
    // co je svěřené k převozu, tím se neplatí
    const sv = r.ch(0.3) ? A[0] : '';
    S.zak = sv ? ([{ id: 'a', typ: 'odvoz', i: sv, n: pocet(S.inv, sv), kam: 'inta' }] as any) : [];
    const v = { cs: 'Nechat jídlo', ic: 'food', p: 100, jid, ok: {} } as any,
      s = RE.smi(v, G as any, 'ulice');
    if (!s.ok) continue;
    zkus++;
    const slib = Object.fromEntries(s.jid || []),
      pred = Object.fromEntries(A.map(i => [i, pocet(S.inv, i)])),
      t = stoji(v, s);
    RE.zaplat(v, 'ulice', G as any);
    const ubylo = Object.fromEntries(A.map(i => [i, pred[i] - pocet(S.inv, i)]).filter(q => q[1]));
    over(
      JSON.stringify(Object.entries(slib).sort()) === JSON.stringify(Object.entries(ubylo).sort()),
      `slíbeno ${JSON.stringify(slib)}, zmizelo ${JSON.stringify(ubylo)}`
    );
    over(Object.values(ubylo).reduce((a: number, n) => a + (n as number), 0) === jid, `zmizelo jiné množství než ${jid}`);
    for (const i of Object.keys(ubylo)) over(t.includes(it({ i, n: 1 } as any).cs.toLowerCase()), `nápověda neříká „${i}“: ${t}`);
    if (sv) (over(!ubylo[sv], `zaplatilo se svěřeným ${sv}`), sverenych++);
  }
  over(zkus > 150 && sverenych > 20, `málo zkoušek: ${zkus}, se svěřeným ${sverenych}`);
}

// ═════════ rozsvícená okna se počítají, ať je rozsvítil kdokoliv ═════════
{
  const { G } = nova('vorkuta', 4242),
    c = G.c;
  G.lit = () => {};
  // jen domy s prázdnými byty; ve zkoušce se o tom, kdo kde bydlí, rozhoduje bez scény
  (G as any).occZaklad = () => 'nic';
  const pred = M.mer('okna');
  for (let n = 0; n < 20; n++) OZ.zapisDobro(G as any, { id: 'j' + n, k: 'dones', i: 'chleb', n: 1 } as any);
  const ad = new Set(c.dobB || []);
  over(ad.size >= 8, `rozsvítilo se jen ${ad.size} adres`);
  over(M.mer('okna') === pred + ad.size, `okna: ${M.mer('okna')}, čekáno ${pred + ad.size}`);
  // krátí se jen výpis, ne počet
  over((c.dobro || []).length <= 14, 'výpis roste donekonečna');
  const k = [...ad][0];
  c.own.push(k);
  over(O.rozsviceno(c) === O.oken(c) + ad.size - 1, 'vlastní byt se počítá dvakrát');
}

// ═════════ po čem se jede ═════════
{
  nova('vorkuta', 4242);
  const lod = { id: 'l', t: 'lod', nak: [], st: 100, up: [], kde: '' } as any;
  let rek = 0,
    mor = 0,
    smis = 0;
  const pristavy = CITIES.filter(c => (c as any).tags?.includes('pristav') || c.id === 'termez');
  for (const [a, b, ma] of [
    ['kalinin', 'jaroslavl', 'reka'],
    ['termez', 'cardzou', 'reka'],
    ['aralsk', 'mujnak', 'jezero'],
    ['baku', 'krasnovodsk', 'more']
  ] as const) {
    if (!misto(a) || !misto(b)) continue;
    const U = D.usekyCesty({ kam: b, km: 500, auto: lod, pres: [a, b] } as any, a);
    over(U.length === 1 && U[0][1] === ma, `${a}–${b}: ${JSON.stringify(U)}`);
  }
  for (const a of pristavy)
    for (const b of pristavy.slice(0, 40)) {
      // z Amudarji a Aralu se nikam jinam nedopluje
      if (a === b || !D.poVode(a.id, b.id, false)) continue;
      const U = D.usekyCesty({ kam: b.id, km: 900, auto: lod, pres: [a.id, b.id] } as any, a.id);
      over(
        U[0][0] === 0 && U.every((q, i) => !i || (q[0] > U[i - 1][0] && q[0] < 1 && q[1] !== U[i - 1][1])),
        `${a.id}–${b.id}: ${JSON.stringify(U)}`
      );
      over(
        U.every(q => q[1] !== 'zem'),
        'loď jede po souši'
      );
      if (U.length > 1) smis++;
      else U[0][1] === 'reka' ? rek++ : mor++;
    }
  over(rek > 5 && mor > 20 && smis > 5, `řeka ${rek}, moře ${mor}, obojí ${smis}`);
  // přívoz: napřed silnice, pak voda, pak zase silnice
  let priv = 0;
  for (const a of CITIES.filter((_, i) => i % 9 === 0))
    for (const b of CITIES.filter((_, i) => i % 7 === 0)) {
      if (a === b) continue;
      const s = D.poSouse(a.id, b.id);
      if (!s.voda) continue;
      priv++;
      const c = { kam: b.id, km: s.km + s.voda, voda: s.voda, auto: null } as any,
        U = D.usekyCesty(c, a.id),
        plavby = U.map((q, i) => [q[1], (U[i + 1]?.[0] ?? 1) - q[0]] as const).filter(q => q[0] === 'more'),
        delka = plavby.reduce((n, q) => n + q[1], 0);
      over(plavby.length > 0 && plavby.length <= s.U!.filter(q => q.voda).length, `${a.id}–${b.id}: ${JSON.stringify(U)}`);
      over(Math.abs(delka - s.voda / c.km) < 0.02, `${a.id}–${b.id}: na vodě ${delka.toFixed(3)}, má být ${(s.voda / c.km).toFixed(3)}`);
      for (let k = 0.02; k < 1; k += 0.049)
        if (U.length > 1) over(D.povrchV(U, naSouS(U, k)) === 'zem', `${a.id}–${b.id}: přepadení na přívozu při ${k.toFixed(2)}`);
    }
  over(priv > 40, `přívozů jen ${priv}`);
}

// ═════════ příhody podle toho, co je kolem ═════════
{
  nova('astrachan', 4242);
  const na = (povrch: string, noc: boolean, T = 12) =>
    NA_CESTE.filter(s => s.cim?.includes('voda') && (!s.kdy || s.kdy({ povrch, noc, T, mraz: T < -4, vuz: 'lod', s: [] } as any))).map(s => s.id);
  over(!na('reka', true).includes('w_majak') && !na('reka', false).includes('w_tulen'), 'na řece je maják nebo tuleň');
  over(na('more', true).includes('w_majak') && na('more', false).includes('w_tulen'), 'na moři maják nebo tuleň chybí');
  over(
    ['w_vydra', 'w_vor', 'w_lucerna'].every(i => na('reka', true).includes(i) && !na('more', true).includes(i)),
    'říční příhody nesedí'
  );
  // na silnici před přívozem se nic z vody neděje
  const c = { kam: 'aschabad', km: 850, voda: 280, auto: null, cs: '', ic: 'walk', den: 7 } as any;
  if (misto(c.kam)) {
    RE.naCeste(c, undefined, undefined, 'baku', 0);
    const vid = new Set<string>();
    for (let k = 0; k <= 1; k += 0.02) (RE.ujeto(k), vid.add(RE.povrchTed()));
    over(vid.has('more') && vid.has('zem'), `do Ašchabadu je kolem jen ${[...vid]}`);
    RE.naCeste(null);
  }
}

// ═════════ co hráč zahlédl z letadla ═════════
{
  const { G } = nova('vorkuta', 4242),
    an = { id: 'v', t: 'an2', nak: [], st: 100, up: [], kde: 'vorkuta' } as any;
  let daleko = 0,
    n = 0;
  const cile = ['jakutsk', 'moskva', 'taskent', 'kijev', 'omsk', 'magadan', 'riga', 'perm'].filter(x => misto(x));
  for (const kam of cile)
    for (const k of [0.2, 0.5, 0.8]) {
      S.zna = [];
      S.nalezy = {};
      RE.naCeste({ kam, km: 3000, auto: an, cs: '', ic: 'plane', den: 1, pres: ['vorkuta', kam] } as any, undefined, undefined, 'vorkuta', k);
      const P = RE.polohaTed()!,
        r = RE.ucin(G as any, { t: '', mapa: 1, nalez: 'shoz' } as any, {}, 'cesta');
      over(
        r.pozn.some(t => /Na mapě přibylo/.test(t)),
        'nic se nezapsalo'
      );
      const [id] = Object.keys(S.nalezy || {});
      over(!!id && C.nalezV(id, 'shoz'), `${kam} ${k}: bedna nikde neleží`);
      n++;
      if (km(P, misto(id)!) > 420) daleko++;
      over(!okoli('vorkuta').some(m => m.id === id) || km(P, misto('vorkuta')!) < 500, `${kam} ${k}: zapsalo se místo u města, odkud se letělo`);
    }
  over(daleko <= n * 0.2, `${daleko} z ${n} zápisů je dál než 420 km od letadla`);
  RE.naCeste(null);
  // a na místě ji opravdu najde, jednou
  const [id] = Object.keys(S.nalezy || {});
  presun(G, id);
  const E = postav(S.cities[id]),
    p = E.props.filter(p => (p.k as string) === 'shoz' && !p.off);
  over(p.length >= 1 && E.lvl.boxes.some(b => b.id.startsWith('u@shoz')), `v místě ${id} bedna není`);
  over(!S.nalezy?.[id], 'bedna čeká i podruhé');
  over(C.nalezV(id, 'shoz'), 'mapa na ni zapomněla dřív, než ji někdo otevřel');
  S.cities[id].boxes[E.lvl.boxes.find(b => b.id.startsWith('u@shoz'))!.id] = [];
  over(!C.nalezV(id, 'shoz'), 'mapa ukazuje i otevřenou bednu');
  // známé kraje: i když už je všechno objevené, bedna někde je
  S.zna = CITIES.flatMap(c => okoli(c.id).map(m => m.id));
  S.nalezy = {};
  RE.naCeste(
    { kam: 'omsk', km: 1500, auto: an, cs: '', ic: 'plane', den: 1, pres: ['vorkuta', 'omsk'] } as any,
    undefined,
    undefined,
    'vorkuta',
    0.5
  );
  RE.ucin(G as any, { t: '', mapa: 1, nalez: 'shoz' } as any, {}, 'cesta');
  over(
    Object.keys(S.nalezy).length === 1 || Object.values(S.cities).some(c => c.nove?.some(q => q[0] === 'shoz' && q[1] < 0)),
    've známém kraji bedna zmizela'
  );
  RE.naCeste(null);
}

// ═════════ studna ═════════
{
  for (const m of ['baku', 'taskent', 'alma-ata'].filter(x => misto(x))) {
    const { G } = nova(m, 4242),
      kon = () => RE.kontext(G as any, 'ulice');
    over(!kon().studna, `${m}: studna je opravená předem`);
    RE.ucin(G as any, { t: '', studna: 1 } as any, {}, 'ulice');
    over(kon().studna && !!S.studny?.includes(S.city), `${m}: oprava se nezapsala`);
    const d = delat({ k: 'studna' } as any)!;
    S.water = 10;
    const v = d.f(G as any, { k: 'studna' } as any) as any;
    over(/zadarmo/.test(d.cs) && S.water >= 75 && v.dej[0][1] === 4, `${m}: u studny se nic nezměnilo`);
  }
}

// ═════════ rádio: kdo slíbí, že přijde, ten to má kousek ═════════
{
  let slibu = 0,
    dalekych = 0,
    prisli = 0;
  for (const m of ['vorkuta', 'jakutsk', 'saratov', 'taskent'])
    for (let s = 1; s <= 12; s++) {
      const { G } = nova(m, s * 31);
      S.t = 9 * 1440 + 20 * 60;
      S.dom = m;
      G.c.base.b = Math.max(0, G.c.base.b);
      S.vys = { noc: -1, n: s };
      for (const id of ['lide', 'ceny', 'ruce'] as const) {
        S.vys.noc = -1;
        const o = V.vysli(G as any, id, 'doma');
        over(o.od.length >= 1 && o.od.every(q => q.t && !/undefined|[{}[\]|]/.test(q.t + q.kde)), `${id}: ${JSON.stringify(o.od.map(q => q.t))}`);
        over(
          o.od.every(q => q.t.split(/[.?!…] ?/).every(w => w.trim().split(/\s+/).length <= 8)),
          `dlouhá věta: ${o.od.map(q => q.t)}`
        );
        for (const q of o.od) {
          const kde = CITIES.find(c => c.cs === q.cs),
            daleko = kde ? D.kmM(m, kde.id) > 300 : false;
          if (/dny pěšky|Balíme|Už jdeme|zapřahám|Vyrážím|plný vůz/.test(q.t)) (slibu++, over(!daleko, `${m}: „${q.t}“ z ${q.cs}, ${q.kde}`));
          if (daleko) dalekych++;
        }
      }
      // kdo se ozval na volání o pomoc, ten opravdu přijde
      const k = S.vys.jde!,
        jm = k.name;
      over(!!k && D.kmM(m, k.mesto) <= 300, `${m}: pomocník jde z ${k?.mesto}`);
      G.c.crew = [];
      S.parta = [];
      S.t = (S.vys.ruce || 0) * 1440 + 360;
      const N: string[] = [];
      G.novyCrew = (c: any) => novyCrew(c || novyClovek('x' + s, rng(s), 'sever'));
      V.denVysilani(G as any, N);
      if (G.c.crew.length)
        (prisli++, over(G.c.crew[0].name === jm && N.some(t => t.includes(jm) && t.includes(V.rekneSi(k))), `přišel někdo jiný: ${N}`));
      over(!S.vys.jde || !!S.vys.ruce, 'pomocník visí ve vzduchu');
    }
  over(slibu > 10 && dalekych > 20 && prisli > 20, `slibů ${slibu}, dalekých ${dalekych}, přišlo ${prisli}`);
}

// ═════════ fotka z dětství podle věku ═════════
{
  const { G } = nova('vorkuta', 4242),
    F = SCENY.filter(s => s.skup === 'fotka'),
    par = (a: number, b: number) => {
      S.vztB = {};
      S.vzt = {};
      S.parta = [a, b].map((vek, i) => {
        const c = novyClovek(`f${a}/${b}/${i}`, rng(a * 100 + b + i), 'sever');
        c.vek = vek;
        return novyCrew(c);
      });
      G.c.crew = [];
      const o = new Set<string>();
      let prvni = 0;
      for (let k = 0; k < 500; k++) {
        const x = VZ.vyberScenu(G as any);
        if (x?.s.skup === 'fotka') (o.add(x.s.id), (prvni = x.a.vek!));
      }
      return { o: [...o], prvni };
    };
  over(F.length === 4, `variant fotky ${F.length}`);
  for (const [a, b, id] of [
    [24, 27, 'fotka'],
    [19, 34, 'fotka_oddil'],
    [52, 22, 'fotka_mama'],
    [19, 73, 'fotka_babicka']
  ] as const) {
    const r = par(a, b);
    over(r.o.length === 1 && r.o[0] === id, `${a} a ${b} let: ${r.o}`);
    if (id !== 'fotka') over(r.prvni === Math.min(a, b), `${a} a ${b}: mluví ten starší`);
  }
  // celá skupina jen jednou za hru
  par(24, 27);
  S.vztB = { fotka_mama: 3 };
  let zas = 0;
  for (let k = 0; k < 300; k++) if (VZ.vyberScenu(G as any)?.s.skup === 'fotka') zas++;
  over(!zas, 'fotka se našla podruhé');
}

// ═════════ miminko ═════════
{
  const { G } = nova('vorkuta', 4242),
    c = G.c;
  c.lidi = 1;
  c.deti = 1;
  over(O.dospeli(c) === 0 && Object.values(O.prace(c)).every(n => !n), 'miminko pracuje');
  let platil = 0;
  for (let d = 0; d < 20; d++) {
    const N: string[] = [];
    c.lidi = 1;
    O.denLidi(G as any, c, N, () => {}, false);
    if (N.some(t => /Nájem/.test(t)) && c.lidi === 1) platil++;
  }
  over(!platil, `miminko zaplatilo nájem ${platil}×`);
  c.lidi = 11;
  over(O.dospeli(c) === 10 && Object.values(O.prace(c)).reduce((a, b) => a + b, 0) > 5, 'dospělí nepracují');
}

// ═════════ výbava dělá, co říká ═════════
{
  nova('vorkuta', 4242);
  const bot = (i: string, up: string[] = []) => ({ ...mk(i, 1), up }) as any;
  over(!drziNaLedu(bot('bagancata')) && drziNaLedu(bot('bagancata', ['hroty'])), 'hroty na ledu nepomáhají');
  over(drziNaLedu(bot('valenky')) && drziNaLedu(bot('holinky')) && !drziNaLedu(null), 'válenky a holínky na ledu nedrží');
  const z = Object.keys(ITEMS).filter(i => ITEMS[i].mag && (ITEMS[i].use || 1) > 1);
  over(z.length >= 3, `zbraní na dávky ${z.length}`);
  for (const i of z) {
    const a = it(bot(i)),
      b = it(bot(i, ['zasobnik'])),
      q = cislaV(a, b).find(x => x.n === 'dávek bez přebití')!;
    if (b.mag === a.mag) continue;
    const pocitej = (d: any) => {
      let n = d.mag,
        k = 0;
      while (n >= d.use) ((n -= d.use), k++);
      return k;
    };
    over(!!q && parseInt(q.x) === pocitej(b) && q.dl === pocitej(b) - pocitej(a), `${i}: ${JSON.stringify(q)}, čekáno ${pocitej(b)}`);
  }
  // baterka na zbrani svítí jako každá jiná
  S.eq = { zbran: bot('puska', ['svitilna']) } as any;
  S.hold = 'zbran';
  S.light = 0;
  over(!!weapon() && maSvetlo() && !zbranSviti(), 'vybitá svítilna na zbrani svítí');
  S.light = 50;
  over(zbranSviti(), 'nabitá svítilna na zbrani nesvítí');
  S.eq = { zbran: bot('puska') } as any;
  over(!maSvetlo() && !zbranSviti(), 'svítí i zbraň bez svítilny');
}
konec();
