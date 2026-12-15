// Preset trip content. Seeded into the database once, when the trip is created.
// After that everything (places, checklist, reminders) is fully editable in the app.

export const TRIP = {
  name: "Explore Meghalaya",
  start: [2026, 12, 26],
  end: [2027, 1, 2],
  people: 7,
  vehicle: "Ertiga 7-seater (AC/non-AC), point to point, not at disposal",
  cost: 86500,
  gstPct: 5,
  agent: {
    name: "Dreamy Destinations",
    address: "V.I.P Chowk, Airport Road, Guwahati 781015",
    phones: ["8617325045", "6003960269", "6352218839"],
    email: "dreamydestinationssales@gmail.com",
    web: "https://www.dreamydestination-s.com",
  },
};

export const DAYS = [
  { n: 1, date: [2026, 12, 26], title: "Guwahati to Wari Chora", km: 217, hrs: "7 hrs drive", stay: "wari", base: [25.305, 90.76],
    desc: "Meet and greet at the airport or railway station, visit Maa Kamakhya Temple, then head for Wari Chora in the South Garo Hills. On the way, a boat ride on Bara Pani (Umiam Lake) and a long drive through dense forest and winding roads. Check in at the homestay and explore nearby if time permits." },
  { n: 2, date: [2026, 12, 27], title: "Wari Chora, a day of discovery", km: 0, hrs: "Local", stay: "wari", base: [25.305, 90.76],
    desc: "A guided stream trek through thick forest, bamboo groves and rocky paths to the hidden Wari Chora stream. Board a small canoe and drift through narrow gorges where sunlight filters through the canopy. Boating, trekking and kayaking through the canyon, plus nearby caves." },
  { n: 3, date: [2026, 12, 28], title: "Wari Chora to Cherrapunji", km: 286, hrs: "8 hrs drive", stay: "cherra", base: [25.27, 91.732],
    desc: "After breakfast, visit the Jadisil Fish Sanctuary, then drive straight to Cherrapunji through beautiful forest. Check in, and visit the Eco Park if time permits." },
  { n: 4, date: [2026, 12, 29], title: "Cherrapunji sightseeing", km: 0, hrs: "Local", stay: "cherra", base: [25.27, 91.732],
    desc: "Gushing waterfalls, deep gorges and views across the plains of Bangladesh: Dainthlen, Wei Sawdong and Nohkalikai Falls, Mawsmai Cave, Arwah Lumshynna Cave, Seven Sisters Falls and Wakaba Falls." },
  { n: 5, date: [2026, 12, 30], title: "Cherrapunji to Mawlynnong and Shnongpdeng", km: 0, hrs: "4 hrs drive", stay: "river", base: [25.2017, 91.9166],
    desc: "Morning at the Garden of Caves and Eco Park. Then Mawlynnong, ‘God’s own garden’, named the cleanest village in Asia (2003) and in India (2005): trek to the living root bridge at Riwai, see the balancing rock and the view over the Bangladesh plains. Overnight at the river camp in Shnongpdeng." },
  { n: 6, date: [2026, 12, 31], title: "Dawki to Shillong", km: 0, hrs: "3 hrs drive", stay: "shillong", base: [25.1866, 92.0175],
    desc: "Boating on the crystal-clear Umngot river at Dawki and the view of Jaflong point. Water sports: snorkelling, kayaking, cliff jump, zip line. Then Krang Suri Falls, and a late-evening drive to Shillong for New Year’s Eve." },
  { n: 7, date: [2027, 1, 1], title: "Shillong to Guwahati", km: 99, hrs: "3 hrs drive", stay: "ghy", base: [25.576, 91.8825],
    desc: "New Year’s Day. Ward’s Lake, Mawphlang Sacred Grove and Laitlum, then drive to Guwahati with time at Bara Pani (Umiam Lake) on the way. Overnight in Guwahati." },
  { n: 8, date: [2027, 1, 2], title: "Departure from Guwahati", km: 0, hrs: "", stay: null, base: [26.1445, 91.7362],
    desc: "Straight to the airport or railway station, with the best memories captured." },
];

