// Úklid grafické karty: co zmizelo ze světa, to v ní nesmí zůstat. Bez toho hra po hodinách hraní zpomaluje.
import type * as THREE from 'three';
/** Materiály posledního zrušeného kusu světa. Drží se do dalšího, aby si nové město nebo dům nemusely shadery znovu překládat. */
const DRZI: Record<string, THREE.Material[]> = {};
/** Zahodí materiály; druh = kdo je používal. Pustí se až ve chvíli, kdy stejný druh zahazuje další várku. */
export function pustMat(druh: string, L: Iterable<THREE.Material>) {
  const nove = [...new Set(L)],
    zije = new Set(nove);
  for (const m of DRZI[druh] || []) if (!zije.has(m)) m.dispose();
  DRZI[druh] = nove;
}
/** Zahodí celý kus světa: tvary hned, materiály s dalším kusem. Tvar s userData.drz patří zásobě a zůstává. */
export function pust(druh: string, root: THREE.Object3D) {
  const M: THREE.Material[] = [];
  root.traverse((o: any) => {
    if (o.isInstancedMesh) o.dispose();
    // všechny Sprite mají v knihovně jeden společný tvar
    if (!o.isSprite && !o.geometry?.userData.drz) o.geometry?.dispose();
    for (const m of o.material ? [].concat(o.material) : []) M.push(m);
  });
  pustMat(druh, M);
}
/** Malá věc na jedno použití: zmizí hned a celá. Obrázky jsou společné, ty zůstávají. */
export function zahod(o: THREE.Object3D | null | undefined) {
  if (!o) return;
  o.removeFromParent();
  o.traverse((q: any) => {
    if (q.isInstancedMesh) q.dispose();
    if (!q.isSprite) q.geometry?.dispose();
    for (const m of q.material ? [].concat(q.material) : []) (m as THREE.Material).dispose();
  });
}
