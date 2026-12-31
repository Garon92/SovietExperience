// Malá okénka u dveří, u vchodu a nad lidmi: co všechno s tím jde udělat, s jakou šancí a proč.
import { uvodVchod } from '../game/uvod';
import { DVERE_B } from '../data/bohatstvi';
import { rozsviceno } from '../game/obyvatele';
import { jmeno } from '../game/people';
import { napadni } from '../game/misto';
import { jmenoPatra } from '../world/domy';
import { mn } from '../core/rod';
import type { Ui } from './ui';
import { halaOkno } from './tovarna';
import type { Box, Door } from '../world/level';
import type { Flat } from '../world/interior';
import type { Unit } from '../game/units';
import type { Entry } from '../world/estate';
import { S, um, dayN, dnes, mojePadlych } from '../core/state';
import { FOES } from '../data/rules';
import * as umim from '../game/umim';
import { domluv, jeDomovnik, pohroz, sanceDomluva, sanceHrozba, uzNechce } from '../game/domovnik';
import { porazka, dal } from '../game/porazka';
import { audio } from '../audio/audio';
import { el, ic, pct, stestiR, dni } from './kit';
import type { Volba } from '../game/umim';
import { opravitJde } from '../game/obyvatele';
import { jeOsada, maDomov } from '../game/svet';
import { oprava } from './obyvatele';
/** Jedna možnost jako tlačítko; vysvětlivka rozepíše, z čeho je šance. */
export const volba = (v: Volba) =>
  `<button class="o" data-o="${v.id}" ${v.no ? 'disabled' : ''} data-tic="${v.ic}" data-tip="${v.cs}|${v.no ? 'Nejde to: ' + v.no + '.' : v.t}|${(
    v.z || []
  )
    .map(([a, b]) => `${a}=${b > 0 ? '+' : '−'}${Math.abs(b)}`)
    .concat(v.p != null && !v.no ? stestiR(v.p, v.kl).map(x => x.join('=')) : [])
    .join(
      ';'
    )}">${ic(v.ic)}${v.cs}${v.no ? `<small>${v.no}</small>` : v.pozn ? `<small style="${v.zle ? 'color:var(--zle)' : ''}">${v.pozn}</small>` : ''}${v.p != null && !v.no ? pct(v.p, v.kl) : ''}</button>`;
