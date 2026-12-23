import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vi-Sahay 2.0: disaster help, routed to nearby volunteers",
  description: "Ask for help in English, Hindi or Marathi. AI triage sends your request to the nearest NSS/NCC volunteer unit. Demo project.",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#0b1220" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
