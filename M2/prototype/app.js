// MakerLoan prototype – application logic (vanilla JS, no build step).
// Requirement IDs are marked in comments and shown as tags in the UI.
// Itr2: F5 removed (R13, R15 deleted). Login is now R17 (F2), availability page load time is now R16 (F1).

const STORE_KEY = "makerloan-demo-v2";
const DAY = 24 * 60 * 60 * 1000;
const app = document.getElementById("app");

let state = load();
let view = null;      // current tab id
let flash = null;     // { ok: bool, text: string }
let lookupQuery = "";
let chosenDate = null;
let courseRows = 1;
let courseDraft = null; // keeps typed values when "+ Add another item type" is clicked

// ---------- persistence ----------
function load() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) { const st = JSON.parse(raw); st.courseRequests = st.courseRequests || []; return st; }
  } catch (e) { /* storage unavailable: fall back to seed */ }
  return freshState();
}
function freshState() {
  const s = JSON.parse(JSON.stringify(SEED));
  s.courseRequests = s.courseRequests || [];
  s.currentUserId = null;
  return s;
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* ignore */ }
}

// ---------- helpers ----------
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = (n) => String(n).padStart(2, "0");
const now = () => new Date(state.now);
const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const today = () => toDateStr(now());
const endOfDay = (ds) => new Date(`${ds}T23:59:59`);
const fmtDate = (ds) => new Date(`${ds}T12:00:00`).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" });
const fmtDateTime = (d) => new Date(d).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const addDays = (ds, n) => { const d = new Date(`${ds}T12:00:00`); d.setDate(d.getDate() + n); return toDateStr(d); };
const req = (...ids) => ids.map((id) => `<span class="req" title="Requirement ${id}">${id}</span>`).join("");

const user = (id) => state.users.find((u) => u.id === id);
const item = (assetId) => state.items.find((i) => i.assetId === assetId);
const me = () => user(state.currentUserId);
const borrowers = () => state.users.filter((u) => u.role === "borrower");

const dueMoment = (loan) => endOfDay(loan.dueDate);
const activeLoans = () => state.loans.filter((l) => !l.returnDate);
const isOverdue = (loan) => !loan.returnDate && now() > dueMoment(loan);
const activeReservations = () => state.reservations.filter((r) => r.status === "active");

// R03 (modified in Itr2): total of active reservations + items on loan, max 3 at the same time.
// Lecturer course requests (F6) are excluded from this limit.
const LIMIT = 3;
const activeCount = (userId) =>
  activeLoans().filter((l) => l.borrowerId === userId).length +
  activeReservations().filter((r) => r.borrowerId === userId).length;

// R09: blocked if an item is still not returned 24 h after it became overdue
const isBlocked = (userId) =>
  activeLoans().some((l) => l.borrowerId === userId && now() - dueMoment(l) > DAY);

// R11: safety briefing recorded?
const hasBriefing = (userId) => state.briefings.some((b) => b.userId === userId);
const needsBriefing = (it) => SAFETY_CATEGORIES.includes(it.category);

// ---------- time-driven rules (run before every render) ----------
function sync() {
  const t = now();
  // R02: a reservation is held for 24 hours on the chosen date; if not picked up, it is released
  state.reservations.forEach((r) => {
    if (r.status === "active" && t > endOfDay(r.date)) r.status = "expired";
  });
  activeLoans().forEach((l) => {
    const due = dueMoment(l);
    const sent = (type) => state.notifications.some((n) => n.loanId === l.id && n.type === type);
    // R07: reminder 24 hours before the due date
    if (t >= new Date(due - DAY) && t <= due && !sent("reminder")) {
      notify(l, "reminder", `Reminder: "${item(l.assetId).name}" is due back at the loan desk by ${fmtDate(l.dueDate)}.`);
    }
    // R08: warning once the item is overdue
    if (t > due && !sent("overdue")) {
      notify(l, "overdue", `Warning: "${item(l.assetId).name}" is overdue (was due ${fmtDate(l.dueDate)}). Return it within 24 hours or you will be blocked from reserving and borrowing.`);
    }
  });
}
function notify(loan, type, text) {
  state.notifications.push({ id: "N" + (state.notifications.length + 1), userId: loan.borrowerId, loanId: loan.id, type, text, at: state.now, read: false });
}
function notifyUser(userId, type, text) {
  state.notifications.push({ id: "N" + (state.notifications.length + 1), userId, loanId: null, type, text, at: state.now, read: false });
}

// ---------- F6: lecturer course requests (R18–R22) ----------
const LEAD_DAYS = 7; // R20
const approvedCourses = () => (state.courseRequests || []).filter((c) => c.status === "approved");
const datesBetween = (a, b) => { const out = []; for (let d = a; d <= b; d = addDays(d, 1)) out.push(d); return out; };
function courseOn(assetId, ds) {
  return approvedCourses().find((c) => c.assigned.includes(assetId) && ds >= c.start && ds <= c.end);
}

