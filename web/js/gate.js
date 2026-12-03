// The welcome / log-in / sign-up / account panel.
// Views: welcome, login, signup, reset, newpass, check, account
import * as account from "./account.js";

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
let current = null;
let lastFocus = null;

const LOGO = `<p class="gate-logo" aria-hidden="true">Oui Chef<span>!</span></p>`;
const MIN_PW = 8;

const VIEWS = {
  welcome: (notice) => `
    ${LOGO}
    ${notice ? `<p class="gate-notice" role="status">${esc(notice)}</p>` : ""}
    <h2 id="gate-title">Cook with what you already have.</h2>
    <p class="gate-sub">Make an account to keep your saved recipes, pantry and filters on any device.</p>
    <div class="gate-actions">
      <button class="btn" data-go="signup">Create account</button>
      <button class="btn ghost" data-go="login">Log in</button>
      <button class="gate-link" data-guest>Continue as guest</button>
    </div>
    <p class="gate-fine">As a guest, nothing is kept after you close this tab.</p>
    ${account.available() ? "" : `<p class="gate-error" role="alert">Accounts aren't available right now, so you can only continue as a guest.</p>`}`,

  login: () => `
    <button class="gate-back" data-go="welcome" aria-label="Back">←</button>
    <h2 id="gate-title">Welcome back</h2>
    <form id="gate-form" data-action="login" novalidate>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Password<input name="password" type="password" autocomplete="current-password" required></label>
      <p class="gate-error" id="gate-error" role="alert"></p>
      <button class="btn" type="submit">Log in</button>
    </form>
    <p class="gate-row"><button class="gate-link" data-go="reset">Forgot password?</button>
      <button class="gate-link" data-go="signup">Create an account</button></p>`,

  signup: () => `
    <button class="gate-back" data-go="welcome" aria-label="Back">←</button>
    <h2 id="gate-title">Create your account</h2>
    <form id="gate-form" data-action="signup" novalidate>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <label>Password <span class="gate-hint">at least ${MIN_PW} characters</span>
        <input name="password" type="password" autocomplete="new-password" minlength="${MIN_PW}" required></label>
      <label class="gate-check"><input name="age" type="checkbox" required><span>I'm 13 or older.</span></label>
      <label class="gate-check"><input name="terms" type="checkbox" required><span>I agree to the <a href="privacy.html" target="_blank" rel="noopener">Privacy Policy</a> and <a href="terms.html" target="_blank" rel="noopener">Terms</a>.</span></label>
      <p class="gate-error" id="gate-error" role="alert"></p>
      <button class="btn" type="submit">Create account</button>
    </form>
    <p class="gate-row"><button class="gate-link" data-go="login">I already have an account</button></p>`,

  reset: () => `
    <button class="gate-back" data-go="login" aria-label="Back">←</button>
    <h2 id="gate-title">Reset your password</h2>
    <p class="gate-sub">We'll email you a link to choose a new one.</p>
    <form id="gate-form" data-action="reset" novalidate>
      <label>Email<input name="email" type="email" autocomplete="email" required></label>
      <p class="gate-error" id="gate-error" role="alert"></p>
      <button class="btn" type="submit">Send link</button>
    </form>`,

  newpass: () => `
    <h2 id="gate-title">Choose a new password</h2>
    <form id="gate-form" data-action="newpass" novalidate>
      <label>New password <span class="gate-hint">at least ${MIN_PW} characters</span>
        <input name="password" type="password" autocomplete="new-password" minlength="${MIN_PW}" required></label>
      <p class="gate-error" id="gate-error" role="alert"></p>
      <button class="btn" type="submit">Save password</button>
    </form>`,

  check: (msg) => `
    ${LOGO}
    <h2 id="gate-title">Check your email</h2>
    <p class="gate-sub">${esc(msg)}</p>
    <div class="gate-actions"><button class="btn ghost" data-go="login">Back to log in</button></div>`,

  account: () => `
    <button class="gate-back" data-close aria-label="Close">×</button>
    <h2 id="gate-title">Your account</h2>
    <p class="gate-sub">Signed in as <strong>${esc(account.user()?.email || "")}</strong>. Your saved recipes, pantry and filters are kept in your account.</p>
    <div class="gate-actions">
      <button class="btn ghost" data-logout>Log out</button>
    </div>
    <details class="gate-danger">
      <summary>Delete account</summary>
      <p>This permanently deletes your account, saved recipes and preferences. It can't be undone.</p>
      <label>Type DELETE to confirm<input id="del-confirm" autocomplete="off"></label>
      <p class="gate-error" id="gate-error" role="alert"></p>
      <button class="btn danger" data-delete>Delete my account</button>
    </details>`,
};

