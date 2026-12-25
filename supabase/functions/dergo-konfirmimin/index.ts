// Studio Burimi · "dergo-konfirmimin": email konfirmimi pas rezervimit ose porosisë.
//
// Aplikacioni e thërret pasi rezervimi/porosia ka dalë me sukses, me sesionin e klientit:
//   { lloji: "termin", id }  → termini (me të gjitha shërbimet e rezervuara bashkë)
//   { lloji: "porosi", id }  → porosia nga dyqani
//   { lloji: "mireseardhje" } → mirëseardhja pas regjistrimit (llogaria u krijua me sukses)
// Kur termini është në pritje, dërgohet edhe një email te berberi: "Kërkesë e re për termin"
// (te pronari, kur berberi s'ka email).
// Funksioni kontrollon që termini/porosia është e klientit që e thërret, merr email-in e tij
// (email-i i rikuperimit, ose email-i i llogarisë kur është i vërtetë) dhe e dërgon me Gmail.
// Email-et shkruhen gjithmonë shqip, edhe kur aplikacioni është në anglisht.
// Klienti pa email s'merr asgjë (berberi po). Dështimi i email-it nuk e prish rezervimin.
//
// Sekretet (Supabase → Edge Functions → Secrets): GMAIL_USER, GMAIL_APP_PASSWORD,
// ose për Brevo SMTP_HOST, SMTP_USER, SMTP_PASSWORD (shih dergo-kodin).

import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import nodemailer from "npm:nodemailer@6.9.16";

const KOKAT = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
};
const DOMENI_I_TELEFONIT = "@tel.studioburimi.app";
const ZONA = "Europe/Belgrade";

function pergjigju(trupi: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(trupi), { status, headers: KOKAT });
}

function euro(centa: number) {
  return `${(centa / 100).toFixed(2).replace(".", ",").replace(",00", "")} €`;
}

// Serveri (Deno) nuk i ka emrat shqip të ditëve dhe muajve: "sq-AL" del anglisht, ndaj shkruhen këtu.
const DITET = ["e diel", "e hënë", "e martë", "e mërkurë", "e enjte", "e premte", "e shtunë"];
const MUAJT = [
  "janar", "shkurt", "mars", "prill", "maj", "qershor",
  "korrik", "gusht", "shtator", "tetor", "nëntor", "dhjetor",
];

function data(iso: string) {
  const d = new Date(iso);
  // Dita sipas orës së Kosovës, si YYYY-MM-DD.
  const [viti, muaji, dita] = new Intl.DateTimeFormat("en-CA", { timeZone: ZONA }).format(d).split("-").map(Number);
  return `${DITET[new Date(Date.UTC(viti, muaji - 1, dita)).getUTCDay()]}, ${dita} ${MUAJT[muaji - 1]}`;
}

function ora(iso: string) {
  return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: ZONA }).format(
    new Date(iso),
  );
}