// ---------- availability (R01) ----------
// Returns { status: "Available" | "On loan" | "Reserved" | "Reserved for course", who, until }
function statusOn(assetId, ds) {
  const loan = activeLoans().find((l) => l.assetId === assetId);
  if (loan && ds >= loan.borrowDate && (ds <= loan.dueDate || isOverdue(loan))) {
    return { status: "On loan", who: loan.borrowerId, until: loan.dueDate, overdue: isOverdue(loan) };
  }
  const res = activeReservations().find((r) => r.assetId === assetId && r.date === ds);
  if (res) return { status: "Reserved", who: res.borrowerId, until: res.date };
  // R21: items in an approved lecturer request show as "Reserved for course" on the request dates
  const course = courseOn(assetId, ds);
  if (course) return { status: "Reserved for course", who: course.lecturerId, until: course.end, course };
  return { status: "Available" };
}

// ---------- actions ----------
function setFlash(ok, text) { flash = { ok, text }; }

function login(email) {
  const u = state.users.find((x) => x.email.toLowerCase() === String(email).trim().toLowerCase());
  if (!u) { setFlash(false, "No university account found for that email."); render(); return; }
  state.currentUserId = u.id;
  view = null; flash = null; save(); render();
}
function logout() { state.currentUserId = null; view = null; flash = null; save(); render(); }

function reserve(assetId, ds) {
  const u = me(), it = item(assetId);
  if (ds < today()) return setFlash(false, "You can only reserve for today or a later date.");
  if (isBlocked(u.id)) return setFlash(false, `Reservation refused ${req("R09")} You have an overdue item that was not returned within 24 hours. Return it to reserve or borrow again.`);
  if (activeCount(u.id) >= LIMIT) return setFlash(false, `Reservation refused ${req("R03")} You already have ${LIMIT} items reserved or on loan at the same time (the limit is ${LIMIT}).`);
  if (statusOn(assetId, ds).status !== "Available") return setFlash(false, `${it.name} is not available on ${fmtDate(ds)}.`);
  state.reservations.push({ id: "RS" + (state.reservations.length + 1), assetId, borrowerId: u.id, date: ds, status: "active" });
  setFlash(true, `Reserved ${req("R02")} "${it.name}" is held for you for 24 hours on ${fmtDate(ds)}. If it is not picked up that day, it becomes available again.`);
}

function cancelReservation(id) {
  const r = state.reservations.find((x) => x.id === id);
  if (r && r.status === "active") { r.status = "cancelled"; setFlash(true, "Reservation cancelled."); }
}

function checkout(borrowerId, assetId, dueDate) {
  const b = user(borrowerId), it = item(assetId), t = today();
  if (!b || !it) return setFlash(false, "Choose a borrower and an item.");
  if (!dueDate || dueDate < t) return setFlash(false, "Enter a due date that is today or later.");
  // R12: safety-relevant items need a recorded briefing
  if (needsBriefing(it) && !hasBriefing(b.id)) {
    return setFlash(false, `Check-out blocked ${req("R12")} ${esc(b.name)} has not completed the safety briefing required for ${esc(it.category.toLowerCase())}s.`);
  }
  if (isBlocked(b.id)) return setFlash(false, `Check-out blocked ${req("R09")} ${esc(b.name)} has an item overdue by more than 24 hours.`);
  if (activeLoans().some((l) => l.assetId === assetId)) return setFlash(false, `${esc(it.name)} is already on loan.`);
  const courseToday = courseOn(assetId, t);
  if (courseToday) return setFlash(false, `${esc(it.name)} is reserved today for the course "${esc(courseToday.course)}" ${req("R21")}.`);
  const resToday = activeReservations().find((r) => r.assetId === assetId && r.date === t);
  if (resToday && resToday.borrowerId !== b.id) return setFlash(false, `${esc(it.name)} is reserved today by ${esc(user(resToday.borrowerId).name)}.`);
  const ownRes = resToday && resToday.borrowerId === b.id;
  if (!ownRes && activeCount(b.id) >= LIMIT) return setFlash(false, `Check-out blocked ${req("R03")} ${esc(b.name)} already has ${LIMIT} items reserved or on loan.`);
  if (ownRes) resToday.status = "picked up";
  // R04: record item, borrower ID + name, borrowing date and due date
  state.loans.push({ id: "L" + (state.loans.length + 1), assetId, borrowerId: b.id, borrowDate: t, dueDate, returnDate: null, condition: null, recordedBy: me().id });
  setFlash(true, `Loan recorded ${req("R04")} ${esc(it.name)} (${esc(assetId)}) → ${esc(b.name)} (${esc(b.uniId)}), borrowed ${fmtDate(t)}, due ${fmtDate(dueDate)}.${ownRes ? " Reservation picked up." : ""}`);
}

