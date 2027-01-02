/* judge.js - decides whether an answer is right.
     1. The library knows thousands of answers. They are judged at once, without internet, and always the same way.
     2. Anything else is looked up on Wikipedia: the page must be the right kind (a person for "Name a physicist ...", never a
        person for "Name an effect ...") and contain the question's keywords (questions.js).
     3. Half names and spelling mistakes are matched with the library: "Newton" for Newton's laws of motion, "Enstien".
   Judge.check(text, question, titles found so far) ->
     { status: "ok", title, about, views, cap }  right; cap = the most points it can get, because only half of the name was typed
     { status: "dup", title }  already found     { status: "nofit", title, person }  a real page, but not an answer here
     { status: "none" }  nothing like that       { status: "offline" }  Wikipedia is needed for this one, but can not be reached */
const Judge = (() => {
  const LOW = 50, HALF = 150, NAME = 400; // caps: a first name, or a surname many physicists share / half of a name ("Newton" for Newton's rings) / the surname of somebody less famous
  const clean = s => s.normalize("NFC").replace(/[\u00ad\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g, "").replace(/[\s_]+/g, " ").trim().slice(0, 100);
  const caps = s => s.replace(/(^|[\s\-–(])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());

  function titles(s, q) { // Wikipedia pages to try: as typed, with capitals, and with what the question asks for ("hall" -> "Hall effect")
    s = s.replace(/[#<>[\]{}|]+/g, " ").replace(/\s+/g, " ").replace(/^:+/, "").trim(); if (!s) return [];
    const T = caps(s), said = " " + s.toLowerCase() + " ", out = [s, T], cat = s.match(/^(m|ngc|ic)[\s-]?(\d{1,4})$/i); // M31 = Messier 31
    if (cat) out.push((cat[1].toLowerCase() === "m" ? "Messier" : cat[1].toUpperCase()) + " " + cat[2]);
    for (const p of (q.forms || "").split("|")) if (p && !p.toLowerCase().replace(/\*['’]s/g, "*").split(/[\s*()]+/).filter(Boolean).every(w => said.includes(" " + w))) out.push(p.replace("*", s), p.replace("*", T));
    return [...new Set(out.map(x => x[0].toUpperCase() + x.slice(1)))].slice(0, 20);
  }
  const isPerson = p => p.cats.some(c => /\b(births|deaths)$|^(possibly )?living people$/i.test(c));
  const OTHER = /\b(film|movie|television|tv|sitcom|series|album|ep|songs?|single|bands?|musicians?|singer|rapper|video game|game|episode|fictional|manga|anime|comics?|novel|brand|company|football|baseball|basketball|town|village|city|commune|municipality|census-designated|military|air force|army|police)\b/i; // short descriptions of pages that only share the name
  // keyword = RegExp, or a string where "a|b" means a word starting with a OR b (capitals never matter). ALL keywords must be found.
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), ready = new Map();
  function hit(text, k) {
    if (k instanceof RegExp) return k.test(text);
    if (!ready.has(k)) ready.set(k, new RegExp("(^|[^\\p{L}])(" + k.split("|").map(a => esc(a.trim())).join("|") + ")", "iu"));
    return ready.get(k).test(text);
  }
  // The page itself (title, short description, categories) has to be about science, not only mention it: "Association football" has laws, motion and energy too
  const TOPIC = "physic|quantum|quant|astro|cosmolog|cosmic|optic|photo|photon|mechanic|dynamic|kinematic|relativ|gravit|electr|magnet|thermo|heat|temperature|nuclear|nucleon|nucleus|nucleosynth|atom|particle|subatomic|boson|fermion|hadron|lepton|quark|wave|acoustic|sound|spectr|spectro|crystal|plasma|fluid|hydro|aero|liquid|gas|gases|solid|colloid|phase|states of|laser|telescop|microscop|planet|exoplanet|star|stars|stellar|sun|solar|lunar|galax|nebula|moon|comet|asteroid|meteor|orbit|space|satellite|unit of|units of|system of units|measur|dimension|metric|equation|mathemat|geometr|algebra|function|polynomial|distribution|inequalit|statistic|probabilit|engineering|chemi|material|matter|energy|radiat|radio|light|color|colour|force|forces|motion|conduct|semiconduct|superconduct|vacuum|accelerator|reactor|laborator|observator|research institute|instrument|sensor|detector|invarian|symmetr|constant|paradox|thought experiment|hypothes|theoretical|theories of|scien|obsolete|superseded|numerical|comput|vector|tensor|imaging|geophys|weather|atmospher";
  const OFF = "biolog|medic|disease|psycholog|sport|games|politic|religio|music|food|cuisine|military|war|fashion|currency|econom|animal|mammal|cultur|language|countr", STRONG = "physic|quantum|astro|cosmolog|optic|mechanic|thermodynam|electromagnet|electric|magnet|nuclear|particle|relativ|fluid|wave|spacecraft|acoustic|units of|radiation";
  const topic = p => { const s = [p.title, p.desc, ...p.cats].join("\n").replace(/physical (education|culture|exercise)|nuclear (war|weapon)\w*|laws of \w+ football/gi, ""); return hit(s, TOPIC) && (!hit(s, OFF) || hit(s, STRONG)); };
  function fits(p, q) {
    if (Library.has(p.title, q)) return true;
    if (p.list || (q.not || []).includes(p.title)) return false; // the question itself is no answer: "Particle" for "Name a particle"
    if (q.lib && isPerson(p) !== Library.people(q)) return false;
    if (!isPerson(p) && (OTHER.test(p.desc) || !topic(p))) return false;
    const all = n => [p.title, p.desc, p.text.slice(0, n), ...p.cats].join("\n"), text = all(1e5), start = q.far ? text : all(800); // what kind of thing it is (the first keyword) is said at the start of a page
    return (q.keywords || []).every((k, i) => hit(i ? text : start, k));
  }
  function symbol(text, q) { // Au -> Gold, h -> Planck constant
    const S = q.short || {}, s = text.normalize("NFKC").replace(/[\s_]/g, ""), k = Object.hasOwn(S, s) ? s : Object.keys(S).find(x => x.toLowerCase() === s.toLowerCase()); return k && S[k];
  }

  async function check(raw, q, have = []) {
    const text = clean(raw); if (!/[\p{L}\p{N}°]/u.test(text)) return { status: "none" };
    try { await Promise.race([Library.load(), wait(4000)]); } catch (e) {} // without the library Wikipedia decides alone
    const result = (title, about, views, cap) => ({ status: have.includes(title) ? "dup" : "ok", title, about, views, cap });
    const known = ({ e, how }) => result(e.title, e.desc, e.views, how === "part" ? HALF : how === "first" ? LOW : how === "surname" && e.fame < 110 ? (Library.namesakes(e) > 1 ? LOW : NAME) : undefined);
    const page = async p => {
      const e = Library.entry(p.title); let views = e ? e.views : p.views; if (views === null) views = await Wiki.views(p.title).catch(() => null);
      const short = isPerson(p) && !/\s/.test(text) && /\s/.test(p.title) && !(e && e.fame >= 110); return result(p.title, Wiki.about(p), views, short ? LOW : undefined); // only a surname
    };

    const sym = symbol(text, q); if (sym) { const e = Library.entry(sym); return result(sym, e ? e.desc : "", e ? e.views : 0); }
    const f = Library.find(text, q, have); if (f && f.how !== "part") return known(f);

    let offline = false; const hangul = /[가-힣]/.test(text), list = titles(text, q); if (!list.length) return { status: "none" };
    const ask = async g => { try { return await g(); } catch (e) { offline = true; return []; } };
    let ps = await ask(() => hangul ? Wiki.korean(text) : Wiki.look(list)), p = ps.find(x => fits(x, q)); if (p) return page(p);
    if (hangul) for (const x of ps) { const g = Library.find(x.title.replace(/ \([^)]*\)$/, ""), q, have); if (g) return known(g); } // 퀴리 -> Curie -> Marie Curie
    let miss = ps.find(x => !x.list); if (f) return known(f);

    const real = Library.known(text); // spelled right, just not an answer here: Proton is not a typo of Photon
    if (!Library.people(q)) { // a person was typed where a thing is asked for: "Isaac Newton" -> Newton's laws of motion
      const who = real && real.who ? real.name : miss && isPerson(miss) ? miss.title : "", g = who && Library.find(Library.surname(who), q, have); if (g) return known({ e: g.e, how: "part" });
    }
    if (!real && !hangul) {
      const n = Library.near(text, q, have, miss && Wiki.plain(miss.title.replace(/ \(.*/, "")) === Wiki.plain(text)); if (n) return known(n);
      if (!offline) { ps = await ask(() => Wiki.search(list[0])); p = ps.find(x => fits(x, q)); if (p) return page(p); miss = miss || ps.find(x => !x.list); }
    }
    if (miss) return { status: "nofit", title: miss.title, person: isPerson(miss) };
    if (real) return { status: "nofit", title: real.name, person: !!real.who };
    return { status: offline ? "offline" : "none" };
  }
  return { check, fits, titles, topic, isPerson };
})();
