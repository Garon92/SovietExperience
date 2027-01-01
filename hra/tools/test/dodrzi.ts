// Co hra řekne dřív, než se hráč rozhodne, to se pak i stane: čím rádio láká, co udělá modul, co umí zbraň v ruce parťáka, kolik vynese vyhláška.
import { over, konec, nova, boj, text } from './svet';
import { S, mk, add } from '../../src/core/state';
import { VSECHNY } from '../../src/data/hlasy';
import { MALE } from '../../src/data/hlasy-male';
import { MOCNE } from '../../src/data/hlasy-moc';
import { cestyK, hromada, jeTam, nejlip, navic, slibene } from '../../src/game/odmeny';
import { ITEMS, LOOT } from '../../src/data/items';
import { UMI_ZBRAN } from '../../src/data/boj';
import { JM, JM_DRUH, LEDOVKA_OD } from '../../src/data/pojmenovane';
import { CITIES } from '../../src/data/cities';
import { STAVBY, MODULY, LAZEN } from '../../src/data/vyroba';
import { VYZKUM } from '../../src/data/vyroba';
import { VYHLASKY } from '../../src/data/moc';
import * as tov from '../../src/game/tovarna';
import * as M from '../../src/game/moc';
import { jedeTed, cimSeDela, spocitej, vyrobky } from '../../src/game/planovac';
import { sanceHrozba } from '../../src/game/domovnik';

// ═════════ 1. rádio: čím kdo láká, to tam opravdu je ═════════
const V: any[] = [...VSECHNY, ...MALE, ...MALE.filter(m => m.jinak).map(m => ({ ...m, ...m.jinak, id: m.id + '*' })), ...MOCNE];
nova();
// volby mocných hlasů skládá hra až na místě, ty se zkoušejí zvlášť
const tabulka = (t: string, n: number) => Array.from({ length: n }, () => mk(LOOT[t][0][0] as string));
for (const w of V) {
  const L = w.vez.filter((i: string) => i[0] !== '@');
  if (w.d !== 'past' && w.o.length) for (const i of L) over(jeTam(w, i), `${w.id}: láká na ${i} a nemá ho`);
  for (const v of w.o)
    for (const f of [v.ok, v.no]) {
      if (!f?.loot) continue;
      for (let k = 0; k < 4; k++) {
        const H = hromada(w, f, tabulka, 40);
        over(H.length === Math.max(f.n || 3, slibene(w, f).length), `${w.id}: v hromadě ${H.length} místo ${f.n || 3}`);
        for (const i of slibene(w, f))
          over(
            H.some(s => s.i === i && s.n > 0),
            `${w.id}: slíbená ${i} v hromadě není`
          );
      }
      if (w.d === 'past')
        for (const i of slibene(w, f))
          over(
            LOOT[f.loot].some(x => x[0] === i),
            `${w.id}: past slibuje, co v ní být nemůže: ${i}`
          );
    }
  for (const i of L) {
    const c = nejlip(w, i);
    if (!c) continue;
    over(cestyK(w, i).every(x => !x.jiste) || c.jiste, `${w.id}: k věci ${i} se radí nejistá cesta, i když je jistá`);
    // kdo přiveze, co stojí na kartě a u odměny, ten na ni má
    const mam: Record<string, number> = Object.fromEntries([...(w.chce || []), ...navic(w, i)]);
    for (const [q, n] of c.v.da || []) over((mam[q] || 0) >= n, `${w.id}: na ${i} je potřeba ${n}× ${q}, karta řekne ${mam[q] || 0}`);
  }
}
// kdo láká na materiál na trafostanici, ten ho hráči i dá, v každém městě
for (const c of CITIES) for (const i of MOCNE.find(m => m.moc === 'svetlo')!.vez) if (i[0] !== '@') over(M.cenaTrafa(c.id).some(([q, n]) => q === i && n > 0), `${c.id}: na trafostanici chybí ${i}`); // prettier-ignore

