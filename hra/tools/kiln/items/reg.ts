// Seznam předmětů v pořadí atlasu a registr jejich stavitelů.
import type * as THREE from 'three';
import type { View } from './pt';
export const IDS =
  'tusonka sguscenka chleb sproty okurky pohanka caj cukr vodka voda brambory cokolada obvaz jod penicilin zelenka lekarnicka prasky gp5 filtr usanka vatnik valenky bagancata helma vesta batoh nuz sekera pacidlo hasak pistole brokovnice puska samopal molotov naboje9 naboje12 naboje762 baterka baterie radio dozimetr budik hodinky magnetofon fotak zarovka elektronka hra hrebiky prkna drevo latka drat izolepa lano kanystr soucastky cigarety zapalky svicka mydlo samovar matrjoska odznak harmonika klice noviny kniha sachy cihly uhli srot ocel maso ryba repa cibule cesnek houby med mouka ryze salo suchary kompot kumys vino kaviar kava sul obili bylinky esus uhlicko dlaha morfium adrenalin prach ledek sira kourovka kyselina svetlice plyn granat dynamit mina past kladivo kosa lopatka hokejka savle krumpac obusek revolver obrez ppsh sks svd kulomet kuse raketnice sipky kozich plast oblek chalat rukavice svarbryle sala kukla holinky papacha tubetejka tankukla pancir krosna avoska dziny lyze kompas dalekohled naradi paklice udice varic spacak mapa kazeta vysilacka petrolejka svarecka pila film kuze kozesina guma sklo cu hlinik titan bavlna ropa cement bakelit papir barva trubka civka lozisko kabel cip aku pneu motor kolej panel trafo turbina uran ikona kytara deska zlato dolary vonavka sputnik medaile dopis mic misa razitko propustka televizor talony ruda spoj v_cerv v_zel v_modr v_cern v_zlat v_hvez m_tempo m_uspora m_vytezek dil_rak druzice pisek kabat parka bunda kulich kepka satek'.split(
    ' '
  );
export type Item = { g: THREE.Object3D; v: View };
export const I: Record<string, () => Item> = {};
