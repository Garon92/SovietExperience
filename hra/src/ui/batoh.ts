// Batoh a výbava: vlevo co neseš, doma vedle toho sklad, vpravo živá postava s místy na oblečení.
// Klik = podrobnosti, dvojklik nebo pravé tlačítko = hned použít či obléct, tažení = kamkoli.
// Shift + klik přendá celou hromádku, Shift + pravé tlačítko jeden kus a při držení jede dál; stejně to platí ve všech oknech s věcmi.
import { cenaPrevleku, coObleci, pohorsi, vymena } from './porovnej';
import { dojem, DOJEM } from '../game/dojem';
import { prijdesO, ucinkyJidla, jidloZ } from '../game/hrnec';
import { UCINKY } from '../data/ucinky';
import { venkuVydrzi } from '../game/pravidla';
import type { Ui } from './ui';
import type { St } from '../core/state';
import {
  maSvetlo,
  S,
  mistoZbrani,
  prohodZbrane,
  it,
  same,
  add,
  take,
  kg,
  kgNaSobe,
  maxKg,
  brzda,
  kgOf,
  maxHp,
  maxAp,
  mod,
  val,
  temp,
  jeZam,
  radsiNe,
  zamkni,
  nosit,
  nastavNosit,
  nahravka
} from '../core/state';
import { mn } from '../core/rod';
import { ITEMS, QN, type Slot } from '../data/items';
import { DRUHY_V, jeDruh, poradiD, type DruhV } from '../data/druhy';
import { hledaSe, uziti } from '../data/uziti';
import { adresaDopisu } from '../game/posta';
import { preloz, vlastnich } from '../game/dvory';
import { PERKS, MOD, Mod } from '../data/rules';
import { hodnota } from '../game/bonusy';
import { POV, rodem, postavicka } from '../data/postava';
import { coDoplni, hroziZle, jdePouzit, kolemVoda, kolikDa, krome, pomocZdravi, pomuze, pouzijZ, spravi, stropPo } from '../game/pouziti';
import { AUT, veVete } from '../data/auta';
import { cz, autaTu, autoJm, kapacita, nakladK, nespaleno, vCisterne, vejde, lehkeLetadlo, zabira, type Kam, hotove } from '../game/obchod';
import { coVyloz, jeZasoba, kusu, kVylozeni, naPrevoz, vedle, srovnej, uneseZ, vyloz } from '../game/veci';
import { palivoVe } from '../game/naklad';
import { vlakJa } from '../game/souprava';
import { KRAJ } from '../data/kraje';
import type { Box } from '../world/level';
import { HROMADKA, uNohou, zapis } from '../game/odlozene';
import { volby, pis } from './menu';
import { ic, im, itm, zamek, facts, stitekQ, U, imK, potrva } from './kit';
import { drz } from './drz';
import { maDomov, skladDoma } from '../game/svet';
import { kNabiti, nabijZ, nabitoV } from '../game/kram';
import { ROZEBER_MIN, jdeRozebrat, kPlanu, rozeberVic, zbytky } from '../game/dilna';
import { druhVeci } from '../data/dilna';
import { Figura } from './figura';
import { audio } from '../audio/audio';
import { titul } from '../game/smery';

