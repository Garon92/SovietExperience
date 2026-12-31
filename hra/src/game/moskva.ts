// POZOR, PROZRAZUJE: Moskva: kdo vládne které čtvrti, s kým hráč drží a co z toho má.
// Nic z toho není potřeba jinde. Kdo tam nikdy nebyl, tomu S.mos vůbec nevznikne.
import type { Hra } from './base';
import type { Unit } from './units';
import { S, MosS, PanCtvrti, dayN, clamp, mojePadlych, stat } from '../core/state';
import { rng, hash } from '../core/rng';
import { FOES, Foe } from '../data/rules';
import { RAD_KDO } from '../data/spravci';
import { ITEMS } from '../data/items';
import { CITIES } from '../data/cities';
import { POV } from '../data/postava';
import type { Vol } from '../data/events';
import { casti, jeMale, kMestu, misto } from '../data/mista';
import { CTVRTI_M, PANI, SOK, VYSTAVISTE } from '../data/moskva';
import { domovMesto } from './svet';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';

/** Kam se dá z plánu města přejít: do čtvrtí, v Moskvě i na výstaviště za posledními domy. */
export const kamMestem = (id: string): string[] =>
  kMestu(id) === 'moskva' && (!jeMale(id) || id === VYSTAVISTE) ? [...casti('moskva'), ...(misto(VYSTAVISTE) ? [VYSTAVISTE] : [])] : casti(id);
