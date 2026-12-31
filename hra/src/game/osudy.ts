// POZOR, PROZRAZUJE: známí lidé žijí, i když u toho hráč není. Stěhují se, stůnou, pomstí se i poděkují. Texty jsou v data/osudy.ts.
import type { Hra } from './base';
import type { Unit } from './units';
import type { Level } from '../world/level';
import type { Npc } from './people';
import { zClovek } from './people';
import { S, Clovek, mk, add, take, it, clamp, dayN, obdobi, stat, sviti } from '../core/state';
import { R, hash } from '../core/rng';
import { OSUD, PSANI, VOLA, V_GANGU } from '../data/osudy';
import { JIDLO_DARY, LEKY_CHCE } from '../data/lide';
import { MESTO, CITIES } from '../data/cities';
import { misto, obecM, odVlaku } from '../data/mista';
import { maRys, pamatuj, uHrace, veta } from './lide';
import { poSmrti, ukolOd } from './ukoly';
import { naProblem } from './moc';
import { vuzCesty } from './rezie';
import { domov } from './svet';
import { skladV } from './dvory';
import { zapis } from './denik';
import { skryty } from './umim';
/** Kdo má kam jít: tulák z ulice nebo obyvatel bytu. Adresáti, prodavači a lidé z hlasů mají svůj příběh jinde. */
const svuj = (c: Clovek) => /^[szfxc]?\d/.test(c.id.slice(c.id.indexOf('/') + 1));
const jm1 = (c: Clovek) => c.name;
const kde = (m: string) => misto(m)?.cs || '';
/** Zvolání ulice: jen jednou za den od každého. */
const rekl = (L: string[], c: Clovek) => veta(R.pick(L), c.f);
/** Známí, kteří žijí po svém: ne ti, co jsou u hráče, a ne ti, komu hráč zrovna něco slíbil. */
export function volni(): Clovek[] {
  const u = new Set([...S.parta, ...Object.values(S.cities).flatMap(m => m.crew || [])].map(q => q.id));
  return Object.values(S.lide).filter(c => !c.mrtvy && c.mesto && c.pam.length && !u.has(c.id) && svuj(c) && !ukolOd(c.id));
}
/** S kým je: po tom, kdo zemřel, zbyla vzpomínka, ne vztah. */
const partner = (c: Clovek) => (c.rod || []).find(q => q.startsWith('par:') && S.lide[q.slice(4)] && !S.lide[q.slice(4)].mrtvy);
/** Zapíše osud. s = co do textu: {co} a {jm2}. Vrátí ranní zprávu, když se má říct. */
function stalo(c: Clovek, co: string, N: string[], rict: boolean, s: { co?: string; jm2?: string } = {}) {
  c.os = [co, dayN(), 0, s.jm2 || ''];
  stat('osudy');
  const z = OSUD[co].zp;
  if (rict && z) N.push(slovy(z, c, s.co).replace('{jm2}', s.jm2 || ''));
}
/** Dosadí jméno, město a věc. */
export const slovy = (t: string, c: Clovek, co = '') =>
  veta(t.replace('{jm}', jm1(c)).replace('{kde}', kde(c.mesto)), c.f, co || (c.prani === 'lek' && c.pn ? it(c.pn).cs.toLowerCase() : ''));
