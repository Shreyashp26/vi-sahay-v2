import { notFound, redirect } from "next/navigation";
import { Page } from "@/components/Shell";
import { getDb } from "@/lib/db";
import { getUnit } from "@/lib/service";
import { currentUser } from "@/lib/session";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unit dashboard · Vi-Sahay 2.0", robots: { index: false } };

export default async function UnitPage({ params }: PageProps<"/volunteer/[unitId]">) {
  const { unitId } = await params;
  const user = await currentUser();
  if (!user) redirect("/volunteer/login");
  if (user.unit_id !== unitId) redirect(`/volunteer/${user.unit_id}`);
  const unit = getUnit(getDb(), unitId);
  if (!unit) notFound();
  return (
    <Page wide>
      <Dashboard unit={unit} username={user.username} />
    </Page>
  );
}