// ═════════ 2. plánovač neradí stroj, který kvůli počasí stojí, když to umí i jiný ═════════
const bezSnehu = CITIES.filter(c => ['asie', 'kavkaz', 'jih', 'sever', 'jakut'].includes(c.kraj)).filter(
  (c, i, A) => A.findIndex(x => x.kraj === c.kraj) === i
);
let jede = 0,
  stoji = 0;
for (const c of bezSnehu) {
  const { G } = nova(c.id, 4242),
    Y = G.yard;
  S.vyz = VYZKUM.map(x => x.id);
  // tavič už na dvoře stojí: i tak se na jaře neradí on
  const tav: any = { id: 9001, k: 'tavic', x: 1, z: 1, r: 0, rec: 0, in: {}, out: 0, p: 0, hp: 100 };
  Y.y.m.push(tav);
  for (const obd of [0, 1, 2, 3])
    for (const snih of [false, true]) {
      Object.assign(Y.env, { obd, snih, T: snih ? -12 : 14, spi: false });
      for (const i of vyrobky(Y)) {
        const d = cimSeDela(Y, i);
        if (!d) continue;
        if (jedeTed(Y, d.k)) jede++;
        else stoji++;
        const jine = Object.entries(STAVBY).some(
          ([k, x]: any) => k !== d.k && jedeTed(Y, k) && x.recs?.some((r: any) => r.out === i && !r.h && (!r.kr || r.kr.includes(c.kraj)))
        );
        over(jedeTed(Y, d.k) || !jine, `${c.id}, období ${obd}, sníh ${snih}: ${i} radí ${d.k}, které stojí`);
        const q = spocitej(Y, i, 1).L.find((x: any) => x.i === i);
        over(!q?.k || !!q.ceka === !jedeTed(Y, q.k), `${c.id}: ${i} přes ${q?.k} čeká: ${q?.ceka}`);
      }
    }
}

over(jede > 500 && stoji > 0, `plánovač: ${jede} rad jede, ${stoji} čeká`);

