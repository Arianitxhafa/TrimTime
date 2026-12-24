# 💈 Studio Burimi

**Aplikacioni mobil i Studio Burimit, berberi në Mitrovicë (Rruga Skënderbeu).** Klienti rezervon terminin te berberi që do, porosit produkte dhe vlerëson vizitën. Stafi menaxhon terminet, klientët, produktet, porositë dhe analitikën.

Projekt i lëndës **Zhvillimi i aplikacioneve mobile** (Universiteti "Isa Boletini" Mitrovicë, 2026/27), rruga *për biznesin*: aplikacioni ndërtohet për një lokal të vërtetë dhe e përdorin klientët e tij.

> Repository dhe slug-u Expo quhen ende `TrimTime`: deri më 26.11.2026 aplikacioni ishte katalog i të gjitha berberive në Kosovë.

---

## Çka bën

### Klienti

- **Hyrja me email + fjalëkalim.** Llogaria e re është aktive menjëherë. Në email vijnë konfirmimet dhe kodi 6-shifror kur harrohet fjalëkalimi.
- **Ballina:** termini i radhës, rezervimi, Studio, kontaktet (telefoni, Instagram, rruga) dhe karta **“Si ishte qethja?”** pas vizitës.
- **Rezervimi sipas berberit:** berberi → një ose disa shërbime → kalendari i muajit dhe orët me status (e lirë, në pritje, e rezervuar) → konfirmimi. Çmimi, kohëzgjatja dhe zbritjet llogariten në server; dy rezervime në të njëjtën orë janë të pamundura.
- **Asistenti AI:** “Rezervo me fjalë” (p.sh. *“Fade nesër pas 17:00 me Bujarin”* → orët e lira) dhe këshilltari i stilit me selfie (3 qethje sipas formës së fytyrës). Thirret përmes Edge Function, me çelësin në server.
- **Terminet e mia:** të ardhshmet dhe të kaluarat, anulimi dhe ndryshimi i orës brenda afatit, kujtesat 24 orë dhe 2 orë para.
- **Dyqani:** produktet me kërkim, kategori dhe renditje, shporta, porosia (merret dhe paguhet në Studio) dhe *Porositë e mia*.
- **Harta:** rruga më e shkurtër deri te Studio, me kohën dhe distancën me makinë dhe në këmbë krah për krah; “Nis” e drejton klientin brenda aplikacionit, me kthesat dhe me zë.
- **Njoftimet:** push dhe email kur Studio e konfirmon, e anulon ose e zhvendos terminin, dhe kur porosia është gati ose anulohet. Stafi njoftohet për kërkesat dhe porositë e reja.
- **Vlerësimet:** 1–5 yje dhe koment pas terminit; njoftim një orë pasi mbaron termini.
- **Cilësimet:** gjuha (shqip/anglisht), tema (e çelët/e errët), porositë, fjalëkalimi, njoftimet, fshirja e llogarisë, privatësia.

### Stafi (pronari dhe berberët)

- **Sot:** terminet e ditës live, konfirmo / përfundo / nuk erdhi / anulo, termine nga telefoni ose pa termin, pagesa me para në dorë.
- **Kalendari:** dita (kolonë për berber) dhe java, kalendari i muajit, pushimet, zhvendosja e termineve.
- **Klientët (CRM):** vizitat, shpenzimet, mosardhjet, VIP, shënimet.
- **Lokali:** informacioni, orari, shërbimet, stafi (me kod ftese), promocionet, besnikëria, portofoli, produktet, porositë, vlerësimet dhe analitika.
- **AI për stafin:**
  - *Shto me fjalë*: stafi shkruan ose dikton *“Arben, 044 123 456, nesër në 3 fade te Bujari”* dhe AI plotëson formularin e terminit;
  - *Brifingu i ditës*: AI lexon terminet e ditës (pa emra klientësh) dhe tregon sa e mbushur është dita, çka duhet kujdes dhe si të mbushen orët e lira;
  - *Përgjigje te vlerësimet*: pronari merr një përgjigje të sugjeruar, e ndryshon dhe e ruan vetë.

### Cilësia

- **Katër gjendjet e të dhënave** në çdo ekran: ngarkim, bosh, gabim (me “Provo përsëri”) dhe sukses; ekran gabimi në vend të ekranit të bardhë.
- **Offline:** shiriti “Pa internet”, të dhënat e fundit ruhen në telefon për 24 orë; veprimet pa internet japin mesazh të qartë.
- **Lejet:** vendndodhja, kamera, fotot, mikrofoni dhe njoftimet kërkohen kur duhen dhe aplikacioni punon edhe kur refuzohen.
- **Dizajni:** ngjyrat e shtyllës së berberit (e kuqe mbi të zezë ose letër), dark mode dhe light mode.

