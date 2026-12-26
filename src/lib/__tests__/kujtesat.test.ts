import { expect, jest, test } from "@jest/globals";
import { hiqKujtesatEVjetra } from "../kujtesat";

const mockTelefoni = ["k1", "k2"];
const mockRuajtja = new Map([
  ["trimtime.kujtesat.a", "{}"],
  ["trimtime.gjuha", "en"],
]);

jest.mock("react-native", () => ({ Platform: { OS: "ios" } }));
jest.mock("@react-native-async-storage/async-storage", () => ({
  __esModule: true,
  default: {
    removeItem: async (k: string) => void mockRuajtja.delete(k),
    getAllKeys: async () => [...mockRuajtja.keys()],
  },
}));
jest.mock("expo-notifications", () => ({
  setNotificationHandler: () => {},
  cancelAllScheduledNotificationsAsync: async () => void mockTelefoni.splice(0),
}));

// Kujtesat i dërgon serveri: ato që i kishte planifikuar një version i vjetër duhet të zhduken.
test("kujtesat e vjetra hiqen nga telefoni, pa prekur cilësimet", async () => {
  await hiqKujtesatEVjetra();
  expect(mockTelefoni).toEqual([]);
  expect([...mockRuajtja.keys()]).toEqual(["trimtime.gjuha"]);
});
