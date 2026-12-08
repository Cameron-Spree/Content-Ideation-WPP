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
import {
  computeScoreBreakdown,
  countSignals,
  formatImpressions,
  getNewestSignalAge,
} from '@/lib/scoring';
import { EvidenceDrawer } from './EvidenceDrawer';

const CHANNELS: ChannelOption[] = ['YouTube', 'Blog', 'Paid Ad', 'Help Center'];

const PRODUCT_BADGE: Record<ProductId, { label: string; classes: string }> = {
  'google-ads': {
    label: 'Google Ads',
    classes: 'bg-[#EEF0FF] text-[#000050] border-[#C7CEFF]',
  },
  gemini: {
    label: 'Gemini',
    classes: 'bg-[#E6FBF9] text-[#000050] border-[#94EBF2]',
  },
  'google-shopping': {
    label: 'Google Shopping',
    classes: 'bg-[#ECFDF5] text-[#065F46] border-[#A7F3D0]',
  },
};

const STATUS_BADGE: Record<
  ContentIdeaCard['status'],
  { label: string; dot: string; classes: string }
> = {
  covered: {
    label: 'Covered (Live)',
    dot: 'bg-[#059669]',
    classes: 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]',
  },
  planned: {
    label: 'Planned (In Pipeline)',
    dot: 'bg-[#D97706]',
    classes: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  },
  gap: {
    label: 'Content Gap',
    dot: 'bg-[#DC2626]',
    classes: 'bg-[#FEF2F2] text-[#DC2626] border-[#FECACA]',
  },
  'needs-update': {
    label: 'Needs Update',
    dot: 'bg-[#EA580C]',
    classes: 'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA]',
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
  const newestAge = getNewestSignalAge(card.provenance);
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
          {newestAge && (
            <span
              title={`Most recent signal date: ${newestAge.fullDate}`}
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${newestAge.badgeClasses}`}
            >
              Signal: {newestAge.label}
            </span>
          )}
          <span className="text-xs text-[#595966]">
            {card.pillar} <span className="text-[#C7C7D2]">/</span>{' '}
            <span className="font-medium text-[#000050]">
              {card.demandCluster}
            </span>
          </span>
        </div>

        <div className="flex items-center gap-2">
          {card.provenance.gsc && (
            <span className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-2.5 py-1 text-[11px] font-medium text-[#242433]">
              {formatImpressions(card.provenance.gsc.impressions)} imp/mo
            </span>
          )}
          <span
            title="Composite Demand & Impact Score (1-100)"
            className="rounded-full bg-[#000050] px-2.5 py-1 text-xs font-semibold text-[#B1FD43]"
          >
            Score {card.priorityScore}
          </span>
        </div>
      </div>

      {/* Creative Layer */}
      <div className="mt-4">
        <h3 className="text-lg font-medium text-[#000050] leading-snug">
          {card.workingTitle}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-[#242433]">
          {card.coreHook}
        </p>
      </div>

      {/* Live / Planned Status Context */}
      {card.liveAssetUrl && (
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#595966]">
          <ExternalLink className="h-3.5 w-3.5 text-[#059669]" />
          <span>Live Asset:</span>
          <a
            href={card.liveAssetUrl}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="truncate font-medium text-[#5465FF] hover:underline"
          >
            {card.liveAssetUrl}
          </a>
          {card.liveAssetPublishedAt && (
            <span className="text-[#595966]">
              (Updated {card.liveAssetPublishedAt})
            </span>
          )}
        </div>
      )}

      {card.plannedMeta && (
        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-xs text-[#B45309]">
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
            className="rounded-sm border border-[#DFDFE6] bg-[#F7F7F9] px-2 py-0.5 text-[11px] font-medium text-[#242433]"
          >
            {fmt}
          </span>
        ))}
        <span className="text-[#DFDFE6]">|</span>
        {card.primaryKeywords.map((kw) => (
          <span
            key={kw}
            className="rounded-sm bg-[#EEF0FF] px-2 py-0.5 text-[11px] font-medium text-[#000050]"
          >
            {kw}
          </span>
        ))}
      </div>

      {/* Re-angle Picker (if generated) */}
      {showAlternates && alternates.length > 0 && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-4 rounded-xl border border-[#5465FF]/40 bg-[#F7F7F9] p-4 space-y-2.5"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#000050]">
              <Sparkles className="h-3.5 w-3.5 text-[#5465FF]" />
              3 Alternate Creative Angles (Provenance Preserved)
            </span>
            <button
              type="button"
              onClick={() => setShowAlternates(false)}
              className="text-xs text-[#595966] hover:text-[#000050]"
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
                className="group rounded-lg border border-[#DFDFE6] bg-white p-3 text-left transition-colors hover:border-[#000050]"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#5465FF]">
                    {alt.angle}
                  </span>
                  <span className="text-[10px] text-[#595966] group-hover:text-[#000050]">
                    Use Hook →
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#000050] mb-1 line-clamp-2">
                  {alt.title}
                </div>
                <p className="text-[11px] text-[#595966] line-clamp-3">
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
        className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECECF2] pt-4"
      >
        {/* [C] Channel Pill Selector */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 rounded border border-[#DFDFE6] bg-[#F7F7F9] px-1.5 py-0.5 text-[10px] font-mono text-[#595966]">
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
                    ? 'border-[#000050] bg-[#000050] text-white'
                    : 'border-[#DFDFE6] bg-white text-[#595966] hover:border-[#000050] hover:text-[#000050]'
                }`}
              >
                {active && <Check className="h-3 w-3 text-[#B1FD43]" />}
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
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3 py-1.5 text-xs font-medium text-[#242433] hover:border-[#000050] hover:text-[#000050]"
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
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white px-3 py-1.5 text-xs font-medium text-[#000050] hover:border-[#000050] disabled:opacity-60"
            title="Re-angle / Regenerate 3 alternate creative hooks [R]"
          >
            {reangling ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5465FF]" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5 text-[#5465FF]" />
            )}
            <span>Re-angle</span>
            <kbd className="ml-0.5 rounded bg-[#F0F0F0] px-1 text-[10px] text-[#595966]">
              R
            </kbd>
          </button>

          {card.archived && onRestore ? (
            <button
              type="button"
              onClick={() => onRestore(card.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white px-3 py-1.5 text-xs font-medium text-[#000050] hover:border-[#059669]"
            >
              <RotateCcw className="h-3.5 w-3.5 text-[#059669]" />
              <span>Restore</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onArchive(card.id)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white px-3 py-1.5 text-xs font-medium text-[#595966] hover:border-[#DC2626] hover:text-[#DC2626]"
              title="Archive / Dismiss [A]"
            >
              <Archive className="h-3.5 w-3.5" />
              <span>Archive</span>
              <kbd className="ml-0.5 rounded bg-[#F0F0F0] px-1 text-[10px] text-[#595966]">
                A
              </kbd>
            </button>
          )}

          <button
            type="button"
            onClick={() => onShortlist(card.id)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              card.shortlisted
                ? 'bg-[#000050] text-white hover:bg-[#0A1E78]'
                : 'border border-[#000050] bg-white text-[#000050] hover:bg-[#000050] hover:text-white'
            }`}
            title="Toggle Shortlist [S]"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                card.shortlisted ? 'fill-[#B1FD43] text-[#B1FD43]' : ''
              }`}
            />
            <span>{card.shortlisted ? 'Shortlisted' : 'Shortlist'}</span>
            <kbd
              className={`ml-0.5 rounded px-1 text-[10px] ${
                card.shortlisted
                  ? 'bg-white/15 text-white'
                  : 'bg-[#F0F0F0] text-[#595966]'
              }`}
            >
              S
            </kbd>
          </button>
        </div>
      </div>

      {/* Collapsible Evidence Drawer */}
      {evidenceOpen && (
        <EvidenceDrawer
          provenance={card.provenance}
          scoreBreakdown={
            card.scoreBreakdown ??
            computeScoreBreakdown(card.provenance, card.status)
          }
        />
      )}
    </article>
  );
}
