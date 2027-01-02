// Velká vánice: pruh nahoře, okno s domem ve sněhu a přehledem zásob, zasypané dveře.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { S, has, it } from '../core/state';
import { hash, rng } from '../core/rng';
import { audio } from '../audio/audio';
import * as V from '../game/vanice';
import { domov, jeDomov } from '../game/svet';
import { naVlaku } from '../game/souprava';
import { prace } from './zastavka';
import { el, ic, trvaR } from './kit';
import { T } from './rozhovor';
import { trva } from './cas';

const doba = (h: number) => (h >= 30 ? V.dny(h / 24) : trva(Math.max(0.5, Math.round(h * 2) / 2)));
/** Dům ve vánici: okna podle toho, kolik lidí v něm žije, závěj podle toho, jak dlouho sněží. */
function obraz(): string {
  const v = S.van!,
    zuri = V.zuri(v.kr),
    k = zuri ? Math.min(1, 0.25 + (S.t - v.od) / (v.do - v.od)) : 0.12,
    c = S.cities[domov()],
    r = rng(hash('van' + v.od)),
    lidi = (c?.lidi || 0) + (c?.crew.length || 0) + 1,
    W = 620,
    H = 170,
    X0 = 236,
    F = 5,
    N = 9,
    okna: string[] = [],
    S0 = new Set<number>();
  for (let i = 0; i < Math.min(F * N, Math.ceil(lidi / 2.2)); i++)
    S0.add([13, 22, 14, 31, 23, 4, 40, 12, 32, 21, 5, 30, 24, 41, 15, 33, 6, 20, 39, 3][i] ?? r.int(0, F * N - 1));
  for (let f = 0; f < F; f++)
    for (let n = 0; n < N; n++) {
      const sv = S0.has(f * N + n);
      okna.push(
        `<rect x="${X0 + 9 + n * 17}" y="${44 + f * 19}" width="10" height="11" fill="${sv ? '#ffbf62' : '#0d141b'}" ${sv ? 'class="vno1"' : ''} style="animation-delay:-${(n * 1.7 + f * 2.3).toFixed(1)}s"/>`
      );
    }
  const vlna = (y: number, a: number, s: number) => {
      let d = `M0 ${H}L0 ${y}`;
      for (let x = 0; x <= W; x += 20) d += `L${x} ${(y - a * (0.6 * Math.sin(x / 71 + s) + 0.4 * Math.sin(x / 29 + s * 2.3))).toFixed(1)}`;
      return d + `L${W} ${H}Z`;
    },
    vlocky = Array.from({ length: zuri ? 70 : 26 }, () => {
      const z = r.f(0.5, 1.6);
      return `<i style="left:${r.f(-10, 100).toFixed(1)}%;top:${r.f(-10, 96).toFixed(1)}%;width:${(z * (zuri ? 9 : 2)).toFixed(1)}px;height:${(z * 1.5).toFixed(1)}px;animation-duration:${(r.f(0.7, 1.5) / (zuri ? 1 : 0.25)).toFixed(2)}s;animation-delay:-${r.f(0, 3).toFixed(2)}s"></i>`;
    }).join('');
  return `<div class="vnob ${zuri ? 'z' : ''}"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="vng" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${zuri ? '#1a2530' : '#0f1a2b'}"/><stop offset="1" stop-color="${zuri ? '#5b6f80' : '#3f5468'}"/></linearGradient><radialGradient id="vns"><stop offset="0" stop-color="#ffb14e" stop-opacity=".5"/><stop offset="1" stop-color="#ffb14e" stop-opacity="0"/></radialGradient></defs>
<rect width="${W}" height="${H}" fill="url(#vng)"/>
<g fill="#16202a" opacity=".55"><rect x="60" y="66" width="70" height="90"/><rect x="470" y="54" width="96" height="100"/><rect x="146" y="88" width="44" height="60"/></g>
<path d="${vlna(136, 7, 1.2)}" fill="#6f8496" opacity=".6"/>
<g><rect x="${X0}" y="36" width="162" height="116" fill="#2a3138"/><rect x="${X0 - 3}" y="32" width="168" height="6" fill="#39424a"/><rect x="${X0 + 34}" y="16" width="8" height="18" fill="#39424a"/><path class="k" d="M${X0 + 38} 15c14-10 34-3 52-12s40 0 66-10" stroke="#a9b4bb" stroke-width="7" stroke-linecap="round" fill="none" opacity=".4"/>
<ellipse cx="${X0 + 82}" cy="96" rx="150" ry="70" fill="url(#vns)"/>${okna.join('')}<path d="M${X0 - 5} 33q42 -${3 + 9 * k} 84 -2t88 0v4h-172z" fill="#dbe5ee"/></g>
<path d="${vlna(152 - 30 * k, 9 + 6 * k, 3.4)}" fill="#b9c9d7"/><path d="${vlna(162 - 16 * k, 8, 0.4)}" fill="#dfe8f0"/></svg>${vlocky}</div>`;
}
export function vanOkno(ui: Ui) {
  const G = ui.G as unknown as Hra;
  if (!S.van) return;
  audio.sfx('open');
  const e = ui.win('vanice', '<div class="vnk"></div>').firstElementChild as HTMLElement,
    kresli = () => {
      const v = S.van;
      if (!v) return void ui.close();
      const zuri = V.zuri(v.kr),
        doma = jeDomov(G.c),
        R = V.priprava(),
        h = V.zbyvaH(),
        dni = (v.do - Math.max(S.t, v.od)) / 1440;
      e.innerHTML = `${obraz()}<div class="vnh"><h2>${zuri ? 'VELKÁ VÁNICE' : 'BLÍŽÍ SE VÁNICE'}</h2><span>${zuri ? 'potrvá ještě' : 'začne za'} <b>${doba(h)}</b></span></div>
<div class="vnz">${R.map(q => {
        const p = q.treba ? Math.min(1, q.ma / q.treba) : 1,
          st = p >= 1 ? 'ok' : p > 0.6 ? 'st' : 'zl',
          cs = q.k === 'jidlo' ? 'Jídlo' : 'Topivo';
        return `<div class="${st}" ${T(
          cs,
          q.k === 'jidlo'
            ? 'Kolik jídel je doma a kolik jich všichni za vánici snědí. Lidé berou o půlnoci na celý den, jen ze skladu, a poslední porce nechají tobě.'
            : 'Uhlí a dřevo přepočtené na uhlí. Ve vánici se topí víc. Lidé berou o půlnoci na celý den a jen ze skladu.',
          [
            ['vystačí', q.ma],
            ['na celou dobu', q.treba, p >= 1 ? 1 : -1]
          ] as any
        )}>${ic(q.k === 'jidlo' ? 'food' : 'fire')}<div><b>${cs}</b><em>${q.dni > 30 ? 'dost' : q.dni * 24 < 0.25 ? 'došlo' : 'na ' + (q.dni < 1 ? trva(Math.max(0.5, Math.round(q.dni * 48) / 2)) : V.dny(q.dni))}</em><u><i style="width:${(p * 100).toFixed(0)}%"></i></u><small>${p >= 1 ? 'Vystačí' : q.batoh ? 'Dej to z batohu do skladu' : `Chybí ${q.treba - q.ma}× ${q.k === 'jidlo' ? 'jídlo' : 'uhlí'}${dni < 0.25 ? '' : ', na ' + V.dny(dni)}`}</small></div></div>`;
      }).join('')}</div>
<div class="vnu">${(Object.keys(V.UKONY) as V.Ukon[])
        .map(k => {
          const u = V.UKONY[k],
            hot = V.maU(k, domov()),
            ch = V.chybiU(k);
          return `<div class="${hot ? 'ok' : ''}">${ic(hot ? 'check' : u.ic)}<div><b>${u.cs}</b><small>${u.t}</small></div>${
            hot
              ? '<span>hotovo</span>'
              : `<button class="bt mal ${ch.length ? '' : 'g'}" data-u="${k}" ${ch.length || !doma ? 'disabled' : ''} ${T(u.cs, doma ? '' : 'Jde to jen doma.', [...u.da.map(([i, n]) => [it(i).cs, `${has(S.inv, i) + has(S.store, i)} / ${n}`, ch.some(c => c[0] === i) ? -1 : 1]), trvaR(u.min)] as any)}>${u.da.map(([i, n]) => `${n}× ${it(i).cs.toLowerCase()}`).join(', ')}</button>`
          }</div>`;
        })
        .join('')}</div>
<p>${zuri ? (doma ? 'Ven to nemá smysl. Lidé čekají s tebou.' : 'Doma čekají bez tebe.') : 'Nanos domů jídlo a topivo. Pak nikdo nevyjde a nikdo nepřijde.'}</p>
<div class="vnb">${zuri && G.isHome() ? `<button class="bt" data-spat>${ic('moon')}Čas a spánek</button><button class="bt g" data-prec ${T('Přečkat', 'Čas uběhne, dokud se něco nestane. Nejvýš osm hodin.')}>${ic('clock')}Přečkat</button>` : ''}</div>`;
    };
  kresli();
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button');
    if (!b || b.disabled) return;
    ev.stopPropagation();
    if (b.dataset.u) {
      const k = b.dataset.u as V.Ukon;
      if (!V.udelejU(G, k)) return;
      audio.sfx(k === 'lano' ? 'satek' : 'paper');
      ui.toast(k === 'lano' ? 'Lano je natažené, u kolíků svítí lucerny' : 'Okna už netáhnou', V.UKONY[k].ic, 1);
      if (k === 'lano') G.obnovVen();
      return kresli();
    }
    ui.close();
    if (b.dataset.spat != null) return ui.cmd('cas');
    void preckej(ui);
  });
}
/** Čas uteče k dalšímu dílu: zhasne se, venku to hučí, a pak je vidět, co to stálo. */
export async function preckej(ui: Ui) {
  const G = ui.G as unknown as Hra;
  if (G.mode !== 'volno' || G.lock || !G.isHome() || !V.zuri()) return;
  const t0 = S.t,
    p0 = V.zasobyDomu();
  G.lock = true;
  audio.sfx('wind', { vol: 0.9 });
  await G.dim(1, 700);
  G.lock = false;
  const proc = await V.precka(G);
  G.save();
  await G.dim(0, 700);
  // zásoby se počítají, i když vánice mezitím přešla
  const p1 = V.zasobyDomu(),
    d = (S.t - t0) / 60,
    ub = (['jidlo', 'teplo'] as const).map(k => [k, p0[k] - p1[k]] as const).filter(x => x[1] > 0);
  if (d > 0.2)
    ui.toast(
      `Uběhlo ${trva(Math.round(d * 2) / 2 || 0.5)}${ub.length ? ': −' + ub.map(([k, n]) => `${n} ${k === 'jidlo' ? 'jídlo' : 'uhlí'}`).join(', −') : ''}${proc ? '. ' + proc[0].toUpperCase() + proc.slice(1) : ''}`,
      'clock'
    );
  if (proc) audio.sfx('step_floor');
}
/** Dveře pod sněhem: než se jde ven, musí se odházet. Vrátí true, když se teď ven nejde. */
export function zasypaneDvere(ui: Ui, pak: () => void): boolean {
  const G = ui.G as unknown as Hra;
  if (!V.zasypane(G)) return false;
  const m = V.odhazetMin(),
    e = ui.win(
      'dvere_snih',
      `<div class="vnd">${ic('door')}<h2>Dveře jsou zasypané</h2><p>${m < 60 ? 'S lopatou je odházíš.' : 'Rukama to půjde pomalu. Lopata by pomohla.'}${V.maU('lano', G.c.id) ? ' Venku je natažené lano.' : ' Venku není vidět na krok.'}</p><div class="vnb"><button class="bt" data-ne>Zůstat</button><button class="bt g" data-jo>${ic('lopata')}Odházet, ${trva(m / 60)}</button></div></div>`
    );
  e.querySelector('[data-ne]')!.addEventListener('click', () => ui.close());
  e.querySelector('[data-jo]')!.addEventListener('click', async ev => {
    ev.stopPropagation();
    ui.close();
    if (!(await prace(ui, 2400, 'Odhazuju sníh', 'step_floor', m))) return;
    V.odhazej();
    G.obnovVen();
    pak();
  });
  return true;
}
let P: HTMLElement | null = null,
  klic = '';
