/* ---------- Settings (tweak freely) ---------- */
const CFG = {
  perRound: 7, seconds: 25,
  max: 8000,                                      // score at the end of the ruler (the last stage); a great game can go beyond it
  worth: [1],                                     // one right answer per question. [1, .5, .25] would allow three: the best one in full, the others for less
  zoom: 3,                                        // how much closer the next scene starts (it zooms out from this to 1)
  bonus: 5,                                       // seconds added by a right answer, if a question allows more than one
  autoNextMs: 1500, readMs: 5000,                 // auto "Next" after a question ends; longer when there is a fact to read
  gainMs: 2500, badMs: 3500,                      // how long "+score tier" stays, and how long "does not fit" stays at least
  guardMs: 650,                                   // a button that just changed its meaning ignores taps for this long (double taps)
  checkMs: 8000,                                  // the longest wait for Wikipedia per answer; the clock stands still meanwhile
  steps: [0, 300, 700, 1200, 1800, 2500, 3400, 4600, 6000, 8000], // score needed to reach map stages 1..10
};
const SIZES = [["~10⁻³⁵ m", -35], ["~10⁻²⁰ m", -20], ["~10⁻¹⁰ m", -10], ["~10⁻⁵ m", -5], ["~1 m", 0],
               ["~10³ m", 3], ["~10⁶ m", 6], ["~10¹² m", 12], ["~10¹⁵ m", 15], ["~10²⁰ m", 20]]; // [label, exponent of metres]
const $ = id => document.getElementById(id);
const TIERS = window.PHYSILLION_TIERS || {};
let lang = "en", sound = true, ac, score = 0, stage = -1, round = [], qi = 0, left = 0, last = 0, timer, live = false, adv, gt;
// First visit: follow the browser/system language (Korean -> Korean, anything else -> English). A language picked in the menu is remembered and wins.
const sysLang = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase().startsWith("ko") ? "ko" : "en";
try { lang = localStorage.pcLang || sysLang; sound = localStorage.pcSound !== "off"; } catch (e) { lang = sysLang; }
if (!Object.hasOwn(I18N, lang)) lang = "en";
const today = () => new Date().toISOString().slice(0, 10); // UTC day: the DAILY questions change at the same moment for everyone
const myDay = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }; // the day on the calendar of the player: counts for the streak
const now = () => performance.now(), wait = ms => new Promise(ok => setTimeout(ok, ms)); // now() does not jump when somebody changes the computer clock
const ownSeed = new URLSearchParams(location.search).get("seed"); // ?seed=anything = a set of questions to share with friends
let seed = ownSeed || today();
const t = k => I18N[lang][k];

/* ---------- Popularity (average monthly Wikipedia views) -> rarity tier (thresholds in rarity.js) ---------- */
const tierFor = v => Object.values(TIERS).sort((a, b) => b.minViews - a.minViews).find(x => v >= x.minViews);

function rarity(title, views, q, cap) { // the tier of a right answer; cap = the most points it can get (half names)
  const low = (a, b) => b && b.points < a.points ? b : a;
  if ((q.common || []).includes(title)) return tierFor(Infinity); // too obvious
  const s = q.tiers && Object.keys(q.short).find(k => q.short[k] === title), c = s && Object.keys(q.tiers).find(k => q.tiers[k].split(" ").includes(s));
  if (c) return TIERS[c];
  const e = Library.entry(title), k = e && (window.PHYSILLION_KNOWN || {})[e.who ? "people" : "things"], m = k && k.find(x => e.fame >= x[0]);
  const T = low(tierFor(views ?? 20000), m && TIERS[m[1]]); // popularity unknown: rather common
  return cap && T.points > cap ? Object.values(TIERS).filter(x => x.points <= cap).sort((a, b) => b.points - a.points)[0] : T;
}
/* ---------- Seeded random: the DAILY game has the same questions for everyone on the same day ---------- */
function rng(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
  h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); let a = (h ^ h >>> 16) >>> 0;
  return () => { a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a);
    x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; };
}

