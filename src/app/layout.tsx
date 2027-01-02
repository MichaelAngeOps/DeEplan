import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AppMobile } from "@/components/layout/AppMobile";
import { SCRIPT_APPARENCE } from "@/lib/apparence";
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

// viewport-fit=cover : la page occupe tout l'écran de l'iPhone ; globals.css garde
// le contenu hors de l'encoche et de la barre d'accueil.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning : le script ci-dessous ajoute la classe « dark » avant React.
    <html lang="fr" className={inter.variable} suppressHydrationWarning>
      <head>
        {/* Mode sombre appliqué avant le premier affichage : pas de flash blanc. */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APPARENCE }} />
      </head>
      <body>
        <AppMobile />
        {children}
      </body>
    </html>
  );
}
