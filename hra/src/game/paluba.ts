// Život na palubě: ve vlaku se jí a pije samo a vagony dělají, co mají napsané. Stejně platí, když se jede po mapě.
import type { Hra } from './base';
import { S, clamp, dayN, dnes, has, hour, it, pouzij, pribude, stranka, svetloZ, type St } from '../core/state';
import { audio } from '../audio/audio';
import { MUSTEK, nejV, soucetV, VAG, VAG_D, VAG_L, zacatek } from '../data/vagony';
import { VLAK_X, VLAK_Z } from '../world/souprava';
import { stupen } from '../data/tuning';
import { vejde, type Auto } from './obchod';
import { ITEMS, SYROVE } from '../data/items';
import { kolikDa, poSoustu, snezTise, snimSam } from './pouziti';
import { jidloZ, sytost } from './hrnec';
import { jdeTopit, zatop } from './stanice';
import { naVlaku, vlakJa } from './souprava';
import { druzinaPryc, druzinaSem } from './parta';
import { zrusUc } from './ucinky';
import { vlastnich } from './dvory';

/** Pod kolik jídla a vody si hráč ve vlaku něco vezme, a kam až voda ze samovaru doplní. */
export const JIST = 45,
  PIT = 60;
/** Co je odložené do hrnce na další várku: dokud se vaří, nikdo to nesní. */
export const naVareni = new Map<string, number>();
const zbudeNaVareni = (i: string) => !naVareni.get(i) || has(S.store, i) + has(S.inv, i) > naVareni.get(i)!;
/** Kolik kusů z téhle hromady smí někdo sníst, aby na rozvařenou várku zbylo. */
export const vedleHrnce = (L: St[], i: string) =>
  naVareni.get(i) && (L === S.store || L === S.inv) ? Math.max(0, has(S.store, i) + has(S.inv, i) - naVareni.get(i)!) : Infinity;
/** Co je v nákladu k snědku a kolik z toho: od nejlevnějšího, a teprve když tam nic není, tak z batohu. Zamčené, vzácné, syrové a svěřené zůstane. */
export const kJidlu = (G: Hra): [St[], St, number][] =>
  [S.store, S.inv].flatMap(L => {
    const v = vlastnich(L);
    return L.filter(s => v(s) >= 1 && snimSam(G, s) && zbudeNaVareni(s.i))
      .sort((a, b) => it(a).val / kolikDa(G, a, 'food') - it(b).val / kolikDa(G, b, 'food'))
      .map(s => [L, s, v(s)] as [St[], St, number]);
  });
/** Co se cestou snědlo, dokud si to někdo zapisuje. */
let zapis: Map<string, number> | null = null;
/** Začne zapisovat, co si hráč ve vlaku bere k jídlu. Vrátí, jak to skončilo: „2× Konzerva, Chléb“. */
export function zapisJidlo(): () => string {
  const M = (zapis = new Map<string, number>());
  return () => {
    zapis = null;
    const L = [...M].map(([i, n]) => (n > 1 ? n + '× ' : '') + it({ i } as St).cs.toLowerCase());
    return L.slice(0, 4).join(', ') + (L.length > 4 ? ' a další' : '');
  };
}
/** Hráč si něco vzal sám: ukáže se to u ukazatele a zůstane to v jeho vysvětlivce. */
function vzal(G: Hra, k: 'food' | 'water', i: string) {
  const L = (S.vlak!.vzal ||= []);
  L.unshift([Math.round(S.t), i]);
  if (L.length > 4) L.length = 4;
  if (k === 'food') zapis?.set(i, (zapis.get(i) || 0) + 1);
  G.ui.vzal?.(k, i);
}
/** Čaj ze samovaru: v seznamu, co si hráč vzal, stojí mezi jídlem. */
export const SAMOVAR = 'samovar';
/** Uběhlo `d` minut ve vlaku. */
export function palubaKus(G: Hra, d: number) {
  const a = vlakJa();
  if (!a) return;
  if (S.water < PIT) {
    S.water = Math.min(100, PIT + 25);
    vzal(G, 'water', SAMOVAR);
  }
  for (let i = 0; i < NARAZ && S.food < JIST; i++) {
    const q = kJidlu(G)[0];
    if (!q) break;
    const { i: co } = q[1];
    snezTise(G, q[0], q[1]);
    vzal(G, 'food', co);
  }
  prace(a, d);
}
/** Kolik kusů si vezme na jedno posezení. */
const NARAZ = 12;
/** Kolik odpočinku za minutu vrací spací vůz tomu, kdo je vzhůru. */
export const odpV = () => nejV(vlakJa()?.vag, 'odp') / 60;
/** Kolik síly ubere minuta bdění a kolik jí přidá hodina spánku ve vlastní posteli. */
export const UNAVA = 0.055,
  SPANEK = 13;
