import { describe, expect, it } from "@jest/globals";
import {
  distanca,
  pergatitRrugen,
  progresi,
  rrugaMeEShkurter,
  rrumbullakoPerNavigim,
  type Pike,
} from "../navigimi";

// Një rrugë në formë L pranë Studios: 0,002° në veri (~222 m), pastaj 0,002° në lindje (~163 m).
const A: Pike = { latitude: 42.885, longitude: 20.868 };
const B: Pike = { latitude: 42.887, longitude: 20.868 };
const C: Pike = { latitude: 42.887, longitude: 20.87 };
const rruga = pergatitRrugen([A, B, C], [A, B, C]);

describe("distanca", () => {
  it("llogarit metrat mes dy pikave", () => {
    expect(distanca(A, B)).toBeGreaterThan(220);
    expect(distanca(A, B)).toBeLessThan(224);
    expect(distanca(A, A)).toBe(0);
  });
});

describe("progresi", () => {
  it("në mes të pjesës së parë, hapi i radhës është kthesa te B", () => {
    const p = progresi(rruga, { latitude: 42.886, longitude: 20.868 }, C);
    expect(p.hapi).toBe(1);
    expect(p.deriHapit_m).toBeGreaterThan(105);
    expect(p.deriHapit_m).toBeLessThan(117);
    expect(p.devijimi_m).toBeLessThan(1);
    expect(p.iArritur).toBe(false);
  });

  it("pas kthesës, hapi i radhës është mbërritja", () => {
    const p = progresi(rruga, { latitude: 42.887, longitude: 20.869 }, C);
    expect(p.hapi).toBe(2);
    expect(p.mbetur_m).toBeGreaterThan(75);
    expect(p.mbetur_m).toBeLessThan(90);
  });

  it("dallon kur klienti ka dalë nga rruga", () => {
    const p = progresi(rruga, { latitude: 42.886, longitude: 20.8695 }, C);
    expect(p.devijimi_m).toBeGreaterThan(100);
  });

  it("pranë Studios, klienti ka arritur", () => {
    const p = progresi(rruga, { latitude: 42.887, longitude: 20.8699 }, C);
    expect(p.iArritur).toBe(true);
  });
});

describe("rrumbullakoPerNavigim", () => {
  it("rrumbullakon si te navigimi", () => {
    expect(rrumbullakoPerNavigim(43)).toBe(40);
    expect(rrumbullakoPerNavigim(237)).toBe(250);
    expect(rrumbullakoPerNavigim(1234)).toBe(1200);
  });
});

describe("rrugaMeEShkurter", () => {
  it("zgjedh më të shkurtrën, jo të parën", () => {
    const rruget = [{ distance: 3185 }, { distance: 2900 }, { distance: 3400 }];
    expect(rrugaMeEShkurter(rruget)?.distance).toBe(2900);
  });
  it("pa asnjë rrugë nuk kthen gjë", () => {
    expect(rrugaMeEShkurter([])).toBeUndefined();
  });
});
