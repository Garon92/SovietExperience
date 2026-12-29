// S vlastními lidmi se dá mluvit: každá volba, kterou nabídnou, jde splnit, stojí přesně to, co slibuje, a jednou za den.
// Doma, na cestě i ve vlaku, pro muže i ženu, před uložením i po něm.
import { bez, konec, nova, over, zpatky, znovu } from './zaklad';
import { JOBS } from '../../src/data/rules';
import { CO_DAR, JIDLO_DARY } from '../../src/data/lide';
import { it, S, dayN, has, type Crew, type St } from '../../src/core/state';
import { rng } from '../../src/core/rng';
import { novyClovek } from '../../src/game/lide';
import { novyCrew, denDoma, vernostRano } from '../../src/game/domov';
import { mujClovek, vem } from '../../src/game/parta';
import * as D from '../../src/game/druh';

const J = JSON.stringify,
  kus = (i: string, n = 1): St => ({ i, n, q: it(i).q || 0 }) as St,
  soucet = () => [...S.inv, ...S.store].reduce((a, s) => a + s.n, 0);
let cislo = 0;
const { G } = nova('vorkuta', 171995),
  zaklad = J(S);
/** Člověk hráče i s kartou. */
function clovek(f: boolean, x: Partial<Crew> = {}): Crew {
  const c = novyClovek('vorkuta/d' + ++cislo, rng(cislo * 77 + (f ? 1 : 0)), 'sever');
  c.f = f;
  const q = novyCrew(c);
  S.lide[q.id] = c;
  return Object.assign(q, { f, ver: 50, mood: 0, prani: undefined, pn: undefined, rysy: [], zn: [] }, x);
}
/** Kde se mluví: doma, venku s partou. */
function scena(kde: 'doma' | 'cesta', f: boolean, x: Partial<Crew> = {}, rysy: string[] = []) {
  const doma = kde === 'doma';
  zpatky(G, zaklad);
  Object.assign(G, {
    isHome: () => doma,
    naDvore: () => false,
    fireNear: () => true,
    floor: null,
    oblecParty: bez,
    calm: bez,
    drb: () => 'Prý přijde mráz.'
  });
  S.t = 1440 * 9 + 600;
  S.inv = [kus('chleb', 5), kus('cigarety', 5), kus('caj', 3), kus('vodka', 3), kus('sachy'), kus('harmonika'), kus('obvaz', 2)];
  S.store = [kus('tusonka', 40), kus('chleb', 5)];
  const q = clovek(f, x),
    dalsi = [clovek(!f), clovek(f)];
  q.rysy = rysy as any;
  S.lide[q.id].rysy = rysy as any;
  if (doma) ((S.parta = [dalsi[0]]), (G.c.crew = [q, dalsi[1]]));
  else ((S.parta = [q, dalsi[0]]), (G.c.crew = [dalsi[1]]));
  return { G, q };
}
const najdi = (id: string): Crew => [...S.parta, ...Object.values(S.cities).flatMap(c => c.crew)].find(q => q.id === id)!;
const cisty = (t: string) => typeof t === 'string' && t.length > 1 && !/[{}<>[\]]|undefined|null|NaN/.test(t);

