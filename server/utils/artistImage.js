// Picks a portrait for an artist / hero and refuses to show a wrong one.
// Order: curated `image` > Wikipedia lead photo (article title must match the name) > YouTube channel whose NAME matches.
// Anything else -> "" (the app draws a neutral initials avatar). A song's video thumbnail is never used as a portrait.
import { ARTISTS } from "../data/curated.js";

export const norm = (s = "") =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\(.*?\)/g, " ")
    .replace(/\b(official|vevo|topic|music|channel|songs|singer|actor|actress|composer)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

const squash = (s) => norm(s).replace(/ /g, "");

// does a channel / article title really belong to `name`?
export function sameName(name, candidate, aliases = []) {
  const c = squash(candidate);
  if (!c) return false;
  for (const n of [name, ...aliases]) {
    const a = squash(n);
    if (!a) continue;
    if (a === c) return true;
    // "Sid Sriram" vs "Sid Sriram Official" is already handled by norm(); allow one name containing the other only
    // when the shorter one has 2+ words (so "Nani" never matches "Nani Gangireddy Vlogs")
    const short = a.length <= c.length ? n : candidate;
    const long = a.length <= c.length ? candidate : name;
    if (norm(short).split(" ").length >= 2 && squash(long).includes(squash(short)) && Math.abs(a.length - c.length) <= 6) return true;
  }
  return false;
}

const bigger = (u = "") => u.replace(/=s\d+-c-k-c0x[0-9a-f]+-no-rj/, "=s400-c-k-c0x00ffffff-no-rj").replace(/=s\d+(-c)?(-k)?/, (m) => (m.includes("-c") ? "=s400-c-k" : "=s400"));

export async function wikiImage(title) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 5000);
  try {
    const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, "_"))}`, {
      signal: ctl.signal,
      headers: { "user-agent": "HiMusic/1.0 (artist images)", accept: "application/json" },
    });
    if (!r.ok) return "";
    const d = await r.json();
    if (d.type === "disambiguation") return "";
    // the article returned must be the one we asked for (redirects to a different person are rejected)
    if (norm(d.title) !== norm(title)) return "";
    const src = d.thumbnail?.source || "";
    return src.replace(/\/\d+px-/, "/400px-");
  } catch {
    return "";
  } finally {
    clearTimeout(t);
  }
}

const memo = new Map();
// channels = result of searchArtists(name) (array of {id,name,thumbnail}) fetched lazily by the caller
export async function verifiedPortrait(name, getChannels) {
  if (memo.has(name)) return memo.get(name);
  const cfg = ARTISTS[name] || {};
  let image = cfg.image || "";
  if (!image && cfg.wiki) image = await wikiImage(cfg.wiki);
  let channel = null;
  try {
    const list = (await getChannels?.()) || [];
    channel = list.find((c) => sameName(name, c.name, cfg.aliases)) || null;
  } catch {}
  if (!image && channel?.thumbnail) image = bigger(channel.thumbnail);
  const out = { image, channelId: channel?.id || "" };
  if (image) memo.set(name, out); // never cache a miss (retry next time)
  return out;
}

// search results: keep matches first; unrelated channels lose their picture instead of showing a wrong face
export function strictArtists(q, results = []) {
  const qt = norm(q).split(" ").filter(Boolean);
  const loose = (n) => {
    const nt = norm(n).split(" ").filter(Boolean);
    return qt.length > 0 && qt.every((t) => nt.some((x) => x.startsWith(t)));
  };
  const withFlag = results.map((r) => ({ r, ok: sameName(q, r.name, ARTISTS[q]?.aliases || []) || loose(r.name) }));
  withFlag.sort((a, b) => Number(b.ok) - Number(a.ok));
  return withFlag.map(({ r, ok }) => (ok ? r : { ...r, thumbnail: "" }));
}
