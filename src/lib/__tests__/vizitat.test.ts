import { describe, expect, it } from "@jest/globals";
import type {
  TerminiIKalendarit,
  TerminiIKlientit,
  TerminiILokalit,
} from "../tipet";
import {
  bashkoTerminetELokalit,
  bashkoVizitat,
  gjejViziten,
  oratEFillimit,
  pjesaEKalendarit,
  rezervimiNeDite,
  terminiNeDiteTjeter,
  vizitaPerVleresim,
  yjetFillestare,
} from "../vizitat";

const termini = (ndryshime: Partial<TerminiIKlientit>) =>
  ({
    id: "a",
    vizita: "v1",
    berberi_id: "b1",
    sherbimi_id: "s1",
    sherbimi_emri: "Qethja",
    kohezgjatja_min: 30,
    fillon_me: "2026-12-25T08:00:00+00:00",
    statusi: "konfirmuar",
    cmimi_centa: 500,
    cmimi_baze_centa: 500,
    zbritja_centa: 0,
    shperblim: false,
    vleresimi_yjet: null,
    mund_te_vleresohet: false,
    ...ndryshime,
  }) as TerminiIKlientit;

const mjekrra = (ndryshime: Partial<TerminiIKlientit> = {}) =>
  termini({
    id: "b",
    sherbimi_id: "s2",
    sherbimi_emri: "Mjekrra",
    kohezgjatja_min: 15,
    fillon_me: "2026-12-25T08:30:00+00:00",
    cmimi_centa: 200,
    cmimi_baze_centa: 200,
    ...ndryshime,
  });

describe("bashkoVizitat", () => {
  it("mban të gjitha shërbimet për \"Rezervo përsëri\"", () => {
    const [v] = bashkoVizitat([mjekrra(), termini({})]);
    expect(v.sherbimet_idte).toEqual(["s1", "s2"]);
  });

  it("dy shërbime të rezervuara bashkë bëhen një vizitë", () => {
    const [v, ...tjera] = bashkoVizitat([mjekrra(), termini({})]);
    expect(tjera).toHaveLength(0);
    expect(v).toMatchObject({
      id: "a",
      sherbimi_emri: "Qethja + Mjekrra",
      kohezgjatja_min: 45,
      cmimi_centa: 700,
      idte: ["a", "b"],
    });
  });

  it("vizita mbetet në pritje derisa të konfirmohen të gjitha shërbimet", () => {
    const [v] = bashkoVizitat([termini({}), mjekrra({ statusi: "ne_pritje" })]);
    expect(v.statusi).toBe("ne_pritje");
  });

  it("shërbimi i anuluar veçohet", () => {
    expect(
      bashkoVizitat([termini({}), mjekrra({ statusi: "anuluar" })]),
    ).toHaveLength(2);
  });

  it("rezervimet e ndryshme dhe ato pa vizitë nuk bashkohen", () => {
    expect(bashkoVizitat([termini({}), mjekrra({ vizita: "v2" })])).toHaveLength(2);
    expect(
      bashkoVizitat([termini({ vizita: undefined }), mjekrra({ vizita: undefined })]),
    ).toHaveLength(2);
  });

  it("vizita gjendet edhe me id-në e shërbimit të dytë", () => {
    expect(gjejViziten(bashkoVizitat([termini({}), mjekrra()]), "b")?.id).toBe("a");
  });
});

describe("bashkoTerminetELokalit", () => {
  const rreshti = (ndryshime: Partial<TerminiILokalit>) =>
    ({
      ...termini({}),
      paguar_me: null,
      menyra_e_pageses: null,
      promocioni_titulli: null,
      shenime: null,
      foto_stili: null,
      arriti_me: null,
      ...ndryshime,
    }) as TerminiILokalit;
  const larja = { id: "0", sherbimi_emri: "Larja", fillon_me: "2026-12-25T07:50:00+00:00" };

  it("quhet i paguar vetëm kur janë paguar të gjitha shërbimet", () => {
    const paguar = { paguar_me: "2026-12-25T09:00:00+00:00", menyra_e_pageses: "kesh" as const };
    expect(bashkoTerminetELokalit([rreshti(paguar), rreshti(larja)])[0].paguar_me).toBeNull();
    expect(
      bashkoTerminetELokalit([rreshti(paguar), rreshti({ ...larja, ...paguar })])[0].menyra_e_pageses,
    ).toBe("kesh");
  });

  it("shpërblimi shkon te qethja, edhe kur s'është e para", () => {
    const [v] = bashkoTerminetELokalit([rreshti(larja), rreshti({})]);
    expect(v).toMatchObject({ id: "0", shperblimi_id: "a", me_shperblim: false });
  });
});

