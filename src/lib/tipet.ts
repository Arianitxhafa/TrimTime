// Tipet e të dhënave siç i kthen Supabase (emrat e kolonave të databazës).

export type RoliNeLokal = "pronar" | "berber";

export type Lokali = {
  id: string;
  pronari_id: string | null;
  emri: string;
  pershkrimi: string | null;
  // Mungon kur migrimi 20261210090000 s'është ekzekutuar ende.
  pershkrimi_en?: string | null;
  besnikeria_shperblimi_en?: string | null;
  adresa: string;
  qyteti: string;
  telefoni: string | null;
  logo_url: string | null;
  kopertina_url: string | null;
  zona_kohore: string;
  i_publikuar: boolean;
  krijuar_me: string;
  lat: number;
  lng: number;
  i_hapur_tani: boolean;
  cmimi_min: number | null;
  burimi: BurimiILokalit;
  pranimi_automatik: boolean;
  anulimi_deri_ore: number;
  // Afati i anulimit në minuta (mungon para migrimit 20261224150000).
  anulimi_deri_min?: number;
  vleresimi_mesatar: number | null;
  nr_vleresimeve: number;
  besnikeria_aktive: boolean;
  besnikeria_vizita: number;
  besnikeria_shperblimi: string | null;
  // Zbritja më e madhe (%) që lokali ofron sot.
  promocioni_max: number | null;
};

// "osm": lokal i importuar nga OpenStreetMap, pa pronar në aplikacion.
// "osm" dhe "numrat": lokale pa pronar në aplikacion (nga OpenStreetMap dhe katalogu Numrat.com).
export type BurimiILokalit = "trimtime" | "osm" | "numrat";

export type LokaliPrane = {
  id: string;
  emri: string;
  adresa: string;
  qyteti: string;
  telefoni: string | null;
  logo_url: string | null;
  kopertina_url: string | null;
  lat: number;
  lng: number;
  distanca_m: number;
  i_hapur_tani: boolean;
  // false: lokali nuk e ka orarin në aplikacion, ndaj i_hapur_tani nuk tregon asgjë.
  ka_orar: boolean;
  cmimi_min: number | null;
  nr_sherbimeve: number;
  burimi: BurimiILokalit;
  // Lokal i aplikacionit me shërbime: rezervohet në aplikacion.
  rezervim_online: boolean;
  vleresimi_mesatar: number | null;
  nr_vleresimeve: number;
  promocioni_max: number | null;
};

export type Sherbimi = {
  id: string;
  lokali_id: string;
  emri: string;
  // Emri dhe përshkrimi në anglisht (opsionale; mungojnë para migrimit 20261209090000).
  emri_en?: string | null;
  pershkrimi: string | null;
  pershkrimi_en?: string | null;
  cmimi_centa: number;
  // Çmimet e tjera të mundshme, p.sh. Shatiri: 10 €, 15 €, 20 € (mungon para migrimit 20261213090000).
  cmimet_tjera_centa?: number[] | null;
  kohezgjatja_min: number;
  pushimi_pas_min: number;
  aktiv: boolean;
  renditja: number;
};

export type SherbimiIRi = Pick<
  Sherbimi,
  "emri" | "cmimi_centa" | "kohezgjatja_min"
> &
  Partial<
    Pick<
      Sherbimi,
      | "pershkrimi"
      | "aktiv"
      | "pushimi_pas_min"
      | "emri_en"
      | "pershkrimi_en"
      | "cmimet_tjera_centa"
    >
  >;

// Ora ruhet si "HH:MM" (Postgres e kthen "HH:MM:SS").
export type IntervaliIOrarit = {
  dita: number;
  hapet: string;
  mbyllet: string;
};

export type AnetariIStafit = {
  profili_id: string;
  emri: string;
  foto_url: string | null;
  roli: RoliNeLokal;
  aktiv: boolean;
};

export type Koordinata = { lat: number; lng: number };

export type TeDhenatELokalit = {
  emri: string;
  pershkrimi: string | null;
  adresa: string;
  qyteti: string;
  telefoni: string | null;
  vendndodhja: Koordinata;
};

