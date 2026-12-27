// Nádraží: plánek kolejí kolem města, co je rozbité a kdo to spraví, co kdy přijede a co stojí na odstavné koleji.
import type { Ui } from './ui';
import { S, it, dayN, clamp, sviti } from '../core/state';
import { mn } from '../core/rod';
import { misto, kMestu } from '../data/mista';
import { AUT, poKoleji } from '../data/auta';
import { project } from '../map/worldmap';
import * as D from '../game/doprava';
import * as K from '../game/koleje';
import * as O from '../game/obchod';
import { uNastupiste } from '../game/nadrazi';
import { domov } from '../game/svet';
import { audio } from '../audio/audio';
import { ic, im, autoIm, dni } from './kit';
import { mojeIm } from './vagon3d';
import { T } from './rozhovor';

export const NADCSS = `
.nadr{width:min(1080px,95vw);display:grid;gap:10px}.nadr .plate{margin:0}.nadr .hl{display:grid;grid-template-columns:1fr 366px;gap:10px;height:min(56vh,440px)}
.nadr .sch{position:relative;border-radius:4px;overflow:hidden;background:radial-gradient(90% 80% at 50% 50%,#2a241633,#0000 70%),var(--p0);box-shadow:inset 0 0 0 1px var(--l1),inset 0 0 40px #000}.nadr .sch svg{width:100%;height:100%;display:block}
.nadr .us{fill:none;stroke-linecap:round}.nadr .us.pr{stroke:#0000;stroke-width:22;cursor:pointer}.nadr .us.ok{stroke:var(--zar);stroke-width:3.2}.nadr .us.okz{stroke:#ffb45422;stroke-width:12}.nadr .us.ne{stroke:#6d6147;stroke-width:2.4;stroke-dasharray:3 8}.nadr .us.de{stroke:var(--zar2);stroke-width:2.6;stroke-dasharray:9 7;animation:nadus 1.1s linear infinite}.nadr .us.vy{stroke:#fff0cc55;stroke-width:9}@keyframes nadus{to{stroke-dashoffset:-16}}
.nadr .uz{cursor:pointer}.nadr .uz circle{fill:var(--p2);stroke:#7a6536;stroke-width:2;transition:stroke .12s}.nadr .uz.sv circle{fill:#5a3c10;stroke:var(--zar)}.nadr .uz:hover circle{stroke:var(--zar2)}.nadr .uz.on circle{stroke:var(--t0);stroke-width:3.4}.nadr .uz.tu circle{fill:var(--zar);stroke:var(--t0);cursor:default}.nadr .uz text{font:18px 'PT Sans Narrow';fill:var(--t2);text-anchor:middle;paint-order:stroke;stroke:#0b0b08;stroke-width:5px;stroke-linejoin:round;letter-spacing:.02em}.nadr .uz.on text,.nadr .uz.tu text{fill:var(--t0)}.nadr .uz.da text{fill:var(--t3);font-size:16px}
.nadr .vl{fill:var(--zar2);filter:drop-shadow(0 0 5px #ffb454)}.nadr .vl.nakl{fill:#a39a80;filter:none}.nadr .vl.muj{fill:#fff0cc}
.nadr .bk{overflow:auto;padding:12px 15px;border-radius:4px;display:flex;flex-direction:column;gap:9px}.nadr .bk h3{font-size:22px;display:flex;gap:9px;align-items:center}.nadr .bk h3 svg{font-size:19px;color:var(--zar)}.nadr .pod{font:15px 'PT Mono';color:var(--t2);display:flex;gap:4px 12px;flex-wrap:wrap;margin-top:-6px}.nadr .pod .d{color:var(--dobre)}.nadr .pod .z{color:var(--zle)}
.nadr .opr{padding:9px 11px 11px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l2);display:grid;gap:7px}.nadr .opr h4{margin:0;font:400 15px 'Russo One';color:var(--t1);display:flex;gap:7px;align-items:center}.nadr .opr h4 small{margin-left:auto;font:14px 'PT Mono';color:var(--t2)}.nadr .opr h4 svg{font-size:18px;color:var(--t2)}
.nadr .ch{display:flex;flex-wrap:wrap;gap:6px 11px}.nadr .ch span{display:inline-flex;gap:5px;align-items:center;font:15px 'PT Mono';color:var(--t1);cursor:help}.nadr .ch .im{width:32px;height:32px}.nadr .ch .z{color:var(--zle)}.nadr .ch.lid span{padding:3px 9px 3px 6px;border-radius:12px;background:var(--p3);font:15px 'PT Sans Narrow';color:var(--t2)}.nadr .ch.lid svg{font-size:16px;color:var(--zar)}
.nadr .jet{display:grid;gap:6px;margin-top:auto}.nadr .jet button{display:grid;grid-template-columns:56px 1fr auto;gap:0 10px;align-items:center;text-align:left;min-height:52px;padding:4px 12px 4px 4px;border-radius:4px;background:var(--p3);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1)}.nadr .jet button.g{background:var(--onb);box-shadow:var(--ons)}.nadr .jet button:hover:not(:disabled){filter:brightness(1.2)}.nadr .jet button:disabled{opacity:.55}.nadr .jet .aim,.nadr .jet button>svg{grid-row:1/3;width:56px;height:38px}.nadr .jet button>svg{height:30px;color:var(--zar2)}.nadr .jet b{font:400 15px 'Russo One'}.nadr .jet small{grid-column:2;font:14px 'PT Mono';color:var(--t2)}.nadr .jet small.z{color:var(--zle)}.nadr .jet em{grid-row:1/3;grid-column:3;font:400 17px 'Russo One';color:var(--zar2);font-style:normal;white-space:nowrap}
.nadr .jet button.jzd{display:grid;grid-template-columns:1fr auto;gap:2px 14px;min-height:112px;padding:12px 26px 11px;border-radius:3px;color:#2a1d0c;background:radial-gradient(120% 90% at 30% 10%,#fff1,#0000 60%),repeating-linear-gradient(93deg,#0000000a 0 1px,#0000 1px 4px),linear-gradient(#b7975f,#9c7c48);box-shadow:none;-webkit-mask:radial-gradient(circle 9px at 0 50%,#0000 96%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 9px at 100% 50%,#0000 96%,#000) 100% 0/51% 100% no-repeat;mask:radial-gradient(circle 9px at 0 50%,#0000 96%,#000) 0 0/51% 100% no-repeat,radial-gradient(circle 9px at 100% 50%,#0000 96%,#000) 100% 0/51% 100% no-repeat}.nadr .jzd small{grid-column:1/3!important;display:flex;justify-content:space-between;font:14px 'PT Mono'!important;color:#4c371a!important;border-bottom:1px solid #4c371a55;padding-bottom:3px}.nadr .jzd b{font:400 20px/1.15 'Russo One'!important;align-self:center}.nadr .jzd b u{text-decoration:none;color:#7a2f16;padding:0 3px}.nadr .jzd em{grid-row:auto!important;grid-column:2!important;color:#2a1d0c!important;font:400 24px 'Russo One'!important;align-self:center}.nadr .jzd span{grid-column:1/3;font:15px 'PT Mono';color:#4c371a}
.nadr .sp{display:grid;grid-template-columns:minmax(300px,1fr) 1.25fr;gap:10px}.nadr .tab{border-radius:4px;padding:9px 14px;background:linear-gradient(#0a0a08,#11100c);box-shadow:inset 0 0 0 1px var(--l2),inset 0 0 20px #000}.nadr .tab h4,.nadr .ods h4{margin:0 0 5px;font:400 14px 'Russo One';color:var(--t3);letter-spacing:.06em}.nadr .tab div{display:grid;grid-template-columns:78px 1fr auto;gap:10px;font:16px 'PT Mono';color:var(--zar2);padding:3px 0;border-top:1px solid #ffffff0a}.nadr .tab div span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nadr .tab div small{font:14px 'PT Mono';color:var(--t3)}.nadr .tab div.nakl{color:var(--t2)}.nadr .tab div.ted{color:var(--t0)}.nadr .tab div.ted small{color:var(--dobre)}.nadr .tab p{margin:4px 0;color:var(--t2);font:16px 'PT Sans Narrow'}
.nadr .ods{border-radius:4px;padding:9px 12px}.nadr .ods .rd{display:flex;gap:8px;flex-wrap:wrap;align-items:stretch}.nadr .voz{display:grid;grid-template-columns:74px auto;gap:0 9px;align-items:center;text-align:left;padding:3px 12px 3px 3px;min-height:54px;border-radius:4px;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1)}.nadr .voz:hover{filter:brightness(1.18)}.nadr .voz .aim{grid-row:1/3;width:74px;height:48px}.nadr .voz>svg{grid-row:1/3;justify-self:center;font-size:30px;color:var(--t2)}.nadr .voz b{font:400 14px 'Russo One';align-self:end}.nadr .voz small{font:13px 'PT Mono';color:var(--t2);align-self:start}.nadr .voz.vic{grid-template-columns:26px auto;padding-left:12px;color:var(--t2)}.nadr .voz.vic svg{grid-row:1/3;font-size:24px;color:var(--zar)}
@media(max-width:860px){.nadr{max-height:86vh;overflow:auto}.nadr .hl,.nadr .sp{grid-template-columns:1fr;height:auto}.nadr .sch{height:46vh}}
`;
const W = 640,
  V = 420;
