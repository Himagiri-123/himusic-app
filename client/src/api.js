const BASE = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/$/, "");

async function request(path, opts = {}) {
  const { method = "GET", body, timeout = 25000, retry } = opts;
  // "Offline only" mode: the app makes no network calls at all (login/logout excluded)
  if (typeof window !== "undefined" && window.__hmOffline && !path.startsWith("/api/auth")) {
    const err = new Error("Offline mode is on");
    err.status = 0;
    err.offline = true;
    throw err;
  }
  let token = localStorage.getItem("hm_token");
  const isAccount = !!token;
  if (!token && !path.startsWith("/api/auth/")) token = await ensureGuest().catch(() => null);
  // a sleeping free server can take 30 s+ to wake: give up quickly, retry once (GET only), and keep the UI responsive
  const attempt = async () => {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeout);
    try {
      return await fetch(BASE + path, {
        method,
        signal: ctl.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
      });
    } finally {
      clearTimeout(timer);
    }
  };
  let res;
  try {
    res = await attempt();
  } catch (e) {
    if (!(retry ?? method === "GET")) throw e;
    await new Promise((r) => setTimeout(r, 1200));
    res = await attempt();
  }
  let data = {};
  try {
    data = await res.json();
  } catch {}
  if (!res.ok) {
    if (res.status === 401 && !path.startsWith("/api/auth/")) {
      if (isAccount) window.dispatchEvent(new Event("hm-unauthorized"));
      else if (!opts._retried) {
        // expired/invalid guest token: get a fresh one and try once more
        try { localStorage.removeItem("hm_guest_token"); } catch {}
        return request(path, { method, body, timeout, retry, _retried: true });
      }
    }
    const err = new Error(data.error || "Request failed");
    err.status = res.status;
    err.retryAfter = data.retryAfter;
    throw err;
  }
  return data;
}

// Guest mode: an anonymous token (no email, no password) so the music API works without an account
let guestPromise = null;
export function ensureGuest() {
  try {
    const t = localStorage.getItem("hm_guest_token");
    if (t) return Promise.resolve(t);
  } catch {}
  if (!guestPromise) {
    guestPromise = request("/api/auth/guest", { method: "POST", timeout: 8000, retry: false })
      .then((d) => {
        try { localStorage.setItem("hm_guest_token", d.token); } catch {}
        return d.token;
      })
      .finally(() => { guestPromise = null; });
  }
  return guestPromise;
}

export const API_BASE = BASE;
const enc = encodeURIComponent;

export const api = {
  google: (idToken) => request("/api/auth/google", { method: "POST", body: { idToken }, timeout: 15000, retry: false }),
  mergeLibrary: (lib) => request("/api/library/merge", { method: "POST", body: lib, timeout: 20000, retry: false }),
  register: (b) => request("/api/auth/register", { method: "POST", body: b }),
  login: (b) => request("/api/auth/login", { method: "POST", body: b }),
  verify: (b) => request("/api/auth/verify", { method: "POST", body: b }),
  resend: (b) => request("/api/auth/resend", { method: "POST", body: b }),
  forgot: (b) => request("/api/auth/forgot", { method: "POST", body: b }),
  reset: (b) => request("/api/auth/reset", { method: "POST", body: b }),

  search: (q) => request(`/api/music/search?q=${enc(q)}`),
  artists: (q) => request(`/api/music/artists?q=${enc(q)}`),
  suggest: (q) => request(`/api/music/suggest?q=${enc(q)}`),
  home: (artist) => request(`/api/music/home${artist ? `?artist=${enc(artist)}` : ""}`),
  stream: (id, q = "normal", song) =>
    request(`/api/music/stream/${id}?q=${q}${song?.title ? `&t=${enc(song.title)}&a=${enc(song.artist || "")}&d=${Math.round(song.duration || 0)}` : ""}`),
  // signed play links for many songs at once; nothing is looked up until the player asks for the audio
  links: (songs, q = "normal") =>
    request("/api/music/links", {
      method: "POST",
      body: { q, songs: songs.map((s) => ({ id: s.id, title: s.title || "", artist: s.artist || "", duration: Math.round(s.duration || 0) })) },
      timeout: 6000,
      retry: false,
    }),
  related: (song, exclude = [], anchor = {}) =>
    request(
      `/api/music/related?title=${enc(song.title || "")}&artist=${enc(song.artist || "")}&exclude=${enc(exclude.slice(-40).join(","))}` +
        (anchor.mood ? `&mood=${enc(anchor.mood)}` : "") +
        (anchor.lang ? `&lang=${enc(anchor.lang)}` : ""),
      { timeout: 8000, retry: false }
    ),
  movies: () => request("/api/music/movies"),
  movieMatch: (q) => request(`/api/music/movie-match?q=${enc(q)}`, { timeout: 6000, retry: false }),
  movie: (title, year) => request(`/api/music/movie?title=${enc(title)}&year=${year || 0}`, { timeout: 20000 }),
  lyrics: (s) =>
    request(`/api/music/lyrics?title=${enc(s.title || "")}&artist=${enc(s.artist || "")}&duration=${Math.round(s.duration || 0)}`),

  // sharing, shared playlists, import, wrapped
  sharePlaylist: (body) => request("/api/social/share", { method: "POST", body }),
  sharedPlaylist: (code) => request(`/api/social/share/${enc(code)}`),
  importPreview: (url) => request(`/api/social/import/preview?url=${enc(url)}`),
  bulkAdd: (pid, songs) => request(`/api/library/playlists/${pid}/songs/bulk`, { method: "POST", body: { songs } }),
  collabs: () => request("/api/social/collab"),
  collab: (id) => request(`/api/social/collab/${id}`),
  createCollab: (name) => request("/api/social/collab", { method: "POST", body: { name } }),
  joinCollab: (code) => request("/api/social/collab/join", { method: "POST", body: { code } }),
  collabAdd: (id, song) => request(`/api/social/collab/${id}/songs`, { method: "POST", body: song }),
  collabRemove: (id, sid) => request(`/api/social/collab/${id}/songs/${sid}`, { method: "DELETE" }),
  collabLeave: (id) => request(`/api/social/collab/${id}/leave`, { method: "POST" }),
  playStat: (song, secs) => request("/api/social/stats/play", { method: "POST", body: { ...song, secs } }),
  wrapped: (year) => request(`/api/social/stats/wrapped?year=${year}`),

  library: () => request("/api/library"),
  like: (song) => request("/api/library/like", { method: "POST", body: song }),
  addHistory: (song) => request("/api/library/history", { method: "POST", body: song }),
  createPlaylist: (name, cover = "") =>
    request("/api/library/playlists", { method: "POST", body: { name, cover } }),
  updatePlaylist: (id, patch) => request(`/api/library/playlists/${id}`, { method: "PATCH", body: patch }),
  deletePlaylist: (id) => request(`/api/library/playlists/${id}`, { method: "DELETE" }),
  addToPlaylist: (id, song) => request(`/api/library/playlists/${id}/songs`, { method: "POST", body: song }),
  removeFromPlaylist: (id, sid) => request(`/api/library/playlists/${id}/songs/${sid}`, { method: "DELETE" }),
};
