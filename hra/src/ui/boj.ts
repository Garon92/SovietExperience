// Obrazovka boje: soupeři a jejich stav, parťáci, zbraně se zásobníky, míření, schopnosti, věci a klávesy.
import type { Ui } from './ui';
import { metru as metruK, type Unit } from '../game/units';
import { prepniSam, samNe } from '../game/samo';
import { KRYT, neustoupi, Part, KAM, SKILL } from '../game/combat';
import { FX, Fx, RADY, TRIK, TRIKY, UMI_ZBRAN } from '../data/boj';
import { ROZKAZY, dalsiRozkaz, nastavRozkaz, rozkaz, type Rozkaz } from '../game/rozkazy';
import { S, it, has, maxAp, weapon, dnes, stranka } from '../core/state';
import { el, ic, im, obr, por, small, porFoe, imK, vh } from './kit';
import { audio } from '../audio/audio';
import { sklon, volby } from '../core/volby';
export const BOJCSS = `
.fo{gap:7px}.fc{position:relative;padding:5px 7px 5px 9px;border-radius:5px;background:linear-gradient(90deg,#0b0b0800,#0b0b08d8 40%);text-align:right}.fc:hover{background:linear-gradient(90deg,#1d1b1400,#2a261be8 40%)}.fc.cil{box-shadow:inset 0 0 0 1px #ffcf7a99}
.fc .fi{width:186px}.fc .fn{font:14px 'Russo One';color:var(--t1);text-shadow:0 1px 3px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.fc.elt .fn{color:#e0a0ff}.fc.sef .fn{color:var(--zar);font-size:16px}.fc .hp{width:100%;height:15px;margin-top:3px}.fc .hp span{font-size:11px;line-height:13px}
.mor{height:4px;margin-top:2px;background:var(--p2);box-shadow:0 0 0 1px #0008}.mor i{display:block;height:100%;background:linear-gradient(90deg,#6a4a9a,#c79aff)}
.fxr{display:flex;gap:4px;justify-content:flex-end;margin-top:3px;min-height:0;font-size:15px;flex-wrap:wrap}.fxr span{display:flex;align-items:center;gap:2px;height:20px;padding:0 5px;border-radius:9px;background:#0b0b08e0;box-shadow:inset 0 0 0 1px #0008;font:12px 'Russo One'}.fxr svg{font-size:14px}.fxr .rd2{background:#5a1c14;color:var(--t1)}.fxr .sl2{background:var(--p4);color:var(--dobre)}.fxr .pl2{background:#7a1c10;color:var(--t0);animation:pul 1s infinite}
.fc .pc{min-width:60px;line-height:1.05}.fc .pc small{display:block;font:13px 'PT Mono';color:#b3a67f}.fc .pc.lo{color:var(--zle)}.fc .pc.hi{color:var(--dobre)}
.mt2{position:absolute;left:10px;top:calc(118px + var(--st));display:flex;flex-direction:column;gap:6px}.mt2>div{display:flex;gap:7px;align-items:center;padding:4px 8px 4px 5px;border-radius:5px;background:#0b0b08cc}.mt2 .por{width:40px;height:40px;border-radius:50%}.mt2 b{font:13px 'Russo One';color:var(--t1);font-weight:400}.mt2 .hp{width:104px;height:12px}.mt2 .hp i{background:linear-gradient(#8fae4a,#4d6a1e)}.mt2 .dn2{filter:grayscale(1) brightness(.7)}
.cbb{align-items:stretch}.cbx{min-height:82px}.sl .n.red,.n.red{color:var(--zle)}.sl .zsk{position:absolute;right:4px;top:4px;display:flex;align-items:center;gap:1px;font:12px 'PT Mono';color:var(--zle);text-shadow:0 1px 2px #000}.sl .zsk .i{width:10px;height:10px}.sl .ot{position:absolute;left:3px;right:3px;bottom:0;height:3px;background:#0008}.sl .ot i{display:block;height:100%;background:#c9963a}.sl .ot i.zl{background:#d8502e}
.prt{gap:5px}.prt .ib{width:54px;height:62px;display:flex;flex-direction:column;gap:1px;align-items:center;justify-content:center;font-size:24px}.prt .ib small{position:static;font:12px 'Russo One';color:var(--t2)}.prt .ib.sl3{box-shadow:inset 0 0 0 2px #8fae4a}
.ub{position:relative;width:62px;height:62px;border-radius:4px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:25px;color:var(--zar2);background:linear-gradient(#ffffff10,#0004),var(--p3);box-shadow:inset 0 0 0 1px var(--l3),0 2px 6px #0009}.ub em{font:normal 11px 'PT Sans Narrow';color:var(--t2);white-space:nowrap;max-width:60px;overflow:hidden;text-overflow:ellipsis}.ub b{position:absolute;right:3px;top:2px;font:12px 'Russo One';font-weight:400;color:var(--t1)}.ub i{position:absolute;left:4px;top:2px;font:normal 11px 'Russo One';color:var(--t3)}.ub:hover:not(.off){background:#4c4538;color:var(--t0)}.ub.off{opacity:.42}.ub.cls{color:var(--t1);box-shadow:inset 0 0 0 2px #b8892e,0 2px 6px #0009}.ub.rad{color:#ffb79a;box-shadow:inset 0 0 0 2px #a3452e,0 2px 6px #0009}
.ubs{display:flex;gap:6px;flex-wrap:wrap;max-width:min(560px,60vw)}.cbx .it.s{width:62px;height:62px}.cbx .it.s.sel{outline:3px solid #ffb35a}
.apx{max-width:none;flex-direction:column;align-items:center;gap:5px;flex-wrap:nowrap}.apx>div{display:flex;gap:4px;flex-wrap:wrap;max-width:118px;justify-content:center}.apx b{font:22px 'Russo One';font-weight:400;color:var(--zar2)}
.fm .fxm{display:flex;justify-content:center;gap:2px;font-size:15px;filter:drop-shadow(0 1px 2px #000);margin-top:3px}.fm .fxm:empty{display:none}.fm .slys{display:none}.fm.tma>b,.fm.tma>i,.fm.tma>.fxm{display:none}.fm.tma .slys{display:block;font-size:26px;color:#ff8a6a;filter:drop-shadow(0 0 5px #000);animation:slys 1.6s ease-in-out infinite}.fm.tma .slys b{font-size:15px;color:#ffb99a}@keyframes slys{50%{opacity:.45;transform:scale(.9)}}.fc.nevid{opacity:.72}.fc.nevid .pc{color:#ff8a6a}#ui.boj .ptr[data-k=skull] i{cursor:pointer}
.mt2 .roz{gap:4px;padding:4px;align-self:flex-start}.roz button{width:38px;height:34px;border-radius:3px;display:grid;place-items:center;font-size:20px;color:var(--t2);background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2)}.roz button:hover{color:var(--t1)}.roz button.on{color:#211a0c;background:linear-gradient(#e0b45c,#b9853a);box-shadow:inset 0 0 0 1px #ffe0a0}
.roz.pop{display:flex;gap:6px;flex-wrap:wrap}.roz.pop button{width:auto;height:36px;padding:0 12px;display:flex;gap:7px;align-items:center;font:14px 'Russo One'}.roz.pop button svg{font-size:18px}
.fxr .tr2{color:var(--t2);background:var(--p3)}.fxr .tr2.on{color:#211a0c;background:#e0b45c}
.trn{display:flex;align-items:center}.trn .shr{width:32px;height:32px;font-size:18px;margin:-3px -12px -3px 12px;letter-spacing:0}.trn small{font:14px 'PT Mono';letter-spacing:0;margin-left:9px;opacity:.75}
#ui.miri #cb .haz{display:block}.haz{display:none;position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);padding:6px 16px;white-space:nowrap;border-radius:3px;font:16px 'PT Mono';background:#0b0b08e6;color:var(--zar2);box-shadow:0 0 0 1px #c9963a}
/* při míření má být vidět ulice: na malé obrazovce zůstane z lišty jen to, co se hází, a jak to zrušit */
#cb .zrh{display:none}@media(max-width:760px),(max-height:560px){#ui.miri #cb .zrh{display:flex;min-height:50px}#ui.miri .cbb>.cbx:has(.wp),#ui.miri .apx,#ui.miri .cbb .ub,#ui.miri .cbb .ubs .it:not(.sel),#ui.miri .kon .bt:not(.zrh){display:none}#ui.miri .cbb{flex-wrap:nowrap}#ui.miri .haz{white-space:normal;width:max-content;max-width:92vw;text-align:center}}
@media(max-width:560px){.trn{z-index:1}.trn small{display:none}}
@media(max-width:900px){.fc .fi{width:120px}.ub{width:50px;height:50px;font-size:20px}.prt .ib{width:44px;height:50px}.cbb{flex-wrap:wrap}.cbx{min-height:0}}
/* telefon: parta jsou jen tváře a zdraví, rozkazy vedle nich, soupeři naproti a lišta co nejnižší. Nic neleží přes nic */
@media(max-width:760px),(max-height:520px){.trn{left:auto;right:8px;top:calc(10px + var(--st));letter-spacing:.03em;padding-left:12px}.trn .shr{margin-left:7px}.fo{top:calc(78px + var(--st))}.mt2{left:8px;top:calc(82px + var(--st));display:grid;grid-auto-flow:column;grid-template-rows:repeat(6,auto);gap:4px;justify-content:start}.mt2>div:not(.roz){flex-direction:column;gap:3px;padding:3px 4px 5px}.mt2 .por{width:34px;height:34px}.mt2 b,.mt2 .hp span{display:none}.mt2 .hp{width:36px;height:6px}.mt2 .roz{grid-column:1;grid-row:1/-1;flex-direction:column}.roz button{width:36px;height:32px;font-size:18px}.cbb{gap:4px}.kon .bt{min-height:46px!important;padding-left:12px;padding-right:12px}.sl{width:52px;height:52px}.cbx .it.s{width:50px;height:50px}.apx i{width:10px;height:10px}.apx>div{max-width:84px;gap:3px 4px}}
@media(max-width:400px){.trn{font-size:11px;letter-spacing:0;padding-left:9px;padding-right:14px}.trn .shr{width:30px;height:30px;margin-left:4px}.ub,.cbx .it.s{width:46px;height:46px}.ubs{max-width:calc(var(--vw)*66)}.apx>div{max-width:64px}.fc{gap:5px;padding-left:5px}.fc .fi{width:104px}.fc .pc{min-width:50px;font-size:16px}.fc .por{width:36px;height:36px}.kon .bt{padding-left:8px;padding-right:8px;font-size:13px}}
@media(max-height:520px) and (min-width:620px){.trn{left:232px;right:auto}.trn small{margin-left:7px;font-size:13px}.fo{top:calc(8px + var(--st))}.mt2{top:calc(96px + var(--st));grid-auto-flow:row;grid-template-rows:none;grid-template-columns:repeat(5,auto)}.mt2 .roz{grid-column:1/-1;grid-row:auto;flex-direction:row}.fc{padding-top:3px;padding-bottom:3px}.fc .por{width:36px;height:36px}.fxr{margin-top:2px}.ub,.cbx .it.s,.sl{width:46px;height:46px}.prt .ib{width:40px;height:46px;font-size:20px}.cbx{padding:4px 5px;min-height:0}.ubs{gap:4px}.apx b{font-size:18px}.apx i{width:8px;height:8px}.apx>div{max-width:60px}.cbb{padding-bottom:calc(4px + var(--sb))}.kon .bt{min-height:42px!important}}
@media(max-height:520px) and (max-width:800px){.trn small{display:none}}
@media(max-height:520px) and (max-width:700px){.trn{font-size:11px;letter-spacing:0;padding-left:9px}.fc{gap:5px}.fc .fi{width:96px}.fc .pc{min-width:48px;font-size:16px}}
`;
const CASTI: [Part, string][] = [
  ['hlava', 'head'],
  ['telo', 'body'],
  ['ruce', 'fist'],
  ['nohy', 'leg']
];
const T = (h: string, p = '', r = '', k = '') => `data-tip="${[h, p, r, k].join('|').replace(/"/g, '&quot;')}"`;
/** Parťák, který poslouchá; rozložený kulomet ne. */
const muzeRozkaz = (u: Unit) => !!u.crew && !(u as any).kulomet;
/** Rozkazy vedle sebe. Zapnutý platí pořád, i v dalších bojích. */
export const prepinacRozkazu = (popis = false) =>
  `<div class="roz ${popis ? 'pop' : ''}">${ROZKAZY.map(
    r =>
      `<button class="${rozkaz() === r.id ? 'on' : ''}" data-a="rz:${r.id}" ${T(r.cs, r.t, '', popis ? '' : 'T: další rozkaz. Platí, dokud ho nezměníš.')}>${ic(r.ic)}${popis ? r.cs : ''}</button>`
  ).join('')}</div>`;
