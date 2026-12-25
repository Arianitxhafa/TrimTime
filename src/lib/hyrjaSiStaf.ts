// Berberi zgjedh "Punon te Studio Burimi?" para se të hyjë ose të regjistrohet. Zgjedhja ruhet këtu
// derisa të hapet sesioni; pastaj _layout.tsx hap "Bashkohu me stafin", që i dërgon kërkesën pronarit.
let siStaf = false;

export function ruajHyrjenSiStaf(po: boolean) {
  siStaf = po;
}

// Kthen zgjedhjen (një herë) dhe e pastron.
export function merrHyrjenSiStaf(): boolean {
  const po = siStaf;
  siStaf = false;
  return po;
}
