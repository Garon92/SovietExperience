// Okénko stroje: výrobek, takt, moduly, třídění na výhybce, vozíky a ústav. Všechno na jedno klepnutí.
import { mn } from '../core/rod';
import { cenaStroje, stojiVTme } from '../game/vliv';
import type { Ui } from './ui';
import type { Mach } from '../core/state';
import type { Stavba } from '../data/vyroba';
import { S, JEN_RUKOU, cityS, has, hour, spend, it, save, um } from '../core/state';
import {
  KULOMET,
  NABOJE,
  STAVBY,
  STUPNE,
  PRESTAVBY,
  AKU,
  RUCNE,
  MODULY,
  VOZY,
  VYKRESY,
  TEKUTE,
  KOMBAJN,
  KONTEJNER,
  NAPLNO,
  LAZEN,
  jdeNaplno,
  PORADI,
  slotu,
  type Rec
} from '../data/vyroba';
import { POR } from '../data/poruchy';
import { ITEMS, ORDER } from '../data/items';
import { JEN_Z } from '../data/krajove';
import { KRAJ } from '../data/kraje';
import { dosahy } from '../game/dosah';
import { jedeTed } from '../game/planovac';
import { dovazi } from '../game/trasy';
import * as tov from '../game/tovarna';
import { barvy, cil, davek, hotovoD, maVyz, silaN } from '../game/vyzkum';
import { HNOJIVA, kdyRoste, skl, jdeRidit, muzeMazlit, slovyRoste, umiStavet, nabij, nabito, proStroje, setri, TEZBA, vKrabici } from '../game/yard';
import { SIGNALY } from '../game/rizeni';
import { htmlKdy, klikRizeni, slovyR, type Rozklik } from './rizeni';
import { prehledOkno } from './prehled';
import { vyzkumOkno } from './tovarna';
import { T } from './rozhovor';
import { koho as kohoZ, ZB, type Zbozi } from '../data/zbozi';
import { vazne, zatimNe } from '../game/odjinud';
import { odjinudOkno } from './odjinud';
import { ic, im, prekresli } from './kit';
import { Vyber } from './vyber';
import { audio } from '../audio/audio';
/** Kam na obrazovce ukazuje který směr dvora. */
/** Tuhle vodu dá poli přehrada v kraji. */
const zPrehrady = (Y: Ui['G']['yard'] | undefined, m: Mach, i: string) => i === 'voda' && m.k === 'pole' && !!Y?.env.zavlaha;
export const SIPKY = ['↗', '↘', '↙', '↖'];
const cz = (n: number, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString().replace('.', ',');
/** Kdo na téhle věži při nájezdu stojí: tentýž člověk, kterého ukazuje karta v Partě. */
function hlidac(ui: Ui, m: Mach) {
  const i = ui.G.veze().indexOf(m),
    h = ui.G.hlidkaTed().find(h => h.kde === 'vez' && h.i === i);
  return h ? 'Hlídá ' + h.q.name.split(' ')[0] : 'Nikdo nehlídá';
}
const JEDE: Record<string, string> = {
  kulomet: 'Hlídá',
  sloup: 'Pod proudem',
  opravna: 'Hlídá stroje kolem',
  vozovna: 'Vozí',
  ustav: 'Zkoumá',
  teplarna: 'Topí domům i strojům',
  pochoden: 'Pálí přebytek',
  cajovna: 'Vaří se',
  stozar: 'Poslouchá do dálky',
  kombajn: 'Jezdí po polích',
  prekladiste: 'Vykládá',
  velin: 'Hlídá signály',
  rampa: 'Chystá start'
};
/** Čím a kolika kusy se kulomet nabije: napřed devítky, a teprve když nejsou, náboje do pušek. */
function nabojiDo(ui: Ui, m: Mach): [string, number] | null {
  const vejde = Math.floor(KULOMET.max - (m.am || 0)),
    i = ['naboje9', 'naboje762', 'naboje12'].find(i => ui.G.count(i) > 0);
  return i && vejde > 0 ? [i, Math.min(vejde, Math.floor(ui.G.count(i)))] : null;
}
/** Čeho je ve skladu po strop a dvůr to umí vyrobit nebo vykopat. */
const plne = (ui: Ui) => ORDER.filter(i => ui.G.yard.y.made['>' + i] && ui.G.yard.plny(i));
/** Co stroj právě dělá, jednou větou, a jestli je to v pořádku. */
/** Krajová věc, která došla i ve skladu: pás nepomůže, musí se pro ni na trh, nebo do jejího kraje. */
const krajova = (Y: Ui['G']['yard'], i: string): string => {
  const k = JEN_Z[i];
  if (!k || has(S.store, i) || Y.heaps.some(h => STAVBY.rypadlo.recs!.some(r => r.h === h.k && r.out === i) && Y.inZone(h.x + 1, h.z + 1))) return '';
  return k === cityS().kraj ? ', koupíš na trhu' : `. Je jen ${KRAJ[k].v}`;
};
/** Surovina, kterou na dvoře nikdo nedělá a doma není: který stroj ji umí, nebo že tady nevzniká. */
const kdoUmi = (Y: Ui['G']['yard'], i: string): string =>
  has(S.store, i) || Y.y.m.some(m => m.hp > 0 && Y.rt.get(m)?.st !== 'zima' && [Y.rec(m)?.out, Y.rec(m)?.b?.[0]].includes(i)) ? '' : kdoVyrobi(Y, i);
/** Který stroj tady tu věc umí. Co teď kvůli počasí stojí, to neradí, když je něco jiného. */
export const kdoVyrobi = (Y: Ui['G']['yard'], i: string, koho = ''): string => {
  const dela = (R: Rec[] = []) => R.some(r => !r.h && (r.out === i || r.b?.[0] === i)),
    L = PORADI.filter(k => dela(STAVBY[k]!.recs));
  if (!L.length) return '';
  const kraj = Y.c.kraj || '',
    // na čem to v tomhle kraji vázne: stroj na to je, ale surovina se musí dovézt
    z = vazne(i, kraj);
  if (z?.i === i && !zatimNe(i, kraj)) return '. Tady nevzniká, musí se dovézt';
  const tady = L.filter(k => dela(STAVBY[k]!.recs!.filter(r => !r.kr || r.kr.includes(kraj))) && (k !== 'pole' || kdyRoste(kraj).length)),
    jede = (k: Stavba) => jedeTed(Y, k),
    umim = tady.filter(k => umiStavet(k) && dela(Y.umim(STAVBY[k]!.recs!))),
    hned = umim.some(jede) || !tady.some(jede) ? umim.filter(k => jede(k) || !umim.some(jede)) : [],
    pak = tady.filter(k => jede(k) || !tady.some(jede)),
    slovy = (L: Stavba[]) =>
      L.slice(0, 2)
        .map(k => STAVBY[k]!.cs.toLowerCase())
        .join(' nebo ');
  const dovez = z && z.i !== i ? `, ${kohoZ(z)} ale ${zatimNe(z.i, kraj) ? 'zatím ' : ''}musíš dovézt` : '';
  return hned.length
    ? `. ${koho ? koho[0].toUpperCase() + koho.slice(1) + ' umí' : 'Umí to'} ${slovy(hned)}${dovez}`
    : pak.length
      ? `. Po výzkumu ${koho || 'to'} umí ${slovy(pak)}${dovez}`
      : '. Tady nevzniká, kup nebo dovez';
};
export function stavStroje(ui: Ui, m: Mach): [string, 'ok' | 'no'] {
  const Y = ui.G.yard,
    r0 = Y.rt.get(m)!,
    q = Y.rec(m);
  // pracuje s přestávkami: řekne, na kolik procent, a co ho nejčastěji zdrží
  if (r0.uv && m.hp > 0 && !m.po) {
    const [t] = stojiProc(ui, m, { ...r0, st: r0.us, miss: r0.um }, q),
      p = Math.max(10, Math.min(90, Math.round(r0.use * 10) * 10));
    return [
      `Jede na ${p} %: ${t
        .replace(/^Stojí: /, '')
        .replace(/\. Doveď sem pás$/, '')
        .replace(/^./, z => z.toLowerCase())}`,
      'no'
    ];
  }
  return stojiProc(ui, m, { ...r0, st: r0.us, miss: r0.um }, q);
}
type RtS = NonNullable<ReturnType<Ui['G']['yard']['rt']['get']>>;
/** Zatemnění zastaví dvůr i haly stejně, tak to i stejně zní. */
export const STOJI_TMA = 'Zatemnění: stojí do pěti ráno';
function stojiProc(ui: Ui, m: Mach, r: RtS, q: ReturnType<Ui['G']['yard']['rec']>): [string, 'ok' | 'no'] {
  const Y = ui.G.yard;
  if (m.hp <= 0) return ['Rozbité', 'no'];
  if (m.po) return [POR[m.po].cs + (tov.samaSeSpravi(m) ? ', zítra pojede' : ''), 'no'];
  // plot, zeď ani věž nic nespotřebují: buď stojí, nebo leží
  if (m.k === 'plot' || m.k === 'zed') return ['Stojí', 'ok'];
  if (m.k === 'vez') {
    const h = hlidac(ui, m);
    return [h, h === 'Nikdo nehlídá' ? 'no' : 'ok'];
  }
  if (r.st === 'vypnuto') return [(m.k === 'akumulator' ? 'Drží zásobu. Čeká: ' : 'Čeká: ') + (m.kdy ? slovyR(m.kdy) : ''), 'ok'];
  if (r.vyh && m.k !== 'sklad') return [`Na pásu je moc: ${it(r.vyh[0]).cs.toLowerCase()} se vyhazuje, sklad je plný`, 'no'];
  if (r.st === 'zima')
    return [
      m.k === 'tavic'
        ? 'Není sníh, co tavit' + kdoVyrobi(Y, 'voda', 'vodu')
        : `${Y.env.obd ? 'Pod sněhem' : 'V zimě'} nic neroste. Poroste ${slovyRoste(Y.c.kraj)}`,
      'no'
    ];
  // nic nevyrobí, i když má z čeho: celý dvůr je potmě
  if (r.st === 'jede' && q?.out && stojiVTme(Y.c.id, hour())) return [STOJI_TMA, 'no'];
  if (r.st === 'jede' && m.k === 'rozhlas') {
    const n = [...Y.rt.values()].filter(q => q.rb.includes(m)).length;
    return n ? [`Hraje, zrychluje ${mn(n, 'stroj', 'stroje', 'strojů')}`, 'ok'] : ['Hraje, ale kolem nikdo nevyrábí', 'no'];
  }
  // údržba nemlčí o tom, na co sama nestačí
  const cekaT = m.k === 'opravna' && r.st === 'jede' && Y.nadSily(m);
  if (cekaT) return [`${Y.def(cekaT.k).cs} čeká na tebe: ${POR[cekaT.po!].cs.toLowerCase()}`, 'no'];
  if (r.st === 'jede' && m.k !== 'sklad') return [JEDE[m.k] || 'Jede', 'ok'];
  if (r.st === 'ceka' && m.k === 'kulomet')
    return [
      Object.keys(NABOJE).some(i => setri(Y.c, i))
        ? 'Prázdný. Náboje doma si necháváš'
        : nabojiDo(ui, m)
          ? 'Prázdný. Nabij ho'
          : 'Prázdný. Sežeň nebo vyrob náboje',
      'no'
    ];
  if (m.k === 'pochoden') return ['Čeká na přebytek', 'ok'];
  if (m.k === 'rampa' && r.st === 'plno') return ['Dnes už vzlétla, zítra znovu', 'ok'];
  if (m.k === 'elektrolyza' && r.miss === 'proud') return [m.p > 0 ? 'Málo proudu, lázeň tuhne' : 'Málo proudu, lázeň nejde rozehřát', 'no'];
  if (m.k === 'kombajn' && r.miss === 'pole') return ['Postav kolem něj pole', 'no'];
  if (m.k === 'cajovna' && r.st === 'ceka') return ['Došlo: ' + (ITEMS[r.miss]?.cs || 'pití').toLowerCase(), 'no'];
  if (r.st === 'ceka') {
    // hned po načtení ještě stroj nic nezkusil: chybí mu první věc z receptu
    const i = r.miss || q?.in?.[0]?.[0] || '',
      s = setri(Y.c, i);
    if (s) return [s, 'no'];
    return [
      'Chybí ' +
        (ITEMS[i]?.cs || 'materiál').toLowerCase() +
        (krajova(Y, i) || kdoUmi(Y, i) || (Y.linked(m) || m.k === 'opravna' ? '' : '. Doveď sem pás')),
      'no'
    ];
  }
  if (m.k === 'sklad') {
    const i = Y.ucpano(m);
    if (r.vyh) return [`Plno: ${it(r.vyh[0]).cs.toLowerCase()} z pásu se vyhazuje`, 'no'];
    return i ? [`Plno: ${it(i).cs.toLowerCase()} ${Math.floor(has(S.store, i))} z ${Y.vejde(i)}`, 'no'] : ['Přijímá', 'ok'];
  }
  if (m.k === 'vozovna' && r.st === 'plno')
    return r.miss ? [`Vozíky čekají u vrat: ${it(r.miss).cs.toLowerCase()} se do skladu nevejde`, 'no'] : ['Čeká na práci', 'ok'];
  if (m.k === 'vyhybka' && r.st === 'plno' && r.miss) return [`Stojí: ${it(r.miss).cs.toLowerCase()} nesmí žádným směrem`, 'no'];
  if (r.st === 'plno' && r.miss && q?.b?.[0] === r.miss)
    return [`Stojí: ${it(r.miss).cs.toLowerCase()} nemá kam ${TEKUTE.includes(r.miss) ? 'téct' : 'jít'}`, 'no'];
  if (r.st === 'plno')
    return [
      q?.out && Y.plny(q.out)
        ? `Sklad je plný: ${it(q.out).cs.toLowerCase()} ${Math.floor(has(S.store, q.out))} z ${Y.vejde(q.out)}`
        : 'Nemá kam dávat, pás je plný',
      'no'
    ];
  if (r.st === 'vyber') return [m.k === 'ustav' ? 'Vyber, co zkoumat' : 'Vyber, co vydávat', 'no'];
  return [
    m.k === 'reflektor' && !Y.night
      ? 'Svítí v noci'
      : m.k === 'vetrnik'
        ? 'Bezvětří'
        : m.k === 'vodni'
          ? 'Řeka zamrzla'
          : m.k === 'akumulator'
            ? 'Prázdný'
            : ['sloup', 'reflektor', 'delo', 'sirena', 'rozhlas', 'stozar', 'velin', 'vozovna', 'opravna'].includes(m.k)
              ? 'Bez proudu'
              : r.outs.length || r.tr.length || !q || !q.out
                ? 'Stojí'
                : 'Chybí pás ven',
    'no'
  ];
}
/** Kolik kusů za minutu stroj dá, když má z čeho, a z čeho se to skládá. */
export function takt(
  ui: Ui,
  m: Mach
): { /** naplno */ n: number; /** doopravdy, průměr za poslední půlminutu */ ted: number; z: [string, string][] } {
  const G = ui.G,
    Y = G.yard,
    r = Y.rt.get(m)!,
    q = Y.rec(m);
  if (!q?.out) return { n: 0, ted: 0, z: [] };
  const lid = G.yspeed(),
    sat = Y.def(m.k).kw ? r.sat : 1,
    // náboje se dělají po krabičkách, všude vedle se ale počítají po kusech
    kr = vKrabici(q.out),
    zakl = (60 / q.t) * q.n * kr,
    z: [string, string][] = [['nový stroj', cz(zakl) + ' za min']],
    n = Y.naplno(m, lid) * kr;
  if (m.lv) z.push(['vylepšení', '×' + cz(STUPNE[m.lv].k)]);
  if (m.dor) z.push(['naplno', '+' + Math.round((NAPLNO.t - 1) * 100) + ' %']);
  const mo = (m.mo || []).reduce((a, i) => a + MODULY[i].t, 0),
    nav = Y.navic(m);
  if (mo) z.push(['moduly', (mo > 0 ? '+' : '−') + Math.abs(Math.round(mo * 100)) + ' %']);
  if (nav) {
    z.push(['kusy navíc', '+' + Math.round(nav * 100) + ' %']);
    z.push(['další zadarmo', `hotovo ${Math.round((m.vbp?.[q.out] || 0) * 100)} %`]);
  }
  const vy = silaN('n_tempo') + (TEZBA.has(m.k) ? silaN('n_tezba') : 0);
  if (vy) z.push(['výzkum', '+' + Math.round(vy * 100) + ' %']);
  const rem = Y.remeslo(m.k);
  if (rem) z.push(['řemeslo města', '+' + Math.round(rem * 100) + ' %']);
  if (r.b) z.push(['rozhlas', '+' + Math.round(r.b * 100) + ' %']);
  if (Math.abs(lid - 1) > 0.01) z.push(['lidé na dvoře', '×' + cz(lid, 2)]);
  if (Y.def(m.k).kw) z.push(['proud', Math.round(sat * 100) + ' %']);
  if (r.kom) z.push(['kombajn', Y.pomaha(r) ? 'pomáhá' : 'stojí']);
  z.push(['naplno', cz(n, n < 10 ? 1 : 0) + ' za min']);
  // když stojí doopravdy, nedělá nic, i když průměr ještě dobíhá
  return { n, ted: r.us !== 'jede' && !r.uv ? 0 : n * r.use, z };
}
/** Co může k výhybce přijet: podle toho se nabízí třídění. */
function prijizdi(ui: Ui, m: Mach): string[] {
  const Y = ui.G.yard,
    o = new Set<string>();
  for (const i of Y.prijizdi(m)) o.add(i);
  for (const i of Object.values(m.vf || {})) if (i !== '-') o.add(i);
  for (const [i, n] of Object.entries(Y.y.made).sort((a, b) => b[1] - a[1])) if (i[0] !== '>' && n > 0 && o.size < 18) o.add(i);
  return [...o];
}
export function strojOkno(ui: Ui, m: Mach, pic: Record<string, string>) {
  const G = ui.G,
    Y = G.yard,
    st = ui.st,
    d = Y.def(m.k),
    [cx, cz0] = Y.mid(m),
    e = ui.popAt([cx, 1.4, cz0], '', 'stroj');
  e.classList.add('stj');
  let sig = '',
    /** výhybka: kterému směru se právě vybírá věc */ smer: number | null = null;
  /** čidla: co je rozkliknuté */ const roz: Rozklik = {};
  /** věci, které se stroje týkají: ty se čidlu nabídnou první */
  const blizke = () => {
    const q = Y.rec(m);
    return [...new Set([...(q?.out ? [q.out] : m.f ? [m.f] : []), ...(q?.in || []).map(x => x[0])])];
  };
  audio.sfx('click', { vol: 0.4 });
  const kruh = () => G.yv.showDosah(dosahy(Y, m.k, cx, cz0, m).L);
  kruh();
  const vyb = new Vyber('data-m="fi:');
  /** Co ve skladu je: napřed, co se už nevejde, protože kvůli tomu dvůr stojí. */
  const veSkladu = () => {
    // i načatá krabička jsou zásoby: počítají se kusy
    const L = ORDER.filter(i => has(S.store, i) > 0),
      P = plne(ui);
    return [...L.filter(i => P.includes(i)), ...L.filter(i => !P.includes(i))];
  };
  /** Co se vydává po krabičkách, u toho je napsané, kolik jich je a kolik kusů zbude. */
  const krabicky = (i: string): [string, string][] => {
    const n = has(S.store, i),
      k = vKrabici(i);
    return k > 1 && n
      ? [['ve skladu', `${n} ks`], ['po krabičkách', `${skl(i)} po ${k} ks`], ...((n % k ? [['zbude', `${n % k} ks`]] : []) as [string, string][])]
      : [];
  };
  /** Co jde vydávat: napřed co ve skladu je, za tím co dvorem prochází a zrovna došlo. */
  const naVydej = () => {
    const L = ORDER.filter(
      i => !JEN_RUKOU.has(i) && (i === m.f || (!ITEMS[i].slot && (skl(i) > 0 || ((Y.y.made[i] || 0) > 0 && !TEKUTE.includes(i)))))
    );
    return [...L.filter(i => skl(i) > 0), ...L.filter(i => skl(i) <= 0)];
  };
  const vyhybka = () => {
      if (!maVyz('trideni'))
        return `<button class="bt" style="width:100%;margin-bottom:7px" data-m="vyz:trideni">${ic('zamek')}Třídění: výzkum</button>`;
      const r = Y.rt.get(m)!;
      // vyhrazený směr, kterým už nic nevede: nic nezdržuje, počká na nový pás, a jde zrušit
      const stare = Object.keys(m.vf || {})
        .map(Number)
        .filter(q => !r.od.includes(q));
      const odpoj = stare.length
        ? `<div class="vyh odp">${stare
            .map(
              q =>
                `<div class="vyr" ${T('Odpojený směr', 'Nic tudy nevede, tak to nic nezdržuje. Platit začne, až sem zase povedeš pás.')}><b>${SIPKY[q]}</b><span class="it s">${m.vf![q] === '-' ? ic('x') : im(m.vf![q])}</span><button class="ib" data-m="vfz:${q}" ${T('Zapomenout')}>${ic('x')}</button></div>`
            )
            .join('')}</div>`
        : '';
      if (r.od.length < 2 && !r.od.some(q => m.vf?.[q])) return '<div class="mono sm">Veď z ní dva pásy, pak půjde třídit.</div>' + odpoj;
      return (
        `<div class="vyh">${r.od
          .map(q => {
            const f = m.vf?.[q];
            return `<div class="vyr"><b>${SIPKY[q]}</b><button class="it s ${smer === q ? 'sel' : ''}" data-m="sm:${q}" ${T('Co smí tudy', f ? (f === '-' ? 'Nic.' : it(f).cs + ' a nic jiného.') : 'Cokoliv, co nemá svůj směr.')}>${f === '-' ? ic('x') : f ? im(f) : ic('bezkonce')}</button><button class="ib ${m.vp === q ? 'on' : ''}" data-m="vp:${q}" ${T('Přednost', 'Dokud je tu místo, jede všechno sem.')}>${ic('star')}</button></div>`;
          })
          .join('')}</div>` +
        (smer != null
          ? `<div class="rcs"><button class="it s" data-m="vf:" ${T('Cokoliv')}>${ic('bezkonce')}</button><button class="it s" data-m="vf:-" ${T('Nic')}>${ic('x')}</button>${prijizdi(
              ui,
              m
            )
              .map(i => `<button class="it s ${m.vf?.[smer!] === i ? 'sel' : ''}" data-m="vf:${i}" ${T(it(i).cs)}>${im(i)}</button>`)
              .join('')}</div>`
          : '') +
        odpoj
      );
    },
    dopUp = () => tov.dopad(Y, m, { lv: (m.lv || 0) + 1 }),
    /** Lázeň by na to neměla proud: rozjetá várka doběhne, další se už nerozjede. */
    lazenT = (D: tov.Dopad) =>
      D.lazen
        ? `Lázeň pak chce aspoň ${D.lazen[0]} kW a dostane ${D.lazen[1]}. ${m.p > 0 ? 'Tahle várka doběhne, další už ne.' : 'Nerozjede se.'}`
        : '',
    moduly = () => {
      const n = tov.mistaM(m);
      if (!n) return '';
      const L = m.mo || [],
        // co přidává ten, který už tam je
        bezM = (k: number) => {
          const bez = { ...m, mo: L.filter((_, q) => q !== k) };
          return tov.dopad(Y, bez, { mo: [...bez.mo, L[k]] }).r;
        };
      return `<div class="mod"><span ${T('Moduly', 'Místo přibude s každým vylepšením stroje.')}>${ic('modul')}</span>${Array.from(
        { length: n },
        (_, i) =>
          L[i]
            ? `<button class="it s sel" data-m="mo:-${i}" ${T(it(L[i]).cs, '', bezM(i), 'Klik: vyndat.')}>${im(L[i])}</button>`
            : `<i class="pr"></i>`
      ).join('')}<u></u>${Object.keys(MODULY)
        .map(i => {
          // co modul udělá s tímhle strojem, ne co umí obecně: pekárna proud nebere a úsporu nemá na čem
          const D = tov.dopad(Y, m, { mo: [...L, i] }),
            nic = !D.r.length;
          return `<button class="it s ${G.count(i) && L.length < n && !nic ? '' : 'off'}" ${nic ? 'data-nic="1"' : ''} data-m="mo:${i}" ${T(
            it(i).cs,
            nic ? 'Tady nic nezmění: proud to nebere a nekouří.' : lazenT(D),
            [...D.r, ['máš', String(G.count(i))]],
            nic ? '' : 'Klik: vložit.'
          )}>${im(i)}<span class="n">${G.count(i)}</span></button>`;
        })
        .join('')}</div>`;
    },
    ustav = () => {
      const c = cil(),
        p = c ? hotovoD(c) / davek(c) : 0;
      return (
        `<div class="flw pp">${(c ? barvy(c) : VYKRESY.slice(0, 3))
          .map(
            i =>
              `<span class="c1 ${(m.in[i] || 0) >= 1 ? '' : 'no'}" ${T(it(i).cs, 'V ústavu.', [['v zásobách', String(skl(i))]])}>${im(i)}${m.in[i] || 0}</span>`
          )
          .join('')}</div>` +
        `<button class="bt" style="width:100%;margin-bottom:7px" data-m="vyz:">${ic('vyzkum')}${c ? `${c.cs} · ${Math.floor(p * 100)} %` : 'Vybrat výzkum'}</button>`
      );
    },
    vozovna = () => {
      const r = Y.rt.get(m)!,
        V = r.vz || [],
        jede = V.filter(v => v.st).length;
      return (
        `<div class="flw pp"><span class="c1" ${T(
          'Vozíky',
          'Dovezou ze zásob i od stroje ke stroji, co nikdo jiný nevozí. Na pár kusů chvíli počkají, jestli nepřibude.',
          [
            ['v pohybu', String(jede)],
            ['uveze naráz', String(Y.uveze(m))],
            ['obslouží strojů', String(r.kol?.length || 0)]
          ]
        )}>${ic('vozik')}${jede}/${m.voz || VOZY.zaklad}</span></div>` +
        ((m.voz || VOZY.zaklad) < VOZY.max
          ? `<div class="ac3 lep"><button class="bt" data-m="voz" ${G.can(VOZY.cena) ? '' : 'disabled'}>${ic('plus')}Další vozík</button><div class="cst">${ui.cost(VOZY.cena)}</div></div>`
          : '')
      );
    },
    /** Co sem mají auta vozit: ptá se, až když je ramp víc a mají si zboží rozdělit. */
    vykladka = () => {
      if (m.k !== 'prekladiste' || (!m.jen && Y.y.m.filter(q => q.k === 'prekladiste').length < 2)) return '';
      const L = [...new Set([...dovazi(Y.c.id), ...(m.pri || []).map(q => q[0]), ...(m.jen ? [m.jen] : [])])];
      return `<div class="mono sm" ${T('Co sem auta vykládají', 'Bez výběru si rampy dodávku rozdělí samy: napřed zapnuté, ze kterých vede pás k někomu, kdo ji bere.')}>Auta sem vozí</div><div class="flw pp" style="flex-wrap:wrap"><button class="bt ${m.jen ? 'g' : ''}" data-m="jen:">Cokoli</button>${L.map(i => `<button class="it s ${m.jen === i ? 'sel' : ''}" data-m="jen:${i}" ${T(it(i).cs, 'Tahle rampa bude brát jen tohle a nikam jinam se to nevyloží.')}>${im(i)}</button>`).join('')}</div>`;
    },
    /** Co má na rampě překladiště nebo v násypce kombajn. */
    naruc = () => {
      if (m.k !== 'prekladiste' && m.k !== 'kombajn') return '';
      const L = m.pri || [],
        P = Y.rt.get(m)!.pol || [];
      return (
        vykladka() +
        (m.k === 'kombajn'
          ? `<div class="flw pp"><span class="c1 ${P.length ? '' : 'no'}" ${T('Pole v dosahu', 'Samo je zaleje i sklidí. Rostou o polovinu rychleji.')}>${ic('klas')}${P.length}</span><span class="c1 ${m.in.voda ? '' : 'no'}" ${T('Voda', 'Teče potrubím, jede pásem, nebo ji bere ze zásob.')}>${im('voda')}${m.in.voda || 0}/${KOMBAJN.n}</span></div>`
          : '') +
        (L.length
          ? `<div class="flw pp" style="flex-wrap:wrap">${L.slice(0, L.length > 8 ? 7 : 8)
              .map(
                ([i, n]) => `<span class="c1" ${T(it(i).cs, m.k === 'kombajn' ? 'V násypce.' : 'Na rampě, jde na pásy kolem.')}>${im(i)}${n}</span>`
              )
              .join('')}${
              L.length > 8
                ? `<span class="c1" ${T(
                    'A ještě',
                    L.slice(7)
                      .map(([i, n]) => `${it(i).cs} ${n}×`)
                      .join(', ')
                  )}>+${L.length - 7}</span>`
                : ''
            }</div>`
          : '')
      );
    },
    /** Přestavby krajovou věcí: co stroj už má a co by ještě unesl. */
    prestavby = () => {
      if (m.hp <= 0) return '';
      const L = tov.prestavby(m),
        ma = Object.entries(m.pr || {}).filter(q => q[1]);
      if (!L.length && !ma.length) return '';
      return (
        (ma.length
          ? `<div class="mod">${ma
              .map(([id, n]) => {
                const p = PRESTAVBY.find(p => p.id === id)!;
                return `<i class="it s sel" ${T(p.cs, p.t[0].toUpperCase() + p.t.slice(1) + '.')}>${im(p.i)}${n! > 1 ? `<span class="n">${n}</span>` : ''}</i>`;
              })
              .join('')}</div>`
          : '') +
        L.map(
          p =>
            `<div class="ac3 lep"><button class="bt" data-m="pr:${p.id}" ${G.can([[p.i, 1]]) ? '' : 'disabled'} ${T(p.cs, p.t[0].toUpperCase() + p.t.slice(1) + '.', [], 'Zbouráním se vrátí.')}>${ic(ITEMS[p.i] && p.id === 'pl' ? 'plat' : p.i)}${p.cs}</button><div class="cst">${ui.cost([[p.i, 1]])}</div></div>`
        ).join('')
      );
    },
    vDosahu = () =>
      m.k !== 'vozovna' &&
      (!!d.recs || m.k === 'kulomet' || m.k === 'ustav') &&
      Y.y.m.some(v => v.k === 'vozovna' && Math.hypot(Y.mid(v)[0] - cx, Y.mid(v)[1] - cz0) <= VOZY.r);
  const L = () => {
    const r = Y.rt.get(m);
    if (!r || !e.isConnected) return false;
    const R = Y.recs(m),
      q = Y.rec(m),
      zdr = (d.kw || 0) < 0,
      s = stavStroje(ui, m),
      fc = Y.fixCost(m),
      kw = Y.kwOf(m),
      ammo = m.k === 'kulomet',
      nab = ammo ? nabojiDo(ui, m) : null,
      max = Y.hpMax(m),
      up = tov.dalsiStupen(m),
      pal = q && !q.out ? q.in[0][0] : '',
      kwz = zdr ? (m.k === 'akumulator' ? 0 : Y.vykon(m)) : 0,
      tk = q?.out ? takt(ui, m) : null,
      chce = m.k === 'ustav' ? (cil() ? barvy(cil()!) : []) : (q?.in || []).map(x => x[0]),
      jdeNap = m.hp > 0 && !m.po && chce.some(i => proStroje(Y.c, S.store, i) >= vKrabici(i) && Y.accept(m, i)),
      vz = vDosahu();
    const h =
      `<h3><i class="pc3" style="background-image:url(${pic[m.k]})"></i><span>${d.cs}${m.lv ? `<em ${T(STUPNE[m.lv].cs, `Jede ${cz(STUPNE[m.lv].k)}× rychleji.`)}>${'★'.repeat(m.lv)}</em>` : ''}<small class="${s[1]}">${s[0]}</small></span></h3>` +
      (m.po ? `<button class="bt g" style="width:100%;margin:6px 0" data-m="po">${ic(POR[m.po].ic)}Vyřešit</button>` : '') +
      (R.length > 1
        ? `<div class="rcs">${R.map((x, i) => {
            const o = x.out || x.in[0][0];
            // stejná věc jde vyrobit dvěma způsoby: v rohu je vidět, z čeho
            const jiny = x.out && R.filter(y => y.out === x.out).length > 1 ? x.in[0][0] : '';
            return `<button class="it s ${i === m.rec ? 'sel' : !G.can(tov.kDosazeni(q, x)) ? 'off' : ''}" data-m="rec:${i}" ${T(it(o).cs + (jiny ? ' z: ' + it(jiny).cs.toLowerCase() : ''), x.out ? (x.b ? 'Přitom vzniká ' + it(x.b[0]).cs.toLowerCase() + ' a musí mít kam téct.' : '') : m.k === 'cajovna' ? 'Tohle se bude večer nalévat.' : 'Tímhle se topí.', x.out ? [...x.in.map(([a, n]) => [it(a).cs, n + '×'] as [string, string]), ...(x.z || []).map(([a, n]) => ['zasadit jednou: ' + it(a).cs.toLowerCase(), n + '×'] as [string, string]), ['vyrobí', `${x.n}× za ${cz(x.t)} s`], ...(x.b ? [['a k tomu', `${x.b[1]}× ${it(x.b[0]).cs.toLowerCase()}`] as [string, string]] : [])] : [])}>${im(o)}${jiny ? `<span class="zc">${im(jiny)}</span>` : ''}${x.n > 1 ? `<span class="n">${x.n}</span>` : ''}</button>`;
          }).join('')}</div>`
        : '') +
      (q && q.out
        ? `<div class="flw pp">${
            q.in
              .map(
                ([i, n]) =>
                  // zčervená, jen když na ni stroj opravdu čeká, ne na chvilku mezi dvěma várkami
                  `<span class="c1 ${(r.us === 'ceka' && r.um === i) || (m.hp > 0 && (r.du['ceka:' + i] || 0) > 0.2) ? 'no' : ''}" data-co="${i}" ${T(
                    it(i).cs,
                    zPrehrady(Y, m, i) ? 'Pole zalévá přehrada v kraji, vodu sem nenos.' : TEKUTE.includes(i) ? 'Teče i potrubím.' : '',
                    [
                      ['na jednu várku', String(n * vKrabici(i))],
                      ['v zásobách', String(has(S.store, i))]
                    ]
                  )}>${im(i)}${zPrehrady(Y, m, i) ? ic('check') : (m.in[i] || 0) * vKrabici(i)}</span>`
              )
              .join('') || ic('bagr')
          }<b>→</b><span class="c1" data-co="${q.out}" ${T(it(q.out).cs, '', [['v zásobách', String(has(S.store, q.out))]])}>${im(q.out)}${m.out * vKrabici(q.out)}</span>${
            q.b
              ? `<span class="c1 vdl ${r.st === 'plno' && r.miss === q.b[0] ? 'no' : ''}" ${T(
                  it(q.b[0]).cs,
                  'Vzniká zároveň a musí mít kam téct: potrubím, do skladu hned vedle, nebo do pochodně.',
                  [
                    ['z jedné várky', String(q.b[1])],
                    ['v zásobách', String(has(S.store, q.b[0]))]
                  ]
                )}>+${im(q.b[0])}${m.ob || 0}</span>`
              : ''
          }${Object.entries(m.bed || {})
            .map(
              ([i, n]) =>
                `<span class="c1 bed" ${T(`${it(i).cs} v bedně`, 'Pás jí podává víc, než stroj stíhá. Vezme si ji z bedny, plnou bednu někdo odnese do skladu.')}>${ic('crate')}${im(i)}${n}</span>`
            )
            .join('')}</div>`
        : '') +
      // hnojivo si bere samo: ať je vidět, z čeho, a dá se mu zakázat poslední kus
      (m.k === 'pole' || m.k === 'sklenik'
        ? `<div class="takt" style="align-items:center" ${T(
            'Přihnojuje se ze skladu',
            'Napřed ledkem, pak sírou. Z jedné dávky je šest sklizní a každá druhá dá o kus víc. Klik na věc: poslední si nechat.',
            [
              [
                'teď',
                (m.hn || 0) > 0 ? `${it(m.hz || HNOJIVA[0]).cs.toLowerCase()}, ještě ${mn(m.hn!, 'sklizeň', 'sklizně', 'sklizní')}` : 'bez hnojiva',
                (m.hn || 0) > 0 ? 1 : 0
              ]
            ]
          )}><small>přihnojuje</small>${HNOJIVA.map(
            i =>
              `<button class="it s ${skl(i) ? '' : 'dos'} ${Y.c.min?.[i] ? 'sel' : ''}" data-m="hn:${i}" ${T(it(i).cs, Y.c.min?.[i] ? `Necháváš si ${Y.c.min[i] * vKrabici(i)}, na ty se nesáhne. Klik: smí vzít všechno.` : 'Bere si všechno, co ve skladu je. Klik: poslední si nechat.')}>${im(i)}<span class="n">${has(S.store, i)}</span></button>`
          ).join('')}</div>`
        : '') +
      // co tady nevzniká a doma to není: odkud to brát, jedním klikem
      ((m.k === 'ustav' ? [] : chce).map(i => (skl(i) ? undefined : vazne(i))).filter((z, j, A) => z && A.indexOf(z) === j) as Zbozi[])
        .map(
          z =>
            `<button class="bt odkb" data-m="odj:${z.id}" ${T('Odkud to brát', (zatimNe(z.i, Y.c.kraj) ? 'Tady to zatím neumíš.' : 'Tady nevzniká.') + ' Ukáže, kde toho mají dost a jak to nechat vozit.')}>${im(z.i)}Odkud brát ${kohoZ(z)}</button>`
        )
        .join('') +
      (tk
        ? `<div class="takt" ${T('Kolik právě dělá', 'Průměr za poslední půlminutu. Minuta je skutečná, ne herní.', tk.z)}><b>${cz(tk.ted, tk.ted < 9.95 ? 1 : 0)}</b>${r.use < 0.95 ? `<small>z ${cz(tk.n, tk.n < 10 ? 1 : 0)}</small>` : ''} za min<i class="${r.use < 0.8 ? 'malo' : ''}"><s style="width:${Math.round(r.use * 20) * 5}%"></s></i></div>`
        : '') +
      (zdr
        ? m.k === 'akumulator'
          ? `<div class="flw pp"><span class="c1">${ic('battery')}${Math.round(((m.e || 0) / AKU) * 100)} %</span></div>`
          : `<div class="flw pp">${pal ? `<span class="c1 ${m.in[pal] ? '' : 'no'}">${im(pal)}${m.in[pal] || 0}</span><b>→</b>` : ''}<span class="c1 ${kwz ? '' : 'no'}">${ic('bolt')}${kwz} kW</span></div>`
        : '');
    const h2 =
      (m.k === 'velin'
        ? `<div class="cid" style="justify-content:center;gap:9px">${SIGNALY.map((s, i) => `<i class="zr ${Y.svit & (1 << i) ? 'on' : ''}" style="--c:${s.c}"></i>`).join('')}</div><button class="bt g" style="width:100%;margin-bottom:7px" data-m="velin">${ic('velin')}Nastavit signály</button>`
        : '') +
      (m.k === 'ustav' ? ustav() : '') +
      (m.k === 'vyhybka' ? vyhybka() : '') +
      (m.k === 'vozovna' ? vozovna() : '') +
      naruc() +
      (m.k === 'vydej'
        ? vyb.html(
            naVydej(),
            i =>
              `<button class="it s ${m.f === i ? 'sel' : ''} ${skl(i) ? '' : 'dos'}" data-m="f:${i}" ${T(it(i).cs, skl(i) ? '' : has(S.store, i) > 0 ? 'Na celou krabičku to nestačí. Výdej počká, až přibude.' : 'Ve skladu došlo. Výdej počká, až přibude.', krabicky(i))}>${im(i)}<span class="n">${skl(i)}</span></button>`
          )
        : '') +
      (m.k === 'sklad'
        ? `<div class="mono sm" ${T('Kolik se vejde', `Další sklad přidá 60${maVyz('k_dalny') ? `, kontejner ${KONTEJNER}` : ''} od každé věci.`)}>Od každého se vejde ${Y.cap()}.</div>` +
          vyb.html(
            veSkladu(),
            i =>
              `<div class="it s" ${T(it(i).cs, Y.plny(i) ? 'Víc se nevejde, stroje s tím čekají. Použij to, prodej, nebo přistav sklad.' : '', [['ve skladu', `${has(S.store, i)} z ${Y.vejde(i)}`]])}>${im(i)}<span class="n ${Y.plny(i) ? 'pln' : ''}">${has(S.store, i)}</span></div>`
          )
        : '') +
      (ammo
        ? `<div class="flw pp"><span class="c1 ${m.am ? '' : 'no'}" ${T(
            'Nabito',
            'Co nevystřílí, to se při zbourání vrátí.',
            nabito(m).map(([i, n]) => [it(i).cs, n] as [string, number])
          )}>${im(nabito(m)[0]?.[0] || 'naboje9')}${Math.floor(m.am || 0)}/${KULOMET.max}</span></div>`
        : '') +
      (m.hp > 0 ? moduly() : '') +
      prestavby() +
      (kw > 0 && m.hp > 0 && m.k !== 'reflektor'
        ? `<div class="mono sm">${r.net >= 0 && Y.nets[r.net]?.have ? (m.k === 'elektrolyza' && Y.satKdyby(m) < LAZEN.sat ? `proud ${Math.floor(Y.satKdyby(m) * 100)} %, lázeň chce aspoň ${LAZEN.sat * 100} %` : `proud ${Math.round((d.recs ? Y.satKdyby(m) : Y.satM(m)) * 100)} %, bere ${Math.round(kw)} kW`) : m.k === 'elektrolyza' ? `chce aspoň ${LAZEN.sat * 100} % proudu, jinak lázeň ztuhne` : d.recs ? `bez proudu jede na ${RUCNE * 100} %` : 'chybí proud'}</div>`
        : '') +
      (m.hp > 0 && jdeRidit(m.k)
        ? htmlKdy(Y, m, roz, 'm', blizke(), { slovo: (d.kw || 0) < 0 ? 'Dává proud, jen když' : undefined, proud: (d.kw || 0) > 0 })
        : '') +
      (m.hp > 0 && m.hp < max ? `<div class="hp" style="margin:4px 0"><i style="width:${(m.hp / max) * 100}%"></i></div>` : '') +
      (up && m.hp > 0 && maVyz(up.v)
        ? `<div class="ac3 lep"><button class="bt" data-m="up" ${G.can(up.cena) ? '' : 'disabled'} ${T('Vylepšit', lazenT(dopUp()), [...dopUp().r, ...(maVyz('moduly') && slotu(m.k, (m.lv || 0) + 1) > slotu(m.k, m.lv) ? [['místo na modul', '+1'] as [string, string]] : [])])}>${ic('stupen')}Vylepšit</button><div class="cst">${ui.cost(up.cena)}</div></div>`
        : '') +
      (um('mecTrikrat') && muzeMazlit(m.k) && m.hp > 0
        ? `<div class="ac3 lep"><button class="bt ${m.obl ? 'g' : ''}" data-m="obl" ${T('Mazlíček', 'Jeden stroj na dvoře jede třikrát rychleji.')}>${ic('heart')}${m.obl ? 'Tvůj mazlíček' : 'Vybrat za mazlíčka'}</button></div>`
        : '') +
      (r.st === 'plno' && q?.b && r.miss === q.b[0] && tov.mistoSkladu(G, m)
        ? `<div class="ac3"><button class="bt g" data-m="vsk" ${G.can(cenaStroje('sklad')) ? '' : 'disabled'} ${T('Přistavět sklad', `Postaví se těsně vedle a ${it(r.miss).cs.toLowerCase()} do něj půjde samo.`)}>${ic('home')}Přistavět sklad</button><div class="cst">${ui.cost(cenaStroje('sklad'))}</div></div>`
        : '') +
      `<div class="ac3">${fc.length ? `<button class="bt g" data-m="fix" ${G.can(fc) ? '' : 'disabled'}>${ic('oprava')}Opravit</button><div class="cst">${ui.cost(fc)}</div>` : ''}${ammo ? `<button class="bt g" data-m="ammo" ${nab ? '' : 'disabled'} ${T('Nabít', nab ? `Vezme ${nab[1]}× ${it(nab[0]).cs.toLowerCase()}.` : (m.am || 0) >= KULOMET.max - 1 ? 'Je plný.' : 'Nemáš náboje.')}>${ic('kulomet')}Nabít</button>` : ''}${m.k === 'sklad' ? `<button class="bt" data-m="bag" ${T('Vzít nebo uložit', 'Otevře batoh a vedle něj sklad.')}>${ic('bag')}Vzít nebo uložit</button>` : ''}${jdeNap ? `<button class="bt" data-m="nap" ${T('Doplnit rukou', 'Naplní stroj tím, co je v zásobách.')}>${ic('crate')}Doplnit</button>` : ''}${m.hp > 0 && jdeNaplno(m.k) ? `<button class="ib ${m.dor ? 'on' : ''}" data-m="dor" ${T('Naplno', `Jede o ${Math.round((NAPLNO.t - 1) * 100)} % rychleji, ale kouří třikrát tolik a častěji se pokazí. Kouř vidí nájezdníci.`, [], m.dor ? 'Klik: zvolnit.' : 'Klik: hnát.')}>${ic('naplno')}</button>` : ''}${vz ? `<button class="ib ${m.bv ? 'off' : 'on'}" data-m="bv" ${T('Vozíky', m.bv ? 'Sem nejezdí.' : 'Jezdí sem.', [], 'Klik: změnit.')}>${ic('vozik')}</button>` : ''}<button class="ib" data-m="turn" ${T('Otočit', G.yard.size(m.k)[0] === G.yard.size(m.k)[1] ? 'Jen kvůli vzhledu: bere i dává ze všech stran.' : 'Postaví se napříč. Proud mu zůstane, pás vedle se ho ale může přestat dotýkat.', [], 'R')}>${ic('tocit')}</button><button class="ib" data-m="del" ${T('Zbourat', 'Materiál se vrátí.')}>${ic('bourat')}</button></div>`;
    const cele = h + h2;
    // držené tlačítko se pod prstem nevymění, klik by se ztratil
    if (cele !== sig && !e.matches(':active')) {
      sig = cele;
      prekresli(e, cele);
      ui.refit(e);
    }
    return true;
  };
  L();
  const t = setInterval(() => {
    if (!L()) {
      clearInterval(t);
      G.yv?.showDosah(null);
    }
  }, 350);
  /** Jiné okno a zpátky k tomuhle stroji. */
  const vedle = (f: () => void) =>
    ui.odskoc(
      d.cs,
      () => {
        st.podokno = st.on;
        f();
      },
      L
    );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('[data-m]') as HTMLButtonElement;
    if (!b || b.disabled) return;
    const a = b.dataset.m!;
    audio.sfx('click', { vol: 0.5 });
    if (a.startsWith('odj:')) return vedle(() => odjinudOkno(ui, ZB[a.slice(4)]));
    if (a.startsWith('hn:')) {
      const i = a.slice(3),
        M = (Y.c.min ||= {});
      if (M[i]) delete M[i];
      else M[i] = 1;
      G.save();
    } else if (a.startsWith('rec:')) {
      const ted = Y.rec(m),
        novy = Y.recs(m)[+a.slice(4)];
      if (tov.tyzVyrobek(ted, novy)) return;
      let jde = true;
      st.nastav(m, () => (jde = tov.zmenVyrobek(G, m, +a.slice(4))));
      if (!jde) ui.toast('Chybí ' + it(tov.kDosazeni(ted, novy)[0][0]).cs.toLowerCase(), 'sazenice', -1);
      st.pamatuj(m);
    } else if (a.startsWith('fi:')) vyb.klik(a.slice(3));
    else if (a.startsWith('f:')) {
      if (m.out && m.f) G.stash(m.f);
      m.out = 0;
      m.f = a.slice(2);
      Y.index();
    } else if (a.startsWith('jen:')) {
      if (a.length > 4) m.jen = a.slice(4);
      else delete m.jen;
    } else if (a.startsWith('sm:')) smer = smer === +a.slice(3) ? null : +a.slice(3);
    else if (a.startsWith('ri:')) {
      if (klikRizeni(a.slice(3), m, roz, blizke(), { sig: Y.y.sig })) st.pamatujRizeni(m);
    } else if (a === 'velin') {
      return vedle(() => prehledOkno(ui, 'rizeni'));
    } else if (a.startsWith('vfz:')) {
      const V = { ...(m.vf || {}) };
      delete V[+a.slice(4)];
      m.vf = Object.keys(V).length ? V : undefined;
      Y.index();
      G.save();
    } else if (a.startsWith('vf:')) {
      const i = a.slice(3),
        V = { ...(m.vf || {}) };
      if (i) V[smer!] = i;
      else delete V[smer!];
      m.vf = Object.keys(V).length ? V : undefined;
      smer = null;
      Y.index();
      G.save();
    } else if (a.startsWith('vp:')) {
      const q = +a.slice(3);
      m.vp = m.vp === q ? undefined : q;
      Y.index();
      G.save();
    } else if (a.startsWith('mo:-')) tov.vyndejModul(G, m, +a.slice(4));
    else if (a.startsWith('mo:') && b.dataset.nic) ui.toast('Tady by ten modul nic nezměnil', 'modul', -1);
    else if (a.startsWith('mo:')) {
      if (!tov.vlozModul(G, m, a.slice(3)))
        ui.toast((m.mo?.length || 0) >= tov.mistaM(m) ? 'Další modul se nevejde' : 'Modul vyrobí montáž', 'modul', -1);
    } else if (a === 'dor') tov.naplno(G, m);
    else if (a.startsWith('pr:')) {
      st.naMiste(m, () => tov.prestav(G, m, a.slice(3) as any));
      kruh();
    } else if (a === 'voz') tov.pridejVozik(G, m);
    else if (a === 'vsk') st.skladK(m);
    else if (a === 'bv') {
      m.bv = m.bv ? undefined : 1;
      Y.index();
      G.save();
    } else if (a === 'nap') {
      if (Y.naplnit(m)) audio.sfx('loot', { vol: 0.6 });
    } else if (a.startsWith('vyz:')) {
      return vedle(() => vyzkumOkno(ui, a.slice(4)));
    } else if (a === 'po') {
      ui.close();
      void G.porucha(m);
      return;
    } else if (a === 'obl') {
      const byl = m.obl;
      for (const q of Y.y.m) delete q.obl;
      if (!byl) m.obl = 1;
      G.save();
    } else if (a === 'up') st.naMiste(m, () => tov.vylepsi(G, m));
    else if (a === 'fix') G.fix(m);
    else if (a === 'ammo') {
      const n = nabojiDo(ui, m);
      if (n) {
        if (G.pay([n])) nabij(m, n[0], n[1]);
        audio.sfx('reload');
      }
    } else if (a === 'turn') st.otocStroj(m);
    else if (a === 'del') {
      ui.close();
      st.zbourej(m);
      return;
    } else if (a === 'bag') {
      ui.close();
      if (st.on) st.close();
      ui.bag('sklad');
      return;
    }
    L();
    save();
    G.checkGoals();
  });
}
export type { Stavba };
