// Autoplac: moje auta, vraky, co je na prodej. Oprava, vylepšení, náklad, odtah.
import type { Ui } from './ui';
import { S, it, um, clamp, dayN } from '../core/state';
import { ic, im, itm, el, autoIm, dni } from './kit';
import { audio } from '../audio/audio';
import { MESTO } from '../data/cities';
import { AUT, VYL, VylD } from '../data/auta';
import * as O from '../game/obchod';
import * as D from '../game/doprava';
import { T } from './rozhovor';
import { misto } from '../data/mista';
const cz = O.cz;
export const GARCSS = `
.gar{width:min(1200px,95vw);height:min(86vh,760px);display:grid;grid-template-rows:auto 1fr;gap:9px}.gar .plate{margin:0;display:flex;align-items:center;gap:14px}.gar .plate b{font-size:23px}.gar .plate span{margin-left:auto;font:400 19px 'Russo One'}
.gar .tl{display:grid;grid-template-columns:1fr 372px;gap:10px;min-height:0}.gar .lst{overflow:auto;padding:6px 12px 12px}.gar .lst h4{font:400 17px 'Russo One';color:#3a2a10;margin:10px 0 7px;display:flex;gap:8px;align-items:center}.gar .lst h4 i{font:14px 'PT Mono';color:#6b5227;font-style:normal}
.gar .mr{display:grid;grid-template-columns:repeat(auto-fill,minmax(212px,1fr));gap:9px}
.akr{position:relative;border-radius:4px;overflow:hidden;background:linear-gradient(#33302a,#1b1913);box-shadow:inset 0 0 0 1px #6b572f,0 2px 5px #0007;text-align:left;color:#e6d9ae;padding:0;display:block;width:100%}.akr:hover{filter:brightness(1.13)}.akr.on{box-shadow:inset 0 0 0 2.5px #e2c26a,0 2px 7px #000a}
.akr .aft{height:112px;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 70%,#6a5d3d,#2a261c 72%);color:#0d0b07;font-size:66px}.akr .aim{height:112px;aspect-ratio:1.6}.akr b{display:block;font:400 16px 'Russo One';padding:6px 10px 0}.akr .rd{display:flex;gap:4px 11px;padding:3px 10px 8px;font:14.5px 'PT Mono';color:#b9ab80;flex-wrap:wrap}.akr .rd span{display:inline-flex;gap:4px;align-items:center}.akr .rd svg{font-size:16px;color:#d9b45a}
.akr .ce{position:absolute;right:7px;top:7px;background:#e9dcb4;color:#2a1c0a;font:400 15px 'Russo One';padding:3px 8px;border-radius:3px;box-shadow:0 1px 3px #000a}.akr .ce.m{background:#a3301c;color:#ffe6d2}.akr .sv{position:absolute;left:0;bottom:0;height:4px;background:#7f9a34}
.gar .bok{overflow:auto;border-radius:4px;padding:12px 14px}.gar .bok .aim{width:100%;height:auto;aspect-ratio:1.6;max-height:196px}.gar .bok .aft{height:170px;display:flex;align-items:center;justify-content:center;border-radius:4px;background:radial-gradient(ellipse at 50% 72%,#7b6b46,#25221a 74%);font-size:98px;color:#0d0b07;overflow:hidden}
.gar .bok h3{font-size:22px;margin:9px 0 1px}.gar .bok p{font:16px 'PT Sans Narrow';color:#bcae83;margin:0 0 8px}.gar .fk{display:grid;grid-template-columns:1fr 1fr;gap:3px 14px;margin-bottom:9px}.gar .fk div{white-space:nowrap;display:flex;gap:7px;align-items:center;font:15.5px 'PT Mono';color:#d8caa0;border-bottom:1px solid #6b6a4e55;padding:4px 0;cursor:help}.gar .fk svg{color:#d9b45a;font-size:19px;flex:none}.gar .fk b{margin-left:auto;font:inherit;color:#f3e7c0}.gar .fk .z b{color:#ff9a7a}
.gar .slt{display:flex;gap:6px;margin:4px 0 9px}.gar .slt button{width:52px;height:52px;border-radius:3px;background:#0f120cbb;box-shadow:inset 0 0 0 1px #4a5040;color:#6d7058;font-size:26px;display:flex;align-items:center;justify-content:center}.gar .slt button.m{color:#e2c26a;background:#3b3016;box-shadow:inset 0 0 0 1px #b48f38}.gar .slt button.no{color:#8a8a6a}.gar .slt button:not(.m):hover{color:#e2c26a}
.gar .vyl{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:0 0 9px}.gar .vyl button{height:62px;border-radius:3px;background:#0f120cbb;box-shadow:inset 0 0 0 1px #4a5040;color:#cdbf95;font:400 12px 'Russo One';display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:3px;line-height:1.05}.gar .vyl button svg{font-size:24px;color:#e2c26a}.gar .vyl button.ne{opacity:.45}
.gar .dl{display:flex;flex-wrap:wrap;gap:6px 9px;margin:2px 0 10px}.gar .dl span{display:inline-flex;gap:5px;align-items:center;font:15.5px 'PT Mono';color:#d8caa0;cursor:help}.gar .dl .im{width:32px;height:32px}.gar .dl .z{color:#ff9a7a}.gar .bts{display:flex;gap:8px;flex-wrap:wrap}.gar .bts .bt{flex:1 1 40%}
.gar .jin{display:flex;gap:8px;flex-wrap:wrap}.gar .jin span{display:inline-flex;gap:7px;align-items:center;background:#2a211322;box-shadow:inset 0 0 0 1px #6b572f88;border-radius:3px;padding:5px 9px;font:15px 'PT Mono';color:#3a2a10;cursor:help}
@media(max-width:900px){.gar .tl{grid-template-columns:1fr;overflow:auto}}
`;
type Co = { d: 'moje' | 'vrak'; a: O.Auto } | { d: 'prodej'; n: D.NabA };
export function garaz(ui: Ui, kdo?: string) {
  const G = ui.G,
    w = ui.win('gar', '<div class="gar"></div>', {}),
    e = w.querySelector('.gar') as HTMLElement;
  audio.scene('trade');
  let vyb: string | null = kdo || null,
    vyl = false;
  const najdi = (): Co | null => {
    const a = ((S.auta || []) as O.Auto[]).find(x => x.id === vyb);
    if (a) return { d: a.vrak ? 'vrak' : 'moje', a };
    const n = D.nabidkaAut().find(x => x.id === vyb);
    return n ? { d: 'prodej', n } : null;
  };
  const rada = (t: string, up: string[], st: number) => {
    const A = AUT[t];
    return `<div class="rd"><span>${ic('crate')}${cz(A.bedny * (up.includes('korba') ? 1.33 : 1))}</span><span>${ic('map')}${A.km}</span>${A.pali ? `<span>${ic(A.pali[0] === 'uhli' ? 'uhli' : A.pali[0] === 'maso' ? 'meat' : 'fuel')}${cz(A.pali[1] * (up.includes('nadrz') ? 0.67 : 1))}</span>` : ''}<span>${ic('wrench')}${Math.round(st)} %</span></div>`;
  };
  const karta = (id: string, t: string, st: number, up: string[], vrak: boolean, cena: string, m = false) =>
    `<button class="akr ${vyb === id ? 'on' : ''}" data-id="${id}"><div class="aft">${autoIm(t, vrak)}</div>${cena ? `<span class="ce ${m ? 'm' : ''}">${cena}</span>` : ''}<b>${AUT[t].cs}</b>${rada(t, up, st)}<i class="sv" style="width:${clamp(st, 2, 100)}%;background:${st > 60 ? '#7f9a34' : st > 30 ? '#c69a34' : '#b8442c'}"></i></button>`;
  const fakta = (t: string, st: number, up: string[], extra: [string, string, string, string, string?][] = []) => {
    const A = AUT[t],
      F: [string, string, string, string, string?][] = [
        ['crate', 'uveze', cz(A.bedny * (up.includes('korba') ? 1.33 : 1)) + ' b.', 'Kolik beden zboží naloží.'],
        [
          'map',
          'za den',
          A.km + ' km',
          `Ve sněhu ${Math.round((up.includes('pluh') ? 1 : A.snih) * 100)} %, v bahně ${Math.round((up.includes('pluh') ? 1 : A.bahno) * 100)} % rychlosti.`
        ],
        [
          'fuel',
          'spálí',
          A.pali ? `${cz(A.pali[1] * (up.includes('nadrz') ? 0.67 : 1))}× ${it(A.pali[0]).cs.toLowerCase()}` : 'nic',
          'Na sto kilometrů.'
        ],
        ['cold', 'teplo', '+' + (A.teplo + (up.includes('kamna') ? 14 : 0)), 'O kolik stupňů míň mrzneš na cestě.'],
        ['lidi', 'míst', String(A.mist), 'Kolik lidí se vejde.'],
        ['wrench', 'stav', Math.round(st) + ' %', 'Pod 40 % se kazí skoro pokaždé.', st < 40 ? 'z' : ''],
        ...extra
      ];
    return `<div class="fk">${F.map(f => `<div class="${f[4] || ''}" ${T(f[1], f[3])}>${ic(f[0])}<span>${f[1]}</span><b>${f[2]}</b></div>`).join('')}</div>`;
  };
  const dily = (L: [string, number][]) =>
    `<div class="dl">${L.map(([i, n]) => {
      const m = O.poRuce(i);
      return `<span class="${m < n ? 'z' : ''}" ${T(it(i).cs, 'Bere se z batohu, skladu i z aut.', [
        ['třeba', n],
        ['máš', m]
      ])}>${im(i)}${m}/${n}</span>`;
    }).join('')}</div>`;
  const staci = (L: [string, number][]) => L.every(([i, n]) => O.poRuce(i) >= n);
  const bok = () => {
    const c = najdi();
    if (!c) return `<p style="text-align:center;padding:60px 10px">Vyber auto.</p>`;
    if (c.d === 'prodej') {
      const n = c.n,
        A = AUT[n.t],
        vi = n.vada && D.vidiVadu();
      return `<div class="aft">${autoIm(n.t, false)}</div><h3>${A.cs}</h3><p>${A.t}</p>${fakta(n.t, vi ? n.st - n.vada! : n.st, n.up)}${n.up.length ? `<div class="slt">${n.up.map(u => `<button class="m" ${T(VYL[u].cs, VYL[u].t)}>${ic(VYL[u].ic)}</button>`).join('')}</div>` : ''}${vi ? `<p style="color:#ff9a7a">${ic('x')} Prodavač lže. Je to o ${n.vada} % horší.</p>` : ''}
      <div class="bts"><button class="bt" data-koup ${O.naUctu() >= n.cena ? '' : 'disabled'}>${ic('coin')}Koupit ${cz(n.cena)} ₽</button></div>`;
    }
    const a = c.a,
      A = AUT[a.t];
    if (c.d === 'vrak') {
      const L = D.cenaVraku(a),
        tahne = O.autaTu().find(x => x.id === a.vlek),
        muze = O.autaTu().filter(x => A.kudy === 'silnice' && AUT[x.t].kudy === 'silnice' && x.t !== 'kolo' && x.t !== 'sane');
      return `<div class="aft">${autoIm(a.t, true)}</div><h3>${A.cs}, vrak</h3><p>${A.t}</p>${fakta(a.t, a.st, a.up)}${dily(L)}
      <div class="bts"><button class="bt" data-vrak ${staci(L) ? '' : 'disabled'} ${T('Opravit vrak', 'Zabere šest hodin. Lepší mechanik ho spraví líp.', [['bude mít', Math.round(clamp(46 + S.dov.mec * 0.4, 46, 92)) + ' %']])}>${ic('wrench')}Opravit</button>${
        um('rizVlek') && muze.length && !a.dom
          ? `<button class="bt" data-vlek ${T('Vzít na lano', 'Pojede za autem, až odjedeš. Doma stačí míň dílů.')}>${ic('kolej')}${tahne ? 'Odvázat' : 'Na lano'}</button>`
          : ''
      }</div>`;
    }
    const n = D.cenaOpravy(a),
      m = O.poRuce('soucastky'),
      sl = [0, 1, 2].map(i => {
        const u = a.up[i];
        return u
          ? `<button class="m" ${T(VYL[u].cs, VYL[u].t)}>${ic(VYL[u].ic)}</button>`
          : `<button class="no" data-vyl ${T('Volné místo', 'Klik: co by se tam dalo přidělat.')}>${ic('plus')}</button>`;
      });
    return `<div class="aft">${autoIm(a.t, false)}</div><h3>${A.cs}</h3><p>${A.t}</p>${fakta(a.t, a.st, a.up, [['bag', 'náklad', `${cz(O.naplneno(a.nak))}/${cz(O.kapacita(a))}`, 'Naložené bedny. Nakládá se na tržišti a ve skladu.']])}
    <div class="slt">${sl.join('')}</div>${
      vyl
        ? `<div class="vyl">${D.vylPro(a)
            .map(
              v =>
                `<button data-up="${v.id}" class="${staci(v.c) ? '' : 'ne'}" ${T(
                  v.cs,
                  v.t,
                  v.c.map(([i, k]) => [it(i).cs.toLowerCase(), `${O.poRuce(i)}/${k}`] as [string, string])
                )}>${ic(v.ic)}${v.cs}</button>`
            )
            .join('')}</div>`
        : ''
    }${
      a.nak.length
        ? `<div class="dl">${a.nak
            .slice(0, 12)
            .map(s => `<span ${T(it(s.i).cs, 'V autě.')}>${im(s.i)}${s.n}</span>`)
            .join('')}</div>`
        : ''
    }
    <div class="bts"><button class="bt" data-opr ${a.st > 97 || !m ? 'disabled' : ''} ${T('Oprava', a.st > 97 ? 'Jede jako nové.' : 'Čím lepší mechanik, tím líp se povede.', [['součástek', `${Math.min(m, n)}/${n}`]])}>${ic('wrench')}Opravit</button><button class="bt" data-pro ${a.nak.length ? 'disabled' : ''} ${T('Prodat', a.nak.length ? 'Nejdřív vylož náklad.' : a.bp ? 'Nemá papíry. Vykoupí ho jen na šrot.' : 'Dostaneš hned na ruku.')}>${ic('coin')}${cz(D.vykupAuta(a))} ₽</button></div>`;
  };
  const kresli = () => {
    G.vozySem();
    const M = O.autaTu(),
      V = D.vrakyTu(),
      N = D.nabidkaAut(),
      jinde = ((S.auta || []) as O.Auto[]).filter(a => !a.vrak && (a.kde !== S.city || a.trasa));
    if (!vyb || !najdi()) vyb = M[0]?.id || V[0]?.id || N[0]?.id || null;
    e.innerHTML = `<div class="plate"><b>Autoplac</b><small class="mono">${misto(S.city)!.cs}</small><span ${O.smena() ? T('Výměna', 'Tady peníze neplatí. Co prodáš, to máš u nich.') : ''}>${cz(O.naUctu())} ₽${O.smena() ? ' na účtu' : ''}</span></div>
    <div class="tl"><div class="lst pp">${M.length ? `<h4>Moje</h4><div class="mr">${M.map(a => karta(a.id, a.t, a.st, a.up, false, '')).join('')}</div>` : ''}
    ${V.length ? `<h4>Vraky<i>spravíš, je tvoje</i></h4><div class="mr">${V.map(a => karta(a.id, a.t, a.st, a.up, true, a.vlek ? 'na laně' : 'vrak', true)).join('')}</div>` : ''}
    <h4>Na prodej<i>za ${dni(D.dalsiAuta())} jiné</i></h4>${N.length ? `<div class="mr">${N.map(n => karta(n.id, n.t, n.st, n.up, false, cz(n.cena) + ' ₽')).join('')}</div>` : '<p style="color:#5d4a24">Dneska nikdo neprodává.</p>'}
    ${
      jinde.length
        ? `<h4>Jinde</h4><div class="jin">${jinde
            .map(
              a =>
                `<span ${T(AUT[a.t].cs, a.trasa ? 'Jezdí na trase.' : 'Čeká, až si pro něj přijdeš.', [
                  ['stav', Math.round(a.st) + ' %'],
                  ['náklad', cz(O.naplneno(a.nak)) + ' beden']
                ])}>${ic(AUT[a.t].ic)}${misto(a.kde)?.cs || '?'}${a.trasa ? ', trasa' : ''}</span>`
            )
            .join('')}</div>`
        : ''
    }</div>
    <div class="bok dk">${bok()}</div></div>`;
  };
  kresli();
  const hotovo = (r: string, ok: string, i: string, zv: any = 'build') => {
    if (r !== 'ok') return ui.toast(r, i, -1);
    audio.sfx(zv);
    ui.toast(ok, i, 1);
    ui.hud();
    G.save();
    kresli();
  };
  e.addEventListener('click', ev => {
    const b = (ev.target as HTMLElement).closest('button') as HTMLElement;
    if (!b) return;
    const q = b.dataset,
      c = najdi();
    if (q.id) {
      vyb = q.id;
      vyl = false;
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if (!c) return;
    if (q.koup !== undefined && c.d === 'prodej') {
      const r = D.kupAuto(c.n);
      if (r === 'vada') {
        audio.sfx('steam');
        ui.toast('Za rohem to začalo klepat', 'x', -1);
      } else if (r !== 'ok') return ui.toast(r, 'coin', -1);
      audio.sfx('trade');
      audio.sfx('klakson', { vol: 0.6 });
      vyb = S.auta![S.auta!.length - 1].id;
      ui.hud();
      G.save();
      return kresli();
    }
    if (c.d === 'prodej') return;
    if (q.vrak !== undefined) return hotovo(D.opravVrak(G, c.a), `${AUT[c.a.t].cs} zase jede`, AUT[c.a.t].ic, 'motor');
    if (q.vlek !== undefined) {
      if (c.a.vlek) delete c.a.vlek;
      else
        c.a.vlek = O.autaTu()
          .filter(x => AUT[x.t].kudy === 'silnice' && x.t !== 'kolo' && x.t !== 'sane')
          .sort((x, y) => AUT[y.t].bedny - AUT[x.t].bedny)[0].id;
      audio.sfx('clank');
      return kresli();
    }
    if (q.opr !== undefined) return hotovo(D.opravAuto(G, c.a), 'Opraveno', 'wrench', 'svar');
    if (q.vyl !== undefined) {
      vyl = !vyl;
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if (q.up) {
      const v = VYL[q.up] as VylD;
      vyl = false;
      return hotovo(D.vylepsiAuto(G, c.a, v), v.cs, v.ic);
    }
    if (q.pro !== undefined) {
      if (!q.jo) {
        q.jo = '1';
        b.innerHTML = 'Opravdu?';
        return;
      }
      if (D.prodejAuto(c.a)) hotovo('ok', 'Prodáno', 'coin', 'trade');
    }
  });
  void itm;
  void el;
  void MESTO;
}
