import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible, Cabin, Geist_Mono, Lexend } from "next/font/google";

import "../index.css";
import Header from "@/components/header";
import Providers from "@/components/providers";
import { PRESET_BOOT_SCRIPT } from "@/lib/preset-theme";

const cabin = Cabin({
  variable: "--font-cabin",
  subsets: ["latin"],
  axes: ["wdth"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const atkinson = Atkinson_Hyperlegible({
  weight: ["400", "700"],
  variable: "--font-atkinson",
  subsets: ["latin"],
});

const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LangURS — Textbook pages rewritten for how you read",
  description:
    "Paste a textbook page and get it back in short, clear chunks with audio, a home-language glossary, readability scores and a check that the meaning was kept. Designed with dyslexia, ADHD and ESL needs in mind.",
  openGraph: {
    title: "LangURS — Textbook pages rewritten for how you read",
    description: "Short chunks, audio, a home-language glossary, and proof the meaning was kept.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#131313" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* oxlint-disable-next-line react/no-danger -- static boot script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: PRESET_BOOT_SCRIPT }} />
      </head>
      <body
        className={`${cabin.variable} ${geistMono.variable} ${atkinson.variable} ${lexend.variable} antialiased`}
      >
        <Providers>
          <a
            href="#main"
            className="sr-only z-50 bg-ink px-4 py-3 font-semibold text-stock focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
          >
            Skip to content
          </a>
          <div className="grid min-h-svh grid-rows-[auto_1fr]">
            <Header />
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
