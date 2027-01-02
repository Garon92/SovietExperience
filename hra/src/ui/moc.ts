// Okno Moc: město a jeho čísla, celý Svaz s pětiletkou, velké stavby a frakce.
import { doDni, ks, mn } from '../core/rod';
import type { Ui } from './ui';
import { naVlaku } from '../game/souprava';
import { S, dayN, it, has, clamp, prizen, prizenN, sviti, pan } from '../core/state';
import { kdeSidli } from '../game/obsazeni';
import { ITEMS } from '../data/items';
import { MESTO } from '../data/cities';
import { KRAJE_SVAZU, KRAJ } from '../data/kraje';
import { misto, obecM, jeMale, DRUH, Male } from '../data/mista';
import { CISLA, VYHLASKY, VYH, STAVBY5, ST5, FRAKCE, FR, STUPNE_F, DAR, PLANY5, P5 } from '../data/moc';
import { PROBL } from '../data/problemy';
import { SEFOVE } from '../data/nepratele';
import { DOV } from '../data/postava';
import * as M from '../game/moc';
import * as O from '../game/osady';
import { bezSverenych, procChybi } from '../game/obchod';
import { rozsvitScena, podleVyhlasky, vratScena } from '../game/svetlo';
import { cenaOpravy, coSTmou, kdyTma, ohrozene, slovoT, zhaslo } from '../game/tma';
import { dojdi, keDverim, zvenku } from '../game/misto';
import { ic, im, dni, pct, por, stestiR, trvaR } from './kit';
import { coChybi } from './zdroje';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { rozsvitLampu } from '../world/pridane';
import type { ProbS } from '../core/state';
import { krajObr } from './mapa';
export const MOCCSS = `
.mocw{width:min(1220px,calc(100vw - 40px))}.mcv{display:flex;flex-direction:column;gap:11px;height:min(712px,calc(100vh - 84px))}
.mch{display:flex;align-items:center;gap:8px;padding-right:52px}.mch .tb{min-height:42px;padding:0 17px;border-radius:4px;font:18px 'Russo One';color:var(--t2);background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);display:flex;align-items:center;gap:9px}.mch .tb svg{font-size:23px;color:#d0b25c}.mch .tb.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.mch .tb b{min-width:22px;height:22px;border-radius:11px;background:#c9482f;color:#fff;font:15px/22px 'Russo One';text-align:center;padding:0 6px}
.mch .ho{margin-left:auto;display:flex;align-items:center;gap:9px;font:19px 'Russo One';color:var(--zar2)}.mch .ho svg{font-size:27px;color:var(--zar)}.mch .ho small{font:16px 'PT Mono';color:#b3a67f}
.mct{flex:1;min-height:0;display:grid;gap:12px;overflow-y:auto;scrollbar-width:thin}.mct.mes{grid-template-columns:minmax(0,1.22fr) minmax(0,1fr)}.mct .dk,.mct .pp{border-radius:4px;padding:14px 16px;min-width:0}
.mcl{display:flex;flex-direction:column;gap:12px;min-width:0}.mcn{display:flex;align-items:center;gap:12px}.mcn h2{font-size:27px;color:var(--t1)}.mcn .lm{font-size:33px;color:var(--t2)}.mcn .lm.on{color:var(--zar2);filter:drop-shadow(0 0 9px #ffb93a)}.mcn em{font:normal 16px 'PT Mono';color:#b3a67f}.mcn .ot{margin-left:auto;flex:0 0 min(50%,460px);display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end;max-height:108px;overflow-y:auto;scrollbar-width:thin}
.mcm{min-height:32px;padding:0 10px;border-radius:3px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:16px 'PT Sans Narrow';font-weight:700;display:flex;gap:6px;align-items:center}.mcm.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.mcm svg{font-size:18px;color:var(--zle)}.mcm.lit svg{color:var(--zar2)}
.mc5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:7px}.mc5>div{position:relative;padding:8px 9px 10px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2)}.mc5 .h{display:flex;align-items:center;gap:5px;font:15px 'Russo One';color:var(--t2)}.mc5 .h svg{font-size:21px;color:var(--b)}.mc5 .h b{margin-left:auto;font:400 25px 'Russo One';color:var(--t0)}.mc5 .st{height:9px;margin:8px 16px 0 0;border-radius:2px;background:var(--p0);position:relative}.mc5 .st i{position:absolute;inset:0 auto 0 0;border-radius:2px;background:var(--b)}.mc5 .st u{position:absolute;top:-4px;bottom:-4px;width:3px;margin-left:-1px;background:#fff;box-shadow:0 0 0 1px #000a}.mc5 .sm{position:absolute;right:8px;bottom:6px;line-height:1;font:13px 'Russo One'}
.mcs{display:grid;gap:7px}.mcr{display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:center;min-height:50px;padding:5px 12px;border-radius:4px;background:#0000002a;box-shadow:inset 0 0 0 1px #ffffff12}.mcr>svg{font-size:29px;color:var(--t2)}.mcr.ok>svg{color:var(--dobre)}.mcr b{font:400 18px 'Russo One';color:var(--t1)}.mcr small{display:block;font:15px 'PT Mono';color:#b3a67f;margin-top:1px}.mcr .bt{min-height:38px;padding:0 15px;font-size:16px}.mcr .li{height:9px;border-radius:2px;background:var(--p0);margin-top:5px;overflow:hidden}.mcr .li i{display:block;height:100%;background:#7fd0ff}
.mcz{min-height:62px;font-size:24px!important;display:flex;align-items:center;justify-content:center;gap:14px}.mcz svg{font-size:34px}.mcz.jde{animation:mcp 1.6s ease-in-out infinite}@keyframes mcp{50%{box-shadow:0 0 34px #ffc34d,inset 0 0 0 2px var(--l1)}}
.mcy{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}.mcy button{display:grid;grid-template-columns:32px 1fr;gap:1px 10px;align-items:center;align-content:center;text-align:left;padding:9px 11px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);min-height:98px}.mcy button svg{grid-row:1/4;font-size:31px;color:#b9a666}.mcy button em{font:normal 700 14px/1.05 'PT Sans Narrow';color:var(--zle)}.mcy button b{font:400 17px 'Russo One'}.mcy button small{font:14px 'PT Sans Narrow';font-weight:700;color:var(--dobre);line-height:1.05}.mcy .on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.mcy .on svg{color:var(--zar2)}
.mcq{display:flex;flex-direction:column;gap:11px;color:var(--t2)}.mcq .to{display:grid;grid-template-columns:64px 1fr auto;gap:14px;align-items:center}.mcq .to>svg{font-size:58px;color:var(--zar)}.mcq h3{font-size:25px;color:var(--t2)}.mcq p{font:19px/1.2 'PT Serif',serif;color:var(--t2);margin-top:3px}.mcq .dn{font:17px 'Russo One';color:var(--zle);text-align:center}.mcq .dn b{display:block;font:400 30px 'Russo One'}
.mcc{display:grid;gap:8px}.mcc button{display:grid;grid-template-columns:36px 1fr auto;gap:3px 13px;align-items:center;min-height:66px;padding:7px 14px;border-radius:4px;text-align:left;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l1),0 2px 5px #0004;color:var(--t2)}.mcc button>svg{grid-row:1/3;font-size:34px;color:var(--t2)}.mcc b{font:400 19px 'Russo One'}.mcc .ce{display:flex;gap:4px 10px;flex-wrap:wrap;font:16px 'PT Sans Narrow';font-weight:700;color:var(--t2);align-items:center}.mcc .ce .im{width:24px;height:24px;display:inline-block;vertical-align:-7px;margin-right:2px}.mcc .ce .no{color:var(--zle)}.mcc .sa{grid-row:1/3;grid-column:3;font:21px 'Russo One'}.mcc button[data-off]{opacity:.55;filter:saturate(.5)}.mcc button:not([data-off]):hover{filter:brightness(1.06)}
.mvy{display:flex;align-items:center;gap:9px;font:20px 'Russo One';color:var(--dobre)}.mvy svg{font-size:30px}.mopt{display:flex;align-items:center;gap:7px;font:17px 'PT Sans Narrow';font-weight:700;color:var(--zle);margin:-4px 0 0 78px}.mra{display:flex;flex-direction:column;gap:8px}.mra.mcq{flex:1}.mra h3{margin-bottom:4px}.mra h4{font:400 18px 'Russo One';color:var(--t2);margin:10px 0 1px}.mra>div:not(.mck){display:grid;grid-template-columns:38px minmax(0,1fr) auto 44px;gap:12px;align-items:center;min-height:62px;padding:7px 10px 7px 12px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l1),0 1px 3px #0003}.mra>div>svg{font-size:33px;color:var(--t2)}.mra b{font:400 18px 'Russo One';color:var(--t2)}.mra small{display:block;font:16px/1.15 'PT Sans Narrow';font-weight:700;color:var(--t2)}.mra span{font:17px 'Russo One';color:var(--dobre);white-space:nowrap}.mra button{width:44px;height:44px;border-radius:4px;background:#5d6a37;color:var(--t0);font-size:25px;display:grid;place-items:center}.mra button:hover{filter:brightness(1.15)}
.mck{display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;text-align:center;color:var(--t3);font:18px 'PT Mono';flex:1}.mck svg{font-size:54px;opacity:.6}
.mct.sva{grid-template-columns:1fr;grid-template-rows:auto 1fr;align-content:start}.mcg{display:grid;grid-template-columns:repeat(7,1fr);gap:9px}.mcg>div{position:relative;height:148px;border-radius:4px;background:radial-gradient(circle at 50% 38%,var(--p3),var(--p2));box-shadow:inset 0 0 0 1px var(--l2);overflow:hidden;display:flex;flex-direction:column;justify-content:flex-end;padding:0 9px 8px;cursor:pointer}.mcg>div:hover{box-shadow:inset 0 0 0 2px var(--l1)}.mcg .tv{position:absolute;left:0;right:0;top:4px;width:100%;height:calc(100% - 44px);object-fit:contain}.mcg .cel{box-shadow:inset 0 0 0 1px #e0b64c,0 0 18px #e0a83c44}.mcg .lit{background:radial-gradient(circle at 50% 38%,var(--p4),var(--p1))}
.mcg b{font:400 16px 'Russo One';color:var(--t1);position:relative;text-shadow:0 1px 3px #000;white-space:nowrap}.mcg .ri{display:flex;align-items:center;gap:7px;font:15px 'PT Mono';color:var(--t3);position:relative}.mcg .ri svg{font-size:18px}.mcg .ri .c{margin-left:auto;display:flex;gap:5px}.mcg .ri .c{color:var(--t2)}.mcg .ri .c .y{color:var(--zar2)}.mcg .ri .c .r{color:#e0694a}
.mcd{display:grid;grid-template-columns:1.5fr 1fr;gap:12px;min-height:0}.mcp{display:grid;grid-template-columns:repeat(3,1fr);gap:11px}.mcp>button{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:15px 12px 13px;border-radius:4px;background:var(--kar);box-shadow:0 3px 9px #0007,inset 0 0 0 1px #231e15;color:var(--t2)}.mcp>button>svg{font-size:47px;color:var(--zar)}.mcp h3{font-size:19px;color:var(--t1)}.mcp b{font:400 17px/1.15 'Russo One'}.mcp p{font:16px/1.15 'PT Sans Narrow';font-weight:700;display:flex;gap:6px;align-items:center;justify-content:center}.mcp p svg{font-size:21px;flex:none}.mcp .z{color:var(--zle)}.mcp .d{color:var(--dobre);margin-top:auto}.mcp>button:hover{filter:brightness(1.06);transform:translateY(-2px)}
.vzdp{position:absolute;right:0;top:-3px;font-size:15px;padding:3px 10px 4px}.mcx{position:relative}
.mdr{display:grid;grid-template-columns:repeat(14,1fr);gap:6px;margin-top:18px}.mdr span{aspect-ratio:1;display:grid;place-items:center;border-radius:4px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font-size:25px}.mdr .ma{color:var(--zar2);background:radial-gradient(#4a3a14,var(--p2));box-shadow:inset 0 0 0 1px #c59a3c,0 0 12px #e0a83c33}.mcx{display:grid;grid-template-columns:86px 1fr;gap:6px 18px;align-items:center}.mcx>svg{font-size:80px;color:var(--zar);grid-row:1/4}.mcx h2{font-size:27px;color:var(--t1)}.mcx .li{height:22px;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);position:relative;overflow:hidden}.mcx .li i{position:absolute;inset:0 auto 0 0;background:linear-gradient(#e8a93a,#a8641a)}.mcx .li span{position:absolute;inset:0;text-align:center;font:15px/22px 'Russo One';color:var(--t0);text-shadow:0 1px 2px #000}.mcx .hk{display:flex;flex-wrap:wrap;gap:5px 16px;font:17px 'PT Sans Narrow';font-weight:700}.mcx .hk span{display:flex;gap:6px;align-items:center}.mcx .hk .z{color:var(--zle)}.mcx .hk .d{color:var(--dobre)}.mcx .hk svg{font-size:21px}
.mcr.uzn{margin:0 0 9px;text-align:left}.mcr.uzn>svg{font-size:28px;color:var(--zar)}.mcr.uzn small{color:var(--ok)}.mcr.on{background:#c9a24a1f;box-shadow:inset 0 0 0 1px #c9a24a88}.mco{display:flex;flex-direction:column;gap:6px;overflow-y:auto;scrollbar-width:thin}.mco .mcr{min-height:44px}.mco .mcr.no{box-shadow:inset 0 0 0 1px #d8603a;background:#5a24163a}
.mct.sta{grid-template-columns:repeat(5,minmax(0,1fr));grid-auto-rows:max-content;align-content:start}.mcb{display:flex;flex-direction:column;gap:8px;align-items:center;text-align:center;min-height:250px}.mcb>svg{font-size:66px;color:var(--t2)}.mcb h3{font-size:21px;color:var(--t1)}.mcb p{font:16px/1.15 'PT Sans Narrow';font-weight:700;color:var(--t2);min-height:37px}.mcb small{font:14px 'PT Mono';color:var(--t3)}.mcb .fz{display:grid;gap:5px;width:100%}.mcb .fz>div{min-width:0;display:flex;align-items:center;justify-content:space-between;gap:6px;padding:3px 9px;border-radius:3px;background:#0000002e;min-height:44px}.mcb .fz b{font:400 15px 'Russo One';color:var(--t2);text-align:left}.mcb .fz span{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:2px 7px;flex:0 1 auto;min-width:0}.mcb .fz u{text-decoration:none;display:flex;align-items:center;gap:3px;font:15px 'Russo One';color:var(--t2)}.mcb .fz .im{width:29px;height:29px}.mcb .bt{margin-top:auto;width:100%;font-size:17px}
.mcf{display:flex;gap:4px;width:100%}.mcf i{flex:1;height:8px;border-radius:2px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);overflow:hidden}.mcf i u{display:block;height:100%;background:#e0a83c}.mcf i.ok u{background:#a9c85a}
.mcw{grid-column:1/-1;display:grid;gap:9px}.mcw>div{display:grid;grid-template-columns:56px 1.1fr 2fr auto;gap:16px;align-items:center}.mcw>div>svg{font-size:50px;color:var(--zar)}.mcw h3{font-size:21px;color:var(--t1)}.mcw .ce{display:flex;flex-wrap:wrap;gap:6px 14px}.mcw .ce>span{display:flex;align-items:center;gap:6px;font:17px 'Russo One';color:var(--t1)}.mcw .ce .im{width:34px;height:34px}.mcw .ce .no{color:var(--zle)}
.mct.fra{grid-template-columns:repeat(3,1fr);align-content:start}.mce{display:flex;flex-direction:column;gap:10px}.mce{min-height:318px;justify-content:space-between}.mce .to{display:grid;grid-template-columns:104px minmax(0,1fr) auto;gap:15px;align-items:start}.mce .to .por{width:104px;height:130px;border-radius:3px;box-shadow:0 0 0 2px var(--b),0 3px 9px #0009;filter:saturate(.85)}.mce h3{font-size:20px;color:var(--t1);display:flex;gap:9px;align-items:center;margin:4px 0 7px}.mce h3 svg{font-size:27px;color:var(--b)}.mce .to small{display:block;font:16px/1.2 'PT Sans Narrow';font-weight:700;color:var(--t2);margin-top:5px}.mce .to small+small{color:var(--t3)}.mce .to b{font:400 26px 'Russo One';color:var(--t0)}
.mce .ba{position:relative;height:12px;border-radius:2px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);margin:2px 0 26px}.mce .ba>i{position:absolute;top:0;bottom:0;background:var(--b);border-radius:2px}.mce .ba>u{position:absolute;top:-3px;bottom:-3px;left:50%;width:2px;background:var(--p2)}.mce .ba>span{position:absolute;top:16px;transform:translateX(-50%);font-size:23px;color:var(--t2)}.mce .ba>span.on{color:var(--zar2);filter:drop-shadow(0 0 5px #ffb93a88)}
.mce .za{display:grid;grid-template-columns:48px 1fr auto;gap:12px;align-items:center;padding:8px 10px;border-radius:4px;background:#0000002e;min-height:64px}.mce .za .im,.mce .za>svg{width:46px;height:46px;font-size:38px;color:var(--t2)}.mce .za b{font:400 17px/1.1 'Russo One';color:var(--t1)}.mce .za small{display:block;font:15px 'PT Mono';color:#b3a67f}.mce .za .bt{min-height:40px;padding:0 15px;font-size:17px}
@media(max-width:980px){.mct.mes,.mcd{grid-template-columns:minmax(0,1fr)}.mct.fra{grid-template-columns:minmax(0,1fr)}.mct.sta{grid-template-columns:repeat(2,minmax(0,1fr))}.mcg{grid-template-columns:repeat(4,1fr)}.mcp{grid-template-columns:1fr}.mc5{grid-template-columns:repeat(3,1fr)}.mch .ho small{display:none}}@media(max-width:900px){.mch{flex-wrap:wrap;gap:6px;padding-right:44px}.mct>*{min-width:0}.mcr>*{min-width:0}}@media(max-width:600px){.mch .tb{min-height:36px;padding:0 10px;font-size:15px;gap:6px}.mch .ho{margin-left:0}.mc5{grid-template-columns:repeat(2,minmax(0,1fr))}.mct .dk,.mct .pp{padding:10px}.mcr{gap:8px;padding:5px 8px;grid-template-columns:30px minmax(0,1fr) auto}.mcn{flex-wrap:wrap}.mcn .ot{flex-basis:100%;justify-content:flex-start}}
`;
const TVAR: Record<string, string> = { odbory: 'hornik', armada: 'vojak', koop: 'obchodnik', verici: 'pop', vedci: 'vedkyne', vor: 'zek' };
const sk = (v: number) => (v > 0 ? '+' : '−') + Math.abs(Math.round(v));
type Zal = 'mesto' | 'svaz' | 'stavby' | 'frakce';
export function mocOkno(ui: Ui, zal: Zal = 'mesto', kde?: string) {
  const G = ui.G,
    e = ui.win('moc', '<div class="mcv"></div>', { cls: 'mocw' }).firstElementChild as HTMLElement;
  M.zmer(G);
  let z = zal,
    m = kde || (jeMale(S.city) ? M.spravovana()[0] || '' : obecM(S.city));
  // ——— město ———
  const mesto = () => {
    if (!m) return `<div class="mct"><div class="dk mck">${ic('map')}Nejdřív musíš do města.</div></div>`;
    const C = MESTO[m],
      c = M.hlavniZ(m),
      sv = sviti(m),
      tu = obecM(S.city) === m,
      L = [...new Set([...M.spravovana(), ...(jeMale(S.city) ? [] : [obecM(S.city)])])],
      zijeP = new Set(M.zijeProblem().map(q => q.m));
    if (!c) return '';
    const x = M.cisla(c),
      cil = M.cile(m),
      P = M.problemyM(m),
      r = M.rozsv(G, m);
    const cis = CISLA.map(q => {
      const v = Math.round(x[q.id]),
        d = cil[q.id].v - v,
        dob = q.id === 'strach' ? d < 0 : d > 0;
      return `<div style="--b:${q.bar}" ${T(q.cs, q.t, [...cil[q.id].z.map(([a, b]) => [a, sk(b), (q.id === 'strach' ? b < 0 : b > 0) ? 1 : -1] as any), ['spěje k', String(cil[q.id].v)]])}><div class="h">${ic(q.ic)}${q.cs}<b>${v}</b></div><div class="st"><i style="width:${v}%"></i><u style="left:${cil[q.id].v}%"></u></div>${Math.abs(d) > 4 ? `<span class="sm" style="color:${dob ? 'var(--dobre)' : 'var(--zle)'}">${d > 0 ? '▲' : '▼'}</span>` : ''}</div>`;
    }).join('');
    const radek = (ok: boolean, i: string, cs: string, pod: string, tl = '', tip = '') =>
      `<div class="mcr ${ok ? 'ok' : ''}" ${tip}>${ic(ok ? 'check' : i)}<div><b>${cs}</b>${pod}</div>${tl}</div>`;
    let stav = '';
    // Moskva: světlo dávají věže, ne vypínač. Kolik jich svítí, je vidět, dokud nesvítí všechny
    const V = r.veze,
      veze = V
        ? radek(
            V.ma >= V.chce,
            'vysilac',
            `Věže ${V.ma} ze ${V.chce}`,
            `<small>každá čtvrť se rozsvítí ze své věže</small><div class="li"><i style="width:${(V.ma / V.chce) * 100}%"></i></div>`,
            tu && V.ma < V.chce ? '<button class="bt" data-x="veze">Plán</button>' : '',
            T('Věže', 'Maják na střeše rozsvítí celou čtvrť. Trafostanice ani vedení odjinud tu nepomůžou.')
          )
        : '';
    if (V && !sv) stav = `<div class="dk"><div class="mcs">${veze}</div></div>`;
    else if (!sv && zhaslo(m)) {
      // město už svítilo a vzala si ho tma: hlavní vypínač nepomůže, chce to pojistky
      const C = cenaOpravy(m).slice(1);
      stav = `<div class="dk"><div class="mcs">${radek(
        false,
        'moon',
        'Pojistky jsou studené',
        '<small>město zhaslo a čeká</small>',
        `<button class="bt" data-x="${tu ? 'poj' : 'opr'}">${tu ? 'Dojít tam' : 'Co s tím'}</button>`,
        T(
          'Studené pojistky',
          tu ? 'Vyměň je u trafostanice, půl hodiny práce.' : 'Pošli opraváře, dojeď tam, nebo počkej, až si poradí.',
          tu ? C.map(([i, n]) => [ITEMS[i].cs, `${bezSverenych(i)} z ${n}`, bezSverenych(i) >= n ? 1 : -1] as any) : []
        )
      )}</div></div>`;
    } else if (!sv) {
      const ct = M.cenaTrafa(m),
        uk = tu && r.traf.ma < r.traf.chce ? `<button class="bt" data-x="trafo">Dojít tam</button>` : '';
      stav = `<div class="dk"><div class="mcs">${radek(
        r.traf.ma >= r.traf.chce,
        'sloup',
        'Trafostanice',
        `<small>${r.traf.ma} z ${r.traf.chce} bzučí</small>`,
        uk,
        T(
          'Trafostanice',
          'Bez nich proud do města neteče.',
          ct.map(([i, n]) => [ITEMS[i].cs, `${bezSverenych(i)} z ${n}`, bezSverenych(i) >= n ? 1 : -1] as any),
          'Najdeš je i na plánu města.'
        )
      )}
      ${radek(
        r.kw.ma >= r.kw.chce,
        'bolt',
        `Proud ${Math.round(r.kw.ma)} / ${r.kw.chce} kW`,
        `<div class="li"><i style="width:${clamp((r.kw.ma / r.kw.chce) * 100, 0, 100)}%"></i></div>`,
        '',
        T(
          'Proud',
          'Přebytek z dvora, zabrané elektrárny a vedení odjinud.',
          r.kw.z.map(([a, n]) => [a, Math.round(n) + ' kW', 1] as any),
          'Kotel dá 60, agregát 90 kW. Každá zabraná elektrárna 120 a každá kotelna 20, i druhá a třetí.'
        )
      )}
      ${
        r.ved && !r.ved.hotovo && r.kw.ma < r.kw.chce
          ? radek(
              false,
              'sloup',
              `Vedení, ${MESTO[r.ved.od].cs}`,
              `<small>${r.ved.km} km, přebytek ${Math.round(r.ved.ma)} kW</small>`,
              `<button class="bt" data-x="ved" ${M.mamNa(r.ved.co) ? '' : 'disabled'}>Natáhnout</button>`,
              T(
                'Vedení',
                'Přivede přebytek z města, které už svítí.',
                r.ved.co.map(([i, n]) => [ITEMS[i].cs, `${bezSverenych(i)} z ${n}`, bezSverenych(i) >= n ? 1 : -1] as any)
              )
            )
          : ''
      }
      ${M.jeHlavni(m) ? radek(!r.pan, 'crown', r.pan ? `Vládne ${SEFOVE[C.kraj].cs}` : 'Kraj nemá pána', `<small>${r.pan ? 'dokud tu je, zůstane tma' : 'nikdo ti nebrání'}</small>`, r.pan && tu ? `<button class="bt" data-x="pan">Kde sídlí</button>` : '') : ''}</div>
      <button class="bt ${r.jde ? 'g jde' : ''} mcz" style="width:100%;margin-top:11px" data-x="zap" ${r.jde && tu ? '' : 'disabled'} ${T(
        'Hlavní vypínač',
        r.jde ? 'Stačí ho zvednout.' : 'Nejdřív všechno nad ním.',
        [
          ['město bude platit', `${M.danPo(m)} ₽ denně`, 1],
          ['přijdou', 'lidé a obchod', 1],
          ['a taky', 'nájezdníci', -1]
        ] as any
      )}>${ic('bulb')}ROZSVÍTIT MĚSTO</button></div>`;
    } else {
      const d = M.dan(c),
        // klik na tu, která platí, ji zruší: ukáže se vždycky rozdíl proti tomu, co je teď
        // lidé ze slavností potřebují kam: spočítá se to dřív, než se vyhláška vydá
        bytyRadek = (v: string) => {
          if (v !== 'slavnost') return [];
          const n = M.mistProSlavnost(m);
          return [['volných míst', n < 0 ? 'nemáš tu dům ani osadu' : n || 'žádné, oprav vchod', n > 0 ? 1 : -1] as any];
        },
        danRadek = (v: string) => {
          const po = M.dan(c, c.vyhl === v ? '' : v);
          return po === d ? [] : [[c.vyhl === v ? 'daně po zrušení' : 'daně za den', `místo ${d} ₽ ${po} ₽`, po > d ? 1 : -1] as any];
        },
        st = M.sit(C.kraj);
      stav = `<div class="dk"><div class="mcs">${V && V.ma < V.chce ? veze : ''}${radek(
        true,
        'coin',
        `Daně ${d} ₽ denně`,
        `<small>${c.vyhl === 'tma' ? 'při zatemnění nikdo neplatí' : 'podle lidí a strachu'}</small>`,
        '',
        T('Daně', 'Chodí samy, každé ráno.', [
          ['lidé', Math.round(x.lide)],
          ['strach', Math.round(x.strach)]
        ])
      )}
      ${radek(
        st.ma >= st.chce,
        'bolt',
        st.ma >= st.chce ? 'Proudu je dost' : `Kraji chybí ${Math.ceil(st.chce - st.ma)} kW`,
        `<small>města chtějí ${st.chce} kW, kraj dá ${Math.round(st.ma)}</small><div class="li"><i style="width:${clamp((st.chce / Math.max(1, st.ma)) * 100, 0, 100)}%${st.chce > st.ma ? ';background:#e0563a' : ''}"></i></div>`,
        '',
        T(
          'Síť kraje',
          'Svítící města kraje se o proud dělí.',
          st.z.slice(0, 7).map(([a, n]) => [a, Math.round(n) + ' kW', 1] as any),
          'Když proud nestačí, číslo Proud klesá všem.'
        )
      )}</div>
      <h2 style="margin:13px 0 8px;font-size:19px;color:var(--t2)">Vyhláška</h2><div class="mcy">${VYHLASKY.map(v => `<button class="${c.vyhl === v.id ? 'on' : ''}" data-v="${v.id}" ${T(v.cs, v.plus[0].toUpperCase() + v.plus.slice(1) + '.', [['ale', v.minus, -1], ...bytyRadek(v.id), ...danRadek(v.id), ...CISLA.filter(q => v.c[q.id]).map(q => [q.cs, sk(v.c[q.id]!), (q.id === 'strach' ? v.c[q.id]! < 0 : v.c[q.id]! > 0) ? 1 : -1] as any)] as any, c.vyhl === v.id ? 'Platí. Klikem ji zrušíš.' : c.vyhl ? `Nahradí vyhlášku ${VYH[c.vyhl].cs}.` : 'Platí jen jedna, změnit jde kdykoliv.')}>${ic(v.ic)}<b>${v.cs}</b><small>${v.plus}</small><em>${v.minus}</em></button>`).join('')}</div></div>`;
    }
    return `<div class="mct mes"><div class="mcl"><div class="mcn"><span class="lm ${sv ? 'on' : ''}">${ic('bulb')}</span><div><h2>${C.cs}</h2><em>${KRAJ[C.kraj].cs}${M.jeHlavni(m) ? ', hlavní město' : ''}</em></div><div class="ot">${
      L.length > 1
        ? L.sort((a, b) => +zijeP.has(b) - +zijeP.has(a) || MESTO[a].cs.localeCompare(MESTO[b].cs, 'cs'))
            .map(
              id =>
                `<button class="mcm ${id === m ? 'on' : ''} ${sviti(id) ? 'lit' : ''}" data-m="${id}">${zijeP.has(id) ? ic('threat') : sviti(id) ? ic('bulb') : ''}${MESTO[id].cs}</button>`
            )
            .join('')
        : ''
    }</div></div><div class="mc5">${cis}</div>${stav}</div><div class="mcl">${P.length ? P.map(p => problem(p, tu, sv, P.length > 1)).join('') : problem(undefined, tu, sv)}${jine(m)}</div></div>`;
  };
  const ceny = (L: [string, number][], rub = 0) =>
    (rub
      ? `<span class="${S.rub < rub ? 'no' : ''}" ${T('Rubly', '', [
          ['stojí', rub + ' ₽'],
          ['máš', Math.floor(S.rub) + ' ₽']
        ])}>${rub} ₽</span>`
      : '') + L.map(([i, n]) => `<span class="${bezSverenych(i) < n ? 'no' : ''}">${im(i)}${n}</span>`).join('');
  /** Co by lidem pomohlo, od nejúčinnějšího. */
  const rady = (tu: boolean, kolik: number) =>
    M.rady(G, m)
      .slice(0, kolik)
      .map(q => {
        const C = CISLA.find(x => x.id === q.co)!,
          jde = q.kam === 'stavby' || q.kam === 'panske' || (tu && (q.kam === 'trh' || q.kam === 'dum'));
        return `<div>${ic(C.ic)}<div><b>${q.t}</b><small>${q.pod}</small></div><span ${T(C.cs, C.t, [
          ['teď spěje k', String(q.cil[0])],
          ['potom k', String(q.cil[1]), 1]
        ])}>${C.cs.toLowerCase()} ${sk(q.co === 'strach' ? -q.o : q.o)}</span>${
          jde
            ? `<button data-rada="${q.kam}" ${q.dum !== undefined ? `data-dum="${q.dum}"` : ''} ${q.kam === 'trh' ? T('Dojít na trh', 'Prodej to tam, ať to mají lidé. Vezmi odjinud, nebo vlastní výrobu.' + (q.zb === 'obili' ? ' Počítá se i chléb, mouka a konzervy.' : '')) : T({ stavby: 'Velké stavby', dum: 'Dojít tam', panske: 'Kraj na mapě' }[q.kam!])}>${ic({ trh: 'boots', stavby: 'jerab', dum: 'boots', panske: 'map' }[q.kam!])}</button>`
            : ''
        }</div>`;
      })
      .join('');
  /** `dva`: město trápí víc věcí najednou, tak se rady k nim už nevypisují. */
  const problem = (p: ProbS | undefined, tu: boolean, sv = true, dva = false) => {
    if (!p && sv) {
      const L = rady(tu, 7);
      return `<div class="pp mcq mra"><h3>${L ? 'Co by lidem pomohlo' : 'Lidem nic nechybí'}</h3>${L || `<div class="mck" style="color:#b3a37d">${ic('check')}Tohle město žije.</div>`}</div>`;
    }
    if (!p)
      return `<div class="pp mcq" style="flex:1"><div class="mck" style="color:#b3a37d">${`${ic('people')}Lidi tě tu neznají.<br>Přijdou, až rozsvítíš.`}</div></div>`;
    const D = PROBL[p.id];
    if (p.jak)
      return `<div class="pp mcq" style="flex:1"><div class="to">${ic(D.ic)}<div><h3>${D.cs}</h3><p>${p.jak === 'sila' ? D.sila[3] : p.jak === 'obchod' ? D.obchod[2] : D.tech[4]}</p></div></div><div class="mvy">${ic('check')}Vyřešeno</div>${dva ? '' : `<div class="mra">${rady(tu, 4)}</div>`}</div>`;
    const R = M.reseni(p),
      zb = Math.max(0, p.do - dayN()),
      t = R.tech,
      nej = t.dov,
      cis5 = CISLA.find(x => x.id === D.co)!,
      jeste = dva ? '' : rady(tu, 3);
    return `<div class="pp mcq" style="flex:1"><div class="to">${ic(D.ic)}<div><h3>${D.cs}</h3><p>${D.t}</p></div><div class="dn" ${T('Kolik zbývá', 'Pak se to vyřeší samo. Špatně.')}>${zb ? `<b>${zb}</b>${zb === 1 ? 'den' : zb < 5 ? 'dny' : 'dní'}` : '<b>dnes</b>'}</div></div>
    <div class="mopt">${ic(cis5.ic)}Dokud to trvá: ${cis5.cs.toLowerCase()} ${D.co === 'strach' ? '+' : '−'}22</div>
     <div class="mcc" data-p="${p.id}"><button data-r="sila" ${R.sila.ne ? 'data-off="1"' : ''} ${T(R.sila.cs, 'Cesta silou. Potěší armádu.', [['čeká tam', `${R.sila.n}×`, -1]], R.sila.ne)}>${ic('swords')}<b>${R.sila.cs}</b><span class="ce">${R.sila.n === 1 ? 'jeden soupeř' : R.sila.n + (R.sila.n < 5 ? ' soupeři' : ' soupeřů')}</span></button>
    <button data-r="obchod" ${R.obchod.ne ? 'data-off="1"' : ''} ${T(
      R.obchod.cs,
      R.obchod.dal ? 'Na dálku přes kooperativu, o polovinu dráž.' : 'Cesta obchodem. Potěší kooperativu.',
      R.obchod.zbo.map(([i, n]) => [ITEMS[i].cs, `${bezSverenych(i)} z ${n}`, bezSverenych(i) >= n ? 1 : -1] as any),
      R.obchod.ne
    )}>${ic('scales')}<b>${R.obchod.cs}</b><span class="ce">${ceny(R.obchod.zbo, R.obchod.rub)}</span></button>
    <button data-r="tech" ${t.ne ? 'data-off="1"' : ''} ${T(t.cs, 'Cesta technikou, na hodinu a půl. Když se nepovede, půlka materiálu je pryč.', [[t.kdo ? `${DOV[nej].cs}, ${t.kdo.split(' ')[0]}` : DOV[nej].cs, `${Math.round(t.um)} z ${t.min}`, t.um >= t.min ? 1 : -1], ...(t.sance !== t.zaklad ? [['štěstí', `${t.sance > t.zaklad ? '+' : '−'}${Math.abs(t.sance - t.zaklad)} %`, t.sance > t.zaklad ? 1 : -1]] : []), ...stestiR(t.sance, 'prihoda'), ...t.zbo.map(([i, n]) => [ITEMS[i].cs, `${bezSverenych(i)} z ${n}`, bezSverenych(i) >= n ? 1 : -1])] as any, t.ne)}>${ic('gears')}<b>${t.cs}</b><span class="ce">${ceny(t.zbo)}</span><span class="sa">${pct(t.sance, 'prihoda')}</span></button></div>${tu ? '' : `<small style="font:15px 'PT Mono';color:#b3a37d">Na místě by to bylo levnější.</small>`}${jeste ? `<div class="mra"><h4>Co ještě by pomohlo</h4>${jeste}</div>` : ''}</div>`;
  };
  const jine = (m0: string) => {
    // otevřené město v seznamu zůstává: kdyby zmizelo, posunulo by se pod myš jiné
    const L = M.zijeProblem();
    return L.some(p => p.m !== m0)
      ? `<div class="dk"><div class="mcs">${L.map(p => `<div class="mcr ${p.m === m0 ? 'on' : ''}" style="cursor:pointer" data-m="${p.m}">${ic(PROBL[p.id].ic)}<div><b>${MESTO[p.m].cs}</b><small>${PROBL[p.id].cs}</small></div><small>${doDni(p.do - dayN())}</small></div>`).join('')}</div></div>`
      : '';
  };
  // ——— Svaz ———
  const svaz = () => {
    const dl = KRAJE_SVAZU.map(k => {
      const s = M.krajStav(k.id),
        D = DAR[k.id];
      return `<div class="${s.cely ? 'cel' : ''} ${s.sviti ? 'lit' : ''}" data-k="${k.id}" ${T(
        k.cs,
        s.cely ? `Svítí celý. ${D.cs}: ${D.t}.` : `Až bude svítit celý: ${D.cs}, ${D.t}.`,
        [
          ['hlavní město ' + MESTO[s.hl].cs, s.hlavni ? 'svítí' : 'tma', s.hlavni ? 1 : -1],
          [
            'další města',
            `${Math.min(s.ostatni, s.cely ? 99 : M.KRAJ_OSTATNI)}${s.cely ? '' : ' z ' + M.KRAJ_OSTATNI}`,
            s.ostatni >= M.KRAJ_OSTATNI ? 1 : 0
          ],
          ['pán kraje', s.pan ? (s.pan > 0 ? 'padl' : 'šel do penze') : SEFOVE[k.id].cs, s.pan ? 1 : -1]
        ] as any,
        'Klik ukáže kraj na mapě.'
      )}><i class="tv"></i><b${k.cs.length > 14 ? ' style="font-size:13.5px"' : ''}>${k.cs}</b><div class="ri">${s.sviti}/${s.z}<span class="c"><span class="${s.hlavni ? 'y' : ''}">${ic('star')}</span><span class="${s.pan ? '' : 'r'}">${ic('crown')}</span>${s.cely ? `<span class="y">${ic(D.ic)}</span>` : ''}</span></div></div>`;
    }).join('');
    return `<div class="mct sva"><div class="mcg">${dl}</div><div class="mcd">${okraj()}<div class="dk">${plan()}</div><div class="dk mco">${osady()}</div></div></div>`;
  };
  /** Okraj světla: co zhaslo a na co tma sahá. Klik nabídne, co s tím. */
  const okraj = () => {
    const L = ohrozene();
    return L.length
      ? `<div class="dk"><div class="mcs">${L.map(
          o =>
            `<div class="mcr" style="cursor:pointer" data-tma="${o.m}" ${T(
              MESTO[o.m].cs,
              o.stav === 'tma'
                ? 'Tma. Světlo jde vrátit levněji než poprvé.'
                : o.jen
                  ? 'Lampy cukají. Zhasnout ale nezhasnou.'
                  : 'Sahá sem tma. Dá se podržet.',
              [
                ['posílá ji', o.jm],
                [o.stav === 'tma' ? 'samo se vrátí' : 'přijde', o.stav === 'tma' ? 'za ' + mn(o.za, 'den', 'dny', 'dní') : kdyTma(o.za)]
              ] as any
            )}>${ic(o.stav === 'tma' ? 'moon' : 'bulb')}<div><b>${MESTO[o.m].cs}</b><small>${o.stav === 'tma' ? (o.op ? 'opravář je na cestě' : 'tma') : o.jen ? 'lampy cukají' : o.p >= 100 ? 'vydrží' : slovoT(o.p)}</small></div></div>`
        ).join('')}</div></div>`
      : '';
  };
  /** Co už daly kraje, které svítí celé. */
  const dary = () =>
    `<div class="mdr">${KRAJE_SVAZU.map(k => {
      const D = DAR[k.id],
        ma = !!S.moc.kraje[k.id];
      return `<span class="${ma ? 'ma' : ''}" ${T(D.cs, D.t + '.', [[k.cs, ma ? 'svítí celý' : 'zatím ne', ma ? 1 : -1]] as any)}>${ic(D.ic)}</span>`;
    }).join('')}</div>`;
  let vzdat = false;
  /** Co už stojí a nikdo to neplánoval: jedním klikem se uzná. */
  const uznat = () =>
    M.hotoveDilo()
      .map(id => {
        const P = P5[id];
        return `<div class="mcr uzn">${ic(P.ic)}<div><b>${P.cil.replace('{n}', String(M.cilPlanu(id)))}</b><small>už hotovo: ${P.dar[2]}</small></div><button class="bt g" data-uznat="${id}" ${T('Uznat hotové dílo', 'Odměna navždy, i bez plánu. Zkušenosti a bod za rychlost dávají jen pětiletky.')}>${ic('check')}Uznat</button></div>`;
      })
      .join('');
  const plan = () => {
    const p = M.postupPlanu(),
      h = (k: string) => PLANY5.find(q => q.hacek[0] === k)!.hacek;
    if (p) {
      const zb = 28 - p.den;
      return `<div class="mcx">${ic(p.P.ic)}<h2>${p.P.cs}</h2><div class="li"><i style="width:${(p.ma / p.n) * 100}%"></i><span>${p.P.cil.replace('{n}', String(p.n))}: ${p.ma} z ${p.n}</span></div><div class="hk">${M.platne(
        S.moc.hacky
      )
        .map(k => `<span class="z">${ic(h(k)[1])}${h(k)[2]}</span>`)
        .join(
          ''
        )}<span class="d">${ic(p.P.dar[1])}${p.P.dar[2]}</span><span style="color:var(--t2)" ${T('Předčasně', 'Splň plán do 28 dní a dostaneš i bod vlastnosti.')}>${ic('clock')}${zb > 0 ? `předčasně ještě ${dni(zb)}` : zb === 0 ? 'předčasně ještě dnes' : 'na čas už to není'}</span></div><button class="bt vzdp" data-vzdat ${T('Vzdát plán', 'Háčky zmizí, dar nepřijde. Pak si vybereš jiný.')}>${ic('x')}${vzdat ? 'Opravdu vzdát?' : 'Vzdát'}</button></div>${uznat()}${dary()}`;
    }
    if (!M.petiletkaJde()) {
      const n = M.krajuCelych();
      return `<div class="mcx" style="opacity:.8">${ic('petiletka')}<h2>PĚTILETKA</h2><div class="li"><i style="width:${(n / M.PET_KRAJU) * 100}%"></i><span>${n} z ${M.PET_KRAJU} celých krajů</span></div><div class="hk"><span>Pak si začneš plánovat celou zemi.</span></div></div>${dary()}`;
    }
    return `${uznat()}<h2 style="font-size:20px;color:var(--t1);margin-bottom:9px">Pětiletka ${S.moc.hot.length + 1}: vyber plán</h2><div class="mcp">${M.nabidka()
      .map(id => {
        const P = P5[id],
          na = M.hackyNavic(id);
        return `<button data-p="${id}" ${T(
          P.cs,
          'Háček platí, dokud plán nesplníš. Odměna navždy.',
          na.map(k => ['navíc', h(k)[2], -1] as any)
        )}>${ic(P.ic)}<h3>${P.cs}</h3><b>${P.cil.replace('{n}', String(M.cilPlanu(id)))}</b><p class="z">${ic(P.hacek[1])}${P.hacek[2]}${na.length ? ` +${na.length}` : ''}</p><p class="d">${ic(P.dar[1])}${P.dar[2]}</p></button>`;
      })
      .join('')}</div>`;
  };
  const osady = () => {
    const L = O.osady(),
      ne = O.osadaNe(G),
      zde = jeMale(S.city) && !O.osada(S.city),
      ma = O.mamNaOsadu();
    let o = `<h2 style="font-size:19px;color:var(--t2)">Osady ${L.length || ''}</h2>`;
    if (zde)
      o += `<div class="mcr">${ic('stan')}<div><b>${misto(S.city)!.cs}</b><small>${ne || 'nech tu lidi, správce se najde'}</small></div>${
        ne
          ? ''
          : `<button class="bt" data-o="1" ${ma ? '' : 'disabled '}${T(
              'Založit osadu',
              'Zůstanou tu lidé a co vyrobí, pošlou domů.',
              O.CENA_OSADY.map(([i, n]) => [ITEMS[i].cs, `${bezSverenych(i)} z ${n}`, bezSverenych(i) >= n ? 1 : -1] as any)
            )}>Založit</button>`
      }</div>`;
    for (const id of L) {
      const v = O.vynosOsady(id),
        mm = misto(id);
      if (!mm) continue;
      o += `<div class="mcr ok" ${T(mm.cs, `Vede ji ${O.osada(id).kdo}. Jednou za týden pošle zprávu.`, v ? [[ITEMS[v[0]].cs, v[1] + ' denně', 1]] : [])}>${ic(jeMale(id) ? DRUH[(mm as Male).typ].ic || 'stan' : 'home')}<div><b>${mm.cs}</b><small>${v ? ITEMS[v[0]].cs.toLowerCase() + ' ' + v[1] + ' denně' : 'dvůr a sklad'}</small></div></div>`;
    }
    if (!L.length && !zde) o += `<div class="mck">${ic('stan')}Zabydli byt v jiném městě<br>nebo opuštěné místo.</div>`;
    return o;
  };
  // ——— velké stavby ———
  const stavby = () => {
    const L = S.moc.st.slice().sort((a, b) => +!!a.hotovo - +!!b.hotovo);
    return `<div class="mct sta">${STAVBY5.map(s => {
      const ne = M.stavbaNe(s, S.city),
        n = L.filter(x => x.id === s.id && x.hotovo).length;
      return `<div class="dk mcb" ${T(
        s.cs,
        s.t,
        s.f
          .map(
            ([cs], i) =>
              [
                `${i + 1}. ${cs}`,
                M.cenaFaze(s, i)
                  .map(([k, q]) => `${q}× ${ITEMS[k].cs.toLowerCase()}`)
                  .join(', ')
              ] as any
          )
          .concat([['staví se celkem', dni(s.f.reduce((a, _, i) => a + M.dobaFaze(s, i), 0)), prizen('vedci') >= 4 ? 1 : 0] as any]),
        'Materiál se vozí po částech.'
      )}>${ic(s.ic)}<h3>${s.cs}${n ? ` ${n}×` : ''}</h3><p>${s.t}</p><div class="fz">${s.f
        .map(
          ([cs], j) =>
            `<div><b>${cs}</b><span ${T(cs, 'Práce trvá, i když jsi jinde.', [...M.cenaFaze(s, j).map(([k, q]) => [ITEMS[k].cs, q] as any), ['trvá', dni(M.dobaFaze(s, j))]])}>${M.cenaFaze(
              s,
              j
            )
              .map(([k, q]) => `<u>${im(k)}${q}</u>`)
              .join('')}</span></div>`
        )
        .join(
          ''
        )}</div><small>${/^(už|jed|kol)/.test(ne) ? '' : !ne && s.id === 'trat' ? 'Odsud povede do města ' + misto(M.kamTrat(obecM(S.city))!)!.cs : s.kde}</small><button class="bt ${ne ? '' : 'g'}" data-s="${s.id}" ${ne ? 'disabled' : ''}>${ne ? (/^(už|jed|kol)/.test(ne) ? ne[0].toUpperCase() + ne.slice(1) : 'Tady ne') : 'Začít: ' + misto(obecM(S.city))!.cs}</button></div>`;
    }).join('')}<div class="mcw">${
      L.length
        ? L.map(x => {
            const s = ST5[x.id],
              tu = obecM(S.city) === x.m;
            if (x.hotovo)
              return `<div class="dk">${ic(s.ic)}<div><h3>${s.cs}</h3><small class="mono">${M.kdeStavba(x)}</small></div><div class="ce"><span style="color:var(--dobre)">${ic('check')}${s.t}</span></div>${x.id === 'kosmodrom' ? `<button class="bt g" data-rampa>Rampa</button>` : '<span></span>'}</div>`;
            const C = M.cenaFaze(s, x.f);
            return `<div class="dk">${ic(s.ic)}<div><h3>${s.cs}</h3><small class="mono">${M.kdeStavba(x)}: ${s.f[x.f][0].toLowerCase()}</small><div class="mcf" style="margin-top:7px">${s.f.map((_, i) => `<i class="${i < x.f ? 'ok' : ''}"><u style="width:${i < x.f ? 100 : i > x.f ? 0 : x.do ? 100 : (C.reduce((a, [k, n]) => a + Math.min(1, (x.dano[k] || 0) / n), 0) / C.length) * 100}%"></u></i>`).join('')}</div></div>${
              x.do
                ? `<div class="ce"><span>${ic('clock')}Staví se, ještě ${dni(Math.max(1, x.do - dayN()))}</span></div><span></span>`
                : `<div class="ce">${C.map(
                    ([k, n]) =>
                      `<span class="${(x.dano[k] || 0) >= n ? '' : 'no'}" ${T(ITEMS[k].cs, '', [
                        ['navezeno', `${Math.min(n, x.dano[k] || 0)} z ${n}`],
                        ['po ruce', bezSverenych(k)]
                      ])}>${im(k)}${Math.min(n, x.dano[k] || 0)}/${n}</span>`
                  ).join(
                    ''
                  )}</div><button class="bt g" data-w="${S.moc.st.indexOf(x)}" ${tu && C.some(([k, n]) => (x.dano[k] || 0) < n && bezSverenych(k) > 0) ? '' : 'disabled'} ${T('Navézt', tu ? 'Vezme, co je ve skladu, v batohu a v autech.' : `Musíš být ve městě ${misto(x.m)!.cs}.`)}>Navézt</button>`
            }</div>`;
          }).join('')
        : `<div class="mck" style="display:flex;padding:22px">${ic('jerab')}Zatím se nestaví nic velkého.</div>`
    }</div></div>`;
  };
  // ——— frakce ———
  const frakce = () =>
    `<div class="mct fra">${FRAKCE.map(F => {
      const n = prizenN(F.id),
        k = prizen(F.id),
        z = M.maKlid(F.id) ? null : M.zadost(F.id),
        st = z && M.stavZadosti(F.id),
        zb = z ? z.do - dayN() : 0,
        kl = M.maKlid(F.id) ? S.moc.zad[F.id].do - dayN() + 1 : 0;
      return `<div class="dk mce" style="--b:${F.bar}"><div class="to">${por(TVAR[F.id])}<div><h3>${ic(F.ic)}${F.cs}</h3><small>chtějí ${F.chce}</small><small ${T('Soupeři', 'Co pomůže jedněm, vadí druhým.')}>nemají rádi: ${FR[F.proti].cs.toLowerCase()}</small></div><b ${T('Přízeň', 'Roste skutky a dary.', [['soupeří s', FR[F.proti].cs, -1]], 'Když pomůžeš jedněm, druhým to vadí.')}>${n > 0 ? '+' : n < 0 ? '−' : ''}${Math.abs(n)}</b></div>
      <div class="ba"><i style="${n >= 0 ? `left:50%;width:${n / 2}%` : `right:50%;width:${-n / 2}%`}"></i><u></u>${F.da.map(([i, t], j) => `<span class="${j < k ? 'on' : ''}" style="left:${50 + STUPNE_F[j] / 2}%" ${T(t[0].toUpperCase() + t.slice(1), j < k ? 'Už platí.' : `Od přízně ${STUPNE_F[j]}.`)}>${ic(i)}</span>`).join('')}</div>
      ${
        z
          ? `<div class="za">${z.i ? im(z.i) : ic(F.ic)}<div><b>${z.i ? `${it(z.i).cs} ${z.n}×` : F.skutek[z.s!][2](z.n)}</b><small>${st!.ma} z ${z.n}, ${doDni(zb)}</small></div><button class="bt ${st!.jde ? 'g' : ''}" data-f="${F.id}" ${st!.jde ? '' : 'disabled'} ${T(z.i ? 'Dát' : 'Nahlásit splnění', (st!.jde ? '' : z.i ? procChybi(z.i, z.n) + ' ' : `Zatím ${st!.ma} z ${z.n}. `) + M.zaZadost(F.id))}>${z.i ? 'Dát' : 'Nahlásit'}</button></div>`
          : `<div class="za" style="opacity:.7">${ic('check')}<div><b>Jsou spokojení</b><small>další prosba za ${dni(kl)}</small></div></div>`
      }</div>`;
    }).join('')}</div>`;
  const tab = (id: Zal, i: string, cs: string, n = 0) =>
    `<button class="tb ${z === id ? 'on' : ''}" data-z="${id}">${ic(i)}${cs}${n ? `<b>${n}</b>` : ''}</button>`;
  /** Karta nad seznamem je u každého města jinak vysoká: řádek, na který se kliklo, přesto zůstane pod myší. */
  const drzRadek = (y: number) => {
    const w = e.querySelector<HTMLElement>('.mct'),
      r = w?.querySelector<HTMLElement>('.mcs .mcr.on'),
      kus = () => Math.round(r!.getBoundingClientRect().top - y);
    if (!w || !r) return;
    w.scrollTop += kus();
    const d = kus(),
      dk = r.closest<HTMLElement>('.dk')!;
    if (d < 0) dk.style.marginTop = -d + 'px';
    else if (d > 0) {
      dk.style.marginBottom = d + 'px';
      w.scrollTop += d;
    }
  };
  const kresli = () => {
    // sleva mohla mezitím doplatit rozestavěnou fázi
    if (M.rozbehniStavby()) audio.sfx('build');
    // co se posouvá zvlášť, zůstane po překreslení, kde bylo: i řada měst nahoře
    const POSUV = ['.mct', '.mcn .ot', '.mco'],
      sc = POSUV.map(q => e.querySelector(q)?.scrollTop || 0);
    e.innerHTML = `<div class="mch">${tab('mesto', 'bulb', 'Město', M.zijeProblem().length)}${tab('svaz', 'map', 'Svaz', (M.petiletkaJde() && !S.moc.p5 ? 1 : 0) + M.hotoveDilo().length)}${tab('stavby', 'jerab', 'Stavby')}${tab('frakce', 'hand', 'Frakce', FRAKCE.filter(f => !M.maKlid(f.id) && S.moc.zad[f.id] && M.stavZadosti(f.id).jde).length)}<div class="ho" ${T(
      M.hodnost(),
      'Tvoje postavení ve Svazu.',
      [
        ['svítí měst', M.kolikSviti()],
        ['celých krajů', M.krajuCelych()],
        ['pětiletek', S.moc.hot.length]
      ] as any
    )}>${ic('crown')}${M.hodnost()}</div></div>${z === 'mesto' ? mesto() : z === 'svaz' ? svaz() : z === 'stavby' ? stavby() : frakce()}`;
    POSUV.forEach((q, i) => {
      const t = e.querySelector(q);
      if (t && sc[i]) t.scrollTop = sc[i];
    });
    e.querySelectorAll('.mcg [data-k]').forEach(q =>
      q.querySelector('.tv')!.replaceWith(Object.assign(krajObr((q as HTMLElement).dataset.k!), { className: 'tv' }))
    );
  };
  kresli();
  e.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    ev.stopPropagation();
    let x = q('[data-z]');
    if (x) {
      z = x.dataset.z as Zal;
      audio.sfx('paper', { vol: 0.6 });
      return kresli();
    }
    if ((x = q('[data-tma]'))) {
      const o = coSTmou(G, x.dataset.tma!);
      if (!o) return kresli();
      ui.close();
      return void ui.situace(o as any, 'mesto');
    }
    if ((x = q('[data-m]'))) {
      const y = x.matches('.mcr') ? x.getBoundingClientRect().top : 0;
      m = x.dataset.m!;
      z = 'mesto';
      audio.sfx('click', { vol: 0.5 });
      kresli();
      if (y) drzRadek(y);
      return;
    }
    if ((x = q('[data-k]'))) {
      ui.close();
      return ui.mapaKraj(x.dataset.k!);
    }
    if ((x = q('[data-v]'))) {
      M.vyhlas(G, m, x.dataset.v!);
      podleVyhlasky(G);
      return kresli();
    }
    if ((x = q('[data-r]'))) {
      const p = M.problemyM(m).find(p => p.id === (x!.closest('[data-p]') as HTMLElement | null)?.dataset.p && !p.jak);
      if (!p) return kresli();
      if (x.dataset.off) return void audio.sfx('locked', { vol: 0.35 });
      const jak = x.dataset.r!;
      if (jak === 'obchod') {
        if (M.zaplatProblem(G, p)) ui.toast(PROBL[p.id].obchod[2], PROBL[p.id].ic, 2);
      } else if (jak === 'tech') {
        const v = M.opravProblem(G, p);
        if (v === false) ui.toast('Nepovedlo se. Půlka materiálu je pryč', 'x', -1);
        else if (v) ui.toast(PROBL[p.id].tech[4], PROBL[p.id].ic, 2);
      } else {
        ui.close();
        return silou(ui, p);
      }
      ui.hud();
      return kresli();
    }
    if ((x = q('[data-x]'))) {
      if (x.disabled) return;
      const a = x.dataset.x!;
      if (a === 'veze') {
        ui.close();
        return ui.mapaPlan();
      }
      if (a === 'ved') {
        if (M.postavVedeni(G, m)) ui.toast('Vedení stojí. Dráty zpívají', 'sloup', 2);
        ui.hud();
        return kresli();
      }
      if (a === 'opr') {
        const o = coSTmou(G, m);
        ui.close();
        return void (o && ui.situace(o as any, 'mesto'));
      }
      ui.close();
      if (a === 'poj') return naVlaku() ? zvenku(G as any, () => dojdi(G as any, 'trafo0')) : dojdi(G, 'trafo0');
      if (a === 'zap') return void zapni(ui);
      if (a === 'trafo') {
        if (naVlaku()) return zvenku(G as any, () => dojdi(G as any, 'trafo0'));
        const k = (G.city.trafo || []).findIndex((_, i) => !((G.c.trafo || 0) & (1 << i)));
        if (k >= 0) dojdi(G, 'trafo' + k);
        else ui.toast('Zbylé stojí v jiné čtvrti', 'map', 1);
      } else if (a === 'pan') ukazSidlo(ui);
      return;
    }
    if ((x = q('[data-rada]'))) {
      const kam = x.dataset.rada!;
      if (kam === 'stavby') {
        z = 'stavby';
        audio.sfx('paper', { vol: 0.6 });
        return kresli();
      }
      ui.close();
      // trh vede ten, kdo na něm stojí: dojde se k němu pěšky jako odjinud, okno na dálku by z něj dělalo kulisu
      if (kam === 'trh') return dojdi(G, 'trh');
      if (kam === 'panske') return ui.mapaKraj(MESTO[m].kraj);
      const en = G.city.entries.find(q => q.b === +x!.dataset.dum!);
      if (en) keDverim(G, en);
      return;
    }
    if (q('[data-rampa]')) return ui.rampa();
    if ((x = q('[data-uznat]'))) {
      const P = P5[x.dataset.uznat!];
      if (M.uznejDilo(G, P.id)) ui.banner(P.cs, P.dar[2]);
      return kresli();
    }
    if ((x = q('[data-vzdat]'))) {
      if (!vzdat) {
        vzdat = true;
        return kresli();
      }
      vzdat = false;
      M.vzdejPlan(G);
      audio.sfx('paper');
      ui.hud();
      return kresli();
    }
    if ((x = q('[data-p]'))) {
      M.zacniPlan(G, x.dataset.p!);
      ui.banner(P5[x.dataset.p!].cs, `Pětiletka ${S.moc.hot.length + 1} začíná`);
      return kresli();
    }
    if ((x = q('[data-o]'))) {
      if (!x.disabled && O.zalozOsadu(G)) {
        ui.close();
        ui.banner('Nová osada', misto(S.city)!.cs);
        ui.hud();
      }
      return;
    }
    if ((x = q('[data-s]'))) {
      if (x.disabled) return;
      const s = M.zacniStavbu(G, ST5[x.dataset.s!]);
      if (s) ui.toast('Staveniště je označené', 'jerab', 2);
      return kresli();
    }
    if ((x = q('[data-w]'))) {
      if (x.disabled) return;
      const n = M.navez(G, S.moc.st[+x.dataset.w!]);
      if (n) ui.toast(`Navezeno: ${ks(n)}`, 'jerab', 1);
      ui.hud();
      return kresli();
    }
    if ((x = q('[data-f]'))) {
      if (x.disabled) return;
      if (M.splnZadost(G, x.dataset.f!)) ui.toast(`${FR[x.dataset.f!].cs}: děkujeme`, FR[x.dataset.f!].ic, 2);
      ui.hud();
      return kresli();
    }
  });
}
/** Z domu vyjde ven a teprve pak zvedne hlavní vypínač. */
async function zapni(ui: Ui) {
  const G = ui.G;
  if (G.floor) {
    const kdo = G.hrozi();
    if (kdo) return ui.toast(`Teď ne, je tu ${kdo.name || kdo.foe!.cs}`, 'threat', -1);
    if (!G.isHome() && G.floor.f !== 0) return ui.toast('Nejdřív vyjdi ven', 'exit', -1);
    G.exit();
    for (let i = 0; i < 80 && (G.floor || G.lock); i++) await new Promise(r => setTimeout(r, 60));
    await new Promise(r => setTimeout(r, 350));
  }
  await rozsvitScena(G);
}
/** Problém silou: soupeři přijdou, po výhře je vyřešeno. */
export async function silou(ui: Ui, p: ProbS) {
  const G = ui.G,
    R = M.reseni(p).sila,
    // kdyby mezitím hráč otevřel starší den, tenhle boj už do něj nepatří
    hra = S;
  if (G.floor) {
    if (!G.isHome() && G.floor.f !== 0) return ui.toast('Nejdřív vyjdi ven', 'exit', -1);
    G.exit();
    for (let i = 0; i < 80 && (G.floor || G.lock); i++) await new Promise(r => setTimeout(r, 60));
    await new Promise(r => setTimeout(r, 500));
  }
  if (G.mode !== 'volno' || G.floor) return;
  ui.banner(R.cs, PROBL[p.id].cs);
  await new Promise(r => setTimeout(r, 1200));
  if (G.mode !== 'volno' || S !== hra) return;
  // boj, který začal včas, platí, i kdyby skončil po půlnoci
  M.pustilSe(p, 180);
  G.poVyhre = () => {
    M.vyreseno(G, p, 'sila');
    ui.toast(PROBL[p.id].sila[3], PROBL[p.id].ic, 2);
  };
  G.jump(R.foe, Math.min(8, R.n), true);
}
/** Ukáže na plánu města vchod, za kterým pán kraje sídlí. */
function ukazSidlo(ui: Ui) {
  const G = ui.G,
    k = G.c.sef;
  if (!k) return ui.toast('Sídlí v jiné čtvrti', 'crown', 0);
  if (!G.c.tips.some(t => t.key.startsWith(k + '/'))) G.c.tips.push({ key: kdeSidli(G)!, ic: 'crown' });
  G.save();
  ui.mapaPlan();
}
/** Trafostanice ve městě, které si vzala tma: vymění se pojistka a svítí se dál. */
function nahodPop(ui: Ui, p: { x: number; z: number }) {
  const G = ui.G,
    C = cenaOpravy(obecM(S.city)).slice(1),
    jde = M.mamNa(C),
    e = ui.popAt(
      [p.x, 2, p.z],
      `<h3>${ic('moon')}Pojistky jsou studené</h3><button class="bt ${jde ? 'g' : ''}" style="width:100%;min-height:48px" ${
        jde
          ? T('Vyměnit pojistky', C.map(([i, n]) => ITEMS[i].cs + ' ' + n + '×').join(', ') + ' a půl hodiny práce.')
          : `disabled ${T('Vyměnit', coChybi(bezSverenych, C))}`
      }>${ic('bulb')}Nahodit světlo</button>`,
      'trafo'
    );
  e.querySelector('button')!.addEventListener('click', async ev => {
    ev.stopPropagation();
    ui.close();
    if (!M.mamNa(C)) return;
    G.lock = true;
    G.me.play('search');
    audio.sfx('svar');
    const cele = await ui.busy(1800, 'Měním pojistky');
    G.lock = false;
    G.me.play('idle');
    if (cele === false || G.mode !== 'volno') return;
    if (!M.mamNa(C)) return ui.toast('Materiál mezitím došel', 'x', -1);
    M.vezmi(C);
    void vratScena(G, 30);
  });
}
/** Okénko u trafostanice: oprava, nebo hlavní vypínač. */
export function trafoPop(ui: Ui, i: number) {
  const G = ui.G,
    n = (G.city.trafo || [])[i],
    p = G.city.props[n];
  if (!p) return;
  const ok = !!((G.c.trafo || 0) & (1 << i)),
    r = M.rozsv(G, S.city),
    C = M.cenaTrafa(),
    jde = M.mamNa(C);
  if (sviti()) return ui.toast('Bzučí. Město svítí', 'bolt', 1);
  if (zhaslo(S.city)) return nahodPop(ui, p);
  const e = ui.popAt(
    [p.x, 2, p.z],
    `<h3>${ic('bolt')}Trafostanice ${r.traf.ma} z ${r.traf.chce}</h3><div class="pp" style="padding:10px 12px;margin-bottom:8px;min-width:270px">${
      ok
        ? `<div class="mono" style="font-size:16px">${r.jde ? 'Všechno je připravené.' : 'Bzučí. Ještě chybí:'}</div>${r.jde ? '' : `<div style="font:17px 'Russo One';margin-top:7px;display:grid;gap:4px">${r.traf.ma < r.traf.chce ? `<span>trafostanice ${r.traf.ma} z ${r.traf.chce}</span>` : ''}${r.kw.ma < r.kw.chce ? `<span>proud ${Math.round(r.kw.ma)} z ${r.kw.chce} kW</span>` : ''}${r.pan ? '<span>vládne tu pán kraje</span>' : ''}</div>`}`
        : `<div style="display:flex;gap:14px;flex-wrap:wrap">${C.map(
            ([k, q]) =>
              `<span style="display:flex;align-items:center;gap:6px;font:18px 'Russo One';${bezSverenych(k) < q ? 'color:var(--zle)' : ''}" ${T(
                ITEMS[k].cs,
                '',
                [
                  ['po ruce', bezSverenych(k)],
                  ['potřeba', q]
                ]
              )}><span style="width:40px;height:40px;display:inline-block">${im(k)}</span>${bezSverenych(k)}/${q}</span>`
          ).join('')}</div>`
    }</div><button class="bt ${ok ? (r.jde ? 'g' : '') : jde ? 'g' : ''}" style="width:100%;min-height:48px" ${ok ? '' : jde ? T('Opravit', '', [trvaR(M.TRAFO_MIN)]) : `disabled ${T('Opravit', coChybi(bezSverenych, C))}`}>${ok ? (r.jde ? 'ROZSVÍTIT MĚSTO' : 'Co ještě chybí') : 'Opravit'}</button>`,
    'trafo'
  );
  const im0 = e.querySelectorAll('.im');
  im0.forEach(x => ((x as HTMLElement).style.cssText += ';width:40px;height:40px;display:block'));
  e.querySelector('button')!.addEventListener('click', async ev => {
    ev.stopPropagation();
    ui.close();
    if (ok) return r.jde ? void rozsvitScena(G) : mocOkno(ui);
    G.lock = true;
    G.me.play('search');
    audio.sfx('svar');
    const cele = await ui.busy(2200, 'Opravuju');
    G.lock = false;
    G.me.play('idle');
    if (cele === false || G.mode !== 'volno') return;
    const v = M.opravTrafo(G, i, M.TRAFO_MIN);
    if (v) return ui.toast(v, 'x', -1);
    p.on = false;
    rozsvitLampu(G.city, p);
    G.view.rechunk(p);
    G.outLamps();
    G.e.flash = 0.25;
    audio.sfx('pojistky');
    audio.sfx('light_on');
    const t = M.trafa(S.city);
    ui.toast(t.ma >= t.chce ? 'Všechny trafostanice bzučí' : `Trafostanice ${t.ma} z ${t.chce}`, 'bolt', 2);
    G.checkGoals();
    G.save();
    ui.hud();
  });
}
void has;
void pan;
