import type {
  StatusiTerminit,
  TerminiIKalendarit,
  TerminiIKlientit,
  TerminiILokalit,
  VizitaEKlientit,
} from "./tipet";

// Në databazë çdo shërbim është një rresht i vetëm. Klienti i ka rezervuar bashkë, ndaj kudo në
// aplikacion shfaqen si një termin: "Qethja + Mjekrra", me orën e shërbimit të parë dhe çmimin e
// përbashkët. Ndërtohet këtu, te leximi i të dhënave (src/api), që ekranet të mos e dinë fare.

type Rreshti = {
  id: string;
  vizita?: string;
  idte?: string[];
  sherbimi_emri: string;
  berberi_emri: string;
  statusi: StatusiTerminit;
  cmimi_centa: number;
};

// Termini quhet i konfirmuar vetëm kur janë konfirmuar të gjitha shërbimet.
const RENDI: StatusiTerminit[] = ["ne_pritje", "konfirmuar", "perfunduar"];

// Shërbimi i anuluar ose i humbur, dhe ai te një berber tjetër, veçohet nga pjesa tjetër.
function celesi(x: Rreshti): string {
  const gjendja =
    x.statusi === "anuluar" || x.statusi === "nuk_erdhi" ? x.statusi : "vlen";
  return x.vizita ? `${x.vizita}|${x.berberi_emri}|${gjendja}` : x.id;
}

const shuma = <T>(rreshtat: T[], vlera: (x: T) => number) =>
  rreshtat.reduce((s, x) => s + vlera(x), 0);

// `tjerat` jep fushat që i ka vetëm lloji i caktuar i terminit. Ruhet renditja e serverit.
function bashko<T extends Rreshti>(
  terminet: T[],
  koha: (x: T) => string,
  tjerat: (sipasOres: T[]) => Partial<T>,
): T[] {
  const grupet = new Map<string, T[]>();
  for (const x of terminet) {
    const c = celesi(x);
    grupet.set(c, [...(grupet.get(c) ?? []), x]);
  }
  return [...grupet.values()].map((grupi) => {
    if (grupi.length === 1) return grupi[0];
    const r = [...grupi].sort((a, b) => koha(a).localeCompare(koha(b)));
    return {
      ...r[0],
      sherbimi_emri: r.map((x) => x.sherbimi_emri).join(" + "),
      statusi:
        RENDI.find((s) => r.some((x) => x.statusi === s)) ?? r[0].statusi,
      cmimi_centa: shuma(r, (x) => x.cmimi_centa),
      idte: r.map((x) => x.id),
      ...tjerat(r),
    };
  });
}

// Nga fillimi i shërbimit të parë deri në fund të të fundit.
function kohezgjatja(r: { fillon_me: string; kohezgjatja_min: number }[]) {
  const iFundit = r[r.length - 1];
  return (
    (Date.parse(iFundit.fillon_me) - Date.parse(r[0].fillon_me)) / 60_000 +
    iFundit.kohezgjatja_min
  );
}

export function bashkoVizitat(terminet: TerminiIKlientit[]) {
  return bashko(
    terminet,
    (x) => x.fillon_me,
    (r) => {
      const yjet = r.find((x) => x.vleresimi_yjet !== null)?.vleresimi_yjet;
      return {
        kohezgjatja_min: kohezgjatja(r),
        cmimi_baze_centa: shuma(r, (x) => x.cmimi_baze_centa),
        zbritja_centa: shuma(r, (x) => x.zbritja_centa),
        shperblim: r.every((x) => x.shperblim),
        sherbimet_idte: r.map((x) => x.sherbimi_id),
        // Një vlerësim mjafton për gjithë vizitën.
        vleresimi_yjet: yjet ?? null,
        mund_te_vleresohet: yjet === undefined && r[0].mund_te_vleresohet,
      };
    },
  );
}

export function bashkoTerminetELokalit(terminet: TerminiILokalit[]) {
  return bashko(
    terminet,
    (x) => x.fillon_me,
    (r) => {
      const iPaguar = r.every((x) => x.paguar_me !== null);
      return {
        kohezgjatja_min: kohezgjatja(r),
        cmimi_baze_centa: shuma(r, (x) => x.cmimi_baze_centa),
        zbritja_centa: shuma(r, (x) => x.zbritja_centa),
        shperblim: r.every((x) => x.shperblim),
        // Shpërblimi vlen për një shërbim: qethjen, ose të parin kur s'ka qethje.
        shperblimi_id: (
          r.find((x) => x.shperblim) ??
          r.find((x) => /^qethj/i.test(x.sherbimi_emri)) ??
          r[0]
        ).id,
        me_shperblim: r.some((x) => x.shperblim),
        paguar_me: iPaguar ? r[0].paguar_me : null,
        menyra_e_pageses: iPaguar ? r[0].menyra_e_pageses : null,
        promocioni_titulli:
          r.find((x) => x.promocioni_titulli)?.promocioni_titulli ?? null,
        shenime: r.find((x) => x.shenime)?.shenime ?? null,
        foto_stili: r.find((x) => x.foto_stili)?.foto_stili ?? null,
        arriti_me: r.find((x) => x.arriti_me)?.arriti_me ?? null,
      };
    },
  );
}

