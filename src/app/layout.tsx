import type { Metadata, Viewport } from "next";
import { Anuphan } from "next/font/google";
import "./globals.css";

// Anuphan has both Thai and Latin glyphs, so Thai text doesn't fall back to a system font.
const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
});

export const metadata: Metadata = {
  title: "Inside My Fridge",
  description: "Shared fridge tracker for bambam and nano",
  // iPhone "Add to Home Screen": open full-screen like an app.
  appleWebApp: { capable: true, title: "My Fridge", statusBarStyle: "default" },
};

// Browser bar color follows light / dark mode (same as the page background).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f7f5" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0f11" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
