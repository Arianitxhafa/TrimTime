import { expect, it, jest } from "@jest/globals";
import type { Gjuha } from "../../i18n";
import { krijoGjuhenNeServer } from "../gjuhaNeServer";

function serveri(pergjigja = true) {
  return jest.fn(async (_id: string, _gjuha: Gjuha) => pergjigja);
}

it("nuk dërgon asgjë kur gjuha është e njëjtë", async () => {
  const dergo = serveri();
  await krijoGjuhenNeServer(dergo)("a", "sq", "sq");
  expect(dergo).not.toHaveBeenCalled();
});

it("kthimi në shqip dërgohet edhe kur profili në memorie është ende shqip", async () => {
  const dergo = serveri();
  const perditeso = krijoGjuhenNeServer(dergo);
  await perditeso("a", "sq", "en");
  await perditeso("a", "sq", "sq");
  await perditeso("a", "sq", "en");
  expect(dergo.mock.calls.map((k) => k[1])).toEqual(["en", "sq", "en"]);
});

it("ndryshimet e shpejta mbërrijnë me radhë", async () => {
  const uRuajten: Gjuha[] = [];
  const vonesat = [20, 0];
  const perditeso = krijoGjuhenNeServer(async (_id, gjuha) => {
    await new Promise((r) => setTimeout(r, vonesat.shift()));
    uRuajten.push(gjuha);
    return true;
  });
  void perditeso("a", "sq", "en");
  await perditeso("a", "sq", "sq");
  expect(uRuajten).toEqual(["en", "sq"]);
});

it("çdo llogari e ka gjuhën e vet dhe dështimi provohet sërish", async () => {
  const dergo = serveri(false);
  const perditeso = krijoGjuhenNeServer(dergo);
  await perditeso("a", "sq", "en");
  await perditeso("a", "sq", "en");
  await perditeso("b", "en", "en");
  expect(dergo.mock.calls).toEqual([["a", "en"], ["a", "en"]]);
});
