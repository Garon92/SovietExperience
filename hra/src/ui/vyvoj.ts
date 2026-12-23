// Okno vývoje: dvanáct dovedností, výběr jedné ze dvou schopností a šest cest.
import { oholit, muzeOholit } from '../game/tvar';
import type { Panels } from './panels';
import { ic } from './kit';
import { audio } from '../audio/audio';
import { S, um } from '../core/state';
import { CESTY, DOV, Dov, DOVN, dvojice, PRAHY, SCH } from '../data/postava';
import { cestaJde, cestSmi, vezmi } from '../game/vyvoj';
import { mody } from './pas';
import { ATTR, Attr } from '../data/rules';
import { VLASTNOSTI, STUPNE } from '../data/postava';
import { need } from '../core/state';
export function vyvojOkno(U: Panels) {
  const e = U.win('vyvoj', '', { cls: 'vyvw' });
  let d: Dov = S.volby[0]?.[0] || DOVN.reduce((a, b) => (S.dov[b] > S.dov[a] ? b : a)),
    v = '';
  const dov = (k: Dov) => {
    const x = S.dov[k],
      D = DOV[k];
    return `<button class="dv ${k === d ? 'ted' : ''}" data-d="${k}" data-tip="${D.cs}|Roste: ${D.jak}.|${mody(Object.fromEntries(Object.entries(D.m).map(([m, q]) => [m, Math.round(q! * x)])))};do dalšího bodu=${Math.round((1 - (x % 1)) * 100)} %">${ic(D.ic)}<div><b>${D.cs}</b><div class="dr"><i style="width:${x}%"></i>${PRAHY.map(q => `<u class="${dvojice(k, q).some(s => um(s.id)) ? 'ma' : S.volby.some(z => z[0] === k && z[1] === q) ? 'vol' : ''}" style="left:${q}%"></u>`).join('')}</div></div><span>${Math.floor(x)}</span></button>`;
  };
  const prave = () => {
    const c = S.volby.find(z => z[0] === d);
    if (c)
      return `<h2>${DOV[d].cs} ${c[1]}: vyber jedno</h2><div class="vb2">${dvojice(d, c[1])
        .map(
          s =>
            `<button class="pp vk ${v === s.id ? 'on' : ''}" data-v="${s.id}">${ic(s.ic)}<h3>${s.cs}</h3><p>${s.t}</p>${s.m && Object.keys(s.m).length ? `<small>${mody(s.m).replace('=', ' ')}</small>` : ''}</button>`
        )
        .join('')}</div><button class="bt r" data-x="uc" ${v ? '' : 'disabled'}>Naučit se</button>`;
    return `<h2>${DOV[d].cs}</h2><div class="rad4">${PRAHY.map(
      q =>
        `<div><b class="${S.dov[d] >= q ? 'ok' : ''}">${q}</b>${dvojice(d, q)
          .map(s => {
            const ma = um(s.id),
              ne = !ma && dvojice(d, q).some(z => um(z.id));
            return `<div class="sch ${ma ? 'ma' : ne ? 'ne' : ''}" data-tip="${s.cs}|${s.t}|${mody(s.m)}|${ma ? 'umíš' : ne ? 'máš už tu druhou' : `na ${q} si vybereš jednu z dvojice`}">${ic(s.ic)}<span><b>${s.cs}</b>${s.t}</span></div>`;
          })
          .join('')}</div>`
    ).join('')}</div>`;
  };
  const draw = () => {
    e.innerHTML = `<div class="vyv2"><div class="dk le"><div class="hl"><h2>Dovednosti</h2><em>rostou tím, co děláš</em>${muzeOholit() && !['ne', 'strniste'].includes(S.tvar.vousy || 'ne') ? `<button class="bt" data-x="holit" data-tip="Oholit se|Plnovous hřeje, ale plynovka netěsní.|voda=1;času=10 min">${ic('knife')}Oholit</button>` : ''}<button class="bt ${S.pts ? 'g' : ''}" data-x="lvl" ${S.pts ? '' : 'disabled'} data-tip="Úroveň ${S.lvl}|Za úroveň je bod do vlastnosti a jeden zvyk.|zkušenosti=${S.xp} z ${need(S.lvl)};čeká na tebe=${S.pts}">${ic('up')}Úroveň ${S.lvl}</button></div><div class="dvs">${DOVN.map(dov).join('')}</div>
    <div class="vls">${(Object.keys(ATTR) as Attr[]).map(a => `<div data-tip="${ATTR[a][0]}|${ATTR[a][2]}|${STUPNE.map((q, i) => `na ${q}=${VLASTNOSTI[a][i]}=${S.a[a] >= q ? 1 : 0}`).join(';')}">${ic(ATTR[a][1])}<b>${S.a[a]}</b><i>${STUPNE.map(q => `<u class="${S.a[a] >= q ? 'on' : ''}"></u>`).join('')}</i><small>${ATTR[a][0]}</small></div>`).join('')}</div></div>
    <div class="dk pr2">${prave()}</div>
    <div class="cst2">${CESTY.map(c => {
      const ma = S.cesty.includes(c.id),
        jde = cestaJde(c);
      return `<button class="ce ${ma ? 'on' : jde ? 'jde' : 'dk'}" data-c="${c.id}" data-tip="${c.cs}|${c.jak}|${c.d.map(k => `${DOV[k].cs}=${Math.floor(S.dov[k])} z 50=${S.dov[k] >= 50 ? 1 : 0}`).join(';')};${mody(c.m)}|${ma ? 'tvoje cesta' : jde ? 'klepni a vydej se po ní' : S.cesty.length >= cestSmi() ? (S.lvl < 20 ? 'druhá cesta je od úrovně 20' : 'víc cest už nejde') : 'stačí jedna z dovedností na 50'}">${ic(c.ic)}<b>${c.cs}</b><small>${c.t}</small></button>`;
    }).join('')}</div></div>`;
  };
  draw();
  e.addEventListener('click', ev => {
    const q = (s: string) => (ev.target as HTMLElement).closest(s) as HTMLButtonElement | null;
    let x = q('[data-d]');
    ev.stopPropagation();
    if (x) {
      d = x.dataset.d as Dov;
      v = '';
      audio.sfx('click', { vol: 0.5 });
    } else if ((x = q('[data-v]'))) {
      v = x.dataset.v!;
      audio.sfx('paper');
    } else if ((x = q('[data-c]'))) {
      const c = CESTY.find(k => k.id === x!.dataset.c)!;
      if (!cestaJde(c)) return;
      S.cesty.push(c.id);
      audio.sfx('level_up');
      U.G.save();
      U.close();
      U.banner(c.cs, c.jak);
      return;
    } else if ((x = q('[data-x]'))) {
      if (x.disabled) return;
      if (x.dataset.x === 'lvl') return U.level();
      if (x.dataset.x === 'holit') {
        oholit(U.G);
        return draw();
      }
      if (vezmi(v)) {
        audio.sfx('level_up');
        U.toast(SCH[v].cs, SCH[v].ic, 2);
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
.vyvw{width:min(1240px,calc(100vw - 40px))}.vyv2{display:grid;grid-template-columns:1fr 452px;grid-template-rows:auto auto;gap:12px;max-height:calc(100vh - 90px)}
.vyv2 .le{border-radius:4px;padding:12px}.vyv2 .hl{display:flex;align-items:center;gap:14px;margin-bottom:8px;padding-left:10px}.vyv2 h2{font-size:23px;color:#f1e2b0}.vyv2 .hl em{font:normal 16px 'PT Mono';color:#b3a67f;margin-right:auto}.vyv2 .hl .bt{min-height:36px}
.dvs{display:grid;grid-template-columns:1fr 1fr;gap:4px 10px}.dv{display:grid;grid-template-columns:34px 1fr 36px;gap:12px;align-items:center;min-height:min(60px,8vh);padding:0 12px;border-radius:4px;text-align:left}.dv>svg{font-size:30px;color:#d9b45a}.dv b{font:400 17px 'Russo One';color:#e6d9ae}.dv span{font:400 23px 'Russo One';color:#f1e2b0;text-align:right}.dv:hover{background:#ffffff0d}.dv.ted{background:linear-gradient(90deg,#7c2a22aa,#7c2a2222);box-shadow:inset 0 0 0 1px #c9604a}.dr{position:relative;height:6px;background:#0008;margin:8px 8px 3px 0;box-shadow:0 0 0 1px #5d6552}.dr i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8a5a1c,#ffb35a)}.dr u{position:absolute;top:-4px;width:13px;height:13px;margin-left:-7px;transform:rotate(45deg);background:#1c1f1a;box-shadow:0 0 0 1.5px #8b825f}.dr u.ma{background:#ffcf7a;box-shadow:0 0 8px #ffb35a}.dr u.vol{background:#fff3d0;box-shadow:0 0 0 2px #ff8a5a,0 0 18px 5px #ff8a5a99;animation:pul 1s infinite}
.vls{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:10px}.vls>div{display:grid;grid-template-columns:auto auto 1fr;gap:0 7px;align-items:center;padding:7px 9px;border-radius:4px;box-shadow:inset 0 0 0 1px #5d655288}.vls svg{font-size:21px;color:#d9b45a}.vls b{font:400 19px 'Russo One';color:#f1e2b0}.vls i{display:flex;gap:3px;justify-content:flex-end}.vls u{width:8px;height:8px;border-radius:50%;box-shadow:0 0 0 1px #8b825f}.vls u.on{background:#a9d06a}.vls small{grid-column:1/4;font:14px 'PT Sans Narrow';color:#a59a78}
.vyv2 .pr2{border-radius:4px;padding:14px;display:flex;flex-direction:column;gap:10px;min-height:0;overflow-y:auto;scrollbar-width:thin}.vb2{display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1}.vk{border-radius:4px;padding:18px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:12px;min-height:270px}.vk svg{font-size:88px;color:#6b2418}.vk h3{font-size:21px;color:#2a1c0a}.vk p{margin:0;font:17px/1.25 'PT Mono';color:#4a3516}.vk small{font:15px 'Russo One';color:#3f6a14}.vk:hover{filter:brightness(1.08)}.vk.on{box-shadow:0 0 0 3px #ffcf7a,0 0 26px #ffb35a88}
.rad4{display:grid;gap:7px}.rad4>div{display:grid;grid-template-columns:40px 1fr 1fr;gap:7px;align-items:stretch}.rad4>div>b{font:400 18px 'Russo One';color:#7d755c;align-self:center;text-align:center}.rad4>div>b.ok{color:#ffcf7a}.sch{display:flex;gap:8px;align-items:center;padding:7px 8px;border-radius:4px;box-shadow:inset 0 0 0 1px #5d6552;font:14px/1.1 'PT Sans Narrow';color:#b3a67f;min-height:76px}.sch svg{font-size:28px;color:#8b825f}.sch b{display:block;font:400 14px/1.1 'Russo One';color:#d8cda6;margin-bottom:2px}.sch.ma{background:linear-gradient(#4c642688,#33431a88);box-shadow:inset 0 0 0 1.5px #a9d06a}.sch.ma svg{color:#cfe88a}.sch.ne{opacity:.36}
.cst2{grid-column:1/3;display:grid;grid-template-columns:repeat(6,1fr);gap:9px}.ce{border-radius:4px;padding:10px 8px 9px;display:flex;flex-direction:column;align-items:center;gap:4px;text-align:center;color:#a59a78}.ce svg{font-size:36px;color:#8b825f}.ce b{font:400 16px 'Russo One';letter-spacing:.06em;color:#c9bd92}.ce small{font:15px/1.1 'PT Sans Narrow'}.ce.on{background:linear-gradient(#c9ae5a,#8e7430);color:#3a2a08}.ce.on b{color:#1f1504}.ce.on svg{color:#3a1a10}.ce.jde{background:linear-gradient(#53682c,#33431a);color:#e6efc4;animation:pul 1.4s infinite}.ce.jde b,.ce.jde svg{color:#fff}
@media(max-width:900px){.vyv2{grid-template-columns:1fr;overflow-y:auto}.dvs{grid-template-columns:1fr}.cst2{grid-column:1;grid-template-columns:repeat(3,1fr)}.vls{grid-template-columns:repeat(3,1fr)}}
`;