/** S kolika silami se dojede ve voze: kdo celou cestu bdí, a kdo si lehne. */
export function silaVeVoze(vag: string[] | undefined, min: number): { bdi: number; spi: number } {
  const bdi = clamp(S.nrg - (UNAVA - nejV(vag, 'odp') / 60) * min, 0, 100);
  return { bdi: Math.round(bdi), spi: Math.round(clamp(S.nrg + SPANEK * (stranka('spi') ? 2 : 1) * (min / 60), bdi, 100)) };
}
/** Co vagony dělají minutu po minutě: dílna spravuje lokomotivy a elektrárna dobíjí baterku. Stejně uvnitř i na cestě po mapě. */
function prace(a: Auto, min: number) {
  if (nejV(a.vag, 'proud') && svetloZ().i === 'baterie') S.light = Math.min(100, S.light + min / 2);
  spravVlak(a, min);
}
/** Dílna za jízdy i ve stanici: lokomotivy se pomalu spravují samy. */
function spravVlak(a: Auto, min: number) {
  const k = (soucetV(a.vag, 'oprava') * min) / 1440;
  if (!k) return;
  a.st = Math.min(100, a.st + k);
  for (const l of a.lok || []) l.st = Math.min(100, l.st + k);
}
/** Koupel v umývárně: jednou za den zahřeje, odpočine a vyžene rýmu. */
export function koupel(G: Hra) {
  const n = nejV(vlakJa()?.vag, 'koupel');
  if (!n || G.lock) return;
  if (dnes('koupel')) return void G.ui.toast('Voda se teprve ohřívá. Zítra bude zase horká', 'water');
  G.lock = true;
  audio.sfx('steam', { vol: 0.7 });
  G.fade(() => {
    G.lock = false;
    pouzij('koupel');
    G.pass(30, { rest: true });
    if (G.poSmrti()) return;
    S.warm = 100;
    S.nrg = clamp(S.nrg + n, 0, 100);
    zrusUc('nachlaz');
    G.ui.float(G.me.head, `odpočinek +${n}`, '#9fd6e8');
    G.ui.hud();
    G.save();
  });
}
/** Ve kterém vagonu hráč stojí; −1 je plošina vpředu. */
export const vagonTu = (G: Pick<Hra, 'me'>) => Math.floor((G.me.x - VLAK_X - MUSTEK) / (VAG_L + MUSTEK));
/** Přejde rovnou do vagonu i s partou: kvůli jedné věci nikdo nechce chodit celým vlakem. */
export function doVagonu(G: Hra, i: number): boolean {
  const n = vlakJa()?.vag?.length || 0;
  if (i < 0 || i >= n || G.lock || G.mode !== 'volno' || !G.floor || i === vagonTu(G)) return false;
  G.lock = true;
  G.ui.vyklid();
  audio.sfx('dvere_kov', { vol: 0.5 });
  G.fade(() => {
    G.lock = false;
    postavDo(G, i);
  });
  return true;
}
/** Kvůli čemu se do vagonu chodí: k tomu se hráč postaví. */
const HLAVNI = ['lekar', 'ponk', 'zbrojnice', 'vysilacka', 'vana', 'linka', 'sporak', 'nadrz_vuz', 'regal'];
/** Postaví hráče do vagonu na první volné místo u toho hlavního, co v něm je. */
export function postavDo(G: Hra, i: number) {
  if (!G.floor) return;
  const L = G.lvl,
    x0 = VLAK_X + zacatek(i),
    V = VAG[vlakJa()?.vag?.[i] || '']?.veci || [],
    h = V.find(v => HLAVNI.includes(v[0])),
    sx = h ? h[1] + 1 : 4.5,
    M: [number, number][] = [];
  for (let x = 0; x < VAG_L; x++) for (let z = 0; z < VAG_D; z++) M.push([x, z]);
  const p = M.sort((a, b) => Math.hypot(a[0] - sx, (a[1] - 2) * 2) - Math.hypot(b[0] - sx, (b[1] - 2) * 2)).find(
    ([x, z]) => L.free(x0 + x, VLAK_Z + z) && !G.units.some(u => u !== G.me && u.st !== 'mrtvy' && u.x === x0 + x && u.z === VLAK_Z + z && !u.crew)
  );
  if (!p) return;
  druzinaPryc(G as any);
  G.me.at(x0 + p[0], VLAK_Z + p[1], G.floor.y);
  G.me.face(x0 + p[0] + 1, VLAK_Z + p[1] + 1);
  druzinaSem(G as any);
  G.look2();
  G.e.snap(G.me.px, 0.6, G.me.pz);
}
/** Svítilna si bere proud z vlaku, baterku nevybíjí. Petrolejka hoří dál ze svého. */
export const proudTu = () => naVlaku() && nejV(vlakJa()?.vag, 'proud') > 0 && svetloZ().i === 'baterie';
/** Odhad na `min` minut dopředu: co si hráč za tu dobu vezme, po celých kusech a ve stejném pořadí jako doopravdy. Mění `v` = jídlo, voda, teplo a odpočinek. */
export function palubaOdhad(G: Hra, topivo: [string, number][]): (v: number[]) => void {
  if (!naVlaku()) return () => {};
  // ešus sytí podle toho, co se do něj navařilo, stejně jako když se doopravdy sní
  const K = kJidlu(G).map(([, s, n]) => {
    const j = s.i === 'esus' ? jidloZ(s) : null;
    return { n, f: j ? sytost(s) : kolikDa(G, s, 'food'), d: j ? { water: j.water, warm: j.warm || 8, nrg: 0 } : it(s), syr: SYROVE.has(s.i), s };
  });
  return v => {
    if (v[1] < PIT) v[1] = PIT + 25;
    for (let i = 0; i < NARAZ && v[0] < JIST; i++) {
      // než přijde na řadu, může v kamnech dohořet: syrové si pak nikdo nevezme
      const q = K.find(x => x.n > 0 && (!x.syr || jdeTopit(G as any, topivo)));
      if (!q) break;
      if (q.syr) zatop(G as any, topivo);
      q.n--;
      [q.f, q.d.water || 0, q.d.warm || 0, q.d.nrg || 0].forEach((x, k) => (v[k] = clamp((v[k] || 0) + x, 0, 100)));
      // co po jídle hřeje nebo přestane, s tím se počítá dál; účinky jsou v odhadu jen vypůjčené
      poSoustu(G, q.s);
    }
  };
}
/** Nálada party za jeden den ve vlaku. */
const naladaVl = (a: Auto) => soucetV(a.vag, 'nalada') + (nejV(a.vag, 'odp') && stupen(a.up, 'kamna') > 2 ? 0.3 : 0);
const potes = (a: Auto) => {
  const n = naladaVl(a);
  if (n) for (const q of S.parta) q.mood = Math.min(3, q.mood + n);
};
/** Co ve skleníku do rána dozraje. */
export const uroda = (a?: Auto, z = soucetV(a?.vag, 'zel')): [string, number][] =>
  ([['okurky', Math.ceil(z / 2)], ['brambory', Math.floor(z / 2)]] as [string, number][]).filter(q => q[1] > 0); // prettier-ignore
