// Zastávky na trati a Velká cesta: co oprava dá, kdo trať přehradí a kolik ještě chybí přes celou zemi.
import type { Hra } from './base';
import { S, add, clamp, dayN, has, it, mk, obdobi, pan, stat } from '../core/state';
import { R, hash } from '../core/rng';
import { MESTO } from '../data/cities';
import { KRAJ } from '../data/kraje';
import { misto } from '../data/mista';
import { DZ, Zast, cenaZast, jeZast, naUseku, usekZ, zastM } from '../data/zastavky';
import { soucetV, VAG, VAGONY } from '../data/vagony';
import { cestU, stupen } from '../data/tuning';
import { maFrezu } from './tuning';
import { poKoleji } from '../data/auta';
import { klicTrati, naCesteZ, naTrati, opraveno, poKolejich, rozpis, trate, useky, zaplatRozpis, zatarM } from './koleje';
import { zapis } from './denik';
import { domov } from './svet';
import { doTydne, domuPrijde } from './osady';
import { prijdou, volnoDoma } from './obyvatele';
import { cvic } from './vyvoj';

export { DZ, jeZast, naUseku, zastM };
export const opravenaZ = (id: string) => !!S.zast?.[id];
export const tady = (): Zast | undefined => (jeZast(S.city) ? zastM(S.city) : undefined);
/** Zastávku hráč zná, když byl na jednom konci úseku, nebo úsek opravil. */
export function znamZ(z: Zast): boolean {
  return !!(S.zast?.[z.id] || S.cities[z.id] || S.zna?.includes(z.id) || S.cities[z.a] || S.cities[z.b] || trate().includes(usekZ(z)));
}
/** Všechny zastávky, které mají být na mapě. */
export function znameZ(): Zast[] {
  const o: Zast[] = [];
  for (const u of useky()) for (const z of naUseku(u[0], u[1])) if (znamZ(z)) o.push(z);
  return o;
}
/** Staví tu osobní vlak? */
export const stavi = (id: string) => !jeZast(id) || (zastM(id)?.typ === 'z_stanice' && opravenaZ(id));
/** Zátaras, který stojí přímo u téhle zastávky. */
export const zatarZ = (id: string) => S.zatar?.find(q => q.z === id);
export const hlidany = (k: string) => {
  const [a, b] = k.split('|');
  return naUseku(a, b).some(z => z.typ === 'z_domek' && opravenaZ(z.id));
};

// ——— co z toho je ———
const ZBOZI: Record<string, [string, number][]> = {
  zima: [['uhli', 8], ['drevo', 7], ['ruda', 6]], // prettier-ignore
  jih: [['obili', 7], ['bavlna', 4], ['ropa', 5]], // prettier-ignore
  '': [['srot', 8], ['drevo', 7], ['uhli', 7], ['cihly', 5], ['ocel', 3]] // prettier-ignore
};
/** Zboží vlečky: každá vozí pořád totéž. */
export function zboziZ(z: Zast): [string, number] {
  const L = (z.tags.includes('zima') || z.tags.includes('hory') ? ZBOZI.zima : z.tags.includes('poust') ? ZBOZI.jih : ZBOZI['']).filter(q => {
    try {
      return !!it(q[0]);
    } catch {
      return false;
    }
  });
  return L[hash('zb' + z.id) % L.length];
}
/** Vagon, který leží u vykolejeného vlaku. */
export const vagonZ = (z: Zast) => {
  const L = VAGONY.filter(v => v.id !== 'sluzba' && v.id !== 'salonni');
  return L[hash('vag' + z.id) % L.length];
};
const lidnatost = (z: Zast) => (MESTO[z.a]?.pop || 1) + (MESTO[z.b]?.pop || 1);
/** Kolik zastávka vydělá za den. */
export const rublu = (z: Zast) => (z.typ === 'z_stanice' ? 8 + lidnatost(z) * 5 : z.typ === 'z_prejezd' ? 10 + lidnatost(z) * 4 : 0);
export const JEDE = ['z_stanice', 'z_vlecka', 'z_tabor'];
/** Co dá oprava téhle zastávky, konkrétně a krátce. */
export function darZ(z: Zast): string {
  if (z.typ === 'z_stanice') return `Vlaky tu začnou stavět. Cestující zaplatí ${rublu(z)} ₽ za den.`;
  if (z.typ === 'z_prejezd') return `Mýto poplyne tobě: ${rublu(z)} ₽ za den.`;
  if (z.typ === 'z_vlecka') {
    const [i, n] = zboziZ(z);
    return `Každý den přijede domů ${n}× ${it(i).cs.toLowerCase()}.`;
  }
  if (z.typ === 'z_vrak') return `${vagonZ(z).cs}: postavíš ho na koleje a je tvůj.`;
  return DZ[z.typ].dar;
}
/** Kolik která zastávka přinesla dnes; do týdenní zprávy to jde s osadami. */
export function denZast(N: string[]) {
  const d = S.cities[domov()];
  for (const [id, od] of Object.entries(S.zast || {})) {
    const z = zastM(id);
    if (!z || (JEDE.includes(z.typ) && (!opraveno(z.a, z.b) || zatarM(z.a, z.b)))) continue;
    const r = rublu(z);
    if (r) {
      S.rub += r;
      doTydne('rub', r);
    } else if (z.typ === 'z_vlecka') {
      domuPrijde(...zboziZ(z));
    } else if (z.typ === 'z_tabor' && d && dayN() > od && (dayN() - od) % 5 === 0 && volnoDoma()) prijdou(d, R.int(1, 2), N, `${z.cs}: `);
  }
  denZatarasu(N);
  if (S.expres && !stojiExpres()) {
    const r = VYDELEK_EXPRESU;
    S.rub += r;
    doTydne('rub', r);
    if (d && (dayN() - S.expres) % 4 === 3 && volnoDoma()) prijdou(d, R.int(1, 3), N, 'Expresem: ');
  }
}
export const VYDELEK_EXPRESU = 260;