/* ---------- Sound ---------- */
const wake = () => { if (sound) try { ac = ac || new AudioContext(); if (ac.state !== "running") ac.resume(); } catch (e) {} }; // iPhones only play sound after a tap
["touchend", "click", "keydown"].forEach(e => addEventListener(e, wake));
function beep(f, d = .12, type = "sine") {
  if (!sound) return;
  try { ac = ac || new AudioContext(); const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.12, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + d);
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + d); } catch (e) {}
}
const NOTES = { 5: 523.25, 4: 587.33, 3: 659.25, 2: 783.99, 1: 880 }; // C D E G A: pentatonic climb as time runs out
function mallet(f, d = .55) { // soft marimba-like note: fundamental + two quickly fading overtones
  if (!sound) return;
  try { ac = ac || new AudioContext(); const t0 = ac.currentTime, g = ac.createGain();
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.22, t0 + .008); g.gain.exponentialRampToValueAtTime(.001, t0 + d);
    g.connect(ac.destination);
    [[1, 1], [4, .25], [10, .08]].forEach(([m, a]) => { const o = ac.createOscillator(), h = ac.createGain();
      o.frequency.value = f * m; h.gain.value = a; o.connect(h); h.connect(g); o.start(t0); o.stop(t0 + d); }); } catch (e) {}
}
const soundLabel = () => document.querySelectorAll(".snd").forEach(b => b.innerHTML = t(sound ? "soundOn" : "soundOff"));
document.querySelectorAll(".snd").forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => { // (mousedown: the answer box keeps the focus, and a phone its keyboard)
  sound = !sound; try { localStorage.pcSound = sound ? "on" : "off"; } catch (e) {} soundLabel(); wake(); beep(600); }; });

/* ---------- Map (zooming out): one picture per stage from backgrounds.js; a plain gradient while none is set ---------- */
const BG = window.PHYSILLION_BACKGROUNDS || {};
const bgUrl = i => { const p = (BG[i + 1] || "").trim(); return p && !/(^|\/)\.[a-z]+$/i.test(p) ? encodeURI(p) : ""; }; // "backgrounds/.png" = not set yet
const grad = i => `radial-gradient(circle at 50% 45%,hsl(${240 - i * 24} 55% ${14 + i * 3.5}%),hsl(${240 - i * 24} 60% 5%))`;
$("map").innerHTML = SIZES.map((s, i) => `<div class="layer" style="z-index:${20 - i};background:${grad(i)}"><div class="pic"></div></div>`).join("");
function loadBg(l, i) { // picture is fetched when its stage is within 2 stages ahead; it fades in once loaded (no pop)
  if (l.dataset.on) return; l.dataset.on = 1;
  const u = bgUrl(i); if (!u) return;
  const img = new Image();
  img.onload = () => { const pic = l.firstChild; pic.style.backgroundImage = `url("${u}")`; requestAnimationFrame(() => pic.classList.add("on")); };
  img.src = u;
}

/* ---------- Ruler: ONE logarithmic length scale, 10^-35 m .. 10^20 m. The pin follows the score (0..max) ---------- */
const sup = n => String(n).replace(/-/g, "⁻").replace(/\d/g, d => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);
let logRow = "";
for (let e = -35; e <= 20; e++) { const M = e % 5 === 0;
  logRow += `<u class="${M ? "M" : ""}" style="left:${(e + 35) / 55 * 100}%">${M ? `<small class="${e % 10 ? "o" : ""}">10${sup(e)}</small>` : ""}</u>`; }
