/**
 * Optional first-run setup for hosted deployments (no shell needed):
 * BOOTSTRAP_VOLUNTEERS="u-pune:asha:a-long-password,u-delhi:ravi:another-long-password"
 * Creates missing accounts at startup. Set it as a secret on your host, never in the code.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const spec = process.env.BOOTSTRAP_VOLUNTEERS;
  if (!spec) return;
  const { createUser } = await import("./lib/auth");
  const { getDb } = await import("./lib/db");
  const db = getDb();
  for (const item of spec.split(",").map((s) => s.trim()).filter(Boolean)) {
    const [unit_id, username, ...rest] = item.split(":");
    const password = rest.join(":");
    const exists = db.prepare("SELECT 1 FROM users WHERE username = ?").get(username ?? "");
    if (exists) continue;
    try {
      await createUser(db, { unit_id, username, password });
      console.log(`Created volunteer account ${username} for ${unit_id}`);
    } catch (e) {
      console.warn(`Could not create ${username}: ${(e as Error).message}`);
    }
  }
}
