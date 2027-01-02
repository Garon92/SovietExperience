// Pruh nahoře, když je hráč ve vlaku: kam vlak jede a jak rychle utíká čas, nebo co se dá dělat, když stojí.
import type { Ui } from './ui';
import type { Hra } from '../game/base';
import { hodCs, it, S, type JizdaV } from '../core/state';
import { audio } from '../audio/audio';
import { misto, odVlaku } from '../data/mista';
import { cz, type Auto } from '../game/obchod';
import { VAG } from '../data/vagony';
import { vlakJa } from '../game/souprava';
import { doVagonu, vagonTu } from '../game/paluba';
import { palivoVe, vydrzi } from '../game/naklad';
import { samVlak } from '../game/doprava';
import { dojed, kdeJede, pristi, TEMPO, zabrzdi } from '../game/jizda-vlaku';
import { DZ, opravenaZ, zatarZ, zastM } from '../game/zastavky';
import { houkCs, stojiJak, zahoukej } from '../game/stojan';
import { jePancir, kolikV } from '../game/sila-vlaku';
import { SPD } from '../game/units';
import { zvenku } from '../game/vlak-pohled';
import { trva } from './cas';
import { el, ic, U } from './kit';
import { T } from './rozhovor';
import { prinosy } from './prinosy';
import { tvare } from './posadka';
import { vagony } from './vlak';
import { lezi } from '../game/parta';

export const VJZCSS = `
#vjz{position:absolute;left:50%;top:calc(8px + var(--st));transform:translateX(-50%);z-index:9;display:grid;gap:8px;min-width:440px;padding:9px 10px 10px;border-radius:4px;font:16px 'PT Mono';color:var(--t1);white-space:nowrap;pointer-events:auto}
#vjz .vr1{display:flex;align-items:center;gap:11px;padding:0 5px}#vjz .vr1>.i{font-size:22px;color:var(--zar)}#vjz b{font:400 19px 'Russo One';color:var(--t0)}#vjz .pr{position:relative;flex:1;min-width:70px;height:6px;border-radius:3px;background:#0009;box-shadow:inset 0 0 0 1px #0006}#vjz .pr i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:var(--zar)}#vjz .pr u{position:absolute;top:-6px;width:4px;height:18px;margin-left:-2px;border-radius:2px;background:var(--t1)}
#vjz .vr2{display:flex;gap:5px}#vjz .vr2 [data-co=stuj]{margin-left:auto}#vjz .vr1 .kdy{min-width:6ch;cursor:help}#vjz .vr1 .kdy+.zs{min-width:62px}#vjz .vr1>.pr+.i{font-size:17px;color:var(--t3);margin-right:-7px}#vjz .n{color:var(--zar)}#vjz .z{color:var(--zle)}#vjz .tp{display:flex;gap:3px;margin-right:7px}#vjz button{height:34px;min-width:36px;padding:0 11px;border:0;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One';display:inline-flex;gap:7px;align-items:center;justify-content:center;cursor:pointer}#vjz button:hover{color:var(--t0);box-shadow:inset 0 0 0 1px var(--l3)}#vjz button.on,#vjz button.g{background:var(--zar);color:#1a1408}
#vjz .vr1 u{flex:1}#vjz .zs{display:flex;gap:5px;align-items:center;font-size:15px;color:var(--t2);cursor:help}#vjz .zs .i{font-size:17px;color:var(--t3)}#vjz .zs.z,#vjz .zs.z .i{color:var(--zle)}
#vjz{max-width:calc(100vw - 16px);box-sizing:border-box}#vjz .vr3{display:flex;justify-content:safe center;align-items:center;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}#vjz .vr3 button{flex:none}#vjz .vr3 i{flex:none}#vjz .vr3 i{width:5px;height:3px;background:var(--l3);opacity:.7}#vjz .vr3 button{height:30px;min-width:34px;padding:0 8px;gap:6px;font-size:13px;color:var(--t2);background:#0f0e0acc}#vjz .vr3 button .i{font-size:18px}#vjz .vr3 button.tu{background:var(--p4);color:var(--zar);box-shadow:inset 0 -2px 0 var(--zar),inset 0 0 0 1px var(--l3);cursor:default}
#vjz .tvr{gap:3px;padding:0 9px 0 5px}#vjz .tvr .por{width:26px;height:26px;border-radius:50%;box-shadow:inset 0 0 0 1px #000,0 0 0 1px var(--l3)}#vjz .tvr span{margin-left:4px}
.vpo{position:fixed;inset:0;z-index:70;cursor:pointer}.vpo span{position:absolute;left:0;right:0;bottom:3.2vh;text-align:center;font-size:16px;color:var(--t2);text-shadow:0 1px 3px #000}
.boj #vjz,.kino #vjz,.scena #vjz,.vevl .nb[data-a=stavba]{display:none}
@media(max-width:1000px){#vjz{top:calc(70px + var(--st));gap:6px;min-width:0;padding:6px;font-size:14px}#vjz b{font-size:15px}#vjz .pr{min-width:60px}#vjz button{padding:0 8px;font-size:13px}}@media(max-width:600px){#vjz{left:8px;right:8px;top:auto;bottom:calc(152px + var(--sb));transform:none;white-space:normal}#vjz .vr2{flex-wrap:wrap}}
`;
/** Na kolik dní je co jíst, celými dny dolů jako v okně Náklad. „Nic“ je jen tam, kde opravdu nic není. */
export const dnuJidla = (d: number) => (d < 0.05 ? 'nic' : d < 1 ? '< 1 d' : d > 99 ? '99+ d' : Math.floor(d + 1e-6) + ' d');
/** Na jak dlouho je ve vlaku co jíst a kam až dojede. Hlídat se to nemusí, jen je to vidět. */
function zasoby(a: Auto, jede: boolean): string {
  const d = vydrzi(a, 'jidlo'),
    P = palivoVe(a);
  return `<span class="zs ${d < 1 ? 'z' : ''}" ${T('Zásoby jídla', 'Ty i parta si berete z nákladu sami, nejlevnější věci první. Co si zamkneš, na to nikdo nesáhne. Pití je ze samovaru a nedojde.')}>${ic('food')}${dnuJidla(d)}</span>${
    jede || !P
      ? ''
      : `<span class="zs ${P.km < 100 ? 'z' : ''}" ${T('Palivo', 'Tolik ujede s tím, co veze. Naložit jde v Nákladu.', [[it(P.i).cs, P.n + '×', P.n ? 0 : -1]])}>${ic('fuel')}${P.km < 10 ? P.bez : cz(Math.floor(P.km / 10) * 10) + ' km'}</span>`
  }`;
}
/** Jméno vagonu bez slova, které mají všechny. */
export const kratce = (cs: string) => cs.replace(/ vůz$| na kolech$/, '');
/** Souprava zevnitř: tlačítko za vagon, u dlouhého vlaku jen ikona. Klik tam hráče rovnou přenese. */
const vozy = (a: Auto, tu: number) =>
  `<div class="vr3">${(a.vag || [])
    .map(
      (id, i) =>
        `<button data-v="${i}" class="${i === tu ? 'tu' : ''}" ${T(VAG[id].cs, i === tu ? 'Tady zrovna jsi.' : 'Klikni a jsi tam.', prinosy(id, [], 0, samVlak()).map(p => [p[2], p[1]]) as [string, string][])}>${ic(VAG[id].ic)}${i === tu || a.vag!.length < (innerWidth < 700 ? 4 : 6) ? kratce(VAG[id].cs) : ''}</button>`
    )
    .join('<i></i>')}</div>`;