/** Co soupeř chystá na příští tah a jak se tomu vyhnout. */
const CHYSTA: Record<string, [string, string, string]> = {
  hod: ['granat', 'Bude házet', 'Uhni z červeného kruhu.'],
  mir: ['target', 'Míří', 'Schovej se mu z dohledu.'],
  skok: ['wolf', 'Skočí', 'Odejdi z červeného kruhu. Když tě mine, zůstane ležet.'],
  zare: ['tv', 'Oslní tě', 'Schovej se mu z dohledu, nebo ho trefi do hlavy.'],
  buseni: ['wrench', 'Svolá sousedy', 'Trefi ho do rukou nebo ho dostaň dřív, než dobuší.']
};
/** Účinky, řád a slabina jako malé štítky. */
const stitky = (ui: Ui, u: Unit) => {
  const F = ui.G.F!,
    o: string[] = [];
  if (u.plan) {
    const [i, h, p] = CHYSTA[u.plan.t],
      na = u.plan.na && u.plan.na !== ui.G.me ? u.plan.na.name.split(' ')[0] : '';
    o.push(
      `<span class="pl2" ${na ? T('Míří na: ' + na, 'Dokud na něj vidí, zasáhne právě toho, na koho vede červená čára.') : T(h, p)}>${ic(i)}</span>`
    );
  }
  const tr = TRIK[u.foe!.id];
  if (tr && !(tr === 'nabiji' && u.bez))
    o.push(
      `<span class="tr2 ${F.oslnen(u) || (tr === 'nabiji' && u.ran === 0) ? 'on' : ''}" ${T(TRIKY[tr].cs, TRIKY[tr].t, tr === 'nabiji' ? (u.ran === 0 ? 'příští tah=přebíjí' : 'do přebití=' + (u.ran ?? 5)) : '')}>${ic(TRIKY[tr].ic)}${tr === 'nabiji' ? (u.ran ?? 5) : ''}</span>`
    );
  if (u.lup) o.push(`<span class="pl2" ${T('Má tvoje věci', `Sebral ti: ${it(u.lup).cs}. Než uteče, dostaň ho.`)}>${ic('bag')}</span>`);
  if (F.zady(u)) o.push(`<span style="color:var(--dobre)" ${T('Je k tobě zády', 'Rána sedne líp a bolí o čtvrtinu víc.')}>${ic('eye')}</span>`);
  if (u.rad && (u.zn || S.a.roz >= 6)) o.push(`<span class="rd2" ${T(RADY[u.rad].cs, RADY[u.rad].t)}>${ic(RADY[u.rad].ic)}</span>`);
  for (const [k, n] of Object.entries(u.fx) as [Fx, number][])
    o.push(`<span style="color:${FX[k].col}" ${T(FX[k].cs, FX[k].t, 'ještě kol=' + n)}>${ic(FX[k].ic)}${n}</span>`);
  if (u.slow) o.push(`<span style="color:var(--t1)" ${T('Vleče se', 'Má o tři akce míň.')}>${ic('leg')}${u.slow}</span>`);
  if (u.bez) o.push(`<span style="color:var(--zar2)" ${T('Bez zbraně', 'Mlátí jen rukama a nemá čím střílet.')}>${ic('fist')}</span>`);
  if (u.uteka) o.push(`<span style="color:#e0b0ff" ${T('Utíká', 'Má dost.')}>${ic('flee')}</span>`);
  if (F.cover(u))
    o.push(
      `<span style="color:var(--chlad)" ${T('Je krytý', F.skrzKryt() ? `Je v krytu. ${it(weapon()!).cs} ho ignoruje.` : `Výstřel má o ${KRYT} % menší šanci.`)}>${ic('shield')}</span>`
    );
  if (F.zeSlabina(u)) {
    const s = F.slabina(u);
    if (s)
      o.push(
        `<span class="sl2" ${T('Slabé místo', 'Rána sem bolí o třetinu víc.', 'kam=' + KAM[s][2])}>${ic(CASTI.find(c => c[0] === s)![1])}</span>`
      );
  }
  return o.join('');
};
export const rychle = () =>
  S.inv.filter(s => {
    const d = it(s);
    return d.hod || ['obvaz', 'lekarnicka', 'zelenka', 'vodka', 'adrenalin', 'morfium', 'dlaha', 'prasky'].includes(s.i);
  });