describe("pjesaEKalendarit", () => {
  const blloku = (id: string, ora: string, ndryshime: Partial<TerminiIKalendarit> = {}) =>
    ({
      id,
      berberi_id: "b1",
      kohezgjatja_min: 30,
      fillon_me: `2026-12-25T${ora}:00+00:00`,
      statusi: "anuluar",
      ...ndryshime,
    }) as TerminiIKalendarit;
  const idte = (terminet: TerminiIKalendarit[]) => pjesaEKalendarit(terminet).map((x) => x.id);

  it("i anuluari mbetet derisa ora është e lirë", () => {
    // Termini ngjitur dhe ai te një berber tjetër nuk ia zënë orën.
    const ngjitur = blloku("n", "10:30", { statusi: "konfirmuar" });
    const tjeter = blloku("t", "10:00", { statusi: "konfirmuar", berberi_id: "b2" });
    expect(idte([blloku("a", "10:00"), ngjitur, tjeter])).toEqual(["n", "t", "a"]);
  });

  it("fshihet kur ora rezervohet sërish, edhe pjesërisht", () => {
    const iRi = blloku("r", "10:15", { statusi: "ne_pritje" });
    expect(idte([blloku("a", "10:00"), iRi])).toEqual(["r"]);
  });

  it("nga dy të anuluar në të njëjtën orë mbetet një", () => {
    expect(idte([blloku("a", "10:00"), blloku("b", "10:00")])).toEqual(["a"]);
  });
});

describe("vlerësimi", () => {
  const eVjeter = termini({
    id: "1",
    fillon_me: "2026-12-20T08:00:00+00:00",
    mund_te_vleresohet: true,
  });
  const eVleresuar = termini({
    id: "2",
    fillon_me: "2026-12-24T17:00:00+00:00",
    mund_te_vleresohet: true,
    vleresimi_yjet: 5,
  });

  it("vizita e vlerësuar nuk pyetet përsëri", () => {
    expect(vizitaPerVleresim([eVleresuar])).toBeUndefined();
    expect(vizitaPerVleresim([eVleresuar, eVjeter])?.id).toBe("1");
    expect(vizitaPerVleresim(undefined)).toBeUndefined();
  });

  it("dy yje të prekur mbeten dy, edhe kur ka një vlerësim me pesë", () => {
    expect(yjetFillestare("2", 5)).toBe(2);
    expect(yjetFillestare("2", null)).toBe(2);
  });

  it("pa prekur asnjë yll shfaqet vlerësimi i dhënë, ose asnjë", () => {
    expect(yjetFillestare(undefined, 4)).toBe(4);
    expect(yjetFillestare(undefined, null)).toBe(0);
    expect(yjetFillestare("9", null)).toBe(0);
  });
});

describe("terminiNeDiteTjeter", () => {
  const ne = (
    id: string,
    data: string,
    statusi: TerminiIKalendarit["statusi"],
  ) =>
    ({
      id,
      data_lokale: data,
      fillon_me: `${data}T10:00:00+00:00`,
      statusi,
    }) as TerminiIKalendarit;
  const tani = Date.parse("2026-12-25T16:00:00Z");

  it("jep terminin e hapur më të afërt, edhe kur është i konfirmuar", () => {
    const lista = [
      ne("larg", "2026-12-30", "ne_pritje"),
      ne("afer", "2026-12-28", "konfirmuar"),
      ne("anuluar", "2026-12-26", "anuluar"),
      ne("kryer", "2026-12-27", "perfunduar"),
    ];
    expect(terminiNeDiteTjeter(lista, "2026-12-25", tani)?.id).toBe("afer");
  });

  it("nuk jep ditën e hapur, as terminet e kaluara", () => {
    const lista = [
      ne("kaluar", "2026-12-25", "konfirmuar"),
      ne("hapur", "2026-12-28", "konfirmuar"),
    ];
    expect(terminiNeDiteTjeter(lista, "2026-12-28", tani)).toBeUndefined();
    expect(terminiNeDiteTjeter(undefined, "2026-12-25", tani)).toBeUndefined();
  });
});

describe("oratEFillimit", () => {
  it("çdo shërbim fillon kur mbaron i mëparshmi, me pushimin", () => {
    expect(
      oratEFillimit(
        [
          { kohezgjatja_min: 30, pushimi_pas_min: 5 },
          { kohezgjatja_min: 15, pushimi_pas_min: 0 },
        ],
        "2026-12-26T09:00:00+01:00",
      ),
    ).toEqual(["2026-12-26T08:00:00.000Z", "2026-12-26T08:35:00.000Z"]);
  });
});

describe("rezervimiNeDite", () => {
  const lista = [
    termini({ id: "anuluar", data_lokale: "2027-01-05", statusi: "anuluar" }),
    termini({ id: "mungoi", data_lokale: "2027-01-05", statusi: "nuk_erdhi" }),
    termini({ id: "pritje", data_lokale: "2027-01-06", statusi: "ne_pritje" }),
    termini({ id: "kryer", data_lokale: "2027-01-07", statusi: "perfunduar" }),
  ];

  it("e gjen terminin e hapur ose të kryer të asaj dite", () => {
    expect(rezervimiNeDite(lista, "2027-01-06")?.id).toBe("pritje");
    expect(rezervimiNeDite(lista, "2027-01-07")?.id).toBe("kryer");
  });

  it("i anuluari dhe ai që mungoi e lënë ditën të lirë", () => {
    expect(rezervimiNeDite(lista, "2027-01-05")).toBeUndefined();
    expect(rezervimiNeDite(undefined, "2027-01-05")).toBeUndefined();
  });
});