export type StatusiTerminit =
  "ne_pritje" | "konfirmuar" | "perfunduar" | "anuluar" | "nuk_erdhi";

export const STATUSET: StatusiTerminit[] = [
  "ne_pritje",
  "konfirmuar",
  "perfunduar",
  "anuluar",
  "nuk_erdhi",
];

// Statuset që ende zënë kohën e berberit.
export const STATUSET_AKTIVE: StatusiTerminit[] = ["ne_pritje", "konfirmuar"];

export type OraELire = {
  fillon_me: string;
  // "HH:MM" sipas orës së lokalit.
  ora: string;
  berberi_id: string;
};

export type TerminiIKlientit = {
  id: string;
  lokali_id: string;
  lokali_emri: string;
  lokali_adresa: string;
  lokali_qyteti: string;
  lokali_logo_url: string | null;
  lokali_telefoni: string | null;
  lat: number;
  lng: number;
  sherbimi_id: string;
  sherbimi_emri: string;
  kohezgjatja_min: number;
  berberi_id: string;
  berberi_emri: string;
  fillon_me: string;
  // "YYYY-MM-DD" dhe "HH:MM" sipas orës së lokalit.
  data_lokale: string;
  ora_lokale: string;
  statusi: StatusiTerminit;
  cmimi_centa: number;
  shenime: string | null;
  mund_te_ndryshohet: boolean;
  // Anulimi lejohet deri në afatin e Studios, ose 15 minuta pas rezervimit (mungon para migrimit).
  mund_te_anulohet?: boolean;
  // Shërbimet e rezervuara bashkë kanë të njëjtën vizitë (mungon para migrimit 20261224150000).
  vizita?: string;
  // Id-të e të gjitha shërbimeve, kur vizita ka më shumë se një (shih lib/vizitat).
  idte?: string[];
  // Shërbimet e vizitës, për "Rezervo përsëri" (vetëm kur janë më shumë se një).
  sherbimet_idte?: string[];
  cmimi_baze_centa: number;
  zbritja_centa: number;
  shperblim: boolean;
  vleresimi_yjet: number | null;
  mund_te_vleresohet: boolean;
};

export type TerminiILokalit = {
  id: string;
  klienti_id: string | null;
  klienti_emri: string;
  klienti_telefoni: string | null;
  sherbimi_id: string;
  sherbimi_emri: string;
  kohezgjatja_min: number;
  berberi_id: string;
  berberi_emri: string;
  fillon_me: string;
  ora_lokale: string;
  statusi: StatusiTerminit;
  cmimi_centa: number;
  shenime: string | null;
  klienti_celesi: string;
  cmimi_baze_centa: number;
  zbritja_centa: number;
  promocioni_titulli: string | null;
  shperblim: boolean;
  paguar_me: string | null;
  menyra_e_pageses: MenyraEPageses | null;
  // null kur lokali nuk ka kartë besnikërie.
  shperblime_te_disponueshme: number | null;
  // Shtegu në bucket-in privat "stilet" (foto e stilit nga klienti).
  foto_stili: string | null;
  // Kur klienti skanoi QR-në e lokalit (check-in).
  arriti_me: string | null;
  // Shërbimet e rezervuara bashkë (shih lib/vizitat; mungon para migrimit 20261224160000).
  vizita?: string;
  idte?: string[];
  // Vetëm kur termini ka disa shërbime: cili prej tyre e merr shpërblimin dhe a e ka marrë.
  shperblimi_id?: string;
  me_shperblim?: boolean;
};

export type MenyraEPageses = "kesh";

export type TerminiIKalendarit = {
  id: string;
  klienti_emri: string;
  sherbimi_emri: string;
  kohezgjatja_min: number;
  berberi_id: string;
  berberi_emri: string;
  fillon_me: string;
  data_lokale: string;
  ora_lokale: string;
  // Minutat nga mesnata sipas orës së lokalit, për pozicionin në kalendar.
  minuta_e_dites: number;
  statusi: StatusiTerminit;
  cmimi_centa: number;
  // Shërbimet e rezervuara bashkë (shih lib/vizitat; mungon para migrimit 20261224160000).
  vizita?: string;
  idte?: string[];
};

