// Çelësi i mesazhit kur fshirja e llogarisë dështon. TT012: pronari i fundit aktiv nuk mund ta
// fshijë llogarinë, sepse Studio do mbetej pa pronar.
export function mesazhiIFshirjes(
  gabimi: unknown,
): "cilesimet.fshirjaPronariIFundit" | "cilesimet.fshirjaGabim" {
  const kodi = (gabimi as { code?: string } | null)?.code;
  return kodi === "TT012" ? "cilesimet.fshirjaPronariIFundit" : "cilesimet.fshirjaGabim";
}
