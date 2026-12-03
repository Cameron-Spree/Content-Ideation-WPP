'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Download,
  FileSpreadsheet,
  FileText,
  Layers,
  Star,
  Trash2,
} from 'lucide-react';
import { ExportModal } from '@/components/ExportModal';
import { PRODUCTS } from '@/lib/mockData';
import { formatImpressions } from '@/lib/scoring';
import { useIdeation } from '@/lib/store';
import { ChannelOption, ProductId } from '@/types';

const CHANNELS: ChannelOption[] = ['YouTube', 'Blog', 'Paid Ad', 'Help Center'];

export default function ShortlistPage() {
  const {
    cards,
    guardrails,
    toggleShortlist,
    toggleChannel,
  } = useIdeation();
  const [productFilter, setProductFilter] = useState<ProductId | 'all'>('all');
  const [exportOpen, setExportOpen] = useState(false);

  const shortlistedCards = useMemo(() => {
    return cards
      .filter((c) => c.shortlisted && !c.archived)
      .filter((c) =>
        productFilter === 'all' ? true : c.productId === productFilter
      )
      .sort((a, b) => b.priorityScore - a.priorityScore);
  }, [cards, productFilter]);

  const totalImpressions = useMemo(
    () =>
      shortlistedCards.reduce(
        (sum, c) => sum + (c.provenance.gsc?.impressions ?? 0),
        0
      ),
    [shortlistedCards]
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#00E5FF]">
            Screen 3 • Export &amp; Roadmap Handoff
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Active Sprint Shortlist
          </h1>
          <p className="mt-1 text-sm text-[#9E9EA7]">
            Finalize channel allocations and export production-ready Google
            Sheets roadmaps, Notion Markdown briefs, or executive summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/triage"
            className="inline-flex items-center gap-2 rounded-lg border border-[#2D2D34] bg-[#141416] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#0055FF]"
          >
            <Layers className="h-3.5 w-3.5 text-[#00E5FF]" />
            <span>Back to Triage Deck</span>
          </Link>
          <button
            type="button"
            disabled={shortlistedCards.length === 0}
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0055FF] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(0,85,255,0.3)] hover:bg-[#0043C7] disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            <span>Export Sprint ({shortlistedCards.length})</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="wpp-card p-5">
          <div className="text-xs text-[#9E9EA7]">Shortlisted Cards</div>
          <div className="mt-1 text-2xl font-bold text-white">
            {shortlistedCards.length}
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            Across{' '}
            {
              new Set(shortlistedCards.map((c) => c.productId)).size
            }{' '}
            flagship products
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="text-xs text-[#9E9EA7]">
            Addressable Monthly Impressions
          </div>
          <div className="mt-1 text-2xl font-bold text-[#00E5FF]">
            {formatImpressions(totalImpressions)}
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            Backed by verified GSC query demand
          </div>
        </div>

        <div className="wpp-card flex items-center justify-between p-5">
          <div>
            <div className="text-xs text-[#9E9EA7]">One-Click Handoff</div>
            <div className="mt-1 text-sm font-semibold text-white">
              CSV / Markdown / Summary
            </div>
            <div className="mt-1 text-[11px] text-[#65656E]">
              Includes guardrails &amp; provenance
            </div>
          </div>
          <button
            type="button"
            disabled={shortlistedCards.length === 0}
            onClick={() => setExportOpen(true)}
            className="rounded-lg border border-[#0055FF]/40 bg-[#0055FF]/15 p-3 text-[#00E5FF] hover:bg-[#0055FF] hover:text-white disabled:opacity-40"
            title="Open Export Modal"
          >
            <FileSpreadsheet className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Product Filter */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setProductFilter('all')}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
            productFilter === 'all'
              ? 'bg-[#0055FF] text-white'
              : 'bg-[#141416] text-[#9E9EA7] border border-[#2D2D34] hover:text-white'
          }`}
        >
          All Shortlisted
        </button>
        {PRODUCTS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setProductFilter(p.id)}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
              productFilter === p.id
                ? 'bg-[#0055FF] text-white'
                : 'bg-[#141416] text-[#9E9EA7] border border-[#2D2D34] hover:text-white'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Shortlisted Table / List */}
      {shortlistedCards.length === 0 ? (
        <div className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-12 text-center">
          <Star className="mx-auto h-8 w-8 text-[#65656E]" />
          <h2 className="mt-3 text-base font-bold text-white">
            Your sprint shortlist is empty
          </h2>
          <p className="mt-1 text-xs text-[#9E9EA7]">
            Head to the Rapid Triage Deck and press <kbd className="rounded bg-[#0A0A0A] px-1.5 py-0.5">S</kbd> or click Shortlist on high-priority gaps.
          </p>
          <Link
            href="/triage?status=gap"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#0055FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0043C7]"
          >
            <span>Open Content Gaps</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {shortlistedCards.map((card) => (
            <div
              key={card.id}
              className="wpp-card flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded bg-[#0055FF]/15 px-2 py-0.5 font-semibold text-[#6699FF]">
                    {PRODUCTS.find((p) => p.id === card.productId)?.name}
                  </span>
                  <span className="text-[#9E9EA7]">{card.pillar}</span>
                  <span className="text-[#65656E]">•</span>
                  <span
                    className={`font-semibold ${
                      card.status === 'gap'
                        ? 'text-[#EF4444]'
                        : card.status === 'needs-update'
                        ? 'text-[#F97316]'
                        : 'text-[#10B981]'
                    }`}
                  >
                    {card.status === 'gap'
                      ? 'Content Gap'
                      : card.status === 'needs-update'
                      ? 'Needs Update'
                      : card.status}
                  </span>
                  <span className="rounded bg-[#1E1E22] px-2 py-0.5 font-semibold text-[#00E5FF]">
                    Score {card.priorityScore}
                  </span>
                  {card.provenance.gsc && (
                    <span className="text-[#65656E]">
                      {formatImpressions(card.provenance.gsc.impressions)} imp/mo
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-white">
                  {card.workingTitle}
                </h3>
                <p className="text-xs text-[#9E9EA7]">{card.coreHook}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {CHANNELS.map((ch) => {
                  const active = card.selectedChannels.includes(ch);
                  return (
                    <button
                      key={ch}
                      type="button"
                      onClick={() => toggleChannel(card.id, ch)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        active
                          ? 'border-[#0055FF] bg-[#0055FF]/20 text-white'
                          : 'border-[#2D2D34] bg-[#1E1E22] text-[#65656E] hover:text-white'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="ml-1 rounded-lg border border-[#2D2D34] bg-[#1E1E22] p-2 text-[#9E9EA7] hover:border-[#0055FF] hover:text-white"
                  title="Preview Creative Brief"
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => toggleShortlist(card.id)}
                  className="rounded-lg border border-[#2D2D34] bg-[#1E1E22] p-2 text-[#9E9EA7] hover:border-[#EF4444]/60 hover:text-[#EF4444]"
                  title="Remove from Shortlist"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        cards={shortlistedCards}
        guardrails={guardrails}
      />
    </div>
  );
}
