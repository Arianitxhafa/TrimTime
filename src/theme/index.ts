import type { EmriIkones } from "../components/Ikona";
import type { StatusiTerminit } from "../lib/tipet";

export type Ngjyrat = {
  sfondi: string;
  siperfaqja: string;
  siperfaqja2: string;
  kufiri: string;
  // Ngjyra kryesore e veprimeve (butonat, ikonat aktive): ar shampanjë në errësirë, e zezë në dritë.
  ari: string;
  ariIErret: string;
  teksti: string;
  tekstiDyte: string;
  tekstiZbehte: string;
  rrezik: string;
  rrezikSfond: string;
  rrezikKufiri: string;
  mbiAri: string;
  mbulesa: string;
  gradientiAri: readonly [string, string, string];
  // Mbushja e etiketave mbi foto.
  xham: string;
  kufiriXham: string;
  // Gradienti mbi fotot, që teksti i bardhë të lexohet.
  hijaEFotos: readonly [string, string];
  // E kuqja e shiritit të berberit: vetëm për theksim (zbritje, pika, njoftime).
  theksi: string;
  // Vijat e holla prej bronzi që ndajnë seksionet.
  vija: string;
  // Ari i theksimeve (oraret e lira, etiketat), i errësuar në dritë që të lexohet.
  bronzi: string;
  // Ngjyrat e shiritit të berberit: e kuqe, krem, blu.
  shiriti: readonly [string, string, string];
  // Sfondi i kopertinave të lokaleve pa foto (zgjidhet sipas emrit).
  tabelat: readonly string[];
  // Ngjyrat e tab-eve, si te aplikacionet e Apple: Zbulo jeshile, Harta portokalli, Terminet blu,
  // Profili vjollcë.
  jeshile: string;
  portokalli: string;
  blu: string;
  vjollce: string;
  // Tab-i Lokali te berberi.
  roze: string;
  // Shiriti poshtë (i zi, si tabela e berberit) dhe ikonat e tab-eve joaktive mbi të.
  shiritiPoshte: string;
  shiritiPoshteIkona: string;
};

// Studio Burimi: "Shtylla retro". Ngjyrat e shtyllës së berberit (e kuqe, krem, blu) mbi krem të
// ngrohtë, me të zezën e tabelës për shiritin poshtë dhe pllakat; ari vetëm për çmimet.
// Pamja e ndritshme (kryesore): krem, karta të bardha, butona të kuq.
export const ngjyratCelta: Ngjyrat = {
  sfondi: "#F5EEDC",
  siperfaqja: "#FFFFFF",
  siperfaqja2: "#EDE4CE",
  kufiri: "#E2D6BA",
  ari: "#C62F34",
  ariIErret: "#FBE3E1",
  teksti: "#111111",
  tekstiDyte: "#5E5648",
  tekstiZbehte: "#706655",
  rrezik: "#B3261E",
  rrezikSfond: "#FBE5DF",
  rrezikKufiri: "#F0C2B6",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(17,17,17,0.45)",
  gradientiAri: ["#D9474C", "#C62F34", "#A3242A"],
  xham: "rgba(255,255,255,0.9)",
  kufiriXham: "rgba(17,17,17,0.1)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.8)"],
  theksi: "#E6B54A",
  vija: "#E2D6BA",
  bronzi: "#1F4FA8",
  shiriti: ["#C62F34", "#F5EEDC", "#1F4FA8"],
  tabelat: ["#111111", "#C62F34", "#1F4FA8", "#2B2B2B"],
  jeshile: "#2E7D4F",
  portokalli: "#B7791F",
  blu: "#1F4FA8",
  vjollce: "#7A4E9E",
  roze: "#B83A5E",
  shiritiPoshte: "#111111",
  shiritiPoshteIkona: "#9A9284",
};