function submitCourseRequest(course, start, end, lines) {
  const u = me();
  if (!course.trim()) return setFlash(false, "Enter the course name.");
  if (!start || !end) return setFlash(false, "Enter the dates you need the items.");
  if (end < start) return setFlash(false, "The last date cannot be before the first date.");
  if (!lines.length) return setFlash(false, "Add at least one item type and quantity.");
  // R20: requests made less than 7 days before the first date are rejected
  if (start < addDays(today(), LEAD_DAYS)) {
    return setFlash(false, `Request rejected ${req("R20")} Requests must be made at least ${LEAD_DAYS} days before the first date the items are needed (earliest possible first date: ${fmtDate(addDays(today(), LEAD_DAYS))}).`);
  }
  state.courseRequests.push({ id: "CR" + (state.courseRequests.length + 1), lecturerId: u.id, course: course.trim(), start, end, lines, status: "pending", assigned: [], submitted: today() });
  setFlash(true, `Request submitted ${req("R18")} "${esc(course.trim())}" from ${fmtDate(start)} to ${fmtDate(end)}. The loan desk will approve or deny it.`);
}

function freeForRange(assetId, start, end) {
  return datesBetween(start, end).every((d) => statusOn(assetId, d).status === "Available");
}

function decideCourse(id, approve) {
  const c = state.courseRequests.find((x) => x.id === id);
  if (!c || c.status !== "pending") return;
  if (!approve) {
    c.status = "denied";
    // R22: lecturer is notified of the decision
    notifyUser(c.lecturerId, "course", `Your course request "${c.course}" (${fmtDate(c.start)} – ${fmtDate(c.end)}) was denied.`);
    return setFlash(true, `Request denied ${req("R19")} Lecturer notified ${req("R22")}.`);
  }
  const assigned = [];
  for (const line of c.lines) {
    const free = state.items.filter((it) => it.category === line.category && !assigned.includes(it.assetId) && freeForRange(it.assetId, c.start, c.end));
    if (free.length < line.qty) {
      return setFlash(false, `Cannot approve: only ${free.length} ${esc(line.category.toLowerCase())}(s) are free for all dates, ${line.qty} requested. Deny the request or ask the lecturer to change it.`);
    }
    free.slice(0, line.qty).forEach((it) => assigned.push(it.assetId));
  }
  c.status = "approved"; c.assigned = assigned;
  notifyUser(c.lecturerId, "course", `Your course request "${c.course}" (${fmtDate(c.start)} – ${fmtDate(c.end)}) was approved. Reserved: ${assigned.map((a) => item(a).name).join(", ")}.`);
  setFlash(true, `Request approved ${req("R19")} ${assigned.length} item(s) reserved for "${esc(c.course)}" ${req("R21")}. Lecturer notified ${req("R22")}.`);
}

function checkin(loanId, condition) {
  const l = state.loans.find((x) => x.id === loanId);
  if (!l || l.returnDate) return;
  if (!["Good", "Damaged"].includes(condition)) return setFlash(false, "Choose the item condition: Good or Damaged.");
  // R05: record return date and condition
  l.returnDate = today(); l.condition = condition;
  setFlash(true, `Return recorded ${req("R05")} ${esc(item(l.assetId).name)} returned ${fmtDate(l.returnDate)}, condition: ${condition}.`);
}

function recordBriefing(userId) {
  const b = user(userId);
  if (!b) return setFlash(false, "Choose a borrower.");
  if (hasBriefing(userId)) return setFlash(false, `${esc(b.name)} already has a recorded safety briefing.`);
  state.briefings.push({ userId, recordedBy: me().id, date: today() });
  setFlash(true, `Safety briefing recorded ${req("R11")} ${esc(b.name)} may now borrow electronics kits and power tools.`);
}

function advance(ms) { state.now = toLocalIso(new Date(now().getTime() + ms)); flash = null; }
function toLocalIso(d) { return `${toDateStr(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:00`; }

// ---------- views ----------
const TABS = {
  borrower: [
    ["avail", "Availability & reserve"],
    ["mine", "My loans & reservations"],
    ["inbox", "Notifications"],
    ["map", "Requirements map"]
  ],
  desk: [
    ["checkout", "Check-out"],
    ["checkin", "Check-in"],
    ["lookup", "Item lookup"],
    ["overdue", "Overdue list"],
    ["safety", "Safety briefings"],
    ["courses", "Course requests"],
    ["map", "Requirements map"]
  ],
  lecturer: [
    ["course", "Course requests"],
    ["inbox", "Notifications"],
    ["map", "Requirements map"]
  ],
  manager: [
    ["lookup", "Item lookup"],
    ["overdue", "Overdue list"],
    ["register", "Asset register"],
    ["map", "Requirements map"]
  ]
};

function render() {
  sync(); save();
  const u = me();
  if (!u) { app.innerHTML = loginView(); bind(); return; }
  const tabs = TABS[u.role];
  if (!view || !tabs.some(([id]) => id === view)) view = tabs[0][0];
  const unread = state.notifications.filter((n) => n.userId === u.id && !n.read).length;
  const t0 = performance.now();
  const body = ({ avail: availView, mine: mineView, inbox: inboxView, checkout: checkoutView, checkin: checkinView,
    lookup: lookupView, overdue: overdueView, safety: safetyView, register: registerView, map: mapView,
    course: courseView, courses: deskCoursesView })[view]();
  app.innerHTML = `
    ${headerView(u)}
    <nav class="tabs">${tabs.map(([id, label]) => `<button class="tab ${id === view ? "active" : ""}" data-tab="${id}">${label}${id === "inbox" && unread ? ` <span class="badge">${unread}</span>` : ""}</button>`).join("")}</nav>
    ${flash ? `<div class="flash ${flash.ok ? "ok" : "err"}">${flash.text}</div>` : ""}
    <main>${body}</main>`;
  if (view === "avail") {
    // R16: measure and show how long the availability page took to load
    const ms = performance.now() - t0;
    const el = document.getElementById("loadtime");
    if (el) el.innerHTML = `${req("R16")} Page loaded in <b>${ms.toFixed(1)} ms</b> (target: under 3 seconds) ${ms < 3000 ? "✓" : "✗"}`;
  }
  bind();
}

