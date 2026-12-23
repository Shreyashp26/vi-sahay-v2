import { createUser } from "../src/lib/auth";
import { getDb } from "../src/lib/db";

// Usage: VOLUNTEER_PASSWORD='at least 10 chars' npm run create-volunteer -- <unit-id> <username>
const [unit, username] = process.argv.slice(2);
const password = process.env.VOLUNTEER_PASSWORD;
if (!unit || !username || !password) {
  console.error("Usage: VOLUNTEER_PASSWORD='...' npm run create-volunteer -- <unit-id> <username>");
  process.exit(1);
}
createUser(getDb(), { unit_id: unit, username, password })
  .then((u) => console.log(`Created ${u.username} for unit ${u.unit_id}`))
  .catch((e) => { console.error(e.message); process.exit(1); });
