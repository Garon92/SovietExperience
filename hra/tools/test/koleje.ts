// Koleje: po opravené trati se jezdí v klidu, rychleji a s větším nákladem než po silnici a trasa po ní vydělá víc. node tools/test/spust.mjs koleje
import '../../src/game/mesto';
import { S, setS, newSave, mk } from '../../src/core/state';
import * as TR from '../../src/game/trasy';
import { denSvazu, svaz, zapisCeny, ix } from '../../src/game/obchod';
import { kmI } from '../../src/game/svaz';
import { planCesty, poKolejich, useky, klicTrati, naTrati, vlakyTed, jizdniRad, srovnejSane } from '../../src/game/doprava';
import { domov } from '../../src/game/svet';
import { CITIES, MESTO } from '../../src/data/cities';
import { AUT } from '../../src/data/auta';
import { misto, mistoHlasu } from '../../src/data/mista';
import { R, rng } from '../../src/core/rng';
const G: any = { ui: { hud() {}, toast() {} }, xp() {}, pass() {}, isHome: () => true, save() {}, c: { crew: [] } };
const mesto = (id: string, seed: number): any => ({
  ...{ id, seed, danger: 2, biome: 'tajga', kraj: MESTO[id].kraj, base: { b: 0, sec: 0, floor: 0, flat: 0 }, own: ['b0'], houses: {}, doors: {} },
  ...{ boxes: {}, dead: {}, seen: '', stations: {}, puts: {}, crew: [], day: 20, trail: [], tips: [], news: [], raid: 0, met: {} }
});
function svet(m: string, seed: number, rub: number) {
  setS({ cities: {}, city: m, seed, zna: [], stats: {}, moc: undefined } as any);
  const p: any = { name: 'Test', cls: 'hornik', zena: false, tvar: {}, rod: 'jih', str: [], a: { sil: 5, mrs: 5, vyd: 5, roz: 5, vyr: 5, ste: 5 } };
  setS(newSave(p, seed, m, mesto(m, seed)));
  S.t = 1440 * 20 + 600;
  S.rub = rub;
  S.trate = useky().map(([a, b]) => klicTrati(a, b));
  svaz();
}
const ok = (o: string, b: boolean, t = '') => {
  console.log(b ? '  ok   ' : 'CHYBA  ', o, t);
  if (!b) process.exitCode = 1;
};
const auto = (t: string, kde: string): any => ({ id: 'zk' + t, t, kde, st: 95, nak: [], up: [] }),
  prum = (L: number[]) => L.reduce((x, y) => x + y, 0) / Math.max(1, L.length),
  M = CITIES.filter(c => c.pop >= 4 && naTrati(c.id)).map(c => c.id),
  r = rng(88);

