/* library.js - the browsable library, and the "You could have said" examples on the end screen.
   The list itself is in library-data.js (from Wikidata, CC0). It is big, so it is only loaded when needed.
   It never decides whether an answer is right: Wikipedia still does that (wiki.js). It only helps to work out what a
   misspelled answer was meant to be (rescue).
   A question in questions.js can point at the library with  lib: { ... }
     cat: "eq"        one of the categories in library-data.js     land: "de fr"   physicists from these countries
     flag: "n" / "w"  Nobel laureates in Physics / women           born: [a, b]    physicists born in these years
     desc: "a|b"      physicists whose description matches         name: "effect$" entries whose name matches
     list: "A|B|C"    just these names */
const Library = (() => {
  const KEY = "physillion.found", PAGE = 60;
  let run = 0, all = null, loading = null, got = new Set(), shown = PAGE;
  try { got = new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch (e) {}
  const plain = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const bare = title => plain(title.replace(/\s*\([^)]*\)$/, ""));
  const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

  function load() { // fetch library-data.js once
    return loading = loading || new Promise((ok, no) => {
      const s = document.createElement("script"); s.src = "library-data.js"; s.onerror = () => { loading = null; no(new Error("library-data.js")); };
      s.onload = () => {
        all = PEOPLE.map(([name, fame, born, land, flags, desc, title]) => ({ name, title: title || name, fame, born, land: land.split(" "), flags, desc, who: true, cats: [] }))
          .concat(THINGS.map(([name, fame, cats, desc, alias, title]) => ({ name, title: title || name, fame, desc, alias: alias ? alias.split("|") : [], cats: cats.split(" "), land: [], flags: "" })))
          .sort((a, b) => b.fame - a.fame);
        ok(all);
      };
      document.head.appendChild(s);
    });
  }
  const entry = title => (all || []).find(e => e.title === title);
  function match(l) { // lib: {...} of a question -> entries, most famous first
    if (!l || !all) return [];
    if (l.list) return l.list.split("|").map(n => all.find(e => !e.who && (e.title === n || e.name === n)) || { name: n.replace(/ \(.*/, ""), title: n, desc: "", fame: 0 });
    const lands = l.land && l.land.split(" "), re = (l.desc || l.name) && new RegExp(l.desc || l.name, "i");
    return all.filter(e => l.cat ? e.cats.includes(l.cat) : l.name ? !e.who && re.test(e.name)
      : e.who && (!lands || lands.some(c => e.land.includes(c))) && (!l.flag || e.flags.includes(l.flag)) && (!l.born || e.born && e.born >= l.born[0] && e.born <= l.born[1]) && (!l.desc || re.test(e.desc)));
  }
  const link = (n, title = n) => `<a href="https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}" target="_blank" rel="noopener">${esc(n)}</a>`;

  function found(title) { got.add(bare(title)); try { localStorage.setItem(KEY, JSON.stringify([...got])); } catch (e) {} }
  async function examples(round, answered) { // end screen: a well-known, a middling and a rare answer for each question
    const box = $("could"); box.innerHTML = "";
    const mine = ++run, cand = [];
    try {
      await load();
      round.forEach((r, i) => { // a few of each, from well-known to rare
        const have = (answered[i] || []).map(bare), m = match(r.lib).filter(e => !have.includes(bare(e.name))), n = Math.min(m.length, 400);
        const at = (a, b) => m[Math.min(m.length - 1, Math.floor(n * (a + Math.random() * (b - a))))];
        if (n) [...new Set([at(0, .1), at(.1, .25), at(.25, .45), at(.45, .7), at(.7, 1)])].forEach(e => cand.push({ i, e, title: e.title, keys: r.keywords }));
      });
      const good = await Wiki.verify(cand); if (mine !== run) return; // only show answers the game would accept
      const rows = round.map((r, i) => { const p = good.filter(x => x.i === i).slice(0, 3);
        return p.length ? `<p><b>${esc(lang === "ko" && r.ko ? r.ko : r.q)}</b><br>${p.map(x => link(x.e.name, x.title)).join(" · ")}</p>` : ""; }).join("");
      if (rows) box.innerHTML = `<h3>${t("could")}</h3>` + rows;
    } catch (e) {} // offline or busy: the end screen simply has no examples
  }

  /* ---------- Misspelled answers ("Enstien", "Shrodinger") and surnames alone ("Curie") ---------- */
  const TAIL = / (effect|laws?|equations?|principle|constant|number|theorem|experiment|paradox|telescope)$/i;
  function names(e) { // every way to say this entry, ready to compare
    if (e.keys) return e.keys;
    const own = [e.name, e.title.replace(/\s*\([^)]*\)$/, ""), ...(e.alias || [])], w = e.name.split(" ");
    const part = e.who ? [w.slice(-1)[0], w.slice(-2).join(" ")] : TAIL.test(e.name) ? [e.name.replace(TAIL, "")] : [];
    return e.keys = { own: own.map(Wiki.plain), any: [...new Set([...own, ...part].map(Wiki.plain))] };
  }
  const people = q => !!q.lib && !q.lib.cat && !q.lib.name && !q.lib.list;
  const FROM = /^(de|da|di|du|del|della|der|den|des|le|la|van|von|ter|ten|el|al|ibn|bin|zu)$/i;
  function surnameOnly(text, title, q) { // "Smith" or "de Broglie" for a person whose name is longer
    const w = text.trim().split(/\s+/), full = title.replace(/\s*\([^)]*\)$/, "").split(" ");
    return people(q) && full.length > 1 && (w.length === 1 || FROM.test(w[0])) && Wiki.plain(text) !== Wiki.plain(full.join(""));
  }
  function exact(text, q) { // "Europa" in the moon question means Europa (moon): the page title of that entry, or undefined
    const a = Wiki.plain(text); return a ? match(q.lib).find(e => names(e).own.includes(a))?.title : undefined;
  }
  async function rescue(text, q, r) { // r = what Wikipedia said to the text as typed; returns a better result if there is one
    const a = Wiki.plain(text); if (a.length < 3 || /[가-힣]/.test(text)) return r;
    try { await load(); } catch (e) {}
    const known = (all || []).some(e => names(e).own.includes(a)); // spelled right, just not an answer here: Proton is not a typo
    const real = r.status === "nofit" && Wiki.plain(r.title) === a; // some other page has exactly this name: be careful
    const max = known ? 0 : Math.min(Wiki.allowed(a.length), real ? 1 : 9);
    const near = match(q.lib).map(e => ({ e, d: Math.min(...names(e).any.map(b => Wiki.gap(a, b, max))) }))
      .filter(x => x.d < Infinity).sort((x, y) => x.d - y.d || y.e.fame - x.e.fame).slice(0, 5);
    return await Wiki.pick(near.map(x => x.e.title), q.keywords) || (max && await Wiki.similar(text, q.keywords, max)) || r;
  }

  function draw() {
    const q = (window.PHYSILLION_QUESTIONS || [])[$("libpick").value], f = plain($("libfind").value.trim());
    const rows = (q ? match(q.lib) : all).filter(e => (!$("libmine").checked || got.has(bare(e.name))) && (!f || plain(e.name + " " + e.desc).includes(f)));
    $("libn").textContent = t("libn").replace("{p}", PEOPLE.length.toLocaleString()).replace("{t}", THINGS.length.toLocaleString()).replace("{r}", rows.length.toLocaleString());
    $("librows").innerHTML = rows.slice(0, shown).map(e => `<li>${got.has(bare(e.name)) ? "⭐ " : ""}<b>${link(e.name, e.title)}</b><small>${esc(e.desc || "")}</small></li>`).join("") || `<li>${t("libnone")}</li>`;
    $("libmore").hidden = rows.length <= shown;
  }
  async function open() {
    $("library").hidden = false; $("libn").textContent = "…";
    try { await load(); } catch (e) { $("libn").textContent = t("neterr"); return; }
    const keep = $("libpick").value;
    $("libpick").innerHTML = `<option value="">${t("liball")}</option>` + (window.PHYSILLION_QUESTIONS || []).map((q, i) => q.lib ? `<option value="${i}">${esc(lang === "ko" ? q.ko : q.en)}</option>` : "").join("");
    $("libpick").value = keep; $("libfind").placeholder = t("libfind"); shown = PAGE; draw();
  }
  $("libbtn").onclick = open;
  $("libclose").onclick = () => $("library").hidden = true;
  $("libfind").oninput = $("libpick").onchange = $("libmine").onchange = () => { shown = PAGE; draw(); };
  $("libmore").onclick = () => { shown += PAGE; draw(); };
  return { found, examples, match, load, rescue, entry, exact, surnameOnly };
})();
