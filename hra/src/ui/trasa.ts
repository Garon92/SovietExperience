// Stálá trasa: čím, co, kam a s kým. Cesta je nakreslená tak, jak opravdu vede, a všechno ostatní řekne jedno číslo: kolik to dá za týden.
import type { Ui } from './ui';
import type { Crew } from '../core/state';
import { S, clamp, has, it, sviti } from '../core/state';
import { mn } from '../core/rod';
import { hash, rng } from '../core/rng';
import { ITEMS } from '../data/items';
import { AUT } from '../data/auta';
import { upV } from '../data/tuning';
import { zahoukej } from '../game/houkani';
import { ZBOZI } from '../data/zbozi';
import { misto } from '../data/mista';
import * as D from '../game/doprava';
import * as O from '../game/obchod';
import * as TR from '../game/trasy';
import { mujSklad, skladV, tokDne } from '../game/dvory';
import { jenProRidice, zasobaJen } from '../game/jentady';
import { audio } from '../audio/audio';
import { hrajVuz, maMotor } from '../audio/vozy';
import { autoIm, dni, el, ic, im, por } from './kit';
import { mojeIm } from './vagon3d';
import { T } from './rozhovor';
import { vozit } from './odjinud';

export const TRASACSS = `
.tro{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(884px,95vw);max-height:92vh;overflow:auto;padding:0 0 14px;border-radius:5px;pointer-events:auto;cursor:default}
.tro .zv{position:absolute;right:8px;top:8px;z-index:3}
.tro .trob{position:relative;height:158px;overflow:hidden;border-radius:5px 5px 0 0;box-shadow:inset 0 -1px 0 var(--l1)}.tro .trob svg.v{position:absolute;left:0;top:0;width:100%;height:100%}
.tro .trob .jm{position:absolute;top:12px;font:400 22px 'Russo One';color:var(--t0);text-shadow:0 1px 6px #000}.tro .trob .jm.a{left:16px}.tro .trob .jm.b{right:72px;text-align:right}
.tro .trob .trpo{position:absolute;left:0;right:0;top:15px;text-align:center;font:15px 'PT Mono';color:var(--t1);text-shadow:0 1px 5px #000}.tro .trob .trpo b{font-weight:400}.tro .trob .trpo .d{color:var(--dobre)}.tro .trob .trpo .z{color:var(--zle)}.tro .trob .trpo svg{vertical-align:-3px;font-size:17px;margin-right:5px}
.tro .trob .trvz{position:absolute;left:0;bottom:19px;width:104px;height:66px;animation:trjede 15s linear infinite;font-size:44px;color:var(--t1)}.tro .trob .trvz .aim{width:104px;height:66px}.tro .trob.vzd .trvz{bottom:62px}
.tro .trob .nk{position:absolute;display:flex;gap:2px;top:48px;height:32px;padding:0 6px;border-radius:3px;background:#0d0d0bcc;align-items:center;font:14px 'PT Mono';color:var(--t2)}.tro .trob .nk .im{width:28px;height:28px}.tro .trob .nk svg{font-size:16px;color:var(--zar)}.tro .trob .nk.t{left:19%}.tro .trob .nk.z{right:19%}
@keyframes trjede{0%{left:13%;transform:none}46%{left:74%;transform:none}50%{left:74%;transform:scaleX(-1)}96%{left:13%;transform:scaleX(-1)}100%{left:13%;transform:none}}
.tro .ra{display:grid;grid-template-columns:78px 1fr;gap:10px;align-items:start;margin:10px 18px 0}.tro .ra>span{font:16px 'PT Mono';color:var(--t2);line-height:44px}
.tro .vy{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.tro .vy+.vy{margin-top:5px}.tro .vy em{font:15px 'PT Mono';color:var(--t2);font-style:normal;display:inline-flex;gap:6px;align-items:center;min-width:104px}.tro .vy em svg{font-size:16px}
.tro .vy button{position:relative;height:44px;min-width:44px;padding:3px 9px;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 14px 'Russo One';display:inline-flex;align-items:center;justify-content:center;gap:6px}.tro .vy button.on{background:var(--onb);box-shadow:var(--ons);color:var(--zar2)}.tro .vy .im{width:34px;height:34px}.tro .vy button:has(.im){padding:3px 4px}.tro .vy button svg{font-size:19px}
.tro .voz{height:auto!important;display:grid!important;grid-template-columns:74px auto;gap:0 9px!important;padding:4px 12px 4px 6px!important;text-align:left}.tro .voz .aim{width:74px;height:47px;grid-row:1/3}.tro .voz>svg{font-size:32px!important;grid-row:1/3;justify-self:center}.tro .voz b{font:400 14px 'Russo One';align-self:end}.tro .voz small{font:14px 'PT Mono';color:var(--t2)}.tro .voz small.d{color:var(--dobre)}.tro .voz small.z{color:var(--zle)}
.tro .vy .rid{padding:3px 11px 3px 4px!important}.tro .vy .rid .por{width:36px;height:36px;border-radius:50%}
.tro .dole{display:flex;gap:14px;align-items:center;margin:14px 18px 0;padding-top:12px;border-top:1px solid var(--l1)}.tro .od{flex:1;font:400 30px/1 'Russo One';color:var(--dobre);white-space:nowrap}.tro .od small{display:inline-block;font:16px 'PT Mono';color:var(--t2);margin-left:10px}.tro .od.z{color:var(--zle)}.tro .od.n{font:17px 'PT Mono';color:var(--t1);white-space:normal}.tro .dole .bt{min-width:190px}
@media(max-width:720px){.tro .ra{grid-template-columns:1fr;gap:2px}.tro .ra>span{line-height:1.4}.tro .dole{flex-wrap:wrap}.tro .trob .nk{display:none}}
`;
const cz = (v: number) => O.cz(v),
  /** peníze se znaménkem */ rub = (n: number) => `${n < 0 ? '−' : '+'}${cz(Math.abs(Math.round(n)))} ₽`;

