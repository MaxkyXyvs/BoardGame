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
  title: "BoardGame Hub - แหล่งรวมบอร์ดเกมออนไลน์",
  description: "ระบบช่วยเล่นบอร์ดเกมออนไลน์ฟรี ภาษาไทย 100% เล่นง่ายผ่านหน้าเว็บ",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "BoardGame Hub",
  },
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
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('/sw.js').then(
                    function(reg) {
                      console.log('SW registered: ', reg.scope);
                    },
                    function(err) {
                      console.log('SW registration failed: ', err);
                    }
                  );
                });
              }
            `,
          }}
        />
      </body>
    </html>
  );
}

