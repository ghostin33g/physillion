/* wiki.js - Wikipedia lookups for Physillion (runs in the browser, needs internet).
   Only used for answers the library does not know (see judge.js), and for the one-line fact after a right answer.
   Wikipedia allows about 200 lookups per minute for everybody behind one network, so an answer needs at most two:
     Wiki.look([titles])  -> the pages with exactly these titles (redirects followed), first title first
     Wiki.search(text)    -> pages whose title looks like the text; forgives spelling mistakes
     Wiki.korean(text)    -> the English pages for a Korean word (ko.wikipedia)
     Wiki.about(page)     -> one line about it          Wiki.fact(title) -> the same, looked up by title
     Wiki.views(title)    -> only its views; Wikipedia sometimes leaves them out when many pages are asked for at once
   A page is { title, desc, text, cats, views, list }: views = page views per month, from the last 60 days; list = true for a page that
   only lists other pages. If Wikipedia can not be reached (or says "too many requests") these functions throw. */
const Wiki = (() => {
  const EN = "en.wikipedia.org", KO = "ko.wikipedia.org", cache = new Map();
  const PROPS = { prop: "extracts|categories|pageprops|pageviews", exintro: 1, explaintext: 1, exlimit: "max",
    cllimit: "max", clshow: "!hidden", ppprop: "disambiguation|wikibase-shortdesc", pvipdays: 60 };

  async function get(url) {
    const c = new AbortController(), stop = setTimeout(() => c.abort(), 6000); // never wait forever
    try {
      const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw new Error("HTTP " + r.status);
      const j = await r.json(); // throws if this is not Wikipedia at all (for example the login page of a wifi)
      if (!j || j.error || !(j.query || "batchcomplete" in j || j.continue)) throw new Error("unexpected answer"); // an error is not the same as "no such page"
      return j.query || {};
    } finally { clearTimeout(stop); }
  }
  async function api(host, params) {
    const url = `https://${host}/w/api.php?` + new URLSearchParams({ action: "query", format: "json", formatversion: 2, origin: "*", redirects: 1, ...params }), t0 = performance.now();
    try { return await get(url); } catch (e) { // a hiccup: try once more, unless it took long or Wikipedia said "too many requests"
      if (performance.now() - t0 > 2000 || e.message === "HTTP 429") throw e;
      await new Promise(ok => setTimeout(ok, 700)); return get(url);
    }
  }
  const once = (key, f) => { if (!cache.has(key)) cache.set(key, f().catch(e => { cache.delete(key); throw e; })); return cache.get(key); }; // same question, same answer; errors are not remembered

  function views(p) { const v = Object.values(p.pageviews || {}).filter(x => x !== null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length * 30.4 : null; }
  function page(p) {
    const cats = (p.categories || []).map(c => c.title.replace(/^[^:]+:/, ""));
    return { title: p.title, desc: p.pageprops?.["wikibase-shortdesc"] || "", text: p.extract || "", cats, views: views(p), index: p.index,
      list: "disambiguation" in (p.pageprops || {}) || cats.some(c => /\b(surnames|given names)$/i.test(c)) || /^(lists? of|index of|outline of|timeline of|glossary of|comparison of|table of|bibliography of) /i.test(p.title) };
  }
  const usable = q => (q.pages || []).filter(p => !p.missing && !p.invalid && p.ns === 0).map(page);

  const look = titles => once("t:" + titles.join("|"), async () => {
    const q = await api(EN, { ...PROPS, titles: titles.join("|") }), to = {}, by = new Map(usable(q).map(p => [p.title, p]));
    for (const x of [...(q.normalized || []), ...(q.redirects || [])]) to[x.from] = x.to;
    const end = t => { for (let i = 0; to[t] && i < 5; i++) t = to[t]; return t; };
    return [...new Set(titles.map(end))].map(t => by.get(t)).filter(Boolean);
  });
  const search = text => once("s:" + text, async () => usable(await api(EN, { ...PROPS, generator: "search", gsrsearch: text, gsrlimit: 6, gsrenablerewrites: 1 }))
    .sort((a, b) => a.index - b.index).filter(p => close(text, p.title)));
  const korean = text => once("k:" + text, async () => {
    const L = { prop: "langlinks", lllang: "en", lllimit: "max" }, en = q => (q.pages || []).sort((a, b) => a.index - b.index).map(p => p.langlinks?.[0]?.title).filter(Boolean);
    let t = en(await api(KO, { ...L, titles: text }));
    if (!t.length) t = en(await api(KO, { ...L, generator: "search", gsrsearch: text, gsrlimit: 5 }));
    return t.length ? look(t) : [];
  });

  function about(p) { // one line about the page: its first sentence, without the (brackets)
    let s = p.text.split("\n")[0]; for (let i = 0; i < 3; i++) s = s.replace(/\s*\([^()]*\)/g, "");
    s = s.replace(/\s+([,.;])/g, "$1").replace(/\s+/g, " ").trim();
    const m = s.match(/^.{40,}?[a-z0-9\])"”][.!?](?=\s+[A-Z]|$)/); if (m) { const more = s.slice(m[0].length).match(/^\s.{20,}?[a-z0-9\])"”][.!?](?=\s+[A-Z]|$)/); s = m[0] + (m[0].length < 70 && more ? more[0] : ""); }
    if (s.length < 25) s = p.desc || s;
    return s.length > 200 ? s.slice(0, 200).replace(/\s+\S*$/, "") + "…" : s;
  }
  const monthly = async title => { const [p] = usable(await api(EN, { prop: "pageviews", pvipdays: 60, titles: title })); return p ? p.views : null; };
  const fact = async title => { const [p] = await look([title]); return p ? about(p) : ""; };

  /* ---------- Spelling: how far apart are two names? (0 = same; accents, spaces and capitals never count) ---------- */
  const SPECIAL = { "ß": "ss", "ø": "o", "ł": "l", "đ": "d", "æ": "ae", "œ": "oe", "ı": "i", "þ": "th", "ð": "d" };
  const plain = s => s.toLowerCase().replace(/[ßøłđæœıþð]/g, c => SPECIAL[c]).normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "");
  const sound = s => s.replace(/sch/g, "sh").replace(/ph/g, "f").replace(/ck|c|q/g, "k").replace(/y/g, "i").replace(/z/g, "s")
    .replace(/oe/g, "o").replace(/ue/g, "u").replace(/(.)\1+/g, "$1"); // letters that sound alike
  function typos(a, b) { // changes needed to get from a to b; two swapped letters are one mistake (Einstien)
    let p2 = [], p = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { const d = [i];
      for (let j = 1; j <= b.length; j++) {
        d[j] = Math.min(p[j] + 1, d[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[j] = Math.min(d[j], p2[j - 2] + 1); }
      p2 = p; p = d; }
    return p[b.length];
  }
  const allowed = n => n < 4 ? 0 : n < 7 ? 1 : n < 12 ? 2 : 3; // mistakes forgiven for a word of n letters
  function gap(a, b, max) { // a, b already plain; Infinity = too different
    if (a === b) return 0;
    if (!max || Math.abs(a.length - b.length) > max + 2 || a.replace(/\D/g, "") !== b.replace(/\D/g, "")) return Infinity; // carbon-12 is not carbon-14
    const d = Math.min(typos(a, b), typos(sound(a), sound(b)) + .5);
    return d <= max ? d : Infinity;
  }
  function close(text, title) { // a search hit must resemble what was typed
    const a = plain(text), b = plain(title.replace(/\(.*?\)/g, "")); if (a.length < 2 || !b) return false;
    return (a.length > 3 && b.includes(a)) || (b.length > 3 && a.includes(b)) || gap(a, b, allowed(Math.max(a.length, b.length))) < Infinity;
  }
  return { look, search, korean, about, fact, views: monthly, plain, gap, allowed };
})();
