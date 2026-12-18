import "./globals.css";
import type { Metadata } from "next";
import { getSettings } from "@/lib/catalog";
import { Footer, Header } from "@/components/SiteChrome";
// import { DemoBanner } from "@/components/DemoBanner";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const name = s.siteName ?? "Shop";
  return { title: { default: name, template: `%s | ${name}` }, description: s.siteDescription };
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="font-sans antialiased">
        {/* <DemoBanner /> */}
        <Header />
        {children}
        <Footer />
      </body>
    </html>
  );
}
