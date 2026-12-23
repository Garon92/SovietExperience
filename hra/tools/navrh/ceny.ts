// Obrázek do plánu: kde je co levné. Čísla jsou ze zkušebního modelu ekonomiky (ekonomika.mjs --data), barva ukazuje násobek běžné ceny.
import { host, ZB, it } from './spol';
export async function ceny() {
  const E = await (await fetch('/.tmp/eko.json')).json(),
    M = ['vorkuta', 'archangelsk', 'riga', 'moskva', 'kyjev', 'baku', 'magnitogorsk', 'novosibirsk', 'taskent', 'jakutsk', 'vladivostok'],
    cena = (c: string, g: string) => (E.hist[c][g] as number[]).at(-1)!,
    nas = (c: string, g: string) => cena(c, g) / E.BASE[E.G.indexOf(g)];
  // modrá = levně, šedá = běžná cena, červená = draze; stupnice je logaritmická, krajní barvy jsou třetina a trojnásobek
  const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t)),
    barva = (n: number) => {
      const t = Math.max(-1, Math.min(1, Math.log(n) / Math.log(4))),
        S = [56, 56, 56];
      return `rgb(${(t < 0 ? mix(S, [57, 135, 229], Math.min(1, -t * 1.35)) : mix(S, [230, 103, 103], t)).join()})`;
    };
  const f = (v: number) => (v < 10 ? v.toFixed(1).replace('.', ',') : String(Math.round(v))),
    ex = Object.fromEntries(
      ZB.map(([g]) => {
        const r = M.map(c => cena(c, g));
        return [g, [r.indexOf(Math.min(...r)), r.indexOf(Math.max(...r))]];
      })
    );
  host.innerHTML = `<style>.gr{display:grid;grid-template-columns:158px repeat(12,1fr);gap:3px}.gr .h{display:flex;flex-direction:column;align-items:center;gap:5px;font:16px 'PT Sans Narrow';color:#d8cda6;padding-bottom:5px}.gr .m{display:flex;align-items:center;font:400 18px 'Russo One';color:#e6d9ae}.gr .b{height:46px;border-radius:3px;display:grid;place-items:center;font:400 19px 'Russo One';color:#fff}</style><div class="dk" style="position:absolute;inset:0;padding:22px 26px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><h2 style="font-size:28px;color:#f1e2b0">KDE JE CO LEVNÉ</h2><div style="display:flex;gap:12px;align-items:center;font:17px 'PT Mono';color:#d8cda6">třetina ceny<div style="width:250px;height:16px;border-radius:3px;background:linear-gradient(90deg,${Array.from({ length: 13 }, (_, i) => barva(Math.exp((i / 6 - 1) * Math.log(3.3)))).join()})"></div>trojnásobek</div></div><div class="gr"><div></div>${ZB.map(([g, n, v]) => `<div class="h">${it(v, 54)}${n}</div>`).join('')}${M.map((c, j) => `<div class="m">${E.cs[c]}</div>${ZB.map(([g]) => `<div class="b" style="background:${barva(nas(c, g))}">${ex[g].includes(j) ? f(cena(c, g)) : ''}</div>`).join('')}`).join('')}</div><div style="margin-top:12px;font:16px 'PT Mono';color:#a59a78">číslo = nejnižší a nejvyšší cena kusu v tabulce · 300. den zkušebního modelu s 343 městy</div></div>`;
}