/** Co hozená věc udělá soupeři, na kterého dopadne: jak velká rána, nebo značka účinku. Na koho nepůsobí, tomu pomlčka. */
const hodUdela = (F: NonNullable<Ui['G']['F']>, u: Unit): string => {
  const r = F.ranaHodu(u),
    h = it(F.hazi!).hod;
  if (r) return `${r[0]}–${r[1]}`;
  if (h === 'kour') return ic('smoke');
  if (u.foe!.stroj || (h === 'plyn' && u.a.look.face === 'gp5')) return '–';
  return ic(FX[h === 'plyn' ? 'spi' : 'oslepen'].ic);
};
/** Kdo najede na „Zhasni“, tomu se ukáže, do které lampy půjde kulka. */
let naLampe = 0;
const ukazLampu = (ui: Ui) => {
  if (ui.cb.dataset.lampa) return;
  ui.cb.dataset.lampa = '1';
  ui.cb.addEventListener('pointerover', e => {
    if (!(e.target as HTMLElement).closest?.('[data-a="u:lampa"]') || performance.now() - naLampe < 1200) return;
    naLampe = performance.now();
    ui.G.F?.ukazLampu();
  });
};
/** Kdo je zrovna cíl: když se změní, jeho karta se v dlouhém seznamu ukáže sama. */
let cilem: Unit | null = null;
/** Soupeři a parťáci končí nad lištou, ať je vysoká jakkoliv. Kdo se nevejde, k tomu se dá dojet prstem nebo kolečkem. */
function nadListu(ui: Ui, posun: number[], cil: Unit | null) {
  const lista = [...ui.cb.querySelectorAll('.cbb>*')].map(obr).filter(r => r.height > 0);
  ui.cb.querySelectorAll<HTMLElement>('.fo,.mt2').forEach((e, i) => {
    e.classList.remove('rol');
    e.style.maxHeight = '';
    const b = obr(e),
      dno = Math.min(vh(), ...lista.filter(r => r.right > b.left && r.left < b.right).map(r => r.top)) - 6;
    if (!b.height || b.bottom <= dno) return;
    e.classList.add('rol');
    e.style.maxHeight = Math.max(60, dno - b.top) + 'px';
    e.scrollTop = posun[i] || 0;
    const k = cil !== cilem && e.querySelector<HTMLElement>('.cil');
    if (k) e.scrollTop = Math.min(Math.max(e.scrollTop, k.offsetTop + k.offsetHeight - e.clientHeight), k.offsetTop);
  });
  cilem = cil;
}
/** Otočený telefon má lištu jinak vysokou. */
const hlidejOtoceni = (ui: Ui) => {
  if (ui.cb.dataset.otoceni) return;
  ui.cb.dataset.otoceni = '1';
  addEventListener('resize', () => requestAnimationFrame(() => ui.G.F && ui.cb.classList.contains('on') && ui.combat(true)));
};
/** Všechno rychlé, nebo jen to, co se vejde do řádku. */
let vic = false;
export function boj(ui: Ui, on: boolean) {
  const G = ui.G,
    F = G.F;
  ui.cb.className = on ? 'on' : '';
  ui.root.classList.toggle('boj', on);
  for (const k of ['bar', 'gl', 'dum']) ui.R[k].style.display = on ? 'none' : '';
  (ui.root.querySelector('.tr') as HTMLElement).style.display = on ? 'none' : '';
  ui.dirty = true;
  ui.tS = 0;
  ui.root.classList.toggle('miri', !!(on && F?.hazi));
  if (!on || !F) {
    for (const e of ui.fms.values()) e.remove();
    ui.fms.clear();
    ui.cb.innerHTML = '';
    return;
  }
  ukazLampu(ui);
  hlidejOtoceni(ui);
  const posun = [...ui.cb.querySelectorAll('.fo,.mt2')].map(e => e.scrollTop);
  F.nabij();
  const sk = SKILL[S.cls] || SKILL.hornik,
    vse = rychle(),
    vejde = small() ? 3 : 6,
    quick = vic || vse.length <= vejde ? vse : vse.slice(0, vejde - 1),
    ap = F.ap,
    M = Math.max(maxAp(), Math.ceil(ap)),
    can = F.my && !F.busy,
    flNe = !F.canFlee() ? (G.floor ? 'nejsi u dveří ani u schodů' : 'jsou moc blízko') : F.my && F.ap < 2 ? 'chybí akce' : '',
    umi = F.my ? F.umi() : [],
    cil = F.terc(),
    slab = cil && F.zeSlabina(cil) ? F.slabina(cil) : null;
  const zbran = (s: 'zbran' | 'zbran2', i: number) => {
    const w = S.eq[s],
      d = w && it(w),
      zas = d?.ammo ? has(S.inv, d.ammo) : 0,
      // nabito v zbrani / u sebe, stejně jako mimo boj
      n = d?.mag ? `${F.nabito(w!)}/${zas}` : '',
      // tolik, kolik rána opravdu stojí: silnému je palice lehčí a bez nábojů zbývá jen pěst
      [stoji, pest] = F.cena(w);
    return `<div class="sl q${w?.q || 0} ${S.hold === s ? 'on' : ''}" data-a="w${i + 1}">${w ? imK(w) : `<div class="g">${ic('fist')}</div>`}<span class="k">${w && pest ? ic('fist') : ''}${stoji}</span>${d?.ammo ? `<span class="n ${(d.mag ? F.nabito(w!) : zas) ? '' : 'red'}">${n || zas}</span>` : ''}${w && F.selze(w) >= 5 ? `<span class="zsk">${ic('zamek')}${F.selze(w)} %</span>` : ''}${w?.o ? `<span class="ot"><i class="${w.o > 55 ? 'zl' : ''}" style="width:${100 - w.o}%"></i></span>` : ''}</div>`;
  };
  // s granátem v ruce se neměří šance ani kam se míří: rovnou je vidět, co udělá tomu, na koho dopadne
  const zas = (u: Unit): [text: string, pod: string, trida: string] => {
    if (!F.my) return ['', '', ''];
    if (F.hazi) return F.dohodi(u.x, u.z) ? [hodUdela(F, u), metru(u), 'hi'] : ['–', metru(u), 'lo'];
    const c = F.chance(u),
      [a, b] = c ? F.odhad(u) : [0, 0];
    return [c ? c + ' %' : '–', c ? `${a}–${b}` : metru(u), c >= 75 ? 'hi' : c < 40 ? 'lo' : ''];
  };
  const metru = (u: Unit) => metruK(u, G.me) + ' m';
  const karta = (u: Unit, i: number) => {
    const [c, pod, tr] = zas(u);
    return `<button class="fc ${F.tgt === u ? 'act' : ''} ${u.vis ? '' : 'nevid'} ${cil === u ? 'cil' : ''} ${u.foe!.boss ? 'sef' : u.elite ? 'elt' : ''}" data-a="f:${i}">${por(porFoe(u.foe!, u.a.look), true)}<div class="fi"><div class="fn">${u.name || u.foe!.cs}</div><div class="hp"><i style="width:${(u.hp / u.max) * 100}%"></i><span>${Math.max(0, Math.ceil(u.hp))}</span></div>${neustoupi(u) ? '' : `<div class="mor" ${T('Morálka', 'Když spadne, uteče nebo se vzdá.', 'teď=' + Math.max(0, Math.round(u.mor)))}><i style="width:${Math.max(0, u.mor)}%"></i></div>`}<div class="fxr">${stitky(ui, u)}</div></div><div class="pc ${tr}">${!u.vis ? ic('ear') : c}${!u.vis ? `<small>${metru(u)}</small>` : pod ? `<small>${pod}</small>` : ''}</div></button>`;
  };
  ui.setHtml(
    ui.cb,
    `<div class="trn ${F.my ? 'pp' : 'dk'}" style="${F.my ? '' : 'color:var(--zle)'}">${F.my ? 'TVŮJ TAH' : 'NEPŘÍTEL'}<small>${F.round}. kolo</small><button class="ib shr ${sklon() ? 'on' : ''}" data-a="shora">${ic('druzice')}</button></div>
    <div class="mt2">${[...F.mates, ...F.down].map(u => `<div class="${F.down.includes(u) ? 'dn2' : ''}">${por(u.crew!.por, true)}<div><b>${u.name.split(' ')[0]}</b><div class="hp"><i style="width:${Math.max(0, (u.hp / u.max) * 100)}%"></i></div></div></div>`).join('')}${F.mates.some(muzeRozkaz) ? prepinacRozkazu() : ''}</div>
    <div class="fo">${F.foes.map(karta).join('')}</div>
    <div class="cbb"><div class="haz">${F.hazi ? `Kam to hodíš? ${F.dosahHodu(it(F.hazi)) > 10 ? 'Zasáhne celou místnost' : `Zasáhne do ${String(F.dosahHodu(it(F.hazi))).replace('.', ',')} m`}` : ''}</div><div class="cbx pl"><div class="wp">${zbran('zbran', 0)}${zbran('zbran2', 1)}</div><div class="prt">${CASTI.map(
      ([p, i]) =>
        `<button class="ib ${F.part === p ? 'on' : ''} ${slab === p ? 'sl3' : ''}" data-a="p:${p}">${ic(i)}<small>${cil && F.my && !F.hazi ? (F.chance(cil, p) || '–') + (F.chance(cil, p) ? '%' : '') : ''}</small></button>`
    ).join('')}</div></div>
    <div class="cbx pl"><div class="apx"><b>${Math.floor(ap * 10) / 10}</b><div>${Array.from({ length: M }, (_, i) => `<i class="${ap >= i + 1 ? 'f' : ap >= i + 0.5 ? 'h' : ''}"></i>`).join('')}</div></div><div class="ubs"><button class="ub cls ${F.cd || ap < sk.ap ? 'off' : ''}" data-a="skill">${ic(sk.ic)}<em>${sk.cs}</em><b>${F.cd ? '⏳' + F.cd : sk.ap}</b><i>3</i></button>${umi
      .map(
        (t, i) =>
          `<button class="ub ${t.ok ? '' : 'off'} ${['pozdrav', 'smeti', 'papir', 'boty', 'baterka'].includes(t.id) ? 'rad' : ''}" data-a="u:${t.id}" ${T(t.cs, t.t, t.ap ? 'stojí=' + t.ap + ' akce' : 'stojí=nic')}>${ic(t.ic)}<em>${t.cs}</em><b>${t.n || t.ap || ''}</b>${i < 6 ? `<i>${i + 4}</i>` : ''}</button>`
      )
      .join(
        ''
      )}${quick.map(s => `<div class="it s ${F.hazi === s ? 'sel' : ''}" data-a="q:${S.inv.indexOf(s)}" data-i="${s.i}" data-n="${s.n}" data-q="0">${imK(s)}<span class="n">${s.n}</span><span class="cak ${F.my && F.ap < F.cenaVeci(s) ? 'm' : ''}">${F.cenaVeci(s)}</span></div>`).join('')}${
      vse.length > vejde
        ? `<button class="ub" data-a="vic" ${T(
            vic ? 'Méně' : 'Další věci',
            vic
              ? 'Schová, co se nevejde.'
              : 'V batohu máš ještě: ' +
                  vse
                    .slice(vejde - 1)
                    .map(s => it(s).cs.toLowerCase())
                    .join(', ') +
                  '.'
          )}>${ic(vic ? 'x' : 'bag')}<em>${vic ? 'méně' : 'další'}</em><b>${vic ? '' : '+' + (vse.length - vejde + 1)}</b></button>`
        : ''
    }</div></div>
    <div class="cbx kon" style="padding:0">${
      F.hazi && F.my
        ? `<button class="bt zrh" data-a="zrh" ${T('Zrušit hod', 'Granát zůstane v ruce.', '', 'Esc')}>${ic('x')}Zrušit hod</button>`
        : ''
    }${
      F.sam
        ? `<button class="bt g" data-a="sam" style="min-height:76px;min-width:190px" ${T('Převzít boj', 'Od téhle chvíle zase rozhoduješ ty.', '', 'Nebo klikni kamkoli do boje.')}>${ic('hand')}Převzít boj</button>`
        : `<button class="bt g" data-a="end" ${can ? '' : 'disabled'} style="min-height:76px">${ic('end')}Konec tahu</button><button class="bt" data-a="flee" ${can && !flNe ? '' : 'disabled'} data-ne="${flNe}" style="min-height:76px">${ic('flee')}Utéct</button><button class="bt samo" data-a="sam" style="min-height:76px" ${T(
            'Bojovat samo',
            'Bije se tím, co držíš v ruce. Granáty ani léky neutratí, ani na Přísahu. Když jde do tuhého, vrátí ti velení.',
            samNe(F) ? 'teď ne=' + samNe(F) + '=-1' : '',
            'B: zapnout a vypnout.'
          )}>${ic('gears')}Samo</button>`
    }</div></div>`
  );
  // v pořadí, v jakém jsou na obrazovce: nejdřív parťáci, potom soupeři
  nadListu(ui, posun, cil);
  for (const [u, e] of ui.fms)
    if (!F.foes.includes(u)) {
      e.remove();
      ui.fms.delete(u);
    }
  for (const u of F.foes) {
    let e = ui.fms.get(u);
    if (!e) {
      e = el('<button class="fm"><b></b><i><s></s></i><div class="fxm"></div><span class="slys"></span></button>');
      e.addEventListener('click', ev => {
        ev.stopPropagation();
        if (F.sam) prepniSam(F, false);
        else if (F.my) void F.attack(u);
      });
      ui.mk.append(e);
      ui.fms.set(u, e);
    }
    ui.setHtml(e.children[0] as HTMLElement, zas(u)[0]);
    (e.querySelector('s') as HTMLElement).style.width = (u.hp / u.max) * 100 + '%';
    ui.setHtml(
      e.children[2] as HTMLElement,
      (Object.keys(u.fx) as Fx[]).map(k => `<span style="color:${FX[k].col}">${ic(FX[k].ic)}</span>`).join('') +
        (u.plan ? `<span style="color:#ff5a3a">${ic(CHYSTA[u.plan.t][0])}</span>` : '')
    );
  }
}
export function bojCmd(ui: Ui, a: string) {
  const F = ui.G.F;
  if (!F) return;
  // rozkaz parťákům se dá změnit kdykoliv, i když boj běží sám nebo je na tahu soupeř
  if (a.startsWith('rz:')) {
    const r = ROZKAZY.find(x => x.id === a.slice(3))!,
      m = F.mates.find(u => muzeRozkaz(u) && u.vis);
    nastavRozkaz(r.id as Rozkaz);
    audio.sfx('click');
    if (m) ui.G.ui.float(m.head, r.cs, '#ffe2b0');
    return ui.combat(true);
  }
  // kdo sáhne do boje, který běží sám, převezme velení
  if (a === 'sam' || F.sam) {
    audio.sfx('click');
    return prepniSam(F);
  }
  if (a === 'end') {
    audio.sfx('click');
    void F.done();
  } else if (a === 'vic') {
    vic = !vic;
    audio.sfx('click');
    ui.combat(true);
  } else if (a === 'zrh') {
    F.hazi = null;
    audio.sfx('click');
    ui.combat(true);
  } else if (a === 'flee') F.flee();
  else if (a === 'skill') void F.skill();
  else if (a.startsWith('u:')) void F.udelej(a.slice(2));
  else if (a.startsWith('p:')) {
    F.part = a.slice(2) as Part;
    audio.sfx('click');
    ui.combat(true);
  } else if (a.startsWith('f:')) {
    const u = F.foes[+a.slice(2)];
    if (u && F.my) void F.attack(u);
  } else if (a.startsWith('q:')) {
    const s = S.inv[+a.slice(2)];
    if (s) F.item(s);
  } else if ((a === 'w1' || a === 'w2') && F.my && !F.busy) {
    S.hold = a === 'w1' ? 'zbran' : 'zbran2';
    F.hazi = null;
    audio.sfx('clank', { vol: 0.4 });
    ui.G.dress();
    F.calc();
    ui.combat(true);
  }
}
/** Klávesy v boji. Vrátí, jestli klávesu použila. */
export function bojKlavesa(ui: Ui, k: string): boolean {
  const F = ui.G.F;
  if (!F) return false;
  if (F.sam && k !== 'b' && k !== 't') {
    // jakákoli klávesa boje vrátí velení hráči
    if (!/^[1-9rqu ]$|^(tab|enter|escape)$/.test(k)) return false;
    prepniSam(F, false);
    return true;
  }
  if (k === 'escape' && F.hazi) {
    F.hazi = null;
    ui.combat(true);
    return true;
  }
  if (k === '1' || k === '2') bojCmd(ui, 'w' + k);
  else if (k === '3') bojCmd(ui, 'skill');
  else if (k >= '4' && k <= '9') {
    const t = F.umi()[+k - 4];
    if (t) void F.udelej(t.id);
  } else if (k === 'r') void F.prebij();
  else if (k === 'q') bojCmd(ui, 'p:' + CASTI[(CASTI.findIndex(c => c[0] === F.part) + 1) % 4][0]);
  else if (k === 'tab') {
    if (F.foes.length) F.cil = F.foes[(F.foes.indexOf(F.terc()!) + 1) % F.foes.length];
    ui.combat(true);
  } else if (k === 'enter') {
    const u = F.terc();
    if (u) void F.attack(u);
  } else if (k === ' ') bojCmd(ui, 'end');
  else if (k === 'u') F.sam ? prepniSam(F, false) : F.flee();
  else if (k === 'b') bojCmd(ui, 'sam');
  else if (k === 't' && F.mates.some(muzeRozkaz)) {
    dalsiRozkaz();
    bojCmd(ui, 'rz:' + rozkaz());
  } else return false;
  return true;
}
export { weapon, dnes, stranka, UMI_ZBRAN };
