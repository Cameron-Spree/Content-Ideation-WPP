'use client';

import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  Filter,
  Keyboard,
  Search,
  Star,
  X,
} from 'lucide-react';
import { IdeaCard } from '@/components/IdeaCard';
import { PRODUCTS } from '@/lib/mockData';
import { useIdeation } from '@/lib/store';
import { ChannelOption, GapStatus, ProductId } from '@/types';

const CHANNELS: ChannelOption[] = ['YouTube', 'Blog', 'Paid Ad', 'Help Center'];

const STATUS_OPTIONS: Array<{ value: GapStatus | 'all'; label: string }> = [
  { value: 'all', label: 'All Statuses' },
  { value: 'gap', label: 'Content Gaps' },
  { value: 'needs-update', label: 'Needs Update' },
  { value: 'planned', label: 'Planned' },
  { value: 'covered', label: 'Covered' },
];

function TriageDeckContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const {
    cards,
    guardrails,
    metrics,
    toggleShortlist,
    archiveCard,
    restoreCard,
    toggleChannel,
    applyReangle,
  } = useIdeation();

  const initialProduct =
    (searchParams.get('product') as ProductId | null) ?? 'all';
  const initialPillar = searchParams.get('pillar') ?? 'all';
  const initialStatus =
    (searchParams.get('status') as GapStatus | null) ?? 'all';

  const [productFilter, setProductFilter] = useState<ProductId | 'all'>(
    initialProduct
  );
  const [pillarFilter, setPillarFilter] = useState<string>(initialPillar);
  const [statusFilter, setStatusFilter] = useState<GapStatus | 'all'>(
    initialStatus
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'priority' | 'impressions' | 'status'>(
    'priority'
  );
  const [showArchived, setShowArchived] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(0);
  const [expandedEvidenceIds, setExpandedEvidenceIds] = useState<
    Record<string, boolean>
  >({});
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setProductFilter(
      (searchParams.get('product') as ProductId | null) ?? 'all'
    );
    setPillarFilter(searchParams.get('pillar') ?? 'all');
    setStatusFilter(
      (searchParams.get('status') as GapStatus | null) ?? 'all'
    );
  }, [searchParams]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  }, []);

  const availablePillars = useMemo(() => {
    if (productFilter === 'all') {
      return PRODUCTS.flatMap((p) => p.pillars);
    }
    return PRODUCTS.find((p) => p.id === productFilter)?.pillars ?? [];
  }, [productFilter]);

  const filteredCards = useMemo(() => {
    const statusWeight: Record<GapStatus, number> = {
      gap: 4,
      'needs-update': 3,
      planned: 2,
      covered: 1,
    };

    return cards
      .filter((c) => (showArchived ? c.archived : !c.archived))
      .filter((c) =>
        productFilter === 'all' ? true : c.productId === productFilter
      )
      .filter((c) => (pillarFilter === 'all' ? true : c.pillar === pillarFilter))
      .filter((c) => (statusFilter === 'all' ? true : c.status === statusFilter))
      .filter((c) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          c.workingTitle.toLowerCase().includes(q) ||
          c.coreHook.toLowerCase().includes(q) ||
          c.demandCluster.toLowerCase().includes(q) ||
          c.primaryKeywords.some((k) => k.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => {
        if (sortBy === 'impressions') {
          return (
            (b.provenance.gsc?.impressions ?? 0) -
            (a.provenance.gsc?.impressions ?? 0)
          );
        }
        if (sortBy === 'status') {
          return statusWeight[b.status] - statusWeight[a.status];
        }
        return b.priorityScore - a.priorityScore;
      });
  }, [
    cards,
    showArchived,
    productFilter,
    pillarFilter,
    statusFilter,
    searchQuery,
    sortBy,
  ]);

  useEffect(() => {
    if (focusedIndex >= filteredCards.length) {
      setFocusedIndex(Math.max(0, filteredCards.length - 1));
    }
  }, [filteredCards.length, focusedIndex]);

  const clearAllFilters = () => {
    setProductFilter('all');
    setPillarFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    setShowArchived(false);
    router.replace('/triage');
  };

  // Keyboard-enabled triage controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (filteredCards.length === 0) return;
      const activeCard = filteredCards[focusedIndex];
      if (!activeCard) return;

      const key = e.key.toLowerCase();

      if (key === 'j' || e.key === 'ArrowDown') {
        e.preventDefault();
        setFocusedIndex((prev) =>
          Math.min(filteredCards.length - 1, prev + 1)
        );
      } else if (key === 'k' || e.key === 'ArrowUp') {
        e.preventDefault();
        setFocusedIndex((prev) => Math.max(0, prev - 1));
      } else if (key === 's') {
        e.preventDefault();
        toggleShortlist(activeCard.id);
        showToast(
          activeCard.shortlisted
            ? 'Removed from Sprint Shortlist'
            : 'Added to Sprint Shortlist'
        );
      } else if (key === 'a') {
        e.preventDefault();
        if (!activeCard.archived) {
          archiveCard(activeCard.id);
          showToast('Card archived');
        }
      } else if (key === 'e') {
        e.preventDefault();
        setExpandedEvidenceIds((prev) => ({
          ...prev,
          [activeCard.id]: !prev[activeCard.id],
        }));
      } else if (key === 'c') {
        e.preventDefault();
        // Cycle next channel toggle cleanly
        const missing = CHANNELS.find(
          (ch) => !activeCard.selectedChannels.includes(ch)
        );
        const channelToToggle = missing ?? CHANNELS[0];
        toggleChannel(activeCard.id, channelToToggle);
        showToast(`Toggled channel: ${channelToToggle}`);
      } else if (key === 'r') {
        e.preventDefault();
        void fetch('/api/generate-ideas', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ card: activeCard, guardrails }),
        })
          .then((r) => r.json())
          .then((data) => {
            if (data.ok && Array.isArray(data.alternates) && data.alternates[0]) {
              const next = data.alternates[0];
              applyReangle(
                activeCard.id,
                next.title,
                next.hook,
                data.alternates
              );
              showToast(`Re-angled (${next.angle})`);
            }
          });
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    filteredCards,
    focusedIndex,
    guardrails,
    toggleShortlist,
    archiveCard,
    toggleChannel,
    applyReangle,
    showToast,
  ]);

  const hasFilters =
    productFilter !== 'all' ||
    pillarFilter !== 'all' ||
    statusFilter !== 'all' ||
    searchQuery.trim() !== '' ||
    showArchived;

  return (
    <div className="space-y-6 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#00E5FF]">
            Screen 2 • Rapid Triage Brainstorming Deck
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Content Opportunity Triage
          </h1>
          <p className="mt-1 text-sm text-[#9E9EA7]">
            High-velocity review deck. Inspect data provenance, toggle target
            channels, re-angle hooks, and shortlist into your active sprint.
          </p>
        </div>

        <Link
          href="/shortlist"
          className="inline-flex items-center gap-2 rounded-lg bg-[#0055FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0043C7]"
        >
          <Star className="h-3.5 w-3.5 fill-current" />
          <span>Review Shortlist ({metrics.shortlistedCount})</span>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-4 space-y-4">
        <div className="grid gap-3 md:grid-cols-4">
          {/* Search */}
          <div className="relative md:col-span-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#65656E]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search titles, hooks, keywords, or clusters..."
              className="w-full rounded-lg border border-[#2D2D34] bg-[#0A0A0A] py-2 pl-9 pr-3 text-xs text-white placeholder-[#65656E] focus:border-[#0055FF] focus:outline-none"
            />
          </div>

          {/* Product Selector */}
          <select
            value={productFilter}
            onChange={(e) => {
              setProductFilter(e.target.value as ProductId | 'all');
              setPillarFilter('all');
            }}
            className="rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-[#0055FF] focus:outline-none"
          >
            <option value="all">All Products</option>
            {PRODUCTS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Pillar Selector */}
          <select
            value={pillarFilter}
            onChange={(e) => setPillarFilter(e.target.value)}
            className="rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-[#0055FF] focus:outline-none"
          >
            <option value="all">All Strategic Pillars</option>
            {availablePillars.map((pil) => (
              <option key={pil} value={pil}>
                {pil}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Status Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <Filter className="mr-1 h-3.5 w-3.5 text-[#65656E]" />
            {STATUS_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setStatusFilter(opt.value)}
                className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                  statusFilter === opt.value
                    ? 'border-[#0055FF] bg-[#0055FF]/20 text-white'
                    : 'border-[#2D2D34] bg-[#1E1E22] text-[#9E9EA7] hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-[#9E9EA7] cursor-pointer">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="rounded border-[#2D2D34] bg-[#0A0A0A] accent-[#0055FF]"
              />
              Show Archived
            </label>

            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'priority' | 'impressions' | 'status'
                )
              }
              className="rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-2.5 py-1.5 text-xs text-[#9E9EA7] focus:border-[#0055FF] focus:outline-none"
            >
              <option value="priority">Sort: Priority Score</option>
              <option value="impressions">Sort: GSC Impressions</option>
              <option value="status">Sort: Gap Severity</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs text-[#00E5FF] hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                Reset Filters
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Results Count */}
      <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
        <span>
          Showing <strong className="text-white">{filteredCards.length}</strong>{' '}
          opportunity {filteredCards.length === 1 ? 'card' : 'cards'}
        </span>
        {toast && (
          <span className="rounded-full border border-[#0055FF]/40 bg-[#0055FF]/20 px-3 py-1 text-xs font-medium text-[#00E5FF]">
            {toast}
          </span>
        )}
      </div>

      {/* Card Stack */}
      {filteredCards.length === 0 ? (
        <div className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-12 text-center">
          <p className="text-sm font-semibold text-white">
            No opportunity cards match the active filters.
          </p>
          <p className="mt-1 text-xs text-[#9E9EA7]">
            Try clearing your pillar/status filters or toggling Archived items.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-4 rounded-lg bg-[#0055FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0043C7]"
          >
            Reset All Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredCards.map((card, index) => (
            <IdeaCard
              key={card.id}
              card={card}
              guardrails={guardrails}
              focused={index === focusedIndex}
              showEvidence={Boolean(expandedEvidenceIds[card.id])}
              onToggleEvidence={() =>
                setExpandedEvidenceIds((prev) => ({
                  ...prev,
                  [card.id]: !prev[card.id],
                }))
              }
              onFocus={() => setFocusedIndex(index)}
              onShortlist={toggleShortlist}
              onArchive={archiveCard}
              onRestore={restoreCard}
              onToggleChannel={toggleChannel}
              onApplyReangle={applyReangle}
            />
          ))}
        </div>
      )}

      {/* Keyboard Triage Legend Bar */}
      <div className="fixed bottom-4 left-1/2 z-30 hidden -translate-x-1/2 items-center gap-4 rounded-full border border-[#2D2D34] bg-[#141416]/95 px-5 py-2.5 text-[11px] text-[#9E9EA7] shadow-2xl backdrop-blur-md md:flex">
        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
          <Keyboard className="h-3.5 w-3.5 text-[#00E5FF]" />
          Triage Keys:
        </span>
        <span>
          <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-white">
            J / K
          </kbd>{' '}
          Navigate
        </span>
        <span>
          <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-white">
            S
          </kbd>{' '}
          Shortlist
        </span>
        <span>
          <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-white">
            R
          </kbd>{' '}
          Re-angle
        </span>
        <span>
          <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-white">
            A
          </kbd>{' '}
          Archive
        </span>
        <span>
          <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-white">
            C
          </kbd>{' '}
          Cycle Channel
        </span>
        <span>
          <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5 font-mono text-white">
            E
          </kbd>{' '}
          Evidence
        </span>
      </div>
    </div>
  );
}

export default function TriagePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-8 text-sm text-[#9E9EA7]">
          Loading Rapid Triage Deck...
        </div>
      }
    >
      <TriageDeckContent />
    </Suspense>
  );
}
