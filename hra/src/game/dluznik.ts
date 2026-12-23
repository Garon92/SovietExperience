// Směnky: cizí dluhy se dají levně koupit a vymáhat. Dlužník bydlí v některém bytě tady ve městě.
import { S, cityS, dayN } from '../core/state';
import { rng, hash } from '../core/rng';
import { ic } from '../ui/kit';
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
const J = ['Rodion', 'Valentina', 'Arkadij', 'Zinaida', 'Prochor', 'Raisa', 'Demjan', 'Marfa', 'Filip', 'Ludmila', 'Gleb', 'Inna'];
/** Najde byt, kde dlužník bydlí; nastaví ji hra při startu. */
export const kdeBydli = { byt: (): string => '' };
export const dluznik = {
  nabidka(): Smenka[] {
    const c = cityS(),
      d = dayN();
    if (c.smenD !== undefined && d - c.smenD < 4) return c.smen || [];
    const r = rng(hash('smenky' + S.city + d + S.seed));
    c.smenD = d;
    c.smen = [...Array(2)].map((_, i) => {
      const k = Math.round((r.f(60, 260) * (1 + S.lvl / 8)) / 10) * 10;
      return { id: 's' + d + i, kdo: r.pick(J), kolik: k, za: Math.round((k * r.f(0.22, 0.5)) / 5) * 5, mesto: S.city, do: d + 20 };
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
    S.rub -= s.za;
    const c = cityS();
    c.smen = c.smen!.filter(x => x !== s);
    this.moje().push({ ...s, key });
    c.tips.push({ key, ic: 'coin' });
    return '';
  },
  html(cz: (v: number) => string): string {
    const M = this.moje(),
      N = this.nabidka();
    return (
      M.map(
        s =>
          `<div class="zak" style="grid-template-columns:1fr auto"><b>${s.kdo}</b><small style="grid-column:1">${s.mesto === S.city ? 'bydlí na mapě u mince' : 'v jiném městě'}</small><span class="od" style="grid-column:2">${cz(s.kolik)} ₽</span></div>`
      ).join('') +
      N.map(
        (s, i) =>
          `<div class="zak" style="grid-template-columns:1fr auto;opacity:.92" ${T('Cizí dluh', 'Koupíš papír, zbytek si vymůžeš.', [['dluží', cz(s.kolik) + ' ₽', 1]] as any)}><b>${s.kdo} dluží ${cz(s.kolik)} ₽</b><small style="grid-column:1">směnka na prodej</small><button class="bt" style="grid-column:2" data-smen="${i}" ${S.rub >= s.za ? '' : 'disabled'}>${cz(s.za)} ₽</button></div>`
      ).join('')
    );
  },
  /** Bydlí v tomhle bytě někdo, kdo mi dluží? */
  tady: (key: string): Smenka | undefined => (S.smenky || []).find(s => s.mesto === S.city && s.key === key)
};
void ic;
