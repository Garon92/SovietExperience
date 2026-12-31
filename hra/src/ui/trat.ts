// Trať na pohled: linka jako v metru, kde je vidět, kudy se jede, co jezdí a co je rozbité, a kus trati s tím, co chce na opravu a kdo ji spraví.
import { dayN } from '../core/state';
import { misto } from '../data/mista';
import * as K from '../game/koleje';
import { jeSpoj, type Cesta, type OpravaC } from '../game/doprava';
import { opravenaZ } from '../game/zastavky';
import { projede } from '../game/tuning';
import type { Auto } from '../game/obchod';
import { zastM } from '../data/zastavky';
import { mn } from '../core/rod';
import { audio } from '../audio/audio';
import { castka } from './platba';
import { dni, ic } from './kit';
import { T } from './rozhovor';
import { zdrojeHtml } from './zdroje';

export const TRATCSS = `
.ltr{position:relative;display:flex;align-items:center;height:46px;padding:0 5px 20px;font:14.5px 'PT Sans Narrow';color:var(--t2)}
.ltr i{position:relative;flex:none;width:11px;height:11px;border-radius:50%;background:var(--p0);box-shadow:0 0 0 2.5px var(--t3);z-index:1;cursor:help}.ltr i.ty{background:var(--zar);box-shadow:0 0 0 2.5px var(--t0),0 0 9px #ffb454aa}.ltr i.ci{width:14px;height:14px;box-shadow:0 0 0 2.5px var(--t1)}.ltr i.ma{width:7px;height:7px;box-shadow:0 0 0 2px var(--t3)}
.ltr i em{position:absolute;top:18px;left:50%;transform:translateX(-50%);font-style:normal;white-space:nowrap}.ltr i:first-child em{left:-4px;transform:none}.ltr i:last-child em{left:auto;right:-4px;transform:none;color:var(--t1)}
.ltr s{position:relative;flex:1 1 0;min-width:13px;height:14px;text-decoration:none;cursor:help}.ltr s:before{content:'';position:absolute;left:0;right:0;top:5px;height:4px;background:var(--zar)}.ltr s.uro:before{background:repeating-linear-gradient(90deg,#8a4a34 0 7px,#0000 7px 13px)}.ltr s.usp:before{background:repeating-linear-gradient(90deg,var(--zar) 0 7px,#5a4420 7px 13px)}.ltr s.ude:before{background:repeating-linear-gradient(90deg,var(--zar2) 0 9px,#5a4420 9px 16px);background-size:16px;animation:ltrd 1.1s linear infinite}@keyframes ltrd{to{background-position:16px 0}}
.ltr s u{position:absolute;left:50%;top:-6px;transform:translateX(-50%);width:24px;height:24px;border-radius:50%;background:var(--p1);display:grid;place-items:center;font-size:15px;color:var(--t2);text-decoration:none}.ltr s.uro u{color:var(--zle)}.ltr s.usp u,.ltr s.ude u{color:var(--zar)}
.usk{display:grid;gap:7px;padding:10px 12px 11px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l2)}.usk h4{margin:0;display:flex;align-items:center;gap:8px;font:400 16px 'Russo One';color:var(--t1)}.usk h4>.i{font-size:19px;color:var(--zar);flex:none}.usk h4 small{margin-left:auto;font:14.5px 'PT Mono';color:var(--t2);white-space:nowrap}
.usk .prb{height:8px;border-radius:4px;background:#0009;overflow:hidden}.usk .prb i{display:block;height:100%;background:linear-gradient(90deg,#a9762c,var(--zar))}.usk p{margin:0;font:16px 'PT Sans Narrow';color:var(--t2)}.usk p.z{color:var(--zle)}.usk .pmc{display:flex;gap:6px;flex-wrap:wrap}.usk .pmc span{display:inline-flex;gap:5px;align-items:center;padding:2px 10px 2px 7px;border-radius:12px;background:var(--p3);font:15px 'PT Sans Narrow';color:var(--t1);cursor:help}.usk .pmc .i{color:var(--dobre)}.usk .bt{min-height:38px}
.celt{display:grid;gap:8px}.celt p{margin:0;font:16.5px/1.25 'PT Sans Narrow';color:var(--t2);display:flex;gap:8px;align-items:center}.celt p .i{flex:none;color:var(--t3);font-size:18px}.celt p.z{color:var(--zle)}.celt p.d,.celt p.d .i{color:var(--dobre)}.celt .rzb b{font:400 16px 'Russo One';color:var(--t1)}.celt .rzb span{margin-left:auto;font:15px 'PT Mono'}.celt .cbt{display:grid;gap:7px}
.tcs{display:grid;gap:7px;margin:0 0 10px;padding:12px 12px 10px;border-radius:4px;background:#0b0a0899;box-shadow:inset 0 0 0 1px var(--l2)}.tcs p{margin:0;display:flex;gap:7px;align-items:center;font:16.5px/1.2 'PT Sans Narrow';color:var(--t2)}.tcs p .i{flex:none;font-size:17px;color:var(--t3)}.tcs p.d,.tcs p.d .i{color:var(--dobre)}.tcs p.z,.tcs p.z .i{color:var(--zar)}
.tcv em{font-style:normal;white-space:nowrap}.tcv{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:7px}.tcv button{display:grid;grid-template-columns:auto 1fr;gap:1px 8px;align-items:center;min-height:50px;padding:6px 6px 6px 9px;border-radius:3px;text-align:left;background:var(--p3);color:var(--t1);box-shadow:inset 0 0 0 1px var(--l3)}.tcv button .i{grid-row:1/3;font-size:20px;color:var(--t2)}.tcv b{align-self:end;font:400 13.5px 'Russo One';white-space:nowrap}.tcv small{align-self:start;font:14.5px 'PT Mono';letter-spacing:-.03em;color:var(--t2)}.tcv .on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.tcv .on .i{color:var(--zar)}.tcv button:disabled{opacity:.45}
`;
/** Co je na úseku: jezdí se po něm, dělá na něm četa, spraví se cestou, nebo je rozbitý. */
type StavU = 'ok' | 'de' | 'sp' | 'ro';
const stavU = (a: string, b: string, U: string[]): StavU =>
  K.opraveno(a, b) ? 'ok' : K.naPraci(a, b) ? 'de' : U.includes(K.klicTrati(a, b)) ? 'sp' : 'ro';
