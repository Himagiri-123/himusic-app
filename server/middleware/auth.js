import jwt from "jsonwebtoken";

export default function auth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Not logged in" });
  try {
    const p = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = p.id;
    req.isGuest = p.guest === true; // guest tokens only open the music API; accounts own a library
    next();
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
}

export function noGuest(req, res, next) {
  if (req.isGuest) return res.status(403).json({ error: "Sign in with Google to use this" });
  next();
}
