// Přehled dvora: kolik se čeho vyrobí a spotřebuje za minutu, co brzdí, proud a kouř, plánovač, norma a ostatní dvory.
import type { Ui } from './ui';
import type { Stavba } from '../data/vyroba';
import { S, has, it, dayN } from '../core/state';
import { STAVBY, KOUR_NAJEZD } from '../data/vyroba';
import { ITEMS, ORDER } from '../data/items';
import { ic, im, obr } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { thumbs } from '../world/yardview';
import { spocitej, vyrobky, brzdy, hlad } from '../game/planovac';
import { kusuN, plneni, premie, prikraslit, sanceVykazu, novaNorma, PRAPOR } from '../game/norma';
import { KYBL, skl } from '../game/yard';
import { misto } from '../data/mista';
export const PRECSS = `
.prh{width:min(1240px,calc(100vw - 50px));display:flex;flex-direction:column;gap:10px}.prh .hl{display:flex;gap:6px;align-items:center;margin-right:50px}.prh .hl h2{margin-right:14px}.prh .hl .tb{min-height:34px}.prh .hl u{flex:1}
.prh .te{display:grid;grid-template-columns:minmax(0,1fr) 400px;gap:12px;align-items:start}.prh .tm{border-radius:4px;background:radial-gradient(circle at 30% 10%,#31362b,#171a15 85%);box-shadow:inset 0 0 0 1px #474c3d;color:#e9dfba;padding:12px 14px}
.prh .sez{max-height:min(64vh,600px);overflow:auto;padding:0}.prh .ra{display:grid;grid-template-columns:40px minmax(0,1.5fr) .9fr .9fr .9fr 104px 74px;align-items:center;gap:4px 8px;padding:3px 12px;border-bottom:1px solid #ffffff10;font:16px 'PT Sans Narrow';cursor:pointer;min-height:42px}.prh .ra:hover{background:#ffffff0c}.prh .ra.on{background:#e0b64c22}.prh .ra.hd{position:sticky;top:0;z-index:2;background:#23271f;cursor:default;min-height:32px;font:14px 'PT Mono';color:#bdb48f}.prh .ra .im{width:38px;height:38px}.prh .ra b{font:16px 'Russo One';font-weight:400;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.prh .ra .cn{font:16px 'PT Mono';text-align:right;white-space:nowrap}.prh .ra .cn.dim{color:#8f8a70}.prh .ra .cn.no{color:#ff9a78}.prh .ra .cn.ok{color:#c7dd8a}.prh .ra svg.sp{width:104px;height:26px;display:block}
.prh .st{height:30px;min-width:66px;border-radius:3px;background:#2d3227;box-shadow:inset 0 0 0 1px #565c49;color:#e9dfba;font:14px 'PT Mono';cursor:pointer}.prh .st:hover{filter:brightness(1.25)}.prh .st.on{background:#6b4a1c;box-shadow:inset 0 0 0 1px #e0b64c}
.prh .pn{display:flex;flex-direction:column;gap:12px}.prh h4{font:15px 'Russo One';font-weight:400;color:#d9c98e;margin:0 0 6px;display:flex;align-items:center;gap:7px}.prh h4 svg{font-size:19px}.prh h4 .im{width:32px;height:32px;margin:-6px 0;flex:none}.prh .ra svg.sp{width:104px;height:32px}.prh .dol span{display:inline-flex;align-items:center;gap:6px}.prh h4 em{margin-left:auto;font:15px 'PT Mono';font-style:normal;color:#e9dfba}
.prh .gr{position:relative}.prh .gr svg{display:block;width:100%;height:118px;overflow:visible}.prh .gr .lb{position:absolute;right:0;font:13px 'PT Sans Narrow';font-weight:700;color:#e9dfba;display:flex;align-items:center;gap:5px;transform:translateY(-50%);background:#1c1f19d0;padding:0 3px;border-radius:2px;pointer-events:none}.prh .gr .lb i{width:10px;height:3px;border-radius:2px}.prh .gr .tt{position:absolute;top:-4px;transform:translate(-50%,-100%);background:#0f120e;color:#efe6c4;padding:4px 8px;border-radius:3px;font:14px 'PT Mono';white-space:nowrap;pointer-events:none;display:none;z-index:4}
.prh .br{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:2px 9px;align-items:center;padding:5px 0;border-bottom:1px solid #ffffff10;font:15px 'PT Sans Narrow'}.prh .br:last-child{border:0}.prh .br>i{width:44px;height:44px;background:center/contain no-repeat}.prh .br b{font:15px 'Russo One';font-weight:400;display:block}.prh .br small{color:#ff9a78;font:15px 'PT Sans Narrow'}.prh .br em{font:15px 'PT Mono';font-style:normal}
.prh .pl2{display:grid;grid-template-columns:330px minmax(0,1fr);gap:12px;align-items:start}.prh .vyb{display:flex;flex-wrap:wrap;gap:5px;max-height:min(64vh,600px);overflow:auto;align-content:flex-start}.prh .kol{display:flex;align-items:center;gap:8px;margin-bottom:8px;font:18px 'Russo One'}.prh .kol .im{width:52px;height:52px}.prh .kol .ib{width:36px;height:36px}.prh .kol em{font:20px 'PT Mono';font-style:normal;min-width:64px;text-align:center}.prh .kol small{margin-left:auto;font:15px 'PT Mono';color:#cfc7a6;display:flex;gap:12px;align-items:center}.prh .kol small span{display:inline-flex;gap:5px;align-items:center}
.prh .rp{display:grid;grid-template-columns:40px minmax(0,1.1fr) 92px 48px minmax(0,1.4fr) 116px;gap:4px 10px;align-items:center;padding:4px 0;border-bottom:1px solid #ffffff10;font:16px 'PT Sans Narrow'}.prh .rp .im{width:36px;height:36px}.prh .rp>i{width:46px;height:42px;background:center/contain no-repeat}.prh .rp b{font:16px 'Russo One';font-weight:400}.prh .rp em{font:15px 'PT Mono';font-style:normal;text-align:right}.prh .rp .no{color:#ff9a78}.prh .rp .ok{color:#c7dd8a}
.prh .nor{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.prh .nk{text-align:center;padding:14px}.prh .nk .im{width:96px;height:96px;margin:0 auto}.prh .nk b{font:18px 'Russo One';font-weight:400;display:block;margin:4px 0}.prh .nk .bar,.prh .vbar{height:12px;border-radius:6px;background:#0d100c;box-shadow:inset 0 0 0 1px #4b5040;overflow:hidden}.prh .bar i,.prh .vbar i{display:block;height:100%;background:linear-gradient(90deg,#8a2f22,#d1492f)}.prh .bar.ok i{background:linear-gradient(90deg,#6d8a35,#a9c357)}.prh .nk em{font:16px 'PT Mono';font-style:normal}.prh .dol{display:flex;gap:16px;align-items:center;margin-top:12px;font:16px 'PT Mono'}.prh .dol .bt{margin-left:auto}.prh .pra{display:inline-flex;gap:3px;font-size:24px;color:#d1492f}.prh .pra svg.nic{color:#4b5040}
.prh .dvo{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:12px}.prh .dv h4{margin-bottom:8px}.prh .dv .vc{display:flex;flex-wrap:wrap;gap:4px 12px;font:15px 'PT Mono'}.prh .dv .vc span{display:inline-flex;align-items:center;gap:2px}.prh .dv .im{width:30px;height:30px}.prh .pz{padding:26px;text-align:center;font:16px 'PT Mono';color:#cfc7a6}
@media(max-width:1000px){.prh .te,.prh .pl2,.prh .nor{grid-template-columns:1fr}.prh .ra{grid-template-columns:34px minmax(0,1.4fr) .9fr .9fr .9fr 66px}.prh .ra svg.sp,.prh .ra .sph{display:none}}
`;
const cz = (n: number) => (n >= 100 ? Math.round(n) : Math.round(n * 10) / 10).toString().replace('.', ',');
/** Barvy čar: vyrobeno a spotřebováno. Ověřené i pro barvoslepé. */
const B = { m: '#4a9ad0', u: '#d9822b' };
const STROPY = [undefined, 10, 25, 50, 100, 200, 0] as (number | undefined)[];
let tab = 'vyroba',
  okno = 300,
  vyb = '',
  cil2 = '',
  kolik = 10;