export const STAYS = [
  { k: "wari", where: "Wari Chora", nights: "26 and 27 Dec", hotel: "Warichora Homestay", days: [1, 2] },
  { k: "cherra", where: "Cherrapunji", nights: "28 and 29 Dec", hotel: "Labana Hotel, Laitkynsiew Resort or 7 Sisters View Inn", days: [3, 4], note: "1 family room + 1 double here" },
  { k: "river", where: "Shnongpdeng", nights: "30 Dec", hotel: "River Camp", days: [5] },
  { k: "shillong", where: "Shillong", nights: "31 Dec", hotel: "Mocahm, Treebo Staying Center or Velvet Stay", days: [6] },
  { k: "ghy", where: "Guwahati", nights: "1 Jan", hotel: "Park Abode or J D Grand", days: [7] },
];

// kind: sight | stay | drive | activity | optional
const P = (id, day, name, note, ll, q, kind = "sight") => ({ id, day, name, note, lat: ll ? ll[0] : null, lng: ll ? ll[1] : null, q, kind });
export const PLACES = [
  P("d1-arr", 1, "Arrival · Guwahati airport / railway station", "Meet and greet with the driver", [26.1061, 91.5859], "Lokpriya Gopinath Bordoloi International Airport", "activity"),
  P("d1-kamakhya", 1, "Maa Kamakhya Temple", "On Nilachal Hill; queues can be long, go early", [26.1664, 91.7055], "Kamakhya Temple Guwahati"),
  P("d1-umiam", 1, "Bara Pani (Umiam Lake)", "Motor boat or row boat ride", [25.658, 91.8936], "Umiam Lake"),
  P("d1-forest", 1, "Dense forest and winding road drive", "Long scenic stretch towards the Garo Hills", null, "", "drive"),
  P("d1-checkin", 1, "Check in · Wari Chora homestay", "Rest a while", [25.305, 90.76], "Wari Chora Meghalaya", "stay"),
  P("d1-near", 1, "Explore nearby places", "If time permits", [25.305, 90.76], "Wari Chora Meghalaya", "activity"),

  P("d2-trek", 2, "Wari Chora stream trek with guide", "Forest, bamboo groves and rocky paths", [25.308, 90.765], "Wari Chora Meghalaya"),
  P("d2-canoe", 2, "Canoe through the narrow gorges", "The signature Wari Chora experience", [25.309, 90.766], "Wari Chora Meghalaya", "activity"),
  P("d2-kayak", 2, "Boating and kayaking in the canyon", "", [25.309, 90.766], "Wari Chora Meghalaya", "activity"),
  P("d2-caves", 2, "Explore the nearby caves", "Carry a torch and grippy shoes", [25.311, 90.77], "Wari Chora caves"),

  P("d3-jadisil", 3, "Jadisil Fish Sanctuary", "", [25.32, 90.78], "Jadisil Fish Sanctuary Meghalaya"),
  P("d3-drive", 3, "Forest drive to Cherrapunji", "Longest drive of the trip (286 km): leave early", null, "", "drive"),
  P("d3-checkin", 3, "Check in · Cherrapunji hotel", "", [25.2702, 91.7323], "Cherrapunji Sohra", "stay"),
  P("d3-eco", 3, "Eco Park", "If time permits; otherwise on Day 5", [25.2913, 91.7016], "Eco Park Cherrapunji"),

  P("d4-dainthlen", 4, "Dainthlen Falls", "", [25.3133, 91.71], "Dainthlen Falls"),
  P("d4-wei", 4, "Wei Sawdong Falls", "Three-tier falls; steep steps down", [25.3203, 91.7228], "Wei Sawdong Falls"),
  P("d4-nohka", 4, "Nohkalikai Falls", "The tall plunge falls", [25.2753, 91.6867], "Nohkalikai Falls"),
  P("d4-mawsmai", 4, "Mawsmai Cave", "6 km south of Cherrapunji market", [25.2463, 91.7276], "Mawsmai Cave"),
  P("d4-bd", 4, "View of the Bangladesh plains", "Best on a clear morning", [25.248, 91.733], "Mawsmai viewpoint"),
  P("d4-arwah", 4, "Arwah Lumshynna Cave", "Fossils in the rock walls", [25.277, 91.728], "Arwah Cave Cherrapunji"),
  P("d4-seven", 4, "Seven Sisters Falls", "", [25.255, 91.729], "Seven Sisters Falls Cherrapunji"),
  P("d4-wakaba", 4, "Wakaba Falls", "", [25.303, 91.696], "Wakaba Falls"),
  P("d4-nongriat", 4, "Double-decker living root bridge, Nongriat", "Optional, not in the package. Thousands of steps down and back up from Tyrna: most of a day. Ask the driver whether it fits and that it is open; avoid Sundays (rule 3).", [25.2505, 91.6905], "Double Decker Living Root Bridge Nongriat", "optional"),

  P("d5-garden", 5, "Garden of Caves", "", [25.3263, 91.6814], "Garden of Caves Laitmawsiang"),
  P("d5-eco", 5, "Eco Park", "", [25.2913, 91.7016], "Eco Park Cherrapunji"),
  P("d5-mawly", 5, "Mawlynnong village", "Cleanest village in Asia (2003)", [25.2017, 91.9166], "Mawlynnong"),
  P("d5-riwai", 5, "Living root bridge, Riwai", "Short trek from Mawlynnong", [25.2026, 91.905], "Living Root Bridge Riwai"),
  P("d5-rock", 5, "Balancing rock", "A boulder balanced on a small stone", [25.199, 91.917], "Balancing Rock Mawlynnong"),
  P("d5-bd", 5, "Bangladesh plains view, Mawlynnong", "On the Indo-Bangla border", [25.2, 91.9185], "Mawlynnong sky view"),
  P("d5-camp", 5, "Check in · Shnongpdeng river camp", "Night by the Umngot river (rule 10)", [25.1878, 92.0089], "Shnongpdeng", "stay"),

  P("d6-umngot", 6, "Boating on the Umngot river, Dawki", "Before noon for the clearest water (rule 6)", [25.1866, 92.0175], "Umngot River Dawki", "activity"),
  P("d6-jaflong", 6, "Jaflong view point", "Border view towards Bangladesh", [25.182, 92.024], "Dawki bridge"),
  P("d6-water", 6, "Snorkelling, kayaking, cliff jump, zip line", "Paid at the spot, not in the package", [25.1878, 92.0089], "Shnongpdeng", "activity"),
  P("d6-krang", 6, "Krang Suri Falls", "Turquoise pool; life jacket to swim", [25.2657, 92.163], "Krang Suri Falls"),
  P("d6-shillong", 6, "Check in · Shillong hotel", "New Year’s Eve in Shillong", [25.576, 91.8825], "Police Bazar Shillong", "stay"),

  P("d7-wards", 7, "Ward’s Lake", "", [25.5762, 91.887], "Wards Lake Shillong"),
  P("d7-mawphlang", 7, "Mawphlang Sacred Grove", "Take nothing out of the forest", [25.4462, 91.7546], "Mawphlang Sacred Grove"),
  P("d7-laitlum", 7, "Laitlum Canyons", "Edge-of-the-world views", [25.463, 91.965], "Laitlum Canyons"),
  P("d7-umiam", 7, "Bara Pani (Umiam Lake), second visit", "Quality time by the lake", [25.658, 91.8936], "Umiam Lake"),
  P("d7-ghy", 7, "Check in · Guwahati hotel", "", [26.1445, 91.7362], "Guwahati", "stay"),

  P("d8-dep", 8, "Drop · Guwahati airport / railway station", "", [26.1061, 91.5859], "Lokpriya Gopinath Bordoloi International Airport", "activity"),
].map((p, i) => ({ ...p, order: i }));

