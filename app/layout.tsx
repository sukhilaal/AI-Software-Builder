import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BuildBuddy — Your AI product team",
  description: "Turn an idea into a working app with a team of AI software agents.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
