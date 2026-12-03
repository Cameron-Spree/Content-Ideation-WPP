'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  Database,
  Layers,
  Sparkles,
  Star,
} from 'lucide-react';
import { useIdeation } from '@/lib/store';

export function Header() {
  const pathname = usePathname();
  const { metrics } = useIdeation();

  const actionableCount = metrics.gap + metrics.needsUpdate;

  const navItems = [
    {
      href: '/',
      label: 'Coverage Matrix',
      icon: BarChart3,
      badge: `${metrics.coverageRatio}%`,
      badgeColor: 'bg-[#1E1E22] text-[#9E9EA7] border-[#2D2D34]',
    },
    {
      href: '/triage',
      label: 'Triage Deck',
      icon: Layers,
      badge: actionableCount > 0 ? String(actionableCount) : undefined,
      badgeColor: 'bg-[#EF4444]/15 text-[#EF4444] border-[#EF4444]/30',
    },
    {
      href: '/shortlist',
      label: 'Sprint Shortlist',
      icon: Star,
      badge: String(metrics.shortlistedCount),
      badgeColor:
        metrics.shortlistedCount > 0
          ? 'bg-[#0055FF]/20 text-[#00E5FF] border-[#0055FF]/40'
          : 'bg-[#1E1E22] text-[#65656E] border-[#2D2D34]',
    },
    {
      href: '/pipeline',
      label: 'Data Pipeline',
      icon: Database,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#2D2D34] bg-[#141416]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0055FF] text-white shadow-[0_0_20px_rgba(0,85,255,0.35)] transition-transform group-hover:scale-105">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold tracking-tight text-white">
                WPP Open
              </span>
              <span className="rounded border border-[#2D2D34] bg-[#1E1E22] px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#00E5FF]">
                Content Engine
              </span>
            </div>
            <p className="hidden text-[11px] text-[#9E9EA7] sm:block">
              Intent-Driven Gap &amp; Ideation Workspace
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0055FF] text-white shadow-sm'
                    : 'text-[#9E9EA7] hover:bg-[#1E1E22] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{item.label}</span>
                {item.badge !== undefined && (
                  <span
                    className={`rounded-full border px-1.5 py-0.2 text-[10px] font-semibold ${
                      active
                        ? 'border-white/25 bg-white/15 text-white'
                        : item.badgeColor
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
