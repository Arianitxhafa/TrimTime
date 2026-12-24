import { describe, expect, it, jest } from "@jest/globals";
import { gjuhaAktuale } from "../../i18n";
import {
  emriNeGjuhe,
  pershkrimiNeGjuhe,
  qytetiNeGjuhe,
  regjistroEmratAnglisht,
} from "../emratNeGjuhe";

jest.mock("../../i18n", () => ({ gjuhaAktuale: jest.fn() }));
const gjuha = gjuhaAktuale as jest.MockedFunction<typeof gjuhaAktuale>;

describe("tekstet sipas gjuhës", () => {
  it("në shqip kthen gjithmonë tekstin shqip", () => {
    gjuha.mockReturnValue("sq");
    expect(emriNeGjuhe("Prerje klasike", "Classic haircut")).toBe("Prerje klasike");
    expect(pershkrimiNeGjuhe("Berber në Mitrovicë", "Barber in Mitrovica")).toBe("Berber në Mitrovicë");
    expect(qytetiNeGjuhe("Mitrovicë")).toBe("Mitrovicë");
  });

  it("në anglisht kthen përkthimin, ose shqipen kur mungon", () => {
    gjuha.mockReturnValue("en");
    expect(emriNeGjuhe("Prerje klasike", "Classic haircut")).toBe("Classic haircut");
    expect(emriNeGjuhe("Prerje klasike", null)).toBe("Prerje klasike");
    expect(pershkrimiNeGjuhe("Berber", "")).toBe("Berber");
    expect(pershkrimiNeGjuhe(null, null)).toBeNull();
  });

  it("gjen përkthimin nga harta kur serveri kthen vetëm emrin shqip", () => {
    gjuha.mockReturnValue("en");
    regjistroEmratAnglisht([{ emri: "Qethje falas", emri_en: "Free haircut" }]);
    expect(emriNeGjuhe("Qethje falas")).toBe("Free haircut");
  });

  it("qytetet e Kosovës marrin trajtën e shquar në anglisht", () => {
    gjuha.mockReturnValue("en");
    expect(qytetiNeGjuhe("Mitrovicë")).toBe("Mitrovica");
    expect(qytetiNeGjuhe("Prishtinë")).toBe("Prishtina");
    expect(qytetiNeGjuhe("Fushë Kosovë")).toBe("Fushë Kosova");
    expect(qytetiNeGjuhe("Prizren")).toBe("Prizren");
  });
});

it("termini me disa shërbime përkthehet pjesë-pjesë", () => {
  gjuha.mockReturnValue("en");
  regjistroEmratAnglisht([{ emri: "Mjekrra", emri_en: "Beard" }]);
  expect(emriNeGjuhe("Mjekrra + Diçka tjetër")).toBe("Beard + Diçka tjetër");
});
