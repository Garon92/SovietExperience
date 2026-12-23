// Návrh: tržiště. Ceny, zásoby a vývoj jsou ze zkušebního modelu (.tmp/eko.json, dělá ho ekonomika.mjs --data).
import { host, vec, it, NAVRH, ZB, ic } from './spol';
import { porCss } from '../../src/ui/kit';
const cz = (v: number) => (v < 10 ? v.toFixed(1) : String(Math.round(v))).replace('.', ',');
export async function trh() {
  const E = await (await fetch('/.tmp/eko.json')).json(),
    H = E.hist.vorkuta,
    S = E.stock.vorkuta,
    KM: Record<string, [string, number]> = Object.fromEntries(
      Object.keys(E.km)
        .filter(k => k !== 'vorkuta')
        .map(k => [k, [E.cs[k], E.km[k]]])
    );
  const rows = ZB.map(([g, cs, im]) => {
    const p = H[g].slice(-30) as number[],
      now = p[29],
      z = S[g] as number,
      d = now / p[0] - 1,
      best = Object.keys(KM)
        .map(k => {
          const q = E.hist[k][g].at(-1),
            n = 40 / E.BOX[E.G.indexOf(g)];
          return { k, q, zisk: (Math.max(q * 0.9 - now, 0) * n) / (KM[k][1] / 600 + 1) };
        })
        .sort((a, b) => b.zisk - a.zisk)[0],
      lo = Object.keys(KM)
        .map(k => ({ k, q: E.hist[k][g].at(-1) }))
        .sort((a, b) => a.q - b.q)[0],
      r = E.BASE[E.G.indexOf(g)],
      sell = best.q > now * 1.45 && now < r * 1.6;
    return { g, cs, im, p, now, z, d, sell, kam: sell ? best : lo, lvl: Math.min(1, z / 40), mul: now / r };
  });
  const sp = (p: number[], up: number) => {
    const a = Math.min(...p),
      b = Math.max(...p),
      k = b - a || 1,
      P = p.map((v, i) => `${((i * 118) / 29 + 2).toFixed(1)},${(30 - ((v - a) / k) * 24).toFixed(1)}`);
    return `<svg width="124" height="36" style="display:block"><polyline points="${P.join(' ')}" fill="none" stroke="#5a3a1c" stroke-width="2" stroke-linejoin="round"/><circle cx="${P[29].split(',')[0]}" cy="${P[29].split(',')[1]}" r="4" fill="${up > 0.03 ? '#a3301c' : up < -0.03 ? '#4a6b26' : '#5a3a1c'}" stroke="#d9c99c" stroke-width="1.5"/></svg>`;
  };
  host.innerHTML = `<style>.tr{display:grid;grid-template-columns:52px 1fr 66px 128px 96px 262px;align-items:center;gap:10px;height:52px;border-bottom:1px solid #5d4d2c55;padding:0 6px}.tr.h{height:26px;font:14px 'PT Mono';color:#6b5227}.tr b{font:400 19px 'Russo One';color:#2a1c0a}.tr .c{font:400 23px 'Russo One';color:#2a1c0a;text-align:right}.tr .z{height:12px;background:#0003;box-shadow:inset 0 0 0 1px #5d4d2c88;position:relative}.tr .z i{position:absolute;inset:0 auto 0 0;background:#7a5a2c}.tr .z.lo i{background:#a3301c}.kam{display:flex;gap:8px;align-items:center;font:16px 'PT Mono';color:#3a2a14;white-space:nowrap}.kam svg{font-size:19px}.kam u{text-decoration:none;color:#6b5227;margin-left:auto}.sb{padding:12px 14px;border-radius:4px}.sb h3{font-size:17px;color:#e9dba9;margin-bottom:9px;display:flex;gap:9px;align-items:center}.sb h3 svg{font-size:20px;color:#d9b45a}.za{display:grid;grid-template-columns:48px 1fr;gap:10px;align-items:center;padding:6px 0;border-top:1px solid #6b6a4e44}.za b{font:400 16px 'Russo One';color:#e6d9ae}.za small{display:block;font:15px 'PT Mono';color:#b3a67f}</style>
  <div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,#2c2a22,#0c0d0c 75%)"></div><div class="pl" style="position:absolute;inset:18px;border-radius:6px;padding:16px;display:grid;grid-template-columns:1fr 342px;gap:14px">
  <div style="display:flex;flex-direction:column;gap:10px;min-width:0"><div class="plate" style="margin:0"><b style="font-size:25px">TRŽIŠTĚ VORKUTA</b><span style="font-size:17px">ceny jinde víš z rádia a od řidičů</span></div><div class="pp" style="flex:1;border-radius:3px;padding:8px 12px"><div class="tr h"><span></span><span></span><span style="text-align:right">tady</span><span>30 dní</span><span>zásoba</span><span>kam s tím, nebo odkud</span></div>${rows.map(r => `<div class="tr">${it(r.im, 46)}<b>${r.cs}</b><span class="c">${cz(r.now)}</span>${sp(r.p, r.d)}<div class="z ${r.lvl < 0.25 ? 'lo' : ''}"><i style="width:${Math.max(4, r.lvl * 100)}%"></i></div><div class="kam" style="color:${r.sell ? '#3f5a18' : '#7a3418'}">${ic(r.sell ? 'truck' : 'cart')}${r.sell ? 'vézt' : 'koupit'} ${KM[r.kam.k][0]}<u>${cz(r.kam.q)}</u></div></div>`).join('')}</div></div>
  <div style="display:flex;flex-direction:column;gap:12px"><div class="dk sb"><h3>${ic('hand')}Zakázky</h3>${[
    ['uhli', 'Uhlí 40 t do Leningradu', 'do 12 dní · 9 300'],
    ['lekarnicka', 'Léky do Norilsku', 'tajně · 4 100'],
    ['sul', 'Sůl každý týden', 'stálý odběr · 380/týden']
  ]
    .map(z => `<div class="za">${it(z[0], 48)}<div><b>${z[1]}</b><small>${z[2]}</small></div></div>`)
    .join('')}</div><div class="dk sb"><h3>${ic('truck')}Tvoje cesty</h3>${[
    ['3 ZiLy', 'Vorkuta → Perm · uhlí', '+1 240 za cestu', '#a9d06a'],
    ['Vlak č. 1', 'Magnitogorsk → Vorkuta · ocel', '+6 800 za cestu', '#a9d06a'],
    ['2 ZiLy', 'Omsk → Vorkuta · obilí', 'stojí, chybí stráž', '#ff9a7a']
  ]
    .map(
      z =>
        `<div class="za" style="grid-template-columns:1fr"><div><b>${z[0]}</b><small>${z[1]}</small><small style="color:${z[3]}">${z[2]}</small></div></div>`
    )
    .join(
      ''
    )}</div><div class="dk sb" style="flex:1"><h3>${ic('radio')}Slyšel jsi</h3><div style="display:flex;gap:10px"><div class="por" style="width:62px;height:62px;flex:none;border-radius:50%;${porCss('obchodnik', true)}"></div><div class="sp pp" style="font-size:17px;padding:9px 12px;min-height:0;margin:0">Tratě na východ stojí. Za ropu tam dají cokoliv.</div></div></div></div></div>${NAVRH}`;
}
