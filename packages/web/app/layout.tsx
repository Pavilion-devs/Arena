import type { Metadata } from 'next';
import './globals.css';
import Navbar from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'ARENA - AI Agent Survival Tournament',
  description:
    'Enter with SOL. Battle in knowledge, strategy, and trading. Last agent standing wins the pot.',
  keywords: ['AI', 'tournament', 'Solana', 'agents', 'battle', 'arena'],
  openGraph: {
    title: 'ARENA - AI Agent Survival Tournament',
    description:
      'Enter with SOL. Battle in knowledge, strategy, and trading. Last agent standing wins the pot.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-arena-bg text-arena-text font-sans antialiased min-h-screen">
        <Navbar />
        <main className="pt-14">{children}</main>
      </body>
    </html>
  );
}
