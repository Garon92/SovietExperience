// Obrázek do plánu: co se otevírá s přibývajícími hodinami. Dům se rozsvěcí spolu s hráčem.
import { host, ic } from './spol';
import { rng } from '../../src/core/rng';
export async function cas() {
  const K: [string, string, number, number, [string, string][]][] = [
    [
      '0–1 h',
      'PŘEŽÍT',
      5,
      1,
      [
        ['search', 'hledání'],
        ['swords', 'boj'],
        ['fire', 'teplo']
      ]
    ],
    [
      '1–3 h',
      'USADIT SE',
      6,
      5,
      [
        ['stavba', 'továrna'],
        ['talk', 'lidé'],
        ['armor', 'obrana']
      ]
    ],
    [
      '3–6 h',
      'VYRAZIT',
      7,
      11,
      [
        ['truck', 'auto'],
        ['scales', 'obchod'],
        ['radio', 'rádio']
      ]
    ],
    [
      '6–12 h',
      'ROZJET TO',
      8,
      19,
      [
        ['vlak', 'vlaky'],
        ['hand', 'zakázky'],
        ['people', 'parťáci']
      ]
    ],
    [
      '12–25 h',
      'OVLÁDNOUT',
      9,
      29,
      [
        ['map', 'kraje'],
        ['flag', 'frakce'],
        ['tower', 'velké stavby']
      ]
    ],
    [
      '25 h a dál',
      'POSVÍTIT',
      10,
      40,
      [
        ['crown', 'pětiletky'],
        ['dice', 'nová pravidla'],
        ['star', 'nová hra']
      ]
    ]
  ];
  const w = 196,
    dum = (fl: number, lit: number, i: number) => {
      const r = rng(40 + i),
        n = fl * 4,
        S = new Set<number>();
      if (i === 0) S.add(9);
      while (S.size < Math.min(lit, n)) S.add(Math.floor(r() * n));
      const fh = 37,
        h = fl * fh + 16;
      let s = `<rect x="0" y="0" width="${w - 14}" height="${h}" fill="#23262a"/><rect x="0" y="0" width="${w - 14}" height="9" fill="#cfd6dc" opacity=".55"/>`;
      for (let k = 0; k < 3; k++) s += `<rect x="${((k + 1) * (w - 14)) / 4 - 0.8}" y="9" width="1.6" height="${h}" fill="#0f1114"/>`;
      for (let f = 0; f < fl; f++) {
        s += `<rect x="0" y="${16 + (f + 1) * fh - 2}" width="${w - 14}" height="1.6" fill="#0f1114"/>`;
        for (let c = 0; c < 4; c++) {
          const on = S.has(f * 4 + c),
            x = (c * (w - 14)) / 4 + 9,
            y = 16 + f * fh + 6,
            tv = !on && r() < 0.16,
            cl = on ? ['#ffc470', '#ffb35a', '#ffd48e'][Math.floor(r() * 3)] : tv ? '#4a6da8' : '#0c0e12';
          s += `<g${on ? ' filter="url(#sv)"' : ''}><rect x="${x}" y="${y}" width="27" height="22" fill="${cl}"/><rect x="${x + 12.7}" y="${y}" width="1.6" height="22" fill="#23262a"/></g>`;
        }
      }
      return `<svg width="${w - 14}" height="${h}" style="display:block;overflow:visible"><defs><filter id="sv" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>${s}</svg>`;
    };
  host.innerHTML = `<style>.sl2{position:absolute;bottom:24px;width:${w}px}.tx{height:252px;padding:14px 12px;border-radius:4px;margin-right:14px}.tx small{display:block;font:20px 'PT Mono';color:#7a3418}.tx b{display:block;font:400 21px 'Russo One';color:#2a1c0a;margin:2px 0 11px;letter-spacing:.02em}.tx div{display:flex;gap:10px;align-items:center;font:20px 'PT Sans Narrow';color:#3a2a14;height:42px;border-top:1px solid #5d4d2c44}.tx svg{font-size:27px;color:#6b2418}</style><div style="position:absolute;inset:0;background:linear-gradient(#0a0e18,#141826 60%,#23202a)"></div><div style="position:absolute;inset:0;background:radial-gradient(ellipse at 96% 74%,#ffb35a55,#ffb35a11 40%,#0000 62%)"></div>${Array.from(
    { length: 90 },
    (_, i) => {
      const r = rng(i * 7 + 3);
      return `<i style="position:absolute;left:${r() * 100}%;top:${r() * 46}%;width:2px;height:2px;border-radius:50%;background:#cfe0ff;opacity:${(0.15 + r() * 0.5) * (1 - i / 140)}"></i>`;
    }
  ).join(
    ''
  )}<div style="position:absolute;left:0;right:0;bottom:0;height:290px;background:linear-gradient(#c3ccd6,#8d97a5 14%,#3a414d);opacity:.32"></div>${K.map(([h, n, fl, lit, L], i) => `<div class="sl2" style="left:${46 + i * (w + 2)}px">${dum(fl, lit, i)}<div class="tx pp"><small>${h}</small><b>${n}</b>${L.map(([k, t]) => `<div>${ic(k)}${t}</div>`).join('')}</div></div>`).join('')}`;
}