$("ruler").innerHTML = `<div class="log"><i id="fill"></i><em id="pin">0</em>${logRow}</div><p id="cap"></p><p id="rl"></p>`;
const rl = () => $("rl").textContent = `${t("stage")} ${stage + 1} · ${t("stages")[stage]} · ${SIZES[stage][0]}`;
const pinPct = s => Math.min(1, s / CFG.max) * 100;              // the pin moves at constant speed along the ruler
function setScore(s) {
  score = s; let st = 0; CFG.steps.forEach((x, i) => { if (s >= x) st = i; });
  const p = pinPct(s);
  $("fill").style.width = p + "%"; $("pin").style.left = p + "%"; $("pin").textContent = s; $("score").textContent = s;
  if (st !== stage) {
    const prev = stage;
    if (stage >= 0) beep(660 + st * 60, .3);
    stage = st; if (typeof Critters !== "undefined") Critters.setStage(st + 1); // background characters follow the stage
    const Z = CFG.zoom; // Smooth zoom-out: the new scene fades in ON TOP, zooming from Z to 1, over the old scene, which is then hidden
    [...$("map").children].forEach((l, i) => {
      const d = i - st, S = l.style; clearTimeout(l._t);
      if (d > 1) { S.visibility = "hidden"; S.opacity = 0; S.transform = `scale(${Z})`; S.zIndex = 1; if (d === 2) loadBg(l, i); return; } // far ahead: not drawn, picture pre-fetched
      if (i === st) {
        if (S.visibility === "hidden") { S.transition = "none"; S.opacity = 0; S.transform = `scale(${Z})`; void l.offsetWidth; S.transition = ""; } // start zoomed-in and transparent
        S.visibility = "visible"; S.zIndex = 30; S.opacity = 1; S.transform = "scale(1)"; loadBg(l, i);
      } else if (d === 1) { S.visibility = "visible"; S.zIndex = 1; S.opacity = 0; S.transform = `scale(${Z})`; loadBg(l, i); } // next scene waits
      else { // previous scene: stays full-size underneath (so the screen never goes dark), hidden once the new one is fully in
        S.zIndex = i === prev ? 29 : 20;
        l._t = setTimeout(() => S.visibility = "hidden", 2100);
      }
    });
    rl();
  }
}

/* ---------- Language ---------- */
const tierList = () => Object.values(TIERS).sort((a, b) => a.points - b.points).map(x => `${lang === "ko" ? x.ko : x.name} ${x.points}`).join(" · ");
function applyLang() {
  document.documentElement.lang = lang; document.title = t("title");
  document.querySelectorAll("[data-i]").forEach(e => e.innerHTML = t(e.dataset.i).replace("{tiers}", tierList()));
  $("ans").placeholder = t("ph"); $("lang").value = lang; $("cap").textContent = t("scale").replace("{m}", CFG.max);
  $("seed").textContent = `${t("seed")}: ${seed}`;
  soundLabel(); if (stage >= 0) rl(); renderAcct();
}
$("lang").onchange = e => { lang = e.target.value; try { localStorage.pcLang = lang; } catch (x) {} applyLang(); };

/* ---------- Popups: the button, Escape, the phone's Back button and a tap next to them close them ---------- */
const POPS = ["modal", "library", "board", "loginbox"], openPop = () => POPS.filter(id => !$(id).hidden).pop();
const hold = () => { try { if (!history.state?.open) history.pushState({ open: 1 }, ""); } catch (e) {} }; // so that Back closes something instead of leaving the site
let backing = false; // our own history.back() is under way: never call it twice, that would leave the site
const release = () => { try { if (!backing && history.state?.open && !openPop() && document.body.dataset.s === "home") { backing = true; history.back(); } } catch (e) {} };
let opener = null, poppedAt = -1e9, shownAt = -1e9; // when the last popup / screen appeared: the second tap of a double tap must not hit what is new there
function popup(id, focus) {
  if (!openPop()) opener = document.activeElement; $(id).hidden = false; poppedAt = now(); hold();
  const c = $(id).querySelector(".card"); c.scrollTop = 0; (focus ? $(focus) : c).focus({ preventScroll: true });
}
function unpop(id = openPop()) { if (!id) return; $(id).hidden = true; shownAt = now(); if (!openPop() && opener) { opener.focus({ preventScroll: true }); opener = null; } release(); }
POPS.forEach(id => { $(id).addEventListener("click", e => { if (now() - poppedAt > CFG.guardMs && (e.target === $(id) || e.target.closest("[data-close]"))) unpop(id); }); $(id).querySelector(".card").tabIndex = -1; });
addEventListener("keydown", e => {
  const id = openPop(); if (e.key === "Escape") return id ? unpop(id) : document.body.dataset.s === "game" ? leave() : undefined;
  if (e.key !== "Tab" || !id) return; // Tab stays inside the popup
  const f = [...$(id).querySelectorAll("button,input,select,a[href]")].filter(x => x.offsetParent), a = document.activeElement, i = f.indexOf(a);
  if (f.length && (i < 0 || (e.shiftKey ? i === 0 : i === f.length - 1))) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); }
});
addEventListener("popstate", () => { // Back
  const id = openPop(), s = document.body.dataset.s; if (backing) { backing = false; if (id || s !== "home") hold(); return; } // that was us, not the player
  if (id) { unpop(id); if (s !== "home") hold(); } else if (s === "game") { if (!leave()) hold(); } else if (s === "end") home();
});

