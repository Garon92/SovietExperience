// Kontrola dat: každý odkaz na věc, recept, nepřítele, ikonu a dovednost musí někam vést.   node tools/test/spust.mjs veci
// Příhody jen počítá a hlásí jejich id, texty nevypisuje (spoilery).
import { ITEMS, LOOT, THEME } from '../../src/data/items';
import { uziti } from '../../src/data/uziti';
import { RECEPTY, ROZ, zbude } from '../../src/data/kraft';
import { UPRAVY, DILY, MAT } from '../../src/data/dilna';
import { JIDLA, DRUHY as DRUHYJ } from '../../src/data/kuchyne';
import { STAVBY, VYZKUM } from '../../src/data/vyroba';
import { DRUZICE } from '../../src/data/raketa';
import { AUTA, VYLEPSENI } from '../../src/data/auta';
import { RADY } from '../../src/data/boj';
import { FOES, RULES, STATIONS, SCRAP, RAD_BYT, RAD_KRAJE, MOD } from '../../src/data/rules';
import { NEPRATELE, KRAJANE, SEFOVE } from '../../src/data/nepratele';
import { TAHY } from '../../src/data/najezdy';
import { SIT, SITM } from '../../src/data/situace';
import { PROBLEMY } from '../../src/data/problemy';
import { PORUCHY } from '../../src/data/poruchy';
import { FRAKCE, STAVBY5, PLANY5, VYHLASKY, HLAVNI } from '../../src/data/moc';
import { SCHOP, CESTY, STRANKY, POVOLANI, DOV } from '../../src/data/postava';
import { UCINKY } from '../../src/data/ucinky';
import { KRAJE, KRAJ } from '../../src/data/kraje';
import { CITIES, MESTO } from '../../src/data/cities';
import { ZB, OTRESY } from '../../src/data/zbozi';
import { RYSY, PRANI, TAJ } from '../../src/data/lide';
import { DRUHY } from '../../src/data/mista';
import { JMENA } from '../../src/data/pojmenovane';
import { STANICE } from '../../src/data/radio';
import { KORIST } from '../../src/data/korist';
import { IC } from '../../src/ui/icons.gen';

const chyby: string[] = [],
  zle = (kde: string, co: string) => chyby.push(`${kde}: ${co}`);
const vec = (i: any, kde: string) => typeof i === 'string' && i[0] !== '#' && !ITEMS[i] && zle(kde, 'neznámá věc ' + i);
const dvoj = (L: any, kde: string) => Array.isArray(L) && L.forEach(x => vec(Array.isArray(x) ? x[0] : x, kde));
const F = { ...FOES, ...NEPRATELE } as Record<string, any>,
  nep = (i: any, kde: string) => typeof i === 'string' && !F[i] && zle(kde, 'neznámý soupeř ' + i);
const loot = (i: any, kde: string) => typeof i === 'string' && !(LOOT as any)[i] && !(KORIST as any)[i] && zle(kde, 'neznámá kořist ' + i);

// ——— ikony: každé pole ic v datech ———
const videl = new Set<any>();
const ikony = (x: any, kde: string, h = 0) => {
  if (!x || typeof x !== 'object' || h > 7 || videl.has(x)) return;
  videl.add(x);
  if (typeof x.ic === 'string' && x.ic && !(IC as any)[x.ic]) zle(kde, 'neznámá ikona ' + x.ic);
  for (const k in x) if (typeof x[k] === 'object') ikony(x[k], kde + '.' + (x[k]?.id || k), h + 1);
};
for (const [n, d] of Object.entries({
  ITEMS,
  THEME,
  UPRAVY,
  STAVBY,
  VYZKUM,
  DRUZICE,
  AUTA,
  VYLEPSENI,
  FOES,
  RULES,
  STATIONS,
  NEPRATELE,
  TAHY,
  SIT,
  PROBLEMY,
  PORUCHY,
  FRAKCE,
  STAVBY5,
  PLANY5,
  VYHLASKY,
  SCHOP,
  CESTY,
  STRANKY,
  POVOLANI,
  DOV,
  UCINKY,
  KRAJE,
  ZB,
  RYSY,
  PRANI,
  TAJ,
  DRUHY,
  JMENA,
  OTRESY,
  JIDLA,
  SEFOVE
}))
  ikony(d, n);

