// Vylepšování vlaku v okně: velký náhled, místa na vlaku, tři stupně vedle sebe a nátěr. Co je vybrané, je na obrázku hned vidět.
import type { Auto } from '../game/obchod';
import { castka, zapl } from './platba';
import { cenaCela, cenaNatru, cenaSt, nejdeDilna, nejdeSt, sCelem, slotyPro } from '../game/tuning';
import { SLOT, stupen, upV, type SlotD } from '../data/tuning';
import {
  BARVY,
  CELA,
  NATERY,
  VZORY,
  ZNACKY,
  barvyN,
  celoV,
  jmenoN,
  naterKde,
  naterV,
  rozloz,
  sloz,
  sNaterem,
  type Ctyri,
  type Kam
} from '../data/nater';
import { MAX_VAGONU, VAG, nejV } from '../data/vagony';
import { mn } from '../core/rod';
import { vagTah } from '../game/souprava';
import { kapacita } from '../game/obchod';
import { jePancir } from '../game/sila-vlaku';
import { ic, trvaR, U, vh, vw } from './kit';
import { T } from './rozhovor';
import { fotoVylep, type Zaber } from './vagon3d';
import { vetaZdroju, veciHtml } from './zdroje';
import type * as THREE from 'three';

export const TUNCSS = `
.tun{display:grid;grid-template-columns:minmax(0,1fr);gap:10px;min-height:0}.tun.vyb{grid-template-columns:304px minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.tun .prv{display:grid;grid-template-rows:minmax(150px,1fr) auto;gap:10px;min-height:0;min-width:0}.tun.ntb{grid-template-rows:minmax(130px,1fr) auto auto auto auto auto}
.tun .nah{position:relative;border-radius:4px;overflow:hidden;background:radial-gradient(70% 90% at 62% 78%,#5a4d36 0,#2a2a28 42%,#0d1117 100%);box-shadow:inset 0 0 0 1px var(--l2)}.tun .nah:before{content:'';position:absolute;inset:0;background:radial-gradient(120% 46% at 50% 118%,#c9b48a26,#0000 70%)}
.tun .nah img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;animation:tunn .28s ease-out}@keyframes tunn{from{opacity:.25;transform:scale(1.012)}}.tun .nah.nove img{animation:tunk .9s ease-out}@keyframes tunk{0%{filter:brightness(2.6) saturate(.4)}100%{filter:none}}
.tun .nah em{position:absolute;left:14px;bottom:12px;padding:5px 11px;border-radius:3px;background:#14130ed9;color:var(--t1);font:400 17px 'Russo One';display:flex;gap:8px;align-items:center}.tun .nah em .i{color:var(--zar)}.tun .nah u{position:absolute;right:14px;top:12px;text-decoration:none;font:15px 'PT Mono';color:var(--zar2);background:#14130ed0;padding:4px 10px;border-radius:3px;box-shadow:inset 0 0 0 1px var(--zar)}
.tun .mst{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-content:space-between;overflow:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent}.tun .mst button{position:relative;height:66px;border:0;border-radius:3px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t2);font:15px 'PT Sans Narrow';display:grid;grid-template-columns:28px 1fr;grid-template-rows:1fr auto;column-gap:8px;align-items:center;padding:8px 9px;text-align:left;cursor:pointer}.tun .mst button .i{grid-row:1/3;font-size:25px;color:var(--t2)}.tun .mst button b{font:400 14px/1.1 'Russo One';color:var(--t1);overflow:hidden}.tun .mst button:hover{filter:brightness(1.18)}.tun .mst button.on{box-shadow:inset 0 0 0 2px var(--zar)}.tun .mst button.on .i{color:var(--zar)}
.tun .pt{display:flex;gap:4px}.tun .pt i{width:17px;height:5px;border-radius:2px;background:#0009;box-shadow:inset 0 0 0 1px #6d644f66}.tun .pt i.m{background:var(--zar);box-shadow:none}
.tun .st3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.tun .stk{position:relative;border:0;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);padding:11px 13px;text-align:left;color:var(--t1);display:flex;flex-direction:column;gap:6px;min-height:176px;cursor:pointer}.tun .stk:hover{filter:brightness(1.09)}.tun .stk.on{box-shadow:inset 0 0 0 2px var(--zar)}.tun .stk.ma{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 1px var(--l3)}.tun .stk.ma.on{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 2px var(--zar)}
.tun .stk h4{margin:0;font:400 17px 'Russo One';display:flex;gap:8px;align-items:center}.tun .stk h4 s{text-decoration:none;font:400 13px 'Russo One';color:var(--p3);background:var(--t3);border-radius:2px;padding:1px 6px}.tun .stk.on h4 s{background:var(--zar)}.tun .stk h4 b{margin-left:auto;font:15.5px 'PT Mono';color:var(--zar);white-space:nowrap}.tun .stk h4 b.z{color:var(--zle)}.tun .stk p{margin:0;font:16.5px/1.2 'PT Sans Narrow';color:var(--t2)}.tun .stk .zdr{margin-top:auto}.tun .stk .zdo{font-size:15px;color:var(--t3)}
.tun .stk .bt{width:100%;margin-top:2px;min-height:40px;padding:4px 8px}.tun .hot{margin-top:auto;color:var(--dobre);font:400 15px 'Russo One';display:flex;gap:6px;align-items:center}.tun .nx{font:16.5px 'PT Sans Narrow';color:var(--zle);display:flex;gap:7px;align-items:center}
.tun .ntr1{display:grid;grid-template-columns:auto 1fr;gap:9px 14px;align-items:center}.tun .ntr1 h4{margin:0;font:400 15px 'Russo One';color:var(--t2)}.tun .ntr1 .rd{display:flex;flex-wrap:wrap;gap:6px}.tun .ntr1 button{border:0;cursor:pointer;height:38px;min-width:44px;border-radius:3px;box-shadow:inset 0 0 0 1px #0008,inset 0 7px 9px #ffffff1c;color:var(--t1);font:16px 'PT Sans Narrow';padding:0 13px;background:var(--kar2)}.tun .ntr1 button.f{width:46px;padding:0}.tun .ntr1 button:hover{filter:brightness(1.2)}.tun .ntr1 button.on{box-shadow:0 0 0 2px var(--p3),0 0 0 4px var(--zar)}
.tun .dol{display:flex;gap:10px;align-items:center;font:17px 'PT Sans Narrow';color:var(--t2);min-height:44px}.tun .dol i{flex:1}.tun .dol button.kd{height:38px;padding:0 15px;border:0;border-radius:3px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:400 14.5px 'Russo One';cursor:pointer}.tun .dol button.kd.on{background:var(--zar);color:#1a1408}.tun .dol b{font:400 14.5px 'Russo One';color:#1a1408;background:var(--zar);padding:10px 15px;border-radius:3px}
.tun.ladi .ntr1{gap:5px 14px}.tun.ladi .ntr1 button{height:31px}
.tun .ntk{display:grid;grid-template-columns:repeat(12,1fr);gap:7px}.tun .ntk button{display:grid;gap:5px;justify-items:center;border:0;background:none;padding:4px 2px;border-radius:4px;color:var(--t2);font:15px/1.05 'PT Sans Narrow';cursor:pointer}.tun .ntk i{filter:brightness(.74) saturate(.8);width:100%;height:42px;border-radius:3px;box-shadow:inset 0 0 0 1px #000a,inset 0 9px 11px #ffffff14,inset 0 -10px 12px #0006}.tun .ntk i.lad{display:grid;place-items:center;background:var(--kar2);font-size:20px;color:var(--t2)}.tun .ntk button:hover{color:var(--t1)}.tun .ntk button:hover i{filter:none}.tun .ntk button.on{color:var(--t1)}.tun .ntk button.on i{box-shadow:0 0 0 2px var(--p3),0 0 0 4px var(--zar)}
@media(max-width:940px),(max-height:560px){.tun.vyb{grid-template-columns:1fr;grid-template-rows:none}.tun .nah{height:210px}.tun .mst{grid-template-columns:repeat(4,1fr);order:2}.tun.ntb{grid-template-rows:none}.tun .ntk{grid-template-columns:repeat(6,1fr)}}@media(max-width:700px){.tun .mst{grid-template-columns:repeat(2,1fr)}.tun .st3{grid-template-columns:1fr}.tun .stk{min-height:0}.tun .ntr1{grid-template-columns:1fr}.tun .dol{flex-wrap:wrap}}
`;
export interface TunSt {
  slot: string;
  /** který stupeň je na obrázku */ n: number;
  /** co hráč na nátěru zkouší: pro celou soupravu, lokomotivy a jednotlivé vagony; bez záznamu platí, co na vlaku je */ nat: Record<string, string>;
  /** zkoušená ozdoba na čele */ celo?: string;
  /** koho natírá */ kam: Kam;
  /** otevřené ladění po barvách */ ladi?: boolean;
  /** právě namontováno */ nove?: boolean;
}
export const tunSt = (a: Auto, slot = 'stroj'): TunSt => ({ slot, n: Math.min(SLOT[slot].L.length, stupen(a.up, slot) + 1), nat: {}, kam: '' });
/** Kam se kamera dívá, aby bylo vybrané místo vidět. */
const ZAB: Record<string, Zaber> = {
  pluh: 'celo',
  svetla: 'celo',
  korba: 'zad',
  skrys: 'zad',
  kamna: 'vuz',
  odpr: 'vuz',
  osv: 'vuz',
  opan: 'vuz',
  ostr: 'vuz',
  nadrz: 'lok',
  stroj: 'lok'
};
/** Vlak na obrázku: s vybraným stupněm místo toho, co na něm je. */
const sNahledem = (a: Auto, s: SlotD, n: number) => {
  const up = upV(a).filter(u => !s.L.some(d => d.id === u));
  return [...up, ...s.L.slice(0, n).map(d => d.id)];
};
/** Velký obrázek ve velikosti, jakou má v okně: ve výbavě vedle seznamu míst, v nátěru přes celou šířku. */
const obr = (a: Auto, up: string[], zb: Zaber, mat: THREE.Material, kde = 0, siroky = false) => {
  const W = Math.min(1240, vw() * 0.95) - 28,
    uzke = vw() < 940 || vh() < 560,
    H = Math.min(806, vh() * 0.9) - 28,
    w = uzke || siroky ? W : W - 314,
    h = uzke ? 210 : siroky ? Math.max(130, Math.min(360, H - 440)) : Math.max(150, H - 306),
    k = Math.min(1.6, (devicePixelRatio || 1) * U.k) * (w < 700 ? 1.2 : 1);
  return fotoVylep({ t: a.t, st: Math.max(60, a.st), up, vag: a.vag }, mat, zb, [Math.round(w * k), Math.round(h * k)], kde);
};
const puntiky = (n: number, z: number) =>
  `<span class="pt">${Array.from({ length: z }, (_, i) => `<i class="${i < n ? 'm' : ''}"></i>`).join('')}</span>`;
