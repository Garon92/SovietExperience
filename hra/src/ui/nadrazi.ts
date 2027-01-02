// Nádraží: co ti stojí na kolejích, jak přijít k dalšímu stroji, co kdy odjíždí a celá trať dopředu i s tím, co na ní chybí.
// Odtud se nikdy neodjede jinak než tlačítkem, na kterém je napsané kam, za jak dlouho a za kolik.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { S, clockS, kdyS } from '../core/state';
import { mn } from '../core/rod';
import { misto, kMestu, jeMale, odVlaku } from '../data/mista';
import { AUT, NEJEDE, poKoleji } from '../data/auta';
import { DILO } from '../data/krajove';
import { TAH, VAG, vykupVagonu } from '../data/vagony';
import { ROZTEC } from '../world/vagony3d';
import { UZEL } from '../data/vyroba';
import * as D from '../game/doprava';
import * as K from '../game/koleje';
import { nejdeProdatOdst, nejdeVagon, odstavene, prodejOdstaveny, vlakPro, vlakTady, type Odst } from '../game/odstavna';
import * as O from '../game/obchod';
import type { Auto } from '../game/obchod';
import { cenaDepa, cenaLok, kdeMaji, kupLok, maDepo, ST_DEPA, sVozem } from '../game/depo';
import { dilaTu, KOSTRA_MIN, zalozDilo } from '../game/krajove';
import { nastup } from '../game/jizda-vlaku';
import { jeTu, vydrzi } from '../game/naklad';
import { uExpresu, uNastupiste } from '../game/nadrazi';
import { EXPRES, expresV, vystupy } from '../game/expres';
import { stojiExpres } from '../game/zastavky';
import { nejdeNastoupit, nejdeLok, vagTah } from '../game/souprava';
import { domov } from '../game/svet';
import { hotovoSt } from '../game/tuning';
import { trva } from './cas';
import { audio } from '../audio/audio';
import { dni, ic, trvaR, U, vh, vw } from './kit';
import { castka, opravdu, sDluhem, vyplatou, zapl } from './platba';
import { T } from './rozhovor';
import { celaHtml, posliCety } from './trat';
import { delkaStroje, fotoStroj, fotoVagonu, fotoVylep, VYSKA } from './vagon3d';
import { stavFakt, vagony } from './vlak';
import { prepniZavazadla, zavazadla } from './zavazadla';
import { hlidatBt, staciV, veciHtml, zdrojeHtml } from './zdroje';
import { hlidej } from '../game/hlidat';
import { upV } from '../data/tuning';

