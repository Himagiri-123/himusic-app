import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { api } from "./api";
import { EMPTY, GUEST, isDirty, isLocalId, newId, readLib, setDirty, unionLib, writeLib } from "./localLib.js";
import { googleSignIn, googleSignOut } from "./google.js";

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const slim = (s) => ({
  id: s.id,
  title: s.title,
  artist: s.artist,
  thumbnail: s.thumbnail,
  duration: s.duration,
});

export function AppProvider({ children }) {
  // user = a Google account, or null = guest (the default: no login wall, everything is saved on this device)
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("hm_user") || "null");
    } catch {
      return null;
    }
  });
  const uid = user?.id || GUEST;
  const [lib, setLib] = useState(() => readLib(uid));
  const [libLoaded, setLibLoaded] = useState(!user);
  const [menu, setMenu] = useState(null); // { song, onRemove }
  const [picker, setPicker] = useState(null); // song to add to a playlist
  const [editor, setEditor] = useState(null); // {} = new playlist, { playlist } = edit
  const [toast, setToast] = useState("");
  const [collabs, setCollabs] = useState([]); // shared playlists I'm part of
  const [importOpen, setImportOpen] = useState(false);
  const [wrappedOpen, setWrappedOpen] = useState(false);
  const toastTimer = useRef();

  const showToast = useCallback((m) => {
    setToast(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), Math.min(6000, 2200 + String(m).length * 35));
  }, []);
  const hideToast = useCallback(() => {
    clearTimeout(toastTimer.current);
    setToast("");
  }, []);

  // back to guest mode; the guest library on this device is untouched
  const logout = useCallback(() => {
    localStorage.removeItem("hm_token");
    localStorage.removeItem("hm_user");
    setUser(null);
    setLib(readLib(GUEST));
    setLibLoaded(true);
  }, []);

  // the server copy mirrors the device. If something could not be uploaded earlier, push it first (merge never deletes).
  const refresh = useCallback(async () => {
    if (!user) return setLibLoaded(true);
    try {
      if (isDirty(user.id)) {
        const r = await api.mergeLibrary(readLib(user.id));
        setLib({ liked: r.liked, history: r.history, playlists: r.playlists });
        setDirty(user.id, false);
      } else setLib(await api.library());
    } catch (e) {
      if (e.status === 401) return logout();
    }
    setLibLoaded(true);
  }, [logout, user]);

  const refreshCollabs = useCallback(async () => {
    try {
      setCollabs((await api.collabs()).collabs);
    } catch {}
  }, []);

  useEffect(() => {
    if (user) {
      refresh();
      refreshCollabs();
    } else setCollabs([]);
  }, [user, refresh, refreshCollabs]);

  const upsertCollab = (c) => setCollabs((l) => (l.some((x) => x.id === c.id) ? l.map((x) => (x.id === c.id ? c : x)) : [c, ...l]));
  const needAccount = () => {
    if (!user) throw new Error("Sign in with Google (Settings) to use shared playlists");
  };
  const createCollab = async (name) => {
    needAccount();
    const c = await api.createCollab(name);
    upsertCollab(c);
    showToast("Shared playlist created");
    return c;
  };
  const joinCollab = async (code) => {
    needAccount();
    const c = await api.joinCollab(code);
    upsertCollab(c);
    return c;
  };
  const addToCollab = async (id, song) => {
    needAccount();
    upsertCollab(await api.collabAdd(id, slim(song)));
    showToast("Added to shared playlist");
  };
  const removeFromCollab = async (id, sid) => upsertCollab(await api.collabRemove(id, sid));
  const leaveCollab = async (id) => {
    await api.collabLeave(id);
    setCollabs((l) => l.filter((x) => x.id !== id));
  };

  // every change is saved on the device at once (works with the server offline)
  useEffect(() => {
    if (libLoaded) writeLib(uid, lib);
  }, [lib, libLoaded, uid]);

  useEffect(() => {
    const h = () => logout();
    window.addEventListener("hm-unauthorized", h);
    return () => window.removeEventListener("hm-unauthorized", h);
  }, [logout]);

  const acceptAuth = (data) => {
    localStorage.setItem("hm_token", data.token);
    localStorage.setItem("hm_user", JSON.stringify(data.user));
    setUser(data.user);
    setLib(readLib(data.user.id));
    setLibLoaded(false);
  };

  // Google sign-in: the guest library is merged into the account (nothing on the device is removed)
  const signInWithGoogle = async () => {
    try {
      const idToken = await googleSignIn();
      if (!idToken) return false; // cancelled
      const data = await api.google(idToken);
      const guest = readLib(GUEST);
      const merged = unionLib(readLib(data.user.id), guest);
      writeLib(data.user.id, merged);
      setDirty(data.user.id, true); // refresh() uploads the merge and adopts the account's full library
      acceptAuth(data);
      showToast("Signed in. Your playlists and liked songs are syncing.");
      return true;
    } catch (e) {
      showToast(e?.message && !/Failed to fetch|abort/i.test(e.message) ? e.message : "Could not sign in right now. You are still in Guest mode.");
      return false;
    }
  };
  const signOutAccount = async () => {
    await googleSignOut();
    logout();
  };

  const isLiked = (id) => lib.liked.some((s) => s.id === id);

  // local first: the change is applied and saved on the device, then mirrored to the account (if any).
  // A failed mirror is not an error: it is marked and uploaded on the next refresh.
  const mirror = async (fn, pid) => {
    if (!user) return null;
    if (pid && isLocalId(pid)) return setDirty(user.id, true); // playlist not on the server yet
    try {
      return await fn();
    } catch (e) {
      if (e.status === 401) return logout();
      setDirty(user.id, true);
      return null;
    }
  };

  const toggleLike = async (song) => {
    const was = isLiked(song.id);
    const s = slim(song);
    setLib((l) => ({ ...l, liked: was ? l.liked.filter((x) => x.id !== s.id) : [s, ...l.liked] }));
    showToast(was ? "Removed from Liked Songs" : "Added to Liked Songs");
    mirror(() => api.like(s));
  };

  const addHistory = useCallback(
    async (song) => {
      const s = slim(song);
      setLib((l) => ({ ...l, history: [s, ...l.history.filter((x) => x.id !== s.id)].slice(0, 50) }));
      mirror(() => api.addHistory(s));
    },
    [user] // eslint-disable-line
  );

  const createPlaylist = async (name, cover = "") => {
    const p = { _id: newId(), name: String(name).trim().slice(0, 80), cover, songs: [] };
    if (user) {
      try {
        const r = await api.createPlaylist(p.name, cover); // account: use the server id when reachable
        const real = r.playlists[r.playlists.length - 1];
        setLib((l) => ({ ...l, playlists: [...l.playlists, { ...real }] }));
        showToast("Playlist created");
        return real;
      } catch (e) {
        if (e.status === 401) return logout();
        setDirty(user.id, true);
      }
    }
    setLib((l) => ({ ...l, playlists: [...l.playlists, p] }));
    showToast("Playlist created");
    return p;
  };
  const updatePlaylist = async (id, patch) => {
    setLib((l) => ({ ...l, playlists: l.playlists.map((p) => (String(p._id) === String(id) ? { ...p, ...patch } : p)) }));
    showToast("Playlist updated");
    mirror(() => api.updatePlaylist(id, patch), id);
  };
  const deletePlaylist = async (id) => {
    setLib((l) => ({ ...l, playlists: l.playlists.filter((p) => String(p._id) !== String(id)) }));
    showToast("Playlist deleted");
    mirror(() => api.deletePlaylist(id), id);
  };
  const addToPlaylist = async (pid, song) => {
    const s = slim(song);
    setLib((l) => ({ ...l, playlists: l.playlists.map((p) => (String(p._id) === String(pid) && !p.songs.some((x) => x.id === s.id) ? { ...p, songs: [...p.songs, s] } : p)) }));
    showToast("Added to playlist");
    mirror(() => api.addToPlaylist(pid, s), pid);
  };
  const bulkAddToPlaylist = async (pid, songs) => {
    const list = songs.map(slim);
    setLib((l) => ({
      ...l,
      playlists: l.playlists.map((p) => (String(p._id) === String(pid) ? { ...p, songs: [...p.songs, ...list.filter((s) => !p.songs.some((x) => x.id === s.id))] } : p)),
    }));
    mirror(async () => {
      for (let k = 0; k < list.length; k += 100) await api.bulkAdd(pid, list.slice(k, k + 100));
    }, pid);
  };
  const removeFromPlaylist = async (pid, sid) => {
    setLib((l) => ({ ...l, playlists: l.playlists.map((p) => (String(p._id) === String(pid) ? { ...p, songs: p.songs.filter((x) => x.id !== sid) } : p)) }));
    showToast("Removed from playlist");
    mirror(() => api.removeFromPlaylist(pid, sid), pid);
  };

  return (
    <Ctx.Provider
      value={{
        user, lib, libLoaded, menu, setMenu, picker, setPicker, editor, setEditor, toast, showToast, hideToast,
        logout, signInWithGoogle, signOutAccount, acceptAuth, isLiked, toggleLike, addHistory,
        collabs, upsertCollab, createCollab, joinCollab, addToCollab, removeFromCollab, leaveCollab, importOpen, setImportOpen, wrappedOpen, setWrappedOpen, refresh,
        createPlaylist, updatePlaylist, deletePlaylist, addToPlaylist, bulkAddToPlaylist, removeFromPlaylist,
      }}
    >
      {children}
    </Ctx.Provider>
  );
}
