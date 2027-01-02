// Přijímač vedle mapy: jehla sama prohledá stupnici, chytí hlas, slovo po slově ho přepíše a mapa ukáže, odkud volá.
import { cimTam, kudyTam } from '../game/kudytam';
import { ic, el, im, U, obr } from './kit';
import { T } from './rozhovor';
import type { MapaS } from './mapa';
import { jak } from './mapa';
import { chtejiHtml } from './chteji';
import { veDvou } from '../game/sebou';
import { KNOF, OKO, PACKA, PH, PW, SKLO, naPx, pristroj, zPx } from './pristroj';
import type { Vzhled } from './pristroj';
import { audio } from '../audio/audio';
import { S, clamp, dayN } from '../core/state';
import type { HlasS } from '../core/state';
import { R } from '../core/rng';
import { ITEMS, QN } from '../data/items';
import { ATTR } from '../data/rules';
import { DOVCS, SCH } from '../data/postava';
import { KRAJ } from '../data/kraje';
import { misto } from '../data/mista';
import { MOSKVA_X, NA_STUPNICI, STANICE, khz } from '../data/radio';
import { DRUHYH } from '../data/hlasy';
import { SLOVA } from '../game/sila';
import {
  cilH,
  dnyH,
  hl,
  jeTu,
  kdoDriv,
  kruh,
  potkani,
  presne,
  rad,
  sigH,
  slova,
  slovoH,
  slys,
  slysMoskvu,
  souperZa,
  vecerHlasu,
  vel,
  oMoskve
} from '../game/hlasy';
import { kmCesty } from '../game/doprava';
import { cz } from '../game/obchod';
import { mamQ, zRukyJde } from '../game/rezie';
import { nejlip, zarucQ } from '../game/odmeny';
import { ozbrojen, vlnaD } from '../game/uhlasu';
import {
  DOSED,
  chteji,
  naOdmenu,
  prehravac,
  prijimac,
  signal,
  silaBodu,
  stupnice,
  tichyDum,
  uJehly,
  zachyt,
  zpravy,
  zpravyDnes
} from '../game/radio';
import type { Bod } from '../game/radio';
import { barvaH, bod, mistoH } from '../map/kresba';
import { odkud, studio, tedNe } from '../game/vysilani';

