import { Page } from "@/components/Shell";
import HelpForm from "./HelpForm";

export const metadata = { title: "Ask for help · Vi-Sahay 2.0" };

export default function HelpPage() {
  return (
    <Page>
      <div className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-bold">Ask for help</h1>
        <p className="mt-2 text-sm text-muted">Describe what is happening in English, Hindi or Marathi. If life is in danger, call <a className="font-bold text-white underline" href="tel:112">112</a> first.</p>
        <HelpForm />
      </div>
    </Page>
  );
}