interface Uzel {
  id: string;
  /** kolik stanic odsud */ h: number;
  x: number;
  y: number;
}
/** Stanice kolem: světové strany sedí, vzdálenosti jsou stlačené, ať se vejdou i ty daleké a jména na sebe nelezou. */
export function planek(m: string): Uzel[] {
  const H = new Map([[m, 0]]),
    Q = [m];
  for (const a of Q) {
    const h = H.get(a)!;
    if (h > 2) continue;
    for (const b of K.sousedi(a)) if (!H.has(b)) (H.set(b, h + 1), Q.push(b));
  }
  const p = (id: string) => project(misto(id)!.lat, misto(id)!.lon),
    [x0, y0] = p(m),
    L = [...H]
      .filter(q => q[1])
      .map(([id, h]) => {
        const [x, y] = p(id);
        return { id, h, x: x - x0, y: y - y0, d: Math.hypot(x - x0, y - y0) };
      })
      .sort((a, b) => Math.min(a.h, 2) - Math.min(b.h, 2) || a.d - b.d)
      .slice(0, 13),
    D0 = Math.max(...L.map(q => q.d), 1);
  for (const q of L) {
    const r = Math.pow(q.d / D0, 0.58) / (q.d || 1);
    q.x *= r * (W / 2 - 62);
    q.y *= r * (V / 2 - 46);
  }
  const M = [{ id: m, h: 0, x: 0, y: 0 }, ...L];
  for (let k = 0; k < 90; k++)
    for (let i = 0; i < M.length; i++)
      for (let j = i + 1; j < M.length; j++) {
        const a = M[i],
          b = M[j],
          dx = (b.x - a.x) / 92,
          dy = (b.y - a.y) / 52,
          d = Math.hypot(dx, dy);
        if (d >= 1) continue;
        const f = (1 - d) * 0.5,
          ux = d > 0.01 ? dx / d : 0.7,
          uy = d > 0.01 ? dy / d : 0.7;
        if (i) ((a.x -= ux * f * 46), (a.y -= uy * f * 26));
        b.x += ux * f * 46 * (i ? 1 : 2);
        b.y += uy * f * 26 * (i ? 1 : 2);
      }
  return M.map(q => ({ id: q.id, h: q.h, x: clamp(q.x + W / 2, 58, W - 58), y: clamp(q.y + V / 2 - 6, 24, V - 34) }));
}
const cas = (t: number) => {
  const m = Math.floor(((t % 1440) + 1440) % 1440);
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
};
/** Jak dlouho se jede, co nejkratším slovem. */
const jizda = (den: number) =>
  den < 0.95
    ? `${Math.max(1, Math.round(den * 24))} h`
    : den < 1.95
      ? `${String(Math.round(den * 10) / 10).replace('.', ',')} dne`
      : dni(Math.round(den));