export type Pushimi = {
  id: string;
  profili_id: string;
  fillon_me: string;
  mbaron_me: string;
  arsyeja: string | null;
};

export type KlientiILokalit = {
  // "id:…", "tel:…" ose "emri:…" (shih celesi_i_klientit në databazë).
  celesi: string;
  emri: string;
  telefoni: string | null;
  klienti_id: string | null;
  vizita: number;
  shpenzuar_centa: number;
  vizita_e_fundit: string | null;
  termini_i_ardhshem: string | null;
  nuk_erdhi: number;
  vip: boolean;
  shenime: string | null;
};

export type VizitaEKlientit = {
  id: string;
  data_lokale: string;
  ora_lokale: string;
  sherbimi_emri: string;
  berberi_emri: string;
  statusi: StatusiTerminit;
  cmimi_centa: number;
  shenime: string | null;
  // Shërbimet e rezervuara bashkë (shih lib/vizitat; mungon para migrimit 20261224160000).
  vizita?: string;
  idte?: string[];
};

type RreshtiIAnalitikes = { emri: string; termine: number; te_ardhura: number };

export type Analitika = {
  te_ardhura: number;
  termine: number;
  perfunduar: number;
  anuluar: number;
  nuk_erdhi: number;
  paguar_kesh: number;
  // Terminet e përfunduara që ende s'janë shënuar të paguara.
  pa_paguar: number;
  zbritjet: number;
  shperblime: number;
  vleresimi_mesatar: number | null;
  nr_vleresimeve: number;
  klientet_e_rinj: number;
  klientet_qe_kthehen: number;
  sipas_dites: { data: string; termine: number; te_ardhura: number }[];
  sherbimet: RreshtiIAnalitikes[];
  berberet: RreshtiIAnalitikes[];
  oret: { ora: number; termine: number }[];
};

// ── Faza 5: vlerësimet, promocionet, besnikëria, lista e pritjes ──

export type Vleresimi = {
  id: string;
  yjet: number;
  komenti: string | null;
  pergjigjja: string | null;
  pergjigjur_me: string | null;
  krijuar_me: string;
  // I shkurtuar për privatësi, p.sh. "Arta K."
  klienti_emri: string;
  sherbimi_emri: string;
  berberi_emri: string | null;
};

export type Promocioni = {
  id: string;
  lokali_id: string;
  titulli: string;
  // Mungon kur migrimi 20261211090000 s'është ekzekutuar ende.
  titulli_en?: string | null;
  perqindja: number;
  sherbimi_id: string | null;
  // 0 = e diel; null: çdo ditë.
  ditet: number[] | null;
  // "HH:MM"; null: gjithë ditën.
  ora_nga: string | null;
  ora_deri: string | null;
  vlen_nga: string;
  vlen_deri: string | null;
  aktiv: boolean;
};

export type PromocioniIRi = Omit<Promocioni, "id" | "lokali_id">;

export type CmimiITerminit = {
  cmimi_baze_centa: number;
  zbritja_centa: number;
  cmimi_centa: number;
  promocioni_titulli: string | null;
  perqindja: number | null;
};

export type Besnikeria = {
  vizita: number;
  te_disponueshme: number;
  // Vizitat drejt shpërblimit të ardhshëm (0 … nevojiten-1).
  progresi: number;
  nevojiten: number;
  shperblimi: string;
};

export type KartaEBesnikerise = Besnikeria & {
  lokali_id: string;
  lokali_emri: string;
  lokali_logo_url: string | null;
};

export type FotoEPortofolit = {
  id: string;
  lokali_id: string;
  berberi_id: string | null;
  foto_url: string;
  pershkrimi: string | null;
  krijuar_me: string;
};

export type NeListenEPritjes = {
  id: string;
  lokali_id: string;
  lokali_emri: string;
  sherbimi_id: string;
  sherbimi_emri: string;
  berberi_id: string | null;
  berberi_emri: string | null;
  data: string;
  // Kur u lirua një orë atë ditë.
  njoftuar_me: string | null;
};