export const BATCSS = `
.vyp h3 .plv{margin-left:auto;display:flex;align-items:center;gap:6px;height:32px;padding:0 10px 0 4px;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);font:15px 'PT Mono';color:var(--t2);white-space:nowrap}.vyp h3 .plv .im{width:28px;height:28px}.vyp h3 .plv b{font:400 15px 'Russo One';color:var(--t0)}.vyp h3 .plv.z{color:var(--zle);box-shadow:inset 0 0 0 1px var(--zle)}.vyp h3 .plv.z b{color:var(--zle)}
.btv{width:min(1240px,calc(100vw - 40px));height:min(720px,calc(100vh - 60px));display:grid;grid-template-columns:minmax(0,1fr) 356px;grid-template-rows:auto minmax(0,1fr) 116px;gap:10px 12px}
.vyhl{grid-column:1/3;display:flex;align-items:center;gap:6px;padding-right:38px}.vyhl .tb{min-height:38px}.vyhl .tb[data-c] svg{font-size:20px}.vyhl .tb small{font:12px 'PT Mono';opacity:.75;margin-left:2px}.urv{display:flex;gap:3px;margin-left:auto;padding:4px;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2)}.urv>svg{align-self:center;font-size:17px;color:var(--t2);margin:0 3px 0 2px}.urv button{width:20px;height:30px;border-radius:2px;opacity:.62;transition:opacity .1s;background:#8d8260;box-shadow:inset 0 0 0 1px #0006,inset 0 9px 10px -8px #fff6}.urv [data-u="1"]{background:var(--q1)}.urv [data-u="2"]{background:var(--q2)}.urv [data-u="3"]{background:var(--q3)}.urv [data-u="4"]{background:var(--q4)}.urv button:hover{opacity:.9}.urv .on{opacity:1;box-shadow:0 0 0 2px var(--t0)}.urv button:disabled{opacity:.14}.vyhl .raz{color:var(--t2);background:var(--p3);box-shadow:inset 0 0 0 1px var(--l2)}.vyhl input{flex:0 1 150px;min-width:92px;width:0;height:38px;border-radius:3px;border:0;background:var(--p0);color:var(--t1);font:16px 'PT Mono';padding:0 12px;box-shadow:inset 0 0 0 1px var(--l2);user-select:text}.vyhl input::placeholder{color:var(--t3)}
.btl{display:grid;grid-template-columns:1fr;gap:12px;min-height:0}.btl.dva{grid-template-columns:1fr 1fr}
.vyp{display:flex;flex-direction:column;border-radius:3px;padding:10px 12px;min-height:0;min-width:0;transition:box-shadow .12s}.vyp.cil{box-shadow:inset 0 0 0 3px #7d9a3a,inset 0 0 40px #4a41289c}
.vyp h3{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font-size:18px;color:var(--t2);margin-bottom:8px}.vyp h3 svg{font-size:22px;color:var(--zar)}.vyp h3 .bt{min-height:32px;padding:3px 11px;font-size:13px}.vyp h3 .bt svg{font-size:18px;color:inherit}.vyp h3 .srv{margin-left:auto;display:flex;gap:5px;align-items:center}.vyp h3 .srv .bt{padding:3px 8px;gap:5px;white-space:nowrap}.vyp h3 .tb{min-height:32px;padding:4px 9px;white-space:nowrap;font-size:13px;display:flex;gap:6px;align-items:center}.vyp h3 .tb svg{font-size:17px;color:inherit}
.vyp h3.mnoho{gap:4px}.vyp h3.mnoho .tb{padding:4px 6px}
.it .nos{position:absolute;left:3px;top:2px;display:flex;align-items:center;gap:1px;font:12px 'Russo One';color:var(--dobre);text-shadow:0 0 3px #000,0 0 3px #000}.it .nos.m{color:var(--zle)}.it .nos svg{font-size:11px}
.vym{flex:1;overflow:auto;scrollbar-gutter:stable;display:grid;grid-template-columns:repeat(auto-fill,66px);gap:6px;align-content:start;justify-content:start;padding:3px;scrollbar-width:thin;scrollbar-color:#8a764a transparent}.vym .it{width:66px;height:66px;cursor:grab}.vym .it.tah{opacity:.35}.vym .it.nic{opacity:.22;pointer-events:none}
.vyv{height:22px;border-radius:3px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l3);position:relative;overflow:hidden;margin-top:8px;flex:none}.vyv i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#9fb35a,#5c7a2a)}.vyv i.p{background:linear-gradient(#e08a4a,#a3301c)}.vyv span{position:absolute;inset:0;font:14px/22px 'Russo One';color:var(--t0);text-align:center;text-shadow:0 1px 2px #000}
.vyo{position:relative;border-radius:3px;padding:12px;display:flex;flex-direction:column;min-height:0;grid-row:2/4;grid-column:2}
.vyo h2{font-size:21px;color:var(--t1);line-height:1.05}.vyo .kdo{font:15px 'PT Mono';color:#b3a67f;margin-top:2px}.vyo .rub{display:inline-flex;align-items:center;gap:5px;color:var(--zar);align-self:flex-start}
.vyf{position:relative;flex:1;min-height:0;margin:6px 0;border-radius:4px;background:radial-gradient(ellipse at 50% 34%,#4e4a42 0,var(--p3) 48%,var(--p0) 100%);box-shadow:inset 0 0 0 1px var(--l2),inset 0 0 40px #000c;overflow:hidden}.vyf canvas{position:absolute;left:0;top:0;cursor:grab;touch-action:none}.vyf canvas:active{cursor:grabbing}
.vyf .sl.uhne{box-shadow:0 0 0 2px var(--zar),0 0 14px #ff9a3a66}.vyf .sl.uhne:after{content:'do batohu';position:absolute;left:50%;top:100%;transform:translateX(-50%);padding:1px 5px;border-radius:2px;background:#000c;color:var(--zar);font:12px 'PT Mono';white-space:nowrap;z-index:3;pointer-events:none}.vyf .sl.uhne.sk:after{content:'do skladu'}.vyf .blz{position:absolute;left:50%;bottom:33px;margin-left:-14px;width:28px;height:28px;padding:0;border:0;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font-size:16px;cursor:pointer;z-index:2;display:grid;place-items:center}.vyf .blz:hover{color:var(--t1)}.vyf .sl,.vyf .lep{transition:opacity .2s}.vyf.bliz .sl:not(:hover),.vyf.bliz .lep:not(:hover){opacity:.12}.vyf .lep{position:absolute;left:50%;top:5px;transform:translateX(-50%);display:flex;align-items:center;gap:5px;height:28px;padding:0 10px;border-radius:3px;background:#2f4a1ce6;box-shadow:inset 0 0 0 1px #86a850,0 2px 8px #000a;color:var(--t1);font:13px 'Russo One';white-space:nowrap;cursor:pointer;z-index:2}.vyf .lep:hover{background:#3f6326}.vyf .lep .i{font-size:15px}
.vyf .doj{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);display:flex;align-items:center;gap:4px;height:22px;padding:0 9px;border-radius:3px;background:var(--p0);box-shadow:inset 0 0 0 1px var(--l2);font:13px 'PT Mono';color:var(--t3);white-space:nowrap}.vyf .doj i{width:7px;height:7px;border-radius:50%;background:var(--l3)}.vyf .doj i.on{background:var(--zar);box-shadow:0 0 6px var(--zar)}.vyf .doj span{margin-left:4px}.vyf .doj.z{color:var(--zar)}.vyf .sl{position:absolute;width:56px;height:56px}.vyf .sl .g{font-size:27px}.vyf .sl.cil{box-shadow:inset 0 0 0 3px #a8c85a,0 0 16px #a8c85a88}
.btc{display:grid;grid-template-columns:1fr 1fr;gap:3px 16px;font:15px 'PT Sans Narrow';font-weight:700;color:var(--t3)}.btc div{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff14;padding:1px 0}.btc b{font:400 16px 'Russo One';color:var(--t1)}.btc b i{font-style:normal;font-size:13px;margin-left:5px}.btc .p{color:var(--dobre)}.btc .m{color:var(--zle)}
.vyd{grid-column:1;border-radius:3px;padding:10px 14px;display:flex;gap:14px;align-items:center;min-width:0}.vyd .it{width:88px;height:88px}.vyd h3{font-size:20px;color:var(--t1)}.vyd h3 small{font:14px 'PT Mono';margin-left:8px}.vyd .fa{display:flex;flex-wrap:wrap;gap:2px 14px;font:16px 'PT Sans Narrow';font-weight:700;color:var(--t2);margin-top:3px}.vyd .na{font:15px/1.15 'PT Mono';color:#c1a86a;margin-top:4px;overflow:hidden;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}.vyd .zam{display:inline-flex;vertical-align:-4px;margin-left:9px;font-size:19px;color:var(--t3);opacity:.6}.vyd .zam:hover{opacity:1}.vyd .zam.on{color:var(--zle);opacity:1}.vyd .kns{margin-left:auto;flex:none;text-align:center;cursor:help}.vyd .kns small{display:block;font:13px 'PT Mono';color:#c1a86a;margin-bottom:4px}.vyd .kns span{display:flex;align-items:center;box-shadow:inset 0 0 0 1px var(--l3);border-radius:3px;background:var(--kar2)}.vyd .kns button{width:30px;height:32px;font:20px 'PT Mono';color:var(--t2)}.vyd .kns button:hover{background:var(--kar2)}.vyd .kns b{min-width:40px;font:400 17px 'Russo One';color:var(--t1);cursor:pointer;line-height:32px}
.vyd .prs{display:flex;align-items:center;gap:4px;padding:3px 4px 3px 10px;border-radius:3px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l3)}.vyd .prs i{display:flex;gap:6px;align-items:center;font:400 13px 'Russo One';color:var(--t2);margin-right:4px}.vyd .prs button{min-width:36px;height:34px;padding:0 9px;border-radius:3px;font:400 14px 'Russo One';color:var(--t2);background:linear-gradient(#2d2a21,#1a1812);box-shadow:inset 0 0 0 1px var(--l2),0 1px 3px #0008}.vyd .prs button:hover{filter:brightness(1.25)}
.vyd .ac{margin-left:12px;display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end;max-width:400px;flex:none}.vyd .ac .bt{min-height:42px;padding:5px 14px}.vyd .rad{display:flex;gap:22px;font:15px 'PT Mono';color:var(--t2);flex-wrap:wrap}.vyd .rad b{font:400 14px 'Russo One';color:var(--t2);margin-right:7px}
.dopl{left:12px;top:96px;max-height:calc(var(--vh)*100 - 104px);overscroll-behavior:contain;touch-action:pan-y}.dopl .cis{position:absolute;left:4px;top:2px;z-index:1;font:11px 'PT Mono';color:var(--t2);opacity:.75;pointer-events:none}.dopl .o{position:relative}@media (hover:none){.dopl .cis{display:none}}.dopl h3{display:flex;gap:8px;align-items:center;font-size:17px;color:var(--t1);margin-bottom:8px}.nd div{cursor:pointer}.nd div:hover{filter:brightness(1.35)}
.vyt{position:fixed;z-index:60;pointer-events:none;width:66px;height:66px;margin:-33px 0 0 -33px;filter:drop-shadow(0 8px 10px #000a);transform:scale(1.12)}.vyt .im{position:absolute;inset:2px;background-repeat:no-repeat}
@media(max-width:900px),(max-height:560px){.btv{height:auto;max-height:calc(100vh - 40px);overflow:auto;grid-template-columns:minmax(0,1fr);grid-template-rows:none}.srv{flex-wrap:wrap;justify-content:flex-end}.vyhl{grid-column:1;flex-wrap:wrap;padding-right:34px}.vyhl input{display:none}.btl,.btl.dva{grid-template-columns:minmax(0,1fr)}.vyo{grid-row:auto;grid-column:1}.vyf{flex:none;height:330px}.vym{max-height:40vh}.vyd{flex-wrap:wrap}.vyd .ac{max-width:none;margin-left:0}}
`;
/** Místa na postavě: kde kolem figurky leží. */
const MISTA: [Slot, string, string, string][] = [
  ['hlava', 'head', 'Hlava', 'left:10px;top:10px'],
  ['oblicej', 'mask', 'Obličej', 'left:10px;top:74px'],
  ['telo', 'body', 'Tělo', 'left:10px;top:138px'],
  ['ruce', 'hand', 'Ruce', 'left:10px;top:202px'],
  ['zbran', 'swords', 'Zbraň', 'left:10px;bottom:10px'],
  ['svetlo', 'torch', 'Světlo', 'right:10px;top:10px'],
  ['zada', 'bag', 'Záda', 'right:10px;top:74px'],
  ['vesta', 'armor', 'Vesta', 'right:10px;top:138px'],
  ['nohy', 'boots', 'Boty', 'right:10px;top:202px'],
  ['zbran2', 'gun', 'Druhá zbraň', 'right:10px;bottom:10px']
];
const poradi = (s: St) => poradiD(s.i) * 1000 - (s.q || 0) * 100 - it(s).q * 10;
const cs = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Jak je na tom hráč s teplem přesně tam, kde stojí: rozhoduje i oheň, kamna a mráz. */
const tadyTeplo = (G: Ui['G']) => {
  const f = G.warmFlow();
  return f < -0.02 ? 'mrzneš=-1' : f > 0.02 ? 'ohříváš se=1' : 'teplo drží=0';
};
/** Osm čísel postavy; z nich se počítá i rozdíl, když se dívá na jinou věc. */
const cisla = (): [string, number, string][] => [
  ['zdraví', maxHp(), ''],
  ['akce', maxAp(), ''],
  ['ochrana', Math.round(mod('arm')), ''],
  ['teplo', Math.round(mod('heat')), '°'],
  ['přesnost', Math.round(mod('hit')), ' %'],
  ['kritický', Math.round(mod('crit')), ' %'],
  ['úhyb', Math.round(mod('dodge')), ' %'],
  ['nosnost', Math.round(maxKg()), ' kg']
];
type Kde = 'inv' | 'store' | 'eq';

