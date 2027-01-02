// Okno vývoje: dvanáct dovedností, výběr jedné ze dvou schopností a šest cest.
import { oholit, muzeOholit } from '../game/tvar';
import type { Panels } from './panels';
import { ic } from './kit';
import { audio } from '../audio/audio';
import { S, um, cesta as jdeCestou } from '../core/state';
import { CESTY, DOV, Dov, DOVN, dvojice, PRAHY, SCH, SPOLU, Schop } from '../data/postava';
import { cekaUroven, cestaJde, cestSmi, stropVl, vezmi } from '../game/vyvoj';
import { dozrajiPlany, prikladSberu } from '../game/dilna';
import { mody } from './pas';
import { bod, bodNadpis, celkemL, hodnota, PREHLED, UCINEK, zdroje } from '../game/bonusy';
import { ATTR, Attr, MOD } from '../data/rules';
import { POV, STR, VLASTNOSTI, STUPNE, rodem } from '../data/postava';
import { jistota, pokusu, zbyva } from '../core/stesti';
import { need } from '../core/state';
import { predelOkno, predelTl } from './prerozdel';
import { otisk } from '../game/prerozdel';
import { dohotov } from '../game/vyzkum';
import { coDluzi } from '../game/zachranar';
import { STROP_VL } from '../data/postava';
export function vyvojOkno(U: Panels) {
  const e = U.win('vyvoj', '', { cls: 'vyvw' });
  let d: Dov = S.volby[0]?.[0] || DOVN.reduce((a, b) => (S.dov[b] > S.dov[a] ? b : a)),
    v = '',
    /** cesta, kterou si hráč zrovna prohlíží; vybírá se natrvalo, tak až tlačítkem */ ces = '',
    /** vpravo je místo dovednosti přehled všech bonusů */ pre = false,
    /** vpravo se přerozdělují body */ pred: ReturnType<typeof predelOkno> | null = null,
    /** rozdělaný plán: odskočit si pro radu ho nesmí smazat */ plan: { p: NonNullable<typeof pred>; o: string } | null = null;
  const dov = (k: Dov) => {
    const x = S.dov[k],
      D = DOV[k];
    return `<button class="dv ${k === d ? 'ted' : ''}" data-d="${k}" data-tip="${D.cs}|Roste: ${D.jak}.|${mody(
      Object.fromEntries(
        Object.entries(D.m)
          .map(([m, q]) => [m, Math.round(q! * x)])
          .filter(([, v]) => v)
      )
    )};${x < 100 ? `${Math.floor(x) + 1}. bod=z ${Math.round((x % 1) * 100)} %` : 'víc už nejde='}|${Math.floor(x)} ze 100">${ic(D.ic)}<div><b>${D.cs}</b><div class="dr"><i style="width:${x}%"></i>${PRAHY.map(q => `<u class="${dvojice(k, q).some(s => um(s.id)) ? 'ma' : S.volby.some(z => z[0] === k && z[1] === q) ? 'vol' : ''}" style="left:${q}%"></u>`).join('')}</div></div><span>${Math.floor(x)}</span></button>`;
  };
  /** Text schopnosti a k němu, co přidá tomu, komu totéž dává už jeho cesta. */
  const text = (s: Schop) => s.t + (SPOLU[s.id] && jdeCestou(SPOLU[s.id][0]) ? ' ' + SPOLU[s.id][1] : '');
  const cesta = () => {
    const c = CESTY.find(q => q.id === ces)!,
      ma = S.cesty.includes(c.id),
      jde = cestaJde(c),
      radky = (L: [string, string, number?][]) =>
        L.map(([a, b, k]) => `<div class="${k === 1 ? 'ok' : k === -1 ? 'zl' : ''}"><span>${a}</span><b>${b}</b></div>`).join('');
    const dluzi = c.id === 'zachranar' ? coDluzi() : [];
    return `<h2>${ic(c.ic)}${c.cs}</h2><p>${c.jak}</p>${dluzi.length ? `<p>Dluží ti: ${dluzi.map(z => z.jm).join(', ')}</p>` : ''}${
      c.id === 'zachranar' && S.tvrdy ? '<p>V tvrdém režimu prohra zůstává koncem.</p>' : ''
    }<div class="rdk">${radky(
      mody(c.m)
        .split(';')
        .filter(Boolean)
        .map(q => q.split('=') as [string, string])
    )}</div><small>${ma ? 'Tvoje cesta.' : 'Stačí jedna z nich na 50:'}</small><div class="rdk">${
      ma ? '' : radky(c.d.map(k => [DOV[k].cs, `${Math.floor(S.dov[k])} z 50`, S.dov[k] >= 50 ? 1 : -1] as [string, string, number]))
    }</div>${
      ma
        ? ''
        : `<button class="bt ${jde ? 'g' : ''}" data-x="cesta" ${jde ? '' : 'disabled'}>${ic('check')}Vydat se touhle cestou</button><small>${
            S.cesty.length >= cestSmi()
              ? S.lvl < 20
                ? 'Druhá cesta je od úrovně 20.'
                : 'Víc cest už nejde.'
              : S.lvl < 20
                ? 'Napořád. Druhá přijde od úrovně 20.'
                : 'Napořád.'
          }</small>`
    }`;
  };
  /** Hod navíc: kde platí, od čeho je a kolik ho na dnešek zbývá. */
  const pokus = () =>
    `<div data-tip="Druhý pokus|Když nevyjde zámek, trezor, past, přemlouvání, krádež, karty nebo volba v příhodě, štěstí to hned zkusí znovu. V boji ne.|${[
      S.a.ste >= 6 ? 'Štěstí 6=+1' : '',
      S.a.ste >= 8 ? 'Štěstí 8=+1' : '',
      S.str.includes('kostky') ? rodem(STR.kostky.cs, S.zena) + '=+1' : ''
    ]
      .filter(Boolean)
      .join(';')}|${pokusu() ? 'Počítá se, jen když opravdu pomůže.' : 'Dává ho Štěstí od šesti.'}"><span>druhý pokus</span><b>${
      pokusu() ? `dnes ${zbyva()} z ${pokusu()}` : 'nic navíc'
    }</b></div>${
      S.a.ste >= 10
        ? `<div data-tip="Jistota|Co by dnes poprvé nevyšlo, vyjde. Na tlačítku pak vidíš 100 %. V boji ne.|Štěstí 10=+1|Vrátí se každé ráno."><span>jistý úspěch</span><b>${jistota() ? 'dnes ještě máš' : 'dnes už padl'}</b></div>`
        : ''
    }`;
  /** Povolání a povaha: co si hráč vybral na začátku, to má být pořád vidět i s tím, co to dělá. */
  const povaha = () => {
    const P = POV[S.cls];
    return `<div class="povst">${P ? `<span data-tip="${rodem(P.cs, S.zena)}|${P.umi[0].toUpperCase() + P.umi.slice(1)}.|${mody(P.m)}|povolání">${ic(P.ic)}${rodem(P.cs, S.zena)}</span>` : ''}${S.str
      .map(k => STR[k])
      .filter(Boolean)
      .map(
        s =>
          `<span class="${s.s > 0 ? '' : 'zl'}" data-tip="${rodem(s.cs, S.zena)}|${s.t[0].toUpperCase() + s.t.slice(1)}.|${mody(s.m)}|${s.s > 0 ? 'silná stránka' : 'slabá stránka'}">${ic(s.ic)}${rodem(s.cs, S.zena)}</span>`
      )
      .join('')}</div>`;
  };
  /** Co postava umí dohromady: skutečné číslo a pod myší, kdo k němu kolik přidal. */
  const prehled = () =>
    `<h2>Co mi to dává</h2><div class="pre2">${PREHLED.map(
      ([cs, i, L]) =>
        `<h3>${ic(i)}${cs}</h3>${L.flatMap(m => celkemL(m).map(q => [m, q] as const))
          .map(([m, [n, v]]) => {
            return `<div data-tip="${MOD[m][0][0].toUpperCase() + MOD[m][0].slice(1)}|${UCINEK[m].t}|${zdroje(m)
              .map(([k, x]) => `${k}=${hodnota(m, x)}`)
              .join(';')}"><span>${n}</span><b>${v}</b></div>`;
          })
          .join('')}${i === 'eye' ? pokus() : ''}`
    ).join('')}</div>`;
  const prave = () => {
    if (pred) return pred.html();
    if (pre) return prehled();
    if (ces) return `<div class="cjd">${cesta()}</div>`;
    const c = S.volby.find(z => z[0] === d);
    if (c)
      return `<h2>${DOV[d].cs} ${c[1]}: vyber jedno</h2><div class="vb2">${dvojice(d, c[1])
        .map(
          s =>
            `<button class="pp vk ${v === s.id ? 'on' : ''}" data-v="${s.id}">${ic(s.ic)}<h3>${s.cs}</h3><p>${text(s)}</p>${s.m && Object.keys(s.m).length ? `<small>${mody(s.m).replace('=', ' ')}</small>` : ''}${
              s.id === 'mecBourat'
                ? prikladSberu()
                    .map(q => `<small>${q}</small>`)
                    .join('')
                : ''
            }</button>`
        )
        .join(
          ''
        )}</div><button class="bt g" data-x="uc" ${v ? '' : 'disabled '}data-tip="Naučit se|${v ? 'Ta druhá se zavře. Vyměnit je jde jednou za rok.' : 'Nejdřív vyber jednu z těch dvou.'}">Naučit se</button>`;
    return `<h2>${DOV[d].cs}</h2><div class="rad4">${PRAHY.map(
      q =>
        `<div><b class="${S.dov[d] >= q ? 'ok' : ''}">${q}</b>${dvojice(d, q)
          .map(s => {
            const ma = um(s.id),
              ne = !ma && dvojice(d, q).some(z => um(z.id));
            return `<div class="schp ${ma ? 'ma' : ne ? 'ne' : ''}" data-tip="${s.cs}|${text(s)}|${mody(s.m)}|${ma ? 'umíš' : ne ? 'máš už tu druhou' : `na ${q} si vybereš jednu z dvojice`}">${ic(s.ic)}<span><b>${s.cs}</b>${text(s)}</span></div>`;
          })
          .join('')}</div>`
    ).join('')}</div>`;
  };
  const draw = () => {
    // výběr karty nesmí okno odrolovat: co má hráč pod prstem, zůstane pod prstem
    const kde = ['.vyv2', '.pr2', '.le'].map(s => e.querySelector(s)?.scrollTop || 0),
      okno = e.parentElement?.scrollTop || 0;
    e.innerHTML = `<div class="vyv2"><div class="dk le"><div class="hl"><h2>DOVEDNOSTI</h2><em>rostou tím, co děláš</em><button class="bt ${pre ? 'g' : ''}" data-x="pre" data-tip="Co mi to dává|Všechny bonusy postavy na jednom místě: z dovedností, výbavy, povolání i z domů.">${ic('info')}Co mi to dává</button>${muzeOholit() && !['ne', 'strniste'].includes(S.tvar.vousy || 'ne') ? `<button class="bt" data-x="holit" data-tip="Oholit se|Plnovous hřeje, ale plynovka netěsní.|voda=1;času=10 min">${ic('knife')}Oholit</button>` : ''}<button class="bt ${cekaUroven() ? 'g' : ''}" data-x="lvl" ${cekaUroven() ? '' : 'disabled'} data-tip="Úroveň ${S.lvl}|Za úroveň je bod do vlastnosti a jeden zvyk.|zkušenosti=${S.xp} z ${need(S.lvl)}${S.pts ? `;čeká na tebe=${S.pts}` : ''}${S.pasB ? `;body z pasu=${S.pasB}` : ''}">${ic('up')}Úroveň ${S.lvl}</button></div><div class="dvs">${DOVN.map(dov).join('')}</div>
    <div class="vls">${(Object.keys(ATTR) as Attr[])
      .map(
        a =>
          `<div data-tip="${ATTR[a][0]}|${bodNadpis(a)}|${bod(a)
            .map(q => q.join('='))
            .join(
              ';'
            )};${STUPNE.map((q, i) => `na ${q}=${VLASTNOSTI[a][i]}=${S.a[a] >= q ? 1 : 0}`).join(';')}|${stropVl() > STROP_VL ? 'strop padl' : `strop ${STROP_VL}`}">${ic(ATTR[a][1])}<b>${S.a[a]}</b><i>${STUPNE.map(q => `<u class="${S.a[a] >= q ? 'on' : ''}"></u>`).join('')}</i><small>${ATTR[a][0]}</small></div>`
      )
      .join('')}</div><div class="povr">${povaha()}${predelTl(!!pred)}</div></div>
    <div class="dk pr2 ${pred ? 'prdo' : ''}">${prave()}</div>
    <div class="cst2">${CESTY.map(c => {
      const ma = S.cesty.includes(c.id),
        jde = cestaJde(c);
      return `<button class="ces ${ma ? 'on' : jde ? 'jde' : 'dk'} ${c.id === ces ? 'ted' : ''}" data-c="${c.id}" data-tip="${c.cs}|${c.jak}|${c.d.map(k => `${DOV[k].cs}=${Math.floor(S.dov[k])} z 50=${S.dov[k] >= 50 ? 1 : 0}`).join(';')};${mody(c.m)}|${ma ? 'tvoje cesta' : jde ? 'můžeš se po ní vydat' : S.cesty.length >= cestSmi() ? (S.lvl < 20 ? 'druhá cesta je od úrovně 20' : 'víc cest už nejde') : 'stačí jedna z dovedností na 50'}">${ic(c.ic)}<b>${c.cs}</b><small>${c.t}</small></button>`;
    }).join('')}</div></div>`;
    ['.vyv2', '.pr2', '.le'].forEach((s, i) => (e.querySelector(s)!.scrollTop = kde[i]));
    if (e.parentElement) e.parentElement.scrollTop = okno;
  };
  draw();
  e.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    let x = q('[data-d]');
    ev.stopPropagation();
    const co = pred?.klik(q);
    if (co === 'hotovo') {
      pred = plan = null;
      pre = true;
      dohotov();
      dozrajiPlany(U.G as any);
      U.toast('Body přerozdělené', 'check', 2);
      U.G.save();
      U.hud();
      return draw();
    }
    if (co) return draw();
    if (x) {
      d = x.dataset.d as Dov;
      v = ces = '';
      pre = false;
      pred = null;
      audio.sfx('click', { vol: 0.5 });
    } else if ((x = q('[data-v]'))) {
      v = x.dataset.v!;
      audio.sfx('paper');
    } else if ((x = q('[data-c]'))) {
      ces = ces === x.dataset.c ? '' : x.dataset.c!;
      pre = false;
      pred = null;
      audio.sfx('click', { vol: 0.5 });
    } else if ((x = q('[data-x]'))) {
      if (x.disabled) return;
      if (x.dataset.x === 'pred') {
        if (!pred && plan?.o !== otisk()) plan = { p: predelOkno(), o: otisk() };
        pred = pred ? null : plan!.p;
        audio.sfx('paper');
        return draw();
      }
      if (x.dataset.x === 'pre') {
        pre = !pre;
        pred = null;
        audio.sfx('paper');
        return draw();
      }
      if (x.dataset.x === 'lvl') {
        // nová úroveň se nad jiným oknem neotevře, tohle jí napřed uhne
        U.close();
        return void (U.cur !== 'level' && U.level());
      }
      if (x.dataset.x === 'cesta') {
        const c = CESTY.find(k => k.id === ces)!;
        if (!cestaJde(c)) return;
        S.cesty.push(c.id);
        audio.sfx('level_up');
        U.G.save();
        U.close();
        U.banner(c.cs, c.jak);
        return;
      }
      if (x.dataset.x === 'holit') {
        oholit(U.G);
        return draw();
      }
      if (vezmi(v)) {
        audio.sfx('level_up');
        U.toast(SCH[v].cs, SCH[v].ic, 2);
        dozrajiPlany(U.G as any);
        v = '';
        const n = S.volby[0];
        if (n) d = n[0];
        U.G.save();
      }
    } else return;
    draw();
  });
}
export const VYVCSS = `
.vyvw{width:min(1240px,calc(100vw - 40px))}.vyv2{display:grid;grid-template-columns:1fr 452px;grid-template-rows:minmax(0,1fr) auto;gap:12px;max-height:calc(var(--vh)*100 - 64px)}
.vyv2 .le{border-radius:4px;padding:12px;min-height:0;overflow-y:auto;scrollbar-width:thin}.vyv2 .hl{display:flex;align-items:center;gap:14px;margin-bottom:8px;padding-left:10px}.vyv2 h2{font-size:23px;color:var(--t1)}.vyv2 .hl em{font:normal 16px 'PT Mono';color:#b3a67f;margin-right:auto}.vyv2 .hl .bt{min-height:36px}
.dvs{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}.dv{display:grid;grid-template-columns:34px 1fr 36px;gap:12px;align-items:center;min-height:min(60px,8vh);padding:0 12px;border-radius:4px;text-align:left}.dv>svg{font-size:30px;color:var(--zar)}.dv b{font:400 17px 'Russo One';color:var(--t1)}.dv span{font:400 23px 'Russo One';color:var(--t1);text-align:right}.dv:hover{background:#ffffff0d}.dv.ted{background:linear-gradient(90deg,#4a3413,#4a341322);box-shadow:inset 0 0 0 1px #a8762c,inset 3px 0 0 var(--zar)}.dr{position:relative;height:6px;background:#0008;margin:8px 8px 3px 0;box-shadow:0 0 0 1px var(--l3)}.dr i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8a5a1c,#ffb35a)}.dr u{position:absolute;top:-4px;width:13px;height:13px;margin-left:-7px;transform:rotate(45deg);background:var(--p2);box-shadow:0 0 0 1.5px #221d14}.dr u.ma{background:#ffcf7a;box-shadow:0 0 8px #ffb35a}.dr u.vol{background:var(--p4);box-shadow:0 0 0 2px #ff8a5a,0 0 18px 5px #ff8a5a99;animation:pul 1s infinite}
.vls{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:10px}.vls>div{display:grid;grid-template-columns:auto auto 1fr;gap:0 7px;align-items:center;padding:7px 9px;border-radius:4px;box-shadow:inset 0 0 0 1px #7a653688}.vls svg{font-size:21px;color:var(--zar)}.vls b{font:400 19px 'Russo One';color:var(--t1)}.vls i{display:flex;gap:3px;justify-content:flex-end}.vls u{width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1px #221d14}.vls u.on{background:var(--zar);box-shadow:0 0 6px #ffb45488}.vls small{grid-column:1/4;font:14px 'PT Sans Narrow';color:var(--t3)}
.povr{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;margin-top:10px}.povr .bt{min-height:36px;white-space:nowrap}.povst{display:flex;flex-wrap:wrap;gap:6px}.povst span{display:flex;gap:7px;align-items:center;padding:6px 10px;border-radius:4px;box-shadow:inset 0 0 0 1px #7a653688;font:16px 'PT Sans Narrow';color:var(--t1)}.povst svg{font-size:19px;color:var(--zar)}.povst .zl{color:var(--t2)}.povst .zl svg{color:var(--zle)}
.vyv2 .pr2{border-radius:4px;padding:14px;display:flex;flex-direction:column;gap:10px;min-height:0;overflow-y:auto;scrollbar-width:thin}.vb2{display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1}.vk{border-radius:4px;padding:18px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;min-height:270px}.vk svg{font-size:88px;color:var(--zar)}.vk h3{font-size:21px;color:var(--t1)}.vk p{margin:0;font:17px/1.25 'PT Mono';color:var(--t2)}.vk small{font:15px 'Russo One';color:var(--dobre)}.vk:hover{filter:brightness(1.08)}.vk.on{box-shadow:0 0 0 3px #ffcf7a,0 0 26px #ffb35a88}
.rad4{display:grid;gap:7px}.rad4>div{display:grid;grid-template-columns:40px minmax(0,1fr) minmax(0,1fr);gap:7px;align-items:stretch}.rad4>div>b{font:400 18px 'Russo One';color:var(--t3);align-self:center;text-align:center}.rad4>div>b.ok{color:var(--zar2)}.schp{display:flex;gap:8px;align-items:center;padding:7px 8px;border-radius:4px;box-shadow:inset 0 0 0 1px var(--l3);font:14px/1.1 'PT Sans Narrow';color:#b3a67f;min-height:76px}.schp svg{font-size:28px;color:var(--t3)}.schp b{display:block;font:400 14px/1.1 'Russo One';color:var(--t2);margin-bottom:2px}.schp.ma{background:var(--onb);box-shadow:var(--ons)}.schp.ma svg{color:var(--zar)}.schp.ma b{color:var(--zar2)}.schp.ne{opacity:.36}
.cjd{display:flex;flex-direction:column;gap:12px;flex:1}.cjd h2 svg{font-size:30px;color:var(--zar);display:inline-block;vertical-align:-5px;margin-right:10px}.cjd p{margin:0;font:18px/1.35 'PT Mono';color:var(--t1)}.cjd small{font:15px 'PT Mono';color:var(--t3)}.cjd .bt{margin-top:auto}.rdk>div{display:flex;justify-content:space-between;gap:12px;padding:5px 0;border-bottom:1px solid #7a653655;font:17px 'PT Sans Narrow';color:var(--t2)}.rdk b{font:400 16px 'Russo One';color:var(--t1)}.rdk .ok b{color:var(--dobre)}.rdk .zl b{color:var(--zle)}.ces.ted{box-shadow:0 0 0 2px #ffcf7a}
.pre2{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,166px),1fr));gap:0 16px;align-content:start}.pre2 h3{grid-column:1/-1;display:flex;gap:8px;align-items:center;margin:9px 0 3px;font:400 16px 'Russo One';letter-spacing:.05em;color:var(--t2)}.pre2 h3:first-child{margin-top:0}.pre2 h3 svg{font-size:20px;color:var(--zar)}.pre2 div{display:flex;justify-content:space-between;gap:8px;align-items:baseline;padding:4px 2px;border-bottom:1px solid #7a653655;font:15px 'PT Mono';color:var(--t2)}.pre2 b{font:400 16px 'Russo One';color:var(--t1);white-space:nowrap}
.cst2{grid-column:1/3;display:grid;grid-template-columns:repeat(7,1fr);gap:8px}.ces{border-radius:4px;padding:10px 8px 9px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;color:var(--t3)}.ces svg{font-size:36px;color:var(--t3)}.ces b{font:400 16px 'Russo One';letter-spacing:.06em;color:var(--t2)}.ces small{font:15px/1.1 'PT Sans Narrow'}.ces.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.ces.on b{color:var(--t1)}.ces.on svg{color:var(--zar)}.ces.jde{background:linear-gradient(#7d5719,#4d330d);color:var(--t1);animation:pul 1.4s infinite}.ces.jde b,.ces.jde svg{color:var(--t0)}
@media(max-width:480px){.ces b{font-size:13.5px;letter-spacing:0}.povr{flex-wrap:wrap}.rad4>div{grid-template-columns:28px minmax(0,1fr) minmax(0,1fr);gap:6px}.schp{flex-direction:column;align-items:flex-start;gap:4px}}@media(max-width:900px){.vyv2{grid-template-columns:1fr;grid-template-rows:none;overflow:hidden auto}.vyv2 .le{overflow:visible}.vyv2 .hl{flex-wrap:wrap;gap:6px 10px}.vyv2 .hl em{flex-basis:100%}.dvs{grid-template-columns:1fr}.cst2{grid-column:1;grid-template-columns:repeat(3,minmax(0,1fr))}.cst2 .ces{min-width:0;padding-left:4px;padding-right:4px}.vyv2 .pr2{padding-left:10px;padding-right:10px}.vls{grid-template-columns:repeat(3,1fr)}.vyv2>*{min-width:0}.vyv2 .pr2{overflow:visible}.vyv2 .pr2:has(.vb2){order:-1}.vb2{grid-template-columns:1fr}.vk{display:grid;grid-template-columns:56px 1fr;gap:4px 14px;min-height:0;padding:12px;text-align:left}.vk svg{font-size:48px;grid-row:1/7}}
`;
