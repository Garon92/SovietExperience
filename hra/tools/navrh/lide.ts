// Obrázek do plánu: stejná nabídka, čtyři lidé. Ukazuje, z čeho se skládá, jak se kdo zachová.
import { host, NAVRH, it, ic } from './spol';
const tvar = (i: number, w: number, h: number) =>
  `background:url(/.tmp/ksicht/b.jpg) ${(i % 6) * 20}% ${Math.floor(i / 6) * 100}%/600% 200%;width:${w}px;height:${h}px`;
export async function lide() {
  const L: [number, string, string, string, string, string, [string, string, number][]][] = [
    [
      6,
      'Semjon, 64',
      'hrdý',
      'Almužnu nechci.',
      'odejde',
      '#d8604a',
      [
        ['conv', 'povaha', -30],
        ['food', 'hlad', 10],
        ['talk', 'pověst', 0],
        ['dice', 'kostka', -8]
      ]
    ],
    [
      1,
      'Věra, 33',
      'šmelí',
      'Dva a jsou tvoje.',
      'smlouvá',
      '#ffcf7a',
      [
        ['conv', 'povaha', 5],
        ['food', 'hlad', 15],
        ['talk', 'pověst', -10],
        ['dice', 'kostka', 12]
      ]
    ],
    [
      8,
      'Timur, 41',
      'zoufalý',
      'Dej to sem!',
      'vezme chleba a uteče',
      '#d8604a',
      [
        ['conv', 'povaha', -15],
        ['food', 'hlad', -35],
        ['talk', 'pověst', 0],
        ['dice', 'kostka', -20]
      ]
    ],
    [
      11,
      'Olga, 52',
      'pamatuje si',
      'Tys pomohl Míšovi. Vem si je.',
      'dá je zadarmo',
      '#a9d06a',
      [
        ['conv', 'povaha', 15],
        ['food', 'hlad', 10],
        ['talk', 'pověst', 40],
        ['dice', 'kostka', 6]
      ]
    ]
  ];
  const row = ([k, n, v]: [string, string, number]) =>
    `<div class="rw">${ic(k)}<span>${n}</span><div class="os"><i style="${v < 0 ? `right:50%;width:${-v}%;background:#d8604a` : `left:50%;width:${v}%;background:#8fb84a`}"></i></div></div>`;
  host.innerHTML = `<style>.ka{border-radius:5px;padding:14px;display:flex;flex-direction:column}.rw{display:grid;grid-template-columns:24px 62px 1fr;gap:8px;align-items:center;height:30px;font:17px 'PT Sans Narrow';color:#b3a67f}.rw svg{font-size:21px;color:#8b825f}.os{position:relative;height:10px;background:#0007;box-shadow:0 0 0 1px #5d6552}.os:after{content:'';position:absolute;left:50%;top:-4px;bottom:-4px;width:2px;margin-left:-1px;background:#8b825f}.os i{position:absolute;top:0;bottom:0}</style><div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 20%,#33302a,#0c0d0c 78%)"></div><div style="position:absolute;left:34px;right:34px;top:22px;height:76px;display:flex;align-items:center;justify-content:center;gap:20px;font:24px 'Russo One';color:#f1e2b0">Nabídneš ${it('chleb', 66)}<span style="font-size:32px;color:#d9b45a">→</span> chceš ${it('klice', 66)}</div>
  <div style="position:absolute;left:34px;right:34px;top:116px;bottom:44px;display:grid;grid-template-columns:repeat(4,1fr);gap:16px">${L.map(([i, n, p, t, v, c, R]) => `<div class="pl ka"><div style="${tvar(i, 0, 292).replace('width:0px', 'width:100%')};border-radius:3px;box-shadow:inset 0 0 0 1px #0009,0 0 0 1px #6b705c"></div><div style="display:flex;justify-content:space-between;align-items:baseline;margin:12px 2px 10px"><b style="font:400 20px 'Russo One';color:#f1e2b0">${n}</b><span style="font:16px 'PT Mono';color:#b3a67f">${p}</span></div><div class="pp" style="border-radius:3px;padding:10px 12px;min-height:66px;font:18px/1.25 'PT Mono';color:#2a1c0a;display:flex;align-items:center">${t}</div><div style="margin-top:12px">${R.map(row).join('')}</div><div style="margin-top:auto;text-align:center;font:400 19px 'Russo One';color:${c};padding-top:10px;border-top:1px solid #6b6a4e66">${v}</div></div>`).join('')}</div>${NAVRH}`;
}
