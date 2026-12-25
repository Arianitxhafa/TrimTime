<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/logo/logo-ngjyra-mbi-te-zeze.svg">
  <img src="assets/logo/logo-ngjyra-mbi-te-bardhe.svg" alt="Studio Burimi" width="360">
</picture>

### The official app of Studio Burimi, a barbershop in Mitrovica

Bookings, a shop and the day-to-day running of the studio, in one app for iOS and Android.

![Expo SDK 58](https://img.shields.io/badge/Expo_SDK-58-121212?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-121212?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-6-121212?logo=typescript&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres-121212?logo=supabase&logoColor=white)
![Gemini](https://img.shields.io/badge/AI-Google_Gemini-C8232B?logo=googlegemini&logoColor=white)

[Screenshots](#screenshots) · [Features](#features) · [Architecture](#architecture) · [Setup](#setup) · [Security](#security-and-privacy) · [Author](#author)

</div>

---

## Overview

Studio Burimi is a men's barbershop on Skënderbeu Street in Mitrovica, where Burim, Bujar and Behar Bajrami work. The app replaces the phone calls and the appointment notebook:

- **Clients** pick a barber, services and a time, follow their booking and order products.
- **Staff** confirm requests and manage the day, the clients, the shop and the revenue.

Both sides live in the same app. After sign-in, each account opens the side that matches its role in the database.

---

## Screenshots

| Sign in | New password | Home | Studio |
| :---: | :---: | :---: | :---: |
| <img src="docs/pamjet/hyrja.jpg" width="200" alt="Sign in with email or Google"> | <img src="docs/pamjet/fjalekalimi.jpg" width="200" alt="Password reset with a code sent by email"> | <img src="docs/pamjet/ballina.jpg" width="200" alt="Client home with the next appointment, a rating card and the AI assistant"> | <img src="docs/pamjet/studio.jpg" width="200" alt="Studio Burimi page with a photo, contacts and booking"> |
| **Choose your barber** | **Booking schedule** | **Shop** | **AI assistant** |
| <img src="docs/pamjet/berberet.jpg" width="200" alt="The barbers: Bujar, Behar and Burim"> | <img src="docs/pamjet/orari.jpg" width="200" alt="Free, pending and booked 30-minute slots for the chosen day"> | <img src="docs/pamjet/dyqani.jpg" width="200" alt="Products with search, categories and sorting"> | <img src="docs/pamjet/asistenti.jpg" width="200" alt="Booking in words or by voice, and a haircut suggestion from a selfie"> |
| **Map** | **Bookings** |   |   |
| <img src="docs/pamjet/harta.jpg" width="200" alt="Map with the shortest route to the studio, by car or on foot"> | <img src="docs/pamjet/terminet.jpg" width="200" alt="Upcoming and past bookings, with a star rating after the visit"> |   |   |

---

## Features

### For clients

| | |
|---|---|
| **Booking** | Pick a barber, one or more services and a time. The calendar shows each slot as *free*, *pending* or *booked*. Several services together stay a single appointment. Each client can book once per day. |
| **My bookings** | Upcoming and past appointments, rescheduling, cancelling within the studio's time limit and adding to the phone's calendar. |
| **AI assistant** | *“Fade tomorrow after 5 with Bujar”*, typed or spoken, even in the Kosovo dialect. The assistant finds the free times. |
| **Style adviser** | From a selfie it suggests three haircuts that suit the face shape, linked to the studio's services. |
| **Notifications** | Push and email when a booking is confirmed, moved or cancelled, and when an order is ready. Reminders 24 hours and 2 hours before the appointment. |
| **Shop** | Products with search, categories and sorting, a cart and orders. Picked up and paid for at the studio. |
| **Map** | The route to the studio by car, on foot or by bike, with alternative routes, a list of steps, voice guidance, 3D, satellite view and the time to leave for the appointment, all inside the app. |
| **Reviews** | Stars and a comment after the visit, with replies from the studio. |

### For staff

| | |
|---|---|
| **Today** | The day's appointments in real time: confirm, complete, mark a no-show or cancel. A cash payment is recorded with one tap. |
| **Calendar** | A day view with one column per barber and a week view, moving appointments and days off. |
| **New booking** | For clients who call or walk in. *“Arben, tomorrow at 3, fade with Bujar”* fills in the form with AI. |
| **Clients** | Visits, spending, no-shows, VIP status and notes for each client. |
| **Daily briefing** | AI sums up the day: how full it is, what needs attention and how to fill the free slots. |
| **Analytics** | Revenue and business trends by period. |
| **Shop** | Products, stock and orders, from *new* to *ready* and *picked up*. |
| **Studio** | Opening hours, services, prices, promotions, the loyalty card, the portfolio, the QR code and replies to reviews. |
| **Staff** | Barbers sign in or sign up as staff, the owner approves them with one tap, and each can have their own hours. |

### Across the app

- **Two languages:** Albanian and English.
- **Two themes:** light and dark.
- **Offline:** the latest data stays readable, with a clear note that the connection is missing.
- **Permissions:** notifications, location, camera, photos and microphone are optional. Booking works without them.
- **Account:** sign-in with email or Google, password reset with a code and account deletion by the user.

---

## How a booking flows

```mermaid
sequenceDiagram
    actor C as Client
    participant S as Server (Supabase)
    actor B as Barber
    C->>S: Picks the barber, services and time
    S->>S: Checks the slot and computes the price
    S-->>C: Booking pending
    S-->>B: Push and email: new request
    B->>S: Confirms or cancels
    S-->>C: Push and email with the answer
```

A booking counts as confirmed only once the staff accept it. The owner can also turn on automatic acceptance.

---

## Architecture

```mermaid
flowchart LR
    A["App<br/>Expo · React Native"] -->|"RLS · RPC"| DB[("Postgres")]
    DB -->|Realtime| A
    A --> AU["Auth"]
    A --> ST["Storage"]
    A --> EF["Edge Functions"]
    EF --> DB
    EF --> G["Google Gemini"]
    EF --> M["Email (SMTP)"]
    EF --> P["Expo Push"]
```

| Layer | Technology |
|---|---|
| App | Expo SDK 58, React Native, TypeScript, Expo Router |
| Data on the phone | TanStack Query with an AsyncStorage cache |
| Server | Supabase: Postgres, Auth, Storage, Realtime, Edge Functions |
| Artificial intelligence | Google Gemini 3.5 Flash-Lite |
| Notifications | Expo Push and SMTP |
| Map | MapLibre with OpenFreeMap (Mitrovica bundled in the app, refreshed with `node skriptet/paketo-harten.mjs`), expo-location, routes from OpenStreetMap (OSRM) |
| Quality | Jest, ESLint, TypeScript |

**Key decisions**

- Prices, discounts and free slots are computed on the server, never on the phone.
- The database does not allow two appointments at the same time with the same barber, even when two clients book at the same moment.
- When the AI does not respond, manual booking keeps working the same way.

### Project structure

```
src/
├── app/           screens (Expo Router)
│   ├── (klient)/  client side
│   ├── (biznes)/  staff side
│   ├── rezervo/   booking flow
│   └── menaxho/   studio management
├── api/           data hooks
├── components/    shared components
├── context/       account, theme, preferences, cart
├── hooks/         shared hooks
├── i18n/          Albanian and English texts
├── lib/           logic independent of the screens, with tests
└── theme/         colours, fonts and spacing

supabase/
├── functions/     Edge Functions
└── migrations/    database schema
```

Names in the code, file names and commit messages are in Albanian.

---

## Setup

**You need:** Node.js, a Supabase project and Expo Go on your phone.

```bash
npm install
cp .env.example .env
npx expo start
```

Fill in `.env` before starting, then scan the QR code with your phone.

| Variable | Description |
|---|---|
| `EXPO_PUBLIC_SUPABASE_URL` | The Supabase project URL |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | The public (publishable) key |
| `EXPO_PUBLIC_ASISTENTI_AI` | `po` turns the AI assistant on, `jo` turns it off |

### Server

1. Run the files in `supabase/migrations/` in order of their names, in Supabase → SQL Editor.
2. Deploy the functions in `supabase/functions/`:

   | Function | Job |
   |---|---|
   | `asistenti` | All requests to Google Gemini |
   | `dergo-konfirmimin` | Emails after sign-up, booking and ordering |
   | `dergo-njoftimin` | Push notifications and emails about changes |
   | `dergo-kodin` | The code for a new password |

3. Add the secrets in Edge Functions → Secrets: `GEMINI_API_KEY`, plus `SMTP_HOST`, `SMTP_USER` and `SMTP_PASSWORD` (or `GMAIL_USER` and `GMAIL_APP_PASSWORD`).

### Checks

```bash
npx tsc --noEmit
npx expo lint
npm test
```

### Android APK

```bash
STUDIO_APK=1 npx eas-cli@latest build --platform android --profile preview
```

On Android, push notifications work only in the APK, not in Expo Go.

---

## Security and privacy

- **Row Level Security** on every table: bookings and orders are visible only to their client and the studio staff.
- **Secrets** are kept only on the server. Only the public key ships in the app.
- **AI** can be called only by signed-in users and has a daily limit. The daily briefing is sent without client names; for a new booking in words, the text is sent as the staff member types or says it.
- **Photos and voice** for the assistant are sent to Google Gemini only for the answer, and the studio does not store them.
- **Payments** happen at the studio, in cash. The app never asks for card details.

Full policy: [docs/privatesia.md](docs/privatesia.md)

---

## Use of AI during development

The project was developed with the help of **Claude Code (Anthropic)** for the code, SQL migrations, texts and documentation, following the author's requirements and decisions. Changes are checked with TypeScript, ESLint and Jest and tested on a phone with Expo Go.

---

## Author

**Arianit Xhafa**, Computer Science, “Isa Boletini” University of Mitrovica.

A project for the *Mobile Application Development* course, academic year 2026/27, built for Studio Burimi.
