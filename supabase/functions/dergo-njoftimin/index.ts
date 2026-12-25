// Studio Burimi · "dergo-njoftimin": njoftimet push nga aplikacioni (shërbimi push i Expo-s).
//
// Aplikacioni e thërret me sesionin e atij që bëri veprimin:
//   { lloji: "kerkese", id } → klienti sapo rezervoi: njoftohet berberi i terminit
//                               (pronarët, kur berberi s'ka hyrë në asnjë telefon me njoftime);
//   { lloji: "anulim", id }  → klienti e anuloi terminin: njoftohet berberi, me push dhe me email;
//   { lloji: "ndryshim", id } → klienti e ndryshoi orën: njoftohet berberi, me push dhe me email;
//   { lloji: "statusi", id } → stafi e konfirmoi ose e anuloi terminin: njoftohet klienti, me push
//                               dhe me email (email-in e kërkesës së re për berberin e dërgon
//                               "dergo-konfirmimin").
//   { lloji: "porosi", id }  → klienti sapo porositi nga dyqani: njoftohet gjithë stafi me push dhe
//                               pronari me email;
//   { lloji: "porosi_statusi", id } → stafi e bëri porosinë gati ose e anuloi: njoftohet klienti, me
//                               push dhe me email.
//   { lloji: "stafi", id }   → dikush kërkoi të hyjë në staf (id = llogaria e vet): njoftohen të gjithë
//                               pronarët, me push dhe me email.
// Berberi pa telefon me njoftime (ose pa email) njoftohet përmes pronarëve.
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
const STUDIO_ID = "7828d796-304f-4253-aa38-a748cbcd5365";
const ZONA = "Europe/Belgrade";
const DRITARJA_MS = 15 * 60 * 1000;
// Kërkesën për staf mund ta dërgojë çdo llogari, ndaj dritarja e saj është më e shkurtër.
const DRITARJA_E_STAFIT_MS = 2 * 60 * 1000;

function pergjigju(trupi: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(trupi), { status, headers: KOKAT });
}

// Serveri (Deno) nuk i ka emrat shqip të ditëve dhe muajve: "sq-AL" del anglisht, ndaj shkruhen këtu.
const DITET = ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"];
const MUAJT = [
  "janar", "shkurt", "mars", "prill", "maj", "qershor",
  "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor",
];

function data(iso: string, en: boolean) {
  const d = new Date(iso);
  if (en) {
    return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: ZONA }).format(d);
  }
  // Dita sipas orës së Kosovës, si YYYY-MM-DD.
  const [viti, muaji, dita] = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d).split("-").map(Number);
  return `${DITET[new Date(Date.UTC(viti, muaji - 1, dita)).getUTCDay()]}, ${dita} ${MUAJT[muaji - 1]}`;
}

function euro(centa: number) {
  return `${(centa / 100).toFixed(2).replace(".", ",").replace(",00", "")} €`;
}

function meTeMadhe(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function ora(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONA }).format(
    new Date(iso),
  );
}

