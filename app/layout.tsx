import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI-Software-builder — Your AI product team",
  description: "Turn your idea into a working website or game with AI-Software-builder.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
