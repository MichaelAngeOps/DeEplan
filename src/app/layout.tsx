import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { AppMobile } from "@/components/layout/AppMobile";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  display: "swap",
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "DeEplan",
  description: "Gestion du planning d'équipe",
  manifest: "/manifest.json",
  appleWebApp: { capable: true, title: "DeEplan", statusBarStyle: "default" },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" className={inter.variable}>
      <body>
        <AppMobile />
        {children}
      </body>
    </html>
  );
}