Deno.serve(async (kerkesa) => {
  if (kerkesa.method === "OPTIONS") return new Response("ok", { headers: KOKAT });
  if (kerkesa.method !== "POST") return pergjigju({ ok: false }, 405);

  const jwt = kerkesa.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  let lloji = "";
  let id = "";
  try {
    const trupi = await kerkesa.json();
    lloji = String(trupi.lloji ?? "");
    id = String(trupi.id ?? "");
  } catch {
    return pergjigju({ ok: false }, 400);
  }
  if (!["termin", "porosi", "mireseardhje"].includes(lloji)) return pergjigju({ ok: false }, 400);
  if (lloji !== "mireseardhje" && !/^[0-9a-f-]{36}$/i.test(id)) return pergjigju({ ok: false }, 400);

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const { data: perdoruesi } = await db.auth.getUser(jwt);
  const user = perdoruesi?.user;
  if (!user) return pergjigju({ ok: false }, 401);

  // Email-i: ai i rikuperimit, ose ai i llogarisë kur s'është email-i i brendshëm i telefonit.
  const { data: rikuperimi } = await db.from("rikuperimi").select("email").eq("perdoruesi_id", user.id).maybeSingle();
  const email = rikuperimi?.email ?? (user.email && !user.email.endsWith(DOMENI_I_TELEFONIT) ? user.email : null);

  const { data: profili } = await db.from("profilet").select("emri").eq("id", user.id).maybeSingle();
  const emri = (profili?.emri ?? "").split(" ")[0];

  let subjekti = "";
  let rreshtat: string[] = [];
  // Email-i për berberin (vetëm për terminet në pritje): marrësi, subjekti dhe rreshtat.
  let perBerberin: { email: string; subjekti: string; rreshtat: string[] } | null = null;

  if (lloji === "mireseardhje") {
    if (!email) return pergjigju({ ok: true, derguar: false });
    // Vetëm për llogari të sapokrijuara, që thirrja të mos përdoret për të dërguar emaile pa fund.
    if (Date.now() - new Date(user.created_at).getTime() > 15 * 60 * 1000) return pergjigju({ ok: true, derguar: false });
    subjekti = "Mirë se erdhe në Studio Burimi";
    rreshtat = [
          `Përshëndetje ${emri},`,
          "",
          "Llogaria jote në Studio Burimi u krijua me sukses.",
          "",
          "Tani në aplikacion mund të:",
          "· rezervosh te berberi yt me disa prekje",
          "· anulosh ose ndryshosh terminin te Terminet e mia",
          "· porositësh produkte dhe t'i marrësh në Studio",
          "· mbledhësh vizita dhe të fitosh shpërblime",
          "",
          `Hyn me këtë email: ${email}`,
          "",
          "Të presim në Studio!",
          "Studio Burimi",
        ];
  } else if (lloji === "termin") {
    const { data: termini } = await db
      .from("terminet")
      .select("id, lokali_id, berberi_id, klienti_id, krijuar_me, statusi, emri_klientit, telefoni_klientit, shenime")
      .eq("id", id)
      .eq("klienti_id", user.id)
      .maybeSingle();
    if (!termini) return pergjigju({ ok: false }, 404);

    // Shërbimet e rezervuara bashkë ruhen si termine njëri pas tjetrit, me të njëjtën kohë krijimi.
    const { data: terminet } = await db
      .from("terminet")
      .select("fillon_me, mbaron_me, cmimi_centa, sherbimi_id")
      .eq("klienti_id", user.id)
      .eq("berberi_id", termini.berberi_id)
      .eq("krijuar_me", termini.krijuar_me)
      .order("fillon_me");
    const lista = terminet ?? [];
    const { data: sherbimet } = await db
      .from("sherbimet")
      .select("id, emri")
      .in("id", lista.map((x) => x.sherbimi_id).filter(Boolean));
    const { data: berberi } = await db.from("profilet").select("emri").eq("id", termini.berberi_id).maybeSingle();
    const { data: lokali } = await db.from("lokalet").select("emri, adresa, qyteti, telefoni").eq("id", termini.lokali_id).maybeSingle();

    const fillimi = lista[0]?.fillon_me;
    const totali = lista.reduce((s, x) => s + (x.cmimi_centa ?? 0), 0);
    const emratESherbimeve = lista.map((x) => {
      const s = sherbimet?.find((y) => y.id === x.sherbimi_id);
      return s?.emri || "—";
    });

    // Termini në pritje nuk paraqitet si i konfirmuar: Studio e konfirmon më vonë.
    const nePritje = termini.statusi === "ne_pritje";
    const studio = lokali?.emri ?? "Studio Burimi";
    subjekti = nePritje
      ? `Kërkesa për termin u dërgua: ${data(fillimi)} në ${ora(fillimi)}`
      : `Termini u konfirmua: ${data(fillimi)} në ${ora(fillimi)}`;
    rreshtat = [
      `Përshëndetje ${emri},`,
      "",
      nePritje
        ? `Kërkesa jote për termin te ${studio} u dërgua. Ende nuk është e konfirmuar: kur ${studio} ta pranojë, e sheh si të konfirmuar në aplikacion.`
        : `Termini yt te ${studio} është i konfirmuar.`,
      "",
      `Data: ${data(fillimi)}`,
      `Ora: ${ora(fillimi)}–${ora(lista[lista.length - 1].mbaron_me)}`,
      `Berberi: ${berberi?.emri ?? "—"}`,
      `Shërbimet: ${emratESherbimeve.join(", ")}`,
      `Totali: ${euro(totali)} (paguhet në Studio)`,
      "",
      `${lokali?.adresa ?? ""}, ${lokali?.qyteti ?? ""}${lokali?.telefoni ? ` · ${lokali.telefoni}` : ""}`,
      "",
      "Mund ta anulosh ose ndryshosh në aplikacion, te Terminet e mia.",
    ];

    // Berberi merr email për kërkesën e re, që ta konfirmojë. Me emrin e klientit.
    // Vetëm për termine të sapokrijuara, që thirrja të mos përdoret për t'i dërguar emaile pa fund.
    const iRi = Date.now() - new Date(termini.krijuar_me).getTime() < 15 * 60 * 1000;
    if (nePritje && iRi && termini.berberi_id) {
      // Berberi pa email: kërkesa shkon te pronari i parë që ka email.
      let marresi = termini.berberi_id as string;
      let emailIBerberit = await emailIPerdoruesit(db, marresi);
      if (!emailIBerberit) {
        const { data: pronaret } = await db
          .from("anetaret_e_lokalit")
          .select("profili_id")
          .eq("lokali_id", termini.lokali_id)
          .eq("roli", "pronar")
          .eq("aktiv", true)
          .order("krijuar_me");
        for (const p of pronaret ?? []) {
          emailIBerberit = await emailIPerdoruesit(db, p.profili_id);
          if (emailIBerberit) {
            marresi = p.profili_id;
            break;
          }
        }
      }
      const pertePronarin = marresi !== termini.berberi_id;
      const { data: pb } = await db.from("profilet").select("emri").eq("id", marresi).maybeSingle();
      const klienti = termini.emri_klientit || profili?.emri || "Një klient";
      if (emailIBerberit) {
        perBerberin = {
          email: emailIBerberit,
          subjekti: `Kërkesë e re për termin: ${data(fillimi)} në ${ora(fillimi)}`,
          rreshtat: [
            `Përshëndetje ${(pb?.emri ?? "").split(" ")[0]},`,
            "",
            pertePronarin
              ? `${klienti} dërgoi një kërkesë për termin te ${berberi?.emri ?? "një berber"}.`
              : `${klienti} dërgoi një kërkesë për termin te ti.`,
            "",
            `Data: ${data(fillimi)}`,
            `Ora: ${ora(fillimi)}–${ora(lista[lista.length - 1].mbaron_me)}`,
            `Shërbimet: ${lista
              .map((x) => {
                const s = sherbimet?.find((y) => y.id === x.sherbimi_id);
                return s?.emri || "—";
              })
              .join(", ")}`,
            ...(termini.telefoni_klientit ? [`Telefoni: ${termini.telefoni_klientit}`] : []),
            ...(termini.shenime ? [`Shënim: ${termini.shenime}`] : []),
            "",
            "Hap aplikacionin (Sot) për ta konfirmuar ose refuzuar. Klienti pret përgjigjen tënde.",
          ],
        };
      }
    }
  } else {
    const { data: porosia } = await db
      .from("porosite")
      .select("id, totali_centa, shenime, porosite_artikujt(emri, cmimi_centa, sasia)")
      .eq("id", id)
      .eq("klienti_id", user.id)
      .maybeSingle();
    if (!porosia) return pergjigju({ ok: false }, 404);
    if (!email) return pergjigju({ ok: true, derguar: false });
    const numri = `#${porosia.id.slice(0, 6).toUpperCase()}`;
    subjekti = `Porosia ${numri} u pranua`;
    const artikujt = (porosia.porosite_artikujt ?? []) as {
      emri: string;
      cmimi_centa: number;
      sasia: number;
    }[];
    rreshtat = [
      `Përshëndetje ${emri},`,
      "",
      `Porosia jote ${numri} te Studio Burimi u dërgua me sukses.`,
      "",
      ...artikujt.map(
        (a) =>
          `${a.sasia} × ${a.emri} — ${euro(a.cmimi_centa * a.sasia)}`,
      ),
      `Totali: ${euro(porosia.totali_centa)}`,
      "",
      "Merre dhe paguaje në Studio. Kur të jetë gati, e sheh te Porositë e mia.",
    ];
  }

  // Gmail direkt (GMAIL_APP_PASSWORD) ose një shërbim SMTP si Brevo (SMTP_HOST, SMTP_USER, SMTP_PASSWORD).
  const derguesi = Deno.env.get("GMAIL_USER");
  const serveri = Deno.env.get("SMTP_HOST") ?? "smtp.gmail.com";
  const porta = Number(Deno.env.get("SMTP_PORT") ?? "465");
  const llogariaSmtp = Deno.env.get("SMTP_USER") ?? derguesi;
  const fjalekalimi = Deno.env.get("SMTP_PASSWORD") ?? Deno.env.get("GMAIL_APP_PASSWORD");
  if (!derguesi || !llogariaSmtp || !fjalekalimi) {
    console.error("Mungojnë sekretet GMAIL_USER dhe GMAIL_APP_PASSWORD (ose SMTP_PASSWORD)");
    return pergjigju({ ok: false }, 500);
  }

  try {
    const transporti = nodemailer.createTransport({
      host: serveri,
      port: porta,
      secure: porta === 465,
      auth: { user: llogariaSmtp, pass: fjalekalimi },
    });
    if (email) {
      await transporti.sendMail({
        from: `"Studio Burimi" <${derguesi}>`,
        to: email,
        subject: subjekti,
        text: rreshtat.join("\n"),
      });
    }
    if (perBerberin && perBerberin.email !== email) {
      await transporti.sendMail({
        from: `"Studio Burimi" <${derguesi}>`,
        to: perBerberin.email,
        subject: perBerberin.subjekti,
        text: perBerberin.rreshtat.join("\n"),
      });
    }
  } catch (e) {
    console.error("SMTP", e instanceof Error ? e.message : e);
    return pergjigju({ ok: false }, 500);
  }
  return pergjigju({ ok: true, derguar: Boolean(email), berberi: Boolean(perBerberin) });
});

// Email-i i një përdoruesi tjetër (berberit): ai i rikuperimit, ose ai i llogarisë kur është i vërtetë.
// deno-lint-ignore no-explicit-any
async function emailIPerdoruesit(db: any, id: string): Promise<string | null> {
  const { data: rik } = await db.from("rikuperimi").select("email").eq("perdoruesi_id", id).maybeSingle();
  if (rik?.email) return rik.email;
  const { data } = await db.auth.admin.getUserById(id);
  const e = data?.user?.email as string | undefined | null;
  return e && !e.endsWith(DOMENI_I_TELEFONIT) ? e : null;
}
