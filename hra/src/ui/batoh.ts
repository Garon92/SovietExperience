// Batoh a výbava: vlevo co neseš, doma vedle toho sklad, vpravo živá postava s místy na oblečení.
// Klik = podrobnosti, dvojklik nebo pravé tlačítko = hned použít či obléct, Shift = přesunout, tažení = kamkoli.
import type { Ui } from './ui';
import type { St } from '../core/state';
import { S, it, add, take, kg, maxKg, maxHp, maxAp, mod, val, lasts, temp } from '../core/state';
import type { Cat, Slot } from '../data/items';
import { uziti } from '../data/uziti';
import { PERKS, MOD } from '../data/rules';
import { POV, rodem, postavicka } from '../data/postava';
import { jdePouzit, kolemVoda } from '../game/pouziti';
import { obdobi } from '../core/state';
import { ic, im, itm, facts, qn, small, U } from './kit';
import { Figura } from './figura';
import { audio } from '../audio/audio';

export const BATCSS = `
.btv{width:min(1240px,calc(100vw - 40px));height:min(720px,calc(100vh - 60px));display:grid;grid-template-columns:minmax(0,1fr) 356px;grid-template-rows:auto minmax(0,1fr) 116px;gap:10px 12px}
.vyh{grid-column:1/3;display:flex;align-items:center;gap:6px;padding-right:38px}.vyh .tb{min-height:38px}.vyh .tb small{font:12px 'PT Mono';opacity:.75;margin-left:2px}.vyh input{margin-left:auto;width:176px;height:38px;border-radius:3px;border:0;background:#0d0f0b;color:#efe2b8;font:16px 'PT Mono';padding:0 12px;box-shadow:inset 0 0 0 1px #4d5444;user-select:text}.vyh input::placeholder{color:#7f785f}
.btl{display:grid;grid-template-columns:1fr;gap:12px;min-height:0}.btl.dva{grid-template-columns:1fr 1fr}
.vyp{display:flex;flex-direction:column;border-radius:3px;padding:10px 12px;min-height:0;min-width:0;transition:box-shadow .12s}.vyp.cil{box-shadow:inset 0 0 0 3px #7d9a3a,inset 0 0 40px #4a34149c}
.vyp h3{display:flex;align-items:center;gap:8px;font-size:18px;color:#3a2611;margin-bottom:8px}.vyp h3 svg{font-size:22px;color:#6b2a1c}.vyp h3 .bt{margin-left:auto;min-height:32px;padding:3px 11px;font-size:13px}
.vym{flex:1;overflow:auto;display:grid;grid-template-columns:repeat(auto-fill,66px);gap:6px;align-content:start;justify-content:start;padding:3px;scrollbar-width:thin;scrollbar-color:#8a764a transparent}.vym .it{width:66px;height:66px;cursor:grab}.vym .it.tah{opacity:.35}.vym .it.nic{opacity:.22;pointer-events:none}
.vyv{height:22px;border-radius:3px;background:#2a2113;box-shadow:inset 0 0 0 1px #6b572f;position:relative;overflow:hidden;margin-top:8px;flex:none}.vyv i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#9fb35a,#5c7a2a)}.vyv i.p{background:linear-gradient(#e08a4a,#a3301c)}.vyv span{position:absolute;inset:0;font:14px/22px 'Russo One';color:#fff3cf;text-align:center;text-shadow:0 1px 2px #000}
.vyo{position:relative;border-radius:3px;padding:12px;display:flex;flex-direction:column;min-height:0;grid-row:2/4;grid-column:2}
.vyo h2{font-size:21px;color:#f2e4b4;line-height:1.05}.vyo .kdo{font:15px 'PT Mono';color:#b3a67f;margin-top:2px}
.vyf{position:relative;flex:1;min-height:0;margin:6px 0;border-radius:4px;background:radial-gradient(ellipse at 50% 34%,#4a4c44 0,#23251f 48%,#0c0d0a 100%);box-shadow:inset 0 0 0 1px #3d423a,inset 0 0 40px #000c;overflow:hidden}.vyf canvas{position:absolute;left:0;top:0;cursor:grab;touch-action:none}.vyf canvas:active{cursor:grabbing}
.vyf .sl{position:absolute;width:56px;height:56px}.vyf .sl .g{font-size:27px}.vyf .sl.cil{box-shadow:inset 0 0 0 3px #a8c85a,0 0 16px #a8c85a88}
.btc{display:grid;grid-template-columns:1fr 1fr;gap:3px 16px;font:15px 'PT Sans Narrow';font-weight:700;color:#a99c78}.btc div{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff14;padding:1px 0}.btc b{font:400 16px 'Russo One';color:#f0e2b4}.btc b i{font-style:normal;font-size:13px;margin-left:5px}.btc .p{color:#a8d86a}.btc .m{color:#ff8a6a}
.vyd{grid-column:1;border-radius:3px;padding:10px 14px;display:flex;gap:14px;align-items:center;min-width:0}.vyd .it{width:88px;height:88px}.vyd h3{font-size:20px;color:#2a1c0a}.vyd h3 small{font:14px 'PT Mono';margin-left:8px}.vyd .fa{display:flex;flex-wrap:wrap;gap:2px 14px;font:16px 'PT Sans Narrow';font-weight:700;color:#5a4520;margin-top:3px}.vyd .na{font:15px 'PT Mono';color:#7a5a2a;margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vyd .ac{margin-left:auto;display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end;max-width:380px;flex:none}.vyd .ac .bt{min-height:42px;padding:5px 14px}.vyd .rad{display:flex;gap:22px;font:15px 'PT Mono';color:#6a5630;flex-wrap:wrap}.vyd .rad b{font:400 14px 'Russo One';color:#3a2611;margin-right:7px}
.dopl{left:12px;top:96px}.dopl h3{display:flex;gap:8px;align-items:center;font-size:17px;color:#e9dba9;margin-bottom:8px}.nd div{cursor:pointer}.nd div:hover{filter:brightness(1.35)}
.vyt{position:fixed;z-index:60;pointer-events:none;width:66px;height:66px;margin:-33px 0 0 -33px;filter:drop-shadow(0 8px 10px #000a);transform:scale(1.12)}.vyt .im{position:absolute;inset:2px;background-repeat:no-repeat}
@media(max-width:900px),(max-height:560px){.btv{height:auto;max-height:calc(100vh - 40px);overflow:auto;grid-template-columns:1fr;grid-template-rows:none}.vyh{grid-column:1;flex-wrap:wrap;padding-right:34px}.vyh input{display:none}.btl.dva{grid-template-columns:1fr}.vyo{grid-row:auto;grid-column:1}.vyf{flex:none;height:330px}.vym{max-height:40vh}.vyd{flex-wrap:wrap}.vyd .ac{max-width:none;margin-left:0}}
`;
const CATS: [Cat | 'vse', string, string][] = [
  ['vse', 'bag', 'Vše'],
  ['jidlo', 'food', 'Jídlo'],
  ['leky', 'pills', 'Léky'],
  ['zbran', 'swords', 'Zbraně'],
  ['odev', 'body', 'Oděv'],
  ['nastroj', 'wrench', 'Nářadí'],
  ['material', 'gears', 'Materiál'],
  ['cennost', 'matr', 'Cennosti']
];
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
const poradi = (s: St) =>
  CATS.findIndex(c => c[0] === it(s).cat || (it(s).cat === 'naboje' && c[0] === 'zbran')) * 1000 - (s.q || 0) * 100 - it(s).q * 10;