function headerView(u) {
  return `
  <header class="top">
    <div class="brand">MakerLoan <small>Makerspace equipment loans</small></div>
    <div class="clock">
      <span title="Simulated time for the demo">🕒 Demo time: <b>${fmtDateTime(state.now)}</b></span>
      <button data-act="adv" data-ms="${60 * 60 * 1000}">+1 hour</button>
      <button data-act="adv" data-ms="${DAY}">+1 day</button>
    </div>
    <div class="who">${esc(u.name)} · <i>${esc(u.type)}</i> <button data-act="logout">Sign out</button></div>
  </header>`;
}

function loginView() {
  return `
  <div class="login">
    <h1>MakerLoan</h1>
    <p class="muted">Equipment loans for the university makerspace</p>
    <div class="card">
      <h2>Sign in with your university account ${req("R17")}</h2>
      <p class="muted small">MakerLoan has no separate passwords. Borrowers and staff use their existing university account (simulated single sign-on).</p>
      ${flash && !flash.ok ? `<div class="flash err">${flash.text}</div>` : ""}
      <form id="loginForm" class="row">
        <input id="email" type="email" placeholder="name@uni-berlin.example" required>
        <button class="primary">Continue with university login</button>
      </form>
      <p class="small muted">Demo accounts — click to sign in:</p>
      <div class="accounts">
        ${state.users.map((u) => `<button class="acct" data-email="${esc(u.email)}"><b>${esc(u.name)}</b><span>${esc(u.type)} · ${esc(u.uniId)}</span></button>`).join("")}
      </div>
    </div>
    <p class="small muted center"><button class="link" data-act="reset">Reset demo data</button></p>
  </div>`;
}

// ----- F1: availability & reservations (R01–R03, R16) -----
function availView() {
  const u = me();
  if (!chosenDate || chosenDate < today()) chosenDate = today();
  const count = activeCount(u.id), blocked = isBlocked(u.id);
  const rows = state.items.map((it) => {
    const s = statusOn(it.assetId, chosenDate);
    const cls = s.status === "Available" ? "ok" : s.status.startsWith("Reserved") ? "warn" : "bad";
    return `<tr>
      <td class="mono">${esc(it.assetId)}</td>
      <td>${esc(it.name)}${needsBriefing(it) ? ` <span class="tag" title="Safety briefing needed at pick-up">⚠ briefing</span>` : ""}</td>
      <td>${esc(it.category)}</td>
      <td><span class="pill ${cls}">${s.status}</span></td>
      <td>${s.status === "Available" ? `<button class="primary sm" data-act="reserve" data-id="${esc(it.assetId)}" ${blocked || count >= LIMIT ? "disabled" : ""}>Reserve</button>` : ""}</td>
    </tr>`;
  }).join("");
  return `
  <section class="card">
    <h2>Check availability ${req("R01")}</h2>
    <div class="row">
      <label>Date: <input type="date" id="pickDate" value="${chosenDate}" min="${today()}"></label>
      <span class="muted small">Showing availability on <b>${fmtDate(chosenDate)}</b></span>
    </div>
    <div class="row info">
      <span>${req("R03")} Reserved or borrowed right now: <b>${count} / ${LIMIT}</b></span>
      ${blocked ? `<span class="pill bad">${req("R09")} Blocked: return your overdue item first</span>` : ""}
    </div>
    <table><thead><tr><th>Asset ID ${req("R14")}</th><th>Item</th><th>Category</th><th>Status</th><th>${req("R02")}</th></tr></thead><tbody>${rows}</tbody></table>
    <p class="small muted">Reservations are held for 24 hours on the chosen date. If not picked up that day, the item becomes available again. ${req("R02")}</p>
    <p class="small muted" id="loadtime"></p>
  </section>`;
}

