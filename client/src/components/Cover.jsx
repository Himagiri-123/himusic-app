import { useEffect, useMemo, useState } from "react";
import Icon from "./Icon.jsx";

// Highest-resolution candidates for a thumbnail URL, best first (the last one is always the original).
// YouTube: maxres -> sd -> hq -> original. Google image hosts (=w60-h60 / =s88): ask for a big square.
export function hiRes(src, px = 300) {
  if (!src) return [];
  const want = Math.min(1200, Math.max(256, Math.round(px * (window.devicePixelRatio || 2))));
  const yt = src.match(/^(https?:\/\/(?:i|img)\.ytimg\.com\/vi(?:_webp)?\/[\w-]{6,15}\/)[a-z0-9]*default\.(jpg|webp)/i);
  if (yt) {
    const list = [];
    if (want > 480) list.push(yt[1] + "maxresdefault.jpg", yt[1] + "sddefault.jpg");
    else if (want > 320) list.push(yt[1] + "sddefault.jpg");
    list.push(yt[1] + "hqdefault.jpg", src);
    return [...new Set(list)];
  }
  if (/googleusercontent\.com|ggpht\.com/.test(src)) {
    const up = src.replace(/=w\d+-h\d+[^?]*$/, `=w${want}-h${want}-l90-rj`).replace(/=s\d+[^?]*$/, `=s${want}-c`);
    return [...new Set([up, src])];
  }
  if (/upload\.wikimedia\.org/.test(src)) return [src.replace(/\/\d+px-/, `/${Math.min(800, want)}px-`), src];
  return [src];
}

const initials = (n = "") => n.trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase();
const hue = (n = "") => [...n].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);

// Songs/albums = square, artists = round. Crisp: sharp source, object-fit cover, no filters.
// `name` (artists): when there is no verified photo, a neutral initials avatar is drawn instead.
export default function Cover({ src, round = false, size, className = "", alt = "", icon, name }) {
  const list = useMemo(() => hiRes(src, size || 160), [src, size]);
  const [i, setI] = useState(0);
  useEffect(() => setI(0), [src]);
  const url = list[i];
  const bad = !url;
  // YouTube answers a missing maxres/sd image with a tiny placeholder: treat that as a miss and use the next size
  const onLoad = (e) => {
    const im = e.currentTarget;
    if (/ytimg\.com/.test(im.src) && im.naturalWidth > 0 && im.naturalWidth <= 120 && i < list.length - 1) setI(i + 1);
  };
  return (
    <div className={`cover${round ? " round" : ""} ${className}`} style={size ? { width: size, height: size } : undefined}>
      {!bad ? (
        <img src={url} alt={alt} loading="lazy" decoding="async" referrerPolicy="no-referrer" onLoad={onLoad} onError={() => setI(i + 1)} />
      ) : name ? (
        <div className="cover-ph avatar-ph" style={{ "--h": hue(name) }} aria-label={name}>
          <span>{initials(name)}</span>
        </div>
      ) : (
        <div className="cover-ph">
          <Icon name={icon || (round ? "user" : "library")} size={size ? Math.round(size / 2.4) : 28} />
        </div>
      )}
    </div>
  );
}