export function bashkoKalendarin(terminet: TerminiIKalendarit[]) {
  return bashko(
    terminet,
    (x) => x.fillon_me,
    (r) => ({ kohezgjatja_min: kohezgjatja(r) }),
  );
}

// Termini i anuluar shihet në kalendar vetëm derisa ora e tij është e lirë: fshihet kur te i njëjti
// berber e zë një termin tjetër. Nga disa të anuluar në të njëjtën orë mbetet vetëm një.
export function pjesaEKalendarit(terminet: TerminiIKalendarit[]) {
  const dukshem = terminet.filter((x) => x.statusi !== "anuluar");
  for (const x of terminet) {
    if (x.statusi !== "anuluar") continue;
    const fillimi = Date.parse(x.fillon_me);
    const fundi = fillimi + x.kohezgjatja_min * 60_000;
    const eZene = dukshem.some((y) => {
      const f = Date.parse(y.fillon_me);
      return (
        y.berberi_id === x.berberi_id &&
        f < fundi &&
        fillimi < f + y.kohezgjatja_min * 60_000
      );
    });
    if (!eZene) dukshem.push(x);
  }
  return dukshem;
}

// Rezervimi që klienti e ka në një ditë: lejohet vetëm një i hapur në ditë (serveri e kontrollon me TT013).
// I përfunduari, i anuluari dhe ai ku klienti nuk erdhi nuk numërohen.
export function rezervimiNeDite<T extends Pick<TerminiIKlientit, "data_lokale" | "statusi">>(
  terminet: T[] | undefined,
  data: string,
): T | undefined {
  return terminet?.find(
    (x) => x.data_lokale === data && ["ne_pritje", "konfirmuar"].includes(x.statusi),
  );
}

// Termini i hapur më i afërt në një ditë tjetër, kur dita e zgjedhur te "Sot" s'ka asnjë.
export function terminiNeDiteTjeter(
  terminet: TerminiIKalendarit[] | undefined,
  dataEHapur: string,
  tani: number,
): TerminiIKalendarit | undefined {
  return (terminet ?? [])
    .filter(
      (x) =>
        (x.statusi === "konfirmuar" || x.statusi === "ne_pritje") &&
        x.data_lokale !== dataEHapur &&
        Date.parse(x.fillon_me) >= tani,
    )
    .sort((a, b) => Date.parse(a.fillon_me) - Date.parse(b.fillon_me))[0];
}

export function bashkoHistorikun(vizitat: VizitaEKlientit[]) {
  return bashko(
    vizitat,
    (x) => `${x.data_lokale} ${x.ora_lokale}`,
    (r) => ({ shenime: r.find((x) => x.shenime)?.shenime ?? null }),
  );
}

// Vizita e fundit që klienti ende s'e ka vlerësuar. Serveri e lejon edhe ndryshimin e një vlerësimi
// të dhënë, ndaj `mund_te_vleresohet` vetëm nuk mjafton.
export function vizitaPerVleresim(
  terminet: TerminiIKlientit[] | undefined,
): TerminiIKlientit | undefined {
  return (terminet ?? [])
    .filter((x) => x.mund_te_vleresohet && x.vleresimi_yjet === null)
    .sort((a, b) => b.fillon_me.localeCompare(a.fillon_me))[0];
}

// Yjet me të cilët hapet faqja e vlerësimit: ata që sapo u prekën, pastaj vlerësimi i dhënë më parë.
export function yjetFillestare(
  tePrekur: string | undefined,
  teDhene: number | null,
): number {
  const n = Number(tePrekur);
  return Number.isInteger(n) && n >= 1 && n <= 5 ? n : (teDhene ?? 0);
}

// Shërbimet e një rezervimi bëhen njëri pas tjetrit: ora kur fillon secili, si në server.
export function oratEFillimit(
  sherbimet: { kohezgjatja_min: number; pushimi_pas_min: number }[],
  fillonMe: string,
): string[] {
  let koha = Date.parse(fillonMe);
  return sherbimet.map((s) => {
    const fillimi = new Date(koha).toISOString();
    koha += (s.kohezgjatja_min + s.pushimi_pas_min) * 60_000;
    return fillimi;
  });
}

// Lidhjet dhe njoftimet e vjetra mund të mbajnë id-në e shërbimit të dytë.
export function gjejViziten<T extends { id: string; idte?: string[] }>(
  terminet: T[] | undefined,
  id: string,
): T | undefined {
  return terminet?.find((x) => x.id === id || x.idte?.includes(id));
}