function mineView() {
  const u = me();
  const loans = state.loans.filter((l) => l.borrowerId === u.id);
  const res = state.reservations.filter((r) => r.borrowerId === u.id);
  return `
  <section class="card">
    <h2>My loans</h2>
    ${loans.length ? `<table><thead><tr><th>Item</th><th>Borrowed</th><th>Due</th><th>Status</th></tr></thead><tbody>
      ${loans.map((l) => `<tr><td>${esc(item(l.assetId).name)}</td><td>${fmtDate(l.borrowDate)}</td><td>${fmtDate(l.dueDate)}</td>
      <td>${l.returnDate ? `<span class="pill">Returned ${fmtDate(l.returnDate)}</span>` : isOverdue(l) ? `<span class="pill bad">Overdue</span>` : `<span class="pill ok">On loan</span>`}</td></tr>`).join("")}
    </tbody></table>` : `<p class="muted">No loans yet.</p>`}
  </section>
  <section class="card">
    <h2>My reservations</h2>
    ${res.length ? `<table><thead><tr><th>Item</th><th>Date</th><th>Status</th><th></th></tr></thead><tbody>
      ${res.map((r) => `<tr><td>${esc(item(r.assetId).name)}</td><td>${fmtDate(r.date)}</td><td><span class="pill ${r.status === "active" ? "warn" : ""}">${r.status}</span></td>
      <td>${r.status === "active" ? `<button class="sm" data-act="cancel" data-id="${r.id}">Cancel</button>` : ""}</td></tr>`).join("")}
    </tbody></table>` : `<p class="muted">No reservations.</p>`}
  </section>`;
}

function inboxView() {
  const u = me();
  const list = state.notifications.filter((n) => n.userId === u.id).slice().reverse();
  list.forEach((n) => (n.read = true));
  save();
  return `
  <section class="card">
    <h2>Notifications ${u.role === "lecturer" ? req("R22") : req("R07", "R08")}</h2>
    <p class="small muted">Sent through the user's notification channel (simulated here as an inbox).</p>
    ${list.length ? list.map((n) => `<div class="note ${n.type}"><div>${n.type === "reminder" ? req("R07") + " 🔔" : n.type === "course" ? req("R22") + " 📋" : req("R08") + " ⚠️"} ${esc(n.text)}</div><div class="small muted">${fmtDateTime(n.at)}</div></div>`).join("")
      : `<p class="muted">No notifications yet. Tip: use “+1 day” in the top bar to move time forward.</p>`}
  </section>`;
}

// ----- F2: recording loans & item placement (R04–R06, R14) -----
function checkoutView() {
  const t = today();
  const freeItems = state.items.filter((it) => !activeLoans().some((l) => l.assetId === it.assetId));
  return `
  <section class="card">
    <h2>Check-out: record a loan ${req("R04")}</h2>
    <form id="checkoutForm" class="grid">
      <label>Borrower (university ID · name)
        <select id="coBorrower" required><option value="">Choose…</option>
          ${borrowers().map((b) => `<option value="${b.id}">${esc(b.uniId)} · ${esc(b.name)}${isBlocked(b.id) ? " (blocked)" : ""}${hasBriefing(b.id) ? " (briefed)" : ""}</option>`).join("")}
        </select></label>
      <label>Item (finance asset ID ${req("R14")})
        <select id="coItem" required><option value="">Choose…</option>
          ${freeItems.map((it) => `<option value="${esc(it.assetId)}">${esc(it.assetId)} · ${esc(it.name)}${needsBriefing(it) ? " ⚠" : ""}</option>`).join("")}
        </select></label>
      <label>Borrowing date<input type="date" value="${t}" disabled></label>
      <label>Due date<input type="date" id="coDue" value="${addDays(t, 7)}" min="${t}" required></label>
      <button class="primary">Record loan</button>
    </form>
    <p class="small muted">Checks at check-out: safety briefing for ⚠ items ${req("R12")}, overdue block ${req("R09")}, limit of ${LIMIT} items ${req("R03")}.</p>
  </section>
  ${recentLoans()}`;
}

function recentLoans() {
  const list = activeLoans().slice().reverse();
  return `<section class="card"><h3>Items currently on loan</h3>
  <table><thead><tr><th>Asset ID</th><th>Item</th><th>Borrower</th><th>Borrowed</th><th>Due</th></tr></thead><tbody>
  ${list.map((l) => { const b = user(l.borrowerId); return `<tr><td class="mono">${esc(l.assetId)}</td><td>${esc(item(l.assetId).name)}</td><td>${esc(b.uniId)} · ${esc(b.name)}</td><td>${fmtDate(l.borrowDate)}</td><td>${fmtDate(l.dueDate)}${isOverdue(l) ? ` <span class="pill bad">overdue</span>` : ""}</td></tr>`; }).join("")}
  </tbody></table></section>`;
}

function checkinView() {
  const list = activeLoans();
  return `
  <section class="card">
    <h2>Check-in: record a return ${req("R05")}</h2>
    <p class="small muted">The return date is recorded as today (${fmtDate(today())}).</p>
    ${list.length ? `<table><thead><tr><th>Item</th><th>Borrower</th><th>Due</th><th>Condition</th><th></th></tr></thead><tbody>
      ${list.map((l) => `<tr><td>${esc(item(l.assetId).name)}<div class="mono small">${esc(l.assetId)}</div></td><td>${esc(user(l.borrowerId).name)}</td><td>${fmtDate(l.dueDate)}</td>
        <td><select id="cond-${l.id}"><option value="">Choose…</option><option>Good</option><option>Damaged</option></select></td>
        <td><button class="primary sm" data-act="checkin" data-id="${l.id}">Record return</button></td></tr>`).join("")}
    </tbody></table>` : `<p class="muted">No items are on loan.</p>`}
  </section>
  <section class="card"><h3>Recent returns</h3>
    <table><thead><tr><th>Item</th><th>Borrower</th><th>Returned</th><th>Condition</th></tr></thead><tbody>
    ${state.loans.filter((l) => l.returnDate).slice().reverse().map((l) => `<tr><td>${esc(item(l.assetId).name)}</td><td>${esc(user(l.borrowerId).name)}</td><td>${fmtDate(l.returnDate)}</td><td><span class="pill ${l.condition === "Good" ? "ok" : "bad"}">${l.condition}</span></td></tr>`).join("")}
    </tbody></table></section>`;
}

