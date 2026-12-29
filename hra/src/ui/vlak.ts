// Vlak v okně: souprava, co se dá připojit, a pruh nahoře, když hráč ve vlaku je.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import type { JizdaV } from '../core/state';
import { S, stat } from '../core/state';
import { zapis } from '../game/denik';
import { audio } from '../audio/audio';
import { jeMale, misto, odVlaku } from '../data/mista';
import { TAH_NAVIC, VAG, VAGONY, type LokN, type VagonD, vykupVagonu } from '../data/vagony';
import { AUT, NEJEDE } from '../data/auta';
import { naterV, rozloz, sloz, type Ctyri } from '../data/nater';
import { cenaAuta, novaIdA } from '../game/doprava';
import * as O from '../game/obchod';
import type { Auto } from '../game/obchod';
import {
  cenaVymeny,
  doCela,
  naVlaku,
  nejdeLok,
  nejdeNastoupit,
  odpoj,
  odpojLok,
  prestavVlak,
  presun,
  pripoj,
  pripojLok,
  vagTah,
  vlakJa,
  volneLok,
  volnoVag
} from '../game/souprava';
import { dojed, kdeJede, nastup, pristi, TEMPO, zabrzdi } from '../game/jizda-vlaku';
import { DZ, jeZast, opravenaZ, zatarZ, zastM } from '../game/zastavky';
import { stojiJak } from '../game/stojan';
import { SPD } from '../game/units';
import { trva } from './cas';
import { el, ic, poKliku } from './kit';
import { T } from './rozhovor';
import { castka, sDluhem, zapl } from './platba';
import { zvenku } from '../game/vlak-pohled';
import { ROZTEC } from '../world/vagony3d';
import { delkaLoko, delkaStroje, fotoLoko, fotoStroj, fotoVagonu, VYSKA } from './vagon3d';
import { cenaZmen, htmlNater, htmlVybava, jeSlot, navrhy, posunNavrh, tunSt, TUNCSS, upNatru } from './tuning';
import { azbuka, SLOT, STUP, stupen, upV } from '../data/tuning';
import { dalsiSt, hotovoSt, jeStroj, namontuj, prevlec } from '../game/tuning';
import { zahoukej } from '../game/stojan';
import { zrusObraz } from '../game/vlak-obraz';

