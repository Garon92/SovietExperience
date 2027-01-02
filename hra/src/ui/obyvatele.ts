// Okno Domov: kolik lidí tu žije, kolik by jich mohlo a co jediné chybí. A domy: kde už se dá bydlet a co chtějí ostatní.
import { jedlici } from '../game/domov';
import { veVagonu } from '../game/vagon';
import { maSiluetu, oblohaS, silueta } from './silueta';
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { S, cityS, dayN, type City } from '../core/state';
import { planOprav, rozbite } from '../game/yard';
import { zuri } from '../game/vanice';
import { mn } from '../core/rod';
import { ITEMS } from '../data/items';
import { MYRULES } from '../data/rules';
import { bonusyT } from '../game/bonusy';
import { jeDum, jmenoDomu, ikonaDomu, obytny, ucelDomu } from '../world/domy';
import type { Bld } from '../world/panelak';
import { coDa } from '../game/vynosy';
import { halaJde } from '../game/tovarna';
import { topiMesto } from '../game/krajove';
import { promena } from '../game/okoli';
import {
  brzda,
  cenaOpravy,
  chybiNaOpravy,
  kolikMuze,
  NA_BYT,
  nocniOpravy,
  opraveny,
  MIN_VCHODU,
  opravVchod,
  Oprava,
  prace,
  predpoved,
  SMERY,
  Smer,
  Strop,
  stropy,
  topiSe,
  trpi,
  obranaM,
  strachM
} from '../game/obyvatele';
import { stopaOpravy } from '../game/okoli';
import { rozestavene, STAVENI } from '../game/pristav';
import { tokDne } from '../game/dvory';
import { stavetDum } from './pristav';
import { audio } from '../audio/audio';
import { ic, prazdno, prekresli, trvaR } from './kit';
import { T } from './rozhovor';
import { misto } from '../data/mista';
import { domov } from '../game/svet';
import { daSeBydlet } from '../game/stehovani';
import { tamHtml } from './tam';
import { trasa } from '../game/adresa';
import { odchod } from '../game/podzemi';
import { doDomu, domuPak } from '../game/misto';
const bytovy = (B?: Bld) => !!B && (obytny(B) || jeDum(B));
/** Pět věcí, na kterých záleží, jestli někdo přijde. */
const VECI: Record<Strop, { cs: string; ic: string; t: string }> = {
  misto: { cs: 'Byty', ic: 'window', t: 'Kde jde proud a topení, tam se dá bydlet.' },
  teplo: { cs: 'Teplo', ic: 'fire', t: 'V zimě se topí uhlím a dřevem ze skladu.' },
  jidlo: { cs: 'Jídlo', ic: 'food', t: 'Prvních pár lidí se uživí samo, ostatní jedí ze skladu.' },
  bezpeci: { cs: 'Bezpečí', ic: 'shield', t: 'Obrana domu a strach ve městě.' },
  dosah: { cs: 'Je o tobě slyšet', ic: 'radio', t: 'Vysílačka a opravené vysílače volají další lidi.' }
};
export interface Chybi {
  ic: string;
  t: string;
  /** tlačítko, které tam dovede */ cs: string;
  f: () => void;
}
/** Jedna věta: co drží domov zpátky, a kam s tím. */
export function coChybiDoma(ui: Ui): Chybi {
  const G = ui.G,
    c = G.c,
    b = brzda(c),
    H = Object.values(c.houses),
    h = c.houses[c.base.b + '/' + c.base.sec],
    kde = (i: string) => () => ui.odskoc('Domov', () => ui.zapisnik('veci', i)),
    domy = () => ui.base('domy');
  if (c.zle?.jidlo)
    return {
      ic: 'food',
      t: `Lidé mají hlad. Vydrží ještě ${mn(Math.max(1, trpi() - c.zle.jidlo + 1), 'den', 'dny', 'dní')}.`,
      cs: 'Kde sehnat',
      f: kde('brambory')
    };
  if (c.zle?.teplo)
    return {
      ic: 'fire',
      t: `Lidem je zima. Vydrží ještě ${mn(Math.max(1, trpi() - c.zle.teplo + 1), 'den', 'dny', 'dní')}.`,
      cs: 'Kde sehnat',
      f: kde('uhli')
    };
  if (!H.some(opraveny))
    return {
      ic: h?.el ? 'fire' : 'bolt',
      t: h?.el ? 'Svítí se. Teď ještě topení a někdo přijde.' : 'Oprav v domě proud a topení. Kde se svítí a topí, tam lidé přijdou.',
      cs: 'Ukázat',
      f: domy
    };
  // dokud lidé přicházejí, je to výhled, ne potíž
  const jeste = b.n - (c.lidi || 0),
    pro = mn(jeste, 'člověka', 'lidi', 'lidí');
  if (jeste > 0) {
    if (b.k === 'misto') return { ic: 'home', t: `Místa je ještě pro ${pro}. Potom bude potřeba další vchod nebo dům.`, cs: 'Ukázat', f: domy };
    if (b.k === 'teplo') return { ic: 'fire', t: `Teplo stačí ještě pro ${pro}. Potom přidej uhlí nebo dřevo.`, cs: 'Kde sehnat', f: kde('uhli') };
    if (b.k === 'jidlo') return { ic: 'food', t: `Jídlo stačí ještě pro ${pro}. Potom ho přidej do skladu.`, cs: 'Kde sehnat', f: kde('brambory') };
    if (b.k === 'bezpeci')
      return { ic: 'shield', t: `Bezpečí stačí ještě pro ${pro}. Potom to chce lepší obranu.`, cs: 'Zbrojnice', f: () => ui.base('stavba') };
    if (jeste < Infinity)
      return {
        ic: 'radio',
        t: `Uslyší tě ještě ${mn(jeste, 'člověk', 'lidé', 'lidí')}. Potom pomůže silnější vysílačka.`,
        cs: 'Vysílačka',
        f: () => ui.base('stavba')
      };
  }
  if (b.k === 'misto') {
    const dalsi = Object.entries(c.houses).some(([k, q]) => q.mine && !opraveny(q) && bytovy(G.city.blds[+k.split('/')[0]]));
    return dalsi
      ? { ic: 'window', t: 'Všechny byty jsou plné. Oprav další vchod.', cs: 'Ukázat', f: domy }
      : { ic: 'jerab', t: 'Všechny byty jsou plné. Postav dům, nebo si zaber další vchod.', cs: 'Postavit', f: () => stavetDum(ui) };
  }
  if (b.k === 'teplo') return { ic: 'fire', t: 'Víc lidí se neohřeje. Dej do skladu uhlí nebo dřevo.', cs: 'Kde sehnat', f: kde('uhli') };
  if (b.k === 'jidlo') return { ic: 'food', t: 'Víc lidí se nenají. Dej do skladu jídlo.', cs: 'Kde sehnat', f: kde('brambory') };
  if (b.k === 'bezpeci') return { ic: 'shield', t: 'Další se bojí přijít. Chce to lepší obranu.', cs: 'Zbrojnice', f: () => ui.base('stavba') };
  return { ic: 'radio', t: 'Dál o tobě nikdo neví. Pomůže silnější vysílačka.', cs: 'Vysílačka', f: () => ui.base('stavba') };
}
/** Co lidé u strojů opravdu zvládnou dnes v noci, a co by zvládli, kdyby měli přednost. */
function nocniR(c: City): [string, string][] {
  const s = (n: number) => mn(n, 'stroj', 'stroje', 'strojů'),
    n = nocniOpravy(c),
    ch = chybiNaOpravy(c, 'stroje'),
    zle = rozbite(c).length,
    k = zle && n ? planOprav(c, S.store, n, [S.store, S.inv]).length : 0,
    o: [string, string][] = [['opraví za noc', n ? s(n) : 'nic, je jich málo']];
  if (ch) o.push(['na první opravu chybí', mn(ch, 'dospělý', 'dospělí', 'dospělých')]);
  else if (c.hlavne !== 'stroje') o.push(['s předností opraví', s(nocniOpravy(c, 'stroje'))]);
  if (zle) o.push(['potlučených na dvoře', String(zle)]);
  if (zle && n) o.push(['dnes v noci spraví', k ? s(k) : 'nic, chybí materiál']);
  return o;
}
const kolik = (n: number) => (n === Infinity ? '∞' : String(Math.max(0, n)));
export function lideDoma(ui: Ui, host: HTMLElement) {
  const G = ui.G,
    c = G.c,
    n = c.lidi || 0,
    N = S.parta.length + c.crew.length,
    V = stropy(c),
    b = brzda(c),
    ch = coChybiDoma(ui),
    hlad = !!(c.zle?.jidlo || c.zle?.teplo),
    // ve vánici nikdo nepřijde: rozhoduje, jestli bude ještě zuřit o půlnoci
    van = zuri(c.kraj, (Math.floor(S.t / 1440) + 1) * 1440),
    Z = hlad || van ? { jiste: 0, az: 0, chybi: [] } : predpoved(c, jedlici(c).length),
    z = Z.az,
    P = prace(c),
    muze = kolikMuze(c);
  prekresli(
    host,
    `<div class="oby"><div class="obn pp"><b class="${n ? '' : 'nul'}">${n}</b><span>${
      n ? (n === 1 ? 'člověk tu bydlí' : n < 5 ? 'lidé tu bydlí' : 'lidí tu bydlí') : 'nikdo další tu nebydlí'
    }</span><small class="${n > muze && hlad ? 'zle' : ''}" ${n || muze ? '' : 'hidden'} ${T('Kolik by jich mohlo být', 'Tolik lidí teď tvůj domov unese. Víc jich nepřijde, dokud něco nezlepšíš.')}>${ic('home')}${
      n < muze ? `vešlo by se ${kolik(muze)}` : hlad ? `udrží se jen ${kolik(muze)}` : 'víc jich teď nepřijde'
    }</small>${
      z
        ? `<small class="${Z.jiste < z ? '' : 'ok'}" ${T(
            'Kdo zítra přijde',
            'Rozhodne se o půlnoci. Nejdřív se doma najedí a zatopí, a teprve podle toho, co zbude, přijdou noví.',
            Z.chybi.map(([i, n]) => [i === 'uhli' ? 'uhlí pro jistotu' : 'porce pro jistotu', `+${n}`])
          )}>${ic('walk')}${
            Z.jiste < z
              ? `zítra možná ${Z.jiste ? Z.jiste + ' až ' : ''}${z}${Z.chybi.length ? `, pro jistotu přidej ${Z.chybi.map(([i, n]) => (i === 'uhli' ? 'uhlí' : 'jídlo') + ' ' + n + '×').join(' a ')}` : ''}`
              : `zítra ${z === 1 ? 'přijde' : z < 5 ? 'přijdou' : 'přijde'} ${z}`
          }</small>`
        : ''
    }${van && !hlad && n < muze ? `<small>${ic('snow')}ve vánici nikdo nepřijde</small>` : ''}${c.id === G.c.id && promena(c) ? `<small>${ic('lampaU')}${promena(c)}</small>` : ''}${N ? `<button class="obp" data-t="parta">${ic('people')}a ${mn(N, 'člověk', 'lidé', 'lidí')} z tvojí party</button>` : ''}</div><div class="obs"><div class="obv pp ${hlad ? 'zle' : ''}">${ic(ch.ic)}<p>${ch.t}</p><button class="bt g" data-ch="1">${ch.cs}</button></div>${V.map(
      x => {
        const v = VECI[x.k],
          p = x.n === Infinity ? 1 : x.n > 0 ? Math.min(1, n / x.n) : 1,
          r: [string, string | number, number?][] = [['unese lidí', kolik(x.n)]];
        if (x.k === 'misto') r.push(['opravených vchodů', Object.values(c.houses).filter(opraveny).length]);
        if (x.k === 'misto' && veVagonu(c)) r.push(['z toho spí ve vagonu', veVagonu(c)]);
        if (x.k === 'bezpeci') r.push(['obrana', obranaM(c)], ['strach ve městě', Math.round(strachM(c))]);
        if (x.k === 'teplo' && !topiSe(c)) r.push(['teď je teplo', 'netopí se']);
        else if (x.k === 'teplo' && topiMesto(c)) r.push(['teplárna', 'topí všem', 1]);
        return `<div class="obrd ${x.k === b.k ? 'brz' : ''}" ${T(v.cs, v.t, r)}>${ic(v.ic)}<span>${v.cs}</span><u><i style="width:${Math.round(p * 100)}%"></i></u><b>${kolik(x.n)}</b></div>`;
      }
    ).join('')}</div><div class="obh"><h4>Na co se lidé vrhnou nejdřív</h4><div class="obm">${SMERY.map(
      s =>
        `<button data-sm="${s.id}" class="${c.hlavne === s.id ? 'on' : ''}" ${n ? '' : 'disabled'} ${T(
          s.cs,
          s.t,
          n
            ? [['dělá to lidí', String(Math.round(P[s.id] * 10) / 10).replace('.', ',')] as [string, string], ...(s.id === 'stroje' ? nocniR(c) : [])]
            : [],
          n ? (c.hlavne === s.id ? 'Dalším kliknutím si práci rozdělí rovným dílem.' : undefined) : 'Až tu někdo bude bydlet.'
        )}>${ic(s.ic)}<b>${s.cs}</b><small>${String(Math.round(P[s.id] * 10) / 10).replace('.', ',')}</small></button>`
    ).join('')}</div></div>${maSiluetu(G) ? `<div class="sil ${oblohaS()}" data-t="domy">${silueta(G)}</div>` : ''}</div>`
  );
  host.onclick = ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null,
      x = q('[data-sm]');
    if (q('[data-ch]')) {
      ev.stopPropagation();
      audio.sfx('click');
      return ch.f();
    }
    if (!x || x.disabled) return;
    ev.stopPropagation();
    c.hlavne = c.hlavne === x.dataset.sm ? undefined : (x.dataset.sm as Smer);
    audio.sfx('click');
    G.save();
    lideDoma(ui, host);
  };
}
/** Najede na kartu vchodu a na chvíli ji zvýrazní: kdo klikl na dům v panoramatu, vidí hned ten svůj. */
export function najdiVchod(host: HTMLElement, k: string) {
  const e = [...host.querySelectorAll<HTMLElement>('[data-karta]')].find(e => e.dataset.karta === k);
  if (!e) return;
  e.scrollIntoView({ block: 'nearest' });
  e.classList.add('hled');
  setTimeout(() => e.classList.remove('hled'), 2600);
}
/** Vchody, které jsou tvoje: kde se už bydlí, co chtějí opravit a co v nich platí. */
export function domyTab(ui: Ui, host: HTMLElement) {
  const G = ui.G,
    c = G.c,
    doma = c.base.b + '/' + c.base.sec,
    L = [
      ...new Set([
        doma,
        ...Object.entries(c.houses)
          .filter(h => h[1].mine)
          .map(h => h[0])
      ])
    ];
  // napřed to, co čeká na opravu, pak obydlené, nakonec dílny a úřady
  const rad = (k: string) => {
    const B = G.city.blds[+k.split('/')[0]];
    return !B ? 9 : k === doma ? 0 : !obytny(B) && !jeDum(B) ? 3 : opraveny(c.houses[k]) ? 2 : 1;
  };
  L.sort((a, b) => rad(a) - rad(b));
  // dokud je okno otevřené, domy se nepřehazují: opravený by jinak ujel zpod myši
  const drive: string[] = (host as any)._domy || [];
  if (drive.length) L.sort((a, b) => (drive.indexOf(a) + 1 || 999) - (drive.indexOf(b) + 1 || 999));
  (host as any)._domy = L.slice();
  const R = rozestavene(c);
  prekresli(
    host,
    `<button class="obp2 pp" data-stav="1">${ic('jerab')}<span><b>Postavit dům</b><small>${
      R.length
        ? `Staví se: ${R.map(p => STAVENI.find(s => s.k === p.k)?.cs.toLowerCase() + ', ještě ' + mn(Math.max(1, p.do - dayN()), 'den', 'dny', 'dní')).join('; ')}`
        : 'Z prken, cihel nebo panelů, na volné místo ve městě.'
    }</small></span><span class="bt">${ic('map')}Vybrat místo</span></button>${pravidlaMesta(c)}<div class="gd scr obd">${L.map(k => karta(ui, G, k, k === doma)).join('')}</div>`
  );
  host.onclick = ev => {
    if ((ev.target as HTMLElement).closest('[data-stav]')) {
      ev.stopPropagation();
      return stavetDum(ui);
    }
    const t = (ev.target as HTMLElement).closest('[data-tam]') as HTMLButtonElement | null;
    if (t) {
      ev.stopPropagation();
      const k = (t.closest('[data-karta]') as HTMLElement).dataset.karta!,
        en = G.city.entries.find(e => e.b + '/' + e.sec === k),
        beh = t.dataset.tam === '1';
      if (t.disabled || !en) return;
      audio.sfx('click');
      ui.close();
      // domů až ke svým dveřím, jinam do vchodu
      return k === doma ? domuPak(G as any, () => {}, beh) : doDomu(G as any, en, beh);
    }
    const x = (ev.target as HTMLElement).closest('[data-op]') as HTMLButtonElement | null;
    if (!x || x.disabled) return;
    ev.stopPropagation();
    const [k, co] = x.dataset.op!.split('|'),
      [b, s] = k.split('/').map(Number);
    if (!opravVchod(G, b, s, co as Oprava, MIN_VCHODU[co as Oprava])) return;
    stopaOpravy(G, b, s, co as Oprava);
    ui.hud();
    G.checkGoals();
    G.save();
    domyTab(ui, host);
  };
}
/** Tlačítko opravy i s cenou; stejné v okně domů i dole u dveří. */
export function oprava(ui: Ui, k: string, co: Oprava, ne = ''): string {
  const G = ui.G,
    c = G.c,
    [b, s] = k.split('/').map(Number),
    B = G.city.blds[b],
    cs = co === 'el' ? 'Proud' : 'Topení',
    ik = co === 'el' ? 'bolt' : 'fire';
  if (c.houses[k]?.[co]) return `<div class="obo ok">${ic(ik)}<b>${cs}</b><span>${ic('check')}jde</span></div>`;
  const cena = cenaOpravy(c, co, B.top?.[s] ?? B.floors, jeDum(B)),
    ma = G.can(cena);
  return `<div class="obo">${ic(ik)}<b>${cs}</b>${ui.cost(cena)}<button class="bt ${!ne && ma ? 'g' : ''}" data-op="${k}|${co}" ${
    ne || !ma ? 'disabled' : ''
  } ${T(co === 'el' ? 'Opravit proud' : 'Opravit topení', co === 'el' ? 'Nové pojistky, vedení a žárovky na schody.' : 'Kotel ve sklepě, trubky a kamínka.', ne || !ma ? [] : [trvaR(MIN_VCHODU[co])], ne || (ma ? undefined : 'Chybí materiál.'))}>${ic('hammer')}Opravit</button></div>`;
}
/** Co v domě platí, rovnou na kartě: pravidlo, co dává, a klikem se změní. */
function pravidloRadek(k: string, my?: string): string {
  const r = MYRULES.find(x => x.id === my);
  return `<button class="obpr ${r ? '' : 'nic'}" data-h="${k}" ${T(
    r ? 'Pravidlo domu' : 'Dům bez pravidla',
    r ? 'Platí v tomhle městě a na cestě odsud. S ostatními domy se sčítá.' : 'Vyber, co tu bude platit. Pomáhá v celém městě a na cestě odsud.',
    [],
    r ? 'Klik: změnit.' : 'Klik: vybrat.'
  )}>${ic(r?.ic || 'rule')}<b>${r ? r.cs : 'Bez pravidla'}${r ? `<small>${bonusyT(r.m).join(', ')}</small>` : ''}</b><span>${r ? 'Změnit' : 'Vybrat'}</span></button>`;
}
/** Všechna pravidla ve městě na jednom řádku: kolikrát platí a co dají dohromady. */
function pravidlaMesta(c: City): string {
  const L = MYRULES.map(r => [r, Object.values(c.houses).filter(h => h.my === r.id).length] as const).filter(q => q[1]);
  if (L.reduce((a, q) => a + q[1], 0) < 2) return '';
  return `<div class="obpm" ${T('Pravidla ve městě', 'Co dávají všechny tvoje domy dohromady. Platí tady a na cestě odsud.')}>${L.map(
    ([r, n]) => `<span>${ic(r.ic)}<b>${r.cs}</b><i>${n}×</i><em>${bonusyT(r.m, n).join(', ')}</em></span>`
  ).join('')}</div>`;
}
function karta(ui: Ui, G: Hra, k: string, doma: boolean): string {
  const c = G.c,
    [b, s] = k.split('/').map(Number),
    B = G.city.blds[b],
    h = c.houses[k],
    r = MYRULES.find(x => x.id === h?.my),
    byt = B && (obytny(B) || jeDum(B));
  if (!B) return '';
  const plno = opraveny(h),
    hala = c.haly?.[k],
    F = G.floor,
    uvnitr = F?.b.id === b && F.sec === s,
    en = G.city.entries.find(e => e.b === b && e.sec === s),
    od = en && odchod(G, en.out),
    dvoje = uvnitr || !en ? '' : tamHtml(G as any, trasa(G as any, od!.p, en.out), 'sm', od);
  return `<div class="cd pp obk ${plno ? 'sv' : ''}" data-karta="${k}"><h3>${ic(byt ? 'home' : ikonaDomu(B))}${byt ? `Dům ${B.no}${B.tpl.length > 1 ? ', vchod ' + (s + 1) : ''}` : jmenoDomu(B)}${doma || uvnitr ? `<small>${doma ? 'tady bydlíš' : 'tady jsi'}</small>` : ''}</h3>${h?.mine ? pravidloRadek(k, h.my) : ''}${
    byt ? `<div class="obos">${oprava(ui, k, 'el')}${oprava(ui, k, 'top')}</div>` : ''
  }<p>${
    byt
      ? plno
        ? h!.byt
          ? `místo pro ${mn(h!.byt * NA_BYT, 'člověka', 'lidi', 'lidí')}${h!.mine || jeDum(B) ? '' : '. Zbytek domu drží domovník nahoře'}`
          : h!.mine || jeDum(B)
            ? 'volný byt tu není'
            : 'byty tu drží domovník nahoře'
        : 'ještě se tu bydlet nedá'
      : 'dává: ' + (coDa(ucelDomu(B), G.c) || 'nic')
  }</p><div class="ac3">${
    h?.mine && (hala || !halaJde(G as any, k))
      ? `<button class="bt sm" data-hala="${k}">${ic('hala')}Hala${hala ? ' ' + hala.n + ' p.' : ''}</button>`
      : ''
  }</div>${dvoje ? `<div class="ac3 obt">${dvoje}</div>` : ''}</div>`;
}
/** Domov je jinde: tady se dá rozhodnout, že bude tady. */
function bydletKarta(): string {
  const d = misto(domov());
  if (!d || S.uvod || !daSeBydlet(S.city)) return '';
  return `<div class="cd pp bydk"><h3>${ic('home')}Domov máš jinde: ${d.cs}</h3><p>Můžeš ho mít i tady. ${d.cs} pak bude osada se správcem.</p><div class="ac3"><button class="bt g" data-nov>${ic('home')}Bydlet tady</button></div></div>`;
}
/** Osada, do které hráč zrovna přišel: kdo ji vede a co posílá. */
export function osadaTab(ui: Ui, host: HTMLElement) {
  const c = cityS(),
    o = S.moc.osady[c.id],
    V = Object.entries(tokDne(c))
      .filter(x => x[1] > 0.02)
      .sort((a, b) => ITEMS[b[0]].val * b[1] - ITEMS[a[0]].val * a[1])
      .slice(0, 4);
  host.innerHTML = o
    ? `<div class="gd"><div class="cd pp"><h3>${ic('stan')}Osada</h3><p>Vede ji ${o.kdo}. Dvůr hlídá, opravuje a co se nevejde do skladu, levně prodá.</p>${
        V.length ? `<p class="kdes">${ic('gears')}${V.map(([i]) => ITEMS[i].cs.toLowerCase()).join(', ')}</p>` : ''
      }${c.lidi ? `<p class="kdes">${ic('people')}${mn(c.lidi, 'člověk', 'lidé', 'lidí')}</p>` : ''}</div>${bydletKarta()}</div>${maSiluetu(ui.G) ? `<div class="sil ${oblohaS()}">${silueta(ui.G)}</div>` : ''}`
    : prazdno('stan', 'Tady nic nemáš', 'Zabydli prázdný byt a bude z toho osada.');
}
export const OBYCSS = `
.bydk{min-width:270px}.bydk .ac3{flex-wrap:wrap}.bydk .bt{flex:1 1 auto;white-space:nowrap}
.oby{display:grid;grid-template-columns:230px 1fr;gap:12px;align-items:start}
.obn{display:grid;justify-items:center;align-content:center;gap:5px;padding:20px 12px;border-radius:4px;text-align:center;min-height:236px}
.obn>b{font:400 78px/0.95 'Russo One';color:var(--t0);text-shadow:0 0 34px #ffb45444}.obn>b.nul{color:var(--t3);text-shadow:none}
.obn>span{font:400 17px 'PT Sans Narrow';color:var(--t1)}.obn small{display:flex;gap:6px;align-items:center;font:16px 'PT Sans Narrow';color:var(--t2)}.obn small.ok{color:var(--dobre)}.obn small.zle{color:var(--zle)}.obn small[hidden]{display:none}
.obn .obp{margin-top:8px;display:flex;gap:6px;align-items:center;font:16px 'PT Sans Narrow';color:var(--t2);padding:5px 10px;border-radius:3px;box-shadow:inset 0 0 0 1px var(--l2)}.obn .obp:hover{color:var(--t0);background:var(--p4)}
.obs{display:grid;gap:5px}
.obv{display:grid;grid-template-columns:34px 1fr auto;gap:12px;align-items:center;padding:11px 12px 11px 14px;border-radius:4px;margin-bottom:4px;min-height:0}.obv>svg{font-size:30px;color:var(--t2)}.obv.zle>svg,.obv.zle p{color:var(--zle)}.obv p{margin:0;font:400 18px/1.3 'PT Sans Narrow';color:var(--t0)}
.obrd{display:grid;grid-template-columns:24px 136px 1fr 46px;gap:10px;align-items:center;padding:6px 14px;border-radius:3px;font:16px 'PT Sans Narrow';color:var(--t2);background:var(--kar2)}.obrd svg{font-size:20px}.obrd u{height:7px;border-radius:4px;background:#0009;display:block;overflow:hidden}.obrd u i{display:block;height:100%;background:var(--t2);opacity:.75}.obrd b{font:400 16px 'Russo One';text-align:right;color:var(--t1)}
.obrd.brz{color:var(--t0);box-shadow:inset 0 0 0 1px var(--l3)}.obrd.brz u i{background:var(--zle);opacity:1}
.obh{grid-column:1/-1}.obh h4{margin:4px 0 7px;font:400 16px 'PT Sans Narrow';color:var(--t2)}.obm{display:grid;grid-template-columns:repeat(4,1fr);gap:7px}
.obm button{display:grid;grid-template-columns:30px 1fr auto;gap:9px;align-items:center;text-align:left;padding:11px 13px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l2);color:var(--t1)}.obm button:hover{background:var(--p4)}.obm button svg{font-size:25px;color:var(--t2)}.obm button b{font:400 16px 'Russo One'}.obm button small{font:400 17px 'Russo One';color:var(--t2)}.obm button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.obm button.on svg,.obm button.on small{color:var(--zar2)}.obm button:disabled{opacity:.45}
.obd{grid-template-columns:repeat(auto-fill,minmax(min(330px,100%),1fr))!important}.obk{min-height:0!important}.obk.hled{outline:2px solid var(--zar);outline-offset:-2px}.obk h3 small{margin-left:auto;font:15px 'PT Sans Narrow';color:var(--t2)}.obk .obt{margin-top:6px}.obk.sv h3>svg{color:var(--t0)}
.obpr{display:grid;grid-template-columns:26px 1fr auto;gap:10px;align-items:center;width:100%;text-align:left;margin:2px 0 5px;padding:7px 10px 7px 9px;border-radius:3px;color:var(--t1);background:#ffb4540f;box-shadow:inset 0 0 0 1px #ffb45433}.obpr:hover{background:#ffb4541f}.obpr>svg{font-size:24px;color:var(--zar)}.obpr b{font:400 16px/1.15 'Russo One'}.obpr b small{display:block;margin-top:2px;font:15px/1.2 'PT Sans Narrow';color:var(--dobre)}.obpr>span{font:15px 'PT Sans Narrow';color:var(--t2)}.obpr:hover>span{color:var(--t0)}.obpr.nic{background:none;box-shadow:inset 0 0 0 1px var(--l2)}.obpr.nic>svg,.obpr.nic b{color:var(--t2)}
.pk button.plati{box-shadow:inset 0 0 0 2px var(--zar)}.pk button .uzp{color:var(--zar2);opacity:.9}.pk button.plati .uzp{color:var(--dobre)}
.obpm{display:flex;flex-wrap:wrap;gap:6px 18px;margin:0 0 9px;padding:8px 14px;border-radius:4px;background:var(--kar2);cursor:help}.obpm span{display:flex;align-items:center;gap:7px;font:16px 'PT Sans Narrow'}.obpm svg{font-size:20px;color:var(--zar)}.obpm b{font-weight:400;color:var(--t1)}.obpm i{font:400 15px 'PT Mono';color:var(--t2)}.obpm em{font-style:normal;color:var(--dobre)}
.obos{display:grid;gap:5px;margin:2px 0 6px}.obo{display:grid;grid-template-columns:22px 62px 1fr auto;gap:8px;align-items:center;padding:5px 7px 5px 9px;border-radius:3px;background:#0003;min-height:42px}.obo>svg{font-size:20px;color:var(--t3)}.obo b{font:400 15px 'PT Sans Narrow';color:var(--t1)}.obo .cst{margin:0;gap:3px}.obo.ok>svg{color:var(--dobre)}.obo.ok span{grid-column:3/-1;justify-self:end;display:flex;gap:5px;align-items:center;font:15px 'PT Sans Narrow';color:var(--dobre)}.obo .bt{min-height:32px;padding:4px 11px;font-size:14px}
@media(max-width:760px){.obs,.obn{grid-template-columns:minmax(0,1fr)}.obrd{grid-template-columns:24px minmax(0,104px) minmax(0,1fr) auto}.obpm{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:8px 10px}.obpm span{flex:none;white-space:nowrap}.oby{grid-template-columns:minmax(0,1fr)}.obm{grid-template-columns:repeat(2,minmax(0,1fr))}.obn{min-height:0}.obo{grid-template-columns:22px 56px 1fr}.obo .bt{grid-column:1/-1}}
`;
