import { describe, expect, it } from "@jest/globals";
import { adresaEKthimit, emriNgaLlogaria, lexoPergjigjenEHyrjes } from "../pergjigjaEHyrjes";

describe("lexoPergjigjenEHyrjes", () => {
  it("merr tokenat nga lidhja e kthimit, në Expo Go dhe në APK", () => {
    for (const baza of ["exp://192.168.100.98:8081/--/hyrja", "trimtime://hyrja"]) {
      expect(lexoPergjigjenEHyrjes(`${baza}#access_token=a.b&expires_in=3600&refresh_token=r1&token_type=bearer`)).toEqual({
        lloji: "tokenat",
        access_token: "a.b",
        refresh_token: "r1",
      });
    }
  });

  it("dallon anulimin nga gabimi", () => {
    expect(lexoPergjigjenEHyrjes("trimtime://hyrja?error=access_denied#error=access_denied").lloji).toBe("anuluar");
    expect(lexoPergjigjenEHyrjes("trimtime://hyrja?error=server_error&error_code=unexpected_failure").lloji).toBe("gabim");
    expect(lexoPergjigjenEHyrjes("trimtime://hyrja#access_token=vetem").lloji).toBe("gabim");
    expect(lexoPergjigjenEHyrjes("trimtime://hyrja").lloji).toBe("gabim");
  });
});

describe("adresaEKthimit", () => {
  it("zëvendëson vetëm numrat IP të Expo Go", () => {
    expect(adresaEKthimit("exp://192.168.100.98:8081/--/hyrja")).toBe("exp://localhost:8081/--/hyrja");
    for (const url of ["trimtime://hyrja", "exp://u.expo.dev/abc/--/hyrja", "http://localhost:8081/hyrja"]) {
      expect(adresaEKthimit(url)).toBe(url);
    }
  });
});

describe("emriNgaLlogaria", () => {
  it("preferon emrin e regjistrimit, pastaj atë të Google", () => {
    expect(emriNgaLlogaria({ emri: "Arben", full_name: "Arben Krasniqi" })).toBe("Arben");
    expect(emriNgaLlogaria({ emri: " ", full_name: " Arben Krasniqi " })).toBe("Arben Krasniqi");
    expect(emriNgaLlogaria({ name: "Arben K." })).toBe("Arben K.");
    expect(emriNgaLlogaria({ name: 5 })).toBe("");
    expect(emriNgaLlogaria(undefined)).toBe("");
  });
});
