'use client';

import React, { useState } from 'react';
import {
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  AlternateHook,
  BrandGuardrails,
  ChannelOption,
  ContentIdeaCard,
  ProductId,
} from '@/types';
import { countSignals, formatImpressions } from '@/lib/scoring';
import { EvidenceDrawer } from './EvidenceDrawer';

const CHANNELS: ChannelOption[] = ['YouTube', 'Blog', 'Paid Ad', 'Help Center'];

const PRODUCT_BADGE: Record<ProductId, { label: string; classes: string }> = {
  'google-ads': {
    label: 'Google Ads',
    classes: 'bg-[#0055FF]/15 text-[#6699FF] border-[#0055FF]/35',
  },
  gemini: {
    label: 'Gemini',
    classes: 'bg-[#00E5FF]/12 text-[#00E5FF] border-[#00E5FF]/30',
  },
  'google-shopping': {
    label: 'Google Shopping',
    classes: 'bg-[#10B981]/12 text-[#34D399] border-[#10B981]/30',
  },
};

const STATUS_BADGE: Record<
  ContentIdeaCard['status'],
  { label: string; dot: string; classes: string }
> = {
  covered: {
    label: 'Covered (Live)',
    dot: 'bg-[#10B981]',
    classes: 'bg-[#10B981]/12 text-[#10B981] border-[#10B981]/30',
  },
  planned: {
    label: 'Planned (In Pipeline)',
    dot: 'bg-[#F59E0B]',
    classes: 'bg-[#F59E0B]/12 text-[#F59E0B] border-[#F59E0B]/30',
  },
  gap: {
    label: 'Content Gap',
    dot: 'bg-[#EF4444]',
    classes: 'bg-[#EF4444]/12 text-[#EF4444] border-[#EF4444]/30',
  },
  'needs-update': {
    label: 'Needs Update',
    dot: 'bg-[#F97316]',
    classes: 'bg-[#F97316]/12 text-[#F97316] border-[#F97316]/30',
  },
};

interface IdeaCardProps {
  card: ContentIdeaCard;
  guardrails?: BrandGuardrails;
  focused?: boolean;
  showEvidence?: boolean;
  onToggleEvidence?: () => void;
  onFocus?: () => void;
  onShortlist: (id: string) => void;
  onArchive: (id: string) => void;
  onRestore?: (id: string) => void;
  onToggleChannel: (id: string, channel: ChannelOption) => void;
  onApplyReangle: (
    id: string,
    title: string,
    hook: string,
    alternates?: AlternateHook[]
  ) => void;
}

