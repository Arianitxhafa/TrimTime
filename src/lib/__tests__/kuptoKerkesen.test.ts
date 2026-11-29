import { describe, expect, it } from "@jest/globals";
import { kuptoKerkesen } from "../kuptoKerkesen";

// E hënë, 30 nëntor 2026, ora 10:00 (ora e telefonit).
const TANI = new Date(2026, 10, 30, 10, 0);

describe("kuptoKerkesen (Rezervo me fjalë, pa AI)", () => {
  it("kupton shërbimin, nesër dhe 'pas 17:00'", () => {
    const k = kuptoKerkesen("Dua fade nesër pas 17:00", TANI);
    expect(k).toEqual({ e_qarte: true, kategoria: "fade", data: "2026-12-01", ora_nga: "17:00", ora_deri: "20:00" });
  });

  it("'pas 5' pa mëngjes kuptohet pasdite", () => {
    expect(kuptoKerkesen("qethje nesër pas 5", TANI).ora_nga).toBe("17:00");
  });

  it("kupton ditën e javës dhe mëngjesin", () => {
    const k = kuptoKerkesen("prerje të shtunën në mëngjes", TANI);
    expect(k.data).toBe("2026-12-05");
    expect(k.ora_nga).toBe("09:00");
    expect(k.ora_deri).toBe("12:00");
    expect(k.kategoria).toBe("qethje");
  });

  it("sot nuk fillon para orës aktuale", () => {
    const k = kuptoKerkesen("mjekër sot", TANI);
    expect(k.kategoria).toBe("mjeker");
    expect(k.data).toBe("2026-11-30");
    expect(k.ora_nga).toBe("10:00");
  });

  it("punon edhe pa shkronjat ë dhe ç", () => {
    expect(kuptoKerkesen("qethje per femije neser", TANI).kategoria).toBe("femije");
  });

  it("një tekst pa lidhje nuk është kërkesë e qartë", () => {
    expect(kuptoKerkesen("përshëndetje", TANI).e_qarte).toBe(false);
  });
});
