import { redirect } from "next/navigation";
import { currentUser } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function VolunteerHome() {
  const user = await currentUser();
  redirect(user ? `/volunteer/${user.unit_id}` : "/volunteer/login");
}