/** nastoupit = hráč klikl na stojící vlak: rovnou se vybírá, kam. */
export function nadraziOkno(ui: Ui, nastoupit = false) {
  const G = ui.G,
    m = kMestu(S.city);
  if (!K.naTrati(m)) return;
  const e = ui.win('nadrazi', '<div class="nadr"></div>', {}).firstElementChild as HTMLElement,
    U = planek(m),
    P = Object.fromEntries(U.map(u => [u.id, u])),
    US = K.useky().filter(u => P[u[0]] && P[u[1]]),
    dojede = (id: string) => K.poKolejich(m, id),
    /** nejbližší místo, kam se dá jet, nebo kde má smysl začít s opravou */
    prvni = () => {
      const S1 = K.sousedi(m)
        .slice()
        .sort((a, b) => K.usek(m, a)[2] - K.usek(m, b)[2]);
      return (nastoupit && uNastupiste()?.z) || S1.find(b => !K.opraveno(m, b)) || S1[0];
    };
  audio.scene('map');
  let sel = prvni();
  const vPraci = (a: string, b: string) => (S.prace || []).find(p => p.k === K.klicTrati(a, b));
  const cesta = (id: string) => K.poKolejich(m, id, false, 1);
  const schema = () => {
    const vyb = new Set<string>(),
      c = cesta(sel);
    if (c) for (let i = 1; i < c.L.length; i++) vyb.add(K.klicTrati(c.L[i - 1], c.L[i]));
    const cara = (u: K.Usek, cls: string) =>
      `<path class="us ${cls}" data-us="${u[0]}|${u[1]}" d="M${P[u[0]].x.toFixed(1)} ${P[u[0]].y.toFixed(1)}L${P[u[1]].x.toFixed(1)} ${P[u[1]].y.toFixed(1)}"/>`;
    return `<svg viewBox="0 0 ${W} ${V}" preserveAspectRatio="xMidYMid meet">${US.filter(u => vyb.has(K.klicTrati(u[0], u[1])))
      .map(u => cara(u, 'vy'))
      .join(
        ''
      )}${US.map(u => (K.opraveno(u[0], u[1]) ? cara(u, 'okz') + cara(u, 'ok') : vPraci(u[0], u[1]) ? cara(u, 'de') : cara(u, 'ne'))).join('')}${US.map(u => cara(u, 'pr')).join('')}<g class="vlk"></g>${U.map(
      u =>
        `<g class="uz ${u.id === m ? 'tu' : ''} ${u.id === sel ? 'on' : ''} ${sviti(u.id) ? 'sv' : ''} ${u.h > 1 ? 'da' : ''}" data-u="${u.id}"><circle cx="${u.x.toFixed(1)}" cy="${u.y.toFixed(1)}" r="${u.h > 1 ? 7 : 10}"/><text x="${u.x.toFixed(1)}" y="${(u.y + (u.h > 1 ? 24 : 28)).toFixed(1)}">${misto(u.id)!.cs}</text></g>`
    ).join('')}</svg>`;
  };
  /** Vlaky na plánku jsou tam, kde právě opravdu jsou. */
  const vlaky = () => {
    const g = e.querySelector('.vlk');
    if (!g) return;
    g.innerHTML = K.vlakyTed()
      .filter(v => P[v.a] && P[v.b])
      .map(v => {
        const a = P[v.a],
          b = P[v.b],
          t = clamp(v.t, 0.06, 0.94);
        return `<rect class="vl ${v.kind === 'nakladni' ? 'nakl' : v.kind === 'muj' ? 'muj' : ''}" x="-9" y="-3.4" width="18" height="6.8" rx="2.4" transform="translate(${(a.x + (b.x - a.x) * t).toFixed(1)} ${(a.y + (b.y - a.y) * t).toFixed(1)}) rotate(${((Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI).toFixed(1)})"/>`;
      })
      .join('');
  };
  const oprava = (a: string, b: string) => {
    const c = K.cenaUseku(a, b),
      pr = vPraci(a, b),
      hl = `<h4>${ic('kolej')}${misto(a)!.cs} – ${misto(b)!.cs}<small>${c.km} km</small></h4>`;
    if (pr)
      return `<div class="opr">${hl}<div class="ch lid"><span>${ic('hammer')}Četa na tom dělá, hotovo za ${dni(Math.max(1, pr.do - dayN()))}</span></div></div>`;
    const lidi = K.cetaLidi(a, b),
      ch = K.chybiNa(a, b)[0],
      ne = !lidi ? 'Nemáš koho poslat. Sprav ji cestou, drezínou.' : ch ? `Chybí ${it(ch[0]).cs.toLowerCase()} ${ch[1]}×.` : '';
    return `<div class="opr">${hl}<div class="ch">${c.co
      .map(([i, n]) => {
        const mam = K.naTrat(i);
        return `<span class="${mam < n ? 'z' : ''}" ${T(
          it(i).cs,
          i === 'ocel' ? 'Kolejnice z válcovny dá tolik co pět kusů oceli.' : 'Bere se ze skladu, batohu i z aut.',
          [
            ['třeba', n],
            ['máš', mam]
          ]
        )}>${im(i)}${Math.min(mam, 9999)}/${n}</span>`;
      })
      .join(
        ''
      )}</div>${c.pom.length ? `<div class="ch lid">${c.pom.map(p => `<span ${T(p.cs, p.t)}>${ic(p.ic)}${p.cs}</span>`).join('')}</div>` : ''}<button class="bt ${ne ? '' : 'g'}" data-ceta="${a}|${b}" ${ne ? 'disabled' : ''} ${T(
      'Poslat četu',
      ne || 'Lidé to spraví bez tebe. Opravená trať vydrží napořád a jezdí po ní vlaky.',
      [
        ['hotovo za', dni(c.dni)],
        ['lidí', lidi]
      ]
    )}>${ic('people')}Poslat četu, ${dni(c.dni)}</button></div>`;
  };
  /** Čím se tam dá po kolejích jet a co to bude stát. */
  const jet = (id: string) => {
    const V0 = D.cim(id).filter(a => a && poKoleji(a.t)),
      spoj = V0.find(a => K.jeSpoj(a));
    if (!V0.length) {
      const jde = D.stavitelna().find(d => d.id === 'drezina');
      return jde
        ? `<div class="jet"><button data-stav="${jde.id}" ${T(jde.cs, jde.t)}>${autoIm(jde.id)}<b>Postavit drezínu</b><small>po rozbité trati, a cestou ji spravíš</small></button></div>`
        : '';
    }
    return `<div class="jet">${V0.map(a => {
      const c = D.planCesty(G as any, id, a),
        d = D.dopad(c),
        malo = !!c.pal && c.pal[2] < c.pal[1],
        smrt = d.hp >= S.hp,
        ne =
          c.ne ||
          (malo
            ? `Málo paliva: ${it(c.pal![0]).cs.toLowerCase()} ${String(c.pal![1]).replace('.', ',')}`
            : smrt
              ? `Tohle bys nepřežil${S.zena ? 'a' : ''}`
              : ''),
        n = c.oprava?.U.length || 0,
        dal = [
          c.jizdne ? `${c.jizdne} ₽` : '',
          n ? `cestou ${n === 1 ? 'spravíš úsek' : `spravíš ${mn(n, 'úsek', 'úseky', 'úseků')}`}` : c.roz ? 'po rozbité trati' : '',
          c.jidlo > c.mam ? 'málo jídla' : '',
          d.hp ? `−${d.hp} zdraví` : ''
        ].filter(Boolean);
      if (a === spoj && !ne)
        return `<button class="jzd" data-jed="${a!.id}" ${T('Jízdenka', 'Klikni a jedeš. Vlak jede sám, s sebou máš jen to, co uneseš. V čase je i čekání, takže když už stojí u nástupiště, jsi tam dřív.', c.rych as any)}><small><span>Osobní vlak</span><span>č. ${String(1000 + (Math.floor(S.t / 7) % 9000)).padStart(6, '0')}</span></small><b>${misto(m)!.cs} <u>–</u> ${misto(id)!.cs}</b><em>${jizda(c.den)}</em><span>${c.jizdne} ₽${K.stojici() && K.stojici() === c.pres?.[1] ? ' · stojí u nástupiště' : ''}${c.jidlo > c.mam ? ' · vezmi si jídlo' : ''}</span></button>`;
      return `<button class="${ne || spoj ? '' : 'g'}" data-jed="${a!.id}" ${ne ? 'disabled' : ''} ${T(
        O.autoJm(a!),
        ne ||
          (c.pres && c.pres.length > 2
            ? 'Přes: ' +
              c.pres
                .slice(1, -1)
                .map(q => misto(q)!.cs)
                .join(', ')
            : AUT[a!.t].t),
        c.rych as any
      )}>${mojeIm(a!, G.view.pm)}<b>${O.autoJm(a!)}</b><small class="${ne ? 'z' : ''}">${ne || dal.join(' · ') || `${c.km} km`}</small><em>${c.ne ? '' : jizda(c.den)}</em></button>`;
    }).join('')}</div>`;
  };
  const bok = () => {
    const c = cesta(sel);
    if (!c) return '';
    const R = K.rozbiteNa(c.L),
      hot = dojede(sel);
    return `<h3>${misto(sel)!.cs}${sviti(sel) ? ic('bulb') : ''}</h3><div class="pod"><span>${hot?.km ?? c.km} km</span>${
      hot ? '<span class="d">jezdí tam vlaky</span>' : `<span class="z">rozbitých ${c.roz} km</span>`
    }${c.L.length > 2 && !hot ? `<span>chybí ${mn(R.length, 'úsek', 'úseky', 'úseků')}</span>` : ''}</div>${R.length ? oprava(...R[0]) : ''}${jet(sel)}`;
  };
  const rad = () => {
    const L = K.jizdniRad(m)
      .filter(q => q.stoji || q.za)
      .slice(0, 4);
    if (!L.length) return `<p>Nic nejede. Trať je ze všech stran rozbitá.</p>`;
    return L.map(q => {
      const t = S.t + q.za,
        z = Math.floor(t / 1440) - Math.floor(S.t / 1440);
      return `<div class="${q.stoji ? 'ted' : ''} ${q.nakl ? 'nakl' : ''}"><b>${q.stoji ? 'stojí' : cas(t)}</b><span>${misto(q.z)!.cs}</span><small>${q.stoji ? `odjede ${cas(uNastupiste() ? Math.max(S.t, uNastupiste()!.odj) : S.t + q.stoji)}` : ['', 'zítra, ', 'pozítří, '][Math.min(z, 2)] + (q.nakl ? 'nákladní' : 'osobní')}</small></div>`;
    }).join('');
  };
  const kolej = () => {
    const A = O.autaTu().filter(a => poKoleji(a.t) && !a.trasa),
      Vr = D.vrakyTu().filter(a => poKoleji(a.t)),
      St = D.stavitelna().filter(d => poKoleji(d.id)),
      doma = domov() === S.city;
    return `<div class="rd">${[...A, ...Vr]
      .map(
        a =>
          `<button class="voz" data-voz="${a.id}" ${T(O.autoJm(a), AUT[a.t].t, [
            ['uveze', O.beden(O.kapacita(a))],
            ['za den', AUT[a.t].km + ' km']
          ])}>${autoIm(a.t, !!a.vrak)}<b>${O.autoJm(a)}</b><small>${a.vrak ? 'vrak, jde spravit' : a.nak.length ? 'naloženo ' + O.beden(O.naplneno(a.nak)) : `stav ${Math.round(a.st)} %`}</small></button>`
      )
      .join('')}${D.vrakyJinde()
      .filter(a => poKoleji(a.t))
      .map(
        a =>
          `<button class="voz" data-jinde="${a.kde}" ${T(O.autoJm(a), 'Ukáže na mapě, kde stojí a co vzít na opravu.')}>${autoIm(a.t, true)}<b>${O.autoJm(a)}</b><small>vrak, ${misto(a.kde)!.cs}</small></button>`
      )
      .join(
        ''
      )}${St.length ? `<button class="voz vic" data-stav="${St[0].id}" ${T('Postavit stroj na koleje', 'Drezína, motorový vůz a další, z tvého materiálu.')}>${ic('hammer')}<b>Postavit</b><small>${St.length === 1 ? St[0].cs.toLowerCase() : 'na výběr ' + St.length}</small></button>` : ''}${
      domov()
        ? `<button class="voz vic" data-steh ${T('Přestěhovat domov', doma ? 'Naložit sklad, stroje i lidi a začít znovu jinde. Tady zůstane osada.' : 'Tohle město by mohlo být tvůj nový domov.')}>${ic('home')}<b>Stěhování</b><small>${doma ? 'domov na kolejích' : 'sem, nebo jinam'}</small></button>`
        : ''
    }</div>`;
  };
  /** Města, kam už odsud hráč dojel: tabule na nádraží je zná jménem. */
  const spojena = () => {
    const L = [
      ...new Set(
        (S.pout || [])
          .map(k => k.split('|'))
          .filter(k => k.includes(m))
          .map(k => (k[0] === m ? k[1] : k[0]))
      )
    ].filter(k => misto(k));
    return L.length
      ? `<span class="spj" ${T('Odtud už znáš cestu', L.map(k => misto(k)!.cs).join(', '))}>${ic('map')}${L.slice(-3)
          .map(k => misto(k)!.cs)
          .join(' · ')}${L.length > 3 ? ` +${L.length - 3}` : ''}</span>`
      : '';
  };
  const kresli = () => {
    const st = uNastupiste();
    e.innerHTML = `<div class="plate">${ic('train')}<b>NÁDRAŽÍ ${misto(m)!.cs.toUpperCase()}</b>${st ? `<span>vlak stojí, odjíždí v ${cas(Math.max(S.t, st.odj))}</span>` : ''}${spojena()}</div>
    <div class="hl"><div class="sch">${schema()}</div><div class="bk dk">${bok()}</div></div>
    <div class="sp"><div class="tab"><h4>PŘÍJEZDY</h4>${rad()}</div><div class="ods dk"><h4>ODSTAVNÁ KOLEJ</h4>${kolej()}</div></div>`;
    vlaky();
  };
  kresli();
  const h = setInterval(() => (e.isConnected ? vlaky() : clearInterval(h)), 700);
  e.addEventListener('click', ev => {
    const t = ev.target as Element,
      d = (s: string) => (t.closest(`[data-${s}]`) as HTMLElement | null)?.getAttribute(`data-${s}`);
    let x: string | null | undefined;
    if ((x = d('u')) || (x = d('us'))) {
      // na úsek se klikne, když jde o koleje: vybere se ten jeho konec, který je dál
      const id = x.includes('|') ? x.split('|').sort((a, b) => (P[b].h || 0) - (P[a].h || 0))[0] : x;
      if (id === m) return;
      sel = id;
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if ((x = d('ceta'))) {
      const [a, b] = x.split('|'),
        r = K.opravUsek(a, b);
      if (r !== 'ok') return ui.toast(r, 'kolej', -1);
      audio.sfx('build');
      ui.toast('Četa vyrazila na trať', 'kolej', 1);
      G.save();
      return kresli();
    }
    if ((x = d('jed'))) {
      const a = D.cim(sel).find(a => a?.id === x) || null;
      return void ui.vyjed(D.planCesty(G as any, sel, a));
    }
    if ((x = d('jinde'))) return void ui.map('zeme', x);
    if ((x = d('voz'))) {
      ui.auta(x);
      return ui.zpatky('Nádraží', () => nadraziOkno(ui));
    }
    if ((x = d('stav'))) {
      ui.auta('stav:' + x);
      return ui.zpatky('Nádraží', () => nadraziOkno(ui));
    }
    if (d('steh') != null) ui.stehovani();
  });
}