const NA: Record<string, [string, string, string]> = {
  food: ['food', 'Najíst se', 'Nic k jídlu. Zkus kuchyně.'],
  water: ['water', 'Napít se', 'Nic k pití. Zkus kuchyně a bary.'],
  warm: ['warm', 'Zahřát se', 'Nic teplého. Pomůže oheň, čaj a kabát.'],
  rad: ['rad', 'Proti záření', 'Nic proti záření. Zkus lékárnu.'],
  hp: ['heart', 'Ošetřit se', 'Žádné obvazy ani léky.']
};
/** Klik na potřebu nahoře: hned nabídne, co z batohu pomůže. */
export function doplnOkno(ui: Ui, k: string) {
  const G = ui.G,
    N = NA[k];
  if (k === 'nrg') return ui.cmd('rest');
  if (!N) return;
  const otev = ui.cur === 'dopl:' + k;
  ui.close();
  if (otev) return;
  const zdravi = k === 'hp',
    kolik = (s: St) => (zdravi ? pomocZdravi(G, s) : kolikDa(G, s, k as 'food') * (k === 'rad' ? -1 : 1)),
    ztraty = (s: St) => (s.i === 'esus' && !s.jm ? prijdesO(jidloZ(s)) : []),
    /** číslo pod věcí: na zdraví co spraví a kolik životů opravdu přidá */ cislo = (s: St) => {
      if (!zdravi) return '+' + Math.round(kolik(s));
      const h = Math.round(Math.min(kolikDa(G, s, 'hp'), stropPo(s) - S.hp)),
        k = krome(G, s),
        jen = (n: number, i: string, t: string) =>
          Math.abs(n) >= 1 ? `<span data-tip="${t}|Tohle to udělá.">${(n > 0 ? '+' : '−') + Math.round(Math.abs(n))}${ic(i)}</span>` : '';
      return (
        spravi(s)
          .map(u => `<span data-tip="${UCINKY[u].cs}|Tohle to spraví.">${ic(UCINKY[u].ic)}</span>`)
          .join('') + (h > 0 ? '+' + h : jen(-k.rad, 'rad', 'Ozáření') + jen(k.nrg, 'nrg', 'Odpočinek')) ||
        '<span style="color:var(--t3)">teď ne</span>'
      );
    },
    e = document.createElement('div');
  e.className = 'pop2 pl dopl';
  ui.cur = 'dopl:' + k;
  ui.wn.className = 'on';
  ui.wn.append(e);
  let vse = false;
  const kresli = () => {
    const kol = k === 'water' ? kolemVoda(G) : null;
    const zle = (s: St) => hroziZle(G, s),
      { L, dal } = coDoplni(S.inv, G.isHome() ? S.store : [], kolik, zle, vse, 8, s => ztraty(s).length),
      zeSkladu = L.some(s => !S.inv.includes(s)),
      jeMoje = [S.inv, S.store].map(vlastnich),
      cizi = (s: St) => (S.inv.includes(s) ? jeMoje[0](s) : jeMoje[1](s)) < 1;
    e.innerHTML = `<h3>${ic(N[0])}${N[1]}</h3>${
      L.length
        ? `<div style="display:flex;flex-wrap:wrap;gap:6px;max-width:338px">${L.map(
            (s, i) =>
              `<div style="position:relative;text-align:center${zdravi && !pomuze(s) ? ';opacity:.45' : ''}">${i < 9 ? `<i class="cis">${i + 1}</i>` : ''}${itm(s, i)}<b style="display:flex;gap:3px;justify-content:center;align-items:center;font:13px 'Russo One';color:var(--dobre)">${cislo(s)}${S.inv.includes(s) ? '' : `<i style="display:contents;color:var(--t3)">${ic('home')}</i>`}</b>${
                zle(s)
                  ? `<b style="display:flex;gap:3px;justify-content:center;align-items:center;font:13px 'Russo One';color:var(--zle)" data-tip="Může ti být zle|Otrava jídlem s touhle šancí.">${ic('otrava')}${Math.round(zle(s) * 100)} %</b>`
                  : ''
              }${ztraty(s)
                .map(
                  ([u, m]) =>
                    `<b style="display:flex;gap:3px;justify-content:center;align-items:center;font:13px 'Russo One';color:var(--zle)" data-tip="${UCINKY[u].cs} přestane|Platí jen poslední jídlo z hrnce.|${(
                      Object.entries(UCINKY[u].m || {}) as [Mod, number][]
                    )
                      .map(([k, v]) => `${MOD[k][0]}=${hodnota(k, -v)}=-1`)
                      .concat(`platilo by ještě=${m < 90 ? Math.max(1, Math.round(m)) + ' min' : Math.round(m / 60) + ' h'}`)
                      .join(';')}">−${ic(UCINKY[u].ic)}</b>`
                )
                .join('')}${
                cizi(s)
                  ? `<b style="display:block;font:14px 'PT Sans Narrow';color:var(--zle)" data-tip="Ze zásilky|Vlastní už nemáš. Při předání bude chybět.">ze zásilky</b>`
                  : ''
              }</div>`
          ).join('')}</div>`
        : `<div class="mono" style="font-size:15px;color:var(--t2);max-width:250px">${N[2]}</div>`
    }${dal ? `<button class="o" data-dalsi="1" style="margin-top:9px;width:100%">${ic('dolu')}${mn(dal, 'další druh', 'další druhy', 'dalších druhů')}</button>` : ''}${
      zeSkladu
        ? `<div style="display:flex;gap:6px;align-items:center;margin-top:7px;font:14px 'PT Sans Narrow';color:var(--t3)">${ic('home')}leží doma ve skladu</div>`
        : ''
    }${kol ? `<button class="o" data-kolem="1" style="margin-top:9px;width:100%">${L.length < 9 ? `<i class="cis">${L.length + 1}</i>` : ''}${ic(kol.ic)}${kol.cs}<small>${kol.t}</small></button>` : ''}`;
    e.onclick = ev => {
      ev.stopPropagation();
      if (kol && (ev.target as HTMLElement).closest('[data-kolem]')) {
        kol.f();
        G.save();
        ui.hud();
        if (ui.cur === 'dopl:' + k) kresli();
        return;
      }
      if ((ev.target as HTMLElement).closest('[data-dalsi]')) {
        vse = true;
        return kresli();
      }
      const x = (ev.target as HTMLElement).closest('.it[data-k]') as HTMLElement,
        s = x && L[+x.dataset.k!];
      if (!s) return;
      G.use(s);
      if (ui.cur === 'dopl:' + k) kresli();
    };
  };
  kresli();
  // klávesy patří nabídce, a ne světu za ní: číslo vybere věc s tímhle číslem, Enter a mezerník to, na co ukazuje myš, a nic jiného
  ui.klav = kl => {
    const cislo = kl >= '1' && kl <= '9' ? [...e.querySelectorAll('.cis')].find(q => q.textContent === kl) : null,
      co = cislo ? cislo.parentElement : kl === 'enter' || kl === ' ' ? e.querySelector('.it[data-k]:hover,button.o:hover') : null,
      b = co?.matches('.it,button') ? co : co?.querySelector('.it[data-k]');
    (b as HTMLElement | null)?.click();
    return kl === 'enter' || kl === ' ' || (kl >= '0' && kl <= '9');
  };
}
/** Jedna věta o tom, co srovnání udělalo. */
/** Kolik takových chce hráč nosit u sebe: číslo na věci v batohu, červené, když jich má míň. */
export const kolikNosit = (s: St) => {
  const n = jeZasoba(s) ? nosit(s.i) : 0;
  return n ? `<span class="nos ${Math.min(s.n, kusu(s.i)) < n && !it(s).slot ? 'm' : ''}">${ic('bag')}${n}</span>` : '';
};
/** Řekne, co se srovnáním stalo. `t` = druh vozu, do kterého se uklízelo; `odjinud` = nedoplňovalo se ze skladu. */
export function hlasSrovnani(ui: Ui, r: ReturnType<typeof srovnej>, t = 'vlak', odjinud = false) {
  const o = [r.dal ? `uklizeno ${r.dal}` : '', r.vzal ? `doplněno ${r.vzal}` : ''].filter(Boolean);
  if (o.length) ui.toast('Batoh: ' + o.join(', '), 'bag', 1);
  else if (!r.chybi.length && !r.plno && !r.tezke.length) ui.toast('Batoh je srovnaný', 'check', 1);
  if (r.plno) ui.toast(`${veVete(t, 'plne')}, u tebe zůstalo ${mn(r.plno, 'kus', 'kusy', 'kusů')}`, 'crate', -1);
  const veci = (L: [string, number][]) =>
    L.slice(0, 3)
      .map(([i, n]) => (n > 1 ? n + '× ' : '') + it(i).cs.toLowerCase())
      .join(', ') + (L.length > 3 ? ` a ještě ${L.length - 3}` : '');
  if (r.chybi.length) ui.toast((odjinud ? 'Není tu: ' : 'Ve skladu není: ') + veci(r.chybi), 'crate', -1);
  if (r.tezke.length) ui.toast('Víc neuneseš, zůstalo: ' + veci(r.tezke), 'bag', -1);
}
/** Které kusy to budou, když se nevejde všechno: řádky do vysvětlivky. */
const kusySlovy = (L: [St, number][]) =>
  L.slice(0, 5)
    .map(([s, n]) => `;${it(s).cs.toLowerCase()}=${n}×`)
    .join('') + (L.length > 5 ? `;a ještě=${mn(L.length - 5, 'věc', 'věci', 'věcí')}` : '');
/** Místo, kam se dá mimo domov odkládat: hromádka u nohou, nebo otevřená skříň. */
const TADY = 'tady';
/** Domácí sklad na dálku: jen se podívat, kolik čeho doma leží. */
const DOMA = 'doma';
/** Co měl hráč vpravo naposled: příště se otevře totéž, když to jde. */
let minule: Kam | '' = '';
/** Podle čeho se věci řadí. */
const RAZENI: [string, (a: St, b: St) => number][] = [
  ['druh', (a, b) => poradi(a) - poradi(b)],
  ['cena', (a, b) => val(b) - val(a)],
  ['váha', (a, b) => it(b).kg * b.n - it(a).kg * a.n],
  ['jméno', (a, b) => it(a).cs.localeCompare(it(b).cs, 'cs')],
  ['úroveň', (a, b) => uroven(b) - uroven(a) || val(b) - val(a)]
];
/** Úroveň věci tak, jak ji ukazuje rámeček. */
const uroven = (s: St) => s.q || 0;
/** Kolik z hromádky: jeden kus, půlka, všechno. */
const kusy3 = (n: number): [number, string][] => [[1, '1'], ...(n > 3 ? [[Math.floor(n / 2), '½'] as [number, string]] : []), [n, 'vše']];
/** Kolik kusů naráz přidá krok u „nosit u sebe“: náboje po deseti. */
const krokN = (s: St) => (it(s).cat === 'naboje' ? 10 : 1);
/** Do čeho se odkládá: cizí skříň, nebo hromádka na zemi (`zem`). `b` = na čem se pozná, že ji hráč vybral do dna. */
export interface Skrin {
  id: string;
  cs: string;
  zem?: boolean;
  b?: Box;
}
/** Batoh; vedle něj sklad, auto, nebo místo, kam se dají věci odložit. `auto` = které auto má být vedle, `skrin` = otevřená cizí skříň. */
export function batohOkno(ui: Ui, auto?: string, skrin?: Skrin) {
  const G = ui.G,
    home = G.isHome(),
    /** na palubě je skladem náklad vlaku: tak se to i jmenuje a je u něj, na jak dlouho je čím topit */ vuz = vlakJa(),
    doS = vuz ? 'do vlaku' : 'do skladu',
    palivoHtml = () => {
      const P = vuz && palivoVe(vuz);
      if (!P) return '';
      const km = P.km < 10 ? P.bez : cz(Math.floor(P.km / 10) * 10) + ' km';
      return `<span class="plv ${P.km < 100 ? 'z' : ''}" data-tip="Palivo|${P.n ? 'Tolik ujede lokomotiva s tím, co vlak veze.' : `Ve vlaku není ${it(P.i).cs.toLowerCase()}, vlak se povleče na to, co se nasbírá u trati. Kup ho na trhu nebo nalož z domova.`}|${it(P.i).cs}=${P.n}×">${im(P.i)}<b>${P.n}</b>${km}</span>`;
    },
    /** Kde se dá odkládat: všude mimo domov. Hromádka vznikne, až když do ní něco přijde. */
    okolo = (): Kam[] => {
      if (skrin) return [TADY];
      const V = vedle(G, auto);
      return [...V, ...(home ? [] : [TADY]), ...(V.includes('sklad') || !maDoma() ? [] : [DOMA])];
    },
    maDoma = () => Object.values(S.cities).some(maDomov) || skladDoma().length > 0;
  let zem = skrin?.id || uNohou(G as any);
  const naZemi: St[] = [],
    tady = () => (zem && G.c.boxes[zem]) || naZemi;
  let M = okolo(),
    tab: DruhV | '' = '',
    hled = '',
    /** jen věci téhle úrovně; -1 = všechny */ jenQ = -1,
    sel: St | null = null,
    kde: Kde = 'inv',
    /** co je vpravo: sklad, nebo auto */ kam: Kam | '' =
      auto && M.includes(auto) ? auto : auto === 'sklad' && M.includes(DOMA) ? DOMA : minule && M.includes(minule) ? minule : M[0] || '';
  const t = titul(),
    e = ui.win(
      'bag',
      `<div class="btv"><div class="vyhl"></div><div class="btl ${M.length ? 'dva' : ''}"></div><div class="vyo dk"><h2>${S.name || rodem(POV[S.cls].cs, S.zena)}</h2><div class="kdo">${rodem(POV[S.cls].cs, S.zena)}${t ? ', ' + t.cs.toLowerCase() : ''} · úroveň ${S.lvl}</div><div class="kdo rub" data-tip="Peníze|Platí se jimi na tržišti, v autoplacu i lidem. Nic neváží.">${ic('coin')}${hotove(S.rub)} ₽</div><div class="vyf"></div><div class="btc"></div></div><div class="vyd pp"></div></div>`
    ).firstElementChild as HTMLElement,
    q = (s: string) => e.querySelector(s) as HTMLElement,
    F = q('.vyf');
  let fig: Figura;
  function vzhled() {
    return G.look(postavicka(POV[S.cls].look, S.tvar));
  }
  const slotOf = (s: St) => (Object.entries(S.eq).find(x => x[1] === s) || [])[0] as Slot | undefined,
    sada = (k: Kde) => (k === 'store' && kam ? (kam === TADY ? tady() : kam === DOMA ? skladDoma() : nakladK(kam)) : S.inv),
    jmK = (k: Kam) =>
      k === TADY
        ? skrin?.cs || 'Odložit tady'
        : k === DOMA
          ? 'Doma'
          : k === 'sklad'
            ? vuz
              ? 'Náklad vlaku'
              : 'Sklad'
            : autoJm(autaTu().find(a => a.id === k)!),
    /** druh vozidla, které je zrovna druhou stranou */ druhV = (k: Kam) => autaTu().find(a => a.id === k)?.t,
    icK = (k: Kam) => (k === DOMA ? 'home' : k === TADY || k === 'sklad' ? 'crate' : AUT[autaTu().find(a => a.id === k)!.t].ic),
    sedi = (s: St) => {
      const d = it(s);
      return jeDruh(s.i, tab) && (jenQ < 0 || (uroven(s) === jenQ && (!!d.slot || jenQ > 0))) && (!hled || hledaSe(s, d.cs, hled));
    },
    /** nahoře je vybraný druh, úroveň nebo hledání */ jenNeco = () => !!tab || jenQ >= 0 || !!hled;
  let L: Record<string, St[]> = {};
  const hlava = () => {
    const n = (c: DruhV | '') => [...S.inv, ...(kam ? sada('store') : [])].filter(s => jeDruh(s.i, c)).length;
    // úroveň mají jen věci na sebe a do ruky, materiál se do ní nepočítá
    const nu = (i: number) => [...S.inv, ...(kam ? sada('store') : [])].filter(s => (it(s).slot || uroven(s)) && uroven(s) === i).length;
    // poslední kus vybrané úrovně je na sobě nebo pryč: batoh nezůstane prázdný a zamčený
    if (jenQ >= 0 && !nu(jenQ)) jenQ = -1;
    q('.vyhl').innerHTML =
      [['', 'Vše', 'bag'] as [DruhV | '', string, string], ...DRUHY_V]
        .map(c => `<button class="tb ${tab === c[0] ? 'on' : ''}" data-c="${c[0]}" data-tt="${c[1]}">${ic(c[2])}<small>${n(c[0])}</small></button>`)
        .join('') +
      `<span class="urv">${ic('body')}${QN.map((c, i) => `<button class="${jenQ === i ? 'on' : ''}" data-u="${i}" ${nu(i) ? '' : 'disabled'} data-tip="Výbava: ${c}|${jenQ === i ? 'Klik: zase všechno.' : 'Zbraně a oděv téhle úrovně. Jídlo a materiál úroveň nemají.'}|kusů výbavy=${nu(i)}"></button>`).join('')}</span><button class="tb raz" data-raz="1" data-tip="Řazení|Klik: druh, cena, váha, jméno, úroveň.">${ic('vyhybka')}${RAZENI[volby.raz % RAZENI.length][0]}</button><input placeholder="hledat" value="${hled.replace(/"/g, '')}" maxlength="18">`;
  };
  const mriz = () => {
    odjelo();
    const pruh = (t: string, p: number, tip: string, pres = false) =>
      `<div class="vyv" data-tip="${tip}"><i class="${pres ? 'p' : ''}" style="width:${Math.min(100, p * 100)}%"></i><span>${t}</span></div>`;
    const dole = (k: 'inv' | 'store') => {
      if (k === 'inv') {
        const w = kg(),
          t = kgNaSobe(),
          m = maxKg();
        return pruh(
          `${cs(w)} / ${cs(m)} kg${w > m ? ` · rychlost −${brzda()} %` : t >= 0.1 ? ` · na sobě ${cs(t)}` : ''}`,
          w / m,
          `Co neseš|Věci na sobě váží jen půlku: těžký pancíř se vyplatí nosit na těle. Nad mez tě každé kilo trochu zpomalí a víc unaví.|v batohu=${cs(w - t)} kg;na sobě=${cs(t)} kg;uneseš=${cs(m)} kg`,
          w > m
        );
      }
      const l = sada('store'),
        cena = Math.round(l.reduce((a, s) => a + val(s), 0)).toLocaleString('cs');
      if (kam === TADY)
        return pruh(
          l.length ? `${mn(l.length, 'druh', 'druhy', 'druhů')} · ${Math.round(kgOf(l)).toLocaleString('cs')} kg` : 'zatím tu nic nenecháváš',
          0,
          'Odložené věci|Zůstanou ležet, dokud si pro ně nepřijdeš. Místo najdeš na plánu města.'
        );
      if (kam === DOMA)
        return pruh(
          `jen k nahlédnutí · ${mn(l.length, 'druh', 'druhy', 'druhů')} · ${cena} ₽`,
          0,
          'Co máš doma|Odsud se dá jen podívat. Brát a dávat jde doma, nebo na dvoře u skladu. Stavění a stroje z toho berou i tak.'
        );
      const vlak = kam === 'sklad' && S.vlak && S.auta?.find(x => x.nak === S.store);
      if (vlak) {
        // za jízdy si nespálené palivo drží místo: číslo sedí s tím, co se ještě vejde
        const n = zabira(vlak),
          C = vCisterne(vlak),
          r = nespaleno(),
          m = kapacita(vlak);
        return pruh(
          `${cs(n + r)} / ${cs(m)} beden · ${cena} ₽`,
          (n + r) / m,
          `Náklad vlaku|Jede s tebou.${r ? ' Palivo, které ještě neshořelo, si drží místo.' : ''}|naloženo=${cs(n)} beden;${r ? `palivo na cestu=${cs(r)} beden;` : ''}uveze=${cs(m)} beden${C.max ? `;v cisternách=${cs(C.je)} z ${cs(C.max)}` : ''}`,
          n + r > m + 0.01
        );
      }
      if (kam === 'sklad')
        return pruh(
          `${mn(l.length, 'druh', 'druhy', 'druhů')} · ${Math.round(kgOf(l)).toLocaleString('cs')} kg · ${cena} ₽`,
          0,
          `Sklad|Vejde se do něj cokoli. Dílna, stavění i dvůr berou rovnou odsud.`
        );
      const a = autaTu().find(x => x.id === kam)!,
        n = zabira(a),
        C = vCisterne(a),
        m = kapacita(a);
      return pruh(
        `${cs(n)} / ${cs(m)} beden · ${cena} ₽`,
        n / m,
        `Náklad|Pojede všude s tebou.|naloženo=${cs(n)} beden;uveze=${cs(m)} beden${C.max ? `;v cisternách=${cs(C.je)} z ${cs(C.max)}` : ''}`,
        n > m + 0.01
      );
    };
    /** Vybranou skupinu jde vzít naráz, kolik jí hráč unese; bez výběru by to bral celý sklad. */
    const vezmi = (l: St[]) => {
      if (!jenNeco() || !l.length || daleko('store')) return '';
      const U = uneseZ(l).filter(q => q[1] > 0),
        n = U.reduce((a, q) => a + q[1], 0),
        vse = l.reduce((a, s) => a + s.n, 0);
      return `<button class="bt" data-vez="1" ${n ? '' : 'disabled'} data-tip="Tyhle do batohu|${n < vse ? (n ? `Víc neuneseš.|uneseš=${n} z ${vse}×=-1${kusySlovy(U)}` : 'Víc už neuneseš.') : 'Všechno, co je tu vidět.'}">${ic('bag')}Tyhle k sobě${n ? ` · ${n}` : ''}</button>`;
    };
    const kus = (k: 'inv' | 'store') => {
      const l = (L[k] = sada(k)
          .filter(sedi)
          .sort(RAZENI[volby.raz % RAZENI.length][1])),
        // celý batoh jde vyprázdnit tam, kde se dá i brát: do skladu, nebo do auta
        sVse = k === 'inv' && !!kam && kam !== TADY && kam !== DOMA,
        vseho = sVse ? kVylozeni(l).reduce((a, s) => a + s.n, 0) : 0,
        pujde = vseho ? coVyloz(kam as Kam, l) : [],
        jde = pujde.reduce((a, q) => a + q[1], 0);
      return `<div class="vyp pp" data-kam="${k}"><h3 ${k !== 'inv' && M.length > 7 ? 'class="mnoho"' : ''}>${
        k === 'inv'
          ? `${ic('bag')}Batoh${
              home || sVse
                ? `<span class="srv">${
                    sVse
                      ? `<button class="bt" data-vse="1" ${jde ? '' : 'disabled'} data-tip="${jenNeco() ? 'Přendat, co je vidět' : 'Přendat celý batoh'}|Najednou ${kam === 'sklad' ? doS : veVete(druhV(kam!), 'do')}. Co máš na sobě, zůstane.${kVylozeni(l).length < l.length ? ' Památka, která působí z kapsy, taky.' : ''}|${jde < vseho ? `vejde se=${jde} z ${vseho}×=-1${kusySlovy(pujde)}` : ''}|${jenNeco() ? 'Podle toho, co máš nahoře vybrané.' : 'Nahoře jde vybrat jen jídlo, léky a další.'}">${ic(icK(kam as Kam))}${jenNeco() ? 'Tyhle' : 'Vše'} ${kam === 'sklad' ? doS : 'naložit'}</button>`
                      : ''
                  }`
                : ''
            }${
              home || sVse
                ? `<button class="bt" data-srov="1" data-tip="Srovnat batoh|Materiál, cennosti a náhradní výbava ${home || kam === 'sklad' ? doS : veVete(druhV(kam!), 'do')}. Co máš nosit u sebe, to se doplní.">${ic('sklad')}Srovnat</button>${home ? `<button class="tb ${S.samo ? 'on' : ''}" data-samo="1" data-tip="Srovnat vždy|Udělá se to samo, kdykoli přijdeš domů.|teď=${S.samo ? 'zapnuto' : 'vypnuto'}">vždy</button>` : ''}`
                : ''
            }${home || sVse ? '</span>' : ''}`
          : M.length > 1
            ? // víc aut se jmény se na řádek nevejde: jméno má jen to otevřené, ostatní pod myší
              M.map(
                m =>
                  `<button class="tb ${m === kam ? 'on' : ''}" data-mi="${m}" data-tip="${jmK(m)}">${ic(icK(m))}${M.length < 4 || m === kam || m === 'sklad' || m === DOMA ? jmK(m) : ''}</button>`
              ).join('')
            : `${ic(icK(kam))}${jmK(kam)}${kam === 'sklad' ? palivoHtml() : ''}`
      }${
        k === 'store' && kam !== 'sklad' && kam !== TADY && kam !== DOMA && home
          ? `<span class="srv">${vezmi(l)}<button class="bt" data-vyl="1" ${sada('store').length ? '' : 'disabled'} data-tip="Vše do skladu|Celý náklad (${sada('store').reduce((x, s) => x + s.n, 0)}×), i palivo a jídlo.">${ic('sklad')}Vše do skladu</button></span>`
          : k === 'store' && vezmi(l)
            ? `<span class="srv">${vezmi(l)}</span>`
            : ''
      }</h3><div class="vym">${
        l
          .map((s, i) => {
            return itm(s, k + ':' + i, s === sel ? 'on' : '', zamek(s) + (k === 'inv' ? kolikNosit(s) : ''));
          })
          .join('') ||
        `<div class="mono" style="grid-column:1/-1;padding:14px 4px;font-size:15px">${hled || tab || jenQ >= 0 ? 'Nic takového.' : 'Prázdno.'}</div>`
      }</div>${dole(k)}</div>`;
    };
    const sc = [...e.querySelectorAll('.vym')].map(x => x.scrollTop);
    q('.btl').innerHTML = kus('inv') + (kam ? kus('store') : '');
    [...e.querySelectorAll('.vym')].forEach((x, i) => (x.scrollTop = sc[i] || 0));
  };
  /** Pro každé místo na těle nejlepší kus, který je lepší než to, co na něm postava má. Zbraně si hráč vybírá sám. */
  const lepsi = () => {
    const K = (kam === 'sklad' ? ['inv', 'store'] : ['inv']) as Kde[];
    return coObleci(
      S.eq,
      K.flatMap(k => sada(k)),
      V => pohorsi(V, kamStare())
    ).map((s): [St, Kde] => [s, K.find(k => sada(k).includes(s))!]);
  };
  /** Kam jde to, co měl hráč na sobě: doma rovnou do skladu, jinde do batohu. */
  const kamStare = () => (kam === 'sklad' ? S.store : S.inv);
  /** Lepší kusy, které by hráče zpomalily nebo mu zhoršily dojem: ty se samy neoblečou, jen se o nich řekne. */
  const zaCenu = (lep: St[]) =>
    coObleci(S.eq, kam === 'sklad' ? [...S.inv, ...S.store] : S.inv)
      .filter(s => !lep.includes(s))
      .map((s): [St, string] => [s, cenaPrevleku([...lep.filter(q => it(q).slot !== it(s).slot), s], kamStare())])
      .filter(q => q[1]);
  const telo = () => {
    F.querySelectorAll('.sl,.lep,.doj,.blz').forEach(x => x.remove());
    const dj = dojem().n,
      dc = rodem(DOJEM[dj][0], S.zena);
    F.insertAdjacentHTML(
      'beforeend',
      `<div class="doj ${dj > 2 ? 'z' : ''}" data-tip="${dc}|${DOJEM[dj][1]}">${'<i class="on"></i>'.repeat(dj)}${'<i></i>'.repeat(4 - dj)}<span>${dc}</span></div><button class="blz" data-blz="1" data-tip="Zblízka|Přiblíží obličej a zase celou postavu. Jde to i kolečkem.">${ic('search')}</button>`
    );
    const lep = lepsi();
    if (lep.length)
      F.insertAdjacentHTML(
        'beforeend',
        `<button class="lep" data-lep="1" data-tip="Obléct lepší|Co máš na sobě teď, půjde do ${kam === 'sklad' ? 'skladu' : 'batohu'}.|${lep
          .map(([s]) => `${it(s).cs}=${(S.eq[it(s).slot!] && vymena(s, S.eq[it(s).slot!]!, 2)) || 'lepší'}=1`)
          .concat(zaCenu(lep.map(q => q[0])).map(([s, c]) => `${it(s).cs}, jen ručně=${c}=-1`))
          .join(
            ';'
          )}|Co něco ubírá${temp() > 18 ? ', v tomhle vedru hřeje' : ''} nebo by tě zpomalilo, to si vybereš jen ručně.">▲ Obléct lepší · ${lep.length}</button>`
      );
    for (const [k, i, t, st] of MISTA) {
      const s = S.eq[k],
        d = document.createElement('div');
      const jde = !!s && !!sel && kde !== 'eq' && (it(sel).slot === 'zbran' ? mistoZbrani(sel) : it(sel).slot) === k;
      d.className = `sl q${s?.q || 0} ${s && s === sel ? 'on' : ''} ${jde ? (sel && sada('store') === S.store && S.store.includes(sel) ? 'uhne sk' : 'uhne') : ''}`;
      d.style.cssText = st;
      d.dataset.s = k;
      d.dataset.tt = t;
      d.innerHTML = s ? imK(s) : `<div class="g">${ic(i)}</div>`;
      F.append(d);
    }
    const ted = cisla(),
      jine = sel && kde !== 'eq' && it(sel).slot ? zkus(sel) : null,
      [v, pak] = venkuVydrzi();
    q('.btc').innerHTML =
      ted
        .map(([n, a, j], i) => {
          const d = jine ? jine[i][1] - a : 0;
          return `<div>${n}<b>${j === ' %' && a > 0 ? '+' : ''}${a}${j}${d ? `<i class="${d > 0 ? 'p' : 'm'}">${d > 0 ? '+' : '−'}${Math.abs(d)}${j === '°' ? j : ''}</i>` : ''}</b></div>`;
        })
        .join('') +
      `<div style="grid-column:1/3;border:0" data-tip="Venku|Za jak dlouho ti pod širým nebem dojde první potřeba. Potom začne ubývat zdraví.|v oblečení nemrzneš do=${String(Math.round(16 - mod('heat'))).replace('-', '−')}°;tady teď=${tadyTeplo(G)}|">venku při ${String(Math.round(temp())).replace('-', '−')}° vydržíš<b style="${v < 150 ? 'color:var(--zle)' : ''}">${v > 6000 ? 'dlouho' : v < 90 ? Math.round(v) + ' min' : Math.round(v / 60) + ' h'}${v > 6000 ? '' : ` <i style="color:var(--t3)">a pak ${pak}</i>`}</b></div>`;
  };
  /** Čísla postavy, kdyby tu věc měla na sobě. */
  const zkus = (s: St) => {
    const d = it(s),
      drzi = S.hold,
      k: Slot = d.slot === 'zbran' ? mistoZbrani(s) : d.slot!,
      o = S.eq[k];
    S.eq[k] = s;
    if (k === 'zbran' || k === 'zbran2') S.hold = k;
    const r = cisla();
    S.hold = drzi;
    if (o) S.eq[k] = o;
    else delete S.eq[k];
    return r;
  };
  /** Odkud se dá nabít: z batohu, a kdo je doma, i ze skladu. */
  const odkudNabit = () => (home ? [S.inv, S.store] : [S.inv]);
  const co = (s: St): [string, string, string][] => {
    if (daleko(kde)) return [];
    const d = it(s),
      o: [string, string, string][] = [],
      n = slotOf(s);
    if (n) o.push(['off', 'x', 'Sundat']);
    else {
      const u = jdePouzit(s);
      if (d.slot) o.push(['on', 'check', d.slot === 'zbran' ? 'Do ruky' : 'Nasadit']);
      if (u) o.push(['use', ...u]);
    }
    // co má díly, to se opravuje, upravuje i rozebírá v dílně
    if (druhVeci(d)) {
      if ((s.o || 0) > 3) o.push(['opr', 'hammer', 'Opravit']);
      // co zbylo ve staré zbrani, to hráč musí umět dostat ven i bez prodeje a rozebrání
      if (kNabiti(s, odkudNabit())) o.push(['nab', 'naboj', `Nabít ${mn(kNabiti(s, odkudNabit()), 'náboj', 'náboje', 'nábojů')}`]);
      if (nabitoV(s)) o.push(['vyj', 'bag', `Vyjmout ${mn(nabitoV(s), 'náboj', 'náboje', 'nábojů')}`]);
      o.push(['upr', 'gears', 'Upravit']);
    } else if (!n && !jeZam(s) && (kam === 'sklad' || kde !== 'store') && jdeRozebrat(s)) o.push(['roz', 'recycle', 'Rozebrat']);
    return o;
  };
  /** Přendat a zahodit: po kuse, půlku, nebo všechno. */
  const presuny = (s: St): [string, string, string][] => {
    if (slotOf(s)) return [];
    const o: [string, string, string][] = [];
    if (daleko(kde)) return o;
    if (kde === 'store') o.push(['take', 'bag', 'Do batohu']);
    else {
      if (kam && kam !== DOMA)
        o.push(['put', icK(kam), kam === 'sklad' ? 'D' + doS.slice(1) : kam === TADY ? (skrin ? 'Dát sem' : 'Odložit tady') : 'Naložit']);
      if (!home && kam !== TADY) o.push(['drop', 'crate', 'Odložit tady']);
    }
    return o;
  };
  const detail = () => {
    const D = q('.vyd');
    if (!sel) {
      D.innerHTML = `<div class="rad"><span><b>Pravé tlačítko</b>použít, obléct</span>${kam ? `<span><b>Shift + klik</b>přendat hromádku</span><span><b>Shift + pravé</b>jeden kus, drž a jedou další</span>` : ''}<span><b>Tažení</b>${kam ? 'na postavu nebo vedle' : 'na postavu, ven z okna odložit'}</span></div>${prk()}`;
      return;
    }
    const s = sel,
      d = it(s),
      U = nahravka(s)
        ? ['nahrávka: ' + s.u!.map(k => KRAJ[k]?.cs || k).join(', '), 'vzácná, sama se nikam neuklidí']
        : s.i === 'dopis'
          ? adresaDopisu(s)
            ? ['vezmi ho tam, dům i byt se ukážou na mapě']
            : ['přečti ho a uvidíš, kdo na něj čeká', 'za doručení je odměna']
          : s.i === 'esus' && s.u
            ? ucinkyJidla(jidloZ(s)).map(([a, b]) => a.toLowerCase() + ' ' + b)
            : uziti(s.i).slice(0, 5),
      n = nosit(s.i),
      z = jeZam(s),
      P = presuny(s);
    D.innerHTML = `<div class="it q${d.slot ? s.q || 0 : Math.min(3, d.q)}">${imK(s)}</div><div style="min-width:0"><h3>${d.cs}${s.n > 1 ? ` <small>${s.n} ks</small>` : ''}<small style="color:#c1a86a">${cs(val(s))} ₽</small><button class="zam ${z ? 'on' : ''}" data-zam="1" data-tip="${z ? 'Zamčené' : 'Zamknout'}|Zamčenou věc neprodáš, nerozebereš ani nezahodíš omylem.${d.food ? ' Doma ti ji nikdo nesní.' : ''}">${ic(z ? 'zamek' : 'zamek2')}</button></h3>${d.slot ? `<div class="jakr">${stitekQ(s)}</div>` : ''}<div class="fa">${facts(
      s
    )
      .map(f => `<span>${f}</span>`)
      .join(
        ''
      )}${d.slot && s.o ? `<span style="color:${s.o > 60 ? 'var(--zle)' : 'var(--t2)'}">opotřebení ${Math.round(s.o)} %</span>` : ''}</div>${U.length ? `<div class="na">${U.join(' · ')}</div>` : ''}</div>${
      slotOf(s) || !jeZasoba(s)
        ? ''
        : `<div class="kns" data-tip="Nosit u sebe|Kolik jich chceš mít v batohu. Doma i u vozu to srovná jedno tlačítko.|${naPrevoz(s.i) ? 'tvoje ' : ''}v batohu=${kusu(s.i)}${naPrevoz(s.i) ? `;na převoz, nepočítá se=${naPrevoz(s.i)}` : ''}|Klik na číslo: ${klikNosit(s) ? `nosit ${klikNosit(s)}` : 'zrušit'}"><small>nosit u sebe</small><span><button data-nos="-1">−</button><b data-nos="0">${n || '–'}</b><button data-nos="1">+</button></span></div>`
    }<div class="ac">${co(s)
      .map(a => {
        if (a[0] !== 'roz') return `<button class="bt" data-x="${a[0]}">${ic(a[1])}${a[2]}</button>`;
        // celou hromádku naráz: potrvá to stejně jako po jednom, jen bez klikání
        const tip = (k: number) =>
          ` data-tip="Rozebrat${k > 1 ? ` ${k}×` : ''}|Zbude: ${zbytky(s)
            .map(([i, m]) => `${m * k}× ${ITEMS[i].cs.toLowerCase()}`)
            .join(', ')}.|potrvá=${potrva(ROZEBER_MIN * k)}${kPlanu(s.i) ? `;k plánu=${kPlanu(s.i)!.join(' z ')}` : ''}"`;
        return s.n > 1
          ? `<span class="prs"><i>${ic(a[1])}${a[2]}</i>${kusy3(s.n)
              .map(([k, t]) => `<button data-x="roz" data-n="${k}"${tip(k)}>${t}</button>`)
              .join('')}</span>`
          : `<button class="bt" data-x="roz"${tip(1)}>${ic(a[1])}${a[2]}</button>`;
      })
      .join('')}${P.map(a =>
      s.n > 1
        ? `<span class="prs"><i>${ic(a[1])}${a[2]}</i>${kusy3(s.n)
            .map(([k, t]) => `<button data-x="${a[0]}" data-n="${k}">${t}</button>`)
            .join('')}</span>`
        : `<button class="bt" data-x="${a[0]}">${ic(a[1])}${a[2]}</button>`
    ).join('')}</div>`;
  };
  const prk = () => {
    const P = PERKS.filter(p => S.perks[p.id]);
    return P.length
      ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto">${P.map(
          p =>
            `<span class="tag" data-tip="${p.cs}|${p.t ? p.t(S.perks[p.id]) + '.' : ''}|${(Object.entries(p.m) as [Mod, number][])
              .map(([m, v]) => `${MOD[m][0]}=${hodnota(m, v * S.perks[p.id])}`)
              .join(';')}">${ic(p.ic)}${S.perks[p.id] > 1 ? S.perks[p.id] : ''}</span>`
        ).join('')}</div>`
      : '';
  };
  /** Auto mohlo mezitím odjet. Vrátí, jestli vedle batohu už není to, co tam bylo. */
  const odjelo = () => {
    M = okolo();
    if (!kam || M.includes(kam)) return false;
    kam = M[0] || '';
    if (kde === 'store') ((sel = null), (kde = 'inv'));
    q('.btl').classList.toggle('dva', !!kam);
    return true;
  };
  const kresli = () => {
    odjelo();
    hlava();
    // co výběr nahoře schoval, to nemůže zůstat vybrané: tlačítka dole by pracovala s něčím, co není vidět
    if (sel && !slotOf(sel) && !sedi(sel)) sel = null;
    mriz();
    telo();
    detail();
  };
  /** Kdo vybere cizí skříň do dna odsud, dopadne stejně, jako když ji vybere rovnou. */
  let cizi = !!skrin?.b && !!(G.c.boxes[skrin.id] || []).length;
  const doDna = () => {
    if (!cizi || kam !== TADY || G.c.boxes[skrin!.id]?.length) return;
    cizi = false;
    G.vybrano(skrin!.b!);
  };
  /** Z dílny se vrací na tutéž věc; jen když ji tam rozebral, není co ukazovat. */
  const poDilne = () => {
    if (sel && !jeste(sel)) sel = null;
    fig.look(vzhled());
    kresli();
  };
  const jeste = (s: St) => S.inv.includes(s) || (!!kam && sada('store').includes(s)) || Object.values(S.eq).includes(s);
  /** Nechá věc tady: ve skříni, na hromádce u nohou, nebo založí novou. */
  const odloz = (x: St) => {
    if (skrin) add((G.c.boxes[zem] ||= []), x);
    else if (zem && G.c.boxes[zem]) add(G.c.boxes[zem], x);
    else zem = G.drop(G.me.x, G.me.z, [x], HROMADKA);
    zapis(G.c, zem, x);
  };
  /** Skladem je i náklad vlaku, ve kterém hráč jede, a ten má svůj strop. */
  const plno = () =>
    ui.toast(kam === 'sklad' ? 'Vlak je plný' : lehkeLetadlo(autaTu().find(a => a.id === kam)) || veVete(druhV(kam!), 'plne'), icK(kam!), -1);
  /** Zamčenou věc nejde nechat ležet venku, ať se to zkusí kterýmkoli způsobem. Do skříně, skladu a auta ano. */
  const drziZamek = (s: St) => kam === TADY && (!skrin || skrin.zem) && jeZam(s) && (ui.toast('Je to zamčené', 'zamek', -1), true);
  const udelej = (a: string, s: St, odkud: Kde, n = s.n, misto?: Slot) => {
    if (odjelo()) return kresli();
    if (daleko(odkud) || (a === 'put' && kam === DOMA)) return void nedosahne();
    // věc mezitím odešla jinam: vybraná už být nemůže
    if (!jeste(s)) {
      if (sel === s) sel = null;
      return kresli();
    }
    const z = sada(odkud);
    if (a === 'use') {
      if (!pouzijZ(G, s, z)) return kresli();
      doDna();
    } else if (a === 'on') {
      ui.equip(s, z, misto);
      doDna();
      fig.hraj(it(s).slot === 'zbran' ? 'aim' : 'search');
    } else if (a === 'off') {
      const k = slotOf(s)!;
      delete S.eq[k];
      add(S.inv, s);
      if (!maSvetlo()) S.torch = false;
      G.dress();
      fig.stuj();
    } else if (a === 'put' || a === 'take') {
      const m = a === 'put' && kam && kam !== TADY ? Math.min(n, vejde(kam, s.i)) : n;
      if (a === 'put' && !kam) return;
      if (a === 'put' && drziZamek(s)) return;
      if (m < 1) return plno();
      if (m < n) ui.toast(`Vešlo se jen ${m} z ${n}`, icK(kam), -1);
      if (a === 'put' && kam === TADY) {
        const x = take(z, s, m);
        if (x) odloz(x);
      } else preloz(z, a === 'put' ? sada('store') : S.inv, s, m, true);
      // z vybrané hromádky na zemi nic nezbude
      if (a === 'take' && kam === TADY && !z.length && !skrin) ((zem = ''), G.bags());
      if (a === 'take') doDna();
    } else if (a === 'drop') {
      if (jeZam(s)) return ui.toast('Je to zamčené', 'zamek', -1);
      const x = take(S.inv, s, n);
      if (x) odloz(x);
    } else if (a === 'roz') {
      const chci = Math.min(n, s.n),
        z = rozeberVic(G, s, chci);
      if (z) ui.toast((z.n < chci ? `Hotovo ${z.n} z ${chci}: ` : '') + z.z.map(([i, k]) => `+${k} ${ITEMS[i].cs}`).join(', '), 'recycle', 1);
      doDna();
    } else if (a === 'nab') {
      const nb = nabijZ(s, odkudNabit());
      if (!nb) return;
      audio.sfx('reload');
      ui.toast(`Nabito ${s.z} z ${it(s).mag}`, 'naboj', 1);
    } else if (a === 'vyj') {
      // náboje jdou k hráči, aby je nová zbraň měla odkud brát; nenabitá zbraň zůstane, kde je
      const nb = nabitoV(s);
      if (!nb) return;
      add(S.inv, { i: it(s).ammo!, n: nb });
      s.z = 0;
      ui.toast(`+${nb} ${ITEMS[it(s).ammo!].cs}`, 'bag', 1);
    } else if (a === 'upr' || a === 'opr') return ui.odskoc('Batoh', () => ui.dilna('vybava', s, undefined, undefined, doDna), poDilne);
    if (ui.cur !== 'bag') return;
    if (sel && !jeste(sel)) sel = null;
    audio.sfx(a === 'on' || a === 'off' ? 'clank' : 'click', { vol: 0.6 });
    fig.look(vzhled());
    G.save();
    ui.hud();
    kresli();
  };
  /** Věc leží doma a hráč je pryč: jen se na ni dívá. */
  const daleko = (k: Kde) => k === 'store' && kam === DOMA,
    nedosahne = () => ui.toast('To je doma. Odsud se dá jen podívat', 'home', -1);
  /** Vezme to teď druhá strana? Když ne, rovnou řekne proč. */
  const jdeOdlozit = (s: St) => {
    if (kam === DOMA) return (nedosahne(), false);
    if (!kam || drziZamek(s)) return false;
    return kam === TADY || vejde(kam, s.i) >= 1 || (plno(), false);
  };
  /** Kolik se bude nosit po kliknutí na číslo: napřed tolik, kolik má hráč teď, podruhé nic. */
  const klikNosit = (s: St) => {
    const n = nosit(s.i),
      ma = kusu(s.i);
    return n && n === ma ? 0 : ma || (n ? 0 : krokN(s));
  };
  /** Nejrozumnější věc, co se dá s předmětem hned udělat. */
  const rychle = (s: St, k: Kde) => {
    const d = it(s),
      u = jdePouzit(s);
    if (k === 'eq') return udelej('off', s, k);
    if (d.slot) return udelej('on', s, k);
    if (u) return udelej('use', s, k);
    // na zem nic neupadne omylem: odložit jde tlačítkem, tažením nebo se Shiftem
    if (kam && (k === 'store' || kam !== TADY || (skrin && !skrin.zem))) return udelej(k === 'store' ? 'take' : 'put', s, k);
    [sel, kde] = [s, k];
    ui.toast('Na tohle teď není použití', d.cat === 'material' ? 'gears' : 'bag', -1);
    mriz();
    telo();
    detail();
  };
  const najdi = (t: HTMLElement): [St, Kde] | null => {
    const a = t.closest('.it[data-k]') as HTMLElement,
      b = t.closest('[data-s]') as HTMLElement;
    if (a?.dataset.k) {
      const [k, i] = a.dataset.k.split(':'),
        s = L[k]?.[+i];
      return s ? [s, k as Kde] : null;
    }
    const s = b && S.eq[b.dataset.s as Slot];
    return s ? [s, 'eq'] : null;
  };
  // ——— tažení ———
  let tah: { s: St; k: Kde; x: number; y: number; g: HTMLElement | null; od: HTMLElement; id: number } | null = null,
    nedavno = 0;
  const cil = (x: number, y: number): [HTMLElement | null, string] => {
    const t = document.elementFromPoint(x, y) as HTMLElement | null;
    const f = t?.closest('.vyo') as HTMLElement,
      p = t?.closest('[data-kam]') as HTMLElement;
    return f ? [f, 'eq'] : p ? [p, p.dataset.kam!] : [null, t && e.closest('.w')!.contains(t) ? '' : 'ven'];
  };
  e.addEventListener('pointerdown', ev => {
    if (ev.button || ev.pointerType !== 'mouse') return;
    const f = najdi(ev.target as HTMLElement);
    if (!f) return;
    zrus();
    tah = {
      s: f[0],
      k: f[1],
      x: ev.clientX,
      y: ev.clientY,
      g: null,
      od: (ev.target as HTMLElement).closest('.it,.sl') as HTMLElement,
      id: ev.pointerId
    };
  });
  /** Tažení skončilo, aniž by hráč věc pustil: všechno zůstane, kde bylo, a po tažení nic nezbude. */
  const zrus = () => {
    if (!tah) return;
    tah.g?.remove();
    tah.od.classList.remove('tah');
    tah = null;
    e.querySelectorAll('.cil').forEach(x => x.classList.remove('cil'));
  };
  const pohyb = (ev: PointerEvent) => {
    if (!e.isConnected) return pryc();
    if (!tah || ev.pointerId !== tah.id) return;
    // tlačítko pustil mimo okno prohlížeče: o tom se nikdo nedozví, dokud se myš nevrátí
    if (!ev.buttons) return zrus();
    if (!tah.g) {
      if (Math.hypot(ev.clientX - tah.x, ev.clientY - tah.y) < 7) return;
      tah.g = document.createElement('div');
      tah.g.className = 'vyt';
      tah.g.innerHTML = imK(tah.s);
      ui.root.append(tah.g);
      tah.od.classList.add('tah');
      ui.tip?.hide();
      const d = it(tah.s);
      if (d.slot) F.querySelectorAll(`[data-s="${d.slot}"]${d.slot === 'zbran' ? ',[data-s="zbran2"]' : ''}`).forEach(x => x.classList.add('cil'));
    }
    tah.g.style.left = ev.clientX / U.k + 'px';
    tah.g.style.top = ev.clientY / U.k + 'px';
    const [c, k] = cil(ev.clientX, ev.clientY);
    e.querySelectorAll('.vyp').forEach(x => x.classList.toggle('cil', x === c && k !== tah!.k));
  };
  const pust = (ev: PointerEvent) => {
    if (!e.isConnected) return pryc();
    const t = tah;
    if (!t || ev.pointerId !== t.id) return;
    tah = null;
    if (!t.g) return;
    t.g.remove();
    nedavno = performance.now();
    const [, k] = cil(ev.clientX, ev.clientY),
      d = it(t.s),
      // puštěná na konkrétní místo pro zbraň patří tam; na postavu si hra vybere sama
      sl = (document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-s]') as HTMLElement | null)?.dataset.s;
    if (k === 'eq' && t.k === 'eq' && d.slot === 'zbran' && (sl === 'zbran' || sl === 'zbran2')) {
      // z ruky do ruky: co je v té druhé, jde na uvolněné místo, nabité tak, jak je
      if (slotOf(t.s) === sl) return kresli();
      prohodZbrane(sl);
      G.dress();
      G.look2();
      audio.sfx('clank', { vol: 0.6 });
      fig.look(vzhled());
      G.save();
      ui.hud();
      return kresli();
    }
    if (k === 'eq' && t.k !== 'eq') {
      if (d.slot) return udelej('on', t.s, t.k, t.s.n, d.slot === 'zbran' && (sl === 'zbran' || sl === 'zbran2') ? sl : undefined);
      if (jdePouzit(t.s)) return udelej('use', t.s, t.k);
    } else if (k === 'inv' && t.k === 'store') return udelej('take', t.s, t.k);
    else if (k === 'store' && t.k === 'inv') return udelej('put', t.s, t.k);
    else if ((k === 'inv' || k === 'store') && t.k === 'eq') {
      // co nemá kam jít, zůstane na těle: odmítnuté přetažení nikoho neodzbrojí
      if (k === 'store' && !jdeOdlozit(t.s)) return kresli();
      udelej('off', t.s, 'eq');
      const x = S.inv[S.inv.length - 1];
      if (k === 'store' && x?.i === t.s.i) udelej('put', x, 'inv');
      return;
    } else if (k === 'ven' && t.k === 'inv' && !home) return udelej('drop', t.s, t.k);
    else if (k === 'ven' && t.k === 'inv') ui.toast('Doma se nic nezahazuje', 'home', -1);
    kresli();
  };
  const pryc = () => {
    zrus();
    removeEventListener('pointermove', pohyb);
    removeEventListener('pointerup', pust);
    removeEventListener('pointercancel', prerus);
    removeEventListener('blur', zrus);
    fig.konec();
  };
  const prerus = (ev: PointerEvent) => void (ev.pointerId === tah?.id && zrus());
  addEventListener('pointermove', pohyb);
  addEventListener('pointerup', pust);
  addEventListener('pointercancel', prerus);
  addEventListener('blur', zrus);
  // ať okno zavře cokoli, tažená věc nezůstane viset nad hrou
  ui.po = pryc;
  drz(
    e,
    ev => {
      const f = ev.shiftKey ? najdi(ev.target as HTMLElement) : null;
      if (!f) return null;
      ui.tip?.hide();
      if (f[1] !== 'eq' && kam === DOMA) return () => (nedosahne(), 0);
      if (f[1] === 'eq' || !kam) return () => (prendej(f, 1), 0);
      const [s, k] = f,
        d: Kde = k === 'store' ? 'inv' : 'store';
      return n => {
        if (odjelo() || !sada(k).includes(s) || (d === 'store' && drziZamek(s))) return 0;
        const m = Math.min(n, s.n, d === 'store' && kam !== TADY ? vejde(kam!, s.i) : n);
        if (m < 1) return (plno(), 0);
        const naZem = d === 'store' && kam === TADY,
          x = naZem ? take(sada(k), s, m) : preloz(sada(k), sada(d), s, m, true);
        if (!x) return 0;
        if (naZem) odloz(x);
        audio.sfx('click', { vol: 0.5 });
        if (sel && !jeste(sel)) sel = null;
        kresli();
        return m;
      };
    },
    m => {
      if (!m || ui.cur !== 'bag') return;
      if (kam === TADY && !skrin && G.c.boxes[zem] && !G.c.boxes[zem].length) ((zem = ''), G.bags());
      doDna();
      G.save();
      ui.hud();
      kresli();
    }
  );
  e.addEventListener('contextmenu', ev => {
    ev.preventDefault();
    ev.stopPropagation();
    const f = najdi(ev.target as HTMLElement);
    if (!f) return;
    ui.tip?.hide();
    rychle(...f);
  });
  /** Shift: přendá n kusů na druhou stranu. */
  const prendej = (f: [St, Kde], n = f[0].n) => {
    if (f[1] === 'eq') return udelej('off', f[0], 'eq');
    if (!kam) return ui.toast('Není kam. Sklad je doma a vozidla stojí venku', 'crate', -1);
    udelej(f[1] === 'store' ? 'take' : 'put', f[0], f[1], n);
  };
  let last = 0,
    kdo: St | null = null;
  e.addEventListener('click', ev => {
    const t = ev.target as HTMLElement;
    ev.stopPropagation();
    if (performance.now() - nedavno < 120) return;
    let x = t.closest('[data-x]') as HTMLElement;
    if (x && sel) return udelej(x.dataset.x!, sel, kde, x.dataset.n ? +x.dataset.n : sel.n);
    if (sel && t.closest('[data-zam]')) {
      zamkni(sel);
      audio.sfx(jeZam(sel) ? 'locked' : 'click', { vol: 0.5 });
      G.save();
      return kresli();
    }
    if (sel && (x = t.closest('[data-nos]') as HTMLElement)) {
      const n = nosit(sel.i),
        k = krokN(sel) * (ev.shiftKey ? 10 : 1);
      nastavNosit(sel.i, +x.dataset.nos! ? Math.max(0, n + k * +x.dataset.nos!) : klikNosit(sel));
      audio.sfx('click', { vol: 0.4 });
      G.save();
      return kresli();
    }
    if (t.closest('[data-blz]')) return void fig.priblizit();
    if (t.closest('[data-lep]')) {
      const stare = kamStare();
      for (const [s, k] of lepsi()) ui.equip(s, sada(k), undefined, stare);
      fig.look(vzhled());
      sel = null;
      audio.sfx('loot');
      fig.hraj('search');
      G.save();
      return kresli();
    }
    if ((x = t.closest('[data-u]') as HTMLElement)) {
      jenQ = jenQ === +x.dataset.u! ? -1 : +x.dataset.u!;
      audio.sfx('click', { vol: 0.4 });
      return kresli();
    }
    if (t.closest('[data-raz]')) {
      volby.raz = (volby.raz + 1) % RAZENI.length;
      pis();
      audio.sfx('click', { vol: 0.4 });
      return kresli();
    }
    if ((x = t.closest('[data-mi]') as HTMLElement)) {
      kam = minule = x.dataset.mi!;
      sel = null;
      audio.sfx('paper', { vol: 0.4 });
      return kresli();
    }
    if (t.closest('[data-samo]')) {
      if (S.samo) delete S.samo;
      else S.samo = 1;
      audio.sfx('click', { vol: 0.5 });
      G.save();
      return kresli();
    }
    if (t.closest('[data-vyl]')) {
      for (const s of [...sada('store')]) {
        preloz(sada('store'), S.store, s);
      }
      if (sel && !jeste(sel)) sel = null;
      audio.sfx('loot', { vol: 0.6 });
      G.save();
      return kresli();
    }
    if ((x = t.closest('[data-c]') as HTMLElement)) {
      tab = tab === x.dataset.c ? '' : (x.dataset.c as DruhV);
      sel = null;
      audio.sfx('paper', { vol: 0.4 });
      return kresli();
    }
    if (t.closest('[data-vez]') && kam && !daleko('store')) {
      if (odjelo()) return kresli();
      const Z = sada('store');
      let n = 0;
      for (const [s, k] of uneseZ(L.store || [])) {
        if (k > 0) n += preloz(Z, S.inv, s, k, true)?.n || 0;
      }
      if (kam === TADY && !Z.length && !skrin) ((zem = ''), G.bags());
      if (n) doDna();
      if (sel && !jeste(sel)) sel = null;
      audio.sfx(n ? 'loot' : 'locked', { vol: 0.6 });
      G.save();
      ui.hud();
      return kresli();
    }
    if (t.closest('[data-vse]') && kam) {
      if (odjelo()) return kresli();
      const r = vyloz(kam, [...(L.inv || [])]);
      if (sel && !jeste(sel)) sel = null;
      audio.sfx(r.dal ? 'loot' : 'locked', { vol: 0.6 });
      if (r.plno)
        ui.toast(
          `${kam === 'sklad' ? 'Vlak je plný' : veVete(druhV(kam), 'plne')}, u tebe zůstalo ${mn(r.plno, 'kus', 'kusy', 'kusů')}`,
          icK(kam),
          -1
        );
      G.save();
      ui.hud();
      return kresli();
    }
    if (t.closest('[data-srov]')) {
      if (odjelo()) return kresli();
      // doma je skladem sklad, i když je vedle otevřené auto. Venku to, u čeho hráč stojí
      const r = home || !kam ? srovnej() : srovnej(kam);
      if (sel && !jeste(sel)) sel = null;
      audio.sfx(r.dal || r.vzal ? 'loot' : 'locked', { vol: 0.6 });
      hlasSrovnani(ui, r, home || kam === 'sklad' ? undefined : druhV(kam as Kam), !home && kam !== 'sklad');
      G.save();
      ui.hud();
      return kresli();
    }
    const f = najdi(t);
    if (!f) return;
    const now = performance.now();
    if (ev.shiftKey) return prendej(f);
    if (kdo === f[0] && now - last < 350) {
      last = 0;
      return rychle(...f);
    }
    last = now;
    kdo = f[0];
    [sel, kde] = f;
    audio.sfx('click', { vol: 0.4 });
    mriz();
    telo();
    detail();
  });
  e.addEventListener('input', ev => {
    hled = (ev.target as HTMLInputElement).value;
    sel = null;
    mriz();
    // s vybranou věcí zmizí i to, co by u postavy změnila
    telo();
    detail();
  });
  // psaní do hledání nesmí ovládat hru
  e.addEventListener('keydown', ev => {
    if ((ev.target as HTMLElement).tagName === 'INPUT' && ev.key !== 'Escape') ev.stopPropagation();
  });
  kresli();
  ui.batohZnovu = kresli;
  // až teď je jasné, kolik místa vedle čísel na postavu zbylo
  fig = new Figura(vzhled(), F.clientWidth || 330, F.clientHeight || 380, 2.02);
  F.prepend(fig.el);
}
