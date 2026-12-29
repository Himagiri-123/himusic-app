// Optional Google Sign-In. Resolves to a Google ID token, or null if the person cancelled.
// Throws an Error with a friendly message when Google is unavailable (caller shows a snackbar).
import { isNative, GoogleAuth } from "./native.js";

const CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

function loadGsi() {
  if (window.google?.accounts?.id) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const done = () => (window.google?.accounts?.id ? resolve() : reject(new Error("x")));
    let s = document.querySelector("script[data-gsi]");
    if (!s) {
      s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.defer = true;
      s.dataset.gsi = "1";
      document.head.appendChild(s);
    }
    s.addEventListener("load", done, { once: true });
    s.addEventListener("error", () => reject(new Error("x")), { once: true });
    setTimeout(() => reject(new Error("x")), 10000);
  });
}

export async function googleSignIn() {
  if (!CLIENT_ID) throw new Error("Google sign-in isn't set up yet");
  if (!navigator.onLine) throw new Error("You're offline. Staying in guest mode");

  if (isNative) {
    try {
      const r = await GoogleAuth.signIn({ clientId: CLIENT_ID });
      return r?.idToken || null;
    } catch (e) {
      const m = String(e?.message || e || "");
      if (/cancel/i.test(m) || /12501/.test(m)) return null;
      throw new Error("Google sign-in isn't available right now");
    }
  }

  try {
    await loadGsi();
  } catch {
    throw new Error("Couldn't reach Google. Staying in guest mode");
  }
  // web: show the official Google button in a small glass dialog
  return new Promise((resolve) => {
    const wrap = document.createElement("div");
    wrap.className = "gsi-overlay";
    wrap.innerHTML = `<div class="gsi-card"><div class="gsi-title">Sign in with Google</div><div class="gsi-btn"></div><button class="gsi-cancel" type="button">Not now</button></div>`;
    document.body.appendChild(wrap);
    let finished = false;
    const finish = (v) => {
      if (finished) return;
      finished = true;
      wrap.remove();
      resolve(v);
    };
    wrap.addEventListener("click", (e) => e.target === wrap && finish(null));
    wrap.querySelector(".gsi-cancel").onclick = () => finish(null);
    window.google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: (resp) => finish(resp?.credential || null),
      auto_select: false,
      cancel_on_tap_outside: true,
    });
    window.google.accounts.id.renderButton(wrap.querySelector(".gsi-btn"), {
      theme: "outline",
      size: "large",
      shape: "pill",
      text: "continue_with",
      width: 260,
    });
  });
}

export async function googleSignOut() {
  try {
    if (isNative) await GoogleAuth.signOut();
    else window.google?.accounts?.id?.disableAutoSelect?.();
  } catch {}
}
