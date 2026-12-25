import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Footer } from "@/components/layout/Footer";

const fustat = localFont({
  src: "../public/fonts/Fustat-VariableFont_wght.ttf",
  variable: "--font-fustat",
  display: "swap",
  declarations: [
    { prop: "ascent-override", value: "85%" },
    { prop: "descent-override", value: "15%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

export const metadata: Metadata = {
  title: "auditmee Custom Connect • Extensible Integrations & Automated Tests",
  description:
    "Connect unsupported tools like Oracle Cloud Infrastructure (OCI), map canonical compliance entities, and run deterministic automated compliance tests.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
      "max-video-preview": -1,
      "max-image-preview": "none",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${fustat.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-neutral-900 font-fustat selection:bg-blue-100 selection:text-blue-900 flex flex-col">
        <div className="flex-1 flex flex-col">{children}</div>
        <Footer />
      </body>
    </html>
  );
}