// ——— cesta: tentýž cíl po silnici a po kolejích ———
{
  svet('gorkij', 7, 5000);
  // paliva je dost: bez něj by se topilo tím, co se cestou nařeže, a jelo krokem
  S.store = [mk('uhli', 9000), mk('ropa', 9000), mk('kanystr', 900)];
  // a posádka taky
  S.parta = [1, 2, 3].map(i => ({ id: 'p' + i, name: 'P' + i, lvl: 5, ver: 50, mood: 1, rysy: [], dov: {}, job: 'hleda' })) as any;
  const L: { t: string; den: number; neb: number }[] = [];
  for (let i = 0; i < 60; i++) {
    const a = r.pick(M),
      b = r.pick(M);
    if (a === b || !poKolejich(a, b)) continue;
    for (const t of ['zil', 'drezina', 'motorova', 'parni', 'obrneny', 'spoj']) {
      const c = planCesty(G, b, auto(t, a), a, false);
      if (!c.ne || !/uhl|naft|benz|jídl|paliv/i.test(c.ne)) L.push({ t, den: c.den / c.km, neb: c.neb });
    }
  }
  const v = (t: string) => prum(L.filter(q => q.t === t).map(q => 1 / q.den));
  console.log('  kilometrů za den:', ['zil', 'drezina', 'motorova', 'parni', 'obrneny', 'spoj'].map(t => `${t} ${Math.round(v(t))}`).join(', '));
  ok(
    'po opravené trati nikdo nepřepadá',
    L.filter(q => q.t !== 'zil').every(q => q.neb === 0)
  );
  ok('drezína, vozík a lokomotiva jsou znatelně rychlejší jedna než druhá', v('drezina') * 1.3 < v('motorova') && v('motorova') * 1.2 < v('parni'));
  ok('vlak je rychlejší než náklaďák po silnici', v('parni') > v('zil') && v('spoj') > v('zil'));
}
// ——— trasa: s vlakem se jezdí bez stráže a vynese víc ———
for (const rub of [6000, 60000]) {
  const V: Record<string, number[]> = {},
    K: Record<string, number[]> = {};
  let straz = 0;
  for (const a of ['moskva', 'gorkij', 'sverdlovsk', 'novosibirsk', 'charkov', 'kujbysev', 'irkutsk', 'rostov'].filter(m => MESTO[m] && naTrati(m)))
    for (const t of ['ziguli', 'zil', 'kamaz', 'motorova', 'parni', 'obrneny']) {
      svet(a, 41, rub);
      zapisCeny(a);
      let nej = '',
        top = -1e9;
      for (const c of CITIES)
        if (c.id !== a && c.pop >= 2 && naTrati(c.id) && kmI(ix(a), ix(c.id)) < 1100) {
          zapisCeny(c.id);
          const o = TR.odhad(G, auto(t, a), a, c.id, TR.SAM, TR.SAM, 0);
          if (!o.ne && o.den > top) ((top = o.den), (nej = c.id));
        }
      if (!nej) continue;
      const x = auto(t, a);
      S.auta = [x];
      S.trasy = [];
      const st = AUT[t].kudy === 'koleje' ? 0 : TR.kolikStrazi(G, x, a, nej, TR.SAM, TR.SAM);
      if (AUT[t].kudy === 'koleje') straz += TR.kolikStrazi(G, x, a, nej, TR.SAM, TR.SAM);
      TR.zalozTrasu(G, x, a, nej, TR.SAM, TR.SAM, st);
      let sum = 0;
      const ch = R.ch;
      R.ch = () => false;
      for (let d = 0; d < 21; d++) {
        S.t += 1440;
        denSvazu(G, []);
        TR.denTras(G, []);
        for (const q of TR.trasy()) sum += q.dnes;
      }
      R.ch = ch;
      (V[t] ||= []).push((sum / 21) * 7 - (Math.max(0, 95 - x.st) * 0.4 * Math.sqrt(AUT[t].cena / 100)) / 3);
      (K[t] ||= []).push(kmI(ix(a), ix(nej)));
    }
  console.log(
    `  s ${rub} ₽ za týden:`,
    Object.entries(V)
      .map(([t, L]) => `${t} ${Math.round(prum(L))} (${Math.round(prum(K[t]))} km)`)
      .join(', ')
  );
  // stráž se u vlaku skoro nikdy nevyplatí: jede rychle a zastavuje jen v městech
  ok('na trati není koho hlídat', straz <= 3, String(straz));
  ok('parní vlak vydělá víc než náklaďák', prum(V.parni) > prum(V.zil) * 1.15, `${Math.round(prum(V.parni))} proti ${Math.round(prum(V.zil))}`);
}
// ——— vlaky, které jezdí samy ———
{
  svet('moskva', 5, 5000);
  const L = vlakyTed();
  ok('po síti jezdí vlaky', L.length > 0 && L.every(q => q.t >= 0 && q.t <= 1 && !!poKolejich(q.a, q.b)), String(L.length));
  ok('jízdní řád má co ukázat', jizdniRad('moskva').length > 0, String(jizdniRad('moskva').length));
}
// Sáně od hlasu: v dřívějších hrách zůstaly stát jako psí v malém místě za městem. Teď čekají doma a jezdí jen po sněhu.
{
  svet('jakutsk', 5, 1000);
  const male = mistoHlasu('jakut0');
  S.auta = [auto('sane', male), { ...auto('sane', 'jakutsk'), id: 'moje' }];
  srovnejSane();
  ok('bez daru se sáně nemění', S.auta[0].t === 'sane' && S.auta[0].kde === male);
  S.hl = { ...(S.hl || {}), dary: [{ id: 'jakut0' }] } as any;
  // od hlasu jsou jen ty, které mají v deníku převzetí na tom místě
  S.denik = [[1, 'sane', `${AUT.sane.cs} je tvoje. ${misto(male)?.cs}`]] as any;
  srovnejSane();
  ok('sáně od hlasu stojí doma jako sobí', S.auta[0].t === 'sobi' && S.auta[0].kde === domov(), S.auta[0].kde);
  ok('koupené psí sáně zůstaly', S.auta[1].t === 'sane');
  const rok = [...Array(36)].map((_, i) => ((S.t = 1440 * i * 10 + 720), planCesty(G, 'viljujsk', { ...S.auta[0], kde: 'jakutsk' }).ne || ''));
  ok('sobi jedou jen po sněhu', rok.some(n => !n) && rok.some(n => n.includes('sněhu')), `${rok.filter(n => !n).length * 10} dní v roce`);
}