/** Kus něčeho od člověka, který hráče má rád: jídlo, a když ho zná dlouho, něco lepšího. */
export function pozornost(c: Clovek) {
  const L = JIDLO_DARY.filter(i => it(i) && it(i).val < 16 + c.vz * 0.5);
  return mk(maRys(c, 'kuchar') ? 'esus' : R.pick(L.length ? L : ['chleb']), c.vz > 60 ? 2 : 1, 10);
}
/** `tady` = lidé, které má hráč před očima: těm se nic nestane, ani jako tomu druhému. */
type Vaha = (c: Clovek, k: { doma: string; svit: string[]; tady: Set<Clovek> }) => number;
/** Koho hráč pozval a kdo u něj opravdu bydlí: počítá se mezi obyvatele, takže se sám nikam nestěhuje. */
export const bydliDoma = (c: Clovek) => !!c.prist && !c.mrtvy && !!domov() && odVlaku(c.mesto) === domov();
/** Pozvaní se stěhují s hráčem: kdo mezi jeho lidmi bydlel, ten bydlí v novém domově. Když jede jen `kolik` lidí, jedou ti, co ho mají nejradši. */
export function prestehujPozvane(z: string, na: string, kolik = Infinity) {
  const L = Object.values(S.lide)
    .filter(c => c.prist && !c.mrtvy && odVlaku(c.mesto) === z)
    .sort((a, b) => b.vz - a.vz);
  for (const c of L.slice(0, kolik)) c.mesto = na;
}
/** Ve starší hře mohl pozvaný odejít za světlem nebo za jídlem a mezi obyvateli se počítal dál: vrátí se tam, kde ho hra vede. */
export function vratPozvane() {
  const d = domov();
  if (!d) return;
  for (const c of Object.values(S.lide))
    if (c.prist && !c.mrtvy && c.mesto && !uHrace(c.id) && ['hlad', 'svetlo'].includes(c.os?.[0] || '') && !S.cities[obecM(c.mesto)]?.lidi)
      c.mesto = d;
}
export const jinam = (c: Clovek) => {
  const tu = obecM(c.mesto),
    kr = MESTO[tu]?.kraj || c.kraj,
    L = CITIES.filter(m => m.kraj === kr && m.id !== tu);
  return (L.length ? R.pick(L) : R.pick(CITIES.filter(m => m.id !== tu && m.id !== 'moskva'))).id;
};
const DRSNI = ['drsny', 'dlouhoprsty', 'zoufaly', 'pomstychtivy', 'vypocitavy'],
  KRAMARI = ['vypocitavy', 'lakomy', 'upovidany', 'sberatel', 'pracovity'];
/** Jak je co pravděpodobné. Nula = nehodí se. */
const VAHA: Record<string, Vaha> = {
  svetlo: (c, k) => (!bydliDoma(c) && !sviti(obecM(c.mesto)) && k.svit.some(m => m !== obecM(c.mesto)) ? 9 + Math.max(0, c.vz) * 0.12 : 0),
  hlad: c => (bydliDoma(c) || sviti(obecM(c.mesto)) ? 0 : 6),
  prace: c => (c.prani === 'prace' ? 12 : 0),
  nemoc: c => (c.nem || c.prani === 'lek' || c.kram ? 0 : (obdobi() === 0 ? 5 : 2.4) * (c.vek > 55 ? 1.6 : 1)),
  darek: (c, k) => (c.vz >= 30 && k.doma ? 14 : 0),
  msta: (c, k) => (c.vz <= -30 && k.doma && (skladV(k.doma) || []).some(berou) ? (maRys(c, 'pomstychtivy') ? 34 : 16) : 0),
  dvojice: (c, k) => (c.vek > 19 && c.vek < 66 && !partner(c) && protejsek(c, k.tady) ? 8 : 0),
  dite: c => (c.f && c.vek < 43 && !c.dite && c.vz >= 20 && c.os?.[0] === 'dvojice' && dayN() - c.os[1] > 13 ? 40 : 0),
  gang: c => (!bydliDoma(c) && !c.gang && !c.kram && c.vz < 25 && c.vek > 15 && c.vek < 58 && c.rysy.some(r => DRSNI.includes(r)) && !c.nem ? 7 : 0),
  kram: c => (!c.kram && !c.gang && c.vek > 19 && c.rysy.some(r => KRAMARI.includes(r)) && !c.nem ? 6 : 0),
  dopis: c => (c.vz >= 15 && obecM(c.mesto) !== obecM(S.city) ? 15 : 0),
  hleda: c => (c.vz >= 15 && S.t / 1440 - (c.pam.at(-1)?.[1] || 0) / 1440 > 7 ? 5 : 0),
  odkaz: c => (c.vek > 71 && c.vz >= 20 ? 4 : 0)
};
/** Co se dá odnést v kapse: nic pojmenovaného a nic drahého. */
const berou = (s: { i: string; jm?: string }) => !s.jm && it(s.i).val > 2 && it(s.i).val < 45 && !it(s.i).slot;
const protejsek = (c: Clovek, tady: Set<Clovek>) =>
  volni().find(
    q =>
      q !== c &&
      !tady.has(q) &&
      q.f !== c.f &&
      q.vek > 19 &&
      Math.abs(q.vek - c.vek) < 13 &&
      obecM(q.mesto) === obecM(c.mesto) &&
      !partner(q) &&
      // kdo leží v horečkách, ten na lásku nemyslí
      !q.nem &&
      !(c.rod || []).includes('rodina:' + q.id)
  );