const cislo = (n: number) => (Math.round(n * 10) / 10).toString().replace('.', ',');
/** Co ten stupeň udělá s tímhle vlakem, když to z popisu není poznat: vagony, pancíř a ostatní výbava to mění. */
export function proTebe(a: Auto, s: SlotD, n: number): string {
  if (n <= stupen(a.up, s.id)) return '';
  const pak = { ...a, up: sNahledem(a, s, n) };
  if (s.id === 'korba') return `Celá souprava uveze ${cislo(kapacita(a))} → ${cislo(kapacita(pak))} beden.`;
  if (s.id === 'svetla' && jePancir(a.t))
    return n > 2
      ? 'Přepadení na cestě ti brání už pancíř. Tobě přidá jen první tah v noci.'
      : 'Tvůj pancíř už přepadením na cestě brání. Nic navíc nepřidá.';
  if (s.id === 'svetla' && !a.vag?.length) return 'Bez vagonů tě po opravené trati nepřepadá nikdo. Pomůže, až nějaké připojíš.';
  if (s.id === 'tah') {
    const [ted, bude] = [vagTah(a), vagTah(pak)];
    if (bude > ted) return `Utáhneš ${ted} → ${mn(bude, 'vagon', 'vagony', 'vagonů')}${bude === MAX_VAGONU ? ', víc jich za sebou jet nesmí' : ''}.`;
    return `Už teď utáhneš ${mn(ted, 'vagon', 'vagony', 'vagonů')} a víc jich za sebou jet nesmí. Pomůže, až některou lokomotivu odpojíš.`;
  }
  if (s.id === 'kamna' && n > 2)
    return nejV(a.vag, 'odp') ? 'Parta má díky spacímu vozu navíc +0,3 nálady denně.' : 'Se spacím vozem by parta měla navíc +0,3 nálady denně.';
  return '';
}
/** Záložka Výbava: vlevo místa na vlaku, vpravo velký náhled a tři stupně vybraného místa. */
export function htmlVybava(a: Auto, q: TunSt, mat: THREE.Material): string {
  const L = slotyPro(a.t),
    s = SLOT[q.slot],
    ma = stupen(a.up, s.id),
    tady = nejdeDilna(a),
    v = s.L[q.n - 1];
  return `<div class="tun vyb"><div class="mst">${L.map(x => {
    const n = stupen(a.up, x.id);
    return `<button data-ms="${x.id}" class="${x.id === s.id ? 'on' : ''}" ${T(x.cs, n ? x.L[n - 1].cs + '. ' + x.L[n - 1].t : 'Zatím nic.', x.L[n] ? [['další', x.L[n].cs]] : [])}>${ic(x.ic)}<b>${x.cs}</b>${puntiky(n, x.L.length)}</button>`;
  }).join('')}</div>
  <div class="prv"><div class="nah ${q.nove ? 'nove' : ''}"><img src="${obr(a, sNahledem(a, s, q.n), ZAB[s.id] || 'lok', mat)}" alt=""><em>${ic(s.ic)}${v.cs}</em>${q.n > ma ? '<u>takhle bude vypadat</u>' : ''}</div>
  <div class="st3">${s.L.map((d, i) => {
    const n = i + 1,
      c = cenaSt(a, d),
      pl = zapl(c.rub),
      dalsi = n === ma + 1,
      ne = dalsi ? nejdeSt(a, s.id) : '',
      zdr = dalsi ? vetaZdroju(c.c) : '';
    return `<div class="stk ${n <= ma ? 'ma' : ''} ${n === q.n ? 'on' : ''}" data-nh="${n}"><h4><s>${n}</s>${d.cs}${n > ma ? `<b class="${pl.jde ? '' : 'z'}">${castka(c.rub)}</b>` : ''}</h4><p>${d.t}</p>${proTebe(a, s, n) ? `<p class="zdo">${proTebe(a, s, n)}</p>` : ''}${
      n <= ma
        ? `<span class="hot">${ic('check')}Je na vlaku</span>`
        : `${veciHtml(c.c)}${
            dalsi
              ? `${zdr ? `<p class="zdo">${zdr}.</p>` : ''}<button class="bt ${ne ? '' : 'g'}" data-mon ${ne ? 'disabled' : ''} ${T('Namontovat', ne ? (pl.jde || tady ? ne + '.' : pl.t) : pl.t || 'Udělají to v depu, počkáš na to.', [...pl.r, trvaR(c.h * 60)])}>${ic('wrench')}${ne ? (tady || ne).split('. ')[0] : `Namontovat, ${c.h} h`}</button>`
              : `<p class="zdo">Napřed ${s.L[ma].cs.toLowerCase()}.</p>`
          }`
    }</div>`;
  }).join('')}</div></div></div>`;
}
/** Co se právě zkouší natřít a na vlaku to opravdu je, celý vlak napřed. */
export const navrhy = (a: Auto, q: TunSt): [string, string][] =>
  Object.entries(q.nat)
    .filter(([k]) => k === '' || k === 'L' || !!a.vag?.[+k])
    .sort((x, y) => +!!x[0] - +!!y[0]);
