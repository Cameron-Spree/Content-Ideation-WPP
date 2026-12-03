'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Flame,
  Layers,
  Star,
  TrendingUp,
} from 'lucide-react';
import { PRODUCTS } from '@/lib/mockData';
import { formatImpressions } from '@/lib/scoring';
import { useIdeation } from '@/lib/store';
import { GapStatus, ProductId } from '@/types';

const STATUS_LEGEND: Array<{
  key: GapStatus;
  label: string;
  color: string;
  desc: string;
}> = [
  {
    key: 'covered',
    label: 'Covered (Live)',
    color: '#10B981',
    desc: 'High-confidence match (>= 0.82) to live URL',
  },
  {
    key: 'planned',
    label: 'Planned (In Pipeline)',
    color: '#F59E0B',
    desc: 'Matched to active roadmap asset',
  },
  {
    key: 'gap',
    label: 'Content Gap',
    color: '#EF4444',
    desc: 'White space demand with zero live/planned match',
  },
  {
    key: 'needs-update',
    label: 'Needs Update',
    color: '#F97316',
    desc: 'Stale URL, CTR < 1.0% with >10K imp, or user friction',
  },
];

export function CoverageMatrix() {
  const router = useRouter();
  const { metrics } = useIdeation();
  const [selectedProduct, setSelectedProduct] = useState<ProductId | 'all'>(
    'all'
  );

  const visibleProducts =
    selectedProduct === 'all'
      ? PRODUCTS
      : PRODUCTS.filter((p) => p.id === selectedProduct);

  const navigateTriage = (
    productId: ProductId,
    pillar?: string,
    status?: GapStatus
  ) => {
    const params = new URLSearchParams();
    params.set('product', productId);
    if (pillar) params.set('pillar', pillar);
    if (status) params.set('status', status);
    router.push(`/triage?${params.toString()}`);
  };

  return (
    <div className="space-y-8">
      {/* Page Intro + CTA */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-widest text-[#00E5FF]">
            Screen 1 • Executive Coverage Matrix
          </span>
          <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
            Product &amp; Pillar Intent Coverage
          </h1>
          <p className="mt-1 text-sm text-[#9E9EA7]">
            Real-time demand clusters mapped against Google&apos;s live URL
            inventory and active editorial roadmaps. Click any bar segment or
            pillar to open the Triage Deck.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/triage?status=gap"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0055FF] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_0_24px_rgba(0,85,255,0.3)] transition-colors hover:bg-[#0043C7]"
          >
            <Flame className="h-4 w-4" />
            <span>Triage {metrics.gap} Content Gaps</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/shortlist"
            className="inline-flex items-center gap-2 rounded-lg border border-[#2D2D34] bg-[#141416] px-4 py-2.5 text-xs font-semibold text-white hover:border-[#0055FF]"
          >
            <Star className="h-3.5 w-3.5 text-[#00E5FF]" />
            <span>Sprint Shortlist ({metrics.shortlistedCount})</span>
          </Link>
        </div>
      </div>

      {/* Executive KPI Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
            <span>Coverage Ratio</span>
            <CheckCircle2 className="h-4 w-4 text-[#10B981]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {metrics.coverageRatio}%
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            {metrics.covered} of {metrics.total} demand clusters live
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
            <span>White Space Gaps</span>
            <AlertCircle className="h-4 w-4 text-[#EF4444]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#EF4444]">
            {metrics.gap}
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            Unclaimed search &amp; forum demand
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
            <span>Needs Update</span>
            <Flame className="h-4 w-4 text-[#F97316]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#F97316]">
            {metrics.needsUpdate}
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            CTR &lt; 1% or stale documentation
          </div>
        </div>

        <div className="wpp-card p-5">
          <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
            <span>In Pipeline</span>
            <Clock className="h-4 w-4 text-[#F59E0B]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-[#F59E0B]">
            {metrics.planned}
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            Matched to active roadmap writers
          </div>
        </div>

        <div className="wpp-card col-span-2 p-5 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-[#9E9EA7]">
            <span>Monthly Demand</span>
            <TrendingUp className="h-4 w-4 text-[#00E5FF]" />
          </div>
          <div className="mt-2 text-2xl font-bold text-white">
            {formatImpressions(metrics.totalImpressions)}
          </div>
          <div className="mt-1 text-[11px] text-[#65656E]">
            Verified GSC monthly impressions
          </div>
        </div>
      </div>

      {/* Product Tabs + Status Legend */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#2D2D34] bg-[#141416] p-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedProduct('all')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              selectedProduct === 'all'
                ? 'bg-[#0055FF] text-white'
                : 'bg-[#1E1E22] text-[#9E9EA7] hover:text-white'
            }`}
          >
            All Products ({metrics.total})
          </button>
          {PRODUCTS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setSelectedProduct(p.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                selectedProduct === p.id
                  ? 'bg-[#0055FF] text-white'
                  : 'bg-[#1E1E22] text-[#9E9EA7] hover:text-white'
              }`}
            >
              {p.name} ({metrics.byProduct[p.id]?.total ?? 0})
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-[11px] text-[#9E9EA7]">
          {STATUS_LEGEND.map((item) => (
            <div key={item.key} className="flex items-center gap-1.5" title={item.desc}>
              <span
                className="h-2.5 w-2.5 rounded-sm"
                style={{ backgroundColor: item.color }}
              />
              <span>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Product -> Pillar Heatmap Sections */}
      <div className="space-y-6">
        {visibleProducts.map((product) => {
          const pStats = metrics.byProduct[product.id];
          if (!pStats) return null;

          return (
            <section
              key={product.id}
              className="rounded-2xl border border-[#2D2D34] bg-[#141416] p-6"
            >
              {/* Product Header */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2D2D34] pb-5">
                <div>
                  <div className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: product.accentColor }}
                    />
                    <h2 className="text-xl font-bold text-white">
                      {product.name}
                    </h2>
                    <span className="rounded-full border border-[#2D2D34] bg-[#1E1E22] px-2.5 py-0.5 text-xs font-semibold text-[#9E9EA7]">
                      {pStats.coverageRatio}% Covered
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#9E9EA7]">
                    {product.tagline}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-right">
                    <div className="text-xs font-semibold text-white">
                      {formatImpressions(pStats.totalImpressions)} imp/mo
                    </div>
                    <div className="text-[11px] text-[#65656E]">
                      {pStats.gap} gaps • {pStats.needsUpdate} refresh
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigateTriage(product.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#1E1E22] px-3 py-2 text-xs font-medium text-white hover:border-[#0055FF]"
                  >
                    <Layers className="h-3.5 w-3.5 text-[#00E5FF]" />
                    <span>Open Product Deck</span>
                  </button>
                </div>
              </div>

              {/* Pillars Grid */}
              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {pStats.pillars.map((pillar) => {
                  const total = Math.max(1, pillar.total);
                  const pctCovered = (pillar.covered / total) * 100;
                  const pctPlanned = (pillar.planned / total) * 100;
                  const pctGap = (pillar.gap / total) * 100;
                  const pctUpdate = (pillar.needsUpdate / total) * 100;

                  return (
                    <div
                      key={pillar.pillar}
                      className="flex flex-col justify-between rounded-xl border border-[#2D2D34] bg-[#0A0A0A] p-5 transition-colors hover:border-[#0055FF]/60"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white leading-snug">
                            {pillar.pillar}
                          </h3>
                          <span className="shrink-0 rounded bg-[#1E1E22] px-2 py-0.5 text-[11px] font-semibold text-[#9E9EA7]">
                            {pillar.total} clusters
                          </span>
                        </div>

                        <div className="mt-1 text-[11px] text-[#65656E]">
                          {formatImpressions(pillar.totalImpressions)} monthly
                          GSC impressions
                        </div>

                        {/* Multi-colored Segmented Progress Bar */}
                        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-[#1E1E22]">
                          {pctCovered > 0 && (
                            <button
                              type="button"
                              title={`Covered: ${pillar.covered} (Click to filter)`}
                              onClick={() =>
                                navigateTriage(
                                  product.id,
                                  pillar.pillar,
                                  'covered'
                                )
                              }
                              style={{ width: `${pctCovered}%` }}
                              className="h-full bg-[#10B981] transition-opacity hover:opacity-85"
                            />
                          )}
                          {pctPlanned > 0 && (
                            <button
                              type="button"
                              title={`Planned: ${pillar.planned} (Click to filter)`}
                              onClick={() =>
                                navigateTriage(
                                  product.id,
                                  pillar.pillar,
                                  'planned'
                                )
                              }
                              style={{ width: `${pctPlanned}%` }}
                              className="h-full bg-[#F59E0B] transition-opacity hover:opacity-85"
                            />
                          )}
                          {pctGap > 0 && (
                            <button
                              type="button"
                              title={`Content Gap: ${pillar.gap} (Click to filter)`}
                              onClick={() =>
                                navigateTriage(
                                  product.id,
                                  pillar.pillar,
                                  'gap'
                                )
                              }
                              style={{ width: `${pctGap}%` }}
                              className="h-full bg-[#EF4444] transition-opacity hover:opacity-85"
                            />
                          )}
                          {pctUpdate > 0 && (
                            <button
                              type="button"
                              title={`Needs Update: ${pillar.needsUpdate} (Click to filter)`}
                              onClick={() =>
                                navigateTriage(
                                  product.id,
                                  pillar.pillar,
                                  'needs-update'
                                )
                              }
                              style={{ width: `${pctUpdate}%` }}
                              className="h-full bg-[#F97316] transition-opacity hover:opacity-85"
                            />
                          )}
                        </div>

                        {/* Exact Clickable Status Chips */}
                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              navigateTriage(
                                product.id,
                                pillar.pillar,
                                'covered'
                              )
                            }
                            className="rounded border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 text-[#10B981] hover:bg-[#10B981]/20"
                          >
                            {pillar.covered} Covered
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigateTriage(
                                product.id,
                                pillar.pillar,
                                'planned'
                              )
                            }
                            className="rounded border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-2 py-0.5 text-[#F59E0B] hover:bg-[#F59E0B]/20"
                          >
                            {pillar.planned} Planned
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigateTriage(product.id, pillar.pillar, 'gap')
                            }
                            className="rounded border border-[#EF4444]/30 bg-[#EF4444]/10 px-2 py-0.5 text-[#EF4444] hover:bg-[#EF4444]/20"
                          >
                            {pillar.gap} Gaps
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              navigateTriage(
                                product.id,
                                pillar.pillar,
                                'needs-update'
                              )
                            }
                            className="rounded border border-[#F97316]/30 bg-[#F97316]/10 px-2 py-0.5 text-[#F97316] hover:bg-[#F97316]/20"
                          >
                            {pillar.needsUpdate} Refresh
                          </button>
                        </div>

                        {/* Intent Demand Clusters Preview */}
                        <div className="mt-4 space-y-1.5 border-t border-[#2D2D34] pt-3">
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#65656E]">
                            Top Demand Clusters
                          </div>
                          {pillar.clusters.map((cluster) => (
                            <button
                              key={cluster.name}
                              type="button"
                              onClick={() =>
                                navigateTriage(
                                  product.id,
                                  pillar.pillar,
                                  cluster.topStatus
                                )
                              }
                              className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-xs text-[#9E9EA7] hover:bg-[#1E1E22] hover:text-white"
                            >
                              <span className="truncate">{cluster.name}</span>
                              <span
                                className={`h-2 w-2 shrink-0 rounded-full ${
                                  cluster.topStatus === 'gap'
                                    ? 'bg-[#EF4444]'
                                    : cluster.topStatus === 'needs-update'
                                    ? 'bg-[#F97316]'
                                    : cluster.topStatus === 'planned'
                                    ? 'bg-[#F59E0B]'
                                    : 'bg-[#10B981]'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => navigateTriage(product.id, pillar.pillar)}
                        className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#2D2D34] bg-[#141416] py-2 text-xs font-semibold text-white transition-colors hover:border-[#0055FF] hover:bg-[#0055FF]"
                      >
                        <span>Filter Triage Deck</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
