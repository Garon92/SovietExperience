// Dlouhý výpočet po kouskách: mezi nimi hra kreslí dál. Kdo na výsledek počkat nemůže, dopočítá si ho naráz.
export type Kousky<T = void> = Generator<void, T, void>;
/** Dopočítá to celé hned. */
export function naraz<T>(g: Kousky<T>): T {
  for (;;) {
    const q = g.next();
    if (q.done) return q.value;
  }
}
export const PO = {
  /** smí se počítat po kouskách? Zkoušky a zrychlený robot chtějí výsledek hned */ smi: () => false,
  /** co se zrovna počítá */ g: null as Kousky<unknown> | null,
  /** právě běží jeden kousek: co si výpočet sám zavolá, to se na nic neodkládá */ uvnitr: false,
  /** na výsledek někdo čeká a počítá si ho sám */ ceka: false,
  /** minuty, které mezitím uplynuly a připíšou se, až bude spočítáno */ dluh: 0
};
/** Počítá nejvýš `ms` milisekund. Vrátí, jestli už není co počítat. */
export function kousek(ms: number): boolean {
  const g = PO.g;
  if (!g || PO.uvnitr) return !g;
  const t0 = performance.now();
  PO.uvnitr = true;
  try {
    while (PO.g === g) {
      if (g.next().done) PO.g = null;
      else if (performance.now() - t0 >= ms) break;
    }
  } catch (e) {
    PO.g = null;
    throw e;
  } finally {
    PO.uvnitr = false;
  }
  return !PO.g;
}
/** Dopočítá, co je rozdělané: ukládá se, odjíždí se, nebo čas poskočí o kus dál. */
export const dodelej = (): void => void (PO.uvnitr || kousek(Infinity));
let smi = 8;
/** Kolik milisekund si výpočet vezme z jednoho obrázku, aby se jich nekreslilo míň. @param dt jak dlouho trval ten poslední (s) */
export const podil = (dt: number): number => (smi = Math.max(4, Math.min(11, smi + (dt > 0.021 ? -1 : 0.5))));
/** Do dalšího obrázku. Okno na pozadí se nekreslí, tam rozhodne čas. */
const obrazek = () =>
  new Promise<void>(r => {
    const t = setTimeout(r, 120);
    requestAnimationFrame(() => (clearTimeout(t), r()));
  });
/** Spočítá to po kouskách a počká na výsledek. */
export async function klidne<T>(g: Kousky<T>): Promise<T> {
  if (!PO.smi()) return naraz(g);
  dodelej();
  let v!: T;
  const w = (function* () {
    v = yield* g;
  })();
  PO.g = w;
  PO.ceka = true;
  try {
    while (PO.g === w && !kousek(12)) await obrazek();
  } finally {
    PO.ceka = false;
  }
  return v;
}
/** Výpočet si na chvíli něco ve hře přehodí. `vem` to přehodí a vrátí, jak to dát zpátky: mezi kousky vidí zbytek hry všechno po svém. */
export function* pujc<T>(g: Kousky<T>, vem: () => () => void): Kousky<T> {
  for (;;) {
    const vrat = vem();
    let q: IteratorResult<void, T>;
    try {
      q = g.next();
    } finally {
      vrat();
    }
    if (q.done) return q.value;
    yield;
  }
}
