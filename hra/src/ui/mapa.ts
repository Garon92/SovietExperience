// Svaz v noci: města, hlasy a cesty nad skutečným terénem. Karta cesty a cesta sama. Kresba je v map/kresba, přijímač v naslouch.
import { dolozi, doplnVuz, sDolozenym, setriParta } from '../game/naklad';
import { cimTam, kudyTam } from '../game/kudytam';
import { kolikJe, odlozeno } from '../game/odlozene';
import { rozsviceno as okenM } from '../game/obyvatele';
import { nalezeny } from '../game/divy';
import { coSTmou, kdyTma, ohrozene, slovoT, zhaslo } from '../game/tma';
import { jizdniRad } from '../game/koleje';
import { prepniZavazadla, zavazadla } from './zavazadla';
import { posliCety, tratCesty } from './trat';
import { vagony } from './vlak';
import { domov, domovMesto } from '../game/svet';
import { mn } from '../core/rod';
import { kdeCeka, svezou } from '../game/ukoly';
import type { Ui } from './ui';
import type { WorldMap } from '../map/worldmap';
import { createWorldMap, project } from '../map/worldmap';
import { bod, hlasPod, ikona, mistoH, poPristavech, poTrati, vrstvy } from '../map/kresba';
import type { Vrstvy } from '../map/kresba';
import { S, it, clockS, dayN, stat, clamp, hour, obdobi, OBDOBI, um, mod, vBotach, sviti, kdeSviti } from '../core/state';
import { zijeProblem, hodnost, svitiSvaz } from '../game/moc';
import { CITIES, MEST_SVAZU } from '../data/cities';
import { adresaDopisu, postaDo } from '../game/posta';
import { KRAJE_SVAZU, KRAJ } from '../data/kraje';
import { naVlaku, jedeVlak, nejdeNastoupit } from '../game/souprava';
import { silaVeVoze } from '../game/paluba';
import { nastup, rozjed } from '../game/jizda-vlaku';
import * as Z from '../game/zastavky';
import { expresV } from '../game/expres';
import { cenaZast } from '../data/zastavky';
import type { Zast } from '../data/zastavky';
import { misto, okoli, jeMale, DRUH, Male, kMestu, obecM, odVlaku } from '../data/mista';
import { AUT, veVete } from '../data/auta';
import { ZBOZI, ZB } from '../data/zbozi';
import { DRUHY_P, podzemiM } from '../data/podzemi';
import { ic, el, im, dni, por, pruhQ, small } from './kit';
import { lezi } from '../game/parta';
import { audio } from '../audio/audio';
import { T } from './rozhovor';
import * as D from '../game/doprava';
import * as O from '../game/obchod';
import * as TR from '../game/trasy';
import { nalezV, zna } from '../game/cestuj';
import { procSem, sem } from '../game/stehovani';
import { VELIKOST, fakta, stitky } from './omeste';
import { SLOVA, vybavaTam } from '../game/sila';
import { cilH, dnyH, hl, kruh, sig, slovoH, slovoTam, souperZa, vel } from '../game/hlasy';
import { chteji, naCestu, naOdmenu, prijimac } from '../game/radio';
import { jmOdmeny } from '../game/odmeny';
import { rozdel, vezmiSebou } from '../game/sebou';
import { vlnaD } from '../game/uhlasu';
import { hodiny, slunce } from '../game/nebe';
import { rizika, vyjed } from './cesta';
import { trasaOkno } from './trasa';
import { cz } from '../game/obchod';
import { sDluhem, zaKolik, zapl } from './platba';
import { vydrzi } from '../game/stanice';
import { chtejiHtml, vzitHtml } from './chteji';
import { blahoM, kategorie } from '../data/bohatstvi';
import { naslouch, poprve, SLOUPEC } from './naslouch';
import type { Naslouch } from './naslouch';
export { krajObr } from '../map/kresba';

export const MAPCSS = `
.mp{background:#04070b;--lev:0px}.mp.rd{--lev:${SLOUPEC}px}.mp .ttl{left:22px;top:calc(18px + var(--st));font-size:19px;letter-spacing:.1em;color:var(--t2);transition:opacity .3s}.mp .ttl small{display:block;font:15px 'PT Mono';letter-spacing:0;color:var(--zar2);margin-top:3px}.mp.rd .ttl{opacity:0}
.mp .mpt{left:auto;right:76px;transform:none;flex-wrap:nowrap}.mp .mpt .tb{min-height:38px;padding:6px 12px;background:#0f0e0be0}.mp .mpt .tb.on{background:var(--onb)}.mp .x{top:calc(8px + var(--st))}
.mv{position:absolute;inset:0;pointer-events:none;overflow:hidden}.krj{position:absolute;left:0;top:0;white-space:nowrap;color:#8295ab;will-change:transform,opacity}.krj>div{transform:translate(-50%,-50%);display:inline-block;pointer-events:auto;cursor:help;text-align:center}.krj b{display:block;font:400 13px 'Russo One';letter-spacing:.26em;text-indent:.26em;text-shadow:0 0 8px #04070b,0 0 3px #04070b}.krj.on{color:#e0b878}.krj .r{display:none;gap:2px;justify-content:center}.mp.cen .krj .r{display:flex}.krj .r i,.krj .r .im{display:block;width:26px;height:26px}.krj .r i{filter:drop-shadow(0 2px 3px #000)}
.mzs{display:flex;flex-wrap:wrap;gap:4px 9px;align-items:center;margin:-3px 0 10px;padding:7px 10px;border-radius:3px;background:var(--p3);box-shadow:inset 3px 0 0 var(--zar);font:16px 'PT Sans Narrow';color:var(--t1);cursor:help}.mzs.z{box-shadow:inset 3px 0 0 var(--zle);color:var(--zle)}.mzs.d{box-shadow:inset 3px 0 0 var(--dobre)}.mzs svg{font-size:18px;color:var(--zar)}.mzs.z svg{color:var(--zle)}.mzs.d svg{color:var(--dobre)}.mzs span{display:inline-flex;align-items:center;gap:3px;font:15px 'PT Mono'}.mzs span.z{color:var(--zle)}.mzs .im{width:24px;height:24px}.mzs b{flex:1 1 100%;font:400 16px/1.2 'PT Sans Narrow';color:var(--t1)}
.vcc{position:absolute;left:22px;top:calc(76px + var(--st));display:flex;align-items:center;gap:9px;min-height:36px;padding:5px 12px;background:#0f0e0be0!important;transition:opacity .3s}.vcc.on{background:var(--onb)!important}.vcc i{width:84px;height:5px;border-radius:3px;background:#000a;overflow:hidden}.vcc u{display:block;height:100%;background:var(--zar)}.vcc b{font:400 15px 'Russo One';color:var(--zar2)}.vcc b.z{color:var(--zle)}.mp.rd .vcc,.mp.ces .vcc{opacity:0;pointer-events:none}
.ntr{position:absolute;left:0;top:0;display:flex;gap:10px;padding:4px 11px;border-radius:15px;background:#0c0b09ec;box-shadow:inset 0 0 0 1px var(--l2),0 3px 12px #000a;font:15px 'PT Mono';color:var(--t1);white-space:nowrap;opacity:0;transition:opacity .14s;will-change:transform}.ntr.on{opacity:1}.ntr span{display:flex;gap:5px;align-items:center}.ntr svg{font-size:16px;color:var(--t2)}.ntr .z,.ntr .z svg{color:var(--zle)}.ntr .m,.ntr .m svg{color:var(--chlad)}
.mtv{display:inline-flex;gap:1px;vertical-align:middle}.mtv .im{width:27px;height:27px}.mtz{display:inline-flex;align-items:center;gap:5px;margin-right:11px;white-space:nowrap}.mtz svg{font-size:16px;color:var(--t3)}
.mdk{position:absolute;left:calc(var(--lev) + 18px);bottom:calc(16px + var(--sb));display:flex;gap:8px;align-items:center;transition:left .7s cubic-bezier(.6,0,.2,1)}.mdk>.tb{min-height:40px;background:#0f0e0be0}.mdk>.tb.on{background:var(--onb)}.mlg{display:flex;gap:14px;padding:0 12px;min-height:40px;align-items:center;border-radius:4px;background:#0f0e0bb0;font:13px 'PT Mono';color:var(--t2)}.mlg span{display:flex;gap:7px;align-items:center;cursor:help}.mlg i{width:34px;height:9px;background:linear-gradient(#b8aa90,#b8aa90) 0 50%/100% 1.5px no-repeat,repeating-linear-gradient(90deg,#b8aa90 0 1.5px,#0000 1.5px 7px);opacity:.75}.mlg i.opr{background:linear-gradient(#ffcd87,#ffcd87) 0 50%/100% 2px no-repeat,repeating-linear-gradient(90deg,#ffcd87 0 1.5px,#0000 1.5px 7px);opacity:1;filter:drop-shadow(0 0 4px #ff963c)}.mzb{display:none;gap:3px;padding:4px;border-radius:4px}.mzb.on{display:flex}.mzb button{width:38px;height:38px;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);padding:2px}.mzb button.on{background:var(--onb);box-shadow:var(--ons)}.mzb button .im{width:34px;height:34px}.rdo{display:block;width:34px;height:34px}.rdo .im{width:100%;height:100%}
.mtr{display:none;position:absolute;left:calc(var(--lev) + 18px);bottom:calc(66px + var(--sb));width:290px;max-height:52vh;overflow:auto;border-radius:4px;padding:10px 12px;color:var(--t2)}.mtr.on{display:block}.mtr h3{display:flex;gap:7px;align-items:center;font-size:16px;margin:0 0 4px}.mtr .ta{display:grid;grid-template-columns:26px 1fr auto;gap:2px 8px;align-items:center;padding:7px 2px;border-top:1px solid var(--l2);cursor:pointer}.mtr .ta svg{font-size:21px;color:var(--t2)}.mtr .ta.on svg{color:var(--zar2)}.mtr .ta b{font:400 14px 'Russo One'}.mtr .ta small{grid-column:2/-1;font:14px 'PT Mono';color:var(--t3)}.mtr .ta u{text-decoration:none;font:15px 'PT Mono'}.mtr .ta u.z{color:var(--zle)}.mtr .ta u.d{color:var(--dobre)}.mtr h3 small{margin-left:auto;font:14px 'PT Mono';color:var(--t3);display:flex;gap:4px;align-items:center}.mtr .ta.on{background:var(--kar2)}.mtr .tad{grid-column:1/-1;display:grid;gap:5px;padding:8px 2px 4px}.mtr .tad small{grid-column:auto;line-height:1.25}.mtr .tad p{display:flex;justify-content:space-between;margin:0;font:13px 'PT Mono';color:var(--t3)}.mtr .tap{height:4px;border-radius:2px;background:var(--p4);margin:9px 12px 5px;position:relative}.mtr .tap i{position:absolute;top:-9px;margin-left:-11px;width:22px;height:22px;border-radius:50%;background:var(--zar2);display:grid;place-items:center}.mtr .tap svg{font-size:13px!important;color:var(--ink)!important}.mtr .tad div:last-child{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:3px}.mtr .tad .bt{min-height:34px;padding:3px 6px;font-size:13px}
.slo.zvladnes{color:var(--dobre)}.slo.tesne{color:var(--zar)}.slo.jestene{color:var(--zle)}.cesp{position:absolute;right:16px;bottom:calc(16px + var(--sb));width:372px;max-height:calc(var(--vh)*100 - 90px);overflow:auto;padding:14px 16px;border-radius:4px;pointer-events:auto;animation:cespin .22s ease-out}@keyframes cespin{from{opacity:0;transform:translateY(10px)}}.cesp h3{font-size:22px;display:flex;align-items:center;gap:9px;margin:0;padding-right:30px}.cesp .zv{position:absolute;right:8px;top:8px;width:30px;height:30px;font-size:15px}.cesp .pod{font:15px 'PT Mono';color:var(--t2);margin:2px 0 9px;display:flex;gap:4px 12px;flex-wrap:wrap}.cesp .pod span{display:inline-flex;gap:5px;align-items:center}
.cesp .cim{display:flex;gap:5px;padding-bottom:3px;margin-bottom:8px;flex-wrap:wrap}.cesp .cim button{flex:0 0 auto;min-width:74px;height:62px;border-radius:3px;background:var(--p3);color:var(--t2);font:400 13px 'Russo One';display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px 7px;box-shadow:inset 0 0 0 1px var(--l3)}.cesp .cim button svg{font-size:23px}.cesp .cim button small{font:13px 'PT Mono';color:var(--t3)}.cesp .cim button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.cesp .cim button.on small{color:var(--t2)}.cesp .cim button.ne{opacity:.5}
.cesp .skt{display:flex;gap:8px;align-items:center;margin:0 0 9px}.cesp .skt button{display:flex;align-items:center;gap:4px;min-height:36px;padding:3px 10px 3px 5px;border-radius:3px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);font:16px 'PT Sans Narrow'}.cesp .skt button span{margin-left:5px;white-space:nowrap}.cesp .skt .por{width:28px;height:28px;border-radius:50%;box-shadow:inset 0 0 0 1px #000,0 0 0 1px var(--l3)}.cesp .skt [data-kdo]>.i{margin-left:5px;color:var(--t3)}.cesp .skt .tb{margin-left:auto}.cesp .skt .tb.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.cesp .neb .tb{margin-left:auto;flex:none}
.cesp .uk{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px 14px;margin:4px 0 9px}.cesp .uk div{display:flex;gap:7px;align-items:center;font:16px 'PT Mono';letter-spacing:-.03em;white-space:nowrap;color:var(--t1);border-bottom:1px solid var(--l2);padding:4px 0;cursor:help}.cesp .uk .cel{grid-column:1/-1}.cesp .uk svg{font-size:20px;color:var(--t2);flex:none}.cesp .uk .z{color:var(--zle)}.cesp .uk .z svg{color:var(--zle)}.cesp .uk span{overflow:hidden;text-overflow:ellipsis}.cesp .uk b{font:inherit;margin-left:auto;flex:none}
.mdv{display:flex;gap:7px;align-items:center;color:var(--zar2);font:16px 'PT Sans Narrow';margin:0 0 5px}.mdv svg{font-size:18px;color:var(--zar)}.cesp .mdv{font-size:17px;margin:-3px 0 9px}.cesp .mtm{display:flex;align-items:center;gap:9px;width:100%;margin:0 0 9px;text-align:left;color:var(--zle);box-shadow:inset 3px 0 0 var(--zle),inset 0 0 0 1px var(--l2)}.cesp .mtm.d{color:var(--zar2);box-shadow:inset 3px 0 0 var(--zar),inset 0 0 0 1px var(--l2)}.cesp .mtm.n{color:var(--t1);box-shadow:inset 0 0 0 1px var(--l2)}.cesp .mtm.ne{color:var(--t2);cursor:help}.cesp .mtm span{white-space:nowrap}.cesp .mtm small{margin-left:auto;color:var(--t2);font:15px 'PT Mono'}
.cesp .dok{width:100%;margin:0 0 8px;color:var(--t1)}
.cesp .zb{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 9px}.cesp .zb span{display:inline-flex;align-items:center;gap:4px;padding:2px 7px 2px 3px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l2);border-radius:3px;font:15px 'PT Mono';color:var(--t1);cursor:help}.cesp .zb .im{width:26px;height:26px}.cesp .zb .d{color:var(--dobre)}.cesp .zb .z{color:var(--zle)}.cesp .bts{display:flex;gap:8px}.cesp .bts .bt{flex:1}
.cesp .uk.nic{display:none}.cesp .neb.jin{background:var(--kar2);color:var(--t2)}.cesp .neb{background:#5c1d10;color:var(--t0);border-radius:3px;padding:8px 10px;font:16px 'PT Sans Narrow';margin-bottom:9px;display:flex;gap:8px;align-items:center}.cesp .chv{display:inline-flex;align-items:center;gap:5px;font:15px 'PT Mono';color:var(--t1)}.cesp .chv.z{color:var(--zle)}.cesp .vrd em,.vrb{display:flex;align-items:center;gap:6px;width:100%}.vrb{background:none;border:0;padding:3px 0;font:400 16px 'PT Sans Narrow';color:var(--t2);cursor:pointer;text-align:left}.vrb.on{color:var(--t0)}.vrb i{width:20px;height:20px;border:1px solid var(--t2);border-radius:3px;display:grid;place-items:center;flex:none}.vrb.on i{border-color:var(--zl,#e8a33d)}.cesp .kol{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:9px;font:15px 'PT Mono';color:var(--t1)}.cesp .kol span{display:inline-flex;align-items:center;gap:4px}.cesp .kol .im{width:28px;height:28px}.cesp .kol .z{color:var(--zle)}.cesp .cht .chc{gap:6px;padding:2px 9px 2px 3px;border-radius:3px;background:#0b0a08cc;font:400 16px 'PT Sans Narrow'}.cesp .cht .chc b{flex:none;display:inline}.cesp .cht .tb{color:var(--zar2);box-shadow:inset 0 0 0 1px #8c6a34}.cesp .kol{align-items:center}.cesp .kol b{flex:1 0 100%;font:400 15px 'Russo One';display:flex;gap:7px;align-items:center}.cesp .kol b svg{font-size:19px;color:var(--zar)}.cesp .kol .pm{font-size:19px;color:var(--dobre)}.cesp .kol .tb{margin-left:auto;min-height:32px;padding:3px 10px}
.hlm{position:relative;display:flex;align-items:center;order:-1}.hlm>.i{position:absolute;left:10px;font-size:16px;color:var(--t3);pointer-events:none}.hlm input{width:142px;height:100%;min-height:38px;padding:0 8px 0 32px;border:0;border-radius:2px;background:#0f0e0be0;box-shadow:inset 0 0 0 1px #3a3422;color:var(--t1);font:14px 'PT Mono';outline:0}.hlm input::placeholder{color:var(--t3)}.hlm input:focus{box-shadow:inset 0 0 0 1px var(--zar)}.hlv{position:absolute;right:0;top:calc(100% + 5px);width:360px;max-height:min(420px,56vh);overflow:hidden auto;overscroll-behavior:contain;border-radius:4px;box-shadow:0 6px 20px #000b;z-index:3}.hlv button{display:grid;grid-template-columns:22px auto minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;padding:7px 10px;background:#1d1b14f6;border-top:1px solid var(--l2);color:var(--t1);font:16px 'PT Sans Narrow';text-align:left}.hlv button:hover,.hlv button.on{background:var(--p4)}.hlv small{color:var(--t3);font:14px 'PT Mono';white-space:nowrap}.hlv .i{color:var(--t2)}.hlv p{padding:8px 10px;margin:0;background:#1d1b14f6;color:var(--t2)}
@media(max-width:760px){.mp .mpt{left:14px;right:auto;top:calc(66px + var(--st));flex-wrap:wrap}.cesp{left:10px;right:10px;width:auto}.mzb.on{flex-wrap:wrap}.mp.rd{--lev:0px}}
`;
type P2 = [number, number];
type P4 = [number, number, number, number];
/** Kam všude může jméno kraje uhnout: do stran v půlkách své šířky, nahoru a dolů v pixelech. */
const UHYBY: P2[] = [0, -20, 20, -38, 38, -56, 56].flatMap(b => [0, -0.6, 0.6, -1.2, 1.2].map(a => [a, b] as P2));
/** Kde na mapě stojí jméno kraje. */
const JMK: Record<string, P2> = {
  stred: [55.4, 41.2],
  sever: [66.6, 41.5],
  povolzi: [51.6, 47.4],
  ural: [61.6, 59.4],
  zsibir: [63.6, 77],
  vsibir: [59.6, 101],
  jakut: [66, 127],
  dalny: [57, 141],
  jih: [46.9, 42],
  ukraj: [49.2, 31.4],
  pobalti: [55.6, 25.4],
  kavkaz: [41, 45.6],
  kazach: [48.2, 68],
  asie: [39.9, 61.5]
};
const mrz = (n: number) => (n < 0 ? '−' : '+') + Math.abs(n) + '°';
/** Jak dlouho: do hodiny na minuty, do dvou dnů na hodiny, dál na dny. Hodí se i za „za“. */
export const jak = (d: number) =>
  d * 1440 < 59.5 ? `${Math.max(1, Math.round(d * 1440))} min` : d < 2 ? `${Math.round(d * 24)} h` : dni(Math.round(d));
