import type { Metadata } from "next";
import { Figtree } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ subsets: ["latin"], variable: "--font-figtree" });

export const metadata: Metadata = {
  title: "Repo explainer",
  description: "Paste a public GitHub URL and get a one-page map of how the code works.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={figtree.variable} style={{ colorScheme: "dark" }}>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