// ——— každá nabídnutá volba jde udělat a stojí to, co má ———
const CAS: Record<string, number> = { caj: 20, vodka: 40, sachy: 60, hudba: 20 };
for (const kde of ['doma', 'cesta'] as const)
  for (const f of [false, true])
    for (const x of [
      {},
      { ver: 12 },
      { ver: 95, mood: 2 },
      { mood: -2.5 },
      { zran: 1 },
      { prani: 'vec', pn: 'chleb' },
      { prani: 'spolecnost' },
      { prani: 'dluh', pn: '40' },
      { prani: 'lek', pn: 'obvaz' }
    ] as Partial<Crew>[])
      for (const rysy of [[], ['opilec'], ['stridmy'], ['verny'], ['lhar'], ['zvedavy']])
        for (const sub of ['', 'ptat', 'dat', 'spolu']) {
          const { G, q } = scena(kde, f, x, rysy);
          if (x.zran) q.zran = S.t + 900;
          Object.assign(S.lide[q.id], { prani: x.prani, pn: x.pn });
          const M = D.moznostiDruh(G, q, sub),
            T = `${kde} ${f ? 'žena' : 'muž'} ${J(x)} ${rysy} ${sub}`;
          over(M.length > 0 && M.length <= 9, T + ': nabídka má ' + M.length);
          over(new Set(M.map(m => m.id)).size === M.length || M.every(m => m.id === 'nic'), T + ': volba je tam dvakrát');
          for (const m of M) {
            over(cisty(m.cs) && (!m.off || cisty(m.off)) && (!m.t || cisty(m.t)), `${T} ${m.id}: text „${m.cs} | ${m.off} | ${m.t}“`);
            if (m.off || m.sub || ['karta', 'durak', 'nic'].includes(m.id)) continue;
            const s = scena(kde, f, x, rysy);
            if (x.zran) s.q.zran = S.t + 900;
            Object.assign(S.lide[s.q.id], { prani: x.prani, pn: x.pn });
            const pred = soucet(),
              rub = S.rub,
              t = S.t,
              ver = s.q.ver!,
              r = D.odpovezDruh(s.G, s.q, m.id),
              TT = `${T} → ${m.id}`;
            over(cisty(r.t), `${TT}: odpověď „${r.t}“`);
            for (const p of r.pozn || []) over(cisty(p), `${TT}: poznámka „${p}“`);
            const dan =
                m.id.startsWith('dej:') ||
                ['caj', 'vodka'].includes(m.id) ||
                (m.id === 'prani' && ['vec', 'lek'].includes(x.prani!)) ||
                m.id === 'osetrit',
              strid = m.id === 'vodka' && rysy.includes('stridmy');
            over(pred - soucet() === (dan && !strid ? 1 : 0), `${TT}: ubylo ${pred - soucet()} věcí`);
            over(rub - S.rub === (m.id === 'prani' && x.prani === 'dluh' ? 40 : 0), `${TT}: zmizely peníze ${rub - S.rub}`);
            if (CAS[m.id] && !strid) over(S.t - t === CAS[m.id], `${TT}: trvalo to ${S.t - t}`);
            over(s.q.ver! >= 0 && s.q.ver! <= 100, `${TT}: věrnost ${s.q.ver}`);
            // co ukáže poznámka, to se opravdu stalo
            const slib = (r.pozn || []).map(p => /věrnost ([+−])(\d+)/.exec(p)).find(Boolean);
            if (slib)
              over(
                Math.round(s.q.ver!) - Math.round(ver) === (slib[1] === '−' ? -1 : 1) * +slib[2] ||
                  (slib[2] === '25' && s.q.ver === Math.min(100, ver + 25)),
                `${TT}: hlásí ${slib[0]}, z ${ver} je ${s.q.ver}`
              );
          }
        }

// ——— jednou za den, i po načtení, a zítra znova ———
for (const id of ['caj', 'vodka', 'sachy', 'hudba', 'zpravy', 'jak', 'novina']) {
  const { G, q } = scena('doma', false);
  S.denik = [[S.t, 'boj', 'Vyhnal jsi je']] as any;
  const sub = CAS[id] ? 'spolu' : 'ptat',
    jde = (x: Crew) => D.moznostiDruh(G, x, sub).some(m => m.id === id && !m.off),
    krat = id === 'jak' ? 2 : 1;
  over(jde(q), id + ': napoprvé to nejde');
  for (let i = 0; i < krat; i++) D.odpovezDruh(G, q, id);
  over(!jde(q), id + ': jde to týž den znova');
  znovu(G);
  const z = najdi(q.id);
  over(!jde(z), id + ': po načtení to jde znova');
  S.t += 1440;
  S.denik[0][0] = S.t;
  over(jde(z), id + ': další den to nejde');
}
// dárky: tři za den, každý další míň, zamčená a oblíbená věc se nenabídne
{
  const { G, q } = scena('doma', true),
    V: number[] = [];
  for (let i = 0; i < 3; i++) {
    const v = q.ver!;
    over(D.odpovezDruh(G, q, 'dej:cigarety').ok, 'dárek ' + i + ' neprošel');
    V.push(q.ver! - v);
  }
  over(V[0] > V[1] && V[1] > V[2] && V[2] > 0, 'dárky neklesají: ' + V.join());
  znovu(G);
  const z = najdi(q.id),
    n = has(S.inv, 'cigarety'),
    v = z.ver;
  over(D.odpovezDruh(G, z, 'dej:cigarety').ok === false && has(S.inv, 'cigarety') === n && z.ver === v, 'čtvrtý dárek po načtení prošel');
  over(D.moznostiDruh(G, z).find(m => m.id === '>dat')?.off, 'nabídka dárků nehlásí, že je dost');
}
{
  const { G, q } = scena('doma', false);
  S.inv = [kus('cigarety', 2), kus('chleb', 1)];
  S.store = [];
  S.zamky = ['cigarety'];
  S.inv[0].zam = 1 as any;
  const M = D.moznostiDruh(G, q, 'dat').map(m => m.id);
  over(!M.includes('dej:cigarety') && M.includes('dej:chleb'), 'zamčená věc je v nabídce: ' + M);
  over(D.odpovezDruh(G, q, 'dej:cigarety').ok === false && has(S.inv, 'cigarety') === 2, 'zamčená věc se dala');
}
// mimo domov se nedá ze skladu na druhém konci města
{
  const { G, q } = scena('cesta', false);
  S.inv = [];
  over(
    D.moznostiDruh(G, q, 'dat').every(m => m.off),
    'na cestě se dává z domácího skladu'
  );
  over(
    D.moznostiDruh(G, q, 'spolu')
      .filter(m => ['caj', 'vodka'].includes(m.id))
      .every(m => m.off),
    'na cestě se vaří čaj z domácího skladu'
  );
}

