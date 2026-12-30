// Směnky: cizí dluhy se dají levně koupit a vymáhat. Dlužník bydlí v některém bytě tady ve městě.
import { jmeno } from '../data/jmena';
import { S, cityS, dayN, kapsa } from '../core/state';
import { rng, hash } from '../core/rng';
import { misto } from '../data/mista';
import { T } from '../ui/rozhovor';
export interface Smenka {
  id: string;
  kdo: string;
  kolik: number;
  /** za kolik se dá koupit */ za: number;
  mesto: string;
  key?: string;
  do: number;
}
/** Najde byt, kde dlužník bydlí; nastaví ji hra při startu. */
export const kdeBydli = { byt: (): string => '', kde: (key: string): string => key && '' };
export const dluznik = {
  nabidka(): Smenka[] {
    const c = cityS(),
      d = dayN();
    if (c.smenD !== undefined && d - c.smenD < 4) return c.smen || [];
    const r = rng(hash('smenky' + S.city + d + S.seed));
    c.smenD = d;
    c.smen = [...Array(2)].map((_, i) => {
      const k = Math.round((r.f(60, 260) * (1 + S.lvl / 8)) / 10) * 10;
      return {
        id: 's' + d + i,
        kdo: jmeno(c.kraj || 'stred', r.ch(0.5), r).split(' ')[0],
        kolik: k,
        za: Math.round((k * r.f(0.22, 0.5)) / 5) * 5,
        mesto: S.city,
        do: d + 20
      };
    });
    return c.smen!;
  },
  moje: (): Smenka[] => (S.smenky ||= []),
  kup(i: number): string {
    const s = this.nabidka()[i];
    if (!s) return 'Už je pryč';
    if (S.rub < s.za) return 'Nemáš dost peněz';
    const key = kdeBydli.byt();
    if (!key) return 'Dlužník utekl';
    kapsa(-s.za);
    const c = cityS();
    c.smen = c.smen!.filter(x => x !== s);
    this.moje().push({ ...s, key });
    return '';
  },
  /** Kdo dluží hráči a kde ho najde. */
  htmlMoje(cz: (v: number) => string): string {
    return this.moje()
      .map(
        s =>
          `<div class="zak" style="grid-template-columns:1fr auto"><b>${s.kdo}</b><small style="grid-column:1">${s.mesto === S.city ? (s.key && kdeBydli.kde(s.key)) || 'bydlí tady ve městě' : 'bydlí jinde: ' + misto(s.mesto)?.cs}</small><span class="od" style="grid-column:2">${cz(s.kolik)} ₽</span></div>`
      )
      .join('');
  },
  /** Cizí dluhy na prodej. */
  htmlNabidka(cz: (v: number) => string): string {
    return this.nabidka()
      .map(
        (s, i) =>
          `<div class="zak" style="grid-template-columns:1fr auto;opacity:.92" ${T('Cizí dluh', 'Koupíš papír a peníze si pak vybereš u dlužníka doma. Bydlí tady ve městě.', [['dluží', cz(s.kolik) + ' ₽', 1]] as any)}><b>${s.kdo} dluží ${cz(s.kolik)} ₽</b><small style="grid-column:1">směnka na prodej</small><button class="bt" style="grid-column:2" data-smen="${i}" ${S.rub >= s.za ? '' : `disabled ${T('Koupit', 'Na to nemáš peníze.', [['zaplatíš', cz(s.za) + ' ₽', -1]] as any)}`}>Koupit za ${cz(s.za)} ₽</button></div>`
      )
      .join('');
  },
  /** Čím se dlužník hlásí ke své směnce. Samotné číslo mají stejné i směnky z jiných měst, koupené týž den. */
  klic: (s: Smenka) => s.mesto + '/' + s.id,
  podle: (k?: string): Smenka | undefined => (k ? (S.smenky || []).find(s => dluznik.klic(s) === k) : undefined),
  /** Konec dluhu, ať už se zaplatil, nebo zmizel i s dlužníkem. Vrátí, co na směnce stálo. */
  zrus(k?: string): number {
    const s = this.podle(k),
      c = s && S.cities[s.mesto];
    if (!s) return 0;
    S.smenky = S.smenky!.filter(x => x !== s);
    if (c) c.tips = c.tips.filter(t => t.key !== s.key);
    return s.kolik;
  },
  /** Kdo se urazil nebo utekl, ten už doma není a jeho dluh je jen papír. Vrátí, kolik jich odešlo. */
  uklid(): number {
    const L = (S.smenky || []).filter(s => {
      const c = S.cities[s.mesto];
      return c?.met?.['dl-' + s.id] || c?.dead?.['dl-' + s.id];
    });
    for (const s of L) this.zrus(dluznik.klic(s));
    return L.length;
  },
  /** Bydlí v tomhle bytě někdo, kdo mi dluží? */
  tady: (key: string, mesto = S.city): Smenka | undefined => (S.smenky || []).find(s => s.mesto === mesto && s.key === key)
};