function lookupView() {
  const q = lookupQuery.trim().toLowerCase();
  const list = state.items.filter((it) => !q || it.assetId.toLowerCase().includes(q) || it.name.toLowerCase().includes(q) || it.category.toLowerCase().includes(q));
  return `
  <section class="card">
    <h2>Item lookup ${req("R06")}</h2>
    <input id="lookup" type="search" placeholder="Search by asset ID, name or category…" value="${esc(lookupQuery)}">
    <table><thead><tr><th>Asset ID</th><th>Item</th><th>Status</th><th>Who has it</th><th>Due date</th></tr></thead><tbody>
    ${list.map((it) => {
      const s = statusOn(it.assetId, today());
      const who = s.who ? user(s.who) : null;
      const cls = s.status === "Available" ? "ok" : s.status.startsWith("Reserved") ? "warn" : "bad";
      return `<tr><td class="mono">${esc(it.assetId)}</td><td>${esc(it.name)}</td>
        <td><span class="pill ${cls}">${s.status}${s.overdue ? " (overdue)" : ""}</span></td>
        <td>${who ? `${esc(who.name)} <span class="small muted">${esc(who.uniId)}</span>` : "—"}</td>
        <td>${s.status === "On loan" ? fmtDate(s.until) : "—"}</td></tr>`;
    }).join("") || `<tr><td colspan="5" class="muted">No items match.</td></tr>`}
    </tbody></table>
  </section>`;
}

// ----- F3: reminders & overdue handling (R07–R10) -----
function overdueView() {
  const list = activeLoans().filter(isOverdue).map((l) => ({ l, days: Math.ceil((now() - dueMoment(l)) / DAY) })).sort((a, b) => b.days - a.days);
  return `
  <section class="card">
    <h2>Overdue list ${req("R10")}</h2>
    ${list.length ? `<table><thead><tr><th>Item</th><th>Borrower</th><th>Days overdue</th><th>Status</th></tr></thead><tbody>
      ${list.map(({ l, days }) => `<tr><td>${esc(item(l.assetId).name)}</td><td>${esc(user(l.borrowerId).name)}</td><td><b>${days}</b></td>
        <td>${isBlocked(l.borrowerId) ? `<span class="pill bad">${req("R09")} borrower blocked</span>` : `<span class="pill warn">${req("R08")} warned</span>`}</td></tr>`).join("")}
    </tbody></table>` : `<p class="muted">No overdue items.</p>`}
  </section>`;
}

// ----- F4: safety briefings (R11–R12) -----
function safetyView() {
  return `
  <section class="card">
    <h2>Record a safety briefing ${req("R11")}</h2>
    <p class="small muted">Needed before borrowing: <b>${SAFETY_CATEGORIES.join(" and ")}s</b>. Without it, check-out is blocked ${req("R12")}.</p>
    <form id="briefForm" class="row">
      <select id="brBorrower" required><option value="">Choose borrower…</option>
        ${borrowers().filter((b) => !hasBriefing(b.id)).map((b) => `<option value="${b.id}">${esc(b.uniId)} · ${esc(b.name)}</option>`).join("")}
      </select>
      <button class="primary">Record briefing completed</button>
    </form>
    <table><thead><tr><th>Borrower</th><th>Safety briefing</th></tr></thead><tbody>
      ${borrowers().map((b) => { const br = state.briefings.find((x) => x.userId === b.id);
        return `<tr><td>${esc(b.uniId)} · ${esc(b.name)}</td><td>${br ? `<span class="pill ok">Completed ${fmtDate(br.date)}</span>` : `<span class="pill bad">Not completed</span>`}</td></tr>`; }).join("")}
    </tbody></table>
  </section>`;
}

