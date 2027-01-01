// Vlastní volby hráče, které nepatří do uložené hry. Stojí samy, ať se k nim dostane i svět a zkoušky bez okének.
export interface Volby {
  jas: number;
  vel: number;
  /** mumlání lidí při řeči */ hlasy: number;
  /** řazení věcí v batohu */ raz: number;
  /** tempo boje */ boj: number;
  /** pohledy z očí ve vzácných chvílích */ oci: number;
  /** jak rychle se hlava otáčí za myší */ mys: number;
  /** mapa města naživo místo kresby */ zive?: 0 | 1;
  /** odkud se hráč dívá: 0 šikmo, 1 skoro kolmo shora, 2 vlastníma očima */ shora?: 0 | 1 | 2;
  /** kdo chodí z očí, tomu boj a stavění ukazuje kamera šikmo (0), nebo shora (1) */ naklon?: 0 | 1;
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
// pohled se neukládá: po načtení se hra vždycky dívá šikmo
export const volby: Volby = { jas: 1, vel: 1, hlasy: 1, raz: 0, boj: 1, oci: 1, mys: 1, ...JSON.parse(cti('se.volby') || '{}'), shora: 0, naklon: 0 };
/** Sklon kamery, když se hráč zrovna nedívá vlastníma očima: 0 šikmo, 1 shora. */
export const sklon = (): 0 | 1 => (volby.shora === 2 ? volby.naklon || 0 : volby.shora || 0);
export const pis = () => {
  try {
    localStorage.setItem('se.volby', JSON.stringify({ ...volby, shora: undefined, naklon: undefined }));
  } catch {}
};
