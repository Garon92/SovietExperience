// Vylepšování vlaku v okně: velký náhled, místa na vlaku, tři stupně vedle sebe a nátěr. Co je vybrané, je na obrázku hned vidět.
import { S, it } from '../core/state';
import { poRuce, cz, type Auto } from '../game/obchod';
import { cenaSt, cenaVzhl, nejdeDilna, nejdeSt, slotyPro, sVzhledem } from '../game/tuning';
import { azbuka, SLOT, stupen, upV, VZHLED, vzhled, type SlotD, type Vzhl } from '../data/tuning';
import { ic, im } from './kit';
import { T } from './rozhovor';
import { fotoVylep, type Zaber } from './vagon3d';
import type * as THREE from 'three';

export const TUNCSS = `
.tun{display:grid;grid-template-columns:minmax(0,1fr);gap:10px}.tun .nah{position:relative;height:min(312px,calc(var(--vh)*36));border-radius:4px;overflow:hidden;background:radial-gradient(70% 90% at 62% 78%,#5a4d36 0,#2a2a28 42%,#0d1117 100%)}.tun .nah:before{content:'';position:absolute;inset:0;background:radial-gradient(120% 46% at 50% 118%,#c9b48a26,#0000 70%)}
.tun .nah img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;animation:tunn .28s ease-out}@keyframes tunn{from{opacity:.25;transform:scale(1.012)}}.tun .nah.nove img{animation:tunk .9s ease-out}@keyframes tunk{0%{filter:brightness(2.6) saturate(.4)}100%{filter:none}}
.tun .nah em{position:absolute;left:14px;bottom:12px;padding:5px 11px;border-radius:3px;background:#14130ed9;color:var(--t1);font:400 16px 'Russo One';display:flex;gap:7px;align-items:center}.tun .nah em .i{color:var(--zar)}.tun .nah u{position:absolute;right:14px;top:12px;text-decoration:none;font:15px 'PT Mono';color:var(--t2);background:#14130eb0;padding:4px 9px;border-radius:3px}
.tun .mst{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}.tun .mst button{position:relative;height:58px;border:0;border-radius:3px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t2);font:15px 'PT Sans Narrow';display:grid;grid-template-columns:28px 1fr;grid-template-rows:1fr auto;column-gap:7px;align-items:center;padding:6px 9px;text-align:left;cursor:pointer}.tun .mst button .i{grid-row:1/3;font-size:24px;color:var(--t2)}.tun .mst button b{font:400 14px/1.1 'Russo One';color:var(--t1);overflow:hidden}.tun .mst button:hover{filter:brightness(1.18)}.tun .mst button.on{box-shadow:inset 0 0 0 2px var(--zar)}.tun .mst button.on .i{color:var(--zar)}
.tun .pt{display:flex;gap:4px}.tun .pt i{width:15px;height:5px;border-radius:2px;background:#0009;box-shadow:inset 0 0 0 1px #6d644f66}.tun .pt i.m{background:var(--zar);box-shadow:none}
.tun .st3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.tun .stk{position:relative;border:0;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);padding:11px 13px;text-align:left;color:var(--t1);display:flex;flex-direction:column;gap:5px;min-height:158px;cursor:pointer}.tun .stk:hover{filter:brightness(1.09)}.tun .stk.on{box-shadow:inset 0 0 0 2px var(--zar)}.tun .stk.ma{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 1px var(--l3)}.tun .stk.ma.on{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 2px var(--zar)}
.tun .stk h4{margin:0;font:400 17px 'Russo One';display:flex;gap:8px;align-items:center}.tun .stk h4 s{text-decoration:none;font:400 13px 'Russo One';color:var(--p3);background:var(--t3);border-radius:2px;padding:1px 6px}.tun .stk.on h4 s{background:var(--zar)}.tun .stk p{margin:0;font:16.5px/1.2 'PT Sans Narrow';color:var(--t2)}
.tun .cn{display:flex;flex-wrap:wrap;gap:4px 11px;align-items:center;margin-top:auto;font:15px 'PT Mono';color:var(--t2)}.tun .cn span{display:inline-flex;gap:4px;align-items:center}.tun .cn .im{width:27px;height:27px}.tun .cn .z{color:var(--zle)}.tun .cn .k{color:var(--zar);font-size:17px}.tun .cn .k.z{color:var(--zle)}.tun .stk .bt{width:100%;justify-content:center;margin-top:3px}.tun .hot{margin-top:auto;color:var(--dobre);font:400 15px 'Russo One';display:flex;gap:6px;align-items:center}.tun .nx{font:16px 'PT Sans Narrow';color:var(--zle)}
.tun .ntr1{display:grid;grid-template-columns:auto 1fr;gap:9px 14px;align-items:center}.tun .ntr1 h4{margin:0;font:400 15px 'Russo One';color:var(--t2)}.tun .ntr1 .rd{display:flex;flex-wrap:wrap;gap:6px}.tun .ntr1 button{border:0;cursor:pointer;height:38px;min-width:44px;border-radius:3px;box-shadow:inset 0 0 0 1px #0008,inset 0 7px 9px #ffffff1c;color:var(--t1);font:15px 'PT Sans Narrow';padding:0 11px;background:var(--kar2)}.tun .ntr1 button.f{width:46px;padding:0}.tun .ntr1 button:hover{filter:brightness(1.2)}.tun .ntr1 button.on{box-shadow:0 0 0 2px var(--p3),0 0 0 4px var(--zar)}
.tun .ntr1 input{height:38px;width:210px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);font:17px 'PT Mono';padding:0 11px}.tun .ntr1 .az{font:400 19px 'Russo One';color:var(--zar);align-self:center;margin-left:8px;letter-spacing:.06em}
.tun .dol{display:flex;gap:12px;align-items:center;justify-content:flex-end;font:17px 'PT Sans Narrow';color:var(--t2)}
@media(max-width:1000px){.tun .mst{grid-template-columns:repeat(4,1fr)}}@media(max-width:700px){.tun .mst{grid-template-columns:repeat(2,1fr)}.tun .st3{grid-template-columns:1fr}.tun .stk{min-height:0}.tun .ntr1{grid-template-columns:1fr}.tun .nah{height:190px}}@media(max-height:520px){.tun .nah{height:150px}.tun .mst button{height:46px}}
`;
export interface TunSt {
  slot: string;
  /** který stupeň je na obrázku */ n: number;
  /** co hráč zkouší na barvách; bez záznamu platí, co na vlaku je */ vz: Partial<Record<Vzhl, string>>;
  /** co se naposledy zkoušelo, tam se dívá obrázek */ posl: Vzhl;
  /** právě namontováno */ nove?: boolean;
}
export const tunSt = (a: Auto, slot = 'stroj'): TunSt => ({ slot, n: Math.min(SLOT[slot].L.length, stupen(a.up, slot) + 1), vz: {}, posl: 'b' });
/** Kam se kamera dívá, aby bylo vybrané místo vidět. */
const ZAB: Record<string, Zaber> = {
  pluh: 'celo',
  svetla: 'celo',
  korba: 'zad',
  skrys: 'zad',
  kamna: 'vuz',
  odpr: 'vuz',
  osv: 'vuz',
  nadrz: 'lok',
  stroj: 'lok'
};
/** Vlak na obrázku: s vybraným stupněm místo toho, co na něm je. */
const sNahledem = (a: Auto, s: SlotD, n: number) => {
  const up = upV(a).filter(u => !s.L.some(d => d.id === u));
  return [...up, ...s.L.slice(0, n).map(d => d.id)];
};
const obr = (a: Auto, up: string[], zb: Zaber, mat: THREE.Material) => {
  const w = Math.min(1100, innerWidth - 40),
    h = Math.min(312, innerHeight * 0.36),
    k = Math.min(1.6, devicePixelRatio || 1) * (w < 700 ? 1.2 : 1);
  return fotoVylep({ t: a.t, st: Math.max(60, a.st), up, vag: a.vag }, mat, zb, [Math.round(w * k), Math.round(h * k)]);
};
const puntiky = (n: number, z: number) =>
  `<span class="pt">${Array.from({ length: z }, (_, i) => `<i class="${i < n ? 'm' : ''}"></i>`).join('')}</span>`;
