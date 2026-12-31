/* library.js - the browsable library, and the "You could have said" examples on the end screen.
   The list itself is in library-data.js (from Wikidata, CC0). It is big, so it is only loaded when needed.
   It never decides whether an answer is right: Wikipedia still does that (wiki.js).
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
          .concat(THINGS.map(([name, fame, cats, desc, alias, title]) => ({ name, title: title || name, fame, desc, cats: cats.split(" "), land: [], flags: "" })))
          .sort((a, b) => b.fame - a.fame);
        ok(all);
      };
      document.head.appendChild(s);
    });
  }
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
  }  function draw() {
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
  return { found, examples, match, load };
})();
