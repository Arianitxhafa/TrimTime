import { describe, expect, it } from "@jest/globals";
import {
  distanca,
  drejtimiMes,
  duhetNisjeERe,
  kaDaleNgaRruga,
  pergatitRrugen,
  progresi,
  renditRruget,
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

describe("renditRruget", () => {
  it("nis me më të shkurtrën dhe lë më së shumti tri", () => {
    const rruget = [900, 400, 700, 500].map((distance) => ({ distance }));
    expect(renditRruget(rruget).map((r) => r.distance)).toEqual([400, 500, 700]);
    expect(renditRruget([])).toEqual([]);
  });
});

describe("mbërritja me makinë", () => {
  // Studio është ~35 m në veri të fundit të rrugës, si në të vërtetë.
  const dera: Pike = { latitude: 42.887315, longitude: 20.87 };

  it("fundi i rrugës është mbërritje edhe kur dera është më larg se 30 m", () => {
    expect(distanca(C, dera)).toBeGreaterThan(30);
    expect(progresi(rruga, C, dera).iArritur).toBe(true);
  });

  it("para fundit të rrugës klienti s'ka arritur ende", () => {
    const p = progresi(rruga, { latitude: 42.887, longitude: 20.8694 }, dera);
    expect(p.iArritur).toBe(false);
  });
});

describe("cilësia e GPS-it", () => {
  const pika = (veri_m: number, saktesia: number | null) => ({
    lat: 42.885 + veri_m / 111_195,
    lng: 20.868,
    saktesia,
  });

  it("rruga niset sërish kur pika saktësohet ose kur klienti largohet", () => {
    expect(duhetNisjeERe(null, pika(0, 5))).toBe(true);
    expect(duhetNisjeERe(pika(0, 65), pika(20, 8))).toBe(true);
    expect(duhetNisjeERe(pika(0, 8), pika(45, 8))).toBe(true);
  });

  it("lëkundjet e vogla nuk e kërkojnë rrugën sërish", () => {
    expect(duhetNisjeERe(pika(0, 8), pika(20, 8))).toBe(false);
    expect(duhetNisjeERe(pika(0, 65), pika(4, 8))).toBe(false);
    expect(duhetNisjeERe(pika(0, null), pika(20, 5))).toBe(false);
  });

  it("dalja nga rruga matet pa gabimin e GPS-it dhe jo në nisje", () => {
    expect(kaDaleNgaRruga(80, pika(0, 5), pika(100, 5))).toBe(true);
    expect(kaDaleNgaRruga(60, pika(0, 5), pika(100, 40))).toBe(false);
    expect(kaDaleNgaRruga(80, pika(0, 5), pika(10, 5))).toBe(false);
  });
});

describe("drejtimiMes", () => {
  it("jep gradët nga veriu", () => {
    expect(drejtimiMes(A, B)).toBeCloseTo(0);
    expect(drejtimiMes(B, C)).toBeCloseTo(90);
    expect(drejtimiMes(C, B)).toBeCloseTo(270);
  });
});
