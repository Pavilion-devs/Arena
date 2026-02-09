'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Navbar() {
  const pathname = usePathname();

  const links = [
    { href: '/', label: 'Home' },
    { href: '/tournament', label: 'Tournaments' },
  ];

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-arena-bg/80 backdrop-blur-md border-b border-arena-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <Link href="/" className="flex items-center gap-2 group">
            <div className="relative">
              <span className="text-2xl font-black font-mono tracking-[0.2em] text-arena-blue glow-text-blue group-hover:animate-glow-blue transition-all">
                ARENA
              </span>
              <div className="absolute -bottom-1 left-0 right-0 h-px bg-gradient-to-r from-transparent via-arena-blue to-transparent opacity-60" />
            </div>
          </Link>

          <div className="flex items-center gap-6">
            {links.map((link) => {
              const isActive =
                link.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(link.href);

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative text-sm font-medium transition-colors ${
                    isActive
                      ? 'text-arena-blue'
                      : 'text-arena-muted hover:text-arena-text'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <div className="absolute -bottom-[17px] left-0 right-0 h-px bg-arena-blue glow-blue" />
                  )}
                </Link>
              );
            })}

            <div className="flex items-center gap-2 ml-4">
              <div className="w-2 h-2 rounded-full bg-arena-green animate-pulse" />
              <span className="text-xs font-mono text-arena-muted">LIVE</span>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