export function dverePop(U: Ui, d: Door, f: Flat) {
  const G = U.G,
    e = U.popAt([d.x + 0.5, G.lvl.y + 1.4, d.z + 0.5], '', 'door');
  let msg = '';
  const draw = () => {
    if (!G.floor) return;
    // jak se za dveřmi žilo, je poznat už zvenku: podle toho se dá vybrat, které vypáčit
    const dv = G.floor.byty && !d.brick && f.theme !== 'zaklad' && !d.open ? DVERE_B[f.bl] : '';
    const [hi, ht] = um('zamSluch') ? ['ear', umim.kdoTam(G, d)] : U.hear(d);
    e.innerHTML = `<div class="plate"><b>${d.no ?? f.no}</b>${d.brick ? 'zazděno' : f.name}<span>${ic(hi)}${ht}</span></div>${dv ? `<div class="dvb">${dv}</div>` : ''}${msg ? `<div class="sp pp" style="min-height:0;padding:7px 11px;font-size:16px;margin-bottom:7px">${msg}</div>` : ''}<div class="op">${umim
      .dvere(G, d)
      .map(volba)
      .join('')}</div>`;
    U.refit(e);
  };
  draw();
  e.addEventListener('click', async ev => {
    const t = (ev.target as HTMLElement).closest('[data-o]') as HTMLButtonElement;
    ev.stopPropagation();
    if (!t || t.disabled || G.lock || G.mode !== 'volno') return;
    const o = t.dataset.o!;
    e.style.pointerEvents = 'none';
    if (o !== 'zvonit') e.style.opacity = '.25';
    const r = await G.doorDo(d, o);
    e.style.pointerEvents = '';
    e.style.opacity = '';
    if (r === 'otevreno' || d.open) {
      if (U.cur === 'door') U.close();
      return;
    }
    msg =
      (
        {
          nikdo: 'Nikdo se neozval.',
          sum: 'Šššš… Někdo tam je, ale neotevře.',
          nekdo: 'Něco se tam pohnulo.',
          spi: 'Uvnitř někdo tvrdě spí.',
          nic: ''
        } as any
      )[r || ''] || '';
    if (e.isConnected) draw();
  });
}
/** Zamčený trezor, hrob nebo kamenná rakev: co se s tím dá dělat. */
export function trezorPop(U: Ui, b: Box) {
  const G = U.G,
    e = U.popAt([b.x + b.w / 2, G.lvl.y + 1.2, b.z + b.d / 2], '', 'door'),
    draw = () => {
      const [i, cs, L] = umim.schranka(G, b);
      e.innerHTML = `<h3>${ic(i)}${cs}</h3><div class="op">${L.map(volba).join('')}</div>`;
      U.refit(e);
    };
  draw();
  e.addEventListener('click', async ev => {
    ev.stopPropagation();
    const t = (ev.target as HTMLElement).closest('[data-o]') as HTMLButtonElement;
    if (!t || t.disabled || G.lock || G.mode !== 'volno') return;
    e.style.pointerEvents = 'none';
    e.style.opacity = '.25';
    const ok = await G.trezorDo(b, t.dataset.o!);
    e.style.pointerEvents = '';
    e.style.opacity = '';
    if (ok) {
      if (U.cur === 'door') U.close();
      if (ok !== 'hotovo') void G.search(b, false, true);
      return;
    }
    if (e.isConnected) draw();
  });
}
/** Před vchodem svítí v okně hlídka: kdo umí střílet z ulice, má na výběr. */
export function oknoPop(U: Ui, en: Entry, k: string) {
  const G = U.G,
    p = umim.puskaDoOkna(),
    L: Volba[] = [
      {
        id: 'okno',
        cs: 'Vystřelit do okna',
        ic: 'target',
        t: 'Jeden náboj, jeden z hlídky.',
        no: p ? '' : 'chce to pušku a náboj',
        pozn: jmenoPatra(+k.split('/')[2])
      },
      { id: 'dovnitr', cs: 'Vejít', ic: 'door', t: 'O hlídce víš. Ona o tobě zatím ne.' }
    ],
    e = U.popAt(
      [en.out[0] + 0.5, 1.6, en.out[1] + 0.5],
      `<h3>${ic('eye')}V okně někdo stojí</h3><div class="op">${L.map(volba).join('')}</div>`,
      'vchod'
    );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('[data-o]') as HTMLButtonElement;
    if (!b || b.disabled || G.lock || G.mode !== 'volno') return;
    U.close();
    if (b.dataset.o === 'okno') void umim.strelDoOkna(G, k);
    else G.enter(en);
  });
}
/** Kam výtah jede: všechna patra kromě toho, kde se zrovna stojí. Domů je poznat podle domečku. */
function patraVytahu(G: Ui['G']) {
  const F = G.floor!,
    top = F.b.top?.[F.sec] ?? F.b.floors,
    d = maDomov(G.c) && G.c.base.b === F.b.id && G.c.base.sec === F.sec ? G.c.base.floor : -1;
  return `<h3>${ic('up')}Do kterého patra?</h3><div class="gr" style="max-width:260px">${Array.from({ length: top }, (_, i) => i)
    .filter(i => i !== F.f)
    .map(
      i =>
        `<button class="bt" style="${i ? 'min-width:56px' : 'flex:1 0 100%'}" data-f="${i}">${i === d ? ic('home') : ''}${i ? i + '.' : 'Přízemí'}</button>`
    )
    .join('')}</div>`;
}
/** Výtah přivolaný z kteréhokoliv patra. */
export function vytahPop(U: Ui) {
  const G = U.G,
    p = G.floor?.puts.find(p => p.k === 'vytah');
  if (!p) return;
  const e = U.popAt([p.x, G.lvl.y + 1.8, p.z], patraVytahu(G), 'vytah');
  audio.sfx('click');
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const f = (ev.target as HTMLElement).closest('[data-f]') as HTMLElement;
    if (!f || G.lock || G.mode !== 'volno') return;
    U.close();
    void umim.udelejVchod(G, 'vytah', +f.dataset.f!);
  });
}
export function vchodPop(U: Ui) {
  if (!U.G.floor) return;
  const G = U.G,
    F = G.floor!,
    p = F.exit?.[1] || [G.me.x, G.me.z],
    e = U.popAt([p[0] + 0.5, G.lvl.y + 1.4, p[1] + 0.5], '', 'vchod');
  const k = F.b.id + '/' + F.sec,
    /** Proud a topení: tím začíná každý dům, kde se má bydlet. */
    opravy = () => {
      const ne = opravitJde(G, F.b.id, F.sec);
      return ne || jeOsada(G.c) ? '' : `<div class="obos vop">${oprava(U, k, 'el')}${oprava(U, k, 'top')}</div>`;
    };
  let patra = false;
  uvodVchod();
  const draw = () => {
    e.innerHTML = patra ? patraVytahu(G) : `<h3>${ic('keys')}Vchod</h3>${opravy()}<div class="op">${umim.vchod(G).map(volba).join('')}</div>`;
    U.refit(e);
  };
  draw();
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const T = ev.target as HTMLElement,
      f = T.closest('[data-f]') as HTMLElement;
    if (f) {
      U.close();
      return void umim.udelejVchod(G, 'vytah', +f.dataset.f!);
    }
    const op = T.closest('[data-op]') as HTMLButtonElement;
    if (op && !op.disabled && !G.lock && G.mode === 'volno') {
      U.close();
      return void umim.udelejVchod(G, op.dataset.op!.split('|')[1]);
    }
    const t = T.closest('[data-o]') as HTMLButtonElement;
    if (!t || t.disabled || G.lock || G.mode !== 'volno') return;
    if (t.dataset.o === 'vytah' && G.house(F.b.id, F.sec).vytah) {
      patra = true;
      audio.sfx('click');
      return draw();
    }
    U.close();
    if (t.dataset.o === 'hala') return halaOkno(U, F.b.id + '/' + F.sec);
    const [co, kam] = t.dataset.o!.split(':');
    void umim.udelejVchod(G, co, kam === undefined ? undefined : +kam);
  });
}
/** Co jde se soupeřem nebo cizincem kromě boje a řeči. Když nic, vrátí false. */
export function smiVic(U: Ui, u: Unit) {
  return umim.smiOmracit(U.G, u) || umim.smiOkrast(U.G, u);
}
export function nadPop(U: Ui, u: Unit) {
  const G = U.G,
    L: Volba[] = [];
  if (u.side === 'npc') L.push({ id: 'mluvit', cs: 'Promluvit', ic: 'talk', t: 'Slovo ještě nikoho nezabilo.' });
  else L.push({ id: 'boj', cs: 'Zaútočit', ic: 'swords', t: u.angry ? 'Čeká to.' : 'Začínáš první.' });
  const za = umim.zezadu(G, u) ? ` Stojíš ${u.npc?.f ? 'jí' : 'mu'} za zády.` : um('ticOmrac') ? ' Zezadu to vyjde vždycky.' : ' Zezadu to jde líp.';
  if (umim.smiOmracit(G, u))
    L.push({ id: 'omracit', cs: 'Omráčit', ic: 'sleep', t: 'Potichu, bez boje.' + za, p: umim.sanceOmracit(G, u), kl: 'omrac' });
  if (umim.smiOkrast(G, u))
    L.push({ id: 'okrast', cs: 'Sáhnout do kapsy', ic: 'hand', t: 'Peníze a jedna věc.', p: umim.sanceOkrast(G, u), kl: 'kapsa' });
  const e = U.popAt(
    [u.px, u.y + 1.9, u.pz],
    `<h3>${ic(u.side === 'npc' ? 'people' : 'skull')}${u.name || (u.npc ? jmeno(u.npc) : FOES[u.foe!.id].cs)}</h3><div class="op">${L.map(volba).join('')}</div>`,
    'nad'
  );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const o = ((ev.target as HTMLElement).closest('[data-o]') as HTMLElement)?.dataset.o;
    if (!o || G.lock || G.mode !== 'volno') return;
    U.close();
    if (o === 'mluvit') G.talk(u);
    else if (o === 'boj') napadni(G, u);
    else if (o === 'omracit') umim.omrac(G, u);
    else umim.okrad(G, u);
  });
}
/** Klidný soused: poprvé se jen pozdraví, kdo se už zdravil nebo drží dům, u toho klik otevře výběr. */
export function soused(U: Ui, u: Unit) {
  const G = U.G;
  if (G.mode !== 'volno' || G.lock) return;
  const D = jeDomovnik(u),
    spi = umim.uspany(u);
  if (!D && !spi && !G.zdravil(u)) return G.greet(u);
  // kdo spí, s tím řeč není
  const L: Volba[] = spi
    ? []
    : [
        G.zdravil(u)
          ? { id: 'pozdrav', cs: 'Prohodit slovo', ic: 'talk', t: 'Jen tak, na schodech.' }
          : { id: 'pozdrav', cs: 'Pozdravit', ic: 'talk', t: 'Dům se uklidní a líp se s ním domluvíš.' }
      ];
  if (D && !spi) {
    const d = sanceDomluva(G, u),
      h = sanceHrozba(G, u);
    L.push(
      {
        id: 'domluvit',
        cs: 'Domluvit se',
        ic: 'keys',
        t: 'Vyjde to: dá ti klíče a vchod je tvůj. Nevyjde: zkusíš to zítra.',
        ...d,
        kl: 'domluva',
        no: uzNechce(G, u) ? 'dneska už odmítl' : ''
      },
      { id: 'pohrozit', cs: 'Pohrozit', ic: 'fist', t: 'Vyjde to: vchod je tvůj. Nevyjde: začne se prát a má první ránu.', ...h, kl: 'hrozba' }
    );
  }
  L.push({ id: 'boj', cs: 'Zaútočit', ic: 'swords', t: 'Začínáš první.' + (D ? ' Když vyhraješ, vchod je tvůj.' : ' Dům si to zapamatuje.') });
  const za = umim.zezadu(G, u) ? ' Stojíš mu za zády.' : '';
  if (umim.smiOmracit(G, u))
    L.push({ id: 'omracit', cs: 'Omráčit', ic: 'sleep', t: 'Potichu, bez boje.' + za, p: umim.sanceOmracit(G, u), kl: 'omrac' });
  if (umim.smiOkrast(G, u))
    L.push({ id: 'okrast', cs: 'Sáhnout do kapsy', ic: 'hand', t: 'Peníze a jedna věc.', p: umim.sanceOkrast(G, u), kl: 'kapsa' });
  const e = U.popAt(
    [u.px, u.y + 1.9, u.pz],
    `<h3>${ic(spi ? 'sleep' : D ? 'keys' : 'people')}${u.name || FOES[u.foe!.id].cs}${spi ? ', spí' : ''}</h3><div class="op">${L.map(volba).join('')}</div>`,
    'nad'
  );
  e.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('[data-o]') as HTMLButtonElement,
      o = b?.dataset.o;
    if (!o || b.disabled || G.lock || G.mode !== 'volno') return;
    U.close();
    if (u.st === 'mrtvy' || u.side !== 'zly') return;
    if (o === 'pozdrav') G.greet(u);
    else if (o === 'domluvit') domluv(G, u);
    else if (o === 'pohrozit') pohroz(G, u);
    else if (o === 'omracit') umim.omrac(G, u);
    else if (o === 'okrast') umim.okrad(G, u);
    else napadni(G, u);
  });
}
/** Prohra: co se stalo, o co jsi přišel, a jestli je z čeho vybírat, tak co dál. */
export function prohraOkno(U: Ui) {
  const G = U.G,
    p = porazka(G);
  U.close();
  U.cur = 'dead';
  U.wn.className = 'on';
  U.wn.style.background = 'radial-gradient(circle at 50% 42%, rgba(26,14,10,.86), #000 72%)';
  const e = el(
    `<div class="phr"><i>${ic(p.ic)}</i><h1>${p.cs}</h1><p>${p.t}</p>${p.L.length ? `<div class="phl">${p.L.map(([i, t]) => `<span>${ic(i)}${t}</span>`).join('')}</div>` : ''}${
      p.o.length
        ? `<div class="op">${p.o.map(o => volba({ ...o, no: o.no || undefined })).join('')}</div>`
        : `<button class="bt" data-o="">${ic('bulb')}Dál</button>`
    }</div>`
  );
  U.wn.append(e);
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('[data-o]') as HTMLButtonElement;
    ev.stopPropagation();
    if (!b || b.disabled) return;
    const t0 = S.t,
      z = dal(G, p, b.dataset.o);
    U.wn.style.background = '';
    audio.sfx('light_on');
    U.close(true);
    // nájezd, u kterého hráč padl, dobojuje dvůr bez něj
    if (G.rd) G.auto(G.rd.foes.length);
    // uloží se až svět, který dohnal čas: jinak by zápis měl dnešní datum a město ze včerejška
    G.revive(false);
    G.dohon(t0);
    // co hráč vybojoval, i když u toho padl: vchod je jeho a na pravidlo se hra ještě zeptá
    G.dedictvi();
    G.save();
    U.dalsi();
    if (z) setTimeout(() => U.banner(z), 900);
  });
}
/** Tvrdý režim: konec postavy. Svět ale zůstane a může v něm pokračovat někdo jiný. */
export function konecOkno(U: Ui) {
  const G = U.G,
    st = S.stats;
  U.close();
  U.cur = 'dead';
  U.wn.className = 'on';
  U.wn.style.background = '#000';
  const e = el(
    `<div class="phr"><i>${ic('hrob')}</i><h1>${S.name || 'Bez jména'}</h1><p>${dni(dayN() - (st.prisel || 1) + 1)} · ${mn(
      Object.values(S.cities).reduce((a, c) => a + rozsviceno(c), 0),
      'okno',
      'okna',
      'oken'
    )} · ${mn(mojePadlych(), 'soupeř', 'soupeři', 'soupeřů')}</p><button class="bt" data-o="stafeta">${ic('people')}Předat štafetu</button></div>`
  );
  U.wn.append(e);
  e.querySelector('button')!.addEventListener('click', ev => {
    ev.stopPropagation();
    U.wn.style.background = '';
    U.close(true);
    U.stafeta();
  });
  void G;
  void dnes;
}
export const VCHCSS = `
.phr{text-align:center;pointer-events:auto;animation:fd 1.6s both;max-width:min(560px,92vw)}.phr>i{display:flex;justify-content:center;font-size:64px;color:var(--zar);filter:drop-shadow(0 0 22px rgba(200,60,30,.35))}.phr h1{font-size:clamp(30px,5.4vw,60px);color:var(--t2);margin:6px 0 8px;text-shadow:0 3px 18px #000}.phr p{font:19px 'PT Sans Narrow';color:var(--t3);margin:0 0 18px}.phl{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-bottom:20px}.phl span{display:flex;align-items:center;gap:8px;padding:7px 12px;background:rgba(120,44,28,.28);border:1px solid rgba(200,96,64,.35);border-radius:3px;font:16px 'PT Sans Narrow';color:var(--t2)}.phr .op{max-width:420px;margin:0 auto;text-align:left}.phr>.bt{margin:0 auto;min-width:200px}
#uc{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;max-width:250px}#uc i{display:flex;align-items:center;gap:3px;height:22px;padding:0 6px 0 4px;border-radius:3px;font:12px 'PT Mono';font-style:normal;color:var(--zar2);background:rgba(96,32,20,.82);border:1px solid rgba(220,110,70,.4)}#uc i.d{color:var(--t1);background:rgba(46,62,24,.82);border-color:rgba(150,190,90,.4)}#uc i svg{width:15px;height:15px}
`;