// ═════════ 3. modul a stupeň: co slíbí bublina, to se stane, a rozjetá várka v lázni přežije ═════════
function dvur() {
  const { G } = nova('saratov', 171995);
  S.vyz = VYZKUM.map(x => x.id);
  Object.assign(G, { yv: { spark() {}, aim: new Map(), sonda() {} }, solids() {}, units: [] });
  const Y = G.yard,
    misto = (k: any, f = (_x: number, _z: number) => true): [number, number] | null => {
      for (let x = 0; x < G.city.w; x++) for (let z = 0; z < G.city.h; z++) if (!Y.why(k, x, z) && f(x, z)) return [x, z];
      return null;
    };
  return { G, Y, misto };
}
{
  const { G, Y, misto } = dvur();
  let druhu = 0;
  const cisla = (m: any) => [Y.tempoStale(m) * 100, Y.navic(m) * 100, Y.kwOf(m), Y.dym(m)].map(x => Math.round(x * 10) / 10);
  for (const k of Object.keys(STAVBY) as any[]) {
    const p = misto(k),
      m = p && Y.put(k, p[0], p[1]);
    if (!m) continue;
    if (!tov.mistaM(m) || !Y.recs(m).length) {
      Y.del?.(m);
      continue;
    }
    druhu++;
    for (const i of Object.keys(MODULY)) {
      m.mo = [];
      const pred = cisla(m),
        D = tov.dopad(Y, m, { mo: [i] });
      m.mo = [i];
      const po = cisla(m),
        zmen = pred.filter((x, j) => x !== po[j]).length;
      over(D.r.length === zmen, `${k} + ${i}: bublina slibuje ${text(D.r)}, změnilo se ${text(pred)} → ${text(po)}`);
      m.mo = [];
    }
    Y.del?.(m);
  }
  over(druhu >= 8, `moduly zkoušené jen na ${druhu} strojích`);
  void G;
}
for (const cim of ['modul', 'stupen', 'vyndat'] as const)
  for (const dost of [false, true]) {
    const { G, Y, misto } = dvur(),
      p = misto('elektrolyza', (x, z) => !Y.why('agregat', x + 3, z))!,
      m = Y.put('elektrolyza', p[0], p[1])!,
      g = Y.put('agregat', p[0] + 3, p[1])!;
    if (cim === 'vyndat')
      m.mo = Object.keys(MODULY)
        .filter(i => tov.dopad(Y, m, { mo: [i] }).r.some(r => r[0] === 'proud' && r[2] === 1))
        .slice(0, 1);
    const kw = dost ? 900 : Math.ceil(Y.kwOf(m) * LAZEN.sat) + 1;
    (Y as any).vykon = (q: any) => (q === g ? kw : 0);
    add(S.store, mk('ropa', 40));
    Y.naplnit(g);
    for (const [i, n] of Y.rec(m).in) add(S.store, mk(i, n));
    Y.naplnit(m);
    for (let i = 0; i < 12 && !m.p; i++) Y.step(0.2);
    over(m.p > 0, `lázeň s ${kw} kW se nerozjela`);
    const pred = Y.kwOf(m);
    let D;
    if (cim === 'modul') {
      const i = Object.keys(MODULY).find(i => tov.dopad(Y, m, { mo: [i] }).r.some(r => r[0] === 'proud' && r[2] === -1))!;
      add(S.store, mk(i, 1));
      D = tov.dopad(Y, m, { mo: [i] });
      over(tov.vlozModul(G, m, i), 'modul nejde vložit');
    } else if (cim === 'stupen') {
      const s = tov.dalsiStupen(m)!;
      for (const [i, n] of s.cena) add(S.store, mk(i, n));
      D = tov.dopad(Y, m, { lv: (m.lv || 0) + 1 });
      over(tov.vylepsi(G, m), 'stupeň nejde');
    } else {
      D = tov.dopad(Y, m, { mo: [] });
      over(tov.vyndejModul(G, m, 0), 'modul nejde vyndat');
    }
    over(Y.kwOf(m) === pred, `${cim}: rozjetá várka chce najednou ${Y.kwOf(m)} místo ${pred} kW`);
    over(!!D.lazen === !dost, `${cim}, proudu ${kw}: varování ${text(D.lazen)}`);
    for (let i = 0; i < 400 && !m.out; i++) Y.step(0.2);
    over(m.out > 0, `${cim}, proudu ${kw}: várka v lázni přišla vniveč`);
    over(!m.dob, `${cim}: po várce platí pořád starý příkon`);
    over(Y.kwOf(m) > pred, `${cim}: další várka má chtít víc než ${pred}, chce ${Y.kwOf(m)}`);
  }

