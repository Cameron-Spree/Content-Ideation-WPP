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
  const { cards, guardrails, toggleShortlist, toggleChannel } = useIdeation();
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
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#000050] border border-[#DFDFE6]">
            <span className="h-2 w-2 rounded-full bg-[#B1FD43]" />
            03 • Export &amp; Roadmap Handoff
          </span>
          <h1 className="mt-3 text-3xl font-light tracking-tight text-[#000050] sm:text-4xl">
            Active Sprint <strong className="font-semibold">Shortlist</strong>
          </h1>
          <p className="mt-1.5 text-sm text-[#242433]">
            Finalize channel allocations and export production-ready Google
            Sheets roadmaps, Notion Markdown briefs, or executive summaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/triage"
            className="inline-flex items-center gap-2 rounded-full border border-[#DFDFE6] bg-white px-4 py-2.5 text-xs font-medium text-[#000050] hover:border-[#000050]"
          >
            <Layers className="h-3.5 w-3.5 text-[#5465FF]" />
            <span>Back to Triage Deck</span>
          </Link>
          <button
            type="button"
            disabled={shortlistedCards.length === 0}
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-2 rounded-full bg-[#000050] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0A1E78] disabled:opacity-50"
          >
            <Download className="h-4 w-4 text-[#B1FD43]" />
            <span>Export Sprint ({shortlistedCards.length})</span>
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="wpp-card p-5">
          <div className="text-xs text-[#595966]">Shortlisted Cards</div>
          <div className="mt-1 text-3xl font-light text-[#000050]">
            {shortlistedCards.length}
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            Across {new Set(shortlistedCards.map((c) => c.productId)).size}{' '}
            flagship products
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="text-xs text-[#595966]">
            Addressable Monthly Impressions
          </div>
          <div className="mt-1 text-3xl font-light text-[#5465FF]">
            {formatImpressions(totalImpressions)}
          </div>
          <div className="mt-1 text-[11px] text-[#595966]">
            Backed by verified GSC query demand
          </div>
        </div>

        <div className="wpp-card flex items-center justify-between p-5">
          <div>
            <div className="text-xs text-[#595966]">One-Click Handoff</div>
            <div className="mt-1 text-sm font-semibold text-[#000050]">
              CSV / Markdown / Summary
            </div>
            <div className="mt-1 text-[11px] text-[#595966]">
              Includes guardrails &amp; provenance
            </div>
          </div>
          <button
            type="button"
            disabled={shortlistedCards.length === 0}
            onClick={() => setExportOpen(true)}
            className="rounded-full bg-[#000050] p-3 text-white hover:bg-[#0A1E78] disabled:opacity-40"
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
          className={`rounded-full px-4 py-1.5 text-xs font-medium ${
            productFilter === 'all'
              ? 'bg-[#000050] text-white'
              : 'bg-white text-[#242433] border border-[#DFDFE6] hover:border-[#000050]'
          }`}
        >
          All Shortlisted
        </button>
        {PRODUCTS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setProductFilter(p.id)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium ${
              productFilter === p.id
                ? 'bg-[#000050] text-white'
                : 'bg-white text-[#242433] border border-[#DFDFE6] hover:border-[#000050]'
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      {/* Shortlisted Table / List */}
      {shortlistedCards.length === 0 ? (
        <div className="rounded-xl border border-[#DFDFE6] bg-white p-12 text-center">
          <Star className="mx-auto h-8 w-8 text-[#595966]" />
          <h2 className="mt-3 text-base font-semibold text-[#000050]">
            Your sprint shortlist is empty
          </h2>
          <p className="mt-1 text-xs text-[#595966]">
            Head to the Rapid Triage Deck and press{' '}
            <kbd className="rounded bg-[#F0F0F0] px-1.5 py-0.5">S</kbd> or
            click Shortlist on high-priority gaps.
          </p>
          <Link
            href="/triage?status=gap"
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#000050] px-5 py-2 text-xs font-medium text-white hover:bg-[#0A1E78]"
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
                  <span className="rounded-full bg-[#EEF0FF] px-2.5 py-0.5 font-semibold text-[#000050]">
                    {PRODUCTS.find((p) => p.id === card.productId)?.name}
                  </span>
                  <span className="text-[#595966]">{card.pillar}</span>
                  <span className="text-[#DFDFE6]">•</span>
                  <span
                    className={`font-semibold ${
                      card.status === 'gap'
                        ? 'text-[#DC2626]'
                        : card.status === 'needs-update'
                        ? 'text-[#EA580C]'
                        : 'text-[#059669]'
                    }`}
                  >
                    {card.status === 'gap'
                      ? 'Content Gap'
                      : card.status === 'needs-update'
                      ? 'Needs Update'
                      : card.status}
                  </span>
                  <span className="rounded-full bg-[#000050] px-2.5 py-0.5 font-semibold text-[#B1FD43]">
                    Score {card.priorityScore}
                  </span>
                  {card.provenance.gsc && (
                    <span className="text-[#595966]">
                      {formatImpressions(card.provenance.gsc.impressions)} imp/mo
                    </span>
                  )}
                </div>

                <h3 className="text-base font-medium text-[#000050]">
                  {card.workingTitle}
                </h3>
                <p className="text-xs text-[#595966]">{card.coreHook}</p>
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
                          ? 'border-[#000050] bg-[#000050] text-white'
                          : 'border-[#DFDFE6] bg-white text-[#595966] hover:border-[#000050] hover:text-[#000050]'
                      }`}
                    >
                      {ch}
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setExportOpen(true)}
                  className="ml-1 rounded-full border border-[#DFDFE6] bg-[#F7F7F9] p-2 text-[#595966] hover:border-[#000050] hover:text-[#000050]"
                  title="Preview Creative Brief"
                >
                  <FileText className="h-3.5 w-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => toggleShortlist(card.id)}
                  className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] p-2 text-[#595966] hover:border-[#DC2626] hover:text-[#DC2626]"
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
