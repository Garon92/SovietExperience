// Vlastní volby hráče, které nepatří do uložené hry. Stojí samy, ať se k nim dostane i svět a zkoušky bez okének.
export interface Volby {
  jas: number;
  vel: number;
  /** mumlání lidí při řeči */ hlasy: number;
  /** řazení věcí v batohu */ raz: number;
  /** tempo boje */ boj: number;
  /** pohledy z očí ve vzácných chvílích */ oci: number;
  /** jemnost obrazu; dokud ji hráč nezvolí, řídí se hra sama */ q?: 0 | 1 | 2;
}
function cti(k: string) {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
}
export const volby: Volby = { jas: 1, vel: 1, hlasy: 1, raz: 0, boj: 1, oci: 1, ...JSON.parse(cti('se.volby') || '{}') };
export const pis = () => {
  try {
    localStorage.setItem('se.volby', JSON.stringify(volby));
  } catch {}
};
