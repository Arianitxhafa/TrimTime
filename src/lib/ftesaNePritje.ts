// Kodi i ftesës që berberi shkruan te hyrja ose regjistrimi, para se të ketë llogari të hapur.
// Ruhet këtu derisa të hyjë; pastaj _layout.tsx hap "Bashkohu me stafin" me kodin e plotësuar.
let kodiNePritje: string | null = null;

export function ruajFtesenNePritje(kodi: string) {
  kodiNePritje = kodi.trim().toUpperCase() || null;
}

// Kthen kodin (një herë) dhe e pastron.
export function merrFtesenNePritje(): string | null {
  const kodi = kodiNePritje;
  kodiNePritje = null;
  return kodi;
}
