import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Script from "next/script";
import "./globals.css";

const GA_ID = "G-W1BY1J8NY9";

// Fonts are committed to the repo (latin subset, variable weight) and served
// from our own origin, so they load on the cross-origin isolated terminal route
// too and the build never fetches from Google Fonts.
const spaceGrotesk = localFont({ src: "./fonts/space-grotesk-latin.woff2", weight: "500 700", variable: "--font-space-grotesk", display: "swap" });
const inter = localFont({ src: "./fonts/inter-latin.woff2", weight: "400 700", variable: "--font-inter", display: "swap" });
const jetbrainsMono = localFont({ src: "./fonts/jetbrains-mono-latin.woff2", weight: "400 700", variable: "--font-jetbrains-mono", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "DevTrackAcademy Learn — learn by doing in real environments",
    template: "%s · DevTrackAcademy Learn",
  },
  description:
    "Interactive developer courses: short articles, animated interactive sessions, and labs in a real Linux terminal, a code editor or a live web editor, all in your browser, auto-checked, with Glitch, an AI tutor to chat with.",
  icons: { icon: "/images/logo.png", apple: "/images/logo.png" },
};

// Every page depends on the signed-in user or live course data.
export const dynamic = "force-dynamic";

export const viewport: Viewport = {
  themeColor: "#FFF8F0",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body className="min-h-dvh">{children}</body>
      {/* Google tag (gtag.js) */}
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="google-analytics" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${GA_ID}');
        `}
      </Script>
    </html>
  );
}
