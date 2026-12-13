import type { Metadata } from "next";
import "./global.css";
import BuildTrackShortcut from "./BuildTrackShortcut";

export const metadata: Metadata = {
  title: "WorkforceIQ Enterprise",
  description: "Workforce management dashboard",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}
        <BuildTrackShortcut />
      </body>
    </html>
  );
}