export const CHECK_CATS = ["Before we go", "Documents and money", "Clothes for the cold", "Footwear", "Health and hygiene", "Gadgets", "Day bag and eco kit", "Water days (Wari Chora, Dawki, Krang Suri)"];

const C = (cat, text, note = "") => ({ cat, text, note });
export const CHECKLIST = [
  C("Before we go", "Send exact arrival and departure times to the agent", "Asked for in the package"),
  C("Before we go", "Pay 40% booking amount (₹34,600)"),
  C("Before we go", "Confirm which hotel option is booked in each town", "Rule 4: Christmas to New Year is peak season"),
  C("Before we go", "Shillong hotel: near Police Bazaar, with parking for the Ertiga?", "Rule 9"),
  C("Before we go", "Everyone joins this app with the trip passcode"),
  C("Before we go", "Download the offline map in the Map tab, on Wi-Fi"),
  C("Before we go", "Save driver’s and agent’s numbers in phones"),
  C("Before we go", "Decide on the optional Nongriat root bridge trek (Day 4)", "Rule 3"),
  C("Documents and money", "Government photo ID for every person", "Hotels ask; border areas like Dawki may have checks"),
  C("Documents and money", "Flight / train tickets, both ways"),
  C("Documents and money", "Package confirmation and hotel vouchers (offline copy)"),
  C("Documents and money", "Cash: at least ₹5,000, in small notes", "Rule 8: entry fees, parking, boating aren’t included"),
  C("Documents and money", "UPI app working + one backup debit card"),
  C("Clothes for the cold", "Thermal inner wear (top and bottom)"),
  C("Clothes for the cold", "Fleece or sweater"),
  C("Clothes for the cold", "Windproof / waterproof jacket"),
  C("Clothes for the cold", "Woollen cap, gloves, muffler"),
  C("Clothes for the cold", "Plenty of socks + a dry spare pair every day", "Rule 10"),
  C("Clothes for the cold", "Nightwear and a warm layer for the river camp"),
  C("Footwear", "Trekking shoes with good grip", "Rule 10: wet steps at falls, caves and root bridges"),
  C("Footwear", "Floaters or sandals for water and camp"),
  C("Health and hygiene", "Personal medicines (enough for 8 days + spare)"),
  C("Health and hygiene", "Motion sickness tablets", "Long winding drives on Days 1 and 3"),
  C("Health and hygiene", "First aid: plasters, antiseptic, pain relief, ORS"),
  C("Health and hygiene", "Sunscreen, lip balm, moisturiser"),
  C("Health and hygiene", "Mosquito repellent"),
  C("Health and hygiene", "Toilet paper, wet wipes, sanitiser"),
  C("Gadgets", "Phone chargers + power banks (charged every night)"),
  C("Gadgets", "Torch or headlamp", "Mawsmai, Arwah and Wari Chora caves"),
  C("Gadgets", "Waterproof phone pouch"),
  C("Gadgets", "Car charger / cable for the drive"),
  C("Day bag and eco kit", "Refillable water bottle for each person", "Rule 2"),
  C("Day bag and eco kit", "Garbage bag in the car", "Rule 10: carry your trash out"),
  C("Day bag and eco kit", "Small daypack"),
  C("Day bag and eco kit", "Snacks for long drives (Days 1 and 3)"),
  C("Day bag and eco kit", "Umbrella or light raincoat"),
  C("Water days (Wari Chora, Dawki, Krang Suri)", "Quick-dry clothes + a change of clothes"),
  C("Water days (Wari Chora, Dawki, Krang Suri)", "Swimwear for Dawki / Krang Suri"),
  C("Water days (Wari Chora, Dawki, Krang Suri)", "Small towel"),
  C("Water days (Wari Chora, Dawki, Krang Suri)", "Plastic bags for wet clothes"),
].map((c, i) => ({ ...c, order: i }));

