# Run the HiMusic API on Vercel (no Render)

The API (search, home, library, login) now also runs as a Vercel serverless function.
Android playback does not use any server at all (the phone finds the audio itself).

## 1. Create a second Vercel project for the API
1. Vercel → Add New → Project → pick the same GitHub repo `himusic-app`.
2. **Root Directory: `server`**. Framework preset: Other. No build command.
3. Environment variables (copy them from Render):
   - `MONGO_URI`, `JWT_SECRET` (required)
   - `CLIENT_ORIGIN` = `https://himusic-app.vercel.app` (comma-separated if more), plus any mail vars you use
4. Deploy. You get an address like `https://himusic-api.vercel.app` (open it: it shows `{"ok":true,"app":"HiMusic API"}`).

## 2. Point the app at it
In the **frontend** Vercel project (`himusic-app`): Settings → Environment Variables →
`VITE_API_URL` = the new API address (no trailing slash) → Redeploy.

## 3. MongoDB Atlas
Network Access → allow `0.0.0.0/0` (Vercel has no fixed IP).

Render can stay switched off. `server/server.js` still works for any always-on host.