// ----- F6: lecturer course requests (R18–R22) -----
function courseView() {
  const u = me();
  const cats = [...new Set(state.items.map((i) => i.category))];
  const mine = state.courseRequests.filter((c) => c.lecturerId === u.id).slice().reverse();
  const minStart = addDays(today(), LEAD_DAYS);
  const rows = Array.from({ length: courseRows }, (_, i) => `
    <div class="row">
      <select class="crCat"><option value="">Item type…</option>${cats.map((c) => `<option>${esc(c)}</option>`).join("")}</select>
      <input class="crQty" type="number" min="1" value="1" style="width:90px"> <span class="small muted">quantity</span>
    </div>`).join("");
  return `
  <section class="card">
    <h2>Request equipment for a course ${req("R18")}</h2>
    <form id="courseForm">
      <div class="grid">
        <label>Course name<input id="crCourse" placeholder="e.g. Robotics Lab 1" required></label>
        <label>First date items are needed<input type="date" id="crStart" value="${minStart}"></label>
        <label>Last date items are needed<input type="date" id="crEnd" value="${addDays(minStart, 1)}"></label>
      </div>
      <p class="small muted" style="margin:12px 0 4px">Items needed:</p>
      ${rows}
      <div class="row"><button type="button" class="sm" data-act="addrow">+ Add another item type</button></div>
      <button class="primary">Submit request</button>
    </form>
    <p class="small muted">Requests must be made at least ${LEAD_DAYS} days before the first date ${req("R20")}. Course requests are not limited to 3 items ${req("R03")}.</p>
  </section>
  <section class="card">
    <h3>My course requests</h3>
    ${courseTable(mine, false)}
  </section>`;
}

function courseTable(list, withActions) {
  if (!list.length) return `<p class="muted">No course requests.</p>`;
  return `<table><thead><tr><th>Course</th>${withActions ? "<th>Lecturer</th>" : ""}<th>Dates</th><th>Items</th><th>Status</th>${withActions ? "<th></th>" : ""}</tr></thead><tbody>
    ${list.map((c) => `<tr><td>${esc(c.course)}</td>${withActions ? `<td>${esc(user(c.lecturerId).name)}</td>` : ""}
      <td>${fmtDate(c.start)} – ${fmtDate(c.end)}</td>
      <td>${c.lines.map((l) => `${l.qty} × ${esc(l.category)}`).join("<br>")}${c.assigned.length ? `<div class="small muted">${c.assigned.map(esc).join(", ")}</div>` : ""}</td>
      <td><span class="pill ${c.status === "approved" ? "ok" : c.status === "denied" ? "bad" : "warn"}">${c.status}</span></td>
      ${withActions ? `<td>${c.status === "pending" ? `<button class="primary sm" data-act="approve" data-id="${c.id}">Approve</button> <button class="sm" data-act="deny" data-id="${c.id}">Deny</button>` : ""}</td>` : ""}</tr>`).join("")}
  </tbody></table>`;
}

function deskCoursesView() {
  const list = state.courseRequests.slice().reverse();
  return `
  <section class="card">
    <h2>Lecturer course requests ${req("R19")}</h2>
    <p class="small muted">Approving reserves free items of each type for all requested dates; students then see them as “Reserved for course” ${req("R21")}. The lecturer is notified of the decision ${req("R22")}.</p>
    ${courseTable(list, true)}
  </section>`;
}

// ----- manager: asset register view (R14) -----
function registerView() {
  return `
  <section class="card">
    <h2>Makerspace items in the finance asset register ${req("R14")}</h2>
    <p class="small muted">MakerLoan identifies every item by the ID it already has in the finance department's asset register (simulated, read-only).</p>
    <table><thead><tr><th>Finance asset ID</th><th>Item</th><th>Category</th></tr></thead><tbody>
      ${state.items.map((it) => `<tr><td class="mono">${esc(it.assetId)}</td><td>${esc(it.name)}</td><td>${esc(it.category)}</td></tr>`).join("")}
    </tbody></table>
  </section>`;
}

// ----- traceability: requirement -> where to see it -----
const MAP = [
  ["F1", "R01", "Borrower → Availability & reserve", "Pick a date; each item shows Available / On loan / Reserved for that date."],
  ["F1", "R02", "Borrower → Availability & reserve", "Click Reserve. Move time +1 day without pick-up → reservation expires and item is available again."],
  ["F1", "R03", "Borrower → Availability & reserve; Desk → Check-out; Lecturer → Course requests", "Counter x / 3. Sign in as Mia (2 active), reserve 1 more, then a 4th is refused. Lecturer course requests are not limited."],
  ["F1", "R16", "Borrower → Availability & reserve", "Load time shown under the table (target under 3 s)."],
  ["F2", "R04", "Desk → Check-out", "Choose borrower, item and due date → loan recorded with item, ID, name, borrowing date, due date."],
  ["F2", "R05", "Desk → Check-in", "Choose condition Good/Damaged → return date and condition recorded."],
  ["F2", "R06", "Desk/Manager → Item lookup", "Search an item → status, who has it, due date."],
  ["F2", "R14", "Manager → Asset register; asset IDs everywhere", "Items are identified by their finance asset register ID (FA-…)."],
  ["F2", "R17", "Sign-in screen", "Sign in with a university account; no separate MakerLoan password."],
  ["F3", "R07", "Borrower → Notifications", "Sign in as Mia, move time +1 day → reminder for the camera due the next day."],
  ["F3", "R08", "Borrower → Notifications", "Sign in as Yusuf → warning for his overdue oscilloscope."],
  ["F3", "R09", "Borrower → Availability; Desk → Check-out", "Clara (overdue > 24 h) cannot reserve or borrow. Return her laptop at Check-in → unblocked."],
  ["F3", "R10", "Desk/Manager → Overdue list", "Item name, borrower name, days overdue."],
  ["F4", "R11", "Desk → Safety briefings", "Record that a borrower completed the briefing for electronics kits and power tools."],
  ["F4", "R12", "Desk → Check-out", "Check out a power tool to Mia (no briefing) → blocked. Record her briefing → allowed."],
  ["F6", "R18", "Lecturer → Course requests", "Enter course name, item types, quantities and dates → request submitted."],
  ["F6", "R19", "Desk → Course requests", "Approve or Deny a pending request."],
  ["F6", "R20", "Lecturer → Course requests", "Choose a first date less than 7 days away → request rejected."],
  ["F6", "R21", "Borrower → Availability & reserve; Item lookup", "On the request dates, the reserved items show as “Reserved for course”."],
  ["F6", "R22", "Lecturer → Notifications", "After approve/deny, the lecturer gets a notification with the decision."]
];
function mapView() {
  return `
  <section class="card">
    <h2>Requirements map (Itr2 requirements → prototype)</h2>
    <table><thead><tr><th>Feature</th><th>Req.</th><th>Where in the prototype</th><th>How to demonstrate</th></tr></thead><tbody>
      ${MAP.map(([f, r, where, how]) => `<tr><td>${f}</td><td>${req(r)}</td><td>${esc(where)}</td><td>${esc(how)}</td></tr>`).join("")}
    </tbody></table>
    <p class="small muted">Iteration 2: feature F5 was removed; its requirements R13 and R15 are deleted. University login is now covered by R17 (F2) and the availability page load time by R16 (F1).</p>
  </section>`;
}

