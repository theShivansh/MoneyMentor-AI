import type { Metadata, Viewport } from "next";
import "./globals.css";
import { StoreProvider } from "@/lib/store";

export const metadata: Metadata = {
  title: "MoneyMentor — read your salary line by line",
  description:
    "A personal CFO for Indian households. Budget, emergency cushion, goals, SIP forecasts and FY 2026-27 tax, then a 90-day plan from an agent council that shows its maths.",
  openGraph: {
    title: "MoneyMentor",
    description: "Read your salary line by line, then sign a promise to pay yourself first.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#e8e5f1",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body>
        <StoreProvider>{children}</StoreProvider>
      </body>
    </html>
  );
}
