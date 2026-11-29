// Studio Burimi · Asistenti AI (Supabase Edge Function, Deno)
//
// Veprimet, të gjitha me Claude:
//   Klienti
//   * "rezervo": "dua fade nesër pas 17:00 me Bujarin" → shërbimi, berberi, dita dhe intervali i orëve,
//     vetëm nga shërbimet dhe berberët e Studios që dërgon aplikacioni;
//   * "stili":   selfie → forma e fytyrës dhe 3 qethje që i shkojnë, secila e lidhur me një shërbim.
//   Stafi (vetëm anëtarët e Studios)
//   * "stafi_termin": "Arben, 044 123 456, nesër në 3 fade te Bujari" → formulari i terminit i plotësuar;
//   * "brifingu":     terminet e ditës (pa emra klientësh) → përmbledhja, kujdeset dhe sugjerimet;
//   * "pergjigje":    një vlerësim i klientit → përgjigje e sjellshme e pronarit (vetëm pronari).
// Çelësi ANTHROPIC_API_KEY ruhet si secret i Supabase, kurrë në aplikacion. Funksioni thirret vetëm
// nga përdorues të kyçur (JWT) dhe çdo përdorues ka një kufi ditor (rrit_perdorimin_e_asistentit).
// Kur Claude dështon, aplikacioni kthehet te rezervimi me dorë (dhe te lexuesi falas në telefon).

import Anthropic from "npm:@anthropic-ai/sdk@1.8.0";
import { createClient } from "npm:@supabase/supabase-js@2.49.4";

const MODELI = "claude-opus-5-5";
const KUFIRI_DITOR = 20;
const KUFIRI_DITOR_STAFI = 80;
const FOTO_MAX_BAJT = 5 * 1024 * 1024;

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
  additionalProperties: false,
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
        additionalProperties: false,
      },
    },
  },
  required: ["eshte_fytyre", "forma_e_fytyres", "pershkrimi", "stilet"],
  additionalProperties: false,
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
  additionalProperties: false,
});

const SKEMA_BRIFINGU = {
  type: "object",
  properties: {
    permbledhja: { type: "string" },
    kujdes: { type: "array", items: { type: "string" } },
    sugjerimet: { type: "array", items: { type: "string" } },
  },
  required: ["permbledhja", "kujdes", "sugjerimet"],
  additionalProperties: false,
};

