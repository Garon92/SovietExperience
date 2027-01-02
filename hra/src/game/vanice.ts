// Velká vánice: několik dní, kdy je dům sám. Předem se ví, že přijde, a na každém kroku je vidět, na co je kdo připravený.
import { strana } from '../core/strana';
import type { Hra } from './base';
import type { City, St } from '../core/state';
import { S, cityS, clamp, dayN, has, spend, stat, teplota, mrazS, volne, kPraci, zaplat } from '../core/state';
import { mn } from '../core/rod';
import { R } from '../core/rng';
import { VANICE, POJ } from '../data/vanice';
import { audio } from '../audio/audio';
import { MESTO } from '../data/cities';
import { misto, odVlaku } from '../data/mista';
import { domov, jeDomov, maDomov } from './svet';
import { domuLide, jidloLidi, snedi, topivoLidi, uhliDen } from './obyvatele';
import { skladV } from './dvory';
import { HORI, hlidaKamna, tahKamen } from './stanice';
import { topiMesto } from './krajove';
import { porciVeSkladu, snidaniDen } from './domov';
import { zapis } from './denik';
import { kontext } from './rezie';
import { SPD } from './units';
import { naVlaku } from './souprava';
import { zachvej } from './strach';
import { castice } from './zivot';
import { odpracuj, stranou } from './prace';

const krajM = (id: string) => MESTO[id]?.kraj || misto(id)?.kraj || '';
/** Zuří právě teď v tomhle kraji? */
export const zuri = (kraj = cityS()?.kraj || krajM(S.city), t = S.t) => !!S.van && t >= S.van.od && t < S.van.do && S.van.kr === kraj;
/** Zuřila tu v tu chvíli? Pozná to i zpětně, když už je po ní. */
export const zurila = (kraj: string, t: number) => zuri(kraj, t) || (S.povan?.kr === kraj && t >= S.povan.od && t < S.povan.d);
/** Jak vysoko sahá sníh na oknech, 0–1. Po vánici ještě dva dny zbytek. */
export const snihNaOknech = (kraj = '') =>
  zuri(kraj) ? clamp(0.3 + (S.t - S.van!.od) / 2600, 0.3, 1) : S.povan?.kr === kraj && S.t - S.povan.d < 2880 ? 0.35 : 0;
/** Je na cestě, ale ještě nezačala? */
export const blizi = () => !!S.van && S.t < S.van.od;
/** Kolik hodin ještě potrvá, nebo za kolik začne. */
export const zbyvaH = () => (S.van ? ((blizi() ? S.van.od : S.van.do) - S.t) / 60 : 0);
/** Proč se teď odtud nebo tam nedá jet. */
export function nejedeSe(od: string, kam: string): string {
  if (!S.van || S.t < S.van.od || S.t >= S.van.do) return '';
  const h = Math.max(1, Math.ceil(zbyvaH()));
  return krajM(od) === S.van.kr
    ? `Zuří velká vánice. Vyrazit půjde za ${h} h`
    : krajM(kam) === S.van.kr
      ? `V kraji zuří velká vánice ještě ${h} h`
      : '';
}

// ——— kdy přijde ———
/** Nejmíň tolik dní mezi dvěma. */
const PAUZA = 21;
/** Ráno: přijde za pár dní velká? Jen tam, kde má hráč domov a kde po celou dobu mrzne. */
export function denVanice(N: string[]) {
  const v = S.van;
  if (v) {
    if (S.t >= v.do) return;
    if (blizi()) N.push(`Rádio: velká vánice za ${Math.max(1, Math.round(zbyvaH()))} h. Potrvá ${kolikD(v.do - v.od)}`);
    return;
  }
  const c = S.cities[domov()];
  if (!c || !maDomov(c) || !jeDomov(cityS()) || dayN() < 5 || S.lvl < 3 || (S.stats.vanice || -99) > dayN() - PAUZA) return;
  // ta první je krátká, na vyzkoušení
  const prvni = !S.stats.vanice,
    od = Math.ceil(S.t / 60) * 60 + R.int(34, 44) * 60,
    kolikH = prvni ? R.int(30, 38) : R.int(48, 66) + Math.min(24, Math.floor(dayN() / 28) * 6);
  if (mrazS()[0] > -4) return;
  for (let h = 0; h <= kolikH; h += 6) if (teplota(od + h * 60) > -2) return;
  S.van = { od, do: od + kolikH * 60, kr: c.kraj, dal: od + R.int(3, 5) * 60, b: [] };
  S.stats.vanice = dayN();
  N.unshift(`Rádio hlásí velkou vánici. Začne za ${Math.round((od - S.t) / 60)} h a potrvá ${kolikD(kolikH * 60)}`);
  zapis('snow', 'Blíží se velká vánice');
}
/** Dny po půlkách: 2 dny, 2,5 dne, 5 dní. */
export const dny = (d: number) => {
  const k = Math.round(d * 2) / 2;
  return k % 1 ? `${String(k).replace('.', ',')} dne` : mn(k, 'den', 'dny', 'dní');
};
const kolikD = (min: number) => (min >= 2160 ? dny(min / 1440) : `${Math.round(min / 60)} hodin`);

