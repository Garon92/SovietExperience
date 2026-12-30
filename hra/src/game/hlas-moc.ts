// POZOR, PROZRAZUJE: hlasy, které vedou k moci. Kdo z měst volá, co se s tím dá na místě dělat a kdy je slib splněný.
import type { Hra } from './base';
import { S, ProbS, Ukol, clamp, dayN, pan, stat, sviti } from '../core/state';
import { hash } from '../core/rng';
import type { Rng } from '../core/rng';
import type { Maly } from '../data/hlasy-male';
import { DIK, Moc, VIDI_SVETLO, VOLA_POTIZ } from '../data/hlasy-moc';
import { PROBL, PROBLEMY } from '../data/problemy';
import { SEFOVE } from '../data/nepratele';
import { CITIES, City as MestoD, MESTO } from '../data/cities';
import { kMestu, misto, obecM } from '../data/mista';
import { audio } from '../audio/audio';
import { chceMluvit } from './pani';
import { hodiSe, jeHlavni, kolikSviti, mocS, naProblem, trafa, zaznamy } from './moc';
import { rozsvitLampu } from '../world/pridane';
import { domov, trafVeCtvrti } from './svet';
import { domuLide } from './obyvatele';
import { slovoM } from './sila';
import { hl, uzavri, vel } from './hlasy';
import type { Velky } from './hlasy';
import { povest } from './rezie';
import { zapis } from './denik';

type V = Velky & { maly?: Maly };
/** Kolik slibů najednou: víc by nebyly sliby, ale seznam. */
const SLIBU = 2;
const sliby = () => (S.ukoly || []).filter(u => u.hl);

