import type { Metadata, Viewport } from "next";
import { Archivo, JetBrains_Mono } from "next/font/google";
import SmoothScroll from "@/components/SmoothScroll";
import { profile } from "@/data";
import "./globals.css";

const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono-face",
  subsets: ["latin"],
});

const themeScript = `try{if(localStorage.getItem("theme")==="light")document.documentElement.dataset.theme="light"}catch{}`;

const title = `${profile.name}, ${profile.role}`;

const shareImage = { url: "/og.png", width: 1200, height: 630, alt: title };

export const metadata: Metadata = {
  metadataBase: new URL(profile.siteUrl),
  alternates: { canonical: "/" },
  title,
  description: profile.intro,
  openGraph: {
    title,
    description: profile.headline,
    type: "website",
    url: "/",
    siteName: profile.name,
    images: [shareImage],
  },
  twitter: { card: "summary_large_image", title, images: [shareImage] },
};

export const viewport: Viewport = { themeColor: "#060918" };

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      data-theme="dark"
      suppressHydrationWarning
      className={`${archivo.variable} ${mono.variable}`}
    >
      <body className="antialiased">
        {/* Runs before first paint, so a saved light theme never flashes dark. */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <SmoothScroll>{children}</SmoothScroll>
      </body>
    </html>
  );
}