---

## Teknologjitë

| Pjesa | Çka përdoret |
|---|---|
| Aplikacioni | Expo SDK 58, React Native, TypeScript, Expo Router |
| Të dhënat | TanStack Query (cache i ruajtur në AsyncStorage), Supabase JS |
| Backend | Supabase: Postgres, Auth, Row Level Security, Storage, Realtime, Edge Functions |
| AI | Google Gemini 3.5 Flash-Lite (plani falas) përmes Edge Function `asistenti` |
| Email dhe push | Edge Functions `dergo-kodin`, `dergo-konfirmimin` dhe `dergo-njoftimin` (SMTP, Expo Push) |
| Harta | react-native-maps, expo-location, OSRM (OpenStreetMap) për rrugën |
| Telefoni | expo-notifications, expo-image-picker, expo-camera, expo-audio, expo-speech, expo-network |

---

## Si ta nisësh

```bash
npm install
cp .env.example .env        # vendos URL-në dhe çelësin publik (anon) të Supabase
npx expo start              # skano QR kodin me Expo Go
```

Kontrollet para çdo dorëzimi:

```bash
npx tsc --noEmit            # tipet
npx expo lint               # lint
npm test                    # testet e funksioneve kryesore
```

### Supabase

1. **Migrimet** janë në `supabase/migrations/` dhe ekzekutohen me dorë, me radhë sipas emrit, te Supabase → SQL Editor. Çdo tabelë ka RLS dhe grant-e të qarta.
2. **Edge Functions** në `supabase/functions/` (`asistenti`, `dergo-kodin`, `dergo-konfirmimin`, `dergo-njoftimin`) vendosen te Supabase → Edge Functions.
3. **Sekretet** (Edge Functions → Secrets), kurrë në aplikacion ose në repository:
   - `GEMINI_API_KEY`: asistenti AI (falas, nga [Google AI Studio](https://aistudio.google.com));
   - `GMAIL_USER` dhe `GMAIL_APP_PASSWORD`, ose `SMTP_HOST`, `SMTP_USER` dhe `SMTP_PASSWORD` (Brevo): email-et.
4. Asistenti AI aktivizohet në aplikacion me `EXPO_PUBLIC_ASISTENTI_AI=po` te `.env`. Pa të, “Rezervo me fjalë” punon falas në telefon dhe këshilltari i stilit nuk shfaqet.

Në aplikacion shkon vetëm URL-ja dhe çelësi publik (anon). Çelësi `service_role` dhe fjalëkalimi i bazës nuk vendosen kurrë në aplikacion, në repository ose në chat.

---

## Struktura

```
src/app/          ekranet (Expo Router): (klient)/, (biznes)/, rezervo/, menaxho/ ...
src/api/          hook-et e React Query për Supabase
src/components/   komponentët e përbashkët
src/context/      Auth, Tema, Preferencat, Shporta
src/lib/          ndihmës: datat, telefoni, kujtesat, lidhja (offline) ...
src/i18n/         tekstet shqip (sq.ts) dhe anglisht (en.ts)
supabase/         migrimet SQL dhe Edge Functions
```

Emrat në kod, skedarët dhe commit-et janë në shqip.

---

## Deklarimi i përdorimit të AI

Gjatë zhvillimit kemi përdorur **Claude Code (Anthropic)** si asistent programimi: për të shkruar dhe rishikuar kodin, migrimet SQL, tekstet dhe këtë README, sipas kërkesave tona. Çdo ndryshim e kemi provuar në telefon (Expo Go) dhe e kemi kontrolluar me TypeScript dhe lint para commit-it. Vendimet për produktin (çka bën aplikacioni, dizajni, rrjedha e rezervimit) janë tonat, në bazë të bisedave me Studio Burimin.

Brenda aplikacionit, AI përdoret te **Asistenti** i klientit dhe te ndihmësit e stafit (Google Gemini, përmes Edge Function, me kufi ditor për çdo përdorues). Teksti ose fotoja dërgohen vetëm për përgjigjen dhe Studio nuk i ruan; brifingu i ditës i lexon terminet pa emra klientësh. Te “Shto me fjalë” dërgohet teksti që shkruan ose dikton stafi, edhe emri dhe telefoni i klientit nëse i përmend.

---

## Autori

**Arianit Xhafa**, viti III, Shkenca Kompjuterike. Për Studio Burimi (Burim Bajrami), Mitrovicë.
