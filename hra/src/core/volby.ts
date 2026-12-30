// Vlastní volby hráče, které nepatří do uložené hry. Stojí samy, ať se k nim dostane i svět a zkoušky bez okének.
export interface Volby {
  jas: number;
  vel: number;
  /** mumlání lidí při řeči */ hlasy: number;
  /** řazení věcí v batohu */ raz: number;
  /** tempo boje */ boj: number;
  /** pohledy z očí ve vzácných chvílích */ oci: number;
  /** mapa města naživo místo kresby */ zive?: 0 | 1;
  /** pohled skoro kolmo shora místo šikmého */ shora?: 0 | 1;
  /** u lidí se rozdíl doplácí v rublech; 0 = jen věc za věc */ rub?: 0 | 1;
  /** jemnost obrazu; bez ní se hra řídí sama */ q?: 0 | 1 | 2;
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
