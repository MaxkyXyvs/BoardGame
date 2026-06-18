import type { Metadata, Viewport } from "next";
import { Kanit, Noto_Sans_Lao } from "next/font/google";
import "./globals.css";
import { LanguageProvider } from "../components/LanguageContext";

const kanit = Kanit({ 
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["thai", "latin"],
  display: "swap",
  variable: "--font-kanit",
});

const notoLao = Noto_Sans_Lao({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["lao"],
  display: "swap",
  variable: "--font-noto-lao",
});

export const metadata: Metadata = {
  title: "Ultimate Werewolf Deluxe Edition - บอร์ดเกมมนุษย์หมาป่าออนไลน์",
  description: "ระบบช่วยเล่นเกมมนุษย์หมาป่า Ultimate Werewolf Deluxe Edition ภาษาไทย 100% พร้อมบอร์ดผู้ดำเนินรายการและเสียงพูดช่วยกำกับเกมฟรี",
};

// viewport-fit=cover: tells Safari to use the full screen including notch/home-indicator area
// so env(safe-area-inset-*) works correctly
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,       // prevents accidental pinch-zoom during gameplay
  userScalable: false,
  viewportFit: 'cover',  // required for env(safe-area-inset-*) on iPhone
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`dark ${kanit.variable} ${notoLao.variable}`}>
      <body className="font-sans bg-slate-950 text-slate-100 min-h-screen antialiased">
        <LanguageProvider>
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}