/** Co je na trati jako další a tlačítko, které u toho zastaví. */
function zastBtn(j: JizdaV, d: { id: string; za: number } | null | undefined): string {
  if (!d) return '';
  const z = zastM(d.id)!,
    D = DZ[z.typ],
    q = zatarZ(z.id),
    za = zaZast(d);
  return `<button data-co="stuj" class="${j.puv ? 'on' : ''}" ${T(
    z.cs,
    j.puv
      ? 'Vlak tu zastaví. Ještě to můžeš zrušit a jet dál.'
      : opravenaZ(z.id)
        ? 'Opravená zastávka. Je tu bezpečno.'
        : q
          ? 'Trať je tu přehrazená.'
          : D.t,
    [['bude za', trva(za)]]
  )}>${ic(D.ic)}${j.puv ? 'Zastaví' : 'Zastavit'}: ${D.cs}</button>`;
}
/** Kolik zbývá, vždycky stejně široké: hodiny a minuty, ať lišta s každou půlhodinou neposkočí. */
const zbyva = (min: number) => `${Math.floor(min / 60)}:${String(Math.floor(min % 60)).padStart(2, '0')}`;
let klic = '',
  /** nejširší lišta za tuhle jízdu: co přibude a zase zmizí, to s ní nehne */ siroka = 0,
  cesta = '',
  P: HTMLElement | null = null,
  /** kdy se zase smí měřit, jestli už je lišta vidět */ zmer = 0;
