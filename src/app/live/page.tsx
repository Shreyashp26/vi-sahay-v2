import { Page } from "@/components/Shell";
import LiveClient from "./LiveClient";

export const metadata = { title: "Live India conditions · Vi-Sahay 2.0", description: "Weather, earthquakes and disaster alerts for India, updated automatically." };

export default function LivePage() {
  return (
    <Page>
      <h1 className="text-3xl font-bold">What is happening now</h1>
      <p className="mt-2 max-w-2xl text-sm text-muted">Weather forecasts, earthquakes and disaster alerts for India. It updates by itself every few minutes from free public sources. Forecasts here are model data, <b>not official warnings</b>: for those see <a className="text-teal underline" href="https://mausam.imd.gov.in/" target="_blank" rel="noreferrer">IMD</a> and your local authorities.</p>
      <LiveClient />
    </Page>
  );
}