const mat1 = (L: [string, number][]) =>
  L.map(([i, n]) => {
    const m = poRuce(i);
    return `<span class="${m < n ? 'z' : ''}" ${T(it(i).cs, 'Bere se z batohu, skladu i z aut.', [
      ['třeba', n],
      ['máš', m]
    ])}>${im(i)}${m < n ? m + '/' : ''}${n}</span>`;
  }).join('');
/** Záložka Výbava: místa na vlaku a stupně vybraného místa. */
export function htmlVybava(a: Auto, q: TunSt, mat: THREE.Material): string {
  const L = slotyPro(a.t),
    s = SLOT[q.slot],
    ma = stupen(a.up, s.id),
    tady = nejdeDilna(a),
    v = s.L[q.n - 1];
  return `<div class="tun"><div class="nah ${q.nove ? 'nove' : ''}"><img src="${obr(a, sNahledem(a, s, q.n), ZAB[s.id] || 'lok', mat)}" alt=""><em>${ic(s.ic)}${v.cs}</em>${q.n > ma ? '<u>takhle bude vypadat</u>' : ''}</div>
  <div class="mst">${L.map(x => {
    const n = stupen(a.up, x.id);
    return `<button data-ms="${x.id}" class="${x.id === s.id ? 'on' : ''}" ${T(x.cs, n ? x.L[n - 1].cs + '. ' + x.L[n - 1].t : 'Zatím nic.', x.L[n] ? [['další', x.L[n].cs]] : [])}>${ic(x.ic)}<b>${x.cs}</b>${puntiky(n, x.L.length)}</button>`;
  }).join('')}</div>
  ${tady ? `<div class="nx">${tady}.</div>` : ''}
  <div class="st3">${s.L.map((d, i) => {
    const n = i + 1,
      c = cenaSt(a, d),
      dalsi = n === ma + 1,
      ne = dalsi ? nejdeSt(a, s.id) : '';
    return `<div class="stk ${n <= ma ? 'ma' : ''} ${n === q.n ? 'on' : ''}" data-nh="${n}"><h4><s>${n}</s>${d.cs}</h4><p>${d.t}</p>${
      n <= ma
        ? `<span class="hot">${ic('check')}Je na vlaku</span>`
        : `<div class="cn"><span class="k ${S.rub < c.rub ? 'z' : ''}">${cz(c.rub)} ₽</span>${mat1(c.c)}</div>${
            dalsi
              ? `<button class="bt" data-mon ${ne ? 'disabled' : ''} ${T('Namontovat', ne ? ne + '.' : 'Udělají to v depu, počkáš na to.', [['zabere', c.h + ' h']])}>${ic('wrench')}${ne && !tady ? ne : `Namontovat, ${c.h} h`}</button>`
              : `<p>Napřed ${s.L[ma].cs.toLowerCase()}.</p>`
          }`
    }</div>`;
  }).join('')}</div></div>`;
}
const POH: Record<Vzhl, Zaber> = { b: 'lok', p: 'lok', v: 'vuz', c: 'oz' };
/** Kolik stojí všechno, co je na barvách rozvybírané. */
export const cenaZmen = (a: Auto, q: TunSt) =>
  (Object.entries(q.vz) as [Vzhl, string][]).reduce((s, [k, id]) => s + (vzhled(a.up, k) === id ? 0 : cenaVzhl(a, k, id)), 0);