// ——— přání: jednou, a přesně to, co chtěl ———
for (const [prani, pn, cim] of [
  ['vec', 'chleb', 'prani'],
  ['vec', 'chleb', 'dej:chleb'],
  ['lek', 'obvaz', 'prani'],
  ['dluh', '40', 'prani'],
  ['spolecnost', '', 'sachy'],
  ['spolecnost', '', 'caj']
] as const) {
  const { G, q } = scena('doma', false, { ver: 30 });
  Object.assign(S.lide[q.id], { prani, pn: pn || undefined });
  Object.assign(q, { prani, pn: pn || undefined });
  D.odpovezDruh(G, q, cim);
  const T = `přání ${prani} přes ${cim}`;
  over(q.ver === 55, `${T}: věrnost ${q.ver}`);
  over(!q.prani && !S.lide[q.id].prani, T + ': přání zůstalo');
  over((S.stats.prosby || 0) === 1, T + ': prosba se započítala ' + S.stats.prosby);
  znovu(G);
  const z = najdi(q.id),
    v = z.ver!;
  D.odpovezDruh(G, z, 'prani');
  over(z.ver! <= v + 10 && (S.stats.prosby || 0) === 1, T + ': po načtení se splnilo znova');
}
// bez věci ani bez peněz se nesplní nic
for (const [prani, pn] of [
  ['vec', 'chleb'],
  ['lek', 'obvaz'],
  ['dluh', '40']
]) {
  const { G, q } = scena('doma', false, { ver: 30 });
  Object.assign(S.lide[q.id], { prani, pn });
  S.inv = [];
  S.store = [];
  S.rub = 5;
  over(D.moznostiDruh(G, q)[0].off, prani + ': nabízí splnit, i když není čím');
  over(D.splnDruhovi(G, q, D.zCeho(G)) && q.ver === 30 && S.rub === 5 && S.lide[q.id].prani, prani + ': splnilo se bez věci');
}

// ——— co řekne o ránu, to ráno opravdu přijde ———
for (const rysy of [[], ['verny'], ['stridmy'], ['opilec'], ['cynik']])
  for (const mood of [-2, -0.5, 0, 2])
    for (const ver of [15, 50, 90])
      for (const jidlo of [true, false]) {
        const { G, q } = scena('doma', false, { ver, mood }, rysy);
        S.store = jidlo ? [kus('tusonka', 60)] : [];
        S.inv = [];
        const nikdoNevari = mood === 0;
        for (const x of [...S.parta, ...G.c.crew]) x.job = nikdoNevari ? 'hlida' : 'vari';
        const { v, h, hlad } = D.vernostZitra(G, q),
          pred = q.ver!;
        S.t += 1440;
        denDoma(G, [], bez);
        const ted = najdi(q.id)?.ver ?? 0;
        const sedi = (x: number) => Math.abs(ted - Math.max(0, Math.min(100, pred + x))) < 0.6;
        // když jídlo nestačí jen na někoho, řekne obě možnosti a jedna z nich přijde
        over(
          hlad ? (hlad < 1 ? sedi(v) || sedi(h) : sedi(h)) : sedi(v),
          `ráno ${rysy} nálada ${mood} věrnost ${ver} ${jidlo ? 'sytí' : 'hlad'}: slíbeno ${v.toFixed(2)} nebo ${h.toFixed(2)} (${hlad}), je ${(ted - pred).toFixed(2)}`
        );
        over(!!hlad === !jidlo, `ráno ${rysy}: jídlo ${jidlo}, hlad ${hlad}`);
        if (nikdoNevari) over(hlad === (jidlo ? 0 : rysy[0] === 'stridmy' ? hlad : 1), `ráno ${rysy}: hladových ${hlad}`);
      }
