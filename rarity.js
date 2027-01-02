/* "emoji" = the square used in the shared result (U white, R blue, L orange, F purple, M red, O gold; no answer = black).
   RARITY TIERS - edit points / names / colors / thresholds here.
   Rarity comes from Wikipedia popularity: average monthly page views of the English article (last 60 days; library-data.js: adjusted to a whole year).
   A page gets the first tier (from the top) whose minViews it reaches. The less popular, the rarer.
   Two things can overrule that: PHYSILLION_KNOWN below, and  common / tiers  of a question in questions.js. */
window.PHYSILLION_TIERS = {
  U: { code: "U", name: "Unique",    ko: "유니크", points: 50,   minViews: 40000, color: "#aab8d6", emoji: "⬜" },
  R: { code: "R", name: "Rare",      ko: "희귀",   points: 150,  minViews: 15000,  color: "#4fc3f7", emoji: "🟦" },
  L: { code: "L", name: "Legendary", ko: "전설",   points: 400,  minViews: 6000,  color: "#ffb547", emoji: "🟧" },
  F: { code: "F", name: "Fabled",    ko: "설화",   points: 1000, minViews: 2500,   color: "#d779ff", emoji: "🟪" },
  M: { code: "M", name: "Mythic",    ko: "신화",   points: 1500, minViews: 1000,   color: "#ff5470", emoji: "🟥" },
  O: { code: "O", name: "One in a Physillion", ko: "Physillion 분의 일", points: 2000, minViews: 0, color: "#ffffff", emoji: "🟨" }
};

/* Everyday things (Solid, Second, Proton) are obvious answers even though few people look them up. What gives them away is
   the number of Wikipedia languages that have a page about them (the second number in library-data.js):
   with at least this many languages, an answer can not score more than that tier. */
window.PHYSILLION_KNOWN = {
  people: [[150, "U"], [120, "R"]],
  things: [[150, "U"], [110, "R"], [85, "L"]]
};