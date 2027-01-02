// Karetní stůl: durak. Karty leží, létají a otáčejí se jako opravdové; hraje se klikem, nebo přetažením na stůl.
import { audio } from '../audio/audio';
import { hash, R } from '../core/rng';
import { S, clamp, mod, type Crew, type St } from '../core/state';
import { hod, sance } from '../core/stesti';
import { BARVY, JMENO_H, RECI, RUBY, TVARE, type StulD } from '../data/karty';
import type { Hra } from '../game/base';
import { CS_H, barva, chycen, hodnota, rozdej, rozmysli, smi, zahraj, type Hra as Partie, type Styl } from '../game/durak';
import {
  SLOVO,
  castky,
  dohraj,
  jehoVeci,
  maSlovo,
  mojeVeci,
  spoluhraci,
  stulU,
  styl,
  uzHral,
  vloz,
  zNpc,
  type Sazka,
  type Spoluhrac
} from '../game/karty';
import { odhal, veta } from '../game/lide';
import { novyDen } from '../game/people';
import type { Unit } from '../game/units';
import { promluv } from './hlas';
import { el, ic, im, itm, por, porCss } from './kit';
import { T } from './rozhovor';
import type { Ui } from './ui';

// ——— kresba karet ———
const ZNAK = [
  'M50 6C62 30 92 44 92 66c0 15-11 23-22 23-7 0-12-3-15-8 1 8 4 12 9 15H36c5-3 8-7 9-15-3 5-8 8-15 8C19 89 8 81 8 66 8 44 38 30 50 6z',
  'M50 7c13 0 22 9 22 21 0 7-3 12-8 16 3-1 6-2 9-2 12 0 21 9 21 21s-9 21-21 21c-8 0-14-4-18-10 1 10 4 18 10 22H35c6-4 9-12 10-22-4 6-10 10-18 10C15 84 6 75 6 63s9-21 21-21c3 0 6 1 9 2-5-4-8-9-8-16C28 16 37 7 50 7z',
  'M50 4c10 18 21 32 34 46-13 14-24 28-34 46C40 78 29 64 16 50 29 36 40 22 50 4z',
  'M50 92C28 72 7 55 7 33 7 18 18 8 30 8c9 0 16 5 20 13C54 13 61 8 70 8c12 0 23 10 23 25 0 22-21 39-43 59z'
];
const znak = (b: number, s = '') => `<svg viewBox="0 0 100 100" style="fill:${BARVY[b].c};${s}"><path d="${ZNAK[b]}"/></svg>`;
/** Kde na kartě sedí znaky u šestky až desítky, v procentech. */
const OKA: [number, number][][] = [
  [[31, 22], [69, 22], [31, 50], [69, 50], [31, 78], [69, 78]],
  [[31, 22], [69, 22], [50, 36], [31, 50], [69, 50], [31, 78], [69, 78]],
  [[31, 22], [69, 22], [50, 36], [31, 50], [69, 50], [50, 64], [31, 78], [69, 78]],
  [[31, 19], [69, 19], [31, 39.5], [69, 39.5], [50, 50], [31, 60.5], [69, 60.5], [31, 81], [69, 81]],
  [[31, 19], [69, 19], [50, 29], [31, 39.5], [69, 39.5], [31, 60.5], [69, 60.5], [50, 71], [31, 81], [69, 81]]
]; // prettier-ignore
export function lic(k: number): string {
  const b = barva(k),
    h = hodnota(k),
    roh = `<b style="color:${BARVY[b].c}">${CS_H[h]}${znak(b)}</b>`;
  let stred = '';
  if (h < 5) stred = OKA[h].map(([x, y]) => znak(b, `left:${x}%;top:${y}%${y > 51 ? ';rotate:180deg' : ''}`)).join('');
  else if (h < 8) {
    const p = `<i style="${porCss(TVARE[b][h - 5])}"></i>`;
    stred = `<div class="fig" style="--ti:${BARVY[b].tint}">${p}${p}<u></u>${znak(b)}${znak(b)}</div>`;
  } else
    stred = `<div class="eso" style="--ti:${BARVY[b].tint}"><i style="${porCss(TVARE[b][3], true)}"></i></div>${znak(b, 'left:50%;top:84%;width:21%')}`;
  return `<div class="li">${roh}${stred}<b class="dl" style="color:${BARVY[b].c}">${CS_H[h]}${znak(b)}</b></div>`;
}
const svg = (w: number, h: number, t: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${t}</svg>`)}")`;
/** Rub karet: opakovaný vzor v rámečku. */
export function rubCss(n: number): string {
  const { a, b, v } = RUBY[n % RUBY.length],
    c = `fill='none' stroke='${b}'`,
    V = {
      mriz: svg(16, 16, `<path d='M0 8L8 0l8 8-8 8z' ${c} stroke-width='1.1'/><path d='M8 5.4L10.6 8 8 10.6 5.4 8z' fill='${b}'/>`),
      mraz: svg(
        22,
        22,
        `<g ${c} stroke-width='1' stroke-linecap='round'><path d='M11 3v16M4 7l14 8M4 15l14-8M9 4.6l2 1.8 2-1.8M9 17.4l2-1.8 2 1.8'/></g><circle cx='0' cy='0' r='1.3' fill='${b}'/><circle cx='22' cy='22' r='1.3' fill='${b}'/>`
      ),
      tajga: svg(
        18,
        22,
        `<path d='M9 2l4 6h-2l4 6h-2.5l3.5 5H2l3.500-5H3l4-6H5z' fill='${b}' opacity='.85'/><path d='M8.200 19h1.600v3H8.200z' fill='${b}'/>`
      ),
      koberec: svg(
        24,
        24,
        `<g ${c} stroke-width='1.300'><path d='M12 1l11 11-11 11L1 12z'/><path d='M12 6l6 6-6 6-6-6z'/><path d='M0 5V0h5M19 0h5v5M24 19v5h-5M5 24H0v-5'/></g><path d='M12 10l2 2-2 2-2-2z' fill='${b}'/>`
      ),
      vlny: svg(20, 10, `<g ${c} stroke-width='1'><path d='M0 10a10 10 0 0 1 20 0M3.500 10a6.500 6.500 0 0 1 13 0M7 10a3 3 0 0 1 6 0'/></g>`)
    }[v];
  return `background:${V} center,${a};--rb:${b};--ra:${a}`;
}
export const KARTYCSS = `
.w.krt{padding:0;overflow:hidden;border-radius:10px}.w.krt>.in{padding:0}
.kst{position:relative;width:min(1180px,calc(var(--vw)*96));height:min(700px,calc(var(--vh)*92));overflow:hidden;user-select:none;background:#120f0a;perspective:1500px}
.kst .sul{position:absolute;inset:0}.kst .sul.jede{inset:-5px;animation:ksjede 1.13s infinite}
@keyframes ksjede{0%,100%{transform:none}8%{transform:translate(.8px,-1.200px)}16%{transform:translate(-.4px,.6px)}50%{transform:translate(-.8px,-.5px) rotate(.03deg)}}
.kst .t-voskovka{background:radial-gradient(90% 60% at 24% 18%,#ffffff17,#0000 60%),radial-gradient(70% 50% at 82% 78%,#00000038,#0000 70%),linear-gradient(97deg,#0000 31%,#00000026 31.300%,#ffffff12 31.900%,#0000 33%,#0000 67.200%,#00000022 67.500%,#ffffff10 68.100%,#0000 69%),repeating-linear-gradient(0deg,#3d6a7a99 0 42px,#0000 42px 84px),repeating-linear-gradient(90deg,#3d6a7a99 0 42px,#0000 42px 84px),#d8ccab;filter:saturate(.8) brightness(.66)}
.kst .t-voskovka:after{content:'';position:absolute;inset:0;background:${svg(84, 84, `<g fill='#a8402f'><circle cx='63' cy='56' r='3.400'/><circle cx='68.700' cy='60.200' r='3.400'/><circle cx='66.500' cy='66.900' r='3.400'/><circle cx='59.500' cy='66.900' r='3.400'/><circle cx='57.300' cy='60.200' r='3.400'/></g><circle cx='63' cy='62' r='2.600' fill='#e2b04a'/><path d='M52 71q5-1 7-6M74 71q-5-1-7-6' fill='none' stroke='#4d6b3a' stroke-width='1.800' stroke-linecap='round'/>`)};opacity:.85}
.kst .t-vlak,.kst .t-bedna{background:repeating-linear-gradient(90deg,#0000 0 178px,#0009 178px 181px,#ffffff0d 181px 183px),repeating-linear-gradient(91.200deg,#0000 0 5px,#0000001c 5px 7px,#0000 7px 13px,#ffffff08 13px 14px),linear-gradient(#5b3a20,#432813)}
.kst .t-bedna{background:repeating-linear-gradient(0deg,#0000 0 138px,#000b 138px 143px,#ffffff10 143px 145px),repeating-linear-gradient(.700deg,#0000 0 6px,#00000022 6px 8px,#0000 8px 15px),linear-gradient(90deg,#4d5232,#3a3f27)}
.kst .t-bedna:after{content:'7,62 · 880 шт.';position:absolute;left:6%;bottom:19%;font:400 46px 'Russo One';color:#0f110a;opacity:.42;transform:rotate(-2deg);letter-spacing:3px}
.kst .t-ohen{background:repeating-linear-gradient(90deg,#ffffff07 0 1px,#0000 1px 4px),repeating-linear-gradient(0deg,#0000001f 0 1px,#0000 1px 4px),linear-gradient(90deg,#0000 7%,#8a2f22 7% 10%,#0000 10% 11.500%,#c7b98d 11.500% 12.200%,#0000 12.200% 87.800%,#c7b98d 87.800% 88.500%,#0000 88.500% 90%,#8a2f22 90% 93%,#0000 93%),linear-gradient(#4a5148,#3b423b)}
.kst .t-sukno{background:repeating-linear-gradient(45deg,#ffffff05 0 1px,#0000 1px 3px),repeating-linear-gradient(-45deg,#0000001a 0 1px,#0000 1px 3px),radial-gradient(circle at 50% 45%,#23664a,#164230);box-shadow:inset 0 0 0 15px #4a2a15,inset 0 0 0 17px #c79a4c,inset 0 0 26px 18px #0009}
.kst .svt{position:absolute;inset:0;pointer-events:none;background:radial-gradient(58% 66% at 50% 47%,color-mix(in srgb,var(--sv) 30%,#0000),#0000 62%),radial-gradient(74% 82% at 50% 47%,#0000 42%,#080603cc 88%,#050402f2);mix-blend-mode:normal}
.kst .svt:before{content:'';position:absolute;inset:0;background:radial-gradient(40% 46% at 50% 44%,var(--sv),#0000);opacity:.2;mix-blend-mode:screen}
.kst .svt.mih{animation:ksmih 2.700s infinite}@keyframes ksmih{0%,100%{opacity:1}11%{opacity:.93}19%{opacity:.985}37%{opacity:.91}44%{opacity:.98}71%{opacity:.94}83%{opacity:1}}
.kst .okn{position:absolute;inset:0;pointer-events:none;overflow:hidden;mix-blend-mode:screen}.kst .okn i{position:absolute;top:-20%;width:190px;height:140%;transform:skewX(-24deg);background:linear-gradient(90deg,#0000,#ffd59a1f 30%,#ffd59a2b 50%,#ffd59a1f 70%,#0000);animation:ksokn 7.400s linear infinite;left:-30%}.kst .okn i+i{animation-delay:-2.900s;animation-duration:9.100s;width:90px}
@keyframes ksokn{0%{left:110%}38%,100%{left:-32%}}
.kst .rk{position:absolute;pointer-events:none;filter:drop-shadow(3px 9px 7px #000b) brightness(.86)}.kst .rk .im{width:100%;height:100%}
.krc{position:absolute;left:0;top:0;width:var(--kw);height:calc(var(--kw)*1.420);transform-style:preserve-3d;transition:transform .42s cubic-bezier(.25,.9,.32,1);will-change:transform;pointer-events:none}
.krc.rych{transition-duration:.26s}.krc.tahne{transition:none;z-index:900!important}
.krc>div{position:absolute;inset:0;transition:transform .16s ease-out;transform-style:preserve-3d}
.krc .li,.krc .ru{position:absolute;inset:0;border-radius:calc(var(--kw)*.075);backface-visibility:hidden;overflow:hidden;box-shadow:0 0 0 1px #0007,1px 3px 7px #0009}
.krc .li{background:radial-gradient(120% 90% at 30% 10%,#f7efdb,#ead9b6 78%,#dcc79c);transform:rotateY(180deg)}
.krc .li:after{content:'';position:absolute;inset:0;background:var(--dark) center/220px;opacity:.13;mix-blend-mode:multiply;pointer-events:none}
.krc .li svg{position:absolute;width:22%;translate:-50% -50%}
.krc .li b{position:absolute;left:6%;top:4%;width:21%;text-align:center;font:400 calc(var(--kw)*.225)/1 'Russo One';letter-spacing:-.060em;z-index:2}.krc .li b svg{position:static;translate:none;display:block;width:74%;margin:4% auto 0}.krc .li b.dl{left:auto;top:auto;right:6%;bottom:4%;rotate:180deg}
.krc .fig{position:absolute;inset:7% 25% 7% 25%;box-shadow:0 0 0 1px #6d5327,0 0 0 calc(var(--kw)*.018) #ead9b6,0 0 0 calc(var(--kw)*.030) #a57f3c;background:#1a1712;overflow:hidden}
.krc .fig i{position:absolute;left:-14%;right:-14%;top:0;height:78%;background-repeat:no-repeat;filter:contrast(1.120) saturate(1.150) brightness(1.180) sepia(.18);clip-path:polygon(0 0,100% 0,100% 56%,0 72%)}.krc .fig i+i{top:auto;bottom:0;rotate:180deg}
.krc .fig:after{content:'';position:absolute;inset:0;background:var(--ti);mix-blend-mode:color;opacity:.26}.krc .fig u{position:absolute;left:-10%;right:-10%;top:50%;height:calc(var(--kw)*.022);margin-top:calc(var(--kw)*-.011);background:linear-gradient(90deg,#8a6426,#f0d28c,#8a6426);transform:rotate(-14.500deg);z-index:1}
.krc .li .fig svg{width:27%;left:17%;top:11%;z-index:2;filter:drop-shadow(0 0 1px #f5e9cb) drop-shadow(0 0 1.500px #f5e9cb)}.krc .li .fig svg+svg{left:83%;top:89%;rotate:180deg}
.krc .eso{position:absolute;left:14%;right:14%;top:23%;aspect-ratio:1;border-radius:50%;overflow:hidden;box-shadow:0 0 0 calc(var(--kw)*.020) #ead9b6,0 0 0 calc(var(--kw)*.034) #a57f3c,0 0 0 calc(var(--kw)*.044) #ead9b6,0 0 0 calc(var(--kw)*.054) var(--ti)}.krc .eso i{position:absolute;inset:0;filter:contrast(1.150) saturate(1.100) brightness(1.200) sepia(.15)}.krc .eso:after{content:'';position:absolute;inset:0;background:var(--ti);mix-blend-mode:color;opacity:.2}
.krc .ru{background-clip:padding-box;border:calc(var(--kw)*.055) solid #ead9b6;box-shadow:0 0 0 1px #0007,1px 3px 7px #0009}.krc .ru:after{content:'';position:absolute;inset:3%;border:1px solid var(--rb);opacity:.8}.krc .ru:before{content:'';position:absolute;left:50%;top:50%;width:42%;aspect-ratio:1;translate:-50% -50%;rotate:45deg;background:var(--ra);box-shadow:0 0 0 1.500px var(--rb),inset 0 0 0 3px var(--ra),inset 0 0 0 4.500px var(--rb);z-index:1}
.krc.lic>div{transform:rotateY(180deg)}.krc.ja{pointer-events:auto;cursor:default;touch-action:none}.krc.ja.jde{cursor:grab}.krc.ja.jde>div{transform:rotateY(180deg) translateY(calc(var(--kw)*-.110))}.krc.ja.jde .li{box-shadow:0 0 0 2px var(--zar),0 0 15px #ffb45466,1px 5px 10px #000b}.krc.ja.jde:hover>div,.krc.ja.jde.tahne>div{transform:rotateY(180deg) translateY(calc(var(--kw)*-.300))}.krc.ja.ne .li{filter:brightness(.62) saturate(.7)}.krc.ja:not(.jde):hover>div{transform:rotateY(180deg) translateY(calc(var(--kw)*-.070))}
.krc.kon{pointer-events:auto;cursor:help}.krc.kon:hover .li{box-shadow:0 0 0 2px var(--zle),0 0 14px #ff8a6677}
.kst .hrc{position:absolute;width:0;height:0;z-index:30}.kst .hrc .ftk{position:absolute;width:86px;left:-43px;top:0;border:4px solid #e9dcbc;border-bottom-width:19px;box-shadow:0 6px 16px #000c;rotate:-1.600deg;background:#222;transition:box-shadow .3s}.kst .hrc .ftk .por{width:100%;height:auto;aspect-ratio:.86}.kst .hrc .ftk b{position:absolute;left:0;right:0;bottom:-18px;text-align:center;font:400 13px/17px 'Russo One';color:#2c2517;white-space:nowrap}.kst .hrc.na .ftk{box-shadow:0 0 0 2px var(--zar),0 0 26px #ffb45488,0 6px 16px #000c}
.kst .hrc .bub{position:absolute;left:54px;top:4px;max-width:250px;width:max-content;padding:8px 13px;border-radius:4px 13px 13px 13px;background:#f0e4c4;color:#2a2212;font:18px/1.200 'PT Sans Narrow';box-shadow:0 4px 14px #000a;animation:ksbub .2s ease-out}.kst .hrc.vp .bub{left:auto;right:54px;border-radius:13px 4px 13px 13px}@keyframes ksbub{from{opacity:0;transform:translateY(5px) scale(.96)}}
.kst .sto{position:absolute;z-index:29;font:16px 'PT Sans Narrow';color:#f1e7cde0;text-shadow:0 1px 3px #000;text-align:center;pointer-events:none;translate:-50% 0;white-space:nowrap;display:flex;gap:5px;align-items:center}.kst .sto svg{width:16px;height:16px}
.kst .ovl{position:absolute;left:50%;translate:-50% 0;z-index:950;display:flex;gap:9px;align-items:center;justify-content:center}.kst .ovl .st1{font:400 17px 'Russo One';color:var(--t0);text-shadow:0 2px 6px #000,0 0 14px #000;white-space:nowrap}.kst .ovl .bt{min-width:118px}
.kst .roh{position:absolute;right:12px;top:12px;z-index:960;display:flex;gap:7px}.kst .rhl{position:absolute;left:14px;top:12px;z-index:960;display:grid;gap:6px;justify-items:start}.kst .rhl .vkl{display:flex;gap:7px;align-items:center;padding:6px 11px;border-radius:4px;background:#0c0b08cc;box-shadow:inset 0 0 0 1px var(--l2);font:400 15px 'Russo One';color:var(--zar)}.kst .rhl .vkl .it{width:36px;height:36px;margin:-3px 0}
.kst .prd{position:absolute;inset:0;z-index:940;display:grid;place-items:center;overflow:auto;padding:14px}.kst .prd>div{width:min(690px,96%);padding:16px 18px;border-radius:8px;background:linear-gradient(#17150ff2,#0e0d09f5);box-shadow:inset 0 0 0 1px var(--l2),0 18px 50px #000d}.kst .prd h2{margin:0 0 3px;font:400 23px 'Russo One';color:var(--t0)}.kst .prd p{margin:0 0 11px;color:var(--t2);font:16px 'PT Sans Narrow'}
.kst .lid{display:flex;gap:10px;margin-bottom:12px;flex-wrap:wrap}.kst .lid button,.kst .lid span{position:relative;width:82px;border:0;padding:0 0 22px;background:#e9dcbc;border-radius:2px;box-shadow:0 4px 12px #000b;opacity:.45;filter:grayscale(.7);cursor:pointer;transition:opacity .15s,filter .15s}.kst .lid .on{opacity:1;filter:none;box-shadow:0 0 0 2px var(--zar),0 4px 12px #000b}.kst .lid .por{width:74px;height:84px;margin:4px auto 0}.kst .lid b{position:absolute;left:0;right:0;bottom:3px;text-align:center;font:400 13px 'Russo One';color:#2c2517;overflow:hidden}
.kst .saz{display:grid;gap:7px;margin-bottom:13px}.kst .saz>div{display:flex;gap:8px;align-items:center;flex-wrap:wrap;min-height:44px}.kst .saz h4{margin:0;width:96px;font:400 15px 'Russo One';color:var(--t2);display:flex;gap:7px;align-items:center}.kst .saz button.sa{min-height:42px;padding:0 13px;border:0;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:400 16px 'Russo One';cursor:pointer;display:flex;align-items:center;gap:7px}.kst .saz button.sa:hover{background:var(--kar2)}.kst .saz button.sa.on{box-shadow:inset 0 0 0 2px var(--zar);color:var(--zar)}.kst .saz button.sa.ob{padding:3px}.kst .saz button.sa .it{width:46px;height:46px;pointer-events:none}.kst .saz em{font:15px 'PT Sans Narrow';color:var(--t2)}
.kst .kvs{display:flex;gap:16px;align-items:center}.kst .kvs .ftk{position:relative;flex:none;width:112px;border:5px solid #e9dcbc;border-bottom-width:22px;rotate:-3deg;box-shadow:0 8px 20px #000c;background:#222}.kst .kvs .ftk .por{width:100%;height:auto;aspect-ratio:.8}.kst .kvs .ftk:after{content:'ДУРАК';position:absolute;left:-9px;right:-9px;top:58%;text-align:center;font:400 25px 'Russo One';color:#c23a26;border:3px solid #c23a26;border-radius:4px;rotate:-13deg;background:#e9dcbc26;letter-spacing:1px;animation:ksraz .28s .35s cubic-bezier(.2,1.500,.5,1) both}@keyframes ksraz{from{opacity:0;transform:scale(2.300)}}.kst .kvs .fo.nik:after{content:none}
.kst .kvs ul{margin:6px 0 0;padding:0;list-style:none;font:17px 'PT Sans Narrow';color:var(--t1);display:grid;gap:3px}.kst .kvs q{display:block;margin-top:8px;font:italic 18px/1.300 'PT Sans Narrow';color:var(--t0);quotes:'„' '“'}.kst .bts1{display:flex;gap:9px;justify-content:flex-end;margin-top:14px;flex-wrap:wrap}
.kst .prv{z-index:990;background:#0a0805b8}.kst .prv dl{margin:10px 0 8px;display:grid;grid-template-columns:auto 1fr;gap:0 16px}.kst .prv dt,.kst .prv dd{margin:0;padding:7px 0;border-top:1px solid #ffffff12;min-height:28px;display:flex;align-items:center}.kst .prv dt{font:400 15px 'Russo One';color:var(--zar)}.kst .prv dd{gap:14px;font:17px/1.25 'PT Sans Narrow';color:var(--t1)}.kst .prv dd span{flex:1}
.kst .prv dd i{--kw:38px;display:flex;gap:5px;align-items:center;flex:none}.kst .prv .krc{position:relative;transition:none}.kst .prv dd u{width:0;height:0;border:5px solid #0000;border-left:8px solid var(--t2);margin:0 -2px 0 3px}.kst .prv .prvp b{font:400 15px 'Russo One';color:var(--t0)}
@media(max-height:520px){.kst{max-width:100%}.kst .prv dt,.kst .prv dd{padding:3px 0}.kst{height:calc(var(--vh)*97);width:calc(var(--vw)*98)}.kst .hrc .ftk{width:56px;left:-28px;border-width:3px;border-bottom-width:15px}.kst .hrc .ftk b{font-size:11px;line-height:13px;bottom:-14px}.kst .hrc .bub{left:36px;font-size:15px;padding:5px 9px}.kst .hrc.vp .bub{right:36px}.kst .rk{opacity:.7}.kst .ovl .st1{font-size:15px}}
@media(max-width:700px){.kst{height:calc(var(--vh)*94);max-width:100%}.kst .rk{display:none}.kst .hrc .bub{max-width:170px;font-size:16px}}
`;
/** Celý durak v sedmi větách. U každé jsou karty, na kterých je to vidět. `t` = jaká barva je zrovna trumf. */
export function pravidlaHtml(t: number): string {
  const b = t === 0 ? 2 : 0,
    k = (barvy: number, h: number) => `<div class="krc lic"><div>${lic(barvy * 9 + h)}</div></div>`,
    L: [string, string, string][] = [
      ['Cíl', 'Zbav se všech karet. Kdo s nimi zůstane poslední, je durak a prohrál.', ''],
      ['Trumf', 'Barva karty otočené pod balíkem. I nejnižší trumf přebije každou jinou barvu.', k(t, 0)],
      ['Útok', 'Útočník vyloží kartu. Přihodit se smí jen hodnota, která už na stole leží.', k(b, 2) + k(b + 1 === t ? 3 : b + 1, 2)],
      ['Obrana', 'Přebij kartu vyšší stejné barvy, nebo trumfem. Přebiješ všechno, karty jdou pryč a útočíš ty.', k(b, 2) + '<u></u>' + k(b, 5)],
      ['Beru', 'Když nepřebiješ, vezmeš si celý stůl a o útok přijdeš.', ''],
      ['Dobírání', 'Po každém kole si všichni líznou do šesti, dokud je z čeho.', ''],
      [
        'Podvod',
        'Soupeř občas přebije kartou, která nesedí. Klikni na ni: chycený bere celý stůl.',
        k(b, 6) + '<u></u>' + k(b + 1 === t ? 3 : b + 1, 1)
      ]
    ];
  return `<div class="prd prv"><div><h2>Jak se hraje durak</h2><dl>${L.map(([h, p, c]) => `<dt>${h}</dt><dd><span>${p}</span>${c ? `<i>${c}</i>` : ''}</dd>`).join('')}</dl>
    <p class="prvp">Od nejnižší: ${CS_H.map((c, i) => `<b>${c}</b>${['', '', '', '', '', ' kluk', ' dáma', ' král', ' eso'][i]}`).join(' · ')}</p>
    <div class="bts1"><button class="bt g" data-zpet>Zpátky ke stolu</button></div></div></div>`;
}
/** Jméno karty: azbuka na figurách není každému jasná. */
/** Co stojí přistižené nakouknutí, když v balíku zbývá tolik karet: předem a potom. */
export const trest = (n: number): [string, string] =>
  n > 1
    ? ['bereš dvě navíc', 'Bereš dvě karty']
    : n
      ? ['bereš poslední kartu z balíku', 'Bereš poslední kartu z balíku']
      : ['bude ostuda, balík už je prázdný', 'Balík je prázdný, nic nebereš'];
const jmenoK = (k: number) =>
  `${BARVY[barva(k)].cs}${['á', 'á', 'á', 'á', 'á', 'ý', 'á', 'ý', 'é'][hodnota(k)]} ${JMENO_H[hodnota(k)]}`.replace(/^./, x => x.toUpperCase());
let naposled: Sazka['id'] | null = null;

/** Posadí hráče ke stolu: naproti `u` z rozhovoru, jinak vlastní parta. `zpet` = kam se vrátit, až vstane. */
/** `kym` = koho z vlastních posadit ke stolu jako prvního. */
export function karty(ui: Ui, u?: Unit, zpet?: () => void, kym?: string) {
  const G = ui.G as unknown as Hra,
    stul: StulD = stulU(G);
  let vsichni = u ? [zNpc(u)] : spoluhraci(G);
  if (!vsichni.length) return;
  let kdo = new Set(vsichni.some(p => p.id === kym) ? [kym!] : vsichni.slice(0, 3).map(p => p.id)),
    z: Sazka = { id: 'nic' },
    // která z nabídnutých věcí je vybraná: soupeřova a moje
    vi = -1,
    mi = 0,
    P: Spoluhrac[] = [],
    d: Partie | null = null,
    /** co je vidět na stole, i když kolo už skončilo */ obr: Partie | null = null,
    styly: Styl[] = [],
    ceka = false,
    vidi = -1,
    koukal = false,
    /** co se zrovna chystá: soupeř přemýšlí, nebo karta dopadá */ krok: ReturnType<typeof setTimeout> | undefined,
    /** karty, které už si hráč prohlédl a jsou v pořádku */ proverene = new Set<number>(),
    vitez: number | undefined;
  const e = ui.win('karty', '<div class="kst"></div>', { x: false, cls: 'krt' }),
    K = e.querySelector('.kst') as HTMLElement,
    rub = rubCss(hash(vsichni[0].id + S.city) % RUBY.length),
    casy = new Set<ReturnType<typeof setTimeout>>(),
    za = (ms: number, f: () => void) => {
      const t = setTimeout(() => (casy.delete(t), K.isConnected && f()), ms);
      casy.add(t);
      return t;
    };
  K.innerHTML = `<div class="sul ${stul.jede ? 'jede' : ''} t-${stul.id}"></div>${stul.veci.map(([i, x, y, v, r]) => `<div class="rk" style="left:calc(${x}% - ${v / 2}px);top:calc(${y}% - ${v / 2}px);width:${v}px;height:${v}px;rotate:${r}deg">${im(i)}</div>`).join('')}<div class="svt ${stul.mihani ? 'mih' : ''}" style="--sv:${stul.svetlo}"></div>${stul.jede ? '<div class="okn"><i></i><i></i></div>' : ''}<div class="vrs"></div><div class="hor"></div>`;
  const vrs = K.querySelector('.vrs') as HTMLElement,
    hor = K.querySelector('.hor') as HTMLElement,
    karta: HTMLElement[] = [];
  const rec = (i: number, k: string, sance = 1) => {
    if (i < 1 || !R.ch(sance)) return;
    const p = P[i - 1],
      h = K.querySelector(`.hrc[data-h="${i}"]`);
    if (!h) return;
    const t = veta(R.pick(RECI[k]), p.f);
    h.querySelector('.bub')?.remove();
    const b = el(`<div class="bub">${t}</div>`);
    h.append(b);
    // na úzkém displeji se bublina vejde jen pod karty
    const { W, H, kh } = rozmer();
    if (W < 700) {
      const x = mistoH(i - 1, W),
        w = b.offsetWidth;
      Object.assign(b.style, { right: 'auto', left: clamp(-w / 2, 8 - x, W - 8 - w - x) + 'px', top: (H < 420 ? 84 : 118 + kh * 0.62) + 'px' });
    }
    promluv(p.c as any, t, k === 'chycen' || k === 'prohral' ? -0.4 : 0.2, 0.4);
    za(2300 + t.length * 28, () => b.remove());
  };
  const vstan = () => {
    casy.forEach(clearTimeout);
    ui.close();
    zpet?.();
  };

  /** Pravidla přes celý stůl; karty v nich jsou tytéž, se kterými se hraje. */
  function pravidla() {
    const je = K.querySelector('.prv');
    if (je) return je.remove();
    const w = el(pravidlaHtml(d?.trumf ?? 1));
    w.addEventListener('click', ev => {
      if (ev.target !== w && !(ev.target as HTMLElement).closest('button')) return;
      audio.sfx('click', { vol: 0.5 });
      w.remove();
    });
    K.append(w);
  }

  // ——— kdo a o co ———
  function predem() {
    hor.innerHTML = '';
    const p = vsichni.find(q => kdo.has(q.id)) || vsichni[0],
      sam = !!p.n,
      C = castky(p.n),
      V = sam ? jehoVeci(p.n) : [],
      slovo = kdo.size < 2 && maSlovo(p, G),
      konec = uzHral(p),
      M = z.id === 'vec' && z.jeho ? mojeVeci(z.jeho) : [],
      on = (x: boolean) => (x ? 'on' : ''),
      hotovo = z.id !== 'vec' || !!z.moje,
      K1 = S.karty;
    const w =
      el(`<div class="prd"><div><h2>Durak</h2><p>Kdo zůstane poslední s kartami, je durak. Přebíjíš vyšší kartou stejné barvy, nebo trumfem.${K1?.n ? ` Máš za sebou ${K1.v} výher a ${K1.p} proher.` : ''}</p>
    <div class="lid">${vsichni
      .map(
        q => `<${sam ? 'span' : `button data-kdo="${q.id}"`} class="${on(kdo.has(q.id))}">${por(q.por)}<b>${q.jm}</b></${sam ? 'span' : 'button'}>`
      )
      .join('')}</div>
    <div class="saz">${
      sam
        ? `<div><h4>${ic('coin')}Peníze</h4>${C.length ? C.map(x => `<button class="sa ${on(z.id === 'rub' && z.rub === x)}" data-rub="${x}">${x} ₽</button>`).join('') : `<em>${S.rub < 5 ? 'Nemáš na sázku.' : 'Nemá na sázku.'}</em>`}<em>máš ${Math.floor(S.rub)} ₽</em></div>
      <div><h4>${ic('crate')}Věc</h4>${
        V.length
          ? V.map((s, i) => `<button class="sa ob ${on(z.id === 'vec' && i === vi)}" data-vec="${i}">${itm(s, 'k' + i)}</button>`).join('') +
            (z.id === 'vec'
              ? M.length
                ? `<em>proti</em>${M.map((s, i) => `<button class="sa ob ${on(i === mi)}" data-moje="${i}">${itm(s, 'm' + i)}</button>`).join('')}`
                : '<em>Na to nemáš v batohu nic podobně cenného.</em>'
              : '')
          : '<em>Nic, co by stálo za řeč.</em>'
      }</div>`
        : ''
    }<div><h4>${ic('talk')}Jinak</h4>${slovo ? `<button class="sa ${on(z.id === 'slovo')}" data-j="slovo" ${S.rub < SLOVO ? 'disabled' : ''} ${T('O to, co ví', `Když vyhraješ, něco ti poví. Když ne, dáš ${SLOVO} ₽.`)}>${ic('ear')}Co ví</button>` : ''}${sam || p.cizi ? '' : `<button class="sa ${on(z.id === 'sluzba')}" data-j="sluzba" ${T('O nádobí', 'Durak umývá. Trochu to unaví.')}>${ic('cup')}O nádobí</button>`}<button class="sa ${on(z.id === 'nic')}" data-j="nic" ${T('Jen tak', 'Sblíží to nejvíc.')}>${ic('heart')}Jen tak</button></div></div>
    <div class="bts1"><button class="bt" data-pryc>${ic('exit')}Vstát</button><button class="bt" data-prav>${ic('book')}Pravidla</button><button class="bt g" data-roz ${konec || !kdo.size || !hotovo ? 'disabled' : ''}>${ic('karty')}${konec ? 'Dnes už má dost' : 'Rozdat'}</button></div></div></div>`);
    w.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('button');
      if (!b || b.disabled) return;
      const q = b.dataset;
      audio.sfx('click', { vol: 0.5 });
      if (q.pryc !== undefined) return vstan();
      // pravidla otevírá stůl sám
      if (q.prav !== undefined) return;
      if (q.roz !== undefined) return zacni();
      if (q.kdo) {
        if (kdo.has(q.kdo)) kdo.delete(q.kdo);
        else if (kdo.size < 3) kdo.add(q.kdo);
        // tajemství má jen někdo: s jiným soupeřem o něj hrát nejde a sázka se viditelně zruší
        const s1 = vsichni.find(q => kdo.has(q.id));
        if (z.id === 'slovo' && (kdo.size !== 1 || !maSlovo(s1!, G))) z = { id: 'nic' };
      } else if (q.rub) z = { id: 'rub', rub: +q.rub };
      else if (q.vec) {
        const s = V[+q.vec];
        z = { id: 'vec', jeho: s, moje: mojeVeci(s)[0] };
        ((vi = +q.vec), (mi = 0));
      } else if (q.moje) ((mi = +q.moje), (z.moje = M[mi]));
      else if (q.j) z = { id: q.j as Sazka['id'] };
      predem();
    });
    hor.append(w);
  }

  // ——— rozložení na stole ———
  const rozmer = () => {
    const W = K.clientWidth,
      H = K.clientHeight,
      kw = Math.round(clamp(Math.min(W / (W < H ? 5.6 : 7.6), H / 5.7), 50, 122));
    return { W, H, kw, kh: kw * 1.42 };
  };
  const mistoH = (i: number, W: number) => (W * (i + 0.5)) / P.length + (P.length === 1 ? 0 : 0);
  function rozloz(rychle = false) {
    if (!obr) return;
    const o = obr,
      { W, H, kw, kh } = rozmer(),
      dal = new Set<number>(),
      hraje = d === obr && d.na === 0 && !ceka && d.konec === undefined,
      moz = new Set(hraje ? smi(d!) : []);
    K.style.setProperty('--kw', kw + 'px');
    const poloz = (k: number, x: number, y: number, r: number, zi: number, l: boolean, m = 1, c = '') => {
      const q = karta[k];
      dal.add(k);
      if (q.classList.contains('tahne')) return;
      q.className = `krc ${l ? 'lic' : ''} ${rychle ? 'rych' : ''} ${c}`;
      q.style.zIndex = String(zi);
      q.style.transform = `translate(${x - kw / 2}px,${y - kh / 2}px) rotate(${r}deg) scale(${m})`;
      q.onclick = null;
    };
    // moje ruka: vějíř dole
    const T1 = o.trumf,
      L = o.r[0].slice().sort((a, b) => Number(barva(a) === T1) - Number(barva(b) === T1) || barva(a) - barva(b) || hodnota(a) - hodnota(b)),
      n = L.length,
      krok = Math.min(kw * 0.8, (W * 0.8 - kw) / Math.max(1, n - 1)),
      uh = Math.min(3.4, 34 / Math.max(1, n));
    L.forEach((k, i) => {
      const s = i - (n - 1) / 2,
        jde = moz.has(k);
      poloz(
        k,
        W / 2 + s * krok,
        H - kh * 0.5 + 4 + Math.abs(s * s) * Math.min(1.5, 14 / n),
        s * uh,
        200 + i,
        true,
        1,
        'ja ' + (jde ? 'jde' : hraje ? 'ne' : '')
      );
    });
    // soupeři nahoře
    for (let i = 1; i < o.r.length; i++) {
      const x = mistoH(i - 1, W),
        R1 = o.r[i],
        m = 0.56,
        kr = Math.min(kw * 0.3, ((W / P.length) * 0.46) / Math.max(1, R1.length));
      R1.forEach((k, j) => {
        const s = j - (R1.length - 1) / 2;
        poloz(
          k,
          x + s * kr,
          (H < 420 ? 58 + kh * m * 0.42 : 126 + kh * m * 0.5) + Math.abs(s) * 1.4,
          -s * 3,
          40 + j,
          vidi === i || o.konec !== undefined,
          vidi === i ? m * 1.25 : m
        );
      });
    }
    // na stole
    const v = o.st.length,
      sir = kw * 1.42,
      vr = Math.max(1, Math.min(v, Math.floor((W * (W < H ? 0.94 : 0.62)) / sir))),
      rad = Math.ceil(v / vr),
      m = rad > 1 ? 0.7 : 1,
      cy = H * (H < 420 ? 0.47 : 0.465),
      cs = cy + (rad > 1 ? kh * 0.07 : 0);
    o.st.forEach((q, i) => {
      const r = Math.floor(i / vr),
        vRade = r === rad - 1 ? v - r * vr : vr,
        x = W / 2 + ((i % vr) - (vRade - 1) / 2) * sir * m,
        y = cs + (r - (rad - 1) / 2) * kh * m * 1.1,
        na = ((q.u * 37) % 9) - 4;
      poloz(q.u, x - kw * 0.1 * m, y - kh * 0.06 * m, na, 100 + i * 2, true, m);
      if (q.o !== undefined) {
        const cizi = o.ob !== 0 && o.konec === undefined && !proverene.has(q.o);
        poloz(q.o, x + kw * 0.16 * m, y + kh * 0.12 * m, na + 11, 101 + i * 2, true, m, cizi ? 'kon' : '');
        if (cizi) karta[q.o].onclick = () => chytit(i);
      }
    });
    // balík s trumfem vlevo, odhozené vpravo
    const bx = Math.max(kw * 0.95, W * 0.105),
      by = cy - kh * (W < H ? 1.35 : 0.05),
      mb = W < 620 ? 0.62 : 0.84;
    o.b.forEach((k, i) => (i ? poloz(k, bx - i * 0.35, by - i * 0.55, 0, 10 + i, false, mb) : poloz(k, bx + kw * 0.38 * mb, by, 90, 9, true, mb)));
    o.pryc.forEach((k, i) => poloz(k, W - bx + ((k * 13) % 17) - 8, by + ((k * 29) % 19) - 9, ((k * 47) % 90) - 45, 10 + i, false, mb));
    for (let k = 0; k < 36; k++) if (!dal.has(k)) karta[k].style.opacity = '0';
    kolem(hraje, moz.size);
  }
  function kolem(hraje: boolean, moz: number) {
    const o = obr!,
      { W, H, kw, kh } = rozmer(),
      cy = H * (H < 420 ? 0.47 : 0.465),
      bx = Math.max(kw * 0.95, W * 0.105),
      branim = hraje && d!.ob === 0,
      vlozeno =
        z.id === 'rub'
          ? `${ic('coin')}${z.rub! * 2} ₽`
          : z.id === 'vec'
            ? itm(z.jeho!, 'vj') + itm(z.moje!, 'vm')
            : z.id === 'slovo'
              ? ic('ear') + 'Co ví'
              : z.id === 'sluzba'
                ? ic('cup') + 'Nádobí'
                : '';
    hor.querySelectorAll('.sto,.ovl,.roh,.rhl').forEach(x => x.remove());
    hor.insertAdjacentHTML(
      'beforeend',
      `<div class="sto" style="left:${Math.max(bx, 74)}px;top:${cy - kh * (W < H ? 0.86 : -0.5)}px">${o.b.length || 'Balík došel'}${o.b.length ? ' v balíku' : ''} · trumf<svg viewBox="0 0 100 100" style="fill:${barva(o.trumf * 9) > 1 ? '#ff7a5e' : '#f1e7cd'}"><path d="${ZNAK[o.trumf]}"/></svg></div>
      ${vlozeno ? `<div class="rhl"><div class="vkl" ${T('Na stole', 'O tohle se hraje.')}>${vlozeno}</div></div>` : ''}
      <div class="roh"><button class="ib" data-prav ${T('Pravidla', 'Jak se durak hraje. Partie počká.')}>${ic('book')}</button><button class="ib" data-kouk ${!hraje || koukal || !o.r.slice(1).some(x => x.length) ? 'disabled' : ''} ${T(`Nakouknout: ${sance(sanceK(), 'karty').p} %`, `Do konce kola uvidíš cizí karty. Když tě chytí, ${trest(o.b.length)[0]}. Jednou za hru.`)}>${ic('eye')}</button><button class="ib" data-vzdat ${T('Vstát od stolu', z.id === 'nic' ? 'Hra se nedohraje.' : 'Co jsi vložil, propadne.')}>${ic('x')}</button></div>
      <div class="ovl" style="bottom:${kh + kw * 0.2}px">${
        hraje
          ? `<span class="st1">${branim ? (moz ? 'Přebij, nebo ber' : 'Nemáš čím přebít') : d!.st.length ? (d!.bere ? 'Bere. Přihodíš ještě?' : 'Přihodíš?') : 'Útočíš'}</span>${branim ? `<button class="bt ${moz ? '' : 'g'}" data-t="beru">${ic('hand')}Beru</button>` : d!.st.length ? `<button class="bt" data-t="dost">${ic('check')}Stačí</button>` : ''}`
          : ''
      }</div>`
    );
    K.querySelectorAll('.hrc').forEach(h => h.classList.toggle('na', o.konec === undefined && +(h as HTMLElement).dataset.h! === o.na));
  }
  const sanceK = () => Math.round(clamp(42 + mod('quiet') * 0.7 + S.a.ste * 2 - Math.max(...styly.map(s => s.um)) * 26, 8, 88));

  // ——— hra ———
  /** kdy se hráč naposled chtěl zvednout od rozehrané partie */ let jistota = -1e9;
  function zacni() {
    P = vsichni.filter(q => kdo.has(q.id)).slice(0, 3);
    if (!vloz(P[0], z, G)) return void ui.toast('Na sázku chybí', 'coin', -1);
    naposled = z.id;
    ui.hud();
    styly = P.map(styl);
    koukal = false;
    vidi = -1;
    // co hráč potvrzoval v minulé partii, to v téhle neplatí
    jistota = -1e9;
    hor.innerHTML = P.map(
      (p, i) =>
        `<div class="hrc ${P.length > 1 && i === P.length - 1 ? 'vp' : ''}" data-h="${i + 1}"><div class="ftk">${por(p.por)}<b>${p.jm}</b></div></div>`
    ).join('');
    d = obr = rozdej(P.length + 1, R, vitez);
    vrs.innerHTML = '';
    karta.length = 0;
    const { W, H, kw, kh } = rozmer();
    K.style.setProperty('--kw', kw + 'px');
    for (let k = 0; k < 36; k++) {
      const q = el(
        `<div class="krc" data-k="${k}" ${hodnota(k) > 4 ? T(jmenoK(k), '') : ''}><div><div class="ru" style="${rub.replace(/"/g, '&quot;')}"></div>${lic(k)}</div></div>`
      );
      q.style.transform = `translate(${W / 2 - kw / 2}px,${H / 2 - kh / 2 - k * 0.4}px)`;
      karta.push(q);
      vrs.append(q);
    }
    mista();
    audio.sfx('karty');
    ceka = true;
    // rozdává se po jedné: nejdřív balík, pak ruce
    const cil = d,
      ruce = cil.r.map(x => x.slice());
    obr = { ...cil, r: ruce.map(() => []), b: [...cil.b, ...ruce.flat()] };
    za(60, () => rozloz(true));
    for (let j = 0; j < 6; j++)
      for (let i = 0; i < ruce.length; i++)
        za(560 + (j * ruce.length + i) * (190 / ruce.length), () => {
          const q = obr!;
          q.r[i].push(ruce[i][j]);
          q.b = q.b.filter(k => k !== ruce[i][j]);
          if (!(i % 2)) audio.sfx('karta', { vol: 0.35 });
          rozloz(true);
        });
    za(560 + 6 * 190 + 380, () => {
      ceka = false;
      obr = d;
      rec(d!.na || 1, d!.na ? 'zacinam' : 'zacinas', 0.9);
      dalsi();
    });
  }
  const mista = () => {
    const { W, H } = rozmer();
    K.querySelectorAll<HTMLElement>('.hrc').forEach((h, i) => ((h.style.left = mistoH(i, W) + 'px'), (h.style.top = (H < 420 ? 4 : 12) + 'px')));
  };
  function dalsi() {
    if (!d || !K.isConnected) return;
    obr = d;
    rozloz();
    // vyplatí se hned s posledním tahem: kdo okno zavře dřív, než se karty dohrají, o svoje nepřijde
    if (d.konec !== undefined) {
      const V = dohraj(G, P, z, d.konec);
      return void za(900, () => konec(V));
    }
    if (d.na === 0) return;
    ceka = true;
    const i = d.na;
    const mysli = (): void => {
      // kdo si čte pravidla, tomu partie neuteče
      if (K.querySelector('.prv')) return void (krok = za(250, mysli));
      const t = rozmysli(d!, styly[i - 1]);
      if (typeof t.co === 'number') {
        if (t.cerna) rec(i, 'bije', 0.5);
        else if (i === d!.ob) rec(i, barva(t.co) === d!.trumf && barva(d!.st.find(x => x.o === undefined)!.u) !== d!.trumf ? 'trumf' : 'bije', 0.26);
        else rec(i, d!.r[i].length === 1 && !d!.b.length ? 'posledni' : d!.st.length ? 'prihod' : 'utok', 0.24);
      } else if (t.co === 'beru') rec(i, 'beru', 0.7);
      tah(t.co, !!t.cerna);
    };
    krok = za(520 + R.f(0, 480) + (styly[i - 1].um > 0.8 ? 180 : 0), mysli);
  }
  /** Zahraje tah: karta napřed dopadne na stůl, teprve pak se počítá, co to znamená. */
  function tah(co: number | 'dost' | 'beru', cerna = false) {
    const D = d!,
      kdoT = D.na,
      ob = D.ob;
    ceka = true;
    if (typeof co === 'number') {
      const st = D.st.map(x => ({ ...x }));
      if (kdoT === ob) {
        const q = st.find(x => x.o === undefined)!;
        q.o = co;
        if (cerna) q.podvod = 1;
      } else st.push({ u: co });
      obr = { ...D, st, r: D.r.map((x, i) => (i === kdoT ? x.filter(k => k !== co) : x)), na: -1 };
      audio.sfx('karta', { vol: 0.75, pan: 0 });
    } else obr = { ...D, na: -1 };
    rozloz();
    const konciKolo = () => {
      const q = JSON.parse(JSON.stringify(D)) as Partie,
        r = zahraj(q, co, cerna);
      return r === 'odhoz' || r === 'vzal';
    };
    krok = za(typeof co !== 'number' ? 260 : konciKolo() ? (kdoT === ob && ob ? 1500 : 850) : 330, () => dokonci(co, cerna, ob));
  }
  /** Hráč ukázal na cizí kartu: buď je to podvod a soupeř bere stůl, nebo se urazí. */
  function chytit(i: number) {
    const o = obr,
      q = o?.st[i];
    if (!d || !o || q?.o === undefined || proverene.has(q.o)) return;
    const ob = o.ob,
      c = P[ob - 1].c as Crew & { vz?: number };
    if (!q.podvod) {
      proverene.add(q.o);
      karta[q.o].classList.remove('kon');
      audio.sfx('locked', { vol: 0.5 });
      rec(ob, 'krive');
      if (c.vz !== undefined) c.vz = clamp(c.vz - 3, -100, 100);
      return;
    }
    clearTimeout(krok);
    ceka = true;
    d = { ...d, st: o.st.map(x => ({ ...x })), r: o.r.map(x => x.slice()) };
    audio.sfx('objev', { vol: 0.7 });
    rec(ob, 'chycen');
    if (c.rysy?.includes('lhar')) odhal(c, 'lhar');
    ui.toast('Chytil' + (S.zena ? 'a' : '') + ' jsi podvod', 'eye', 1);
    krok = za(800, () => (chycen(d!), kolo('vzal', ob)));
  }
  function dokonci(co: number | 'dost' | 'beru', cerna: boolean, ob: number) {
    kolo(zahraj(d!, co, cerna), ob);
  }
  function kolo(r: string, ob: number) {
    const D = d!;
    if (r === 'odhoz' || r === 'vzal') {
      proverene.clear();
      vidi = -1;
      audio.sfx('karta', { vol: 0.5, rate: 0.8 });
      if (r === 'vzal' && !ob) rec(D.ut || 1, 'bere', 0.5);
      else if (r === 'odhoz') rec(ob || D.ob || 1, 'odhoz', 0.2);
    }
    ceka = false;
    dalsi();
  }
  function konec(V: ReturnType<typeof dohraj>) {
    const du = d!.konec!;
    // kdo vyhrál, ten příště začíná
    vitez = du < 0 ? undefined : du === 0 ? 1 : 0;
    const p = du > 0 ? P[du - 1] : P[0];
    audio.sfx(du > 0 ? (z.id === 'rub' ? 'mince' : 'level_up') : du < 0 ? 'click' : 'locked', { vol: 0.7 });
    rec(du > 0 ? du : 1, du > 0 ? 'prohral' : du < 0 ? 'nikdo' : 'vyhral');
    ui.hud();
    za(1500, () => vysledek(du, V.L, V.got, V.rec, p));
  }
  function vysledek(du: number, L: string[], got: St[], slovo: string | undefined, p: Spoluhrac) {
    hor.querySelectorAll('.ovl,.roh').forEach(x => x.remove());
    // partie mohla skončit po půlnoci: soupeř má nové peníze i věci a z domu mohl někdo odejít
    if (u?.npc) novyDen(u.npc);
    else {
      vsichni = spoluhraci(G);
      kdo = new Set([...kdo].filter(id => vsichni.some(q => q.id === id)));
      if (!kdo.size && vsichni.length) kdo.add(vsichni[0].id);
    }
    const znovu = !!vsichni.length && !uzHral(P[0]),
      w =
        el(`<div class="prd"><div><div class="kvs"><div class="ftk ${du < 0 ? 'nik' : ''}">${por(du ? p.por : 'ja')}</div><div><h2>${du < 0 ? 'Nikdo není durak' : du ? `Durak je ${p.jm}` : 'Durak jsi ty'}</h2><ul>${L.map(x => `<li>${x}</li>`).join('')}</ul>${got.length ? `<div class="gr">${got.map((s, i) => itm(s, 'v' + i)).join('')}</div>` : ''}${slovo ? `<q>${slovo}</q>` : ''}</div></div>
      <div class="bts1"><button class="bt" data-pryc>${ic('exit')}Vstát</button><button class="bt g" data-zno ${znovu ? '' : 'disabled'}>${ic('karty')}${znovu ? 'Ještě jednou' : vsichni.length ? 'Dnes už má dost' : 'Už není s kým'}</button></div></div></div>`);
    w.addEventListener('click', ev => {
      const b = (ev.target as HTMLElement).closest('button');
      if (!b || b.disabled) return;
      audio.sfx('click', { vol: 0.5 });
      if (b.dataset.pryc !== undefined) return vstan();
      vrs.innerHTML = '';
      d = obr = null;
      // sázka, která už nejde dorovnat, se nabídne znovu od začátku
      if (
        z.id === 'vec' ||
        (z.id === 'rub' && !castky(P[0].n).includes(z.rub!)) ||
        (z.id === 'slovo' &&
          (kdo.size > 1 ||
            !maSlovo(
              vsichni.find(q => kdo.has(q.id))!,
              G
            )))
      )
        z = { id: 'nic' };
      predem();
    });
    hor.append(w);
  }

  // ——— ovládání ———
  const hraj = (k: number) => {
    if (!d || ceka || d.na || !smi(d).includes(k)) return;
    tah(k);
  };
  /** Karta v ruce a prst, který ji drží: druhý prst na skle s ní nic neudělá. */
  let tazena: { id: number; k: number; q: HTMLElement; x: number; y: number; hnul: boolean; puv: string } | null = null;
  const mer = () => K.getBoundingClientRect().width / K.clientWidth || 1;
  vrs.addEventListener('pointerdown', ev => {
    const q = (ev.target as HTMLElement).closest<HTMLElement>('.krc.jde');
    if (!q) return;
    ev.preventDefault();
    if (tazena?.q.isConnected) return;
    tazena = { id: ev.pointerId, k: +q.dataset.k!, q, x: ev.clientX, y: ev.clientY, hnul: false, puv: q.style.transform };
    q.setPointerCapture?.(ev.pointerId);
  });
  vrs.addEventListener('pointermove', ev => {
    if (tazena?.id !== ev.pointerId) return;
    const dx = (ev.clientX - tazena.x) / mer(),
      dy = (ev.clientY - tazena.y) / mer();
    if (!tazena.hnul && Math.hypot(dx, dy) < 7) return;
    tazena.hnul = true;
    tazena.q.classList.add('tahne');
    tazena.q.style.transform = `translate(${dx}px,${dy}px) ` + tazena.puv;
  });
  const pust = (ev: PointerEvent) => {
    if (tazena?.id !== ev.pointerId) return;
    const t = tazena,
      dy = (ev.clientY - t.y) / mer();
    tazena = null;
    t.q.classList.remove('tahne');
    if (!t.hnul || dy < -rozmer().kh * 0.45) hraj(t.k);
    else rozloz();
  };
  vrs.addEventListener('pointerup', pust);
  // dotyk přerušil telefon, ne hráč: karta se vrátí do ruky a nic se nezahrálo
  vrs.addEventListener('pointercancel', ev => {
    if (tazena?.id !== ev.pointerId) return;
    tazena.q.classList.remove('tahne');
    tazena = null;
    rozloz();
  });
  const vzdat = () => {
    if (d && d.konec === undefined && z.id !== 'nic' && performance.now() - jistota > 3500) {
      jistota = performance.now();
      return ui.toast(`${z.id === 'sluzba' ? 'Nádobí umyješ ty' : 'Sázka propadne'}. Klikni znovu a vstaneš`, 'x', -1);
    }
    if (d && d.konec === undefined) {
      casy.forEach(clearTimeout);
      const V = dohraj(G, P, z, 0, true);
      if (z.id === 'sluzba') ui.toast(V.L[0], 'cup');
      d = null;
      ui.hud();
    }
    vstan();
  };
  hor.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    if (b.dataset.prav !== undefined) pravidla();
    else if (b.dataset.vzdat !== undefined) vzdat();
    else if (b.dataset.t && d && !ceka && !d.na) {
      audio.sfx('click', { vol: 0.5 });
      tah(b.dataset.t as 'dost' | 'beru');
    } else if (b.dataset.kouk !== undefined && d && !ceka) {
      koukal = true;
      if (hod(sanceK(), 'karty').ok) {
        // koukne se tomu, na kom teď záleží; kdo už nic nedrží, u toho není na co
        vidi = [d.ob === 0 ? d.ut : d.ob, ...d.r.keys()].find(i => i > 0 && d!.r[i].length)!;
        audio.sfx('karta', { vol: 0.4 });
      } else {
        rec(d.ob || d.ut, 'kouka');
        audio.sfx('locked', { vol: 0.6 });
        const c = P[(d.ob || d.ut) - 1].c as any;
        if (c.vz !== undefined) c.vz = clamp(c.vz - 6, -100, 100);
        const t = trest(d.b.length)[1];
        for (let i = 0; i < 2 && d.b.length; i++) d.r[0].push(d.b.pop()!);
        ui.toast('Chytili tě. ' + t, 'eye', -1);
      }
      rozloz();
    }
  });
  const zmer = () => K.isConnected && (mista(), rozloz(true));
  addEventListener('resize', zmer);
  ui.zpet = () => (d ? vzdat() : vstan(), true);
  ui.po = () => {
    removeEventListener('resize', zmer);
    casy.forEach(clearTimeout);
    // hru přerušilo něco jiného: vklady se vracejí
    if (d && d.konec === undefined) dohraj(G, P, z, -1, true);
    d = null;
  };
  if (naposled === 'sluzba' && !vsichni[0].n && !vsichni[0].cizi) z = { id: 'sluzba' };
  predem();
}