/** Kolik místa vlevo si přijímač z mapy vezme (jednotky rozhraní). */
export const SLOUPEC = 404;
const SKALA = 1.8;
/** Tak dlouho první večer nejde přeskočit (ms): kdo zrovna běžel nebo klikal, nesmí si ho omylem vzít. */
const DRZI = 2600;
export const NASCSS = `
.nas{position:absolute;left:0;top:0;bottom:0;width:${SLOUPEC}px;max-width:calc(var(--vw)*100);display:flex;flex-direction:column;gap:9px;padding:12px 12px 14px;pointer-events:none;z-index:2;color:var(--t1);animation:nasin .5s cubic-bezier(.2,.8,.3,1)}@keyframes nasin{from{opacity:0;transform:translateX(-46px)}}.nas>*{pointer-events:auto;position:relative}
.nas:before{content:'';position:absolute;inset:0 -150px 0 0;background:linear-gradient(90deg,#030303f5 0,#040404ee 62%,#05050599 80%,#05060a00);pointer-events:none}
.nlz{position:absolute;left:-120px;top:-150px;width:620px;height:660px;background:radial-gradient(closest-side,#ff9d3a46,#e0701e24 46%,#c0500000);pointer-events:none;opacity:0}.nlz:after{content:'';position:absolute;left:70px;right:70px;bottom:196px;height:74px;background:radial-gradient(closest-side,#ffb8624d,#ff9a3c1c 55%,#ff9a3c00)}
.npr{width:${PW}px;height:${PH}px;flex:none;transform-origin:0 0;will-change:transform}.npr canvas{display:block;width:${PW}px;height:${PH}px;touch-action:none;position:relative;filter:drop-shadow(0 12px 16px #000c)}
.nsl{flex:none;height:64px;display:flex;align-items:center;gap:10px;padding:0 8px;overflow:hidden}.nsl .rec{margin:0;font:400 23px/1.24 'PT Sans Narrow';color:#ffe9c2;text-shadow:0 0 18px #ff9a3c66;text-wrap:balance}.rec span{animation:nslovo .28s ease-out}@keyframes nslovo{from{opacity:0;filter:blur(5px)}}.rec .kh{font:14px 'PT Mono';color:var(--t3);margin-left:8px}
.nsl .hk{font:16px 'PT Sans Narrow';color:var(--t2);margin:0;display:flex;gap:9px;align-items:center;line-height:1.25}.nsl .hk svg{font-size:22px;color:var(--t3);flex:none}
.sum{display:inline-block;height:.74em;vertical-align:-.06em;border-radius:1px;background:var(--sum) 0 0/96px 24px;opacity:.5;animation:nsum .42s steps(1) infinite}@keyframes nsum{0%{background-position:0 0}20%{background-position:37px 9px}40%{background-position:-22px 17px}60%{background-position:61px -5px}80%{background-position:-53px 12px}}
.nka{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:7px;scrollbar-width:none;padding:1px}.nka::-webkit-scrollbar{display:none}
.nkc{position:relative;flex:none;width:100%;border-radius:4px;overflow:hidden;background:linear-gradient(90deg,#17140fee,#0f0e0be0);box-shadow:inset 0 0 0 1px var(--l2);cursor:pointer;color:var(--t2);transition:box-shadow .18s,background .18s;animation:nkin .5s cubic-bezier(.2,.9,.3,1)}@keyframes nkin{from{opacity:0;transform:translateX(-26px)}}
.nkc .nhl{display:grid;grid-template-columns:40px 1fr auto;gap:0 11px;align-items:center;padding:8px 12px 8px 9px}.nkc .nik{grid-row:1/3;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;font-size:22px;color:var(--t2);background:#0b0a08;box-shadow:inset 0 0 0 1px var(--l3)}.nkc b{font:400 16px/1.15 'Russo One';color:var(--t1);text-wrap:balance}
.nkc .nin{grid-column:2/-1;display:flex;gap:4px 11px;flex-wrap:wrap;font:14px 'PT Mono';color:var(--t2);align-items:center;margin-top:3px}.nkc .nin em{font:400 14px 'Russo One';letter-spacing:.02em}.nkc .nin .z,.nkc .nin .nj{color:var(--zle);display:inline-flex;gap:5px;align-items:center}.nkc .nin .nj{color:var(--t3)}.nkc .nci{letter-spacing:.24em;color:var(--zar2);font-size:16px;background:#0b0a08;box-shadow:inset 0 0 0 1px var(--l3);border-radius:2px;padding:1px 3px 1px 8px}
.nkc .nsg{display:flex;align-items:flex-end;gap:2.5px;height:15px}.nkc .nsg i{width:4px;border-radius:1px;background:#3d3a30}.nkc .nsg i.on{background:var(--zar)}
.nkc.moc{background:linear-gradient(100deg,#2b1512eb,#17100deb 58%,#100c0ae6);box-shadow:inset 0 0 0 1px #6e3a2c,inset 3px 0 0 #d8563a}.nkc.moc .nik{color:#ffc9a8;background:radial-gradient(#3a1710,#120806);box-shadow:inset 0 0 0 1px #a04a33}
.nkc.velky{background:linear-gradient(100deg,#33210deb,#1a130aeb 58%,#120e08e6);box-shadow:inset 0 0 0 1px #7d5a28,inset 3px 0 0 var(--zar),0 0 26px #ff9a3c12}.nkc.velky .nik{width:46px;height:46px;font-size:26px;color:var(--zar2);background:radial-gradient(#3a240c,#120c06);box-shadow:inset 0 0 0 1.5px #b07c33,0 0 16px #ffb4544d}.nkc.velky .nhl{grid-template-columns:46px 1fr auto;padding:11px 13px 10px 12px}.nkc.velky b{font-size:20px;color:#ffe5b2;text-shadow:0 0 16px #ff9a3c55}.nkc.velky b.dl{font-size:17px}
.nkc .nvm{position:absolute;right:-20px;top:-16px;font-size:128px;color:#ffb454;opacity:.075;pointer-events:none;text-decoration:none;line-height:1}
.nkc:hover{box-shadow:inset 0 0 0 1px #8c6a34}.nkc.velky:hover{box-shadow:inset 0 0 0 1px var(--zar),inset 3px 0 0 var(--zar),0 0 30px #ff9a3c2e}.nkc.on{box-shadow:inset 0 0 0 1.5px var(--zar),0 0 28px #ffb45430}.nkc.velky.on{box-shadow:inset 0 0 0 1.5px var(--zar),inset 4px 0 0 var(--zar),0 0 36px #ffb4544a}.nkc.pod{box-shadow:inset 0 0 0 1.5px var(--zar2)}
.nkc .ndl{padding:0 12px 11px;display:grid;gap:8px}.nkc.velky .ndl{padding:0 13px 12px}.nkc .ndl p{margin:0;font:17px/1.22 'PT Sans Narrow';color:var(--t2)}.nkc .nvz{display:flex;gap:6px;align-items:center;font:14px 'PT Mono';color:var(--t3)}.nkc .nvz span{display:grid;place-items:center;width:38px;height:38px;border-radius:3px;background:#0b0a08cc;box-shadow:inset 0 0 0 1px var(--l2);font-size:23px;color:var(--zar2);cursor:help}.nkc .nvz .im{width:34px;height:34px}.nkc .nhl .nvz span{width:28px;height:28px;font-size:18px}.nkc .nhl .nvz .im{width:26px;height:26px}
.nkc .nob{display:flex;flex-wrap:wrap;gap:7px 16px}.nkc .nob .nvz{flex-wrap:wrap}.nvz em,.cht em{font:400 16px 'PT Sans Narrow';color:var(--t2);margin-right:1px}.nkc .nvz .chc{width:auto;display:flex;align-items:center;gap:6px;padding:0 9px 0 3px;font:400 16px 'PT Sans Narrow'}.nkc .nhl .nvz .chc{width:28px;padding:0;justify-content:center}.chc{color:var(--t1)!important}.chc.z{box-shadow:inset 0 0 0 1.5px #a5482e!important}.chc.d{box-shadow:inset 0 0 0 1.5px #6f8a45!important}.nkc .chc b,.cesp .chc b{font:400 16px 'Russo One';text-shadow:none}.nvz em.nza{margin:0 -3px 0 -1px;font-size:15px}.nkc .chc.z b,.cesp .chc.z b{color:var(--zle)}.nkc .chc.d b,.cesp .chc.d b{color:var(--dobre)}.nsi{width:0;height:0;border:5px solid transparent;border-left:7px solid var(--t3);margin:0 -4px 0 1px}
.nkc .npo{display:flex;gap:8px;align-items:center;color:var(--t1)}.nkc .npo svg{font-size:19px;color:var(--t3)}.nkc .nbt{display:flex;gap:8px}.nkc .nbt .bt{flex:1;min-height:40px}.nkc .nbt .tb{min-height:40px;padding:5px 12px}.nkc .nbt .tb.on{color:var(--zle);background:linear-gradient(#3a150c,#24100a);box-shadow:inset 0 0 0 1px #a5482e}.nkc .bt.vola,.cesp .bt.vola{animation:nvola 2.2s ease-in-out infinite}@keyframes nvola{50%{box-shadow:inset 0 0 0 1px #ffc56b,inset 0 1px 0 #ffe0a044,0 0 34px #ffb45470}}
.nkc .ncim{display:inline-block;vertical-align:-3px;margin-right:5px;font-size:17px;line-height:1;color:var(--t3)}.nkc .ncim.z{color:var(--zle)}
.nkc.nez{height:48px;background:#0a0908d9;box-shadow:inset 0 0 0 1px #2a261d;animation:none}.nkc.nez .sum{position:absolute;inset:0;width:auto;height:auto;opacity:.1}.nkc.nez:hover .sum{opacity:.2}.nkc.nez.on .sum{opacity:.3}.nkc.nez i:last-child{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);color:#6d6047;font-size:21px;display:grid}
.nti{display:flex;gap:12px;align-items:center;padding:10px 12px;font:17px/1.25 'PT Sans Narrow';color:var(--t3)}.nti svg{font-size:24px;flex:none}
.ndo{flex:none;display:flex;gap:9px;align-items:stretch}.nmo{flex:1;display:grid;grid-template-columns:34px 1fr auto;gap:0 9px;align-items:center;padding:7px 12px 7px 8px;border-radius:4px;background:linear-gradient(90deg,#1b0e0aee,#0f0b0ae0);box-shadow:inset 0 0 0 1px #4b261b;color:#c98a72;text-align:left;transition:box-shadow .18s}.nmo:hover,.nmo.on{box-shadow:inset 0 0 0 1px #c25a3a}.nmo svg{font-size:24px;justify-self:center}.nmo b{font:400 15px 'Russo One';letter-spacing:.14em;color:#ff9b78}.nmo small{font:14px 'PT Mono';color:#96705f}.ndo .ib{width:46px;height:46px;font-size:22px;align-self:center}.ndo .ib:disabled{opacity:.4;cursor:default}.ndo .ib.vola{color:var(--zar2);box-shadow:0 0 0 1px var(--zar),0 0 16px #ffb45455}.ndo .ib.on{color:var(--zar2);box-shadow:0 0 0 1.5px var(--zar)}
.nkz{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:4px 2px 8px}.nkz button,.nkz i.nch{display:block;position:relative;aspect-ratio:1.6;border-radius:4px;background:linear-gradient(#36322c,#1a1815);box-shadow:inset 0 0 0 1px #565046,0 3px 7px #000a;padding:0;overflow:hidden}.nkz .nna{position:absolute;left:6%;right:6%;top:7%;height:62%;border-radius:2px;padding:4px 6px;background:linear-gradient(#efe4c4 0 70%,var(--b) 70%);color:#2a2116;font:700 14px/1.05 'PT Sans Narrow';text-align:left}.nkz .nna small{display:block;font:400 12.5px/1.1 'PT Sans Narrow';color:#5b4b33;margin-top:2px}.nkz .ncv{position:absolute;left:28%;right:28%;bottom:9%;height:24%;border-radius:20px;background:#0d0c0b;display:flex;justify-content:space-between;align-items:center;padding:0 5%}.nkz .ncv u{height:76%;aspect-ratio:1;border-radius:50%;background:conic-gradient(#e9e2cc 0 24deg,#2b2925 24deg 120deg,#e9e2cc 120deg 144deg,#2b2925 144deg 240deg,#e9e2cc 240deg 264deg,#2b2925 264deg)}.nkz button.on{box-shadow:0 0 0 2px var(--zar),0 0 18px #ffb45466}.nkz button.on .ncv u{animation:ntoc 2.6s linear infinite}@keyframes ntoc{to{transform:rotate(360deg)}}.nkz button:hover{filter:brightness(1.12)}.nkz i.nch{background:#0a0908aa;box-shadow:inset 0 0 0 1px #2a261d}
.npv{position:absolute;left:0;right:0;z-index:3;text-align:center;pointer-events:none;transition:opacity .9s}.npv .rec{margin:0 auto;max-width:980px;font:400 41px/1.25 'PT Sans Narrow';color:#ffe9c2;text-shadow:0 0 30px #ff9a3c80}
.mp.prv .ttl,.mp.prv .mpt,.mp.prv .x,.mp.prv .mdk{opacity:0;pointer-events:none;transition:none}.mp .mpt,.mp .x,.mp .mdk{transition:opacity 1.2s,left .7s cubic-bezier(.6,0,.2,1)}.mp.prv .nas:before{opacity:0}.nas:before{transition:opacity 1.4s}.mp.prv .nas .nka,.mp.prv .nas .ndo,.mp.prv .nas .nsl{opacity:0;pointer-events:none}.nas .nka,.nas .ndo,.nas .nsl{transition:opacity .8s .8s}.mp.prv{cursor:none}
@media(max-height:520px){.nas{overflow:hidden auto;scrollbar-width:none}.nas .nka{flex:none;max-height:200px}}
`;

export interface Naslouch {
  /** Vypne všechno, co zní, a uklidí po sobě. */ konec(): void;
  klavesa(k: string, ev: KeyboardEvent): boolean;
  /** Esc: zavře zásuvku nebo přeskočí první večer. */ zpet(): boolean;
  /** Hraje se první večer: mapa kolem ještě není. */ readonly scena: boolean;
  /** Místo, ze kterého volá naladěný hlas, jakmile je na mapě. */ readonly kde: string | null;
  /** Hráč si něco vzal s sebou: karty se přepíšou. */ karty(): void;
}
const spi = (ms: number) => new Promise<void>(d => setTimeout(d, ms));
/** Kdo ještě nikdy nevyrazil, tomu tlačítko na cestu dýchá, dokud ho nezkusí. */
export const poprve = () => (S.stats.km ? '' : 'vola');
/** Zrnění místo slov, která neprošla; vyrobí se jednou. */
let zrno = '';
const zrneni = () => {
  if (zrno) return zrno;
  const c = document.createElement('canvas'),
    x = c.getContext('2d')!;
  c.width = 96;
  c.height = 24;
  const D = x.createImageData(96, 24);
  for (let i = 0; i < D.data.length; i += 4) {
    const v = Math.random();
    D.data[i] = 255;
    D.data[i + 1] = 206;
    D.data[i + 2] = 140;
    D.data[i + 3] = v > 0.52 ? v * 255 : 0;
  }
  x.putImageData(D, 0, 0);
  return (zrno = `url(${c.toDataURL()})`);
};
/** Kde hráč nechal jehlu, tam ji příště najde. */
let poloha = 50;
/** Když jehla stojí, odkud vyjede první večer: aspoň kus stupnice před hlasem. */
const ODKUD = (x: number) => (x > 46 ? x - 40 : x + 40);