type Teksti = (en: boolean, perId?: string) => { title: string; body: string; url: string };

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
  if (!["kerkese", "anulim", "ndryshim", "statusi", "porosi", "porosi_statusi", "stafi"].includes(lloji) || !/^[0-9a-f-]{36}$/i.test(id)) return pergjigju({ ok: false }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const jwt = kerkesa.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const { data: perdoruesi } = await db.auth.getUser(jwt);
  const user = perdoruesi?.user;
  if (!user) return pergjigju({ ok: false }, 401);

  if (lloji === "porosi" || lloji === "porosi_statusi") return await njoftoPerPorosine(db, user.id, lloji, id);

  if (lloji === "stafi") return await njoftoPerStafin(db, user.id, id);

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
  let teksti: Teksti;

  // Email-i shkon vetëm për anulimin dhe ndryshimin (kërkesën e re e dërgon "dergo-konfirmimin").
  let emailIStafit: { id: string; email: string } | null = null;

  if (lloji !== "statusi") {
    const iFresket =
      Date.now() - new Date(lloji === "kerkese" ? termini.krijuar_me : termini.perditesuar_me).getTime() < DRITARJA_MS;
    const statusiIDuhur =
      lloji === "kerkese"
        ? termini.statusi === "ne_pritje"
        : lloji === "anulim"
          ? termini.statusi === "anuluar"
          : ["ne_pritje", "konfirmuar"].includes(termini.statusi);
    if (termini.klienti_id !== user.id || !statusiIDuhur || !iFresket || !termini.berberi_id) {
      return pergjigju({ ok: true, derguar: 0 });
    }
    const berberiId = termini.berberi_id as string;
    const { data: pronaret } = await db
      .from("anetaret_e_lokalit")
      .select("profili_id")
      .eq("lokali_id", termini.lokali_id)
      .eq("roli", "pronar")
      .eq("aktiv", true)
      .order("krijuar_me");
    const idtePronareve = (pronaret ?? []).map((p) => p.profili_id as string);
    marresit = [berberiId];
    if ((await tokenat(db, marresit)).length === 0) marresit = idtePronareve;
    if (lloji !== "kerkese") {
      for (const id of [berberiId, ...idtePronareve]) {
        const email = await emailIPerdoruesit(db, id);
        if (email) {
          emailIStafit = { id, email };
          break;
        }
      }
    }
    const { data: pk } = await db.from("profilet").select("emri").eq("id", user.id).maybeSingle();
    const klienti = termini.emri_klientit || pk?.emri || "";
    // Kur njoftohet pronari në vend të berberit, shkruhet edhe emri i berberit.
    const emriIBerberit = (perPronarin: boolean) => (perPronarin && berberi?.emri ? [berberi.emri] : []);
    teksti = (en, perId) => {
      const perPronarin = perId !== undefined && perId !== berberiId;
      const kur = `${data(termini.fillon_me, en)} ${en ? "at" : "në"} ${ora(termini.fillon_me)}`;
      const kush = klienti || (en ? "A client" : "Një klient");
      if (lloji === "kerkese") {
        return {
          title: en ? "New booking request" : "Kërkesë e re për termin",
          body: [kush, kur, ...emriIBerberit(perPronarin)].join(" · "),
          url: "/sot",
        };
      }
      if (lloji === "anulim") {
        return {
          title: en ? "Booking cancelled by the client" : "Klienti e anuloi terminin",
          body: [kush, kur, ...emriIBerberit(perPronarin)].join(" · ") + (en ? ". The time is free again." : ". Ora është e lirë sërish."),
          url: "/sot",
        };
      }
      return {
        title: en ? "Booking moved by the client" : "Klienti e ndryshoi terminin",
        body:
          [kush, ...emriIBerberit(perPronarin)].join(" · ") + (en ? ` · new time: ${kur}. Confirm it again in Today.` : ` · ora e re: ${kur}. Konfirmoje sërish te Sot.`),
        url: "/sot",
      };
    };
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
          : `${meTeMadhe(data(termini.fillon_me, en))} në ${ora(termini.fillon_me)}${berberi?.emri ? ` te ${berberi.emri}` : ""}. Të presim në Studio!`
        : en
          ? `Studio Burimi cancelled your booking on ${data(termini.fillon_me, en)} at ${ora(termini.fillon_me)}. You can book another time in the app.`
          : `Studio Burimi e anuloi terminin tënd: ${data(termini.fillon_me, en)} në ${ora(termini.fillon_me)}. Mund të rezervosh një orë tjetër në aplikacion.`,
      url: "/terminet-e-mia",
    });
  }

  const { data: profilet } = await db
    .from("profilet")
    .select("id, emri, gjuha")
    .in("id", [...marresit, ...(emailIStafit ? [emailIStafit.id] : [])]);

  // Klienti merr edhe email për konfirmimin ose anulimin (në sfond të push-it, i pavarur prej tij).
  let emailDerguar = false;
  if (lloji === "statusi" && termini.klienti_id) {
    const email = await emailIPerdoruesit(db, termini.klienti_id);
    if (email) {
      emailDerguar = await dergoEmailin(email, termini.klienti_id, profilet ?? [], teksti, termini.statusi === "konfirmuar" ? "konfirmuar" : "anuluar");
    }
  } else if (emailIStafit) {
    emailDerguar = await dergoEmailin(emailIStafit.email, emailIStafit.id, profilet ?? [], teksti, "stafi");
  }
  return await dergoPush(db, marresit, profilet ?? [], teksti, emailDerguar);
});

