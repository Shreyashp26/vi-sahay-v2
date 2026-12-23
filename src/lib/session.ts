import { cookies } from "next/headers";
import { COOKIE, sessionUser, type SessionUser } from "./auth";
import { getDb } from "./db";

/** For server components: the signed-in volunteer, or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  return sessionUser(getDb(), token);
}