// ——— na co je dům připravený ———
export interface Rada {
  k: 'jidlo' | 'teplo';
  /** na kolik to vystačí všem, kdo z toho berou */ ma: number;
  /** kolik je toho doopravdy, i s batohem */ vse: number;
  /** kolik je potřeba na celou dobu */ treba: number;
  /** kolik dní to vydrží */ dni: number;
  /** hráč má další v batohu, tam na to ale sousedé nedosáhnou */ batoh?: boolean;
}
/** Kolik jídel a kolik topiva (v uhlí) doma je, dohromady s batohem. Sousedům stačí na uhlí tři polena, do kamen jich jde míň; počítá se to horší. */
const porci = (L: Parameters<typeof porciVeSkladu>[0]) => porciVeSkladu(L);
const topiva = (c: City, z: St[]) =>
  volne(z, 'uhli') + volne(z, 'vorkut') * 2 + Math.floor(volne(z, 'drevo') * (uhliDen(c) ? 1 / 3 : HORI.drevo / HORI.uhli));
/** Je hráč zrovna u něj doma? Druhá čtvrť téhož města už není doma: batoh ani hlad odtamtud nepočítej. */
const tuJe = (c: City) => c.id === odVlaku(S.city);
const uSebe = (c: City) => (tuJe(c) ? S.inv : []);
export function zasobyDomu(): Record<Rada['k'], number> {
  const c = S.cities[domov()];
  if (!c) return { jidlo: 0, teplo: 0 };
  const L = skladV(c.id) || S.store,
    B = uSebe(c);
  return { jidlo: porci(L) + porci(B), teplo: topiva(c, L) + topiva(c, B) };
}
/** Jídlo a topivo doma proti tomu, co vánice spotřebuje. Lidé berou jednou denně, o půlnoci, a hned na celý den; hráč a jeho kamna průběžně. */
export function priprava(): Rada[] {
  const c = S.cities[domov()],
    v = S.van;
  if (!c || !v) return [];
  const L = skladV(c.id) || S.store,
    B = uSebe(c),
    vse = zasobyDomu(),
    od = Math.max(S.t, v.od),
    d = Math.max(0, (v.do - od) / 1440),
    // první půlnoc, která ještě přijde, a kolik se jich do konce vystřídá
    prvni = S.t >= v.od ? (Math.floor(od / 1440) + 1) * 1440 : Math.ceil(od / 1440) * 1440,
    pulnoci = Math.max(0, Math.ceil((v.do - prvni) / 1440)),
    doPosledni = pulnoci ? (prvni - od) / 1440 + pulnoci - 1 : 0,
    // hráč sní za den zhruba tři jídla
    hrac = tuJe(c) ? 3 : 0,
    // co už v kamnech je, to do vánice dohoří samo: přikládat se začne, teprve až vyhasnou
    zhave = clamp(((c.topi || 0) - od) / 1440, 0, d),
    lide = Math.ceil(snedi(c) - 1e-6),
    parta = Math.ceil(snidaniDen(c) - 1e-6),
    topi = Math.ceil(uhliDen(c) * topiNavic(c) - 1e-6),
    // přikládá se, jen když je hráč doma, a kdo kamna hlídá, tomu vydrží dvakrát tak dlouho
    kamna = c.stations.kamna && tuJe(c) ? ((1440 / HORI.uhli) * topiNavic(c)) / hlidaKamna(c) / tahKamen(c) : 0,
    /** Musí to stačit všem dohromady a sousedům navíc ve skladu, na ten jediný dosáhnou. V batohu to má hráč jen pro sebe a pro kamna. */
    rada = (
      k: Rada['k'],
      vBatohu: number,
      naNoc: number,
      prubezne: number,
      lidem: number,
      zeSkladu: number,
      /** co už lidé mají zaplacené */ uz = 0,
      /** kolik dní se obejde bez průběžné spotřeby */ kryto = 0
    ): Rada => {
      const treba = Math.ceil(pulnoci * naNoc - uz - 1e-6) + Math.ceil(prubezne * (d - kryto) - 1e-6),
        celkem = treba ? vse[k] / treba : 99,
        sousedi = zeSkladu > 0 ? lidem / zeSkladu : 99,
        naDen = naNoc + prubezne;
      return {
        k,
        vse: vse[k],
        ma: Math.min(vse[k], Math.floor(Math.min(celkem, sousedi) * treba + 1e-6)),
        treba,
        dni: naDen && treba ? Math.min(vse[k] / naDen + (naNoc ? 0 : kryto), zeSkladu > 0 ? sousedi * pulnoci : 99) : 99,
        batoh: vBatohu > 0 && sousedi < 1 && sousedi < celkem
      };
    },
    o: Rada[] = [rada('jidlo', porci(B), lide + parta, hrac, lide ? jidloLidi(L) : porci(L), pulnoci * (lide + parta))];
  // kamna uberou ze stejné hromady, než přijde poslední půlnoc
  // a co lidem od včerejška ještě žhne v kamnech, to už ze skladu nikdo nevezme
  const zar = Math.min(pulnoci * topi, c.zle?.zar || 0),
    donest = Math.ceil(pulnoci * topi - zar - 1e-6);
  if (!topiMesto(c))
    o.push(
      rada(
        'teplo',
        topiva(c, B),
        topi,
        kamna,
        topivoLidi(L),
        donest && donest + Math.ceil(kamna * Math.max(0, doPosledni - zhave) - 1e-6),
        zar,
        zhave
      )
    );
  return o;
}
/** Kolikrát víc se ve vánici spálí. Utěsněná okna to skoro srovnají. */
export const topiNavic = (c: City) => (S.van && c.kraj === S.van.kr && c.id === domov() ? (maU('ut', c.id) ? 1.15 : 1.6) : 1);
/** Totéž, ale jen dokud zuří. */
export const topiVanice = (c: City) => (zuri(c.kraj) ? topiNavic(c) : 1);
export type Ukon = 'ut' | 'lano';
export const UKONY: Record<Ukon, { cs: string; ic: string; t: string; da: [string, number][]; min: number }> = {
  ut: { cs: 'Utěsnit okna', ic: 'latka', t: 'Ve vánici se spálí o třetinu míň.', da: [['latka', 4], ['papir', 3]], min: 90 }, // prettier-ignore
  lano: {
    cs: 'Natáhnout lano přes dvůr',
    ic: 'lano',
    t: 'Na dvůr půjde vyjít i ve vánici. Držíš se lana a neztratíš se.',
    da: [['lano', 1]],
    min: 30
  }
};
/** Je to hotové v tomhle domě? Lano i okna patří tomu dvoru, kde na nich někdo pracoval, ne celému kraji. */
export const maU = (k: Ukon, id: string): boolean => {
  const x = S.van?.[k];
  return Array.isArray(x) ? x.includes(id) : !!x && id === domov();
};
export const chybiU = (k: Ukon) => UKONY[k].da.filter(([i, n]) => kPraci(S.inv, i) + kPraci(S.store, i) < n);
export function udelejU(G: Hra, k: Ukon): boolean {
  const v = S.van;
  if (!v || maU(k, G.c.id) || !jeDomov(G.c) || G.poSmrti() || !odpracuj(G, UKONY[k].min, stranou([S.store, S.inv], UKONY[k].da))) return false;
  v[k] = [...(v[k] === 1 ? [domov()] : v[k] || []), G.c.id];
  G.xp(20);
  G.save();
  return true;
}