// The 10 rules (as given) + how each one plays out on this exact itinerary.
export const RULES = [
  { t: "Start your day early", b: "Begin sightseeing by 7–8 AM. In December, daylight is short and it gets dark around 4:30–5 PM. Complete outdoor sightseeing before sunset.",
    ours: "Each day page shows that day’s sunrise and sunset. Days 1 and 3 are 217 km and 286 km drives: leave by 7 AM." },
  { t: "Stay hydrated", b: "Carry sufficient drinking water and keep drinking throughout the day. Cold weather can make you forget to hydrate.",
    ours: "Hardest walking: the Wari Chora stream trek (Day 2), the Cherrapunji falls steps (Day 4) and the Riwai trek (Day 5)." },
  { t: "Check attraction closing days", b: "Plan your visit to Double Decker Living Root Bridge (Nongriat) carefully. Avoid Sundays and Christmas. Confirm local trek availability before travelling.",
    ours: "Nongriat isn’t in the package. It’s added to Day 4 (Tue 29 Dec: not a Sunday, after Christmas) as optional. Confirm with the driver." },
  { t: "Book accommodation in advance", b: "Book hotels and camps in Shillong, Cherrapunji (Sohra), Dawki and Mawlynnong early, especially during Christmas and New Year.",
    ours: "The package books every night, but lists options (“or”). Confirm the actual hotel in each town before 26 Dec." },
  { t: "Avoid risky scooter rentals", b: "Meghalaya has winding hill roads, fog, poor visibility and cold conditions. If you aren’t experienced riding on mountain roads, hire a taxi instead.",
    ours: "Covered: the Ertiga and driver run the whole route." },
  { t: "Visit Dawki first", b: "When covering Dawki, Mawlynnong and Riwai, visit Dawki first, preferably before noon, for clear river views and boating. Then go to Mawlynnong and the Riwai Living Root Bridge.",
    ours: "The itinerary does Mawlynnong first (Day 5) but sleeps at Shnongpdeng, right on the Umngot. So Day 6 morning boating is easy before noon: be on the water by 8–9 AM." },
  { t: "Don’t party every night in Shillong", b: "Avoid late-night partying every day. You need early mornings to cover places, as travelling between attractions can take 3–4 hours.",
    ours: "Only one night in Shillong, and it’s New Year’s Eve. Day 7 still has Ward’s Lake, Mawphlang, Laitlum and the 99 km drive." },
  { t: "Carry enough cash", b: "Keep at least ₹5,000 in cash for entry fees, parking, boating and small local expenses. Don’t depend entirely on UPI or ATMs.",
    ours: "Entry fees aren’t in the package, and Dawki water sports are paid on the spot. For 7 people, plan for more than ₹5,000 in total." },
  { t: "Choose hotels strategically", b: "In Shillong, prefer accommodation near Police Bazaar to reduce traffic and commuting time. Check parking availability before booking, especially if travelling by car.",
    ours: "Shillong options are Mocahm, Treebo Staying Center or Velvet Stay: ask which is booked, and whether there’s parking." },
  { t: "Pack properly and plan enough days", b: "Carry comfortable shoes with good grip, enough socks and a garbage bag. Use public toilets, avoid littering and respect local villages. Plan at least 5 nights and 6 days, and consider camping at Dawki near the Bangladesh border.",
    ours: "7 nights, 8 days: more than enough. The Shnongpdeng river camp on Day 5 is the Dawki camping night. Packing list is in Checklist." },
];