type Profili = { id: string; emri?: string | null; gjuha?: string | null };

// Porosia nga dyqani: "porosi" e thërret klienti që sapo porositi, "porosi_statusi" stafi.
// deno-lint-ignore no-explicit-any
async function njoftoPerPorosine(db: any, thirresi: string, lloji: "porosi" | "porosi_statusi", id: string) {
  const { data: porosia } = await db
    .from("porosite")
    .select("id, lokali_id, klienti_id, statusi, totali_centa, krijuar_me, porosite_artikujt(emri, sasia)")
    .eq("id", id)
    .maybeSingle();
  if (!porosia) return pergjigju({ ok: false }, 404);

  const { data: anetaret } = await db
    .from("anetaret_e_lokalit")
    .select("profili_id, roli")
    .eq("lokali_id", porosia.lokali_id)
    .eq("aktiv", true)
    .order("krijuar_me");
  const stafi = (anetaret ?? []) as { profili_id: string; roli: string }[];
  const numri = `#${porosia.id.slice(0, 6).toUpperCase()}`;

  let marresit: string[];
  let perEmail: string[];
  let teksti: Teksti;
  let rasti: RastiIEmailit;

  if (lloji === "porosi") {
    const eFresket = Date.now() - new Date(porosia.krijuar_me).getTime() < DRITARJA_MS;
    if (porosia.klienti_id !== thirresi || porosia.statusi !== "e_re" || !eFresket) return pergjigju({ ok: true, derguar: 0 });
    marresit = stafi.map((a) => a.profili_id).filter((p) => p !== thirresi);
    perEmail = stafi.filter((a) => a.roli === "pronar" && a.profili_id !== thirresi).map((a) => a.profili_id);
    const { data: pk } = await db.from("profilet").select("emri").eq("id", thirresi).maybeSingle();
    const artikujt = ((porosia.porosite_artikujt ?? []) as { emri: string; sasia: number }[])
      .map((a) => `${a.sasia} × ${a.emri}`)
      .join(", ");
    teksti = (en) => ({
      title: en ? "New order" : "Porosi e re",
      body: [pk?.emri || (en ? "A client" : "Një klient"), artikujt, euro(porosia.totali_centa)].filter(Boolean).join(" · "),
      url: "/menaxho/porosite",
    });
    rasti = "porosi_stafi";
  } else {
    const gati = porosia.statusi === "gati";
    if (
      !stafi.some((a) => a.profili_id === thirresi) ||
      porosia.klienti_id === thirresi ||
      (!gati && porosia.statusi !== "anuluar")
    ) {
      return pergjigju({ ok: true, derguar: 0 });
    }
    marresit = [porosia.klienti_id];
    perEmail = marresit;
    teksti = (en) =>
      gati
        ? {
            title: en ? "Your order is ready ✓" : "Porosia jote është gati ✓",
            body: en
              ? `Order ${numri} · ${euro(porosia.totali_centa)}. Pick it up and pay at the studio.`
              : `Porosia ${numri} · ${euro(porosia.totali_centa)}. Merre dhe paguaje në Studio.`,
            url: "/porosite",
          }
        : {
            title: en ? "Order cancelled" : "Porosia u anulua",
            body: en ? `Studio Burimi cancelled your order ${numri}.` : `Studio Burimi e anuloi porosinë tënde ${numri}.`,
            url: "/porosite",
          };
    rasti = gati ? "porosi_gati" : "anuluar";
  }

  const { data: profilet } = await db
    .from("profilet")
    .select("id, emri, gjuha")
    .in("id", [...marresit, ...perEmail]);
  // Një email i vetëm: te i pari që ka adresë.
  let emailDerguar = false;
  for (const p of perEmail) {
    const email = await emailIPerdoruesit(db, p);
    if (!email) continue;
    emailDerguar = await dergoEmailin(email, p, profilet ?? [], teksti, rasti);
    break;
  }
  return await dergoPush(db, marresit, profilet ?? [], teksti, emailDerguar);
}

