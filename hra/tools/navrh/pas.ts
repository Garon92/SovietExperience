// Návrh: začátek nové hry. Pas s fotkou, kterou si hráč poskládá, a volby, které opravdu něco mění.
import { host, NAVRH, ic } from './spol';
const VAR = (i: number, w: number) => {
  const c = i % 5,
    r = Math.floor(i / 5);
  return `background:url(/.tmp/ksicht/var.jpg) ${c * 25}% ${r * 100}%/500% 200%;width:${w}px;height:${w * 1.25}px`;
};
/** Jemná síť čar jako na bankovkách. */
const guil = (w: number, h: number) => {
  let s = '';
  for (let k = 0; k < 26; k++) {
    let d = '';
    for (let x = 0; x <= w; x += 6)
      d += (x ? 'L' : 'M') + x + ' ' + ((h / 26) * k + 10 + 13 * Math.sin(x * 0.021 + k * 0.55) + 7 * Math.sin(x * 0.057 - k * 0.8)).toFixed(1);
    s += `<path d="${d}" fill="none" stroke="${k % 2 ? '#8c4a3a' : '#4f6b4a'}" stroke-width=".8"/>`;
  }
  return `<svg width="${w}" height="${h}" style="position:absolute;inset:0;opacity:.3">${s}</svg>`;
};
export async function pas() {
  const pole = (n: string, v: string, e: string, c = '#3f5a18') =>
      `<div class="po"><small>${n}</small><b>${v}</b><i style="color:${c}">${e}</i></div>`,
    tec = (n: number, on: number) => Array.from({ length: n }, (_, i) => `<u class="${i === on ? 'on' : ''}"></u>`).join(''),
    bar = (L: string[], on: number) => L.map((c, i) => `<s style="background:${c}" class="${i === on ? 'on' : ''}"></s>`).join('');
  const ATR: [string, string, number][] = [
    ['str', 'Síla', 4],
    ['run', 'Mrštnost', 5],
    ['heart', 'Výdrž', 5],
    ['brain', 'Rozum', 6],
    ['talk', 'Výřečnost', 3],
    ['luck', 'Štěstí', 4]
  ];
  host.innerHTML = `<style>.po{border-bottom:1.5px dotted #6b5227;padding:3px 0 5px}.po small{display:block;font:14px 'PT Mono';color:#7a6236}.po b{font:400 22px 'Russo One';color:#241808}.po i{display:block;font:16px 'PT Sans Narrow';font-style:normal}.vo{display:flex;align-items:center;gap:7px;height:37px;font:17px 'PT Mono';color:#d8cda6}.vo span{width:78px}.vo u{width:17px;height:17px;border-radius:50%;box-shadow:inset 0 0 0 1.5px #8b825f}.vo u.on{background:#ffcf7a;box-shadow:0 0 10px #ffb35a}.vo s{width:22px;height:22px;border-radius:3px;box-shadow:inset 0 0 0 1px #0008}.vo s.on{box-shadow:0 0 0 2px #ffcf7a,0 0 10px #ffb35a88}.th{flex:none;border-radius:3px;box-shadow:0 0 0 1px #6b705c,0 2px 6px #000}.th.on{box-shadow:0 0 0 2.5px #ffcf7a,0 0 14px #ffb35a88}</style>
  <div style="position:absolute;inset:0;background:radial-gradient(circle at 38% 40%,#3a3022,#0d0b08 78%)"></div>
  <div style="position:absolute;left:34px;top:30px;width:806px;height:516px;transform:rotate(-1.1deg);display:grid;grid-template-columns:322px 1fr;filter:drop-shadow(0 18px 30px #000)"><div class="pp" style="position:relative;overflow:hidden;border-radius:8px 0 0 8px;box-shadow:inset -26px 0 40px -18px #2a1c0899,inset 0 0 40px #4a34149c">${guil(322, 516)}<div style="position:relative;text-align:center;font:27px 'Russo One';letter-spacing:.2em;color:#6b2418;margin-top:17px">ПАСПОРТ</div><div style="position:absolute;left:45px;top:66px;width:232px;height:290px;padding:8px;background:#ece4cb;box-shadow:0 3px 10px #0007"><div style="width:100%;height:100%;background:url(/.tmp/ksicht/pas.jpg) center/cover;filter:sepia(.28) saturate(.85)"></div></div><svg style="position:absolute;left:176px;top:268px;transform:rotate(-14deg)" width="132" height="132" viewBox="0 0 132 132" fill="none" stroke="#4a3a86" opacity=".72"><circle cx="66" cy="66" r="60" stroke-width="4"/><circle cx="66" cy="66" r="41" stroke-width="2"/><defs><path id="kr" d="M66 66m-49 0a49 49 0 1 1 98 0a49 49 0 1 1 -98 0"/></defs><text font-family="Russo One" font-size="13" fill="#4a3a86" stroke="none" letter-spacing="2.4"><textPath href="#kr">ВОРКУТА · ПАСПОРТНЫЙ СТОЛ · </textPath></text><text x="66" y="73" text-anchor="middle" font-family="PT Mono" font-size="21" fill="#4a3a86" stroke="none">1987</text></svg><svg style="position:absolute;left:40px;top:404px" width="240" height="60" fill="none" stroke="#22304a" stroke-width="2.4" stroke-linecap="round"><path d="M10 40c20-46 26-20 14-4s6 6 16-10 10 16 18 6 8-12 14-4 12 6 18-8 4 22 14 10 14-14 20-2 10 4 18-8 30-10 60-14M20 48c50-6 110-8 190-12"/></svg></div>
  <div class="pp" style="position:relative;overflow:hidden;border-radius:0 8px 8px 0;padding:19px 26px;box-shadow:inset 26px 0 40px -18px #2a1c0899,inset 0 0 40px #4a34149c">${guil(484, 516)}<div style="position:relative;display:grid;gap:8px">${pole('jméno', 'Viktor Sokolov', '')}${pole('rodiště', 'Riga', 'Pobaltí ti věří, víš, co kde stojí')}${pole('povolání', 'Elektrikář', 'vlastní otevírač výtahů a rozvaděčů')}<div style="display:grid;grid-template-columns:1fr 1fr;gap:18px">${pole('silné stránky', 'Noční pták', 've tmě vidíš dál')}${pole('&nbsp;', 'Zlaté ruce', 'z vraku dostaneš víc')}${pole('slabé stránky', 'Kuřák', 'bez cigaret se ti třesou ruce', '#8c2a1a')}${pole('&nbsp;', 'Má dluh', 'někdo tě hledá', '#8c2a1a')}</div></div></div></div>
  <div style="position:absolute;left:34px;top:572px;width:806px;display:grid;grid-template-columns:repeat(6,1fr);gap:9px">${ATR.map(([i, n, v]) => `<div class="dk" style="border-radius:4px;padding:9px 6px;display:flex;flex-direction:column;align-items:center;gap:3px;font:16px 'PT Sans Narrow';color:#b3a67f"><div style="display:flex;gap:8px;align-items:center;font:25px 'Russo One';color:#f1e2b0">${ic(i).replace('class="i"', 'class="i" style="font-size:25px;color:#d9b45a"')}${v}</div>${n}</div>`).join('')}</div>
  <div class="pl" style="position:absolute;left:34px;top:672px;width:806px;height:104px;border-radius:5px;padding:10px 12px;display:flex;gap:9px;align-items:center"><div style="width:86px;height:84px;display:grid;place-items:center;border-radius:4px;background:linear-gradient(#7c2a22,#4d1612);color:#ffe3bd;box-shadow:inset 0 0 0 1px #a8493c">${ic('dice').replace('class="i"', 'class="i" style="font-size:44px"')}<span style="font:15px 'Russo One'">Náhoda</span></div>${[3, 1, 6, 4, 7, 5, 8, 2, 9].map((i, k) => `<div class="th ${k ? '' : 'on'}" style="${VAR(i, 67)}"></div>`).join('')}</div>
  <div class="dk" style="position:absolute;right:32px;top:30px;width:376px;bottom:24px;border-radius:5px;padding:18px 20px"><h2 style="font-size:25px;color:#f1e2b0;margin-bottom:8px">TVŮJ KSICHT</h2>${[
    ['Tvar', tec(4, 2)],
    ['Věk', tec(4, 1)],
    ['Kůže', bar(['#e0b796', '#c99b77', '#a97a55', '#8d6240', '#b58863'], 1)],
    ['Oči', bar(['#6f93a8', '#5f7f4c', '#5d3a22', '#7d8284', '#33261c'], 0)],
    ['Nos', tec(3, 1)],
    ['Vlasy', tec(7, 2)],
    ['Barva', bar(['#1d1814', '#4a3424', '#7a5534', '#c39a5c', '#8c4522', '#93897c', '#dcd6c8'], 1)],
    ['Vousy', tec(7, 4)],
    ['Čepice', tec(7, 1)],
    ['Kabát', tec(5, 0)],
    ['Jizvy', tec(4, 1)],
    ['Hlas', tec(4, 2)]
  ]
    .map(([n, v]) => `<div class="vo"><span>${n}</span>${v}</div>`)
    .join(
      ''
    )}<div style="margin-top:14px;padding-top:12px;border-top:1px solid #6b6a4e66;font:17px/1.3 'PT Sans Narrow';color:#b3a67f">Jizvy, omrzliny a šediny přibývají podle toho, co ve hře zažiješ.</div><div class="bt r" style="position:absolute;left:20px;right:20px;bottom:18px;min-height:54px;font-size:19px">Vzbudit se</div></div>${NAVRH}`;
}
