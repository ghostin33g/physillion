/* ---------- Settings (tweak freely) ---------- */
const CFG = {
  perRound: 7, seconds: 25,
  max: 14000,                                     // score at the end of the ruler (the last stage); a great game can go beyond it
  worth: [1, .5, .25, .1, .1],                    // your best answer to a question counts in full, the 2nd best half, ... then the question is full
  surname: { points: 400, fame: 110 },            // a surname alone is enough up to this many points, or for people with a page in this many languages
  zoom: 3,                                        // how much closer the next scene starts (it zooms out from this to 1)
  bonus: 5,                                       // seconds added by each correct answer (never above the starting time)
  autoNextMs: 1000, readMs: 3000,                 // auto "Next" after a question ends; longer when there is a fact to read
  gainMs: 1300,                                   // how long "+score tier" stays visible
  steps: [0, 300, 800, 1500, 2500, 3800, 5500, 7500, 10000, 14000], // score needed to reach map stages 1..10
};
const SIZES = [["~10⁻³⁵ m", -35], ["~10⁻²⁰ m", -20], ["~10⁻¹⁰ m", -10], ["~10⁻⁵ m", -5], ["~1 m", 0],
               ["~10³ m", 3], ["~10⁶ m", 6], ["~10¹² m", 12], ["~10¹⁵ m", 15], ["~10²⁰ m", 20]]; // [label, exponent of metres]
const $ = id => document.getElementById(id);
const TIERS = window.PHYSILLION_TIERS || {};
let lang = "en", sound = true, ac, score = 0, stage = -1, round = [], qi = 0, found = [], left = 0, last = 0, timer, live = false, adv, gt;
// First visit: follow the browser/system language (Korean -> Korean, anything else -> English). A language picked in the menu is remembered and wins.
const sysLang = ((navigator.languages && navigator.languages[0]) || navigator.language || "").toLowerCase().startsWith("ko") ? "ko" : "en";
try { lang = localStorage.pcLang || sysLang; sound = localStorage.pcSound !== "off"; } catch (e) { lang = sysLang; }
if (!I18N[lang]) lang = "en";
const seed = new URLSearchParams(location.search).get("seed") || new Date().toISOString().slice(0, 10); // UTC day
const t = k => I18N[lang][k];

/* ---------- Popularity (average monthly Wikipedia views) -> rarity tier (thresholds in rarity.js) ---------- */
const tierFor = v => Object.values(TIERS).sort((a, b) => b.minViews - a.minViews).find(x => v >= x.minViews);

function rarity(title, views, q) { // the tier of a right answer
  const low = (a, b) => b && b.points < a.points ? b : a;
  if ((q.common || []).includes(title)) return tierFor(Infinity); // too obvious
  const s = q.tiers && Object.keys(q.short).find(k => q.short[k] === title), c = s && Object.keys(q.tiers).find(k => q.tiers[k].split(" ").includes(s));
  if (c) return TIERS[c];
  const e = Library.entry(title), k = e && (window.PHYSILLION_KNOWN || {})[e.who ? "people" : "things"], m = k && k.find(x => e.fame >= x[0]);
  return low(tierFor(views), m && TIERS[m[1]]);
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
const soundLabel = () => document.querySelectorAll(".snd").forEach(b => b.textContent = t(sound ? "soundOn" : "soundOff"));
document.querySelectorAll(".snd").forEach(b => b.onclick = () => {
  sound = !sound; try { localStorage.pcSound = sound ? "on" : "off"; } catch (e) {} soundLabel(); beep(600); });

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
  logRow += `<u class="${M ? "M" : ""}" style="left:${(e + 35) / 55 * 100}%">${M ? `<small>10${sup(e)}</small>` : ""}</u>`; }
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
  $("ans").placeholder = t("ph"); $("lang").value = lang; $("cap").textContent = t("scale");
  $("seed").textContent = `${t("seed")}: ${seed}`;
  soundLabel(); if (stage >= 0) rl(); renderAcct();
}
$("lang").onchange = e => { lang = e.target.value; try { localStorage.pcLang = lang; } catch (x) {} applyLang(); };

