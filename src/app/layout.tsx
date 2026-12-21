import React, { Suspense } from "react";
import type { Metadata } from "next";
import { Roboto } from "next/font/google";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { SiteSettingsProvider } from "@/components/SiteSettingsProvider";
import {
  DEFAULT_SITE_SETTINGS,
  getSiteSettings,
} from "@/lib/site-settings";

const roboto = Roboto({
  weight: ["300", "400", "500", "700", "900"],
  subsets: ["latin"],
  variable: "--font-roboto",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TOY SOLDIER | Tactical Airsoft & Gear Armory",
  description:
    "Precision airsoft rifles, gas blowback pistols, tactical plate carriers, optics, and match-grade BBs. Gear up at Toy Soldier.",
};

async function SettingsLoader({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  return (
    <SiteSettingsProvider initialSettings={settings}>
      {children}
    </SiteSettingsProvider>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-theme="dark"
      className={`${roboto.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#070709] text-zinc-100 font-sans selection:bg-red-600 selection:text-white">
        <ThemeProvider>
          <Suspense
            fallback={
              <SiteSettingsProvider initialSettings={DEFAULT_SITE_SETTINGS}>
                <CartProvider>{children}</CartProvider>
              </SiteSettingsProvider>
            }
          >
            <SettingsLoader>
              <CartProvider>{children}</CartProvider>
            </SettingsLoader>
          </Suspense>
        </ThemeProvider>
      </body>
    </html>
  );
}
