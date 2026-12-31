/* wiki.js - Wikipedia lookup for Physillion (runs in the browser, needs internet).

   Wiki.check(text, keywords) -> { status, title, views }
     status "none" : no Wikipedia page exists for what the player typed
     status "nofit": a page exists, but its text does not contain ALL the keywords
     status "ok"   : page exists and fits the category; views = average monthly page views
                     of the English article over the last 12 months (popularity -> rarity tier)

   1. Page lookup  : exact title first (follows redirects), then best Wikipedia search hit.
                     Hangul input is looked up on ko.wikipedia and mapped to the English article.
   2. Keyword check: keywords are tested against title + short description + intro paragraph
                     + visible categories of the page (e.g. "1879 births").
   3. Popularity   : Wikimedia Pageviews API (human traffic, all platforms). */
const Wiki = (() => {
  const EN = "en.wikipedia.org", KO = "ko.wikipedia.org", cache = new Map();
  const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
  const PROPS = { prop: "extracts|categories|pageprops|langlinks", exintro: 1, explaintext: 1, exlimit: "max",
    cllimit: "max", clshow: "!hidden", ppprop: "disambiguation|wikibase-shortdesc", lllang: "en", lllimit: 1 };

  const get = u => fetch(u, window.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(8000) } : {}); // never wait forever
  function about(p) { // one line about the page: its first sentence, without the (brackets)
    let s = (p.extract || "").split("\n")[0]; for (let i = 0; i < 3; i++) s = s.replace(/\s*\([^()]*\)/g, "");
    s = s.replace(/\s+([,.;])/g, "$1").replace(/\s+/g, " ").trim();
    const m = s.match(/^.{40,}?[a-z0-9\])"”][.!?](?=\s+[A-Z]|$)/); if (m) { const more = s.slice(m[0].length).match(/^\s.{20,}?[a-z0-9\])"”][.!?](?=\s+[A-Z]|$)/); s = m[0] + (m[0].length < 70 && more ? more[0] : ""); }
    if (s.length < 25) s = p.pageprops?.["wikibase-shortdesc"] || s;
    return s.length > 200 ? s.slice(0, 200).replace(/\s+\S*$/, "") + "…" : s;
  }
  const listing = p => "disambiguation" in (p.pageprops || {}); // a page that only lists meanings (Wikipedia marks it with an EMPTY value)
  async function api(host, params) {
    const u = `https://${host}/w/api.php?` + new URLSearchParams({ action: "query", format: "json", formatversion: 2,
      origin: "*", redirects: 1, ...PROPS, ...params });
    const r = await get(u); if (!r.ok) throw new Error("HTTP " + r.status);
    return ((await r.json()).query?.pages || []).filter(p => !p.missing && !p.invalid && p.ns === 0);
  }
  function lev(a, b) {
    const d = [...Array(b.length + 1).keys()];
    for (let i = 1; i <= a.length; i++) { let p = d[0]; d[0] = i;
      for (let j = 1; j <= b.length; j++) { const x = d[j];
        d[j] = Math.min(d[j] + 1, d[j - 1] + 1, p + (a[i - 1] === b[j - 1] ? 0 : 1)); p = x; } }
    return d[b.length];
  }
  const close = (a, b) => { a = norm(a); b = norm(b.replace(/\(.*?\)/g, "")); // search hit must resemble the input
    return a.length > 1 && (a.includes(b) || b.includes(a) || lev(a, b) <= Math.max(2, b.length * .25)); };
  const blob = p => [p.title, p.pageprops?.["wikibase-shortdesc"], p.extract,
    ...(p.categories || []).map(c => c.title.replace(/^[^:]+:/, ""))].join("\n");
  // keyword = RegExp, or a string where "a|b" means "a OR b" (case-insensitive). ALL keywords must hit.
  const hit = (text, k) => k instanceof RegExp ? k.test(text) : k.split("|").some(a => text.toLowerCase().includes(a.trim().toLowerCase()));
  const fits = (p, keys) => { const b = blob(p); return keys.every(k => hit(b, k)); };

  async function pages(text) { // candidate English pages for what was typed
    const k = norm(text); if (cache.has(k)) return cache.get(k);
    const ko = /[가-힣]/.test(text), host = ko ? KO : EN, q = text.replace(/\|/g, " ").slice(0, 100);
    let c = (await api(host, { titles: q })).filter(p => !listing(p));
    if (!c.length) c = (await api(host, { generator: "search", gsrsearch: q, gsrlimit: 5 }))
      .filter(p => !listing(p) && close(q, p.title)).sort((a, b) => a.index - b.index);
    if (ko) { const en = c.map(p => p.langlinks?.[0]?.title).filter(Boolean);
      c = en.length ? await api(EN, { titles: en.join("|") }) : []; }
    cache.set(k, c); return c;
  }
  async function views(title) { // average monthly views, last 12 full months
    if (cache.has("v:" + title)) return cache.get("v:" + title);
    const now = new Date(), end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)),
      start = new Date(Date.UTC(end.getUTCFullYear() - 1, end.getUTCMonth() + 1, 1)),
      f = d => d.toISOString().slice(0, 10).replace(/-/g, "") + "00";
    const r = await get(`https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${encodeURIComponent(title.replace(/ /g, "_"))}/monthly/${f(start)}/${f(end)}`);
    let v = 0;
    if (r.ok) { const it = (await r.json()).items || []; v = it.reduce((s, x) => s + x.views, 0) / (it.length || 1); }
    else if (r.status !== 404) throw new Error("HTTP " + r.status); // 404 = no recorded views
    cache.set("v:" + title, v); return v;
  }
  async function check(text, keys) {
    const c = await pages(text); if (!c.length) return { status: "none" };
    const p = c.find(x => fits(x, keys)); if (!p) return { status: "nofit", title: c[0].title };
    return { status: "ok", title: p.title, about: about(p), views: await views(p.title) };
  }
  /* ---------- Spelling: how far apart are two names? (0 = same; accents, spaces and capitals never count) ---------- */
  const SPECIAL = { "ß": "ss", "ø": "o", "ł": "l", "đ": "d", "æ": "ae", "œ": "oe", "ı": "i", "þ": "th", "ð": "d" };
  const plain = s => s.toLowerCase().replace(/[ßøłđæœıþð]/g, c => SPECIAL[c]).normalize("NFD").replace(/[^\p{L}\p{N}]+/gu, "");
  const sound = s => s.replace(/sch/g, "sh").replace(/ph/g, "f").replace(/ck|c|q/g, "k").replace(/y/g, "i").replace(/z/g, "s")
    .replace(/oe/g, "o").replace(/ue/g, "u").replace(/(.)\1+/g, "$1"); // letters that sound alike
  function typos(a, b) { // like lev, but two swapped letters are one mistake (Einstien)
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
  async function pick(titles, keys) { // first of these pages that fits the category
    if (!titles.length) return null;
    const ps = await api(EN, { titles: titles.join("|") });
    const p = titles.map(x => ps.find(p => p.title === x)).find(p => p && !listing(p) && fits(p, keys));
    return p ? { status: "ok", title: p.title, about: about(p), views: await views(p.title) } : null;
  }
  async function similar(text, keys, max) { // Wikipedia's own typo-tolerant title search, for answers the library does not have
    const r = await get(`https://${EN}/w/api.php?` + new URLSearchParams({ action: "opensearch", profile: "fuzzy", search: text.slice(0, 100), limit: 8, namespace: 0, format: "json", origin: "*" }));
    if (!r.ok) return null;
    const a = plain(text);
    return pick(((await r.json())[1] || []).filter(x => gap(a, plain(x.replace(/\s*\(.*?\)$/, "")), max) < Infinity).slice(0, 5), keys);
  }
  async function verify(list) { // [{ title, keys }] -> the ones that really fit, 20 pages per request
    const good = [];
    for (let i = 0; i < list.length; i += 20) {
      const part = list.slice(i, i + 20), ps = await api(EN, { titles: part.map(x => x.title).join("|") });
      good.push(...part.filter(x => ps.some(p => p.title === x.title && !listing(p) && fits(p, x.keys))));
    }
    return good;
  }
  return { check, verify, pick, similar, plain, gap, allowed };
})();
