<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo/logo-ngjyra-mbi-te-zeze.svg">
  <img src="assets/logo/logo-ngjyra-mbi-te-bardhe.svg" alt="Studio Burimi" width="360">
</picture>

### Aplikacioni zyrtar i berberisë Studio Burimi, Mitrovicë

Rezervime, dyqan dhe menaxhim i punës së përditshme, në një aplikacion të vetëm për iOS dhe Android.

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-121212?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-121212?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-121212?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-121212?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google_Gemini-C8232B?logo=googlegemini&logoColor=white)

[Pamja](#pamja-e-aplikacionit) · [Veçoritë](#veçoritë) · [Arkitektura](#arkitektura) · [Instalimi](#instalimi) · [Siguria](#siguria-dhe-privatësia) · [Autori](#autori)

</div>

---

## Përmbledhje

Studio Burimi është berberi për meshkuj në Rrugën Skënderbeu, Mitrovicë, ku punojnë Burim, Bujar dhe Behar Bajrami. Aplikacioni i zëvendëson telefonatat dhe fletoren e termineve:

- **Klienti** zgjedh berberin, shërbimet dhe orën, e ndjek terminin dhe porosit produkte.
- **Stafi** i konfirmon kërkesat dhe menaxhon ditën, klientët, dyqanin dhe të ardhurat.

Të dyja pjesët janë në të njëjtin aplikacion. Pas hyrjes hapet pjesa që i takon llogarisë, sipas rolit në bazën e të dhënave.

---

## Pamja e aplikacionit

| Hyrja | Fjalëkalim i ri | Ballina | Studio |
| :---: | :---: | :---: | :---: |
| <img src="docs/pamjet/hyrja.jpg" width="200" alt="Hyrja me email ose me Google"> | <img src="docs/pamjet/fjalekalimi.jpg" width="200" alt="Rivendosja e fjalëkalimit me kod në email"> | <img src="docs/pamjet/ballina.jpg" width="200" alt="Ballina e klientit me termin, vlerësim dhe asistentin AI"> | <img src="docs/pamjet/studio.jpg" width="200" alt="Faqja e Studio Burimit me foton, kontaktet dhe rezervimin"> |
| **Zgjedhja e berberit** | **Zgjedhja e shërbimeve** | **Dyqani** | **Asistenti AI** |
| <img src="docs/pamjet/berberet.jpg" width="200" alt="Lista e berberëve: Bujar, Behar dhe Burim"> | <img src="docs/pamjet/sherbimet.jpg" width="200" alt="Shërbimet e berberit me kohën dhe çmimin"> | <img src="docs/pamjet/dyqani.jpg" width="200" alt="Produktet me kërkim, kategori dhe renditje"> | <img src="docs/pamjet/asistenti.jpg" width="200" alt="Rezervimi me fjalë ose me zë dhe sugjerimi i qethjes nga një selfie"> |
| **Harta** | **Cilësimet** | **Termin i ri me AI (stafi)** |   |
| <img src="docs/pamjet/harta.jpg" width="200" alt="Harta me rrugën më të shkurtër deri te Studio, me makinë ose në këmbë"> | <img src="docs/pamjet/cilesimet.jpg" width="200" alt="Gjuha, tema, porositë dhe fjalëkalimi"> | <img src="docs/pamjet/termin-i-ri.jpg" width="200" alt="Stafi shton një termin me shkrim ose me zë"> |   |

---

## Veçoritë

### Për klientin

| | |
|---|---|
| **Rezervimi** | Zgjedh berberin, një ose disa shërbime dhe orën. Kalendari i tregon orët si *e lirë*, *në pritje* ose *e rezervuar*. Disa shërbime bashkë mbeten një termin i vetëm. Çdo klient rezervon një herë në ditë. |
| **Terminet e mia** | Terminet e ardhshme dhe të kaluara, ndryshimi i orës, anulimi brenda afatit të Studios dhe shtimi në kalendarin e telefonit. |
| **Asistenti AI** | *“Dua fade nesër pas orës 5 te Bujari”*, me shkrim ose me zë, edhe në të folurën e Kosovës. Asistenti gjen orët e lira. |
| **Këshilltari i stilit** | Nga një selfie propozon tri qethje sipas formës së fytyrës, të lidhura me shërbimet e Studios. |
| **Njoftimet** | Push dhe email kur termini konfirmohet, zhvendoset ose anulohet dhe kur porosia është gati. Kujtesa 24 orë dhe 2 orë para terminit. |
| **Dyqani** | Produktet me kërkim, kategori dhe renditje, shporta dhe porositë. Merren dhe paguhen në Studio. |
| **Harta** | Rruga deri te Studio me makinë, në këmbë ose me biçikletë, me rrugë të tjera, listën e hapave, udhëzime me zë, 3D, satelit dhe kohën kur duhet nisur për termin, të gjitha brenda aplikacionit. |
| **Vlerësimet** | Yje dhe koment pas vizitës, me përgjigje nga Studio. |

### Për stafin

| | |
|---|---|
| **Sot** | Terminet e ditës në kohë reale: konfirmo, përfundo, shëno mosardhjen ose anulo. Pagesa me para në dorë shënohet me një prekje. |
| **Kalendari** | Pamja e ditës me një kolonë për çdo berber dhe pamja e javës, zhvendosja e termineve dhe pushimet. |
| **Termin i ri** | Për klientët që telefonojnë ose vijnë pa termin. *“Arben, nesër në 3, fade te Bujari”* e plotëson formularin me AI. |
| **Klientët** | Vizitat, shpenzimet, mosardhjet, statusi VIP dhe shënimet për secilin klient. |
| **Brifingu i ditës** | AI përmbledh ditën: sa e mbushur është, çka kërkon kujdes dhe si të mbushen orët e lira. |
| **Analitika** | Të ardhurat dhe ecuria e punës sipas periudhës. |
| **Dyqani** | Produktet, stoku dhe porositë, nga *e re* te *gati* dhe *e marrë*. |
| **Studio** | Orari, shërbimet, çmimet, promocionet, karta e besnikërisë, portofoli, kodi QR dhe përgjigjet te vlerësimet. |
| **Stafi** | Berberët hyjnë ose regjistrohen si staf, pronari i pranon me një prekje, dhe secili mund të ketë orarin e vet. |

### Në gjithë aplikacionin

- **Dy gjuhë:** shqip dhe anglisht.
- **Dy tema:** e çelët dhe e errët.
- **Pa internet:** të dhënat e fundit mbeten të lexueshme, me shënim të qartë që mungon lidhja.
- **Lejet:** njoftimet, vendndodhja, kamera, fotot dhe mikrofoni janë me zgjedhje. Rezervimi punon edhe pa to.
- **Llogaria:** hyrje me email ose me Google, rikthim i fjalëkalimit me kod dhe fshirje e llogarisë nga vetë përdoruesi.

---

## Si rrjedh një rezervim

```mermaid
sequenceDiagram
    actor K as Klienti
    participant S as Serveri (Supabase)
    actor B as Berberi
    K->>S: Zgjedh berberin, shërbimet dhe orën
    S->>S: Kontrollon orën dhe llogarit çmimin
    S-->>K: Termini në pritje
    S-->>B: Push dhe email: kërkesë e re
    B->>S: Konfirmon ose anulon
    S-->>K: Push dhe email me përgjigjen
```

Termini quhet i konfirmuar vetëm pasi e pranon stafi. Pronari mund ta ndezë edhe pranimin automatik.

---

## Arkitektura

```mermaid
flowchart LR
    A["Aplikacioni<br/>Expo · React Native"] -->|"RLS · RPC"| DB[("Postgres")]
    DB -->|Realtime| A
    A --> AU["Auth"]
    A --> ST["Storage"]
    A --> EF["Edge Functions"]
    EF --> DB
    EF --> G["Google Gemini"]
    EF --> M["Email (SMTP)"]
    EF --> P["Expo Push"]
```

| Shtresa | Teknologjia |
|---|---|
| Aplikacioni | Expo SDK 58, React Native, TypeScript, Expo Router |
| Të dhënat në telefon | TanStack Query me cache në AsyncStorage |
| Serveri | Supabase: Postgres, Auth, Storage, Realtime, Edge Functions |
| Inteligjenca artificiale | Google Gemini 3.5 Flash-Lite |
| Njoftimet | Expo Push dhe SMTP |
| Harta | MapLibre me OpenFreeMap (Mitrovica e ruajtur në aplikacion, `node skriptet/paketo-harten.mjs` e rifreskon), expo-location, rrugët nga OpenStreetMap (OSRM) |
| Cilësia | Jest, ESLint, TypeScript |

**Vendime kryesore**

- Çmimet, zbritjet dhe orët e lira llogariten në server, kurrë në telefon.
- Baza e të dhënave nuk lejon dy termine në të njëjtën orë te i njëjti berber, edhe kur dy klientë rezervojnë njëkohësisht.
- Kur AI nuk përgjigjet, rezervimi me dorë vazhdon të punojë njësoj.

### Struktura e projektit

```
src/
├── app/           ekranet (Expo Router)
│   ├── (klient)/  pjesa e klientit
│   ├── (biznes)/  pjesa e stafit
│   ├── rezervo/   rrjedha e rezervimit
│   └── menaxho/   menaxhimi i Studios
├── api/           hook-et e të dhënave
├── components/    komponentët e përbashkët
├── context/       llogaria, tema, preferencat, shporta
├── hooks/         hook-et e përbashkëta
├── i18n/          tekstet shqip dhe anglisht
├── lib/           logjika e pavarur nga ekranet, me teste
└── theme/         ngjyrat, shkronjat dhe hapësirat

supabase/
├── functions/     Edge Functions
└── migrations/    skema e bazës së të dhënave
```

Emrat në kod, skedarët dhe commit-et janë në shqip.

---

## Instalimi

**Duhen:** Node.js, një projekt Supabase dhe Expo Go në telefon.

```bash
npm install
cp .env.example .env
npx expo start
```

Plotëso `.env` para nisjes, pastaj skano kodin QR me telefon.

| Ndryshorja | Përshkrimi |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | Adresa e projektit Supabase |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Çelësi publik (publishable) |
| `EXPO_PUBLIC_ASISTENTI_AI` | `po` e ndez asistentin AI, `jo` e fik |

### Serveri

1. Ekzekuto skedarët e `supabase/migrations/` sipas radhës së emrit, te Supabase → SQL Editor.
2. Vendos funksionet e `supabase/functions/`:

   | Funksioni | Detyra |
   |---|---|
   | `asistenti` | Të gjitha kërkesat ndaj Google Gemini |
   | `dergo-konfirmimin` | Email-et pas regjistrimit, rezervimit dhe porosisë |
   | `dergo-njoftimin` | Njoftimet push dhe email-et për ndryshimet |
   | `dergo-kodin` | Kodi për fjalëkalim të ri |

3. Shto sekretet te Edge Functions → Secrets: `GEMINI_API_KEY`, si dhe `SMTP_HOST`, `SMTP_USER` dhe `SMTP_PASSWORD` (ose `GMAIL_USER` dhe `GMAIL_APP_PASSWORD`).

### Kontrollet

```bash
npx tsc --noEmit
npx expo lint
npm test
```

### APK për Android

```bash
STUDIO_APK=1 npx eas-cli@latest build --platform android --profile preview
```

Në Android njoftimet push punojnë vetëm në APK, jo në Expo Go.

---

## Siguria dhe privatësia

- **Row Level Security** në çdo tabelë: terminet dhe porositë i sheh vetëm klienti i tyre dhe stafi i Studios.
- **Sekretet** ruhen vetëm në server. Në aplikacion shkon vetëm çelësi publik.
- **AI** thirret vetëm nga përdorues të kyçur dhe ka kufi ditor. Brifingu i ditës dërgohet pa emrat e klientëve; te termini i ri me fjalë dërgohet teksti ashtu si e shkruan ose e thotë stafi.
- **Fotot dhe zëri** për asistentin i dërgohen Google Gemini vetëm për përgjigjen dhe Studio nuk i ruan.
- **Pagesat** bëhen në Studio, me para në dorë. Aplikacioni nuk kërkon të dhëna të kartave.

Politika e plotë: [docs/privatesia.md](docs/privatesia.md)

---

## Përdorimi i AI gjatë zhvillimit

Projekti është zhvilluar me ndihmën e **Claude Code (Anthropic)** për kodin, migrimet SQL, tekstet dhe dokumentacionin, sipas kërkesave dhe vendimeve të autorit. Ndryshimet kontrollohen me TypeScript, ESLint dhe Jest dhe provohen në telefon me Expo Go.

---

## Autori

**Arianit Xhafa**, Shkenca Kompjuterike, Universiteti “Isa Boletini” Mitrovicë.

Projekt i lëndës *Zhvillimi i aplikacioneve mobile*, viti akademik 2026/27, i ndërtuar për Studio Burimin.
