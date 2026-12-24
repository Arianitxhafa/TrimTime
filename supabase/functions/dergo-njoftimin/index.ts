// Studio Burimi · "dergo-njoftimin": njoftimet push nga aplikacioni (shërbimi push i Expo-s).
//
// Aplikacioni e thërret me sesionin e atij që bëri veprimin:
//   { lloji: "kerkese", id } → klienti sapo rezervoi: njoftohet berberi i terminit
//                               (pronarët, kur berberi s'ka hyrë në asnjë telefon me njoftime);
//   { lloji: "statusi", id } → stafi e konfirmoi ose e anuloi terminin: njoftohet klienti, me push
//                               dhe me email (email-in e kërkesës së re për berberin e dërgon
//                               "dergo-konfirmimin").
// Funksioni kontrollon që thirrësi ka të drejtë (klienti i terminit, ose anëtar aktiv i stafit) dhe
// që veprimi sapo ka ndodhur, që thirrja të mos përdoret për të dërguar njoftime pa fund.
// Tokenat e telefonave janë te tabela tokenat_e_njoftimeve; ata që s'vlejnë më fshihen.

import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import nodemailer from "npm:nodemailer@6.9.16";

const KOKAT = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const DOMENI_I_TELEFONIT = "@tel.studioburimi.app";
const ZONA = "Europe/Belgrade";
const DRITARJA_MS = 15 * 60 * 1000;

function pergjigju(trupi: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(trupi), { status, headers: KOKAT });
}

function data(iso: string, en: boolean) {
  return new Intl.DateTimeFormat(en ? "en-GB" : "sq-AL", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: ZONA,
  }).format(new Date(iso));
}

function ora(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONA }).format(
    new Date(iso),
  );
}

Deno.serve(async (kerkesa) => {
  if (kerkesa.method === "OPTIONS") return new Response("ok", { headers: KOKAT });
  if (kerkesa.method !== "POST") return pergjigju({ ok: false }, 405);

  let lloji = "";
  let id = "";
  try {
    const trupi = await kerkesa.json();
    lloji = String(trupi.lloji ?? "");
    id = String(trupi.id ?? "");
  } catch {
    return pergjigju({ ok: false }, 400);
  }
  if (!["kerkese", "statusi"].includes(lloji) || !/^[0-9a-f-]{36}$/i.test(id)) return pergjigju({ ok: false }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const jwt = kerkesa.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const { data: perdoruesi } = await db.auth.getUser(jwt);
  const user = perdoruesi?.user;
  if (!user) return pergjigju({ ok: false }, 401);

  const { data: termini } = await db
    .from("terminet")
    .select("id, lokali_id, berberi_id, klienti_id, krijuar_me, perditesuar_me, statusi, fillon_me, emri_klientit")
    .eq("id", id)
    .maybeSingle();
  if (!termini) return pergjigju({ ok: false }, 404);

  const { data: berberi } = termini.berberi_id
    ? await db.from("profilet").select("emri").eq("id", termini.berberi_id).maybeSingle()
    : { data: null };

  let marresit: string[] = [];
  let teksti: (en: boolean) => { title: string; body: string; url: string };

  if (lloji === "kerkese") {
    const iRi = Date.now() - new Date(termini.krijuar_me).getTime() < DRITARJA_MS;
    if (termini.klienti_id !== user.id || termini.statusi !== "ne_pritje" || !iRi || !termini.berberi_id) {
      return pergjigju({ ok: true, derguar: 0 });
    }
    marresit = [termini.berberi_id];
    if ((await tokenat(db, marresit)).length === 0) {
      const { data: pronaret } = await db
        .from("anetaret_e_lokalit")
        .select("profili_id")
        .eq("lokali_id", termini.lokali_id)
        .eq("roli", "pronar")
        .eq("aktiv", true);
      marresit = (pronaret ?? []).map((p) => p.profili_id);
    }
    const { data: pk } = await db.from("profilet").select("emri").eq("id", user.id).maybeSingle();
    const klienti = termini.emri_klientit || pk?.emri || "";
    const teBerberi = !marresit.includes(termini.berberi_id);
    teksti = (en) => ({
      title: en ? "New booking request" : "Kërkesë e re për termin",
      body: [
        klienti || (en ? "A client" : "Një klient"),
        `${data(termini.fillon_me, en)} ${en ? "at" : "në"} ${ora(termini.fillon_me)}`,
        ...(teBerberi && berberi?.emri ? [berberi.emri] : []),
      ].join(" · "),
      url: "/sot",
    });
  } else {
    const { data: anetari } = await db
      .from("anetaret_e_lokalit")
      .select("profili_id")
      .eq("lokali_id", termini.lokali_id)
      .eq("profili_id", user.id)
      .eq("aktiv", true)
      .maybeSingle();
    const iFresket = Date.now() - new Date(termini.perditesuar_me).getTime() < DRITARJA_MS;
    if (
      !anetari ||
      !iFresket ||
      !termini.klienti_id ||
      termini.klienti_id === user.id ||
      !["konfirmuar", "anuluar"].includes(termini.statusi)
    ) {
      return pergjigju({ ok: true, derguar: 0 });
    }
    marresit = [termini.klienti_id];
    const konfirmuar = termini.statusi === "konfirmuar";
    teksti = (en) => ({
      title: konfirmuar
        ? en
          ? "Booking confirmed ✓"
          : "Termini u konfirmua ✓"
        : en
          ? "Booking cancelled"
          : "Termini u anulua",
      body: konfirmuar
        ? en
          ? `${data(termini.fillon_me, en)} at ${ora(termini.fillon_me)}${berberi?.emri ? ` with ${berberi.emri}` : ""}. See you at the studio!`
          : `${data(termini.fillon_me, en)} në ${ora(termini.fillon_me)}${berberi?.emri ? ` te ${berberi.emri}` : ""}. Të presim në Studio!`
        : en
          ? `Studio Burimi cancelled your booking on ${data(termini.fillon_me, en)} at ${ora(termini.fillon_me)}. You can book another time in the app.`
          : `Studio Burimi e anuloi terminin tënd ${data(termini.fillon_me, en)} në ${ora(termini.fillon_me)}. Mund të rezervosh një orë tjetër në aplikacion.`,
      url: "/terminet-e-mia",
    });
  }

  const lista = await tokenat(db, marresit);
  const { data: profilet } = await db.from("profilet").select("id, emri, gjuha").in("id", marresit);
  const gjuha = new Map((profilet ?? []).map((p) => [p.id, p.gjuha]));

  // Klienti merr edhe email për konfirmimin ose anulimin (në sfond të push-it, i pavarur prej tij).
  let emailDerguar = false;
  if (lloji === "statusi" && termini.klienti_id) {
    emailDerguar = await dergoEmailin(db, termini.klienti_id, profilet ?? [], teksti, termini.statusi === "konfirmuar");
  }
  if (lista.length === 0) return pergjigju({ ok: true, derguar: 0, email: emailDerguar });

  const mesazhet = lista.map((t) => {
    const { title, body, url } = teksti(gjuha.get(t.perdoruesi_id) === "en");
    return { to: t.tokeni, title, body, sound: "default", priority: "high", channelId: "terminet", data: { url } };
  });

  try {
    const pergjigja = await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(mesazhet),
    });
    const rezultati = await pergjigja.json();
    // Telefonat që s'e kanë më aplikacionin (ose s'lejojnë njoftime) fshihen nga lista.
    const teVjeter = ((rezultati?.data ?? []) as { status: string; details?: { error?: string } }[])
      .map((r, i) => (r.status === "error" && r.details?.error === "DeviceNotRegistered" ? lista[i].tokeni : null))
      .filter(Boolean);
    if (teVjeter.length > 0) await db.from("tokenat_e_njoftimeve").delete().in("tokeni", teVjeter);
    if (!pergjigja.ok) console.error("Expo push", pergjigja.status, JSON.stringify(rezultati));
  } catch (e) {
    console.error("Expo push", e instanceof Error ? e.message : e);
    return pergjigju({ ok: false, email: emailDerguar }, 500);
  }
  return pergjigju({ ok: true, derguar: mesazhet.length, email: emailDerguar });
});