/** Co se mění pořád, přepíše se na místě. Celá lišta se překresluje, jen když se změní, co v ní je: jinak by tlačítko zmizelo pod prstem. */
function bezi(P: HTMLElement, j: JizdaV, k: number, min: number, za: number | undefined) {
  const p = (k * 100).toFixed(1) + '%',
    q = (s: string) => P.querySelector<HTMLElement>(s),
    i = q('.pr i'),
    t = q('.kdy');
  if (!i || !t) return;
  if (!P.style.minWidth && performance.now() > zmer) drzSirku(P);
  i.style.width = p;
  q('.pr u')!.style.left = p;
  const x = k >= 1 ? 'vjíždí' : zbyva(min);
  if (t.textContent !== x) t.textContent = x;
  const kdy = tipKdy(j);
  if (t.dataset.tip !== kdy) t.dataset.tip = kdy;
  const z = q('[data-co=stuj]');
  if (z && za !== undefined) z.dataset.tip = z.dataset.tip!.replace(/bude za=[^;|]*/, 'bude za=' + trva(za));
}
/** Vysvětlivka u času: v kolik tam vlak bude. Závěj nebo zátaras to posune. */
const tipKdy = (j: JizdaV) => {
  const d = Math.floor(j.t1 / 1440) - Math.floor(S.t / 1440);
  return `Do cíle zbývá||příjezd=${hodCs(j.t1)}${d === 1 ? ' zítra' : d > 1 ? ` za ${d} dny` : ''}`;
};
/** Za kolik hodin bude nejbližší zastávka, na pět minut. */
const zaZast = (d: { za: number }) => Math.max(5, Math.round(d.za / 5) * 5) / 60;
/** Pruh nahoře: kam vlak jede a jak rychle utíká čas, nebo co se dá dělat, když stojí. */
export function lista(G: Hra, j: JizdaV | null) {
  if (SPD.sim) return;
  const a = vlakJa(),
    ui = G.ui as unknown as Ui;
  if (!a) {
    if (P) {
      P.remove();
      P = null;
      klic = '';
    }
    return;
  }
  const k = j ? kdeJede(j) : 0,
    min = j ? Math.max(0, j.t1 - S.t) : 0,
    /** zastávka, u které se dá zabrzdit, nebo už se k ní brzdí */ dalsi = j && k < 1 ? pristi(j) : null,
    st = j ? null : stojiJak(),
    tu = Math.min((a.vag?.length || 1) - 1, vagonTu(G));
  let kl = j
    ? [j.kam, k >= 1, S.vlak!.tempo ?? 1, dalsi?.id, !!j.puv, tu, dnuJidla(vydrzi(a, 'jidlo'))].join()
    : [
        'stoji',
        S.city,
        st ? Math.floor(st.h * 2) + st.t + (S.vst?.p || '') : '',
        a.dal?.kam || '',
        tu,
        dnuJidla(vydrzi(a, 'jidlo')),
        Math.floor(vydrzi(a, 'pal') / 10)
      ].join();
  // otočený telefon a jinak velké okno potřebují lištu znovu přeměřit
  kl += '/' + innerWidth;
  // přehozené vagony i kdo přibyl, odešel nebo ulehl, je vidět hned
  kl += '/' + a.vag?.join() + '/' + S.parta.map(q => q.id + +lezi(q)).join();
  if (kl === klic && P?.isConnected) return void (j && bezi(P, j, k, min, dalsi ? zaZast(dalsi) : undefined));
  klic = kl;
  if (!P?.isConnected) {
    P = el('<div id="vjz" class="pl"></div>');
    document.getElementById('hud')?.after(P);
    P.addEventListener('click', ev => {
      const q = (ev.target as HTMLElement).closest('button')?.dataset;
      if (!q) return;
      ev.stopPropagation();
      audio.sfx('click', { vol: 0.5 });
      if (q.t) S.vlak!.tempo = +q.t;
      else if (q.v) doVagonu(G, +q.v);
      else if (q.co === 'dojed') dojed(G);
      else if (q.co === 'zvenku') zvenku(G as any);
      else if (q.co === 'stuj') zabrzdi(G);
      else if (q.co === 'mapa') ui.map('zeme', a.dal?.kam);
      else if (q.co === 'vagony') ui.cmd('base');
      else if (q.co === 'posadka') vagony(ui, a, 'posadka');
      else if (q.co === 'houkni') zahoukej(G);
      else if (q.co === 'ven') G.exit();
      klic = '';
    });
  }
  P.innerHTML = j
    ? `<div class="vr1">${ic('train')}<b>${misto(j.kam)!.cs}</b><span class="pr"><i style="width:${(k * 100).toFixed(1)}%"></i><u style="left:${(k * 100).toFixed(1)}%"></u></span>${ic('clock')}<span class="kdy" data-tip="${tipKdy(j)}">${k >= 1 ? 'vjíždí' : zbyva(min)}</span>${zasoby(a, true)}</div>${vozy(a, tu)}
      <div class="vr2"><span class="tp">${TEMPO.map((_, i) => `<button data-t="${i}" class="${(S.vlak!.tempo ?? 1) === i ? 'on' : ''}" ${T(['Pomalu', 'Normálně', 'Rychle'][i], 'Jak rychle ve vlaku utíká čas.')}>${'▶'.repeat(i + 1)}</button>`).join('')}</span><button data-co="zvenku" ${T('Podívat se zvenku', 'Tvůj vlak v krajině. Zpátky dovnitř kliknutím.', [], 'V')}>${ic('eye')}Zvenku</button><button data-co="dojed" ${T('Prospat cestu', 'Lehneš si a vlak jede dál až do cíle. Když se něco stane, vzbudíš se.')}>${ic('moon')}Prospat cestu</button>${tvare('data-co="posadka"')}<button data-co="houkni" ${T('Zahoukat', houkCs(a.up))}>${ic('sirena')}</button>${zastBtn(j, dalsi)}</div>`
    : `<div class="vr1">${ic('train')}<b>${misto(odVlaku(S.city))!.cs}</b>${
        st
          ? `<span class="${st.zle ? 'z' : st.h > 3 ? 'n' : ''}" ${T('Vlak stojí na trati', 'Svítí a kouří, je vidět zdaleka. Čím déle stojí, tím spíš k němu někdo přijde. U opravené zastávky je klid.' + (jePancir(a.t) ? ' Pancíř je zadrží jen za jízdy.' : ''), [['stojí', trva(Math.max(0.5, Math.round(st.h * 2) / 2))], ...(kolikV(a) < 1 ? [['dovnitř jich pronikne', `o ${Math.round(100 - kolikV(a) * 100)} % míň`, 1] as [string, string, number]] : [])])}>${st.t}</span>`
          : ''
      }<u></u>${zasoby(a, false)}</div>${vozy(a, tu)}<div class="vr2"><button data-co="mapa" class="g" ${T('Vyrazit', a.dal ? 'Původní cíl je na mapě vybraný, změnit ho můžeš.' : 'Vyber na mapě, kam vlak pojede.', [], 'M')}>${ic('map')}${a.dal ? 'Dál: ' + misto(a.dal.kam)!.cs : 'Vyrazit'}</button><button data-co="vagony" ${T('Vlak', 'Vagony, vylepšení a nátěr.', [], 'H')}>${ic('vlak')}Vlak</button>${tvare('data-co="posadka"')}<button data-co="houkni" ${T('Zahoukat', houkCs(a.up))}>${ic('sirena')}</button><button data-co="ven" ${T('Vystoupit', 'Rovnou ven, z kteréhokoliv vagonu.')}>${ic('exit')}Vystoupit</button></div>`;
  // dlouhý vlak se do úzké lišty nevejde: vagon, ve kterém hráč je, zůstane uprostřed
  const v3 = P.querySelector<HTMLElement>('.vr3'),
    vt = v3?.querySelector<HTMLElement>('.tu');
  if (v3 && vt) v3.scrollLeft = vt.offsetLeft - v3.offsetLeft - (v3.clientWidth - vt.offsetWidth) / 2;
  // lišta je po celou jízdu stejně široká: když u zastávky přibude tlačítko, ostatní zůstanou pod myší, kde byla
  const jizda = [!!j, a.id, innerWidth, a.vag?.length, S.parta.length].join();
  if (jizda !== cesta) ((cesta = jizda), (siroka = 0));
  P.style.minWidth = '';
  drzSirku(P);
}
/** Drží lištu tak širokou, jak nejširší už byla. Při pohledu zvenku je schovaná a měřit není co: změří se, až se objeví. */
function drzSirku(P: HTMLElement) {
  // měření nutí prohlížeč znovu skládat celou stránku, v každém obrázku by to brzdilo jízdu
  zmer = performance.now() + 250;
  if (innerWidth <= 600 || P.style.minWidth || !P.offsetWidth) return;
  siroka = Math.max(siroka, P.offsetWidth);
  P.style.minWidth = siroka + 'px';
}
