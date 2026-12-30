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
  title: "BoardGame",
  description: "ระบบช่วยเล่นบอร์ดเกมออนไลน์ฟรี ภาษาไทย 100% เล่นง่ายผ่านหน้าเว็บ",
  manifest: `${process.env.NEXT_PUBLIC_BASE_PATH || ''}/manifest.json`,
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Board Game",
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`dark ${kanit.variable} ${notoLao.variable}`}>
      <head>
        {/* PWA & favicon icons — added directly to avoid Next.js /icon.png route conflict */}
        <link rel="icon" type="image/png" sizes="192x192" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/icon-192.png`} />
        <link rel="apple-touch-icon" sizes="180x180" href={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/apple-touch-icon.png`} />
      </head>
      <body className="font-sans bg-slate-950 text-slate-100 min-h-screen antialiased">
        <LanguageProvider>
          {children}
        </LanguageProvider>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              if ('serviceWorker' in navigator) {
                window.addEventListener('load', function() {
                  navigator.serviceWorker.register('${process.env.NEXT_PUBLIC_BASE_PATH || ''}/sw.js').then(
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

