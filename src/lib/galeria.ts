import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { zgjidhNgaTeLejuarat } from "./fototELejuara";
import { lejoFotot } from "./lejet";

export type FotoNgaGaleria = { uri: string; mimeType: string };

const GJERESIA_MAX = 1600;

// E pret foton në mes sipas raportit (gjerësi : lartësi) dhe e zvogëlon.
async function pergatit(
  uri: string,
  aspekti?: [number, number],
): Promise<FotoNgaGaleria> {
  const origjinali = await ImageManipulator.manipulate(uri).renderAsync();
  const { width, height } = origjinali;
  const konteksti = ImageManipulator.manipulate(origjinali);
  let gjeresia = width;
  if (aspekti) {
    const raporti = aspekti[0] / aspekti[1];
    gjeresia = Math.floor(Math.min(width, height * raporti));
    const lartesia = Math.floor(Math.min(height, width / raporti));
    konteksti.crop({
      originX: Math.floor((width - gjeresia) / 2),
      originY: Math.floor((height - lartesia) / 2),
      width: gjeresia,
      height: lartesia,
    });
  }
  if (gjeresia > GJERESIA_MAX)
    konteksti.resize({ width: GJERESIA_MAX, height: null });
  const rezultati = await (
    await konteksti.renderAsync()
  ).saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
  return { uri: rezultati.uri, mimeType: "image/jpeg" };
}

// Një foto nga galeria, sipas lejes: me të gjitha fotot hapet zgjedhësi i sistemit; me "vetëm të
// zgjedhurat" ekrani ynë me ato foto. null kur anulohet ose refuzohet.
export async function merrNgaGaleria({
  aspekti,
  cilesia = 0.8,
}: {
  aspekti?: [number, number];
  cilesia?: number;
}): Promise<FotoNgaGaleria | null> {
  const qasja = await lejoFotot();
  if (qasja === "asnje") return null;

  if (qasja === "te_zgjedhura") {
    const uri = await zgjidhNgaTeLejuarat();
    return uri ? pergatit(uri, aspekti) : null;
  }

  const rezultati = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsEditing: aspekti !== undefined,
    aspect: aspekti,
    quality: cilesia,
    exif: false,
  });
  const asset = rezultati.canceled ? null : rezultati.assets?.[0];
  return asset
    ? { uri: asset.uri, mimeType: asset.mimeType ?? "image/jpeg" }
    : null;
}