// Kërkesa për staf: e thërret ai që sapo e dërgoi; njoftohen pronarët, që ta pranojnë ose refuzojnë.
// deno-lint-ignore no-explicit-any
async function njoftoPerStafin(db: any, thirresi: string, id: string) {
  const { data: kerkesa } = await db
    .from("kerkesat_e_stafit")
    .select("krijuar_me")
    .eq("profili_id", thirresi)
    .maybeSingle();
  if (id !== thirresi || !kerkesa || Date.now() - new Date(kerkesa.krijuar_me).getTime() > DRITARJA_E_STAFIT_MS) {
    return pergjigju({ ok: true, derguar: 0 });
  }
  const { data: anetaret } = await db
    .from("anetaret_e_lokalit")
    .select("profili_id")
    .eq("lokali_id", STUDIO_ID)
    .eq("roli", "pronar")
    .eq("aktiv", true);
  const pronaret = ((anetaret ?? []) as { profili_id: string }[]).map((a) => a.profili_id);
  const { data: profilet } = await db.from("profilet").select("id, emri, gjuha").in("id", [thirresi, ...pronaret]);
  // Emrin e shkruan vetë kërkuesi: një rresht dhe i shkurtër.
  const emri = String(((profilet ?? []) as Profili[]).find((p) => p.id === thirresi)?.emri ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
  const teksti: Teksti = (en) => ({
    title: en ? "New staff request" : "Kërkesë e re për staf",
    body: en ? `${emri || "Someone"} wants to join the staff.` : `${emri || "Dikush"} kërkon të hyjë në staf.`,
    url: "/menaxho/stafi",
  });
  const emailet = await Promise.all(
    pronaret.map(async (p) => {
      const email = await emailIPerdoruesit(db, p);
      return email ? await dergoEmailin(email, p, profilet ?? [], teksti, "kerkesa_e_stafit") : false;
    }),
  );
  return await dergoPush(db, pronaret, profilet ?? [], teksti, emailet.includes(true));
}

type Bileta = { status: string; id?: string; details?: { error?: string } };

// Vetëm gjendja dhe kodi i gabimit: tokenat dhe të dhënat e klientëve nuk shkruhen në log.
function gjendjaEBiletes(b: Bileta) {
  return b.status === "ok" ? "ok" : `gabim ${b.details?.error ?? "i panjohur"}`;
}

async function shenoDorezimin(idte: string[]) {
  try {
    await new Promise((vazhdo) => setTimeout(vazhdo, 10_000));
    const pergjigja = await fetch("https://exp.host/--/api/v2/push/getReceipts", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ ids: idte }),
    });
    const { data: deftesat } = (await pergjigja.json()) as { data?: Record<string, Bileta> };
    console.log("Dorëzimi", idte.map((id) => (deftesat?.[id] ? gjendjaEBiletes(deftesat[id]) : "ende pa përgjigje")).join(", "));
  } catch (e) {
    console.error("Dorëzimi", e instanceof Error ? e.message : e);
  }
}