/* ---------- Game flow ---------- */
const show = s => { document.body.dataset.s = s; $(s).scrollTop = 0; shownAt = now(); };
addEventListener("click", e => { if (now() - shownAt < CFG.guardMs && e.target.closest(".screen button,.screen a")) { e.preventDefault(); e.stopPropagation(); } }, true);
function home() { // back to the start screen, from anywhere
  clearInterval(timer); clearTimeout(adv); live = false; round = []; queue = []; stay(); $("ans").blur(); Board.end(null); seed = ownSeed || today(); show("home"); applyLang(); release();
}
document.addEventListener("visibilitychange", () => { if (!document.hidden && document.body.dataset.s === "home" && seed !== (ownSeed || today())) { seed = today(); applyLang(); } }); // the page was open overnight
let leaving = 0, leaveT;
const stay = () => { clearTimeout(leaveT); delete $("quit").dataset.sure; };
function leave() { // leaving a running game takes two taps (and not a double tap)
  if ($("quit").dataset.sure) { if (now() - leaving < 400) return false; home(); return true; }
  leaving = now(); $("quit").dataset.sure = t("sure"); leaveT = setTimeout(stay, 3500); return false;
}
let seen = []; try { const x = JSON.parse(localStorage.getItem("physillion.seen")); if (Array.isArray(x)) seen = x; } catch (e) {}
function fresh(pool) { // questions not asked in recent games come first, so a new game never repeats the last one
  const n = CFG.perRound, last = seen.slice(-n), unseen = pool.filter(q => !seen.includes(q.en));
  const again = unseen.length < n, pick = (again ? [...unseen, ...pool.filter(q => seen.includes(q.en) && !last.includes(q.en)), ...pool.filter(q => last.includes(q.en))] : unseen).slice(0, n);
  seen = [...(again ? last : seen), ...pick.map(q => q.en)]; // every question had its turn: start over
  try { localStorage.setItem("physillion.seen", JSON.stringify(seen)); } catch (e) {}
  return pick;
}
let starting = false, playDay = "";
async function begin(rand) { // PLAY and DAILY. The list of answers has to be there before the clock starts (it loads while the start screen is open)
  if (starting) return; if (Library.ready()) return start(rand);
  const b = $(document.body.dataset.s === "end" ? "again" : rand ? "play" : "rand"), label = b.textContent;
  starting = true; b.classList.add("wait"); b.textContent = "…";
  await Promise.race([Library.load().catch(() => {}), wait(CFG.checkMs)]); // without it the game still works: then Wikipedia decides alone
  starting = false; b.classList.remove("wait"); b.textContent = label; if (!openPop()) start(rand);
}
function start(rand) { // rand = true: new random questions every time; false: the daily game
  const pool = [...(window.PHYSILLION_QUESTIONS || [])].sort((a, b) => a.en < b.en ? -1 : 1);
  if (!pool.length) return alert("No questions found. Check questions.js");
  seed = ownSeed || today(); playDay = myDay(); // the page may have been open since yesterday
  const r = rng(rand ? Math.random() + ":" + Date.now() : seed);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  round = (rand ? fresh(pool) : pool.slice(0, CFG.perRound)).map(q => ({ ...q, q: q.en }));
  daily = !rand && seed === today(); ranked = rand || daily; bestTier = []; answered = []; // only today's seeded game counts for the streak
  Board.end(null); stay(); clearTimeout(adv); qi = 0; stage = -1; setScore(0); show("game"); hold(); ask();
}
// hits = right answers to this question, base = score before it, said = typed text -> what it counted as, queue = answers still to be checked, job = the check that is running
let hits = [], base = 0, said = new Map(), rejected = "", refusal = "", badAt = 0, typedAt = 0, endedAt = 0, queue = [], job = null, busyAt = 0, guard = 0, closed = false;
function ask() {
  hits = []; base = score; said = new Map(); rejected = refusal = ""; badAt = 0; queue = []; live = true; closed = false; clearTimeout(adv);
  const r = round[qi];
  $("qn").innerHTML = `<i>${t("q")}</i> ${qi + 1}/${round.length}`;
  $("prompt").textContent = lang === "ko" && r.ko ? r.ko : r.q;
  $("chips").innerHTML = ""; $("fact").innerHTML = ""; say(""); $("game").scrollTop = 0;
  const i = $("ans"); i.classList.remove("off"); i.value = ""; if (!openPop()) i.focus({ preventScroll: true }); nextLabel(true);
  left = CFG.seconds * 1000; last = now(); tick.s = 0;
  clearInterval(timer); timer = setInterval(tick, 200); tick();
}
function tick() { // "left" = time remaining
  const n = now(), gone = n - last; last = n;
  if (job && n - busyAt < CFG.checkMs) return; // the clock waits while an answer is being checked
  if (left) { left = Math.max(0, left - gone); if (!left) endedAt = n; }
  const s = Math.ceil(left / 1000);
  $("timer").textContent = s + "s"; $("timer").classList.toggle("fast", s <= 5); $("tbar").style.width = left / CFG.seconds / 10 + "%";
  if (left > 0 && left < 5000 && tick.s !== s) { tick.s = s; mallet(NOTES[s]); }
  if (!left && !(waiting() && n - typedAt < 800 && n - endedAt < 2500)) timeUp(); // a word that is being typed may still be finished
}
async function timeUp() { // whatever is still in the box counts
  clearInterval(timer); const Q = round[qi]; if (waiting()) submit(); closed = true; $("ans").classList.add("off"); nextLabel();
  if (job) await Promise.race([job, wait(CFG.checkMs)]);
  if (live && round[qi] === Q) finish();
}
const waiting = () => { const v = $("ans").value.trim(); return !!v && v !== rejected; }; // text that was not checked yet
function nextLabel(anew) { // the button is "Enter", "Skip", "Next" or "Results"
  const b = $("next"), k = !live ? (qi >= round.length - 1 ? "results" : "next") : waiting() ? "enter" : job ? "check" : "skip";
  if (anew || (k !== b.dataset.k && k !== "enter" && k !== "check")) guard = now() + CFG.guardMs; // ignore the second tap of a double tap
  b.dataset.k = k; b.textContent = t(k);
}
function finish() {
  if (!live) return;
  live = false; queue = []; clearInterval(timer); $("ans").classList.add("off"); nextLabel(true);
  clearTimeout(adv); adv = setTimeout(advance, hits.length ? CFG.readMs : $("gain").textContent ? CFG.badMs : CFG.autoNextMs); // the button presses itself
}
function advance() {
  clearTimeout(adv); if (live || !round.length) return;
  if (++qi < round.length) return ask();
  $("final").textContent = score; $("ans").blur();
  $("reach").textContent = t("reach").replace("{n}", stage + 1).replace("{s}", t("stages")[stage]);
  show("end"); beep(880, .4); endScreen(); myAnswers(); Board.end(ranked ? { board: daily ? "daily" : "random", day: daily ? seed : null, score } : null); Library.examples(round, answered);
}
const safe = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"); // text -> safe to put in HTML
function say(html, color, ms, note) { // feedback line under the box; without ms it stays; note = a sentence, not points
  const g = $("gain"); clearTimeout(gt); g.innerHTML = html; g.style.color = color || "var(--dim)"; g.classList.toggle("note", !!note); g.classList.remove("pop");
  if (ms) { void g.offsetWidth; g.classList.add("pop"); gt = setTimeout(() => g.innerHTML = "", ms); }
}
function bad(msg, typed, retry) { // the message stays until something new is typed; retry = the same text may be sent once more
  const el = $("ans"); if (typed && live && !el.value && !queue.length) { el.value = typed; el.select(); } // keep the text, so a mistake can be fixed
  rejected = retry ? "" : typed || ""; refusal = msg; badAt = now(); nextLabel();
  el.classList.add("bad"); setTimeout(() => el.classList.remove("bad"), 350);
  say(msg, "#ff9c9c", 0, true); beep(160, .18, "sawtooth");
}
const wikiLink = title => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
const factLine = h => `${safe(h.about)} <a href="${wikiLink(h.title)}" target="_blank" rel="noopener">Wikipedia</a>`;
const worth = () => hits.map(h => h.T.points).sort((a, b) => b - a).reduce((s, p, i) => s + Math.round(p * CFG.worth[i]), 0); // the best answer in full, the next ones for less
function drawHits() { // every answer keeps the points it brought when it was found, so they always add up to the score
  $("chips").innerHTML = hits.map(h => `<span style="border-color:${h.T.color}99;background:${h.T.color}22">${safe(h.title)} <b style="color:${h.T.color}">+${h.pts}</b> <i>${h.T.code}</i></span>`).join("");
}
function myAnswers() { // end screen: everything you got right, with its fact
  const all = round.flatMap(r => r.hits || []);
  $("mine").innerHTML = all.length ? `<h3>${t("yours")}</h3>` + all.map(h => `<p><b>${safe(h.title)}</b> +${h.pts}<br>${factLine(h)}</p>`).join("") : "";
}
function submit() { // take the text from the box; answers are checked one after the other, so nobody has to wait to type the next one
  const el = $("ans"), v = el.value.trim();
  if (live && !closed && v && queue.length < 5) { el.value = ""; rejected = ""; queue.push(v); if (!job) job = work().finally(() => { job = null; nextLabel(); }); }
  nextLabel(); return job;
}
async function work() { while (live && queue.length) await check(queue.shift()); }
async function check(v) { // one answer: from text to points
  const Q = round[qi], key = Wiki.plain(v); busyAt = now(); let r;
  const slow = setTimeout(() => { if (live && round[qi] === Q) say(t("checking"), "", 0, true); }, 150);
  try { r = await Promise.race([Judge.check(v, Q, hits.map(h => h.title)), wait(CFG.checkMs).then(() => ({ status: "offline" }))]); } catch (e) { console.error(e); r = { status: "offline" }; }
  clearTimeout(slow); if (round[qi] !== Q || !live) return; // too late, the game has moved on
  if (r.status === "none") return bad(t("nopage").replace("{t}", () => safe(v.slice(0, 40))), v);
  if (r.status === "offline") return bad(t("neterr"), v, true);
  if (r.status === "nofit") return bad(t(r.person && !Library.people(Q) ? "person" : "nofit").replace("{t}", () => safe(r.title)), v);
  const T = rarity(r.title, r.views, Q, r.cap), old = hits.find(h => h.title === r.title), capped = !!r.cap && rarity(r.title, r.views, Q).points > T.points;
  const had = old ? T.points <= old.T.points && old.title : key && said.get(key); if (had) return bad(t("dup").replace("{t}", () => safe(had)));
  said.set(key, r.title); const hit = old || { title: r.title, about: r.about, pts: 0 }; hit.T = T; // the full name after half of it: the same answer, now for all its points
  if (!old) { hits.push(hit); (answered[qi] = answered[qi] || []).push(r.title); Library.found(r.title); }
  Q.hits = hits; if (!bestTier[qi] || T.points > bestTier[qi].points) bestTier[qi] = T; // rarest answer of this question
  const total = base + worth(), gain = total - score; hit.pts += gain; drawHits(); $("fact").innerHTML = factLine(hit); $("fact").dataset.t = hit.title;
  say(`<b>+${gain}</b> <i>${T.code} · ${lang === "ko" ? T.ko : T.name}${capped ? " · " + t("more") : ""}</i>`, T.color, capped ? CFG.badMs : CFG.gainMs);
  beep(380 + T.points / 3); setScore(total); rejected = refusal = "";
  Wiki.fact(r.title).then(a => { if (a) { hit.about = a; if (round[qi] === Q && $("fact").dataset.t === hit.title) $("fact").innerHTML = factLine(hit); else if (document.body.dataset.s === "end" && round.includes(Q)) myAnswers(); } }).catch(() => {});
  if (hits.length >= CFG.worth.length) return finish(); // this question is full
  if (left > 0) { left = Math.min(CFG.seconds * 1000, left + CFG.bonus * 1000); last = now(); }
}
$("ans").onkeydown = e => {
  if (e.key !== "Enter" || e.repeat) return; // a key that is held down counts once
  if (e.isComposing) return void setTimeout(submit, 50); // Korean IME safe
  if (live && $("ans").value.trim()) return waiting() ? void submit() : bad(refusal, rejected); // the same refused text again: only say it again
  if (now() > guard + CFG.guardMs) press(); // nothing typed: Enter is the button
};
$("ans").oninput = () => {
  if (!live || closed) return void ($("ans").value = ""); typedAt = now();
  if (badAt && now() - badAt > CFG.badMs) { badAt = 0; say(""); } nextLabel();
};
function press() { // the button: with text in the box it sends it; with an empty box it ends the question
  if (live && waiting()) return submit();
  if (now() < guard || (live && job)) return;
  if (live) finish(); else advance();
}
$("next").onclick = press;
$("next").onmousedown = $("quit").onmousedown = e => e.preventDefault(); // the answer box keeps the focus, and a phone its keyboard
addEventListener("keydown", e => { // typing always goes into the box, even after a click somewhere else
  if (live && e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey && !openPop() && !/^(INPUT|SELECT)$/.test(document.activeElement.tagName)) $("ans").focus({ preventScroll: true });
});
$("play").onclick = () => begin(true);
$("rand").onclick = () => begin(false); // the DAILY button
$("again").onclick = () => begin(true);
$("home2").onclick = home; $("quit").onclick = leave;
$("info").onclick = () => popup("modal");
/* ---------- Accounts, streak and sharing ---------- */
let ranked = false, daily = false, bestTier = [], answered = []; // answered[i] = titles found in question i
function renderAcct() {
  const u = Account.user(); $("login").textContent = t(u ? "logout" : "login");
  if (!u) { $("who").textContent = ""; return; }
  const s = Account.stats(myDay());
  $("who").textContent = `👤 ${u} · ` + t("streak").replace("{n}", s.streak).replace("{b}", s.best);
}
function shareText() { // "Today's Physillion score: 0300  🟥🟧⬜⬛⬛⬛⬛"  (one square per question = rarest answer found)
  const sq = round.map((_, i) => bestTier[i] ? (bestTier[i].emoji || "🟦") : "⬛").join("");
  const line = t(daily ? "shareDaily" : "shareOther").replace("{s}", String(score).padStart(4, "0")).replace("{b}", sq);
  return /^https?:$/.test(location.protocol) ? line + "\n" + location.origin + location.pathname : line;
}
async function endScreen() {
  const text = shareText();
  $("sharetext").textContent = text;
  $("xBtn").href = "https://twitter.com/intent/tweet?text=" + encodeURIComponent(text);
  $("shareBtn").hidden = !navigator.share;
  const el = $("streakEnd"); el.textContent = "";
  if (!daily) return;
  if (Account.user()) {
    const r = await Account.recordDaily(playDay, score);
    el.textContent = t("streakEnd").replace("{n}", r.streak); renderAcct();
  } else el.innerHTML = `<button class="ghost" id="loginHint">${t("loginHint")}</button>`;
}
async function copyText(text) { // -> did it work?
  try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
  const a = document.createElement("textarea"); let ok = false; a.value = text; document.body.appendChild(a); a.select();
  try { ok = document.execCommand("copy"); } catch (x) {} a.remove(); return ok;
}
const openLogin = () => { $("uname").placeholder = t("unamePh"); $("loginmsg").textContent = ""; popup("loginbox", "uname"); };
async function doLogin() {
  const n = await Account.login($("uname").value); if (!n) { $("loginmsg").textContent = t("lbname"); return $("uname").focus(); }
  $("uname").value = ""; unpop("loginbox"); renderAcct();
  if (document.body.dataset.s === "end") endScreen(); // log in after a game: save its streak now
}
$("login").onclick = async () => { if (Account.user()) { await Account.logout(); renderAcct(); } else openLogin(); };
$("loginGo").onclick = doLogin;
$("uname").onkeydown = e => { if (e.key === "Enter" && !e.isComposing) doLogin(); };
$("streakEnd").onclick = e => { if (e.target.id === "loginHint") openLogin(); };
$("shareBtn").onclick = () => navigator.share({ text: shareText() }).catch(() => {});
$("copyBtn").onclick = async () => {
  const b = $("copyBtn"), ok = await copyText(shareText()); b.textContent = t(ok ? "copied" : "copyno"); setTimeout(() => b.textContent = t("copy"), ok ? 1500 : 3500);
  if (!ok) getSelection().selectAllChildren($("sharetext")); // ready for a long press or Ctrl+C
};

/* ---------- Init ---------- */
setScore(0); applyLang();
const ver = $("ver"); if (ver) ver.textContent = "v" + (window.PHYSILLION_VERSION || "?") + "\n" + (window.PHYSILLION_BUILD || "");
