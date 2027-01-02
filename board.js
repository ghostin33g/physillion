/* board.js - the online leaderboard (a free Supabase database).
   The key below is a PUBLISHABLE key: it is meant to be seen. It only allows two things, both checked by the database:
     top_scores    read the best scores of a board
     submit_score  post a score (possible score, short name, not too often; nobody can change or delete a score)
   Boards: "daily" = today's DAILY game, the first game a player finishes counts; "random" = all-time best of PLAY games.
   A player is a random id kept in this browser, one for each nickname, so friends can share a phone. No email, no password. */
const Board = (() => {
  const URL = "https://hwzvscwciiguukwohkvy.supabase.co", KEY = "sb_publishable_B6gvIPA9dkAqPCA43inu9Q_Ip_835Z6";
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const map = k => { try { const x = JSON.parse(get(k)); return x && typeof x === "object" && !Array.isArray(x) ? x : {}; } catch (e) { return {}; } };
  const isId = x => /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);
  const newId = () => crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, c => (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
  let tab = "daily", day = null, run = 0, game = null, ids = {};

  function id(name, make) { // the id of a nickname on this device (read again every time: another tab may have made one)
    const all = { ...ids, ...map("physillion.players") }, k = "u:" + name.toLowerCase(), old = get("physillion.player"), first = "u:" + (get("physillion.name") || name).toLowerCase();
    if (!Object.keys(all).length && isId(old)) all[first] = old; // before v1.9 there was one id for the whole device
    if (!isId(all[k])) { if (!make) return null; all[k] = newId(); }
    ids = all; set("physillion.players", JSON.stringify(all)); return all[k];
  }
  async function rpc(name, body) {
    const c = new AbortController(), stop = setTimeout(() => c.abort(), 10000);
    try {
      const r = await fetch(`${URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body), signal: c.signal });
      const j = await r.json().catch(() => null);
      if (!r.ok) throw new Error(j && j.message || "HTTP " + r.status);
      return j;
    } finally { clearTimeout(stop); }
  }
  const MEDAL = ["🥇", "🥈", "🥉"];
  async function draw() {
    const mine = ++run, box = $("lbrows"), name = get("physillion.name") || Account.user();
    $("lbday").setAttribute("aria-pressed", tab === "daily"); $("lball").setAttribute("aria-pressed", tab === "random");
    $("lbn").textContent = t(tab === "daily" ? "lbdailyn" : "lballn"); box.innerHTML = "<li>…</li>";
    try {
      const rows = await rpc("top_scores", { p_board: tab, p_day: tab === "daily" ? day : null, p_player: name ? id(name) : null }); if (mine !== run) return;
      if (!Array.isArray(rows)) throw new Error("unexpected answer");
      box.innerHTML = rows.map(r => `<li class="${r.mine ? "me" : ""}"><span>${MEDAL[r.rank - 1] || Number(r.rank)}</span><b>${safe(r.name)}</b><em>${Number(r.score).toLocaleString()}</em></li>`).join("") || `<li>${t("lbnone")}</li>`;
      const me = box.querySelector(".me"); if (me) box.scrollTop = me.offsetTop - box.offsetTop - box.clientHeight / 2;
    } catch (e) { if (mine === run) box.innerHTML = `<li>${t("lberr")}</li>`; }
  }
  function open(which, of = null) { if (which) tab = which; day = of; popup("board"); draw(); } // of = the day of a daily game, null = today

  function end(result) { // end screen: offer to post { board, day, score }; null = no game, or one that can not be posted
    game = result && result.score > 0 ? { ...result } : null; let note = game ? t(game.board === "daily" ? "lbdailyn" : "lballn") : "";
    if (game && game.board === "daily") { // whoever plays the same questions a second time still posts the first game
      const f = map("physillion.first");
      if (f.day !== game.day || f.posted || !(f.score > 0)) set("physillion.first", JSON.stringify({ day: game.day, score: game.score, posted: f.day === game.day && !!f.posted }));
      else if (f.score !== game.score) { game.score = f.score; note = t("lbfirst").replace("{s}", Number(f.score).toLocaleString()); }
    }
    $("post").hidden = !game; $("postform").hidden = false; $("postmsg").textContent = note;
    $("pname").value = (Account.user() || get("physillion.name") || "").slice(0, 16); $("pname").placeholder = t("unamePh"); $("postgo").disabled = false;
  }
  async function post() {
    const g = game, name = Account.clean($("pname").value); if (!g || $("postgo").disabled) return;
    if (!name) { $("postmsg").textContent = t("lbname"); return $("pname").focus(); }
    $("postgo").disabled = true; $("postmsg").textContent = "…";
    try {
      const r = await rpc("submit_score", { p_board: g.board, p_day: g.day, p_player: id(name, true), p_name: name, p_score: g.score });
      set("physillion.name", name); if (g.board === "daily") set("physillion.first", JSON.stringify({ day: g.day, score: g.score, posted: true }));
      if (g !== game) return; // the next game has started
      $("postform").hidden = true; // once per game
      $("postmsg").textContent = t(r.score === g.score ? "lbrank" : "lbkept").replace("{r}", r.rank).replace("{n}", r.total).replace("{s}", Number(r.score).toLocaleString());
      open(g.board, g.day);
    } catch (e) {
      if (g !== game) return;
      $("postgo").disabled = false; $("postmsg").textContent = t(/bad_name/.test(e.message) ? "lbname" : /slow_down/.test(e.message) ? "lbslow" : /bad_day/.test(e.message) ? "lbdate" : "lberr");
    }
  }
  $("lbbtn").onclick = () => open();
  $("lbsee").onclick = () => game ? open(game.board, game.day) : open();
  $("lbday").onclick = () => { tab = "daily"; draw(); }; $("lball").onclick = () => { tab = "random"; draw(); };
  $("postgo").onclick = post;
  $("pname").onkeydown = e => { if (e.key === "Enter" && !e.isComposing) post(); };
  return { end, open };
})();
