// Shishet Gabri, të prera nga fotot e listës së Studios. Janë brenda aplikacionit, sipas kodit në emër.
const SHISHET: Record<string, number> = {
  A1: require("../../assets/produktet/a1.jpg"),
  A2: require("../../assets/produktet/a2.jpg"),
  A3: require("../../assets/produktet/a3.jpg"),
  A4: require("../../assets/produktet/a4.jpg"),
  A5: require("../../assets/produktet/a5.jpg"),
  A6: require("../../assets/produktet/a6.jpg"),
  S1: require("../../assets/produktet/s1.jpg"),
  S2: require("../../assets/produktet/s2.jpg"),
  S3: require("../../assets/produktet/s3.jpg"),
  S4: require("../../assets/produktet/s4.jpg"),
  S5: require("../../assets/produktet/s5.jpg"),
};

// "Gabri After Shave Cologne A2 Luxury Groomed" → "A2"; null kur nuk është një nga shishet tona.
export function kodiIShishes(emri: string): string | null {
  if (!/gabri/i.test(emri)) return null;
  const kodi = /\b(A[1-6]|S[1-5])\b/i.exec(emri)?.[1];
  return kodi ? kodi.toUpperCase() : null;
}

export function shishjaEProduktit(emri: string): number | null {
  const kodi = kodiIShishes(emri);
  return kodi ? SHISHET[kodi] : null;
}
