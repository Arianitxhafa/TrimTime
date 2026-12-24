// Studio Burimi · Asistenti AI (Supabase Edge Function, Deno)
//
// Veprimet, të gjitha me Google Gemini (plani falas), përmes Interactions API:
//   Klienti
//   * "rezervo": "dua fade nesër pas 17:00 me Bujarin" → shërbimi, berberi, dita dhe intervali i orëve,
//     vetëm nga shërbimet dhe berberët e Studios që dërgon aplikacioni;
//   * "stili":   selfie → forma e fytyrës dhe 3 qethje që i shkojnë, secila e lidhur me një shërbim.
//   * "transkripto": regjistrim i shkurtër zëri (m4a) → teksti i kërkesës, që aplikacioni e përdor
//     pastaj si "Rezervo me fjalë" ose "Shto me fjalë".
//   Stafi (vetëm anëtarët e Studios)
//   * "stafi_termin": "Arben, 044 123 456, nesër në 3 fade te Bujari" → formulari i terminit i plotësuar;
//   * "brifingu":     terminet e ditës (pa emra klientësh) → përmbledhja, kujdeset dhe sugjerimet;
//   * "pergjigje":    një vlerësim i klientit → përgjigje e sjellshme e pronarit (vetëm pronari).
// Çelësi GEMINI_API_KEY (falas, nga Google AI Studio) ruhet si secret i Supabase, kurrë në aplikacion.
// Funksioni thirret vetëm nga përdorues të kyçur (JWT) dhe çdo përdorues ka një kufi ditor
// (rrit_perdorimin_e_asistentit). Kur AI dështon, aplikacioni kthehet te puna me dorë (dhe te
// lexuesi falas në telefon për "Rezervo me fjalë").

import { createClient } from "npm:@supabase/supabase-js@2.49.4";

