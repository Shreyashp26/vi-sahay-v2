import { Page } from "@/components/Shell";
import TrackClient from "./TrackClient";

export const metadata = { title: "Your request · Vi-Sahay 2.0", robots: { index: false } };

export default async function TrackPage({ params }: PageProps<"/track/[id]">) {
  const { id } = await params;
  return (
    <Page>
      <TrackClient id={id} />
    </Page>
  );
}
