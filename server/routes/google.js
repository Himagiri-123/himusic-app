import { Router } from "express";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import User from "../models/User.js";
import { normalizeEmail } from "../utils/email.js";
import { makeLimiter, rateLimit } from "../utils/limiter.js";

// Guest token: lets the app use search / home / radio without an account. It carries no data and needs no database.
export function guestRouter() {
  const router = Router();
  const lim = makeLimiter({ max: 40, windowMs: 60 * 60_000 });
  router.post("/guest", rateLimit(lim, (req) => `guest:${req.ip}`), (_req, res) => {
    const token = jwt.sign({ id: "guest-" + crypto.randomBytes(8).toString("hex"), guest: true }, process.env.JWT_SECRET, { expiresIn: "180d" });
    res.json({ token });
  });
  return router;
}

const clientIds = () => (process.env.GOOGLE_CLIENT_IDS || process.env.GOOGLE_CLIENT_ID || "").split(",").map((s) => s.trim()).filter(Boolean);

// Check a Google ID token with Google itself (no extra library needed).
async function verifyGoogle(idToken) {
  const ids = clientIds();
  if (!ids.length) throw Object.assign(new Error("Google sign-in is not set up on the server (GOOGLE_CLIENT_ID missing)"), { status: 503 });
  let r;
  try {
    r = await fetch("https://oauth2.googleapis.com/tokeninfo?id_token=" + encodeURIComponent(idToken), { signal: AbortSignal.timeout(8000) });
  } catch {
    throw Object.assign(new Error("Could not reach Google. Check your connection and try again."), { status: 502 });
  }
  const p = await r.json().catch(() => ({}));
  if (!r.ok || !p.sub) throw Object.assign(new Error("Google sign-in failed. Please try again."), { status: 401 });
  if (!ids.includes(p.aud)) throw Object.assign(new Error("This Google sign-in belongs to a different app."), { status: 401 });
  if (!["accounts.google.com", "https://accounts.google.com"].includes(p.iss)) throw Object.assign(new Error("Google sign-in failed."), { status: 401 });
  if (Number(p.exp) * 1000 < Date.now()) throw Object.assign(new Error("Google sign-in expired. Please try again."), { status: 401 });
  if (!(p.email_verified === true || p.email_verified === "true")) throw Object.assign(new Error("Your Google email is not verified."), { status: 401 });
  return p;
}

export function googleRouter() {
  const router = Router();
  const lim = makeLimiter({ max: 30, windowMs: 15 * 60_000 });
  router.post("/google", rateLimit(lim, (req) => `google:${req.ip}`), async (req, res) => {
    try {
      const idToken = String(req.body?.idToken || "");
      if (idToken.length < 100 || idToken.length > 4096) return res.status(400).json({ error: "Missing Google token" });
      const p = await verifyGoogle(idToken);
      const n = normalizeEmail(p.email);
      if (!n) return res.status(400).json({ error: "Your Google account has no usable email" });
      let u = await User.findOne({ googleId: p.sub });
      // an older email account with the same address is linked, so its playlists are kept
      if (!u) u = await User.findOne({ $or: [{ emailKey: n.key }, { email: n.email }] });
      const name = String(p.name || n.email.split("@")[0]).slice(0, 60);
      if (!u) u = new User({ name, email: n.email, emailKey: n.key, password: "", googleId: p.sub, picture: p.picture || "" });
      else {
        u.googleId = p.sub;
        if (p.picture) u.picture = p.picture;
      }
      await u.save();
      const token = jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: "60d" });
      res.json({ token, user: { id: u._id, name: u.name, email: u.email, picture: u.picture || "" } });
    } catch (e) {
      if (e.status) return res.status(e.status).json({ error: e.message });
      console.error("google auth error:", e);
      res.status(500).json({ error: "Server error" });
    }
  });
  return router;
}