/** Kdy to bude: „zítra 8:46“. Co je dál než pozítří, u toho stačí, za jak dlouho. */
export const kdyBude = (d: number, dlouze = false) => {
  const t = S.t + d * 1440,
    z = dayN(t) - dayN();
  return z > 2 ? (dlouze ? `${dayN(t)}. den ${clockS(t)}` : jak(d)) : `${['dnes', 'zítra', 'pozítří'][z]} ${clockS(t)}`;
};
/** Co v tom městě bývalo a co z toho plyne: jedna ikona, jedno slovo. */
const ZNAK: Record<string, [string, string]> = {
  vesmir: ['raketa', 'kosmodrom'],
  armada: ['armada', 'posádka'],
  jadro: ['rad', 'atom'],
  pristav: ['lod', 'přístav'],
  ropa: ['ropa', 'ropa a plyn'],
  ocel: ['hut', 'hutě'],
  uhli: ['uhli', 'uhlí'],
  hory: ['hory', 'hory'],
  poust: ['pousta', 'poušť'],
  zima: ['cold', 'krutá zima']
};

/** Otevřená mapa Svazu: co z ní potřebuje přijímač a kdo ji otevřel. */
export interface MapaS {
  ui: Ui;
  /** celé okno, do kterého si přijímač pověsí sloupec */ e: HTMLElement;
  wm: WorldMap;
  vr: Vrstvy;
  /** Karta cesty k místu. */ pick(id: string): void;
  /** Klik na hlas přímo na mapě; vrátí, jestli to přijímač převzal. */ naHlas: ((id: string) => boolean) | null;
  /** Karta vlevo se dozví, na který hlas ukazuje myš na mapě. */ nadHlasem: ((id: string) => void) | null;
  /** Svět se změnil: nový hlas, nové místo, jiný doslech. */ obnov(): void;
  /** Přidá nebo odebere přijímač. */ prijimac(zap: boolean, prvni?: boolean): void;
  readonly radio: Naslouch | null;
}

