import type { Metadata } from "next";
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
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
