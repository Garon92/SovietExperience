// Přejezd: zaplatit cestu, přepnout město i se skladem, dopočítat dny, které mezitím uběhly doma i ve Svazu.
import type { Hra } from './base';
import { S, City, dayN, stat, clamp, add, mk, it, um, has, dar, kusy } from '../core/state';
import { R, hash } from '../core/rng';
import { misto, jeMale, jeCast, kMestu, okoli, casti, jmenoCasti, Male } from '../data/mista';
import { KRAJ } from '../data/kraje';
import { Cesta, zaplatCestu, presunAuto, dopad, kmM, vrakyTu } from './doprava';
import { denSvazu, zapisCeny, svaz, cz, smena } from './obchod';
import { denTras } from './trasy';
import { denDluhu } from './vymahaci';
import { denDoma } from './domov';
import { vUkolech } from './ukoly';
import { zapis } from './denik';
import { cvic } from './vyvoj';
import { zapomen } from './mesto';
import { vynosDomu } from './vynosy';
import { prijezd, prozrad, znaMesto } from './pravidla';
import { vyber } from './rezie';
import { denMoci } from './moc';
import { denVyprav } from './vyprava';
import { denTvare } from './tvar';
import { denUmeni } from './umeni';
import { zapisTok, denDvoru } from './dvory';

