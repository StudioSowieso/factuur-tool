import type { Metadata, Viewport } from "next";
import "@fontsource/outfit/latin-400.css";
import "@fontsource/outfit/latin-500.css";
import "@fontsource/outfit/latin-600.css";
import "@fontsource/outfit/latin-700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Factuur maken — Studio Sowieso",
  description:
    "Maak een factuur met betaal-QR en download hem als PDF. Er wordt niets opgeslagen.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#88d29f",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="nl">
      <body>{children}</body>
    </html>
  );
}
