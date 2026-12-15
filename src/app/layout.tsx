import type { Metadata } from "next";
import { Baloo_2, Hind } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

const display = Baloo_2({ subsets: ["latin"], variable: "--font-display" });
const body = Hind({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "Family Expense Tracker",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