export function renderGate(view, arg) {
  current = view;
  $("gate-card").innerHTML = VIEWS[view](arg);
  const first = $("gate-card").querySelector("input, .btn");
  if (first) first.focus();
}

export function openGate(view, arg) {
  if (!$("gate").classList.contains("on")) lastFocus = document.activeElement;
  $("gate").classList.add("on");
  $("gate").setAttribute("aria-hidden", "false");
  renderGate(view, arg);
}

export function closeGate() {
  // Someone who hasn't chosen yet must pick guest or an account first.
  if (!account.mode()) return;
  $("gate").classList.remove("on");
  $("gate").setAttribute("aria-hidden", "true");
  current = null;
  if (lastFocus && lastFocus.focus) lastFocus.focus();
}

export function renderAccountButton() {
  const b = $("acct");
  const m = account.mode();
  if (m === "user") {
    const email = account.user()?.email || "";
    b.innerHTML = `<span class="acct-dot" aria-hidden="true">${esc(email.charAt(0).toUpperCase() || "?")}</span><span class="acct-label">Account</span>`;
    b.setAttribute("aria-label", `Account: ${email}`);
  } else {
    b.innerHTML = `<span class="acct-label">${m === "guest" ? `<span class="acct-guest">Guest · </span>` : ""}Log in</span>`;
    b.setAttribute("aria-label", m === "guest" ? "Browsing as guest. Log in or create an account" : "Log in");
  }
}

const err = (msg) => { const e = $("gate-error"); if (e) e.textContent = msg || ""; };
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

async function submit(form) {
  const f = Object.fromEntries(new FormData(form));
  const btn = form.querySelector('button[type="submit"]');
  const action = form.dataset.action;
  err("");
  if ("email" in f && !validEmail(f.email.trim())) return err("Enter a valid email address.");
  if (action !== "reset" && "password" in f) {
    if (!f.password) return err("Enter your password.");
    if (action !== "login" && f.password.length < MIN_PW) return err(`Use a password with at least ${MIN_PW} characters.`);
  }
  if (action === "signup") {
    if (!f.age) return err("You need to be 13 or older to create an account. You can still use Oui Chef! as a guest.");
    if (!f.terms) return err("Please agree to the Privacy Policy and Terms.");
  }
  btn.disabled = true;
  const label = btn.textContent;
  btn.textContent = "One moment…";
  let res;
  try {
    if (action === "login") res = await account.logIn(f.email.trim(), f.password);
    else if (action === "signup") res = await account.signUp(f.email.trim(), f.password);
    else if (action === "reset") res = await account.sendReset(f.email.trim());
    else if (action === "newpass") res = await account.setNewPassword(f.password);
  } catch (e) {
    res = { error: "Something went wrong. Try again." };
  }
  btn.disabled = false;
  btn.textContent = label;
  if (res.error) return err(res.error);

  if (action === "signup" && res.needsConfirm) return renderGate("check", `We sent a confirmation link to ${f.email.trim()}. Open it on this device to finish creating your account.`);
  if (action === "reset") return renderGate("check", `If there's an account for ${f.email.trim()}, a reset link is on its way.`);
  if (action === "newpass") { closeGate(); return; }
  // login / instant signup: the SIGNED_IN listener in app.js loads their data and closes this.
  closeGate();
}

document.addEventListener("submit", (e) => {
  if (e.target.id !== "gate-form") return;
  e.preventDefault();
  submit(e.target);
});

document.addEventListener("click", async (e) => {
  if (!e.target.closest("#gate")) return;
  const t = e.target.closest("button");
  if (!t) { if (e.target.id === "gate") closeGate(); return; }
  if (t.dataset.go) renderGate(t.dataset.go);
  else if ("guest" in t.dataset) {
    account.continueAsGuest();
    closeGate();
    await renderGate.hooks.changed();
  } else if ("close" in t.dataset) closeGate();
  else if ("logout" in t.dataset) {
    await account.logOut();
    renderGate.hooks.resetLocal();
    await renderGate.hooks.changed();
    openGate("welcome");
  } else if ("delete" in t.dataset) {
    if ($("del-confirm").value.trim() !== "DELETE") return err('Type DELETE to confirm.');
    t.disabled = true;
    const res = await account.deleteAccount();
    t.disabled = false;
    if (res.error) return err(res.error);
    renderGate.hooks.resetLocal();
    await renderGate.hooks.changed();
    openGate("welcome", "Your account and everything in it has been deleted.");
  }
});

document.addEventListener("input", (e) => { if (e.target.closest("#gate-form")) err(""); });

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("gate").classList.contains("on")) closeGate();
});

renderGate.hooks = { async changed() {}, resetLocal() {} };