// ——— dveře ———
/** Po kolika hodinách je zase zasypou. */
const ZAPADNOU = 5 * 60;
/** Jsou dveře domu pod sněhem? */
export const zasypane = (G: Hra) => !!S.van && zuri() && jeDomov(G.c) && !!G.mujVchod() && S.t - (S.van.dv ?? S.van.od - 1e4) > ZAPADNOU;
/** Kolik minut dá odházet je. */
export const odhazetMin = () => (has(S.inv, 'lopatka') || has(S.store, 'lopatka') || Object.values(S.eq).some(s => s?.i === 'lopatka') ? 35 : 80);
export function odhazej() {
  if (!S.van) return;
  S.nrg = clamp(S.nrg - 10, 0, 100);
  S.van.dv = S.t;
}
/** O kolik stupňů je venku hůř než v obyčejné vánici. U lana se jde rovnou a v závětří. */
export const zimaNavic = (G: { floor: any; yard?: any; me: any }) =>
  !G.floor && zuri() ? (maU('lano', odVlaku(S.city)) && G.yard?.inZone(G.me.x, G.me.z) ? 0 : 12) : 0;

// ——— co se mezitím děje ———
/** Další díl: co se doma stane. Vrátí false, když teď nemá co. */
export function dalsiDil(G: Hra): boolean {
  const v = S.van;
  if (!v || !zuri() || !G.isHome()) return false;
  const K = kontext(G, 'noc'),
    p = (S.t - v.od) / (v.do - v.od),
    L = VANICE.filter(q => !v.b.includes(q.id) && (q.od || 0) <= p && (!q.kdy || q.kdy(K)));
  v.dal = S.t + R.int(6, 9) * 60;
  if (!L.length) return false;
  const q = R.pick(L);
  v.b.push(q.id);
  audio.sfx('wind', { vol: 0.6 });
  G.spust({ s: { id: 'van_' + q.id, kde: ['noc'], ic: q.ic, t: q.t, o: q.o }, k: {} }, 'noc', 200, true);
  return true;
}
/** Přečkat: čas uběhne k dalšímu dílu nebo do konce, nejvýš osm hodin. Vrátí, co ho zastavilo. */
export async function precka(G: Hra): Promise<string> {
  const v = S.van;
  if (!v || !zuri()) return '';
  const h = clamp((Math.min(v.dal, v.do + 1) - S.t) / 60, 0.25, 8),
    [, proc] = await G.pockejKlidne(h);
  krokVanice(G);
  return proc;
}
/** Poryv: okna zaskučí, světlo se zachvěje a škvírou se dovnitř prosype sníh. */
function poryv(G: Hra) {
  if (!R.ch(0.13)) return;
  const F = G.floor!,
    O = (F.okna || []).filter(o => F.rooms[o.id]?.seen !== false && Math.hypot(o.x - G.me.px, o.z - G.me.pz) < 9),
    o = O.length ? R.pick(O) : null;
  audio.sfx('wind', { vol: R.f(0.25, 0.6), rate: R.f(0.75, 1.15), pan: o ? clamp(strana(o.x - G.me.px, o.z - G.me.pz) / 9, -0.8, 0.8) : 0 });
  if (R.ch(0.45)) setTimeout(() => audio.sfx('squeak', { vol: 0.14, rate: R.f(0.5, 0.8), tlum: 0.5 }), 500);
  zachvej(G, G.me.px, G.me.pz, 8, R.int(180, 520));
  if (!o || maU('ut', G.c.id)) return;
  for (let i = 0; i < 10; i++)
    castice(G).dej('snih', o.x + (o.s === 'N' ? R.f(0.1, 0.9) : 0.3), F.y + R.f(1.1, 2.1), o.z + (o.s === 'W' ? R.f(0.1, 0.9) : 0.3), {
      v: o.s === 'N' ? [R.f(-0.2, 0.2), -0.1, R.f(0.6, 1.5)] : [R.f(0.6, 1.5), -0.1, R.f(-0.2, 0.2)],
      d: R.f(1.2, 2.4)
    });
}
/** Bouře začala nebo skončila, zatímco hráč něco dělal. Volá se jednou za vteřinu. */
export function krokVanice(G: Hra) {
  const v = S.van;
  if (!v || SPD.sim) return;
  if (!v.zac && S.t >= v.od && S.t < v.do) {
    v.zac = 1;
    if (zuri()) {
      audio.sfx('wind', { vol: 1 });
      // na oknech je najednou sníh
      prekresliDum(G);
      G.ui.banner('Velká vánice', jeDomov(G.c) ? `Potrvá ${kolikD(v.do - S.t)}. Drž se doma.` : 'Schovej se.');
    }
    return;
  }
  if (S.t >= v.do) return konec(G);
  if (v.zac && G.floor && !G.lock && zuri() && !naVlaku()) poryv(G);
  if (v.zac && S.t >= v.dal && G.mode === 'volno' && !G.lock && !G.ui.cur && G.isHome()) dalsiDil(G);
}
/** Sníh na oknech i venku je hned vidět, hráč zůstane stát, kde je. */
function prekresliDum(G: Hra) {
  if (!G.floor || G.mode !== 'volno' || naVlaku()) return;
  G.prekresli();
  G.rebuild();
}
function konec(G: Hra) {
  const v = S.van!,
    c = S.cities[domov()],
    // kde lidem bylo zle, tam se to počítá. Kdo se mezitím přestěhoval, za to nemůže
    K = v.kde || (v.zle && c ? { [c.id]: v.zle } : {});
  delete S.van;
  // vítr přestal: město je zaváté a po pár dní to na něm bude vidět
  S.povan = { d: Math.min(S.t, v.do), od: v.od, kr: v.kr };
  const N: string[] = [],
    zle = (c && K[c.id]) || 0;
  for (const id in K) {
    const m = S.cities[id],
      o = m?.lidi ? Math.min(m.lidi, Math.round(m.lidi * Math.min(0.3, 0.08 * K[id]))) : 0;
    if (!o) continue;
    m.lidi! -= o;
    N.push(`${m === c ? '' : (misto(id)?.cs || '') + ': '}${o}× odešli, ve vánici jim byla zima a hlad`);
  }
  // domov, kterého se bouře netýkala, nic nepřečkal
  if (!c || (c.kraj !== v.kr && !zle)) {
    if (N.length) G.vzkazy.push('Vánice přešla', ...N);
    return void G.save();
  }
  stat('vanice2');
  // kdo u toho nebyl, toho se to netýká: zajatý, na výpravě
  for (const q of c.crew.concat(S.parta)) if (!q.vyp) q.ver = clamp((q.ver ?? 50) + (zle ? -3 : 8), 0, 100);
  if (!zle) {
    // o domě, který svítil celou dobu, se mluví
    const p = domuLide(R.int(2, 4) + Math.floor((c.lidi || 0) / 15));
    if (p) N.push(`Za světlem z tvých oken přišlo ${mn(p, 'člověk', 'lidé', 'lidí')}`);
  }
  G.xp(Math.round((zle ? 60 : 160) * (1 + S.lvl * 0.12)));
  zapis('sun', zle ? 'Velká vánice přešla. Bylo to zlé' : 'Dům přečkal velkou vánici');
  prekresliDum(G);
  if (G.mode === 'volno') G.ui.banner('Vánice přešla', N[0] || (zle ? 'Doma byla zima a hlad.' : 'Všichni jsou v pořádku.'));
  else G.vzkazy.push('Vánice přešla', ...N);
  audio.sfx('zvon', { vol: 0.2, rate: 0.7, tlum: 0.6 });
  G.ui.hud();
  G.save();
}
/** Lidé ve vánici neodejdou, není kam. Zapamatují si to. */
export function trpeli(c: City): boolean {
  if (!zuri(c.kraj)) return false;
  const K = (S.van!.kde ||= S.van!.zle ? { [domov()]: S.van!.zle! } : {});
  K[c.id] = (K[c.id] || 0) + 1;
  return true;
}
POJ.lidi = n => {
  const z = domuLide(n);
  if (z >= n) return `Bydlí teď u tebe: +${z}`;
  return z ? `Zůstali ${z}, na ostatní nezbyl opravený byt` : 'Nemáš pro ně opravený byt. Po vánici půjdou dál';
};
POJ.topivo = n => {
  const L = [S.store, S.inv],
    // co hráč někomu veze, to sousedům nespálí
    mam = (i: string) => L.reduce((a, l) => a + kPraci(l, i), 0),
    u = Math.min(n, mam('uhli'));
  if (u) zaplat(L, [['uhli', u]]);
  const d = Math.min((n - u) * 2, mam('drevo'));
  if (d) zaplat(L, [['drevo', d]]);
  return [u ? `−${u} uhlí` : '', d ? `−${d} dřeva` : ''].filter(Boolean).join(', ') || 'Nebylo čím';
};