// ——— zátarasy a závěje ———
export const usekCs = (k: string) =>
  k
    .split('|')
    .map(m => misto(m)?.cs)
    .join(' – ');
export function denZatarasu(N: string[]) {
  const Z = (S.zatar ||= []);
  for (const q of [...Z])
    if (dayN() >= q.do) {
      Z.splice(Z.indexOf(q), 1);
      N.push(`Trať ${usekCs(q.k)} zase jede`);
    }
  // vlaky na trasách před zátarasem čekají, po silnici se jezdí dál; kdo má frézu, vyjede a závěj cestou uklidí
  if (Z.length)
    for (const t of (S.trasy || []) as { a: string; b: string; auto: string; stoji?: number }[]) {
      if (!naTrati(t.a) || !naTrati(t.b) || poKolejich(t.a, t.b)) continue;
      const q = poKolejich(t.a, t.b, true, 1.6, true),
        a = (S.auta as { id: string; t: string; up: string[] }[] | undefined)?.find(a => a.id === t.auto);
      if (!a || !poKoleji(a.t)) continue;
      if (q && !(maFrezu(a) && naCesteZ(q.L).every(z => z.t === 'zavej'))) t.stoji = Math.max(t.stoji || 0, dayN() + 1);
    }
  const T = trate(),
    zima = obdobi() === 0;
  if (T.length < 3 || Z.length >= 1 + Math.floor(T.length / 18) || !R.ch(zima ? 0.1 : 0.06)) return;
  const kand = R.shuf(T.filter(k => !hlidany(k) && !Z.some(q => q.k === k)))
    .map(k => naUseku(...(k.split('|') as [string, string])).find(z => !(z.typ === 'z_most' && opravenaZ(z.id))))
    .filter(Boolean) as Zast[];
  for (const z of kand) {
    const pane = !pan(z.kraj),
      t = zima && (!pane || R.ch(0.5)) ? 'zavej' : pane ? 'pan' : '';
    if (!t) continue;
    Z.push({ k: usekZ(z), z: z.id, t: t as 'pan', kr: z.kraj, od: dayN(), do: dayN() + R.int(8, 13) });
    N.push(t === 'pan' ? `Trať ${usekCs(usekZ(z))} někdo přehradil: ${z.cs}` : `Trať ${usekCs(usekZ(z))} zapadla: ${z.cs}`);
    zapis('kolej', `Nejezdí se: ${usekCs(usekZ(z))}`);
    return;
  }
}
/** Trať je volná: zátaras rozebraný, závěj odházená. */
export function uklidZatar(id: string): boolean {
  const q = zatarZ(id);
  if (!q) return false;
  S.zatar = S.zatar!.filter(x => x !== q);
  stat('zatar');
  return true;
}

// ——— oprava ———
export const chybiZ = (z: Zast): [string, number][] =>
  rozpis(cenaZast(z))
    .map(([i, n, ma]) => [i, n - ma] as [string, number])
    .filter(q => q[1] > 0);
/** Opraví zastávku. Vrátí, co se tím změnilo. */
export function opravZ(G: Hra, z: Zast): string[] {
  const N: string[] = [];
  // ocel napřed: co z kolejnic zbude, je na položku, která chce kolejnice
  zaplatRozpis(
    cenaZast(z)
      .slice()
      .sort((a, b) => +(b[0] === 'ocel') - +(a[0] === 'ocel'))
  );
  (S.zast ||= {})[z.id] = dayN();
  if (!S.zna?.includes(z.id)) (S.zna ||= []).push(z.id);
  stat('zastavek');
  zapis(DZ[z.typ].ic, `Opraveno: ${z.cs}`);
  G.xp(Math.round(130 * (1 + S.lvl * 0.12)));
  cvic('mec', 70, 'trat');
  if (z.typ === 'z_vrak') {
    const v = vagonZ(z);
    (S.vagNaz ||= []).push(v.id);
    N.push(`${VAG[v.id].cs} je tvůj. Připojíš ho v okně vagonů`);
  }
  velkaZmena();
  return N;
}

