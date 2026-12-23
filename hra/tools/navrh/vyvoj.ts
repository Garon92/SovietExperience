// Návrh: vývoj postavy. Dovednosti rostou používáním, na čtyřech místech se vybírá jedna ze dvou schopností, které mění pravidla.
import { host, NAVRH, ic } from './spol';
export const DOV: [string, string, number][] = [
  ['swords', 'Těžké zbraně', 34],
  ['gun', 'Střelba', 41],
  ['slip', 'Tichý krok', 63],
  ['lock', 'Zámky', 50],
  ['wrench', 'Mechanika', 72],
  ['pills', 'Chemie', 18],
  ['cook', 'Vaření', 29],
  ['bandage', 'Léčení', 22],
  ['truck', 'Řízení', 37],
  ['scales', 'Obchod', 55],
  ['conv', 'Řeč', 46],
  ['crown', 'Velení', 12]
];
export const CESTY: [string, string, string][] = [
  ['moon', 'STÍN', 'dům tě neslyší'],
  ['fist', 'HROMOTLUK', 'zeď není překážka'],
  ['target', 'STŘELEC', 'první rána je tvoje'],
  ['scales', 'KUPEC', 'všechno má cenu'],
  ['gears', 'INŽENÝR', 'stroje jdou s tebou'],
  ['people', 'NÁČELNÍK', 'nejdeš sám']
];
const I = (k: string, px: number, c = '#d9b45a') => ic(k).replace('class="i"', `class="i" style="font-size:${px}px;color:${c}"`);
export async function vyvoj() {
  const dov = ([k, n, v]: (typeof DOV)[0], i: number) =>
    `<div class="dv ${i === 3 ? 'ted' : ''}">${I(k, 31, i === 3 ? '#fff0c8' : '#d9b45a')}<div><b>${n}</b><div class="dr"><i style="width:${v}%"></i>${[25, 50, 75, 100].map(q => `<u class="${v > q || (v === q && i !== 3) ? 'ma' : v === q ? 'vol' : ''}" style="left:${q}%"></u>`).join('')}</div></div><span>${v}</span></div>`;
  const volba = (k: string, n: string, t: string, on = '') => `<div class="pp vk ${on}">${I(k, 104, '#6b2418')}<h3>${n}</h3><p>${t}</p></div>`;
  host.innerHTML = `<style>.dv{display:grid;grid-template-columns:36px 1fr 38px;gap:12px;align-items:center;height:66px;padding:0 14px;border-radius:4px}.dv b{font:400 18px 'Russo One';color:#e6d9ae}.dv span{font:400 24px 'Russo One';color:#f1e2b0;text-align:right}.dv.ted{background:linear-gradient(90deg,#7c2a22aa,#7c2a2222);box-shadow:inset 0 0 0 1px #c9604a}.dr{position:relative;height:6px;background:#0008;margin:9px 8px 3px 0;box-shadow:0 0 0 1px #5d6552}.dr i{position:absolute;inset:0 auto 0 0;background:linear-gradient(90deg,#8a5a1c,#ffb35a)}.dr u{position:absolute;top:-4px;width:14px;height:14px;margin-left:-7px;transform:rotate(45deg);background:#1c1f1a;box-shadow:0 0 0 1.5px #8b825f}.dr u.ma{background:#ffcf7a;box-shadow:0 0 8px #ffb35a}.dr u.vol{background:#fff3d0;box-shadow:0 0 0 2px #ff8a5a,0 0 18px 5px #ff8a5a99}.vk{border-radius:4px;padding:22px 20px 18px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:14px}.vk h3{font-size:23px;color:#2a1c0a}.vk p{margin:0;font:18px/1.28 'PT Mono';color:#4a3516}.vk.on{box-shadow:0 0 0 3px #ffcf7a,0 0 26px #ffb35a88}.ce{border-radius:4px;padding:12px 8px 10px;display:flex;flex-direction:column;align-items:center;gap:5px;text-align:center;color:#a59a78}.ce b{font:400 16px 'Russo One';letter-spacing:.06em;color:#c9bd92}.ce small{font:16px/1.1 'PT Sans Narrow'}.ce.on{background:linear-gradient(#c9ae5a,#8e7430);color:#3a2a08}.ce.on b{color:#1f1504}</style>
  <div style="position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,#2c2a22,#0c0d0c 75%)"></div><div class="pl" style="position:absolute;inset:18px;border-radius:6px;padding:16px;display:grid;grid-template-rows:1fr 124px;gap:14px"><div style="display:grid;grid-template-columns:1fr 470px;gap:14px;min-height:0"><div class="dk" style="border-radius:4px;padding:14px 12px"><div style="display:flex;justify-content:space-between;align-items:baseline;padding:0 14px 8px"><h2 style="font-size:24px;color:#f1e2b0">DOVEDNOSTI</h2><span style="font:17px 'PT Mono';color:#b3a67f">rostou tím, co děláš</span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 12px">${DOV.map(dov).join('')}</div><div style="padding:14px 14px 0;font:17px/1.35 'PT Mono';color:#b3a67f">◆ na 25, 50, 75 a 100 si vybereš jednu ze dvou schopností. Druhá už nepřijde.</div></div>
  <div class="dk" style="border-radius:4px;padding:16px;display:flex;flex-direction:column;gap:12px"><h2 style="font-size:24px;color:#f1e2b0">ZÁMKY 50: vyber jedno</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;flex:1">${volba('door', 'Sluch u dveří', 'Víš, kdo je za dveřmi, ještě než je otevřeš.', 'on')}${volba('key', 'Kouzelník', 'Jednou za den otevřeš cokoliv. I trezor.')}</div><div class="bt r" style="min-height:52px;font-size:18px">Naučit se</div></div></div>
  <div style="display:grid;grid-template-columns:repeat(6,1fr);gap:10px">${CESTY.map(([k, n, t], i) => `<div class="ce ${i ? 'dk' : 'on'}">${I(k, 42, i ? '#8b825f' : '#3a1a10')}<b>${n}</b><small>${t}</small></div>`).join('')}</div></div>${NAVRH}`;
}