// deno-lint-ignore no-explicit-any
async function tokenat(db: any, perdoruesit: string[]): Promise<{ tokeni: string; perdoruesi_id: string }[]> {
  if (perdoruesit.length === 0) return [];
  const { data } = await db.from("tokenat_e_njoftimeve").select("tokeni, perdoruesi_id").in("perdoruesi_id", perdoruesit);
  return data ?? [];
}

// Email-i i klientit për konfirmimin ose anulimin, me të njëjtin tekst si njoftimi push.
async function dergoEmailin(
  // deno-lint-ignore no-explicit-any
  db: any,
  klientiId: string,
  profilet: { id: string; emri?: string | null; gjuha?: string | null }[],
  teksti: (en: boolean) => { title: string; body: string },
  konfirmuar: boolean,
): Promise<boolean> {
  const email = await emailIPerdoruesit(db, klientiId);
  if (!email) return false;
  const profili = profilet.find((p) => p.id === klientiId);
  const en = profili?.gjuha === "en";
  const emri = (profili?.emri ?? "").split(" ")[0];
  const { title, body } = teksti(en);

  const derguesi = Deno.env.get("GMAIL_USER");
  const llogariaSmtp = Deno.env.get("SMTP_USER") ?? derguesi;
  const fjalekalimi = Deno.env.get("SMTP_PASSWORD") ?? Deno.env.get("GMAIL_APP_PASSWORD");
  if (!derguesi || !llogariaSmtp || !fjalekalimi) {
    console.error("Mungojnë sekretet e email-it (GMAIL_USER, SMTP_PASSWORD)");
    return false;
  }
  const porta = Number(Deno.env.get("SMTP_PORT") ?? "465");
  try {
    await nodemailer
      .createTransport({
        host: Deno.env.get("SMTP_HOST") ?? "smtp.gmail.com",
        port: porta,
        secure: porta === 465,
        auth: { user: llogariaSmtp, pass: fjalekalimi },
      })
      .sendMail({
        from: `"Studio Burimi" <${derguesi}>`,
        to: email,
        subject: title.replace(" ✓", ""),
        text: [
          en ? `Hi ${emri},` : `Përshëndetje ${emri},`,
          "",
          body,
          "",
          konfirmuar
            ? en
              ? "You can cancel or change it in the app under My bookings."
              : "Mund ta anulosh ose ndryshosh në aplikacion, te Terminet e mia."
            : en
              ? "We're sorry for the inconvenience."
              : "Na vjen keq për shqetësimin.",
          "",
          "Studio Burimi",
        ].join("\n"),
      });
    return true;
  } catch (e) {
    console.error("SMTP", e instanceof Error ? e.message : e);
    return false;
  }
}

// Email-i i përdoruesit: ai i rikuperimit, ose ai i llogarisë kur s'është email-i i brendshëm i telefonit.
// deno-lint-ignore no-explicit-any
async function emailIPerdoruesit(db: any, id: string): Promise<string | null> {
  const { data: rik } = await db.from("rikuperimi").select("email").eq("perdoruesi_id", id).maybeSingle();
  if (rik?.email) return rik.email;
  const { data } = await db.auth.admin.getUserById(id);
  const e = data?.user?.email as string | undefined | null;
  return e && !e.endsWith(DOMENI_I_TELEFONIT) ? e : null;
}
