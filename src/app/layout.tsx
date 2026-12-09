import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MantraCare Integration Portal",
  description:
    "Explore MantraCare SSO and API integration options and download client-ready API documentation.",
  referrer: "no-referrer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#f6f8fc] text-slate-900">
        {children}
      </body>
    </html>
  );
}