/* ---------- Game flow ---------- */
const show = s => document.body.dataset.s = s;
let seen = []; try { seen = JSON.parse(localStorage.getItem("physillion.seen")) || []; } catch (e) {}
function fresh(pool) { // questions not asked in recent games come first, so a new game never repeats the last one
  const n = CFG.perRound, last = seen.slice(-n), unseen = pool.filter(q => !seen.includes(q.en));
  const again = unseen.length < n, pick = (again ? [...unseen, ...pool.filter(q => seen.includes(q.en) && !last.includes(q.en)), ...pool.filter(q => last.includes(q.en))] : unseen).slice(0, n);
  seen = [...(again ? last : seen), ...pick.map(q => q.en)]; // every question had its turn: start over
  try { localStorage.setItem("physillion.seen", JSON.stringify(seen)); } catch (e) {}
  return pick;
}
function start(rand) { // rand = true: new random questions every time; false: the daily game
  const pool = [...(window.PHYSILLION_QUESTIONS || [])].sort((a, b) => a.en < b.en ? -1 : 1);
  if (!pool.length) return alert("No questions found. Check questions.js");
  const r = rng(rand ? Math.random() + ":" + Date.now() : seed);
  for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pool[i], pool[j]] = [pool[j], pool[i]]; }
  Library.load().catch(() => {}); // ready for misspelled answers
  round = (rand ? fresh(pool) : pool.slice(0, CFG.perRound)).map(q => ({ q: q.en, ko: q.ko, keywords: q.keywords, lib: q.lib, short: q.short, common: q.common, tiers: q.tiers }));
  daily = !rand && seed === today(); ranked = rand || daily; bestTier = []; answered = []; // only today's seeded game counts for the streak
  qi = 0; stage = -1; setScore(0); show("game"); ask();
}
function ask() {
  found = []; hits = []; base = score; rejected = ""; live = true; clearTimeout(adv);
  const r = round[qi];
  $("qn").textContent = `${t("q")} ${qi + 1}/${round.length}`;
  $("prompt").textContent = lang === "ko" && r.ko ? r.ko : r.q;
  $("chips").innerHTML = ""; $("gain").innerHTML = ""; $("fact").innerHTML = "";
  const i = $("ans"); i.disabled = false; i.value = ""; i.focus(); nextLabel();
  left = CFG.seconds * 1000; last = Date.now();
  clearInterval(timer); timer = setInterval(tick, 200); tick();
}
function tick() { // "left" = time remaining
  const n = Date.now(); if (busy && n - busyAt < 5000) { last = n; return; } // the clock waits while an answer is being checked
  left = Math.max(0, left - (n - last)); last = n;
  const s = Math.ceil(left / 1000);
  $("timer").textContent = s + "s"; $("tbar").style.width = left / CFG.seconds / 10 + "%";
  if (left > 0 && left < 5000 && tick.s !== s) { tick.s = s; mallet(NOTES[s]); }
  if (!left) timeUp();
}
async function timeUp() { // whatever is still in the box counts
  clearInterval(timer); const Q = round[qi]; $("ans").disabled = true;
  if (pending) await pending;
  if (live && round[qi] === Q && waiting()) await submit();
  if (live && round[qi] === Q) finish();
}
const waiting = () => { const v = $("ans").value.trim(); return v && v !== rejected; }; // text that was not checked yet
const nextLabel = () => { if (live) $("next").textContent = t(waiting() ? "enter" : "done"); };
function finish() {
  if (!live) return;
  live = false; clearInterval(timer); $("ans").disabled = true;
  $("next").textContent = t(qi === round.length - 1 ? "results" : "next");
  clearTimeout(adv); adv = setTimeout(advance, hits.length ? CFG.readMs : CFG.autoNextMs); // second button fires by itself
}
function advance() {
  clearTimeout(adv);
  if (++qi >= round.length) {
    $("final").textContent = score;
    $("reach").textContent = t("reach").replace("{n}", stage + 1).replace("{s}", t("stages")[stage]);
    show("end"); beep(880, .4); endScreen(); myAnswers(); Board.end(ranked ? { board: daily ? "daily" : "random", day: daily ? seed : null, score } : null); Library.examples(round, answered); return;
  }
  ask();
}
const safe = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";"); // text -> safe to put in HTML
function say(html, color, keep) { // feedback line under the input
  const g = $("gain"); g.innerHTML = html; g.style.color = color || "var(--dim)";
  g.classList.remove("pop"); void g.offsetWidth; if (!keep) g.classList.add("pop");
  clearTimeout(gt); if (!keep) gt = setTimeout(() => g.innerHTML = "", CFG.gainMs);
}
function bad(msg, typed) {
  const el = $("ans"); if (typed && live && !el.value) { el.value = typed; el.select(); } // keep the text, so a mistake can be fixed
  rejected = typed || ""; nextLabel();
  el.classList.add("bad"); setTimeout(() => el.classList.remove("bad"), 350);
  say(msg, "#ff8a8a"); beep(160, .18, "sawtooth");
}
let busy = false, busyAt = 0, pending = null, rejected = "", hits = [], base = 0; // hits = right answers to this question, base = score before it
const submit = () => pending || (pending = check().finally(() => pending = null));
const wiki = title => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;
const factLine = h => `${safe(h.about)} <a href="${wiki(h.title)}" target="_blank" rel="noopener">Wikipedia</a>`;
function drawHits() { // best answer first; returns what they are worth together
  hits.sort((a, b) => b.T.points - a.T.points).forEach((h, i) => h.pts = Math.round(h.T.points * CFG.worth[i]));
  $("chips").innerHTML = hits.map(h => `<span style="border-color:${h.T.color}99;background:${h.T.color}22">${safe(h.title)} <b style="color:${h.T.color}">+${h.pts}</b> <i>${h.T.code}</i></span>`).join("");
  return hits.reduce((s, h) => s + h.pts, 0);
}
function myAnswers() { // end screen: everything you got right, with its fact
  const all = round.flatMap(r => r.hits || []);
  $("mine").innerHTML = all.length ? `<h3>${t("yours")}</h3>` + all.map(h => `<p><b>${safe(h.title)}</b> +${h.pts}<br>${factLine(h)}</p>`).join("") : "";
}
async function check() { // look the answer up on Wikipedia
  if (!live) return;
  const el = $("ans"), v = el.value.trim(); if (!v) return;
  el.value = ""; busy = true; busyAt = Date.now(); nextLabel(); const Q = round[qi];
  say(t("check"), "", true);
  try {
    const short = Q.short || {}, key = Object.keys(short).find(k => k.toLowerCase() === v.toLowerCase()); // "Au" -> "Gold"
    await Promise.race([Library.load().catch(() => {}), new Promise(ok => setTimeout(ok, 3000))]); // names and points need the library
    const known = key ? short[key] : Library.exact(v, Q);
    let r = await Wiki.check(known || v, Q.keywords);
    if (known && !key && r.status !== "ok") r = await Wiki.check(v, Q.keywords);
    if (r.status !== "ok" && !key) r = await Library.rescue(v, Q, r); // small spelling mistakes are fine
    if (round[qi] !== Q || !live) return;
    if (r.status === "none") return bad(t("nopage"), v);
    if (r.status === "nofit") return bad(t("nofit").replace("{t}", () => safe(r.title)), v);
    if (found.includes(r.title)) return bad(t("dup"));
    const T = rarity(r.title, r.views, Q), c = T.color;
    if (!key && T.points > CFG.surname.points && Library.surnameOnly(v, r.title, Q) && !(Library.entry(r.title)?.fame >= CFG.surname.fame))
      return bad(t("whichone").replace("{t}", () => safe(v)), v); // Smith: there are many
    found.push(r.title); (answered[qi] = answered[qi] || []).push(r.title); Library.found(r.title);
    if (!bestTier[qi] || T.points > bestTier[qi].points) bestTier[qi] = T; // rarest answer of this question
    const hit = { title: r.title, about: r.about, T }; hits.push(hit); Q.hits = hits;
    const total = base + drawHits(), gain = total - score; $("fact").innerHTML = factLine(hit);
    say(`<b>+${gain}</b> <i>${T.code} · ${lang === "ko" ? T.ko : T.name}</i>`, c);
    beep(380 + T.points / 3); setScore(total); rejected = "";
    if (hits.length >= CFG.worth.length) return finish(); // this question is full
    if (left > 0) { left = Math.min(CFG.seconds * 1000, left + CFG.bonus * 1000); last = Date.now(); }
  } catch (e) { if (round[qi] === Q && live) bad(t("neterr"), v); }
  finally { busy = false; }
}
$("ans").onkeydown = e => { if (e.key === "Enter") e.isComposing ? setTimeout(submit, 50) : submit(); }; // Korean IME safe
$("ans").oninput = nextLabel;
$("next").onclick = async () => { // with text in the box it submits; with an empty box it ends the question
  if (!live) return advance();
  if (waiting()) { await submit(); if (live) $("ans").focus(); return; }
  const Q = round[qi]; if (pending) await pending;
  if (live && round[qi] === Q) finish();
};
$("play").onclick = () => start(true);
$("rand").onclick = () => start(false); // the DAILY button
$("again").onclick = () => start(true);
$("info").onclick = () => $("modal").hidden = false;
$("close").onclick = () => $("modal").hidden = true;

