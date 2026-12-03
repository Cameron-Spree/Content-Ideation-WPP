'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  BarChart3,
  Database,
  Layers,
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
      badgeColor: 'bg-[#F0F0F0] text-[#000050] border-[#DFDFE6]',
    },
    {
      href: '/triage',
      label: 'Triage Deck',
      icon: Layers,
      badge: actionableCount > 0 ? String(actionableCount) : undefined,
      badgeColor: 'bg-[#FEE2E2] text-[#DC2626] border-[#FECACA]',
    },
    {
      href: '/shortlist',
      label: 'Sprint Shortlist',
      icon: Star,
      badge: String(metrics.shortlistedCount),
      badgeColor:
        metrics.shortlistedCount > 0
          ? 'bg-[#B1FD43] text-[#000050] border-[#9CF026]'
          : 'bg-[#F0F0F0] text-[#595966] border-[#DFDFE6]',
    },
    {
      href: '/pipeline',
      label: 'Data Sources & Crawlers',
      icon: Database,
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#DFDFE6] bg-[#FFFFFF]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* WPP Media Brand Lockup */}
        <Link href="/" className="flex items-center gap-3 group">
          <div className="flex items-center gap-1.5">
            {/* Iconic WPP dotted wordmark */}
            <svg
              width="46"
              height="18"
              viewBox="0 0 46 18"
              fill="none"
              aria-hidden="true"
              className="text-[#000050]"
            >
              <text
                x="0"
                y="15"
                fill="currentColor"
                fontSize="16"
                fontWeight="700"
                letterSpacing="-0.5"
              >
                WPP
              </text>
            </svg>
            <span className="text-base font-light tracking-tight text-[#000050]">
              Media
            </span>
          </div>
          <span className="hidden h-4 w-px bg-[#DFDFE6] sm:inline-block" />
          <span className="hidden rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-2.5 py-0.5 text-[11px] font-medium text-[#000050] sm:inline-block">
            Content Ideation Engine
          </span>
        </Link>

        {/* Center Navigation */}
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
                className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#000050] text-white'
                    : 'text-[#242433] hover:bg-[#F0F0F0] hover:text-[#000050]'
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

        {/* Signature WPP Pill + Circle Arrow Action */}
        <div className="hidden items-center gap-1.5 lg:flex">
          <Link
            href="/shortlist"
            className="rounded-full bg-[#000050] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#0A1E78]"
          >
            Export Sprint
          </Link>
          <Link
            href="/shortlist"
            aria-label="Open Sprint Shortlist"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#000050] text-white transition-transform hover:scale-105 hover:bg-[#0A1E78]"
          >
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </header>
  );
}
