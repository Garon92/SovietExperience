// Okno Dílna. Vyrobit: místa vlevo, výrobky uprostřed, detail vpravo. Výbava: věc rozebraná na díly, suroviny pod ní, výsledek vpravo.
import { jasneHorsi, soupisKusu } from './porovnej';
import { hori, kdeCs, tady } from '../game/stanice';
import { ohen } from '../game/hrnec';
import { trva } from './cas';
import { ks } from '../core/rod';
import { odkudJe } from '../data/odkud';
import type { Ui } from './ui';
import { S, St, it, clamp, jeZam, has, hodCs, kg, maxKg, tihne, volneBonusy } from '../core/state';
import { Item, ITEMS, QN } from '../data/items';
import { ic, im, imK, itm, coUdela, potrva, stitky as udela } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { MISTA, Misto, RECEPTY, Recept, RECM, VENKU_BERE } from '../data/kraft';
import { dil4, dilyVeci, druhVeci, hodiSe, MISTDALSICH, puvodni, UPR } from '../data/dilna';
import { JM } from '../data/pojmenovane';
import { cisla, dvoj, prinos, VYZ, zmena } from './vycisli';
import { MOD, type Mod } from '../data/rules';
import { hodnota } from '../game/bonusy';
import * as D from '../game/dilna';
/** Jak dlouho práce potrvá a v kolik bude hotovo: „4 h, do 16:00“. */
const casPrace = (min: number) => {
  const dnu = Math.floor((S.t + min) / 1440) - Math.floor(S.t / 1440);
  return `${potrva(min)}, do ${hodCs(S.t + min)}${dnu ? (dnu > 1 ? ` za ${dnu} dny` : ' zítra') : ''}`;
};
export const DILCSS = `
.dw{width:min(1180px,calc(100vw - 60px));height:min(720px,calc(100vh - 110px));display:grid;grid-template-rows:auto 1fr;gap:10px}.dw .hl{display:flex;gap:8px;align-items:center}.dw .hl h2{margin-right:10px}.dw .te{display:grid;grid-template-columns:196px 1fr 306px;gap:12px;min-height:0}.dw .sl1{overflow:auto;display:flex;flex-direction:column;gap:5px}.dw .mi{display:grid;grid-template-columns:30px 1fr auto;gap:8px;align-items:center;padding:9px 10px;border-radius:4px;background:#14130ecc;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);font:400 15px 'Russo One';text-align:left}.dw .mi svg{font-size:26px;color:#c9a24a}.dw .mi small{font:14px 'PT Sans Narrow';color:#b3a67f;display:block}.dw .mi.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.dw .mi u{font:400 13px 'Russo One';text-decoration:none;background:#4b6b26;color:var(--t0);border-radius:9px;padding:1px 7px}.dw .mi:hover{filter:brightness(1.25)}
.dw .vrna{grid-column:1/-1;margin:8px 2px 0;font:400 15px 'Russo One';color:var(--t2)}.dw .vy{overflow:auto;scrollbar-gutter:stable;padding:10px;border-radius:4px;display:grid;grid-template-columns:repeat(auto-fill,minmax(98px,1fr));gap:8px;align-content:start}.dw .vr{position:relative;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 4px 6px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1)}.dw .vr .im{width:62px;height:62px}.dw .vr b{font:400 13px/1.05 'Russo One';text-align:center;min-height:27px;display:flex;align-items:center}.dw .vr.ne{background:var(--kar2);color:var(--t2)}.dw .vr.ne .im{filter:grayscale(.7) opacity(.62)}.dw .vr.ta .im{filter:brightness(0) opacity(.42)}.dw .vr.on{box-shadow:inset 0 0 0 2px var(--zar),0 0 16px #ffb45444}.dw .vr:hover{background:var(--p4)}.dw .vr .zm{position:absolute;right:5px;top:5px;font-size:18px;color:var(--zar)}.dw .vr .ks{position:absolute;left:6px;top:4px;font:400 14px 'Russo One';color:var(--zar)}
.dw .de{border-radius:4px;padding:14px 16px;display:flex;flex-direction:column;gap:8px;overflow:auto;background:#14130ee8;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1)}.dw .de .nz{display:grid;grid-template-columns:78px 1fr;gap:12px;align-items:center}.dw .de .nz .it{width:78px;height:78px}.dw .de .nz b{font:400 20px/1.1 'Russo One';color:var(--t1);display:block}.dw .de .nz small{font:15px 'PT Sans Narrow';color:#b3a67f}.dw .de .rs{display:grid;grid-template-columns:34px 1fr auto;gap:8px;align-items:center;font:16px 'PT Sans Narrow'}.dw .de .rs .it{width:34px;height:34px}.dw .de .rs i{font:400 15px 'Russo One';color:var(--dobre)}.dw .de .rs.ne i{color:var(--zle)}.dw .de .st{display:grid;grid-template-columns:1fr auto 52px;gap:8px;align-items:baseline;font:17px/1.15 'PT Sans Narrow';color:var(--t2);border-bottom:1px solid #ffffff14;padding-bottom:2px}.dw .de .st b{font:400 18px 'Russo One';color:var(--t1)}.dw .de .st i{font:400 15px 'Russo One';text-align:right}.dw .de .st i.ok{color:var(--dobre)}.dw .de .st i.no{color:var(--zle)}.dw .de .bt{width:100%;justify-content:center;min-height:42px}.dw .de .du{color:var(--zar);font:16px 'PT Sans Narrow';text-align:center}.dw .de .dol{margin:auto -16px -14px;padding:8px 16px 14px;position:sticky;bottom:-14px;background:var(--p1);box-shadow:0 -10px 12px -4px #15110b;display:grid;gap:8px}.dw .de .r2{display:grid;grid-template-columns:1fr 1fr;gap:7px}
.dw .ob{display:grid;grid-template-rows:1fr auto;gap:10px;min-height:0}.dw .vkr{position:relative;border-radius:4px;overflow:hidden;min-height:260px}.dw .vkr .vel{position:absolute;left:50%;top:50%;width:min(46%,300px);aspect-ratio:1;transform:translate(-50%,-50%);filter:drop-shadow(0 12px 12px #0006)}.dw .vkr .vel .im{width:100%;height:100%}.dw .vkr h3{position:absolute;left:18px;top:12px;font-size:24px;color:var(--t1)}.dw .vkr h3 small{display:block;font:15px 'PT Mono';color:#b6a67f}.dw .vkr svg.ca{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.dw .dl{position:absolute;display:flex;gap:9px;align-items:center;width:206px;padding:6px;border-radius:4px;background:#2a261be8;box-shadow:0 0 0 1px var(--l3),0 2px 8px #0005;text-align:left;color:var(--t1)}.dw .dl .it{width:48px;height:48px;flex:none}.dw .dl small{display:block;font:13px 'PT Mono';color:#b6a67f}.dw .dl b{font:400 16px/1.1 'Russo One';display:block}.dw .dl i{font:15px 'PT Sans Narrow';font-style:normal;color:var(--t2)}.dw .dl.on{box-shadow:0 0 0 2px var(--zar),0 0 16px #ffb45444}.dw .dl:hover{background:var(--p4)}
.dw .su{border-radius:4px;padding:8px 12px;max-height:214px;overflow:auto}.dw .su .mt{display:grid;grid-template-columns:42px 132px 1fr 52px;gap:8px;align-items:center;padding:3px 6px;border-radius:3px;width:100%;color:var(--t1);text-align:left}.dw .su .mt.zh{font:14px 'PT Mono';color:#b6a67f}.dw .su .mt.zh b{font:inherit;color:inherit}.dw .su .mt.zh i{font:inherit}.dw .su .mt .it{width:38px;height:38px}.dw .su .mt b{font:400 16px 'Russo One'}.dw .su .mt .zmn{display:flex;flex-wrap:wrap;gap:4px 6px}.dw .zmn.bon{display:flex;flex-wrap:wrap;gap:4px 6px;margin:2px 0}.dw .zmn em{font:15px var(--fu,'PT Sans Narrow');padding:1px 7px;border-radius:3px;background:#0d0d09;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);white-space:nowrap}.dw .zmn em b{font:400 14px 'Russo One'}.dw .zmn .ok b{color:#a6cf6a}.dw .zmn .no b{color:#ff8a6a}.dw .zmn .nc{background:none;box-shadow:none;padding:1px 0}.dw .su button.mt:hover{background:var(--kar2)}.dw .su .mt.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.dw .su .mt.ne .it,.dw .su .mt.ne>b{opacity:.5}.dw .su .mt.ne>i{color:#ff8a6a}.dw .su .mt i{font:400 14px 'Russo One';text-align:right}.dw .su .up{display:grid;grid-template-columns:34px 1fr auto;gap:9px;align-items:center;width:100%;padding:6px 8px;border-radius:3px;color:var(--t1);text-align:left}.dw .su .up svg{font-size:28px;color:var(--t2)}.dw .su .up b{font:400 16px 'Russo One';display:block}.dw .su .up small{font:15px 'PT Sans Narrow';color:var(--t2)}.dw .su .up:hover{background:var(--kar2)}.dw .su .up.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.dw .su .up.ne{opacity:.55}.dw .su .up em{font:15px 'PT Sans Narrow';color:var(--zle)}
.dw .vb{display:grid;grid-template-columns:44px 1fr;gap:8px;align-items:center;padding:4px 8px 4px 4px;border-radius:4px;background:#14130ecc;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);text-align:left}.dw .vb .it{width:44px;height:44px}.dw .vb b{font:400 14px/1.1 'Russo One'}.dw .vb .op{height:4px;border-radius:2px;background:#000a;margin-top:4px}.dw .vb .op i{display:block;height:100%;border-radius:2px}.dw .vb.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.dw .vb:hover{filter:brightness(1.25)}.dw .mo{display:flex;gap:7px}.dw .mo button{width:52px;height:52px;border-radius:4px;background:var(--p2);box-shadow:inset 0 0 0 1px var(--l2);color:var(--zar);font-size:28px;display:grid;place-items:center}.dw .mo button.vol{color:var(--t2)}.dw .mo button.za{opacity:.3}
.dw .hl input{margin-left:auto;width:230px;min-height:38px;padding:4px 12px;border-radius:4px;border:0;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:15px 'PT Mono'}.dw .de button.rs{width:100%;text-align:left;color:inherit;padding:1px 3px;border-radius:3px}.dw .de button.rs:hover{background:#ffffff12}.dw .de .rs.on{background:#ffffff1a}.dw .de .rs small{display:block;font:13px 'PT Mono';color:#d9a441}.dw .de .rs.po i{color:#d9a441}.dw .kd{display:grid;gap:3px;margin:-4px 0 2px;padding:6px 8px;background:#00000055;border-radius:3px}.dw .kd p,.dw .kd button{display:grid;grid-template-columns:18px 62px 1fr auto;gap:6px;align-items:start;font:15px/1.15 'PT Sans Narrow';color:var(--t2);text-align:left;margin:0}.dw .kd b{font:13px/1.3 'PT Mono';color:var(--t3)}.dw .kd svg{font-size:15px;color:#c9a24a;margin-top:1px}.dw .kd button{padding:3px 0;border-radius:3px}.dw .kd button:hover{background:var(--kar2);color:var(--t0)}.dw .r2.r1{grid-template-columns:1fr}.dw .r2 .prs{padding:0;background:none;box-shadow:none}.dw .r2 .prs button{flex:1;height:42px;padding:2px 4px;font-size:15px;line-height:1.05;color:var(--t1);background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3)}.dw .r2 .prs button:hover{background:#464032}.dw .vr small{font:12px 'PT Mono';color:var(--t2)}.dw .hrm{flex:none;justify-content:center;min-height:38px;font-size:14px;padding:4px 8px}.dw .hrm small{opacity:.7;font:13px 'PT Mono'}.dw .vb{position:relative}.dw .vb .nasv{position:absolute;right:6px;top:5px;font-size:14px;color:#c9a24a}.dw .vb .nasv.jin{color:var(--t3)}.dw .hrm i{display:block;font:14px 'PT Mono';font-style:normal;opacity:.85}.dw .bt.on{box-shadow:inset 0 0 0 2px #c9a24a;color:var(--t1)}
.dw .zdokn.nd{display:grid;grid-template-columns:1fr 46px;gap:8px}.dw .zdokn .bt{width:100%}.dw .zdokn .it{width:46px;height:42px;cursor:pointer;display:grid;place-items:center}.dw .zdokn .it:hover{filter:brightness(1.25)}.dw .zdokn .it.nic{color:var(--zar2);box-shadow:inset 0 0 0 2px var(--zar)}.dw .de .jkv{grid-template-columns:auto 1fr auto}.dw .de .jkv i{white-space:nowrap;margin-left:8px}
@media(max-width:560px){.dw .su .mt{grid-template-columns:38px minmax(0,1fr) minmax(0,1.1fr) 44px;gap:6px;padding:3px 2px}.dw .su .mt b{font-size:14px}.dw .dl{width:46%;gap:6px;padding:5px}.dw .dl .it{width:36px;height:36px}.dw .dl b{font-size:14px}.dw .dl small{font-size:12px}}@media(max-width:900px){.dw .te{grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;overflow:auto}.dw{width:calc(var(--vw)*100 - 44px);height:auto;max-height:calc(var(--vh)*100 - 50px)}.dw .hl{flex-wrap:wrap;padding-right:44px}.dw .hl input{flex:1 1 130px;width:0;margin-left:0}.dw .sl1{flex-direction:row;min-height:56px}.dw .mi{flex:none}.dw .vy{max-height:calc(var(--vh)*46)}.dw .de{overflow:visible}}
`;
/** Co hlavního se zdokonalením zlepší, do bubliny. */
const zlepsi = (a: any, b: any): [string, string][] =>
  [
    a.dmg && ['rána', `${a.dmg[0]}–${a.dmg[1]} → ${b.dmg[0]}–${b.dmg[1]}`],
    a.arm && ['ochrana', dvoj(a.arm, 1) + ' → ' + dvoj(b.arm, 1)],
    a.heat && ['teplo', dvoj(a.heat, 1) + ' → ' + dvoj(b.heat, 1) + '°'],
    a.cap && ['nosnost', a.cap + ' → ' + b.cap + ' kg']
  ].filter(Boolean) as [string, string][];