function readCourseForm() {
  const crf = document.getElementById("courseForm");
  const cats = [...crf.querySelectorAll(".crCat")], qtys = [...crf.querySelectorAll(".crQty")];
  return {
    course: document.getElementById("crCourse").value,
    start: document.getElementById("crStart").value,
    end: document.getElementById("crEnd").value,
    rows: cats.map((c, i) => ({ category: c.value, qty: Math.max(1, parseInt(qtys[i].value, 10) || 0) }))
  };
}

// ---------- event binding ----------
function bind() {
  app.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => { view = b.dataset.tab; flash = null; render(); });
  app.querySelectorAll("[data-act]").forEach((b) => b.onclick = (e) => {
    e.preventDefault();
    const act = b.dataset.act, id = b.dataset.id;
    if (act === "logout") return logout();
    if (act === "reset") { try { localStorage.removeItem(STORE_KEY); } catch (err) { /* ignore */ } state = freshState(); view = null; flash = null; chosenDate = null; return render(); }
    if (act === "adv") advance(Number(b.dataset.ms));
    if (act === "reserve") reserve(id, chosenDate);
    if (act === "cancel") cancelReservation(id);
    if (act === "checkin") checkin(id, document.getElementById(`cond-${id}`).value);
    if (act === "addrow") { courseDraft = readCourseForm(); courseRows = Math.min(courseRows + 1, 5); }
    if (act === "approve") decideCourse(id, true);
    if (act === "deny") decideCourse(id, false);
    render();
  });
  app.querySelectorAll(".acct").forEach((b) => b.onclick = () => login(b.dataset.email));
  const lf = document.getElementById("loginForm");
  if (lf) lf.onsubmit = (e) => { e.preventDefault(); login(document.getElementById("email").value); };
  const pd = document.getElementById("pickDate");
  if (pd) pd.onchange = () => { chosenDate = pd.value || today(); flash = null; render(); };
  const cf = document.getElementById("checkoutForm");
  if (cf) cf.onsubmit = (e) => { e.preventDefault(); checkout(document.getElementById("coBorrower").value, document.getElementById("coItem").value, document.getElementById("coDue").value); render(); };
  const crf = document.getElementById("courseForm");
  if (crf && courseDraft) {
    document.getElementById("crCourse").value = courseDraft.course;
    document.getElementById("crStart").value = courseDraft.start;
    document.getElementById("crEnd").value = courseDraft.end;
    const cs = crf.querySelectorAll(".crCat"), qs = crf.querySelectorAll(".crQty");
    courseDraft.rows.forEach((r, i) => { if (cs[i]) { cs[i].value = r.category; qs[i].value = r.qty; } });
    courseDraft = null;
  }
  if (crf) crf.onsubmit = (e) => {
    e.preventDefault();
    const f = readCourseForm();
    const before = state.courseRequests.length;
    submitCourseRequest(f.course, f.start, f.end, f.rows.filter((l) => l.category));
    if (state.courseRequests.length === before) courseDraft = f; // keep input if the request was not accepted
    else courseRows = 1;
    render();
  };
  const bf = document.getElementById("briefForm");
  if (bf) bf.onsubmit = (e) => { e.preventDefault(); recordBriefing(document.getElementById("brBorrower").value); render(); };
  const lk = document.getElementById("lookup");
  if (lk) {
    lk.oninput = () => { lookupQuery = lk.value; render(); const n = document.getElementById("lookup"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  }
}

render();
