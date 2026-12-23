// Hrnec: vlevo suroviny, uprostřed kotlík se třemi místy, vpravo zápisník s recepty.
import type { Ui } from './ui';
import { S } from '../core/state';
import { ITEMS } from '../data/items';
import { ic, im } from './kit';
import { T } from './rozhovor';
import { audio } from '../audio/audio';
import { BRECKA, coZToho, DRUHY, JIDLA, Jidlo } from '../data/kuchyne';
import { ohen, porci, ucinkyJidla, uvar, zasoby } from '../game/hrnec';
import { UCINKY } from '../data/ucinky';
export const HRNCSS = `
.hr{width:min(1080px,calc(100vw - 60px));height:min(640px,calc(100vh - 110px));display:grid;grid-template-rows:auto 1fr;gap:10px}.hr .te{display:grid;grid-template-columns:270px 1fr 290px;gap:12px;min-height:0}.hr .su{overflow:auto;border-radius:4px;padding:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(74px,1fr));gap:7px;align-content:start}.hr .su button{display:flex;flex-direction:column;align-items:center;gap:2px;padding:5px 2px;border-radius:4px;background:#e9dcb4a0;box-shadow:inset 0 0 0 1px #6b572f;color:#2a1c0a;position:relative}.hr .su button:hover{background:#fbf4dd}.hr .su .im{width:50px;height:50px}.hr .su b{font:400 12px/1 'Russo One';text-align:center;min-height:22px}.hr .su .n{position:absolute;right:4px;top:3px;font:400 13px 'Russo One';color:#6b2418}.hr .su small{font:13px 'PT Mono';color:#7a6236}.hr .su button.vy{opacity:.35}
.hr .ko{position:relative;border-radius:4px;overflow:hidden;background:radial-gradient(circle at 50% 108%,#a8481a 0,#4a2010 26%,#14120f 62%);box-shadow:inset 0 0 0 1px #3b4035;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 14px 16px}.hr .kt{position:relative;width:310px;height:210px;margin-bottom:12px}.hr .kt::before{content:'';position:absolute;inset:26px 0 0;background:radial-gradient(ellipse at 50% 0,#5a5e5a,#2a2d2b 58%,#141614);border-radius:14px 14px 130px 130px;box-shadow:inset 0 -18px 34px #0009,inset 10px 0 22px #ffffff1c,0 18px 30px #000a}.hr .kt::after{content:'';position:absolute;left:-10px;right:-10px;top:14px;height:44px;border-radius:50%;background:radial-gradient(ellipse at 50% 62%,var(--polevka,#2c2016) 58%,#6a6e69 60%,#3a3d3a 74%);box-shadow:0 3px 8px #000a}.hr .mis{position:absolute;left:0;right:0;top:-40px;display:flex;justify-content:center;gap:12px;z-index:2}.hr .mis button{width:78px;height:78px;border-radius:50%;background:#0d0e0ccc;box-shadow:inset 0 0 0 2px #6b572f,0 4px 12px #000a;display:grid;place-items:center;color:#5d5a45;font-size:30px}.hr .mis button .im{width:64px;height:64px}.hr .mis button.ma{box-shadow:inset 0 0 0 2px #c9a24a,0 4px 12px #000a}.hr .pa{position:absolute;left:50%;bottom:215px;width:0;height:0;z-index:1}.hr .pa i{position:absolute;width:46px;height:46px;border-radius:50%;background:radial-gradient(circle,#ffffff2e,#fff0 70%);animation:hrp 4.2s linear infinite}@keyframes hrp{from{transform:translate(var(--x),0) scale(.5);opacity:0}20%{opacity:1}to{transform:translate(calc(var(--x)*1.7),-190px) scale(2.2);opacity:0}}
.hr .vs{position:absolute;left:0;right:0;top:16px;text-align:center;z-index:3;padding:0 20px}.hr .vs h3{font-size:26px;color:#f1e2b0;text-shadow:0 2px 6px #000}.hr .vs .uc{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:7px}.hr .vs .uc span{display:inline-flex;gap:5px;align-items:center;padding:4px 10px;border-radius:11px;background:#0b0d0bd0;font:16px 'PT Sans Narrow';color:#e6d9ae}.hr .vs .uc svg{font-size:18px;color:#e0b04a}.hr .ko .bt{min-width:220px;justify-content:center;min-height:46px}.hr .ko .du{color:#e8a05a;font:16px 'PT Sans Narrow';margin-bottom:6px}
.hr .za{overflow:auto;border-radius:4px;padding:10px 12px;display:flex;flex-direction:column;gap:4px}.hr .za h3{font-size:17px;color:#3a1c10;margin-bottom:4px}.hr .za h3 small{font:14px 'PT Mono';color:#7a6236}.hr .za button{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:4px 7px;border-radius:3px;color:#2a1c0a;text-align:left;min-height:34px}.hr .za button:hover{background:#fbf4dd90}.hr .za b{font:400 15px 'Russo One'}.hr .za button.ne{color:#8a7a55}.hr .za button.ne b{font:15px 'PT Mono'}.hr .za button.jd b{color:#3f5a18}.hr .za .sr{display:flex;gap:3px}.hr .za .sr .it,.hr .za .sr i{width:26px;height:26px;display:grid;place-items:center;border-radius:3px;background:#2a1c0a18;font-size:16px;color:#6b4a1c}
@media(max-width:900px){.hr{height:auto}.hr .te{grid-template-columns:1fr;overflow:auto;max-height:calc(100vh - 150px)}.hr .ko{min-height:390px}}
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
    posl: Jidlo | null = null;
  const pocet = (i: string) => L.filter(x => x === i).length,
    surovina = (t: string): string => {
      // obrázek pro kousek receptu: konkrétní věc, nebo ikona druhu
      if (t === '*') return '';
      if (t[0] === '=') {
        const M = t.slice(1).split('/'),
          i = M.find(x => Z.some(z => z.i === x)) || M[0];
        return `<span class="it s">${im(i)}</span>`;
      }
      const d = t.split('/')[0] as 'maso';
      return `<i ${T(DRUHY[d][0])}>${ic(DRUHY[d][1])}</i>`;
    },
    doplni = (j: Jidlo): string[] | null => {
      const zb = new Map(Z.map(z => [z.i, z.n])),
        V: string[] = [];
      for (const t of j.z) {
        if (t === '*') continue;
        const i = Z.map(z => z.i).find(
          i => (zb.get(i) || 0) > 0 && (t[0] === '=' ? t.slice(1).split('/').includes(i) : t.split('/').includes(ITEMS[i].druh || ''))
        );
        if (!i) return null;
        zb.set(i, zb.get(i)! - 1);
        V.push(i);
      }
      return V;
    };
  let Z = zasoby(G);
  const kresli = () => {
    Z = zasoby(G);
    L = L.filter((i, k) => Z.some(z => z.i === i && z.n > L.slice(0, k).filter(x => x === i).length));
    const na = ohen(G),
      j = coZToho(L),
      zn = j && (S.hrnec.includes(j.id) || j.id.startsWith('z_')),
      d = L.map(i => ITEMS[i].druh).filter(Boolean)[0],
      N = JIDLA.filter(x => !x.id.startsWith('z_')),
      umi = N.filter(x => S.hrnec.includes(x.id)),
      ne = N.filter(x => !S.hrnec.includes(x.id) && x.id !== 'sekyrka');
    ho.innerHTML = `<div class="hl" style="display:flex;gap:12px;align-items:center"><h2>${ic('kotlik').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-3px"')} HRNEC</h2><span class="tag" ${T('Vaření ' + Math.floor(S.dov.var), 'Lepší kuchař uvaří víc porcí a jídlo drží déle.', [['porcí z hrnce', porci(3)]])}>${ic('cook')}${Math.floor(S.dov.var)}</span><span class="tag">${ic(na === 'varic' ? 'fire' : 'fire')}${na === 'kamna' ? 'kamna' : na === 'sud' ? 'oheň v sudu' : na === 'varic' ? 'lihový vařič' : 'není na čem vařit'}</span></div><div class="te"><div class="su pp">${
      Z.map(z => {
        const dr = ITEMS[z.i].druh,
          zb = z.n - pocet(z.i);
        return `<button data-i="${z.i}" class="${zb > 0 && L.length < 3 ? '' : 'vy'}">${im(z.i)}<span class="n">${zb}</span><b>${ITEMS[z.i].cs}</b><small>${dr ? DRUHY[dr][0] : z.i === 'voda' ? 'voda' : '?'}</small></button>`;
      }).join('') || `<p class="mono" style="grid-column:1/-1;color:#6b5832">Nic k jídlu.</p>`
    }</div><div class="ko" style="--polevka:${(d && BARVA[d]) || '#2c2016'}"><div class="vs">${
      posl
        ? `<h3>${posl.cs}</h3><div class="uc">${
            posl === BRECKA
              ? `<span>${ic('otrava')}radši nejíst</span>`
              : ucinkyJidla(posl)
                  .map(([a, b]) => `<span>${ic(posl!.e.map(e => UCINKY[e[0]]).find(u => u.cs === a)?.ic || 'check')}${a} ${b}</span>`)
                  .join('')
          }</div>`
        : j
          ? zn
            ? `<h3>${j.cs}</h3><div class="uc">${ucinkyJidla(j)
                .map(([a, b]) => `<span>${ic(j.e.map(e => UCINKY[e[0]]).find(u => u.cs === a)?.ic || 'check')}${a} ${b}</span>`)
                .join('')}</div>`
            : `<h3>Něco nového</h3><div class="uc"><span>${ic('dice')}uvař a uvidíš</span></div>`
          : `<h3 style="opacity:.6">${L.length ? 'Ještě něco' : 'Co dnes?'}</h3>`
    }</div>${L.length || posl ? `<div class="pa">${[-60, -20, 25, 62].map((x, i) => `<i style="--x:${x}px;left:${x - 23}px;animation-delay:${-i * 1.1}s"></i>`).join('')}</div>` : ''}<div class="kt"><div class="mis">${[0, 1, 2].map(k => `<button data-o="${k}" class="${L[k] ? 'ma' : ''}">${L[k] ? im(L[k]) : ic('plus')}</button>`).join('')}</div></div>${na ? '' : `<div class="du">Chce to kamna, oheň v sudu, nebo vařič.</div>`}<button class="bt ${j && na ? 'g' : ''}" data-va="1" ${j && na ? '' : 'disabled'}>${ic('fire')}Uvařit${j && j !== BRECKA ? ` · ${porci(L.length)}×` : ''}</button></div><div class="za pp"><h3>${ic('zapisnik').replace('class="i"', 'class="i" style="display:inline-block;vertical-align:-2px"')} Zápisník <small>${umi.length}/${N.length}</small></h3>${umi
      .map(x => {
        const m = doplni(x);
        return `<button data-j="${x.id}" class="${m ? 'jd' : ''}" ${T(x.cs, m ? 'Klik vloží suroviny.' : 'Něco chybí.', ucinkyJidla(x))}><b>${x.cs}</b><span class="sr">${x.z.map(surovina).join('')}</span></button>`;
      })
      .join('')}${ne
      .slice(0, 14)
      .map(
        x =>
          `<button class="ne" ${T('Neznámý recept', 'Zkus to uvařit, nebo se někoho zeptej.')}><b>· · · · ·</b><span class="sr">${surovina(x.z[0])}<i>?</i>${x.z[2] === '*' ? '' : '<i>?</i>'}</span></button>`
      )
      .join('')}</div></div>`;
  };
  ho.onclick = ev => {
    ev.stopPropagation();
    const f = (q: string) => (ev.target as HTMLElement).closest(q) as HTMLButtonElement | null;
    let x = f('.su [data-i]');
    const y = [ho.querySelector('.su')?.scrollTop || 0, ho.querySelector('.za')?.scrollTop || 0];
    if (x) {
      const b = x.closest('button')!;
      if (b.classList.contains('vy')) return;
      posl = null;
      L.push((b as HTMLElement).dataset.i!);
      audio.sfx('place', { vol: 0.5 });
    } else if ((x = f('[data-o]'))) {
      if (L[+x.dataset.o!]) L.splice(+x.dataset.o!, 1);
      audio.sfx('click');
    } else if ((x = f('[data-j]'))) {
      const m = doplni(JIDLA.find(j => j.id === x!.dataset.j)!);
      if (!m) return;
      posl = null;
      L = m;
      audio.sfx('place', { vol: 0.5 });
    } else if ((x = f('[data-va]')) && !x.disabled) {
      const j = uvar(G, L);
      if (!j) return;
      posl = j;
      ui.toast(`+${porci(L.length)} ${j.cs}`, 'pot', j === BRECKA ? -1 : 1);
      L = [];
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
