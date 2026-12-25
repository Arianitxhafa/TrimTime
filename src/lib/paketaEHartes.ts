import { Asset } from "expo-asset";
import { File } from "expo-file-system";

// Harta e Mitrovicës e ruajtur në aplikacion (e përgatit skriptet/paketo-harten.mjs), si base64 për
// faqen e hartës. Lexohet një herë. Kur s'lexohet, kthen null dhe harta merret nga interneti.
let leximi: Promise<string | null> | null = null;

async function lexo() {
  const skedari = await Asset.fromModule(
    require("../../assets/harta/mitrovica.db"),
  ).downloadAsync();
  if (!skedari.localUri) throw new Error("Harta e ruajtur mungon");
  return new File(skedari.localUri).base64();
}

export function paketaEHartes() {
  leximi ??= lexo().catch(() => {
    leximi = null;
    return null;
  });
  return leximi;
}
