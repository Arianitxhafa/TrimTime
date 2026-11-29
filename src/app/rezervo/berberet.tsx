import ListaEBerbereve from "../../components/ListaEBerbereve";

// "Rezervo" te faqja e Studios: lista e berberëve hapet mbi faqen, pa kaluar te tab-i Rezervo.
export default function BerberetNgaStudio() {
  return <ListaEBerbereve meKartenEStudios={false} nenStatusBar={false} />;
}
