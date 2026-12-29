# Optional Google Sign-In (free)

HiMusic opens straight to Home in **Guest mode**. Everything (liked songs, history, playlists, downloads, settings) is saved on the device.
Signing in with Google (Settings > "Continue with Google") only adds cross-device sync: guest data is **merged** into the account, nothing is deleted.

## 1. Google Cloud Console (console.cloud.google.com, free)
1. Create a project > **APIs & Services > OAuth consent screen**: External, app name HiMusic, add your email. Keep "Testing" and add your Gmail under **Test users** (or Publish app).
2. **Credentials > Create credentials > OAuth client ID > Web application**
   - Authorised JavaScript origins: `https://himusic-app.vercel.app` (and `http://localhost:5173` for dev)
   - Copy the **Client ID** (`xxxx.apps.googleusercontent.com`). This is the ONE id used everywhere below.
3. **Create credentials > OAuth client ID > Android**
   - Package name: `com.himusic.app`
   - SHA-1 of the key that signs your APK (`himusic.keystore`):
     `keytool -list -v -keystore himusic.keystore -alias <your alias>` > copy "SHA1".
   - (No id from this client is put in the code; it just authorises the app to ask Google.)

## 2. Set the Client ID
- **API (Vercel project with Root Directory `server`)**: env `GOOGLE_CLIENT_ID` = the Web client ID (comma-separated list allowed in `GOOGLE_CLIENT_IDS`). Redeploy.
- **Frontend (Vercel project)**: env `VITE_GOOGLE_CLIENT_ID` = same Web client ID. Redeploy.
- GitHub repo > Settings > Variables > Actions: `GOOGLE_CLIENT_ID` = same id (used by the APK build).
- Server also needs `MONGODB_URI` and `JWT_SECRET` (already set) and Atlas Network Access `0.0.0.0/0`.

## 3. Build
Push, redeploy Vercel (frontend + API), run the GitHub Action, install the new APK.
If Google is not set up / offline, the app shows a snackbar and simply stays in Guest mode.

## Files changed
Server: `routes/google.js` (guest + Google), `middleware/auth.js`, `routes/library.js` (merge), `routes/social.js`, `models/User.js`, `app.js`.
Client: `store.jsx`, `localLib.js`, `google.js`, `api.js`, `App.jsx` (no login wall; `Auth.jsx` removed), `Home.jsx`, `Settings.jsx`, `ImportSheet.jsx`, `Collection.jsx`, `Wrapped.jsx`, `styles.css`.
Android: `GoogleAuthPlugin.java`, `MainActivity.java`, `app/build.gradle` (play-services-auth).
