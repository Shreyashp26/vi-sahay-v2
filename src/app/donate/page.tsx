import { Page } from "@/components/Shell";
import DonateForm from "./DonateForm";

export const metadata = { title: "Donate (demo) · Vi-Sahay 2.0" };

export default function DonatePage() {
  return (
    <Page>
      <div className="mx-auto max-w-xl">
        <h1 className="text-3xl font-bold">Donate</h1>
        <p className="mt-2 rounded-lg bg-amber-500/15 px-3 py-2 text-sm text-amber-100 ring-1 ring-amber-400/40">Demo only. No money is taken, no card details are asked for, and nothing is sent to a payment provider. It only records a pledge so the flow can be shown.</p>
        <DonateForm />
      </div>
    </Page>
  );
}
