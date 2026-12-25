import { expect, it } from "@jest/globals";
import { nisjaPerTermin } from "../nisjaPerTermin";
import type { StatusiTerminit } from "../tipet";

const tani = new Date(2027, 0, 12, 14, 0).getTime();
const termini = (ora: number, minuta: number, statusi: StatusiTerminit = "konfirmuar", dita = 12) => ({
  fillon_me: new Date(2027, 0, dita, ora, minuta).toISOString(),
  data_lokale: `2027-01-${dita}`,
  ora_lokale: `${ora}:${String(minuta).padStart(2, "0")}`,
  statusi,
});

it("nisja është para terminit sa rruga dhe 5 minuta rezervë", () => {
  const n = nisjaPerTermin([termini(15, 0)], 10 * 60, tani);
  expect(n).toEqual({ nisja: new Date(2027, 0, 12, 14, 45), ora: "15:00", vone: false });
});

it("merret termini i parë i hapur i sotëm", () => {
  const n = nisjaPerTermin(
    [termini(17, 0), termini(16, 0), termini(15, 0, "anuluar"), termini(13, 0)],
    60,
    tani,
  );
  expect(n?.ora).toBe("16:00");
});

it("është vonë kur koha e nisjes ka kaluar", () => {
  expect(nisjaPerTermin([termini(14, 10)], 10 * 60, tani)?.vone).toBe(true);
});

it("pa termin sot nuk tregohet asgjë", () => {
  expect(nisjaPerTermin([termini(15, 0, "konfirmuar", 13)], 60, tani)).toBeNull();
});
