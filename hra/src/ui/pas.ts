// Pas: tady vzniká postava. Vlevo doklad s fotkou, vpravo volby k tomu, na co hráč v dokladu klepne.
import { asset, el, ic, im, porCss, vw, vh } from './kit';
import { audio } from '../audio/audio';
import { rng, Rng } from '../core/rng';
import type { Pas, Tvar } from '../core/state';
import { ATTR, Attr, MOD, Mod } from '../data/rules';
import { hodnota } from '../game/bonusy';
import {
  BODY,
  STROP_PAS,
  STROP_VL,
  DOV,
  Dov,
  POV,
  POVOLANI,
  STR,
  STRANKY,
  VLASTNOSTI,
  Z_FOTKY,
  doPasu,
  rodem,
  tluceSe,
  typicky,
  zFotky
} from '../data/postava';
import { KRAJ, KRAJE_SVAZU } from '../data/kraje';
import { MESTO } from '../data/cities';
import { jmeno } from '../data/jmena';
import { DO_PASU, jizniTvar, tvarLidi, tvarPas } from '../render/portret/lide';
import { ITEMS } from '../data/items';
import { ZAC, ZACATKY, type ZacId } from '../data/zacatky';
import { mn } from '../core/rod';
import { vyfot, zavri } from '../render/portret/foto';
import type { Podoba } from '../render/portret/slozit';

type Tab = 'ksicht' | 'pov' | 'rod' | 'str' | 'zac';
const AT = Object.keys(ATTR) as Attr[];
/** Záložky vpravo: k obličeji se dá kdykoliv vrátit, i když hráč zrovna vybírá povolání. */
const ZAL: [Tab, string, string][] = [
  ['ksicht', 'head', 'Ksicht'],
  ['pov', 'hammer', 'Povolání'],
  ['rod', 'map', 'Rodiště'],
  ['str', 'star', 'Stránky'],
  ['zac', 'moon', 'Začátek']
];
const VOL: [keyof Tvar, string, any[], string[]][] = [
  ['tvar', 'Tvar', ['hubeny', 'kulaty', 'hranaty', 'dlouhy'], ['hubený', 'kulatý', 'hranatý', 'dlouhý']],
  ['vek', 'Věk', [0, 1, 2, 3], ['mladý', 'střední', 'zralý', 'starý']],
  ['nos', 'Nos', [0, 1, 2], ['malý', 'běžný', 'velký']],
  ['kuze', 'Kůže', [0, 1, 4, 2, 3], ['#e0b796', '#c99b77', '#b58863', '#a97a55', '#8d6240']],
  ['oci', 'Oči', [0, 1, 2, 3, 4], ['#6f93a8', '#5f7f4c', '#5d3a22', '#7d8284', '#33261c']],
  ['vlasy', 'Vlasy', ['ne', 'jezek', 'kratke', 'patka', 'delsi', 'dlouhe', 'cop'], ['žádné', 'ježek', 'krátké', 'patka', 'delší', 'dlouhé', 'cop']],
  ['barva', 'Barva', [0, 1, 2, 3, 4, 5, 6], ['#1d1814', '#4a3424', '#7a5534', '#c39a5c', '#8c4522', '#93897c', '#dcd6c8']],
  [
    'vousy',
    'Vousy',
    ['ne', 'strniste', 'knir', 'kozi', 'kratke', 'plne', 'dlouhe'],
    ['žádné', 'strniště', 'knír', 'kozí', 'krátké', 'plné', 'dlouhé']
  ],
  ['cepice', 'Čepice', ['ne', 'usanka', 'kulich', 'kepka', 'satek', 'kapuce'], ['žádná', 'ušanka', 'kulich', 'bekovka', 'šátek', 'kapuce']],
  ['odev', 'Kabát', ['vatnik', 'kabat', 'parka', 'bunda'], ['vatník', 'zimník', 'parka', 'bunda']],
  ['bryle', 'Brýle', [undefined, 1], ['ne', 'ano']],
  ['jizva', 'Jizvy', [0, 1, 2, 3], ['žádné', 'přes tvář', 'omrzliny', 'saze']],
  ['hlas', 'Hlas', [0, 1, 2, 3], ['hluboký', 'střední', 'vysoký', 'chraplavý']]
];
/** Jemná síť čar jako na bankovkách. */
const sit = (w: number, h: number) => {
  let s = '';
  for (let k = 0; k < 26; k++) {
    let d = '';
    for (let x = 0; x <= w; x += 8)
      d += (x ? 'L' : 'M') + x + ' ' + ((h / 26) * k + 10 + 13 * Math.sin(x * 0.021 + k * 0.55) + 7 * Math.sin(x * 0.057 - k * 0.8)).toFixed(1);
    s += `<path d="${d}" fill="none" stroke="${k % 2 ? '#8c4a3a' : '#4f6b4a'}" stroke-width=".8"/>`;
  }
  return `<svg class="sit" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${s}</svg>`;
};
const plus = (v: number) => (v > 0 ? '+' : '−') + Math.abs(v);
const stupne = (v: number) => String(v).replace('-', '−') + '°';
export const mody = (m?: Partial<Record<Mod, number>>) =>
  (Object.entries(m || {}) as [Mod, number][]).map(([k, v]) => `${MOD[k][0]}=${hodnota(k, v)}`).join(';');