const STAVU: Record<StavU, [string, string]> = {
  ok: ['', 'Koleje jsou v pořádku, jezdí tu vlaky.'],
  de: ['hammer', 'Četa na tom dělá.'],
  sp: ['wrench', 'Spraví se cestou a zůstane spravené.'],
  ro: ['', 'Rozbité koleje. Jede se po nich jen krokem.']
};
/** Kus linky: jeden úsek, nebo víc sousedních, které splynuly. `zl` = kolik jich je rozbitých. */
interface Kus {
  a: string;
  b: string;
  st: StavU;
  z: ReturnType<typeof K.zatarM>;
  p: ReturnType<typeof K.naPraci>;
  km: number;
  n: number;
  zl: number;
}
/** Tolik kousků se vejde na kartu tak, aby byl každý vidět a dalo se na něj ukázat. */
const VEJDE = 7;
/** Úseky cesty. Na dlouhé trati sousední ve stejném stavu splynou v jeden, jinak by linka z karty vyčnívala. */
function kusyLinky(L: string[], U: string[]): Kus[] {
  const C = L.slice(1).map((b, i): Kus => {
      const a = L[i],
        st = stavU(a, b, U);
      return { a, b, st, z: K.zatarM(a, b), p: K.naPraci(a, b), km: Math.round(K.usek(a, b)[2]), n: 1, zl: +(st !== 'ok') };
    }),
    H: StavU[] = ['ok', 'de', 'sp', 'ro'],
    spoj = (i: number) => {
      const [x, y] = [C[i], C[i + 1]];
      C.splice(i, 2, {
        ...{ a: x.a, b: y.b, st: H[Math.max(H.indexOf(x.st), H.indexOf(y.st))], z: x.z || y.z, p: x.p || y.p },
        ...{ km: x.km + y.km, n: x.n + y.n, zl: x.zl + y.zl }
      });
    },
    holy = (q: Kus) => !q.z && !q.p;
  if (C.length > VEJDE) for (let i = C.length - 2; i >= 0; i--) if (C[i].st === C[i + 1].st && holy(C[i]) && holy(C[i + 1])) spoj(i);
  // když se stavy pořád střídají, splyne to nejkratší
  while (C.length > VEJDE) {
    let k = 0,
      nej = Infinity;
    for (let i = 0; i < C.length - 1; i++) {
      const d = C[i].km + C[i + 1].km + (holy(C[i]) && holy(C[i + 1]) ? 0 : 1e5);
      if (d < nej) ((nej = d), (k = i));
    }
    spoj(k);
  }
  return C;
}
/** Která jména se pod linku vejdou, aniž by do sebe narazila. Kraje jsou vidět vždycky. */
function kteraJmena(C: Kus[]): boolean[] {
  const M = [C[0].a, ...C.map(q => q.b)],
    sir = M.map(m => (misto(m)?.cs || '').length * 6.4),
    W = 345,
    vse = C.reduce((n, q) => n + Math.max(60, q.km), 0),
    ma = M.map((_, i) => !i || i === M.length - 1),
    konec = W - sir[sir.length - 1] - 8;
  let x = 0,
    volno = sir[0] + 8;
  for (let i = 1; i < M.length - 1; i++) {
    x += (Math.max(60, C[i - 1].km) / vse) * W;
    if (x - sir[i] / 2 < volno || x + sir[i] / 2 > konec) continue;
    ma[i] = true;
    volno = x + sir[i] / 2 + 8;
  }
  return ma;
}
/** Linka z místa na místo. `sprav` = úseky, které vlak cestou spraví. */
export function linka(L: string[], sprav: [string, string][] = [], /** čím se jede: fréza a dělo si cestu uklidí */ a?: Auto | null): string {
  const C = kusyLinky(
    L,
    sprav.map(q => K.klicTrati(...q))
  );
  if (!C.length) return '';
  const jm = kteraJmena(C),
    uzel = (m: string, i: number) =>
      `<i class="${!i ? 'ty' : i === C.length ? 'ci' : zastM(m) ? 'ma' : ''}" ${T(misto(m)?.cs || '', zastM(m) ? (opravenaZ(m) ? 'Opravená zastávka.' : 'Zastávka na trati.') : '')}>${jm[i] ? `<em>${misto(m)?.cs || ''}</em>` : ''}</i>`;
  return `<div class="ltr">${uzel(L[0], 0)}${C.map((q, i) => {
    const znak = q.z ? (q.z.t === 'zavej' ? 'zavej' : 'x') : STAVU[q.st][0];
    return `<s class="u${q.z ? 'ro' : q.st}" style="flex-grow:${Math.max(60, q.km)}" ${T(
      `${misto(q.a)?.cs} – ${misto(q.b)?.cs}`,
      q.z
        ? q.z.t === 'zavej'
          ? 'Přes koleje leží závěj.' + (projede(a, q.z) ? ' Fréza ji prohrábne.' : '')
          : 'Přes koleje leží zátaras.' + (projede(a, q.z) ? ' Dělo ho rozstřílí a jede se dál.' : '')
        : q.zl && q.zl < q.n
          ? 'Kus je v pořádku a kus ne.'
          : STAVU[q.st][1],
      [
        ['délka', q.km + ' km'],
        ...(q.n > 1 ? [['úseků', q.zl && q.zl < q.n ? `${q.n}, rozbitých ${q.zl}` : q.n] as [string, string]] : []),
        ...(q.p ? [['hotovo', kdyCeta(q.p)] as [string, string]] : [])
      ]
    )}>${znak ? `<u>${ic(znak)}</u>` : ''}</s>${uzel(q.b, i + 1)}`;
  }).join('')}</div>`;
}
/** Kdy je četa hotová: vždycky o půlnoci. */
export const kdyCeta = (p: { do: number }): string => {
  const d = p.do - 1 - dayN();
  return d <= 0 ? 'dnes o půlnoci' : d === 1 ? 'zítra o půlnoci' : 'za ' + dni(d);
};
/** Co na úseku přiloží ruku k dílu. */
const pomoc = (P: K.Pomoc[]) =>
  P.length
    ? `<div class="pmc">${P.map(p => `<span ${T(p.cs, p.t, p.mat ? [['materiálu míň', '−' + Math.round(p.mat * 100) + ' %']] : [])}>${ic(p.ic)}${p.cs}</span>`).join('')}</div>`
    : '';