/** Chybí jen peníze: cena pak stojí červeně a důvod je pod myší. */
const MALO = 'málo';
/** Pod myší, jak se kus zaplatí a proč to nejde. Když překáží něco jiného, stojí to přímo na něm. */
const cenik = (cs: string, c: number, jine: boolean) => {
  const p = zapl(c);
  return jine ? '' : T(cs, p.t || 'Připojí se hned.', p.r);
};
export const VLAKCSS = `${TUNCSS}
.vgn .tabs{margin:0}.vgn .tb{min-height:38px;padding:6px 16px;font:400 15px 'Russo One'}.vgn .tb u{text-decoration:none;font:14px 'PT Mono';opacity:.75}
#vjz{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:12px;padding:8px 10px 8px 16px;border-radius:4px;font:16px 'PT Mono';color:var(--t1);white-space:nowrap;pointer-events:auto}
#vjz>.i{font-size:20px;color:var(--zar)}#vjz b{font:400 17px 'Russo One'}#vjz .pr{position:relative;width:170px;height:6px;border-radius:3px;background:#0009}#vjz .pr i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--zar)}#vjz .pr u{position:absolute;top:-6px;width:4px;height:18px;margin-left:-2px;border-radius:2px;background:var(--t1)}
#vjz .n{color:var(--zar)}#vjz .z{color:var(--zle)}#vjz .tp{display:flex;gap:3px}#vjz button{height:32px;min-width:36px;padding:0 10px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One';display:inline-flex;gap:6px;align-items:center;cursor:pointer}#vjz button:hover{color:var(--t0)}#vjz button.on{background:var(--zar);color:#1a1408}#vjz button.g{background:var(--zar);color:#1a1408}
.boj #vjz,.kino #vjz,.scena #vjz,.vevl .nb[data-a=stavba]{display:none}
.vgn{width:min(1120px,calc(var(--vw)*94));display:grid;gap:12px}.vgn .plate{margin:0;display:flex;align-items:center;gap:14px;padding-right:46px}.vgn .plate b{font-size:20px}.vgn .plate span{margin-left:auto;font:16px 'PT Mono'}
.vgn .vgs{position:relative;padding:14px 0 0;display:flex;align-items:flex-end;border-radius:4px;background:radial-gradient(90% 70% at 50% 100%,#3a3428 0,#1b1d1f 55%,#0c0f14);overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:thin}
.vgn .rad{position:relative;z-index:1;display:flex;align-items:flex-end;margin:0 auto;padding:0 14px 12px;background:linear-gradient(#5a5348 0 2px,#0000 2px) 0 100%/100% 15px no-repeat,repeating-linear-gradient(90deg,#3b2f23 0 9px,#191714 9px 24px) 0 100%/100% 13px no-repeat}.vgn .rad>*{flex:none;display:block;border:0;background:none;padding:0;margin:0}.vgn .rad img{display:block;width:100%;pointer-events:none}
.vgn .vz1{position:relative;cursor:pointer;color:var(--t1);transition:filter .15s}.vgn .vz1:hover{filter:brightness(1.25)}.vgn .vz1.je:after{content:'';position:absolute;left:3%;right:3%;bottom:-9px;height:4px;border-radius:2px;background:var(--zar)}.vgn .vz1.je{filter:brightness(1.18)}.vgn .vz1.tah{opacity:.35}.vgn .vz1.cil{box-shadow:inset 3px 0 0 var(--zar),inset -3px 0 0 var(--zar)}
.vgn .kv{display:flex;gap:18px;align-items:center;min-height:62px;padding:9px 14px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3)}.vgn .kv>div:first-child{flex:1;min-width:0}.vgn .kv b{font:400 18px 'Russo One';color:var(--t1)}.vgn .kv p{margin:2px 0 0;font:16.5px/1.2 'PT Sans Narrow';color:var(--t2)}.vgn .kv .bts{flex:none}.vgn .kv .uz{min-width:42px;padding:0 10px;justify-content:center}.vgn .nic1{text-align:center;font:18px 'PT Sans Narrow';color:var(--t2);margin:0}
.vgn .kdo{display:flex;gap:7px}.vgn .kdo button{height:34px;padding:0 14px;border:0;border-radius:3px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);font:400 14px 'Russo One';cursor:pointer}.vgn .kdo button.on{background:var(--zar);color:#1a1408}
.vgn .vz1.novy img{animation:vgnn .7s cubic-bezier(.2,.8,.3,1)}@keyframes vgnn{from{transform:translateX(-120px);opacity:0}}
.vgn .vol{align-self:stretch;margin:14px 6px 3px 2px;border:1px dashed #6d644f66!important;border-radius:3px;border-bottom:0!important;height:auto;opacity:.55}
.vgn .nab{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;max-height:max(180px,calc(var(--vh)*100 - 430px));overflow:auto;scrollbar-gutter:stable}.vgn .nb1{display:grid;grid-template-columns:172px 1fr;gap:4px 12px;align-items:center;padding:10px 12px;border:0;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);text-align:left;cursor:pointer}.vgn .nb1:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--zar)}.vgn .nb1:disabled{opacity:.55;cursor:default}
.vgn .nb1 img{width:172px;grid-row:1/4;align-self:end}.vgn .nb1 b{font:400 17px 'Russo One'}.vgn .nb1 b u{text-decoration:none;font:14px 'PT Mono';color:var(--dobre);margin-left:8px}.vgn .nb1 p{margin:0;font:16px/1.2 'PT Sans Narrow';color:var(--t2)}.vgn .nb1 i{font:15px 'PT Mono';font-style:normal;color:var(--zar)}.vgn .nb1 i.z{color:var(--zle)}
.vgn .nb1.zd{box-shadow:inset 3px 0 0 var(--dobre),inset 0 0 0 1px var(--l3)}.vgn .nb1.zd i{color:var(--dobre)}
.vgn .bts{display:flex;gap:9px;justify-content:flex-end}
@media(max-width:1000px){.vgn .nab{grid-template-columns:repeat(2,1fr)}}@media(max-width:700px){.vgn .nab{grid-template-columns:1fr}.vgn .kv{flex-wrap:wrap;gap:8px}.vgn .kv>div:first-child{flex:1 0 100%}.vgn .kv .bts{flex-wrap:wrap}}
@media(max-width:1000px){#vjz{top:calc(70px + var(--st));gap:6px;padding:5px 6px 5px 10px;font-size:14px}#vjz b{font-size:15px}#vjz .pr{width:60px}#vjz button{padding:0 8px;font-size:13px}}@media(max-width:600px){#vjz{left:8px;right:8px;top:auto;bottom:calc(152px + var(--sb));transform:none;flex-wrap:wrap;justify-content:center;white-space:normal}}
`;
/** Kde se dá vagon koupit nebo prodat. Prázdné = tady. */
const PRAZDNY = 'data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function nejdeTu(a: Auto): string {
  if (S.vlak?.j) return 'Vlak jede';
  if (a.kde !== odVlaku(S.city)) return 'Vlak stojí jinde';
  return jeMale(odVlaku(S.city)) ? 'Vagony mají jen ve městech' : '';
}
type Zal = 'vagony' | 'vybava' | 'nater';
/** Co je v pásu soupravy vybrané: vagon, lokomotiva navíc, hlavní stroj, nebo nic. */
type Vyb = { v: number } | { l: number } | 'hlavni' | null;
/** Které stroje mají v depu na prodej. Obrněný vlak a kolos se staví doma. */
const NA_PRODEJ = ['motorova', 'parni', 'vlak'];
/** @param kam která záložka se otevře; jméno místa na vlaku otevře výbavu přímo na něm */
export function vagony(ui: Ui, a: Auto, kam: Zal | string = 'vagony') {
  const G = ui.G as unknown as Hra,
    e = ui.win('vagony', '<div class="vgn"></div>').firstElementChild as HTMLElement;
  let zal: Zal = jeSlot(kam) ? 'vybava' : jeStroj(a.t) ? (kam as Zal) : 'vagony';
  const Q = tunSt(a, jeSlot(kam) ? kam : 'stroj');
  let ptam = -1,
    vyb: Vyb = null,
    /** co se nabízí k připojení */ nab: 'vag' | 'lok' = 'vag',
    /** právě připojený vagon přijede */ novy = -1,
    /** kam je pás odsunutý; −1 = ukaž čelo */ sl = -1,
    /** seznam pod pásem */ sn = 0,
    /** který vagon se zrovna táhne */ tahnu = -1;
  const mat = G.view.pm;
  const proc = (v: VagonD): string => {
    const V = a.vag || [];
    if (v.id !== 'sluzba' && !V.includes('sluzba')) return 'nejdřív služební vůz';
    if (V.filter(x => x === v.id).length >= v.max) return v.max > 1 ? `víc než ${v.max} ne` : 'už ho máš';
    if (!volnoVag(a)) return 'víc jich neutáhne';
    return !zTrati(v.id) && !zapl(v.cena).jde ? MALO : '';
  };
  /** vagon, který hráč zachránil na trati a čeká jen na připojení */
  const zTrati = (id: string) => !!S.vagNaz?.includes(id),
    /** kde se dá připojit: v depu, nebo přímo na trati */ kdePr = (id: string) =>
      zTrati(id) && jeZast(odVlaku(S.city)) && a.kde === odVlaku(S.city) && !S.vlak?.j ? '' : nejdeTu(a),
    /** služební vůz drží celou soupravu: poslední se odpojí až nakonec */ drzi = (i: number) =>
      (a.vag || []).length > 1 && a.vag![i] === 'sluzba' && a.vag!.filter(x => x === 'sluzba').length === 1,
    cenaLok = (t: string) => Math.round((cenaAuta(t, 78) * (1.06 + O.prirazka())) / 50) * 50;
  /** Pás soupravy: všechny vozy ve stejném měřítku, čelo vpravo. Dlouhý vlak se posouvá. */
  /** Obrázky pásu se dokreslují po troškách od lokomotivy, ať dlouhý vlak okno nezdrží. Do té doby je na místě ten předchozí. */
  const fronta: (() => string)[] = [];
  let stare: string[] = [];
  const li = (f: () => string) => (fronta.push(f), `<img data-li="${fronta.length - 1}" src="${stare[fronta.length - 1] || PRAZDNY}" alt="">`);
  let kolo = 0;
  const dokresli = () => {
    const k = ++kolo,
      I = [...e.querySelectorAll<HTMLImageElement>('.vgs [data-li]')].reverse(),
      F = fronta.slice(),
      dal = (cas = 0) => {
        // napoprvé okno ještě nemusí být na stránce
        if (k !== kolo || (cas && !e.isConnected)) return;
        const t = performance.now();
        while (I.length && performance.now() - t < 24) {
          const i = I.shift()!,
            s = F[+i.dataset.li!]();
          if (i.src !== s) i.src = s;
        }
        if (I.length) requestAnimationFrame(dal);
      };
    dal();
  };
  const pas = (up: string[], volno: boolean) => {
    fronta.length = 0;
    const V = a.vag || [],
      L = a.lok || [],
      { px } = meritko(up, volno),
      w = (d: number) => (d * px).toFixed(1) + 'px',
      je = (q: Vyb) => JSON.stringify(q) === JSON.stringify(zal === 'nater' ? (typeof Q.kam === 'number' ? { v: Q.kam } : null) : vyb),
      vepredu = L.map((l, i) => ({ l, i })).filter(q => !q.l.zad),
      vzadu = L.map((l, i) => ({ l, i })).filter(q => q.l.zad),
      stroj = ({ l, i }: { l: LokN; i: number }, cele: boolean) =>
        `<button class="vz1 ${je({ l: i }) ? 'je' : ''}" data-sl="${i}" style="width:${w(delkaStroje(l.t))}" ${T(AUT[l.t].cs, l.zad ? 'Tlačí zezadu.' : 'Táhne s hlavním strojem.')}>${li(
          () =>
            fotoStroj(
              l.t,
              Math.max(60, l.st),
              up.filter(u => cele || !/^(pluh\d?|c:.*)$/.test(u)).filter(u => !/^(radio\d?|skrys\d?|korba\d?|[jkz]:.*)$/.test(u)),
              mat,
              !!l.zad
            )
        )}</button>`,
      hlavni = vepredu.length ? up.filter(u => !/^(pluh\d?|c:.*)$/.test(u)) : up;
    return `<div class="vgs" style="height:${(5.2 * px + 28).toFixed(0)}px"><div class="rad">${vzadu
      .slice()
      .reverse()
      .map(q => stroj(q, false))
      .join('')}${volno ? `<div class="vol" style="width:${w(ROZTEC * 0.7)}" ${T('Volné místo', `Utáhne ještě ${volnoVag(a)}.`)}></div>` : ''}${V.map(
      (id, i) =>
        `<button class="vz1 ${je({ v: i }) ? 'je' : ''} ${i === novy ? 'novy' : ''}" draggable="${zal === 'vagony'}" data-od="${i}" style="width:${w(ROZTEC)}" ${T(VAG[id].cs)}>${li(() => fotoVagonu(id, mat, up, i))}</button>`
    )
      .reverse()
      .join(
        ''
      )}<button class="vz1 ${je('hlavni') ? 'je' : ''}" data-hl style="width:${w(delkaLoko(a.t, hlavni))}" ${T(AUT[a.t].cs, 'Hlavní stroj.')}>${li(() => fotoLoko({ ...a, st: Math.max(60, a.st), up: hlavni }, mat))}</button>${vepredu
      .map((q, k) => stroj(q, k === vepredu.length - 1))
      .join('')}</div></div>`;
  };
  /** Kolik bodů má metr: krátký vlak přes celé okno, dlouhý aspoň tak, aby se dal poznat. */
  const meritko = (up: string[], volno: boolean) => {
    const m =
      delkaLoko(a.t, up) + (a.vag?.length || 0) * ROZTEC + (a.lok || []).reduce((s, l) => s + delkaStroje(l.t), 0) + (volno ? ROZTEC * 0.7 : 0);
    return { px: Math.max(innerWidth < 700 ? 7.5 : 9.5, Math.min(17, (Math.min(1120, innerWidth * 0.94) - 30) / m)) };
  };
  /** Karta pod pásem: co je vybrané a co se s tím dá dělat. */
  const karta = (): string => {
    const V = a.vag || [],
      tu = nejdeTu(a),
      B = (d: string, i: string, cs: string, tip: string, ne = '', tr = '') =>
        `<button class="bt ${tr}" ${d} ${ne ? 'disabled' : ''} ${T(cs || tip, cs ? ne || tip : ne)}>${i.length > 1 ? ic(i) : i}${cs}</button>`;
    if (vyb && typeof vyb === 'object' && 'v' in vyb && V[vyb.v]) {
      const i = vyb.v,
        v = VAG[V[i]],
        vykup = vykupVagonu(v.id);
      return `<div class="kv"><div><b>${v.cs}</b><p>${v.t}</p></div><div class="bts">${B('data-po="1"', '◀', '', 'Dozadu', i === V.length - 1 ? 'Je poslední' : '', 'uz')}${B('data-po="-1"', '▶', '', 'Dopředu', i ? '' : 'Je první', 'uz')}${B('data-barva', 'barva', 'Barva', 'Natřít jen tenhle vagon.')}${B(
        'data-ven',
        'kolej',
        ptam === i ? `Opravdu? +${castka(vykup)}` : 'Odpojit',
        `Depo ho vykoupí za ${castka(vykup)}. Co je uvnitř navíc, zmizí s ním.`,
        drzi(i) ? 'Drží celou soupravu. Odpojí se až poslední.' : tu,
        ptam === i ? '' : 'g'
      )}</div></div>`;
    }
    if (vyb && typeof vyb === 'object' && 'l' in vyb && a.lok?.[vyb.l]) {
      const l = a.lok[vyb.l],
        c = cenaVymeny(a, l.t);
      return `<div class="kv"><div><b>${l.jm || AUT[l.t].cs}</b><p>${l.st < NEJEDE ? 'Rozbitá, jen se veze. Odpoj ji v depu a oprav, pak začne táhnout.' : `Utáhne o ${TAH_NAVIC[l.t]} ${TAH_NAVIC[l.t] < 5 ? (TAH_NAVIC[l.t] < 2 ? 'vagon' : 'vagony') : 'vagonů'} víc, vlak zrychlí o 5 % a spálí o třetinu víc.`}</p></div><div class="bts">${B('data-strana', l.zad ? '▶' : '◀', l.zad ? 'Dopředu' : 'Dozadu', l.zad ? 'Bude táhnout vpředu.' : 'Bude tlačit zezadu.')}${B('data-celo1', 'train', `Hlavní stroj${c ? ', ' + castka(c) : ''}`, `Postaví se do čela místo stroje ${AUT[a.t].cs}. Výbava vlaku se přeloží na něj. Co je jeho vlastní, počká, až zase pojede druhý.`, tu || (c && !zapl(c).jde ? zapl(c).t : ''))}${B('data-lven', 'kolej', 'Odpojit', 'Zůstane stát v depu a je pořád tvůj.', tu, 'g')}</div></div>`;
    }
    const t = vagTah(a);
    return `<div class="kv"><div><b>${O.autoJm(a)}</b><p>${V.length} z ${t} vagonů${a.lok?.length ? `, ${a.lok.length + 1} lokomotivy` : ''}. ${V.length > 1 ? 'Klikni na vagon, tažením ho přesuneš.' : V.length ? 'Klikni na vagon a uvidíš, co s ním jde.' : 'Začni služebním vozem, bydlí se v něm.'}</p></div><div class="bts">${
      naVlaku()
        ? ''
        : B(
            'data-nast',
            'train',
            'Nastoupit',
            'Ve vlaku se dá spát, vařit a pracovat. Město zůstane, jak je.',
            nejdeNastoupit(a) || (a.kde !== S.city ? 'Vlak stojí jinde' : '')
          )
    }</div></div>`;
  };
  const nabidkaVag = () =>
    VAGONY.map(v => {
      const zd = zTrati(v.id),
        nz = !kdePr(v.id) && proc(v),
        /** druhý stejný vůz se nehodí: depo ho vykoupí */ vyk =
          zd && !nejdeTu(a) && !!nz && nz !== 'nejdřív služební vůz' && nz !== 'víc jich neutáhne',
        ne = vyk ? '' : kdePr(v.id) || nz,
        mam = (a.vag || []).filter(x => x === v.id).length;
      return `<button class="nb1 ${zd ? 'zd' : ''}" data-pr="${v.id}" ${ne ? 'disabled' : ''} ${cenik(v.cs, v.cena, zd || (!!nz && nz !== MALO) || !!kdePr(v.id))}><img src="${fotoVagonu(
        v.id,
        mat,
        upV(a).filter(u => /^n:/.test(u))
      )}" alt="" style="aspect-ratio:${ROZTEC}/${VYSKA}"><b>${v.cs}${mam ? `<u>${mam}×</u>` : ''}</b><p>${v.t}</p><i class="${ne === MALO ? 'z' : ''}">${
        nz && !vyk ? (nz === MALO ? castka(v.cena) : nz) : vyk ? `vykoupit +${castka(vykupVagonu(v.id))}` : zd ? 'tvůj, připojit' : castka(v.cena)
      }</i></button>`;
    }).join('');
  const nabidkaLok = () => {
    const tu = nejdeTu(a) || nejdeLok(a),
      m = misto(odVlaku(S.city)),
      up = upV(a).filter(u => /^(n:|nL:)/.test(u)),
      radek = (t: string, d: string, cena: string, p: string, ne: string, zd = false, st = 90, tip = '') =>
        `<button class="nb1 lk ${zd ? 'zd' : ''}" ${d} ${ne ? 'disabled' : ''} ${tip}><img src="${fotoStroj(t, st, up, mat)}" alt="" style="aspect-ratio:${delkaStroje(t)}/${VYSKA}"><b>${AUT[t].cs}</b><p>${p}</p><i class="${ne === MALO ? 'z' : ''}">${ne && ne !== MALO ? ne : cena}</i></button>`,
      kolik = (t: string, st = 100) =>
        st < NEJEDE
          ? 'Rozbitá: jen se poveze, netáhne.'
          : `O ${TAH_NAVIC[t]} ${TAH_NAVIC[t] < 5 ? (TAH_NAVIC[t] < 2 ? 'vagon' : 'vagony') : 'vagonů'} víc.`;
    return (
      volneLok(a)
        .map(x =>
          radek(
            x.t,
            `data-moje="${x.id}"`,
            'tvoje, připojit',
            `${x.jm ? x.jm + '. ' : ''}${kolik(x.t, x.st)} Stojí tu v depu.`,
            tu,
            true,
            Math.max(60, x.st)
          )
        )
        .join('') +
      NA_PRODEJ.map(t => {
        const ne = tu || (AUT[t].od > (m?.pop || 0) + 1 ? 'mají ve větším městě' : zapl(cenaLok(t)).jde ? '' : MALO);
        return radek(t, `data-kup="${t}"`, castka(cenaLok(t)), kolik(t), ne, false, 90, cenik(AUT[t].cs, cenaLok(t), !!ne && ne !== MALO));
      }).join('')
    );
  };
  let radaP = '';
  const kresli = () => {
    const V = a.vag || [],
      tu = nejdeTu(a),
      R = e.querySelector('.vgs'),
      N = e.querySelector('.nab');
    // pás ani seznam se překreslením nesmí hnout
    if (R) sl = R.scrollLeft;
    // když se pořadí nezměnilo, zůstane do dokreslení vidět to, co tam bylo
    const I = [...e.querySelectorAll<HTMLImageElement>('.vgs [data-li]')].map(i => i.src),
      radaT = JSON.stringify([a.vag, a.lok]);
    stare = radaT === radaP ? I : [];
    radaP = radaT;
    if (N) sn = N.scrollTop;
    const hot = hotovoSt(a),
      hlava = `<div class="plate"><b>${O.autoJm(a).toUpperCase()}</b><span>${O.penizeTu()}</span></div>${
        jeStroj(a.t)
          ? `<div class="tabs">${(
              [
                ['vagony', 'vlak', 'Souprava', `${V.length}/${vagTah(a)}`],
                ['vybava', 'wrench', 'Výbava', hot.join('/')],
                ['nater', 'barva', 'Nátěr', '']
              ] as const
            )
              .map(([k, i, cs, n]) => `<button class="tb ${zal === k ? 'on' : ''}" data-zal="${k}">${ic(i)}${cs}${n ? `<u>${n}</u>` : ''}</button>`)
              .join('')}</div>`
          : ''
      }`;
    if (zal === 'vybava') e.innerHTML = hlava + htmlVybava(a, Q, mat);
    else if (zal === 'nater')
      e.innerHTML = hlava + htmlNater(a, Q, mat, V.length || a.lok?.length ? pas(upV({ ...a, up: upNatru(a, Q) }), false) : '');
    else
      e.innerHTML = `${hlava}${pas(upV(a), volnoVag(a) > 0)}${karta()}
    ${tu && !S.vagNaz?.length ? `<p class="nic1">${tu}.</p>` : ''}
    ${jeStroj(a.t) ? `<div class="kdo"><button data-nab="vag" class="${nab === 'vag' ? 'on' : ''}">Vagony</button><button data-nab="lok" class="${nab === 'lok' ? 'on' : ''}">Lokomotivy</button></div>` : ''}
    <div class="nab">${nab === 'vag' ? nabidkaVag() : nabidkaLok()}</div>`;
    Q.nove = false;
    const R2 = e.querySelector('.vgs'),
      N2 = e.querySelector('.nab');
    if (R2) R2.scrollLeft = sl < 0 ? 1e6 : sl;
    if (N2) N2.scrollTop = sn;
    dokresli();
  };
  /** Vybraný kus pásu ať je celý vidět. */
  const ukaz = () => e.querySelector('.vz1.je')?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
  /** Po každé změně na vlaku: město i pohled z okna ho ukážou nový. */
  const zmena = (stavba = false) => {
    if (naVlaku()) stavba ? prestavVlak(G as any) : zrusObraz();
    else (G as any).vozySem?.();
    ui.hud();
    G.save();
    if (e.isConnected) kresli();
  };
  const klik = () => audio.sfx('click', { vol: 0.5 });
  /** Přesune vagon a nechá ho vybraný. */
  const posun = (z: number, na: number) => {
    if (S.vlak?.j) return ui.toast('Vlak jede', 'train', -1);
    posunNavrh(Q, presun(a, z, na));
    vyb = { v: Math.max(0, Math.min(a.vag!.length - 1, na)) };
    ptam = -1;
    audio.sfx('clank', { vol: 0.6 });
    zmena(true);
    ukaz();
  };
  /** Kliknutí ve výbavě a v nátěru; pravda = bylo to tam. */
  const tuning = (q: DOMStringMap): boolean => {
    if (q.zal) {
      zal = q.zal as Zal;
      klik();
      kresli();
    } else if (q.ms) {
      const n = tunSt(a, q.ms);
      Object.assign(Q, { slot: n.slot, n: n.n });
      klik();
      kresli();
    } else if (q.mon !== undefined) {
      const d = dalsiSt(a, Q.slot)!,
        r = sDluhem(ui, () => namontuj(G, a, Q.slot));
      if (r !== 'ok') return (ui.toast(r, 'wrench', -1), true);
      audio.sfx('svar');
      audio.sfx('clank');
      if (Q.slot === 'pistala') setTimeout(() => audio.sfx(('pistala' + STUP[d.id].n) as 'pistala1', { vol: 0.6 }), 700);
      else if (STUP[d.id].n > 1) setTimeout(() => audio.sfx('objev', { vol: 0.5 }), 500);
      ui.toast(d.cs, SLOT[Q.slot].ic, 1);
      Object.assign(Q, { nove: true, n: stupen(a.up, Q.slot) });
      // co je vidět i uvnitř, se přestaví hned
      zmena(SLOT[Q.slot].kde === 'vuz');
    } else if (q.kam !== undefined) {
      Q.kam = q.kam === 'L' ? 'L' : '';
      klik();
      kresli();
    } else if (q.nat !== undefined) {
      if (Q.kam === '') Q.nat = {};
      Q.nat[String(Q.kam)] = q.nat;
      Q.celo = undefined;
      klik();
      kresli();
    } else if (q.ladi !== undefined) {
      Q.ladi = !Q.ladi;
      klik();
      kresli();
    } else if (q.lad) {
      const [j, id] = q.lad.split(':'),
        n = [...(rozloz(naterV(upNatru(a, Q), Q.kam)) || ['ocel', 'saze', 'nic', 'kost'])] as Ctyri;
      n[+j] = id;
      if (Q.kam === '') Q.nat = {};
      Q.nat[String(Q.kam)] = sloz(n);
      klik();
      kresli();
    } else if (q.celo !== undefined) {
      Q.celo = q.celo;
      Q.kam = '';
      klik();
      kresli();
    } else if (q.zpet !== undefined) {
      Q.nat = {};
      Q.celo = undefined;
      kresli();
    } else if (q.natri !== undefined) {
      const L = navrhy(a, Q),
        r = sDluhem(ui, () => prevlec(a, upNatru(a, Q), cenaZmen(a, Q)));
      if (r !== 'ok') return (ui.toast(r, 'barva', -1), true);
      Object.assign(Q, { nat: {}, celo: undefined, nove: true });
      audio.sfx('trade');
      ui.toast('Natřeno', 'barva', 1);
      zmena(L.length > 0);
    } else return false;
    return true;
  };
  /** Kliknutí v soupravě, které nepotřebuje depo. */
  const souprava = (q: DOMStringMap): boolean => {
    if (q.od !== undefined || q.sl !== undefined || q.hl !== undefined) {
      if (zal === 'nater') Q.kam = q.od !== undefined ? +q.od : 'L';
      else {
        const n: Vyb = q.od !== undefined ? { v: +q.od } : q.sl !== undefined ? { l: +q.sl } : 'hlavni';
        vyb = JSON.stringify(n) === JSON.stringify(vyb) ? null : n;
        ptam = -1;
      }
      klik();
      kresli();
      ukaz();
    } else if (q.nab) {
      nab = q.nab as typeof nab;
      klik();
      kresli();
      e.querySelector('.nab')!.scrollTop = sn = 0;
    } else if (q.po && vyb && typeof vyb === 'object' && 'v' in vyb) posun(vyb.v, vyb.v + +q.po);
    else if (q.barva !== undefined && vyb && typeof vyb === 'object' && 'v' in vyb) {
      Q.kam = vyb.v;
      zal = 'nater';
      klik();
      kresli();
      ukaz();
    } else if (q.strana !== undefined && vyb && typeof vyb === 'object' && 'l' in vyb) {
      const l = a.lok![vyb.l];
      if (l.zad) delete l.zad;
      else l.zad = 1;
      audio.sfx('clank', { vol: 0.6 });
      zmena();
      ukaz();
    } else return false;
    return true;
  };
  kresli();
  e.addEventListener('change', ev => {
    const i = ev.target as HTMLInputElement;
    if (i.tagName !== 'INPUT') return;
    a.jm = i.value.replace(/[<>&"]/g, '').trim() || undefined;
    G.save();
    poKliku(zmena);
  });
  // jméno je hned při psaní vidět tak, jak bude na boku; Enter i Escape ho potvrdí a okno nechají otevřené
  e.addEventListener('input', ev => {
    const i = ev.target as HTMLInputElement,
      az = i.parentElement?.querySelector('.az');
    if (az) az.textContent = azbuka(i.value.replace(/[<>&"]/g, '').trim());
  });
  e.addEventListener('keydown', ev => {
    const i = ev.target as HTMLInputElement;
    if (i.tagName !== 'INPUT') return;
    ev.stopPropagation();
    if (ev.key === 'Enter' || ev.key === 'Escape') i.blur();
  });
  // dlouhý vlak se posouvá i obyčejným kolečkem
  e.addEventListener(
    'wheel',
    ev => {
      const R = (ev.target as HTMLElement).closest('.vgs');
      if (!R || R.scrollWidth <= R.clientWidth || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) return;
      R.scrollLeft += ev.deltaY;
      ev.preventDefault();
    },
    { passive: false }
  );
  // vagon se dá chytit myší a pustit jinam
  const nadC = (ev: DragEvent) => (ev.target as HTMLElement).closest<HTMLElement>('[data-od]');
  e.addEventListener('dragstart', ev => {
    const c = nadC(ev);
    if (!c) return ev.preventDefault();
    tahnu = +c.dataset.od!;
    c.classList.add('tah');
    ev.dataTransfer!.effectAllowed = 'move';
  });
  e.addEventListener('dragover', ev => {
    const c = nadC(ev);
    if (tahnu < 0) return;
    ev.preventDefault();
    const R = e.querySelector('.vgs')!,
      b = R.getBoundingClientRect();
    if (ev.clientX > b.right - 60) R.scrollLeft += 14;
    else if (ev.clientX < b.left + 60) R.scrollLeft -= 14;
    for (const q of e.querySelectorAll('.vz1.cil')) if (q !== c) q.classList.remove('cil');
    if (c && +c.dataset.od! !== tahnu) c.classList.add('cil');
  });
  e.addEventListener('drop', ev => {
    const c = nadC(ev);
    ev.preventDefault();
    const z = tahnu;
    tahnu = -1;
    if (c && z >= 0 && +c.dataset.od! !== z) posun(z, +c.dataset.od!);
    else kresli();
  });
  e.addEventListener('dragend', () => {
    if (tahnu < 0) return;
    tahnu = -1;
    kresli();
  });
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null,
      q = b?.dataset,
      nh = (ev.target as HTMLElement).closest<HTMLElement>('[data-nh]')?.dataset.nh;
    if (!b && nh) {
      Q.n = +nh;
      if (Q.slot === 'pistala') audio.sfx(('pistala' + nh) as 'pistala1', { vol: 0.35 });
      else klik();
      return kresli();
    }
    if (!b || !q) return;
    if (tuning(q) || souprava(q)) return;
    if (q.nast !== undefined) {
      ui.close();
      return void nastup(G, a);
    }
    if (nejdeTu(a) && !(q.pr && !kdePr(q.pr))) return;
    if (q.pr) {
      const v = VAG[q.pr];
      const pz = proc(v);
      if (pz) {
        if (!zTrati(v.id) || nejdeTu(a) || pz === 'nejdřív služební vůz' || pz === 'víc jich neutáhne') return;
        S.vagNaz!.splice(S.vagNaz!.indexOf(v.id), 1);
        O.vyplat(vykupVagonu(v.id));
        audio.sfx('trade');
        ui.hud();
        G.save();
        return kresli();
      }
      if (zTrati(v.id)) S.vagNaz!.splice(S.vagNaz!.indexOf(v.id), 1);
      else if (!sDluhem(ui, () => O.plat(v.cena))) return ui.toast(O.maloPenez(), 'train', -1);
      pripoj(a, v.id);
      novy = a.vag!.length - 1;
      vyb = { v: novy };
      stat('vagonu');
      zapis('train', `Nový vagon: ${v.cs}`);
      ptam = -1;
      audio.sfx('clank');
      audio.sfx('trade');
      ui.toast(v.cs + ' je připojený', 'train', 1);
    } else if (q.kup || q.moje) {
      if (nejdeLok(a)) return;
      if (q.kup) {
        if (!sDluhem(ui, () => O.plat(cenaLok(q.kup!)))) return ui.toast(O.maloPenez(), 'train', -1);
        (a.lok ||= []).push({ t: q.kup, st: 78 });
        stat('auta');
        zapis('train', `Další lokomotiva: ${AUT[q.kup].cs}`);
      } else {
        const x = volneLok(a).find(x => x.id === q.moje);
        if (!x) return;
        pripojLok(a, x);
      }
      vyb = { l: a.lok!.length - 1 };
      audio.sfx('clank');
      audio.sfx('steam', { vol: 0.6 });
      ui.toast('Lokomotiva je připojená', 'train', 1);
      sl = -1;
    } else if (vyb && typeof vyb === 'object' && 'l' in vyb && (q.lven !== undefined || q.celo1 !== undefined)) {
      if (q.lven !== undefined) {
        const r = odpojLok(a, vyb.l, novaIdA());
        if (r) return ui.toast(r, 'train', -1);
      } else {
        const n = { ...a, t: a.lok![vyb.l].t } as Auto,
          c = cenaVymeny(a, n.t);
        if (O.naplneno(a.nak) > O.kapacita(n) + 0.01) return ui.toast('Náklad by se na něj nevešel', 'crate', -1);
        if (c && !O.zaplatim(c).jde) return ui.toast(O.maloPenez(), 'train', -1);
        const r = doCela(a, vyb.l);
        if (r) return ui.toast(r, 'train', -1);
        if (c) sDluhem(ui, () => O.plat(c));
      }
      vyb = null;
      audio.sfx('clank');
      audio.sfx('steam', { vol: 0.5 });
    } else if (q.ven !== undefined && vyb && typeof vyb === 'object' && 'v' in vyb) {
      const i = vyb.v,
        V = a.vag || [];
      if (drzi(i)) return;
      if (ptam !== i) {
        ptam = i;
        klik();
        return kresli();
      }
      // náklad se do kratšího vlaku musí vejít
      const bez = { ...a, vag: V.filter((_, k) => k !== i) } as Auto;
      if (O.naplneno(a.nak) > O.kapacita(bez) + 0.01) return ui.toast('Náklad by se do zbytku nevešel', 'crate', -1);
      if (naVlaku() && V.length === 1) return ui.toast('Napřed vystup', 'train', -1);
      O.vyplat(vykupVagonu(V[i]));
      posunNavrh(Q, odpoj(a, i));
      ptam = -1;
      vyb = null;
      audio.sfx('trade');
    } else return;
    zmena(true);
    novy = -1;
    ukaz();
  });
}
/** Co je na trati jako další a tlačítko, které u toho zastaví. */
function zastBtn(j: JizdaV, d: { id: string; za: number } | null | undefined): string {
  if (!d) return '';
  const z = zastM(d.id)!,
    D = DZ[z.typ],
    q = zatarZ(z.id),
    za = Math.max(5, Math.round(d.za / 5) * 5) / 60;
  return `<button data-co="stuj" class="${j.puv ? 'on' : ''}" ${T(
    z.cs,
    j.puv
      ? 'Vlak tu zastaví. Ještě to můžeš zrušit a jet dál.'
      : opravenaZ(z.id)
        ? 'Opravená zastávka. Je tu bezpečno.'
        : q
          ? 'Trať je tu přehrazená.'
          : D.t,
    [['bude za', trva(za)]]
  )}>${ic(D.ic)}${j.puv ? 'Zastaví' : 'Zastavit'}: ${D.cs}</button>`;
}
let klic = '',
  P: HTMLElement | null = null;
/** Pruh nahoře: kam vlak jede a jak rychle utíká čas, nebo co se dá dělat, když stojí. */
export function lista(G: Hra, j: JizdaV | null) {
  if (SPD.sim) return;
  const a = vlakJa(),
    ui = G.ui as unknown as Ui;
  if (!a) {
    if (P) {
      P.remove();
      P = null;
      klic = '';
    }
    return;
  }
  const k = j ? kdeJede(j) : 0,
    min = j ? Math.max(0, j.t1 - S.t) : 0,
    /** zastávka, u které se dá zabrzdit, nebo už se k ní brzdí */ dalsi = j && k < 1 ? pristi(j) : null,
    st = j ? null : stojiJak(),
    kl = j
      ? [j.kam, Math.round(k * 340), Math.ceil(min / (min > 90 ? 30 : 5)), S.vlak!.tempo ?? 1, dalsi?.id, !!j.puv].join()
      : 'stoji' + S.city + (st ? Math.floor(st.h * 2) + st.t : '') + (a.dal?.kam || '');
  if (kl === klic && P?.isConnected) return;
  klic = kl;
  if (!P?.isConnected) {
    P = el('<div id="vjz" class="pl"></div>');
    document.getElementById('hud')?.after(P);
    P.addEventListener('click', ev => {
      const q = (ev.target as HTMLElement).closest('button')?.dataset;
      if (!q) return;
      ev.stopPropagation();
      audio.sfx('click', { vol: 0.5 });
      if (q.t) S.vlak!.tempo = +q.t;
      else if (q.co === 'dojed') dojed(G);
      else if (q.co === 'zvenku') zvenku(G as any);
      else if (q.co === 'stuj') zabrzdi(G);
      else if (q.co === 'mapa') ui.map('zeme', a.dal?.kam);
      else if (q.co === 'vagony') ui.cmd('base');
      else if (q.co === 'houkni') zahoukej(G);
      else if (q.co === 'ven') G.act(G.floor!.exit![0], false, () => G.exit());
      klic = '';
    });
  }
  P.innerHTML = j
    ? `${ic('train')}<b>${misto(j.kam)!.cs}</b><span class="pr"><i style="width:${(k * 100).toFixed(1)}%"></i><u style="left:${(k * 100).toFixed(1)}%"></u></span><span>${k >= 1 ? 'vjíždí' : 'za ' + trva(Math.max(5, Math.ceil(min / (min > 90 ? 30 : 5)) * (min > 90 ? 30 : 5)) / 60)}</span>
      <span class="tp">${TEMPO.map((_, i) => `<button data-t="${i}" class="${(S.vlak!.tempo ?? 1) === i ? 'on' : ''}" ${T(['Pomalu', 'Normálně', 'Rychle'][i], 'Jak rychle ve vlaku utíká čas.')}>${'▶'.repeat(i + 1)}</button>`).join('')}</span><button data-co="zvenku" ${T('Podívat se zvenku', 'Tvůj vlak v krajině. Zpátky dovnitř kliknutím.', [], 'V')}>${ic('eye')}Zvenku</button>${zastBtn(j, dalsi)}<button data-co="dojed" ${T('Počkat', 'Přečká cestu až do cíle. Když se něco stane, vlak zastaví.')}>${ic('clock')}Dojet</button><button data-co="houkni" ${T('Zahoukat', stupen(a.up, 'pistala') ? 'Kdo jde po kolejích, ten se zdrží.' : 'Jen tak pro radost. Lepší houkačka jde koupit mezi výbavou.')}>${ic('sirena')}</button>`
    : `${ic('train')}<b>${misto(odVlaku(S.city))!.cs}</b>${
        st
          ? `<span class="${st.zle ? 'z' : st.h > 3 ? 'n' : ''}" ${T('Vlak stojí na trati', 'Svítí a kouří, je vidět zdaleka. Čím déle stojí, tím spíš k němu někdo přijde. U opravené zastávky je klid.', [['stojí', trva(Math.max(0.5, Math.round(st.h * 2) / 2))]])}>${st.t}</span>`
          : ''
      }<button data-co="mapa" class="g" ${T('Vyrazit', a.dal ? 'Původní cíl je na mapě vybraný, změnit ho můžeš.' : 'Vyber na mapě, kam vlak pojede.', [], 'M')}>${ic('map')}${a.dal ? 'Dál: ' + misto(a.dal.kam)!.cs : 'Vyrazit'}</button><button data-co="vagony" ${T('Vlak', 'Vagony, vylepšení a nátěr.', [], 'H')}>${ic('vlak')}Vlak</button><button data-co="houkni" ${T('Zahoukat', stupen(a.up, 'pistala') ? 'Kdo jde po kolejích, ten se zdrží.' : 'Jen tak pro radost. Lepší houkačka jde koupit mezi výbavou.')}>${ic('sirena')}</button><button data-co="ven" ${T('Vystoupit', 'Ven do města.')}>${ic('exit')}Vystoupit</button>`;
}
