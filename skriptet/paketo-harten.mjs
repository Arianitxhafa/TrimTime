// Përgatit hartën e Mitrovicës që ruhet brenda aplikacionit: assets/harta/mitrovica.db
// (një paketë gzip, jo databazë; mbaresa .db është një nga ato që Metro i pranon si skedarë).
//
// Rifreskimi i hartës: node skriptet/paketo-harten.mjs
//
// Brenda paketës: MapLibre, stili, shkronjat, ikonat dhe pllakat e zonës. Forma: 4 bajt me gjatësinë e
// indeksit, indeksi JSON { emri: [fillimi, gjatësia] }, pastaj përmbajtja. E lexon src/lib/faqjaEHartes.ts.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";

const QENDRA = { lat: 42.8875, lng: 20.8706 };
const GJERESIA = 0.09; // gradë në secilën anë të qendrës, rreth 7 km
const LARTESIA = 0.0675;
const NIVELET = [8, 14];

const OFM = "https://tiles.openfreemap.org";
const MAPLIBRE = "https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl";
const SHENJAT = {
  js: "SYKAG6cglRMN0RVvhNeBY0r3FYKNOJtznwA0v7B5Vp9tr31xAHsZC0DqkQ/pZDmj",
  css: "MinO0mNliZ3vwppuPOUnGa+iq619pfMhLVUXfC4LHwSCvF9H+6P/KO4Q7qBOYV5V",
};

async function merr(adresa) {
  const r = await fetch(adresa, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${adresa}`);
  return Buffer.from(await r.arrayBuffer());
}

function pllaka(lat, lng, z) {
  const n = 2 ** z;
  const y = (1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2;
  return [Math.floor(((lng + 180) / 360) * n), Math.floor(y * n)];
}

const punet = new Map(); // emri në paketë -> adresa
for (const m of ["js", "css"]) punet.set(`maplibre.${m}`, `${MAPLIBRE}.${m}`);

const stili = await merr(`${OFM}/styles/liberty`);
const { glyphs, sprite } = JSON.parse(stili);
for (const f of [".json", ".png", "@2x.json", "@2x.png"])
  punet.set(`ikonat${f}`, sprite + f);
// Shkronjat latine, me ë dhe ç si edhe ato me shenja të gjuhëve fqinje.
for (const fonti of ["Noto Sans Regular", "Noto Sans Bold", "Noto Sans Italic"])
  for (const vargu of ["0-255", "256-511"])
    punet.set(
      `shkronjat/${fonti}/${vargu}`,
      glyphs.replace("{fontstack}", encodeURIComponent(fonti)).replace("{range}", vargu),
    );

const { tiles, maxzoom } = JSON.parse(await merr(`${OFM}/planet`));
if (maxzoom !== NIVELET[1]) throw new Error(`Niveli më i lartë tani është ${maxzoom}`);
for (let z = NIVELET[0]; z <= NIVELET[1]; z++) {
  const [x0, y0] = pllaka(QENDRA.lat + LARTESIA, QENDRA.lng - GJERESIA, z);
  const [x1, y1] = pllaka(QENDRA.lat - LARTESIA, QENDRA.lng + GJERESIA, z);
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++)
      punet.set(
        `pllakat/${z}/${x}/${y}`,
        tiles[0].replace("{z}", z).replace("{x}", x).replace("{y}", y),
      );
}

const skedaret = [["stili", stili]];
const radha = [...punet];
await Promise.all(
  Array.from({ length: 6 }, async () => {
    for (let p; (p = radha.shift()); ) skedaret.push([p[0], await merr(p[1])]);
  }),
);
skedaret.sort(([a], [b]) => (a < b ? -1 : 1));

for (const [emri, b] of skedaret) {
  const shenja = emri.startsWith("maplibre.") && SHENJAT[emri.split(".")[1]];
  if (shenja && createHash("sha384").update(b).digest("base64") !== shenja)
    throw new Error(`${emri} nuk është ai që pritej`);
}

let fillimi = 0;
const indeksi = {};
for (const [emri, b] of skedaret) {
  indeksi[emri] = [fillimi, b.length];
  fillimi += b.length;
}
const koka = Buffer.from(JSON.stringify(indeksi));
const gjatesia = Buffer.alloc(4);
gjatesia.writeUInt32LE(koka.length);
const paketa = gzipSync(
  Buffer.concat([gjatesia, koka, ...skedaret.map(([, b]) => b)]),
  { level: 9 },
);
const dosja = new URL("../assets/harta/", import.meta.url);
await mkdir(dosja, { recursive: true });
await writeFile(new URL("mitrovica.db", dosja), paketa);
console.log(`${skedaret.length} skedarë, ${(paketa.length / 1e6).toFixed(2)} MB`);
