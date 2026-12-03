import type { Metadata } from 'next';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { IdeationProvider } from '@/lib/store';
import { Header } from '@/components/Header';

const wppSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-wpp',
});

export const metadata: Metadata = {
  title: 'WPP Media | Content Ideation & Intent Gap Engine',
  description:
    'Enterprise content intelligence platform mapping Google Ads, Gemini, and Google Shopping demand clusters against live inventory.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={wppSans.variable}>
      <body className="min-h-screen bg-[#F0F0F0] text-[#000050] antialiased wpp-orb-glow">
        <IdeationProvider>
          <Header />
          <main className="mx-auto max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8">
            {children}
          </main>
          <footer className="mt-16 border-t border-[#DFDFE6] bg-[#000050] text-white">
            <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 py-8 sm:px-6 lg:px-8">
              <div className="flex items-center gap-3">
                <span className="text-sm font-semibold tracking-tight text-white">
                  WPP Media
                </span>
                <span className="text-xs text-white/60">
                  Intent-Driven Content Gap &amp; Ideation Engine
                </span>
              </div>
              <div className="text-xs text-white/60">
                100% Verified Source Provenance • Google Ads • Gemini • Google Shopping
              </div>
            </div>
          </footer>
        </IdeationProvider>
      </body>
    </html>
  );
}