over(vernostRano({ ver: 50, mood: 0, rysy: [] } as any, [], true, 0) === -7, 'hladový člověk neztrácí věrnost');

// ——— vzít s sebou a nechat doma: důvod a skutečnost se shodují ———
for (const kde of ['doma', 'cesta'] as const)
  for (const plno of [false, true])
    for (const x of [{}, { zran: 1 }, { vyp: 'v1' }] as Partial<Crew>[])
      for (const ven of [false, true]) {
        const { G, q } = scena(kde, false, x);
        if (x.zran) q.zran = S.t + 900;
        S.parta = S.parta.filter(y => y !== q);
        G.c.crew = G.c.crew.filter((y: Crew) => y !== q);
        (ven ? S.parta : G.c.crew).push(q);
        if (plno) while (S.parta.length < 9) S.parta.push(clovek(false));
        if (ven && x.vyp) continue;
        const ne = D.procNejde(G, q),
          byl = S.parta.includes(q),
          r = D.odpovezDruh(G, q, 'ven');
        over(!!r.ok === !ne && S.parta.includes(q) === (ne ? byl : !byl), `ven ${kde} ${plno} ${J(x)} ${ven}: důvod „${ne}“, výsledek ${r.ok}`);
      }

// ——— kdo je a kdo není můj člověk ———
{
  const { q, G } = scena('doma', false),
    npc = (id: string, x: any = {}) => ({ id, side: 'druh', npc: { id, hired: true, ...x } }) as any;
  over(mujClovek({ id: 'd:' + q.id, crew: q } as any) === q, 'parťáka hra nezná');
  over(mujClovek(npc(q.id)) === q, 'kdo sedí doma, toho hra nezná');
  over(mujClovek(npc('h' + q.id)) === q, 'hlídku na dvoře hra nezná');
  over(!mujClovek(npc('hv0')), 'voják platí za parťáka');
  over(!mujClovek({ ...npc('un' + q.id), docasny: true, crew: q }), 'odvlečený si povídá');
  over(!mujClovek({ id: q.id, npc: { id: q.id } } as any), 'nenajatý člověk platí za parťáka');
  over(!mujClovek(null) && !mujClovek(undefined), 'nikdo není nikdo');
  G.c.crew = [];
  S.parta = [];
  over(!mujClovek(npc(q.id)), 'kdo odešel, ten pořád patří ke mně');
}
// kdo na kartě chybí (stará pozice), s tím se mluví taky
{
  const { G, q } = scena('doma', true);
  delete S.lide[q.id];
  for (const sub of ['', 'ptat', 'dat', 'spolu'])
    for (const m of D.moznostiDruh(G, q, sub))
      if (!m.off && !m.sub && !['karta', 'durak', 'nic', 'ven'].includes(m.id)) over(cisty(D.odpovezDruh(G, q, m.id).t), 'bez karty: ' + m.id);
}
// ani den plný povídání z nikoho neudělá oddaného člověka
{
  const { G, q } = scena('doma', false, { ver: 30 });
  for (let k = 0; k < 6; k++)
    for (const sub of ['ptat', 'dat', 'spolu']) for (const m of D.moznostiDruh(G, q, sub)) if (!m.off && m.id !== 'durak') D.odpovezDruh(G, q, m.id);
  over(q.ver! > 40 && q.ver! < 65, 'za den povídání je věrnost ' + q.ver);
}
void [vem, JOBS, CO_DAR, JIDLO_DARY];
konec();