/** Čemu sednou díly, jedním slovem. */
const dalsiKus = (d: Item): string => {
  const k = druhVeci(d);
  return k === 'strel'
    ? 'zbraň na ' + ITEMS[d.ammo!].cs.toLowerCase()
    : k === 'blizko'
      ? 'zbraň nablízko, hlavní díl ' + ITEMS[puvodni(d)[0]].cs.toLowerCase()
      : k === 'zada'
        ? 'další batoh'
        : k === 'zelezo'
          ? 'další kus pancíře'
          : 'další kus na totéž místo';
};
/** Řádky „co věc umí“ a o kolik se změní. */
const radky = (a: any, b: any) =>
  cisla(a, b)
    .map(
      c =>
        `<div class="st" ${T(c.n[0].toUpperCase() + c.n.slice(1), VYZ[c.n])}><span>${c.n}</span><b>${c.x}</b><i class="${c.dl * c.dobre > 0 ? 'ok' : c.dl ? 'no' : ''}">${c.dl ? zmena(c) : ''}</i></div>`
    )
    .join('');
/** Jak je kus sešlý teď a po výměně: nový díl ho omladí a s tím se zvednou i ostatní čísla. */
const stavR = (s: St, n: St) => {
  const a = Math.round(s.o || 0),
    b = Math.round(n.o || 0);
  return a || b
    ? `<div class="st" ${T('Opotřebení', 'Sešlý kus dá menší ránu, míň chrání i hřeje. Do pětiny se nic neděje.')}><span>opotřebení</span><b>${b} %</b><i class="${b < a ? 'ok' : ''}">${b < a ? '−' + (a - b) : ''}</i></div>`
    : '';
};
/** Bonusy kusu z jakosti a z úprav: proč je zrovna tenhle lepší než jiný stejný. */
const bonusy = (s: St, d: any) => {
  const L = [...((d.mm || []) as [Mod, number][]), ...((s.m || []) as [Mod, number][])];
  return L.length
    ? `<div class="zmn bon">${L.map(([m, v]) => `<em class="${v > 0 ? 'ok' : 'no'}">${MOD[m][0]} <b>${hodnota(m, v)}</b></em>`).join('')}</div>`
    : '';
};
/** Štítky u suroviny: jen to, co se opravdu změní, zelené líp, rudé hůř. */
function stitky(a: any, b: any): string {
  const L = cisla(a, b).filter(c => c.dl);
  return L.length
    ? L.sort((p, q) => Math.sign(q.dl * q.dobre) - Math.sign(p.dl * p.dobre))
        .map(
          c =>
            `<em class="${c.dl * c.dobre > 0 ? 'ok' : 'no'}" ${T(c.n[0].toUpperCase() + c.n.slice(1), VYZ[c.n])}>${c.n} <b>${zmena(c)}${c.u}</b></em>`
        )
        .join('')
    : '<em class="nc">nic se nezmění</em>';
}
export function oknoDilna(
  ui: Ui,
  zal: 'vyrob' | 'vybava' = 'vyrob',
  vec?: St,
  kde?: Misto,
  /** recept, na kterém otevřít */ co?: string,
  poRozebrani?: () => void
) {
  const G = ui.G,
    ho = ui.win('dilna', '<div class="dw"></div>').firstElementChild as HTMLElement;
  let mi: Misto = kde || (tady(G, 'ponk') ? 'ponk' : 'ruce'),
    rec: Recept | null = null,
    s: St | null = vec || null,
    /** kus, který padne na díly při zdokonalení */ naDil: St | null = null,
    dil = 0,
    mat = '',
    upr = '',
    rezim: 'dil' | 'uprava' = 'dil';
  /** odkud hráč skočil na recept suroviny: krok po kroku se tam vrátí */
  const kudy: { rec: Recept; mi: Misto; hled: string; kdeI: string; y: number }[] = [];
  let hled = '',
    /** surovina, u které je rozbalené, kde ji vzít */ kdeI = '',
    jist = '';
  const bez = (t: string) =>
      t
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
    /** Jak recept sedí na hledané slovo: 0 = přesně tohle vznikne, 1 = jmenuje se podobně, 2 = jen se na něj spotřebuje, 3 = vůbec. */
    sedi = (r: Recept) => {
      const h = bez(hled),
        o = bez(ITEMS[r.out].cs);
      return o === h ? 0 : o.includes(h) ? 1 : r.need.some(n => bez(ITEMS[n[0]].cs).includes(h)) ? 2 : 3;
    },
    L = () => (hled ? RECEPTY.filter(r => D.znaPlan(r) && sedi(r) < 3).sort((a, b) => sedi(a) - sedi(b)) : RECEPTY.filter(r => r.st === mi)),
    /** Kde surovinu vzít; na recept se dá skočit. */
    zdroje = (i: string) =>
      `<div class="kd">${odkudJe(i)
        .slice(0, 5)
        .map(z =>
          z.r
            ? `<button data-na="${z.r.id}">${ic(z.ic)}<b>${z.jak}</b><span>${D.znaPlan(z.r) ? z.cs : 'chybí plán'}</span>${ic('kam')}</button>`
            : `<p>${ic(z.ic)}<b>${z.jak}</b><span>${z.cs}</span></p>`
        )
        .join('')}</div>`,
    sloupec = () =>
      `<div class="sl1">${(Object.keys(MISTA) as Misto[])
        .map(k => {
          const u = D.uroven(G, k),
            // počítá se i to, k čemu si dílna chybějící kus sama vyrobí
            c = RECEPTY.filter(r => r.st === k && D.jdeHned(G, r)).length;
          return `<button class="mi ${k === mi && !hled ? 'on' : ''}" data-mi="${k}" ${T(MISTA[k][0], MISTA[k][2], !u && G.c.stations[k] ? [['stojí', kdeCs(G, k)]] : [])}>${ic(MISTA[k][1])}<span>${MISTA[k][0]}<small>${k === 'ruce' ? 'kdekoliv' : u ? '★'.repeat(Math.min(3, u)) : G.c.stations[k] ? 'stojí jinde' : 'nemáš'}</small></span>${c ? `<u>${c}</u>` : ''}</button>`;
        })
        .join(
          ''
        )}<button class="mi" data-hrnec="1" ${T('Hrnec', 'Tři suroviny, jeden výsledek.')}>${ic('kotlik')}<span>Hrnec<small>vaření</small></span></button></div>`,
    /** S čím hráč přišel z auta nebo ze země: v dílně je to taky, i když to leží jinde. */
    prinesl = s,
    vyb = () => {
      const L = [...Object.values(S.eq), ...S.inv, ...(G.isHome() ? S.store : [])];
      if (prinesl && !L.includes(prinesl) && D.misto(prinesl)) L.unshift(prinesl);
      return L.filter((x): x is St => !!x && !!druhVeci(ITEMS[x.i]));
    },
    /** Co spraví hromadná oprava, a v jakém pořadí: napřed co má hráč na sobě, pak batoh a sklad. Kus z auta jen sám za sebe. */
    hromada = () => vyb().filter(x => x !== prinesl || Object.values(S.eq).includes(x) || S.inv.includes(x) || (G.isHome() && S.store.includes(x))),
    kdeLezi = (x: St) => {
      const [i, t] = D.kdeLezi(x);
      return `<i class="nasv ${i === 'body' ? '' : 'jin'}" aria-label="${t}">${ic(i)}</i>`;
    },
    /** Výbava, kterou hráč nemá na sobě. */
    navic = () => [...S.inv, ...(G.isHome() ? S.store : [])].filter(x => !!it(x).slot),
    /** Běžné kusy navíc, které hráči k ničemu nejsou. */
    podradne = () =>
      navic().filter(
        x =>
          druhVeci(ITEMS[x.i]) &&
          !x.q &&
          !x.jm &&
          !x.up?.length &&
          !x.mt &&
          !jeZam(x) &&
          jasneHorsi(x, it(x).slot === 'zbran' ? [S.eq.zbran, S.eq.zbran2] : [S.eq[it(x).slot!]], navic()) &&
          D.jdeRozebrat(x)
      ),
    jakost = (x: St) =>
      `<i style="width:${100 - (x.o || 0)}%;background:${(x.o || 0) > 60 ? '#c0502e' : (x.o || 0) > 35 ? '#c9a24a' : '#8fae4a'}"></i>`,
    /** Vyrobený kus v té jakosti, která je jistá: tolik umí i ten nejhorší, co může vyjít. */
    zaruka = (r: Recept) => it({ i: r.out, n: 1, q: D.jakostVyroby(G, r).jiste } as St),
    /** Jaká jakost z výroby vyjde: co je jisté a kolik kusů bývá lepších. */
    jakostR = (r: Recept) => {
      const { jiste, P } = D.jakostVyroby(G, r),
        lepsi = P.slice(jiste + 1).reduce((a, x) => a + x, 0);
      return `<div class="st jkv" ${T(
        'Jakost',
        'Čísla pod tím platí pro nejhorší kus, co může vyjít.',
        P.map((x, i) => [QN[i], x >= 1 ? Math.round(x) + ' %' : 'vzácně', i > jiste ? 1 : 0] as [string, string, number]).filter(
          (x, i) => P[i] >= 0.05
        ),
        'Líp to jde s mechanikou a lepším ponkem. Kus ze Západu se musí najít.'
      )}><span>jakost</span><b style="color:var(--q${jiste})">aspoň ${QN[jiste]}</b><i class="ok">${lepsi >= 1 ? `${Math.round(lepsi)} % lepší` : ''}</i></div>`;
    },
    /** Kus, který při zdokonalení padne na díly. Klik vezme radši jiný. */
    dilKus = (L: St[]) => {
      const x = naDil,
        i = x ? L.indexOf(x) : -1;
      return `<button class="it s q${x?.q || 0} ${x ? '' : 'nic'}" data-nd="${(i + 1) % L.length}" ${T(
        x ? 'Na díly: ' + it(x).cs : 'Na díly: vyber',
        x ? '' : 'Po ruce máš jen o hodně lepší kus. Sám se nevezme.',
        x
          ? [
              ['jakost', QN[x.q || 0]],
              ...((x.o || 0) > 4 ? [['opotřebení', Math.round(x.o!) + ' %'] as [string, string]] : []),
              ...((x.m || []).map(([m, v]) => [MOD[m][0], hodnota(m, v)]) as [string, string][]),
              ...(x.z ? [['náboje v ní', 'zůstanou ti', 1] as [string, string, number]] : [])
            ]
          : [],
        L.length > 1 || !x ? `Klik: vzít radši jiný.${x ? ` Tohle je ${i + 1}. z ${L.length}.` : ''}` : 'Jiný, který by seděl, nemáš.'
      )}>${x ? imK(x) : ic('swap')}</button>`;
    },
    cena = (c: [string, number][]) =>
      c
        .map(([i, n]) => {
          const m = D.kolik(G, i);
          return `<div class="rs ${m >= n ? '' : 'ne'}"><span class="it s">${im(i)}</span><span>${ITEMS[i].cs}</span><i>${m}/${n}</i></div>`;
        })
        .join(''),
    /** Sundat úpravu: napřed co se vrátí a co se při tom zničí. */
    sundatHtml = (s: St, id: string) => {
      const { zpet, pryc } = D.zbydeZUpravy(s, id);
      return (
        (zpet.length ? `<div class="du zp">Vrátí se: ${zpet.map(z => `${z.n}× ${it(z).cs.toLowerCase()}`).join(', ')}</div>` : '') +
        (pryc.length ? `<div class="du">Zničí se: ${pryc.map(([i, n]) => `${n}× ${ITEMS[i].cs.toLowerCase()}`).join(', ')}</div>` : '') +
        `<button class="bt ${jist === 'sundat' ? 'r' : ''}" data-a="sundat" ${T('Sundat', '', [['trvá', casPrace(D.SUNDANI_MIN)]])}>${ic('recycle')}${jist === 'sundat' ? 'Opravdu sundat?' : zpet.length ? 'Sundat' : 'Odstranit bez náhrady'}</button>`
      );
    },
    /** Co stojí oprava a kolik z toho hráč má: vidět je to vždycky, i když to zrovna nejde. */
    zaOpravu = (s: St) =>
      D.cenaOpravy(s).map(([i, n]) => {
        const m = D.kolik(G, i);
        return [ITEMS[i].cs.toLowerCase(), `${m} z ${n}`, m >= n ? 1 : -1] as [string, string, 1 | -1];
      }),
    /** Co várka spolkne a jak dlouho potrvá. Polotovary si berou suroviny, které na kartě nejsou, a tady musí být vidět. */
    davka = (r: Recept, k: number) => {
      const Z = D.rozpis(G, r, k),
        P = D.padnePosledni(G, r, Z),
        // mimo domov jde všechno do batohu: kolik v něm bude, se ví dřív, než se do toho hráč pustí
        B = D.batohPo(G, r, k, Z),
        brzdi = B ? Math.round((1 - tihne(true, B.kg - kg()) / 1.65) * 100) : 0;
      return T(
        `Vyrobit ${ks(k * r.n)}`,
        (Z.pol.length ? 'Cestou dodělá: ' + Z.pol.map(([i, n]) => `${n}× ${ITEMS[i].cs.toLowerCase()}`).join(', ') + '.' : '') +
          (P.length ? ' Něco padne do posledního kusu.' : ''),
        [
          ['potrvá', potrva(D.minut(Z))],
          ...D.ubude(Z).map(([i, n]) => [ITEMS[i].cs.toLowerCase(), `${n} z ${D.kolik(G, i)}`, P.includes(i) ? -1 : 0] as [string, string, number]),
          ...(Z.pal.length ? [['z toho do kamen', doKamen(Z)] as [string, string]] : []),
          ...(B ? [['batoh potom', `${Math.round(B.kg)}/${maxKg()} kg`, brzdi ? -1 : 0] as [string, string, number]] : []),
          ...(brzdi ? [['rychlost', `−${brzdi} %`, -1] as [string, string, number]] : []),
          ...(B?.zem ? [['neuneseš, zůstane na zemi', `${B.zem}×`, -1] as [string, string, number]] : [])
        ]
      );
    },
    /** Co a kolikrát se při práci přiloží. */
    doKamen = (Z: D.Rozpis) => Z.pal.map(([i, n]) => `${ITEMS[i].cs.toLowerCase()} ${n}×`).join(', '),
    /** Čím se bude topit, než hráč klikne. */
    naCem = (Z: D.Rozpis) =>
      Z.bezPal
        ? 'není co přiložit'
        : Z.pal.length
          ? 'přiloží se ' + doKamen(Z)
          : { kamna: hori(G as any) ? 'v kamnech hoří' : 'přiloží se', sud: 'sud s ohněm', varic: 'vařič', '': 'není čím topit' }[ohen(G)],
    vyrobit = () => {
      const X = L();
      if (!X.length)
        return (
          sloupec() +
          `<div class="vy pp" style="place-content:center"><p class="mono" style="color:var(--t2);grid-column:1/-1;text-align:center">Nic takového. Zkus surovinu, třeba „drát“.</p></div><div class="de"></div>`
        );
      if (!rec || !X.includes(rec)) {
        // kdo něco hledá, chce to vyrobit: recept, který to spotřebuje, se sám nevybere, ani když je na něj jako na jediný všechno
        const V = hled ? X.filter(r => sedi(r) === sedi(X[0])) : X;
        rec = V.find(r => !D.brani(G, r)) || V.find(r => D.nejvic(G, r, 1)) || V.find(r => D.znaPlan(r)) || V[0];
      }
      const naCo = hled && sedi(X[0]) < 2 ? X.findIndex(r => sedi(r) === 2) : -1,
        r = rec,
        zn = D.znaPlan(r),
        p = D.kPlanu(r.out),
        d = ITEMS[r.out],
        b0 = D.brani(G, r),
        Z = D.rozpis(G, r),
        max = D.nejvic(G, r, d.slot ? 1 : 50),
        pol = Object.fromEntries(Z.pol),
        // z výstroje je vidět rovnou ten kus, který na to padne, a co se s ním ztratí
        kusy = zn ? D.padneKusy(G, Z) : [],
        padne = (i: string) =>
          kusy
            .filter(s => s.i === i)
            .flatMap((s): [string, string, number][] => [
              ['padne na to', QN[s.q || 0], D.jeSkoda(s) ? -1 : 0],
              ...(s.m || []).map(([m, v]): [string, string, number] => [MOD[m][0], hodnota(m, v), 0])
            ]),
        kusQ = (i: string) => kusy.filter(s => s.i === i).map(s => 'q' + (s.q || 0))[0] || '',
        pin = S.pin === r.id;
      return `${sloupec()}<div class="vy pp">${X.map((r, i) => {
        const z = D.znaPlan(r),
          b = D.brani(G, r),
          pul = b === 'chybí suroviny' && D.nejvic(G, r, 1),
          q = D.kPlanu(r.out);
        return `${i === naCo ? '<h4 class="vrna">Používá se na</h4>' : ''}<button class="vr ${b && !pul ? 'ne' : ''} ${z ? '' : 'ta'} ${r === rec ? 'on' : ''}" data-r="${i}">${im(r.out)}${r.n > 1 && z ? `<span class="ks">${r.n}×</span>` : ''}${z ? (S.pin === r.id ? `<span class="zm">${ic('note')}</span>` : '') : `<span class="zm">${ic('zamek')}</span>`}<b>${z ? ITEMS[r.out].cs : q ? `${q[0]}/${q[1]}` : '?'}</b>${hled ? `<small>${MISTA[r.st][0].toLowerCase()}</small>` : ''}</button>`;
      }).join(
        ''
      )}</div><div class="de">${kudy.length ? `<button class="o dkr" data-krok="1" ${T('Zpátky', 'Vrátí recept, od kterého jsi sem skočil.', [], 'Esc')}>${ic('zpet')}<span>${ITEMS[kudy[kudy.length - 1].rec.out].cs}</span></button>` : ''}<div class="nz"><div class="it q${Math.min(3, d.q)} ${zn ? '' : 'ta'}">${im(r.out)}</div><div><b>${zn ? d.cs : 'Neznámý plán'}</b><small>${zn ? (r.n > 1 ? ks(r.n) + ' · ' : '') + Math.round(D.minut(Z)) + ' min' : D.kdePlan(r.out)}</small></div></div>${zn && !d.slot && coUdela({ i: r.out, n: 1 }).length ? `<div class="udl">${udela({ i: r.out, n: 1 })}</div>` : ''}${
        zn
          ? D.nutne(r)
              .map(([i, n]) => {
                const m = D.kolik(G, i),
                  dod = m < n && pol[i] && !Z.chybi.some(c => c[0] === i);
                return `<button class="rs ${m >= n ? '' : dod ? 'po' : 'ne'} ${kdeI === i ? 'on' : ''}" data-kde="${i}" ${T(ITEMS[i].cs, 'Klik: kde se to bere.', padne(i))}><span class="it s ${kusQ(i)}">${im(i)}</span><span>${ITEMS[i].cs}${dod ? '<small>dodělá se cestou</small>' : m < n && !G.isHome() && has(S.store, i) ? `<small>doma ${has(S.store, i)}</small>` : ''}</span><i>${m}/${n}</i></button>${kdeI === i ? zdroje(i) : ''}`;
              })
              .join('') +
            // co chybí, ale v receptu to přímo není: dřevo do kamen nebo na to, co se dělá cestou
            Z.chybi
              .filter(([i]) => !D.nutne(r).some(x => x[0] === i))
              .map(([i, n]) => {
                const m = D.kolik(G, i);
                return `<button class="rs ne ${kdeI === i ? 'on' : ''}" data-kde="${i}" ${T(ITEMS[i].cs, 'Klik: kde se to bere.', Z.bezPal && i === 'drevo' ? [['do kamen', 'stačí i uhlí']] : [])}><span class="it s">${im(i)}</span><span>${ITEMS[i].cs}<small>${Z.bezPal && i === 'drevo' ? 'do kamen' : 'na to, co se dělá cestou'}</small></span><i>${m}/${m + n}</i></button>${kdeI === i ? zdroje(i) : ''}`;
              })
              .join('') +
            (D.NA_OHNI.has(r.id) ? `<div class="st"><span>oheň</span><b>${naCem(Z)}</b><i></i></div>` : '') +
            (VENKU_BERE[r.id] ? `<div class="st"><span>k tomu</span><b>${VENKU_BERE[r.id][0]}</b><i></i></div>` : '') +
            (d.slot ? jakostR(r) + (druhVeci(d) ? radky(zaruka(r), zaruka(r)) : '') : '')
          : p
            ? `<div class="st"><span>rozebráno</span><b>${p[0]} z ${p[1]}</b><i></i></div>`
            : ''
      }<div class="dol">${b0 && b0 !== 'chybí suroviny' ? `<div class="du">${ic('zamek')} ${b0}</div>` : ''}<div class="r2 ${max > 1 ? '' : 'r1'}"><button class="bt ${max ? 'g' : ''}" data-vy="1" ${max ? '' : 'disabled'} ${max ? davka(r, 1) : !max ? T('Vyrobit', b0 && b0 !== 'chybí suroviny' ? b0 + '.' : 'Chybí suroviny. Které, je vidět nahoře.') : ''}>${ic('hammer')}Vyrobit${r.n > 1 && zn ? ` ${ks(r.n)}` : ''}</button>${
        max > 1
          ? `<span class="prs">${[5, 10]
              .filter(k => k < max)
              .map(k => `<button data-vy="${k}" ${davka(r, k)}>${k}×</button>`)
              .join('')}<button data-vy="${max}" ${davka(r, max)}>vše ${max}×</button></span>`
          : ''
      }</div>${
        zn
          ? `<button class="bt ${pin ? 'on' : ''}" data-pin="1" ${T(pin ? 'Už to nehledat' : 'Shánět', 'Recept zůstane na obrazovce a co do něj chybí, svítí v kořisti.')}>${ic('note')}${pin ? 'Sháníš' : 'Shánět'}</button>`
          : ''
      }</div></div>`;
    },
    vybava = () => {
      const V = vyb();
      if (!s || !V.includes(s)) {
        s = V[0] || null;
        mat = upr = jist = '';
        dil = 0;
      }
      if (!s)
        return `<div></div><div class="pp" style="display:grid;place-items:center;border-radius:4px"><h3>Nic, co by šlo upravit</h3></div><div></div>`;
      const d0 = ITEMS[s.i],
        k = druhVeci(d0)!,
        P = dilyVeci(d0),
        X = D.dily(s),
        a = it(s),
        nove =
          rezim === 'dil' && mat && mat !== X[dil]
            ? D.poVymene(G, s, dil, mat)
            : rezim === 'uprava' && upr && !(s.up || []).includes(upr)
              ? { ...s, up: [...(s.up || []), upr] }
              : s,
        b = nove === s ? a : it(nove),
        XY = [
          [16, 74],
          [-222, 74],
          [16, -84],
          [-222, -84]
        ],
        H = hodiSe(d0),
        mist = MISTDALSICH(s.q),
        op = D.braniOprave(G, s),
        zb = D.jdeRozebrat(s) && !jeZam(s) ? D.zbytky(s) : null,
        kp = D.kPlanu(s.i);
      const suroviny =
        rezim === 'dil'
          ? `<div class="mt zh"><span></span><b>Na ${dil4(P[dil].cs)} ${P[dil].n}×</b><span>co se změní</span><i>máš</i></div>${P[dil].na
              .map(m => {
                const mam = D.kolik(G, m),
                  ted = X[dil] === m;
                return `<button class="mt ${mat === m ? 'on' : ''} ${mam >= P[dil].n || ted ? '' : 'ne'}" data-m="${m}"><span class="it s">${im(m)}</span><b>${ITEMS[m].cs}</b><span class="zmn">${ted ? '<em class="nc">je na tom teď</em>' : stitky(a, it(D.poVymene(G, s!, dil, m)))}</span><i>${ted ? '' : mam}</i></button>`;
              })
              .join('')}`
          : H.map(u => {
              const je = (s!.up || []).includes(u.id),
                x = je ? '' : D.braniUprave(G, s!, u.id);
              return `<button class="up ${upr === u.id ? 'on' : ''} ${x && !je ? 'ne' : ''}" data-u="${u.id}">${ic(u.ic)}<span><b>${u.cs}</b><small>${prinos(s!, u.id)}</small></span><em>${je ? 'nasazeno' : x}</em></button>`;
            }).join('');
      let akce = '';
      if (rezim === 'dil' && mat && mat !== X[dil]) {
        const c = D.cenaDilu(s, dil, mat),
          ok = D.mamSur(G, c) && D.dosah(G, s);
        akce =
          cena(c) +
          (D.dosah(G, s) ? '' : `<div class="du">${D.naCem(s)}</div>`) +
          `<button class="bt ${ok ? 'g' : ''}" data-a="dil" ${ok ? '' : 'disabled'} ${T('Vyměnit díl', '', [['trvá', casPrace(D.VYMENA_MIN)]])}>${ic('swap')}Vyměnit ${dil4(P[dil].cs)}</button>`;
      } else if (rezim === 'uprava' && upr) {
        const je = (s.up || []).includes(upr),
          x = D.braniUprave(G, s, upr);
        akce = je
          ? sundatHtml(s, upr)
          : cena(UPR[upr].need) +
            (x && x !== 'chybí suroviny' ? `<div class="du">${x === D.NENI_KDE ? D.naCem(s) : x}</div>` : '') +
            `<button class="bt ${x ? '' : 'g'}" data-a="uprava" ${x ? 'disabled' : ''} ${T('Přidat úpravu', '', [['trvá', casPrace(D.UPRAVA_MIN)]])}>${ic(UPR[upr].ic)}Přidat</button>`;
      } else {
        const z = G.upCost(s),
          q = s.q || 0,
          uz = q >= G.stropDilny(),
          D2 = q > 0 && q < 3 && !uz ? G.kNaDilum(s) : [];
        if (!naDil || !D2.includes(naDil)) naDil = D2.length ? G.naDily(s) || null : null;
        const dily = naDil || undefined;
        akce = `<div class="r2"><button class="bt ${op ? '' : 'g'}" data-a="oprav" ${op ? 'disabled' : ''} ${T(
          'Opravit',
          (op === 'jako nová'
            ? 'Není co opravovat, věc je jako nová.'
            : op === 'líp to neumíš'
              ? 'Líp to zatím neumíš. Pomůže mechanika nebo lepší ponk.'
              : op === D.NENI_KDE
                ? D.naCem(s)
                : op && op[0].toUpperCase() + op.slice(1) + '.') || 'Máš na to všechno.',
          op === 'jako nová' || op === 'líp to neumíš'
            ? []
            : [['trvá', casPrace(D.OPRAVA_MIN)], ['opotřebení', `${Math.round(s.o || 0)} % → ${D.dnoOpravy(G)} %`], ...zaOpravu(s)]
        )}>${ic('wrench')}Opravit</button><button class="bt r" data-a="roz" ${zb ? '' : 'disabled'} ${T('Rozebrat', zb ? 'Zbude: ' + zb.map(([i, n]) => n + '× ' + ITEMS[i].cs.toLowerCase()).join(', ') : jeZam(s) ? 'Je to zamčené. Odemkneš v batohu.' : 'Tohle rozebrat nejde.', [...(zb ? [['potrvá', casPrace(D.ROZEBER_MIN)] as [string, string]] : []), ...(kp ? [['k plánu', `${kp[0]} z ${kp[1]}`] as [string, string]] : [])])}>${ic('recycle')}${jist === 'roz' ? 'Opravdu?' : 'Rozebrat'}</button></div><div class="zdokn ${D2.length ? 'nd' : ''}"><button class="bt" data-a="zdok" ${!uz && D.mamSur(G, z) && (!q || dily) ? '' : 'disabled'} ${T(
          'Zdokonalit',
          (q >= 3
            ? q > 3
              ? 'Lepší už to nebude.'
              : 'Kus ze Západu se nevyrobí, ten se musí najít.'
            : `${volneBonusy(s).length ? 'Přidá jeden bonus navíc' : 'Bonusy už má všechny, jeden z nich posílí'}${s.m?.length ? ', dosavadní o čtvrtinu zesílí' : ''}${MISTDALSICH(q + 1) > mist ? ' a otevře místo na další úpravu' : ''}.`) +
            (uz
              ? q >= 3
                ? ''
                : q < Math.min(3, (G.c.stations.ponk || 0) * 2 - 2)
                  ? ` Jde to jen u ponku: ${kdeCs(G as any, 'ponk')}.`
                  : ' Chce to lepší ponk.'
              : ' Za: ' + z.map(([i, n]) => n + '× ' + ITEMS[i].cs.toLowerCase()).join(', ') + '.'),
          q < 3
            ? [
                ['trvá', casPrace(D.ZDOK_MIN)],
                ['jakost', QN[q] + ' → ' + QN[q + 1]],
                ...zlepsi(a, it({ ...s, q: q + 1 })),
                ...(q
                  ? ([
                      dily
                        ? ['na díly padne', it(dily).cs + ' (' + QN[dily.q || 0] + ')', 0]
                        : D2.length
                          ? ['na díly', 'vyber, který kus padne', -1]
                          : ['na díly chybí', dalsiKus(d0) + ', aspoň ' + QN[q], -1]
                    ] as any)
                  : [])
              ]
            : []
        )}>${ic('star')}Zdokonalit</button>${D2.length ? dilKus(D2) : ''}</div>`;
      }
      const V0 = hromada(),
        opr = V0.filter(x => !D.braniOprave(G, x)),
        jdeO = D.keOprave(G, V0),
        zvl = jdeO.length,
        // kolik práce a materiálu na to padne, je vidět dřív, než se klikne
        praceO = trva((zvl * D.OPRAVA_MIN) / 60),
        cenaO = Object.entries(
          jdeO.flatMap(x => D.cenaOpravy(x)).reduce<Record<string, number>>((o, [i, n]) => ((o[i] = (o[i] || 0) + n), o), {})
        ).sort((a, b) => b[1] - a[1]),
        pod = podradne();
      return `<div class="sl1">${
        opr.length
          ? `<button class="bt hrm" data-hrom="oprav" ${T('Opravit všechno', `Co jde, z věcí na sobě, v batohu i ve skladu.${zvl < opr.length ? ' Na všechno materiál nestačí.' : ''}`, [['čeká', opr.length], ...(zvl < opr.length ? [['materiál stačí na', zvl] as [string, number], ...jdeO.slice(0, 4).map(x => ['opraví se', `${it(x).cs.toLowerCase()} (${D.kdeLezi(x)[1]})`] as [string, string])] : []), ['trvá', casPrace(zvl * D.OPRAVA_MIN)], ...cenaO.map(([i, n]) => [ITEMS[i].cs, n] as [string, number])])}>${ic('wrench')}<span>Opravit ${zvl < opr.length ? 'co jde' : 'vše'} <small>${zvl}</small><i>${praceO}</i></span></button>`
          : ''
      }${
        pod.length > 1
          ? `<button class="bt hrm ${jist === 'pod' ? 'r' : ''}" data-hrom="pod" ${T('Rozebrat podřadné', 'Běžné kusy bez úprav, které jsou horší než to, co nosíš. Zamčené nechá být a od stejně dobrých ti jeden zůstane v záloze.', [['potrvá', casPrace(pod.length * D.ROZEBER_MIN)], ...soupisKusu(pod)])}>${ic('recycle')}${jist === 'pod' ? 'Opravdu?' : 'Podřadné'} <small>${pod.length} · ${potrva(pod.length * D.ROZEBER_MIN)}</small></button>`
          : ''
      }${V.map((x, i) => `<button class="vb ${x === s ? 'on' : ''}" data-v="${i}"><span class="it q${x.q || 0}">${imK(x)}</span><span><b>${it(x).cs}</b><div class="op">${jakost(x)}</div></span>${kdeLezi(x)}</button>`).join('')}</div><div class="ob"><div class="vkr pp"><h3>${a.cs}<small>${s.jm ? JM[s.jm].t : (QN[s.q || 0] || '') + (s.o ? ` · opotřebení ${Math.round(s.o)} %` : '')}${` · ${D.kdeLezi(s)[1]}`}</small></h3><svg class="ca" viewBox="0 0 100 100" preserveAspectRatio="none" stroke="#6b2418" stroke-width="1.4" fill="none">${[
        [30, 30, 43, 42],
        [70, 30, 58, 40],
        [30, 80, 42, 62],
        [70, 80, 57, 60]
      ]
        .map(q => `<path vector-effect="non-scaling-stroke" d="M${q[0]} ${q[1]}L${q[2]} ${q[3]}"/>`)
        .join('')}</svg><div class="vel">${imK(s)}</div>${P.map((x, j) => {
        const [l, t] = XY[j],
          m = X[j];
        return `<button class="dl ${rezim === 'dil' && j === dil ? 'on' : ''}" data-d="${j}" style="${l > 0 ? `left:${l}px` : `right:16px`};${t > 0 ? `top:${t}px` : `bottom:16px`}"><span class="it s">${im(ITEMS[m] ? m : 'latka')}</span><span><small>${x.cs}</small><b>${ITEMS[m]?.cs || ''}</b><i>${x.k}</i></span></button>`;
      }).join(
        ''
      )}</div><div class="su pp">${suroviny}</div></div><div class="de"><div class="nz"><div class="it q${s.q || 0}">${imK(s)}</div><div><b>${a.cs}</b><small>${nove === s ? 'jak je teď' : 'jaká bude'}</small></div></div>${radky(a, b)}${nove === s ? '' : stavR(s, nove)}${bonusy(s, b)}<small style="font:15px 'PT Mono';color:#b3a67f">úpravy ${(s.up || []).length} z ${mist}</small><div class="mo">${[
        0, 1, 2
      ]
        .map(j => {
          const u = s!.up?.[j];
          return `<button class="${u ? '' : 'vol'} ${j >= mist ? 'za' : ''}" data-mo="${u || ''}" ${u ? T(UPR[u].cs, prinos(s!, u) + '.') : T(j >= mist ? 'Zamčené místo' : 'Volné místo', j >= mist ? 'Otevře ho lepší jakost.' : 'Klikni a vyber úpravu.')}>${ic(u ? UPR[u].ic : j >= mist ? 'zamek' : 'plus')}</button>`;
        })
        .join('')}</div><div class="dol">${akce}</div></div>`;
    },
    kresli = () => {
      srovnejEsc();
      const te = `<div class="te">${zal === 'vyrob' ? vyrobit() : vybava()}</div>`,
        stare = ho.querySelector('.hl') as HTMLElement | null;
      // hlavička zůstává, jinak by se při psaní ztratil kurzor
      if (stare?.dataset.z === zal) return void (ho.querySelector('.te')!.outerHTML = te);
      ho.innerHTML = `<div class="hl" data-z="${zal}"><h2>${ic('hammer').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} DÍLNA</h2><button class="tb ${zal === 'vyrob' ? 'on' : ''}" data-t="vyrob">${ic('gears')}Vyrobit</button><button class="tb ${zal === 'vybava' ? 'on' : ''}" data-t="vybava">${ic('swords')}Upravit výbavu</button>${zal === 'vyrob' ? `<input placeholder="hledat" value="${hled.replace(/"/g, '')}" maxlength="20">` : ''}</div>${te}`;
    };
  /** Dokud je kam, vrací Esc po receptech; pak teprve tam, odkud se dílna otevřela. */
  let venku: typeof ui.zpet = null;
  const krokZpet = () => oKrok();
  const srovnejEsc = () => {
    if (kudy.length && ui.zpet !== krokZpet) ((venku = ui.zpet), (ui.zpet = krokZpet));
    else if (!kudy.length && ui.zpet === krokZpet) ui.zpet = venku;
  };
  /** O recept zpátky, i s tím, co měl hráč rozbalené a nalistované. */
  const oKrok = () => {
    const k = kudy.pop();
    if (!k) return false;
    ({ rec, mi, hled, kdeI } = k);
    jist = '';
    const inp = ho.querySelector('.hl input') as HTMLInputElement | null;
    if (inp) inp.value = hled;
    audio.sfx('paper', { vol: 0.4 });
    kresli();
    const p = ho.querySelector('.vy') as HTMLElement | null;
    if (p) p.scrollTop = k.y;
    return true;
  };
  ho.onclick = ev => {
    ev.stopPropagation();
    if ((ev.target as HTMLElement).closest('[data-krok]')) return void oKrok();
    const f = (q: string) => (ev.target as HTMLElement).closest(q) as HTMLButtonElement | null,
      posun = ho.querySelector('.vy,.su') as HTMLElement | null,
      y = posun?.scrollTop || 0,
      yl = ho.querySelector('.sl1')?.scrollTop || 0,
      /** Překreslí okno a nechá seznamy, kde byly; vybraný kus je vždycky vidět. */
      znovu = () => {
        kresli();
        const p2 = ho.querySelector('.vy,.su') as HTMLElement | null,
          l2 = ho.querySelector('.sl1') as HTMLElement | null;
        if (p2) p2.scrollTop = y;
        if (l2) l2.scrollTop = clamp(yl, 0, 9999);
        l2?.querySelector('.vb.on')?.scrollIntoView({ block: 'nearest' });
      };
    let x = f('[data-t]'),
      nic = false;
    // potvrzení platí jen pro tlačítko a věc, u které se ukázalo: cokoliv jiného ho zruší
    const bylo = jist;
    jist = '';
    if (x) {
      zal = x.dataset.t as 'vyrob';
      kudy.length = 0;
      audio.sfx('paper', { vol: 0.4 });
    } else if (f('[data-hrnec]')) return ui.hrnec();
    else if ((x = f('[data-mi]'))) {
      mi = x.dataset.mi as Misto;
      kudy.length = 0;
      rec = null;
      hled = kdeI = '';
      const inp = ho.querySelector('.hl input') as HTMLInputElement | null;
      if (inp) inp.value = '';
      audio.sfx('click');
    } else if ((x = f('[data-r]'))) {
      rec = L()[+x.dataset.r!];
      kudy.length = 0;
      kdeI = '';
      audio.sfx('click');
    } else if ((x = f('[data-kde]'))) {
      kdeI = kdeI === x.dataset.kde ? '' : x.dataset.kde!;
      audio.sfx('click');
    } else if ((x = f('[data-na]'))) {
      // skok na recept suroviny
      if (rec) kudy.push({ rec, mi, hled, kdeI, y });
      rec = RECM[x.dataset.na!];
      mi = rec.st;
      hled = kdeI = '';
      const inp = ho.querySelector('.hl input') as HTMLInputElement | null;
      if (inp) inp.value = '';
      audio.sfx('paper', { vol: 0.4 });
    } else if (f('[data-pin]') && rec) {
      D.pripni(G, rec);
      audio.sfx('paper', { vol: 0.5 });
      ui.goal();
      ui.hud();
      G.save();
    } else if ((x = f('[data-vy]')) && !x.disabled && rec) {
      const n = +x.dataset.vy!,
        // poslední voda nebo sůl nezmizí jedním klikem, když o ní karta nic neříká
        Z = D.rozpis(G, rec, n),
        P = D.padnePosledni(G, rec, Z),
        // a import nebo kus ze Západu taky ne
        skoda = D.padneKusy(G, Z).filter(D.jeSkoda),
        ptam = 'vy' + n + skoda.map(s => s.i + s.q).join();
      if (skoda.length && bylo !== ptam) {
        jist = ptam;
        ui.toast(`Padne na to ${skoda.map(s => `${it(s).cs.toLowerCase()} (${QN[s.q || 0]})`).join(', ')}. Klikni znovu`, 'hammer', -1);
      } else if (P.length && bylo !== ptam) {
        jist = ptam;
        ui.toast(
          `Padne na to i poslední: ${P.map(i => ITEMS[i].cs.toLowerCase()).join(', ')}. Klikni znovu`,
          rec.st === 'kamna' ? 'fire' : 'hammer',
          -1
        );
      } else if (D.vyrobVse(G, rec, n)) {
        ui.toast(`+${rec.n * n} ${ITEMS[rec.out].cs}`, 'crate', 1);
        if (S.pin === rec.id) S.pin = undefined;
      } else if (!G.poSmrti()) ui.toast('Nejde to: ' + (D.brani(G, rec) || 'chybí suroviny'), 'x', -1);
    } else if ((x = f('[data-hrom]')) && !x.disabled) {
      const k = x.dataset.hrom!;
      if (k === 'oprav') {
        // opraví se přesně to, co hlásilo tlačítko: co mezitím vyjde líp nebo se uvolní, počká na další klik
        const n = D.keOprave(G, hromada()).filter(q => D.oprav(G, q)).length;
        if (n) ui.toast('Opraveno: ' + n, 'wrench', 1);
      } else if (bylo !== k) {
        jist = k;
        audio.sfx('click');
        return znovu();
      } else {
        const Z: Record<string, number> = {};
        for (const q of podradne()) for (const [i, n] of D.rozeber(G, q) || []) Z[i] = (Z[i] || 0) + n;
        ui.toast(
          Object.entries(Z)
            .map(([i, n]) => `+${n} ${ITEMS[i].cs}`)
            .join(', '),
          'recycle',
          1
        );
        // co bylo zvolené pro rozebranou věc, na jinou neplatí
        if (!s || !vyb().includes(s)) {
          s = null;
          mat = upr = '';
          dil = 0;
        }
      }
      ui.hud();
      G.save();
    } else if ((x = f('[data-v]'))) {
      s = vyb()[+x.dataset.v!];
      mat = upr = '';
      dil = 0;
      audio.sfx('click');
    } else if ((x = f('[data-d]'))) {
      dil = +x.dataset.d!;
      rezim = 'dil';
      mat = '';
      audio.sfx('click');
    } else if ((x = f('[data-mo]'))) {
      rezim = 'uprava';
      upr = x.dataset.mo || '';
      audio.sfx('click');
    } else if ((x = f('[data-m]'))) {
      mat = x.dataset.m === mat ? '' : x.dataset.m!;
      audio.sfx('click');
    } else if ((x = f('[data-u]'))) {
      upr = x.dataset.u === upr ? '' : x.dataset.u!;
      audio.sfx('click');
    } else if ((x = f('[data-nd]')) && s) {
      naDil = G.kNaDilum(s)[+x.dataset.nd!] || null;
      audio.sfx('click');
    } else if ((x = f('[data-a]')) && !x.disabled && s) {
      const a = x.dataset.a;
      if (a === 'dil' && D.vymen(G, s, dil, mat)) mat = '';
      else if (a === 'uprava' && D.uprav(G, s, upr)) upr = '';
      else if (a === 'sundat') {
        // co je vzácné a zničilo by se, na to se zeptá
        if (bylo !== 'sundat' && D.zbydeZUpravy(s, upr).pryc.some(([i]) => ITEMS[i].q > 0 || ITEMS[i].val >= 20)) {
          jist = 'sundat';
          audio.sfx('click');
          return znovu();
        }
        D.sundej(G, s, upr);
        upr = '';
      } else if (a === 'oprav' && D.oprav(G, s)) ui.toast('Opraveno', 'wrench', 1);
      else if (a === 'zdok') {
        if (G.upgrade(s, naDil || undefined)) ui.toast(it(s).cs + ': ' + QN[s.q!], 'star', 2);
        naDil = null;
      } else if (a === 'roz' && bylo !== 'roz' && (Object.values(S.eq).includes(s) || s.q || s.up || s.mt)) {
        jist = 'roz';
        audio.sfx('click');
        return znovu();
      } else if (a === 'roz') {
        const kde = vyb().indexOf(s),
          z = D.rozeber(G, s);
        if (z) ui.toast(z.map(([i, n]) => `+${n} ${ITEMS[i].cs}`).join(', '), 'recycle', 1);
        if (z) poRozebrani?.();
        // vybere se soused, ne první kus ze začátku seznamu, na který není vidět
        const V = vyb();
        s = V[Math.min(kde, V.length - 1)] || null;
        mat = upr = '';
        dil = 0;
      }
      ui.hud();
      G.save();
    } else nic = true;
    if (nic) return void (jist = bylo);
    znovu();
  };
  ho.addEventListener('input', ev => {
    hled = (ev.target as HTMLInputElement).value.trim();
    rec = null;
    kdeI = '';
    kudy.length = 0;
    kresli();
  });
  // psaní do hledání nesmí ovládat hru
  ho.addEventListener('keydown', ev => {
    if ((ev.target as HTMLElement).tagName === 'INPUT' && ev.key !== 'Escape') ev.stopPropagation();
  });
  if (co) {
    rec = RECM[co];
    if (rec) mi = rec.st;
  }
  kresli();
}
export { itm, puvodni };
