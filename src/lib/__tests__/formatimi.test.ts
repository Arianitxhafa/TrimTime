import { describe, expect, test } from "@jest/globals";
import { formatoCmiminESherbimit, lexoCmimet } from "../formatimi";

describe("çmimet e shërbimeve", () => {
  test("një çmim ose disa, si te lista e Studios", () => {
    expect(formatoCmiminESherbimit({ cmimi_centa: 500 })).toBe("5 €");
    expect(
      formatoCmiminESherbimit({
        cmimi_centa: 1000,
        cmimet_tjera_centa: [1500, 2000],
      }),
    ).toBe("10 €, 15 €, 20 €");
  });

  test("lexon çmimet e tjera që shkruan stafi", () => {
    expect(lexoCmimet("")).toEqual([]);
    expect(lexoCmimet("15, 20")).toEqual([1500, 2000]);
    expect(lexoCmimet("8,50; 20 €")).toEqual([850, 2000]);
    expect(lexoCmimet("pesë")).toBeNull();
  });
});
