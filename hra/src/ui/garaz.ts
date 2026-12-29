// Autoplac: moje auta, vraky, co je na prodej a co jde postavit. Oprava, vylepšení, náklad, odtah.
import { maDomov } from '../game/svet';
import type { Ui } from './ui';
import { S, it, um, clamp } from '../core/state';
import { ic, im, itm, el, autoIm, dni, poKliku } from './kit';
import { mojeIm } from './vagon3d';
import { audio } from '../audio/audio';
import { MESTO } from '../data/cities';
import { AUT, VYL, VylD, naSkluz, vylT } from '../data/auta';
import * as O from '../game/obchod';
import * as D from '../game/doprava';
import { dilaTu, zalozDilo } from '../game/krajove';
import type { Dilo } from '../data/krajove';
import { T } from './rozhovor';
import { castka, sDluhem, zapl } from './platba';
import { misto, kMestu } from '../data/mista';
import { soused } from '../game/dalsikraj';
import { kudyTam } from '../game/kudytam';
import { DOV } from '../data/postava';
import { TAH } from '../data/vagony';
import { nejdeNastoupit, vagTah } from '../game/souprava';
import { hotovoSt, jeStroj, slotyPro } from '../game/tuning';
import { rychlU, stupen, teploU } from '../data/tuning';
import { nastup } from '../game/jizda-vlaku';
import { vagony } from './vlak';
const cz = (v: number) => O.cz(v);
export const GARCSS = `
.gar{width:min(1200px,95vw);height:min(86vh,760px);display:grid;grid-template-rows:auto 1fr;gap:9px}.gar .plate{margin:0;display:flex;align-items:center;gap:14px;padding-right:46px}.gar .plate b{font-size:23px}.gar .plate span{margin-left:auto;font:400 19px 'Russo One'}
.gar .tl{display:grid;grid-template-columns:1fr 372px;gap:10px;min-height:0}.gar .lst{overflow:auto;padding:6px 12px 12px}.gar .lst h4{font:400 17px 'Russo One';color:var(--t2);margin:10px 0 7px;display:flex;gap:8px;align-items:center}.gar .lst h4 i{font:14px 'PT Mono';color:var(--t2);font-style:normal}
.gar .mr{display:grid;grid-template-columns:repeat(auto-fill,minmax(212px,1fr));gap:9px}
.akr{position:relative;border-radius:4px;overflow:hidden;background:var(--kar);box-shadow:inset 0 0 0 1px var(--l3),0 2px 5px #0007;text-align:left;color:var(--t1);padding:0;display:block;width:100%}.akr:hover{filter:brightness(1.13)}.akr.on{box-shadow:inset 0 0 0 2.5px #e2c26a,0 2px 7px #000a}
.akr .aft{height:112px;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 70%,#6a5d3d,var(--p3) 72%);color:var(--t1);font-size:66px}.akr .aim{height:112px;aspect-ratio:1.6}.akr b{display:block;font:400 16px 'Russo One';padding:6px 10px 0}.akr .rd{display:flex;gap:4px 9px;padding:3px 10px 8px;font:14px 'PT Mono';letter-spacing:-.3px;color:var(--t2);white-space:nowrap}.akr .rd span{display:inline-flex;gap:4px;align-items:center}.akr .rd svg{font-size:16px;color:var(--zar)}
.akr .ce{position:absolute;right:7px;top:7px;background:var(--p3);color:var(--t1);font:400 15px 'Russo One';padding:3px 8px;border-radius:3px;box-shadow:0 1px 3px #000a}.akr .ce.m{background:#a3301c;color:var(--t0)}.akr .sv{position:absolute;left:0;bottom:0;height:4px;background:#7f9a34}
.gar .bok{overflow:auto;border-radius:4px;padding:12px 14px}.gar .bok .aim{width:100%;height:auto;aspect-ratio:1.6;max-height:196px}.gar .bok .aft{height:170px;display:flex;align-items:center;justify-content:center;border-radius:4px;background:radial-gradient(ellipse at 50% 72%,#7b6b46,var(--p3) 74%);font-size:98px;color:var(--t1);overflow:hidden}
.gar .bok h3{font-size:22px;margin:9px 0 1px}.gar .bok p{font:16px 'PT Sans Narrow';color:var(--t2);margin:0 0 8px}.gar .fk{display:grid;grid-template-columns:auto auto;gap:3px 12px;margin-bottom:9px}.gar .fk div{white-space:nowrap;letter-spacing:-.3px;display:flex;gap:6px;align-items:center;font:15.5px 'PT Mono';color:var(--t2);border-bottom:1px solid #7a653655;padding:4px 0;cursor:help}.gar .fk svg{color:var(--zar);font-size:19px;flex:none}.gar .fk b{margin-left:auto;font:inherit;color:var(--t1)}.gar .fk .z b{color:var(--zle)}
.gar .slt{display:flex;gap:6px;margin:4px 0 9px;align-items:center}.gar .slt:empty{display:none}.gar .slt button,.gar .slt .m{width:52px;height:52px;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t3);font-size:26px;display:flex;align-items:center;justify-content:center}.gar .slt button.no{width:auto;height:40px;padding:0 13px;font:400 14px 'Russo One';color:var(--t2);gap:7px}.gar .slt button.no .i{font-size:17px}.gar .slt button.no.on{color:var(--zar);box-shadow:inset 0 0 0 1px #b48f45}.gar .slt .m{color:var(--zar);background:var(--p4);box-shadow:inset 0 0 0 1px #b48f38}.gar .slt button.no{color:var(--t3)}.gar .slt button:hover{color:var(--zar)}
.gar .vyl{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:6px;margin:0 0 9px}.gar .vyl button{min-height:74px;border-radius:3px;background:#14130ebb;box-shadow:inset 0 0 0 1px var(--l2);color:var(--t2);font:400 12px 'Russo One';display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;padding:3px;line-height:1.05}.gar .vyl button svg{font-size:24px;color:var(--zar)}.gar .vyl button small{font:14px 'PT Sans Narrow';color:var(--t2)}.gar .vyl button.ne{opacity:.45}
.gar .dl{display:flex;flex-wrap:wrap;gap:6px 9px;margin:2px 0 10px}.gar .dl span{display:inline-flex;gap:5px;align-items:center;font:15.5px 'PT Mono';color:var(--t2);cursor:help}.gar .dl .im{width:32px;height:32px}.gar .dl .z{color:var(--zle)}.gar .bts{display:flex;gap:8px;flex-wrap:wrap}.gar .bts .bt{flex:1 1 40%}.gar .jma{display:flex;align-items:center;gap:9px}.gar .jma button{font-size:18px;color:var(--t3);display:flex}.gar .jma button:hover{color:var(--t1)}.gar .jma input{width:100%;font:400 20px 'Russo One';color:var(--t1);background:var(--p0);border:0;border-radius:3px;padding:4px 9px;box-shadow:inset 0 0 0 1px var(--l3);user-select:text}
.gar .stv{font:400 14px 'Russo One';color:var(--t3);margin:4px 0 2px}.gar .jin{display:flex;gap:8px;flex-wrap:wrap}.gar .jin span{display:inline-flex;gap:7px;align-items:center;background:var(--kar2);box-shadow:inset 0 0 0 1px #7a653688;border-radius:3px;padding:5px 9px;font:15px 'PT Mono';color:var(--t2);cursor:help}
.gar.sam{width:min(1000px,95vw);height:min(78vh,620px)}.gar.sam .vel{border-radius:4px;overflow:hidden;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 66%,var(--p2),var(--p3) 74%);box-shadow:inset 0 0 60px #000a}.gar.sam .vel .aim{width:100%;height:auto;aspect-ratio:1.6}.gar.sam .bok>.aft{display:none}
@media(max-width:900px){.gar .tl{grid-template-columns:1fr;overflow:auto}}
`;
/** Čí to je, v nadpisu okna. Drezína ani saně nejsou auto. */
const MOJE: Record<string, string> = {
  drezina: 'MOJE DREZÍNA',
  motorova: 'MOJE DREZÍNA',
  kolo: 'MOJE KOLO',
  sane: 'MOJE SANĚ',
  sobi: 'MOJE SANĚ',
  lod: 'MOJE LOĎ',
  an2: 'MOJE LETADLO',
  parni: 'MŮJ VLAK',
  vlak: 'MŮJ VLAK',
  obrneny: 'MŮJ VLAK',
  kolos: 'MŮJ VLAK'
};
type Co = { d: 'moje' | 'vrak'; a: O.Auto } | { d: 'prodej'; n: D.NabA } | { d: 'stavba'; s: Dilo } | { d: 'postav'; t: string };
export function garaz(ui: Ui, kdo?: string) {
  const G = ui.G,
    w = ui.win('gar', '<div class="gar"></div>', {}),
    e = w.querySelector('.gar') as HTMLElement;
  // přímo u auta: jen ono samo, kupovat a prodávat se chodí na autoplac
  const stavba = /^st(av)?:/.test(kdo || ''),
    sam = !!kdo && !stavba,
    /** staví se u nádraží: jen to, co jezdí po kolejích */ trat = !!kdo?.startsWith('stav:');
  if (!kdo) audio.scene('trade');
  let vyb: string | null = kdo || null,
    vyl = false,
    /** zrovna se přepisuje jméno auta */ jmeno = false;
  const najdi = (): Co | null => {
    const s = dilaTu().find(d => 'st:' + d.t === vyb);
    if (s) return { d: 'stavba', s };
    const a = ((S.auta || []) as O.Auto[]).find(x => x.id === vyb);
    if (a) return { d: a.vrak ? 'vrak' : 'moje', a };
    if (vyb?.startsWith('stav:')) return { d: 'postav', t: vyb.slice(5) };
    const n = D.nabidkaAut().find(x => x.id === vyb);
    return n ? { d: 'prodej', n } : null;
  };
  /** Čím se tu dá vrak odtáhnout, nejsilnější auto první. */
  const utahnou = () =>
    O.autaTu()
      .filter(x => AUT[x.t].kudy === 'silnice' && x.t !== 'kolo' && !naSkluz(x.t))
      .sort((x, y) => AUT[y.t].bedny - AUT[x.t].bedny);
  // vlastní auto i s tím, co má za sebou zapřažené
  const uveze = (t: string, up: string[], id: string) => O.kapacita(S.auta?.find(a => a.id === id && a.t === t) || ({ t, up } as any)),
    kmDen = (t: string, up: string[]) => Math.round(AUT[t].km * rychlU(up)),
    rada = (t: string, up: string[], st: number, id: string) =>
      `<div class="rd"><span>${ic('crate')}${O.beden(uveze(t, up, id))}</span><span>${ic('map')}${kmDen(t, up)} km</span><span>${ic('wrench')}${Math.round(st)} %</span></div>`;
  const karta = (id: string, t: string, st: number, up: string[], vrak: boolean, cena: string, m = false, jm = AUT[t].cs, obr = autoIm(t, vrak)) =>
    `<button class="akr ${vyb === id ? 'on' : ''}" data-id="${id}"><div class="aft">${obr}</div>${cena ? `<span class="ce ${m ? 'm' : ''}">${cena}</span>` : ''}<b>${jm}</b>${rada(t, up, st, id)}<i class="sv" style="width:${clamp(st, 2, 100)}%;background:${st > 60 ? '#7f9a34' : st > 30 ? '#c69a34' : '#b8442c'}"></i></button>`;
  /** Co se opravou změní: o kolik dřív se s ním dojede tam, kam má hráč zrovna namířeno. */
  const prinese = (t: string, up: string[]): [string, string, string, string, string?][] => {
    const s = soused(),
      m = s?.tady ? undefined : s?.m,
      M = m && misto(kMestu(m));
    if (!m || !M) return [];
    const p = D.planCesty(G, m, { id: '~', t, kde: S.city, st: 100, up, nak: [] } as O.Auto),
      ted = kudyTam(m).den;
    if (p.ne || p.den > ted - 0.5) return [];
    return [
      [
        'map',
        M.cs,
        `${Math.round(ted)} → ${dni(Math.max(1, Math.round(p.den)))}`,
        'Jak dlouho tam jedeš s tím, co máš teď, a jak dlouho s ním, až bude jezdit.'
      ]
    ];
  };
  const fakta = (t: string, st: number, up: string[], extra: [string, string, string, string, string?][] = []) => {
    const A = AUT[t],
      F: [string, string, string, string, string?][] = [
        [
          'crate',
          'uveze',
          O.beden(uveze(t, up, vyb)),
          (O.lehkeLetadlo({ t }) ? O.lehkeLetadlo({ t }) + '. Naučíš se ho v Řízení. ' : '') + 'Bedna je patnáct uhlí, deset ryb nebo pět lékárniček.'
        ],
        [
          'map',
          'za den',
          kmDen(t, up) + ' km',
          `Ve sněhu ${Math.round((up.includes('pluh') ? 1 : A.snih) * 100)} %, v bahně ${Math.round((up.includes('pluh') ? 1 : A.bahno) * 100)} % rychlosti.`
        ],
        D.spotreba(t, up),
        ['cold', 'teplo', '+' + (A.teplo + teploU(up)), 'O kolik stupňů míň mrzneš na cestě.'],
        ['people', 'míst', String(A.mist), 'Kolik lidí se vejde, i s tebou.'],
        ['wrench', 'stav', Math.round(st) + ' %', 'Pod 35 % se kazí skoro pokaždé.', st < 35 ? 'z' : ''],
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
    if (c.d === 'stavba') {
      const s = c.s,
        A = AUT[s.t],
        L = [...s.kos, ...s.dil];
      return `<div class="aft">${autoIm(s.t, true)}</div><h3>${s.cs}</h3><p>${s.p}</p>${fakta(s.t, 97, s.up || [])}<h4 class="stv">Kostra</h4>${dily(s.kos)}<h4 class="stv">Potom ještě</h4>${dily(s.dil)}
      <div class="bts"><button class="bt" data-zaloz ${staci(s.kos) ? '' : 'disabled'} ${T(
        'Založit kostru',
        staci(s.kos) ? `Bude stát venku a dodělá se jako vrak: ${A.cs.toLowerCase()} od prvního šroubu.` : 'Na kostru ještě něco chybí.',
        [['celkem druhů', L.length]]
      )}>${ic('hammer')}Založit kostru</button></div>`;
    }
    if (c.d === 'prodej') {
      const n = c.n,
        A = AUT[n.t],
        pl = zapl(n.cena),
        vi = n.vada && D.vidiVadu();
      return `<div class="aft">${autoIm(n.t, false)}</div><h3>${A.cs}</h3><p>${A.t}</p>${fakta(n.t, vi ? n.st - n.vada! : n.st, n.up)}${
        n.up.length
          ? `<div class="slt">${n.up
              .filter(u => VYL[u])
              .map(u => `<span class="m" ${T(VYL[u].cs, VYL[u].t)}>${ic(VYL[u].ic)}</span>`)
              .join('')}</div>`
          : ''
      }${vi ? `<p style="color:var(--zle)">${ic('x')} Prodavač lže. Je to o ${n.vada} % horší.</p>` : ''}
      <div class="bts"><button class="bt" data-koup ${pl.jde ? '' : 'disabled '}${T('Koupit', pl.t || 'Auto bude hned tvoje.', [
        ...pl.r,
        ['máš', O.hotove(O.naUctu()), pl.jde ? 1 : -1]
      ])}>${ic('coin')}Koupit ${castka(n.cena)}</button></div>`;
    }
    if (c.d === 'postav') {
      const A = AUT[c.t],
        L = D.cenaStavby(A),
        ok = staci(L);
      return `<div class="aft">${autoIm(c.t, false)}</div><h3>${A.cs}</h3><p>${A.t}</p>${fakta(c.t, D.stavPoStavbe(), [])}${dily(L)}
      <div class="bts"><button class="bt" data-stav ${ok ? '' : 'disabled'} ${T('Postavit', ok ? 'Bude hned tvoje a postaví se na kolej u nádraží.' : 'Chybí díly. Které, je vidět nahoře.', [['zabere', D.hodinStavby(A) + ' h']])}>${ic('hammer')}Postavit</button></div>`;
    }
    const a = c.a,
      A = AUT[a.t];
    if (c.d === 'vrak') {
      const L = D.cenaVraku(a),
        tahne = O.autaTu().find(x => x.id === a.vlek),
        muze = utahnou();
      // kdo ho jednou viděl, najde ho i na mapě
      a.vi = 1;
      return `<div class="aft">${autoIm(a.t, true)}</div><h3>${A.cs}, vrak</h3><p>${A.t}</p>${fakta(a.t, a.st, a.up, prinese(a.t, a.up))}${dily(L)}${staci(L) || maDomov(G.c) ? '' : `<p>Najdeš ho na mapě: klikni na ${misto(S.city)!.cs} a uvidíš, co vzít.</p>`}
      <div class="bts"><button class="bt" data-vrak ${staci(L) ? '' : 'disabled'} ${T('Opravit vrak', staci(L) ? 'Zabere šest hodin. Lepší mechanik ho spraví líp.' : 'Chybí díly. Které, je vidět nahoře.', [['bude mít', Math.round(clamp(46 + S.dov.mec * 0.4, 46, 92)) + ' %']])}>${ic('wrench')}Opravit</button>${
        A.kudy !== 'silnice'
          ? ''
          : `<button class="bt" data-vlek ${um('rizVlek') && muze.length ? '' : 'disabled'} ${T(
              tahne ? 'Odvázat' : 'Vzít na lano',
              tahne
                ? `Teď visí za autem ${O.autoJm(tahne)}. Odvázaný zůstane stát tady.`
                : muze[0]
                  ? `Pojede za autem ${O.autoJm(muze[0])}, až odjedeš. Ve městě, kde bydlíš, ho spravíš za míň dílů.`
                  : 'Vrak odtáhneš do jiného města.',
              [],
              !um('rizVlek') ? `Naučíš se to u ${DOV.riz.cs} 25: schopnost Na laně.` : muze.length ? undefined : 'Nemáš tu auto, které by ho utáhlo.'
            )}>${ic('rope')}${tahne ? 'Odvázat' : 'Na lano'}</button>`
      }</div>`;
    }
    const n = D.cenaOpravy(a),
      m = O.poRuce('soucastky'),
      vl = jeStroj(a.t),
      // vlak má výbavu po stupních: ukáže se nejvyšší
      sl = vl
        ? slotyPro(a.t).flatMap(s => {
            const k = stupen(a.up, s.id);
            return k ? [`<span class="m" ${T(s.L[k - 1].cs, s.L[k - 1].t)}>${ic(s.ic)}</span>`] : [];
          })
        : a.up.map(u => `<span class="m" ${T(vylT(VYL[u], a.t).cs, vylT(VYL[u], a.t).t)}>${ic(VYL[u].ic)}</span>`);
    // na autě je místo pro tři úpravy
    if (a.up.length < 3 && D.vylPro(a).length)
      sl.push(
        `<button class="no ${vyl ? 'on' : ''}" data-vyl ${T(
          'Přidělat',
          D.vylPro(a)
            .map(v => vylT(v, a.t).cs)
            .join(', ') + '. Klikni a uvidíš, co to dá a z čeho to je.',
          [['přidělané', `${a.up.length} ze ${Math.min(3, a.up.length + D.vylPro(a).length)}`]]
        )}>${ic('plus')}Přidělat</button>`
      );
    return `<div class="aft">${mojeIm(a, G.view.pm)}</div><h3 class="jma">${
      jmeno
        ? `<input maxlength="16" value="${O.autoJm(a).replace(/"/g, '')}">`
        : `${O.autoJm(a)}<button data-jm ${T('Pojmenovat', 'Jméno uvidíš na mapě, na trhu i u tras.')}>${ic('note')}</button>`
    }</h3><p>${a.jm ? A.cs + '. ' : ''}${A.t}${a.bp ? ' Bez papírů.' : ''}</p>${fakta(a.t, a.st, a.up, [
      ['bag', 'náklad', a.nak.length ? O.beden(O.naplneno(a.nak)) : 'prázdné', 'Naložíš tady, doma v batohu, nebo na tržišti.'],
      ...(A.pali?.[0] === 'kanystr'
        ? [
            ['fuel', 'nádrž', Math.round((a.nad || 0) * 100) + ' %', 'Kolik zbylo z posledního kanystru. Dolívá se sama, když vyjedeš.'] as [
              string,
              string,
              string,
              string
            ]
          ]
        : [])
    ])}
    <div class="slt">${sl.join('')}</div>${
      vyl
        ? `<div class="vyl">${D.vylPro(a)
            .map(v => vylT(v, a.t))
            .map(
              v =>
                `<button data-up="${v.id}" class="${staci(v.c) ? '' : 'ne'}" ${T(
                  v.cs,
                  v.t,
                  v.c.map(([i, k]) => [it(i).cs.toLowerCase(), `${O.poRuce(i)}/${k}`] as [string, string])
                )}>${ic(v.ic)}${v.cs}<small>${v.t}</small></button>`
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
    <div class="bts">${
      TAH[a.t]
        ? `<button class="bt g" data-nast ${nejdeNastoupit(a) ? 'disabled' : ''} ${T('Nastoupit', nejdeNastoupit(a) ? nejdeNastoupit(a) + '. Koupíš ho mezi vagony.' : 'Ve vlaku se dá bydlet a jet s ním, kam vedou koleje.')}>${ic('train')}Nastoupit</button><button class="bt" data-vag ${T('Vagony', 'Spací vůz, kuchyň, dílna, kulomet… Z vlaku je pojízdný domov.', [['připojené', `${a.vag?.length || 0} z ${vagTah(a)}`]])}>${ic('vlak')}Vagony</button>${vl ? `<button class="bt" data-vyb ${T('Vylepšit', 'Stroj, kola, pancíř, houkačka, nátěr… Všechno je na vlaku vidět.', [['hotovo', hotovoSt(a).join(' z ')]])}>${ic('wrench')}Vylepšit</button>` : ''}`
        : ''
    }<button class="bt" data-nak ${T('Náklad', 'Otevře batoh a vedle něj náklad.')}>${ic('crate')}Nakládat</button><button class="bt" data-vyklad ${a.nak.length && maDomov(G.c) ? '' : 'disabled'} ${T('Vyložit', maDomov(G.c) ? 'Všechen náklad do skladu.' : 'Tady sklad nemáš. Vyložíš doma, nebo to prodej na trhu.')}>${ic('sklad')}Vyložit</button><button class="bt" data-opr ${a.st > 97 || !m ? 'disabled' : ''} ${T('Oprava', a.st > 97 ? 'Jede jako nové.' : 'Čím lepší mechanik, tím líp se povede.', [['součástek', `${Math.min(m, n)}/${n}`], ...(a.st > 97 || !m ? [] : [['bude mít', Math.round(D.poOprave(a, m)) + ' %'] as [string, string]])])}>${ic('wrench')}Opravit</button>${sam ? '' : `<button class="bt" data-pro ${a.nak.length ? 'disabled' : ''} ${T('Prodat', a.nak.length ? 'Nejdřív vylož náklad.' : a.bp ? 'Nemá papíry, vykoupí ho jen na šrot.' : 'Dostaneš hned na ruku.')}>${ic('coin')}Prodat ${cz(D.vykupAuta(a))} ₽</button>`}</div>`;
  };
  const kresli = () => {
    G.vozySem();
    const M = O.autaTu(),
      V = D.vrakyTu(),
      N = D.nabidkaAut(),
      jinde = ((S.auta || []) as O.Auto[]).filter(a => !a.vrak && (a.kde !== S.city || a.trasa)),
      B = dilaTu(),
      B1 = D.stavitelna();
    if (sam) {
      const c = najdi();
      if (!c || c.d === 'prodej' || c.d === 'stavba' || c.d === 'postav') return void (ui.zpet ? ui.zpet() : ui.close());
      e.classList.add('sam');
      e.innerHTML = `<div class="plate"><b>${c.d === 'vrak' ? 'VRAK' : MOJE[c.a.t] || 'MOJE AUTO'}</b></div><div class="tl"><div class="vel">${c.d === 'vrak' ? autoIm(c.a.t, true) : mojeIm(c.a, G.view.pm)}</div><div class="bok dk">${bok()}</div></div>`;
      return;
    }
    // stavět jde kdekoliv, nakupovat jen na autoplacu
    if (stavba) {
      const L = (t: string) => !trat || AUT[t].kudy === 'koleje',
        Mj = M.filter(a => L(a.t));
      e.innerHTML = `<div class="plate"><b>${trat ? 'POSTAVIT NA KOLEJE' : 'POSTAVIT'}</b><span>z tvého materiálu</span></div>
    <div class="tl"><div class="lst pp"><div class="mr">${B1.filter(d => L(d.id))
      .map(d => karta('stav:' + d.id, d.id, D.stavPoStavbe(), [], false, staci(D.cenaStavby(d)) ? 'máš na to' : ''))
      .join('')}${B.filter(d => L(d.t))
      .map(d => karta('st:' + d.t, d.t, staci(d.kos) ? 60 : 5, [], true, staci(d.kos) ? 'máš na to' : 'kostra'))
      .join(
        ''
      )}</div>${Mj.length ? `<h4>Už máš</h4><div class="mr">${Mj.map(a => karta(a.id, a.t, a.st, a.up, false, '', false, O.autoJm(a), mojeIm(a, G.view.pm))).join('')}</div>` : ''}</div>
    <div class="bok dk">${bok()}</div></div>`;
      return;
    }
    if (!vyb || !najdi()) vyb = M[0]?.id || V[0]?.id || N[0]?.id || null;
    e.innerHTML = `<div class="plate"><b>AUTOPLAC ${misto(S.city)!.cs.toUpperCase()}</b><span ${O.smena() ? T('Věc za věc', 'Dokud město nesvítí, rubly tu neberou. Co prodáš, za to si něco vybereš.') : ''}>${O.penizeTu()}</span></div>
    <div class="tl"><div class="lst pp">${M.length ? `<h4>Moje</h4><div class="mr">${M.map(a => karta(a.id, a.t, a.st, a.up, false, a.nak.length ? 'naloženo' : '', false, O.autoJm(a), mojeIm(a, G.view.pm))).join('')}</div>` : ''}
    ${V.length ? `<h4>Vraky<i>spravíš, je tvoje</i></h4><div class="mr">${V.map(a => karta(a.id, a.t, a.st, a.up, true, O.autaTu().some(x => x.id === a.vlek) ? 'na laně' : 'vrak', true)).join('')}</div>` : ''}
    ${
      B.length + B1.length
        ? `<h4>Postavit<i>z tvého materiálu</i></h4><div class="mr">${B1.map(d => karta('stav:' + d.id, d.id, D.stavPoStavbe(), [], false, staci(D.cenaStavby(d)) ? 'máš na to' : '')).join('')}${B.map(d => karta('st:' + d.t, d.t, staci(d.kos) ? 60 : 5, [], true, staci(d.kos) ? 'kostra' : '', false, d.cs)).join('')}</div>`
        : ''
    }
    <h4>Na prodej<i>za ${dni(D.dalsiAuta())} jiné</i></h4>${N.length ? `<div class="mr">${N.map(n => karta(n.id, n.t, n.st, n.up, false, cz(n.cena) + ' ₽')).join('')}</div>` : '<p style="color:var(--t2)">Dneska nikdo neprodává.</p>'}
    ${
      jinde.length
        ? `<h4>Jinde</h4><div class="jin">${jinde
            .map(
              a =>
                `<span ${T(O.autoJm(a), a.trasa ? 'Jezdí na trase.' : 'Čeká, až si pro něj přijdeš.', [
                  ['stav', Math.round(a.st) + ' %'],
                  ['náklad', a.nak.length ? O.beden(O.naplneno(a.nak)) : 'prázdné']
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
      vyl = jmeno = false;
      audio.sfx('click', { vol: 0.5 });
      return kresli();
    }
    if (!c) return;
    if (q.koup !== undefined && c.d === 'prodej') {
      const r = sDluhem(ui, () => D.kupAuto(c.n));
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
    if (c.d === 'postav') {
      if (q.stav === undefined) return;
      const r = D.postavVozidlo(G, c.t);
      if (r === 'ok') vyb = S.auta![S.auta!.length - 1].id;
      return hotovo(r, `${AUT[c.t].cs}: hotovo`, AUT[c.t].ic, 'svar');
    }
    if (q.zaloz !== undefined && c.d === 'stavba') {
      const r = zalozDilo(G, c.s);
      if (r === 'ok') vyb = S.auta![S.auta!.length - 1].id;
      return hotovo(r, `${c.s.cs}: kostra stojí venku`, 'hammer');
    }
    if (c.d === 'prodej' || c.d === 'stavba') return;
    if (q.vrak !== undefined) return hotovo(D.opravVrak(G, c.a), `${O.autoJm(c.a)} zase jede`, AUT[c.a.t].ic, 'motor');
    if (q.vlek !== undefined) {
      if (O.autaTu().some(x => x.id === c.a.vlek)) delete c.a.vlek;
      else {
        const t = utahnou()[0];
        if (!t) return;
        // jedno auto utáhne jeden vrak
        for (const x of S.auta as O.Auto[]) if (x.vlek === t.id) delete x.vlek;
        c.a.vlek = t.id;
      }
      audio.sfx('clank');
      return kresli();
    }
    if (q.jm !== undefined) {
      jmeno = true;
      kresli();
      const i = e.querySelector('.jma input') as HTMLInputElement;
      i.focus();
      i.select();
      const uloz = () => {
        if (!jmeno) return;
        jmeno = false;
        const v = i.value.replace(/[<>&"]/g, '').trim();
        if (v && v !== AUT[c.a.t].cs) c.a.jm = v;
        else delete c.a.jm;
        G.save();
        poKliku(() => e.isConnected && kresli());
      };
      i.addEventListener('blur', uloz);
      i.addEventListener('keydown', ev => {
        ev.stopPropagation();
        if (ev.key === 'Enter' || ev.key === 'Escape') uloz();
      });
      return;
    }
    if (q.vag !== undefined) return vagony(ui, c.a);
    if (q.vyb !== undefined) return vagony(ui, c.a, 'vybava');
    if (q.nast !== undefined) {
      ui.close();
      return void nastup(G as any, c.a);
    }
    if (q.nak !== undefined) return ui.bag(c.a.id);
    if (q.vyklad !== undefined) {
      for (const s of [...c.a.nak]) O.presunVec(c.a.id, 'sklad', s, s.n);
      return hotovo('ok', 'Vyloženo do skladu', 'crate', 'loot');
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
      return hotovo(D.vylepsiAuto(G, c.a, v), vylT(v, c.a.t).cs, v.ic);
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