const CO: Record<string, (c: Clovek, N: string[], svit: string[], tady: Set<Clovek>) => void> = {
  svetlo(c, N, svit) {
    const L = svit.filter(m => m !== obecM(c.mesto)),
      blizko = L.filter(m => MESTO[m]?.kraj === (MESTO[obecM(c.mesto)]?.kraj || c.kraj));
    c.mesto = R.pick(blizko.length ? blizko : L);
    c.vz = clamp(c.vz + 8, -100, 100);
    stalo(c, 'svetlo', N, c.vz >= 8);
  },
  hlad(c, N) {
    c.mesto = jinam(c);
    stalo(c, 'hlad', N, false);
  },
  prace(c, N) {
    c.prani = undefined;
    stalo(c, 'prace', N, false);
  },
  nemoc(c, N) {
    c.nem = dayN();
    c.prani = 'lek';
    c.pn = R.pick(LEKY_CHCE);
    stalo(c, 'nemoc', N, c.vz >= 8);
  },
  darek(c, N) {
    const s = pozornost(c);
    add(uDveri(), s);
    stalo(c, 'darek', N, true, { co: `${s.n} ${it(s).cs}` });
  },
  msta(c, N) {
    const L = uDveri(),
      s = R.pick(L.filter(berou)),
      n = Math.min(s.n, R.int(2, 4));
    take(L, s, n);
    c.vz = clamp(c.vz + 22, -100, 100);
    stalo(c, 'msta', N, true, { co: `${n}× ${it(s).cs}` });
  },
  dvojice(c, N, _svit, tady) {
    const q = protejsek(c, tady)!;
    (c.rod ||= []).push('par:' + q.id);
    (q.rod ||= []).push('par:' + c.id);
    if (c.prani === 'spolecnost') c.prani = undefined;
    if (q.prani === 'spolecnost') q.prani = undefined;
    stalo(q, 'dvojice', N, false, { jm2: c.name });
    stalo(c, 'dvojice', N, Math.max(c.vz, q.vz) >= 12, { jm2: q.name });
  },
  dite(c, N) {
    c.dite = 1;
    c.vz = clamp(c.vz + 10, -100, 100);
    stalo(c, 'dite', N, true);
    zapis('baby', slovy(OSUD.dite.zp!, c));
  },
  gang(c, N) {
    c.gang = 1;
    stalo(c, 'gang', N, false);
  },
  kram(c, N) {
    c.kram = 1;
    stalo(c, 'kram', N, c.vz >= 8);
  },
  dopis(c, N) {
    const m = obecM(c.mesto),
      k = naProblem(m) ? 'zle' : R.ch(0.5) ? (`rok${obdobi()}` as 'rok0') : sviti(m) ? 'svit' : 'tma';
    stalo(c, 'dopis', N, false);
    N.push(veta(`Přišlo psaní. ${c.name}, ${kde(m)}: „${R.pick(PSANI[k])}“`, c.f));
  },
  hleda(c, N) {
    stalo(c, 'hleda', N, false);
  },
  odkaz(c, N) {
    const s = mk(R.pick(['hodinky', 'samovar', 'ikona', 'medaile', 'fotak'].filter(i => it(i))), 1, 60);
    add(uDveri(), s);
    stalo(c, 'odkaz', N, true, { co: it(s).cs });
    zemrel(c);
  }
};
/** Co kdo nechá na prahu nebo z něj vezme, to leží doma, ať je hráč kde chce. Bez domova mu to předají do ruky. */
const uDveri = () => skladV(domov()) || S.inv;
/** Kdo v noci umřel nebo odjel do jiného města, ten ráno na ulici ani za dveřmi nestojí. */
function uklidPryc(G: any, odjel: Set<Clovek>) {
  const pryc = (u: Unit) => !!u.npc?.c && (!!u.npc.c.mrtvy || odjel.has(u.npc.c)) && u.st !== 'mrtvy' && !u.crew;
  for (const u of [...new Set<Unit>([...(G.units || []), ...(G.street || [])])].filter(pryc)) {
    G.units = G.units.filter((x: Unit) => x !== u);
    if (G.street) G.street = G.street.filter((x: Unit) => x !== u);
    u.dispose?.();
  }
  if (G.schovani) G.schovani = G.schovani.filter((q: { u: Unit }) => !pryc(q.u));
}
/** Už nežije. Kdo ho měl rád, to ví. */
function zemrel(c: Clovek, vinik = false) {
  // kdo bydlel u hráče, ten tam teď chybí
  if (bydliDoma(c)) S.cities[domov()].lidi = Math.max(0, (S.cities[domov()].lidi || 0) - 1);
  c.mrtvy = 1;
  c.nem = undefined;
  poSmrti(c.id);
  zapis('hrob', `${c.name}, ${kde(c.mesto)}`);
  if (!vinik) return;
  for (const q of c.rod || []) {
    const k = S.lide[q.slice(q.indexOf(':') + 1)];
    if (k && !k.mrtvy) pamatuj(k, q.startsWith('zast:') ? 'slysel' : 'zabil', false);
  }
}
/** Nemoc: hráč má týden na to, aby se o ní dozvěděl a něco přinesl. Pak rozhodne, jestli se tam svítí a topí. */
function stonani(N: string[], tady: Set<Clovek>) {
  for (const c of Object.values(S.lide)) {
    if (!c.nem || c.mrtvy || tady.has(c)) continue;
    // u hráče se o něj postará domácnost: sám ve tmě už neleží a lék si řekne dál
    if (uHrace(c.id)) {
      c.nem = undefined;
      continue;
    }
    if (c.prani !== 'lek') {
      c.nem = undefined;
      stalo(c, 'uzdrav', N, false);
      continue;
    }
    if (dayN() - c.nem < 8 || ukolOd(c.id)) continue;
    // o kom hráč nic neslyšel, ten se z toho dostane sám; co se mu mezitím stalo jiného, na nemoci nic nemění
    if (c.vz >= 8 && R.ch(sviti(obecM(c.mesto)) ? 0.05 : 0.13)) {
      stalo(c, 'umrel', N, true);
      zemrel(c);
    } else if (R.ch(0.2)) {
      c.nem = undefined;
      c.prani = undefined;
      stalo(c, 'uzdrav', N, c.vz >= 8);
    }
  }
}
/** Co se s hráčovým tělem děje každý den, doma i na cestě: pomalu si odvyká. */
export function denTela() {
  if (S.stats.morfium > 0 && R.ch(0.34)) S.stats.morfium--;
}
/** Jeden den v životě známých: nejvýš jedna příhoda, a to spíš tomu, na kom hráči záleží. */
export function denLidi(G: Hra, N: string[]) {
  const bydlel = new Map(Object.values(S.lide).map(c => [c, obecM(c.mesto)] as const));
  osudDne(G, N);
  uklidPryc(G, new Set([...bydlel].filter(([c, m]) => m === obecM(S.city) && obecM(c.mesto) !== m).map(q => q[0])));
}
/** Koho má hráč před očima nebo s kým zrovna sedí, tomu se dnes nic nestane: nikdo nezmizí uprostřed řeči ani uprostřed ulice. */
function naOcich(G: Hra): Set<Clovek> {
  const o = new Set<Clovek>(),
    kdo = (G as any).ui?.kdo?.c;
  if (kdo) o.add(kdo);
  // na cestě za sebou hráč nechal ulici i s lidmi
  if (vuzCesty() === undefined) for (const u of ((G as any).units || []) as Unit[]) if (u.vis && u.npc?.c) o.add(u.npc.c);
  return o;
}
function osudDne(G: Hra, N: string[]) {
  const tady = naOcich(G);
  stonani(N, tady);
  const L = volni()
    .filter(c => !tady.has(c))
    .filter(c => !c.nem && (!c.os || dayN() - c.os[1] > 4) && S.t - (c.pam.at(-1)?.[1] || 0) > 1200);
  if (!L.length || !R.ch(0.6)) return;
  const k = { doma: domov(), tady, svit: Object.keys(S.svit || {}).filter(m => sviti(m) && MESTO[m]) };
  for (let i = 0; i < 4; i++) {
    const c = vaz(L, q => 8 + Math.abs(q.vz)),
      W = Object.fromEntries(Object.entries(VAHA).map(([o, f]) => [o, Math.max(0, f(c, k))]));
    // koho to neminulo, tomu se nestane totéž podruhé za sebou
    if (c.os) W[c.os[0]] = 0;
    if (!Object.values(W).some(v => v > 0)) continue;
    return void CO[R.w(W)](c, N, k.svit, tady);
  }
}
const vaz = <X>(L: X[], f: (x: X) => number): X => {
  let k = R() * L.reduce((a, x) => a + f(x), 0);
  for (const x of L) if ((k -= f(x)) <= 0) return x;
  return L[L.length - 1];
};
/** Kdo byl u toho, ten si to pamatuje: krádež, chleba i rvačku. Nejvýš tři. */
export function svedci(G: { units: Unit[]; me: Unit; lvl: Pick<Level, 'los'>; schovani?: { u: Unit }[] }, co: string, r: number, krome?: Unit) {
  let n = 0;
  // v kouři a ve tmě po pojistkách hráče nikdo nepoznal
  if (skryty(G as any)) return n;
  for (const u of [...G.units, ...(G.schovani || []).map(q => q.u)]) {
    const c = u.npc?.c;
    if (!c || u === krome || u.st === 'mrtvy' || u.crew || u.npc!.beaten || u.cin === 'spi' || n > 2) continue;
    if (Math.hypot(u.x - G.me.x, u.z - G.me.z) > r || c.pam.at(-1)?.[0] === co) continue;
    // přes zeď a zavřené dveře nikdo nic neviděl
    if (!G.lvl.los([u.x, u.z], [G.me.x, G.me.z])) continue;
    pamatuj(c, co, false);
    u.npc!.known = true;
    n++;
  }
  return n;
}
/** Celé město nebo celý kraj ví, co hráč udělal. */
export function vedi(co: string, kdo: (c: Clovek) => boolean) {
  for (const c of Object.values(S.lide)) if (!c.mrtvy && kdo(c)) pamatuj(c, co, false);
}
let dalsi = 0;
/** Na ulici: kdo hráče zná, ozve se první. Kdo ho nemá rád, uhne. */
export function tikLidi(G: any, dt: number) {
  if ((dalsi -= dt) > 0) return;
  dalsi = 0.5;
  if (G.mode !== 'volno' || G.lock || G.rd || G.scena || G.ui.cur || !G.me) return;
  // koho nevidí, toho nepozdraví ani mu neuhne: ozvou se, až ho uvidí
  if (skryty(G)) return;
  for (const u of G.units as Unit[]) {
    const n = u.npc,
      c = n?.c;
    if (!c || !u.vis || u.side !== 'npc' || u.crew || u.st === 'mrtvy' || u.cin === 'spi' || n!.beaten || n!.gone || n!.hot.vola || !S.lide[c.id])
      continue;
    const d = u.dist(G.me);
    if (d > 7 || d < 1.6) continue;
    const h = hash(c.id + '/vola/' + dayN()) % 100,
      cizi = c.id.includes('/') && obecM(c.id.slice(0, c.id.indexOf('/'))) !== obecM(S.city),
      co = c.nem
        ? 'nemoc'
        : c.vz <= -20
          ? 'nerad'
          : cizi && c.vz > -5
            ? 'jinde'
            : c.vz >= 35 && h < 34 && !n!.hot.nese
              ? 'nese'
              : c.vz >= 12 && h < 75
                ? 'rad'
                : '';
    n!.hot.vola = 1;
    if (!co) continue;
    if (co === 'nese') n!.hot.nese = 1;
    G.ui.float(u.head, rekl(VOLA[co as 'rad'], c), co === 'nerad' ? '#ffb4a0' : '#ffe2b0', true);
    if (u.path.length || u.cin) return;
    if (co === 'nerad') {
      // obloukem pryč
      const L = Math.max(0.5, Math.hypot(u.x - G.me.x, u.z - G.me.z)),
        k: [number, number] = [Math.round(u.x + ((u.x - G.me.x) / L) * 7), Math.round(u.z + ((u.z - G.me.z) / L) * 7)],
        p = !G.floor && G.lvl.path([u.x, u.z], k, { near: true, busy: G.occu, max: 1500 });
      if (p?.length) u.goto(p);
      return;
    }
    u.face(G.me.x, G.me.z);
    u.play('talk');
    setTimeout(() => u.st !== 'mrtvy' && !u.path.length && u.klidne(), 1300);
    return;
  }
}
/** Začátek rozhovoru: co si pro hráče nechal, to mu dá hned. */
export function nesl(n: Npc): { t: string; s: ReturnType<typeof pozornost> } | null {
  if (n.hot.nese !== 1 || !n.c) return null;
  n.hot.nese = 2;
  const s = pozornost(n.c);
  add(S.inv, s);
  return {
    t: veta(
      R.pick([
        'Schoval{|a} jsem ti to. Vem si to, než si to rozmyslím.',
        'Tohle je pro tebe. Neptej se odkud.',
        'Měl{|a} jsem dvě. Teď máme každý jedno.'
      ]),
      n.c.f
    ),
    s
  };
}
/** Osud hráč slyšel od něj samotného: podruhé už ho neříká. */
export const slyseno = (c: Clovek) => c.os && (c.os[2] = 1);
// ——— známý mezi lupiči ———
const LUPICI = ['lupic', 'maroder', 'gopnik', 'paserak'];
/** Mezi lupiči může stát někdo, koho hráč zná. Vrátí toho, kdo kvůli hráči odejde. */
export function znamyVBoji(G: Hra, foes: Unit[]): Unit | null {
  const L = Object.values(S.lide).filter(c => c.gang && !c.mrtvy && obecM(c.mesto) === obecM(S.city) && !(c.os?.[0] === 'odgangu'));
  if (!L.length || !R.ch(0.55)) return null;
  // kdo zrovna stojí na ulici nebo se před bojem schoval, ten mezi lupiči není
  const venku = new Set([...G.units, ...G.schovani.map(q => q.u)].filter(q => !foes.includes(q)).map(q => q.npc?.c?.id));
  const c = R.pick(L.filter(c => !venku.has(c.id) && !foes.some(q => q.znamy === c.id)));
  if (!c) return null;
  const // kdo už se jednou představil, ten je to pořád: podruhé se nevybírá a nezesílí
    u = foes.find(q => !q.znamy && q.foe && LUPICI.includes(q.foe.id) && !q.elite && !q.raid && !q.hlas && !!q.a.look.female === c.f);
  if (!u) return null;
  u.name = c.name;
  u.znamy = c.id;
  const j = c.vz >= 12 ? 'rad' : c.vz <= -20 ? 'nerad' : 'jinak';
  G.ui.float(u.head, veta(R.pick(V_GANGU[j]), c.f), j === 'nerad' ? '#ff9a80' : '#ffe2b0', true);
  if (j === 'nerad') u.hp = u.max = Math.round(u.max * 1.25);
  if (j !== 'rad') return null;
  c.gang = undefined;
  c.os = ['odgangu', dayN(), 0, ''];
  c.vz = clamp(c.vz + 6, -100, 100);
  return u;
}
/** Který člověk se za soupeřem skrývá. */
const kdoTo = (u: Unit): Clovek | undefined => (u.znamy && S.lide[u.znamy]) || u.clo;
/** Známý padl hráčovou rukou. */
export function znamyPadl(u: Unit) {
  const c = kdoTo(u);
  if (!c) return;
  // koho hráč nikdy neoslovil, o tom si nic nezapíše
  if (!S.lide[c.id]) return void (c.mrtvy = 1);
  c.os = ['umrel', dayN(), 1, ''];
  zemrel(c, true);
}
/** Známý se vzdal: je to pořád on, ne někdo nový. */
export function znamySeVzdal(u: Unit, id: string, seed: number): Npc | null {
  const c = kdoTo(u);
  if (!c) return null;
  if (c.gang) c.os = ['odgangu', dayN(), 1, ''];
  c.gang = undefined;
  pamatuj(c, 'zil', false);
  c.vz = clamp(c.vz + 14, -100, 100);
  return zClovek(id, c, seed);
}