// Reminder times are India time (IST, UTC+5:30).
const IST = (y, m, d, h, min = 0) => Date.UTC(y, m - 1, d, h, min) - 330 * 60000;
export const REMINDERS = [
  { text: "Send exact arrival and departure times to the agent", at: IST(2026, 12, 18, 10), day: 0 },
  { text: "Confirm hotels in every town (rule 4)", at: IST(2026, 12, 20, 10), day: 0 },
  { text: "Withdraw cash: at least ₹5,000 in small notes (rule 8)", at: IST(2026, 12, 23, 18), day: 0 },
  { text: "Download the offline map on Wi-Fi", at: IST(2026, 12, 24, 20), day: 0 },
  { text: "Pack: grippy shoes, socks, garbage bag, warm layers (rule 10)", at: IST(2026, 12, 25, 19), day: 0 },
  { text: "Pay 50% balance on arrival (₹43,250)", at: IST(2026, 12, 26, 9), day: 1 },
  { text: "Long drive today: leave by 7 AM, carry snacks and water", at: IST(2026, 12, 26, 6, 30), day: 1 },
  { text: "Wari Chora trek: start by 7–8 AM, carry water and torch", at: IST(2026, 12, 27, 6, 30), day: 2 },
  { text: "286 km to Cherrapunji: leave right after breakfast", at: IST(2026, 12, 28, 6, 30), day: 3 },
  { text: "Falls day: out by 7 AM, back before sunset", at: IST(2026, 12, 29, 6, 30), day: 4 },
  { text: "Mawlynnong + Riwai, then river camp: early start", at: IST(2026, 12, 30, 7), day: 5 },
  { text: "Dawki boating before noon: on the water by 8–9 AM (rule 6)", at: IST(2026, 12, 31, 7), day: 6 },
  { text: "NYE in Shillong: early start tomorrow (rule 7)", at: IST(2026, 12, 31, 21), day: 6 },
  { text: "Pay final 10% to the agent (₹8,650)", at: IST(2027, 1, 1, 9), day: 7 },
  { text: "Confirm tomorrow’s flight / train time with the driver", at: IST(2027, 1, 1, 19), day: 7 },
  { text: "Check rooms for chargers and IDs before leaving", at: IST(2027, 1, 2, 7), day: 8 },
];

export const PAYMENTS = [
  { id: "pay40", label: "40% at booking", amount: 34600 },
  { id: "pay50", label: "50% on arrival (26 Dec)", amount: 43250 },
  { id: "pay10", label: "10% on the second-last day (1 Jan)", amount: 8650 },
];

export const INCLUDED = ["Private transfers, point to point", "Hotels on double occupancy", "Sightseeing as per itinerary", "Driver / guide for the whole trip", "Fuel, car hire and hotel parking", "Breakfast on 3 days", "E-invite"];
export const EXCLUDED = ["Air fare", "Meals other than the 3 breakfasts", "Entry fees", "Personal expenses", "Anything not listed as included"];
