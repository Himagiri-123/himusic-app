// Vercel serverless entry: the whole Express API runs as one function (see vercel.json).
import { getApp } from "../app.js";

export default async function handler(req, res) {
  try {
    const app = await getApp();
    return app(req, res);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ error: String(e.message || e) }));
  }
}
