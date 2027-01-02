/* account.js - nickname login + daily streak, stored in THIS browser (localStorage).
   It does not sync between devices. To use a real server (Firebase, Supabase, your own API...),
   keep these functions and replace their bodies with fetch() calls; the game only talks to `Account`. */
const Account = (() => {
  const ALL = "physillion.accounts", CUR = "physillion.user";
  const isMap = x => !!x && typeof x === "object" && !Array.isArray(x), num = x => Number.isInteger(x) && x > 0 ? x : 0;
  const load = () => { try { const x = JSON.parse(localStorage.getItem(ALL)); return isMap(x) ? x : {}; } catch (e) { return {}; } };
  const save = d => { try { localStorage.setItem(ALL, JSON.stringify(d)); } catch (e) {} };
  const key = n => "u:" + n.toLowerCase();
  const day = (d, back) => new Date(Date.parse(d + "T00:00:00Z") - back * 864e5).toISOString().slice(0, 10); // d minus `back` days
  function record(d, name) { // what is saved about this name; a missing or damaged record starts at zero
    const r = isMap(d[key(name)]) ? d[key(name)] : {};
    return { name, streak: num(r.streak), best: num(r.best), last: /^\d{4}-\d\d-\d\d$/.test(r.last) && Date.parse(r.last) ? r.last : "", days: isMap(r.days) ? r.days : {} };
  }
  const clean = name => { const n = String(name || "").normalize("NFC").replace(/\s+/g, " ").trim(); return /^[\p{L}\p{N} _.'-]{1,16}$/u.test(n) && /[\p{L}\p{N}]/u.test(n) ? n : ""; }; // the same rule as the online leaderboard; "" = not allowed
  let user = null; try { user = localStorage.getItem(CUR) || null; } catch (e) {}
  return {
    clean, user: () => user,
    async login(name) {                      // creates the profile on first login; null = this name is not allowed
      name = clean(name); if (!name) return null;
      user = name; try { localStorage.setItem(CUR, name); } catch (e) {}
      const d = load(); d[key(name)] = record(d, name); save(d); return name;
    },
    async logout() { user = null; try { localStorage.removeItem(CUR); } catch (e) {} },
    stats(today) {                           // current streak (0 once a day was missed) and best streak
      const r = record(load(), user || ""); return { streak: r.last >= day(today, 1) ? r.streak : 0, best: r.best };
    },
    async recordDaily(date, score) {         // call when a DAILY game finishes; safe to call twice for the same day
      const d = load(), r = record(d, user);
      if (date > r.last) { r.streak = r.last === day(date, 1) ? r.streak + 1 : 1; r.last = date; }
      r.best = Math.max(r.best, r.streak); r.days[date] = Math.max(num(r.days[date]), score);
      d[key(user)] = r; save(d); return { streak: r.streak, best: r.best, today: r.days[date] };
    }
  };
})();
