import "./globals.css";
import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
// import { DemoBanner } from "@/components/DemoBanner";
import { Footer, Header, MobileTabs } from "@/components/SiteChrome";
import { getSettings } from "@/lib/catalog";

const sans = Inter({ subsets: ["latin"], variable: "--font-sans", display: "swap" });
const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", display: "swap" });

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0B0B0B", colorScheme: "dark" };

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const name = s.siteName ?? "Shop";
  return { title: { default: name, template: `%s | ${name}` }, description: s.siteDescription };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${display.variable}`}>
      <body className="min-h-screen pb-16 font-sans antialiased md:pb-0">
        {/* <DemoBanner /> */}
        <Header />
        {children}
        <Footer />
        <MobileTabs />
      </body>
    </html>
  );
}