/** Zastávka na trati v kartě cesty: co je s ní a co by dala. */
function zastRadek(z: Zast): string {
  const q = Z.zatarZ(z.id),
    D = Z.DZ[z.typ];
  if (q)
    return `<div class="mzs z" ${T(q.t === 'zavej' ? 'Zapadlá trať' : 'Přehrazená trať', q.t === 'zavej' ? 'Dojeď sem a odházej sníh, nebo počkej, až sleze.' : 'Dojeď sem a uvolni ji. Do té doby tudy nic neprojede.')}>${ic(q.t === 'zavej' ? 'zavej' : 'zavora')}${q.t === 'zavej' ? 'Trať je tu zapadlá' : 'Trať tu někdo přehradil'}</div>`;
  if (Z.opravenaZ(z.id))
    return `<div class="mzs d" ${T('Opraveno', D.t)}>${ic(D.ic)}<b style="flex:1">${z.typ === 'z_vrak' ? 'Vagon už máš' : Z.darZ(z)}</b></div>`;
  return `<div class="mzs" ${T('Opravit: ' + D.co.toLowerCase(), 'Materiál si přivez vlakem, autem nebo v batohu.')}>${ic('oprava')}${cenaZast(z)
    .map(([i, n]) => `<span>${im(i)}${n}</span>`)
    .join('')}<b>${Z.darZ(z)}</b></div>`;
}
/** Čím se hráč rozhodl jet a kam: platí, i když si mezitím odskočí k lidem nebo mapu zavře. Vůz podle id, `null` = pěšky a stopem. */
let volbaCesty: { zde: string; kam: string; id: string | null } | null = null;
/** Druhy, které nemají vlastní vůz na seznamu: pozná se podle nich spoj. */
const cimKlic = (a: O.Auto | null) => (!a ? null : D.jeSpoj(a) ? '~' + a.t : a.id);
export function mapaSvazu(ui: Ui, e: HTMLElement, hst: HTMLElement, ttl: HTMLElement, cil?: string, rd?: { prvni: boolean }, vuz0?: string): MapaS {
  const G = ui.G;
  let zbo: string | null = null,
    /** přišel sem rovnou od svého vlaku nebo auta */ sVozem = O.autaTu().find(a => a.id === vuz0),
    auto: O.Auto | null = sVozem || (naVlaku() ? null : O.autaTu().find(a => AUT[a.t].kudy === 'silnice')) || null,
    /** hráč si vůz vybral sám; dokud ne, mapa počítá s tím, co dojede */ vybral = !!sVozem,
    sel: string | null = null,
    /** rozbité koleje se spravují cestou, dokud to hráč nevypne */ opravit = true,
    /** vraky, na které hráč díly teď vézt nechce */ vynech = new Set<string>(),
    card: HTMLElement | null = null,
    jede = false,
    /** nastupuje se do vlaku: mapa se zavřela, ale cesta teprve začne */ odjizdi = false,
    /** cíl, jehož karta je otevřená */ naKarte = '',
    radio: Naslouch | null = null;
  /** místo, u kterého hráč je: i když sedí ve vlaku */ const zde = odVlaku(S.city),
    /** co si vybral přímo na kartě tohohle města; undefined = nic, nebo ten vůz už tu není */ rucne = (id: string): O.Auto | null | undefined => {
      const v = volbaCesty;
      if (!v || v.zde !== zde || v.kam !== id) return;
      return v.id === null ? null : D.cim(id).find(a => cimKlic(a) === v.id);
    },
    tu = obecM(S.city),
    lit = kdeSviti().length,
    oken = Object.values(S.cities).reduce((a, c) => a + okenM(c), 0);
  // kdo přišel rovnou od svého vozu, ten chce jet jím
  if (sVozem) volbaCesty = null;
  ttl.innerHTML = `${hodnost().toUpperCase()}<small>${lit ? `svítí ${svitiSvaz()} z ${MEST_SVAZU} měst${sviti('moskva') ? ' a Moskva' : ''}` : oken ? `zatím svítí ${mn(oken, 'okno', 'okna', 'oken')}` : 'všude je tma'}</small>`;
  const vis: Record<string, number> = {};
  for (const c of Object.values(S.cities))
    vis[obecM(c.id)] = sviti(obecM(c.id)) ? 1 : Math.max(vis[obecM(c.id)] || 0, Math.min(0.8, Math.sqrt(okenM(c) / 60)));
  for (const k of kdeSviti()) vis[k] = 1;
  // malá místa, o kterých hráč ví, v dosahu známých měst
  const mala: Male[] = [],
    malaZnam = () => {
      const o: Male[] = [];
      for (const c of new Set([...Object.keys(S.cities), ...(S.zna || [])].map(kMestu)))
        for (const m of okoli(c)) if ((zna(m.id) || m.id === zde) && !mala.includes(m)) o.push(m);
      for (const z of Z.znameZ()) if (!mala.includes(z)) o.push(z);
      mala.push(...o);
      return o;
    };
  malaZnam();
  const krajSviti = (k: string) => CITIES.reduce((a, c) => a + (c.kraj === k && sviti(c.id) ? 1 : 0), 0);
  const ceny = () => {
    if (!zbo) return [];
    const u = O.znama(zde, zbo)?.c || it(ZB[zbo].i).val;
    return Object.keys(S.cenik || {})
      .map(m => [m, O.znama(m, zbo!)] as const)
      .filter(x => x[1])
      .map(([m, z]) => ({ m, c: z!.c, st: z!.stari, k: z!.c / u }));
  };
  let CN = ceny(),
    cenS = 0,
    cenL: ReturnType<Vrstvy['cenovky']> = [];
  /** Cenovky, které se při daném měřítku vejdou vedle sebe: město, kde stojíš, pak ceny, na kterých se dá nejvíc vydělat. */
  const cenovky = (s: number) => {
    if (cenS && Math.abs(Math.log(s / cenS)) < 0.03) return cenL;
    cenS = s;
    cenL = [];
    const dul = (c: { m: string; k: number }) => (c.m === tu ? 99 : Math.abs(Math.log(c.k)));
    for (const c of [...CN].sort((a, b) => dul(b) - dul(a))) {
      const p = bod(c.m),
        t = cz(c.c);
      if (cenL.some(q => Math.abs(bod(q.m)[0] - p[0]) * s < 46 && Math.abs(bod(q.m)[1] - p[1]) * s < 34)) continue;
      cenL.push({
        m: c.m,
        t,
        w: t.length * 8 + 12,
        a: c.st > 21 ? 0.5 : c.st > 7 ? 0.78 : 1,
        b: c.m === tu ? '#e9dcb0' : c.k > 1.2 ? '#6c8a2c' : c.k < 0.84 ? '#33708f' : '#3a3425',
        f: c.m === tu ? '#1c1306' : '#fff6dc'
      });
    }
    return cenL;
  };
  /** Zakázky a svěření lidé: kam se má dojet. Pro koho se musí teprve zajet, u toho svítí místo, kde čeká. */
  const cile = () =>
    new Set<string>(
      [...O.mojeZak().map(q => q.kam), ...(S.vezu || []).map(q => (['', kMestu(tu)].includes(kdeCeka(q)) ? q.kam : kdeCeka(q)))].filter(m => m !== tu)
    );
  const vr = vrstvy(mala, cile);
  vr.cenovky = cenovky;
  vr.podM = m => wm.polomer(m) + 12;
  // — jména krajů: jen z dálky, a jen tam, kde nepřekážejí —
  const JM: [HTMLElement, P2][] = KRAJE_SVAZU.map(k => {
    const n = krajSviti(k.id);
    return [
      el(
        `<div class="krj ${n ? 'on' : ''}"><div ${T(
          k.cs,
          `${k.pravidlo}: ${k.prav}.`,
          [
            ['veze se odtud', k.zbozi.map(z => ZB[z]?.cs.toLowerCase()).join(', ')],
            [OBDOBI[obdobi()][0] + ' v průměru', mrz(k.mraz[obdobi()])],
            ['svítí měst', n]
          ],
          S.rod === k.id ? 'Tady ses narodil.' : ''
        )}><b>${k.cs.toUpperCase()}</b><div class="r">${k.zbozi.map(z => `<i>${im(ZB[z].i)}</i>`).join('')}</div></div></div>`
      ),
      project(...(JMK[k.id] as P2))
    ];
  });
  /** Jména krajů při daném měřítku: kde stojí, aby nezakryla domov, hlasy ani jedno druhé. [x, y, půl šířky, půl výšky] v pixelech */
  let jmS = 0,
    jmP: P4[] = [];
  const jmena = (k: number): P4[] => {
    if (jmS && Math.abs(Math.log(k / jmS)) < 0.025) return jmP;
    jmS = k;
    const Z: number[][] = [tu, ...(domovMesto() ? [obecM(domovMesto())] : []), 'moskva', ...zijeProblem().map(q => q.m)]
        .map(bod)
        .concat(vr.hlasy.map(h => h.p))
        .map(p => [p[0] * k, p[1] * k, 17]),
      hot: P4[] = [];
    jmP = JM.map(([q, p]) => {
      const o = q.firstElementChild as HTMLElement,
        w = (o.offsetWidth || 120) / 2 + 3,
        v2 = (o.offsetHeight || 18) / 2;
      let nej: P4 = [p[0] * k, p[1] * k, w, v2],
        m = 1e9;
      for (const [a, b] of UHYBY) {
        const X = p[0] * k + a * w,
          Y = p[1] * k + b;
        let v = Math.hypot(a * w, b);
        for (const z of Z) if (Math.abs(z[0] - X) < w + z[2] && Math.abs(z[1] - Y) < v2 + z[2]) v += 90;
        for (const h of hot) if (Math.abs(h[0] - X) < w + h[2] + 4 && Math.abs(h[1] - Y) < v2 + h[3] + 1) v += 200;
        if (v < m) ((m = v), (nej = [X, Y, w, v2]));
      }
      hot.push(nej);
      return nej;
    });
    return jmP;
  };
  const mv = el('<div class="mv"></div>'),
    /** tři ikony uprostřed cesty: jak dlouho, jaká zima, jak je tam nebezpečno */ mcs = el('<div class="ntr"></div>');
  let mcsId = '';
  /** Plán cesty s tím, co se do vozu při odjezdu ze stálých zásob doloží. */
  const plan = (id: string, a: O.Auto | null, oprav = opravit) => sDolozenym(a, () => D.planCesty(G, id, a, zde, oprav));
  const dojede = (c: D.Cesta) => !c.ne && !(c.pal && c.pal[2] < c.pal[1]) && D.dopad(c).hp < S.hp;
  /** Čím se tam pojede: co si hráč vybral, jinak auto, a když nedojede, to nejrychlejší, co dojede živé. */
  const tam = (id: string): D.Cesta => {
    // co hráč vybral přímo u tohohle města, to platí, i když to nejde: karta řekne proč
    const r = rucne(id),
      c = plan(id, r === undefined ? auto : r);
    if (r !== undefined) return c;
    if (vybral ? !c.ne : auto && dojede(c)) return c;
    return (
      D.cim(id)
        .map(a => plan(id, a))
        .filter(dojede)
        .sort((a, b) => a.den - b.den)[0] || (c.ne ? D.planCesty(G, id, null) : c)
    );
  };
  const cestaK = (id: string) => {
    if (mcsId === id) return;
    mcsId = id;
    const c = tam(id);
    mcs.innerHTML = `<span>${ic(c.ic)}${jak(c.den)}</span><span class="${c.zima > 6 ? 'm' : ''}">${ic('cold')}${mrz(c.mraz)}</span><span class="${c.neb > 45 ? 'z' : ''}">${ic('bandita')}${c.neb} %</span>`;
  };
  /** Hráčovy vozy, které zůstaly stát jinde. */
  const stojiTu = (id: string) =>
    id === S.city
      ? ''
      : ((S.auta || []) as O.Auto[])
          .filter(a => a.kde === id && !a.trasa && !a.vrak)
          .map(O.autoJm)
          .join(', ');
  /** Který hlas nebo město má hráč zrovna pod myší. */
  let nad: string | null = null;
  const wm: WorldMap = createWorldMap(hst, {
    state: { here: tu, visited: vis },
    extra: mala,
    bez: id => !zna(id),
    doma: () => (domovMesto() ? obecM(domovMesto()) : ''),
    pod: (x, v) => vr.pod(x, v),
    nad(x, v) {
      vr.nad(x, v);
      // jména krajů a tři ikony na cestě drží s mapou
      const da = clamp((0.3 - v.s) * 9, 0, 1) * (radio?.scena ? 0 : 1);
      const J = da < 0.03 ? null : jmena(v.s);
      JM.forEach(([q], i) => {
        q.style.opacity = da.toFixed(2);
        q.style.visibility = J ? 'visible' : 'hidden';
        if (J) q.style.transform = `translate(${v.X(J[i][0] / jmS).toFixed(1)}px,${v.Y(J[i][1] / jmS).toFixed(1)}px)`;
      });
      const kam = jede || radio?.scena ? null : nad || (vr.ukaz && mistoH(vr.ukaz)) || radio?.kde || null,
        c = kam && kam !== tu && !(card && kam === sel) ? wm.trasa(kam) : null;
      if (c && kam) {
        cestaK(kam);
        // cedulka stojí vedle cesty, ne na ní: na krátké by zakryla i konce
        const p = c.at(0.5),
          d = c.smer(0.5),
          o = d[0] > 0 ? 1 : -1,
          k = 24 + 74 * Math.abs(d[1]),
          l = v.cx * 2 - v.W;
        p[0] += (d[1] * o * k) / v.s;
        p[1] -= (d[0] * o * k) / v.s;
        mcs.style.transform = `translate(${clamp(v.X(p[0]), l + 110, v.W - 110).toFixed(1)}px,${clamp(v.Y(p[1]), 70, v.H - 60).toFixed(1)}px) translate(-50%,-50%)`;
      }
      mcs.classList.toggle('on', !!c);
    },
    zasah: (x, y) => {
      const h = hlasPod(vr.hlasy, wm.view, x, y);
      return h ? '!' + h : null;
    },
    kolem: id => {
      const h = vr.hlasy.find(q => !q.r && mistoH(q.id) === id);
      return h ? (h.velky ? 21 : 17) : 0;
    },
    cara: (_, b) => {
      // po kolejích čára vede tudy, kudy se pojede, i když je kus trati rozbitý
      const c = tam(b);
      if (!c.pres) return null;
      // po vodě přes přístavy, po silnici k přívozu nebo kolem moře
      return c.auto && AUT[c.auto.t].kudy === 'koleje' ? poTrati(c.pres) : poPristavech(c.pres);
    },
    poutnik: (x, _s, now) => {
      x.fillStyle = 'rgba(12,11,9,.94)';
      x.beginPath();
      x.arc(0, 0, 15, 0, 7);
      x.fill();
      x.lineWidth = 1.8;
      x.strokeStyle = '#ffd590';
      x.stroke();
      ikona(x, vuz, 0, Math.sin(now / 95) * 0.7, 20, '#ffd590');
    },
    sipky: () => !radio,
    stitky: k => [
      ...(k < 0.3 ? jmena(k).map(([a, b, w, v]) => [(a * k) / jmS - w, (b * k) / jmS - v, (a * k) / jmS + w, (b * k) / jmS + v]) : []),
      ...vr.hlasy.map(h => [h.p[0] * k - 13, h.p[1] * k - 13, h.p[0] * k + 13, h.p[1] * k + 13]),
      ...cenovky(k).map(c => {
        const [X, Y] = bod(c.m),
          y = Y * k + 17;
        return [X * k - c.w / 2, y - 9, X * k + c.w / 2, y + 9];
      })
    ],
    treba: k =>
      new Set([
        ...cenovky(k).map(c => c.m),
        ...cile(),
        ...D.vrakyVim().map(a => a.kde),
        ...zijeProblem().map(q => q.m),
        ...S.moc.st.map(q => q.m),
        ...(S.ukoly || []).filter(u => u.hl).map(u => u.mesto),
        ...[...S.inv, ...S.store].map(adresaDopisu).filter(Boolean),
        ...TR.trasy().flatMap(t => [t.a, t.b]),
        ...hl()
          .L.map(h => mistoH(h.id))
          .filter(Boolean)
      ] as string[]),
    onPick: id => {
      if (id[0] !== '!') return pick(id);
      const h = id.slice(1),
        m = mistoH(h);
      if (M.naHlas?.(h)) return;
      if (m) pick(m);
      else ui.toast('Odkud přesně, to se z téhle dálky nepozná', 'radio');
    },
    onHover: id => {
      nad = null;
      M.nadHlasem?.(id?.[0] === '!' ? id.slice(1) : '');
      if (jede || !id || id === tu) return ui.tip?.say(null);
      if (id[0] === '!') {
        const h = id.slice(1);
        vr.ukaz = h;
        const m = mistoH(h);
        if (m && misto(m)) nad = m;
        return ui.tip?.say(oHlase(h) as any);
      }
      vr.ukaz = '';
      nad = id;
      ui.tip?.say(oMeste(id) as any);
    }
  });
  let vuz = 'walk';
  /** Cedulka hlasu na mapě: kdo to je, jestli na to stačíš a jak je to daleko. */
  const oHlase = (id: string) => {
    const h = hl().L.find(q => q.id === id),
      v = h && vel(id);
    if (!h || !v) return null;
    const s = slovoH(h),
      q = kruh(h),
      rz = souperZa(h),
      m = misto(cilH(h));
    return {
      ic: ic(v.ic),
      h: v.cs,
      s: q ? 'někde tady' : v.trasa ? 'jede dál' : m?.cs || '',
      r: [
        ['proti tomu, co máš', SLOVA[s].cs, SLOVA[s].k],
        ['cesta', jak(dnyH(h))],
        ...(m && m.id !== S.city ? [['nejrychleji', cimTam(kudyTam(m.id))[1]] as [string, string]] : []),
        ...chteji(h).map(q => ['chtějí', `<span class="mtv">${im(q.i)}</span> ${Math.min(q.ma, q.n)}/${q.n}`, q.ma >= q.n ? 1 : -1]),
        ...(rz != null ? [['jdou tam taky', rz <= 0 ? 'už tam jsou' : 'budou tam za ' + jak(rz), -1]] : [])
      ],
      d: radio ? 'Klik: naladit.' : q ? 'Přesněji to půjde poznat zblízka nebo v noci.' : 'Klik: cesta tam.'
    };
  };
  /** Co je se světlem: sahá sem tma, nebo už zhaslo? */
  const oTme = (id: string): [string, string, number] | null => {
    const o = ohrozene().find(q => q.m === id),
      dni = (n: number) => mn(n, 'den', 'dny', 'dní');
    if (!o) return null;
    if (o.stav === 'tma') return ['zhaslo tu', o.op ? 'opravář je na cestě' : 'samo se vrátí za ' + dni(o.za), -1];
    const kdy = kdyTma(o.za);
    return o.jen ? ['lampy tu cukají', kdy, 1] : ['sahá sem tma', `${kdy} · ${slovoT(o.p)}`, o.p >= 65 ? 1 : -1];
  };
  /** Nejbližší osobní vlak podle jízdního řádu. Na trati, kde nic nejezdí, mlčí. */
  const oVlaku = (id: string): [string, string] | null => {
    const q = jeMale(id) ? undefined : jizdniRad(id).find(q => !q.nakl);
    return q ? ['vlak', q.za ? 'přijede za ' + jak(q.za / 1440) : 'stojí tu, odjede za ' + jak(q.stoji / 1440)] : null;
  };
  const podzO = (id: string): [string, string, number] | null => {
    const d = jeMale(id) ? undefined : podzemiM(id),
      pz = S.cities[id]?.pz;
    return d ? ['podzemí', DRUHY_P[d].cs + (pz?.x ? ': ' + DRUHY_P[d].dar.cs.toLowerCase() : pz?.byl ? ', rozdělané' : ''), pz?.x ? 1 : 0] : null;
  };
  /** Cedulka města: jméno, velikost, co tam bylo, co se tam vyplatí a jestli na to stačíš. */
  const oMeste = (id: string) => {
    const m = misto(id)!,
      male = jeMale(id),
      L = zbo ? O.znama(id, zbo) : null,
      s = slovoTam(id),
      c = tam(id),
      zn = m.tags.filter(t => ZNAK[t]).slice(0, 3),
      dv = nalezeny(S.cities[id]),
      V = male
        ? []
        : ZBOZI.map(z => ({ z, a: O.znama(zde, z.id)?.c, b: O.znama(id, z.id)?.c }))
            .filter(q => q.a && q.b && Math.abs(Math.log(q.b / q.a)) > 0.16)
            .sort((p, q) => q.b! / q.a! - p.b! / p.a!),
      dr = V.filter(q => q.b! > q.a!).slice(0, 3),
      le = V.filter(q => q.b! < q.a!)
        .slice(-3)
        .reverse(),
      // o kolik je to tu dražší nebo levnější než tam, kde hráč zrovna stojí
      veci = (Q: typeof V) =>
        `<span class="mtv">${Q.map(q => `${im(q.z.i)}${q.b! > q.a! ? '+' : '−'}${Math.round(Math.abs(q.b! / q.a! - 1) * 100)} %`).join(' ')}</span>`;
    return {
      ic: ic(male ? DRUH[(m as Male).typ].ic : KRAJ[m.kraj]?.ic || 'map'),
      h: m.cs,
      s: male ? m.ru : [VELIKOST[m.pop], KRAJ[m.kraj]?.cs].filter(t => t && t !== m.cs).join(' · '),
      p:
        (dv ? `<span class="mdv">${ic(dv.ic)}${dv.cs}</span>` : '') +
        (male ? DRUH[(m as Male).typ].t : zn.map(t => `<span class="mtz">${ic(ZNAK[t][0])}${ZNAK[t][1]}</span>`).join('')),
      r: [
        ['proti tomu, co máš', SLOVA[s].cs, SLOVA[s].k],
        ['výbava', pruhQ(vybavaTam(id))],
        ...(male ? [] : [['zásobování', kategorie(id)[1], blahoM(id) >= 0.12 ? 1 : blahoM(id) < -0.3 ? -1 : 0] as [string, string, number]]),
        ['cesta', jak(c.den)],
        ...fakta(id).map(f => [f.jm, f.cele, f.k] as [string, string, number]),
        ...(stojiTu(id) ? [['stojí tu', stojiTu(id), 1] as [string, string, number]] : []),
        ...D.vrakyVim(id).map(a => ['na opravu', AUT[a.t].cs] as [string, string]),
        ...(S.ukoly || [])
          .filter(u => u.hl && u.mesto === id)
          .map(u => ['slib', u.cs[0].toLowerCase() + u.cs.slice(1), 1] as [string, string, number]),
        ...(postaDo(id) ? [['dopisy', postaDo(id) + '× sem, po příjezdu uvidíš adresy', 1] as [string, string, number]] : []),
        ...(odlozeno(S.cities[id]).length ? [['odložené věci', kolikJe(odlozeno(S.cities[id]).flatMap(q => q.L))] as [string, string]] : []),
        ...(S.studny?.includes(id) ? [['studna', 'voda zadarmo, opravil' + (S.zena ? 'a' : '') + ' jsi ji', 1] as [string, string, number]] : []),
        ...(nalezV(id, 'shoz') ? [['viděno z letadla', 'bedna na padáku', 1] as [string, string, number]] : []),
        ...(podzO(id) ? [podzO(id)!] : []),
        ...(oTme(id) ? [oTme(id)!] : []),
        ...(oVlaku(id) ? [oVlaku(id)!] : []),
        ...(dr.length ? [['dobře tu prodáš', veci(dr)]] : []),
        ...(le.length ? [['levně tu koupíš', veci(le)]] : []),
        ...(L ? [[ZB[zbo!].cs.toLowerCase(), `${cz(L.c)} ₽${L.stari ? ', ' + dni(L.stari) + ' stará zpráva' : ''}`]] : [])
      ],
      d: sviti(id)
        ? 'Svítí.'
        : S.cities[id]
          ? 'Byl jsi tu.' + (male ? '' : ' ' + kategorie(id)[2])
          : S.depa?.includes(id)
            ? 'V depu prý stojí stará pára.'
            : D.vrakyVim(id).length
              ? 'Prý tam stojí odstavený diesel.'
              : male
                ? ''
                : kategorie(id)[2]
    };
  };
  ui.wm = wm;
  for (const [q] of JM) mv.append(q);
  mv.append(mcs);
  hst.append(mv);
  // kde je na obloze slunce, tam je na mapě den
  const pl = hodiny(0);
  wm.slunce((slunce(12, 90) * Math.PI) / 180, ((hour() - (pl.up! + pl.dark!) / 2) * Math.PI) / 12);
  wm.dosah(vr.dosah());
  // — hledání: ve třech stech jménech se město očima nenajde —
  const lis = e.querySelector('.mpt') as HTMLElement,
    hle = el(
      `<div class="hlm">${ic('search')}<input placeholder="najít město" maxlength="20" spellcheck="false" autocomplete="off"><div class="hlv"></div></div>`
    ),
    hli = hle.querySelector('input') as HTMLInputElement,
    hlv = hle.querySelector('.hlv') as HTMLElement,
    holy = (t: string) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, ''),
    /** město, u kterého malé místo leží: jméno samo ho nerozliší */
    uCeho = (m: { id: string }) => (jeMale(m.id) ? misto((m as Male).u)?.cs || '' : ''),
    nalez = () => {
      const q = holy(hli.value.trim());
      if (!q) return [];
      // „sovchoz kalinin“ najde sovchoz u Kalininu: stejných jmen je po Svazu víc
      const slova = q.split(/\s+/),
        vse = (m: { id: string; cs: string; kraj?: string }) => holy([m.cs, uCeho(m), KRAJ[m.kraj!]?.cs].join(' '));
      return (
        [...CITIES, ...mala]
          .filter(m => zna(m.id) && m.id !== tu && slova.every(s => vse(m).includes(s)))
          // celé jméno patří svému městu, i kdyby delší stejný začátek ležel blíž
          .sort(
            (a, b) =>
              +(holy(b.cs) === q) - +(holy(a.cs) === q) ||
              +holy(b.cs).startsWith(q) - +holy(a.cs).startsWith(q) ||
              D.kmM(zde, a.id) - D.kmM(zde, b.id)
          )
      );
    },
    vypis = () => {
      const L = nalez();
      hlv.innerHTML = L.length
        ? L.slice(0, 40)
            .map(
              (m, i) =>
                `<button data-hl="${m.id}" class="${i ? '' : 'on'}">${ic(jeMale(m.id) ? DRUH[(m as Male).typ].ic : KRAJ[m.kraj]?.ic || 'map')}<span>${m.cs}</span><small>${uCeho(m) || KRAJ[m.kraj]?.cs || ''}</small><small>${cz(tam(m.id).km)} km</small></button>`
            )
            .join('') + (L.length > 40 ? `<p>A ještě ${L.length - 40}. Připiš město nebo kraj</p>` : '')
        : hli.value.trim()
          ? '<p>Takové místo na mapě zatím nemáš.</p>'
          : '';
    },
    zavriH = () => {
      const byl = !!hli.value || document.activeElement === hli;
      hli.value = hlv.innerHTML = '';
      hli.blur();
      return byl;
    },
    jdiNa = (id: string) => {
      zavriH();
      wm.focus(id, 900);
      pick(id);
    };
  hli.addEventListener('input', vypis);
  hli.addEventListener('keydown', ev => {
    // písmena patří do políčka, ne hře
    ev.stopPropagation();
    if (ev.key === 'Enter' && nalez()[0]) jdiNa(nalez()[0].id);
    else if (ev.key === 'Escape') zavriH();
  });
  hle.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('[data-hl]') as HTMLElement;
    if (b) jdiNa(b.dataset.hl!);
  });
  /** Klávesa pro cestu domů: kde hráč stojí, a podruhé kde bydlí. */
  let uSebe = false;
  const domu = () => {
    const d = domovMesto() ? obecM(domovMesto()) : tu;
    uSebe = !uSebe || d === tu;
    audio.sfx('paper', { vol: 0.4 });
    wm.focus(uSebe ? tu : d, 800);
    // a kdyby mapa už stála správně, ať je vidět, že poslechla
    vr.chyceno = { p: bod(uSebe ? tu : d), t: performance.now() + 420 };
  };
  const dm = el(`<button class="tb" data-dm ${T('Kde jsem', 'Podruhé: kde bydlíš.', [], 'Mezerník')}>${ic('home')}</button>`);
  dm.addEventListener('click', ev => (ev.stopPropagation(), domu()));
  lis.append(hle, dm);
  // Velká cesta: kolik z ní svítí, a na klik kudy povede. Dokud hráč nic neopravil, nikdo o ní neví
  const vk = (S.trate || []).length || S.zast ? Z.velka() : null;
  if (vk) {
    const st = Z.stojiExpres(),
      b = el(
        `<button class="vcc tb" ${T(
          'Velká cesta',
          S.expres
            ? st
              ? `Expres stojí: ${st}. Uvolni trať.`
              : `Expres jezdí: rudé vozy na mapě. Každý den přinese ${Z.VYDELEK_EXPRESU} ₽, občas i nové lidi.`
            : 'Souvislá opravená trať od západu až k Tichému oceánu. Kudy je nejblíž, ukáže klik.',
          [
            ...expresV(domov())
              .slice(0, 2)
              .map(x => ['kolem domova', `${kdyBude(x.za / 1440)}, ${misto(x.kam)!.cs}`] as [string, string]),
            ['odkud', misto(vk.od)!.cs],
            ['kam', misto(Z.VYCHOD)!.cs],
            ['hotovo', `${cz(vk.hot)} z ${cz(vk.km)} km`],
            ...(vk.chybi.length ? [['zbývá úseků', vk.chybi.length] as [string, number]] : []),
            ...(vk.mosty.length ? [['mosty k opravě', vk.mosty.length] as [string, number]] : [])
          ]
        )}>${ic('train')}<span>Velká cesta</span><i><u style="width:${(vk.p * 100).toFixed(1)}%"></u></i><b class="${st ? 'z' : ''}">${S.expres ? (st ? 'stojí' : 'jezdí') : Math.floor(vk.p * 100) + ' %'}</b></button>`
      );
    b.addEventListener('click', ev => {
      ev.stopPropagation();
      vr.velka = !vr.velka;
      b.classList.toggle('on', vr.velka);
      audio.sfx('paper', { vol: 0.4 });
      if (vr.velka) wm.vejdi(vk.L.map(bod), 900);
    });
    e.append(b);
  }
  // — vrstvy, které si hráč zapíná: ceny a trasy —
  const dok = el(
      `<div class="mdk"><button class="tb" data-cn ${T('Ceny', 'Kolik co kde stojí. Víš to jen odtud, odkud máš zprávy.', [
        ['zelená', 'tam prodat'],
        ['modrá', 'tam koupit']
      ])}>${ic('scales')}Ceny</button><button class="tb" data-ts ${T('Trasy', 'Auta, která jezdí sama.')}>${ic('karavana')}<span></span></button><div class="mzb pl">${ZBOZI.map(
        z => `<button data-zb="${z.id}" ${T(z.cs, '')}>${im(z.i)}</button>`
      ).join('')}</div>${
        small()
          ? ''
          : `<div class="mlg"><span ${T('Opravená trať', 'Jezdí po ní vlaky. Nastupuje se na nádraží, na plánu města má svou značku.')}><i class="opr"></i>opravená trať</span><span ${T('Rozbitá trať', 'Osobní vlaky tudy nejezdí. Tvůj vlak i drezína si ji cestou spraví, nebo ji z nádraží spraví četa.')}><i></i>rozbitá trať</span></div>`
      }</div>`
    ),
    zboL = dok.querySelector('.mzb') as HTMLElement,
    cnB = dok.querySelector('[data-cn]') as HTMLElement,
    tsB = dok.querySelector('[data-ts]') as HTMLElement;
  e.append(dok);
  const zboz = (id: string | null) => {
    zbo = id;
    CN = ceny();
    cenS = 0;
    wm.rozloz();
    zboL.querySelectorAll('button').forEach(q => q.classList.toggle('on', q.dataset.zb === zbo));
    if (!CN.length && zbo) ui.toast('O cenách jinde ještě nic nevíš', 'radio', -1);
  };
  dok.addEventListener('click', ev => {
    ev.stopPropagation();
    const f = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null,
      b = f('[data-zb]');
    if (!b && !f('button')) return;
    audio.sfx('click');
    if (b) return zboz(zbo === b.dataset.zb ? null : b.dataset.zb!);
    if (f('[data-cn]')) {
      const on = zboL.classList.toggle('on');
      cnB.classList.toggle('on', on);
      e.classList.toggle('cen', on);
      jmS = 0;
      wm.rozloz();
      if (!on && zbo) zboz(null);
    } else tsB.classList.toggle('on', trs.classList.toggle('on'));
  });
  // moje trasy
  const trs = el('<div class="mtr dk"></div>');
  let otev = '';
  const kresliT = () => {
    const L = TR.trasy();
    tsB.style.display = L.length ? '' : 'none';
    tsB.querySelector('span')!.textContent = String(L.length);
    if (!L.length) trs.classList.remove('on');
    trs.innerHTML = `<h3>${ic('karavana')}Moje trasy<small ${T(
      'Řidiči',
      um('rizKolona') && TR.najatych() ? 'Kolona: najatý bere za auto jen třetinu.' : 'Každé auto má svého.',
      [
        ...(TR.vlastnich() ? [['tvoji lidé', String(TR.vlastnich())] as [string, string]] : []),
        ...(TR.najatych() ? [['najatí', `${TR.najatych()}, ${cz(TR.najatych() * TR.mzdaRidice())} ₽ za den`] as [string, string]] : [])
      ]
    )}>${ic('volant')}${L.length}</small></h3>${L.map(t => {
      const a = TR.autoT(t),
        v = t.vyd.slice(-7),
        d = v.length ? Math.round(v.reduce((q, w) => q + w, 0) / v.length) : 0,
        ne = TR.neTed(G, t),
        odst = TR.odstavka(t),
        st = !!odst || !!ne || !!t.bezM,
        km = TR.trasaKm(t),
        p = TR.kdeJe(t);
      return `<div class="ta ${otev === t.id ? 'on' : ''}" data-t="${t.id}">${ic(a ? AUT[a.t].ic : 'truck')}<b>${misto(t.b)!.cs}</b>${st ? '<u class="z">stojí</u>' : v.length ? `<u class="${d < 0 ? 'z' : 'd'}">${d < 0 ? '−' : '+'}${cz(Math.abs(d * 7))} ₽</u>` : '<u class="d">vyjíždí</u>'}<small>${t.ceka && t.ceka > 1 && !st && otev !== t.id ? TR.coDela(t) : TR.popisT(t)}</small>${
        otev === t.id
          ? `<div class="tad"><div class="tap"><i style="left:${p * 100}%">${ic(t.smer > 0 ? 'truck' : 'zpet')}</i></div><p><span>${misto(t.a)!.cs}</span><span>${cz(km)} km</span><span>${misto(t.b)!.cs}</span></p>
            <small>${a ? O.autoJm(a) : 'Auto'}: ${odst || `stav ${Math.round(a?.st ?? 0)} %`} · řídí ${t.ridic || 'najatý'}${t.straz ? ` · stráž ${t.straz}` : ''}</small>
            <small>${TR.coDela(t, ne)}${TR.doSkl(t, true) ? ' · tam do skladu' : ''}${TR.doSkl(t, false) ? ' · zpět do skladu' : ''}</small>
            <div><button class="bt" data-tuk="${t.id}">${ic('map')}Ukázat</button><button class="bt r" data-tzr="${t.id}">${ic('x')}Zrušit</button></div></div>`
          : ''
      }</div>`;
    }).join('')}`;
  };
  kresliT();
  e.append(trs);
  trs.addEventListener('click', ev => {
    ev.stopPropagation();
    const f = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null;
    let b = f('[data-tuk]');
    if (b) {
      const t = TR.trasy().find(t => t.id === b!.dataset.tuk)!;
      audio.sfx('click');
      return wm.vejdi([bod(t.a), bod(t.b)], 900);
    }
    if ((b = f('[data-tzr]'))) {
      if (!b.dataset.jo) {
        b.dataset.jo = '1';
        b.textContent = 'Opravdu?';
        return;
      }
      TR.zrusTrasu(TR.trasy().find(t => t.id === b!.dataset.tzr)!);
      otev = '';
      audio.sfx('paper');
      G.save();
      return kresliT();
    }
    if (!(b = f('[data-t]'))) return;
    otev = otev === b.dataset.t ? '' : b.dataset.t!;
    audio.sfx('click');
    kresliT();
  });
  // ——— karta cesty ———
  const cenyTam = (id: string) => {
    if (jeMale(id)) return '';
    const L = ZBOZI.map(z => ({ z, a: O.znama(zde, z.id)?.c, b: O.znama(id, z.id) })).filter(q => q.a && q.b),
      R2 = L.map(q => ({ ...q, k: q.b!.c / q.a! }))
        .sort((p, q) => Math.abs(Math.log(q.k)) - Math.abs(Math.log(p.k)))
        .slice(0, 4)
        .filter(q => Math.abs(Math.log(q.k)) > 0.16);
    if (!R2.length) return '';
    return `<div class="zb">${R2.map(q => {
      const sem = q.k < 1,
        B = O.bedna(q.z.id, id, sem),
        zisk = B ? B.prodej - B.koupe : 0;
      return `<span class="${sem ? 'z' : 'd'}" ${T(
        q.z.cs,
        sem
          ? !B
            ? 'Tam je to levnější.'
            : !B.n
              ? 'Tam je to levnější, ale teď nic neprodají.'
              : zisk > 0
                ? zisk > B.koupe * 0.1
                  ? 'Tam je to levnější, přivez to sem.'
                  : 'Tam je to levnější pro tebe. Na prodeji tady vyděláš jen drobné.'
                : 'Tam je to levnější pro tebe. Na prodej to nevoz, výkup tady nákup nezaplatí.'
          : B?.n && zisk > B.koupe * 0.1
            ? 'Tam to vezmou dráž než tady. Vyplatí se to tam vozit.'
            : B?.n && B.prodej <= B.tady
              ? 'Stojí to tam víc, ale tobě by za to dali míň než tady.'
              : 'Tam to vezmou dráž než tady. Vyplatí se to, jen když to už máš.',
        [
          ['tady', cz(q.a!) + ' ₽'],
          ['tam', cz(q.b!.c) + ' ₽'],
          ...(B?.n
            ? ([
                [`koupíš ${sem ? 'tam' : 'tady'} ${O.ks(B.n)}×`, cz(B.koupe) + ' ₽'],
                [`prodáš ${sem ? 'tady' : 'tam'} za`, cz(B.prodej) + ' ₽'],
                ...(!sem && B.prodej <= B.tady ? [['tady by dali', cz(B.tady) + ' ₽']] : []),
                [zisk > 0 ? 'vyděláš' : 'proděláš', cz(Math.abs(zisk)) + ' ₽', zisk > 0 ? 1 : -1]
              ] as any)
            : []),
          ['zpráva', q.b!.stari ? dni(q.b!.stari) + ' stará' : 'dnešní']
        ]
      )}>${im(q.z.i)}${q.k > 1 ? '×' : '÷'}${(q.k > 1 ? q.k : 1 / q.k).toFixed(1).replace('.', ',')}</span>`;
    }).join('')}</div>`;
  };
  /** Trať před vlakem: co se spraví cestou, i když to má hráč zrovna vypnuté, a co by stály čety. */
  const oKolejich = (c: D.Cesta, id: string): string =>
    c.auto && AUT[c.auto.t].kudy === 'koleje' && c.pres
      ? tratCesty(c, c.oprava || (opravit ? undefined : plan(id, c.auto, true).oprava), opravit)
      : '';
  const pick = (id: string, znova = true) => {
    // dovolení přitopit zásilkou patří k jedné cestě: u jiného cíle se rozhoduje znovu
    if (id !== naKarte) (delete S.topSv, (naKarte = id));
    card?.remove();
    card = null;
    sel = null;
    if (jede || !id || id === tu) return void wm.select(null);
    sel = id;
    mcsId = '';
    if (znova) audio.sfx('click', { vol: 0.5 });
    wm.select(id);
    // vlak je na trati: kam, to už se rozhodlo
    if (jedeVlak()) return;
    const m = misto(id)!,
      V = D.cim(id),
      N = new Map<D.Cesta, ReturnType<typeof D.nalozit>>(),
      P = V.map(a =>
        sDolozenym(a, () => {
          const p = D.planCesty(G, id, a, zde, opravit);
          if (!uvnitr(p) && !naVlaku()) return p;
          if (p.ne || (p.pal && p.pal[2] < p.pal[1]) || (naVlaku() && !O.skladMesta())) return { ...p, navic: D.porciNavic(a!, p) };
          // jede se uvnitř: co leží jen na nádraží nebo doma, se musí napřed naložit, a cestou se jí jen to, co se vešlo
          const nal = D.nalozit(a!, p),
            q = { ...p, mam: D.porciVeVlaku(a!, nal.L, p), navic: D.porciNavic(a!, p, nal.L) };
          N.set(q, nal);
          return q;
        })
      ),
      // totéž, co ukázal náhled nad mapou: loď vybraná pro jiné město do vnitrozemí neplatí
      c = P[Math.max(0, V.indexOf(tam(id).auto))],
      /** stálé zásoby, které se při odjezdu doloží */ dol = c.ne ? [] : dolozi(c.auto);
    // karta počítá s vozem tak, jak vyjede
    sDolozenym(c.auto, () => karta(id, m, V, N, P, c, dol));
  };
  const karta = (
    id: string,
    m: NonNullable<ReturnType<typeof misto>>,
    V: (O.Auto | null)[],
    N: Map<D.Cesta, ReturnType<typeof D.nalozit>>,
    P: D.Cesta[],
    c: D.Cesta,
    dol: [string, number][]
  ) => {
    const /** co si hráč vybral, se sem nedostane: karta řekne proč a počítá s tím, co dojede */ jinym =
        vybral && auto && c.auto !== auto ? P.find(q => q.auto === auto) : undefined,
      /** plavba do vnitrozemí nemá délku ani spotřebu: jen důvod, proč nejde */ bezCesty =
        !!c.ne && !!c.auto && !c.pres && ['voda', 'koleje'].includes(AUT[c.auto.t].kudy),
      dop = D.dopad(c),
      riz = rizika(c),
      { bdi, spi: prospi } = silaVeVoze(c.auto?.vag, c.den * 1440),
      sv = svezou(id, c.auto),
      st = D.STAVC[D.stavCest(zde, id)],
      malo = c.pal ? c.pal[2] < c.pal[1] : false,
      dv = nalezeny(S.cities[id]),
      odl = odlozeno(S.cities[id]).flatMap(q => q.L),
      tm = oTme(id),
      proc = procSem(id),
      byd = sem(id),
      dok = malo || c.sucho ? D.dokupit(G, c) : null,
      dokP = dok && zapl(dok.cena),
      kusu = (n: number) => String(n).replace('.', ','),
      smrt = dop.hp >= S.hp,
      zak = O.mojeZak().filter(z => z.kam === id),
      /** co veze zavazadlový vůz osobního vlaku */ spolu = D.jeSpoj(c.auto) ? D.veVoze() : [],
      nal = N.get(c),
      prib = c.ne ? [] : D.pribalit(c),
      cestuji = D.zaCestujici(c),
      nalJ = (nal?.L || []).filter(q => it(q[0]).food).reduce((n, q) => n + q[1], 0),
      ok = !c.ne && !malo && !smrt && !nal?.ne,
      /** jak dlouho bude cesta opravdu trvat, ve dnech */ trva = D.minutCesty(c) / 1440,
      // vlak: kolik paliva zbude v cíli, ať nikdo nedojede s prázdným tendrem, aniž by o tom věděl
      zbyde = ok && c.auto?.vag?.length && c.pal && !c.sucho ? D.zbudePaliva(c.auto, c, nal?.L) : null,
      zas = ok ? D.zeZasoby(c, nal?.L) : [],
      /** co se na cestu vezme z vozů, které tu zůstanou stát */ jinych = ok ? D.zdrojePaliva(c, nal?.L).filter(z => z.vuz) : [],
      /** čím se opravdu topí, když to není jen to, co má vůz v popisu */ smes = c.pal ? D.smesPaliva(c) : [],
      zCizich = smes.filter(q => q.cizi > 0),
      nahrada = smes.filter(q => q.i !== c.pal![0]),
      /** topí se jen náhražkou, třeba dřevem místo uhlí: počítá se tedy v ní */ jenJine =
        smes.length === 1 && nahrada.length && !c.sucho ? smes[0] : null,
      /** co by přidala svěřená zásilka, kdyby to hráč dovolil */ dovol = c.ne
        ? []
        : S.topSv
          ? zCizich.map(q => [q.i, q.cizi] as [string, number])
          : malo || c.sucho
            ? D.zNakladu(c)
            : [],
      // četu jde poslat jen odtud, kde je koho poslat
      hlas = hl().L.find(q => q.st && !kruh(q) && cilH(q) === id),
      ch = hlas ? chteji(hlas, c.auto || null) : [],
      // co je navíc na jednotlivé odměny, a co z toho všeho se dá přibalit jedním klikem
      odm = hlas ? naOdmenu(hlas, c.auto || null) : [],
      bal = hlas ? naCestu(hlas, c.auto || null) : [],
      vraky = D.vrakyVim(id),
      jedou = vraky.filter(a => !vynech.has(a.id)),
      // na všechny vybrané opravy se bere z jedné hromady: co spotřebuje první, na druhou už nezbude
      dily = rozdel(
        jedou.map(a => D.cenaVraku(a)),
        c.auto || null,
        id
      );
    card = el(
      `<div class="cesp pl"><button class="ib zv" ${T('Zavřít', '', [], 'Esc')}>${ic('x')}</button><h3>${ic(jeMale(id) ? DRUH[(m as Male).typ].ic : KRAJ[m.kraj].ic)}${m.cs}</h3>
      <div class="pod"><span>${jeMale(id) ? m.ru : KRAJ[m.kraj].cs}</span><span ${T(st[0], st[2])}>${ic(st[1])}${st[0]}</span>${id === domov() ? `<span class="slo zvladnes" ${T('Doma', 'Tady bydlíš.')}>${ic('home')}doma</span>` : `<span class="slo ${slovoTam(id)}" ${T('Síla místa', SLOVA[slovoTam(id)].t, [['výbava', pruhQ(vybavaTam(id))]])}>${SLOVA[slovoTam(id)].cs}</span>`}${sviti(id) ? `<span>${ic('bulb')}svítí</span>` : ''}${odl.length ? `<span ${T('Odložené věci', kolikJe(odl) + '. Kde leží, je na plánu města.')}>${ic('crate')}odložené věci</span>` : ''}</div>${stitky(id)}${dv ? `<div class="mdv" ${T(dv.cs, 'Tady to najdeš rozsvícené, kdykoliv se vrátíš.')}>${ic(dv.ic)}${dv.cs}</div>` : ''}${nalezV(id, 'shoz') ? `<div class="mdv" ${T('Bedna na padáku', 'Viděl{a} jsi ji z letadla. Leží tam, dokud ji neotevřeš.'.replace('{a}', S.zena ? 'a' : ''))}>${ic('crate')}bedna na padáku</div>` : ''}${S.studny?.includes(id) ? `<div class="mdv" ${T('Studna', 'Čerpadlo jde díky tobě. Voda je tu pro tebe zadarmo.')}>${ic('studna')}voda zadarmo</div>` : ''}${Z.jeZast(id) ? zastRadek(Z.zastM(id)!) : ''}${
        tm
          ? `<button class="tb mtm ${tm[2] > 0 ? 'd' : ''}" data-tma ${T(tm[0][0].toUpperCase() + tm[0].slice(1), 'Klik: co se s tím dá dělat.')}>${ic(zhaslo(id) ? 'moon' : 'bulb')}<span>${tm[0]}</span><small>${tm[1]}</small></button>`
          : ''
      }${
        byd
          ? `<button class="tb mtm ${byd === 'jde' ? (proc ? 'd' : 'n') : 'n ne'}" ${byd === 'jde' ? 'data-steh' : ''} ${T(
              'Přestěhovat sem domov',
              'Vlakem nebo kolonou, i s lidmi a dvorem. Starý domov povede správce.',
              [],
              byd === 'jde'
                ? 'Rozhodnout se můžeš doma, nebo až na místě: doma naloží a přijedou za tebou.'
                : 'Nejdřív se tam podívej, před cestou nemusíš nic volit. Když se ti tam zalíbí, doma naloží a přijedou za tebou.'
            )}>${ic('home')}<span>Bydlet tady</span><small>${byd === 'jde' ? proc : 'až se tam podíváš'}</small></button>`
          : ''
      }
      ${stojiTu(id) ? `<div class="kol"><b>${ic('truck')}Stojí tu: ${stojiTu(id)}</b></div>` : ''}
      <div class="cim">${P.map((q, i) => `<button data-a="${i}" class="${q === c ? 'on' : ''} ${q.ne ? 'ne' : ''}" ${T(q.cs, q.ne || '', q.rych as any)}>${ic(q.ic)}${q.auto ? O.autoJm(q.auto) : q.cs}<small>${q.ne ? '–' : jak(D.minutCesty(q) / 1440)}</small></button>`).join('')}</div>
      <div class="skt"><button data-kdo ${T(
        'Kdo jde s tebou',
        S.parta.length ? 'Klik: poslat někoho domů, nebo vzít někoho dalšího.' : 'Nikdo s tebou nejde. Klik: vzít někoho s sebou.',
        S.parta.map(q => [q.name, lezi(q) ? 'leží' : 'jde s tebou'] as [string, string])
      )}>${
        S.parta.length
          ? S.parta
              .slice(0, 4)
              .map(q => por(q.por, true))
              .join('') +
            `<span>${S.parta.length > 2 ? mn(S.parta.length, 'člověk', 'lidé', 'lidí') + ' s tebou' : 's tebou ' + S.parta.map(q => q.name.split(' ')[0]).join(' a ')}</span>`
          : `${ic('person')}<span>bez party</span>`
      }</button>${
        !naVlaku() && c.auto?.vag?.length && !nejdeNastoupit(c.auto)
          ? `<button class="tb ${S.uvnitr === 0 ? '' : 'on'}" data-uvn ${T('Jet uvnitř', 'Cestu strávíš ve svých vagonech. Vypnuté: pojede se rychle po mapě.')}>${ic('train')}Jet uvnitř</button>`
          : ''
      }${c.jizdne != null ? zavazadla() : ''}${
        S.topSv || dovol.length
          ? `<button class="tb ${S.topSv ? 'on' : ''}" data-topsv ${T(
              'Přitopit svěřeným nákladem',
              S.topSv
                ? 'Na téhle cestě smí do pece i to, co vezeš zákazníkovi. Klik: nechat to být.'
                : 'Sám od sebe náklad nikdo nespálí. Klik: na téhle cestě smí do pece i ten, a zákazníkovi pak bude chybět.',
              dovol.map(([i, n]) => [`${it(i).cs} pro zákazníka`, `−${kusu(n)}`, -1] as [string, string, number])
            )}>${ic('fire')}${S.topSv ? 'Topí se zásilkou' : 'Přitopit zásilkou'}${dovol.length ? ` · ${dovol.map(([, n]) => kusu(n)).join(' + ')}` : ''}</button>`
          : ''
      }</div>
      ${jinym?.ne ? `<div class="neb jin">${ic(jinym.ic)}<span>${jinym.cs}: ${jinym.ne}</span></div>` : ''}
      ${c.ne ? `<div class="neb">${ic('x')}<span>${c.ne}</span>${c.zed && c.zed !== id && c.zed !== zde ? `<button class="tb" data-zed>${ic('train')}Dojet tam</button>` : ''}</div>` : smrt ? `<div class="neb" ${T('Tahle cesta tě zabije', dop.rany ? 'Nejdřív se ošetři.' : c.necha.length ? 'Teplé věci se už do batohu nevejdou. Něco z něj vylož.' : 'Pomůže teplejší oblečení, víc jídla v batohu, nebo auto.')}>${ic('skull')}Tohle bys nepřežil${S.zena ? 'a' : ''}</div>` : ''}
      ${oKolejich(c, id)}${
        dol.length
          ? `<div class="kol"><b ${T('Ze stálých zásob', 'Doma toho voze něco chybí. Naloží se to samo, až vyrazíš.')}>${ic('crate')}Doloží se</b>${dol
              .map(([i, n]) => `<span ${T(it(i).cs, 'Naloží se při odjezdu.')}>${im(i)}${n}×</span>`)
              .join('')}</div>`
          : ''
      }${
        prib.length
          ? `<div class="kol"><b ${T('Vezmeš s sebou', `Leží to doma nebo ${veVete(c.auto?.t, 'v')}. Při odjezdu se to samo přibalí.`)}>${ic('bag')}Vezmeš s sebou</b>${prib
              .map(i => `<span ${T(it(i).cs, it(i).hint || '')}>${im(i)}</span>`)
              .join('')}</div>`
          : ''
      }${
        !c.ne && c.necha.length
          ? `<div class="kol"><b ${T('Do batohu se nevejde', 'Cestou by se to hodilo, ale víc neuneseš. Zůstane to, kde to je, dokud něco nevyložíš.')}>${ic('bag')}Nevejde se</b>${c.necha
              .map(i => `<span style="opacity:.45" ${T(it(i).cs, it(i).hint || '')}>${im(i)}</span>`)
              .join('')}</div>`
          : ''
      }
      <div class="uk ${bezCesty ? 'nic' : ''}">
        <div class="cel" ${T(
          'Vzdálenost a rychlost',
          c.pres && c.pres.length > 2
            ? 'Přes: ' +
                c.pres
                  .slice(1, -1)
                  .map(q => misto(q)!.cs)
                  .join(', ')
            : '',
          [...((c.rych || []) as any[]), ...(c.ne ? [] : [['přijedeš', kdyBude(trva, true), 1]])],
          c.ne ? '' : 'Když tě cestou nic nezdrží.'
        )}>${ic('clock')}<span>${cz(c.km)} km, ${jak(c.ne ? c.den : trva)}</span><b>${c.ne ? '' : kdyBude(trva)}</b></div>
        <div class="${c.jidlo > c.mam ? 'z' : ''}" ${T('Jídlo na cestu', c.jidlo > c.mam ? 'Dorazíš o hladu.' : 'Vezme se to nejlevnější.', [
          ['třeba kusů', c.jidlo],
          ...(c.lidi > 1 ? [['jí z toho', mn(c.lidi, 'člověk', 'lidé', 'lidí')] as [string, string]] : []),
          ...(setriParta() ? [['parta ušetří', `−${setriParta()} % jídla`] as [string, string]] : []),
          ['máš', c.mam],
          ...(nalJ ? [['při odjezdu se naloží', nalJ] as [string, number]] : []),
          ...(c.zamc ? [['zamčené zůstane', c.zamc] as [string, number]] : []),
          ...(c.cizich ? [['svěřené zůstane', c.cizich] as [string, number]] : []),
          ...(c.brec ? [['Břečka se nepočítá', c.brec] as [string, number]] : []),
          ...(c.navic ? [['svařák a syrové si sám od sebe nikdo nevezme', c.navic] as [string, number]] : []),
          ...(dop.hlad ? [['hlad tě stojí', dop.hlad + ' zdraví'] as [string, string]] : [])
        ])}>${ic('food')}<span>jídlo</span><b>${c.mam}/${c.jidlo}</b></div>
        ${
          sv.jede.length + sv.ceka.length + sv.jinde.length
            ? `<div class="${sv.ceka.length + sv.jinde.length ? 'z' : ''}" ${T(
                'Slíbený odvoz',
                sv.jinde.length
                  ? 'Kdo čeká jinde, pro toho napřed zajeď.'
                  : sv.ceka.length
                    ? 'Všichni se nevejdou. Kdo zbude, počká, až bude víc místa.'
                    : 'Koho slíbíš dovézt, ten jede s tebou. Jídlo má svoje.',
                [
                  ...sv.jede.map(q => [S.lide[q]?.name || '', 'jede'] as [string, string]),
                  ...sv.ceka.map(q => [S.lide[q]?.name || '', 'počká', -1] as [string, string, number]),
                  ...sv.jinde.map(
                    q =>
                      [S.lide[q]?.name || '', 'čeká: ' + (misto(kdeCeka(S.vezu!.find(v => v.id === q)!))?.cs || '?'), -1] as [string, string, number]
                  )
                ]
              )}>${ic('people')}<span>slíbený odvoz</span><b>${sv.jede.length}${sv.ceka.length + sv.jinde.length ? '/' + (sv.jede.length + sv.ceka.length + sv.jinde.length) : ''}</b></div>`
            : ''
        }
        ${
          c.jizdne != null
            ? `<div ${T('Jízdenka', 'Platí pro celou partu.')}>${ic('coin')}<span>jízdenka</span><b>${c.jizdne ? cz(c.jizdne) + ' ₽' : 'zadarmo'}</b></div>`
            : ''
        }
        ${
          c.pal
            ? `<div class="${malo || c.sucho ? 'z' : ''}" ${T(
                it(c.pal[0]).cs,
                c.sucho
                  ? 'Na celou cestu nestačí. Vlak nezůstane stát: na zbytek se topí tím, co se u trati nasbírá, a to se vleče.'
                  : c.pal[0] === 'kanystr'
                    ? `Kanystry ze skladu a z batohu, potom ${veVete(c.auto?.t, 'z')}. Co nedohoří, zůstane v nádrži.`
                    : `Napřed ze skladu a z batohu, potom ${veVete(c.auto?.t, 'z')}.`,
                [
                  [c.pal[0] === 'kanystr' ? 'spálí kanystrů' : c.sucho ? 'bylo by třeba' : 'spálí', kusu(c.sucho?.n ?? c.pal[1])],
                  ...(c.sucho ? [['zdrží to', jak(c.sucho.dni)] as [string, string]] : []),
                  ['máš', kusu(c.pal[2])],
                  // místo uhlí i dřevo: je vidět, co opravdu shoří a kolik toho je
                  ...(nahrada.length ? smes.map(q => [`shoří ${it(q.i).cs.toLowerCase()}`, kusu(q.n)] as [string, string]) : []),
                  ...zCizich.map(q => ['z toho svěřené', kusu(q.cizi), -1] as [string, string, number]),
                  ...(it(c.pal[0]).food && O.poRuce(c.pal[0]) > c.pal[2]
                    ? [['zamčené zůstane', O.poRuce(c.pal[0]) - c.pal[2]] as [string, number]]
                    : []),
                  ...(c.auto?.nad ? [['z toho v nádrži', kusu(c.auto.nad)] as [string, string]] : []),
                  ...(nal?.L.filter(q => q[0] === c.pal![0]).map(q => ['při odjezdu se naloží', kusu(q[1])] as [string, string]) || []),
                  ...(zbyde
                    ? [
                        [
                          'v cíli zbude',
                          `${kusu(Math.round(zbyde.n * 10) / 10)}, na ${cz(Math.floor(zbyde.km / 10) * 10)} km`,
                          zbyde.km < 100 ? -1 : 0
                        ] as [string, string, number]
                      ]
                    : [])
                ],
                nal?.ne || undefined
              )}>${ic(c.pal[0] === 'uhli' ? 'uhli' : c.pal[0] === 'maso' ? 'meat' : 'fuel')}<span>${smes.length > 1 ? 'topivo' : it(nahrada[0]?.i || c.pal[0]).cs.toLowerCase()}</span><b>${jenJine ? `${kusu(D.doPece(jenJine.i))}/${kusu(jenJine.n)}` : `${kusu(c.pal[2])}/${kusu(c.sucho?.n ?? c.pal[1])}`}</b></div>${zbyde && zbyde.km < 100 ? `<div class="z" ${T('Dojedeš bez paliva', `V cíli zbude ${zbyde.n ? 'sotva něco' : 'nula'}. Dál se vlak povleče, dokud palivo nekoupíš nebo nenaložíš.`)}>${ic('fuel')}<span>zbude</span><b>${zbyde.n ? kusu(Math.round(zbyde.n * 10) / 10) : 'nic'}</b></div>` : ''}`
            : ''
        }
        ${
          zCizich.length
            ? `<div class="z" ${T(
                'Ze svěřeného nákladu',
                'Tohle patří zákazníkovi. Bude mu to chybět, dokud to do termínu nedoplníš.',
                zCizich.map(q => [it(q.i).cs, `−${kusu(q.cizi)}`, -1] as [string, string, number])
              )}>${ic('crate')}<span>svěřené</span><b>${kusu(zCizich.reduce((n, q) => n + q.cizi, 0))}×</b></div>`
            : ''
        }
        ${
          zas.length
            ? `<div class="z" ${T(
                'Sáhneš si na zásobu',
                'Z toho, co přebývá, by to na cestu nestačilo.',
                zas.map(([i, n]) => [`${it(i).cs}, co si necháváš`, kusu(n)] as [string, string])
              )}>${ic('home')}<span>ze zásoby</span><b>${kusu(zas.reduce((n, q) => n + q[1], 0))}×</b></div>`
            : ''
        }
        ${
          jinych.length
            ? `<div ${T(
                'Z vozu, který tu zůstane',
                'Ve skladu, v batohu ani ve voze, kterým jedeš, toho na cestu není dost.',
                jinych.map(
                  z =>
                    [`${O.autoJm(z.vuz!)}: ${it(z.i).cs.toLowerCase()}`, `−${kusu(Math.round(z.n * 10) / 10)}`, z.zasoba ? -1 : 0] as [
                      string,
                      string,
                      number
                    ]
                )
              )}>${ic('truck')}<span>z jiného vozu</span><b>${kusu(Math.round(jinych.reduce((n, z) => n + z.n, 0) * 10) / 10)}×</b></div>`
            : ''
        }
        ${
          c.auto?.dal?.kam === id && c.auto.dal.cest
            ? `<div ${T('Cestující', cestuji ? 'Čekají ve vlaku, až dojedeš, kam původně mířil. Zaplatí v cíli.' : 'Místo ve vagonech teď zabírají tvoji lidé, tak vystoupili.', cestuji ? [['čeká jich', cestuji[0]]] : [])}>${ic('people')}<span>jízdné</span><b>${cestuji ? '+' + cz(cestuji[1]) + ' ₽' : '–'}</b></div>`
            : c.cest?.mist
              ? `<div ${T(
                  'Cestující',
                  c.cest.n ? 'Po opravené trati s tebou jedou lidé a zaplatí za místo ve vagonech.' : 'Odtud ani tam nikdo nejede.',
                  [
                    ['volných lůžek', c.cest.mist],
                    ['pojede jich', c.cest.n]
                  ]
                )}>${ic('people')}<span>jízdné</span><b>${c.cest.rub ? '+' + cz(c.cest.rub) + ' ₽' : '–'}</b></div>`
              : ''
        }
        <div class="${c.zima > 6 ? 'z' : ''}" ${T(
          'Zima na cestě',
          c.vuz != null
            ? c.zima
              ? 'Na takový mráz lokomotiva nestačí. Pomůže topení ve vagonech.'
              : 'Ve vagonech topí lokomotiva.'
            : c.zima
              ? 'Bez tepla ubývá zdraví.'
              : 'Vydržíš v tom, co máš.',
          [
            [c.vuz != null ? 'venku nejhůř' : 'nejhůř', mrz(c.mraz)],
            ...(c.vuz != null ? [['ve vagonech', mrz(c.vuz)] as [string, string]] : []),
            ['oblečení', `+${Math.round(vBotach(() => mod('heat')))}°`],
            // když lokomotiva nestačí, přikládá se uvnitř i do kamen
            ...(c.vuz != null && c.vuz < 14 && uvnitr(c)
              ? [['kamna k tomu spálí', Math.ceil((c.den * 1440) / vydrzi(G as any, 'uhli')) + ' uhlí'] as [string, string]]
              : []),
            ...(c.zima
              ? ([
                  ['chybí', mn(c.zima, 'stupeň', 'stupně', 'stupňů')],
                  ['stojí tě', dop.mraz + ' zdraví']
                ] as [string, string][])
              : [])
          ]
        )}>${ic('cold')}<span>${mrz(c.mraz)}</span><b>${c.zima ? (dop.mraz ? '−' + dop.mraz + ' ♥' : 'zima') : c.vuz != null ? 'v teple' : 'dobré'}</b></div>
        ${
          c.ne
            ? ''
            : // kdo jede uvnitř, tomu o síle rozhodne, jestli si cestou lehne
              naVlaku() || uvnitr(c)
              ? `<div ${T('Odpočinek', 'Záleží na tobě. Kdo ve voze cestu prospí, dojede odpočatý.', [
                  ['teď máš', Math.round(S.nrg)],
                  ['bez spánku dojedeš s', bdi, bdi < 20 ? -1 : 0],
                  ['když cestu prospíš', prospi, 1]
                ])}>${ic('nrg')}<span>odpočinek</span><b>${bdi === Math.round(S.nrg) ? bdi : 'podle spánku'}</b></div>`
              : `<div class="${dop.nrg < 20 ? 'z' : ''}" ${T(
                  'Odpočinek',
                  c.den < 0.4
                    ? dop.nrg < 20
                      ? 'Dojedeš, ale únava tě dožene: při běhu ti brzo dojdou síly. Radši se napřed vyspi.'
                      : 'Cesta unaví, ale nikdy úplně.'
                    : 'Cestou se přespí, takže na tom, kolik máš teď, nezáleží.',
                  [
                    ['teď máš', Math.round(S.nrg)],
                    ['dorazíš s', dop.nrg, dop.nrg < 20 ? -1 : 0]
                  ]
                )}>${ic('nrg')}<span>odpočinek</span><b>${dop.nrg}</b></div>`
        }
        <div class="${c.neb > 45 ? 'z' : ''}" ${T('Přepadení', 'Šance, že tě po cestě někdo zastaví.', c.zneb as any)}>${ic('bandita')}<span>přepadení</span><b>${c.neb} %</b></div>
        ${
          c.por
            ? `<div class="${riz.por > 30 ? 'z' : ''}" ${T(
                'Porucha',
                `Čím horší stav ${veVete(c.auto?.t, 'ceho')}, tím častější.${riz.por < c.por ? ' Mezi svoje cestu zdrží nejvýš jedna nepříjemnost a lupiči mají přednost.' : ''}`,
                [
                  ['stav ' + veVete(c.auto?.t, 'ceho'), Math.round(c.auto!.st) + ' %'],
                  ['řízení', Math.floor(S.dov.riz)]
                ]
              )}>${ic('oprava')}<span>porucha</span><b>${riz.por} %</b></div>`
            : ''
        }
        ${c.vlek ? `<div ${T('Vrak na laně', 'Zpomalí tě a víc se spálí. Odpojí se, až budeš v městě, kde bydlíš.')}>${ic('rope')}<span>na laně</span><b>${AUT[c.vlek.t].cs}</b></div>` : ''}
        ${
          c.ruce
            ? `<div ${T(
                'Posádka',
                c.auto!.t === 'parni' ? 'Řídíš a k tomu topíš, tak se jede pomaleji.' : 'Na tenhle stroj vás je málo, tak se jede pomaleji.',
                [
                  ['chybí', mn(c.ruce, 'člověk', 'lidé', 'lidí')],
                  ['rychlost', '−' + Math.round((1 - D.RUCE[c.ruce]) * 100) + ' %']
                ],
                'Vezmi někoho do party, nebo se vyuč strojvůdcem.'
              )}>${ic('people')}<span>posádka</span><b>−${Math.round((1 - D.RUCE[c.ruce]) * 100)} %</b></div>`
            : ''
        }
        ${dop.rany ? `<div class="z" ${T('Rány a nemoci', 'Cestou je nikdo neošetří. Nejdřív se uzdrav, nic to stát nebude.')}>${ic('krvaci')}<span>bez ošetření</span><b>−${dop.rany} ♥</b></div>` : ''}
        ${c.led ? `<div class="z" ${T('Tenký led', 'Jede se po řece. Čím těžší auto, tím větší sázka.', [['praskne', riz.led + ' %']], 'Rodák z Povolží ví, kudy.')}>${ic('led')}<span>led praskne</span><b>${riz.led} %</b></div>` : ''}
      </div>
      ${cenyTam(id)}${
        zak.length
          ? `<div class="kol">${zak
              .map(z => {
                const veze = z.typ === 'odvoz' || z.typ === 'tajny' ? O.pojede(z, c.auto, spolu) : z.n,
                  zbyde = veze < z.n ? O.kdeZak(z).filter(q => q.L !== S.inv && q.L !== c.auto?.nak && !spolu.some(a => a.nak === q.L)) : [];
                return `<span ${veze < z.n ? 'style="color:var(--zle)"' : ''} ${T('Zakázka', O.zakJm(z) + (veze < z.n ? (veze ? '. Celý náklad s tebou teď nejede.' : '. Náklad s tebou teď nejede.') : ''), [['do dne', z.do], ...zbyde.map(q => [q.jm, q.n + '×', -1] as [string, string, number])])}>${ic('papir')}${im(z.i)}${veze < z.n ? veze + '/' : ''}${z.n}×</span>`;
              })
              .join('')}</div>`
          : ''
      }
      ${dok && dokP ? `<button class="bt dok" data-dok ${dokP.jde ? '' : 'disabled'} ${T('Dokoupit palivo', `Koupí se na zdejším trhu a naloží rovnou ${veVete(c.auto?.t, 'do')}.${dokP.t ? ' ' + dokP.t : ''}`, [[it(dok.i).cs.toLowerCase(), dok.n + '×'], ...dokP.r])}>${ic('fuel')}Dokoupit ${dok.n}× ${it(dok.i).cs.toLowerCase()} za ${zaKolik(dok.cena)}</button>` : ''}
      ${bal.length ? `<div class="kol cht">${ch.length ? `<em>chtějí</em>${chtejiHtml(ch)}` : ''}${odm.map(q => `<em>${jmOdmeny(q.i)} za</em>${chtejiHtml(q.L, false, jmOdmeny(q.i)[0].toUpperCase() + jmOdmeny(q.i).slice(1) + ' chce')}`).join('')}${vzitHtml(bal, c.auto || null, veVete(c.auto?.t, 'do'))}</div>` : ''}
      ${
        vraky.length
          ? `<div class="kol cht vrd">${vraky
              .map(a => {
                const L = dily.L[jedou.indexOf(a)],
                  jm = `${ic(AUT[a.t].kudy === 'koleje' ? 'train' : 'wrench')} Na opravu tam stojí ${AUT[a.t].cs.toLowerCase()}`;
                return `${
                  vraky.length > 1
                    ? `<button class="vrb ${L ? 'on' : ''}" data-vrb="${a.id}" ${T(AUT[a.t].cs, L ? 'Díly se počítají i na tuhle opravu. Klikem ji vynecháš.' : 'Na tuhle opravu teď nic nepovezeš. Klikem ji přidáš.')}><i>${L ? ic('check') : ''}</i>${jm}</button>`
                    : `<em ${T(AUT[a.t].cs, 'Stojí tam na opravu. Tohle je potřeba, vezmi to s sebou. Opravuje se na místě.')}>${jm}</em>`
                }${L ? chtejiHtml(L, false, 'Na opravu') : ''}`;
              })
              .join('')}${vzitHtml(dily.vse, c.auto || null, veVete(c.auto?.t, 'do')).replace(/data-vzit/g, 'data-dily')}</div>`
          : ''
      }
      <div class="bts"><button class="bt g ${ok ? poprve() : ''}" data-jed ${ok ? '' : 'disabled'} ${nal?.ne ? T('Vlak je plný', nal.ne + '.') : ''}>${ic(c.ic)}Vyrazit</button>${
        O.mamRadio() && !naVlaku() && !jeMale(id) && O.znama(id, 'uhli')
          ? `<button class="bt" data-rad ${T('Obchod po rádiu', 'Zboží přijde s karavanou.', [
              [`koupené, ${misto(O.kamRadio())!.cs}`, 'za ' + dni(O.dnyRadio(id, true))],
              ['peníze za prodané', 'za ' + dni(O.dnyRadio(id, false))],
              ['dopravné', '12 %']
            ])}>${ic('radio')}Rádiem</button>`
          : O.mamRadio() && !naVlaku() && !jeMale(id) && id !== obecM(S.city)
            ? `<button class="bt" disabled ${T('Obchod po rádiu', `Čekáš na ceny z města ${misto(id)!.cs}. Rádio je časem zachytí, na místě je uvidíš hned.`)}>${ic('radio')}Rádiem</button>`
            : ''
      }${
        c.auto && !naVlaku() && !D.jeSpoj(c.auto) && !jeMale(id) && !jeMale(zde) && !c.ne
          ? `<button class="bt" data-tr ${T('Stálá trasa', 'Bude jezdit bez tebe tam a zpátky a obchodovat.')}>${ic('karavana')}Trasa</button>`
          : !c.auto && !naVlaku() && !jeMale(id) && !jeMale(zde)
            ? `<button class="bt" disabled ${T('Stálá trasa', 'Auto by jezdilo samo tam a zpátky a vozilo zboží, třeba rovnou do skladu ke strojům.', undefined, S.auta?.some(a => a.kde === S.city && a.st > 0) ? 'Nahoře vyber, čím se má jezdit.' : 'Napřed sežeň auto: prodávají je na autoplacu, nebo sprav vrak.')}>${ic('karavana')}Trasa</button>`
            : ''
      }</div></div>`
    );
    card.addEventListener('click', ev => {
      ev.stopPropagation();
      const t = ev.target as HTMLElement,
        a = t.closest('[data-a]') as HTMLElement;
      if (a) {
        auto = V[+a.dataset.a!];
        vybral = true;
        volbaCesty = { zde, kam: id, id: cimKlic(auto) };
        return pick(id);
      }
      if (t.closest('[data-opr]')) {
        opravit = !opravit;
        audio.sfx('click', { vol: 0.5 });
        return pick(id, false);
      }
      if (t.closest('[data-zavaz]')) {
        prepniZavazadla();
        return pick(id, false);
      }
      if (t.closest('[data-topsv]')) {
        if (S.topSv) delete S.topSv;
        else S.topSv = 1;
        audio.sfx('click', { vol: 0.5 });
        return pick(id, false);
      }
      if (t.closest('[data-uvn]')) {
        if (S.uvnitr === 0) delete S.uvnitr;
        else S.uvnitr = 0;
        audio.sfx('click', { vol: 0.5 });
        return pick(id, false);
      }
      const cety = t.closest('[data-cety]') as HTMLElement | null;
      if (cety && c.pres) {
        if (posliCety(ui, c.pres, +cety.dataset.cety!)) (G.save(), ui.hud());
        return pick(id, false);
      }
      if (t.closest('[data-zed]')) return pick(c.zed!);
      if (t.closest('[data-kdo]')) {
        // co je na kartě, to na ní zůstane i po návratu, třeba s novou partou
        volbaCesty = { zde, kam: id, id: cimKlic(c.auto || null) };
        const zp: [string, () => void] = ['Zpátky na mapu', () => ui.map('zeme', id)];
        // u vlaku je parta posádka, jinak se otevřou lidé doma
        if (c.auto && AUT[c.auto.t].kudy === 'koleje' && !D.jeSpoj(c.auto)) return vagony(ui, c.auto, 'posadka', zp);
        ui.base('lide');
        return ui.zpatky(...zp);
      }
      if (t.closest('[data-dok]') && dok) {
        const n = sDluhem(ui, () => O.koupit(G as any, dok.i, dok.n, c.auto!.id));
        audio.sfx(n ? 'trade' : 'locked', { vol: 0.6 });
        if (!n) ui.toast(O.maloPenez(), 'coin', -1);
        else G.save();
        return pick(id);
      }
      const vb = t.closest('[data-vrb]') as HTMLElement | null;
      if (vb) {
        const q = vb.dataset.vrb!;
        if (!vynech.delete(q)) vynech.add(q);
        audio.sfx('click', { vol: 0.5 });
        return pick(id, false);
      }
      const dl = t.closest('[data-dily]') as HTMLElement | null;
      if (dl || t.closest('[data-vzit]')) {
        const jen = (dl || (t.closest('[data-vzit]') as HTMLElement)).dataset,
          n = vezmiSebou(dl ? dily.vse : bal, c.auto, (jen.dily || jen.vzit) === 'l');
        audio.sfx(n ? 'loot' : 'locked', { vol: 0.6 });
        if (!n) ui.toast('Batoh je plný, víc neuneseš', 'weight', -1);
        else G.save();
        ui.hud();
        radio?.karty();
        return pick(id, false);
      }
      if (t.closest('.zv')) {
        audio.sfx('close', { vol: 0.5 });
        return pick('', false);
      }
      if (t.closest('[data-tma]')) {
        const o = coSTmou(G, id);
        if (!o) return pick(id);
        ui.close();
        return void ui.situace(o as any, 'mesto');
      }
      if (t.closest('[data-steh]')) return ui.stehovani(id);
      if (t.closest('[data-rad]')) return dalkovyObchod(ui, e, id, () => pick(id));
      if (t.closest('[data-tr]')) return trasaOkno(ui, e, c.auto!, zde, id, () => (kresliT(), pick(id)));
      if (t.closest('[data-jed]') && ok) return void jed(c);
    });
    card.addEventListener('pointerdown', ev => ev.stopPropagation());
    e.append(card);
  };
  ui.wmPick = pick;
  ui.wmJed = c => jed(c);
  // ——— jede se ———
  const uvnitr = (c: D.Cesta) => !naVlaku() && !!c.auto?.vag?.length && !nejdeNastoupit(c.auto) && S.uvnitr !== 0;
  const jed = (c: D.Cesta) => {
    if (G.rd) return void ui.toast('Na dvoře se bojuje', 'sirena', -1);
    // teprve teď se do vozu doloží, co má vozit vždycky, a cesta se spočítá s tím
    const dopl = doplnVuz(c.auto, false);
    if (dopl) {
      ui.toast(dopl, 'crate', 1);
      c = D.planCesty(G, c.kam, c.auto, zde, opravit);
    }
    if (naVlaku()) {
      // co na cestu leží jen ve skladu města, to se do vlaku přeloží při odjezdu
      const a = c.auto!,
        nal = O.skladMesta() ? D.nalozit(a, c) : { L: [], ne: '' };
      if (nal.ne) return void ui.toast(nal.ne, 'crate', -1);
      D.naloz(a, nal.L);
      const r = rozjed(G as any, nal.L.length ? D.planCesty(G, c.kam, a, zde, opravit) : c);
      if (r !== 'ok') return ui.toast(r, 'train', -1);
      if (nal.L.length) ui.toast('Naloženo: ' + nal.L.map(([i, n]) => `${it(i).cs.toLowerCase()} ${n}×`).join(', '), 'crate', 1);
      return ui.close();
    }
    // vlak s vagony: nastoupí se a cesta se prožije uvnitř
    if (uvnitr(c)) {
      const a = c.auto!,
        nal = D.nalozit(a, c);
      if (nal.ne) return void ui.toast(nal.ne, 'crate', -1);
      odjizdi = true;
      ui.close();
      // co na cestu chybí ve voze, to se z nádraží přeloží dřív, než se nastoupí
      D.naloz(a, nal.L);
      // i slíbená výstroj: po nástupu už sklad ve městě po ruce není
      D.pribal(c);
      return void nastup(G as any, a, () => {
        const r = rozjed(G as any, D.planCesty(G, c.kam, a, zde, opravit));
        delete S.topSv;
        if (r !== 'ok') ui.toast(r, 'train', -1);
        else if (nal.L.length) ui.toast('Naloženo: ' + nal.L.map(([i, n]) => `${it(i).cs.toLowerCase()} ${n}×`).join(', '), 'crate', 1);
      });
    }
    jede = true;
    auto = c.auto;
    vybral = true;
    nad = null;
    vuz = c.ic;
    card?.remove();
    ui.tip?.say(null);
    dok.remove();
    trs.remove();
    M.prijimac(false);
    ttl.style.display = lis.style.display = (e.querySelector('.x') as HTMLElement).style.display = 'none';
    /** za kým se jede: jeho hlas cestou sílí a šum z něj opadává */
    const h = hl().L.find(q => q.st && !kruh(q) && cilH(q) === c.kam),
      hv = h && prijimac(G) ? vel(h.id) : null,
      s0 = h ? Math.max(0.1, Math.min(0.75, sig(h.m))) : 0;
    let naposled = 0;
    void vyjed(
      {
        ui,
        e,
        wm,
        hlas(k) {
          if (!hv) return;
          if (k === null) return audio.vlna(null);
          if (performance.now() - naposled < 120) return;
          naposled = performance.now();
          audio.vlna(vlnaD(hv), { radio: true, sig: s0 + (1 - s0) * k, v: 0.45 + 0.4 * k });
        }
      },
      c
    );
  };
  // ——— přijímač vedle mapy ———
  const M: MapaS = {
    ui,
    e,
    wm,
    vr,
    pick,
    naHlas: null,
    nadHlasem: null,
    get radio() {
      return radio;
    },
    obnov() {
      vr.obnov();
      jmS = 0;
      const N = malaZnam();
      if (N.length) wm.pridej(N);
      wm.dosah(vr.dosah());
      wm.rozloz();
    },
    prijimac(zap, prvni = false) {
      if (zap === !!radio) return;
      if (zap) {
        e.classList.add('rd');
        wm.okraj(SLOUPEC, prvni ? 0 : 700);
        radio = naslouch(M, prvni);
        ui.cur = 'radio';
      } else {
        radio!.konec();
        radio = null;
        M.naHlas = M.nadHlasem = null;
        vr.ladi = vr.ukaz = '';
        vr.ticho = false;
        e.classList.remove('rd');
        if (!jede) wm.okraj(0, 700);
        else wm.okraj(0, 450);
        if (ui.cur === 'radio') ui.cur = 'map';
      }
    }
  };
  ui.po = () => {
    clearTimeout(uvod);
    if (!jede && !odjizdi) delete S.topSv;
    if (radio) M.prijimac(false);
    if (ui.mapaS === M) ui.mapaS = null;
  };
  // Esc nejdřív zavře, co je navrchu
  ui.zpet = () => {
    if (jede || radio?.zpet()) return true;
    if (zavriH()) return true;
    if (!card) return false;
    pick('', false);
    return true;
  };
  ui.klav = (k, ev) => {
    if (jede) return true;
    if (radio?.klavesa(k, ev)) return true;
    if (k === ' ') {
      domu();
      return true;
    }
    const v = k === 'enter' ? (card?.querySelector('[data-jed]') as HTMLButtonElement | null) : null;
    if (v && !v.disabled) {
      v.click();
      return true;
    }
    return k === 'enter';
  };
  let uvod: any = 0;
  if (rd) {
    wm.focus(tu, 0);
    M.prijimac(true, rd.prvni);
  } else if (cil) {
    wm.focus(tu, 0);
    uvod = setTimeout(() => ui.wm === wm && (wm.vejdi([bod(tu), bod(cil)], 900), pick(cil)), 300);
  } else if (S.stats.mapa) wm.focus(tu, 0);
  else {
    // poprvé celá země, ať je vidět, jak je ta tma velká
    wm.whole(0);
    uvod = setTimeout(() => ui.wm === wm && wm.focus(tu, 3200), 2300);
  }
  stat('mapa');
  return M;
}
/** Nákup a prodej na dálku. */
function dalkovyObchod(ui: Ui, host: HTMLElement, id: string, hotovo: () => void) {
  const w = el(
      '<div class="w pl" style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);padding:14px 18px;border-radius:5px;pointer-events:auto;width:min(720px,calc(var(--vw)*94))"></div>'
    ),
    kresli = () => {
      w.innerHTML = `<div class="plate"><b>Rádiem: ${misto(id)!.cs}</b><span ${T('Rubly v kapse', 'Po rádiu se platí jen rubly, hned.')}>${O.hotove(S.rub)} ₽</span></div>
      <div class="pp" style="padding:4px 12px;margin:9px 0">${ZBOZI.map((z, i) => {
        const n = z.ks * 10,
          k = O.nabidkaRadia(id, z.i, n, true),
          p = O.cenaProdeje({ i: z.i, n } as any, n, id) * (1 - O.PRES_RADIO),
          m = O.poslu(z.i),
          vse = Math.floor(O.poRuce(z.i)),
          // zdejší trh účtuje stejně: s přirážkou a tím dráž, čím víc se bere
          zde = Math.min(n, O.naSklade(z.i, odVlaku(S.city))),
          tu = zde ? O.naCenu(O.cenaKoupe(z.i, zde, odVlaku(S.city))) : 0,
          stejne = Math.min(k.n, zde);
        return `<div style="display:grid;grid-template-columns:40px 1fr 104px 150px 150px;gap:9px;align-items:center;border-bottom:1px solid #5d4d2c55;padding:3px 0;color:var(--t1);font:15px 'PT Mono'"><span class="rdo">${im(z.i)}</span><b style="font:400 16px 'Russo One'">${z.cs}</b><span ${T('Tady', !zde ? 'Na zdejším trhu to teď nemají.' : zde < n ? `Víc než ${zde} kusů tu teď nemají.` : 'Kolik by stálo deset beden tady.')}>${zde ? (zde < n ? zde + '× ' : '') + cz(tu) + ' ₽' : 'nemají'}</span><button class="bt" data-k="${i}" style="min-height:34px" ${k.ne ? 'disabled' : ''} ${T(
          k.n && k.n < n ? `Koupit ${mn(k.n, 'kus', 'kusy', 'kusů')}` : 'Koupit deset beden',
          k.ne ? k.ne + '.' : k.n < n ? 'Víc tam nemají. I s dopravou.' : 'I s dopravou.',
          k.n
            ? [
                ['kusů', k.n],
                ['zaplatíš', cz(k.c) + ' ₽', k.ne ? -1 : 0],
                ['dorazí', `${misto(O.kamRadio())!.cs}, za ${dni(O.dnyRadio(id, true))}`],
                ...(stejne
                  ? [
                      [
                        stejne < k.n ? `tady jen ${stejne} za` : 'tady by stálo',
                        cz(O.naCenu(O.cenaKoupe(z.i, stejne, odVlaku(S.city)))) + ' ₽',
                        0
                      ] as [string, string, number]
                    ]
                  : [])
              ]
            : []
        )}>${k.n ? `Koupit ${k.n < n ? k.n + '× ' : ''}${cz(k.c)}` : 'Nemají'}</button><button class="bt" data-p="${i}" style="min-height:34px" ${m < n ? 'disabled' : ''} ${T(
          'Prodat deset beden',
          m < n && vse > m ? 'Zbytek máš zamčený, svěřený, nebo si ho necháváš doma či ve voze.' : 'Peníze přijdou, až to dojede.',
          [
            ['třeba', n],
            [vse > m ? 'můžeš poslat' : 'máš', m, m < n ? -1 : 0],
            ['peníze', 'za ' + dni(O.dnyRadio(id, false))]
          ]
        )}>Prodat ${cz(p)}</button></div>`;
      }).join('')}</div>
      <div style="display:flex;gap:8px;align-items:center"><span class="mono" style="flex:1;color:var(--t2)">koupené: ${misto(O.kamRadio())!.cs}, za ${dni(O.dnyRadio(id, true))} · peníze za ${dni(O.dnyRadio(id, false))}${(S.dodavky || []).length ? ` · na cestě: ${S.dodavky!.length}` : ''}</span><button class="bt" data-ne>${ic('x')}Zpět</button></div>`;
    };
  kresli();
  host.append(w);
  w.addEventListener('pointerdown', ev => ev.stopPropagation());
  w.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('button') as HTMLElement;
    if (!b) return;
    if (b.dataset.ne !== undefined) return void (audio.sfx('close'), w.remove(), hotovo());
    const z = ZBOZI[+(b.dataset.k ?? b.dataset.p)!],
      koupe = b.dataset.k !== undefined,
      co = O.nabidkaRadia(id, z.i, z.ks * 10, koupe),
      r = O.radiem(ui.G as any, id, z.i, z.ks * 10, koupe);
    if (r !== 'ok') return ui.toast(r, 'radio', -1);
    audio.sfx('radio', { vol: 0.5 });
    const kam = koupe && O.kamRadio() !== odVlaku(S.city) ? `. ${misto(O.kamRadio())!.cs}, tvůj sklad` : '';
    ui.toast(`${koupe ? `${z.cs} ${co.n}×` : cz(co.c) + ' ₽'} dorazí za ${dni(O.dnyRadio(id, koupe))}${kam}`, 'karavana', 1);
    ui.G.save();
    kresli();
  });
}