/** Zná hráč tohle místo? Malá místa se musí objevit, města jsou na každé mapě. */
export const zna = (id: string) => (jeMale(id) ? !!S.zna?.includes(id) || !!S.cities[id] : znaMesto(kMestu(id)));
/** Přidá do mapy malé místo. Vrátí ho, když je nové. */
export function objev(id: string): Male | null {
  if (!id || zna(id)) return null;
  (S.zna ||= []).push(id);
  stat('mist');
  return misto(id) as Male;
}
/** Objeví nejbližší neznámé místo u města. */
export function objevU(mesto: string, n = 1): Male[] {
  const o: Male[] = [];
  for (const m of okoli(kMestu(mesto))) if (o.length < n && !zna(m.id) && objev(m.id)) o.push(m);
  return o;
}
/** Nové město podle kraje; první příjezd ho založí. */
export function nove(id: string): City {
  const m = misto(id)!,
    k = Object.keys(S.cities).filter(x => !jeMale(x) && !jeCast(x)).length,
    neb = jeMale(id)
      ? 1
      : jeCast(id)
        ? Math.min(9, (S.cities[kMestu(id)]?.danger || 1) + +id.split('#')[1] - 1)
        : Math.min(8, 1 + Math.floor(k * 0.7) + (m.pop > 3 ? 1 : 0));
  return zapomen.nove(id, (hash(id + S.seed) % 1e6) + 11, neb, m);
}
/** Přepne na jiné město: sklad zůstává, kde je. */
export function prestup(G: Hra, id: string, od: number) {
  const c = G.c;
  zapisTok(G);
  c.left = od;
  c.sklad = S.store;
  const nov = !S.cities[id];
  if (nov) S.cities[id] = nove(id);
  S.city = id;
  const n = S.cities[id];
  S.store = n.sklad || [];
  delete n.sklad;
  S.kde = undefined; // do nového města se přijíždí, ne vrací
  G.load();
  vrakyTu();
  return nov;
}
/** Dny mimo domov, každý zvlášť: ceny, trasy, daně, osady i lhůty vědí, kolikátého zrovna je. Vrátí zprávy. */
export function dnyPryc(G: Hra, d0: number): string[] {
  const ted = S.t,
    n = dayN() - d0,
    V: string[] = [];
  if (n <= 0) return V;
  for (let i = Math.max(1, n - 44); i <= n; i++) {
    S.t = i === n ? ted : (d0 + i - 1) * 1440 + 360;
    denSvazu(G, V);
    denTras(G, V);
    denDvoru(G, V, true);
    denMoci(G, V);
    denPraci(G, V);
    denVyprav(G, V);
  }
  S.t = ted;
  if (um('cheZareni')) S.rad = clamp(S.rad - 25 * n, 0, 100);
  denTvare(G, V);
  vUkolech.den(G);
  const N = shrn(V, n);
  denDluhu(G, N);
  return N;
}
/** Zprávy za víc dní do pár řádků: peníze a věci se sečtou, co se opakuje, stačí jednou. */
export function shrn(V: string[], n: number): string[] {
  const P: Record<string, number> = {},
    O = new Map<string, number>(),
    D = new Map<string, number>(),
    N: string[] = [];
  for (const x of V) {
    const m = /^(Trasy|Daně z měst): (.+?)\s?₽/.exec(x),
      o = /^(Osady|Dvory): (.+)$/.exec(x);
    if (m) P[m[1]] = (P[m[1]] || 0) + (parseFloat(m[2].replace(/\s/g, '').replace('−', '-').replace('+', '').replace(',', '.')) || 0);
    else if (o)
      for (const k of o[2].split(', ')) {
        const q = /^\+(\d+) (.+)$/.exec(k),
          C = o[1] === 'Dvory' ? D : O;
        if (q) C.set(q[2], (C.get(q[2]) || 0) + +q[1]);
      }
    else if (!N.includes(x)) N.push(x);
  }
  const za = n > 1 ? ` za ${n} ${n < 5 ? 'dny' : 'dní'}` : '',
    H: string[] = [];
  if (Math.abs(P.Trasy || 0) >= 1) H.push(`Trasy: ${P.Trasy > 0 ? '+' : '−'}${cz(Math.abs(Math.round(P.Trasy)))} ₽${za}`);
  if (P['Daně z měst']) H.push(`Daně z měst: ${cz(Math.round(P['Daně z měst']))} ₽${za}`);
  for (const [cs, C] of [
    ['Osady', O],
    ['Dvory', D]
  ] as const)
    if (C.size)
      H.push(
        `${cs}${za}: ` +
          [...C]
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([i, k]) => `+${k} ${i}`)
            .join(', ')
      );
  return [...H, ...N].slice(0, 11);
}
/** Rozdělané práce v kraji: koleje a dodávky objednané po rádiu. */
export function denPraci(G: Hra, N: string[]) {
  for (const p of [...(S.prace || [])])
    if (p.do <= dayN()) {
      S.prace = S.prace!.filter(x => x !== p);
      if (p.typ === 'trat') {
        (S.trate ||= []).push(p.k);
        const [a, b] = p.k.split('|');
        N.push(`Koleje ${misto(a)!.cs} – ${misto(b)!.cs} jsou hotové`);
        zapis('kolej', `Koleje ${misto(a)!.cs} – ${misto(b)!.cs}`);
        G.xp(90);
      }
    }
  for (const d of [...(S.dodavky || [])])
    if (d.do <= dayN()) {
      S.dodavky = S.dodavky!.filter(x => x !== d);
      const L = d.kam === S.city ? S.store : S.cities[d.kam] ? (S.cities[d.kam].sklad ||= []) : S.store;
      if (d.i === 'rub') {
        S.rub += d.n;
        N.push(`Po rádiu přišlo ${d.n} ₽`);
      } else {
        add(L, kusy(d.i, d.n));
        N.push(`Dodávka: ${it(d.i).cs} ${d.n}×`);
      }
    }
}
/** Práce party doma za dny, kdy tam hráč nebyl. */
function doma(G: Hra, dni: number, N: string[]) {
  const c = G.c;
  if (dni < 1) return;
  const out = new Map<string, number>(),
    L: string[] = [];
  const get = (i: string, n = 1) => {
    add(S.store, mk(i, n, 10));
    out.set(i, (out.get(i) || 0) + n);
  };
  for (let i = 0; i < Math.min(dni, 12); i++) {
    if (c.stations.truhlik) get('brambory', [0, 1, 2, 4][c.stations.truhlik]);
    if (c.crew.length) denDoma(G, L, get, true);
    vynosDomu(G, c, get, N, dayN() - i);
  }
  denUmeni(G, N, get);
  const V = [...out].sort((a, b) => b[1] * it(b[0]).val - a[1] * it(a[0]).val).slice(0, 4);
  if (V.length) N.push('Doma přibylo: ' + V.map(([i, n]) => `${it(i).cs} ${n}×`).join(', '));
  for (const x of L.filter(x => /odeš|zmiz|domlá|umř/.test(x)).slice(0, 3)) N.push(x);
}
/** Vyjede a dorazí. Vrátí 'ok', nebo proč to nejde. */
export function cestuj(G: Hra, c: Cesta): string {
  if (c.ne) return c.ne;
  if (c.pal && c.pal[2] < c.pal[1]) return 'Málo paliva';
  if (dopad(c).hp >= S.hp) return S.zena ? 'To bys nepřežila' : 'To bys nepřežil';
  const od = S.t,
    d0 = dayN(),
    pryc = S.city;
  if (G.floor) G.packSeen();
  zaplatCestu(G, c);
  S.t += Math.max(10, Math.round(c.den * 1440));
  const vrak = presunAuto(c),
    nov = prestup(G, c.kam, od);
  if (vrak) G.vzkazy.push(vrak);
  dorazil(G, c, pryc, d0, nov);
  return 'ok';
}
/** Co se stane po příjezdu: zprávy, ceny, sliby, nová místa na mapě. */
export function dorazil(G: Hra, c: { km: number; auto: any }, pryc: string, d0: number, nov: boolean) {
  const m = misto(S.city)!,
    N = dnyPryc(G, d0),
    n = G.c,
    kde = kMestu(S.city);
  G.xp(Math.round((nov ? 70 : 12) + c.km / 25));
  if (nov) {
    stat(jeMale(S.city) ? 'malych' : 'mest');
    zapis(KRAJ[m.kraj]?.ic || 'map', `Poprvé: ${m.cs}`);
    if (KRAJ[m.kraj] && !Object.values(S.cities).some(x => x !== n && MK(x.id) === m.kraj)) {
      stat('kraju');
      N.push(`Nový kraj: ${KRAJ[m.kraj].cs}. ${KRAJ[m.kraj].pravidlo}: ${KRAJ[m.kraj].prav}`);
      G.xp(120);
    }
    if (!jeMale(S.city) && smena()) N.push('Rubly tu neberou, jen věc za věc');
  }
  vUkolech.mesto(G, S.city);
  N.push(...G.vzkazy.splice(0));
  const pryc0 = n.left ? S.t - n.left : 0;
  delete n.left;
  if (pryc0 > 60) {
    // celé dny už dvůr odpracoval, dožene se jen dnešek
    const g = G.catchUp(n.tok ? Math.min(pryc0, S.t % 1440) : pryc0);
    if (g) N.push(g);
    doma(G, Math.floor(pryc0 / 1440), N);
  }
  svaz();
  if (!jeMale(S.city)) zapisCeny();
  // cestou je vidět, co leží u silnice
  const L = [...okoli(kde), ...okoli(kMestu(pryc))].filter(x => !zna(x.id) && x.id !== S.city);
  for (const x of L) {
    const z = kmM(pryc, x.id) + kmM(x.id, S.city) - kmM(pryc, S.city);
    if ((z < 45 && R.ch(0.6)) || (nov && !jeMale(S.city) && x === okoli(kde)[0])) {
      objev(x.id);
      N.push('Na mapě: ' + (x.cs.toLowerCase().includes(x.ru.toLowerCase()) ? x.cs : `${x.cs}, ${x.ru.toLowerCase()}`));
    }
  }
  if (nov && R.ch(0.3)) {
    const z = prozrad(kde, kmM);
    if (z) N.push(`Na žádné mapě není: ${misto(z)!.cs}`);
  }
  if (c.auto) cvic('riz', 20, 'prijezd');
  n.day = dayN();
  G.save();
  G.checkGoals();
  const uvod = prijezd(G, c.auto || null, nov);
  if (uvod) G.spust(uvod, 'cesta', 1500);
  if (N.length) {
    n.news = N;
    setTimeout(() => G.mode === 'volno' && !G.lock && G.ui.news(N, m.cs), 2400);
  }
}
const MK = (id: string) => misto(id)?.kraj;
export { um, has, clamp };