// ——— věci ———
for (const i in ITEMS) {
  const u = uziti(i);
  if (u.length < 2 && !/,/.test(u[0] || '')) zle('věc ' + i, 'málo použití: ' + u.join(', '));
}
for (const [k, L] of Object.entries(LOOT)) dvoj(L, 'kořist ' + k);
for (const [k, d] of Object.entries(THEME)) dvoj(d.add, 'téma ' + k);
for (const [k, d] of Object.entries(KORIST as any) as any) if (Array.isArray(d)) dvoj(d, 'kořist kraje ' + k);
for (const [k, L] of Object.entries(SCRAP)) dvoj(L, 'rozbití ' + k);
for (const [k, L] of Object.entries(ROZ)) (vec(k, 'rozebrání'), dvoj(L, 'rozebrání ' + k));
// co se nosí, z toho po rozebrání vždycky něco zbude
for (const d of Object.values(ITEMS))
  if (d.slot && RECEPTY.some(r => r.id === d.id) && !zbude(d.id).length) zle('rozebrání', d.id + ' jde nosit, ale ne rozebrat');
for (const r of RECEPTY) {
  vec(r.out, 'recept ' + r.id);
  dvoj(r.need, 'recept ' + r.id);
  const c = r.need.reduce((a, [i, n]) => a + (ITEMS[i]?.val || 0) * n, 0),
    v = (ITEMS[r.out]?.val || 0) * r.n;
  // rozštípat prkna na topení je ztráta schválně: katr z dřeva udělá víc prken, než z kolika se dá naštípat
  if (r.id !== 'drevo' && (v / c < 0.7 || v / c > 4.5)) zle('recept ' + r.id, `výrobek stojí ${(v / c).toFixed(2)}× surovin`);
}
for (const u of UPRAVY as any[]) dvoj(u.need || u.z, 'úprava ' + u.id);
for (const [k, L] of Object.entries(DILY))
  for (const d of L as any[])
    for (const m of d.m || d.mt || []) if (typeof m === 'string' && !(MAT as any)[m] && !ITEMS[m]) zle('díl ' + k, 'neznámý materiál ' + m);
for (const j of JIDLA)
  for (const x of j.z as string[])
    if (x[0] === '=') for (const y of x.slice(1).split('/')) vec(y, 'jídlo ' + j.id);
    else for (const y of x.split('/')) if (y !== '*' && !(DRUHYJ as any)[y]) zle('jídlo ' + j.id, 'neznámý druh ' + y);
for (const [k, d] of Object.entries(STAVBY) as any) {
  dvoj(d.cost, 'stroj ' + k);
  for (const r of d.recs || []) (r.out && vec(r.out, 'stroj ' + k), dvoj(r.in, 'stroj ' + k));
}
for (const a of AUTA as any[]) dvoj(a.cena2 || a.dily, 'auto ' + a.id);
for (const v of VYLEPSENI as any[]) dvoj(v.cena || v.need, 'úprava auta ' + v.id);

// ——— soupeři ———
for (const [k, d] of Object.entries(F)) if (d.loot) typeof d.loot === 'string' ? loot(d.loot, 'soupeř ' + k) : dvoj(d.loot, 'soupeř ' + k);
for (const [k, L] of Object.entries(KRAJANE)) L.forEach(x => nep(x[0], 'krajané ' + k));
for (const [k, s] of Object.entries(SEFOVE) as any) {
  if (!KRAJ[k]) zle('pán ' + k, 'neznámý kraj');
  for (const r of s.rad || []) if (!RULES[r] && !RADY[r]) zle('pán ' + k, 'neznámé pravidlo domu ' + r);
}
for (const r of [...RAD_BYT, ...Object.values(RAD_KRAJE)]) if (!RULES[r]) zle('pravidla domu', 'neznámé ' + r);

// ——— situace ———
const MISTNE = new Set(['m', 'k']),
  FRI = new Set(FRAKCE.map(f => 'f:' + f.id)),
  RYSI = new Set(RYSY.map(r => r.id)),
  SCHI = new Set(SCHOP.map(s => s.id)),
  STRI = new Set(STRANKY.map(s => s.id)),
  POVI = new Set(POVOLANI.map(p => p.id));