/** Čára přes posledních patnáct minut. */
const cara = (L: number[], w: number, h: number, max: number) =>
  L.map((v, i) => `${i ? 'L' : 'M'}${((i / Math.max(1, L.length - 1)) * w).toFixed(1)} ${(h - (v / (max || 1)) * h).toFixed(1)}`).join('');
/** Vyhladí deset vteřin na klouzavou minutu, jinak by čára skákala. */
const hladka = (L: number[]) =>
  L.map((_, i) => {
    const a = Math.max(0, i - 5),
      s = L.slice(a, i + 1);
    return s.reduce((x, y) => x + y, 0) / s.length;
  });
export function prehledOkno(ui: Ui, t = '') {
  const G = ui.G,
    pic = thumbs(G.e),
    e = ui.win('prehled', '<div class="prh"></div>').firstElementChild as HTMLElement;
  if (t) tab = t;
  let sig = '';
  const Y = () => G.yard,
    lide = () => G.yspeed();
  const TAB: [string, string, string][] = [
    ['vyroba', 'Výroba', 'graf'],
    ['plan', 'Plánovač', 'kalk'],
    ['norma', 'Norma', 'prapor'],
    ['dvory', 'Moje dvory', 'dvory']
  ];
  const rada = (co: 'm' | 'u', i: string) => hladka(Y().kyb.map(k => ((k[co][i] || 0) * 60) / Math.max(1, k.t)));
  /** Dvě čáry s popisky na konci a s křížem pod myší. */
  const graf = (id: string, A: number[], C: number[], na: string, nc: string, j = '') => {
    const w = 370,
      h = 100,
      max = Math.max(1, ...A, ...C) * 1.12,
      y = (v: number) => 6 + (h - (v / max) * h),
      a = A[A.length - 1] || 0,
      c = C[C.length - 1] || 0;
    let ya = y(a),
      yc = y(c);
    if (Math.abs(ya - yc) < 17) [ya, yc] = a >= c ? [Math.min(ya, yc) - 8, Math.min(ya, yc) + 9] : [Math.min(ya, yc) + 9, Math.min(ya, yc) - 8];
    return `<div class="gr" data-g="${id}" data-j="${j}"><svg viewBox="0 -6 ${w} 118" preserveAspectRatio="none">${[0, 0.5, 1].map(q => `<path d="M0 ${h * q}H${w}" stroke="#ffffff14" vector-effect="non-scaling-stroke"/>`).join('')}<path d="${cara(A, w, h, max)}" fill="none" stroke="${B.m}" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path d="${cara(C, w, h, max)}" fill="none" stroke="${B.u}" stroke-width="2.4" vector-effect="non-scaling-stroke" stroke-linejoin="round"/><path class="kr" d="" stroke="#efe6c4" stroke-opacity=".6" vector-effect="non-scaling-stroke"/></svg><span class="lb" style="top:${ya}px"><i style="background:${B.m}"></i>${na} ${cz(a)}${j}</span><span class="lb" style="top:${yc}px"><i style="background:${B.u}"></i>${nc} ${cz(c)}${j}</span><div class="tt"></div></div>`;
  };
  const data: Record<string, [number[], number[], string, string]> = {};
  const vyroba = () => {
    const y = Y(),
      Q = y.zaMin(okno),
      I = new Set<string>([...Object.keys(Q.m), ...Object.keys(Q.u), ...Object.keys(G.c.lim || {})].filter(i => ITEMS[i])),
      L = [...I].sort((a, b) => (Q.m[b] || 0) - (Q.m[a] || 0) || (Q.u[b] || 0) - (Q.u[a] || 0));
    if (!L.length) return '<div class="tm pz">Dvůr zatím nic nevyrábí. Postav rypadlo a za ním pec.</div>';
    if (!L.includes(vyb)) vyb = L[0];
    const m = rada('m', vyb),
      u = rada('u', vyb),
      kw = y.kyb.map(k => k.kw),
      kn = y.kyb.map(k => k.kn),
      kour = y.kour(),
      BR = brzdy(y).slice(0, 5),
      chce = hlad(y, vyb, lide()) - (Q.u[vyb] || 0);
    data.v = [m, u, 'vyrobeno', 'spotřeba'];
    data.p = [kw, kn, 'vyrobeno', 'potřeba'];
    return `<div class="te"><div class="tm sez"><div class="ra hd"><span></span><span>věc</span><span class="cn">vyrobí</span><span class="cn">spotřebuje</span><span class="cn">v zásobách</span><span class="sph">15 minut</span><span ${T('Strop', 'Víc než tolik sklad nepustí dovnitř. Zbytek jede dál na pásu.')}>strop</span></div>${L.map(
      i => {
        const a = Q.m[i] || 0,
          b = Q.u[i] || 0,
          R = rada('m', i),
          mx = Math.max(0.1, ...R, ...rada('u', i)),
          l = G.c.lim?.[i];
        return `<div class="ra ${vyb === i ? 'on' : ''}" data-v="${i}">${im(i)}<b>${it(i).cs}</b><span class="cn ${a ? 'ok' : 'dim'}">${cz(a)}</span><span class="cn ${b > a * 1.05 && a ? 'no' : b ? '' : 'dim'}">${cz(b)}</span><span class="cn">${skl(i)}</span><svg class="sp" viewBox="0 0 104 26" preserveAspectRatio="none"><path d="${cara(R, 104, 24, mx)}" fill="none" stroke="${B.m}" stroke-width="1.8"/><path d="${cara(rada('u', i), 104, 24, mx)}" fill="none" stroke="${B.u}" stroke-width="1.8"/></svg><button class="st ${l != null ? 'on' : ''}" data-l="${i}" ${T('Strop', l == null ? 'Sklad bere, dokud se vejde.' : 'Víc sklad nepustí.', [], 'Klik: změnit.')}>${l == null ? '∞' : l}</button></div>`;
      }
    ).join(
      ''
    )}</div><div class="pn"><div class="tm"><h4>${im(vyb)}${it(vyb).cs}<em>za minutu</em></h4>${graf('v', m, u, 'vyrobí', 'spotřebuje')}${chce > 0.5 ? `<div class="mono sm" style="margin:8px 0 0;color:#ff9a78">Stroje by jich spolykaly ještě o ${cz(chce)} víc.</div>` : ''}</div><div class="tm"><h4>${ic('bolt')}Proud<em>kW</em></h4>${graf('p', kw, kn, 'dává', 'chce')}</div>${
      BR.length
        ? `<div class="tm"><h4>${ic('uzka')}Co brzdí</h4>${BR.map(b => {
            const c = b.proc.startsWith('ceka:') ? b.proc.slice(5) : '';
            return `<div class="br"><i style="background-image:url(${pic[b.k]})"></i><span><b>${b.n > 1 ? b.n + '× ' : ''}${STAVBY[b.k as Stavba]!.cs}${b.out ? ' · ' + it(b.out).cs : ''}</b><small>${c ? 'čeká na ' + it(c).cs.toLowerCase() : b.proc === 'plno' ? 'nemá kam dávat' : b.proc === 'proud' ? 'málo proudu' : b.proc === 'rozbity' ? 'rozbité' : b.proc === 'porucha' ? 'porucha' : b.proc === 'vyber' ? 'není vybráno co' : 'stojí'}</small></span><em ${T('Vytížení', 'Jak velkou část času stroje pracují.')}>${Math.round(b.use * 100)} %</em></div>`;
          }).join('')}</div>`
        : ''
    }<div class="tm" ${T('Kouř', 'Pece, kotle a rafinerie jsou vidět na kilometry. Filtry kouř půlí, modul úspory taky ubere.')}><h4>${ic('komin')}Kouř<em>${Math.round(kour)}</em></h4><div class="mono sm" style="margin:0">${kour < KOUR_NAJEZD * 0.5 ? 'Nikdo si vás nevšimne.' : `Přitáhne ${kour >= KOUR_NAJEZD * 1.5 ? 'asi ' + Math.round(kour / KOUR_NAJEZD) + ' nájezdníky' : 'jednoho nájezdníka'} navíc.`}</div></div></div></div>`;
  };
  const planovac = () => {
    const y = Y(),
      rad = (i: string) =>
        i.startsWith('v_')
          ? 0
          : i.startsWith('m_') || i === 'dil_rak' || i === 'druzice'
            ? 1
            : it(i).cat === 'material'
              ? 2
              : it(i).cat === 'jidlo'
                ? 4
                : 3,
      V = vyrobky(y).sort((a, b) => rad(a) - rad(b) || ORDER.indexOf(a) - ORDER.indexOf(b));
    if (!V.length) return '<div class="tm pz">Tady se zatím nic vyrobit nedá.</div>';
    if (!V.includes(cil2)) cil2 = V.includes('v_cerv') ? 'v_cerv' : V[0];
    const P = spocitej(y, cil2, kolik, lide());
    return `<div class="pl2"><div class="tm vyb">${V.map(i => `<button class="it s ${i === cil2 ? 'sel' : ''}" data-c="${i}" ${T(it(i).cs)}>${im(i)}</button>`).join('')}</div><div class="tm"><div class="kol">${im(cil2)}${it(cil2).cs}<button class="ib" data-k="-">−</button><em>${kolik}</em><button class="ib" data-k="+">+</button>za minutu<small><span ${T('Proud', 'Kolik všechno dohromady vezme.')}>${ic('bolt')}${Math.round(P.kw)} kW</span><span ${T('Kouř', 'O kolik víc budete vidět.')}>${ic('komin')}${Math.round(P.kour)}</span></small></div>${P.L.map(
      q => {
        const nn = Math.ceil(q.s - 0.02);
        return `<div class="rp">${im(q.i)}<b>${it(q.i).cs}</b><em>${cz(q.n)}/min</em>${
          q.k
            ? `<i style="background-image:url(${pic[q.k]})"></i><span class="${q.zam ? 'no' : ''}">${STAVBY[q.k]!.cs}${q.zam ? ' (výzkum)' : ''}</span><em class="${q.mam >= nn ? 'ok' : 'no'}" ${T(
                'Strojů',
                q.mam >= nn ? 'Máš jich dost.' : `Chybí ${nn - q.mam}.`,
                [
                  ['potřeba', cz(q.s)],
                  ['stojí', String(q.mam)]
                ]
              )}>${q.mam} z ${nn}</em>`
            : `<span></span><span>dovézt, nebo nasbírat</span><em>${skl(q.i)} doma</em>`
        }</div>`;
      }
    ).join('')}</div></div>`;
  };
  const norma = () => {
    const y = Y().y,
      n = y.norma,
      s = y.serie || 0,
      P = `<span class="pra" ${T('Rudý prapor', `Za každou splněnou normu v řadě jede dvůr o ${Math.round(PRAPOR.k * 100)} % rychleji.`, [['v řadě', String(s)]])}>${Array.from({ length: PRAPOR.max }, (_, i) => ic('prapor').replace('class="i"', `class="i ${i < s ? '' : 'nic'}"`)).join('')}</span>`;
    if (!n)
      return `<div class="tm pz">Normu dostane dvůr, který vyrábí aspoň tři různé věci.<div class="dol" style="justify-content:center">${P}</div></div>`;
    const zb = n.do - dayN(),
      hot = plneni(G, n),
      ka = sanceVykazu(G, n);
    return `<div><div class="nor">${n.c
      .map(c => {
        const k = kusuN(G, c),
          p = Math.min(1, k / c[1]);
        return `<div class="tm nk">${im(c[0])}<b>${it(c[0]).cs}</b><div class="bar ${p >= 1 ? 'ok' : ''}"><i style="width:${p * 100}%"></i></div><em>${Math.min(k, 99999)} z ${c[1]}</em></div>`;
      })
      .join(
        ''
      )}</div><div class="dol"><span>${ic('uzka')} ${zb <= 1 ? 'poslední den' : 'ještě ' + zb + (zb < 5 ? ' dny' : ' dní')}</span><span ${T('Prémie', 'Vyplatí se, jakmile je všechno hotové.')}>${ic('coin')} ${premie(G, n)} ₽</span>${P}<button class="bt" data-vyk="1" ${zb <= 2 && hot >= 0.35 ? '' : 'disabled'} ${T('Vykázat 105 %', zb > 2 ? 'Až poslední dva dny.' : hot < 0.35 ? 'Tohle by neprošlo ani opilému účetnímu.' : 'Projde to, nebo přijde kontrola.', [['šance', ka + ' %']])}>${ic('razitko')}Vykázat 105 %</button></div></div>`;
  };
  const dvory = () => {
    const L = Object.entries(S.cities).filter(([id, c]) => id !== S.city && c.yard?.m.length);
    if (!L.length) return '<div class="tm pz">Dvůr máš zatím jen tady. V druhém městě pojede sám dál, i když tam nebudeš.</div>';
    return `<div class="dvo">${L.map(([id, c]) => {
      const t = Object.entries(c.tok || {})
        .filter(([, n]) => Math.abs(n) > 0.05)
        .sort((a, b) => b[1] - a[1]);
      return `<div class="tm dv"><h4>${ic('dvory')}${misto(id)?.cs || id}<em>${c.yard!.m.length} strojů</em></h4><div class="vc">${
        t
          .slice(0, 8)
          .map(
            ([i, n]) =>
              `<span ${T(it(i).cs, 'Za den tam přibude.', [['ve skladu', String(has(c.sklad || [], i))]])} class="${n < 0 ? 'no' : ''}">${im(i)}${n > 0 ? '+' : '−'}${Math.round(Math.abs(n) * 24)}</span>`
          )
          .join('') || 'Stojí.'
      }</div>${c.tokV ? `<div class="mono sm" style="margin:8px 0 0">Výzkum: ${cz(c.tokV * 24)} dávek za den</div>` : ''}</div>`;
    }).join('')}</div>`;
  };
  const kresli = () => {
    if (!e.isConnected) return false;
    const h = `<div class="hl"><h2>PŘEHLED</h2>${TAB.map(([k, cs, i]) => `<button class="tb ${tab === k ? 'on' : ''}" data-t="${k}">${ic(i)}<span>${cs}</span></button>`).join('')}<u></u>${
      tab === 'vyroba'
        ? [
            [60, 'minuta'],
            [300, '5 minut'],
            [900, '15 minut']
          ]
            .map(([s, cs]) => `<button class="tb ${okno === s ? 'on' : ''}" data-o="${s}">${cs}</button>`)
            .join('')
        : ''
    }</div>${!Y() ? '<div class="tm pz">Dvůr máš až tam, kde bydlíš.</div>' : tab === 'plan' ? planovac() : tab === 'norma' ? norma() : tab === 'dvory' ? dvory() : vyroba()}`;
    if (h !== sig) {
      sig = h;
      const s = e.querySelector('.sez')?.scrollTop || 0,
        v = e.querySelector('.vyb')?.scrollTop || 0;
      e.innerHTML = h;
      const q = e.querySelector('.sez'),
        w = e.querySelector('.vyb');
      if (q) q.scrollTop = s;
      if (w) w.scrollTop = v;
    }
    return true;
  };
  if (Y() && !Y().y.norma) novaNorma(G);
  kresli();
  const iv = setInterval(() => {
    // dokud je okno otevřené, dvůr stojí; překreslit stačí po kliknutí
    if (!e.isConnected) clearInterval(iv);
  }, 800);
  e.addEventListener('mousemove', ev => {
    const g = (ev.target as HTMLElement).closest('.gr') as HTMLElement;
    e.querySelectorAll('.gr').forEach(x => x !== g && ((x.querySelector('.tt') as HTMLElement).style.display = 'none'));
    if (!g) return;
    const D = data[g.dataset.g!],
      b = obr(g),
      p = Math.max(0, Math.min(1, (ev.clientX - b.left) / b.width)),
      i = Math.round(p * (D[0].length - 1)),
      tt = g.querySelector('.tt') as HTMLElement,
      x = D[0].length > 1 ? i / (D[0].length - 1) : 0,
      pred = (D[0].length - 1 - i) * KYBL;
    (g.querySelector('.kr') as SVGElement).setAttribute('d', `M${x * 370} 0V100`);
    tt.style.display = 'block';
    tt.style.left = Math.max(18, Math.min(82, x * 100)) + '%';
    tt.textContent = `${pred ? 'před ' + (pred >= 60 ? Math.round(pred / 60) + ' min' : pred + ' s') : 'teď'}: ${D[2]} ${cz(D[0][i])}, ${D[3]} ${cz(D[1][i])}`;
  });
  e.addEventListener('click', ev => {
    const b = ev.target as HTMLElement,
      q = (a: string) => (b.closest(`[data-${a}]`) as HTMLElement)?.dataset[a];
    if (q('t')) tab = q('t')!;
    else if (q('o')) okno = +q('o')!;
    else if (q('l')) {
      const i = q('l')!,
        L = (G.c.lim ||= {}),
        n = STROPY[(STROPY.indexOf(L[i]) + 1) % STROPY.length];
      if (n == null) delete L[i];
      else L[i] = n;
      G.save();
    } else if (q('v')) vyb = q('v')!;
    else if (q('c')) cil2 = q('c')!;
    else if (q('k')) {
      const K = [1, 2, 3, 5, 10, 15, 20, 30, 45, 60, 90, 120, 180, 240],
        i = Math.max(
          0,
          K.findIndex(x => x >= kolik)
        );
      kolik = K[Math.max(0, Math.min(K.length - 1, i + (q('k') === '+' ? 1 : -1)))];
    } else if (q('vyk')) {
      if ((b.closest('button') as HTMLButtonElement).disabled) return;
      ui.close();
      prikraslit(G);
      return;
    } else return;
    audio.sfx('click', { vol: 0.5 });
    kresli();
  });
}