// ——— síla pánů ———
/** Jaký díl tratí v kraji jezdí, 0 až 1. */
export function dilKraje(k: string): number {
  let n = 0,
    o = 0;
  for (const u of useky())
    if (MESTO[u[0]]?.kraj === k || MESTO[u[1]]?.kraj === k) {
      n++;
      if (opraveno(u[0], u[1])) o++;
    }
  return n ? o / n : 0;
}

// ——— Velká cesta ———
/** Odkud může začínat: západní konce trati. */
const ZAPAD = ['leningrad', 'kaliningrad', 'brest', 'lvov', 'murmansk', 'riga', 'tallin', 'odessa', 'minsk', 'vilnius'];
export const VYCHOD = 'vladivostok';
export interface VelkaC {
  od: string;
  L: string[];
  km: number;
  hot: number;
  /** úseky, které ještě nejezdí */ chybi: [string, string][];
  /** mosty na opravených úsecích, které leží v řece */ mosty: Zast[];
  /** hotový díl 0 až 1 */ p: number;
}
let vcS: typeof S | null = null,
  vcK = '',
  vc: VelkaC | null = null;
export const velkaZmena = () => void (vcK = '');
const mostyU = (a: string, b: string) => naUseku(a, b).filter(z => z.typ === 'z_most' && !opravenaZ(z.id));
/** Nejkratší úplně hotová cesta od západu k Tichému oceánu: koleje i mosty. */
function celaCesta(): VelkaC | null {
  let o: VelkaC | null = null;
  for (const od of ZAPAD) {
    const q = hotovaCesta(od, VYCHOD);
    if (q && (!o || q.km < o.km)) o = { od, L: q.L, km: Math.round(q.km), hot: Math.round(q.km), chybi: [], mosty: [], p: 1 };
  }
  return o;
}
/** Nejkratší spojení po opravených kolejích, na kterém nechybí most. Zátarasy a závěje nevadí, ty přejdou. */
function hotovaCesta(od: string, kam: string): { km: number; L: string[] } | null {
  const D: Record<string, number> = { [od]: 0 },
    F: Record<string, string> = {},
    Q = new Set([od]),
    U = useky().filter(u => opraveno(u[0], u[1]) && !mostyU(u[0], u[1]).length);
  while (Q.size) {
    const u = [...Q].reduce((a, b) => (D[b] < D[a] ? b : a));
    Q.delete(u);
    if (u === kam) {
      const L = [u];
      while (L[0] !== od) L.unshift(F[L[0]]);
      return { km: D[u], L };
    }
    for (const [a, b, km] of U) {
      const v = a === u ? b : b === u ? a : '';
      if (v && D[u] + km < (D[v] ?? 1e9)) {
        D[v] = D[u] + km;
        F[v] = u;
        Q.add(v);
      }
    }
  }
  return null;
}
/** Nejkratší cesta od západu k Tichému oceánu, počítáno tím, co ještě chybí. */
export function velka(): VelkaC | null {
  const k = S.seed + '/' + trate().length + '/' + Object.keys(S.zast || {}).length;
  if (k === vcK && vcS === S) return vc;
  vcK = k;
  vcS = S;
  vc = celaCesta();
  // co už jede od moře k moři, to platí, i když by jinudy bylo k dodělání blíž
  if (vc) return vc;
  // Dijkstra od východu: opravené kilometry váží jen trochu, chybějící naplno
  const D: Record<string, number> = { [VYCHOD]: 0 },
    F: Record<string, string> = {},
    Q = new Set([VYCHOD]),
    hot = new Set<string>(),
    SO: Record<string, [string, number][]> = {};
  for (const u of useky()) {
    (SO[u[0]] ||= []).push([u[1], u[2]]);
    (SO[u[1]] ||= []).push([u[0], u[2]]);
  }
  while (Q.size) {
    let u = '',
      m = 1e9;
    for (const q of Q) if (D[q] < m) ((m = D[q]), (u = q));
    Q.delete(u);
    hot.add(u);
    for (const [v, km] of SO[u] || []) {
      if (hot.has(v)) continue;
      const w = D[u] + (opraveno(u, v) ? km * 0.12 + mostyU(u, v).length * 30 : km);
      if (w < (D[v] ?? 1e9)) {
        D[v] = w;
        F[v] = u;
        Q.add(v);
      }
    }
  }
  const od = ZAPAD.filter(m => D[m] !== undefined).sort((a, b) => D[a] - D[b])[0];
  if (!od) return null;
  const L = [od];
  while (L[L.length - 1] !== VYCHOD) L.push(F[L[L.length - 1]]);
  const o: VelkaC = { od, L, km: 0, hot: 0, chybi: [], mosty: [], p: 0 },
    kmU: Record<string, number> = Object.fromEntries(useky().map(u => [klicTrati(u[0], u[1]), u[2]]));
  for (let i = 1; i < L.length; i++) {
    const km = kmU[klicTrati(L[i - 1], L[i])],
      M = mostyU(L[i - 1], L[i]);
    o.km += km;
    o.mosty.push(...M);
    if (!opraveno(L[i - 1], L[i])) o.chybi.push([L[i - 1], L[i]]);
    else if (!M.length) o.hot += km;
  }
  o.km = Math.round(o.km);
  o.hot = Math.round(o.hot);
  o.p = o.km ? clamp(o.hot / o.km) : 0;
  return (vc = o);
}
/** Kde expres přes celou zemi zrovna stojí; prázdné = jezdí. */
export function stojiExpres(): string {
  const c = velka();
  if (!c || !c.L.length) return '';
  const q = (S.zatar || []).find(x => c.L.some((m, i) => i && klicTrati(c.L[i - 1], m) === x.k));
  return q ? misto(q.z)?.cs || usekCs(q.k) : '';
}
export const STUPNE: [number, number, string][] = [
  [0.25, 600, 'Čtvrtina země'],
  [0.5, 1500, 'Půlka země'],
  [0.75, 3000, 'Tři čtvrtiny země']
];
/** Je Velká cesta za další hranicí a ještě to nikdo neoslavil? Počítá se i most, načtená hra a hranice, na kterou nebyl čas. */
export function jeCoSlavit(): boolean {
  if (S.expres) return false;
  const i = S.vcM || 0;
  return (velka()?.p || 0) >= (i < STUPNE.length ? STUPNE[i][0] : 0.9999);
}
/** Po každé opravě: přibyl další kus Velké cesty? Vrátí, co se má oslavit. */
export function pokrok(): { cs: string; t: string; expres?: boolean } | null {
  const c = velka();
  if (!c) return null;
  const i = S.vcM || 0;
  // napřed každá hranice, ke které trať mezitím došla: i když se dostavělo všechno naráz, žádná se nepřeskočí
  if (!S.expres && c.p >= 0.9999 && i >= STUPNE.length) {
    S.expres = dayN();
    S.vcM = 4;
    S.rub += 6000;
    stat('expres');
    zapis('train', `Velká cesta: ${misto(c.od)!.cs} – ${misto(VYCHOD)!.cs}, ${c.km} km`);
    return { cs: 'Velká cesta', t: `${misto(c.od)!.cs} – ${misto(VYCHOD)!.cs}`, expres: true };
  }
  if (!S.expres && i < STUPNE.length && c.p >= STUPNE[i][0]) {
    S.vcM = i + 1;
    S.rub += STUPNE[i][1];
    zapis('train', `${STUPNE[i][2]} svítí: ${c.hot} z ${c.km} km Velké cesty`);
    return { cs: STUPNE[i][2], t: `Velká cesta ${Math.round(c.p * 100)} % · +${STUPNE[i][1]} ₽` };
  }
  return null;
}
/** Kraje, kterými Velká cesta vede, a kolik z nich už svítí. */
export const krajeVelke = () => [...new Set((velka()?.L || []).map(m => MESTO[m].kraj))].map(k => KRAJ[k]?.cs || k);

// ——— cestující ———
/** Kolik platí cestující za kilometr: lůžko ve vlastním voze je dražší než lavice v osobním vlaku. */
const LUZKO = 0.12;
/** Kolik vydělá vlastní vlak na cestujících po opravené trati: volná místa, pohodlí a kolik lidí v těch městech je. */
export function cestujici(
  vag: string[] | undefined,
  od: string,
  kam: string,
  km: number,
  lidi: number,
  up?: string[]
): { n: number; rub: number; mist: number } {
  const m = Math.max(0, soucetV(vag, 'cest') - lidi),
    zaj = (id: string) => (jeZast(id) ? (stavi(id) ? 2 : 0) : id.includes('~') ? 0 : (MESTO[id.split('#')[0]]?.pop || 1) * 2.5),
    n = zaj(od) && zaj(kam) ? Math.min(m, Math.floor((zaj(od) + zaj(kam)) / 2)) : 0;
  return { n, mist: m, rub: Math.round(n * km * LUZKO * (1 + soucetV(vag, 'jizdne') / 100) * cestU(up)) };
}