export function naslouch(M: MapaS, prvni: boolean): Naslouch {
  const { ui, e, wm, vr } = M,
    G = ui.G,
    n = el(
      '<div class="nas"><div class="npr"><div class="nlz"></div></div><div class="nsl"></div><div class="nka"></div><div class="ndo"></div></div>'
    ),
    q = (s: string) => n.querySelector(s) as HTMLElement,
    P = pristroj(),
    [svetlo, prE, slE, kaE, doE] = ['.nlz', '.npr', '.nsl', '.nka', '.ndo'].map(q);
  n.style.setProperty('--sum', zrneni());
  prE.append(P.c);
  if (prvni) {
    e.classList.add('prv');
    // sloupec už svítí, po scéně se nesmí rozsvěcet podruhé
    n.style.animation = 'none';
  }
  e.append(n);

  // ——— co přijímač zrovna dělá ———
  const mam = () => prijimac(G) || prvni;
  // večer mohl nastat, zrovna když hráč otevíral okno; bez přijímače se neozve nikdo
  if (mam()) vecerHlasu();
  let zap = false,
    /** jehla: kde je, jak rychle jede a kam ji hráč nebo hledání táhne */ x = poloha,
    v = 0,
    chce = poloha,
    /** hledání samo: cíl, rychlost a komu dát vědět */ auto: { x: number; v: number; hotovo: (ok: boolean) => void } | null = null,
    /** držená šipka a jak dlouho */ drz = 0,
    drzT = 0,
    stoj = 0,
    zhav = 0,
    svit = 0,
    sum = 0,
    sig = 0,
    hlas = 0,
    /** co je naladěné a jak dlouho na tom jehla stojí */ chyceno: Bod | null = null,
    /** bez přijímače: která karta je rozevřená */ bezR = '',
    drzi = 0,
    /** číslo hledání; zásah hráče ho zvýší a tím hledání skončí */ beh = 0,
    /** hráč si mapou hýbe sám, tak mu ji přijímač nebere z ruky */ rukama = false,
    kazety = false,
    scena = prvni,
    zive = true;
  const Zn: Vzhled = { x, zhav: 0, svit: 0, sig: 0, sum: 0, hlas: 0, zap: false, zn: [], tuseni: [], moskva: 0 };

  // ——— slova: chodí jedno po druhém, co neprošlo šumem, to jen zrní ———
  let rec: { W: string[]; i: number; t: number; kam: HTMLElement; tempo: number; dal: (() => void)[] } | null = null;
  const mluv = (t: string, kam: HTMLElement, tempo = 1) => {
      kam.innerHTML = '<p class="rec"></p>';
      // z hlasu, který neprojde vůbec, je slyšet aspoň to, že mluví
      rec = { W: t === '…' ? ['…', '…', '…', '…'] : t.split(' '), i: 0, t: 0.35 * tempo, kam: kam.firstElementChild as HTMLElement, tempo, dal: [] };
    },
    domluvil = () => new Promise<void>(d => (rec ? rec.dal.push(d) : d())),
    slovo = (dt: number) => {
      if (!rec || (rec.t -= dt) > 0) return;
      const w = rec.W[rec.i++];
      if (w === undefined) {
        const D = rec.dal;
        rec = null;
        return D.forEach(f => f());
      }
      const s = document.createElement(w === '…' ? 'i' : 'span');
      if (w === '…') {
        s.className = 'sum';
        s.style.width = (1.5 + R() * 1.7).toFixed(2) + 'em';
        hlas = 0.25;
      } else {
        s.textContent = w;
        hlas = 1;
      }
      rec.kam.append(s, ' ');
      rec.t = (0.13 + 0.037 * w.length + (/[.!?…]$/.test(w) ? 0.42 : /,$/.test(w) ? 0.2 : 0)) * rec.tempo;
    };

  // ——— řádek pod přijímačem ———
  const hlaska = (i: string, t: string) => {
    rec = null;
    slE.innerHTML = `<p class="hk">${ic(i)}<span>${t}</span></p>`;
  };
  const ticho = () => {
    rec = null;
    if (!mam()) hlaska('radio', 'Přijímač zůstal doma. Na cesty je malé rádio, dá se sestavit na ponku.');
    else slE.innerHTML = '';
  };

  // ——— karty ———
  /** Odměna: co hráč z cesty má. zadarmo = nikdo za to nic nechce, a to se musí říct, ať to nevypadá jako úkol něco dovézt. */
  const vez = (h: HlasS, w: NonNullable<ReturnType<typeof vel>>, kolik = 9, cele = false) => {
      const jasne = !!h.st && presne(h),
        N = cele ? naOdmenu(h) : [];
      return w.vez
        .slice(0, kolik)
        .map(i => {
          const c = jasne ? nejlip(w, i) : null,
            v = c?.v,
            // z ruky do ruky se to dává lidem, jinak to spolkne práce
            za = v && zRukyJde(v) ? 'chtějí za to' : 'spotřebuje se',
            R: [string, string][] = [
              ...(v?.da || []).map(([q, n]) => [za, `${n}× ${ITEMS[q].cs.toLowerCase()}`] as [string, string]),
              ...(v?.ma ? [['měj s sebou', v.ma.map(q => ITEMS[q].cs.toLowerCase()).join(' nebo ')] as [string, string]] : []),
              ...(v?.jid ? [[za, `${v.jid}× jídlo`] as [string, string]] : []),
              ...(v?.rub ? [['stojí to', `${cz(v.rub)} ₽`] as [string, string]] : []),
              ...(v?.strel ? [['chce to', 'nabitou zbraň'] as [string, string]] : []),
              ...(v?.um ? [['chce to', SCH[v.um]?.cs || v.um] as [string, string]] : []),
              ...(v?.dov ? [['chce to', `${DOVCS[v.dov[0]]} ${v.dov[1]}`] as [string, string]] : []),
              ...(v?.a ? [['chce to', `${ATTR[v.a[0]][0]} ${v.a[1]}`] as [string, string]] : [])
            ],
            q = N.find(x => x.i === i),
            // kdo zve a nabízí, ten slibuje: jestli mluví pravdu, to se pozná až z toho, jak to říká
            slib = w.d === 'nabidka' || w.d === 'past',
            jisto = c && !c.jiste && w.d !== 'past' ? 'Jisté to není, záleží, jak to tam dopadne.' : '';
          if (i[0] === '@') {
            const [k, t] = i.slice(1).split(':');
            // jestli tam někdo je, to rádio neví: pozná se to z toho, jak to zní, a na místě
            if (t.startsWith('možná'))
              return `<span ${T(t[0].toUpperCase() + t.slice(1), 'Jisté to není. Poznáš to, až tam budeš.')}>${ic(k)}</span>`;
            return `<span ${T(
              t[0].toUpperCase() + t.slice(1),
              slib ? 'Tohle ti slibují.' : R.length ? 'Tohle za to dostaneš.' : c ? 'Tvoje odměna. Nic tam nosit nemusíš.' : 'Tvoje odměna.',
              R,
              jisto
            )}>${ic(k)}</span>${q ? `<em class="nza">za</em>${chtejiHtml(q.L, false, t[0].toUpperCase() + t.slice(1) + ' chce')}` : ''}`;
          }
          // „lepší“ jen tehdy, když je to jisté: z hromady může přijít i horší, než jaký hráč má
          const mam = ITEMS[i].slot ? mamQ(i) : -1,
            zar = c ? zarucQ(c.v, i, mam) : -1,
            lepsi = mam >= 0 && zar > mam ? ', a lepší, než máš' : '';
          if (mam >= 0) R.push(['ten tvůj', QN[mam]], ...(lepsi ? [['tenhle aspoň', QN[zar]] as [string, string]] : []));
          return `<span ${ITEMS[i].slot ? `data-co="${i}"` : ''} ${T(
            ITEMS[i].cs,
            slib
              ? `Tohle ti slibují${lepsi}.`
              : `Tohle si odtud můžeš odnést${lepsi}.${c && !R.some(r => !/^ten/.test(r[0])) ? ' Nic tam nosit nemusíš.' : ''}`,
            R,
            jisto
          )}>${im(i)}</span>${q ? `<em class="nza">za</em>${chtejiHtml(q.L, false, ITEMS[i].cs + ' chce')}` : ''}`;
        })
        .join('');
    },
    carky = (s: number) => {
      const k = s < 0.08 ? 0 : Math.ceil(clamp(s) * 4 - 0.01);
      return `<div class="nsg" ${T('Signál', k > 3 ? 'Slyšíš každé slovo.' : k > 1 ? 'Některá slova sežere šum. V noci to bývá lepší.' : 'Skoro nic. V noci nebo blíž to půjde líp.')}>${[
        1, 2, 3, 4
      ]
        .map(i => `<i class="${i <= k ? 'on' : ''}" style="height:${3 + i * 3}px"></i>`)
        .join('')}</div>`;
    },
    karta = (h: HlasS) => {
      const w = vel(h.id)!,
        na = (chyceno?.id || bezR) === h.id;
      if (!h.st)
        return `<button class="nkc nez ${na ? 'on' : ''}" data-h="${h.id}" ${T('Někdo tam je', 'Klikni, nebo k němu dolaď jehlu.')}><i class="sum"></i><i>${ic('rozhlas')}</i></button>`;
      const s = slovoH(h),
        k = kruh(h),
        m = cilH(h),
        tady = jeTu(h),
        rz = souperZa(h),
        D = DRUHYH[w.d],
        km = kmCesty(S.city, m),
        pot = w.trasa && !tady ? potkani(w) : null,
        ch = tady ? [] : chteji(h),
        sem = pot?.m === S.city,
        kud = tady || sem ? null : kudyTam(pot ? pot.m : h.m),
        // malé volání má lhůtu: kdo přijede po ní, nikoho už nenajde
        pozde = !!w.maly && !tady && Math.floor(S.t / 1440 + dnyH(h)) + 1 > h.do,
        cas = tady
          ? 'jsi tady'
          : sem
            ? pot!.pozde
              ? 'sem už nedojede'
              : 'dojede sem za ' + jak(pot!.den)
            : `<i class="ncim ${kud!.malo ? 'z' : ''}" ${T('Nejrychleji', cimTam(kud!)[1][0].toUpperCase() + cimTam(kud!)[1].slice(1) + (kud!.malo ? '. Chybí palivo.' : '.'))}>${ic(cimTam(kud!)[0])}</i>${jak(dnyH(h))} · ${k ? 'asi ' + cz(Math.round(km / 50) * 50) : cz(km)} km`;
      return `<div class="nkc ${w.maly ? (w.maly.moc ? 'moc' : '') : 'velky'} ${na ? 'on' : ''}" data-h="${h.id}">${w.maly ? '' : `<u class="nvm">${ic(w.ic)}</u>`}<div class="nhl"><i class="nik" ${T(
        D.cs[0].toUpperCase() + D.cs.slice(1),
        D.t
      )}>${ic(w.ic)}</i><b ${w.cs.length > 17 ? 'class="dl"' : ''}>${w.cs}</b>${na || !(w.vez.length || ch.length) ? carky(sigH(h)) : `<div class="nvz">${ch.length ? chtejiHtml(ch.slice(0, 1), true) + '<i class="nsi"></i>' : ''}${vez(h, w, ch.length ? 2 : 3)}</div>`}<div class="nin"><em class="slo ${s}" ${T(
        SLOVA[s].cs[0].toUpperCase() + SLOVA[s].cs.slice(1),
        SLOVA[s].t
      )}>${SLOVA[s].cs}</em><span>${cas}</span>${
        rz == null
          ? ''
          : `<span class="${kdoDriv(h) === 'ja' ? 'nj' : 'z'}" ${T(w.rival || 'Někdo jiný', { oni: 'Budou tam dřív. Kdo přijde první, bere všechno.', tesne: 'Bude to těsné. Kdo přijde první, bere všechno.', ja: 'Když vyrazíš, budeš tam dřív.' }[kdoDriv(h)!])}>${ic('stopy2')}${rz <= 0 ? 'už tam jsou' : 'jdou tam taky · ' + jak(rz)}</span>`
      }${pozde ? `<span class="z" ${T('Nestihneš to', 'Než dojedeš, přestane volat a nikdo tam nebude. Chce to rychlejší vůz.')}>${ic('clock')}nestihneš</span>` : ''}${h.ver === 0 && !na ? `<span class="nj" ${T('Nevěříš mu', ozbrojen() ? 'Přijdeš se zbraní v ruce.' : 'Budeš si držet odstup.')}>${ic('gun')}</span>` : ''}${h.vi ? `<span class="nci" ${T('Číslo', 'Bude se hodit u dveří. Co chybí, uslyšíš blíž nebo v noci.')}>${h.vi}</span>` : ''}</div></div>${
        na
          ? `<div class="ndl"><p>${k && w.d !== 'pisnicka' ? 'Odkud přesně, to půjde poznat blíž, nebo v noci.' : w.t}</p>${
              pot
                ? `<p class="npo">${ic('train')}${pot.pozde ? 'Takhle ho nedoženeš. Chce to rychlejší vůz' : `Potkáš ho: ${misto(pot.m)?.cs}, ${pot.den < 0.09 ? 'hned' : 'za ' + jak(pot.den)}`}</p>`
                : ''
            }${
              ch.length || w.vez.length
                ? `<div class="nob">${ch.length ? `<div class="nvz"><em>chtějí</em>${chtejiHtml(ch)}${veDvou(ch) ? `<span class="z" ${T('Ve dvou vozech', 'Pojedeš jen jedním. Přelož všechno do něj.')}>${ic('truck')}ve dvou autech</span>` : ''}</div>` : ''}${
                    w.vez.length ? `<div class="nvz"><em>odměna</em>${vez(h, w, 9, true)}</div>` : ''
                  }</div>`
                : ''
            }<div class="nbt">${
              k || tady ? '' : `<button class="bt s g ${poprve()}" data-jet="${m}">${ic('map')}Cesta tam</button>`
            }<button class="tb ${h.ver === 0 ? 'on' : ''}" data-ver="${h.id}" ${tady ? 'aria-disabled="true" style="opacity:.45"' : ''} ${T(
              'Nevěřím tomu',
              tady
                ? `Tohle se rozhoduje před cestou. ${h.ver === 0 ? (ozbrojen() ? 'Máš zbraň v ruce.' : 'Držíš si odstup.') : 'Teď už o tobě vědí.'}`
                : `${ozbrojen() ? 'Přijdeš se zbraní v ruce' : 'Budeš si držet odstup'}. Past tě nezaskočí, ale kdo volal doopravdy, ten ti uvěří hůř a poděkuje míň.`
            )}>${ic('gun')}Nevěřím</button></div></div>`
          : ''
      }</div>`;
    },
    /** Kdy se zase může někdo ozvat. */ kdy = () => {
      const t = Math.min(...hl().dal) - S.t;
      return t < 60
        ? 'co nevidět'
        : Math.floor((S.t + t) / 1440) === Math.floor(S.t / 1440)
          ? 'dneska večer'
          : t < 2880
            ? 'zítra večer'
            : 'za pár dní';
    },
    kresliKarty = () => {
      if (kazety) {
        kresliKazety();
        return kresliSpodek();
      }
      const L = [...hl().L].filter(h => vel(h.id)).sort((a, b) => a.sl - b.sl);
      // co už na obrazovce je, to se znovu nepřilétá
      const byly = new Set([...kaE.querySelectorAll<HTMLElement>('[data-h]:not(.nez)')].map(k => k.dataset.h));
      kaE.innerHTML = L.length ? L.map(karta).join('') : `<div class="nti">${ic('moon')}<span>Nikdo nevolá. Ozvou se ${kdy()}.</span></div>`;
      kaE.querySelectorAll<HTMLElement>('[data-h]').forEach(k => byly.has(k.dataset.h) && (k.style.animation = 'none'));
      // v malém okně se naladěná karta nesmí schovat pod okraj
      kaE.querySelector('.nkc.on')?.scrollIntoView({ block: 'nearest' });
      kresliSpodek();
    },
    /** Jde si teď poslechnout dnešní zprávy z téhle stanice? */
    zpravyJdou = (st: string) => !!st && zap && signal(G, st).s >= 0.45 && !zpravyDnes(st),
    /** Tlačítka dole platí pro naladěnou stanici, ať je nahoře rozložené cokoli. */
    kresliSpodek = () => {
      const st = chyceno?.k === 'stanice' ? chyceno.id : '',
        mluvi = odkud(),
        zp = zpravyJdou(st);
      doE.innerHTML = `<button class="nmo ${chyceno?.k === 'moskva' ? 'on' : ''}" data-mo ${T('Moskva', oMoskve())}>${ic('vysilac')}<b>МОСКВА</b><small>${
        S.city === 'moskva' ? 'tady' : cz(kmCesty(S.city, 'moskva')) + ' km'
      }</small></button><button class="ib ${zp ? 'vola' : ''}" data-zp ${zp ? '' : 'disabled'} ${T(
        'Zprávy',
        zp
          ? 'Dnešní ceny ve třech městech kraje a co se tam stalo.'
          : st && zpravyDnes(st)
            ? 'Dnešní zprávy odtud už znáš.'
            : st && zap
              ? 'Signál je moc slabý, není rozumět.'
              : 'Nejdřív nalaď některou stanici.',
        zp ? [['čas', '15 min']] : []
      )}>${ic('sound')}</button><button class="ib ${kazety ? 'on' : ''}" data-ka ${T('Kazety', 'Přibude sem každá, kterou poprvé pustíš z batohu.', [
        ['poznané', `${(S.pasky || []).filter(k => k !== 'moskva').length} ze 14`],
        // nová kazeta je do prvního puštění jen věc, tak ať hráč ví, proč ji tu nevidí
        ...(G.count('kazeta') ? [['čeká na puštění', G.count('kazeta')] as [string, number]] : [])
      ])}>${ic('nahrat')}</button>${
        // kdo má kde mluvit, ten to udělá odsud
        mluvi
          ? `<button class="ib ${tedNe(mluvi) ? '' : 'vola'}" data-vy ${T('Vysílat', tedNe(mluvi) || 'Dnes tě může slyšet celý Svaz.')}>${ic('tlampac')}</button>`
          : ''
      }`;
    },
    kresliKazety = () => {
      const hraje = audio.hraje?.co === 'kazeta' ? audio.hraje.id : '',
        pas = prehravac(G);
      // o kazetě z Moskvy se hráč dozví, až ji má
      kaE.innerHTML = `<div class="nkz">${[...NA_STUPNICI, ...((S.pasky || []).includes('moskva') ? ['moskva'] : [])]
        .map(k => {
          const s = STANICE[k];
          return (S.pasky || []).includes(k)
            ? `<button class="${hraje === k ? 'on' : ''}" style="--b:${s.b}" data-kz="${k}" ${T(s.kazeta, s.kdo, [['kraj', KRAJ[k].cs]], pas ? (hraje === k ? 'Klik: vypnout.' : 'Klik: pustit.') : 'Chce to magneťák.')}><div class="nna">${s.kazeta}<small>${s.kdo}</small></div><div class="ncv"><u></u><u></u></div></button>`
            : `<i class="nch" ${T('Chybějící kazeta', 'Leží někde v bytech nebo u lidí.', [['kraj', KRAJ[k].cs]])}></i>`;
        })
        .join('')}</div>`;
      doE.querySelector('[data-ka]')?.classList.add('on');
    };

  // ——— mapa poslouchá s ním ———
  const zamer = (P0: [number, number][], ms = 1100, o: { max?: number; min?: number } = {}) => {
      if (!rukama) wm.vejdi([bod(S.city), ...P0], ms, { max: 2.3, ...o });
    },
    kdeH = (h: HlasS): [number, number][] => {
      const k = kruh(h),
        w = vel(h.id)!;
      if (!k) return [bod(w.trasa ? rad(w, 1)[0].m : h.m), bod(cilH(h))];
      const p = bod(k.m);
      return [
        [p[0] + k.dx - k.r, p[1] + k.dz - k.r],
        [p[0] + k.dx + k.r, p[1] + k.dz + k.r]
      ];
    },
    /** Hlas na mapě: rozběhne se od něj vlna a mapa ho najde. */ ukazH = (h: HlasS, ms = 1100) => {
      vr.ladi = h.id;
      const w = vr.hlasy.find(z => z.id === h.id);
      if (w) vr.chyceno = { p: w.p, t: performance.now() };
      wm.select(mistoH(h.id));
      zamer(kdeH(h), ms);
    };

  // ——— jehla dosedla, nebo ujela ———
  const dosedlo = (b: Bod) => {
      chyceno = b;
      const s = silaBodu(G, b);
      audio.sfx('dosed', { vol: 0.5 });
      v = 0;
      if (b.k === 'hlas') {
        const h = hl().L.find(z => z.id === b.id);
        if (!h) return;
        const r = slys(G, h);
        if (r.prvni || r.mapa) G.save();
        M.obnov();
        // v prvním večeru se píše doprostřed obrazovky, ne do sloupce
        mluv(slova(h.id, s), scena && pv ? pv : slE, scena && prvni ? 1.75 : 1);
        if (!scena) ukazH(h);
      } else if (b.k === 'moskva') {
        mluv(slova2(slysMoskvu(), s), slE, 1.25);
        vr.ladi = 'moskva';
        M.pick('');
        zamer([bod('moskva')], 1500);
      } else {
        const st = STANICE[b.id],
          nova = s >= 0.45 && zachyt(G, b.id);
        rec = null;
        slE.innerHTML = `<p class="rec">${st.cs}<span class="kh">${khz(b.x)} kHz</span>${nova ? '<span class="kh" style="color:var(--dobre)">nová stanice</span>' : s < 0.12 ? '<span class="kh">moc daleko</span>' : ''}</p>`;
      }
      if (!scena) kresliKarty();
    },
    slova2 = (t: string, s: number) =>
      s > 0.5
        ? t
        : t
            .split(' ')
            .map((w, i) => (i && (i * 7 + dayN()) % 5 > s * 9 ? '…' : w))
            .join(' '),
    pustil = () => {
      const byl = chyceno;
      chyceno = null;
      drzi = 0;
      vr.ladi = '';
      if (byl?.k === 'hlas') audio.vlna(null);
      if (byl?.k === 'moskva') audio.vlna(null);
      if (byl?.k === 'stanice') audio.stanice(null);
      zniK = '';
      if (scena) return;
      wm.select(null);
      ticho();
      kresliKarty();
    };

  // ——— zvuk ———
  let zniK = '',
    zvT = 0,
    nosic = false;
  const zni = (dt: number, u: ReturnType<typeof uJehly>, s: number) => {
    if ((zvT -= dt) > 0) return;
    zvT = 0.05;
    if (nosic !== audio.nosic) {
      nosic = audio.nosic;
      ztlum();
    }
    const kaz = audio.hraje?.co === 'kazeta';
    if (!zap || kaz) {
      if (zniK) (audio.vlna(null), zniK === 's' && audio.stanice(null), (zniK = ''));
      audio.eter(false);
      return;
    }
    audio.eter(true, { x, v: zhav * (0.12 + 0.88 * sum) });
    if (!u || u.p < 0.12 || ((auto || scena) && u.b.id !== cilA)) {
      if (zniK) {
        audio.vlna(null);
        if (zniK === 's') audio.stanice(null);
        zniK = '';
      }
      return;
    }
    if (u.b.k === 'stanice') {
      // stanice naskočí, až když se u ní jehla zdrží; při přejíždění jen šumí
      if (Math.abs(v) > 5 && audio.hraje?.id !== u.b.id) return;
      if (zniK === 'v') audio.vlna(null);
      audio.stanice(u.b.id, s * u.p);
      zniK = 's';
    } else {
      if (zniK === 's') audio.stanice(null);
      const w = u.b.k === 'hlas' ? vel(u.b.id) : null;
      audio.vlna(w ? vlnaD(w) : { id: 'moskva', d: 'moskva', kraj: 'moskva' }, { radio: true, sig: s * u.p, v: 0.35 + 0.65 * u.p });
      zniK = 'v';
    }
  };
  let cilA = '';

  // ——— každý snímek ———
  let t0 = performance.now(),
    raf = 0,
    bodyT = 0,
    body: Bod[] = stupnice();
  const tik = (now: number) => {
    if (!zive) return;
    raf = requestAnimationFrame(tik);
    const dt = Math.min(0.05, (now - t0) / 1000);
    t0 = now;
    if ((bodyT -= dt) < 0) {
      bodyT = 0.5;
      body = stupnice();
      Zn.zn = hl()
        .L.filter(h => h.st)
        .map(h => ({ x: h.x, b: barvaH(SLOVA[slovoH(h)].k), on: chyceno?.id === h.id }));
      Zn.tuseni = hl()
        .L.filter(h => !h.st)
        .map(h => h.x);
    }
    // elektronky se žhaví pomalu, stupnice se rozsvítí za nimi
    zhav += ((zap ? 1 : 0) - zhav) * (1 - Math.exp(-dt / (scena ? 1.15 : 0.32)));
    const cs = zap ? clamp((zhav - 0.42) / 0.5) : 0;
    svit += (cs - svit) * (1 - Math.exp(-dt / 0.12));
    // kam jehla má
    if (auto) {
      const d = auto.x - chce,
        k = auto.v * clamp(Math.abs(d) / 5, 0.16, 1) * dt;
      chce = Math.abs(d) <= k ? auto.x : chce + Math.sign(d) * k;
    } else if (drz && zap && (drzT += dt) > 0) {
      if (stoj > 0) stoj -= dt;
      // na každé stanici a na každém hlasu jehla na okamžik zadrhne
      else if (posun(drz * dt * Math.min(20, 6 + drzT * 7))) stoj = 0.34;
    }
    const nej = body.reduce((a, b) => (Math.abs(b.x - chce) < Math.abs(a.x - chce) ? b : a)),
      dn = nej.x - chce,
      cil = !auto && Math.abs(dn) < DOSED ? nej.x - dn * 0.12 : chce;
    v += ((cil - x) * 190 - v * 19) * dt;
    x = clamp(x + v * dt, -0.6, 100.6);
    // co je u jehly a jak čistě
    const u = zap && zhav > 0.35 ? uJehly(x, body) : null,
      s = u ? silaBodu(G, u.b) : 0,
      kaz = audio.hraje?.co === 'kazeta',
      cs2 = u && !kaz ? s * u.p : 0;
    sum += ((zap && !kaz ? 1 - 0.93 * cs2 : 0) - sum) * (1 - Math.exp(-dt / 0.16));
    sig += (cs2 - sig) * (1 - Math.exp(-dt / 0.13));
    hlas *= Math.exp(-dt * 4.2);
    // když hledá samo, projíždí kolem ostatních; první večer se nesmí chytit ničeho, co zrovna leží pod stojící jehlou
    if (u && u.p > 0.86 && Math.abs(v) < 3 && ((!auto && !scena) || u.b.id === cilA)) {
      drzi += dt;
      if (chyceno?.id !== u.b.id && drzi > 0.22 && !kaz) {
        if (chyceno) pustil();
        dosedlo(u.b);
        if (auto) {
          const f = auto.hotovo;
          auto = null;
          f(true);
        }
      }
    } else {
      drzi = 0;
      if (chyceno && (!u || u.b.id !== chyceno.id || u.p < 0.55)) pustil();
    }
    slovo(dt);
    zni(dt, u, s);
    Zn.x = x;
    Zn.zhav = zhav;
    Zn.svit = svit;
    Zn.sum = sum;
    Zn.sig = clamp(sig + (1 - s) * sig * 0.12 * Math.sin(now / 37) + (u ? 0 : 0.05 * Math.sin(now / 190)));
    Zn.hlas = hlas;
    Zn.zap = zap;
    Zn.moskva += ((chyceno?.k === 'moskva' ? 1 : 0) - Zn.moskva) * (1 - Math.exp(-dt * 3));
    P.kresli(Zn, now);
    svetlo.style.opacity = (svit * (0.86 + 0.14 * hlas)).toFixed(3);
    if (P.c.style.cursor !== ruka) P.c.style.cursor = ruka;
  };

  // ——— hledání ———
  const konecHledani = () => {
      beh++;
      const a = auto;
      auto = null;
      cilA = '';
      a?.hotovo(false);
    },
    najed = (b: Bod, r: number) =>
      new Promise<boolean>(d => {
        auto?.hotovo(false);
        cilA = b.id;
        chce = x;
        auto = { x: b.x, v: r, hotovo: d };
        if (chyceno?.id === b.id) ((auto = null), d(true));
      }),
    /** Dokud hráč drží myš na kartách, jehla čeká, až si je prohlédne. Zapomenutá myš ji ale nezastaví. */ ctu = async (ja: number) => {
      for (let i = 0; i < 50 && zive && beh === ja && kaE.matches(':hover'); i++) await spi(300);
    },
    bodH = (id: string) => stupnice().find(b => b.id === id || b.id === 'vys_' + id),
    zapni = (on = true) => {
      if (on === zap) return true;
      if (on && !mam()) {
        audio.sfx('locked', { vol: 0.4 });
        ticho();
        return false;
      }
      if (on && tichyDum(G)) {
        audio.sfx('locked', { vol: 0.4 });
        hlaska('quiet', 'V tomhle domě se musí mlčet. Rádio by tě prozradilo.');
        return false;
      }
      zap = on;
      audio.sfx('ui_packa', { vol: 0.6 });
      if (on) {
        audio.sfx('elektronky', { vol: 0.5 });
        // úkol je splněný, jakmile rádio cvakne; do scény prvního večera se ale nic nehlásí
        S.stats.zapRadio = 1;
        if (!scena) G.checkGoals();
      } else {
        konecHledani();
        if (chyceno) pustil();
        audio.eter(false);
      }
      ztlum();
      return true;
    },
    /** Hudba mlčí, dokud je slyšet éter; pustí se, až stanice nebo kazeta opravdu hraje. */ ztlum = () =>
      audio.ztis(zap && !audio.nosic ? 0 : 1, zap ? 0 : 0.1),
    /** Klik na kartu, na hlas v mapě nebo na jméno na stupnici. */ vyber = (id: string) => {
      const b = bodH(id);
      if (!b) return;
      id = b.id;
      konecHledani();
      rukama = false;
      if (audio.hraje?.co === 'kazeta') audio.kazeta(null);
      if (!zap && !zapni()) {
        // bez přijímače se aspoň ukáže, co už hráč ví
        const h = hl().L.find(z => z.id === id);
        if (h?.st) {
          bezR = bezR === h.id ? '' : h.id;
          kresliKarty();
          ukazH(h);
        }
        return;
      }
      if (chyceno?.id === id) {
        const h = hl().L.find(z => z.id === id);
        return h ? ukazH(h, 900) : undefined;
      }
      void najed(b, 60);
    },
    hledej = async () => {
      const ja = ++beh,
        dal = () => zive && beh === ja;
      await spi(620);
      let kolik = 0;
      for (;;) {
        if (!dal()) return;
        const h = hl()
          .L.filter(z => !z.st)
          .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        if (!h) break;
        if (!(await najed({ k: 'hlas', id: h.id, x: h.x }, 24)) || !dal()) return;
        await domluvil();
        await spi(1900);
        await ctu(ja);
        kolik++;
      }
      // nakonec všechny hlasy najednou, ať se dá vybírat
      if (dal() && kolik > 1) zamer(hl().L.flatMap(kdeH), 1500);
    };

  // ——— ovládání ———
  /** Posune jehlu klávesou. Přes hlas ani stanici nepřeskočí, zastaví se na ní. */
  const posun = (d: number) => {
    const p = Math.abs(chce - x) > 4 ? x : chce,
      b = body.find(b => (b.x - p) * d > 0.02 * Math.abs(d) && Math.abs(b.x - p) < Math.abs(d));
    chce = b ? b.x : clamp(p + d, 0, 100);
    return !!b;
  };
  let tah: '' | 'sklo' | 'knof' = '',
    uhel = 0,
    ruka = 'default';
  const kdeMys = (ev: PointerEvent | WheelEvent): [number, number] => {
      const r = P.c.getBoundingClientRect();
      return [((ev.clientX - r.left) / r.width) * PW, ((ev.clientY - r.top) / r.height) * PH];
    },
    v0 = (a: number, b: number, [p, r, s, t]: readonly [number, number, number, number]) => a >= p && b >= r && a <= p + s && b <= r + t,
    naSkle = (a: number, b: number) => v0(a, b, SKLO),
    naKnof = (a: number, b: number) => Math.hypot(a - KNOF[0], b - KNOF[1]) < KNOF[2] + 5,
    naPacce = (a: number, b: number) => v0(a, b, PACKA),
    /** Jméno města na skle, na které hráč míří. */ jmeno = (a: number, b: number) => {
      if (Math.abs(naPx(MOSKVA_X) - a) < 36 && b > SKLO[1] + 64 && b < SKLO[1] + 84) return 'moskva';
      const r = Math.floor((b - SKLO[1] - 6) / 14.2);
      if (r < 0 || r > 3) return '';
      return NA_STUPNICI.find((k, i) => i % 4 === r && Math.abs(naPx(STANICE[k].x) - a) < 36) || '';
    },
    zasah = () => {
      if (scena) return void preskoc();
      konecHledani();
      if (audio.hraje?.co === 'kazeta') audio.kazeta(null);
      ztlum();
    },
    dolu = (ev: PointerEvent) => {
      ev.stopPropagation();
      if (scena) return void preskoc();
      const [a, b] = kdeMys(ev);
      if (naPacce(a, b)) return void zapni(!zap);
      if (!naSkle(a, b) && !naKnof(a, b)) return;
      if (!zap && !zapni()) return;
      const j = naSkle(a, b) ? jmeno(a, b) : '';
      if (j) return vyber(j);
      zasah();
      tah = naKnof(a, b) ? 'knof' : 'sklo';
      uhel = Math.atan2(b - KNOF[1], a - KNOF[0]);
      if (tah === 'sklo') chce = zPx(a);
      else chce = x;
    },
    hni = (ev: PointerEvent) => {
      if (!zive) return;
      const [a, b] = kdeMys(ev);
      if (tah === 'sklo') chce = zPx(a);
      else if (tah === 'knof') {
        const u = Math.atan2(b - KNOF[1], a - KNOF[0]);
        chce = clamp(chce + Math.atan2(Math.sin(u - uhel), Math.cos(u - uhel)) * 3.1, 0, 100);
        uhel = u;
      }
      if (ev.target !== P.c || scena) return;
      ruka = tah
        ? 'grabbing'
        : naKnof(a, b)
          ? 'grab'
          : naPacce(a, b)
            ? 'pointer'
            : naSkle(a, b)
              ? jmeno(a, b)
                ? 'pointer'
                : 'ew-resize'
              : 'default';
      cedulka(a, b);
    },
    nahoru = () => {
      tah = '';
    },
    ven = () => ui.tip?.say(null),
    cedulka = (a: number, b: number) => {
      if (tah) return ven();
      const j = naSkle(a, b) ? jmeno(a, b) : '';
      if (j === 'moskva') return ui.tip?.say({ ic: ic('vysilac'), h: 'Moskva', p: oMoskve(), d: 'Klik: naladit.' } as any);
      if (j) {
        const s = signal(G, j).s;
        return ui.tip?.say({
          ic: ic('radio'),
          h: STANICE[j].cs,
          s: KRAJ[j].cs,
          r: [['signál', s > 0.7 ? 'čistý' : s > 0.44 ? 'slabší' : s > 0.12 ? 'špatný' : 'žádný', s > 0.44 ? 1 : -1]],
          d: 'Klik: naladit.'
        } as any);
      }
      if (naPacce(a, b)) return ui.tip?.say({ h: zap ? 'Vypnout' : 'Zapnout' } as any);
      if (Math.hypot(a - OKO[0], b - OKO[1]) < OKO[2] + 6) return ui.tip?.say({ h: 'Magické oko', p: 'Čím užší stín, tím čistší hlas.' } as any);
      if (naKnof(a, b)) return ui.tip?.say({ h: 'Ladění', p: 'Táhni, toč kolečkem, nebo drž šipky.' } as any);
      ven();
    },
    kolecko = (ev: WheelEvent) => {
      ev.preventDefault();
      ev.stopPropagation();
      if (scena || (!zap && !zapni())) return;
      zasah();
      chce = clamp((Math.abs(chce - x) > 4 ? x : chce) + clamp(ev.deltaY || ev.deltaX, -70, 70) * 0.0075, 0, 100);
    },
    pustKl = (ev: KeyboardEvent) => {
      if (ev.key === 'ArrowLeft' || ev.key === 'ArrowRight') drz = drzT = 0;
    },
    rozmazat = () => (drz = drzT = 0),
    rozmer = () => {
      P.jemnost(Math.min(4.5, (devicePixelRatio || 1) * U.k * (scena ? SKALA : 1)));
      if (!scena) return;
      prE.style.transition = 'none';
      doprostred();
    },
    mapouHne = (ev: Event) => {
      if (!scena) rukama = true;
      else if (ev.type === 'pointerdown') preskoc();
    };
  P.c.addEventListener('pointerdown', dolu);
  P.c.addEventListener('pointerleave', ven);
  P.c.addEventListener('wheel', kolecko, { passive: false });
  const hst = e.querySelector('.hst') as HTMLElement;
  hst.addEventListener('pointerdown', mapouHne);
  hst.addEventListener('wheel', mapouHne, { passive: true });
  addEventListener('pointermove', hni);
  addEventListener('pointerup', nahoru);
  addEventListener('keyup', pustKl);
  addEventListener('blur', rozmazat);
  addEventListener('resize', rozmer);
  n.addEventListener('click', ev => {
    ev.stopPropagation();
    if (scena) return void preskoc();
    const f = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null;
    let b = f('[data-jet]');
    if (b) {
      // rozhodl se: jehla ho nesmí hned zase odtáhnout jinam
      konecHledani();
      audio.sfx('paper');
      return M.pick(b.dataset.jet!);
    }
    if ((b = f('[data-ver]'))) {
      const h = hl().L.find(z => z.id === b!.dataset.ver);
      if (!h) return;
      // na místě už je rozhodnuto: jinak by po načtení stálo venku něco jiného
      if (jeTu(h)) return void audio.sfx('locked', { vol: 0.35 });
      if (h.ver === 0) delete h.ver;
      else h.ver = 0;
      audio.sfx(h.ver === 0 ? 'reload' : 'click', { vol: 0.5 });
      G.save();
      return kresliKarty();
    }
    if (f('[data-mo]')) {
      audio.sfx('click');
      // kdo ji slyší a klikne znovu, chce vidět cestu
      return chyceno?.k === 'moskva' ? M.pick('moskva') : vyber('moskva');
    }
    if (f('[data-vy]')) {
      audio.sfx('click');
      ui.close();
      return studio(G);
    }
    if (f('[data-ka]')) {
      kazety = !kazety;
      audio.sfx('click');
      return kresliKarty();
    }
    if ((b = f('[data-zp]'))) {
      const st = chyceno?.k === 'stanice' ? chyceno.id : '';
      if (!zpravyJdou(st)) return kresliKarty();
      mluv(zpravy(G, st), slE);
      M.obnov();
      M.pick('');
      if (!rukama) wm.vejdi(MESTA(st), 1100, { max: 0.8 });
      return kresliKarty();
    }
    if ((b = f('[data-kz]'))) {
      const k = b.dataset.kz!;
      if (!prehravac(G)) {
        audio.sfx('locked', { vol: 0.4 });
        return ui.toast('Chce to magneťák', 'music', -1);
      }
      audio.sfx('click');
      konecHledani();
      if (audio.hraje?.co === 'kazeta' && audio.hraje.id === k) audio.kazeta(null);
      else {
        if (chyceno) pustil();
        audio.kazeta(k, () => zive && (ztlum(), kresliKarty()));
        const s = STANICE[k];
        rec = null;
        slE.innerHTML = `<p class="rec">${s.kazeta}<span class="kh">${s.kdo}</span></p>`;
      }
      ztlum();
      return kresliKarty();
    }
    if ((b = f('[data-h]'))) {
      audio.sfx('click', { vol: 0.6 });
      vyber(b.dataset.h!);
    }
  });
  // karta pod myší se ukáže i na mapě
  let podK = '';
  n.addEventListener('pointerover', ev => {
    const id = ((ev.target as HTMLElement).closest('.nkc:not(.nez)') as HTMLElement | null)?.dataset.h || '';
    if (id === podK || scena) return;
    podK = vr.ukaz = id;
    wm.select(mistoH(id || (chyceno?.k === 'hlas' ? chyceno.id : '')));
  });
  M.nadHlasem = id => kaE.querySelectorAll<HTMLElement>('.nkc').forEach(k => k.classList.toggle('pod', !!id && k.dataset.h === id));
  M.naHlas = id => {
    if (scena) return true;
    // na hlas, který už hraje, stačí kliknout podruhé a otevře se cesta k němu
    if (chyceno?.id === id && mistoH(id)) return false;
    audio.sfx('click', { vol: 0.6 });
    vyber(id);
    return true;
  };

  // ——— první večer: celá obrazovka je tma a jeden přijímač ———
  let pv: HTMLElement | null = null,
    skoc: (() => void) | null = null;
  let zacalo = 0;
  const doprostred = (k = SKALA) => {
      const r = obr(e),
        w = PW * k,
        h = PH * k,
        a = (r.width - w) / 2,
        b = Math.max(24, (r.height - h) * 0.36);
      prE.style.transform = `translate(${(a - 12).toFixed(1)}px,${(b - 12).toFixed(1)}px) scale(${k})`;
      if (pv) pv.style.top = `${(b + h + 34).toFixed(0)}px`;
    },
    /** Tak, jak má všechno stát, když scéna skončí, ať už sama, nebo ji hráč přeskočil. */ usad = () => {
      if (!scena) return;
      scena = false;
      G.checkGoals();
      e.classList.remove('prv');
      prE.style.transition = 'transform 1.5s cubic-bezier(.6,0,.18,1)';
      prE.style.transform = 'none';
      if (pv) {
        const p = pv;
        pv = null;
        p.style.opacity = '0';
        setTimeout(() => p.remove(), 1000);
      }
      setTimeout(() => {
        if (!zive) return;
        prE.style.transition = '';
        rozmer();
      }, 1560);
      wm.svit(1, 1900);
      // doslech se rozlije od domova ven
      const od = performance.now(),
        z = vr.rust,
        lij = () => {
          if (!zive) return;
          const k = clamp((performance.now() - od) / 2800);
          vr.rust = z + (1 - z) * (1 - (1 - k) ** 2.4);
          if (k * 6 >= krok) {
            krok++;
            wm.dosah(vr.dosah());
          }
          if (k < 1) requestAnimationFrame(lij);
          else vr.ticho = false;
        };
      let krok = 0;
      lij();
      kresliKarty();
    },
    preskoc = () => performance.now() - zacalo > DRZI && skoc?.(),
    prvniVecer = async () => {
      const ja = ++beh,
        dal = () => zive && beh === ja && scena,
        h = [...hl().L].sort((a, b) => a.sl - b.sl)[0];
      pv = el('<div class="npv"></div>');
      e.append(pv);
      vr.ticho = true;
      vr.rust = 0.06;
      wm.dosah([]);
      wm.svit(0, 0);
      wm.focus(S.city, 0, 1.15);
      rozmer();
      // hráč se k přijímači pomalu naklání
      doprostred(SKALA * 0.86);
      void prE.offsetWidth;
      prE.style.transition = 'transform 15s cubic-bezier(.25,.1,.3,1)';
      doprostred();
      zacalo = performance.now();
      audio.ztis(0);
      x = chce = h ? ODKUD(h.x) : 8;
      /** přeskočení: hlas už hraje, mapa je vidět, nic se neztratí */
      skoc = () => {
        skoc = null;
        konecHledani();
        zapni();
        zhav = svit = 1;
        usad();
        if (h) {
          x = chce = h.x;
          if (chyceno?.id === h.id) {
            mluv(slova(h.id, silaBodu(G, { k: 'hlas', id: h.id, x: h.x })), slE, 0.6);
            ukazH(h, 1400);
          }
        }
      };
      await spi(1100);
      if (!dal()) return;
      zapni();
      await spi(3100);
      if (!dal()) return;
      if (h) {
        if (!(await najed({ k: 'hlas', id: h.id, x: h.x }, 8.5)) || !dal()) return;
        await domluvil();
        await spi(1500);
        if (!dal()) return;
      }
      skoc = null;
      usad();
      if (h) {
        mluvHned(slova(h.id, silaBodu(G, { k: 'hlas', id: h.id, x: h.x })));
        await spi(900);
        if (!zive || beh !== ja) return;
        ukazH(h, 2400);
        await spi(5200);
        await ctu(ja);
        if (!zive || beh !== ja) return;
        // a pak ještě někdo, komu je jedno, jak je hráč daleko
        await hledejDal(ja);
      }
    },
    /** Zbytek prvního večera: další hlasy, a když už nikdo není, Moskva. */ hledejDal = async (ja: number) => {
      const dal = () => zive && beh === ja;
      for (;;) {
        const h = hl()
          .L.filter(z => !z.st)
          .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
        if (!h) break;
        if (!(await najed({ k: 'hlas', id: h.id, x: h.x }, 13)) || !dal()) return;
        await domluvil();
        await spi(3200);
        await ctu(ja);
        if (!dal()) return;
      }
      if (!(await najed({ k: 'moskva', id: 'moskva', x: MOSKVA_X }, 11)) || !dal()) return;
      await domluvil();
      await spi(3600);
      if (!dal()) return;
      const L = hl().L.filter(z => z.st);
      if (L[0] && (await najed({ k: 'hlas', id: L[0].id, x: L[0].x }, 30)) && dal()) zamer(L.flatMap(kdeH), 1700);
    },
    mluvHned = (t: string) => {
      rec = null;
      slE.innerHTML = `<p class="rec">${t
        .split(' ')
        .map(w => (w === '…' ? '<i class="sum" style="width:2em"></i>' : `<span>${w}</span>`))
        .join(' ')}</p>`;
    };
  const MESTA = (k: string) =>
    Object.keys(S.cenik || {})
      .filter(m => misto(m)?.kraj === k)
      .map(bod);

  // ——— start ———
  rozmer();
  if (!prvni) {
    const h = audio.hraje;
    if (h?.co === 'stanice') x = chce = STANICE[h.id].x;
    kresliKarty();
    ticho();
    if (h?.co === 'kazeta') kazety = true;
    // jehla se rozjede sama; kdo má co slyšet, uslyší to
    else if (mam() && !tichyDum(G)) {
      setTimeout(() => {
        if (!zive || zap || !zapni()) return;
        if (hl().L.some(z => !z.st)) void hledej();
      }, 180);
    } else zapni();
    kresliKarty();
  } else void prvniVecer();
  raf = requestAnimationFrame(tik);

  return {
    konec() {
      zive = false;
      beh++;
      poloha = clamp(x, 0, 100);
      cancelAnimationFrame(raf);
      auto?.hotovo(false);
      rec = null;
      audio.eter(false);
      audio.vlna(null);
      // stanici, která jde čistě, si hráč nechá hrát dál; do šumu se nenechává nic
      if (audio.hraje?.co === 'stanice' && (!zap || chyceno?.k !== 'stanice' || signal(G, chyceno.id).s < 0.3)) audio.stanice(null);
      audio.ztis(1, 0.1);
      wm.svit(1, 0);
      vr.rust = 1;
      hst.removeEventListener('pointerdown', mapouHne);
      hst.removeEventListener('wheel', mapouHne);
      removeEventListener('pointermove', hni);
      removeEventListener('pointerup', nahoru);
      removeEventListener('keyup', pustKl);
      removeEventListener('blur', rozmazat);
      removeEventListener('resize', rozmer);
      ui.tip?.say(null);
      e.classList.remove('prv');
      pv?.remove();
      n.remove();
    },
    klavesa(k, ev) {
      if (scena) {
        // chůze a jiné klávesy tu nic neznamenají, přeskakuje se schválně
        if (!ev.repeat && (k === 'enter' || k === ' ')) preskoc();
        return true;
      }
      if (k === 'arrowleft' || k === 'arrowright') {
        if (ev.repeat || (!zap && !zapni())) return true;
        zasah();
        // krátké ťuknutí posune jehlu jen o kousek, držení ji po chvilce rozjede
        drz = k === 'arrowleft' ? -1 : 1;
        drzT = -0.2;
        posun(drz * 0.8);
        return true;
      }
      if (k === 'arrowup' || k === 'arrowdown') {
        const L = [
            ...hl()
              .L.filter(z => vel(z.id))
              .sort((a, b) => a.sl - b.sl)
              .map(z => z.id),
            'moskva'
          ],
          i = L.indexOf(chyceno?.id || cilA),
          d = k === 'arrowup' ? -1 : 1;
        vyber(L[i < 0 ? (d > 0 ? 0 : L.length - 1) : (i + d + L.length) % L.length]);
        return true;
      }
      if (k === 'enter' && !e.querySelector('.cesp') && chyceno && chyceno.k !== 'stanice') {
        const m = chyceno.k === 'moskva' ? 'moskva' : mistoH(chyceno.id);
        if (m && m !== S.city) {
          audio.sfx('paper');
          M.pick(m);
          return true;
        }
      }
      return false;
    },
    zpet() {
      if (scena) {
        preskoc();
        return true;
      }
      if (!kazety) return false;
      kazety = false;
      kresliKarty();
      return true;
    },
    karty: () => void kresliKarty(),
    get scena() {
      return scena;
    },
    get kde() {
      // cesta se ukáže, až když se k hlasu rozjede i mapa
      return chyceno?.k === 'hlas' && vr.ladi === chyceno.id ? mistoH(chyceno.id) : null;
    }
  };
}