export const NADCSS = `
.nadr{width:min(1240px,calc(var(--vw)*95));height:min(calc(var(--vh)*90),806px);display:grid;grid-template-rows:auto minmax(0,1fr);gap:10px}.nadr .plate{margin:0;gap:12px;padding-right:46px}.nadr .plate>.i{font-size:25px;color:var(--zar)}.nadr .plate u{flex:1;text-decoration:none}.nadr .plate span{margin:0}.nadr .plate .pen{font:400 19px 'Russo One';color:var(--zar);white-space:nowrap}
.nadr .dva{display:grid;grid-template-columns:minmax(0,1fr) 392px;gap:10px;min-height:0}.nadr .lev{display:grid;grid-template-rows:minmax(0,1fr) auto auto;gap:10px;min-height:0;min-width:0}
.nadr .hro{position:relative;overflow:hidden;border-radius:4px;min-height:200px;background:radial-gradient(90% 110% at 62% 58%,#4a4230 0,#211d15 52%,#0c0b08 100%);box-shadow:inset 0 0 0 1px var(--l2)}.nadr .hro img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.nadr .hro:after{content:'';position:absolute;inset:0;background:linear-gradient(90deg,#0b0a08f0 0,#0b0a08b8 26%,#0b0a0800 56%),linear-gradient(0deg,#0b0a08cc 0,#0b0a0800 30%);pointer-events:none}.nadr .hrt{position:absolute;z-index:1;left:18px;top:15px;width:min(330px,60%);display:grid;gap:7px}.nadr .hrt h3{margin:0;font-size:26px;color:var(--t0);text-shadow:0 2px 6px #000}.nadr .hrt h3 small{display:block;font:16px 'PT Sans Narrow';color:var(--zar2)}.nadr .hrt p{margin:0;font:17px/1.25 'PT Sans Narrow';color:var(--t1);text-shadow:0 1px 3px #000}
.nadr .hrf{position:absolute;z-index:1;left:18px;right:18px;bottom:12px;display:flex;flex-wrap:wrap;gap:5px 20px}.nadr .hrf span{display:inline-flex;gap:7px;align-items:center;font:16px 'PT Sans Narrow';color:var(--t2);cursor:help;text-shadow:0 1px 3px #000}.nadr .hrf .i{color:var(--zar);font-size:18px}.nadr .hrf b{font:16px 'PT Mono';letter-spacing:-.3px;color:var(--t0)}.nadr .hrf .z b{color:var(--zle)}
.nadr .csty{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:9px;min-height:168px}.nadr .cstk{display:flex;flex-direction:column;gap:7px;padding:11px 13px 12px;border-radius:4px;background:linear-gradient(#0c0c09,#14130e);box-shadow:inset 0 0 0 1px var(--l2);min-width:0}.nadr .cstk.nej{box-shadow:inset 0 0 0 1px var(--zar)}.nadr .cstk h4{margin:0;display:flex;gap:8px;align-items:center;font:400 16px 'Russo One';color:var(--t1)}.nadr .cstk h4 .i{color:var(--zar);font-size:19px}.nadr .cstk h4 b{margin-left:auto;font:400 17px 'Russo One';color:var(--zar);white-space:nowrap}.nadr .cstk h4 b.z{color:var(--zle)}.nadr .cstk h4 small{margin-left:auto;font:15px 'PT Sans Narrow';color:var(--dobre)}
.nadr .cstk p{margin:0;font:16px/1.25 'PT Sans Narrow';color:var(--t2)}.nadr .cstk p.z{color:var(--zle)}.nadr .cstk .bt{margin-top:auto;min-height:40px;font-size:14.5px;padding:6px 10px}.nadr .cstk .bt+.bt{margin-top:0}
.nadr .dln{display:grid;grid-template-columns:1.2fr repeat(3,minmax(0,1fr));gap:8px;align-content:start;min-height:168px}.nadr .dln .jeda{grid-row:1/3}.nadr .dln button{display:grid;justify-items:start;align-content:center;gap:1px;min-height:80px;padding:8px 13px;border:0;border-radius:4px;background:linear-gradient(#1b1912,#14130e);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);text-align:left}.nadr .dln button:hover:not(:disabled){box-shadow:inset 0 0 0 1px var(--zar)}.nadr .dln button .i{font-size:22px;color:var(--zar);margin-bottom:3px}.nadr .dln b{font:400 15.5px 'Russo One'}.nadr .dln small{font:15px 'PT Sans Narrow';color:var(--t2)}.nadr .dln small.z{color:var(--zle)}.nadr .dln .jeda{background:linear-gradient(#ffc46b,#d98b2c);color:#241704;box-shadow:none}.nadr .dln .jeda .i,.nadr .dln .jeda small{color:#4a2f08}.nadr .dln .jeda .i{font-size:34px}.nadr .dln .jeda b{font-size:21px}.nadr .dln .jeda:hover{filter:brightness(1.07);box-shadow:none}.nadr .dln button:disabled{opacity:.5}
.nadr .hro.ovz+.dln{min-height:0}.nadr .hro.ovz img{inset:auto 6% 16% auto;width:auto;height:auto;max-width:62%;max-height:64%;object-fit:contain}.nadr .plcs{display:flex;gap:16px;min-width:0}.nadr .plc{display:grid;grid-template-columns:minmax(0,1fr);gap:5px;align-content:start;min-width:0;flex:1 1 auto}.nadr .plc.mo{flex:0 0 auto;max-width:46%}.nadr .plcs.dve{flex-direction:column;gap:7px}.nadr .plcs.dve .plc.mo{max-width:none}.nadr .plc h4{margin:0;font:400 14.5px 'Russo One';color:var(--zar2)}.nadr .rad1{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(104px,1fr);gap:7px;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent;padding:1px}.nadr .st1{position:relative;display:grid;gap:0;padding:4px 9px 7px;border:0;border-radius:4px;background:linear-gradient(#24211a,#16150f);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1);text-align:left;min-width:0}.nadr .st1:hover{filter:brightness(1.15)}.nadr .st1.on{box-shadow:inset 0 0 0 2px var(--zar)}
.nadr .st1 .obz{height:52px;display:flex;align-items:flex-end;justify-content:center;border-bottom:2px solid #6d655866;margin-bottom:5px}.nadr .st1 .obz img{max-width:100%;max-height:52px;display:block}.nadr .st1.ne .obz img{filter:brightness(.3) grayscale(1)}.nadr .st1 b{display:flex;align-items:center;min-height:27px;font:400 13px/1.04 'Russo One';overflow:hidden;overflow-wrap:anywhere;color:var(--t1)}.nadr .st1 small{font:15px 'PT Sans Narrow';color:var(--t2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nadr .st1 small.d{color:var(--dobre)}.nadr .st1 small.c{color:var(--zar)}
.nadr .pra{display:grid;grid-template-columns:minmax(0,1fr);grid-template-rows:fit-content(58%) minmax(0,1fr);gap:10px;min-height:0;min-width:0}.nadr .odz,.nadr .trk{border-radius:4px;padding:11px 13px 13px;min-width:0}.nadr .odz{overflow:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent;background:linear-gradient(#0a0a08,#11100c);box-shadow:inset 0 0 0 1px var(--l2),inset 0 0 22px #000}.nadr .odz h4,.nadr .trk h4{margin:0 0 7px;font:400 14.5px 'Russo One';color:var(--zar2);display:flex;align-items:center;gap:8px}.nadr .odz p,.nadr .trk>p{margin:0;font:16.5px/1.25 'PT Sans Narrow';color:var(--t2)}
.nadr .rdj{width:100%;display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:10px;align-items:baseline;padding:7px 8px;border:0;border-radius:3px;background:none;text-align:left;font:16.5px 'PT Mono';color:#d9a54a;border-bottom:1px solid #7a653633}.nadr button.rdj:hover{background:#ffb45414}.nadr .rdj.on{background:#ffb4541f}.nadr .rdj b{font:400 16px 'Russo One';color:#ffc772;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nadr .rdj small{font:15px 'PT Sans Narrow';color:var(--t2)}.nadr .rdj.nk,.nadr .rdj.nk b{color:#7d7257}.nadr .rdj.ted i{color:var(--dobre);font-style:normal}
.nadr .jzd .vyst{display:grid;gap:1px;margin:5px 0 4px;max-height:216px;overflow:auto;scrollbar-width:thin;scrollbar-color:#5e4720 transparent}.nadr .jzd .vyst i{font:italic 15px 'PT Sans Narrow';color:#4d3a1b}.nadr .jzd .vyst button{display:grid;grid-template-columns:minmax(0,1fr) auto 58px;gap:10px;align-items:baseline;padding:4px 8px;border:0;border-radius:3px;background:#0000;color:#2a1d0c;text-align:left}.nadr .jzd .vyst button:hover{background:#2a1d0c1c}.nadr .jzd .vyst button.on{background:#2a1d0c;color:#ffd9a0}.nadr .jzd .vyst b{font:400 15.5px 'Russo One';white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nadr .jzd .vyst span{font:15px 'PT Mono'}.nadr .jzd .vyst em{font:15px 'PT Mono';text-align:right}
.nadr .jzd{position:relative;margin:7px 0 4px;display:grid;gap:3px;padding:11px 15px 12px;border-radius:3px;color:#2a1d0c;background:radial-gradient(120% 90% at 30% 10%,#fff1,#0000 60%),repeating-linear-gradient(93deg,#0000000a 0 1px,#0000 1px 4px),linear-gradient(#b7975f,#9c7c48)}.nadr .jzd b{font:400 18px 'Russo One'}.nadr .jzd span{font:16px/1.25 'PT Sans Narrow'}.nadr .jzd span.z{color:#7a1509}.nadr .jzd .bt{margin-top:7px}
.nadr .trk{overflow:auto;scrollbar-width:thin;scrollbar-color:#8a764a transparent;background:linear-gradient(#0c0c09,#14130e);box-shadow:inset 0 0 0 1px var(--l2);display:flex;flex-direction:column;gap:9px}.nadr .trk h4{margin:0}.nadr .smr{display:flex;flex-wrap:wrap;gap:6px}.nadr .smr .tb{min-height:36px;padding:4px 12px;font-size:14.5px}.nadr .smr .tb u{width:8px;height:8px;border-radius:50%;background:var(--zle)}.nadr .smr .tb u.d{background:var(--dobre)}.nadr .smr .tb u.p{background:var(--zar)}.nadr .trk .pzn{margin-top:auto;font-size:15.5px;color:var(--t3)}
@media(max-width:560px){.nadr .plate b{font-size:17px}.nadr .plate .tb{padding:5px 9px}}
@media(max-width:940px),(max-height:560px){.nadr{height:auto;max-height:calc(var(--vh)*94);overflow:auto;grid-template-rows:none}.nadr .dva,.nadr .lev{grid-template-columns:minmax(0,1fr)}.nadr .lev{grid-template-rows:none}.nadr .hro{height:230px}.nadr .csty{grid-auto-flow:row}.nadr .dln{grid-template-columns:1fr 1fr 1fr}.nadr .dln .jeda{grid-row:auto;grid-column:1/-1}.nadr .pra{grid-template-rows:none}.nadr .trk{overflow:visible}}@media(max-width:560px){.nadr .dln{grid-template-columns:1fr 1fr}.nadr .hrt{width:74%}}
`;
const cas = (t: number) => {
  const m = Math.floor(((t % 1440) + 1440) % 1440);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
/** Stroje na koleje od nejmenšího: každý další chce větší město, nebo si ho člověk spraví a postaví sám. */
const STROJE = ['drezina', 'motorova', 'parni', 'vlak', 'obrneny', 'kolos'];
const moje = (): Auto[] => ((S.auta || []) as Auto[]).filter(a => !a.vrak && poKoleji(a.t));
/** Co je vybrané: vlastní stroj, vlastní odstavený vagon (pořadí v seznamu), nebo druh stroje, ke kterému se dá přijít. */
type Vyb = { a: string } | { o: number } | { t: string };
/**
 * @param nastoupit hráč klikl na stojící osobní vlak: rovnou se ukáže jeho jízdenka
 * @param co druh stroje, nebo id vlastního, který má být vybraný
 */
/** Kde vlak doopravdy stojí: na krátkou nebo plnou kolej se celý nevejde. */
const STOJI = { kolej: 'stojí tady na koleji', stroj: 'stojí tady, vozy jsou za městem', mesto: 'stojí na vlečce za městem, nastupuje se tady' },
  KOUPE = {
    kolej: 'Postaví se na kolej tady u nádraží a nikam sám neodjede.',
    stroj: 'Stroj postaví na kolej u nádraží, vůz se sem nevejde a bude stát za městem. Nastupuje se tady.',
    mesto: 'Kolej u nádraží je plná. Postaví ho na vlečku za městem, nastupuje se tady.'
  };
export function nadraziOkno(ui: Ui, nastoupit = false, co?: string) {
  const G = ui.G as unknown as Hra,
    m = kMestu(S.city);
  if (!K.naTrati(m)) return;
  K.ptejSeNaDepo();
  const e = ui.win('nadrazi', '<div class="nadr"></div>', {}).firstElementChild as HTMLElement,
    mat = ui.G.view.pm,
    tady = () => moje().filter(jeTu),
    zpet: [string, () => void] = ['Nádraží', () => nadraziOkno(ui, false, 'a' in vyb ? vyb.a : 'o' in vyb ? 'odst:' + vyb.o : vyb.t)];
  audio.scene('map');
  const SM = K.smery(m);
  let vyb: Vyb =
      co && STROJE.includes(co)
        ? { t: co }
        : co && moje().some(a => a.id === co)
          ? { a: co }
          : co?.startsWith('odst') && odstavene(m).length
            ? { o: odstavene(m)[+co.slice(5)] ? +co.slice(5) : 0 }
            : tady().length
              ? { a: tady().sort((a, b) => (TAH[b.t] || 0) - (TAH[a.t] || 0))[0].id }
              : { t: STROJE.find(t => D.vrakyKoleje(t).some(a => a.kde === S.city) || maDepo(t)) || 'drezina' },
    /** kam se zrovna ukazuje jízdenka */ jizd: string | null = (nastoupit && (uExpresu() ? 'ex:' + uExpresu()!.kam : uNastupiste()?.z)) || null,
    /** která trať je rozbalená: napřed ta, na které je co spravit */ smer = Math.max(
      0,
      SM.findIndex(L => K.celaTrat(L).U.length)
    ),
    /** podruhé se klikem opravdu prodá */ ptam = false;
  const odst = () => ('o' in vyb ? odstavene(m)[vyb.o] : undefined);
  // ——— obrázek nahoře ———
  const obr = (a: { t: string; st: number; up: string[]; vag?: string[] }) => {
    const uzke = vw() < 940 || vh() < 560,
      w = Math.min(1240, vw() * 0.95) - (uzke ? 28 : 430),
      h = uzke ? 230 : Math.max(220, Math.min(806, vh() * 0.9) - 480),
      k = Math.min(1.6, (devicePixelRatio || 1) * U.k);
    return `<img src="${fotoVylep({ ...a, st: Math.max(60, a.st), up: upV(a) }, mat, 'celo', [Math.round(w * k), Math.round(h * k)])}" alt="">`;
  };
  type F = [string, string, string, string, boolean?];
  const fakta = (L: F[]) =>
    `<div class="hrf">${L.map(f => `<span class="${f[4] ? 'z' : ''}" ${T(f[1], f[3])}>${ic(f[0])}${f[1]}<b>${f[2]}</b></span>`).join('')}</div>`;
  const umi = (t: string): F[] => {
    const A = AUT[t],
      // tak, jak se pojede: i s vozem, který k lokomotivě patří, a s tím, co vlaky uvezou po pětiletce
      vag = sVozem(t);
    return [
      ['crate', 'uveze', O.beden(O.kapacita({ t, up: [], vag } as unknown as Auto)), 'Bedna je patnáct uhlí, deset ryb nebo pět lékárniček.'],
      ['map', 'za den', O.cz(A.km) + ' km', 'Po opravené trati.'],
      ...(TAH[t] ? [['vlak', 'utáhne', mn(TAH[t], 'vagon', 'vagony', 'vagonů'), 'Ve vagonech se dá bydlet, vařit i pracovat.'] as F] : []),
      A.pali ? (D.spotreba(t, [], vag) as unknown as F) : ['hand', 'palivo', 'žádné', 'Šlapeš sám.'],
      ...(A.lidi && A.lidi > 1 ? [['people', 'posádka', String(A.lidi), 'Když je vás míň, pojede pomaleji.'] as F] : [])
    ];
  };
  // ——— vlastní stroj ———
  const hlMoje = (a: Auto): string => {
    const tu = jeTu(a),
      V = a.vag?.length || 0,
      kde = a.trasa ? 'jezdí sám na trase' : tu ? STOJI[ui.G.vozy?.naKoleji(a.t, V, a.id) || 'kolej'] : `stojí v místě ${misto(a.kde)?.cs || '?'}`,
      st = Math.round(D.nejhorsiSt(a)),
      d = vydrzi(a, 'pal');
    return `<div class="hro">${obr(a)}<div class="hrt"><h3>${O.autoJm(a)}<small>${a.jm ? AUT[a.t].cs.toLowerCase() + ', ' : ''}${kde}</small></h3>${
      !tu || st >= NEJEDE
        ? ''
        : a.st < NEJEDE
          ? '<p>Stroj je na odpis. Pojede, ale jen krokem. Napřed ho radši oprav.</p>'
          : '<p>Jedna lokomotiva je rozbitá a jen se veze.</p>'
    }</div>${fakta([
      stavFakt(a) as F,
      ['map', 'za den', O.cz(D.denKm(a)) + ' km', 'Po opravené trati. ' + D.procPomalu(a), !!D.procPomalu(a)],
      ...(AUT[a.t].pali
        ? [
            [
              'fuel',
              'dojede',
              d === Infinity ? 'kamkoliv' : O.cz(Math.floor(d / 10) * 10) + ' km',
              'S palivem, které veze. Doma se před cestou naloží, kolik je potřeba.',
              d < 100
            ] as F
          ]
        : []),
      ...(V ? [['vlak', 'vagonů', `${V} z ${vagTah(a)}`, 'Víc utáhne s lepšími koly a spřáhly, nebo s další lokomotivou.'] as F] : [])
    ])}</div>`;
  };
  // ——— odstavený vagon ———
  const hlVagon = (o: Odst): string =>
    `<div class="hro ovz"><img src="${fotoVagonu(o.v, mat, o.n ? ['n:' + o.n] : [])}" alt="" style="aspect-ratio:${ROZTEC / VYSKA}"><div class="hrt"><h3>${VAG[o.v].cs}<small>tvůj, stojí na odstavné koleji</small></h3><p>${VAG[o.v].t}</p></div></div>`;
  const dilnaVagonu = (o: Odst): string => {
    const v = vlakPro(o.v),
      silny = vlakTady(),
      plno = silny && !v ? nejdeVagon(silny, o.v) : null,
      ne = nejdeProdatOdst(o),
      B = (d: string, i: string, cs: string, pod: string, tip: string, ne = '', cls = '') =>
        `<button data-${d} class="${cls}" ${ne ? 'disabled' : ''} ${T(cs, ne ? ne + '.' : tip)}>${ic(i)}<b>${cs}</b><small>${pod}</small></button>`;
    return `<div class="dln">${B('kvlak', 'vlak', 'Připojit', v ? `k vlaku ${O.autoJm(v)}` : plno ? `${O.autoJm(silny!)}: ${plno[0].replace('máš', 'má')}` : 'chce lokomotivu', 'Otevře soupravu vlaku, který tu stojí, a vagon v ní bude vybraný.', v ? '' : plno ? `${O.autoJm(silny!)}: ${plno[1].replace(/\.$/, '')}` : 'Nestojí tu žádný tvůj vlak', v ? 'jeda' : '')}${B(
      'prodat',
      'coin',
      ptam ? opravdu() : 'Prodat',
      castka(vykupVagonu(o.v)),
      `Depo ho vykoupí, i když tu žádný vlak nemáš. ${vyplatou()}`,
      ne
    )}</div>`;
  };
  const dilna = (a: Auto): string => {
    const tu = jeTu(a),
      vlak = !!TAH[a.t],
      st = Math.round(D.nejhorsiSt(a)),
      nic = nejdeNastoupit(a),
      [n, z] = hotovoSt(a),
      B = (d: string, i: string, cs: string, pod: string, tip: string, ne = '', cls = '') =>
        `<button data-${d} class="${cls}" ${ne ? 'disabled' : ''} ${T(cs, ne ? ne + '.' : tip)}>${ic(i)}<b>${cs}</b><small>${pod}</small></button>`;
    if (!tu)
      return `<div class="dln">${B(`mapa="${a.kde}"`, 'map', 'Ukázat na mapě', misto(a.kde)?.cs || '', 'Kde stojí a jak se k němu dostaneš.', '', 'jeda')}${vlak ? B('okno="vagony"', 'vlak', 'Prohlédnout', 'co veze a umí', 'Vagony, náklad i výbava.') : ''}</div>`;
    return `<div class="dln">${B('jet', 'map', 'Vyrazit', 'vybereš cíl na mapě', 'Otevře mapu. Vyjede se až tam, tlačítkem u cíle.', '', 'jeda')}${
      vlak
        ? B(
            'nast',
            'exit',
            'Nastoupit',
            nic ? 'chce služební vůz' : 'bydlet a jet uvnitř',
            'Ve vlaku se dá spát, vařit a pracovat. Město zůstane, jak je.',
            nic
          ) +
          B('okno="vagony"', 'vlak', 'Souprava', `${a.vag?.length || 0} z ${vagTah(a)} vagonů`, 'Připojit, prodat a přehodit vagony i lokomotivy.')
        : ''
    }${B('okno="naklad"', 'crate', 'Náklad', `${Math.round(O.zabira(a))}/${O.beden(O.kapacita(a))}`, 'Naložit a vyložit.')}${
      vlak
        ? B('okno="vybava"', 'wrench', 'Výbava', `${n} z ${z} dílů`, 'Kola, kotel, pluh, plát a další. Uvidíš je rovnou na vlaku.') +
          B('okno="nater"', 'barva', 'Nátěr', 'barvy a znaky', 'Přemaluješ celou soupravu.')
        : ''
    }${st < 100 ? B('okno="oprava"', 'hammer', 'Opravit', `stav ${st} %`, 'Co na to je potřeba, uvidíš předem.', D.procNeopravis(a)) : ''}</div>`;
  };
  // ——— druh stroje a jak k němu přijít ———
  const cesty = (t: string): string => {
    const A = AUT[t],
      C: string[] = [],
      sou = tady().find(a => TAH[a.t] && a.vag?.length && t !== 'drezina' && !nejdeLok(a));
    // depo
    if (cenaDepa(t) && ['drezina', 'motorova', 'parni', 'vlak'].includes(t)) {
      const tu = maDepo(t),
        kde = tu ? undefined : kdeMaji(t),
        c = cenaDepa(t),
        pl = zapl(c),
        voz = sVozem(t).length > 0;
      C.push(`<div class="cstk"><h4>${ic('coin')}Koupit v depu<b class="${tu && !pl.jde ? 'z' : ''}">${castka(c)}</b></h4><p>${tu ? `${voz ? 'I se služebním vozem, dá se v něm hned bydlet. ' : ''}Stav ${ST_DEPA} %.` : jeMale(odVlaku(S.city)) ? 'Depo je jen ve městech.' : `Tady ho nemají, je to na ně malé nádraží. Prodávají ho v místě ${kde ? misto(kde)!.cs : '?'}.`}</p>${
        tu
          ? `${pl.t ? `<p class="${pl.jde ? '' : 'z'}">${pl.t}</p>` : ''}<button class="bt g" data-koup ${pl.jde ? '' : 'disabled'} ${T('Koupit', KOUPE[ui.G.vozy?.naKoleji(t, sVozem(t).length) || 'kolej'], pl.r)}>${ic('coin')}Koupit za ${castka(c)}</button>${sou ? `<button class="bt" data-kvlaku="${sou.id}" ${T('Další do soupravy', 'Bude pomáhat táhnout. Uvidíš ji na vlaku, než ji zaplatíš.')}>${ic('vlak')}K vlaku ${O.autoJm(sou)} za ${castka(cenaLok(t))}</button>` : ''}`
          : kde
            ? `<button class="bt" data-mapa="${kde}">${ic('map')}Ukázat na mapě</button>`
            : ''
      }</div>`); // prettier-ignore
    }
    // starý stroj: tady, nebo jinde
    const V = D.vrakyKoleje(t).sort((a, b) => +(b.kde === S.city) - +(a.kde === S.city) || km(a.kde) - km(b.kde));
    if (V.length || A.vrak) {
      const v = V[0];
      if (!v)
        C.push(
          `<div class="cstk"><h4>${ic('wrench')}Opravit starý</h4><p>O žádném zatím nevíš. Odstavené stroje stojí na nádražích po celé zemi. Který najdeš, ten uvidíš tady i na mapě.</p></div>`
        );
      else {
        const L = D.cenaVraku(v),
          tu = v.kde === S.city,
          ok = staciV(L);
        // vlastní kostra se dodělává stejně jako starý stroj, jen se tak nejmenuje
        C.push(`<div class="cstk nej"><h4>${ic(v.dil ? 'hammer' : 'wrench')}${v.dil ? 'Dodělat' : 'Opravit starý'}<small>${v.dil ? 'kostra stojí' : 'nejlevnější'}</small></h4><p>${tu ? (v.dil ? 'Čeká na koleji. Ještě chce:' : 'Stojí přímo tady.') : `${v.id.startsWith('depo:') ? 'Železničáři říkají, že stojí v depu' : 'Stojí v místě'} ${misto(v.kde)!.cs}, ${O.cz(Math.round(km(v.kde) / 10) * 10)} km. Dojeď tam a vezmi s sebou:`}</p>${tu ? zdrojeHtml(L) : veciHtml(L)}${
          tu
            ? `<button class="bt g" data-vrak="${v.id}" ${ok ? '' : 'disabled'} ${T(v.dil ? 'Dodělat' : 'Opravit', ok ? (v.dil ? 'Z nových dílů bude jako nový.' : 'Bude hned tvůj. Lepší mechanik ho spraví líp.') : 'Něco ještě chybí, je to červeně.', [trvaR(D.VRAK_MIN)])}>${ic(v.dil ? 'hammer' : 'wrench')}${v.dil ? 'Dodělat' : 'Opravit'}, ${D.VRAK_MIN / 60} hodin</button>`
            : `${ok ? '<p>Všechno máš, stačí to naložit.</p>' : ''}<button class="bt" data-mapa="${v.kde}">${ic('map')}Ukázat na mapě</button>`
        }${hlidatBt(v, ok)}</div>`); // prettier-ignore
      }
    }
    // vlastní stavba
    const dilo = DILO[t];
    if (A.stavba) {
      const L = D.cenaStavby(A),
        ok = staciV(L);
      C.push(`<div class="cstk"><h4>${ic('hammer')}Postavit</h4><p>Z tvého materiálu, stav ${D.stavPoStavbe()} %.</p>${zdrojeHtml(L)}<button class="bt ${ok ? 'g' : ''}" data-postav ${ok ? '' : 'disabled'} ${T('Postavit', ok ? 'Bude stát na koleji tady u nádraží.' : 'Něco ještě chybí, je to červeně.', [trvaR(D.hodinStavby(A) * 60)])}>${ic('hammer')}Postavit, ${D.hodinStavby(A)} h</button></div>`); // prettier-ignore
    } else if (dilo && !V.some(v => v.dil)) {
      const umim = dilaTu().some(d => d.t === t),
        ok = staciV(dilo.kos);
      C.push(`<div class="cstk"><h4>${ic('hammer')}Postavit doma</h4><p>${umim ? 'Napřed kostra, zbytek se dodělá na koleji.' : S.city !== domov() ? 'Staví se jen doma, na vlastním nádraží.' : `Napřed výzkum ${UZEL[dilo.v]?.cs || ''}.`}</p>${zdrojeHtml(dilo.kos)}${umim ? `<button class="bt ${ok ? 'g' : ''}" data-dilo ${ok ? '' : 'disabled'} ${T('Založit kostru', ok ? 'Bude stát na koleji a dodělá se jako starý stroj.' : 'Na kostru ještě něco chybí.', [trvaR(KOSTRA_MIN)])}>${ic('hammer')}Založit kostru, ${KOSTRA_MIN / 60} h</button>` : ''}</div>
      <div class="cstk"><h4>${ic('wrench')}Potom ještě</h4><p>Až bude stát kostra.</p>${veciHtml(D.cenaVraku({ t, dil: dilo.dil, kde: domov() } as Auto))}</div>`); // prettier-ignore
    }
    return `<div class="csty">${C.join('')}</div>`;
  };
  const km = (id: string) => K.poKolejich(m, kMestu(id), false, 1, true)?.km ?? 1e6;
  const hlStroj = (t: string): string =>
    `<div class="hro">${obr({ t, st: 90, up: [], vag: sVozem(t) })}<div class="hrt"><h3>${AUT[t].cs}</h3><p>${DILO[t]?.p || AUT[t].t}</p></div>${fakta(umi(t))}</div>`;
  /** Krátce na kartě, jak je k mání nejlevněji. */
  const jak = (t: string): [string, string] => {
    const V = D.vrakyKoleje(t);
    if (V.some(a => a.kde === S.city)) return [V.some(a => a.dil) ? 'kostra čeká' : 'stojí tu starý', 'd'];
    if (V.length) return ['starý: ' + misto(V.sort((a, b) => km(a.kde) - km(b.kde))[0].kde)!.cs, 'd'];
    if (maDepo(t)) return [castka(cenaDepa(t)), 'c'];
    if (AUT[t].stavba || dilaTu().some(d => d.t === t)) return ['dá se postavit', ''];
    if (DILO[t]) return ['staví se doma', ''];
    return ['jinde', ''];
  };
  const police = (): string => {
    const M = moje().sort((a, b) => +jeTu(b) - +jeTu(a) || (TAH[b.t] || 0) - (TAH[a.t] || 0)),
      karta = (d: string, on: boolean, t: string, st: number, up: string[], b: string, small: string, cls: string, ne = false) =>
        `<button class="st1 ${on ? 'on' : ''} ${ne ? 'ne' : ''}" ${d}><span class="obz"><img src="${fotoStroj(t, st, up, mat)}" alt="" style="aspect-ratio:${delkaStroje(t) / VYSKA}"></span><b>${b}</b><small class="${cls}">${small}</small></button>`;
    const stojici = odstavene(m).map(
      (o, i) =>
        `<button class="st1 ${'o' in vyb && vyb.o === i ? 'on' : ''}" data-odst="${i}" ${T(VAG[o.v].cs, 'Stojí na odstavné koleji. Jde připojit k vlaku, nebo prodat.')}><span class="obz"><img src="${fotoVagonu(o.v, mat, o.n ? ['n:' + o.n] : [])}" alt="" style="aspect-ratio:${ROZTEC / VYSKA}"></span><b>${VAG[o.v].cs}</b><small>odstavený</small></button>`
    );
    return `${
      M.length + stojici.length
        ? `<div class="plc mo"><h4>Tvoje</h4><div class="rad1" style="grid-auto-columns:128px">${M.map(a =>
            karta(`data-moje="${a.id}"`, 'a' in vyb && vyb.a === a.id, a.t, Math.max(60, a.st), upV(a).filter(u => /^(n:|nL:)/.test(u)), O.autoJm(a), a.trasa ? 'jezdí na trase' : jeTu(a) ? (a.vag?.length ? mn(a.vag.length, 'vagon', 'vagony', 'vagonů') : 'stojí tady') : misto(a.kde)?.cs || '', jeTu(a) ? 'd' : '')
          ).concat(stojici).join('')}</div></div>` // prettier-ignore
        : ''
    }<div class="plc"><h4>Stroje na koleje a jak k nim přijít</h4><div class="rad1">${STROJE.map(t => {
      const [s, c] = jak(t);
      return karta(`data-stroj="${t}"`, 't' in vyb && vyb.t === t, t, 90, [], AUT[t].cs, s, c, !c && !moje().some(a => a.t === t));
    }).join('')}</div></div>`;
  };
  // ——— odjezdy ———
  /** Konečná expresu, který jede ve směru, kde ta stanice leží. */
  const smerEx = (z: string) => expresV(m).find(x => x.kam === z || vystupy(m, x.kam).some(v => v.z === z))?.kam || z,
    /** Je tohle řádek, ke kterému patří rozkliknutá jízdenka? */ naRadku = (z: string) => !!jizd?.startsWith('ex:') && smerEx(jizd.slice(3)) === z;
  /** Kolik stojí expres tam, stejně jako na jízdence: Severka zkrátí i cestu, za kterou se platí. */
  const cenaEx = (km: number) => K.jizdne(D.severkou(km), true);
  const jizdenka = (z0: string): string => {
    const ex = z0.startsWith('ex:'),
      z = ex ? z0.slice(3) : z0,
      c = D.planCesty(G, z, ex ? EXPRES() : K.SPOJ()),
      stoji = ex ? (uExpresu()?.kam === smerEx(z) ? uExpresu() : null) : uNastupiste()?.z === z ? uNastupiste()! : null,
      ne = c.ne || D.nedojede(c);
    const jizda = (c.den * 1440 - (c.ceka || 0)) / 60,
      odjezd = stoji ? `Vlak stojí u nástupiště, odjíždí v ${cas(Math.max(S.t, stoji.odj))}.` : `Odjezd ${kdyS(S.t + (c.ceka || 0))}.`,
      // z expresu se dá vystoupit všude, kde staví
      V = ex ? vystupy(m, smerEx(z)) : [];
    return `<div class="jzd"><b>${misto(z)!.cs}</b><span>${odjezd} Tam budeš ${kdyS(S.t + c.den * 1440)}, pojedeš ${jizda < 48 ? trva(jizda) : dni(Math.round(jizda / 24))}.</span>${
      V.length > 1
        ? `<div class="vyst"><i>Kde vystoupíš?</i>${V.map(v => `<button class="${v.z === z ? 'on' : ''}" data-vyst="ex:${v.z}"><b>${misto(v.z)!.cs}</b><span>${kdyS(S.t + v.bude)}</span><em>${cenaEx(v.km) ? castka(cenaEx(v.km)) : ''}</em></button>`).join('')}</div>`
        : ''
    }<span>${c.jizdne ? `Jízdenka ${castka(c.jizdne)} pro celou partu.` : c.jizdne === 0 ? 'Vezou zadarmo.' : ''} S sebou máš jen to, co uneseš${K.doVagonu().length ? ', a co je v zavazadlovém voze' : ''}. Vlastní vlak zůstane tady.</span>${zavazadla()}${ne ? `<span class="z">${ne}.</span>` : ''}<button class="bt" data-jet-spoj="${z0}" ${ne ? 'disabled' : ''}>${ic('train')}${ex ? 'Jet expresem' : 'Jet osobním vlakem'}</button></div>`; // prettier-ignore
  };
  /** Tabule: každý směr jednou, s prvním odjezdem. Osobní jede přesně tehdy, kdy to slibuje i jízdenka. */
  const naTabuli = () => {
    const st = uNastupiste(),
      nav = K.navicVlak(),
      M = new Map<string, { z: string; nakl: boolean; za: number; ted: boolean; ex?: 'stavi' | 'jen' }>(),
      dej = (z: string, nakl: boolean, za: number, ted = false) => {
        const k = z + nakl,
          q = M.get(k);
        if (!q || za < q.za) M.set(k, { z, nakl, za, ted });
      };
    for (const q of K.jizdniRad(m)) dej(q.z, q.nakl, (q.nakl ? null : K.odjezdZa(q.k, q.z)) ?? (q.stoji || q.za + 34));
    if (nav) dej(nav.z, nav.nakl, nav.za + 34);
    // co stojí před hráčem, to v tabuli nesmí chybět a je první
    if (st) M.set(st.z + false, { z: st.z, nakl: false, za: Math.max(0, st.odj - S.t), ted: true });
    // expres je na tabuli vždycky, i když přijede až pozítří
    const eu = uExpresu();
    for (const x of expresV(m))
      M.set('ex' + x.kam, {
        z: x.kam,
        nakl: false,
        za: eu?.kam === x.kam ? Math.max(0, eu.odj - S.t) : x.odj,
        ted: eu?.kam === x.kam,
        ex: x.jen ? 'jen' : 'stavi'
      });
    return [...M.values()].sort((a, b) => +b.ted - +a.ted || a.za - b.za);
  };
  const odjezdy = (): string => {
    const L = naTabuli();
    if (!L.length) return `<div class="odz"><h4>${ic('clock')}ODJEZDY</h4><p>Nic nejede. Trať je ze všech stran rozbitá.</p></div>`;
    return `<div class="odz"><h4>${ic('clock')}ODJEZDY</h4>${L.map(q => {
      const kdy = S.t + q.za,
        den = kdyS(kdy).slice(0, -clockS(kdy).length).trim();
      if (q.ex)
        return q.ex === 'jen'
          ? `<div class="rdj ex" ${T('Expres', 'Tady jen projede. Staví ve velkých městech.')}><span>${cas(kdy)}</span><b>${misto(q.z)!.cs}</b><small>expres, projíždí${den ? ', ' + den : ''}</small></div>`
          : `<button class="rdj ex ${q.ted ? 'ted' : ''} ${naRadku(q.z) ? 'on' : ''}" data-odj="ex:${q.z}" ${T('Expres', 'Rychlejší a dražší než osobní vlak. Jezdí každý druhý den. Klikni a vyber, kde vystoupíš.')}><span>${cas(kdy)}</span><b>${misto(q.z)!.cs}</b><small>expres${q.ted ? ' stojí' : ''}${den ? ', ' + den : ''}</small></button>${naRadku(q.z) ? jizdenka(jizd!) : ''}`;
      return q.nakl
        ? `<div class="rdj nk"><span>${cas(kdy)}</span><b>${misto(q.z)!.cs}</b><small>nákladní${den ? ', ' + den : ''}</small></div>`
        : `<button class="rdj ${q.ted ? 'ted' : ''} ${jizd === q.z ? 'on' : ''}" data-odj="${q.z}" ${T('Osobní vlak', 'Klikni a uvidíš jízdenku. Ještě se nikam nejede.')}><span>${cas(kdy)}</span><b>${misto(q.z)!.cs}</b><small>${q.ted ? '<i>stojí tu</i>' : den || 'osobní'}</small></button>${jizd === q.z ? jizdenka(q.z) : ''}`;
    }).join('')}${S.expres && stojiExpres() && L.length ? `<p>Expres stojí: ${stojiExpres()}. Uvolni trať.</p>` : ''}</div>`;
  };
  // ——— trať ———
  /** Kam se dá po celé opravené trati dojet: jízdenka až na její konec, ne jen k sousedům z tabule. */
  const jizdenkaTrati = (L: string[]): string => {
    const z = L[L.length - 1];
    if (!K.jezdiVlaky(m) || L.some((x, i) => i && !K.opraveno(L[i - 1], x))) return '';
    const v = jizd === z && !naTabuli().some(q => !q.nakl && !q.ex && q.z === z);
    return v ? jizdenka(z) : `<button class="tb" data-odj="${z}">${ic('train')}Jízdenka do cíle: ${misto(z)!.cs}</button>`;
  };
  const trat = (): string => {
    const L = SM[smer];
    return `<div class="trk"><h4>${ic('kolej')}TRAŤ</h4>${
      SM.length > 1
        ? `<div class="smr">${SM.map((q, i) => {
            const t = K.celaTrat(q);
            return `<button class="tb ${i === smer ? 'on' : ''}" data-smer="${i}">${misto(q[q.length - 1])!.cs}<u class="${t.U.length ? '' : t.prace.length ? 'p' : 'd'}"></u></button>`;
          }).join('')}</div>`
        : ''
    }${celaHtml(L)}${jizdenkaTrati(L)}${K.celaTrat(L).U.length ? '<p class="pzn">Vlak nebo drezína si trať spraví i cestou, když vezou materiál. Četa ji spraví bez tebe.</p>' : ''}</div>`;
  };
  const kresli = () => {
    if (('a' in vyb && !moje().some(a => a.id === (vyb as { a: string }).a)) || ('o' in vyb && !odst())) vyb = { t: 'drezina' };
    const st = uNastupiste() || uExpresu(),
      a = 'a' in vyb ? moje().find(x => x.id === (vyb as { a: string }).a)! : null,
      sc = [...e.querySelectorAll('.trk,.rad1,.odz')].map(x => [x.scrollTop, x.scrollLeft]);
    e.innerHTML = `<div class="plate">${ic('train')}<b>NÁDRAŽÍ ${misto(m)!.cs.toUpperCase()}</b>${st ? `<span>${uExpresu() ? 'expres' : 'osobní vlak'} stojí, odjíždí v ${cas(Math.max(S.t, st.odj))}</span>` : ''}<u></u><span class="pen">${O.penizeTu()}</span></div>
    <div class="dva"><div class="lev">${a ? hlMoje(a) + dilna(a) : odst() ? hlVagon(odst()!) + dilnaVagonu(odst()!) : hlStroj((vyb as { t: string }).t) + cesty((vyb as { t: string }).t)}<div class="plcs ${moje().length + odstavene(m).length > 2 ? 'dve' : ''}">${police()}</div></div><div class="pra">${odjezdy()}${trat()}</div></div>`;
    e.querySelectorAll('.trk,.rad1,.odz').forEach((x, i) => sc[i] && ((x.scrollTop = sc[i][0]), (x.scrollLeft = sc[i][1])));
  };
  kresli();
  const hotovo = (r: string, ok: string, i: string, zv: Parameters<typeof audio.sfx>[0] = 'build') => {
    if (r !== 'ok') return void ui.toast(r, i, -1);
    audio.sfx(zv);
    ui.toast(ok, i, 1);
    (G as any).vozySem?.();
    ui.hud();
    G.save();
    kresli();
  };
  const posledni = () => (vyb = { a: S.auta![S.auta!.length - 1].id });
  e.addEventListener('click', ev => {
    const b = (ev.target as Element).closest('button') as HTMLElement | null;
    if (!b) return;
    const q = b.dataset,
      a = 'a' in vyb ? moje().find(x => x.id === (vyb as { a: string }).a) : undefined,
      t = 't' in vyb ? vyb.t : '';
    const klik = () => audio.sfx('click', { vol: 0.5 }),
      jiste = ptam;
    ptam = false;
    if (q.moje) return ((vyb = { a: q.moje }), klik(), kresli());
    if (q.stroj) return ((vyb = { t: q.stroj }), klik(), kresli());
    if (q.odst) return ((vyb = { o: +q.odst }), klik(), kresli());
    const o = odst();
    if (o && q.kvlak != null) {
      const v = vlakPro(o.v);
      if (!v) return;
      // zpátky na nádraží: pořád tentýž vagon, a když už je připojený, tak vlak, který ho má
      const k = () => odstavene(m).indexOf(o);
      return void vagony(ui, v, 'odst:' + odstavene().indexOf(o), ['Nádraží', () => nadraziOkno(ui, false, k() < 0 ? v.id : 'odst:' + k())]);
    }
    if (o && q.prodat != null) {
      if (!jiste) return ((ptam = true), klik(), kresli());
      const c = prodejOdstaveny(o);
      return hotovo(c ? 'ok' : nejdeProdatOdst(o) || 'Nejde prodat', `${VAG[o.v].cs}: prodáno, +${castka(c)}`, 'coin', 'trade');
    }
    if (q.odj)
      return (
        (jizd = jizd === q.odj || (q.odj.startsWith('ex:') && naRadku(q.odj.slice(3))) ? null : q.odj),
        klik(),
        kresli(),
        e.querySelector('.jzd')?.scrollIntoView({ block: 'nearest' }),
        undefined
      );
    if (q.vyst) return ((jizd = q.vyst), klik(), kresli());
    if (q.smer) return ((smer = +q.smer), klik(), kresli());
    if (q.zavaz != null) return (prepniZavazadla(), kresli());
    if (q.hlidat) {
      const v = ((S.auta || []) as Auto[]).find(x => x.id === q.hlidat);
      if (v) hlidej(v);
      audio.sfx('click');
      G.save();
      return kresli();
    }
    if (q.mapa) return void ui.map('zeme', q.mapa);
    if (q.jetSpoj)
      return void ui.vyjed(q.jetSpoj.startsWith('ex:') ? D.planCesty(G, q.jetSpoj.slice(3), EXPRES()) : D.planCesty(G, q.jetSpoj, K.SPOJ()));
    if (q.cety) {
      if (posliCety(ui, SM[smer], +q.cety)) (G.save(), kresli());
      return;
    }
    if (a) {
      if (q.jet != null) return void ui.map('zeme', undefined, undefined, a.id);
      if (q.nast != null) {
        ui.close();
        // nádraží jde otevřít i ze stavění; ve vlaku se nestaví
        if (ui.st.on) ui.st.close();
        return void nastup(G as any, a);
      }
      if (q.okno) {
        if (TAH[a.t]) return void vagony(ui, a, q.okno === 'oprava' ? 'vagony' : q.okno, zpet);
        if (q.okno === 'naklad') ui.naklad(a.id);
        else ui.auta(a.id);
        return ui.zpatky(...zpet);
      }
      return;
    }
    if (q.koup != null) {
      const kam = ui.G.vozy?.naKoleji(t, sVozem(t).length) || 'kolej',
        r = sDluhem(ui, () => kupLok(t));
      if (r === 'ok') posledni();
      return hotovo(r, `${AUT[t].cs} je tvoje, ${STOJI[kam]}`, AUT[t].ic, 'trade');
    }
    if (q.kvlaku)
      return void vagony(
        ui,
        moje().find(x => x.id === q.kvlaku)!,
        'lok:' + t,
        zpet
      );
    if (q.vrak) {
      const v = ((S.auta || []) as Auto[]).find(x => x.id === q.vrak);
      if (!v) return;
      const r = D.opravVrak(G as any, v);
      if (r === 'ok') vyb = { a: v.id };
      return hotovo(r, `${O.autoJm(v)} zase jede`, AUT[v.t].ic, 'motor');
    }
    if (q.postav != null) {
      const r = D.postavVozidlo(G as any, t);
      if (r === 'ok') posledni();
      return hotovo(r, `${AUT[t].cs}: hotovo`, AUT[t].ic, 'svar');
    }
    if (q.dilo != null) return hotovo(zalozDilo(G as any, DILO[t]), `${DILO[t].cs}: kostra stojí na koleji`, 'hammer');
  });
}