/** Tlačítko, které pošle četu, i s tím, proč to nejde. */
export function cetaHtml(a: string, b: string): string {
  const c = K.cenaUseku(a, b),
    m = K.mzda(a, b),
    ne = K.nejdeCeta(a, b);
  return `<button class="bt ${ne ? '' : 'g'}" data-ceta="${a}|${b}" ${ne ? 'disabled' : ''} ${T(
    'Poslat četu',
    ne
      ? ne + '.'
      : m
        ? 'Vlastní lidi na to nemáš, najmeš železničáře. Trať pak zůstane spravená.'
        : 'Tvoji lidé to spraví bez tebe. Trať pak zůstane spravená.',
    [['hotovo za', dni(c.dni)], ...(m ? [['mzda', castka(m)] as [string, string]] : [['lidí', K.cetaLidi(a, b)] as [string, number]])]
  )}>${ic('people')}Poslat četu · ${dni(c.dni)}${m ? ' · ' + castka(m) : ''}</button>${ne ? `<p class="z">${ne}.</p>` : ''}`;
}
/** Celá trať dopředu: jak vypadá až na konec, co chce všechno dohromady a jedno tlačítko, které to nechá spravit najednou.
 * `sprav` = úseky, které si vlak spraví cestou sám. */
export function celaHtml(L: string[], sprav: [string, string][] = []): string {
  const t = K.celaTrat(L),
    cil = misto(L[L.length - 1])!.cs,
    P = t.prace.sort((a, b) => a.do - b.do),
    posl = P[P.length - 1];
  if (!t.U.length && !P.length) return `<div class="celt">${linka(L)}<p class="d">${ic('check')}Celá trať je spravená, jezdí tu vlaky.</p></div>`;
  const vse = K.cenaVice(t.U),
    kus = t.na && t.na < t.U.length ? K.cenaVice(t.U.slice(0, t.na)) : null,
    ne = t.na < t.U.length ? K.chybiVice(t.U) : '',
    mzdy = (m: number) => (m ? ' · ' + castka(m) : ''),
    tl = (n: number, c: { dni: number; mzda: number }, cs: string, g: boolean) =>
      `<button class="bt ${g ? 'g' : ''}" data-cety="${n}" ${T(
        'Poslat čety',
        'Na každém úseku dělá jedna, všechny najednou. Trať pak zůstane spravená napořád.',
        [['úseků', n], ['celá hotová za', dni(c.dni)], ...(c.mzda ? [['mzda', castka(c.mzda)] as [string, string]] : [])]
      )}>${ic('people')}${cs} · ${dni(c.dni)}${mzdy(c.mzda)}</button>`;
  return `<div class="celt">${linka(L, sprav)}
  <p class="rzb">${ic('kolej')}${t.U.length ? `<b>Rozbité ${t.U.length === t.n ? (t.n > 1 ? 'všechny ' + mn(t.n, 'úsek', 'úseky', 'úseků') : 'celé') : `${t.U.length} ${ze(t.n)} ${t.n}`}</b><span>${Math.round(t.km)} km</span>` : `<b>Všechno se spravuje</b>`}</p>
  ${P.length ? `<p>${ic('hammer')}${P.length > 1 ? mn(P.length, 'četa pracuje', 'čety pracují', 'čet pracuje') : `Četa dělá na úseku ${misto(P[0].a)!.cs} – ${misto(P[0].b)!.cs}`}, ${P.length > 1 ? 'poslední ' : ''}hotovo ${kdyCeta(posl)}.</p>` : ''}
  ${
    t.U.length
      ? `${zdrojeHtml(vse.co, true)}<div class="cbt">${
          t.na === t.U.length
            ? tl(t.na, vse, t.U.length > 1 ? 'Spravit celou trať' : `Spravit trať`, true)
            : `${kus ? tl(t.na, kus, `Spravit ${t.na === 1 ? 'první úsek' : `první ${t.na} úseky`}`, false) : ''}<p class="z">Na ${t.U.length > 1 ? 'celou trať' : 'opravu'} ${ne}.</p>`
        }</div>`
      : `<p class="d">${ic('check')}Až dodělají, dojedeš až do cíle: ${cil}.</p>`
  }</div>`;
}
/** „ze 3“, „z 5“ */
const ze = (n: number) => ([2, 3, 4, 6, 7].includes(n) ? 'ze' : 'z');
const naDny = (d: number) =>
  d < 1
    ? `+${Math.max(1, Math.round(d * 24))} h`
    : `+${d < 5 && Math.round(d * 10) % 10 ? String(Math.round(d * 10) / 10).replace('.', ',') + ' dne' : dni(Math.round(d))}`;