/** Která čtvrť je tohle místo; null = tady Moskva není. */
export const cM = (id: string = S.city): number | null => (id === 'moskva' ? 0 : /^moskva#[2-7]$/.test(id) ? +id.slice(7) - 1 : null);
export const idCtvrti = (c: number) => (c ? 'moskva#' + (c + 1) : 'moskva');
export const vMoskve = (id: string = S.city) => kMestu(id) === 'moskva';
/** Hráč omdlel: za `min` minut se probere jinde. Platí to od téhle chvíle, i kdyby se hra zavřela dřív, než se setmí. */
export function omdli(G: Hra, kde: string, min: number, t: string, probud: () => void) {
  mos().mdlo = kde;
  G.lock = true;
  G.me.path = [];
  G.goalAct = null;
  void G.fade(() => {
    G.lock = false;
    delete mos().mdlo;
    probud();
    G.look2();
    G.pass(min);
    if (!G.poSmrti()) G.ui.toast(t, 'sleep', -1);
    G.save();
  }, 700);
}
/** Po načtení počká, až bude na co se dívat, a nechá hráče probrat. Jednou a jen tam, kde omdlel. */
export function proberSe(G: Hra, tady: () => boolean, usni: () => void) {
  const ted = () => tady() && S.mos?.mdlo && (G.lock ? void setTimeout(ted, 150) : usni());
  setTimeout(ted, 300);
}
export function mos(): MosS {
  return (S.mos ||= { den: dayN(), maj: {}, pan: {}, vez: {}, vys: {}, pet: 0, st: {}, tun: {}, dole: 0, dnes: {}, byl: {}, pav: {} });
}
export const panM = (c: number): PanCtvrti => (mos().pan[c] ||= { s: 0, d: dayN() });
export const majM = (c: number) => !!S.mos?.maj[c];
export const kolikMaj = () => Object.keys(S.mos?.maj || {}).length;
/** Drží hráč s pánem téhle čtvrti? */
export const drziM = (c: number) => S.mos?.pan[c]?.s === 2;
export const padlM = (c: number) => S.mos?.pan[c]?.s === 3;
/** Zlobí se, protože hráč drží s jeho sokem? */
export const zlobiSe = (c: number) => !padlM(c) && (S.mos?.pan[c]?.zlo || 0) > dayN();
export const viM = (c: number, k: string) => !!S.mos?.pan[c]?.vi?.[k];
export const nauc = (c: number, k: string) => void ((panM(c).vi ||= {})[k] = dayN());
export const bylM = (k: string) => !!S.mos?.byl[k];
export const stalo = (k: string) => void (mos().byl[k] = dayN());
/** Jednou za den: vrátí true, když to dnes ještě nebylo, a rovnou to zapíše. */
export function dnesM(k: string): boolean {
  const M = mos();
  if (M.dnes[k] === dayN()) return false;
  M.dnes[k] = dayN();
  return true;
}
export const uzDnes = (k: string) => S.mos?.dnes[k] === dayN();

/** Pánové mezi soupeři: silnější, s ochrankou a vlastním domovním řádem. */
PANI.forEach((p, c) => {
  const f = FOES[p.foe],
    id = 'pan_' + c;
  RAD_KDO[id] = p.rad;
  FOES[id] = {
    ...f,
    id,
    cs: p.cs,
    por: p.por,
    look: [{ kind: 'clovek', legs: 'boty', seed: 600 + c, ...p.look }],
    hp: Math.round(f.hp * p.k),
    dmg: [Math.round(f.dmg[0] * p.d), Math.round(f.dmg[1] * p.d)],
    arm: f.arm + 3,
    ap: Math.max(9, f.ap + 1),
    xp: Math.round(f.xp * 5 + 260),
    boss: 1,
    vel: 1.12,
    loot: [...f.loot, ['zlato', 6, 3], ['dolary', 6, 5], ['adrenalin', 4]]
  } as Foe;
});

// ═════════ spojenci a soci ═════════
/** Hráč se s pánem dohodl. Jeho sok si toho všimne. */
export function spojSe(G: Hra, c: number) {
  if (panM(c).s !== 2) spojeni(G, c);
  audio.sfx('zvon', { vol: 0.5 });
  setTimeout(() => G.ui.toast(`${PANI[c].cs}: ${PANI[c].darK}`, CTVRTI_M[c].ic, 2), 900);
  G.save();
}
/** Samotná dohoda, bez slávy. Platí hned, jak se zaplatí, i když hráč hru zavře dřív, než okno odklikne. */
function spojeni(G: Hra, c: number) {
  const P = panM(c),
    sok = SOK[c];
  P.s = 2;
  P.d = dayN();
  delete P.zlo;
  stat('panuM');
  if (sok != null) urazi(G, sok, 4);
  G.xp(180);
}
/** Hráč pána porazil: žádný dar, zato klid. */
export function porazilPana(G: Hra, c: number) {
  const P = panM(c),
    sok = SOK[c];
  P.s = 3;
  P.d = dayN();
  delete P.zlo;
  stat('panuM');
  // sok má radost, zato kdo stál stranou, začne mít strach
  if (sok != null && !padlM(sok)) delete panM(sok).zlo;
  if (PANI.filter((_, i) => padlM(i)).length >= 3 && !padlM(5)) urazi(G, 5, 3);
  G.save();
}
function urazi(G: Hra, c: number, dni: number) {
  const P = panM(c);
  if (P.s === 3) return;
  const byl = P.s === 2;
  if (byl) P.s = 1;
  P.zlo = dayN() + dni;
  setTimeout(
    () => G.ui.toast(byl ? `${PANI[c].cs} už s tebou nedrží` : `${PANI[c].cs} si toho všiml${PANI[c].zena ? 'a' : ''}`, CTVRTI_M[c].ic, -1),
    2600
  );
}
/** Co přinesou spojenci dnes ráno domů. */
export function vynosMoskvy(get: (i: string, n: number) => void, den: number) {
  if (!S.mos) return;
  if (drziM(0)) {
    get('uhli', 12);
    get('ocel', 2);
  }
  if (drziM(1) && den % 3 === 0) get(['v_cerv', 'v_zel', 'v_modr'][(den / 3) % 3], 1);
  if (drziM(2)) {
    get('ryba', 3);
    if (den % 2 === 0) get('kanystr', 1);
  }
  if (drziM(5)) get(den % 3 ? 'prasky' : 'penicilin', 1);
}

// ═════════ slovo s pánem ═════════
/** Kolik si Roza řekne: podle toho, co na hráči vidí. */
export const cenaRozy = () => Math.round(clamp(S.rub * 0.22, 1200, 30000) / 100) * 100;
type Chce = { da?: [string, number][]; rub?: number; h?: number };
/** Cena dohody. Uražený chce dvakrát tolik; komu padl sok, ten sleví. */
export function cenaPana(c: number): Chce {
  const q = PANI[c].chce,
    sok = SOK[c],
    // kdo má dobré jméno dole, má ho o kousek lepší i nahoře
    k = (zlobiSe(c) ? 2 : sok != null && padlM(sok) ? 0.7 : 1) * ((S.mos?.dole || 0) >= 40 ? 0.8 : 1);
  if (q.rub) return { rub: Math.round((cenaRozy() * k) / 100) * 100 };
  if (!q.da) return { h: k > 1 ? 9 : 6 };
  return { da: q.da.map(([i, n]) => [i, Math.max(1, Math.round(n * k))]) };
}
const okno = (
  G: Hra,
  id: string,
  ic: string,
  t: string,
  o: Vol[],
  por?: { por: string; name: string; f: boolean },
  ztrata?: { ic: string; t: string; m: string }
) => G.ui.situace({ s: { id, kde: ['dum'], ic, t, o, ztrata } as any, k: por ? ({ c: por } as any) : {} }, 'dum') as Promise<void>;
export { okno as oknoM };
const tvar = (c: number) => ({ por: PANI[c].por, name: PANI[c].cs, f: !!PANI[c].zena });
/** Otázky Archiváře: všechno, na co se ptá, hráč sám prožil. */
export function otazky(): { t: string; o: string[]; ok: number }[] {
  const r = rng(hash('archiv' + S.seed + dayN())),
    michej = (ok: string, jine: string[]) => {
      const L = [...new Set(jine.filter(x => x !== ok))].slice(0, 2),
        o = r.shuf([ok, ...L]);
      return { o, ok: o.indexOf(ok) };
    },
    dom = misto(domovMesto())!.cs,
    L = r.shuf(CITIES.map(c => c.cs)),
    d = dayN(),
    rod = S.zena ? 1 : 0,
    Q = [
      { t: `„Kde máš kamna?“`, ...michej(dom, L) },
      { t: '„Čím ses živil[|a], než to zhaslo?“', ...michej(POV[S.cls].cs[rod], r.shuf(Object.values(POV).map(p => p.cs[rod]))) },
      {
        t: '„Kolikátý den to zapisuješ?“',
        ...michej(d + '.', [d + r.int(2, 5) + '.', Math.max(1, d - r.int(2, 5)) + (d < 6 ? 7 : 0) + '.', d + 9 + '.'])
      }
    ];
  const v = mojePadlych();
  if (v > 5)
    Q.push({ t: '„Kolik soupeřů už máš na svědomí?“', ...michej(String(v), [String(v + r.int(3, 9)), String(Math.max(0, v - r.int(3, 5)))]) });
  return r.shuf(Q).slice(0, 3);
}
/** Tři otázky za sebou. Jedna chyba a složka se zavírá do zítřka. */
async function zkouska(G: Hra, c: number, vyhra: () => void): Promise<boolean> {
  const L = otazky();
  for (const q of L) {
    let dobre = false;
    await okno(
      G,
      'otazka',
      'quest',
      q.t,
      q.o.map(
        (cs, i) =>
          ({
            cs,
            ic: 'quest',
            p: 100,
            ok:
              i === q.ok
                ? { t: '„Souhlasí.“', fce: () => ((dobre = true), q === L.at(-1) && vyhra()) }
                : { t: '„Tady mám něco jiného,“ řekl a zaklapl desky. „Zítra.“', fce: () => void dnesM('lest' + c) }
          }) as Vol
      ),
      tvar(c)
    );
    if (!dobre) return false;
  }
  return true;
}
/** Kolik je hodin? Kdo stál za ciferníkem, ten to ví. */
async function hodinyZoji(G: Hra, c: number, vyhra: () => void): Promise<boolean> {
  const m = Math.floor(S.t % 1440),
    f = (x: number) => `${Math.floor(x / 60) % 24}:${String(Math.floor((x % 60) / 5) * 5).padStart(2, '0')}`,
    // zrcadlově obrácený čas je přesně ta chyba, kvůli které jezdí vlaky pozdě
    zrc = (((720 - (m % 720)) % 720) + (m >= 720 ? 720 : 0)) % 1440,
    L = [f(m), f(zrc), f((m + 65) % 1440)],
    o = rng(hash('zoja' + dayN())).shuf([...new Set(L)]);
  let dobre = false;
  await okno(
    G,
    'hodiny',
    'clock',
    '„Tak kolik je, když jsi tak chytr[ý|á]?“',
    o.map(
      cs =>
        ({
          cs,
          ic: 'clock',
          p: 100,
          ok:
            cs === L[0]
              ? { t: 'Podívala se na věž. Pak dlouho na svoje hodinky.', fce: () => ((dobre = true), vyhra()) }
              : { t: '„Mimo jízdní řád,“ řekla. „Přijď zítra.“', fce: () => void dnesM('lest' + c) }
        }) as Vol
    ),
    tvar(c)
  );
  return dobre;
}
export type JakPan = 'spoj' | 'boj' | 'nic';
/** Rozhovor s pánem věže. Pokaždé tři cesty a vždycky dveře. */
export async function slovoPana(G: Hra, c: number, /** co platí hned s dohodou */ hned?: () => void): Promise<JakPan> {
  const P = PANI[c],
    Z = panM(c),
    zly = zlobiSe(c),
    chce = cenaPana(c),
    L = P.lest,
    zna = !L.klic || viM(c, L.klic),
    dnes = uzDnes('lest' + c);
  let jak: JakPan = 'nic',
    dal: (() => Promise<boolean>) | null = null;
  const spoj = () => {
      jak = 'spoj';
      spojeni(G, c);
      hned?.();
    },
    // koho si hráč dohodou znepřátelí: ví to předem, i s tím, co mu přestane chodit
    sok = SOK[c],
    ztrata =
      sok == null || padlM(sok)
        ? undefined
        : drziM(sok)
          ? { ic: CTVRTI_M[sok].ic, t: `Když se dohodneš, ${PANI[sok].cs} s tebou skončí`, m: 'zrušeno: ' + PANI[sok].darK }
          : panM(sok).s
            ? { ic: CTVRTI_M[sok].ic, t: `Když se dohodneš, ${PANI[sok].cs} se urazí`, m: 'na 4 dny' }
            : undefined,
    o: Vol[] = [
      {
        cs: P.chce.cs + (chce.h ? ` (${chce.h} h)` : ''),
        ic: P.chce.ic,
        p: 100,
        // dává se to jemu do ruky: co je zamčené, to zůstane hráči
        dar: 1,
        da: chce.da,
        rub: chce.rub,
        ok: { t: P.chce.t, h: chce.h, give: P.chce.zpet, fce: spoj }
      } as Vol,
      zna && !zly && !dnes
        ? ({
            cs: L.cs,
            ic: L.ic,
            p: 100,
            ok:
              c === 1 || c === 0
                ? {
                    t: c ? '„Sedni si. Tři otázky.“' : '„Ano?“ zvedla hlavu od jízdního řádu.',
                    fce: () => void (dal = () => (c ? zkouska : hodinyZoji)(G, c, () => (G.xp(140), spoj())))
                  }
                : { t: L.t, xp: 120, fce: spoj }
          } as Vol)
        : c === 2 && !zly && !dnes
          ? ({
              cs: L.cs,
              ic: L.ic,
              p: 30,
              m: 'talk',
              ok: { t: L.t, xp: 160, fce: spoj },
              no: { t: 'Pět es v jednom balíčku. Smál se u toho nejvíc.', rub: -400, fce: () => void dnesM('lest2') }
            } as Vol)
          : ({ cs: L.cs, ic: L.ic, p: 0, ma: ['—'], ok: { t: '' } } as unknown as Vol),
      {
        cs: 'Vyhodit [ho|ji] z věže'.replace('[ho|ji]', P.zena ? 'ji' : 'ho'),
        ic: 'swords',
        p: 100,
        ok: { t: `„${P.s3}“`, fce: () => void (jak = 'boj') }
      } as Vol,
      { cs: 'Zatím jen pozdravit', ic: 'exit', p: 100, ok: { t: zly ? 'Dveře zůstaly otevřené. To je u uražených hodně.' : '„Schody znáš.“' } } as Vol
    ].filter(v => !(v as any).ma);
  await okno(G, 'pan' + c, CTVRTI_M[c].ic, `„${zly ? P.s4 : P.s1}“`, o, tvar(c), ztrata);
  if (Z.s === 0) Z.s = 1;
  if (dal) {
    const vyslo = await (dal as () => Promise<boolean>)();
    if (vyslo) {
      await okno(G, 'pan' + c, L.ic, L.t, [{ cs: 'Podat ruku', ic: 'hand', p: 100, ok: { t: `„${P.s2}“` } } as Vol], tvar(c));
    }
  }
  if ((jak as JakPan) === 'spoj') spojSe(G, c);
  G.save();
  return jak;
}
/** Co by se dalo zkusit: nápověda na dveřích pána, jednou větou. */
export function radaPana(c: number): string {
  const { lest: L, chce, zena } = PANI[c];
  if (!L.klic || viM(c, L.klic) || !L.jak) return '';
  // patro, kde se to dalo zjistit, je za hráčem: nemá smysl ho tam posílat, zbývá ta druhá cesta
  const f = ZDROJ[L.klic] ? CTVRTI_M[c].p.indexOf(ZDROJ[L.klic]) : -1;
  if (f < 0 || !S.mos?.vez[c + '/' + f]) return L.jak;
  const jinak = chce.cs[0].toLowerCase() + chce.cs.slice(1);
  // u karet se dá sednout i bez toho, že hráč ví, jak se tu podvádí: je to risk, ale jde to
  if (c === 2 && !zlobiSe(c)) return uzDnes('lest2') ? `Dnes už s tebou hrát nebude. Zítra zase, nebo ${jinak}` : `Zbývá hrát naslepo, nebo ${jinak}`;
  return `Přelstít ${zena ? 'ji' : 'ho'} už nepůjde. Zbývá: ${jinak}`;
}
/** Co se dá zjistit jen v jednom patře a jen jednou. Zbytek se dá dohnat kdykoliv. */
const ZDROJ: Partial<Record<string, (typeof CTVRTI_M)[number]['p'][number]>> = { hodiny: 'hodiny', karty: 'clovek', vahy: 'vahy' };
/** Co hráč na koho má, dvěma slovy. */
const VI_CS: Record<string, string> = {
  hodiny: 'přesný čas',
  karty: 'jak podvádí',
  prechod: 'co viděla hlídka',
  vahy: 'vážní lístek',
  topeni: 'spravené topení',
  figuriny: 'že jsou to figuríny'
};
/** Řádky do vysvětlivky: co pán chce a co dává. */
export function radkyPana(c: number): [string, string, number?][] {
  const q = cenaPana(c),
    P = PANI[c];
  return [
    ['vládne', P.cs],
    ['dává spojenci', P.darK, 1],
    ...(padlM(c)
      ? ([['stav', 'poražený']] as [string, string][])
      : drziM(c)
        ? ([['stav', 'drží s tebou', 1]] as [string, string, number][])
        : ([
            // co na něj hráč má, to se dá vytáhnout
            ...(P.lest.klic && viM(c, P.lest.klic) ? [['máš na ' + (P.zena ? 'ni' : 'něj'), VI_CS[P.lest.klic] || 'co potřebuješ', 1]] : []),
            ...(zlobiSe(c) ? [['zlobí se ještě', mn(S.mos!.pan[c].zlo! - dayN(), 'den', 'dny', 'dní'), -1]] : []),
            [
              'chce',
              q.rub
                ? q.rub.toLocaleString('cs') + ' ₽'
                : q.h
                  ? q.h + ' h tvého času'
                  : q.da!.map(([i, n]) => `${ITEMS[i].cs.toLowerCase()} ${n}×`).join(', ')
            ]
          ] as [string, string, number?][]))
  ];
}
/** Kde má hráč domov; ptá se na to archiv i kartotéka. */
export const domovM = () => domovMesto();
/** Parta pána: kdo s ním stojí v sále. */
export const strazPana = (c: number) => PANI[c].s;
export const jePan = (u: Unit) => /^pan_\d$/.test(u.foe?.id || '');