const SKEMA_PERGJIGJES = {
  type: "object",
  properties: { pergjigjja: { type: "string" } },
  required: ["pergjigjja"],
  additionalProperties: false,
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
Time window: "pas 17:00" means 17:00-19:30, "para 12" means 09:00-12:00, "në mëngjes" 09:00-12:00, "pasdite" 12:00-17:00, "në mbrëmje" 17:00-19:30, no time means 09:00-19:30. If the day is today, never start before the current time.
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

// Claude me përgjigje JSON sipas skemës. Nëse modeli refuzon, fallback-u i serverit e provon me një
// model tjetër; nëse refuzon i gjithë zinxhiri, kthehet null.
async function pyetClaude(
  anthropic: Anthropic,
  sistemi: string,
  permbajtja: Anthropic.Beta.BetaContentBlockParam[],
  skema: Record<string, unknown>,
  effort: "low" | "medium",
): Promise<unknown | null> {
  const pergjigja = await anthropic.beta.messages.create({
    model: MODELI,
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: sistemi,
    output_config: { effort, format: { type: "json_schema", schema: skema } },
    messages: [{ role: "user", content: permbajtja }],
  });
  if (pergjigja.stop_reason === "refusal") return null;
  const teksti = pergjigja.content.find((b) => b.type === "text");
  if (!teksti || teksti.type !== "text") return null;
  return JSON.parse(teksti.text);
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

  const celesi = Deno.env.get("ANTHROPIC_API_KEY");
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

  const anthropic = new Anthropic({ apiKey: celesi });
  const g = gjuha(trupi.gjuha);
  const sherbimet = lexoListen(trupi.sherbimet);
  const berberet = lexoListen(trupi.berberet);
  const lokaliId = typeof trupi.lokali_id === "string" && /^[0-9a-f-]{36}$/i.test(trupi.lokali_id) ? trupi.lokali_id : null;
  const perStafin = ["stafi_termin", "brifingu", "pergjigje"].includes(String(trupi.veprimi));
  if (!perStafin && sherbimet.length === 0) return pergjigje({ gabim: "kerkese" }, 400);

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
    if (trupi.veprimi === "stili") {
      const foto = typeof trupi.foto === "string" ? trupi.foto : "";
      if (!foto || foto.length * 0.75 > FOTO_MAX_BAJT) return pergjigje({ gabim: "foto" }, 400);
      const rezultati = (await pyetClaude(
        anthropic,
        SISTEMI_STILI(g, sherbimet),
        [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: foto } },
          { type: "text", text: "Which haircuts would suit me?" },
        ],
        skemaEStilit(sherbimet),
        "medium",
      )) as { stilet?: { sherbimi_id?: string }[] } | null;
      if (!rezultati) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje(rezultati);
    }

    if (trupi.veprimi === "rezervo") {
      const teksti = typeof trupi.teksti === "string" ? trupi.teksti.trim().slice(0, 300) : "";
      if (!teksti) return pergjigje({ gabim: "kerkese" }, 400);
      const t = tani();
      const rezultati = (await pyetClaude(
        anthropic,
        SISTEMI_REZERVO(g, sherbimet, berberet),
        [{ type: "text", text: `Now in Kosovo: ${t.dita} ${t.data} ${t.ora}.\nRequest: ${teksti}` }],
        skemaERezervimit(sherbimet, berberet),
        "low",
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
      const r = (await pyetClaude(
        anthropic,
        SISTEMI_STAFI_TERMIN(g, sherbimet, berberet),
        [{ type: "text", text: `Now in Kosovo: ${t.dita} ${t.data} ${t.ora}.\nNote: ${teksti}` }],
        skemaETerminitTeStafit(sherbimet, berberet),
        "low",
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
      const r = await pyetClaude(
        anthropic,
        SISTEMI_BRIFINGU(g),
        [
          {
            type: "text",
            text: `Day: ${data}. Barbers working: ${berberetEDites || "unknown"}.\nAppointments (time | service | minutes | barber | status | price | client):\n${rreshtat || "(none)"}`,
          },
        ],
        SKEMA_BRIFINGU,
        "low",
      );
      if (!r) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje(r);
    }

    if (trupi.veprimi === "pergjigje") {
      const yjet = Math.min(5, Math.max(1, Number(trupi.yjet) || 5));
      const komenti = typeof trupi.komenti === "string" ? trupi.komenti.trim().slice(0, 1000) : "";
      const sherbimi = typeof trupi.sherbimi === "string" ? trupi.sherbimi.slice(0, 80) : "";
      const r = await pyetClaude(
        anthropic,
        SISTEMI_PERGJIGJE(g),
        [{ type: "text", text: `Rating: ${yjet}/5. Service: ${sherbimi || "-"}.\nReview: ${komenti || "(no comment)"}` }],
        SKEMA_PERGJIGJES,
        "low",
      );
      if (!r) return pergjigje({ gabim: "refuzim" }, 422);
      return pergjigje(r);
    }

    return pergjigje({ gabim: "veprimi" }, 400);
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return pergjigje({ gabim: "i_zene" }, 503);
    if (e instanceof Anthropic.AuthenticationError) return pergjigje({ gabim: "pa_konfigurim" }, 503);
    if (e instanceof Anthropic.APIError) return pergjigje({ gabim: "claude" }, 502);
    if (e instanceof SyntaxError) return pergjigje({ gabim: "claude" }, 502);
    throw e;
  }
});