const cs = (v: number) => String(Math.round(v * 10) / 10).replace('.', ',');
/** Osm čísel postavy; z nich se počítá i rozdíl, když se dívá na jinou věc. */
const cisla = (): [string, number, string][] => [
  ['zdraví', maxHp(), ''],
  ['akce', maxAp(), ''],
  ['ochrana', Math.round(mod('arm')), ''],
  ['teplo', Math.round(mod('heat')), ''],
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
  const kolik = (s: St) => (k === 'rad' ? -(it(s).rad || 0) : ((it(s) as any)[k] as number) || 0),
    e = document.createElement('div');
  e.className = 'pop2 pl dopl';
  ui.cur = 'dopl:' + k;
  ui.wn.className = 'on';
  ui.wn.append(e);
  const kresli = () => {
    const kol = k === 'water' ? kolemVoda(G) : null;
    const L = [...S.inv, ...(G.isHome() ? S.store : [])].filter(s => kolik(s) > 0).sort((a, b) => kolik(b) - kolik(a));
    e.innerHTML = `<h3>${ic(N[0])}${N[1]}</h3>${
      L.length
        ? `<div style="display:flex;flex-wrap:wrap;gap:6px;max-width:338px">${L.slice(0, 8)
            .map(
              (s, i) => `<div style="text-align:center">${itm(s, i)}<b style="font:13px 'Russo One';color:#cfe08a">+${Math.round(kolik(s))}</b></div>`
            )
            .join('')}</div>`
        : `<div class="mono" style="font-size:15px;color:#c9b98a;max-width:250px">${N[2]}</div>`
    }${kol ? `<button class="o" data-kolem="1" style="margin-top:9px;width:100%">${ic(kol.ic)}${kol.cs}<small>${kol.t}</small></button>` : ''}`;
    e.onclick = ev => {
      ev.stopPropagation();
      if (kol && (ev.target as HTMLElement).closest('[data-kolem]')) {
        kol.f();
        G.save();
        ui.hud();
        if (ui.cur === 'dopl:' + k) kresli();
        return;
      }
      const x = (ev.target as HTMLElement).closest('.it[data-k]') as HTMLElement,
        s = x && L[+x.dataset.k!];
      if (!s) return;
      const z = S.inv.includes(s) ? null : s;
      if (z) {
        const n = take(S.store, z, 1);
        if (!n) return ui.close();
        add(S.inv, n);
      }
      if (G.use(z ? S.inv.find(q => q.i === z.i)! : s)) {
        G.save();
        ui.hud();
      }
      if (ui.cur === 'dopl:' + k) kresli();
    };
  };
  kresli();
}
export function batohOkno(ui: Ui, _sklad = false) {
  const G = ui.G,
    home = G.isHome();
  let tab: Cat | 'vse' = 'vse',
    hled = '',
    sel: St | null = null,
    kde: Kde = 'inv';
  const e = ui.win(
      'bag',
      `<div class="btv"><div class="vyh"></div><div class="btl ${home ? 'dva' : ''}"></div><div class="vyo dk"><h2>${S.name || rodem(POV[S.cls].cs, S.zena)}</h2><div class="kdo">${rodem(POV[S.cls].cs, S.zena)} · úroveň ${S.lvl}</div><div class="vyf"></div><div class="btc"></div></div><div class="vyd pp"></div></div>`
    ).firstElementChild as HTMLElement,
    q = (s: string) => e.querySelector(s) as HTMLElement,
    F = q('.vyf');
  let fig: Figura;
  function vzhled() {
    return G.look(postavicka(POV[S.cls].look, S.tvar));
  }
  const slotOf = (s: St) => (Object.entries(S.eq).find(x => x[1] === s) || [])[0] as Slot | undefined,
    sada = (k: Kde) => (k === 'store' ? S.store : S.inv),
    sedi = (s: St) => {
      const d = it(s);
      return (
        (tab === 'vse' || d.cat === tab || (tab === 'zbran' && d.cat === 'naboje')) &&
        (!hled || bez(d.cs).includes(bez(hled)) || uziti(s.i).some(u => bez(u).includes(bez(hled))))
      );
    },
    bez = (t: string) =>
      t
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
  let L: Record<string, St[]> = {};
  const hlava = () => {
    const n = (c: string) =>
      [...S.inv, ...(home ? S.store : [])].filter(s => c === 'vse' || it(s).cat === c || (c === 'zbran' && it(s).cat === 'naboje')).length;
    q('.vyh').innerHTML =
      CATS.map(
        c =>
          `<button class="tb ${tab === c[0] ? 'on' : ''}" data-c="${c[0]}" data-tt="${c[2]}">${ic(c[1])}${small() ? '' : c[2]}<small>${n(c[0])}</small></button>`
      ).join('') + `<input placeholder="hledat" value="${hled.replace(/"/g, '')}" maxlength="18">`;
  };
  const mriz = () => {
    const kus = (k: 'inv' | 'store', cs_: string, ic_: string) => {
      const l = (L[k] = sada(k)
          .filter(sedi)
          .sort((a, b) => poradi(a) - poradi(b))),
        w = kg(),
        m = maxKg();
      return `<div class="vyp pp" data-kam="${k}"><h3>${ic(ic_)}${cs_}${
        k === 'inv' && home
          ? `<button class="bt" data-vse="1" data-tip="Materiál do skladu|Všechen materiál z batohu přesuneš naráz.">${ic('crate')}Materiál do skladu</button>`
          : ''
      }</h3><div class="vym">${l.map((s, i) => itm(s, k + ':' + i, s === sel ? 'on' : '')).join('') || `<div class="mono" style="grid-column:1/-1;padding:14px 4px;font-size:15px">${hled || tab !== 'vse' ? 'Nic takového.' : 'Prázdno.'}</div>`}</div>${
        k === 'inv'
          ? `<div class="vyv" data-tip="Váha batohu|Nad mez jdeš pomalu a rychleji se unavíš.|neseš=${cs(w)} kg;uneseš=${cs(m)} kg"><i class="${w > m ? 'p' : ''}" style="width:${Math.min(100, (w / m) * 100)}%"></i><span>${cs(w)} / ${cs(m)} kg${w > m ? ' · přetížený' : ''}</span></div>`
          : ''
      }</div>`;
    };
    const sc = [...e.querySelectorAll('.vym')].map(x => x.scrollTop);
    q('.btl').innerHTML = kus('inv', 'Batoh', 'bag') + (home ? kus('store', 'Sklad', 'crate') : '');
    [...e.querySelectorAll('.vym')].forEach((x, i) => (x.scrollTop = sc[i] || 0));
  };
  const telo = () => {
    F.querySelectorAll('.sl').forEach(x => x.remove());
    for (const [k, i, t, st] of MISTA) {
      const s = S.eq[k],
        d = document.createElement('div');
      d.className = `sl q${s?.q || 0} ${s && s === sel ? 'on' : ''}`;
      d.style.cssText = st;
      d.dataset.s = k;
      d.dataset.tt = t;
      d.innerHTML = s ? im(s.i) : `<div class="g">${ic(i)}</div>`;
      F.append(d);
    }
    const ted = cisla(),
      jine = sel && kde !== 'eq' && it(sel).slot ? zkus(sel) : null,
      v = lasts()[0];
    q('.btc').innerHTML =
      ted
        .map(([n, a, j], i) => {
          const d = jine ? jine[i][1] - a : 0;
          return `<div>${n}<b>${a}${j}${d ? `<i class="${d > 0 ? 'p' : 'm'}">${d > 0 ? '+' : '−'}${Math.abs(d)}</i>` : ''}</b></div>`;
        })
        .join('') +
      `<div style="grid-column:1/3;border:0">venku vydržíš<b style="${v < 150 ? 'color:#ff9a7a' : ''}">${v > 6000 ? 'dlouho' : v < 90 ? Math.round(v) + ' min' : Math.round(v / 60) + ' h'} <i style="color:#a99c78">${['zima', 'jaro', 'léto', 'podzim'][obdobi()]}, ${String(Math.round(temp())).replace('-', '−')}°</i></b></div>`;
  };
  /** Čísla postavy, kdyby tu věc měla na sobě. */
  const zkus = (s: St) => {
    const d = it(s),
      k: Slot = d.slot === 'zbran' ? S.hold : d.slot!,
      o = S.eq[k];
    S.eq[k] = s;
    const r = cisla();
    if (o) S.eq[k] = o;
    else delete S.eq[k];
    return r;
  };
  const co = (s: St): [string, string, string][] => {
    const d = it(s),
      o: [string, string, string][] = [],
      n = slotOf(s);
    if (n) o.push(['off', 'x', 'Sundat']);
    else {
      const u = jdePouzit(s);
      if (d.slot) o.push(['on', 'check', d.slot === 'zbran' ? 'Do ruky' : 'Nasadit']);
      if (u) o.push(['use', ...u]);
      if (home) o.push([kde === 'store' ? 'take' : 'put', 'crate', kde === 'store' ? 'Do batohu' : 'Do skladu']);
    }
    if (d.slot && (s.o || 0) > 3) o.push(['opr', 'hammer', 'Opravit']);
    if (d.slot) o.push(['upr', 'gears', 'Upravit']);
    if (!n && !home) o.push(['drop', 'x', 'Zahodit']);
    return o;
  };
  const detail = () => {
    const D = q('.vyd');
    if (!sel) {
      D.innerHTML = `<div class="rad"><span><b>Pravé tlačítko</b>použít, obléct</span><span><b>Shift</b>${home ? 'do skladu a zpět' : 'zahodit'}</span><span><b>Tažení</b>na postavu nebo vedle</span><span><b>I</b>zavřít</span></div>${prk()}`;
      return;
    }
    const s = sel,
      d = it(s),
      U = uziti(s.i).slice(0, 5);
    D.innerHTML = `<div class="it q${d.slot ? s.q || 0 : Math.min(3, d.q)}">${im(s.i)}</div><div style="min-width:0"><h3>${d.cs}${s.n > 1 ? ` <small>${s.n} ks</small>` : ''}${qn(s) ? `<small style="color:var(--q${s.q});filter:brightness(.72)">${qn(s)}</small>` : ''}<small style="color:#7a5a2a">${cs(val(s))} ₽</small></h3><div class="fa">${facts(
      s
    )
      .map(f => `<span>${f}</span>`)
      .join(
        ''
      )}${d.slot && s.o ? `<span style="color:${s.o > 60 ? '#a3301c' : '#5a4520'}">opotřebení ${Math.round(s.o)} %</span>` : ''}</div>${U.length ? `<div class="na">${U.join(' · ')}</div>` : ''}</div><div class="ac">${co(
      s
    )
      .map(a => `<button class="bt" data-x="${a[0]}">${ic(a[1])}${a[2]}</button>`)
      .join('')}</div>`;
  };
  const prk = () => {
    const P = PERKS.filter(p => S.perks[p.id]);
    return P.length
      ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:auto">${P.map(
          p =>
            `<span class="tag" data-tip="${p.cs}|${Object.entries(p.m)
              .map(([m, v]) => MOD[m as keyof typeof MOD][0] + ' +' + v! * S.perks[p.id])
              .join(', ')}">${ic(p.ic)}${S.perks[p.id] > 1 ? S.perks[p.id] : ''}</span>`
        ).join('')}</div>`
      : '';
  };
  const kresli = () => {
    hlava();
    mriz();
    telo();
    detail();
  };
  const jeste = (s: St) => S.inv.includes(s) || S.store.includes(s) || Object.values(S.eq).includes(s);
  const udelej = (a: string, s: St, odkud: Kde) => {
    const z = sada(odkud);
    if (a === 'use') {
      if (!G.use(s)) return;
    } else if (a === 'on') {
      ui.equip(s, z);
      fig.hraj(it(s).slot === 'zbran' ? 'aim' : 'search');
    } else if (a === 'off') {
      const k = slotOf(s)!;
      delete S.eq[k];
      add(S.inv, s);
      if (k === 'svetlo') S.torch = false;
      G.dress();
    } else if (a === 'put' || a === 'take') {
      const x = take(z, s, s.n);
      if (x) add(a === 'put' ? S.store : S.inv, x);
    } else if (a === 'drop') {
      const x = take(S.inv, s, s.n);
      if (x) G.drop(G.me.x, G.me.z, [x], 'Hromádka');
    } else if (a === 'upr' || a === 'opr') return void ui.dilna('vybava', s);
    if (ui.cur !== 'bag') return;
    if (sel && !jeste(sel)) sel = null;
    audio.sfx(a === 'on' || a === 'off' ? 'clank' : 'click', { vol: 0.6 });
    fig.look(vzhled());
    G.save();
    ui.hud();
    kresli();
  };
  /** Nejrozumnější věc, co se dá s předmětem hned udělat. */
  const rychle = (s: St, k: Kde) => {
    const d = it(s),
      u = jdePouzit(s);
    if (k === 'eq') return udelej('off', s, k);
    if (d.slot) return udelej('on', s, k);
    if (u) return udelej('use', s, k);
    if (home) return udelej(k === 'store' ? 'take' : 'put', s, k);
    ui.toast('Na tohle teď není použití', d.cat === 'material' ? 'gears' : 'bag', -1);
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
  let tah: { s: St; k: Kde; x: number; y: number; g: HTMLElement | null; od: HTMLElement } | null = null,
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
    tah = { s: f[0], k: f[1], x: ev.clientX, y: ev.clientY, g: null, od: (ev.target as HTMLElement).closest('.it,.sl') as HTMLElement };
  });
  const pohyb = (ev: PointerEvent) => {
    if (!e.isConnected) return pryc();
    if (!tah) return;
    if (!tah.g) {
      if (Math.hypot(ev.clientX - tah.x, ev.clientY - tah.y) < 7) return;
      tah.g = document.createElement('div');
      tah.g.className = 'vyt';
      tah.g.innerHTML = im(tah.s.i);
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
    const t = tah;
    tah = null;
    if (!t?.g) return;
    t.g.remove();
    nedavno = performance.now();
    const [, k] = cil(ev.clientX, ev.clientY),
      d = it(t.s);
    if (k === 'eq' && t.k !== 'eq') {
      if (d.slot) return udelej('on', t.s, t.k);
      if (jdePouzit(t.s)) return udelej('use', t.s, t.k);
    } else if (k === 'inv' && t.k === 'store') return udelej('take', t.s, t.k);
    else if (k === 'store' && t.k === 'inv') return udelej('put', t.s, t.k);
    else if ((k === 'inv' || k === 'store') && t.k === 'eq') {
      udelej('off', t.s, 'eq');
      const x = S.inv[S.inv.length - 1];
      if (k === 'store' && x?.i === t.s.i) udelej('put', x, 'inv');
      return;
    } else if (k === 'ven' && t.k === 'inv' && !home) return udelej('drop', t.s, t.k);
    kresli();
  };
  const pryc = () => {
    removeEventListener('pointermove', pohyb);
    removeEventListener('pointerup', pust);
    fig.konec();
  };
  addEventListener('pointermove', pohyb);
  addEventListener('pointerup', pust);
  e.addEventListener('contextmenu', ev => {
    ev.preventDefault();
    ev.stopPropagation();
    const f = najdi(ev.target as HTMLElement);
    if (f) {
      ui.tip?.hide();
      rychle(...f);
    }
  });
  let last = 0,
    kdo: St | null = null;
  e.addEventListener('click', ev => {
    const t = ev.target as HTMLElement;
    ev.stopPropagation();
    if (performance.now() - nedavno < 120) return;
    let x = t.closest('[data-x]') as HTMLElement;
    if (x && sel) return udelej(x.dataset.x!, sel, kde);
    if ((x = t.closest('[data-c]') as HTMLElement)) {
      tab = x.dataset.c as any;
      sel = null;
      audio.sfx('paper', { vol: 0.4 });
      return kresli();
    }
    if (t.closest('[data-vse]')) {
      let n = 0;
      for (const s of [...S.inv])
        if (it(s).cat === 'material') {
          const x = take(S.inv, s, s.n);
          if (x) add(S.store, x);
          n++;
        }
      audio.sfx(n ? 'loot' : 'locked', { vol: 0.6 });
      ui.hud();
      return kresli();
    }
    const f = najdi(t);
    if (!f) return;
    const now = performance.now();
    if (ev.shiftKey) return udelej(f[1] === 'store' ? 'take' : f[1] === 'eq' ? 'off' : home ? 'put' : 'drop', f[0], f[1]);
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
    detail();
  });
  // psaní do hledání nesmí ovládat hru
  e.addEventListener('keydown', ev => {
    if ((ev.target as HTMLElement).tagName === 'INPUT' && ev.key !== 'Escape') ev.stopPropagation();
  });
  kresli();
  // až teď je jasné, kolik místa vedle čísel na postavu zbylo
  fig = new Figura(vzhled(), F.clientWidth || 330, F.clientHeight || 380, 2.02);
  F.prepend(fig.el);
}
