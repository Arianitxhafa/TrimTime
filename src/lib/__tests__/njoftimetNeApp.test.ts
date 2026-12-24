import { describe, expect, it } from "@jest/globals";
import { ndryshimetETermineve } from "../njoftimetNeApp";
import type { StatusiTerminit } from "../tipet";

const x = (id: string, statusi: StatusiTerminit, ora = "09", idte?: string[]) => ({
  id,
  idte,
  statusi,
  fillon_me: `2026-12-25T${ora}:00:00+00:00`,
});
const llojet = (...a: Parameters<typeof ndryshimetETermineve>) => ndryshimetETermineve(...a).map((n) => n.lloji);

describe("ndryshimetETermineve", () => {
  it("stafi merr një kërkesë të vetme për disa shërbime bashkë", () => {
    expect(llojet([], [x("a", "ne_pritje", "09", ["a", "b", "c"])], "stafi")).toEqual(["kerkese"]);
  });
  it("termini që stafi e shton vetë (i konfirmuar) nuk njoftohet", () => {
    expect(llojet([], [x("a", "konfirmuar")], "stafi")).toEqual([]);
  });
  it("ora e re nga klienti dhe anulimi njoftohen te stafi", () => {
    expect(llojet([x("a", "konfirmuar")], [x("a", "ne_pritje", "10")], "stafi")).toEqual(["ndryshim"]);
    expect(llojet([x("a", "ne_pritje")], [x("a", "anuluar")], "stafi")).toEqual(["anulim"]);
  });
  it("konfirmimi njoftohet te klienti, jo te stafi", () => {
    expect(llojet([x("a", "ne_pritje")], [x("a", "konfirmuar")], "klienti")).toEqual(["konfirmim"]);
    expect(llojet([x("a", "ne_pritje")], [x("a", "konfirmuar")], "stafi")).toEqual([]);
  });
  it("ora e re nga stafi për një termin të konfirmuar njoftohet te klienti", () => {
    expect(llojet([x("a", "konfirmuar")], [x("a", "konfirmuar", "11")], "klienti")).toEqual(["konfirmim"]);
  });
  it("klienti nuk njoftohet për rezervimin e vet", () => {
    expect(llojet([], [x("a", "ne_pritje")], "klienti")).toEqual([]);
  });
  it("pa ndryshim, ose kur e bëri ky telefon, nuk ka njoftim", () => {
    expect(llojet([x("a", "ne_pritje")], [x("a", "ne_pritje")], "stafi")).toEqual([]);
    expect(llojet([x("a", "anuluar")], [x("a", "anuluar")], "klienti")).toEqual([]);
    expect(llojet([x("a", "ne_pritje")], [x("a", "anuluar")], "stafi", (id) => id === "a")).toEqual([]);
  });
  it("kur anulohet vetëm një shërbim i vizitës, njoftohet vetëm ai", () => {
    const para = [x("a", "konfirmuar", "09", ["a", "b"])];
    expect(llojet(para, [x("a", "konfirmuar"), x("b", "anuluar")], "klienti")).toEqual(["anulim"]);
  });
});