// Gemini 3.5 Flash-Lite: falas në planin falas, i shpejtë, kupton tekst dhe foto.
const MODELI = "gemini-3.5-flash-lite";
const API = "https://generativelanguage.googleapis.com/v1beta/interactions";
const REVIZIONI_I_API = "2026-05-20";
const KUFIRI_DITOR = 60;
const KUFIRI_DITOR_STAFI = 80;
const FOTO_MAX_BAJT = 5 * 1024 * 1024;
// Zëri: deri në rreth 30 sekonda m4a, shumë nën kufirin e Gemini.
const AUDIO_MAX_BAJT = 4 * 1024 * 1024;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function pergjigje(trupi: unknown, statusi = 200): Response {
  return new Response(JSON.stringify(trupi), {
    status: statusi,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

type Zgjedhje = { id: string; emri: string };

// Lista që dërgon aplikacioni: vetëm id dhe emra, të kufizuar.
function lexoListen(v: unknown): Zgjedhje[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is { id: unknown; emri: unknown } => typeof x === "object" && x !== null)
    .map((x) => ({ id: String(x.id ?? "").slice(0, 64), emri: String(x.emri ?? "").slice(0, 80) }))
    .filter((x) => /^[0-9a-f-]{36}$/i.test(x.id) && x.emri)
    .slice(0, 40);
}

function gjuha(kodi: unknown): string {
  return kodi === "en" ? "English" : "Albanian (shqip, as spoken in Kosovo)";
}

const skemaERezervimit = (sherbimet: Zgjedhje[], berberet: Zgjedhje[]) => ({
  type: "object",
  properties: {
    e_qarte: { type: "boolean" },
    sherbimi_id: { type: "string", enum: [...sherbimet.map((s) => s.id), "asnje"] },
    berberi_id: { type: "string", enum: [...berberet.map((b) => b.id), "kushdo"] },
    data: { type: "string" },
    ora_nga: { type: "string" },
    ora_deri: { type: "string" },
    kuptova: { type: "string" },
  },
  required: ["e_qarte", "sherbimi_id", "berberi_id", "data", "ora_nga", "ora_deri", "kuptova"],
});

const skemaEStilit = (sherbimet: Zgjedhje[]) => ({
  type: "object",
  properties: {
    eshte_fytyre: { type: "boolean" },
    forma_e_fytyres: { type: "string" },
    pershkrimi: { type: "string" },
    stilet: {
      type: "array",
      items: {
        type: "object",
        properties: {
          emri: { type: "string" },
          pse: { type: "string" },
          sherbimi_id: { type: "string", enum: [...sherbimet.map((s) => s.id), "asnje"] },
          si_ta_kerkosh: { type: "string" },
        },
        required: ["emri", "pse", "sherbimi_id", "si_ta_kerkosh"],
      },
    },
  },
  required: ["eshte_fytyre", "forma_e_fytyres", "pershkrimi", "stilet"],
});

const listaETekstit = (l: Zgjedhje[]) => l.map((x) => `- ${x.id}: ${x.emri}`).join("\n");

const skemaETerminitTeStafit = (sherbimet: Zgjedhje[], berberet: Zgjedhje[]) => ({
  type: "object",
  properties: {
    e_qarte: { type: "boolean" },
    emri_klientit: { type: "string" },
    telefoni: { type: "string" },
    sherbimi_id: { type: "string", enum: [...sherbimet.map((s) => s.id), "asnje"] },
    berberi_id: { type: "string", enum: [...berberet.map((b) => b.id), "kushdo"] },
    data: { type: "string" },
    ora: { type: "string" },
    shenime: { type: "string" },
    kuptova: { type: "string" },
  },
  required: ["e_qarte", "emri_klientit", "telefoni", "sherbimi_id", "berberi_id", "data", "ora", "shenime", "kuptova"],
});

const SKEMA_BRIFINGU = {
  type: "object",
  properties: {
    permbledhja: { type: "string" },
    kujdes: { type: "array", items: { type: "string" } },
    sugjerimet: { type: "array", items: { type: "string" } },
  },
  required: ["permbledhja", "kujdes", "sugjerimet"],
};

const SKEMA_TRANSKRIPTIMIT = {
  type: "object",
  // "u_fol" vjen e para: modeli vendos nëse dëgjoi të folur para se të shkruajë tekstin.
  properties: { u_fol: { type: "boolean" }, teksti: { type: "string" } },
  required: ["u_fol", "teksti"],
};

// Si flasin klientët në Mitrovicë: shprehjet e dialektit dhe çka duan të thonë. Përdoret kur teksti
// kthehet në termin, qoftë i shkruar apo i dalë nga zëri. Shtohen këtu shprehjet që AI-ja i ngatërron.
const FJALORI = `How people in Mitrovica speak and write (Kosovo Gheg, often without ë/ç and with dropped vowels):
Days: "sot"/"sonte" = today ("sonte" = this evening), "neser"/"nesër" = tomorrow, "pasneser" = the day after tomorrow, "t'hanen"/"te henen" = Monday, "t'marten" = Tuesday, "t'merkuren" = Wednesday, "t'enjten"/"t'ejten" = Thursday, "t'premten"/"t'premtën" = Friday, "t'shtunen"/"t'shtunën" = Saturday, "t'dielen" = Sunday (closed). A weekday means the next such day; "javen tjeter"/"java tjeter" adds a week.
Parts of the day: "nadje"/"n'nadje"/"mengjes" = morning, "n'mjesdite"/"dreke" = around noon, "masdite"/"mbasdite"/"pasdite" = afternoon, "mramje"/"n'mramje"/"mbramje" = evening, "mas"/"mbas"/"pas" = after, "para" = before, "rreth"/"diku ka"/"nja" = around.
Clock: "n'tre"/"ne 3" = 15:00, "n'pes" = 17:00, "n'dhet" = 10:00, "tre e gjys"/"3 e gjys" = 15:30, "pes e qerek"/"5 e cerek" = 17:15, "gjasht pa qerek"/"6 pa cerek" = 17:45, "pes pa dhet" = 16:50, "sa ma heret" = the earliest time, "sa ma von" = the latest time.
Services: "qethje"/"me u qeth"/"me i shkurtu floket"/"prerje"/"fade"/"fejd"/"skin fade"/"me tranzicion" = the haircut service (if there is a separate fade service in the list, use it for fade); "mjeker"/"mjekerr"/"mjekrra"/"me rregullu mjekrren"/"rroje" = the beard service; "me i ngjy floket"/"ngjyre" = hair colouring, but "me ngjy mjekrren" = beard colouring; "me i la floket"/"larje" = washing; "avull"/"pastrim fytyre" = facial cleaning with steam; "fenirim"/"me fen"/"me i tha floket" = blow-dry; "frizure"/"me stilu" = styling.
If several services are asked for, choose the main one (haircut before beard, beard before the rest).
Barbers' names take endings: "Bujari/Bujarin/Bujarit", "Burimi/Burimin/Burimit", "Behari/Beharin/Beharit"; "te Bujari", "me Bujarin", "ke Bujari" all name the barber. "Studio Burimi"/"te Studio" is the shop, not the barber Burim.`;

// Shembuj me përgjigjen e saktë: modeli i ndjek më mirë se rregullat e përgjithshme.
const SHEMBUJT_REZERVO = `Examples (the current time is Wednesday 10:00):
"a ka vend neser mas pesve te Bujari me u qeth" -> haircut service, Bujar, Thursday, 17:00-19:30
"du fejd t'premten n'nadje" -> haircut or fade service, kushdo, Friday, 09:00-12:00
"mjekrren sonte sa ma heret" -> beard service, kushdo, today, 17:00-19:30
"t'shtunen n'tre e gjys ke Behari" -> asnje, Behar, Saturday, 15:30-16:30`;

const SHEMBUJT_STAFI = `Examples (the current time is Wednesday 10:00):
"shtoje Arbenin neser n'tre me u qeth te Bujari" -> emri_klientit "Arben", haircut service, Bujar, Thursday, 15:00
"Driloni zero kater kater njiqin e njizet e tre kater pes gjasht, mjeker t'premten gjasht pa qerek" -> emri_klientit "Drilon", telefoni "044 123 456", beard service, kushdo, Friday, 17:45
Write emri_klientit in its base form: "Arbenin"/"Arbeni" = "Arben", "Dritonit" = "Driton".`;

// Fjalët që mund të dëgjohen: shërbimet e Studios, që emrat të shkruhen saktë.
const SISTEMI_TRANSKRIPTO = (g: string, sherbimet: string[]) =>
  `You transcribe a short voice message for the Studio Burimi barbershop app (Mitrovica, Kosovo).
The speaker asks to book a haircut or, for staff, dictates an appointment. They usually speak Albanian (Kosovo dialect), sometimes English.
Write exactly what was said, in the language spoken, with normal punctuation and numbers and times as digits.
Albanian here is Kosovo Gheg: vowels are shortened ("n'tre", "t'premten", "me u qeth", "mas pesve", "mramje", "nadje"). Keep the speaker's words, but spell them in readable Albanian: "neser n'tre" -> "nesër në 3", "tre e gjys" -> "3 e gjysmë", "pes pa qerek" -> "5 pa çerek", "fejd" -> "fade", "mjekerr" -> "mjekërr". Never turn a word into a different day, hour, name or service.
Phone numbers are Kosovo numbers read digit by digit or in groups ("zero kater kater" = 044, also 043, 045, 046, 048, 049, +383); write them as digits.
Names and words you may hear, only when they are really spoken: Studio Burimi, the barbers Burim, Bujar and Behar (also Bujari, Bujarin, te Behari, me Burimin), qethje, fade, mjekërr${sherbimet.length ? `, ${sherbimet.join(", ")}` : ""}.
Do not answer the request, do not translate and do not add anything.
The recording is often silent or has only background noise. First decide u_fol: true only if you clearly hear a person speaking words. If not, return u_fol false and teksti "". Never guess or invent a sentence, and never return words from the list above because they are likely. If a single word is unclear, write what it sounds like instead of guessing another meaning. The app language is ${g}.`;

const SKEMA_PERGJIGJES = {
  type: "object",
  properties: { pergjigjja: { type: "string" } },
  required: ["pergjigjja"],
};

const SISTEMI_STAFI_TERMIN = (g: string, sherbimet: Zgjedhje[], berberet: Zgjedhje[]) =>
  `You help the staff of Studio Burimi, a men's barbershop in Mitrovica, Kosovo, add an appointment that a client asked for by phone or in person.
The staff member types or dictates one short note. Extract the booking.
Services (id: name):
${listaETekstit(sherbimet)}
Barbers (id: name):
${listaETekstit(berberet)}
emri_klientit: the client's name as written ("" if none). telefoni: the phone number exactly as written ("" if none).
sherbimi_id: the best matching service ("asnje" if none is named). berberi_id: the barber named ("kushdo" if none or no match; "unë"/"mua" cannot be resolved, use "kushdo").
Resolve relative dates and times against the current date and time you are given, in Kosovo time. data is YYYY-MM-DD; ora is HH:MM (24h) or "" if no time is given. A bare hour from 1 to 7 means the afternoon (3 = 15:00). The studio is open Monday-Saturday 09:00-19:30.
${FJALORI}
${SHEMBUJT_STAFI}
shenime: any extra request in the note, in ${g} ("" if none).
If the note is not an appointment at all, set e_qarte to false.
kuptova is one short phrase in ${g} that restates the booking (for example "Arben, fade, nesër 15:00, te Bujari").`;

const SISTEMI_BRIFINGU = (g: string) =>
  `You are the assistant of the staff of Studio Burimi, a men's barbershop in Mitrovica, Kosovo (open Monday-Saturday 09:00-19:30).
You get the appointments of one day: time, service, minutes, barber, status, and whether the client is new, a regular or has missed visits before. Clients are anonymous.
Write a short briefing for the barbers, in ${g}:
- permbledhja: 1-2 sentences: how full the day is, the busiest stretch and the expected revenue when prices are given.
- kujdes: up to 3 short points that need attention today (bookings still waiting for confirmation, clients who missed visits before, back-to-back stretches, a barber with nothing booked).
- sugjerimet: up to 3 short, practical actions (for example which free hours to fill and how, or a reminder to call a client).
Use only the data given; never invent numbers or clients. Keep every point under 20 words. If there are no appointments, say so plainly and suggest how to fill the day.`;

const SISTEMI_PERGJIGJE = (g: string) =>
  `You write the owner's public reply to a client's review of Studio Burimi, a men's barbershop in Mitrovica, Kosovo.
Write 1-3 short sentences in ${g}, warm and professional, in the owner's voice. Thank the client; for a low rating, apologise without excuses and invite them back to make it right. Do not promise discounts or anything the owner has not offered. Do not repeat the client's name. No emoji, no hashtags.`;

const SISTEMI_REZERVO = (g: string, sherbimet: Zgjedhje[], berberet: Zgjedhje[]) =>
  `You turn a short booking request for Studio Burimi, a men's barbershop in Mitrovica, Kosovo, into booking parameters.
Services (id: name):
${listaETekstit(sherbimet)}
Barbers (id: name):
${listaETekstit(berberet)}
Pick the single service that best matches the request ("asnje" if none is named) and the barber named in the request ("kushdo" if none is named or the name does not match).
Resolve relative dates ("sot", "nesër", "të shtunën", "today", "tomorrow", "Saturday") against the current date and time you are given, in Kosovo time. Use dates in YYYY-MM-DD and times in HH:MM (24h). The studio is open Monday-Saturday 09:00-19:30 and closed on Sunday.
Time window: "pas 17:00" means 17:00-19:30, "para 12" means 09:00-12:00, "në mëngjes" 09:00-12:00, "pasdite" 12:00-17:00, "në mbrëmje" 17:00-19:30, no time means 09:00-19:30. A bare hour from 1 to 7 means the afternoon (5 = 17:00). One exact hour ("në 3") means a window of one hour from it (15:00-16:00). If the day is today, never start before the current time.
${FJALORI}
${SHEMBUJT_REZERVO}
If the request is not about booking at this barbershop at all, set e_qarte to false.
kuptova is one short phrase in ${g} that restates what you understood (for example "Fade, nesër pas 17:00, me Bujarin").`;

const SISTEMI_STILI = (g: string, sherbimet: Zgjedhje[]) =>
  `You are the style advisor inside the Studio Burimi app, a men's barbershop in Mitrovica, Kosovo.
The user sends a photo of their face. Look at face shape, hairline, hair type and current length, and recommend exactly 3 men's haircuts that would suit them and that this barbershop can do.
Studio services (id: name):
${listaETekstit(sherbimet)}
For each haircut give: its common name (keep well-known English names like "Skin Fade" or "Textured Crop"), one sentence on why it suits this face, the id of the studio service to book for it ("asnje" if none fits), and one short sentence the user can say to the barber.
Be kind and specific; never comment on attractiveness, weight, age or ethnicity. If the photo does not clearly show a face, set eshte_fytyre to false and return an empty list.
Write every text field in ${g}.`;

// Pjesët e kërkesës: tekst, ose foto JPEG në base64.
type Pjesa =
  | { type: "text"; text: string }
  | { type: "image"; data: string; mime_type: "image/jpeg" }
  | { type: "audio"; data: string; mime_type: "audio/m4a" };

// Gabim nga Gemini me kodin për aplikacionin: "i_zene" (limiti), "pa_konfigurim" (çelësi), "ai".
class GabimIAI extends Error {
  constructor(public kodi: "i_zene" | "pa_konfigurim" | "ai") {
    super(kodi);
  }
}

// Gemini me përgjigje JSON sipas skemës. Kthen null kur modeli nuk jep përgjigje të plotë
// (bllokim sigurie, dështim ose përgjigje e paplotë).
async function pyetAI(
  celesi: string,
  sistemi: string,
  pjeset: Pjesa[],
  skema: Record<string, unknown>,
): Promise<unknown | null> {
  const kerko = () =>
    fetch(API, {
      method: "POST",
      headers: {
        "x-goog-api-key": celesi,
        "Content-Type": "application/json",
        "Api-Revision": REVIZIONI_I_API,
      },
      body: JSON.stringify({
        model: MODELI,
        system_instruction: sistemi,
        input: pjeset,
        response_format: { type: "text", mime_type: "application/json", schema: skema },
      }),
    });
  let pergjigja = await kerko();
  // 500/503: Gemini është i mbingarkuar për pak çaste, ndaj provohet edhe një herë para se të dështojë.
  if (pergjigja.status === 500 || pergjigja.status === 503) {
    console.warn("Gemini", pergjigja.status, "provohet sërish");
    await pergjigja.body?.cancel();
    await new Promise((vazhdo) => setTimeout(vazhdo, 1500));
    pergjigja = await kerko();
  }
  if (pergjigja.status === 429 || pergjigja.status === 503) throw new GabimIAI("i_zene");
  if (pergjigja.status === 401 || pergjigja.status === 403) throw new GabimIAI("pa_konfigurim");
  if (!pergjigja.ok) {
    console.error("Gemini", pergjigja.status, (await pergjigja.text()).slice(0, 300));
    throw new GabimIAI("ai");
  }
  const trupi = (await pergjigja.json()) as {
    status?: string;
    steps?: { type?: string; content?: { type?: string; text?: string }[] }[];
  };
  if (trupi.status !== "completed") return null;
  const teksti = (trupi.steps ?? [])
    .filter((h) => h.type === "model_output")
    .flatMap((h) => h.content ?? [])
    .filter((c) => c.type === "text" && typeof c.text === "string")
    .map((c) => c.text)
    .join("");
  if (!teksti) return null;
  return JSON.parse(teksti);
}

function tani(): { data: string; ora: string; dita: string } {
  const z = "Europe/Belgrade";
  const d = new Date();
  const data = new Intl.DateTimeFormat("en-CA", { timeZone: z }).format(d);
  const ora = new Intl.DateTimeFormat("en-GB", { timeZone: z, hour: "2-digit", minute: "2-digit", hour12: false }).format(d);
  const dita = new Intl.DateTimeFormat("en-GB", { timeZone: z, weekday: "long" }).format(d);
  return { data, ora, dita };
}

const ORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATA = /^\d{4}-\d{2}-\d{2}$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return pergjigje({ gabim: "metoda" }, 405);

  const autorizimi = req.headers.get("Authorization");
  if (!autorizimi) return pergjigje({ gabim: "pa_llogari" }, 401);

  const celesi = Deno.env.get("GEMINI_API_KEY");
  if (!celesi) return pergjigje({ gabim: "pa_konfigurim" }, 503);

  // Klienti i Supabase me JWT-në e përdoruesit: kufiri ditor numërohet për atë përdorues.
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
    global: { headers: { Authorization: autorizimi } },
  });

  let trupi: Record<string, unknown>;
  try {
    trupi = await req.json();
  } catch {
    return pergjigje({ gabim: "kerkese" }, 400);
  }

  const g = gjuha(trupi.gjuha);
  const sherbimet = lexoListen(trupi.sherbimet);
  const berberet = lexoListen(trupi.berberet);
  const lokaliId = typeof trupi.lokali_id === "string" && /^[0-9a-f-]{36}$/i.test(trupi.lokali_id) ? trupi.lokali_id : null;
  const perStafin = ["stafi_termin", "brifingu", "pergjigje"].includes(String(trupi.veprimi));
  const eshteTranskriptim = trupi.veprimi === "transkripto";
  if (!perStafin && !eshteTranskriptim && sherbimet.length === 0) return pergjigje({ gabim: "kerkese" }, 400);

  // Veprimet e stafit: vetëm anëtarët e Studios (përgjigjja e vlerësimit vetëm pronari).
  if (perStafin) {
    if (!lokaliId) return pergjigje({ gabim: "kerkese" }, 400);
    const funksioni = trupi.veprimi === "pergjigje" ? "eshte_pronar" : "eshte_anetar";
    const { data: lejohet } = await supabase.rpc(funksioni, { p_lokali_id: lokaliId });
    if (lejohet !== true) return pergjigje({ gabim: "pa_llogari" }, 403);
  }

  // Kufiri ditor: stafi e përdor gjatë gjithë ditës, ndaj ka më shumë thirrje.
  const { data: brendaKufirit, error: gabimiKufirit } = await supabase.rpc("rrit_perdorimin_e_asistentit", {
    p_kufiri: perStafin ? KUFIRI_DITOR_STAFI : KUFIRI_DITOR,
  });
  if (gabimiKufirit) return pergjigje({ gabim: "pa_llogari" }, 401);
  if (!brendaKufirit) return pergjigje({ gabim: "kufiri" }, 429);

  try {
    if (eshteTranskriptim) {
      const audio = typeof trupi.audio === "string" ? trupi.audio : "";
      if (!audio || audio.length * 0.75 > AUDIO_MAX_BAJT) return pergjigje({ gabim: "zeri" }, 400);
      // Emrat e shërbimeve i ndihmojnë AI-së t'i shkruajë saktë; pa to transkriptimi vazhdon njësoj.
      const { data: emrat } = await supabase.from("sherbimet").select("emri").eq("aktiv", true).limit(40);
      const emratESherbimeve = (emrat ?? []).map((x) => String(x.emri).slice(0, 60));
      const r = (await pyetAI(
        celesi,
        SISTEMI_TRANSKRIPTO(g, emratESherbimeve),
        [
          { type: "audio", data: audio, mime_type: "audio/m4a" },
          { type: "text", text: "Transcribe this voice message." },
        ],
        SKEMA_TRANSKRIPTIMIT,
      )) as { u_fol?: boolean; teksti?: string } | null;
      const teksti = r?.u_fol !== false && typeof r?.teksti === "string" ? r.teksti.trim().slice(0, 400) : "";
      if (!teksti) return pergjigje({ gabim: "zeri_bosh" }, 422);
      return pergjigje({ teksti });
    }

    if (trupi.veprimi === "stili") {
      const foto = typeof trupi.foto === "string" ? trupi.foto : "";
      if (!foto || foto.length * 0.75 > FOTO_MAX_BAJT) return pergjigje({ gabim: "foto" }, 400);
      const rezultati = (await pyetAI(
        celesi,
        SISTEMI_STILI(g, sherbimet),
        [
          { type: "image", data: foto, mime_type: "image/jpeg" },
          { type: "text", text: "Which haircuts would suit me?" },
        ],
        skemaEStilit(sherbimet),
      )) as { stilet?: { sherbimi_id?: string }[] } | null;
      if (!rezultati) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje(rezultati);
    }

    if (trupi.veprimi === "rezervo") {
      const teksti = typeof trupi.teksti === "string" ? trupi.teksti.trim().slice(0, 300) : "";
      if (!teksti) return pergjigje({ gabim: "kerkese" }, 400);
      const t = tani();
      const rezultati = (await pyetAI(
        celesi,
        SISTEMI_REZERVO(g, sherbimet, berberet),
        [{ type: "text", text: `Now in Kosovo: ${t.dita} ${t.data} ${t.ora}.\nRequest: ${teksti}` }],
        skemaERezervimit(sherbimet, berberet),
      )) as Record<string, unknown> | null;
      if (!rezultati) return pergjigje({ gabim: "refuzim" }, 422);
      // Vlerat që shkojnë te SQL kontrollohen këtu, pavarësisht skemës.
      const data = typeof rezultati.data === "string" && DATA.test(rezultati.data) ? rezultati.data : t.data;
      const oraNga = typeof rezultati.ora_nga === "string" && ORA.test(rezultati.ora_nga) ? rezultati.ora_nga : "09:00";
      const oraDeri = typeof rezultati.ora_deri === "string" && ORA.test(rezultati.ora_deri) ? rezultati.ora_deri : "19:30";
      const sherbimiId = sherbimet.some((s) => s.id === rezultati.sherbimi_id) ? rezultati.sherbimi_id : "asnje";
      const berberiId = berberet.some((b) => b.id === rezultati.berberi_id) ? rezultati.berberi_id : "kushdo";
      return pergjigje({
        ...rezultati,
        data,
        ora_nga: oraNga,
        ora_deri: oraDeri,
        sherbimi_id: sherbimiId,
        berberi_id: berberiId,
      });
    }

    if (trupi.veprimi === "stafi_termin") {
      const teksti = typeof trupi.teksti === "string" ? trupi.teksti.trim().slice(0, 400) : "";
      if (!teksti || sherbimet.length === 0) return pergjigje({ gabim: "kerkese" }, 400);
      const t = tani();
      const r = (await pyetAI(
        celesi,
        SISTEMI_STAFI_TERMIN(g, sherbimet, berberet),
        [{ type: "text", text: `Now in Kosovo: ${t.dita} ${t.data} ${t.ora}.\nNote: ${teksti}` }],
        skemaETerminitTeStafit(sherbimet, berberet),
      )) as Record<string, unknown> | null;
      if (!r) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje({
        e_qarte: r.e_qarte === true,
        emri_klientit: String(r.emri_klientit ?? "").slice(0, 80),
        telefoni: String(r.telefoni ?? "").replace(/[^\d+ ]/g, "").slice(0, 20),
        sherbimi_id: sherbimet.some((x) => x.id === r.sherbimi_id) ? r.sherbimi_id : "asnje",
        berberi_id: berberet.some((x) => x.id === r.berberi_id) ? r.berberi_id : "kushdo",
        data: typeof r.data === "string" && DATA.test(r.data) ? r.data : t.data,
        ora: typeof r.ora === "string" && ORA.test(r.ora) ? r.ora : "",
        shenime: String(r.shenime ?? "").slice(0, 300),
        kuptova: String(r.kuptova ?? "").slice(0, 160),
      });
    }

    if (trupi.veprimi === "brifingu") {
      // Terminet vijnë pa emra: ora, shërbimi, minutat, berberi, statusi, çmimi dhe lloji i klientit.
      const terminet = Array.isArray(trupi.terminet) ? trupi.terminet.slice(0, 80) : [];
      const data = typeof trupi.data === "string" && DATA.test(trupi.data) ? trupi.data : tani().data;
      const rreshtat = terminet
        .map((x: Record<string, unknown>) =>
          [x.ora, x.sherbimi, `${x.minuta} min`, x.berberi, x.statusi, x.cmimi, x.klienti].map((v) => String(v ?? "").slice(0, 40)).join(" | "),
        )
        .join("\n");
      const berberetEDites = berberet.map((b) => b.emri).join(", ");
      const r = await pyetAI(
        celesi,
        SISTEMI_BRIFINGU(g),
        [
          {
            type: "text",
            text: `Day: ${data}. Barbers working: ${berberetEDites || "unknown"}.\nAppointments (time | service | minutes | barber | status | price | client):\n${rreshtat || "(none)"}`,
          },
        ],
        SKEMA_BRIFINGU,
      );
      if (!r) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje(r);
    }

    if (trupi.veprimi === "pergjigje") {
      const yjet = Math.min(5, Math.max(1, Number(trupi.yjet) || 5));
      const komenti = typeof trupi.komenti === "string" ? trupi.komenti.trim().slice(0, 1000) : "";
      const sherbimi = typeof trupi.sherbimi === "string" ? trupi.sherbimi.slice(0, 80) : "";
      const r = await pyetAI(
        celesi,
        SISTEMI_PERGJIGJE(g),
        [{ type: "text", text: `Rating: ${yjet}/5. Service: ${sherbimi || "-"}.\nReview: ${komenti || "(no comment)"}` }],
        SKEMA_PERGJIGJES,
      );
      if (!r) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje(r);
    }

    return pergjigje({ gabim: "veprimi" }, 400);
  } catch (e) {
    if (e instanceof GabimIAI && e.kodi === "i_zene") return pergjigje({ gabim: "i_zene" }, 503);
    if (e instanceof GabimIAI && e.kodi === "pa_konfigurim") return pergjigje({ gabim: "pa_konfigurim" }, 503);
    if (e instanceof GabimIAI) return pergjigje({ gabim: "ai" }, 502);
    if (e instanceof SyntaxError) return pergjigje({ gabim: "ai" }, 502);
    throw e;
  }
});
