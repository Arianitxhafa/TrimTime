import { describe, expect, it } from "@jest/globals";
import { uFol, type MatjaEZerit } from "../zeri";

const matjet = (nivelet: number[]): MatjaEZerit[] =>
  nivelet.map((db, i) => ({ ms: 300 + i * 100, db }));

describe("uFol", () => {
  it("heshtja nuk është e folur", () => {
    expect(uFol(matjet(Array(30).fill(-55)), "ios")).toBe(false);
    expect(uFol(matjet(Array(30).fill(-160)), "android")).toBe(false);
    expect(uFol([], "ios")).toBe(false);
  });

  it("zhurma e njëtrajtshme dhe një krismë nuk janë e folur", () => {
    expect(uFol(matjet(Array(30).fill(-38)), "ios")).toBe(false);
    expect(uFol(matjet([-55, -55, -20, -55, -55, -55]), "ios")).toBe(false);
  });

  it("prekja e butonit në fillim nuk numërohet", () => {
    const prekja = [0, 100, 200].map((ms) => ({ ms, db: -10 }));
    expect(uFol([...prekja, ...matjet(Array(10).fill(-55))], "ios")).toBe(false);
  });

  it("e folura njihet, edhe e shkurtër ose pa pauza", () => {
    expect(uFol(matjet([-55, -52, -30, -25, -28, -50, -55]), "ios")).toBe(true);
    expect(uFol(matjet([-50, -48, -20, -15, -18, -45]), "android")).toBe(true);
    expect(uFol(matjet(Array(10).fill(-22)), "ios")).toBe(true);
  });
});
