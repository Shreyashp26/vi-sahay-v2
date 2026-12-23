import { notFound } from "next/navigation";
import { Page } from "@/components/Shell";
import { getDb } from "@/lib/db";
import { getUnit } from "@/lib/service";
import Dashboard from "./Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Unit dashboard · Vi-Sahay 2.0", robots: { index: false } };

export default async function UnitPage({ params }: PageProps<"/volunteer/[unitId]">) {
  const { unitId } = await params;
  const unit = getUnit(getDb(), unitId);
  if (!unit) notFound();
  return (
    <Page wide>
      <Dashboard unit={unit} />
    </Page>
  );
}