// ——— kdo se ozve ———
/** Doplní předlohu podle města: potíž mluví svými slovy, u světla je vidět, co už hráč rozsvítil. */
export function slozMoc(m: Maly, j: string, u: string, r: Rng): Maly {
  if (m.moc === 'potiz') {
    const D = PROBL[j];
    if (!D) return m;
    const o = D.obchod[1],
      k = velikost(u);
    return {
      ...m,
      ic: D.ic,
      cs: D.cs,
      t: D.t,
      s: D.t,
      v: VOLA_POTIZ[j] ? [VOLA_POTIZ[j]] : m.v,
      kdo: r.int(0, 3),
      chce: typeof o === 'number' ? undefined : o.map(([i, n]) => [i, Math.max(1, Math.round(n * k))] as [string, number])
    };
  }
  if (m.moc === 'svetlo' && kolikSviti() > 0 && r.ch(0.5)) return { ...m, v: VIDI_SVETLO };
  return m;
}
/** Kolikrát větší je potíž ve větším městě; stejně to počítá okno Moc. */
const velikost = (id: string) => +(0.7 + 0.2 * (MESTO[kMestu(id)]?.pop || 1)).toFixed(2);
/** Vybere hlas, který někam vede. null = teď nikdo takový není. */
export function volaMoc(r: Rng, kd: (m: string) => number, sl: 0 | 1 | 2): string | null {
  if (!S.moc || dayN() < 3 || !(S.stats.hlasu || 0) || sliby().length >= SLIBU) return null;
  const H = hl();
  if (H.L.some(h => vel(h.id)?.maly?.moc)) return null;
  const tu = kMestu(S.city),
    max = sl === 0 ? 1.6 : 4.5,
    volno = (id: string) => id !== tu && id !== 'moskva' && !H.L.some(h => h.m === id) && !sliby().some(u => u.mesto === id),
    dny = kd,
    // kdo kraj prochodil, toho volají odjinud: v Jakutsku by jinak nikdy nevyšel z prvních pár měst
    prosel = (k: string) => Object.keys(S.cities).filter(id => MESTO[kMestu(id)]?.kraj === k).length,
    doma = MESTO[tu]?.kraj,
    dost = !!doma && prosel(doma) > 5,
    L = CITIES.filter(c => volno(c.id) && dny(c.id) <= max && slovoM(c.id) !== 'jestene' && (!dost || c.kraj !== doma || chceMluvit(c.kraj))),
    sv = kolikSviti(),
    // malým městům stačí málo, velká si říkají o světlo, až když má hráč za sebou menší
    pop = sv < 2 ? 2 : sv < 6 ? 3 : sv < 14 ? 4 : 5,
    tma = L.filter(c => !sviti(c.id) && c.pop <= pop && c.id !== kMestu(domov() || '') && !(jeHlavni(c.id) && !pan(c.kraj))),
    pani = L.filter(c => jeHlavni(c.id) && !pan(c.kraj) && !S.pani?.[c.kraj]?.slab && SEFOVE[c.kraj]),
    potize = L.filter(c => !naProblem(c.id)),
    W: [Moc, MestoD[], number][] = [
      ['potiz', potize, 3],
      ['svetlo', tma, sl ? 1.6 : 1.3],
      ['dum', L.filter(c => c.pop > 1 || !S.cities[c.id]), 1.2],
      ['pan', pani, pani.some(c => chceMluvit(c.kraj)) ? 6 : sl ? 4 : 1.6]
    ],
    X = W.filter(w => w[1].length && !H.mal.slice(-2).includes(w[0]));
  if (!X.length) return null;
  let q = r() * X.reduce((a, w) => a + w[2], 0);
  const [moc, M] = X.find(w => (q -= w[2]) <= 0) || X[0],
    vaha = (c: MestoD) =>
      ((S.cities[c.id] ? 1 : 1.8) * (prosel(c.kraj) ? 1 : 1.6) * (moc === 'pan' && chceMluvit(c.kraj) ? 6 : 1)) / (0.5 + dny(c.id));
  let k = r() * M.reduce((a, c) => a + vaha(c), 0);
  const c = M.find(x => (k -= vaha(x)) <= 0) || M[0];
  let j = '0';
  if (moc === 'potiz') {
    // odchod lidí se řeší doma v okně Domov, z rádia by nedával smysl
    const P = PROBLEMY.filter(p => p.id !== 'odchod' && hodiSe(p, c) && dayN() - (mocS().bylo[p.id] ?? -99) >= 24);
    if (!P.length) return null;
    const v = Object.fromEntries(P.map(p => [p.id, p.kr || p.tag ? 1.7 : 1]));
    j = r.w(v);
  }
  return `m:${moc}:${r.int(1, 999999)}:${c.id}:${j}`;
}
/** Hráč přijel do města, odkud se volá o pomoc: od téhle chvíle je to jeho starost a okno Moc o ní ví. */
export function prijelMoc() {
  for (const h of S.hl?.L || []) {
    const v = vel(h.id);
    if (v?.maly?.moc !== 'potiz' || v.u !== S.city || potizHlasu(h.id)) continue;
    const id = v.id.split(':')[4],
      m = obecM(v.u),
      do_ = Math.max(h.do, dayN() + 4),
      // totéž, co město trápí i bez rádia, je jedna starost; cokoliv jiného má vedle ní svoji vlastní
      uz = mocS().prob.find(p => !p.jak && !p.hl && p.m === m && p.id === id);
    if (uz) ((uz.hl = h.id), (uz.do = Math.max(uz.do, do_)));
    else mocS().prob.push({ id, m, do: do_, k: velikost(v.u), hl: h.id });
    mocS().bylo[id] = dayN();
  }
}
/** Kvůli čemu hlas volal. Jiná starost téhož města to není. */
export const potizHlasu = (id: string): ProbS | undefined => mocS().prob.find(p => p.hl === id);
/** Volá odtud někdo o pomoc? Pak si město další starost nepřidá, dokud se tahle nevyřeší. */
export const volaPotiz = (m: string) =>
  !!S.hl?.L.some(h => {
    const v = vel(h.id);
    return v?.maly?.moc === 'potiz' && obecM(v.u) === m;
  });

// ——— slib ———
/** Hráč to slíbil: v rohu a v zápisníku to zůstane, dokud se to nestane. Žádný termín. */
export function slib(G: Hra, v: V, k: Moc, x: Pick<Ukol, 'cs' | 'ic' | 'key'>) {
  (S.ukoly ||= []).push({ id: 'h' + hash(v.id), k: 'h_' + k, n: 1, h: 0, mesto: v.u, od: S.t, hl: v.id, ...x });
  G.ui.hud();
}

