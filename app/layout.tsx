import type { Metadata } from "next";
import "./globals.css";
import { Nav } from "@/components/Nav";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: "tuwa — an AI phone network",
  description:
    "tuwa is an AI phone network that connects people speaking 100+ languages and the agents on the internet. Call anyone, anywhere, in your native tongue.",
  openGraph: {
    title: "tuwa — an AI phone network",
    description:
      "Speak your native language. The other side hears theirs. Compatible with any phone — no app required.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen font-sans antialiased">
        <Nav />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
