// The library (liked songs, history, playlists) lives on the device first. These are plain helpers
// used by the store; the server copy (Google account) only mirrors it.
export const GUEST = "guest";
export const EMPTY = { liked: [], history: [], playlists: [] };
export const newId = () => "l_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const isLocalId = (id) => String(id).startsWith("l_");

export const readLib = (uid) => {
  try {
    const l = JSON.parse(localStorage.getItem("hm_lib_" + uid));
    return l && typeof l === "object" ? { ...EMPTY, ...l } : EMPTY;
  } catch {
    return EMPTY;
  }
};
export const writeLib = (uid, lib) => {
  try {
    localStorage.setItem("hm_lib_" + uid, JSON.stringify(lib));
  } catch {}
};
export const isDirty = (uid) => {
  try {
    return localStorage.getItem("hm_dirty_" + uid) === "1";
  } catch {
    return false;
  }
};
export const setDirty = (uid, on) => {
  try {
    on ? localStorage.setItem("hm_dirty_" + uid, "1") : localStorage.removeItem("hm_dirty_" + uid);
  } catch {}
};

// merge b into a without removing anything (same rules as the server's /library/merge)
export function unionLib(a, b) {
  const have = new Set(a.liked.map((s) => s.id));
  const liked = [...b.liked.filter((s) => !have.has(s.id)), ...a.liked];
  const seen = new Set();
  const history = [...b.history, ...a.history].filter((s) => !seen.has(s.id) && seen.add(s.id)).slice(0, 50);
  const playlists = a.playlists.map((p) => ({ ...p, songs: [...p.songs] }));
  for (const lp of b.playlists) {
    let p = playlists.find((x) => x.name.toLowerCase() === lp.name.toLowerCase());
    if (!p) playlists.push((p = { ...lp, songs: [] }));
    for (const s of lp.songs) if (!p.songs.some((x) => x.id === s.id)) p.songs.push(s);
  }
  return { liked, history, playlists };
}