/**
 * Trať na kartě cíle: jak vypadá celá cesta a obě možnosti, jak ji dát do pořádku. Buď si ji vlak spraví cestou, nebo ji napřed spraví čety.
 * `o` = co by se spravilo cestou, i když to hráč zrovna nechce; `zap` = chce to.
 */
export function tratCesty(c: Cesta, o: OpravaC | undefined, zap: boolean): string {
  if (!c.pres || c.pres.length < 2) return '';
  const vlastni = !!c.auto && !jeSpoj(c.auto),
    t = K.celaTrat(c.pres),
    P = t.prace.sort((a, b) => a.do - b.do),
    vz = linka(c.pres, zap && vlastni ? c.oprava?.U : [], c.auto);
  if (!vlastni || (!t.U.length && !P.length)) return `<div class="tcs">${vz}</div>`;
  const vse = K.cenaVice(t.U),
    n = t.U.length,
    spr = zap && o ? o.U.length : 0,
    dal = ['drezina', 'motorova'].includes(c.auto!.t) ? 'drezínu přes díry přeneseš' : 'pojede se krokem',
    kolik = n === t.n ? (n > 1 ? 'Všechny ' + mn(n, 'úsek', 'úseky', 'úseků') : 'Trať') : mn(n, 'úsek', 'úseky', 'úseků'),
    veta = !n
      ? ''
      : spr >= n
        ? `<p class="d">${ic('wrench')}Cestou se spraví ${n === t.n ? (n > 1 ? 'celá trať' : 'i trať') : mn(n, 'úsek', 'úseky', 'úseků')}.</p>`
        : spr
          ? `<p class="z">${ic('wrench')}Materiál stačí na ${mn(spr, 'úsek', 'úseky', 'úseků')} ${ze(n)} ${n}, dál ${dal}.</p>`
          : `<p class="z">${ic('kolej')}${kolik} ${n > 1 && n < 5 ? 'jsou rozbité' : n > 1 ? 'je rozbitých' : t.n > 1 ? 'je rozbitý' : 'je rozbitá'}, ${dal}.</p>`,
    na = t.na,
    cety = na ? K.cenaVice(t.U.slice(0, na)) : vse,
    ceka = P.length
      ? `<p>${ic('hammer')}${P.length > 1 ? mn(P.length, 'četa pracuje', 'čety pracují', 'čet pracuje') : 'Četa pracuje'}, hotovo ${kdyCeta(P[P.length - 1])}. Vlak si cestou počká.</p>`
      : '';
  return `<div class="tcs">${vz}${veta}${ceka}${
    n
      ? `${zdrojeHtml(vse.co, true)}<div class="tcv"><button class="${zap && o ? 'on' : ''}" data-opr ${o ? '' : 'disabled'} ${T(
          'Spravit cestou',
          o ? 'Vlak trať spraví, jak po ní pojede. Zůstane spravená napořád.' : `Není z čeho: ${K.chybiVice([t.U[0]]) || 'chybí materiál'}.`,
          o
            ? [
                ['úseků', o.U.length],
                ['zdrží', naDny(o.dni).slice(1)],
                ...(o.jerab ? [['jeřáb ušetří', naDny(o.jerab).slice(1)] as [string, string]] : []),
                ...o.pom.map(p => ['pomůže', p.cs] as [string, string])
              ]
            : []
        )}>${ic('wrench')}<b>Spravit cestou</b><small>${o ? naDny(o.dni) : 'není z čeho'}</small></button><button data-cety="${na}" ${na ? '' : 'disabled'} ${T(
          'Poslat čety napřed',
          na
            ? `Spraví ${na === n ? (n > 1 ? 'všechno' : 'to') : `první ${mn(na, 'úsek', 'úseky', 'úseků')}`} bez tebe. Mezitím si dělej, co chceš, a pojedeš pak naplno.`
            : K.chybiVice([t.U[0]]) + '.',
          na ? [['úseků', na], ['hotovo za', dni(cety.dni)], ...(cety.mzda ? [['mzda', castka(cety.mzda)] as [string, string]] : [])] : []
        )}>${ic('people')}<b>Poslat čety</b><small>${na ? dni(cety.dni) + (cety.mzda ? `, <em>${castka(cety.mzda)}</em>` : '') : K.chybiVice([t.U[0]]) || 'nejde to'}</small></button></div>`
      : ''
  }</div>`;
}
/** Klik na tlačítko z `celaHtml`: pošle čety. Vrátí, jestli se něco stalo. */
export function posliCety(ui: { toast(t: string, i?: string, k?: number): void }, L: string[], n: number): boolean {
  const r = K.opravUseky(K.celaTrat(L).U.slice(0, n));
  if (r !== 'ok') return (ui.toast(r, 'kolej', -1), false);
  audio.sfx('build');
  ui.toast(n > 1 ? 'Čety vyrazily na trať' : 'Četa vyrazila na trať', 'kolej', 1);
  return true;
}
/** Kus trati: co chce na opravu, odkud se to vezme a kdo ji spraví. Když na ní už někdo dělá, tak jak je daleko. */
export function usekHtml(a: string, b: string): string {
  const c = K.cenaUseku(a, b),
    p = K.naPraci(a, b),
    hl = (i: string) => `<h4>${ic(i)}${misto(a)!.cs} – ${misto(b)!.cs}<small>${Math.round(c.km)} km</small></h4>`;
  if (K.opraveno(a, b)) return `<div class="usk">${hl('kolej')}<p>Jezdí tu vlaky.</p></div>`;
  if (p) {
    const cel = Math.max(1, p.do - 1 - (p.od ?? p.do - 1 - c.dni)),
      h = Math.max(0.04, Math.min(1, 1 - K.cetaZa(p) / cel));
    return `<div class="usk">${hl('hammer')}<div class="prb"><i style="width:${Math.round(h * 100)}%"></i></div><p>Četa na tom dělá, hotovo ${kdyCeta(p)}.</p></div>`;
  }
  return `<div class="usk">${hl('kolej')}${zdrojeHtml(c.co, true)}${pomoc(c.pom)}${cetaHtml(a, b)}</div>`;
}
