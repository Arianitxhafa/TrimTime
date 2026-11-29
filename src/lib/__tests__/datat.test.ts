import { describe, expect, it } from "@jest/globals";
import { dataISO, ditetEArdhshme, ngaISO, shtoDite } from "../datat";

describe("datat (ora e telefonit, jo UTC)", () => {
  it("dataISO dhe ngaISO janë njëra e kundërta e tjetrës", () => {
    expect(dataISO(new Date(2026, 11, 1))).toBe("2026-12-01");
    expect(dataISO(ngaISO("2026-02-28"))).toBe("2026-02-28");
  });

  it("shtoDite kalon muajin dhe vitin", () => {
    expect(shtoDite("2026-11-30", 1)).toBe("2026-12-01");
    expect(shtoDite("2026-12-31", 1)).toBe("2027-01-01");
    expect(shtoDite("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("ditetEArdhshme kthen ditët njëra pas tjetrës", () => {
    expect(ditetEArdhshme(3, new Date(2026, 10, 29))).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
  });
});