/** Pruh nahoře: za jak dlouho přijde, nebo jak dlouho ještě potrvá. */
export function pruhVanice(ui: Ui) {
  const v = S.van,
    G = ui.G as unknown as Hra;
  if (!v || naVlaku() || G.mode === 'konec' || ui.st.on || (V.zuri(v.kr) && !V.zuri())) {
    if (P) (P.remove(), (P = null), (klic = ''));
    return;
  }
  const zuri = V.zuri(),
    k = zuri ? (S.t - v.od) / (v.do - v.od) : 0,
    zle = V.priprava().some(q => q.ma < q.treba),
    doma = zuri && G.isHome(),
    kl = [zuri, Math.round(k * 100), Math.ceil(V.zbyvaH()), zle, doma].join();
  if (kl === klic && P?.isConnected) return;
  klic = kl;
  if (!P?.isConnected) {
    P = el('<div id="vanp" class="pl"></div>');
    document.getElementById('hud')?.after(P);
    P.addEventListener('click', ev => {
      ev.stopPropagation();
      if (G.lock || G.mode !== 'volno') return;
      if ((ev.target as HTMLElement).closest('[data-prec]')) return void preckej(ui);
      ui.cur === 'vanice' ? ui.close() : vanOkno(ui);
    });
  }
  P.className = 'pl' + (zuri ? ' z' : '');
  P.innerHTML = `${ic('snow')}<b>${zuri ? 'Velká vánice' : 'Vánice za'}</b>${zuri ? `<span class="pr"><i style="width:${(k * 100).toFixed(0)}%"></i></span>` : ''}<span>${zuri ? 'ještě ' : ''}${doba(V.zbyvaH())}</span><button ${T('Vánice', 'Zásoby doma a co se dá ještě udělat.')} class="${zle ? 'zl' : ''}">${ic(zle ? 'threat' : 'check')}Zásoby</button>${doma ? `<button class="g" data-prec ${T('Přečkat', 'Čas uběhne, dokud se něco nestane. Nejvýš osm hodin.')}>Přečkat</button>` : ''}`;
}
export const VANCSS = `
#vanp{position:absolute;left:50%;top:calc(12px + var(--st));transform:translateX(-50%);z-index:9;display:flex;align-items:center;gap:11px;padding:8px 10px 8px 14px;border-radius:4px;font:16px 'PT Mono';color:var(--t1);white-space:nowrap;pointer-events:auto;cursor:pointer}
#vanp>.i{font-size:20px;color:#a9c8df}#vanp.z{box-shadow:inset 0 0 0 1px #a9c8df55,0 0 34px #7fa8c444}#vanp.z>.i{animation:vnt 5s linear infinite}@keyframes vnt{to{transform:rotate(360deg)}}
#vanp b{font:400 17px 'Russo One'}#vanp .pr{position:relative;width:120px;height:6px;border-radius:3px;background:#0009;overflow:hidden}#vanp .pr i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,#5f86a3,#dcebf6)}
#vanp button{display:flex;gap:6px;align-items:center;height:32px;padding:0 11px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One';cursor:pointer}#vanp button .i{color:var(--dobre)}#vanp button.zl .i{color:var(--zle)}#vanp button.g{background:var(--zar);color:#1a140a;box-shadow:none}#vanp button:hover{filter:brightness(1.2)}
.boj #vanp,.kino #vanp,.scena #vanp{display:none}
.vnk{width:min(620px,calc(var(--vw)*92));max-height:calc(var(--vh)*100 - 42px);overflow:auto;display:grid;gap:13px}.vnk p{margin:0;font:18px/1.25 'PT Sans Narrow';color:var(--t2)}
.vnob{position:relative;height:170px;border-radius:4px;overflow:hidden;background:#0f1a2b}.vnob svg{position:absolute;inset:0;width:100%;height:100%}.vnob:after{content:'';position:absolute;inset:0;background:radial-gradient(120% 100% at 50% 60%,transparent 45%,#070b10cc)}
.vnob>i{position:absolute;border-radius:3px;background:#eef5fb;opacity:.75;animation:vnl 2s linear infinite}.vnob.z>i{transform:rotate(14deg)}@keyframes vnl{from{translate:-90px -26px}to{translate:220px 62px}}
.vnob .vno1{animation:vno 6s ease-in-out infinite}@keyframes vno{0%,100%{opacity:1}43%{opacity:.86}47%{opacity:.62}52%{opacity:.94}}.vnob .k{stroke-dasharray:26 9;animation:vnk 2.4s linear infinite}@keyframes vnk{to{stroke-dashoffset:-70}}
.vnh{display:flex;align-items:baseline;gap:14px}.vnh h2{margin:0}.vnh span{margin-left:auto;font:17px 'PT Mono';color:var(--t2)}.vnh b{color:#cfe2f0;font:400 21px 'Russo One'}
.vnz{display:grid;grid-template-columns:1fr 1fr;gap:10px}.vnz>div{display:flex;gap:12px;align-items:center;padding:11px 13px;border-radius:4px;background:#14130e99;box-shadow:inset 0 0 0 1px var(--l1)}.vnz .i{font-size:27px;color:var(--c)}.vnz>div>div{flex:1;display:grid;grid-template-columns:1fr auto;gap:3px 8px}.vnz b{font:400 17px 'Russo One'}.vnz em{font:16px 'PT Mono';font-style:normal;color:var(--c)}.vnz u{grid-column:1/3;height:7px;border-radius:4px;background:#0009;overflow:hidden}.vnz u i{display:block;height:100%;background:var(--c);border-radius:4px}.vnz small{grid-column:1/3;font:16px 'PT Sans Narrow';color:var(--t2)}
.vnz .ok{--c:var(--dobre)}.vnz .st{--c:var(--zar)}.vnz .zl{--c:var(--zle)}
.vnu{display:grid;gap:7px}.vnu>div{display:flex;gap:12px;align-items:center;padding:8px 10px 8px 13px;border-radius:4px;background:#14130e66}.vnu .i{font-size:22px;color:var(--t2)}.vnu .ok .i,.vnu .ok span{color:var(--dobre)}.vnu>div>div{flex:1;min-width:0}.vnu b{display:block;font:400 16px 'Russo One'}.vnu small{font:16px/1.15 'PT Sans Narrow';color:var(--t2)}.vnu span{font:15px 'PT Mono'}
.vnb{display:flex;gap:9px;justify-content:flex-end}.vnb:empty{display:none}
.vnd{width:min(420px,calc(var(--vw)*88));display:grid;gap:12px;justify-items:center;text-align:center}.vnd>.i{font-size:54px;color:#cfe0ec}.vnd h2,.vnd p{margin:0}.vnd p{font:18px/1.3 'PT Sans Narrow';color:var(--t2)}
@media(max-width:1000px){#vanp{top:calc(70px + var(--st));gap:7px;padding:5px 7px 5px 10px;font-size:14px}#vanp b{font-size:15px}#vanp .pr{width:56px}}@media(max-width:480px){.vnu>div{flex-wrap:wrap}.vnu>div>div{flex:1 0 70%}}@media(max-width:600px){#vanp{left:8px;right:8px;top:auto;bottom:calc(152px + var(--sb));transform:none;justify-content:center;flex-wrap:wrap}.vnz{grid-template-columns:1fr}.vnob{height:128px}}
`;