/** Kde hráč není, tam na něj jedna zralá přepravka počká; víc jich se do skleníku nevejde. */
export function zrajeBezHrace(jede?: Auto | null) {
  for (const a of (S.auta || []) as Auto[]) if (a !== jede && !a.trasa) a.zral = Math.max(a.zral || 0, soucetV(a.vag, 'zel')) || undefined;
}
/** Ráno ve vlaku před snídaní: co ve skleníku dozrálo, to se sní nebo naloží. Do plného vlaku se nevejde nic navíc. */
export function sklizenVeVlaku(N: string[], get: (i: string, n?: number) => void): number[] {
  const tady = vlakJa();
  zrajeBezHrace(tady);
  // co na palubě nemělo kam, to ráno vystřídá čerstvé
  if (tady) delete tady.zral;
  let zbylo = 0;
  const c: [string, number, number][] = [];
  for (const [i, n] of uroda(vlakJa())) {
    const v = Math.min(n, vejde('sklad', i));
    if (v) get(i, v);
    if (v) c.push([i, 0, v]);
    zbylo += n - v;
  }
  if (S.vlak) S.vlak.uroda = c.length || zbylo ? { d: dayN(), c, zbylo: zbylo || undefined } : undefined;
  if (zbylo) N.push('Vlak je plný, úroda ze skleníku se nevešla');
  // kolik je v nákladu po naložení: po snídani se pozná, co se z toho snědlo
  return c.map(([i]) => has(S.store, i));
}
/** Hráč se vrátil do vlaku: co ve skleníku mezitím dozrálo, to se naloží. Vrátí, co z toho se opravdu vešlo. */
export function prevezmiUrodu(a: Auto): string {
  if (!a.zral) return '';
  let zbylo = 0;
  const c: [string, number, number][] = [];
  for (const [i, n] of uroda(a, a.zral)) {
    const v = Math.min(n, vejde('sklad', i));
    if (v) (pribude(S.store, i, v, 10), c.push([i, 0, v]));
    zbylo += n - v;
  }
  // do plného vlaku se nevejde nic: přepravka počká, až v něm bude místo
  if (!c.length) return 'není ji kam dát, počká';
  delete a.zral;
  if (S.vlak) S.vlak.uroda = { d: dayN(), c, zbylo: zbylo || undefined, do: S.t + 180 };
  return [...c.map(([i, , n]) => `${n}× ${ITEMS[i].cs.toLowerCase()}`), ...(zbylo ? [`nevešlo se ${zbylo}×`] : [])].join(', ');
}
/** Po snídani: co z ranní sklizně skončilo na talíři a co jede dál. */
export function poSnidani(bylo: number[]) {
  S.vlak?.uroda?.c.forEach((q, k) => {
    const s = clamp((bylo[k] || 0) - has(S.store, q[0]), 0, q[2]);
    ((q[1] = s), (q[2] -= s));
  });
}
/** Přepravka ve skleníku: do poledne je v ní, co se ráno sklidilo. Prázdné = nic tam nestojí. */
export const prepravka = () => {
  const u = S.vlak?.uroda;
  return naVlaku() && u && u.d === dayN() && (u.do ? S.t < u.do : hour() < 12) ? u.c.map(([i, a, b]) => i + ':' + (a + b)).join() : '';
};
/** Co ve skleníku dneska bylo a co v něm zrovna roste: řekne to hráči, když se k přepravce podívá. */
export function coVeSkleniku(): string {
  const u = S.vlak?.uroda,
    vec = (i: string, n: number) => `${n}× ${ITEMS[i].cs.toLowerCase()}`;
  if (!prepravka())
    return (
      'Do rána dozraje ' +
      uroda(vlakJa())
        .map(q => vec(...q))
        .join(', ') +
      '. Když tu ráno nebudeš, jedna přepravka na tebe počká'
    );
  const S1 = u!.c.filter(q => q[1]).map(q => vec(q[0], q[1])),
    N1 = u!.c.filter(q => q[2]).map(q => vec(q[0], q[2]));
  return [S1.length && 'K snídani ' + S1.join(', '), N1.length && 'Do nákladu ' + N1.join(', '), u!.zbylo && `Nevešlo se ${u!.zbylo}×`]
    .filter(Boolean)
    .join('. ');
}
/** Ráno ve vlaku: jak se parta vyspala. */
export function ranoVeVlaku() {
  const a = vlakJa();
  if (a) potes(a);
}
/** Vlak jel `min` minut po mapě a vyjel právě teď: vagony za tu dobu udělaly totéž, co by udělaly s hráčem uvnitř. Ráno je po každé půlnoci, ne po každých čtyřiadvaceti hodinách. */
export function dnyVeVlaku(a: Auto, min: number, dej: (i: string, n: number) => void) {
  if (!a.vag?.length) return;
  prace(a, min);
  for (let n = dayN(S.t + min) - dayN(S.t); n > 0; n--) {
    for (const [i, k] of uroda(a)) dej(i, k);
    potes(a);
  }
}