const cele = (r: { f(a: number, b: number): number }, a: number, b: number) => Math.floor(r.f(a, b + 1));
/** Obrázek cesty: dvě města, mezi nimi koleje, silnice, voda nebo obloha. Kde se svítí, tam svítí i okna. */
function obraz(x: string, y: string, kudy: string): string {
  const W = 820,
    Z = 128,
    voda = kudy === 'voda',
    r = rng(hash(x + y));
  let o = `<defs><linearGradient id="trn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0f17"/><stop offset="1" stop-color="#232a33"/></linearGradient></defs><rect width="${W}" height="158" fill="url(#trn)"/>`;
  for (let i = 0; i < 26; i++)
    o += `<circle cx="${cele(r, 0, W)}" cy="${cele(r, 2, 62)}" r="${r.f(0.5, 1.2).toFixed(1)}" fill="#cfd6de" opacity="${r.f(0.2, 0.7).toFixed(2)}"/>`;
  // les za cestou, nad vodou jen vzdálený břeh
  for (let q = 120; q < W - 120; q += cele(r, 9, 17)) {
    const h = voda ? cele(r, 4, 9) : cele(r, 15, 36),
      w = h * 0.36;
    o += `<path d="M${q - w} ${Z - 6}L${q} ${Z - 6 - h}L${q + w} ${Z - 6}z" fill="${voda ? '#171d25' : '#131a1c'}"/>`;
  }
  // města na obou koncích
  for (const [k, id] of [x, y].entries()) {
    const R = rng(hash(id)),
      na = sviti(id);
    let q = k ? W - 142 : 4;
    while (q < (k ? W - 6 : 134)) {
      const w = cele(R, 18, 34),
        h = cele(R, 22, 62);
      o += `<rect x="${q}" y="${Z - 6 - h}" width="${w}" height="${h}" fill="#1a1c1e"/>`;
      for (let a = q + 4; a < q + w - 4; a += 6)
        for (let b = Z - 6 - h + 5; b < Z - 13; b += 8) {
          const s = R();
          if (s < (na ? 0.55 : 0.05))
            o += `<rect x="${a}" y="${b}" width="3" height="4" fill="${na ? '#ffbf62' : '#5d7fa8'}" opacity="${na ? 0.9 : 0.6}"/>`;
        }
      q += w + cele(R, 1, 5);
    }
  }
  o += `<rect y="${Z - 6}" width="${W}" height="40" fill="${voda ? '#0f1a24' : '#14140f'}"/>`;
  if (kudy === 'koleje')
    o += `<path d="M0 ${Z + 11}H${W}" stroke="#4b3d2a" stroke-width="7" stroke-dasharray="6 9"/><path d="M0 ${Z + 8}H${W}M0 ${Z + 14}H${W}" stroke="#a7997c" stroke-width="1.8"/>`;
  else if (voda)
    for (const [d, a] of [
      [4, 0.7],
      [13, 0.45],
      [22, 0.3]
    ])
      o += `<path d="M0 ${Z + d}q10 -5 20 0t20 0${' t20 0'.repeat(40)}" fill="none" stroke="#5c7f96" stroke-width="1.4" opacity="${a}"/>`;
  else if (kudy === 'vzduch')
    o += `<path d="M90 ${Z - 20}Q${W / 2} 18 ${W - 90} ${Z - 20}" fill="none" stroke="#a7997c" stroke-width="1.6" stroke-dasharray="3 9"/>`;
  else
    o += `<path d="M0 ${Z + 11}H${W}" stroke="#2c2b28" stroke-width="15"/><path d="M0 ${Z + 11}H${W}" stroke="#8b8168" stroke-width="1.6" stroke-dasharray="16 14"/>`;
  return `<svg class="v" viewBox="0 0 ${W} 158" preserveAspectRatio="xMidYMax slice">${o}</svg>`;
}