let voleb = 0;
for (const s of SIT) {
  const kde = 'situace ' + s.id;
  if (!s.o.length) zle(kde, 'žádná volba');
  for (const r of s.rys || []) if (!RYSI.has(r)) zle(kde, 'neznámá povaha ' + r);
  for (const k of s.kraj || []) if (!KRAJ[k]) zle(kde, 'neznámý kraj ' + k);
  // každá situace musí mít cestu ven i pro toho, kdo nic nemá
  if (!s.o.some(v => !v.ma && !v.da && !v.rub && !v.um && !v.cls && !v.str && !v.rys && !v.lidi && !(v as any).dov && !(v as any).a))
    zle(kde, 'nemá volbu pro každého');
  for (const v of s.o) {
    voleb++;
    (dvoj(v.ma, kde), dvoj(v.da, kde));
    if (v.um && !SCHI.has(v.um)) zle(kde, 'neznámá schopnost ' + v.um);
    if (v.cls && !POVI.has(v.cls)) zle(kde, 'neznámé povolání ' + v.cls);
    if (v.str && !STRI.has(v.str)) zle(kde, 'neznámá stránka ' + v.str);
    if (v.rys && !RYSI.has(v.rys)) zle(kde, 'neznámá povaha ' + v.rys);
    if (v.dov && !DOV[v.dov[0]]) zle(kde, 'neznámá dovednost ' + v.dov[0]);
    if (v.m && !MOD[v.m]) zle(kde, 'neznámé číslo postavy ' + v.m);
    if (v.p < 100 && !v.no) zle(kde, 'volba „nejistá“ bez neúspěchu');
    for (const f of [v.ok, v.no]) {
      if (!f) continue;
      (vec(f.give, kde), dvoj(f.vez, kde), dvoj(f.skl, kde));
      if (f.loot) loot(f.loot, kde);
      if (f.boj) nep(f.boj[0], kde);
      if (f.uc && !UCINKY[f.uc[0]]) zle(kde, 'neznámý účinek ' + f.uc[0]);
      if (f.bez && !UCINKY[f.bez]) zle(kde, 'neznámý účinek ' + f.bez);
      if (f.dov && !DOV[f.dov[0]]) zle(kde, 'neznámá dovednost ' + f.dov[0]);
      if (f.dal && !SITM[f.dal[0]]) zle(kde, 'pokračuje do neznáma ' + f.dal[0]);
      if (f.cena && !(ZB as any)[f.cena[0]]) zle(kde, 'neznámé zboží ' + f.cena[0]);
      for (const p in f.pov || {}) if (!MISTNE.has(p) && !FRI.has(p)) zle(kde, 'neznámá pověst ' + p);
      if ((f.t || '').length > 90) zle(kde, 'dlouhý text ' + f.t.length);
    }
  }
  if (s.t.length > 120) zle(kde, 'dlouhý úvod ' + s.t.length);
}
for (const p of PROBLEMY) {
  const kde = 'problém ' + p.id;
  (nep(p.sila[1], kde), dvoj(p.obchod[1], kde), dvoj(p.tech[1], kde));
  for (const k of p.kr || []) if (!KRAJ[k]) zle(kde, 'neznámý kraj ' + k);
}

// ——— země ———
for (const c of CITIES) {
  if (!KRAJ[c.kraj]) zle('město ' + c.id, 'neznámý kraj ' + c.kraj);
  for (const n of (c as any).roads || []) if (!MESTO[Array.isArray(n) ? n[0] : n]) zle('město ' + c.id, 'silnice nikam');
}
for (const k of KRAJE) {
  if (!MESTO[k.start]) zle('kraj ' + k.id, 'neznámý začátek');
  if (!MESTO[HLAVNI[k.id]]) zle('kraj ' + k.id, 'neznámé hlavní město');
  if (!STANICE[k.id] && k.id !== 'moskva') zle('kraj ' + k.id, 'chybí stanice');
  if (!SEFOVE[k.id]) zle('kraj ' + k.id, 'chybí pán');
}

console.log(
  `věcí ${Object.keys(ITEMS).length}, receptů ${RECEPTY.length}, úprav ${UPRAVY.length}, jídel ${JIDLA.length}, strojů ${Object.keys(STAVBY).length}, soupeřů ${Object.keys(F).length}, schopností ${SCHOP.length}, měst ${CITIES.length}, situací ${SIT.length} (voleb ${voleb}), problémů ${PROBLEMY.length}`
);
if (chyby.length) {
  console.log(chyby.slice(0, 60).join('\n'));
  console.log('CHYB', chyby.length);
  process.exitCode = 1;
} else console.log('OK');
