// Të dhënat e EAS shtohen vetëm kur ndërtohet APK-ja (STUDIO_APK=1). Në zhvillim mbetet vetëm
// app.json, sepse me "owner" ose "projectId" Expo Go kërkon të njëjtën llogari në telefon.
module.exports = ({ config }) =>
  process.env.STUDIO_APK
    ? {
        ...config,
        owner: "arianit20",
        extra: {
          ...config.extra,
          eas: { projectId: "c7c3162d-5e73-4551-9bcd-c59f21c01dc4" },
        },
      }
    : config;
