// Domov, záložka Lidé: kdo u mě žije, co umí, co dělá, co má na sobě a co by chtěl.
import { manzel, vsichni } from '../game/vztahy';
import {
  bezNacini,
  daleko as kdeJe,
  kamVeci,
  moznostiDruh,
  nadosah,
  naladaCs,
  odpovezDruh,
  pribyloVer,
  procNejde,
  rozluc,
  splnDruhovi,
  verNavic
} from '../game/druh';
import { druhOkno, vernostTip } from './druh';
import { spoluhraci } from '../game/karty';
import { karty } from './karty';
import { vztahyTab } from './vztahy';
import { zpetOkno } from '../game/tahy';
import { kdoDrzi } from '../game/pani';
import { maDomov, domov } from '../game/svet';
import { ukolCs } from '../game/adresa';
import { mn } from '../core/rod';
import type { Ui } from './ui';
import { S, St, Crew, it, take, add, volne, zaplat, zRuky, proNedam, clamp, jeZam } from '../core/state';
import { ic, im, itm, por, potrva, zamek, prazdno } from './kit';
import { prodavaci } from '../game/kram';
import { lepsiNaDruha, proDruha, VLASTNI } from './porovnej';
import { audio } from '../audio/audio';
import { vejde, zeZasilky } from '../game/obchod';
import { DOVCS, DOV, Dov } from '../data/postava';
import { RYS, PRN } from '../data/lide';
import { JOBS } from '../data/rules';
import { MISTA, stanovisteV } from '../game/hlidky';
import type { Hra } from '../game/base';
import { PROBL } from '../data/problemy';
import { proud } from '../game/stanice';
import { rysJm, prace, praniJak, veta } from '../game/lide';
import { kdyVstane, naCo, platny, praceTed, seProudem, PRACED, jobsCs, uciSe, zakazniku } from '../game/domov';
import { dejPraci, dniUceni, doUceni, mistri, mistrU, procStoji, U_MISTRA, zUceni } from '../game/uceni';
import { vem, kdePryc, kolikParty, naUroven, lezi, stavZdravi, osetreni, osetri } from '../game/parta';
import { slib, slibNe, ukolOd, vUkolech } from '../game/ukoly';
import { VYPRAVY, TypV, vypravy, clenove, jidloVypravy, kolikVyprav, nebezpeci, slibena, vysli, doNavratu, navratPo } from '../game/vyprava';
import { zbyvaMist } from '../game/cestuj';
import { dni } from './kit';
import { T } from './rozhovor';
import { kamByt } from './kam';
import { prepinacRozkazu } from './boj';
import { nastavRozkaz, type Rozkaz } from '../game/rozkazy';
import type { Slot } from '../data/items';
export const LIDCSS = `
.vzp{display:flex;gap:6px;margin-bottom:8px}
.ld{display:grid;grid-template-columns:300px minmax(0,1fr);gap:12px;height:min(66vh,580px)}.ld .ls{display:flex;flex-direction:column;gap:8px;min-height:0}.ld .lsx{flex:0 1 auto;min-height:0;overflow:auto;scrollbar-width:thin;display:flex;flex-direction:column;gap:5px;padding-right:3px}.ld .lsx>*{flex:none}.ld .lr{display:grid;grid-template-columns:54px 1fr auto;gap:9px;align-items:center;padding:6px 9px 6px 6px;border-radius:4px;background:#14130ecc;box-shadow:inset 0 0 0 1px var(--l2);text-align:left;color:var(--t1)}.ld .lr:hover{background:var(--p3)}.ld .lr.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.ld .lr .por{width:54px;height:54px;border-radius:50%}.ld .lr b{font:400 15px 'Russo One';display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ld .lr small{font:14px 'PT Sans Narrow';color:#b3a67f;display:flex;gap:5px;align-items:center}.ld .lr .vr{height:4px;border-radius:2px;background:#0008;margin-top:4px}.ld .lr .vr i{display:block;height:100%;border-radius:2px;background:#8fae4a}.ld .lr .st{display:flex;flex-direction:column;gap:2px;font-size:17px;color:var(--zar)}
.ld .dt{overflow:auto;padding:14px 16px;border-radius:4px;display:grid;grid-template-columns:172px minmax(0,1fr);gap:12px 18px;align-content:start}.ld .dt .fo3 .por{width:172px;height:212px;box-shadow:0 0 0 6px var(--l1),0 5px 14px #0008}.ld .dt h3{font-size:22px;color:var(--t1);display:flex;flex-wrap:wrap;gap:0 10px;align-items:baseline}.ld .dt h3 small{font:15px 'PT Mono';color:var(--t2)}.ld .dvd{display:grid;grid-template-columns:1fr 1fr;gap:4px 18px;margin-top:8px}.ld .dvd div{display:grid;grid-template-columns:20px 108px 1fr 26px;gap:6px;align-items:center;font:15px 'PT Sans Narrow';color:var(--t2)}.ld .dvd svg{font-size:18px;color:var(--t2)}.ld .dvd u{height:7px;background:#0002;box-shadow:inset 0 0 0 1px #7a653666;display:block;text-decoration:none}.ld .dvd u i{display:block;height:100%;background:#7a5a24}.ld .dvd b{font:400 14px 'Russo One';text-align:right}
.ld .dela{grid-column:1/-1;display:flex;gap:10px;align-items:center;padding:8px 12px;border-radius:4px;background:var(--kar2);color:var(--t2);font:16px 'PT Sans Narrow'}.ld .dela svg{font-size:24px}.ld .dela b{font:400 15px 'Russo One';color:var(--t1)}.ld .dela{flex-wrap:wrap}.ld .dela>span:not(.stj){flex:1 1 0;min-width:150px}.ld .stj{margin-left:auto;display:flex;gap:6px;align-items:center;min-width:0;max-width:none}.ld .stj.rem{flex:1 1 100%;flex-wrap:wrap;margin:0}.ld .stj.rem .bt{white-space:nowrap}.ld .stj .bt{padding:4px 10px;min-height:0;font-size:14px}.ld .stj .bt svg{font-size:16px}.ld .stj em{font:15px 'PT Sans Narrow';color:var(--zar2)}
.ld .vyb{grid-column:1/-1;display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ld .vyb .sl{width:62px;height:62px;cursor:pointer}.ld .vyb .sl.on{box-shadow:0 0 0 2px var(--zar),0 0 14px #ffb45455}.ld .vyb .gr{padding:6px;background:#0001;box-shadow:inset 0 0 0 1px #7a653655;flex:1 1 100%;min-height:62px}.ld .cn{grid-column:1/-1;display:flex;gap:8px;flex-wrap:wrap}
.prn{grid-column:1/-1;display:flex;align-items:center;gap:12px;padding:7px 10px 7px 12px;border-radius:4px;background:#4a35120f;box-shadow:inset 0 0 0 1px #7a653648;color:var(--t2)}
.prn>svg{font-size:26px;color:var(--zle);flex:none}
.prn p{margin:0;flex:1;min-width:0}
.prn p b{display:block;font:400 15px 'Russo One'}
.prn p span{font:14px 'PT Mono';color:var(--t2)}
.prn em{font:400 14px 'Russo One';color:var(--dobre);display:flex;gap:4px;align-items:center;cursor:help}.ld .cn .bt{min-height:40px}.ld .chp{display:inline-flex;gap:4px;align-items:center;font:15px 'PT Sans Narrow';padding:3px 9px;border-radius:10px;background:var(--p2);color:var(--t1)}.ld .chp.no{background:#0002;color:var(--t2)}.ld .chp svg{font-size:16px}.ld .rch{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.ld .zv{display:flex;gap:8px;align-items:center;padding:7px 9px;font:15px 'PT Sans Narrow';color:var(--t2)}.ld .zv svg{font-size:24px;color:#c9a24a}
.ld .vpr{flex:none;padding:9px 10px;border-radius:4px;background:#1d1b14cc;box-shadow:inset 0 0 0 1px var(--l2);display:grid;gap:6px}.ld .vpr h4{margin:0;font:400 15px 'Russo One';color:var(--t1);display:flex;gap:7px;align-items:center}.ld .vpt{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ld .vpt button{display:grid;grid-template-columns:22px 1fr;gap:1px 6px;align-items:center;text-align:left;padding:6px 8px;border-radius:3px;background:var(--p4);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1)}.ld .vpt button:hover{background:#493f2a}.ld .vpt .i{font-size:20px;grid-row:1/3}.ld .vpt b{font:400 14px 'Russo One'}.ld .vpt small{font:14px 'PT Sans Narrow';color:#b3a67f}.ld .vpt small.zle{color:var(--zle)}.ld .vpt button:disabled{opacity:.5}.ld .vpr h4 small{margin-left:auto;font:14px 'PT Sans Narrow';color:#b3a67f}.ld .vpr.zam{opacity:.75}.ld .vpl{display:flex;flex-wrap:wrap;gap:6px}.ld .vpl button{padding:0;border-radius:50%;opacity:.55;box-shadow:0 0 0 2px #0008}.ld .vpl button .por,.ld .vpv .por{width:42px;height:42px;border-radius:50%}.ld .vpl button:hover{opacity:.85}.ld .vpl button.on{opacity:1;box-shadow:0 0 0 3px #c9a24a}.ld .vpl button:disabled{opacity:.25;filter:grayscale(1)}.ld .vpv{display:flex;align-items:center;gap:5px;font:15px 'PT Sans Narrow';color:var(--t1)}.ld .vpv>svg{font-size:22px;color:#c9a24a}.ld .vpv .por{width:34px;height:34px}.ld .vpv span{margin-left:auto;color:#b3a67f}
.ld .vyb .sl .up{display:none}
/* v okně domova parta vyplní, co zbylo pod záložkami, ať nic neuteče pod okraj obrazovky */
.bs.pev>.tabh:has(>.ldh){display:flex;flex-direction:column}.bs.pev>.tabh>.ldh{flex:1;min-height:0}.bs.pev .ldh>.ld:not(.jen){height:100%}
/* nízký displej: seznam, rozkazy i výprava se posouvají jako jeden sloupec */
@media(max-height:560px){.ld .ls{overflow:auto;scrollbar-width:thin}.ld .lsx{flex:none;overflow:visible}}
@media(max-width:760px){.ld{grid-template-columns:minmax(0,1fr);height:auto}.ld .ls{min-width:0;overflow:visible}.ld .lsx{flex:none;flex-direction:row;overflow:auto;touch-action:pan-x pan-y;padding-bottom:4px}.ld .lr{min-width:200px}.ld .dt{grid-template-columns:minmax(0,1fr)}}
@media(max-width:760px){.bs.pev>.tabh:has(>.ldh){display:block;overflow:auto;scrollbar-width:thin}.bs.pev .ldh>.ld:not(.jen){height:auto}}
.ld.jen{display:block;height:auto;width:min(340px,100%);margin:10px auto 0}
`;
const n1 = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Dovednosti, na které se ptají rozbité věci ve městech: poradí ten, kdo to umí nejlíp. */
const RADI = new Set<Dov>(Object.values(PROBL).map(p => p.tech[2]));
const velke = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** Co bude dělat, až se vrátí nebo až bude na čem. */
const PAK: Record<string, string> = {
  hleda: 'hledat',
  hlida: 'hlídat',
  pestuje: 'pěstovat',
  leci: 'léčit',
  opravuje: 'opravovat',
  vyrabi: 'vyrábět',
  vari: 'vařit',
  prodava: 'prodávat'
};
/** „za 12 h, o půlnoci“: výpravy se vracejí o půlnoci, ať vyšly kdykoliv. */
const kdyZpet = (min: number) => `za ${potrva(min)}, o půlnoci`;
/** Kde prodává: u pultu hráčova krámu, jako záskok, když jsou místa obsazená, nebo na tržišti. */
const kdeProdava = (q: Crew): [string, string] => {
  const k = S.kram,
    vKramu = !!k && !!S.cities[k.m]?.crew.includes(q);
  return !vKramu
    ? ['Nosí drobnosti na tržiště.', 'Prodává na tržišti. Až bude stát krám, půjde za pult.']
    : prodavaci(k!).includes(q)
      ? ['Stojí u pultu tvého krámu.', 'Vystřídat se dá v Krámu, v záložce Štít a lidé.']
      : ['U pultu je teď plno.', 'Místo se uvolní v Krámu, v záložce Štít a lidé.'];
};
/** Řádek na kartě: co ten člověk dělá zrovna teď, ne jen jaké má povolání. */
export function delaCo(G: any, q: Crew): string {
  const radek = (ikona: string, b: string, t: string, tip: string, navic = '') =>
      `<div class="dela" ${tip}>${ic(ikona)}<b>${b}</b><span>${t}</span>${navic}</div>`,
    um = [[DOVCS[PRACED[q.job]] || 'umí', Math.round(q.dov?.[PRACED[q.job]] || 0)]] as [string, number][],
    pak = `Po návratu bude doma ${PAK[q.job] || 'pomáhat'}.`;
  if (q.vyp) {
    const v = vypravy().find(v => v.id === q.vyp);
    return v
      ? radek(VYPRAVY[v.typ].ic, `${VYPRAVY[v.typ].cs}: zpátky ${kdyZpet(doNavratu(v))}`, pak, T('Na výpravě', 'Doma teď nepracuje a dvůr nebrání.'))
      : radek(
          q.vyp === 'pan' ? 'zamek' : 'kompas',
          velke(
            kdePryc(q)
              .replace(/^je /, '')
              .replace(/^se veze/, 'veze se')
          ),
          q.vyp === 'pan' ? '' : pak,
          T('Není doma', 'Doma teď nepracuje a dvůr nebrání.')
        );
  }
  if (lezi(q))
    return radek('bandage', 'Stůně', `Až bude na nohou, bude doma ${PAK[q.job] || 'pomáhat'}.`, T('Stůně', 'Doma teď nepracuje a dvůr nebrání.'));
  const ted = praceTed(q);
  if (ted !== q.job)
    return radek(
      JOBS[ted][1],
      'Doma zatím hledá',
      'Pěstovat začne, až bude zahrádka.',
      T('Čeká na zahrádku', 'Dokud nestojí, nosí domů materiál a jídlo.', um),
      `<button class="bt" data-kzahradce="1">${ic('plant')}Zahrádka</button>` + uceni(q)
    );
  return radek(
    JOBS[q.job]?.[1] || 'hand',
    `Doma ${JOBS[q.job]?.[0].toLowerCase() || 'pomáhá'}`,
    q.job === 'prodava' ? kdeProdava(q)[0] : JOBS[q.job]?.[2] || '',
    T('Doma', q.job === 'prodava' ? kdeProdava(q)[1] : 'Doma si práci najde. Dělá to, co umí nejlíp.', um),
    (q.job === 'hlida' && !q.uci ? stanoviste(G, q) : '') + uceni(q)
  );
}
/** Učení: u koho právě je, nebo u koho by mohl být. */
function uceni(q: Crew): string {
  const m = mistrU(q),
    k = (x: Crew) => x.name.split(' ')[0],
    dni = (x: Crew, p: string) => mn(dniUceni(q, x, p), 'den', 'dny', 'dní');
  if (q.uci)
    return `<span class="stj"><button class="bt sm g" data-uc="0" ${T(
      m ? `Učí se: ${m.name}` : 'Učení stojí',
      m ? 'Pak tu práci zvládne i bez něj a mistr může jít s tebou.'.replace('bez něj', m.f ? 'bez ní' : 'bez něj') : procStoji(q) + '.',
      m ? [['vyučení za', dni(m, q.uci.p), 1]] : [],
      q.job === 'prodava' ? 'Dalším klikem učení skončí. U pultu zůstane.' : 'Dalším klikem učení skončí.'
    )}>${ic('book')}${m ? `Učí ${q.f ? 'ji' : 'ho'} ${k(m)}` : 'Učení stojí'}</button></span>`;
  const L = mistri(q),
    // vyučený se svého řemesla drží: kdo umí něco líp, toho jde pustit k tomu
    lip = q.vyuc && q.job === q.vyuc && naCo(q.dov) !== q.vyuc ? naCo(q.dov) : '';
  return L.length || lip
    ? `<span class="stj ${L.length + +!!lip > 1 ? 'rem' : ''}">${
        lip
          ? `<button class="bt sm" data-uc="0" ${T(`Pustit ${PAK[lip]}`, 'Teď zůstává u řemesla, které se tu naučil[|a]. Klikem půjde dělat to, co umí nejlíp.'.replace('[|a]', q.f ? 'a' : ''), [['umí', Math.round(q.dov?.[PRACED[lip]] || 0)]])}>${ic(JOBS[lip][1])}Pustit ${PAK[lip]}</button>`
          : ''
      }${L.map(({ m, p, umi }) =>
        umi
          ? `<button class="bt sm" data-uc="${p}:${m.id}" ${T(`Ať jde ${PAK[p]}`, 'Umí to dost, učit se nemusí. U té práce pak zůstane.', [['umí teď', Math.round(q.dov?.[PRACED[p]] || 0)]])}>${ic(JOBS[p][1])}Ať jde ${PAK[p]}</button>`
          : `<button class="bt sm" data-uc="${p}:${m.id}" ${T(
              `Naučit ${PAK[p]}`,
              `Bude dělat totéž co ${m.name} a naučí se to ${U_MISTRA}× rychleji. Potom u té práce zůstane.`,
              [
                ['umí teď', Math.round(q.dov?.[PRACED[p]] || 0)],
                ['vyučení za', dni(m, p), 1]
              ]
            )}>${ic(JOBS[p][1])}Naučit ${PAK[p]}</button>`
      ).join('')}</span>`
    : '';
}
/** K čemu ta dovednost u parťáka opravdu je: co s ní udělá doma, na které výpravě rozhoduje a co dá na cestách. */
export const kCemu = (d: Dov, f?: 1 | boolean): string => {
  // co si doma nikdo sám nevybere, to se neslibuje
  const doma = Object.keys(PRACED)
      .filter(k => PRACED[k] === d && naCo({ [d]: 1 }) === k)
      .map(k => JOBS[k][0].toLowerCase()),
    ven = (Object.keys(VYPRAVY) as TypV[]).filter(t => VYPRAVY[t].dov === d).map(t => VYPRAVY[t].cs.toLowerCase());
  return (
    [
      doma.length && `Doma: ${doma.join(', ')}.`,
      ven.length && `Výprava: ${ven.join(', ')}.`,
      d === 'tez' && 'V boji víc vydrží a zblízka líp trefí.',
      d === 'str' && 'V boji líp trefí na dálku.',
      RADI.has(d) && 'Když jde s tebou, poradí s opravami ve městech.',
      d === 'mec' && 'Stroje na dvoře jedou rychleji, ať doma dělá cokoliv.',
      d === 'riz' && 'Za volantem na trase se spíš vyhne přepadení.'
    ]
      .filter(Boolean)
      .join(' ') || `Zatím ji nemá kde použít. ${f ? 'Naučila' : 'Naučil'} se ji dřív.`
  );
};
/** Totéž v číslech, spočítané stejně jako ve hře. */
const umiR = (d: Dov, q: Crew): [string, string, number?][] => {
  const v = q.dov?.[d] || 0;
  return [
    ...((Object.keys(VYPRAVY) as TypV[]).some(t => VYPRAVY[t].dov === d) && v >= 1
      ? [['výpravě přinese, když je v tom nejlepší', `+${Math.round((v / 90) * 100)} %`, 1] as [string, string, number]]
      : []),
    ...(d === 'riz' && v >= 1 ? [['přepadení na trase', `−${Math.round(Math.min(100, v) / 2.5)} %`, 1] as [string, string, number]] : [])
  ];
};
/** Co z něj v té práci bude, jedním krátkým číslem. */
export const vynos = (G: any, q: Crew, j: string): string => {
  const k = seProudem(q, j, G.c),
    P = j === 'hleda' ? proud(G.c) : 1;
  if (!k) return q.vyp === 'pan' ? 'není doma' : q.vyp ? 'je na cestě' : 'stůně';
  return (
    {
      hleda: `asi ${n1(1.15 * (P + k))} věcí denně`,
      hlida: `obrana +${Math.round(11 * k)}`,
      pestuje: G.c.stations.truhlik ? `+${Math.max(1, Math.round(G.c.stations.truhlik * k))} jídla denně` : 'chybí zahrádka',
      leci: `+${Math.round(14 * k)} zdraví ráno`,
      opravuje: `spraví ${mn(Math.ceil(2 * k), 'věc', 'věci', 'věcí')} denně`,
      vyrabi: `stroje +${Math.round(10 * k)} %`,
      vari: `jídla ubude o ${Math.min(50, Math.round(22 * k))} % míň`,
      prodava: S.kram?.m === G.c.id ? `v krámu, um ×${n1(k)}` : `asi ${Math.round(6.5 * k * zakazniku(G))} ₽ denně`
    } as Record<string, string>
  )[j];
};
/** Kde bude při nájezdu stát: rozsvícené je, kam opravdu půjde, a klikem se to dá určit. */
function stanoviste(G: Hra, q: Crew): string {
  const h = G.hlidkaTed().find(x => x.q === q);
  if (!h) return '';
  const V = G.veze(),
    jde = { vez: V.length > 0, brana: true, okno: G.oknaHlidky().length > 0 },
    ne = { vez: 'Na dvoře žádná strážní věž nestojí.', brana: '', okno: 'V tomhle vchodě nemáš byt s oknem na dvůr.' };
  return `<span class="stj">${(['vez', 'brana', 'okno'] as const)
    .map(k => {
      // věž, na kterou by šel: ta jeho, jinak první volná
      const s = stanovisteV(k, V[Math.min(V.length - 1, h.kde === 'vez' ? h.i : G.hlidkaTed().filter(x => x.kde === 'vez').length)]);
      return `<button class="bt sm ${h.kde === k ? 'g' : ''}" data-stoj="${k}" ${jde[k] ? '' : 'disabled'} ${T(
        MISTA[k][0],
        jde[k] ? MISTA[k][2] : ne[k],
        jde[k]
          ? [
              ['dostřelí na', Math.round(s.dost) + ' m'],
              ['trefí', Math.min(100, Math.round((s.tref + q.lvl * 0.05) * 100)) + ' %'],
              ['ran za minutu', Math.round(120 / (s.cad[0] + s.cad[1]))]
            ]
          : [],
        q.stoji === k
          ? h.kde === k
            ? 'Tady má stát. Dalším klikem si vybere sám.'.replace('sám', q.f ? 'sama' : 'sám')
            : 'Chtěl' + (q.f ? 'a' : '') + ' sem, ale je tu plno.'
          : ''
      )}>${ic(IKONY_M[k])}${MISTA[k][0]}</button>`;
    })
    .join('')}${h.kde === 'zaloha' ? `<em ${T('V záloze', MISTA.zaloha[2])}>v záloze</em>` : ''}</span>`;
}
const IKONY_M = { vez: 'vez', brana: 'door', okno: 'window' };
const SLOTY: [Slot, string, string][] = [
  ['zbran', 'Zbraň', 'sword' as string],
  ['hlava', 'Hlava', 'head'],
  ['telo', 'Kabát', 'body'],
  ['vesta', 'Vesta', 'armor']
];
/** Jak dlouho ještě poleží. */
const lezeni = (q: Crew) => {
  const h = Math.max(1, Math.ceil((kdyVstane(q) - S.t) / 60));
  return h < 36 ? mn(h, 'hodinu', 'hodiny', 'hodin') : dni(Math.round(h / 24));
};
/** Parta má dvě stránky: lidi po jednom a nástěnku, kdo s kým. */
let nast = false;
export function lideTab(ui: Ui, host0: HTMLElement, kdo = '') {
  // slib, který už platí, jde na kartě uzavřít hned
  vUkolech.stav(ui.G as any);
  const sam = vsichni().length < 2,
    hrat = spoluhraci(ui.G as any).length
      ? `<button class="bt sm" data-karty style="margin-left:auto" ${T('Zahrát karty', 'Durak s partou. Sblíží vás to.')}>${ic('karty')}Karty</button>`
      : '';
  if (sam && !hrat) return lidePoJednom(ui, host0, kdo);
  if (sam) nast = false;
  const kresli = (id = kdo) => {
    host0.innerHTML = `<div class="vzp">${(sam
      ? []
      : [
          ['', 'people', 'Lidé'],
          ['1', 'love', 'Kdo s kým']
        ]
    )
      .map(([k, i, cs]) => `<button class="bt sm ${!!k === nast ? 'g' : ''}" data-nast="${k}">${ic(i)}${cs}</button>`)
      .join('')}${hrat}</div><div class="ldh"></div>`;
    const h = host0.querySelector('.ldh') as HTMLElement;
    if (nast) vztahyTab(ui, h, id => ((nast = false), kresli(id)));
    else lidePoJednom(ui, h, id);
    host0.querySelector('.vzp')!.addEventListener('click', ev => {
      if ((ev.target as HTMLElement).closest('[data-karty]')) return (ev.stopPropagation(), karty(ui));
      const b = (ev.target as HTMLElement).closest('[data-nast]') as HTMLElement | null;
      if (!b) return;
      ev.stopPropagation();
      nast = !!b.dataset.nast;
      audio.sfx('paper', { vol: 0.4 });
      kresli();
    });
  };
  kresli();
}
function lidePoJednom(ui: Ui, host: HTMLElement, kdo = '') {
  const G = ui.G,
    c = G.c;
  let i = Math.max(
      0,
      // hlídač před domem má před jménem h
      [...S.parta, ...c.crew].findIndex(q => q.id === kdo || 'h' + q.id === kdo)
    ),
    slot: Slot | '' = '',
    /** lepší kus by byl, ale místo drží něco zamčeného nebo pojmenovaného */ nechal = false,
    /** ukázat i to, co by se do dvou řad nevešlo */ vsechny = false,
    /** koho se chystá propustit (i s tím, kdo by odešel s ním): potvrzení platí jen pro něj */ pryc = '',
    /** čí karta je zrovna vidět */ vKarte = '';
  /** kdo půjde na výpravu */ const jdou = new Set<string>();
  const usklad = () => nadosah(G as any),
    kam = (q: Crew): St[] => kamVeci(G as any, q),
    zas = () => (usklad() ? [S.inv, S.store] : [S.inv]);
  const krestni = (y: Crew) => y.name.split(' ')[0];
  /** Proč na něj hráč zrovna nedosáhne: je v zajetí, na výpravě, nebo doma a hráč ne. */
  const daleko = (y: Crew): string => {
    const z = kdeJe(G as any, y);
    return z && `${krestni(y)} ${z}`;
  };
  const klicPryc = (y: Crew) => y.id + '|' + (manzel(y)?.id || '');
  const L = () => [...S.parta, ...c.crew],
    draw = () => {
      const A = L();
      i = clamp(i, 0, Math.max(0, A.length - 1));
      const q = A[i],
        zv = (S.zver || [])
          .map(
            z =>
              `<div class="zv" ${T(z === 'pes' ? 'Pes' : 'Kočka', z === 'pes' ? 'Štěká, než někdo přijde. Za dva dny sní asi kus masa nebo ryby, a když není, zbytky od stolu.' : 'Chytá krysy a zlepšuje náladu.')}>${ic(z === 'pes' ? 'dog' : 'cat')}${z === 'pes' ? 'Pes hlídá dveře' : 'Kočka se drží u kamen'}</div>`
          )
          .join('');
      if (!q) {
        const jinde = vsichni().length;
        host.innerHTML = `<div class="sam0">${
          jinde
            ? prazdno('people', 'Tady s tebou nikdo není', vypravy().length ? 'Parta je venku na výpravě.' : 'Tvoji lidé jsou v jiném městě.')
            : prazdno('people', 'Zatím jsi ' + (S.zena ? 'sama' : 'sám'), 'Lidi potkáš u sudů a v bytech. Kdo ti věří, přidá se.')
        }${vypravy().length ? `<div class="ld jen">${vypr()}</div>` : ''}${zv}</div>`;
        return;
      }
      const cl = S.lide[q.id],
        s1 = (q.ver ?? 50) | 0,
        ven = S.parta.includes(q),
        bydli = maDomov(c),
        zdr = stavZdravi(G, q),
        man = manzel(q),
        // ošetřit jde jen toho, kdo je na dosah
        pec = daleko(q) ? null : osetreni(G, q),
        // na vlastním dvoře se na ně dá zavolat, přes celé město ne
        doma = G.isHome() || G.naDvore(),
        nejde = procNejde(G as any, q),
        [nal, nic] = naladaCs(q),
        // seznam zůstane tam, kam ho hráč posunul
        kde = ['.lsx', '.ls'].map(k => host.querySelector(k)).map(x => [x?.scrollTop || 0, x?.scrollLeft || 0]),
        // a karta taky, dokud je na ní pořád týž člověk: pod myší se nesmí vyměnit tlačítko
        karta = vKarte === q.id ? host.querySelector('.dt')?.scrollTop || 0 : 0;
      vKarte = q.id;
      host.innerHTML = `<div class="ld"><div class="ls"><div class="lsx">${A.map((x, j) => {
        const v = x.ver ?? 50,
          st = [lezi(x) ? 'bandage' : '', v < 20 ? 'exit' : '', x.prani ? 'heart' : ''].filter(Boolean);
        return `<button class="lr ${j === i ? 'on' : ''}" data-l="${j}">${por(x.por, true)}<span><b>${x.name}</b><small>${ic(x.vyp === 'pan' ? 'zamek' : x.vyp ? 'kompas' : S.parta.includes(x) ? 'walk' : JOBS[praceTed(x)]?.[1] || 'hand')}${
          x.vyp === 'pan'
            ? 'odvedli ' + (x.f ? 'ji' : 'ho')
            : x.vyp
              ? kdePryc(x)
                  .replace(/^je /, '')
                  .replace(/^se veze/, 'veze se')
              : lezi(x)
                ? 'stůně'
                : S.parta.includes(x)
                  ? 'jde s tebou'
                  : jobsCs(praceTed(x))
        } · ${x.lvl}. úr.</small><div class="vr"><i style="width:${v}%;background:${v < 25 ? '#c0502e' : v < 50 ? '#c9a24a' : '#8fae4a'}"></i></div></span><span class="st">${st.map(k => ic(k)).join('')}</span></button>`;
      }).join(
        ''
      )}${zv}</div>${S.parta.length ? `<div class="vpr"><h4>${ic('swords')}V boji</h4>${prepinacRozkazu(true)}</div>` : ''}${vypr()}</div><div class="dt pp"><div class="fo3">${por(q.por)}</div><div><h3>${q.name}<small>${cl ? prace(cl) + ', ' : ''}${q.vek ? q.vek + ' let' : ''}</small></h3><div class="rch">${(
        q.rysy || []
      )
        .map(r =>
          q.zn?.includes(r)
            ? `<span class="chp" ${T(rysJm(r, q.f), veta(RYS[r].t, q.f))}>${ic(RYS[r].ic)}${rysJm(r, q.f)}</span>`
            : `<span class="chp no" ${T('Neznámá povaha', 'Časem vyjde najevo.')}>${ic('dice')}?</span>`
        )
        .join(
          ''
        )}</div><div class="rch"><span class="chp" ${vernostTip(ui, q, A)}>${ic('heart2')}věrnost ${s1}</span><span class="chp" ${T('Nálada', 'Mění, jak dobře pracuje.')}>${ic(nic)}${nal}</span><span class="chp" ${T(q.lvl + '. úroveň', 'Roste prací a bojem.', [['do další', Math.max(0, Math.round(naUroven(q.lvl) - (q.xp || 0)))]])}>${ic('star')}${q.lvl}. úroveň</span>${lezi(q) ? `<span class="chp" style="background:#8c2f1c" ${T('Stůně', 'Nepracuje a nebojuje. S ošetřovnou a doktorem je už počítáno, obvaz to může zkrátit.')}>${ic('bandage')}stůně ještě ${lezeni(q)}</span>` : `<span class="chp" ${zdr[0] < zdr[1] * 0.5 ? 'style="background:#8c2f1c"' : ''} ${T('Zdraví', 'Hojí se samo, nejvíc spánkem. Ošetřovna to zrychlí, obvaz pomůže hned.')}>${ic('plus')}${zdr[0]} / ${zdr[1]}</span>`}</div><div class="dvd">${(
        Object.entries(q.dov || {}) as [Dov, number][]
      )
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(
          ([d, v]) =>
            `<div ${T(
              DOVCS[d],
              kCemu(d, q.f),
              umiR(d, q)
            )}>${ic(DOV[d].ic)}<span>${DOVCS[d]}</span><u><i style="width:${v}%"></i></u><b>${Math.round(v)}</b></div>`
        )
        .join('')}</div></div>${ven ? '' : delaCo(G, q)}<div class="vyb" data-komu="${q.id}">${SLOTY.map(([sl, n, k]) => {
        const s = q.eq?.[sl];
        return `<div class="sl ${slot === sl ? 'on' : ''}" data-s="${sl}" ${s ? '' : T(sl === 'zbran' ? 'Vlastní páčidlo' : n, (sl === 'zbran' ? `Rána ${it(VLASTNI).dmg!.join('–')}. ` : '') + 'Klikni a vyber, co má nosit.' + (sl === 'zbran' ? ' Náboje si shání sám.'.replace('sám', q.f ? 'sama' : 'sám') : ''))}>${s ? ui.proKoho(q, () => itm(s, 'e' + sl)) : `<span class="g">${ic(k === 'sword' ? 'crow' : k)}</span>`}</div>`;
      }).join('')}${
        slot || q.vyp || !(ven ? usklad() : doma)
          ? ''
          : `<button class="bt" data-vyzb="jeden" ${T('Vybavit', `Dá ${q.f ? 'jí' : 'mu'} ze skladu, co je lepší než to, co má. Zamčené a pojmenované věci nechá být.`)}>${ic('armor')}Vybavit</button>${A.length > 1 ? `<button class="bt" data-vyzb="vse" ${T('Vybavit všechny', 'Nejdřív ty, co jdou s tebou.')}>${ic('people')}Všechny</button>` : ''}`
      }${
        slot
          ? `<div class="gr">${
              videt(slot)
                .map((s, j) => ui.proKoho(q, () => itm(s, 'v' + j, 's', zamek(s))))
                .join('') || '<span class="mono" style="color:var(--t2)">Nic takového nemáš.</span>'
            }</div>${q.eq?.[slot] ? `<button class="bt sm" data-sund style="margin-top:6px">${ic('crate')}Sundat ${kam(q) === S.inv ? 'do batohu' : 'do skladu'}</button>` : ''}${
              videt(slot).length < vhodne(slot).length || (vsechny && vhodne(slot).length > 14)
                ? `<button class="bt sm" data-vsech style="margin-top:6px">${vsechny ? 'Jen nejlepší' : `Ukázat dalších ${vhodne(slot).length - 12}`}</button>`
                : ''
            }`
          : ''
      }</div>${q.vyp === 'pan' ? '' : prani(q)}<div class="cn">${q.vyp === 'pan' && kdoDrzi(q.id) == null ? `<span class="mono" style="color:var(--t2);display:inline-flex;align-items:center;gap:6px;align-self:center;white-space:nowrap">${ic('door')}Na cestě domů</span>` : q.vyp === 'pan' ? `<button class="bt g" data-c="zpet" ${T('Dostat zpátky', 'Zaplatit, dojít si, nebo počkat.')}>${ic('door')}Dostat zpátky</button>` : ''}<button class="bt" data-c="mluv" ${daleko(q) ? 'disabled' : ''} ${T('Promluvit', !daleko(q) ? 'Zeptat se, dát dárek, zahrát karty nebo si sednout k čaji.' : q.vyp ? daleko(q) + '.' : `Musíš se za ${q.f ? 'ní' : 'ním'} zastavit doma.`)}>${ic('talk')}Promluvit</button><button class="bt ${ven ? '' : 'g'}" data-c="ven" ${nejde ? 'disabled' : ''} ${T(ven ? 'Nechat doma' : 'Vzít s sebou', nejde || (ven ? (c.id === domov() ? 'Zůstane doma a pomůže tam, kde je třeba.' : 'Vrátí se domů po svých.') : 'Bojuje po tvém boku.'), [['venku', `${S.parta.length} z ${kolikParty()}`]])}>${ic(ven ? 'home' : 'walk')}${ven ? 'Nechat doma' : 'Vzít s sebou'}</button>${pec ? `<button class="bt ${pec.s && !pec.zbyt ? 'g' : ''}" data-c="osetri" ${pec.s && !pec.zbyt ? '' : 'disabled'} ${T('Ošetřit', pec.zbyt ? pec.zbyt[0].toUpperCase() + pec.zbyt.slice(1) + '. Obvazy si nech.' : lezi(q) ? 'Vstane z postele dřív.' : 'Přidá mu zdraví hned.'.replace('mu', q.f ? 'jí' : 'mu'), pec.s && !pec.zbyt ? [[pec.cizi ? 'ubude ze zásilky' : 'ubude', it(pec.s).cs.toLowerCase(), pec.cizi ? -1 : 0], lezi(q) ? ['vstane o', `${pec.hod} h dřív`, 1] : ['zdraví', '+' + pec.hp, 1]] : [], pec.s ? undefined : 'Chybí obvaz, zelenka, penicilin nebo lékárnička.')}>${ic('bandage')}${pec.cizi && !pec.zbyt ? 'Ošetřit ze zásilky' : 'Ošetřit'}</button>` : ''}${
        q.vyp === 'pan'
          ? ''
          : `<button class="bt r" data-c="pryc" style="margin-left:auto" ${q.vyp || man?.vyp ? 'disabled' : ''} ${T(
              'Poslat pryč',
              man ? `Odejde navždy a s ${q.f ? 'ní' : 'ním'} i ${krestni(man)}. Jsou svoji.` : 'Odejde navždy. Co má od tebe na sobě, to ti nechá.',
              [],
              q.vyp || man?.vyp ? `${krestni(q.vyp ? q : man!)} ${kdePryc(q.vyp ? q : man!)}. Nejdřív se musí vrátit.` : undefined
            )}>${ic('exit')}${pryc === klicPryc(q) ? (man ? 'Opravdu oba?' : 'Opravdu?') : 'Poslat pryč'}</button>`
      }</div></div></div>`;
      ['.lsx', '.ls'].forEach((k, j) => Object.assign(host.querySelector(k)!, { scrollTop: kde[j][0], scrollLeft: kde[j][1] }));
      const dt = host.querySelector('.dt');
      if (dt && karta) dt.scrollTop = karta;
    },
    /** Kdo je venku a koho poslat dál. */
    vypr = (): string => {
      const V = vypravy(),
        max = kolikVyprav(),
        D = c.crew.filter(x => !x.vyp);
      // kdo mezitím odešel s hráčem, onemocněl nebo je pryč, ten vybraný není
      for (const id of [...jdou]) if (!D.some(x => x.id === id && !lezi(x) && !slibena(id))) jdou.delete(id);
      const P = D.filter(x => jdou.has(x.id));
      if (!max)
        return c.crew.length
          ? `<div class="vpr zam" ${T('Výprava', 'Parta vyrazí bez tebe: pro materiál, jídlo, rubly, nebo hledat nová místa.', [], 'Naučíš se to u Velení 50.')}><h4>${ic('locked')}Výprava<small>Velení 50</small></h4></div>`
          : '';
      return `<div class="vpr"><h4>${ic('kompas')}Výprava${V.length < max && D.length ? `<small>${P.length ? mn(P.length, 'jde', 'jdou', 'jde') : 'kdo půjde?'}</small>` : ''}</h4>${V.map(
        v => {
          const Q = clenove(v);
          return `<div class="vpv" ${T(VYPRAVY[v.typ].cs, Q.map(x => x.name).join(', '), [['vrátí se', kdyZpet(doNavratu(v))]])}>${ic(VYPRAVY[v.typ].ic)}${Q.map(x => por(x.por, true)).join('')}<span>${kdyZpet(doNavratu(v))}</span></div>`;
        }
      ).join('')}${
        V.length < max && D.length
          ? `<div class="vpl">${D.map(x => {
              const sl = slibena(x.id),
                st = lezi(x) || sl;
              return `<button data-vj="${x.id}" class="${jdou.has(x.id) ? 'on' : ''}" ${st ? 'disabled' : ''} ${T(
                x.name,
                sl
                  ? `Čeká, až ${x.f ? 'ji' : 'ho'} odvezeš, jak máš slíbeno.`
                  : st
                    ? 'Stůně, nikam nemůže.'
                    : jdou.has(x.id)
                      ? 'Půjde. Kliknutím zůstane doma.'
                      : 'Kliknutím půjde taky.',
                // na čem u které výpravy záleží, ne to, co umí nejlíp doma
                (Object.keys(VYPRAVY) as TypV[]).map(t => [
                  `${VYPRAVY[t].cs.toLowerCase()}: ${DOVCS[VYPRAVY[t].dov].toLowerCase()}`,
                  Math.round(x.dov?.[VYPRAVY[t].dov] || 0)
                ])
              )}>${por(x.por, true)}</button>`;
            }).join('')}</div><div class="vpt">${(Object.keys(VYPRAVY) as TypV[])
              .map(t => {
                const Y = VYPRAVY[t],
                  n = P.length ? nebezpeci(c, t, P) : 0,
                  // okolí, které už hráč zná celé, žádné nové místo nevydá: řekne se to dřív, než vezmou jídlo
                  vse = t === 'pruzkum' && !zbyvaMist(c.id);
                return `<button data-vt="${t}" ${P.length ? '' : 'disabled'} ${T(
                  Y.cs,
                  vse ? 'Všechna místa v okolí už znáš, nové nenajdou.' : Y.t,
                  [
                    ['přinesou', vse ? 'jen drobnosti' : Y.co],
                    ['vrátí se', kdyZpet(navratPo(t))],
                    P.length
                      ? ((b): [string, string, number?] => [
                          DOVCS[Y.dov].toLowerCase() + ', počítá se nejlepší',
                          `${b.name.split(' ')[0]} +${Math.round(((b.dov?.[Y.dov] || 0) / 90) * 100)} %`,
                          (b.dov?.[Y.dov] || 0) >= 1 ? 1 : 0
                        ])([...P].sort((a, b) => (b.dov?.[Y.dov] || 0) - (a.dov?.[Y.dov] || 0))[0])
                      : ['rozhoduje', DOVCS[Y.dov].toLowerCase()],
                    ...(P.length
                      ? ([
                          ...((o): [string, string, number?][] => (o > 0 ? [['zbraně a pancíře', `nebezpečí −${o} %`, 1]] : []))(
                            nebezpeci(c, t, P, true) - n
                          ),
                          ['nebezpečí', n + ' %', n > 25 ? -1 : 0],
                          ['jídlo s sebou', jidloVypravy(t, P) + '×']
                        ] as [string, string, number?][])
                      : [])
                  ],
                  P.length ? 'Nebezpečí srazí víc lidí, zkušenost, lepší zbraň a pancíř.' : 'Nejdřív nahoře vyber, kdo půjde.'
                )}>${ic(Y.ic)}<b>${Y.cs}</b><small class="${n > 25 ? 'zle' : ''}">${P.length ? `riziko ${n} %` : vse ? 'už nic nového' : Y.co}</small></button>`;
              })
              .join('')}</div>`
          : ''
      }</div>`;
    },
    vhodne = (sl: Slot, q = L()[i]) =>
      zas()
        .flat()
        .filter(s => it(s).slot === sl)
        // zamčené až na konec, ať nezakryjí to, co se dát dá; jinak ve stejném pořadí, v jakém vybírá Vybavit
        .sort((a, b) => +(jeZam(a) || !!a.jm) - +(jeZam(b) || !!b.jm) || proDruha(sl, q)(a, b)),
    /** Dvě řady nejlepších věcí, zbytek na kliknutí. Kvůli jednomu dvěma kusům se nic neschovává. */
    videt = (sl: Slot) => {
      const V = vhodne(sl);
      return vsechny || V.length <= 14 ? V : V.slice(0, 12);
    },
    /** Sundanou věc odloží tam, kam patří; do plného vlaku se už nevejde, tak zůstane hráči v batohu. */
    odloz = (L: St[], s: St) => {
      const plno = L === S.store && vejde('sklad', s.i) < 1;
      add(plno ? S.inv : L, s);
      if (plno) ui.toast(`Vlak je plný, ${it(s).cs} je v batohu`, 'bag');
    },
    /** Oblékne člověku věc z hromádky; co měl, jde do skladu. */
    oblec = (q: Crew, sl: Slot, s: St, z: St[]): boolean => {
      const y = take(z, s, 1);
      if (!y) return false;
      const o = (q.eq ||= {})[sl];
      if (o) odloz(kam(q), o);
      else if (!(q.obl ||= []).includes(sl)) {
        // první kousek na každé místo potěší, převlékání už ne
        q.obl.push(sl);
        q.ver = clamp((q.ver ?? 50) + 6, 0, 100);
      }
      q.eq[sl] = y;
      return true;
    },
    /** To nejlepší ze skladu na každé místo. Zamčené a pojmenované věci nechá být, ať leží ve skladu, nebo je má na sobě. */
    vyzbroj = (q: Crew): number => {
      let n = 0;
      if (!usklad()) return 0;
      for (const [sl] of SLOTY) {
        const ma = q.eq?.[sl],
          s = lepsiNaDruha(sl, S.store, ma, q);
        if (!s) continue;
        if (ma && (ma.jm || jeZam(ma))) nechal = true;
        else if (oblec(q, sl, s, S.store)) n++;
      }
      return n;
    },
    podekuj = (q: Crew) => ui.toast(q.name.split(' ')[0] + (pribyloVer() ? ': věrnost +' + pribyloVer() : ' ti děkuje'), 'heart', 1),
    prani = (q: Crew): string => {
      const k = S.lide[q.id];
      if (!k || !k.prani || k.prani === 'prace') return '';
      const u = ukolOd(k.id),
        p = k.prani,
        // co chce, stojí na kartě celé, ne až ve vysvětlivce tlačítka
        radek = (cs: string, tl: string) =>
          `<div class="prn">${ic(PRN[p].ic)}<p><b>${veta(PRN[p].cs, k.f)}</b><span>${cs}</span></p><em ${verNavic(q) ? T('Věrnost', 'O tolik víc ti bude věřit, až to splníš.') : T('Věrnost je plná', 'Víc už ti věřit nemůže, ale potěší to.')}>${ic('heart')}${verNavic(q) ? '+' + verNavic(q) : 'plná'}</em>${tl}</div>`;
      if (u && !u.hot) {
        const n = u.mesto === S.city ? kamByt(ui, u.key) : null;
        return radek(
          `Slíbeno: ${ukolCs(u)}${u.kde ? ' · ' + u.kde : ''}`,
          `<button class="bt" data-c="kam" ${n ? T(n.cs, n.t) : T('Zápisník', 'Všechny sliby a kam vedou.')}>${ic(n ? n.ic : 'note')}${n ? n.cs : 'Zápisník'}</button>`
        );
      }
      if (u?.hot) return radek(ukolCs(u), `<button class="bt g" data-c="hotovo">${ic('check')}Je to hotové</button>`);
      const vec = p === 'vec' || p === 'lek' ? k.pn! : p === 'spolecnost' ? 'caj' : '',
        dluh = p === 'dluh',
        // hrob se kope venku: bez náčiní to nejde
        kopNe = p === 'hrob' ? bezNacini(G as any) : '',
        // k čaji se sedá stejně jako v rozhovoru: stejný čas, stejné teplo a chce to oheň
        cajNe = p === 'spolecnost' ? moznostiDruh(G as any, q, 'spolu').find(m => m.id === 'caj')?.off : '',
        mam = vec ? zRuky(zas(), vec) : 0,
        drzi = vec ? proNedam(zas(), vec) : '',
        // dluh se zaplatí a hrob vykope i bez něj, čaj ani slib ne
        pryc = p === 'dluh' || p === 'hrob' ? '' : daleko(q),
        ma = vec ? mam > 0 : dluh ? S.rub >= +k.pn! : !kopNe,
        jm = dluh ? `Zaplatit ${k.pn} ₽` : p === 'hrob' ? 'Vykopat hrob' : 'Slíbit',
        // přání, na které je potřeba město, počká, až v něm hráč bude
        kdy = slibNe(k, G);
      const chce = p === 'spolecnost' ? 'Posadit se spolu u čaje. ' : `Chce: ${it(vec || 'caj').cs.toLowerCase()}. `;
      if (pryc)
        return radek(
          vec ? chce : praniJak(k),
          `<button class="bt" disabled ${T(vec ? 'Dát' : jm, '', [], pryc + (q.vyp ? '. Počká to, až se vrátí.' : '. Vyřídíš to tam.'))}>${ic(q.vyp ? 'kompas' : 'home')}${q.vyp ? 'Až se vrátí' : 'Až doma'}</button>`
        );
      if (kdy)
        return radek(
          praniJak(k),
          `<button class="bt" disabled ${T(jm, 'Přání počká. Splnit se dá jen ve městě.')}>${ic('kompas')}${kdy[0].toUpperCase() + kdy.slice(1)}</button>`
        );
      if (vec && !ma)
        return radek(
          chce +
            (drzi
              ? drzi[0].toUpperCase() + drzi.slice(1) + '.'
              : usklad()
                ? 'Nemáš to u sebe ani ve skladu.'
                : volne(S.store, vec)
                  ? 'U sebe to nemáš, leží doma ve skladu.'
                  : 'Nemáš to u sebe.'),
          `<button class="bt" data-c="sehnat" data-v="${vec}" ${T('Kde sehnat', `${it(vec).cs}: kde se dá najít, koupit nebo vyrobit.`)}>${ic('search')}Kde sehnat</button>`
        );
      if (p === 'spolecnost')
        return radek(
          `${chce}${cajNe ? cajNe[0].toUpperCase() + cajNe.slice(1) + '.' : 'Máš na něj.'}`,
          `<button class="bt ${cajNe ? '' : 'g'}" data-c="prani" ${cajNe ? 'disabled' : ''} ${T('Uvařit čaj', 'Zahřeje oba. Dvacet minut u ohně.', [['čaje zbude', mam - 1]], cajNe || undefined)}><span class="it s" style="width:30px;height:30px;margin:-4px 0">${im('caj')}</span>Uvařit čaj</button>`
        );
      // poslední kus patří zákazníkovi: stejně jako v rozhovoru to jedním klikem nejde
      const cizi = !!vec && zeZasilky(vec, 1) > 0;
      if (vec)
        return radek(
          cizi ? `${chce}Máš, ale patří k zakázce.` : `${chce}Máš to.`,
          `<button class="bt ${cizi ? '' : 'g'}" data-c="${cizi ? 'mluv' : 'prani'}" ${T('Dát', cizi ? 'Vezeš to na zakázku. Dát se to dá v rozhovoru, a tam uvidíš, o co přijdeš.' : 'Ubude ti jeden kus.', [['zbude', mam - 1]])}><span class="it s" style="width:30px;height:30px;margin:-4px 0">${im(vec)}</span>Dát: ${it(vec).cs}</button>`
        );
      return radek(
        dluh ? `Dluží ${k.pn} ₽. ${praniJak(k)}` : praniJak(k),
        `<button class="bt" data-c="prani" ${ma ? '' : 'disabled'} ${T(
          jm,
          dluh ? 'Zaplatíš to hned ze svého.' : p === 'hrob' ? 'Zabere to hodinu a půl a unaví.' : 'Zapíše se to do zápisníku a na mapě uvidíš kam.',
          dluh ? [['máš', Math.floor(S.rub) + ' ₽']] : [],
          ma ? undefined : dluh ? `Nemáš ${k.pn} ₽.` : kopNe[0].toUpperCase() + kopNe.slice(1) + '.'
        )}>${ic(dluh ? 'coin' : p === 'hrob' ? 'hrob' : 'heart')}${jm}</button>`
      );
    };
  host.onclick = ev => {
    const t = ev.target as HTMLElement,
      f = (s: string) => t.closest(s) as HTMLElement | null;
    let x = f('[data-l]');
    ev.stopPropagation();
    // „Opravdu?“ platí jen pro další klik na totéž tlačítko, cokoliv jiného ho ruší
    const chtel = pryc;
    if (t.closest('button,[data-s],.it')) pryc = '';
    const q = L()[i];
    if (x) {
      i = +x.dataset.l!;
      slot = '';
      audio.sfx('paper', { vol: 0.35 });
      return draw();
    }
    if (!q) return;
    if ((x = f('[data-a^="rz:"]'))) {
      nastavRozkaz(x.dataset.a!.slice(3) as Rozkaz);
      audio.sfx('click');
      return draw();
    }
    if (f('[data-kzahradce]')) return void ui.base('stavba');
    if ((x = f('[data-uc]'))) {
      const [p, ...u] = x.dataset.uc!.split(':'),
        m = mistri(q).find(y => y.m.id === u.join(':') && y.p === p);
      if (m?.umi) dejPraci(q, p);
      else if (m) doUceni(q, m.m, p);
      else zUceni(q);
      audio.sfx('paper', { vol: 0.5 });
      G.save();
      return draw();
    }
    if ((x = f('[data-vj]'))) {
      const id = x.dataset.vj!;
      if (jdou.has(id)) jdou.delete(id);
      else if (jdou.size < 3) jdou.add(id);
      else ui.toast('Nejvýš tři', 'people', -1);
      audio.sfx('click');
      return draw();
    }
    if ((x = f('[data-vt]'))) {
      const z = vysli(
        G as any,
        x.dataset.vt as TypV,
        c.crew.filter(y => jdou.has(y.id) && !y.vyp)
      );
      if (z) return ui.toast(z, 'x', -1);
      jdou.clear();
      G.oblecParty?.();
      audio.sfx('door');
      ui.toast('Vyrazili', 'kompas', 1);
      return draw();
    }
    if (f('.gr .it[data-k]') || f('[data-s]') || f('[data-vyzb="jeden"]')) {
      const z = daleko(q);
      if (z) {
        slot = '';
        ui.toast(z + (q.vyp === 'pan' ? '' : q.vyp ? ', výbavu má s sebou' : '. Výbavu změníš tam'), 'people', -1);
        return draw();
      }
    }
    if (f('[data-vsech]')) return ((vsechny = !vsechny), draw());
    if ((x = f('.gr .it[data-k]')) && slot) {
      const s = vhodne(slot)[+x.dataset.k!.slice(1)],
        z = zas().find(z => z.includes(s));
      if (s && jeZam(s)) return ui.toast('Je to zamčené. Odemkneš v batohu', 'zamek', -1);
      if (s && z && oblec(q, slot, s, z)) {
        audio.sfx('loot');
        G.oblecParty?.();
      }
      slot = '';
      return draw();
    }
    if ((x = f('[data-stoj]'))) {
      const k = x.dataset.stoj as NonNullable<Crew['stoji']>;
      if (q.stoji === k) delete q.stoji;
      else q.stoji = k;
      audio.sfx('click');
      G.save();
      return draw();
    }
    if ((x = f('[data-vyzb]'))) {
      nechal = false;
      const n = (x.dataset.vyzb === 'vse' ? L().filter(y => !daleko(y)) : [q]).reduce((a, y) => a + vyzbroj(y), 0);
      ui.toast(
        n ? `Vyměněno kusů: ${n}` : nechal ? 'Zamčené a pojmenované věci vyměníš jen ručně' : 'Nic lepšího ve skladu není',
        'armor',
        n ? 1 : 0
      );
      if (n) {
        audio.sfx('loot');
        G.oblecParty?.();
        G.save();
      }
      slot = '';
      return draw();
    }
    if ((x = f('[data-s]'))) {
      const sl = x.dataset.s as Slot;
      // druhý klik jen zavře výběr; sundat jde vlastním tlačítkem
      slot = slot === sl ? '' : sl;
      audio.sfx('click');
      return draw();
    }
    if (f('[data-sund]')) {
      if (slot && q.eq?.[slot]) {
        odloz(kam(q), q.eq[slot]!);
        delete q.eq[slot];
        G.oblecParty?.();
        G.save();
        audio.sfx('loot');
      }
      slot = '';
      return draw();
    }
    if ((x = f('[data-c="zpet"]'))) {
      const k = kdoDrzi(q.id);
      ui.close();
      return void (k != null && zpetOkno(G as any, k, q.id));
    }
    if ((x = f('[data-c]'))) {
      if ((x as HTMLButtonElement).disabled) return;
      const a = x.dataset.c;
      if (a === 'osetri') {
        const z = osetri(G, q);
        if (z) ui.toast(`${q.name.split(' ')[0]}: ${z}`, 'bandage', 1);
      } else if (a === 'mluv') return druhOkno(ui, q, undefined, () => ui.base('lide', q.id));
      else if (a === 'ven') {
        if (vem(q)) {
          audio.sfx('door', { vol: 0.5 });
          G.oblecParty?.();
          i = L().indexOf(q);
        }
      } else if (a === 'pryc') {
        if (q.vyp || manzel(q)?.vyp) return;
        if (chtel !== klicPryc(q)) {
          pryc = klicPryc(q);
          return draw();
        }
        rozluc(G as any, q);
      } else if (a === 'kam') {
        const u = ukolOd(q.id),
          n = u && u.mesto === S.city ? kamByt(ui, u.key) : null;
        return n ? n.f() : ui.odskoc('Domov', () => ui.zapisnik('ukoly'), draw);
      } else if (a === 'sehnat') {
        const v = x.dataset.v;
        return ui.odskoc('Domov', () => ui.zapisnik('veci', v), draw);
      } else if (a === 'prani' || a === 'hotovo') {
        const k = S.lide[q.id],
          hotovo = !!ukolOd(k.id)?.hot;
        // dluh se zaplatí a hrob vykope i bez něj, předat věc, posadit se k čaji ani slíbit na dálku nejde
        if (!hotovo && !['dluh', 'hrob'].includes(k.prani!)) {
          if (daleko(q)) return draw();
          if (k.prani === 'spolecnost') {
            const r = odpovezDruh(G as any, q, 'caj');
            if (r.ok) podekuj(q);
            G.save();
            ui.hud();
            return draw();
          } else if (!['vec', 'lek'].includes(k.prani!)) {
            const ne = slibNe(k, G);
            slib(G, k);
            if (ne) ui.toast(ne[0].toUpperCase() + ne.slice(1), 'quest', -1);
            return draw();
          }
        }
        const ne = splnDruhovi(G as any, q, zas());
        if (ne) return void (ui.toast(ne.replace(/\.$/, ''), 'heart', -1), draw());
        podekuj(q);
      }
      G.save();
      ui.hud();
      draw();
    }
  };
  draw();
}