// ——— splněno ———
/** Potíž je pryč, ať už ji hráč vyřešil u toho, kdo volal, nebo v okně Moc: hlas se zavře a město se odvděčí. */
export function potizPryc(G: Hra, p: ProbS) {
  const h = S.hl?.L.find(q => {
    const v = vel(q.id);
    return q.id === p.hl || (!p.hl && v?.maly?.moc === 'potiz' && obecM(v.u) === p.m && v.id.split(':')[4] === p.id);
  });
  if (h) uzavri(G, h.id, 1);
  pomocSvetlu(G, p.m);
}
/** Kdo městu pomohl, tomu město pomůže se světlem: jednu trafostanici spraví samo. */
function pomocSvetlu(G: Hra, id: string) {
  if (sviti(id)) return;
  for (const c of zaznamy(id)) {
    const n = trafVeCtvrti(c.id);
    for (let k = 0; k < n; k++) {
      if ((c.trafo || 0) & (1 << k)) continue;
      c.trafo = (c.trafo || 0) | (1 << k);
      const t = trafa(id);
      if (c.id === S.city) rozbzuc(G, k);
      zapis('bolt', `${MESTO[obecM(id)].cs}: trafostanici spravili sami. ${t.ma} z ${t.chce}`);
      setTimeout(() => G.ui.toast(`Jednu trafostanici spravili sami · ${t.ma} z ${t.chce}`, 'bolt', 2), 1500);
      return;
    }
  }
}
/** Hráč u toho je: trafostanice se rozsvítí před očima. */
function rozbzuc(G: Hra, k: number) {
  const p = G.city.props[G.city.trafo?.[k] ?? -1];
  if (!p) return;
  p.on = false;
  rozsvitLampu(G.city, p);
  G.view?.rechunk(p);
  G.outLamps();
}
/** Něco velkého se stalo: nečeká na to někdo, komu to hráč slíbil? */
export function splnenoMoc(G: Hra, moc: 'svetlo' | 'dum' | 'pan', co: string) {
  const L = sliby().filter(
    u =>
      u.k === 'h_' + moc &&
      (moc === 'svetlo'
        ? obecM(u.mesto) === obecM(co)
        : moc === 'pan'
          ? MESTO[u.mesto]?.kraj === co
          : u.mesto === S.city && !!u.key?.startsWith(co + '/'))
  );
  for (const u of L) {
    S.ukoly = S.ukoly!.filter(x => x !== u);
    const v = vel(u.hl!),
      N: string[] = [];
    stat('slibyHlasu');
    stat('prosby');
    G.xp(moc === 'pan' ? 220 : 110);
    // děkuje kraj, kde to bylo, ne ten, kde hráč zrovna stojí
    povest('k:' + (misto(u.mesto)?.kraj || 'stred'), moc === 'pan' ? 10 : 6);
    if (v?.dar[0]) hl().dary.push({ id: v.id });
    if (moc === 'svetlo') domuLide(2, N, `${misto(u.mesto)!.cs}: `);
    if (moc === 'dum') {
      const h = G.c.houses[co];
      if (h) h.lide = 1;
      N.push('Zůstali v budově a pracují. Dává dvojnásob');
    }
    if (moc === 'pan') for (const c of Object.values(S.cities)) if (c.kraj === co && c.cis) c.cis.strach = clamp(c.cis.strach - 8, 0, 100);
    zapis('radio', 'Slib splněný. ' + u.cs);
    // ozvou se ještě jednou, tentokrát ne o pomoc
    const m = S.city;
    setTimeout(() => {
      if (S.city !== m) return;
      audio.sfx('static', { vol: 0.4, rate: 0.9 });
      G.ui.toast(`„${DIK[moc][hash(u.id) % DIK[moc].length]}“`, 'radio', 2);
      for (const t of N) G.ui.toast(t, 'people', 1);
      G.ui.hud();
    }, 2600);
  }
}
/** Slib, který už nejde splnit: pána mezitím odstranil někdo jiný, budova je hráčova dřív, než to slíbil. */
export function srovnejSliby(G: Hra) {
  for (const u of sliby()) {
    if (u.k === 'h_svetlo' && sviti(u.mesto)) splnenoMoc(G, 'svetlo', u.mesto);
    else if (u.k === 'h_pan' && pan(MESTO[u.mesto]?.kraj)) splnenoMoc(G, 'pan', MESTO[u.mesto].kraj);
    // dům, který už je hráčův, nikdo nedrží: kdo v něm byl, ten je venku
    else if (u.k === 'h_dum' && u.key && u.mesto === S.city) {
      const co = u.key.split('/').slice(0, 2).join('/');
      if (G.c.houses[co]?.mine) splnenoMoc(G, 'dum', co);
    }
  }
}
/** Pánova slabina, dokud vládne. */
export const slabina = (k: string) => (pan(k) ? undefined : S.pani?.[k]?.slab);
