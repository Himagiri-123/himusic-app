import { usePlayer } from "../PlayerContext.jsx";
import { useNav } from "../nav.jsx";
import { cleanArtist, cleanSongTitle } from "../hooks.js";
import Cover from "./Cover.jsx";

// typographic poster used when a movie has no verified poster image
export function MoviePoster({ movie, size }) {
  const hue = [...movie.title].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 11);
  return movie.thumbnail ? (
    <Cover src={movie.thumbnail} size={size} className="poster" />
  ) : (
    <div className="cover poster poster-ph" style={{ "--h": hue, ...(size ? { width: size, height: size * 1.4 } : {}) }}>
      <span>{movie.title}</span>
    </div>
  );
}

// Horizontal scrolling row: songs (square covers), artists (round photos) or movies (posters)
export default function Shelf({ title, items, type = "songs" }) {
  const { play, current } = usePlayer();
  const nav = useNav();
  if (!items?.length) return null;
  return (
    <section className="shelf">
      <h2 className="sec-h">{title}</h2>
      <div className="shelf-row">
        {items.map((it) =>
          type === "artists" ? (
            <button key={it.id} className="card artist" onClick={() => nav.push({ type: "artist", artist: it })}>
              <Cover src={it.thumbnail} round name={it.name} />
              <div className="card-title center">{it.name}</div>
              <div className="card-sub center">{String(it.id).startsWith("hero-") ? "Hero" : "Artist"}</div>
            </button>
          ) : type === "movies" ? (
            <button key={it.id} className="card movie" onClick={() => nav.push({ type: "movie", movie: it })}>
              <MoviePoster movie={it} />
              <div className="card-title">{it.title}</div>
              <div className="card-sub">{[it.year || "", it.hero].filter(Boolean).join(" · ")}</div>
            </button>
          ) : (
            <button key={it.id} className={"card" + (current?.id === it.id ? " active" : "")} onClick={() => play(it, items)}>
              <Cover src={it.thumbnail} />
              <div className="card-title">{type === "songs" ? cleanSongTitle(it.title) : it.title}</div>
              <div className="card-sub">{cleanArtist(it.artist)}</div>
            </button>
          )
        )}
      </div>
    </section>
  );
}