// ——— čtvrti velkého města ———
export type JakCast = 'metro' | 'auto' | 'pesky';
export interface CestaCast {
  id: JakCast;
  cs: string;
  ic: string;
  min: number;
  cena: number;
  ne?: string;
  t: string;
}
/** Čím se dá dostat do jiné čtvrti a co to stojí. */
export function doCastiJak(G: Hra): CestaCast[] {
  const o: CestaCast[] = [],
    A = ((S.auta || []) as any[]).filter(a => a.kde === S.city && !a.trasa && !a.vrak && !['vlak', 'lod', 'an2'].includes(a.t)),
    metro = G.city.blds.some(b => b.kind === 'metro'),
    moje = metro && Object.entries(G.c.houses).some(([k, h]) => h.mine && G.city.blds[+k.split('/')[0]]?.kind === 'metro'),
    zdejsi = S.rod === 'stred',
    cena = moje || zdejsi ? 0 : 15;
  // kdo má celý střed země, tomu metro jezdí všude
  if (dar('k:stred')) o.push({ id: 'metro', cs: 'Metrem', ic: 'metro', min: 2, cena: 0, t: 'Vlaky jezdí jen pro tebe.' });
  else if (metro)
    o.push({
      id: 'metro',
      cs: 'Metrem',
      ic: 'metro',
      min: 12,
      cena,
      ne: S.rub < cena ? `chybí ${Math.ceil(cena - S.rub)} ₽` : '',
      t: moje ? 'Stanice je tvoje.' : zdejsi ? 'Znáš zadní schodiště.' : 'Metraři chtějí mýto.'
    });
  if (A.length) o.push({ id: 'auto', cs: 'Autem', ic: 'truck', min: 14, cena: 0, t: 'Auto pojede s tebou.' });
  o.push({ id: 'pesky', cs: 'Pěšky', ic: 'boots', min: 48, cena: 0, t: 'Cestou se může něco stát.' });
  return o;
}
export async function doCasti(G: Hra, id: string, jak: JakCast) {
  const J = doCastiJak(G).find(j => j.id === jak);
  if (!J || J.ne || id === S.city || G.mode !== 'volno' || G.lock) return;
  if (G.rd) return void G.ui.toast('Na dvoře se bojuje', 'sirena', -1);
  const od = S.t,
    pryc = S.city;
  G.lock = true;
  await G.dim(1, 420);
  if (G.floor) G.packSeen();
  S.rub -= J.cena;
  G.pass(J.min, jak === 'pesky' ? {} : { rest: true });
  // půlnoc cestou už odbavil nový den
  const d1 = dayN();
  if (jak === 'auto') {
    const a = ((S.auta || []) as any[]).find(a => a.kde === pryc && !a.trasa && !a.vrak && !['vlak', 'lod', 'an2'].includes(a.t));
    if (a) a.kde = id;
  }
  const nov = prestup(G, id, od),
    n = G.c,
    N = [...dnyPryc(G, d1), ...G.vzkazy.splice(0)],
    pryc0 = n.left ? S.t - n.left : 0;
  delete n.left;
  if (pryc0 > 60) {
    const g = G.catchUp(n.tok ? Math.min(pryc0, S.t % 1440) : pryc0);
    if (g) N.push(g);
    doma(G, Math.floor(pryc0 / 1440), N);
  }
  if (jak === 'metro') {
    const b = G.city.blds.find(b => b.kind === 'metro'),
      en = b && G.city.entries.find(e => e.b === b.id);
    if (en) G.naUlici([en.out[0], en.out[1] + 1], 0);
  }
  if (nov) {
    stat('casti');
    G.xp(45);
    zapis('train', `Poprvé: ${misto(id)!.cs}`);
  }
  G.lock = false;
  void G.dim(0, 700);
  G.ui.ctvrt(jmenoCasti(id), misto(kMestu(id))!.cs);
  G.save();
  G.checkGoals();
  if (N.length) n.news = N;
  if (jak === 'pesky' && R.ch(0.4)) {
    const v = vyber(G, 'cesta');
    if (v) G.spust(v, 'cesta', 1200);
  }
}
export { casti, jmenoCasti };
