'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { PRODUCTS } from '@/lib/mockData';
import { formatSignalAge } from '@/lib/scoring';
import { useIdeation } from '@/lib/store';
import { ContentIdeaCard, ProductId } from '@/types';

const SAMPLE_CSV = `Title,URL,Pillar,Writer
Google Ads Conversion Value Rules Setup,https://support.google.com/google-ads/answer/10518330,Conversion Tracking & Attribution,Live Crawler
Gemini Workspace Audit Logging Guide,https://support.google.com/a/answer/14281410,Enterprise Data Privacy & Grounding,Live Crawler`;

export default function PipelinePage() {
  const {
    cards,
    dataSources,
    enabledSources,
    rawSignals,
    guardrails,
    addIngestedCards,
    toggleSourceEnabled,
    updateGuardrails,
    resetDemoData,
  } = useIdeation();

  const [viewMode, setViewMode] = useState<'inspector' | 'all-crawlers'>(
    'inspector'
  );
  const [selectedSourceId, setSelectedSourceId] = useState<string>('reddit');
  const [signalProductFilter, setSignalProductFilter] = useState<
    ProductId | 'all'
  >('all');
  const [signalSearch, setSignalSearch] = useState('');

  const [ingesting, setIngesting] = useState(false);
  const [ingestMessage, setIngestMessage] = useState<string | null>(null);
  const [csvSource, setCsvSource] = useState<
    'gsc-csv' | 'keyword-planner-csv' | 'sitemap-csv' | 'roadmap-csv'
  >('sitemap-csv');
  const [csvProduct, setCsvProduct] = useState<ProductId>('google-ads');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [newForbidden, setNewForbidden] = useState('');
  const [newPillar, setNewPillar] = useState('');
  const [complianceDraft, setComplianceDraft] = useState(
    guardrails.complianceNotes
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const selectedSource = useMemo(
    () =>
      dataSources.find((s) => s.id === selectedSourceId) ?? dataSources[0],
    [dataSources, selectedSourceId]
  );

  const filteredSignals = useMemo(() => {
    return rawSignals
      .filter((s) => s.sourceId === selectedSourceId)
      .filter((s) =>
        signalProductFilter === 'all'
          ? true
          : s.productId === signalProductFilter
      )
      .filter((s) => {
        if (!signalSearch.trim()) return true;
        const q = signalSearch.toLowerCase();
        return (
          s.headline.toLowerCase().includes(q) ||
          s.excerpt.toLowerCase().includes(q) ||
          s.extractedKeywords.some((k) => k.toLowerCase().includes(q))
        );
      });
  }, [rawSignals, selectedSourceId, signalProductFilter, signalSearch]);

  const handleSimulatedIngest = async () => {
    setIngesting(true);
    setIngestMessage(null);
    try {
      const ingestRes = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'gsc',
          simulateBatch: true,
        }),
      });
      const ingestData = (await ingestRes.json()) as {
        ok?: boolean;
        cards?: ContentIdeaCard[];
        message?: string;
      };

      if (ingestData.ok && Array.isArray(ingestData.cards)) {
        const clusterRes = await fetch('/api/cluster', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cards: ingestData.cards }),
        });
        const clusterData = (await clusterRes.json()) as {
          ok?: boolean;
          cards?: ContentIdeaCard[];
          clusterCount?: number;
        };

        const finalCards = clusterData.cards ?? ingestData.cards;
        addIngestedCards(finalCards, 'gsc');
        setIngestMessage(
          `${ingestData.message} Clustered into ${
            clusterData.clusterCount ?? finalCards.length
          } semantic groups.`
        );
      }
    } finally {
      setIngesting(false);
    }
  };

  const handleLiveConnectorSync = async () => {
    setIngesting(true);
    setIngestMessage(null);
    try {
      const sourceMap: Record<string, string> = {
        reddit: 'reddit_rss',
        competitor: 'industry_rss',
        'live-inventory': 'sitemap',
        youtube: 'youtube',
        gsc: 'gsc',
        'planned-roadmap': 'sheets_trix',
      };
      const selectedConnectors = enabledSources
        .map((id) => sourceMap[id])
        .filter(Boolean);

      if (selectedConnectors.length === 0) {
        setIngestMessage('No live connectors selected. Select at least one data source below.');
        return;
      }

      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: 'live', sources: selectedConnectors }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        cards?: ContentIdeaCard[];
        message?: string;
        sourceStatuses?: Array<{
          source: string;
          status: string;
          recordsIngested: number;
        }>;
      };
      if (data.ok && Array.isArray(data.cards)) {
        if (data.cards.length > 0) {
          addIngestedCards(data.cards, 'reddit');
        }
        const summary = (data.sourceStatuses ?? [])
          .map((s) => `${s.source}: ${s.recordsIngested} (${s.status})`)
          .join(' • ');
        setIngestMessage(
          `${data.message ?? 'Live connector sync complete.'}${
            summary ? ` [${summary}]` : ''
          }`
        );
      }
    } finally {
      setIngesting(false);
    }
  };

  const handleCsvIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    setIngesting(true);
    setIngestMessage(null);
    try {
      const res = await fetch('/api/ingest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: 'csv_upload',
          source: csvSource,
          productId: csvProduct,
          csvText,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        cards?: ContentIdeaCard[];
        message?: string;
      };
      if (data.ok && Array.isArray(data.cards)) {
        const mappedSourceId =
          csvSource === 'roadmap-csv'
            ? 'planned-roadmap'
            : csvSource === 'sitemap-csv'
            ? 'live-inventory'
            : 'gsc';
        addIngestedCards(data.cards, mappedSourceId);
        setIngestMessage(data.message ?? 'CSV ingested cleanly.');
      }
    } finally {
      setIngesting(false);
    }
  };

  const handleSaveCompliance = () => {
    updateGuardrails({
      ...guardrails,
      complianceNotes: complianceDraft,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#000050] border border-[#DFDFE6]">
            <span className="h-2 w-2 rounded-full bg-[#B1FD43]" />
            01 • Data Sources, Crawlers &amp; Guardrails (Google Ads)
          </span>
          <h1 className="mt-3 text-3xl font-light tracking-tight text-[#000050] sm:text-4xl">
            Signal Explorer &amp; <strong className="font-semibold">Data Sources</strong>
          </h1>
          <p className="mt-1.5 text-sm text-[#242433]">
            Select or deselect which Google Ads data sources to include in your
            sync, inspect sample records, and click original Reddit, SERP, and
            Help Center links.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#DFDFE6] bg-white px-4 py-2 text-xs font-medium text-[#595966] hover:border-[#000050] hover:text-[#000050]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Workspace Data</span>
          </button>
          <button
            type="button"
            disabled={ingesting}
            onClick={handleLiveConnectorSync}
            className="inline-flex items-center gap-2 rounded-full border border-[#000050] bg-white px-4 py-2 text-xs font-medium text-[#000050] hover:bg-[#EEF0FF] disabled:opacity-60"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#5465FF]" />
            <span>Pull Live RSS &amp; Sitemaps</span>
          </button>
          <button
            type="button"
            disabled={ingesting}
            onClick={handleSimulatedIngest}
            className="inline-flex items-center gap-2 rounded-full bg-[#000050] px-5 py-2.5 text-xs font-medium text-white hover:bg-[#0A1E78] disabled:opacity-60"
          >
            {ingesting ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#B1FD43]" />
            ) : (
              <RefreshCw className="h-4 w-4 text-[#B1FD43]" />
            )}
            <span>Run Live Demand Sync</span>
          </button>
        </div>
      </div>

      {ingestMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-3 text-xs font-medium text-[#059669]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{ingestMessage}</span>
        </div>
      )}

      {/* View Mode Switcher + Data Sources */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('inspector')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                viewMode === 'inspector'
                  ? 'bg-[#000050] text-white'
                  : 'border border-[#DFDFE6] bg-white text-[#242433] hover:border-[#000050]'
              }`}
            >
              Signal Explorer ({dataSources.length} Sources)
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all-crawlers')}
              className={`rounded-full px-4 py-2 text-xs font-medium transition-colors ${
                viewMode === 'all-crawlers'
                  ? 'bg-[#000050] text-white'
                  : 'border border-[#DFDFE6] bg-white text-[#242433] hover:border-[#000050]'
              }`}
            >
              All Crawlers Process Guide (Read-All View)
            </button>
          </div>
          <span className="text-xs text-[#595966]">
            <strong className="text-[#000050]">{enabledSources.length}</strong> of{' '}
            {dataSources.length} sources selected • Active Idea Cards:{' '}
            <strong className="text-[#000050]">{cards.length}</strong>
          </span>
        </div>

        {viewMode === 'inspector' && (
          <div className="grid gap-3 md:grid-cols-3">
          {dataSources.map((src) => {
            const isSelected = src.id === selectedSourceId;
            const isEnabled = enabledSources.includes(src.id);
            const sampleCount = rawSignals.filter(
              (r) => r.sourceId === src.id
            ).length;

            return (
              <div
                key={src.id}
                role="button"
                tabIndex={0}
                onClick={() => setSelectedSourceId(src.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedSourceId(src.id);
                  }
                }}
                className={`cursor-pointer text-left rounded-xl border p-4 transition-all ${
                  isSelected
                    ? 'border-[#000050] bg-[#000050] text-white shadow-lg'
                    : 'border-[#DFDFE6] bg-white text-[#000050] hover:border-[#5465FF]'
                } ${!isEnabled ? 'opacity-55' : ''}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={isEnabled ? `Deselect ${src.name}` : `Select ${src.name}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSourceEnabled(src.id);
                      }}
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] font-bold transition-colors ${
                        isEnabled
                          ? isSelected
                            ? 'border-[#B1FD43] bg-[#B1FD43] text-[#000050]'
                            : 'border-[#000050] bg-[#000050] text-white'
                          : isSelected
                          ? 'border-white/40 bg-transparent text-transparent'
                          : 'border-[#DFDFE6] bg-white text-transparent'
                      }`}
                    >
                      ✓
                    </button>
                    <Database
                      className={`h-4 w-4 shrink-0 ${
                        isSelected ? 'text-[#B1FD43]' : 'text-[#5465FF]'
                      }`}
                    />
                    <span className="text-xs font-semibold">{src.name}</span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : src.category === 'external'
                        ? 'bg-[#EEF0FF] text-[#000050]'
                        : 'bg-[#E6FBF9] text-[#000050]'
                    }`}
                  >
                    {isEnabled ? src.category : 'off'}
                  </span>
                </div>
                <p
                  className={`mt-1.5 text-[11px] line-clamp-2 ${
                    isSelected ? 'text-white/80' : 'text-[#595966]'
                  }`}
                >
                  {src.purpose}
                </p>
                <div
                  className={`mt-3 pt-2.5 border-t flex items-center justify-between text-[11px] ${
                    isSelected ? 'border-white/15' : 'border-[#ECECF2]'
                  }`}
                >
                  <span
                    className={
                      isSelected ? 'text-[#B1FD43] font-medium' : 'text-[#059669] font-medium'
                    }
                  >
                    {src.recordsIngested.toLocaleString()} total signals
                  </span>
                  <span className={isSelected ? 'text-white/75' : 'text-[#595966]'}>
                    {sampleCount} sample{sampleCount === 1 ? '' : 's'} loaded →
                  </span>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* All Crawlers Architecture Guide (Read-All View) */}
      {viewMode === 'all-crawlers' && (
        <section className="space-y-4">
          <div className="rounded-xl border border-[#DFDFE6] bg-[#FAFAF0] p-4 text-xs text-[#242433]">
            <strong className="text-[#000050]">Crawler Architecture Reference:</strong>{' '}
            Every external demand crawler and internal supply feed below feeds
            into the semantic deduplication &amp; 4-tier gap scoring engine. Click{' '}
            <em>Inspect Signals →</em> on any crawler to jump straight to its
            sample records and reference links.
          </div>

          <div className="space-y-4">
            {dataSources.map((src, idx) => (
              <div
                key={src.id}
                className="rounded-2xl border border-[#DFDFE6] bg-white p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECECF2] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold text-[#5465FF]">
                        0{idx + 1}
                      </span>
                      <h3 className="text-base font-semibold text-[#000050]">
                        {src.name}
                      </h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          src.category === 'external'
                            ? 'bg-[#EEF0FF] text-[#000050]'
                            : 'bg-[#E6FBF9] text-[#000050]'
                        }`}
                      >
                        {src.category} stream
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#595966]">
                      <strong className="text-[#000050]">Method:</strong> {src.method} •{' '}
                      <strong className="text-[#000050]">Cadence:</strong> {src.refreshCadence} •{' '}
                      <strong className="text-[#000050]">Purpose:</strong> {src.purpose}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSourceId(src.id);
                      setViewMode('inspector');
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#000050] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0A1E78]"
                  >
                    <span>Inspect Signals</span>
                    <ArrowRight className="h-3 w-3 text-[#B1FD43]" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span className="font-semibold text-[#595966] mr-1">
                    Fields Extracted:
                  </span>
                  {src.fieldsExtracted.map((f) => (
                    <code
                      key={f}
                      className="rounded bg-[#F0F0F0] px-2 py-0.5 font-mono text-[#000050]"
                    >
                      {f}
                    </code>
                  ))}
                </div>

                <div className="grid gap-3 md:grid-cols-4">
                  {src.crawlerSteps.map((s) => (
                    <div
                      key={s.step}
                      className="rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-3.5"
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#000050] text-[10px] font-bold text-[#B1FD43]">
                          {s.step}
                        </span>
                        <span className="text-xs font-semibold text-[#000050]">
                          {s.title}
                        </span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-[#242433]">
                        {s.detail}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Selected Source: Crawler Process + Pulled Signals Explorer */}
      {viewMode === 'inspector' && selectedSource && (
        <section className="rounded-2xl border border-[#DFDFE6] bg-white p-6 space-y-6">
          {/* Source Title & Metadata */}
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECECF2] pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#B1FD43] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#000050]">
                  Active Inspector
                </span>
                <h2 className="text-xl font-medium text-[#000050]">
                  {selectedSource.name}
                </h2>
              </div>
              <p className="mt-1 text-xs text-[#595966]">
                Method: <strong className="text-[#000050]">{selectedSource.method}</strong> • Refresh:{' '}
                <strong className="text-[#000050]">{selectedSource.refreshCadence}</strong> • Last sync:{' '}
                {selectedSource.lastSyncedAt}
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {selectedSource.fieldsExtracted.map((field) => (
                <code
                  key={field}
                  className="rounded bg-[#F0F0F0] px-2 py-1 text-[11px] font-mono text-[#000050]"
                >
                  {field}
                </code>
              ))}
            </div>
          </div>

          {/* How This Crawler Works (4-step process) */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#000050]">
              <Cpu className="h-4 w-4 text-[#5465FF]" />
              <span>How This Crawler Works</span>
            </div>
            <div className="grid gap-3 md:grid-cols-4">
              {selectedSource.crawlerSteps.map((s) => (
                <div
                  key={s.step}
                  className="rounded-xl border border-[#DFDFE6] bg-[#FAFAF0]/70 p-4"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#000050] text-[10px] font-bold text-[#B1FD43]">
                      {s.step}
                    </span>
                    <span className="text-xs font-semibold text-[#000050]">
                      {s.title}
                    </span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-[#242433]">
                    {s.detail}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Pulled Signals & Reference Links */}
          <div className="space-y-4 pt-2 border-t border-[#ECECF2]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#000050]">
                  Pulled Signals &amp; Reference Links ({filteredSignals.length})
                </h3>
                <p className="text-xs text-[#595966]">
                  Sample records captured by {selectedSource.name} with
                  extracted keywords and direct source links.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#595966]" />
                  <input
                    type="text"
                    value={signalSearch}
                    onChange={(e) => setSignalSearch(e.target.value)}
                    placeholder="Filter signals or keywords..."
                    className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] py-1.5 pl-8 pr-3 text-xs text-[#000050] focus:border-[#000050] focus:bg-white focus:outline-none"
                  />
                </div>
                <select
                  value={signalProductFilter}
                  onChange={(e) =>
                    setSignalProductFilter(e.target.value as ProductId | 'all')
                  }
                  className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3 py-1.5 text-xs text-[#000050] focus:border-[#000050] focus:outline-none"
                >
                  <option value="all">All Products</option>
                  {PRODUCTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {filteredSignals.length === 0 ? (
              <div className="rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-8 text-center text-xs text-[#595966]">
                {selectedSourceId === 'guardrails'
                  ? 'Product Guidelines & Guardrails are configured directly in the panel below and injected into AI Re-angle prompts and Markdown briefs.'
                  : 'No sample signals match your current product/keyword filter.'}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSignals.map((sig) => (
                  <div
                    key={sig.id}
                    className="rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-4 transition-colors hover:border-[#5465FF]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 max-w-3xl">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          <span className="rounded-full bg-[#EEF0FF] px-2.5 py-0.5 font-semibold text-[#000050]">
                            {PRODUCTS.find((p) => p.id === sig.productId)?.name}
                          </span>
                          <span className="font-medium text-[#059669]">
                            {sig.metricLabel}
                          </span>
                          {(() => {
                            const age = formatSignalAge(sig.capturedAt);
                            return age ? (
                              <span
                                title={`Captured: ${sig.capturedAt}`}
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${age.badgeClasses}`}
                              >
                                {age.label}
                              </span>
                            ) : (
                              <span className="text-[#595966]">• {sig.capturedAt}</span>
                            );
                          })()}
                        </div>
                        <h4 className="text-sm font-semibold text-[#000050]">
                          {sig.headline}
                        </h4>
                        <p className="text-xs leading-relaxed text-[#242433]">
                          {sig.excerpt}
                        </p>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {sig.extractedKeywords.map((kw) => (
                            <span
                              key={kw}
                              className="rounded-sm border border-[#DFDFE6] bg-white px-2 py-0.5 text-[11px] font-medium text-[#000050]"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <a
                          href={sig.referenceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#000050] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#0A1E78]"
                        >
                          <span>{sig.referenceLabel}</span>
                          <ExternalLink className="h-3 w-3 text-[#B1FD43]" />
                        </a>
                        {sig.linkedCardId && (
                          <Link
                            href={`/triage?product=${sig.productId}`}
                            className="inline-flex items-center gap-1 rounded-full border border-[#DFDFE6] bg-white px-3 py-1.5 text-xs font-medium text-[#000050] hover:border-[#000050]"
                          >
                            <span>View Idea Card</span>
                            <ArrowRight className="h-3 w-3" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Bottom 2-Column Section: CSV Upload & Brand Guardrails */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Internal Supply CSV Ingestion */}
        <form
          onSubmit={handleCsvIngest}
          className="rounded-2xl border border-[#DFDFE6] bg-white p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Upload className="h-4 w-4 text-[#5465FF]" />
              <h2 className="text-base font-medium text-[#000050]">
                Zero-Blocker CSV / TSV Ingestion
              </h2>
            </div>
            <label className="cursor-pointer rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3 py-1 text-[11px] font-medium text-[#000050] hover:border-[#000050]">
              Load .csv/.tsv file
              <input
                type="file"
                accept=".csv,.tsv,.txt"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      setCsvText(reader.result);
                    }
                  };
                  reader.readAsText(file);
                }}
              />
            </label>
          </div>
          <p className="text-xs text-[#595966]">
            Paste or load GSC UI exports, Google Ads Keyword Planner CSVs, XML
            Sitemap exports, or Planned Roadmap (&ldquo;trix&rdquo;) CSV rows.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={csvSource}
              onChange={(e) =>
                setCsvSource(
                  e.target.value as
                    | 'gsc-csv'
                    | 'keyword-planner-csv'
                    | 'sitemap-csv'
                    | 'roadmap-csv'
                )
              }
              className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3.5 py-2 text-xs text-[#000050] focus:border-[#000050] focus:outline-none"
            >
              <option value="gsc-csv">Google Search Console (CSV)</option>
              <option value="keyword-planner-csv">
                Google Ads Keyword Planner (CSV)
              </option>
              <option value="sitemap-csv">Live Content Inventory (CSV)</option>
              <option value="roadmap-csv">
                Planned Content Roadmap &ldquo;Trix&rdquo; (CSV)
              </option>
            </select>

            <select
              value={csvProduct}
              onChange={(e) => setCsvProduct(e.target.value as ProductId)}
              className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3.5 py-2 text-xs text-[#000050] focus:border-[#000050] focus:outline-none"
            >
              {PRODUCTS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-3 font-mono text-xs text-[#242433] focus:border-[#000050] focus:bg-white focus:outline-none"
          />

          <button
            type="submit"
            disabled={ingesting}
            className="inline-flex items-center gap-2 rounded-full bg-[#000050] px-5 py-2 text-xs font-medium text-white hover:bg-[#0A1E78] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5 text-[#B1FD43]" />
            <span>Ingest &amp; Map Supply CSV</span>
          </button>
        </form>

        {/* Product Guidelines & Guardrails */}
        <div className="rounded-2xl border border-[#DFDFE6] bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#059669]" />
              <h2 className="text-base font-medium text-[#000050]">
                Product Guidelines &amp; Guardrails
              </h2>
            </div>
            {savedNotice && (
              <span className="text-xs font-semibold text-[#059669]">
                Saved!
              </span>
            )}
          </div>

          {/* Approved Messaging Pillars */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#595966]">
              Approved Messaging Pillars
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {guardrails.approvedMessagingPillars.map((pillar) => (
                <button
                  key={pillar}
                  type="button"
                  onClick={() =>
                    updateGuardrails({
                      ...guardrails,
                      approvedMessagingPillars:
                        guardrails.approvedMessagingPillars.filter(
                          (x) => x !== pillar
                        ),
                    })
                  }
                  className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-medium text-[#059669] hover:bg-[#D1FAE5]"
                  title="Click to remove"
                >
                  {pillar} ×
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newPillar}
                onChange={(e) => setNewPillar(e.target.value)}
                placeholder="Add approved pillar..."
                className="flex-1 rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3.5 py-1.5 text-xs text-[#000050] focus:border-[#000050] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newPillar.trim()) return;
                  updateGuardrails({
                    ...guardrails,
                    approvedMessagingPillars: [
                      ...guardrails.approvedMessagingPillars,
                      newPillar.trim(),
                    ],
                  });
                  setNewPillar('');
                }}
                className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3 py-1.5 text-xs text-[#000050] hover:border-[#000050]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Forbidden Terminology */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#595966]">
              Forbidden Terminology
            </label>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {guardrails.forbiddenTerminology.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() =>
                    updateGuardrails({
                      ...guardrails,
                      forbiddenTerminology:
                        guardrails.forbiddenTerminology.filter(
                          (x) => x !== term
                        ),
                    })
                  }
                  className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-[#FEE2E2]"
                  title="Click to remove"
                >
                  {term} ×
                </button>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input
                type="text"
                value={newForbidden}
                onChange={(e) => setNewForbidden(e.target.value)}
                placeholder="Add forbidden phrase..."
                className="flex-1 rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3.5 py-1.5 text-xs text-[#000050] focus:border-[#000050] focus:bg-white focus:outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newForbidden.trim()) return;
                  updateGuardrails({
                    ...guardrails,
                    forbiddenTerminology: [
                      ...guardrails.forbiddenTerminology,
                      newForbidden.trim(),
                    ],
                  });
                  setNewForbidden('');
                }}
                className="rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-3 py-1.5 text-xs text-[#000050] hover:border-[#000050]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Compliance Notes */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#595966]">
              Compliance &amp; Legal Guidance (Injected into AI Re-angle &amp; Briefs)
            </label>
            <textarea
              rows={3}
              value={complianceDraft}
              onChange={(e) => setComplianceDraft(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[#DFDFE6] bg-[#F7F7F9] p-3 text-xs text-[#000050] focus:border-[#000050] focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveCompliance}
              className="mt-2 rounded-full border border-[#DFDFE6] bg-[#F7F7F9] px-4 py-1.5 text-xs font-medium text-[#000050] hover:border-[#000050]"
            >
              Save Compliance Notes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
