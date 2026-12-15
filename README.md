# Meghalaya travel diary

Our 26 Dec – 2 Jan Meghalaya trip as an installable web app, shared by all 7 of us:

- **Days**: the full itinerary as an animated checklist. Tap or swipe to tick a place. It shows what's left today, how far each stop is from you (live GPS or "I'm at"), sunrise and sunset, and Google Maps directions. You can add, edit, reorder and delete places, and each day has a shared diary.
- **Map**: offline map of all of Meghalaya (plus Guwahati), with every stop by day. Long-press to add a place. "Download offline map" saves about 20 MB so it works with no signal.
- **Checklist**: packing, prep and to-do lists with full add/edit/delete.
- **Reminders**: payments and early starts. You get in-app notifications, and can export to your phone calendar (.ics).
- **Money**: package payments (40/50/10) plus an expense log with an even split and settle-up.
- **Rules**: the 10 December rules, each with what it means for this itinerary.

Built with Vite, vanilla JS, Firebase (Firestore + anonymous auth), MapLibre and Protomaps. It's a PWA: add it to your home screen and it works offline. Changes made offline sync when you're back online.

## 1. Run it locally

```bash
npm install
npm run dev          # http://localhost:5173
```

Without Firebase keys it runs in **local mode**, where data stays in that browser. That's useful for testing.

## 2. Set up Firebase (free Spark plan is enough)

1. Go to https://console.firebase.google.com, **Add project**. Google Analytics isn't needed.
2. **Build > Authentication > Get started > Sign-in method > Anonymous > Enable.**
3. **Build > Firestore Database > Create database.** Pick a location close to India, e.g. `asia-south1` (Mumbai). Start in **production mode**.
4. **Firestore > Rules**: paste the contents of `firestore.rules` and **Publish**. Or use the CLI:
   ```bash
   npm i -g firebase-tools && firebase login
   firebase use --add            # pick your project
   firebase deploy --only firestore:rules
   ```
5. **Project settings > General > Your apps > Web (</>)**: register the app and copy the config values.
6. Copy `.env.example` to `.env` and fill in the `VITE_FIREBASE_*` values. Run `npm run dev` to try it.

### How access works
- The first person picks **Create the trip** and sets a trip code plus a passcode. This loads the whole itinerary, checklist and reminders into the database.
- Everyone else picks **Join our trip** with the same code and passcode. The passcode is checked by the Firestore rules and stored where no client can read it.
- Only members can read or write anything in the trip.

## 3. Deploy on Vercel

1. Push this folder to a GitHub repo, including `public/map/`, which is the offline map.
2. On https://vercel.com, **Add New > Project**, import the repo. The framework preset is **Vite** (also set in `vercel.json`).
3. **Settings > Environment Variables**: add every `VITE_FIREBASE_*` value from `.env`, plus `VITE_DEFAULT_TRIP` if you like. Then **Deploy**.
4. In Firebase, **Authentication > Settings > Authorized domains**: add your `*.vercel.app` domain.

Or from the terminal: `npm i -g vercel && vercel` (then `vercel --prod`), adding the env vars when prompted or in the dashboard.

## 4. Before the trip (each person)

1. Open the link, join the trip.
2. **Map > Download offline map** on Wi-Fi.
3. Add to home screen. In Chrome use **Install app**; in iPhone Safari use **Share > Add to Home Screen**.
4. **Reminders > Add all to my calendar** for alarms that ring even when the app is closed. **Turn on notifications** for pop-ups while it's open.

## Updating the offline map

```bash
npm run map          # re-downloads tiles for the Meghalaya bounds from the latest Protomaps build
```
Tiles go to `public/map/tiles/{z}/{x}/{y}.pbf` (zoom 0–13), with fonts and sprites alongside. Map data is © OpenStreetMap contributors (ODbL), via Protomaps.

## Data model (Firestore)

```
tripSecrets/{tripId}                 { code }                    (never readable)
trips/{tripId}                       { name, people, payments }
trips/{tripId}/members/{uid}         { name, code, joinedAt }
trips/{tripId}/places/{id}           { day, order, name, note, lat, lng, q, kind, done, doneAt, doneBy, preset }
trips/{tripId}/checklist/{id}        { cat, text, note, done, doneBy, order }
trips/{tripId}/reminders/{id}        { text, at (epoch ms), day, done }
trips/{tripId}/diary/{id}            { day, text, createdBy, createdAt }
trips/{tripId}/expenses/{id}         { title, amount, paidBy, cat, day }
```

## Notes and limits
- Distances are straight-line from approximate pins, with a hill-road factor (×1.4, ~30 km/h). **Directions** opens the real route in Google Maps (needs signal).
- Pins for Wari Chora and the Jadisil Fish Sanctuary are rough. Fix them by editing the place and pasting a Google Maps link.
- In-app reminder notifications fire only while the app is open. Use the calendar export for guaranteed alarms.
- The first join needs internet. After that, everything (ticks, diary, expenses, map) works offline and syncs later.
