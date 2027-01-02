// Hrnec: vlevo suroviny, uprostřed kotlík se třemi místy, vpravo zápisník s recepty.
import { mn } from '../core/rod';
import type { Ui } from './ui';
import { S, um, type St } from '../core/state';
import { ITEMS } from '../data/items';
import { ic, im, sg, coUdela, stitky } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { BRECKA, coZToho, DRUHY, JIDLA, Jidlo } from '../data/kuchyne';
import { bylaBrecka, davky, jeSnih, odKohoCs, ohen, porceZ, porci, rozpustSnih, ucinkyJidla, slozky, uvarVic, zasoby } from '../game/hrnec';
import { tady } from '../game/stanice';
import { UCINKY } from '../data/ucinky';
export const HRNCSS = `
.hr{width:min(1080px,calc(100vw - 60px));height:min(640px,calc(100vh - 110px));display:grid;grid-template-rows:auto 1fr;gap:10px}.hr .te{display:grid;grid-template-columns:270px 1fr 290px;gap:12px;min-height:0}.hr .su{overflow:auto;scrollbar-gutter:stable;border-radius:4px;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px;align-content:start}.hr .su button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 2px;border-radius:4px;background:var(--kar2);box-shadow:inset 0 0 0 1px var(--l3);color:var(--t1);position:relative}.hr .su button:hover{background:var(--p4)}.hr .su .im{width:50px;height:50px}.hr .su b{font:400 12px/1 'Russo One';text-align:center;min-height:22px}.hr .su .n{position:absolute;right:4px;top:3px;font:400 13px 'Russo One';color:var(--zar)}.hr .su small{font:13px 'PT Mono';color:#b6a67f}.hr .su button.vy{opacity:.35}
.hr .ko{position:relative;border-radius:4px;overflow:hidden;background:radial-gradient(circle at 50% 108%,#a8481a 0,#4a2010 26%,var(--p1) 62%);box-shadow:inset 0 0 0 1px var(--l2);display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 14px 16px}.hr .kt{position:relative;width:310px;height:210px;margin-bottom:12px}.hr .kt::before{content:'';position:absolute;inset:26px 0 0;background:radial-gradient(ellipse at 50% 0,#605c54,var(--p3) 58%,var(--p1));border-radius:14px 14px 130px 130px;box-shadow:inset 0 -18px 34px #0009,inset 10px 0 22px #ffffff1c,0 18px 30px #000a}.hr .kt::after{content:'';position:absolute;left:-10px;right:-10px;top:14px;height:44px;border-radius:50%;background:radial-gradient(ellipse at 50% 62%,var(--polevka,var(--p3)) 58%,#706c64 60%,var(--p4) 74%);box-shadow:0 3px 8px #000a}.hr .mis{position:absolute;left:0;right:0;top:-40px;display:flex;justify-content:center;gap:12px;z-index:2}.hr .mis button{width:78px;height:78px;border-radius:50%;background:#0b0b08cc;box-shadow:inset 0 0 0 2px var(--l3),0 4px 12px #000a;display:grid;place-items:center;color:var(--t2);font-size:30px}.hr .mis button .im{width:64px;height:64px}.hr .mis button.ma{box-shadow:inset 0 0 0 2px #c9a24a,0 4px 12px #000a}.hr .pa{position:absolute;left:50%;bottom:215px;width:0;height:0;z-index:1}.hr .pa i{position:absolute;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle,#ffffff2e,#fff0 70%);animation:hrp 4.2s linear infinite}@keyframes hrp{from{transform:translate(var(--x),0) scale(.5);opacity:0}20%{opacity:1}to{transform:translate(calc(var(--x)*1.7),-190px) scale(2.2);opacity:0}}
.hr .vs{position:absolute;left:0;right:0;top:16px;text-align:center;z-index:3;padding:0 20px}.hr .vs h3{font-size:26px;color:var(--t1);text-shadow:0 2px 6px #000}.hr .vs .uc{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:7px}.hr .vs .uc span{display:inline-flex;gap:5px;align-items:center;padding:4px 10px;border-radius:11px;background:#0b0b08d0;font:16px 'PT Sans Narrow';color:var(--t1)}.hr .vs .uc svg{font-size:18px;color:var(--zar)}.hr .ko .bt{min-width:220px;justify-content:center;min-height:46px}.hr .ko .du{color:var(--zar);font:16px 'PT Sans Narrow';margin-bottom:6px}
.hr .za{overflow:auto;border-radius:4px;padding:10px 12px;display:flex;flex-direction:column;gap:4px}.hr .za h3{font-size:17px;color:var(--t1);margin-bottom:4px}.hr .za h3 small{font:14px 'PT Mono';color:#b6a67f}.hr .za button{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:4px 7px;border-radius:3px;color:var(--t1);text-align:left;min-height:34px}.hr .za button:hover{background:var(--kar2)}.hr .za>button{flex:none}.hr .za .udl{grid-column:1/3;margin:-5px 0 3px}.hr .vs h3 small{font:15px 'PT Mono';color:#b6a67f}.hr .za b{font:400 15px 'Russo One'}.hr .za h4{font:400 15px 'Russo One';color:var(--t2);margin:7px 0 1px}.hr .za h4 small{font:14px 'PT Mono';color:#b6a67f}.hr .za p{font:14.5px/1.3 'PT Mono';color:var(--t2);margin:2px 0}.hr .nz{display:grid;grid-template-columns:1fr 1fr;gap:5px}.hr .za .nz .it,.hr .za .nz i{width:26px;height:26px;display:grid;place-items:center;border-radius:3px;background:var(--kar2);font-size:16px;color:var(--t2)}.hr .za .nz button{display:flex;gap:4px;justify-content:center;background:#1d1b140d;box-shadow:inset 0 0 0 1px #2a1c0a24}.hr .za .nz button:hover{background:var(--kar2)}.hr .za .nz .kolik{font:14px 'PT Mono';color:#b6a67f;align-self:center;margin-left:4px}.hr .za .nz .q{background:none;box-shadow:inset 0 0 0 1px #211c1366;color:#b2a27c;font:15px 'PT Mono'}.hr .za button.jd b{color:var(--dobre)}.hr .za .sr{display:flex;gap:3px}.hr .za .sr .it,.hr .za .sr i{width:26px;height:26px;display:grid;place-items:center;border-radius:3px;background:var(--kar2);font-size:16px;color:var(--t2)}
.hr .vce{display:flex;gap:6px;justify-content:center;margin-top:-4px}.hr .vce button{min-width:58px;height:34px;border-radius:3px;font:400 15px 'Russo One';color:var(--t1);background:#3a3425e0;box-shadow:inset 0 0 0 1px var(--l3)}.hr .vce button:hover{background:#464032}
@media(max-width:900px){.hr .za .nz{grid-template-columns:repeat(2,minmax(0,1fr))}.hr{height:auto;grid-template-columns:minmax(0,1fr)}.hr .hl{flex-wrap:wrap;padding-right:44px}.hr .su{max-height:178px}.hr .te{grid-template-columns:minmax(0,1fr);grid-auto-rows:max-content;overflow:auto;max-height:calc(100vh - 150px)}.hr .ko{min-height:390px}}
`;
const BARVA: Record<string, string> = {
  maso: '#5a2a16',
  ryba: '#6a5a34',
  koren: '#7a2f1c',
  zrno: '#8a713c',
  tuk: '#7a5a26',
  sladke: '#6a3a1a',
  koreni: '#5a5a24',
  alkohol: '#5a1a22'
};
export function hrnec(ui: Ui, L0: string[] = []) {
  const G = ui.G,
    ho = ui.win('hrnec', '<div class="hr"></div>').firstElementChild as HTMLElement;
  let L: string[] = [...L0],
    posl: Jidlo | null = null,
    /** jedna hotová porce z poslední várky */ hotova: St | null = null;
  /** Co jídlo udělá: kolik zasytí a zahřeje, a co s hráčem udělá navíc. */
  const udela = (j: Jidlo, p: St) =>
    stitky(p) +
    ucinkyJidla(j)
      .map(([a, b]) => `<span>${ic(j.e.map(e => UCINKY[e[0]]).find(u => u.cs === a)?.ic || 'check')}${a} ${b}</span>`)
      .join('');
  const pocet = (i: string) => L.filter(x => x === i).length,
    surovina = (t: string): string => {
      // obrázek pro kousek receptu: konkrétní věc, nebo ikona druhu
      if (t === '*') return '';
      if (t[0] === '=') {
        const M = t.slice(1).split('/'),
          i = M.find(x => Z.some(z => z.i === x && z.n > 0)) || M[0];
        return `<span class="it s">${im(i)}</span>`;
      }
      const d = t.split('/')[0] as 'maso';
      return `<i ${T(DRUHY[d][0])}>${ic(DRUHY[d][1])}</i>`;
    },
    doplni = (j: Jidlo) => slozky(j, Z);
  let Z = zasoby(G);
  /** Co z domácích zásob se hodí na tohle místo receptu. */
  const mam = (t: string) =>
    Z.filter(z => z.n > 0)
      .map(z => z.i)
      .find(i => (t[0] === '=' ? t.slice(1).split('/').includes(i) : t.split('/').includes(ITEMS[i].druh || '')));
  /** Kolik toho ještě jde přidat. Sekera stačí jedna, nerozvaří se. */
  const volno = (i: string, n: number) => (i === 'sekera' ? Math.min(1, n) : n) - pocet(i);
  /** Dovednost může během vaření přeskočit přes třicítku a další várka dá víc. */
  const skoro = (k: number) => S.dov.var < 30 && S.dov.var + k * 2 >= 30 && !um('varTri');
  /** Kolikrát po sobě jde uvařit to, co je v hrnci. Sekera se nerozvaří. */
  const surovin = () =>
      L.length ? Math.min(...[...new Set(L)].filter(i => i !== 'sekera').map(i => Math.floor((Z.find(z => z.i === i)?.n || 0) / pocet(i))), 20) : 0,
    kolikrat = () => davky(G as any, surovin()).n;
  const kresli = () => {
    Z = zasoby(G);
    L = L.filter((i, k) => Z.some(z => z.i === i && z.n > L.slice(0, k).filter(x => x === i).length));
    const na = ohen(G),
      j = coZToho(L),
      zn = j && (S.hrnec.includes(j.id) || j.id.startsWith('z_')),
      d = L.map(i => ITEMS[i].druh).filter(Boolean)[0],
      N = JIDLA.filter(x => !x.id.startsWith('z_')),
      umi = N.filter(x => S.hrnec.includes(x.id)),
      ne = N.filter(x => !S.hrnec.includes(x.id) && x.id !== 'sekyrka'),
      jde = ne.filter(x => mam(x.z[0])),
      // jedna karta pro každou surovinu, která něco načne; kolik jídel z ní vede, je na ní napsané
      napady = [...jde.reduce((m, x) => m.set(mam(x.z[0])!, [...(m.get(mam(x.z[0])!) || []), x]), new Map<string, typeof jde>())];
    ho.innerHTML = `<div class="hl" style="display:flex;gap:12px;align-items:center"><h2>${ic('kotlik').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} HRNEC</h2><span class="tag" ${T(
      'Vaření ' + Math.floor(S.dov.var),
      'Lepší kuchař uvaří víc porcí a jídlo drží déle.',
      [
        ['ze dvou surovin', mn(porci(2), 'porce', 'porce', 'porcí')],
        ['ze tří surovin', mn(porci(3), 'porce', 'porce', 'porcí')]
      ]
    )}>${ic('cook')}${Math.floor(S.dov.var)}</span><span class="tag">${ic(na === 'varic' ? 'fire' : 'fire')}${na === 'kamna' ? 'kamna' : na === 'sud' ? 'oheň v sudu' : na === 'varic' ? 'lihový vařič' : tady(G as any, 'kamna') ? 'chybí dřevo nebo uhlí' : 'není na čem vařit'}</span>${
      jeSnih()
        ? `<button class="tb" data-sn="1" style="margin:0 34px 0 auto" ${na ? '' : 'disabled'} ${T('Rozpustit sníh', 'Kastrol sněhu z ulice dá jednu láhev vody.', [['trvá', na === 'kamna' ? '20 min' : '30 min']], na ? '' : tady(G as any, 'kamna') ? 'Do kamen chybí dřevo nebo uhlí.' : 'Není na čem vařit.')}>${ic('vlocka')}Rozpustit sníh</button>`
        : ''
    }</div><div class="te"><div class="su pp">${
      Z.map(z => {
        const dr = ITEMS[z.i].druh,
          zb = volno(z.i, z.n);
        return `<button data-i="${z.i}" class="${zb > 0 && L.length < 3 ? '' : 'vy'}" ${
          z.c
            ? T(ITEMS[z.i].cs, 'Náklad svěřený na převoz do hrnce nejde.', [
                ['tvoje', z.n],
                ['svěřené', z.c]
              ])
            : ''
        }>${im(z.i)}<span class="n">${zb}</span><b>${ITEMS[z.i].cs}</b><small>${z.c && !z.n ? 'svěřené' : dr ? DRUHY[dr][0] : z.i === 'voda' ? 'voda' : '?'}</small></button>`;
      }).join('') || `<p class="mono" style="grid-column:1/-1;color:var(--t2)">Nic k jídlu.</p>`
    }</div><div class="ko" style="--polevka:${(d && BARVA[d]) || '#2c2016'}"><div class="vs">${
      posl
        ? `<h3>${posl.cs}</h3><div class="uc">${posl === BRECKA ? `<span>${ic('otrava')}radši nejíst</span>` : udela(posl, hotova!)}</div>`
        : j
          ? zn
            ? `<h3>${j.cs} <small>${mn(porci(L.length), 'porce', 'porce', 'porcí')}</small></h3><div class="uc">${udela(j, porceZ(j, L))}</div>`
            : bylaBrecka(L)
              ? `<h3>Z toho už byla břečka</h3><div class="uc"><span>${ic('otrava')}radši přidej něco jiného</span></div>`
              : `<h3>Něco nového</h3><div class="uc"><span>${ic('dice')}uvař a uvidíš</span></div>`
          : `<h3 style="opacity:.6">${L.length ? 'Ještě něco' : 'Co dnes?'}</h3>`
    }</div>${L.length || posl ? `<div class="pa">${[-60, -20, 25, 62].map((x, i) => `<i style="--x:${x}px;left:${x - 23}px;animation-delay:${-i * 1.1}s"></i>`).join('')}</div>` : ''}<div class="kt"><div class="mis">${[0, 1, 2].map(k => `<button data-o="${k}" ${L[k] ? 'class="ma"' : 'disabled'} ${L[k] ? T(ITEMS[L[k]].cs, 'Klikem ji z hrnce vyndáš.') : T('Volné místo', 'Klikni vlevo na surovinu.')}>${L[k] ? im(L[k]) : ic('plus')}</button>`).join('')}</div></div>${na ? '' : `<div class="du">Chce to kamna, oheň v sudu, nebo vařič.</div>`}<button class="bt ${j && na ? 'g' : ''}" data-va="1" ${j && na ? '' : `disabled ${T('Uvařit', !na ? (tady(G as any, 'kamna') ? 'Do kamen chybí dřevo nebo uhlí.' : 'Není na čem: chce to kamna, oheň v sudu, nebo vařič.') : 'Napřed dej něco do hrnce. Suroviny jsou vlevo.')}`}>${ic('fire')}${posl && L.length ? 'Uvařit znovu' : 'Uvařit'}${j && j !== BRECKA ? ` · ${porci(L.length)}×` : ''}</button>${
      j && na && kolikrat() > 1 && zn
        ? `<div class="vce">${[...new Set([2, 5, kolikrat()])]
            .filter(k => k <= kolikrat() && k <= 20)
            .map(k => {
              const V = davky(G as any, k),
                dal = na !== 'kamna' ? '' : V.kamna < k ? ` Topivo stačí na ${V.kamna}, zbytek se dovaří na vařiči.` : k < 20 && k < surovin() && k === kolikrat() ? ' Na víc není čím topit.' : ''; // prettier-ignore
              return `<button data-va="${k}" ${T(`${k}× za sebou`, `${skoro(k) ? 'Nejméně ' : ''}${mn(porci(L.length) * k, 'porce', 'porce', 'porcí')}, ${V.min} minut.${dal}`)}>${k}×</button>`;
            })
            .join('')}</div>`
        : ''
    }</div><div class="za pp"><h3>${ic('zapisnik').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-2px"')} Zápisník <small>${umi.length}/${N.length}</small></h3>${umi
      .map(x => {
        const m = doplni(x);
        const e = porceZ(x, m);
        return `<button data-j="${x.id}" class="${m ? 'jd' : ''}" ${T(x.cs, (odKohoCs(x.id) ? odKohoCs(x.id) + ' ' : '') + (m ? 'Klik vloží suroviny.' : 'Něco chybí. Čísla jsou z obvyklých surovin.'), [...coUdela(e).map(([, a, b]) => [a, sg(b)] as [string, string]), ...ucinkyJidla(x)])}><b>${x.cs}${S.odKoho?.[x.id] ? `<i class="odk">${S.odKoho[x.id].jm.split(' ')[0]}</i>` : ''}</b><span class="sr">${m ? m.map(i => `<span class="it s">${im(i)}</span>`).join('') : x.z.map(surovina).join('')}</span><span class="udl">${stitky(e, false)}</span></button>`;
      })
      .join('')}${umi.length ? '' : '<p>Sem se zapisují objevené recepty. Obyčejná jídla jako guláš umíš od začátku.</p>'}${
      napady.length
        ? `<h4>Zkus uvařit <small>první surovinu znáš</small></h4><div class="nz">${napady
            .map(
              ([kl, X]) =>
                `<button data-zk="${kl}" ${T(X.length > 1 ? mn(X.length, 'neznámé jídlo', 'neznámá jídla', 'neznámých jídel') : 'Neznámé jídlo', `Klikem dáš do hrnce: ${ITEMS[kl].cs}. Zbytek uhodni, nebo se někoho zeptej.`)}><span class="it s">${im(kl)}</span><i class="q">?</i>${X.every(x => x.z[2] === '*') ? '' : '<i class="q">?</i>'}${X.length > 1 ? `<b class="kolik">${X.length}×</b>` : ''}</button>`
            )
            .join('')}</div>`
        : ''
    }${ne.length > jde.length ? `<p>${mn(ne.length - jde.length, 'další jídlo chce', 'další jídla chtějí', 'dalších jídel chce')} něco, co nemáš.</p>` : ''}</div></div>`;
  };
  ho.onclick = ev => {
    ev.stopPropagation();
    const f = (q: string) => (ev.target as HTMLElement).closest(q) as HTMLButtonElement | null;
    let x = f('.su [data-i]');
    const y = [ho.querySelector('.su')?.scrollTop || 0, ho.querySelector('.za')?.scrollTop || 0];
    if (x) {
      const b = x.closest('button')!;
      if (b.classList.contains('vy')) {
        // plný hrnec mlčel a hráč nevěděl, proč klikání nic nedělá
        audio.sfx('locked', { vol: 0.4 });
        return ui.toast(
          L.length >= 3
            ? 'V hrnci je místo na tři věci. Klikem jednu vyndej'
            : (b as HTMLElement).dataset.i === 'sekera'
              ? 'Jedna sekera stačí'
              : `${ITEMS[(b as HTMLElement).dataset.i!].cs}: ${Z.some(z => z.i === (b as HTMLElement).dataset.i && z.c > 0) ? 'zbytek je svěřený na převoz' : 'víc nemáš'}`,
          'pot'
        );
      }
      posl = null;
      L.push((b as HTMLElement).dataset.i!);
      audio.sfx('ui_smalt', { vol: 0.5 });
    } else if ((x = f('[data-o]'))) {
      if (L[+x.dataset.o!]) L.splice(+x.dataset.o!, 1);
      // jiná směs je jiné jídlo
      posl = null;
      audio.sfx('click');
    } else if ((x = f('[data-j]'))) {
      const m = doplni(JIDLA.find(j => j.id === x!.dataset.j)!);
      if (!m) {
        audio.sfx('locked', { vol: 0.4 });
        return ui.toast('Na to teď nemáš suroviny', 'pot');
      }
      posl = null;
      L = m;
      audio.sfx('ui_smalt', { vol: 0.5 });
    } else if ((x = f('[data-zk]'))) {
      posl = null;
      L = [x.dataset.zk!];
      audio.sfx('ui_smalt', { vol: 0.5 });
    } else if ((x = f('[data-sn]'))) {
      if (x.disabled || !rozpustSnih(G)) return;
      ui.toast('+1 Voda', 'water', 1);
      ui.hud();
      G.save();
    } else if ((x = f('[data-va]')) && !x.disabled) {
      const X = [...L];
      // dovednost může vyskočit uprostřed: hlásí se, kolik porcí opravdu vzniklo
      const V = uvarVic(G, X, +x.dataset.va!);
      if (!V) return;
      const j = (posl = V.j);
      hotova = V.porce;
      ui.toast(`+${V.porci} ${j.cs}`, 'pot', j === BRECKA ? -1 : 1);
      // když zbylo z čeho, zůstane v hrnci nachystaná další dávka
      Z = zasoby(G);
      if (j === BRECKA || kolikrat() < 1) L = [];
      ui.hud();
      G.save();
    } else return;
    kresli();
    const s1 = ho.querySelector('.su'),
      s2 = ho.querySelector('.za');
    if (s1) s1.scrollTop = y[0];
    if (s2) s2.scrollTop = y[1];
  };
  kresli();
}