/* ---------- Accounts, streak and sharing ---------- */
let ranked = false, daily = false, bestTier = [], answered = []; // answered[i] = titles found in question i
const today = () => new Date().toISOString().slice(0, 10); // UTC day, same as the seed
function renderAcct() {
  const u = Account.user(); $("login").textContent = t(u ? "logout" : "login");
  if (!u) { $("who").textContent = ""; return; }
  const s = Account.stats(today());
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
    const r = await Account.recordDaily(seed, score);
    el.textContent = t("streakEnd").replace("{n}", r.streak); renderAcct();
  } else el.innerHTML = `<button class="ghost" id="loginHint">${t("loginHint")}</button>`;
}
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); }
  catch (e) { const a = document.createElement("textarea"); a.value = text; document.body.appendChild(a); a.select();
    try { document.execCommand("copy"); } catch (x) {} a.remove(); }
}
const openLogin = () => { $("loginbox").hidden = false; $("uname").placeholder = t("unamePh"); $("uname").focus(); };
async function doLogin() {
  const n = await Account.login($("uname").value); if (!n) return;
  $("loginbox").hidden = true; $("uname").value = ""; renderAcct();
  if (document.body.dataset.s === "end") endScreen(); // log in after a game: save its streak now
}
$("login").onclick = async () => { if (Account.user()) { await Account.logout(); renderAcct(); } else openLogin(); };
$("loginGo").onclick = doLogin;
$("loginX").onclick = () => $("loginbox").hidden = true;
$("uname").onkeydown = e => { if (e.key === "Enter" && !e.isComposing) doLogin(); };
$("streakEnd").onclick = e => { if (e.target.id === "loginHint") openLogin(); };
$("shareBtn").onclick = () => navigator.share({ text: shareText() }).catch(() => {});
$("copyBtn").onclick = async () => { await copyText(shareText()); const b = $("copyBtn"); b.textContent = t("copied"); setTimeout(() => b.textContent = t("copy"), 1500); };

/* ---------- Init ---------- */
setScore(0); applyLang();
const ver = $("ver"); if (ver) ver.textContent = "v" + (window.PHYSILLION_VERSION || "?") + "\n" + (window.PHYSILLION_BUILD || "");