/** Vagony se přeskládaly: rozvybíraný nátěr jde s nimi a po odpojeném zmizí. */
export function posunNavrh(q: TunSt, kam: number[]) {
  const na = (k: number) => kam[k] ?? -1;
  q.nat = Object.fromEntries(
    Object.entries(q.nat).flatMap(([k, id]) => (k === '' || k === 'L' ? [[k, id]] : na(+k) < 0 ? [] : [[String(na(+k)), id]]))
  );
  if (typeof q.kam === 'number') q.kam = na(q.kam) < 0 ? '' : na(q.kam);
}
/** Vlak tak, jak bude vypadat, až se natře. */
export function upNatru(a: Auto, q: TunSt): string[] {
  let up = a.up;
  if ('' in q.nat) up = sNaterem(up, '', q.nat['']);
  for (const [k, id] of navrhy(a, q)) if (k) up = sNaterem(up, k === 'L' ? 'L' : +k, id);
  return q.celo === undefined ? up : sCelem(up, q.celo);
}
/**
 * Kolik stojí všechno, co je rozvybírané. Porovná se, co je na vlaku teď a co na něm bude: na pořadí klikání nezáleží,
 * co se natře s celým vlakem, se podruhé neplatí, a co zůstane, jak je, taky ne.
 */
export function cenaZmen(a: Auto, q: TunSt): number {
  const up = upNatru(a, q),
    cely = naterV(up, ''),
    znova = cely !== naterV(a.up, '');
  let s = (znova ? cenaNatru(a, '', cely) : 0) + (q.celo === undefined ? 0 : cenaCela(a, q.celo));
  for (const k of ['L' as Kam, ...(a.vag || []).map((_, i) => i)]) {
    const n = naterV(up, k);
    if (n !== naterV(a.up, k) && !(znova && n === cely)) s += cenaNatru(a, k, n);
  }
  return s;
}
export const jsouZmeny = (a: Auto, q: TunSt) => upNatru(a, q).slice().sort().join() !== a.up.slice().sort().join();
/** Ukázka barvy na tlačítku: dva pruhy a vzor. */
const vzorek = (id: string) => {
  const n = barvyN(id);
  if (!n) return 'background:linear-gradient(105deg,#4d5148 58%,#38332c 58%)';
  const L: Record<string, string> = {
    nic: `${n.a}`,
    skvrny: `radial-gradient(circle at 22% 34%,${n.b} 0 17%,#0000 18%),radial-gradient(circle at 66% 70%,${n.b} 0 22%,#0000 23%),radial-gradient(circle at 86% 18%,${n.b} 0 14%,#0000 15%),${n.a}`,
    pasy: `repeating-linear-gradient(105deg,${n.a} 0 9px,${n.b} 9px 17px)`,
    trist: `conic-gradient(from 40deg at 38% 42%,${n.b} 0 20%,${n.a} 0 45%,${n.b} 0 58%,${n.a} 0 82%,${n.b} 0)`,
    oprys: `radial-gradient(ellipse at 18% 100%,${n.b} 0 24%,#0000 26%),radial-gradient(ellipse at 74% 0,${n.b} 0 20%,#0000 22%),radial-gradient(ellipse at 92% 90%,${n.b} 0 16%,#0000 18%),${n.a}`,
    nahoz: `linear-gradient(0deg,${n.b} 0 34%,#0000 60%),${n.a}`
  };
  return `background:${L[n.v] || n.a}`;
};
/** Čí nátěr se zrovna vybírá. */
export const cijeN = (a: Auto, k: Kam) => (k === '' ? 'Celý vlak' : k === 'L' ? 'Lokomotivy' : VAG[a.vag?.[k] || '']?.cs || 'Vagon');
/** Záložka Nátěr: hotové nátěry na jedno kliknutí, ladění po barvách, ozdoba na čelo a jméno. */
export function htmlNater(a: Auto, q: TunSt, mat: THREE.Material, pas: string): string {
  if (typeof q.kam === 'number' && !a.vag?.[q.kam]) q.kam = '';
  const up = upNatru(a, q),
    c = cenaZmen(a, q),
    zm = jsouZmeny(a, q),
    tady = nejdeDilna(a),
    pl = zapl(c),
    malo = !!c && !pl.jde,
    k = q.kam,
    je = k === '' ? naterV(up, '') : naterKde(up, k),
    vid = naterV(up, k),
    n4: Ctyri = rozloz(vid) || ['ocel', 'saze', 'nic', 'kost'],
    celo = celoV(up),
    vuz = typeof k === 'number',
    radek = (cs: string, L: { id: string; cs: string; b?: string }[], j: number) =>
      `<h4>${cs}</h4><div class="rd">${L.map(
        x =>
          `<button data-lad="${j}:${x.id}" class="${x.b ? 'f' : ''} ${vid && n4[j] === x.id ? 'on' : ''}" ${x.b ? `style="background:${x.b}"` : ''} ${T(x.cs)}>${x.b ? '' : x.cs}</button>`
      ).join('')}</div>`;
  return `<div class="tun ntb ${q.ladi ? 'ladi' : ''}"><div class="nah ${q.nove ? 'nove' : ''}"><img src="${obr(a, upV({ ...a, up }), vuz ? 'jeden' : q.celo !== undefined ? 'celo' : 'lok', mat, vuz ? (k as number) : 0, true)}" alt=""><em>${ic(vuz ? VAG[a.vag![k as number]].ic : 'train')}${cijeN(a, k)}: ${jmenoN(vid).toLowerCase()}</em>${zm ? '<u>takhle bude vypadat</u>' : ''}</div>
  ${pas}
  <div class="ntk">${[{ id: '', cs: k === '' ? 'Z dílny' : 'Jako vlak' }, ...NATERY]
    .map(
      x =>
        `<button data-nat="${x.id}" class="${x.id === je ? 'on' : ''}"><i style="${vzorek(x.id || (k === '' ? '' : naterV(up, '')))}"></i>${x.cs}</button>`
    )
    .join(
      ''
    )}<button data-ladi class="${q.ladi || je.startsWith('x.') ? 'on' : ''}"><i class="lad">${ic('barva')}</i>${je.startsWith('x.') ? 'Vlastní' : 'Namíchat'}</button></div>
  ${q.ladi ? `<div class="ntr1">${radek('Základ', BARVY, 0)}${radek('Druhá barva', BARVY, 1)}${radek('Vzor', VZORY, 2)}${radek('Nápisy', ZNACKY, 3)}</div>` : ''}
  <div class="ntr1"><h4>Na čele</h4><div class="rd">${[{ id: '', cs: 'Nic', cena: 0 }, ...CELA]
    .map(
      x =>
        `<button data-celo="${x.id}" class="${x.id === celo ? 'on' : ''}" ${T(x.cs, celoV(a.up) === x.id ? 'Tohle na vlaku je.' : '', cenaCela(a, x.id) ? [['stojí', castka(cenaCela(a, x.id))]] : [])}>${x.cs}</button>`
    )
    .join('')}</div></div>
  <div class="dol"><button class="kd ${k === '' ? 'on' : ''}" data-kam="">Celý vlak</button><button class="kd ${k === 'L' ? 'on' : ''}" data-kam="L">Jen lokomotivy</button>${a.vag?.length ? (vuz ? `<b>${cijeN(a, k)}</b>` : '<span>nebo klikni na vagon</span>') : ''}<i></i>${tady ? `<span class="nx">${tady}.</span>` : ''}${
    zm
      ? `<button class="bt" data-zpet>Nechat, jak je</button><button class="bt g" data-natri ${tady || malo ? 'disabled' : ''} ${T('Natřít', c ? pl.t || 'Udělají to v depu hned.' : 'Udělají to v depu hned.', c ? pl.r : undefined)}>${ic('barva')}Natřít${c ? ' za ' + castka(c) : ''}</button>`
      : ''
  }</div></div>`;
}
export const jeSlot = (id?: string) => !!id && !!SLOT[id];