/** Dlouhé jméno se zmenší, ať je v pase vidět celé. */
const velJm = (n: string) => Math.max(13, Math.min(21, Math.floor(345 / Math.max(1, n.length)))) + 'px';
/** Karty začátků: obrázky jsou z těch míst, v pořadí jako tady. */
const DOMA_Z = { id: '', cs: 'Doma ve tmě', ic: 'svicka', t: 'Tvůj byt, svíčka a kamna. Nejklidnější začátek.', plus: '', minus: '' };
const kartaZ = (z: { id: string; cs: string; ic: string; t: string; plus: string; minus: string }, i: number, on: boolean, jen: string) =>
  `<button class="zkarta ${on ? 'on' : ''}" data-zc="${z.id}"><i style="background-image:url(${asset('zacatky.webp')});background-position:0 ${i * 25}%"></i><div><b>${ic(z.ic)}${z.cs}</b><small>${z.t}</small>${z.plus ? `<em><s class="d">+ ${z.plus}</s><s class="z">− ${z.minus}</s></em>` : ''}${jen ? `<u>${jen}</u>` : ''}</div></button>`;
/** Rozepíše body: součet je vždy v pořádku, zbytek si hráč může přidat sám. */
export function nahodnyPas(r: Rng): Pas {
  const i = r.int(0, DO_PASU - 1),
    t = { ...doPasu(tvarPas(i)), svetlo: 'foto' as const, hlas: r.int(0, 3) as 0 };
  delete (t as any).hlava;
  const kuze = jizniTvar(i),
    rod = r.pick(
      kuze ? ['asie', 'kavkaz', 'kazach', 'asie'] : ['sever', 'stred', 'povolzi', 'ural', 'zsibir', 'vsibir', 'dalny', 'jih', 'ukraj', 'pobalti']
    ),
    zena = !!t.zena,
    // z Afghánistánu se nevrátil nikdo, komu je sedmdesát
    c = r.pick(POVOLANI.filter(x => !(x.id === 'veteran' && +(t.vek || 0) > 2))),
    s = r.shuf(STRANKY.filter(x => x.s === 1)).slice(0, 2),
    w: typeof s = [];
  for (const x of r.shuf(STRANKY.filter(x => x.s === -1))) if (w.length < 2 && !tluceSe(x.id, [c.id, ...s.map(q => q.id)])) w.push(x);
  return { cls: c.id, zena, tvar: t, rod, name: jmeno(rod, zena, r), str: [...s, ...w].map(x => x.id), a: { ...c.a } };
}
/** Osm tváří k výběru. V kožichu a v helmě se do pasu nefotí, ty se musí najít. */
const tvare = (r: Rng) => {
  const L: number[] = [];
  while (L.length < 8) {
    const i = r.int(0, DO_PASU - 1),
      t = tvarLidi(i),
      d = doPasu(tvarPas(i));
    if (t.odev === d.odev && t.cepice === d.cepice && !t.navic && !L.includes(i)) L.push(i);
  }
  return L;
};
/** Hotová tvář: kdo to je na pohled. Povolání ani rodiště s sebou nenese, to si hráč volí zvlášť. */
const tipTvare = (i: number): string => {
  const t = tvarPas(i),
    v = t.vek || 0;
  return `${(t.zena ? ['Mladá žena', 'Žena ve středních letech', 'Zralá žena', 'Stará žena'] : ['Mladý muž', 'Muž ve středních letech', 'Zralý muž', 'Starý muž'])[v]}|Vezmeš si jen podobu a kabát. Vpravo ji doladíš, povolání a rodiště ti zůstanou.`;
};
/** Co se vybere na fotku, to má postava i na sobě: popisek ukáže, k čemu to je. */
const tipOdevu = (k: string, v: string): string => {
  const i = k === 'odev' ? Z_FOTKY.odev[v as 'parka'] : Z_FOTKY.cepice[v as 'ne'],
    d = i ? ITEMS[i] : null;
  if (!d) return v === 'ne' ? 'Bez čepice|Hlava mrzne první.' : 'Kapuce|Patří ke kabátu. Místo na čepici zůstane volné.';
  return `${d.cs}|${d.hint ? d.hint[0].toUpperCase() + d.hint.slice(1) + '.' : 'Máš na sobě od začátku.'}|${mody({
    ...(d.arm ? { arm: d.arm } : {}),
    ...(d.heat ? { heat: d.heat } : {}),
    ...Object.fromEntries(d.mm || [])
  })}`;
};
export const zbyva = (p: Pas) => BODY - AT.reduce((a, k) => a + p.a[k], 0) - p.str.reduce((a, s) => a + STR[s].s * 2, 0);
export interface PasVolby {
  seed: number;
  /** nová hra, nebo předání štafety v rozehraném světě */ stafeta?: string;
  zpet?: () => void;
  hotovo: (p: Pas) => void;
}
export function pasOkno(root: HTMLElement, o: PasVolby) {
  const r = rng(o.seed);
  // první tvář je ze severu, dospělá a bez jizev; divočejší si hráč vylosuje sám
  let p = nahodnyPas(r);
  for (
    let i = 0;
    i < 60 &&
    (![1, 2].includes(p.tvar.vek as number) || p.tvar.jizva || p.tvar.omrzlina || p.tvar.saze || ['asie', 'kavkaz', 'kazach'].includes(p.rod));
    i++
  )
    p = nahodnyPas(r);
  let tab: Tab = 'ksicht',
    foto = '',
    ceka = 0,
    kdo = tvare(r),
    /** hráč si oblečení vybral sám, povolání už mu ho nemění */ obleceno = false;
  const obleknout = () => {
    if (!obleceno) Object.assign(p.tvar, typicky(POV[p.cls], p.zena));
  };
  p.cls = 'hornik';
  p.a = { ...POV.hornik.a };
  p.rod = 'sever';
  p.name = jmeno('sever', p.zena, r);
  p.str = [];
  obleknout();
  // kdo přebírá štafetu, začíná ve světě, který už běží: jinou první noc ani jiné město si nevybírá
  const zalozky = ZAL.filter(z => !o.stafeta || z[0] !== 'zac');
  /** pas je podepsaný a předává se: víc už se měnit ani vracet nedá */
  let hotov = false;
  const e = el(`<div class="pas"><div class="pas-in"></div></div>`),
    box = e.firstElementChild as HTMLElement;
  root.append(e);
  const vel = () => {
    const k = Math.min((vw() - 20) / 1240, (vh() - 16) / 786, 1.7);
    if (innerWidth < 760) box.style.cssText = '';
    else box.style.cssText = `width:1240px;height:786px;transform:translate(-50%,-50%) scale(${k.toFixed(3)});position:absolute;left:50%;top:50%`;
  };
  vel();
  addEventListener('resize', vel);
  // pod pasem může být rozehraná hra: co se píše do jména, to nesmí zout boty ani otevřít batoh
  const klav = (ev: KeyboardEvent) => {
    ev.stopImmediatePropagation();
    if (ev.key === 'Escape') e.querySelector<HTMLElement>('[data-x="zpet"]')?.click();
  };
  addEventListener('keydown', klav, true);
  const konec = () => {
    removeEventListener('resize', vel);
    removeEventListener('keydown', klav, true);
    zavri();
    e.remove();
  };
  const naFotku = (): Podoba => ({ ...p.tvar, zena: p.zena ? 1 : undefined, svetlo: 'foto' });
  /** Vyvolá fotku; starší zakázky se samy zruší. */
  async function fot() {
    const me = ++ceka;
    e.querySelector('.pfo')?.classList.add('vyv');
    await new Promise(q => setTimeout(q, 60));
    if (me !== ceka) return;
    const u = await vyfot(naFotku());
    if (!u || me !== ceka) return;
    foto = p.foto = u;
    const f = e.querySelector('.pfo i') as HTMLElement;
    if (f) f.style.backgroundImage = `url(${u})`;
    e.querySelector('.pfo')?.classList.remove('vyv');
  }
  const jizva = () => (p.tvar.jizva ? 1 : p.tvar.omrzlina ? 2 : p.tvar.saze ? 3 : 0);
  const pole = (k: string, n: string, v: string, t: string, c = '') =>
    `<button class="po ${c} ${k === tab ? 'on' : ''}" data-p="${k}"><small>${n}</small><b>${v}</b><i>${t}</i></button>`;
  function vlevo() {
    const c = POV[p.cls],
      k = KRAJ[p.rod],
      P = p.str.filter(s => STR[s].s === 1).map(s => STR[s]),
      N = p.str.filter(s => STR[s].s === -1).map(s => STR[s]),
      z = zbyva(p),
      J = (L: typeof P) => (L.length ? L.map(s => rodem(s.cs, p.zena)).join(', ') : 'žádné');
    return `<div class="dok"><div class="pp st1">${sit(322, 516)}<div class="nad">ПАСПОРТ</div><div class="pfo ${foto ? '' : 'vyv'}" data-p="ksicht"><i style="${foto ? `background-image:url(${foto})` : ''}"></i><b>${ic('head')}Upravit ksicht</b></div>
    <svg class="raz" viewBox="0 0 132 132" fill="none" stroke="#4a3a86"><circle cx="66" cy="66" r="60" stroke-width="4"/><circle cx="66" cy="66" r="41" stroke-width="2"/><defs><path id="kr" d="M66 66m-49 0a49 49 0 1 1 98 0a49 49 0 1 1 -98 0"/></defs><text font-family="Russo One" font-size="13" fill="#4a3a86" stroke="none" letter-spacing="2.4"><textPath href="#kr">ПАСПОРТНЫЙ СТОЛ · СССР · ВНУТР. ДЕЛ ·</textPath></text><text x="66" y="73" text-anchor="middle" font-family="PT Mono" font-size="21" fill="#4a3a86" stroke="none">1987</text></svg>
    <div class="pod">${ic('note')}<input class="jm" maxlength="26" spellcheck="false" value="${p.name.replace(/"/g, '')}" style="font-size:${velJm(p.name)}" title="Jméno můžeš přepsat"><button class="kost" data-x="jmeno" data-tip="Jiné jméno|Vylosuje se podle rodiště.">${ic('dice')}</button></div></div>
    <div class="pp st2">${sit(484, 516)}<div class="pol">${o.stafeta ? pole('rod', 'rodiště', k.cs, k.rodak) : pole('rod', 'rodiště a začátek', `${MESTO[k.start].cs}`, `${k.cs}: ${k.rodak}`)}${pole('pov', 'povolání', rodem(c.cs, p.zena), c.umi)}${pole('str', 'silné stránky', J(P), P.map(s => s.t).join(' · ') || 'vyber si je', '')}${pole('str', 'slabé stránky', J(N), N.map(s => s.t).join(' · ') || 'vrátí ti body', 'sl2')}</div>
    <div class="vyb"><small>s sebou</small><b data-tip="Rubly|Peníze do začátku. V malých místech neplatí.">${c.rub} ₽</b><div>${[...[...zFotky(p.tvar), ...c.eq].map(i => [i, 1] as [string, number]), ...c.start].map(([i, n]) => `<span class="it s">${im(i)}${n > 1 ? `<span class="n">${n}</span>` : ''}</span>`).join('')}</div></div>
    <div class="vlj">${AT.map(
      a =>
        `<div class="vl" data-tip="${ATTR[a][0]}|${ATTR[a][2]}|${[6, 8, 10].map((q, i) => `na ${q}=${VLASTNOSTI[a][i]}`).join(';')}|tady nejvýš ${STROP_PAS}, úrovněmi až ${STROP_VL}"><button data-m="${a}" ${p.a[a] <= 1 ? 'disabled' : ''}>−</button><div>${ic(ATTR[a][1])}<b>${p.a[a]}</b><small>${ATTR[a][0]}</small></div><button data-q="${a}" ${z <= 0 || p.a[a] >= STROP_PAS ? 'disabled' : ''}>+</button></div>`
    ).join(
      ''
    )}</div><div class="zb ${z < 0 ? 'no' : ''}">${z > 0 ? `${z > 1 && z < 5 ? 'zbývají' : 'zbývá'} ${mn(z, 'bod', 'body', 'bodů')}` : z < 0 ? `uber ${-z}` : 'body rozdané'}</div></div></div>
    <div class="nah pl"><button class="kk" data-x="nahoda" data-tip="Náhoda|Vylosuje úplně jinou postavu.">${ic('dice')}<span>Náhoda</span></button>${kdo.map(i => `<button class="th" data-l="${i}" data-tip="${tipTvare(i)}" style="${porCss('l' + i)}"></button>`).join('')}</div>`;
  }
  function vpravo() {
    const zav = (t: string) => `<h2>${t}</h2>`;
    if (tab === 'ksicht')
      return (
        `<div class="seg"><button class="${p.zena ? '' : 'on'}" data-z="0">Muž</button><button class="${p.zena ? 'on' : ''}" data-z="1">Žena</button></div>` +
        VOL.filter(v => !(v[0] === 'vousy' && p.zena))
          .map(([k, n, L, T]) => {
            const v = k === 'jizva' ? jizva() : (p.tvar as any)[k],
              i = Math.max(0, L.indexOf(v)),
              col = T[0][0] === '#',
              odev = k === 'cepice' || k === 'odev';
            return `<div class="vo"><span>${n}</span><div>${L.map((o, j) => (col ? `<s class="${j === i ? 'on' : ''}" data-k="${k}" data-i="${j}" style="background:${T[j]}"></s>` : `<u class="${j === i ? 'on' : ''}" data-k="${k}" data-i="${j}" ${odev ? `data-tip="${tipOdevu(k, o)}"` : `title="${T[j]}"`}></u>`)).join('')}</div><em>${col ? '' : T[i]}</em></div>`;
          })
          .join('') +
        `<p class="mt">Jizvy, omrzliny a šediny přibydou podle toho, co zažiješ.</p>`
      );
    if (tab === 'pov')
      return `<div class="kar">${POVOLANI.map(
        c =>
          `<button class="pvk ${c.id === p.cls ? 'on' : ''}" data-c="${c.id}" data-tip="${rodem(c.cs, p.zena)}|Umí to jediné: ${c.umi}.|${Object.entries(
            c.dov
          )
            .map(([d, v]) => `${DOV[d as Dov].cs}=${v}`)
            .join(';')};${mody(c.m)};rubly=${c.rub}">${ic(c.ic)}<div><b>${rodem(c.cs, p.zena)}</b><small>${c.umi}</small></div></button>`
      ).join('')}</div>`;
    if (tab === 'rod')
      return (
        zav(o.stafeta ? 'Odkud pochází' : 'Kde se vzbudíš') +
        `<div class="kar kr2">${KRAJE_SVAZU.map(
          k =>
            `<button class="pvk ${k.id === p.rod ? 'on' : ''}" data-r="${k.id}" data-tip="${
              o.stafeta
                ? `${k.cs}|Hraje dál tam, kde štafetu převezme.|umí navíc=${k.rodak}`
                : `${k.cs}|${k.pravidlo}: ${k.prav}.|začínáš=${MESTO[k.start].cs};v zimě ve dne=${stupne(k.mraz[0] + 6)};v zimě v noci=${stupne(k.mraz[0] - 6)};v létě ve dne=${stupne(k.mraz[2] + 6)};víš navíc=${k.rodak}`
            }">${ic(k.ic)}<div><b>${k.cs}</b><small>${o.stafeta ? k.rodak : k.prav}</small></div>${o.stafeta ? '' : `<em class="${k.mraz[0] < -20 ? 'c' : k.mraz[0] > -5 ? 't' : ''}">${stupne(k.mraz[0])}</em>`}</button>`
        ).join('')}</div>`
      );
    if (tab === 'zac')
      return `<p class="mt">Jak začneš první noc. Pak se vždycky dostaneš domů.</p><div class="zcl">${[DOMA_Z, ...ZACATKY]
        .map((z, i) => {
          const jede = !z.id || ZAC[z.id].kr.includes(p.rod);
          return kartaZ(z, i, (p.zac || '') === z.id, jede ? '' : `začneš v kraji ${KRAJ[ZAC[z.id].kr[0]].cs}`);
        })
        .join('')}</div>`;
    return `<p class="mt">Silná stojí dva body, slabá dva vrátí.</p><div class="kar st3">${[1, -1]
      .map(
        q =>
          `<div>${STRANKY.filter(s => s.s === q)
            .map(s => {
              const x = tluceSe(s.id, [p.cls, ...p.str]),
                proc = x ? 'Nejde dohromady s: ' + rodem((STR[x] || POV[x]).cs, p.zena) + '.' : q > 0 ? 'stojí 2 body' : 'vrátí 2 body';
              return `<button class="stk ${q > 0 ? 'si' : 'sl2'} ${p.str.includes(s.id) ? 'on' : ''} ${x ? 'ne' : ''}" data-s="${s.id}" data-tip="${rodem(s.cs, p.zena)}|${s.t}|${mody(s.m)}|${proc}">${ic(s.ic)}${rodem(s.cs, p.zena)}</button>`;
            })
            .join('')}</div>`
      )
      .join('')}</div>`;
  }
  function kresli() {
    const y = e.querySelector('.vpr .scr')?.scrollTop || 0;
    box.innerHTML = `<div class="lev">${vlevo()}</div><div class="vpr dk"><div class="zal">${zalozky.map(([k, i, t]) => `<button class="${k === tab ? 'on' : ''}" data-p="${k}">${ic(i)}${t}</button>`).join('')}</div><div class="scr">${vpravo()}</div><label class="tvr" data-tip="Tvrdý režim|Když umřeš, hra opravdu skončí.||Bez něj tě smrt jen něco stojí.">${ic('skull')}<input type="checkbox" ${p.tvrdy ? 'checked' : ''}>smrt je konec</label><div class="ko">${o.zpet ? `<button class="bt" data-x="zpet">Zpět</button>` : ''}<button class="bt g" data-x="hotovo" ${zbyva(p) < 0 ? 'disabled' : ''}>${ic('bulb')}${o.stafeta ? 'Převzít štafetu' : 'Vzbudit se'}</button></div></div>`;
    const s = e.querySelector('.vpr .scr');
    if (s) s.scrollTop = y;
  }
  /** Body do mínusu nejdou: ubere z nejvyšší vlastnosti. */
  const dorovnej = () => {
    while (zbyva(p) < 0) {
      const a = AT.reduce((x, y) => (p.a[y] > p.a[x] ? y : x));
      p.a[a]--;
    }
  };
  const zenska = (z: boolean) => {
    if (p.zena === z) return;
    p.zena = z;
    p.tvar.zena = z ? 1 : undefined;
    if (z) {
      p.tvar.vousy = 'ne';
      if (['jezek', 'kratke', 'ne', undefined].includes(p.tvar.vlasy)) p.tvar.vlasy = 'dlouhe';
    } else if (['dlouhe', 'cop'].includes(p.tvar.vlasy!)) p.tvar.vlasy = 'kratke';
    p.name = jmeno(p.rod, z, r);
    obleknout();
  };
  e.addEventListener('input', ev => {
    const t = ev.target as HTMLInputElement;
    if (hotov) return;
    if (t.classList.contains('jm')) {
      p.name = t.value.replace(/[<>&"]/g, '').trim();
      t.style.fontSize = velJm(t.value);
    } else if (t.type === 'checkbox') p.tvrdy = t.checked;
  });
  e.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLElement | null;
    let x: HTMLElement | null;
    ev.stopPropagation();
    if (hotov) return void ev.preventDefault();
    if (q('input') || q('label')) return;
    if ((x = q('[data-x]'))) {
      const k = x.dataset.x;
      if (k === 'hotovo') {
        // fotka se chvíli vyvolává: druhé kliknutí ani Zpět už nesmí nic přidat
        hotov = true;
        e.classList.add('hot');
        if (!p.name) p.name = jmeno(p.rod, p.zena, r);
        audio.sfx('razitko');
        setTimeout(() => audio.sfx('door'), 420);
        void (async () => {
          if (!p.foto || e.querySelector('.pfo.vyv')) {
            const u = await Promise.race([vyfot(naFotku()).catch(() => null), new Promise<null>(z => setTimeout(z, 4000, null))]);
            if (u) p.foto = u;
          }
          konec();
          o.hotovo(p);
        })();
        return;
      }
      audio.sfx('click');
      if (k === 'zpet') {
        konec();
        return o.zpet!();
      }
      if (k === 'jmeno') {
        p.name = jmeno(p.rod, p.zena, r);
        audio.sfx('psaci', { vol: 0.7 });
      } else {
        // vybraný začátek zůstává: vylosuje se někdo, kdo tam mohl být
        let q = nahodnyPas(r);
        for (let i = 0; p.zac && i < 200 && !ZAC[p.zac].kr.includes(q.rod); i++) q = nahodnyPas(r);
        Object.assign(p, q);
        if (p.zac && !ZAC[p.zac].kr.includes(p.rod)) p.zac = undefined;
        kdo = tvare(r);
        obleceno = true;
        dorovnej();
        void fot();
      }
    } else if ((x = q('[data-l]'))) {
      const i = +x.dataset.l!,
        t = { ...tvarPas(i), svetlo: 'foto' as const, hlas: p.tvar.hlas };
      delete (t as any).hlava;
      zenska(!!t.zena);
      p.tvar = t;
      obleceno = true;
      // vybraná tvář je začátek: vpravo se hned dá doladit
      tab = 'ksicht';
      audio.sfx('paper');
      void fot();
    } else if ((x = q('[data-z]'))) {
      zenska(x.dataset.z === '1');
      audio.sfx('click');
      void fot();
    } else if ((x = q('[data-k]'))) {
      const k = x.dataset.k as keyof Tvar,
        i = +x.dataset.i!,
        v = VOL.find(q => q[0] === k)![2][i];
      if (k === 'jizva') {
        p.tvar.jizva = i === 1 ? 1 : undefined;
        p.tvar.omrzlina = i === 2 ? 1 : undefined;
        p.tvar.saze = i === 3 ? 1 : undefined;
      } else (p.tvar as any)[k] = v;
      if (k === 'cepice' || k === 'odev') obleceno = true;
      audio.sfx('click', { vol: 0.5 });
      if (k !== 'hlas') void fot();
    } else if ((x = q('[data-m]'))) p.a[x.dataset.m as Attr]--;
    else if ((x = q('[data-q]'))) p.a[x.dataset.q as Attr]++;
    else if ((x = q('[data-c]'))) {
      p.cls = x.dataset.c!;
      p.a = { ...POV[p.cls].a };
      p.str = p.str.filter(s => !tluceSe(s, [p.cls]));
      obleknout();
      dorovnej();
      audio.sfx('paper');
      void fot();
    } else if ((x = q('[data-zc]'))) {
      const id = (x.dataset.zc || undefined) as ZacId | undefined;
      p.zac = id;
      // co se v kraji stát nemůže, to si s sebou přinese i kraj
      if (id && !ZAC[id].kr.includes(p.rod)) {
        p.rod = ZAC[id].kr[0];
        p.name = jmeno(p.rod, p.zena, r);
      }
      audio.sfx('paper');
    } else if ((x = q('[data-r]'))) {
      p.rod = x.dataset.r!;
      if (p.zac && !ZAC[p.zac].kr.includes(p.rod)) p.zac = undefined;
      p.name = jmeno(p.rod, p.zena, r);
      audio.sfx('paper');
    } else if ((x = q('[data-s]'))) {
      const s = STR[x.dataset.s!],
        i = p.str.indexOf(s.id);
      if (i < 0 && tluceSe(s.id, [p.cls, ...p.str])) return void audio.sfx('locked', { vol: 0.35 });
      if (i >= 0) p.str.splice(i, 1);
      else {
        const L = p.str.filter(k => STR[k].s === s.s);
        if (L.length >= 3) p.str.splice(p.str.indexOf(L[0]), 1);
        p.str.push(s.id);
      }
      dorovnej();
      audio.sfx('paper');
    } else if ((x = q('[data-p]'))) {
      tab = x.dataset.p as Tab;
      e.querySelector('.vpr .scr')?.scrollTo(0, 0);
      audio.sfx('paper', { vol: 0.6 });
    } else return;
    kresli();
    // na úzké obrazovce jsou volby až pod dokladem
    if (q('[data-p]') && !q('.zal') && innerWidth < 760) e.querySelector('.vpr')?.scrollIntoView({ behavior: 'smooth' });
  });
  kresli();
  void fot();
  return { p, konec };
}
export const PASCSS = `
.pas{position:absolute;inset:0;z-index:45;background:radial-gradient(circle at 38% 40%,#3a3425f2,#0b0b08fa 78%);overflow:hidden;pointer-events:auto}
.pas-in{display:grid;grid-template-columns:808px 1fr;gap:24px;align-items:stretch}.pas .lev{display:grid;grid-template-rows:1fr auto;gap:16px;min-height:0}
.pas .dok{display:grid;grid-template-columns:322px 1fr;transform:rotate(-.7deg);filter:drop-shadow(0 18px 30px #000)}.pas .sit{position:absolute;inset:0;width:100%;height:100%;opacity:.3;pointer-events:none}
.pas .st1{position:relative;overflow:hidden;border-radius:8px 0 0 8px;box-shadow:inset -26px 0 40px -18px #2a1c0899,inset 0 0 40px #4a41289c}.pas .st2{position:relative;overflow:hidden;border-radius:0 8px 8px 0;padding:16px 24px 10px;box-shadow:inset 26px 0 40px -18px #2a1c0899,inset 0 0 40px #4a41289c;display:flex;flex-direction:column}
.pas .nad{position:relative;text-align:center;font:27px 'Russo One';letter-spacing:.2em;color:var(--zar);margin-top:18px}
.pas .pfo{position:absolute;left:45px;top:66px;width:232px;height:290px;padding:8px;background:var(--p3);box-shadow:0 3px 10px #0007;cursor:pointer}.pas .pfo i{display:block;width:100%;height:100%;background:var(--p2) center/cover;filter:sepia(.24) saturate(.88);transition:filter .5s}.pas .pfo b{position:absolute;left:14px;top:14px;display:flex;align-items:center;gap:5px;padding:4px 8px;border-radius:3px;background:#0f0d08c9;box-shadow:inset 0 0 0 1px var(--l3);font:14px 'Russo One';color:var(--zar2);z-index:1}.pas .pfo b svg{font-size:17px}.pas .pfo:hover b{background:var(--onb);box-shadow:var(--ons)}.pas .pfo.vyv i{filter:sepia(1) blur(5px) brightness(.55)}.pas .pfo.vyv:after{content:'';position:absolute;inset:8px;background:linear-gradient(100deg,#0000 30%,#ffb35a55 50%,#0000 70%);background-size:220% 100%;animation:vyv 1.1s linear infinite}@keyframes vyv{from{background-position:120% 0}to{background-position:-120% 0}}
.pas .raz{position:absolute;left:176px;top:282px;width:132px;transform:rotate(-14deg);opacity:.72;pointer-events:none}
.pas .pod{position:absolute;left:26px;right:26px;bottom:52px;display:flex;align-items:center;gap:6px;border-bottom:1.5px dotted var(--l3)}.pas .pod svg{font-size:20px;color:#b6a67f}.pas .jm{flex:1;min-width:0;background:none;border:0;outline:0;font:400 21px 'Russo One';color:var(--t2);padding:6px 0}.pas .kost{font-size:26px;padding:6px;color:var(--zar)}.pas .kost svg{font-size:26px;color:inherit}
.pas .pol{position:relative;display:grid;gap:3px}.pas .po{display:block;text-align:left;border-bottom:1.5px dotted var(--l3);padding:6px 8px;border-radius:3px;width:100%}.pas .po:hover{background:var(--kar2)}.pas .po.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.pas .po small{display:block;font:14px 'PT Mono';color:#b6a67f}.pas .po b{font:400 20px/1.15 'Russo One';color:var(--t1);display:block}.pas .po i{display:block;font:normal 16px/1.2 'PT Sans Narrow';color:var(--dobre);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.pas .po.sl2 i{color:var(--zle)}
.pas .vyb{position:relative;margin-top:7px}.pas .vyb small{font:14px 'PT Mono';color:#b6a67f}.pas .vyb>div{display:flex;gap:4px;align-items:center;margin-top:3px}.pas .vyb .it.s{width:43px;height:43px;flex:0 1 43px;min-width:0}.pas .vyb b{position:absolute;right:2px;top:0;font:400 17px 'Russo One';color:var(--t2)}.pas .vlj{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:6px 8px;margin-top:auto}.pas .vl{display:flex;align-items:center;justify-content:space-between;background:var(--kar2);border-radius:4px;box-shadow:inset 0 0 0 1px #7a653633}.pas .vl div{display:grid;grid-template-columns:auto auto;gap:0 6px;align-items:center;justify-content:center;font:20px 'Russo One';color:var(--t1);padding:5px 0}.pas .vl svg{font-size:20px;color:var(--zar)}.pas .vl b{font-weight:400}.pas .vl small{grid-column:1/3;font:14px 'PT Sans Narrow';color:var(--t2);text-align:center}.pas .vl button{width:32px;height:46px;font:22px 'Russo One';color:var(--zar)}.pas .vl button:hover{background:var(--kar2)}.pas .vl button:disabled{opacity:.25}.pas .zb{position:relative;text-align:center;font:15px 'PT Mono';color:var(--dobre);margin-top:5px}.pas .zb.no{color:var(--zle)}
.pas .nah{border-radius:5px;padding:9px 11px;display:flex;gap:8px;align-items:center}.pas .kk{width:86px;height:92px;display:grid;place-items:center;align-content:center;gap:4px;border-radius:4px;background:radial-gradient(110% 80% at 50% 0,#ffb45438,transparent 70%),var(--p2);color:var(--t1);box-shadow:inset 0 0 0 1px var(--l3)}.pas .kk svg{font-size:42px;color:var(--zar)}.pas .kk span{font:15px 'Russo One'}.pas .kk:hover,.pas .th:hover{filter:brightness(1.2)}.pas .th{flex:1;aspect-ratio:4/5;max-width:82px;border-radius:3px;box-shadow:0 0 0 1px var(--l3),0 2px 6px #000}
.pas .vpr{border-radius:5px;padding:16px 18px;display:flex;flex-direction:column;min-height:0}.pas .zal{display:grid;grid-template-columns:repeat(5,1fr);gap:5px;margin-bottom:12px}.pas .zal button{display:grid;justify-items:center;gap:3px;padding:7px 2px 6px;border-radius:3px;font:14px 'Russo One';color:#b3a67f;box-shadow:inset 0 0 0 1px var(--l3)}.pas .zal svg{font-size:23px}.pas .zal button:hover{filter:brightness(1.25)}.pas .zal .on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.pas .vpr h2{font-size:23px;color:var(--t1);margin-bottom:8px}.pas .vpr .scr{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;padding-right:4px}.pas .mt{font:16px/1.25 'PT Sans Narrow';color:#b3a67f;margin:8px 0}
.pas .seg{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:6px}.pas .seg button{padding:8px;border-radius:3px;font:15px 'Russo One';color:#b3a67f;box-shadow:inset 0 0 0 1px var(--l3)}.pas .seg .on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}
.pas .vo{display:grid;grid-template-columns:64px 1fr 66px;align-items:center;height:35px;font:16px 'PT Mono';color:var(--t2)}.pas .vo.zp{opacity:.6}.pas .vo.zp div{font:15px 'PT Sans Narrow';color:var(--t3)}.pas .vo div{display:flex;gap:5px;align-items:center}.pas .vo em{font:normal 14px 'PT Sans Narrow';color:var(--t3);text-align:right}.pas .vo u{width:18px;height:18px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #221d14;cursor:pointer;margin:4px 1px}.pas .vo u:hover{background:#ffcf7a66}.pas .vo u.on{background:#ffcf7a;box-shadow:0 0 10px #ffb35a}.pas .vo s{width:23px;height:23px;border-radius:3px;box-shadow:inset 0 0 0 1px #0008;cursor:pointer}.pas .vo s.on{box-shadow:0 0 0 2px #ffcf7a,0 0 10px #ffb35a88}
.pas .kar{display:grid;gap:5px}.pas .pvk{display:grid;grid-template-columns:36px 1fr auto;gap:10px;align-items:center;text-align:left;padding:6px 9px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--l3);min-height:52px}.pas .pvk svg{font-size:32px;color:var(--zar)}.pas .pvk b{display:block;font:400 16px 'Russo One';color:var(--t1)}.pas .pvk small{font:15px/1.1 'PT Sans Narrow';color:#b3a67f}.pas .pvk:hover{background:#ffffff0f}.pas .pvk.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.pas .kr2{gap:4px}.pas .kr2 .pvk{min-height:37px;padding:1px 9px}.pas .kr2 svg{font-size:26px}.pas .pvk em{font:normal 15px 'Russo One';color:#b3a67f}.pas .pvk em.c{color:var(--chlad)}.pas .pvk em.t{color:var(--zar)}
.pas .zcl{display:grid;gap:9px}.pas .zkarta{display:block;position:relative;overflow:hidden;border-radius:6px;text-align:left;box-shadow:inset 0 0 0 1px var(--l2);transition:transform .16s}.pas .zkarta>i{display:block;aspect-ratio:8/3;background-size:100% 500%;filter:brightness(.82) saturate(.95);transition:filter .25s,transform .5s}.pas .zkarta:hover>i{filter:none;transform:scale(1.03)}.pas .zkarta>div{position:absolute;left:0;right:0;bottom:0;padding:26px 13px 9px;background:linear-gradient(#0000,#060605d9 46%,#060605f2)}
.pas .zkarta b{display:flex;align-items:center;gap:8px;font:400 18px 'Russo One';color:var(--t1)}.pas .zkarta b svg{font-size:19px;color:var(--zar)}.pas .zkarta small{display:block;font:16px/1.15 'PT Sans Narrow';color:#e2d9bd}.pas .zkarta em{display:flex;flex-wrap:wrap;gap:0 12px;font:normal 15px/1.2 'PT Sans Narrow'}.pas .zkarta s{text-decoration:none}.pas .zkarta .d{color:var(--dobre)}.pas .zkarta .z{color:#e08a72}.pas .zkarta u{position:absolute;right:9px;top:-56px;text-decoration:none;font:14px 'PT Mono';color:#d8cfae;background:#0009;padding:3px 7px;border-radius:3px}
.pas .zkarta.on{box-shadow:0 0 0 2px var(--zar),0 0 24px #ffb45444}.pas .zkarta.on>i{filter:brightness(1.12)}.pas .zkarta.on:after{content:'✓';position:absolute;right:10px;top:8px;width:27px;height:27px;border-radius:50%;background:var(--zar);color:#1c1208;display:grid;place-items:center;font:17px 'Russo One'}
.pas .st3{grid-template-columns:1fr 1fr;gap:6px}.pas .stk{display:flex;gap:7px;align-items:center;width:100%;min-height:36px;padding:3px 7px;margin-bottom:4px;border-radius:3px;font:15px/1.05 'PT Sans Narrow';text-align:left;color:var(--t2);box-shadow:inset 0 0 0 1px var(--l3)}.pas .stk svg{font-size:20px;flex:none}.pas .stk.si svg{color:var(--dobre)}.pas .stk.sl2 svg{color:var(--zle)}.pas .stk:hover{background:#ffffff0f}.pas .stk.on.si{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.pas .stk.on.sl2{background:#7c2a22;color:var(--t1)}.pas .stk.ne{opacity:.42;cursor:default}
.pas .tvr{display:flex;align-items:center;gap:7px;font:15px 'PT Mono';color:var(--t3);margin:9px 0;cursor:pointer}.pas .tvr svg{font-size:18px}.pas .tvr input{accent-color:#a8322a;width:17px;height:17px}.pas .ko{display:flex;gap:8px}.pas .ko .bt.r{flex:1;min-height:54px;font-size:19px}
@media(max-width:759px){.pas{overflow-y:auto}.pas-in{display:block;padding:10px}.pas .dok{display:block;transform:none}.pas .st1{height:430px;border-radius:8px}.pas .st2{border-radius:8px;margin-top:8px}.pas .pfo{left:50%;margin-left:-116px}.pas .vpr{margin-top:10px}.pas .vpr .scr{max-height:none}.pas .nah{overflow-x:auto}.pas .th{flex:none;width:64px}}
`;
