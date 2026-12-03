import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { IdeationProvider } from '@/lib/store';
import { Header } from '@/components/Header';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'WPP Content Ideation Engine — Intent-Driven Gap Analysis',
  description:
    'Enterprise-grade content intelligence platform mapping Google Ads, Gemini, and Google Shopping demand clusters against live inventory.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen bg-[#0A0A0A] text-white antialiased">
        <IdeationProvider>
          <Header />
          <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            {children}
          </main>
        </IdeationProvider>
      </body>
    </html>
  );
}
