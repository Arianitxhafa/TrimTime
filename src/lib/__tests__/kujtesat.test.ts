import { beforeEach, expect, jest, test } from "@jest/globals";
import type { TFunction } from "i18next";
import {
  anuloKujtesat,
  hiqTeGjithaKujtesat,
  planifikoKujtesat,
  sinkronizoKujtesat,
  type TerminiPerKujtese,
} from "../kujtesat";

type Kujtesa = { identifier: string; content: { data: { terminiId: string } } };
const mockTelefoni: Kujtesa[] = [];
const mockRuajtja = new Map<string, string>();
let mockNumri = 0;

jest.mock("../../i18n", () => ({ gjuhaAktuale: () => "sq" }));
jest.mock("../emratNeGjuhe", () => ({ emriNeGjuhe: (emri: string) => emri }));
jest.mock("react-native", () => ({ Platform: { OS: "ios" } }));
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => mockRuajtja.get(k) ?? null,
    setItem: async (k: string, v: string) => void mockRuajtja.set(k, v),
    removeItem: async (k: string) => void mockRuajtja.delete(k),
    getAllKeys: async () => [...mockRuajtja.keys()],
  },
}));
jest.mock("expo-notifications", () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: "date" },
  setNotificationHandler: () => {},
  setNotificationChannelAsync: async () => null,
  getPermissionsAsync: async () => ({ granted: true }),
  getAllScheduledNotificationsAsync: async () => [...mockTelefoni],
  scheduleNotificationAsync: async ({ content }: Pick<Kujtesa, "content">) => {
    const identifier = `k${++mockNumri}`;
    mockTelefoni.push({ identifier, content });
    return identifier;
  },
  cancelScheduledNotificationAsync: async (id: string) => {
    const i = mockTelefoni.findIndex((k) => k.identifier === id);
    if (i >= 0) mockTelefoni.splice(i, 1);
  },
  cancelAllScheduledNotificationsAsync: async () => void mockTelefoni.splice(0),
}));

const t = ((celesi: string) => celesi) as unknown as TFunction;
const termini = (ndryshimet: Partial<TerminiPerKujtese> = {}): TerminiPerKujtese => ({
  id: "a",
  fillon_me: new Date(Date.now() + 48 * 3_600_000).toISOString(),
  ora_lokale: "14:00",
  lokali_emri: "Studio Burimi",
  sherbimi_emri: "Qethja",
  statusi: "konfirmuar",
  ...ndryshimet,
});

beforeEach(() => {
  mockTelefoni.splice(0);
  mockRuajtja.clear();
});

test("dy faqe dhe rezervimi njëkohësisht planifikojnë vetëm një palë kujtesa", async () => {
  const x = termini();
  await Promise.all([planifikoKujtesat(x, t), sinkronizoKujtesat([x], t), sinkronizoKujtesat([x], t)]);
  expect(mockTelefoni).toHaveLength(3);
});

test.each(["anuluar", "perfunduar", "nuk_erdhi"] as const)(
  "termini %s para kohe nuk lë asnjë kujtesë",
  async (statusi) => {
    const x = termini();
    await planifikoKujtesat(x, t);
    await sinkronizoKujtesat([{ ...x, statusi }], t);
    expect(mockTelefoni).toHaveLength(0);
  },
);

test("dyfishi i mbetur nga versioni i vjetër hiqet", async () => {
  const x = termini();
  await planifikoKujtesat(x, t);
  mockTelefoni.push({ identifier: "i-vjeter", content: { data: { terminiId: "a" } } });
  await sinkronizoKujtesat([x], t);
  expect(mockTelefoni.map((k) => k.identifier)).not.toContain("i-vjeter");
  expect(mockTelefoni).toHaveLength(3);

  mockTelefoni.push({ identifier: "i-vjeter", content: { data: { terminiId: "a" } } });
  await sinkronizoKujtesat([{ ...x, statusi: "perfunduar" }], t);
  expect(mockTelefoni).toHaveLength(0);
});

test("lista e vjetër pa terminin e ri nuk ia humb kujtesat", async () => {
  const x = termini();
  await planifikoKujtesat(x, t);
  await sinkronizoKujtesat([], t);
  expect(mockTelefoni).toHaveLength(0);
  await sinkronizoKujtesat([x], t);
  expect(mockTelefoni).toHaveLength(3);
});

test("anulimi heq vetëm kujtesat e atij termini; dalja i heq të gjitha", async () => {
  await planifikoKujtesat(termini(), t);
  await planifikoKujtesat(termini({ id: "b" }), t);
  await anuloKujtesat("a");
  expect(mockTelefoni.map((k) => k.content.data.terminiId)).toEqual(["b", "b", "b"]);
  await hiqTeGjithaKujtesat();
  expect(mockTelefoni).toHaveLength(0);
  expect(mockRuajtja.size).toBe(0);
});
