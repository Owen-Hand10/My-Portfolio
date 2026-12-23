import type { Metadata } from "next";
import { Archivo, Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const archivo = Archivo({ subsets: ["latin"], axes: ["wdth"], variable: "--face-archivo" });
const inter = Inter({ subsets: ["latin"], variable: "--face-inter" });
const display = Playfair_Display({
  subsets: ["latin"],
  variable: "--face-playfair",
});

export const metadata: Metadata = {
  title: {
    default: "Stillside: a website and booking desk for photographers",
    template: "%s | Stillside",
  },
  description: "Show your photographs, take booking requests and plan each shoot in one place.",
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  ),
  openGraph: {
    title: "Stillside: a website and booking desk for photographers",
    description: "Show your photographs, take booking requests and plan each shoot in one place.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${archivo.variable} ${inter.variable} ${display.variable}`}>{children}</body>
    </html>
  );
}