export function trasaOkno(ui: Ui, host: HTMLElement, a0: O.Auto, x: string, y: string, hotovo: () => void) {
  const G = ui.G;
  let a = a0,
    tam = TR.SAM,
    zpet = vozit.w?.isConnected && mujSklad(x) ? vozit.z : TR.SAM,
    /** dokud si hráč nevybere sám, jede tolik stráží, kolik se vyplatí nejvíc */ straz = -1,
    rid: Crew | undefined;
  // kdo si přišel pro surovinu, tomu ji auto vozí rovnou domů do skladu
  const K: TR.Sklady = zpet === TR.SAM ? {} : { zdo: true },
    sx = mujSklad(x),
    sy = mujSklad(y),
    ridici = TR.ridiciDoma(),
    vozy = (D.cim(y).filter(q => q && !D.jeSpoj(q)) as O.Auto[]).filter(q => q.id === a0.id || !TR.jizda(G as any, q, x, y).ne),
    /** řádky, které si hráč rozbalil celé */ cele = new Set<string>(),
    /** Prvních pár, vždy s tím, co je vybrané, a tlačítko na zbytek: z nabídky nesmí nic zmizet. */
    prvnich = <X>(co: string, L: X[], n: number, vyb: X | undefined, kresli: (x: X) => string): string => {
      // jediný navíc se ukáže rovnou, tlačítko by zabralo stejně místa
      if (cele.has(co) || L.length <= n + 1) return L.map(kresli).join('');
      const V = L.slice(0, n);
      if (vyb !== undefined && L.includes(vyb) && !V.includes(vyb)) V[n - 1] = vyb;
      return V.map(kresli).join('') + `<button data-vic="${co}" ${T('Ukázat všechno')}>další ${L.length - n}</button>`;
    },
    zpet0 = ui.zpet,
    klav0 = ui.klav,
    /** co z vlastního dvora má smysl vozit: leží toho tam dost, nebo to tam přibývá */
    moje = (m: string) => {
      const L = skladV(m) || [],
        t = tokDne(S.cities[m]),
        o = new Set(Object.keys(t).filter(i => t[i] > 0));
      for (const s of L) if (!it(s).slot && s.n >= 5) o.add(s.i);
      return [...o]
        .filter(i => ITEMS[i] && !ZBOZI.some(z => z.i === i))
        .sort((p, q) => (t[q] || 0) * it(q).val - (t[p] || 0) * it(p).val || has(L, q) - has(L, p));
    },
    w = el('<div class="w pl tro"></div>'),
    zavri = () => {
      ui.zpet = zpet0;
      ui.klav = klav0;
      w.remove();
    },
    // jeden odhad projede dva týdny nanečisto: co se už spočítalo, nepočítá se znovu
    pamet = new Map<string, TR.Odhad[]>(),
    odhady = (q: O.Auto): TR.Odhad[] => {
      const k = [q.id, tam, zpet, rid?.id, JSON.stringify(K)].join('|');
      let L = pamet.get(k);
      if (!L) {
        const O0 = TR.odhad(G as any, q, x, y, tam, zpet, 0, K, rid);
        // kde nikdo nepřepadá, tam není před kým hlídat
        L = O0.klid ? [O0] : [O0, ...[1, 2, 3].map(n => TR.odhad(G as any, q, x, y, tam, zpet, n, K, rid))];
        // naložené nebo rozbité auto samo jezdit nezačne: ať je to vidět dřív než po kliknutí
        const ne = TR.nachystej(q);
        if (ne) L = L.map(o => ({ ...o, ne: o.ne || ne }));
        pamet.set(k, L);
      }
      return L;
    },
    nej = (L: TR.Odhad[]) => L.reduce((q, s, n) => (s.den > L[q].den ? n : q), 0),
    kolik = (n: number) => mn(n, 'kus', 'kusy', 'kusů');
  const zboziRada = (k: 'tam' | 'zpet', v: string, od: string, ko: string) => {
    const b = (h: string, on: boolean, t: string, co: string) => `<button data-${k}="${h}" class="${on ? 'on' : ''}" ${t}>${co}</button>`,
      ceny = (z: string): [string, string][] => [
        [misto(od)!.cs, O.znama(od, z) ? cz(O.znama(od, z)!.c) + ' ₽' : 'nevíš'],
        [misto(ko)!.cs, O.znama(ko, z) ? cz(O.znama(ko, z)!.c) + ' ₽' : 'nevíš'],
        ...(mujSklad(od) ? [['ve skladu', String(has(skladV(od) || [], O.ZB[z].i))] as [string, string]] : [])
      ],
      jen = mujSklad(ko) && jenProRidice(od),
      dvur = sx && sy ? moje(od) : [];
    return `<div class="vy">${b(
      TR.SAM,
      v === TR.SAM,
      T('Co se vyplatí', 'Řidič koupí, co se na druhém konci prodá nejlíp. Když nic, počká a nepálí palivo.'),
      ic('scales') + 'co se vyplatí'
    )}${ZBOZI.map(z => b(z.id, v === z.id, T(z.cs, '', ceny(z.id)), im(z.i))).join('')}${b('', !v, T('Nic', 'Tímhle směrem jede naprázdno.'), ic('x'))}</div>${
      dvur.length
        ? `<div class="vy"><em ${T('Z tvého dvora', 'Jezdí ze skladu do skladu, nic se neprodává.')}>${ic('sklad')}z dvora</em>${prvnich(
            k,
            dvur,
            9,
            v.slice(2),
            i => b('i:' + i, v === 'i:' + i, T(it(i).cs, 'Z tvého dvora do tvého skladu.', [['ve skladu', String(has(skladV(od) || [], i))]]), im(i))
          )}</div>`
        : ''
    }${
      jen
        ? `<div class="vy"><em ${T('Jen tam', 'Řidič to koupí a doveze ti to do skladu.')}>${ic('star')}jen tam</em>${b(
            'j:' + jen,
            v === 'j:' + jen,
            T(it(jen).cs, 'Jinde se neprodává.', [
              ['leží tam', O.ks(zasobaJen(od)) + ' ks'],
              ['za kus', cz(O.cenaKoupe(jen, 1, od)) + ' ₽']
            ]),
            im(jen)
          )}</div>`
        : ''
    }${sklady(k, v, mujSklad(od), mujSklad(ko))}`;
  };
  /** U vlastního skladu jde zboží vzít z něj, nebo do něj vyložit. */
  const sklady = (k: 'tam' | 'zpet', z: string, od: boolean, ko: boolean) => {
    if (!z || z === TR.SAM || z[1] === ':' || !(od || ko)) return '';
    const [ze, dk] = k === 'tam' ? (['sklad', 'tdo'] as const) : (['zsk', 'zdo'] as const),
      p = (q: keyof TR.Sklady, L: [string, string, string, string]) =>
        `<button data-sk="${q}" class="${K[q] ? 'on' : ''}" ${T(K[q] ? L[2] : L[0], K[q] ? L[3] : L[1], [], 'Klik: změnit.')}>${ic(K[q] ? 'sklad' : 'scales')}${K[q] ? L[2] : L[0]}</button>`;
    return `<div class="vy">${od ? p(ze, ['koupit na trhu', 'Řidič koupí zboží za aktuální cenu.', 'vzít ze skladu', 'Vozí to, co vyrobí tvůj dvůr.']) : ''}${
      ko ? p(dk, ['prodat', 'Prodá zboží za tamní cenu.', 'dát do skladu', 'Vyloží to do tvého skladu pro stroje.']) : ''
    }</div>`;
  };
  const kresli = () => {
    const L = odhady(a),
      st = straz < 0 || straz >= L.length ? nej(L) : straz,
      o = L[st],
      kudy = AUT[a.t].kudy,
      j = TR.jizda(G as any, a, x, y),
      kolo = Math.max(1, Math.round((2 * j.km) / j.v + 0.5)),
      klid = L.length === 1,
      kol = kudy === 'silnice' && !klid ? D.poKolejich(x, y) : null,
      veze = (q: TR.Odhad['tam'], ikona: string, cls: string, chce: string) =>
        chce && q.length
          ? `<div class="nk ${cls}" ${T(
              cls === 't' ? 'Teď by naložil tam' : 'Teď by naložil zpátky',
              '',
              q.map(
                k =>
                  [TR.zbCs(k.z), k.n + ' ks' + (k.sve ? '' : isFinite(k.vynos - k.cena) ? `, ${rub(k.vynos - k.cena)}` : ', cenu neznáš')] as [
                    string,
                    string
                  ]
              )
            )}>${ic(ikona)}${q
              .slice(0, 5)
              .map(k => im(TR.vecT(k.z)))
              .join('')}</div>`
          : '',
      tyden = o.den * 7,
      neznamo = o.stare === undefined && !o.ne && !o.kusu && !o.bezMzdy && !o.bezPaliva;
    w.innerHTML = `<button class="ib zv" data-ne ${T('Zavřít', '', [], 'Esc')}>${ic('x')}</button>
    <div class="trob ${kudy === 'vzduch' ? 'vzd' : ''}">${obraz(x, y, kudy)}<div class="jm a">${misto(x)!.cs}</div><div class="jm b">${misto(y)!.cs}</div>
      <div class="trpo" ${T(
        klid ? 'Klidná cesta' : 'Přepadení',
        klid
          ? kudy === 'koleje'
            ? 'Po opravené trati nikdo nepřepadá.'
            : 'Tady nikdo nepřepadá.'
          : 'Po silnici si na náklad občas někdo počká. Stráž ho ubrání.' + (kol ? ' Po trati by to jezdilo v klidu.' : '')
      )}>${cz(j.km)} km, tam a zpátky ${kolo === 1 ? 'den' : dni(kolo)}<br>${
        klid
          ? `<b class="d">${ic(kudy === 'koleje' ? 'kolej' : 'shield')}klid</b>`
          : `<b class="${o.neb > 9 ? 'z' : ''}">${ic('bandita')}${Math.max(1, Math.round(o.neb))} % za den</b>`
      }</div>
      ${veze(o.tam, 'kam', 't', tam)}${veze(o.zpet, 'zpet', 'z', zpet)}<div class="trvz">${mojeIm(a, G.view.pm)}</div></div>
    ${
      vozy.length > 1
        ? `<div class="ra"><span>čím</span><div class="vy">${prvnich('voz', vozy, 6, a, q => {
            const M = odhady(q),
              t = M[nej(M)];
            return `<button class="voz ${q === a ? 'on' : ''}" data-voz="${q.id}" ${T(O.autoJm(q), t.ne || '', [
              ['uveze', Math.round(O.kapacita(q)) + ' beden'],
              ['stav', Math.round(q.st) + ' %']
            ])}>${mojeIm(q, G.view.pm)}<b>${O.autoJm(q)}</b><small class="${t.ne || t.stare === undefined ? '' : t.den < 0 ? 'z' : 'd'}">${t.ne ? 'nejede' : t.stare === undefined ? Math.round(O.kapacita(q)) + ' beden' : rub(t.den * 7)}</small></button>`;
          })}</div></div>`
        : ''
    }
    <div class="ra"><span>tam</span><div>${zboziRada('tam', tam, x, y)}</div></div>
    <div class="ra"><span>zpátky</span><div>${zboziRada('zpet', zpet, y, x)}</div></div>
    ${
      ridici.length
        ? `<div class="ra"><span>řídí</span><div class="vy"><button class="${rid ? '' : 'on'}" data-rid="" ${T('Najatý řidič', 'Bere mzdu každý den.', [['za den', cz(TR.mzdaRidice()) + ' ₽']])}>${ic('volant')}najatý</button>${prvnich(
            'rid',
            ridici,
            5,
            rid,
            q =>
              `<button class="rid ${rid === q ? 'on' : ''}" data-rid="${q.id}" ${T(q.name, 'Mzdu nechce, ale doma chybí.', [['řízení', Math.floor(q.dov?.riz || 0)]], 'Kdo umí řídit, tomu se přepadení častěji vyhnou.')}>${por(q.por, true)}${q.name.split(' ')[0]}</button>`
          )}</div></div>`
        : ''
    }
    ${
      klid
        ? ''
        : `<div class="ra"><span>stráž</span><div class="vy">${L.map(
            (q, n) =>
              `<button data-st="${n}" class="${n === st ? 'on' : ''}" ${T(
                n ? `${n} s puškou` : 'Bez stráže',
                n ? 'Odradí je, a když ne, ubrání náklad.' : 'Co vezeš, to ti může někdo vzít.',
                [
                  ['mzda, když se jede', n * TR.MZDA + ' ₽ za den'],
                  ['přepadení za den', Math.round(q.neb) + ' %'],
                  ...(q.stare === undefined ? [] : [['za týden', rub(q.den * 7)] as [string, string]])
                ]
              )}>${n ? ic('gun').repeat(n) : 'nikdo'}</button>`
          ).join('')}</div></div>`
    }
    <div class="dole"><div class="od ${o.ne || (tyden < 0 && !o.kusu) || o.bezMzdy || o.bezPaliva ? 'z' : ''} ${o.ne || neznamo || o.bezMzdy || o.bezPaliva ? 'n' : ''}" ${T(
      o.bezMzdy ? 'Není na výplatu' : o.bezPaliva ? 'Není na palivo' : neznamo ? 'Ceny neznáš' : 'Za týden',
      o.bezMzdy
        ? 'Trasu můžeš založit, řidič ale vyjede, až na něj bude. Bere rubly i talóny ze skladu doma.'
        : o.bezPaliva
          ? 'Trasu můžeš založit, auto ale vyjede, až na cestu bude. Tankuje se za tvoje rubly.'
          : neznamo
            ? 'Kdo tam jezdí, ten ví. Dozvíš se je, až tam dojedeš, od lidí a z rádia.'
            : o.ne || `Podle cen, které znáš${o.stare ? ` (${dni(o.stare)} staré)` : ''}, i s mzdou, palivem a opravami.`,
      o.proc,
      o.uz
        ? `Už sem ${o.uz === 1 ? 'vede jedna tvoje trasa' : o.uz < 5 ? `vedou ${o.uz} tvoje trasy` : `vede ${o.uz} tvých tras`}, ceny si srážejí navzájem.`
        : ''
    )}>${
      o.ne
        ? o.ne
        : o.bezMzdy
          ? 'Řidič počká, není na výplatu.'
          : o.bezPaliva
            ? 'Auto počká, není na palivo.'
            : neznamo
              ? 'Ceny tam neznáš, řidič si poradí sám.'
              : o.kusu && !o.tam.concat(o.zpet).some(q => !q.sve)
                ? `${cz(Math.round(o.kusu))}<small>${kolik(Math.round(o.kusu)).replace(/^[\d\s\u00a0]+/, '')} za týden domů, ${rub(tyden)}</small>`
                : `${rub(tyden)}<small>za týden${o.kusu ? ` a domů ${kolik(Math.round(o.kusu))}` : ''}</small>`
    }</div><button class="bt g" data-ok ${o.ne ? 'disabled' : ''}>${ic(AUT[a.t].ic)}Rozjet trasu</button></div>`;
    straz = straz < 0 ? -1 : clamp(straz, 0, L.length - 1);
  };
  kresli();
  host.append(w);
  ui.zpet = () => (audio.sfx('close', { vol: 0.5 }), zavri(), true);
  ui.klav = () => false;
  w.addEventListener('pointerdown', ev => ev.stopPropagation());
  w.addEventListener('click', ev => {
    ev.stopPropagation();
    const b = (ev.target as HTMLElement).closest('button') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.ne !== undefined) return void (audio.sfx('close'), zavri());
    if (d.ok !== undefined) {
      const L = odhady(a),
        r = TR.zalozTrasu(G as any, a, x, y, tam, zpet, straz < 0 || straz >= L.length ? nej(L) : straz, K, rid);
      if (r !== 'ok') return ui.toast(r, 'karavana', -1);
      if (!maMotor(a.t)) hrajVuz('jed', a.t);
      else if (AUT[a.t].kudy === 'koleje') zahoukej({ ...a, up: upV(a) }, 0.8);
      else audio.sfx(AUT[a.t].kudy === 'voda' ? 'horn' : 'klakson');
      ui.toast(`${misto(x)!.cs} – ${misto(y)!.cs}: trasa jede`, 'karavana', 1);
      G.save();
      zavri();
      return hotovo();
    }
    audio.sfx('click', { vol: 0.5 });
    if (d.vic) cele.add(d.vic);
    if (d.voz) a = vozy.find(q => q.id === d.voz) || a;
    if (d.tam !== undefined) tam = d.tam;
    if (d.zpet !== undefined) zpet = d.zpet;
    if (d.st !== undefined) straz = +d.st;
    if (d.rid !== undefined) rid = ridici.find(q => q.id === d.rid);
    if (d.sk) K[d.sk as keyof TR.Sklady] = !K[d.sk as keyof TR.Sklady];
    kresli();
  });
}
