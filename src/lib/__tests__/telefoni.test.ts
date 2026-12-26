import { describe, expect, it } from "@jest/globals";
import { emailNgaTelefoni, eshteEmailITelefonit, eshteTelefon, numriNderkombetar, telefoniNgaEmaili } from "../telefoni";

describe("telefoni (hyrja me numër pa SMS)", () => {
  it("heq zeron e parë dhe shton prefiksin", () => {
    expect(numriNderkombetar("383", "048 169 820")).toBe("+38348169820");
  });

  it("pranon numrin që e ka prefiksin ose 00 përpara", () => {
    expect(numriNderkombetar("383", "+383 48 169 820")).toBe("+38348169820");
    expect(numriNderkombetar("383", "0038348169820")).toBe("+38348169820");
  });

  it("refuzon numrat shumë të shkurtër ose shumë të gjatë", () => {
    expect(numriNderkombetar("383", "123")).toBeNull();
    expect(numriNderkombetar("383", "1234567890123")).toBeNull();
  });

  it("e kthen numrin në email-in e brendshëm dhe mbrapsht", () => {
    const email = emailNgaTelefoni("+38348169820");
    expect(email).toBe("38348169820@tel.studioburimi.app");
    expect(eshteEmailITelefonit(email)).toBe(true);
    expect(eshteEmailITelefonit("burimi@gmail.com")).toBe(false);
    expect(telefoniNgaEmaili(email)).toBe("+383 48 169 820");
  });
});

describe("eshteTelefon", () => {
  it.each(["044 123 456", "+383 49 339 912", "049/339-912"])("pranon %s", (n) => expect(eshteTelefon(n)).toBe(true));
  it.each(["12", "------", "abc", "044 abc 456", ""])("refuzon %s", (n) => expect(eshteTelefon(n)).toBe(false));
});
