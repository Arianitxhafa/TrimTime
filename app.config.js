const { existsSync } = require("fs");
const { join } = require("path");

const PROJEKTI_EAS = "c7c3162d-5e73-4551-9bcd-c59f21c01dc4";

// Të dhënat e EAS shtohen vetëm kur ndërtohet APK-ja (STUDIO_APK=1) ose kur publikohet versioni
// që shokët e hapin me QR në Expo Go (STUDIO_QR=1). Në zhvillim mbetet vetëm app.json, sepse me
// "owner" ose "projectId" Expo Go kërkon të njëjtën llogari në telefon.
module.exports = ({ config }) => {
  if (!process.env.STUDIO_APK && !process.env.STUDIO_QR) return config;
  return {
    ...config,
    owner: "arianit20",
    extra: { ...config.extra, eas: { projectId: PROJEKTI_EAS } },
    // Njoftimet push në Android (Firebase). Skedari shkarkohet nga Firebase Console dhe vendoset në
    // rrënjë të projektit; pa të APK-ja ndërtohet njësoj, por pa njoftime push.
    ...(process.env.STUDIO_APK && existsSync(join(__dirname, "google-services.json"))
      ? { android: { ...config.android, googleServicesFile: "./google-services.json" } }
      : null),
    // Expo Go hap vetëm versionet me "runtimeVersion" të SDK-së së vet.
    ...(process.env.STUDIO_QR
      ? {
          platforms: ["ios", "android"],
          runtimeVersion: { policy: "sdkVersion" },
          updates: { url: `https://u.expo.dev/${PROJEKTI_EAS}` },
        }
      : null),
  };
};
