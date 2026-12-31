/* board.js - the online leaderboard (a free Supabase database).
   The key below is a PUBLISHABLE key: it is meant to be seen. It only allows two things, both checked by the database:
     top_scores    read the best scores of a board
     submit_score  post a score (possible score, short name, not too often; nobody can change or delete a score)
   Boards: "daily" = today's DAILY game, the first score a player posts counts; "random" = all-time best of PLAY games.
   A player is a random id kept in this browser. No email, no password. */
const Board = (() => {
  const URL = "https://hwzvscwciiguukwohkvy.supabase.co", KEY = "sb_publishable_B6gvIPA9dkAqPCA43inu9Q_Ip_835Z6";
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  let me = get("physillion.player"), tab = "daily", run = 0, game = null;
  const id = () => { if (!me) { me = crypto.randomUUID(); set("physillion.player", me); } return me; };

  async function rpc(name, body) {
    const r = await fetch(`${URL}/rest/v1/rpc/${name}`, { method: "POST", headers: { apikey: KEY, "Content-Type": "application/json" }, body: JSON.stringify(body),
      ...(window.AbortSignal && AbortSignal.timeout ? { signal: AbortSignal.timeout(10000) } : {}) });
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(j && j.message || "HTTP " + r.status);
    return j;
  }
  const MEDAL = ["🥇", "🥈", "🥉"];
  async function draw() {
    const mine = ++run, box = $("lbrows");
    $("lbday").setAttribute("aria-pressed", tab === "daily"); $("lball").setAttribute("aria-pressed", tab === "random");
    $("lbn").textContent = t(tab === "daily" ? "lbdailyn" : "lballn"); box.innerHTML = "<li>…</li>";
    try {
      const rows = await rpc("top_scores", { p_board: tab, p_day: null, p_player: me }); if (mine !== run) return;
      box.innerHTML = rows.map(r => `<li class="${r.mine ? "me" : ""}"><span>${MEDAL[r.rank - 1] || r.rank}</span><b>${safe(r.name)}</b><em>${Number(r.score).toLocaleString()}</em></li>`).join("") || `<li>${t("lbnone")}</li>`;
    } catch (e) { if (mine === run) box.innerHTML = `<li>${t("lberr")}</li>`; }
  }
  function open(which) { if (which) tab = which; $("board").hidden = false; draw(); }

  function end(result) { // end screen: offer to post { board, day, score }; null = this game can not be posted
    game = result && result.score > 0 ? result : null;
    $("post").hidden = !game; $("postform").hidden = false; $("postmsg").textContent = game ? t(game.board === "daily" ? "lbdailyn" : "lballn") : "";
    $("pname").value = get("physillion.name") || Account.user() || ""; $("pname").placeholder = t("unamePh"); $("postgo").disabled = false;
  }
  async function post() {
    const g = game, name = $("pname").value.trim().replace(/\s+/g, " "); if (!g || $("postgo").disabled) return;
    if (!name) return $("pname").focus();
    $("postgo").disabled = true; $("postmsg").textContent = "…";
    try {
      const r = await rpc("submit_score", { p_board: g.board, p_day: g.day, p_player: id(), p_name: name, p_score: g.score });
      set("physillion.name", name); if (g !== game) return;
      $("postform").hidden = true; // once per game
      $("postmsg").textContent = t(r.score === g.score ? "lbrank" : "lbkept").replace("{r}", r.rank).replace("{n}", r.total).replace("{s}", Number(r.score).toLocaleString());
      open(g.board);
    } catch (e) {
      if (g !== game) return;
      $("postgo").disabled = false; $("postmsg").textContent = t(/bad_name/.test(e.message) ? "lbname" : /slow_down/.test(e.message) ? "lbslow" : "lberr");
    }
  }
  $("lbbtn").onclick = () => open();
  $("lbsee").onclick = () => open(game ? game.board : undefined);
  $("lbclose").onclick = () => $("board").hidden = true;
  $("lbday").onclick = () => open("daily"); $("lball").onclick = () => open("random");
  $("postgo").onclick = post;
  $("pname").onkeydown = e => { if (e.key === "Enter" && !e.isComposing) post(); };
  return { end, open };
})();