// Njoftimi push te të gjithë telefonat e marrësve, secilit në gjuhën e vet.
// deno-lint-ignore no-explicit-any
async function dergoPush(db: any, marresit: string[], profilet: Profili[], teksti: Teksti, emailDerguar: boolean) {
  const lista = await tokenat(db, marresit);
  if (lista.length === 0) {
    console.log("Expo push: marrësi s'ka asnjë telefon të regjistruar");
    return pergjigju({ ok: true, derguar: 0, email: emailDerguar });
  }
  const gjuha = new Map(profilet.map((p) => [p.id, p.gjuha]));
  const mesazhet = lista.map((t) => {
    const { title, body, url } = teksti(gjuha.get(t.perdoruesi_id) === "en", t.perdoruesi_id);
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
    const biletat = (rezultati?.data ?? []) as Bileta[];
    console.log("Expo push", mesazhet[0].title, "·", biletat.map(gjendjaEBiletes).join(", "));
    const idte = biletat.map((b) => b.id).filter((x): x is string => Boolean(x));
    // Në sfond, pas përgjigjes: a e pranoi Apple (ose Google) njoftimin.
    // deno-lint-ignore no-explicit-any
    if (idte.length > 0) (globalThis as any).EdgeRuntime?.waitUntil(shenoDorezimin(idte));
  } catch (e) {
    console.error("Expo push", e instanceof Error ? e.message : e);
    return pergjigju({ ok: false, email: emailDerguar }, 500);
  }
  return pergjigju({ ok: true, derguar: mesazhet.length, email: emailDerguar });
}

// deno-lint-ignore no-explicit-any
async function tokenat(db: any, perdoruesit: string[]): Promise<{ tokeni: string; perdoruesi_id: string }[]> {
  if (perdoruesit.length === 0) return [];
  const { data } = await db.from("tokenat_e_njoftimeve").select("tokeni, perdoruesi_id").in("perdoruesi_id", perdoruesit);
  return data ?? [];
}

type RastiIEmailit = "konfirmuar" | "anuluar" | "stafi" | "porosi_stafi" | "porosi_gati" | "kerkesa_e_stafit";

// Email-i me të njëjtin tekst si njoftimi push: te klienti (konfirmuar/anuluar) ose te stafi.
async function dergoEmailin(
  email: string,
  marresiId: string,
  profilet: Profili[],
  teksti: Teksti,
  rasti: RastiIEmailit,
): Promise<boolean> {
  const profili = profilet.find((p) => p.id === marresiId);
  const en = profili?.gjuha === "en";
  const emri = (profili?.emri ?? "").split(" ")[0];
  const { title, body } = teksti(en, marresiId);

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
          rasti === "konfirmuar"
            ? en
              ? "You can cancel or change it in the app under My bookings."
              : "Mund ta anulosh ose ndryshosh në aplikacion, te Terminet e mia."
            : rasti === "anuluar"
              ? en
                ? "We're sorry for the inconvenience."
                : "Na vjen keq për shqetësimin."
              : rasti === "porosi_gati"
                ? en
                  ? "You can see it in the app under My orders."
                  : "E sheh në aplikacion, te Porositë e mia."
                : rasti === "porosi_stafi"
                ? en
                  ? "Open the app (Orders) and mark it as ready when it is prepared."
                  : "Hap aplikacionin (Porositë) dhe shënoje gati kur ta përgatisësh."
                : rasti === "kerkesa_e_stafit"
                ? en
                  ? "Accept or decline it in the app, under Shop → Staff. Staff can see clients' names and phone numbers, so accept only people you know."
                  : "Pranoje ose refuzoje në aplikacion, te Lokali → Stafi. Stafi i sheh emrat dhe telefonat e klientëve, prandaj prano vetëm kë e njeh."
                : en
                ? "See the day's bookings in the app (Today)."
                : "Terminet e ditës i sheh në aplikacion (Sot).",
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
