// A u fol gjatë regjistrimit? Gemini, kur merr një regjistrim pa zë, shpesh "hamendëson" fjali që
// askush s'i ka thënë. Prandaj heshtja kapet në telefon dhe nuk dërgohet fare.

// Sa shpesh matet niveli i zërit.
export const MATJA_MS = 100;
// Fillimi nuk numërohet: prekja e butonit dhe dridhja dëgjohen në mikrofon.
const FILLIMI_MS = 300;
// Rreth 0.3 sekonda zë: një krismë e vetme nuk mjafton, "po" mjafton.
const MATJET_ME_ZE = 3;
// Zëri duhet të dalë mbi zhurmën e dhomës kaq decibel.
const MBI_ZHURMEN_DB = 8;

export type MatjaEZerit = { ms: number; db: number };

// Nivelet janë në decibel (0 = më i forti). iOS jep mesataren, Android kulmin, që është më i lartë.
export function uFol(
  matjet: MatjaEZerit[],
  platforma: "ios" | "android",
): boolean {
  const nivelet = matjet.filter((m) => m.ms >= FILLIMI_MS).map((m) => m.db);
  if (nivelet.length < MATJET_ME_ZE) return false;
  const teRenditura = [...nivelet].sort((a, b) => a - b);
  const zhurma = teRenditura[Math.floor(teRenditura.length * 0.1)];
  const kufiri = platforma === "ios" ? -42 : -34;
  // Kush flet pa asnjë pauzë nuk lë "zhurmë" për krahasim: zëri i fortë pranohet gjithsesi.
  const iForte = kufiri + 14;
  const meZe = nivelet.filter(
    (db) => db > iForte || (db > kufiri && db > zhurma + MBI_ZHURMEN_DB),
  );
  return meZe.length >= MATJET_ME_ZE;
}
