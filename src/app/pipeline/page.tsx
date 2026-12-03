'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  Database,
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { PRODUCTS } from '@/lib/mockData';
import { useIdeation } from '@/lib/store';
import { ContentIdeaCard, ProductId } from '@/types';

const SAMPLE_CSV = `Title,URL,Pillar,Writer
Google Ads Conversion Value Rules Setup,https://support.google.com/google-ads/answer/10518330,Conversion Tracking & Attribution,Live Crawler
Gemini Workspace Audit Logging Guide,https://support.google.com/a/answer/14281410,Enterprise Data Privacy & Grounding,Live Crawler`;

export default function PipelinePage() {
  const {
    cards,
    dataSources,
    guardrails,
    addIngestedCards,
    updateGuardrails,
    resetDemoData,
  } = useIdeation();

  const [ingesting, setIngesting] = useState(false);
  const [ingestMessage, setIngestMessage] = useState<string | null>(null);
  const [csvSource, setCsvSource] = useState<'sitemap-csv' | 'roadmap-csv'>(
    'sitemap-csv'
  );
  const [csvProduct, setCsvProduct] = useState<ProductId>('google-ads');
  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [newForbidden, setNewForbidden] = useState('');
  const [newPillar, setNewPillar] = useState('');
  const [complianceDraft, setComplianceDraft] = useState(
    guardrails.complianceNotes
  );
  const [savedNotice, setSavedNotice] = useState(false);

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
        addIngestedCards(
          data.cards,
          csvSource === 'roadmap-csv' ? 'planned-roadmap' : 'live-inventory'
        );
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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#00E5FF]">
            Data Pipeline &amp; Brand Governance
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Demand Streams, Inventory Sync &amp; Guardrails
          </h1>
          <p className="mt-1 text-sm text-[#9E9EA7]">
            Manage the 6 external demand streams, 3 internal supply feeds, and
            brand compliance boundaries powering the clustering and ideation
            engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={resetDemoData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#141416] px-3.5 py-2 text-xs font-medium text-[#9E9EA7] hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Workspace Data</span>
          </button>
          <button
            type="button"
            disabled={ingesting}
            onClick={handleSimulatedIngest}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0055FF] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#0043C7] disabled:opacity-60"
          >
            {ingesting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4" />
            )}
            <span>Run Live Demand Sync</span>
          </button>
        </div>
      </div>

      {ingestMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/40 bg-[#10B981]/10 px-4 py-3 text-xs font-medium text-[#10B981]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{ingestMessage}</span>
        </div>
      )}

      {/* External & Internal Streams Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-white">
            Connected Signal Streams ({dataSources.length})
          </h2>
          <span className="text-xs text-[#65656E]">
            Active cards in workspace: {cards.length}
          </span>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {dataSources.map((src) => (
            <div key={src.id} className="wpp-card p-5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-[#0055FF]" />
                  <span className="text-xs font-bold text-white">
                    {src.name}
                  </span>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                    src.category === 'external'
                      ? 'bg-[#0055FF]/15 text-[#6699FF]'
                      : 'bg-[#00E5FF]/12 text-[#00E5FF]'
                  }`}
                >
                  {src.category}
                </span>
              </div>
              <div className="text-[11px] text-[#9E9EA7]">{src.purpose}</div>
              <div className="pt-2 border-t border-[#2D2D34] flex items-center justify-between text-[11px]">
                <span className="text-[#65656E]">{src.method}</span>
                <span className="font-semibold text-[#10B981]">
                  {src.recordsIngested.toLocaleString()} signals
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom 2-Column Section: CSV Upload & Brand Guardrails */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Internal Supply CSV Ingestion */}
        <form
          onSubmit={handleCsvIngest}
          className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-[#00E5FF]" />
            <h2 className="text-base font-bold text-white">
              Internal Supply CSV Ingestion
            </h2>
          </div>
          <p className="text-xs text-[#9E9EA7]">
            Paste XML Sitemap exports or Planned Editorial Roadmap CSV rows to
            reconcile against live demand clusters.
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <select
              value={csvSource}
              onChange={(e) =>
                setCsvSource(e.target.value as 'sitemap-csv' | 'roadmap-csv')
              }
              className="rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-[#0055FF] focus:outline-none"
            >
              <option value="sitemap-csv">Live Content Inventory (CSV)</option>
              <option value="roadmap-csv">Planned Content Roadmap (CSV)</option>
            </select>

            <select
              value={csvProduct}
              onChange={(e) => setCsvProduct(e.target.value as ProductId)}
              className="rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-3 py-2 text-xs text-white focus:border-[#0055FF] focus:outline-none"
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
            className="w-full rounded-xl border border-[#2D2D34] bg-[#0A0A0A] p-3 font-mono text-xs text-[#9E9EA7] focus:border-[#0055FF] focus:outline-none"
          />

          <button
            type="submit"
            disabled={ingesting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0055FF] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0043C7] disabled:opacity-60"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Ingest &amp; Map Supply CSV</span>
          </button>
        </form>

        {/* Product Guidelines & Guardrails */}
        <div className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#10B981]" />
              <h2 className="text-base font-bold text-white">
                Product Guidelines &amp; Guardrails
              </h2>
            </div>
            {savedNotice && (
              <span className="text-xs font-semibold text-[#10B981]">
                Saved!
              </span>
            )}
          </div>

          {/* Approved Messaging Pillars */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9EA7]">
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
                  className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-1 text-[11px] text-[#10B981] hover:bg-[#10B981]/20"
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
                className="flex-1 rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-3 py-1.5 text-xs text-white focus:border-[#0055FF] focus:outline-none"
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
                className="rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-1.5 text-xs text-white hover:border-[#0055FF]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Forbidden Terminology */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9EA7]">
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
                  className="rounded-full border border-[#EF4444]/30 bg-[#EF4444]/10 px-2.5 py-1 text-[11px] text-[#EF4444] hover:bg-[#EF4444]/20"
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
                className="flex-1 rounded-lg border border-[#2D2D34] bg-[#0A0A0A] px-3 py-1.5 text-xs text-white focus:border-[#0055FF] focus:outline-none"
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
                className="rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-1.5 text-xs text-white hover:border-[#0055FF]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Compliance Notes */}
          <div>
            <label className="text-[11px] font-semibold uppercase tracking-wider text-[#9E9EA7]">
              Compliance &amp; Legal Guidance (Injected into AI Re-angle &amp; Briefs)
            </label>
            <textarea
              rows={3}
              value={complianceDraft}
              onChange={(e) => setComplianceDraft(e.target.value)}
              className="mt-2 w-full rounded-xl border border-[#2D2D34] bg-[#0A0A0A] p-3 text-xs text-white focus:border-[#0055FF] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleSaveCompliance}
              className="mt-2 rounded-lg bg-[#1E1E22] border border-[#2D2D34] px-3.5 py-1.5 text-xs font-semibold text-white hover:border-[#0055FF]"
            >
              Save Compliance Notes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
