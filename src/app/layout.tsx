import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { PWARegister } from "@/components/pwa/PWARegister";

export const metadata: Metadata = {
  title: "Content Tracker",
  description: "Write video scripts and posts, and track each one through its steps.",
  applicationName: "Content Tracker",
  appleWebApp: {
    capable: true,
    title: "Tracker",
    statusBarStyle: "default",
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon-180.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // Single tag on purpose: the bootstrap script rewrites it to match the resolved theme,
  // which a media-split pair could not do once the user pins light or dark.
  themeColor: "#f6f5f1",
};

/** Runs before first paint so the app never flashes the wrong theme. */
const THEME_BOOTSTRAP = `(function(){try{var p=localStorage.getItem("ct-theme");
var d=p==="dark"||(p!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
var r=document.documentElement;r.dataset.theme=d?"dark":"light";r.style.colorScheme=d?"dark":"light";
var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",d?"#0b0b0c":"#f6f5f1");}catch(e){}})()`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        {children}
        <PWARegister />
      </body>
    </html>
  );
}