export function IdeaCard({
  card,
  guardrails,
  focused = false,
  showEvidence: controlledEvidence,
  onToggleEvidence,
  onFocus,
  onShortlist,
  onArchive,
  onRestore,
  onToggleChannel,
  onApplyReangle,
}: IdeaCardProps) {
  const [localEvidence, setLocalEvidence] = useState(false);
  const [reangling, setReangling] = useState(false);
  const [alternates, setAlternates] = useState<AlternateHook[]>(
    card.alternateHooks ?? []
  );
  const [showAlternates, setShowAlternates] = useState(false);

  const evidenceOpen =
    controlledEvidence !== undefined ? controlledEvidence : localEvidence;
  const toggleEvidence = () => {
    if (onToggleEvidence) onToggleEvidence();
    else setLocalEvidence((v) => !v);
  };

  const signalCount = countSignals(card.provenance);
  const productStyle = PRODUCT_BADGE[card.productId];
  const statusStyle = STATUS_BADGE[card.status];

  const handleReangle = async () => {
    if (reangling) return;
    setReangling(true);
    try {
      const res = await fetch('/api/generate-ideas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ card, guardrails }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        alternates?: AlternateHook[];
      };
      if (data.ok && Array.isArray(data.alternates) && data.alternates.length) {
        setAlternates(data.alternates);
        setShowAlternates(true);
      }
    } finally {
      setReangling(false);
    }
  };

  return (
    <article
      onClick={onFocus}
      className={`wpp-card p-6 ${focused ? 'wpp-card-focused' : ''} ${
        card.archived ? 'opacity-65' : ''
      }`}
    >
      {/* Top Meta Row */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${productStyle.classes}`}
          >
            {productStyle.label}
          </span>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusStyle.classes}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
            {statusStyle.label}
          </span>
          <span className="text-xs text-[#9E9EA7]">
            {card.pillar} <span className="text-[#65656E]">/</span>{' '}
            <span className="text-white/80">{card.demandCluster}</span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {card.provenance.gsc && (
            <span className="rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-2.5 py-1 text-[11px] font-medium text-[#9E9EA7]">
              {formatImpressions(card.provenance.gsc.impressions)} imp/mo
            </span>
          )}
          <span
            title="Composite Demand & Impact Score (1-100)"
            className="rounded-lg border border-[#0055FF]/40 bg-[#0055FF]/15 px-2.5 py-1 text-xs font-bold text-[#00E5FF]"
          >
            Score {card.priorityScore}
          </span>
        </div>
      </div>

      {/* Creative Layer */}
      <div className="mt-4">
        <h3 className="text-lg font-bold text-white leading-snug">
          {card.workingTitle}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#9E9EA7]">
          {card.coreHook}
        </p>
      </div>

      {/* Live / Planned Status Context */}
      {card.liveAssetUrl && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#9E9EA7]">
          <ExternalLink className="h-3.5 w-3.5 text-[#10B981]" />
          <span>Live Asset:</span>
          <a
            href={card.liveAssetUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="truncate text-[#00E5FF] hover:underline"
          >
            {card.liveAssetUrl}
          </a>
          {card.liveAssetPublishedAt && (
            <span className="text-[#65656E]">
              (Updated {card.liveAssetPublishedAt})
            </span>
          )}
        </div>
      )}

      {card.plannedMeta && (
        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3 py-1.5 text-xs text-[#F59E0B]">
          <span className="font-semibold">{card.plannedMeta.stage}</span>
          <span>•</span>
          <span>Writer: {card.plannedMeta.writer}</span>
          <span>•</span>
          <span>Target: {card.plannedMeta.targetDate}</span>
        </div>
      )}

      {/* Formats & Keywords */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {card.recommendedFormats.map((fmt) => (
          <span
            key={fmt}
            className="rounded-md border border-[#2D2D34] bg-[#1E1E22] px-2 py-0.5 text-[11px] font-medium text-white/90"
          >
            {fmt}
          </span>
        ))}
        <span className="text-[#2D2D34]">|</span>
        {card.primaryKeywords.map((kw) => (
          <span
            key={kw}
            className="rounded-md bg-[#0055FF]/10 px-2 py-0.5 text-[11px] font-medium text-[#80ADFF]"
          >
            {kw}
          </span>
        ))}
      </div>

      {/* Re-angle Picker (if generated) */}
      {showAlternates && alternates.length > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-4 rounded-xl border border-[#0055FF]/40 bg-[#0A0A0A] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#00E5FF]">
              <Sparkles className="h-3.5 w-3.5" />
              3 Alternate Creative Angles (Provenance Preserved)
            </span>
            <button
              type="button"
              onClick={() => setShowAlternates(false)}
              className="text-xs text-[#65656E] hover:text-white"
            >
              Close
            </button>
          </div>
          <div className="grid gap-2.5 md:grid-cols-3">
            {alternates.map((alt, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  onApplyReangle(card.id, alt.title, alt.hook, alternates);
                  setShowAlternates(false);
                }}
                className="group rounded-lg border border-[#2D2D34] bg-[#141416] p-3 text-left transition-colors hover:border-[#0055FF] hover:bg-[#1E1E22]"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#00E5FF]">
                    {alt.angle}
                  </span>
                  <span className="text-[10px] text-[#65656E] group-hover:text-white">
                    Use Hook →
                  </span>
                </div>
                <div className="text-xs font-semibold text-white mb-1 line-clamp-2">
                  {alt.title}
                </div>
                <p className="text-[11px] text-[#9E9EA7] line-clamp-3">
                  {alt.hook}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Channel Pill Selector & Triage Actions */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#2D2D34] pt-4"
      >
        {/* [C] Channel Pill Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 rounded border border-[#2D2D34] bg-[#0A0A0A] px-1.5 py-0.5 text-[10px] font-mono text-[#65656E]">
            C
          </span>
          {CHANNELS.map((channel) => {
            const active = card.selectedChannels.includes(channel);
            return (
              <button
                key={channel}
                type="button"
                onClick={() => onToggleChannel(card.id, channel)}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-[#0055FF] bg-[#0055FF]/20 text-white'
                    : 'border-[#2D2D34] bg-[#1E1E22] text-[#9E9EA7] hover:text-white'
                }`}
              >
                {active && <Check className="h-3 w-3 text-[#00E5FF]" />}
                {channel}
              </button>
            );
          })}
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={toggleEvidence}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-1.5 text-xs font-medium text-[#9E9EA7] hover:border-[#65656E] hover:text-white"
          >
            <span>
              {evidenceOpen ? 'Hide' : 'Show'} {signalCount} Data Signals
            </span>
            {evidenceOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            onClick={handleReangle}
            disabled={reangling}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-1.5 text-xs font-medium text-white hover:border-[#0055FF] disabled:opacity-60"
            title="Re-angle / Regenerate 3 alternate creative hooks [R]"
          >
            {reangling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#00E5FF]" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-[#00E5FF]" />
            )}
            <span>Re-angle</span>
            <kbd className="ml-0.5 rounded bg-[#0A0A0A] px-1 text-[10px] text-[#65656E]">
              R
            </kbd>
          </button>

          {card.archived && onRestore ? (
            <button
              type="button"
              onClick={() => onRestore(card.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-1.5 text-xs font-medium text-white hover:border-[#10B981]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Restore</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onArchive(card.id)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-1.5 text-xs font-medium text-[#9E9EA7] hover:border-[#EF4444]/60 hover:text-[#EF4444]"
              title="Archive / Dismiss [A]"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Archive</span>
              <kbd className="ml-0.5 rounded bg-[#0A0A0A] px-1 text-[10px] text-[#65656E]">
                A
              </kbd>
            </button>
          )}

          <button
            type="button"
            onClick={() => onShortlist(card.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              card.shortlisted
                ? 'bg-[#0055FF] text-white hover:bg-[#0043C7]'
                : 'border border-[#0055FF]/50 bg-[#0055FF]/10 text-[#6699FF] hover:bg-[#0055FF] hover:text-white'
            }`}
            title="Toggle Shortlist [S]"
          >
            <Star
              className={`h-3.5 w-3.5 ${card.shortlisted ? 'fill-current' : ''}`}
            />
            <span>{card.shortlisted ? 'Shortlisted' : 'Shortlist'}</span>
            <kbd
              className={`ml-0.5 rounded px-1 text-[10px] ${
                card.shortlisted
                  ? 'bg-black/25 text-white/90'
                  : 'bg-[#0A0A0A] text-[#65656E]'
              }`}
            >
              S
            </kbd>
          </button>
        </div>
      </div>

      {/* Collapsible Evidence Drawer */}
      {evidenceOpen && <EvidenceDrawer provenance={card.provenance} />}
    </article>
  );
}