export const jsouZmeny = (a: Auto, q: TunSt) => (Object.entries(q.vz) as [Vzhl, string][]).some(([k, id]) => vzhled(a.up, k) !== id);
/** Záložka Nátěr: lak, pruh, vzor, ozdoba a jméno na boku. */
export function htmlNater(a: Auto, q: TunSt, mat: THREE.Material): string {
  let up = a.up;
  for (const [k, id] of Object.entries(q.vz) as [Vzhl, string][]) up = sVzhledem(up, k, id);
  const c = cenaZmen(a, q),
    zm = jsouZmeny(a, q),
    tady = nejdeDilna(a),
    malo = S.rub < c;
  return `<div class="tun"><div class="nah ${q.nove ? 'nove' : ''}"><img src="${obr(a, upV({ ...a, up }), POH[q.posl], mat)}" alt="">${zm ? '<u>takhle bude vypadat</u>' : ''}</div>
  <div class="ntr1">${(['b', 'p', 'v', 'c'] as Vzhl[])
    .map(k => {
      const V = VZHLED[k],
        je = q.vz[k] ?? vzhled(a.up, k);
      return `<h4>${V.cs}</h4><div class="rd">${[{ id: '', cs: V.zadny, b: undefined, cena: 0 }, ...V.L]
        .map(
          x =>
            `<button data-vz="${k}:${x.id}" class="${x.b ? 'f' : ''} ${x.id === je ? 'on' : ''}" ${x.b ? `style="background:${x.b}"` : ''} ${T(x.cs, vzhled(a.up, k) === x.id ? 'Tohle na vlaku je.' : '', vzhled(a.up, k) === x.id ? [] : [['stojí', cz(cenaVzhl(a, k, x.id)) + ' ₽']])}>${x.b ? '' : x.cs}</button>`
        )
        .join('')}</div>`;
    })
    .join(
      ''
    )}<h4>Jméno na boku</h4><div class="rd"><input maxlength="14" value="${(a.jm || '').replace(/["<&]/g, '')}" placeholder="Bez jména" aria-label="Jméno vlaku"><span class="az">${azbuka(a.jm || '')}</span></div></div>
  <div class="dol">${tady ? `<span class="nx">${tady}.</span>` : zm ? '' : 'Vyber barvu a hned uvidíš, jak bude vypadat.'}${
    zm
      ? `<button class="bt g" data-zpet>Nechat, jak je</button><button class="bt" data-natri ${tady || malo ? 'disabled' : ''} ${T('Nalakovat', malo ? 'Málo rublů.' : 'Lak i ozdoby platí pro celý vlak.')}>${ic('barva')}Nalakovat ${c ? cz(c) + ' ₽' : 'zadarmo'}</button>`
      : ''
  }</div></div>`;
}
export const jeSlot = (id?: string) => !!id && !!SLOT[id];