// ═════════ 4. zbraň s jménem dělá svoje i v ruce parťáka, a kde ne, tam to karta řekne ═════════
const ZBRANE = Object.values(JM).filter(j => ITEMS[j.i].slot === 'zbran');
async function rana(jm: string, o: { mraz?: boolean; zezadu?: boolean; padne?: boolean; daleko?: number } = {}) {
  const { G, f, postav, parta } = boj(),
    u = parta(6, 3),
    j = JM[jm],
    dal = o.daleko || 1,
    A = postav('lupic', 6 + dal, 3),
    B = postav('lupic', 6 + dal, 4),
    C = postav('lupic', 4, 2);
  for (const w of [A, B, C]) Object.assign(w, { hp: 900, max: 900, foe: { ...w.foe, arm: 40, dodge: 0 }, a: { look: { kind: 'clovek' } }, ry: 0 });
  if (o.padne) A.hp = 1;
  B.hp = C.hp = 890;
  G.me.x = 14;
  G.me.z = 1;
  u.crew.eq.zbran = { ...mk(j.i), jm: jm === '-' ? undefined : jm };
  u.hp = 40;
  Object.assign(u.crew, { rysy: [], ver: 60, dov: {}, lvl: 3 });
  S.parta = [u.crew];
  f.blow = async () => {};
  f.komu = () => (A.st === 'mrtvy' ? undefined : A);
  let ran = 0;
  const harm = f.harm.bind(f),
    H: any[] = [];
  f.harm = async (w: any, k: number, cr: boolean, d: any, kdo: any) => (
    H.push([w === A ? 'A' : w === B ? 'B' : 'C', k, cr, kdo === u]),
    ran++,
    harm(w, k, cr, d, kdo)
  );
  return { G, f, u, A, B, C, H, j };
}
for (const j of ZBRANE) {
  const kusu = 24;
  let vse: any[] = [],
    A: any = {},
    q: any;
  for (let n = 0; n < kusu; n++) {
    q = await rana(j.id);
    await q.f.mateTurn(q.u);
    vse = vse.concat(q.H);
    for (const k in q.A.fx) A[k] = Math.max(A[k] || 0, q.A.fx[k]);
    if (q.A.prib) A.prib = 1;
    A.uhojen = Math.max(A.uhojen || 0, q.u.hp);
    A.prvni = (A.prvni || 0) + (q.H[0]?.[2] && q.H[0][0] === 'A' ? 1 : 0);
  }
  over(vse.length > 0, `${j.id}: parťák s ní ani jednou netrefil`);
  over(!!A.hori === (j.id === 'plamen'), `${j.id}: hoří ${A.hori}`);
  over(!!A.prib === (j.id === 'kotva'), `${j.id}: přibitý ${A.prib}`);
  if (j.id === 'domaci') over(A.omracen, 'domaci: nesrazil');
  // broky letí i do toho, kdo stojí vedle, stejně jako z ruky hráče
  const vedle = ['dlouhanoc', 'smrtka'].includes(j.id) || !!UMI_ZBRAN[j.i]?.siroka;
  over(vse.some(h => h[0] === 'B') === vedle || j.id === 'smrtka', `${j.id}: zasáhl souseda`);
  over(vse.some(h => h[0] === 'C') === (j.id === 'smrtka'), `${j.id}: zasáhl toho vedle sebe`);
  over(
    vse.every(h => h[3]),
    `${j.id}: rána parťáka se počítá jako hráčova`
  );
  if (j.id === 'atamanka') over(A.prvni >= kusu * 0.6, `atamanka: první rána kritická ${A.prvni} z ${kusu}`);
  if (j.id === 'chirurg') over(A.uhojen > 40, 'chirurg: parťáka neuzdravil');
}
over(ZBRANE.filter(j => !JM_DRUH.has(j.id)).every(j => ['posledni', 'argument', 'hladove', 'tichatana', 'septanda'].includes(j.id)), 'neznámá zbraň jen pro hráče: ' + ZBRANE.filter(j => !JM_DRUH.has(j.id)).map(j => j.id)); // prettier-ignore
for (const id of JM_DRUH) over(JM[id], `JM_DRUH zná ${id}, které není`);

// ═════════ 5. vyhláška: kolik slíbí, tolik vynese ═════════
{
  const { G } = nova('saratov', 171995),
    c = G.c;
  (S.svit ||= {} as any).saratov = 1 as any;
  over(M.dan(c) > 0, 'svítící město nic neplatí, není co zkoušet');
  for (const ma of ['', ...VYHLASKY.map(v => v.id)])
    for (const v of VYHLASKY) {
      c.vyhl = ma || undefined;
      const slib = M.dan(c, ma === v.id ? '' : v.id);
      M.vyhlas(G, 'saratov', v.id);
      over(c.vyhl === (ma === v.id ? undefined : v.id), `${ma} → ${v.id}: platí ${c.vyhl}`);
      over(M.dan(c) === slib, `${ma || 'nic'} → ${v.id}: slíbeno ${slib}, je ${M.dan(c)}`);
    }
}

// ═════════ 6. Pádný argument pomůže i na domovníka a Ledovka říká, od kolika stupňů bije ═════════
{
  const { G } = nova('saratov', 171995),
    u: any = { max: 200, foe: {} };
  const bez = sanceHrozba(G, u).p;
  S.eq.zbran = { ...mk('kladivo'), jm: 'argument' };
  S.hold = 'zbran';
  const s = sanceHrozba(G, u);
  over(s.p > bez && s.z.some(x => x[0] === 'Pádný argument'), `hrozba domovníkovi: ${bez} → ${s.p}`);
  over(JM.ledovka.t.includes(String(-LEDOVKA_OD)), 'Ledovka neříká, od kolika stupňů: ' + JM.ledovka.t);
}
konec();
