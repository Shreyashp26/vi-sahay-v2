import { redirect } from "next/navigation";
import { Card } from "@/components/Bits";
import { Page } from "@/components/Shell";
import { currentUser } from "@/lib/session";
import LoginForm from "./LoginForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Volunteer sign-in · Vi-Sahay 2.0" };

export default async function LoginPage() {
  const user = await currentUser();
  if (user) redirect(`/volunteer/${user.unit_id}`);
  return (
    <Page>
      <div className="mx-auto max-w-md">
        <h1 className="text-3xl font-bold">Volunteer sign-in</h1>
        <p className="mt-2 text-sm text-muted">Each account belongs to one NSS/NCC unit and only sees that unit&apos;s requests, including phone numbers and locations.</p>
        <Card className="mt-6"><LoginForm /></Card>
        <p className="mt-4 text-xs text-muted">Accounts are created by the project owner (see the README). There is no public sign-up, so strangers cannot register as volunteers.</p>
      </div>
    </Page>
  );
}
