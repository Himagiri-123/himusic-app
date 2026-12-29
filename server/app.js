import "dotenv/config";
import Resolved from "./models/Resolved.js";
import { setResolveStore } from "./ytdlp.js";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import realAuthRouter from "./routes/auth.js";
import musicRoutes from "./routes/music.js";
import libraryRoutes from "./routes/library.js";
import socialRoutes from "./routes/social.js";
import auth from "./middleware/auth.js";
import { guestRouter, googleRouter } from "./routes/google.js";

const app = express();
app.set("trust proxy", 1); // Render sits behind a proxy; needed for correct client IPs (rate limits)
app.disable("x-powered-by");

const origins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((s) => s.trim());
// The audio proxy URLs are signed (the signature is the permission), so any origin may fetch them.
// This makes offline downloads work from every domain (Vercel previews, the Android app, ...).
app.use("/api/music/audio", (req, res, next) => {
  res.set({
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
    "Access-Control-Allow-Headers": "Range, Content-Type",
    "Access-Control-Expose-Headers": "Content-Range, Content-Length, Accept-Ranges, Content-Type",
    "Access-Control-Max-Age": "86400",
  });
  if (req.method === "OPTIONS") return res.status(204).end();
  next();
});
// listed origins, "*" wildcards (e.g. https://*.vercel.app) and the Android app's own origins
const fixed = ["https://localhost", "http://localhost", "capacitor://localhost"];
const wild = origins.filter((o) => o.includes("*")).map((o) => new RegExp("^" + o.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^.]+(?:\\.[^.]+)*") + "$"));
const originOk = (o) => !o || origins.includes(o) || fixed.includes(o) || wild.some((r) => r.test(o));
app.use(
  cors({
    origin: (o, cb) => cb(null, originOk(o)),
    credentials: true,
    exposedHeaders: ["Retry-After", "Content-Range", "Accept-Ranges"],
  })
);
app.use((_req, res, next) => {
  res.set({
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "X-Frame-Options": "DENY",
  });
  next();
});
app.use(express.json({ limit: "1mb" }));

app.get("/", (_req, res) => res.json({ ok: true, app: "HiMusic API" }));

// Music API needs a logged-in user, except the signed audio proxy (the <audio> tag can't send headers;
// it carries its own short-lived signature) and the debug pages.
const musicGate = (req, res, next) =>
  req.path.startsWith("/audio/") || req.path.startsWith("/debug") ? next() : auth(req, res, next);


// Shared by the always-on server (server.js) and the Vercel serverless function (api/index.js).
let appPromise = null;
let dbPromise = null;

function connectDb() {
  if (!process.env.MONGO_URI) throw new Error("MONGO_URI missing");
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  dbPromise ||= mongoose
    .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000, maxPoolSize: 5 })
    .then(() => {
      setResolveStore({
        get: async (key) => (await Resolved.findOne({ key }).lean())?.data || null,
        set: (key, data) => Resolved.updateOne({ key }, { data, expiresAt: new Date(Date.now() + 12 * 3600 * 1000) }, { upsert: true }),
        del: (key) => Resolved.deleteOne({ key }),
      });
    })
    .catch((e) => {
      dbPromise = null; // try again on the next request
      throw e;
    });
  return dbPromise;
}

export async function getApp() {
  appPromise ||= (async () => {
    const secret = process.env.JWT_SECRET || "";
    if (!secret) throw new Error("JWT_SECRET missing — set a long random string in the server environment.");
    if (secret.length < 24) console.warn("WARNING: JWT_SECRET is short; use 32+ random characters.");
    // routes that need the database wait for the (cached) connection; the music search / links do not
    const withDb = (req, res, next) => connectDb().then(() => next(), (e) => res.status(503).json({ error: "Database unavailable: " + e.message }));
    app.use("/api/auth", guestRouter()); // no database needed
    app.use("/api/auth", withDb, googleRouter(), await realAuthRouter());
    app.use("/api/music", musicGate, musicRoutes);
    app.use("/api/library", withDb, libraryRoutes);
    app.use("/api/social", withDb, socialRoutes);
    return app;
  })().catch((e) => {
    appPromise = null;
    throw e;
  });
  return appPromise;
}
export { connectDb };

export default async function handler(req, res) {
  try {
    const appInstance = await getApp();
    return appInstance(req, res);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: String(e.message || e) }));
  }
}
