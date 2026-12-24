import { describe, expect, it } from "@jest/globals";
import type { TerminiIKlientit, TerminiILokalit } from "../tipet";
import { bashkoTerminetELokalit, bashkoVizitat, gjejViziten } from "../vizitat";

const termini = (ndryshime: Partial<TerminiIKlientit>) =>
  ({
    id: "a",
    vizita: "v1",
    berberi_id: "b1",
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
    sherbimi_emri: "Mjekrra",
    kohezgjatja_min: 15,
    fillon_me: "2026-12-25T08:30:00+00:00",
    cmimi_centa: 200,
    cmimi_baze_centa: 200,
    ...ndryshime,
  });

describe("bashkoVizitat", () => {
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
