/* library.js - thousands of known answers. They decide right away, without internet, whether an answer fits (judge.js), fill the
   browsable library, and give the "You could have said" examples on the end screen.
   The list itself is in library-data.js (from Wikidata, CC0). It is big, so it is only loaded when needed.
   A question in questions.js points at its part of the library with  lib: { ... }
     cat: "eq law"    categories in library-data.js (any of them)  more: "thr"     these count too, but are never shown as examples ("eq+" always does for "eq")
     list: "A|B|C"    also these names (Wikipedia page titles)     land: "de fr"   physicists from these countries
     flag: "n"/"w"/"a"  Nobel laureates in Physics / women / astronomers   born: [a, b]  physicists born in these years */
const Library = (() => {
  const KEY = "physillion.found", PAGE = 60;
  let all = null, loading = null, shown = PAGE; const got = new Set();
  const simple = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const bare = title => title.replace(/\s+\([^)]*\)$/, ""); // (not for X(3872), that is its real name)

  function load() { // fetch library-data.js once
    return loading = loading || new Promise((ok, no) => {
      const s = document.createElement("script"); s.src = "library-data.js?v=" + (window.PHYSILLION_VERSION || "");
      s.onerror = () => { loading = null; s.remove(); no(new Error("library-data.js did not load")); };
      s.onload = () => {
        all = PEOPLE.map(([name, fame, views, born, land, flags, desc, title]) => { const [own, part = ""] = land.split("|"); return { name, title: title || name, fame, views, born, land: own.split(" "), partly: part.split(" "), flags, desc, who: true, cats: [] }; })
          .concat(THINGS.map(([name, fame, views, cats, desc, alias, title]) => ({ name, title: title || name, fame, views, desc, alias: alias ? alias.split("|") : [], cats: cats.split(" "), land: [], flags: "" })))
          .sort((a, b) => b.fame - a.fame);
        for (const e of all) { if (!byTitle.has(e.title)) byTitle.set(e.title, e); if (e.who) keys(e).last.forEach(n => surnames.set(n, (surnames.get(n) || 0) + 1)); }
        ok(all);
      };
      document.head.appendChild(s);
    });
  }
  const byTitle = new Map(), surnames = new Map(), main = new WeakMap(), wide = new WeakMap(); // looked up often, so worked out once
  const entry = title => byTitle.get(title);
  const people = q => !!q.lib && !q.lib.cat && !q.lib.list; // does the question ask for a person?
  const split = (s, by) => (s || "").split(by).filter(Boolean);
  const isOne = (e, l, all) => e.who && (all || !e.flags.includes("x")) && (!l.land || l.land.split(" ").some(c => e.land.includes(c) || (all && e.partly.includes(c)))) && (!l.flag || e.flags.includes(l.flag))
    && (!l.born || !!e.born && e.born >= l.born[0] && e.born <= l.born[1]);
  function match(l) { // lib: {...} of a question -> its entries, most famous first
    if (!l || !all) return []; if (main.has(l)) return main.get(l);
    const cats = split(l.cat, " "), names = split(l.list, "|");
    const L = all.filter(cats.length || names.length ? e => !e.who && (cats.some(c => e.cats.includes(c)) || names.includes(e.title)) : e => isOne(e, l));
    main.set(l, L); return L;
  }
  function accept(q) { // everything that counts for a question: match(), then the "more" ones (or people who are better known for something else)
    if (!q.lib || !all) return []; if (wide.has(q.lib)) return wide.get(q.lib);
    const L = match(q.lib), S = new Set(L), more = [...split(q.lib.more, " "), ...split(q.lib.cat, " ").map(c => c + "+")], not = q.not || [];
    const W = [...L, ...all.filter(e => !S.has(e) && (people(q) ? isOne(e, q.lib, true) : !e.who && more.some(c => e.cats.includes(c))))].filter(e => !not.includes(e.title));
    wide.set(q.lib, W); return W;
  }
  const has = (title, q) => accept(q).some(e => e.title === title);

  /* ---------- Finding an answer: the exact name, the name without its last word ("hall" for Hall effect), a surname, or a spelling mistake ---------- */
  const SAME = { "1st": "first", "2nd": "second", "3rd": "third", "0th": "zeroth", centre: "center", metre: "meter", litre: "liter", fibre: "fiber", colour: "color", aluminium: "aluminum", sulphur: "sulfur", caesium: "cesium", programme: "program", grey: "gray", tunnelling: "tunneling", dioptre: "diopter", catalogue: "catalog" };
  const SPECIAL = { "ß": "ss", "ø": "o", "ł": "l", "đ": "d", "æ": "ae", "œ": "oe", "ı": "i", "þ": "th", "ð": "d" };
  const words = s => s.toLowerCase().replace(/[ßøłđæœıþð]/g, c => SPECIAL[c]).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/['’ʼ`´ʹ]s?(?=[^\p{L}]|$)/gu, "").replace(/['’ʼ`´ʹʻ]/g, "")
    .split(/[^\p{L}\p{N}]+/u).filter(Boolean).map(w => SAME[w] || w).map(w => w.length > 3 && /[^su]s$/.test(w) ? w.slice(0, -1) : w).map(w => SAME[w] || w); // "Newton's laws of motion" -> newton law of motion
  const HONOR = new Set("sir lord dr prof professor mr mrs ms madame baron saint st the".split(" ")), TAIL = /^(jr|sr|ii|iii|iv|\d+)$/, FROM = new Set("de da di du del della der den des le la van von ter ten el al ibn bin zu dos".split(" "));
  const LITTLE = "the a an of and in for on to with by from at as", types = new WeakMap(), VAGUE = new Set("physic physics physicist physical science scientist scientific energy number thing".split(" ")); // never enough as half of a name
  const ready = () => !!all;
  function type(q) { // words that only repeat the question, from its forms: "hall" is as good as "Hall effect", but "effect" alone is no answer
    if (!types.has(q.lib)) types.set(q.lib, new Set(words(LITTLE + " " + (q.forms || "").replace(/\*['’]s/g, " ").replace(/[*|()]/g, " ")))); return types.get(q.lib);
  }

  function keys(e) { // every way to say an entry, ready to compare
    if (e.keys) return e.keys;
    const own = [...new Set([e.name, bare(e.title), ...(e.alias || [])].flatMap(n => /^\(?\d+\)? \p{Lu}/u.test(n) ? [n, n.replace(/^\(?\d+\)? /, "")] : n))]; // 4 Vesta = Vesta
    const k = { own: new Set(own.flatMap(n => [n, n.replace(/^(the|an?) /i, "")]).map(Wiki.plain).filter(Boolean)), W: own.map(words).filter(w => w.length), last: new Set() };
    if (e.who) for (const n of [e.name, bare(e.title)]) { // surnames: Curie, Joliot-Curie, de Broglie, Thales (of Miletus)
      const w = words(n.replace(/ (of|the) .*/, "").replace(/,.*(?= \S+$)/, "")).filter(x => !HONOR.has(x)); while (w.length > 1 && TAIL.test(w[w.length - 1])) w.pop(); if (!w.length) continue;
      k.last.add(w[w.length - 1]); if (w.length > 2) k.last.add(w.slice(-2).join(" ")); const f = w.findIndex(x => FROM.has(x)); if (f > 0) k.last.add(w.slice(f).join(" "));
      if (/-\S+$/.test(n)) k.last.add(words(n.split(" ").pop().split("-")[0]).join(" "));
    }
    return e.keys = k;
  }
  function given(N, w) { // typed name N = full name w? "Robert Oppenheimer", "JJ Thomson", "R. Feynman", "Joseph John Thomson"
    if (N[N.length - 1] !== w[w.length - 1]) return false;
    const f = w.slice(0, -1), g = N.slice(0, -1).flatMap(x => x.length === 2 && !f.includes(x) ? [...x] : [x]); let i = 0;
    return g.every(x => { while (i < f.length && !(f[i] === x || f[i][0] === x || f[i] === x[0] || (x.length > 2 && f[i].startsWith(x)))) i++; return i++ < f.length; });
  }
  const best = (L, have, how) => L.length ? { e: L.find(e => !have.includes(e.title)) || L[0], how } : null; // the most famous one that was not said yet
  function find(text, q, have = []) { // -> { e, how: "name" | "surname" | "first" | "part" } or null
    text = text.replace(/^(the|an?)\s+(?=\S)/i, ""); const L = accept(q), a = Wiki.plain(text), T = words(text); if (!a || !T.length || !L.length) return null;
    const same = w => w.length === T.length && w.every((x, i) => x === T[i]);
    const r = best(L.filter(e => keys(e).own.has(a) || keys(e).W.some(same)), have, "name"); if (r) return r;
    if (people(q)) {
      const N = T.filter(x => !HONOR.has(x)), n = N.join(" "); if (!N.length) return null;
      return best(L.filter(e => keys(e).last.has(n)), have, "surname") || (N.length > 1 && best(L.filter(e => keys(e).W.some(w => given(N, w))), have, "name"))
        || (N.length === 1 && best(L.filter(e => e.fame >= 110 && keys(e).W.some(w => w[0] === n)), have, "first")) || null;
    }
    const ty = type(q), core = T.filter(x => !ty.has(x)), n = core.join(""); if (n.length < 2) return null;
    const inside = w => core.every(x => w.includes(x)), rest = w => w.filter(x => !ty.has(x)), scientist = core.length === 1 && surnames.has(n);
    return best(L.filter(e => keys(e).W.some(w => inside(w) && rest(w).length === core.length)), have, "name")
      || (n.length > 2 && !core.every(x => VAGUE.has(x)) && best(L.filter(e => keys(e).W.some(w => inside(w) && (scientist || n.length / rest(w).join("").length > .42))), have, "part")) || null; // half of a name: a scientist ("newton") or most of the name
  }
  function known(text) { const a = Wiki.plain(text), T = words(text).join(" "); return (all || []).find(e => keys(e).own.has(a) || e.who && T.includes(" ") && keys(e).W.some(w => w.join(" ") === T)); } // spelled right, whatever it is
  const namesakes = e => surnames.get([...keys(e).last][0]) || 0; // how many people in the library share this surname
  const surname = name => words(name.replace(/ (of|the) .*/, "")).filter(x => !TAIL.test(x)).pop() || "";
  function near(text, q, have = [], strict) { // spelling mistakes; strict = the word is a real one, so be careful
    if (!q.lib || !all) return null;
    const a = Wiki.plain(text), max = Math.min(Wiki.allowed(a.length), strict ? 1 : 9), ty = type(q); if (a.length < 4 || !max) return null;
    let r = null;
    for (const e of accept(q)) { // most famous first
      if (strict && e.fame < 40) continue;
      const k = keys(e), names = [...k.own, ...(e.who ? [] : k.W.map(w => w.filter(x => !ty.has(x)).join("")).filter(x => x.length > 3))]; // "hall" of Hall effect
      const d1 = Math.min(...names.map(b => strict && a.length < 7 && a[0] !== b[0] ? Infinity : Wiki.gap(a, b, max))), d2 = e.who ? Math.min(...[...k.last].map(b => Wiki.gap(a, b.replace(/ /g, ""), max))) : Infinity, d = Math.min(d1, d2);
      if (d < Infinity && (!r || d < r.d)) r = { e, d, how: d2 < d1 ? "surname" : "name" };
    }
    return r;
  }

  /* ---------- End screen: a well-known, a middling and a rare answer for each question ---------- */
  const link = (n, title = n) => `<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}" target="_blank" rel="noopener">${safe(n)}</a>`;
  const star = e => got.has(e.title) || got.has(simple(bare(e.title))); // (before v1.9 only the simple name was saved)
  const read = () => { try { const g = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(g)) g.forEach(x => got.add(x)); } catch (e) {} }; // again every time: the game may be open in two tabs
  function found(title) { read(); got.add(title); try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch (e) {} }
  async function examples(round, answered) {
    const box = $("could"); box.innerHTML = "";
    try { await load(); } catch (e) { return; } // the end screen simply has no examples
    const rows = round.map((r, i) => {
      const m = match(r.lib).filter(e => !(answered[i] || []).includes(e.title) && !(r.not || []).includes(e.title)), n = Math.min(m.length, 400), at = (a, b) => m[Math.min(m.length - 1, Math.floor(n * (a + Math.random() * (b - a))))];
      return n ? `<p><b>${safe(lang === "ko" && r.ko ? r.ko : r.q)}</b><br>${[...new Set([at(0, .12), at(.15, .45), at(.5, 1)])].map(e => link(e.name, e.title)).join(" · ")}</p>` : ""; }).join("");
    if (rows) box.innerHTML = `<h3>${t("could")}</h3>` + rows;
  }

  /* ---------- The library window ---------- */
  const flat = list => list.map(w => w.replace(/oe/g, "o").replace(/ue/g, "u").replace(/ae/g, "a")); // Schroedinger = Schrödinger
  const text = e => e.hay = e.hay || [flat(words(e.name + " " + (e.alias || []).join(" "))), flat(words(e.desc || ""))].map(L => " " + L.join(" ") + " "); // [names, description], ready to search
  function draw() {
    if (!all) return; read();
    const q = (window.PHYSILLION_QUESTIONS || [])[$("libpick").value], f = flat(words($("libfind").value)); // every typed word must start a word of the entry, in any order
    const inName = e => f.every(w => text(e)[0].includes(" " + w)), rows = (q ? match(q.lib) : all).filter(e => (!$("libmine").checked || star(e)) && f.every(w => text(e).some(h => h.includes(" " + w))));
    if (f.length) rows.sort((a, b) => inName(b) - inName(a)); // names first, then descriptions
    $("libn").textContent = t("libn").replace("{p}", PEOPLE.length.toLocaleString()).replace("{t}", THINGS.length.toLocaleString()).replace("{r}", rows.length.toLocaleString());
    $("librows").innerHTML = rows.slice(0, shown).map(e => `<li>${star(e) ? "⭐ " : ""}<b>${link(e.name, e.title)}</b><small>${safe(e.desc || "")}</small></li>`).join("") || `<li>${t("libnone")}</li>`;
    $("libmore").hidden = rows.length <= shown;
  }
  async function open() {
    popup("library"); $("libn").textContent = "…";
    try { await load(); } catch (e) { $("libn").textContent = t("liberr"); return; }
    const keep = $("libpick").value;
    $("libpick").innerHTML = `<option value="">${t("liball")}</option>` + (window.PHYSILLION_QUESTIONS || []).map((q, i) => q.lib ? `<option value="${i}">${safe(lang === "ko" ? q.ko : q.en)}</option>` : "").join("");
    $("libpick").value = keep; $("libfind").placeholder = t("libfind"); shown = PAGE; draw();
  }
  $("libbtn").onclick = open;
  $("libfind").oninput = $("libpick").onchange = $("libmine").onchange = () => { shown = PAGE; draw(); $("librows").scrollTop = 0; };
  $("libmore").onclick = () => { shown += PAGE; draw(); };
  load().catch(() => {}); // while the start screen is open, so that the game does not have to wait
  return { load, ready, entry, match, accept, has, people, find, near, known, namesakes, surname, found, examples };
})();
