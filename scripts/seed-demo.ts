import { randomBytes } from "node:crypto";
import { createUser } from "../src/lib/auth";
import { getDb } from "../src/lib/db";
import { listUnits } from "../src/lib/service";

// Creates one demo volunteer per unit (username demo-<unit>). Password from DEMO_PASSWORD, else a random one printed once.
const db = getDb();
const password = process.env.DEMO_PASSWORD ?? randomBytes(9).toString("base64url");
(async () => {
  for (const u of listUnits(db)) {
    const username = `demo-${u.id.replace(/^u-/, "")}`;
    try {
      await createUser(db, { username, password, unit_id: u.id });
      console.log(`created ${username} -> ${u.name}`);
    } catch (e) {
      console.log(`skipped ${username}: ${(e as Error).message}`);
    }
  }
  console.log(`\nPassword for all demo accounts: ${password}\n(demo accounts only; never use on a public server)`);
})();
