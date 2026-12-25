import { describe, expect, it, jest } from "@jest/globals";
import { gjuhaAktuale } from "../../i18n/gjuha";
import { formatoDatenNeFjali } from "../datat";
import { formatoCmimin, formatoDistancen } from "../formatimi";
import {
  adresaNeGjuhe,
  degjoEmrat,
  emriNeGjuhe,
  pershkrimiNeGjuhe,
  qytetiNeGjuhe,
  regjistroEmratAnglisht,
} from "../emratNeGjuhe";

jest.mock("../../i18n/gjuha", () => ({ gjuhaAktuale: jest.fn() }));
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

describe("adresa, datat dhe numrat", () => {
  it("adresa përkthehet e gjitha në anglisht", () => {
    gjuha.mockReturnValue("sq");
    expect(adresaNeGjuhe("Rruga Skënderbeu", "Mitrovicë")).toBe("Rruga Skënderbeu, Mitrovicë");
    gjuha.mockReturnValue("en");
    expect(adresaNeGjuhe("Rruga Skënderbeu", "Mitrovicë")).toBe("Skënderbeu Street, Mitrovica");
    expect(adresaNeGjuhe("Rr. Skënderbeu 12")).toBe("Skënderbeu Street 12");
    expect(adresaNeGjuhe("Bulevardi Nënë Tereza")).toBe("Nënë Tereza Boulevard");
    expect(adresaNeGjuhe("Skenderbeu")).toBe("Skenderbeu");
  });

  it("dhjetoret dhe datat brenda fjalisë ndjekin gjuhën", () => {
    const t = ((c: string) => (c.startsWith("koha.d") ? "Mon" : "Jan")) as never;
    gjuha.mockReturnValue("en");
    expect(formatoCmimin(850)).toBe("8.50 €");
    expect(formatoDistancen(3100)).toBe("3.1 km");
    expect(formatoDatenNeFjali("2020-01-06", t)).toBe("Mon, 6 Jan");
    gjuha.mockReturnValue("sq");
    expect(formatoCmimin(850)).toBe("8,50 €");
    expect(formatoDistancen(3100)).toBe("3,1 km");
    expect(formatoDatenNeFjali("2020-01-06", t)).toBe("mon, 6 jan");
  });

  it("ekranet njoftohen vetëm kur vjen një emër i ri", async () => {
    const njofto = jest.fn();
    const ndalo = degjoEmrat(njofto);
    regjistroEmratAnglisht([{ emri: "Frizura", emri_en: "Hair styling" }]);
    regjistroEmratAnglisht([{ emri: "Frizura", emri_en: "Hair styling" }]);
    await Promise.resolve();
    expect(njofto).toHaveBeenCalledTimes(1);
    ndalo();
  });
});
