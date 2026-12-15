import { describe, expect, it } from "@jest/globals";
import { kodiIShishes } from "../fotoEProduktit";

describe("kodiIShishes", () => {
  it("e gjen kodin te emrat Gabri", () => {
    expect(kodiIShishes("Gabri After Shave Cologne A2 Luxury Groomed")).toBe(
      "A2",
    );
    expect(kodiIShishes("Gabri Natural Cologne S5")).toBe("S5");
  });

  it("nuk i jep shishe një produkti tjetër", () => {
    expect(kodiIShishes("Dyll flokësh A2")).toBeNull();
    expect(kodiIShishes("Gabri Natural Cologne S9")).toBeNull();
    expect(kodiIShishes("Gabri Krem")).toBeNull();
  });
});