// Pamja e errët: e zezë e tabelës, karta grafit, butona të kuq dhe tekst krem.
export const ngjyratErrta: Ngjyrat = {
  sfondi: "#111111",
  siperfaqja: "#1C1C1C",
  siperfaqja2: "#262626",
  kufiri: "#333333",
  ari: "#D63B41",
  ariIErret: "#3A1A1B",
  teksti: "#F5EEDC",
  tekstiDyte: "#C9BFA8",
  tekstiZbehte: "#9A9284",
  rrezik: "#FF7A6B",
  rrezikSfond: "#3D1610",
  rrezikKufiri: "#64241A",
  mbiAri: "#FFFFFF",
  mbulesa: "rgba(0,0,0,0.6)",
  gradientiAri: ["#E5484D", "#D63B41", "#B52F35"],
  xham: "rgba(28,28,28,0.88)",
  kufiriXham: "rgba(245,238,220,0.12)",
  hijaEFotos: ["rgba(0,0,0,0)", "rgba(0,0,0,0.86)"],
  theksi: "#E6B54A",
  vija: "#333333",
  bronzi: "#6FA0FF",
  shiriti: ["#E5484D", "#F5EEDC", "#2F6FDE"],
  tabelat: ["#1C1C1C", "#3A1A1B", "#1A2230", "#262626"],
  jeshile: "#3DBE6E",
  portokalli: "#E0A030",
  blu: "#6FA0FF",
  vjollce: "#B48BE0",
  roze: "#E86A8E",
  shiritiPoshte: "#1C1C1C",
  shiritiPoshteIkona: "#9A9284",
};

// Si Apple: pa hije në errësirë; vetëm një hije shumë e lehtë te kartat në dritë.
export const hijet = {
  karte: {},
  ari: {},
} as const;

// SF Pro (shkronjat e sistemit) me peshat e Apple. Përdoren me "...shkronjat.titull" brenda stileve.
export const shkronjat = {
  titull: { fontFamily: "System", fontWeight: "700" },
  titullBold: { fontFamily: "System", fontWeight: "600" },
  kursive: { fontFamily: "System", fontWeight: "400" },
  kursiveBold: { fontFamily: "System", fontWeight: "600" },
  etikete: { fontFamily: "System", fontWeight: "500" },
  etiketeBold: { fontFamily: "System", fontWeight: "600" },
} as const;

export const hapesira = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

// Kënde të buta si te iOS (kartat 20, butonat 14).
export const rrezja = {
  sm: 8,
  md: 14,
  lg: 20,
  plote: 999,
} as const;

export type MetaStatusi = {
  ngjyra: string;
  sfondi: string;
  ikona: EmriIkones;
};

export type StatusetMeta = Record<StatusiTerminit, MetaStatusi>;

const ikonatEStatuseve: Record<StatusiTerminit, EmriIkones> = {
  ne_pritje: { ios: "hourglass", android: "hourglass_top" },
  konfirmuar: { ios: "checkmark.circle.fill", android: "check_circle" },
  perfunduar: { ios: "checkmark.seal.fill", android: "task_alt" },
  anuluar: { ios: "xmark.circle.fill", android: "cancel" },
  nuk_erdhi: { ios: "person.fill.xmark", android: "person_off" },
};

// Ngjyrat e sistemit të Apple për statuset.
export const statusetMetaErrta: StatusetMeta = {
  ne_pritje: {
    ngjyra: "#FFD60A",
    sfondi: "#332B05",
    ikona: ikonatEStatuseve.ne_pritje,
  },
  konfirmuar: {
    ngjyra: "#30D158",
    sfondi: "#0E2E17",
    ikona: ikonatEStatuseve.konfirmuar,
  },
  perfunduar: {
    ngjyra: "#D4A833",
    sfondi: "#2A2414",
    ikona: ikonatEStatuseve.perfunduar,
  },
  anuluar: {
    ngjyra: "#FF453A",
    sfondi: "#3A1513",
    ikona: ikonatEStatuseve.anuluar,
  },
  nuk_erdhi: {
    ngjyra: "#AEAEB2",
    sfondi: "#2C2C2E",
    ikona: ikonatEStatuseve.nuk_erdhi,
  },
};

export const statusetMetaCelta: StatusetMeta = {
  ne_pritje: {
    ngjyra: "#9A6A00",
    sfondi: "#FFF4CC",
    ikona: ikonatEStatuseve.ne_pritje,
  },
  konfirmuar: {
    ngjyra: "#1E8E3E",
    sfondi: "#DFF6E4",
    ikona: ikonatEStatuseve.konfirmuar,
  },
  perfunduar: {
    ngjyra: "#8B6914",
    sfondi: "#F3EAD7",
    ikona: ikonatEStatuseve.perfunduar,
  },
  anuluar: {
    ngjyra: "#D70015",
    sfondi: "#FFE9E7",
    ikona: ikonatEStatuseve.anuluar,
  },
  nuk_erdhi: {
    ngjyra: "#5E5E63",
    sfondi: "#E9E9EE",
    ikona: ikonatEStatuseve.nuk_erdhi,
  },
};
