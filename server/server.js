import "dotenv/config";
import { getApp, connectDb } from "./app.js";

// Always-on server (Render / your own machine / local development).
async function start() {
  const app = await getApp();
  await connectDb();
  console.log("MongoDB connected");
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`API on :${PORT}`));
}
start().catch((e) => {
  console.error(e);
  process.exit(1);
});
